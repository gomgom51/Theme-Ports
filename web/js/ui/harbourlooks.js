// À quoi ressemble la côte de chaque port : le relief, la ville, le monument qu'on reconnaît, les couleurs des entrepôts et
// des grues. Le port vivant (livingharbour.js) le montre derrière son quai, et la mer vivante (livingsea.js) à l'horizon au
// départ et à l'arrivée ; elle y ajoute les caps que la route double (SEAMARKS). Rien ici ne vient de la simulation.
import { Duo, F, L, R, shade } from './livingstage.js';
import { rnd } from './pixmath.js';
import { keep } from './bigfilm.js';

// ---------- Le crayon : mètres au-dessus du sol, tailles réduites ensemble (k), éloignement (al) ----------
export class Pen {
  constructor(d, X, Y, k = 1, al = 0.72) { Object.assign(this, { d, X, Y, k, al, hi: 0 }); } // hi : le plus haut point dessiné
  r(x, y, w, h, c, e = null) { const { k } = this, H = Math.max(1, h * k); this.hi = Math.max(this.hi, y + h); F(this.d, this.X + x * k, this.Y - y * k - H, Math.max(1, w * k), H, c, this.al, e); }
  l(x0, y0, x1, y1, c) { const { X, Y, k } = this; this.hi = Math.max(this.hi, y0, y1); L(this.d, X + x0 * k, Y - y0 * k, X + x1 * k, Y - y1 * k, c, this.al); }
  // Une forme pleine, colonne par colonne : fn(u) donne la hauteur, u va de 0 à 1 ; tex la moucheté.
  hill(x0, x1, fn, c, { top = null, tex = false, y = 0 } = {}) {
    const { X, Y, k, al, d } = this, a = Math.round(X + x0 * k), b = Math.round(X + x1 * k), yb = Math.round(Y - y * k);
    for (let x = Math.max(0, a); x < Math.min(d.w, b); x++) {
      const h = Math.round(Math.max(0, fn((x + 0.5 - a) / (b - a))) * k);
      if (!h) continue;
      this.hi = Math.max(this.hi, y + h / k);
      F(d, x, yb - h, 1, h, c, al);
      if (top) F(d, x, yb - h, 1, Math.min(h, 1 + Math.round(R(x) * 2 * k)), top, al);
      if (tex) for (let i = yb - h + 1; i < yb; i += 2) if (R(x * 91 + i * 7) > 0.62) F(d, x, i, 1, 1, shade(c, R(x + i * 5) > 0.5 ? 0.13 : -0.16), al);
    }
  }
  dome(x, y, r, c, ry = r) { this.hill(x - r, x + r, (u) => ry * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)), c, { y }); }
  roof(x, y, w, h, c) { this.hill(x, x + w, (u) => h * (1 - Math.abs(2 * u - 1)), c, { y }); }
  // Pont suspendu ou à haubans : tablier de x0 à x1, pylônes aux abscisses posts.
  bridge(x0, x1, deck, posts, top, c, cable) {
    for (const p of posts) this.r(p, 0, 2, top, c);
    this.r(x0, deck, x1 - x0, 2, c);
    const ends = [x0, ...posts, x1];
    for (let i = 0; i < ends.length - 1; i++) {
      const a = ends[i], b = ends[i + 1], ha = i ? top : deck, hb = i < ends.length - 2 ? top : deck;
      let px = a, py = ha;
      for (let j = 1; j <= 10; j++) { const u = j / 10, x = a + (b - a) * u, y = i && i < ends.length - 2 ? ha - (top - deck - 3) * 4 * u * (1 - u) : ha + (hb - ha) * u ** (hb > ha ? 1.6 : 0.62); this.l(px, py, x, y, cable); px = x; py = y; }
    }
  }
}

// ---------- Le relief ----------
function ridge(d, HZ, k, al, seed, amp, base, c, { top = null, tex = false } = {}) {
  for (let x = 0; x < d.w; x++) {
    const X = x / k, h = Math.max(0, base + amp * (0.55 * Math.sin(X * 0.016 + seed) + 0.3 * Math.sin(X * 0.041 + seed * 2.3) + 0.15 * Math.sin(X * 0.11 + seed * 5))) * k;
    const y = Math.round(HZ - h - (tex ? R(x * 3 + seed) * 2 : 0));
    F(d, x, y, 1, HZ - y, c, al);
    if (top) F(d, x, y, 1, tex ? 1 : (2 + R(x + seed) * 5) * k, top, al);
    if (tex) for (let i = y + 2; i < HZ; i += 2) if (R(x * 91 + i * 7 + seed) > 0.62) F(d, x, i, 1, 1, shade(c, R(x + i * 5) > 0.5 ? 0.13 : -0.16), al);
  }
}
// Pics enneigés : la neige tient sur le tiers du haut.
function peaks(d, HZ, k, al, seed, high, c, snow = '#f2f6fa') {
  for (let x = 0; x < d.w; x++) {
    const X = x / k + seed * 50, saw = (p, a) => a * (1 - Math.abs(((X / p) % 1) * 2 - 1)) ** 1.25, h = (saw(83, 0.55) + saw(47, 0.3) + saw(19, 0.15)) * high * k, y = Math.round(HZ - h - R(x) * 1.5);
    F(d, x, y, 1, HZ - y, c, al);
    const s = Math.round(h * (0.3 + 0.25 * R(x * 7 + seed)));
    if (h > high * k * 0.3) F(d, x, y, 1, s, snow, al);
  }
}
// Une rangée d'immeubles, fenêtres allumées la nuit. Rend l'abscisse de la fin.
export function blocks(d, x, y, n, al, seed, hi, pal, wmin = 8, k = 1) {
  let X = x;
  for (let i = 0; i < n && X < d.w; i++) {
    const w = Math.max(3, Math.round((wmin + Math.floor(R(seed + i) * 9)) * k)), h = Math.max(3, Math.round((8 + Math.floor(R(seed + i * 5 + 2) ** 1.6 * hi)) * k)), c = pal[Math.floor(R(seed + i * 9) * pal.length)];
    F(d, X, y - h, w, h, c, al); F(d, X, y - h, w, 1, shade(c, 0.25), al); F(d, X + w - 1, y - h, 1, h, shade(c, -0.2), al);
    for (let r = 2; r < h - 2; r += 3) for (let j = 1; j < w - 1; j += 2) F(d, X + j, y - h + r, 1, 1, shade(c, -0.35), al, R(seed + i * 31 + r * 7 + j * 3) > 0.52 ? '#ffcf80' : null);
    X += w + (R(seed + i * 3) > 0.6 ? Math.round(3 * k) : 0);
  }
  return X;
}
// Des maisons en amphithéâtre sur une pente.
function terraces(d, HZ, k, x, w, rows, seed, pal, al = 0.72) {
  for (let r = rows - 1; r >= 0; r--) blocks(d, x + r * 9 * k, HZ - r * 7 * k, Math.max(2, Math.round(((w - r * 18) * k) / (11 * k))), al - r * 0.02, seed + r * 7, 7, pal, 6, k);
}

