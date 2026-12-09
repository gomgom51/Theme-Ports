// Frais de siège (sim/core.js, FLEET) : montrés avant chaque achat de navire (règle n° 1 : le courtier, les
// enchères, le rachat d'un concurrent) et au Bureau → Finances.
import { h, money } from './dom.js';
import { FLEET, fleetStep, fleetOverhead, fleetFree, shipsOf } from '../sim/core.js';

const ordersOf = (state, cid) => state.orders.filter((o) => o.owner === cid).length;
// Le rang qu'aurait le prochain navire : ceux de la flotte, ceux en commande au chantier, plus un.
export const nextRank = (state, cid) => shipsOf(state, cid).length + ordersOf(state, cid) + 1;
// La règle, au survol.
// (free : FLEET.free, ou un de plus pour le détenteur du record « L'Armada », sim/perks.js)
const rule = (free) => (free > FLEET.free
  ? `Jusqu'à ${free} navires, aucun frais de siège (${FLEET.free}, plus un pour votre record « L'Armada »). Chaque navire au-delà coûte ${money(FLEET.step)} par mois de plus que le précédent. Tous vos navires comptent, désarmés compris.`
  : `Jusqu'à ${free} navires, aucun frais de siège. Chaque navire au-delà coûte ${money(FLEET.step)} par mois de plus que le précédent. Tous vos navires comptent, désarmés compris.`);

// La ligne d'une offre de navire, là où l'on décide (fenêtre d'inspection du courtier, salle des enchères) : rien tant
// qu'il reste sans frais. Pas sur chaque carte de la liste : la ligne en tête d'onglet le dit une fois.
export function fleetFee(state, cid) {
  const rank = nextRank(state, cid), free = fleetFree(state, cid);
  if (rank <= free) return null;
  return h('div.card-sub.buy-why.siege', { title: rule(free) }, `🏢 Navire n° ${rank} : + ${money(fleetStep(rank, free))} de frais de siège par mois`);
}

// Où en est la flotte : en tête du courtier et au Bureau → Finances.
export function fleetHint(state, cid) {
  const n = shipsOf(state, cid).length, orders = ordersOf(state, cid), rank = n + orders + 1, free = fleetFree(state, cid);
  const now = fleetOverhead(n, free);
  const text = now
    ? `🏢 Frais de siège : ${money(now)} par mois pour ${n} navires. Le prochain serait votre n° ${rank} : + ${money(fleetStep(rank, free))} par mois.`
    : rank > free
      ? `🏢 Frais de siège : aucun jusqu'à ${free} navires. Le prochain serait votre n° ${rank} : + ${money(fleetStep(rank, free))} par mois.`
      : orders
        ? `🏢 Frais de siège : aucun jusqu'à ${free} navires. Vous en avez ${n}, et ${orders} en commande.`
        : `🏢 Frais de siège : aucun jusqu'à ${free} navires. Vous en avez ${n}.`;
  return h('p.hint.siege-hint', { title: rule(free) }, text);
}
