// Ordres permanents des joueurs : la ligne régulière (↻) et le capitaine à la barre (🧭).
// Choix du propriétaire : l'automatisation se mérite et se paie.
//  - Ligne régulière : équipage confirmé ou mieux, expérience au maximum (les six points). Le navire fait
//    la navette entre deux ports ; à chaque escale il prend le meilleur chargement pour l'autre bout
//    (contrat, ou la marchandise de la ligne achetée comptant), sinon repart à vide si la boucle paie.
//  - Capitaine à la barre : équipage de vieux briscards (4e niveau). Le capitaine choisit lui-même contrats et
//    cargaisons, avec les calculs des concurrents mais sans erreur d'estimation, dans les limites fixées
//    par le joueur. Ses honoraires se paient chaque jour. Reprendre la main sans qu'il vous ait appelé :
//    le vieux briscard quitte le navire (un point de la spécialité perdu, à regagner en mer).
// Les encaissements restent à la main (le plaisir d'encaisser, choix du propriétaire).
// Règle 1 : un navire sous ordres ne prend jamais un risque que le joueur n'a pas vu en donnant l'ordre ;
// dès qu'un risque nouveau apparaît, ou qu'une décision lui revient, il appelle le joueur et attend.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES, SURVEY } from '../data/ships.js';
import { GOODS, OIL_GOODS } from '../data/goods.js';
import * as eco from './economy.js';
import * as act from './actions.js';
import { shipLog, portName, contractById, book } from './core.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { money } from './format.js';
import { crewMaxed, BRISCARD_LEVEL, loseBriscardPoint } from './crew.js';
import { inspectionThreshold, isStrict, hullRisk, certRisk, strictRisk } from './incidents.js';
import { surveyOpen, surveyLate, surveyDaysLeft, surveyQuote, refitDue } from './survey.js';
import { piracyAlong, piracyNow } from './piracy.js';
import { grudgeAt, vendettaOf } from './dark.js';
import { partnerCut } from './mafia.js';
import { papersActive, papersRisk, sanctionRisk } from './shady.js';
import { orderK, orderOf, ORDER } from './order.js';
import { isPolluting } from './pollution.js';
import { shipperK } from './clients.js';
import { foulK } from './payments.js';
import { contractK } from './perks.js';
import { winterPayK } from './home.js';
import { quoteSellAt, buyableStock } from './trade.js';
import { jobOptions, bestOutlet, carryCargo, tripCost } from './ai.js';
import { shipDwt, tankOf, goodOpen } from './tech.js';

const D = HOURS_PER_DAY;

export const ORDERS = {
  repairBelow: 60, // ligne : passer au chantier (à l'un des deux bouts) sous cet état, %
  repairTo: 92, // état visé par les réparations
  callWorn: 45, // ligne : trop usé et aucun chantier aux deux bouts : il appelle
  lineWaitDays: 3, // ligne : aucun chargement depuis tant de jours : il appelle
  // Capitaine à la barre : honoraires par jour = captainFee fois le salaire d'un seul marin du niveau captainLevel (chevronné).
  // Choix du propriétaire : « il fait le travail du patron », mais la somme reste marginale face à ce que rapporte le navire.
  captainFee: 3,
  captainLevel: 2,
  callDays: 5, // capitaine à la barre : rien ne convient depuis tant de jours : il appelle
  recheckH: 12, // heures avant de réessayer quand rien ne convient
  // search : jours de mer à vide jusqu'où il va chercher du travail quand rien ne paie ici (0 : il attend) ;
  // favour : la marchandise préférée, prise dès qu'elle rapporte, ici ou à portée (choix du propriétaire, 2026-12-21).
  limits: { pirates: false, embargo: false, polluting: false, oil: false, maxDays: 30, trade: 2e6, repairBelow: 65, search: 7, favour: null },
};
export const MAX_DAYS_CHOICES = [10, 20, 30, 45, 60];
export const TRADE_CHOICES = [0, 1e6, 2e6, 5e6, 10e6];
export const SEARCH_CHOICES = [0, 3, 7, 15];
// Les marchandises que ce navire peut porter aujourd'hui (celles de l'avenir une fois arrivées) : le choix de la
// marchandise préférée du capitaine.
export const favourChoices = (state, ship) => Object.keys(GOODS).filter((g) => eco.holdFor(ship.type, g) && (!GOODS[g].future || goodOpen(state, g)));
// Les limites du capitaine lui laissent-elles quelque chose à transporter ? (un pétrolier sans le pétrole : rien)
export const goodAllowed = (L, g) => (L.polluting || !isPolluting(g)) && (L.oil || !OIL_GOODS.includes(g));
export const nothingAllowed = (state, ship, L) => !favourChoices(state, ship).some((g) => goodAllowed(L, g));

