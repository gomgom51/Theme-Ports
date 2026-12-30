// Le capitaine du joueur dans les films, l'ancien et la rousse : les gros pixels de human() (bigfilm.js), et par-dessus, comme Augustin
// (bigcast.js), ce qui fait le personnage, en demi-blocs : le visage, la casquette, le caban à boutons dorés, la barbe ou la crinière.
// Choix du propriétaire (2026-12-30) : « use the same resolution but improve the drawing ». Coordonnées en unités de s, l'axe du corps à 0,5.
import { R } from './pixel.js';
import { block, CROWN, dark, human, lite, officerCap, skipper } from './bigfilm.js';
import { tilted } from './bigcast.js';

export const COAT = '#1d2f55'; // le même caban dans tous les films
export const HIM = { k: 2, coat: COAT, legs: '#141c30', hat: 'officer', beard: '#c8c4bc', hair: '#b8b4ac' };
const SMALL = 1.9; // en dessous, un demi-bloc ne fait plus un pixel : les gros blocs seuls
const GOLD = '#f2c23a', SKIN = '#e8b98f', BLUE = '#3a7ab8', GREEN = '#2a9a58', INK = '#14161c';
const pen = (g, x, y, s, dim) => (a, b, w, h, c) => block(g, Math.round(x), Math.round(y), s, a, b, w, h, dim ? dark(c, dim) : c);
// La suie : le visage, la casquette et les cheveux noircis, plus de joues roses.
const SOOT = { skin: '#38302e', beard: '#4a4442', hair: '#4a4442', crown: ['#5a5450', '#2a2626', '#f2cf4a'] }, BURNT = { e: '#2e1712', d: '#3c1e16', m: '#54291c', l: '#70372a' };
// dim : toute la personne assombrie d'autant (une scène de nuit).
const night = (q, k) => { if (k) { for (const c of ['coat', 'legs', 'skin', 'hair', 'beard']) if (q[c]) q[c] = dark(q[c], k); q.crown = (q.crown || CROWN).map((c) => dark(c, k)); } return q; };
const plain = ({ back, crown = CROWN }) => (back ? { crown: [crown[0], crown[1], crown[0]] } : {}); // de dos, la casquette n'a pas d'écusson
const tieOf = (p) => p.scarf || skipper.color || '#1f6fd6';

// Le caban de face, peint avant les bras : revers, chemise et cravate de la compagnie, deux rangs de boutons.
const peacoat = (P, coat, tie) => {
  const L = lite(coat, 0.1), D = dark(coat, 0.6);
  for (const e of [-1.8, 1.2]) P(e, -17, 1.6, 2.4, L); P(-1.2, -14.8, 1.2, 1.4, L); P(1, -14.8, 1.2, 1.4, L); P(-2.2, -14.8, 1, 0.5, D); P(2.2, -14.8, 1, 0.5, D);
  if (tie) { P(-0.4, -17, 1.8, 2.6, '#f2eee2'); P(0, -14.6, 1, 0.8, '#d0ccc4'); P(0.1, -16, 0.8, 2.2, tie); }
  for (let i = 0; i < 3; i++) for (const e of [-1.4, 1.6]) { P(e, -12.8 + i * 1.8, 0.8, 0.8, GOLD); P(e, -12.4 + i * 1.8, 0.8, 0.4, '#b07c1c'); }
};
// De dos : la couture, la martingale et ses deux boutons.
const coatBack = (P, coat) => { const D = dark(coat, 0.6); P(0.3, -16.4, 0.4, 9.2, D); P(-1.6, -11.6, 4.2, 1.1, dark(coat, 0.8)); for (const e of [-1.4, 1.7]) P(e, -11.4, 0.7, 0.7, GOLD); };
// La casquette sans sa tête : à la main, au vent, sur l'eau. (x, y) : le milieu du bas de la visière ; a : penchée de tant de radians.
export const looseCap = (g, x, y, s, { a = 0, ...p } = {}) => { const put = (q) => officerCap(pen(q, x - 0.5 * s, y + 22.1 * s, s), p); if (a) tilted(g, a, x, y - 2 * s, put); else put(g); };
const gaze = (P, iris) => { for (const e of [-1.5, 1]) { P(e, -21.6, 1.5, 1.2, '#ffffff'); P(e + 0.4, -21.6, 0.8, 1.2, iris); P(e + 0.6, -21.4, 0.4, 0.6, '#14202c'); } };
const open = (sing = 0) => (sing === null ? 0 : sing > 0.6 ? 1.2 : sing > 0.15 ? 0.8 : 0.4); // la bouche
// À contre-jour, le filet de lumière sur ce que la tête a de plus que human().
const rim = (g, x, y, s, c, side, L) => { for (const [a, b, h] of L) R(g, side > 0 ? Math.round(x) + (0.5 + a) * s - 1 : Math.round(x) + (0.5 - a) * s, Math.round(y) + b * s, 1, h * s, c); };

