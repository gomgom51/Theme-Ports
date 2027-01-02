// Les images des options du navire (choix du propriétaire, 2026-12-23 : « B: Small painted scenes ») : une petite scène par
// équipement de l'onglet Chantier et par option de construction, chacune avec sa lumière. Peintes avec le moteur des images
// vivantes (web/js/ui/livingstage.js), puis enregistrées par build.mjs : le jeu ne montre que les fichiers.
// Une boucle dure LOOP secondes : tout ce qui bouge y fait un nombre entier de tours.
import { Stage, F, L, R, shade, shipOf } from '/js/ui/livingstage.js';
import { ramp } from '/js/ui/pixelship.js';
import { bay, rnd } from '/js/ui/pixmath.js';

export const W = 104, H = 66, LOOP = 2;
export const env = (o) => ({ hour: 11, cover: 0.2, swell: 0, wind: 0.2, rain: 0, fog: 0, gloom: 0, aurora: 0, snow: 0, white: 0, wave: 0.7, band: 3, flash: 0, glow: 1, ...o });
export const TAU = Math.PI * 2, turn = (t, n = 1) => (t / LOOP) * TAU * n; // un angle qui boucle
export const INSIDE = { HZ: 0, WL: 400, sun: [0, 0, 0], moon: [0, 0, 0] };
const BRONZE = ramp('#cf9a33');

// ---------- Pièces ----------
export const disc = (d, cx, cy, rx, ry, c, e, al = 1) => { for (let y = -ry; y <= ry; y++) { const w = rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)); F(d, cx - w, cy + y, w * 2 + 1, 1, c, al, e); } };
// Un marin ou un ouvrier, debout sur y : gilet c, casque ou casquette hat. face : le bras tendu à droite (1) ou à gauche (-1).
export function man(d, x, y, c, { h = 13, hat = '#f2efe6', face = 0, skin = '#c99a72', legs = '#2b3440', arm = 5 } = {}) {
  const u = h / 13, P = (a, b, w, k, col) => F(d, x + (face < 0 ? 4 * u - a - w : a) * 1, y - b * u, w, k * u, col);
  P(0, 13, 4 * u, 2, hat); P(0, 11, 3 * u, 2, skin); P(-1, 9, 5 * u, 5, c); P(-1, 9, 1, 5, shade(c, 0.25)); P(0, 4, 1.6 * u, 4, legs); P(2 * u, 4, 1.6 * u, 4, shade(legs, -0.2));
  if (face) P(4 * u, 8, arm, 1.4, c);
}
// Une pale vue de face : large, vrillée, un côté clair.
function propeller(d, cx, cy, r, n, a0) {
  const px = new Map();
  for (let i = 0; i < n; i++) for (let q = 0.12; q <= 1; q += 0.5 / r) {
    const w = 0.52 * Math.sin(Math.min(1, q * 1.02) ** 0.8 * 3.05) + 0.05;
    for (let s = -w; s <= w; s += 0.35 / (r * q + 1)) { const a = a0 + (i / n) * TAU + q * q * 0.5 + s, e = s / w; px.set(Math.round(cx + Math.cos(a) * r * q) + Math.round(cy + Math.sin(a) * r * q) * 1000, e < -0.72 ? 4 : e < -0.1 ? 3 : e < 0.55 ? 2 : 1); }
  }
  for (const k of [...px.keys()]) for (const o of [1, -1, 1000, -1000]) if (!px.has(k + o)) px.set(k + o, -1);
  for (const [k, v] of px) { const y = Math.floor(k / 1000); F(d, k - y * 1000, y, 1, 1, v < 0 ? '#2a2015' : BRONZE[v]); }
}
const wire = (d, x0, x1, y, r, c, hi) => { for (let x = x0; x < x1; x += r * 0.9) for (let a = 0; a < TAU; a += 0.22) { const X = x + Math.cos(a) * r * 0.62, Y = y + Math.sin(a) * r; F(d, X, Y, 1, 1, Math.sin(a) < -0.2 ? hi : c); if (Math.abs((a * 3) % 2) < 0.2) F(d, X + 1, Y - 1, 1, 1, hi); } };
const jet = (d, x, y, vx, vy, t, n = 46) => { for (let i = 0; i < n; i++) { const u = (t + i / n) % 1; F(d, x + vx * u, y + vy * u + 33 * u * u, u < 0.5 ? 2 : 3, 1, i % 3 ? '#eaf4f7' : '#bcd8e2'); } };
function rotor(d, x, y, w, h, t, co) { // cylindre blanc qui tourne : une spirale défile, la bande de la compagnie en haut
  const C = ramp('#eef0ea'), K = ramp(co), p = Math.max(1, Math.round(w * 0.16)), x0 = x - w / 2, top = y - 3 - h;
  F(d, x0 - 2, y - 3, w + 4, 4, '#6e7a80'); F(d, x0 - 2, y - 3, w + 4, 1, '#aab5ba');
  for (let a = 0; a < w; a++) { const e = (a + 0.5) / w, k = e < 0.12 ? 2 : e < 0.4 ? 4 : e < 0.68 ? 3 : e < 0.88 ? 2 : 1; for (let j = 0; j < h; j++) { const band = j > h * 0.8 && j < h * 0.92, stripe = (j + Math.acos(1 - 2 * e) * h * 0.14 + (t / LOOP) * h * 1.26) % (h * 0.42) < Math.max(1, h * 0.05); F(d, x0 + a, y - 3 - j, 1, 1, band ? K[k] : stripe ? '#7f98a8' : C[k]); } }
  F(d, x0 - p, top - 1, w + p * 2, Math.max(2, p), '#c6ced0'); F(d, x0 - p, top - 1, w + p * 2, 1, '#ffffff'); F(d, x0 - p, top - 1 + Math.max(2, p), w + p * 2, 1, '#3c474d'); F(d, x0 - 1, top, 1, h, '#4a555b'); F(d, x + w / 2, top, 1, h, '#4a555b');
}
// Une gerbe d'étincelles et l'éclair de l'arc, en (x, y).
export function weld(st, d, x, y, t, { n = 16, dir = 0, r = 34, fall = 13 } = {}) {
  for (let i = 0; i < n; i++) { const v = (t * 1.5 + R(i)) % 1; F(d, x + (R(i * 3) - 0.5 + dir) * 22 * v, y + v * v * fall, 1, 1, v < 0.4 ? '#fff6cf' : '#ffb347', 1, v < 0.7 ? '#ffc870' : '#a03c10'); }
  F(d, x, y, 2, 2, '#ffffff', 1, '#ffffff'); const k = 0.75 + 0.25 * rnd(Math.floor(t * 12)); st.light(x, y, r, [0.7 * k, 0.95 * k, 1.4 * k], 1);
}
export const panel = (d, x, y, w, h, c, rib = 13) => { F(d, x, y, w, h, c); for (let a = rib - 1; a < w; a += rib) { F(d, x + a, y, 1, h, shade(c, -0.25)); F(d, x + a + 1, y, 1, h, shade(c, 0.12)); } for (let a = 3; a < w; a += rib) for (let b = 4; b < h; b += 9) F(d, x + a, y + b, 1, 1, shade(c, 0.22)); };
export const crate = (d, x, y, w, h, c) => { F(d, x, y - h, w, h, shade(c, -0.45)); F(d, x + 1, y - h + 1, w - 2, h - 2, c); F(d, x + 1, y - h + 1, w - 2, 1, shade(c, 0.3)); L(d, x + 2, y - h + 2, x + w - 3, y - 3, shade(c, -0.25)); F(d, x + 1, y - Math.round(h / 2), w - 2, 1, shade(c, -0.25)); };

