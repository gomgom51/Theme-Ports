// Le prince Zafir, « l'Acheteur » : keffieh, faucon sur le gant, sa ville au soleil couchant.
import { Pix } from '../../../web/js/ui/advisorkit.js';
import { poly, blob, oval, and, shape, flat, rect, disc, put, stroke, bands, backdrop, ink } from '../../../web/js/ui/flatkit.js';
import { celPaint } from '../cel.mjs';
import { eyes, brows, noseAt, mouthAt, head, torso, down } from '../face.mjs';

const SK = ['#5c2a1a', '#a4623e', '#cf8e60', '#efb98a'], CL = ['#5a6478', '#b4c0d2', '#f4f7fb', '#ffffff'], BI = ['#060508', '#16121a', '#262029', '#4a4250'],
  BE = ['#0a0608', '#1a1014', '#2c1c1e', '#4a3230'], GO = ['#6a4410', '#b87f1e', '#f0c040', '#fff0a0'];
const MOUTH = { rest: 'flat', close: 'flat', half: 'half', open: 'open', oh: 'oh' };
export function zafir(st = {}) {
  const p = new Pix(), dy = st.dy || 0, gy = st.gy || 0, D = down(dy), s = 1;
  // mur turquoise étoilé d'or, fenêtre en arc sur le golfe
  bands(p, ['#1f7a78', '#186466', '#124e54'], [40, 78], (x, y) => x * 0.8 + y * 0.3);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const x = 30 + i * 11 + (j % 2) * 5, y = 4 + j * 9; if (x < 80) put(p, x - 1, y - 1, ['.G.', 'G.G', '.G.'], { G: '#c8962c' }); }
  const arch = (x, y) => x > 2 && x < 25 && y > 6 && y < 66 && (y > 18 || Math.hypot(x - 13.5, y - 18) < 11.5);
  flat(p, (x, y) => arch(x - 1, y) || arch(x + 1, y) || arch(x, y + 1) || arch(x, y - 1), '#e8c878', 0);
  flat(p, arch, (x, y) => (y < 20 ? '#f8dca0' : y < 34 ? '#fbe8b8' : y < 45 ? '#fff4d4' : y < 48 ? '#7cc4cc' : '#4aa0b0'), 0);
  disc(p, 11, 38, 4.6, '#ffffff'); for (const [x, y, w] of [[8, 49, 7], [6, 53, 5], [12, 57, 6], [5, 61, 5]]) rect(p, x, y, x + w, y + 1, '#c4eef0');
  backdrop(p);
  const C = [39, 32.5 + dy, 0], H = head({ jaw: 0.94, chinW: 1, w: 0.95, low: 9.6, cx: 1.8, cr: 2.4, brow: 1.8, nose: { b: 1.3, t: 1.9, w: 1.8, len: 0.6 }, lips: 0.7,
    chinY: 0.4 }, C, 0.3, 0.12, -0.03), P = H.P;
  // le voile, derrière
  shape(p, blob([[20, 20 + dy], [24, 8 + dy], [38, 2.6 + dy], [52, 6 + dy], [60, 18 + dy], [60, 36 + dy], [58, 50], [64, 68], [50, 74], [26, 72], [10, 72], [16, 50],
    [19, 36 + dy]]), CL, { sh: [6, 1] });
  const R = celPaint(p, [{ sdf: H.sdf }, { sdf: torso([[39, 44, -6], [40, 64, -9], 6.6, 7], [40, 84, -10, 35, 23, 13], 6) }], [{ ramp: SK, lo: 0.4, hi: 0.985 }, { ramp: BI, lo: 0.45, hi: 0.97 }], {});
  flat(p, poly([[30, 48], [50, 48], [48, 62], [32, 62]]), (x, y) => { const i = y * 80 + x; return R.I[i] === 1 ? (y < 57 ? SK[1] : CL[1]) : null; });
  // tunique blanche, bisht noir bordé d'or
  shape(p, poly([[33, 57], [46.4, 57], [48, 82], [30, 82]]), CL, { sh: [5, 0] }); stroke(p, [[39.6, 62, 0.5], [39.4, 80, 0.5]], CL[1]);
  for (const q of [[[33, 59, 1.7], [29, 70, 1.9], [27, 82, 1.9]], [[46.4, 59, 1.7], [50, 70, 1.9], [51.6, 82, 1.9]]]) {
    stroke(p, q.map(([x, y, r]) => [x, y, r + 0.7]), GO[0]); stroke(p, q, GO[2]); stroke(p, q.map(([x, y]) => [x - 0.6, y, 0.5]), (x, y) => (y % 3 ? GO[3] : GO[1]));
  }
  // barbe courte et nette
  const [mx, my] = P(0.2, 10, 13.4).map(Math.round), fin = (x, y) => { const i = Math.floor(y) * 80 + Math.floor(x); return R.I[i] === 0; };
  const jaw = blob([[24.4, 35 + dy], [27, 42 + dy], [33, 44 + dy], [mx - 6.6, my - 4.4], [mx + 0.4, my - 5.4], [mx + 6.6, my - 3.6], [mx + 9, my - 4], [mx + 7, 56 + dy],
    [38, 58 + dy], [27, 52 + dy], [23, 40 + dy]]);
  shape(p, and(jaw, fin), BE, { sh: [3, 2], line: false }); flat(p, and(oval(mx + 0.2, my + 0.4, 5.6, 2.6), fin), SK[1]);
  const at = eyes(p, P, s, 'cold', { I: '#7a4420', e: SK[1], s: SK[1] }, st, -2);
  brows(p, at, s, BE[0], [[-5.4, -4.4, 0.7], [-1, -5.6, 1.2], [4.4, -3.6, 1.3]], [[-3.8, -3.8, 1.3], [0.6, -5.6, 1.1], [3.6, -4.2, 0.6]], st);
  noseAt(p, P, s, SK, { wide: true }); mouthAt(p, P, s, MOUTH[st.mouth || 'rest'], { K: '#4a1a16', U: '#9a5444', L: '#c07a62' });
  // le voile, devant : pli sur le front, pan gauche sur l'épaule ; agal noir
  shape(p, blob([[22.5, 20 + dy], [27, 8 + dy], [40, 3.4 + dy], [53, 8 + dy], [57.4, 19 + dy], [50, 17.4 + dy], [38, 17 + dy], [29, 20 + dy], [25.6, 28 + dy], [25.4,
    40 + dy], [29, 52 + dy], [31, 62], [25, 76], [11, 74], [15, 58], [18.6, 44 + dy], [19.6, 30 + dy]]), CL, { sh: [3, 1.4] });
  stroke(p, [[21.6, 40 + dy, 0.5], [21.4, 54, 0.5], [18, 70, 0.5]], CL[1]); stroke(p, [[25, 46 + dy, 0.5], [26, 58, 0.5], [22, 73, 0.5]], CL[1]);
  shape(p, blob([[53, 15 + dy], [57.4, 18 + dy], [58.6, 32 + dy], [56.4, 44 + dy], [58, 58], [52, 64], [51.6, 50], [54.4, 36 + dy], [54.4, 24 + dy]]), [CL[0], CL[1], CL[1], CL[2]], { sh: [0, 0] });
  for (const k of [0, 3.4]) {
    const q = [[22.4, 14.6 + k + dy, 1.7], [30, 11.4 + k + dy, 1.8], [40, 10.4 + k + dy, 1.8], [50, 11.8 + k + dy, 1.8], [56.4, 15.6 + k + dy, 1.7]];
    stroke(p, q, '#08060c'); stroke(p, q.slice(0, 3).map(([x, y]) => [x, y - 0.6, 0.5]), '#5a5468');
  }
  ink(p, '#100a12');
  // faucon chaperonné sur le gant
  const fy = gy, FE = ['#141826', '#36405c', '#56648a', '#8c9cc0']; 
  shape(p, blob([[66, 38 + fy], [73, 40 + fy], [77, 50 + fy], [76.6, 62 + fy], [74, 72 + fy], [70, 66 + fy], [63.4, 64 + fy], [60.6, 54 + fy], [62, 44 + fy]]), FE, { sh: [3, 0] });
  shape(p, blob([[63.4, 44 + fy], [68, 46 + fy], [69.4, 55 + fy], [66.4, 63 + fy], [62.4, 60 + fy], [61.4, 51 + fy]]), ['#8a7a68', '#d4c4a8', '#fff4dc', '#ffffff'], { sh: [0, 0], line: false });
  for (const [x, y] of [[63, 49], [66, 51], [64, 54], [67, 56], [64, 59]]) rect(p, x, y + fy, x + 2, y + 1 + fy, '#7a6450');
  shape(p, blob([[60.4, 36 + fy], [63, 31.4 + fy], [68, 30.4 + fy], [72, 34 + fy], [73, 41 + fy], [68, 45 + fy], [62.4, 43.4 + fy]]), FE, { sh: [3, 1] });
  put(p, 56, 34 + fy, ['.....YYYY..', '.KKKYKKKY..', 'KGGYYKwKY..', 'KGgKYKKKY..', 'KgKWKYYY...', '.K.WWKWWW..', '...WWKWWWW.', '....WKWWW..'], { K: '#141826',
    Y: '#ffd23c', G: '#dce4ec', g: '#7c889c', W: '#fff4dc', w: '#ffffff' });
  const GL = ['#2e1408', '#7e4a20', '#b4743a', '#dca45e'];
  shape(p, poly([[67, 65 + fy], [80, 62], [80, 80], [64, 80], [64, 76 + fy]]), GL, { sh: [0, 5], hi: [0, -2] });
  stroke(p, [[70.5, 65 + fy, 0.5], [68.5, 72 + fy, 0.5], [67.5, 79, 0.5]], '#ffd050');
  shape(p, blob([[56, 65 + fy], [62, 63.4 + fy], [68, 65 + fy], [69, 72 + fy], [66, 78 + fy], [58, 78 + fy], [53.6, 74 + fy], [53.4, 68 + fy]]), GL, { sh: [2, 3], hi: [-1.6, -1.6] });
  for (const y of [68, 71, 74]) stroke(p, [[54.6, y + 0.5 + fy, 0.5], [60, y + 0.2 + fy, 0.5]], GL[0]);
  put(p, 61, 62 + fy, ['.YY.YY.', 'YY.YY.Y', 'K.K.K.K'], { Y: '#ffd050', K: '#2e1408' });
  return p;
}
