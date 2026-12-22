// Les figures des compagnies sans dirigeant nommé, à la place du portrait au Classement (ui/rivals.js) et au QG stratégique
// (ui/warroom.js). Un joueur : son vieux capitaine (ui/captains.js). Une rivale anonyme (une partie d'avant les dirigeants) :
// une petite scène par emblème (choix du propriétaire, 2026-12-22), à plat, le sujet peint à la couleur de la compagnie.
// Un nouvel emblème de ui/logos.js a besoin de sa figure ici (sans elle : l'ancre).
import { Pix, mix, W, H } from './advisorkit.js';
import { poly, blob, oval, ringOf, box, or, and, turn, ramp4, shape, flat, rect, disc, put, stroke, ribbon, bands, backdrop, ink } from './flatkit.js';
import { framed } from './portraits.js';
import { paintCaptain } from './captains.js';
import { INITIAL, isInitialLogo, initialOf } from './logos.js';
import { h } from './dom.js';
import { crispSide } from './scale.js';

// Petits traits sur l'eau : [x, y, longueur].
const dash = (p, c, list) => { for (const [x, y, w] of list) rect(p, x, y, x + w, y + 1, c); };
const sea = (p, y0, cols, ys) => rect(p, 0, y0, 80, 80, (x, y) => { let k = 0; while (k < ys.length && y >= ys[k]) k++; return cols[k]; });
const star = (cx, cy, r1, r2, n = 5, a = -Math.PI / 2) => poly(Array.from({ length: n * 2 }, (_, i) => { const t = a + i * Math.PI / n, r = i % 2 ? r2 : r1;
  return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; }));
const GOLD = ['#5c3a08', '#b87c1c', '#f0bc3c', '#fff0a4'], CREAM = ['#6a5a44', '#c8b890', '#f6ecd0', '#ffffff'], STEEL = ['#1c2230', '#4c586c', '#8494aa', '#d4deea'],
  WOOD = ['#2c160a', '#6a3c1c', '#96602e', '#c48c4c'], WHITE = ['#4c5668', '#b8c4d2', '#f4f6f8', '#ffffff'];
