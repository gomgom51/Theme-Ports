// Les objets que les films se partagent : chacun peint une seule fois à mi-taille, cerné d'un trait sombre, puis posé deux fois plus
// grand (des pixels de 2). Choix du propriétaire (2026-12-30) : les personnages gardent leurs gros pixels, les objets sont plus fins.
// Un objet se peint en unités de s autour de son point d'attache, celui de l'appel ; la lumière vient de la gauche.
import { R } from './pixel.js';
import { dark, keep, lite, sheet, shine } from './bigfilm.js';

const FINE = 2.4; // sous cette taille, l'objet se peint à l'échelle 1 : à mi-taille il n'en resterait que trois pixels
const INKED = 0.3; // le trait : la couleur voisine, assombrie d'autant

// Le trait : tout point vide qui touche l'objet prend, assombrie, la couleur du voisin.
function ink(c) {
  const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, src = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (src[i + 3]) continue;
    const near = [x && i - 4, x < w - 1 && i + 4, y && i - w * 4, y < h - 1 && i + w * 4].find((n) => n !== false && n > 0 && src[n + 3]);
    if (near) { for (let k = 0; k < 3; k++) d[i + k] = src[near + k] * INKED; d[i + 3] = 255; }
  }
  g.putImageData(im, 0, 0);
  return c;
}

// Penché : on tourne le dessin à mi-taille, avant le trait, qui reste net. Par pas de 3 degrés, chacun gardé.
const TURN = Math.PI / 60;
const leaning = (c, ox, oy, a) => { const m = Math.ceil(Math.hypot(Math.max(ox, c.width - ox), Math.max(oy, c.height - oy))) + 1; return sheet(2 * m, 2 * m, (q) => { q.translate(m, m); q.rotate(a); q.drawImage(c, -ox, -oy); }); };
// Pose un objet. box : ce qu'il occupe autour de son point d'attache [gauche, haut, droite, bas] ; a : penché de tant de radians.
// paint reçoit P(x, y, largeur, hauteur, couleur), B (une forme galbée, rangée par rangée) et u, la taille d'une unité en pixels.
export function put(g, name, x, y, s, box, paint, a = 0) {
  const k = s < FINE ? 1 : 2, u = Math.max(0.5, Math.round(s / k * 4) / 4), n = Math.round(a / TURN) % 120; let ox = Math.ceil(-box[0] * u) + 2, oy = Math.ceil(-box[1] * u) + 2;
  const flat = () => sheet(ox + Math.ceil(box[2] * u) + 2, oy + Math.ceil(box[3] * u) + 2, (q) => {
    const at = (v) => Math.round(v * u), P = (px, py, w, h, col) => R(q, ox + at(px), oy + at(py), Math.max(1, at(px + w) - at(px)), Math.max(1, at(py + h) - at(py)), col);
    const B = (pts, col, { lo = dark(col, 0.74), hi = lite(col, 0.28), sh = 0.24, li = 0.16 } = {}) => {
      const y0 = at(pts[0][0]), y1 = Math.max(y0 + 1, at(pts[pts.length - 1][0]));
      for (let j = y0, i = 0; j < y1; j++) {
        const v = (j + 0.5) / u; while (i < pts.length - 2 && v > pts[i + 1][0]) i++;
        const [va, la, ra] = pts[i], [vb, lb, rb] = pts[i + 1], f = Math.max(0, Math.min(1, (v - va) / (vb - va || 1))), L = at(la + (lb - la) * f), w = Math.max(1, at(ra + (rb - ra) * f) - L);
        R(q, ox + L, oy + j, w, 1, col); const p = Math.round(w * sh), r = Math.round(w * li);
        if (p) R(q, ox + L + w - p, oy + j, p, 1, lo); if (r) R(q, ox + L, oy + j, r, 1, hi);
      }
    };
    paint(P, B, u);
  });
  const c = keep(`it-${name}|${u}|${n}`, () => { const f = flat(); return ink(n ? leaning(f, ox, oy, n * TURN) : f); });
  if (n) ox = oy = c.width / 2;
  const was = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
  g.drawImage(c, Math.round(x) - ox * k, Math.round(y) - oy * k, c.width * k, c.height * k);
  g.imageSmoothingEnabled = was;
}
// Un disque (cadran, médaille, poêle), en unités.
const disc = (B, x, y, r, c, o) => { const p = []; for (let i = 0; i <= 12; i++) { const v = -1 + i / 6, w = r * Math.sqrt(Math.max(0, 1 - v * v)); p.push([y + v * r, x - w, x + w]); } B(p, c, o); };
const FLAT = { sh: 0, li: 0 }, BRASS = '#e8b83a';

