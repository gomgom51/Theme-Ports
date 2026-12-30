// Les zones de piraterie sur la carte (choix du propriétaire, 2026-12-23 : « l'eau noire », et des limites en fondu, « not
// like a clear cut »). Là où l'on risque une attaque, la mer devient presque noire, une houle courte y accroche des reflets
// rouges, et un pavillon noir y flotte. Aucun trait : la couleur commence un peu avant la limite que lit la simulation
// (sim/piracy.js, le même contour), passe la moitié de sa force sur elle, et n'est entière que plus loin : une eau qui
// paraît sûre l'est (règle n° 1). La côte découpe l'eau noire, les ports y restent visibles. Une vague de piraterie rougit la zone.
// Chaque zone a deux toiles accrochées au monde : le fond (couleur, fondu, côte, ports), peint une fois le zoom posé et
// étiré en attendant, et l'eau, repeinte seulement quand la houle avance d'un pixel. Sur les cartes en pixels, le fondu
// est tramé, sur la grille de la carte. La simulation ne lit jamais ce dessin. Les récifs (ui/mapreefs.js) se peignent avec les
// mêmes outils : contour, fondu, toiles.
import { tr } from '../i18n.js';
import { PIRACY, piracyNow, zonesNow } from '../sim/piracy.js';
import { PORTS, MAP_IDS } from '../data/ports.js';
import { Rng, inPoly } from '../sim/util.js';
import { mapInk } from './mapink.js';
import { mapSize } from './mapships.js';
import { mapStyle, pixelStyle, pixelSize } from './mapstyle.js';
import { tiledNoise } from './mapice.js';
import { zoomRests } from './maplayer.js';
import { shapes, tilePath } from './tilekit.js';
import { drawPirateFlag, flagReach } from './mapflag.js';
import { BAYER, clamp01 } from './pixel.js';

// Tailles en px à 1920 × 1080, à la vue du monde.
const WATER = {
  out: 15, in: 13.5, // le fondu, de part et d'autre de la limite (moins dans une petite zone)
  on: 0.6, // sa force sur la limite
  wisp: 4, // l'encre s'étire vers le large, jusqu'à deux fois cela
  drift: 33, // largeur de ces volutes
  coast: 1.5, // l'eau noire passe un peu sous la côte : un détroit étroit garde sa couleur
  tile: 154, tile2: 0.71, // côté du motif de houle ; du second, plus serré
  // Cartes en pixels : marches transparentes du fondu, tramées de l'une à la suivante seulement (des points noirs et pleins sur
  // une mer claire faisaient un grillage) ; côté du premier motif de houle, et ses tons.
  pixels: { pixel: { steps: 6, tile: 250, tones: 1 }, fine: { steps: 9, tile: 220, tones: 2 }, hd: { steps: 16, tile: 170, tones: 4 } },
  speed: [[1.65, 1.05], [-1, 1.45]], // px par seconde des deux houles, qui se croisent
  grow: 0.62, most: 3, // tout grandit moins vite que la carte : (zoom / vue du monde) puissance grow, × most au plus
  level: { forte: 1, moyenne: 0.7, faible: 0.5 }, // force des reflets, par niveau de piraterie
  area: 1.6e6, // pixels d'une toile, au plus (au-delà, un point sur deux)
};
const FLAG = { w: 32, step: 0.25, most: 1.75, name: 12, nameFrom: 1.7 }; // largeur du pavillon ; son nom, dessous, à partir de ce zoom (× la vue du monde)

const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;
export const sheet = (w, h, read = false) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: read })]; };
export const growth = (map, most) => Math.min(most, Math.max(1, map.view.scale / map.minScale) ** WATER.grow);

// Les zones où l'on risque une attaque aujourd'hui (les endormies, seulement réveillées ; les abords d'un port que personne
// n'a aidé), et la poussée de chacune (0 à 1 : une vague de piraterie).
export const activeZones = (state) => zonesNow(piracyNow(state));
const surge = (state, z) => clamp01(((piracyNow(state).k[z.id] || 1) - 1) / (PIRACY.wave.k - 1));
export const inDarkWater = (zones, lon, lat) => zones.some((z) => inPoly(lon, lat, z.poly));

// Jusqu'où le fondu dépasse la limite, en px d'écran : les noms des mers s'en écartent.
export const fadeReach = (map) => (WATER.out + WATER.wisp) * mapSize().ui * growth(map, WATER.most);

