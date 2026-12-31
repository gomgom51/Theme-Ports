// « Au soleil couchant », à quai (récit de Clement, 2026-12-23) : on décharge un peu de tout, on vient saluer le capitaine, on se
// serre autour des coffres, il en ouvre un, le banquier hoche la tête, et les mêmes gens dansent jusqu'au matin. Pour bigend-soleil.js.
import { hash, R } from './pixel.js';
import { GW, GH, grad, shine, orb, bank, path, vessel, tint, rim, sail, human, frame, mine, smooth, span, keep, sheet, calm, mirror, crane, crateBox, SKINS, oval, wire, dark, lite } from './bigfilm.js';
import { bankman, eyes, arm, onto, step, pop, zoom } from './bigcast.js';
import { captain } from './bigcaptain.js';

// Les repères de la chanson (victoire.mp3), en secondes : les plans ; « les coffres pleins » à 34 ; elle se tait à 39, puis tout repart.
export const CUT = { quai: 13.5, ronde: 27.1, coffre: 33.33, signe: 35.75, fete: 39.5, aube: 49.34, fin: 58 };
const BEATS = [27.08, 28, 28.87, 29.78, 30.67, 31.65, 32.42, 33.33, 34.25, 35.17, 35.99, 36.88, 37.77, 38.68, 39.5, 40.45, 41.35, 42.25, 43.23, 43.98, 44.92, 45.78, 46.7, 47.57, 48.43, 49.34, 50.27, 51.16, 52.05, 53.03, 54.05, 55.3, 56.3, 57.3, 58.3]; // les temps forts, mesurés sur le fichier (les trois derniers : la note tenue)
export const beatOf = (T) => { const i = BEATS.findIndex((b) => b > T); return i < 1 ? 0 : i - 1 + (T - BEATS[i - 1]) / (BEATS[i] - BEATS[i - 1]); }; // le temps en cours et sa fraction : un entier à chaque temps fort

