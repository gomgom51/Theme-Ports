// Le capitaine du joueur (choix du propriétaire, 2026-12-22) : le vieux capitaine des films (barbe grise taillée au carré,
// casquette blanche, caban marine), en caricature à plat, huit humeurs du même homme. L'emblème de la compagnie est l'insigne de
// sa casquette ; sa couleur est sur le navire, la cravate, l'écharpe… Il tient la place du portrait d'un joueur au Classement
// et au QG stratégique (ui/figures.js) ; l'humeur se choisit à l'écran « Nouvelle partie » (ui/screens.js).
import { Pix, mix } from './advisorkit.js';
import { poly, blob, oval, ringOf, box, and, ramp4, shape, flat, rect, disc, put, spline, stroke, ribbon, bands, backdrop, ink } from './flatkit.js';
import { badgeAt } from './capbadge.js';

const K = '#140a18', GOLD = ['#4a2c06', '#b07a1c', '#f0bc3c', '#fff0a4'], WOOD = [K, '#6c3818', '#a8642c', '#e0a050'], WHITE = [K, '#a4b2cc', '#f4f4f0', '#ffffff'];
// Les matières : peau, nez, barbe, blanc de la casquette, marine, visière. La lumière du jour, puis ce que l'humeur y change.
const DAY = { SK: [K, '#b8704c', '#ecb084', '#ffd8b0'], NO: [K, '#c06c50', '#f0a07c', '#ffd0ac'], BE: [K, '#7e8698', '#bcc4d0', '#eef2f6'], WH: WHITE,
  NV: [K, '#152040', '#24386c', '#4460a0'], VI: [K, '#14141f', '#262636', '#8c90a8'] };
const NIGHT = { SK: [K, '#64404c', '#bc7e68', '#f4b888'], NO: [K, '#744450', '#c88468', '#ffc890'], BE: [K, '#4c5470', '#8c98b4', '#dce4f4'],
  WH: [K, '#5c6c98', '#c0cce4', '#ffffff'], NV: [K, '#0c1228', '#18264c', '#3c5490'], VI: [K, '#0c0c16', '#181824', '#6c7490'] };
const RED = { ...DAY, SK: [K, '#b4442c', '#ec7c58', '#ffac84'], NO: [K, '#a83020', '#e0543c', '#ff9474'] };
const WORN = { ...DAY, SK: [K, '#a87460', '#dcac90', '#f4ceb4'], NO: [K, '#b06c58', '#e09c80', '#f8c8a8'] };
const PALE = { ...DAY, SK: [K, '#a898b0', '#ece0d4', '#ffffff'], NO: [K, '#b09cac', '#f0d0c4', '#ffffff'] };

// Contour fermé et arrondi, lisse aux petits rayons ; une liste de points tournée d'un angle autour d'un centre, puis décalée.
const curve = (P, n = 5) => poly(spline([...P, P[0]], n));
const tilt = (a, cx, cy, dx = 0, dy = 0) => (P) => P.map(([x, y, ...r]) => [cx + dx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a),
  cy + dy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a), ...r]);
const mirrored = (rows) => rows.map((r) => [...r].reverse().join(''));

