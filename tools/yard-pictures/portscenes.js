// Les images des cinq cases d'une page de port (demande du propriétaire, 2027-01-02 : les mêmes que les options du navire) :
// une image fixe par état, peinte comme les scènes de scenes.js, au format des cases (93 × 50 points, cadre compris).
// Une case garde le même endroit d'un état à l'autre : seul change ce qui dit l'état. La valeur est écrite dessous, jamais ici.
import { F, L, R, shade, shipOf } from '/js/ui/livingstage.js';
import { ramp } from '/js/ui/pixelship.js';
import { bay } from '/js/ui/pixmath.js';
import { INSIDE, TAU, crate, disc, env, panel } from '/js/scenes.js';

export const W = 87, H = 44;

// ---------- Pièces ----------
// Quelqu'un au travail, debout, les pieds en (x, y), 24 points de haut. dir : où il regarde ; near, far : où vont ses mains.
export function who(d, x, y, { dir = 1, coat = '#2c4470', hat = 'cap', legs = '#1d2b45', skin = '#d0a078', near = null, far = null, vest = false, sit = false, hair = '#4a3524', up = 0 } = {}) {
  const P = (a, b, w, h, c) => F(d, dir > 0 ? x + a : x - a - w + 1, y - b - up, w, h, c), lit = shade(coat, 0.28), dark = shade(coat, -0.3);
  const arm = (to, c, c2) => { if (!to) return; const sx = x + dir, sy = y - 14 - up; for (const o of [0, 1, 2]) L(d, sx, sy + o, to[0], to[1] + o, o ? c : c2); F(d, to[0] + (dir > 0 ? 0 : -1), to[1], 2, 3, skin); };
  arm(far, dark, coat);
  if (!sit) { P(-3, 8, 3, 8, legs); P(1, 8, 3, 8, shade(legs, 0.14)); P(-3, 1, 4, 1, '#14181c'); P(1, 1, 4, 1, '#14181c'); }
  P(-3, 16, 7, 9, coat); P(-3, 16, 1, 9, dark); P(3, 15, 1, 8, lit);
  if (vest) { P(-3, 12, 7, 1, '#f7f3d8'); P(-3, 9, 7, 1, '#f7f3d8'); } else if (hat === 'cap') { P(2, 14, 1, 1, '#f0c860'); P(-3, 8, 7, 1, '#10182a'); }
  P(-2, 21, 5, 5, skin); P(-2, 21, 1, 4, hair); P(3, 19, 1, 1, shade(skin, 0.15)); P(1, 19, 1, 1, '#22181a'); P(-1, 17, 4, 1, shade(skin, -0.22));
  if (hat === 'cap') { P(-3, 24, 7, 2, '#f4f1e8'); P(-2, 22, 5, 1, '#1d2b45'); P(2, 22, 3, 1, '#10182a'); P(1, 23, 1, 1, '#f0c860'); }
  else if (hat === 'helmet') { P(-2, 25, 5, 1, '#ffffff'); P(-3, 24, 7, 2, '#e9ecec'); P(-3, 22, 8, 1, '#aeb6b8'); }
  arm(near, coat, lit);
}
// Un fût couché dans la lumière : flancs, cercles, reflet.
function drum(d, x, y, c) { const K = ramp(c); for (let a = 0; a < 9; a++) F(d, x + a, y - 11, 1, 11, K[a < 1 ? 1 : a < 3 ? 3 : a < 4 ? 4 : a < 6 ? 2 : a < 8 ? 1 : 0]); F(d, x, y - 11, 9, 1, K[4]); for (const b of [8, 4]) F(d, x, y - b, 9, 1, K[0]); F(d, x, y - 1, 9, 1, K[0]); F(d, x + 5, y - 11, 2, 1, '#14181c'); }
// Une pile de n pièces d'or.
export function coins(d, x, y, n, w = 9) { for (let i = 0; i < n; i++) { const o = i % 5 === 2 ? 1 : i % 7 === 5 ? -1 : 0, b = y - 2 - i * 2; F(d, x + o, b, w, 2, '#b07f24'); F(d, x + o + 1, b, w - 3, 1, '#f3cf62'); F(d, x + o + 1, b, 2, 1, '#fff2b8'); F(d, x + o, b + 1, w, 1, '#7a5214'); } const b = y - 2 * n; F(d, x + 1, b - 1, w - 2, 1, '#ffe48c'); F(d, x + 2, b - 1, 3, 1, '#fffbe0'); }