// ---------- Les gens du port : les mêmes du premier bateau à la dernière danse ----------
// h : la taille ; toque : le boulanger ; eux, dans l'ordre où ils arrivent.
export const CAST = [
  { k: 1, h: 0.66, coat: '#3c7cc0', legs: '#5a4636', hat: 'cap', hatC: '#c8402e' }, // le petit de la jetée
  { k: 2, coat: '#c8405a', legs: '#7a4a34', skirt: true, hat: 'bare', hair: '#3a2418' }, // sa mère
  { k: 3, coat: '#ff8c1a', legs: '#3a4a6a', hat: 'helmet', hatC: '#ffd84a' }, // le docker
  { k: 0, coat: '#e8c030', legs: '#4a4a3a', hat: 'sou', hatC: '#e8c030', beard: '#ece6da' }, // le vieux pêcheur
  { k: 4, coat: '#6a5a9a', legs: '#4a3a4a', skirt: true, hat: 'bare', hair: '#c8c4bc', scarf: '#f2cf4a' }, // la grand-mère
  { k: 5, coat: '#2b4d6e', legs: '#22303e', hat: 'beanie', hatC: '#b8322a' }, // le matelot
  { k: 0, coat: '#f4f0e6', legs: '#6a7080', hat: 'bare', toque: true, beard: '#6a4a2a' }, // le boulanger
  { k: 3, h: 0.8, coat: '#3a9a7a', legs: '#5a3a2a', skirt: true, hat: 'bare', hair: '#1a1a1a' }, // la grande
];
export function folk(g, i, x, y, s, { look = null, ...p } = {}) {
  const c = CAST[i], S = s * (c.h || 1); human(g, x, y, { s: S, ...c, ...p }); const P = (a, b, w, h, k) => R(g, Math.round(x) + a * S, Math.round(y) + b * S, w * S, h * S, k);
  if (c.toque && p.hat !== 'none') { P(-2.4, -25, 6, 2.4, '#ffffff'); P(-3, -29, 7.2, 4.4, '#ffffff'); P(-3, -29, 1.4, 4.4, '#d8dce4'); P(-2.4, -23.2, 6, 0.6, '#c8ccd4'); }
  if (look && !p.back) eyes(g, x, y, S, look[0], look[1]);
}
export function pup(g, x, y, s, t, { d = 1, run = false, hop = 0 } = {}) { // le chien de la jetée
  const P = (a, b, w, h, c) => R(g, d > 0 ? x + a * s : x - (a + w) * s, y - hop + b * s, w * s, h * s, c), C = '#a8703c', L = '#c89058', D = '#6a4222', k = run ? Math.sin(t * 18) : 0;
  for (const [a, q] of [[-6, k], [-3.4, -k], [2, k], [4.6, -k]]) P(a + q, -4, 1.8, 4 - Math.abs(q) * 0.5, D); P(-6.6, -8, 13, 5, C); P(-6.6, -8, 13, 1, L); P(-8.6, -11 + Math.sin(t * 22) * 1.4, 2, 5, C); P(5, -13, 6.4, 6, C); P(5, -13, 6.4, 1, L); P(10.6, -10.6, 3.4, 2.6, L); P(13, -11, 1.4, 1.4, '#14161c'); P(4.2, -13, 2, 5, D); P(8.4, -11.4, 1.2, 1.2, '#14161c'); P(11, -8, 1.6, 2.2, '#e0607c'); P(4.4, -7.6, 2.4, 1.2, '#c8302c');
}
// Un coffre à l'ancienne, fermé, vu de face ; (x, y) : le milieu de sa base ; s : 1 = 44 pixels de large.
export function chest(g, x, y, s) {
  const P = (a, b, w, h, c) => R(g, x + a * s, y + b * s, w * s, h * s, c); P(-22, -20, 44, 20, '#7a4a26'); for (const b of [-14, -7]) P(-22, b, 44, 1, '#4a2a14'); P(-22, -20, 44, 1.4, '#3a2010');
  for (let j = 0; j < 14 * s; j++) { const q = j / (14 * s), w = 22 - (1 - q) ** 3 * 5; R(g, x - w * s, y - 34 * s + j, w * 2 * s, 1, q < 0.2 ? '#b8784a' : q < 0.6 ? '#94602f' : '#7a4a26'); } P(-20, -28, 40, 1, '#5a3418');
  for (const a of [-17, 13]) { P(a, -33, 4, 33, '#c89a3c'); P(a, -33, 1.2, 33, '#f2d078'); for (const b of [-30, -23, -12, -3]) P(a + 1.4, b, 1.4, 1.4, '#7a5a1c'); } P(-22, -21, 44, 2.4, '#c89a3c'); P(-22, -21, 44, 0.8, '#f2d078'); P(-5, -24, 10, 11, '#e0b04a'); P(-5, -24, 10, 1.4, '#ffe49a'); P(-1, -20.4, 2, 2.4, '#2a1808'); P(-0.6, -18.4, 1.2, 3, '#2a1808');
}
const C4 = ['#ffd8a0', '#ee8c70', '#a45478', '#6a3c70'];
function dusk(g, t, k, quayY) { // le ciel, la mer, le quai ; k : de l'or du couchant (0) au crépuscule (1)
  g.drawImage(grad(['#4a3a78', '#a8567c', '#ec8a64', '#ffc07a', '#ffe4a8'], GW, 216), 0, 0); const sy = 160 + k * 40; orb(g, 126, sy, 30, '#fff6d8', '#ffdc90'); shine(g, 126, sy, 260, 150, '#ff9c50', 0.7); g.drawImage(bank(141, 460, 70, C4, { below: true }), 170 + t * 3, 10); g.drawImage(bank(143, 340, 50, C4, { below: true }), -90 + t * 3, 44); calm(g, t, 206, quayY, ['#f0a070', '#a86a78', '#5c4a78'], ['#ffe0a0', '#d88a78'], 60); path(g, t, 126, 208, quayY - 2, 14, 60, ['#fff4c8', '#ffd080'], 0.7);
  if (k > 0) { g.save(); g.globalAlpha = 0.45 * k; R(g, 0, 0, GW, quayY, '#2a1c4c'); g.restore(); }
}
export const stones = (g, y) => { g.drawImage(keep(`sq-quay${y}`, () => sheet(GW, GH - y, (q, W, H) => { q.drawImage(grad(['#a86c58', '#7c4c4c', '#4c3040'], W, H), 0, 0); R(q, 0, 0, W, 2, '#ffca90'); for (let r = 0, yy = 10; yy < H; r++, yy += 9 + r * 3) { R(q, 0, yy, W, 1, '#5c3a42'); for (let x = (r % 2) * 22 - 12; x < W; x += 44 + r * 9) R(q, x, yy, 1, 9 + r * 3, '#5c3a42'); } for (let i = 0; i < 40; i++) R(q, hash(i, 2) % W, 4 + hash(i, 3) % (H - 6), 8 + i % 18, 1, i % 2 ? '#c88468' : '#6a444a'); })), 0, y); };

