// Le passeur, en grand écran : les contacts trouvent du travail, et la proposition discrète sur le quai. Les contacts : un bar, un coin sombre, le passeur (sous sa capuche, la pipe, un œil blanc, une
// cicatrice : toujours le même, il fait le lien avec le gang), puis le hangar où l'homme au feutre attend. Ici, le gang fait peur.
import { R, hash, clamp01 } from './pixel.js';
import { keep, sheet, GW, GH, grad, wire, shine, lite, human, SKINS, steam, smooth, span, oval, dark, bigFilm, frame, vessel, sail, mirror } from './bigfilm.js';
import { step, arm, eyes, beam, wet, cup, onto, pop, fade, captain, cut, perched, shutEyes, kraft, glints } from './bigcast.js';
import { AMBER, boss, BOSS, BOSS_COAT, lids, darkQuay, nightShip, streetLamp, parcel } from './bigmob.js';
import { wayOf, goods, paintGoods, setDown } from './bigparcel.js';
import { abroad, snowing, lampOf, landOf } from './bigabroad.js';
import { mooredAbroad, tavern, inDoor } from './biggang.js';

const ME = { bar: 1.9, nod: 3.3, turn: 4, zoom: 4.3, close: 6.3, flare: 7, card: 9, hall: 10.6, lamps: 11.7, step: 13, end: 15.6 };
export const HOOD = ['#2c3833', '#1d2623', '#121816'], EMBER = '#ff8a3a';

