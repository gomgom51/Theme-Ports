// L'argent d'un rachat (sim/takeover.js) : ce qu'une compagnie peut y mettre (sa caisse, son trésor de guerre, sim/chest.js, et ses
// investisseurs, sim/investors.js), qui paie quoi, et le remboursement des investisseurs.
import { book, netCash, tellPlayer } from './core.js';
import { money } from './format.js';

// Son trésor de guerre, et l'argent de ses investisseurs (sim/investors.js). alone : la même compagnie sans eux (ce qui dure : les
// plans de l'ordinateur, une créance, son chemin vers la victoire).
export const chestOf = (c) => c.warChest || 0;
export const investorsOf = (c) => c.investors?.money || 0;
export const alone = (c) => (c.investors ? { ...c, investors: null } : c);
// Ce qu'elle peut mettre dans un rachat. price, fee : tout ce que le trésor a le droit de payer ; les investisseurs ne paient que le
// prix (k : la marge demandée, maxOffer). Avec eux, une dette ne mange pas leur argent : c'est sa limite de crédit qui la borne
// (debtAfter) ; il lui faut seulement en caisse les frais, et l'amende d'un embargo (fine).
export function raidCash(state, c, price = Infinity, fee = 0, { k = 1, fine = 0 } = {}) {
  const own = netCash(state, c) + Math.min(chestOf(c), price + fee), help = investorsOf(c);
  return help > 0 ? Math.max(0, own, Math.min((fee + fine) * k, c.cash + chestOf(c))) + Math.min(help, price * k) : own;
}
// Ce que les investisseurs paieraient d'un prix : ce qui lui manque, son trésor de guerre et sa trésorerie nette d'abord. due : les frais
// encore à payer, fine : l'amende d'un embargo (à elle seule de les payer).
export function lentFor(state, c, price, due = 0, fine = 0) {
  const chest = chestOf(c), own = Math.max(0, chest - due) + Math.max(0, netCash(state, c) - Math.max(0, due - chest) - fine);
  return Math.min(investorsOf(c), Math.max(0, price - own));
}
// Le paiement : le trésor d'abord, la caisse, et les investisseurs pour ce qui manque (lent, lentFor).
export function payRaid(state, buyer, sum, lent = 0) {
  const k = Math.min(sum - lent, chestOf(buyer));
  if (k > 0) buyer.warChest = chestOf(buyer) - k;
  if (sum > k + lent) book(state, buyer, k + lent - sum, 'rachats');
}
// Le rachat fait, les investisseurs repartent : remboursés avec ce que la cible rapporte ce jour-là (got : ses liquidités et ses navires
// vendus, déjà en caisse), puis par la dette de l'acheteur.
export function repay(state, buyer, target, lent, got, notes) {
  if (!buyer.investors) return;
  const back = Math.min(lent, Math.max(0, got)), left = lent - back;
  buyer.investors = null;
  if (back > 0) book(state, buyer, -back, 'rachats');
  buyer.debt += left;
  tellPlayer(state, buyer, 'info', left > 0
    ? `Vos investisseurs repartent, remboursés : ${money(back)} par les liquidités et les navires vendus de ${target.name}, ${money(left)} ajoutés à votre dette.`
    : `Vos investisseurs repartent, remboursés par les liquidités et les navires vendus de ${target.name} : ${money(back)}.`, notes);
}
