// Panneau Flotte : vos navires, leurs jauges, ce qu'ils attendent.
import { fleetValue, portName, shipsOf } from '../sim/core.js';
import { fleetPremium, planOf } from '../sim/insurance.js';
import { waitsForOrders } from '../sim/orders.js';
import { SHIP_TYPES } from '../data/ships.js';
import { BUILD_OPTIONS, TECH_START } from '../data/tech.js';
import { typePick } from './cargolist.js';
import { bar, date, h, money } from './dom.js';
import { fuelCaption, fuelTitle, gaugeInfo, hullBarEl, hullCaption, hullTitle, tankEl } from './gauge.js';
import { buildArt, buildShare, buildWindow, ordersBadge } from './panel-orders.js';
import { shipRoute, shipStatusText } from './panel-ship-kit.js';
import { pendingList } from './payment.js';
import { embargoStamp } from './shady.js';
import { artForShip } from './shipart.js';
import { shipResults } from './shipresults.js';
import { optionName } from './tech.js';

// ---------- Flotte ----------
// Deux pages : les navires (où ils sont, ce qu'ils font), et ce que chacun rapporte et vaudrait à la revente (choix du
// propriétaire, 2026-12-22 : l'ancien « Bureau → Résultats → Par navire » et l'ancien « Courtier → Vendre » en un).
export function fleetPanel(app, _id, tab) {
  const { state } = app, cid = app.ui.activeCompany, ships = shipsOf(state, cid), n = ships.length;
  const past = !!app.company().pastShips?.length;
  // patch : chaque ligne ne parle que de son navire ; au rafraîchissement, seules celles qui ont changé sont refaites (ui/panelkeep.js).
  return { title: 'Ma flotte', patch: true, subtitle: n ? `${n} navire${n > 1 ? 's' : ''} · valeur ${money(fleetValue(state, cid))}` : null,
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
    ['En mer', ships.filter((s) => s.status === 'sea')],
    ['Désarmés', ships.filter((s) => s.status === 'laidup')],
  ];
  for (const [label, list] of groups) {
    if (!list.length) continue;
    body.append(h('h3', [h('span', label), ` (${list.length})`])); // le libellé seul, pour la traduction
    body.append(h('div.list.compact', { 'data-patch': true }, list.map((s) => {
      const T = SHIP_TYPES[s.type];
      return h('button.row.selectable.with-thumb', { onclick: () => { app.open('ship', s.id); app.focusShip(s.id); } }, [
        h('span.thumb', { html: artForShip(state, s, { sky: false, slot: 'thumb' }) }),
        h('span.grow', [h('b.nm', s.name), embargoStamp(state, s), ordersBadge(s), ' ', typePick(state, 'span.muted.small', T.name, s.type, { gen: s.gen || 0, key: `f${s.id}` }), h('div.small.muted', shipStatusText(state, ctx, s)), shipRoute(state, ctx, s, true)]),
        fleetGauges(state, ctx, s),
      ]);
    })));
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

// Cuve et barre de coque d'une ligne de la flotte (ui/gauge.js) ; le détail au survol.
function fleetGauges(state, ctx, s) {
  const G = gaugeInfo(state, ctx, s);
  return h('span.fleet-gauges', [
    h('span', { title: fuelTitle(state, ctx, s, G) }, tankEl(s, G, { w: 26, h: 50 })),
    h('span.fg-col', [
      h('span', { title: fuelTitle(state, ctx, s, G) }, fuelCaption(state, s, G)),
      h('span.fg-hull', { title: hullTitle(state, s, G) }, [h('span.g-ic', '🔧'), hullBarEl(s, G), hullCaption(s, G)]),
    ]),
  ]);
}
