// La cale sèche (choix du propriétaire, 2026-12-23 : « A: Into the dry dock ») : l'image de l'onglet Chantier, dans un port qui a
// un chantier. C'est le navire des autres onglets, à la même place et à la même taille. À la première visite de l'escale, il
// glisse de son quai jusqu'au chantier (la rive défile), la porte de la cale monte, l'eau descend et découvre la carène, l'hélice
// et le safran ; ensuite l'onglet s'ouvre droit sur la cale vide. L'échafaudage, les ouvriers et les étincelles ne sont là que
// pendant de vrais travaux (WORKS) : des étincelles veulent dire une réparation.
import { HarbourScene, box } from './livingharbour.js';
import { Duo, F, L, lerp, nightAt, puffs, R, rnd, shade, smooth } from './livingstage.js';
import { sheetShip } from './livingsea.js';
import { clamp01 } from './pixel.js';
import { bay, ramp, toInt } from './pixelship.js';
import { artKey, artOf } from './futureships.js';
import { lookOf } from './harbourlooks.js';

const WORKS = new Set(['réparation', 'refonte', 'installation', 'réarmement']);
export const DOCK = { tow: [0.15, 1.75], gate: [1.65, 2.05], drain: [2.0, 3.7] }; // le film, en secondes
const INK = '#141c22', BRONZE = ramp('#c9962f');

