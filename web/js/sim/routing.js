// Calcul des routes maritimes sur la grille mer/terre (0,5°).
// Un Dijkstra depuis le port de départ donne en une passe la route vers tous
// les autres ports ; le chemin en escalier est ensuite lissé (tirage de ficelle)
// et sa longueur recalculée en milles nautiques.
import { GRID } from '../data/world.js';
import { FAR_IDS, PORTS } from '../data/ports.js';
import { REEFS } from '../data/reefs.js';
import { inPoly } from './util.js';

const { w: W, h: H, res: RES } = GRID;
const N = W * H;
const NM_PER_DEG = 60;
// Détroits d'une seule cellule (tools/build_world.mjs) : route() compare avec et sans, et garde le plus court.
const NARROWS = { sonde: [105.75, -5.75], kanmon: [130.75, 33.75] }, NARROW_IDS = Object.keys(NARROWS);

function decodeMask(b64) {
  const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
  const land = new Uint8Array(N);
  for (let i = 0; i < N; i++) land[i] = (bin.charCodeAt(i >> 3) >> (i & 7)) & 1;
  return land;
}

export function haversineNm(lon1, lat1, lon2, lat2) {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r, dLon = (lon2 - lon1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 3440.065 * Math.asin(Math.min(1, Math.sqrt(a)));
}

// Petit tas binaire (clé flottante, valeur entière).
class Heap {
  constructor(cap) { this.k = new Float64Array(cap); this.v = new Int32Array(cap); this.n = 0; }
  push(key, val) {
    if (this.n >= this.k.length) {
      const k = new Float64Array(this.k.length * 2); k.set(this.k); this.k = k;
      const v = new Int32Array(this.v.length * 2); v.set(this.v); this.v = v;
    }
    let i = this.n++;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.k[p] <= key) break;
      this.k[i] = this.k[p]; this.v[i] = this.v[p]; i = p;
    }
    this.k[i] = key; this.v[i] = val;
  }
  pop() {
    const top = this.v[0], key = this.k[--this.n], val = this.v[this.n];
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= this.n) break;
      if (c + 1 < this.n && this.k[c + 1] < this.k[c]) c++;
      if (this.k[c] >= key) break;
      this.k[i] = this.k[c]; this.v[i] = this.v[c]; i = c;
    }
    this.k[i] = key; this.v[i] = val;
    return top;
  }
}

export class Router {
  constructor() {
    this.land = decodeMask(GRID.mask);
    this.canalOf = new Int8Array(N).fill(-1);
    this.canalIds = Object.keys(GRID.canals);
    this.canalIds.forEach((id, k) => { for (const c of GRID.canals[id]) this.canalOf[c] = k; });
    // Cellules côtières : légèrement pénalisées pour que les routes restent au large.
    this.coast = new Uint8Array(N);
    for (let c = 0; c < N; c++) {
      if (this.land[c]) continue;
      const row = (c / W) | 0, col = c % W;
      for (let dr = -1; dr <= 1 && !this.coast[c]; dr++) for (let dc = -1; dc <= 1; dc++) {
        const r = row + dr; if (r < 0 || r >= H) continue;
        if (this.land[r * W + (col + dc + W) % W]) { this.coast[c] = 1; break; }
      }
    }
    // Récifs que les navires profonds contournent (data/reefs.js) : une cellule touchée par le contour compte entière.
    this.reef = new Uint8Array(N);
    const e = RES / 2 - 0.01;
    for (const { poly, open } of REEFS) if (!open) {
      const lons = poly.map((p) => p[0]), lats = poly.map((p) => p[1]);
      for (let lat = Math.min(...lats) - RES; lat <= Math.max(...lats) + RES; lat += RES) for (let lon = Math.min(...lons) - RES; lon <= Math.max(...lons) + RES; lon += RES) {
        const c = this.cellOf(lon, lat), [x, y] = this.center(c);
        if ([[0, 0], [-e, -e], [e, -e], [-e, e], [e, e]].some(([dx, dy]) => inPoly(x + dx, y + dy, poly))) this.reef[c] = 1;
      }
    }
    this.narrowOf = new Uint8Array(N); // 0 : aucun ; k + 1 : le détroit NARROW_IDS[k]
    NARROW_IDS.forEach((id, k) => { this.narrowOf[this.cellOf(...NARROWS[id])] = k + 1; });
    this.portCell = {};
    for (const id of [...Object.keys(PORTS), ...FAR_IDS]) this.portCell[id] = this.nearestWater(PORTS[id].lon, PORTS[id].lat);
    this.cache = new Map();
    // Coût d'un pas vers chacun des 8 voisins, pour chaque ligne.
    this.stepCost = [];
    for (let row = 0; row < H; row++) {
      const lat = 90 - (row + 0.5) * RES;
      const dy = RES * NM_PER_DEG, dx = dy * Math.cos((lat * Math.PI) / 180);
      this.stepCost.push({ dx, dy, dd: Math.hypot(dx, dy) });
    }
  }

