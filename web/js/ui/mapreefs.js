// Les récifs de corail sur la carte (choix du propriétaire, 2026-12-23) : un lagon clair sur la mer, où la lumière danse, et
// des massifs de corail vus d'en haut ; « greyer » quand une marée noire ou une vague de chaleur l'a blanchi (sim/reefs.js).
// Le même contour que lit la simulation (data/reefs.js), fondu comme l'eau noire des pirates (ui/mapzones.js, qui prête son
// contour, son fondu et ses toiles accrochées au monde). Les coraux s'effacent sous les routes affichées : une flèche rouge
// se perdait sur du corail rouge. Un pavillon de réserve (ui/mapflag.js) s'y dresse : de près, ou de partout s'il est gris.
import { tr } from '../i18n.js';
import { REEFS } from '../data/reefs.js';
import { Rng } from '../sim/util.js';
import { mapInk } from './mapink.js';
import { mapSize } from './mapships.js';
import { mapStyle, pixelStyle, pixelSize } from './mapstyle.js';
import { tiledNoise } from './mapice.js';
import { distances, clearings, growth, sheet, drawZoneSheets, zoneLabel } from './mapzones.js';
import { drawReefFlag, flagReach } from './mapflag.js';
import { BAYER, clamp01 } from './pixel.js';

// Tailles en px à 1920 × 1080, à la vue du monde.
const LAGOON = {
  out: 13, in: 12, on: 0.6, wisp: 5, drift: 33, coast: 1.5, // le fondu, comme WATER (ui/mapzones.js)
  most: 3, area: 2.4e6, // tout grandit moins vite que la carte, × most au plus ; pixels d'une toile, au plus
  net: 118, net2: 0.73, speed: [[2.6, 1.3], [-1.9, 1.8]], // les deux filets de lumière : côté du motif, px par seconde
  steps: { pixel: 6, fine: 9 }, // cartes en pixels : marches du fondu (16 sur une grille plus fine)
  step: 7.4, head: [2.4, 6.3], keep: 0.8, beds: [0.43, 0.592], // l'écart entre deux massifs, leur rayon, la part gardée, et sur quels fonds
  path: [[17, 0.3], [14, 0.4], [11, 0.6], [8.5, 1]], // sous une route : largeur effacée, et de combien
};
// Quelques atolls (demande du propriétaire, 2026-12-23) : lon, lat, rayon en px. Hors des routes entre ports, et loin du pavillon.
const ATOLLS = {
  mer_rouge: [[39.9, 16.6, 6]],
  barriere: [[151.5, -19.3, 9.5], [152.5, -22.6, 7.5]],
  bahamas: [[-77, 23.9, 8.5], [-74.3, 22.2, 6.5]],
  belize: [[-87.4, 18, 7], [-86.7, 20.1, 5.5]],
  maldives: [[72.7, 10.4, 6], [72.8, 6.4, 7.5], [73.2, -0.8, 6]],
  triangle: [[124.2, -6.3, 8.5], [129.4, -5.7, 8], [121.7, -6.9, 6]],
};
const FLAG = { w: 28, step: 0.25, most: 1.75, from: 1.4, name: 12, nameFrom: 1.7 }; // largeur ; à partir de ce zoom (× la vue du monde), puis son nom

