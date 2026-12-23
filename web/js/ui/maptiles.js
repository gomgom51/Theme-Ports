// Peinture d'une tuile des styles de carte (ui/mapstyle.js les commande, les garde et les pose). Ce module ne
// touche ni la page ni la carte : il reçoit tout ce qu'il lui faut (zoom, position, taille de l'interface, mois, textures)
// et rend une toile. Il tourne ainsi dans les travailleurs de fond (ui/maptiles-worker.js), à côté de la boucle du
// jeu, ou sur la page même quand le navigateur n'a pas de travailleurs (secours). Les cartes au trait (saisons, mode
// sombre) sont dans ui/tilechart.js, les cartes en pixels dans ui/tilepixel.js et ui/tilehd.js, les outils communs dans
// ui/tilekit.js.
import { COUNTRIES } from '../data/countries.js';
import { ALLIANCES, UNALIGNED, DISPUTED } from '../data/alliances.js';
import { off, frame, flush, shapes, decode, boxed, grain, milieu, snowRow, worldOffsets, dark, HEX, MILIEUX, FOREST, FARM, SNOW } from './tilekit.js';
import { chartTile } from './tilechart.js';
import { pixelTile, PIXEL_LAND } from './tilepixel.js';
import { hdTile } from './tilehd.js';

// Textures du domaine public (NASA, USGS, NOAA) tirées par tools/map/textures.py, et celles qu'il faut à chaque style.
export const TEX = {
  depth: 'cartes/profondeur.jpg', land: 'cartes/terre.jpg', relief: 'cartes/relief.jpg', shade: 'cartes/ombre.jpg',
  milieux: 'cartes/milieux.png', alt: 'cartes/altitude.png', lights: 'cartes/lumieres.jpg',
};
export const NEED = {
  seasons: ['depth', 'land', 'relief', 'milieux', 'alt'], dark: ['depth', 'land', 'relief', 'lights'],
  pixel: ['depth', 'milieux', 'shade', 'alt'], fine: ['depth', 'milieux', 'shade', 'alt'], hd: ['depth', 'milieux', 'relief', 'alt'],
  paper: ['depth', 'milieux', 'alt'], political: ['depth', 'shade'],
};

// Données qu'un seul style lit, trop lourdes pour les autres (contours des pays de la carte politique : 250 Ko),
// chargées à son premier usage. styleData(st) : promesse tenue quand le style a les siennes ; hasStyleData(st) : déjà là.
let countryLoading = null, countryShapes = null;
export const hasStyleData = (st) => st !== 'political' || !!countryShapes;
export function styleData(st) {
  if (st !== 'political') return Promise.resolve();
  return (countryLoading ||= import('../data/countryshapes.js').then((m) => { countryShapes = m; }));
}

// Une tuile : job = { st (style), kL (pixels de l'écran par degré), S (côté en pixels de l'écran),
// P (pixel de la carte pixel), tx, ty (rang de la tuile, posée sur le monde), dpr, ui (taille de l'interface),
// detailed (côtes détaillées), mo (mois de la partie, 0 = janvier : la neige ; −1 : l'été partout) } ; tex = les textures de NEED[st] et
// waters (images ou ImageBitmap).
const PAINTERS = { seasons: chartTile, dark: chartTile, pixel: pixelTile, fine: pixelTile, hd: hdTile, paper: paperTile, political: politicalTile };
export const paintTile = (job, tex) => PAINTERS[job.st](job, tex);

