// Quand personne ne sait où va le prix : cinq guerres commerciales, une par marchandise, et l'hiver incertain (demande du propriétaire,
// 2026-12-31). Rien ne penche vers la hausse ni vers la baisse : ça va, ça revient, et chaque film finit en suspens, au milieu.
// Le même douanier dans les cinq guerres : son téléphone sonne, il change le chiffre de son panneau, et tout repart dans l'autre sens.
import { hash, R } from './pixel.js';
import { bank, bigFilm, dark, DAYCLOUD, flock, frame, GH, grad, GW, house, human, keep, lite, orb, oval, sail, sheet, shine, smooth, span, steam, vessel, wire } from './bigfilm.js';
import { arm, beam, eyes, harbour, INSPECTOR, perched, quay, tilted } from './bigcast.js';
import { captain, COAT, looseCap } from './bigcaptain.js';
import { sweat } from './bighush.js';
import { handset, notes, put } from './bigitems.js';
import { num } from './bigrates.js';

// ---------- Le douanier et son panneau ----------
// Une tuile du panneau (26 × 38), son chiffre d'après la valeur : rouge quand le droit est haut, vert quand il est bas.
const inkOf = (n) => (n >= 40 ? '#c8202c' : n <= 10 ? '#2a8a44' : '#22384c');
const face = (ch, c) => keep(`sw-tile${ch}${c}`, () => sheet(26, 38, (q) => { R(q, 0, 0, 26, 38, '#c8c0ac'); R(q, 0, 0, 25, 37, '#f8f2e2'); R(q, 1, 1, 23, 2, '#ffffff'); if (ch === '%') { for (const [a, b] of [[4, 5], [14, 21]]) { R(q, a, b, 8, 11, c); R(q, a + 3, b + 3, 2, 5, '#f8f2e2'); } for (let i = 0; i < 28; i++) R(q, 18 - Math.round(i * 0.55), 5 + i, 4, 1, c); } else if (ch) num(q, 4, 4, 6, ch, c); R(q, 0, 18, 26, 1, '#b8ae98'); R(q, 0, 19, 26, 1, '#ffffff'); }));
// Une tuile qui bascule de a à b : q de 0 à 1, la moitié haute tombe.
function flap(g, x, y, a, b, q) {
  x = Math.round(x); y = Math.round(y); if (q <= 0 || q >= 1) { g.drawImage(q <= 0 ? a : b, x, y); return; }
  g.drawImage(b, 0, 0, 26, 19, x, y, 26, 19); g.drawImage(a, 0, 19, 26, 19, x, y + 19, 26, 19);
  const k = Math.cos(q * Math.PI), h = Math.max(2, Math.round(Math.abs(k) * 19)); if (k > 0) g.drawImage(a, 0, 0, 26, 19, x, y + 19 - h, 26, h); else g.drawImage(b, 0, 19, 26, 19, x, y + 19, 26, h);
  R(g, x, k > 0 ? y + 19 - h : y + 18 + h, 26, 1, '#8a806c');
}
const two = (n) => String(n).padStart(2, ' ');
// Le panneau, planté en (x, y) ; st : { a, b, q } l'ancienne valeur, la nouvelle, le basculement ; bare : les crochets seuls.
function board(g, x, y, st, { legs = 40, bare = false } = {}) {
  const X = Math.round(x - 50), Y = Math.round(y - legs - 66); for (const d of [14, 80]) { R(g, X + d, Y + 60, 6, legs + 6, '#6a4a30'); R(g, X + d, Y + 60, 2, legs + 6, '#a87a50'); }
  R(g, X - 2, Y - 2, 104, 68, '#14161c'); R(g, X, Y, 100, 64, '#1d3a5c'); R(g, X, Y, 100, 2, '#4a78a8'); for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) R(g, X + ((i * 10 + j) % 100), Y + 3 + j, 5, 1, '#d8343a'); for (let j = 0; j < 8; j++) for (let i = 0; i < 100; i++) if ((i - j + 100) % 10 >= 5) R(g, X + i, Y + 3 + j, 1, 1, '#f8f2e2');
  R(g, X + 5, Y + 15, 90, 44, '#10233a'); const A = two(st.a), B = two(st.b); if (bare) { for (const i of [0, 1, 2]) { R(g, X + 18 + i * 29, Y + 19, 6, 2, '#d0a030'); R(g, X + 20 + i * 29, Y + 21, 2, 4, '#d0a030'); } return [X, Y]; }
  for (const i of [0, 1]) flap(g, X + 8 + i * 29, Y + 18, face(A[i] === ' ' ? '' : A[i], inkOf(st.a)), face(B[i] === ' ' ? '' : B[i], inkOf(st.b)), A[i] === B[i] && inkOf(st.a) === inkOf(st.b) ? 0 : st.q); g.drawImage(face('%', '#22384c'), X + 66, Y + 18); return [X, Y];
}
// Le téléphone de campagne sur son poteau ; ring : il sonne.
function phoneBox(g, t, x, y, { ring = false, up = false } = {}) {
  R(g, x - 2, y - 46, 5, 46, '#6a4a30'); R(g, x - 2, y - 46, 2, 46, '#a87a50'); const j = ring ? Math.round(Math.sin(t * 60)) : 0; R(g, x - 9 + j, y - 66, 19, 24, '#14161c'); R(g, x - 8 + j, y - 65, 17, 22, '#c8202c'); R(g, x - 8 + j, y - 65, 17, 2, '#ff7a6a'); oval(g, x + 4 + j, y - 54, 4, 4, '#f4f0e4'); R(g, x + 3 + j, y - 55, 2, 2, '#14161c'); if (!up) handset(g, x - 5 + j, y - 63, 2, '#22262e');
  if (ring) for (const d of [-1, 1]) for (let r = 0; r < 2; r++) for (let a = -3; a <= 3; a++) R(g, x + d * (16 + r * 7) * Math.cos(a * 0.2), y - 56 + (16 + r * 7) * Math.sin(a * 0.2), 2, 2, '#fff4d0');
}
// Le douanier ; look : [dx, dy] du regard.
const officer = (g, x, y, s, p = {}, look = null) => { human(g, x, y, { s, ...INSPECTOR, ...p }); if (look) eyes(g, x, y, s, ...look); };
// Le chiffre au fil du film : V les valeurs, T les instants où il change ; hold : le dernier basculement reste au milieu.
function duty(t, V, T, hold = true) {
  let i = 0; while (i < T.length && t >= T[i]) i++; if (!i) return { a: V[0], b: V[0], q: 0, i, n: V[0], since: t }; const last = hold && i === T.length, q = span(t, T[i - 1], T[i - 1] + 0.35);
  return { a: V[i - 1], b: V[i], q: last ? Math.min(q, 0.5 + Math.sin(t * 5) * 0.16) : q, i, n: last ? null : V[i], since: t - T[i - 1], last };
}
// Le douanier au travail : le téléphone sonne, il décroche, il change le chiffre. (x, y) : ses pieds ; p : le téléphone, b : le panneau.
function customs(g, t, T, st, { x, y, s = 3.4, p = null, b, legs = 30, look = [1, -0.4] }) {
  const u = T.find((v) => t > v - 1 && t < v + 0.08), up = st.last || (u && t > u - 0.45), flipping = st.q > 0 && st.q < 1; if (p) phoneBox(g, t, p, y - 2, { ring: u && !up, up });
  officer(g, x, y, s, { arms: [up ? 2.5 : 0.3, flipping && !st.last ? 2.3 : 0.3], hold: [up ? (q, a, c) => handset(q, a + 2, c - 10, 2.2, '#22262e') : null, null] }, look); return board(g, b, y + 2, st, { legs });
}