const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const css = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`;

// ---------- Le filet de lumière : les bords d'un pavage déformé, peint une fois ----------
const TILE = 320;
let net = null;
function caustics() {
  if (net) return net;
  const rng = new Rng(41), N = 11, cell = TILE / N, P = Array.from({ length: N * N }, () => [rng.next(), rng.next()]);
  const bend = tiledNoise(new Rng(5), TILE, [[6, 1]]), soft = tiledNoise(new Rng(9), TILE, [[4, 1]]), [c, g] = sheet(TILE, TILE), im = new ImageData(TILE, TILE);
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const X = (x + 26 * (bend(x, y) - 0.5)) / cell, Y = (y + 26 * (bend(y + 70, x) - 0.5)) / cell, i = Math.floor(X), j = Math.floor(Y);
    let f1 = 9, f2 = 9; // les deux germes les plus proches
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
      const q = P[((j + b + N) % N) * N + ((i + a + N) % N)], d = Math.hypot(i + a + q[0] - X, j + b + q[1] - Y);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    im.data[(y * TILE + x) * 4 + 3] = 255 * (0.7 * (1 - smooth(0, 0.1, f2 - f1)) + 0.3 * (1 - smooth(0, 0.42, f2 - f1))) * smooth(0.3, 0.75, soft(x, y));
  }
  g.putImageData(im, 0, 0);
  return (net = c);
}
const nets = new Map();
function netOf(S, color, a, pix) {
  const key = `${S}|${color}|${a}|${pix}`;
  if (nets.has(key)) return nets.get(key);
  if (nets.size > 40) nets.clear();
  const [c, g] = sheet(S, S, pix);
  g.imageSmoothingQuality = 'high'; g.drawImage(caustics(), 0, 0, S, S);
  if (pix) crisp(g, S, S, 70);
  g.globalCompositeOperation = 'source-in'; g.globalAlpha = a; g.fillStyle = color; g.fillRect(0, 0, S, S);
  nets.set(key, c);
  return c;
}
// Cartes en pixels : un point est plein ou vide.
function crisp(g, w, h, from) {
  const im = g.getImageData(0, 0, w, h);
  for (let o = 3; o < im.data.length; o += 4) im.data[o] = im.data[o] > from ? 255 : 0;
  g.putImageData(im, 0, 0);
}

// ---------- Un massif de corail vu d'en haut, de rayon r : branches en étoile, tables, ou boules serrées ----------
function coralHead(g, { x, y, r, color, kind }, rng, P, grey) {
  const base = grey ? mix3(color, P.dead, 0.94) : color, dark = mix3(base, P.shade, 0.55), light = mix3(base, [255, 255, 255], grey ? 0.25 : 0.5);
  const oval = (a, b, c, d) => { g.beginPath(); g.ellipse(a, b, c, d, 0, 0, Math.PI * 2); g.fill(); };
  g.fillStyle = css(P.shade, 0.34); oval(x + r * 0.28, y + r * 0.42, r * 1.05, r * 0.86);
  if (P.glow && !grey) { g.shadowColor = css(base, 0.9); g.shadowBlur = r * 1.3; }
  if (kind === 0) {
    const arms = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2 + rng.next() * 0.5, l = r * (0.7 + 0.4 * rng.next()), b = a + (rng.next() - 0.5) * 1.1;
      return [Math.cos(a) * l * 0.6, Math.sin(a) * l * 0.55, Math.cos(b) * l, Math.sin(b) * l * 0.9];
    });
    g.lineCap = 'round';
    for (const [w, c] of [[0.36, dark], [0.24, base]]) {
      g.strokeStyle = css(c); g.lineWidth = r * w; g.beginPath();
      for (const [a, b, c1, d] of arms) { g.moveTo(x, y); g.lineTo(x + a, y + b); g.lineTo(x + c1, y + d); }
      g.stroke(); g.shadowBlur = 0;
    }
    g.fillStyle = css(light);
    for (const [, , a, b] of arms) oval(x + a, y + b, r * 0.12, r * 0.12);
  } else for (let i = 0; i < (kind === 1 ? 4 : 9); i++) {
    const [a, l, R, flat] = kind === 1 ? [i * 1.9 + rng.next(), i ? r * 0.55 : 0, r * (i ? 0.5 : 0.74), 0.84] : [i * 2.4, r * 0.27 * Math.sqrt(i * 1.35), r * (0.32 + 0.1 * rng.next()), 1];
    const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l * 0.83;
    g.fillStyle = css(dark); oval(X + R * 0.14, Y + R * 0.22, R, R * flat); g.shadowBlur = 0;
    g.fillStyle = css(base); oval(X, Y, R * 0.93, R * 0.92 * flat);
    g.fillStyle = css(light, 0.8); oval(X - R * 0.27, Y - R * 0.27, R * 0.38, R * 0.3);
  }
  g.shadowBlur = 0;
}

// ---------- Un atoll vu d'en haut, de rayon r : un anneau de sable ouvert par des passes, des cocotiers dessus, un lagon dedans ----------
function atoll(g, { x, y, r }, rng, P, grey) {
  const dull = (c, k) => (grey ? mix3(c, P.dead, k) : c), N = 48, turn = rng.next() * 6.28, wob = [rng.next() * 6.28, rng.next() * 6.28];
  const at = (i, k) => { const a = (i / N) * Math.PI * 2, R = r * k * (1 + 0.1 * Math.sin(2 * a + wob[0]) + 0.05 * Math.sin(3 * a + wob[1])); return [x + Math.cos(a + turn) * R, y + Math.sin(a + turn) * R * 0.8]; };
  const line = (k, from = 0, to = N) => { g.beginPath(); for (let i = from; i <= to; i++) g[i > from ? 'lineTo' : 'moveTo'](...at(i, k)); };
  const stroke = (c, w, a = 1) => { g.strokeStyle = css(c, a); g.lineWidth = r * w; g.stroke(); };
  g.lineCap = g.lineJoin = 'round';
  line(1.02); stroke(dull(P.sand, 0.8), 0.95, grey ? 0.3 : 0.6); // le platier, sous l'eau claire
  line(0.8); const G = g.createRadialGradient(x, y, 0, x, y, r * 0.85); // le lagon, plus profond au milieu
  G.addColorStop(0, css(dull(P.deep, 0.6))); G.addColorStop(0.55, css(dull(P.mid, 0.7))); G.addColorStop(1, css(dull(P.sand, 0.6)));
  g.fillStyle = G; g.fill();
  line(1.33); stroke(dull(P.surf, 0.8), 0.07, grey ? 0.4 : 0.85); // les brisants
  // Trois îles inégales et trois passes ; chacune s'effile à ses deux bouts.
  const isles = [[1, 17, 0.42], [20, 26, 0.3], [30, 45, 0.36]], taper = (i, a, b) => Math.sin(((i - a + 0.8) / (b - a + 1.6)) * Math.PI) ** 0.6;
  const dots = (c, a, b, w, dx = 0, dy = 0, al = 1) => { g.fillStyle = css(c, al); g.beginPath(); for (let i = a; i <= b; i += 0.5) { const [X, Y] = at(i, 1), R = r * w * taper(i, a, b) / 2; g.moveTo(X + dx * r + R, Y + dy * r); g.arc(X + dx * r, Y + dy * r, R, 0, Math.PI * 2); } g.fill(); };
  for (const [a, b, w] of isles) dots(P.shade, a, b, w * 1.1, 0.05, 0.08, 0.4);
  for (const [a, b, w] of isles) dots(dull(P.beach, 0.6), a, b, w);
  for (const [a, b, w] of isles) { // des bosquets de cocotiers, inégaux, qui laissent voir la plage
    const trees = [];
    for (let i = a + 1; i < b; i += 0.9) { const R = r * w * (0.14 + 0.16 * rng.next()) * (0.55 + 0.45 * taper(i, a, b)), p = at(i + rng.next() - 0.5, 0.95 + 0.09 * rng.next()); if (rng.next() < 0.74) trees.push([...p, R]); }
    for (const [tone, dx, k] of [[P.palm[0], 0, 1], [P.palm[1], -0.28, 0.55]]) { g.fillStyle = css(dull(tone, 0.7)); g.beginPath(); for (const [X, Y, R] of trees) { g.moveTo(X + dx * R + R * k, Y + dx * R); g.arc(X + dx * R, Y + dx * R, R * k, 0, Math.PI * 2); } g.fill(); }
  }
}

// Un fondu en marches, tramé entre deux marches voisines seulement : tout l'un ou tout l'autre, il se lisait comme un grillage
// (remarque du propriétaire sur l'eau des pirates, 2026-12-23).
const stair = (v, steps, B) => Math.min(1, Math.floor(v * steps + B) / steps);

// ---------- Le lagon d'un récif : l'eau (base) et ses coraux (coral), à part pour les effacer sous une route ----------
function paint(map, z, Z, { k, look, dots, grey }) {
  const pix = pixelStyle(), dpr = map.dpr, s = mapSize().ui * dpr * growth(map, LAGOON.most), P = mapInk().reefs; // s : pixels de l'écran par px de LAGOON
  const X = z.poly.map((p) => p[0] * k), Y = z.poly.map((p) => -p[1] * k), pad = (LAGOON.out + 2 * LAGOON.wisp + 4) * s;
  const W = Math.max(...X) - Math.min(...X) + 2 * pad, H = Math.max(...Y) - Math.min(...Y) + 2 * pad;
  const q = pix ? pixelSize(map) : Math.ceil(Math.sqrt((W * H) / LAGOON.area)), u = s / q; // un point de la toile : q pixels de l'écran ; u : points par px de LAGOON
  const x = Math.floor((Math.min(...X) - pad) / q) * q, y = Math.floor((Math.min(...Y) - pad) / q) * q, w = Math.ceil(W / q) + 1, h = Math.ceil(H / q) + 1;
  const c = pix ? 1 : Math.max(1, Math.min(6, Math.round(1.5 * u))), cw = Math.ceil(w / c) + 1, ch = Math.ceil(h / c) + 1, e = c / u; // e : px de LAGOON par cellule
  const D = distances(cw, ch, X.map((v, i) => [(v - x) / (c * q), (Y[i] - y) / (c * q)])), deepest = D.reduce((a, b) => Math.max(a, b), 0) * e;
  const inn = Math.min(LAGOON.in, deepest * 0.6), out = Math.min(LAGOON.out, 4 + deepest * 0.6), wisp = Math.min(LAGOON.wisp, deepest * 0.3);
  const seed = Math.round(Math.abs(z.lon * 131 + z.lat * 7)) + 5, N = 64, noise = tiledNoise(new Rng(seed), N, [[N, 1]]), beds = tiledNoise(new Rng(seed + 1), N, [[N, 0.65], [N, 0.35]]);
  const bed = (px, py) => 0.7 * beds(px / 21, py / 17) + 0.3 * beds(px / 8 + 9, py / 7 + 3); // bancs de sable (bas) et fosses (haut)
  const img = new ImageData(cw, ch), steps = LAGOON.steps[mapStyle()] || 16;
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const n = j * cw + i, o = n * 4, U = (i * e) / LAGOON.drift, V = (j * e) / LAGOON.drift, d = D[n] * e + 2 * wisp * noise(U + V * 0.4, V * 1.25 - U * 0.2);
    const near = d < 0 ? LAGOON.on * smooth(-out, 0, d) : LAGOON.on + (1 - LAGOON.on) * Math.sin(Math.min(1, d / inn) * Math.PI / 2), b = bed(i * e, j * e);
    let a = (near + smooth(-out, inn, d)) / 2, deep = smooth(0.5, 0.78, b) * smooth(2, 14, d), sand = smooth(0.46, 0.26, b) * smooth(0, 9, d) * 0.85;
    if (pix) { const B = (BAYER[((j & 3) << 2) + (i & 3)] + 0.5) / 16; a = stair(a, steps, B); deep = stair(deep, steps, B); sand = stair(sand, steps, B); }
    let col = mix3(mix3(mix3(P.far, P.mid, smooth(-out * 0.5, 5, d)), P.deep, deep), P.sand, sand);
    if (grey) col = mix3(col, P.grey, 0.84);
    img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255 * a * P.a;
  }
  const [small, sg] = sheet(cw, ch), [base, bg] = sheet(w, h), [coral, cg] = sheet(w, h, pix);
  sg.putImageData(img, 0, 0);
  bg.imageSmoothingEnabled = !pix; bg.imageSmoothingQuality = 'high'; bg.drawImage(small, 0, 0, cw * c, ch * c);
  // Les massifs, dans le lagon seulement, chacun sur sa tache de sable.
  const rng = new Rng(seed + 20), step = LAGOON.step * u, heads = [], halo = grey ? P.grey : P.sand;
  const isles = ATOLLS[z.id].map(([lon, lat, r]) => ({ x: (lon * k - x) / q, y: (-lat * k - y) / q, r: r * u }))
    .filter((I, i, all) => !all.slice(0, i).some((o) => Math.hypot(I.x - o.x, I.y - o.y) < 1.4 * (I.r + o.r))); // de loin, deux atolls voisins se toucheraient
  const depth = (px, py) => D[Math.max(0, Math.min(ch - 1, Math.round(py / c))) * cw + Math.max(0, Math.min(cw - 1, Math.round(px / c)))] * e;
  for (let j = 0; j * step < h; j++) for (let i = 0; i * step < w; i++) {
    const px = (i + 0.5 * (j % 2) + 0.75 * rng.next()) * step, py = (j + 0.75 * rng.next()) * step * 0.92, b = bed(px / u, py / u), keep = rng.next(), size = rng.next(), hue = rng.next();
    const r = mix(...LAGOON.head, size ** 1.6) * u;
    if (depth(px, py) < 3 || b < LAGOON.beds[0] || b > LAGOON.beds[1] || keep > LAGOON.keep || isles.some((I) => Math.hypot(px - I.x, py - I.y) < I.r * 1.4 + r)) continue;
    heads.push({ x: px, y: py, r, color: P.corals[Math.floor(hue * P.corals.length)], kind: Math.floor(keep * 50) % 3 });
  }
  bg.globalCompositeOperation = 'source-atop';
  for (const { x: px, y: py, r } of heads) {
    const G = bg.createRadialGradient(px, py, r * 0.4, px, py, r * 2.1);
    G.addColorStop(0, css(halo, grey ? 0.4 : 0.75)); G.addColorStop(1, css(halo, 0));
    bg.fillStyle = G; bg.beginPath(); bg.arc(px, py, r * 2.1, 0, Math.PI * 2); bg.fill();
  }
  for (const m of heads) coralHead(cg, m, rng, P, grey);
  for (const I of isles) atoll(cg, I, rng, P, grey);
  if (pix) crisp(cg, w, h, 120);
  const cut = clearings(map, w, h, { x, y, k, q, pix }, pix ? 0 : (LAGOON.coast * mapSize().ui * dpr) / q, dots);
  if (pix) crisp(cut[1], w, h, 127);
  bg.globalCompositeOperation = 'destination-out'; bg.drawImage(cut[0], 0, 0);
  const [water, wg] = Z?.water?.width === w && Z.water.height === h ? [Z.water, Z.wg] : sheet(w, h);
  const side = Math.round((LAGOON.net * mapSize().ui * dpr * growth(map, LAGOON.most) ** 0.75) / q), a = P.netA * (grey ? 0.28 : 1);
  const tiles = [netOf(side, P.net, a, pix), netOf(Math.round(side * LAGOON.net2), P.net, a * 0.6, pix)];
  return { k, look, x, y, w, h, q, s, u, base, coral, water, wg, tiles: tiles.map((t) => wg.createPattern(t, 'repeat')), dots: dots.key, at: null };
}
// Les coraux, effacés en douceur sous les routes affichées (lines : points [lon, lat]).
function parted(Z, lines, key) {
  if (!lines.length) return Z.coral;
  if (Z.cutKey === key) return Z.cut;
  const [c, g] = Z.cut ? [Z.cut, Z.cutG] : sheet(Z.w, Z.h);
  Z.cut = c; Z.cutG = g; Z.cutKey = key;
  g.globalCompositeOperation = 'copy'; g.globalAlpha = 1; g.drawImage(Z.coral, 0, 0);
  g.globalCompositeOperation = 'destination-out'; g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  for (const line of lines) for (const off of [-360, 0, 360]) line.forEach(([lon, lat], i) => g[i ? 'lineTo' : 'moveTo'](((lon + off) * Z.k - Z.x) / Z.q, (-lat * Z.k - Z.y) / Z.q));
  for (const [width, a] of LAGOON.path) { g.globalAlpha = a; g.lineWidth = width * Z.u; g.stroke(); }
  return c;
}
// L'eau d'un récif à l'instant t, repeinte seulement quand la lumière avance d'un point, ou qu'une route change.
function ripple(Z, t, lines, key) {
  const off = LAGOON.speed.map(([a, b]) => [Math.round((a * Z.s * t - Z.x) / Z.q), Math.round((b * Z.s * t - Z.y) / Z.q)]), at = `${off}|${key}`;
  if (Z.at === at) return;
  Z.at = at;
  const g = Z.wg;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'copy'; g.globalAlpha = 1; g.drawImage(Z.base, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.94; g.drawImage(parted(Z, lines, key), 0, 0); g.globalAlpha = 1;
  Z.tiles.forEach((tile, i) => { tile.setTransform(new DOMMatrix([1, 0, 0, 1, ...off[i]])); g.fillStyle = tile; g.fillRect(0, 0, Z.w, Z.h); });
}

const isGrey = (map, z) => !!map.state?.reefs[z.id];
// Tous les récifs, sur la toile g. lines : les routes affichées (points [lon, lat]) ; t : secondes ; pale : opacité.
export function drawReefs(map, g, lines, t, pale = 1) {
  const key = lines.map((l) => `${l.length}|${l[0]}|${l[l.length - 1]}`).join(';');
  drawZoneSheets(map, g, 'reefs', REEFS, {
    look: (z) => `${mapStyle()}|${map.dpr}|${mapSize().ui}|${isGrey(map, z)}`,
    paint: (z, Z, o) => paint(map, z, Z, { ...o, grey: isGrey(map, z) }),
    ripple: (Z) => ripple(Z, t, lines, key),
  }, pale);
}

// ---------- Le pavillon et le nom ----------
const flagW = (map) => Math.round(FLAG.w * mapSize().ui * map.dpr * Math.round(growth(map, FLAG.most) / FLAG.step) * FLAG.step); // pixels de l'écran
const zoomed = (map, from) => map.view.scale > from * map.minScale;
// Les récifs qui montrent leur pavillon à ce zoom : tous de près, les gris de partout.
export const flaggedReefs = (map) => REEFS.filter((z) => zoomed(map, FLAG.from) || isGrey(map, z));
// Ce que prennent, autour du pied du mât, le pavillon et le nom : [gauche, haut, droite, bas], en px d'écran.
export function reefBoxes(map, z, sans) {
  const w = flagW(map) / map.dpr, out = [flagReach(w)];
  if (zoomed(map, FLAG.nameFrom)) out.push(zoneLabel(map, z, FLAG.name, w * 0.15, sans).box);
  return out;
}
// Sur la copie du monde en cours de dessin (map.eachCopy). Chaque pavillon à l'écran entre dans map.reefSpots, pour le clic.
export function drawReefFlags(map, g, t, sans) {
  const dpr = map.dpr, w = flagW(map), ink = mapInk().reefs, [l, up, r, b] = flagReach(w / dpr);
  for (const [i, z] of flaggedReefs(map).entries()) {
    const at = map.zoneSpots?.get(z.id) || z, [x, y] = map.toScreen(at.lon, at.lat);
    if (x < -w || x > map.w + w || y < -w || y > map.h + 2 * w) continue;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    drawReefFlag(g, x * dpr, y * dpr, w, t && t + i * 0.53, isGrey(map, z));
    g.restore();
    map.reefSpots.push({ id: z.id, x1: x + l, y1: y + up, x2: x + r, y2: y + b });
    if (!zoomed(map, FLAG.nameFrom)) continue;
    const { font, dy } = zoneLabel(map, z, FLAG.name, 0, sans), X = x + (w / dpr) * 0.15;
    g.save();
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 3.5; g.strokeStyle = ink.halo; g.strokeText(tr(z.name), X, y + dy);
    g.fillStyle = ink.name; g.fillText(tr(z.name), X, y + dy);
    g.restore();
  }
}
export const reefAtScreen = (map, x, y) => map.reefSpots?.find((o) => x >= o.x1 && x <= o.x2 && y >= o.y1 && y <= o.y2)?.id ?? null;