// Conditions (affichées sur la fiche du navire).
export const canLine = (ship) => (ship.crew || 0) > 0 && crewMaxed(ship);
export const canCaptain = (ship) => (ship.crew || 0) === BRISCARD_LEVEL;
export const lineWhy = (ship) => (canLine(ship) ? null : (ship.crew || 0) === 0
  ? 'Il faut un équipage confirmé ou mieux (onglet Équipage), avec l\'expérience au maximum (six points).'
  : 'Il faut un équipage à l\'expérience maximale : les six points gagnés en mer.');
export const captainWhy = (ship) => (canCaptain(ship) ? null
  : 'Il faut un équipage de vieux briscards : la spécialité Vieux briscards au niveau 3 (onglet Équipage).');

// Sous ordres et en route (pas en train d'appeler le joueur).
export const onOrders = (ship) => !!ship.orders && !ship.orders.calling;
// Attend les ordres du joueur : à quai, libre, et pas confié à une ligne ou au capitaine.
export const waitsForOrders = (ship) => ship.status === 'port' && !ship.busyWhat && !ship.plan && !onOrders(ship);

export function captainFeeDay(state, ship) {
  const company = state.companies[ship.owner];
  const T = SHIP_TYPES[ship.type];
  return ORDERS.captainFee * eco.crewDayCost(T, company.flag, ORDERS.captainLevel) / T.crew; // un homme, pas tout l'équipage
}

// ---------- Les risques d'un trajet, vus par l'ordre (règle 1) ----------
// Une liste de marqueurs : ceux présents quand le joueur donne l'ordre sont acceptés ; un nouveau fait appeler.
function routeFlags(state, ctx, ship, from, to) {
  const company = state.companies[ship.owner];
  const out = [];
  const closed = ctx.closedCanals(state, ship);
  const route = ctx.route(from, to, closed);
  const P = piracyNow(state);
  for (const z of piracyAlong(route, P)) out.push(`pirates:${z.zone.id}${P.k[z.zone.id] > 1 ? ':boost' : ''}`); // une vague est un risque nouveau : l'ordre fait appeler
  if (eco.isEmbargoedPort(to) || eco.isEmbargoedPort(from)) out.push('embargo');
  if (grudgeAt(state, company, to)) out.push('gang');
  if (vendettaOf(state, company, to)) out.push('vendetta');
  if (hullRisk(ship, to)) out.push('single-hull');
  if (certRisk(ship, to)) out.push('fake-cert');
  if (papersRisk(state, ship, to)) out.push('papers');
  return out;
}
const FLAG_TEXT = {
  pirates: 'une zone de pirates sur la route', embargo: 'un pays sous embargo',
  gang: 'un gang qui vous en veut à destination', vendetta: 'la vendetta de la Mafia à destination', 'single-hull': 'un contrôle des pétroliers à simple coque',
  'fake-cert': 'un contrôle des certificats d\'inspection', papers: 'un contrôle des papiers réécrits',
  ice: 'les glaces à l\'arrivée', worn: 'un navire usé dans un port exigeant',
};
const flagText = (f) => FLAG_TEXT[f.split(':')[0]] || f;

