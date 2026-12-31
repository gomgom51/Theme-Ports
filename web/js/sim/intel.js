// Renseignements sur les affaires : ce qu'un navire peut gagner, et où. Une seule estimation, partagée
// par la spécialité « Vieux briscards » (fiche du navire), la liste des destinations (équipage d'élite)
// et les cartes d'opportunités : les chiffres concordent partout.
//
// Coûts comptés comme l'estimation d'un voyage (fiche du navire) : carburant, frais de port et de canal,
// frais fixes du navire pendant le trajet et la manutention. Les distances viennent des tables
// pré-calculées (aucun tracé n'est calculé ici).
//
// Prix d'aujourd'hui et part encore libre de l'appel d'offres ou du lot (les engagements des navires en route,
// affichés sur les cartes d'opportunité, déduits), comme les écrans de négoce. Le cours bougera d'ici l'arrivée :
// seuls les vieux briscards, niveau 3, en sentent la tendance (ui/intel.js trendTag).
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { HOURS_PER_DAY } from './util.js';
import * as eco from './economy.js';
import { tenderAt, tenderRoom, tenderSeen, lotAt, lotRoom, buyableStock, buysHere } from './trade.js';
import { shipperK } from './clients.js';
import { contractK, farePay } from './perks.js';
import { familyDiscount, winterPayK, gradeBonus } from './home.js';
import { respectCut } from './lowrespect.js';
import { bannedUntil, hullBanned } from './pollution.js';
import { closedPort } from './shadow.js';
import { burnMod } from './equipment.js';
import { realKnots, shipDwt } from './tech.js';
import { checkContract } from './actions.js';
import { feedsGranary } from './trident/grainprice.js';

const D = HOURS_PER_DAY;

// Où le navire sera libre, et dans combien de jours : au port tout de suite (ou à la fin d'une opération),
// en mer à l'arrivée. Null s'il ne peut rien entreprendre (désarmé, saisi…).
export function freeAt(state, ship) {
  if (ship.status === 'port') return { port: ship.port, wait: Math.max(0, ((ship.busyUntil || 0) - state.t) / D) };
  if (ship.status === 'sea' && ship.voyage?.to) return { port: ship.voyage.to, wait: Math.max(0, ((ship.voyage.eta || state.t) - state.t) / D) };
  return null;
}

// Coût et durée d'une traversée de `from` à `to` pour ce navire. qty / hold : chargement (manutention
// aux deux bouts). Null si le navire ne peut pas y aller (tirant d'eau, port fermé à la compagnie, pas de route).
export function legEstimate(state, ctx, ship, from, to, { qty = 0, hold = null } = {}) {
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const portH = qty && hold ? eco.handlingHours(from, hold, qty, ship.type) + eco.handlingHours(to, hold, qty, ship.type) : 0;
  const age = eco.ageYears(state, ship);
  const fixedDay = eco.fixedDayCost(T, company.flag, 'active', age, ship.crew);
  if (from === to) return { nm: 0, seaDays: 0, days: portH / 24, cost: fixedDay * portH / 24, canals: [] };
  if (!eco.fitsPort(to, ship)) return null;
  if (bannedUntil(company, PORTS[to].flag) > state.t || closedPort(company, to) || hullBanned(state, ship, to)) return null;
  const info = ctx.distanceInfo(from, to, ctx.closedCanals(state, ship));
  if (!info) return null;
  const seaDays = info.nm / (24 * realKnots(ship, T.speed));
  const fuel = (eco.burnPerDay(T, T.speed, age) * burnMod(ship) * seaDays * 1.08 + T.idleBurn) * eco.fuelPrice(state, from, ship);
  const fees = eco.shipPortFee(ship, to, state) + info.canals.reduce((s, c) => s + eco.canalFee(T, c), 0);
  const days = seaDays + portH / 24;
  return { nm: info.nm, seaDays, days, cost: fuel + fees + fixedDay * days, canals: info.canals };
}

// Prix d'achat d'une quantité (manutention comprise), au cours d'aujourd'hui, en arrivant dans `days` jours.
// Lot soldé dans ce port (encore ouvert à l'arrivée) : sa part au prix soldé, comme à l'achat (quoteBuy).
function buyUnit(state, company, port, g, qty, hold, days, shipId = null) {
  const lot = lotAt(state, port, g, company);
  const part = lot && state.t + days * D <= lot.until ? Math.min(qty, lotRoom(lot, shipId)) : 0;
  const rest = qty - part;
  const q = rest <= 0 ? { avg: 0 } : eco.quoteTrade(state, port, g, rest, 'buy');
  const total = q.avg * rest * (1 - familyDiscount(company, port)) + (part ? part * lot.unit : 0);
  return total / qty + (eco.HANDLING_COST[hold] || 0);
}

