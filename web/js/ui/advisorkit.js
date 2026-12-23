// Le petit atelier des dessins de 80 × 80 (portraits, images des compagnies) : la grille de pixels, le mélange de deux
// couleurs, un bruit qui redonne toujours le même dessin. Les formes à plat : ui/flatkit.js.
export const W = 80, H = 80;

export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, k) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * k)); };
export class Pix {
  constructor(w = W, h = H) { this.w = w; this.h = h; this.c = new Array(w * h).fill('#000000'); this.m = new Uint8Array(w * h); }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x, y, col, mat) { x |= 0; y |= 0; if (!this.in(x, y) || !col) return; this.c[y * this.w + x] = col; if (mat !== undefined) this.m[y * this.w + x] = mat; }
  get(x, y) { return this.in(x, y) ? this.c[y * this.w + x] : null; }
  mat(x, y) { return this.in(x, y) ? this.m[y * this.w + x] : 0; }
  // Pixels → entiers RGBA petit-boutistes (ImageData) ou tableau RGB plat.
  rgba() { const out = new Uint8ClampedArray(this.w * this.h * 4); this.c.forEach((h, i) => { const [r, g, b] = hex(h); out.set([r, g, b, 255], i * 4); }); return out; }
}

// Bruit déterministe
export const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
