// Petruța Marinescu, « DG », capitaine du port de Constanța : manteau rouge, grand col noir, le quai et les coques derrière elle.
// Un visage de joueuse de poker (demande du propriétaire, 2026-12-22) : le regard droit et ouvert, les sourcils plats, la bouche en
// trait ; tout au plus, sur « Bine. », un coin de bouche qui monte d'un pixel (bouche 'bine').
import { Pix } from '../../../web/js/ui/advisorkit.js';
import { poly, blob, shape, flat, rect, disc, put, stroke, ribbon, bands, backdrop, ink } from '../../../web/js/ui/flatkit.js';
import { celPaint } from '../cel.mjs';
import { eyes, brows, head, torso, down } from '../face.mjs';

const NOSE = ['....hh...', '....hhs..', '....hhs..', '...khhs..', '...hhhss.', '..khhhss.', '.khhhhsss', '.khhhhsKs', '..KKKsKK.'];
const SK = ['#7a4034', '#d4927a', '#f2c2a6', '#ffdfc8'], HAIR = ['#3a2010', '#7a5230', '#a87c4c', '#d4ac74'], CO = ['#3c060c', '#8c1620', '#c4262c', '#ea5648'],
  SC = ['#08080e', '#16161f', '#262632', '#444456'];
// Elle parle du bout des lèvres : ni dents, ni sourire.
const LINE = ['..UUUUUU..', 'KKKKKKKKKK', '..LLLLLL..', '...LLLL...'];
const MOUTH = {
  rest: LINE, close: LINE, bine: ['K.UUUUUU..', '.KKKKKKKKK', '..LLLLLL..', '...LLLL...'],
  half: ['..UUUUUU..', '.KKKKKKKK.', '..DDDDDD..', '..LLLLLL..', '...LLLL...'],
  open: ['..UUUUUU..', '.KKKKKKKK.', '..DDDDDD..', '..DGGGGD..', '..LLLLLL..', '...LLLL...'],
  oh: ['...UUUU...', '..KKKKKK..', '..KDDDDK..', '..KDDDDK..', '...LLLL...'],
};
export function petruta(st = {}) {
  const p = new Pix(), dy = st.dy || 0, D = down(dy), s = -1;
  // quai de Constanța, ciel de nuages ; remorqueur au large à gauche, coque amarrée à droite
  bands(p, ['#a8bccb', '#c0d0da', '#d8e2e6'], [14, 27]);
  for (const [x, y, w] of [[2, 6, 16], [6, 9, 18], [0, 20, 12], [22, 4, 10], [56, 5, 14]]) rect(p, x, y, x + w, y + 2, '#eef2f2');
  rect(p, 0, 40, 80, 80, (x, y) => (y < 43 ? '#7ca4ac' : y < 50 ? '#5c8890' : '#48747e'));
  for (const [x, y, w] of [[2, 46, 6], [14, 49, 6], [4, 53, 8], [18, 44, 4]]) rect(p, x, y, x + w, y + 1, '#a8ccd0');
  rect(p, 3, 38, 16, 40, '#c43428'); rect(p, 4, 40, 15, 41, '#2c2830'); rect(p, 7, 34, 11, 38, '#f4f4ec'); rect(p, 8, 35, 10, 36, '#3a5a6c');
  rect(p, 12, 34, 14, 38, '#2c2830'); rect(p, 12, 35, 14, 36, '#e8b03c');
  flat(p, poly([[52, 20], [80, 17], [80, 62], [56, 62]]), (x, y) => (y > 55 ? '#b0302a' : y > 53 ? '#f0ece0' : x + y * 0.2 < 67 ? '#3c4858' : '#2c3644'), 0);
  stroke(p, [[52, 20, 0.6], [80, 17, 0.6]], '#e8e4d8'); for (const x of [66, 74]) stroke(p, [[x, 24, 0.5], [x - 12, 62, 0.5]], '#d8c088');
  rect(p, 71, 27, 77, 31, '#18202c'); rect(p, 72, 28, 76, 30, '#4a586a');
  rect(p, 0, 62, 80, 80, (x, y) => (y < 64 ? '#d0c4ac' : (y === 71) || (x + (y > 71 ? 8 : 0)) % 17 === 0 ? '#7c7464' : '#a89c86')); backdrop(p);
  const C = [40.5, 32 + dy, 0], H = head({ ears: false, jaw: 0.82, chinW: 0.42, w: 0.96, low: 9.1, cx: 0.9, cr: 1.9, brow: 1, nose: { b: 1, t: 1.5, w: 1.5 }, lips: 0.9,
    chinY: -0.4 }, C, -0.3, 0.08, 0.03), P = H.P;
  for (const q of [[[48, 12, 9], [56, 26, 8], [58, 42, 7.5], [57, 56, 7], [60, 66, 4]], [[36, 12, 8], [28, 26, 6], [26, 42, 5], [24, 56, 4.6], [22, 64, 2]]]) ribbon(p, D(q), HAIR, { dark: true });
  const R = celPaint(p, [{ sdf: H.sdf }, { sdf: torso([[42, 46, -6], [42, 64, -9], 6, 7], [42, 84, -10, 31, 24, 13], 6) }], [{ ramp: SK, lo: 0.4, hi: 0.985 }, {
    ramp: CO, lo: 0.4, hi: 0.95 }], { castFrom: 1 });
  for (let y = 44; y < 60; y++) for (let x = 30; x < 58; x++) if (R.I[y * 80 + x] === 1) p.set(x, y, SC[R.T[y * 80 + x] === 1 ? 0 : 1], 3);
  flat(p, poly([[27, 46], [32, 46], [36, 56], [28, 56]]), (x, y) => (p.m[y * 80 + x] ? null : HAIR[1]));
  flat(p, poly([[47, 38], [60, 38], [58, 56], [47, 56]]), (x, y) => (p.m[y * 80 + x] ? null : HAIR[0]));
  // manteau rouge au col relevé
  shape(p, poly([[28, 54], [22, 60], [20, 66], [27, 70], [35.4, 84], [37, 84], [34, 66], [29.6, 60]]), CO, { sh: [0, 3], hi: [-1.4, -1.4] });
  shape(p, poly([[57, 53], [63, 60], [65, 66], [58, 70], [47, 84], [34, 84], [35, 60], [55, 60]]), [CO[0], CO[1], CO[1], CO[2]], { sh: [0, 0] });
  disc(p, 58, 74, 1.6, SC[0]);
  // écharpe de laine noire : deux tours croisés autour du cou, le bout qui pend du côté gauche
  
  ribbon(p, [[35, 60, 4], [33.6, 68, 4.8], [34.6, 76, 5], [33.4, 86, 5]], SC, { ring: true, shine: [[0.55, 0.3, -0.2, 0.25]], lines: [[-0.42, 0.1, 1], [0, 0.1, 1], [0.42, 0.1, 1]] });
  ribbon(p, [[59, 47, 3], [57, 55, 4.4], [47, 62, 5], [36, 60.6, 4.8], [28, 54, 3.4]], SC, { ring: true, lines: [[-0.3, 0.05, 0.95], [0.3, 0.05, 0.95]] });
  ribbon(p, [[27, 47, 2.6], [30, 53, 3.6], [38, 57, 4], [48, 55, 4.2], [57, 48, 3.4], [60, 43, 2]], SC, { ring: true, shine: [[0.34, 0.2, 0, 0.3]], lines: [[-0.3, 0.05, 0.95], [0.3, 0.05, 0.95]] });
  const at = eyes(p, P, s, 'poker', { I: '#5c8a84', e: '#d09a88', s: SK[1], W: '#fffaf4', K: '#2c1614' }, st);
  brows(p, at, s, '#7a5030', [[-4.4, -5, 0.5], [-1, -5, 0.8], [4, -5, 0.8]], [[-3, -5, 0.8], [0.6, -5, 0.8], [3.2, -5, 0.5]], st);
  // le nez droit, l'arête au jour, le bout rond : un peu plus grand que ceux des autres
  const [nx, ny] = P(0, 6.2, 15.4).map(Math.round);
  put(p, nx - 5, ny - 7, NOSE, { h: SK[3], s: SK[1], k: SK[1], K: '#9a5444' });
   const [mx, my] = P(-0.2, 10, 13.4).map(Math.round);
  put(p, mx - 5, my - 2, MOUTH[st.mouth || 'rest'], { K: '#8a3e38', U: '#cc7a6c', L: '#de9080', D: '#4a1620', G: '#b04c52' });
  p.set(Math.round(at.n[0]) + 1, at.n[1] + 7, '#f6ae96');
  // cheveux lâches, raie sur le côté
  const t = P(3, -19, 5); t[1] -= dy;
  ribbon(p, D([[t[0] + 3, t[1], 2.4], [51, 9, 5.4], [58, 17, 5.4], [60.6, 28, 4.6], [58.4, 40, 4.8], [61, 51, 5.2], [58, 61, 4.4], [60, 69, 1.2]]), HAIR, { shine: [[0.3,
    0.06, 0, 0.45]], lines: [[-0.1, 0.25, 0.95]] });
  ribbon(p, D([[t[0] + 1, t[1] + 1, 1.6], [50, 13, 3.2], [55.4, 20, 3.2], [56, 29, 2.4], [54, 38, 1.8], [55.6, 46, 1]]), HAIR, {});
  ribbon(p, D([[t[0] + 2, t[1], 2.6], [34, 8.4, 4.8], [27, 15, 4.4], [24.4, 25, 3.4], [25.4, 36, 2.8], [23.4, 47, 3.4], [25.6, 57, 3], [23.6, 65, 1]]), HAIR, {
    shine: [[0.18, 0.09, -0.1, 0.45], [0.55, 0.05, 0, 0.4]], lines: [[0.1, 0.2, 0.95]] });
  ribbon(p, D([[t[0] + 1, t[1] + 1, 1.4], [36, 12, 2.6], [30, 17.4, 2.4], [27.6, 24, 1.2]]), HAIR, { shine: [[0.5, 0.14, 0, 0.4]] });
  ink(p, '#1c1014'); return p;
}
