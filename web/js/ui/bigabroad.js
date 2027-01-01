// Les quatre pays de gang en grand écran (Iran, Venezuela, Russie, Corée du Nord) : le port de nuit, la salle, le grand patron du pays,
// et l'étoile de confiance. Toujours des types, jamais une personne réelle. Pour biggang.js.
import { hash, R } from './pixel.js';
import { dark, orb, shine, steam, GH, GW, keep, sheet, grad, starry, calm, lite, human, limb, SKINS, wire } from './bigfilm.js';
import { eyes, shutEyes } from './bigcast.js';

// ---------- Les pays ----------
// sky, water, stone : le quai ; lamp : la lumière du pays ; town : la silhouette du port ; live : ce qui bouge dessus.
const windows = (q, x, y, w, h, c, every, dx = 7, dy = 9) => { for (let b = y + 5; b < y + h - 5; b += dy) for (let a = x + 4; a < x + w - 4; a += dx) if (hash(a * 3 + 1, b) % every === 0) R(q, a, b, 3, 4, c); };
const palm = (q, x, y, h, c) => { for (let j = 0; j < h; j++) R(q, x + (j / h) ** 2 * 9, y - j, 3 - j / h, 1, c); const tx = x + 10, ty = y - h; for (const [a, l] of [[-2.9, 25], [-2.4, 21], [-1.7, 15], [-0.9, 20], [-0.3, 25], [0.25, 21], [2.9, 22]]) for (let i = 0; i < l; i++) { const px = tx + Math.cos(a) * i, py = ty + Math.sin(a) * i * 0.7 + (i / l) ** 2 * 13; R(q, px, py, 2, 2 + (i % 3 ? 2 : 0), c); } };
const LAND = {
  IR: { sky: ['#120f2a', '#2a1b3d', '#5a2c45', '#a24c3e', '#d98a48'], water: [['#7c4448', '#3a2a48', '#17142a'], ['#e8b070', '#7c5068']], stone: ['#5c5062', '#3c3446', '#26222e'], lamp: '#ffc870', dark: '#231a30',
    town(q, y, c) { // tours à vent, coupoles, minarets
      for (const [x, w, h] of [[-6, 40, 26], [40, 52, 20], [96, 44, 30], [146, 60, 22], [214, 46, 28], [268, 56, 20], [330, 48, 30], [384, 58, 22], [448, 44, 32], [500, 62, 24], [566, 50, 30]]) { R(q, x, y - h, w, h, c); windows(q, x, y - h, w, h, '#ffb060', 3, 8, 10); }
      for (const [x, h] of [[24, 58], [132, 66], [250, 54], [430, 62], [548, 58]]) { R(q, x, y - h, 24, h, c); R(q, x - 3, y - h - 4, 30, 5, c); for (let i = 0; i < 5; i++) R(q, x + 3 + i * 4, y - h + 6, 2, 16, '#120c1c'); }
      for (const [x, r] of [[186, 21], [390, 26]]) { orb(q, x, y - 24, r, c); R(q, x - 1, y - 24 - r - 12, 3, 13, c); for (const e of [-1, 1]) { R(q, x + e * (r + 12) - 3, y - 74, 6, 74, c); R(q, x + e * (r + 12) - 5, y - 62, 10, 3, c); R(q, x + e * (r + 12) - 2, y - 80, 4, 7, c); } }
    }, live() {} },
  VE: { sky: ['#1a1238', '#3a1f55', '#8a3a6a', '#e0604a', '#f6b04a'], water: [['#a85a58', '#4a2c5c', '#1c1636'], ['#ffc080', '#9c5a78']], stone: ['#6c5c50', '#483c38', '#2c2628'], lamp: '#ffd27a', dark: '#2a1636',
    town(q, y, c) { // maisons basses, palmiers, la raffinerie au bout
      for (const [x, w, h] of [[-4, 46, 22], [46, 36, 30], [86, 52, 18], [142, 40, 27], [186, 56, 20], [246, 38, 31], [290, 50, 19], [344, 42, 25], [392, 46, 18]]) { R(q, x, y - h, w, h, c); R(q, x - 2, y - h - 2, w + 4, 3, dark(c, 0.7)); windows(q, x, y - h, w, h, '#ffce70', 3, 9, 10); }
      for (const [x, h] of [[34, 62], [130, 54], [176, 70], [278, 58], [338, 66], [420, 52]]) palm(q, x, y, h, c); R(q, 462, y - 30, 40, 30, c); R(q, 508, y - 24, 34, 24, c); for (const [x, h] of [[474, 58], [492, 46], [556, 92], [576, 40]]) R(q, x, y - h, x === 556 ? 5 : 9, h, c); for (let i = 0; i < 9; i++) R(q, 466 + i * 12, y - 34 - (i % 3) * 8, 3, 3, '#ffd890');
    }, live(g, t, y) { const f = Math.sin(t * 9) * 3; for (let i = 0; i < 16; i++) R(g, 555 + Math.sin(t * 7 + i * 0.6) * i * 0.3, y - 94 - i, Math.max(2, 9 - i * 0.5 + f * 0.4), 1, i < 5 ? '#fff0b0' : i < 11 ? '#ffb040' : '#f06a2a'); shine(g, 558, y - 100, 60, 46, '#ff9040', 0.6); } },
  RU: { sky: ['#0e1428', '#1c2a4a', '#3a4a6e', '#7a7a9a', '#c9a0a8'], water: [['#7c84a0', '#2c3854', '#121a2e'], ['#dce4f4', '#6c7c9c']], stone: ['#dce4ee', '#a8b4c6', '#6c7890'], lamp: '#ffd9a0', dark: '#1a2036', snow: true,
    town(q, y, c) { // barres d'immeubles, grues, cheminée ; la neige sur les toits
      for (const [x, w, h] of [[-6, 62, 62], [62, 80, 40], [150, 44, 78], [204, 74, 46], [300, 72, 54], [384, 46, 72], [438, 70, 44], [524, 80, 58]]) { R(q, x, y - h, w, h, c); R(q, x, y - h - 2, w, 3, '#dfe8f4'); windows(q, x, y - h, w, h, '#ffd08a', 4, 7, 9); }
      for (const x of [232, 286, 470]) { R(q, x, y - 82, 4, 82, c); for (let i = 0; i < 40; i++) R(q, x + i, y - 82 - i * 0.6, 2, 2, c); R(q, x + 39, y - 106, 1, 24, c); } R(q, 372, y - 98, 10, 98, c); R(q, 372, y - 92, 10, 4, '#c0484a');
    }, live(g, t, y) { steam(g, t, 377, y - 100, { n: 9, life: 4, rise: 34, drift: 12, r0: 4, r1: 13, c: '#a8b0c4', k: 0.8 }); } },
  KP: { sky: ['#141618', '#22262a', '#34393e', '#4a4f52', '#6a6a66'], water: [['#5a605e', '#2c3234', '#14181a'], ['#a8aca4', '#525a5a']], stone: ['#7c7c76', '#54554f', '#34352f'], lamp: '#e8d8a0', dark: '#1a1e20',
    town(q, y, c) { // blocs de béton, une fenêtre allumée par-ci par-là, deux cheminées, une grue
      for (const [x, w, h] of [[-4, 70, 34], [76, 92, 54], [184, 50, 30], [286, 88, 60], [388, 54, 36], [474, 110, 48]]) { R(q, x, y - h, w, h, c); R(q, x, y - h, w, 2, '#3a4044'); windows(q, x, y - h, w, h, '#30363a', 1, 9, 10); windows(q, x, y - h, w, h, '#e8d8a0', 13, 9, 10); }
      for (const x of [248, 268]) { R(q, x, y - 92, 9, 92, c); R(q, x, y - 86, 9, 3, '#5c4a48'); } R(q, 444, y - 84, 4, 84, c); for (let i = 0; i < 52; i++) R(q, 444 - i, y - 84 - i * 0.3, 2, 2, c);
    }, live(g, t, y) { steam(g, t, 252, y - 94, { n: 8, life: 4, rise: 30, drift: 14, r0: 4, r1: 12, c: '#70767a', k: 0.7 }); } },
};
export const landOf = (f) => (LAND[f] ? f : 'IR');
export const lampOf = (f) => LAND[f].lamp;
export const snowing = (g, t, f, n = 130, y1 = GH, x0 = 0, x1 = GW) => { if (!LAND[f].snow) return; const w = x1 - x0; for (let i = 0; i < n; i++) { const s = 1 + i % 3, x = x0 + (((hash(i, 11) % w) + Math.sin(t * 1.3 + i) * 7 - t * 9 * s) % w + w) % w, y = (hash(i, 12) % y1 + t * (22 + s * 14)) % y1; R(g, x, y, s > 2 ? 2 : 1, s > 1 ? 2 : 1, s > 1 ? '#ffffff' : '#c4d0e4'); } };
const skyline = (f) => keep(`ab-town${f}`, () => sheet(GW, 120, (q) => { LAND[f].town(q, 120, LAND[f].dark); }));
// Le port de nuit : ciel du pays, silhouette, eau, pavés ; hz : l'horizon, y : la bordure du quai.
export function abroad(g, t, f, y = 256, hz = 172) {
  const L = LAND[f]; g.drawImage(grad(L.sky, GW, hz), 0, 0); starry(g, t, f === 'KP' ? 24 : 90, GW, hz * 0.55); g.drawImage(skyline(f), 0, hz - 120); L.live(g, t, hz); calm(g, t, hz, GH, L.water[0], L.water[1], 100);
  g.drawImage(keep(`ab-quay${f}${y}`, () => sheet(GW, GH - y, (c) => { const [a, b, d] = L.stone; c.drawImage(grad([a, b, d], GW, GH - y), 0, 0); R(c, 0, 0, GW, 4, lite(a, 0.25)); R(c, 0, 4, GW, 2, d); if (L.snow) { for (let i = 0; i < 70; i++) R(c, hash(i, 5) % GW, 9 + hash(i, 6) % (GH - y - 10), 18 + i % 40, 2, i % 3 ? '#eef4fc' : '#c4d0e2'); return; } for (let r = 0, yy = 12; yy < GH - y; r++, yy += 8 + r * 2) { R(c, 0, yy, GW, 1, d); for (let x = (r % 2) * 20 - 10; x < GW; x += 38 + r * 8) R(c, x, yy, 1, 8 + r * 2, d); } })), 0, y);
}