// ---------- Le bar ----------
function barRoom(g, t, f, door, hush) { // hush : le barman a compris qui vous cherchez
  const FL = 262;
  g.drawImage(keep('me-bar', () => sheet(GW, GH, (q) => {
    q.drawImage(grad(['#1c1218', '#2c1c22', '#20161a'], GW, FL), 0, 0); for (let x = 0; x < GW; x += 36) { R(q, x, 130, 2, FL - 130, '#140c10'); R(q, x + 2, 130, 1, FL - 130, '#3c2a30'); } R(q, 0, 126, GW, 5, '#140c10'); R(q, 0, 131, GW, 1, '#4a343a');
    q.drawImage(grad(['#3a261c', '#281a14', '#180f0b'], GW, GH - FL), 0, FL); R(q, 0, FL, GW, 3, '#140c0a'); for (let i = -12; i < 13; i++) wire(q, 300 + i * 36, FL + 3, 300 + i * 72, GH, '#1a100c');
    for (let j = 0; j < 158; j++) { const w = j < 26 ? 62 * Math.sqrt(1 - ((26 - j) / 27) ** 2) + 8 : 70; R(q, 214 - w, 104 + j, w * 2, 1, '#050406'); R(q, 214 - w - 5, 104 + j, 5, 1, '#3c2820'); R(q, 214 + w, 104 + j, 5, 1, '#2a1c16'); } // l'alcôve
  })), 0, 0);
  R(g, 20, 94, 78, FL - 94, '#120c0c'); if (door > 0.05) { g.save(); g.beginPath(); g.rect(28, 102, 62 * door, FL - 102); g.clip(); abroad(g, t, f, 236, 200); snowing(g, t, f, 60, FL, 20, 98); g.restore(); shine(g, 60, 190, 110, 100, lampOf(f), 0.4 * door); }
  const dw = Math.max(6, 62 * (1 - door)); R(g, 28 + 62 * door, 102, dw, FL - 102, '#4a3020'); R(g, 28 + 62 * door, 102, dw, 2, '#7a5438'); if (door < 0.4) { R(g, 34 + 62 * door, 112, dw - 14, 60, '#3c2418'); R(g, 34 + 62 * door, 184, dw - 14, 64, '#3c2418'); R(g, 80, 176, 5, 5, '#e0b050'); }
  for (const y of [92, 136]) { R(g, 436, y, 164, 5, '#4a3024'); for (let i = 0; i < 16; i++) { const c = ['#8a4a2c', '#4c6c4c', '#b08a3c', '#6c3c4c', '#4a5c74'][(i * 3 + y) % 5], h = 20 + hash(i, y) % 12; R(g, 440 + i * 10, y - h, 7, h, c); R(g, 442 + i * 10, y - h - 6, 3, 6, c); R(g, 441 + i * 10, y - h + 3, 1, h - 6, lite(c, 0.5)); } }
  R(g, 512, 0, 2, 36, '#140e10'); R(g, 498, 36, 30, 9, '#b0762c'); R(g, 501, 45, 24, 4, '#fff0b8'); shine(g, 513, 60, 130, 120, lampOf(f), 0.55);
  { // le barman : il essuie son verre, puis il s'arrête, il a peur
    const s = 4.8, x = 520, y = 272, rub = hush ? 0 : Math.sin(t * 7) * 5, P = (a, b, w, h, c) => R(g, x + a * s, y + b * s, w * s, h * s, c); human(g, x, y, { s, k: 4, coat: '#e8e2d4', hat: 'bare', hair: '#2a1c18', arms: [null, null] });
    P(-2, -17, 5, 9, '#5c2430'); P(-1.6, -19.6, 4.2, 1, '#2a1c18'); eyes(g, x, y, s, hush ? -1 : -0.2, hush ? 0 : 1); if (hush) { arm(g, x - 20, y - 72, x - 46, y - 84, 14, '#e8e2d4', SKINS[4]); beam(g, x - 50, y - 86, x - 62, y - 90, 5, SKINS[4]); wet(g, t, x + 22, y - 96, 0.5, 3); } else arm(g, x - 20, y - 72, x - 16 + rub * 0.5, y - 54, 14, '#e8e2d4', SKINS[4]);
    arm(g, x + 22, y - 72, x + 10 + rub, y - 58, 14, '#e8e2d4', SKINS[4]); R(g, x - 1, y - 66, 13, 17, '#cfe4ec'); R(g, x + 1, y - 64, 3, 13, '#ffffff'); if (!hush) R(g, x + 4 + rub, y - 62, 15, 9, '#f4f0e4');
  }
  R(g, 428, 238, 180, 98, '#30201a'); R(g, 420, 230, 190, 10, '#7a4a2e'); R(g, 420, 230, 190, 2, '#b07c50'); for (let i = 0; i < 5; i++) { R(g, 436 + i * 36, 250, 28, 70, '#3c261a'); R(g, 436 + i * 36, 250, 28, 1, '#5c3a28'); }
}
// Le passeur dans son coin, de loin : une masse sombre, une braise ; glow : la braise l'éclaire.
function cornered(g, t, glow) {
  const x = 214, y = 292, s = 5.4, P = (a, b, w, h, c) => R(g, x + a * s, y + b * s, w * s, h * s, c);
  P(-7, -15, 15, 13, HOOD[2]); P(-6, -17, 13, 3, HOOD[2]); P(-4, -25, 9, 9, HOOD[1]); P(-3, -26.4, 7, 2, HOOD[1]); P(-1.4, -27.4, 4, 1.4, HOOD[1]); P(-2.6, -24, 6, 7.4, '#040305'); P(-4, -25, 1, 9, HOOD[0]); // la capuche
  if (glow > 0) { g.save(); g.globalAlpha = glow; P(-1.8, -20.6, 4.4, 3.4, '#a86c44'); P(-1.8, -19, 4.4, 1.8, '#6c6258'); P(-0.8, -19.4, 2.6, 0.5, '#3a1c16'); P(-1.6, -21.8, 1.5, 0.8, '#ffe0b0'); P(1, -21.8, 1.5, 0.8, '#ffffff'); g.restore(); shine(g, x + 5 * s, y - 18 * s, 60, 46, EMBER, 0.75 * glow); }
  P(2, -18.6, 3, 0.7, '#2a1a12'); P(4.6, -19.6, 1.9, 2.4, '#2a1a12'); P(4.8, -19.8, 1.5, 0.7, glow > 0.3 ? '#ffd070' : Math.sin(t * 4) > -0.2 ? '#e0602a' : '#a83c1c'); shine(g, x + 5.6 * s, y - 19.4 * s, 18, 14, EMBER, 0.35 + glow * 0.3); steam(g, t, x + 5.4 * s, y - 21 * s, { n: 6, rise: 50, drift: 6, r0: 1, r1: 7, c: '#54505c', k: 0.6 });
  R(g, 156, 262, 122, 8, '#4a2e1e'); R(g, 156, 262, 122, 2, '#7a4c30'); R(g, 162, 270, 8, 46, '#2a1a12'); R(g, 264, 270, 8, 46, '#2a1a12'); cup(g, 182, 262, 2.6);
}
// ---------- Son visage, de tout près ----------
// d : depuis le début du plan ; F : quand la braise monte ; lights : ce qui brille derrière lui ; show : ce qu'il pose devant vous.
function hoodShot(g, t, d, F, lights, show, dim = 0.55, behind = null) { // behind : ce qu'il porte à l'épaule, peint derrière sa capuche
  const L = Math.max(smooth(span(d, F, F + 0.5)) * (1 - dim * smooth(span(d, F + 1.5, F + 2.1))), 0.05), eyeUp = smooth(span(d, F + 0.35, F + 0.6)), x = 300, slow = smooth(span(d, 0, 4)) * 6, lean = behind ? Math.round(slow) : slow; // au point près : entre deux points, le tapis se verrait à travers le manteau
  R(g, 0, 0, GW, GH, '#08060a'); for (const [a, b, r, c] of lights) { shine(g, a, b, r * 1.6, r * 1.6, c, 0.22); oval(g, a, b, r * 0.5, r * 0.5, dark(c, 0.26)); }
  g.save(); g.translate(0, lean); if (behind) { behind(g); g.globalAlpha = 0.62 - L * 0.45; R(g, 0, 60, GW, 210, '#08060a'); g.globalAlpha = 1; } const W = (y) => 30 + 88 * Math.sin(Math.min(1, 0.06 + (y - 14) / 190) * Math.PI / 2); // le manteau, puis la capuche
  for (let j = 0; j < 140; j++) R(g, x - 112 - j * 1.5, 206 + j, 224 + j * 3, 1, HOOD[1]); for (let i = behind ? 1 : 0; i < (behind ? 8 : 9); i++) for (let j = 0; j < 130; j += 2) R(g, x - 170 + i * 42 + (i - 4) * j * 0.34, 214 + j, 3, 2, i % 2 ? HOOD[0] : HOOD[2]);
  for (let y = 14; y < 246; y++) { const w = W(y); R(g, x - w, y, w * 2, 1, HOOD[1]); R(g, x - w, y, 5, 1, HOOD[0]); R(g, x + w - 16, y, 16, 1, HOOD[2]); if (y > 44) { const v = Math.max(8, w - 30 - Math.max(0, 74 - y) * 0.7); R(g, x - v - 6, y, 6, 1, '#3c4a44'); R(g, x + v, y, 6, 1, '#24302b'); R(g, x - v, y, v * 2, 1, '#050406'); } }
  // la braise monte : la mâchoire, la cicatrice, les yeux
  const S = SKINS[4]; for (let y = 92; y < 236; y += 2) { const w = y < 190 ? 50 : 50 - (y - 190) * 0.55, a = L * Math.min(1, Math.max(0, (y - 86) / 62)); g.globalAlpha = a; R(g, x - w, y, w * 2, 2, S); R(g, x + w - 22, y, 22, 2, lite(S, 0.3)); R(g, x - w, y, 18, 2, dark(S, 0.55)); } g.globalAlpha = L;
  R(g, x - 5, 132, 8, 40, dark(S, 0.7)); R(g, x + 3, 132, 8, 40, lite(S, 0.25)); R(g, x - 12, 170, 26, 7, dark(S, 0.62)); for (const e of [-1, 1]) for (let j = 0; j < 20; j++) R(g, x + e * (40 - j * 0.7) - 3, 162 + j, 6, 1, dark(S, 0.68)); // le nez, les joues creuses
  for (let i = 0; i < 620; i++) { const a = x - 48 + hash(i, 51) % 96, y = 182 + hash(i, 52) % 54; if (Math.abs(a - x) < 49 - Math.max(0, y - 190) * 0.55 && !(y > 194 && y < 204 && Math.abs(a - x) < 22)) R(g, a, y, 2, 3, i % 3 ? '#8c8478' : '#5c544c'); } R(g, x - 22, 197, 44, 4, '#3c1c18'); // la barbe grise
  for (const e of [-1, 1]) { const X = x + e * 25; R(g, X - 15, 122 + (e < 0 ? 0 : 0), 30, 7, '#3a342e'); for (let j = 0; j < 6; j++) R(g, X - 15 + (e > 0 ? 0 : 24 - j), 129 + j, 6 + j, 1, '#3a342e'); } g.globalAlpha = 1;
  const op = Math.round(11 * eyeUp); if (op > 0) for (const e of [-1, 1]) { const X = x + e * 25, k = Math.min(1, L * 1.5 + 0.35); g.globalAlpha = k; R(g, X - 13, 145 - op, 26, op, '#f0e4d0'); if (e < 0) { R(g, X - 5, 145 - op, 11, op, '#5a3418'); R(g, X - 2, 146 - op, 5, op - 2, '#0c0806'); } else R(g, X - 5, 145 - op, 11, op, '#c4d4dc'); R(g, X + 2, 146 - op, 3, 3, '#ffffff'); g.globalAlpha = 1; R(g, X - 15, 145, 30, 2, '#1a100c'); }
  g.globalAlpha = Math.min(1, L * 1.3); beam(g, x + 16, 106, x + 40, 178, 4, '#8a3c30'); beam(g, x + 18, 106, x + 42, 178, 2, '#e09a84'); g.globalAlpha = 1; // la cicatrice, en travers de l'œil blanc
  // la pipe
  const bx = x + 78, by = 226; beam(g, x + 12, 201, bx - 6, by + 8, 7, '#1c100a'); R(g, bx - 14, by - 16, 32, 36, '#2c1a10'); R(g, bx - 14, by - 16, 7, 36, '#4c2e1c'); R(g, bx - 17, by - 19, 38, 6, '#1c100a'); R(g, bx - 11, by - 21, 26, 4, L > 0.5 ? '#ffd880' : '#d8521e'); for (let i = 0; i < 6; i++) if (hash(i, Math.floor(t * 9)) % 3) R(g, bx - 10 + i * 4, by - 22 - hash(i, 3) % 4, 3, 3, '#fff0c0'); shine(g, bx, by - 20, 40 + L * 110, 34 + L * 100, EMBER, 0.3 + L * 0.6); steam(g, t, bx + 2, by - 24, { n: 9, life: 3, rise: 150, drift: 16, r0: 3, r1: 18, c: '#6c6470', k: 0.6 });
  beam(g, 470, 350, bx + 26, by + 24, 46, HOOD[0]); R(g, bx - 20, by + 8, 44, 24, '#4a3a2c'); for (let i = 0; i < 4; i++) { R(g, bx - 22 + i * 11, by - 2, 9, 16, i ? '#4a3a2c' : '#3a2c20'); R(g, bx - 22 + i * 11, by - 6, 9, 6, S); } g.restore(); // la mitaine
  show(L);
}
const sleeve = (g, x, y, X, Y) => { beam(g, x, y, X, Y, 36, HOOD[0]); R(g, X - 4, Y - 18, 24, 22, '#4a3a2c'); R(g, X + 14, Y - 14, 16, 9, SKINS[4]); }; // sa manche, la mitaine, le pouce
const cardOf = (g, t) => { // sa carte : le feutre à ruban ambre. Il travaille pour eux.
  const q = smooth(span(t, ME.card - 0.5, ME.card)); R(g, 0, 292, GW, 44, '#24140e'); R(g, 0, 292, GW, 3, '#5a3624'); if (q > 0) { const X = 206, Y = 350 - q * 112; R(g, X - 54, Y + 5, 112, 74, '#040304'); R(g, X - 56, Y, 112, 74, '#f0e8d4'); R(g, X - 56, Y, 112, 3, '#ffffff'); R(g, X - 17, Y + 14, 34, 20, '#1c1c24'); R(g, X - 10, Y + 11, 8, 4, '#1c1c24'); R(g, X + 3, Y + 11, 8, 4, '#1c1c24'); R(g, X - 18, Y + 29, 36, 8, AMBER); R(g, X - 32, Y + 37, 64, 5, '#14141b'); sleeve(g, X - 120, 360, X - 60, Y + 52); }
};
// ---------- Le hangar : les phares s'allument, ils étaient là ----------
const carFront = (g, x, y, k) => { // une berline de face ; k : ses phares
  R(g, x - 58, y - 46, 116, 40, '#0c0c12'); for (let j = 0; j < 30; j++) R(g, x - 48 + (30 - j) * 0.6, y - 76 + j, 96 - (30 - j) * 1.2, 1, '#0a0a10'); R(g, x - 34, y - 70, 68, 20, '#1a2030'); R(g, x - 20, y - 38, 40, 14, '#24242e'); for (let i = 0; i < 6; i++) R(g, x - 18 + i * 6, y - 36, 3, 10, '#3c3c48'); R(g, x - 60, y - 14, 120, 6, '#4c505c'); for (const e of [-1, 1]) R(g, x + e * 46 - 10, y - 8, 20, 10, '#050507');
  for (const e of [-1, 1]) { oval(g, x + e * 42, y - 30, 11, 10, k ? '#fffbe0' : '#3a3c44'); if (k) { shine(g, x + e * 42, y - 30, 120, 90, '#fff0b8', 0.75 * k); shine(g, x + e * 42, y + 26, 90, 40, '#ffe8a8', 0.4 * k); } }
};
function hangar(g, t, f) {
  const d = t - ME.hall, on = [ME.lamps, ME.lamps + 0.45].map((a) => (t < a ? 0 : t < a + 0.12 ? 0.4 : 1)), walk = smooth(span(t, ME.step, ME.step + 1)), face = smooth(span(t, ME.step + 0.7, ME.step + 1.1)), FL = 214, snap = ME.lamps - 0.25;
  g.drawImage(keep('me-hall', () => sheet(GW, GH, (q) => { q.drawImage(grad(['#07070d', '#0d0e18', '#141624'], GW, FL), 0, 0); for (let x = 0; x < GW; x += 50) { R(q, x, 0, 3, FL, '#090a12'); R(q, x + 3, 0, 1, FL, '#1c2032'); } for (let i = 0; i < 7; i++) wire(q, i * 100, 30, i * 100 + 50, 62, '#1c2032'); R(q, 0, 28, GW, 4, '#161a2a'); R(q, 0, 62, GW, 3, '#161a2a'); q.drawImage(grad(['#1a1c28', '#12131c', '#08080e'], GW, GH - FL), 0, FL); for (let i = -10; i < 11; i++) wire(q, 300 + i * 40, FL, 300 + i * 120, GH, '#0c0d15'); })), 0, 0);
  carFront(g, 176, 226, on[0]); carFront(g, 424, 226, on[1]); const lit = Math.max(on[0], on[1]);
  [[92, 1, 0], [258, 3, 0], [344, 0, 1], [512, 4, 1]].forEach(([x, k, i]) => { if (on[i]) human(g, x, 254, { s: 5, k, flat: '#050508', hat: 'bare', arms: [0.35, 0.35], rimC: '#ffeeb8', side: x < 300 ? 1 : -1 }); }); // des ombres, sans visage
  if (lit) { const Y = 250 + walk * 26, s = 5.6 + walk * 1.6, [c] = onto(0, (q) => { boss(q, t, 300, Y, s, { arms: [0.25, t > ME.step + 1.5 ? null : 0.25], step: step(t, walk > 0 && walk < 1, 6) }); if (t > ME.step + 1.5) { const k = smooth(span(t, ME.step + 1.5, ME.step + 1.9)); arm(q, 300 + 4 * s, Y - 15 * s, 300 + (6 + 5 * k) * s, Y - (9 + 4 * k) * s, 2.8 * s, BOSS_COAT, BOSS); } lids(q, 300, Y, s, 0, 0.6); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.93 * (1 - face) + 0.12; R(q, 0, 0, GW, GH, '#050508'); }); g.drawImage(c, 0, 0); if (!face) { R(g, 300 + 5 * s, Y - 18.9 * s, 0.9 * s, 0.9 * s, EMBER); shine(g, 300 + 5.4 * s, Y - 18.5 * s, 20, 16, EMBER, 0.6); } else shine(g, 300, Y - 110, 90, 80, '#ffe0a0', 0.3 * face); }
  // de dos, tout près : vous, et le passeur qui a fini son travail
  const off = smooth(span(t, ME.step - 0.2, ME.step + 0.9)), hx = 486 + off * 190, gulp = t > ME.lamps && t < ME.lamps + 0.5 ? -Math.abs(Math.sin((t - ME.lamps) * 12)) * 9 : t > ME.step + 1 ? Math.sin(t * 34) * 1.2 : 0;
  human(g, 118, 372 + gulp, { s: 8.4, k: 2, coat: '#121d38', legs: '#0c1222', hat: 'officer', hair: '#8c8880', back: true, arms: [0.15, 0.15], rimC: lit ? '#ffeeb8' : null, side: 1 });
  if (hx < 660) { const s = 8.4, P = (a, b, w, h, c) => R(g, hx + a * s, 384 + b * s, w * s, h * s, c); P(-7, -15, 15, 16, HOOD[2]); P(-6, -17, 13, 3, HOOD[2]); P(-4, -26, 9, 10, HOOD[1]); P(-3, -27.4, 7, 2, HOOD[1]); P(-1.4, -28.6, 4, 1.6, HOOD[1]); P(-0.2, -26, 1, 24, HOOD[2]); if (lit) { P(-4.2, -26, 0.4, 10, '#ffeeb8'); P(-7.2, -15, 0.4, 14, '#ffeeb8'); P(-3, -27.6, 7, 0.4, '#ffeeb8'); } if (t > snap - 0.5 && t < snap + 0.5) { beam(g, hx - 5 * s, 384 - 13 * s, hx - 9 * s, 384 - 22 * s, 22, HOOD[1]); R(g, hx - 10.4 * s, 384 - 25 * s, 20, 20, '#4a3a2c'); if (t > snap) pop(g, hx - 9.4 * s, 384 - 28.6 * s, 3); } }
  if (d < 0.2) fade(g, 1 - d / 0.2);
}
export const paintBigContacts = bigFilm((g, t, o) => { // o.variant.flag : le pays du port
  const f = landOf(o.variant?.flag || o.flag);
  if (t < ME.bar) { const w = smooth(span(t, 0, 2.3)), x = 250 + w * 262; mooredAbroad(g, t, o, f); tavern(g, t, f, smooth(span(t, 0.9, 1.3))); inDoor(g, x, (y, q, X) => captain(g, X, y, 4.4 * q, { step: step(t, true, 7) })); snowing(g, t, f); cut(g, t, ME.bar); return void frame(g, 0.5); }
  if (t >= ME.hall) { hangar(g, t, f); cut(g, t, ME.hall); return void frame(g, 0.6); }
  if (t >= ME.close) { hoodShot(g, t, t - ME.close, ME.flare - ME.close, [[70, 74, 40, '#ff6fae'], [532, 66, 46, lampOf(f)], [566, 196, 30, '#8ac0ff'], [30, 210, 24, lampOf(f)]], () => cardOf(g, t)); cut(g, t, ME.close, ME.hall); return void frame(g, 0.6); }
  const hush = t > ME.nod, z = smooth(span(t, ME.zoom, ME.close + 0.1)), Z = 1 + z * 2.1, glow = 0.5 * Math.max(0, Math.sin((t - 5) * 2.4)) * (t > 5 ? 1 : 0), a = smooth(span(t, 2, 3)), x = 74 + a * 304;
  g.save(); g.translate(300, 168); g.scale(Z, Z); g.translate(-300 + z * 82, -168 - z * 12); barRoom(g, t, f, clamp01(Math.max(0, 1 - Math.abs(t - 2.1) / 0.6) * 1.8), hush); cornered(g, t, glow);
  if (z < 0.9) { captain(g, x, 316, 5, { step: step(t, a < 1, 7), arms: [0.3, 0.3] }); eyes(g, x, 316, 5, t > ME.turn ? -1 : 1, 0); } g.restore();
  if (z > 0) { g.save(); g.globalAlpha = 0.4 * z; R(g, 0, 0, GW, GH, '#020104'); g.restore(); } cut(g, t, ME.bar, ME.close); frame(g, 0.55 + z * 0.1);
});