// ---------- À boire ----------
export const cup = (g, x, y, s) => put(g, 'cup', x, y, s, [-2.2, -4.4, 3.8, 0.2], (P, B, u) => {
  P(1.8, -3.4, 1.7, 0.6, '#e4e0d6'); P(2.9, -3.4, 0.6, 2.2, '#d0ccc4'); P(1.6, -1.6, 1.7, 0.6, '#c0bcb4');
  B([[-4.2, -2, 2], [-1.4, -2, 2], [-0.5, -1.6, 1.6], [0, -1.1, 1.1]], '#f6f2e8', { lo: '#c4c4c6', hi: '#ffffff' });
  P(-1.5, -4.2 + 1 / u, 3, 0.7, '#6a4020'); if (u > 1.6) P(-1.2, -4.2 + 1 / u, 0.9, 1 / u, '#a8703c');
});
export const mug = (g, x, y, s) => put(g, 'mug', x, y, s, [-2.2, -6.8, 3.6, 0.2], (P, B, u) => {
  P(1.8, -4.3, 1.6, 0.6, '#d8e0e0'); P(2.8, -4.3, 0.6, 3, '#b8c4c8'); P(1.8, -1.7, 1.6, 0.6, '#a8b4b8');
  B([[-5, -2, 2], [0, -2, 2]], '#e6a42c', { lo: '#b8741c', hi: '#ffd878' }); P(-2, -0.5, 4, 0.5, '#f4e4b0');
  for (const a of [-0.8, 0.5]) P(a, -4, 0.4, 3, '#f8c458');
  B([[-6.6, -1.4, 1], [-6, -2, 2.2], [-4.6, -2.2, 2.2]], '#fff8e8', { lo: '#dccfae' }); if (u > 1.4) P(1.2, -4.8, 0.6, 1, '#fff8e8');
});
const glassOf = (name, drink, light) => (g, x, y, s) => put(g, name, x, y, s, [-1.8, -7.4, 2.2, 0.8], (P, B, u) => {
  B([[-7, -1.4, 1.8], [-5, -1.6, 2], [-3.6, -1.2, 1.6], [-3, -0.4, 0.8]], '#dcecf0', { lo: '#a8c0c8', hi: '#ffffff' });
  B([[-5.6, -1.2, 1.6], [-4.2, -1.1, 1.5], [-3.3, -0.4, 0.8]], drink, { hi: light }); P(-1.2, -5.6, 2.8, 1 / u, light);
  P(0, -3, 0.5, 3, '#dcecf0'); P(-1.2, -0.1, 2.9, 0.6, '#dcecf0'); P(-1.2, -0.1, 1, 0.6, '#ffffff');
});
export const wine = glassOf('wine', '#a82c3c', '#d85c64');
export const flute = (g, x, y, s) => put(g, 'flute', x, y, s, [-1.4, -6.2, 2, 0.9], (P, B, u) => {
  B([[-5.8, -0.9, 1.5], [-2.6, -0.8, 1.4], [-1.6, -0.1, 0.7]], '#e4eef0', { lo: '#a8c0c8', hi: '#ffffff' });
  B([[-4.8, -0.6, 1.2], [-2.6, -0.5, 1.1], [-1.8, 0, 0.6]], '#f2c04a', { lo: '#d8962c', hi: '#ffe48a' }); P(-0.6, -4.8, 1.8, 1 / u, '#fff4c8');
  P(0, -1.6, 0.6, 2.1, '#dcecf0'); P(-0.8, 0.3, 2.2, 0.5, '#dcecf0');
});
// La bouteille de champagne, le goulot au point d'attache ; a : vers où pend le fond (0 : droit en bas).
export const bottle = (g, x, y, s, a = 0) => put(g, 'bottle', x, y, s, [-1.9, -0.8, 1.9, 10], (P, B, u) => {
  B([[-0.6, -0.8, 0.8], [2.6, -0.8, 0.8], [4.4, -1.6, 1.6], [9.4, -1.6, 1.6], [9.8, -1.2, 1.2]], '#23683c', { lo: '#143f26', hi: '#5cae74' });
  B([[-0.6, -0.8, 0.8], [1.8, -0.8, 0.8]], BRASS, { hi: '#fff0a8', lo: '#a87a1c' }); if (u > 1.6) P(-0.8, 0.6, 1.6, 1 / u, '#a87a1c');
  B([[5.2, -1.6, 1.6], [8.2, -1.6, 1.6]], '#f4ecd0', { lo: '#cfc09a', hi: '#fffaf0' }); P(-0.8, 6, 1.6, 0.5, '#8a2434'); if (u > 1.6) P(-0.5, 7.1, 1, 1 / u, '#a8946c');
}, -a);

// ---------- L'argent, le courrier ----------
const GREENS = ['#5ea264', '#7cbe7c'];
export const notes = (g, x, y, s, n = 4) => { for (let i = 0; i < n; i++) put(g, `notes${i % 2}`, x + (i % 3 - 1) * 0.3 * s, y - i * 2.4 * s, s, [-6.2, -2.6, 6.2, 0.2], (P, B, u) => {
  B([[-2.4, -6, 6], [0, -6, 6]], GREENS[i % 2], { sh: 0.1, li: 0 }); P(-6, -2.4, 12, 1 / u, '#d8f0cc'); if (u > 1.2) P(-6, -1.1, 12, 1 / u, dark(GREENS[i % 2], 0.8));
  P(-1.4, -2.4, 2.8, 2.4, '#f4eedc'); P(0.9, -2.4, 0.5, 2.4, '#cfc4a4');
}); };
export const kraft = (g, x, y, s, fat = 1) => { const n = Math.max(1, Math.round(3 * fat)); put(g, `kraft${n}`, x, y, s, [-6.2, -5 - n, 6.2, 4.2], (P, B, u) => {
  for (let i = n; i > 0; i--) { const e = (i % 2) * 0.4; B([[-4 - i, -5 + e, 5 - e], [-3.4, -5 + e, 5 - e]], GREENS[i % 2], { sh: 0.12, li: 0, hi: null }); P(-5 + e, -4 - i, 10 - 2 * e, 1 / u, '#e4f4d8'); }
  P(-0.8, -4 - n, 1.6, n + 0.4, '#f4eedc');
  B([[-4, -6, 6], [4, -6, 6]], '#c49a64', { lo: '#ac8450', hi: '#d4ae7a', sh: 0.14, li: 0.06 }); P(-6, -4, 12, 0.5, '#e8c898'); P(-6, 3.5, 12, 0.5, '#94703c');
  const m = Math.max(5, Math.round(6 * u)); for (let i = 0; i < m; i++) for (const e of [i, 2 * m - 1 - i]) { P(-6 + e / u * (6 * u / m), -4 + 3.8 * i / m, 1 / u, 1.4 / u, '#8c6a3c'); P(-6 + e / u * (6 * u / m), -4 + 3.8 * i / m + 1.4 / u, 1 / u, 1 / u, '#d8b484'); }
  if (u > 2) { P(-0.9, -0.6, 1.8, 1.8, '#a8342c'); P(-0.6, -0.4, 0.6, 0.6, '#d8604c'); }
}); };
export const parcel = (g, x, y, s) => put(g, 'parcel', x, y, s, [-5.2, -9.4, 5.2, 0.2], (P, B, u) => {
  B([[-7, -5, 5], [0, -5, 5]], '#b8864a', { lo: '#94683a', hi: '#c89a5c', sh: 0.12, li: 0.06 }); P(-5, -7, 10, 0.8, '#dcb074'); P(-5, -0.5, 10, 0.5, '#7c5630');
  if (u > 1.2) { P(-4.2, -2.2, 2.6, 1 / u, '#9c7040'); P(1.6, -5.4, 2, 1 / u, '#9c7040'); }
  if (u > 1.6) { P(1.5, -2.8, 2.4, 1.9, '#f4eedc'); P(1.8, -2.4, 1.6, 1 / u, '#8a8478'); P(1.8, -1.7, 1.1, 1 / u, '#8a8478'); }
  P(-0.6, -7, 1.2, 7, '#f0e2bc'); P(0.2, -7, 0.4, 7, '#c8b482'); P(-5, -4.4, 10, 1.1, '#f0e2bc'); P(-5, -3.7, 10, 0.4, '#c8b482'); P(-0.8, -4.7, 1.6, 1.6, '#fff6dc');
  for (const e of [-1, 1]) { P(e < 0 ? -2.6 : 0.8, -9, 1.8, 0.6, '#f0e2bc'); P(e < 0 ? -2.6 : 2, -9, 0.6, 1.6, '#f0e2bc'); P(e < 0 ? -2.2 : 0.4, -7.6, 1.8, 0.6, '#d8c490'); } P(-0.5, -8.2, 1, 1.2, '#fff6dc');
});
// La médaille : ruban aux couleurs de la compagnie, disque d'or à l'étoile. (x, y) : le milieu du disque.
export const medal = (g, x, y, c, s = 1) => put(g, `medal${c}`, x, y, s * 3, [-3.6, -7.9, 3.6, 3.6], (P, B, u) => {
  P(-2.4, -7.7, 2.4, 5.2, c); P(-2.4, -7.7, 0.6, 5.2, lite(c, 0.3)); P(0, -7.7, 2.4, 5.2, '#f8f4ec'); P(1.8, -7.7, 0.6, 5.2, '#ccc8c0'); P(-0.8, -3.6, 1.6, 0.7, '#a87a1c');
  disc(B, 0, 0, 3.3, '#f2c83a', { lo: '#b8821c', hi: '#fff0a0' }); disc(B, 0, 0, 2.3, '#e0a82c', { sh: 0, li: 0 }); // l'étoile
  const e = Math.max(1, Math.round(u * 0.6)) / u, X = -e / 2; for (const [i, j, w] of [[0, -2, 1], [-2, -1, 5], [-1, 0, 3], [-1, 1, 1], [1, 1, 1]]) P(X + i * e, j * e, w * e, e, '#fff4b8');
});