// ---------- L'automobile : la file monte à bord, la file redescend ----------
// Une forme rangée par rangée : pts [y, gauche, droite] en unités, u pixels par unité, autour de (ox, oy).
const rows = (q, ox, oy, u, pts, c) => { const y0 = Math.round(oy + pts[0][0] * u), y1 = Math.round(oy + pts[pts.length - 1][0] * u); for (let y = y0, i = 0; y < y1; y++) { const v = (y + 0.5 - oy) / u; while (i < pts.length - 2 && v > pts[i + 1][0]) i++; const [a, l, r] = pts[i], [b, m, n] = pts[i + 1], f = Math.max(0, Math.min(1, (v - a) / (b - a || 1))), L = Math.round(ox + (l + (m - l) * f) * u), W = Math.round(ox + (r + (n - r) * f) * u) - L; if (W > 0) R(q, L, y, W, 1, c); } };
const wheel = (q, x, y, r) => { orb(q, x, y, r, '#23262e', '#0e0f14'); orb(q, x, y, Math.round(r * 0.55), '#c4ccd4', '#8a929c'); R(q, x - 1, y - 1, 3, 3, '#4a525c'); };
const U = 1.3;
const carOf = (c) => keep(`sw-car${c}`, () => sheet(134, 62, (q) => {
  const X = 66, Y = 58, S = (p, k) => rows(q, X, Y, U, p, k); S([[-41, -17, 9], [-38, -23, 15], [-26, -32, 26], [-25, -45, 34], [-23, -46, 43], [-15, -47, 47], [-7, -46, 47], [-5, -44, 45]], '#14161c');
  S([[-40, -16, 8], [-38, -21, 13], [-26, -30, 24]], c); S([[-40, -16, 8], [-39, -18, 10]], lite(c, 0.45)); S([[-25.4, -44, 33], [-23, -45, 42], [-15, -46, 46], [-7, -45, 46]], c); S([[-25.4, -44, 33], [-24.4, -44, 38]], lite(c, 0.5)); S([[-14, -46, 46], [-7, -45, 46]], dark(c, 0.78)); S([[-9, -45, 46], [-7, -45, 46]], '#2a2e36');
  S([[-37, -17, -5], [-27, -26, -5]], '#2a3a4e'); S([[-37, -2, 9], [-27, -2, 20]], '#2a3a4e'); S([[-37, -17, -10], [-31, -22, -14]], '#7a94ac'); S([[-37, -2, 2], [-31, -2, 1]], '#7a94ac'); R(q, X - 4 * U, Y - 25 * U, 1, 16 * U, dark(c, 0.6)); R(q, X - 1 * U, Y - 21 * U, 6, 2, dark(c, 0.55)); R(q, X + 42 * U, Y - 20 * U, 5, 6, '#fff4c0'); R(q, X - 46 * U, Y - 20 * U, 4, 7, '#8a1a18');
  for (const a of [-27, 27]) { orb(q, X + a * U, Y - 8 * U + 3, 13, '#14161c'); wheel(q, Math.round(X + a * U), Math.round(Y - 7), 10); }
}));
const lorryOf = (c) => keep(`sw-lorry${c}`, () => sheet(180, 124, (q) => {
  const X = 164, Y = 120, S = (p, k) => rows(q, X, Y, U, p, k); S([[-24, -120, -40], [-14, -120, -40]], '#2a2e36'); S([[-24, -120, -40], [-23, -120, -40]], '#6a727c'); S([[-30, -100, -74], [-24, -104, -70]], '#3a4048'); for (const y of [-92, -80, -68, -56, -44, -32]) R(q, X - 62 * U, Y + y * U, 6, 13, '#c4ccd4'); R(q, X - 62 * U, Y - 92 * U, 2, 78 * U, '#f4f8fc'); R(q, X - 63 * U, Y - 94 * U, 8, 3, '#4a525c');
  S([[-89, -54, -34], [-84, -56, -22], [-80, -57, -14], [-70, -57, -6], [-45, -57, 3], [-40, -57, 5], [-10, -57, 6], [-6, -57, 6]], '#14161c'); S([[-88, -53, -35], [-84, -55, -23], [-80, -56, -15], [-70, -56, -7], [-45, -56, 2], [-40, -56, 4], [-10, -56, 5]], c); S([[-88, -53, -35], [-86, -54, -30]], lite(c, 0.5)); S([[-78, -56, -14], [-77, -56, -13]], dark(c, 0.6)); S([[-20, -56, 5], [-10, -56, 5]], dark(c, 0.76)); S([[-38, -56, 4], [-35, -56, 4]], '#f4f0e4');
  S([[-68, -32, -13], [-46, -32, -5]], '#2a3a4e'); S([[-68, -32, -24], [-56, -32, -28]], '#7a94ac'); S([[-68, -10, -7], [-46, -2, 2]], '#4a6480'); for (const x of [-36, -3]) R(q, X + x * U, Y - 44 * U, 1, 34 * U, dark(c, 0.6)); R(q, X - 33 * U, Y - 40 * U, 7, 2, '#c4ccd4'); R(q, X + 0 * U, Y - 28 * U, 7, 8, '#fff4c0'); S([[-10, -56, 6], [-6, -56, 6]], '#c4ccd4'); S([[-24, -70, -58], [-12, -70, -58]], '#c4ccd4');
  for (const a of [-14, -80, -104]) { orb(q, Math.round(X + a * U), Y - 13, 17, '#14161c'); wheel(q, Math.round(X + a * U), Y - 13, 14); }
}));
const DRIVERS = [{ skin: '#e8b98f', hair: '#3a2418' }, { skin: '#a86f4c', hair: '#1a1a1a' }, { skin: '#f0c8a0', hair: '#a8683a' }, { skin: '#c68a5e', hair: '#2a2a30' }];
// Une tête à la fenêtre, tournée vers le panneau.
const peek = (g, x, y, i) => { const D = DRIVERS[i % 4]; R(g, x - 1, y - 1, 14, 15, '#14161c'); R(g, x, y, 12, 13, D.skin); R(g, x, y, 12, 4, D.hair); R(g, x, y, 3, 8, D.hair); for (const e of [4, 8]) { R(g, x + e, y + 6, 3, 3, '#ffffff'); R(g, x + e + 1, y + 6, 2, 2, '#14161c'); } R(g, x + 5, y + 11, 5, 1, '#8a3028'); };
function car(g, x, y, c, i, { stop = false, back = false } = {}) { g.drawImage(carOf(c), Math.round(x) - 66, Math.round(y) - 58); peek(g, Math.round(x + 3), Math.round(y - 50), i); if (stop) { R(g, x - 60, y - 26, 5, 7, '#ff4a3a'); shine(g, x - 60, y - 23, 26, 20, '#ff3a2a', 0.9); } if (back) { R(g, x - 60, y - 18, 5, 4, '#ffffff'); shine(g, x - 62, y - 16, 20, 14, '#ffffff', 0.8); } }
function lorry(g, x, y, c, i, { stop = false } = {}) { g.drawImage(lorryOf(c), Math.round(x) - 164, Math.round(y) - 120); peek(g, Math.round(x - 34), Math.round(y - 87), i); if (stop) { R(g, x - 160, y - 28, 5, 8, '#ff4a3a'); shine(g, x - 158, y - 24, 26, 20, '#ff3a2a', 0.9); } }
// La muraille du transporteur de voitures : on n'en voit qu'un pan, la porte et les voitures déjà rangées dedans.
const rollOn = () => keep('sw-hull', () => sheet(290, 260, (q, w, h) => {
  q.drawImage(grad(['#f4f2ea', '#dcdcd8', '#c0c4c8'], w, 90), 0, 0); q.drawImage(grad(['#2f6a94', '#24547a', '#1a3e5e'], w, h - 90), 0, 90); R(q, 0, 90, w, 3, '#f4f2ea'); for (let y = 24; y < h; y += 34) { R(q, 0, y, w, 1, 'rgba(10,16,30,0.28)'); R(q, 0, y + 1, w, 1, 'rgba(255,255,255,0.14)'); } for (let x = 30; x < w; x += 62) for (let y = 0; y < h; y += 34) R(q, x + ((y / 34) % 2) * 28, y, 1, 34, 'rgba(10,16,30,0.2)');
  for (let i = 0; i < 6; i++) { R(q, 20 + i * 46, 34, 26, 12, '#5a6470'); for (let j = 0; j < 4; j++) R(q, 20 + i * 46, 35 + j * 3, 26, 1, '#aab4bc'); } for (let i = 0; i < 14; i++) R(q, hash(i, 5) % w, 92 + (hash(i, 6) % 5) * 34, 2, 8 + hash(i, 7) % 22, 'rgba(150,84,44,0.45)'); R(q, 0, 0, 3, h, '#0e1a2a'); R(q, 3, 0, 4, h, 'rgba(255,255,255,0.25)');
  R(q, 52, 96, 128, 122, '#0c121c'); R(q, 56, 100, 120, 114, '#1c2632'); for (let i = 0; i < 4; i++) { R(q, 62 + i * 30, 104, 18, 3, '#fff4c8'); } R(q, 56, 150, 120, 4, '#3a4656'); for (const [x, y, c] of [[70, 150, '#8a3a34'], [122, 150, '#3a5a7a']]) { R(q, x, y - 14, 40, 10, dark(c, 0.8)); R(q, x + 8, y - 22, 22, 9, dark(c, 0.6)); for (const a of [7, 30]) R(q, x + a, y - 5, 6, 5, '#0c0e14'); } for (const x of [50, 178]) for (let y = 96; y < 218; y += 12) { R(q, x, y, 4, 6, '#f2c23a'); R(q, x, y + 6, 4, 6, '#22262e'); }
}));
const CARS = ['#d8382c', '#f0b428', '#3a7ab8', '#f0ece0', '#3a9a5a'], RAMP = { x0: 186, y0: 298, x1: 372, y1: 222 };
export const paintBigAutoWar = bigFilm((g, t, o) => {
  harbour(g, t, 'day', 168); flock(g, t, 4, 120, 60, 10, -1); quay(g, 236, 'day'); g.drawImage(rollOn(), 316, -6); for (let i = 0; i < 30; i++) R(g, 318 + i * 10, 236 + i % 2, 8, 2, '#0e1a2a');
  const st = duty(t, [10, 60, 0, 45], [2.2, 4.4, 6.4]), { x0, y0, x1, y1 } = RAMP, a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  const move = [0, 1, -0.3, 0.45], X = smooth(span(t, 0, 2.2)) * move[1] + smooth(span(t, 2.5, 4.4)) * (move[2] - move[1]) + smooth(span(t, 4.7, 6.4)) * (move[3] - move[2]) + (t > 6.9 ? Math.sin((t - 6.9) * 2.2) * 0.07 : 0), stop = st.last ? Math.sin(t * 2.2) < 0 : st.n >= 40, D = X * 110 - 60;
  // la rampe et ses chaînes
  for (const d of [0, 10]) wire(g, 374 + d, 116, 296 + d, y0 + (y1 - y0) * 0.6 - 4, '#5a6470'); for (let i = 0; i <= L; i++) { const x = x0 + i * Math.cos(a), y = y0 + i * Math.sin(a); R(g, x, y, 2, 13 - i * 0.02, i % 14 < 7 ? '#5a626c' : '#525a64'); R(g, x, y, 2, 2, '#aab4be'); R(g, x, y + 10, 2, 3, i % 16 < 8 ? '#f2c23a' : '#22262e'); }
  R(g, 370, 222, 126, 4, '#aab4be');
  // la file, du quai au pont : chaque voiture pose ses deux roues sur le chemin
  const on = (v) => (v < 0 ? [x0 + v, y0] : v < L ? [x0 + v * Math.cos(a), y0 + v * Math.sin(a)] : [x1 + v - L, y1]);
  g.save(); g.beginPath(); g.rect(0, 0, 492, GH); g.clip(); for (const [i, s0] of [[3, 268], [2, 130], [1, -8], [0, -88]]) { const v = s0 + D, big = i === 0, [p, q] = [on(v - (big ? 104 : 35)), on(v + (big ? -18 : 35))], n = Math.atan2(q[1] - p[1], q[0] - p[0]), x = q[0] - (big ? -18 : 35) * Math.cos(n), y = q[1] - (big ? -18 : 35) * Math.sin(n) + 3, st2 = { stop, back: stop && !st.last }; tilted(g, n, x, y, (c) => (big ? lorry(c, x, y, '#e06a28', 2, st2) : car(c, x, y, CARS[i], i, st2))); } g.restore();
  // le capitaine guide la file ; le douanier et son panneau
  captain(g, 300, 330, 3.2, { arms: st.last ? [2.2, 1.1] : st.n >= 40 ? [1.9, 1.9] : [2.4 + Math.sin(t * 7) * 0.3, 0.3] }); eyes(g, 300, 330, 3.2, 1, -0.2);
  customs(g, t, [2.2, 4.4, 6.4], st, { x: 480, y: 332, p: 446, b: 544 });
  frame(g, 0.4);
});

