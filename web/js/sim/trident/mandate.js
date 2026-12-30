// La parole de Grace : pendant un an après sa nuit du Trident, le Conseil maritime confie ses contrats à la compagnie gagnante
// (choix du propriétaire, 2026-12-30 : « What if it allowed you to unlock Sea council contracts […] only reachable for 1 year, that are
// paying more than the usual contracts, and that are also making you win more trust and virtue when done »). Avant, son prix ne changeait
// que le cap moral, et ne valait rien en début de partie.
//  L'offre : taillée pour chaque navire libre, dans chaque port où il peut charger une marchandise propre (sim/prospect.js
//   councilContract), payée TRIDENT.council.pay fois le fret d'habitude. Personne d'autre ne la voit (sim/economy.js cargoOpen), et ni
//   la confiance ni la liste noire ne la ferment.
//  Un seul contrat à la fois par compagnie : les autres navires le voient fermé, avec la raison (sim/actions.js contractBlock).
//  À l'heure : de la confiance et de la vertu en plus de ce que rapporte toute livraison (sim/game.js deliverContract).
// L'état : company.mandate, { until, done } ou null. Le contrat : c.council. Pas mesuré en partie : les nombres sont des propositions montrées au propriétaire.
import { TRIDENT } from '../../data/trident.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { GOODS, isCleanGood } from '../../data/goods.js';
import { earnTrust, earnVirtue, ownShips, portName, standing } from '../core.js';
import { HOURS_PER_DAY } from '../util.js';

const D = HOURS_PER_DAY, M = TRIDENT.council, YEAR = M.days * D;

export const giveMandate = (state, company) => { company.mandate = { until: state.t + YEAR, done: 0 }; };
export const mandateOn = (state, company) => !!company && !company.bankrupt && (company.mandate?.until ?? 0) > state.t;
// Le contrat du Conseil déjà à bord d'un navire de la compagnie, ou null : tant qu'il court, pas d'autre.
export const councilAboard = (state, cid) => state.contracts.find((c) => c.council && c.takenBy !== null && c.takenCo === cid) || null;
export const councilWait = (state, cid) => { const c = councilAboard(state, cid); return c ? `Le Conseil maritime attend d'abord votre livraison à ${portName(c.to)}.` : null; };
// Ce que gagne la compagnie à la prochaine livraison à l'heure : le même calcul que earnTrust et earnVirtue, pour l'écrire avant de signer.
// useful : la vertu qu'une marchandise utile ajoute déjà, comptée dans le même signe.
export function councilGain(company, useful = 0) {
  const s = standing(company), step = (base, now) => base * (1 - now / 110);
  return { trust: step(M.trust, s.confidence), virtue: step(M.virtue + useful, s.virtue) };
}
export function councilDelivered(company, c, late) {
  if (!c.council || late) return;
  if (company.mandate) company.mandate.done++;
  earnTrust(company, M.trust, 'Conseil maritime');
  earnVirtue(company, M.virtue, 'Conseil maritime');
}
// L'année finie : dit une fois au joueur, avec ce qu'il a livré.
export function mandateDaily(state, notes) {
  for (const c of state.companies) {
    if (!c.mandate || c.mandate.until > state.t) continue;
    const n = c.mandate.done;
    c.mandate = null;
    if (c.human && !c.bankrupt) notes.push({ kind: 'info', company: c.id, text: `L'année du Conseil maritime est finie : il ne vous garde plus de contrats. Livrés à l'heure : ${n}.` });
  }
}
// Un navire qui peut charger une marchandise propre, donc servir le Conseil.
const CLEAN_HOLDS = new Set(Object.entries(GOODS).filter(([g, G]) => !G.future && isCleanGood(g)).flatMap(([, G]) => G.holds));
const serves = (ship) => SHIP_TYPES[ship.type].holds.some((h) => CLEAN_HOLDS.has(h));
// Ce que cette année vaudrait à une compagnie de l'ordinateur : le supplément du Conseil sur le fret que son meilleur navire a gagné en un an.
export function mandateWorth(state, company) {
  const year = (s) => (s.st?.trips || []).reduce((a, t) => a + (t.kind === 'contrat' && t.rev > 0 && (t.d1 ?? t.d0) >= state.t - YEAR ? t.rev : 0), 0);
  return (M.pay - 1) * Math.max(0, ...ownShips(state, company.id).filter(serves).map(year));
}
