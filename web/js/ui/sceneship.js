// Ce qu'une scène ou un grand film (ui/bigfilm.js, vessel) doit savoir du vrai navire : son modèle, son nom, son usure, sa
// cargaison et les couleurs de sa compagnie.
import { artKey } from './futureships.js';
import { wearOf } from './shipart.js';
import { hasCargo } from '../sim/core.js';

// Un navire de la partie.
export function sceneShipOf(state, ship) {
  if (!ship) return null;
  const c = state.companies[ship.owner] || {};
  const age = Math.max(0, (state.t - (ship.builtT ?? state.t)) / (24 * 365));
  const condition = ship.condition ?? 100;
  return { type: ship.type, art: artKey(ship.type, ship.gen, ship.opts, ship.look, ship.paint), name: ship.name, wear: wearOf(ship.type, condition, age), dmg: (100 - condition) / 100, laden: hasCargo(ship), color: c.color, logo: c.logo, seed: `${ship.id}${ship.name}` };
}

// Une annonce du courtier (sans armateur) : son modèle, sa génération, son usure (état et âge), son nom actuel ;
// la coque aux couleurs neutres du vendeur.
export function sceneListing(l) {
  if (!l) return null;
  return { type: l.type, art: artKey(l.type, l.gen, l.opts, l.look), name: l.name || '', wear: wearOf(l.type, l.condition, l.age), dmg: (100 - l.condition) / 100, laden: false, color: LISTING_COLOR, logo: null, seed: `l${l.id}` };
}
export const LISTING_COLOR = '#8a8f96';
