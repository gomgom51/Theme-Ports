// Hector Lebrun, « le Collectionneur » : lunettes, tee-shirt bleu, un navire en bouteille dans les mains, son bureau du Havre.
import { Pix, mix } from '../../../web/js/ui/advisorkit.js';
import { rect, put, stroke, ribbon, backdrop, ink } from '../../../web/js/ui/flatkit.js';
import { celPaint } from '../cel.mjs';
import { headSDF, rotation, place, proj, ell, cap, smin } from '../sculpt.mjs';

const SK = ['#6e3c3c', '#cf9684', '#f2c6ae', '#ffe2cc'], HAIR = ['#0a0a14', '#161a2a', '#262e48', '#4a5a88'], TEE = ['#0c1e40', '#1c4684', '#2f6cbc', '#5a98e0'];
const MOUTH = { rest: ['.UUUUUUU.', 'KKKKKKKKK', '..LLLLL..'], close: ['.UUUUUUU.', 'KKKKKKKKK', '..LLLLL..'], half: ['.UUUUUU..', '.KKKKKKK.', '.KDDDDDK.',
  '..LLLLL..'], open: ['.UUUUUU..', '.KTTTTTK.', '.KDDDDDK.', '.KDGGGDK.', '..LLLLL..'], oh: ['..UUUU...', '..KDDDK..', '..KDDDK..', '..KDGDK..', '...LLL...'],
  smile: ['K........', '.KUUUUUUK', '..KKKKKK.', '...LLLL..'] };
