// Amani Kamau, « la Gardienne » (id akinyi) : chemise de garde, chignon haut, son port et un voilier derrière elle.
import { Pix } from '../../../web/js/ui/advisorkit.js';
import { poly, blob, oval, shape, flat, rect, disc, put, stroke, ribbon, bands, backdrop, ink } from '../../../web/js/ui/flatkit.js';
import { celPaint } from '../cel.mjs';
import { eyes, brows, noseAt, mouthAt, head, torso, down } from '../face.mjs';

const SK = ['#2c120c', '#5c301f', '#864e32', '#b0744a'], HAIR = ['#050306', '#120c10', '#241a20', '#4a3a40'], SH = ['#3e3418', '#8a7a42', '#b8a660', '#dccd8a'],
  LE = ['#1e0e08', '#4a2814', '#7a4822', '#a86e38'];
const MOUTH = { rest: 'calm', close: 'calm', half: 'half', open: 'open', oh: 'oh' };
export function akinyi(st = {}) {
  const p = new Pix(), dy = st.dy || 0, D = down(dy), s = -1;
  // matin sur le vieux port : fort de corail à droite, boutre à gauche
  bands(p, ['#3c86d0', '#5aa2e0', '#84c0ea', '#b4dcf0'], [16, 30, 42]); disc(p, 71, 9, 5, '#fffbe0');
  for (const [x, y, w] of [[4, 8, 12], [8, 7, 6], [50, 6, 9]]) rect(p, x, y, x + w, y + 1, '#d8eefa');
  rect(p, 0, 52, 80, 80, (x, y) => (y < 55 ? '#48c0bc' : y < 63 ? '#2a9ca8' : '#1c7e94'));
  for (const [x, y, w] of [[4, 58, 6], [14, 65, 5], [2, 70, 7], [70, 66, 7], [64, 60, 5]]) rect(p, x, y, x + w, y + 1, '#8ce0d8');
  flat(p, poly([[54, 31], [80, 28], [80, 54], [52, 54]]), (x, y) => (y % 6 === 0 && (x + y) % 7 < 4 ? '#b88648' : x < 57 ? '#e8bc78' : '#d4a05c'), 0);
  for (let x = 54; x < 80; x += 6) rect(p, x, 26, x + 3, 31, '#d4a05c'); for (const x of [62, 72]) rect(p, x, 38, x + 2, 43, '#7a4e28');
  rect(p, 50, 53, 80, 56, '#a07848');
  flat(p, poly([[17, 14], [21, 47], [2, 45]]), (x, y) => (x + (y - 14) * 0.12 > 17.5 ? '#d8c89c' : '#fbf0cc'), 0);
  stroke(p, [[18.5, 12, 0.5], [18.5, 51, 0.5]], '#5c341c'); stroke(p, [[1, 46, 0.5], [18.4, 12, 0.5]], '#5c341c');
  flat(p, poly([[0, 49], [27, 49], [23, 55], [2, 55]]), (x, y) => (y < 51 ? '#fbf0cc' : '#7a4222'), 0); backdrop(p);
  const C = [41, 35 + dy, 0], H = head({ jaw: 0.74, chinW: 0.7, w: 0.93, low: 9.2, cx: 1.6, cr: 2.2, brow: 1.1, nose: { b: 1, t: 1.6, w: 2 }, lips: 1.2, chinY: 0 }, C, -0.32, 0.06, 0.05), P = H.P;
  // chignon et foulard, puis les cheveux tirés en arrière
  shape(p, oval(46, 7 + dy, 8.4, 7), HAIR, { sh: [3, 2] }); put(p, 41, 4 + dy, ['.hh', 'hh.'], { h: HAIR[3] }); 
  ribbon(p, D([[34, 24, 5], [38, 18, 6.4], [47, 16.4, 7], [55, 22, 6], [58, 32, 3.6], [57, 40, 1.4]]), HAIR, { ring: true });
  const R = celPaint(p, [{ sdf: H.sdf }, { sdf: torso([[43, 46, -6], [42, 66, -9], 4.6, 5.2], [41, 83, -10, 27, 21, 12], 7) }], [{ ramp: SK, lo: 0.4, hi: 0.985 }, {
    ramp: SK, lo: 0.3, hi: 0.985 }], { castFrom: 1 });
  // chemise de garde, col ouvert, poches
  const V = (x) => 63 + Math.max(0, 7 - Math.abs(x - 41) * 1.5) * 1.3 - Math.abs(x - 41) * 0.02;
  for (let y = 56; y < 80; y++) for (let x = 0; x < 80; x++) { const i = y * 80 + x; if (R.I[i] === 1 && y + 0.5 > V(x + 0.5) - (Math.abs(x + 0.5 - 41) > 7 ? 4 : 0)) p.set(x, y, SH[R.T[i]], 3); }
  shape(p, poly([[34, 57], [28, 63], [32, 71], [40.5, 73], [37.4, 64]]), SH, { sh: [0, 2] });
  shape(p, poly([[47.6, 57], [54, 63], [50.6, 71], [41.5, 73], [45, 64]]), [SH[0], SH[1], SH[1], SH[2]], { sh: [0, 0] });
  stroke(p, [[41.5, 73, 0.5], [41.5, 80, 0.5]], SH[0]);
  shape(p, poly([[54, 72], [63, 72], [63, 80], [54, 80]]), SH, { sh: [0, 0], ink: SH[0] }); rect(p, 54, 75, 63, 76, SH[0]); 
  // sangle et jumelles
  stroke(p, [[29, 62, 1.1], [25, 72, 1.1], [23, 80, 1.1]], LE[1]); 
  // traits
  const at = eyes(p, P, s, 'fem', { I: '#4a2814', e: '#5a2a24', s: SK[1], W: '#fff8ee' }, st);
  brows(p, at, s, HAIR[0], [[-5, -4.6, 0.5], [-1.4, -7, 0.9], [4, -5.8, 0.9]], [[-3, -5.8, 0.9], [0.8, -7, 0.8], [3.6, -5, 0.5]], st);
  noseAt(p, P, s, SK, { wide: true }); mouthAt(p, P, s, MOUTH[st.mouth || 'rest'], { K: '#3c1210', U: '#a04a40', L: '#c46a5a' });
  // tempes : les cheveux tirés passent devant l'oreille ; pendant de perles
  ribbon(p, D([[30, 18.6, 1.4], [35, 14.8, 3.6], [44, 12.6, 4.6], [53, 15.6, 4.4], [58, 24, 3], [58, 33, 1.6]]), HAIR, {});
  ribbon(p, D([[31, 20, 1], [36, 17.4, 2.6], [44, 16.4, 3.4], [52, 19.6, 3.4], [55.4, 27, 2.6], [55, 33, 1]]), HAIR, { shine: [[0.45, 0.1, -0.1, 0.5]] });
  shape(p, blob([[37.4, 9.6 + dy], [46, 11.6 + dy], [54.6, 9.6 + dy], [55.6, 13 + dy], [46, 15.6 + dy], [36.4, 13 + dy]]), ['#6a1420', '#c03a20', '#ee6a28', '#ffa040'], { sh: [2, 1] });
  for (const x of [40, 44, 48, 52]) put(p, x, (x === 40 || x === 52 ? 11 : 12) + dy, ['.Y', 'Y.'], { Y: '#ffd84a' });
  put(p, 53, 37 + dy, ['.KK.', 'KssK', 'KshK', '.KK.'], { K: SK[0], s: SK[1], h: SK[2] });
  put(p, 53, 42 + dy, ['.Y.', 'RRR', 'YRY', 'RRR', '.B.'], { Y: '#ffe068', R: '#e03a28', B: '#2f86c8' });
  ink(p, '#120a0c');
  shape(p, poly([[14, 72], [22, 70], [24, 80], [12, 80]]), ['#0c0c10', '#1c1e26', '#30343e', '#6a7280'], { sh: [3, 0], hi: [-2, 0] });
  shape(p, poly([[25, 70], [33, 72], [35, 80], [24, 80]]), ['#0c0c10', '#1c1e26', '#30343e', '#6a7280'], { sh: [3, 0], hi: [-2, 0] });
  rect(p, 21, 74, 27, 77, '#0c0c10');
  return p;
}