// ---------- Donner, suspendre, reprendre ----------
// Ligne régulière entre le port actuel (ou de départ) et la destination. trade : la marchandise de la ligne,
// achetée au départ (bien, quantité), ou null pour une ligne de contrats.
export function setLine(state, ctx, shipId, { from, to, speed, trade = null }) {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship) return { ok: false, msg: 'Navire introuvable.' };
  if (!canLine(ship)) return { ok: false, msg: lineWhy(ship) };
  if (!from || !to || from === to) return { ok: false, msg: 'Une ligne relie deux ports différents.' };
  const accepted = [...new Set([...routeFlags(state, ctx, ship, from, to), ...routeFlags(state, ctx, ship, to, from)])];
  ship.orders = { kind: 'line', a: from, b: to, speed, trade: trade ? { at: from, good: trade.good, qty: trade.qty } : null, accepted, calling: null, since: state.t, seaOrder: orderOf(state) };
  shipLog(state, ship, `Ligne régulière ${portName(from)} ⇄ ${portName(to)}`);
  return { ok: true };
}
export function setCaptain(state, shipId, limits) {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship) return { ok: false, msg: 'Navire introuvable.' };
  if (!canCaptain(ship)) return { ok: false, msg: captainWhy(ship) };
  const was = ship.orders?.kind === 'captain';
  ship.orders = { kind: 'captain', limits: { ...ORDERS.limits, ...limits }, calling: null, since: state.t, seaOrder: orderOf(state) };
  ship.captainLimits = ship.orders.limits; // retrouvées la prochaine fois qu'on lui confie le navire
  if (!was) shipLog(state, ship, 'Le capitaine choisit désormais lui-même ses chargements');
  return { ok: true };
}
// Relancer après un appel (le joueur a réglé le problème, ou veut réessayer).
export function resumeOrders(state, shipId) {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship?.orders) return { ok: false, msg: 'Aucun ordre permanent.' };
  if (ship.orders.kind === 'line' && !canLine(ship)) return { ok: false, msg: lineWhy(ship) };
  if (ship.orders.kind === 'captain' && !canCaptain(ship)) return { ok: false, msg: captainWhy(ship) };
  ship.orders.calling = null;
  ship.orders.idleSince = null;
  ship.orders.next = 0;
  return { ok: true };
}
// Ce que coûte de reprendre la main maintenant (affiché avant de confirmer).
export const takeBackCost = (ship) => (ship.orders?.kind === 'captain' && !ship.orders.calling ? 'briscard' : null);
// Reprendre la main : gratuit pour une ligne, ou quand le capitaine vous a appelé ; sinon le vieux
// briscard quitte le navire (un point de la spécialité, l'expérience redescend d'un palier).
export function takeBack(state, shipId) {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship?.orders) return { ok: true, lost: false };
  const lost = takeBackCost(ship) === 'briscard' && loseBriscardPoint(ship);
  shipLog(state, ship, lost ? 'Vous reprenez la main sans que le capitaine vous ait appelé : le vieux briscard quitte le navire'
    : ship.orders.kind === 'line' ? 'Fin de la ligne régulière' : 'Vous reprenez la main');
  ship.orders = null;
  return { ok: true, lost };
}

// ---------- Une heure : les navires sous ordres qui sont libres agissent ----------
// say(kind, ship, text) : la notification au joueur (game.js) ; kind 'idle' arrête le temps (pause auto).
export function ordersHour(state, ctx, ship, say) {
  const o = ship.orders;
  if (!o || o.calling || ship.status !== 'port' || ship.busyWhat || ship.plan) return;
  if (ship.hijacked || ship.seized || ship.dark) return;
  if (o.next && o.next > state.t) return;
  const call = (reason) => {
    o.calling = reason;
    o.next = 0;
    shipLog(state, ship, `Appel du capitaine : ${reason}`);
    say('idle', ship, `Le ${ship.name} vous appelle : ${reason}.`);
  };
  if (o.kind === 'line') lineStep(state, ctx, ship, o, call);
  else if (o.kind === 'captain') captainStep(state, ctx, ship, o, call);
}

