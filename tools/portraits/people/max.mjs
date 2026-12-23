// Max Mako, « le Requin » : costume rayé, vieux téléphone de poche ; de sa montre on ne voit que le bracelet (choix du
// propriétaire).
import { Pix, mix } from '../../../web/js/ui/advisorkit.js';
import { backdrop, rect, disc, put, stroke, ribbon, bands, ink } from '../../../web/js/ui/flatkit.js';
import { celPaint } from '../cel.mjs';
import { headSDF, rotation, place, proj, ell, cap, smin } from '../sculpt.mjs';

const SK = ['#7a3a2c', '#d08a68', '#f0b690', '#ffd9b4'], HAIR = ['#5a3412', '#b07a30', '#dcab54', '#f8e09a'], SUIT = ['#0c142c', '#1a2a52', '#28407a', '#3e5ea4'];
const MOUTH = { rest: ['K..........K', '.KUUU..UUUK.', '.KTTTTTTTTK.', '..KTTTTTTK..', '...LLLLLL...'], close: ['K..........K', '.KUUUUUUUUK.', '..KKKKKKKK..',
  '...LLLLLL...'], half: ['............', '.KUUUUUUUUK.', '..KTTTTTTK..', '..KDDDDDDK..', '...LLLLLL...'], open: ['............', '.KUUUUUUUUK.', '.KTTTTTTTTK.',
  '.KDDDDDDDDK.', '..KDGGGGDK..', '...LLLLLL...'], oh: ['............', '....UUUU....', '...KDDDDK...', '...KDDDDK...', '...KDGGDK...', '....LLLL....'] };