const tube = (p, q, R, o = {}) => ribbon(p, q, R, { ring: true, lo: -0.35, mat: 3, ...o });
const FIG = {
  ancre(p, R) {
    // L'ancre plantée sur le quai, sa chaîne, le port au couchant.
    bands(p, ['#4a4678', '#7c5684', '#b8687c', '#e88a68', '#f8b868'], [13, 26, 38, 48]); disc(p, 15, 48, 6, '#fff0b8');
    sea(p, 52, ['#a85c70', '#6c4468', '#4c3458'], [55, 60]); dash(p, '#ffd894', [[8, 53, 14], [10, 56, 10], [12, 59, 6]]);
    for (const x of [58, 70]) { rect(p, x, 26, x + 2, 52, '#3c2c54'); rect(p, x + 6, 26, x + 8, 52, '#3c2c54'); rect(p, x - 12, 28, x + 10, 30, '#3c2c54'); }
    rect(p, 48, 47, 80, 53, '#3c2c54');
    rect(p, 0, 64, 80, 80, (x, y) => (y < 66 ? '#c4a894' : y === 72 || (x + (y > 72 ? 9 : 0)) % 19 === 0 ? '#54404c' : '#806870')); backdrop(p);
    const L = (x, y) => { shape(p, oval(x, y, 3.8, 3.8), ['#1c1628', '#6c6880', '#a8a4b8', '#dcd8e4'], { sh: [1.4, 1.4], hi: [-1, -1] }); rect(p, Math.floor(x),
      Math.floor(y), Math.floor(x) + 2, Math.floor(y) + 1, '#1c1628'); };
    for (const [x, y] of [[50, 8], [56, 10], [60, 15], [62, 21], [62, 27], [62, 33], [61, 39], [61, 45], [62, 51], [63, 57], [64, 63]]) L(x, y, 0);
    shape(p, ringOf(41, 10, 3.4, 7), R, { sh: [2, 1] });
    tube(p, [[14.6, 44, 2.6], [18, 54, 3.6], [27, 62, 4.4], [39, 65.4, 5], [51, 62.6, 4.4], [60, 55, 3.6], [64, 45.6, 2.6]], R, { shine: [[0.3, 0.06, -0.3, 0.4]] });
    shape(p, poly([[11, 29], [24, 47], [5, 48]]), R, { sh: [4, 2], hi: [-3, 0] }); shape(p, poly([[68, 31], [76, 50], [57, 48]]), R, { sh: [4, 2], hi: [-3, 0] });
    tube(p, [[41, 16, 3.4], [40, 40, 4], [39, 66, 5]], R, { shine: [[0.35, 0.22, 0.45, 0.25]] });
    tube(p, [[22, 21, 2.8], [41, 21.6, 3.4], [60, 22.6, 2.8]], R);
    for (const [x, y] of [[21, 21], [61, 22.6]]) shape(p, oval(x, y, 4), R, { sh: [1.6, 1.4], hi: [-1.4, -1.4] });
    for (const [x, y] of [[66, 69], [68, 74], [62, 75], [56, 73.6], [50, 75], [44, 74]]) L(x, y);
  },
  rose(p, R) {
    // compas de laiton posé sur la table à cartes
    rect(p, 0, 0, 80, 80, (x, y) => (y % 16 === 0 ? '#4c2a14' : (y >> 4) % 2 ? '#83502a' : '#784824'));
    const map = poly([[-4, 20], [36, -6], [90, 30], [90, 60], [40, 90], [-4, 66]]); flat(p, map, '#ecdcb0', 0);
    flat(p, and(map, blob([[-2, 26], [14, 16], [22, 6], [8, -2], [-6, 2]])), '#c8d8b4', 0);
    flat(p, and(map, blob([[70, 64], [84, 46], [90, 64], [70, 84], [56, 80]])), '#c8d8b4', 0);
    dash(p, '#b8a478', [[2, 40, 3], [4, 60, 4], [72, 30, 5], [66, 24, 4]]); backdrop(p);
    shape(p, oval(40, 41, 33), GOLD, { sh: [4, 4], hi: [-3, -3] }); shape(p, oval(40, 41, 26.6), CREAM, { sh: [-2, -2] });
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16, b = i % 4 ? 23.6 : 22;
      for (let r = b; r < 25.4; r += 0.5) p.set(Math.floor(40 + Math.cos(a) * r), Math.floor(41 + Math.sin(a) * r), '#5c4c3c', 3);
    }
    const kite = (a, l, w) => { const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [40 + c * u - s * v, 41 + s * u + c * v]; shape(p, poly([q(0, 0), q(w, -w), q(l,
      0)]), R, { sh: [0, 0] }); flat(p, poly([q(0.6, 0.4), q(w, w), q(l - 1, 0)]), R[1]); };
    for (let i = 0; i < 4; i++) kite(Math.PI / 4 + i * Math.PI / 2, 17.5, 5); for (let i = 0; i < 4; i++) kite(i * Math.PI / 2, 24, 5.4);
    shape(p, oval(40, 41, 4), GOLD, { sh: [1, 1], hi: [-1, -1] });
    flat(p, and(oval(40, 41, 26), poly([[17, 34], [34, 14], [40, 14], [16, 42]])), (x, y, c) => mix(c, '#ffffff', 0.35));
  },
  phare(p, R) {
    // Le phare sur son rocher, la nuit.
    bands(p, ['#141c3c', '#1e2c56', '#2c4272', '#40608e'], [18, 34, 48]);
    for (const [x, y] of [[8, 8], [20, 22], [66, 32], [72, 10], [54, 40], [6, 34], [28, 6], [62, 4]]) p.set(x, y, '#f4f0d0', 0);
    flat(p, poly([[40, 15], [-2, 2], [-2, 34]]), '#e8d88c', 0); flat(p, poly([[40, 15], [82, 6], [82, 30]]), '#e8d88c', 0);
    flat(p, poly([[40, 15], [-2, 12], [-2, 25]]), '#fff4b8', 0); flat(p, poly([[40, 15], [82, 12], [82, 23]]), '#fff4b8', 0);
    sea(p, 58, ['#2a5a80', '#1e4468', '#163452'], [63, 71]);
    dash(p, '#6ca4c0', [[4, 62, 8], [66, 61, 9], [2, 70, 6], [70, 69, 8], [10, 76, 9], [60, 76, 6]]); backdrop(p);
    shape(p, blob([[16, 74], [22, 64], [32, 60], [48, 60], [58, 65], [66, 75], [60, 84], [20, 84]]), ['#12141e', '#3a4054', '#5c647a', '#8c96aa'], { sh: [5, 3], hi: [-2, -2] });
    dash(p, '#f0f8ff', [[12, 76, 9], [58, 77, 10], [18, 78, 6], [66, 74, 5]]);
    const T = poly([[32.6, 26], [47.4, 26], [51.4, 66], [28.6, 66]]); shape(p, T, WHITE, { sh: [5, 0] });
    for (const [a, b] of [[30, 39], [48, 57]]) shape(p, and(T, box(0, a, 80, b)), R, { sh: [5, 0], line: false });
    flat(p, (x, y) => T(x, y) && !(T(x - 1, y) && T(x + 1, y)), '#141828');
    for (const [x, y] of [[38, 43], [40, 60]]) { rect(p, x, y, x + 4, y + 5, '#141828'); rect(p, x + 1, y + 1, x + 3, y + 4, '#ffd868'); }
    shape(p, box(29, 23, 51, 27), R, { sh: [5, 0] }); for (let x = 30; x < 51; x += 3) rect(p, x, 19, x + 1, 23, '#141828');
    rect(p, 29, 19, 51, 20, '#141828');
    shape(p, box(34, 11, 46, 23), ['#141828', '#ffd040', '#fff8c8', '#ffffff'], { sh: [2, 0] }); rect(p, 39, 12, 41, 22, '#ffffff');
    shape(p, blob([[32, 11.6], [36, 6], [40, 4], [44, 6], [48, 11.6]]), R, { sh: [3, 1], hi: [-2, -1] }); rect(p, 39, 1, 41, 5, '#141828');
  },
  barre(p, R) {
    // la passerelle : vitres sur la mer du soir, la barre en grand
    bands(p, ['#f4b070', '#f8cc88', '#fce4ac'], [12, 24]); sea(p, 34, ['#5c98a4', '#407c90', '#30647c'], [38, 46]); disc(p, 58, 30, 6, '#fff8d8');
    rect(p, 0, 34, 80, 36, '#5c98a4'); dash(p, '#fce4ac', [[52, 37, 12], [55, 40, 7], [8, 42, 6]]);
    for (const x of [0, 25, 52, 77]) rect(p, x, 0, x + 3, 54, WOOD[1]); rect(p, 0, 0, 80, 4, WOOD[1]);
    rect(p, 0, 52, 80, 80, (x, y) => (y < 54 ? WOOD[3] : x % 13 === 0 ? WOOD[0] : WOOD[1])); backdrop(p);
    shape(p, poly([[33, 56], [47, 56], [51, 82], [29, 82]]), WOOD, { sh: [4, 0] });
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + Math.PI / 8, c = Math.cos(a), s = Math.sin(a);
      tube(p, [[40 + c * 4, 40 + s * 4, 1.9], [40 + c * 26, 40 + s * 26, 1.9]], R);
      tube(p, [[40 + c * 27, 40 + s * 27, 1.8], [40 + c * 31, 40 + s * 31, 3], [40 + c * 35, 40 + s * 35, 2.4]], WOOD);
    }
    shape(p, ringOf(40, 40, 17.6, 25), R, { sh: [2, 2.4], hi: [-1.8, -2] });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; disc(p, 40 + Math.cos(a) * 21.3, 40 + Math.sin(a) * 21.3, 1.4, GOLD[2]); }
    shape(p, oval(40, 40, 8), GOLD, { sh: [2, 2], hi: [-2, -2] }); shape(p, oval(40, 40, 3), GOLD, { sh: [0, 0] });
  },
  mouette(p, R) {
    // La mouette, casquette et foulard aux couleurs de la compagnie.
    bands(p, ['#7cc0e8', '#9cd4f0', '#c0e6f4'], [20, 40]);
    for (const [x, y, w] of [[2, 12, 14], [5, 9, 7], [62, 20, 16], [66, 17, 7]]) rect(p, x, y, x + w, y + 3, '#ffffff');
    sea(p, 52, ['#4c9cb8', '#38849f'], [60]); dash(p, '#a8dce8', [[4, 57, 8], [66, 56, 8], [60, 64, 7], [2, 66, 9]]); backdrop(p);
    // pieu d'amarrage
    shape(p, box(24, 70, 60, 84), WOOD, { sh: [8, 0] }); shape(p, oval(42, 70, 18, 4), WOOD, { sh: [4, 1], hi: [-3, -1] });
    shape(p, blob([[60, 46], [74, 58], [78, 66], [64, 66], [54, 62]]), ['#141c2c', '#2c3444', '#444e62', '#6c788c'], { sh: [2, 2] });
    shape(p, blob([[30, 34], [44, 32], [56, 40], [62, 54], [58, 66], [44, 71], [30, 68], [23, 56], [24, 42]]), WHITE, { sh: [5, 3] });
    shape(p, blob([[44, 46], [54, 44], [64, 54], [72, 62], [58, 65], [46, 62], [41, 54]]), ['#2c3c50', '#748ca4', '#a0b6c8', '#ccdce8'], { sh: [2, 3] });
    stroke(p, [[48, 54.5, 0.5], [58, 60.5, 0.5]], '#748ca4');
    shape(p, blob([[22, 22], [28, 13], [39, 11], [48, 17], [50, 28], [46, 38], [34, 42], [25, 37], [21, 30]]), WHITE, { sh: [4, 3] });
    // bec, œil sévère
    shape(p, blob([[23, 25], [14, 26], [5, 29], [3, 33], [5, 36], [8, 34], [17, 34], [24, 33]]), ['#5c3008', '#d08a18', '#ffc430', '#fff0a0'], { sh: [0, 3], hi: [0, -2] });
    stroke(p, [[5, 31.5, 0.5], [14, 31, 0.5], [23, 29.5, 0.5]], '#5c3008'); rect(p, 8, 33, 11, 35, '#d83428');
    shape(p, oval(32, 25, 4), ['#141828', '#f0b020', '#ffe070', '#ffffff'], { sh: [1.6, 1] }); rect(p, 31, 24, 34, 27, '#141828');
    p.set(31, 24, '#ffffff'); stroke(p, [[26.5, 19.5, 0.7], [36, 21.5, 0.8]], '#5c6c80');
    // foulard et casquette de la compagnie
    shape(p, blob([[25, 36], [34, 41], [47, 36], [51, 41], [42, 48], [30, 47], [23, 42]]), R, { sh: [3, 2], hi: [-2, -2] });
    shape(p, poly([[29, 45], [36, 46], [38, 58], [31, 62], [27, 54]]), R, { sh: [3, 1] });
    shape(p, blob([[23, 15], [24, 5], [38, 1], [52, 6], [53, 15], [40, 14]]), R, { sh: [4, 3], hi: [-3, -2] });
    shape(p, poly([[23, 13], [51, 15], [50, 20], [24, 18]]), ['#0c1020', '#1c2438', '#2c3854', '#54648c'], { sh: [0, 2] });
    shape(p, poly([[25, 17], [13, 19], [12, 22], [27, 22]]), ['#0c1020', '#1c2438', '#2c3854', '#54648c'], { sh: [0, 0] });
    put(p, 33, 8, ['.G.', 'GGG', '.G.', 'GGG'], { G: '#ffd84c' });
    for (const x of [36, 47]) { rect(p, x, 68, x + 3, 71, '#f0a020'); rect(p, x - 2, 71, x + 5, 73, '#f0a020'); }
  },
  baleine(p, R) {
    // La queue de la baleine qui plonge.
    bands(p, ['#38407c', '#6c5490', '#b4688c', '#ec8c78', '#fcc07c'], [12, 24, 34, 43]); disc(p, 64, 42, 9, '#fff0b8');
    sea(p, 49, ['#7c5c8c', '#4c4c80', '#343c6c'], [53, 62]);
    dash(p, '#ffd8a0', [[54, 51, 20], [58, 54, 13], [60, 58, 9], [62, 63, 5], [4, 56, 8], [10, 70, 9], [64, 72, 9]]); backdrop(p);
    const tail = blob([[34, 72], [36, 54], [35, 40], [28, 33], [15, 31], [5, 22], [1, 8], [12, 13], [26, 14], [36, 20], [40, 26], [44, 20], [54, 14], [68, 13], [79, 8],
      [75, 22], [65, 31], [52, 33], [45, 40], [44, 54], [47, 72]]);
    shape(p, tail, R, { sh: [3, 3.4], hi: [-1.6, -2.6] }); stroke(p, [[40, 28, 0.6], [39.6, 44, 0.6], [40, 58, 0.5]], R[1]);
    for (const q of [[[12, 18], [24, 24], [33, 28]], [[68, 18], [56, 24], [47, 28]], [[8, 15], [14, 24], [24, 29]], [[72, 15], [66, 24], [56, 29]]]) stroke(p, q.map(([x, y]) => [x, y, 0.5]), R[1]);
    ink(p, R[0]);
    for (const [x, y] of [[8, 34], [18, 38], [62, 36], [70, 30], [28, 42], [53, 42], [12, 44], [66, 46], [24, 50], [57, 52]]) { rect(p, x, y, x + 1, y + 3, '#e8f4ff'); }
    // gerbe au pied
    const foam = blob([[18, 70], [24, 61], [30, 66], [36, 58], [41, 64], [47, 57], [52, 65], [58, 61], [64, 70], [58, 77], [24, 77]]);
    shape(p, foam, ['#5c6ca4', '#a8b8dc', '#ecf4ff', '#ffffff'], { sh: [2, 3] });
    rect(p, 0, 74, 80, 80, '#343c6c'); dash(p, '#a8b8dc', [[8, 75, 16], [50, 76, 20], [28, 78, 18]]);
  },
  etoile(p, R) {
    // L'étoile polaire, l'aurore et la banquise.
    bands(p, ['#10183c', '#182450', '#223468'], [26, 46]); // aurore
    for (let x = 0; x < 80; x++) {
      const y = Math.round(20 + Math.sin(x * 0.09) * 6 + Math.sin(x * 0.21) * 2), h = 14 + Math.round(Math.sin(x * 0.4) * 3);
      for (let k = 0; k < h; k++) p.set(x, y + k, mix(p.get(x, y + k), k < 5 ? '#58e0b0' : '#3c9cb0', k < 5 ? 0.6 : 0.34), 0);
    }
    for (const [x, y] of [[6, 6], [16, 14], [70, 8], [76, 44], [4, 44], [60, 4], [26, 4], [72, 52], [10, 54]]) p.set(x, y, '#ffffff', 0);
    sea(p, 62, ['#1c3c64', '#142c50'], [70]);
    flat(p, or(poly([[0, 62], [10, 48], [18, 54], [28, 62]]), poly([[54, 62], [64, 52], [70, 55], [80, 46], [80, 62]])), (x, y) => (y < 56 && x % 4 < 3 ? '#dceaf8' : '#8cacd0'), 0);
    dash(p, '#5c94b8', [[4, 66, 10], [62, 67, 12], [20, 74, 8], [54, 76, 9]]); backdrop(p);
    const cx = 40, cy = 37, r1 = 33, r2 = 13.4;
    for (let y = 60; y < 80; y++) for (let x = 40 - (y % 3) * 2 - 4; x < 44 + (y % 3) * 2; x++) if (y > 62 && (y & 1)) p.set(x, y, mix(R[3], '#ffffff', 0.3), 0);
    shape(p, star(cx, cy, r1, r2), R, { sh: [0, 0] });
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / 5, q = (r, t) => [cx + Math.cos(t) * r, cy + Math.sin(t) * r];
      flat(p, and(star(cx, cy, r1 - 1.6, r2 - 0.8), poly([[cx, cy], q(r1, a), q(r2, a + Math.PI / 5)])), R[1]);
      flat(p, and(star(cx, cy, r1 - 1.6, r2 - 0.8), poly([[cx, cy], q(r1, a), q(r2, a - Math.PI / 5)])), i === 0 || i === 4 ? R[3] : R[2]);
    }
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; stroke(p, [[cx, cy, 0.5], [cx + Math.cos(a) * (r1 - 3), cy + Math.sin(a) * (r1 - 3), 0.5]], R[0]); }
  },
  vagues(p, R) {
    // La grande vague et le petit cargo.
    bands(p, ['#f0d8a8', '#f8e8c4', '#fdf4dc'], [22, 40]); disc(p, 62, 16, 7.5, '#e8684c');
    for (const [x, y, w] of [[48, 28, 20], [54, 31, 24], [2, 6, 14]]) rect(p, x, y, x + w, y + 2, '#fffaf0'); backdrop(p);
    const F = ['#5a6c88', '#b4cce0', '#f8fcff', '#ffffff'];
    // vague du fond et petit cargo
    shape(p, blob([[-4, 56], [16, 48], [36, 54], [56, 47], [84, 52], [84, 84], [-4, 84]]), [R[0], mix(R[1], R[0], 0.4), R[1], R[2]], { sh: [0, 0] });
    shape(p, poly([[55, 43], [77, 41], [74, 49], [58, 50]]), ['#141828', '#2c3448', '#3c4860', '#5c6c8c'], { sh: [0, 3] });
    rect(p, 58, 38, 62, 43, '#f4f0e0'); rect(p, 64, 38, 68, 42, '#c84c3c'); rect(p, 68, 38, 72, 42, '#4c8cb8');
    // la grande vague qui se courbe
    const big = blob([[-6, 40], [2, 22], [14, 8], [30, 3], [44, 7], [53, 17], [54, 27], [48, 33], [46, 25], [38, 20], [30, 24], [27, 34], [32, 48], [46, 58], [66, 60], [86, 56], [86, 86], [-6, 86]]);
    shape(p, big, R, { sh: [4, 3], hi: [-2.4, -2.4] });
    for (const q of [[[4, 34], [12, 18], [26, 11]], [[8, 46], [14, 27], [25, 17]], [[14, 58], [17, 38], [23, 26]], [[24, 68], [22, 50], [23, 36]], [[38, 74], [28, 60],
      [27, 48]]]) stroke(p, q.map(([x, y]) => [x, y, 0.8]), R[1]);
    for (const [x, y, r] of [[14, 8, 4], [21, 5, 4.4], [29, 3.6, 4.4], [37, 5, 4.6], [45, 9, 4.6], [51, 15, 4.4], [54, 22, 4], [53, 28, 3.4], [48, 33, 2.8], [44, 27,
      2.6]]) shape(p, oval(x, y, r), F, { sh: [1.6, 1.6], ink: F[0] });
    for (const [x, y, r] of [[14, 9.6, 3], [21, 7, 3.6], [29, 5.6, 3.6], [37, 7, 3.6], [44.6, 10.6, 3.6], [50, 16, 3.4], [52.6, 22, 3]]) disc(p, x, y, r, F[2]);
    for (const [x, y] of [[58, 34], [50, 39], [62, 27], [44, 36], [56, 41]]) rect(p, x, y, x + 2, y + 2, F[2]);
    for (const q of [[[2, 74], [16, 70], [30, 74], [42, 72]], [[34, 79], [50, 75], [66, 77], [80, 73]], [[50, 67], [62, 65], [76, 67]]]) stroke(p, q.map(([x, y]) => [x, y, 0.9]), F[2]);
  },
  voilier(p, R) {
    bands(p, ['#58a8e0', '#80c0ec', '#b0dcf4'], [22, 42]);
    for (const [x, y, w] of [[0, 16, 14], [3, 13, 8], [60, 26, 20], [66, 22, 10], [56, 8, 12]]) rect(p, x, y, x + w, y + 3, '#ffffff');
    sea(p, 58, ['#3c98b4', '#287c9c', '#1c6484'], [65, 73]); flat(p, blob([[-4, 60], [6, 52], [18, 55], [24, 60]]), '#5c9c78', 0);
    dash(p, '#a4dce4', [[4, 63, 8], [66, 62, 9], [70, 70, 8], [2, 72, 9], [58, 77, 10]]); backdrop(p);
    rect(p, 40, 3, 42, 64, WOOD[0]);
    shape(p, blob([[39, 5], [39, 36], [38.6, 54], [24, 56], [8, 54], [17, 40], [27, 22]], 6), R, { sh: [4, 2], hi: [-2.6, -2] });
    shape(p, blob([[43, 9], [54, 22], [66, 42], [72, 54], [56, 57], [43, 55], [44, 32]], 6), WHITE, { sh: [3, 3] });
    for (const [a, b] of [[[26, 25], [38, 27]], [[18, 40], [38, 43]]]) stroke(p, [[...a, 0.5], [...b, 0.5]], R[1]);
    shape(p, and(blob([[43, 9], [54, 22], [66, 42], [72, 54], [56, 57], [43, 55], [44, 32]], 6), poly([[43, 38], [80, 30], [80, 38], [43, 46]])), R, { sh: [3, 0], line: false });
    shape(p, poly([[41, 1], [52, 4], [41, 7]]), R, { sh: [0, 2] });
    shape(p, blob([[6, 59], [40, 61], [74, 57], [78, 57], [68, 70], [54, 74], [22, 74], [12, 68]], 6), WOOD, { sh: [2, 5], hi: [0, -2] });
    stroke(p, [[8, 62, 1], [40, 64.4, 1], [73, 60.6, 1]], CREAM[2]);
    const w = blob([[4, 74], [14, 70], [24, 74], [36, 71], [48, 75], [60, 71], [74, 73], [80, 78], [40, 80], [0, 79]]); flat(p, w, '#e4f6fa');
    flat(p, (x, y) => w(x, y - 3), '#1c6484');
  },
  poisson(p, R) {
    bands(p, ['#3ca4b0', '#2a8898', '#1e6c80', '#165468'], [20, 42, 60], (x, y) => y + x * 0.2);
    for (const [a, w] of [[16, 5], [40, 8], [70, 5]]) for (let y = 0; y < 56; y++) for (let x = Math.round(a - y * 0.4); x < a - y * 0.4 + w;
      x++) if (x >= 0 && x < 80) p.set(x, y, mix(p.get(x, y), '#a4e8dc', 0.24), 0);
    flat(p, blob([[-4, 84], [-2, 70], [10, 66], [22, 72], [40, 70], [58, 73], [70, 66], [84, 68], [84, 84]]), (x, y) => ((x * 3 + y * 5) % 13 ? '#d8b87c' : '#b8945c'), 0);
    for (const [x0, h, c] of [[8, 22, '#e4687c'], [73, 18, '#e4687c']]) for (const [dx, k] of [[-4, 0.6], [0, 1], [4, 0.75]]) stroke(p, [[x0, 74, 1.4], [x0 + dx,
      74 - h * k * 0.5, 1.3], [x0 + dx * 1.3, 74 - h * k, 1]], c);
    backdrop(p);
    shape(p, blob([[58, 38], [68, 28], [79, 20], [75, 36], [79, 54], [68, 48]]), R, { sh: [2, 3], hi: [-2, -2] });
    for (const q of [[[62, 37], [74, 26]], [[63, 40], [74, 46]]]) stroke(p, q.map(([x, y]) => [x, y, 0.6]), R[1]);
    shape(p, blob([[24, 24], [34, 11], [50, 12], [58, 27], [44, 26]]), R, { sh: [2, 3], hi: [-2, -2] });
    shape(p, blob([[34, 52], [42, 62], [52, 62], [50, 50]]), [R[0], R[1], R[1], R[2]], { sh: [0, 0] });
    for (const x of [36, 42, 48]) stroke(p, [[x, 22, 0.5], [x + 3, 14.5, 0.5]], R[1]);
    const B = blob([[3, 40], [9, 30], [22, 22], [38, 21], [53, 28], [63, 38], [53, 48], [38, 55], [22, 54], [9, 48]]);
    shape(p, B, R, { sh: [0, 6], hi: [-1, -4] });
    flat(p, and(B, blob([[4, 44], [20, 48], [40, 47], [58, 42], [50, 60], [10, 60]])), (x, y, c) => (c === R[0] ? c : mix(R[3], '#fff4e0', 0.6)));
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const x = 31 + i * 6 + (j % 2) * 3, y = 28 + j * 4.6; if (B(x + 5, y + 4) && x < 56) stroke(p, [[x,
      y - 1.6, 0.5], [x + 2, y, 0.5], [x, y + 1.6, 0.5]], R[1]); }
    stroke(p, [[25, 24, 0.7], [28.6, 34, 0.7], [27, 48, 0.7]], R[0]);
    shape(p, blob([[31, 40], [40, 42], [45, 49], [36, 50]]), R, { sh: [1.4, 1.6], hi: [-1, -1] });
    shape(p, oval(16, 34, 5), ['#141828', '#e4e8ee', '#ffffff', '#ffffff'], { sh: [1, 1] }); disc(p, 15.4, 34, 2.8, '#141828');
    rect(p, 14, 32, 16, 34, '#ffffff'); stroke(p, [[3.6, 42.6, 0.7], [9, 42.4, 0.7], [12, 40.4, 0.6]], R[0]);
    for (const [x, y, r] of [[8, 20, 2.6], [14, 12, 2], [6, 8, 1.6], [66, 62, 1.6]]) { disc(p, x, y, r, '#c8f0ec'); disc(p, x + 0.5, y + 0.5, r - 1, '#58b0b8'); }
  },
  couronne(p, R) {
    // La couronne sur son coussin.
    rect(p, 0, 0, 80, 80, (x, y) => (Math.abs(((x + 400) % 16) - 8) + Math.abs(((y + 400) % 20) - 10) * 0.8 < 1.4 ? '#a8842c' : x < 40 ? '#34284c' : '#2a2040'));
    for (const s of [0, 1]) flat(p, s ? poly([[80, 0], [80, 56], [70, 46], [66, 24], [56, 0]]) : poly([[0, 0], [0, 56], [10, 46], [14, 24], [24, 0]]), (x,
      y) => ((x + (y >> 3)) % 6 < 2 ? '#5c1c30' : '#8c2c44'), 0);
    backdrop(p);
    shape(p, blob([[4, 60], [16, 55], [40, 57], [64, 55], [76, 60], [74, 68], [78, 77], [62, 79], [40, 77], [18, 79], [2, 77], [6, 68]]), R, { sh: [5, 5], hi: [-2, -3] });
    for (const [x, y] of [[4, 78], [76, 78], [4, 60], [76, 60]]) shape(p, oval(x, y, 3.4), GOLD, { sh: [1.4, 1.4] });
    stroke(p, [[18, 66, 0.6], [28, 68, 0.6]], R[1]); stroke(p, [[62, 66, 0.6], [52, 68, 0.6]], R[1]);
    // bonnet de velours, couronne d'or
    shape(p, blob([[18, 48], [18, 30], [28, 20], [40, 17], [52, 20], [62, 30], [62, 48]]), R, { sh: [6, 2], hi: [-3, -3] });
    shape(p, poly([[9, 23], [22, 35], [27, 14], [36, 32], [40, 8], [44, 32], [53, 14], [58, 35], [71, 23], [66, 56], [40, 58], [14, 56]]), GOLD, { sh: [3, 2], hi: [-2, -2] });
    for (const [x, y] of [[28.6, 26], [40, 24], [51.4, 26]]) { flat(p, blob([[x - 2.6, y + 14], [x, y + 6], [x + 2.6, y + 14], [x, y + 19]]), R[1]); }
    shape(p, blob([[13, 47], [40, 51], [67, 47], [67, 57], [40, 61], [13, 57]], 6), GOLD, { sh: [2, 3], hi: [-1, -2] });
    for (const [x, y, c, l] of [[20, 53, '#d8344c', '#ff9ca8'], [30, 55, '#3cc4a0', '#b0fce4'], [40, 55.6, '#3c78e0', '#b4d4ff'], [50, 55, '#3cc4a0', '#b0fce4'], [60, 53, '#d8344c', '#ff9ca8']]) {
      disc(p, x, y, 2.6, GOLD[0]); disc(p, x, y, 1.9, c); p.set(Math.floor(x) - 1, Math.floor(y) - 1, l);
    }
    for (const [x, y, r] of [[10, 25, 3.6], [27.4, 16.6, 3.6], [40, 11, 4.2], [52.6, 16.6, 3.6], [70, 25, 3.6]]) shape(p, oval(x, y, r), ['#5c5468', '#c4bcd0',
      '#fbf8ff', '#ffffff'], { sh: [1.4, 1.4] });
  },
  trident(p, R) {
    // Le trident brandi hors des vagues, sous l'orage.
    bands(p, ['#1c2238', '#28324e', '#3a4a68', '#546a88'], [16, 32, 46]);
    for (const q of [[[-2, 8], [14, 3], [30, 9], [44, 4], [62, 10], [82, 4], [82, -6], [-2, -6]]]) flat(p, blob(q), '#141828', 0);
    flat(p, poly([[66, 8], [58, 26], [64, 26], [56, 46], [71, 22], [65, 22], [72, 8]]), '#fff4a4', 0); backdrop(p);
    // le poing du dieu, sorti des vagues
    shape(p, blob([[27, 84], [29, 66], [31, 58], [48, 58], [51, 66], [54, 84]]), ['#3c1c18', '#a8644c', '#d8946c', '#f8c498'], { sh: [6, 0], hi: [-2, 0] });
    tube(p, [[40, 20, 2.6], [40, 50, 2.6], [40, 84, 2.6]], R, { shine: [[0.3, 0.3, 0.4, 0.3]] });
    tube(p, [[19, 14, 2.6], [19.6, 24, 2.8], [26, 30.6, 3], [40, 32, 3.2], [54, 30.6, 3], [60.4, 24, 2.8], [61, 14, 2.6]], R, { shine: [[0.12, 0.08, 0.3, 0.4]] });
    tube(p, [[40, 12, 2.8], [40, 32, 3]], R);
    for (const [x, y, k] of [[19, 1, 1], [40, -2, 1.15], [61, 1, 1]]) shape(p, poly([[x, y], [x + 8 * k, y + 16 * k], [x + 2.6, y + 14 * k], [x - 2.6, y + 14 * k],
      [x - 8 * k, y + 16 * k]]), R, { sh: [3, 1], hi: [-2.4, 0] });
    shape(p, box(35, 34, 45, 38), GOLD, { sh: [3, 1] });
    for (const [y, w] of [[49, 12], [54, 12.6], [59, 12.4], [64, 11]]) tube(p, [[33.4, y + 0.6, 3], [40, y, 3.1], [33 + w, y + 0.6, 2.8]], ['#3c1c18', '#a8644c', '#d8946c', '#f8c498']);
    tube(p, [[30, 63, 3.4], [30.6, 55, 3.2], [35, 48.6, 2.8]], ['#3c1c18', '#a8644c', '#d8946c', '#f8c498']);
    shape(p, blob([[27, 72], [40, 74], [53, 72], [53.6, 78], [40, 80], [26.6, 78]]), GOLD, { sh: [4, 1], hi: [-2, -1] });
    ink(p, R[0]); const w1 = blob([[-4, 70], [6, 62], [16, 70], [26, 74], [36, 70], [46, 76], [58, 72], [68, 62], [84, 68], [84, 88], [-4, 88]]);
    shape(p, w1, ['#0c2034', '#1c4c68', '#2c7090', '#8cd0dc'], { sh: [2, 4], hi: [0, -2] });
    for (const [x, y] of [[4, 60], [10, 58], [70, 59], [76, 62], [24, 70], [54, 69]]) rect(p, x, y, x + 2, y + 2, '#e8f8fc');
    dash(p, '#8cd0dc', [[4, 76, 9], [22, 78, 8], [60, 76, 10]]);
  },
  helice(p, R) {
    // en cale sèche, sous la voûte rouge de la coque
    bands(p, ['#8c9cac', '#a8b4bc', '#7c8890'], [30, 58]);
    flat(p, poly([[-2, -2], [82, -2], [82, 26], [64, 40], [50, 44], [30, 44], [16, 40], [-2, 26]]), (x,
      y) => (y < 10 ? '#2c3444' : y < 12 ? '#f0ece0' : (x % 16 === 0 || y % 14 === 0) ? '#7c2620' : '#9c342a'), 0);
    rect(p, 0, 66, 80, 80, (x, y) => (y < 68 ? '#c4c0b0' : (y === 74 || (x + (y > 74 ? 8 : 0)) % 20 === 0) ? '#5c5c58' : '#84847c'));
    for (const x of [4, 64]) { rect(p, x, 56, x + 12, 66, WOOD[1]); rect(p, x, 60, x + 12, 61, WOOD[0]); rect(p, x, 56, x + 12, 57, WOOD[3]); } backdrop(p);
    shape(p, blob([[34, 76], [30, 60], [36, 52], [44, 52], [50, 60], [46, 76]]), ['#1c1418', '#5c2420', '#7c2e26', '#a84c3c'], { sh: [0, 0] });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.35, b = blob([[37, 32], [30, 24], [26, 12], [31, 3], [42, 1], [50, 6], [50, 16], [45, 26], [43, 33]]);
      shape(p, turn(b, a, 40, 40), R, { sh: [3.4, 3], hi: [-2.4, -2.4] });
      const c = Math.cos(a), s = Math.sin(a), q = (x, y) => [40 + (x - 40) * c - (y - 40) * s, 40 + (x - 40) * s + (y - 40) * c, 0.6];
      stroke(p, [q(39, 30), q(36, 18), q(38, 7)], R[1]);
    }
    shape(p, oval(40, 40, 10), GOLD, { sh: [3, 3], hi: [-2.4, -2.4] }); shape(p, oval(40, 40, 4), GOLD, { sh: [0, 0] });
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; disc(p, 40 + Math.cos(a) * 7, 40 + Math.sin(a) * 7, 0.9, GOLD[0]); }
  },
  bouee(p, R) {
    // accrochée au bordé blanc, la mer derrière la lisse
    bands(p, ['#5cb0e4', '#8cccf0'], [10]); sea(p, 14, ['#3490b0'], []); dash(p, '#a4dcec', [[6, 17, 9], [60, 18, 11]]);
    rect(p, 0, 20, 80, 24, (x, y) => (y === 20 ? '#e0b070' : y === 23 ? '#5c3418' : '#a86c38'));
    rect(p, 0, 24, 80, 80, (x, y) => (y % 14 === 10 ? '#b4c0cc' : y % 14 === 11 ? '#ffffff' : '#dfe6ec'));
    for (const x of [6, 73]) for (let y = 30; y < 80; y += 14) rect(p, x, y, x + 2, y + 2, '#8c9cac'); backdrop(p);
    rect(p, 38, 12, 42, 24, '#3c4454'); const C = [40, 46];
    for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) { const d = Math.hypot(x + 0.5 - C[0] - 3, y + 0.5 - C[1] - 3); if (d < 31 && d > 14 && y > 24) p.set(x, y,
      mix(p.get(x, y), '#3c4c64', 0.4), 0); }
    const rg = ringOf(C[0], C[1], 13.4, 31); shape(p, rg, WHITE, { sh: [3, 3] });
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      shape(p, (x, y) => { let t = Math.atan2(y - C[1], x - C[0]) - a; t = Math.atan2(Math.sin(t), Math.cos(t)); return rg(x, y) && Math.abs(t) < 0.46; }, R, { sh: [3, 3], hi: [-2.4, -2.4] });
    }
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, q = [];
      for (let k = 0; k <= 8; k++) { const t = a + (k / 8) * Math.PI / 2, r = 32 + Math.sin(k / 8 * Math.PI) * 3.4; q.push([C[0] + Math.cos(t) * r, C[1] + Math.sin(t) * r, 1.3]); }
      stroke(p, q.map(([x, y]) => [x, y, 2]), '#6a4c28'); stroke(p, q, (x, y) => ((x + y) % 4 < 2 ? '#e8cc90' : '#c49c5c'));
    }
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      tube(p, [[C[0] + Math.cos(a) * 13, C[1] + Math.sin(a) * 13, 2.4], [C[0] + Math.cos(a) * 32, C[1] + Math.sin(a) * 32, 2.4]], ['#6a4c28', '#b48c50', '#e8cc90', '#fff0c4']);
    }
  },
  pieuvre(p, R) {
    // La pieuvre devant la barre d'une épave.
    const D = [mix(R[0], '#0a0616', 0.4), mix(R[0], R[1], 0.35), mix(R[0], R[1], 0.7), R[1]]; // les bras du fond
    bands(p, ['#2c8488', '#1f6a76', '#175362', '#103f50', '#0c3040'], [18, 40, 62, 84], (x, y) => y * 0.8 + x * 0.55);
    // rayons, épave, sable, algues
    for (const [a, w] of [[14, 6], [34, 4], [58, 7]]) for (let y = 0; y < 62; y++) for (let x = Math.round(a - y * 0.5); x < a - y * 0.5 + w;
      x++) if (x >= 0 && x < 80) p.set(x, y, mix(p.get(x, y), '#7cd0c4', 0.22), 0);
    const w1 = '#1c5a68';
    for (let y = 0; y < 50; y++) for (let x = 40; x < 80; x++) { const X = x + 0.5 - 66, Y = y + 0.5 - 23, r = Math.hypot(X, Y), t = ((Math.atan2(Y,
      X) - 0.2) / (Math.PI / 4) % 1 + 1) % 1, k = Math.min(t, 1 - t) * r * Math.PI / 4;
      if ((r > 10.5 && r < 13.6) || r < 3.2 || (k < 0.9 && r < 18) || (k < 1.6 && r > 15 && r < 18.6)) p.set(x, y, w1, 0); }
    rect(p, 0, 68, 80, 80, (x, y) => (y > 70 + Math.sin(x * 0.17) * 2 ? (y > 75 + Math.sin(x * 0.2 + 2) * 2 ? '#5c6048' : '#7c7e5c') : p.get(x, y)));
    for (const [x0, h, s] of [[3, 22, 0], [8, 14, 2], [75, 18, 1]]) for (let i = 0; i < h; i++) { const x = Math.round(x0 + Math.sin(i * 0.35 + s) * 1.8); rect(p, x,
      74 - i, x + 2, 75 - i, '#2a7a56'); if (i % 5 === 0) rect(p, x - 1, 74 - i, x + 3, 75 - i, '#2a7a56'); }
    for (const [x, y] of [[12, 12], [16, 5], [9, 22]]) { rect(p, x, y - 1, x + 2, y + 3, '#a4e0d4'); rect(p, x - 1, y, x + 3, y + 2, '#a4e0d4'); rect(p, x, y, x + 2, y + 2, '#4a9c9c'); } backdrop(p);
    const arm = (q, r = R, o = {}) => ribbon(p, q, r, { ring: true, lo: -0.3, mat: 2, ...o }), suck = (list) => { for (const [x, y, k = 2] of list) rect(p, x, y, x + k, y + k, '#ffe6d0'); };
    arm([[30, 50, 4.5], [18, 52, 4.4], [8, 44, 3.6], [6, 33, 2.8], [12, 28, 2], [15, 33, 1.3]], D);
    arm([[50, 50, 4.5], [62, 53, 4.4], [72, 47, 3.6], [75, 36, 2.8], [70, 31, 2], [66, 35, 1.3]], D);
    // manteau : une ombre en croissant à droite, un reflet
    const cx = (y) => 40.5 + (y < 30 ? (30 - y) * 0.08 : 0), rx = (y) => (y < 23 ? 18.5 * Math.sqrt(Math.max(0, 1 - ((y - 23) / 20) ** 2)) : 18.5 - (y - 23) * 0.2),
      inM = (x, y) => y > 3 && y < 47 && Math.abs(x - cx(y)) < rx(y);
    for (let y = 0; y < 48; y++) for (let x = 15; x < 66; x++) { const X = x + 0.5, Y = y + 0.5; if (!inM(X, Y)) continue; const e = !inM(X - 1, Y) || !inM(X + 1,
      Y) || !inM(X, Y - 1), sh = !inM(X + 6 + Y * 0.06, Y + 2); p.set(x, y, e ? R[0] : sh ? R[1] : R[2], 3); }
    for (const [x, y, a, b] of [[29, 11, 4.6, 3], [27, 19, 2, 2.6]]) for (let j = -4; j < 5; j++) for (let i = -5; i < 6;
      i++) if ((i / a) ** 2 + ((j + i * 0.4) / b) ** 2 < 1) p.set(x + i, y + j, R[3], 3);
    for (const [x, y] of [[43, 14], [48, 22], [38, 25], [45, 30]]) { rect(p, x, y, x + 3, y + 2, R[1]); }
    for (const s of [-1, 1]) ribbon(p, [[40 + s * 11.5, 37, 7.4], [40 + s * 11.6, 37.4, 7.4]], R, { ring: true, lo: -9, mat: 3 });
    arm([[35, 48, 6.4], [27, 58, 5.8], [14, 60, 4.8], [6, 66, 3.8], [9, 73, 3], [16, 72, 2.2], [15, 68, 1.4]]);
    arm([[45, 48, 6.4], [54, 58, 5.8], [66, 59, 4.8], [74, 65, 3.8], [71, 73, 3], [64, 72, 2.2], [65, 68, 1.4]]);
    suck([[29, 60], [24, 62], [18, 62], [13, 62], [9, 65], [50, 60], [55, 62], [61, 61], [66, 61], [70, 64]]);
    arm([[38, 48, 6], [34, 60, 5.8], [28, 70, 5], [30, 82, 4.4]]); arm([[42, 48, 6], [46, 60, 5.8], [52, 70, 5], [51, 82, 4.4]]);
    suck([[35, 56, 2], [33, 61, 2], [30, 66, 2], [29, 71, 2], [30, 76, 2], [43, 56, 2], [45, 61, 2], [48, 66, 2], [50, 71, 2], [49, 76, 2]]);
    for (let y = 38; y < 53; y++) for (let x = 28; x < 53;
      x++) if (((x + 0.5 - 40) / 11) ** 2 + ((y + 0.5 - 43) / 8.6) ** 2 < 1 && !(Math.abs(x + 0.5 - 40) > 4.4 && y < 44)) p.set(x, y, y > 46 ? R[1] : R[2], 3);
    // yeux d'or, pupille en barre, paupière lourde
    const K = { K: '#140a18', G: '#ffd23c', g: '#e09820', P: '#140a18', w: '#ffffff', d: R[1] };
    for (const s of [-1, 1]) put(p, Math.round(40 + s * 11.5) - 5, 32, s < 0 ? ['dddddddd..', 'KKddddddd.', 'KGKKKKKKKK', 'KGGGGGGGGK', 'KwwPPPPPGK', 'KPPPPPPPgK',
      '.KgggggggK', '..KKKKKKK.'] : ['..dddddddd', '.dddddddKK', 'KKKKKKKKGK', 'KGGGGGGGGK', 'KGwwPPPPGK', 'KgPPPPPPPK', 'KgggggggK.', '.KKKKKKK..'], K);
    rect(p, 38, 45, 42, 47, R[0]);
  },
  requin(p, R) {
    // Le requin sous son aileron.
    bands(p, ['#f0a878', '#f8c890', '#fce0ac'], [10, 20]); disc(p, 14, 20, 6, '#fffbe0'); rect(p, 58, 19, 74, 22, '#5c3c58');
    rect(p, 60, 15, 64, 19, '#5c3c58'); rect(p, 66, 13, 67, 19, '#5c3c58');
    sea(p, 25, ['#8ce0e0', '#2c9cac', '#20808f', '#186474', '#104c5c'], [27, 38, 50, 64]);
    for (const [a, w] of [[20, 5], [44, 7], [74, 5]]) for (let y = 27; y < 74; y++) for (let x = Math.round(a - y * 0.35 + 8); x < a - y * 0.35 + 8 + w;
      x++) if (x >= 0 && x < 80) p.set(x, y, mix(p.get(x, y), '#8ce8e0', 0.2), 0);
    backdrop(p);
    shape(p, blob([[34, 34], [40, 18], [52, 5], [55, 4], [53, 16], [58, 34]]), R, { sh: [4, 0], hi: [-2.4, -1] });
    shape(p, blob([[66, 44], [72, 34], [80, 26], [84, 40], [82, 62], [74, 56]]), R, { sh: [2, 3] });
    const B = blob([[1, 48], [10, 40], [26, 33], [44, 32], [62, 38], [76, 46], [64, 54], [48, 62], [30, 65], [14, 62], [5, 56]]);
    shape(p, B, R, { sh: [0, 0], hi: [-1, -4] });
    flat(p, and(B, blob([[3, 53], [16, 55], [32, 56], [48, 54], [68, 49], [60, 70], [10, 72]])), (x, y, c) => (c === R[0] ? c : y > 60 ? '#c4d0d8' : '#f4f8f8'));
    shape(p, blob([[34, 54], [44, 54], [50, 66], [54, 77], [42, 70]]), R, { sh: [2, 3] });
    shape(p, blob([[26, 61], [32, 62], [30, 73], [24, 70]]), [R[0], R[1], R[1], R[2]], { sh: [0, 0] });
    // gueule : dents pointues ; œil froid ; ouïes
    shape(p, blob([[6, 55], [14, 53.4], [24, 53], [28, 50], [26, 57], [18, 62], [10, 61]]), ['#28101c', '#5c1c2c', '#7c2838', '#a83c4c'], { sh: [0, 0] });
    for (let i = 0; i < 6; i++) put(p, 8 + i * 3, 54 - (i > 3 ? 1 : 0), ['WWW', '.W.'], { W: '#ffffff' });
    for (let i = 0; i < 4; i++) put(p, 11 + i * 3, 59 - (i > 2 ? 1 : 0), ['.W.', 'WWW'], { W: '#ffffff' });
    disc(p, 18, 45, 2.6, '#141828'); rect(p, 17, 43, 18, 44, '#ffffff'); stroke(p, [[13, 41.5, 0.7], [21, 43, 0.8]], R[0]);
    for (const x of [34, 38, 42]) stroke(p, [[x, 43, 0.6], [x - 1.4, 47, 0.6], [x, 51, 0.6]], R[1]);
    for (const [x, y] of [[10, 34], [6, 38], [14, 30]]) disc(p, x, y, 1.6, '#c8f4f0'); dash(p, '#e8fcfc', [[28, 26, 34], [22, 28, 8], [58, 28, 9]]);
  },
  grue(p, R) {
    // Le portique décharge un conteneur.
    bands(p, ['#78b8dc', '#9cd0e8', '#c4e4ec'], [20, 40]);
    for (const [x, y, w] of [[0, 10, 12], [30, 44, 14], [4, 7, 6]]) rect(p, x, y, x + w, y + 3, '#ffffff'); sea(p, 60, ['#3c8ca4', '#2c7088'], [66]);
    dash(p, '#9cd4dc', [[2, 63, 6], [20, 64, 6]]);
    rect(p, 34, 66, 80, 80, (x, y) => (y < 68 ? '#d0c8b4' : y === 73 || (x + (y > 73 ? 8 : 0)) % 18 === 0 ? '#5c5c60' : '#8c8c88'));
    // navire sous la flèche
    backdrop(p); shape(p, poly([[-4, 54], [32, 54], [26, 68], [-4, 68]]), ['#141828', '#28344c', '#3c4c6c', '#6c80a4'], { sh: [0, 4] });
    rect(p, 0, 65, 27, 68, '#b83c30');
    for (const [x, y, c] of [[0, 48, '#d8a03c'], [8, 48, '#4c9c84'], [0, 42, '#c4543c'], [20, 48, '#c4543c']]) {
      rect(p, x, y, x + 8, y + 6, c); for (let i = 1; i < 8; i += 2) rect(p, x + i, y + 1, x + i + 1, y + 5, mix(c, '#141828', 0.3));
      rect(p, x, y + 5, x + 8, y + 6, '#141828'); rect(p, x + 7, y, x + 8, y + 6, '#141828');
    }
    const bar = (a, b, r = 2.2) => tube(p, [[...a, r], [...b, r]], R); bar([47, 66], [51, 24]); bar([74, 66], [69, 24]); bar([49, 48], [72, 48], 1.8);
    bar([50, 46], [70, 27], 1.4); shape(p, box(44, 62, 52, 68), R, { sh: [2, 2] }); shape(p, box(70, 62, 78, 68), R, { sh: [2, 2] });
    for (const x of [46, 50, 72, 76]) disc(p, x, 68, 1.8, '#141828');
    bar([60, 24], [60, 6], 2); stroke(p, [[60, 5.5, 0.6], [6, 22.5, 0.6]], '#2c3444'); stroke(p, [[60, 5.5, 0.6], [78, 21, 0.6]], '#2c3444');
    stroke(p, [[60, 5.5, 0.6], [32, 22, 0.6]], '#2c3444'); shape(p, box(2, 21, 80, 27), R, { sh: [0, 3], hi: [0, -2] });
    for (let x = 6; x < 79; x += 6) rect(p, x, 23, x + 1, 26, R[0]); shape(p, box(62, 14, 76, 22), WHITE, { sh: [3, 2] });
    rect(p, 64, 16, 69, 19, '#4c7c9c');
    shape(p, box(10, 26, 20, 30), ['#141828', '#4c586c', '#8494aa', '#d4deea'], { sh: [2, 1] });
    for (const x of [12, 18]) rect(p, x, 30, x + 1, 36, '#141828'); shape(p, box(6, 35, 25, 45), R, { sh: [0, 3], hi: [0, -2] });
    for (let x = 8; x < 24; x += 3) rect(p, x, 37, x + 1, 44, R[0]);
  },
  conteneurs(p, R) {
    bands(p, ['#f0b080', '#f8cc98', '#fce4b8'], [16, 32]); disc(p, 13, 26, 7, '#fff8dc');
    for (const x of [2, 60]) { rect(p, x, 4, x + 2, 50, '#b88878'); rect(p, x + 14, 4, x + 16, 50, '#b88878'); rect(p, x - 8, 8, x + 24, 11, '#b88878'); }
    rect(p, 0, 68, 80, 80, (x, y) => (y < 70 ? '#c4b8a4' : y > 74 && y < 77 && x % 14 < 8 ? '#f4cc50' : '#6c6870')); backdrop(p);
    const T = [R, [R[0], mix(R[1], R[0], 0.35), R[1], R[2]], [R[0], R[2], mix(R[2], R[3], 0.6), mix(R[3], '#ffffff', 0.4)]];
    const C = (x, y, w, h, K, door) => { shape(p, box(x, y, x + w, y + h), K, { sh: [0, 3], hi: [0, -2] }); if (door) { for (const k of [0.25, 0.5, 0.75]) rect(p,
      Math.round(x + w * k), y + 2, Math.round(x + w * k) + 1, y + h - 2, k === 0.5 ? K[0] : K[3]); for (const k of [0.25, 0.75]) rect(p, Math.round(x + w * k) - 1,
      y + (h >> 1), Math.round(x + w * k) + 2, y + (h >> 1) + 2, K[0]); } else for (let i = x + 3; i < x + w - 2; i += 3) rect(p, i, y + 3, i + 1, y + h - 3, K[1]);
      for (const [a, b] of [[x, y], [x + w - 3, y], [x, y + h - 3], [x + w - 3, y + h - 3]]) { rect(p, a, b, a + 3, b + 3, K[0]); p.set(a + 1, b + 1, K[3]); } };
    C(4, 50, 34, 19, T[1]); C(39, 50, 37, 19, T[0]); C(12, 31, 42, 19, T[0]); C(55, 31, 19, 19, T[2], true); C(22, 12, 38, 19, T[2]);
    shape(p, oval(33, 40.5, 5.6), CREAM, { sh: [0, 0], ink: R[0] }); put(p, 31, 37, ['.KK.', 'K..K', '.KK.', '.KK.', 'KKKK', '.KK.', '.KK.'], { K: R[0] });
  },
  globe(p, R) {
    // Le globe du bureau.
    rect(p, 0, 0, 80, 80, (x, y) => (y < 60 ? (x % 20 === 0 ? '#28402c' : '#3c5c40') : '#28402c'));
    for (const y of [20, 44]) { rect(p, 0, y, 80, y + 2, '#a86c34'); rect(p, 0, y + 2, 80, y + 3, '#3c2010'); }
    const BK = ['#a83c34', '#c89838', '#3c6c94', '#e0d4b4', '#6c3c5c', '#4c8468'];
    for (const [y0, b] of [[4, 20], [26, 44]]) {
      let x = 0, i = y0;
      while (x < 80) { const w = 3 + (i * 7) % 3, t = y0 + (i * 5) % 5; rect(p, x, t, x + w, b, (X, y) => (y === t + 3 ? '#f4e0a0' : X === x + w - 1 ? '#1c2418' : BK[i % 6])); x += w; i++; }
    }
    rect(p, 0, 66, 80, 80, (x, y) => (y < 68 ? WOOD[3] : y % 6 === 0 ? WOOD[1] : WOOD[2])); backdrop(p);
    shape(p, blob([[24, 74], [30, 68], [50, 68], [56, 74], [54, 79], [26, 79]]), GOLD, { sh: [4, 2], hi: [-2, -2] });
    shape(p, box(37, 60, 43, 70), GOLD, { sh: [2, 0] }); const arc = [];
    for (let k = 0; k <= 12; k++) { const a = -Math.PI * 0.42 + k / 12 * Math.PI * 1.08; arc.push([39 + Math.cos(a) * 31.6, 35 + Math.sin(a) * 31.6, 2]); }
    tube(p, arc, GOLD);
    const G = oval(39, 35, 27); shape(p, G, R, { sh: [5, 4], hi: [-4, -4] });
    const LD = ['#8c6c34', '#c8a860', '#f4e0a8', '#fff4d0'], inG = oval(39, 35, 25.8);
    for (const q of [[[18, 22], [26, 13], [36, 11], [44, 15], [40, 21], [34, 23], [32, 29], [26, 29], [22, 27]], [[29, 32], [37, 33], [42, 38], [38, 46], [34, 55], [31,
      48], [28, 40]], [[52, 17], [60, 22], [66, 32], [60, 34], [54, 28], [50, 23]], [[54, 38], [61, 38], [62, 46], [55, 52], [51, 45]]]) {
      const f = blob(q); shape(p, and(f, inG), LD, { sh: [2, 2], ink: LD[0] });
    }
    for (let a = 0; a < 200; a++) {
      const t = a / 200 * Math.PI * 2, x = 39 + Math.cos(t) * 26, y = 35 + Math.sin(t) * 7;
      if (Math.sin(t) > 0) p.set(Math.floor(x), Math.floor(y), mix(R[0], R[2], 0.4), 3);
    }
    disc(p, 27, 21, 2.6, (x, y) => mix(p.get(x, y), '#ffffff', 0.5));
    for (const [x, y] of [[51, 6], [28, 64]]) shape(p, oval(x, y, 3), GOLD, { sh: [1, 1] });
  },
  soleil(p, R) {
    // soleil gravé des vieilles cartes, sur la mer
    bands(p, ['#24305c', '#344478', '#4c5c90'], [28, 50]);
    for (const [x, y] of [[6, 8], [72, 6], [4, 40], [76, 36], [70, 58], [9, 60]]) put(p, x - 1, y - 1, ['.W.', 'WWW', '.W.'], { W: '#f8ecc0' });
    for (const [x, y] of [[16, 4], [62, 3], [3, 24], [77, 22]]) p.set(x, y, '#f8ecc0'); sea(p, 70, ['#2c5c84', '#1c4468'], [76]); backdrop(p);
    const cx = 40, cy = 37;
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, c = Math.cos(a), s = Math.sin(a), q = (u, v) => [cx + c * u - s * v, cy + s * u + c * v];
      if (i % 2) tube(p, [[...q(18, 0), 2.6], [...q(23, 2.4), 2], [...q(27, -1.6), 1.6], [...q(32, 1), 0.7]], R);
      else shape(p, poly([q(16, -5), q(35, 0), q(16, 5)]), R, { sh: [2, 2], hi: [-2, -2] });
    }
    shape(p, oval(cx, cy, 20), R, { sh: [4, 4], hi: [-3, -3] }); const k = R[0], B = R[1];
    for (const s of [-1, 1]) {
      const x = cx + s * 7.4;
      put(p, Math.round(x) - 4, 31, s < 0 ? ['.BBBBBB.', 'KKKKKKKK', 'KWWPPWWK', '.WWPPWW.', '..KKKK..'] : ['.BBBBBB.', 'KKKKKKKK', 'KWWPPWWK', '.WWPPWW.', '..KKKK..'],
        { K: k, W: '#ffffff', P: '#1c1424', B });
      stroke(p, [[x - s * 4.4, 28.6, 0.8], [x, 26.4, 0.9], [x + s * 4.6, 27.8, 0.6]], k);
    }
    put(p, 37, 32, ['..hB..', '..hB..', '..hB..', '..hBB.', '.hhBBB', '.KhhBK', '..KKK.'], { h: R[3], B, K: k });
    put(p, 32, 43, ['K..............K', '.KK..........KK.', '..KKKKKKKKKKKK..', '....BBBBBBBB....'], { K: k, B });
    for (const x of [26, 51]) disc(p, x + 1, 41, 2.4, B);
    rect(p, 24, 71, 56, 72, R[3]); rect(p, 28, 74, 52, 75, R[2]); rect(p, 34, 77, 47, 78, R[2]);
  },
  etoile_mer(p, R) {
    // L'étoile de mer sur la plage, vue d'en haut.
    rect(p, 0, 0, 80, 80, '#ecd09c');
    for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) { const v = Math.sin(x * 0.12 + y * 0.42 + Math.sin(x * 0.08) * 2); if (v > 0.86) p.set(x, y, '#dcb878');
      if ((x * 13 + y * 29) % 97 === 0) p.set(x, y, '#b88c50'); }
    const W = blob([[-6, -6], [86, -6], [86, 6], [70, 14], [52, 7], [34, 12], [16, 22], [6, 34], [-6, 40]]);
    flat(p, (x, y) => W(x, y - 3), '#c8a468', 0); flat(p, W, '#ffffff', 0); flat(p, (x, y) => W(x + 2, y + 3), '#5cc4c8', 0);
    flat(p, (x, y) => W(x + 6, y + 9), '#3ca8b4', 0); backdrop(p);
    // coquillages
    shape(p, blob([[62, 70], [66, 62], [72, 62], [77, 70], [72, 75], [67, 75]]), ['#6c3c3c', '#d88c84', '#fcc8b8', '#fff0e4'], { sh: [2, 2] });
    for (const x of [67, 70, 73]) stroke(p, [[x, 64, 0.5], [69.6 + (x - 70) * 0.4, 74, 0.5]], '#d88c84');
    shape(p, blob([[5, 68], [12, 62], [17, 66], [15, 73], [8, 75]]), CREAM, { sh: [2, 2] });
    stroke(p, [[8, 72, 0.5], [11, 68, 0.5], [14, 68, 0.5]], CREAM[1]);
    const cx = 41, cy = 41, arm = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + 0.16 + i * Math.PI / 5, r = i % 2 ? 13 : 34;
      arm.push([cx + Math.cos(a - (i % 2 ? 0 : 0.09)) * r, cy + Math.sin(a - (i % 2 ? 0 : 0.09)) * r]);
      if (!(i % 2)) arm.push([cx + Math.cos(a + 0.09) * r, cy + Math.sin(a + 0.09) * r]);
    }
    const F = blob(arm); flat(p, (x, y) => F(x - 3, y - 3) && !F(x, y), '#c09c60', 0); shape(p, F, R, { sh: [3, 3], hi: [-2.4, -2.4] });
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + 0.16 + i * Math.PI * 2 / 5;
      for (const r of [9, 14, 19, 24, 28.6]) disc(p, cx + Math.cos(a) * r, cy + Math.sin(a) * r, r < 20 ? 1.4 : 1, R[3]);
      for (const [r, d] of [[13, 0.34], [13, -0.34], [19, 0.17], [19, -0.17]]) disc(p, cx + Math.cos(a + d) * r, cy + Math.sin(a + d) * r, 0.8, R[1]);
    }
    disc(p, cx, cy, 2.6, R[3]);
  },
  cloche(p, R) {
    // la cloche du bord devant la brume du matin
    bands(p, ['#8ca4b4', '#a8bcc8', '#c8d4d8'], [24, 46]); sea(p, 56, ['#8ca8b0', '#74949e'], [62]);
    flat(p, poly([[50, 56], [54, 50], [78, 50], [82, 56]]), '#8098a4', 0); rect(p, 60, 43, 66, 50, '#8098a4'); rect(p, 69, 40, 71, 50, '#8098a4');
    for (const [a, b] of [[4, 0], [12, 0]]) stroke(p, [[a + 0.5, 0, 0.9], [a - 14.5, 80, 0.9]], '#5c5040');
    rect(p, 0, 70, 80, 80, (x, y) => (y < 73 ? WOOD[3] : y === 73 ? WOOD[0] : WOOD[2])); backdrop(p);
    shape(p, box(-2, 3, 82, 11), WOOD, { sh: [0, 3], hi: [0, -2] }); for (const x of [8, 70]) shape(p, oval(x, 7, 1.8), GOLD, { sh: [0, 0] });
    shape(p, ringOf(40, 14, 2.4, 6), GOLD, { sh: [1.4, 1.4] }); shape(p, box(36, 9, 44, 13), GOLD, { sh: [2, 1] });
    tube(p, [[40, 62, 2], [40, 70, 2]], GOLD); shape(p, oval(40, 68, 4.4), GOLD, { sh: [1.6, 1.6], hi: [-1.4, -1.4] });
    const B = blob([[40, 17], [48, 18.6], [53, 25], [55.6, 38], [58, 50], [65, 59], [64, 64], [40, 66.4], [16, 64], [15, 59], [22, 50], [24.4, 38], [27, 25], [32, 18.6]]);
    shape(p, B, R, { sh: [6, 1], hi: [-3, -2] }); flat(p, and(B, blob([[29, 26], [32, 24], [31, 40], [28, 52], [26, 50], [28, 38]])), R[3]);
    for (const [y, h] of [[29, 2], [51, 3]]) flat(p, and(B, box(0, y, 80, y + h)), (x, yy, c) => (c === R[0] ? c : x > 54 ? GOLD[1] : x < 30 ? GOLD[3] : GOLD[2]));
    flat(p, and(B, blob([[14, 58.6], [40, 61.4], [66, 58.6], [66, 68], [14, 68]])), (x, y, c) => (c === R[0] ? c : x > 58 ? GOLD[1] : x < 24 ? GOLD[3] : GOLD[2]));
    put(p, 36, 35, ['...KK...', '..K..K..', '...KK...', '.KKKKKK.', '...KK...', 'K..KK..K', 'KK.KK.KK', '.KKKKKK.', '...KK...'], { K: R[1] });
    tube(p, [[40, 72, 1.4], [42, 76, 1.6], [40, 82, 1.6]], CREAM);
  },
  iceberg(p, R) {
    bands(p, ['#3c5078', '#6c80a4', '#a8b4c8', '#e8ccc0'], [10, 18, 25]);
    for (const [x, y] of [[8, 6], [66, 4], [74, 12], [20, 3]]) p.set(x, y, '#ffffff');
    sea(p, 31, ['#8cd8e4', '#2c84a4', '#1c6484', '#144c6c', '#0e3850'], [33, 44, 56, 68]);
    for (const [a, w] of [[14, 5], [66, 6]]) for (let y = 33; y < 72; y++) for (let x = Math.round(a - y * 0.3 + 10); x < a - y * 0.3 + 10 + w;
      x++) if (x >= 0 && x < 80) p.set(x, y, mix(p.get(x, y), '#8ce0ec', 0.18), 0);
    backdrop(p);
    // sous l'eau : la masse, à la couleur de la compagnie ; au-dessus : glace blanche teintée
    const U = poly([[10, 31], [70, 31], [75, 42], [67, 56], [57, 64], [47, 77], [37, 73], [25, 66], [13, 54], [5, 42]]);
    shape(p, U, R, { sh: [4, 4], hi: [-3, -1] });
    const facet = (q, c) => flat(p, and(U, and((x, y) => U(x - 1, y) && U(x + 1, y) && U(x, y + 1), poly(q))), c);
    facet([[30, 31], [40, 31], [36, 52], [22, 44]], R[3]); facet([[52, 31], [70, 31], [67, 54], [48, 50]], R[1]);
    facet([[36, 52], [48, 50], [47, 77], [37, 73]], R[1]);
    for (const q of [[[30, 32], [22, 44], [36, 52], [40, 32]], [[52, 32], [48, 50], [67, 55]], [[36, 52], [37, 72]], [[36, 52], [48, 50], [47, 74]]]) for (let i = 0;
      i < q.length - 1; i++) stroke(p, [[...q[i], 0.5], [...q[i + 1], 0.5]], mix(R[0], R[1], 0.5));
    const I = [mix(R[0], '#28405c', 0.5), mix(R[2], '#d4e4f0', 0.66), mix(R[2], '#f4faff', 0.88), '#ffffff'], A = poly([[8, 32], [17, 19], [25, 21], [34, 4], [43, 11],
      [49, 8], [58, 21], [66, 24], [72, 32]]);
    shape(p, A, I, { sh: [2, 0] });
    flat(p, and(A, or(poly([[34, 5], [43, 11], [44, 32], [38, 32]]), or(poly([[49, 9], [58, 21], [58, 32], [51, 32]]), poly([[66, 24], [71, 32], [62, 32]])))), (x, y, c) => (c === I[0] ? c : I[1]));
    for (const q of [[[34, 5], [38, 31]], [[49, 9], [51, 31]], [[25, 21], [27, 31]]]) stroke(p, q.map(([x, y]) => [x, y, 0.5]), I[0]);
    ink(p, I[0]); rect(p, 0, 31, 80, 33, (x, y) => (y === 31 ? '#e8fcff' : mix(p.get(x, y), '#8cd8e4', 0.6))); dash(p, '#c4f0f8', [[0, 36, 5], [74, 37, 6]]);
  },
  tortue(p, R) {
    bands(p, ['#5cd0cc', '#3cb4bc', '#2894a4', '#1c7888'], [16, 40, 62], (x, y) => y + x * 0.25);
    for (const [a, w] of [[24, 6], [50, 8], [84, 6]]) for (let y = 0; y < 80; y++) for (let x = Math.round(a - y * 0.5); x < a - y * 0.5 + w;
      x++) if (x >= 0 && x < 80) p.set(x, y, mix(p.get(x, y), '#c4f8e8', 0.26), 0);
    for (const [x, y, w] of [[60, 70, 5], [66, 73, 6], [8, 74, 5], [70, 66, 4]]) { rect(p, x, y, x + w, y + 2, '#f8cc50'); rect(p, x + w, y - 1, x + w + 1, y + 3, '#f8cc50'); } backdrop(p);
    const SKN = ['#1c3424', '#4c7c50', '#84b06c', '#c4dc98'], fin = (q) => shape(p, blob(q), SKN, { sh: [2, 3], hi: [-2, -2] });
    fin([[50, 26], [60, 14], [73, 6], [78, 9], [72, 22], [60, 34]]); fin([[24, 44], [12, 52], [3, 66], [6, 71], [18, 66], [32, 56]]);
    fin([[56, 56], [66, 60], [72, 69], [66, 71], [54, 64]]); fin([[37, 64], [40, 72], [38, 79], [33, 76], [31, 65]]);
    for (const [x, y] of [[66, 14], [70, 12], [63, 20], [10, 62], [14, 58], [8, 66]]) rect(p, x, y, x + 2, y + 2, SKN[1]);
    fin([[14, 26], [10, 17], [15, 9], [25, 8], [32, 15], [34, 26], [26, 32]]); disc(p, 18.6, 16.6, 2.6, '#ffffff');
    disc(p, 18.2, 16.8, 1.7, '#141828'); p.set(17, 15, '#ffffff'); stroke(p, [[11.6, 23, 0.6], [16, 25.4, 0.6], [21, 24, 0.6]], SKN[0]);
    for (const [x, y] of [[25, 11], [28, 15], [27, 20]]) rect(p, x, y, x + 2, y + 2, SKN[1]);
    const SH = blob([[24, 28], [38, 19], [54, 24], [64, 38], [64, 54], [54, 66], [38, 66], [26, 56], [20, 42]]);
    shape(p, SH, [R[0], R[0], R[1], R[1]], { sh: [0, 0] });
    const HX = (x, y, r) => { const f = poly(Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * Math.PI / 3 + 0.5) * r, y + Math.sin(i * Math.PI / 3 + 0.5) * r]));
      shape(p, and(f, (X, Y) => SH(X + 2.4, Y + 2.4) && SH(X - 2.4, Y - 2.4) && SH(X - 2, Y + 2) && SH(X + 2, Y - 2)), R, { sh: [2.4, 2.4], hi: [-2, -2], line: false }); };
    HX(42, 43, 8.6); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 1.02; HX(42 + Math.cos(a) * 17, 43 + Math.sin(a) * 17, 8.4); }
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.5; HX(42 + Math.cos(a) * 28, 43 + Math.sin(a) * 28, 7.6); }
    for (const [x, y, r] of [[6, 12, 2], [9, 6, 1.4], [4, 20, 1.4]]) { disc(p, x, y, r, '#e4fcf4'); }
  },
  marteau(p, R) {
    // Le marteau d'armes devant la forge (emblème caché).
    bands(p, ['#2c1c24', '#3c2428', '#54302c'], [22, 46]);
    for (const [x, y, w] of [[0, 12, 18], [22, 12, 20], [46, 12, 20], [70, 12, 10], [0, 28, 8], [12, 28, 20], [58, 28, 20], [0, 44, 16], [64, 44, 16]]) rect(p, x, y, x + w, y + 1, '#1c1218');
    flat(p, blob([[4, 80], [2, 60], [10, 48], [14, 58], [20, 40], [28, 56], [32, 48], [38, 66], [36, 80]]), '#e8582c', 0);
    flat(p, blob([[8, 80], [8, 66], [14, 58], [20, 52], [26, 64], [32, 62], [34, 80]]), '#fca83c', 0);
    flat(p, blob([[13, 80], [14, 70], [20, 63], [26, 72], [27, 80]]), '#fff0a0', 0);
    for (const [x, y] of [[10, 38], [24, 32], [34, 40], [16, 26], [40, 52], [6, 44], [30, 22]]) p.set(x, y, '#ffc860'); backdrop(p);
    shape(p, blob([[30, 64], [36, 61], [82, 61], [84, 68], [72, 71], [70, 84], [46, 84], [44, 72], [32, 70]], 6), STEEL, { sh: [3, 4], hi: [-1, -2] });
    const H = (f) => turn(f, 0.42, 42, 40); shape(p, H(box(37.4, 26, 44.6, 68)), WOOD, { sh: [2.4, 0], hi: [-1.8, 0] });
    for (const y of [50, 54, 58]) flat(p, H(box(37.4, y, 44.6, y + 1.6)), WOOD[0]);
    shape(p, H(blob([[37, 65], [45, 65], [46, 70], [41, 72], [36, 70]])), GOLD, { sh: [2, 1] });
    shape(p, H(poly([[14, 8], [26, 8], [28, 11], [50, 11], [72, 20], [50, 29], [28, 29], [26, 33], [14, 33]])), R, { sh: [3, 4], hi: [-2.4, -2.6] });
    shape(p, H(box(35, 9, 47, 31)), GOLD, { sh: [3, 2], hi: [-2, -2] }); shape(p, H(oval(41, 20, 3.4)), R, { sh: [1, 1], hi: [-1, -1] });
    flat(p, H(box(19, 9.4, 20.4, 31.6)), R[1]);
  },
  lettre(p, R, mask) {
    // l'initiale peinte sur l'étrave
    bands(p, ['#6cb4e0', '#94ccec', '#c0e4f4'], [14, 30]);
    for (const [x, y, w] of [[2, 10, 12], [5, 7, 6], [66, 18, 14]]) rect(p, x, y, x + w, y + 3, '#ffffff'); sea(p, 62, ['#3c94ac', '#287890'], [70]);
    dash(p, '#a4dce4', [[2, 66, 6], [72, 65, 7], [1, 74, 7]]); backdrop(p);
    rect(p, 39, 0, 41, 8, '#3c4454'); shape(p, poly([[2, 6], [78, 6], [71, 40], [58, 80], [22, 80], [9, 40]]), R, { sh: [9, 0], hi: [-5, 0] });
    flat(p, poly([[13, 58], [67, 58], [58, 80], [22, 80]]), (x, y, c) => (c === R[0] ? c : x > 52 ? '#7c2420' : '#b43c30'));
    flat(p, poly([[12.4, 56], [67.6, 56], [67, 58.6], [13, 58.6]]), (x, y, c) => (c === R[0] ? c : '#f8f0dc'));
    shape(p, poly([[-1, 3], [81, 3], [78, 11], [2, 11]]), WHITE, { sh: [0, 3] });
    for (const x of [9, 67]) { shape(p, oval(x + 2, 22, 3.6, 4.4), STEEL, { sh: [0, 0] }); rect(p, x + 1, 21, x + 4, 24, '#141828'); }
    if (mask) { flat(p, (x, y) => mask(x - 1.6, y - 1.6), R[0]); flat(p, mask, '#fff6e0'); }
    const w = blob([[-4, 74], [8, 68], [18, 74], [28, 71], [40, 77], [52, 71], [62, 74], [72, 68], [84, 74], [84, 90], [-4, 90]]);
    flat(p, w, '#f0fafc'); flat(p, (x, y) => w(x, y - 3.4), '#287890');
  },
};
// L'initiale de la compagnie, en Stardos Stencil : un masque pris à une petite toile.
const LETTER_FONT = "700 52px 'Stardos Stencil'";
function letterMask(ch) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
  cv.width = W; cv.height = H;
  g.font = `${LETTER_FONT}, Georgia, serif`;
  g.textAlign = 'center';
  g.fillText(ch, 40, 52, 48);
  const a = g.getImageData(0, 0, W, H).data;
  return (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[((y | 0) * W + (x | 0)) * 4 + 3] > 110;
}
// Une figure par emblème et par couleur, encadrée comme les portraits, peinte une fois (l'initiale : quand sa police est là).
// Les essais de l'écran « Nouvelle partie » (huit humeurs, toutes les couleurs) ne s'entassent pas : KEPT au plus.
const drawn = new Map(), KEPT = 60;
const keep = (key, img) => { if (drawn.size >= KEPT) drawn.delete(drawn.keys().next().value); drawn.set(key, img); return img; };
function figureOf(logoId, color) {
  const key = `${logoId}|${color}`;
  if (drawn.has(key)) return drawn.get(key);
  const p = new Pix(), R = ramp4(color), letter = isInitialLogo(logoId);
  if (letter) FIG.lettre(p, R, letterMask(initialOf(logoId.slice(INITIAL.length + 1))));
  else (FIG[logoId] || FIG.ancre)(p, R);
  ink(p, mix(R[0], '#0a0616', 0.5));
  const img = framed(p.rgba());
  if (!letter || document.fonts.check(LETTER_FONT)) keep(key, img);
  return img;
}
const captainOf = (mood, color, logo) => { const key = `${mood}|${color}|${logo}`; return drawn.get(key) || keep(key, framed(paintCaptain(mood, color, logo).rgba())); };
// La figure d'une compagnie, à peu près `want` pixels de l'interface de côté (un multiple entier de pixels de l'écran par
// pixel du dessin, comme leaderPortrait).
export function companyFigure(c, want) {
  const img = c.human ? captainOf(c.mood, c.color, c.logo) : figureOf(c.logo, c.color), cv = h('canvas.leader-face', { width: img.width, height: img.height, 'aria-hidden': 'true' });
  const px = crispSide(want, img.width);
  cv.style.width = `${px}px`; cv.style.height = `${px}px`;
  cv.getContext('2d').putImageData(img, 0, 0);
  return cv;
}
