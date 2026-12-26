// Le trident des sept mers : un vrai objet en volume, tourné et éclairé à chaque image puis réduit en pixels (peu de tons, un trait
// d'encre), pour briller quand il tourne. Une version par conseiller. drawTrident(g, x, y, hauteur, { host, turn, ... }) le pose debout.
import { BAYER, rgb } from './pixel.js';

const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k, clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
// ---------- Matières : du plus sombre au plus clair ; env : le métal reflète le ciel ; diff : la lumière posée dessus ----------
const M = {
  gold: { ramp: ['#2a1206', '#5a2c0c', '#8f4f12', '#c17c1c', '#e8a92c', '#f9cf52', '#ffeb94', '#fffbe2'], env: 1 },
  forged: { ramp: ['#2c1a10', '#5a3c22', '#8a6538', '#b38c50', '#d3ae6c', '#ead08f', '#f9e8b8', '#fffdf0'], env: 0.4 }, // l'or pâle et mat d'une pièce forgée
  leather: { ramp: ['#0c0708', '#1a0f10', '#2a1a18', '#3e2822', '#563a30', '#745244', '#987262', '#c8a898'], env: 0.12 }, // le cuir des poignées
  rose: { ramp: ['#33100c', '#6a2a1a', '#a04c2c', '#cc7844', '#e8a068', '#f6c696', '#ffe6c8', '#fffaf0'], env: 1 },
  bronze: { ramp: ['#1a0e08', '#3a2010', '#64391a', '#8f5a28', '#b67f3c', '#d6a85a', '#f0d08c', '#fff2cc'], env: 0.9 },
  silver: { ramp: ['#141824', '#2e3648', '#566178', '#8390a6', '#aebaca', '#d2dbe6', '#eef3f8', '#ffffff'], env: 1 },
  steel: { ramp: ['#0a0c12', '#181c26', '#2a303e', '#434c5e', '#636f84', '#8f9cb0', '#c4cfdc', '#f4f8ff'], env: 1 },
  ice: { ramp: ['#0c2c58', '#1a5488', '#2f86b8', '#58b4d8', '#8cd8ee', '#bceefa', '#e2fbff', '#ffffff'], env: 0.7 },
  wood: { ramp: ['#1a0a06', '#34160c', '#542714', '#75391c', '#965028', '#b56c3a', '#d08c54', '#eab884'], env: 0.3 },
  ivory: { ramp: ['#4a3c40', '#7a6a68', '#a89890', '#cbbdb0', '#e4d9cb', '#f3ebdf', '#fcf7ee', '#ffffff'], env: 0.45 },
  navy: { ramp: ['#060a18', '#0c1430', '#14204a', '#1f3168', '#2e4788', '#4664a8', '#6d8acb', '#a8c0ee'], env: 0.25 },
  black: { ramp: ['#050508', '#0c0c12', '#16161e', '#22222c', '#33333f', '#4c4c5a', '#76768a', '#b4b4c4'], env: 0.35 },
  red: { ramp: ['#24040a', '#4a0a12', '#7a121c', '#a81e28', '#cf3436', '#e85a50', '#f89a84', '#ffe0d0'], env: 0.4 },
  magenta: { ramp: ['#2a0420', '#540a3c', '#880f58', '#b41c70', '#d83a8a', '#ee6ca8', '#fbaacc', '#ffe4f0'], env: 0.4 },
  sea: { ramp: ['#04142c', '#082a50', '#0e4a7a', '#1870a4', '#2f98c8', '#62c0e0', '#a6e4f4', '#f0feff'], env: 0.5 },
  green: { ramp: ['#04180c', '#0a3018', '#145026', '#207438', '#38984e', '#62ba6c', '#9cdc9c', '#e4fae0'], env: 0.4 },
  verdi: { ramp: ['#0a2420', '#14463c', '#226a58', '#388c74', '#5cac90', '#8cccb0', '#c0e8d0', '#f0fff4'], env: 0.45 },
  purple: { ramp: ['#14082c', '#281050', '#421c78', '#6230a0', '#8650c4', '#ac7ce0', '#d4b4f4', '#f6ecff'], env: 0.45 },
  rope: { ramp: ['#3a2814', '#5c4224', '#80603a', '#a48254', '#c4a474', '#dcc498', '#f0e0c0', '#fffaec'], env: 0.15 },
  sail: { ramp: ['#5c5248', '#8c7e6c', '#b8a88e', '#d8c8a8', '#ece0c4', '#f8f0dc', '#fffaf0', '#ffffff'], env: 0.1 },
  ruby: { ramp: ['#30040c', '#640a18', '#a01226', '#d42638', '#f25060', '#ff8c90', '#ffc8c4', '#ffffff'], env: 0.9 },
  gem: { ramp: ['#1a2c50', '#3a6098', '#6a9ccc', '#a0ccec', '#ccecfc', '#ecfaff', '#ffffff', '#ffffff'], env: 1.2 },
};
for (const m of Object.values(M)) m.c = m.ramp.map((c) => { const [r, v, b] = rgb(c); return ((255 << 24) | (b << 16) | (v << 8) | r) >>> 0; });
for (let i = 0; i < 7; i++) M[`stone${i}`] = { c: null, env: 1 }; // allumées une à une (lit)
const INK = ((255 << 24) | (0x18 << 16) | (0x0a << 8) | 0x10) >>> 0;

