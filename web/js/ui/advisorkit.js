// Petit atelier de portraits en pixel art (famille du bureau : cinq tons par matière, lumière en haut à gauche,
// contours sombres plus clairs côté lumière, dégradés tramés Bayer 4 × 4).
// Coordonnées continues : le pixel (x, y) couvre [x, x + 1] ; l'axe du visage est x = CX = 40 (entre les pixels 39 et 40),
// donc un visage est symétrique au pixel près.
import { BAYER } from './pixel.js';
export const W = 80, H = 80, CX = 40;
export const bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, k) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * k)); };
// Cinq tons : ombre profonde, ombre, ton propre, lumière, reflet (comme ramp() de pixelship.js).
export function ramp(base, opt = {}) {
  const sh = opt.shadow || '#1a1030', li = opt.light || '#fff4d8';
  return [mix(base, sh, 0.62), mix(base, sh, 0.32), base, mix(base, li, 0.26), mix(base, li, 0.5)];
}

export class Pix {
  constructor(w = W, h = H) { this.w = w; this.h = h; this.c = new Array(w * h).fill('#000000'); this.m = new Uint8Array(w * h); }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x, y, col, mat) { x |= 0; y |= 0; if (!this.in(x, y) || !col) return; this.c[y * this.w + x] = col; if (mat !== undefined) this.m[y * this.w + x] = mat; }
  get(x, y) { return this.in(x, y) ? this.c[y * this.w + x] : null; }
  mat(x, y) { return this.in(x, y) ? this.m[y * this.w + x] : 0; }
  // Pixels → entiers RGBA petit-boutistes (ImageData) ou tableau RGB plat.
  rgba() { const out = new Uint8ClampedArray(this.w * this.h * 4); this.c.forEach((h, i) => { const [r, g, b] = hex(h); out.set([r, g, b, 255], i * 4); }); return out; }
}

// Masque = ensemble de pixels { x, y } produit par une fonction de test sur les centres de pixels.
export function maskOf(test, box = [0, 0, W, H]) {
  const out = [];
  for (let y = Math.max(0, box[1] | 0); y < Math.min(H, Math.ceil(box[3])); y++)
    for (let x = Math.max(0, box[0] | 0); x < Math.min(W, Math.ceil(box[2])); x++) if (test(x + 0.5, y + 0.5, x, y)) out.push([x, y]);
  return out;
}
export const inPoly = (pts) => (px, py) => {
  let ins = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
};
// Polygone symétrique : on donne la moitié gauche (de haut en bas), la droite est son miroir autour de CX.
export const sym = (half) => [...half, ...half.slice().reverse().map(([x, y]) => [2 * CX - x, y])];

// Remplit un masque ; tone(x, y) rend un indice continu 0..4 dans la rampe (tramé aux frontières).
export function fill(p, mask, rampArr, tone, mat, sharp = 2.2) {
  for (const [x, y] of mask) {
    let v = typeof tone === 'function' ? tone(x + 0.5, y + 0.5, x, y) : tone;
    v = Math.max(0, Math.min(4, v));
    let b = Math.floor(v), f = v - b;
    f = Math.max(0, Math.min(1, (f - 0.5) * sharp + 0.5));
    if (f > bay(x, y)) b++;
    p.set(x, y, rampArr[Math.min(4, b)], mat);
  }
}
// Contour d'un masque : ton profond, un peu plus clair côté lumière (haut, gauche).
export function outline(p, mask, rampArr, opt = {}) {
  const S = new Set(mask.map(([x, y]) => y * 1000 + x));
  const has = (x, y) => S.has(y * 1000 + x);
  const dark = opt.dark || mix(rampArr[0], '#0d0a14', 0.35), soft = opt.soft || rampArr[1];
  const skip = opt.skip || (() => false);
  for (const [x, y] of mask) {
    const l = !has(x - 1, y), r = !has(x + 1, y), u = !has(x, y - 1), d = !has(x, y + 1);
    if (!(l || r || u || d)) continue;
    if (skip(x, y, { l, r, u, d })) continue;
    const lit = (l || u) && !r && !d;
    p.set(x, y, lit && !opt.allDark ? soft : dark);
  }
}
// Lumière d'une forme bombée (normale sphérique) : renvoie -1..1, 1 = face à la lumière (haut gauche).
const L = (() => { const v = [-0.58, -0.62, 0.53]; const n = Math.hypot(...v); return v.map((a) => a / n); })();
export function lit(nx, ny) {
  const r = nx * nx + ny * ny; const nz = r < 1 ? Math.sqrt(1 - r) : 0;
  const k = r < 1 ? 1 : 1 / Math.sqrt(r);
  return nx * k * L[0] + ny * k * L[1] + nz * L[2];
}
// Petite image en caractères : '.' transparent, chaque lettre → couleur de pal. flip = miroir horizontal.
export function stamp(p, x0, y0, rows, pal, flip = false) {
  rows.forEach((row, j) => {
    const s = flip ? [...row].reverse().join('') : row;
    [...s].forEach((ch, i) => { if (ch !== '.' && ch !== ' ' && pal[ch]) p.set(x0 + i, y0 + j, pal[ch]); });
  });
}
// Stamp centré sur l'axe du visage (les rangées doivent avoir une largeur paire pour rester symétriques).
export const stampC = (p, y0, rows, pal) => stamp(p, CX - rows[0].length / 2, y0, rows, pal);
// Paire de stamps miroirs (yeux, sourcils) : left = moitié gauche dessinée telle quelle, l'autre en miroir.
export function stampPair(p, xLeft, y0, rows, pal, rowsRight) {
  const w = rows[0].length;
  stamp(p, xLeft, y0, rows, pal);
  stamp(p, 2 * CX - xLeft - w, y0, rowsRight || rows, pal, !rowsRight);
}
export const line = (p, x0, y0, x1, y1, col) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) p.set(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), col);
};
// Bruit déterministe
export const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------- Fond générique : dégradé tramé ----------
export function gradient(p, stops, f) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = Math.max(0, Math.min(stops.length - 1.001, f(x + 0.5, y + 0.5)));
    let b = Math.floor(v); const fr = v - b;
    if (fr > bay(x, y)) b++;
    p.set(x, y, stops[Math.min(stops.length - 1, b)], 0);
  }
}

// ---------- Buste : épaules symétriques, ombrées de gauche à droite ----------
export function torso(p, half, rmp, mat, opt = {}) {
  const pts = sym(half);
  const m = maskOf(inPoly(pts));
  fill(p, m, rmp, (px, py) => {
    const nx = (px - CX) / 34;
    let v = 2.15 - nx * 1.5 - (py > 74 ? 0.15 : 0);
    if (opt.top && py < opt.top + 4) v += (CX - px) / 40; // dessus des épaules plus clair à gauche
    return v;
  }, mat);
  outline(p, m, rmp, { allDark: true });
  return m;
}