// ---------- Les machines : la poignée de main ----------
// Une roue dentée, seize dents, six rayons ; f : son cran, de 0 à 11 (elle se répète tous les soixante degrés : dix-huit dents).
const gear = (r, f, c) => keep(`sw-gear${r}|${f}${c}`, () => sheet(r * 2 + 3, r * 2 + 3, (q) => {
  const T = 18, a0 = f / 12 * Math.PI / 3, D = [dark(c, 0.55), dark(c, 0.8), c, lite(c, 0.3)]; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j), a = Math.atan2(j, i) - a0, tooth = Math.cos(a * T) > -0.1; if (d > (tooth ? r : r * 0.86)) continue; const edge = d > (tooth ? r - 1.4 : r * 0.86 - 1.4), sp = Math.abs(Math.sin(a * 3)) * d < 3.6 * 3 / 2, rim = d > r * 0.66, hub = d < r * 0.26; if (!rim && !hub && !sp) continue;
    const l = -(i + j) / (d || 1); R(q, r + 1 + i, r + 1 + j, 1, 1, edge ? '#14161c' : d < r * 0.09 ? '#14161c' : d < r * 0.17 ? D[0] : D[Math.max(0, Math.min(3, Math.round(1.7 + l * 0.9)))]); }
}));
const spin = (g, x, y, r, a, c) => { const S = Math.PI / 3, f = Math.floor((((a % S) + S) % S) / S * 12) % 12; g.drawImage(gear(r, f, c), Math.round(x) - r - 1, Math.round(y) - r - 1); };
const works = () => keep('sw-works', () => sheet(GW, GH, (q) => { // l'atelier : verrière, fermes du toit, sol de ciment
  q.drawImage(grad(['#8c9cac', '#a8b4bc', '#b8bcb8'], GW, 286), 0, 0); for (let i = 0; i < 6; i++) { const x = 14 + i * 100; R(q, x - 3, 47, 80, 134, '#5a6672'); q.drawImage(grad(['#bfe0f4', '#e4f4f8', '#fff6dc'], 74, 128), x, 50); for (let j = 1; j < 4; j++) R(q, x + j * 18.5, 50, 2, 128, '#6a7682'); for (let j = 1; j < 4; j++) R(q, x, 50 + j * 32, 74, 2, '#6a7682'); }
  R(q, 0, 26, GW, 8, '#46525e'); R(q, 0, 26, GW, 2, '#8a98a4'); for (let i = 0; i < 24; i++) wire(q, i * 25, i % 2 ? 26 : 0, (i + 1) * 25, i % 2 ? 0 : 26, '#46525e'); for (let x = 88; x < GW; x += 200) { R(q, x, 0, 10, 286, '#5a6672'); R(q, x, 0, 3, 286, '#8a98a4'); }
  for (let y = 186; y < 286; y += 12) for (let x = -((y / 12) % 2) * 14; x < GW; x += 28) { R(q, x, y, 27, 11, '#9a7466'); R(q, x, y, 27, 2, '#b08a78'); } R(q, 0, 180, GW, 6, '#7a8690'); q.drawImage(grad(['#8a8680', '#6e6a66', '#54504e'], GW, 50), 0, 286); R(q, 0, 286, GW, 2, '#b4b0a4'); for (let x = -40; x < GW; x += 90) wire(q, x + 60, 286, x, GH, '#5e5a58');
  R(q, 0, 316, GW, 4, '#d8a83a');
}));
function machine(g, t, a) { // la machine à vendre, sur sa palette
  g.drawImage(keep('sw-machine', () => sheet(270, 256, (q) => {
    const G = '#3f7f72'; R(q, 8, 238, 254, 7, '#8a5c34'); R(q, 8, 238, 254, 2, '#c08a50'); for (const x of [16, 118, 224]) { R(q, x, 245, 28, 10, '#6a4226'); R(q, x, 245, 28, 2, '#9a6a40'); } R(q, 20, 26, 230, 212, '#14161c'); q.drawImage(grad([lite(G, 0.25), G, dark(G, 0.7)], 226, 208), 22, 28); R(q, 22, 28, 226, 3, lite(G, 0.6)); R(q, 240, 28, 8, 208, dark(G, 0.62)); R(q, 48, 38, 166, 128, '#14161c'); R(q, 50, 40, 162, 124, '#1e3a38'); R(q, 50, 40, 162, 4, '#122624');
    for (let i = 0; i < 7; i++) for (const y of [32, 230]) { R(q, 30 + i * 34, y, 4, 4, dark(G, 0.55)); R(q, 30 + i * 34, y, 2, 2, lite(G, 0.6)); } for (let i = 0; i < 6; i++) R(q, 60 + i * 9, 180, 5, 44, '#14302c'); R(q, 34, 4, 26, 24, '#14161c'); R(q, 36, 6, 22, 22, '#c4ccd4'); R(q, 36, 6, 6, 22, '#f0f4f8'); R(q, 92, 14, 90, 14, '#14161c'); R(q, 94, 16, 86, 12, dark(G, 0.85)); R(q, 94, 16, 86, 3, lite(G, 0.4)); for (const x of [196, 216]) { orb(q, x, 184, 8, '#f8f4e4', '#b8b0a0'); R(q, x, 178, 1, 7, '#c8202c'); }
  })), 86, 62);
  spin(g, 186, 158, 46, a, '#e0a838'); spin(g, 247, 190, 28, -a * 46 / 28 + 0.18, '#c4ccd4'); for (let i = 0; i < 3; i++) { const on = Math.floor(t * 3 + i) % 3 === 0; R(g, 196 + i * 16, 82, 7, 5, on ? ['#ff5a4a', '#ffd84a', '#6af07a'][i] : '#14302c'); }
}
export const paintBigMachineWar = bigFilm((g, t, o) => {
  const T = [2.4, 4.6, 6.8], st = duty(t, [10, 60, 0, 45], T), turn = (u) => (u < T[0] ? u : u < T[1] ? 2 * T[0] - u : u < T[2] ? 2 * T[0] - 2 * T[1] + u : 2 * T[0] - 2 * T[1] + T[2] + Math.sin((u - T[2]) * 2.4) * 0.16);
  g.drawImage(works(), 0, 0); shine(g, 210, 120, 260, 150, '#fff0c8', 0.18); machine(g, t, turn(t) * 1.1);
  // la main de l'acheteur, puis celle du vendeur : l'un la tend quand l'autre la retire
  const go = (u) => smooth(span(t, u + 0.3, u + 0.9)), buy = 0.2 + go(0) * 0.75 - go(T[0]) * 0.95 + go(T[1]) * 0.95 - go(T[2]) * 0.12 + (st.last ? Math.sin(t * 2.4) * 0.05 : 0), sell = 0.2 + go(0) * 0.75 - go(T[1]) * 0.95 + go(T[2]) * 0.83 + (st.last ? Math.sin(t * 2.4 + 0.6) * 0.05 : 0), k = 5.6;
  const X = 128 + buy * 14, Y = 312 - sell * 16; oval(g, X + 2, 334, 34, 4, 'rgba(20,16,20,0.4)'); oval(g, Y + 2, 334, 34, 4, 'rgba(20,16,20,0.4)');
  human(g, Y, 334, { s: k, k: 2, coat: '#8a4a5c', legs: '#3a2c38', hat: 'helmet', hatC: '#f2c23a', beard: null, arms: [0.2 + sell * 1.15, 0.2] }); captain(g, X, 334, k, { arms: [0.2, 0.2 + buy * 1.15] }); const L = st.last || t > T[0] - 0.6 ? 1 : 0; eyes(g, X, 334, k, 1, L ? -0.2 : 0.2); eyes(g, Y, 334, k, L ? 1 : -1, L ? -0.2 : 0.2);
  customs(g, t, T, st, { x: 456, y: 328, p: 420, b: 526 });
  frame(g, 0.4);
});

// ---------- Les biens manufacturés : une étiquette sur l'autre ----------
const label = (n) => keep(`sw-label${n}`, () => sheet(34, 20, (q) => { R(q, 2, 0, 31, 19, '#14161c'); R(q, 0, 5, 3, 9, '#14161c'); R(q, 3, 1, 29, 17, '#fff8e4'); R(q, 1, 6, 3, 7, '#fff8e4'); R(q, 3, 15, 29, 3, '#dccfae'); R(q, 4, 8, 3, 3, '#14161c'); num(q, 10, 4, 3, String(n), inkOf(n)); }));
const PRICES = [20, 60, 10, 50, 20, 70, 10, 60, 30, 50, 10, 70, 20, 60, 30, 50, 10];
const goods = () => keep('sw-shop', () => sheet(GW, GH, (q) => { // la boutique : les étagères de choses toutes neuves
  q.drawImage(grad(['#d8b890', '#e4c8a0', '#d0a880'], GW, 290), 0, 0); for (let x = 0; x < GW; x += 24) for (let y = 0; y < 290; y += 24) if (((x + y) / 24) % 2) { R(q, x + 10, y + 10, 4, 4, '#c89c70'); R(q, x + 11, y + 8, 2, 8, '#c89c70'); } q.drawImage(grad(['#8a5c40', '#6a4430'], GW, 46), 0, 290); R(q, 0, 236, GW, 54, '#7a4a34'); R(q, 0, 236, GW, 3, '#b07850'); for (let x = 12; x < GW; x += 46) { R(q, x, 244, 34, 40, '#6a3e2c'); R(q, x, 244, 34, 1, '#4a2a1e'); R(q, x, 283, 34, 1, '#9a6444'); }
  for (const y of [74, 138, 202]) { R(q, 396, y, 194, 6, '#6a4028'); R(q, 396, y, 194, 2, '#b07848'); R(q, 396, y + 6, 194, 3, 'rgba(60,30,16,0.35)'); for (const x of [404, 576]) R(q, x, y + 6, 4, 8, '#4a2c1c'); }
  const radio = (x, y, c) => { R(q, x, y - 26, 42, 26, '#14161c'); R(q, x + 1, y - 25, 40, 24, c); R(q, x + 1, y - 25, 40, 2, lite(c, 0.5)); for (let i = 0; i < 5; i++) R(q, x + 5, y - 20 + i * 3, 16, 1, dark(c, 0.5)); R(q, x + 24, y - 21, 14, 6, '#fff4c8'); R(q, x + 30, y - 21, 1, 6, '#c8202c'); orb(q, x + 31, y - 8, 4, '#f4f0e4', '#a09888'); wire(q, x + 36, y - 26, x + 48, y - 44, '#8c949c'); }, fan = (x, y, c) => { orb(q, x, y - 24, 17, '#e4e8ec', '#a8b0b8'); orb(q, x, y - 24, 15, '#6a8494', '#4a6272'); for (let i = 0; i < 4; i++) beam(q, x, y - 24, x + Math.cos(i * 1.57 + 0.5) * 11, y - 24 + Math.sin(i * 1.57 + 0.5) * 11, 6, c); orb(q, x, y - 24, 4, '#f4f0e4', '#a09888'); R(q, x - 2, y - 8, 4, 6, '#a8b0b8'); R(q, x - 10, y - 3, 20, 3, c); }, kettle = (x, y, c) => { rows(q, x, y, 1, [[-24, -3, 3], [-21, -9, 9], [-10, -14, 14], [-1, -13, 13], [0, -13, 13]], '#14161c'); rows(q, x, y, 1, [[-23, -2, 2], [-20, -8, 8], [-10, -13, 13], [-1, -12, 12]], c); rows(q, x, y, 1, [[-19, -7, -3], [-10, -11, -7], [-4, -11, -8]], lite(c, 0.6)); beam(q, x + 12, y - 12, x + 20, y - 20, 4, c); wire(q, x - 9, y - 21, x - 4, y - 32, '#14161c'); wire(q, x + 9, y - 21, x + 4, y - 32, '#14161c'); R(q, x - 5, y - 33, 11, 3, '#14161c'); }, clock = (x, y, c) => { orb(q, x, y - 15, 14, c, dark(c)); orb(q, x, y - 15, 11, '#fff8e4', '#e0d4b8'); R(q, x, y - 23, 1, 9, '#14161c'); R(q, x, y - 15, 6, 1, '#14161c'); for (const e of [-9, 6]) { R(q, x + e, y - 31, 5, 4, c); R(q, x + e, y - 2, 4, 3, '#14161c'); } }, iron = (x, y, c) => { rows(q, x, y, 1, [[-15, -8, 16], [-8, -16, 18], [-3, -20, 18], [0, -20, 18]], '#14161c'); rows(q, x, y, 1, [[-14, -7, 15], [-8, -14, 17], [-4, -18, 17]], c); R(q, x - 18, y - 4, 35, 3, '#d4dce4'); R(q, x - 4, y - 23, 20, 4, '#22262e'); R(q, x + 12, y - 20, 4, 6, '#22262e'); };
  radio(410, 74, '#c8503c'); kettle(480, 74, '#4a9a8c'); fan(520, 74, '#e0a030'); clock(562, 74, '#c8503c'); fan(426, 138, '#d0584a'); clock(466, 138, '#3a6a9a'); radio(494, 138, '#e8d8b0'); iron(562, 138, '#3a7ab8'); kettle(428, 202, '#d8a030'); iron(478, 202, '#c8503c'); clock(518, 202, '#4a9a5a'); radio(542, 202, '#3a6a9a');
}));
export const paintBigGoodsWar = bigFilm((g, t, o) => {
  const T = [2.4, 4.6, 6.8], st = duty(t, [10, 60, 0, 45], T); g.drawImage(goods(), 0, 0);
  // la vitrine : la rue, le douanier et son panneau
  g.save(); g.beginPath(); g.rect(22, 34, 208, 196); g.clip(); g.drawImage(grad(['#4a9ad8', '#9ad0ec', '#e8f4ec'], 208, 196), 22, 34); g.drawImage(bank(77, 240, 44, DAYCLOUD), Math.round(10 - t * 2), 44); [[20, 60, 74, '#e8c8a0'], [78, 54, 92, '#c88870'], [130, 60, 70, '#a8c0b0'], [188, 50, 88, '#e8d8b0']].forEach(([x, w, h, c], i) => house(g, x, 206, w, h, i, c, { lit: 0 })); R(g, 22, 206, 208, 24, '#a8a094'); R(g, 22, 206, 208, 2, '#d8d0bc');
  customs(g, t, T, st, { x: 70, y: 238, b: 146, legs: 34, look: [1, -0.3] }); g.globalAlpha = 0.13; for (let i = 0; i < 196; i++) R(g, 60 + (196 - i) * 0.4, 34 + i, 26, 1, '#ffffff'); g.globalAlpha = 1; g.restore();
  for (const [x, y, w, h] of [[14, 26, 224, 8], [14, 230, 224, 9], [14, 26, 8, 212], [230, 26, 8, 212]]) { R(g, x, y, w, h, '#2a6a5c'); R(g, x, y, w > h ? w : 2, w > h ? 2 : h, '#5aa48c'); } for (let i = 0; i < 14; i++) { const x = 8 + i * 17; R(g, x, 12, 17, 22, i % 2 ? '#fff4e0' : '#c8303a'); oval(g, x + 8, 34, 8, 6, i % 2 ? '#fff4e0' : '#c8303a'); } R(g, 8, 10, 238, 3, '#7a1c20');
  // le comptoir, le grille-pain, la tour d'étiquettes
  const N = PRICES.length, w = Math.min(N, Math.max(1, 1 + span(t, 0.6, 7.4) * (N - 1))), n = Math.floor(w), fly = n < N ? span(w - n, 0.45, 1) : 0, lean = 0.05 + span(t, 3, 7) * 0.55 + Math.sin(t * 2.2) * 0.12 * span(t, 4, 7), pay = (v) => ({ 10: 1.15, 60: 0.25, 0: 1.15, 45: 0.7 }[v]);
  let hx = 0, hy = 0; human(g, 474, 308, { s: 5.4, k: 1, coat: '#f4ece0', legs: '#4a3a30', hat: 'bare', hair: '#8a8a8a', beard: null, arms: st.last ? [1.5 + Math.sin(t * 3) * 0.1, 1.5 + Math.sin(t * 3 + 2) * 0.1] : [1.5 + Math.sin(t * 9) * 0.35, 0.4], hold: st.last ? [(q, x, y) => q.drawImage(label(60), x - 24, y - 18), (q, x, y) => q.drawImage(label(10), x - 8, y - 18)] : [(q, x, y) => { hx = x - 24; hy = y - 18; if (!fly) q.drawImage(label(PRICES[n % N]), hx, hy); }, null] }); eyes(g, 474, 308, 5.4, -1, st.last ? -0.3 : 0.1); { const s = 5.4, x = 474, y = 308; R(g, x - 3.2 * s, y - 14.4 * s, 7.4 * s, 9 * s, '#3a7a5c'); R(g, x - 3.2 * s, y - 14.4 * s, 7.4 * s, s * 0.4, '#6ab08c'); for (const e of [-2.4, 2.8]) R(g, x + e * s, y - 17 * s, 0.8 * s, 2.8 * s, '#3a7a5c'); }
  g.drawImage(keep('sw-counter', () => sheet(360, 90, (q, w, h) => { R(q, 0, 0, w, 10, '#14161c'); R(q, 0, 1, w, 8, '#c08a50'); R(q, 0, 1, w, 2, '#f0c080'); R(q, 8, 10, w, h, '#14161c'); R(q, 10, 10, w, h, '#8a5232'); R(q, 10, 10, w, 4, '#5a3420'); for (let x = 22; x < w; x += 66) { R(q, x, 22, 54, 60, '#6e3e26'); R(q, x, 22, 54, 2, '#4a2818'); R(q, x, 80, 54, 2, '#b07448'); } })), 252, 248);
  g.drawImage(keep('sw-toaster', () => sheet(78, 46, (q) => { rows(q, 39, 45, 1, [[-44, -26, 26], [-40, -33, 33], [-34, -36, 36], [-6, -37, 37], [-4, -34, 34], [-1, -34, 34]], '#14161c'); rows(q, 39, 45, 1, [[-43, -25, 25], [-39, -31, 31], [-34, -34, 34], [-7, -35, 35]], '#dce4ea'); rows(q, 39, 45, 1, [[-42, -24, 24], [-38, -30, 30], [-36, -31, 31]], '#ffffff'); rows(q, 39, 45, 1, [[-18, -35, 35], [-7, -35, 35]], '#a8b4c0'); rows(q, 39, 45, 1, [[-14, -35, 35], [-7, -35, 35]], '#c8503c'); R(q, 70, 18, 7, 6, '#22262e'); R(q, 14, 14, 3, 14, '#ffffff'); for (const x of [10, 60]) R(q, x, 41, 9, 4, '#22262e'); })), 296, 204);
  let x = 318, y = 196; for (let i = 0; i < n; i++) { const a = (i / N) * lean; g.drawImage(label(PRICES[i]), Math.round(x + (hash(i, 3) % 7) - 3), Math.round(y)); x += Math.sin(a) * 9; y -= 9; }
  if (fly) g.drawImage(label(PRICES[n]), Math.round(hx + (x - hx) * fly), Math.round(hy + (y - hy) * fly - Math.sin(fly * Math.PI) * 26));
  captain(g, 262, 340, 5.4, { arms: [pay(st.a) + (pay(st.b) - pay(st.a)) * smooth(span(st.since, 0.2, 0.7)), 0.3], hold: [(q, a, b, s) => notes(q, a, b, s * 0.5, 3), null] }); eyes(g, 262, 340, 5.4, 0.7, -0.8); frame(g, 0.4);
});