// ---------- L'étoile de confiance ----------
const DIGIT = { 1: ['..##..', '.###..', '####..', '..##..', '..##..', '..##..', '..##..', '######'], 2: ['.####.', '##..##', '....##', '...##.', '..##..', '.##...', '##....', '######'], 3: ['#####.', '....##', '....##', '..###.', '....##', '....##', '##..##', '.####.'], 4: ['...##.', '..###.', '.####.', '##.##.', '######', '...##.', '...##.', '...##.'] };
const starOf = (r, dim) => keep(`ab-star${r}${dim}`, () => sheet(r * 2 + 6, r * 2 + 6, (q) => {
  const c = r + 3, C = dim ? ['#3c3048', '#9aa0a6', '#6c7278'] : ['#5b3a8c', '#f4f6f8', '#a4aeb8'], P = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.43 : r; return [c + k * Math.cos(a), c + 1 + k * Math.sin(a)]; });
  const inside = (x, y) => { let k = false; for (let i = 0, j = 9; i < 10; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) k = !k; } return k; };
  for (let y = 0; y < r * 2 + 6; y++) for (let x = 0; x < r * 2 + 6; x++) { if (inside(x + 0.5, y + 0.5)) { const a = Math.atan2(y + 0.5 - c - 1, x + 0.5 - c) + Math.PI / 2, m = Math.round(a / (Math.PI * 0.4)) * Math.PI * 0.4; R(q, x, y, 1, 1, Math.sin(a - m) < 0 ? C[1] : C[2]); } else if ([[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([u, v]) => inside(x + u + 0.5, y + v + 0.5))) R(q, x, y, 1, 1, C[0]); }
}));
export function starBadge(g, t, x, y, r, n, { dim = false, new: at = null } = {}) { // n : le niveau ; at : l'instant où le chiffre change (l'éclat)
  const q = at === null ? 9 : t - at, k = q > 0 && q < 0.5 ? 1 + Math.sin(q / 0.5 * Math.PI) * 0.22 : 1, S = starOf(r, dim), w = Math.round(S.width * k); if (!dim) shine(g, x, y, r * 2, r * 2, '#c8b8ff', q > 0 && q < 1.2 ? 0.8 : 0.3); g.drawImage(S, Math.round(x - w / 2), Math.round(y - w / 2), w, w);
  const D = DIGIT[n], s = Math.max(1, Math.round(r / 11)); if (D) D.forEach((l, j) => [...l].forEach((c, i) => { if (c === '#') R(g, x - 3 * s + i * s, y - 3 * s + j * s, s, s, dim ? '#3a3046' : '#4a2d75'); })); if (q > 0 && q < 1) for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + 0.3; R(g, x + Math.cos(a) * (r + 6 + q * r) - 2, y + Math.sin(a) * (r + 6 + q * r) - 2, 4, 4, i % 2 ? '#ffffff' : '#d8c8ff'); }
}