// ---------- Carte en papier découpé ----------
// Le monde en feuilles de papier superposées, comme une maquette découpée au laser (choix du propriétaire, 2026-12-22) :
// chaque aplat de profondeur est une feuille posée sur la plus profonde, avec son ombre douce ; la terre est un carton plus
// épais, puis une feuille de plus par palier d'altitude, un peu plus claire à chaque étage. Un carton de couleur par milieu
// naturel (la forêt en relief), blanc sous la neige du mois.
const PAPER = {
  sea: ['#bfe9ec', '#86d0de', '#4fb0cf', '#2f8bb8'], cuts: [0.62, 0.42, 0.22], // du haut-fond au grand large
  // un carton par milieu (ordre de MILIEUX) ; la forêt est un carton de plus, posé avec son ombre
  cards: ['#79b46c', '#bddb8f', '#e3d898', '#f5e0ab', '#d3d9c3', '#fafcfc'],
  steps: [[34, 0.1], [66, 0.2], [104, 0.32], [146, 0.46]], // étages : altitude (niveaux de 25 m), part de blanc
  waters: 0.35, margin: 14,
};
const CARDS = PAPER.cards.map(HEX);

function paperTile({ kL, S, tx, ty, dpr, ui, detailed, mo }, tex) {
  // z : les ombres rapetissent quand on dézoome, pour ne pas boucher les détroits ni cerner les îlots.
  const u = ui * dpr, z = Math.max(0.55, Math.min(1, kL / dpr / 25)), M = Math.ceil(PAPER.margin * u), F = frame(kL, S, tx, ty, M), W = F.W;
  const [c, g] = off(W, W), [lc, lg] = off(W, W);
  // Une feuille : là où la valeur (premier canal de src) dépasse cut, à bords doux (k : leur netteté), à la couleur ou à
  // l'image fill, éclaircie de white, posée avec son ombre.
  const im = new ImageData(W, W), bits = new Uint32Array(im.data.buffer);
  const sheet = (src, cut, k, fill, white, shadow) => {
    const from = cut - 128 / k, full = cut + 127 / k; // sous from, rien ; au-dessus de full, plein
    let any = false;
    for (let i = 0, o = 0; i < bits.length; i++, o += 4) {
      const v = src[o + 3] ? src[o] : 0;
      if (v <= from) { bits[i] = 0; continue; }
      any = true;
      bits[i] = v >= full ? 0xff000000 : ((v - cut) * k + 128) << 24;
    }
    if (!any) return false; // pas de feuille à cet étage sous cette tuile
    flush(lg); lg.putImageData(im, 0, 0);
    lg.globalCompositeOperation = 'source-in';
    if (typeof fill === 'string') { lg.fillStyle = fill; lg.fillRect(0, 0, W, W); } else lg.drawImage(fill, 0, 0);
    if (white) { lg.globalCompositeOperation = 'source-atop'; lg.fillStyle = `rgba(255,250,236,${white})`; lg.fillRect(0, 0, W, W); }
    g.save(); Object.assign(g, shadow); g.drawImage(lc, 0, 0); g.restore();
    return true;
  };
  const shadow = (color, x, y, blur) => ({ shadowColor: color, shadowOffsetX: x * u * z, shadowOffsetY: y * u * z, shadowBlur: blur * u * z });
  // Mer : la feuille du grand large, puis chaque feuille moins profonde par-dessus.
  g.fillStyle = PAPER.sea[3]; g.fillRect(0, 0, W, W);
  const depth = F.grab(tex.depth);
  for (const b of [2, 1, 0]) sheet(depth, PAPER.cuts[b] * 255, 40, PAPER.sea[b], 0, shadow('rgba(24,54,72,0.22)', 0.6, 1, 3.5));
  g.globalAlpha = PAPER.waters; F.put(g, tex.waters); g.globalAlpha = 1;
  // Terre : le carton, son ombre portée sur la mer.
  const sh = shapes(detailed), land = F.path(sh.rings, 0, true), coast = F.path(sh.coast, 2 / kL, false);
  g.save(); Object.assign(g, shadow('rgba(24,54,72,0.42)', 1.8, 3, 6)); g.fillStyle = PAPER.cards[FARM]; g.fill(land); g.restore();
  g.save(); g.clip(land);
  // Les milieux en aplats de carton, la forêt sur un carton de plus ; sous la neige du mois, le carton blanc.
  const mil = F.grab(tex.milieux), alt = F.grab(tex.alt), ground = g.createImageData(W, W), d = ground.data, wood = new Uint8ClampedArray(W * W * 4);
  for (let y = 0, o = 0; y < W; y++) {
    const lat = -(F.oy + y) / kL, snow = snowRow(lat, mo);
    for (let x = 0; x < W; x++, o += 4) {
      const k = snow((F.ox + x) / kL, alt[o], mil[o + 1]) > 0.5 ? SNOW : milieu(mil[o], mil[o + 1], mil[o + 2], lat);
      const q = CARDS[k === FOREST ? FARM : k];
      d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255;
      if (k === FOREST) wood[o] = wood[o + 3] = 255;
    }
  }
  const [cards, cg] = off(W, W);
  cg.putImageData(ground, 0, 0); g.drawImage(cards, 0, 0);
  if (sheet(wood, 128, 40, PAPER.cards[FOREST], 0, shadow('rgba(30,60,30,0.35)', 0.7, 1.1, 2))) {
    cg.globalAlpha = 0.85; cg.drawImage(lc, 0, 0); // la forêt garde sa couleur sur les étages
  }
  // Les étages du relief, une feuille par palier d'altitude.
  for (const [cut, white] of PAPER.steps) if (!sheet(alt, cut, 26, cards, white, shadow('rgba(58,48,26,0.42)', 1.1, 1.7, 2.6))) break;
  g.lineWidth = 3.2 * u * z; g.strokeStyle = 'rgba(255,252,242,0.9)'; g.stroke(coast); // tranche claire du carton
  g.restore();
  g.lineWidth = 0.7 * u; g.strokeStyle = 'rgba(70,90,92,0.55)'; g.stroke(coast);
  g.setLineDash([1.2 * u, 2.2 * u]); g.lineCap = 'round'; g.lineWidth = 1.1 * u; g.strokeStyle = 'rgba(120,96,60,0.55)';
  g.stroke(F.path(sh.borders, 1 / kL, false)); g.setLineDash([]);
  // Fibre du papier, puis la tuile découpée dans la grande toile (la marge porte les ombres venues d'à côté).
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.3;
  g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, W, W);
  const [t, tg] = off(S, S);
  tg.drawImage(c, -M, -M);
  return t;
}