  cellOf(lon, lat) {
    const col = ((Math.floor((lon + 180) / RES) % W) + W) % W;
    const row = Math.min(H - 1, Math.max(0, Math.floor((90 - lat) / RES)));
    return row * W + col;
  }
  center(c) { return [-180 + ((c % W) + 0.5) * RES, 90 - (((c / W) | 0) + 0.5) * RES]; }

  isBlocked(c, closed) {
    if (this.land[c] || (this.reef[c] && closed.has('recifs')) || (this.narrowOf[c] && closed.has(NARROW_IDS[this.narrowOf[c] - 1]))) return true;
    const k = this.canalOf[c];
    return k >= 0 && closed.has(this.canalIds[k]);
  }

  nearestWater(lon, lat) {
    const start = this.cellOf(lon, lat);
    if (!this.land[start]) return start;
    let best = -1, bestD = Infinity;
    const r0 = (start / W) | 0, c0 = start % W;
    for (let rad = 1; rad < 12 && best < 0; rad++) {
      for (let dr = -rad; dr <= rad; dr++) for (let dc = -rad; dc <= rad; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
        const r = r0 + dr; if (r < 0 || r >= H) continue;
        const c = r * W + (c0 + dc + W) % W;
        if (this.land[c] || this.canalOf[c] >= 0) continue;
        const [x, y] = this.center(c);
        const d = haversineNm(lon, lat, x, y);
        if (d < bestD) { bestD = d; best = c; }
      }
    }
    return best;
  }