// ---------- Le grand patron du pays ----------
const CHIEF = {
  IR: { k: 4, coat: '#e6dcc3', hair: '#ececec', beard: '#f4f2ec', shirt: '#2b2b30' }, VE: { k: 1, coat: '#f0ece0', hair: '#14100c', shirt: '#f0ece0', stache: '#14100c', chain: true },
  RU: { k: 2, coat: '#26262c', bald: true, shirt: '#1e1e22', fur: '#a89480' }, KP: { k: 5, coat: '#6a6e66', cap: '#4a524a', shirt: '#d8d8d0', specs: true } };
// Dans les arrière-salles (ui/gangrooms.js ; propriétaire, 2027-01-01 : « draw them from behind. looking at the window. make them face you only when they are
// family. Then their drawing needs to be neither threatening, nor nice. Just make them look like they recognize you ») : de dos, puis ce visage-ci.
// Calme, il vous regarde et vous remet : paupières au repos, prunelles sur vous, un sourcil à peine levé, la bouche fermée et droite.
function knowingFace(P, S, B) {
  const brow = B.beard ? '#d8d4cc' : B.hair || '#4a342a', line = dark(S, 0.4);
  for (const d of [-1, 1]) { const at = (a, w) => (d < 0 ? 0.5 - a - w : 0.5 + a), Q = (a, b, w, h, c) => P(at(a, w), b, w, h, c); // a : depuis le nez
    Q(0.3, -22.8, 2, 3.1, S); Q(0.5, -21.7, 1.6, 1.1, '#f4eee4'); Q(0.8, -21.7, 0.9, 1.1, '#2a1a18'); P(at(0.8, 0.9) + 0.1, -21.6, 0.3, 0.35, '#fff8ec'); Q(0.45, -21.95, 1.7, 0.3, line); Q(0.4, d > 0 ? -22.9 : -22.65, 1.8, 0.45, brow); }
  if (!B.beard) { const m = B.stache ? 0.35 : 0; P(-1, -19.1 + m, 3, 0.9 - m, S); P(-0.7, -18.75 + m / 2, 2.4, 0.35, dark(S, 0.5)); } // un trait
}
// De dos, à sa fenêtre, les mains croisées dans le dos : la nuque, le col et la coiffure de chacun.
export function fromBehind(g, x, y, s, f) {
  const B = CHIEF[f], S = SKINS[B.k], P = (a, b, w, h, c) => R(g, Math.round(x) + a * s, Math.round(y) + b * s, w * s, h * s, c), C = [dark(B.coat), lite(B.coat, 0.12)];
  human(g, x, y, { s, k: B.k, coat: B.coat, legs: '#1b1b1f', hat: 'bare', hair: B.hair || S, back: true, arms: [null, null], fine: true });
  for (const d of [0, 1]) { const e = d ? 1 : -1, X = (v) => x + (0.5 + e * v) * s; limb(g, X(3.6), y - 15.4 * s, X(5.2), y - 11.8 * s, 3 * s, C[d]); limb(g, X(5.2), y - 11.8 * s, X(1.2), y - 10 * s, 2.5 * s, dark(C[d], 0.88)); }
  P(-0.9, -11, 2.8, 1.9, S); P(-0.9, -10.1, 2.8, 0.3, dark(S, 0.66)); P(0.3, -11, 0.3, 0.9, dark(S, 0.76)); // une main dans l'autre
  if (B.beard) for (const e of [-2.5, 2.9]) P(e, -20, 0.6, 2, B.beard); // la barbe dépasse de chaque côté de la nuque
  if (B.chain) for (let i = 0; i < 4; i++) P(-1.2 + i * 0.9, -17.6 + (i % 3 ? 0.3 : 0), 0.7, 0.6, '#f2c94c');
  if (B.stache) { P(-2.2, -20.4, 5.4, 0.9, B.hair); P(-1, -24.6, 2.4, 0.4, '#5c5048'); for (const e of [-1.2, 0.3, 1.8]) P(e, -23.6, 0.3, 3.4, '#2c2622'); } // peigné en arrière
  if (B.bald) { P(-2, -23.4, 5, 4.4, S); P(-2, -23.4, 0.7, 4.4, dark(S, 0.84)); P(-1.3, -19, 3.6, 0.4, dark(S, 0.84)); }
  if (B.fur) { P(-3.6, -18.6, 8.2, 3.2, B.fur); P(-4.4, -17.8, 9.8, 2.2, B.fur); for (let i = 0; i < 24; i++) P(-4.1 + (i % 8) * 1.2, -18.2 + Math.floor(i / 8) * 0.9 + (i % 2) * 0.3, 0.5, 0.6, i % 3 ? '#d8c8b4' : dark(B.fur, 0.8)); }
  if (B.cap) { P(-2, -22.6, 5, 3.9, '#241f20'); P(-1.5, -18.7, 4, 0.7, '#241f20'); for (const e of [-0.8, 0.5, 1.8]) P(e, -22, 0.3, 3, '#38302f'); P(-3, -25.6, 7, 2.6, B.cap); P(-3, -25.6, 7, 0.6, lite(B.cap, 0.2)); P(-2.6, -23.2, 6.2, 0.9, dark(B.cap, 0.7)); for (const e of [-2.6, 3]) P(e, -21.8, 0.6, 0.4, '#14161c'); P(-1.6, -17.5, 4.2, 0.9, dark(B.coat, 0.8)); }
}
export function chief(g, t, x, y, s, f, p = {}) { // p : voir human ; sa boisson et ses mains viennent du film ; smile : il sourit ; shut : les yeux fermés ; knows : il vous remet
  const B = CHIEF[f], S = SKINS[B.k]; human(g, x, y, { s, k: B.k, coat: B.coat, legs: '#1b1b1f', hat: 'bare', hair: B.bald || B.cap ? S : B.hair, ...p }); const P = (a, b, w, h, c) => R(g, Math.round(x) + a * s, Math.round(y) + b * s, w * s, h * s, c); if (p.back) return;
  if (f !== 'KP') { P(-5, -16.4, 2, 7, dark(B.coat, 0.85)); P(4, -16.4, 2, 7, lite(B.coat, 0.1)); } P(-1, -17, 3, 3, B.shirt); if (p.shut) shutEyes(g, x, y, s, S); else if (!p.knows) eyes(g, x, y, s, p.look || 0, 0.2);
  if (B.beard) { P(-2, -19.6, 5, 2.6, B.beard); P(-1.4, -17.2, 3.8, 1.8, B.beard); if (!p.knows) for (const e of [-2, 1]) P(e, -22.8, 1.9, 0.7, B.beard); P(-0.2, -18.8, 1.6, 0.5, '#8c4a3c'); P(-3, -24.4, 7, 1.6, B.hair); } else if (!p.knows) { P(-2, -22.9, 1.9, 0.6, B.hair || '#5a4034'); P(1, -22.9, 1.9, 0.6, B.hair || '#5a4034'); P(-0.8, -18.9, 3, p.smile ? 0.9 : 0.5, p.smile ? '#ffffff' : '#6a2a24'); }
  if (B.stache) P(-1.6, -19.7, 4.4, 0.9, B.stache); if (B.hair && f === 'VE') { P(-2.6, -24.8, 6, 2, B.hair); P(-1.6, -24.6, 2.4, 0.5, '#5c5048'); } if (B.bald) { P(-1.6, -24, 4.4, 1.2, S); P(-1, -23.7, 1.4, 0.6, '#fff0e0'); } if (p.knows) knowingFace(P, S, B);
  if (B.fur) { P(-4.4, -18, 3.4, 3, B.fur); P(1.8, -18, 3.4, 3, B.fur); for (let i = 0; i < 12; i++) P((i < 6 ? -4.4 : 1.8) + (i % 3) * 1.2, -18 + (i % 2) * 1.4, 0.5, 0.8, '#d8c8b4'); } if (B.chain) { for (let i = 0; i < 5; i++) P(-1.6 + i, -16.4 + (i === 2 ? 2 : i % 2 ? 1.4 : 0.4), 0.9, 0.9, '#f2c94c'); P(0, -13.6, 1.2, 1.4, '#f2c94c'); }
  if (B.cap) { P(-3, -25.6, 7, 2.6, B.cap); P(-3, -25.6, 7, 0.6, lite(B.cap, 0.2)); P(-3.4, -23.2, 7.8, 0.9, dark(B.cap, 0.7)); P(0, -24.8, 1, 1, '#c8a040'); } if (B.specs) for (const e of [-2, 0.7]) { P(e, -22.6, 2.3, 0.4, '#20242c'); P(e, -20.2, 2.3, 0.4, '#20242c'); P(e, -22.6, 0.3, 2.6, '#20242c'); P(e + 2, -22.6, 0.3, 2.6, '#20242c'); }
}