// ---------- L'acier : l'aimant ----------
// Un rouleau de tôle vu de face ; une pile de plaques qui plie un peu sous l'aimant.
const coil = (g, x, y, r) => g.drawImage(keep(`sw-coil${r}`, () => sheet(r * 2 + 3, r * 2 + 3, (q) => { orb(q, r + 1, r + 1, r + 1, '#14161c', '#14161c'); orb(q, r + 1, r + 1, r, '#d4dce4', '#7c8894'); for (let k = r - 3; k > r * 0.42; k -= 3) for (let a = 0; a < 90; a++) { const A = a / 90 * 6.283; if ((a + k) % 7) R(q, r + 1 + Math.cos(A) * k, r + 1 + Math.sin(A) * k, 1, 1, Math.sin(A) + Math.cos(A) < 0 ? '#9ca8b4' : '#606c78'); } orb(q, r + 1, r + 1, Math.round(r * 0.36), '#2a2e36', '#14161c'); R(q, r, 1, 4, r * 0.6, '#3a4452'); })), Math.round(x) - r - 1, Math.round(y) - r - 1);
const plates = (g, x, y, n, w = 128, sag = 0) => g.drawImage(keep(`sw-plates${n}|${w}|${sag}`, () => sheet(w + 6, n * 7 + sag, (q) => { for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) { const X = j + (i % 2) * 5, Y = i * 7 + Math.round((j / (w / 2) - 1) ** 2 * sag); R(q, X, Y, 1, 7, '#14161c'); R(q, X, Y, 1, 5, Math.floor(j / 23) % 2 ? '#a4b2c0' : '#98a6b4'); R(q, X, Y, 1, 1, '#e4ecf4'); R(q, X, Y + 4, 1, 1, '#64727f'); if ((j + i * 31) % 97 < 9) R(q, X, Y + 2, 1, 2, '#a8643c'); } })), Math.round(x - w / 2), Math.round(y));
const wagon = (g, x, y) => g.drawImage(keep('sw-wagon', () => sheet(214, 62, (q) => { R(q, 0, 8, 214, 18, '#14161c'); R(q, 1, 9, 212, 14, '#8a3a2c'); R(q, 1, 9, 212, 3, '#c8644c'); for (let i = 0; i < 9; i++) R(q, 10 + i * 24, 12, 3, 11, '#5c241c'); for (const e of [4, 206]) { R(q, e, 0, 5, 12, '#14161c'); R(q, e + 1, 0, 2, 10, '#8a94a0'); } for (const e of [24, 60, 148, 184]) { orb(q, e, 38, 13, '#14161c'); orb(q, e, 38, 11, '#7c8894', '#4a525c'); orb(q, e, 38, 4, '#c4ccd4', '#5a626c'); } for (const e of [18, 142]) { R(q, e, 28, 50, 6, '#2a2e36'); R(q, e, 28, 50, 1, '#6a727c'); } R(q, 0, 51, 214, 4, '#6a727c'); R(q, 0, 51, 214, 1, '#d4dce4'); for (let i = 0; i < 11; i++) R(q, 4 + i * 20, 55, 11, 5, '#5a4030'); })), Math.round(x), Math.round(y));
function magnet(g, t, x, y, on) { // l'électro-aimant au bout de son câble
  for (const e of [-3, 3]) wire(g, x + e, 0, x + e, y - 44, '#22262e'); R(g, x - 9, y - 50, 18, 10, '#14161c'); R(g, x - 8, y - 49, 16, 7, '#f2c23a'); for (const e of [-1, 1]) for (let i = 0; i < 12; i++) R(g, x + e * (4 + i * 3), y - 40 + i * 2.4, 3, 3, i % 2 ? '#5a626c' : '#8a94a0'); for (let i = 0; i < 16; i++) R(g, x + 12 + Math.sin(i * 0.5) * 6, y - 60 + i * 3, 2, 3, '#c8202c');
  g.drawImage(keep('sw-magnet', () => sheet(106, 26, (q) => { rows(q, 53, 0, 1, [[0, -30, 30], [5, -46, 46], [8, -52, 52], [22, -52, 52], [26, -46, 46]], '#14161c'); rows(q, 53, 0, 1, [[1, -29, 29], [5, -44, 44], [8, -50, 50], [21, -50, 50]], '#5a6a7c'); R(q, 26, 2, 54, 2, '#a4b4c4'); R(q, 3, 8, 100, 6, '#f2c23a'); for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) R(q, 5 + i * 10 + j, 8 + j, 5, 1, '#22262e'); R(q, 4, 14, 98, 1, '#8a9aac'); R(q, 12, 22, 82, 2, '#c4703c'); })), Math.round(x) - 53, Math.round(y) - 24);
  if (on) for (let r = 0; r < 3; r++) { const q = (t * 1.4 + r / 3) % 1; g.globalAlpha = 1 - q; for (let a = -9; a <= 9; a++) R(g, x + a * (5.6 - q * 1.2), y + 6 + (1 - q) * 34 - Math.abs(a) * 0.9 * q, 2, 1, '#9ae4ff'); g.globalAlpha = 1; }
}
export const paintBigSteelWar = bigFilm((g, t, o) => {
  const T = [2.6, 4.8, 7], st = duty(t, [10, 60, 0, 45], T, false), up = smooth(span(t, 7.1, 8)), P = [[0, 132, 246], [1.1, 132, 150], [1.9, 330, 150], [2.6, 330, 176], [3.3, 330, 150], [4.1, 132, 150], [4.7, 132, 196], [5.4, 132, 150], [6.2, 330, 150], [7, 436, 132], [30, 436, 132]];
  let i = 0; while (t > P[i + 1][0]) i++; const q = smooth(span(t, P[i][0], P[i + 1][0])), mx = P[i][1] + (P[i + 1][1] - P[i][1]) * q + Math.sin(t * 1.7) * 3, my = P[i][2] + (P[i + 1][2] - P[i][2]) * q + Math.sin(t * 2.3) * 1;
  harbour(g, t, 'day', 170); flock(g, t, 4, 420, 60, -9, -1); quay(g, 232, 'day');
  for (const [x, y, r] of [[336, 254, 25], [388, 254, 25], [362, 212, 25]]) coil(g, x, y, r); wagon(g, 26, 250); plates(g, 132, 244, 2, 176);
  const k = 3.4; { const w = smooth(span(mx, 150, 300)); captain(g, 278, 330, k, { arms: up > 0.5 ? [0.3, 0.3] : [0.3 + 1.5 * (1 - w), 0.3 + 1.5 * w] }); } eyes(g, 278, 330, k, up > 0.3 ? 1 : mx < 278 ? -1 : 1, -1);
  let bx, by; if (up > 0) { [bx, by] = board(g, 528, 334, st, { legs: 30, bare: true }); phoneBox(g, t, 406, 330); officer(g, 446, 332, k, { arms: [2.75 + Math.sin(t * 8) * 0.12, 2.75 + Math.sin(t * 8 + 1) * 0.12] }, [0, -1]); } else customs(g, t, T, st, { x: 446, y: 332, p: 406, b: 528, look: [1, -0.6] });
  const load = 26; plates(g, mx, my + 2, 3, 150, 5); if (up > 0) { const to = [[-34, load + 6, -0.5], [6, load + 4, 0.35], [44, load + 7, -0.22]], at = [[21, 37], [50, 37], [79, 37]]; ['4', '5', '%'].forEach((c, n) => { const X = bx + at[n][0], Y = by + at[n][1], u = smooth(span(t, 7.1 + n * 0.12, 7.9 + n * 0.12)), px = X + (mx + to[n][0] - X) * u, py = Y + (my + to[n][1] + 12 - Y) * u; tilted(g, to[n][2] * u + (u < 1 ? u * 3 : Math.sin(t * 3 + n) * 0.03), px, py, (z) => { R(z, px - 14, py - 20, 28, 40, '#14161c'); z.drawImage(face(c, c === '%' ? '#22384c' : inkOf(45)), Math.round(px) - 13, Math.round(py) - 19); }); }); }
  magnet(g, t, mx, my, up > 0 && up < 1); frame(g, 0.4);
});

