// La confiance du gang en grand écran : le partenariat (le bar, le partage, le sourire), les étoiles gagnées et perdues (gangLevel), les
// contacts qui reviennent. Le patron est celui de bigmob.js, la ville est celle du port (bigabroad.js).
import { R, clamp01, hash } from './pixel.js';
import { shine, vessel, sail, mirror, smooth, keep, sheet, GW, GH, grad, lite, wire, SKINS, span, oval, dark, frame, bigFilm, steam } from './bigfilm.js';
import { notes, captain, arm, eyes, beam, COAT, wet, cut, step } from './bigcast.js';
import { AMBER, nightShip, goon, boss, lids, shutEyes, BOSS_COAT, BOSS, streetLamp, sedan } from './bigmob.js';
import { paintBigInk, paintBigRing, paintBigOath, paintBigSun } from './bigmade.js';
import { lampOf, abroad, landOf, snowing, tea, starBadge, parlour, chief, pot, brew } from './bigabroad.js';

// ---------- Le bar du quai ----------
const NEON = '#ff6fae', fishSign = (g, t, x, y, s, k = 1) => { if (Math.floor(t * 5) % 11 === 0) k *= 0.25; const c = k > 0.5 ? NEON : '#5c3048'; for (let i = 0; i <= 24; i++) { const q = i / 24, h = Math.sin(q * Math.PI) * 9 * s; R(g, x + q * 28 * s, y - h, 2 * s, 2 * s, c); R(g, x + q * 28 * s, y + h, 2 * s, 2 * s, c); } for (let i = 0; i < 9; i++) { R(g, x - i * s, y - i * 0.9 * s, 2 * s, 2 * s, c); R(g, x - i * s, y + i * 0.9 * s, 2 * s, 2 * s, c); R(g, x - 8 * s, y - 8 * s + i * 2 * s, 2 * s, 2 * s, c); } R(g, x + 21 * s, y - 2 * s, 2 * s, 2 * s, c); if (k > 0.5) shine(g, x + 10 * s, y, 40 * s, 26 * s, NEON, 0.45); };
const DOOR = [478, 178, 52, 84]; // la porte du bar : x, y, largeur, hauteur
export function tavern(g, t, f, open) { // la façade, à droite du quai ; open : la porte, de 0 à 1
  const [dx, dy, dw, dh] = DOOR, y = dy + dh; R(g, 404, 104, 210, y - 104, '#2c2430'); for (let j = 112; j < y; j += 9) R(g, 404, j, 210, 1, '#221b26'); R(g, 404, 104, 3, y - 104, '#443a4a'); R(g, 396, 94, 220, 11, '#17121b'); R(g, 396, 94, 220, 2, '#4c4052'); R(g, 404, 250, 210, 12, '#1a151e');
  for (const x of [420, 548]) { R(g, x - 3, 141, 42, 48, '#17121b'); R(g, x, 144, 36, 42, '#ffcf70'); R(g, x + 17, 144, 2, 42, '#17121b'); R(g, x, 164, 36, 2, '#17121b'); shine(g, x + 18, 165, 44, 44, lampOf(f), 0.5); }
  R(g, dx - 4, dy - 4, dw + 8, dh + 4, '#17121b'); R(g, dx, dy, dw, dh, open > 0 ? '#ffd890' : '#4a3020'); if (open > 0) shine(g, dx + dw / 2, dy + 50, 90, 80, '#ffc060', 0.7 * open); const w = Math.round(dw * (1 - open * 0.86)); R(g, dx, dy, w, dh, '#5a3a26'); R(g, dx, dy, w, 2, '#7c5438'); if (open < 0.5) { R(g, dx + 6, dy + 8, w - 12, 30, '#4a2e1e'); R(g, dx + 6, dy + 46, w - 12, 30, '#4a2e1e'); R(g, dx + w - 9, dy + 42, 4, 4, '#e0b050'); }
  R(g, dx + dw / 2 - 1, 150, 3, 8, '#17121b'); R(g, dx + dw / 2 - 7, 158, 15, 3, '#17121b'); R(g, dx + dw / 2 - 5, 161, 11, 12, AMBER); shine(g, dx + dw / 2, 167, 34, 30, AMBER, 0.8); fishSign(g, t, 500, 120, 1.5);
}
export const mooredAbroad = (g, t, o, f, bx = 372, wl = 224) => { abroad(g, t, f, 248, 172); const v = vessel(o, 0, 350); sail(g, v, bx, wl, { img: nightShip(v, 0.62) }); if (v.bridge) shine(g, bx + v.bridge.x, wl + v.bridge.y + 16, 34, 26, '#ffc870', 0.7); mirror(g, t, wl, 248, { a: 0.35, x0: 0, x1: 404 }); };
// Un passant qui entre au bar : il remonte vers la porte (d'où sa taille et ses pieds, rendus à paint), puis se fond dans la lumière.
export const inDoor = (g, x, paint) => { const [dx, dy, dw, dh] = DOOR, k = smooth(clamp01((x - 340) / 130)), a = 1 - clamp01((x - dx - dw / 2) / 16); if (a <= 0) return; g.save(); if (a < 1) { g.beginPath(); g.rect(dx, dy, dw, dh); g.clip(); g.globalAlpha = a; } paint(306 - k * 41, 1 - k * 0.24, Math.min(x, dx + dw / 2)); g.restore(); };