// ---------- La lumière ----------
const lampBody = (P, B, u, glass, y0, frame = '#2c2c34') => { // y0 : le bas ; la cage, la flamme, l'anneau
  B([[y0 - 5.4, -1.6, 1.6], [y0 - 4.6, -2.1, 2.1], [y0 - 1.4, -2.1, 2.1], [y0 - 0.8, -1.7, 1.7]], glass, { lo: dark(glass, 0.86), hi: '#ffffff' }); P(-0.5, y0 - 3.4, 1, 2, '#fffbe8'); P(-0.4, y0 - 1.8, 0.8, 0.8, '#ff9a3a');
  for (const e of [-2.2, 1.8]) P(e, y0 - 5.4, 0.4, 4.8, frame); P(-2.6, y0 - 0.9, 5.2, 0.9, frame); P(-2.6, y0 - 0.9, 1.6, 1 / u, lite(frame, 0.3));
  B([[y0 - 7, -0.8, 0.8], [y0 - 6.2, -1.6, 1.6], [y0 - 5.4, -2.4, 2.4]], frame, { hi: lite(frame, 0.35) }); P(-1.8, y0 - 8.8, 0.4, 2.2, '#6a6a74'); P(1.4, y0 - 8.8, 0.4, 2.2, '#6a6a74'); P(-1.8, y0 - 9.2, 3.6, 0.5, '#8a8a94');
};
export const lamp = (g, x, y, s) => put(g, 'lamp', x, y, s, [-2.8, -9.4, 2.8, 1.1], (P, B, u) => lampBody(P, B, u, '#ffe8a8', 0.9)); // posée
export const heldLamp = (g, x, y, s, glass = '#ffd98a') => put(g, `held${glass}`, x, y, s, [-2.8, -0.6, 2.8, 9.4], (P, B, u) => lampBody(P, B, u, glass, 9.2, '#3a2a1a')); // pendue à la main

export const lantern = (c = '#ffd98a') => (g, x, y, s) => { shine(g, x, y - 2 * s, 16 * s, 16 * s, c, 0.5); heldLamp(g, x, y - 5.4 * s, s * 0.72, c); }; // à bout de bras, pour `hold`

