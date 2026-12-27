// La mer de l'été, pour les jeux qui s'y laissent porter (la bouteille à la mer, la route des baleines) : le courant en un point,
// lu dans les courants de la carte (data/currents.js), et la dérive d'un flotteur. À part eux, seul le voilier (sim/sail.js) lit les courants.
import { CURRENTS } from '../../data/currents.js';

const FLOWS = CURRENTS.filter((c) => c.months !== 'winter'); // ceux qui coulent de juin à août
export const flowOf = (id) => FLOWS.find((c) => c.id === id);
const W = 360, H = 180, EDGE = 0.35, CALM = 0.15; // une case par degré ; un courant perd EDGE de sa force à ses bords ; CALM : nœuds, hors de tout courant, sur sa lancée
const rad = Math.PI / 180;

// L'axe d'un courant : ses points, le cap et la largeur en chacun, la longueur parcourue depuis le début.
const axes = new Map();
export function axisOf(id) {
  if (axes.has(id)) return axes.get(id);
  const { line } = flowOf(id), n = line.length / 4, pts = Array.from({ length: n }, (_, i) => ({ lon: line[i * 4] / 100, lat: line[i * 4 + 1] / 100, l: line[i * 4 + 2] / 100, r: line[i * 4 + 3] / 100 }));
  let nm = 0;
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], c = Math.cos(p.lat * rad), dx = (b.lon - a.lon) * c, dy = b.lat - a.lat, d = Math.hypot(dx, dy) || 1;
    if (i) nm += 60 * Math.hypot((p.lon - pts[i - 1].lon) * c, p.lat - pts[i - 1].lat);
    Object.assign(p, { nm, ux: dx / d, uy: dy / d, c }); // ux, uy : le sens du courant (est, nord)
  });
  axes.set(id, pts);
  return pts;
}
// Un point de l'axe, à nm milles du début, décalé de `side` (−1 : son bord droit, 1 : son bord gauche).
export function onAxis(id, nm, side = 0) {
  const pts = axisOf(id);
  let i = 1;
  while (i < pts.length - 1 && pts[i].nm < nm) i++;
  const a = pts[i - 1], b = pts[i], k = Math.max(0, Math.min(1, (nm - a.nm) / (b.nm - a.nm || 1))), w = side > 0 ? a.l : a.r, ux = a.ux + (b.ux - a.ux) * k, uy = a.uy + (b.uy - a.uy) * k;
  return { lon: round(a.lon + (b.lon - a.lon) * k - (uy * side * w) / a.c), lat: a.lat + (b.lat - a.lat) * k + ux * side * w, ux, uy };
}
const round = (lon) => ((lon + 540) % 360 + 360) % 360 - 180; // une longitude entre −180 et 180

// Le courant de chaque case : son numéro (1 et plus, 0 : aucun), sa force et son sens. Deux courants qui se touchent : le plus fort.
let grid = null;
function field() {
  if (grid) return grid;
  grid = { of: new Uint8Array(W * H), kn: new Float32Array(W * H), ux: new Float32Array(W * H), uy: new Float32Array(W * H) };
  FLOWS.forEach((c, k) => {
    for (const p of axisOf(c.id)) for (let o = -1; o <= 1.001; o += 0.2) {
      const w = o > 0 ? p.l : p.r, i = cell(p.lon - (p.uy * o * w) / p.c, p.lat + p.ux * o * w), kn = c.kn * (1 - EDGE * o * o);
      if (kn > grid.kn[i]) { grid.of[i] = k + 1; grid.kn[i] = kn; grid.ux[i] = p.ux; grid.uy[i] = p.uy; }
    }
  });
  return grid;
}
const cell = (lon, lat) => Math.max(0, Math.min(H - 1, Math.floor(90 - lat))) * W + ((Math.floor(lon + 180) % W) + W) % W;
// { id, kn, ux, uy } : le courant ici, à sa force habituelle × k[id] ; null : aucun.
export function currentAt(lon, lat, k = null) {
  const F = field(), i = cell(lon, lat);
  if (!F.of[i]) return null;
  const id = FLOWS[F.of[i] - 1].id;
  return { id, kn: F.kn[i] * (k?.[id] ?? 1), ux: F.ux[i], uy: F.uy[i] };
}
// Un flotteur ({ lon, lat, ux, uy }, son dernier cap) pendant tant d'heures, pas à pas. S'arrête à la côte (land : true).
const STEP = 6;
export function drift(router, f, hours, k = null) {
  for (let h = 0; h < hours && !f.land; h += STEP) {
    const c = currentAt(f.lon, f.lat, k), kn = c ? c.kn : f.ux || f.uy ? CALM : 0;
    if (c) { f.ux = c.ux; f.uy = c.uy; }
    if (!kn) return f;
    const nm = kn * Math.min(STEP, hours - h), lat = f.lat + (f.uy * nm) / 60, lon = round(f.lon + (f.ux * nm) / (60 * Math.max(0.2, Math.cos(f.lat * rad))));
    if (router.land[router.cellOf(lon, lat)]) { f.land = true; return f; }
    f.lon = lon; f.lat = lat;
  }
  return f;
}
// Les huit directions, comme on les dit : « vers le nord-est ».
const POINTS = ['est', 'nord-est', 'nord', 'nord-ouest', 'ouest', 'sud-ouest', 'sud', 'sud-est'];
export const wayWord = (ux, uy) => POINTS[((Math.round(Math.atan2(uy, ux) / (Math.PI / 4)) % 8) + 8) % 8];