// Contour fermé et lissé d'une zone (spline de Catmull-Rom : la courbe passe par chaque point), ajouté au chemin courant.
function ring(g, pts) {
  const n = pts.length, P = (i) => pts[(i + n) % n];
  g.moveTo(...pts[0]);
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  g.closePath();
}
// Rejoue draw dans les seules zones de piraterie (la route prévue s'y redessine en clair).
export function insideZones(map, g, zones, draw) {
  g.save(); g.beginPath();
  for (const z of zones) ring(g, z.poly.map(([lon, lat]) => map.toScreen(lon, lat)));
  g.clip(); draw(); g.restore();
}

// ---------- La houle : deux motifs qui se répètent (crêtes, creux), peints une fois ----------
// Par le processeur, comme les motifs qu'on en tire sur les cartes en pixels (code-health.md, « Two kinds of canvas »).
const TILE = 256;
let master = null;
function swell() {
  if (master) return master;
  const rng = new Rng(77), bend = tiledNoise(rng, TILE, [[8, 1]]), slow = tiledNoise(rng, TILE, [[4, 1]]);
  const waves = tiledNoise(rng, TILE, [[9, 0.62, 26], [17, 0.38, 48]]); // plus larges que hautes
  const height = (x, y) => waves(x + 20 * (bend(x, y + 60) - 0.5), y + 15 * (bend(x + 90, y) - 0.5));
  const [crests, cg] = sheet(TILE, TILE, true), [troughs, tg] = sheet(TILE, TILE, true), ci = new ImageData(TILE, TILE), ti = new ImageData(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const o = (y * TILE + x) * 4 + 3, h = height(x, y), fall = h - height(x, y + 2.2);
    ci.data[o] = 255 * smooth(0.05, 0.2, fall) * smooth(0.42, 0.75, h) * (0.25 + 0.75 * smooth(0.3, 0.7, slow(x, y + 11)));
    ti.data[o] = 255 * Math.max(0.75 * smooth(0, 0.22, -fall), 0.55 * smooth(0.45, 0.8, 0.65 * slow(x + 40, y) + 0.35 * bend(x, y)));
  }
  cg.putImageData(ci, 0, 0); tg.putImageData(ti, 0, 0);
  return (master = { crests, troughs });
}
// Un motif prêt à poser, de côté S : les creux (s'il y en a) puis les crêtes, à l'encre donnée. tones : sur les cartes en
// pixels, crêtes et creux en 1, 2 ou 4 tons francs (0 : lisses).
const patterns = new Map();
function pattern(S, ink, crest, trough, tones) {
  const key = `${S}|${ink.crest}|${crest.toFixed(2)}|${trough}|${tones}`;
  if (patterns.has(key)) return patterns.get(key);
  if (patterns.size > 40) patterns.clear();
  const { crests, troughs } = swell(), [c, g] = sheet(S, S, !!tones), lay = (src, color, a) => {
    const [t, tg] = sheet(S, S, !!tones);
    tg.imageSmoothingQuality = 'high'; tg.drawImage(src, 0, 0, S, S);
    if (tones) {
      const im = tg.getImageData(0, 0, S, S), from = src === crests ? 60 : 130;
      for (let o = 3; o < im.data.length; o += 4) im.data[o] = 255 * Math.max(0, Math.min(1, Math.ceil(((im.data[o] - from) / (215 - from)) * tones) / tones));
      tg.putImageData(im, 0, 0);
    }
    tg.globalCompositeOperation = 'source-in'; tg.fillStyle = color; tg.fillRect(0, 0, S, S);
    g.globalAlpha = a; g.drawImage(t, 0, 0);
  };
  if (trough) lay(troughs, ink.trough, trough);
  lay(crests, ink.crest, crest);
  patterns.set(key, c);
  return c;
}

