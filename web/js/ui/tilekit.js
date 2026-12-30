// Outils communs aux peintres de tuiles de la carte (ui/maptiles.js, ui/tilechart.js, ui/tilepixel.js) : toiles de
// travail, textures posées sur la tuile, contours découpés, grain du papier, milieux naturels et neige des saisons.
// Rien ici ne touche la page : ce code tourne aussi dans les travailleurs de fond.
import { LAND_DETAILED, LAND_COARSE } from '../data/world.js';
import { BORDERS } from '../data/countries.js';
import { BAYER as TRAME, clamp01, rgb as HEX } from './pixmath.js';

export { HEX, clamp01 };
export const dark = (c, k) => c.map((v) => v * k);
// Tirage fixe pour la place (i, j), de 0 à 1 : le même d'une tuile à l'autre.
export const draw = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 974634777) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Trame ordonnée 4 × 4 : les limites entre deux tons s'emmêlent en damier, comme en pixel art.
export const BAYER = TRAME.map((v) => (v + 0.5) / 16);

// Toile de travail : read = on y relit les pixels (gardée en mémoire vive) ; sinon elle peut rester sur la carte
// graphique. Hors de la page (travailleur), une OffscreenCanvas, toujours peinte par le processeur : la carte graphique ne fait
// qu'une chose à la fois, et des tuiles peintes par elle faisaient attendre les images du jeu pendant les zooms (2026-12-23).
export const off = (w, h, read = false) => {
  const worker = typeof document === 'undefined';
  let c;
  if (worker) c = new OffscreenCanvas(w, h);
  else { c = document.createElement('canvas'); c.width = w; c.height = h; }
  const g = c.getContext('2d', read || worker ? { willReadFrequently: true } : undefined);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  return [c, g];
};
export const flush = (g) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };

// ---------- Une tuile et sa marge ----------
// Le cadre d'une tuile de S pixels, rang (tx, ty), à k pixels par degré, avec une marge de M pixels tout autour (ce qui
// déborde d'une tuile à l'autre : ombres, halos, distances à la côte). W : côté avec la marge.
//   put(g, img)  pose une texture du monde (équirectangulaire) sur la toile g
//   grab(img)    les pixels d'une texture du monde sous la tuile
//   path(items, m, closed) le chemin des contours qui touchent la tuile, à m degrés près
export function frame(k, S, tx, ty, M = 0) {
  const W = S + 2 * M, ox = tx * S - M, oy = ty * S - M; // coin de la toile, en pixels du monde
  const lon0 = ox / k, lon1 = (ox + W) / k, y0 = oy / k, y1 = (oy + W) / k, offs = worldOffsets(lon0, lon1);
  const put = (g, img) => {
    for (const o of offs) { g.setTransform(k, 0, 0, k, o * k - ox, -oy); g.drawImage(img, -180, -90, 360, 180); }
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
  let rg = null;
  const read = (draw) => {
    if (!rg) rg = off(W, W, true)[1];
    flush(rg); rg.clearRect(0, 0, W, W); draw(rg);
    return rg.getImageData(0, 0, W, W);
  };
  return {
    S, M, W, k, ox, oy, lon0, lon1, y0, y1, put, read,
    grab: (img) => read((g) => put(g, img)).data,
    path: (items, m, closed) => tilePath(items, [lon0, lon1, y0, y1, m], k, ox, oy, closed),
  };
}
// Copies du monde (décalages de 360°) qui touchent la bande de longitudes [lon0, lon1].
export function worldOffsets(lon0, lon1) {
  const out = [];
  for (let o = Math.floor((lon0 + 180) / 360) * 360; o - 180 < lon1; o += 360) out.push(o);
  return out;
}

// ---------- Contours, découpés pour les tuiles ----------
// Chaque anneau de terre (pour remplir) et des tronçons de 48 points (pour les traits), chacun avec sa boîte : une
// tuile ne trace que ce qui la touche, pas les côtes du monde entier (un trait large sur tout le monde coûtait cher).
const SHAPES = {};
export function decode(str) {
  return str.split(';').map((ring) => {
    const v = ring.split(','), q = new Float32Array(v.length);
    let x = 0, y = 0;
    for (let i = 0; i < v.length; i += 2) { x += +v[i]; y += +v[i + 1]; q[i] = x / 100; q[i + 1] = -y / 100; }
    return q;
  });
}
export function boxed(q) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < q.length; i += 2) { x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); y0 = Math.min(y0, q[i + 1]); y1 = Math.max(y1, q[i + 1]); }
  return { q, x0, y0, x1, y1 };
}
function chunks(lines, closed) {
  const out = [];
  for (const q0 of lines) {
    const q = closed ? Float32Array.from([...q0, q0[0], q0[1]]) : q0;
    for (let i = 0; i < q.length - 2; i += 96) out.push(boxed(q.subarray(i, Math.min(q.length, i + 98))));
  }
  return out;
}
export function shapes(detailed) {
  const k = detailed ? 'detailed' : 'coarse';
  if (!SHAPES[k]) {
    const rings = decode(detailed ? LAND_DETAILED : LAND_COARSE);
    SHAPES[k] = { rings: rings.map(boxed), coast: chunks(rings, true), borders: (SHAPES.borders ||= chunks(decode(BORDERS), false)) };
  }
  return SHAPES[k];
}
// Chemin des formes qui touchent la boîte [lon0, lon1] × [y0, y1] (+ marge m, en degrés), dans le repère de la tuile :
// x = lon × k − ox, y = −lat × k − oy, pour chaque copie du monde.
export function tilePath(items, [lon0, lon1, y0, y1, m], k, ox, oy, closed) {
  const p = new Path2D();
  for (const o of worldOffsets(lon0 - m, lon1 + m)) {
    for (const it of items) {
      if (it.x1 + o < lon0 - m || it.x0 + o > lon1 + m || it.y1 < y0 - m || it.y0 > y1 + m) continue;
      const q = it.q;
      p.moveTo((q[0] + o) * k - ox, q[1] * k - oy);
      for (let i = 2; i < q.length; i += 2) p.lineTo((q[i] + o) * k - ox, q[i + 1] * k - oy);
      if (closed) p.closePath();
    }
  }
  return p;
}