// ---------- Le partenariat : bras dessus, bras dessous jusqu'au bar ; le partage ; le sourire ----------
const PA = { out: 2.75, grin: 7.4, end: 11 };
const heap = (g, x, y, k) => { let n = 0; const all = Math.round(26 * k); for (let r = 0; r < 6 && n < all; r++) for (let i = 0; i < 7 - r && n < all; i++, n++) { const a = x + (i - (6 - r) / 2) * 25 + (hash(n, 4) % 7) - 3, b = y - r * 11; notes(g, a, b, 2, 2); } };
const oneNote = (g, x, y, s, half = 0) => { R(g, x - (half ? 0 : 9) * s, y - 5 * s, (half ? 9 : 18) * s, 10 * s, '#7cb87c'); R(g, x - (half ? 0 : 9) * s, y - 5 * s, (half ? 9 : 18) * s, s, '#d8f0cc'); if (half) for (let i = 0; i < 5; i++) R(g, x - (i % 2 ? 0 : s), y - 5 * s + i * 2 * s, s, 2 * s, '#d8f0cc'); else R(g, x - 3 * s, y - 3 * s, 6 * s, 6 * s, '#e8f4dc'); R(g, x + 6 * s, y - 3 * s, 1.4 * s, 6 * s, '#4c7c4c'); };
function backRoom(g, t, f) { // l'arrière-salle : lambris, bouteilles, la lampe basse sur la table
  g.drawImage(keep('gg-back', () => sheet(GW, GH, (q) => { q.drawImage(grad(['#2a1c20', '#3c282a', '#2c1c1e'], GW, GH), 0, 0); for (let x = 0; x < GW; x += 50) { R(q, x, 0, 2, 250, '#1e1416'); R(q, x + 2, 0, 1, 250, '#4c3436'); } R(q, 0, 150, GW, 4, '#1e1416'); R(q, 0, 154, GW, 1, '#5a3e3c'); for (const y of [64, 112]) { R(q, 214, y, 172, 5, '#5a3a2a'); for (let i = 0; i < 17; i++) { const c = ['#8a4a2c', '#4c6c4c', '#b08a3c', '#6c3c4c', '#4a5c74'][(i * 3 + y) % 5], h = 20 + hash(i, y) % 12; R(q, 219 + i * 10, y - h, 7, h, c); R(q, 221 + i * 10, y - h - 6, 3, 6, c); R(q, 220 + i * 10, y - h + 3, 1, h - 6, lite(c, 0.5)); } } })), 0, 0); shine(g, 300, 60, 170, 110, lampOf(f), 0.3);
}
function tableTop(g) { g.drawImage(keep('gg-table', () => sheet(GW, 90, (q) => { q.drawImage(grad(['#7a4c2c', '#5c3820', '#3c2414'], GW, 90), 0, 0); R(q, 0, 0, GW, 3, '#a87040'); for (let i = 0; i < 40; i++) R(q, hash(i, 1) % GW, 6 + hash(i, 2) % 80, 30 + i * 2, 1, i % 2 ? '#8a5834' : '#4a2c18'); })), 0, 246); shine(g, 300, 262, 280, 60, '#ffc878', 0.45); }
const hangLamp = (g, t) => { const sw = Math.sin(t * 1.1) * 4; wire(g, 300, 0, 300 + sw, 30, '#1a1216'); for (let j = 0; j < 14; j++) R(g, 300 + sw - 12 - j * 1.8, 30 + j, 24 + j * 3.6, 1, j < 2 ? '#8a5a2c' : '#b0762c'); R(g, 300 + sw - 22, 44, 44, 4, '#fff0b8'); shine(g, 300 + sw, 60, 130, 90, '#ffd88a', 0.5); };
function split(g, t, o, f) { // d : depuis le début du plan ; il ramène tout, pousse un billet du bout du doigt, sans un sourire
  const d = t - PA.out, S = SKINS[0], hook = smooth(span(d, 0.3, 0.8)), pull = smooth(span(d, 0.9, 1.7)), px = 300 + pull * 118, give = smooth(span(d, 2.3, 3.1)), back = smooth(span(d, 3.3, 3.7)); backRoom(g, t, f); goon(g, 304, 262, 5, { k: 1 });
  captain(g, 128, 298, 6.4, { arms: [0.2, null] }); eyes(g, 128, 298, 6.4, d > 3.7 ? 0.8 : 1, d < 2.2 ? 0.8 : d > 3.7 ? -0.4 : 1); if (d > 1.2 && d < 2.2) R(g, 126, 298 - 19 * 6.4, 13, 9, '#5a1a18');
  boss(g, t, 478, 300, 6.8, { arms: [null, 0.3], side: -1, smoke: false }); lids(g, 478, 300, 6.8, -1, d < 2.2 ? 0.8 : 0.2); hangLamp(g, t); tableTop(g);
  heap(g, px, 292, 1); // le bénéfice : d'abord au milieu, puis de son côté
  if (d < 2) { const rx = hook < 1 ? 470 - hook * 246 : px - 76; beam(g, rx + 6, 270, 430, 258, 6, '#b07a40'); R(g, rx - 6, 252, 10, 40, '#d8a060'); R(g, rx - 6, 252, 3, 40, '#f0c488'); arm(g, 452, 214, 424, 258, 25, BOSS_COAT, BOSS); }
  else { const nx = 372 - give * 160; oneNote(g, nx, 286, 2.6); arm(g, 452, 214, nx + 30 + back * 130, 280 - back * 6, 24, BOSS_COAT, BOSS); if (back < 0.4) R(g, nx + 10, 276, 16, 7, BOSS); } // un seul billet
  arm(g, 152, 214, 168, 276, 23, COAT, S);
}
function grinShot(g, t) { // son visage de tout près : le sourire s'ouvre, la dent en or brille ; deux doigts au bord du feutre, il salue
  const s = smooth(span(t, 0.3, 1.1)), tip = smooth(span(t, 1.4, 1.7)) * (1 - smooth(span(t, 1.9, 2.2))), hand = smooth(span(t, 1.12, 1.4)) * (1 - smooth(span(t, 2.25, 2.6))), S = BOSS, D = '#b88a66', K = '#16161c'; R(g, 0, 0, GW, GH, '#17131e'); for (const [x, y, r, c] of [[84, 84, 46, '#ffb858'], [470, 60, 34, '#ffb858'], [548, 214, 52, '#ff6fae'], [150, 250, 30, '#ffb858'], [30, 220, 26, '#8ac0ff']]) { shine(g, x, y, r * 1.5, r * 1.5, c, 0.35); oval(g, x, y, r * 0.55, r * 0.55, dark(c, 0.42)); }
  for (let j = 0; j < 96; j++) R(g, 300 - 118 - Math.min(74, j * 1.6), 250 + j, 236 + Math.min(148, j * 3.2), 1, BOSS_COAT); for (const e of [-1, 1]) for (let j = 0; j < 62; j++) R(g, 300 + e * (62 + j * 0.5) - 20, 226 + j, 40, 1, e < 0 ? '#3c3c48' : '#4a4a58'); for (let j = 0; j < 60; j++) R(g, 300 - 44 + j * 0.6, 238 + j, 88 - j * 1.2, 1, '#f0ece0'); for (let j = 0; j < 70; j++) R(g, 300 - 9 - (j < 14 ? 5 - j * 0.35 : j * 0.08), 252 + j, 18 + (j < 14 ? 10 - j * 0.7 : j * 0.16), 1, K); R(g, 262, 214, 76, 34, D);
  for (let j = 0; j < 132; j++) { const w = j < 92 ? 128 : 128 - (j - 92) * 1.15; R(g, 300 - w / 2, 104 + j, w, 1, S); R(g, 300 - w / 2, 104 + j, 12, 1, D); } for (const e of [-1, 1]) { R(g, 300 + e * 70 - 7, 146, 14, 32, S); R(g, 300 + e * 70 - 4, 152, 8, 18, D); }
  R(g, 236, 88, 128, 40, '#8c6446'); for (let x = 236; x < 364; x += 2) R(g, x, 128 + (x % 4 ? 0 : 2), 1, 3, '#8c6446'); // l'ombre du bord du feutre
  for (let i = 0; i < 460; i++) { const x = 240 + hash(i, 41) % 120, y = 190 + hash(i, 42) % 44; if (y < 206 && x > 268 && x < 332) continue; if (Math.abs(x - 300) < 64 - Math.max(0, y - 196) * 1.1) R(g, x, y, 2, 1, i % 3 ? '#a07450' : '#86603f'); } // la barbe de trois jours
  for (const e of [-1, 1]) { const x = 300 + e * 32; { R(g, x - 16, 140, 32, 17, '#ffffff'); R(g, x - 7, 143, 13, 14, '#4a3020'); R(g, x - 4, 146, 7, 9, '#120c0a'); R(g, x - 2, 146, 3, 3, '#ffffff'); R(g, x - 18, 134, 36, 12, D); R(g, x - 18, 145, 36, 2, '#4a2e1e'); } R(g, x - 19, 126, 38, 6, '#2a1a12'); R(g, x - 14, 160, 28, 2, D); }
  R(g, 292, 150, 7, 34, lite(S, 0.25)); R(g, 299, 150, 10, 36, D); R(g, 286, 182, 28, 6, D); R(g, 288, 186, 6, 3, '#6a4630'); R(g, 306, 186, 6, 3, '#6a4630');
  const w = 26 + s * 26, my = 204, lift = (x) => (x / w) ** 2 * 11 * s; for (let x = -w; x <= w; x += 2) { const h = 2 + s * 17 * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)); R(g, 300 + x, my - lift(x), 2, h + 3, '#4a1a16'); if (s > 0.3 && h > 5) { const n = Math.floor((x + 60) / 11), gold = n === 7; R(g, 300 + x, my + 2 - lift(x), 2, h - 3, (Math.round(x + 60) % 11) < 2 ? '#c8bca0' : gold ? '#ffc830' : '#fbf6e6'); } } for (const e of [-1, 1]) for (let i = 0; i < 16 * s; i++) R(g, 300 + e * (w + 4 + Math.sin(i / 16 * 3) * 4), my - 20 * s + i * 1.6, 3, 2, D);
  if (s > 0.95) { const k = Math.max(0, Math.sin((t - 0.95) * 3.2)); shine(g, 323, 210, 40, 34, '#ffe070', 0.7 * k); for (const [a, b] of [[1, 0], [0, 1]]) R(g, 323 - a * 17 * k - 1, 209 - b * 17 * k - 1, 2 + a * 34 * k, 2 + b * 34 * k, '#ffffff'); }
  const H = '#1c1c24'; g.save(); g.translate(0, -Math.round(tip * 13)); for (let j = 0; j < 86; j++) { const x = 60 + j * 0.16 + (j < 8 ? -(8 - j) * 2.5 : 0); R(g, 300 - x, 14 + j, x * 2, 1, H); } for (let j = 0; j < 46; j++) R(g, 300 - 11 + j * 0.2, 14 + j, 22 - j * 0.4, 1, '#0c0c12'); for (const e of [-1, 1]) for (let j = 0; j < 40; j++) R(g, 300 + e * (40 - j * 0.1) - 3, 24 + j, 6, 1, '#2c2c38'); R(g, 227, 74, 146, 25, AMBER); R(g, 227, 74, 146, 3, '#f0bc58'); R(g, 227, 95, 146, 4, '#a8701e');
  for (let x = -122; x <= 122; x++) { const u = Math.abs(x) / 122; R(g, 300 + x, 99 - (u > 0.72 ? (u - 0.72) * 34 : 0), 1, 13 - u * 5, x % 3 ? '#14141b' : H); } R(g, 180, 100, 240, 1, '#3c3c4a');
  if (hand > 0) { const q = 1 - hand, hx = 396 + q * 90, hy = 104 + q * 250; beam(g, hx + 74, hy + 210, hx + 22, hy + 44, 58, '#4a4a58'); beam(g, hx + 56, hy + 214, hx + 6, hy + 50, 10, BOSS_COAT); R(g, hx - 8, hy + 10, 44, 36, S); R(g, hx - 8, hy + 40, 44, 6, D); for (let i = 0; i < 4; i++) { R(g, hx - 14 + i * 12, hy - 14 - (i < 2 ? 7 : 0), 11, 28 + (i < 2 ? 7 : 0), S); R(g, hx - 4 + i * 12, hy - 12, 1, 26, D); } R(g, hx - 22, hy + 12, 24, 11, S); R(g, hx - 22, hy + 21, 24, 2, D); R(g, hx + 10, hy + 4, 12, 7, '#ffd040'); }
  g.restore(); frame(g, 0.55);
}
export const paintBigRacket = bigFilm((g, t, o) => { // o.variant : le pays du gang
  const f = landOf(o.variant); if (t >= PA.grin) { grinShot(g, t - PA.grin); cut(g, t, PA.grin); return; }
  if (t >= PA.out) { split(g, t, o, f); cut(g, t, PA.out, PA.grin); frame(g, 0.5); return; }
  mooredAbroad(g, t, o, f); const open = smooth(span(t, 1.1, 1.5)), w = smooth(span(t, -0.3, 2.7)), cx = 190 + w * 312, k = step(t, true, 6); tavern(g, t, f, open); // on coupe quand il est dans la porte
  goon(g, 640 - smooth(span(t, 0, 1.1)) * 78, 300, 4, { k: 1, step: step(t, t < 1.1, 6), arms: [t > 1 && t < 2.8 ? 1.5 : 0.3, 0.3] });
  inDoor(g, cx, (y, q, x) => { captain(g, x, y, 4.4 * q, { step: k, arms: [0.3, 0.3] }); eyes(g, x, y, 4.4 * q, 1); }); // le bras du patron sur votre épaule
  inDoor(g, cx - 50, (y, q, x) => { const s = 4.8 * q; boss(g, t, x, y, s, { step: k, arms: [0.3, null], grin: true, smoke: false }); lids(g, x, y, s, 1); if (x < DOOR[0] - 10) { beam(g, x + 18 * q, y - 74 * q, x + 44 * q, y - 70 * q, 15 * q, BOSS_COAT); beam(g, x + 44 * q, y - 70 * q, x + 66 * q, y - 68 * q, 13 * q, BOSS_COAT); R(g, x + 64 * q, y - 75 * q, 12 * q, 12 * q, BOSS); } });
  snowing(g, t, f); cut(g, t, PA.out); frame(g, 0.5);
});

