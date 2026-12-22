// Doña Lucía Ferrer, « la Madrina » : la chef du réseau de l'ombre, sûre de son charme (épaules nues, décolleté en V : choix
// du propriétaire, ne pas la recouvrir). Vue d'un peu plus loin que les autres, une main sur la hanche : sa silhouette se lit
// d'un coup d'œil (demande du propriétaire, 2026-12-22), le jour passe entre les bras et la taille, les cheveux dégagent les épaules.
import { Pix } from '../../../web/js/ui/advisorkit.js';
import { poly, blob, box, shape, flat, rect, disc, put, stroke, ribbon, bands, ink } from '../../../web/js/ui/flatkit.js';
import { celPaint } from '../cel.mjs';
import { headSDF, rotation, place, proj } from '../sculpt.mjs';

const SK = ['#6a2c22', '#c67e58', '#e8aa7e', '#f8cfa2'], HAIR = ['#2c140c', '#5e3319', '#8f582b', '#c98f4c'], TOP = ['#0a0810', '#15121e', '#262236', '#3c3654'],
    STEEL = ['#1a1c2a', '#7c88a0', '#b8c4d4', '#f2f8ff'], GOLD = ['#7a5210', '#c08a24', '#f0c44c', '#fff0a8'];
const MOUTH = { // 11 de large ; T dents, D intérieur, G langue
  grin: ['K.........K.', '.KUUU.UUUK..', '.KTTTTTTTK..', '..KTTTTTK...', '...LLLLL....'],
  close: ['K.........K.', '.KUUU.UUUK..', '..KKKKKKK...', '...LLLLL....'],
  half: ['............', '.KUUU.UUUK..', '.KTTTTTTTK..', '..KDDDDDK...', '...LLLLL....'],
  open: ['............', '.KUUU.UUUK..', '.KTTTTTTTK..', '..KDDDDDK...', '..KDGGGDK...', '...LLLLL....'],
  oh: ['............', '....UUUU....', '...KDDDDK...', '...KDDDDK...', '...KDGGDK...', '....LLLL....'],
};
export function lucia(st = {}) {
  const p = new Pix(), dy = st.dy || 0;
  // coucher de soleil en aplats ; le disque derrière son épaule
  bands(p, ['#3a2058', '#5e2a68', '#93386a', '#c94f60', '#ec7a50', '#f8a858'], [9, 18, 27, 35, 42]);
  disc(p, 67, 42, 8.6, '#ffe6a0'); rect(p, 0, 50, 80, 80, (x, y) => (y < 54 ? '#c8586a' : y < 64 ? '#a8446a' : '#8a3868'));
  for (const [x, y, w] of [[60, 51, 15], [62, 54, 11], [64, 57, 8], [63, 61, 8], [66, 65, 5], [64, 70, 6], [4, 56, 5], [2, 63, 7], [10, 68, 4], [74, 60, 4], [72, 72,
    6]]) rect(p, x, y, x + w, y + 1, x > 55 && x < 70 ? '#ffd28a' : '#e08078');
  rect(p, 0, 45, 19, 51, (x, y) => (x > 18 - (y - 45) ? p.get(x, y) : '#34183c'));
  rect(p, 1, 38, 8, 45, (x, y) => (y === 41 && x % 2 ? '#ffd28a' : '#34183c')); rect(p, 3, 34, 6, 38, '#34183c'); rect(p, 13, 35, 14, 45, '#34183c');
  for (const [dx, up, n] of [[1, 3, 14], [0.8, -2, 12]]) for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(-1 + dx * i),
    y = Math.round(8 - up * t * (1 - t) * 4 + t * t * 9 - up); rect(p, x, y, x + 1, y + 1 + Math.round((1 - t) * 3 + 0.6), '#2a1440'); }
  for (let x = 14; x < 80; x++) p.set(x, Math.round(2 + Math.sin((x - 14) / 66 * Math.PI) * 5), '#2a1440');
  for (let x = 20; x < 80; x += 9) { const y = Math.round(2 + Math.sin((x - 14) / 66 * Math.PI) * 5) + 1; rect(p, x, y, x + 2, y + 2, '#ffe6a0'); }
  const M = rotation(0.34, 0.06, -0.07), C = [38, 26.5 + dy, 0], s = 1.04, P = proj(C, M, s), D = (pts) => pts.map(([x, y, r]) => [x, y + dy * Math.max(0, Math.min(1, (54 - y) / 16)), r]);
  // cheveux, derrière
  for (const q of [[[31, 12, 8], [25, 25, 9], [23, 37, 7.4], [21.6, 46, 5], [21, 52, 2.4]], [[43, 12, 8], [51, 24, 7.6], [53, 36, 6.6], [52, 45, 5], [54, 51, 2]], [[39,
    11, 9], [46, 22, 8], [47, 34, 8], [47, 47, 6.4]], [[32, 34, 7], [31, 48, 6.4]]]) ribbon(p, D(q), HAIR, { dark: true });
  // le bras gauche de l'image pend, l'autre revient sur la hanche ; épaules nues, cou, buste
  shape(p, blob([[20.4, 53.6], [16.6, 57], [14.8, 64], [13.6, 72], [12.6, 84], [18.6, 84], [20.4, 74], [23.4, 66], [26, 58]]), SK, { sh: [2.6, 0], hi: [-1.8, -0.6], mat: 1, line: false });
  shape(p, blob([[57, 53.4], [61, 56], [64.4, 63], [69, 71.6], [70, 75.4], [66.6, 78], [58, 79.6], [51, 82], [50, 77.6], [57, 74.8], [62, 73], [58.4, 67], [54, 59]]),
    [SK[0], SK[1], SK[1], SK[2]], { sh: [0, 0], mat: 1, line: false });
  shape(p, blob([[34.6, 40], [34.4, 47.6], [30, 50.4], [22, 52.4], [18.6, 56], [21, 62], [27, 68], [39, 73], [51, 68], [57, 62], [60, 56], [56, 52.4], [48, 50.2], [44,
    47.6], [44.4, 40]]), SK, { sh: [4, 0.6], hi: [-1.4, -1.6], mat: 1, line: false });
  stroke(p, [[21.6, 57, 0.5], [22.6, 61, 0.5], [24, 64.6, 0.5]], SK[1]); stroke(p, [[57.6, 57.6, 0.5], [57, 61, 0.5], [55.4, 64.4, 0.5]], SK[0]);
  flat(p, poly([[34, 40], [45, 40], [44.6, 47.4], [40, 48.6], [35, 45]]), (x, y) => (p.m[y * 80 + x] === 1 && p.get(x, y) !== SK[0] ? SK[1] : null), 1);
  stroke(p, [[29, 53.6, 0.5], [35.4, 55, 0.5]], SK[1]); stroke(p, [[43.4, 55, 0.5], [50, 53.4, 0.5]], SK[0]);
    // au bord du cadre, un couteau tenu pointe en l'air : on ne voit que la lame et le haut de la garde (demande du propriétaire, 2026-12-22)
  // (lame de couteau, large et cintrée, penchée : droite et debout, elle se lisait comme une bougie ; gy la lève d'un pixel)
  const K = (q) => q.map(([x, y, r]) => [x, y + (st.gy || 0), r]);
  shape(p, poly(K([[6.6, 77], [12.6, 77], [13.4, 86], [7.4, 86]])), TOP, { sh: [2, 0] });
  shape(p, blob(K([[3.7, 52.3], [6.5, 55.8], [9.3, 59], [10.2, 64], [12.2, 78], [5.6, 78.8], [3, 68.6], [1.9, 60.1]]), 6), STEEL, { sh: [0, 0] });
  flat(p, blob(K([[3.9, 54.3], [4.1, 60.8], [5.2, 68.6], [7.4, 78], [5.9, 78.3], [3.9, 68.6], [2.8, 60.1]]), 6), STEEL[3]);
  stroke(p, K([[7, 59.3, 0.5], [8.3, 67.1, 0.5], [9.6, 74.9, 0.5]]), STEEL[1]);
  shape(p, blob(K([[-1, 77.4], [1.6, 75.4], [8.4, 75.8], [14.4, 73], [17, 73.6], [16.4, 77], [9.4, 79.6], [2, 80]])), GOLD, { sh: [0, 2], hi: [0, -1.4] });
  // robe noire à fines bretelles, décolleté en V bordé de dentelle, prise à la taille
  const dress = blob([[23.4, 60], [23, 65], [26, 71], [28.4, 77], [27, 84], [51.6, 84], [50, 77], [52.6, 71], [55.4, 65], [54.6, 60], [50.6, 58.6], [45.4, 63.6], [39.4,
    70], [33.4, 63.8], [28, 58.8]], 10);
  shape(p, dress, TOP, { sh: [5, 1.4], hi: [-2, -1.4] });
  for (const q of [[[24, 59.6], [28, 58.4], [33.4, 63.4], [39.4, 69.6]], [[39.4, 69.6], [45.4, 63.2], [50.6, 58.2], [54.6, 59.6]]]) stroke(p, q.map(([x, y]) => [x, y,
    0.6]), (x, y) => ((x + y) % 3 === 0 ? '#c8b8ac' : '#fbf0e0'));
  stroke(p, [[28, 58.4, 0.6], [27.6, 52, 0.6]], TOP[1]); stroke(p, [[50.6, 58.2, 0.6], [50, 51.6, 0.6]], TOP[1]);
  stroke(p, [[30.6, 70.4, 0.5], [34.6, 72, 0.5]], TOP[3]);
  celPaint(p, [{ sdf: place(headSDF({ jaw: 0.72, chinW: 0.6, low: 9.1, cx: 1.6, cr: 2.1, w: 0.95, brow: 1.2, nose: { b: 0.9, t: 1.35, w: 1.5, out: -0.8 }, lips: 1.1,
    chinY: -0.4 }), C, M, s) }], [{ ramp: SK, lo: 0.36, hi: 0.988 }]);
  // traits : grands yeux, sourcils froncés, sourire
  const [e1x, e1y] = P(-5.1, 0.2, 11.4).map(Math.round), [e2x, e2y] = P(5.1, 0.2, 11.4).map(Math.round), [mx, my] = P(0.2, 10, 13.4).map(Math.round), E = { K: '#1c0a0c',
    W: '#fff8ee', I: '#7a4420', P: '#1c0a0c', g: '#ffffff', e: '#8a4450', s: SK[1], S: SK[2] };
  const near = { open: ['K..eeeee.', 'KKKKKKKKe', '.KWIPIWWK', '..WgPIWWK', '..WIIIWK.', '..sKKKK..'], half: ['...eeeee.', 'K.eeeeeee', '.KKKKKKKK', '..WIPIWK.',
    '..sKKKK..'], closed: ['.........', '..eeeeee.', 'K.eeeeeee', '.KKKKKKKK', '...KKKK..'] }, far = { open: ['.eeeee.', 'eKKKKKK', 'KIPIWK.', 'KgPIW..', 'KIIIW..',
    '.KKKs..'], half: ['.eeeee.', 'eeeeeee', 'KKKKKKK', 'KIPIW..', '.KKKs..'], closed: ['.......', '.eeeee.', 'eeeeeee', 'KKKKKKK', '.KKK...'] };
  put(p, e1x - 5, e1y - 3, near[st.blink || 'open'], E); put(p, e2x - 3, e2y - 3, far[st.blink || 'open'], E);
  const L = -(st.lift || 0), B = '#2c140c'; stroke(p, [[e1x - 4.8, e1y - 5.4 + L, 0.5], [e1x - 1.4, e1y - 6.8 + L, 0.7], [e1x + 3, e1y - 4.6 + L, 0.95]], B);
  stroke(p, [[e2x - 1.8, e2y - 4.6 + L, 0.95], [e2x + 1.2, e2y - 6.6 + L, 0.7], [e2x + 3.8, e2y - 5.6 + L, 0.5]], B);
  const [nx, ny] = P(0, 6, 15.4).map(Math.round);
  put(p, nx - 3, ny - 4, ['...h..', '...h..', '...hs.', '...hs.', '.K..ss', '..KKK.'], { h: SK[3], s: SK[1], K: '#9a4a38' });
  put(p, mx - 6, my - 3, MOUTH[st.mouth || 'grin'], { K: '#5a1620', U: '#b83a44', L: '#dc6460', T: '#ffffff', D: '#3c0e18', G: '#c4505a' });
  p.set(mx - 1, my + (st.mouth && st.mouth !== 'grin' && st.mouth !== 'close' ? 2 : 1), '#f49a90');
  // chaîne et colibri
  stroke(p, [[33.6, 50, 0.5], [35.4, 55, 0.5], [39.2, 58, 0.5]], GOLD[2]); stroke(p, [[45, 49.8, 0.5], [43, 55, 0.5], [39.2, 58, 0.5]], GOLD[1]);
  put(p, 37, 58, ['G.G..', '.GGGG', '.GG..', '..G..'], { G: GOLD[2] });
  // cheveux, devant : une mèche tombe devant l'épaule, l'autre côté passe derrière
  const top = P(2, -19.6, 5); top[1] -= dy;
  ribbon(p, D([[top[0] + 3, top[1] - 1, 2.6], [30.6, 7.4, 5.6], [24, 15.6, 5.6], [20.8, 25, 5.2], [24, 34, 4.6], [20.4, 42, 4.8], [22, 50, 4], [25.6, 57, 2.6], [23.6,
    62, 0.9]]), HAIR, { shine: [[0.2, 0.07, -0.1, 0.5], [0.62, 0.05, 0, 0.4]], lines: [[0.15, 0.25, 0.95]] });
  ribbon(p, D([[top[0] + 1, top[1], 1.8], [32.6, 10, 3.4], [27, 16.6, 3.5], [24.8, 24.6, 2.8], [27.4, 32, 2.1], [25.2, 40, 2.6], [28, 47, 2.4], [27, 53, 0.9]]), HAIR, {
    shine: [[0.2, 0.08, 0, 0.5], [0.55, 0.05, 0, 0.5]] });
  ribbon(p, D([[top[0], top[1] - 1, 2.2], [45.6, 7.2, 4.5], [53, 14.4, 4.2], [55.8, 23.4, 3.6], [53.8, 32.6, 3.6], [56.4, 40, 3.2], [54.8, 46.6, 2.2], [56, 51, 0.8]]),
    HAIR, { shine: [[0.24, 0.07, 0.1, 0.45]], lines: [[0, 0.3, 0.9]] });
  ribbon(p, D([[top[0] - 1, top[1] + 1, 1.2], [46, 10, 2.4], [51.2, 16, 2.4], [53.2, 23.4, 1.9], [51.8, 31, 1.5], [53.2, 38, 0.9]]), HAIR, {});
  // créole
  const hx = 28.4, hy = 39 + dy;
  for (let y = 30; y < 48; y++) for (let x = 20; x < 36; x++) { const d = Math.hypot((x + 0.5 - hx) / 3.4, (y + 0.5 - hy) / 4.2); if (d > 0.78 && d < 1.16) p.set(x, y,
    x < hx ? GOLD[3] : GOLD[2], 4); }
  ink(p, '#1c0c18'); return p;
}
