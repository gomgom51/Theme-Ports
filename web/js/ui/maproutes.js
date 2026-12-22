// La route de vos navires en mer (choix du propriétaire, 2026-12-22 : des flèches qui avancent vers le port, plus petites
// que la première maquette) : à vos couleurs sur un liseré crème léger de jour ; la nuit, plus claires et lumineuses.
import { pointAlong } from '../sim/routing.js';
import { screenHeading } from './mapheading.js';
import { mapSize } from './mapships.js';
import { reducedMotion } from './motion.js';

const ROUTE = {
  size: 0.66, selected: 0.9, // taille des flèches (1 = 10,4 px de large à 1920 × 1080) ; celles du navire choisi
  step: 14, // pas entre deux flèches, en px (× taille du navire choisi)
  flow: 13, // px par seconde
  edge: 'rgba(251,248,241,0.6)', // liseré de jour
};
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const pale = (hex, k = 0.42) => `rgb(${rgb(hex).map((v) => Math.round(v * (1 - k) + 255 * k)).join(',')})`;
const glass = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`;

// route : { points, cum, nm } (ctx.shipRoute) ; from : milles déjà faits ; night : le dessin de la moitié nuit de la carte.
export function drawRoute(map, g, route, from, color, selected, night) {
  const u = mapSize().ui, k = selected ? ROUTE.selected : ROUTE.size, w = 3.1 * k * u;
  if (night) for (const [wide, a] of [[13, 0.13], [7.5, 0.2]]) map.polyline(g, route.points, from, glass(color, a), [], w + wide * u, route); // lueur
  const nm = 60 / map.view.scale, gap = ROUTE.step * (k / ROUTE.size) * u * nm; // milles par px, puis d'une flèche à la suivante
  const shift = reducedMotion() ? 0 : ((performance.now() / 1000) * ROUTE.flow * u * nm) % gap;
  g.save();
  g.setLineDash([]); g.lineJoin = 'miter'; g.lineCap = 'butt';
  g.beginPath();
  for (let d = from + gap * 0.9 + shift; d < route.nm - gap * 0.4; d += gap) {
    const p = pointAlong(route, d), [x, y] = map.toScreen(p.lon, p.lat);
    if (x < -20 || x > map.w + 20 || y < -20 || y > map.h + 20) continue;
    const h = screenHeading(p.heading, p.lat), c = Math.cos(h) * k * u, s = Math.sin(h) * k * u;
    const at = (a, b) => [x + a * c - b * s, y + a * s + b * c];
    g.moveTo(...at(-5.2, 4)); g.lineTo(...at(0, -2.6)); g.lineTo(...at(5.2, 4));
  }
  g.strokeStyle = night ? glass(color, 0.55) : ROUTE.edge; g.lineWidth = w + 2.4 * u; g.stroke();
  g.strokeStyle = night ? pale(color) : color; g.lineWidth = w; g.stroke();
  g.restore();
}
