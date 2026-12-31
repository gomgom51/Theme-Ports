// Un navire gagne son capitaine (scène « helm », choix du propriétaire, 2026-12-29 : « a small peak moment », puis « Both, taking
// turns ») : la casquette (la nuit s'allume) pour le premier, la barre (la passation, au couchant) pour le suivant, et ainsi de
// suite (ui/orders.js, captainArrives). Le vieux briscard reçoit la casquette du capitaine : les deux hommes se ressemblent exprès.
import { R, hash, puff, clamp01 } from './pixel.js';
import { keep, sheet, dark, lite, oval, mine, smooth, span, grad, GW, GH, human, bigFilm, vessel, sail, mirror, steam, shine, confetti, SKINS, calm, burst, orb, foam, starry, path, frame, flock, bank, GOLDCLOUD, wire, onHull, skipper } from './bigfilm.js';
import { arm, step, harbour, quay, eyes, glints, cut, fade, beam, HANDS, MATES, perched, WATER } from './bigcast.js';
import { cup, bollard } from './bigitems.js';
import { captain, COAT, looseCap } from './bigcaptain.js';

const OLD = HANDS[3], SKIN = SKINS[2];
// La casquette de capitaine, neuve : (x, y) le milieu de son bord, s l'unité des personnages (la même que sur leur tête).
const wheel = (g, x, y, r, a) => { for (let i = 0; i < 8; i++) { const b = a + i * Math.PI / 4; beam(g, x, y, x + Math.cos(b) * (r + 16), y + Math.sin(b) * (r + 16), 6, '#8a5a30'); } for (let i = 0; i < 110; i++) { const b = i / 110 * 6.283; R(g, x + Math.cos(b) * r - 4, y + Math.sin(b) * r - 4, 8, 8, i % 14 < 7 ? '#a8703c' : '#c08a50'); } oval(g, x, y, 10, 10, '#f2cf4a', '#b8862a'); };
const grip = (x, y, r, a) => [x + Math.cos(a) * r, y + Math.sin(a) * r];

