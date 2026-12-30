// Panneau Flotte : vos navires sur leur route (une ligne chacun : ui/fleetrow.js), ceux en construction, l'assurance.
import { fleetValue, portName, shipsOf } from '../sim/core.js';
import { fleetPremium, planOf } from '../sim/insurance.js';
import { waitsForOrders } from '../sim/orders.js';
import { SHIP_TYPES } from '../data/ships.js';
import { BUILD_OPTIONS, TECH_START } from '../data/tech.js';
import { typePick } from './cargolist.js';
import { bar, date, h, money } from './dom.js';
import { byArrival, dayFigure, fleetRow } from './fleetrow.js';
import { buildArt, buildShare, buildWindow } from './panel-orders.js';
import { pendingList } from './payment.js';
import { fleetPerDay, shipResults } from './shipresults.js';
import { optionName } from './tech.js';

// ---------- Flotte ----------
// Deux pages : les navires (où ils sont, ce qu'ils font), et ce que chacun rapporte et vaudrait à la revente (choix du
// propriétaire, 2026-12-22 : l'ancien « Bureau → Résultats → Par navire » et l'ancien « Courtier → Vendre » en un).
export function fleetPanel(app, _id, tab) {
  const { state } = app, cid = app.ui.activeCompany, ships = shipsOf(state, cid), n = ships.length;
  const past = !!app.company().pastShips?.length;
  // patch : chaque ligne ne parle que de son navire ; au rafraîchissement, seules celles qui ont changé sont refaites (ui/panelkeep.js).
  // À côté de la valeur de la flotte, ce qu'elle rapporte par jour (choix du propriétaire, 2026-12-29).
  const day = fleetPerDay(state, ships), worth = n ? h('span', `${n} navire${n > 1 ? 's' : ''} · valeur ${money(fleetValue(state, cid))}`) : null;
  const sub = day == null ? worth : [worth, ' · ', dayFigure(day, 'Bénéfice par jour de la flotte, en moyenne depuis l\'achat de chaque navire')];
  return { title: 'Ma flotte', patch: true, subtitle: sub,
    ...(n || past ? { tabs: [['navires', 'Navires', () => fleetList(app, ships)], ['gains', 'Gains et revente', () => shipResults(app)]], tab } : { body: fleetList(app, ships) }) };
}
function fleetList(app, ships) {
  const { state, ctx } = app;
  const cid = app.ui.activeCompany;
  const orders = state.orders.filter((o) => o.owner === cid);
  const body = h('div', { 'data-patch': true });
  const pending = pendingList(app);
  if (pending) body.append(pending);
  if (!ships.length && !orders.length) {
    body.append(h('div.empty', [
      h('p', 'Votre compagnie n\'a encore aucun navire.'),
      h('button.btn.primary', { onclick: () => app.open('broker') }, 'Aller chez le courtier'),
    ]));
    return body;
  }
  const groups = [
    ['Attendent vos ordres', ships.filter(waitsForOrders)],
    ['Au port, occupés', ships.filter((s) => s.status === 'port' && !waitsForOrders(s))],
    ['En mer', byArrival(state, ctx, ships.filter((s) => s.status === 'sea'))],
    ['Désarmés', ships.filter((s) => s.status === 'laidup')],
  ];
  for (const [label, list] of groups) {
    if (!list.length) continue;
    body.append(h('h3', [h('span', label), ` (${list.length})`])); // le libellé seul, pour la traduction
    body.append(h('div.list.compact', { 'data-patch': true }, list.map((s) => fleetRow(app, s))));
  }
  if (orders.length) {
    body.append(h('h3', `En construction (${orders.length})`));
    body.append(h('div.list.compact', { 'data-patch': true }, orders.map((o) => h('button.row.selectable.with-thumb', { onclick: () => buildWindow(app, o.id) }, [
      h('span.thumb', { html: buildArt(app, o, 'thumb') }),
      h('span.grow', [h('b', o.name || 'Sans nom'), ' ', typePick(state, 'span.muted.small', SHIP_TYPES[o.type].name, o.type, { gen: o.gen || 0, key: `o${o.id}` }),
        o.gen >= TECH_START + 1 ? h('span.tag', `génération ${o.gen}`) : null,
        o.opts.length ? h('span.small', { title: o.opts.map(optionName).join(', ') }, ` ${o.opts.map((x) => BUILD_OPTIONS[x].icon).join(' ')}`) : null]),
      h('span.build-progress', [h('span.muted.small', `${portName(o.yard)}, livraison le ${date(o.due, true)}`), bar(buildShare(state, o), { good: 0, warn: 0 })]),
    ]))));
  }
  // Rappel de la formule d'assurance (elle se choisit au Bureau, page Argent).
  const c = app.company(), P = planOf(c);
  const prem = fleetPremium(state, c, ships, c.insurance || 'complete');
  body.append(h('div.row.fleet-insurance', [
    h('span.grow', [h('span', 'Assurance :'), ' ', h('b', P.name), P.rate ? h('span.muted.small', ` · ${money(prem)} par an`) : null]),
    h('button.btn.small', { onclick: () => app.open('office', null, 'assurance') }, 'Changer'),
  ]));
  return body;
}
