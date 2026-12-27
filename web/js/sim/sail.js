// La voile (SHIP_TYPES.sail : le voilier que garde le vainqueur de la grande course, sim/trident/prizes.js) : ni soutes ni fuel,
// c'est le vent qui décide de la vitesse, pas la réglette. Les vents dominants du globe, les mêmes toute l'année : sous les
// tropiques, les alizés portent vers l'ouest ; plus haut, les vents d'ouest portent vers l'est. TRIDENT.race.good nœuds vent
// arrière, TRIDENT.race.bad vent debout, comme dans la course, plus le courant. La moyenne du trajet vaut pour tout le voyage :
// la date d'arrivée se lit avant de partir (règle n° 1).
import { TRIDENT } from '../data/trident.js';
import { pointAlong } from './routing.js';
import { currentAt } from './trident/drift.js';

const WINDS = [[0, -0.3], [15, -1], [32, 0], [48, 1], [66, 0]]; // latitude, vent : −1 vers l'ouest, 1 vers l'est, à pleine force
export function windAt(lat) {
  const a = Math.abs(lat), i = WINDS.findIndex(([l]) => l >= a);
  if (i <= 0) return i ? 0 : WINDS[0][1];
  const [l0, w0] = WINDS[i - 1], [l1, w1] = WINDS[i];
  return w0 + ((w1 - w0) * (a - l0)) / (l1 - l0);
}
// La vitesse, en nœuds, d'un voilier sur cette route.
const STEP = 100, known = new WeakMap();
export function windKnots(route) {
  if (known.has(route)) return known.get(route);
  const { good, bad, least } = TRIDENT.race;
  let days = 0, nm = 0;
  for (let at = Math.min(STEP, route.nm) / 2; at < route.nm; at += STEP) {
    const p = pointAlong(route, at), east = Math.sin(p.heading), c = currentAt(p.lon, p.lat);
    const kn = (good + bad) / 2 + ((good - bad) / 2) * windAt(p.lat) * east + (c ? c.kn * (c.ux * east + c.uy * Math.cos(p.heading)) : 0);
    days += 1 / Math.max(least, kn); nm++;
  }
  const kn = Math.round((nm / days) * 10) / 10;
  known.set(route, kn);
  return kn;
}