// ---------- Les fonds ----------
const SEAS = { shallow: ['#46c4bb', 26, '#ead49c'], middle: ['#2a93a6', 33, '#b9a574'], deep: ['#1a6288', 41, '#4c5a5c'] };
function depth(st, d, level) { // la coque au-dessus du fond : plus il y a d'eau, plus grand est le navire qui passe
  const [sea, bed, sand] = SEAS[level], WL = 12, deep = level === 'deep', S = ramp(sea);
  st.env = env({ hour: deep ? 15 : 10.5, cover: 0.12, wave: 0.6, glow: 0.5 });
  for (let y = WL; y < H; y++) for (let x = 0; x < W; x++) { const v = (y - WL) / (H - WL) * (deep ? 4.2 : 2.4) + bay(x, y) * 0.5; F(d, x, y, 1, 1, v < 0.4 ? S[3] : shade(S[2], -Math.min(0.72, Math.floor(v * 3) / 3 * 0.18))); }
  for (let i = 0; i < 7; i++) for (let y = WL + 1; y < bed; y++) for (let a = 0; a < 4; a++) if (bay(Math.round(a + y * 0.35), y) < 0.52 - (y - WL) * (deep ? 0.017 : 0.02)) F(d, 8 + i * 15 - (y - WL) * 0.4 + a, y, 1, 1, shade(S[2], 0.34 - (y - WL) * 0.006));
  const ship = { shallow: ['caboteur', 54, 15, 8, '#3c6788', '#a5322c'], middle: ['vraquier_panamax', 104, -36, 15, '#2c5a4a', '#a0302c'], deep: ['petrolier_ulcc', 168, -106, 23, '#3c6788', '#982c2a'] }[level];
  const [id, len, x0, dr, co, red] = ship, s = shipOf(id, { style: 'fine', laden: true, color: co, logo: '', name: '', seed: 'quai', len, wear: 0.1, dmg: 0 }), K = ramp(red);
  d.img(s.d, x0, WL + 2 - s.h);
  const bow = x0 + s.bow, st0 = Math.max(0, x0 + s.stern + 3);
  for (let x = st0; x < bow + dr * 0.28; x++) { const f = (x - x0 - s.stern) / (s.bow - s.stern), fore = (bow - x) / dr; // l'étrave fuit, le bulbe avance
    for (let y = 0; y < dr; y++) { const q = y / dr, edge = q < 0.42 ? -q * 0.42 + 0.02 : 0.26 * Math.sqrt(Math.max(0, 1 - ((q - 0.68) / 0.33) ** 2)) - 0.02; if (-fore > edge || (f < 0.14 && q > 0.3 + f * 5)) continue; F(d, x, WL + 1 + y, 1, 1, y >= dr - 1 ? K[0] : q < 0.1 ? K[4] : q < 0.42 - bay(x, y) * 0.14 ? K[3] : q < 0.8 - bay(x, y) * 0.16 ? K[2] : K[1]); } }
  if (level === 'shallow') { F(d, x0 + s.stern - 1, WL + 2, 3, 7, '#7d2318'); F(d, x0 + s.stern + 3, WL + 3, 2, 5, '#e0b450'); }
  for (let y = 2; y < dr - 1; y += 2) F(d, bow - Math.round(dr * 0.34) - (level === 'shallow' ? 1 : 2), WL + 1 + y, y % 4 ? 1 : 2, 1, '#f6efe0'); // les marques de tirant d'eau
  for (let x = 0; x < W; x++) { const by = x >= st0 && x < bow; if ((x * 7) % 11 < 7) F(d, x, by ? WL + 1 : WL, 1, 1, by ? '#9fd4d2' : '#effffb', by ? 0.6 : 1); }
  for (let x = 0; x < W; x++) { const y = bed + Math.sin(x * 0.12 + 1) * 1.3 + Math.sin(x * 0.33) * 0.8; F(d, x, y, 1, H, sand); F(d, x, y, 1, 1, shade(sand, 0.35)); for (let b = Math.round(y) + 2; b < H; b++) F(d, x, b, 1, 1, R(x * 7 + b * 31) > 0.84 ? shade(sand, -0.22) : shade(sand, -(b - y) * 0.018)); }
  const coral = (x, y, h, c) => { for (const [a, k] of [[-0.5, 0.75], [0, 1], [0.55, 0.8]]) for (let i = 0; i < h * k; i++) { F(d, x + a * i, y - i, 2, 1, c); F(d, x + a * i, y - i, 1, 1, shade(c, 0.35)); } };
  const fish = (x, y, c) => { F(d, x, y, 3, 1, c); F(d, x - 1, y, 1, 1, shade(c, 0.4)); };
  if (level === 'shallow') { coral(8, 27, 7, '#e0567a'); coral(74, 27, 8, '#8e5ac8'); coral(82, 28, 6, '#e0567a'); for (let i = 0; i < 6; i++) for (let k = 0; k < 4 + (i % 3); k++) F(d, 16 + i * 1.6 + Math.sin(k + i) * 0.5, 27 - k, 1, 1, '#2f8a5a'); F(d, 30, 34, 4, 2, '#f2e6c6'); F(d, 58, 37, 3, 2, '#c8705a'); }
  if (level === 'middle') { for (let i = 0; i < 9; i++) for (let k = 0; k < 4 + (i * 5) % 4; k++) F(d, 70 + i * 1.8 + Math.sin(k * 0.7 + i) * 0.7, 33 - k, 1, 1, k % 3 ? '#2c7a5a' : '#4aa078'); for (const [x, y] of [[76, 20], [80, 22], [74, 23]]) fish(x, y, '#ffd24a'); }
  if (level === 'deep') { for (const [x, y] of [[78, 24], [82, 26], [76, 28], [80, 30], [84, 29]]) fish(x, y, '#9cc4d4'); for (const [x, w, h] of [[2, 9, 4], [70, 12, 5], [80, 9, 3]]) for (let i = 0; i < h; i++) F(d, x + i, 42 - i, w - i * 2, 1, i === h - 1 ? '#7d8c8c' : '#566466'); }
  for (const x of [14, 40, 66]) st.light(x, -6, 40, [0.5, 0.48, 0.42], 1); st.light(74, 14, 26, [0.35, 0.4, 0.4], 1);
  return { HZ: WL, WL: 400, sun: [level === 'shallow' ? 7 : 78, 5, 4], moon: [0, 0, 0] };
}

