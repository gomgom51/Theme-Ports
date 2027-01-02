// Le haut des pages de victoire (choix du propriétaire, 2026-12-27) : la matière de la médaille, en grand et vivante. La toile
// d'un pavillon dans le vent, un marbre veiné d'or où passe une lumière, la houle du large, des ombres qui dérivent. Rien d'autre :
// un tableau avec des navires a été écarté, « it's showing too much about the ending ».
// La page du conseiller (ui/advisorpage.js) la reprend, avec une cinquième pour Petruța : des liasses de billets.
// Une seule toile pour toutes ces pages, que la page affichée reprend à chaque rafraîchissement. Animations coupées
// (☰ → Animations) : la même image, arrêtée.
import { h } from './dom.js';
import { swell } from './bigfilm.js';
import { hash, R, rgb } from './pixel.js';
import { animationsOn } from './motion.js';
import { pixelRatio } from './scale.js';
import { bay } from './pixmath.js';
import { stillPic, photo } from './stillpic.js';

const FRAME_MS = 80; // douze images par seconde
const STILL = 3.4;   // s : l'instant montré quand les animations sont coupées
const DOT = 1.5;     // px de l'interface par pixel du dessin (deux pixels d'écran en 1920 × 1080 et en 2560 × 1440)

// ---------- Outils ----------
// Un champ de teintes tramées : f(x, y) entre 0 et 1, de la plus sombre à la plus claire.
let image = null;
function field(g, W, H, shades, f) {
  if (image?.width !== W || image.height !== H) image = g.createImageData(W, H);
  const d = image.data, n = shades.length - 1;
  for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) {
    const c = shades[Math.max(0, Math.min(n, Math.floor(f(x, y) * n + bay(x, y))))];
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }
  g.putImageData(image, 0, 0);
}
// Un nuage de bruit doux qui se répète sans couture (256 × 128), entre 0 et 1.
const CW = 256, CH = 128, clouds = new Map();
function cloud(seed) {
  if (clouds.has(seed)) return clouds.get(seed);
  const out = new Float32Array(CW * CH), soft = (k) => k * k * (3 - 2 * k);
  let amp = 0.5, sum = 0;
  for (const s of [64, 32, 16, 8]) {
    const gw = CW / s, gh = CH / s, knot = (i, j) => (hash((i % gw) + seed * 31, (j % gh) + s) % 1000) / 1000;
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const i = Math.floor(x / s), j = Math.floor(y / s), u = soft(x / s - i), v = soft(y / s - j);
      out[y * CW + x] += amp * ((knot(i, j) * (1 - u) + knot(i + 1, j) * u) * (1 - v) + (knot(i, j + 1) * (1 - u) + knot(i + 1, j + 1) * u) * v);
    }
    sum += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  clouds.set(seed, out);
  return out;
}
const at = (c, x, y) => c[(((Math.floor(y) % CH) + CH) % CH) * CW + (((Math.floor(x) % CW) + CW) % CW)];

// ---------- Le marbre : ses veines ne bougent pas, tracées une fois par taille ----------
let stone = null;
function veins(W, H) {
  if (stone?.W === W && stone.H === H) return stone;
  const a = cloud(3), b = cloud(9), grey = new Float32Array(W * H), gold = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = at(a, x * 0.7, y * 0.9), m = at(b, x * 0.5 + 40, y * 0.6), o = y * W + x;
    const v1 = Math.abs(Math.sin(x * 0.012 + y * 0.03 + n * 7)), v2 = Math.abs(Math.sin(x * 0.02 - y * 0.024 + m * 9)), v3 = Math.abs(Math.sin(x * 0.0125 + y * 0.021 + m * 4.2 + 0.4));
    grey[o] = 0.98 - 0.5 * (1 - v1) ** 9 - 0.32 * (1 - v2) ** 14 - (1 - n) * 0.24;
    gold[o] = v3 < 0.012 + n * 0.022 ? 2 : v3 < 0.034 + n * 0.03 ? 1 : 0;
  }
  return (stone = { W, H, grey, gold });
}

