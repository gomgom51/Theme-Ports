// Les emblèmes des gangs : un par pays. Dessinés sur une grille de 64, puis réduits en vrais pixels (aucun bord flou), en couleurs, en encre
// (tatouage), en métal (bague, statuette) ou en pierre. Pour les films de la quatrième étoile.
import { keep, sheet } from './bigfilm.js';

// Un crayon par emblème. P : polygone, S : le même et son reflet (axe x = 32), O : disque, N : anneau, L : trait épais le long de points.
// Rôles : b le corps, s l'ombre, l la lumière, a la seconde couleur, k le creux (à l'encre : la peau), i un trait noir posé sur du clair.
const pen = (q, C) => {
  const ink = (r) => { q.globalCompositeOperation = C[r] ? 'source-over' : 'destination-out'; q.fillStyle = q.strokeStyle = C[r] || '#000'; };
  const P = (r, p) => { ink(r); q.beginPath(); p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.fill(); };
  const O = (r, x, y, a, b = a) => { ink(r); q.beginPath(); q.ellipse(x, y, a, b, 0, 0, 7); q.fill(); };
  const L = (r, p, w) => { ink(r); q.lineWidth = w; q.lineCap = 'round'; q.lineJoin = 'round'; q.beginPath(); p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.stroke(); };
  return { P, O, L, S: (r, p) => { P(r, p); P(r, p.map(([x, y]) => [64 - x, y])); }, N: (r, x, y, a, b, w, turn = 0) => { ink(r); q.lineWidth = w; q.beginPath(); q.ellipse(x, y, a, b, turn, 0, 7); q.stroke(); }, SO: (r, x, y, a, b) => { O(r, x, y, a, b); O(r, 64 - x, y, a, b); }, SL: (r, p, w) => { L(r, p, w); L(r, p.map(([x, y]) => [64 - x, y]), w); } };
};
const curve = (f, a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n));

