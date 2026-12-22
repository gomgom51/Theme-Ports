// Augustin Carène, « le Sommelier », le courtier maritime : un gentleman tiré à quatre épingles (aucune ressemblance voulue avec
// qui que ce soit), melon, cheveux blancs coiffés en arrière, lunettes carrées sombres, moustache de morse, nœud papillon. La
// tenue des scènes du quai : costume gris foncé, col blanc, clochette en laiton (tenue, pas sonnée), serviette brune. Son
// bureau est une cave où dorment des navires en bouteille.
import { Pix, mix } from '../../../web/js/ui/advisorkit.js';
import { poly, blob, oval, box, shape, flat, rect, disc, put, stroke, ribbon, bands, backdrop, ink } from '../../../web/js/ui/flatkit.js';
import { celPaint } from '../cel.mjs';
import { eyes, brows, noseAt, head, torso, down } from '../face.mjs';

const SK = ['#6e342c', '#c98470', '#efb79c', '#ffdcc4'], HAIR = ['#6a5e50', '#b8ac98', '#ece4d4', '#ffffff'], SUIT = ['#101216', '#2a2e35', '#3f454f', '#6a7280'],
  HAT = ['#08080b', '#1c1c22', '#303038', '#5c5c68'], BRASS = ['#5a3a08', '#b07c1c', '#ecb83c', '#fff0a4'], BOW = ['#1c060c', '#4c1626', '#7c2a3e', '#a84c60'],
  WOOD = ['#1c0e06', '#5a3820', '#8a5c34', '#b8824c'], CASE = ['#2c160a', '#5a3418', '#86522a', '#b07a44'];

// Un navire en bouteille couché sur deux cales : side = 1, le goulot à droite.
function bottle(p, x, y, side, hull) {
  const X = (v) => (side > 0 ? x + v : x + 19 - v), at = (a, b, c, d, col) => rect(p, Math.min(X(a), X(c - 1)), y + b, Math.max(X(a), X(c - 1)) + 1, y + d, col);
  at(1, 0, 13, 10, '#1c3a30'); at(0, 1, 14, 9, '#1c3a30'); at(14, 3, 17, 7, '#1c3a30');
  at(1, 1, 13, 9, '#bfe2cc'); at(14, 4, 17, 6, '#bfe2cc'); at(17, 3, 19, 7, '#b07a44');
  at(1, 7, 13, 9, '#3c8494'); at(3, 6, 11, 8, hull); at(4, 2, 6, 6, '#fffaf0'); at(7, 2, 9, 6, '#fffaf0'); at(10, 4, 11, 6, '#e8dcc0');
  at(2, 1, 6, 2, '#ffffff'); at(3, 10, 5, 11, WOOD[1]); at(9, 10, 11, 11, WOOD[1]);
}
function shelf(p, x0, x1, y) { rect(p, x0, y, x1, y + 1, WOOD[3]); rect(p, x0, y + 1, x1, y + 3, WOOD[1]); rect(p, x0, y + 3, x1, y + 4, WOOD[0]); }