// ---------- La barre ----------
// Les instants (s) : il s'écarte (step, side), le vieux briscard prend la barre (at), la casquette (cap), le quai (wide).
const A = { step: 1.1, side: 1.9, at: 2.7, cap: 3.6, wide: 6.2 };
function bridge(g, t, o) { // la passerelle : la baie vitrée, l'étrave, le soleil bas
  const C = mine(o), sway = Math.sin(t * 0.9) * 12, sx = 250 + sway * 0.4;
  g.drawImage(grad(['#28306a', '#6c4c86', '#d0787c', '#f8b878'], GW, 178), 0, 0); g.drawImage(bank(561, 430, 70, GOLDCLOUD, { below: true }), Math.round(-60 - t * 3), 40); g.drawImage(bank(563, 340, 52, GOLDCLOUD, { below: true }), Math.round(350 - t * 2), 66);
  orb(g, sx, 160, 26, '#fff0b8', '#ffc070'); shine(g, sx, 160, 260, 130, '#ff9a50', 0.7); calm(g, t, 174, GH, WATER.dusk[0], WATER.dusk[1], 130); path(g, t, sx, 176, 260, 12, 60, ['#fff0c0', '#ffc07a'], 0.6, 5); flock(g, t, 3, 90, 60, 9, -1, '#4c3458');
  const bx = 300 + sway, by = 222; for (let j = 0; j < 50; j++) { const w = 8 + j * 5.6; R(g, bx - w, by + j, w * 2, 1, j < 4 ? C : j < 6 ? dark(C, 0.7) : '#8a5a5c'); if (j > 6 && j % 9 === 0) R(g, bx - w, by + j, w * 2, 1, '#6c444c'); } R(g, bx - 2, by - 44, 4, 46, '#e8d8d0'); R(g, bx - 13, by - 30, 26, 3, '#e8d8d0'); R(g, bx - 2, by - 48, 4, 4, '#fff4d0');
  const W = '#4a3438'; R(g, 0, 0, GW, 26, W); R(g, 0, 25, GW, 3, '#94685c'); for (const x of [-6, 142, 446, 594]) { R(g, x, 0, 12, 274, W); R(g, x, 0, 3, 274, '#94685c'); }
  R(g, 0, 262, GW, 80, '#5c3c40'); R(g, 0, 262, GW, 4, '#c08870'); for (let i = 0; i < 7; i++) { R(g, 484 + (i % 4) * 26, 274 + Math.floor(i / 4) * 16, 18, 11, '#2a1c24'); R(g, 488 + (i % 4) * 26, 277 + Math.floor(i / 4) * 16, 5, 5, ['#6cf08c', '#ffb050', '#6cc8f0'][(i + Math.floor(t * 1.5)) % 3]); }
  R(g, 60, 282, 26, 60, '#c8922a'); R(g, 60, 282, 5, 60, '#f2cf4a'); oval(g, 73, 268, 21, 21, '#f2cf4a', '#a8742a'); oval(g, 73, 268, 15, 15, '#fbf6e4'); beam(g, 73, 268, 73 + Math.cos(-2.2 + smooth(span(t, 4.4, 4.9)) * 1.9) * 13, 268 + Math.sin(-2.2 + smooth(span(t, 4.4, 4.9)) * 1.9) * 13, 3, '#a02c24'); // le chadburn : en avant !
}
function handover(g, t, o) {
  bridge(g, t, o);
  const s = 8, y = 338, wx = 330, wy = 292, r = 44, away = smooth(span(t, A.step, A.side)), come = smooth(span(t, A.side, A.at)), on = t >= A.cap, up = smooth(span(t, A.at + 0.1, A.cap)), proud = smooth(span(t, A.cap, A.cap + 0.35)), held = t > A.at;
  const cx = wx - away * 150, hx = 486 - come * 156, turn = t < A.step ? Math.sin(t * 1.3) * 0.35 : on ? smooth(span(t, 4.3, 5)) * 1.6 + Math.sin(t * 1.1) * 0.12 : 0.35 + Math.sin(t * 2.2) * 0.1 * (1 - come);
  // le vieux briscard : le café, la surprise, la barre
  const S2 = SKIN, bob = on ? -Math.sin(clamp01((t - A.cap) / 0.4) * Math.PI) * 6 : 0, hy = y + bob, walk = t > A.side && t < A.at;
  if (on) { shine(g, hx + 4, hy - 160, 190, 170, '#ffe0a0', 0.9 * (1 - span(t, A.cap, A.cap + 1.4)) + 0.3 * proud); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t * 0.4, q = 1 - span(t, A.cap, A.cap + 1.6); if (q > 0) { g.globalAlpha = q * 0.8; beam(g, hx + 4 + Math.cos(a) * 74, hy - 172 + Math.sin(a) * 74, hx + 4 + Math.cos(a) * (96 + 40 * (1 - q)), hy - 172 + Math.sin(a) * (96 + 40 * (1 - q)), 5, '#fff0b0'); g.globalAlpha = 1; } } }
  human(g, hx, hy, { s, ...OLD, hat: on ? 'officer' : 'beanie', arms: [null, null], step: step(t, walk, 7), sing: 0 });
  const look = t < A.step ? -0.8 : t < A.at ? -0.9 : on ? (t < 4.6 ? -0.8 : 0) : -0.7; eyes(g, hx, hy, s, look, on ? -0.2 : up * -0.9);
  if (t > A.step + 0.3 && t < A.at) for (const e of [-1.7, 0.8]) R(g, hx + e * s, hy - 23.2 * s, 2 * s, 4, '#c8c4bc'); // les sourcils levés
  if (on) { R(g, hx - 10, hy - 19 * s + 2, 28, 6, '#ffffff'); R(g, hx - 13, hy - 19 * s - 1, 4, 4, '#a89c90'); R(g, hx + 18, hy - 19 * s - 1, 4, 4, '#a89c90'); const u = (t * 0.6) % 1; if (t > 4.2 && t < 5.6) R(g, hx + 13, hy - 20.4 * s + u * 26, 4, 6, '#8cd8f0'); } // il sourit, une larme
  if (!held) { const cxh = hx + 40, cyh = hy - 92 - (t > A.step + 0.2 ? 4 : 0); arm(g, hx - 28, hy - 122, hx - 34 + (t > A.step + 0.35 ? 30 : 0), hy - (t > A.step + 0.35 ? 96 : 66), 22, dark(OLD.coat, 0.8), S2); arm(g, hx + 34, hy - 122, cxh, cyh, 22, OLD.coat, S2); cup(g, cxh + 2, cyh + 2, 5); steam(g, t, cxh, cyh - 24, { n: 6, rise: 24, drift: 5, r0: 1, r1: 5 }); }
  // le capitaine : il barre, s'écarte, sort la casquette de derrière son dos
  const cy = y - (t > A.step && t < A.side ? Math.abs(Math.sin(t * 9)) * 3 : 0); captain(g, cx, cy, s, { arms: [null, null], step: step(t, t > A.step && t < A.side, 7) }); eyes(g, cx, cy, s, t < A.step ? (t > 0.6 ? 0.9 : 0) : 0.9, t < A.step || t > A.at ? 0 : 0.2);
  R(g, cx - 9, cy - 19 * s + 2, 26, 5, '#ffffff'); if (t < A.step) { wheel(g, wx, wy, r, turn); const [a, b] = grip(wx, wy, r, Math.PI + 0.5 + turn), [c, d] = grip(wx, wy, r, -0.5 + turn); arm(g, cx - 28, cy - 122, a, b, 24, dark(COAT, 0.8), SKIN); arm(g, cx + 34, cy - 122, c, d, 24, lite(COAT, 0.12), SKIN); return; }
  // la barre, devant lui : libre un instant, puis dans ses deux mains
  wheel(g, wx, wy, r, turn);
  if (held) { const k = on ? 1 : smooth(span(t, A.at, A.at + 0.5)), [a, b] = grip(wx, wy, r, Math.PI + 0.5 + Math.sin(t * 1.1) * 0.12), [c, d] = grip(wx, wy, r, -0.5 + Math.sin(t * 1.1) * 0.12); arm(g, hx - 28, hy - 122, hx - 40 + (a - hx + 40) * k, hy - 60 + (b - hy + 60) * k, 24, dark(OLD.coat, 0.8), S2); arm(g, hx + 34, hy - 122, hx + 46 + (c - hx - 46) * k, hy - 60 + (d - hy + 60) * k, 24, OLD.coat, S2); }
  const invite = smooth(span(t, A.side - 0.2, A.side + 0.1)) * (1 - smooth(span(t, A.at - 0.2, A.at))), sal = smooth(span(t, 4.5, 4.8)), hxC = hx + 0.5 * s, topY = hy - 22 * s;
  arm(g, cx - 28, cy - 122, cx - 42, cy - 62, 24, dark(COAT, 0.8), SKIN);
  if (up > 0 && !on) { const X = cx + 40 + (hxC - cx - 40 - 28) * up, Y = cy - 70 + (topY - 34 - cy + 70) * Math.min(1, up * 1.35) + smooth(span(up, 0.75, 1)) * 30; arm(g, cx + 32, cy - 122, X, Y + 4, 24, lite(COAT, 0.12), SKIN); looseCap(g, X + 26 + 0.5 * s, Y, s); shine(g, X + 28, Y - 16, 60, 44, '#ffe8a0', 0.6); }
  else { const X = sal > 0 ? cx + 34 - sal * 14 : cx + 48 + invite * 26, Y = sal > 0 ? cy - 66 - sal * 116 : cy - 62 - invite * 22; if (sal > 0) { beam(g, cx + 32, cy - 120, cx + 32 + sal * 34, cy - 118 - sal * 6, 24, lite(COAT, 0.12)); beam(g, cx + 32 + sal * 34, cy - 118 - sal * 6, X, Y, 20, lite(COAT, 0.12)); R(g, X - 10, Y - 10, 20, 20, SKIN); } else arm(g, cx + 32, cy - 122, X, Y, 24, lite(COAT, 0.12), SKIN); }
  if (on && t < A.cap + 1.2) { const u = (t - A.cap) / 1.2, bx = hx + 40 + u * 120, by = hy - 190 - Math.sin(u * 2.6) * 60 + u * u * 190; R(g, bx - 20, by, 40, 18, OLD.hatC); R(g, bx - 26, by + 18, 52, 8, lite(OLD.hatC, 0.25)); } // le bonnet s'envole
  if (on) { glints(g, t, hx + 4, hy - 24.5 * s, 34, 5); }
  if (t > 4.9) steam(g, t, 300 + Math.sin(t * 0.9) * 12, 172, { n: 9, rise: 60, drift: 10, r0: 2, r1: 11, c: '#fff0e0' }); // la corne, à l'avant
}
function sheSails(g, T, o) { // du quai : le navire part tout seul ; vous, le café
  const t = T + 6, y = 236, C = mine(o); harbour(g, t, 'dusk', 196); orb(g, 442, 166, 24, '#fff0b8', '#ffc070'); shine(g, 442, 166, 230, 130, '#ff9a50', 0.7); path(g, t, 442, 198, GH, 14, 70, ['#fff0c0', '#ffc07a'], 0.55, 3);
  const v = vessel(o, 0, 380), bx = 372 + T * 26, wl = 226, sw = Math.round(Math.sin(t * 1.3)), H = onHull(v, bx, wl + sw, 0); sail(g, v, bx, wl + sw); foam(g, t, bx, wl, v.len, '#ffe8c8', 0.6);
  const lights = span(T, 0.3, 1.6); for (let i = 0; i < 22; i++) if (i / 22 < lights) { const f = 0.06 + i / 22 * 0.88, [a, b] = H(v.x(f), v.deck(f)); R(g, a, b - 3, 2, 2, '#ffe8a0'); if (i % 3 === 0) shine(g, a, b - 3, 12, 9, '#ffd080', 0.5); }
  if (v.funnel) { const [a, b] = H(...v.funnel); for (let i = 0; i < 12; i++) { const q = (t * 0.35 + i / 12) % 1; puff(g, a - q * 70, b - 6 - q * 42, 3 + q * 9, '#6a5468', '#e8a880', q); } }
  if (v.bridge) { const [a, b] = H(v.bridge.x2 + 4, v.bridge.y + 6); shine(g, a - 8, b + 4, 30, 18, '#ffd890', 0.7); R(g, a - 4, b + 8, 16, 2, '#f4ead8'); human(g, a + 4, b + 9, { s: 1, ...OLD, hat: 'officer', arms: [0.2, 2.6 + Math.sin(t * 8) * 0.35] }); const hoot = T > 1.5 && T < 3; if (hoot && v.funnel) { const [c, d] = H(...v.funnel); steam(g, t, c + 6, d + 2, { n: 10, rise: 46, drift: 14, r0: 2, r1: 9, c: '#fff4e4' }); } }
  mirror(g, t, wl + 1, 262, { a: 0.35 }); flock(g, t, 4, 120, 70, 12, -1, '#5c4058');
  quay(g, 262, 'dusk'); bollard(g, 226, 288, '#3a2c3c', 2.4); perched(g, 226, 257, 2.6, { d: 1, blink: Math.sin(t * 2) > 0.95 });
  // le capitaine, dans son transat ; il lève sa tasse au navire
  const up = smooth(span(T, 1.7, 2.1)) * (1 - smooth(span(T, 3.1, 3.5))), s = 5.4, x = 104, yy = 330; beam(g, x - 44, yy - 66, x + 34, yy - 2, 6, '#a8703c'); beam(g, x - 30, yy - 2, x + 28, yy - 40, 6, '#7a4c28');
  g.save(); g.beginPath(); g.rect(x - 60, 0, 140, yy - 28); g.clip(); captain(g, x - 6, yy + 18, s, { arms: [0.4, null] }); g.restore(); eyes(g, x - 6, yy + 18, s, 0.9, -0.3); beam(g, x + 4, yy - 28, x + 50, yy - 34, 15, '#141c30'); beam(g, x + 50, yy - 34, x + 66, yy - 10, 13, '#141c30'); R(g, x + 58, yy - 8, 26, 9, '#14161c'); for (let i = 0; i < 5; i++) beam(g, x - 34 + i * 11, yy - 56 + i * 9, x - 28 + i * 11, yy - 50 + i * 9, 5, i % 2 ? '#f0e4cc' : C);
  const mx = x + 34 + up * 12, my = yy - 74 - up * 38; arm(g, x + 14, yy - 62, mx, my, 15, lite(COAT, 0.12), SKIN); cup(g, mx + 3, my, 4); steam(g, t, mx + 2, my - 18, { n: 6, rise: 22, drift: 4, r0: 1, r1: 5 });
}
export const paintBigWheel = bigFilm((g, t, o) => { if (t < A.wide) handover(g, t, o); else sheSails(g, t - A.wide, o); cut(g, t, A.wide); frame(g, 0.35); });