const PUMP = { cheap: { hour: 9.5, full: 1, sea: 0.15 }, average: { hour: 17.6, full: 0.52, sea: 0.3 }, dear: { hour: 21.9, full: 0.1, sea: 0.1 } };
function fuel(st, d, level) { // le soutage : la cuve et ses fûts, pleins ou presque vides
  const { hour, full, sea } = PUMP[level], cheap = level === 'cheap', dear = level === 'dear', y0 = 37;
  st.env = env({ hour, cover: sea, wave: 0.7, glow: 1 });
  F(d, 0, y0, W, 8, '#7b8083'); F(d, 0, y0, W, 1, '#b9bfc1'); for (let i = 0; i < 20; i++) F(d, R(i * 9) * W, y0 + 2 + R(i * 4) * 5, 4, 1, R(i) > 0.5 ? '#666b6e' : '#8c9194');
  // Le flanc du navire, sa prise de soute.
  for (let y = 0; y < y0; y++) { const x = 20 - Math.max(0, y - 24) * 0.25; F(d, 0, y, x, 1, y < 4 ? '#f2efe6' : y > 27 ? '#9c3226' : y % 8 === 0 ? '#234a5c' : '#2f6178'); F(d, x - 1, y, 1, 1, y < 4 ? '#ffffff' : y > 27 ? '#c8584a' : '#5a92aa'); F(d, x, y, 1, 1, '#101820'); }
  F(d, 11, 15, 8, 7, '#16222a'); F(d, 12, 16, 6, 5, '#c9a04a'); F(d, 12, 16, 6, 1, '#f0d48a'); F(d, 14, 17, 3, 3, '#3a2c12');
  // La cuve, éclairée de gauche, et son niveau.
  const C = ramp('#dfe3df'), cx = 62, r = 14; for (let x = -r; x <= r; x++) { const e = x / r, k = e < -0.86 ? 2 : e < -0.3 ? 4 : e < 0.2 ? 3 : e < 0.7 ? 2 : 1; for (let y = 7 + Math.round((e * e) * 2); y < y0; y++) F(d, cx + x, y, 1, 1, C[Math.max(0, k - (bay(x + 20, y) > 0.72 ? 1 : 0))]); } F(d, cx - r, y0 - 1, r * 2 + 1, 1, '#4a5356');
  for (const y of [15, 26]) F(d, cx - r, y, r * 2 + 1, 1, '#9fa8a8'); F(d, cx - 4, 5, 8, 2, '#8b9698'); F(d, cx - 1, 2, 2, 3, '#8b9698');
  const gx = cx - 3, top = 11, tall = 22, lv = Math.round(tall * full), G = cheap ? ['#9af0a8', '#1f9a4c', '#0e6a30'] : dear ? ['#ff8a70', '#e0402c', '#c03020'] : ['#ffe08a', '#c98f1e', '#8a5c0c'];
  F(d, gx - 2, top - 2, 9, tall + 4, '#20282c'); F(d, gx - 1, top - 1, 7, tall + 2, '#0c1216'); F(d, gx, top + tall - lv, 5, lv, G[1], 1, G[2]); F(d, gx, top + tall - lv, 5, 1, G[0], 1, G[1]); F(d, gx + 1, top + tall - lv, 1, lv, G[0], 1, G[2]); for (let y = top + 2; y < top + tall; y += 5) F(d, gx + 3, y, 2, 1, '#e6ecee');
  st.light(cx, top + tall - lv / 2, 20, cheap ? [0.1, 0.5, 0.25] : dear ? [0.9, 0.2, 0.12] : [0.6, 0.42, 0.12], 1);
  const D = ['#2f7d78', '#3c6788', '#2f7d78', '#3c6788', '#2f7d78', '#3c6788'];
  const at = cheap ? [[44, 0], [53, 0], [71, 0], [78, 0], [48, 11], [75, 11]] : dear ? [[76, 0]] : [[69, 0], [77, 0]]; at.forEach(([x, u], i) => drum(d, x, y0 + 4 - u, D[i]));
  // Le tuyau, et le soutier qui le tient dans la prise.
  const hose = (q) => { const a = (1 - q) ** 3, b = 3 * q * (1 - q) ** 2, c = 3 * q * q * (1 - q), e = q ** 3; return [50 * a + 34 * b + 23 * c + 21 * e, 32 * a + 48 * b + 40 * c + 19 * e]; };
  for (let q = 0; q <= 1; q += 0.01) { const [x, y] = hose(q); F(d, x, y, 3, 3, '#3a1510'); } for (let q = 0; q <= 1; q += 0.01) { const [x, y] = hose(q); F(d, x, y, 2, 2, '#a8402c'); F(d, x, y, 1, 1, '#d8765c'); }
  F(d, 46, 30, 7, 5, '#8b9698'); F(d, 46, 30, 7, 1, '#e6ecee'); F(d, 48, 26, 3, 4, '#c2413a'); F(d, 46, 26, 7, 1, '#e8685c');
  who(d, 34, y0 + 3, { dir: -1, coat: '#e9b93a', hat: 'helmet', vest: true, legs: '#2b3a4c', near: [24, 21], far: [25, 28] }); F(d, 17, 18, 5, 4, '#9aa7ad'); F(d, 17, 18, 5, 1, '#e6ecee');
  if (dear) { st.light(28, 2, 46, [1.7, 1.45, 1.05], 0); st.light(50, 14, 30, [0.42, 0.4, 0.38], 1); st.light(78, 30, 16, [0.8, 0.65, 0.4], 1); F(d, 26, 1, 6, 2, '#2f6d62'); F(d, 27, 3, 4, 1, '#fff2c0', 1, '#ffe7a0'); }
  return { HZ: 30, WL: 31, sun: cheap ? [40, 7, 4] : dear ? [0, 0, 0] : [40, 24, 5], moon: dear ? [44, 8, 4] : [0, 0, 0] };
}

