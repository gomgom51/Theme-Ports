// D'autres façons de vous proposer un colis, en grand écran (la première, le passeur sous son réverbère, est dans bigmeet.js) : le journal
// à trous, le plongeur au bout de la ligne, le landau de la mamie, la main par le hublot. Toutes finissent pareil : le capitaine regarde
// le colis, puis vous regarde. Le colis est celui de la carte (o.parcel), à sa vraie taille (bigparcel.js) : seul le cadeau passe de main en
// main ; les autres se poussent du pied, flottent au bout de la ligne, débordent du landau ou passent le hublot à deux bras.
import { R, hash, clamp01 } from './pixel.js';
import { keep, sheet, GW, GH, grad, wire, shine, lite, human, SKINS, steam, smooth, span, oval, dark, bigFilm, frame, vessel, sail, mirror, calm, tint, starry, orb } from './bigfilm.js';
import { step, eyes, wet, shutEyes, beam, arm, pop, glints, cut, perched, harbour, quay, far, zoom } from './bigcast.js';
import { captain } from './bigcaptain.js';
import { streetLamp, trench } from './bigmob.js';
import { cup } from './bigitems.js';
import { wayOf, goods, upright, paintGoods, setDown, handful, restOn } from './bigparcel.js';

const SK = SKINS[2], SLEEVE = '#2c4270';
// Le regard de fin : le colis, un battement de paupières, puis vous.
const gaze = (g, t, x, y, s, dx, dy, us) => { if (t > us - 0.14 && t < us || t > us + 1 && t % 3.1 > 2.98) shutEyes(g, x, y, s, SK); else if (t >= us) eyes(g, x, y, s, 0, 0); else eyes(g, x, y, s, dx, dy); };
// La caméra : la scène, peinte à plat, puis agrandie d'un bloc autour de (fx, fy) (peinte agrandie, ses lignes se décolleraient).
const blink = (t, p = 2.7) => t % p > p - 0.13;

// ---------- 1 : le journal à trous. Il lit sous le réverbère ; les trous vous suivent des yeux, puis le colis crève la une ----------
const J = { there: 1.6, see: 1.9, near: 2.1, rip: 3, wink: 4.5, us: 5.9, end: 7.8 };
const paper = (g, t, x, y, k, torn, look) => { // la une, tenue grande ouverte ; look : où regardent les yeux ; torn : crevée, de 0 à 1
  const w = 104, h = 80, X = x - w / 2, Y = y - h / 2 + Math.sin(t * 1.7) * 1.2, P = (a, b, c, d, col) => R(g, X + a, Y + b, c, d, col); P(0, 0, w, h, '#f0ece0'); P(0, 0, w, 2, '#fffdf4'); P(0, h - 3, w, 3, '#c8c2b0'); P(w / 2 - 1, 0, 2, h, '#c0baa8');
  P(5, 5, 42, 7, '#2c3038'); P(57, 5, 42, 7, '#2c3038'); for (let i = 0; i < 7; i++) { P(57, 34 + i * 6, 42 - (i % 3) * 5, 2, '#9c9888'); if (i > 4 || !torn) P(5, 34 + i * 6, 42 - ((i + 1) % 3) * 5, 2, '#9c9888'); }
  for (const e of [-1, 1]) { const a = w / 2 + e * 15 - 9; P(a - 1, 16, 20, 13, '#8c8676'); P(a, 17, 18, 11, '#1a1412'); if (k === 'wink' && e > 0) { P(a + 1, 20, 16, 5, SKINS[4]); P(a + 1, 24, 16, 2, '#3a2418'); } else { P(a + 1, 18, 16, 9, '#ffffff'); P(a + 6 + look * 4, 19, 6, 7, '#14161c'); P(a + 7 + look * 4, 20, 2, 2, '#ffffff'); } }
  if (torn > 0) { const c = 26, d = 53; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = 24 * torn, n = 9 + hash(i, 7) % 7; for (let j = 0; j < n; j++) R(g, X + c + Math.cos(a) * (r + j) - 3, Y + d + Math.sin(a) * (r + j) * 0.8 - 2, 6 - j * 0.4, 5 - j * 0.3, j > n - 4 ? '#ffffff' : '#ddd6c4'); } oval(g, X + c, Y + d, 23 * torn, 18 * torn, '#3a3024'); }
  return [X + 26, Y + 53];
};
export const paintBigOfferPaper = bigFilm((g, t, o) => {
  const look = o.parcel, way = wayOf(look), b = way && goods(look), box = handful(look, 5, 3.4), kick = smooth(span(t, J.rip, J.rip + 0.35)), at = way === 'ground' ? 404 - kick * (404 - Math.min(318, 370 - b.w / 2)) : 0; // at : le colis, poussé du pied de derrière lui jusqu'à vous
  const x = 404, y = 314, s = 5.4, w = smooth(span(t, 0, J.there)), cx = 40 + w * 176, z = smooth(span(t, J.near, J.near + 0.8)), out = smooth(span(t, J.rip, J.rip + 0.22)), jerk = t > J.rip && t < J.rip + 0.3 ? Math.sin((t - J.rip) * 40) * 3 : 0;
  const tube = 404 - out * (way === 'shoulder' ? Math.max(94 - b.w / 2, 30) : 0) - (t > J.rip + 0.22 ? Math.sin(t * 2.2) : 0); // le tapis, tenu derrière la page : son bout la crève
  zoom(g, 1 + z * 0.62, 300 + z * 26, 168 + z * 58, (g) => {
    harbour(g, t, 'dusk', 184); const v = vessel(o, 0, 430), wl = 250; sail(g, v, 246, wl, { img: tint(v.img, v.key, '#b87c98', 0.6) }); quay(g, 262, 'dusk'); perched(g, 86, 262, 2.6, { d: 1, wide: t > J.rip }); streetLamp(g, 484, 284, 232, 1);
    if (way === 'ground') { setDown(g, b, at, 311 + kick * 10); if (kick > 0 && t < J.rip + 0.55) { beam(g, x - 8, y - 30, x - 26, y - 14, 13, '#4a3c30'); R(g, x - 42, y - 14, 22, 8, '#14161c'); } }
    trench(g, x, y, s, { arms: [null, null] }); if (way === 'shoulder') paintGoods(g, b, tube, y - 82 + b.h / 2); for (const d of [-1, 1]) { beam(g, x + (d > 0 ? 4 : -3) * s, y - 15 * s, x + 2 + d * 46, y - 11 * s, 15, d > 0 ? '#ccb080' : '#947a50'); beam(g, x + 2 + d * 46, y - 11 * s, x + 2 + d * 50, y - 15.4 * s, 13, d > 0 ? '#ccb080' : '#947a50'); }
    const [px, py] = paper(g, t, x + 2 + jerk, y - 17.6 * s, t > J.wink && t < J.wink + 0.5 ? 'wink' : '', out, t < J.us ? -1 : -0.5);
    for (const d of [-1, 1]) if (d > 0 || !out) for (let i = 0; i < 4; i++) R(g, x + 2 + jerk + d * 52 - (d > 0 ? 12 : 3), y - 17.6 * s + i * 6, 15 - (i === 3 ? 3 : 0), 5, i % 2 ? SKINS[4] : lite(SKINS[4], 0.14)); // ses doigts, au bord de la page
    if (out > 0) { // le poing au travers, et le colis au bout
      const hx = px - 46 * out, hy = py + 6, tap = t > J.rip + 0.35, pat = tap && t < J.rip + 1.4 ? Math.abs(Math.sin((t - J.rip - 0.35) * 7)) * 8 : 0;
      if (way === 'shoulder') { g.save(); g.beginPath(); g.rect(0, 0, px + 8, GH); g.clip(); paintGoods(g, b, tube, y - 82 + b.h / 2); g.restore(); if (t < J.us + 1.2) glints(g, t, tube - b.w / 2 + 14, y - 82, 34, 4); } // le tapis lui-même passe au travers
      else if (way === 'ground' && tap) { restOn(g, px, py + 2, Math.min(at + (b.grip ? 5 : b.w * 0.3), px - 22), 322 - b.h - pat, 15, '#b89c6c', SKINS[4]); if (t < J.us + 1.2) glints(g, t, at, 322 - b.h * 0.6, b.w / 2 + 14, 4); }
      else { beam(g, px, py + 2, hx, hy, 15, '#b89c6c'); for (let i = 0; i < 3; i++) R(g, px - 8 - i * 9, py - 4 + i, 2, 13, '#947a50'); R(g, hx - 8, hy - 7, 14, 15, SKINS[4]); if (way !== 'ground') { const X = b ? hx - 6 - b.w / 2 : hx - 20; box(g, X, hy + 12); if (t < J.us + 1.2) glints(g, t, X, hy - 2, 27, 4); } }
      const q = t - J.rip; if (q < 1.6) for (let i = 0; i < 16; i++) { const a = Math.PI + (hash(i, 5) % 120 - 60) / 70, r = (70 + hash(i, 6) % 80) * Math.min(q, 0.5); R(g, px + Math.cos(a) * r - q * 12 + Math.sin(t * 6 + i) * 4, py + Math.sin(a) * r + q * q * 46, 5, 4, i % 3 ? '#f0ece0' : '#9c9888'); }
    }
    const hop = t > J.rip ? Math.sin(clamp01((t - J.rip) / 0.3) * Math.PI) * 9 : 0; captain(g, cx, y - hop, 5, { step: step(t, w < 1, 7), arms: hop > 1 ? [0.9, 0.9] : [0.2, 0.2] }); gaze(g, t, cx, y - hop, 5, 1, out > 0 ? (way === 'ground' ? 1 : 0.7) : 0, J.us); if (t > J.see && t < J.see + 0.7 || t > J.rip && t < J.rip + 0.7) pop(g, cx + 2, 160 - hop, 3);
  }); frame(g, 0.5);
});

