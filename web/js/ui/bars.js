// Les deux barres, en haut et à droite, taillées dans une même matière (choix du propriétaire, 2027-01-02 : « let some people choose
// their material color and type »). L'acier brossé d'abord ; les autres se choisissent dans « L'apparence du jeu » (ui/looks.js).
// Ici : les matières, ce qui les tient (fixing), la barre de droite (panel), celle du haut (strip), ses trois rivets (rivets) et l'angle
// qui les relie (corner). On compte en points : 1 point = 2 pixels de l'écran en 2560 × 1440 ; les rivets sont peints au demi-point.
// ui/rail.js pose tout cela ; rien ici ne lit la partie.
import { mix } from './advisorkit.js';
import { canvas, PANEL_W } from './railart.js';
import { noise } from './railoffice.js';
import { KEYS, read, write } from './storage.js';
import { disc, lit, relief } from './relief.js';
import { rgb } from './pixmath.js';

export const BAR_LOOKS = [['steel', 'Acier brossé'], ['slate', 'Gris marine'], ['green', 'Vert du port'], ['cream', 'Paquebot blanc'], ['rust', 'Vieille tôle'], ['teak', 'Pont de teck'], ['mahogany', 'Acajou verni']];
let look = null;
export const barLook = () => (look ??= BAR_LOOKS.some(([id]) => id === read(KEYS.barLook)) ? read(KEYS.barLook) : BAR_LOOKS[0][0]);
export function setBarLook(v) { look = v; write(KEYS.barLook, v); }

const INK = '#1c2a33', BRASS = ['#c39a4b', '#f3dc9f', '#7d5a22'];
// base, hi, lo, dark : la couleur, l'arête au jour, l'arête à l'ombre, le joint ; deep : une matière foncée, les noms y sont écrits en
// clair ; rivet : [milieu, lumière, ombre] ; fix : ce qui tient la barre, un rivet d'office ; grain : ce qui fait la matière.
export const BARS = {
  steel: { base: '#a9b1b5', hi: '#dfe5e7', lo: '#7d868b', dark: '#4b545a', rivet: ['#bcc4c7', '#ffffff', '#6d777c'], grain: brushed },
  slate: { base: '#4a636e', hi: '#7b95a0', lo: '#364953', dark: '#22323a', deep: true, rivet: ['#5b7682', '#a4b9c1', '#2a3c45'], grain: painted },
  green: { base: '#356f69', hi: '#6fa9a1', lo: '#26524e', dark: '#173532', deep: true, rivet: ['#43837c', '#8dc2ba', '#1f4844'], grain: painted },
  cream: { base: '#d6d8d4', hi: '#ffffff', lo: '#aeb3b1', dark: '#7b8385', rivet: BRASS, grain: painted },
  rust: { base: '#565f65', hi: '#8f979b', lo: '#3f474c', dark: '#262c30', deep: true, rivet: ['#6f767a', '#aab0b3', '#33393d'], grain: rusted },
  teak: { base: '#c99a60', hi: '#e9c590', lo: '#9a6d3e', dark: '#5d3d20', rivet: ['#b07b42', '#d6a768', '#80552b'], fix: 'plug', grain: planked },
  mahogany: { base: '#6b3322', hi: '#a8624a', lo: '#4a2016', dark: '#2a110b', deep: true, rivet: BRASS, fix: 'screw', grain: varnished },
};