// ---------- Les humeurs ----------
// Yeux : dessinés pour l'œil gauche de l'image, l'autre est son miroir (K cerne, W blanc, B iris, S paupière) ; `down` les descend.
// Sourcils et bouche : des points, tête droite, centrée sur x = 40 ; droop : le bout de la moustache monte (> 0) ou tombe (< 0).
const MOODS = {
  smirk: { eye: ['.KKKKKKK', 'KKWBBWKK', '.KWBKWWK', '..WBBWW.'], droop: 2.4,
    brow: [[4, 29.6], [8, 27], [16, 26], [18.4, 28.6], [10, 30.6]], browR: [[4, 27], [8, 23.8], [16, 23], [18.4, 26.4], [10, 27.4]],
    mouth: [[29.6, 49.4], [37, 50.4], [45, 49], [52.4, 44.6], [51.6, 49.8], [46.4, 54.2], [38, 55]] },
  fight: { eye: ['KKKKK...', '.KWBBKKK', '..WBKWK.', '...KKK..'], brow: [[2.6, 31.4], [4, 27.6], [10, 26], [18, 22.6], [19, 26.4], [10, 30.4]],
    mouth: [[28.6, 46.4], [34, 47.4], [40, 47.6], [46, 47.4], [51.4, 46.4], [51.6, 52], [46, 54.6], [40, 55], [34, 54.6], [28.4, 52]], clench: true },
  laugh: { eye: ['..KKKK..', '.KKKKKK.', 'KK....KK', 'K......K'], brow: [[4, 26.6], [9, 23.4], [16, 24], [19, 28], [10, 27.4]],
    mouth: [[27.4, 45], [34, 46.6], [40, 47], [46, 46.6], [52.6, 45], [51.6, 52], [47, 57.6], [40, 59.4], [33, 57.6], [28.4, 52]], open: [[26, 44], [54, 44], [53, 50.4], [40, 51.6], [27, 50.4]] },
  shade: { eye: ['KKKKKKKK', '.KWBBWKK', '..WBKWW.'], droop: 2.4, noLines: true, brow: [[3, 30.6], [5, 27.6], [12, 26.4], [18.6, 25.6], [18.6, 28.4], [10, 30.4]],
    mouth: [[29.6, 49.4], [37, 50.4], [45, 49], [52.4, 44.6], [51.6, 49.8], [46.4, 54.2], [38, 55]] },
  rage: { eye: ['KKKK....', 'KWWKKKK.', '.KWWBKWK', '..KWWWWK', '...KKKK.'], brow: [[1.4, 33.4], [2.6, 28.4], [9, 26.4], [18, 20.8], [20, 25.4], [10, 31.4]], droop: -1,
    mouth: [[29, 46], [40, 44.6], [51, 46], [54.4, 54], [50, 60.4], [40, 58.8], [30, 60.4], [25.6, 54]], open: [[26, 42], [54, 42], [52, 49.6], [40, 48.4], [28, 49.6]], low: true },
  worn: { eye: ['.KKKKKK.', 'KSSSSSSK', 'KKKKKKKK', '.KWBKWK.', '..WWWW..'], bags: true, droop: -2.4, brow: [[4, 24.6], [8, 23.6], [15, 26.4], [19.6, 31], [17, 31.4], [9, 27.4]],
    line: [[33.6, 53.4, 0.6], [36.6, 51.4, 0.6], [40.4, 50.8, 0.6], [44, 51.6, 0.6], [47, 53.6, 0.6]] },
  asleep: { eye: ['K......K', 'KK....KK', '.KKKKKK.', '..KKKK..'], down: 1, brow: [[4, 27.6], [8, 25.4], [15, 26], [19, 29.4], [10, 28.6]], droop: -1.4,
    mouth: [[36, 50.6], [40.4, 49.4], [45, 50.6], [45.4, 54], [40.6, 56.4], [35.8, 54]], open: [[0, 0], [1, 0], [1, 1]] },
  scared: { eye: ['..KKKK..', '.KWWWWK.', 'KWWWWWWK', 'KWWKKWWK', 'KWWKKWWK', '.KWWWWK.', '..KKKK..'], down: -1, brow: [[2.6, 22.8], [7, 20.4], [13, 21.8], [19.4, 26], [18, 27.6], [8.6, 24]],
    mouth: [[27, 50.4], [31, 47.6], [35.4, 49.8], [40, 47.8], [44.8, 49.8], [49, 47.6], [53, 50.4], [52, 55.4], [48.6, 53.6], [44.8, 56], [40, 54.4], [35.4, 56], [31.4, 53.6], [28, 55.4]], clench: true },
};
const CLENCHED = { rows: [[29, 50.8, 0.3], [40, 51.6, 0.3], [51, 50.8, 0.3]], cols: [33, 37, 41, 45, 48.6] };