// ---------- Le déchargement : un peu de tout ; autour du capitaine, il en vient toujours un de plus ----------
const LOADS = [ // ce que portent les dockers, (x, y) : le milieu du bas, à bout de bras au-dessus de la tête
  (g, x, y) => { R(g, x - 15, y - 9, 30, 9, '#a8743c'); R(g, x - 15, y - 9, 30, 1, '#d8a462'); R(g, x - 15, y - 5, 30, 1, '#7a4e26'); for (let i = 0; i < 7; i++) oval(g, x - 12 + i * 4, y - 11 - (i % 2) * 2, 3, 3, i % 3 ? '#ff9a2c' : '#ffb84a'); }, // des oranges
  (g, x, y) => { oval(g, x, y - 7, 13, 7, '#f2c84a', '#c8942c'); R(g, x - 12, y - 6, 25, 5, '#e0a83a'); oval(g, x, y - 8, 12, 5, '#ffe08a'); for (const [a, b] of [[-5, -9], [3, -7], [6, -10]]) R(g, x + a, y + b, 3, 2, '#c8942c'); }, // une meule de fromage
  (g, x, y) => { oval(g, x, y - 7, 15, 7, '#c8a878', '#94744c'); R(g, x - 14, y - 9, 3, 5, '#7a5a38'); R(g, x - 3, y - 10, 8, 5, '#6a3a24'); }, // un sac de café
  (g, x, y) => { R(g, x - 15, y - 8, 30, 8, '#6a8aa0'); R(g, x - 15, y - 8, 30, 1, '#a8c4d4'); for (let i = 0; i < 4; i++) { oval(g, x - 10 + i * 7, y - 9, 5, 2, '#c8d8e0', '#8aa4b4'); R(g, x - 5 + i * 7, y - 12, 2, 5, '#a8bccc'); } }, // du poisson
  (g, x, y) => { for (let i = 0; i < 9; i++) R(g, x - 13 + i * 3, y - 6 - Math.sin(i / 8 * Math.PI) * 6, 3, 8, i % 2 ? '#ffd84a' : '#e8b83a'); R(g, x - 2, y - 15, 4, 4, '#6a8a3a'); }, // un régime de bananes
];
const machine = (g, x, y, t, drive) => { // un tracteur tout neuf, l'avant vers la droite
  const P = (a, b, w, h, c) => R(g, x + a, y + b, w, h, c), W = (a, r) => { oval(g, x + a, y - r, r, r, '#20242c', '#0c0e14'); oval(g, x + a, y - r, r * 0.45, r * 0.45, '#ffd84a'); if (drive) R(g, x + a + Math.cos(t * 9) * r * 0.6 - 1, y - r + Math.sin(t * 9) * r * 0.6 - 1, 2, 2, '#8a929c'); }; P(-3, -20, 32, 12, '#3a9a4a'); P(-3, -20, 32, 3, '#7ad08a'); P(-22, -36, 21, 24, '#2c7a3a'); P(-19, -33, 15, 13, '#bfe4f0'); P(-24, -38, 25, 3, '#7ad08a'); P(18, -31, 3, 11, '#3c444c'); P(28, -17, 3, 6, '#fff4b0'); W(-12, 12); W(22, 7);
};
const KNOT = [220, 318]; // le capitaine, au milieu
const COME = [[186, 332, 0.7, -1], [262, 324, 1.5, -1], [300, 312, 3.3, 1], [140, 316, 4.6, -1], [104, 326, 5.8, -1], [338, 324, 7.2, 1], [66, 314, 8.6, -1], [372, 312, 9.8, 1]]; // CAST : sa place (x, y), son heure, d'où il vient (-1 : la gauche)
export function timQuay(g, t, o) {
  dusk(g, t, t / 30, 250); const v = vessel(o, 0, 470), bx = 612, wl = 238, P = 4.5, n = Math.min(2, Math.floor(t / P)), p = Math.min(P, t - n * P), low = [0.62, 0.72, 0.38][n], end = [0.04, 0.6, 0.04][n], tr = 0.92 + (end - 0.92) * smooth(span(p, 0.9, 2.4)) + (0.92 - end) * smooth(span(p, 3.9, 4.5)), ho = 0.22 + 0.18 * (1 - smooth(span(p, 0, 0.9))) + (low - 0.22) * smooth(span(p, 2.2, 3.4)) - (low - 0.22) * smooth(span(p, 3.6, 4.2)), S = 1.36, X0 = 318;
  sail(g, v, bx, wl, { img: rim(tint(v.img, v.key, '#e8b0a0', 0.4), `${v.key}t`, '#ffd890', -1) }); mirror(g, t, wl, 250, { a: 0.5, squash: 2 }); stones(g, 248);
  // la grue : un conteneur, un tracteur, un autre conteneur ; ce qui est posé reste, le tracteur s'en va tout seul
  const land = (i) => t > i * P + 3.4, box = (x, y, c) => crateBox(g, x - 24, y - 21, 48, 21, c); if (land(0)) box(X0 + 24, 268, mine(o)); if (land(2)) box(X0 + 24, 247, '#d8a83c');
  crane(g, X0, 258, S, '#b8743a', { up: 0, trolley: tr, hoist: ho, lamp: true, t }); const tx = X0 + 0.4 * 34 * S + tr * (86 + 13.6) * S, ty = 258 - 92 * S + 6 + ho * 92 * S * 0.8;
  if (!land(n) || p < 3.4) { const y = ty + (n === 1 ? 50 : 33); for (const d of [-20, 20]) wire(g, tx + d, y - (n === 1 ? 36 : 21), tx, ty + 2, '#4a3020'); if (n === 1) machine(g, tx, y, t, false); else box(tx, y, n ? '#d8a83c' : mine(o)); } if (land(1)) { const u = Math.max(0, t - P - 4.2); machine(g, X0 + 0.4 * 34 * S + 0.6 * 99.6 * S + u * u * 26, 275, t, u > 0); }
  // les dockers passent derrière, les bras chargés de bonnes choses
  for (let i = 0; i < 6; i++) { const x = 640 - ((t * 46 + i * 118) % 708), y = 278 + (i % 2) * 4, st = step(t + i * 0.13, true, 8); human(g, x, y - (st === 1 ? 1 : 0), { s: 2.4, k: i + 1, coat: ['#2f4a6a', '#ff8c1a', '#4a6a4a', '#8a4a2a'][i % 4], hat: ['beanie', 'helmet', 'cap'][i % 3], hatC: ['#c8402e', '#ffd84a', '#22283a'][i % 3], arms: [2.75, 2.75], step: st, rimC: '#ffd890', side: -1 }); LOADS[i % 5](g, x + 1, y - 61 - (st === 1 ? 1 : 0)); }
  // les coffres, à deux ; le banquier les compte
  [[474, 0.8], [526, 4.6], [578, 8.4]].forEach(([x1, t0], i) => { const u = (t - t0) / 2.6; if (u < 0) return; const x = u < 1 ? 700 - (700 - x1) * u : x1, y = u < 1 ? 312 - Math.abs(Math.sin(t * 8)) * 2 : 322; if (u < 1.9) for (const d of [-1, 1]) { const w = u < 1 ? x + d * 32 : x1 + d * 32 + Math.max(0, u - 1.12) * 210, st = u < 1 || u > 1.12 ? step(t + d, true, 8) : 0; human(g, w, 322, { s: 2.9, k: i + d + 3, coat: d < 0 ? '#4a6a4a' : '#2f4a6a', hat: d < 0 ? 'cap' : 'beanie', hatC: d < 0 ? '#5a4a3a' : '#e0a83a', arms: u < 1 ? [0.35, 0.35] : u < 1.12 ? [1.2, 1.2] : [0.3, 0.3], step: st, rimC: '#ffd890', side: -1 }); } chest(g, x, y, 0.98); });
  { const x = 428, y = 320, s = 3.4, tick = [3.5, 7.3, 11.1].some((a) => t > a && t < a + 0.7); bankman(g, x, y, s, { arms: [0.5, null], rimC: '#ffd890', side: -1 }); arm(g, x + 14, y - 50, x + 5 + (tick ? Math.sin(t * 20) * 3 : 0), y - 40, 9, '#2c3c52', SKINS[0]); R(g, x - 15, y - 46, 17, 21, '#7a2a2a'); R(g, x - 13, y - 44, 13, 17, '#f4ecd8'); for (let i = 0; i < 3; i++) if (t > 3.8 * i + 3.8) R(g, x - 11, y - 41 + i * 5, 9, 2, '#3a8a4a'); if (tick) pop(g, x + 4, y - 96, 1, '#ffe49a'); }
  // le capitaine, et ceux qui viennent le revoir : le chien d'abord, puis le petit
  const last = COME.reduce((m, [x, , a]) => (t > a ? x : m), 180), talk = Math.sin(t * 9) * Math.sin(t * 2.3), dogT = span(t, 0.2, 1.7), all = [];
  all.push([KNOT[1], () => { const greet = COME.some(([, , a]) => t > a + 1.3 && t < a + 2.3), d = last < KNOT[0] ? -1 : 1, big = Math.sin(t * 1.7) > 0; captain(g, KNOT[0], KNOT[1], 3.9, { arms: greet ? (d < 0 ? [1.9, 0.6] : [0.6, 1.9]) : big ? [1.2 + talk * 0.3, 1.2 - talk * 0.3] : [0.5, 1.9 + talk * 0.4], sing: talk > 0 ? 1 : 0.2, rimC: '#ffd890', side: -1 }); eyes(g, KNOT[0], KNOT[1], 3.9, d, 0.3); }]);
  COME.forEach(([x1, y, a, from], i) => { const D = from < 0 ? x1 + 50 : 670 - x1, dur = i ? D / 105 : D / 150, u = (t - a) / dur; if (u <= 0) return; const walk = u < 1, x = from < 0 ? -50 + D * Math.min(1, u) : 670 - D * Math.min(1, u), joy = !walk && t - a - dur < 1.1, hopY = walk ? (step(t, true, 8) === 1 ? 1 : 0) : joy ? Math.abs(Math.sin(t * 9)) * 7 : Math.max(0, Math.sin(t * 5 + i * 2)) * 1.5, wave = 2.5 + Math.sin(t * 12) * 0.3, cheer = !joy && !walk && Math.sin(t * 1.3 + i * 1.9) > 0.7;
    all.push([y, () => folk(g, i, x, y - hopY, 3.5, { step: step(t + i * 0.1, walk, 9), arms: walk ? (from < 0 ? [0.4, wave] : [wave, 0.4]) : joy || cheer ? [wave, 5 - wave] : i === 6 ? [0.5, 0.5] : [0.4, 0.6 + Math.sin(t * 3 + i) * 0.2], sing: walk ? 0.4 : joy || cheer ? 1 : Math.sin(t * 6 + i) > 0.4 ? 0.7 : 0.2, look: [x < KNOT[0] ? 1 : -1, x1 === 186 ? -0.6 : 0], rimC: '#ffd890', side: -1 })]); });
  if (dogT > 0) all.push([336, () => pup(g, -40 + dogT * 192, 336, 2.2, t, { run: dogT < 1, hop: dogT < 1 ? 0 : Math.abs(Math.sin(t * 8)) * 6 })]);
  all.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f()); frame(g, 0.45);
}