// ---------- Les bagages, les sacs, les récipients ----------
export const suitcase = (g, x, y, s) => put(g, 'suitcase', x, y, s, [-9.2, -14.2, 9.2, 0.2], (P, B, u) => {
  P(-3, -13.8, 6, 1.2, '#5a3a20'); P(-3, -13.8, 1.1, 3, '#5a3a20'); P(1.9, -13.8, 1.1, 3, '#452a16'); P(-2.6, -13.8, 4, 1 / u, '#8a5c34');
  B([[-11, -8.6, 8.6], [-10.4, -9, 9], [-0.6, -9, 9], [0, -8.6, 8.6]], '#94613a', { lo: '#7a4c2a', hi: '#ac784a', sh: 0.12, li: 0.06 }); P(-9, -7.2, 18, 0.5, '#5a3a20'); P(-9, -6.7, 18, 1 / u, '#b88454');
  for (const e of [-6.2, 4.6]) { P(e, -11, 1.6, 11, '#5a3a20'); P(e, -11, 0.5, 11, '#7a5230'); P(e - 0.2, -7.8, 2, 1.7, BRASS); P(e + 0.4, -7.3, 0.8, 0.7, '#5a3a20'); }
  for (const [a, b] of [[-9, -11], [7.4, -11], [-9, -1.6], [7.4, -1.6]]) P(a, b, 1.6, 1.6, '#c8965c');
  if (u > 1.2) { P(-2.8, -5.2, 3.4, 2.6, '#e8d8a8'); P(-2.8, -5.2, 3.4, 0.7, '#c8443c'); P(1.4, -4, 2.2, 2.2, '#4c8ab4'); P(2, -3.4, 1, 1, '#d8ecf4'); }
});
export const brief = (g, x, y, s, open = 0) => put(g, `brief${open ? 1 : 0}`, x, y, s, [-6.4, -9.4, 6.4, 0.2], (P, B) => { // la mallette ; open : sans sa poignée, le couvercle est levé
  if (!open) { P(-1.8, -9.2, 3.6, 0.8, '#3a2018'); P(-1.8, -9.2, 0.8, 2, '#3a2018'); P(1, -9.2, 0.8, 2, '#2a1610'); P(-1.4, -9.2, 2, 0.4, '#7a4c34'); }
  B([[-7.4, -5.8, 5.8], [-6.9, -6.2, 6.2], [-0.4, -6.2, 6.2], [0, -5.8, 5.8]], '#6a3e2a', { lo: '#4e2c1e', hi: '#7e4e36', sh: 0.12, li: 0.06 }); P(-5.8, -7.2, 11.6, 0.5, '#a06a48'); P(-6.2, -4.8, 12.4, 0.5, '#4a2a1c');
  for (const e of [-4, 2.8]) { P(e, -5.6, 1.4, 1.8, BRASS); P(e, -5.6, 1.4, 0.5, '#fff0b0'); P(e + 0.4, -4.7, 0.6, 0.6, '#7a5210'); } for (const e of [-6.2, 5]) P(e, -1.2, 1.2, 1.2, '#a06a48');
});
export const bag = (g, x, y, s, empty = 0) => put(g, `bag${empty ? 0 : 1}`, x, y, s, [-4.2, -16.4, 7.4, 0.2], (P, B, u) => { // le sac de provisions : le pain, les poireaux
  if (!empty) {
    for (let i = 0; i < 9; i++) { P(1.4 + i * 0.34, -7 - i, 2.2, 1.2, '#d89a4c'); P(1.4 + i * 0.34, -7 - i, 0.6, 1.2, '#f0c078'); P(3 + i * 0.34, -7 - i, 0.6, 1.2, '#a8682c'); if (i % 3 === 1) P(1.8 + i * 0.34, -7 - i, 1.4, 0.5, '#8a5424'); }
    for (const [a, h] of [[-3, 5], [-1.2, 6.6]]) { P(a, -6 - h, 1, h, '#eef4dc'); P(a + 0.6, -6 - h, 0.4, h, '#c4d4a8'); P(a - 0.7, -8.4 - h, 0.9, 3, '#3f8a44'); P(a + 0.2, -9.2 - h, 0.8, 3.6, '#5cae58'); P(a + 1, -8 - h, 0.8, 2.6, '#3f8a44'); }
  }
  B([[-7, -4, 4], [0, -3.7, 3.7]], '#c49a64', { lo: '#a07644', hi: '#dcb47c', sh: 0.2 }); for (let i = 0; i < 4; i++) P(-4 + i * 2, -7.4, 1, 0.6, '#c49a64'); P(-1, -6.6, 1 / u, 6, '#ac8450'); if (u > 1.4) { P(-0.2, -4.6, 2.4, 2.4, '#7aa058'); P(0.4, -4, 1.2, 1.2, '#e4f0c8'); }
});
export const pail = (g, x, y, s, full = 0) => put(g, `pail${full ? 1 : 0}`, x, y, s, [-3.9, -9.4, 3.9, 0.2], (P, B, u) => {
  B([[-9, -3.5, 3.5], [0, -2.5, 2.5]], '#8c9cac', { lo: '#5c6c7c', hi: '#d4dee8' }); P(-3.7, -9.2, 7.4, 0.9, '#dce4ec'); P(2, -9.2, 1.7, 0.9, '#98a8b8'); for (const v of [-6.4, -1.4]) P(-3, v, 6, 1 / u, '#64748a');
  if (full) P(-3, -9 + 0.5, 5.4, 0.7, '#6cc0e0'); P(-3.8, -8.6, 0.7, 1.2, '#48586a'); P(3.1, -8.6, 0.7, 1.2, '#48586a');
});
export const barrel = (g, x, y, s, open = 0) => put(g, `barrel${open ? 1 : 0}`, x, y, s, [-7, -18.8, 12.4, 0.4], (P, B, u) => {
  const W = (v) => 5 + Math.sin(-v / 15 * Math.PI) * 1.4, pts = Array.from({ length: 11 }, (_, i) => { const v = -15 + i * 1.5; return [v, -W(v), W(v)]; }); B(pts, '#a0603a', { lo: '#6e3e22', hi: '#c8845a' });
  for (const e of [-0.72, -0.4, -0.05, 0.3, 0.62]) for (let v = -14.4; v < -0.8; v += 0.5) P(e * W(v), v, 1 / u, 0.6, '#7c4828'); // les douves
  for (const v of [-13, -9.4, -5.6, -2]) { const w = W(v); P(-w, v, 2 * w, 1.1, '#4c5460'); P(-w, v, w * 0.4, 1.1, '#98a2ae'); P(w * 0.5, v, w * 0.5, 1.1, '#2c323c'); }
  B([[-16.2, -3, 3], [-15.4, -5, 5], [-14.4, -4.6, 4.6]], open ? '#1c120c' : '#b87448', open ? FLAT : { hi: '#d89a68' }); if (open) { P(-5, -15.5, 1, 0.8, '#c8845a'); P(4, -15.5, 1, 0.8, '#6e3e22'); B([[-18.4, 4, 10], [-17.6, 2, 12], [-16.4, 3, 11]], '#b87448', { hi: '#d89a68' }); }
});
export const drumOf = (g, x, y, s, tilt = 0) => put(g, 'toxic', x, y, s, [-6.8, -17.4, 6.8, 0.4], (P, B, u) => { // le fût de déchets
  B([[-17, -6, 6], [0, -6, 6]], '#e0a82c', { lo: '#a87818', hi: '#f8d060' }); for (const a of [-17, -11.8, -6.2, -1]) { P(-6.4, a, 12.8, 1.1, '#8a6414'); P(-6.4, a, 4, 1.1, '#d8b040'); P(3.4, a, 3, 1.1, '#5c420c'); }
  for (let i = 0; i < 8; i++) P(-(0.6 + i * 0.34), -10.8 + i * 0.6, 2 * (0.6 + i * 0.34), 0.7, '#14161c'); P(-0.5, -9.6, 1, 2, '#ffe070'); P(-0.5, -7.1, 1, 0.7, '#ffe070'); // l'écriteau « danger »
}, tilt);
export const purse = (g, x, y, s, c, real = 0) => put(g, `purse${c}${real ? 1 : 0}`, x, y, s, [-6.4, -6, 6.4, 7.8], (P, B, u) => {
  const m = real ? '#ffe27a' : '#e0c078', d = real ? '#c8962c' : '#a8884c'; P(-3.6, -5.6, 7.2, 1, m); P(-4, -4.8, 1, 5, m); P(3, -4.8, 1, 5, d);
  B([[0, -5.4, 5.4], [1, -6, 6], [6.6, -6.2, 6.2], [7.6, -5.6, 5.6]], c); B([[0.2, -5.2, 5.2], [3, -3.8, 3.8], [4, -1.8, 1.8]], lite(c, 0.14), { hi: lite(c, 0.4) }); P(-6, 6.6, 12, 1 / u, dark(c, 0.6));
  P(-1.4, 2.8, 2.8, 2.2, m); P(-0.5, 3.4, 1, 1, dark(c, 0.5)); if (real && u > 1.4) P(-1.4, 2.8, 1, 0.6, '#fff8d0'); for (const e of [-4.2, 3.2]) P(e, -0.4, 1, 1, m);
});