// ---------- L'homme ----------
// La tête : T la penche ; cap [tour, dx, dy] : la casquette par rapport à elle ; wind : la barbe au vent. Rend la pose de l'insigne.
function head(p, { T, mood, C = DAY, logo, cap = [0, 0, 0], wind = 0 }) {
  const { SK, NO, BE, WH, NV, VI } = C, M = MOODS[mood], at = (x, y) => T([[x, y]])[0], sides = [-1, 1];
  for (const s of sides) shape(p, oval(...at(40 + s * 20.6, 34), 3.2, 4.8), SK, { sh: [1, 1] });
  if (cap[2] < -2) shape(p, curve(T([[20, 24], [21, 14], [28, 8], [40, 6], [52, 8], [59, 14], [60, 24]]), 5), BE, { sh: [4, 2], hi: [-1, -2] }); // la casquette saute : ses cheveux
  for (const s of sides) shape(p, curve(T([[40 + s * 15, 20], [40 + s * 21.6, 20], [40 + s * 22.4, 29], [40 + s * 18.6, 33], [40 + s * 15, 30]]), 4), BE, { sh: [1.6, 1] });
  shape(p, curve(T([[22, 20], [40, 18], [58, 20], [59.4, 32], [58, 46], [50, 55], [30, 55], [22, 46], [20.6, 32]])), SK, { sh: [5, 1] });
  // la barbe, taillée au carré
  const w = wind;
  shape(p, poly(T([[20, 34], [24.4, 38], [27, 43.6], [34, 41.4], [46, 41.4], [53, 43.6], [55.6, 38], [60, 34], [61.4, 44], [60.4 + w * 0.4, 56], [58 + w, 64], [54 + w, 63.4],
    [51 + w, 66.4], [46 + w, 65], [41 + w, 67.4], [36 + w, 65], [30 + w, 66.4], [27 + w, 63.4], [22 + w, 64], [19.6 + w * 0.4, 56], [18.6, 44]])), BE, { sh: [4, 3], hi: [-2, 0] });
  for (const [x, y, x1, y1] of [[29, 58, 29.4, 63], [36.6, 60, 36.8, 63.6], [45, 59, 45.4, 64], [53, 57, 53.6, 62], [23, 48, 23.6, 54]]) stroke(p, T([[x, y, 0.5], [x1 + w * 0.6, y1, 0.5]]), BE[1]);
  // la bouche : un sourire blanc, des dents serrées, ou grande ouverte
  if (M.line) stroke(p, T(M.line), K);
  else {
    const mouth = curve(T(M.mouth)), inside = and(mouth, (x, y) => mouth(x - 1, y) && mouth(x + 1, y) && mouth(x, y + 1) && mouth(x, y - 1)), c = M.open ? '#7c1c30' : '#ffffff';
    shape(p, mouth, [K, c, c], { sh: [0, 0] });
    if (M.open) { flat(p, and(inside, oval(...at(40, 59), 7, 4)), '#e06470'); flat(p, and(inside, poly(T(M.open))), '#ffffff'); }
    if (M.low) flat(p, and(inside, poly(T([[30, 63], [30, 57.6], [40, 56.4], [50, 57.6], [50, 63]]))), '#ffffff');
    if (M.clench) { stroke(p, T(CLENCHED.rows), '#8c94a8'); for (const x of CLENCHED.cols) flat(p, and(inside, poly(T([[x - 0.5, 46], [x + 0.5, 46], [x + 0.5, 57], [x - 0.5, 57]]))), '#b8c0cc'); }
  }
  // la moustache, deux virgules épaisses ; le nez
  const u = M.droop || 0;
  shape(p, curve(T([[40, 41], [46, 41.4], [52, 43.4 - Math.max(0, u)], [57.4, 47.6 - u * 1.4], [54, 48.6 - u], [48, 48.4 - u * 0.4], [40, 46.6], [32, 48.4 - Math.min(0, u) * 0.4], [26, 48.6 - Math.min(0, u)],
    [22.6, 47.6 - Math.min(0, u) * 1.4], [28, 43.4], [34, 41.4]]), 4), BE, { sh: [0, 1.8], hi: [0, -1.4] });
  shape(p, blob(T([[38, 28], [42, 28], [45.4, 36], [45, 40.4], [40, 42.6], [35, 40.4], [34.6, 36]])), NO, { sh: [1.8, 1.6], hi: [-1.6, -1.4] });
  flat(p, poly(T([[37.6, 26], [42.4, 26], [42.4, 30.6], [37.6, 30.6]])), SK[2]);
  if (!M.noLines) for (const s of sides) stroke(p, T([[40 + s * 15.4, 36.6, 0.5], [40 + s * 17.6, 38.4, 0.5]]), SK[1]);
  // les yeux, les gros sourcils
  for (const s of sides) {
    const [x, y] = at(40 + s * 9.8, 32.6 + (M.down || 0)).map(Math.round), top = y - (M.eye.length > 5 ? 3 : 2);
    if (M.bags) stroke(p, [[x - 3.4, y + 3.6, 0.6], [x, y + 4.8, 0.6], [x + 3, y + 3.6, 0.6]], '#8c6478');
    put(p, x - 4, top, s < 0 ? M.eye : mirrored(M.eye), { K, W: C === NIGHT ? '#e8f0ff' : '#ffffff', B: '#2c8cd0', S: SK[1] });
    shape(p, curve(T((s > 0 && M.browR || M.brow).map(([a, b]) => [40 + s * a, b])), 4), BE, { sh: [0, 1.4] });
  }
  // la casquette
  const Q = (P) => T(tilt(cap[0], 40, 22, cap[1], cap[2])(P));
  shape(p, curve(Q([[14, 14.4], [12, 9], [18, 3.4], [29, 0.4], [40, -0.6], [51, 0.4], [62, 3.4], [68, 9], [66, 14.4], [58, 18], [22, 18]])), WH, { sh: [6, 3], hi: [-2, -2] });
  shape(p, curve(Q([[20.4, 14.4], [40, 16.6], [59.6, 14.4], [60, 20], [40, 22], [20, 20]])), NV, { sh: [6, 0], hi: [-2, 0] });
  stroke(p, Q([[21.4, 19, 0.7], [30, 20.4, 0.7], [40, 20.9, 0.7], [50, 20.4, 0.7], [58.6, 19, 0.7]]), GOLD[2]);
  shape(p, curve(Q([[18.4, 19.6], [29, 21.2], [40, 21.8], [51, 21.2], [61.6, 19.6], [62, 22.4], [52, 25.4], [40, 26.4], [28, 25.4], [18, 22.4]])), VI, { sh: [0, 0], hi: [-1, -2] });
  const [bx, by] = Q([[40, 9.4]])[0];
  return () => badgeAt(p, logo, bx, by);
}
const shoulders = (p, NV) => shape(p, blob([[-6, 90], [-5, 72], [6, 63], [22, 59], [40, 58], [58, 59], [74, 63], [85, 72], [86, 90]]), NV, { sh: [5, 4], hi: [-2, -2] });
// Le caban croisé, chemise blanche et cravate à la couleur de la compagnie ; loose : la cravate desserrée.
function coat(p, { NV, WH }, R, loose = 0) {
  shoulders(p, NV);
  shape(p, poly([[28, 58], [52, 58], [44, 84], [36, 84]]), WH, { sh: [3, 0] });
  shape(p, poly([[37 + loose, 64 + loose * 2], [43 + loose, 64 + loose * 2], [44.6 + loose * 2, 84], [35.4 + loose * 2, 84]]), R, { sh: [2, 0] });
  shape(p, poly([[14, 60], [27, 56], [39, 86], [22, 86], [18, 74], [11, 72]]), NV, { sh: [4, 0], hi: [-2, 0] });
  shape(p, poly([[66, 60], [53, 56], [41, 86], [58, 86], [62, 74], [69, 72]]), NV, { sh: [6, 0] });
}
const button = (p, x, y) => { disc(p, x, y, 2.6, K); disc(p, x, y, 1.8, GOLD[2]); p.set(x - 1, y - 1, GOLD[3]); };
// Un poing fermé : la paume, trois jointures (s : de quel côté elles sont).
function fist(p, x, y, SK, s = 1) {
  shape(p, curve([[x - 8, y - 4], [x - 4, y - 7.4], [x + 5, y - 7], [x + 8.4, y - 3], [x + 8, y + 5], [x + 3, y + 7.6], [x - 6, y + 6.6]]), SK, { sh: [2, 2.4], hi: [-1.4, -1.4] });
  for (const k of [-3.4, 0.4, 4.2]) stroke(p, [[x + s * 1.4, y + k, 0.5], [x + s * 7.6, y + k + 0.4, 0.5]], K);
}