// L'ancien : la barbe en pointe, la moustache claire, les yeux bleus.
export function seaDog(g, x, y, s, p = {}) {
  if (p.soot) p = { ...SOOT, ...p }; const q = { ...HIM, skin: SKIN, ...p }, body = { ...q, ...plain(p) }; if (s < SMALL || p.flat) { human(g, x, y, { s, ...night(body, p.dim), fine: false }); return; }
  const P = pen(g, x, y, s, p.dim), sk = q.skin, B = q.beard, tie = tieOf(p);
  if (!p.head) human(g, x, y, { s, ...night(body, p.dim), hat: q.hat === 'officer' ? 'none' : q.hat, fine: false, scarf: null, cuff: GOLD, under: () => (p.back ? coatBack(P, q.coat) : peacoat(P, q.coat, tie)) });
  if (p.back) nape(P, q); else {
    P(-2.2, -23, 5.4, 6, sk); P(-2.2, -23, 0.8, 4, dark(sk, 0.86)); P(-2.6, -21.4, 0.6, 1.4, dark(sk, 0.82)); P(3, -21.4, 0.6, 1.4, sk);
    gaze(P, BLUE); skipper.at = { x, y, s, iris: BLUE }; if (!p.soot) for (const e of [-1.9, 2]) P(e, -20.4, 0.9, 0.7, '#e09a84');
    if (B) beardOf(P, B, open(p.sing)); else P(-0.2, -18.6, 1.4, open(p.sing), '#8a4a38');
    P(0.1, -21, 0.8, 1, dark(sk, 0.9)); P(-0.1, -20.4, 1.2, 0.9, p.soot ? lite(sk, 0.12) : '#d8987a');
    if (q.hat === 'bare') { const H = q.hair; P(-2.4, -24, 5.8, 1.4, H); P(-1.4, -24.6, 3.8, 0.7, H); P(-1.4, -24.6, 2.4, 0.4, lite(H, 0.35)); for (const e of [-3, 3]) P(e, -23.2, 1, 2.6, H); P(-3, -23.2, 0.4, 2.6, dark(H, 0.8)); }
  }
  if (q.hat === 'officer') officerCap(P, p); if (p.rimC && !p.back) rim(g, x, y, s, p.rimC, p.side ?? 1, [...(q.hat === 'officer' ? [[4.1, -25.5, 1.4], [3.1, -24, 1.2]] : [[3.5, -23.2, 2.4]]), [2.9, -21.4, 3.6], [2.5, -17.8, 1]]);
}
// De dos : les cheveux gris peignés, la nuque, le col blanc, et la barbe qui dépasse de chaque côté.
function nape(P, { hair: H, skin: sk, beard: B }) {
  const D = dark(H, 0.8); for (const e of [-2.7, 3.1]) { P(e, -21.4, 0.6, 1.4, sk); if (B) P(e, -20, 0.6, 2.2, B); }
  P(-2, -23, 5, 6, sk); P(-2.2, -23, 5.4, 3.6, H); P(-1.7, -19.4, 4.4, 0.5, H); P(-2.2, -23, 0.6, 3.6, lite(H, 0.3)); P(2.4, -23, 0.8, 3.6, D); P(-1.6, -18.9, 4.2, 0.4, dark(sk, 0.84)); P(-2, -17.6, 5, 0.7, '#f2eee2'); [-1, 0.1, 1.2].forEach((e, i) => P(e, -22.4 + (i % 2) * 0.6, 0.4, 2.4, D));
}
function beardOf(P, B, o) {
  const D = dark(B, 0.78), L = lite(B, 0.5); for (const e of [-1.9, 1]) P(e, -22.1, 1.9, 0.5, L); for (const e of [-2.4, 2.8]) P(e, -22, 0.6, 2.6, B);
  P(-2.4, -19.6, 5.8, 1.8, B); P(-1.8, -17.8, 4.6, 0.8, B); P(-1, -17, 3, 0.7, B); P(-2.4, -19.6, 0.8, 1.8, D); P(-1.8, -17.8, 0.8, 0.8, D); P(-1, -17, 0.6, 0.7, D); P(0, -17.6, 0.4, 0.8, D); P(1.2, -17.6, 0.4, 0.7, D);
  if (o) P(-0.2, -18.6, 1.4, o, '#6a3028'); P(-0.9, -19.7, 2.8, 0.8, L); P(-1.7, -19.3, 1.5, 0.9, L); P(1.2, -19.3, 1.5, 0.9, L);
}