export const stump = (g, x, y, s) => put(g, 'stump', x, y, s, [-2, -5.4, 2, 1.8], (P, B) => { // ce qui reste de la bouteille : le goulot, brisé
  B([[-5.2, -0.9, 0.9], [-2.8, -1, 1]], '#f2cf4a', { hi: '#fff0a8' }); P(-1.1, -3.1, 2.2, 0.4, '#c8a02c'); B([[-2.8, -0.9, 0.9], [-0.8, -1, 1], [0.6, -1.7, 1.7]], '#23683c', { hi: '#5cae78' });
  for (const [e, h] of [[-1.7, 0.9], [-0.7, 0.4], [0.2, 1], [1.1, 0.5]]) P(e, 0.5, 0.6, h, '#7cc494');
});

// ---------- La ville, le bord, le quai ----------
export const dial = (g, x, y, r, gem = 0) => put(g, `dial${gem ? 1 : 0}`, x, y, r / 2, [-2.6, -3.7, 2.6, 3.7], (P, B, u) => { // la montre, sur son bracelet
  const b = gem ? '#e8c860' : '#8a5c34', m = gem ? '#ffe27a' : '#d8b04a'; B([[-3.5, -1, 1], [3.5, -1, 1]], b); for (let v = -3.2; v < 3.4; v += 0.8) P(-1, v, 2, 1 / u, dark(b, 0.75));
  disc(B, 0, 0, 2.1, m, { lo: dark(m, 0.7) }); P(2, -0.3, 0.5, 0.7, m); disc(B, 0, 0, 1.45, '#fdfcf4', FLAT); for (const [a, c] of [[0, -1.2], [0, 1], [-1.2, 0], [1, 0]]) P(a - 0.1, c - 0.1, 1 / u, 1 / u, '#6a6a70');
  P(-0.1, -0.9, 1 / u, 1, '#14161c'); P(-0.1, -0.1, 0.9, 1 / u, '#14161c'); if (gem) for (const [a, c] of [[-1.7, -1.1], [1.4, -1.1], [-1.7, 1], [1.4, 1]]) P(a, c, 1 / u, 1 / u, '#ffffff');
});
export const handset = (g, x, y, s, c) => put(g, `handset${c}`, x, y, s, [-1.4, -1.1, 2.4, 8.2], (P, B, u) => { // le combiné du téléphone ; (x, y) : le haut du manche
  B([[-0.6, 0.4, 1.8], [0.6, 0.1, 1.6], [6.4, 0.1, 1.6], [7.6, 0.4, 1.8]], c); for (const v of [-0.8, 5.6]) { B([[v, -0.9, 1.6], [v + 2, -0.9, 1.6]], c); P(-1.2, v + 0.3, 0.6, 1.5, lite(c, 0.24)); } if (u > 1.4) for (const v of [-0.3, 6.1]) P(-1.2, v + 0.2, 1 / u, 1 / u, dark(c, 0.4));
});
export const walkie = (g, x, y, s, on = true) => put(g, `walkie${on ? 1 : 0}`, x, y, s, [-2.7, -14.4, 2.9, 2.2], (P, B, u) => { // le téléphone de l'ombre, antenne sortie
  P(1.2, -14, 0.9, 6, '#3a404c'); P(1.2, -14.2, 0.9, 1, '#6a7280'); B([[-9, -2.4, 2.6], [1.4, -2.4, 2.6], [2, -2, 2.2]], '#2e343e', { hi: '#5a6270', lo: '#1c2028', li: 0.1 }); for (let i = 0; i < 3; i++) P(-1.2 + i * 1, -8.6, 0.5, 0.4, '#14161c');
  P(-1.7, -7.8, 3.6, 3, '#14181c'); P(-1.4, -7.5, 3, 2.4, on ? '#8ce078' : '#4c5a4c'); if (on) { P(-1, -7, 1.8, 1 / u, '#2c5a2c'); P(-1, -6.1, 1.1, 1 / u, '#2c5a2c'); }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) P(-1.6 + i * 1.3, -4 + j * 1.7, 0.9, 1, j === 2 && i !== 1 ? '#c8504c' : '#c4c8d0');
});
export const mic = (g, x, y, s) => put(g, 'mic', x, y, s, [-2.2, -10.6, 2.2, 0.2], (P, B, u) => {
  B([[-6.4, -0.9, 0.9], [0, -0.7, 0.7]], '#2a2a32', { hi: '#5a5a66' }); disc(B, 0, -8.4, 2, '#6a6a78', { hi: '#b0b0bc', lo: '#3c3c48' }); for (const v of [-9.4, -8.3, -7.3]) P(-1.2, v, 2.6, 1 / u, '#3c3c48');
  B([[-6.4, -1.7, 1.7], [-4, -1.7, 1.7]], '#d83a34', { hi: '#ff7a6c' }); P(-0.9, -5.6, 1.8, 0.8, '#fff4ec');
});
export const teddy = (g, x, y, k) => put(g, 'teddy', x, y, k * 3, [-4.6, -7.8, 4.6, 3.4], (P, B, u) => { // l'ours du chargement de passagers (bigdark.js)
  const F = '#b07c42', S = { lo: '#845828', hi: '#d0a068' }; for (const e of [-2.4, 2.4]) { disc(B, e, -6.4, 1.1, F, S); P(e - 0.4, -6.6, 0.9, 0.9, '#e0b890'); } for (const e of [-3, 1.4]) B([[1.2, e, e + 1.8], [2.4, e - 0.6, e + 2.2], [3.1, e - 0.4, e + 2]], F, S); for (const e of [-3.6, 3.6]) disc(B, e, -1, 1, F, S);
  disc(B, 0, 0, 2.9, F, S); disc(B, 0, 0.3, 1.6, '#d8ac74', FLAT); disc(B, 0, -4.4, 2.6, F, S); disc(B, 0, -3.5, 1.2, '#e4c090', FLAT); for (const e of [-1.2, 0.8]) P(e, -5.1, 0.6, 0.7, '#14161c'); P(-1 / u, -4.1, 3 / u, 0.6, '#3a2414'); P(0, -3.6, 1 / u, 0.6, '#3a2414'); P(-1.6, -2.3, 3.2, 0.7, '#c8403c'); P(-0.5, -2.5, 1, 1, '#e8645c');
});
export const grapnel = (g, x, y, s) => put(g, 'grapnel', x, y, s, [-4.6, -7.2, 4.6, 3.4], (P, B, u) => {
  for (const e of [-1, 1]) { P(e > 0 ? 0.6 : -3.8, -6.4, 3.2, 1.1, '#98a2ae'); P(e > 0 ? 3.1 : -4.2, -6.4, 1.1, 3.8, '#c4ccd6'); P(e > 0 ? 3.4 : -4, -3, 0.6, 1, '#eef4fa'); }
  B([[-6.8, -0.9, 0.9], [2, -0.9, 0.9]], '#8a94a0', { hi: '#d0d8e0' }); P(-1.4, 1.6, 2.8, 1.4, '#6a7480'); P(-0.4, 2, 0.8, 0.6, '#1c2028');
});
// La poêle du coq ; elle tourne autour de la main, a : vers où elle pointe.
export const skillet = (g, x, y, a, s) => put(g, 'skillet', x, y, s, [-1, -6.4, 23.4, 6.4], (P, B, u) => {
  B([[-0.9, 0, 12], [0.9, 0, 12]], '#6a4630', FLAT); P(0, -0.9, 12, 0.6, '#a87850'); P(0, 0.5, 12, 0.5, '#3a2418'); P(0.8, -0.3, 0.8, 0.7, '#1c1210'); P(10, -0.7, 2.6, 1.4, '#4a4a54');
  disc(B, 17, 0, 6.1, '#4a4a54', { hi: '#8a8a98', lo: '#2a2a32' }); disc(B, 17, 0, 4.7, '#2e2e36', { hi: '#3e3e48', lo: '#24242a' }); P(13.8, -2.6, 1, 2, '#6a6a78'); P(14.8, -3.4, 1.4, 0.8, '#6a6a78');
}, a);
// La corne de brume : l'embouchure au point d'attache, le pavillon vers d.
export const fogHorn = (g, x, y, s, d = 1) => put(g, `horn${d}`, x, y, s, d > 0 ? [-1, -3.6, 11.8, 3.6] : [-11.8, -3.6, 1, 3.6], (P, B, u) => {
  const n = Math.round(11 * u); for (let i = 0; i < n; i++) { const v = i / u, h = 1 + (v / 11) ** 2 * 5, X = d > 0 ? v : -v - 1 / u; P(X, -h / 2, 1 / u, h, '#d8a83a'); P(X, -h / 2, 1 / u, h * 0.3, '#ffe696'); P(X, h * 0.24, 1 / u, h * 0.26, '#a0741c'); }
  P(d > 0 ? 10.8 : -11.5, -3.3, 0.7, 6.6, '#f4cc60'); P(d > 0 ? -0.6 : -0.4, -0.9, 1, 1.8, '#8a6414'); P(d > 0 ? 3 : -3.8, -1, 0.8, 2, '#a0741c');
});
export const stool = (g, x, y, s) => put(g, 'stool', x, y, s, [-7.4, -2.6, 7.4, 7.6], (P, B, u) => { // le pliant du pêcheur
  for (let i = 0; i < 24; i++) { const v = i * 0.3; P(-5.8 + i * 0.48, v, 1.2, 0.5, '#aab4be'); P(4.6 - i * 0.48, v, 1.2, 0.5, '#7c8691'); } P(-6.6, 6.8, 2.4, 0.6, '#3a4048'); P(4.2, 6.8, 2.4, 0.6, '#3a4048'); P(-0.6, 3.2, 1.2, 1.1, '#e4eaf0');
  B([[-2.2, -7, 7], [0, -6.4, 6.4]], '#d0402f', { lo: '#a02c24', hi: '#f07c64', li: 0.08, sh: 0.12 }); for (const e of [-4, -0.6, 2.8]) P(e, -2.2, 1.2, 2.2, '#f0e6d4');
});
export const bollard = (g, x, y, c = '#22262e', s = 1) => put(g, `bollard${c}`, x, y, s * 3, [-2, -4.6, 2, 0.2], (P, B, u) => { // la bitte d'amarrage
  B([[-1, -1.7, 1.7], [0, -1.8, 1.8]], c); B([[-3.6, -1, 1], [-0.8, -1.1, 1.1]], c); B([[-4.4, -1.3, 1.3], [-4, -1.7, 1.7], [-3.4, -1.7, 1.7], [-3, -1.2, 1.2]], c, { hi: lite(c, 0.4) }); P(-1.2, -4.4, 1.8, 1 / u, lite(c, 0.45)); if (u > 1.4) for (const e of [-1.4, 1]) P(e, -0.6, 0.4, 0.4, lite(c, 0.35));
});
// Une caisse de bois : planches, cadre et écharpe. (x, y) : le coin du haut, comme crateBox() (bigfilm.js) pour les conteneurs.
export const woodBox = (g, x, y, w, h, c = '#b8803f') => { const W = w / 3, H = h / 3; put(g, `wood${c}${w}|${h}`, x, y, 3, [0, 0, W, H], (P, B, u) => {
  P(0, 0, W, H, dark(c, 0.62)); const n = Math.max(3, Math.round(H / 3)), p = H / n; for (let i = 0; i < n; i++) { P(0, i * p, W, p - 1 / u, c); P(0, i * p, W, 1 / u, lite(c, 0.24)); if (u > 1) P(((i * 7) % 5 + 2) / 9 * W, (i + 0.5) * p, 1.6, 1 / u, dark(c, 0.8)); }
  const m = Math.ceil(W * u); for (let i = 0; i < m; i++) { P(i / u, i / m * (H - 2), 1 / u, 2, dark(c, 0.84)); P(i / u, i / m * (H - 2), 1 / u, 1 / u, lite(c, 0.14)); }
  for (const [a, b, e, f] of [[0, 0, W, 1.6], [0, H - 1.6, W, 1.6], [0, 0, 1.6, H], [W - 1.6, 0, 1.6, H]]) { P(a, b, e, f, dark(c, 0.92)); P(a, b, e > f ? e : 1 / u, e > f ? 1 / u : f, lite(c, 0.3)); }
  for (const a of [0.5, W - 0.9]) for (const b of [0.5, H - 0.9]) P(a, b, 1 / u, 1 / u, '#3a2818');
}); };

