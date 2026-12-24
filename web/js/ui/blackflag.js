// Le pavillon noir des films (demande du propriétaire, 2026-12-24 : « a better drawn pirate flag », le crâne restait plat sur l'étoffe).
// Le dessin (crâne, os croisés, reprise, accrocs) est peint une fois à plat, puis posé point par point sur une étoffe qui ondule :
// les plis naissent au mât, grandissent vers le bout, se recouvrent, et le crâne se plie avec eux.
import { clamp01, rgb } from './pixel.js';
import { keep, sheet } from './bigfilm.js';

// Les matières, de l'ombre à la lumière (cinq tons chacune).
const RAMP = [
  null,
  ['#06050b', '#0e0c16', '#1b1727', '#312a45', '#544a78'], // l'étoffe
  ['#030308', '#08070d', '#0f0d17', '#1b1827', '#332c4a'], // les coutures, les creux du crâne
  ['#8a82a0', '#b9b1bc', '#dcd5cd', '#f4efe1', '#fffdf5'], // l'os au clair
  ['#5e567a', '#877e94', '#aca3a6', '#c9c0b2', '#ded6c4'], // l'os dans l'ombre
  ['#7a5620', '#ac7c2a', '#dca63a', '#ffd35a', '#fff0a8'], // la dent en or
  ['#4e4660', '#6c647a', '#8e8696', '#aea6ac', '#ccc4c2'], // la gaine de toile, le long du mât
  ['#0d0b16', '#191624', '#292439', '#403858', '#64588c'], // la pièce rapportée
].map((r) => r && r.map(rgb));
const CLOTH = 1, INK = 2, BONE = 3, SHADE = 4, GOLD = 5, BAND = 6, PATCH = 7;
const inOval = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
const toLine = (x, y, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, k = clamp01(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - x0 - k * dx, y - y0 - k * dy); };

