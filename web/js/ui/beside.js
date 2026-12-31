// Une fenêtre au milieu de l'écran, sans voile, dont la réponse se lit sur la carte (choix du propriétaire, 2026-12-31 : « right in
// the middle », pour les baleines puis pour les ouragans) : la carte bouge pour montrer à côté d'elle ce dont elle parle. Son cadre
// (.dialog-wrap) laisse passer la souris : la carte se tire encore à la main.
import { uiScale } from './scale.js';

const GAP = 24, STEP = 12; // GAP : la place gardée autour de la fenêtre ; STEP : le pas pour sonder la carte libre (px de l'interface)
const CLOSE = 20; // zoom le plus fort quand la carte cadre autour d'une fenêtre (px de l'interface par degré)

// Où est la fenêtre, en px de la carte (b), et free(x, y) : la carte y est-elle libre, sans compter la fenêtre elle-même ? Les tailles
// de mise en page, pas getBoundingClientRect : la fenêtre arrive en grandissant, la page de droite en glissant (ui/motion.js).
function probe(map, sel, fn) {
  const el = document.querySelector(sel), z = uiScale(), page = document.getElementById('panel');
  if (!el) return;
  const was = el.style.pointerEvents, right = page && !page.hidden ? page.offsetLeft * z : map.w;
  el.style.pointerEvents = 'none';
  try { fn({ x0: el.offsetLeft * z, y0: el.offsetTop * z, x1: (el.offsetLeft + el.offsetWidth) * z, y1: (el.offsetTop + el.offsetHeight) * z }, (x, y) => x > 0 && y > 0 && x < right && y < map.h && !map.covered(x, y), z); } finally { el.style.pointerEvents = was; }
}

// Un point (lon, lat) et `nm` milles autour : s'il est sous la fenêtre `sel`, la carte glisse de côté, juste assez pour le montrer,
// du côté le plus proche qui n'est pas pris par un panneau.
export function showBeside(map, sel, { lon, lat }, nm) {
  probe(map, sel, (b, free, z) => {
    const gap = GAP * 1.6 * z + (nm / 60) * map.view.scale / Math.max(0.3, Math.cos((lat * Math.PI) / 180)), [x, y] = map.toScreen(lon, lat);
    if (x <= b.x0 - gap || x >= b.x1 + gap || y <= b.y0 - gap || y >= b.y1 + gap) return;
    const sides = [b.x0 - gap, b.x1 + gap].sort((p, q) => Math.abs(p - x) - Math.abs(q - x)), V = map.view;
    const to = sides.find((v) => free(v, y)) ?? sides[0];
    map.glideTo(V.cx - (to - x) / V.scale, V.cy, V.scale);
  });
}

// Des points [lon, lat] : la carte se cadre dessus à droite, à gauche, au-dessus ou au-dessous de la fenêtre `sel`, là où ils se
// voient tous et le plus grand.
export function frameBeside(map, sel, points) {
  if (!points.length) return;
  probe(map, sel, (b, free, z) => {
    const gap = GAP * z, step = STEP * z, mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2, was = map.view;
    const reach = (x, y, dx, dy) => { while (free(x, y)) { x += dx * step; y += dy * step; } return dx ? x - dx * (step + gap) : y - dy * (step + gap); };
    const lons = points.map((p) => points[0][0] + ((((p[0] - points[0][0]) % 360) + 540) % 360) - 180), lats = points.map((p) => p[1]);
    const L = [Math.min(...lons), Math.max(...lons)], A = [Math.min(...lats), Math.max(...lats)];
    const zones = [[1, 0], [-1, 0], [0, -1], [0, 1]].map(([dx, dy]) => {
      if (dx) { const x = dx > 0 ? b.x1 + gap : b.x0 - gap, far = reach(x, my, dx, 0), mid = (x + far) / 2; return { x0: Math.min(x, far), x1: Math.max(x, far), y0: reach(mid, my, 0, -1), y1: reach(mid, my, 0, 1), ok: (far - x) * dx > 0 }; }
      const y = dy > 0 ? b.y1 + gap : b.y0 - gap, far = reach(mx, y, 0, dy), mid = (y + far) / 2;
      return { x0: reach(mx, mid, -1, 0), x1: reach(mx, mid, 1, 0), y0: Math.min(y, far), y1: Math.max(y, far), ok: (far - y) * dy > 0 };
    }).filter((q) => q.ok && q.x1 > q.x0 && q.y1 > q.y0);
    let best = null;
    for (const q of zones) {
      const scale = Math.max(map.minScale, Math.min(CLOSE * z, (q.x1 - q.x0) / Math.max(1, L[1] - L[0]), (q.y1 - q.y0) / Math.max(1, A[1] - A[0])));
      map.setView((L[0] + L[1]) / 2 + (map.w / 2 - (q.x0 + q.x1) / 2) / scale, -(A[0] + A[1]) / 2 + (map.h / 2 - (q.y0 + q.y1) / 2) / scale, scale); // essayé pour de bon : setView arrête la carte à ses bords
      const hidden = points.filter(([lon, lat]) => { const [x, y] = map.toScreen(lon, lat); return (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) || !free(x, y); }).length;
      if (!best || hidden < best.hidden || (hidden === best.hidden && scale > best.scale * 1.05)) best = { hidden, scale, V: map.view };
    }
    map.view = was;
    if (best) map.glideTo(best.V.cx, best.V.cy, best.V.scale);
  });
}
