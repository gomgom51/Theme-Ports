// Les épaves sur la carte (sim/deadship.js) : une croix là où un navire a coulé, plus pâle quand quelqu'un a pris son numéro. Au survol,
// son nom ; un clic ouvre sa fenêtre (ui/deadship.js wreckWindow).
import { tr } from '../i18n.js';
import { small, paper } from './maptrident.js';
import { mapSize } from './mapships.js';

const R = 4; // px : la moitié de la croix
const cross = (g, r) => { g.beginPath(); g.moveTo(-r, -r); g.lineTo(r, r); g.moveTo(r, -r); g.lineTo(-r, r); g.stroke(); };
/** Une copie du monde (map.eachCopy) ; inkAt : les encres de ce point (l'eau noire a celles de la nuit). */
export function drawWrecks(map, g, inkAt) {
  for (const w of map.state.wrecks || []) {
    const [x, y] = map.toScreen(w.lon, w.lat);
    g.save();
    g.translate(x, y); g.strokeStyle = inkAt(w.lon, w.lat).wreck; g.lineWidth = 1.5; g.globalAlpha *= w.by == null ? 1 : 0.4;
    cross(g, R);
    g.restore();
  }
}
/** L'épave sous ce point de l'écran, ou null ; la copie du monde la plus proche du point. */
export function wreckAt(map, x, y) {
  if (map.bare || !map.state?.wrecks?.length) return null;
  const [lon0] = map.toWorld(x, y), { cy, scale } = map.view, near = (w) => {
    const dl = w.lon - lon0;
    return Math.hypot((dl - 360 * Math.round(dl / 360)) * scale, map.h / 2 + (-w.lat - cy) * scale - y);
  };
  const w = map.state.wrecks.reduce((a, b) => (a && near(a) <= near(b) ? a : b), null);
  return near(w) <= 11 * mapSize().ui ? w : null;
}
/** Sa bulle (ui/portmarks.js showPortTip). */
export const wreckTip = (w) => ({
  text: tr(w.by == null ? `L'épave du ${w.name}` : `L'épave du ${w.name}, numéro déjà pris`), color: '#5a4636', ink: '#463426',
  draw: (g, W) => { paper(g, W); small((c) => { c.strokeStyle = '#463426'; c.lineWidth = 3; cross(c, 6); }, 0.95)(g, W); },
});