// ---------- Les scènes ----------
// scene(st, d, t, co) peint l'image à l'instant t et rend l'horizon, la ligne d'eau et l'astre. co : la couleur de la compagnie.
export const SCENES = {
  // Équipement à installer.
  economiseur(st, d, t) { // la poupe en cale : l'un passe la peinture neuve au rouleau, l'autre lustre une pale
    st.env = env({ hour: 21.5 });
    F(d, 0, 0, W, H, '#6d6b66'); for (let i = 0; i < 5; i++) { F(d, 0, i * 11, W, 11, shade('#7d7a72', -0.1 - (4 - i) * 0.05)); F(d, 0, i * 11, W, 1, '#94918a'); }
    F(d, 0, 57, W, 9, '#7f7c74'); F(d, 0, 57, W, 1, '#a19e94'); for (let i = 0; i < 26; i++) F(d, R(i * 9) * W, 58 + R(i * 4) * 8, 4, 1, R(i) > 0.5 ? '#6a675f' : '#8fa0a6');
    // La coque : à gauche la peinture neuve, à droite l'ancienne, ternie, avec ses algues et ses coquillages.
    const NEW = ramp('#cc3f2c'), OLD = ramp('#7c4e40'), cx = 67, up = 0.5 - 0.5 * Math.cos(turn(t)), ry = 25 - up * 15, edge = (y) => 37 + Math.sin(y * 0.9) * 1.6 + R(y * 5) * 2;
    for (let y = 0; y < 52; y++) { const w = y < 8 ? 74 : 74 * Math.max(0, 1 - (y - 8) / 44) ** 1.25 + 4; for (let X = Math.max(0, Math.ceil(cx - w)); X < Math.min(W, cx + w); X++) { const e = (X - cx) / w, k = e < -0.55 ? 3 : e < 0.1 ? 2 : e < 0.6 ? 1 : 0, fresh = X < edge(y), g = R(X * 7 + y * 57); F(d, X, y, 1, 1, y < 5 ? (y === 4 ? '#f2efe6' : '#244233') : fresh ? NEW[k + (bay(X & 3, y) > 0.8 ? 0 : 1)] : g > 0.985 ? '#b5ad98' : R((X >> 1) * 7 + (y >> 2) * 57) > 0.84 && g > 0.3 ? '#56683f' : OLD[k]); } }
    for (let y = Math.round(ry); y < 27; y++) F(d, 30, y, 9, 1, NEW[4]); // la bande encore mouillée, sous le rouleau
    for (const x of [31, 34, 37]) F(d, x, 27, 1, 1 + R(x) * 4, NEW[3]);
    F(d, cx - 2, 40, 4, 17, OLD[1]); propeller(d, cx, 38, 19, 5, -1.2); disc(d, cx, 38, 4, 4, BRONZE[2]); disc(d, cx - 1, 37, 2, 2, BRONZE[4]);
    // L'échafaudage du peintre, son seau, son rouleau au bout du manche.
    F(d, 0, 50, 41, 2, '#b98250'); F(d, 0, 50, 41, 1, '#e0ac74'); F(d, 0, 52, 41, 1, '#573519'); for (const x of [4, 36]) { F(d, x, 53, 2, 11, '#aab5ba'); } L(d, 6, 63, 36, 53, '#8d999f');
    F(d, 3, 44, 7, 6, '#c9d2d6'); F(d, 3, 44, 7, 2, NEW[3]); F(d, 5, 46, 1, 3, NEW[3]);
    F(d, 29, ry - 3, 12, 5, '#7d2318'); F(d, 30, ry - 2, 10, 3, '#f2efe6'); F(d, 30, ry, 10, 1, NEW[3]); F(d, 41, ry - 1, 1, 5, '#22282c'); F(d, 33, ry + 4, 9, 1, '#22282c'); L(d, 33, ry + 4, 24, 38 - up * 4, '#f0dfb0'); L(d, 34, ry + 4, 25, 38 - up * 4, '#6b5630');
    man(d, 16, 50, '#f2efe6', { h: 21, hat: '#e9c13c', legs: '#dcd6c4' }); L(d, 20, 37, 25, 38 - up * 4, '#c99a72'); L(d, 20, 38, 25, 39 - up * 4, '#f2efe6'); F(d, 17, 41, 2, 2, NEW[3]); F(d, 20, 46, 1, 2, NEW[3]); // taché de peinture
    // Le mécanicien, contre l'hélice : son chiffon va et vient sur la pale, qui brille derrière lui.
    const rub = Math.sin(turn(t, 2)), hx = 80 + rub * 2.4, hy = 42 + rub * 2;
    man(d, 88, 63, '#2f6fb0', { h: 21, hat: '#e07b2c', face: -1 }); for (const q of [0, 1, 2]) L(d, 88, 49 + q, hx + 2, hy + q, q ? '#2f6fb0' : '#5a96d0'); F(d, hx - 1, hy - 1, 5, 4, '#ffffff'); F(d, hx - 1, hy + 2, 5, 1, '#b8c2c6');
    for (const [a, b, q] of [[77, 33, 0], [73, 27, 0.35], [59, 26, 0.6], [80, 36, 0.8]]) { const u = (t / LOOP + q) % 1; if (u < 0.22) { F(d, a - 2, b, 5, 1, '#fff6cf', 1, '#fff0b0'); F(d, a, b - 2, 1, 5, '#fff6cf', 1, '#fff0b0'); } }
    st.light(8, -8, 80, [1.0, 0.86, 0.66], 1); st.light(34, 14, 22, [0.35, 0.22, 0.16], 1); st.light(30, 30, 50, [0.5, 0.45, 0.38], 1); st.light(64, 34, 44, [0.85, 0.68, 0.4], 1); st.light(100, 34, 50, [0.8, 0.74, 0.62], 1); st.light(20, 42, 26, [0.35, 0.3, 0.25], 1);
    return INSIDE;
  },
  protection(st, d, t) { // de nuit, l'échelle des pirates sous les lances à eau et les barbelés
    st.env = env({ hour: 21.6, wave: 1.2 });
    F(d, 55, 49, 4, 5, '#22262b'); F(d, 58, 49, 30, 1, '#d9cdb0'); F(d, 59, 50, 28, 3, '#6d3a2a'); F(d, 61, 53, 24, 1, '#3c2018'); F(d, 86, 48, 4, 2, '#6d3a2a');
    [['#7a4b32', '#c2413a', '#4a5a44'], ['#5c3826', '#2b2f33', '#8a7a5a'], ['#6b4230', '#d8b23c', '#3c4a5e']].forEach(([a, b, c], i) => { const x = 64 + i * 7; F(d, x, 43, 3, 2, a); F(d, x, 42, 3, 1, b); F(d, x - 1, 45, 5, 4, c); });
    for (let y = 24; y < 50; y += 4) F(d, 62 - (50 - y) * 0.5, y, 7, 1, '#cbb98c'); L(d, 62, 50, 48, 22, '#cbb98c'); L(d, 68, 50, 54, 22, '#cbb98c');
    for (let y = 18; y < H; y++) { const x = 40 - (y - 18) * 0.22; F(d, 0, y, x, 1, y < 20 ? '#f2efe6' : y > 58 ? '#8b3025' : y % 9 === 0 ? '#1c3629' : '#28493a'); F(d, x, y, 1, 1, '#121b21'); }
    for (let i = 0; i < 4; i++) F(d, 6 + i * 9, 24 + R(i) * 10, 1, 9 + R(i * 3) * 14, '#7a3f22');
    F(d, 0, 12, 42, 1, '#c4ccd0'); for (let x = 2; x < 42; x += 8) F(d, x, 10, 1, 8, '#98a3a8'); wire(d, 0, 44, 9, 5, '#7d8a92', '#f4f8fa');
    man(d, 12, 18, '#e07b2c'); jet(d, 34, 14, 26, -12, t); jet(d, 18, 13, 40, -20, t + 0.3, 56);
    st.light(2, 2, 60, [0.9, 0.85, 0.7], 1); st.light(72, 46, 30, [1.9, 1.8, 1.5], 1); st.light(44, 26, 26, [0.9, 0.85, 0.7], 1);
    return { HZ: 26, WL: 27, sun: [0, 0, 0], moon: [92, 9, 5] };
  },
  rotors(st, d, t, co) { // le pont vers l'avant au couchant, trois rotors qui tournent
    st.env = env({ hour: 19.35, cover: 0.3, wind: 0.7, glow: 0.7 });
    for (let y = 40; y < H; y++) { const k = (y - 40) / 26, a = 42 - k * 46, b = 60 + k * 52, m = 2 + k * 2; F(d, a, y, b - a, 1, y % 5 === 0 ? '#5a2c22' : '#7a3b2c'); F(d, a, y, m, 1, '#f2efe6'); F(d, b - m, y, m, 1, '#cfc8b8'); }
    F(d, 44, 35, 17, 6, '#28493a'); F(d, 44, 35, 17, 1, '#f2efe6'); F(d, 52, 22, 1, 14, '#e8e2d2'); F(d, 50, 25, 5, 1, '#e8e2d2');
    for (let i = 0; i < 3; i++) { const y = 43 + i * i * 4.4 + i * 2, w = 14 + i * 14; F(d, 54 - w / 2, y, w, 3 + i * 2, '#46654f'); F(d, 54 - w / 2, y, w, 1, '#6f907a'); }
    rotor(d, 63, 45, 7, 22, t + 2, co); rotor(d, 72, 52, 12, 36, t + 1, co); rotor(d, 18, 63, 23, 58, t, co);
    for (const [x, y0, h] of [[29, 5, 55], [28, 5, 55], [66, 16, 34], [67, 16, 34], [60, 24, 20]]) for (let y = y0; y < y0 + h; y++) F(d, x, y, 1, 1, '#ffd9a0', x === 28 || x === 67 ? 0.5 : 1, '#ff9a4a'); // le soleil accroche leur bord
    for (let y = 44; y < 64; y++) if (y % 3) F(d, 41 - (y - 44) * 0.35, y, 5 + (y - 44) * 0.5, 1, '#e88a4c', 0.5, '#7a3a14');
    st.light(18, 40, 60, [0.28, 0.2, 0.16], 1); st.light(70, 38, 50, [0.26, 0.18, 0.15], 1);
    for (let i = 0; i < 6; i++) F(d, -20 + ((t / LOOP + R(i)) % 1) * 140, 6 + R(i * 3) * 30, 9 + R(i) * 8, 1, '#ffffff', 0.72);
    man(d, 48, 60, '#ff9a3c'); return { HZ: 38, WL: 200, sun: [40, 33, 8], moon: [0, 0, 0] };
  },
  atelier(st, d, t) { // l'atelier du bord, la nuit : un tuyau ressoudé, l'extincteur au mur
    st.env = env({ hour: 22.6 });
    panel(d, 0, 0, W, 54, '#5d6d76'); F(d, 0, 54, W, 12, '#3d474d'); F(d, 0, 54, W, 1, '#7d8b92'); for (let x = 0; x < W; x += 9) F(d, x, 59, 5, 1, '#4d585e');
    disc(d, 92, 14, 8, 8, '#a87f32'); disc(d, 92, 14, 6, 6, '#122a44'); F(d, 87, 15, 11, 4, '#1c4460'); F(d, 90, 11, 2, 1, '#dfe8f0', 1, '#aab8c8');
    F(d, 26, 5, 42, 22, '#5e3b22'); F(d, 27, 6, 40, 20, '#9a6438'); F(d, 27, 6, 40, 1, '#bd8450'); // le tableau et ses outils
    F(d, 32, 9, 2, 13, '#c9d2d6'); F(d, 30, 8, 6, 3, '#c9d2d6'); F(d, 32, 8, 2, 1, '#9a6438'); F(d, 41, 12, 2, 11, '#6d4426'); F(d, 38, 9, 8, 4, '#8d999f'); L(d, 51, 9, 60, 20, '#c9d2d6'); L(d, 52, 9, 61, 20, '#e6ecee'); F(d, 59, 20, 5, 3, '#c2413a'); F(d, 63, 8, 2, 9, '#d8a12a');
    F(d, 7, 24, 11, 27, '#7d1f17'); F(d, 8, 24, 9, 27, '#cf3a2c'); F(d, 9, 25, 2, 24, '#ef8a76'); F(d, 8, 33, 9, 7, '#f2efe6'); F(d, 10, 36, 5, 1, '#cf3a2c'); F(d, 10, 20, 5, 4, '#8d999f'); F(d, 8, 18, 9, 2, '#22282c'); F(d, 4, 19, 4, 2, '#22282c'); F(d, 4, 20, 2, 16, '#22282c'); // l'extincteur
    F(d, 30, 44, 68, 4, '#6d4426'); F(d, 30, 44, 68, 1, '#b98250'); F(d, 34, 48, 4, 13, '#573519'); F(d, 90, 48, 4, 13, '#573519'); F(d, 40, 55, 48, 2, '#573519');
    F(d, 44, 40, 8, 4, '#4a5459'); F(d, 45, 36, 6, 4, '#66737a'); F(d, 46, 33, 38, 6, '#7f8d94'); F(d, 46, 33, 38, 2, '#c3cdd1'); F(d, 46, 38, 38, 1, '#4c585e'); F(d, 82, 31, 4, 10, '#9aa7ad'); F(d, 63, 33, 2, 6, '#ff9a4a', 1, '#ff7a2a'); // le tuyau dans l'étau, sa soudure rouge
    const x = 76; F(d, x, 13, 11, 11, '#20262a'); F(d, x + 1, 13, 9, 1, '#4c575d'); F(d, x - 1, 16, 5, 4, '#9ad8ee', 1, '#58b8e6'); F(d, x - 1, 24, 14, 20, '#c96a26'); F(d, x - 1, 24, 2, 20, '#f0a050'); F(d, x + 5, 28, 6, 1, '#f2efe6'); F(d, x - 9, 27, 9, 4, '#c96a26'); F(d, x - 9, 27, 9, 1, '#f0a050'); F(d, x - 12, 28, 4, 4, '#6b4a2c'); L(d, x - 11, 32, 65, 34, '#c9c4b4');
    weld(st, d, 63, 32, t, { n: 26, dir: -0.35, r: 46, fall: 26 });
    F(d, 20, 0, 1, 6, '#20262a'); F(d, 16, 6, 9, 2, '#2f6d62'); F(d, 18, 8, 5, 1, '#fff2c0', 1, '#ffe7a0'); st.light(20, 8, 62, [1.5, 1.2, 0.75], 0); st.light(12, 34, 26, [0.5, 0.35, 0.25], 1); st.light(84, 28, 26, [0.75, 0.6, 0.45], 1);
    return INSIDE;
  },
  cachettes(st, d, t) { // sous les pieds du douanier : la cale en coupe et ses colis
    st.env = env({ hour: 22.8 });
    panel(d, 0, 0, W, 34, '#4d5a62'); F(d, 0, 31, W, 5, '#6b4a2f'); F(d, 0, 31, W, 1, '#a87a4a'); for (let x = 7; x < W; x += 15) F(d, x, 32, 1, 3, '#4a3220'); F(d, 0, 36, W, 1, '#1b1510');
    crate(d, 60, 31, 20, 17, '#a9733f'); crate(d, 81, 31, 19, 21, '#96622f'); crate(d, 64, 14, 15, 12, '#b98250');
    F(d, 0, 37, W, H, '#241d1a'); for (let x = 4; x < W; x += 20) { F(d, x, 37, 3, 29, '#43342a'); F(d, x, 37, 1, 29, '#6b5240'); } F(d, 0, 62, W, 4, '#3a2c22'); F(d, 0, 62, W, 1, '#7a5a3c');
    [[62, 62, 15, 10], [78, 62, 13, 9], [66, 52, 14, 9], [81, 53, 9, 8], [92, 62, 11, 12]].forEach(([x, y, w, h], i) => { F(d, x, y - h, w, h, '#3a2414'); F(d, x + 1, y - h + 1, w - 2, h - 2, i % 2 ? '#c89a5c' : '#b8874a'); F(d, x + w / 2 - 1, y - h + 1, 2, h - 2, '#7d5530'); F(d, x + 1, y - h / 2 - 1, w - 2, 1, '#7d5530'); F(d, x + 1, y - h + 1, w - 2, 1, '#eac58a'); });
    // Que des colis, personne : quelqu'un dans cette cale se lirait comme un passager clandestin, un sujet que le jeu traite sobrement.
    [[8, 62, 15, 10], [24, 62, 12, 8], [38, 62, 11, 11], [11, 52, 13, 8], [27, 54, 10, 7]].forEach(([x, y, w, h], i) => { F(d, x, y - h, w, h, '#3a2414'); F(d, x + 1, y - h + 1, w - 2, h - 2, i % 2 ? '#b8874a' : '#c89a5c'); F(d, x + w / 2 - 1, y - h + 1, 2, h - 2, '#7d5530'); F(d, x + 1, y - h / 2 - 1, w - 2, 1, '#7d5530'); F(d, x + 1, y - h + 1, w - 2, 1, '#eac58a'); });
    const flick = 0.9 + 0.1 * Math.sin(turn(t, 3)); F(d, 52, 53, 5, 9, '#3a2a18'); F(d, 53, 55, 3, 5, '#ffe9a0', 1, '#ffd070'); F(d, 53, 51, 3, 1, '#a87a4a'); st.light(54, 57, 46, [1.9 * flick, 1.25 * flick, 0.55 * flick], 1);
    // Le douanier passe sa lampe sur les caisses.
    F(d, 12, 7, 9, 3, '#f2efe6'); F(d, 12, 9, 12, 1, '#1d2b45'); F(d, 13, 10, 7, 5, '#c99a72'); F(d, 10, 15, 11, 10, '#2c4470'); F(d, 10, 15, 2, 10, '#4d6a9c'); F(d, 15, 17, 2, 2, '#e3b23c'); F(d, 19, 17, 9, 3, '#2c4470'); F(d, 28, 16, 5, 4, '#22282c'); F(d, 33, 16, 1, 4, '#fff6cf', 1, '#fff2c0'); F(d, 11, 25, 4, 6, '#1d2b45'); F(d, 17, 25, 4, 6, '#172238');
    st.light(17, 14, 30, [0.85, 0.85, 0.95], 1);
    const by = 17 + Math.sin(turn(t)) * 5; for (let i = 0; i < 5; i++) st.light(38 + i * 11, 18 + (by - 18) * (i / 4), 8 + i * 5, [0.55 + i * 0.12, 0.55 + i * 0.11, 0.42 + i * 0.08], 1);
    return INSIDE;
  },
  brouilleur(st, d, t) { // l'antenne brouillée, tous feux éteints ; la vedette des garde-côtes cherche ailleurs
    st.env = env({ hour: 22.4, cover: 0.25, fog: 0.12, wave: 1 });
    const bx = 78, by = 44; // la vedette, au loin
    F(d, bx - 9, by - 3, 19, 3, '#c9d2d6', 0.86); F(d, bx - 8, by, 17, 1, '#3a4a58', 0.86); F(d, bx - 4, by - 8, 9, 5, '#dfe5e6', 0.86); F(d, bx - 3, by - 7, 7, 2, '#38526a', 0.86, '#ffdf98'); F(d, bx + 1, by - 12, 1, 4, '#8b979d', 0.86); F(d, bx - 5, by - 3, 3, 3, '#d8582c', 0.86);
    const blue = Math.sin(turn(t, 2)) > 0; F(d, bx - 2, by - 9, 2, 1, '#6fb4ff', 1, blue ? '#5aa8ff' : '#1a3458'); if (blue) st.light(bx - 1, by - 9, 13, [0.2, 0.5, 1.2], 1);
    const sweep = -0.32 + Math.sin(turn(t)) * 0.12; for (let i = 0; i < 6; i++) st.light(bx + 6 + i * 6 * Math.cos(sweep), by - 9 + i * 6 * Math.sin(sweep), 6 + i * 3, [1.9 - i * 0.2, 1.85 - i * 0.2, 1.45 - i * 0.16], 1); // son projecteur part de l'autre côté
    // Notre mât, tout près : barre, câbles, le boîtier et sa diode.
    F(d, 0, 57, 58, 9, '#141c22'); F(d, 0, 57, 58, 1, '#3b4a54'); F(d, 4, 46, 26, 11, '#1c262d'); F(d, 4, 46, 26, 1, '#3f4f59'); for (let x = 7; x < 28; x += 6) F(d, x, 49, 4, 3, '#0d1318');
    F(d, 33, 14, 5, 43, '#20282e'); F(d, 34, 14, 3, 43, '#aeb8bb'); F(d, 34, 14, 1, 43, '#e6ecee'); F(d, 20, 33, 32, 3, '#20282e'); F(d, 21, 33, 30, 1, '#cfd6d8'); for (const x of [22, 48]) F(d, x, 27, 1, 6, '#aeb8bb'); L(d, 21, 35, 6, 46, '#39444b'); L(d, 51, 35, 57, 57, '#39444b');
    F(d, 29, 20, 13, 10, '#11181d'); F(d, 30, 21, 11, 8, '#3f4d55'); F(d, 30, 21, 11, 1, '#8b9aa2'); F(d, 32, 23, 5, 3, '#0f2a1c', 1, '#1d8a4c'); F(d, 38, 24, 1, 1, '#7dffb0', 1, '#5affa0'); F(d, 35, 4, 1, 10, '#e6ecee'); F(d, 34, 3, 3, 2, '#c2413a');
    st.light(36, 24, 24, [0.12, 0.62, 0.34], 1); st.light(-14, 44, 84, [0.8, 0.95, 1.2], 1); // sa diode, et la lune derrière nous
    // Ses ondes partent hachées, puis en miettes.
    for (let i = 0; i < 4; i++) { const u = (t / LOOP + i / 4) % 1, r = 4 + u * 30; for (let a = 0; a < TAU; a += 1 / r) { const seg = Math.floor(a * 5 + i), gone = R(seg * 7 + i * 31) < 0.2 + u * 0.75, j = u * 5 * (R(seg * 3 + i) - 0.5); if (!gone) F(d, 35 + Math.cos(a) * (r + j) * 1.15, 6 + Math.sin(a) * (r + j) * 0.9, 1, 1, '#66e0ff', 1, u < 0.6 ? '#4ad2ff' : '#1f6f96'); } }
    return { HZ: 43, WL: 44, sun: [0, 0, 0], moon: [0, 0, 0] };
  },
  double_coque(st, d, t) { // sous l'eau : le rocher crève la première tôle, la citerne tient
    st.env = env({ hour: 12.5, wave: 0.5, glow: 1 });
    const SEA = ramp('#2f8296'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = y / H * 3.2 + bay(x, y) * 0.9; F(d, x, y, 1, 1, shade(SEA[2], -Math.min(0.72, Math.floor(v * 3) / 3 * 0.24)), 1, '#041018'); }
    for (let i = 0; i < 5; i++) for (let y = 0; y < 58; y++) for (let a = 0; a < 5; a++) if (bay(Math.round(a + y * 0.35), y) < 0.62 - y * 0.011) F(d, 73 + i * 9 - y * 0.35 + a + Math.sin(turn(t) + i) * 1.2, y, 1, 1, shade(SEA[2], 0.3 - y * 0.007));
    // La muraille en coupe : bordé rouge, varangues, citerne d'acier, le pétrole derrière.
    const wall = (y) => (y < 22 ? 66 : 66 - ((y - 22) / 20) ** 2.2 * 14); // le bouchain
    for (let y = 0; y < 43; y++) { const x = wall(y); F(d, 0, y, x, 1, '#1b2329'); F(d, x - 3, y, 3, 1, y < 4 ? '#f2efe6' : '#b23a2b'); F(d, x - 1, y, 1, 1, '#e2705c'); }
    F(d, 0, 40, 54, 3, '#b23a2b'); F(d, 0, 42, 52, 1, '#7d2318');
    for (let y = 0; y < 40; y++) { const x = Math.min(wall(y) - 3, 63); F(d, 0, y, x, 1, '#5d6b72'); } // le vide entre les deux coques
    for (let x = 6; x < 60; x += 11) { F(d, x, 30, 2, 10, '#8d9aa0'); F(d, x, 30, 1, 10, '#bcc7cb'); } for (let y = 5; y < 30; y += 9) F(d, 52, y, 11, 2, '#8d9aa0');
    F(d, 0, 0, 52, 30, '#c3cdd1'); F(d, 0, 0, 50, 28, '#0f0d0c'); F(d, 50, 0, 2, 30, '#eef2f3'); F(d, 0, 28, 52, 2, '#8d9aa0');
    F(d, 0, 0, 50, 9, '#2a3238'); F(d, 0, 9, 50, 1, '#b98a3a', 1, '#5a3c10'); for (let i = 0; i < 16; i++) { const x = (R(i) * 50 + (t / LOOP) * 50) % 50, y = 11 + R(i * 3) * 15; F(d, x, y, Math.min(50 - x, 3 + R(i * 5) * 8), 1, R(i) > 0.5 ? '#5a4322' : '#37405a', 1, '#1a1208'); }
    F(d, 3, 2, 14, 3, '#c9a227'); F(d, 4, 3, 12, 1, '#7d5f10');
    // Le rocher.
    for (let y = 33; y < H; y++) { const w = (y - 33) * 0.72 + 1.5, cx = 33 + Math.sin(y * 0.9) * 0.8; for (let x = -w; x <= w * 1.25; x++) { const e = x / w; F(d, cx + x, y, 1, 1, e < -0.5 ? '#6e675b' : e < 0.1 ? '#8b8373' : e < 0.7 ? '#5d574c' : '#403b33'); } if (y > 50 && y % 4 === 0) F(d, cx - w * 0.6, y, 3, 1, '#5e7a4a'); }
    for (let x = 0; x < W; x++) { const h = 4 + Math.sin(x * 0.21) * 2 + R(x) * 1.5; F(d, x, H - h, 1, h, x % 3 ? '#4d5348' : '#5d6352'); }
    for (const [x0, y0, x1, y1] of [[24, 41, 28, 34], [25, 42, 29, 35], [43, 41, 38, 33], [44, 42, 39, 34]]) L(d, x0, y0, x1, y1, '#e2705c'); // tôles pliées vers l'intérieur
    F(d, 28, 36, 2, 5, '#7d2318'); F(d, 38, 35, 2, 6, '#7d2318');
    for (let i = 0; i < 18; i++) { const u = (t / LOOP + R(i)) % 1, x = 44 + R(i * 3) * 16 + Math.sin(u * 9 + i) * 2, y = 44 - u * 44; if (x > wall(Math.max(0, y)) + 1 || y > 43) F(d, x, y, 1 + (i % 3 === 0), 1, '#d8f0f2'); }
    for (const [i, y] of [[0, 34], [1, 40], [2, 46]]) { const x = 78 + ((i * 9 + Math.sin(turn(t) + i) * 3) % 22); F(d, x, y, 5, 2, '#d8a12a'); F(d, x - 2, y - 1, 2, 1, '#d8a12a'); F(d, x - 2, y + 2, 2, 1, '#d8a12a'); F(d, x + 4, y, 1, 1, '#1b2329'); }
    st.light(34, 38, 26, [0.9, 0.55, 0.35], 1); st.light(24, 10, 34, [0.35, 0.22, 0.05], 1); return INSIDE;
  },
  ia(st, d, t, co) { // comme dans son film (biggear.js) : elle tient la barre, calme, et le vieux capitaine dort dans son fauteuil
    st.env = env({ hour: 6.7, cover: 0.25, wave: 0.6, glow: 0.8 });
    const roll = Math.round(Math.sin(turn(t)) * 0.8), C = '#8af6ff', CE = '#5cf0ff';
    F(d, 36, 32 + roll, 34, 9, '#7a3b2c'); F(d, 36, 32 + roll, 34, 1, '#f2efe6'); F(d, 52, 21 + roll, 2, 12, '#e8e2d2'); F(d, 49, 25 + roll, 8, 1, '#e8e2d2'); // le pont devant, son mât
    F(d, 0, 0, W, 6, '#4a5a66'); F(d, 0, 5, W, 1, '#8b9aa4'); for (const x of [0, 33, 68, 101]) { F(d, x, 6, 3, 36, '#4a5a66'); F(d, x, 6, 1, 36, '#8b9aa4'); }
    F(d, 0, 41, W, 25, '#55646e'); F(d, 0, 41, W, 1, '#9fb0ba'); F(d, 0, 50, W, 16, '#3f4b54'); for (let i = 0; i < 6; i++) F(d, 74 + i * 5, 45, 3, 2, '#ffb347', 1, (i + Math.floor(t * 3)) % 3 ? '#ffa030' : '#5a3a10');
    // L'écran et son visage, calme et bienveillant (le propriétaire : « nice, not disney level nice ») : un petit sourire en coin, un
    // regard au dormeur, un battement de paupières, et retour à la route.
    F(d, 78, 40, 10, 3, '#33404a'); F(d, 64, 11, 38, 29, '#2b363f'); F(d, 65, 12, 36, 27, '#b8c6ce'); F(d, 65, 12, 36, 1, '#eef4f6'); F(d, 67, 14, 32, 23, '#0e3a4c', 1, '#0c3444'); for (let y = 15; y < 37; y += 3) F(d, 67, y, 32, 1, '#134658', 1, '#104050');
    const aside = t > 0.6 && t < 1.45, shut = t > 1.45 && t < 1.62; for (const x of [74, 87]) { if (shut) { F(d, x, 24, 6, 1, C, 1, CE); continue; } F(d, x, 21, 6, 5, C, 1, CE); F(d, x + 1, 26, 4, 1, C, 1, CE); F(d, x + (aside ? 0 : 2), 22, 3, 3, '#0c2838', 1, '#0c2838'); }
    F(d, 79, 32, 8, 1, C, 1, CE); F(d, 87, 31, 2, 1, C, 1, CE); F(d, 89, 30, 1, 1, C, 1, CE); F(d, 78, 32, 1, 1, '#2f8ea4', 1, '#1f7286');
    // La barre à roue, menée par son bras articulé.
    const a0 = Math.sin(turn(t)) * 0.45, wx = 50, wy = 48; for (let i = 0; i < 8; i++) { const a = a0 + i / 8 * TAU; for (let q = 0; q < 14; q += 0.5) F(d, wx + Math.cos(a) * q, wy + Math.sin(a) * q, q > 11 ? 2 : 1, q > 11 ? 2 : 1, i % 2 ? '#a86c3c' : '#d8945a'); } for (let a = 0; a < TAU; a += 0.05) { F(d, wx + Math.cos(a) * 10, wy + Math.sin(a) * 10, 2, 2, Math.sin(a) < 0 ? '#c47c48' : '#7c4a28'); } disc(d, wx, wy, 2, 2, '#f0c860'); F(d, wx - 2, 61, 5, 5, '#5c3422');
    const ga = a0 - 0.75, gx = wx + Math.cos(ga) * 11, gy = wy + Math.sin(ga) * 11, thick = (x0, y0, x1, y1, w, c, hi) => { for (let q = 0; q < w; q++) L(d, x0, y0 + q, x1, y1 + q, q ? c : hi); };
    thick(76, 46, 68, 32, 4, '#c4ccd4', '#ffffff'); thick(68, 32, gx + 1, gy - 2, 3, '#a8b4c0', '#f4f8fa'); for (const [x, y] of [[76, 48], [68, 33]]) { disc(d, x, y, 3, 3, '#4c5866'); disc(d, x, y, 1, 1, C, CE); } F(d, gx - 2, gy - 3, 5, 2, '#4c5866'); F(d, gx - 2, gy - 1, 1, 4, '#dce4ea'); F(d, gx + 2, gy - 1, 1, 4, '#dce4ea');
    // Le vieux capitaine, casquette sur les yeux, sa tasse qui fume.
    const br = Math.sin(turn(t)) > 0 ? 0 : 1; F(d, 2, 28, 7, 34, '#6e3a26'); F(d, 2, 28, 7, 1, '#b06a48'); F(d, 3, 29, 1, 32, '#8f5236'); F(d, 2, 55, 29, 7, '#6e3a26'); F(d, 2, 55, 29, 1, '#a05c3e'); F(d, 4, 62, 3, 4, '#3a2016'); F(d, 26, 62, 3, 4, '#3a2016');
    F(d, 9, 40 + br, 14, 16 - br, '#24407a'); F(d, 9, 40 + br, 14, 1, '#5474b4'); F(d, 18, 44, 1, 1, '#f0c860'); F(d, 18, 48, 1, 1, '#f0c860'); F(d, 20, 53, 16, 5, '#1c2c50'); F(d, 20, 53, 16, 1, '#3c5488'); F(d, 33, 55, 4, 9, '#1c2c50'); F(d, 33, 63, 7, 3, '#14161c');
    F(d, 10, 31 + br, 11, 6, '#d8a47c'); F(d, 20, 33 + br, 2, 2, '#e8b890'); F(d, 10, 36 + br, 11, 6, '#c9ccd0'); F(d, 12, 41 + br, 8, 2, '#a9aeb4'); F(d, 15, 37 + br, 4, 1, '#8a5a44'); F(d, 9, 26 + br, 12, 5, '#f4f0e8'); F(d, 9, 26 + br, 12, 1, '#ffffff'); F(d, 9, 30 + br, 15, 2, '#16203a'); F(d, 14, 28 + br, 3, 2, '#f0c860');
    F(d, 14, 46 + br, 12, 4, '#2f5094'); F(d, 14, 46 + br, 12, 1, '#6484c4'); F(d, 25, 45 + br, 3, 4, '#d8a47c'); F(d, 27, 42 + br, 6, 6, '#f4f0e8'); F(d, 27, 44 + br, 6, 2, co); F(d, 33, 43 + br, 1, 3, '#d8d2c4');
    for (let i = 0; i < 9; i++) { const u = (t / LOOP + i / 9) % 1; if (bay(i, Math.floor(u * 8)) > u - 0.15) F(d, 29.5 + Math.sin(u * 7) * 1.6, 40 - u * 12, 1, 2, '#ffffff', 0.8); }
    for (let i = 0; i < 2; i++) { const u = (t / LOOP + i / 2) % 1, x = Math.round(20 + u * 7), y = Math.round(23 - u * 14), n = u < 0.5 ? 3 : 4; if (u < 0.92) { F(d, x, y, n, 1, '#ffffff', 1, '#c8d8e8'); F(d, x, y + n, n, 1, '#ffffff', 1, '#c8d8e8'); for (let q = 1; q < n; q++) F(d, x + n - 1 - q, y + q, 1, 1, '#ffffff', 1, '#c8d8e8'); } }
    st.light(50, 24, 74, [0.62, 0.5, 0.4], 1); st.light(82, 26, 34, [0.12, 0.42, 0.5], 1); st.light(18, 40, 30, [0.42, 0.34, 0.26], 1); st.light(52, 52, 34, [0.4, 0.33, 0.26], 1);
    return { HZ: 29, WL: 30, sun: [44, 25, 5], moon: [0, 0, 0] };
  },
  nanos(st, d, t) { // tout près de la coque : l'essaim recoud la fissure
    st.env = env({ hour: 22.2 });
    const P = ramp('#3f6a8a'); F(d, 0, 0, W, H, P[2]); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (R(x * 7 + y * 131) > 0.86) F(d, x, y, 2, 1, P[R(x + y * 3) > 0.5 ? 1 : 3]);
    F(d, 0, 45, W, 21, '#9a3a2a'); for (let y = 45; y < H; y++) for (let x = 0; x < W; x += 2) if (R(x * 5 + y * 77) > 0.8) F(d, x, y, 2, 1, '#7d2c20'); F(d, 0, 44, W, 2, '#e6e2d6');
    for (const x of [33, 82]) { F(d, x, 0, 1, H, '#1d3344'); F(d, x + 1, 0, 1, H, '#7fa3bb'); for (let y = 4; y < H; y += 8) for (const a of [-4, 5]) { F(d, x + a, y, 2, 2, '#8fb0c4'); F(d, x + a + 1, y + 1, 1, 1, '#1d3344'); } } F(d, 0, 21, W, 1, '#1d3344'); F(d, 0, 22, W, 1, '#7fa3bb');
    for (const [x, y, h] of [[70, 34, 22], [88, 12, 30], [60, 50, 12], [96, 40, 20]]) for (let i = 0; i < h; i++) F(d, x + Math.sin(i) * 0.6, y + i, i < h / 2 ? 2 : 1, 1, i % 3 ? '#a85a2a' : '#7a3f1c');
    const at = (k) => [10 + k * 88, 9 + k * 46 + Math.sin(k * 17) * 6 + Math.sin(k * 41) * 3], tip = 0.5; // la fissure, de k = 0 (refermée) à 1
    for (let k = 0; k < 1; k += 0.004) { const [x, y] = at(k); if (k < tip) { F(d, x, y - 1, 1, 3, '#cfe0ea'); F(d, x, y, 1, 1, '#aef4ff', 1, k > tip - 0.32 * (0.6 + 0.4 * Math.sin(k * 60 + turn(t, 2))) ? '#4ae0ff' : '#0f3a4a'); } else { const w = 0.6 + (k - tip) * 6; F(d, x - 1, y - w - 1, 2, w * 2 + 3, '#b8602c', 1, '#6a2c0c'); F(d, x, y - w, 1, w * 2 + 1, '#05080a'); } }
    for (const [k, a, n] of [[0.64, -1, 9], [0.78, 1, 10], [0.9, -1, 8]]) { const [x, y] = at(k); for (let i = 0; i < n; i++) { F(d, x + i * 0.8, y + a * (3 + i), 2, 1, '#b8602c', 1, '#4a1f08'); F(d, x + i * 0.8, y + a * (3 + i), 1, 1, '#05080a'); } }
    const [tx, ty] = at(tip); // les nanomachines : une nuée en vrilles qui plonge dans la pointe de la fissure
    for (let i = 0; i < 150; i++) { const u = (t / LOOP + R(i)) % 1, a = R(i * 3) * TAU + (1 - u) * 3.4, r = (1 - u) ** 1.4 * (14 + R(i * 7) * 34), x = tx + Math.cos(a) * r * 1.2, y = ty + Math.sin(a) * r * 0.75; F(d, x, y, u > 0.7 && i % 4 === 0 ? 2 : 1, 1, '#c8f8ff', 1, u > 0.55 ? '#a8f6ff' : '#2fc0e0'); }
    F(d, tx - 1, ty - 1, 4, 4, '#ffffff', 1, '#ffffff'); st.light(tx, ty, 56, [0.45, 1.35, 1.6], 1); st.light(20, 14, 30, [0.1, 0.4, 0.5], 1); st.light(90, 50, 34, [0.95, 0.5, 0.25], 1);
    return INSIDE;
  },
  glace(st, d, t) { // l'étrave renforcée monte sur la banquise, sous l'aurore
    st.env = env({ hour: 21.8, cover: 0.05, wind: 0.3 });
    for (let x = 60; x < W; x++) { const b = 27 + Math.sin(x * 0.13 + 0.4) * 5 + Math.sin(turn(t) + x * 0.2) * 1.2, h = 17 + Math.sin(x * 0.31) * 5 + Math.sin(x * 0.83 + turn(t)) * 3; for (let i = 0; i < h; i++) if (bay(x, Math.round(b - i)) < 0.95 - i / h) F(d, x, b - i, 1, 1, '#123048', 1, i < 3 ? '#8affc0' : i < h * 0.55 ? '#2fd88a' : '#6a4ac0'); } // l'aurore
    for (let x = 0; x < W; x++) { const h = 3 + Math.sin(x * 0.09) * 2 + Math.sin(x * 0.23 + 1) * 1.6; F(d, x, 40 - h, 1, h + 1, '#c3d6e6', 0.8); } // la banquise au loin
    F(d, 0, 40, W, 26, '#a9c3d8'); for (let y = 41; y < H; y++) for (let x = 0; x < W; x++) if (R(x * 3 + y * 91) > 0.9) F(d, x, y, 3, 1, R(x + y) > 0.4 ? '#dbe9f3' : '#8fb0c8');
    const buck = Math.sin(turn(t)) * 0.8, C = ramp('#c2472f'), stem = (y) => 71 - Math.max(0, (y - 12) / 38) ** 1.7 * 27; // l'étrave, ronde, qui casse en montant dessus
    for (let y = 6; y < 53; y++) { const x1 = stem(y), Y = y + buck; if (y < 12 && y > 7) { F(d, 0, Y, x1, 1, '#f2efe6'); continue; } if (y <= 7) { F(d, 30, Y, x1 - 32, 1, y === 6 ? '#c4ccd0' : '#f2efe6'); continue; } for (let x = 0; x < x1; x++) { const e = (x1 - x) / 62, v = y > 41 ? 1 : e < 0.06 ? 4 : e < 0.24 ? 3 : e < 0.62 ? 2 : 1; F(d, x, Y, 1, 1, y === 12 ? '#7d2a1c' : y > 41 ? (e < 0.1 ? '#4c5a64' : '#2b353c') : C[Math.max(0, v - (bay(x, y) > 0.75 && e > 0.24 ? 1 : 0))]); } F(d, x1, Y, 1, 1, '#1b1512'); }
    F(d, 0, 22 + buck, 60, 1, '#8e3423'); for (let x = 4; x < 60; x += 7) F(d, x, 24 + buck, 1, 16, '#a33b27'); F(d, 48, 17 + buck, 5, 3, '#22282c'); F(d, 49, 19 + buck, 3, 8, '#3a444a'); F(d, 47, 26 + buck, 7, 2, '#3a444a'); // plaques de renfort, l'ancre
    F(d, 0, 0, 20, 7 + buck, '#e8e2d2'); F(d, 0, 2 + buck, 19, 3, '#38526a', 1, '#ffdf98'); F(d, 20, 0, 1, 7 + buck, '#9a9484'); F(d, 58, 0, 1, 7 + buck, '#c4ccd0'); F(d, 57, 3 + buck, 3, 2, '#fff2c0', 1, '#ffe7a0');
    // Blocs soulevés, fissures, éclats.
    const block = (x, y, w, h, tilt) => { for (let i = 0; i < w; i++) { const Y = y + i * tilt; F(d, x + i, Y, 1, 2, '#ffffff'); F(d, x + i, Y + 2, 1, h, i > w * 0.7 ? '#6f9cbc' : '#9cc4dc'); F(d, x + i, Y + h + 1, 1, 1, '#4d7896'); } };
    F(d, 34, 52, 60, 6, '#123048'); for (let i = 0; i < 9; i++) F(d, 36 + i * 6.5, 52 + R(i) * 5, 4, 1, '#3f7390');
    block(48, 45 + buck, 17, 7, -0.55); block(63, 38 - buck, 13, 8, 0.5); block(76, 48, 18, 5, 0.16); block(30, 56, 20, 5, 0.08); block(56, 58, 24, 5, -0.07);
    for (const [x0, y0, x1, y1] of [[80, 45, 103, 41], [92, 52, 103, 57], [70, 63, 88, 60]]) L(d, x0, y0, x1, y1, '#3f7390');
    for (let i = 0; i < 26; i++) { const u = (t * 1 + R(i)) % 1; F(d, 60 + (R(i * 3) - 0.25) * 44 * u, 44 - Math.sin(u * Math.PI) * (10 + R(i * 5) * 16), i % 4 ? 1 : 2, i % 4 ? 1 : 2, '#ffffff'); }
    for (let i = 0; i < 34; i++) { const u = (t / LOOP + R(i)) % 1; F(d, (R(i * 3) * 130 - u * 14 + 104) % 104, u * (H + 4) - 2, 1, 1, '#ffffff', 1, i % 3 ? '#5a6c80' : '#9fb4c8'); } // la neige
    st.light(59, 5, 62, [1.15, 1.0, 0.7], 1); st.light(72, 48, 48, [1.1, 1.15, 1.2], 1); st.light(90, 60, 40, [0.3, 0.6, 0.55], 1); st.light(8, 4, 26, [0.5, 0.4, 0.25], 1);
    return { HZ: 38, WL: 400, sun: [0, 0, 0], moon: [0, 0, 0] };
  },

  // Options de construction (la glace sert aux deux).
  eco(st, d, t) { // au poste de contrôle : le débitmètre dans le vert, un filet de fioul doré
    st.env = env({ hour: 22.4 });
    panel(d, 0, 0, W, H, '#46565a', 26);
    const pipe = (x, y, w, h, c) => { const S = ramp(c); if (w > h) for (let i = 0; i < h; i++) F(d, x, y + i, w, 1, S[i < h * 0.15 ? 3 : i < h * 0.4 ? 4 : i < h * 0.7 ? 2 : 1]); else for (let i = 0; i < w; i++) F(d, x + i, y, 1, h, S[i < w * 0.15 ? 3 : i < w * 0.4 ? 4 : i < w * 0.7 ? 2 : 1]); };
    const flange = (x, y, w, h) => { F(d, x, y, w, h, '#20282c'); F(d, x + 1, y + 1, w - 2, h - 2, '#8b979d'); F(d, x + 1, y + 1, w - 2, 1, '#c9d2d6'); };
    pipe(0, 6, 72, 7, '#7d8d94'); pipe(69, 6, 9, 16, '#7d8d94'); flange(66, 4, 4, 11); flange(67, 20, 13, 4); pipe(69, 48, 9, 18, '#7d8d94'); flange(67, 46, 13, 4);
    // Le verre de niveau : le filet de fioul, trois fois plus mince que le tuyau.
    F(d, 68, 24, 11, 22, '#20282c'); F(d, 69, 24, 9, 22, '#10181a', 1, '#0d1614'); F(d, 70, 24, 1, 22, '#5a7078', 1, '#22363a'); for (let y = 24; y < 46; y++) F(d, 73 + Math.sin(y * 0.5 + turn(t)) * 0.5, y, 2, 1, '#ffc24a', 1, (y + Math.floor((t / LOOP) * 12)) % 6 ? '#ffb02e' : '#fff0b0'); disc(d, 74, 45, 3, 1, '#ffd87a', '#ffc24a');
    st.light(74, 36, 32, [1.3, 0.8, 0.25], 1);
    // Le cadran de laiton.
    const cx = 34, cy = 36, r = 25; disc(d, cx, cy + 1, r + 2, r + 2, '#1a1410'); disc(d, cx, cy, r + 1, r + 1, '#8a6420'); disc(d, cx - 1, cy - 1, r, r, '#e0b450'); disc(d, cx, cy, r - 2, r - 2, '#6a4c18'); disc(d, cx, cy, r - 3, r - 3, '#f4eeda', '#4a4436');
    for (let a = -2.35; a <= 2.35; a += 0.035) { const k = (a + 2.35) / 4.7, c = k < 0.36 ? ['#2f9e5a', '#1c7a40'] : k < 0.7 ? ['#d8a12a', '#5a4010'] : ['#c2413a', '#541a14']; for (let q = 16; q < 20; q++) F(d, cx + Math.sin(a) * q, cy - Math.cos(a) * q, 1, 1, c[0], 1, c[1]); }
    for (let i = 0; i <= 10; i++) { const a = -2.35 + i * 0.47; for (let q = 12; q < 15; q++) F(d, cx + Math.sin(a) * q, cy - Math.cos(a) * q, 1, 1, '#2b2f33'); }
    const a = -1.62 + Math.sin(turn(t)) * 0.07 + Math.sin(turn(t, 3)) * 0.03; for (let q = -5; q < 17; q += 0.5) { F(d, cx + Math.sin(a) * q, cy - Math.cos(a) * q, q < 12 ? 2 : 1, q < 12 ? 2 : 1, '#1b1f23'); } disc(d, cx, cy, 3, 3, '#1b1f23'); disc(d, cx - 1, cy - 1, 1, 1, '#d8b04a');
    F(d, cx - 5, cy + 9, 11, 5, '#2b2f33'); F(d, cx - 4, cy + 10, 9, 3, '#6affa0', 1, '#2fc870'); // le voyant vert
    disc(d, 94, 34, 8, 8, '#7d1f17'); disc(d, 94, 34, 6, 6, '#20282c'); for (let k = 0; k < 5; k++) L(d, 94, 34, 94 + Math.cos(k * 1.257) * 7, 34 + Math.sin(k * 1.257) * 7, '#c2413a'); disc(d, 94, 34, 2, 2, '#d8705c'); pipe(78, 32, 9, 5, '#7d8d94');
    st.light(30, 10, 60, [1.3, 1.15, 0.85], 0); st.light(cx - 14, cy + 2, 26, [0.15, 0.5, 0.25], 1); st.light(96, 24, 30, [0.6, 0.45, 0.35], 1); return INSIDE;
  },
  moteur(st, d, t) { // la salle des machines : le grand diesel à pleine puissance
    st.env = env({ hour: 22.6 });
    panel(d, 0, 0, W, 58, '#4a4a4c', 17); F(d, 0, 58, W, 8, '#33383b'); F(d, 0, 58, W, 1, '#8b979d'); for (let x = 0; x < W; x += 5) F(d, x, 61, 3, 1, '#50585c');
    for (let i = 0; i < 4; i++) { F(d, 0, 2 + i * 3, W, 2, ['#8b979d', '#a85a2a', '#6d7a80', '#8b979d'][i]); F(d, 0, 2 + i * 3, W, 1, ['#c9d2d6', '#e08a50', '#a9b5ba', '#c9d2d6'][i]); }
    F(d, 30, 30, 74, 28, '#1a2a26'); F(d, 31, 31, 73, 26, '#3f7568'); F(d, 31, 31, 73, 2, '#77ab9c'); F(d, 31, 44, 73, 1, '#2a5248'); F(d, 31, 45, 73, 1, '#5f9688');
    for (let i = 0; i < 5; i++) {
      const x = 34 + i * 14, y = 21 + Math.sin(turn(t, 3) + i * 1.257) * 4; // culbuteurs et têtes de piston
      F(d, x + 3, y - 2, 4, 32 - y, '#dfe5e6'); F(d, x + 3, y - 2, 1, 32 - y, '#ffffff'); F(d, x + 6, y - 2, 1, 32 - y, '#7f8d93'); F(d, x, y - 5, 10, 5, '#20282c'); F(d, x + 1, y - 4, 8, 3, '#b8c2c6'); F(d, x + 1, y - 4, 8, 1, '#f2f6f7');
      F(d, x - 1, 27, 12, 5, '#1a2a26'); F(d, x, 28, 10, 3, '#5f9688');
      const hot = 0.6 + 0.4 * Math.sin(turn(t, 3) + i * 1.257); F(d, x, 35, 10, 7, '#1a2a26'); F(d, x + 1, 36, 8, 5, '#ff9a3c', 1, hot > 0.7 ? '#ffc060' : hot > 0.4 ? '#ff8a2a' : '#c04a10'); F(d, x + 2, 37, 4, 2, '#ffe2a0', 1, hot > 0.6 ? '#fff0c0' : '#ffa040'); st.light(x + 5, 38, 24, [1.35 * hot, 0.6 * hot, 0.15 * hot], 1);
      F(d, x, 48, 10, 7, '#2a5248'); F(d, x + 1, 49, 8, 5, '#4f8678'); for (const [a, b] of [[1, 49], [8, 49], [1, 53], [8, 53]]) F(d, x + a, b, 1, 1, '#c9d2d6');
    }
    const fx = 17, fy = 41, r = 17; disc(d, fx, fy, r, r, '#14181a'); disc(d, fx, fy, r - 1, r - 1, '#8b979d'); disc(d, fx, fy, r - 4, r - 4, '#2b3236'); // le volant
    for (let k = 0; k < 6; k++) { const a = turn(t) + (k / 6) * TAU; for (let q = 3; q < r - 3; q += 0.5) { F(d, fx + Math.cos(a) * q, fy + Math.sin(a) * q, 2, 2, '#a9b5ba'); } } for (let k = 0; k < 30; k++) { const a = turn(t) + (k / 30) * TAU; F(d, fx + Math.cos(a) * (r - 1), fy + Math.sin(a) * (r - 1), 1, 1, '#d8dfe1'); } disc(d, fx, fy, 4, 4, '#c2413a'); disc(d, fx - 1, fy - 1, 1, 1, '#ffb0a0');
    man(d, 92, 64, '#e07b2c', { h: 17, hat: '#e9c13c', face: -1 });
    for (let i = 0; i < 22; i++) { const u = (t / LOOP + R(i)) % 1; if (bay(i, Math.floor(u * 9)) > u - 0.1) F(d, 100 - u * 10 + Math.sin(u * 8 + i) * 3, 28 - u * 26, 2, 2, '#c9ced0', 0.8); } // une bouffée de vapeur
    st.light(17, 22, 40, [0.9, 0.8, 0.65], 0); st.light(74, 4, 60, [0.8, 0.62, 0.4], 0); return INSIDE;
  },
  cales(st, d, t) { // au fond de la cale : le panneau ouvert sur le jour, un conteneur descend
    st.env = env({ hour: 21.8 });
    F(d, 0, 0, W, H, '#38424a');
    const sky = [30, 0, 74, 11]; for (let y = 0; y < H; y++) { const k = Math.max(0, (y - 11) / (H - 11)), a = 30 - k * 30, b = 74 + k * 30; F(d, 0, y, a, 1, y % 6 === 0 ? '#5a6a74' : '#6f808a'); F(d, b, y, W - b, 1, y % 6 === 0 ? '#4a5963' : '#5a6a74'); F(d, a, y, b - a, 1, shade('#4a5862', -0.3 + k * 0.1)); }
    F(d, sky[0], 0, sky[2] - sky[0], sky[3], '#cfe6f2', 1, '#a8d4ec'); F(d, 38, 3, 14, 2, '#ffffff', 1, '#f4fbff'); F(d, 46, 2, 18, 2, '#ffffff', 1, '#f4fbff'); F(d, sky[0] - 1, 10, 46, 3, '#e3b23c'); for (let x = 30; x < 75; x += 5) F(d, x, 10, 2, 3, '#22262b');
    const COL = ['#b2502f', '#3c6788', '#c2953a', '#76405c', '#487a50', '#9c3b38', '#2f5f73', '#d6cfbd'];
    const boxAt = (x, y, w, h, c) => { F(d, x, y, w, h, shade(c, -0.5)); F(d, x + 1, y + 1, w - 2, h - 2, c); F(d, x + 1, y + 1, w - 2, 1, shade(c, 0.35)); for (let a = 3; a < w - 2; a += 3) F(d, x + a, y + 2, 1, h - 3, shade(c, -0.2)); };
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) boxAt(28 + i * 12, 28 + r * 7, 12, 7, shade(COL[(r * 3 + i * 5) % 8], -0.25)); // au fond, déjà rangés
    for (let r = 0; r < 4; r++) { boxAt(-10 + (r === 3 ? 0 : 0), 16 + r * 12, 32, 12, COL[(r * 3 + 1) % 8]); boxAt(82, 28 + r * 12, 32, 12, COL[(r * 5 + 2) % 8]); }
    F(d, 0, 62, W, 4, '#59656c'); F(d, 0, 62, W, 1, '#8b979d');
    const y = 27 + Math.sin(turn(t)) * 2.5; for (const x of [43, 61]) L(d, x, 0, x, y - 4, '#1b1f23'); F(d, 38, y - 5, 28, 2, '#e8b93a'); F(d, 38, y - 5, 28, 1, '#ffe08a'); for (const x of [38, 65]) F(d, x, y - 4, 1, 4, '#8a6a1c'); boxAt(35, y, 34, 14, '#d8643a');
    man(d, 50, 62, '#e07b2c', { h: 11, face: 1 }); F(d, 57, 50, 1, 4, '#e07b2c'); man(d, 28, 63, '#3c6788', { h: 12 });
    for (let i = 0; i < 40; i++) { const u = (t / LOOP + R(i)) % 1, x = 34 + R(i * 3) * 40; F(d, x + (x - 52) * u * 0.4, 12 + u * 48, 1, 1, '#ffffff', 1, '#6a8ea4'); } // la poussière dans le jour
    st.light(52, 4, 72, [1.7, 1.9, 2.1], 0); st.light(52, 12, 44, [0.5, 0.6, 0.7], 1); st.light(10, 22, 30, [0.4, 0.32, 0.2], 1); st.light(96, 34, 30, [0.4, 0.32, 0.2], 1); return INSIDE;
  },
  tirant(st, d, t) { // un petit fond clair : la coque plate passe au-dessus des coraux
    st.env = env({ hour: 10, cover: 0.12, wave: 0.6, glow: 0.5 });
    const WL = 25, s = shipOf('caboteur', { style: 'fine', laden: true, color: '#3c6788', logo: '', name: '', seed: 'lagon', len: 92, wear: 0.1, dmg: 0 }), x0 = 5, bob = Math.sin(turn(t)) * 0.7;
    const SEA = ramp('#3fb8b4'); for (let y = WL; y < H; y++) for (let x = 0; x < W; x++) { const v = (y - WL) / 40 + bay(x, y) * 0.22; F(d, x, y, 1, 1, v < 0.28 ? SEA[4] : v < 0.62 ? SEA[3] : v < 0.95 ? SEA[2] : shade(SEA[2], -0.12)); }
    for (let i = 0; i < 7; i++) for (let y = WL + 1; y < 60; y++) for (let a = 0; a < 5; a++) if (bay(Math.round(a + y * 0.3), y) < 0.5 - (y - WL) * 0.011) F(d, 6 + i * 16 - (y - WL) * 0.4 + a + Math.sin(turn(t) + i * 2) * 1.2, y, 1, 1, '#d8fbf0');
    d.img(s.d, x0, WL + 2 - s.h + Math.round(bob)); // hors de l'eau
    const C = ramp('#b23a2b'); for (let x = x0 + s.stern + 3; x < x0 + s.bow; x++) { const f = (x - x0 - s.stern) / (s.bow - s.stern), h = Math.round(9 * Math.min(1, f < 0.12 ? 0.35 + f * 5.4 : 1, f > 0.94 ? Math.sqrt(Math.max(0, 1 - ((f - 0.94) / 0.06) ** 2)) : 1)); for (let y = 0; y < h; y++) F(d, x, WL + 1 + y + Math.round(bob), 1, 1, y >= h - 1 ? '#5a1a12' : y < 2 ? C[3] : y > h * 0.6 && bay(x, y) < 0.7 ? C[1] : C[2]); }
    F(d, x0 + s.stern - 1, WL + 2, 3, 8, '#7d2318'); F(d, x0 + s.stern + 3, WL + 4, 2, 6, '#e0b450');
    for (let x = 0; x < W; x++) if ((x + Math.floor((t / LOOP) * 24)) % 8 < 5) { const by = x >= x0 + s.stern && x < x0 + s.bow; F(d, x, by ? WL + 1 : WL, 1, 1, by ? '#8fd8cc' : '#eafffb', by ? 0.6 : 1); }
    // Le fond, à quelques pixels de la quille : sable, coraux, herbes, une tortue.
    for (let x = 0; x < W; x++) { const h = 13 + Math.sin(x * 0.11 + 1) * 3.4 + Math.sin(x * 0.31) * 1.2, y = H - h; F(d, x, y, 1, h, '#e6cf96'); F(d, x, y, 1, 1, '#fff2c8'); for (let b = y + 2; b < H; b++) if (R(x * 7 + b * 31) > 0.84) F(d, x, b, 1, 1, '#c9ac70'); }
    const coral = (x, y, h, c) => { for (const [a, k] of [[-0.5, 0.75], [0, 1], [0.55, 0.8], [0.25, 0.6]]) for (let i = 0; i < h * k; i++) { F(d, x + a * i, y - i, 2, 1, c); F(d, x + a * i, y - i, 1, 1, shade(c, 0.35)); } F(d, x - 1, y, 4, 2, shade(c, -0.25)); };
    coral(12, 57, 11, '#e0567a'); coral(30, 56, 7, '#f08a3c'); coral(60, 55, 10, '#8e5ac8'); coral(82, 57, 9, '#e0567a'); coral(95, 58, 13, '#f08a3c');
    for (let i = 0; i < 12; i++) { const x = (i > 6 ? 62 : 20) + i * 1.4; for (let k = 0; k < 6 + R(i) * 4; k++) F(d, x + Math.sin(k * 0.6 + turn(t) + i) * k * 0.2, 57 - k, 1, 1, k % 3 ? '#2f8a5a' : '#58b87c'); }
    const tx = 44 + Math.sin(turn(t)) * 3, ty = 45, up = Math.round(Math.sin(turn(t, 2)) * 1.5); disc(d, tx, ty, 6, 3, '#4a7a3a'); F(d, tx - 4, ty - 3, 8, 1, '#8ab860'); F(d, tx - 2, ty - 1, 2, 2, '#6a9a4a'); F(d, tx + 2, ty - 1, 2, 2, '#6a9a4a'); F(d, tx - 5, ty + 3, 11, 1, '#d8c88a'); F(d, tx + 6, ty - 1, 4, 3, '#9ac070'); F(d, tx + 8, ty - 1, 1, 1, '#1b1f23'); F(d, tx + 1, ty + 3 + up, 5, 2, '#7aa858'); F(d, tx - 6, ty + 2 - up, 3, 2, '#7aa858');
    for (let i = 0; i < 6; i++) { const x = 78 + i * 4 + Math.sin(turn(t) + i) * 1.5, y = 41 + (i % 3) * 3; F(d, x, y, 3, 1, i % 2 ? '#ffd24a' : '#ff8a5a'); F(d, x - 1, y, 1, 1, '#ffffff'); }
    return { HZ: 22, WL: 400, sun: [88, 6, 5], moon: [0, 0, 0] };
  },
  electrique(st, d, t) { // de nuit, le câble de quai recharge le navire
    st.env = env({ hour: 21.2, cover: 0.1, wave: 0.8 });
    for (const [x, y, k, sp] of [[88, 32, 15, 1], [70, 35, 10, -1], [99, 35, 9, 1]]) { F(d, x, y - k, 1, k + 8, '#c9d2d6', 0.86); for (let b = 0; b < 3; b++) { const a = turn(t) * sp / 3 * 1 + (b / 3) * TAU; for (let q = 1; q < k * 0.75; q += 0.5) F(d, x + Math.cos(a) * q, y - k + Math.sin(a) * q, 1, 1, '#eef2f3', 0.86); } F(d, x, y - k, 1, 1, '#ff5a4a', 0.9, Math.sin(turn(t, 2)) > 0 ? '#ff4a3a' : '#5a1a14'); }
    F(d, 0, 54, W, 12, '#5d6366'); F(d, 0, 54, W, 1, '#a9b0b3'); F(d, 0, 57, W, 1, '#e3b23c'); for (let x = 0; x < W; x += 8) F(d, x, 57, 4, 1, '#22262b');
    for (let y = 0; y < 54; y++) { const x = 47 - Math.max(0, y - 34) * 0.35; F(d, 0, y, x, 1, y < 8 ? '#2f8f88' : y > 44 ? '#1f5f64' : '#e6e8e2'); F(d, x, y, 1, 1, '#141c20'); } F(d, 0, 8, 47, 1, '#1b2a2c'); for (let x = 9; x < 46; x += 12) F(d, x, 9, 1, 35, '#c3c7c0'); F(d, 0, 26, 45, 1, '#c3c7c0');
    F(d, 5, 13, 16, 10, '#16302e'); [[15, 2], [14, 2], [13, 2], [11, 6], [13, 3], [13, 2], [12, 2], [11, 2]].forEach(([x, w], i) => F(d, x, 14 + i, w, 1, '#7dffd0', 1, '#4affc0')); // l'éclair sur la coque
    disc(d, 32, 34, 10, 10, '#141c20'); disc(d, 32, 34, 9, 9, '#8b979d'); disc(d, 32, 34, 7, 7, '#20282c'); disc(d, 32, 34, 6, 6, '#0f5a78', '#1a9ac8'); // la prise
    F(d, 33, 28, 15, 12, '#141c20'); F(d, 34, 29, 13, 10, '#e07b2c'); F(d, 34, 29, 13, 2, '#ffb070'); F(d, 34, 37, 13, 2, '#8a451a'); F(d, 37, 31, 2, 6, '#22262b'); F(d, 41, 31, 2, 6, '#22262b'); F(d, 48, 31, 3, 6, '#22262b');
    const at = (k) => [51 + k * 27, 34 + Math.sin(k * Math.PI) * 17 + k * 8]; for (let k = 0; k <= 1; k += 0.008) { const [x, y] = at(k); F(d, x, y - 1, 2, 4, '#141c20'); F(d, x, y, 2, 2, '#3a444a'); } // le câble et ses impulsions
    for (let i = 0; i < 5; i++) { const u = 1 - ((t / LOOP + i / 5) % 1), [x, y] = at(u); F(d, x - 1, y - 1, 4, 4, '#aef4ff', 1, '#8af0ff'); st.light(x, y, 13, [0.3, 0.95, 1.25], 1); }
    F(d, 77, 20, 17, 36, '#141c20'); F(d, 78, 21, 15, 34, '#dfe5e6'); F(d, 78, 21, 2, 34, '#ffffff'); F(d, 91, 21, 2, 34, '#9aa7ad'); F(d, 81, 24, 9, 12, '#10201e'); const n = 1 + Math.floor((t / LOOP) * 4.99); for (let i = 0; i < 5; i++) F(d, 82, 33 - i * 2, 7, 1, '#5affa0', 1, i < n ? '#4affa0' : '#0f3a26'); F(d, 80, 40, 11, 5, '#2f8f88'); F(d, 76, 18, 19, 3, '#2f8f88'); F(d, 76, 18, 19, 1, '#7dd8cc');
    st.light(36, 34, 40, [0.45, 1.15, 1.45], 1); st.light(85, 14, 40, [1.0, 0.95, 0.8], 0); st.light(85, 30, 24, [0.2, 0.75, 0.45], 1); st.light(62, 52, 26, [0.5, 0.5, 0.5], 1); return { HZ: 40, WL: 42, sun: [0, 0, 0], moon: [0, 0, 0] };
  },
};

let stage = null;
// Une image, à l'instant t de la boucle : { W, H, data } en PNG.
export function render(name, t, co, dpr, set = { SCENES, W, H }) {
  stage ||= new Stage(document.createElement('canvas'));
  const [w, h] = set.size ? set.size(name) : [set.W, set.H];
  stage.fit({ clientWidth: w / dpr, clientHeight: h / dpr }, w);
  stage.t = 20 + (1 - Math.cos(turn(t))) / 2; stage.cam = 0; // la mer va et vient : la boucle se referme sans saut
  stage.env = env({}); stage.begin();
  const o = set.SCENES[name](stage, stage.scene, t, co);
  stage.end(o);
  return stage.canvas.toDataURL('image/png');
}
