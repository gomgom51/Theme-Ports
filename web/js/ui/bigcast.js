// La troupe et les plans des films en grand écran (bigfleet.js, bigstore.js…) : le port et le quai, le capitaine, Augustin, le
// banquier, les marins, la mouette ; le cordage ; le recul d'un plan serré à un plan large. Boîte à outils de base : bigfilm.js.
import { R, hash, puff } from './pixel.js';
import { keep, sheet, GW, lite, dark, DAYCLOUD, GOLDCLOUD, grad, bank, calm, GH, human, SKINS, smooth, span, oval, shine } from './bigfilm.js';

export const step = (t, on = true, v = 8) => (on ? 1 + Math.floor(t * v) % 2 : 0);
export const SKY = { day: ['#3f8cc8', '#74b2de', '#aed6ea', '#f0ecd4'], dawn: ['#3c4a7c', '#8a7ca4', '#e0a48c', '#fbdca4'], dusk: ['#2c2a58', '#6c3f70', '#c8625c', '#f8b868'], grey: ['#6c7c8a', '#8c9aa4', '#b0b8bc', '#d4d6cc'] };
export const WATER = { day: [['#5fb4cc', '#3a8cae', '#24688c'], ['#e4fafc', '#8ccfe0']], dawn: [['#e0a894', '#8c84a4', '#4c5880'], ['#fff0d0', '#c8a8b0']], dusk: [['#e08a64', '#84507a', '#3c3258'], ['#ffd890', '#b8688c']], grey: [['#90a4ac', '#647c88', '#425864'], ['#dce6e8', '#9cb0b8']] };
export const far = (mood) => keep(`fl-far${mood}`, () => sheet(GW + 40, 90, (q) => {
  const T = { day: ['#9cc0c8', '#7aa49c', '#e8dcc4'], dawn: ['#a48ca8', '#7c6c90', '#d8a89c'], dusk: ['#6c4a70', '#4c3458', '#a45c64'], grey: ['#98a8b0', '#788a90', '#b8bcb8'] }[mood];
  for (let x = 0; x < GW + 40; x += 2) { const h = 26 + Math.sin(x / 71) * 14 + Math.sin(x / 23 + 2) * 5; R(q, x, 90 - h, 2, h, T[0]); const h2 = 12 + Math.sin(x / 47 + 1) * 8; R(q, x, 90 - h2, 2, h2, T[1]); }
  for (let i = 0; i < 46; i++) { const x = hash(i, 71) % (GW + 30), w = 9 + hash(i, 72) % 12, h = 8 + hash(i, 73) % 16, c = [T[2], lite(T[2], 0.3), dark(T[2], 0.85)][i % 3]; R(q, x, 90 - h, w, h, c); R(q, x - 1, 90 - h - 2, w + 2, 2, dark('#a8543c', mood === 'day' ? 0.95 : 0.7)); for (let a = 2; a < w - 2; a += 4) for (let b = 3; b < h - 3; b += 5) R(q, x + a, 90 - h + b, 2, 3, mood === 'dusk' ? '#ffd27a' : dark(T[2], 0.6)); }
}));
export function harbour(g, t, mood, y = 196) {
  const [cols, rip] = WATER[mood], C = { day: DAYCLOUD, dawn: GOLDCLOUD, dusk: GOLDCLOUD, grey: ['#dfe4e6', '#b4bec4', '#8c9aa2', '#74828c'] }[mood];
  g.drawImage(grad(SKY[mood], GW, y), 0, 0); g.drawImage(bank(501, 430, 74, C, { below: mood !== 'day' && mood !== 'grey' }), Math.round(-60 - t * 3), 14); g.drawImage(bank(503, 360, 56, C, { below: mood !== 'day' && mood !== 'grey' }), Math.round(330 - t * 2.4), 50);
  g.drawImage(far(mood), -20, y - 90); calm(g, t, y, GH, cols, rip, 130);
}
// Le quai devant nous : la bordure de pierre, les pavés.
export function quay(g, y, mood = 'day') {
  const C = { day: ['#b4a894', '#94887a', '#6c645c', '#ddd2ba'], dawn: ['#a08c94', '#7c6c7c', '#54485c', '#e4b8a0'], dusk: ['#8c6470', '#684a60', '#443048', '#e89c78'], grey: ['#949898', '#787c7e', '#585c60', '#c0c4c0'] }[mood];
  g.drawImage(keep(`fl-quay${mood}${y}`, () => sheet(GW, GH - y, (q, w, h) => { q.drawImage(grad(C.slice(0, 3), w, h), 0, 0); R(q, 0, 0, w, 4, C[3]); R(q, 0, 4, w, 2, C[2]); for (let r = 0, yy = 12; yy < h; r++, yy += 8 + r * 2) { R(q, 0, yy, w, 1, C[2]); for (let x = (r % 2) * 20 - 10; x < w; x += 38 + r * 8) R(q, x, yy, 1, 8 + r * 2, C[2]); } for (let i = 0; i < 60; i++) R(q, hash(i, 81) % w, 8 + hash(i, 82) % (h - 8), 4 + i % 12, 1, i % 2 ? C[0] : C[3]); })), 0, y);
}
// Une mouette posée, de profil (d : 1 vers la droite) : paint, sa bande de peinture ; cry : le bec ouvert ; wide : l'œil rond.
export function perched(g, x, y, s, { d = 1, paint = null, k = 1, cry = 0, wide = 0, blink = false, flap = 0 } = {}) {
  const P = (a, b, w, h, c) => R(g, d > 0 ? x + a * s : x - (a + w) * s, y + b * s, w * s, h * s, c), body = (c, lo) => { P(-6, -9, 11, 5, c); P(-7, -8, 13, 3, c); P(-5, -5, 9, 1, lo); };
  P(-1, -4, 1, 4, '#e8962c'); P(2, -4, 1, 4, '#e8962c'); P(-1, -1, 3, 1, '#e8962c'); P(2, -1, 3, 1, '#e8962c'); body('#fbfaf4', '#c8ccd0'); P(2, -14, 5, 6, '#fbfaf4'); P(3, -15, 3, 1, '#fbfaf4');
  if (flap) { P(-6, -9 - 5 * flap, 7, 5 * flap, '#aab4bc'); P(-8, -9 - 5 * flap, 3, 2, '#2c3036'); } else { P(-8, -9, 9, 3, '#aab4bc'); P(-11, -8, 4, 2, '#2c3036'); }
  if (paint) { const w = 9 * k; P(-6, -9, w, 5, paint); P(-6, -9, w, 1, lite(paint, 0.35)); P(-5, -5, w * 0.8, 1, dark(paint, 0.7)); if (k > 0.6) { P(-3, -4, 1, 2, paint); P(1, -4, 1, 1, paint); } }
  if (wide) { P(4, -13, 2, 2, '#ffffff'); P(5, -13, 1, 1, '#14161c'); } else P(4, -12, 1, blink ? 0.4 : 1, '#14161c');
  P(7, -11 - (cry ? 1 : 0), 3, 1, '#f0a830'); P(9, -11 - (cry ? 1 : 0), 1, 1, '#c8402e'); if (cry) P(7, -9, 3, 1, '#f0a830');
}
export const COAT = '#1d2f55'; // le capitaine : le même dans tous les films
export const captain = (g, x, y, s, p = {}) => human(g, x, y, { s, k: 2, coat: COAT, legs: '#141c30', hat: 'officer', beard: '#c8c4bc', hair: '#b8b4ac', ...p });
// Augustin, le courtier, comme sur son portrait (tools/portraits/people/augustin.mjs) : melon gris à ruban lie-de-vin, bord relevé,
// lunettes noires à verres clairs, yeux bleus, grosse moustache blanche, nœud papillon lie-de-vin, costume gris.
export function augustin(g, x, y, s, p = {}) {
  const WH = '#f2eee2', RED = '#7a2236', HAT = '#454955', INK = '#1a1c24';
  human(g, x, y, { s, k: 0, coat: '#444a56', legs: '#2a2e35', hat: 'bare', hair: SKINS[0], ...p }); const P = (a, b, w, h, c) => R(g, Math.round(x) + a * s, Math.round(y) + b * s, w * s, h * s, c);
  P(-1, -17, 3, 6, WH); P(-1, -17, 1, 6, '#d0ccc4'); P(-2, -17.2, 1.8, 2, RED); P(1.2, -17.2, 1.8, 2, RED); P(-0.2, -16.8, 1.4, 1.2, '#501424'); P(-2, -17.2, 1.8, 0.5, '#a83a50'); P(1.2, -17.2, 1.8, 0.5, '#a83a50');
  P(-3, -23.4, 1, 3, WH); P(3, -23.4, 1, 3, WH); P(-2, -20.4, 0.8, 0.8, '#e09a84'); P(2.4, -20.4, 0.8, 0.8, '#e09a84'); P(-0.8, -28.8, 2.8, 0.8, HAT); P(-1.8, -28.2, 4.8, 1, HAT); P(-2.5, -27.4, 6.2, 2.4, HAT); P(-1.7, -27.8, 1.2, 1.8, '#6c7280'); P(-2.5, -25.4, 6.2, 1.3, RED); P(-4.2, -24.2, 9.6, 1, INK); P(-4.9, -24.8, 1.4, 1, INK); P(4.7, -24.8, 1.4, 1, INK);
  for (const e of [-2, 0.9]) { P(e, -22.4, 2.3, 2.2, INK); P(e + 0.4, -22, 1.5, 1.4, '#ffffff'); P(e + 0.8, -22, 0.8, 1.1, '#3a7ab8'); } P(0.2, -21.8, 0.8, 0.5, INK); P(0.2, -20.8, 1, 1.4, '#d09a74');
  P(-0.8, -19.6, 2.8, 1, WH); P(-1.7, -19.2, 1.6, 1.1, WH); P(1.2, -19.2, 1.6, 1.1, WH); P(-2, -18.7, 0.7, 0.9, WH); P(2.4, -18.7, 0.7, 0.9, WH); P(0.4, -19.5, 0.4, 0.9, '#cfc8b8');
}
let shotA = null, shotB = null;
export const film = (n) => (n ? (shotB ||= sheet(GW, GH, () => {})) : (shotA ||= sheet(GW, GH, () => {}))); // deux toiles d'appoint, pour passer d'un plan à l'autre
export const onto = (n, paint) => { const c = film(n), g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; g.clearRect(0, 0, GW, GH); const r = paint(g); return [c, r]; };
// Un dessin tourné de a autour de (px, py) sans couture entre les pixels : peint à plat sur la toile d'appoint, puis tourné d'un bloc.
export const tilted = (g, a, px, py, paint) => { const [c] = onto(1, paint); g.save(); g.translate(Math.round(px), Math.round(py)); g.rotate(a); g.drawImage(c, -Math.round(px), -Math.round(py)); g.restore(); };
export const zoom = (g, Z, fx, fy, paint) => { if (Z <= 1.001) return void paint(g); const [c] = onto(0, paint); g.drawImage(c, Math.round(300 - fx * Z), Math.round(168 - fy * Z), Math.round(GW * Z), Math.round(GH * Z)); };
// D'un plan serré à un plan large (k de 0 à 1) : le serré est un détail du large, au point [px, py], S fois plus petit.
export function pullBack(g, k, S, closeUp, wideShot) {
  if (k <= 0) { closeUp(g); return; } if (k >= 1) { wideShot(g); return; }
  const [wd, [px, py]] = onto(1, wideShot), s = S ** (1 - k), q = smooth(k), cx = px + (GW / 2 - px) * q, cy = py + (GH / 2 - py) * q, lim = (a, m) => Math.max(m / s, Math.min(2 * m - m / s, a)), ox = lim(cx, GW / 2), oy = lim(cy, GH / 2), X = GW / 2 - ox * s, Y = GH / 2 - oy * s;
  g.drawImage(wd, Math.round(X), Math.round(Y), Math.round(GW * s), Math.round(GH * s));
  const [cl] = onto(0, (q) => closeUp(q, true)), z = s / S, a = 1 - smooth(span(k, 0.06, 0.42)); if (a > 0) { g.save(); g.globalAlpha = a; g.drawImage(cl, Math.round(X + px * s - GW / 2 * z), Math.round(Y + py * s - GH / 2 * z), Math.round(GW * z), Math.round(GH * z)); g.restore(); }
}
export const bunting = (g, x0, x1, y, sag, t, C) => { for (let i = 0; i <= 60; i++) { const q = i / 60, x = x0 + (x1 - x0) * q, yy = y + Math.sin(q * Math.PI) * sag; R(g, x, yy, (x1 - x0) / 60 + 1, 1, '#e8dcc8'); if (i % 4 === 1) for (let j = 0; j < 9; j++) R(g, x - (9 - j) / 2 + Math.sin(t * 5 + i) * j * 0.16, yy + j, 9 - j, 1, [C, '#f4f0e4', '#f2cf4a'][(i >> 2) % 3]); } };
export const wet = (g, t, x, y, s, n = 9) => { for (let i = 0; i < n; i++) { const q = (t * (0.7 + (i % 3) * 0.2) + i / n) % 1, a = x + ((hash(i, 13) % 100) / 100 - 0.5) * 12 * s, y0 = y - (6 + hash(i, 14) % 18) * s; R(g, a, y0 + q * q * (y - y0), 2, 4, '#c8ecf8'); } oval(g, x, y + 1, 9 * s, 1.4 * s, '#8ab4c4'); oval(g, x - 2 * s, y, 5 * s, 0.6 * s, '#e0f4f8'); };
export const octopus = (g, t, x, y, s) => { const c = '#e8685c', d = '#b03c40'; for (let i = 0; i < 6; i++) for (let j = 0; j < 9 * s; j++) R(g, x + (i - 2.5) * 2.2 * s * (1 + j / (9 * s) * 0.8) + Math.sin(t * 4 + i + j * 0.16) * s, y + j, 1.8 * s, 1, i % 2 ? c : d); oval(g, x, y - 3 * s, 6 * s, 5.4 * s, c, d); oval(g, x - 2 * s, y - 6 * s, 2 * s, 1.4 * s, '#ffa898'); for (const e of [-2.4, 2]) { R(g, x + e * s - s * 0.4, y - 3 * s, 2 * s, 2 * s, '#ffffff'); R(g, x + e * s + (Math.sin(t * 1.4) > 0 ? 0.6 * s : -0.4 * s), y - 2.4 * s, s, s, '#1a1014'); } };
export const fish = (g, t, x, y, s, a = 0) => { const k = Math.sin(t * 16 + a) * s; for (let i = -6 * s; i < 6 * s; i++) { const h = 2.6 * s * Math.sqrt(Math.max(0, 1 - (i / (6 * s)) ** 2)); R(g, x + i, y - h + Math.abs(i / (6 * s)) * k, 1, h * 2, '#8cb4c8'); R(g, x + i, y - h + Math.abs(i / (6 * s)) * k, 1, h * 0.7, '#4c7c9c'); } for (let i = 0; i < 4 * s; i++) R(g, x + 6 * s + i * 0.7, y - i * 0.7 + k, 1, i * 1.5, '#4c7c9c'); R(g, x - 4 * s, y - s + k * 0.6, s, s, '#14161c'); };
// Les marins : HANDS, un par niveau d'équipage (CREW_LEVELS) ; MATES, les autres.
export const HANDS = [{ coat: '#ff8c1a', legs: '#c86414', hat: 'helmet', hatC: '#ffffff', k: 0 }, { coat: '#f4f4f4', legs: '#1d2f55', hat: 'bare', k: 1 }, { coat: '#2f5d8a', legs: '#24486c', hat: 'helmet', hatC: '#ffffff', k: 4 }, { coat: '#5b6b3a', legs: '#3b4048', hat: 'beanie', hatC: '#a33a2c', beard: '#c8c4bc', k: 2 }];
export const MATES = [{ coat: '#2b4d6e', legs: '#22303e', hat: 'beanie', hatC: '#b8322a', k: 5 }, { coat: '#ff8c1a', legs: '#c86414', hat: 'helmet', hatC: '#ffd84a', k: 3 }, { coat: '#6b4a2e', legs: '#3b4048', hat: 'beanie', hatC: '#2f3a4a', k: 0 }];
export const HEMP = ['#f0dca8', '#c49a5c', '#7c5830'];
export function rope(g, pts, w = 3) { // un cordage torsadé, le long d'une courbe de points
  let n = 0; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let j = 0; j < d; j++, n++) { const x = x0 + (x1 - x0) * j / d, y = y0 + (y1 - y0) * j / d; R(g, x - w / 2 - 1, y - w / 2 + 1, w + 2, w, HEMP[2]); R(g, x - w / 2, y - w / 2, w, w, HEMP[Math.floor(n / 4) % 2]); } }
}
export const sag = (x0, y0, x1, y1, d) => Array.from({ length: 17 }, (_, i) => [x0 + (x1 - x0) * i / 16, y0 + (y1 - y0) * i / 16 + Math.sin(i / 16 * Math.PI) * d]);
export const loop = (g, x, y, rx, ry, front = 2) => { const a = Array.from({ length: 25 }, (_, i) => [x + Math.cos(i / 24 * 2 * Math.PI) * rx, y + Math.sin(i / 24 * 2 * Math.PI) * ry]); if (front !== 1) rope(g, a.slice(12)); if (front !== 0) rope(g, a.slice(0, 13)); };
export const SUIT = '#1e2a3a', TIE = '#b8322a';
export function bankman(g, x, y, s, p = {}) { human(g, x, y, { s, k: 0, coat: SUIT, legs: '#18202c', hat: 'bare', hair: '#a8a8a4', ...p }); const P = (a, b, w, h, c) => R(g, Math.round(x) + a * s, Math.round(y) + b * s, w * s, h * s, c); P(-1, -17, 3, 2, '#f4f4f4'); P(0, -17, 1, 6, TIE); for (const e of [-2, 1]) { P(e, -21.6, 2, 2, '#f4f8fa'); P(e + (e < 0 ? 1 : 0), -21, 1, 1, '#14161c'); P(e, -22, 2, 0.5, '#20242c'); } P(-0.2, -21.4, 1.4, 0.5, '#20242c'); P(-1, -19.4, 3, 1, '#a8a8a4'); }
// Le banquier hors de lui : la bouche ouverte, les sourcils froncés, la vapeur aux oreilles. Après bankman, avec skin: FURY.
export const FURY = '#d84438';
export const fuming = (g, t, x, y, s) => { const k = s / 6.6; for (const e of [-1, 1]) for (let j = 0; j < 12 * k; j++) R(g, x + (e < 0 ? -13 * k + j : 14 * k - j) - 1, y - 23.4 * s + j * 0.6, 3 * k, 4 * k, '#6c6c68'); R(g, x - 7 * k, y - 19.2 * s, 20 * k, 9 * k, '#5a1010'); R(g, x - 7 * k, y - 19.2 * s, 20 * k, 3 * k, '#f4f4f4'); for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const u = (t * 1.9 + i / 7) % 1; puff(g, x + e * (22 + u * 62) * k, y - 21 * s - (u * 26 + i % 2 * 4) * k, (5 + u * 12) * k, '#f4f8fa', '#ffffff', 0.15 + u * 0.75); } };
export const seated = (g, x, y, s, p, bag = '#c8b98a') => { oval(g, x, y - 3 * s, 8 * s, 4 * s, bag, dark(bag, 0.75)); R(g, x - 8 * s, y - 4 * s, 2 * s, 3 * s, dark(bag, 0.6)); const sy = 3 * s; g.save(); g.beginPath(); g.rect(x - 14 * s, 0, 28 * s, y - 4 * s); g.clip(); p.who ? p.who(g, x, y + sy, s, p) : human(g, x, y + sy, { s, ...p }); g.restore(); const c = p.legs || '#141c30'; R(g, x - 4 * s, y - 6 * s, 4 * s, 3 * s, c); R(g, x + s, y - 6 * s, 4 * s, 3 * s, c); R(g, x - 4 * s, y - 3 * s, 3 * s, 3 * s, dark(c, 0.8)); R(g, x + s, y - 3 * s, 3 * s, 3 * s, dark(c, 0.8)); R(g, x - 5 * s, y - s, 4 * s, s, '#14161c'); R(g, x + s, y - s, 4 * s, s, '#14161c'); };
export const cup = (g, x, y, s) => { R(g, x - 2 * s, y - 4 * s, 4 * s, 4 * s, '#ffffff'); R(g, x - 2 * s, y - 4 * s, 4 * s, s, '#6a4020'); R(g, x + 2 * s, y - 3 * s, s, 2 * s, '#d8d8d4'); };
export const FONT = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'], G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['1', '1', '1', '1', '1'], J: ['001', '001', '001', '101', '010'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'], M: ['10001', '11011', '10101', '10001', '10001'], N: ['1001', '1101', '1011', '1001', '1001'], O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'], Q: ['010', '101', '101', '010', '001'], R: ['110', '101', '110', '101', '101'], S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'], W: ['10001', '10001', '10101', '11011', '10001'], X: ['101', '101', '010', '101', '101'], Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'] };
// Le nom du navire peint en grand sur une coque, calé à droite en x1.
export const painted = (g, name, x1, y, w) => { const C = [...name.toUpperCase().normalize('NFD').replace(/[^A-Z ]/g, '')].map((c) => FONT[c] || null), n = C.reduce((a, c) => a + (c ? c[0].length : 2) + 1, -1), s = Math.max(2, Math.min(9, Math.floor(w / n))); let x = x1 - n * s; for (const c of C) { if (c) c.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') { R(g, x + i * s + 2, y + j * s + 2, s, s, '#0a0c14'); R(g, x + i * s, y + j * s, s, s, '#f8f4e4'); } }); x += ((c ? c[0].length : 2) + 1) * s; } return [x1 - n * s, n * s, s]; }; // rend sa place : x, largeur, taille d'un carré
// La couleur de la coque d'un navire (vessel), prise sur son image, pour la peindre de tout près.
export const hullOf = (v) => keep(`cast-hull${v.key}`, () => { const [a, b, c] = v.img.getContext('2d').getImageData(Math.round(v.len / 2), Math.round(-v.oy - 7), 1, 1).data; return `#${[a, b, c].map((n) => n.toString(16).padStart(2, '0')).join('')}`; });
export const beam = (g, x0, y0, x1, y1, w, c) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2)); for (let i = 0; i <= n; i++) R(g, x0 + (x1 - x0) * i / n - w / 2, y0 + (y1 - y0) * i / n - w / 2, w, w, c); };
export const eyes = (g, x, y, s, dx = 0, dy = 0) => { for (const e of [-1.7, 0.8]) { R(g, x + e * s, y - 22 * s, 1.9 * s, 2 * s, '#ffffff'); R(g, x + (e + 0.6 + dx * 0.5) * s, y + (-21.4 + dy * 0.5) * s, 0.8 * s, s, '#14161c'); } };
export const shutEyes = (g, x, y, s, S) => { for (const e of [-1.7, 0.8]) { R(g, x + e * s, y - 22.2 * s, 2 * s, 2.2 * s, S); R(g, x + e * s, y - 20.6 * s, 2 * s, 2, dark(S, 0.4)); } }; // les yeux fermés, S : la peau
export const fade = (g, a, c = '#0a0c14') => { if (a > 0) { g.globalAlpha = Math.min(1, a); R(g, -2, -2, GW + 4, GH + 4, c); g.globalAlpha = 1; } };
export const cut = (g, t, ...T) => { for (const c of T) fade(g, 1 - Math.abs(t - c) / 0.16); }; // le noir entre deux plans, aux instants T
// Les gestes et les objets communs : un bras tendu, la surprise, les éclats, l'enveloppe et les billets.
export const kraft = (g, x, y, s, fat = 1) => { R(g, x - 6 * s, y - 4 * s, 12 * s, 8 * s, '#c49a64'); R(g, x - 6 * s, y - 4 * s, 12 * s, s, '#e0bc88'); for (let i = 0; i < 5; i++) R(g, x + (-6 + i) * s, y + (-4 + i * 0.7) * s, s, s, '#947044'); for (let i = 0; i < 5; i++) R(g, x + (5 - i) * s, y + (-4 + i * 0.7) * s, s, s, '#947044'); for (let i = 0; i < 3 * fat; i++) R(g, x - 5 * s, y - (5 + i) * s, 10 * s, s, i % 2 ? '#e4f0d8' : '#6cb070'); };
export const notes = (g, x, y, s, n = 4) => { for (let i = 0; i < n; i++) { R(g, x - 6 * s, y - (i + 1) * 2.4 * s, 12 * s, 2.4 * s, i % 2 ? '#8cc88c' : '#6cb070'); R(g, x - 6 * s, y - (i + 1) * 2.4 * s, 12 * s, 0.5 * s, '#d8f0cc'); R(g, x - 1.2 * s, y - (i + 1) * 2.4 * s, 2.4 * s, 2.4 * s, '#f0ece0'); } };
export const glints = (g, t, x, y, r, n = 4, c = '#ffe48a') => { for (let i = 0; i < n; i++) { const a = t * 2 + i / n * 2 * Math.PI, k = 0.6 + 0.4 * Math.sin(t * 5 + i * 2); R(g, x + Math.cos(a) * r - 1, y + Math.sin(a) * r * 0.6 - 5 * k, 3, 10 * k, c); R(g, x + Math.cos(a) * r - 5 * k, y + Math.sin(a) * r * 0.6 - 1, 10 * k, 3, c); } };
export const tune = (g, t, x, y) => { for (let i = 0; i < 2; i++) { const u = (t * 0.7 + i / 2) % 1; g.globalAlpha = 1 - u; const X = x + u * 26, Y = y - u * 34; R(g, X, Y, 6, 5, '#fff4dc'); R(g, X + 5, Y - 12, 2, 14, '#fff4dc'); R(g, X + 5, Y - 12, 6, 3, '#fff4dc'); g.globalAlpha = 1; } }; // il sifflote
export const pop = (g, x, y, n = 3, c = '#ffffff') => { for (let i = 0; i < n; i++) R(g, x + (i - (n - 1) / 2) * 13, y - (i === 1 ? 7 : 0), 4, 12, c); };
export const arm = (g, x0, y0, x1, y1, w, c, skin) => { const mx = (x0 + x1) / 2, my = Math.max(y0, y1) + 10; beam(g, x0, y0, mx, my, w, c); beam(g, mx, my, x1, y1, w * 0.86, c); R(g, x1 - w * 0.42, y1 - w * 0.42, w * 0.84, w * 0.84, skin); };
// La vedette des garde-côtes et son officier ; la barque des pirates (bigsea.js) et ses hommes.
export const cutter = (g, x, y, s, t, extra) => { const P = (a, b, w, h, c) => R(g, x + a * s, y + b * s, w * s, h * s, c); for (let j = 0; j < 8; j++) P(-26 + j * 0.8, -8 + j, 52 - j * 1.8 + 3, 1, j < 1 ? '#ffffff' : j < 5 ? '#e4eaf0' : '#8ca0b4'); for (let i = 0; i < 4; i++) P(12 - i, -7 + i, 5, 1, '#2c5a9c'); P(-14, -16, 20, 8, '#f4f6f8'); P(-12, -14, 6, 4, '#2c4058'); P(-4, -14, 8, 4, '#2c4058'); P(-10, -20, 12, 4, '#dce4ea'); P(-4, -25, 1, 5, '#8c98a4'); const b = Math.floor(t * 3) % 2; P(-7, -22, 3, 2, b ? '#4c8cff' : '#1c3468'); P(-1, -22, 3, 2, b ? '#1c3468' : '#4c8cff'); shine(g, x + (b ? -5.5 : 0.5) * s, y - 21 * s, 14 * s, 11 * s, '#4c8cff', 0.8); extra?.(P); };
export const INSPECTOR = { k: 4, coat: '#24405c', legs: '#1a2c40', hat: 'cap', hatC: '#16283c', beard: null };
export const LOOTERS = [{ k: 1, c: '#c8362c', coat: '#4a3a5c' }, { k: 0, c: '#2c6a8a', coat: '#7a4a2c', patch: true }, { k: 3, c: '#e0a030', coat: '#2c5a48' }, { k: 2, c: '#5a3a7a', coat: '#8a3a34' }, { k: 5, c: '#2a2a34', coat: '#5c6a3a', patch: true }, { k: 4, c: '#3c7a4a', coat: '#3a4260' }];
export function skiff(g, x, y, s, t, i, d = 1, load = null, crew = 3) {
  const P = (a, b, w, h, c) => R(g, d > 0 ? x + a * s : x - (a + w) * s, y + b * s, w * s, h * s, c), bob = Math.round(Math.sin(t * 3 + i) * s * 0.5); g.save(); g.translate(0, bob); for (let j = 0; j < crew; j++) { const L = LOOTERS[(i + j * 2) % 6]; P(-8 + j * 6, -8, 4, 5, L.coat); P(-7.4 + j * 6, -11, 3, 3, SKINS[L.k]); P(-7.6 + j * 6, -11.6, 3.4, 1.2, L.c); } load?.(g, x, y - 3 * s, s, d);
  for (let j = 0; j < 5; j++) P(-12 - j * 0.2 + j * 0.6, -4 + j, 27 - j * 1.4, 1, ['#e8c890', '#3c8a8c', '#2c6a74', '#2c6a74', '#1c4450'][j]); P(14, -5.4, 4, 2, '#e8c890'); P(-15, -7, 3, 7, '#2a2a30'); g.restore(); for (let j = 0; j < 9; j++) R(g, x - d * (14 + j * 4 + (t * 20) % 4) * s, y + 0.6 * s, 3 * s, s, '#f0fcf8');
}
// Un pirate : foulard, gilet, dent en or, parfois un bandeau sur l'œil.
export function pirate(g, x, y, s, i, { grin = false, cap = false, wet: w = false, ...p } = {}) {
  const L = LOOTERS[i % 6]; human(g, x, y, { s, k: L.k, coat: L.coat, legs: '#2c2620', hat: cap ? 'officer' : 'bare', hair: L.c, ...p }); if (p.back) return; const P = (a, b, W2, h, c) => R(g, Math.round(x) + a * s, Math.round(y) + b * s, W2 * s, h * s, c);
  if (!cap) { P(-3, -24.6, 7, 2.6, L.c); P(-3, -24.6, 7, 0.7, lite(L.c, 0.3)); P(3.4, -23.6, 2, 1.2, L.c); P(4.4, -22.6, 1, 2.4, dark(L.c)); } P(-1.6, -17, 4.4, 7, '#f0ece0'); for (let j = 0; j < 3; j++) P(-1.6, -16.4 + j * 2.2, 4.4, 0.9, '#2c4a7a'); P(-2.4, -18.6, 5.8, 1.4, '#2a2220');
  for (const e of [-1.4, 1]) { if (L.patch && e > 0) { P(e - 0.2, -21.8, 2, 1.9, '#14121a'); P(-2, -22, 5.2, 0.5, '#14121a'); } else { P(e, -21.8, 1.7, 1.6, w ? '#e8b98f' : '#ffffff'); P(e + 0.5, -21.4, 0.8, 1, '#14161c'); } } if (grin) { P(-1.2, -19.6, 3.6, 1.2, '#ffffff'); P(0.6, -19.6, 0.9, 1.2, '#ffc830'); }
}
// L'ombre du capitaine, au mur, à qui il pousse des cornes (horns, de 0 à 1) : yeux et sourire de braise, les griffes levées ; elle
// rit (ha : la bouche ouverte). (x, y) : ses pieds, s : son unité ; body : le corps lui-même (false : les yeux et le sourire seuls).
export function horned(g, x, y, s, { horns = 1, ha = 0, body = true, c = '#160e1c', eg = '#ff5a3c' } = {}) {
  const P = (a, b, w, h) => R(g, x + a * s, y + b * s, w * s, h * s, c);
  if (body) {
    P(-5, -18, 11, 18); P(-6, -17, 13, 17); P(-2, -23.6, 5, 7); P(-3, -27, 7, 3.6); P(-3.4, -23.8, 7.8, 1);
    if (horns > 0.05) for (const e of [-1, 1]) {
      for (let j = 0; j < 12 * horns; j++) { const w = (1.7 - j * 0.12) * s; R(g, x + 0.5 * s + e * (3.2 + Math.sin(j / 11 * 2) * 1.8) * s - w / 2, y - (26.4 + j * 0.42) * s, w, 0.5 * s, c); }
      beam(g, x + (0.5 + e * 6) * s, y - 16 * s, x + (0.5 + e * 9.5) * s, y - (19 + ha) * s, 3 * s, c);
      for (let k = 0; k < 4; k++) beam(g, x + (0.5 + e * 9.5) * s, y - (19 + ha) * s, x + (0.5 + e * (9 + k * 1.1)) * s, y - (23.4 - k * 0.9 + ha) * s, 0.7 * s, c);
    }
  }
  if (horns <= 0.05) return;
  for (const e of [-1, 1]) for (let j = 0; j < 1.5 * s; j++) R(g, x + (0.5 + e * 1.4) * s - (e > 0 ? j * 0.7 : 1.5 * s - j * 0.7) * 0.9 + (e > 0 ? 0.4 * s : 0), y - 22 * s + j * 0.5, 1.2 * s * (j / (1.5 * s)), 1, eg);
  for (let i = 0; i < 9; i++) { const X = -2 + i * 0.58, D = Math.sin(i / 8 * Math.PI) * 1.1, h = (0.8 + ha * 1.4) * s; R(g, x + X * s, y - (20.4 - D) * s, 0.59 * s, h, eg); if (i) R(g, x + X * s, y - (20.4 - D) * s, 2, h, '#8a2418'); }
}
export const topHat = (g, x, y, s) => { R(g, x - 4 * s, y - 24 * s, 9 * s, 1.4 * s, '#1a1a22'); R(g, x - 2.6 * s, y - 31 * s, 6 * s, 7.4 * s, '#1a1a22'); R(g, x - 2.6 * s, y - 26 * s, 6 * s, 1.2 * s, '#8a2c34'); R(g, x - 2.6 * s, y - 31 * s, s, 7 * s, '#4a4a58'); };
// Les passagers : les mêmes gens au débarquement (bigdark.js) et au journal télévisé (bignews.js).
export const FOLK = [{ k: 3, coat: '#7a5a3a', hat: 'beanie', hatC: '#4c3a4c' }, { k: 1, coat: '#8a4a4a', hat: 'bare', scarf: '#d8a84c' }, { k: 4, coat: '#4a6a6a', hat: 'cap', hatC: '#5a4a3a' }, { k: 5, coat: '#6a5a7a', hat: 'bare' }, { k: 0, coat: '#5a6a4a', hat: 'beanie', hatC: '#8a5a3a' }, { k: 1, coat: '#8a6a4a', hat: 'bare', scarf: '#6a8aa0' }];
export const MUM = { k: 4, coat: '#a06a5a', legs: '#4a3a44', hat: 'bare', hair: '#241814', skirt: true };
export const KID = { k: 4, coat: '#d8b04c', legs: '#4a4a5a', hat: 'bare', hair: '#241814' };
// Une tête de profil, tournée vers d (1 : la droite) ; kiss : les lèvres en avant, les yeux clos.
export const profile = (g, x, y, s, d, S, kiss) => {
  const P = (a, b, w, h, c) => R(g, Math.round(d > 0 ? x + a * s : x - (a + w) * s), Math.round(y + b * s), Math.round(w * s), Math.round(h * s), c), D = dark(S, 0.82);
  P(-2.5, -23, 5, 6, S); P(-1.9, -24, 3.9, 1.1, S); P(-0.6, -23.8, 1.9, 0.6, '#fff0e0'); P(-2.5, -22.6, 1, 5.2, dark(S, 0.88)); P(-1.9, -17.5, 3.6, 0.5, D);
  P(-1, -21.5, 1.3, 2.3, D); P(-0.6, -21, 0.6, 1.2, dark(S, 0.6)); P(2.4, -21.2, 0.8, 2, S); P(2.4, -19.5, 0.8, 0.3, D); P(0.5, -23, 2.2, 0.7, '#5a4034');
  if (kiss) { P(0.7, -21, 1.6, 0.35, dark(S, 0.4)); P(1.2, -19.1, 0.35, 1.3, D); P(2.3, -19, 1, 1.5, '#b8604f'); P(3.1, -18.8, 0.6, 1.1, '#d88672'); } else { P(0.7, -22, 1.6, 1.8, '#ffffff'); P(1.5, -21.5, 0.8, 1, '#14161c'); P(1.1, -18.7, 1.4, 0.5, '#6a2a24'); }
};
