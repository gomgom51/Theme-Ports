// Une ligne de la flotte (Ma flotte → Navires) : le navire sur sa route, à l'endroit où il en est (choix du propriétaire,
// 2026-12-29, « Voyages »). En haut, son nom, son modèle, ce qu'il porte, ce qui ne va pas et ce qu'il rapporte par jour ;
// dessous, le port quitté, les pointillés à la couleur de la compagnie jusqu'au navire, le port visé et l'arrivée, la cuve et
// la coque. Le navire reste nu, sans ciel ni mer derrière lui (choix du propriétaire, 2026-12-24).
import { contractById, portName } from '../sim/core.js';
import { BIG_KINDS } from '../sim/bigjob.js';
import { jobKind } from '../sim/dark.js';
import { waitsForOrders } from '../sim/orders.js';
import { stopTimes } from '../sim/trident/stop.js';
import { GOODS } from '../data/goods.js';
import { FLAGS, PORTS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { typePick } from './cargolist.js';
import { capital, date, duration, h, money, tips } from './dom.js';
import { flagEl } from './flags.js';
import { fuelCaption, fuelTitle, gaugeInfo, hullBarEl, hullCaption, hullTitle, tankEl } from './gauge.js';
import { ordersBadge } from './panel-orders.js';
import { dueAt, etaOf, shipStatusText } from './panel-ship-kit.js';
import { embargoStamp } from './shady.js';
import { artForShip } from './shipart.js';
import { shipFigures } from './shipresults.js';

const NOYEAR = / \d{4}$/; // l'arrivée se compte en semaines : le jour et le mois suffisent
export const flagOf = (port) => flagEl(PORTS[port].flag, FLAGS[PORTS[port].flag]?.name || '');

// Ce qu'un navire rapporte par jour, en moyenne depuis l'achat : le chiffre de « Gains et revente ».
export const dayFigure = (v, title) => h('b.fw-day', { class: v >= 0 ? 'pos' : 'neg', title }, `${money(v, true)}/j`);
function earns(state, ship) {
  const f = shipFigures(state, ship);
  return f.early ? h('span.muted', { title: 'Trop tôt pour juger' }, '—') : dayFigure(f.perDay, 'Bénéfice par jour, en moyenne depuis l\'achat');
}

function cargoOf(ship) {
  if (ship.cargo) return h('span.fw-cargo', { title: GOODS[ship.cargo.good].name }, GOODS[ship.cargo.good].icon);
  if (ship.dark) {
    const K = ship.dark.big ? BIG_KINDS[ship.dark.kind] : jobKind(ship.dark);
    return h('span.fw-cargo', { title: K.name }, K.icon);
  }
  return h('span.muted.small', 'À vide');
}

// La cuve et la coque ne parlent que si quelque chose ne va pas ; le reste au survol.
function alarms(state, ctx, ship, G) {
  const wrong = (cap, icon, title) => (cap.matches('.bad, .warn') ? h('span.fw-alarm', { title }, [`${icon} `, cap]) : null);
  return [wrong(fuelCaption(state, ship, G), G.electric ? '🔋' : '⛽', fuelTitle(state, ctx, ship, G)), wrong(hullCaption(ship, G), '🔧', hullTitle(state, ship, G))];
}

// Une phrase seulement quand la ligne ne se lit pas d'elle-même : panne, canal fermé, glaces, saisie, ordres permanents.
function oddity(state, ctx, ship) {
  const plain = ship.status === 'sea' ? !ship.voyage.waitCanal && !(ship.voyage.stalledUntil > state.t)
    : ship.status === 'laidup' ? !ship.iced : !ship.seized && (!!ship.busyWhat || (waitsForOrders(ship) && !ship.iced));
  return plain ? null : h('span.small', { class: ship.status === 'sea' || ship.seized || ship.iced ? 'warn-text' : 'muted' }, shipStatusText(state, ctx, ship));
}

// Le bout de la ligne : le port visé et le jour d'arrivée (rouge si le contrat sera en retard), ou ce qu'il fait à quai.
function endOf(state, ctx, ship) {
  const c = ship.cargo?.contractId ? contractById(state, ship.cargo.contractId) : null;
  const eta = ship.status === 'sea' ? etaOf(state, ctx, ship) : null, late = !!c && eta != null && dueAt(state, ctx, ship) > c.deadline;
  const to = ship.status === 'sea' ? ship.voyage.to : ship.plan?.to;
  const when = eta != null ? [h('span.fw-when', { class: late ? 'late' : '' }, date(eta, true).replace(NOYEAR, ''))]
    : ship.busyWhat && !ship.seized ? [capital(ship.busyWhat), duration(Math.max(0, ship.busyUntil - state.t))].map((t) => h('span.fw-when', { title: shipStatusText(state, ctx, ship) }, t)) : [];
  const T = stopTimes(state, ctx, ship); // il s'arrête en chemin pour le défi de l'été
  const told = [eta != null ? `Arrivée le ${date(eta, true)}.` : null, T ? `Escale pour le Trident, puis ${portName(T.to)} le ${date(T.eta, true)}.` : null, c ? `À livrer avant le ${date(c.deadline, true)}.` : null].filter(Boolean);
  return h('span.fw-port', { title: told.length ? tips(told) : null }, [...(to ? [flagOf(to), h('b', portName(to))] : []), ...when]);
}

/** Le navire sur ses pointillés, à l'endroit où il en est : ici et sur sa fiche, onglet Voyage (panel-ship-sail.js). Au centième :
 *  seul son avancement change en route (code-health, règle 11). */
export function routeLine(state, ctx, ship) {
  const nm = ship.status === 'sea' ? ctx.shipRoute(ship)?.nm || ship.voyage.nm : 0, done = nm ? Math.min(1, Math.round((ship.voyage.progress / nm) * 100) / 100) : 0;
  return h('span.fw-line', { style: { '--co': state.companies[ship.owner].color, '--done': done } }, h('span.fw-ship', { html: artForShip(state, ship, { sky: false, slot: 'thumb' }) }));
}

/** La ligne d'un navire de la compagnie. */
export function fleetRow(app, ship) {
  const { state, ctx } = app, G = gaugeInfo(state, ctx, ship), from = ship.status === 'sea' ? ship.voyage.from : ship.port;
  return h('button.fleet-way', { onclick: () => { app.open('ship', ship.id); app.focusShip(ship.id); } }, [
    h('span.fw-head', [h('b.nm', ship.name), ordersBadge(ship), embargoStamp(state, ship),
      typePick(state, 'span.muted.small', SHIP_TYPES[ship.type].name, ship.type, { gen: ship.gen || 0, key: `f${ship.id}` }),
      cargoOf(ship), oddity(state, ctx, ship), h('span.fw-right', [...alarms(state, ctx, ship, G), earns(state, ship)])]),
    h('span.fw-way', [
      h('span.fw-port', [flagOf(from), h('b', portName(from))]),
      routeLine(state, ctx, ship),
      endOf(state, ctx, ship),
      h('span.fw-gauges', [
        h('span', { title: fuelTitle(state, ctx, ship, G) }, tankEl(ship, G, { w: 22, h: 42 })),
        h('span.fw-hull', { title: hullTitle(state, ship, G) }, [h('span.g-ic', '🔧'), hullBarEl(ship, G)]),
      ]),
    ]),
  ]);
}

/** Ordre des navires en mer : le prochain arrivé d'abord. */
export const byArrival = (state, ctx, ships) => ships.map((s) => [etaOf(state, ctx, s), s]).sort((a, b) => a[0] - b[0]).map(([, s]) => s);
