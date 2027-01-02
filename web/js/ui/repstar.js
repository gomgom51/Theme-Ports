// L'étoile de la réputation, dans la barre du haut : celle de la médaille de victoire, en or, à un point par pixel de l'écran (choix du
// propriétaire, 2027-01-02 : « less goofy but still golden », « look at the redrawing of the logos for victory »). La note s'écrit
// dessus (ui/respect.js). Rien ici ne lit la partie.
import { disc, lit, poly, relief } from './relief.js';
import { rgb } from './pixmath.js';

export const STAR = 54; // le côté de son carré, en px de l'interface
const R = 24.8, GOLD = ['#3a1f05', '#6b3f0a', '#9c6512', '#cb9022', '#edbb47', '#ffdf8a', '#fffbe2'].map(rgb), INK = [28, 20, 12];
const tips = (hollow) => Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? R * hollow : R; return [r * Math.cos(a), r * Math.sin(a)]; });
// Dix pans, qui montent de ses bords jusqu'au milieu (tall : sa hauteur).
function faceted(hollow, tall = 8) {
  const p = tips(hollow), sd = poly(p), n = p.map((a, i) => {
    const b = p[(i + 1) % 10], c = [-a[1] * tall + b[1] * tall, -b[0] * tall + a[0] * tall, a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...c);
    return c.map((v) => v / l);
  });
  return { sd, ramp: GOLD, v: (x, y) => {
    const f = n[Math.floor((((Math.atan2(y, x) + Math.PI / 2) / (Math.PI * 2) + 1) % 1) * 10) % 10];
    return 0.17 + 0.72 * lit(f) + 0.12 * (0.6 - Math.hypot(x, y) / R) + (-sd(x, y) < 1 ? (f[0] + f[1] < 0 ? 0.2 : -0.04) : 0);
  } };
}
const around = (x, y) => Math.cos(Math.atan2(y, x) + 2.22); // 1 du côté de la lumière, −1 à l'opposé
// Le médaillon poli au milieu, où s'écrit la note : un bourrelet, un filet creux, une face calme.
const boss = (r) => ({ sd: disc(0, 0, r), cast: 1.1, edge: 0.75, ramp: GOLD, v: (x, y) => {
  const k = Math.hypot(x, y), t = (k - r + 0.9) / 0.9;
  return k > r - 1.8 ? 0.54 + 0.42 * around(x, y) * Math.sign(t) * Math.min(1, Math.abs(t) * 1.6) : k > r - 2.5 ? 0.36 - 0.16 * around(x, y) : 0.74 + 0.07 * (-x - y * 1.3) / r + 0.05 * Math.cos((x * 0.8 + y) * 0.35 + 0.6);
} });
/** Peint l'étoile sur une toile de n pixels de côté. */
export function paintStar(c, n) {
  c.width = c.height = n;
  relief(c.getContext('2d'), [faceted(0.47), boss(13)], { k: n / STAR, ox: -STAR / 2, oy: -STAR / 2, ink: INK });
}
