// Vendre un navire au courtier : le même bouton rouge partout (fiche du navire, Flotte → Gains et revente), avec la
// somme, la confirmation et l'avertissement du dernier navire. Grisé, il dit pourquoi au survol.
import * as act from '../sim/actions.js';
import { DEADSHIP } from '../data/sanctions.js';
import { kindWord } from '../sim/deadship.js';
import { salePrice, scrapValue, aidOwed } from '../sim/economy.js';
import { hasCargo, portName, shipTrack, shipYield } from '../sim/core.js';
import { crewAfterSale } from './crewnext.js';
import { confirmBox, date, h, money, num, plural } from './dom.js';
import { playScene } from './popups.js';
import { lastShipWarn } from './risk.js';
import { scenesOn } from './scenes.js';
import { sceneShipOf } from './sceneship.js';
import { artForShip } from './shipart.js';

const SELL_WHY = 'Pour le vendre : à quai, inoccupé et cales vides.';
// Se vend-il maintenant ? (à quai ou désarmé, sans opération en cours, cales vides : sim/actions.js sellShip)
export const canSell = (ship) => (ship.status === 'port' || ship.status === 'laidup') && !ship.busyWhat && !hasCargo(ship);
export function sellButton(app, ship, { close = false } = {}) {
  const { state } = app, can = canSell(ship), v = salePrice(state, ship), aid = aidOwed(state, ship);
  const held = ship.busyWhat === 'détention'; // retenu par les inspecteurs : l'onglet « En cours » le vend en l'état
  return h('button.btn.small.danger', { disabled: !can, title: can ? (aid > 0 ? `Aide de l'État à rembourser : ${money(aid)} (déjà déduite)` : null) : held ? 'Retenu par les inspecteurs : l\'onglet « En cours » le vend en l\'état.' : SELL_WHY, onclick: () => sellNow(app, ship, `Vendre le ${ship.name} ?`, `Le courtier en offre ${money(v)}.`, { close }) }, `Vendre · ${money(v)}`);
}
// La fenêtre, la vente, puis le petit film de l'adieu si l'équipage reste (`stays` : ni renvoyé, ni sans expérience ; ui/biggoodbye.js).
export async function sellNow(app, ship, title, offer, opts) {
  const go = await sellWindow(app, ship, title, offer);
  if (go) partWith(app, ship, go, opts);
}
function partWith(app, ship, go, opts) {
  // Pris avant la vente : après, il n'est plus là.
  const { color, logo } = app.state.companies[ship.owner], leaving = { ...sceneShipOf(app.state, ship), id: ship.id };
  const film = { title: `Adieu, ${ship.name}`, text: 'Son équipage reste avec vous.', color, logo, port: ship.port, ship: leaving };
  const r = app.act(() => act.sellShip(app.state, app.ctx, ship.id, go), opts);
  if (r?.ok && r.stays && scenesOn()) playScene(app, 'goodbye', film);
}
// À Karachi et à Chittagong, la plage des démolisseurs : l'acier seulement, mais le numéro du navire reste à la compagnie (sim/deadship.js).
export function scrapButton(app, ship) {
  const { state } = app, port = DEADSHIP.ports.includes(ship.port), can = canSell(ship);
  if (!port || state.companies[ship.owner]?.blacklisted) return null;
  const steel = money(scrapValue(state, ship));
  return h('button.btn.small.danger', { disabled: !can, title: can ? null : SELL_WHY, onclick: async () => {
    const go = await sellWindow(app, ship, `Faire démolir le ${ship.name} ?`, `La plage de ${portName(ship.port)} paie son acier : ${steel}. Le courtier en donnerait ${money(salePrice(state, ship))}.`,
      { ok: 'Démolir', extra: h('p.mafia-say', `Son numéro reste à vous : soudé sur un autre de vos ${kindWord(ship.type)}, il efface l'embargo.`) });
    if (go) partWith(app, ship, { ...go, scrap: true }, { close: true });
  } }, `Démolir · ${steel}`);
}
// L'adieu (choix du propriétaire, 2026-12-30) : le navire une dernière fois, ce qu'il a fait pour la compagnie, l'offre, et où va son équipage.
// Rend null s'il le garde, sinon ce que sellShip doit savoir : { fire } (équipage renvoyé).
async function sellWindow(app, ship, title, offer, { ok: yes = 'Vendre', extra = null } = {}) {
  const { state } = app, company = state.companies[ship.owner], s = shipTrack(state, ship), won = shipYield(state, ship).result;
  const first = company.chron.find((e) => e.k === 'ship'), since = date(s.since);
  const pick = { fire: false };
  const ok = await confirmBox(title, h('div.sell-ship', [
    h('div.inspect-art', { html: artForShip(state, ship, { slot: 'big' }) }),
    h('div.sell-life', [
      h('span', first && first.t === ship.boughtT && first.type === ship.type ? `Votre premier navire, le ${since}` : `Dans la flotte depuis le ${since}`),
      h('span', `${num(s.n)} ${plural(s.n, 'voyage', 'voyages')}`),
      h('b', { class: won >= 0 ? 'pos' : 'neg' }, money(won, true)),
    ]),
    h('p', offer),
    extra,
    crewAfterSale(state, ship, pick),
    lastShipWarn(state, ship),
  ]), yes);
  return ok ? pick : null;
}
