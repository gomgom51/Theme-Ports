// Frais de grande flotte (sim/core.js, FLEET) : montrés avant chaque achat de navire (règle n° 1 : le courtier, les
// enchères, le rachat d'un concurrent) et au Bureau → Argent.
import { h, money, pctOf } from './dom.js';
import { FLEET, fleetStep, fleetOverhead, fleetFree, shipsOf } from '../sim/core.js';
import { PACT, cutAt, cutShare, pactRoom } from '../sim/pact.js';

const ordersOf = (state, cid) => state.orders.filter((o) => o.owner === cid).length;
// Le rang qu'aurait le prochain navire : ceux de la flotte, ceux en commande au chantier, plus un.
export const nextRank = (state, cid) => shipsOf(state, cid).length + ordersOf(state, cid) + 1;
// La règle, au survol.
// (free : FLEET.free, plus PERKS.freeShips pour le détenteur du record « L'Armada », sim/perks.js)
const rule = (free) => (free > FLEET.free
  ? `Jusqu'à ${free} navires, aucun frais de grande flotte (${FLEET.free}, plus ${free - FLEET.free} pour votre record « L'Armada »). Chaque navire au-delà coûte ${money(FLEET.step)} par mois de plus que le précédent. Tous vos navires comptent, désarmés compris.`
  : `Jusqu'à ${free} navires, aucun frais de grande flotte. Chaque navire au-delà coûte ${money(FLEET.step)} par mois de plus que le précédent. Tous vos navires comptent, désarmés compris.`);

// La ligne d'une offre de navire, là où l'on décide (fenêtre d'inspection du courtier, salle des enchères) : rien tant
// qu'il reste sans frais. Pas sur chaque carte de la liste : la ligne en tête d'onglet le dit une fois.
export function fleetFee(state, cid) {
  const rank = nextRank(state, cid), free = fleetFree(state, cid);
  const siege = rank > free ? h('div.card-sub.buy-why.siege', { title: rule(free) }, `🏢 Navire n° ${rank} : + ${money(fleetStep(rank, free))} de frais de grande flotte par mois`) : null;
  const pact = pactFee(state, cid, rank);
  return siege && pact ? h('div', [siege, pact]) : siege || pact;
}
// Pacte des actionnaires (sim/pact.js) : au-delà de la limite, la part qu'ils prennent sur le bénéfice du mois.
const pactRule = (limit) => `Jusqu'à ${limit} navires, votre pacte des actionnaires ne leur donne rien. Au-delà, ils prennent une part du bénéfice de chaque mois : ${pctOf(cutShare(1))} pour un navire de trop, ${pctOf(cutShare(2))} pour deux, ${pctOf(cutShare(3))} pour trois (Bureau → Actionnaires).`;
function pactFee(state, cid, rank) {
  const c = state.companies[cid], x = cutAt(c, rank);
  if (!x.k) return null;
  return h('div.card-sub.buy-why.siege', { title: pactRule(pactRoom(c)) }, `💼 Navire n° ${rank}, au-delà des ${pactRoom(c)} du pacte : les actionnaires prendraient ${pctOf(x.share)} du bénéfice du mois`);
}

// Où en est la flotte : en tête du courtier et au Bureau → Argent.
export function fleetHint(state, cid) {
  const n = shipsOf(state, cid).length, orders = ordersOf(state, cid), rank = n + orders + 1, free = fleetFree(state, cid);
  const now = fleetOverhead(n, free);
  const text = now
    ? `🏢 Frais de grande flotte : ${money(now)} par mois pour ${n} navires. Le prochain serait votre n° ${rank} : + ${money(fleetStep(rank, free))} par mois.`
    : rank > free
      ? `🏢 Frais de grande flotte : aucun jusqu'à ${free} navires. Le prochain serait votre n° ${rank} : + ${money(fleetStep(rank, free))} par mois.`
      : orders
        ? `🏢 Frais de grande flotte : aucun jusqu'à ${free} navires. Vous en avez ${n}, et ${orders} en commande.`
        : `🏢 Frais de grande flotte : aucun jusqu'à ${free} navires. Vous en avez ${n}.`;
  const c = state.companies[cid], limit = pactRoom(c);
  if (!Number.isFinite(limit)) return h('p.hint.siege-hint', { title: rule(free) }, text);
  // Le pacte des actionnaires : la limite, et ce qu'ils prendraient sur le prochain navire.
  const pact = rank > limit
    ? `💼 Pacte des actionnaires : ${limit} navires. Le prochain serait votre n° ${rank} : ils prendraient ${pctOf(cutShare(rank - limit))} du bénéfice du mois.`
    : c.pact.stage === 'charter' || c.pact.stage === 'intro'
      ? `💼 Pacte des actionnaires : ${limit} navires sans part pour eux (votre charte de départ, jusqu'à votre premier pacte ; la banque prête ${pctOf(PACT.floor)} de la flotte).`
      : `💼 Pacte des actionnaires : ${limit} navires sans part pour eux.`;
  return h('div', [h('p.hint.siege-hint', { title: rule(free) }, text), h('p.hint.siege-hint', { title: pactRule(limit) }, pact)]);
}
// Les mêmes, en étiquettes courtes chez le courtier (choix du propriétaire, 2026-12-29 ; deux phrases avant) : les frais de grande flotte
// seulement à l'approche (un navire avant le premier qui coûte), le pacte et ce qu'il prendrait sur le prochain. Les règles au survol.
export function fleetTags(state, cid) {
  const rank = nextRank(state, cid), free = fleetFree(state, cid), c = state.companies[cid], limit = pactRoom(c);
  const siege = rank > free ? `🏢 Navire n° ${rank} : + ${money(fleetStep(rank, free))} par mois` : rank >= free - 1 ? `🏢 Sans frais jusqu'à ${free} navires` : null;
  const pact = !Number.isFinite(limit) ? null : rank > limit ? `💼 Navire n° ${rank} : ${pctOf(cutShare(rank - limit))} du bénéfice aux actionnaires` : `💼 Pacte : ${limit} navires`;
  return [siege ? h('span.tag', { class: rank > free ? 'warn' : '', title: rule(free) }, siege) : null, pact ? h('span.tag', { class: rank > limit ? 'warn' : '', title: pactRule(limit) }, pact) : null];
}