export function max(st = {}) {
  const p = new Pix(), dy = st.dy || 0, gy = st.gy || 0;
  bands(p, ['#2c2656', '#4a3268', '#7c4272', '#b8566a', '#e87c56', '#f8ac5c'], [12, 24, 35, 45, 54], (x, y) => y - (x - 40) * 0.12);
  disc(p, 23, 55, 8, '#ffe8a4');
  for (const [x0, t, w, c] of [[0, 52, 6, '#3c2a58'], [15, 60, 7, '#3c2a58'], [24, 50, 6, '#3c2a58'], [58, 34, 8, '#2a2248'], [66, 48, 6, '#332850'], [72, 28, 8, '#2a2248']]) {
    rect(p, x0, t, x0 + w, 80, c);
    for (let y = t + 2; y < 78; y += 3) for (let x = x0 + 1; x < x0 + w - 1; x += 2) if ((x * 7 + y * 5) % 11 > 4) p.set(x, y, '#ffcf78', 0);
  }
  rect(p, 61, 28, 62, 34, '#2a2248'); rect(p, 75, 20, 76, 28, '#2a2248'); backdrop(p);
  const M = rotation(0.34, 0.1, -0.05), C = [41, 29.5 + dy, 0], s = 1.2, P = proj(C, M, s), D = (q) => q.map(([x, y, r]) => [x, y + dy, r]);
  const h = place(headSDF({ jaw: 1.02, chinW: 1.15, w: 0.98, low: 9.2, cx: 1.6, cr: 2, brow: 1.5, nose: { b: 1.1, t: 1.6, w: 1.7, len: 0.4 }, lips: 0.7, chinY: 0 }), C, M, s);
  const neck = cap([40, 42, -6], [41, 60, -9], 7, 7.4), sh = ell(42, 81, -10, 33, 24, 13), body = (x, y, z) => smin(neck(x, y, z), sh(x, y, z), 5);
  const R = celPaint(p, [{ sdf: h }, { sdf: body }], [{ ramp: SK, lo: 0.36, hi: 0.985 }, { ramp: SK, lo: 0.3, hi: 0.985 }], { castFrom: 1 });
  // costume rayé, chemise, cravate
  const inShirt = (x, y) => y > 56 && Math.abs(x - 42.5 - (y - 56) * 0.06) < 7.6 - (y - 56) * 0.27;
  for (let y = 50; y < 80; y++) for (let x = 0; x < 80; x++) { const i = y * 80 + x; if (R.I[i] !== 1) continue; const c = Math.abs(x + 0.5 - 42),
    top = 56.5 + Math.max(0, c - 7) * 0.05; if (y + 0.5 < top - (c > 7 ? 3 : 0)) continue; if (inShirt(x + 0.5, y + 0.5)) p.set(x, y, x > 44 ? '#c4cede' : '#ffffff', 3);
    else { let v = SUIT[R.T[i]]; if ((x + (x < 42 ? (y >> 3) : -(y >> 3)) + 40) % 5 === 0) v = mix(v, '#b8cdf4', 0.42); p.set(x, y, v, 3); } }
  // revers
  const lap = (pts, c) => { for (let y = 50; y < 80; y++) for (let x = 0; x < 80; x++) { let q = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > y + 0.5 !== yj > y + 0.5 && x + 0.5 < (xj - xi) * (y + 0.5 - yi) / (yj - yi) + xi) q = !q; } if (q) p.set(x, y, c, 3); } };
  lap([[33.5, 53], [27, 61], [30.5, 63], [28.5, 65.5], [42, 82], [44, 82], [36, 62]], SUIT[3]);
  lap([[51, 53], [57.5, 61], [54, 63], [56, 65.5], [45, 82], [43.4, 82], [49.6, 62]], SUIT[1]);
  stroke(p, [[33, 53.6, 0.5], [26.8, 61, 0.5], [30.2, 63, 0.5], [28.2, 65.6, 0.5], [41, 81, 0.5]], SUIT[0]);
  stroke(p, [[51.6, 53.6, 0.5], [57.8, 61, 0.5], [54.4, 63, 0.5], [56.4, 65.6, 0.5], [46, 81, 0.5]], SUIT[0]);
  lap([[40, 57], [45.6, 57], [44.8, 61.4], [46.8, 74], [44, 80], [40.6, 74], [41.4, 61.4]], '#1c1a24');
  for (let y = 58; y < 80; y++) for (let x = 38; x < 49; x++) if (p.get(x, y) === '#1c1a24' && (x + y) % 5 < 2) p.set(x, y, '#f6cc3c', 3);
  stroke(p, [[41, 61.6, 0.5], [45, 61.6, 0.5]], '#0c0a12');
  lap([[34, 51], [42.6, 57.4], [38, 63], [33, 55]], '#ffffff'); lap([[51, 51], [43, 57.4], [47.6, 63], [52, 55]], '#d4dcea');
  stroke(p, [[42.4, 57.6, 0.5], [38, 63, 0.5], [33.4, 55.6, 0.5]], '#7484a4');
  stroke(p, [[43.4, 57.6, 0.5], [47.6, 63, 0.5], [51.6, 55.6, 0.5]], '#5c6c8c');
  // traits
  const [n1, n2] = P(-5.1, 0.2, 11.4).map(Math.round), [f1, f2] = P(5.1, 0.2, 11.4).map(Math.round), [mx, my] = P(0.2, 10.2, 13.4).map(Math.round), E = { K: '#3a1a10',
    W: '#ffffff', I: '#2f86d8', P: '#10233c', g: '#ffffff', e: SK[1], s: SK[1] };
  const near = { open: ['.KKKKKKK.', 'KWWIPIWWK', '.WWgPIWW.', '..WIIIW..', '...sss...'], half: ['..eeeee..', 'KKKKKKKKK', '.WWgPIWW.', '..WIIIW..', '...sss...'],
    closed: ['.........', '..eeeee..', '.eeeeeee.', 'KKKKKKKKK', '...sss...'] }, far = { open: ['.KKKKK.', 'KWIPIWK', 'WWgPIW.', '.WIIIW.', '..sss..'], half: ['..eee..',
    'KKKKKKK', 'WWgPIW.', '.WIIIW.', '..sss..'], closed: ['.......', '..eee..', '.eeeee.', 'KKKKKKK', '..sss..'] };
  put(p, n1 - 4, n2 - 2, near[st.blink || 'open'], E); put(p, f1 - 3, f2 - 2, far[st.blink || 'open'], E);
  const L = -(st.lift || 0), B = '#8a5820'; stroke(p, [[n1 - 5, n2 - 4 + L, 0.7], [n1 - 1, n2 - 6.2 + L, 1.1], [n1 + 4.4, n2 - 4.6 + L, 1.1]], B);
  stroke(p, [[f1 - 3.6, f2 - 4.8 + L, 1.1], [f1 + 0.6, f2 - 6.6 + L, 1], [f1 + 3.8, f2 - 4.6 + L, 0.6]], B);
  const [nx, ny] = P(0, 6.4, 15.6).map(Math.round);
  put(p, nx - 3, ny - 5, ['...h..', '...h..', '...hs.', '..hhs.', '..hhss', '.K..ss', '..KKK.'], { h: SK[3], s: SK[1], K: '#a85c44' });
  put(p, mx - 6, my - 3, MOUTH[st.mouth || 'rest'], { K: '#7a2c24', U: '#c8705a', L: '#d88a70', T: '#ffffff', D: '#48141a', G: '#c8565a' });
  stroke(p, [[mx - 8, my - 4, 0.5], [mx - 8.6, my - 1, 0.5]], SK[1]); rect(p, mx - 1, my + 6, mx + 2, my + 7, SK[1]);
  put(p, 23, 29 + dy, ['.KKK..', 'KSSSK.', 'KSssS.', 'KSsSs.', 'KSSsS.', '.KSss.', '.KSSs.', '..KKs.'], { K: '#5c2a20', S: SK[2], s: SK[1] });
  // cheveux plaqués en arrière, raie côté lumière
  const T = (q, o = {}) => ribbon(p, D(q), HAIR, o);
  T([[25, 28, 2], [24, 22, 3.4], [26, 14, 4.6], [31, 9, 5]]); T([[57.6, 21.5, 1], [57.8, 17, 2.4], [56, 12, 4], [50, 8, 5]]);
  T([[31, 15, 3], [36, 8.6, 5.4], [46, 6.4, 5.8], [54.6, 10.4, 4.2], [57.2, 15, 2.4]], { shine: [[0.35, 0.16, -0.2, 0.35]], lines: [[0.35, 0.2, 0.9]] });
  T([[31.5, 17, 1], [36, 12.6, 3], [45, 10.8, 3.6], [53, 13.4, 2.6], [57, 17.6, 0.8]], { shine: [[0.35, 0.14, -0.1, 0.4]] });
  T([[31, 16, 1], [28, 11.6, 3], [24.8, 17, 2.8], [23.6, 25, 1.4]], { shine: [[0.35, 0.1, 0, 0.4]] });
  ink(p, '#180e1c');
  // téléphone des années 80 et sa main
  const X = 6, Y = 33 + gy; rect(p, X + 7, Y - 15, X + 9, Y + 1, '#14161c'); rect(p, X + 7, Y - 15, X + 8, Y, '#6a7080');
  rect(p, X, Y, X + 11, Y + 34, '#14161c'); rect(p, X + 1, Y + 1, X + 10, Y + 33, '#343a48'); rect(p, X + 1, Y + 1, X + 2, Y + 33, '#626a7c');
  rect(p, X + 3, Y + 3, X + 9, Y + 9, '#14161c'); rect(p, X + 3, Y + 3, X + 9, Y + 8, '#a8d08c'); rect(p, X + 4, Y + 5, X + 7, Y + 6, '#3c5c34');
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) p.set(X + 3 + c * 2, Y + 11 + r * 2, '#d4dae6');
  const fing = (q) => ribbon(p, q.map(([x, y, r]) => [x, y + gy, r]), SK, { ring: true, mat: 6, lo: -0.6 });
  fing([[13, 74, 6], [14, 66, 5.6]]); fing([[18, 66, 3.4], [19.6, 58, 2.9], [17.6, 50.4, 2.3]]);
  for (const [y, l] of [[52.5, 12], [57, 13.4], [61.5, 13], [65.8, 11.4]]) fing([[4.4, y + 1, 2.6], [8, y - 0.2, 2.7], [l, y + 0.2, 2.3]]);
  for (let x = 7; x < 20; x++) {
    const k = (x - 7) % 3; rect(p, x, 71 + gy, x + 1, 75 + gy, k === 2 ? '#8a5a14' : x < 9 || x > 17 ? '#b8862a' : k === 0 ? '#ffe890' : '#e8b840');
    p.set(x, 71 + gy, x < 16 ? '#ffe890' : '#e8b840', 6); p.set(x, 74 + gy, '#8a5a14', 6);
  }
  rect(p, 5, 75 + gy, 22, 77 + gy, (x) => (x < 16 ? '#ffffff' : '#c4cede')); rect(p, 5, 77 + gy, 22, 78 + gy, SUIT[0]);
  rect(p, 4, 78 + gy, 23, 80, (x) => (x % 5 === 0 ? '#5a78b8' : SUIT[2]));
  return p;
}