// Partir, en s'assurant de pouvoir payer le plein (sinon il appelle).
function sail(state, ctx, ship, to, speed, call) {
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const p = act.planVoyage(state, ctx, ship, to, speed);
  if (p.error) { call(p.error.replace(/\.$/, '').toLowerCase()); return false; }
  const fuel = Math.max(0, Math.min(tankOf(ship), p.needFuel * 1.12) - ship.fuel) * eco.fuelPrice(state, ship.port, ship);
  if (fuel > company.cash) { call('pas de quoi payer le plein'); return false; }
  const r = act.depart(state, ctx, ship.id, to, speed, true);
  if (!r.ok) { call(r.msg.replace(/\.$/, '').toLowerCase()); return false; }
  return true;
}

// Passer au chantier s'il y en a un ici et que l'état le demande. Renvoie true si le navire y reste.
function repairHere(state, ship, below, call) {
  const company = state.companies[ship.owner];
  const age = eco.ageYears(state, ship);
  if (ship.condition >= Math.max(below, inspectionThreshold(age) + 6) || PORTS[ship.port].repair < 1) return false;
  const rc = eco.repairCost(state, ship, ship.port, ORDERS.repairTo);
  if (!rc || rc.points <= 5) return false;
  if (rc.cost > company.cash) { call(`pas de quoi payer les réparations (${money(rc.cost)})`); return true; }
  return act.repair(state, ship.id, ORDERS.repairTo).ok;
}

// Visite du chantier (sim/survey.js) : faite dès qu'elle est ouverte, au chantier d'ici (son prix est annoncé trois
// mois avant). La grande refonte de fin de vie revient au joueur (refondre ou vendre) : il appelle un mois avant.
// Renvoie true si le navire reste (au chantier, ou en appel).
function surveyHere(state, ship, call) {
  if (!surveyOpen(state, ship)) return false;
  if (refitDue(ship)) {
    if (surveyDaysLeft(state, ship) > SURVEY.sail) return false;
    call(`grande refonte de fin de vie due le ${formatDate(ship.surveyDue)} : refondre ou vendre, à vous de choisir`);
    return true;
  }
  const q = surveyQuote(state, ship);
  if (!q) return false;
  if (q.cost > state.companies[ship.owner].cash) { call(`pas de quoi payer l'inspection au chantier (${money(q.cost)})`); return true; }
  return act.survey(state, ship.id).ok;
}
// La visite presse (un mois ou moins, ou en retard) : il faut un chantier.
const surveyPressing = (state, ship) => surveyOpen(state, ship) && (surveyLate(state, ship) || surveyDaysLeft(state, ship) <= SURVEY.sail);

// Un risque nouveau, absent quand l'ordre a été donné ? (règle 1)
function newRisk(state, ctx, ship, to, accepted) {
  const flags = routeFlags(state, ctx, ship, ship.port, to);
  const age = eco.ageYears(state, ship);
  if (ship.condition < inspectionThreshold(age) && isStrict(to)) flags.push('worn');
  const p = act.planVoyage(state, ctx, ship, to, SHIP_TYPES[ship.type].speed);
  if (p.iceRisk > 0) flags.push('ice');
  return flags.find((f) => !accepted.includes(f)) || null;
}