// ---------- Formes ----------
class Mesh {
  constructor() { this.p = []; this.n = []; this.f = []; this.m = []; this.stones = []; }
  vert(p, n) { this.p.push(p); this.n.push(n); return this.p.length - 1; }
  tri(a, b, c, m) { this.f.push([a, b, c]); this.m.push(M[m]); }
  // Tournage : profil [[rayon, y], …] autour d'un axe vertical en (x, z). sy : pas de facettes si assez de tours.
  lathe(prof, mat, { x = 0, y = 0, z = 0, seg = 16, at = null } = {}) {
    const rows = prof.map(([r, h], i) => {
      const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)]; let nr = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      return Array.from({ length: seg }, (_, k) => { const c = Math.cos(k / seg * TAU), s = Math.sin(k / seg * TAU); let p = [x + r * c, y + h, z + r * s], n = [nr * c, ny, nr * s]; if (at) { p = at(p); n = at(n, true); } return this.vert(p, n); });
    });
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < seg; k++) { const q = (k + 1) % seg, m = typeof mat === 'function' ? mat(i, k) : mat; this.tri(rows[i][k], rows[i][q], rows[i + 1][k], m); this.tri(rows[i][q], rows[i + 1][q], rows[i + 1][k], m); }
  }
  ball(x, y, z, r, mat, seg = 12, sy = 1) { this.lathe(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r * sy]; }), mat, { x, y, z, seg }); }
  // Un boudin le long d'un chemin plan ou non ; size(k) → [demi-largeur, demi-épaisseur] ; flat : arête vive (lame), sinon rond.
  sweep(path, size, mat, { seg = 10, flat = false, cs = flat ? 4 : seg } = {}) {
    const N = path.length, ring = [];
    for (let i = 0; i < N; i++) {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(N - 1, i + 1)], T = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), k = i / (N - 1), [w, d] = size(k, i);
      let S = cross(T, [0, 0, 1]); S = Math.hypot(...S) < 0.05 ? [1, 0, 0] : norm(S); const D = cross(S, T), P = path[i];
      ring.push(Array.from({ length: cs }, (_, j) => { const an = j / cs * TAU, c = Math.cos(an), s = Math.sin(an); return { p: [0, 1, 2].map((q) => P[q] + S[q] * c * w + D[q] * s * d), n: norm([0, 1, 2].map((q) => S[q] * c * d + D[q] * s * w)) }; }));
    }
    for (let i = 0; i + 1 < N; i++) for (let j = 0; j < cs; j++) {
      const q = (j + 1) % cs, A = ring[i][j], B = ring[i][q], C = ring[i + 1][j], E = ring[i + 1][q], m = typeof mat === 'function' ? mat(i / (N - 1), j) : mat;
      if (flat) { const u = sub(B.p, A.p), v = sub(C.p, A.p); let n = norm(cross(v, u)); if (!Number.isFinite(n[0]) || Math.hypot(...n) < 0.5) n = norm(cross(sub(E.p, C.p), sub(A.p, C.p))); const o = A.n[0] * n[0] + A.n[1] * n[1] + A.n[2] * n[2] + B.n[0] * n[0] + B.n[1] * n[1] + B.n[2] * n[2]; if (o < 0) n = n.map((x) => -x); const [a, b, c, e] = [A, B, C, E].map((x) => this.vert(x.p, n)); this.tri(a, b, c, m); this.tri(b, e, c, m); } else { const [a, b, c, e] = [A, B, C, E].map((x) => this.vert(x.p, x.n)); this.tri(a, b, c, m); this.tri(b, e, c, m); }
    }
  }
  // Une surface : f(u, v) → point, lissée.
  patch(f, nu, nv, mat) {
    const id = [], e = 0.01; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = f(u, v), a = sub(f(Math.min(1, u + e), v), f(Math.max(0, u - e), v)), b = sub(f(u, Math.min(1, v + e)), f(u, Math.max(0, v - e))); id.push(this.vert(p, norm(cross(a, b)))); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1, m = typeof mat === 'function' ? mat(i, j) : mat; this.tri(id[a], id[b], id[a + 1], m); this.tri(id[b], id[b + 1], id[a + 1], m); }
  }
  // Une pierre taillée : deux pyramides à `cs` côtés, tournées vers (nx, nz).
  gem(x, y, z, r, mat, an = 0, cs = 6, deep = 0.7) {
    const O = [Math.cos(an), 0, Math.sin(an)], U = [0, 1, 0], S = [-Math.sin(an), 0, Math.cos(an)], P = (a, b, c) => [x + O[0] * a + S[0] * b, y + c, z + O[2] * a + S[2] * b];
    const rim = Array.from({ length: cs }, (_, i) => P(0, Math.cos(i / cs * TAU) * r, Math.sin(i / cs * TAU) * r)), top = Array.from({ length: cs }, (_, i) => P(r * deep, Math.cos(i / cs * TAU) * r * 0.5, Math.sin(i / cs * TAU) * r * 0.5)), c = P(r * deep, 0, 0);
    const face = (a, b, d) => { let n = norm(cross(sub(b, a), sub(d, a))); if (n[0] * O[0] + n[2] * O[2] < 0) n = n.map((q) => -q); this.tri(this.vert(a, n), this.vert(b, n), this.vert(d, n), mat); }; void U;
    for (let i = 0; i < cs; i++) { const q = (i + 1) % cs; face(rim[i], rim[q], top[i]); face(rim[q], top[q], top[i]); face(top[i], top[q], c); }
  }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
// Une courbe lisse par des points (Catmull-Rom).
function curve(P, n = 8) {
  const out = [], at = (i) => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); }
  out.push(P[P.length - 1]); return out;
}
const V = (pts) => pts.map(([x, y, z = 0]) => [x, y, z]);