// ---------- Le fond d'une zone ----------
// Distance signée à la limite (positive dedans), en cellules : le contour rempli, puis deux passes dans chaque sens.
export function distances(w, h, pts) {
  const [, g] = sheet(w, h, true);
  g.beginPath(); ring(g, pts); g.fill();
  const px = g.getImageData(0, 0, w, h).data, n = w * h;
  const run = (inside) => {
    const d = new Float32Array(n);
    for (let i = 0; i < n; i++) d[i] = px[i * 4 + 3] > 127 === inside ? 999 : 0;
    const near = (i, j, s) => { if (d[j] + s < d[i]) d[i] = d[j] + s; };
    for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; near(i, i - 1, 1); near(i, i - w, 1); near(i, i - w - 1, 1.41); near(i, i - w + 1, 1.41); }
    for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; near(i, i + 1, 1); near(i, i + w, 1); near(i, i + w + 1, 1.41); near(i, i + w - 1, 1.41); }
    return d;
  };
  const a = run(true), b = run(false), d = a.map((v, i) => v - b[i]);
  // Adoucie deux fois : les marches du contour rempli se verraient en dents de peigne dans le fondu.
  for (let pass = 0; pass < 2; pass++) for (const step of [1, w]) {
    const from = d.slice();
    for (let i = step; i < n - step; i++) d[i] = (from[i - step] + 2 * from[i] + from[i + step]) / 4;
  }
  return d;
}
// Ce que l'eau noire laisse voir : la terre (moins coast points sur ses bords) et les ports.
export function clearings(map, w, h, { x, y, k, q, pix }, coast, dots) {
  const [c, g] = sheet(w, h, pix), { rings, coast: shore } = shapes(map.landPath === map.paths.detailed);
  const near = (items, closed) => tilePath(items, [x / k, x / k + (w * q) / k, y / k, y / k + (h * q) / k, 1], k / q, x / q, y / q, closed);
  g.fill(near(rings, true));
  if (coast) { g.globalCompositeOperation = 'destination-out'; g.lineWidth = 2 * coast; g.lineJoin = 'round'; g.stroke(near(shore, false)); g.globalCompositeOperation = 'source-over'; }
  for (const [lon, lat, r] of dots) { g.beginPath(); g.arc((lon * k - x) / q, (-lat * k - y) / q, r / q + 0.5, 0, Math.PI * 2); g.fill(); }
  return [c, g];
}
function paint(map, z, Z, { k, look, dots, heat }) {
  const pix = pixelStyle(), { steps, tile, tones } = pix ? WATER.pixels[mapStyle()] : { steps: 0, tile: WATER.tile, tones: 0 }, dpr = map.dpr, s = mapSize().ui * dpr * growth(map, WATER.most), ink = mapInk().pirates; // s : pixels de l'écran par px de WATER
  const X = z.poly.map((p) => p[0] * k), Y = z.poly.map((p) => -p[1] * k), pad = (WATER.out + 2 * WATER.wisp + 4) * s;
  const W = Math.max(...X) - Math.min(...X) + 2 * pad, H = Math.max(...Y) - Math.min(...Y) + 2 * pad;
  const q = pix ? pixelSize(map) : Math.ceil(Math.sqrt((W * H) / WATER.area)); // un point de la toile : q pixels de l'écran
  const x = Math.floor((Math.min(...X) - pad) / q) * q, y = Math.floor((Math.min(...Y) - pad) / q) * q, w = Math.ceil(W / q) + 1, h = Math.ceil(H / q) + 1;
  // La couleur et le fondu, calculés par cellules de c points puis lissés.
  const c = pix ? 1 : Math.max(1, Math.min(6, Math.round((1.5 * s) / q))), cw = Math.ceil(w / c) + 1, ch = Math.ceil(h / c) + 1, e = (c * q) / s; // e : px de WATER par cellule
  const D = distances(cw, ch, X.map((v, i) => [(v - x) / (c * q), (Y[i] - y) / (c * q)]));
  const deepest = D.reduce((a, b) => Math.max(a, b), 0) * e, inn = Math.min(WATER.in, deepest * 0.6), out = Math.min(WATER.out, 4 + deepest * 0.6), wisp = Math.min(WATER.wisp, deepest * 0.3);
  const N = 64, noise = tiledNoise(new Rng(Math.round(Math.abs(z.lon * 131 + z.lat * 7)) + 5), N, [[N, 1]]);
  const level = WATER.level[z.level] * (1 + 0.3 * heat), img = new ImageData(cw, ch), edge = ink.edge.map((v, m) => mix(v, ink.surge[m], heat)), tone = [ink.far, edge, ink.deep], strong = mix(ink.a, 0.96, heat);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const n = j * cw + i, o = n * 4, u = (i * e) / WATER.drift, v = (j * e) / WATER.drift;
    const d = D[n] * e + 2 * wisp * noise(u + v * 0.4, v * 1.25 - u * 0.2); // vers le large seulement : jamais moins que `on` sur la limite
    const near = d < 0 ? WATER.on * smooth(-out, 0, d) : WATER.on + (1 - WATER.on) * Math.sin(Math.min(1, d / inn) * Math.PI / 2);
    let a = (near + smooth(-out, inn, d)) / 2, rim = smooth(-out, 1.5, d), heart = smooth(1.5, 27, d) * (1 - 0.3 * heat);
    if (steps) { const b = (BAYER[((j & 3) << 2) + (i & 3)] + 0.5) / 16, step = (v) => Math.min(1, Math.floor(v * steps + b) / steps); a = step(a); rim = step(rim); heart = step(heart); }
    for (let m = 0; m < 3; m++) img.data[o + m] = mix(mix(tone[0][m], tone[1][m], rim), tone[2][m], heart);
    img.data[o + 3] = 255 * a * (steps ? 0.94 : strong * mix(0.9, 1, heart));
  }
  const [small, sg] = sheet(cw, ch); sg.putImageData(img, 0, 0);
  const [base, bg] = sheet(w, h), [cut, kg] = clearings(map, w, h, { x, y, k, q, pix }, pix ? 0 : (WATER.coast * mapSize().ui * dpr) / q, dots);
  if (pix) { const im = kg.getImageData(0, 0, w, h); for (let o = 3; o < im.data.length; o += 4) im.data[o] = im.data[o] > 127 ? 255 : 0; kg.putImageData(im, 0, 0); }
  bg.imageSmoothingEnabled = !pix; bg.imageSmoothingQuality = 'high';
  bg.drawImage(small, 0, 0, cw * c, ch * c);
  bg.globalCompositeOperation = 'destination-out'; bg.drawImage(cut, 0, 0);
  const side = Math.round((tile * mapSize().ui * dpr * growth(map, WATER.most) ** 0.7) / q), lit = ink.crestA * mix(0.7, 1, level);
  const [water, wg] = Z?.water?.width === w && Z.water.height === h ? [Z.water, Z.wg] : sheet(w, h);
  const tiles = [pattern(side, ink, Math.min(1, lit), ink.troughA, tones), pattern(Math.round(side * WATER.tile2), ink, Math.min(1, lit * (pix ? 0.6 : 0.4 + 0.6 * heat)), 0, tones)];
  return { k, look, x, y, w, h, q, s, base, water, wg, tiles: tiles.map((t) => wg.createPattern(t, 'repeat')), dots: dots.key, at: null };
}
// L'eau d'une zone à l'instant t : le fond, puis les deux houles, qui ne sortent pas de lui.
function ripple(Z, t) {
  const off = WATER.speed.map(([a, b]) => [Math.round((a * Z.s * t - Z.x) / Z.q), Math.round((b * Z.s * t - Z.y) / Z.q)]), at = off.join();
  if (Z.at === at) return;
  Z.at = at;
  const g = Z.wg;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'copy'; g.drawImage(Z.base, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  Z.tiles.forEach((tile, i) => { tile.setTransform(new DOMMatrix([1, 0, 0, 1, ...off[i]])); g.fillStyle = tile; g.fillRect(0, 0, Z.w, Z.h); });
}

// L'eau noire des zones (zones : activeZones) sur la toile g. t : secondes (0 : immobile) ; pale : opacité (la carte pâlit
// quand un navire montre ses contrats).
export function drawDarkWater(map, g, zones, t, pale = 1) {
  drawZoneSheets(map, g, 'darkWater', zones, {
    look: (z) => `${mapStyle()}|${map.dpr}|${mapSize().ui}|${surge(map.state, z)}`,
    paint: (z, Z, o) => paint(map, z, Z, { ...o, heat: surge(map.state, z) }),
    ripple: (Z) => ripple(Z, t),
  }, pale);
}
// Les toiles de ces zones, accrochées au monde et gardées dans map[kept] : peintes une fois le zoom posé, étirées en attendant.
// look(z) : ce qui oblige à repeindre ; paint(z, toile d'avant, { k, look, dots }) ; ripple(toile) : ce qui bouge.
export function drawZoneSheets(map, g, kept, zones, { look: lookOf, paint: paintZone, ripple: move }, pale) {
  const dpr = map.dpr, k = map.view.scale * dpr, rest = zoomRests(map, k), old = map[kept], now = (map[kept] = new Map());
  const X0 = Math.round((dpr * map.w) / 2 - map.view.cx * k), Y0 = Math.round((dpr * map.h) / 2 - map.view.cy * k), pad = 60 * mapSize().ui * dpr; // le point (0°, 0°) à l'écran
  let late = true; // une zone étirée se repeint par image : le zoom se pose sans à-coup
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = pale;
  for (const z of zones) {
    let Z = old?.get(z.id);
    if (Z) now.set(z.id, Z);
    const lon = z.poly.map((p) => p[0]), lat = z.poly.map((p) => -p[1]), x0 = Math.min(...lon), x1 = Math.max(...lon), y0 = Math.min(...lat), y1 = Math.max(...lat);
    const seen = [0, -360, 360].map((off) => X0 + off * k).filter((X) => X + x1 * k > -pad && X + x0 * k < g.canvas.width + pad);
    if (!seen.length || Y0 + y1 * k < -pad || Y0 + y0 * k > g.canvas.height + pad) continue;
    const look = lookOf(z);
    const dots = MAP_IDS.filter((id) => { const P = PORTS[id]; return map.portR?.has(id) && P.lon > x0 - 4 && P.lon < x1 + 4 && -P.lat > y0 - 4 && -P.lat < y1 + 4; }).map((id) => [PORTS[id].lon, PORTS[id].lat, map.portR.get(id) * dpr]);
    dots.key = dots.map((d) => d[2].toFixed(1)).join();
    const stale = rest && Z && (Z.k !== k || Z.dots !== dots.key);
    if (!Z || Z.look !== look || (stale && late)) now.set(z.id, (Z = paintZone(z, Z, { k, look, dots })));
    if (stale) late = false;
    move(Z);
    const f = k / Z.k;
    g.imageSmoothingEnabled = !pixelStyle();
    for (const X of seen) g.drawImage(Z.water, X + Z.x * f, Y0 + Z.y * f, Z.w * Z.q * f, Z.h * Z.q * f);
  }
  g.restore();
}

// ---------- Le pavillon et le nom ----------
const flagW = (map) => Math.round(FLAG.w * mapSize().ui * map.dpr * Math.round(growth(map, FLAG.most) / FLAG.step) * FLAG.step); // pixels de l'écran
const named = (map) => map.view.scale > FLAG.nameFrom * map.minScale; // vue de loin, le pavillon suffit
// Le nom d'une zone sous son pavillon : police, décalage vers le bas, et place prise ([gauche, haut, droite, bas]) autour de dx.
export function zoneLabel(map, z, size, dx, sans) {
  const u = mapSize().ui, font = `700 ${Math.round(size * u * 2) / 2}px ${sans}`, dy = size * 1.45 * u, g = map.octx, h = size * 0.7 * u;
  g.save(); g.font = font;
  const half = g.measureText(tr(z.name)).width / 2 + 4;
  g.restore();
  return { font, dy, box: [dx - half, dy - h, dx + half, dy + h] };
}
// Ce que prennent, autour du pied du mât, le pavillon et le nom de la zone z : [gauche, haut, droite, bas], en px d'écran.
export function flagBoxes(map, z, sans) {
  const w = flagW(map) / map.dpr, out = [flagReach(w)];
  if (named(map)) out.push(zoneLabel(map, z, FLAG.name, w * 0.15, sans).box);
  return out;
}
// Sur la copie du monde en cours de dessin (map.eachCopy).
export function drawZoneFlags(map, g, zones, t, sans) {
  const dpr = map.dpr, w = flagW(map), C = mapInk();
  for (const [i, z] of zones.entries()) {
    const at = map.zoneSpots?.get(z.id) || z, [x, y] = map.toScreen(at.lon, at.lat);
    if (x < -w || x > map.w + w || y < -w || y > map.h + 2 * w) continue;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    drawPirateFlag(g, x * dpr, y * dpr, w, t && t + i * 0.37);
    g.restore();
    if (!named(map)) continue;
    const { font, dy } = zoneLabel(map, z, FLAG.name, 0, sans), X = x + (w / dpr) * 0.15;
    g.save();
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 3.5; g.strokeStyle = C.zoneNameHalo; g.strokeText(tr(z.name), X, y + dy);
    g.fillStyle = C.zoneName; g.fillText(tr(z.name), X, y + dy);
    g.restore();
  }
}