// ---------- Ligne régulière ----------
function lineStep(state, ctx, ship, o, call) {
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const here = ship.port;
  if (!canLine(ship)) { call('l\'équipage ne remplit plus les conditions de la ligne'); return; }
  const other = here === o.a ? o.b : here === o.b ? o.a : null;
  if (!other) { call(`le navire n'est à aucun des deux ports de la ligne (${portName(o.a)}, ${portName(o.b)})`); return; }
  // Marchandise louche à bord : jamais vendue sous ordres (règle n° 1 : le risque se décide à la main).
  if (ship.cargo?.dubious) { call('marchandise louche à bord : à vous de choisir où la vendre'); return; }
  // Marchandise de la ligne à bord : on la vend ici (le navire décharge, puis reprend la ligne).
  if (ship.cargo && !ship.cargo.contractId) {
    if (here === o.trade?.at) { if (!sail(state, ctx, ship, other, o.speed, call)) return; return; } // achetée ici, départ raté : on repart
    const r = act.sellCargo(state, ctx, ship.id);
    if (!r.ok) call(r.msg.replace(/\.$/, '').toLowerCase());
    return;
  }
  if (ship.cargo?.contractId) { // contrat à bord, départ raté (carburant) : on repart
    const c = contractById(state, ship.cargo.contractId);
    if (c) sail(state, ctx, ship, c.to, o.speed, call); else call('contrat introuvable');
    return;
  }
  // Entretien aux bouts de la ligne.
  if (repairHere(state, ship, ORDERS.repairBelow, call)) return;
  if (surveyHere(state, ship, call)) return;
  if (surveyPressing(state, ship)) { // pas de chantier ici (sinon la visite serait faite) : celui de l'autre bout
    if (!surveyQuote(state, ship, other)) { call(`inspection au chantier due le ${formatDate(ship.surveyDue)} et aucun chantier aux deux bouts de la ligne`); return; }
    if (surveyLate(state, ship)) { sail(state, ctx, ship, other, o.speed, call); return; } // en retard, personne ne le charge : à vide
  }
  if (ship.condition < ORDERS.callWorn && PORTS[o.a].repair < 1 && PORTS[o.b].repair < 1) { call(`état ${Math.round(ship.condition)} % et aucun chantier aux deux bouts de la ligne`); return; }
  const risk = newRisk(state, ctx, ship, other, o.accepted);
  if (risk) { call(`nouveau risque sur la route de ${portName(other)} : ${flagText(risk)}`); return; }
  const back = tripCost(state, ctx, { ...ship, port: other, cargo: null }, here);
  // Ce que paie la ligne : contrats pour l'autre bout, ou la marchandise de la ligne.
  const options = [];
  for (const c of state.contracts) {
    if (c.from !== here || c.to !== other || c.takenBy !== null || c.special) continue; // une mission spéciale (sim/seajobs.js) : au patron de choisir
    if (act.checkContract(state, ctx, ship, c)) continue;
    const loadH = eco.handlingHours(here, c.hold, c.qty, ship.type) + eco.handlingHours(other, c.hold, c.qty, ship.type);
    const trip = tripCost(state, ctx, ship, other, loadH);
    if (!trip || state.t + (trip.days + 1) * D > c.deadline) continue;
    const pay = c.pay * shipperK(company, c) * winterPayK(company, c) * contractK(state, company.id, c) * foulK(state, company, c); // records et haut fait (sim/perks.js)
    options.push({ kind: 'contract', c, profit: pay - trip.cost });
  }
  if (o.trade && o.trade.at === here) {
    const g = o.trade.good, hold = eco.holdFor(ship.type, g);
    const unit = eco.buyPrice(state, here, g);
    const budget = company.cash - tankOf(ship) * eco.fuelPrice(state, here, ship) - 100000; // comptant, en gardant de quoi faire le plein
    const qty = Math.floor(Math.min(o.trade.qty, shipDwt(ship), buyableStock(state, here, g, company), Math.max(0, budget) / (unit * 1.05)) / 100) * 100;
    if (hold && qty >= o.trade.qty * 0.4) {
      const loadH = eco.handlingHours(here, hold, qty, ship.type) + eco.handlingHours(other, hold, qty, ship.type);
      const trip = tripCost(state, ctx, ship, other, loadH);
      if (trip) {
        const buy = act.quoteBuy(state, ship, g, qty).total;
        const sell = quoteSellAt(state, other, g, qty, trip.days, ship.id).total - qty * eco.HANDLING_COST[hold];
        options.push({ kind: 'trade', qty, profit: sell - buy - trip.cost - (back ? back.cost : 0) - partnerCut(state, company, other, sell - buy) }); // la part du gang (sim/mafia.js PARTNER)
      }
    }
  }
  options.sort((x, y) => y.profit - x.profit);
  const best = options[0];
  if (best && best.profit > 0) {
    o.idleSince = null;
    if (best.kind === 'contract') {
      const p = act.planVoyage(state, ctx, ship, other, o.speed);
      const fuel = p.error ? 0 : Math.max(0, Math.min(tankOf(ship), p.needFuel * 1.12) - ship.fuel) * eco.fuelPrice(state, here, ship);
      if (fuel > company.cash) { call('pas de quoi payer le plein'); return; }
      const r = act.acceptContract(state, ctx, ship.id, best.c.id, { speed: o.speed, autoRefuel: true });
      if (!r.ok) call(r.msg.replace(/\.$/, '').toLowerCase());
    } else {
      const r = act.buyCargo(state, ctx, ship.id, o.trade.good, best.qty, null);
      if (!r.ok) { call(r.msg.replace(/\.$/, '').toLowerCase()); return; }
      sail(state, ctx, ship, other, o.speed, call);
    }
    return;
  }
  if (best && best.kind === 'trade') { call(`la marge de la ligne passe sous zéro (${money(best.profit)} par aller-retour)`); return; }
  // Rien à charger ici : repartir à vide si l'autre bout a de quoi charger (la marchandise de la ligne, ou un contrat pour ici).
  const waiting = (o.trade && o.trade.at === other) || state.contracts.some((c) => c.from === other && c.to === here && c.takenBy === null && !c.special
    && !act.checkContract(state, ctx, { ...ship, port: other, cargo: null }, c));
  if (waiting) { o.idleSince = null; sail(state, ctx, ship, other, o.speed, call); return; }
  o.idleSince ??= state.t;
  if (state.t - o.idleSince > ORDERS.lineWaitDays * D) { call(`aucun chargement sur la ligne depuis ${ORDERS.lineWaitDays} jours`); return; }
  o.next = state.t + ORDERS.recheckH;
}

