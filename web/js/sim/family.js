// Les coups de la famille (choix du propriétaire 2026-12-19 : « We need to give shadow some tools to overwhelm the other 3
// players if it leads… maybe there's a need to disrupt the other player's abilities to perform their rightfull actions that
// keep the balance of the order gauge » ; « these options can be expensive, shadow doesnt care about burning cash » ;
// débloqués avec l'exigence de la victoire de l'ombre : sur la liste noire et de la famille (✮4) dans les quatre pays).
// Trois coups payés, chacun contre une des forces qui font remonter l'ordre des mers (mesurées dans les parties de test :
// les dénonciations d'abord, puis le conseil maritime et les saisies de la douane). Chacun dure FAMILY.lasts jours, s'achète
// une fois tous les FAMILY.every jours, est annoncé à tous le jour même (règle n° 1) et cesse dès que la compagnie n'est
// plus de la famille dans les quatre pays (la réponse des autres : faire saisir une de ses cargaisons noires, elle y perd
// une étoile). Les effets se lisent là où chaque règle se calcule, par familyOn (sim/order.js) : sim/clients.js (la
// dénonciation), sim/council.js (les mesures rejetées), sim/plots.js (prévenir la douane).
import { HOURS_PER_DAY, formatDate } from './util.js';
import { news, book } from './core.js';
import { money } from './format.js';
import { shadowReady } from './victory.js';
import { councilMeasure, councilNextAt, seatOf } from './council.js';
import { orderOf, ORDER } from './order.js';

const D = HOURS_PER_DAY;
export const FAMILY = {
  lasts: 182, // jours d'effet d'un coup
  every: 365, // jours entre deux achats du même coup
};
// price : son prix ; text : ce qu'il fait, dit à son acheteur ; told : la nouvelle annoncée à tous (date : sa fin).
export const FAMILY_MOVES = {
  silence: {
    price: 30e6, name: 'Loi du silence', icon: '🗯',
    text: "Dénoncer un chargeur malhonnête ne fait plus remonter la boussole morale.",
    told: (c, d) => `${c.name} impose la loi du silence aux chargeurs jusqu'au ${d} : les dénoncer ne fera plus remonter la boussole morale.`,
  },
  conseil: {
    price: 40e6, name: 'Conseil acheté', icon: '🎩',
    text: 'Le conseil maritime rejette toute mesure, et la mesure annoncée qui n\'a pas encore commencé tombe.',
    told: (c, d) => `${c.name} achète des délégués du conseil maritime jusqu'au ${d} : toute mesure y sera rejetée.`,
  },
  douane: {
    price: 20e6, name: 'Douane à la solde', icon: '💰',
    text: 'Prévenir la douane d\'une cargaison de vos navires ne sert plus à rien, et les tuyaux déjà donnés tombent.',
    told: (c, d) => `La douane est à la solde de ${c.name} jusqu'au ${d} : la prévenir d'une cargaison de ses navires ne sert plus à rien.`,
  },
};
export const FAMILY_IDS = Object.keys(FAMILY_MOVES);

const fam = (c) => (c.family ??= { until: {}, next: {} });
// Pourquoi ce coup ne s'achète pas aujourd'hui (null : il s'achète).
export function familyCheck(state, c, id) {
  const M = FAMILY_MOVES[id];
  if (!M) return 'Coup inconnu.';
  if (c.bankrupt) return 'Votre compagnie a fait faillite.';
  if (!shadowReady(c)) return 'Il faut être sur la liste noire et de la famille (✮4) dans les quatre pays.';
  const F = c.family;
  if ((F?.until?.[id] ?? 0) > state.t) return `En cours jusqu'au ${formatDate(F.until[id])}.`;
  if ((F?.next?.[id] ?? 0) > state.t) return `De nouveau le ${formatDate(F.next[id])}.`;
  if (c.cash < M.price) return `Il faut ${money(M.price)} en caisse.`;
  return null;
}
export function buyFamily(state, cid, id) {
  const c = state.companies[cid], why = familyCheck(state, c, id);
  if (why) return { ok: false, msg: why };
  const M = FAMILY_MOVES[id], F = fam(c);
  book(state, c, -M.price, 'divers');
  F.until[id] = state.t + FAMILY.lasts * D;
  F.next[id] = state.t + FAMILY.every * D;
  if (id === 'douane') for (const s of state.ships) if (s.owner === cid && s.tip?.dark) s.tip = null; // les tuyaux déjà donnés tombent
  const text = M.told(c, formatDate(F.until[id]));
  news(state, text, { company: cid, kind: 'event' });
  // Chaque autre joueur est prévenu (règle n° 1) ; le conseil maritime s'en charge lui-même pour une mesure qui tombe.
  for (const o of state.companies) if (o.human && !o.bankrupt && o.id !== cid) (state.queuedNotes ??= []).push({ kind: 'threat', company: o.id, text });
  return { ok: true };
}
// Chaque jour : un coup fini, ou qui cesse parce que la compagnie n'est plus de la famille dans les quatre pays.
export function familyDaily(state) {
  for (const c of state.companies) {
    const F = c.family;
    if (!F) continue;
    for (const id of FAMILY_IDS) {
      const u = F.until?.[id] ?? 0;
      if (!u) continue;
      const lost = !c.bankrupt && u > state.t && !shadowReady(c);
      if (!lost && !c.bankrupt && u > state.t) continue;
      F.until[id] = 0;
      if (c.bankrupt) continue;
      news(state, lost
        ? `« ${FAMILY_MOVES[id].name} » de ${c.name} cesse : la compagnie n'est plus de la famille dans les quatre pays.`
        : `Fin de « ${FAMILY_MOVES[id].name} » de ${c.name}.`, { company: c.id, kind: 'event' });
    }
  }
}
// Le conseil acheté sert-il dans les FAMILY.lasts jours ? Une mesure annoncée à faire tomber, le tour de l'année qui
// tombe dedans avec quelqu'un pour siéger, ou une séance d'urgence possible (l'ordre près de 40). Pour l'ordinateur et la
// page de l'ombre.
export function councilAhead(state) {
  const m = councilMeasure(state);
  if (m) return !m.begun;
  const yearly = councilNextAt(state) <= state.t + FAMILY.lasts * D && !!seatOf(state);
  return yearly || (orderOf(state) < ORDER.low[0] + 10 && !!seatOf(state, true));
}