// ---------- Papier ----------
let GRAIN = null; // grain du papier : taches douces et fibres, 512 px qui se répètent, posés sur le monde
export function grain() {
  if (GRAIN) return GRAIN;
  const [c, g] = off(512, 512), im = g.createImageData(512, 512);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const blot = new Float32Array(64 * 64).map(() => rnd());
  const B = (a, b) => blot[((b & 63) * 64) + (a & 63)];
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const bx = x / 8, by = y / 8, x0 = bx | 0, y0 = by | 0, fx = bx - x0, fy = by - y0;
    const v = (B(x0, y0) * (1 - fx) + B(x0 + 1, y0) * fx) * (1 - fy) + (B(x0, y0 + 1) * (1 - fx) + B(x0 + 1, y0 + 1) * fx) * fy;
    const n = rnd(), a = Math.max(0, (v - 0.5) * 30) + (n > 0.985 ? 40 : n * 10);
    const o = (y * 512 + x) * 4;
    im.data[o] = 120; im.data[o + 1] = 98; im.data[o + 2] = 60; im.data[o + 3] = a;
  }
  g.putImageData(im, 0, 0);
  return (GRAIN = c);
}

// ---------- Milieux naturels ----------
// Une couleur = un milieu, toujours le même (légende) : forêt, prairies et cultures, herbes sèches, désert, toundra,
// glace. La texture des milieux (tools/map/textures.py) garde, lissés, la verdure (rouge), la clarté (vert) et la
// glace (bleu) du satellite ; le relief n'y entre pas (il éclaire ou ombre la couleur, sans la changer).
export const MILIEUX = ['Forêt', 'Cultures et prairies', 'Herbes sèches et maquis', 'Désert', 'Toundra', 'Glace et neige'];
export const FOREST = 0, FARM = 1, DESERT = 3, SNOW = 5;
const MIL = { forest: 0.03, dark: 0.165, farm: -0.03, dry: -0.095, tundraLat: 55, tundraGreen: 0.015 };
export function milieu(r, g, b, lat) {
  if (b > 127) return SNOW;
  const gr = (r / 255) * 0.3 - 0.15, L = (g / 255) * 0.6, forest = gr > MIL.forest && L < MIL.dark;
  if (forest) return FOREST;
  if (Math.abs(lat) > MIL.tundraLat && gr < MIL.tundraGreen) return 4;
  return gr > MIL.farm ? FARM : gr > MIL.dry ? 2 : DESERT;
}

// ---------- Neige des saisons ----------
// Un décor (la simulation ne la lit jamais) : la température moyenne du mois au niveau de la mer d'après la latitude, plus
// douce en hiver sur les côtes ouest de l'Europe et de l'Amérique du Nord (courants tièdes), moins le froid de l'altitude ;
// il neige sous zéro. Réglée à l'œil.
const COLD = {
  equator: 27, lat2: 0.0085, swing: 0.27, // °C à l'équateur, perte en latitude², amplitude été-hiver par degré de latitude
  peak: 0.3, // mois du cœur de l'hiver dans l'hémisphère nord (0,3 : fin janvier)
  alt: 0.115, // °C perdus par niveau de la texture d'altitude (25 m par niveau : 4,6 °C par km)
  gulf: 11, pacific: 8, // douceur d'hiver des côtes ouest, en °C
  light: 0.02, // °C gagnés par niveau de clarté du sol (un désert clair garde moins la neige qu'une forêt sombre)
  from: 0.5, over: 3, // la neige commence sous 0,5 °C et couvre tout 3 °C plus bas
};
// month : 0 = janvier ; négatif = sans saisons, l'été des deux côtés de l'équateur (reste la neige qui ne fond jamais).
// Ce mois-là, à la latitude lat : une fonction (lon, altitude, clarté) → part du sol sous la neige, de 0 à 1.
export function snowRow(lat, month) {
  const al = Math.abs(lat), season = month < 0 ? (lat >= 0 ? -1 : 1) : Math.cos(((month - COLD.peak) / 12) * Math.PI * 2), winter = Math.max(0, season);
  const T0 = COLD.equator - COLD.lat2 * al * al - COLD.swing * al * season * (lat >= 0 ? 1 : -1);
  return (lon0, alt, light) => {
    const lon = ((lon0 + 540) % 360) - 180;
    const mild = lat <= 35 ? 0 : lon > -14 && lon < 32 ? COLD.gulf * Math.min(1, (32 - lon) / 20) : lon < -115 ? COLD.pacific : 0;
    return clamp01((COLD.from - (T0 + mild * winter - alt * COLD.alt + (light - 90) * COLD.light)) / COLD.over);
  };
}