const GREY = ['#a8b3ba', '#c0b7a6', '#8d9aa6'], PALE = ['#f0e6d2', '#e8d4b4', '#dfe6e8', '#f2c9a0'], SAND = ['#e9dcc0', '#dcc7a0', '#f0e8d6'], WHITE = ['#efe6d4', '#e4d6bd', '#dfe3e4'];
const COLD = ['#a89f94', '#93a0aa', '#b8ab98'], BRIGHT = ['#e2a24e', '#c9584a', '#5f93a8', '#e6d9b8', '#7fa268', '#d98a9a'], GLASS = ['#8fa6b5', '#a9bac4', '#7c93a4', '#c3ccd0'];
const LAND = {
  flat(d, HZ, k, s) { F(d, 0, HZ - 3, d.w, 4, '#5f7a5a', 0.62); blocks(d, d.w * 0.04, HZ - 2, 9, 0.6, 41 + s, 18, GREY, 8, k); blocks(d, d.w * 0.42, HZ - 2, 8, 0.6, 11 + s, 26, GREY, 8, k); },
  green(d, HZ, k, s) { ridge(d, HZ, k, 0.58, 1.2 + s, 24, 44, '#4f7f63', { tex: true }); ridge(d, HZ, k, 0.68, 4.1 + s, 14, 20, '#3b7448', { top: '#4c8a55', tex: true }); blocks(d, d.w * 0.5, HZ - 1, 30, 0.72, 77 + s, 16, PALE, 6, k); F(d, 0, HZ - 1, d.w, 2, '#ead9ac', 0.75); },
  lowgreen(d, HZ, k, s) { ridge(d, HZ, k, 0.64, 2.1 + s, 5, 9, '#47764f', { top: '#5a8c5e', tex: true }); blocks(d, d.w * 0.3, HZ - 1, 40, 0.7, 77 + s, 13, PALE, 6, k); F(d, 0, HZ - 1, d.w, 2, '#d9cc9c', 0.75); },
  isle(d, HZ, k, s) { ridge(d, HZ, k, 0.64, 2.1 + s, 5, 9, '#47764f', { top: '#5a8c5e', tex: true }); F(d, 0, HZ - 1, d.w, 2, '#d9cc9c', 0.75); }, // sans une maison
  dry(d, HZ, k, s) { ridge(d, HZ, k, 0.58, 2.2 + s, 10, 15, '#cdb287', { tex: true }); ridge(d, HZ, k, 0.68, 5.3 + s, 4, 6, '#d9c39a', { tex: true }); blocks(d, d.w * 0.2, HZ - 1, 34, 0.72, 23 + s, 11, SAND, 6, k); },
  red(d, HZ, k, s) { ridge(d, HZ, k, 0.6, 2.8 + s, 5, 10, '#b8694a', { top: '#cf8a62', tex: true }); F(d, 0, HZ - 2, d.w, 3, '#c98a5e', 0.74); },
  crags(d, HZ, k, s) { ridge(d, HZ, k, 0.57, 1.4 + s, 26, 44, '#a08b74', { top: '#b8a48a', tex: true }); ridge(d, HZ, k, 0.68, 4.4 + s, 8, 12, '#b89c78', { tex: true }); blocks(d, d.w * 0.35, HZ - 1, 24, 0.72, 23 + s, 10, SAND, 6, k); },
  med(d, HZ, k, s) { ridge(d, HZ, k, 0.6, 2.7 + s, 16, 38, '#8f927a', { top: '#a2a588', tex: true }); terraces(d, HZ, k, d.w * 0.34, 300, 4, 33 + s, WHITE); F(d, 0, HZ - 1, d.w, 2, '#8a8474', 0.8); },
  taiga(d, HZ, k, s) { ridge(d, HZ, k, 0.6, 3.2 + s, 10, 24, '#4b6660', { tex: true }); ridge(d, HZ, k, 0.7, 6.1 + s, 6, 11, '#375247', { top: '#44624f', tex: true }); blocks(d, d.w * 0.5, HZ - 1, 16, 0.73, 5 + s, 11, COLD, 9, k); },
  fjord(d, HZ, k, s) { peaks(d, HZ, k, 0.58, 1.3 + s, 74, '#7d8fa0'); ridge(d, HZ, k, 0.7, 6.1 + s, 8, 14, '#375247', { top: '#44624f', tex: true }); },
  arctic(d, HZ, k, s) { ridge(d, HZ, k, 0.6, 2.2 + s, 13, 30, '#c3d2df', { top: '#f4f8fc' }); ridge(d, HZ, k, 0.7, 5.6 + s, 8, 14, '#9fb2c2', { top: '#eef4fa' }); blocks(d, d.w * 0.22, HZ - 1, 14, 0.72, 5 + s, 13, COLD, 12, k); },
  tundra(d, HZ, k, s) { ridge(d, HZ, k, 0.64, 2.2 + s, 2.5, 6, '#a9b3a0', { top: '#c2c8b4' }); blocks(d, d.w * 0.56, HZ - 1, 9, 0.74, 5 + s, 6, ['#b0694e', '#7d8f98', '#c2a86a', '#8c5a44'], 8, k); },
};