// ---------- Les décors ----------
const cloud = (p, x, y, c) => { for (const [a, b, r] of [[0, 0, 4], [6, -2, 5], [12, 0, 4]]) disc(p, x + a, y + b, r, c); };
const gull = (p, x, y) => { rect(p, x, y, x + 3, y + 1, '#ffffff'); rect(p, x + 4, y, x + 7, y + 1, '#ffffff'); p.set(x + 3, y + 1, '#ffffff'); };
const drop = (p, x, y) => put(p, x, y, ['..K..', '.KDK.', '.KDK.', 'KWDDK', 'KWDDK', '.KKK.'], { K: '#1c4470', D: '#64bcec', W: '#ecfaff' }); // une goutte de sueur
// Des conteneurs empilés : une couleur par boîte (rien : un trou).
const stack = (p, x, y, rows, w = 8, h = 5) => rows.forEach((row, j) => row.forEach((c, i) => {
  if (!c) return;
  const a = x + i * w, b = y + j * h;
  rect(p, a, b, a + w, b + h, c); rect(p, a, b + h - 1, a + w, b + h, mix(c, '#1c1430', 0.35));
  for (let k = a + 2; k < a + w - 1; k += 2) rect(p, k, b + 1, k + 1, b + h - 1, mix(c, '#1c1430', 0.16));
}));
const CRATES = { o: '#f0a83c', g: '#3c9c74', c: '#e8e0cc', r: '#c8503c', b: '#4878b8' };
const boxes = (...rows) => rows.map((r) => [...r].map((k) => CRATES[k]));