// ---------- Les matières ----------
// Un bruit lisse, à l'échelle s ; puis trois échelles ensemble.
const soft = (x, y, s) => {
  const X = x / s, Y = y / s, i = Math.floor(X), j = Math.floor(Y), f = (t) => t * t * (3 - 2 * t), u = f(X - i), v = f(Y - j);
  return (noise(i, j) * (1 - u) + noise(i + 1, j) * u) * (1 - v) + (noise(i, j + 1) * (1 - u) + noise(i + 1, j + 1) * u) * v;
};
const cloud = (x, y, s) => soft(x, y, s) * 0.55 + soft(x + 31, y + 17, s / 2) * 0.3 + soft(x + 7, y + 53, s / 4) * 0.15;
const shine = (a, b) => Math.exp(-(((a % 230) - 90 - b * 0.7) ** 2) / 900); // un reflet en biais, tous les 230 points
// La couleur d'un point : a, sa place dans la longueur de la barre ; b, dans sa largeur.
function brushed(M, a, b) {
  const k = noise(b, a >> 5) * 0.7 + noise(b, (a + 13) >> 3) * 0.3, s = shine(a, b), col = mix(M.base, k > 0.5 ? M.hi : M.lo, Math.abs(k - 0.5) * 0.75);
  return s > 0.12 ? mix(col, '#ffffff', Math.round(s * 4) / 4 * 0.35) : col;
}
function painted(M, a, b) {
  const n = noise(a >> 1, b >> 1);
  return n > 0.9 ? mix(M.base, M.hi, 0.13) : n < 0.1 ? mix(M.base, M.lo, 0.16) : M.base;
}
// La rouille ronge la tôle par les bords, loin des mots. Une plaque de rouille : la peinture se soulève autour (un trait clair), la
// croûte a trois bruns et des trous ; il en coule des traînées, vers le bas de l'écran. up : la barre est debout.
const RUST = ['#8c4f2b', '#743e20', '#5a2e18'], PIT = '#351c11', DRIP = '#7d4526';
const eaten = (x, y, mid) => soft(x + 300, y + 200, 17) * 0.62 + soft(x + 31, y + 17, 6) * 0.3 + noise(x, y) * 0.08 - mid * 0.34 - 0.56; // plus de 0 : rouillé
function rusted(M, a, b, up) {
  const x = up ? b : a, y = up ? a : b, mid = (c) => 1 - Math.min(1, Math.abs(c - (up ? 37 : 27)) / 27) ** 4, at = (i, j) => eaten(x + i, y + j, mid(up ? b + i : b + j)), f = at(0, 0);
  if (f > 0) {
    if (at(-1, -1) <= 0) return PIT; // la peinture fait de l'ombre sur la croûte
    const k = soft(x + 9, y + 4, 4) * 0.6 + noise(x, y) * 0.4;
    return f > 0.03 && k < 0.24 ? PIT : f < 0.02 ? RUST[1] : k > 0.66 ? RUST[0] : k > 0.42 ? RUST[1] : RUST[2];
  }
  if (at(1, 1) > 0) return mix(M.base, M.hi, 0.7); // le bord soulevé, au jour
  const n = noise(x, y >> 2), col = mix(M.base, n > 0.5 ? M.hi : M.lo, Math.abs(n - 0.5) * 0.35), run = noise(x, 77);
  if (run > 0.35) for (let j = 2; j < run * 24; j += 3) if (at(0, -j) > 0) return mix(col, DRIP, 0.7 * (1 - j / (run * 24)));
  return col;
}
// Le teck du pont : une seule planche large, sans joint (les mots passent dessus), au fil long et calme qui ondule à peine.
function planked(M, a, b) {
  const c = b + (soft(a, b * 0.5, 90) - 0.5) * 16, ring = Math.sin(c * 1.15 + soft(a, c * 3, 60) * 5), pore = noise(b, (a + b * 11) >> 4);
  const col = mix(M.base, ring > 0 ? M.hi : M.lo, Math.abs(ring) * 0.26);
  return pore < 0.12 ? mix(col, M.lo, 0.34) : pore > 0.94 ? mix(col, M.hi, 0.3) : col;
}
// Une seule planche d'acajou, vernie : de longues veines et les reflets du vernis.
function varnished(M, a, b) {
  const v = Math.sin((b + cloud(a * 0.5, b, 46) * 46) * 0.85) * 0.5 + (noise(b, a >> 4) - 0.5) * 0.7, s = shine(a, b);
  const col = mix(M.base, v > 0 ? M.hi : M.lo, Math.abs(v) * 0.55);
  return s > 0.12 ? mix(col, '#ffd9b8', Math.round(s * 4) / 4 * 0.16) : col;
}