// ---------- Le monument qu'on reconnaît (environ 60 mètres de crayon au plus haut) ----------
const flare = (p, x, h) => { p.r(x, 0, 2, h, '#8a8f94'); p.r(x - 1, h, 4, 3, '#ffb040', '#ff9a30'); p.r(x, h + 3, 2, 3, '#ffe08a', '#ffd070'); };
const tankRow = (p, x, n, c = '#d5d8d2') => { for (let i = 0; i < n; i++) { p.r(x + i * 15, 0, 13, 8 + (i % 2) * 2, c); p.r(x + i * 15 + 10, 0, 3, 8 + (i % 2) * 2, shade(c, -0.18)); p.r(x + i * 15, 8 + (i % 2) * 2, 13, 1, shade(c, 0.3)); } };
const tower = (p, x, w, h, c, step = 3) => { p.r(x, 0, w, h, c); p.r(x + w - 1.5, 0, 1.5, h, shade(c, -0.22)); for (let y = 3; y < h - 2; y += step) for (let i = 1; i < w - 1.5; i += 2) p.r(x + i, y, 1, 1, shade(c, -0.32), rnd(x * 31 + y * 7 + i) > 0.45 ? '#ffd48a' : null); };
const minaret = (p, x, h, c = '#efe7d4') => { p.r(x, 0, 2, h, c); p.r(x - 1, h * 0.72, 4, 1, c); p.r(x + 0.5, h, 1, 4, c); };
const palmTree = (p, x, h) => { p.r(x, 0, 1, h, '#7a5c3a'); for (const [a, b] of [[-5, -2], [-4, 2], [4, 2], [5, -2]]) p.l(x, h, x + a, h + b, '#3c8040'); };
const lighthouse = (p, x, h, c = '#e9e2d0') => { p.r(x - 2, 0, 5, h * 0.5, c); p.r(x - 1, h * 0.5, 4, h * 0.4, c); p.r(x - 2, h * 0.9, 6, 1, shade(c, -0.4)); p.r(x, h * 0.92, 2, 4, '#ffe9a8', '#fff2b8'); p.r(x, h + 3, 2, 2, shade(c, -0.4)); };
const MARKS = {
  erasmus(p) { const c = '#d5dde2', w = '#aebcc6'; p.r(-46, 11, 112, 2, w); p.r(0, 0, 3, 34, c); p.l(1, 34, -7, 58, c); p.l(2, 34, -6, 58, c); for (let i = 1; i < 10; i++) p.l(-6 + i * 0.6, 57 - i * 2, 6 + i * 6, 12, w); p.l(-7, 57, -30, 12, w); },
  elbphil(p) { p.r(-22, 0, 44, 18, '#9a5a45'); p.hill(-22, 22, (u) => 16 + 7 * Math.abs(Math.sin(u * 7.2)), '#b9d2dd', { y: 18 }); for (let y = 21; y < 33; y += 3) for (let x = -20; x < 20; x += 3) p.r(x, y, 1, 1, '#7e9aaa', rnd(x * 7 + y) > 0.4 ? '#ffe0a0' : null); for (const [x, h] of [[-60, 40], [-44, 34], [42, 44]]) { p.r(x, 0, 6, h * 0.5, '#8a4f3e'); p.roof(x, h * 0.5, 6, h * 0.5, '#5f8a78'); } },
  cliffs(p) { p.hill(-70, 90, (u) => (22 + 5 * Math.sin(u * 5) + 2 * Math.sin(u * 17)) * Math.min(1, u * 5, (1 - u) * 4), '#eceee6', { top: '#6f9a5e', tex: true }); },
  garde(p) { p.hill(-52, 52, (u) => 34 * Math.sin(u * Math.PI) ** 1.4, '#a8a48c', { tex: true }); p.r(-8, 33, 16, 8, '#e9dfc8'); p.r(-7, 41, 5, 13, '#efe6d2'); p.r(-6, 54, 3, 4, '#e8c35a', '#ffd98a'); p.dome(4, 41, 4, '#e9dfc8'); },
  temple(p) { p.hill(-46, 46, (u) => 28 * Math.min(1, u * 3, (1 - u) * 3), '#b3a588', { tex: true }); p.r(-14, 28, 28, 2, '#efe6d0'); for (let i = 0; i < 8; i++) p.r(-13 + i * 3.6, 30, 1.6, 9, '#f4ecd8', '#ffdf9a'); p.r(-14, 39, 28, 2, '#efe6d0'); p.roof(-14, 41, 28, 4, '#e6dcc4'); },
  fort(p) { p.r(-22, 0, 44, 13, '#dcc79c'); for (let i = 0; i < 9; i++) p.r(-22 + i * 5, 13, 3, 2, '#dcc79c'); p.r(-9, 13, 18, 12, '#e6d4ac'); for (let i = 0; i < 4; i++) p.r(-9 + i * 5, 25, 3, 2, '#e6d4ac'); for (const x of [-22, 17]) p.r(x, 0, 6, 18, '#cdb688'); p.r(-1, 13, 3, 6, '#8a7350', '#ffcf80'); minaret(p, 34, 30); p.dome(42, 9, 6, '#e6d8b8'); p.r(36, 0, 12, 9, '#e6d8b8'); },
  fountain(p) { minaret(p, -36, 34); minaret(p, -14, 34); p.r(-33, 0, 18, 12, '#f1eadb'); p.dome(-24, 12, 7, '#f7f2e6'); for (let i = 0; i < 26; i++) { const y = i * 2.3, w = 1 + (i / 26) ** 2 * 5; p.r(24 - w / 2 + (R(i) - 0.5) * 2, y, w, 2, '#f4fafc', '#5b7f96'); } for (let i = 0; i < 12; i++) p.r(27 + i * 1.3, 58 - i * 4.4, 2, 3, '#dfeef4', '#48687c'); },
  flares(p) { tankRow(p, -58, 4); flare(p, 14, 34); flare(p, 30, 42); p.r(6, 0, 6, 22, '#b9bdb8'); p.r(20, 0, 5, 27, '#a9afab'); p.r(38, 0, 7, 18, '#c3c7c2'); for (let i = 0; i < 5; i++) p.r(6 + i * 8, 6 + (i % 3) * 5, 1, 1, '#fff', '#ffe9b0'); },
  spire(p) { for (const [x, w, h] of [[-44, 9, 30], [-32, 8, 38], [18, 9, 34], [30, 8, 27], [42, 10, 22]]) tower(p, x, w, h, GLASS[Math.abs(x) % 4]); for (const [w, h] of [[13, 20], [9, 34], [6, 46], [3, 56], [1, 66]]) p.r(-w / 2, 0, w, h, '#b9c6cc'); for (let y = 4; y < 50; y += 4) p.r(-1, y, 1, 1, '#7f97a4', '#ffe0a0'); p.hill(52, 72, (u) => 26 * Math.sqrt(Math.max(0, 1 - u)), '#eef2f4'); },
  gateway(p) { p.r(-15, 0, 30, 20, '#d9b98a'); p.r(-5, 0, 10, 14, '#6a5238', '#ffcf80'); p.dome(0, 14, 5, '#6a5238'); for (const x of [-15, 11]) { p.r(x, 20, 4, 7, '#d9b98a'); p.dome(x + 2, 27, 2, '#e6cfa4'); } p.dome(0, 20, 6, '#e6cfa4'); for (const [x, h] of [[-52, 34], [-40, 44], [26, 40], [38, 30], [50, 46]]) tower(p, x, 8, h, GLASS[h % 4]); },
  sands(p) { for (const x of [-22, -5, 12]) tower(p, x, 9, 44, '#b7c4ca'); p.r(-27, 44, 57, 3, '#e8eef0'); for (let x = -26; x < 29; x += 3) p.r(x, 45, 1, 1, '#e8eef0', '#ffe6b0'); p.r(-24, 47, 46, 1, '#5f8a5a'); for (const [x, h] of [[-66, 40], [-55, 52], [-44, 46], [40, 24]]) tower(p, x, 9, h, GLASS[h % 4]); p.dome(34, 0, 8, '#e4e0d4', 9); },
  pearl(p) { p.r(-1, 0, 3, 66, '#c9b0b6'); p.dome(0.5, 14, 7, '#c25a78'); p.hill(-6.5, 7.5, (u) => 6 * Math.sin(u * Math.PI), '#a84a68', { y: 9 }); p.dome(0.5, 40, 5, '#c25a78'); p.r(-4, 36, 9, 4, '#a84a68', '#ff9ab8'); p.l(-9, 0, -1, 14, '#b89aa2'); p.l(10, 0, 2, 14, '#b89aa2'); tower(p, 18, 9, 62, '#a9bac4'); p.r(20, 56, 5, 4, '#dfeaf0'); tower(p, 30, 8, 50, '#c0b09a'); p.hill(40, 50, (u) => 70 - 10 * u, '#9fb4c0'); for (const [x, h] of [[-54, 26], [-42, 36], [-30, 30], [56, 30]]) tower(p, x, 9, h, GLASS[h % 4]); },
  suspension(p, c = '#5f8a6e') { p.bridge(-64, 64, 14, [-30, 28], 44, c, shade(c, 0.25)); },
  gwangan(p) { p.bridge(-70, 70, 12, [-28, 26], 36, '#dfe6ea', '#b4c2cc'); for (const [x, h] of [[-66, 40], [-54, 54], [48, 46], [60, 34]]) tower(p, x, 8, h, GLASS[h % 4]); },
  fuji(p) { const al = p.al; p.al = 0.57; p.hill(-86, 86, (u) => 62 * (1 - Math.abs(2 * u - 1)) ** 1.55 + (Math.abs(2 * u - 1) < 0.06 ? -2 : 0), '#7f8fae'); for (let x = -26; x < 26; x += 1) { const h = 62 * (1 - Math.abs(x / 86)) ** 1.55; p.r(x, h - (26 - Math.abs(x)) * (0.5 + R(x + 60) * 0.5), 1, (26 - Math.abs(x)) * (0.5 + R(x + 60) * 0.5), '#f4f7fb'); } p.al = al; tower(p, 44, 11, 52, '#b9c4ca'); for (let i = 0; i < 3; i++) p.hill(-46 + i * 13, -32 + i * 13, (u) => (34 - i * 6) * Math.sqrt(1 - u), '#c9d4da'); },
  salt(p) { for (const [x, w, h] of [[-52, 44, 14], [-10, 38, 12], [30, 50, 16]]) p.hill(x, x + w, (u) => h * (1 - Math.abs(2 * u - 1)), '#f4f1ea', { tex: true }); p.l(-60, 4, -30, 16, '#8a8f94'); },
  opera(p) { p.r(-78, 12, 74, 2, '#6f7b84'); let y0 = null; for (let i = 0; i <= 18; i++) { const u = i / 18, x = -76 + u * 70, y = 4 + 30 * Math.sin(u * Math.PI); if (y0) { p.l(y0[0], y0[1], x, y, '#5f6b74'); p.l(y0[0], y0[1] - 4, x, y - 4, '#5f6b74'); p.l(x, y, x, 13, '#7d8992'); } y0 = [x, y]; } p.r(-78, 0, 5, 20, '#c9bda4'); p.r(-9, 0, 5, 20, '#c9bda4'); p.r(4, 0, 48, 4, '#c9b79c'); for (const [x, w, h] of [[6, 13, 17], [15, 14, 21], [25, 13, 17], [36, 11, 13]]) p.hill(x, x + w, (u) => h * Math.sqrt(Math.max(0, 1 - (1 - u) ** 2)) * (u < 0.94 ? 1 : 0.7), R(x) > 0.4 ? '#f7f4ea' : '#e8e4d8', { y: 4 }); },
  stadium(p) { let q = null; for (let i = 0; i <= 16; i++) { const u = i / 16, x = -34 + u * 68, y = 38 * Math.sin(u * Math.PI); if (q) { p.l(q[0], q[1], x, y, '#eef2f2'); p.l(q[0], q[1] - 1, x, y - 1, '#cfd8da'); } q = [x, y]; } p.hill(-30, 30, (u) => 11 * Math.sin(u * Math.PI) ** 0.4, '#d5dcdc'); },
  transbordeur(p) { const c = '#3f4a52'; for (const x of [-24, 20]) { p.r(x, 0, 5, 40, c); p.r(x + 1.5, 2, 2, 36, shade(c, 0.5)); } p.r(-30, 38, 62, 4, c); for (let x = -28; x < 30; x += 4) p.r(x, 39, 2, 2, shade(c, 0.5)); p.l(-2, 38, -4, 6, c); p.l(2, 38, 4, 6, c); p.r(-6, 4, 12, 3, c); blocksAt(p, -64, 4, BRIGHT); },
  liberty(p) { p.r(-34, 0, 70, 3, '#7a8a6a'); p.r(-10, 3, 20, 7, '#b8ad98'); p.r(-5, 10, 10, 14, '#c9bda6'); p.r(-3, 24, 6, 16, '#6fa593'); p.r(-2, 40, 4, 5, '#7bb3a0'); p.l(2, 38, 6, 50, '#6fa593'); p.l(3, 38, 7, 50, '#6fa593'); p.r(6, 50, 2, 3, '#ffd86a', '#ffd070'); for (let i = -2; i <= 2; i++) p.l(0, 44, i * 2.2, 48, '#7bb3a0'); for (const [x, w, h] of [[44, 8, 40], [54, 7, 56], [63, 9, 46], [74, 8, 62], [84, 9, 38], [94, 8, 50]]) tower(p, x, w, h, GLASS[h % 4]); p.r(77, 62, 1, 8, '#9fb0ba'); },
  refinery(p) { tankRow(p, -62, 3); for (const [x, h] of [[-12, 34], [-4, 26], [6, 40], [15, 22], [24, 31]]) { p.r(x, 0, 5, h, '#b9bdb8'); p.r(x + 3.5, 0, 1.5, h, '#949a96'); for (let y = 4; y < h; y += 7) p.r(x, y, 1, 1, '#fff', '#ffe9b0'); } flare(p, 36, 46); p.r(-12, 9, 40, 1, '#8a8f94'); p.r(-12, 15, 34, 1, '#8a8f94'); },
  lngplant(p) { for (const x of [-52, -26]) { p.r(x, 0, 22, 13, '#e4e8e8'); p.dome(x + 11, 13, 11, '#f0f3f3', 5); } for (const [x, h] of [[4, 24], [13, 32], [22, 20]]) p.r(x, 0, 5, h, '#aeb6ba'); flare(p, 36, 40); },
  sugarloaf(p) { p.hill(-34, 20, (u) => 50 * Math.max(0, 1 - Math.abs(2 * u - 0.96) ** 2.4), '#7f8574', { top: '#6c7f5a', tex: true }); p.hill(6, 62, (u) => 22 * Math.sin(u * Math.PI), '#5c7c58', { tex: true }); p.r(28, 21, 6, 5, '#f1eadb', '#ffd98a'); },
  lanterna(p) { p.hill(-26, 28, (u) => 12 * Math.sin(u * Math.PI) ** 0.6, '#a39a84', { tex: true }); p.r(-6, 10, 12, 18, '#e6dcc4'); p.r(-8, 28, 16, 2, '#cfc3a8'); p.r(-4, 30, 8, 17, '#e6dcc4'); p.r(-6, 47, 12, 2, '#cfc3a8'); p.r(-2, 49, 4, 5, '#ffe9a8', '#fff2b8'); p.dome(0, 54, 3, '#8a8474'); },
  gibraltar(p) { p.al = Math.min(1, p.al + 0.02); p.hill(-44, 66, (u) => 58 * (u < 0.16 ? (u / 0.16) ** 2.2 : u < 0.3 ? 1 - 0.1 * Math.sin((u - 0.16) * 22) : ((1 - (u - 0.3) / 0.7) ** 1.25) * 0.97), '#8c8a7a', { tex: true }); for (let i = 0; i < 26; i++) p.r(-36 + R(i) * 84, R(i * 3) * 18, 3, 2, '#6d7f5a'); blocksAt(p, -8, 7, WHITE); },
  zuraw(p) { for (let i = 0; i < 8; i++) { const x = -64 + i * 11, h = 14 + R(i) * 8; p.r(x, 0, 10, h, BRIGHT[i % 6]); p.roof(x, h, 10, 7, '#a8523a'); p.r(x + 3, h - 6, 1, 2, '#5a4a3a', '#ffd27a'); p.r(x + 6, h - 6, 1, 2, '#5a4a3a', '#ffd27a'); } p.r(28, 0, 9, 30, '#8a4f3e'); p.r(47, 0, 9, 30, '#8a4f3e'); p.r(33, 8, 18, 36, '#5c4433'); p.roof(31, 44, 22, 10, '#4a362a'); p.r(27, 34, 8, 4, '#5c4433'); },
  casino(p) { p.r(-28, 0, 56, 14, '#efe6d6'); p.r(-10, 14, 20, 6, '#f4ecdc'); p.dome(0, 20, 9, '#c9d8d4', 7); p.hill(-9, 9, (u) => 12 * Math.sin(u * Math.PI), '#8fb0b8', { y: 2 }); for (const x of [-24, -18, 14, 20]) p.r(x, 5, 3, 5, '#6d7f8c', '#ffe0a0'); for (const x of [-28, 24]) p.dome(x + 2, 14, 3, '#c9d8d4', 5); minaret(p, 44, 32); },
  palms(p) { for (const [x, h] of [[-46, 18], [-38, 23], [-20, 16], [8, 21], [17, 26], [40, 19]]) palmTree(p, x, h); },
  dome(p) { p.r(-13, 0, 26, 16, '#f1ece0'); p.dome(0, 16, 12, '#f7f3ea', 14); p.r(-3, 0, 6, 10, '#a89f8c', '#ffd98a'); p.r(-0.5, 30, 1, 5, '#c9b06a'); for (const [x, h] of [[-46, 24], [-34, 32], [30, 28], [42, 20]]) tower(p, x, 9, h, SAND[h % 3]); },
  lotus(p) { p.r(-2, 0, 4, 46, '#8fae9a'); p.dome(0, 46, 9, '#b05a8a', 8); p.hill(-9, 9, (u) => 8 * Math.sin(u * Math.PI), '#6fa06a', { y: 40 }); p.r(-0.5, 54, 1, 12, '#dfe6ea'); for (const [x, h] of [[-40, 36], [-28, 28], [20, 42], [32, 26]]) tower(p, x, 9, h, GLASS[h % 4]); },
  hongkong(p) { const al = p.al; p.al = 0.6; p.hill(-90, 90, (u) => 46 * Math.sin(u * Math.PI) ** 0.8 + 6 * Math.sin(u * 14), '#4f7a66', { tex: true }); p.al = al; for (let i = 0; i < 17; i++) { const h = 20 + R(i * 3 + 1) * 34; tower(p, -80 + i * 9.6, 7, h, GLASS[i % 4]); } tower(p, 8, 10, 60, '#a9bac4'); tower(p, -34, 9, 54, '#c3ccd0'); p.l(-34, 54, -30, 62, '#dfe6ea'); p.l(-26, 54, -30, 62, '#dfe6ea'); },
  monas(p) { p.r(-9, 0, 18, 3, '#e8e2d4'); p.hill(-6, 6, (u) => 7 * Math.abs(2 * u - 1) ** 2 + 2, '#e8e2d4', { y: 3 }); p.r(-1.5, 3, 3, 44, '#f1ece0'); p.r(-4, 44, 8, 2, '#e8e2d4'); p.r(-1.5, 46, 3, 5, '#ffc84a', '#ffc050'); for (const [x, h] of [[-54, 38], [-42, 48], [-30, 32], [26, 44], [38, 34], [50, 50]]) tower(p, x, 9, h, GLASS[h % 4]); },
  volcano(p) { const al = p.al; p.al = 0.57; p.hill(-80, 80, (u) => 52 * (1 - Math.abs(2 * u - 1)) ** 1.35 * (Math.abs(2 * u - 1) < 0.07 ? 0.93 : 1), '#6b7a72', { tex: true }); p.al = al; },
  bitexco(p) { p.hill(-7, 7, (u) => 60 * Math.sin(Math.min(1, u * 1.2 + 0.12) * Math.PI) ** 0.5, '#a3b8c4'); p.r(3, 44, 9, 2, '#cfd8dc', '#ffe0a0'); for (let y = 5; y < 52; y += 4) p.r(-1, y, 2, 1, '#7c93a4', '#ffe0a0'); for (const [x, h] of [[-52, 28], [-40, 40], [-28, 33], [22, 44], [34, 30]]) tower(p, x, 9, h, GLASS[h % 4]); },
  skytower(p) { const al = p.al; p.al = 0.57; p.hill(-90, 10, (u) => 26 * (1 - Math.abs(2 * u - 1)) ** 1.1, '#5f7d72', { tex: true }); p.al = al; p.r(23, 0, 3, 50, '#dfe4e6'); p.hill(18, 31, (u) => 6 * Math.sin(u * Math.PI), '#c3ccd0', { y: 44 }); p.r(19, 44, 11, 2, '#9fb0ba', '#ffe0a0'); p.r(24, 50, 1, 16, '#dfe4e6'); for (const [x, h] of [[36, 30], [46, 38], [56, 24]]) tower(p, x, 8, h, GLASS[h % 4]); },
  colonial(p) { p.r(-64, 0, 128, 6, '#cbb78e'); for (let i = 0; i < 9; i++) p.r(-60 + i * 11, 6, 10, 8 + R(i) * 5, BRIGHT[i % 6]); p.r(42, 6, 10, 24, '#e6b45a'); p.dome(47, 30, 6, '#d9663f', 9); p.r(46.5, 39, 1, 4, '#f1ece0'); },
  valpo(p) { const al = p.al; p.hill(-90, 90, (u) => 40 * Math.sin(u * Math.PI) ** 0.5 + 5 * Math.sin(u * 11), '#9a8a70', { tex: true }); for (let r = 0; r < 5; r++) for (let i = 0; i < 17 - r; i++) if (R(r * 40 + i) > 0.18) { const x = -78 + r * 5 + i * 9.4 + R(i + r) * 3, y = r * 8; p.r(x, y, 7, 5, BRIGHT[Math.floor(R(r * 17 + i * 3) * 6)]); p.r(x + 2, y + 2, 1, 1, '#4a4038', R(i * 5 + r) > 0.4 ? '#ffd27a' : null); } p.al = al; },
  beached(p) { p.r(-60, 0, 120, 2, '#b9a67e'); p.hill(-44, 30, (u) => (u < 0.62 ? 16 : 16 + (u - 0.62) * 14), '#8a4f3c', { y: 1 }); p.r(-44, 1, 74, 4, '#6b3a2c'); p.r(-40, 17, 13, 13, '#d9d2c0'); for (let i = 0; i < 6; i++) p.r(-6 + i * 5, 4 + (i % 3) * 3, 4, 4, '#4a2a20'); },
  stacks(p) { for (const [x, h] of [[-26, 52], [-14, 46], [26, 40]]) { p.r(x, 0, 4, h, '#cfc8ba'); for (let y = h - 10; y < h; y += 5) p.r(x, y, 4, 2, '#b8423a'); } p.r(-44, 0, 60, 15, '#c3baa4'); p.r(14, 0, 34, 10, '#b3aa94'); p.roof(-44, 15, 30, 7, '#a89f8a'); p.l(-14, 17, 30, 8, '#8a8f94'); },
  terraces(p) { p.hill(-90, 90, (u) => 46 * Math.sin(u * Math.PI) ** 0.55, '#5f7a58', { tex: true }); for (let i = 0; i < 9; i++) p.r(-14 + i * 0.9, 2 + i * 4.4, 28 - i * 1.8, 2, i % 2 ? '#8fb079' : '#e6dcc4', i % 2 ? null : '#ffdf9a'); p.r(-6, 20, 12, 5, '#f4ecd8'); p.dome(0, 25, 5, '#e8b93a', 6); for (let i = 0; i < 16; i++) p.r(-78 + i * 10 + (i > 6 ? 6 : 0), R(i) * 16, 7, 5, WHITE[i % 3]); },
  elevator(p) { p.r(-34, 0, 60, 24, '#e4e0d4'); for (let i = 0; i < 12; i++) p.r(-34 + i * 5, 0, 1, 24, '#c9c4b6'); p.r(-14, 24, 22, 14, '#d5d0c2'); p.r(26, 0, 11, 34, '#e4e0d4'); p.l(37, 26, 60, 14, '#9aa0a4'); for (const x of [-10, -3, 4]) p.r(x, 29, 2, 3, '#6d7f8c', '#ffe0a0'); },
  derrick(p) { for (const [x, h] of [[-30, 40], [20, 48]]) { p.l(x - 7, 0, x - 1, h, '#8a4a3a'); p.l(x + 7, 0, x + 1, h, '#8a4a3a'); for (let y = 6; y < h; y += 7) { const w = 7 - (y / h) * 6; p.l(x - w, y, x + w, y + 5, '#a8604c'); p.l(x + w, y, x - w, y + 5, '#a8604c'); } p.r(x - 1, h, 2, 2, '#fff', '#ff5a40'); p.r(x - 10, 0, 20, 7, '#7d8f98'); } p.r(-8, 0, 16, 10, '#c2a86a'); flare(p, 40, 26); },
  alyosha(p) { p.hill(-60, 60, (u) => 30 * Math.sin(u * Math.PI) ** 0.8, '#aebfcd', { top: '#f4f8fc' }); p.r(-5, 29, 10, 4, '#8a9096'); p.r(-3, 33, 6, 19, '#9aa2a8'); p.r(-1.5, 52, 3, 4, '#9aa2a8'); },
  chimney(p) { p.r(-2, 0, 4, 50, '#b9b2a8'); for (let i = 0; i < 4; i++) p.r(-2, 24 + i * 8, 4, 3, '#b8423a'); },
  light(p) { p.hill(-30, 34, (u) => 9 * Math.sin(u * Math.PI) ** 0.6, '#8f8a78', { tex: true }); lighthouse(p, 0, 30); },
  mosque(p) { p.r(-16, 0, 32, 10, '#d9d2c2'); p.dome(0, 10, 12, '#a9b6ba', 12); p.dome(-13, 8, 5, '#a9b6ba'); p.dome(13, 8, 5, '#a9b6ba'); for (const x of [-26, -19, 18, 25]) minaret(p, x, 36, '#e6dfd0'); },
};
function blocksAt(p, x, n, pal) { for (let i = 0; i < n; i++) { const h = 6 + R(x + i * 3) * 7; p.r(x + i * 8, 0, 7, h, pal[i % pal.length]); p.r(x + i * 8 + 2, h - 4, 1, 1, '#5a5048', R(i * 7 + x) > 0.4 ? '#ffd27a' : null); } }

