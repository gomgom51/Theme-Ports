// Atelier des dessins à plat (choix du propriétaire, 2026-12-22 : « flatter », lisible, dans le style du jeu) : trois tons par
// matière (ombre, ton, lumière), un cerne d'encre, ni tramage ni ombre portée. Grille de 80 × 80 (Pix, ui/advisorkit.js).
// Sert aux figures des compagnies (ui/figures.js) et, hors du jeu, aux portraits (tools/portraits/, cuits dans ui/portraitdata.js).
import { W, H, mix } from './advisorkit.js';

// ---------- Formes : des fonctions « (x, y) est-il dedans ? » ----------
// Un polygone. Une figure pose la même question des milliers de fois, ligne par ligne : les bords croisés à une hauteur sont
// gardés (les premières hauteurs seulement : une forme tournée, elle, ne repasse jamais à la même).
export function poly(pts) {
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), rows = new Map();
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const crossings = (y) => {
    const out = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if (yi > y !== yj > y) out.push((xj - xi) * (y - yi) / (yj - yi) + xi);
    }
    return out;
  };
  return (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    let row = rows.get(y), inside = false;
    if (!row) { row = crossings(y); if (rows.size < 400) rows.set(y, row); }
    for (const bx of row) if (x < bx) inside = !inside;
    return inside;
  };
}
// Point d'une courbe de Catmull-Rom entre b et c (coordonnées x, y, et rayon s'il y en a un).
const bend = (a, b, c, d, t) => b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t));
// Contour fermé et arrondi qui passe par les points.
export function blob(pts, n = 8) {
  const out = [], N = pts.length;
  for (let i = 0; i < N; i++) for (let k = 0; k < n; k++) out.push(bend(pts[(i + N - 1) % N], pts[i], pts[(i + 1) % N], pts[(i + 2) % N], k / n));
  return poly(out);
}
export function oval(cx, cy, rx, ry = rx) {
  return (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
}
export const ringOf = (cx, cy, r0, r1) => (x, y) => { const d = Math.hypot(x - cx, y - cy); return d <= r1 && d >= r0; };
export const box = (x0, y0, x1, y1) => (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1;
export const or = (...f) => (x, y) => f.some((g) => g(x, y));
export const and = (...f) => (x, y) => f.every((g) => g(x, y));
export const turn = (f, a, cx = 40, cy = 40) => {
  const c = Math.cos(a), s = Math.sin(a);
  return (x, y) => f(cx + (x - cx) * c + (y - cy) * s, cy - (x - cx) * s + (y - cy) * c);
};

// ---------- Couleurs ----------
// Les quatre tons d'une couleur : encre, ombre, ton, lumière.
export const ramp4 = (c) => [mix(c, '#160a2a', 0.72), mix(c, '#2a0c34', 0.34), c, mix(c, '#ffeccc', 0.42)];

// ---------- Peinture ----------
// Une forme en trois tons : ombre là où la forme décalée de `sh` s'arrête, lumière du côté opposé (`hi`), cerne au bord.
export function shape(p, f, R, o = {}) {
  const [sx, sy] = o.sh || [3, 2], hi = o.hi, m = o.mat ?? 3, plain = !sx && !sy;
  const M = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (f(x + 0.5, y + 0.5)) M[y * W + x] = 1;
  const inside = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? M[y * W + x] === 1 : f(x + 0.5, y + 0.5));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!M[y * W + x]) continue;
    const X = x + 0.5, Y = y + 0.5;
    const edge = o.line !== false && (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1));
    p.set(x, y, edge ? (o.ink || R[0]) : plain ? R[2] : !f(X + sx, Y + sy) ? R[1] : hi && !f(X + hi[0], Y + hi[1]) ? R[3] : R[2], m);
  }
}
// Un aplat ; c = couleur, ou (x, y, couleur dessous) → couleur ou rien.
export function flat(p, f, c, mat = 3) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (f(x + 0.5, y + 0.5)) {
    const v = typeof c === 'function' ? c(x, y, p.get(x, y)) : c;
    if (v) p.set(x, y, v, mat);
  }
}
export function rect(p, x0, y0, x1, y1, c) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) p.set(x, y, typeof c === 'function' ? c(x, y) : c);
}
export function disc(p, cx, cy, r, c) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) p.set(x, y, typeof c === 'function' ? c(x, y) : c);
  }
}
// Un petit dessin posé lettre par lettre (« . » : rien).
export function put(p, x0, y0, rows, pal) {
  rows.forEach((r, j) => [...r].forEach((c, i) => { if (pal[c]) p.set(Math.round(x0) + i, Math.round(y0) + j, pal[c]); }));
}
// Courbe ouverte par les points [x, y, rayon], n pas par tronçon.
export function spline(P, n) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) out.push(bend(P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)], k / n));
  out.push(P[P.length - 1]);
  return out;
}
// Trait d'épaisseur variable, sans cerne.
export function stroke(p, P, col) {
  const pts = spline(P, 10);
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 6; k++) {
    const t = k / 6, a = pts[i], b = pts[i + 1], cx = a[0] + (b[0] - a[0]) * t, cy = a[1] + (b[1] - a[1]) * t, r = a[2] + (b[2] - a[2]) * t;
    for (let y = Math.floor(cy - r - 1); y <= cy + r; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r; x++) {
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= Math.max(0.5, r)) p.set(x, y, typeof col === 'function' ? col(x, y) : col);
    }
  }
}
// Ruban (mèche, bras, bout) : ombre du côté opposé à la lumière, reflets [où, longueur, côté, largeur], stries [côté, de, à].
export function ribbon(p, P, R, o = {}) {
  const pts = spline(P, 14), best = new Map();
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay, ar] = pts[i], [bx, by, br] = pts[i + 1], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-3, tx = dx / L, ty = dy / L, n = Math.ceil(L * 2.5);
    for (let k = 0; k <= n; k++) {
      const t = k / n, cx = ax + dx * t, cy = ay + dy * t, r = Math.max(0.5, ar + (br - ar) * t);
      for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const qx = x + 0.5 - cx, qy = y + 0.5 - cy, d = Math.hypot(qx, qy);
        if (d > r) continue;
        const key = y * W + x, e = best.get(key);
        if (!e || d / r < e.d) best.set(key, { d: d / r, s: (-qx * ty + qy * tx) / r, t: (i + t) / (pts.length - 1), nx: -ty, ny: tx, r });
      }
    }
  }
  const has = (x, y) => x < 0 || y < 0 || x >= W || y >= H || best.has(y * W + x);
  for (const [key, e] of best) {
    const x = key % W, y = (key / W) | 0, L = (e.nx * -0.7 + e.ny * -0.72) * e.s;
    let c = o.dark || L < (o.lo ?? -0.42) ? R[1] : R[2];
    for (const [a, w, s0 = 0, sw = 0.4] of o.shine || []) if (Math.abs(e.t - a) < w * (1 - Math.abs(e.s - s0) / (sw * 1.6)) && Math.abs(e.s - s0) < sw) c = R[3];
    for (const [s0, t0, t1] of o.lines || []) if (Math.abs(e.s - s0) * e.r < 0.5 && e.t > t0 && e.t < t1) c = R[1];
    const edge = !has(x - 1, y) || !has(x + 1, y) || !has(x, y - 1) || !has(x, y + 1);
    if (edge && (L < 0 || o.ring)) c = R[0];
    p.set(x, y, c, o.mat ?? 2);
  }
}
// Fond en bandes d'aplats : ys = où chaque couleur s'arrête (f = la grandeur mesurée, la hauteur par défaut).
export function bands(p, cols, ys, f = (x, y) => y - 0.5) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = f(x + 0.5, y + 0.5);
    let k = 0;
    while (k < ys.length && v >= ys[k]) k++;
    p.set(x, y, cols[k], 0);
  }
}
// Tout ce qui est peint jusqu'ici devient du fond : le cerne n'entoure que la suite (p.back : ce fond, pour détourer la personne).
export const backdrop = (p) => { p.m.fill(0); p.back = [...p.c]; };
// Cerne : chaque pixel du sujet qui touche le fond.
export function ink(p, col) {
  const out = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!p.m[y * W + x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < W && y + b < H && !p.m[(y + b) * W + x + a])) out.push([x, y]);
  }
  for (const [x, y] of out) p.set(x, y, col);
}