const DRAW = {
  // ---------- Corée du Nord : ce qui retient, ce qui soumet ----------
  anchor({ P, L, N }) { // la vieille ancre du capitaine, seule
    N('a', 32, 9, 4.6, 4.6, 3); L('a', [[32, 14], [32, 57]], 5); L('a', [[20, 19], [44, 19]], 4.4); L('a', curve((u) => [32 + Math.cos(u) * 21, 37 + Math.sin(u) * 20], 0.12, Math.PI - 0.12), 5); P('a', [[5, 42], [11, 31], [19, 41]]); P('a', [[59, 42], [53, 31], [45, 41]]);
  },
  coil({ P, O, L, N }) { // le serpent d'eau serre l'ancre : elle ne bougera plus
    DRAW.anchor({ P, L, N });
    const back = (y) => L('s', curve((u) => [32 - Math.cos(u) * 9, y + u / Math.PI * 5 - 0.5], 0.2, Math.PI - 0.2), 4), front = (y, w) => { L('k', curve((u) => [32 + Math.cos(u) * 10, y + u / Math.PI * 6], 0, Math.PI), w + 3); L('b', curve((u) => [32 + Math.cos(u) * 10, y + u / Math.PI * 6], 0, Math.PI), w); L('l', curve((u) => [32 + Math.cos(u) * 9, y - 1.4 + u / Math.PI * 6], 0.5, Math.PI - 0.7), 1.4); };
    back(27); back(38); front(23, 7); front(34, 7.4); front(45, 6.4); L('b', curve((u) => [22 - u * 8, 51 + Math.sin(u * 3) * 3], 0, 1.6), 4.4); // la queue
    L('k', [[42, 23], [48, 17], [46, 9], [39, 6]], 10); L('b', [[42, 23], [48, 17], [46, 9]], 7.4); P('k', [[50, 3], [36, -1], [22, 6], [23, 11], [30, 12], [36, 16], [50, 14]]); P('b', [[49, 4], [37, 1], [24, 6], [30, 8.4], [38, 9], [32, 11], [37, 14], [49, 13]]); P('l', [[37, 2.2], [27, 5.6], [36, 5]]); O('k', 38, 5.6, 1.7); P('l', [[27, 7], [30, 8], [28.4, 11.4]]); // la tête, le croc
  },
  goblin({ S, P, O, SO, N, SL }) { // le masque des portes : il garde, et tient la chaîne entre ses crocs
    S('l', [[24, 15], [15, 13], [11, 2], [19, 7], [28, 12]]); P('b', [[32, 11], [24, 11], [15, 15], [8, 13], [11, 21], [4, 23], [10, 29], [4, 35], [11, 38], [12, 47], [20, 55], [32, 58], [44, 55], [52, 47], [53, 38], [60, 35], [54, 29], [60, 23], [53, 21], [56, 13], [49, 15], [40, 11]]);
    S('s', [[8, 13], [11, 21], [4, 23], [10, 29], [4, 35], [11, 38], [16, 34], [15, 22]]); S('k', [[31, 24], [16, 15], [13, 20], [28, 29]]); SO('l', 22, 28.5, 5.4, 4.8); SO('i', 23.6, 28.8, 2.3, 2.6); P('l', [[28.6, 27], [35.4, 27], [40, 37], [24, 37]]); SO('i', 28, 36, 1.8, 1.4);
    P('k', [[11, 39], [53, 39], [50, 52], [32, 55], [14, 52]]); P('i', [[12, 40], [52, 40], [49, 51], [32, 54], [15, 51]]); for (let i = 0; i < 6; i++) P('l', [[20.4 + i * 4, 40], [23.6 + i * 4, 40], [22 + i * 4, 43.4]]); S('l', [[13, 40], [19, 40], [17, 49]]); S('l', [[21, 53], [26, 53.6], [22.4, 44.5]]);
    for (const [x, y, u] of [[32, 47.4, 0], [24.6, 47.6, 0], [39.4, 47.6, 0], [16.4, 49, 0.5], [47.6, 49, -0.5], [10.8, 53, 1.2], [53.2, 53, -1.2], [9.6, 58.6, 1.5], [54.4, 58.6, -1.5]]) { N('k', x, y, 4.4, 2.6, 4, u); N('a', x, y, 4.2, 2.3, 1.9, u); }
  },
  fist({ P, O, N, L }) { // le poing : ce qu'il tient ne passe pas
    for (const [x, y, w] of [[27, 4, 1], [27, 12, 0], [27, 52, 0], [27, 60, 1]]) N('a', x, y, w ? 3.6 : 2, 5, 2.6);
    P('s', [[42, 22], [63, 26], [63, 48], [42, 46]]); P('l', [[56, 23], [60, 23], [60, 50], [56, 50]]); P('b', [[16, 17], [40, 15], [48, 20], [48, 46], [40, 50], [18, 50]]);
    for (let i = 0; i < 4; i++) { const y = 18 + i * 8, x = [12, 9, 10, 14][i]; L('k', [[x + 3, y + 4], [36, y + 4]], 8.6); L('b', [[x + 3, y + 4], [35, y + 4]], 6.4); L('l', [[x + 3, y + 2.4], [28, y + 2.4]], 1.3); } P('k', [[22, 13], [39, 16], [42, 25], [38, 30], [22, 22]]); L('b', [[43, 21], [36, 19], [25, 17.4]], 7); L('l', [[38, 17], [26, 15.4]], 1.3);
  },
  // ---------- Russie : le loup ----------
  wolf({ S, P, SO }) { // de face, gueule fermée
    P('b', [[32, 17], [24, 13], [13, 1], [10, 16], [11, 26], [3, 36], [11, 37], [7, 46], [16, 46], [20, 54], [27, 58], [32, 63], [37, 58], [44, 54], [48, 46], [57, 46], [53, 37], [61, 36], [53, 26], [54, 16], [51, 1], [40, 13]]); S('s', [[13, 1], [10, 16], [11, 26], [3, 36], [11, 37], [7, 46], [16, 46], [20, 54], [23, 45], [16, 33], [18, 20]]); S('k', [[14, 6], [13, 16], [20, 17], [20, 13]]);
    S('l', [[32, 20], [27, 24], [28, 36], [25, 45], [32, 47]]); S('k', [[28.6, 31], [15, 24.6], [17, 31.6], [23, 34.4]]); S('a', [[27, 30.6], [18.6, 26.8], [20.4, 31.2], [24, 32.6]]); S('l', [[24, 47], [18, 40], [20, 50], [28, 56]]); P('i', [[25.4, 44], [38.6, 44], [35, 50.4], [32, 52], [29, 50.4]]); P('i', [[31, 50], [33, 50], [33, 56], [41, 53], [38, 56.6], [32, 59.4], [26, 56.6], [23, 53], [31, 56]]); SO('l', 28.4, 45.4, 1, 0.7);
  },
  howl({ P, O }) { // de profil, les crocs
    P('b', [[2, 30], [7, 25], [21, 21], [27, 12], [30, 1], [38, 10], [43, 3], [45, 15], [54, 25], [62, 42], [55, 41], [59, 52], [50, 49], [51, 60], [42, 54], [36, 62], [31, 52], [20, 51], [9, 47], [12, 44], [24, 43], [27, 38], [17, 37], [6, 36]]); P('s', [[45, 15], [54, 25], [62, 42], [55, 41], [59, 52], [50, 49], [51, 60], [42, 54], [36, 62], [31, 52], [38, 42], [40, 28]]); P('k', [[31, 6], [29, 15], [35, 13]]); P('l', [[8, 26.4], [21, 23], [28, 25], [18, 30], [6, 30.4]]);
    P('k', [[22, 27], [33, 23], [31, 29], [25, 30]]); P('a', [[25, 27.4], [31, 25], [29.6, 28.4]]); O('k', 4.6, 28.6, 2.6, 2); for (const [x, y, h] of [[9, 36, 6], [14, 37, 4], [19, 37, 4]]) P('l', [[x, y - 0.6], [x + 3.6, y], [x + 1.6, y + h]]); for (const [x, y, h] of [[13, 44.6, 5], [18, 44, 3.6]]) P('l', [[x, y], [x + 3.4, y], [x + 1.4, y - h]]);
  },
  // ---------- Iran : la voile du boutre ----------
  dhow({ P, L }) { // le boutre entier, ses deux voiles, la houle
    P('a', [[34, 4], [38, 3], [40, 46], [36, 46]]); P('l', [[38, 5], [7, 36], [35, 43]]); P('s', [[38, 5], [22, 39.6], [35, 43]]); L('a', [[41, 1], [5, 38]], 2.4); P('l', [[57, 16], [42, 37], [55, 42]]); P('s', [[57, 16], [50, 40], [55, 42]]); L('a', [[59, 13], [41, 38]], 2); P('b', [[1, 40], [14, 46], [50, 46], [63, 36], [58, 50], [50, 56], [16, 56], [8, 50]]); L('l', [[9, 47], [17, 49.4], [49, 49.4], [57, 44]], 1.4); L('a', curve((u) => [u, 60.4 + Math.sin(u * 0.7) * 1.4], 4, 60), 2.2);
  },
  blade({ P, L }) { // une seule voile, courbe comme un sabre
    const front = (u) => [8 + 50 * u ** 1.5, 46 - 46 * u ** 0.72], rear = (u) => [34 + 24 * u ** 2.1, 46 - 46 * u]; P('b', [...curve(front, 0, 1), ...curve((u) => rear(1 - u), 0, 1)]); P('s', [...curve((u) => rear(1 - u), 0, 1), ...curve((u) => [34 - 9 * (1 - u) + 24 * u ** 1.6, 46 - 46 * u], 0, 1)]); L('l', curve((u) => { const [x, y] = front(u); return [x + 2.6, y + 2]; }, 0.05, 0.9), 1.8);
    P('a', [[2, 44], [13, 50], [51, 50], [62, 41], [57, 54], [49, 59], [16, 59], [8, 54]]); L('l', [[9, 51], [17, 53], [49, 53], [56, 48]], 1.4);
  },
  // ---------- Venezuela : le soleil d'avant Colomb ----------
  sun({ P, O, L, N }) { // comme sur les roches gravées : double contour, yeux ronds, sourcils et nez d'un trait
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), n = (r, e) => [32 + c * r - s * e, 32 + s * r + c * e]; if (i % 2) { L('b', [n(19, 0), n(24.4, 0)], 3); L('b', curve((u) => n(27.4 - Math.cos(u) * (3.4 - u * 0.3), Math.sin(u) * (3.4 - u * 0.3)), 0, 5, 20), 2); } else { P('b', [n(19, 5), n(32, 0), n(19, -5)]); P('l', [n(20, 2), n(28.6, 0), n(20, -1)]); } }
    O('k', 32, 32, 21.6); O('b', 32, 32, 20.4); O('k', 32, 32, 17); O('a', 32, 32, 15.6); for (const e of [-1, 1]) { O('k', 32 + e * 6.8, 30, 4.4); O('l', 32 + e * 6.8, 30, 2.9); O('i', 32 + e * 6.8, 30, 1.4); L('k', [[32, 23.4], [32 + e * 11, 22.6]], 2.4); } L('k', [[32, 23], [32, 35]], 2.6); L('k', [[25, 40.6], [39, 40.6]], 2.6); for (const x of [28.4, 32, 35.6]) L('k', [[x, 38.8], [x, 42.4]], 1.2);
  },
  jaguar({ P, S, O, SO, SL, L }) { // le jaguar dans le soleil
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), n = (r, e) => [32 + c * r - s * e, 32 + s * r + c * e], z = i % 2 ? 28 : 32; P('b', [n(20, 4.4), n(z, 0), n(20, -4.4)]); } O('k', 32, 32, 22.6); O('b', 32, 32, 21.4); O('k', 32, 32, 19); SO('a', 20.6, 21.6, 5, 5); SO('k', 20.8, 21.8, 2.4, 2.4);
    P('a', [[32, 18], [24, 18.6], [17, 26], [16, 35], [21, 43], [27, 48], [32, 49], [37, 48], [43, 43], [48, 35], [47, 26], [40, 18.6]]); S('k', [[29.4, 31], [19.6, 26.4], [21, 31.6], [25.4, 33.6]]); S('l', [[27.6, 30.8], [22, 28.2], [23.2, 31], [25.6, 32]]); P('l', [[28.6, 30], [35.4, 30], [37.6, 37], [44, 40], [38, 47], [26, 47], [20, 40], [26.4, 37]]); SO('i', 25.4, 31, 0.9, 1); P('i', [[28, 35.6], [36, 35.6], [32, 39.4]]); P('i', [[31.2, 38], [32.8, 38], [32.8, 40], [40, 41.4], [37, 46.4], [27, 46.4], [24, 41.4], [31.2, 40]]); S('l', [[26.4, 41], [29.6, 41], [28, 45.4]]);
    SO('k', 27.4, 21.6, 1.3, 1.6); O('k', 32, 23.6, 1.1, 2); SO('k', 19.4, 35, 1.2, 1.2); SO('k', 24, 24, 1.1, 1.1);
  },
};
const TONES = { anchor: { b: '#b8c2cc', s: '#8c98a4', l: '#ffffff', a: '#b8c2cc' },
  coil: { b: '#3f9468', s: '#1f5a40', l: '#c8f0b0', a: '#b8c2cc' }, goblin: { b: '#c83a2c', s: '#7c1c1c', l: '#ffe2a0', a: '#c8d0d8' }, fist: { b: '#d8a070', s: '#5a6a50', l: '#ffe0b8', a: '#b8c2cc' }, wolf: { b: '#a8b4c4', s: '#5c6a80', l: '#eef4fa', a: '#5fd0ff' }, howl: { b: '#a8b4c4', s: '#5c6a80', l: '#eef4fa', a: '#5fd0ff' },
  dhow: { b: '#8a4a2a', s: '#d8b070', l: '#f8e6b4', a: '#2f9aa8' }, blade: { b: '#f0d8a0', s: '#c09048', l: '#fffbe6', a: '#1f7a86' }, sun: { b: '#d8382a', s: '#8a1c1c', l: '#ffe070', a: '#f2a02c' }, jaguar: { b: '#d8382a', s: '#8a1c1c', l: '#fff0b8', a: '#f2a02c' } };