// ---------- Le trident : 0 au pied, 110 à la pointe ; sur son socle, le socle couvre le bas de la hampe ----------
const LOOKS = {
  seas: { metal: 'gold', shaft: 'gold', wrap: 'navy', wire: 'gold', stones: ['sea'], big: 'sea' },
  leo: { metal: 'silver', shaft: 'silver', wrap: 'navy', wire: 'silver', stones: ['sea'], big: 'sea' },
  petruta: { metal: 'old', shaft: 'old', wrap: 'rope', wire: 'rope', stones: ['green'], big: 'green' },
  grace: { metal: 'gold', shaft: 'ivory', wrap: 'ivory', wire: 'gold', stones: ['sea'], big: 'sea' },
  max: { metal: 'gold', shaft: 'gold', wrap: 'gold', wire: 'gold', stones: ['ruby'], big: 'ruby' },
  viktor: { metal: 'steel', shaft: 'purple', wrap: 'purple', wire: 'steel', stones: ['ice'], big: 'ice' },
  augustin: { metal: 'gold', shaft: 'wood', wrap: 'wood', wire: 'gold', stones: ['red'], big: 'red' },
  helm: { metal: 'gold', shaft: 'wood', wrap: 'navy', wire: 'gold', stones: ['sea'], big: 'sea' },
};
const line = (a, b, n = 2) => Array.from({ length: n + 1 }, (_, i) => [0, 1, 2].map((q) => mix(a[q] || 0, b[q] || 0, i / n)));
const same = (w, d = w) => () => [w, d];
// Le vieux bronze de Petruța : vert-de-gris par plaques.
const metalOf = (L) => (L.metal === 'old' ? (k, j) => { const h = Math.sin((typeof k === 'number' ? k * (k <= 1 ? 9 : 1.3) : 0) * 2.1 + j * 1.7) + Math.sin(j * 0.9 + (k <= 1 ? k * 17 : k * 0.7)); return h > 0.45 ? 'verdi' : 'bronze'; } : L.metal);
const leaf = (m, P, w, mat, d = 0.7) => m.sweep(curve(V(P), 4), (k) => [Math.max(0.05, Math.sin(Math.min(1, k * 1.05) * Math.PI) ** 0.8 * w), Math.max(0.05, d * (1 - k))], mat, { flat: true });
// Une lame à barbes, plate et à arête ; W : ses demi-largeurs du pied à la pointe.
const BARB = [1.7, 1.8, 2.0, 6.6, 6.0, 5.2, 4.75, 4.45, 4.2, 3.95, 3.65, 3.3, 2.85, 2.3, 1.65, 0.9, 0.05], SPEAR = [1.7, 2.4, 3.6, 4.4, 4.2, 3.7, 3.1, 2.5, 1.9, 1.2, 0.05], FLUKE = [1.7, 1.8, 1.9, 9.4, 8.2, 6.6, 5, 3.4, 1.8, 0.05];
function blade(m, [x0, y0], [x1, y1], mat, { W = BARB, w = 1, back = 5, cuff = null, d = 1.9 } = {}) {
  const n = W.length - 1, P = Array.from({ length: n + 1 }, (_, i) => [mix(x0, x1, i / n), mix(y0, y1, i / n), 0]), l = Math.hypot(x1 - x0, y1 - y0); if (back) P[3] = [x0 - (x1 - x0) / l * back, y0 - (y1 - y0) / l * back, 0];
  m.sweep(P, (_, i) => [W[i] * w, Math.max(0.05, d * (1 - (i / n) ** 1.6))], mat, { flat: true });
  if (cuff) m.lathe([[1.9, -1.2], [2.9, -0.5], [2.9, 0.6], [1.9, 1.2]], cuff, { x: x0, y: y0 - 0.6, seg: 12 });
}
const ring = (m, y, r, h, mat) => m.lathe([[1.6, -h], [r, -h * 0.55], [r, h * 0.55], [1.6, h]], mat, { y, seg: 18 });
const spiral = (m, y0, y1, turns, r, w, mat) => m.sweep(Array.from({ length: turns * 12 + 1 }, (_, i) => { const a = i / 12 * TAU; return [Math.cos(a) * r, mix(y0, y1, i / (turns * 12)), Math.sin(a) * r]; }), same(w), mat, { seg: 5 });
function handle(m, L, r = 2.05) {
  const G = metalOf(L); m.lathe([[0.05, -1], [2.2, -0.2], [3.5, 1.6], [3.7, 3], [3, 4.6], [2, 5.4]], G, { seg: 16 }); m.lathe([[r, 5], [r, 12], [r, 20], [r, 28], [r, 36], [r, 44], [r, 53]], L.shaft === 'old' ? G : L.shaft, { seg: 16 });
  for (const [y, q, h] of [[7, 3.3, 1.1], [9.2, 2.8, 0.7], [23.6, 3.8, 1.2], [42.4, 3.8, 1.2], [46, 2.9, 0.8]]) ring(m, y, q + r - 2.05, h, G);
  m.lathe([[r + 0.4, 24], [r + 0.7, 25], [r + 0.7, 41], [r + 0.4, 42]], L.wrap, { seg: 16 }); spiral(m, 25, 41, L.wrap === 'rope' ? 8 : 5, r + 0.75, L.wrap === 'rope' ? 1 : 0.6, L.wire);
}
const bell = (m, L, band = L.wrap) => { const G = metalOf(L); m.lathe([[2.1, 47], [2.8, 49], [3.6, 51.4], [5.4, 53.4], [7.4, 55.2], [7.4, 56.4], [6, 57.2], [6, 60.4], [7, 61], [7, 61.8], [5, 63], [3.4, 65.5], [2.6, 69]], (i, k) => (i === 6 ? band : typeof G === 'function' ? G(i, k) : G), { seg: 20 }); };
const ARM = (s) => [[s * 1.5, 65], [s * 9, 63.6], [s * 18, 66.6], [s * 23.4, 73.6], [s * 24, 82]];
const arms = (m, L, r = 2.4, top = 86) => { const G = metalOf(L); for (const s of [-1, 1]) m.sweep(curve(V(ARM(s)), 9), (k) => [mix(r, r * 0.74, k), mix(r, r * 0.72, k)], G, { seg: 12 }); m.sweep(line([0, 64], [0, top], 6), (k) => [mix(r, r * 0.75, k), mix(r, r * 0.75, k)], L.shaft === 'ivory' ? 'ivory' : G, { seg: 12 }); };
const jewel = (m, x, y, z, r, mat) => { for (const s of [1, -1]) m.gem(x, y, z * s, r, mat, s * Math.PI / 2, 8, 0.7); };
const star = (m, x, y, R, mat) => { const P = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i / 10 * TAU, r = i % 2 ? R * 0.42 : R; return [x + Math.cos(a) * r, y + Math.sin(a) * r, 0]; }); for (const z of [3.4, -3.4]) P.forEach((a, i) => { const b = P[(i + 1) % 10], c = [x, y, z]; let n = norm(cross(sub(b, a), sub(c, a))); if (n[2] * z < 0) n = n.map((q) => -q); m.tri(m.vert(a, n), m.vert(b, n), m.vert(c, n), mat); }); };
const crystal = (m, a, b, w, mat = 'ice') => m.sweep(line(a, b, 6), (k) => { const q = k < 0.78 ? mix(0.8, 1, k / 0.78) : (1 - k) / 0.22; return [Math.max(0.05, w * q), Math.max(0.05, w * q)]; }, mat, { flat: true, cs: 6 });