// La rousse : la même casquette et le même caban, les yeux verts, le foulard de la compagnie, une grande crinière, pareille des deux côtés.
// OUT et IN : les bords d'un côté, en unités depuis l'axe, une ligne par demi-bloc, de la visière à la poitrine.
const LOCK = { e: '#a8360a', d: '#bc3e0c', m: '#d64a10', l: '#ee6c24' };
const OUT = [3, 3.8, 4.4, 4.8, 5.1, 5.3, 5.2, 5, 5, 5.3, 5.6, 5.8, 5.7, 5.4, 5.4, 5.6, 5.6, 5.2, 4.6, 3.8], IN = [2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.2, 2, 1.9, 1.9, 2, 2.2, 2.2, 2.6, 3.2, 3.2];
const LOCKS = [[0.9, 0, 'l', 2, 9], [1.7, 1.3, 'd', 1, 13], [1.5, 2.2, 'l', 10, 16], [2.3, 0.6, 'l', 5, 12], [0.8, 3, 'd', 11, 18]]; // [écart, phase, couleur, de, à] : les mèches
const HAIR_RIM = [[4.6, -21.6, 1.4], [5.4, -18, 2.4]];
function mane(P, d, { back = false, flat = null, red: RED = LOCK } = {}) { // d : 1 à droite, -1 à gauche
  OUT.forEach((o, j) => {
    const sway = j > 9 ? Math.round(Math.sin(skipper.t * 1.6 - j * 0.3)) * 0.25 : 0, i0 = back ? 0 : IN[j], w = o + sway - i0, bar = (a, n, c) => P(0.5 + (d > 0 ? a : -a - n), -22.9 + j * 0.5, n, 0.55, flat || c);
    bar(i0, w, RED.m); if (back && d < 0) P(0.2, -22.9 + j * 0.5, 0.5, 0.55, flat || RED.m); if (flat) return; if (!back) bar(i0, 0.5, RED.e); bar(o + sway - 0.5, 0.5, RED.d);
    for (const [a, f, c, from, to] of back ? [...LOCKS, [-1.6, 1, 'd', 0, 19], [-0.7, 2, 'l', 2, 17]] : LOCKS) { if (j < from || j > to) continue; const q = (back ? 2 : i0) + a + Math.round(Math.sin(j * 0.55 + f) * 1.6) * 0.25; if (q > 0 && q < o + sway - 0.6) bar(q, 0.5, RED[c]); }
  });
}
export function redhead(g, x, y, s, p = {}) {
  if (p.soot) p = { ...SOOT, red: BURNT, ...p }; const { arms = [0.15, 0.15], back = false, flat = null, red: RED = LOCK } = p, q = { ...HIM, ...p, beard: null, hair: RED.m, skin: p.skin || SKIN }, tie = tieOf(p), P = pen(g, x, y, s, p.dim), side = [-1, 1], up = back ? [] : side.filter((d, i) => arms[i] > 1.9); // un bras levé passe devant les cheveux
  const small = s < SMALL; if (!p.head) human(g, x, y, { s, ...night({ ...q, ...plain(p) }, p.dim), hat: q.hat === 'officer' && !small && !flat ? 'none' : q.hat, scarf: small || flat ? tie : null, fine: false, cuff: small ? null : GOLD, under: () => { if (!small && !flat) (back ? coatBack : peacoat)(P, q.coat); for (const d of up) mane(P, d, p); } });
  const hair = () => { for (const d of side) if (!up.includes(d)) mane(P, d, p); };
  if (back || flat || small) { hair(); if (small && !back && !flat) { P(0, -16, 1, 2, tie); } if (!small && !flat && q.hat === 'officer') officerCap(P, p); if (back && p.rimC && !small) rim(g, x, y, s, p.rimC, p.side ?? 1, HAIR_RIM); return; }
  const sk = q.skin; P(-2, -20.2, 5, 2.8, RED.e); P(-2, -23, 5, 2.9, sk); P(-1.5, -20.1, 4, 1.6, sk); P(-1, -18.5, 3, 0.8, sk); P(-0.5, -17.7, 2, 0.5, dark(sk, 0.8)); P(-2, -23, 0.7, 2.9, dark(sk, 0.88)); P(-1.5, -20.1, 0.5, 1.6, dark(sk, 0.88)); gaze(P, GREEN); skipper.at = { x, y, s, iris: GREEN };
  for (const e of [-1.7, 1]) P(e, -22.1, 1.7, 0.4, '#5a2414'); P(0.2, -20.8, 0.7, 1.1, p.soot ? lite(sk, 0.12) : '#d09a74'); if (!p.soot) for (const e of [-1.5, 1.8]) P(e, -20.3, 0.7, 0.5, '#e8a088');
  if (p.sing !== null) P(-0.2, -19, 1.4, open(p.sing), p.sing > 0.15 ? '#6a2420' : '#b4503e');
  if (!p.head) { P(-1.8, -17.4, 4.6, 1.6, tie); P(-1.8, -17.4, 4.6, 0.5, lite(tie, 0.25)); P(-1.8, -16.2, 4.6, 0.4, dark(tie, 0.7)); P(0.9, -16.2, 1.4, 3.2, tie); P(0.9, -16.2, 0.4, 3.2, dark(tie, 0.7)); }
  hair(); for (const e of [-2, 2.3]) P(e, -22.4, 0.7, 1.6, RED.m);
  if (q.hat === 'officer') officerCap(P, p); else { P(-2.6, -24.4, 6.2, 2, RED.m); P(-1.6, -25, 4.2, 0.7, RED.m); P(-1.2, -24.6, 2.6, 0.5, RED.l); P(0.6, -24.4, 0.5, 1.6, RED.d); }
  if (p.rimC) rim(g, x, y, s, p.rimC, p.side ?? 1, [...(q.hat === 'officer' ? [[4.1, -25.5, 1.4]] : []), ...HAIR_RIM]);
}
// Assis de profil, tourné vers la droite : la tête seule, à la même échelle.
export function profile(g, x, y, s) {
  const P = pen(g, x, y, s), her = skipper.her, D = dark(SKIN, 0.86), B = HIM.beard, L = lite(B, 0.5), [W, N, G] = CROWN;
  if (her) for (let j = 0; j < 19; j++) { const o = OUT[j] - 0.4, sway = j > 9 ? Math.round(Math.sin(skipper.t * 1.6 - j * 0.3)) * 0.25 : 0; P(0.2 - o - sway, -22.9 + j * 0.5, o + sway + (j < 9 ? 0.4 : -0.4), 0.55, LOCK.m); P(0.2 - o - sway, -22.9 + j * 0.5, 0.5, 0.55, LOCK.d); for (const [a, f, c] of LOCKS) { const q = a + 0.8 + Math.round(Math.sin(j * 0.55 + f) * 1.6) * 0.25; if (q < o - 0.7) P(0.2 - q, -22.9 + j * 0.5, 0.5, 0.55, LOCK[c]); } }
  P(-1.4, -23, 4.4, her ? 5 : 5.6, SKIN); P(3, -21.2, 0.8, 1.2, SKIN); P(1.7, -21.6, 0.9, 1.1, '#ffffff'); P(2.1, -21.6, 0.5, 1.1, her ? GREEN : BLUE); P(-0.6, -21.4, 0.9, 1.3, D);
  if (her) { P(1.5, -22.1, 1.3, 0.4, '#5a2414'); P(1.1, -20.2, 0.8, 0.5, '#e8a088'); P(2.3, -19.1, 0.8, 0.4, '#b4503e'); P(-1.4, -18, 3.2, 0.5, D); P(-1.8, -23, 1.1, 3.4, LOCK.m); P(-1.1, -23, 0.4, 3, LOCK.l); } else { P(1.5, -22.2, 1.4, 0.5, L); P(-2, -23, 1.2, 3.2, HIM.hair); P(-1.2, -19.8, 4.4, 1.8, B); P(-0.2, -18, 3.6, 0.9, B); P(0.8, -17.1, 2.4, 0.7, B); P(-1.2, -19.8, 0.7, 1.8, dark(B, 0.8)); P(1.6, -20, 2, 0.8, L); }
  P(-2, -26, 4.8, 0.6, W); P(-3, -25.4, 7, 1.4, W); P(-3, -25.4, 1.2, 1.4, dark(W, 0.84)); P(-2.2, -24, 5.4, 1.1, N); P(-2.2, -23.3, 5.4, 0.4, dark(G, 0.8)); P(2.2, -25.2, 0.9, 1.5, G); P(1.8, -22.9, 3.4, 0.6, INK);
}
// Le capitaine du joueur, le même dans tous les films : celui de son portrait (skipper, bigfilm.js). other : celui d'un autre navire,
// toujours l'homme. head : la tête seule (le corps est peint ailleurs) ; sing null : pas de bouche.
export const captain = (g, x, y, s, { other = false, ...p } = {}) => (skipper.her && !other ? redhead : seaDog)(g, x, y, s, p);