// ---------- Le bois : l'arbre ----------
const pine = (s, h, c) => keep(`sw-pine${s}|${h}${c}`, () => sheet(h * 0.62, h, (q, w, H) => { const m = w / 2; R(q, m - h * 0.02, H - h * 0.12, h * 0.045, h * 0.12, '#5a3a28'); const n = Math.max(4, Math.round(h / 22)); for (let i = 0; i < n; i++) { const y0 = i * H * 0.86 / n - (i ? H * 0.05 : 0), y1 = (i + 1) * H * 0.88 / n + 3, W = m * (0.2 + 0.78 * (i + 1) / n); for (let y = Math.round(Math.max(0, y0)); y < y1; y++) { const k = (y - y0) / (y1 - y0), e = W * k + (hash(y, s + i) % 4) - 1, l = Math.round(m - e), r = Math.round(m + e); R(q, l, y, r - l, 1, k > 0.8 ? dark(c, 0.72) : c); R(q, l, y, Math.max(1, (r - l) * 0.28), 1, k > 0.86 ? c : lite(c, 0.2)); R(q, m + e * 0.5, y, e * 0.5, 1, dark(c, k > 0.7 ? 0.6 : 0.8)); } } }));
const giant = () => keep('sw-giant', () => sheet(280, 300, (q) => { // le géant, jusqu'à l'entaille
  rows(q, 140, 0, 1, [[60, -6, 6], [284, -29, 29]], '#14161c'); rows(q, 140, 0, 1, [[60, -5, 5], [284, -27, 27]], '#8a5a38'); rows(q, 140, 0, 1, [[60, -5, -2], [284, -27, -12]], '#b07c50'); rows(q, 140, 0, 1, [[60, 2, 5], [284, 13, 27]], '#5e3a26'); for (let i = 0; i < 46; i++) { const y = 200 + hash(i, 4) % 74, w = 5 + (y - 60) / 11; R(q, 140 - w + hash(i, 5) % Math.round(w * 2), y, 1, 5 + hash(i, 6) % 10, '#4a2c1c'); } q.drawImage(pine(5, 216, '#2f7a4c'), 140 - 67, 46);
}));
// L'entaille des castors, en sablier : n, la demi-largeur du bois qui reste. d : -1 le cône du haut, 1 celui de la souche.
const cutCone = (g, x, y, n, d) => { const H = d < 0 ? 30 : 17, W = d < 0 ? 27 : 31, half = (i) => n + (W - n) * (i / H) ** 0.8; for (let i = 0; i < H; i++) { const w = Math.round(half(i)), Y = y + (d < 0 ? -1 - i : i); R(g, x - w - 1, Y, w * 2 + 3, 1, '#14161c'); R(g, x - w, Y, w * 2 + 1, 1, i % 4 === 1 ? '#d8a868' : '#f0cc94'); R(g, x + w * 0.4, Y, w * 0.6 + 1, 1, i % 4 === 1 ? '#b88848' : '#d0a468'); } };
// Un castor. pose : 'gnaw' de profil, les dents dans le bois ; 'run' debout, il court, les pattes en avant (step : la foulée, 0 à 3) ; 'stop' de face, les bras ballants ; 'mad' de face, les bras croisés.
// red : de 0 à 2, la colère ; slap : la queue levée (0 à 1) ; look : où il regarde ; d : tourné vers la droite (1) ou la gauche (-1).
const FLAT = { sh: 0, li: 0 };
function beaver(g, x, y, s, { d = 1, pose = 'gnaw', red = 0, slap = 0, look = 0, chew = 0, step = 0 } = {}) {
  const F = ['#8a5a34', '#9c5230', '#b8482c'][red], D = dark(F, 0.7), C = '#dcb482', run = pose === 'run', side = pose === 'gnaw' || run; g.save(); if (d < 0) { g.translate(2 * Math.round(x), 0); g.scale(-1, 1); }
  put(g, 'bv-tail', x - 3.6 * s, y - (run ? 4.4 : 1.6) * s, s, [-12, -2.6, 1, 2.6], (P, B, u) => { B([[-1.6, -9, -4], [-1, -10.6, -1], [0, -11.2, 0.6], [1, -10.6, -1], [1.6, -9, -4]], '#5a4844', FLAT); for (let i = 0; i < 6; i++) P(-10 + i * 1.6, -1.1 + (i % 2) * 1.1, 0.6, 0.6, '#3a2c2c'); P(-9, -1.6, 5, 1 / u, '#8a7470'); }, slap * 0.8);
  if (run) put(g, `bv-legs${red}${step}`, x, y, s, [-8, -7, 9, 0.4], (P, B) => { const k = [4.4, 1, -4.4, -1][step]; for (const [a, h, c, f] of [[-k, step === 3 ? 1.6 : 0, '#3a2622', dark(D, 0.8)], [k, step === 1 ? 1.6 : 0, '#5a403a', D]]) { B([[-6, -1.6, 2.4], [-3.6 - h, -1.6 + a * 0.6, 1.8 + a * 0.6], [-1 - h, -1 + a, 1.4 + a]], f, FLAT); P(-1.4 + a, -1.4 - h, 4.8, 1.4, c); } });
  if (side) put(g, `bv-${pose}${red}${chew}${step % 2}`, x, y, s, run ? [-8, -23, 14, 0.4] : [-6, -20, 11, 0.4], (P, B, u) => {
    if (run) { const p = P, b = B; P = (v, w, ...q) => p(v, w - 2.6, ...q); B = (v, ...q) => b(v.map(([w, l, r]) => [w - 2.6, l, r]), ...q); }
    B([[-14, -2.4, 3.4], [-11, -4, 4], [-6, -5.2, 4.4], [-2, -5.2, 4.2], [-0.6, -4, 3.4]], F); B([[-11, 1.6, 4], [-6, 1, 4.4], [-2, 1.2, 4]], C, { sh: 0.1, li: 0.1 }); if (!run) { P(-3.4, -1, 7.4, 1.2, '#4a3430'); P(2.6, -0.8, 2.4, 1, '#4a3430'); } const c = chew * 0.7;
    B([[-19 + c, 0.4, 4.4], [-17.8 + c, -1.4, 6], [-15 + c, -2, 8], [-13 + c, -1.6, 8.4], [-11.6 + c, 0, 7]], F); B([[-19.6 + c, -1, 1], [-18.6 + c, -1.6, 1.6], [-17.2 + c, -1.2, 1.2]], D, FLAT); B([[-14.8 + c, 5, 8.2], [-12.4 + c, 4.6, 8.4], [-11.6 + c, 5, 7]], C, { sh: 0, li: 0.1 }); P(7.4, -15.8 + c, 1.7, 1.4, '#22181a');
    P(3.2, -17 + c, 1.6, 1.8, '#ffffff'); P(4, -16.8 + c, 0.8, 1.4, '#14161c'); P(2.8, -18 + c, 2.4, 0.6, red ? '#3a1c14' : D); if (red) P(4.6, -17.6 + c, 0.8, 0.7, '#3a1c14'); P(7.6, -12.4 + c, 1.5, 2, '#ff9a2e'); P(7.6, -12.4 + c, 0.5, 2, '#ffd08a'); if (run) { const w = step % 2; B([[-11 + w, 3, 11], [-9.2 + w, 3, 11.4]], D, FLAT); P(10.8, -11.4 + w, 2.2, 1, '#4a3430'); P(10.8, -9.8 + w, 2.2, 1, '#4a3430'); P(4.6, -12.2 + c, 2.8, 1.4, '#3a1c14'); } else { B([[-9.6, 2, 8.4], [-7.8, 2, 8.8]], D, FLAT); P(8, -9.8, 1.4, 1.8, '#4a3430'); }
  }, run ? 0.3 : 0); else {
    put(g, `bv-${pose}${red}`, x, y, s, [-7.4, -20.4, 7.4, 0.4], (P, B, u) => {
      B([[-12, -4, 4], [-9, -5.2, 5.2], [-4, -5.8, 5.8], [-1, -5, 5]], F); B([[-10.6, -2.6, 2.6], [-6, -3.6, 3.6], [-1.6, -3, 3]], C, { sh: 0.12, li: 0.12 }); for (const e of [-5, 1]) P(e, -1.2, 4, 1.4, '#4a3430');
      for (const e of [-1, 1]) B([[-20, e * 3.8 - 1, e * 3.8 + 1], [-19, e * 3.8 - 1.6, e * 3.8 + 1.6], [-17.6, e * 3.8 - 1.2, e * 3.8 + 1.2]], D, FLAT); B([[-19.4, -3, 3], [-18, -4.6, 4.6], [-14.4, -5.2, 5.2], [-12.2, -4.6, 4.6], [-11.2, -3, 3]], F); B([[-15, -2, 2], [-13.8, -3, 3], [-12.4, -2.8, 2.8], [-11.6, -1.8, 1.8]], C, { sh: 0.1, li: 0.1 }); P(-1, -15.6, 2, 1.4, '#22181a'); P(-0.8, -15.6, 0.8, 0.5, '#7a6a6c');
      if (red) { for (const e of [-1, 1]) P(e < 0 ? -4.8 : 3.4, -14.2, 1.4, 1, '#ff6a4a'); } if (pose === 'mad') { P(-2.4, -13, 4.8, 1.9, '#3a1c14'); P(-2, -12.6, 4, 1, '#f8f0dc'); } P(-1.2, -12.5, 1.1, 2, '#ff9a2e'); P(0.1, -12.5, 1.1, 2, '#ff9a2e'); P(-1.2, -12.5, 0.4, 2, '#ffd08a');
      if (pose === 'mad') { const I = '#2c1610', A = dark(F, 0.84); B([[-10.4, -5.6, 5.6], [-5, -6, 6]], I, FLAT); B([[-9.9, -5.2, 4.6], [-8, -5, 5.2]], A, { sh: 0.1, li: 0.1 }); B([[-7.4, -5.2, 4.8], [-5.5, -5.4, 5.4]], A, { sh: 0.1, li: 0.1 }); P(-5.2, -9.9, 2, 1.9, '#4a3430'); P(3, -7.4, 2, 1.9, '#4a3430'); } else for (const e of [-1, 1]) { B([[-10.8, e * 5 - 1, e * 5 + 1], [-5.4, e * 5.6 - 0.9, e * 5.6 + 0.9]], D, FLAT); P(e * 5.6 - 0.9, -5.6, 1.8, 1.2, '#4a3430'); }
    });
    const lx = look * (d < 0 ? -1 : 1) * 0.5; for (const e of [-1, 1]) { const ex = x + (e * 2.3 - 0.9) * s; R(g, ex, y - 17.8 * s, 1.9 * s, 2 * s, '#ffffff'); R(g, ex + (0.5 + lx) * s, y - 17.3 * s, 0.9 * s, 1.3 * s, '#14161c'); for (let i = 0; i < 4; i++) { const k = e < 0 ? i : 3 - i; R(g, ex + (i * 0.6 - 0.2) * s, y - (red ? 18.9 - k * 0.5 : 19.2) * s, 0.7 * s, (red ? 0.9 : 0.5) * s, '#3a1c14'); } }
  }
  g.restore();
}
const wood = () => keep('sw-wood', () => sheet(GW, GH, (q) => { // la clairière : trois rangs de sapins, les souches, les rondins
  q.drawImage(grad(['#5aa8dc', '#a4d8ec', '#f0f4dc'], GW, 220), 0, 0); q.drawImage(bank(88, 380, 52, DAYCLOUD), 180, 18); R(q, 0, 208, GW, 20, '#3f7a62'); for (const [n, y, h, c, st] of [[30, 214, 92, '#8cb8b0', 22], [20, 236, 136, '#5c9a80', 33]]) for (let i = 0; i < n; i++) { const H = h + hash(i, n) % 34, T = pine(i % 3, H, c); q.drawImage(T, i * st - 20 + hash(i, n + 1) % 12, y - H); }
  q.drawImage(grad(['#8aa85a', '#6a8a48', '#4a6838'], GW, 120), 0, 224); R(q, 0, 224, GW, 2, '#b4cc78'); for (let i = 0; i < 170; i++) { const x = hash(i, 21) % GW, y = 232 + hash(i, 22) % 100; R(q, x, y, 1, 3, i % 3 ? '#4a6838' : '#b4cc78'); R(q, x + 2, y + 1, 1, 2, i % 3 ? '#4a6838' : '#b4cc78'); } for (const [x, y, w] of [[60, 262, 24], [176, 246, 16], [404, 250, 18]]) { R(q, x - w / 2 - 1, y - 12, w + 2, 14, '#14161c'); R(q, x - w / 2, y - 11, w, 12, '#7a4e32'); oval(q, x, y - 12, w / 2, 3, '#f0cc94'); oval(q, x, y - 12, w / 4, 1, '#c89458'); }
}));
// La course autour de la clairière : un grand ovale qui sort de l'image de chaque côté, devant vers la droite, derrière vers la gauche.
// lag : le retard, en radians. Rend [x, y, taille, sens] ; sens 1 : devant tout le monde, -1 : derrière.
const RUN = 7.7, laps = (t, lag) => { const u = Math.max(0, t - RUN), a = 1.474 + lag - 1.1 * (u - 0.2 * (1 - Math.exp(-u * 5))), y = Math.sin(a); return [300 + Math.cos(a) * 325, 305 + y * 25 + 4 * Math.exp(-u * 6), 0.9 + y * 0.1, y > 0 ? 1 : -1]; };
const dust = (g, t, x, y, d) => { for (let i = 0; i < 6; i++) { const q = (t * 2.6 + i / 6) % 1, r = 2 + q * 5; g.globalAlpha = 0.8 * (1 - q); oval(g, x - d * (10 + q * 34), y - 2 - q * 7 - (hash(i, 51) % 5), r, r * 0.7, '#e8dcb0'); } g.globalAlpha = 1; };
// Le capitaine détale : les bras en l'air, les jambes en ciseaux, penché vers l'avant.
function flee(g, t, x, y, s, d) {
  const w = t * 17, hop = Math.abs(Math.sin(w)) * 7; dust(g, t, x, y, d); tilted(g, d * 0.17, x, y, (q) => { captain(q, x, y - hop, s, { arms: [2.5 + Math.sin(w) * 0.35, 2.5 - Math.sin(w) * 0.35], kick: [Math.sin(w) * 1.05 || 0.01, Math.sin(w) * 1.05 || 0.01], sing: 0.9 }); eyes(q, x, y - hop, s, -d, 0); }); sweat(g, t, x, y - hop, s);
}
// Coupez, ne coupez pas, coupez : les castors s'arrêtent, reprennent, se fâchent, et courent après le capitaine (idées du propriétaire,
// 2026-12-31). L'arbre, lui, tient toujours à un fil.
export const paintBigWoodWar = bigFilm((g, t, o) => {
  const T = [2, 3.3, 4.5, 5.6, 6.6], st = duty(t, [10, 60, 0, 60, 10, 45], T), BX = 150, BY = 296, k = 4, work = (u) => (u < 0.5 ? 0 : u < T[0] ? u - 0.5 : u < T[1] ? T[0] - 0.5 : u < T[2] ? T[0] - 0.5 + u - T[1] : u < T[3] ? T[0] - 0.5 + T[2] - T[1] : Math.min(u, T[4]) - T[3] + T[0] - 0.5 + T[2] - T[1]);
  const chase = t > RUN, cut = work(t) / work(99), n = Math.round(25 - 21 * cut), a = Math.sin(t * 1.7) * 0.055 * cut ** 2 + Math.sin(t * 31) * (chase ? 0.007 : 0.003) * cut, gnaw = !st.last && st.n <= 10 && t > 0.4 && (st.i === 0 || st.since > 0.3), red = st.last ? 2 : st.i >= 3 ? (st.i >= 4 ? 2 : 1) : st.i === 2 ? 1 : 0;
  // les coureurs : d'abord ceux qui passent derrière l'arbre et le panneau, à la fin ceux qui passent devant
  const cap = laps(t, 0), runners = [], pass = (d) => { for (const r of runners) if (r.d === d) r.draw(); };
  if (chase) {
    runners.push({ d: cap[3], y: cap[1], draw: () => flee(g, t, cap[0], cap[1], 4.4 * cap[2], cap[3]) });
    for (const e of [-1, 1]) { const u = t - RUN, m = smooth(span(u, 0, 0.45)), lag = e > 0 ? 0.35 - 0.06 * span(u, 0, 5) : 0.75 - 0.2 * span(u, 0, 5), [x, y, z, d] = laps(t, lag), Y = BY + 36 + (y - BY - 36) * m, hop = Math.abs(Math.sin(t * 15 + e)) * 6; runners.push({ d, y: Y, draw: () => { dust(g, t + e, x, Y, d); beaver(g, x, Y - hop, k * z, { d, pose: 'run', red: 2, slap: Math.max(0, Math.sin(t * 15 + e)), chew: Math.floor(t * 9 + e) & 1, step: Math.floor(t * 13 + (e > 0 ? 2 : 0)) % 4 }); steam(g, t + e, x - d * 4, Y - hop - 19 * k * z, { n: 6, life: 0.6, r0: 2, r1: 7, rise: 20, drift: -d * 46, c: '#ffffff' }); } }); }
    runners.sort((p, q) => p.y - q.y);
  }
  g.drawImage(wood(), 0, 0); pass(-1); oval(g, BX + 20, BY + 28, 70, 7, 'rgba(30,50,30,0.35)');
  tilted(g, a, BX, BY, (q) => { q.drawImage(giant(), BX - 140, BY - 312); cutCone(q, BX, BY, n, -1); perched(q, BX + 1, BY - 266, 1.4, { d: a > 0 ? 1 : -1, wide: cut > 0.5 ? 1 : 0, flap: cut > 0.9 ? 0.4 + Math.sin(t * 14) * 0.4 : 0 }); });
  cutCone(g, BX, BY, n, 1); rows(g, BX, BY, 1, [[17, -32, 32], [34, -38, 38]], '#14161c'); rows(g, BX, BY, 1, [[17, -31, 31], [33, -36, 36]], '#8a5a38'); rows(g, BX, BY, 1, [[17, -31, -16], [33, -36, -19]], '#b07c50'); rows(g, BX, BY, 1, [[17, 16, 31], [33, 19, 36]], '#5e3a26');
  // les copeaux : en tas, et en l'air tant qu'ils rongent
  for (let i = 0; i < 90 * cut; i++) { const e = i % 2 ? 1 : -1, d = 34 + hash(i, 31) % 40; R(g, BX + e * d, BY + 35 - (hash(i, 32) % 9) * (1 - (d - 34) / 44), 3, 2, i % 3 ? '#f0cc94' : '#c89458'); }
  if (!chase) for (const e of [-1, 1]) {
    if (gnaw) for (let i = 0; i < 9; i++) { const q = (t * 2.2 + i / 9) % 1, v = 14 + hash(i, 41) % 26; R(g, BX + e * (n + 4 + v * q), BY - 6 - Math.sin(q * 2.4) * (12 + hash(i, 42) % 16) + q * q * 30, 3, 2, i % 3 ? '#f8dca4' : '#d8a868'); }
    const X = BX + e * (gnaw ? n + 32 : 62), Y = BY + 36 + (e > 0 ? 1 : 0), mood = red ? 'mad' : 'stop', beat = Math.max(0, Math.sin(t * (st.last ? 9 : 7) + e)); if (gnaw) beaver(g, X, Y, k, { d: -e, pose: 'gnaw', red, chew: Math.floor(t * (red ? 16 : 10) + (e > 0 ? 0.5 : 0)) % 2 }); else { const s = red ? beat : 0; beaver(g, X, Y, k, { d: -e, pose: mood, red, slap: s, look: 1 }); if (red && beat < 0.12) for (let i = 0; i < 4; i++) R(g, X + e * (28 + i * 8), Y - 2 - (i % 2) * 4, 5, 2, '#f4ecc8'); if (red === 2) for (const f of [-1, 1]) steam(g, t + f, X + f * 4.6 * k, Y - 19 * k, { n: 9, life: 0.8, r0: 2, r1: 8, rise: 34, drift: f * 20, c: '#ffffff' }); }
  }
  const go = [1.5 + Math.sin(t * 8) * 0.15, 0.3], no = [2.5 + Math.sin(t * 9) * 0.15, 2.5 + Math.sin(t * 9 + 1) * 0.15], fright = span(t, RUN - 0.45, RUN - 0.05), jump = fright > 0 ? Math.sin(fright * Math.PI) * 16 : 0; if (!chase) { captain(g, 334, 334 - jump, 4.4, { arms: fright > 0 ? [2.6, 2.6] : st.last ? [1.15, 1.15] : st.n <= 10 ? go : no, sing: fright > 0 ? 0.9 : 0 }); eyes(g, 334, 334 - jump, 4.4, -1, 0); }
  customs(g, t, T, st, { x: 468, y: 328, s: 3.3, p: 430, b: 538, look: [chase ? Math.max(-1, Math.min(1, (cap[0] - 468) / 90)) : -1, 0] }); pass(1); frame(g, 0.4);
});