  // closed : canaux fermés (événement) ou interdits au navire (trop grand) ; « recifs » : le navire contourne les récifs ;
  // « sonde », « kanmon » : sans ce détroit (route(), qui compare).
  dijkstra(start, closed) {
    const dist = new Float32Array(N).fill(Infinity);
    const prev = new Int32Array(N).fill(-1);
    const heap = new Heap(4096);
    dist[start] = 0; heap.push(0, start);
    while (heap.n) {
      const c = heap.pop();
      const d = dist[c];
      const row = (c / W) | 0, col = c % W;
      for (let dr = -1; dr <= 1; dr++) {
        const r = row + dr; if (r < 0 || r >= H) continue;
        const sc = this.stepCost[r];
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const n = r * W + (col + dc + W) % W;
          if (this.isBlocked(n, closed)) continue;
          // Pas de diagonale qui coupe un coin de terre.
          if (dr && dc && (this.isBlocked(row * W + (col + dc + W) % W, closed) && this.isBlocked(r * W + col, closed))) continue;
          let step = dr && dc ? sc.dd : dr ? sc.dy : sc.dx;
          if (this.coast[n]) step *= 1.3;
          const nd = d + step;
          if (nd < dist[n] - 1e-3) { dist[n] = nd; prev[n] = c; heap.push(nd, n); }
        }
      }
    }
    return prev;
  }

  // Contournement d'un ouragan (sim/hurricanes.js) : le plus court chemin en mer de `from` à `to` (points [lon, lat]),
  // dans une fenêtre de `pad` degrés autour d'eux, où weight(lon, lat) ≥ 1 renchérit une cellule (l'œil et ses abords) ;
  // terre et canaux fermés interdits. Rend les points lissés, longitudes continues depuis `from`, ou null.
  detour(from, to, weight, closed = new Set(), pad = 8) {
    let tLon = to[0];
    while (tLon - from[0] > 180) tLon -= 360;
    while (tLon - from[0] < -180) tLon += 360;
    const lat1 = Math.min(84, Math.max(from[1], to[1]) + pad), lat0 = Math.max(-78, Math.min(from[1], to[1]) - pad);
    const col0 = Math.floor((Math.min(from[0], tLon) - pad + 180) / RES), row0 = Math.floor((90 - lat1) / RES);
    const nc = Math.ceil((Math.abs(tLon - from[0]) + 2 * pad) / RES) + 2, nr = Math.ceil((lat1 - lat0) / RES) + 2;
    const n = nc * nr;
    const lonOf = (i) => -180 + (col0 + (i % nc) + 0.5) * RES, latOf = (i) => 90 - (row0 + ((i / nc) | 0) + 0.5) * RES;
    const glob = (i) => { const r = row0 + ((i / nc) | 0); return r < 0 || r >= H ? -1 : r * W + (((col0 + (i % nc)) % W) + W) % W; };
    const locOf = (lon, lat) => {
      const lc = Math.floor((lon + 180) / RES) - col0, lr = Math.floor((90 - lat) / RES) - row0;
      return lc < 0 || lr < 0 || lc >= nc || lr >= nr ? -1 : lr * nc + lc;
    };
    const blocked = (g) => g < 0 || this.isBlocked(g, closed);
    // Les deux bouts sur l'eau (un port est souvent dans une cellule de terre).
    const water = (lon, lat) => {
      let i = locOf(lon, lat);
      if (i >= 0 && !blocked(glob(i))) return i;
      const g = this.nearestWater(lon, lat);
      if (g < 0) return -1;
      let [x, y] = this.center(g);
      x += 360 * Math.round((lon - x) / 360);
      i = locOf(x, y);
      return i;
    };
    const start = water(from[0], from[1]), end = water(tLon, to[1]);
    if (start < 0 || end < 0) return null;
    const w = new Float32Array(n);
    for (let i = 0; i < n; i++) w[i] = blocked(glob(i)) ? Infinity : weight(lonOf(i), latOf(i)) * (this.coast[glob(i)] ? 1.3 : 1);
    const dist = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), heap = new Heap(1024);
    dist[start] = 0; heap.push(0, start);
    while (heap.n) {
      const c = heap.pop();
      if (c === end) break;
      const d = dist[c], lr = (c / nc) | 0, lc = c % nc;
      const dy = RES * NM_PER_DEG, dx = dy * Math.cos((latOf(c) * Math.PI) / 180);
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const r = lr + dr, cc = lc + dc;
        if (r < 0 || cc < 0 || r >= nr || cc >= nc) continue;
        const k = r * nc + cc;
        if (w[k] === Infinity) continue;
        if (dr && dc && w[lr * nc + cc] === Infinity && w[r * nc + lc] === Infinity) continue; // pas de coin de terre coupé
        const nd = d + (dr && dc ? Math.hypot(dx, dy) : dr ? dy : dx) * w[k];
        if (nd < dist[k] - 1e-3) { dist[k] = nd; prev[k] = c; heap.push(nd, k); }
      }
    }
    if (dist[end] === Infinity) return null;
    const cells = [];
    for (let c = end; c >= 0; c = prev[c]) { cells.push(c); if (c === start) break; }
    cells.reverse();
    const pts = [from, ...cells.slice(1, -1).map((c) => [lonOf(c), latOf(c)]), [tLon, to[1]]];
    // Tirage de ficelle : un segment reste en mer et ne s'enfonce pas plus dans l'ouragan que ses deux bouts.
    const cost = (lon, lat) => { const i = locOf(lon, lat); return i < 0 ? Infinity : w[i]; };
    const clear = (a, b) => {
      const top = Math.max(cost(...a), cost(...b), 1.3);
      const k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (RES / 4)) + 1;
      for (let j = 1; j < k; j++) { const t = j / k; if (cost(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) > top) return false; }
      return true;
    };
    const out = [pts[0]];
    for (let at = 0; at < pts.length - 1;) {
      let j = pts.length - 1;
      while (j > at + 1 && !clear(pts[at], pts[j])) j--;
      out.push(pts[j]); at = j;
    }
    return out;
  }

  // Chemin de cellules -> points [lon, lat] avec longitudes continues (sans saut à ±180°).
  unwrap(cells) {
    const pts = [];
    let shift = 0, lastCol = null;
    for (const c of cells) {
      const col = c % W;
      if (lastCol !== null) {
        if (col - lastCol > W / 2) shift -= 360;
        else if (lastCol - col > W / 2) shift += 360;
      }
      lastCol = col;
      const [x, y] = this.center(c);
      pts.push([x + shift, y]);
    }
    return pts;
  }

  lineIsClear(a, b, closed) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (RES / 4)) + 1;
    for (let k = 1; k < n; k++) {
      const t = k / n;
      if (this.isBlocked(this.cellOf(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), closed)) return false;
    }
    return true;
  }

  smooth(pts, closed) {
    if (pts.length <= 2) return pts.slice();
    const out = [pts[0]];
    let i = 0;
    while (i < pts.length - 1) {
      let j = Math.min(pts.length - 1, i + 1);
      // On cherche le point le plus lointain visible en ligne droite (limité pour la vitesse).
      for (let k = Math.min(pts.length - 1, i + 160); k > i + 1; k--) {
        if (this.lineIsClear(pts[i], pts[k], closed)) { j = k; break; }
      }
      out.push(pts[j]);
      i = j;
    }
    return out;
  }

  // Arbre des plus courts chemins depuis un port (mis en cache par port et canaux fermés).
  tree(fromId, closedList = []) {
    const closed = new Set(closedList);
    const key = fromId + '|' + [...closed].sort().join(',');
    let t = this.cache.get(key);
    if (!t) {
      t = { prev: this.dijkstra(this.portCell[fromId], closed), closed, routes: {} };
      this.cache.set(key, t);
    }
    return t;
  }

  // Une route précise, calculée (et lissée) seulement quand on en a besoin.
  route(fromId, toId, closedList = []) {
    const t = this.tree(fromId, closedList);
    if (toId in t.routes) return t.routes[toId];
    const start = this.portCell[fromId], end = this.portCell[toId];
    let r = null;
    if (end === start || t.prev[end] >= 0) {
      const cells = [];
      for (let c = end; c >= 0; c = t.prev[c]) { cells.push(c); if (c === start) break; }
      cells.reverse();
      const usesCanal = new Set();
      for (const c of cells) if (this.canalOf[c] >= 0) usesCanal.add(this.canalIds[this.canalOf[c]]);
      let pts = this.smooth(this.unwrap(cells), t.closed);
      // Le quai réel aux deux bouts (en gardant les longitudes continues).
      const from = PORTS[fromId], to = PORTS[toId];
      const fix = (lon, ref) => lon + 360 * Math.round((ref - lon) / 360);
      pts = [[fix(from.lon, pts[0][0]), from.lat], ...pts, [fix(to.lon, pts[pts.length - 1][0]), to.lat]];
      r = makeRoute(pts, [...usesCanal]);
      // La recherche compte en pas de grille : elle prend parfois le détroit alors que le contourner est plus court en milles.
      for (const c of cells) if (this.narrowOf[c]) {
        const around = this.route(fromId, toId, [...closedList, NARROW_IDS[this.narrowOf[c] - 1]]);
        if (around && around.nm < r.nm) r = around;
      }
    }
    t.routes[toId] = r;
    return r;
  }

  // Le chemin en mer d'un point `at` ({ lon, lat }) à un autre, lissé, du premier au second : { points, canals }, ou null. L'arbre
  // du premier point est gardé (les derniers) : plusieurs navires, ou les deux moitiés d'un détour, le partagent (sim/waypoints.js).
  wayFrom(at, to, closedList = []) {
    const closed = new Set(closedList), start = this.nearestWater(at.lon, at.lat), end = this.nearestWater(to.lon, to.lat);
    if (start < 0 || end < 0) return null;
    const key = `${start}|${[...closed].sort().join(',')}`, kept = (this.seaTrees ??= new Map());
    let prev = kept.get(key);
    if (!prev) {
      prev = this.dijkstra(start, closed);
      kept.set(key, prev);
      if (kept.size > 12) kept.delete(kept.keys().next().value);
    }
    if (end !== start && prev[end] < 0) return null;
    const cells = [];
    for (let c = end; c >= 0; c = prev[c]) { cells.push(c); if (c === start) break; }
    cells.reverse();
    const canals = new Set();
    for (const c of cells) if (this.canalOf[c] >= 0) canals.add(this.canalIds[this.canalOf[c]]);
    const pts = this.smooth(this.unwrap(cells), closed), fix = (lon, ref) => lon + 360 * Math.round((ref - lon) / 360);
    return { points: [[fix(at.lon, pts[0][0]), at.lat], ...pts.slice(1, -1), [fix(to.lon, pts.at(-1)[0]), to.lat]], canals: [...canals] };
  }

  // Toutes les routes depuis un port (outil de pré-calcul des distances).
  routesFrom(fromId, closedList = []) {
    const out = {};
    for (const toId of [...Object.keys(PORTS), ...FAR_IDS]) if (toId !== fromId) out[toId] = this.route(fromId, toId, closedList);
    return out;
  }
}

export function makeRoute(points, canals = []) {
  const cum = [0];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1], [x2, y2] = points[i];
    cum.push(cum[i - 1] + haversineNm(x1, y1, x2, y2));
  }
  return { points, cum, nm: cum[cum.length - 1], canals };
}

// Position et cap le long d'une route après `nm` milles parcourus.
export function pointAlong(route, nm) {
  const { points, cum } = route;
  if (nm <= 0) return { lon: points[0][0], lat: points[0][1], heading: headingOf(points[0], points[1]) };
  let i = 1;
  while (i < cum.length - 1 && cum[i] < nm) i++;
  const seg = cum[i] - cum[i - 1] || 1;
  const t = Math.min(1, Math.max(0, (nm - cum[i - 1]) / seg));
  const a = points[i - 1], b = points[i];
  return { lon: a[0] + (b[0] - a[0]) * t, lat: a[1] + (b[1] - a[1]) * t, heading: headingOf(a, b) };
}

function headingOf(a, b) {
  if (!b) return 0;
  const dx = (b[0] - a[0]) * Math.cos(((a[1] + b[1]) / 2) * Math.PI / 180);
  return Math.atan2(dx, b[1] - a[1]); // 0 = nord, sens horaire
}