// ---------- Les cinq matières ----------
const CLOTH = ['#4a0d0c', '#6e1814', '#8f241d', '#b03329', '#c9463a', '#dd6252', '#ec8570'].map(rgb);
const MARBLE = ['#a89c86', '#c6baa2', '#ddd3c0', '#ece4d5', '#f7f2e8', '#ffffff'].map(rgb), GILT = ['#8f6212', '#b78420', '#dcae46', '#ffe6a2', '#fffbe6'].map(rgb);
const DEEP = ['#0c2152', '#143273', '#1d4794'].map(rgb);
const SEA = [['#173a80', '#2a5cb4', '#7fb0ee', 4, 70], ['#1a438f', '#3168c4', '#93c0f6', 5, 58], ['#1d4c9f', '#3a76d2', '#a9d0fb', 6, 72], ['#1a4693', '#336cc8', '#bcdcff', 7, 88], ['#153a7e', '#2b60ba', '#d5eaff', 8, 104]];
const DUSK = ['#0d0719', '#1a0f30', '#2b1a4c', '#43296f', '#5b3a8c', '#7a54b0', '#a07ed2'].map(rgb);
const NOTES = ['#16382a', '#1f4f35', '#2a7549', '#358a5c', '#57a878', '#9fd0a6'].map(rgb), BAND = ['#c98f2c', '#e6bd5a', '#fbe6a6'].map(rgb);
const MATTER = {
  // Des liasses de billets rangées comme des briques : le billet du dessus (son liseré, son médaillon), la tranche, une bande de papier
  // doré ; une lumière passe dessus.
  riche(g, W, H, t) {
    const LW = 62, LH = 27, EDGE = 7, beam = ((t * 110) % (W + 420)) - 160, glow = (x, y) => Math.exp(-(((x + y * 0.8 - beam) / 50) ** 2));
    const of = (x, y) => [(x + (Math.floor(y / LH) % 2) * (LW / 2)) % LW, y % LH];
    field(g, W, H, NOTES, (x, y) => {
      const [a, b] = of(x, y), face = LH - EDGE, shine = glow(x, y) * 0.3;
      if (a < 1 || b < 1) return 0;
      if (b >= face) return (b - face) % 2 ? 0.3 : 0.12; // la tranche : les billets empilés
      if (a === 3 || a === LW - 3 || b === 3 || b === face - 3) return 0.72 + shine; // le liseré
      const q = ((a - LW * 0.66) / 7) ** 2 + ((b - face / 2) / 6) ** 2; // le médaillon
      return (q < 1 ? (q > 0.55 ? 0.8 : 0.58) : 0.46) + shine;
    });
    const d = image.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const [a, b] = of(x, y);
      if (a < 13 || a > 21 || b < 1) continue;
      d.set(BAND[Math.max(0, Math.min(2, Math.floor((b >= LH - EDGE ? 0 : 0.7) + glow(x, y) * 1.5 + bay(x, y) * 0.6)))], (y * W + x) * 4);
    }
    g.putImageData(image, 0, 0);
  },
  // De grands plis passent dans la toile ; sa trame se voit, une ligne sur trois.
  domination(g, W, H, t) {
    field(g, W, H, CLOTH, (x, y) => {
      const p = x * 0.031 + y * 0.012 - t * 1.5 + 1.1 * Math.sin(x * 0.012 - t * 0.5 + y * 0.022), fold = Math.sin(p);
      return 0.45 + 0.35 * fold + 0.1 * Math.sin(p * 2 + 1.1 + y * 0.015) + 0.03 - (y % 3 ? 0 : 0.045);
    });
  },
  // Une lumière traverse la pierre et fait briller l'or.
  reputation(g, W, H, t) {
    const S = veins(W, H), beam = ((t * 120) % (W + 420)) - 160, glow = (x, y) => Math.exp(-(((x + y * 0.8 - beam) / 46) ** 2));
    field(g, W, H, MARBLE, (x, y) => S.grey[y * W + x] + glow(x, y) * 0.16);
    const d = image.data;
    for (let o = 0; o < S.gold.length; o++) if (S.gold[o]) {
      const x = o % W, y = (o - x) / W, c = GILT[Math.max(0, Math.min(4, Math.floor(S.gold[o] - 0.4 + glow(x, y) * 2.6 + bay(x, y))))];
      d[o * 4] = c[0]; d[o * 4 + 1] = c[1]; d[o * 4 + 2] = c[2];
    }
    g.putImageData(image, 0, 0);
  },
  // Cinq rangs de houle, et des reflets qui filent.
  legend(g, W, H, t) {
    field(g, W, H, DEEP, (x, y) => y / H);
    SEA.forEach(([body, top, crest, amp, len], i) => swell(g, t * 0.9, 12 + (i * (H - 14)) / SEA.length, { amp, len, sp: 0.5 + i * 0.12, body, top, crest, seed: i * 2.3 + 1, foam: 0.34, deep: H, x1: W }));
    for (let i = 0; i < 70; i++) {
      const x = ((hash(i, 6) % (W + 60)) + t * (6 + (i % 7))) % (W + 60) - 30, y = 14 + (hash(i, 5) % Math.max(1, H - 16));
      if (hash(i, Math.floor(t * 2 + i)) % 4) R(g, x, y, 3 + (i % 7), 1, i % 5 ? '#4f8be0' : '#cfe6ff');
    }
  },
  // Deux nappes d'ombre se croisent ; de loin en loin, un éclat d'argent.
  shadow(g, W, H, t) {
    const a = cloud(5), b = cloud(12);
    field(g, W, H, DUSK, (x, y) => 0.02 + Math.max(0, at(a, x * 0.55 + t * 9, y * 0.9 + t * 1.5) * 0.62 + at(b, x * 0.8 - t * 6, y * 1.3 + 30) * 0.5 - 0.2) ** 1.35 * 1.28 - (y / H) * 0.08);
    for (let i = 0; i < 16; i++) {
      const k = Math.sin(t * 1.3 + i * 2.1), x = hash(i, 71) % W, y = hash(i, 72) % H;
      if (k > 0.85) { R(g, x - 1, y, 3, 1, '#c9d2dc'); R(g, x, y - 1, 1, 3, '#c9d2dc'); }
      if (k > 0.55) R(g, x, y, 1, 1, '#f2f4f8');
    }
  },
};