// ---------- Les 66 ports : relief, monument, entrepôts (mur, toit), grues ----------
const BRICK = ['#9a5a41', '#5b3a33'], OCHRE = ['#d9b06a', '#a8523a'], CHALK = ['#e2dccb', '#9aa0a0'], TIN = ['#7f97a4', '#566069'], RUSTY = ['#a8826a', '#6b4a3c'], TIMBER = ['#a04a3a', '#4a3a34'];
const LOOKS = {
  rotterdam: ['flat', 'erasmus', BRICK, '#2f6fa8'], hambourg: ['flat', 'elbphil', BRICK, '#c2413a'], le_havre: ['flat', 'cliffs', CHALK, '#2f6fa8'], marseille: ['med', 'garde', OCHRE, '#3f7f8c'],
  piree: ['med', 'temple', CHALK, '#2f6fa8'], alexandrie: ['dry', 'fort', OCHRE, '#c2953a'], djeddah: ['dry', 'fountain', CHALK, '#2f7a5a'], ras_tanura: ['dry', 'flares', CHALK, '#8b9096'],
  dubai: ['dry', 'spire', CHALK, '#d9742c'], mumbai: ['lowgreen', 'gateway', RUSTY, '#c2953a'], singapour: ['lowgreen', 'sands', CHALK, '#2f7a8c'], shanghai: ['flat', 'pearl', TIN, '#c2413a'],
  busan: ['taiga', 'gwangan', TIN, '#d9742c'], yokohama: ['flat', 'fuji', BRICK, '#b8423a'], port_hedland: ['red', 'salt', TIN, '#c2953a'], sydney: ['lowgreen', 'opera', BRICK, '#2f6fa8'],
  durban: ['green', 'stadium', BRICK, '#c2953a'], lagos: ['lowgreen', 'palms', RUSTY, '#2f7a5a'], abidjan: ['lowgreen', 'palms', OCHRE, '#d9742c'], santos: ['green', 'sugarloaf', OCHRE, '#d9742c'],
  buenos_aires: ['flat', 'transbordeur', BRICK, '#2f6fa8'], colon: ['green', 'colonial', OCHRE, '#c2953a'], new_york: ['flat', 'liberty', BRICK, '#2f6fa8'], houston: ['flat', 'refinery', TIN, '#2f6fa8'],
  los_angeles: ['crags', 'suspension', CHALK, '#2f7a5a'], vancouver: ['fjord', 'suspension', TIMBER, '#d9742c'], ras_laffan: ['dry', 'lngplant', CHALK, '#8b9096'], tubarao: ['green', 'sugarloaf', RUSTY, '#c2953a'],
  richards_bay: ['lowgreen', 'light', RUSTY, '#c2953a'], genes: ['med', 'lanterna', OCHRE, '#b8423a'], algesiras: ['med', 'gibraltar', CHALK, '#c2953a'], mersin: ['fjord', 'mosque', OCHRE, '#b8423a'],
  gdansk: ['flat', 'zuraw', BRICK, '#2f7a5a'], constanta: ['med', 'casino', CHALK, '#c2953a'], bandar_abbas: ['crags', 'mosque', OCHRE, '#2f7a5a'], djibouti: ['crags', 'light', CHALK, '#2f6fa8'],
  mombasa: ['lowgreen', 'fort', OCHRE, '#2f7a5a'], luanda: ['red', 'fort', OCHRE, '#b8423a'], tema: ['lowgreen', 'light', RUSTY, '#c2953a'], karachi: ['dry', 'dome', OCHRE, '#2f7a5a'],
  colombo: ['lowgreen', 'lotus', OCHRE, '#2f6fa8'], hong_kong: ['green', 'hongkong', CHALK, '#b8423a'], port_klang: ['lowgreen', 'mosque', TIN, '#2f6fa8'], jakarta: ['lowgreen', 'monas', TIN, '#b8423a'],
  manille: ['green', 'volcano', RUSTY, '#c2953a'], ho_chi_minh: ['lowgreen', 'bitexco', OCHRE, '#b8423a'], auckland: ['lowgreen', 'skytower', TIMBER, '#2f6fa8'], cartagena: ['lowgreen', 'colonial', OCHRE, '#c2953a'],
  veracruz: ['lowgreen', 'fort', OCHRE, '#b8423a'], valparaiso: ['crags', 'valpo', TIN, '#c2953a'], puerto_la_cruz: ['green', 'refinery', RUSTY, '#b8423a'], novorossiysk: ['crags', 'chimney', TIN, '#c2953a'],
  ust_luga: ['taiga', 'chimney', TIN, '#c2953a'], vladivostok: ['taiga', 'gwangan', TIN, '#b8423a'], chittagong: ['lowgreen', 'beached', RUSTY, '#2f7a5a'], arzew: ['med', 'lngplant', CHALK, '#8b9096'],
  jorf_lasfar: ['dry', 'stacks', CHALK, '#2f7a5a'], haifa: ['med', 'terraces', CHALK, '#2f6fa8'], es_sider: ['dry', 'flares', CHALK, '#8b9096'], nampo: ['taiga', 'chimney', RUSTY, '#8b9096'],
  valdez: ['fjord', 'refinery', TIN, '#8b9096'], churchill: ['tundra', 'elevator', TIMBER, '#8b9096'], nome: ['tundra', 'light', TIMBER, '#8b9096'], murmansk: ['arctic', 'alyosha', TIN, '#b8423a'],
  sabetta: ['tundra', 'lngplant', TIN, '#8b9096'], prudhoe_bay: ['tundra', 'derrick', TIN, '#8b9096'],
  large_1: ['isle', 'light', TIMBER, '#2f7a5a'], large_2: ['isle', 'light', TIMBER, '#2f7a5a'], large_3: ['isle', 'light', TIMBER, '#2f6fa8'], // sim/far.js
};
export const lookOf = (port) => { const [land, mark, shed, crane] = LOOKS[port] || LOOKS.tema; return { land, mark, shed, crane }; };

