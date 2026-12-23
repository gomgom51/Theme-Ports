// La mer à la plume (demande du propriétaire, 2026-12-23 : « another effect with only symbols that would go well with
// minimalistic maps ») : les crêtes des vieilles cartes marines, en petits groupes. La plume les trace de gauche à droite,
// elles se balancent un peu, avancent avec le vent, puis s'effacent. Peu nombreuses, plus serrées autour d'une tempête ;
// jamais sur une côte, la banquise ou un nom. Sur les cartes en pixels, un trait de points, sur leur grille.
import { Rng } from '../sim/util.js';
import { mapInk, nightInk } from './mapink.js';
import { CREST } from './mapstyle.js';

const PEN = {
  spacing: [132, 92], // px entre deux groupes, en largeur et en hauteur (à 1920 × 1080)
  holes: 0.36, // part des places laissées vides
  life: [7.5, 10], // secondes d'un groupe
  crest: [19, 9], // largeur et hauteur d'une crête (px)
  line: 1.6, alpha: 0.74, // le trait
  drift: 14, // px parcourus dans une vie
  coast: 7, // px laissés libres le long des côtes
};
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// Une crête, en parts de sa largeur et de sa hauteur : un dos creux qui monte jusqu'à une pointe penchée en avant, puis le
// devant, creux aussi, qui retombe où commence la suivante.
const curve = (a, b, c, t) => a * (1 - t) * (1 - t) + 2 * b * t * (1 - t) + c * t * t;
const CURVE = Array.from({ length: 23 }, (_, i) => {
  const v = i / 22;
  return v < 0.62 ? [curve(0, 0.62, 0.98, v / 0.62), -curve(0, -0.04, 1, v / 0.62)] : [curve(0.98, 0.58, 1.02, (v - 0.62) / 0.38), -curve(1, 0.42, 0, (v - 0.62) / 0.38)];
});

export function drawPen(g, sea) {
  const { W, H, u, t, still, pix, gx, gy } = sea, [cw, ch] = PEN.crest.map((v) => v * u), [sx, sy] = PEN.spacing.map((v) => v * u), day = pix ? CREST : mapInk().pen;
  // Une rangée de n crêtes, dont la plume a tracé la part [from, to].
  const row = (x, y, n, from, to, ink, bob) => {
    if (to <= from) return;
    g.beginPath();
    let pen = false;
    for (let c = 0; c < n; c++) for (const [i, [a, b]] of CURVE.entries()) {
      const at = (c + i / (CURVE.length - 1)) / n;
      if (at < from || at > to) { pen = false; continue; }
      const X = x + (c * 1.02 + a) * cw, Y = y + b * ch + (still ? 0 : Math.sin(bob + (c + a) * 1.1) * 1.5 * u);
      if (pix) g.rect(Math.floor((X - gx) / pix) * pix + gx, Math.floor((Y - gy) / pix) * pix + gy, pix, pix);
      else if (pen) g.lineTo(X, Y); else g.moveTo(X, Y);
      pen = true;
    }
    if (pix) { g.fillStyle = ink; g.fill(); } else { g.strokeStyle = ink; g.stroke(); }
  };
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = PEN.line * u;
  for (let j = Math.floor(-sea.oy / sy) - 1; j * sy + sea.oy < H + sy; j++) for (let i = Math.floor(-sea.ox / sx) - 1; i * sx + sea.ox < W + sx; i++) {
    const rng = new Rng((i * 73856093) ^ (j * 19349663)), life = t / rng.range(...PEN.life) + rng.next();
    const ph = still ? 0.5 : life - Math.floor(life), own = new Rng(rng.next() * 1e9 + Math.floor(life) * 7919);
    const chance = own.next(), x = sea.ox + (i + (j & 1) * 0.5 + (own.next() - 0.5) * 0.45) * sx, y = sea.oy + (j + 0.5 + (own.next() - 0.5) * 0.4) * sy, storm = sea.storm(x, y).k;
    if (chance < PEN.holes - storm) continue;
    const n = storm > 0.1 || own.next() < 0.33 ? 3 : 2, half = (n * cw) / 2, mid = x + (PEN.drift / 2) * u, left = x - half + ph * PEN.drift * u;
    // Libre tout autour, pour toute sa vie : une crête ne disparaît pas en route.
    const clear = (dx, dy) => sea.depth(mid + dx, y + dy) >= PEN.coast * u;
    if (sea.named(mid, y, half + 8 * u, 2 * ch) || ![-1, 0, 1].every((a) => [-1.6, 0, 1.7].every((b) => clear(a * (half + 9 * u), b * ch)))) continue;
    const ink = !pix && sea.night(mid, y) ? nightInk.pen : day, bob = t * 1.5 + i + j * 2;
    row(left, y, n, smooth(0.7, 0.95, ph), smooth(0.02, 0.24, ph), `rgba(${ink},${PEN.alpha})`, bob);
    row(left + cw * 0.55, y + ch * 1.25, n - 1, smooth(0.76, 1, ph), smooth(0.12, 0.32, ph), `rgba(${ink},${PEN.alpha * 0.62})`, bob + 0.8);
  }
  g.restore();
}