// ---------- Autour des coffres : il appelle tout le monde, ils se serrent, la clé tourne ----------
const wallBehind = (g, t, o) => { // la coque de votre navire, les réverbères qui s'allument
  dusk(g, t, 0.8, 236); const v = vessel(o, 0, 620, { fit: false, name: false }); sail(g, v, 700, 226, { img: rim(tint(v.img, v.key, '#b87890', 0.5), `${v.key}g`, '#ffb878', -1) }); stones(g, 234);
  for (const [x, a] of [[46, 0.5], [556, 0.9]]) { const on = t > a ? 1 : 0; R(g, x - 2, 96, 5, 150, '#2a2230'); R(g, x - 8, 90, 17, 5, '#2a2230'); R(g, x - 6, 95, 13, 15, on ? '#ffe9a8' : '#6a5a68'); R(g, x - 8, 110, 17, 3, '#2a2230'); if (on) shine(g, x, 102, 110, 100, '#ffc868', 0.75); }
};
const RING = [[196, 306, 0.9, -1], [150, 286, 1.3, -1], [470, 290, 0.6, 1], [98, 296, 1.9, -1], [420, 278, 1.6, 1], [520, 300, 2.3, 1], [200, 272, 2.6, -1], [404, 306, 2.9, 1]]; // CAST : où l'on se serre
export function timRing(g, t, o) {
  const T = t + CUT.ronde, call = 1 - smooth(span(T, 30.3, 30.7)), hush = smooth(span(T, 30.7, 31.3)), key = smooth(span(T, 31.65, 32)), turn = smooth(span(T, 32.42, 32.6)), z = smooth(span(T, 30.9, 33.2)), Z = 1 + z * 0.42;
  zoom(g, Z, 300, 336 - 168 / Z, (g) => { wallBehind(g, t, o); const all = [];
  RING.forEach(([x1, y, a, from], i) => { const D = from < 0 ? x1 + 60 : 660 - x1, u = Math.min(1, (t - a) / (D / 170)); if (u <= 0) return; const walk = u < 1, lean = hush * (x1 < 300 ? 7 : -7), x = (from < 0 ? -60 + D * u : 660 - D * u) + lean; all.push([y, () => folk(g, i, x, y - (walk ? (step(t, true, 9) === 1 ? 2 : 0) : (1 - hush) * Math.max(0, Math.sin(t * 6 + i * 2)) * 2), 5, { step: step(t + i * 0.1, walk, 9), arms: walk ? [0.6, 0.6] : hush > 0.5 && i % 3 === 1 ? [2.2, 2.2] : [0.3, 0.3], sing: hush > 0.5 ? (i % 2 ? 0.4 : 0) : 0.7, look: [x < 300 ? 1 : -1, hush], rimC: '#ffc070', side: x1 < 300 ? -1 : 1 })]); });
  { const x = 340, y = 264, u = Math.min(1, t / 1.2); all.push([y, () => { bankman(g, x + 90 - u * 58, y, 5, { step: step(t, u < 1, 9), arms: [0.4, 0.4], rimC: '#ffc070', side: 1 }); eyes(g, x + 90 - u * 58, y, 5, -0.8, hush); R(g, x + 104 - u * 58, y - 52, 20, 27, '#7a2a2a'); }]); }
  all.push([288, () => { const x = 300, y = 288, w = 2.3 + Math.sin(t * 9) * 0.45, k = key; captain(g, x, y - (1 - call) * -10, 5.6, { arms: call > 0.5 ? [w, 5 - w] : [0.5, null], sing: call > 0.5 ? (Math.sin(t * 8) > -0.2 ? 1 : 0.3) : 0, rimC: '#ffc070', side: -1 }); eyes(g, x, y + (1 - call) * 10, 5.6, call > 0.5 ? (Math.floor(t * 1.1) % 2 ? 1 : -1) : T > 31 && T < 31.6 ? (T < 31.3 ? -1 : 1) : 0, call > 0.5 ? 0 : 1); if (call <= 0.5) arm(g, x + 24, y - 72, x + 12, y - 44 + k * 24, 16, '#2c4270', SKINS[2]); }]);
  all.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  pup(g, 236 - hush * 14, 326, 3, t, { d: 1, hop: hush ? 0 : Math.abs(Math.sin(t * 8)) * 5 }); chest(g, 168, 328, 1.7); chest(g, 440, 328, 1.7); chest(g, 300, 330, 2.3);
  if (key > 0) { const x = 300, y = 330 - 19.4 * 2.3 - (1 - key) * 24, w = Math.max(1, Math.round(9 * Math.abs(Math.cos(turn * Math.PI)))); oval(g, x, y - 8, w, 9, '#ffe49a', '#c89a3c'); oval(g, x, y - 8, w * 0.45, 4, '#7a4a26'); R(g, x - 2, y, 4, 12 * (1 - key) + 3, '#ffe49a'); R(g, x - 7, y - 24, 15, 13, SKINS[2]); if (T > 32.42) shine(g, x, 288, 60, 40, '#ffd86a', 0.6 * (1 - span(T, 32.42, 33))); } }); frame(g, 0.5 + z * 0.1);
}

