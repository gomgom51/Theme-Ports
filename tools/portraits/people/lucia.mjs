// Doña Lucía Ferrer, « la Madrina » : la chef du réseau de l'ombre, sûre de son charme (épaules nues, décolleté en V : choix
// du propriétaire, ne pas la recouvrir).
import { Pix } from '../../../web/js/ui/advisorkit.js';
import { rect, disc, put, stroke, ribbon, bands, ink } from '../../../web/js/ui/flatkit.js';
import { celPaint } from '../cel.mjs';
import { headSDF, rotation, place, proj, ell, cap, smin } from '../sculpt.mjs';

const SK = ['#6a2c22', '#c67e58', '#e8aa7e', '#f8cfa2'], HAIR = ['#2c140c', '#5e3319', '#8f582b', '#c98f4c'], TOP = ['#0a0810', '#15121e', '#262236', '#3c3654'],
  GOLD = ['#7a5210', '#c08a24', '#f0c44c', '#fff0a8'];
const MOUTH = { // 12 de large ; T dents, D intérieur, G langue
  grin: ['K..........K', '.KUUU..UUUK.', '.KTTTTTTTTK.', '..KTTTTTTK..', '...LLLLLL...'],
  close: ['K..........K', '.KUUU..UUUK.', '..KKKKKKKK..', '...LLLLLL...'],
  half: ['............', '.KUUU..UUUK.', '..KTTTTTTK..', '..KDDDDDDK..', '...LLLLLL...'],
  open: ['............', '.KUUU..UUUK.', '..KTTTTTTK..', '..KDDDDDDK..', '..KDGGGGDK..', '...LLLLLL...'],
  oh: ['............', '....UUUU....', '...KDDDDK...', '...KDDDDK...', '...KDGGDK...', '....LLLL....'],
};
export function lucia(st = {}) {
  const p = new Pix(), dy = st.dy || 0;
  // coucher de soleil en aplats ; le disque derrière son épaule
  bands(p, ['#3a2058', '#5e2a68', '#93386a', '#c94f60', '#ec7a50', '#f8a858'], [9, 18, 27, 35, 42]);
  disc(p, 67, 42, 8.6, '#ffe6a0'); rect(p, 0, 50, 80, 80, (x, y) => (y < 53 ? '#8c3a5e' : y < 60 ? '#5c2a54' : '#40204a'));
  for (const [x, y, w] of [[60, 51, 15], [62, 54, 11], [64, 57, 8], [63, 61, 8], [66, 65, 5], [64, 70, 6], [4, 56, 5], [2, 63, 7], [10, 68, 4], [74, 60, 4], [72, 72,
    6]]) rect(p, x, y, x + w, y + 1, x > 55 && x < 70 ? '#ffd28a' : '#a04a68');
  rect(p, 0, 45, 19, 51, (x, y) => (x > 18 - (y - 45) ? p.get(x, y) : '#34183c'));
  rect(p, 1, 38, 8, 45, (x, y) => (y === 41 && x % 2 ? '#ffd28a' : '#34183c')); rect(p, 3, 34, 6, 38, '#34183c'); rect(p, 13, 35, 14, 45, '#34183c');
  for (const [dx, up, n] of [[1, 3, 14], [0.8, -2, 12]]) for (let i = 0; i <= n; i++) { const t = i / n, x = Math.round(-1 + dx * i),
    y = Math.round(8 - up * t * (1 - t) * 4 + t * t * 9 - up); rect(p, x, y, x + 1, y + 1 + Math.round((1 - t) * 3 + 0.6), '#2a1440'); }
  for (let x = 14; x < 80; x++) p.set(x, Math.round(2 + Math.sin((x - 14) / 66 * Math.PI) * 5), '#2a1440');
  for (let x = 20; x < 80; x += 9) { const y = Math.round(2 + Math.sin((x - 14) / 66 * Math.PI) * 5) + 1; rect(p, x, y, x + 2, y + 2, '#ffe6a0'); }
  const M = rotation(0.34, 0.08, -0.09), C = [38.5, 32.5 + dy, 0], s = 1.2, P = proj(C, M, s), D = (pts) => pts.map(([x, y, r]) => [x, y + dy * Math.max(0, Math.min(1, (62 - y) / 20)), r]);
  // cheveux, derrière
  for (const q of [[[30, 14, 9], [24, 30, 10], [21, 45, 8.6], [19, 55, 6.4], [17, 64, 3.4]], [[44, 14, 9], [53, 28, 8.5], [56, 42, 8], [55, 54, 7.5], [60, 66, 6], [64,
    76, 4]], [[40, 12, 10], [50, 22, 9], [52, 36, 9]]]) ribbon(p, D(q), HAIR, { dark: true });
  const h = place(headSDF({ jaw: 0.72, chinW: 0.6, low: 9.1, cx: 1.6, cr: 2.1, w: 0.95, brow: 1.2, nose: { b: 0.9, t: 1.35, w: 1.5, out: -0.8 }, lips: 1.1, chinY: -0.4 }), C, M, s);
  const neck = cap([37, 44, -6], [38, 66, -9], 4.9, 5.6), sh = ell(39, 81, -10, 28, 21, 12), body = (x, y, z) => smin(neck(x, y, z), sh(x, y, z), 7);
  const R = celPaint(p, [{ sdf: h }, { sdf: body }], [{ ramp: SK, lo: 0.36, hi: 0.988 }, { ramp: SK, lo: 0.3, hi: 0.97 }], { castFrom: 1 });
  // haut noir à fines bretelles, grand décolleté en V bordé de dentelle, épaules nues
  const ax = (x) => Math.abs(x - 39.6), nl = (x) => { const d = ax(x); return d < 12.4 ? 78.4 - d * 1.02 - Math.sin(d / 12.4 * Math.PI) * -0.9 : d < 14.6 ? 50 + dy : 66.4 + (d - 14.6) * 0.7; };
  for (let y = 56; y < 80; y++) for (let x = 0; x < 80; x++) { const i = y * 80 + x; if (R.I[i] !== 1) continue; const X = x + 0.5, Y = y + 0.5, d = Y - nl(X);
    if (d < 0) continue; const strap = ax(X) >= 12.4 && ax(X) < 14.6 && Y < 66; p.set(x, y, !strap && d < 1.7 ? ((x + y) % 3 === 0 ? '#c8b8ac' : '#fbf0e0') : TOP[R.T[i]], 3); }
  stroke(p, [[39.8, 72, 0.5], [39.4, 77.4, 0.5]], SK[1]); stroke(p, [[33, 59.6, 0.5], [36.6, 61.4, 0.5]], SK[1]); stroke(p, [[42.6, 61.4, 0.5], [47, 59.4, 0.5]], SK[1]);
  // traits : grands yeux, sourcils froncés, sourire
  const [e1x, e1y] = P(-5.1, 0.2, 11.4).map(Math.round), [e2x, e2y] = P(5.1, 0.2, 11.4).map(Math.round), [mx, my] = P(0.2, 10, 13.4).map(Math.round), E = { K: '#1c0a0c',
    W: '#fff8ee', I: '#7a4420', P: '#1c0a0c', g: '#ffffff', e: '#8a4450', s: SK[1], S: SK[2] };
  const near = { open: ['K..eeeee.', 'KKKKKKKKe', '.KWIPIWWK', '..WgPIWWK', '..WIIIWK.', '..sKKKK..'], half: ['...eeeee.', 'K.eeeeeee', '.KKKKKKKK', '..WIPIWK.',
    '..sKKKK..'], closed: ['.........', '..eeeeee.', 'K.eeeeeee', '.KKKKKKKK', '...KKKK..'] }, far = { open: ['.eeeee.', 'eKKKKKK', 'KIPIWK.', 'KgPIW..', 'KIIIW..',
    '.KKKs..'], half: ['.eeeee.', 'eeeeeee', 'KKKKKKK', 'KIPIW..', '.KKKs..'], closed: ['.......', '.eeeee.', 'eeeeeee', 'KKKKKKK', '.KKK...'] };
  put(p, e1x - 5, e1y - 3, near[st.blink || 'open'], E); put(p, e2x - 3, e2y - 3, far[st.blink || 'open'], E);
  const L = -(st.lift || 0), B = '#2c140c'; stroke(p, [[e1x - 5.4, e1y - 6 + L, 0.5], [e1x - 1.6, e1y - 7.6 + L, 1], [e1x + 4, e1y - 5 + L, 1.2]], B);
  stroke(p, [[e2x - 3.2, e2y - 4.8 + L, 1.15], [e2x + 1, e2y - 7.2 + L, 0.95], [e2x + 3.8, e2y - 6 + L, 0.5]], B);
  const [nx, ny] = P(0, 6, 15.4).map(Math.round);
  put(p, nx - 3, ny - 4, ['...h..', '...h..', '...hs.', '...hs.', '.K..ss', '..KKK.'], { h: SK[3], s: SK[1], K: '#9a4a38' });
  put(p, mx - 6, my - 3, MOUTH[st.mouth || 'grin'], { K: '#5a1620', U: '#b83a44', L: '#dc6460', T: '#ffffff', D: '#3c0e18', G: '#c4505a' });
  p.set(mx + 6, my - 4, '#5a2418'); p.set(mx - 1, my + (st.mouth && st.mouth !== 'grin' && st.mouth !== 'close' ? 2 : 1), '#f49a90');
  // chaîne et colibri
  stroke(p, [[31, 58, 0.5], [34, 63, 0.5], [39.4, 66, 0.5]], GOLD[2]); stroke(p, [[46, 57.6, 0.5], [44, 63, 0.5], [39.4, 66, 0.5]], GOLD[1]);
  put(p, 37, 66, ['G.G..', '.GGGG', '.GG..', '..G..'], { G: GOLD[2] });
  // cheveux, devant
  const top = P(2, -19.6, 5); top[1] -= dy;
  ribbon(p, D([[top[0] + 3, top[1] - 1, 3], [30, 8.5, 6.5], [22, 18, 6.6], [18.5, 29, 6], [22.5, 39, 5.4], [17.5, 49, 5.8], [18.5, 58, 5.2], [24.5, 67, 3.8], [21, 75,
    1.2]]), HAIR, { shine: [[0.2, 0.07, -0.1, 0.5], [0.62, 0.05, 0, 0.4]], lines: [[0.15, 0.25, 0.95]] });
  ribbon(p, D([[top[0] + 1, top[1], 2], [32.5, 11.5, 4], [25.8, 19, 4.2], [23, 28.5, 3.4], [26.4, 37, 2.6], [23, 47, 3.2], [27.5, 56, 3.4], [25, 64, 2.6], [28, 71, 1]]),
    HAIR, { shine: [[0.2, 0.08, 0, 0.5], [0.55, 0.05, 0, 0.5]] });
  ribbon(p, D([[top[0], top[1] - 1, 2.6], [47.5, 8.4, 5.2], [56, 16.6, 4.8], [59.5, 27, 4.2], [57, 37.5, 4.2], [60.6, 46, 4], [58.6, 54, 2.8], [60.4, 60, 0.9]]), HAIR, {
    shine: [[0.24, 0.07, 0.1, 0.45]], lines: [[0, 0.3, 0.9]] });
  ribbon(p, D([[top[0] - 1, top[1] + 1, 1.4], [48, 11.6, 2.8], [54, 18.6, 2.8], [56.4, 27, 2.2], [54.6, 36, 1.8], [56.6, 44, 1]]), HAIR, {});
  // créole
  const hx = 27, hy = 47.5 + dy;
  for (let y = 38; y < 58; y++) for (let x = 18; x < 34; x++) { const d = Math.hypot((x + 0.5 - hx) / 4, (y + 0.5 - hy) / 5); if (d > 0.8 && d < 1.14) p.set(x, y, x < hx ? GOLD[3] : GOLD[2], 4); }
  ink(p, '#1c0c18'); return p;
}