// ---------- Une étoile gagnée : le téléphone (★2), le thé du grand patron (★3), la photo de famille (★4) ; ou perdue ----------
const starAt = (g, t, v, at, x = 300, y = 46, r = 34) => starBadge(g, t, x, y, r, t < at ? v.from : v.to, { new: at, dim: v.down && t > at });
// ★2 : vous sortez votre téléphone pour prendre son numéro ; il retire sa cigarette, ferme les yeux, soupire, et vous en confie un. À l'écran : son feutre.
const PH = { ask: 1.7, sigh: 3.4, give: 4.9, close: 6.9, star: 7.8, end: 10.4 };
const handset = (g, x, y, s, t, on = true) => { R(g, x - 2.4 * s, y - 9 * s, 5 * s, 11 * s, '#2a2f38'); R(g, x - 2.4 * s, y - 9 * s, 5 * s, 0.6 * s, '#5a6270'); R(g, x + 1.2 * s, y - 13 * s, s, 4.4 * s, '#2a2f38'); R(g, x - 1.6 * s, y - 8 * s, 3.4 * s, 3 * s, on ? '#8ce078' : '#4c5a4c'); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) R(g, x + (-1.6 + i * 1.3) * s, y + (-4 + j * 1.8) * s, 0.9 * s, s, '#b8bcc4'); };
function phoneShot(g, t, f) { // l'appareil de tout près, dans votre main ; en fond d'écran, un feutre
  const x = 250, S = SKINS[2], D = dark(S, 0.8), glow = 0.5 + 0.06 * Math.sin(t * 2.2); bokeh(g, [[70, 84, 44, lampOf(f)], [548, 214, 52, lampOf(f)], [404, 286, 36, '#ff6fae'], [48, 236, 30, '#8ac0ff']]);
  for (let j = 0; j < 90; j++) R(g, x - 96 - j * 0.3, 262 + j, 200 + j * 0.6, 1, COAT); R(g, x - 98, 252, 204, 12, '#f0ece0'); R(g, x - 84, 150, 176, 104, S); R(g, x - 84, 150, 14, 104, D); shine(g, x, 100, 150, 120, '#8ce078', glow);
  R(g, x - 64, 22, 128, 274, '#2a2f38'); R(g, x - 64, 22, 128, 4, '#6a7280'); R(g, x - 64, 22, 5, 274, '#4a5260'); R(g, x + 56, 26, 8, 270, '#181c22'); R(g, x + 34, -34, 14, 58, '#20242c'); R(g, x + 34, -34, 4, 58, '#4a5260'); for (let i = 0; i < 3; i++) R(g, x - 18, 30 + i * 4, 36, 2, '#12151a');
  const I = '#24481e', M = '#6cb858'; R(g, x - 54, 46, 108, 98, '#1a2218'); R(g, x - 50, 50, 100, 90, '#8ce078'); R(g, x - 50, 50, 100, 2, '#b4f49c'); for (let i = 0; i < 4; i++) R(g, x - 46 + i * 4, 62 - i * 2, 3, 2 + i * 2, I); R(g, x + 30, 56, 14, 8, I); R(g, x + 44, 58, 2, 4, I); R(g, x + 32, 58, 7, 4, '#8ce078');
  for (let j = 0; j < 40; j++) { const w = 23 + j * 0.2 - (j < 5 ? (5 - j) * 1.8 : 0); R(g, x - w, 78 + j, w * 2, 1, I); } for (let j = 0; j < 9; j++) R(g, x - 7 + j * 0.7, 77 + j, 14 - j * 1.4, 1, '#8ce078'); R(g, x - 30, 106, 60, 10, M); for (let i = -45; i <= 45; i++) { const u = Math.abs(i) / 45; R(g, x + i, 117 - (u > 0.7 ? (u - 0.7) * 16 : 0), 1, 8 - u * 3, I); } // le feutre et son ruban
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const c = j === 0 && i === 0 ? '#5cc85c' : j === 0 && i === 2 ? '#d85040' : '#c4c8d0'; R(g, x - 44 + i * 32, 156 + j * 25, 24, 16, c); R(g, x - 44 + i * 32, 156 + j * 25, 24, 3, lite(c, 0.4)); R(g, x - 44 + i * 32, 170 + j * 25, 24, 2, dark(c, 0.6)); }
  for (let i = 0; i < 4; i++) { R(g, x + 52, 158 + i * 24, 44, 20, S); R(g, x + 52, 158 + i * 24, 6, 20, D); R(g, x + 52, 176 + i * 24, 44, 2, D); } R(g, x - 92, 168, 40, 30, S); R(g, x - 58, 174, 8, 18, '#f4d8bc');
}
// Le même, hors du film, quand le gang vous appelle (ui/elsewhere.js) : la main et l'appareil, sans le quai. shake : il vibre.
export const PHONE_CUT = { x: 132, y: 0, w: 236, h: 300 };
export function ringingPhone(g, t, flag, shake) {
  const { x, y } = PHONE_CUT; g.save(); g.translate(-x + (shake ? (Math.floor(t * 30) % 2 ? 2 : -2) : 0), -y); phoneShot(g, t, landOf(flag)); g.restore();
}
// Votre téléphone à vous : une ardoise claire, l'écran bleu. Dessous, de tout près : une fiche de contact sans nom, sans numéro.
const slab = (g, x, y, s) => { R(g, x - 2.6 * s, y - 9.4 * s, 5.4 * s, 10.4 * s, '#dfe5ec'); R(g, x - 2 * s, y - 8.6 * s, 4.2 * s, 8 * s, '#3a86c8'); R(g, x - 0.8 * s, y - 7.8 * s, 1.8 * s, 1.8 * s, '#ffffff'); R(g, x - 1.4 * s, y - 5.8 * s, 3 * s, 1.4 * s, '#ffffff'); R(g, x - 1.4 * s, y - 3.4 * s, 3 * s, 0.8 * s, '#a8d0f0'); };
const bokeh = (g, L) => { R(g, 0, 0, GW, GH, '#15121c'); for (const [a, b, r, c] of L) { shine(g, a, b, r * 1.5, r * 1.5, c, 0.35); oval(g, a, b, r * 0.5, r * 0.5, dark(c, 0.4)); } };
function askShot(g, t, f) { // l'écran de votre téléphone : une fiche vide, le curseur qui attend le numéro
  const d = t - PH.ask, x = 300, S = SKINS[2], D = dark(S, 0.8), I = '#1c3c5c'; bokeh(g, [[96, 80, 44, lampOf(f)], [510, 70, 48, lampOf(f)], [548, 236, 34, '#ff6fae'], [52, 238, 28, '#8ac0ff']]);
  for (let j = 0; j < 80; j++) R(g, x - 104 - j * 0.4, 274 + j, 216 + j * 0.8, 1, COAT); R(g, x - 106, 264, 220, 12, '#f0ece0'); R(g, x - 92, 166, 192, 100, S); R(g, x - 92, 166, 14, 100, D); shine(g, x, 130, 160, 140, '#8ac8ff', 0.45);
  R(g, x - 76, 16, 152, 284, '#dfe5ec'); R(g, x - 76, 16, 152, 4, '#ffffff'); R(g, x + 70, 16, 6, 284, '#9aa6b4'); R(g, x - 66, 34, 132, 248, '#eef6fc'); R(g, x - 66, 34, 132, 30, '#3a86c8');
  oval(g, x, 106, 32, 32, '#b8cce0'); oval(g, x, 98, 11, 12, '#ffffff'); for (let j = 0; j < 18; j++) R(g, x - 10 - j * 0.6, 114 + j, 20 + j * 1.2, 1, '#ffffff'); R(g, x + 20, 120, 20, 20, '#4cb06c'); R(g, x + 28, 123, 4, 14, '#ffffff'); R(g, x + 23, 128, 14, 4, '#ffffff');
  R(g, x - 54, 154, 108, 32, '#ffffff'); R(g, x - 54, 184, 108, 2, '#3a86c8'); for (let i = 0; i < 8; i++) R(g, x - 47 + i * 12 + (i > 3 ? 5 : 0), 176, 8, 3, '#8ca4bc'); if (d % 0.7 < 0.4) R(g, x - 48, 160, 3, 18, I);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { R(g, x - 54 + i * 38, 200 + j * 26, 32, 20, '#c8d8e6'); R(g, x - 54 + i * 38, 200 + j * 26, 32, 3, '#ffffff'); }
  const tap = Math.max(0, Math.sin(d * 7)) * 8; beam(g, x + 118, 250, x + 62, 226 + tap, 28, S); beam(g, x + 62, 226 + tap, x + 34, 214 + tap, 24, S); R(g, x + 24, 206 + tap, 12, 14, lite(S, 0.4)); for (let i = 0; i < 4; i++) { R(g, x - 98, 150 + i * 26, 30, 22, S); R(g, x - 98, 170 + i * 26, 30, 2, D); }
}
// le soupir : les yeux en deux traits qui tombent vers les tempes, les sourcils détendus, la bouche en cloche, plus large en bas (aucun souffle)
function sighing(g, x, y, s, open) {
  const X = Math.round(x + 0.6 * s), M = Math.round(y - 19 * s), LIP = '#4a1e18'; shutEyes(g, x, y, s);
  if (!open) return;
  R(g, X - 9, M - 1, 18, 6, '#b88a66'); R(g, X - 3, M - 2, 6, 1, LIP); R(g, X - 4, M - 1, 8, 1, LIP); R(g, X - 5, M, 10, 1, LIP); R(g, X - 6, M + 1, 12, 3, LIP); R(g, X - 3, M - 1, 6, 1, '#b8645c'); R(g, X - 4, M, 8, 1, '#c8746a'); R(g, X - 5, M + 1, 10, 2, '#c8746a');
}
function trusted(g, t, o, f, v) {
  const cuts = () => cut(g, t, PH.ask, PH.sigh, PH.close);
  if (t >= PH.ask && t < PH.sigh) { askShot(g, t, f); cuts(); return void frame(g, 0.55); }
  if (t >= PH.close) { phoneShot(g, t, f); starAt(g, t, v, PH.star, 450, 112, 52); cuts(); return void frame(g, 0.5); }
  const s = 5, K = s + 0.4, C = 228, B = 382, S = SKINS[2]; mooredAbroad(g, t, o, f, 560); goon(g, 520, 312, s, { k: 3 });
  if (t < PH.ask) { // il sort son téléphone, tout sourire : votre numéro ?
    const q = smooth(span(t, 0.45, 0.85)); captain(g, C, 312, s, { arms: [0.3, null] }); eyes(g, C, 312, s, 1, 0); boss(g, t, B, 314, K, { arms: [0.3, 0.3], side: -1 }); lids(g, B, 314, K, -1, q > 0.5 ? 0.8 : 0); arm(g, C + 18, 238, C + 22 + q * 30, 262 - q * 34, 16, COAT, S); if (q > 0.3) slab(g, C + 56, 228, 3.2);
  } else { // la cigarette à la main, un soupir, les yeux fermés ; déjà l'autre main fouille ses poches
    const q = t - PH.sigh, d = t - PH.give, low = smooth(span(d, 0.1, 0.6)), give = smooth(span(d, 0.25, 0.7)), take = smooth(span(d, 0.9, 1.3)), up = smooth(span(q, 0, 0.22)), dn = smooth(span(q, 0.32, 0.7)), sigh = smooth(span(q, 0.35, 0.8)) * (1 - smooth(span(q, 1.4, 1.65))), shut = q > 0.32 && q < 1.5, blow = q > 0.45 && q < 1.42, dig = smooth(span(q, 1, 1.2));
    captain(g, C, 312, s, { arms: [take > 0 ? null : 0.3, low >= 1 && take <= 0 ? 0.3 : low >= 1 ? 0.3 : null] }); eyes(g, C, 312, s, 1, d > 0 ? 0.6 : 0); if (low < 1) { arm(g, C + 18, 238, C + 52 - low * 26, 228 + low * 36, 16, COAT, S); slab(g, C + 56 - low * 26, 228 + low * 36, 3.2); }
    nodding(g, 314 - 8 * K, sigh * 4, (h) => nodding(h, 314 - 16.6 * K, sigh * 4, (m) => { boss(m, t, B, 314, K, { arms: [null, null], side: -1, smoke: up < 1 }); lids(m, B, 314, K, -1, 0.4); if (shut) sighing(m, B, 314, K, blow); }));
    const cx = B + 46 - up * 22 + dn * 22, cy = 268 - up * 52 + dn * 44 + sigh * 3; if (up >= 1) { R(g, cx + 5, cy - 3, 14, 4, '#f4f0e4'); R(g, cx + 19, cy - 3, 4, 4, '#ff8a3a'); steam(g, t, cx + 21, cy - 5, { n: 5, rise: 22, drift: 5, r0: 1, r1: 5, c: '#8c94a4' }); } arm(g, B + 20, 240 + sigh * 4, cx, cy, 16, BOSS_COAT, BOSS);
    if (give <= 0) { const rum = q > 1.1 ? Math.sin(q * 22) * 4 : 0; arm(g, B - 18, 240 + sigh * 4, B - 34 + dig * 30 + rum, 272 - dig * 14 + Math.abs(rum), 17, BOSS_COAT, BOSS); if (dig > 0.8) R(g, B - 14, 250, 20, 18, dark(BOSS_COAT, 0.8)); } else { const hx = B - 14 - give * 58, hy = 258 - give * 24; if (take < 1) handset(g, hx - 4 - take * 20, hy - 4, 3.2, t); arm(g, B - 18, 240, hx + take * 40, hy, 17, BOSS_COAT, BOSS); }
    if (take > 0) { const hx = C + 40 + 30 * (1 - Math.abs(take * 2 - 1)); arm(g, C - 8, 242, hx, 236, 16, COAT, S); if (take >= 1) handset(g, C + 44, 232, 3.2, t); }
  }
  snowing(g, t, f); starAt(g, t, v, PH.star); cuts(); frame(g, 0.5);
}
// ★3 : le grand patron du pays vous sert lui-même. Vous goûtez : en deux secondes la lumière tombe, deux hommes à pelle s'approchent.
// Vous hochez la tête ; il hoche la sienne : l'affaire est faite. Alors les pelles se lèvent, de joie.
const TE = { pour: 1.7, up: 3.5, sip: 4.2, dark: 6.2, nod: 6.9, look: 8.2, yes: 8.9, ok: 10.2, star: 11, end: 13.6 };
// Hocher la tête : la tête (au-dessus de ny) redescend de dip sur le corps, qui ne bouge pas.
const nodding = (g, ny, dip, paint) => { dip = Math.round(dip * 2) / 2; if (dip < 0.5) return void paint(g); g.save(); g.beginPath(); g.rect(-GW, ny, GW * 3, GH * 2); g.clip(); paint(g); g.restore(); g.save(); g.beginPath(); g.rect(-GW, -GH, GW * 3, ny + GH + dip + 1); g.clip(); g.translate(0, dip); paint(g, 1); g.restore(); };
const nodAt = (t, a) => 5 * smooth(span(t, a, a + 0.55)) * (1 - smooth(span(t, a + 0.65, a + 1.2))); // à peine, et lentement
const shovel = (g, x, y, s, a = 0) => { const X = x + Math.sin(a) * 26 * s, Y = y - Math.cos(a) * 26 * s; beam(g, x, y, X, Y, 1.4 * s, '#8a5c34'); beam(g, X, Y, X + Math.sin(a) * 6.4 * s, Y - Math.cos(a) * 6.4 * s, 4.6 * s, '#9aa4b0'); beam(g, X - Math.cos(a) * 1.2 * s, Y - Math.sin(a) * 1.2 * s, X - Math.cos(a) * 1.2 * s + Math.sin(a) * 6 * s, Y - Math.sin(a) * 1.2 * s - Math.cos(a) * 6 * s, 1.2 * s, '#dce4ec'); };
function honoured(g, t, o, f, v) {
  const back = smooth(span(t, TE.ok, TE.ok + 0.6)), dim = smooth(span(t, TE.sip, TE.dark)) * (1 - smooth(span(t, TE.ok - 0.1, TE.ok + 0.25))), Z = 1 + smooth(span(t, TE.sip, TE.dark + 0.3)) * (1 - back) * 0.95, near = smooth(span(t, TE.sip + 0.7, TE.dark)), joy = t > TE.ok;
  const turn = smooth(span(t, TE.look - 0.05, TE.look + 0.45)), fx = turn * 190; // la caméra passe de vous à lui
  g.save(); g.translate(166 + (Z - 1) * (34 + turn * 100) - fx * (Z - 1), 205 - (Z - 1) * 26); g.scale(Z, Z); g.translate(-166, -205);
  parlour(g, t, f); const hold = t > TE.up && t < TE.ok, s = 4.6, bob = (i) => (joy ? Math.max(0, Math.sin((t - TE.ok) * 8 + i)) * 12 : 0), w = smooth(span(t, 0, 1.2)), cx = 40 + w * 126;
  [[510, 0], [556, 4]].forEach(([x, k], i) => goon(g, x - (hold ? 14 : 0), 292 - bob(i + 2), s, { k, arms: joy ? [2.7, 2.7] : [0.3, 0.3] }));
  // les pelles : menaçantes, puis brandies
  [[264, 1, -1], [312, 3, 1]].forEach(([x, k, d], i) => { const X = x + near * (d < 0 ? -170 : -52 * (1 - 0.35 * back)), Y = 292 - bob(i); if (near > 0.02) { if (joy) shovel(g, X + d * 25, Y - 92, 2.9, d * 0.3 + Math.sin(t * 9 + i * 2) * 0.22); else shovel(g, X + d * 22, Y - 34 + (1 - near) * 46, 3.1, d * 0.16); } const a = joy ? 2.6 : 0.3, h = joy ? 2.75 : 0.55; goon(g, X, Y, s, { k, step: step(t, near > 0 && near < 1, 5), arms: d < 0 ? [h, a] : [a, h] }); });
  boss(g, t, 456 + (hold ? -10 : 0), 292 - bob(5), s + 0.3, { arms: joy ? [0.3, 2.7] : [0.3, 0.3], grin: joy, smoke: !hold }); lids(g, 456 + (hold ? -10 : 0), 292 - bob(5), s + 0.3, -1, 0.4);
  const y = 316, C = 5.2; R(g, 336, 226, 84, 100, { IR: '#2c4a7a', VE: '#c0903a', RU: '#6a1f2a', KP: '#8a3a3a' }[f]); R(g, 336, 226, 84, 5, '#d9b45a'); const pour = t > TE.pour && t < TE.up - 0.3, lift = pour ? smooth(span(t, TE.pour, TE.pour + 1)) * (1 - smooth(span(t, 3, 3.2))) : 0; const his = nodAt(t, TE.yes), yours = nodAt(t, TE.nod); nodding(g, y - 16.6 * C, his, (h) => chief(h, t, 378, y, C, f, { arms: [null, 0.3], side: -1, smile: joy, look: -1, shut: his > 1.5 })); // il verse de plus en plus haut
  if (w >= 1) { R(g, cx - 40, 240, 78, 90, dark({ IR: '#2c4a7a', VE: '#c0903a', RU: '#6a1f2a', KP: '#3a5a8a' }[f], 0.85)); R(g, cx - 40, 240, 78, 4, '#d9b45a'); } const raise = smooth(span(t, TE.up, TE.sip)), dn = smooth(span(t, 6.2, 6.7)), hy = 270 - raise * 50 + dn * 46, look = t < TE.up ? 1 : t > 6.3 ? 1 : near > 0.6 && t < 6.1 ? (Math.floor(t * 3) % 2 ? -1 : 1) : 0; nodding(g, 318 - 16.6 * C, yours, (h) => { captain(h, cx, 318, C, { arms: [0.3, null], step: step(t, w < 1, 7) }); eyes(h, cx, 318, C, look, t > TE.up && t < 5 ? 1 : yours > 2 ? 0.7 : 0.2); });
  g.drawImage(keep(`gg-low${f}`, () => sheet(210, 60, (q) => { const c = { IR: '#5a3a22', VE: '#6a3a1e', RU: '#4a2e1c', KP: '#5a3a22' }[f]; R(q, 0, 0, 210, 9, lite(c, 0.25)); R(q, 0, 9, 210, 7, dark(c, 0.8)); for (const x of [12, 184]) R(q, x, 16, 14, 44, dark(c, 0.7)); R(q, 0, 0, 210, 2, '#d8a870'); })), 172, 282); if (f === 'RU') { oval(g, 330, 262, 14, 17, '#d8a840', '#a8762a'); R(g, 324, 276, 13, 7, '#a8762a'); R(g, 326, 240, 9, 6, '#a8762a'); R(g, 312, 264, 6, 4, '#a8762a'); }
  const px = 246, tipX = px - 2; if (lift > 0) { const py = 262 - lift * 112; pot(g, px + 34, py, 2.7, f, 0.62); const top = py - 14; for (let j = 0; j < 270 - top - 8; j++) R(g, tipX + Math.sin(j * 0.12 + t * 16) * 0.8, top + 6 + j, 3, 1, brew(f)); arm(g, 358, 244, px + 56, py - 12, 17, dark({ IR: '#e6dcc3', VE: '#f0ece0', RU: '#26262c', KP: '#6a6e66' }[f], 0.92), SKINS[{ IR: 4, VE: 1, RU: 2, KP: 5 }[f]]); } else pot(g, 300, 282, 2.4, f);
  tea(g, raise > 0 ? cx + 40 - raise * 26 + dn * 26 : 244, raise > 0 ? hy + 12 : 282, 2.8, f); if (raise > 0 || t > 3.3) arm(g, cx + 19, 246, raise > 0 ? cx + 46 - raise * 22 + dn * 22 : 232, hy + (raise > 0 ? 4 : 6), 16, COAT, SKINS[2]); else arm(g, cx + 19, 246, cx + 32, 282, 16, COAT, SKINS[2]); tea(g, 338, 282, 2.8, f);
  if (joy) shine(g, 300, 150, 320, 160, '#ffe0a0', 0.25);
  if (dim > 0) { g.save(); g.globalAlpha = 0.9 * dim; g.drawImage(keep('gg-hush', () => sheet(GW * 2, GH, (q) => { const r = q.createRadialGradient(472, 214, 56, 472, 214, 190); r.addColorStop(0, 'rgba(4,4,12,0)'); r.addColorStop(1, 'rgba(4,4,12,1)'); q.fillStyle = r; q.fillRect(0, 0, GW * 2, GH); })), Math.round(fx * 1.08) - 300, 0); g.restore(); }
  g.restore();
  starAt(g, t, v, TE.star); frame(g, 0.45);
}
// Une étoile perdue : il vous tourne le dos, la berline part droit sur vous ; vous l'esquivez d'un bond, pas la flaque.
const LO = { turn: 1.1, car: 2.6, go: 3.6, dodge: 3.95, splash: 4.45, star: 5.6, end: 9 };
function shunned(g, t, o, f, v) {
  mooredAbroad(g, t, o, f, 420); const off = smooth(span(t, 6.6, 7)), cx = 190, wetNow = t > LO.splash, go = Math.max(0, t - LO.go), X = 430 - go * go * 330, walk = t > LO.turn && t < LO.car, w = smooth(span(t, LO.turn + 0.3, LO.car)); streetLamp(g, 96, 262, 176, 1 - off * (Math.floor(t * 20) % 3 ? 1 : 0.6));
  oval(g, cx + 18, 322, 66, 7, LANDPUDDLE[f], '#8c9cb8'); if (t < LO.car) { if (t < LO.turn + 0.3) { goon(g, 420, 306, 4.8, { k: 1 }); boss(g, t, 300, 308, 5.2, { side: -1 }); lids(g, 300, 308, 5.2, -1); } else { goon(g, 420 + w * 20, 306, 4.8, { k: 1, back: true, step: step(t, walk, 6) }); boss(g, t, 300 + w * 150, 308 - w * 6, 5.2, { back: true, step: step(t, walk, 6) }); } } const hero = (n) => { if (n !== (t > LO.dodge && t < LO.dodge + 1.15 ? 0 : 1)) return; const a = smooth(span(t, LO.dodge, LO.dodge + 0.3)), b = smooth(span(t, 5.1, 5.7)), back = a * (1 - b), hop = a > 0 && a < 1 ? Math.sin(a * Math.PI) * 26 : 0, x = cx - back * 34, y = 304 - back * 30, z = 5 - back * 0.45, scared = t > LO.go + 0.1 && t < 5.1; captain(g, x, y - hop, z, { arms: t > LO.dodge && t < 5.1 ? [2.4, 2.4] : [0.25, 0.25], step: step(t, b > 0 && b < 1, 7), sing: scared && t < 5 ? 1 : 0 }); eyes(g, x, y - hop, z, t < LO.splash + 0.4 ? 1 : 0, t > LO.star ? 1 : 0); if (t > LO.splash && t < 8.4) wet(g, t, x, y, 4.4, 14); }; hero(0); // il est derrière la voiture quand elle passe
  if (t > 1.5) sedan(g, t < LO.car ? 640 - smooth(span(t, 1.5, LO.car)) * 190 : t < LO.go ? 450 - (t - LO.car) * 20 : X, 312, 4.6, { d: -1 });
  hero(1); const q = t - LO.splash; if (q > -0.15 && q < 0.8) for (let i = 0; i < 70; i++) { const a = -Math.PI * (0.12 + (hash(i, 3) % 100) / 130), p = q + 0.15, r = (60 + hash(i, 4) % 210) * p; R(g, cx + 20 + Math.cos(a) * r, 318 + Math.sin(a) * r + p * p * 260, 4, 6, i % 3 ? '#b8ccec' : '#ffffff'); } if (wetNow && t < 8.2) wet(g, t, cx, 304, 4.4, 14);
  snowing(g, t, f); if (off > 0.4) { g.save(); g.globalAlpha = 0.4; R(g, 0, 0, GW, GH, '#04060e'); g.restore(); } const fall = Math.max(0, t - LO.star - 0.5), y = Math.min(46 + fall * 0, 46); starAt(g, t, v, LO.star, 300 + (t > LO.star && t < LO.star + 0.4 ? Math.sin(t * 60) * 4 : 0), y); if (t > LO.star) { wireCrack(g, 300, y, 34); if (fall < 1.4) for (let i = 0; i < 9; i++) R(g, 300 - 20 + i * 5 + (i - 4) * fall * 14, y + 14 + fall * fall * 190 + (i % 3) * 5, 4, 4, i % 2 ? '#9aa0a6' : '#6c7278'); } frame(g, 0.55);
}
const LANDPUDDLE = { IR: '#4c4668', VE: '#5c4668', RU: '#7c90b4', KP: '#5c6468' };
const wireCrack = (g, x, y, r) => { const P = [[2, -30], [-2, -16], [6, -6], [-5, 5], [4, 14], [-1, 26]]; for (let i = 1; i < P.length; i++) beam(g, x + P[i - 1][0] * r / 34, y + P[i - 1][1] * r / 34, x + P[i][0] * r / 34, y + P[i][1] * r / 34, 2, '#1a1424'); };
// La variante : « IR-3 » (gagnée, la nouvelle), « RU-down-3 » (perdue, l'ancienne). La quatrième étoile : le rite du pays (bigmade.js).
const RITES = { KP: paintBigInk, RU: paintBigRing, IR: paintBigOath, VE: paintBigSun };
export const paintBigTrust = (g, t, o) => { const [land, star] = String(o.variant || '').split('-'); if (star === '4') (RITES[land] || paintBigOath)(g, t, { ...o, variant: land }); else trust(g, t, o); };
const trust = bigFilm((g, t, o) => {
  const [a, b, c] = String(o.variant || '').split('-'), down = b === 'down', n = Math.max(1, Math.min(4, parseInt(down ? c : b, 10) || 2)), v = { down, from: down ? n : n - 1, to: down ? n - 1 : n }, f = landOf(a);
  (down ? shunned : v.to === 3 ? honoured : trusted)(g, t, o, f, v);
});