// ---------- 2 : la pêche, au petit matin. Ça mord : un colis ; dessous, un plongeur, le pouce levé, qui repart tuba dehors ----------
const F = { bite: 1.5, pull: 1.9, up: 2.7, rise: 3.3, thumb: 4.1, sink: 5.4, us: 6.1, end: 8.6 };
const jetty = () => keep('of-jetty', () => sheet(GW, 74, (q) => { // le môle : la pierre, la ligne d'algues, un anneau
  q.drawImage(grad(['#8c7c88', '#6c5c6c', '#443a4c'], GW, 74), 0, 0); R(q, 0, 0, GW, 5, '#e4b8a0'); R(q, 0, 5, GW, 2, '#4c4054'); for (let r = 0; r < 4; r++) { R(q, 0, 7 + r * 17, GW, 1, '#4c4054'); for (let x = (r % 2) * 32 - 16; x < GW; x += 64) R(q, x, 7 + r * 17, 1, 17, '#4c4054'); } for (let x = 0; x < GW; x += 3) R(q, x, 60 - hash(x, 9) % 7, 3, 20, hash(x, 10) % 3 ? '#3c4a3c' : '#2e3a32');
}));
const diver = (g, t, x, wl, up, thumb) => { // une cagoule noire, un masque jaune, un tuba ; up : sorti de l'eau, de 0 à 1
  const s = 5.6, y = wl + (1 - up) * 92, P = (a, b, w, h, c) => R(g, x + a * s, y + b * s, w * s, h * s, c); g.save(); g.beginPath(); g.rect(0, 0, GW, wl + 2); g.clip();
  P(-6, -4, 13, 8, '#16181e'); P(-6, -4, 2, 8, '#0a0b10'); P(5, -4, 2, 8, '#2c303a'); P(-4, -12, 9, 9, '#16181e'); P(-3, -13, 7, 1, '#16181e'); P(-4, -12, 1.4, 8, '#0a0b10'); P(3.8, -12, 1.2, 8, '#343a46'); // les épaules, la cagoule
  P(-3.6, -10.8, 8.2, 4.6, '#f2c83c'); P(-3, -10.2, 7, 3.4, '#a8dcec'); P(-3, -10.2, 7, 0.7, '#e0f8ff'); const shut = blink(t, 1.9); for (const e of [-1.9, 1.3]) if (shut) P(e - 0.2, -8.4, 1.9, 0.4, '#1c2c38'); else { P(e - 0.2, -9.4, 1.9, 1.9, '#ffffff'); P(e + (thumb ? -0.1 : 0.4) * 1, -9, 0.9, 1.2, '#14161c'); }
  P(-1.6, -5.8, 4, 1.5, SKINS[0]); P(-0.8, -5.4, 2.4, 0.9, '#e8622c'); P(1.4, -5.4, 4.6, 0.9, '#e8622c'); P(5.2, -16, 1.1, 11.4, '#e8622c'); P(5.2, -18, 1.1, 2.4, '#ffd23c'); // le tuba
  if (thumb > 0) { const hx = x - 9.4 * s, hy = y - (1 + 8 * thumb) * s; arm(g, x - 5 * s, y - 2 * s, hx, hy, 15, '#16181e', '#16181e'); R(g, hx - 9, hy - 8, 18, 14, '#2c303a'); R(g, hx - 9, hy - 8, 18, 3, '#4a505c'); R(g, hx - 2, hy - 20, 7, 14, '#2c303a'); R(g, hx - 2, hy - 20, 7, 2, '#4a505c'); }
  g.restore(); if (up > 0.05) { for (let i = 0; i < 3; i++) { const q = (t * 0.8 + i / 3) % 1; g.globalAlpha = 1 - q; oval(g, x + 2, wl + 1, 44 + q * 40, 3 + q * 4, '#f8dcc8'); g.globalAlpha = 1; } g.save(); g.globalAlpha = 0.9; oval(g, x + 2, wl + 1, 42, 4, '#5c6888'); g.restore(); }
};
export const paintBigOfferFish = bigFilm((g, t, o) => {
  const look = o.parcel, way = wayOf(look), b = way && goods(look), box = handful(look, 5, 4.2), floats = way && way !== 'hand'; // un gros colis ne se lève pas au bout d'une ligne : il flotte, et la canne plie
  const by = 214, WL = 288, x = 170, s = 5, y = by + 41, z = smooth(span(t, F.pull, F.up + 0.4)), pull = smooth(span(t, F.pull, F.up)), nib = t > F.bite ? Math.sin(t * 22) * 2 * (1 - pull) : 0, on = t > F.pull + 0.25;
  zoom(g, 1 + z * 0.36, 300 - z * 4, 168 + z * 44, (g) => {
    harbour(g, t, 'dawn', 150); const v = vessel(o, 0, 400), wl = 204; sail(g, v, 560, wl, { img: tint(v.img, v.key, '#d8b0b8', 0.5) }); mirror(g, t, wl, by, { a: 0.3 }); g.drawImage(jetty(), 0, by); calm(g, t, WL - 6, GH, ['#8c84a4', '#5c6488', '#3c4870'], ['#fff0d0', '#c8a8b0'], 60);
    // le seau, la mouette qui guette
    R(g, 92, by - 20, 24, 22, '#7c98a8'); R(g, 92, by - 20, 24, 3, '#c4d8e0'); R(g, 90, by - 22, 28, 3, '#4c6474'); perched(g, 62, by + 2, 2.6, { d: 1, wide: t > F.pull && t < F.us, blink: blink(t) });
    // assis au bord, les jambes dans le vide
    g.save(); g.beginPath(); g.rect(0, 0, GW, by + 2); g.clip(); captain(g, x, y, s, { arms: [null, null] }); g.restore(); R(g, x - 20, by + 2, 46, 7, '#3c3040'); for (const a of [-17, 6]) { const k = Math.sin(t * 2.2 + a) * 3; R(g, x + a - 1, by - 7, 18, 13, '#243050'); R(g, x + a - 1, by - 7, 18, 3, '#344266'); for (let j = 0; j < 20; j++) R(g, x + a + 1 + k * j / 20, by + 6 + j, 13, 1, '#141c30'); R(g, x + a - 1 + k, by + 25, 18, 6, '#0c0e14'); } // les genoux vers nous, les pieds dans le vide
    if (t < F.bite) shutEyes(g, x, y, s, SK); else if (t < F.rise + 0.2) eyes(g, x, y, s, 1, on ? 0.2 : 0.9); else gaze(g, t, x, y, s, t < F.sink + 0.2 ? 1 : 1, t < F.sink ? 1 : 0.2, F.us); if (t < F.bite) { const q = t * 0.8 % 1; g.globalAlpha = 1 - q; R(g, x + 26 + q * 14, y - 128 - q * 26, 10, 3, '#fff4dc'); R(g, x + 30 + q * 14, y - 125 - q * 26, 4, 3, '#fff4dc'); R(g, x + 26 + q * 14, y - 122 - q * 26, 10, 3, '#fff4dc'); g.globalAlpha = 1; }
    if (t > F.bite && t < F.bite + 0.6 || t > F.rise + 0.3 && t < F.rise + 1) pop(g, x + 2, y - 27.6 * s, 3);
    // la canne, la ligne, le bouchon ou le colis
    const hx = x + 34, hy = y - 62 - pull * 8, bend = (t > F.bite && !on ? 14 + nib : 0) + pull * (floats ? 70 + Math.sin(t * 1.6) * 3 : 10), tx = 318 - pull * 14, ty = 118 - pull * 30 + bend; for (let i = 0; i <= 40; i++) { const q = i / 40; R(g, hx + (tx - hx) * q, hy + (ty - hy) * q - Math.sin(q * Math.PI) * (floats ? 16 + bend * 0.45 : 16 - bend * 0.2) - 1, 3, q < 0.3 ? 4 : 2, q < 0.14 ? '#3a2418' : '#a8743c'); }
    arm(g, x + 4 * s, y - 14.6 * s, hx + 8, hy - 2, 14, SLEEVE, SK); arm(g, x - 3 * s, y - 14.4 * s, hx - 8, hy + 6, 14, '#14213d', SK);
    const lx = tx + 2 + Math.sin(t * 1.9) * (on ? 4 : 1), ly = on ? floats ? WL + b.h * 0.36 + (1 - pull) * (b.h * 0.64 + 12) + Math.sin(t * 1.6) * 2 : WL - pull * 66 + Math.sin(t * 1.6) * 1.5 : WL - 5 + (t > F.bite ? 5 + nib : Math.sin(t * 2) * 1.4); wire(g, tx, ty, lx, floats && on ? Math.min(WL, ly - b.h) : ly - (on ? 24 : 0), '#f4ecdc');
    if (on && floats) { // il flotte au pied du môle, à demi sorti de l'eau
      g.save(); g.beginPath(); g.rect(0, 0, GW, WL); g.clip(); paintGoods(g, b, lx, ly); g.restore(); const out = Math.min(1, Math.max(0, (WL - ly + b.h) / (b.h * 0.6))); if (out > 0) { g.save(); g.globalAlpha = 0.45; for (let j = 0; j < 16; j += 2) R(g, lx - b.w / 2 + 3 + Math.sin(t * 3 + j) * 2, WL + 2 + j, b.w - 6 - j, 1, '#241c34'); g.restore(); for (const [a, w] of [[0, 14], [3, 30]]) { const e = Math.sin(t * 2 + a) * 3; R(g, lx - b.w / 2 - w / 2 - e, WL + a, w, 2, '#f0f4fc'); R(g, lx + b.w / 2 - w / 2 + e, WL + a, w, 2, '#f0f4fc'); } R(g, lx - b.w / 2, WL, b.w, 1, '#f0f4fc'); }
      if (pull >= 1 && t < F.sink) glints(g, t, lx, ly - b.h * 0.7, b.w / 2 + 16, 4); if (pull < 1) for (let i = 0; i < 22; i++) { const q = (t * 2 + i / 22) % 1; R(g, lx - b.w / 2 - 8 + hash(i, 3) % (b.w + 16), WL - Math.sin(q * Math.PI) * (10 + hash(i, 4) % 34), 3, 3, '#f0f4fc'); } if (t > F.pull + 0.2 && t < F.rise + 0.6) wet(g, t, x + 20, y - 100, 0.8, 3); // il tire de toutes ses forces
    } else if (on) { g.save(); g.beginPath(); g.rect(0, 0, GW, WL); g.clip(); box(g, lx, ly + 6); g.restore(); if (t < F.us + 1.5) for (let i = 0; i < 7; i++) { const q = (t * 1.5 + i / 7) % 1; R(g, lx - 18 + i * 6, ly + 6 + q * q * (WL - ly - 6), 2, 4, '#e4f4fc'); } if (pull >= 1 && t < F.sink) glints(g, t, lx, ly - 10, 34, 4); if (pull < 1) for (let i = 0; i < 14; i++) { const q = (t * 2 + i / 14) % 1; R(g, lx - 26 + hash(i, 3) % 52, WL - Math.sin(q * Math.PI) * (8 + hash(i, 4) % 20), 3, 3, '#f0f4fc'); } } else { R(g, lx - 3, ly - 4, 7, 5, '#e84c3c'); R(g, lx - 3, ly + 1, 7, 4, '#fbfaf4'); oval(g, lx, WL + 1, 12 + (t > F.bite ? Math.abs(nib) * 4 : 0), 2, '#e0c8cc'); }
    // le plongeur
    const up = smooth(span(t, F.rise, F.rise + 0.5)) * (1 - smooth(span(t, F.sink, F.sink + 0.5))), dx = Math.max(398, floats ? 370 + b.w / 2 : 0); if (t > F.rise - 0.7 && t < F.rise + 0.1 || t > F.sink + 0.4 && t < F.sink + 0.9) for (let i = 0; i < 9; i++) { const q = (t * 1.6 + i / 9) % 1; oval(g, dx - 24 + hash(i, 8) % 48, WL + 2 - q * 5, 3 * (1 - q) + 1, 2, '#ffffff'); }
    if (up > 0) diver(g, t, dx, WL, up, smooth(span(t, F.thumb, F.thumb + 0.25)));
    if (t > F.sink + 0.35) { const q = t - F.sink - 0.35, X = dx + 30 + q * 30, h = 24 * smooth(span(q, 0, 0.3)), Y = WL + 4 + Math.sin(t * 2) * 1.2; if (X < 640) { R(g, X, Y - h, 6, h, '#e8622c'); R(g, X, Y - h - 6, 6, 8, '#ffd23c'); for (let i = 0; i < 9; i++) { R(g, X - 6 - i * 9, Y - 1 - i * 0.7, 6, 1, '#fff0e0'); R(g, X - 6 - i * 9, Y + 1 + i * 0.9, 6, 1, '#fff0e0'); } oval(g, X + 3, Y + 1, 8, 2, '#fff0e0'); } } // le tuba s'en va
  }); frame(g, 0.45);
});

