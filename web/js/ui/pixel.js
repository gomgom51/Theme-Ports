// Boîte à outils du pixel art des scènes : trame, mer, ciel, personnages, navires, engins.
// Tout est dessiné dans le code, sur une toile de 200 × 112 affichée en pixels nets.

// Safari avant la 16 n'a pas roundRect sur le canvas : repli simple (un seul rayon), sinon la scène
// des records s'arrêtait sur une erreur.
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, w, h, r = 0) {
    const rad = Math.max(0, Math.min(typeof r === 'number' ? r : (r?.[0] ?? 0), Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + rad, y);
    this.arcTo(x + w, y, x + w, y + h, rad);
    this.arcTo(x + w, y + h, x, y + h, rad);
    this.arcTo(x, y + h, x, y, rad);
    this.arcTo(x, y, x + w, y, rad);
    this.closePath();
  };
}
export const W = 200, H = 112;
export const RES = 3; // la finesse des toiles où passent les scènes : 600 × 336 (la taille des grands films, bigfilm.js)
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const hash = (a, b) => {
  let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return (x ^ (x >>> 16)) >>> 0;
};
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const ease = (p) => 1 - Math.pow(1 - clamp01(p), 3);
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// ---------- Outils de dessin ----------
export const R = (g, x, y, w, hh, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(hh)); };
const cache = new Map();
// Dégradé tramé à l'ancienne (ciel), rendu une fois. Gardé par nom, hauteur et teintes : deux films qui donnent le même nom à
// deux ciels différents ne se prennent plus le leur (il manquait une bande de ciel dans le second).
export function bands(name, colors, height) {
  const key = `${name}|${height}|${colors}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = W; c.height = height;
  const g = c.getContext('2d');
  const img = g.createImageData(W, height);
  const cols = colors.map(rgb);
  for (let y = 0; y < height; y++) {
    const f = (y / Math.max(1, height - 1)) * (cols.length - 1);
    const i = Math.min(cols.length - 2, Math.floor(f)), fr = f - i;
    for (let x = 0; x < W; x++) {
      const col = fr * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? cols[i + 1] : cols[i];
      const o = (y * W + x) * 4;
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  cache.set(key, c);
  return c;
}
// Mer : bandes de couleur et crêtes qui défilent ; mêmes pixels pour un même t (on peut la redessiner par-dessus).
export function sea(g, t, pal, y0, from = y0, to = H, rough = 1) {
  const n = pal.cols.length;
  for (let y = Math.max(from, y0); y < to; y++) {
    const k = Math.min(n - 1, Math.floor(((y - y0) / (H - y0)) ** 0.8 * n));
    R(g, 0, y, W, 1, pal.cols[k]);
    const d = (y - y0) / (H - y0);
    for (let j = 0; j < 2 * rough; j++) {
      const hv = hash(y * 3 + j, 7);
      if (hv % 3) continue;
      const len = 2 + (hv >>> 5) % (3 + Math.round(d * 6));
      const x = ((hv >>> 9) % (W + 30) + t * (6 + d * 18) * (j % 2 ? 1 : -0.6)) % (W + 30) - 15;
      R(g, x, y, len, 1, pal.crest);
    }
  }
}

// ---------- Personnages et objets ----------
export function wake(g, x, y, dir, t, len = 14) {
  for (let i = 0; i < len; i++) if ((hash(i, Math.floor(t * 8)) & 3) !== 0) R(g, x - dir * (i * 2 + 2), y + (i % 2), 2, 1, 'rgba(240,245,250,0.85)');
}
export function gulls(g, t, n, from, dir = -1) {
  for (let i = 0; i < n; i++) {
    const x = Math.round(from[0] + dir * t * (14 + i * 3) + i * 9), y = Math.round(from[1] - t * (5 + i) + i * 5);
    const up = Math.floor(t * 5 + i) % 2;
    R(g, x - 2, y + (up ? -1 : 0), 2, 1, '#f4f4f4'); R(g, x, y, 1, 1, '#f4f4f4'); R(g, x + 1, y + (up ? -1 : 0), 2, 1, '#f4f4f4');
  }
}

export const DAY = { cols: ['#3f7f8c', '#356f7d', '#2c5f6d', '#244f5c'], crest: '#a9d3d6' };

// ---------- Outils des scènes du monde ----------
const puffs = new Map();
// Une bouffée ronde en pixels : le dessus plus clair, le dessous éclairé (glow, facultatif) ; fade 0 → 1 : elle se dissout
// en trame. Les images sont gardées en mémoire.
export function puff(g, x, y, r, base, glow, fade) {
  r = Math.max(1, Math.round(r)); if (r > 14) r = Math.round(r / 2) * 2;
  const f = Math.max(0, Math.min(8, Math.round(fade * 8)));
  if (f >= 8) return;
  const key = `${r}|${base}|${glow}|${f}`;
  let c = puffs.get(key);
  if (!c) {
    const n = 2 * r + 1, B = rgb(base), T = [glow ? rgb(glow) : B.map((v) => v * 0.82), B.map((v) => Math.min(255, v * 1.18 + 6)), B];
    c = document.createElement('canvas'); c.width = c.height = n;
    const p = c.getContext('2d'), img = p.createImageData(n, n);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (i * i + j * j > r * r + r * 0.6) continue;
      const q = (BAYER[((j + 64) & 3) * 4 + ((i + 64) & 3)] + 0.5) / 16, edge = Math.sqrt(i * i + j * j) / r, m = (j * 0.9 - i * 0.35) / r;
      if (q < f / 8 + Math.max(0, edge - 0.75) * f * 0.25) continue;
      const col = m + q * 0.5 > 0.62 ? T[0] : m + q * 0.4 < -0.35 ? T[1] : T[2], o = ((j + r) * n + i + r) * 4;
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
    p.putImageData(img, 0, 0);
    if (puffs.size > 3000) puffs.clear();
    puffs.set(key, c);
  }
  g.drawImage(c, Math.round(x) - r, Math.round(y) - r);
}
export function cloud(g, x, y, w, c = '#f4f6f8') {
  R(g, x, y, w, 4, c); R(g, x + 3, y - 2, w - 8, 2, c); R(g, x + Math.round(w * 0.3), y - 4, Math.round(w * 0.3), 2, c);
}
// Conteneur (8 × 8 à l'échelle des navires grossis deux fois, 10 × 5 sinon).
export function box(g, x, y, c, w = 10, hh = 5) {
  R(g, x, y, w, hh, c);
  for (let i = 1; i < w - 1; i += 2) R(g, x + i, y + 1, 1, hh - 2, 'rgba(0,0,0,0.2)');
  R(g, x, y, w, 1, 'rgba(255,255,255,0.22)');
}
