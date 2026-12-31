// Les coups de la famille (choix du propriétaire 2026-12-19 : « We need to give shadow some tools to overwhelm the other 3
// players if it leads… maybe there's a need to disrupt the other player's abilities to perform their rightfull actions that
// keep the balance of the order gauge » ; « these options can be expensive, shadow doesnt care about burning cash » ;
// débloqués avec l'exigence de la victoire de l'ombre : sur la liste noire et de la famille (✮4) dans les quatre pays).
// Trois coups payés, chacun contre une des forces qui font remonter l'ordre des mers (mesurées dans les parties de test :
// les dénonciations d'abord, puis le conseil maritime et les saisies de la douane). Chacun dure FAMILY.lasts jours, s'achète
// une fois tous les FAMILY.every jours, est annoncé à tous le jour même (règle n° 1). Un pays où la compagnie perd ✮4
// (la réponse des autres : faire saisir une de ses cargaisons noires, faire tomber un contact) raccourcit de FAMILY.starLoss
// jours tous ses coups en cours, sans les arrêter (choix du propriétaire 2026-12-31 : « It should shorten the shield
// however », « like 2 months less » ; avant, tous cessaient le jour même). Les effets se lisent là où chaque règle se calcule,
// par familyOn (sim/order.js) : sim/order.js moveOrder (les bonnes actions étouffées, ORDER.hush ; les dénonciations seules avant le
// 2026-12-31), sim/council.js (les mesures rejetées), sim/plots.js (prévenir la douane d'un colis ou d'une cargaison noire).
import { HOURS_PER_DAY, formatDate } from './util.js';
import { news, book } from './core.js';
import { money, monthsOf30 } from './format.js';
import { shadowReady } from './victory.js';
import { councilMeasure, councilNextAt, seatOf } from './council.js';
import { orderOf, ORDER } from './order.js';

const D = HOURS_PER_DAY;
export const FAMILY = {
  lasts: 182, // jours d'effet d'un coup
  every: 365, // jours entre deux achats du même coup
  starLoss: 60, // jours retirés à chaque coup en cours, par pays où la compagnie perd ✮4
};
// price : son prix ; line : ce qu'il fait, en une ligne de la feuille d'ordre (une cinquantaine de signes) ; text : la phrase entière, dite à son acheteur ; told : la nouvelle annoncée à tous (date : sa fin).
export const FAMILY_MOVES = {
  silence: {
    price: 30e6, name: 'Loi du silence', icon: '🗯',
    line: 'Plus aucune bonne action ne relève le cap moral.',
    text: 'Personne n\'apprend plus le bien que font les compagnies : hauts faits, aides d\'urgence, dénonciations et réputation ne relèvent plus le cap moral.',
    told: (c, d) => `${c.name} impose la loi du silence : jusqu'au ${d}, hauts faits, aides d'urgence, dénonciations et réputation ne relèvent plus le cap moral.`,
  },
  conseil: {
    price: 40e6, name: 'Conseil acheté', icon: '🎩',
    line: 'Le conseil maritime rejette toute nouvelle mesure.',
    text: 'Le conseil maritime rejette toute nouvelle mesure, et annule celle qu\'il vient d\'annoncer si elle n\'a pas encore commencé.',
    told: (c, d) => `${c.name} a acheté le conseil maritime : jusqu'au ${d}, il rejettera toute nouvelle mesure.`,
  },
  douane: {
    price: 20e6, name: 'Douane achetée', icon: '💰',
    line: 'La douane ignore toute dénonciation contre vous.',
    text: 'La douane ignore les dénonciations de vos colis et de vos affaires noires, même celles qu\'elle a déjà reçues.',
    told: (c, d) => `${c.name} a acheté la douane : jusqu'au ${d}, dénoncer ses colis ou ses affaires noires ne sert plus à rien.`,
  },
};
export const FAMILY_IDS = Object.keys(FAMILY_MOVES);

const fam = (c) => (c.family ??= { until: {}, next: {}, lost: 0 });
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
  if (id === 'douane') for (const s of state.ships) if (s.owner === cid) s.tip = null; // les tuyaux déjà donnés tombent, colis compris
  const text = M.told(c, formatDate(F.until[id]));
  news(state, text, { company: cid, kind: 'event' });
  // Chaque autre joueur est prévenu (règle n° 1) ; le conseil maritime s'en charge lui-même pour une mesure qui tombe.
  for (const o of state.companies) if (o.human && !o.bankrupt && o.id !== cid) (state.queuedNotes ??= []).push({ kind: 'threat', company: o.id, text });
  return { ok: true };
}
// Chaque jour : les pays où ✮4 vient d'être perdue (family.lost, compté par sim/mafia.js loseStar) raccourcissent les coups en
// cours, puis les coups finis se ferment.
export function familyDaily(state) {
  for (const c of state.companies) {
    const F = c.family;
    if (!F) continue;
    const running = F.lost ? FAMILY_IDS.filter((id) => (F.until?.[id] ?? 0) > state.t) : [];
    if (running.length && !c.bankrupt) {
      const days = F.lost * FAMILY.starLoss, less = monthsOf30(days);
      for (const id of running) F.until[id] = Math.max(state.t, F.until[id] - days * D);
      news(state, `${c.name} a perdu ✮4 : ses coups de la famille durent ${less} mois de moins.`, { company: c.id, kind: 'event' });
      if (c.human) (state.queuedNotes ??= []).push({ kind: 'warn', company: c.id, text: `Vous avez perdu ✮4 : vos coups de la famille en cours durent ${less} mois de moins.` });
    }
    F.lost = 0;
    for (const id of FAMILY_IDS) {
      const u = F.until?.[id] ?? 0;
      if (!u || (u > state.t && !c.bankrupt)) continue;
      F.until[id] = 0;
      if (!c.bankrupt) news(state, `Fin de « ${FAMILY_MOVES[id].name} » de ${c.name}.`, { company: c.id, kind: 'event' });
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
