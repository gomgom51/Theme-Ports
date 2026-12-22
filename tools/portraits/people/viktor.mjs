// Viktor Grom, « l'Iceberg » : gilet pare-balles, oreillette, port de nuit sous la neige. Ses sourcils ne bougent jamais.
import { Pix, mix } from '../../../web/js/ui/advisorkit.js';
import { poly, box, shape, flat, rect, put, stroke, bands, backdrop, ink } from '../../../web/js/ui/flatkit.js';
import { celPaint } from '../cel.mjs';
import { eyes, brows, noseAt, head, torso, down } from '../face.mjs';

const SK = ['#5c3a44', '#b4848a', '#e4bcb2', '#fbe2d8'], HAIR = ['#5a4210', '#b8903a', '#e8cc6a', '#fff2b0'], BA = ['#07080c', '#171a20', '#262a33', '#4c5462'],
  VE = ['#0e1014', '#363c46', '#525a68', '#8c96a8'];
const MOUTH = { rest: 'flat', close: 'flat', half: 'flatHalf', open: 'flatOpen', oh: 'flatOpen' };
export function viktor(st = {}) {
  const p = new Pix(), dy = st.dy || 0, D = down(dy), s = 1;
  // port de nuit sous la neige : projecteur, grue, coques sombres
  bands(p, ['#1c3354', '#142844', '#0e1e36'], [26, 48]);
  flat(p, poly([[10, 6], [0, 60], [36, 80], [40, 60]]), (x, y, c) => mix(c, '#7ca4d8', 0.18), 0); rect(p, 5, 3, 15, 9, '#2a3c58');
  rect(p, 6, 4, 14, 8, '#e4f2ff');
  rect(p, 60, 14, 62, 60, '#0a1628'); rect(p, 46, 18, 80, 20, '#0a1628');
  for (let i = 0; i < 16; i++) p.set(62 + i, 14 + Math.round(i * 0.25), '#0a1628'); rect(p, 72, 20, 73, 34, '#0a1628');
  rect(p, 68, 34, 78, 40, '#22405e'); rect(p, 60, 13, 62, 14, '#ff5a48');
  rect(p, 0, 56, 80, 80, '#0a1628'); rect(p, 0, 52, 24, 56, '#122642'); for (const x of [3, 9, 15]) p.set(x, 54, '#ffd070');
  rect(p, 0, 64, 80, 65, '#1a3450'); backdrop(p);
  const C = [39.5, 31.5 + dy, 0], H = head({ jaw: 1.12, chinW: 1.5, w: 0.98, low: 9.4, cx: 2.8, cr: 2.2, brow: 2.2, nose: { b: 1.2, t: 1.6, w: 1.6, len: 0.3 },
    lips: 0.4, chinY: -0.4, cheekK: 3 }, C, 0.24, 0.2, 0), P = H.P;
  const R = celPaint(p, [{ sdf: H.sdf }, { sdf: torso([[39, 42, -6], [39, 60, -9], 8.4, 9], [39.6, 82, -10, 37, 25, 13], 6) }], [{ ramp: SK, lo: 0.46, hi: 0.985 }, {
    ramp: BA, lo: 0.4, hi: 0.95 }], {});
  shape(p, poly([[29, 50], [50, 50], [51, 59], [40, 61], [28, 59]]), BA, { sh: [4, 0] }); stroke(p, [[30, 55, 0.5], [40, 57, 0.5], [50, 55, 0.5]], BA[1]);
  // gilet pare-balles : bretelles, plaque, porte-chargeurs
  shape(p, poly([[23, 58], [30, 57], [32, 67], [24, 68]]), VE, { sh: [2, 0] });
  shape(p, poly([[49, 57], [56, 58], [55.6, 68], [47.6, 67]]), [VE[0], VE[1], VE[1], VE[2]], { sh: [0, 0] });
  shape(p, box(20, 64, 60, 82), VE, { sh: [6, 0], hi: [-2, 0] }); for (const y of [67, 70]) rect(p, 22, y, 58, y + 1, VE[0]);
  for (const x of [22, 31, 40, 49]) { shape(p, box(x, 72, x + 8, 82), [VE[0], VE[1], x > 40 ? VE[1] : VE[2], VE[3]], { sh: [2, 0] }); rect(p, x + 1, 74, x + 7, 75, VE[0]); }
  rect(p, 25, 60, 28, 62, '#f0a83c');
  const at = eyes(p, P, s, 'cold', { I: '#7cd0ff', e: SK[1], s: SK[1], K: '#1a1220', P: '#0e2a44' }, st.blink === 'lid' ? { ...st, blink: 'half' } : st, -2);
  brows(p, at, s, '#a87c28', [[-5.4, -4.6, 0.7], [-1, -4.4, 1.1], [4.6, -1.8, 1.2]], [[-3.8, -1.8, 1.2], [0.4, -4.2, 1.1], [3.8, -4.4, 0.6]], {});
  noseAt(p, P, s, SK, { wide: true }); const [mx, my] = P(0.2, 10.4, 13).map(Math.round), m = MOUTH[st.mouth || 'rest'];
  put(p, mx - 5, my - 2, { flat: ['..........', 'KKKKKKKKKK', '..LLLLLL..'], flatHalf: ['..........', 'KKKKKKKKKK', '.KDDDDDDK.', '..LLLLLL..'], flatOpen: ['..........',
    '.KKKKKKKK.', '.KTTTTTTK.', '.KDDDDDDK.', '..LLLLLL..'] }[m], { K: '#6a3440', L: '#cc948e', T: '#eef0f4', D: '#381018' });
  rect(p, mx - 1, my + 6, mx + 1, my + 9, SK[1]);
  stroke(p, [[at.n[0] - 5, at.n[1] + 8, 0.5], [at.n[0] - 2.5, at.n[1] + 13, 0.5], [at.n[0] - 2, at.n[1] + 18, 0.5]], SK[1]);
  // oreille et oreillette
  put(p, 23, 29 + dy, ['.KKK.', 'KhSS.', 'KSsS.', 'KSsS.', 'KSSs.', '.KSs.', '..K..'], { K: SK[0], S: SK[2], s: SK[1], h: SK[3] });
  rect(p, 25, 33 + dy, 28, 36 + dy, '#0a0a10'); p.set(26, 34 + dy, '#62f0a0');
  stroke(p, [[25.5, 36 + dy, 0.5], [24.5, 44 + dy, 0.5], [28.5, 52, 0.5]], '#0a0a10');
  // brosse blonde, côtés rasés
  shape(p, poly([[25.4, 28 + dy], [24.6, 20 + dy], [27, 13 + dy], [31, 14 + dy], [30, 21 + dy], [28.4, 28 + dy]]), [HAIR[0], HAIR[1], HAIR[1], HAIR[2]], { sh: [0, 0] });
  const sp = [[25, 17]];
  for (let i = 0; i < 9; i++) { const x = 25.6 + i * 3.5; sp.push([x, 5 + (i % 2) * 1.4 + Math.abs(i - 4) * 0.35], [x + 2, 9 + Math.abs(i - 4) * 0.2]); } sp.push([57.4,
    17], [54, 19], [48, 17.4], [38, 17.6], [30, 19]);
  shape(p, poly(sp.map(([x, y]) => [x, y + dy])), HAIR, { sh: [4, 2], hi: [-2, -3] });
  for (let i = 0; i < 8; i++) stroke(p, [[28 + i * 3.6, 10 + dy, 0.5], [28.6 + i * 3.5, 15 + dy, 0.5]], i > 5 ? HAIR[0] : HAIR[1]);
  ink(p, '#07060c');
  for (const [x, y] of [[4, 20], [18, 12], [12, 34], [3, 44], [20, 50], [54, 6], [66, 8], [76, 12], [66, 28], [74, 46], [64, 50], [70, 56], [8, 60], [34, 3], [78, 30],
    [14, 24]]) rect(p, x, y, x + 1 + (x % 3 === 0), y + 1 + (x % 3 === 0), '#eaf4ff');
  return p;
}