// Un bloc à angles vifs, aux arêtes abattues de c : [x0, x1, y0, y1], épais de 2 × d, centré en (ox, oz).
function block(m, [x0, x1, y0, y1], d, mat, { c = 0.5, oz = 0 } = {}) {
  const O = [(x0 + x1) / 2, (y0 + y1) / 2, oz], face = (P) => { let n = norm(cross(sub(P[1], P[0]), sub(P[2], P[0]))); if (n[0] * (P[0][0] - O[0]) + n[1] * (P[0][1] - O[1]) + n[2] * (P[0][2] - O[2]) < 0) n = n.map((q) => -q); const v = P.map((q) => m.vert(q, n)); for (let i = 1; i + 1 < v.length; i++) m.tri(v[0], v[i], v[i + 1], mat); };
  const X = [x0, x1], Y = [y0, y1], Z = [oz - d, oz + d], q = (i, j, k, a) => [X[i] + (a === 0 ? 0 : (i ? -c : c)), Y[j] + (a === 1 ? 0 : (j ? -c : c)), Z[k] + (a === 2 ? 0 : (k ? -c : c))]; // le coin (i, j, k) de la face d'axe a
  for (const k of [0, 1]) { face([q(0, 0, k, 2), q(1, 0, k, 2), q(1, 1, k, 2), q(0, 1, k, 2)]); face([q(0, k, 0, 1), q(1, k, 0, 1), q(1, k, 1, 1), q(0, k, 1, 1)]); face([q(k, 0, 0, 0), q(k, 1, 0, 0), q(k, 1, 1, 0), q(k, 0, 1, 0)]); }
  for (const a of [0, 1]) for (const b of [0, 1]) { face([q(0, a, b, 1), q(1, a, b, 1), q(1, a, b, 2), q(0, a, b, 2)]); face([q(a, 0, b, 0), q(a, 1, b, 0), q(a, 1, b, 2), q(a, 0, b, 2)]); face([q(a, b, 0, 0), q(a, b, 1, 0), q(a, b, 1, 1), q(a, b, 0, 1)]); }
  for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) face([q(i, j, k, 0), q(i, j, k, 1), q(i, j, k, 2)]);
}
// Une pièce forgée d'un seul bloc, taillée en facettes : la moitié droite d'un contour (épais de 2 × e) et son arête centrale, recopiées à gauche
// et au dos. P : les points { nom: [x, y, z] } ; faces : des noms par trois ou plus ; rim : le contour, pour la tranche.
function forge(m, P, faces, rim, mat, { k = 1, y = 0 } = {}) {
  const at = (n, sx, sz) => [P[n][0] * sx * k, y + P[n][1] * k, P[n][2] * sz * k], put = (Q, z) => { let n = norm(cross(sub(Q[1], Q[0]), sub(Q[2], Q[0]))); if (!Number.isFinite(n[0]) || Math.hypot(...n) < 0.5) return; if (z && n[2] * z < 0) n = n.map((q) => -q); m.tri(...Q.map((q) => m.vert(q, n)), mat); };
  for (const sx of [1, -1]) { for (const sz of [1, -1]) for (const f of faces) { const N = f.split(' '); for (let i = 1; i + 1 < N.length; i++) put([N[0], N[i], N[i + 1]].map((n) => at(n, sx, sz)), sz); } const O = rim.split(' '); for (let i = 0; i + 1 < O.length; i++) { const [a, b, c, d] = [at(O[i], sx, 1), at(O[i + 1], sx, 1), at(O[i], sx, -1), at(O[i + 1], sx, -1)]; put([a, b, c], 0); put([b, d, c], 0); } }
}
// La tête du grand trident, sur 100 de haut : la pointe du milieu a deux barbes, celles des côtés une seule, vers l'extérieur ; leur pied finit en éperon.
const e = 0.9, SPEARHEAD = {
  c0: [0, 0, 2.4], c1: [0, 15, 4.4], c2: [0, 28, 6], c3: [0, 44, 4.6], c4: [0, 53, 3.6], c5: [0, 73, 3], c6: [0, 75.5, 4.6], c7: [0, 100, 0], // l'arête du milieu
  n1: [6.2, 5.5, e], n2: [6, 15.5, e], l1: [9, 21, e], l2: [15.5, 22.6, e], sp: [26.5, 12, 0.2], o1: [32.4, 22.5, e], o2: [32.8, 31, e], o3: [29.6, 46, e], o4: [27, 57, e], o5: [27.2, 61, e], ob: [34.6, 59.5, 0.2], ot: [22.4, 84, 0], // le bord d'en bas et du dehors
  i3: [18.6, 66, e], i2: [18.2, 56, e], i1: [19.4, 46, e], v3: [21, 38.5, e], v2: [18.4, 34.4, e], v1: [13.6, 34, e], v0: [10.2, 37.4, e], u1: [8.4, 46, e], u2: [8.2, 49, e], k1: [5.6, 50, e], k2: [4.2, 73, e], k3: [4.3, 76.2, e], kb: [10.6, 71.5, 0.2], // le creux, la pointe du milieu
  s1: [12.5, 28.2, 4], s2: [25.6, 27.6, 4], t1: [25.2, 44, 3.2], t2: [22.6, 57, 2.8], t3: [23.4, 63, 3.8], // l'arête des côtés
}, FACETS = ['c0 n1 n2 c1', 'c1 n2 l1', 'c1 l1 c2', 'c2 l1 s1', 's1 l1 l2', 's1 l2 s2', 's2 l2 sp', 's2 sp o1', 's2 o1 o2', 's2 o2 o3 t1', 't1 o3 o4 t2', 't2 o4 o5 t3', 't3 o5 ob', 't3 ob ot', 't3 ot i3', 't2 t3 i3 i2', 't1 t2 i2 i1', 's2 t1 i1 v3', 's2 v3 v2', 's1 s2 v2', 's1 v2 v1', 'c2 s1 v1', 'c2 v1 v0', 'c2 v0 c3', 'c3 v0 u1', 'c3 u1 u2 c4', 'c4 k1 k2 c5', 'c5 k2 k3 c6', 'c6 k3 kb', 'c6 kb c7'], EDGE = 'c0 n1 n2 l1 l2 sp o1 o2 o3 o4 o5 ob ot i3 i2 i1 v3 v2 v1 v0 u1 u2 k1 k2 k3 kb c7';
// Les facettes de la tête du grand trident, à plat et de face, pour son trophée (trophyart.js) : { pts : [[x, y]…] (0 au bas de la
// tête, 100 à la pointe), k : la lumière, de 0 (à l'ombre) à 1, venue d'en haut à gauche }.
export function headFaces() {
  const out = [];
  for (const side of [-1, 1]) for (const F of FACETS) {
    const P = F.split(' ').map((n) => [SPEARHEAD[n][0] * side, SPEARHEAD[n][1], SPEARHEAD[n][2]]);
    const [a, b, c] = P, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1; if (n[2] < 0) n = n.map((v) => -v);
    out.push({ pts: P.map(([x, y]) => [x, y]), k: clamp(0.62 + (-0.75 * n[0] + 0.5 * n[1]) / l) });
  }
  return out;
}
const BUTT = { a: [0, 0, 0], b: [6.4, 10, 0.2], c: [2.2, 7, 0.8], d: [0, 5, 2.2], f: [0, 9.6, 1.6] }; // la pointe du pied
// Un losange taillé à plat dans son serti.
function lozenge(m, x, y, z, w, h, mat) {
  for (const s of [1, -1]) { const at = (q, dz) => [[0, h * q], [w * q, 0], [0, -h * q], [-w * q, 0]].map(([a, b]) => [x + a, y + b, (z + dz) * s]), f = (Q, n0) => { let n = norm(cross(sub(Q[1], Q[0]), sub(Q[2], Q[0]))); if (n[2] * s < 0) n = n.map((q) => -q); const v = Q.map((q) => m.vert(q, n)); for (let i = 1; i + 1 < v.length; i++) m.tri(v[0], v[i], v[i + 1], n0); };
    const A = at(1.36, -h * 0.12), B = at(1.02, h * 0.1), C = at(1, h * 0.08), D = at(0.5, h * 0.24); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f([A[i], A[j], B[j], B[i]], 'forged'); f([C[i], C[j], D[j], D[i]], mat); } f(D, mat); }
}
const HOSTS = {
  // Le trident lui-même : une arme, pas une coupe (l'image d'exemple du propriétaire, 2026-12-26). Une longue hampe à arête, deux poignées de
  // cuir, une tête forgée d'un seul bloc ; un grand losange pâle au croisement et six petites pierres sur l'arête, dont une reste noire.
  // Sur son socle, il est planté dans le marbre : la hampe est plus courte, la tête plus grande.
  seas(m, L, base) {
    const k = base ? 0.5 : 0.3, y = 110.5 - 100 * k, r = base ? 1.95 : 1.42, P = (a, b, c) => [a * k, y + b * k, c * k]; m.sweep(line([0, base ? 12 : 2], [0, y + 6 * k], 2), same(r, r), 'forged', { flat: true });
    for (const [a, b] of base ? [[28, 45]] : [[64, 77], [27, 40]]) { m.lathe([[r + 0.1, a], [r + 0.5, a + 0.6], [r + 0.5, b - 0.6], [r + 0.1, b]], 'leather', { seg: 12 }); for (const d of [1, -1]) m.sweep(Array.from({ length: 61 }, (_, i) => { const q = i / 60 * TAU * 4 * d; return [Math.cos(q) * (r + 0.55), mix(a + 0.8, b - 0.8, i / 60), Math.sin(q) * (r + 0.55)]; }), same(0.42, 0.3), 'leather', { seg: 4 }); for (const q of [a, b]) block(m, [-r - 0.8, r + 0.8, q - 0.6, q + 0.6], r + 0.8, 'forged', { c: 0.3 }); }
    if (!base) forge(m, BUTT, ['a b d', 'd b c', 'd c f'], 'a b c', 'forged'); forge(m, SPEARHEAD, FACETS, EDGE, 'forged', { k, y });
    [[-22.8, 53, 3.4], [22.8, 53, 3.4], [-18.6, 28, 4.4], [18.6, 28, 4.4], [0, 62, 3.6]].forEach(([a, b, c], i) => { const [X, Y, Z] = P(a, b, c); lozenge(m, X, Y, Z, 1.9 * k, 3.2 * k, `stone${i}`); m.stones.push([X, Y, Z]); });
    const [, Y, Z] = P(0, 28, 6); lozenge(m, 0, Y, Z, 5.4 * k, 8.8 * k, 'stone5'); m.stones.push([0, Y, Z]); const [, y6, z6] = P(0, 10, 3.6); lozenge(m, 0, y6, z6, 1.9 * k, 3.2 * k, 'stone6'); m.stones.push([0, y6, z6]);
  },
  // Leo : l'argent, une étoile pour pointe, les lauriers le long des bras.
  leo(m, L) {
    handle(m, L); bell(m, L); arms(m, L, 2, 94); star(m, 0, 98.5, 12.5, 'silver'); jewel(m, 0, 98.5, 2.4, 2.4, 'sea'); jewel(m, 0, 71, 1.6, 3, 'sea');
    for (const s of [-1, 1]) { blade(m, [s * 24, 82], [s * 23.4, 98], 'silver', { W: SPEAR, w: 0.95, back: 0, cuff: 'silver' }); const P = curve(V(ARM(s)), 9); for (let i = 7; i < P.length - 3; i += 4) { const [x, y] = P[i], b = P[i + 1], l = Math.hypot(b[0] - x, b[1] - y) || 1, tx = (b[0] - x) / l, ty = (b[1] - y) / l, nx = ty * s, ny = -tx * s; for (const o of [1, -0.72]) leaf(m, [[x + nx * o, y + ny * o, 0.6], [x + nx * 5 * o + tx * 2, y + ny * 5 * o + ty * 2, 0.8], [x + nx * 7.4 * o + tx * 6.4, y + ny * 7.4 * o + ty * 6.4, 0.6]], 2.1, 'silver', 1); } }
  },
  // Petruța : un vieux bronze verdi, les pattes d'une ancre, une barre, du cordage.
  petruta(m, L) {
    const G = metalOf(L); handle(m, L); m.lathe([[2.6, 47], [3.4, 50], [3.4, 60], [2.6, 64]], G, { seg: 14 }); m.sweep(line([-16, 54], [16, 54], 8), same(1.7), G, { seg: 10 }); for (const s of [-1, 1]) m.ball(s * 16.6, 54, 0, 3, 'bronze', 12); m.lathe([[4.8, -3], [5.2, -2.4], [5.2, 2.4], [4.8, 3]], 'bronze', { y: 54, seg: 4 });
    for (const s of [-1, 1]) { m.sweep(curve(V([[0, 65], [s * 10, 66], [s * 19, 70], [s * 25, 78]]), 9), (k) => [mix(3, 1.9, k), mix(2.6, 1.7, k)], G, { seg: 12 }); blade(m, [s * 25, 78], [s * 29, 97], (k) => (k < 0.24 ? 'bronze' : 'verdi'), { W: FLUKE, w: 0.98, back: 4.5, d: 2.4 }); }
    m.sweep(line([0, 62], [0, 90], 8), same(2.2), G, { seg: 12 }); m.sweep(Array.from({ length: 21 }, (_, i) => { const a = i / 20 * TAU; return [Math.cos(a) * 5, 76 + Math.sin(a) * 5, 0]; }), same(1.3), 'bronze', { seg: 7 }); jewel(m, 0, 76, 1.8, 2.7, 'green'); blade(m, [0, 90], [0, 110], 'bronze', { W: SPEAR, w: 1.3, back: 0, cuff: 'verdi' });
  },
  // Grace : l'ivoire et l'or, une balance pend de ses bras.
  grace(m, L) {
    m.lathe([[2.4, 5], [2.4, 64]], 'ivory', { seg: 16 }); for (const y of [24, 43, 47]) ring(m, y, 3.8, 1.1, 'gold'); m.lathe([[2.2, 60], [4.4, 62], [5, 65], [4.4, 68], [2.2, 70]], 'gold', { seg: 16 }); arms(m, L, 2, 88); jewel(m, 0, 65, 3.6, 2.6, 'sea'); blade(m, [0, 88], [0, 110], 'gold', { W: SPEAR, w: 1.15, back: 0, cuff: 'gold' });
    for (const s of [-1, 1]) { blade(m, [s * 24, 82], [s * 24, 99], 'gold', { W: SPEAR, w: 1, back: 0, cuff: 'gold' }); const x = s * 21, y = 40 + s * 2; m.ball(x, 67, 0, 1.6, 'gold', 8); m.lathe([[0.1, -2.6], [4, -2.2], [7, -0.8], [8.4, 0.8], [7.9, 1], [4, -0.8], [0.1, -1.2]], 'gold', { x, y, seg: 20 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; m.sweep(line([x, 66, 0], [x + Math.cos(a) * 7.8, y + 0.8, Math.sin(a) * 7.8], 2), same(0.42), 'gold', { seg: 5 }); } }
  },
  // Max : l'or massif, une couronne au cou, des rubis, des pièces au pied.
  max(m, L) {
    handle(m, L, 2.9); for (const y of [14, 28, 32, 36, 40]) ring(m, y, 4.6, 1.3, 'gold'); m.lathe([[3, 47], [5.4, 49.6], [7.6, 50], [8.4, 56], [7.4, 56.4], [4, 62], [3, 68]], 'gold', { seg: 20 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, c = Math.cos(a), q = Math.sin(a); m.sweep([[c * 8.2, 55, q * 8.2], [c * 9, 58.6, q * 9], [c * 9.8, 62.4, q * 9.8]], (k) => [mix(2.6, 0.3, k), mix(0.9, 0.3, k)], 'gold', { flat: true }); m.ball(c * 9.9, 63, q * 9.9, 1.2, i % 2 ? 'ruby' : 'gold', 7); m.gem(c * 8, 52.8, q * 8, 1.7, 'ruby', a, 6, 0.6); }
    arms(m, L, 3.3, 84); blade(m, [0, 84], [0, 111], 'gold', { w: 1.3, back: 4, d: 2.8 }); jewel(m, 0, 90, 2.4, 3.2, 'ruby'); jewel(m, 0, 70.5, 2.6, 4, 'ruby'); for (const s of [-1, 1]) { blade(m, [s * 24, 81], [s * 22, 103], 'gold', { w: 1.2, back: 3.6, d: 2.6 }); jewel(m, s * 23.8, 84.6, 2.2, 2.5, 'ruby'); }
  },
  // Viktor : trois cristaux de glace qui poussent dans tous les sens.
  viktor(m, L) {
    m.lathe([[2.9, 5], [2.9, 52]], 'purple', { seg: 6 }); spiral(m, 24, 50, 3, 3, 0.8, 'purple'); for (const y of [23, 51.4]) ring(m, y, 4.6, 1.4, 'steel'); m.lathe([[2.6, 52], [5, 55], [7, 58], [4, 62]], 'steel', { seg: 12 });
    crystal(m, [0, 56, 0], [0, 111, 0], 5.6); crystal(m, [-3, 58, 1], [-23, 97, 0], 4.5); crystal(m, [3, 58, -1], [24, 95, 1], 4.7);
    for (const [a, b, w] of [[[-2, 57, 3], [-13, 84, 7], 3], [[2, 57, 3], [12, 80, 8], 2.9], [[-4, 58, 0], [-29, 77, 3], 3], [[4, 58, 0], [30, 74, -2], 3.1], [[0, 57, 3], [4, 74, 11], 2.6], [[-2, 57, -3], [-9, 82, -9], 3], [[2, 57, -3], [11, 86, -8], 2.8], [[-3, 57, 2], [-20, 64, 8], 2.3], [[3, 57, 2], [19, 62, 7], 2.2]]) crystal(m, a, b, w);
    for (const [x, z, l] of [[-9, 3, 11], [-5, 5, 7], [6, 5, 10], [10, 2, 8], [-15, 1, 7], [15, 2, 9], [0, 6, 6]]) m.sweep(line([x, 61, z], [x, 61 - l, z], 2), (k) => [mix(1.4, 0.05, k), mix(1.4, 0.05, k)], 'ice', { flat: true });
  },
  // Augustin : une petite coque de bois, ses trois mâts sont les trois pointes.
  augustin(m, L) {
    m.lathe([[2.3, 5], [2.3, 50]], 'wood', { seg: 14 }); for (const y of [24, 27, 41, 44]) ring(m, y, 3.7, 1.2, 'gold'); m.lathe([[2.4, 46], [4.6, 48], [5.6, 51]], 'gold', { seg: 16 });
    const deck = (u) => 62 + (u * u) * 4.4 + Math.max(0, u) * 1.6, W = (u) => 9 * Math.max(0, 1 - Math.abs(u) ** 2.6) ** 0.6; m.patch((a, b) => { const u = a * 2 - 1, f = (b - 0.5) * Math.PI, d = 14 * (1 - Math.abs(u) ** 3 * 0.62); return [u * 28, deck(u) - Math.cos(f) * d, Math.sin(f) * (W(u) + 0.2)]; }, 22, 14, (i, j) => (j < 2 || j > 11 ? 'gold' : j % 4 === 1 ? 'black' : 'wood')); m.patch((a, b) => { const u = a * 2 - 1; return [u * 27.6, deck(u) - 0.8, (b * 2 - 1) * W(u)]; }, 14, 2, 'rope'); jewel(m, 0, 55, 9, 2.2, 'gold');
    m.sweep(line([26, 68], [35, 73], 3), (k) => [mix(1.2, 0.6, k), mix(1.2, 0.6, k)], 'wood', { seg: 7 });
    for (const [x, top, w, y0, k] of [[-17, 88, 7.4, 70, 2], [0, 94, 9.6, 68, 3], [17, 87, 7, 70, 2]]) { m.sweep(line([x, 60], [x, top], 3), same(1.15), 'wood', { seg: 8 }); const h = (top - y0 - 1) / k; for (let i = 0; i < k; i++) { const a = y0 + i * h, q = w * (1 - i * 0.16); m.patch((u, v) => [x + (u * 2 - 1) * q * (1 - v * 0.1), a + v * (h - 1.6), 1.6 + Math.sin(u * Math.PI) * Math.sin((v * 0.86 + 0.1) * Math.PI) * 4.4], 8, 6, 'sail'); m.sweep(line([x - q - 1, a + h - 1.2, 1], [x + q + 1, a + h - 1.2, 1], 2), same(0.7), 'wood', { seg: 6 }); } blade(m, [x, top], [x, top + (x ? 14 : 17)], 'gold', { w: x ? 0.78 : 0.95, back: 2, cuff: 'gold' }); }
  },
  // La barre : l'autre idée, une roue de gouvernail à sept poignées.
  helm(m) {
    const y = 72, R = 21; m.lathe([[3.4, 5], [3.4, 52]], 'wood', { seg: 14 }); for (const q of [24, 27, 44]) ring(m, q, 4.6, 1.2, 'gold'); m.sweep(Array.from({ length: 57 }, (_, i) => { const a = i / 56 * TAU; return [Math.cos(a) * R, y + Math.sin(a) * R, 0]; }), same(3, 2), 'wood', { seg: 8 }); for (const q of [R - 3, R + 3]) m.sweep(Array.from({ length: 57 }, (_, i) => { const a = i / 56 * TAU; return [Math.cos(a) * q, y + Math.sin(a) * q, 0]; }), same(0.7, 1.7), 'gold', { seg: 6 });
    for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + i / 7 * TAU, c = Math.cos(a), q = Math.sin(a), at = (r) => [c * r, y + q * r, 0]; m.sweep(line(at(4), at(R - 3), 8), (k) => { const v = 1.1 + Math.sin(k * Math.PI) * 0.9; return [v, v]; }, 'wood', { seg: 8 }); m.ball(c * 11, y + q * 11, 0, 2.2, 'gold', 9); m.sweep(line(at(R + 3), at(R + 14), 8), (k) => { const v = 1 + Math.sin(k * Math.PI) * 1.2; return [v, v]; }, 'wood', { seg: 8 }); m.ball(c * (R + 15), y + q * (R + 15), 0, 1.9, 'gold', 9); const b = a + Math.PI / 7; jewel(m, Math.cos(b) * R, y + Math.sin(b) * R, 1.5, 1.8, `stone${i}`); m.stones.push([Math.cos(b) * R, y + Math.sin(b) * R, 2]); }
    m.lathe([[0.1, -3.4], [6.4, -3], [7, 0], [6.4, 3], [0.1, 3.4]], 'gold', { seg: 20, at: (p, n) => (n ? [p[0], p[2], p[1]] : [p[0], y + p[2], p[1]]) }); jewel(m, 0, y, 3.2, 3.6, 'sea');
  },
  none() {},
};
function build(host, base) {
  const m = new Mesh(), L = LOOKS[host] || LOOKS.seas; (HOSTS[host] || HOSTS.seas)(m, L, base);
  if (base && host === 'seas') { // trois marches de marbre, comme un temple
    for (const p of m.p) p[1] = Math.max(0.4, p[1]); block(m, [-16.6, 16.6, 0, 5], 16.6, 'ivory', { c: 0.5 }); block(m, [-13, 13, 5, 9.6], 13, 'ivory', { c: 0.5 }); block(m, [-9.4, 9.4, 9.6, 14], 9.4, 'ivory', { c: 0.5 }); block(m, [-4.2, 4.2, 13.8, 15.4], 4.2, 'forged', { c: 0.4 });
  } else if (base) {
    for (const p of m.p) p[1] = Math.max(0.4, p[1]);
    m.lathe([[0.1, 0], [22.6, 0], [23.6, 1], [23.6, 6.4], [22.6, 7.6], [19, 8]], 'wood', { seg: 32 }); m.lathe([[19, 7.4], [19.6, 8.4], [19, 9.4]], 'gold', { seg: 32 }); m.lathe([[18.6, 8.6], [18.6, 15.4], [17, 16.8], [12, 17.2]], 'wood', { seg: 32 });
    m.lathe([[13, 16.6], [14, 17.6], [13.4, 18.8], [8, 19.6], [0.1, 20]], host === 'viktor' || host === 'leo' ? 'silver' : 'gold', { seg: 24 });
    if (host === 'max') for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 5.5 + (i * 37 % 7) * 1.4, h = 1 + i % 3; for (let k = 0; k < h; k++) m.lathe([[0.1, 0], [4, 0], [4, 1.7], [3.4, 2], [0.1, 2]], 'gold', { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 19.4 + k * 2, seg: 12 }); }
  }
  return pack(m);
}
function pack(m) { return { p: new Float32Array(m.p.flat()), n: new Float32Array(m.n.flat()), f: new Uint32Array(m.f.flat()), m: m.m, stones: m.stones }; }
const built = new Map(), meshOf = (host, base) => { const k = `${host}|${base ? 1 : 0}`; if (!built.has(k)) built.set(k, build(host, base)); return built.get(k); };
const unit = (h) => h / 112; // pixels par unité