// ---------- Les huit scènes ----------
const SCENES = {
  // Fier, comme dans les films : l'étrave de son navire derrière lui.
  proud(p, R, logo) {
    bands(p, ['#58b0dc', '#8cd0e8', '#c4ecf0', '#f4f0d4'], [16, 34, 50]); cloud(p, -4, 26, '#ffffff'); gull(p, 4, 8);
    rect(p, 0, 56, 80, 80, '#2c88a8'); rect(p, 0, 56, 14, 57, '#a4e0e8');
    stack(p, 57, -1, boxes('ogc', 'rco', 'gbr', 'cob'));
    shape(p, poly([[90, 19], [90, 70], [60, 70], [55, 46], [47, 19]]), R, { sh: [-7, 0], line: false }); flat(p, poly([[46, 17], [90, 17], [90, 21], [47, 21]]), '#f8f4e4', 0);
    stroke(p, [[47.6, 21, 0.6], [55.4, 46, 0.6], [60, 62, 0.6]], R[3]);
    disc(p, 71, 33, 2.6, R[0]); rect(p, 70, 33, 72, 45, R[0]); rect(p, 67, 36, 75, 38, R[0]); stroke(p, [[65.6, 41, 0.8], [67, 45, 0.9], [71, 46.4, 1], [75, 45, 0.9], [76.4, 41, 0.8]], R[0]);
    backdrop(p); coat(p, DAY, R);
    const badge = head(p, { T: tilt(-0.05, 40, 60), mood: 'smirk', logo, cap: [-0.05, 0, 0] });
    button(p, 13, 76); button(p, 67, 76); ink(p, K); badge();
  },
  // Farouche, dans la tempête : à la barre, les dents serrées, l'écharpe au vent.
  fierce(p, R, logo) {
    const { NV, SK } = DAY;
    bands(p, ['#16283c', '#20405a', '#2c5c70'], [24, 46]); flat(p, poly([[74, -2], [82, -2], [75, 14], [81, 14], [66, 38], [70, 21], [64, 21]]), '#fff4b0', 0);
    flat(p, blob([[-6, 86], [-6, 14], [0, 5], [9, 0], [19, 3], [24, 10], [21, 18], [16, 14], [10, 16], [8, 26], [10, 46], [18, 62], [30, 86]]), '#1c8088', 0);
    flat(p, blob([[-6, 15], [0, 5], [9, 0], [19, 3], [24, 10], [21, 19], [18, 11], [12, 8], [5, 11], [0, 24], [-6, 38]]), '#f0fbf8', 0);
    for (const q of [[[2, 30, 0.5], [2, 46, 0.5], [7, 62, 0.5]], [[-1, 48, 0.5], [2, 60, 0.5]]]) stroke(p, q, '#5cb8b8');
    flat(p, blob([[44, 86], [52, 60], [64, 53], [72, 56], [86, 48], [90, 86]]), '#1c6878', 0); for (const [x, y] of [[62, 54], [68, 55], [76, 53]]) rect(p, x, y, x + 3, y + 1, '#d8f4f0');
    backdrop(p);
    shape(p, curve([[52, 60], [62, 56], [70, 58], [78, 52], [88, 53], [86, 63], [76, 64], [68, 69], [56, 70]]), R, { sh: [1, 3], hi: [0, -2] }); shoulders(p, NV);
    shape(p, blob([[24, 60], [40, 57], [56, 60], [57, 68], [48, 74], [40, 75], [30, 73], [23, 68]]), R, { sh: [3, 3], hi: [-1, -1] });
    shape(p, poly([[8, 66], [11, 50], [22, 52], [36, 84], [18, 86]]), NV, { sh: [4, 0], hi: [-2, 0] }); shape(p, poly([[72, 66], [69, 51], [58, 53], [44, 84], [62, 86]]), NV, { sh: [6, 0] });
    const badge = head(p, { T: tilt(0.07, 40, 60), mood: 'fight', logo, wind: 3, cap: [0.03, 0, 0] }); ink(p, K);
    // la barre, la main dessus
    const spoke = (a) => (d, r) => [9 + Math.cos(a) * d, 98 + Math.sin(a) * d, r], q = spoke(-1.42);
    ribbon(p, [q(10, 2), q(30, 2)], WOOD, { ring: true, mat: 4 }); ribbon(p, [q(30, 1.8), q(35, 3), q(39, 2.8), q(41, 2)], WOOD, { ring: true, mat: 4 });
    shape(p, ringOf(9, 98, 23, 30), WOOD, { sh: [1.6, 1.6], hi: [-1, -1] }); shape(p, ringOf(9, 98, 25.4, 27.6), [K, '#7c5010', '#e0a030'], { sh: [0, 0], line: false });
    shape(p, poly([[27, 75], [38, 76], [44, 92], [28, 92]]), NV, { sh: [3, 0], hi: [-1, 0] }); fist(p, 25, 74, SK);
    for (const [x, y] of [[4, 22], [72, 44], [6, 56], [74, 30], [64, 74]]) stroke(p, [[x, y, 0.4], [x - 2, y + 5, 0.4]], '#c8ecf4');
    badge();
  },
  // Jovial, sur les quais : la casquette en arrière, un grand rire, le café du matin.
  jolly(p, R, logo) {
    const { SK } = DAY, crane = '#f0b030', low = '#c07c1c';
    bands(p, ['#f8b878', '#fcd49c', '#fcecc4'], [20, 38]);
    for (const x of [66, 75]) rect(p, x, 4, x + 3, 60, crane); for (let y = 10; y < 56; y += 9) stroke(p, [[68, y, 0.5], [76, y + 8, 0.5]], low); rect(p, 48, 2, 84, 6, crane); rect(p, 48, 5, 84, 6, low);
    stack(p, -3, 36, boxes(' g ', 'rcb', 'bog', 'cro', 'gbr'), 9, 6); stack(p, 59, 48, boxes('rbg', 'ogc', 'bro'), 9, 6);
    backdrop(p); coat(p, DAY, R);
    const badge = head(p, { T: tilt(-0.1, 40, 60), mood: 'laugh', logo, cap: [-0.12, -1.4, 0] }); button(p, 13, 77); ink(p, K);
    // la tasse émaillée, à la couleur de la compagnie
    for (const x of [62, 67]) stroke(p, [[x, 56, 0.6], [x + 1.4, 52, 0.7], [x - 0.6, 48, 0.6], [x + 1, 44, 0.4]], '#ffffff');
    shape(p, poly([[55, 59], [74, 59], [73, 82], [56, 82]]), R, { sh: [4, 0], hi: [-2, 0] }); shape(p, oval(64.5, 59.6, 10, 2.8), [K, '#fff8e8', '#fff8e8'], { sh: [0, 0] });
    flat(p, oval(64.5, 59.8, 7.6, 1.4), '#5c3018');
    shape(p, blob([[49, 66], [55, 63], [64, 64.6], [68, 70], [67, 79], [60, 84], [50, 84]]), SK, { sh: [2, 2.4], hi: [-1, -1.4] }); for (const y of [68.6, 73, 77.4]) stroke(p, [[58, y, 0.5], [66.6, y + 0.4, 0.5]], K);
    badge();
  },
  // Louche, tous feux éteints : la visière basse, la pipe qui rougeoie, son navire noir sous la lune.
  shady(p, R, logo, color) {
    const { NV } = NIGHT;
    bands(p, ['#101836', '#1c2c58', '#34508a'], [20, 38]); disc(p, 12, 15, 8, '#f4ecc8'); disc(p, 9, 13, 1.6, '#d8cca0'); disc(p, 14, 18, 1.2, '#d8cca0');
    for (const [x, y] of [[26, 34], [4, 32], [74, 6], [70, 22], [78, 30]]) p.set(x, y, '#e8ecff');
    rect(p, 0, 54, 80, 80, '#142444'); for (const [x, y, w] of [[2, 57, 12], [6, 60, 8], [3, 64, 6]]) rect(p, x, y, x + w, y + 1, '#d8d0a8');
    flat(p, poly([[56, 44], [90, 44], [90, 57], [61, 57]]), '#0a0e1e', 0); rect(p, 67, 30, 80, 45, '#141a30'); rect(p, 70, 22, 76, 31, mix(color, '#0c1024', 0.35)); rect(p, 70, 22, 76, 24, '#0a0e1e');
    rect(p, 57, 40, 66, 45, '#1c2440'); backdrop(p); shoulders(p, NV);
    shape(p, blob([[24, 60], [40, 57], [56, 60], [57, 68], [48, 80], [40, 82], [30, 80], [23, 68]]), ramp4(mix(color, '#0c1024', 0.28)), { sh: [3, 3], hi: [-1, -1] });
    const badge = head(p, { T: tilt(0.05, 40, 60), mood: 'shade', C: NIGHT, logo, cap: [0.04, 0, 2.6] });
    shape(p, poly([[6, 68], [9, 48], [21, 50], [37, 86], [16, 88]]), NV, { sh: [4, 0], hi: [-2, 0] }); shape(p, poly([[74, 68], [71, 48], [59, 50], [43, 86], [64, 88]]), NV, { sh: [6, 0], hi: [-1, 0] });
    ribbon(p, [[34, 51.4, 1.2], [26, 54.6, 1.4], [18, 55, 1.8]], [K, '#4c2414', '#7c4020', '#a86030'], { ring: true, mat: 4 });
    shape(p, poly([[8, 45], [18.6, 45], [18, 57], [9.6, 57]]), [K, '#4c2414', '#8c4c24', '#e08c40'], { sh: [2, 0], hi: [-1, 0] });
    rect(p, 9, 43, 18, 45, '#c85020'); rect(p, 10, 44, 17, 47, '#ffb040'); rect(p, 12, 44, 15, 46, '#fff0a0');
    ink(p, K); stroke(p, [[13, 42, 0.8], [11, 37, 1], [15, 32, 1], [12, 27, 0.7]], '#8c9cc0'); badge();
  },
  // En colère : il brandit une facture froissée, la vapeur aux oreilles, le port en ombres rouges.
  angry(p, R, logo) {
    const { SK, NV } = RED;
    rect(p, 0, 0, 80, 80, '#f0843c'); for (let i = 0; i < 14; i += 2) { const a = i * Math.PI / 7, b = a + Math.PI / 7; flat(p, poly([[40, 36], [40 + Math.cos(a) * 90, 36 + Math.sin(a) * 90], [40 + Math.cos(b) * 90, 36 + Math.sin(b) * 90]]), '#f8a850', 0); }
    for (const x of [1, 9]) rect(p, x, 20, x + 2, 60, '#a03028'); rect(p, 0, 19, 18, 22, '#a03028'); rect(p, 14, 22, 15, 32, '#a03028'); rect(p, 11, 32, 18, 36, '#a03028');
    stack(p, -3, 48, [['#b83c30', '#a03028', null], ['#a03028', '#c04834', '#a03028'], ['#b83c30', '#a03028', '#b83c30']], 9, 6);
    backdrop(p);
    for (const [x, y, r] of [[10, 34, 3], [5, 30, 4], [70, 33, 3], [76, 29, 4]]) disc(p, x, y, r, '#fff4e4');
    coat(p, RED, R);
    const badge = head(p, { T: tilt(0.04, 40, 60), mood: 'rage', C: RED, logo, cap: [0.03, 0, 0.6] });
    stroke(p, [[52, 27.4, 0.5], [54.6, 28.6, 0.5], [54, 31, 0.5]], SK[1]); button(p, 13, 77); ink(p, K);
    shape(p, poly([[58, 74], [76, 72], [84, 92], [54, 92]]), NV, { sh: [4, 0], hi: [-1, 0] });
    shape(p, poly([[53, 44], [58, 41], [63, 42], [73, 36], [80, 53], [76, 57], [72, 66], [62, 68]]), [K, '#c0b498', '#f8f0dc', '#ffffff'], { sh: [2, 2], hi: [-1, -1] });
    stroke(p, [[57, 47, 0.5], [71, 41, 0.5]], '#7c7468'); stroke(p, [[58.6, 50.4, 0.5], [68, 46.4, 0.5]], '#7c7468'); stroke(p, [[60, 54, 0.5], [66, 51.6, 0.5]], '#7c7468'); shape(p, oval(72.6, 50, 3.6), ['#a02c2c', '#d84038', '#d84038'], { sh: [0, 0] });
    fist(p, 67, 69, SK, -1); badge();
  },
  // Épuisé : des cernes, la cravate de travers, la barbe posée sur la paperasse de ses cargaisons, au petit matin.
  weary(p, R, logo) {
    bands(p, ['#5c6c94', '#8c88a4', '#c8a8a4', '#ecccaa'], [14, 28, 42]); rect(p, 0, 54, 80, 80, '#6c7c94');
    rect(p, 62, 42, 90, 55, R[1]); rect(p, 60, 40, 90, 42, '#c8c0b4'); stack(p, 63, 25, boxes('gbr', 'cog', 'brc').map((r) => r.map((c) => mix(c, '#5c6484', 0.35))));
    for (const [x, h] of [[2, 26], [12, 26]]) rect(p, x, 54 - h, x + 2, 54, '#4c5474'); rect(p, 0, 26, 22, 29, '#4c5474');
    backdrop(p); coat(p, WORN, R, 1.4);
    const badge = head(p, { T: tilt(-0.09, 40, 60, 0, 1), mood: 'worn', C: WORN, logo, cap: [0.16, 1, 0.4] }); ink(p, K);
    // les dossiers
    const paper = [K, '#c4b89c', '#f4ecd8', '#ffffff'], pile = (x0, x1, y0, n) => { for (let i = n - 1; i >= 0; i--) { const y = y0 + i * 4, d = [0, 1, -1, 0.6][i % 4];
      shape(p, box(Math.round(x0 + d), y, Math.round(x1 + d), y + 5), i % 3 === 1 ? R : paper, { sh: [0, 1.6] }); } };
    pile(-3, 21, 57, 6); pile(59, 84, 61, 5); pile(19, 62, 67, 4);
    rect(p, 24, 69, 38, 70, '#a89c84'); rect(p, 64, 63, 74, 64, '#a89c84'); rect(p, 3, 59, 14, 60, '#a89c84'); badge();
  },
  // Endormi dans sa cabine : la couverture jusqu'à la barbe, une bulle au nez, le port par le hublot.
  sleepy(p, R, logo) {
    rect(p, 0, 0, 80, 80, (x, y) => (y % 13 === 0 ? '#3c2434' : y % 13 === 1 ? '#7c5450' : '#644048'));
    const glass = oval(12, 25, 10); shape(p, oval(12, 25, 13.4), GOLD, { sh: [2, 2], hi: [-2, -2] }); shape(p, glass, [K, '#203460', '#203460'], { sh: [0, 0] });
    flat(p, and(oval(12, 25, 9), box(0, 28, 40, 40)), '#345888'); disc(p, 8, 21, 2.4, '#f8f0c8');
    flat(p, and(oval(12, 25, 9), poly([[6, 28], [24, 28], [22, 32], [8, 32]])), R[2]); flat(p, and(oval(12, 25, 9), box(13, 25, 20, 28)), '#f0e8d4');
    backdrop(p);
    shape(p, blob([[-8, 70], [6, 50], [24, 44], [58, 44], [76, 52], [88, 70], [80, 88], [0, 88]]), [K, '#a8b0c8', '#e8ecf4', '#ffffff'], { sh: [4, 4], hi: [-2, -2] }); // l'oreiller
    const badge = head(p, { T: tilt(0.13, 40, 60), mood: 'asleep', logo, cap: [0.05, 1, 1.6] }); ink(p, K);
    shape(p, blob([[-8, 74], [8, 66], [26, 65], [44, 68], [62, 65], [76, 67], [90, 74], [90, 92], [-8, 92]]), R, { sh: [4, 5], hi: [-1, -2] });
    stroke(p, [[-2, 76, 1], [14, 71, 1], [28, 70.4, 1], [44, 73, 1], [62, 70.4, 1], [82, 74, 1]], '#fff6e0');
    shape(p, oval(52, 45, 5.6), ['#4c80b0', '#a4d8f0', '#c8ecfa', '#ffffff'], { sh: [1.6, 1.6], hi: [-1.6, -1.6] });
    for (const [x, y, n] of [[66, 37, 5], [72, 28, 7]]) { rect(p, x, y, x + n, y + 1, '#ffffff'); rect(p, x, y + n - 1, x + n, y + n, '#ffffff'); for (let i = 1; i < n - 1; i++) p.set(x + n - 1 - i, y + i, '#ffffff'); }
    badge();
  },
  // Effrayé : l'iceberg derrière lui, la casquette qui saute, la bouée serrée dans les bras.
  afraid(p, R, logo) {
    const { SK, NV } = PALE;
    bands(p, ['#0c1838', '#142a54', '#1c4470'], [20, 44]); for (const [x, y] of [[6, 6], [30, 4], [70, 8]]) p.set(x, y, '#e8ecff');
    flat(p, poly([[-4, 62], [-2, 30], [6, 22], [11, 30], [16, 12], [26, 4], [32, 20], [52, 16], [58, 4], [66, 14], [72, 30], [78, 24], [84, 40], [84, 62]]), '#ecf8ff', 0);
    flat(p, poly([[16, 12], [20, 30], [12, 46], [14, 62], [-4, 62], [-2, 44], [8, 36], [11, 30]]), '#84b8dc', 0); flat(p, poly([[58, 4], [64, 24], [60, 40], [66, 62], [84, 62], [84, 48], [74, 44], [70, 30], [66, 14]]), '#84b8dc', 0);
    rect(p, 0, 58, 80, 80, '#123050'); for (const [x, y, w] of [[0, 60, 9], [70, 59, 10], [74, 63, 6]]) rect(p, x, y, x + w, y + 1, '#8cc0dc'); backdrop(p);
    shoulders(p, NV);
    const badge = head(p, { T: tilt(0, 40, 60, 0, 4), mood: 'scared', C: PALE, logo, cap: [-0.16, 0, -4.6] }); ink(p, K);
    // la bouée, à la couleur de la compagnie et blanche
    const cy = 90, ring = ringOf(40, cy, 12, 26); shape(p, ring, WHITE, { sh: [3, 3], hi: [-2, -2] });
    for (const a of [-2.7, -1.57, -0.44]) { const w = 0.3, c = (t, d) => [40 + Math.cos(t) * d, cy + Math.sin(t) * d]; shape(p, and(ring, poly([c(a - w, 10), c(a - w, 32), c(a + w, 32), c(a + w, 10)])), R, { sh: [2, 2], hi: [-1, -1] }); }
    fist(p, 14, 74, SK); fist(p, 66, 74, SK, -1); drop(p, 11, 34); drop(p, 65, 31); drop(p, 69, 42); badge();
  },
};
// Le nom de chaque humeur, au survol de l'écran « Nouvelle partie » ; la clé est gardée dans la partie (company.mood).
export const CAPTAIN_MOODS = { proud: 'Fier', fierce: 'Farouche', jolly: 'Jovial', shady: 'Louche', angry: 'En colère', weary: 'Épuisé', sleepy: 'Endormi', afraid: 'Effrayé' };
// Le tableau de 80 × 80 ; une humeur inconnue, ou une partie d'avant : le fier.
export function paintCaptain(mood, color, logo) {
  const p = new Pix();
  (SCENES[mood] || SCENES.proud)(p, ramp4(color), logo, color);
  return p;
}