// ---------- La toile ----------
let canvas = null, shown = null, raf = 0, last = 0;
function paint() {
  const side = Math.max(2, Math.round(DOT * pixelRatio())), px = (v) => Math.max(1, Math.round((v * pixelRatio()) / side));
  if (!canvas.clientWidth) return; // pas encore à l'écran
  const W = px(canvas.clientWidth), H = px(canvas.clientHeight);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const g = canvas.getContext('2d');
  MATTER[shown](g, W, H, animationsOn() ? performance.now() / 1000 : STILL);
}
function step(now) {
  if (!canvas.isConnected || !animationsOn()) { raf = 0; return; }
  raf = requestAnimationFrame(step);
  if (document.hidden || now - last < FRAME_MS) return;
  last = now;
  paint();
}
/** La matière d'une victoire, à poser en fond ; sa taille suit celle que lui donne la feuille de style. */
export function victoryArt(kind) {
  if (!canvas) {
    canvas = h('canvas.vt-art', { 'aria-hidden': 'true' });
    if (typeof ResizeObserver === 'function') new ResizeObserver(paint).observe(canvas);
  }
  if (kind !== shown) { shown = kind; if (canvas.isConnected) paint(); }
  if (!raf && animationsOn()) raf = requestAnimationFrame(step);
  return canvas;
}

// ---------- La médaille ----------
// La grande médaille de la page : le dessin de l'icône en métal et en émail, à un point par pixel de l'écran (choix du propriétaire,
// 2027-01-02 : en grand, l'icône plate paraissait « a bit simple compared to the rest of the game »). Peinte par tools/victory-medals/ en
// deux tailles ; entre les deux, la plus proche est réduite ou agrandie en douceur. Ailleurs (panneau de commande, boutons), l'icône reste.
/** La grande médaille d'une victoire, qui remplit son cadre. */
export const victoryMedal = (state, kind) => stillPic(state, `medal-${kind}`, '', (g, W, H) => {
  const pic = photo(`img/medals/${kind}-${W > 133 ? 152 : 114}.webp`); if (!pic) return; // pas encore là : stillpic.js repeint à son arrivée
  g.imageSmoothingEnabled = pic.width !== W; g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, W, H);
});