// ---------- 3 : le landau, un bel après-midi. Quel beau bébé… en papier kraft ----------
const L = { here: 1.7, lean: 2.1, close: 3, open: 3.7, back: 5.5, us: 6.6, end: 8.6 };
const granny = (g, t, x, y, s, walk) => { // la mamie : tout en noir, le chignon, un fichu, les lunettes noires, le cigare
  const P = (a, b, w, h, c) => R(g, x + a * s, y + b * s, w * s, h * s, c), S = SKINS[2]; human(g, x, y, { s, k: 2, coat: '#2c2834', legs: '#1c1a22', hat: 'bare', hair: '#e4e0e4', skirt: true, step: walk, arms: [null, null] });
  P(-5, -10, 11, 7, '#24202c'); P(-5, -10, 2, 7, '#1a1720'); P(-5, -17.4, 11, 3.6, '#7c3448'); P(-4, -14, 9, 1.6, '#7c3448'); P(-1, -13, 3, 3, '#7c3448'); P(-5, -17.4, 11, 0.6, '#b0607a'); for (let i = 0; i < 6; i++) P(-4 + i * 1.7, -12.6 + Math.abs(i - 2.5) * -0.3, 0.6, 1, '#b0607a'); // le châle et ses franges
  P(-3, -24.6, 7, 2, '#f4f0f4'); P(-3, -22.8, 0.9, 3.4, '#e8e4e8'); P(3.1, -22.8, 0.9, 3.4, '#c8c4cc'); P(-2.1, -22.6, 5.2, 5.4, S); P(-1.6, -20, 1.1, 0.8, '#e8a088'); P(2, -20, 1.1, 0.8, '#e8a088'); P(-1, -27.4, 3.4, 3, '#f4f0f4'); P(1.2, -27, 1, 2.4, '#c8c4cc'); // le chignon
  for (const e of [-1.8, 0.8]) { P(e, -21.6, 2, 1.9, '#0c0c12'); P(e + 0.3, -21.4, 0.6, 0.6, '#7c8494'); } P(0, -21, 1, 0.5, '#0c0c12'); P(-1.6, -19.2, 0.8, 0.5, dark(S, 0.75)); P(2, -19.2, 0.8, 0.5, dark(S, 0.75)); P(-0.6, -18.7, 2.6, 0.6, '#8c3438');
  P(-4.8, -18.9, 4.2, 0.9, '#6a4024'); P(-5.4, -18.9, 0.8, 0.9, Math.sin(t * 3.4) > -0.3 ? '#ff8a3a' : '#c84c1c'); steam(g, t, x - 5.2 * s, y - 19.6 * s, { n: 6, rise: 40, drift: -5, r0: 1, r1: 6, c: '#c8ccd0', k: 0.7 });
};
// Le gros « bébé » du landau, à sa vraie taille : le bonnet de dentelle derrière la tête, et la couverture tirée dessus tant qu'on ne l'a pas vu.
const swaddle = (g, look, x, rim, bare) => {
  const b = upright(look), y = rim + (b.w > 80 ? 3 : Math.min(23, Math.round(b.h * 0.35))), top = y - b.h, r = Math.min(46, b.w / 2 + 7), cy = top + r - 8;
  for (let i = 0; i < 18; i++) { const a = Math.PI + i / 17 * Math.PI; oval(g, x + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9, 5, 5, '#ffffff'); } g.save(); g.beginPath(); g.rect(0, 0, GW, rim); g.clip(); oval(g, x, cy, r, r * 0.9, '#fbe4e8', '#f0c8d0'); g.restore(); paintGoods(g, b, x, y);
  if (bare) return; const T = top - 3, h = rim - T; for (let j = 0; j < h; j++) { const w = b.w / 2 + 4 - Math.max(0, 5 - j) * 1.6; R(g, x - w, T + j, w * 2, 1, j < 4 ? '#ffffff' : '#a8d4e8'); R(g, x + w - 5, T + j, 5, 1, j < 4 ? '#dce4ec' : '#80b0cc'); } for (let i = 0; i * 11 < b.w - 8; i++) for (let j = 0; j * 11 < h - 10; j++) R(g, x - b.w / 2 + 5 + i * 11 + (j % 2) * 4, T + 8 + j * 11, 3, 3, '#ffffff');
};
const pram = (g, t, x, y, s, roll, look, bare) => { // le landau, de profil : la nacelle bleu nuit, la capote du côté de la mamie, un bonnet qui dépasse
  const P = (a, b, w, h, c) => R(g, x + a * s, y + b * s, w * s, h * s, c), C = '#2c4c7c', H = '#4470a8', dk = '#1c3254'; for (const [a, r] of [[-6, 4], [6, 4]]) { const X = x + a * s, Y = y - r * s; for (let i = 0; i < 40; i++) { const q = i / 40 * Math.PI * 2; R(g, X + Math.cos(q) * r * s - 1.5, Y + Math.sin(q) * r * s - 1.5, 3, 3, '#24262e'); } for (let i = 0; i < 4; i++) { const q = roll + i * Math.PI / 4; wire(g, X - Math.cos(q) * r * s, Y - Math.sin(q) * r * s, X + Math.cos(q) * r * s, Y + Math.sin(q) * r * s, '#c8ccd4'); } oval(g, X, Y, 3, 3, '#e0b84c'); }
  beam(g, x - 6 * s, y - 4 * s, x + 5 * s, y - 8 * s, 3, '#c8ccd4'); beam(g, x + 6 * s, y - 4 * s, x - 5 * s, y - 8 * s, 3, '#c8ccd4');
  const hood = () => { for (let i = 0; i < 26; i++) { const q = i / 25, a = -Math.PI / 2 + q * Math.PI / 2, r = 9.4 * s; beam(g, x + 0.6 * s + Math.cos(a) * r, y - 14 * s + Math.sin(a) * r * 0.98, x + 1.6 * s, y - 14 * s, 3, i % 6 === 0 ? dk : i > 14 ? C : H); } };
  if (look) { hood(); swaddle(g, look, Math.round(x - 1.4 * s), Math.round(y - 14.4 * s), bare); } else { P(-3.6, -17.2, 5.6, 4.4, '#fbf4f0'); P(-4.4, -16.4, 1.4, 3, '#fbf4f0'); P(-4.6, -16.6, 0.8, 3.4, '#f0c0cc'); P(-3, -17.6, 4, 0.6, '#f0c0cc'); } // le bonnet
  for (let j = 0; j < 7 * s; j++) { const q = j / (7 * s), w = (9.6 - q * q * 3.4) * s; R(g, x - w, y - 14 * s + j, w * 2, 1, q < 0.12 ? H : q > 0.8 ? dk : C); } P(-9.6, -14.4, 19.2, 0.9, '#f0ece0'); for (let i = 0; i < 12; i++) P(-9.4 + i * 1.6, -13.6, 0.9, 0.7, '#f0ece0');
  if (!look) hood();
  beam(g, x + 9 * s, y - 12 * s, x + 13.4 * s, y - 15.4 * s, 4, '#c8ccd4'); beam(g, x + 13 * s, y - 15.6 * s, x + 15 * s, y - 15.6 * s, 5, '#3a2418');
};
const cradle = (g, t, d, look) => { // dans le landau, de tout près : la couverture descend
  const op = smooth(span(d, L.open - L.close, L.open - L.close + 0.55)), sw = Math.sin(t * 2.4) * 5; R(g, 0, 0, GW, GH, '#1a2c4c'); g.save(); g.translate(Math.round(sw), Math.round(Math.abs(sw) * 0.3));
  for (let j = 0; j < 30; j++) { const q = j / 29; oval(g, 300, 250, 320 - j * 5, 262 - j * 5, q < 0.1 ? '#4470a8' : j % 6 === 0 ? '#1c3254' : lite('#24406c', 0.02 * (j % 3))); } oval(g, 300, 252, 168, 150, '#14243e'); // la capote, en éventail
  oval(g, 300, 226, 146, 92, '#fbf6f0', '#e0d4d0'); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; oval(g, 300 + Math.cos(a) * 146, 226 + Math.sin(a) * 92, 10, 8, '#ffffff'); } // l'oreiller de dentelle
  const b = look && upright(look), m = b && Math.max(2, Math.min(4, Math.floor(240 / Math.max(b.w, b.h)))), X = 300, W = b ? b.w * m : 126, T = b ? b.h * m : 112, Y = b ? Math.max(46, 268 - T) : 156, rx = b ? W / 2 + 26 : 88, ry = b ? Math.min(rx, T / 2 + 26) : 82, cy = b ? Y + ry - 26 : 196; // de tout près, m fois plus gros
  for (let i = 0; i < 26; i++) { const a = Math.PI + i / 25 * Math.PI; oval(g, 300 + Math.cos(a) * rx, cy + Math.sin(a) * ry, 13, 12, '#ffffff'); } oval(g, 300, cy - (b ? 0 : 4), rx, ry, '#fbe4e8', '#f0c8d0'); // le bonnet
  if (b) paintGoods(g, { ...b, w: W, h: T }, X, Y + T); else { R(g, X - W / 2, Y, W, T, '#b8864a'); R(g, X - W / 2, Y, W, 8, '#dcac6c'); R(g, X + W / 2 - 10, Y, 10, T, '#8a5f30'); R(g, X - 7, Y, 14, T, '#f0e2bc'); R(g, X - W / 2, Y + 42, W, 12, '#f0e2bc'); for (const e of [-1, 1]) { oval(g, X + e * 20, Y - 4, 17, 11, '#f0e2bc', '#d4c498'); oval(g, X + e * 20, Y - 4, 8, 5, '#b8864a'); } R(g, X - 7, Y - 10, 14, 14, '#dccc9c'); } // le colis, à la place du bébé
  const D = b ? Math.min(Y + T * 0.46, 200) : Y + 64;
  R(g, X - 15, D, 30, 8, '#58b8d8'); R(g, X - 19, D - 6, 38, 7, '#8ce0f4'); oval(g, X, D + 14, 13, 12, '#f4d048'); oval(g, X, D + 14, 6, 5, '#b8864a'); // la tétine
  const b0 = Y + 16, by = b0 + op * (276 - b0); g.save(); g.beginPath(); g.rect(-20, by, GW + 40, GH); g.clip(); oval(g, 300, 330, 236, Math.max(170, 340 - by), '#a8d4e8', '#80b0cc'); for (let i = 0; i < 9; i++) for (let j = 0; j < (b ? 9 : 5); j++) R(g, 96 + i * 50 + (j % 2) * 24, by + 28 + j * 32, 9, 9, '#ffffff'); R(g, 60, by, 480, 16, '#ffffff'); for (let i = 0; i < 32; i++) oval(g, 66 + i * 15, by + 16, 8, 5, '#ffffff'); g.restore();
  const k = smooth(span(d, 0.1, 0.5)) * (1 - smooth(span(d, L.back - L.close - 0.7, L.back - L.close - 0.2))); if (k > 0) { const hx = 402 + (1 - k) * 260, hy = by + 8 + (1 - k) * 60; beam(g, 660, hy + 60, hx + 26, hy + 6, 54, '#2c2834'); beam(g, 640, hy + 48, hx + 40, hy + 2, 8, '#7c3448'); oval(g, hx + 12, hy, 24, 19, '#f4f0e8', '#d4ccc4'); for (let i = 0; i < 3; i++) R(g, hx - 24, hy - 14 + i * 11, 30, 9, '#f4f0e8'); R(g, hx + 32, hy - 20, 9, 42, '#ffffff'); } // sa main gantée de blanc
  if (op >= 1) glints(g, t, 300, b ? Math.max(120, cy) : 196, b ? W / 2 + 40 : 104, 6); g.restore();
};
export const paintBigOfferPram = bigFilm((g, t, o) => {
  if (t >= L.close && t < L.back) { cradle(g, t, t - L.close, o.parcel); cut(g, t, L.close, L.back); return void frame(g, 0.6); }
  const w = smooth(span(t, 0, L.here)), px = 640 - w * 250, lean = smooth(span(t, L.lean, L.lean + 0.4)) * (1 - smooth(span(t, L.us - 0.3, L.us))), cx = 226, y = 314, back = t >= L.back, z = smooth(span(t, L.lean + 0.1, L.close + 0.1)), Z = back ? 1.5 : 1 + z * 1.4, fx = back ? 338 : 300 + z * 76, fy = back ? 222 : 168 + z * 76;
  zoom(g, Z, fx, fy, (g) => {
    harbour(g, t, 'day', 170); const v = vessel(o, 0, 430), wl = 236; sail(g, v, 300, wl); mirror(g, t, wl, 252, { a: 0.35 }); quay(g, 250, 'day'); perched(g, 96, 268, 2.6, { d: 1, blink: blink(t) });
    const rock = t > L.here ? Math.sin(t * 2.4) * 2 : 0, gx = px + 15.4 * 4.6 + 26; granny(g, t, gx, y, 4.8, step(t, w < 1, 6)); pram(g, t, px + rock, y + 2, 4.6, w * -12 + rock * 0.05, o.parcel, back); arm(g, gx + 4 * 4.8, y - 14.4 * 4.8, px + rock + 14.6 * 4.6, y - 15.4 * 4.6, 13, '#24202c', '#f4f0e8');
    if (t < L.close && t > L.lean) for (let i = 0; i < 2; i++) { const q = (t * 0.9 + i / 2) % 1; g.globalAlpha = 1 - q; const X = cx + 40 + i * 12, Y = 196 - q * 30; R(g, X, Y, 4, 4, '#f05a78'); R(g, X + 5, Y, 4, 4, '#f05a78'); R(g, X, Y + 3, 9, 3, '#f05a78'); R(g, X + 2, Y + 6, 5, 2, '#f05a78'); g.globalAlpha = 1; } // attendri
    const X = cx + lean * 12, Y = y; captain(g, X, Y + lean * 3, 5, { arms: t > L.lean && t < L.close ? [0.7, 1.1] : [0.2, 0.2] }); if (back) gaze(g, t, X, Y + lean * 3, 5, 1, 0.8, L.us); else eyes(g, X, Y + lean * 3, 5, 1, lean * 0.8); if (back && t < L.back + 0.8) pop(g, X, 158, 3);
  }); cut(g, t, L.close, L.back); frame(g, 0.42);
});