// ---------- La proposition discrète : le réverbère clignote, et il est là. Un colis à passer : le capitaine le regarde, puis vous regarde ----------
const OF = { stop: 1.6, off: 1.75, on: 2.5, turn: 2.85, zoom: 3.3, close: 4.1, flare: 4.7, show: 5.5, box: 5.7, side: 6.9, us: 8.3, end: 10 };
export const stood = (g, t, x, y, s, lit, hold) => { // debout, la capuche sur les yeux, la pipe ; hold : le colis au bout du bras, ou ce qu'il tient
  const P = (a, b, w, h, c) => R(g, x + a * s, y + b * s, w * s, h * s, c); oval(g, x + 2, y + 2, 8 * s, 1.4 * s, '#14141c');
  for (let j = 0; j < 16 * s; j++) { const w = (5.2 + j / s * 0.14) * s; R(g, x - w, y - 17 * s + j, w * 2, 1, HOOD[1]); R(g, x - w, y - 17 * s + j, 2.4 * s, 1, HOOD[2]); if (lit) R(g, x + w - 1.6 * s, y - 17 * s + j, 1.6 * s, 1, HOOD[0]); } for (let i = 0; i < 5; i++) P(-4.4 + i * 2.1, -12 + (i % 2) * 2, 0.4, 10.6 - (i % 2) * 2, HOOD[2]); P(-2.6, -1.2, 2.4, 1.2, '#0c0a0a'); P(0.6, -1.2, 2.4, 1.2, '#0c0a0a');
  P(-4, -25, 9, 9, HOOD[1]); P(-3, -26.4, 7, 2, HOOD[1]); P(-1.4, -27.6, 4, 1.6, HOOD[1]); if (lit) { P(3.8, -25, 1.2, 9, HOOD[0]); P(2.8, -26.4, 1.2, 1.4, HOOD[0]); } P(-2.8, -24, 6, 7.4, '#040305'); P(-2.2, -19.4, 4, 2.6, '#3a2a20'); P(-1.8, -21.6, 1.4, 0.7, '#c8b48c'); P(0.8, -21.6, 1.4, 0.7, '#e8eef0');
  arm(g, x + 4 * s, y - 14.6 * s, x + 5.8 * s, y - 17.4 * s, 2.8 * s, HOOD[0], SKINS[4]); P(1, -18.6, 4.4, 0.6, '#2a1a12'); P(5, -19.8, 1.9, 2.2, '#2a1a12'); P(5.2, -20, 1.5, 0.7, Math.sin(t * 4) > -0.2 ? '#ff8a3a' : '#c84c1c'); shine(g, x + 6 * s, y - 19.6 * s, 26, 20, EMBER, 0.55); steam(g, t, x + 6 * s, y - 21 * s, { n: 6, rise: 54, drift: 6, r0: 1, r1: 7, c: '#6c6874', k: 0.6 });
  if (hold) { hold = hold === true ? parcel : hold; hold(g, x - 9.6 * s, y - 11 * s, 0.62 * s); arm(g, x - 4 * s, y - 14 * s, x - 8.4 * s, y - 10.6 * s, 3 * s, HOOD[0], SKINS[4]); }
};
// Le passeur et le colis de l'offre, sur le quai. GY : où il est posé. Un gros colis écarte les deux hommes (`room`), et ce qui est par terre
// se peint devant eux ; le tapis passe derrière la tête, sur l'épaule. pat : il tape dessus, du plat de la main (de combien elle se lève).
const GY = 321, roomFor = (b, way) => (way === 'ground' ? Math.max(0, b.w - 64) / 2 : 0);
const onBack = (b) => 12 + Math.max(0, 110 - b.w) / 2; // un petit tapis dépasse quand même de la capuche
const spotOf = (b) => 323 + Math.min(8, Math.max(0, 70 - b.w) / 3);
const restOn = (g, sx, sy, hx, top, w, c, skin) => { const hy = top - w * 0.4, ex = sx + (hx - sx) * 0.55, ey = Math.min(sy + (hy - sy) * 0.4, top - w * 0.6); beam(g, sx, sy, ex, ey, w, c); beam(g, ex, ey, hx, hy, w * 0.86, c); R(g, hx - w * 0.42, top - w * 0.8, w * 0.84, w * 0.84, skin); }; // la main posée à plat sur le couvercle
const inHand = (b) => (q, X, Y) => paintGoods(q, b, X, Y - 2);
const lays = (g, x, way, X, b, pat = 0) => { const s = 5.4, y = 312; if (way === 'shoulder') arm(g, x - 4 * s, y - 13 * s, x - 8 * s, y - 16.6 * s, 3 * s, HOOD[0], SKINS[4]); else if (way === 'ground') restOn(g, x - 4 * s, y - 14 * s, Math.min(X + (b.grip ? 5 : b.w * 0.3), x - 7.4 * s), GY - b.h - pat, 3 * s, HOOD[0], SKINS[4]); }; // le bras du passeur, sur ce qui est à lui
const lampQuay = (g, t, o, off) => { // le quai de nuit et son réverbère, qui s'éteint quand il arrive
  darkQuay(g, t, 256, { hz: 164, moon: [92, 46] }); const v = vessel(o, 0, 420), wl = 246; sail(g, v, 236, wl, { img: nightShip(v) }); mirror(g, t, wl, 257, { a: 0.3 }); if (v.bridge) shine(g, 236 + v.bridge.x, wl + v.bridge.y + 20, 44, 34, '#ffc870', 0.7); streetLamp(g, 470, 276, 226, off ? 0 : 1);
};
export const paintBigOffer = bigFilm((g, t, o) => {
  const look = o.parcel, way = wayOf(look), b = way && goods(look), room = b ? roomFor(b, way) : 0;
  if (t < OF.close || t >= OF.side || (way === 'ground' && t >= OF.show)) {
    const shown = t >= OF.show && t < OF.side && way === 'ground'; // le colis par terre, de près : il tape dessus
    const back = t >= OF.side, z = smooth(span(t, OF.zoom, OF.close + 0.1)), Z = shown ? 2.5 + (t - OF.show) * 0.12 : back ? 1.7 : 1 + z * 1.5, fx = shown ? spotOf(b) + 8 : back ? 322 : 300 + z * (78 + room), fy = shown ? Math.min(GY - b.h * 0.62, GH - 170 / Z) : back ? 233 : 168 + z * 46, dark1 = (t > OF.off && t < OF.off + 0.12) || (t > OF.off + 0.24 && t < OF.on), w = smooth(span(t, 0, OF.stop)), x = 40 + w * (226 - room), jump = t > OF.turn ? Math.sin(clamp01((t - OF.turn) / 0.32) * Math.PI) * 13 : 0, y = 314 - jump, us = t > OF.us;
    g.save(); g.translate(300, 168); g.scale(Z, Z); g.translate(-fx, -fy);
    lampQuay(g, t, o, dark1); if (t < OF.on) perched(g, 540, 288, 2.6, { d: -1 });
    const X = b ? spotOf(b) : 0, him = 386 + room, pat = shown && t < OF.show + 0.95 ? Math.abs(Math.sin((t - OF.show) * 7)) * 9 : 0;
    if (t > OF.on) { if (way === 'shoulder') paintGoods(g, b, him - onBack(b), 222); stood(g, t, him, 312, 5.4, true, back && (way ? way === 'hand' && inHand(b) : true)); if (way === 'shoulder') lays(g, him, way); }
    captain(g, x, y, 5, { step: step(t, w < 1, 7), arms: t > OF.turn && t < OF.turn + 0.5 ? [0.9, 0.9] : [0.2, 0.2] }); if (back && !us && t > OF.us - 0.12) shutEyes(g, x, y, 5, SKINS[2]); else eyes(g, x, y, 5, us || (t > OF.off && t < OF.turn) ? 0 : 1, us ? 0 : back || shown ? 0.9 : t > OF.off && t < OF.turn ? -1 : 0); if (t > OF.on && way === 'ground') { setDown(g, b, X, GY); lays(g, him, way, X, b, pat); } // le colis, puis vous
    if (t > OF.turn && !us) { wet(g, t, x + 20, 214 - jump, 0.6, 3); if (t < OF.turn + 0.7) pop(g, x, 158 - jump, 3); }
    if (dark1) { g.globalAlpha = 0.72; R(g, 0, 0, GW, GH, '#04060e'); g.globalAlpha = 1; } g.restore(); cut(g, t, OF.close, OF.side, ...(way === 'ground' ? [OF.show] : [])); return void frame(g, back || shown ? 0.55 : 0.5 + z * 0.1);
  }
  hoodShot(g, t, t - OF.close, OF.flare - OF.close, [[62, 60, 44, '#ffc868'], [536, 88, 30, '#8ac0ff'], [570, 40, 22, '#ffc868'], [26, 178, 22, '#a8b8e8']], () => { // il sort le colis de son manteau, et le tient devant vous
    if (way && way !== 'hand') return; const q = smooth(span(t, OF.box - 0.5, OF.box)), X = 196, Y = 306 + (1 - q) * 130 + Math.sin(t * 1.6) * 1.5; if (q <= 0) return; beam(g, 60, 420 + (1 - q) * 130, X - 30, Y + 22, 52, HOOD[0]); beam(g, 78, 420 + (1 - q) * 130, X - 14, Y + 26, 12, HOOD[1]); R(g, X - 44, Y - 6, 88, 26, '#3a2c20'); if (look) { const c = goods(look, 20); paintGoods(g, c, X, Y); } else parcel(g, X, Y, 11.4); shine(g, X + 40, Y - 46, 90, 60, '#ff9a50', 0.16 * q); R(g, X - 74, Y - 40, 22, 52, '#4a3a2c'); R(g, X - 60, Y - 44, 18, 16, SKINS[4]); for (let i = 0; i < 4; i++) { R(g, X - 38 + i * 19, Y - 8, 16, 20, '#4a3a2c'); R(g, X - 38 + i * 19, Y - 14, 16, 9, SKINS[4]); } // la mitaine : le pouce, les doigts
  }, 0.35, way === 'shoulder' && ((q) => { const c = goods(look, 15); paintGoods(q, c, 20 + c.w / 2, 258); })); cut(g, t, OF.close, OF.side, ...(way === 'ground' ? [OF.show] : [])); frame(g, 0.55);
});