// Le crâne de face, l'arcade froncée ; l'unité vaut un soixantième de la hauteur du pavillon, l'origine est au milieu.
function skull(x, y, grow = 0) {
  const a = Math.abs(x);
  if (inOval(x, y, 0, -8, 14 + grow, 13 + grow) || inOval(x, y, 0, -0.5, 12.6 + grow, 6.4 + grow)) return true;
  if (a < 7.6 + grow - Math.max(0, y - 8) * 0.25 && y > 2 && y < 10.4 + grow) return true;
  return a < 7.4 + grow - Math.max(0, y - 15) * 0.9 && y > 12.6 - grow && y < 18.6 + grow; // la mâchoire, décollée des dents : il rit
}
function face(x, y, tiny, small) { // vu de loin : ni fêlure ni dents, deux yeux bien ronds
  const a = Math.abs(x), brow = -5.4 - (a - 5.4) * 0.62;
  if (y > brow && inOval(x, y, x < 0 ? -5.9 : 5.9, -2.8, 4.8, 4.8)) return INK;
  if (y > 1.6 && y < 6 && a < (y - 1) * 0.56 && !(a < 0.55 && y > 4.4)) return INK;
  if (!tiny && y > 6.8 && y < 15.8 && a < 7.2) { if ([0, 3, 6].some((k) => Math.abs(a - k) < 0.55)) return INK; if (y < 10.4 && x > 0 && x < 3) return GOLD; } // les dents, dont une en or
  if (!small && (toLine(x, y, 6, -20.6, 4, -15.6) < 0.5 || toLine(x, y, 4, -15.6, 7, -12.4) < 0.5 || toLine(x, y, 4, -15.6, 1.6, -13.8) < 0.4)) return INK; // une vieille fêlure
  return inOval(x, y, -3, -10.5, 13.4, 13.2) && y < 1.5 ? BONE : y > 3 && x < 2.4 && x > -7 ? BONE : inOval(x, y, -3.6, 0, 9.4, 4.8) ? BONE : SHADE;
}
function bones(x, y, grow = 0) {
  for (const d of [1, -1]) {
    const X = x * d; if (toLine(X, y, -21, 1.6, 21, 23.4) < 2.3 + grow) return toLine(X, y, -21, 0.9, 21, 22.7) < 1.9 ? BONE : SHADE;
    for (const [cx, cy] of [[-23.4, -1.6], [-24.6, 2.6], [23.4, 26.2], [24.8, 22.2]]) if (Math.hypot(X - cx, y - cy) < 3.2 + grow) return Math.hypot(X - cx + 0.7 * d, y - cy + 0.8) < 2.4 ? BONE : SHADE;
  }
  return 0;
}
// Jusqu'où va l'étoffe à la hauteur v : un bout effrangé, deux longues déchirures, le coin du bas emporté.
const TEARS = [[0.17, 0.05, 0.05], [0.34, 0.17, 0.045], [0.52, 0.06, 0.05], [0.69, 0.23, 0.05], [0.85, 0.08, 0.05], [1.02, 0.2, 0.13]];
const reach = (v) => 1 - TEARS.reduce((m, [at, deep, half]) => Math.max(m, deep * (1 - Math.abs(v - at) / half)), 0.012 * (Math.floor(v * 31) % 3));
const flat = (w, h) => keep(`black-flag${w}|${h}`, () => {
  const M = new Uint8Array(w * h), u = 60 / h, cx = w * 0.47, small = h < 80, tiny = h < 44, stitch = Math.max(0.9, 2.2 * u), hole = [[0.8, 0.2, 1.9], [0.19, 0.72, 1.5]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const s = i / w, v = j / h, x = (i + 0.5 - cx) * u, y = (j + 0.5 - h * 0.5) * u + 2.5; let m = CLOTH;
    if (s > reach(v) || (!tiny && hole.some(([a, b, r]) => Math.hypot((s - a) * w * u, (v - b) * h * u) < r))) continue;
    if (i * u < 3) m = Math.abs(v - 0.06) < 0.02 || Math.abs(v - 0.94) < 0.02 ? INK : BAND;
    else if (skull(x, y)) m = face(x, y, tiny, small);
    else if (skull(x, y, 1.5)) m = INK;
    else if (bones(x, y)) m = bones(x, y);
    else if (!small && s > 0.1 && s < 0.21 && v > 0.1 && v < 0.27) { const e = Math.min(s - 0.1, 0.21 - s) * w * u, f = Math.min(v - 0.1, 0.27 - v) * 60; m = Math.min(e, f) < stitch ? ((i + j) * u % 3 < 1.4 ? SHADE : INK) : PATCH; }
    else if (Math.abs(v - 1 / 3) * 60 < 0.45 || Math.abs(v - 2 / 3) * 60 < 0.45 || v < 0.02 || v > 0.98) m = INK;
    M[j * w + i] = m;
  }
  return M;
});