const DUES = { low: { piles: [2], bill: 5 }, average: { piles: [3, 6, 4], bill: 9 }, high: { piles: [5, 9, 13, 10, 12], bill: 15 } };
function dues(st, d, level) { // le guichet de la capitainerie, le soir : ce que le capitaine pose, et la note qui s'allonge
  const { piles, bill } = DUES[level], y0 = 31;
  st.env = env({ hour: 20.1, cover: 0.2, wave: 0.6 });
  // Le mur, la fenêtre sur le port, le casier des dossiers.
  F(d, 0, 0, W, y0, '#5e4630'); for (let x = 0; x < W; x += 9) { F(d, x, 0, 1, y0, '#46321f'); F(d, x + 1, 0, 1, y0, '#78593c'); }
  const wx = 45, ww = 33; F(d, wx - 2, 1, ww + 4, 22, '#2c1d10'); F(d, wx - 1, 2, ww + 2, 20, '#8a6238'); for (const [a, b, w, h] of [[wx, 3, 15, 18], [wx + 17, 3, 16, 18]]) { d.g.clearRect(a, b, w, h); d.k.clearRect(a, b, w, h); }
  const inWin = (x, y, w, h, c, e) => { for (let X = x; X < x + w; X++) if ((X >= wx && X < wx + 15) || (X >= wx + 17 && X < wx + 33)) F(d, X, y, 1, h, c, 1, e); };
  inWin(wx + 3, 15, 26, 3, '#2b3a46'); inWin(wx + 3, 15, 26, 1, '#d9dcd4'); inWin(wx + 5, 9, 6, 6, '#e4e6de'); inWin(wx + 6, 10, 4, 1, '#ffd98a', '#ffcf7a'); inWin(wx + 7, 6, 2, 3, '#a8342a'); for (let i = 0; i < 4; i++) inWin(wx + 13 + i * 4, 12, 3, 3, ['#a8503a', '#3c6788', '#c2953a', '#487a50'][i]); inWin(wx, 18, 33, 3, '#22384a'); inWin(wx + 7, 19, 3, 1, '#e8b870', '#a87430');
  F(d, 2, 3, 12, 20, '#33220f'); for (let i = 0; i < 4; i++) { F(d, 3, 4 + i * 5, 10, 4, '#1f150a'); for (let k = 0; k < 4; k++) if (R(i * 7 + k) > 0.2) F(d, 4 + k * 2, 5 + i * 5, 1, 3, ['#d8cfb4', '#a8342a', '#3c6788', '#c2953a'][(i + k) % 4]); }
  // Le comptoir.
  F(d, 0, y0, W, 14, '#6d4426'); F(d, 0, y0, W, 2, '#b07a48'); F(d, 0, y0, W, 1, '#dba56c'); F(d, 0, y0 + 2, W, 1, '#3a2412'); for (let x = 4; x < W; x += 20) { F(d, x, y0 + 5, 16, 7, '#5a361c'); F(d, x, y0 + 5, 16, 1, '#3a2412'); F(d, x, y0 + 11, 16, 1, '#8a5a34'); }
  // Le receveur tamponne la note.
  who(d, 24, y0 + 8, { dir: 1, sit: true, coat: '#2c4470', far: [30, 27] });
  F(d, 0, y0, W, 1, '#dba56c'); F(d, 20, y0 + 1, 9, 1, '#b07a48'); F(d, 17, y0, 14, 8, '#b07a48'); F(d, 17, y0, 14, 1, '#dba56c'); F(d, 17, y0 + 2, 14, 1, '#3a2412'); F(d, 17, y0 + 3, 14, 5, '#6d4426');
  F(d, 29, y0 - 1, 9, 1, '#fbf6e6'); F(d, 29, y0, 9, 1, '#e4dcc4'); for (let y = 0; y < bill; y++) { const k = Math.min(bill - 1, y); if (y0 + 1 + k < H) { F(d, 29, y0 + 1 + k, 9, 1, '#f7f1de'); F(d, 37, y0 + 1 + k, 1, 1, '#c9bf9f'); if (k % 2 && k < bill - 1) F(d, 31, y0 + 1 + k, 3 + R(k) * 3, 1, '#7a7466'); } } if (bill < 13) { F(d, 29, y0 + bill, 9, 1, '#d6ccae'); F(d, 31, y0 + bill - 2, 2, 2, '#c2413a'); }
  F(d, 31, y0 - 4, 5, 3, '#3a2412'); F(d, 31, y0 - 4, 5, 1, '#8a5a34'); F(d, 32, y0 - 8, 3, 4, '#8a5a34'); F(d, 32, y0 - 8, 1, 4, '#c48a54'); F(d, 30, y0 - 8, 4, 3, '#d0a078');
  // L'or, et la main du capitaine qui en ajoute.
  const n = piles.length, x0 = n === 1 ? 50 : n === 3 ? 43 : 41; piles.forEach((k, i) => { if (i % 2) coins(d, x0 + i * 7, y0, k, 8); }); piles.forEach((k, i) => { if (i % 2 === 0) coins(d, x0 + i * 7, y0 + 1, k, 8); });
  const hx = x0 + n * 7 + 3, hy = n === 1 ? y0 - 5 : y0 - 4; F(d, hx + 5, hy - 1, W, 6, '#1d2b45'); F(d, hx + 5, hy - 1, W, 1, '#4d6a9c'); F(d, hx + 6, hy - 1, 1, 6, '#f0c860'); F(d, hx + 8, hy - 1, 1, 6, '#f0c860'); F(d, hx + 1, hy, 4, 4, '#d0a078'); F(d, hx - 1, hy + 1, 3, 2, '#d0a078'); F(d, hx + 1, hy, 4, 1, '#eac29c'); coins(d, hx - 5, hy + 4, 1, 6);
  F(d, 39, 0, 1, 4, '#1b1510'); F(d, 35, 4, 9, 2, '#2f6d62'); F(d, 34, 6, 11, 1, '#58a894'); F(d, 37, 7, 5, 1, '#fff2c0', 1, '#ffe7a0'); st.light(39, 7, 52, [1.7, 1.35, 0.85], 0); st.light(x0 + n * 3.5, y0 - 6, 26, [0.75, 0.58, 0.28], 1); if (n > 3) st.light(74, 12, 24, [0.9, 0.72, 0.4], 1); st.light(20, 16, 26, [0.5, 0.42, 0.34], 1);
  return { HZ: 17, WL: 400, sun: [0, 0, 0], moon: [0, 0, 0] };
}