// ---------- Carte politique ----------
// Un vieil atlas (choix du propriétaire, 2026-12-22) : la terre en papier crème, chaque pays lavé de sa couleur et cerné d'une
// bande plus franche le long de ses frontières. Les membres d'une même alliance (data/alliances.js) dans des tons de la même
// famille, les pays sans alliance en couleurs sourdes. Deux voisins n'ont jamais le même ton. Les territoires disputés en
// neutre hachuré, cernés de tirets (la convention des atlas) : la carte ne prend pas parti. La mer reste neutre : ses
// teintes ont déjà un sens (zones fragiles, piraterie, glaces).
const POL = {
  sea: ['#e4eeea', '#dbe8e6', '#d1e1e1', '#c7dadd'], cuts: [0.62, 0.42, 0.22], // du haut-fond au grand large
  waters: 0.3, paper: '#f6eeda', relief: 0.5,
  wash: 0.3, bands: [[26, 0.22], [17, 0.35], [9, 0.75]], bandTone: 0.84, // lavis du pays ; bande des frontières : traits (px) et force, ton
  // tons d'une famille : décalage de teinte, de saturation, de clarté
  tones: [[0, 0, 0], [-6, 6, -6], [6, -8, 5], [0, 8, -10]],
  disputed: '#f2efe9', hatch: 'rgba(92,92,92,0.42)', disputedEdge: 'rgba(70,70,70,0.7)',
};
const hsl = (h, s, l) => { // → [r, g, b]
  s /= 100; l /= 100;
  const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return [f(0), f(8), f(4)];
};
let POLI = null;
function politics() {
  if (POLI) return POLI;
  const fam = COUNTRIES.map((c) => ALLIANCES.findIndex((a) => a.codes.includes(c.c || c.n)));
  const near = COUNTRIES.map(() => []);
  const { PAYS, VOISINS } = countryShapes;
  for (const pr of VOISINS.split(',')) { const [a, b] = pr.split('-').map(Number); near[a].push(b); near[b].push(a); }
  // Les grands pays choisissent d'abord ; chacun prend le premier ton qu'aucun voisin de sa famille n'a déjà (le ton
  // de la famille d'abord, les autres pour les voisins ; les pays sans alliance partent chacun d'une couleur).
  const tone = new Int8Array(COUNTRIES.length).fill(-1);
  for (const i of COUNTRIES.map((_, i) => i).sort((a, b) => COUNTRIES[b].a - COUNTRIES[a].a)) {
    const n = fam[i] < 0 ? UNALIGNED.length : POL.tones.length, used = new Set(near[i].filter((j) => fam[j] === fam[i]).map((j) => tone[j]));
    let t = fam[i] < 0 ? i % n : 0;
    for (let k = 0; k < n && used.has(t); k++) t = (t + 1) % n;
    tone[i] = t;
  }
  const rgb = COUNTRIES.map((_, i) => {
    if (fam[i] < 0) return hsl(...UNALIGNED[tone[i]]);
    const a = ALLIANCES[fam[i]], [dh, ds, dl] = POL.tones[tone[i]];
    return hsl(a.h + dh, Math.max(0, a.s + ds), a.l + dl);
  });
  const disputed = new Set(COUNTRIES.map((c, i) => (DISPUTED.includes(c.c || c.n) ? i : -1)).filter((i) => i >= 0));
  // Contours des pays, chacun avec sa boîte.
  const shapesOf = PAYS.split('|').map((e) => { const at = e.indexOf(':'); return { i: +e.slice(0, at), rings: decode(e.slice(at + 1)).map(boxed) }; });
  for (const sh of shapesOf) Object.assign(sh, { x0: Math.min(...sh.rings.map((r) => r.x0)), x1: Math.max(...sh.rings.map((r) => r.x1)), y0: Math.min(...sh.rings.map((r) => r.y0)), y1: Math.max(...sh.rings.map((r) => r.y1)) });
  const litiges = countryShapes.LITIGES.split(';').map((r) => boxed(decode(r)[0]));
  // Pays disputés déjà dans la couche des litiges (Sahara occidental, Chypre du Nord…) : un seul trait de tirets.
  const inLitige = (c) => litiges.some((r) => c.x >= r.x0 && c.x <= r.x1 && -c.y >= r.y0 && -c.y <= r.y1);
  const edged = new Set([...disputed].filter((i) => !inLitige(COUNTRIES[i])));
  return (POLI = { rgb, shapesOf, disputed, edged, litiges });
}