export function hector(st = {}) {
  const p = new Pix(), dy = st.dy || 0; backdrop(p);
  // cabinet : boiseries en aplats, plus claires vers la fenêtre
  rect(p, 0, 0, 80, 80, (x, y) => (x % 16 === 9 ? '#4a2a1c' : x + y * 0.35 < 62 ? '#7e4c2c' : '#6a3e26')); for (let i = 0; i < p.m.length; i++) p.m[i] = 0;
  rect(p, 0, 0, 25, 47, (x, y) => (y < 11 ? '#8cc4e4' : y < 22 ? '#b4dcee' : y < 33 ? '#e4f0e4' : y < 38 ? '#5aa4bc' : '#3c809c'));
  for (const [x, y, w] of [[2, 7, 8], [4, 6, 4], [15, 13, 8], [17, 12, 4]]) rect(p, x, y, x + w, y + 1, '#ffffff');
  for (const [x, y, w] of [[2, 40, 4], [8, 43, 5], [16, 39, 4], [18, 44, 4]]) rect(p, x, y, x + w, y + 1, '#a4d8e0');
  for (const cx of [3, 9]) rect(p, cx, 17, cx + 1, 34, '#46627e'); rect(p, 0, 17, 12, 18, '#46627e'); rect(p, 2, 23, 11, 24, '#46627e');
  rect(p, 15, 31, 24, 34, (x, y) => ['#d8503c', '#e8b440', '#58a068'][((x / 3) | 0) % 3]); rect(p, 14, 34, 24, 36, '#2c3c58');
  const fr = (x0, y0, x1, y1) => rect(p, x0, y0, x1, y1, (x, y) => (x === x1 - 1 || y === y1 - 1 ? '#b8a488' : '#fbf0dc')); fr(12, 0, 14, 47);
  fr(0, 25, 25, 27); fr(24, 0, 27, 49); fr(0, 46, 28, 49); rect(p, 0, 49, 28, 50, '#3a2016');
  // étagères : trois-mâts sous globe, livres
  for (const y of [33, 53]) { rect(p, 59, y, 80, y + 2, '#b0703a'); rect(p, 59, y + 2, 80, y + 3, '#3a2016'); } rect(p, 62, 31, 79, 33, '#8a5428');
  rect(p, 64, 28, 77, 29, '#fbf0dc'); rect(p, 64, 29, 77, 30, '#4a2418'); rect(p, 65, 30, 76, 31, '#4a2418');
  for (const [mx, t] of [[67, 14], [71, 11], [75, 15]]) {
    rect(p, mx, t, mx + 1, 28, '#4a2418');
    for (let y = t + 2; y < 27; y += 5) rect(p, mx - 1 - (y > t + 4 ? 1 : 0), y, mx + 2, Math.min(27, y + 4), (x) => (x < mx + 1 ? '#fff6e0' : '#dcc8a4'));
  }
  for (let y = 3; y < 31; y++) for (let x = 60; x < 80; x++) { const f = (X, Y) => (Y > 13 ? Math.abs(X - 71) < 9 : ((X - 71) / 9) ** 2 + ((Y - 13) / 9) ** 2 < 1);
    if (f(x + 0.5, y + 0.5) && (!f(x - 0.5, y + 0.5) || !f(x + 1.5, y + 0.5) || !f(x + 0.5, y - 0.5))) p.set(x, y, '#cfe8ec'); }
  [['#a83c30', 3, 38], ['#2f6e90', 3, 40], ['#d0a040', 2, 37], ['#4e8450', 3, 41], ['#a83c30', 2, 39], ['#7c3c5c', 3, 38], ['#2f6e90', 3, 40]].reduce((x, [c, w, t]) => {
    rect(p, x, t, x + w, 53, (X, y) => (y === t + 3 ? '#f4dc90' : X === x + w - 1 ? '#3a2016' : c)); return x + w; }, 61);
  const M = rotation(-0.36, 0.14, 0.06), C = [43.5, 30.5 + dy, 0], s = 1.2, P = proj(C, M, s), D = (q) => q.map(([x, y, r]) => [x, y + dy, r]);
  const h = place(headSDF({ jaw: 0.76, chinW: 0.78, w: 0.94, low: 8.9, cx: 1.8, cr: 2.2, brow: 1.2, nose: { b: 1, t: 1.4, w: 1.5, len: 0.4 }, lips: 0.6, chinY: -2 }), C, M, s);
  const neck = cap([45, 42, -6], [45, 60, -9], 5, 5.8), sh = ell(45, 76, -10, 26, 20.5, 11), body = (x, y, z) => smin(neck(x, y, z), sh(x, y, z), 6);
  const R = celPaint(p, [{ sdf: h }, { sdf: body }], [{ ramp: SK, lo: 0.36, hi: 0.975 }, { ramp: SK, lo: 0.3, hi: 0.975 }], { castFrom: 1 });
  for (let y = 48; y < 80; y++) for (let x = 0; x < 80; x++) { const i = y * 80 + x; if (R.I[i] !== 1) continue; const e = Math.hypot((x + 0.5 - 44) / 8.4,
    (y + 0.5 - 52) / 5.2); if (e < 1) continue; p.set(x, y, e < 1.28 ? TEE[3] : e < 1.4 ? TEE[1] : TEE[R.T[i]], 3); }
  stroke(p, [[57, 79.5, 0.5], [55.4, 72, 0.5]], TEE[1]);
  const [n1, n2] = P(5.1, 0.2, 11.4).map(Math.round), [f1, f2] = P(-5.1, 0.2, 11.4).map(Math.round), [mx, my] = P(-0.2, 10.4, 13.2).map(Math.round), E = { K: '#161018',
    W: '#ffffff', I: '#6a4428', P: '#161018', g: '#ffffff', S: SK[1] };
  // lunettes rectangulaires, verres clairs ; les yeux dedans
  const F = '#3a1c14', gy = n2 - 3, lens = (x0, w) => { for (let y = gy; y < gy + 9; y++) for (let x = x0; x < x0 + w; x++) {
    const e = x === x0 || x === x0 + w - 1 || y === gy || y === gy + 8; p.set(x, y, e ? F : mix(p.get(x, y), '#dff2fa', 0.3)); } };
  lens(n1 - 6, 13); lens(f1 - 4, 10); for (let x = f1 + 6; x < n1 - 6; x++) p.set(x, gy + 2, F); stroke(p, [[n1 + 7, gy + 2.5, 0.5], [n1 + 13, gy + 1.6, 0.5]], F);
  const near = { open: ['.KKKKKKK.', 'KWWIIWWWK', '.WgPPIWW.', '.WIPPIWW.', '..WIIWW..'], half: ['.........', '.KKKKKKK.', 'KWgPPIWWK', '.WIPPIWW.', '..WIIWW..'],
    closed: ['.........', '.........', '.........', 'KKKKKKKKK', '..S...S..'] }, far = { open: ['.KKKKK.', 'KWIIWWK', 'WgPPIW.', 'WIPPIW.', '.WIIW..'], half: ['.......',
    '.KKKKK.', 'KgPPIWK', 'WIPPIW.', '.WIIW..'], closed: ['.......', '.......', '.......', 'KKKKKKK', '..S.S..'] };
  put(p, n1 - 4, gy + 2, near[st.blink || 'open'], E); put(p, f1 - 3, gy + 2, far[st.blink || 'open'], E);
  for (const [x, y] of [[n1 + 4, gy + 1], [n1 + 5, gy + 1], [n1 + 5, gy + 2]]) p.set(x, y, '#ffffff');
  const L = -(st.lift || 0), B = HAIR[1]; stroke(p, [[n1 - 4, gy - 1.6 + L, 0.8], [n1 + 0.6, gy - 3 + L, 0.9], [n1 + 5.6, gy - 1.2 + L, 0.5]], B);
  stroke(p, [[f1 + 3.6, gy - 1.6 + L, 0.8], [f1 + 0.4, gy - 2.8 + L, 0.8], [f1 - 2.4, gy - 1.4 + L, 0.5]], B);
  const [nx, ny] = P(0, 6.4, 15.6).map(Math.round); put(p, nx - 2, ny - 2, ['.h...', 'hh...', 's....', '.KKs.'], { h: SK[3], s: SK[1], K: '#a86454' });
  put(p, mx - 4, my - 2, MOUTH[st.mouth || 'rest'], { K: '#7a3438', U: '#d08478', L: '#e09a8c', T: '#ffffff', D: '#48161e', G: '#c85c5c' });
  // cheveux en bataille : grosses mèches lisibles
  const T = (q, o = {}) => ribbon(p, D(q), HAIR, { ring: false, ...o });
  T([[58, 12, 5], [61, 20, 4.4], [60.5, 27, 2.8], [58, 34, 0.8]]); T([[46, 9, 8], [56, 12, 7], [61, 20, 4]]); T([[52, 7, 6], [59, 10, 4.6], [64, 18, 1]]);
  T([[50, 8, 6.4], [38, 5.6, 5.4], [29, 9.6, 3.6], [24, 16, 0.8]], { shine: [[0.4, 0.13, 0.1, 0.4]] });
  T([[52, 10, 6], [41, 10, 5.6], [32, 15.4, 4], [29, 22.5, 0.8]], { shine: [[0.42, 0.12, 0, 0.4]] });
  T([[54, 11, 5.6], [47, 12, 5], [40, 16.6, 3.6], [36.4, 24, 0.8]], { shine: [[0.45, 0.12, 0, 0.45]] });
  T([[57, 11, 5], [53, 14, 4.4], [48.5, 18.6, 3.2], [45, 25, 0.8]], { shine: [[0.4, 0.1, 0, 0.4]] });
  T([[59, 13, 4.4], [58, 17, 3.6], [56, 21.6, 2.4], [53, 26, 0.7]]);
  T([[47, 5, 3], [43, 2.4, 2], [38, 1.6, 0.6]]); T([[53, 5, 3], [56, 2.4, 1.8], [61, 1.6, 0.6]]);
  ink(p, '#160c14');
  // navire en bouteille, tenu à deux mains
  const x0 = 5, x1 = 37, cy = 68, r = 8.6, G = (x, y) => { const X = x + 0.5, Y = y + 0.5 - cy; if (X < x0 || X > x1 + 12) return 9;
    const rr = X < x0 + 5 ? r * Math.sqrt(1 - ((x0 + 5 - X) / 5.2) ** 2) : X < x1 - 3 ? r : X < x1 + 3 ? r - (X - x1 + 3) * 0.95 : 2.9; return Math.abs(Y) / rr; };
  for (let y = 58; y < 80; y++) for (let x = 0; x < 52; x++) if (G(x, y) <= 1) { const Y = y + 0.5 - cy; p.set(x, y,
    Y > 4.4 && x < x1 ? (Y < 5.4 && x % 5 < 2 ? '#c8f0f0' : '#3c94b4') : '#cdeee4', 5); }
  rect(p, 12, 71, 32, 72, '#fbf0dc'); rect(p, 13, 72, 31, 73, '#b83c30'); rect(p, 14, 73, 30, 74, '#7a2420'); stroke(p, [[31, 70.6, 0.5], [35, 68.6, 0.5]], '#5c2c1c');
  for (const [m, t] of [[16, 63], [21, 61], [26, 63]]) {
    rect(p, m, t, m + 1, 71, '#5c2c1c'); rect(p, m - 1, t + 1, m + 3, t + 4, '#ffffff');
    rect(p, m - 2, t + 5, m + 3, t + 8 > 71 ? 70 : t + 8, '#ffffff');
    rect(p, m + 2, t + 1, m + 3, 70, (x, y) => (y === t + 4 ? p.get(x, y) : '#d4dcd0'));
  }
  for (let y = 57; y < 80; y++) for (let x = 0; x < 52; x++) if (G(x, y) <= 1 && (G(x - 1, y) > 1 || G(x + 1, y) > 1 || G(x, y - 1) > 1 || G(x, y + 1) > 1)) p.set(x, y, '#1c4c58');
  rect(p, 9, 61, 20, 62, '#ffffff'); rect(p, 22, 61, 25, 62, '#ffffff');
  rect(p, 47, 65, 51, 72, (x, y) => (y === 65 || y === 71 || x === 50 ? '#4a2418' : '#c08a50'));
  const fing = (q) => ribbon(p, q, SK, { ring: true, mat: 6, lo: -0.6 });
  fing([[62, 83, 7], [53, 79, 6], [45, 77, 5]]);
  for (const x of [46, 42, 38, 34]) fing([[x + 3, 80, 2.6], [x + 0.4, 75.4, 2.5], [x - 0.6, 70.6, 2.1]]);
  fing([[50, 75, 3], [47.4, 68.6, 2.6], [43, 64.6, 2.1]]);
  fing([[-3, 85, 6], [4, 80, 5.4]]); for (const x of [14.4, 10.4, 6.4]) fing([[x - 2, 82, 2.5], [x, 78, 2.4], [x + 0.8, 73.6, 2]]);
  return p;
}