// Contrats de fret que ce navire peut aller prendre (ici ou ailleurs), du plus rentable par jour au moins rentable.
// Chaque entrée : { kind: 'contract', contract, port (départ du contrat), to, toPort (jours pour y aller), days (total),
// profit, perDay, gold }. Le trajet à vide jusqu'au port de départ est compté ; un contrat qui aura expiré à
// l'arrivée, ou qu'on livrerait en retard, est écarté. gold : affaire en or pour ce navire (eco.goldenShown), comparée
// aux autres contrats de son port sur le seul trajet chargé, comme la fiche du navire une fois au port.
export function contractOffers(state, ctx, ship) {
  const at = freeAt(state, ship);
  if (!at || ship.cargo || ship.dark) return [];
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const out = [];
  for (const c of state.contracts) {
    if (c.takenBy !== null || c.special || c.qty > shipDwt(ship)) continue; // une mission spéciale (sim/seajobs.js) a sa carte, avec son risque : jamais un simple « meilleur contrat »
    const hold = eco.holdFor(ship.type, c.good);
    if (!hold) continue;
    const rep = legEstimate(state, ctx, ship, at.port, c.from);
    if (!rep) continue;
    const arrive = state.t + (at.wait + rep.days) * D;
    if ((c.expires ?? Infinity) < arrive) continue;
    if (checkContract(state, ctx, { ...ship, port: c.from, cargo: null, dark: null }, c)) continue;
    const leg = legEstimate(state, ctx, ship, c.from, c.to, { qty: c.qty, hold });
    const legH = eco.legOf(c), due = legH ? arrive + legH : c.deadline; // aide d'urgence : le délai court à partir de la signature
    if (!leg || arrive + leg.days * D > due) continue;
    const days = at.wait + rep.days + leg.days;
    const pay = farePay(state, company.id, c) * shipperK(company, c) * winterPayK(company, c) * contractK(state, company.id, c);
    const profit = pay - rep.cost - leg.cost;
    out.push({ kind: 'contract', contract: c, port: c.from, to: c.to, good: c.good, toPort: at.wait + rep.days, days, profit, perDay: profit / Math.max(1, days), legPerDay: (pay - leg.cost) / Math.max(1, leg.days) });
  }
  const byPort = new Map();
  for (const o of out) { if (!byPort.has(o.port)) byPort.set(o.port, []); byPort.get(o.port).push({ c: o.contract, perDay: o.legPerDay }); }
  const gold = new Set();
  for (const rows of byPort.values()) for (const id of eco.goldenShown(rows)) gold.add(id);
  for (const o of out) o.gold = gold.has(o.contract.id);
  return out.sort((a, b) => b.perDay - a.perDay);
}

// Meilleurs ports où acheter une marchandise pour la livrer à `port` (appel d'offres de la ville s'il y en a,
// sinon au cours), pour la compagnie `cid` : n ports, du plus proche au plus lointain (trajet complet).
// opts.ship : un seul navire (sinon le plus proche de chaque port parmi ceux de la compagnie qui peuvent
// charger la marchandise).
// Chaque entrée : { port, ship (id), unit (achat, $/t, manutention comprise), sell ($/t à destination),
// toSource (jours pour aller acheter), days (total jusqu'à la livraison), qty, marginPerT, profit, perDay }.
export function bestSources(state, ctx, cid, good, port, n = 3, opts = {}) {
  const company = state.companies[cid];
  const ships = opts.ship ? [opts.ship] : state.ships.filter((s) => s.owner === cid && !s.cargo && !s.dark && eco.holdFor(s.type, good));
  const tender = tenderAt(state, port, good, company);
  const best = new Map();
  for (const ship of ships) {
    const at = freeAt(state, ship);
    const hold = eco.holdFor(ship.type, good);
    if (!at || !hold || !eco.fitsPort(port, ship) || !eco.portHandles(port, hold)) continue;
    const T = SHIP_TYPES[ship.type];
    const room = tender ? tenderRoom(tender, ship.id) : Infinity;
    for (const p of PORT_IDS) {
      if (p === port || !eco.portHandles(p, hold)) continue;
      const stock = buyableStock(state, p, good, company);
      if (stock < 100) continue;
      const qty = Math.floor(Math.min(shipDwt(ship), stock, room) / 100) * 100;
      if (qty < 100) continue;
      const rep = legEstimate(state, ctx, ship, at.port, p);
      if (!rep) continue;
      const leg = legEstimate(state, ctx, ship, p, port, { qty, hold });
      if (!leg) continue;
      const toSource = at.wait + rep.days, days = toSource + leg.days;
      if (tender && state.t + days * D > tender.until) continue;
      const unit = buyUnit(state, company, p, good, qty, hold, toSource, ship.id);
      const sale = (tender ? tender.unit : eco.quoteTrade(state, port, good, qty, 'sell').avg) * (1 + gradeBonus(company, p, good)) * (1 - respectCut(company, p, port)); // premier choix, mauvaise réputation
      const sell = sale - (eco.HANDLING_COST[hold] || 0);
      const marginPerT = sell - unit;
      if (marginPerT <= 0) continue;
      const profit = marginPerT * qty - rep.cost - leg.cost;
      const e = { port: p, ship: ship.id, unit, sell, toSource, days, qty, marginPerT, profit, perDay: profit / Math.max(1, days) };
      const prev = best.get(p);
      if (!prev || e.days < prev.days) best.set(p, e);
    }
  }
  return [...best.values()].sort((a, b) => a.days - b.days).slice(0, n);
}