// Le pavillon, attaché par la gauche en (x, y) ; w × h, sa taille à plat. Peint deux fois plus fin, puis ramené au pixel du film.
// rev : il flotte vers la gauche, attaché par la droite ; edge : la couleur du liseré que la lumière pose sur le bord du haut ;
// moon : [x, y, rayon, couleur] d'un astre qu'on devine derrière l'étoffe.
export function jolly(g, x, y, w, h, t, { wind = 1, rev = false, edge = null, moon = null } = {}) {
  w = Math.round(w); h = Math.round(h); if (w < 6 || h < 5) return;
  const W2 = Math.round(w * 2.3), H2 = h * 2, M = flat(W2, H2), padY = Math.ceil(h * 0.3), ow = Math.ceil(w * 1.2), oh = h + padY * 2, bw = ow * 2, bh = oh * 2;
  const S = keep(`black-flag-out${w}|${h}`, () => ({ c: sheet(ow, oh, () => {}), col: new Uint8Array(bw * bh), dep: new Float32Array(bw * bh), img: new ImageData(ow, oh) }));
  S.col.fill(0); S.dep.fill(-1e9);
  const gust = wind * (h < 22 ? 0.6 : 1) * (0.86 + 0.16 * Math.sin(t * 0.83) + 0.08 * Math.sin(t * 2.1 + 1)), n = Math.ceil(W2 / 0.8), ds = W2 / n, p = t * 5.4;
  const [SP, CP, SQ, CQ, D] = Array.from({ length: 5 }, () => new Float32Array(n)), U = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const s = i / n, A = gust * (0.12 + 0.98 * s ** 0.8), a = s * 10.6 - p, b = s * 21 - p * 1.55 + 2; U[i] = Math.min(W2 - 1, Math.floor(i * ds));
    SP[i] = A * Math.sin(a); CP[i] = A * Math.cos(a); SQ[i] = 0.28 * A * Math.sin(b); CQ[i] = 0.28 * A * Math.cos(b); D[i] = H2 * ((0.03 * s + 0.1 * s * s) * (1.5 - gust) + 0.05 * s * Math.sin(s * 7 - p * 0.8));
  }
  for (let j = 0; j < H2; j++) {
    const v = j / H2, s1 = Math.sin(v * 1.5), c1 = Math.cos(v * 1.5), s2 = Math.sin(v * 2.2), c2 = Math.cos(v * 2.2), up = (0.5 - v) * 0.7; let X = 0, Z = 0;
    for (let i = 0; i < n; i++) {
      const f = SP[i] * c1 + CP[i] * s1 + SQ[i] * c2 - CQ[i] * s2, ff = f * f, c = 1 - ff / 2 + ff * ff / 24 - ff * ff * ff / 720, e = f * (1 - ff / 6 + ff * ff / 120); X += c * ds; Z += e * ds; // la pente du pli, son cosinus et son sinus
      const m = M[j * W2 + U[i]]; if (!m) continue;
      const px = Math.floor(X + Z * 0.42), py = Math.floor(j + D[i] + Z * 0.2) + padY * 2; if (px < 0 || px >= bw || py < 0 || py >= bh - 1) continue;
      const back = c + e * 0.42 < 0, l = back ? 0 : Math.max(0, Math.min(4, Math.floor(2.55 - e * 2.3 - (c < 0.62 ? 0.4 : 0) + up))), k = m * 8 + l;
      for (let q = 0; q < 2; q++) { const o = (py + q) * bw + px; if (Z - q * 0.01 >= S.dep[o]) { S.dep[o] = Z - q * 0.01; S.col[o] = k; } }
    }
  }
  const d = S.img.data, liner = edge && rgb(edge), glow = moon && rgb(moon[3]); d.fill(0);
  for (let b = 0; b < oh; b++) for (let a = 0; a < ow; a++) { // quatre points fins pour un pixel : le ton le plus présent l'emporte
    const o = b * 2 * bw + a * 2, q = [S.col[o], S.col[o + 1], S.col[o + bw], S.col[o + bw + 1]]; let best = 0, many = 0, full = 0;
    for (const k of q) { if (!k) continue; full++; let c = 0; for (const z of q) if (z === k) c++; if (c > many || (c === many && k > best)) { many = c; best = k; } }
    if (full < 2) continue; const m = best >> 3, r = (b * ow + a) * 4; let c = RAMP[m][best & 7];
    if (liner && (b === 0 || !d[r - ow * 4 + 3]) && m !== BONE) c = liner;
    else if (glow && (m === CLOTH || m === PATCH)) { const q = Math.hypot(Math.round(x) + a - moon[0], Math.round(y) - padY + b - moon[1]) / moon[2], e = q < 0.82 ? 0.3 : q < 1 ? 0.2 : 0; if (e) c = c.map((z, i) => z + (glow[i] - z) * e); }
    d[r] = c[0]; d[r + 1] = c[1]; d[r + 2] = c[2]; d[r + 3] = 255;
  }
  S.c.getContext('2d').putImageData(S.img, 0, 0);
  if (!rev) { g.drawImage(S.c, Math.round(x), Math.round(y) - padY); return; }
  g.save(); g.translate(Math.round(x), Math.round(y) - padY); g.scale(-1, 1); g.drawImage(S.c, 0, 0); g.restore();
}