// ---------- L'hiver incertain : le temps hésite ----------
// L'ours blanc de l'hiver (bigclime.js) a trouvé le bouton : à chaque coup de patte, l'autre temps part du bouton et gagne tout le port, et le
// capitaine gèle, transpire, gèle (idée du propriétaire, 2026-12-31). Le même port est peint deux fois, sous la neige et au soleil.
const TANKER = { type: 'methanier', art: 'methanier', name: '', wear: 0.1, dmg: 0, laden: true, color: '#c86a2c', logo: null, seed: 'gaz' };
const tree = (q, x, y, cold) => { const B = '#4a3428'; for (const [a, b, c, d, w] of [[0, 0, 0, -44, 7], [0, -28, -20, -58, 4], [0, -34, 20, -62, 4], [0, -44, -8, -76, 4], [0, -44, 10, -78, 3], [-12, -46, -28, -56, 3], [12, -50, 28, -56, 3], [-14, -50, -16, -70, 2], [12, -52, 18, -74, 2]]) { beam(q, x + a, y + b, x + c, y + d, w, B); if (cold) wire(q, x + a - 1, y + b - w / 2 - 1, x + c, y + d - w / 2 - 1, '#ffffff'); } if (!cold) for (const [a, b, r, c] of [[-20, -56, 17, '#4a9a44'], [20, -58, 17, '#3f8a3c'], [0, -76, 20, '#5cb04c'], [-8, -56, 16, '#5cb04c'], [12, -70, 14, '#6cc05a']]) { for (let i = 0; i < 70; i++) { const A = hash(i, r + a + 60) / 40, d = Math.sqrt(hash(i, r + 9) % 100 / 100) * r, X = x + a + Math.cos(A) * d, Y = y + b + Math.sin(A) * d; R(q, X - 2, Y - 2, 5, 5, i % 4 === 0 ? lite(c, 0.3) : i % 3 ? c : dark(c, 0.76)); } } };
const town = (cold) => keep(`sw-town${cold ? 1 : 0}`, () => sheet(GW, GH, (q) => {
  q.drawImage(grad(cold ? ['#7c8ca0', '#a4b0be', '#ccd4dc'] : ['#3c94dc', '#8cccf0', '#f4f0d0'], GW, 168), 0, 0); if (cold) { q.drawImage(bank(91, 420, 80, ['#c8d0d8', '#a4aeba', '#8490a0', '#6c788a']), -30, 6); q.drawImage(bank(92, 380, 70, ['#c8d0d8', '#a4aeba', '#8490a0', '#6c788a']), 270, 0); } else { orb(q, 486, 50, 22, '#fff8d0', '#ffe07a'); q.drawImage(bank(93, 200, 34, DAYCLOUD), 60, 40); q.drawImage(bank(94, 150, 26, DAYCLOUD), 330, 22); }
  for (let x = 0; x < GW; x++) { const h = 30 + Math.sin(x * 0.012 + 1) * 16 + Math.sin(x * 0.031) * 7; R(q, x, 168 - h, 1, h, cold ? '#dce4ec' : '#7ab088'); if (cold && hash(x, 7) % 5 === 0) R(q, x, 172 - h + hash(x, 8) % 24, 1, 5, '#a4b0be'); } R(q, 0, 168, GW, 70, cold ? '#5a7088' : '#3f9ac0');
  // les sphères de gaz du terminal
  for (const x of [206, 252, 298, 344, 390]) { for (const e of [-14, 0, 13]) R(q, x + e, 158, 2, 16, cold ? '#6a7684' : '#8a94a0'); orb(q, x, 148, 19, '#14161c', '#14161c'); orb(q, x, 148, 18, '#f4f6f8', cold ? '#98a4b4' : '#b4c0cc'); if (cold) rows(q, x, 148, 1, [[-18, -5, 5], [-13, -13, 13], [-10, -14, 12]], '#ffffff'); R(q, x - 18, 148, 37, 1, cold ? '#7c8898' : '#98a4b0'); }
  R(q, 180, 172, 236, 4, cold ? '#f4f8fc' : '#b4a88c');
}));
const street = (cold) => keep(`sw-street${cold ? 1 : 0}`, () => sheet(GW, GH, (q) => {
  [[-14, 66, 96, '#c86a50', 0], [54, 56, 78, '#e8c890', 1], [112, 58, 104, '#6a98a8', 0], [432, 58, 92, '#d8a058', 0], [492, 56, 74, '#b86a78', 1], [550, 64, 100, '#8aa878', 0]].forEach(([x, w, h, c, k], i) => { house(q, x, 240, w, h, i * 3 + k, c, { lit: cold ? 0.8 : 0, roof: cold ? '#f4f8fc' : '#8a3a2c', kind: k }); if (!k) { R(q, x + w * 0.72, 240 - h - w * 0.4 - 6, 8, 22, '#7a4a3c'); R(q, x + w * 0.72 - 1, 240 - h - w * 0.4 - 8, 10, 4, cold ? '#ffffff' : '#5a3228'); } if (cold) for (let j = 0; j < w - 4; j += 5) R(q, x + j, 240 - h, 2, 3 + hash(j, i) % 5, '#e4f0fc'); });
  q.drawImage(grad(cold ? ['#ffffff', '#e4ecf6', '#b8c8dc'] : ['#d8ccb0', '#b8a88c', '#8c7e6c'], GW, GH - 238), 0, 238); R(q, 0, 238, GW, 3, cold ? '#ffffff' : '#f0e4c8'); if (cold) for (let i = 0; i < 26; i++) { const x = hash(i, 71) % GW, y = 252 + hash(i, 72) % 76; R(q, x, y, 16, 1, '#c8d6e8'); R(q, x + 4, y + 1, 10, 1, '#ffffff'); } else for (let r = 0, y = 250; y < GH; r++, y += 10 + r * 3) { R(q, 0, y, GW, 1, '#9a8a74'); for (let x = (r % 2) * 24; x < GW; x += 48) R(q, x, y, 1, 10 + r * 3, '#9a8a74'); }
  tree(q, 128, 250, cold); tree(q, 306, 250, cold);
}));
// L'ours blanc assis, tourné vers le capitaine : l'écharpe rouge quand il gèle, les lunettes noires au soleil.
const whiteBear = (g, x, y, s, cold) => put(g, `sw-bear${cold ? 1 : 0}`, x, y, s, [-9.4, -25.6, 9.4, 0.4], (P, B) => {
  const W = '#f6f3e6', S = { lo: '#c4d0d8', hi: '#ffffff' }, round = (a, b, r, c, o) => { const p = []; for (let i = 0; i <= 10; i++) { const v = -1 + i / 5, w = r * Math.sqrt(Math.max(0, 1 - v * v)); p.push([b + v * r, a - w, a + w]); } B(p, c, o); };
  B([[-16, -4.4, 4.6], [-12, -6, 6.4], [-6, -7.6, 8], [-2, -8, 8.4], [0, -7, 7.6]], W, S); B([[-13, 4, 6.4], [-8, 5.4, 8.4], [-4.6, 5, 8]], '#dfe5e6', { lo: '#b0bec8', hi: W }); for (const e of [-5, 5]) { round(e, -2, 2.6, W, S); round(e, -1.8, 1.2, '#6a7480', FLAT); for (const f of [-1.6, 0, 1.6]) P(e + f - 0.4, -4, 0.8, 0.8, '#6a7480'); }
  for (const e of [-4.8, 3.2]) { round(e, -23.4, 1.8, W, S); round(e, -23.2, 0.9, '#8a96a2', FLAT); } B([[-24, -3, 1.6], [-22.6, -5.2, 3.8], [-19, -6, 4.8], [-16.4, -5, 4.2], [-15, -3, 2.6]], W, S); B([[-19.6, -5.4, -0.2], [-18.4, -6.6, 0.8], [-16.8, -6.4, 0.6], [-15.8, -4.6, -0.8]], '#ffffff', { lo: '#d4dce0', sh: 0.16 }); P(-5.2, -19.9, 2.8, 1.7, '#14161c'); P(-4.8, -19.7, 1, 0.5, '#6a7480'); P(-4, -18.2, 0.5, 1, '#3a4450'); P(-5.4, -17.3, 3.4, 0.5, '#3a4450'); P(-2.2, -17.8, 0.5, 0.6, '#3a4450');
  if (cold) { for (const e of [-4.6, 0]) { P(e, -21.8, 1.3, 1.5, '#14161c'); P(e, -21.8, 0.5, 0.5, '#ffffff'); } P(-5, -23, 1.9, 0.5, '#8a96a2'); P(-0.2, -23, 1.9, 0.5, '#8a96a2'); B([[-15.6, -4.8, 4.8], [-13.2, -5.6, 5.6]], '#d8382c', { lo: '#96201c', hi: '#ff7a68' }); B([[-13.6, 0.6, 3.2], [-7.4, 1.2, 4]], '#c02c24', { lo: '#8a1a18', hi: '#e8584a' }); for (let i = 0; i < 3; i++) P(1.4 + i, -7.4, 0.5, 0.9, '#8a1a18'); } else { P(-6.4, -22.2, 11, 0.7, '#14161c'); for (const e of [-5.8, -0.8]) { P(e, -22.2, 3.8, 2.4, '#14161c'); P(e + 0.4, -21.8, 1.2, 0.6, '#7a94ac'); } }
});
// Le socle du bouton : le flocon ou le soleil s'allume.
const pedestal = (cold) => keep(`sw-post${cold ? 1 : 0}`, () => sheet(56, 58, (q) => {
  R(q, 0, 0, 56, 10, '#14161c'); R(q, 1, 1, 54, 8, '#8a94a0'); R(q, 1, 1, 54, 2, '#dce4ec'); R(q, 5, 10, 46, 46, '#14161c'); R(q, 7, 10, 42, 44, '#f2c23a'); for (let y = 0; y < 44; y++) for (let x = 0; x < 42; x++) if ((x + y) % 16 < 8 && (y < 7 || y > 36)) R(q, 7 + x, 10 + y, 1, 1, '#22262e'); R(q, 9, 18, 38, 28, '#14161c'); R(q, 11, 20, 16, 24, cold ? '#2a6ab8' : '#1c2a3a'); R(q, 29, 20, 16, 24, cold ? '#3a2a1c' : '#e87a1c');
  const F = cold ? '#ffffff' : '#4a5a6c', S = cold ? '#6a5438' : '#fff4a8'; for (const [a, b] of [[0, 6], [5, 3], [5, -3]]) for (let i = -6; i <= 6; i++) R(q, 18 + a * i / 6, 32 + b * i / 6, 2, 2, F); orb(q, 37, 32, 4, S, S); for (let i = 0; i < 8; i++) R(q, 36 + Math.cos(i * 0.785) * 7, 31 + Math.sin(i * 0.785) * 7, 2, 2, S);
}));
const ICE = ['#e8f6ff', '#b4dcf4', '#7cb4dc'];
// Le capitaine gèle : il tremble, les bras serrés, la neige monte sur la casquette et les épaules, les glaçons poussent.
function freezing(g, t, x, y, s, since) {
  const k = smooth(span(since, 0, 1.1)), P = (a, b, w, h, c) => R(g, x + a * s, y + b * s, w * s, h * s, c), sh = Math.round(Math.sin(t * 44) * 1.4); g.save(); g.translate(sh, 0);
  captain(g, x, y, s, { arms: [null, null], skin: '#a4c4e4' }); arm(g, x - 3.4 * s, y - 15 * s, x + 2.6 * s, y - 11.6 * s, 2.8 * s, COAT, '#a4c4e4'); arm(g, x + 4.4 * s, y - 15 * s, x - 1.8 * s, y - 10 * s, 2.8 * s, '#33466e', '#a4c4e4'); eyes(g, x, y, s, 1, -0.2);
  const h = 5.4 * s * k; for (let j = 0; j < h; j++) { const w = 4.2 - 2.4 * (j / (5.4 * s)) ** 2; R(g, x + (0.5 - w) * s, y - 25.6 * s - j, w * 2 * s, 1, j < 3 ? '#c8d8ea' : '#ffffff'); } for (const e of [-4.8, 2.4]) { P(e, -17.6 - k * 0.9, 3.4, 0.6 + k * 0.9, '#ffffff'); P(e, -17, 3.4, 0.4, '#c8d8ea'); }
  for (let i = 0; i < 7; i++) { const l = (0.8 + hash(i, 5) % 16 / 10) * k * s; R(g, x + (-2.8 + i * 1) * s, y - 22.4 * s, 0.5 * s, l, ICE[i % 2]); } for (let i = 0; i < 8; i++) { const l = (1 + hash(i, 6) % 24 / 10) * k * s; R(g, x + (-4 + i * 1.1) * s, y - 7.4 * s, 0.6 * s, l, ICE[i % 3]); } for (let i = 0; i < 4; i++) R(g, x + (-0.8 + i * 0.8) * s, y - 16.4 * s, 0.4 * s, (0.6 + (i % 2) * 0.8) * k * s, ICE[0]);
  g.restore(); for (let i = 0; i < 4; i++) { const q = (t * 0.9 + i / 4) % 1; R(g, x + (3.6 + q * 5) * s, y - (19 + q * 2) * s, 3 + q * 4, 2 + q * 3, '#dce8f2'); } for (const e of [-1, 1]) for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) R(g, x + 0.5 * s + e * (6.6 + i * 1.6) * s + ((j % 2) * 2 - 1) * 2, y - (15 - j * 1.6) * s, 2, 1.6 * s, i ? '#c4dcf0' : '#ffffff');
}
// Et il transpire : tout rouge, la casquette en éventail, une flaque à ses pieds.
function melting(g, t, x, y, s, since) {
  const k = smooth(span(since, 0, 1.1)), f = Math.sin(t * 13) * 0.35; oval(g, x + 2, y + 1, 26 + k * 16, 4 + k * 2, '#5a9ac0', '#4a86ac'); oval(g, x - 6, y, 10 + k * 6, 1, '#c4ecfa'); captain(g, x, y, s, { hat: 'bare', skin: '#f08468', sing: 0.5, arms: [0.35, 2.1 + f * 0.4], hold: [null, (q, a, b) => looseCap(q, a, b + 2, s * 0.9, { a: f - 0.5 })] }); eyes(g, x, y, s, 1, 0.1);
  sweat(g, t, x, y, s, 9); for (let i = 0; i < 5; i++) { const q = (t * 0.8 + i / 5) % 1; R(g, x + (-3.6 + i * 1.9) * s, y - (16 - q * 15) * s, 3, 5, '#a8dcf4'); R(g, x + (-3.6 + i * 1.9) * s, y - (16 - q * 15) * s, 1, 2, '#ffffff'); } for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) R(g, x + (-2 + i * 2.6) * s + Math.sin(j * 1.1 + t * 5 + i) * 2, y - (27 + j * 0.9) * s, 2, 4, 'rgba(255,240,200,0.75)');
}
function shore(g, t, cold, since, hit, press) { // since : depuis quand il fait ce temps ; hit : la patte levée ; press : le bouton enfoncé
  g.drawImage(town(cold), 0, 0); if (!cold) shine(g, 486, 50, 150, 110, '#fff0a0', 0.4); for (let i = 0; i < 50; i++) R(g, (hash(i, 14) % GW + t * 6) % GW, 178 + hash(i, 15) % 56, 4 + i % 7, 1, cold ? '#8ca0b4' : '#c4ecf4');
  const v = vessel({ ship: TANKER }, 0, 290, { ship: TANKER, name: false, fit: false }); sail(g, v, 446, 218 + Math.sin(t * 1.3) * 1); g.drawImage(street(cold), 0, 0);
  if (cold) for (const [x, y] of [[32, 96], [158, 90], [478, 104], [600, 96]]) steam(g, t, x, y, { n: 8, r0: 2, r1: 8, rise: 24, drift: 7, c: '#e4e8ee' });
  // le bonhomme de neige, ou ce qu'il en reste
  if (cold) { oval(g, 72, 322, 28, 4, '#a8b8cc'); for (const [y, r] of [[302, 21], [272, 15], [249, 11]]) { orb(g, 72, y, r + 1, '#5a6a80', '#5a6a80'); orb(g, 72, y, r, '#ffffff', '#c4d4e6'); } R(g, 60, 237, 25, 3, '#14161c'); R(g, 64, 222, 17, 16, '#14161c'); R(g, 64, 233, 17, 3, '#c8303a'); for (const e of [66, 75]) R(g, e, 245, 3, 3, '#14161c'); for (let i = 0; i < 10; i++) R(g, 72 + i, 249 + i * 0.3, 1, 4 - i * 0.35, '#ff8c1a'); for (const y of [266, 273, 296]) R(g, 71, y, 3, 3, '#14161c'); R(g, 60, 257, 25, 5, '#3a9a5a'); R(g, 78, 260, 6, 16, '#3a9a5a'); wire(g, 58, 270, 38, 256, '#4a3428'); wire(g, 87, 270, 106, 258, '#4a3428'); wire(g, 44, 260, 40, 250, '#4a3428'); } else { oval(g, 72, 320, 34, 7, '#5a9ac0', '#4a86ac'); oval(g, 66, 318, 16, 2, '#b4e0f0'); R(g, 82, 306, 25, 3, '#14161c'); R(g, 86, 292, 17, 15, '#14161c'); R(g, 86, 302, 17, 3, '#c8303a'); for (let i = 0; i < 12; i++) R(g, 50 + i, 318 - i * 0.2, 1, 4 - i * 0.3, '#ff8c1a'); wire(g, 40, 324, 60, 330, '#4a3428'); }
  (cold ? freezing : melting)(g, t, 206, 332, 5, since);
  whiteBear(g, 470, 332, 6, cold); g.drawImage(pedestal(cold), 356, 276); const d = press ? 6 : 0; for (const [e, c] of [[0, '#14161c'], [2, '#e0322c']]) rows(g, 384, 278 + d, 1, [[-15 + e / 2, -11 + e, 11 - e], [-10, -19 + e, 19 - e], [0, -21 + e, 21 - e]], c); rows(g, 384, 278 + d, 1, [[-13, -8, 2], [-10, -14, -4]], '#ff9a8a');
  // sa patte : levée, puis sur le bouton
  { const px = 388, py = 262 + d - hit * 46; for (const [w, c] of [[24, '#14161c'], [20, '#f6f3e6']]) { beam(g, w > 20 ? 444 : 454, 258, 418, (258 + py) / 2 + 8, w, c); beam(g, 418, (258 + py) / 2 + 8, px, py, w, c); orb(g, px - 2, py, w / 2 + 2, c, c === '#14161c' ? c : '#ccd6dc'); } for (let i = 0; i < 3; i++) R(g, px - 12 + i * 5, py + 6, 2, 5, '#3a4450'); }
  if (cold) for (let i = 0; i < 230; i++) { const z = 1 + i % 3, y = ((hash(i, 12) % 360) + t * (24 + z * 17)) % 356 - 10, x = ((hash(i, 11) % 660) + t * 12 * z + Math.sin(t * 1.4 + i) * 6) % 640 - 20; R(g, x, y, z, z, z > 1 ? '#ffffff' : '#dce6f0'); }
}
const PRESS = [1.5, 3.4, 5, 6.3, 7.3, 8.1, 8.8], AT = [384, 270];
export const paintBigWinterSwing = bigFilm((g, t, o) => {
  let n = 0; while (n < PRESS.length && t >= PRESS[n]) n++; const next = PRESS[n], since = n ? t - PRESS[n - 1] : t + 2, end = n === PRESS.length, bang = end ? Math.max(0, Math.sin((t - 9.2) * 7)) * span(t, 9.4, 9.8) : 0, hit = next ? smooth(span(t, next - 0.5, next - 0.12)) * (1 - span(t, next - 0.1, next)) : bang, press = end ? since < 0.2 || (t > 9.5 && bang < 0.12) : since < 0.2;
  // le nouveau temps part du bouton ; au dernier coup il reste coincé sur le capitaine
  const full = 560, r = end ? smooth(span(since, 0, 0.4)) * 176 + Math.sin(t * 2.1) * 5 + bang * 5 : span(since, 0, 0.7) * full, cold = n % 2 === 0, all = n === 0 || r >= full; if (!all) shore(g, t, !cold, 3, hit, press);
  g.save(); if (!all) { g.beginPath(); for (let y = 0; y < GH; y += 3) { const d = r * r - (y + 1.5 - AT[1]) ** 2; if (d > 0) { const w = Math.round(Math.sqrt(d) + Math.sin(y * 0.16 + t * 5) * 2); g.rect(AT[0] - w, y, w * 2, 3); } } g.clip(); } shore(g, t, cold, since, hit, press); g.restore();
  if (!all) for (let y = 0; y < GH; y += 3) { const d = r * r - (y + 1.5 - AT[1]) ** 2; if (d > 0) { const w = Math.round(Math.sqrt(d) + Math.sin(y * 0.16 + t * 5) * 2); for (const e of [-1, 1]) R(g, AT[0] + e * w - 1, y, 3, 3, '#ffffff'); } }
  if (press) for (let i = 0; i < 7; i++) { const A = Math.PI + 0.35 + i * 0.41; for (let j = 0; j < 3; j++) R(g, AT[0] + Math.cos(A) * (30 + j * 4), AT[1] + Math.sin(A) * (24 + j * 4), 3, 3, '#fff4d0'); }
  // le thermomètre, qui n'y comprend plus rien
  const was = n && !end ? (cold ? 1 : 0) + (cold ? -1 : 1) * smooth(span(since, 0.05, 0.6)) : end ? 0.5 * smooth(span(since, 0, 0.5)) + Math.sin(t * 11) * 0.12 : 0, h = Math.round(14 + was * 92 + Math.sin(t * 9) * 1.5); g.drawImage(keep('sw-thermo', () => sheet(46, 152, (q) => { R(q, 0, 0, 46, 152, '#14161c'); R(q, 2, 2, 42, 148, '#1d3a5c'); R(q, 2, 2, 42, 2, '#4a78a8'); R(q, 6, 6, 34, 140, '#fff8e8'); for (let i = 0; i < 12; i++) { R(q, 28, 14 + i * 9, i % 3 ? 5 : 9, 1, '#14161c'); } R(q, 14, 10, 10, 118, '#14161c'); R(q, 16, 12, 6, 116, '#dce4ec'); orb(q, 19, 132, 9, '#14161c', '#14161c'); orb(q, 19, 132, 7, '#e0322c', '#a01c20'); })), 540, 172); for (const e of [546, 574]) R(g, e, 324, 6, 12, '#6a4a30'); R(g, 556, 300 - h, 6, h, '#e0322c'); R(g, 556, 300 - h, 2, h, '#ff8a7a'); frame(g, 0.4);
});