// ---------- La carène ----------
// Ce que l'eau cache d'un navire `s` (shipOf) : œuvres vives, bulbe ou étrave droite, hélice et safran, à la même échelle.
// `room` : les rangées libres jusqu'au fond de la cale ; `wear` (0 à 1) : coquillages et rouille.
const hulls = new WeakMap();
function underHull(s, key, laden, room, wear) {
  const known = hulls.get(s);
  if (known?.room === room) return known;
  const { S, x0, y0, canvas } = s.lay, A = artOf(key), { mpp, L: len } = S, C = ramp(A.livery.boot || '#8b3025');
  const lift = A.lift?.kind, legs = lift === 'foil' ? Math.round(Math.min(room * 0.5, Math.max(5, (A.lift.depth / mpp) * 2))) : 0; // porté par un coussin d'air ou des ailes : pas de carène sous l'eau
  const cut = canvas.height - s.h, D0 = lift ? 0 : Math.max(6, Math.min(room - cut, (laden ? A.T : A.Tb) / mpp)); // rangées déjà dessinées, puis cachées
  const off = 6, w = canvas.width + off * 2, h = Math.ceil(cut + D0) + legs + 6, cell = new Array(w * h).fill(null);
  const put = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) cell[y * w + x] = c; };
  for (let y = 0; y < cut; y++) for (let x = 0; x < canvas.width; x++) { const i = (y + s.h + y0) * S.W + x + x0; if (S.sh.c[i] && S.sh.c[i + S.W]) put(x + off, y, S.sh.c[i]); } // sans le trait du dessous
  const bulb = A.bow === 'bulb' || A.bow === 'flared', stem = (S.bowX - S.X(0)) * mpp, stern = (S.sternX - S.X(0)) * mpp; // en mètres
  const col = (m) => S.X(m) - x0 + off, part = (x) => ((x - off + x0 + 0.5 - S.X(0)) * mpp - stern) / (stem - stern); // de 0 (poupe) à 1 (étrave)
  const depth = (f) => (f < 0 || f > 1 ? 0 : Math.min(f < 0.17 ? 0.1 + 0.9 * smooth(0.035, 0.17, f) : 1, f > 0.93 ? Math.sqrt(Math.max(0, 1 - ((f - 0.93) / 0.07) ** (bulb ? 2.6 : 3.4))) : 1));
  if (D0) for (let x = 0; x < w; x++) {
    const f = part(x), k = depth(f), m = f * (stem - stern) + stern;
    if (k <= 0) continue;
    const top = Math.max(0, Math.round(S.Y(0, S.C2 - S.halfWL(Math.max(0, m))) - y0 - s.h) - 1), bot = cut + D0 * k;
    for (let y = top; y < bot; y++) {
      if (cell[y * w + x]) continue;
      const v = (y - cut) / Math.max(1, bot - cut), ends = Math.max(f - 0.9, 0.12 - f) * 6;
      let q = y - top < 2 && y >= cut ? 3 : 2; // le jour glisse sous la flottaison
      if (v > 0.62 && (v - 0.62) * 2.1 > bay(x, y)) q = 1;
      if (bot - y <= 1.4) q = 0;
      if (ends > bay(x, y) + 0.05) q = Math.max(0, q - 1);
      if (q >= 2 && Math.abs((m + 4) % 8.5) < mpp && y % 2 === 0) q = 1; // soudures
      put(x, y, q >= 1 && R(x * 7 + y * 131) < 0.02 + wear * 0.09 ? (R(x + y * 3) > 0.5 ? '#8f9b84' : '#6f4a2c') : C[q]);
    }
  }
  if (bulb && !lift) { const cx = col(stem - len * 0.004), cy = cut + D0 * 0.66, rx = Math.max(4, (len * 0.03) / mpp), ry = Math.max(2.5, D0 * 0.3); for (let y = -ry; y <= ry; y++) for (let x = -rx * 1.6; x <= rx; x++) if ((x > 0 ? (x / rx) ** 2 : 0) + (y / ry) ** 2 <= 1) put(cx + x, cy + y, C[y < -ry * 0.35 ? 3 : y > ry * 0.45 ? 1 : 2]); }
  const screw = (x, y, r) => { for (let b = -r; b <= r; b++) { const hw = Math.abs(b) < 1.2 ? 2 : Math.abs(b) > r * 0.8 ? 0.6 : 1.2; for (let a = -hw; a <= hw; a++) put(x + a + (b > 0 ? -0.4 : 0.4), y + b, BRONZE[b < 0 ? (a < 0 ? 4 : 3) : a < 0 ? 3 : 1]); } };
  if (legs) { // hydroptère : le bas de ses jambes, leurs ailes, une hélice au bout de celle de l'arrière
    const y = cut, wing = Math.max(7, (A.lift.chord * len) / mpp);
    S.lift.xs.forEach((X, i) => { const x = X - x0 + off; for (let a = -1; a < 3; a++) for (let b = 0; b < legs; b++) put(x + a, y + b, a < 0 ? '#dfe5e6' : a > 1 ? '#7f8d93' : '#b4c0c4'); for (let a = -wing / 2; a < wing / 2; a++) { put(x + a, y + legs, '#dfe5e6'); put(x + a, y + legs + 1, '#7f8d93'); } if (!i) screw(x - 4, y + legs - 2, 3); });
  } else if (!lift) {
    const px = col(stern + (stem - stern) * 0.032), rw = Math.max(3, (len * 0.022) / mpp);
    for (let y = cut * 0.4 + D0 * 0.12; y < cut + D0 * 0.97; y++) for (let x = 0; x < rw; x++) put(px - 3 - rw + x, y, C[x === 0 ? 3 : x > rw - 2 ? 0 : 1]); // safran
    screw(px, cut + D0 * 0.6, Math.max(3, D0 * 0.36));
    for (let x = 1; x < 6; x++) put(px + x, cut + D0 * 0.6, '#5b6468');
  }
  const at = (x, y) => (x >= 0 && x < w && y >= 0 ? cell[y * w + x] : null), rim = [];
  for (let y = 1; y < h; y++) for (let x = 0; x < w; x++) if (!at(x, y) && (at(x + 1, y) || at(x - 1, y) || at(x, y - 1))) rim.push(y * w + x);
  for (const i of rim) cell[i] = INK;
  const d = new Duo(w, h), ink = toInt('#000000');
  for (const [g, tone] of [[d.g, toInt], [d.k, () => ink]]) { const im = g.createImageData(w, h), p = new Uint32Array(im.data.buffer); cell.forEach((c, i) => { if (c) p[i] = tone(c); }); g.putImageData(im, 0, 0); }
  const u = { d, off, room, bottom: Math.round(cut + D0) + legs + (legs ? 2 : 0), legs: legs ? S.lift.xs.map((x) => x - x0) : [] };
  hulls.set(s, u);
  return u;
}