// ---------- Le colis remis : le même quai, le même réverbère. La lumière saute, il est là ; elle saute encore, il ne reste qu'une mouette, et sa pipe ----------
const PA = { look: 0.5, off: 1.2, on: 1.85, give: 2.25, took: 2.75, zoom: 2.85, close: 3.5, flare: 3.9, pay: 4.6, side: 5.8, got: 6.3, out: 6.8, back: 7.55, us: 8.7, end: 9.8 };
const SMOKE = { n: 6, rise: 54, drift: 6, r0: 1, r1: 7, c: '#8c8894', k: 0.6 };
export const paintBigPaidHood = bigFilm((g, t, o) => {
  if (t >= PA.close && t < PA.side) {
    hoodShot(g, t, t - PA.close, PA.flare - PA.close, [[62, 60, 44, '#ffc868'], [536, 88, 30, '#8ac0ff'], [570, 40, 22, '#ffc868'], [26, 178, 22, '#a8b8e8']], () => { // l'enveloppe, tenue devant vous
      const q = smooth(span(t, PA.pay - 0.5, PA.pay)), X = 176, Y = 282 + (1 - q) * 150 + Math.sin(t * 1.6) * 1.5; if (q <= 0) return; beam(g, 50, 410 + (1 - q) * 130, X - 40, Y + 30, 52, HOOD[0]); beam(g, 68, 410 + (1 - q) * 130, X - 24, Y + 34, 12, HOOD[1]);
      kraft(g, X, Y, 9.5, 1.7); shine(g, X, Y - 50, 90, 60, '#ffb060', 0.14 * q); R(g, X - 72, Y - 6, 24, 44, '#4a3a2c'); R(g, X - 60, Y - 4, 22, 14, SKINS[4]); for (let i = 0; i < 4; i++) { R(g, X - 40 + i * 19, Y + 28, 16, 20, '#4a3a2c'); R(g, X - 40 + i * 19, Y + 20, 16, 10, SKINS[4]); }
    }, 0.35); cut(g, t, PA.close, PA.side); return void frame(g, 0.55);
  }
  const pk = o.parcel, way = wayOf(pk), b = way && goods(pk), room = b ? roomFor(b, way) : 0;
  const back = t >= PA.side, z = smooth(span(t, PA.zoom, PA.close + 0.1)), Z = back ? 1.7 : 1 + z * 1.5, fx = back ? 322 : 300 + z * (78 + room), fy = back ? 233 : 168 + z * 46, x = 266 - room, y = 314, him = 386 + room, bird = t > PA.back, us = t > PA.us;
  const off = (t > PA.off && t < PA.off + 0.12) || (t > PA.off + 0.24 && t < PA.on) || (t > PA.out && t < PA.back), here = t > PA.on && t < PA.out, give = smooth(span(t, PA.give, PA.took)), got = smooth(span(t, PA.got - 0.35, PA.got));
  g.save(); g.translate(300, 168); g.scale(Z, Z); g.translate(-fx, -fy); lampQuay(g, t, o, off); if (t < PA.on) perched(g, 540, 288, 2.6, { d: -1 });
  // un gros colis glisse par terre jusqu'à lui ; le tapis passe d'une épaule à l'autre
  const mine = !bird && !(back && t > PA.out), slid = way === 'ground' ? spotOf(b) - (1 - give) * 16 : 0, pays = back && got < 1;
  if (way === 'shoulder' && mine) paintGoods(g, b, x + 8 + give * (him - onBack(b) - x - 8), 231 - give * 9);
  if (here) stood(g, t, him, 312, 5.4, true, !back ? (way && way !== 'hand' ? false : t > PA.took ? (way ? inHand(b) : true) : t > PA.give ? () => {} : false) : got <= 0 ? (q, X, Y, s) => kraft(q, X, Y - 3 * s, 0.86 * s) : got < 1 ? () => {} : false);
  // la mouette a pris sa place, et sa pipe : le tuyau au bec, le fourneau qui fume
  const gull = (q) => { perched(q, 392, 312, 3.3, { d: -1, blink: t % 2.6 > 2.45 }); const X = 361, Y = 278; R(q, X - 14, Y, 16, 2, '#2a1a12'); R(q, X - 20, Y - 5, 8, 9, '#2a1a12'); R(q, X - 20, Y - 5, 2, 9, '#5a3622'); R(q, X - 19, Y - 7, 6, 3, Math.sin(t * 4) > -0.2 ? '#ff8a3a' : '#c84c1c'); shine(q, X - 16, Y - 6, 26, 20, EMBER, 0.55); steam(q, t, X - 16, Y - 10, SMOKE); };
  if (bird) gull(g);
  const free = give >= 1 && got <= 0, look = t < PA.look ? -1 : t < PA.off ? 1 : t < PA.on ? 0 : us ? 0 : 1; // il cherche à gauche, à droite ; la lumière revenue, il a déjà le bras tendu : il connaît
  captain(g, x, y, 5, { arms: [0.2, free ? 0.2 : null] }); if (way === 'ground' && mine) setDown(g, b, slid, GY); if (here && t > PA.give && !pays) lays(g, him, way, slid, b); if (us ? t < PA.us + 0.12 : t > PA.side && t % 3 > 2.88) shutEyes(g, x, y, 5, SKINS[2]); else eyes(g, x, y, 5, look, bird && !us ? 0.8 : back && !us ? 0.9 : 0);
  if (!free && way && got <= 0) { // ce qu'il apporte : la main dessus, le tapis à l'épaule, le cadeau sur la paume
    if (way === 'ground') restOn(g, x + 20, y - 73, Math.max(slid - (b.grip ? 7 : b.w * 0.3), x + 36), GY - b.h, 14, '#2c4270', SKINS[2]); else if (way === 'shoulder') arm(g, x + 20, y - 68, x + 38, 233, 14, '#2c4270', SKINS[2]); else { const from = Math.max(298, 280 + b.w / 2), hx = from + give * (334 - from), hy = 254 - give * 3; paintGoods(g, b, hx, hy); arm(g, x + 20, y - 73, hx - b.w * 0.28, hy + 4, 14, '#2c4270', SKINS[2]); }
  } else if (!free) { const hx = got > 0 ? 334 - got * 36 : 292 + give * 42, hy = got > 0 ? 246 - got * 4 : 256 - give * 3; if (got > 0) kraft(g, hx, hy - 7, 2.9); else parcel(g, hx, hy, 3.35); arm(g, x + 4 * 5, y - 14.6 * 5, hx - 14, hy - 5 + (got > 0 ? 4 : 0), 14, '#2c4270', SKINS[2]); if (bird && !us) glints(g, t, hx, hy - 16, 24, 3); }
  if (off) { g.globalAlpha = 0.76; R(g, 0, 0, GW, GH, '#04060e'); g.globalAlpha = 1; // dans le noir, sa braise : elle arrive avec lui, et descend à hauteur de mouette
    const a = t < PA.on ? span(t, PA.off + 0.36, PA.off + 0.46) : 1, k = t < PA.on ? 0 : smooth(span(t, PA.out + 0.25, PA.back - 0.1)), ex = 419 + room - k * (74 + room), ey = 205 + k * 67; if (a > 0) { R(g, ex, ey, 6, 4, EMBER); shine(g, ex + 3, ey + 2, 30, 24, EMBER, 0.8); } }
  if (bird && t < PA.back + 0.6) pop(g, x, 158, 3); g.restore(); cut(g, t, PA.close, PA.side); frame(g, back ? 0.55 : 0.5 + z * 0.1);
});