export function augustin(st = {}) {
  const p = new Pix(), dy = st.dy || 0, D = down(dy), s = 1;
  // la cave : pierre chaude autour de la bougie, étagères, navires en bouteille, la serviette
  bands(p, ['#a8683c', '#8a5232', '#6c3e2a', '#4e2c22', '#38201c'], [9, 19, 32, 48], (x, y) => Math.hypot(x - 18, y - 14));
  for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) if (y % 9 === 8 || (x + (((y / 9) | 0) % 2) * 8) % 16 === 0) p.set(x, y, mix(p.get(x, y), '#1c0c0c', 0.3));
  shelf(p, 0, 26, 25); shelf(p, 58, 80, 25); shelf(p, 0, 22, 48); shelf(p, 58, 80, 48);
  bottle(p, -5, 14, 1, '#b0342c'); bottle(p, -2, 37, 1, '#2c5c9c'); bottle(p, 61, 14, -1, '#2c5c9c');
  rect(p, 16, 17, 20, 25, '#f8ecd0'); rect(p, 19, 17, 20, 25, '#d0b890'); disc(p, 18, 13.5, 2.4, '#ffc850'); rect(p, 17, 10, 19, 12, '#ffc850');
  rect(p, 17, 13, 19, 16, '#fff8d0');
  shape(p, box(63, 36, 80, 48), CASE, { sh: [0, 3], hi: [0, -2] }); rect(p, 68, 34, 76, 35, CASE[0]); rect(p, 68, 34, 69, 36, CASE[0]); rect(p, 75, 34, 76, 36, CASE[0]);
  rect(p, 70, 40, 74, 43, BRASS[2]); backdrop(p);

  const C = [42, 34 + dy, 0], H = head({ jaw: 1.06, chinW: 1.3, w: 1, low: 10, cx: 2.6, cr: 2.8, brow: 1.7, nose: { b: 1.4, t: 2.1, w: 2.1, len: 0.3 }, lips: 0.4, chinY: 1.4, cheekK: 4 },
    C, 0.3, 0.05, 0), P = H.P;
  const R = celPaint(p, [{ sdf: H.sdf }, { sdf: torso([[41, 48, -6], [41, 64, -9], 7.4, 8], [40.6, 85, -10, 37, 26, 13], 6) }], [{ ramp: SK, lo: 0.42, hi: 0.985 }, { ramp: SUIT, lo: 0.4, hi: 0.95 }],
    { castFrom: 1 });
  // plastron, col cassé, revers, nœud papillon
  flat(p, poly([[32, 50], [52, 50], [51, 58], [33, 58]]), (x, y) => (R.I[y * 80 + x] === 1 ? SK[1] : null));
  shape(p, poly([[33, 56], [51, 56], [48, 72], [43, 82], [38, 72]]), ['#8c94a4', '#c4ccd8', '#f6f6f2', '#ffffff'], { sh: [3, 0] });
  for (const y of [68, 73]) rect(p, 43, y, 45, y + 2, '#8c94a4');
  shape(p, poly([[31.6, 51], [35, 53], [42, 60], [36, 63], [31, 57]]), ['#8c94a4', '#c4ccd8', '#ffffff', '#ffffff'], { sh: [0, 2] });
  shape(p, poly([[53, 51], [50, 53], [44, 60], [49, 63], [53.6, 57]]), ['#8c94a4', '#c4ccd8', '#e0e4ea', '#ffffff'], { sh: [2, 0] });
  shape(p, poly([[31, 55], [25, 61], [30, 64], [27, 67], [41, 84], [43, 82], [35, 66]]), SUIT, { sh: [3, 0], hi: [-1.6, -1] });
  shape(p, poly([[53.6, 55], [60, 60], [56, 64], [59, 67], [46, 84], [43, 82], [50, 66]]), [SUIT[0], SUIT[1], SUIT[1], SUIT[3]], { sh: [0, 0], hi: [1.6, -1] });
  shape(p, blob([[42.4, 61.6], [36, 57.4], [33, 59], [33, 65], [36, 66.6]]), BOW, { sh: [0, 2.4], hi: [-1.4, -1.4] });
  shape(p, blob([[43.6, 61.6], [50, 57.4], [53, 59], [53, 65], [50, 66.6]]), BOW, { sh: [1.6, 2.4], hi: [-1.4, -1.4] });
  shape(p, box(41, 59, 46, 65), BOW, { sh: [2, 2] });

  // cheveux blancs plaqués en arrière, oreille
  ribbon(p, D([[29.4, 20, 2], [26.6, 26, 3.4], [25.6, 33, 3.2], [27, 39, 2]]), HAIR, { shine: [[0.35, 0.2, 0.2, 0.5]], lines: [[-0.3, 0.1, 0.9]] });
  ribbon(p, D([[31.6, 20, 1.4], [30.2, 26, 2.2], [29.6, 32, 1.2]]), HAIR, { shine: [[0.4, 0.3, 0, 0.5]] });
  put(p, 26, 32 + dy, ['.KKK.', 'KhSS.', 'KSsS.', 'KSsS.', 'KSSs.', '.KSs.', '..K..'], { K: SK[0], S: SK[2], s: SK[1], h: SK[3] });

  const at = eyes(p, P, s, 'man', { I: '#4c7ca4', e: SK[1], s: SK[1] }, st, -2);
  noseAt(p, P, s, SK, { wide: true });
  // pommettes et bout du nez rosés : l'amateur de grands crus
  const [cx, cy] = P(-7.6, 5.4, 9).map(Math.round), [nx, ny] = P(0.4, 6.4, 15.4).map(Math.round);
  flat(p, oval(cx, cy + 0.5, 3.6, 1.8), (x, y, c) => mix(c, '#dc5c60', 0.4), 1); flat(p, oval(nx + 0.5, ny - 0.4, 2, 1.6), (x, y, c) => mix(c, '#dc5c60', 0.35), 1);
  // lunettes carrées, épaisses et sombres
  const G = '#14121a', gy = at.n[1] - 4;
  const lens = (x0, w) => { rect(p, x0, gy, x0 + w, gy + 2, G); rect(p, x0, gy + 8, x0 + w, gy + 9, G); rect(p, x0, gy, x0 + 1, gy + 9, G); rect(p, x0 + w - 1, gy, x0 + w, gy + 9, G);
    rect(p, x0 + 1, gy, x0 + 4, gy + 1, '#5c5868'); p.set(x0 + w - 3, gy + 2, '#ffffff'); p.set(x0 + w - 2, gy + 3, '#ffffff'); };
  lens(at.n[0] - 6, 13); lens(at.f[0] - 4, 11); rect(p, at.n[0] + 7, gy + 1, at.f[0] - 4, gy + 3, G); rect(p, at.n[0] - 13, gy + 1, at.n[0] - 6, gy + 3, G);
  brows(p, at, s, HAIR[2], [[-5.4, -5.4, 1.1], [-1, -7, 1.6], [4.6, -5.4, 1.2]], [[-3.4, -5.4, 1.2], [0.4, -6.8, 1.5], [3, -5.8, 0.8]], st);

  // la bouche, sous la moustache qui la couvre à demi
  const [mx, my] = P(0.2, 11.6, 13.2).map(Math.round), m = st.mouth || 'rest', gap = { rest: 0, close: 0, half: 2, open: 4, oh: 4 }[m], wide = m === 'oh' ? 3 : 5;
    if (gap) { rect(p, mx - wide + 1, my + 2, mx + wide, my + 4 + gap, '#4c1820'); if (gap > 2 && m !== 'oh') rect(p, mx - 2, my + 2 + gap, mx + 4, my + 4 + gap, '#c4505a'); }
  rect(p, mx - 3, my + 4 + gap, mx + 4, my + 5 + gap, '#cc8474');
  const lift = gap > 2 ? -1 : 0, M = (q) => q.map(([x, y]) => [mx + 0.5 + x, my + y + lift]);
  shape(p, blob(M([[0, -2.6], [-4.4, -3.2], [-8.2, -1.2], [-10.8, 1.8], [-12, 4.8], [-9.6, 5.8], [-7, 4.8], [-4, 4], [0, 3.4]])), HAIR, { sh: [0.4, 1.8], hi: [-2.6, -2.4], mat: 2 });
  shape(p, blob(M([[0.6, -2.6], [4.2, -3.2], [7.4, -1.2], [9.4, 1.8], [10.2, 4.6], [8.2, 5.4], [6, 4.6], [3.6, 4], [0.6, 3.4]])), HAIR, { sh: [1.6, 1.8], hi: [-1.6, -2], mat: 2 });
  for (const q of [[[-2.4, -0.6], [-6, 0.8], [-9.4, 3.6]], [[3, -0.6], [5.6, 0.8], [8, 3.4]]]) stroke(p, M(q).map(([x, y]) => [x, y, 0.5]), HAIR[1]);

  // chapeau melon : calotte ronde, ruban, bord relevé
  shape(p, blob(D([[27, 19], [26.4, 11], [31, 4], [40, 1.4], [50, 2.2], [57, 7], [59, 13], [58.6, 19], [43, 21]])), HAT, { sh: [6, 3], hi: [-3.4, -2.6] });
  shape(p, poly(D([[26.6, 14], [43, 16.2], [59, 13.6], [59, 19], [43, 22], [27, 19.4]])), [HAT[0], '#4c1626', '#6c2234', '#8c3a4c'], { sh: [8, 0] });
  shape(p, blob(D([[21, 16.6], [25, 18.2], [33, 20.2], [43, 21], [53, 19.8], [61, 17.2], [65, 15.2], [64.4, 18.6], [57, 22.4], [44, 24.2], [31, 23.6], [22.6, 20.6]])),
    HAT, { sh: [3, 1.8], hi: [-1, -1.6] });

  // la clochette au bout du poing
  shape(p, poly([[-4, 70], [6, 62], [14, 68], [8, 84], [-4, 84]]), SUIT, { sh: [3, 2], hi: [-2, -2] });
  shape(p, poly([[5, 62], [10, 59], [16, 65], [12, 69]]), ['#8c94a4', '#c4ccd8', '#ffffff', '#ffffff'], { sh: [2, 1] });
  rect(p, 15, 66, 19, 70, WOOD[0]); rect(p, 16, 66, 18, 70, WOOD[2]);
  shape(p, blob([[17, 68.4], [20.6, 69.6], [22, 74], [25.4, 79], [8.6, 79], [12, 74], [13.4, 69.6]]), BRASS, { sh: [3.4, 0], hi: [-2.4, -1] });
  rect(p, 9, 77, 26, 78, BRASS[1]);
  shape(p, blob([[11, 58], [15, 55.6], [20.6, 56.4], [22.6, 60], [22, 66], [17.6, 68], [12.4, 67], [10.4, 62.6]]), SK, { sh: [2.6, 2], hi: [-1.6, -1.6] });
  for (const y of [59.5, 62.4, 65.2]) stroke(p, [[11.6, y, 0.5], [15, y + 0.5, 0.5], [18, y, 0.5]], SK[0]);
  stroke(p, [[18.6, 57.6, 0.5], [18.8, 61, 0.5]], SK[1]);
  ink(p, '#120808'); return p;
}
