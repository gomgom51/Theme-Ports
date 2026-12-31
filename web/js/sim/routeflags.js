// Les risques d'un trajet, vus par un ordre permanent (sim/orders.js, règle 1) : une liste de marqueurs. Ceux présents quand le joueur lance
// une ligne régulière sont acceptés ; un nouveau la fait appeler.
import { SHIP_TYPES } from '../data/ships.js';
import * as eco from './economy.js';
import { planVoyage } from './actions.js';
import { inspectionThreshold, isStrict, hullRisk, certRisk } from './incidents.js';
import { piracyAlong, piracyNow } from './piracy.js';
import { grudgeAt, vendettaOf } from './dark.js';
import { papersRisk } from './shady.js';

export function routeFlags(state, ctx, ship, from, to) {
  const company = state.companies[ship.owner];
  const out = [];
  const closed = ctx.closedCanals(state, ship);
  const route = ctx.route(from, to, closed);
  const P = piracyNow(state);
  for (const z of piracyAlong(route, P)) out.push(`pirates:${z.zone.id}${P.k[z.zone.id] > 1 ? ':boost' : ''}`); // une vague est un risque nouveau : l'ordre fait appeler
  if (eco.isEmbargoedPort(to) || eco.isEmbargoedPort(from)) out.push('embargo');
  if (grudgeAt(state, company, to)) out.push('gang');
  if (vendettaOf(state, company, to)) out.push('vendetta');
  if (hullRisk(ship, to)) out.push('single-hull');
  if (certRisk(ship, to)) out.push('fake-cert');
  if (papersRisk(state, ship, to)) out.push('papers');
  return out;
}
const FLAG_TEXT = {
  pirates: 'une zone de pirates sur la route', embargo: 'un pays sous embargo',
  gang: 'un gang qui vous en veut à destination', vendetta: 'la vendetta de la Mafia à destination', 'single-hull': 'un contrôle des pétroliers à simple coque',
  'fake-cert': 'un contrôle des certificats d\'inspection', papers: 'un contrôle des papiers réécrits',
  ice: 'les glaces à l\'arrivée', worn: 'un navire usé dans un port exigeant',
};
export const flagText = (f) => FLAG_TEXT[f.split(':')[0]] || f;

// Un risque nouveau, absent quand l'ordre a été donné ? (règle 1)
export function newRisk(state, ctx, ship, to, accepted) {
  const flags = routeFlags(state, ctx, ship, ship.port, to);
  const age = eco.ageYears(state, ship);
  if (ship.condition < inspectionThreshold(age) && isStrict(to)) flags.push('worn');
  const p = planVoyage(state, ctx, ship, to, SHIP_TYPES[ship.type].speed);
  if (p.iceRisk > 0) flags.push('ice');
  return flags.find((f) => !accepted.includes(f)) || null;
}