// La côte du port sur toute la largeur de d, posée sur l'horizon HZ ; le monument autour de l'abscisse cx.
// Les monuments éclairés la nuit ; les montagnes, les falaises et les plages restent dans l'ombre.
const DARK = new Set(['cliffs', 'fuji', 'sugarloaf', 'gibraltar', 'volcano', 'palms', 'salt', 'beached', 'valpo', 'terraces', 'hongkong']);
export const floodlit = (port) => !DARK.has(lookOf(port).mark);
const heights = new Map(); // la hauteur de chaque monument, mesurée une fois
function markHeight(name) {
  if (!heights.has(name)) { const p = new Pen(new Duo(400, 1), 200, 0); MARKS[name](p); heights.set(name, Math.max(1, p.hi)); }
  return heights.get(name);
}
// Rend la hauteur du monument en pixels. big : son échelle voulue ; les plus hauts (tours de Dubaï, de Shanghai) sont réduits pour tenir dans le ciel.
// En mer, une côte a deux bouts : le relief y descend jusqu'à l'eau (au port, il va d'un bord à l'autre de l'image).
function taper(d, HZ) {
  const n = Math.round(d.w * 0.34);
  for (let i = 0; i < n; i++) {
    const h = Math.round(HZ * 0.8 * (i / n) ** 1.7 + R(i >> 1) * 2 * (i / n));
    for (const x of [i, d.w - 1 - i]) for (const g of [d.g, d.k]) g.clearRect(x, 0, 1, i < n * 0.06 ? d.h : HZ - h);
  }
}
export function paintShore(d, HZ, port, cx, k, big = k, atSea = false) {
  const l = lookOf(port), seed = Object.keys(LOOKS).indexOf(port) * 0.7;
  LAND[l.land](d, HZ, k, seed);
  if (atSea) taper(d, HZ);
  const hi = markHeight(l.mark), s = Math.min(big, (HZ - 5) / hi);
  MARKS[l.mark](new Pen(d, cx, HZ, s, 0.8));
  return hi * s;
}

