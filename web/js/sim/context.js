// Contexte d'exécution partagé (non sauvegardé) : calcul de routes et caches.
import { Router, pointAlong, makeRoute } from './routing.js';
import { DISTANCES, DISTANCES_CLOSED } from '../data/distances.js';
import { SHIP_TYPES } from '../data/ships.js';
import { REEF } from '../data/reefs.js';
import { nsrUsable } from './ice.js';
import { shipDraft } from './tech.js';

// Limites réelles de tirant d'eau des canaux (m).
export const CANAL_DRAFT = { suez: 20.1, panama: 15.2, nsr: 14 }; // tirant d'eau le plus grand accepté (m)
export const CANAL_NAMES = { suez: 'canal de Suez', panama: 'canal de Panama', nsr: 'passage du Nord-Est' };
const CANAL_POINT = { suez: [32.4, 30.5], panama: [-79.7, 9.1], nsr: [104, 77.7] };

// Canaux fermés pour un navire donné (événement en cours ou tirant d'eau trop fort), et
// passage du Nord-Est s'il n'est pas sûr (glaces) pour ce navire (classe glace ou non).
// who : le navire, avec son vrai tirant d'eau (option « Faible tirant d'eau », comme eco.fitsPort) ; ou un tirant
// d'eau seul, pour un modèle ou un navire de référence.
export function closedCanals(state, who) {
  const ship = typeof who === 'object' ? who : null, draft = ship ? shipDraft(ship) : who;
  const closed = [];
  for (const c of Object.keys(CANAL_DRAFT)) {
    if (c === 'nsr') { if (draft > CANAL_DRAFT.nsr || !nsrUsable(state, ship)) closed.push(c); continue; }
    const ev = state.canals?.[c];
    if (ev?.closed) { closed.push(c); continue; }
    const limit = ev?.draftLimit ?? CANAL_DRAFT[c];
    if (draft > limit) closed.push(c);
  }
  if (draft > REEF.draft) closed.push('recifs'); // il contourne les récifs de lui-même (sim/routing.js)
  return closed;
}
// La distance d'un port à l'autre, canaux fermés compris : lue dans les tables, sans calculer de route.
export function distanceInfo(from, to, closed = []) {
  // Tables des passages fermés : seulement les trajets qui changent (tools/build_distances.mjs). Un navire profond contourne
  // aussi les récifs : sa table, sinon le détour des récifs seuls si aucun canal fermé ne touche ce trajet.
  const canals = closed.filter((c) => c !== 'recifs').sort().join(','), deep = closed.includes('recifs');
  const at = (key) => { const t = DISTANCES_CLOSED[key]?.[from]; return t && to in t ? t[to] : undefined; };
  const shut = canals ? at(canals) : undefined;
  let d = deep ? at([...closed].sort().join(',')) : shut;
  if (d === undefined) d = shut === undefined && deep ? at('recifs') : shut;
  if (d === undefined) d = DISTANCES[from]?.[to];
  if (d == null) return null;
  return typeof d === 'number' ? { nm: d, canals: [] } : { nm: d[0], canals: d[1] };
}

export function makeContext() {
  const router = new Router();
  const shipRoutes = new Map();
  const ctx = {
    router,
    closedCanals, distanceInfo,
    route(from, to, closed = []) {
      const r = router.route(from, to, closed);
      return r && !r.canalAt ? withCanals(r) : r;
    },
    // Une route tracée point par point (sim/waypoints.js).
    drawn: (way) => withCanals(makeRoute(way.points, way.canals)),
    // v.path : la route redessinée en mer, détour autour d'un ouragan compris (sim/hurricanes.js), ou par un point choisi.
    shipRoute(ship) {
      const v = ship.voyage;
      if (!v) return null;
      const key = `${v.from}>${v.to}|${v.closed.join(',')}|${v.path ? v.path.length + ':' + v.path[1]?.[0] : ''}`;
      let cached = shipRoutes.get(ship.id);
      if (!cached || cached.key !== key) {
        cached = { key, route: v.path ? withCanals(makeRoute(v.path, v.pathCanals || [])) : ctx.route(v.from, v.to, v.closed) };
        shipRoutes.set(ship.id, cached);
      }
      return cached.route;
    },
    shipPosition(ship) {
      const r = ctx.shipRoute(ship);
      return r ? pointAlong(r, ship.voyage.progress) : null;
    },
    forget(shipId) { shipRoutes.delete(shipId); },
    typeOf(ship) { return SHIP_TYPES[ship.type]; },
  };
  return ctx;
}

// Où la route passe chaque canal (le navire s'arrête devant un canal fermé).
function withCanals(r) {
  r.canalAt = {};
  for (const c of r.canals) r.canalAt[c] = nmNear(r, CANAL_POINT[c]);
  return r;
}
// Distance parcourue le long de la route jusqu'au point le plus proche du canal.
function nmNear(route, [lon, lat]) {
  let best = 0, bestD = Infinity;
  route.points.forEach((p, i) => {
    const dx = ((p[0] - lon + 540) % 360) - 180, dy = p[1] - lat;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = route.cum[i]; }
  });
  return Math.max(0, best - 30);
}
