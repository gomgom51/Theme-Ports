// Les régions du monde sur la carte (« Seul maître à bord », Maître des mers, choix du propriétaire 2026-12-15) : les routes
// habituelles d'une région prennent la couleur de son maître (sim/seas.js), avec le nom de la région en mer, tant que la
// page 🚩 est ouverte (victoryPanel, mapSeas) ou toujours (☰ → Affichage → Régions sur la carte). La terre recouvre la teinte.
import { PORTS } from '../data/ports.js';
import { LANES } from '../data/lanes.js';
import { REGIONS, regionAt } from '../sim/regions.js';
import { readFlag, writeFlag, KEYS } from './storage.js';

let shown = null;
export function seaMapShown() {
  if (shown == null) shown = readFlag(KEYS.seaMap, false);
  return shown;
}
export function setSeaMapShown(on) {
  shown = !!on;
  writeFlag(KEYS.seaMap, shown);
}

// La zone d'une région s'étend jusqu'à RADIUS degrés d'arc de son port le plus proche, la couleur s'y effaçant sur le
// dernier 1 / EDGE. Dans la zone, la couleur suit seulement les routes que prennent les navires entre deux ports
// (data/lanes.js, tools/build_lanes.mjs ; choix du propriétaire 2026-12-17 : « just apply colors on the lines, only when
// they are in the initial zones you painted ») : les navires passent sur la couleur la plus dense. ALPHA au plus fort.
// CELL cases par degré (celles de data/lanes.js) : assez fines pour que la limite entre deux maîtres reste nette (sans
// fondu, deux couleurs mêlées feraient une troisième compagnie : rouge + citron = orange).
const CELL = LANES.cell, W = 360 * CELL, H = 180 * CELL, RADIUS = 15, EDGE = 3, ALPHA = 0.62;
// Une case compte comme route à partir de `from` routes entre ports, à pleine force à `full` (échelle logarithmique),
// `floor` pour la plus faible ; son halo s'étend sur `glow` cases et s'éteint en puissance `fade`.
const LANE = { from: 25, full: 250, floor: 0.6, glow: 5, fade: 1.3 };
// Cartes en pixels (Pixel, Pixel fin ; choix du propriétaire 2026-12-15) : leur mer sombre et texturée boit la teinte, la
// couleur du maître y est donc plus franche (alpha au plus fort), plus encore pour les bleus et turquoises (teinte entre
// seaHue[0] et seaHue[1] degrés), qui sinon se confondent avec la mer.
const STRONG = { alpha: 0.72, seaAlpha: 0.88, seaHue: [170, 235] };
// Le nom de chaque région, posé en mer (longitude, latitude).
const LABEL_AT = {
  eun: [-1, 59], med: [18, 35.2], noi: [34, 43.4], afn: [-17, 30], afo: [-14, -4], afe: [52, -24],
  moy: [61, 11.5], asu: [86, 9], ase: [112, 6.5], aes: [136, 28], amn: [-60, 35], amc: [-60, 21],
  ams: [-28, -27], oce: [163, -33], arc: [55, 75], ala: [-150, 55],
};

// La force des routes habituelles sur chaque case (0 à 1) : chaque case de data/lanes.js avec son halo.
function laneGrid() {
  const lane = new Float32Array(W * H), bin = atob(LANES.data), G = LANE.glow;
  const lo = Math.log1p(LANE.from), span = Math.log1p(LANE.full) - lo, disk = [];
  for (let dy = -G; dy <= G; dy++) for (let dx = -G; dx <= G; dx++) {
    const d = Math.hypot(dx, dy);
    if (d <= G + 0.5) disk.push([dx, dy, Math.pow(Math.max(0, 1 - d / (G + 1)), LANE.fade)]);
  }
  let at = 0, c = -1;
  const next = () => { let v = 0, sh = 0, b; do { b = bin.charCodeAt(at++); v += (b & 127) * 2 ** sh; sh += 7; } while (b & 128); return v; };
  while (at < bin.length) {
    c += next();
    const s = Math.min(1, (Math.log1p(next()) - lo) / span);
    if (s <= 0) continue;
    const v = LANE.floor + (1 - LANE.floor) * s, cx = c % W, cy = (c / W) | 0;
    for (const [dx, dy, f] of disk) {
      const y = cy + dy;
      if (y < 0 || y >= H) continue;
      const i = y * W + ((cx + dx + W) % W);
      if (v * f > lane[i]) lane[i] = v * f;
    }
  }
  return lane;
}

