// Vendre un navire au courtier : le même bouton rouge partout (fiche du navire, Flotte → Gains et revente), avec la
// somme, la confirmation et l'avertissement du dernier navire. Grisé, il dit pourquoi au survol.
import * as act from '../sim/actions.js';
import { salePrice, aidOwed } from '../sim/economy.js';
import { hasCargo } from '../sim/core.js';
import { h, money, confirmBox } from './dom.js';
import { lastShipWarn } from './risk.js';

const SELL_WHY = 'Pour le vendre : à quai, inoccupé et cales vides.';
// Se vend-il maintenant ? (à quai ou désarmé, sans opération en cours, cales vides : sim/actions.js sellShip)
export const canSell = (ship) => (ship.status === 'port' || ship.status === 'laidup') && !ship.busyWhat && !hasCargo(ship);
export function sellButton(app, ship, { close = false } = {}) {
  const { state, ctx } = app, can = canSell(ship), v = salePrice(state, ship), aid = aidOwed(state, ship);
  const held = ship.busyWhat === 'détention'; // retenu par les inspecteurs : l'onglet « En cours » le vend en l'état
  return h('button.btn.small.danger', { disabled: !can, title: can ? (aid > 0 ? `Aide de l'État à rembourser : ${money(aid)} (déjà déduite)` : null) : held ? 'Retenu par les inspecteurs : l\'onglet « En cours » le vend en l\'état.' : SELL_WHY, onclick: async () => {
    if (await confirmBox(`Vendre le ${ship.name} ?`, h('div', [h('p', `Le courtier en offre ${money(v)}.`), lastShipWarn(state, ship)]), 'Vendre')) app.act(() => act.sellShip(state, ctx, ship.id), { close });
  } }, `Vendre · ${money(v)}`);
}