// ---------- Ce qui se pose à terre ----------
const speckle = (d, x0, x1, y0, y1, many, a, b) => { for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) if (R(x * 13 + y * 7) < many) F(d, x, y, 2, 1, R(x + y * 9) > 0.5 ? a : b); };
// Une halle à toit en dents de scie, large de w, haute de h, posée sur y.
function hall(d, x, y, w, h, c, roof) {
  F(d, x, y - h, w, h, c); for (let a = 0; a < w; a += 4) F(d, x + a, y - h, 1, h, shade(c, -0.1));
  F(d, x, y - h, w, 1, shade(c, 0.35)); F(d, x + w - 1, y - h, 1, h, shade(c, -0.35));
  for (let a = 0; a < w - 3; a += 14) for (let r = 0; r < 5; r++) F(d, x + a + r * 2, y - h - r, Math.min(14, w - a) - r * 2, 1, r === 4 ? shade(roof, 0.3) : roof);
  for (let a = 5; a < w - 6; a += 10) F(d, x + a, y - h + 4, 6, 3, '#6d8494', 1, '#ffd58a');
}
function propeller(d, x, y, r) { // une hélice de rechange, debout sur son ber
  F(d, x - r * 0.8, y - 2, r * 1.7, 2, '#6b4a2f');
  for (let a = 0; a < 5; a++) { const an = a * 1.2566 + 0.3; for (let q = 2; q < r; q++) for (let s = -2; s <= 2; s++) if (Math.abs(s) < 2.4 * Math.sin((q / r) * 3) + 0.6) F(d, x + Math.cos(an + s * 0.09) * q, y - 1 - r + Math.sin(an + s * 0.09) * q, 1, 1, s < 0 ? '#e6b84a' : '#a9782a'); }
  F(d, x - 1, y - 2 - r, 3, 3, '#f0d080');
}
// Grue à flèche relevée, sur le terre-plein : le mât en treillis, la cabine, la flèche vers la gauche.
function jibCrane(d, x, y, h, c) {
  const D = shade(c, -0.35), H = shade(c, 0.28), top = y - h;
  F(d, x - 5, y - 3, 13, 3, D); F(d, x - 1, top, 5, h - 3, c); F(d, x - 1, top, 1, h - 3, H); F(d, x + 3, top, 1, h - 3, D);
  for (let b = top + 9; b < y - 6; b += 6) L(d, x, b, x + 3, b + 4, D);
  F(d, x - 4, top - 1, 11, 7, c); F(d, x - 4, top - 1, 11, 1, H); F(d, x - 3, top + 1, 4, 3, '#3a566b', 1, '#ffe7a8'); F(d, x + 7, top, 5, 5, '#4a5157');
  const jx = x - h * 0.62, jy = Math.max(3, top - h * 0.42);
  L(d, x - 3, top, jx, jy, c); L(d, x - 3, top + 2, jx, jy + 1, D); L(d, x + 5, top - 1, x + 3, top - 9, D); L(d, x + 3, top - 9, jx, jy, '#4a5054'); L(d, x + 3, top - 9, x + 10, top, '#4a5054');
  L(d, jx, jy, jx, jy + h * 0.5, '#33383e'); F(d, jx - 1, jy + h * 0.5, 3, 3, '#e3b23c');
}
function man(d, x, y, c, t, busy = false, hat = '#f2efe6') { // un ouvrier : casque, gilet, jambes
  F(d, x, y - 7, 2, 1, hat); F(d, x, y - 6, 2, 1, '#c99a72'); F(d, x, y - 5, 2, 3, c); F(d, x, y - 2, 1, 2, '#2b3440'); F(d, x + 1, y - 2, 1, 2, '#222a34');
  if (busy) F(d, x + 2, y - 5 - (Math.sin(t * 6 + x) > 0 ? 1 : 0), 2, 1, c);
}

export class DockScene extends HarbourScene {
  // docked : il est déjà passé en cale à cette escale, pas de film ; onDry : appelé quand la cale est vide.
  constructor(app, port, own, { docked = false, onDry = null } = {}) { super(app, port, own); Object.assign(this, { docked, onDry, t0: null, roll: 0, toil: null }); }