// Pour chaque case (1 / CELL degré) : la région du port le plus proche (à moins de RADIUS degrés) et la force de la teinte
// (route habituelle × bord de la zone).
let grid = null;
function nearGrid() {
  if (grid) return grid;
  const rad = Math.PI / 180, ix = new Int8Array(W * H).fill(-1), k = new Float32Array(W * H), lane = laneGrid();
  const pts = REGIONS.flatMap((r) => r.ports.filter((p) => PORTS[p]).map((p) => ({ ix: r.ix, la: PORTS[p].lat * rad, lo: PORTS[p].lon * rad, s: Math.sin(PORTS[p].lat * rad), c: Math.cos(PORTS[p].lat * rad) })));
  for (let y = 0; y < H; y++) {
    const la = (90 - (y + 0.5) / CELL) * rad, sl = Math.sin(la), cl = Math.cos(la);
    for (let x = 0; x < W; x++) {
      if (!lane[y * W + x]) continue; // loin des routes : rien à peindre
      const lo = (-180 + (x + 0.5) / CELL) * rad;
      let best = -2, bi = -1;
      for (const p of pts) {
        const d = sl * p.s + cl * p.c * Math.cos(lo - p.lo); // cosinus de la distance : le plus grand est le plus proche
        if (d > best) { best = d; bi = p.ix; }
      }
      const deg = Math.acos(Math.min(1, best)) / rad;
      if (deg < RADIUS) { ix[y * W + x] = bi; k[y * W + x] = lane[y * W + x] * Math.min(1, (1 - deg / RADIUS) * EDGE); }
    }
  }
  grid = { ix, k };
  return grid;
}

// La clé de ce qu'il y a à peindre : maître et couleur de chaque région (vide : rien à peindre).
export function seaMapKey(state) {
  if (!state?.seaRulers?.some((r) => r != null)) return '';
  return state.seaRulers.map((r) => (r == null ? '-' : state.companies[r]?.color || '-')).join(',');
}
// Teinte (degrés) d'une couleur [r, g, b].
function hueOf([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx === mn) return -1;
  const h = mx === r ? (g - b) / (mx - mn) : mx === g ? 2 + (b - r) / (mx - mn) : 4 + (r - g) / (mx - mn);
  return (h * 60 + 360) % 360;
}
// Couleur [r, g, b] du maître de chaque région (null : personne).
function rulerRgb(state) {
  return state.seaRulers.map((r) => {
    const col = r == null ? null : state.companies[r]?.color;
    return col && /^#[0-9a-f]{6}$/i.test(col) ? [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) : null;
  });
}
// Bleus et turquoises : proches de la mer elle-même.
const seaLike = (c) => { const h = hueOf(c); return h >= STRONG.seaHue[0] && h <= STRONG.seaHue[1]; };

let tint = { key: null, canvas: null };
// Le calque de la teinte (W × H, monde entier), refait quand un maître change ; strong : cartes en pixels (STRONG).
export function seaTint(state, strong = false) {
  const key = seaMapKey(state) && `${seaMapKey(state)}|${strong ? 1 : 0}`;
  if (!key) return null;
  if (tint.key === key) return tint.canvas;
  const { ix, k } = nearGrid();
  const cv = tint.canvas || document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), img = g.createImageData(W, H);
  const rgb = rulerRgb(state);
  const alpha = rgb.map((c) => (!c || !strong ? ALPHA : seaLike(c) ? STRONG.seaAlpha : STRONG.alpha));
  for (let i = 0; i < W * H; i++) {
    const c = ix[i] >= 0 ? rgb[ix[i]] : null;
    if (!c) continue;
    img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = Math.round(alpha[ix[i]] * k[i] * 255);
  }
  g.putImageData(img, 0, 0);
  tint = { key, canvas: cv };
  return cv;
}

// Cartes en pixels : même franche, la couleur d'un maître bleu ou turquoise se lit comme de la mer plus claire ; une
// trame claire par-dessus (MARKS, dessinée par map.js sur la grille de pixels de la carte) la distingue : des hachures
// « \ » (kind 'hatch', une ligne toutes les `hatch` cases, à rebours des eaux nationales « / » et de la pluie des
// ouragans) ou des points (kind 'dots', deux par carré de `dots` cases).
export const MARKS = { kind: 'hatch', color: 'rgba(251,248,241,0.55)', hatch: 5, dots: 4 };
let marks = { key: null, canvas: null };
// Le masque de la trame (W × H, alpha = force de la teinte), seulement sur les régions d'un maître bleu ou turquoise.
export function seaMarks(state) {
  const key = seaMapKey(state);
  if (!key) return null;
  if (marks.key === key) return marks.canvas;
  const rgb = rulerRgb(state), on = rgb.map((c) => !!c && seaLike(c));
  let canvas = null;
  if (on.some(Boolean)) {
    const { ix, k } = nearGrid();
    canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d'), img = g.createImageData(W, H);
    for (let i = 0; i < W * H; i++) if (ix[i] >= 0 && on[ix[i]]) { img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = Math.round(k[i] * 255); }
    g.putImageData(img, 0, 0);
  }
  marks = { key, canvas };
  return canvas;
}

// Les noms des régions tenues, en mer, à la couleur de leur maître (labels : [{ lon, lat, name, color }]).
export function seaLabels(state) {
  return (state?.seaRulers || []).map((r, i) => (r == null ? null : { lon: LABEL_AT[regionAt(i).id][0], lat: LABEL_AT[regionAt(i).id][1], name: regionAt(i).name, color: state.companies[r]?.color || '#333' })).filter(Boolean);
}
