// Ce que partagent les plans de l'ordinateur pour les défis de l'été (minds.js, plans.js, seaplans.js) : ses navires libres, le
// chargement, les jours de mer, et le navire (ou les navires) qu'il inscrit.
import { SHIP_TYPES } from '../../data/ships.js';
import { shipsOf } from '../core.js';
import { shipDwt } from '../tech.js';
import { enterCount, enteredShips, enterShip, enterOpen, enterWhy, isEntered } from './enter.js';

export const usable = (state, c) => shipsOf(state, c.id).filter((s) => !s.seized && !s.hijacked && !s.lent && s.status !== 'laidup');
export const loadOf = (ship, o) => (o.c?.qty ?? o.qty ?? 0) / Math.max(1, shipDwt(ship));
export const daysTo = (ctx, state, ship, port) => { const nm = ctx.distanceInfo(ship.port, port, ctx.closedCanals(state, ship))?.nm; return nm ? nm / (24 * SHIP_TYPES[ship.type].speed) : Infinity; };
// Un bon navire pour beaucoup de voyages : vite, partout (petit tirant d'eau), avec des cales qui prennent de tout.
export const roamer = (s) => { const T = SHIP_TYPES[s.type]; return (T.speed * (1 + 0.35 * T.holds.length)) / (6 + T.draft); };
// Son navire, ou ses navires (TRIDENT_GAMES[jeu].ships), inscrits dès juin ; un navire vendu ou perdu est remplacé jusqu'au 1er juillet.
export function enterBest(state, now, c, fit = roamer) {
  const need = enterCount(now.game) - enteredShips(state, now, c.id).length;
  if (need <= 0 || !enterOpen(state, now)) return;
  for (const s of usable(state, c).filter((x) => !isEntered(now, x) && !enterWhy(state, c.id, x)).sort((a, b) => fit(b) - fit(a)).slice(0, need)) enterShip(state, c.id, s.id);
}