// ---------- La casquette ----------
// Les instants (s) : la casquette descend (down), elle est posée (on), le navire s'allume (ship).
const B = { down: 0.7, on: 2.5, ship: 4.7 };
// La tête du vieux briscard, de tout près, en vingt fois plus grand que sur le quai ; (x, y) : le menton. wide : les yeux (0 clos, 1 grands).
const face = (lit) => keep(`hb-face${lit}`, () => sheet(260, 260, (q) => {
  const S = lit ? SKIN : '#c49c7c', D = dark(S, 0.82), X = 130, L = (y) => (y < 30 ? 52 + y * 0.5 : y < 120 ? 67 : 67 - (y - 120) * 0.25);
  for (let y = 0; y < 170; y++) { const w = L(y); for (let x = -w; x < w; x++) { const u = x / w, c = u < -0.72 + ((x + y) & 1) * 0.08 ? D : u > 0.55 ? lite(S, 0.14) : S; R(q, X + x, 30 + y, 1, 1, c); } }
  for (const e of [-1, 1]) { oval(q, X + e * 70, 118, 10, 17, e < 0 ? D : S, D); oval(q, X + e * 71, 118, 5, 10, D); } // les oreilles
  for (const [y, w] of [[52, 74], [61, 60], [70, 78]]) { R(q, X - w / 2, y, w, 2, D); R(q, X - w / 2 - 4, y + 2, 5, 2, D); R(q, X + w / 2, y + 2, 5, 2, D); } // les rides du front
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) beam(q, X + e * 52, 104 + i * 5, X + e * 62, 98 + i * 9, 2, D);
  oval(q, X, 134, 15, 11, lite(S, 0.12), D); R(q, X - 9, 106, 16, 24, S); R(q, X - 11, 106, 3, 26, D); oval(q, X + 2, 131, 6, 4, lite(S, 0.4)); for (const e of [-1, 1]) oval(q, X + e * 42, 138, 13, 8, lit ? '#e8a084' : '#b07c66');
  // la barbe, mèche à mèche
  const K = lit ? ['#8c8880', '#b0aca4', '#d0ccc4', '#ece8e0'] : ['#6c6870', '#88848c', '#a4a0a8', '#c0bcc0'];
  for (let i = 0; i < 520; i++) { const a = (hash(i, 3) % 1000) / 1000, u = a * 2 - 1, y0 = 146 + (1 - Math.abs(u)) * 4 + (hash(i, 4) % 60) * (1 - u * u * 0.5) - Math.abs(u) * 26, n = 10 + hash(i, 5) % 16; for (let j = 0; j < n; j++) R(q, X + u * (66 - Math.max(0, y0 + j - 170) * 0.5) + Math.sin(j * 0.2 + i) * 2, y0 + j, 2, 1, K[Math.min(3, Math.floor((hash(i, 6) % 4) * 0.7 + (u > 0 ? 1 : 0.3)))]); }
  for (const e of [-1, 1]) for (let i = 0; i < 60; i++) { const u = i / 60, y = 146 + u * u * 16 - Math.sin(u * 3) * 3; R(q, X + e * u * 44 - 2, y, 4, 11 - u * 8, i % 4 ? K[3] : K[2]); } // la moustache
}));
const bigCap = keep.bind(null, 'hb-cap', () => sheet(230, 110, (q) => { // la casquette, de près : la coiffe, le galon, l'ancre d'or, la visière
  for (let y = 0; y < 52; y++) { const w = 88 + Math.sin(Math.min(1, y / 34) * 1.57) * 18 - Math.max(0, y - 36) * 1.6; for (let x = -w; x < w; x++) { const u = x / w; R(q, 115 + x, 6 + y, 1, 1, y < 3 ? '#ffffff' : u < -0.6 + ((x + y) & 1) * 0.1 ? '#c4c0b8' : u > 0.7 ? '#ffffff' : '#f4f0e6'); } }
  for (let x = -80; x < 80; x++) { const y = 56 + Math.round((1 - (x / 80) ** 2) * 6); R(q, 115 + x, y, 1, 20, '#16203c'); R(q, 115 + x, y + 2, 1, 3, x % 6 < 3 ? '#f2cf4a' : '#c8922a'); R(q, 115 + x, y + 15, 1, 3, x % 6 < 3 ? '#f2cf4a' : '#c8922a'); }
  for (let x = -76; x < 76; x++) { const u = x / 76, y = 78 + Math.round((1 - u * u) * 6), h = Math.round((1 - u * u) * 17) + 3; R(q, 115 + x, y, 1, h, '#0c0e16'); R(q, 115 + x, y + h - 2, 1, 2, '#f2cf4a'); if (u > 0.05 && u < 0.62) R(q, 115 + x, y + 4, 1, 3, '#5a6480'); }
  oval(q, 115, 50, 17, 17, '#f2cf4a', '#b8862a'); oval(q, 115, 50, 13, 13, '#16203c'); R(q, 113, 40, 4, 20, '#f2cf4a'); R(q, 108, 44, 14, 3, '#f2cf4a'); for (let i = -8; i <= 8; i++) R(q, 115 + i - 1, 58 - Math.abs(i) * 0.6, 3, 3, '#f2cf4a'); oval(q, 115, 39, 3, 3, '#f2cf4a');
}));
function crowned(g, t, o) {
  const C = mine(o), on = t >= B.on, k = smooth(span(t, B.down, B.on)), T = t - B.on, X = 300, chin = 262, hop = on ? Math.sin(clamp01(T / 0.35) * Math.PI) * 9 : 0, breathe = Math.sin(t * 2) * 1.5;
  g.drawImage(grad(on ? [dark(C, 0.35), dark(C, 0.6), C] : ['#06070f', '#0c0e1c', '#161629'], GW, GH), 0, 0);
  if (on) for (let i = 0; i < 16; i++) { const a = t * 0.5 + i * Math.PI / 8, w = 0.1; g.fillStyle = i % 2 ? lite(C, 0.35) : '#ffe48a'; g.globalAlpha = 0.75; for (let r = 60; r < 420; r += 6) { const h = r * w; g.fillRect(Math.round(X + Math.cos(a) * r - h / 2), Math.round(150 + Math.sin(a) * r - h / 2), Math.round(h), Math.round(h)); } g.globalAlpha = 1; }
  else { const op = smooth(span(t, 0.05, 0.6)); g.save(); g.globalCompositeOperation = 'lighter'; for (let y = 0; y < GH; y += 2) { const w = (30 + y * 0.42) * op; g.globalAlpha = 0.2 * op; g.fillStyle = '#ffe8b0'; g.fillRect(Math.round(X - w), y, Math.round(w * 2), 2); g.globalAlpha = 0.14 * op; g.fillRect(Math.round(X - w * 0.6), y, Math.round(w * 1.2), 2); } g.restore(); for (let i = 0; i < 26; i++) { const y = (hash(i, 8) % GH + t * (6 + i % 7)) % GH, x = X + ((hash(i, 9) % 200) - 100) * (0.3 + y / GH * 0.9); R(g, x + Math.sin(t + i) * 4, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2, '#fff0c8'); } }
  // l'équipage, derrière
  [[56, 0], [148, 1], [452, 2], [546, 0]].forEach(([x, m], i) => { const p = MATES[m], j = on ? Math.abs(Math.sin(t * 7 + i)) * 16 : 0; if (on) { human(g, x, 372 - j, { s: 6.4, ...p, k: p.k + i, hat: 'bare', arms: [2.6, 2.6 + Math.sin(t * 9 + i) * 0.3], sing: 1 }); const h = Math.abs(Math.sin(T * 2.2 + i * 0.6)) * 80; R(g, x - 18, 158 - h, 40, 12, p.hatC); R(g, x - 22, 169 - h, 48, 6, dark(p.hatC, 0.75)); } else human(g, x, 372, { s: 6.4, ...p, flat: '#141628', rimC: '#8a7c88', side: x < X ? 1 : -1, arms: [0.2, 0.2] }); });
  // le buste, le bonnet serré contre lui
  const by = chin - 30 + breathe - hop; for (let y = 0; y < 130; y++) { const w = 74 + Math.sin(Math.min(1, y / 44) * 1.57) * 62; for (let x = -w; x < w; x += 2) { const u = x / w; R(g, X + x, by + y, 2, 1, on ? (u < -0.5 ? dark(OLD.coat, 0.7) : u > 0.6 ? lite(OLD.coat, 0.2) : OLD.coat) : u < -0.5 ? '#1c2218' : Math.abs(u) < 0.45 ? '#4c5834' : '#343e28'); } } for (let j = 0; j < 4; j++) oval(g, X, by + 44 + j * 18, 4, 4, '#f2cf4a', '#a8742a');
  const f = face(on), fy = chin - 200 + breathe - hop; g.drawImage(f, X - 130, fy);
  // les cheveux gris, puis les yeux, les sourcils, la bouche
  if (!on || T < 0) for (let i = 0; i < 90; i++) { const u = i / 45 - 1; R(g, X + u * 66, fy + 26 + Math.abs(u) ** 3 * 30 - (hash(i, 2) % 5), 3, 14 + hash(i, 1) % 8, ['#7c7880', '#9894a0', '#b4b0b8'][i % 3]); }
  const ey = fy + 100, open = on ? 1 : t < 1.5 ? 0 : t < 2 ? 0.55 : 0.75; for (const e of [-1, 1]) { const x = X + e * 31; if (open <= 0) { R(g, x - 13, ey + 4, 26, 3, '#4a3028'); R(g, x - 15, ey + 2, 4, 3, '#4a3028'); R(g, x + 11, ey + 2, 4, 3, '#4a3028'); } else if (!on && e < 0) { R(g, x - 13, ey + 4, 26, 3, '#4a3028'); } else { oval(g, x, ey, 15, 11 * open, '#ffffff', '#dcd8d4'); const py = ey + (on ? (T < 0.8 ? -4 : 0) : -4); oval(g, x + (on && T > 0.8 ? 0 : 0), py, 7, Math.min(7, 8 * open), '#3a6a8c', '#28506c'); oval(g, x, py, 3, 3, '#10121a'); R(g, x + 2, py - 4, 3, 3, '#ffffff'); }
    const br = on ? -9 : t > 1.5 && e > 0 ? -6 : 0; for (let i = 0; i < 34; i++) R(g, x - 17 + i, ey - 19 + br + Math.sin(i / 33 * 3.14) * -5 + (hash(i, 6) % 3), 2, 7, on ? ['#c8c4bc', '#e4e0d8'][i % 2] : ['#8c8890', '#aca8b0'][i % 2]); }
  if (on) { for (let i = 0; i < 46; i++) { const u = i / 23 - 1, h = 13 * (1 - u * u) + 3; R(g, X + u * 25, fy + 160 - (1 - u * u) * -2 - u * u * 4, 2, h, '#ffffff'); } R(g, X - 24, fy + 165, 48, 1, '#d0ccc4'); }
  // la casquette descend dans deux mains, bleu marine et galons
  const cy = on ? fy - 26 - Math.sin(clamp01(T / 0.3) * Math.PI) * 5 : -120 + (fy - 26 + 120) * k; if (!on || T < 0.5) { const lift = on ? T / 0.5 * 170 : 0; for (const e of [-1, 1]) { const hx = X + e * 104, hyy = cy + 58 - lift; beam(g, X + e * 210, hyy - 190, hx + e * 14, hyy - 14, 46, e < 0 ? dark(COAT, 0.8) : lite(COAT, 0.12)); for (const q of [0.62, 0.74]) beam(g, X + e * 210 + (hx + e * 14 - X - e * 210) * q - 16, hyy - 190 + 176 * q + 10, X + e * 210 + (hx + e * 14 - X - e * 210) * q + 16, hyy - 190 + 176 * q - 10, 6, '#f2cf4a'); oval(g, hx + e * 8, hyy, 20, 17, SKIN, dark(SKIN, 0.8)); for (let j = 0; j < 4; j++) R(g, hx - e * 14 - 7, hyy - 14 + j * 8, 16, 6, j % 2 ? SKIN : lite(SKIN, 0.14)); } }
  g.drawImage(bigCap(), X - 115, Math.round(cy)); shine(g, X, cy + 50, 150, 80, '#fff0c0', on ? 0.25 : 0.2 + k * 0.4);
  if (on) { const u = span(T, 0.25, 0.7), gx = X - 90 + u * 180; if (u > 0 && u < 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; beam(g, gx, cy + 8, gx - 20, cy + 60, 10, '#ffffff'); g.restore(); } const z = Math.max(0, 1 - Math.abs(T - 0.8) / 0.35) * 26; R(g, X - z, cy + 48, z * 2, 3, '#ffffff'); R(g, X - 1, cy + 49 - z, 3, z * 2, '#ffffff'); glints(g, t, X, cy + 30, 130, 7); confetti(g, T, [C, '#ffffff', '#f2cf4a'], 60); fade(g, 1 - T / 0.22, '#ffffff'); }
}
function litUp(g, T, o) { // le navire s'allume d'un bout à l'autre, les fusées, les deux capitaines (un géant est raccourci : jamais derrière eux)
  const t = T + 5, C = mine(o), wl = 236; g.drawImage(grad(['#070a1e', '#101a3c', '#24305c', '#46486e'], GW, 200), 0, 0); starry(g, t, 90, GW, 150);
  for (const [a, x, y, r, cc] of [[1.5, 150, 76, 70, [C, '#ffe48a', '#ffffff']], [2, 470, 60, 84, ['#ffe48a', '#ffffff', C]], [2.7, 316, 56, 92, [C, '#ffffff', '#ffe48a']], [3.4, 540, 84, 62, ['#8cd8f0', '#ffffff', '#ffe48a']], [3.9, 90, 66, 70, ['#ffe48a', C, '#ffffff']]]) burst(g, T - a, x, y, r, cc, x);
  for (let x = 0; x < GW; x += 3) R(g, x, 196 - 12 - Math.sin(x / 60) * 7 - Math.sin(x / 19) * 3, 3, 40, '#0e1430'); for (let i = 0; i < 46; i++) R(g, hash(i, 31) % GW, 186 + hash(i, 32) % 9, 2, 1, i % 4 ? '#ffd27a' : '#ff8a6a'); calm(g, t, 196, GH, ['#28305c', '#161c40', '#0a0e24'], ['#5c6ca0', '#38447c'], 120);
  const full = vessel(o, 0, 460), v = full.len > 392 ? vessel(o, 0, 392, { fit: false }) : full, bx = 574, H = onHull(v, bx, wl, 0), k = span(T, 0.35, 1.75), sweep = v.x(0) + v.len * k * 1.02;
  const night = keep(`hb-n${v.key}`, () => sheet(v.img.width, v.img.height, (q) => { q.drawImage(v.img, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(6,8,28,0.72)'; q.fillRect(0, 0, v.img.width, v.img.height); }));
  sail(g, v, bx, wl, { img: night }); if (k > 0) { g.save(); g.beginPath(); g.rect(0, 0, bx + sweep, GH); g.clip(); sail(g, v, bx, wl); g.restore(); }
  // la guirlande : de la poupe au mât, du mât à l'étrave
  const top = v.funnel ? [v.funnel[0] + 26, Math.min(v.funnel[1], v.top) - 16] : [v.x(0.25), v.top - 10], P = [[v.x(0.01), v.deck(0.01) - 4], top, [v.x(0.62), v.deck(0.62) - 74], [v.x(0.99), v.deck(0.99) - 6]]; wire(g, ...H(...top), ...H(top[0], v.deck(0.2)), '#6c7488'); wire(g, ...H(...P[2]), ...H(P[2][0], v.deck(0.62)), '#6c7488');
  for (let s = 0; s < 3; s++) { const [a, b] = [P[s], P[s + 1]], n = Math.max(5, Math.round(Math.abs(b[0] - a[0]) / 11)); for (let i = 0; i <= n; i++) { const u = i / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u + Math.sin(u * Math.PI) * 10, [px, py] = H(x, y), on = x < sweep; R(g, px - 1, py - 1, 3, 3, on ? ['#ffe48a', '#ff7a5a', '#8cf0a8', '#8cd8ff'][(i + s + Math.floor(t * 3)) % 4] : '#30384c'); if (on) shine(g, px, py, 11, 11, '#ffe0a0', 0.55); } }
  if (k > 0 && k < 1) shine(g, bx + sweep, wl - 40, 46, 110, '#fff0c0', 0.8); if (v.funnel && T > 1.7) { const [a, b] = H(...v.funnel); steam(g, t, a + 6, b + 2, { n: 13, rise: 66, drift: 20, r0: 2, r1: 13, c: '#f4f0ff' }); }
  for (let i = 0; i < 7; i++) { const f = 0.34 + i * 0.085, [px, py] = H(v.x(f), v.deck(f)); if (v.x(f) < sweep) human(g, px, py + 1 - Math.abs(Math.sin(t * 6 + i)) * 3, { s: 1, ...MATES[i % 3], arms: [2.6, 2.6 + Math.sin(t * 9 + i) * 0.4] }); }
  mirror(g, t, wl + 2, 286, { a: 0.5 }); for (const [a, x, c] of [[1.5, 150, C], [2, 470, '#ffe48a'], [2.7, 316, C], [3.4, 540, '#8cd8f0'], [3.9, 90, '#ffe48a']]) { const u = T - a - 0.6; if (u > 0 && u < 1.8) shine(g, x, 262, 130, 30, c, 0.5 * (1 - u / 1.8)); } R(g, 0, 286, GW, 60, '#181c30'); R(g, 0, 286, GW, 3, '#4c547c'); for (let i = 0; i < 12; i++) R(g, i * 54 + 20, 292, 1, 50, '#0e1122');
  // les deux capitaines, de dos ; les tasses trinquent
  const hug = smooth(span(T, 1.9, 2.4)), chin = smooth(span(T, 3, 3.3)), rc = T > 1.6 ? '#ffd890' : '#6c78a8'; for (const [x, coat, me] of [[54, COAT, 1], [128, OLD.coat, 0]]) { if (me) captain(g, x, 336, 6, { back: true, arms: [0.2, null] }); else human(g, x, 336, { s: 6, coat, legs: '#141c30', hat: 'officer', crown: ['#f0ece0', '#1a2440', '#f0ece0'], hair: '#c8c4bc', back: true, arms: [0.2, null] }); R(g, x - (me ? 14 : 18), 336 - 26 * 6, me ? 35 : 42, 2, rc); if (!me || !skipper.her) R(g, x - 24, 336 - 17 * 6, 54, 2, rc); } // à contre-jour ; sa crinière couvre ses épaules
  arm(g, 80, 336 - 92, 90 + hug * 16, 336 - 60 - hug * 38, 17, lite(COAT, 0.12), SKIN); const mx = 184, my = 336 - 60 - chin * 62; arm(g, 150, 336 - 92, mx, my, 17, OLD.coat, SKIN); cup(g, mx + 4, my, 4.4); if (chin > 0.9) glints(g, t, mx + 4, my - 10, 18, 4);
}
export const paintBigCap = bigFilm((g, t, o) => { if (t < B.ship) crowned(g, t, o); else litUp(g, t - B.ship, o); cut(g, t, B.ship); frame(g, 0.3); });

// ---------- La fenêtre du capitaine (ui/captainwindow.js) ----------
// Le même homme, seul à sa barre après la passation : la mer qui se balance, l'étrave aux couleurs de la compagnie.
export const paintHelmsman = bigFilm((g, t, o) => {
  bridge(g, 5 + (t % 90), o);
  { const T = 5 + (t % 90), bx = 300 + Math.sin(T * 0.9) * 12, by = 222; for (const d of [-1, 1]) { wire(g, bx, by - 46, bx + d * 58, by + 9, '#7a5a60'); wire(g, bx + d * 13, by - 29, bx + d * 30, by + 4, '#7a5a60'); } R(g, bx - 9, by - 17, 18, 2, '#e8d8d0'); R(g, bx - 4, by - 2, 8, 6, '#c8b0a8'); } // les haubans du mât de l'avant
  const s = 8, y = 338, wx = 408, wy = 292, r = 44, x = wx, a0 = Math.sin(t * 0.7) * 0.16, look = Math.sin(t * 0.31) > 0.7 ? 0.8 : Math.sin(t * 0.31) < -0.8 ? -0.8 : 0;
  shine(g, x + 4, y - 160, 190, 170, '#ffe0a0', 0.3);
  human(g, x, y, { s, ...OLD, hat: 'officer', arms: [null, null] }); eyes(g, x, y, s, look, -0.1);
  R(g, x - 10, y - 19 * s + 2, 28, 6, '#ffffff'); R(g, x - 13, y - 19 * s - 1, 4, 4, '#a89c90'); R(g, x + 18, y - 19 * s - 1, 4, 4, '#a89c90');
  wheel(g, wx, wy, r, a0);
  const [a, b] = grip(wx, wy, r, Math.PI + 0.5 + a0), [c, d] = grip(wx, wy, r, -0.5 + a0);
  arm(g, x - 28, y - 122, a, b, 24, dark(OLD.coat, 0.8), SKIN); arm(g, x + 34, y - 122, c, d, 24, OLD.coat, SKIN);
  frame(g, 0.3);
});