  build(st) {
    super.build(st);
    const { W, H } = st, { WL, Q } = this, s = (this.s = sheetShip(this.app.state, this.own, W, H)), sx = (this.sx = Math.round(W * 0.5 - s.w * 0.5));
    this.floor = H - Math.max(3, Math.round(H * 0.045)); // le radier
    this.gx = Math.max(12, sx - 20); this.hx = Math.min(W - 16, sx + s.w + Math.round(W * 0.05)); // de la porte à la tête de la cale
    this.yb = Q - 9; this.z = Math.min(1, this.yb / 61);
    this.yard = this.shore(W, H); this.basin = this.pit(W, H); this.front = this.head(W, H);
    this.crane = Math.round(W * 0.66);
    this.sAt = st.t; this.WL = WL;
  }
  // La rive du chantier. Elle dépasse de EDGE à gauche, là où elle rejoint le quai de commerce.
  shore(W, H) {
    const { port, Q, WL, yb, z } = this, d = new Duo(W + EDGE, H), wall = '#8d8b84', deck = '#a7a396', look = lookOf(port), u = (v) => Math.round(v * z), end = W + EDGE;
    F(d, 0, Q - 11, end, 12, deck); F(d, 0, Q - 11, end, 1, shade(deck, -0.2)); F(d, 0, Q - 5, end, 1, '#5b5a57'); F(d, 0, Q - 3, end, 1, '#5b5a57');
    speckle(d, 0, end, Q - 10, Q, 0.1, shade(deck, 0.12), shade(deck, -0.12));
    F(d, 0, Q, end, WL - Q + 1, wall); F(d, 0, Q, end, 2, shade(wall, 0.22)); F(d, 0, WL - 2, end, 3, shade(wall, -0.45));
    for (let x = 0; x < end; x += 18) F(d, x, Q + 2, 1, 6, shade(wall, -0.25));
    // La grande halle, portes ouvertes sur une tranche de coque, puis l'atelier.
    const X = EDGE + 8, dw = u(44), dh = u(29), dx = X + u(18);
    hall(d, X, yb, u(104), u(40), '#7f9096', '#566268');
    F(d, dx, yb - dh, dw, dh, '#1f272c', 1, '#3a2a16'); F(d, dx, yb - dh, dw, 1, '#c9a227');
    for (let a = 0; a < u(30); a++) { const q = Math.round(Math.sqrt(Math.max(0, 1 - ((a - u(15)) / u(16)) ** 2)) * u(12)); F(d, dx + u(7) + a, yb - u(6) - q, 1, q + u(4), a % 6 ? '#9a4a34' : '#6f3324'); }
    F(d, dx + u(6), yb - 2, u(32), 2, '#3b3f42');
    this.slab = [dx + u(18), yb - u(15)];
    const at = EDGE + Math.round(W * 0.6), brick = look.shed[0];
    hall(d, at, yb, u(70), u(27), brick, look.shed[1]);
    F(d, at + u(12), yb - u(17), u(16), u(17), shade(brick, -0.55)); F(d, at + u(38), yb - u(17), u(16), u(17), '#3f5f63'); for (let a = 1; a < u(17); a += 3) F(d, at + u(38), yb - u(17) + a, u(16), 1, '#345154');
    // Entre les deux : tôles, tuyaux, une hélice de rechange, des bouteilles de gaz.
    const mid = X + u(104) + 6;
    for (let i = 0; i < 5; i++) F(d, mid + i, yb - 2 - i * 2, u(28) - i * 2, 2, i % 2 ? '#74808a' : '#8a969e');
    if (z > 0.8) for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) { F(d, mid + 36 + r * 2 + i * 5, yb - 4 - r * 4, 4, 4, '#9c5a3a'); F(d, mid + 37 + r * 2 + i * 5, yb - 3 - r * 4, 2, 2, '#2a2320'); }
    propeller(d, at - u(22), yb, u(11));
    // À droite, le terre-plein : caisses de pièces, transformateur, la grue à flèche.
    const rx = at + u(70) + 5;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3 - (i > 1 ? i - 1 : 0); j++) box(d, rx + i * 14, yb - 5 - j * 5, ['#3f7f86', '#c2953a', '#8b9096', '#9c3b38'][(i * 2 + j) % 4]);
    jibCrane(d, EDGE + W - u(24), Q - 2, u(52), '#c8543c');
    return d;
  }
  // La cale vue en coupe : gradins du mur du fond, coulures, radier.
  pit(W, H) {
    const { gx, hx, floor, WL, Q } = this, d = new Duo(W, H), stone = '#8a877e', step = (floor - 3 - WL) / 3;
    for (let i = 0; i < 3; i++) { const y = WL + i * step, c = shade(stone, -0.12 - i * 0.12); F(d, gx, y, hx - gx, step + 1, c); F(d, gx, y, hx - gx, 1, shade(stone, 0.18 - i * 0.12)); F(d, gx, y + 1, hx - gx, 1, shade(c, -0.25)); for (let x = gx + ((i * 11) % 22); x < hx; x += 22) F(d, x, y + 2, 1, step - 2, shade(c, -0.18)); }
    for (let x = gx; x < hx; x++) for (let y = WL + 2; y < floor - 3; y++) if (R(x * 3 + y * 57) > 0.93) F(d, x, y, 1, 1 + R(x) * 3, R(x + y) > 0.5 ? '#5e6b52' : '#6a665d'); // coulures, algues
    F(d, gx, floor - 3, hx - gx, H - floor + 3, '#77756e'); F(d, gx, floor - 3, hx - gx, 1, '#9a978d');
    speckle(d, gx, hx - 3, floor - 2, H, 0.14, '#6a6861', '#8f9ba0'); // flaques
    for (let x = gx + 34; x < hx - 10; x += 74) for (let y = Q + 2; y < floor - 3; y += 2) F(d, x, y, 5, 1, '#c9a227'); // échelles
    return d;
  }
  // La tête de la cale, devant l'étrave, en coupe elle aussi : elle arrive avec la rive.
  head(W, H) {
    const { hx, Q } = this, d = new Duo(W, H), wall = '#8f8c83', room = W - hx;
    F(d, hx, Q, room, H - Q, wall); F(d, hx, Q, room, 1, '#c4c0b2'); F(d, hx, Q, 2, H - Q, '#b0ac9f'); for (let y = Q + 7; y < H; y += 7) F(d, hx + 2, y, room, 1, shade(wall, -0.14));
    speckle(d, hx + 3, W, Q + 3, H, 0.07, shade(wall, -0.2), shade(wall, 0.12));
    for (let x = hx + 6; x < W; x += 22) { F(d, x, Q - 4, 4, 4, '#2c3035'); F(d, x - 1, Q - 4, 6, 1, '#565c63'); } // bittes
    this.pump = null;
    if (room > 40) { // la salle des pompes : voûte de brique, deux pompes, de gros tuyaux jusqu'à la cale
      const x = hx + 9, y = Q + 8, w = room - 9, b = H - 5, brick = '#7a4a38';
      F(d, x, y, w, b - y, shade(brick, -0.35)); for (let r = y; r < b; r += 3) for (let a = 0; a < w; a += 6) F(d, x + a + (r % 2 ? 3 : 0), r, 5, 2, shade(brick, -0.42 + R(r * 9 + a) * 0.16));
      F(d, x - 2, y - 2, w + 2, 2, '#c4bfae'); F(d, x - 2, y, 2, b - y, '#a5a194'); F(d, x, b, w, 1, '#5d5a53');
      F(d, hx - 3, b - 9, w + 12, 5, '#4f7f86'); F(d, hx - 3, b - 9, w + 12, 1, '#86b3b8'); F(d, hx - 3, b - 5, w + 12, 1, '#2f555b'); F(d, hx - 3, b - 10, 3, 7, '#3b666c');
      for (let i = 0; i * 25 + 24 < w; i++) { const a = x + 5 + i * 25; F(d, a, b - 13, 15, 13, '#c8543c'); F(d, a, b - 13, 15, 1, '#ea8a70'); F(d, a + 13, b - 13, 2, 13, '#8e3423'); F(d, a + 3, b - 10, 5, 5, '#f1ece0'); F(d, a + 5, b - 9, 1, 2, '#c2413a'); F(d, a + 5, y, 4, b - 13 - y, '#4f7f86'); F(d, a + 5, y, 1, b - 13 - y, '#86b3b8'); F(d, a + 3, y + 3, 8, 2, '#e3b23c'); }
      this.pump = [x + w / 2, y + 2, w];
    } else { // pas la place : les tuyaux des pompes, une niche éclairée et son échelle
      const y = Q + 6, b = H - 3;
      F(d, hx - 2, y + 8, 8, 4, '#4f7f86'); F(d, hx - 2, y + 8, 8, 1, '#86b3b8'); F(d, hx + 6, y, 5, b - y, '#4f7f86'); F(d, hx + 6, y, 1, b - y, '#86b3b8'); F(d, hx + 5, y + 4, 7, 2, '#e3b23c');
      if (room > 24) { const x = hx + 15, w = Math.min(14, room - 17); F(d, x, y + 2, w, b - y - 2, '#c4bfae'); F(d, x + 1, y + 3, w - 2, b - y - 3, '#3a3230'); for (let r = y + 5; r < b; r += 3) F(d, x + 3, r, w - 6, 1, '#c9a227'); this.pump = [x + w / 2, y + 3, 22]; }
    }
    return d;
  }

  frame(st, dt, hourAt) {
    if (!this.yard || this.basin.w !== st.W || this.basin.h !== st.H) this.build(st);
    if (Math.abs(st.t - this.sAt) > 1) { this.sAt = st.t; this.s = sheetShip(this.app.state, this.own, st.W, st.H); } // réparé, il a meilleure mine
    this.t0 ??= st.t;
    this.read(st, dt, hourAt);
    const { WL, k, own, s, sx, gx, hx, floor } = this, { W, H, t, env } = st, d = st.scene, n = nightAt(env.hour), lit = clamp01(n + env.rain * 0.4 + this.storm * 0.3);
    const at = this.docked ? 99 : t - this.t0, part = (key) => smooth(...DOCK[key], at), tow = part('tow'), gate = part('gate'), drain = part('drain'), dry = drain > 0.985, level = dry ? floor - 1 : Math.round(lerp(WL, floor - 1, drain));
    if (dry && this.onDry) { this.onDry(); this.onDry = null; }
    const on = dry && WORKS.has(own.busyWhat) ? 1 : 0;
    this.toil = this.toil == null && this.docked ? on : clamp01((this.toil || 0) + Math.sign(on - (this.toil || 0)) * dt * 1.4);
    this.roll += dt * this.toil;
    env.glow = Math.max(lit, this.toil * 0.35); this.bolt(st);
    st.cam = 0; st.begin();
    d.img(this.back, 0, 0);
    // Remorqué du quai de commerce au chantier : la rive défile, lui garde sa place.
    const X = Math.round(tow * (W + EDGE)), yx = W - X; // l'abscisse de la rive du chantier
    if (X < W) d.img(this.layer, -X, 0);
    d.img(this.yard, yx, 0);
    if (yx < W) { this.gantry(st, d, yx + EDGE, lit); d.img(this.front, yx + EDGE, 0); }
    // Il descend avec l'eau jusqu'à poser la quille sur les tins.
    const hull = underHull(s, artKey(own.type, own.gen, own.opts), !!own.cargo, floor - 5 - WL, clamp01(1 - own.condition / 100)), sink = Math.min(Math.max(0, floor - 5 - WL - hull.bottom), level - WL);
    const y0 = WL + 1 - s.h + sink + (drain > 0.05 ? 0 : Math.round(Math.sin(t * 0.7) * 0.6));
    if (drain > 0) this.pitAt(d, level, dry, y0 + s.h + hull.bottom - 1, hull.legs);
    if (gate > 0) this.gate(d, Math.round(lerp(H + 2, this.Q - 1, gate)), H);
    d.img(s.d, sx, y0);
    if (drain > 0) {
      this.clip(d, [0, 0, W, dry ? H : level], () => {
        d.img(hull.d, sx - hull.off, y0 + s.h);
        if (!dry) for (let i = 0; i < 26; i++) F(d, sx + 8 + R(i * 7) * (s.w - 18), y0 + s.h + ((t * 2.2 + R(i)) % 1) * (level - y0 - s.h), 1, 2, '#cfe3e6'); // la carène ruisselle
      });
      if (!dry) { for (let x = gx + 1; x < hx; x++) if (bay(x + Math.floor(t * 9), level) < 0.45) F(d, x, level, 1, 1, '#d5e6e9'); for (let i = 0; i < 30; i++) { const v = (t * 1.7 + R(i)) % 1; F(d, gx - 9 - v * 9, this.Q + 5 + v * v * (WL - this.Q - 5), 2, 1, '#e8f2f4'); } } // les pompes rejettent l'eau au port
    }
    if (s.fun && drain < 0.4 && own.status === 'port') puffs(d, sx + s.fun[0], y0 + s.fun[1], t, { n: 8, dx: (14 + env.wind * 46) * k - tow * (1 - tow) * 120, dy: -20 * k, r1: 5 * k, seed: 1 });
    const way = tow * (1 - tow) * 4; // moustache et sillage, tant qu'il avance
    for (let i = 0; i < 26 * way; i++) { const v = (t * 2 + R(i * 3)) % 1; F(d, sx + s.bow - 2 - v * 20 * way, WL + Math.round(R(i) * 2 + v), 2, 1, '#eef5f6'); F(d, sx + s.stern - v * 34 * way, WL + Math.round(R(i * 5) * 3), 2, 1, '#dbe9ec'); }
    if (this.toil > 0) this.shift(st, d, hull.legs);
    st.refl.img(d, 0, 0, { flip: (dry ? WL : level) + 0.5 });
    if (this.ice > 0.02) this.floes(d, t, gate > 0 ? gx - 40 : W, H);
    if (n < 0.7 && env.rain < 0.5) this.gulls(d, t, W);
    if (lit > 0.05) {
      for (const [x, y, r] of this.lamps) st.light(x - X, y, r, [lit, 0.7 * lit, 0.36 * lit], 0);
      st.light(sx + s.top[0], y0 + s.top[1] + 2, 32 * k + 6, [0.5 * lit, 0.42 * lit, 0.26 * lit], 1);
    }
    if (drain > 0.3) { const a = smooth(0.3, 1, drain), f = a * Math.max(lit, 0.2); for (let x = gx + 20; x < hx; x += 62) st.light(x, WL + 1, 34, [f * 1.05, f * 0.92, f * 0.66], 0); } // projecteurs de la cale
    if (this.pump) st.light(yx + EDGE + this.pump[0], this.pump[1], this.pump[2] * 0.7, [1, 0.8, 0.5], 0); // lampe de la salle des pompes
    st.end({ HZ: this.HZ, WL: dry ? WL : level, ...this.lights(env.hour, W) });
  }
  clip(d, [x, y, w, h], draw, more = []) {
    for (const g of [d.g, d.k]) { g.save(); g.beginPath(); for (const r of [[x, y, w, h], ...more]) g.rect(...r); g.clip(); }
    draw();
    for (const g of [d.g, d.k]) g.restore();
  }
  // La cale se découvre à mesure que l'eau baisse : murs mouillés, puis les tins sous la quille (`keel` : sa rangée ;
  // `legs` : les jambes d'un hydroptère, posées chacune sur le sien).
  pitAt(d, level, dry, keel, legs) {
    const { gx, hx, floor, s, sx } = this, H = d.h;
    this.clip(d, [0, 0, hx, level], () => {
      d.img(this.basin, 0, 0);
      if (!dry) for (let x = gx; x < hx; x++) { const w = 3 + Math.round(R(x) * 6); F(d, x, level - w, 1, w, '#4c5049'); if (R(x * 5) > 0.93) F(d, x, level - w - 6, 1, 8, '#a9c3c8'); }
      const blocks = legs.length ? legs.map((x) => sx + x - 3) : Array.from({ length: Math.ceil((s.w - 30) / 13) }, (_, i) => sx + 14 + i * 13);
      for (const x of blocks) { F(d, x - 1, keel, 9, floor + 2 - keel, '#3a2f25'); F(d, x, keel, 7, floor + 1 - keel, '#a87a45'); F(d, x, keel + 2, 7, 1, '#7d5930'); F(d, x + 6, keel, 1, floor + 1 - keel, '#7d5930'); }
    }, dry ? [[gx, 0, hx - gx, H]] : []);
  }
  // La porte de la cale monte derrière la poupe : le port reste dehors.
  gate(d, y, H) {
    const x = this.gx;
    F(d, x - 8, y, 9, H - y, '#4d6a78'); F(d, x - 8, y, 1, H - y, '#7f9dab'); F(d, x - 1, y, 2, H - y, '#2f4550'); for (let b = y + 5; b < H; b += 6) F(d, x - 8, b, 9, 1, '#38525e');
    F(d, x - 9, y, 11, 2, '#e3b23c'); for (let a = 0; a < 11; a += 4) F(d, x - 9 + a, y, 2, 2, '#22262b');
  }
  // Le portique du chantier, à cheval sur la cale. Il ne roule, une tôle au crochet, que pendant les travaux.
  gantry(st, d, x0, lit) {
    const { yb, roll, toil, z } = this, { t } = st, x = x0 + this.crane + Math.sin(roll * 0.12) * 14, c = '#d8a12a', dk = shade(c, -0.35), hi = shade(c, 0.3), span = Math.round(92 * z), top = Math.round(5 * z), foot = yb + 3 - top, leg = Math.round(7 * z);
    for (const a of [0, span - leg]) { F(d, x + a, top + 6, leg, foot, c); F(d, x + a, top + 6, 1, foot, hi); F(d, x + a + leg - 2, top + 6, 2, foot, dk); for (let y = top + 12; y < yb - 4; y += 9) L(d, x + a + 1, y, x + a + leg - 2, y + 7, dk); F(d, x + a - 3, yb + 5, leg + 6, 3, dk); for (const b of [-2, 2, 6]) F(d, x + a + b, yb + 7, 3, 2, '#20242a'); }
    F(d, x - 8, top, span + 16, 8, c); F(d, x - 8, top, span + 16, 1, hi); F(d, x - 8, top + 7, span + 16, 1, dk);
    for (let a = -4; a < span - 4; a += 9) { L(d, x + a, top + 6, x + a + 4, top + 2, dk); L(d, x + a + 4, top + 2, x + a + 8, top + 6, dk); }
    const hook = x + span * 0.33 + Math.sin(roll * 0.3) * 14 * z, y = top + 13 + (16 + Math.sin(roll * 0.22) * 6) * z * smooth(0, 1, toil);
    F(d, hook - 5, top + 8, 11, 4, '#3a4046'); L(d, hook - 3, top + 12, hook - 3, y, '#33383e'); L(d, hook + 3, top + 12, hook + 3, y, '#33383e');
    if (toil > 0.5) { F(d, hook - 11, y, 23, 3, '#8a969e'); F(d, hook - 11, y, 23, 1, '#c0c9ce'); } else F(d, hook - 4, y, 9, 2, '#e3b23c');
    if (lit > 0.05) for (const a of [0.22, 0.72]) st.light(x + span * a, top + 9, 74 * z, [lit, 0.93 * lit, 0.74 * lit], 0);
    if (toil > 0.5 && rnd(Math.floor(t * 14)) > 0.45 && Math.sin(t * 0.9) > -0.3) { const [a, b] = this.slab; F(d, x0 - EDGE + a, b, 1, 1, '#ffffff', 1, '#e8f4ff'); st.light(x0 - EDGE + a, b, 22, [0.55, 0.7, 1], 1); }
  }
  // Le chantier travaille : l'échafaudage descend à la poupe, une nacelle au milieu, les soudeurs et leurs gerbes d'étincelles.
  shift(st, d, legs) {
    const { s, sx, floor, WL, toil } = this, { t } = st, base = floor + 2, drop = Math.round((1 - smooth(0, 1, toil)) * -WL), x = sx + Math.round(s.w * 0.17), w = 28, top = WL - 13, rows = Math.max(2, Math.floor((base - top - 4) / 7));
    for (let j = 0; j < rows; j++) { const y = top + 7 * j + 4 + drop; F(d, x - 1, y, w + 2, 1, '#b98a4e'); F(d, x - 1, y + 1, w + 2, 1, '#2c2a26'); F(d, x, y - 4, w, 1, '#6e7a80'); }
    for (let i = 0; i <= 3; i++) F(d, x + i * 9, top - 2 + drop, 1, base - top + 2, i % 3 ? '#77838a' : '#98a3a8');
    if (toil < 1) return;
    const arc = 0.45 + 0.55 * st.env.glow; // en plein jour, l'arc éblouit moins la coque
    man(d, x + 5, top + 11, '#e07b2c', t, true); man(d, x + 17, top + 18, '#3c6788', t, true);
    const nx = sx + Math.round(s.w * 0.56), ny = WL - 1 + Math.round(Math.sin(t * 0.35) * 4); // la nacelle
    F(d, nx + 14, base - 4, 13, 4, '#e3b23c'); F(d, nx + 15, base, 3, 2, '#20242a'); F(d, nx + 23, base, 3, 2, '#20242a'); L(d, nx + 20, base - 5, nx + 4, ny + 3, '#e3b23c'); L(d, nx + 21, base - 5, nx + 5, ny + 3, '#a87f22'); F(d, nx, ny, 8, 5, '#c4342c'); F(d, nx, ny, 8, 1, '#f2efe6'); man(d, nx + 3, ny + 2, '#e07b2c', t, true, '#e9c13c');
    man(d, sx + s.w * 0.4 + Math.sin(t * 0.25) * 20, base, '#e07b2c', t); man(d, sx + s.w * 0.86, base, '#3c6788', t);
    [[x + 9, top + 8], [nx - 1, ny - 2], legs.length ? [sx + legs.at(-1), WL + 3] : [sx + s.w * 0.9, WL + 6]].forEach(([a, b], i) => {
      if (Math.sin(t * 0.8 + (i + 1) * 2.4) < -0.25) return;
      for (let j = 0; j < 12; j++) { const v = (t * 1.5 + R(j + i * 20)) % 1; F(d, a + (R(j * 3 + i) - 0.5) * 16 * v, b + v * v * 17, 1, 1, v < 0.35 ? '#fff6cf' : v < 0.7 ? '#ffc34d' : '#e0702a', 1, v < 0.7 ? '#ffb347' : '#a03c10'); }
      if (rnd(Math.floor(t * 16) + i * 51) > 0.3) { F(d, a, b, 2, 1, '#ffffff', 1, '#ffffff'); st.light(a, b, 26, [0.85 * arc, arc, 1.25 * arc], 1); }
    });
  }
}
const EDGE = 40; // le raccord entre le quai de commerce et le chantier