// ---------- Capitaine à la barre ----------
function captainStep(state, ctx, ship, o, call) {
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const here = ship.port;
  const L = o.limits;
  if (!canCaptain(ship)) { call('le vieux briscard a quitté le navire : le capitaine ne choisit plus seul'); return; }
  // Ce que le joueur a exclu, et ce qu'un capitaine prudent ne fait jamais (glaces : tripCost les écarte).
  const routeOk = (to, trip) => {
    if (trip.days > L.maxDays) return false;
    if (!L.embargo && (eco.isEmbargoedPort(to) || eco.isEmbargoedPort(here))) return false;
    if (papersRisk(state, ship, to) && papersActive(state, ship).t > o.since) return false; // papiers refaits après l'ordre : risque jamais vu (règle 1)
    // Ordre des mers plus bas (pirates) ou plus haut (amendes d'embargo) que le jour de l'ordre : un risque jamais vu (règle 1).
    if (sanctionRisk(state, ship, to) && orderK(state, 'sanction') > orderK(state, 'sanction', o.seaOrder ?? ORDER.rest)) return false;
    const P = piracyNow(state), zones = trip.plan.route ? piracyAlong(trip.plan.route, P) : [];
    if (!L.pirates && zones.length) return false;
    if (zones.length && orderK(state, 'pirates') > orderK(state, 'pirates', o.seaOrder ?? ORDER.rest)) return false;
    // Vague de piraterie, zone réveillée depuis l'ordre ou pirates autour d'un port sans aide : un risque jamais vu (règle 1).
    if (zones.some((z) => z.zone.port || (P.k[z.zone.id] || 1) > 1 || (z.zone.wake != null && (o.seaOrder ?? ORDER.rest) >= z.zone.wake))) return false;
    if (ship.condition < inspectionThreshold(eco.ageYears(state, ship)) && isStrict(to)) return false; // détention possible
    if (vendettaOf(state, company, to)) return false; // déchargé, cales vides, il y sauterait
    return true;
  };
  const goodOk = (g) => goodAllowed(L, g);
  // Contrat à bord, départ raté (carburant) : on repart.
  if (ship.cargo?.contractId) {
    const c = contractById(state, ship.cargo.contractId);
    if (c) sail(state, ctx, ship, c.to, T.speed, call); else call('contrat introuvable');
    return;
  }
  // Entretien : le chantier d'ici, sinon le plus proche si le navire est très usé.
  if (repairHere(state, ship, L.repairBelow, call)) return;
  // Marchandise à bord : vendre ici, ou là où elle se vend mieux (une marchandise louche : à vous de choisir).
  if (ship.cargo?.dubious) { call('marchandise louche à bord : à vous de choisir où la vendre'); return; }
  if (ship.cargo) {
    const best = bestOutlet(state, ctx, ship, { avoidEmbargo: !L.embargo, skip: (p, trip) => !routeOk(p, trip) });
    if (best.port !== here) { if (sail(state, ctx, ship, best.port, T.speed, call)) carryCargo(ship, here); return; }
    const r = act.sellCargo(state, ctx, ship.id);
    if (!r.ok) call(r.msg.replace(/\.$/, '').toLowerCase());
    return;
  }
  if (surveyHere(state, ship, call)) return;
  if (surveyPressing(state, ship)) {
    let best = null;
    for (const p of PORT_IDS) {
      if (p === here || !surveyQuote(state, ship, p) || !eco.fitsPort(p, ship) || strictRisk(ship, p)) continue;
      const trip = tripCost(state, ctx, ship, p);
      if (!trip || !routeOk(p, trip)) continue;
      if (!best || trip.days < best.days) best = { p, days: trip.days };
    }
    if (best) { sail(state, ctx, ship, best.p, T.speed, call); return; }
    call(`inspection au chantier due le ${formatDate(ship.surveyDue)} et aucun chantier à portée dans vos limites`);
    return;
  }
  if (ship.condition < 52 && PORTS[here].repair < 2) {
    let best = null;
    for (const p of PORT_IDS) {
      if (p === here || PORTS[p].repair < 2 || !eco.fitsPort(p, ship) || strictRisk(ship, p)) continue;
      const trip = tripCost(state, ctx, ship, p);
      if (!trip || !routeOk(p, trip)) continue;
      if (!best || trip.days < best.days) best = { p, days: trip.days };
    }
    if (best) { sail(state, ctx, ship, best.p, T.speed, call); return; }
    call(`état ${Math.round(ship.condition)} % et aucun chantier à portée dans vos limites`);
    return;
  }
  // Les chargements, sans erreur d'estimation, sans prêt, dans les limites ; at : un navire à quai ailleurs (la recherche
  // autour de lui). goods : seulement ces marchandises ; tradeBudget 0 : contrats seulement.
  if (nothingAllowed(state, ship, L)) { call('vos limites lui interdisent tout ce que ce navire peut transporter'); return; }
  const reserve = tankOf(ship) * eco.fuelPrice(state, here, ship) + eco.fixedDayCost(T, company.flag, 'active', 0, ship.crew) * 30 + 300000;
  const budget = Math.min(L.trade, (company.cash - reserve) * 0.8);
  const look = (at, goods = null, tradeBudget = budget) => jobOptions(state, ctx, at, {
    costNoise: (v) => v, saleNoise: () => 1, avoidEmbargo: !L.embargo, virtuous: false, finance: false, tradeBudget, goods, noJobs: true,
    skip: (kind, g, to, trip) => !goodOk(g) || !routeOk(to, trip),
  });
  // Chercher du travail autour (choix du propriétaire, 2026-12-21) : chaque port à portée à vide (L.search jours de mer,
  // dans les limites) pèse par son meilleur chargement, le trajet à vide compté en coût et en jours. Un contrat compte
  // s'il est encore là à l'arrivée et livrable à temps ; jamais retourner à vide d'où il vient.
  const around = (goods, tradeBudget) => {
    if (!L.search) return null;
    const open = new Set();
    for (const c of state.contracts) if (c.takenBy === null && c.from !== here && eco.holdFor(ship.type, c.good) && (!goods || goods.includes(c.good))) open.add(c.from);
    if (goods && tradeBudget > 0) for (const p of PORT_IDS) if (goods.some((g) => PORTS[p].exp[g])) open.add(p);
    let best = null;
    for (const p of open) {
      if (p === o.cameFrom || !eco.fitsPort(p, ship) || strictRisk(ship, p) || grudgeAt(state, company, p) || vendettaOf(state, company, p)) continue;
      const empty = tripCost(state, ctx, ship, p);
      if (!empty || empty.days > L.search || !routeOk(p, empty)) continue;
      const arrive = state.t + empty.days * D;
      for (const x of look({ ...ship, port: p }, goods, tradeBudget)) {
        if (x.kind === 'contract' && (x.c.expires <= arrive || arrive + (x.days + 1) * D > x.c.deadline)) continue;
        const profit = x.profit - empty.cost, perDay = profit / Math.max(1, empty.days + x.days);
        if (profit > 0 && (!best || perDay > best.perDay)) best = { port: p, job: x, perDay };
      }
    }
    return best;
  };
  const take = (best) => {
    o.idleSince = null; o.cameFrom = null;
    if (best.kind === 'contract') {
      const p = act.planVoyage(state, ctx, ship, best.c.to, T.speed);
      const fuel = p.error ? 0 : Math.max(0, Math.min(tankOf(ship), p.needFuel * 1.12) - ship.fuel) * eco.fuelPrice(state, here, ship);
      if (fuel > company.cash) { call('pas de quoi payer le plein'); return; }
      const r = act.acceptContract(state, ctx, ship.id, best.c.id, { speed: T.speed, autoRefuel: true });
      if (!r.ok) call(r.msg.replace(/\.$/, '').toLowerCase());
    } else {
      const r = act.buyCargo(state, ctx, ship.id, best.good, best.qty, null);
      if (!r.ok) { call(r.msg.replace(/\.$/, '').toLowerCase()); return; }
      sail(state, ctx, ship, best.to, T.speed, call);
    }
  };
  const go = (b) => {
    o.idleSince = null; o.cameFrom = here;
    const x = b.job, g = GOODS[x.kind === 'contract' ? x.c.good : x.good].name.toLowerCase();
    if (sail(state, ctx, ship, b.port, T.speed, call)) shipLog(state, ship, `Le capitaine part à vide chercher du travail à ${portName(b.port)} (${g} pour ${portName(x.to)})`);
  };
  const goodOf = (x) => (x.kind === 'contract' ? x.c.good : x.good);
  const fav = L.favour && goodOk(L.favour) ? L.favour : null;
  const options = look(ship);
  // 1. La marchandise préférée, ici puis à portée ; 2. le meilleur chargement d'ici ; 3. rien ne paie ici : le meilleur à portée.
  const favHere = fav && options.find((x) => goodOf(x) === fav && x.profit > 0);
  if (favHere) { take(favHere); return; }
  const favAway = fav && around([fav], budget);
  if (favAway) { go(favAway); return; }
  if (options[0]?.profit > 0) { take(options[0]); return; }
  const away = around(null, 0);
  if (away) { go(away); return; }
  o.idleSince ??= state.t;
  if (state.t - o.idleSince > ORDERS.callDays * D) {
    call(L.search ? `rien ne paie ici ni à moins de ${L.search} jours de mer à vide, dans vos limites, depuis ${ORDERS.callDays} jours`
      : `rien ne convient dans vos limites depuis ${ORDERS.callDays} jours`);
    return;
  }
  o.next = state.t + ORDERS.recheckH;
}

// Honoraires du capitaine à la barre, chaque jour (même quand il attend : il reste à bord).
export function ordersDaily(state, ship, company) {
  if (ship.orders && !company.human) { ship.orders = null; return; } // navire passé à une IA (rachat) : ses ordres s'arrêtent
  if (ship.orders?.kind !== 'captain' || ship.status === 'laidup') return;
  book(state, company, -captainFeeDay(state, ship), 'equipage', ship);
}