// ---------- 4 : le hublot, la nuit, à bord. Trois coups sur la coque ; une main pose un colis… et prend votre café ----------
const H = { knock: 1, look: 1.4, in: 1.9, put: 2.7, out: 3.4, again: 3.9, grab: 4.6, gone: 5.3, sip: 5.6, ret: 6.4, set: 7, us: 7.7, end: 9.6 };
const PORT = [398, 118, 62]; // le hublot : son centre, son rayon
const cabin = (g, t, o) => {
  const [X, Y, r] = PORT; g.save(); g.beginPath(); g.rect(X - r, Y - r, r * 2, r * 2); g.clip(); g.drawImage(grad(['#070d20', '#14204a', '#2c3c62'], r * 2 + 4, r + 34), X - r - 2, Y - r); starry(g, t, 26, r * 2, 60, X - r, Y - r); orb(g, X + 30, Y - 32, 10, '#f4f0dc', '#d8d4c0'); g.drawImage(tint(far('dusk'), 'mobfar', '#141c3c', 0.62, 'source-atop'), X - 210, Y - 56); calm(g, t, Y + 34, Y + r + 2, ['#1c2c50', '#0e1a38'], ['#ffd27a', '#46608c'], 60); g.restore();
  g.drawImage(keep('of-cabin', () => sheet(GW, GH, (q) => { // les lambris, percés du hublot
    q.drawImage(grad(['#4a3024', '#5c3c2c', '#4c3024'], GW, GH), 0, 0); for (let x = 0; x < GW; x += 40) { R(q, x, 0, 2, 262, '#341f18'); R(q, x + 2, 0, 1, 262, '#7a5440'); } R(q, 0, 212, GW, 6, '#341f18'); R(q, 0, 212, GW, 2, '#8c6248'); q.globalCompositeOperation = 'destination-out'; oval(q, X, Y, r, r, '#000000'); q.globalCompositeOperation = 'source-over';
    for (let a = 0; a < 720; a++) { const u = a / 720 * Math.PI * 2; for (let d = 0; d < 15; d++) R(q, X + Math.cos(u) * (r + d) - 1, Y + Math.sin(u) * (r + d) - 1, 2, 2, d < 3 ? '#7c5a24' : d > 11 ? '#8c6428' : Math.sin(u) < -0.2 ? '#f4d884' : Math.sin(u) > 0.5 ? '#a87c34' : '#d4a84c'); } for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8 * Math.PI * 2; oval(q, X + Math.cos(u) * (r + 7.5), Y + Math.sin(u) * (r + 7.5), 3, 3, '#7c5a24'); }
  })), 0, 0);
  // au mur : votre navire, encadré ; la lampe qui balance
  R(g, 206, 50, 120, 74, '#2c1a12'); R(g, 209, 53, 114, 68, '#c89a4c'); R(g, 213, 57, 106, 60, '#a8d0e4'); R(g, 213, 96, 106, 21, '#3c7c98'); g.save(); g.beginPath(); g.rect(213, 57, 106, 60); g.clip(); const v = vessel(o, 0, 104, { name: false }); sail(g, v, 266 + v.len / 2, 98); g.restore();
  const a = Math.sin(t * 1.3) * 0.12, lx = 116 + Math.sin(a) * 74, ly = Math.cos(a) * 74; wire(g, 116, 0, lx, ly - 12, '#1c1210'); for (let j = 0; j < 14; j++) R(g, lx - 6 - j * 1.3, ly - 12 + j, 12 + j * 2.6, 1, j < 3 ? '#e0b050' : '#b8862c'); oval(g, lx, ly + 4, 8, 5, '#fff4c0'); shine(g, lx, ly + 10, 210, 150, '#ffc868', 0.5);
};
const longArm = (g, x, y, grip) => { // le bras, du hublot jusqu'à la table : manche mastic, gant noir ; grip : ce qu'il tient, dessiné sous les doigts
  const [X, Y, r] = PORT, sx = X + 18, sy = Y + 20, ex = (sx + x) / 2 + 34, ey = Math.min(sy, y) - 6 + Math.abs(y - sy) * 0.3; g.save(); g.beginPath(); g.rect(0, Y + r + 9, GW, GH); g.rect(0, 0, X - r * 0.72, GH); g.arc(X, Y, r, 0, Math.PI * 2); g.clip('nonzero'); beam(g, sx + 30, sy + 6, ex, ey, 30, '#947a50'); beam(g, sx + 30, sy, ex, ey - 4, 20, '#b89c6c'); beam(g, ex, ey, x + 10, y - 16, 25, '#947a50'); beam(g, ex, ey - 3, x + 8, y - 20, 16, '#b89c6c'); g.restore();
  R(g, x - 4, y - 30, 28, 12, '#6a4c30'); grip?.(); R(g, x - 10, y - 24, 30, 18, '#16161c'); R(g, x - 10, y - 24, 30, 4, '#3a3a46'); for (let i = 0; i < 4; i++) R(g, x - 13 + i * 8, y - 10, 7, 13, i % 2 ? '#16161c' : '#22222a');
};
// Le gros colis passe le hublot, poussé à deux bras, et tombe sur la table. b : le colis ; px : sa place sur la table.
const shoved = (g, t, b, px, table) => {
  const [X, Y, r] = PORT, a = smooth(span(t, H.in, H.in + 0.45)), q = clamp01((t - H.in - 0.5) / (H.put - H.in - 0.5)), out = smooth(span(t, H.put, H.out - 0.2)), y0 = Y + b.h / 2, x = X + (1 - a) * (r + b.w / 2) + q * (px - X), y = y0 + (1 - a) * 30 + q * q * (table - y0);
  if (t > H.in && t < H.out) { g.save(); g.beginPath(); g.arc(X, Y, r, 0, Math.PI * 2); g.clip(); if (!q) paintGoods(g, b, x, y); for (const e of [-1, 1]) { const hx = X + e * Math.min(b.w / 2 + 2, r - 14) + (1 - a) * 90, hy = Y + 4 + out * 70 + (q > 0 && !out ? -6 : 0); beam(g, X + e * 22 + 30, Y + r + 30, hx, hy + 12, 22, e > 0 ? '#b89c6c' : '#947a50'); R(g, hx - 13, hy - 12, 26, 20, '#16161c'); R(g, hx - 13, hy - 12, 26, 4, '#3a3a46'); for (let i = 0; i < 3; i++) R(g, hx - 12 + i * 9, hy - 18, 7, 8, '#22222a'); } g.restore(); }
  if (q > 0 && t <= H.put) paintGoods(g, b, x, y);
};
export const paintBigOfferPort = bigFilm((g, t, o) => {
  const look = o.parcel, way = wayOf(look), b = way && goods(look, 6.2), box = handful(look, 6.2, 6.2), big = way && way !== 'hand', thud = big && t > H.put ? Math.max(0, 1 - (t - H.put) / 0.5) : 0; // thud : il tombe sur la table, tout saute
  const [X, Y, r] = PORT, T = 262, PX = 356, CX = 254, x = 120, y = 330, s = 6.2, z = smooth(span(t, H.look, H.in + 0.3)) * 0.14; zoom(g, 1 + z, 300 - z * 60, 168 + z * 110 + Math.round(Math.sin(thud * 20) * thud * 5), (g) => {
    cabin(g, t, o); const sit = t < H.look; captain(g, x, y, s, { arms: [null, null] }); const Q = t - H.knock, moved = t > H.put, taken = t > H.grab, home = t > H.set;
    if (sit) { if (blink(t, 1.1)) shutEyes(g, x, y, s, SK); else eyes(g, x, y, s, 0.5, 1); } else if (t < H.us - 0.14) eyes(g, x, y, s, 1, t < H.in ? -0.8 : t > H.out && t < H.again ? 0.8 : t > H.gone && t < H.ret ? -0.8 : 0.5); else gaze(g, t, x, y, s, 1, 0.8, H.us);
    if (Q > 0 && Q < 0.75) { const u = Q % 0.25 / 0.25; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; for (let j = 0; j < 4; j++) R(g, X + Math.cos(a) * (r + 20 + u * 12 + j * 3) - 2, Y + Math.sin(a) * (r + 20 + u * 12 + j * 3) - 2, 4, 4, '#fff4dc'); } }
    if (t > H.look && t < H.look + 0.6 || t > H.grab && t < H.grab + 0.6) pop(g, x + 3, y - 27.4 * s, 3);
    // la table, la carte marine, le compas
    R(g, 0, T, GW, GH - T, '#5c3a24'); R(g, 0, T, GW, 4, '#a87850'); R(g, 0, T + 4, GW, 2, '#7a5034'); for (let i = 0; i < 5; i++) R(g, 0, T + 18 + i * 13, GW, 1, '#4a2e1c'); for (let j = 0; j < 44; j++) R(g, 74 - j * 0.9, T + 10 + j, 150 + j * 0.6, 1, '#ece0c0'); for (let i = 0; i < 9; i++) R(g, 80 + i * 15, T + 40 - (hash(i, 4) % 14) + Math.abs(i - 4) * 2, 9, 2, '#c8402e'); for (let i = 0; i < 4; i++) R(g, 56 + i * 44, T + 12, 1, 40, '#c4b48c');
    for (const [d, c] of [[-1, '#14213d'], [1, SLEEVE]]) { const a = x + (d > 0 ? 4 : -3) * s, e = a + d * 14, h = x + 3 + d * 20; beam(g, a, y - 14.4 * s, e, T + 12, 17, c); beam(g, e, T + 12, h, T + 22, 15, c); R(g, h - 7, T + 16, 14, 13, SK); }
    const mugAt = (a, b) => { cup(g, a, b, 5); if (!taken) steam(g, t, a, b - 22, { n: 7, rise: 34, drift: 4, r0: 1, r1: 6, c: '#e8dcd0', k: 0.7 }); };
    if (big) { if (moved) { g.save(); g.globalAlpha = 0.5; oval(g, PX + 3, T + 28, b.w / 2 + 5, 4, '#1c100a'); g.restore(); paintGoods(g, b, PX, T + 29); if (thud > 0) for (const e of [-1, 1]) for (let i = 0; i < 4; i++) R(g, PX + e * (b.w / 2 + 6 + (1 - thud) * (14 + i * 9)), T + 24 - i * 5 * (1 - thud), 6 - i, 5 - i, '#c8a888'); } shoved(g, t, b, PX, T + 29); } else if (moved) box(g, PX, T + 28); if (moved && t > H.set && t < H.us + 1.4) glints(g, t, PX, big ? T + 28 - b.h / 2 : T + 2, big ? b.w / 2 + 16 : 46, 4); if (!taken) mugAt(CX, T + 26 - Math.round(Math.sin(thud * Math.PI) * 14)); if (home) { cup(g, CX, T + 26, 5); }
    // la main, trois fois
    const k1 = t < H.put ? smooth(span(t, H.in, H.put)) : 1 - smooth(span(t, H.put + 0.1, H.out)), k2 = t < H.grab ? smooth(span(t, H.again, H.grab)) : 1 - smooth(span(t, H.grab + 0.1, H.gone)), k3 = t < H.set ? smooth(span(t, H.ret, H.set)) : 1 - smooth(span(t, H.set + 0.1, H.set + 0.7));
    const reach = (k, tx, ty, grip) => { if (k <= 0) return; const a = X + 10 + (tx - X - 10) * k, b = Y + 34 + (ty - Y - 34) * k - Math.sin(k * Math.PI) * 26; longArm(g, a, b, grip && (() => grip(a, b))); };
    if (!big) reach(k1, PX, T - 6, t < H.put ? (a, c) => box(g, a, c + 34) : null); reach(k2, CX + 6, T + 10, t > H.grab ? (a, b) => cup(g, a - 6, b + 16, 5) : null); if (t > H.gone - 0.2) reach(k3, CX + 6, T + 10, t < H.set ? (a, b) => cup(g, a - 6, b + 16, 5) : null);
    // dehors, il boit : la tasse se renverse derrière la vitre
    if (t > H.gone && t < H.ret + 0.1) { const q = smooth(span(t, H.sip, H.sip + 0.3)); g.save(); g.beginPath(); g.arc(X, Y, r, 0, Math.PI * 2); g.clip(); const bx = X + 14, by = Y + 74; R(g, bx - 34, by - 40, 78, 60, '#b89c6c'); R(g, bx - 18, by - 78, 42, 44, SKINS[4]); R(g, bx - 30, by - 92, 66, 8, '#3a281c'); R(g, bx - 20, by - 116, 46, 26, '#6a4a34'); R(g, bx - 18, by - 72, 42, 12, '#0a0a0e'); R(g, bx - 12, by - 70, 8, 3, '#6a7080'); R(g, bx + 10, by - 70, 8, 3, '#6a7080'); cup(g, bx - 2 - q * 2, by - 30 - q * 14, 5); R(g, bx - 24, by - 48 - q * 12, 14, 20, '#16161c'); g.restore(); }
  }); frame(g, 0.55);
});
