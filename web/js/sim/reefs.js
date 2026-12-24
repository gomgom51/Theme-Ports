// Récifs de corail (data/reefs.js, choix du propriétaire 2026-12-23) : une marée noire ou une vague de chaleur en fait
// blanchir un, qui reste gris REEF.years ans ; le replanter (en payant, ou en apportant de jeunes coraux par la mer : contrat
// d'aide, sim/dark.js openReefAid) rapporte de la vertu à la première compagnie qui le fait, et lui rend ses couleurs plus
// vite. Les navires profonds les contournent d'eux-mêmes (sim/context.js, sim/routing.js).
// state.reefs : récif → { t, until, by, cause, helped, call }. until : fin du gris ; by : compagnie fautive (null : le monde) ;
// cause : 'maree', 'chaleur' ou 'etranger' ; helped : qui l'a replanté ; call : jusqu'à quand sa carte d'opportunité se montre.
import { REEFS, REEF } from '../data/reefs.js';
import { book, news, changeVirtue, shipById } from './core.js';
import { inPoly, HOURS_PER_DAY as D } from './util.js';
import { pointAlong } from './routing.js';
import { money } from './format.js';

const LIFE = REEF.years * 365 * D;
export const reefById = (id) => REEFS.find((z) => z.id === id);
export const reefName = (id) => reefById(id).name;
// Le récif sous ce point de la mer, ou null.
export function reefAt(lon, lat) {
  const x = ((lon + 540) % 360) - 180;
  return REEFS.find((z) => inPoly(x, lat, z.poly))?.id ?? null;
}
// Les récifs qu'une route traverse (gardés avec elle : le tracé ne change plus).
const crossed = new WeakMap();
export function reefsOn(route) {
  if (!route?.points) return [];
  if (!crossed.has(route)) {
    const out = new Set();
    for (let nm = 0; nm <= route.nm; nm += 15) { const p = pointAlong(route, nm), id = reefAt(p.lon, p.lat); if (id) out.add(id); }
    crossed.set(route, [...out]);
  }
  return crossed.get(route);
}

// Le récif blanchit (de nouveau : le compte repart, il est à replanter encore une fois).
export function hurtReef(state, id, cause, by = null) {
  state.reefs[id] = { t: state.t, until: state.t + LIFE, by, cause, helped: null, call: state.t + REEF.call * D };
}
// Le contrat d'aide qui apporte de jeunes coraux à ce récif : à prendre, ou déjà en mer.
export const reefAid = (state, id) => state.contracts.find((c) => c.charity?.reef === id && (c.takenBy !== null || c.expires > state.t)) || null;
// Jusqu'à quand le replanter lui fait gagner du temps ; après, il finit de guérir seul.
export const replantEnd = (r) => r.until - REEF.heal * D;
export const canHelp = (state, id) => { const r = state.reefs[id]; return !!r && r.helped == null && state.t < replantEnd(r); };
// Sa carte d'opportunité, et sa place parmi celles du monde (sim/trade.js OPPS) : pendant REEF.call jours, tant qu'aucun navire
// n'y apporte de coraux ; ensuite, son pavillon sur la carte.
export const reefOpen = (state, id) => state.reefs[id].call > state.t && canHelp(state, id) && reefAid(state, id)?.takenBy == null;
// Pourquoi cette compagnie ne peut pas payer le replantage, ou null si elle le peut.
export function payBlock(state, company, id) {
  const r = state.reefs[id];
  if (!r) return 'Ce récif est en bonne santé.';
  if (r.helped != null) return 'Ce récif est déjà replanté.';
  if (!canHelp(state, id)) return 'Il finit de guérir seul : le replanter ne servirait plus à rien.';
  const ship = shipById(state, reefAid(state, id)?.takenBy);
  if (ship) return `Le ${ship.name} apporte déjà de jeunes coraux.`;
  return company.cash < REEF.pay ? `Il vous manque ${money(REEF.pay - company.cash)}.` : null;
}
// Le récif est replanté : il retrouve ses couleurs REEF.heal jours plus tard.
export function healReef(state, company, id) {
  const r = state.reefs[id];
  if (!r || r.helped != null) return false;
  r.helped = company.id;
  r.until = Math.min(r.until, state.t + REEF.heal * D);
  state.contracts = state.contracts.filter((c) => c.charity?.reef !== id || c.takenBy !== null);
  return true;
}
// Payer le replantage.
export function payReef(state, company, id) {
  const msg = payBlock(state, company, id);
  if (msg) return { ok: false, msg };
  book(state, company, -REEF.pay, 'divers');
  changeVirtue(company, REEF.payVirtue, 'récifs replantés');
  healReef(state, company, id);
  news(state, `${company.name} fait replanter un récif : ${reefName(id)}.`, { company: company.id, kind: 'event' });
  return { ok: true };
}

// Une fois par jour : les récifs guéris, et les compagnies de l'ordinateur qui tiennent à leur vertu.
export function reefsDaily(state, rng) {
  for (const [id, r] of Object.entries(state.reefs)) {
    if (r.until <= state.t) {
      delete state.reefs[id];
      news(state, `Un récif a retrouvé ses couleurs : ${reefName(id)}.`, { kind: 'event', topic: 'end' });
      continue;
    }
    if (!canHelp(state, id)) continue;
    const giver = state.companies.find((c) => !c.human && !c.bankrupt && c.ai?.leaning === 'vertueux' && c.cash > REEF.ai.cash * REEF.pay && !payBlock(state, c, id));
    if (giver && rng.chance(REEF.ai.perDay)) payReef(state, giver, id);
  }
}