const LOOKS = { gold: { b: '#e8b038', s: '#a06a18', l: '#fff2b0', a: '#c88a24', k: '#5a3408' }, silver: { b: '#b4bec8', s: '#6c7884', l: '#ffffff', a: '#8c98a4', k: '#28303c' }, bronze: { b: '#a8743a', s: '#6a4420', l: '#e8c07c', a: '#8a5a2c', k: '#2c1a0c' }, blood: { b: '#c01c28', s: '#7c0f1c', l: '#ff6a62', a: '#a01622', k: '#3a060c' }, tattoo: { b: '#22304a', s: '#22304a', a: '#7890a0' }, fresh: { b: '#c84a48', s: '#c84a48', a: '#7890a0' }, paint: { b: '#d8382a', s: '#d8382a', a: '#d8382a' } };
const paletteOf = (name, look) => { const C = look === 'colour' ? { ...TONES[name], k: '#14101a' } : LOOKS[look] || { b: look, s: look, a: look }; return { ...C, a: look === 'silver' && TONES[name].a === '#5fd0ff' ? '#5fd0ff' : C.a, i: C.k || C.b }; };
// L'emblème en pixels, n de côté. look : colour, un des LOOKS, ou une couleur d'encre. line : le contour noir.
export const EMBLEM = { KP: 'coil', RU: 'wolf', IR: 'blade', VE: 'sun' }; // l'emblème de chaque pays
export const mark = (name, n, look = 'colour', line = look === 'colour' ? 1 : 0) => keep(`mk${name}|${n}|${look}|${line}`, () => {
  const m = line + 1, N = n + m * 2, big = sheet(N * 4, N * 4, (q) => { q.imageSmoothingEnabled = true; q.translate(m * 4, m * 4); q.scale(n / 16, n / 16); DRAW[name](pen(q, paletteOf(name, look))); }), src = big.getContext('2d').getImageData(0, 0, N * 4, N * 4).data;
  return sheet(N, N, (q) => { const out = q.createImageData(N, N), D = out.data, on = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0; const c = {}; for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) { const i = ((y * 4 + v) * N * 4 + x * 4 + u) * 4; if (src[i + 3] < 128) continue; a++; const k = src[i] >> 2 << 16 | src[i + 1] >> 2 << 8 | src[i + 2] >> 2; (c[k] ||= [0, src[i], src[i + 1], src[i + 2]])[0]++; } if (a < 8) continue; const w = Object.values(c).sort((p, r) => r[0] - p[0])[0], j = (y * N + x) * 4; on[y * N + x] = 1; D[j] = w[1]; D[j + 1] = w[2]; D[j + 2] = w[3]; D[j + 3] = 255; }
    if (line) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (on[y * N + x]) continue; let hit = false; for (let v = -line; v <= line && !hit; v++) for (let u = -line; u <= line && !hit; u++) hit = u * u + v * v <= line * line + 0.5 && on[(y + v) * N + x + u] === 1 && x + u >= 0 && x + u < N; if (hit) { const j = (y * N + x) * 4; D[j] = 14; D[j + 1] = 10; D[j + 2] = 18; D[j + 3] = 255; } }
    q.putImageData(out, 0, 0); });
});
export const stamp = (g, name, x, y, n, look, line) => { const S = mark(name, Math.round(n), look, line); g.drawImage(S, Math.round(x - S.width / 2), Math.round(y - S.height / 2)); };
// Le sang qui coule sur la statuette : k de 0 à 1, depuis la pointe de la voile, le long du bord.
const topsOf = (name, n) => keep(`mk-top${name}|${n}`, () => { const S = mark(name, n, 'bronze', 1), D = S.getContext('2d').getImageData(0, 0, S.width, S.height).data; return Array.from({ length: S.width }, (_, x) => { for (let y = 0; y < S.height; y++) if (D[(y * S.width + x) * 4 + 3]) return y; return -1; }); });
export function bleed(g, name, x, y, n, k) {
  if (k <= 0) return; const B = mark(name, n, 'blood', 1), T = topsOf(name, n), x0 = Math.round(x - B.width / 2), y0 = Math.round(y - B.height / 2), tip = T.indexOf(Math.min(...T.filter((v) => v >= 0)));
  for (let i = 0; i < B.width; i++) { const d = Math.abs(i - tip) / (n * 0.62), q = Math.max(0, Math.min(1, k * 1.5 - d)); if (!q || T[i] < 0 || T[i] > n * 0.64) continue; const len = Math.round(q * n * (0.12 + ((i >> 2) * 7 % 11) / 11 * 0.5)); g.drawImage(B, i, T[i], 1, len, x0 + i, y0 + T[i], 1, len); }
}
