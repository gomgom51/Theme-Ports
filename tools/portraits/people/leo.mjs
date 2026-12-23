// Leo Kwan, « le Blouson ».
import { Pix } from '../../../web/js/ui/advisorkit.js';
import { poly, blob, box, or, shape, flat, rect, put, stroke, ribbon, bands, backdrop, ink } from '../../../web/js/ui/flatkit.js';
import { celPaint } from '../cel.mjs';
import { eyes, brows, noseAt, mouthAt, head, torso, down } from '../face.mjs';

const SK = ['#6e3a22', '#c08254', '#eab488', '#ffd8b0'], HAIR = ['#14141c', '#34363f', '#5c606c', '#aab0bc'], LE = ['#060609', '#1a1c24', '#30343f', '#747c90'],
  GO = ['#6e4408', '#c8881c', '#ffc93c', '#fff2a8'];
const MOUTH = { rest: 'grin', close: 'smile', half: 'half', open: 'open', oh: 'oh' };
export function leo(st = {}) {
  const p = new Pix(), dy = st.dy || 0, D = down(dy), s = -1;
  // scène : le record battu en barres, la coupe d'or
  bands(p, ['#2a4a9c', '#20397e', '#182b64'], [30, 58], (x, y) => y + Math.hypot(x - 14, y) * 0.2);
  for (let x = 7; x < 80; x += 12) rect(p, x, 0, x + 1, 80, '#1b3070'); for (let y = 10; y < 80; y += 12) rect(p, 0, y, 80, y + 1, '#1b3070');
  for (const [x, t, c, l] of [[1, 50, '#3f8ce0', '#7cb8f8'], [7, 43, '#3f8ce0', '#7cb8f8'], [13, 36, '#3f8ce0', '#7cb8f8'], [19, 18, '#ffc93c', '#fff2a8']]) {
    rect(p, x, t, x + 5, 66, c); rect(p, x, t, x + 1, 66, l); rect(p, x, t, x + 5, t + 1, l);
  }
  for (let x = 0; x < 30; x += 4) rect(p, x, 29, x + 2, 30, '#ff6a5a');
  put(p, 19, 9, ['..Y..', '..Y..', 'YYYYY', '..Y..', '..Y..'], { Y: '#fff2a8' });
  const cup = blob([[59, 12], [77, 12], [76, 22], [70, 30], [66, 30], [60, 22]]);
  for (const q of [[[60, 15, 1.1], [54.5, 15, 1.1], [56, 22, 1.1], [62, 25, 1.1]], [[76, 15, 1.1], [81, 15, 1.1], [80, 22, 1.1], [74, 25, 1.1]]]) stroke(p, q, GO[1]);
  shape(p, cup, GO, { sh: [4, 0], hi: [-3, 0] }); shape(p, or(box(66, 29, 70, 38), box(62, 37, 74, 41)), GO, { sh: [2, 0] }); backdrop(p);
  const C = [41.5, 31 + dy, 0], H = head({ jaw: 0.95, chinW: 1.05, w: 0.97, low: 9.7, cx: 1.8, cr: 2.4, brow: 1.4, nose: { b: 1.1, t: 1.7, w: 1.8 }, lips: 0.8,
    chinY: -0.2 }, C, -0.33, 0.08, 0.05), P = H.P;
  const R = celPaint(p, [{ sdf: H.sdf }, { sdf: torso([[42, 44, -6], [42, 62, -9], 6.4, 7], [41, 83, -10, 34, 25, 13], 5) }], [{ ramp: SK, lo: 0.4, hi: 0.985 }, {
    ramp: LE, lo: 0.42, hi: 0.93 }], { castFrom: 1 });
  // cou, tee noir, blouson de cuir : revers, fermeture, reflets
  flat(p, poly([[34, 46], [51, 46], [50, 60], [36, 60]]), (x, y) => (R.I[y * 80 + x] === 1 ? (y < 55 + dy ? SK[1] : SK[2]) : null));
  shape(p, poly([[33, 57], [42, 61], [52, 56.6], [51, 82], [33, 82]]), ['#050508', '#101018', '#1c1c28', '#30303e'], { sh: [3, 0] });
  shape(p, poly([[33.6, 52], [27, 58], [23, 64], [29, 67], [26, 70], [35, 84], [38, 84], [35, 66]]), LE, { sh: [3, 0], hi: [-1.6, -1] });
  shape(p, poly([[52, 52], [58, 58], [62, 64], [56, 67], [59, 70], [50, 84], [47, 84], [50.4, 66]]), [LE[0], LE[1], LE[1], LE[3]], { sh: [0, 0], hi: [1.6, -1] });
  for (let y = 67; y < 80; y++) if (y % 2) { p.set(Math.round(35 + (y - 67) * 0.16), y, '#c4cad8'); p.set(Math.round(50 - (y - 67) * 0.16), y, '#8c94a6'); }
  for (const q of [[[17, 66], [12, 76]], [[20, 63], [23, 62]], [[64, 65], [68, 73]]]) stroke(p, q.map(([x, y]) => [x, y, 0.8]), LE[3]);
  const at = eyes(p, P, s, 'man', { I: '#4a2c18', e: SK[1], s: SK[1] }, st, -2);
  // lunettes fines, cerclage noir
  const F = '#12121a', gy = at.n[1] - 3;
  const lens = (x0, w) => { for (let y = gy; y < gy + 8; y++) for (let x = x0; x < x0 + w; x++) if (x === x0 || x === x0 + w - 1 || y === gy || y === gy + 7) p.set(x, y,
    F); p.set(x0 + w - 3, gy + 1, '#ffffff'); };
  lens(at.n[0] - 5, 12); lens(at.f[0] - 5, 10); rect(p, at.f[0] + 5, gy + 2, at.n[0] - 5, gy + 3, F);
  stroke(p, [[at.n[0] + 7, gy + 1.5, 0.5], [at.n[0] + 13, gy + 1.5, 0.5]], F);
  brows(p, at, s, HAIR[1], [[-4.6, -4.6, 0.6], [-1, -6, 1], [4.4, -4.8, 0.9]], [[-3, -4.8, 0.9], [0.6, -6, 0.9], [3.4, -4.6, 0.5]], st);
  noseAt(p, P, s, SK, { wide: true }); const [mx, my] = mouthAt(p, P, s, MOUTH[st.mouth || 'rest'], { K: '#6a2a1c', U: '#c07058', L: '#d88c70' });
  stroke(p, [[mx + 8, my - 4, 0.5], [mx + 8.6, my - 1, 0.5]], SK[1]);
  put(p, 55, 29 + dy, ['.KKK.', 'KhSSK', 'KSsSK', 'KSsSK', '.KSK.', '..K..'], { K: SK[0], S: SK[2], s: SK[1], h: SK[3] });
  // cheveux poivre et sel, tempes dégagées
  ribbon(p, D([[56, 29, 1.6], [58.6, 22, 3], [56, 13, 4.8], [48, 8, 5.4]]), HAIR, { shine: [[0.3, 0.1, 0, 0.5]] });
  ribbon(p, D([[27, 19, 1], [28.4, 13.4, 3], [34, 8.6, 5], [44, 7, 5.6], [53, 10, 5], [56, 16, 2]]), HAIR, { shine: [[0.3, 0.14, -0.2, 0.4], [0.7, 0.08, 0.1, 0.4]] });
  ribbon(p, D([[28.4, 18, 0.8], [33, 13.4, 2.6], [41, 11.6, 3.4], [49, 13, 3], [54.4, 17.6, 1.4]]), HAIR, { shine: [[0.35, 0.12, 0, 0.5], [0.7, 0.08, 0, 0.5]] });
  stroke(p, [[56.5, 22 + dy, 0.8], [57, 28 + dy, 0.6]], HAIR[3]);
  ink(p, '#0c0a14'); return p;
}