// ---------- « Les coffres pleins » : le couvercle se lève, l'or éclaire tous les visages ----------
const gem = (q, x, y, r, c) => { for (let j = -r; j <= r; j++) { const w = j < -r * 0.3 ? r * 0.7 + (j + r) * 0.45 : (r - j) * 0.78; R(q, x - w, y + j, w * 2, 1, j < -r * 0.3 ? lite(c, 0.45) : c); } R(q, x - r * 0.4, y - r * 0.7, r * 0.5, r * 0.5, '#ffffff'); R(q, x + r * 0.15, y - r * 0.2, r * 0.3, r * 0.8, dark(c, 0.7)); };
const HOARD = 340, hump = (x) => Math.sin(Math.min(1, Math.max(0, (x + 6) / (HOARD + 12))) * Math.PI) ** 0.55 * 66 + Math.sin(x / 19) * 3; // le tas, plus haut au milieu
const hoard = () => keep('sq-hoard', () => sheet(HOARD, 110, (q) => { // des pièces, des pierres, une couronne, un calice, des perles
  for (let x = 0; x < HOARD; x++) R(q, x, 104 - hump(x), 1, 110, '#a86a14'); for (let i = 0; i < 620; i++) { const x = 6 + hash(i, 3) % (HOARD - 12), h = hump(x), y = 104 - h + (hash(i, 4) % 100) / 100 * (h + 6), r = 5 + hash(i, 5) % 3, f = 0.45 + (hash(i, 6) % 50) / 100, k = i % 5; oval(q, x, y + 1, r, r * f, '#7a4a0c'); oval(q, x, y, r, r * f, k === 0 ? '#ffe98a' : k < 3 ? '#f2c23a' : '#dca02a', '#b87a1c'); oval(q, x - 0.5, y - 0.5, r * 0.55, r * f * 0.5, k === 0 ? '#fff8d0' : '#ffdc6a'); }
  for (const [x, y, r, c] of [[70, 62, 8, '#e0283c'], [118, 48, 7, '#2c9a5c'], [232, 46, 9, '#2c6ad8'], [276, 66, 7, '#e0283c'], [150, 78, 6, '#9a4ad0'], [204, 80, 7, '#2cb8c8'], [40, 84, 6, '#2c9a5c'], [308, 86, 6, '#9a4ad0']]) gem(q, x, y, r, c);
  { const x = 172, y = 40; R(q, x - 24, y - 10, 48, 12, '#f2c23a'); R(q, x - 24, y - 10, 48, 2, '#fff0a0'); R(q, x - 24, y, 48, 3, '#b87a1c'); for (let i = -2; i <= 2; i++) { for (let j = 0; j < 16; j++) R(q, x + i * 11 - (16 - j) * -0.02 - j * 0.3, y - 26 + j, j * 0.6 + 1, 1, j < 3 ? '#fff0a0' : '#f2c23a'); oval(q, x + i * 11, y - 27, 3, 3, i % 2 ? '#ffffff' : '#e0283c'); } gem(q, x, y - 4, 4, '#2c6ad8'); gem(q, x - 14, y - 4, 3, '#2c9a5c'); gem(q, x + 14, y - 4, 3, '#2c9a5c'); } // la couronne
  { const x = 262, y = 52; R(q, x - 9, y - 26, 18, 13, '#f2c23a'); R(q, x - 9, y - 26, 4, 13, '#fff0a0'); R(q, x - 10, y - 28, 20, 3, '#ffe98a'); R(q, x - 6, y - 13, 12, 4, '#dca02a'); R(q, x - 2, y - 9, 4, 9, '#f2c23a'); R(q, x - 8, y, 16, 4, '#dca02a'); gem(q, x + 2, y - 20, 3, '#e0283c'); } // le calice
  for (let i = 0; i < 34; i++) { const a = i / 33, x = 84 + a * 78, y = 58 + Math.sin(a * Math.PI) * 34; oval(q, x, y, 3, 3, '#f4ecdc', '#c8b8a8'); R(q, x - 1, y - 2, 1, 1, '#ffffff'); } // le collier
}));
function openChest(g, x, y, k, T) { // le coffre de tout près ; k : le couvercle, de 0 à 1
  const W = 184, H = 100, top = y - H, lidH = 74, lb = top - k * 34, lh = lidH * (1 - 0.1 * k), glow = smooth(span(k, 0.3, 1));
  if (k > 0) { for (let j = 0; j < 112; j++) { const q = j / 112, w = W - 8 - (1 - q) ** 4 * 34; if (top - 112 + j < lb - lh * 0.2 && k < 0.9) continue; R(g, x - w, top - 112 + j, w * 2, 1, j < 9 ? '#5a3418' : j % 14 ? '#7a1c2c' : '#5a1420'); } shine(g, x, top - 30, 230, 130, '#ffc84a', 0.55 * glow); } // la doublure de velours
  if (k > 0.15) { g.save(); g.beginPath(); g.rect(x - W, 0, W * 2, top + 6); g.clip(); g.drawImage(hoard(), x - HOARD / 2, top + 2 - 104 * smooth(span(k, 0.1, 0.8))); g.restore(); }
  if (k < 0.9) { const a = 1 - smooth(span(k, 0.55, 0.9)), h = lh * (0.25 + 0.75 * a), yy = lb - h - smooth(span(k, 0.3, 0.9)) * 78; for (let j = 0; j < h; j++) { const q = j / h, w = W + 6 - (1 - q) ** 3 * 34; R(g, x - w, yy + j, w * 2, 1, q < 0.16 ? '#c8884e' : q < 0.55 ? '#a06a36' : '#84522a'); } for (const d of [-140, 112]) { R(g, x + d, yy + 2, 28, h - 2, '#c89a3c'); R(g, x + d, yy + 2, 6, h - 2, '#f2d078'); } R(g, x - W - 6, yy + h - 9, W * 2 + 12, 9, '#c89a3c'); R(g, x - W - 6, yy + h - 9, W * 2 + 12, 2, '#f2d078'); R(g, x - 26, yy + h - 26, 52, 26, '#e0b04a'); R(g, x - 26, yy + h - 26, 52, 3, '#ffe49a'); }
  // la caisse
  g.drawImage(keep('sq-box', () => sheet(W * 2 + 12, H, (q, w, h) => { q.drawImage(grad(['#94602f', '#7a4a26', '#5a3418'], w, h), 0, 0); for (const b of [32, 66]) { R(q, 0, b, w, 3, '#4a2a14'); R(q, 0, b + 3, w, 1, '#a8703c'); } for (let i = 0; i < 60; i++) R(q, hash(i, 7) % w, hash(i, 8) % h, 14 + i % 30, 1, i % 2 ? '#a06a36' : '#5a3418'); R(q, 0, 0, w, 9, '#c89a3c'); R(q, 0, 0, w, 3, '#ffe49a'); R(q, 0, 9, w, 2, '#3a2010'); for (const a of [50, 302]) { R(q, a, 0, 28, h, '#c89a3c'); R(q, a, 0, 6, h, '#f2d078'); for (const b of [18, 46, 80]) { oval(q, a + 15, b, 4, 4, '#7a5a1c'); oval(q, a + 14, b - 1, 2, 2, '#ffe49a'); } } R(q, w / 2 - 28, 6, 56, 48, '#e0b04a'); R(q, w / 2 - 28, 6, 56, 3, '#ffe49a'); R(q, w / 2 - 28, 51, 56, 3, '#8a6420'); oval(q, w / 2, 26, 7, 7, '#2a1808'); for (let j = 0; j < 14; j++) R(q, w / 2 - 3 - j * 0.2, 30 + j, 6 + j * 0.4, 1, '#2a1808'); })), x - W - 6, top);
  if (k > 0.6) for (let i = 0; i < 26; i++) { const a = i / 25, px = x + 62 + a * 58, py = top - 6 + Math.sin(a * Math.PI) * 44; if (py < top) continue; oval(g, px, py, 4, 4, '#f4ecdc', '#c8b8a8'); R(g, px - 1, py - 2, 2, 1, '#ffffff'); } // des perles débordent
  if (glow > 0) for (let i = 0; i < 11; i++) { const q = (T * 1.3 + i * 0.37) % 1, px = x - 150 + hash(i, 21) % 300, py = top - 8 - hash(i, 22) % 56, r = Math.sin(q * Math.PI) * (6 + i % 4 * 2) * glow; R(g, px - r, py - 1, r * 2, 2, '#fffbe0'); R(g, px - 1, py - r, 2, r * 2, '#fffbe0'); }
}
export function timChest(g, t, o) {
  const T = t + CUT.coffre, k = smooth(span(T, 33.42, 34.02)), lit = smooth(span(T, 33.7, 34.1)), flash = T > 34 ? Math.exp((34 - T) * 3) : 0, z = 1 + smooth(t / 2.4) * 0.06;
  zoom(g, z, 300, 336 - 168 / z, (g) => { wallBehind(g, t + 7, o); g.save(); g.globalAlpha = 0.45 * (1 - lit * 0.5); R(g, 0, 0, GW, GH, '#1c1230'); g.restore(); const wow = lit > 0.5, rimC = wow ? '#ffe07a' : '#ffc070';
  const who = [[1, 128, 318, 7.6], [6, 224, 288, 7.2], [2, 376, 288, 7.2], [4, 470, 316, 7.6], [5, 316, 278, 7], [3, 556, 340, 8.4], [0, 498, 388, 10]]; for (const [i, x, y, s] of who) folk(g, i, x, y + (wow ? -Math.abs(Math.sin(t * 7 + i)) * 4 : 3), s, { arms: wow && i % 2 ? [2.4, 2.4] : [0.3, 0.3], sing: wow ? 1 : 0, look: [Math.abs(x - 300) < 30 ? 0 : x < 300 ? 0.9 : -0.9, 0.9], rimC, side: x < 300 ? 1 : -1 });
  { const x = 54, y = 356, s = 9; captain(g, x, y, s, { arms: [0.3, null], rimC, side: 1 }); eyes(g, x, y, s, T > 34.9 ? 0.2 : 1, T > 34.9 ? 0 : 0.6); if (wow) { R(g, x - 1.4 * s, y - 19 * s, 4 * s, 1.4 * s, '#5a1a18'); R(g, x - 1.4 * s, y - 19 * s, 4 * s, 0.6 * s, '#ffffff'); } }
  if (lit > 0) { shine(g, 300, 210, 360, 230, '#ffc040', 0.4 * lit); shine(g, 300, 190, 300, 200, '#fff0b0', 0.8 * flash); }
  openChest(g, 312, 330, k, T); arm(g, 82, 222, 128 + k * 6, 226 - 58 * Math.sin(Math.min(1, k * 1.2) * 1.4) - k * 24, 27, '#2c4270', SKINS[2]);
  if (lit > 0) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.3 + Math.sin(T * 0.7) * 0.05; for (let r = 70; r < 330; r += 4) { g.globalAlpha = 0.09 * lit * (1 - r / 330); const w = r * 0.11; R(g, 312 + Math.cos(a) * r - w / 2, 214 + Math.sin(a) * r, w, 4, '#ffe07a'); } } g.restore(); } }); frame(g, 0.55);
}