// ---------- La salle ----------
export const FLOOR = 250; // le bas du mur
export function parlour(g, t, f) {
  g.drawImage(keep(`ab-room${f}`, () => sheet(GW, GH, (q) => {
    if (f === 'IR') { R(q, 0, 0, GW, FLOOR, '#1f5a63'); for (let y = 0; y < 190; y += 24) for (let x = 0; x < GW; x += 24) { R(q, x, y, 24, 1, '#2e7b84'); R(q, x, y, 1, 24, '#2e7b84'); R(q, x + 9, y + 11, 7, 2, '#d9b45a'); R(q, x + 11, y + 9, 3, 6, '#d9b45a'); R(q, x + 12, y + 11, 1, 2, '#1f5a63'); } R(q, 0, 190, GW, 60, '#163f46'); R(q, 0, 190, GW, 3, '#d9b45a'); }
    else if (f === 'VE') { q.drawImage(grad(['#d8944e', '#c47c40'], GW, 160), 0, 0); R(q, 0, 160, GW, 90, '#3f7a6a'); R(q, 0, 160, GW, 3, '#2f5a4e'); R(q, 0, 163, GW, 1, '#7cb0a0'); }
    else if (f === 'RU') { R(q, 0, 0, GW, 160, '#2f4a3a'); for (let y = 6; y < 156; y += 16) for (let x = (y % 32 < 16 ? 8 : 0); x < GW; x += 16) { R(q, x, y, 3, 3, '#48695a'); R(q, x + 1, y - 2, 1, 7, '#48695a'); } R(q, 0, 160, GW, 90, '#4a2e1c'); for (let x = 0; x < GW; x += 38) { R(q, x + 4, 170, 30, 74, '#5a3a26'); R(q, x + 4, 170, 30, 1, '#7c5436'); } R(q, 0, 160, GW, 4, '#6e4a2e'); }
    else { R(q, 0, 0, GW, 166, '#b8c9a8'); R(q, 0, 166, GW, 84, '#4f6b52'); R(q, 0, 166, GW, 2, '#3f5742'); for (let i = 0; i < 40; i++) R(q, hash(i, 7) % GW, hash(i, 8) % 160, 8 + i % 20, 1, '#a8b998'); }
    const F = { IR: ['#7a2a2a', '#5a1c20'], VE: ['#a8502e', '#6c301e'], RU: ['#6a4a30', '#3e2a1c'], KP: ['#c9a85a', '#8c7038'] }[f]; q.drawImage(grad(F, GW, GH - FLOOR), 0, FLOOR); R(q, 0, FLOOR, GW, 3, dark(F[0], 0.5)); if (f === 'VE' || f === 'KP') for (let i = -14; i < 15; i++) wire(q, 300 + i * 30, FLOOR + 3, 300 + i * 64, GH, dark(F[0], 0.8)); for (let r = 0, y = FLOOR + 14; y < GH; r++, y += 12 + r * 5) R(q, 0, y, GW, 1, dark(F[0], 0.8));
  })), 0, 0);
  // la fenêtre et la ville dehors
  const wx = f === 'RU' ? 40 : 424, ww = 124, y0 = 40, y1 = 146; g.save(); g.beginPath(); g.rect(wx, y0, ww, y1 - y0); g.clip(); g.drawImage(grad(LAND[f].sky, GW, y1), 0, 0); starry(g, t, 40, ww, 50, wx, y0); g.drawImage(skyline(f), wx - (f === 'VE' ? 470 : 130), y1 - 118); if (f === 'VE') { g.translate(wx - 470, 0); LAND.VE.live(g, t, y1); g.translate(470 - wx, 0); } snowing(g, t, f, 60, y1, wx, wx + ww); g.restore();
  if (f === 'IR') { for (let j = 0; j < 34; j++) { const h = (ww / 2) * Math.sqrt(j / 34); R(g, wx - 1, y0 + j, ww / 2 - h + 1, 1, '#1f5a63'); R(g, wx + ww / 2 + h, y0 + j, ww / 2 - h + 1, 1, '#1f5a63'); R(g, wx + ww / 2 - h - 3, y0 + j, 4, 1, '#d9b45a'); R(g, wx + ww / 2 + h, y0 + j, 4, 1, '#d9b45a'); } R(g, wx - 4, y0 + 34, 4, y1 - y0 - 34, '#d9b45a'); R(g, wx + ww, y0 + 34, 4, y1 - y0 - 34, '#d9b45a'); R(g, wx - 8, y1, ww + 16, 6, '#d9b45a'); R(g, wx + ww / 2 - 2, y0, 4, y1 - y0, '#163f46'); }
  else { const C = { VE: '#8a5a32', RU: '#3a2416', KP: '#e8e4d8' }[f]; R(g, wx - 5, y0 - 5, ww + 10, 5, C); R(g, wx - 5, y1, ww + 10, 6, C); R(g, wx - 5, y0, 5, y1 - y0, C); R(g, wx + ww, y0, 5, y1 - y0, C); R(g, wx + ww / 2 - 2, y0, 4, y1 - y0, C); R(g, wx, y0 + 46, ww, 3, C); }
  if (f === 'VE') { for (const x of [wx - 44, wx + ww + 6]) { R(g, x, y0 - 4, 38, y1 - y0 + 8, '#2f6fa8'); for (let y = y0 + 4; y < y1 - 4; y += 7) R(g, x + 5, y, 28, 3, '#25588a'); } const a = Math.abs(Math.cos(t * 9)) * 70 + 14; R(g, 149, 0, 3, 24, '#3a2a1a'); R(g, 142, 22, 17, 8, '#3a2a1a'); R(g, 150 - a, 24, a * 2, 3, '#6a4a2a'); }
  if (f === 'RU') { for (const x of [wx - 30, wx + ww - 4]) for (let i = 0; i < 34; i++) R(g, x + i, 24, 1, 150 - (i % 8 < 4 ? 0 : 3), i % 8 < 4 ? '#7a2430' : '#5a1822'); R(g, wx - 34, 20, ww + 68, 6, '#d8b060'); R(g, 236, 26, 176, 116, '#d9b45a'); R(g, 241, 31, 166, 106, '#8a2a2a'); R(g, 256, 46, 136, 76, '#2c3a6a'); R(g, 290, 66, 68, 36, '#8a2a2a'); R(g, 312, 76, 24, 16, '#d9b45a'); for (let x = 246; x < 402; x += 12) for (const y of [36, 127]) R(g, x, y, 6, 5, '#d9b45a'); }
  if (f === 'KP') { for (let y = y0; y < y1; y += 5) for (const x of [wx, wx + ww - 30]) for (let i = (y % 2) * 2; i < 30; i += 5) R(g, x + i, y, 3, 3, '#f4f4ee'); const on = Math.floor(t * 7) % 23 !== 0; R(g, 90, 14, 120, 6, on ? '#f4fbff' : '#9aa4ae'); R(g, 86, 10, 128, 4, '#8c948c'); if (on) shine(g, 150, 22, 150, 90, '#d8ecff', 0.35); } else { const lx = f === 'RU' ? 214 : 150; if (f !== 'VE') { R(g, lx - 1, 0, 3, 40, '#2a1c14'); R(g, lx - 16, 40, 34, 14, f === 'RU' ? '#e08a3a' : '#d9b45a'); R(g, lx - 10, 54, 22, 4, '#fff0c0'); } else R(g, 143, 30, 15, 8, '#fff0c0'); shine(g, lx, 52, 170, 130, LAND[f].lamp, 0.4); }
}
// Ce qu'on boit : le verre, sa boisson, la théière ou la cafetière (tea et pot : bigitems.js).
const BREW = { IR: ['#e8b870', '#b5541c', '#c8963a'], VE: ['#f4f0e8', '#3a2416', '#b8bcc4'], RU: ['#b8bcc4', '#a0461c', '#d8a840'], KP: ['#e8e4d8', '#b8803a', '#a8acb4'] };
export const brew = (f) => BREW[f];