function politicalTile({ kL, S, tx, ty, dpr, ui, detailed }, tex) {
  const u = ui * dpr, P = politics(), F = frame(kL, S, tx, ty), [c, g] = off(S, S);
  // Mer : la profondeur en quatre aplats très clairs, puis les eaux nationales.
  const sea = F.read((r) => F.put(r, tex.depth)), q = sea.data, flats = POL.sea.map(HEX), [c1, c2, c3] = POL.cuts.map((x) => x * 255);
  for (let o = 0; o < q.length; o += 4) {
    const v = q[o + 3] ? q[o] : 0, f = flats[v > c1 ? 0 : v > c2 ? 1 : v > c3 ? 2 : 3];
    q[o] = f[0]; q[o + 1] = f[1]; q[o + 2] = f[2]; q[o + 3] = 255;
  }
  g.putImageData(sea, 0, 0);
  g.globalAlpha = POL.waters; F.put(g, tex.waters); g.globalAlpha = 1;
  // Terre : le papier, un trait pâle de chaque pays (il comble l'écart entre ses contours simplifiés et les côtes du
  // jeu), puis chaque pays, lavis et bande, découpé sur ses contours.
  const sh = shapes(detailed), land = F.path(sh.rings, 0, true), coast = F.path(sh.coast, 2 / kL, false), near = Math.max(0.2, (14 * u) / kL);
  g.save(); g.clip(land);
  g.fillStyle = POL.paper; g.fillRect(0, 0, S, S);
  const shown = P.shapesOf.filter((s) => worldOffsets(F.lon0 - near, F.lon1 + near).some((o) => s.x1 + o >= F.lon0 - near && s.x0 + o <= F.lon1 + near) && s.y1 >= F.y0 - near && s.y0 <= F.y1 + near);
  const paths = shown.map((s) => [P.disputed.has(s.i) ? HEX(POL.disputed) : P.rgb[s.i], F.path(s.rings, near, true)]);
  const css = (rgb) => `rgb(${rgb.map(Math.round).join(',')})`;
  g.lineJoin = 'round'; g.lineWidth = 6 * u; g.globalAlpha = 0.5;
  for (const [rgb, p] of paths) { g.strokeStyle = css(rgb); g.stroke(p); }
  g.globalAlpha = 1; g.fillStyle = POL.paper;
  for (const [, p] of paths) g.fill(p);
  for (const [rgb, p] of paths) {
    g.save(); g.clip(p);
    g.globalAlpha = POL.wash; g.fillStyle = css(rgb); g.fillRect(0, 0, S, S);
    g.strokeStyle = css(dark(rgb, POL.bandTone));
    for (const [w, a] of POL.bands) { g.globalAlpha = a; g.lineWidth = w * u; g.stroke(p); }
    g.restore();
  }
  // Territoires disputés : zones de la couche des litiges et pays disputés, en neutre, hachures calées sur le monde.
  const zone = F.path(P.litiges, near, true);
  const edge = new Path2D(zone);
  for (const s of shown) {
    if (!P.disputed.has(s.i)) continue;
    const p = F.path(s.rings, near, true);
    zone.addPath(p);
    if (P.edged.has(s.i)) edge.addPath(p);
  }
  g.fillStyle = POL.disputed; g.fill(zone);
  g.save(); g.clip(zone); g.beginPath();
  const sp = Math.max(4, Math.round(6 * u));
  for (let k = -(((tx + ty) * S) % sp + sp) % sp; k < 2 * S; k += sp) { g.moveTo(k, 0); g.lineTo(k - S, S); }
  g.lineWidth = 0.9 * u; g.strokeStyle = POL.hatch; g.stroke(); g.restore();
  // Relief discret (lumière douce), liseré clair le long des côtes.
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = POL.relief;
  F.put(g, tex.shade); flush(g);
  g.lineWidth = 2.4 * u; g.strokeStyle = 'rgba(255,255,255,0.45)'; g.stroke(coast);
  g.restore();
  // Frontières : un filet blanc et un trait d'encre fin ; côtes à l'encre.
  const borders = F.path(sh.borders, 1 / kL, false);
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.lineWidth = 2.2 * u; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.stroke(borders);
  g.lineWidth = 0.7 * u; g.strokeStyle = 'rgba(64,56,48,0.6)'; g.stroke(borders);
  g.lineWidth = 0.9 * u; g.strokeStyle = 'rgba(40,66,84,0.8)'; g.stroke(coast);
  // Limites des territoires disputés en tirets, sur la terre seulement (la côte garde son trait).
  g.save(); g.clip(land); g.setLineDash([3 * u, 2.5 * u]); g.lineWidth = 1 * u; g.strokeStyle = POL.disputedEdge; g.stroke(edge); g.restore();
  return c;
}

// Légende des cartes qui en ont une (☰ → Affichage, sous le style de carte) : [couleur, nom, hachures].
export function mapKey(st) {
  if (st === 'fine' || st === 'pixel' || st === 'hd') return PIXEL_LAND.map(([, flat], k) => [flat, MILIEUX[k]]);
  if (st === 'paper') return PAPER.cards.map((card, k) => [card, MILIEUX[k]]);
  if (st !== 'political') return [];
  const css = ([h, s, l]) => `hsl(${h} ${s}% ${l}%)`;
  return [...ALLIANCES.map((a) => [css([a.h, a.s, a.l]), a.n]), [css(UNALIGNED[0]), 'Sans alliance'], [POL.disputed, 'Territoires disputés', true]];
}
