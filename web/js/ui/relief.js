// Le relief en pixels fins : des formes éclairées d'en haut à gauche, un filet d'encre autour, une trame entre deux teintes. C'est la
// main des grandes médailles de victoire (choix du propriétaire, 2027-01-02) ; elle peint ici les dessins des touches (ui/keyart.js)
// et l'étoile de la réputation (ui/repstar.js). Tout est calculé, rien ne lit la partie.
// Une forme : sd(x, y), la distance à son bord (négative dedans) ; v(x, y), sa clarté de 0 à 1 ; ramp, ses teintes du foncé au clair ;
// edge, l'épaisseur de son filet ; cast, l'ombre qu'elle porte sur ce qui est derrière. Les dernières passent devant.
import { bay, clamp01, smoothstep } from './pixmath.js';

// ---------- Les formes ----------
export const seg = (x, y, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, t = clamp01(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(x - x1 - dx * t, y - y1 - dy * t); };
export const poly = (pts) => (x, y) => {
  let d = 1e9, inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [a, b] = pts[i], [c, e] = pts[j];
    d = Math.min(d, seg(x, y, a, b, c, e));
    if ((b > y) !== (e > y) && x < ((c - a) * (y - b)) / (e - b) + a) inside = !inside;
  }
  return inside ? -d : d;
};
export const box = (x0, y0, w, h) => (x, y) => Math.max(x0 - x, x - x0 - w, y0 - y, y - y0 - h);
export const disc = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r;
export const stroke = (pts, r) => (x, y) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, seg(x, y, ...pts[i - 1], ...pts[i])); return d - r; };

// ---------- La lumière ----------
const LIGHT = [-0.5, -0.66, 0.56].map((v) => v / Math.hypot(0.5, 0.66, 0.56));
export const lit = (n) => clamp01(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]); // n : la pente d'une facette, de longueur 1
// Un corps tourné (cloche, bouteille, conduit), vu de face : a, de −1 à 1, sa place dans la largeur.
export const turned = (a) => 0.74 + 0.3 * Math.exp(-(((a + 0.48) / 0.2) ** 2)) - 0.3 * Math.exp(-(((a - 0.5) / 0.3) ** 2)) + 0.12 * Math.exp(-(((a - 0.88) / 0.09) ** 2)) - 0.26 * smoothstep(0.76, 1, -a);

// ---------- Le peintre ----------
// k pixels par unité du dessin ; ox, oy : le coin de la toile, dans ses unités. La toile se remplit par carrés de quatre pixels : chacun
// ne regarde que les formes qui passent près de lui.
const SIDE = 4, NEAR = 9;
export function relief(g, parts, { k = 1, ox = 0, oy = 0, ink }) {
  const { width: W, height: H } = g.canvas, img = g.createImageData(W, H), d = img.data, u = 1 / k, sub = [-0.33 * u, 0, 0.33 * u];
  const at = (near, i, j) => {
    const x = (i + 0.5) * u + ox, y = (j + 0.5) * u + oy;
    let q = near.length - 1, line = false;
    for (; q >= 0; q--) { const s = near[q].sd(x, y); if (s < 0) break; if (s < (near[q].edge ?? 1)) { line = true; break; } }
    if (q < 0) return null;
    const p = near[q];
    if (line) return p.line || ink;
    let v = 0, n = 0, shade = 0;
    for (const a of sub) for (const b of sub) if (p.sd(x + a, y + b) <= 0) { v += p.v(x + a, y + b); n++; }
    for (let f = q + 1; f < near.length; f++) if (near[f].cast) shade = Math.max(shade, 0.26 * smoothstep(0.6, -0.8, near[f].sd(x - near[f].cast * 1.1, y - near[f].cast * 1.5)));
    v = clamp01((n ? v / n : p.v(x, y)) - shade) * (p.ramp.length - 1);
    const t = Math.floor(v);
    return p.ramp[Math.min(p.ramp.length - 1, t + (v - t > 0.3 + bay(i, j) * 0.4 ? 1 : 0))];
  };
  for (let J = 0; J < H; J += SIDE) for (let I = 0; I < W; I += SIDE) {
    const near = parts.filter((p) => p.sd((I + SIDE / 2) * u + ox, (J + SIDE / 2) * u + oy) < NEAR * u);
    for (let j = J; j < Math.min(H, J + SIDE); j++) for (let i = I; i < Math.min(W, I + SIDE); i++) {
      const col = at(near, i, j);
      if (col) { const o = (j * W + i) * 4; [d[o], d[o + 1], d[o + 2]] = col; d[o + 3] = 255; }
    }
  }
  g.putImageData(img, 0, 0);
}