// Meilleurs débouchés pour `qty` t d'une marchandise achetée au port où se trouve le navire, achat compris :
// n ports, du plus rentable au moins rentable. Chaque entrée : { port, unit (vente, $/t), days, net, tender (t
// payées au prix de l'appel d'offres) }.
export function bestOutlets(state, ctx, ship, good, qty, n = 3) {
  const at = freeAt(state, ship);
  const hold = eco.holdFor(ship.type, good);
  if (!at || !hold || qty < 100) return [];
  const company = state.companies[ship.owner];
  const cost = buyUnit(state, company, at.port, good, qty, hold, at.wait, ship.id) * qty;
  const out = [];
  for (const p of PORT_IDS) {
    if (p === at.port || !buysHere(state, p, good) || !eco.portHandles(p, hold) || feedsGranary(state, p, good)) continue; // grenier vide : prix fixe, rien à y gagner
    const leg = legEstimate(state, ctx, ship, at.port, p, { qty, hold });
    if (!leg) continue;
    const days = at.wait + leg.days;
    const t = tenderAt(state, p, good, company), part = t && state.t + days * D <= t.until ? Math.min(qty, tenderRoom(t, ship.id)) : 0;
    const rest = qty - part;
    const unit = ((part ? part * t.unit : 0) + (rest ? eco.quoteTrade(state, p, good, rest, 'sell').total : 0)) / qty * (1 + gradeBonus(company, at.port, good)) * (1 - respectCut(company, at.port, p)); // premier choix, mauvaise réputation
    const tq = part;
    const net = (unit - (eco.HANDLING_COST[hold] || 0)) * qty - cost - leg.cost;
    out.push({ port: p, unit, days, net, perDay: net / Math.max(1, days), tender: tq });
  }
  return out.sort((a, b) => b.net - a.net).slice(0, n);
}

// Appels d'offres que ce navire peut servir (cale adaptée, port accessible), avec leurs meilleures sources.
export function tenderLeads(state, ctx, ship, opts = {}) {
  const T = SHIP_TYPES[ship.type];
  const out = [];
  for (const t of state.tenders || []) {
    if (t.left <= 0 || t.until <= state.t || !tenderSeen(state, t, state.companies[ship.owner])) continue;
    const hold = eco.holdFor(ship.type, t.good);
    if (!hold || !eco.fitsPort(t.port, ship) || !eco.portHandles(t.port, hold)) continue;
    const sources = bestSources(state, ctx, ship.owner, t.good, t.port, opts.n ?? 3, { ship });
    out.push({ tender: t, sources, room: tenderRoom(t, ship.id), dwt: shipDwt(ship) });
  }
  return out;
}

// La meilleure affaire à portée de ce navire, par bénéfice par jour : contrat (affaire en or comprise),
// appel d'offres (en allant acheter la marchandise) ou négoce depuis le port où il se trouve.
export function bestOpportunity(state, ctx, ship) {
  const cands = [];
  const c = contractOffers(state, ctx, ship)[0];
  if (c) cands.push(c);
  if (!ship.cargo && !ship.dark) {
    for (const L of tenderLeads(state, ctx, ship, { n: 6 })) {
      const s = [...L.sources].sort((a, b) => b.perDay - a.perDay)[0];
      if (s) cands.push({ kind: 'tender', tender: L.tender, port: s.port, to: L.tender.port, good: L.tender.good, toPort: s.toSource, days: s.days, profit: s.profit, perDay: s.perDay });
    }
    const at = freeAt(state, ship);
    if (at) {
      const T = SHIP_TYPES[ship.type];
      for (const g of Object.keys(PORTS[at.port].exp)) {
        if (!eco.holdFor(ship.type, g)) continue;
        const qty = Math.floor(Math.min(shipDwt(ship), buyableStock(state, at.port, g, state.companies[ship.owner])) / 100) * 100;
        const o = bestOutlets(state, ctx, ship, g, qty, 1)[0];
        if (o) cands.push({ kind: 'trade', port: at.port, to: o.port, good: g, qty, toPort: at.wait, days: o.days, profit: o.net, perDay: o.perDay });
      }
    }
  }
  return cands.filter((x) => x.profit > 0).sort((a, b) => b.perDay - a.perDay)[0] || null;
}