const pen = (c) => { const g = c.getContext('2d'); return (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }; };
// Ce qui tient la barre, en pixels fins, dans un carré de FIX. La tôle est rivetée ; le bois ne l'est jamais (réponse à
// sa question du 2027-01-02, « poincons should still appear on wood? ») : le teck d'un pont cache ses vis sous des bouchons du même bois, posés fil en
// travers, et l'acajou porte des vis de laiton à tête plate, chacune arrêtée où la main l'a laissée. i : son rang ; up : la barre est debout.
const FIX = 14, MID = FIX / 2, kept = new Map();
function fixing(id, i, up) {
  const { rivet: [mid, hi, lo], fix = 'rivet', dark } = BARS[id], n = fix === 'rivet' ? 0 : i % 5, key = `${id}${n}${up}`;
  if (kept.has(key)) return kept.get(key);
  const c = canvas(FIX, FIX), g = c.getContext('2d'), turn = [0.5, 2.1, 1.2, 2.8, 0.1][n], across = (x, y) => -x * Math.sin(turn) + y * Math.cos(turn); // across : l'écart à la fente d'une vis
  const ramp = [mix(lo, '#000000', 0.35), lo, mix(mid, lo, 0.35), mid, mix(mid, hi, 0.55), hi].map(rgb), parts = {
    rivet: [{ sd: disc(0, 0, 4.7), edge: 0.7, v: (x, y) => { const k = Math.hypot(x, y) / 4.7, z = Math.sqrt(Math.max(0.05, 1 - k * k * 0.9)), l = lit([x / 4.7, y / 4.7, z]); return 0.1 + 0.78 * l + 0.5 * l ** 18 - (k > 0.82 && x + y > 0 ? 0.14 : 0); } }],
    plug: [{ sd: disc(0, 0, 4.9), edge: 0.9, v: (x, y) => { const [a, b] = up ? [y, x] : [x, y]; return [0.5, 0.64, 0.56, 0.44, 0.6][n] + 0.17 * Math.sin(a * 2.1 + n * 2 + 0.7 * Math.sin(b * 0.45 + n)); } }],
    screw: [{ sd: disc(0, 0, 4.9), edge: 0.8, v: (x, y) => { const t = across(x, y), k = Math.hypot(x, y); return Math.abs(t) < 0.75 ? 0 : t > 0.75 && t < 1.6 ? 1 : 0.62 + 0.26 * (-x - y) / 5 - (k > 4 && x + y > 0 ? 0.2 : 0) + (k > 4 && x + y < -2 ? 0.2 : 0); } }],
  }[fix];
  relief(g, parts.map((p) => ({ ...p, ramp })), { ox: -MID, oy: -MID, ink: rgb(mix(dark, '#000000', fix === 'rivet' ? 0.2 : 0)) });
  const out = canvas(FIX + 2, FIX + 2), o = out.getContext('2d');
  if (fix === 'rivet') { o.fillStyle = 'rgba(8, 14, 18, 0.34)'; o.beginPath(); o.arc(MID + 1.5, MID + 2, 5.4, 0, 7); o.fill(); } // seul un rivet dépasse : il fait de l'ombre
  o.drawImage(c, 0, 0);
  kept.set(key, out);
  return out;
}

// La matière d'une barre, debout (à droite) ou couchée (en haut), peinte une fois pour la plus grande longueur vue : la fenêtre change
// de taille sans la repeindre. Une seule matière est gardée.
const sheets = { up: null, flat: null };
function plate(id, way, long, wide) {
  const old = sheets[way];
  if (old?.id === id && old.long >= long && old.wide >= wide) return old.c;
  const M = BARS[id], n = Math.ceil(long) + 100, up = way === 'up', c = up ? canvas(wide, n) : canvas(n, wide), r = pen(c);
  for (let a = 0; a < n; a++) for (let b = 0; b < wide; b++) r(up ? b : a, up ? a : b, 1, 1, M.grain(M, a, b, up));
  sheets[way] = { id, long: n, wide, c };
  return c;
}

// ---------- La barre de droite ----------
// seams : les joints ; blanks : [x, y, w, h] des emplacements des boutons, chacun fermé d'une plaque vissée (on ne la voit que si le
// bouton n'est pas encore là : première partie, pas de conseiller) ; rounds : [x, y, d], pareil pour les médailles. Au demi-point.
export function panel(id, h, { seams, blanks, rounds }) {
  const M = BARS[id], w = PANEL_W, c = canvas(w * 2, h * 2), g = c.getContext('2d'), r = pen(c), hole = mix(M.base, M.lo, 0.25);
  g.scale(2, 2); g.imageSmoothingEnabled = false;
  g.drawImage(plate(id, 'up', h, PANEL_W), 0, 0);
  r(0, 0, 1, h, INK); r(1, 0, 1, h, M.hi); r(2, 0, 1, h, mix(M.base, M.hi, 0.45)); r(w - 1, 0, 1, h, M.lo); r(0, 0, w, 1, M.dark); r(1, 1, w - 1, 1, M.hi);
  for (const y of seams) { r(1, y, w - 1, 1, M.dark); r(1, y + 1, w - 1, 1, M.hi); }
  for (let y = 8, i = 0; y < h - 6; y += 13, i++) g.drawImage(fixing(id, i, true), 3, y - 1, FIX / 2 + 1, FIX / 2 + 1);
  const screw = (x, y) => { r(x, y, 3, 3, M.lo); r(x, y, 2, 2, M.hi); r(x + 1, y + 1, 1, 1, M.dark); };
  for (const [x, y, a, b] of blanks) {
    r(x, y, a, b, M.lo); r(x, y, a, 1, M.dark); r(x, y, 1, b, M.dark); r(x + 1, y + b - 1, a - 1, 1, M.hi); r(x + a - 1, y + 1, 1, b - 1, M.hi);
    r(x + 2, y + 2, a - 4, b - 4, hole);
    for (const [i, j] of [[4, 4], [a - 7, 4], [4, b - 7], [a - 7, b - 7]]) screw(x + i, y + j);
  }
  for (const [X, Y, d] of rounds) {
    const R = d / 2;
    for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) {
      const q = Math.hypot(x + 0.5 - R, y + 0.5 - R), light = x + y < d;
      if (q < R) r(X + x, Y + y, 1, 1, q > R - 1.1 ? (light ? M.dark : M.hi) : q > R - 2.2 ? M.lo : hole);
    }
    for (const [i, j] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) screw(X + Math.round(R + i * (R - 6)) - 1, Y + Math.round(R + j * (R - 6)) - 1);
  }
  return c;
}