// ---------- Un seul film, ou presque ----------
export const clipboard = (g, x, y, s) => put(g, 'clipboard', x, y, s, [-2.2, -7.2, 7.2, 4.2], (P, B, u) => { // la planchette de l'inspecteur ; (x, y) : la main qui la tient
  B([[-6, -2, 7], [4, -2, 7]], '#8a5c34', { lo: '#6a4226', hi: '#a87848', sh: 0.08, li: 0.06 }); P(-1.2, -5, 7.4, 8.2, '#fbf8ee'); P(5.4, -5, 0.8, 8.2, '#d8d2c0'); P(-1.2, 2.8, 7.4, 0.4, '#d8d2c0');
  for (let i = 0; i < 4; i++) { P(-0.5, -3.6 + i * 1.7, 0.9, 0.9, i < 3 ? '#c8372f' : '#4c9a5a'); P(1, -3.5 + i * 1.7, i % 2 ? 2.6 : 3.8, 0.5, '#8a8a90'); } P(0.6, -6.6, 3.8, 1.8, '#a8b0b8'); P(0.6, -6.6, 3.8, 0.5, '#e4e8ec'); P(1.9, -7.2, 1.2, 0.8, '#6a727c');
});
export const padlock = (g, x, y, s, open = 0) => put(g, `lock${open ? 1 : 0}`, x, y, s, [-5.4, -13, 5.4, 0.2], (P, B, u) => { // le cadenas ; open : l'anse levée ; (x, y) : le milieu du bas
  const h = open ? -12.6 : -11; for (const e of [-3.4, 2.2]) P(e, h + 1.4, 1.2, 5, e < 0 ? '#dce0e4' : '#8c949c'); P(-2.6, h, 5.2, 1.2, '#dce0e4'); P(-3.2, h + 0.6, 1, 1, '#dce0e4'); P(2.2, h + 0.6, 1, 1, '#a8b0b8');
  B([[-8, -4.7, 4.7], [-7.4, -5.2, 5.2], [-0.6, -5.2, 5.2], [0, -4.7, 4.7]], '#e0a828', { lo: '#a8741c', hi: '#ffd868' }); P(-4.8, -8, 9.4, 0.6, '#fff0a8'); for (const [a, b] of [[-4.4, -7], [3.6, -7], [-4.4, -1.4], [3.6, -1.4]]) P(a, b, 0.7, 0.7, '#8a5c14');
  P(-1.1, -5.6, 2.2, 1.8, '#22242a'); P(-0.5, -4, 1, 2.4, '#22242a');
});
export const tea = (g, x, y, s, [glass, drink]) => put(g, `tea${drink}`, x, y, s, [-3.2, -5.4, 3.2, 1.2], (P, B, u) => { // le petit verre de thé sur sa soucoupe
  B([[-5, -2, 2], [-3, -1.6, 1.6], [0, -1.9, 1.9]], glass, { hi: '#ffffff', lo: dark(glass, 0.8), li: 0.22 }); B([[-4, -1.5, 1.5], [-3, -1.3, 1.3], [-0.5, -1.5, 1.5]], drink, { hi: lite(drink, 0.35) }); P(-1.5, -4, 3, 1 / u, lite(drink, 0.4)); P(-3, 0, 6, 0.9, '#f8f6ee'); P(-3, 0.5, 6, 0.4, '#c8c4b8');
});
export const pot = (g, x, y, s, c, tilt = 0) => put(g, `pot${c}`, x, y - 5 * s, s, [-10.6, -8.4, 9.8, 5.4], (P, B, u) => { // la théière ; elle tourne autour de son ventre
  for (let i = 0; i < 6; i++) P(-10 + i * 0.9, -4.6 + i * 0.9, 1.9, 1.7, i < 1 ? lite(c, 0.4) : c); for (const [a, b, w, h] of [[5, -4.2, 4, 1.1], [8, -4.2, 1.2, 6], [5, 1, 4, 1.1]]) P(a, b, w, h, '#3a2c30'); P(5, -4.2, 4, 1 / u, '#6a5860');
  B([[-5, -3, 3], [-3.4, -5, 5], [0, -6, 6], [3, -5, 5], [4.6, -3, 3], [5, -3.4, 3.4]], c); P(-3.4, -3, 1.6, 3.2, '#fff8e0'); P(-1.4, -3.4, 0.8, 0.8, '#fff8e0'); B([[1.4, -5.6, 5.6], [2, -5.4, 5.4]], dark(c, 0.66), FLAT); // la frise
  B([[-6.6, -2.4, 2.4], [-5.8, -3.6, 3.6], [-5, -4, 4]], dark(c, 0.86), { hi: lite(c, 0.3) }); P(-1, -8, 2, 1.6, c); P(-1, -8, 0.7, 0.7, '#fff8e0');
}, -tilt);
export const can = (g, x, y, c) => put(g, `can${c}`, x, y, 3, [-3.2, -2.4, 4, 7.6], (P, B, u) => { // le jerrican, sous la main
  P(-1.8, -1.6, 3.6, 0.8, dark(c, 0.8)); P(-1.8, -1.6, 0.7, 1.8, dark(c, 0.8)); P(1.1, -1.6, 0.7, 1.8, dark(c, 0.8)); P(2, -2, 1.6, 2, '#22242a'); P(2, -2, 0.6, 0.6, '#5a6270'); B([[0, -2.7, 2.7], [0.6, -3, 3], [6.8, -3, 3], [7.3, -2.7, 2.7]], c, { li: 0.12 }); P(-2.6, 0.2, 5, 1 / u, lite(c, 0.5));
  for (let i = 0; i < 9; i++) { P(-1.9 + i * 0.42, 1.8 + i * 0.5, 0.6, 0.6, dark(c, 0.68)); P(1.5 - i * 0.42, 1.8 + i * 0.5, 0.6, 0.6, dark(c, 0.68)); }
});
export const wateringCan = (g, x, y, s, c, rose = dark(c, 0.7)) => put(g, `water${c}`, x, y, s, [-9.4, -3.6, 4, 6], (P, B, u) => { // l'arrosoir, le bec à gauche ; (x, y) : la main sur l'anse
  for (let i = 0; i < 9; i++) P(-7.2 + i * 0.5, -1.6 + i * 0.55, 1.2, 1.1, i % 2 ? c : lite(c, 0.12)); B([[-3.2, -8.6, -7.4], [0, -9, -6.6]], rose); P(-9, -3.2, 0.6, 3, lite(rose, 0.4));
  B([[0, -3, 3], [5.6, -3.2, 3.2]], c); P(-3, 0, 6, 0.6, lite(c, 0.4)); P(-3, 3, 6, 1 / u, dark(c, 0.7)); P(-2, -1.8, 4.6, 0.8, dark(c, 0.8)); P(-2, -1.8, 0.8, 1.8, dark(c, 0.8)); P(1.8, -1.8, 0.8, 1.8, dark(c, 0.8)); P(3, 1, 1, 0.8, dark(c, 0.8)); P(3.4, 1, 0.8, 3.2, dark(c, 0.8)); P(3, 3.6, 1, 0.8, dark(c, 0.8));
});
export const extinguisher = (g, x, y, s) => put(g, 'extinct', x, y, s, [-3.6, -15.8, 7.6, 0.4], (P, B, u) => {
  P(2, -14, 5, 1.4, '#2a2a30'); P(6, -14.4, 1.4, 2.2, '#4a4a54'); P(-2.4, -15.4, 5.6, 1, '#4a4a54'); B([[-14.4, -1.4, 1.4], [-12, -1.6, 1.6]], '#8c949c', { hi: '#e4e8ec' });
  B([[-12.4, -1.8, 1.8], [-11, -3, 3], [-0.6, -3, 3], [0, -2.6, 2.6]], '#d8362c', { lo: '#96201c', hi: '#ff8070' }); B([[-8.4, -3, 3], [-4.6, -3, 3]], '#fff4e0', { lo: '#d8c8ac', hi: '#ffffff' }); P(-1.2, -7.6, 1.2, 2.2, '#ff8a30'); P(-0.9, -7, 0.6, 1.2, '#ffd860'); P(0.6, -7.4, 1.4, 1 / u, '#8a8478'); P(0.6, -6.3, 1.4, 1 / u, '#8a8478'); P(-3, -1.2, 6, 0.6, '#7a1814');
});
// Le grand verre du transat : jus (ou eau, ou suie), rondelle de citron, paille. (x, y) : le coin du haut, à gauche.
export const cocktail = (g, x, y, s, drink, top) => put(g, `drink${drink}`, x, y, s, [-0.8, -5.4, 5.4, 10.2], (P, B, u) => {
  P(3.6, -5, 0.9, 6, '#f45a6c'); for (const v of [-4, -2, 0]) P(3.6, v, 0.9, 0.8, '#ffffff'); B([[0, 0, 5], [10, 0.4, 4.6]], '#dcecf2', { hi: '#ffffff', lo: '#a8c4d0', li: 0.12, sh: 0.12 }); B([[top, 0.7, 4.3], [9.4, 0.9, 4.1]], drink, { hi: lite(drink, 0.34) }); P(0.7, top, 3.6, 0.5, lite(drink, 0.5));
  if (top) { P(1.4, top + 1, 1.3, 1.3, '#f8fcff'); P(2.8, top + 2.6, 1.1, 1.1, '#f8fcff'); } disc(B, 0.9, 0.6, 1.5, '#f2d84a', { lo: '#d8a82c' }); disc(B, 0.9, 0.6, 0.9, '#fff4a8', FLAT); P(0.7, -0.3, 1 / u, 1.8, '#f2d84a');
});
export const tuba = (g, x, y, s) => put(g, 'tuba', x, y, s, [-1.4, -30.6, 11.6, -5.4], (P, B, u) => { // (x, y) : les pieds du musicien
  B([[-30.2, 2.6, 7.4], [-29.4, 0.2, 9.8], [-28, -1, 11], [-26.6, -0.2, 10.2], [-25.2, 1.2, 8.8], [-20, 2.6, 7.4], [-14, 3.4, 6.8]], '#e8b440', { lo: '#a87420', hi: '#ffe696' }); B([[-29.5, 3, 7], [-28.7, 1, 9], [-27.8, 0.6, 9.4], [-27, 1.8, 8.2], [-26.6, 3.4, 6.6]], '#6a4818', { lo: '#4a3010', hi: '#8a6020' }); P(3, -25.8, 4, 0.5, '#fff4b8');
  disc(B, 3, -11, 5.4, '#e8b440', { lo: '#a87420', hi: '#ffe696' }); disc(B, 3, -11, 3.4, '#b07c22', FLAT); disc(B, 3, -11, 2.2, '#e8b440', FLAT); P(-1.2, -19, 5.6, 1.2, '#c8922a'); P(-1.2, -19.6, 1, 2.2, '#ffe696'); for (const e of [0, 1.6, 3.2]) { P(e, -17.2, 1, 3.4, '#d8a030'); P(e, -17.8, 1, 0.7, '#fff4b8'); }
});