// La côte d'un port, rendue opaque (sa transparence note la distance) et voilée de k vers la teinte du ciel, d'autant plus qu'elle est loin.
export const coast = (port, w, hz, cx, k, big, sky, amt) => keep(`coast${port}|${w}|${hz}|${cx}|${sky}`, () => {
  const d = new Duo(w, hz); paintShore(d, hz, port, cx, k, big);
  const q = d.a.getContext('2d'), im = q.getImageData(0, 0, w, hz), p = im.data, c = [1, 3, 5].map((i) => parseInt(sky.slice(i, i + 2), 16));
  for (let i = 0; i < p.length; i += 4) { const a = p[i + 3]; if (a < 60) { p[i + 3] = 0; continue; } const far = Math.min(1, amt * (0.55 + (1 - a / 255) * 1.1)); for (let j = 0; j < 3; j++) p[i + j] = p[i + j] * (1 - far) * 0.9 + c[j] * far; p[i + 3] = 255; }
  q.putImageData(im, 0, 0); return d;
});

// ---------- Les caps que la route double (longitude, latitude, distance maximale en milles) ----------
export const SEAMARKS = [
  { at: [1.4, 51.05], nm: 60, land: null, mark: 'cliffs' }, // Douvres
  { at: [-5.4, 36.05], nm: 45, land: null, mark: 'gibraltar' },
  { at: [15.35, 37.6], nm: 90, land: null, mark: 'etna' },
  { at: [29, 41.1], nm: 40, land: 'green', mark: 'mosque' }, // le Bosphore
  { at: [32.5, 30.2], nm: 60, land: 'dry', mark: 'palms' }, // le canal de Suez
  { at: [-79.7, 9.1], nm: 50, land: 'green', mark: null }, // le canal de Panama
  { at: [56.4, 26.4], nm: 70, land: 'crags', mark: null }, // Ormuz
  { at: [43.3, 12.6], nm: 60, land: 'crags', mark: null }, // Bab el-Mandeb
  { at: [18.4, -34.1], nm: 130, land: null, mark: 'table' }, // Le Cap
  { at: [-67.3, -56], nm: 140, land: 'fjord', mark: null }, // le cap Horn
  { at: [-16.6, 28.2], nm: 110, land: null, mark: 'volcano' }, // Tenerife
  { at: [138.8, 34.5], nm: 80, land: null, mark: 'fuji' },
  { at: [-43.2, -23.1], nm: 90, land: 'green', mark: 'sugarloaf' }, // Rio
  { at: [105.4, -6.1], nm: 70, land: null, mark: 'volcano' }, // le Krakatoa
  { at: [103.6, 1.2], nm: 40, land: 'lowgreen', mark: null }, // le détroit de Malacca
];
MARKS.etna = (p) => { const al = p.al; p.al = 0.6; p.hill(-110, 130, (u) => 46 * (1 - Math.abs(2 * u - 0.95) / 1.05) ** 1.5, '#6b6480', { tex: true }); for (let x = -26; x < 26; x += 1) { const h = 46 * (1 - Math.abs(x + 3) / 126) ** 1.5; p.r(x - 3, h - (24 - Math.abs(x)) * (0.3 + R(x + 60) * 0.6), 1, (24 - Math.abs(x)) * (0.3 + R(x + 60) * 0.6), '#f2ecf4'); } p.r(-5, 45, 4, 2, '#ff7a3a', '#ff6a2a'); p.al = al; blocksAt(p, -70, 9, WHITE); };
MARKS.table = (p) => { p.al = 0.64; p.hill(-80, 80, (u) => 44 * Math.min(1, (u * 4.2) ** 1.5, ((1 - u) * 4.2) ** 1.5) + Math.sin(u * 40) * 0.8, '#7a7f7a', { tex: true }); p.r(-46, 43, 92, 2, '#eef2f4'); p.hill(-104, -72, (u) => 27 * Math.sin(u * Math.PI) ** 1.4, '#707a6c', { tex: true }); p.al = 0.74; blocksAt(p, -40, 11, WHITE); };
export function paintMark(d, HZ, m, cx, k) {
  if (m.land) { LAND[m.land](d, HZ, k, 3.3); taper(d, HZ); }
  if (m.mark) MARKS[m.mark](new Pen(d, cx, HZ, k * 1.25, 0.74));
}