// Une coque rouillée, la proue à droite : les mêmes coulures dans les deux états, et dans le filtre « Exigeant » du menu.
const grain = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, g = (a, b) => R(a * 31 + b * 57 + 5), m = (a, b, k) => a + (b - a) * k * k * (3 - 2 * k); return m(m(g(i, j), g(i + 1, j), u), m(g(i, j + 1), g(i + 1, j + 1), u), v); };
export function rustyBow(d, x0, y0, x1, h, al = 1) {
  const red = Math.round(h * 0.68), edge = (y) => x1 - Math.max(0, y - h * 0.12) * 0.34;
  for (let y = 0; y < h; y++) {
    const x = Math.round(edge(y));
    for (let X = x0; X < x; X++) {
      const e = x - X, base = y === 0 ? '#efeadb' : y === 1 ? '#a9a698' : y === red ? '#d9d2bf' : y > red ? (e < 3 ? '#a5433a' : y > h - 3 ? '#4e1a17' : '#7f2b25') : y % 8 === 7 ? '#2b4656' : e < 3 ? '#5f8496' : '#3a5b6c';
      const r = grain(X / 4.2 + 3, y / 8) * 0.56 + grain(X / 1.9 + 9, y / 3) * 0.16 + grain(X / 1.2 + 40, y / 16) * 0.44, k = y < 2 ? 0 : r - (y > red ? 0.8 : 0.69); // des plaques, et des coulures droites
      F(d, X, y0 + y, 1, 1, k <= 0 ? base : k < 0.03 ? '#4a3026' : k < 0.1 || bay(X, y) > 0.55 ? '#7d4c34' : '#a06a48', al);
    }
    F(d, x, y0 + y, 1, 1, '#0e161c', al);
  }
}
const apron = (d, y0) => { F(d, 0, y0, W, 8, '#7b8083'); F(d, 0, y0, W, 1, '#b9bfc1'); for (let i = 0; i < 20; i++) F(d, R(i * 9) * W, y0 + 2 + R(i * 4) * 5, 4, 1, R(i) > 0.5 ? '#666b6e' : '#8c9194'); };
export const board = (d, x, y) => { F(d, x, y, 7, 9, '#4a3018'); F(d, x + 1, y + 1, 5, 7, '#fbf6e6'); F(d, x + 2, y, 3, 1, '#c9d2d6'); F(d, x + 2, y + 3, 3, 1, '#c2413a'); F(d, x + 2, y + 5, 3, 1, '#7a7466'); };
function inspections(st, d, level) { // le contrôle des navires : la torche sur la rouille et la chaîne au quai, ou personne ne regarde
  const strict = level === 'strict', y0 = 37; st.env = env(strict ? { hour: 20.35, cover: 0.35, wave: 0.7 } : { hour: 16.4, cover: 0.3, wave: 0.6 });
  if (strict) {
    rustyBow(d, 0, 2, 47, 35); apron(d, y0); F(d, 36, 9, 5, 2, '#14181c'); F(d, 38, 11, 2, 5, '#1f282e'); F(d, 36, 15, 6, 2, '#1f282e'); // l'ancre
    const link = (q) => [45 + q * 35, 6 + q * 25 + Math.sin(q * Math.PI) * 1.5]; for (let i = 0; i < 20; i++) { const [x, y] = link(i / 19); F(d, x - 1, y - 1, 4, 4, '#14181c'); F(d, x, y, 2, 2, i % 2 ? '#dfe6e8' : '#7c898f'); } // la chaîne qui la retient à quai
    F(d, 77, 32, 7, 8, '#14181c'); F(d, 78, 32, 5, 7, '#6a767c'); F(d, 78, 32, 2, 7, '#aab5ba'); F(d, 75, 28, 11, 5, '#14181c'); F(d, 76, 29, 9, 3, '#7c898f'); F(d, 76, 29, 9, 1, '#dfe6e8'); F(d, 75, 39, 11, 1, '#14181c');
    F(d, 65, 15, 7, 7, '#14181c'); F(d, 66, 16, 5, 6, '#dfe6e8'); F(d, 67, 17, 3, 5, '#34424c'); F(d, 63, 21, 11, 10, '#3a2a0a'); F(d, 64, 22, 9, 8, '#d3a234'); F(d, 64, 22, 9, 1, '#ffe9a0'); F(d, 64, 22, 1, 8, '#f3cf62'); F(d, 72, 23, 1, 7, '#8f6a22'); F(d, 68, 24, 2, 2, '#2a1c06'); F(d, 68, 26, 1, 2, '#2a1c06'); // et son cadenas
    who(d, 50, y0 + 4, { dir: -1, coat: '#d9c23a', hat: 'helmet', vest: true, legs: '#2b3a4c', near: [41, 22], far: [44, 30] });
    board(d, 38, 29); F(d, 38, 22, 4, 3, '#14181c'); F(d, 37, 21, 2, 5, '#22282c'); F(d, 36, 22, 1, 3, '#fff6cf', 1, '#fff2c0');
    st.light(34, 22, 30, [1.7, 1.65, 1.45], 1); st.light(10, 10, 60, [0.45, 0.45, 0.45], 1); st.light(66, -6, 62, [1.25, 1.15, 0.95], 0); st.light(68, 24, 16, [0.5, 0.42, 0.25], 1); st.light(51, 18, 18, [0.4, 0.38, 0.32], 1);
  } else {
    const X = 46; F(d, 3, 2, 12, 8, '#e4e6de'); F(d, 3, 2, 12, 1, '#ffffff'); F(d, 4, 4, 10, 2, '#2c4a5a'); F(d, 7, -1, 4, 3, '#a8342a'); F(d, 24, 3, 1, 7, '#8b979d'); F(d, 22, 5, 5, 1, '#8b979d'); rustyBow(d, 0, 9, X, 23); // le navire rouillé repart
    for (let i = 0; i < 12; i++) F(d, X - 2 - i * 4 + R(i) * 3, 31 + (i % 3), 4, 1, '#f4fdff'); F(d, X - 6, 30, 5, 2, '#ffffff'); apron(d, y0);
    // L'inspecteur, le dos tourné, derrière son journal : son café fume, son bloc est par terre.
    crate(d, 72, 41, 11, 9, '#a9733f'); F(d, 75, 28, 4, 4, '#f2efe6'); F(d, 79, 29, 1, 2, '#f2efe6'); F(d, 75, 28, 4, 1, '#5a3420'); for (const [x, y] of [[76, 26], [77, 25], [76, 24], [77, 22]]) F(d, x, y, 1, 1, '#ffffff', 0.8);
    F(d, 46, 30, 2, 12, '#3c6788'); F(d, 46, 33, 12, 2, '#5a92b4'); F(d, 47, 35, 1, 7, '#2a4a62'); F(d, 57, 35, 1, 7, '#2a4a62'); F(d, 46, 22, 1, 12, '#5a92b4');
    F(d, 56, 31, 9, 3, '#2b3a4c'); F(d, 63, 33, 3, 8, '#2b3a4c'); F(d, 63, 40, 6, 2, '#14181c'); F(d, 54, 32, 8, 2, '#1f2a38'); F(d, 48, 22, 8, 11, '#d9c23a'); F(d, 48, 22, 1, 11, '#a08a22'); F(d, 48, 26, 8, 1, '#f7f3d8'); F(d, 48, 30, 8, 1, '#f7f3d8'); F(d, 50, 16, 5, 6, '#d0a078'); F(d, 50, 16, 1, 5, '#4a3524'); F(d, 54, 18, 1, 1, '#22181a'); F(d, 50, 12, 5, 1, '#ffffff'); F(d, 49, 13, 7, 3, '#e9ecec'); F(d, 49, 15, 8, 1, '#aeb6b8');
    F(d, 54, 24, 6, 2, '#ecd65a'); F(d, 59, 23, 2, 3, '#d0a078'); F(d, 59, 15, 9, 13, '#8f8a7a'); F(d, 60, 15, 8, 12, '#f4efdf'); F(d, 61, 17, 6, 2, '#3a3830'); for (const y of [20, 22, 24]) { F(d, 61, y, 2, 1, '#9a9484'); F(d, 64, y, 3, 1, '#9a9484'); } F(d, 59, 14, 1, 13, '#d8d0b8');
    board(d, 35, 33); st.light(56, 24, 26, [0.35, 0.32, 0.26], 1);
  }
  return { HZ: 29, WL: 31, sun: strict ? [0, 0, 0] : [72, 13, 5], moon: [0, 0, 0] };
}