// ---------- Le signe : le capitaine hoche la tête, le banquier répond d'un coup sec ----------
const nodding = (g, x, y, s, k, paint) => { // la tête s'incline, le corps ne bouge pas
  const [c] = onto(0, paint), hx = Math.round(x - 5 * s), hy = Math.round(y - 32 * s), w = Math.round(11 * s), h = Math.round(y - 17 * s) - hy, d = Math.round(k * 1.7 * s); g.save(); g.beginPath(); g.rect(0, 0, GW, GH); g.rect(hx, hy, w, h); g.clip('evenodd'); g.drawImage(c, 0, 0); g.restore(); g.drawImage(c, hx, hy, w, h, hx, hy + d, w, h);
};
const shut = (g, x, y, s, skin) => { for (const e of [-1.7, 0.8]) { R(g, x + e * s, y - 22 * s, 1.9 * s, 2 * s, skin); R(g, x + e * s, y - 20.8 * s, 1.9 * s, 0.4 * s, '#3a2418'); } };
export function timNod(g, t, o) {
  const T = t + CUT.signe, dip = (a, d) => Math.sin(span(T, a, a + d) * Math.PI), cap = dip(35.95, 0.85), bk = dip(36.86, 0.36), go = smooth(span(T, 38.45, 38.75)), clap = T > 37.77, gold = '#ffd86a';
  wallBehind(g, t + 9, o); g.save(); g.globalAlpha = 0.5; R(g, 0, 0, GW, GH, '#1c1230'); g.restore();
  [[3, 40], [1, 246], [5, 300], [2, 356], [4, 566]].forEach(([i, x], n) => folk(g, i, x, 312 - (go ? Math.abs(Math.sin(t * 9 + n)) * 8 : 0), 6, { arms: go > 0.5 ? [2.6, 2.6] : [0.3, 0.3], sing: go > 0.5 ? 1 : 0.2, look: go ? null : [T < 36.8 ? (x < 150 ? 1 : x > 500 ? -1 : -0.6) : x < 430 ? 0.8 : -0.8, 0], rimC: gold, side: x < 300 ? 1 : -1 })); shine(g, 300, 330, 380, 170, '#ffb838', 0.55);
  { const x = 150, y = 372, s = 10; nodding(g, x, y, s, cap, (q) => { captain(q, x, y, s, { arms: [0.25, go > 0 ? 0.3 + go * 2.4 : 0.3], sing: go > 0.5 ? 1 : 0, rimC: gold, side: 1 }); if (cap > 0.6) shut(q, x, y, s, SKINS[2]); else eyes(q, x, y, s, go > 0.5 ? 0 : 1, 0); if (T > 36.95 && go < 0.5) { R(q, x - 1.2 * s, y - 18.6 * s, 3.6 * s, 0.8 * s, '#5a1a18'); R(q, x - 1.2 * s, y - 18.6 * s, 3.6 * s, 0.4 * s, '#ffffff'); } }); }
  { const x = 456, y = 372, s = 10, S = SKINS[0], L = T < 36.5 ? [Math.sin(T * 5) > 0 ? -0.9 : -0.5, 1] : [-1, 0]; nodding(g, x, y, s, bk, (q) => { bankman(q, x, y, s, { arms: [null, null], rimC: gold, side: -1 }); if (bk > 0.5) shut(q, x, y, s, S); else eyes(q, x, y, s, ...(T < 36.1 ? [-0.8, 0.9] : L)); if (T > 36.6) { R(q, x - 0.9 * s, y - 18.3 * s, 3 * s, 0.7 * s, '#5a1a18'); R(q, x - 0.9 * s, y - 18.3 * s, 3 * s, 0.35 * s, '#ffffff'); } });
    const w = clap ? 5 : 46; arm(g, x - 4 * s, y - 14.4 * s, x - 34, y - 92, 28, '#2c3c52', S); arm(g, x + 5 * s, y - 14.4 * s, x + 24 - (clap ? 22 : 0), y - 88, 28, '#2c3c52', S); if (clap) { R(g, x - 34, y - 132, 44, 56, '#7a2a2a'); R(g, x - 34, y - 132, 44, 3, '#b84a44'); R(g, x + 6, y - 129, 4, 51, '#f4ecd8'); R(g, x - 22, y - 118, 20, 8, gold); if (T < 38.05) for (let i = 0; i < 10; i++) { const a = i * 0.628, r = 34 + (T - 37.77) * 90; R(g, x - 12 + Math.cos(a) * r, y - 104 + Math.sin(a) * r, 4, 4, '#fff4d0'); } } else { R(g, x - 14 - w, y - 128, w * 2, 50, '#7a2a2a'); R(g, x - 10 - w, y - 125, w - 5, 44, '#f4ecd8'); R(g, x - 9, y - 125, w - 9, 44, '#fff8e8'); for (let i = 0; i < 5; i++) { R(g, x - 4 - w, y - 118 + i * 8, w - 20, 2, '#8a8478'); R(g, x - 3, y - 118 + i * 8, w - 24, 2, i < 3 ? '#3a8a4a' : '#8a8478'); } } } // le registre, qu'il referme d'un claquement
  g.drawImage(hoard(), 0, 0, HOARD, 52, 130, 270, HOARD, 52); R(g, 118, 319, 364, 17, '#7a4a26'); R(g, 118, 319, 364, 6, '#c89a3c'); R(g, 118, 319, 364, 2, '#ffe49a'); for (const a of [160, 412]) R(g, a, 319, 28, 17, '#c89a3c'); R(g, 274, 322, 52, 14, '#e0b04a'); // le coffre ouvert, au premier plan
   for (let i = 0; i < 8; i++) { const r = Math.sin(((T * 1.2 + i * 0.41) % 1) * Math.PI) * 8, x = 170 + hash(i, 31) % 260, y = 282 + hash(i, 32) % 30; R(g, x - r, y - 1, r * 2, 2, '#fffbe0'); R(g, x - 1, y - r, 2, r * 2, '#fffbe0'); } frame(g, 0.6);
}