// ---------- L'image ----------
const buffers = new Map();
// Le trident tourné de `turn` (radians), penché de `lean`, haut de h pixels : une petite toile ; dark : 0 éclairé … 1 en contre-jour, bord de
// lumière seulement ; glint : déplace le reflet. Penché, le devant du pied descend : la toile gagne `under` lignes sous le sol (toile.under).
export function tridentImage(host, h, { turn = 0, lean = 0, dark = 0, glint = 0, ink = true, base = false, lit = 6 } = {}) {
  const { p, n, f, m } = meshOf(host, base), s = unit(h), W = Math.ceil(78 * s) + 6, under = Math.ceil((base ? 24 : 7) * s * Math.abs(Math.sin(lean))), H = Math.ceil(h) + 6 + under, key = `${W}|${H}`;
  let b = buffers.get(key); if (!b) { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); b = { c, g, im: g.createImageData(W, H), z: new Float32Array(W * H), q: new Float32Array(p.length) }; b.px = new Uint32Array(b.im.data.buffer); buffers.set(key, b); if (buffers.size > 60) buffers.delete(buffers.keys().next().value); }
  for (let i = 0; i < 7; i++) M[`stone${i}`].c = i < lit ? (i === 5 && host === 'seas' ? M.gem.c : M.sea.c) : M.black.c;
  const { px, z } = b; px.fill(0); z.fill(-1e9);
  const ca = Math.cos(turn), sa = Math.sin(turn), cl = Math.cos(lean), sl = Math.sin(lean), N = p.length / 3; if (b.q.length < p.length * 2) b.q = new Float32Array(p.length * 2); const q = b.q, cx = W / 2, floor = H - under - 3 - s * 1.5; b.c.under = under;
  for (let i = 0; i < N; i++) { const j = i * 3, x = p[j] * ca + p[j + 2] * sa, z0 = -p[j] * sa + p[j + 2] * ca, y = p[j + 1], a = n[j] * ca + n[j + 2] * sa, c = -n[j] * sa + n[j + 2] * ca, e = n[j + 1]; const o = i * 6; q[o] = cx + x * s; q[o + 1] = floor - (y * cl - z0 * sl) * s; q[o + 2] = (y * sl + z0 * cl) * s; q[o + 3] = a; q[o + 4] = e * cl - c * sl; q[o + 5] = e * sl + c * cl; }
  const gl = Math.sin(glint), gc = Math.cos(glint);
  for (let t = 0; t < f.length; t += 3) {
    const A = f[t] * 6, B = f[t + 1] * 6, C = f[t + 2] * 6, x0 = q[A], y0 = q[A + 1], x1 = q[B], y1 = q[B + 1], x2 = q[C], y2 = q[C + 1], area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(area) < 1e-4) continue;
    const X0 = Math.max(1, Math.floor(Math.min(x0, x1, x2))), X1 = Math.min(W - 2, Math.ceil(Math.max(x0, x1, x2))), Y0 = Math.max(1, Math.floor(Math.min(y0, y1, y2))), Y1 = Math.min(H - 2, Math.ceil(Math.max(y0, y1, y2))), mt = m[t / 3], R = mt.c;
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const w0 = ((x1 - x) * (y2 - y) - (x2 - x) * (y1 - y)) / area, w1 = ((x2 - x) * (y0 - y) - (x0 - x) * (y2 - y)) / area, w2 = 1 - w0 - w1; if (w0 < -0.001 || w1 < -0.001 || w2 < -0.001) continue;
      const zz = w0 * q[A + 2] + w1 * q[B + 2] + w2 * q[C + 2], i = y * W + x; if (zz <= z[i]) continue; z[i] = zz;
      let nx = w0 * q[A + 3] + w1 * q[B + 3] + w2 * q[C + 3], ny = w0 * q[A + 4] + w1 * q[B + 4] + w2 * q[C + 4], nz = w0 * q[A + 5] + w1 * q[B + 5] + w2 * q[C + 5]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      // Le reflet : le ciel clair au-dessus, la ligne d'horizon sombre, la mer chaude dessous ; une grande lampe qui passe.
      const ry = 2 * nz * ny, rx = 2 * nz * nx, d = clamp(nx * -0.45 + ny * 0.55 + nz * 0.7), sky = ry > 0.02 ? 0.52 + 0.4 * (1 - Math.abs(ry - 0.5) * 1.5) : ry > -0.3 ? 0.1 + 0.18 * -ry / 0.3 : 0.3 + 0.32 * Math.min(1, (-ry - 0.3) * 1.6), lamp = Math.max(0, 1 - Math.abs(rx * gc + ry * 0.35 - gl * 1.1) * 3.4);
      let v = mt.env * (sky * 0.72 + lamp * 0.62) + (1 - Math.min(1, mt.env)) * (0.12 + d * 0.72) + (d > 0.955 ? 0.3 : 0) + d * 0.12;
      if (dark > 0) { const rim = clamp((1 - nz) * 1.5 - 0.62) * (0.5 + 0.5 * clamp(0.6 + ny * 0.5 + Math.abs(nx) * 0.4)); v = mix(v, 0.02 + rim * 0.95, dark); }
      px[i] = R[Math.max(0, Math.min(7, Math.floor(v * 7.4 + (BAYER[((y & 3) << 2) + (x & 3)] + 0.5) / 16 * 0.8)))];
    }
  }
  if (ink) { const gap = 2.2 * s; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, c = z[i]; if (c < -1e8) { if (z[i - 1] > -1e8 || z[i + 1] > -1e8 || z[i - W] > -1e8 || z[i + W] > -1e8) px[i] = INK; } else if (s > 0.9 && (z[i + 1] - c > gap || z[i + W] - c > gap || z[i - 1] - c > gap || z[i - W] - c > gap) && (host !== 'seas' || step(z, i, 1, c, gap) || step(z, i, W, c, gap))) px[i] = INK; } }
  b.g.putImageData(b.im, 0, 0); return b.c;
}
// Une vraie marche entre deux morceaux, pas la fuite d'une face plate vue presque de côté : la pente change d'un côté à l'autre du pixel.
const step = (z, i, d, c, gap) => { const a = z[i + d] - c, b = c - z[i - d]; return Math.max(a, -b) > gap && (z[i - d] < -1e8 || z[i + d] < -1e8 ? Math.max(a, -b) > gap * 3 : Math.abs(a - b) > gap * 0.8); };
export function drawTrident(g, x, y, h, o = {}) { const c = tridentImage(o.host || 'seas', h, o); g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height + c.under + 4)); return c; }
// Où est la pierre i (0 à 6, la septième au centre) d'un trident posé en (x, y).
export function stoneAt(i, x, y, h, { host = 'seas', turn = 0, base = false } = {}) { const s = unit(h), [a, b, c] = meshOf(host, base).stones[i] || [0, 73.5, 3]; return [x + (a * Math.cos(turn) + c * Math.sin(turn)) * s, y + 1 - (b + 1.5) * s]; }