const dog = (d, x, y) => { // le chien, le museau à gauche
  F(d, x + 4, y - 8, 9, 4, '#7a4f2c'); F(d, x + 4, y - 8, 9, 1, '#2e2018'); F(d, x + 6, y - 7, 5, 1, '#2e2018'); for (const a of [4, 6, 10, 12]) F(d, x + a, y - 4, 1, 4, a % 4 ? '#5f3c20' : '#8a5c36'); F(d, x + 13, y - 9, 1, 3, '#2e2018'); F(d, x + 14, y - 11, 1, 3, '#2e2018');
  F(d, x + 2, y - 10, 4, 4, '#8a5c36'); F(d, x + 4, y - 12, 1, 2, '#2e2018'); F(d, x + 2, y - 11, 1, 1, '#2e2018'); F(d, x - 1, y - 8, 3, 2, '#5f3c20'); F(d, x - 1, y - 8, 1, 1, '#0e0a08'); F(d, x + 2, y - 9, 1, 1, '#0e0a08'); F(d, x + 5, y - 7, 1, 3, '#c2413a');
};
const box = (d, x, y, w, h, c = '#b07a44') => { F(d, x, y - h, w, h, '#3a2414'); F(d, x + 1, y - h + 1, w - 2, h - 2, c); for (let a = 4; a < w - 1; a += 5) F(d, x + a, y - h + 1, 1, h - 2, shade(c, -0.28)); F(d, x + 1, y - h + 1, w - 2, 1, shade(c, 0.4)); for (const b of [3, h - 4]) { F(d, x + 1, y - h + b, w - 2, 2, shade(c, 0.14)); F(d, x + 1, y - h + b + 2, w - 2, 1, shade(c, -0.35)); } };
function customs(st, d, level) { // la halle de la douane : on dort, on tamponne, on ouvre, on vide tout
  const lax = level === 'lax', strict = level === 'strict', serious = level === 'serious', y0 = 36;
  st.env = env({ hour: lax ? 15 : level === 'average' ? 10.5 : serious ? 20.6 : 21.9, cover: 0.2 });
  panel(d, 0, 0, W, y0, strict ? '#56656f' : '#71828a'); F(d, 0, y0, W, 8, '#6a6e6e'); F(d, 0, y0, W, 1, '#a3a8a6'); for (let x = -4; x < W; x += 12) F(d, x + 3, y0 + 4, 7, 1, '#585c5c');
  // Le portail sur le quai.
  const gx = 58, gw = 27; F(d, gx - 2, 4, gw + 4, y0 - 4, '#2b363c'); F(d, gx - 1, 5, gw + 2, 3, '#c9a04a'); for (let x = gx - 1; x < gx + gw; x += 6) F(d, x, 5, 3, 3, '#1c1712');
  if (strict || serious) { for (let y = 8; y < y0; y++) F(d, gx, y, gw, 1, y % 3 ? '#4d5b63' : '#36424a'); F(d, gx + 11, 31, 5, 2, '#22282c'); }
  else { d.g.clearRect(gx, 8, gw, y0 - 8); d.k.clearRect(gx, 8, gw, y0 - 8); F(d, gx, y0 - 5, gw, 5, '#8c9194'); F(d, gx, y0 - 5, gw, 1, '#c3c8ca'); F(d, gx, 20, 15, 10, '#8a2c24', 0.86); F(d, gx, 16, 12, 5, '#34566a', 0.86); F(d, gx, 11, 6, 5, '#e4e6de', 0.86); F(d, gx + 19, 10, 1, 20, '#c2953a', 0.86); F(d, gx + 12, 10, 14, 1, '#c2953a', 0.86); F(d, gx + 13, 11, 1, 6, '#c2953a', 0.86); }
  if (lax) { // il dort, casquette sur les yeux, et les caisses passent
    F(d, 9, 23, 2, 18, '#5a361c'); F(d, 9, 31, 12, 2, '#8a5a34'); F(d, 10, 33, 1, 8, '#46290f'); F(d, 19, 33, 1, 8, '#46290f');
    box(d, 27, 41, 11, 8); F(d, 18, 30, 12, 3, '#1d2b45'); F(d, 29, 29, 5, 3, '#1d2b45'); F(d, 33, 27, 2, 5, '#14181c'); F(d, 31, 31, 3, 2, '#14181c');
    F(d, 11, 20, 8, 12, '#2c4470'); F(d, 11, 20, 1, 12, '#1d2f50'); F(d, 13, 26, 8, 2, '#4d6a9c'); F(d, 20, 26, 2, 2, '#d0a078'); F(d, 16, 23, 1, 1, '#f0c860'); F(d, 11, 15, 6, 5, '#d0a078'); F(d, 11, 15, 1, 4, '#4a3524'); F(d, 15, 19, 2, 1, '#a87a56'); F(d, 12, 12, 6, 3, '#f4f1e8'); F(d, 13, 15, 5, 1, '#1d2b45'); F(d, 15, 16, 5, 1, '#10182a'); F(d, 17, 13, 1, 1, '#f0c860');
    box(d, 62, 39, 17, 10); box(d, 64, 29, 14, 9, '#9a6636'); F(d, 60, 39, 21, 1, '#c2413a'); F(d, 80, 20, 1, 20, '#c2413a'); F(d, 63, 40, 3, 3, '#14181c'); F(d, 75, 40, 3, 3, '#14181c');
    who(d, 48, 42, { dir: 1, coat: '#c96a3a', hat: 'helmet', legs: '#34506a', near: [60, 27], far: [60, 23] }); st.light(70, 12, 46, [0.5, 0.46, 0.36], 1); st.light(16, 22, 28, [0.45, 0.42, 0.36], 1);
  } else {
    const cx = 32, cw = 24, ch = 15, cy = 41;
    if (strict) { who(d, 64, 39, { dir: -1, near: [54, 21], far: [55, 26] }); F(d, 47, 17, 7, 5, '#3a2414'); F(d, 48, 18, 5, 3, '#d8b070'); F(d, 50, 18, 1, 3, '#7d5530'); }
    if (serious || strict) { F(d, cx + 1, cy - ch - 1, cw - 2, 4, '#1c1008'); for (let i = 0; i < 16; i++) F(d, cx + 2 + R(i) * (cw - 5), cy - ch - 2 + R(i * 3) * 3, 2, 1, i % 3 ? '#e0bc6a' : '#a88440'); }
    box(d, cx, cy, cw, ch - (serious || strict ? 1 : 0)); if (!serious && !strict) { F(d, cx - 1, cy - ch - 1, cw + 2, 2, '#3a2414'); F(d, cx - 1, cy - ch - 1, cw + 2, 1, '#dca870'); }
    if (level === 'average') { F(d, cx + 5, cy - ch - 2, 12, 1, '#fbf6e6'); F(d, cx + 9, cy - ch - 6, 5, 4, '#5a361c'); F(d, cx + 9, cy - ch - 3, 5, 1, '#c2413a'); F(d, cx + 10, cy - ch - 9, 3, 3, '#a87044'); who(d, 27, 41, { dir: 1, near: [41, 17] }); F(d, 41, 17, 4, 3, '#d0a078'); }
    if (serious || strict) { // le couvercle contre la caisse, la torche dedans
      if (serious) for (let i = 0; i < 17; i++) { F(d, cx + cw + 1 + i * 0.35, cy - 17 + i, 2, 1, '#dca870'); F(d, cx + cw + 3 + i * 0.35, cy - 17 + i, 1, 1, '#6e4624'); }
      who(d, 23, 41, { dir: 1, near: [34, 20], far: [33, 25] }); F(d, 34, 20, 5, 3, '#14181c'); F(d, 39, 20, 1, 3, '#fff6cf', 1, '#fff2c0'); st.light(45, 24, 15, [1.5, 1.3, 0.85], 1); st.light(44, 25, 30, [0.55, 0.46, 0.28], 1);
    }
    if (strict) { // tout est sorti, le chien cherche, le gyrophare tourne
      dog(d, 66, 42); for (const [x, y, w, c] of [[4, 42, 7, '#c89a5c'], [11, 42, 6, '#b8874a'], [7, 37, 7, '#d8b070']]) { F(d, x, y - 5, w, 5, '#3a2414'); F(d, x + 1, y - 4, w - 2, 3, c); F(d, x + Math.floor(w / 2), y - 4, 1, 3, '#7d5530'); F(d, x + 1, y - 4, w - 2, 1, '#f0cf96'); }
      F(d, 50, 1, 7, 1, '#22282c'); F(d, 51, 2, 5, 4, '#e0402c', 1, '#c02818'); F(d, 52, 2, 2, 2, '#ffd0c0', 1, '#ff9080'); st.light(53, 4, 30, [0.9, 0.14, 0.1], 1);
      for (const x of [14, 76]) { F(d, x - 4, 1, 9, 2, '#2f6d62'); F(d, x - 2, 3, 5, 1, '#fff2c0', 1, '#ffe7a0'); st.light(x, 3, 52, [1.35, 1.22, 1.0], 0); }
    }
    if (strict || serious) { st.light(24, 20, 24, [0.5, 0.46, 0.4], 1); st.light(70, 26, 28, [0.55, 0.52, 0.46], 1); if (serious) { F(d, 22, 2, 9, 2, '#2f6d62'); F(d, 24, 4, 5, 1, '#fff2c0', 1, '#ffe7a0'); st.light(26, 4, 56, [1.5, 1.3, 0.95], 0); } }
    else st.light(30, 14, 40, [0.35, 0.33, 0.28], 1);
  }
  return { HZ: 30, WL: 400, sun: lax ? [76, 13, 3] : [0, 0, 0], moon: [0, 0, 0] };
}

// ---------- Les scènes : <case>-<état> ----------
export const SCENES = {
  ...Object.fromEntries(Object.keys(DUES).map((k) => [`dues-${k}`, (st, d) => dues(st, d, k)])),
  ...Object.fromEntries(['lax', 'average', 'serious', 'strict'].map((k) => [`customs-${k}`, (st, d) => customs(st, d, k)])),
  ...Object.fromEntries(['rare', 'strict'].map((k) => [`inspections-${k}`, (st, d) => inspections(st, d, k)])),
  ...Object.fromEntries(Object.keys(SEAS).map((k) => [`draught-${k}`, (st, d) => depth(st, d, k)])),
  ...Object.fromEntries(Object.keys(PUMP).map((k) => [`fuel-${k}`, (st, d) => fuel(st, d, k)])),
};
