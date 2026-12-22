// Grace Hautecœur, « la Grande Dame des quais ».
import { Pix } from '../../../web/js/ui/advisorkit.js';
import { blob, flat, rect, disc, stroke, ribbon, backdrop, ink } from '../../../web/js/ui/flatkit.js';
import { celPaint } from '../cel.mjs';
import { eyes, brows, noseAt, mouthAt, head, torso, down } from '../face.mjs';

const SK = ['#38170e', '#7c4226', '#a8623a', '#d08a56'], HAIR = ['#0c0608', '#24140f', '#40261c', '#7a4c34'], DR = ['#5a0a30', '#b01e5c', '#e63c80', '#ff84ac'],
  GO = ['#6a4a14', '#b88a2c', '#e8c258', '#fff0b4'];
const MOUTH = { rest: 'smile', close: 'smile', half: 'half', open: 'open', oh: 'oh', grin: 'grin' };
export function grace(st = {}) {
  const p = new Pix(), dy = st.dy || 0, D = down(dy), s = 1;
  // salle du conseil : grande carte du monde dans son cadre d'or, boiseries bleues
  rect(p, 0, 0, 80, 80, (x, y) => (y < 58 ? '#2c4c68' : y < 60 ? '#e8c258' : y === 60 ? '#8a6a24' : (x % 20 < 1 || y === 78 || y === 64) ? '#1c3448' : '#264460'));
  rect(p, 2, 3, 78, 54, (x, y) => (x < 4 || y < 5 ? GO[2] : x > 75 || y > 51 ? GO[1] : '#3c9094'));
  rect(p, 4, 5, 76, 52, (x, y) => ((x - 4) % 12 === 0 || (y - 5) % 12 === 0 ? '#54a4a4' : '#3c9094'));
  const LAND = '#ead49c', L2 = '#d4b878';
  for (const q of [[[5, 9], [10, 7], [16, 9], [22, 7], [24, 12], [18, 15], [16, 20], [13, 21], [14, 25], [10, 22], [9, 15]], [[11, 28], [15, 28], [19, 33], [16, 38],
    [13, 47], [11, 46], [11, 38], [8.6, 32]], [[52, 9], [60, 10], [66, 7], [75, 9], [74, 15], [71, 17], [72, 22], [68, 24], [67, 29], [64, 24], [61, 26], [58, 19], [52,
    18]], [[68, 37], [74, 36], [75, 43], [69, 44]]]) {
    const f = blob(q); flat(p, (x, y) => f(x - 1, y - 1) || f(x, y - 1), L2, 0); flat(p, f, LAND, 0);
  }
  for (const [x, y] of [[6, 41], [70, 32], [66, 34]]) rect(p, x, y, x + 2, y + 1, '#ffffff'); backdrop(p);
  const C = [38.5, 32 + dy, 0], H = head({ jaw: 0.84, chinW: 0.76, w: 0.95, low: 9.6, cx: 1.8, cr: 2.4, brow: 1, nose: { b: 1.1, t: 1.7, w: 2 }, lips: 1.3,
    chinY: -0.4 }, C, 0.32, 0.06, -0.06), P = H.P;
  for (const q of [[[30, 14, 9], [22, 26, 8], [20, 40, 8], [21, 52, 6]], [[46, 12, 9], [55, 26, 8], [57, 40, 7.4], [55, 52, 5.4]]]) ribbon(p, D(q), HAIR, { dark: true });
  const R = celPaint(p, [{ sdf: H.sdf }, { sdf: torso([[37.6, 44, -6], [38, 64, -9], 5, 5.8], [39, 82, -10, 25, 20, 11], 7) }], [{ ramp: SK, lo: 0.4, hi: 0.985 }, {
    ramp: SK, lo: 0.32, hi: 0.975 }], { castFrom: 1 });
  const nl = (x) => { const d = Math.abs(x - 39); return d < 10 ? 68 - d * 0.1 : d < 14.6 ? 68 - (d - 10) * 2.1 : 58.6 + (d - 14.6) * 5; };
  for (let y = 52; y < 80; y++) for (let x = 0; x < 80; x++) { const i = y * 80 + x; if (R.I[i] !== 1) continue; const d = y + 0.5 - nl(x + 0.5); if (d < 0) continue;
    p.set(x, y, d < 1 ? DR[0] : x < 32 ? DR[3] : x > 48 ? DR[1] : DR[2], 3); }
  stroke(p, [[33, 80, 0.5], [34, 73, 0.5]], DR[1]); stroke(p, [[44, 80, 0.5], [45, 74, 0.5]], DR[1]);
  const at = eyes(p, P, s, 'fem', { I: '#7a4420', e: '#8a4a5c', s: SK[1], W: '#fffaf0' }, st);
  brows(p, at, s, HAIR[0], [[-5, -4.8, 0.5], [-1.2, -7.2, 0.8], [4, -6, 0.8]], [[-3, -6, 0.8], [0.8, -7.2, 0.7], [3.6, -5, 0.5]], st);
  noseAt(p, P, s, SK, { wide: true }); mouthAt(p, P, s, MOUTH[st.mouth || 'rest'], { K: '#4a1220', U: '#b03454', L: '#d8587a' });
  // carré souple, mèche balayée
  const t = P(3, -19.4, 5); t[1] -= dy;
  ribbon(p, D([[t[0] + 3, t[1] - 0.4, 2.8], [31, 8.4, 6], [23, 17, 6], [19.6, 29, 5.6], [19.4, 41, 5.6], [22.6, 50, 4], [27.4, 53, 1.6]]), HAIR, { shine: [[0.22, 0.09,
    -0.1, 0.5], [0.6, 0.06, -0.2, 0.4]], lines: [[0.2, 0.3, 0.95]] });
  ribbon(p, D([[t[0] + 3, t[1], 2.4], [35, 11.4, 4.4], [28, 17, 4.2], [24.4, 26, 3.2], [24.4, 35, 1.6]]), HAIR, { shine: [[0.4, 0.12, 0, 0.45]] });
  ribbon(p, D([[t[0] + 1, t[1], 2.6], [50, 9.4, 5.2], [57, 18, 5], [59.4, 30, 4.8], [59, 42, 4.8], [55, 50.6, 3.2], [51, 52, 1]]), HAIR, { shine: [[0.26, 0.07, 0, 0.45]], lines: [[0, 0.3, 0.95]] });
  // perles : boucle et collier
  disc(p, 26, 43.5 + dy, 1.9, '#ffffff'); p.set(26, 44 + dy, '#c8c4d4');
  for (let i = 1; i <= 7; i++) {
    const x = 30.4 + i * 2.1, y = 58.4 + Math.sin(i / 8 * Math.PI) * 5;
    rect(p, Math.round(x), Math.round(y), Math.round(x) + 2, Math.round(y) + 2, '#ffffff'); p.set(Math.round(x) + 1, Math.round(y) + 1, '#b8b4c8');
  }
  ink(p, '#140a10'); return p;
}