// ---------- La barre du haut ----------
// w, h : px de l'écran ; k : un point, en px. L'acier y est brossé dans la longueur : de longues rayures, trois reflets.
export function strip(id, w, h, k) {
  const M = BARS[id], c = canvas(w, h), g = c.getContext('2d'), W = w / k, H = h / k;
  const r = (x, y, a, b, col) => { const X = Math.round(x * k), Y = Math.round(y * k); g.fillStyle = col; g.fillRect(X, Y, Math.round((x + a) * k) - X, Math.round((y + b) * k) - Y); };
  if (M.grain === brushed) {
    const G = g.createLinearGradient(0, 0, 0, h);
    [[0, mix(M.base, M.hi, 0.55)], [0.5, M.base], [1, mix(M.base, M.lo, 0.25)]].forEach(([at, col]) => G.addColorStop(at, col));
    g.fillStyle = G; g.fillRect(0, 0, w, h);
    for (let i = 0; i < W * 2; i++) r(noise(i, 3) * (W + 200) - 200, Math.floor(noise(i, 1) * H), 30 + noise(i, 2) * 210, 1, `${noise(i, 4) > 0.5 ? M.hi : M.lo}${noise(i, 5) > 0.7 ? '2c' : '14'}`);
    for (const [at, wide, a] of [[0.16, 130, 0.34], [0.48, 210, 0.24], [0.81, 150, 0.34]]) {
      const R = g.createLinearGradient(-wide * k / 2, 0, wide * k / 2, 0);
      R.addColorStop(0, '#ffffff00'); R.addColorStop(0.5, `rgba(255, 255, 255, ${a})`); R.addColorStop(1, '#ffffff00');
      g.save(); g.transform(1, 0, -0.9, 1, w * at, 0); g.fillStyle = R; g.fillRect(-wide * k / 2, 0, wide * k, h); g.restore();
    }
  } else { g.imageSmoothingEnabled = false; g.drawImage(plate(id, 'flat', W, Math.ceil(H)), 0, 0, W, H, 0, 0, w, h); }
  r(0, 0, W, 1, M.hi); r(0, H - 2, W, 1, M.lo); r(0, H - 1, W, 1, INK);
  return c;
}
// Une colonne de trois rivets, entre l'argent et la réputation (« one line of poincons », 2027-01-02) ; h : sa hauteur, en points. Au demi-point.
export function rivets(id, h) {
  const c = canvas(16, h * 2), g = c.getContext('2d');
  for (let i = 0; i < 3; i++) g.drawImage(fixing(id, i + 1, false), 0, h - 34 + i * 26);
  return c;
}
// L'angle arrondi entre les deux barres : celle de droite s'évase sous celle du haut, le long d'un quart de cercle. R : son rayon. Le
// dessin va du début de l'arrondi au bord de l'écran ; ses deux premières lignes couvrent le bas de la barre du haut.
export const BEND = 16;
export function corner(id) {
  const R = BEND, M = BARS[id], w = R + PANEL_W, c = canvas(w, R + 3), r = pen(c);
  for (let y = 1; y < R + 3; y++) for (let x = 0; x < (y < 4 ? w : R + 3); x++) {
    const d = Math.hypot(x + 0.5, R + 1.5 - y) - R, up = Math.max(0, R + 1.5 - y) / R; // le centre est en bas à gauche ; up : 1 en haut de l'arc, 0 au pied
    if (d < -5) continue;
    r(x, y, 1, 1, d < 0 ? `rgba(28, 42, 51, ${(0.3 * (1 + d / 5)).toFixed(3)})` : d < 1 ? INK : y === 1 ? M.dark : d < 2 ? mix(M.hi, M.lo, up ** 2) : y === 2 ? M.hi : M.grain(M, y, x + PANEL_W - R, true));
  }
  return c;
}
