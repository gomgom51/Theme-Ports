// Ordres permanents des joueurs : la ligne régulière (↻) et le capitaine à la barre (🧭).
// Choix du propriétaire : l'automatisation se mérite et se paie.
//  - Ligne régulière : formation avancée ou mieux, expérience au maximum (les six points). Le navire fait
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
import { GOODS, OIL_GOODS, goodName } from '../data/goods.js';
import * as eco from './economy.js';
import * as act from './actions.js';
import { shipLog, portName, contractById, book } from './core.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { money, pctOf } from './format.js';
import { crewMaxed, BRISCARD_LEVEL, loseBriscardPoint } from './crew.js';
import { inspectionThreshold, isStrict, strictRisk } from './incidents.js';
import { surveyOpen, surveyLate, surveyDaysLeft, surveyQuote, refitDue } from './survey.js';
import { piracyAlong, piracyNow } from './piracy.js';
import { grudgeAt, vendettaOf } from './dark.js';
import { partnerCut } from './mafia.js';
import { papersActive, papersRisk, sanctionRisk } from './shady.js';
import { orderK, orderOf, orderBand, ORDER } from './order.js';
import { isPolluting } from './pollution.js';
import { shipperK } from './clients.js';
import { foulK } from './payments.js';
import { contractK, farePay } from './perks.js';
import { winterPayK } from './home.js';
import { quoteSellAt, buyableStock, priceSwing } from './trade.js';
import { jobOptions, bestOutlet, carryCargo, tripCost } from './ai.js';
import { routeFlags, flagText, newRisk } from './routeflags.js';
import { LEADS, workLead, noCargoEver } from './worklead.js';
import { shipDwt, tankOf, goodOpen } from './tech.js';

const D = HOURS_PER_DAY;

export const ORDERS = {
  repairBelow: 60, // ligne : passer au chantier (à l'un des deux bouts) sous cet état, %
  repairTo: 92, // état visé par les réparations
  callWorn: 45, // ligne : trop usé et aucun chantier aux deux bouts : il appelle
  lineWaitDays: 3, // ligne : aucun chargement depuis tant de jours : il appelle
  // Capitaine à la barre : honoraires par jour = captainFee fois le salaire d'un seul marin du niveau captainLevel (formation d'élite).
  // Choix du propriétaire : « il fait le travail du patron », mais la somme reste marginale face à ce que rapporte le navire.
  captainFee: 3,
  captainLevel: 2,
  callDays: 5, // capitaine à la barre : rien ne convient depuis tant de jours : il appelle
  recheckH: 12, // heures avant de réessayer quand rien ne convient
  // Ce qu'il peut mettre dans un achat, quelle que soit la limite du joueur : tradeShare de l'argent qui reste une fois mis de côté
  // le plein, keepDays jours de frais du navire et keepCash $. Jamais de prêt.
  tradeShare: 0.8,
  keepDays: 30,
  keepCash: 300000,
  // search : jours de mer à vide jusqu'où il va chercher du travail quand rien ne paie ici (0 : il attend ; sim/worklead.js) ;
  // 15 au départ : « Yes 15 as default » (choix du propriétaire, 2026-12-31 ; avant, 7) ;
  // favour : la marchandise préférée, prise dès qu'elle rapporte, ici ou à portée (choix du propriétaire, 2026-12-21).
  limits: { pirates: false, embargo: false, polluting: false, oil: false, maxDays: 30, trade: 2e6, repairBelow: 65, search: 15, favour: null },
};
export const MAX_DAYS_CHOICES = [10, 20, 30, 45, 60]; // voyage le plus long, en jours
// Sans limite : seule la réserve ci-dessus l'arrête (choix du propriétaire, 2026-12-31 : à 10 M$, dix modèles sur vingt-deux ne pouvaient
// jamais remplir assez leurs cales pour acheter). Un nombre, pas Infinity : il se sauvegarde.
export const NO_LIMIT = Number.MAX_SAFE_INTEGER;
export const TRADE_CHOICES = [0, 1e6, 2e6, 5e6, 10e6, NO_LIMIT]; // négoce au comptant, jusqu'à cette somme
export const REPAIR_CHOICES = [55, 60, 65, 70, 75]; // passer au chantier sous cet état, %
export const SEARCH_CHOICES = [0, 3, 7, 15, 30]; // jours de mer à vide pour chercher du travail
// Les marchandises que ce navire peut porter aujourd'hui (celles de l'avenir une fois arrivées) : le choix de la
// marchandise préférée du capitaine.
export const favourChoices = (state, ship) => Object.keys(GOODS).filter((g) => eco.holdFor(ship.type, g) && (!GOODS[g].future || goodOpen(state, g)));
// La limite qui touche une marchandise : le pétrole, ou une autre cargaison polluante (engrais, produits chimiques).
const limitOf = (g) => (OIL_GOODS.includes(g) ? 'oil' : isPolluting(g) ? 'polluting' : null);
export const goodAllowed = (L, g) => !limitOf(g) || L[limitOf(g)];
// Les limites du capitaine lui laissent-elles quelque chose à transporter ?
export const nothingAllowed = (state, ship, L) => !favourChoices(state, ship).some((g) => goodAllowed(L, g));
// Les marchandises que chaque limite touche sur ce navire ; aucune quand il ne porte rien d'autre : la refuser le laisserait à quai.
export function captainAsks(state, ship) {
  const all = favourChoices(state, ship), of = (k) => all.filter((g) => limitOf(g) === k);
  return Object.fromEntries(['polluting', 'oil'].map((k) => [k, of(k).length < all.length ? of(k) : []]));
}
// Les limites de départ de la fenêtre : celles d'avant, sinon celles du jeu. La cargaison de tous les jours du navire est permise
// d'office quand les limites du jeu ne lui laisseraient rien : le pétrole d'un pétrolier, les produits chimiques d'un chimiquier.
export function captainLimits(state, ship) {
  const mine = ship.orders?.kind === 'captain' ? ship.orders.limits : ship.captainLimits, L = { ...ORDERS.limits, ...mine };
  const daily = favourChoices(state, ship).filter((g) => !GOODS[g].future), asks = captainAsks(state, ship);
  if (!daily.some((g) => goodAllowed(L, g)) && (!mine || !(asks.oil.length + asks.polluting.length))) L[daily.some((g) => limitOf(g) === 'polluting') ? 'polluting' : 'oil'] = true;
  return L;
}

// Conditions (affichées sur la fiche du navire).
export const canLine = (ship) => (ship.crew || 0) > 0 && crewMaxed(ship);
export const canCaptain = (ship) => (ship.crew || 0) === BRISCARD_LEVEL;
export const lineWhy = (ship) => (canLine(ship) ? null : (ship.crew || 0) === 0
  ? 'Il faut la formation avancée ou mieux (onglet Équipage), avec l\'expérience au maximum (six points).'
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

// Cap moral : le plus bas et le plus haut niveaux que le joueur a acceptés pour ce navire (le jour de l'ordre, puis chaque fois
// qu'il a dit oui à un appel). Le capitaine compare des paliers, ceux qui sont annoncés à tous (sim/order.js, orderBand) : la
// jauge bouge un peu chaque jour, et la comparer au point près lui faisait refuser presque tout.
const seaSeen = (o) => o.seen || [o.seaOrder ?? ORDER.rest, o.seaOrder ?? ORDER.rest];

// ---------- Donner, suspendre, reprendre ----------
// Ligne régulière entre le port actuel (ou de départ) et la destination. trade : la marchandise de la ligne,
// achetée au départ (bien, quantité), ou null pour une ligne de contrats.
export function setLine(state, ctx, shipId, { from, to, speed, trade = null }) {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship) return { ok: false, msg: 'Navire introuvable.' };
  if (!canLine(ship)) return { ok: false, msg: lineWhy(ship) };
  if (!from || !to || from === to) return { ok: false, msg: 'Une ligne relie deux ports différents.' };
  const accepted = [...new Set([...routeFlags(state, ctx, ship, from, to), ...routeFlags(state, ctx, ship, to, from)])];
  ship.orders = { kind: 'line', a: from, b: to, speed, trade: trade ? { at: from, good: trade.good, qty: trade.qty } : null, accepted, calling: null, asks: null, since: state.t, seaOrder: orderOf(state), seen: null, steady: 0 };
  shipLog(state, ship, `Ligne régulière ${portName(from)} ⇄ ${portName(to)}`);
  return { ok: true };
}
export function setCaptain(state, shipId, limits) {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship) return { ok: false, msg: 'Navire introuvable.' };
  if (!canCaptain(ship)) return { ok: false, msg: captainWhy(ship) };
  const was = ship.orders?.kind === 'captain';
  ship.orders = { kind: 'captain', limits: { ...ORDERS.limits, ...limits }, calling: null, asks: null, empties: 0, since: state.t, seaOrder: orderOf(state), seen: null };
  ship.captainLimits = ship.orders.limits; // retrouvées la prochaine fois qu'on lui confie le navire
  if (!was) shipLog(state, ship, 'Le capitaine choisit désormais lui-même ses chargements');
  return { ok: true };
}
// Relancer après un appel (le joueur a réglé le problème, ou veut réessayer). Un appel pour un risque nouveau (o.asks) : relancer,
// c'est l'accepter, et ce risque-là seulement ; il ne le redemande plus.
export function resumeOrders(state, shipId) {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship?.orders) return { ok: false, msg: 'Aucun ordre permanent.' };
  if (ship.orders.kind === 'line' && !canLine(ship)) return { ok: false, msg: lineWhy(ship) };
  if (ship.orders.kind === 'captain' && !canCaptain(ship)) return { ok: false, msg: captainWhy(ship) };
  const o = ship.orders;
  if (o.asks === 'compass') { const v = orderOf(state), [low, high] = seaSeen(o); o.seen = [Math.min(low, v), Math.max(high, v)]; }
  if (o.asks === 'papers') o.since = state.t;
  if (o.asks === 'shaken') o.steady = eco.shakenOf(state, o.trade?.good)?.until ?? 0; // la marchandise de la ligne, jusqu'à la fin de sa crise
  o.asks = null;
  o.calling = null;
  o.idleSince = null;
  o.empties = 0;
  o.next = 0;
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
  shipLog(state, ship, lost ? 'Vous reprenez la main sans que le capitaine ait appelé : le vieux briscard quitte le navire'
    : ship.orders.kind === 'line' ? 'Fin de la ligne régulière' : 'Vous reprenez la main');
  ship.orders = null;
  return { ok: true, lost };
}

// ---------- Une heure : les navires sous ordres qui sont libres agissent ----------
// say(kind, ship, text) : la notification au joueur (game.js) ; kind 'idle' arrête le temps (pause auto).
// Une ligne qui a appelé attend « Relancer ». Le capitaine, lui, cherche toujours (choix du propriétaire, 2026-12-31) : dès qu'un chargement
// paie, il repart et l'appel s'efface ; sinon l'appel reste, sans nouvelle notification, seule sa raison suit.
export function ordersHour(state, ctx, ship, say) {
  const o = ship.orders;
  if (!o || (o.calling && o.kind !== 'captain')) return;
  if (o.calling && ship.status === 'sea') { o.calling = null; o.asks = null; o.idleSince = null; o.next = 0; } // vous lui avez trouvé un contrat : il reprend au bout
  if (ship.status !== 'port' || ship.busyWhat || ship.plan) return;
  if (ship.hijacked || ship.seized || ship.dark) return;
  if (o.next && o.next > state.t) return;
  const { calling: was, asks: asked } = o;
  if (was && ship.cargo) return; // cette cargaison a posé le problème, ou vous l'avez achetée : elle attend votre décision
  const call = (reason) => {
    o.calling = reason;
    o.next = was ? state.t + ORDERS.recheckH : 0;
    if (was) return;
    shipLog(state, ship, `Appel du capitaine : ${reason}`);
    say('idle', ship, `Le ${ship.name} vous appelle : ${reason}.`);
  };
  if (o.kind === 'line') { lineStep(state, ctx, ship, o, call); return; }
  if (o.kind !== 'captain') return;
  o.calling = null; o.asks = null;
  captainStep(state, ctx, ship, o, call, !!was);
  if (was && !o.calling && ship.status === 'port' && !ship.busyWhat && !ship.plan && !ship.cargo) { o.calling = was; o.asks = asked; o.next = state.t + ORDERS.recheckH; }
}

// Partir, en s'assurant de pouvoir payer le plein (sinon il appelle).
function sail(state, ctx, ship, to, speed, call) {
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const p = act.planVoyage(state, ctx, ship, to, speed);
  if (p.error) { call(p.error.replace(/\.$/, '').toLowerCase()); return false; }
  const fuel = Math.max(0, Math.min(tankOf(ship), p.needFuel * 1.12) - ship.fuel) * eco.fuelPrice(state, ship.port, ship);
  if (fuel > act.fuelPurse(state, company)) { call('pas de quoi payer le plein'); return false; }
  const r = act.depart(state, ctx, ship.id, to, speed, true);
  if (!r.ok) { call(r.msg.replace(/\.$/, '').toLowerCase()); return false; }
  return true;
}

// Passer au chantier s'il y en a un ici et que l'état le demande. Renvoie true si le navire y reste.
function repairNeed(state, ship, below) { // ce qu'il y ferait réparer, ou null s'il n'en a pas besoin (ou pas de chantier)
  if (ship.condition >= Math.max(below, inspectionThreshold(eco.ageYears(state, ship)) + 6) || PORTS[ship.port].repair < 1) return null;
  const rc = eco.repairCost(state, ship, ship.port, ORDERS.repairTo);
  return rc && rc.points > 5 ? rc : null;
}
function repairHere(state, ship, below, call) {
  const company = state.companies[ship.owner], rc = repairNeed(state, ship, below);
  if (!rc) return false;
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
    if (c.from !== here || c.to !== other || c.takenBy !== null || c.special || c.sealed) continue; // une mission spéciale (sim/seajobs.js), la cargaison confidentielle : au patron de choisir
    if (act.checkContract(state, ctx, ship, c)) continue;
    const loadH = eco.handlingHours(here, c.hold, c.qty, ship.type) + eco.handlingHours(other, c.hold, c.qty, ship.type);
    const trip = tripCost(state, ctx, ship, other, loadH);
    if (!trip || state.t + (trip.days + 1) * D > c.deadline) continue;
    const pay = farePay(state, company.id, c) * shipperK(company, c) * winterPayK(company, c) * contractK(state, company.id, c) * foulK(state, company, c); // records et haut fait (sim/perks.js)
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
        const sell = quoteSellAt(state, other, g, qty, trip.days, ship.id, undefined, act.grainDeal(state, ctx, ship, other, { good: g, qty, hold, cost: buy })).total - qty * eco.HANDLING_COST[hold];
        options.push({ kind: 'trade', qty, days: trip.days, profit: sell - buy - trip.cost - (back ? back.cost : 0) - partnerCut(state, company, other, sell - buy) }); // la part du gang (sim/mafia.js PARTNER)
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
      if (fuel > act.fuelPurse(state, company)) { call('pas de quoi payer le plein'); return; }
      const r = act.acceptContract(state, ctx, ship.id, best.c.id, { speed: o.speed, autoRefuel: true });
      if (!r.ok) call(r.msg.replace(/\.$/, '').toLowerCase());
    } else {
      // Un prix devenu instable (une crise du monde, sim/economy.js SHAKEN) : il n'achète pas sans votre accord (règle n° 1).
      const g = o.trade.good, wild = eco.shakenOf(state, g);
      if (wild && !(o.steady >= wild.until)) {
        o.asks = 'shaken';
        call(`${goodName(g)} à prix instable jusqu'au ${formatDate(wild.until, true)} (±${pctOf(priceSwing(state, g, best.days))} d'ici ${portName(other)}) ; la ligne ne l'achète pas sans votre accord`);
        return;
      }
      const r = act.buyCargo(state, ctx, ship.id, g, best.qty, null);
      if (!r.ok) { call(r.msg.replace(/\.$/, '').toLowerCase()); return; }
      sail(state, ctx, ship, other, o.speed, call);
    }
    return;
  }
  if (best && best.kind === 'trade') { call(`la marge de la ligne passe sous zéro (${money(best.profit)} par aller-retour)`); return; }
  // Rien à charger ici : repartir à vide si l'autre bout a de quoi charger (la marchandise de la ligne, ou un contrat pour ici).
  const waiting = (o.trade && o.trade.at === other) || state.contracts.some((c) => c.from === other && c.to === here && c.takenBy === null && !c.special && !c.sealed
    && !act.checkContract(state, ctx, { ...ship, port: other, cargo: null }, c));
  if (waiting) { o.idleSince = null; sail(state, ctx, ship, other, o.speed, call); return; }
  o.idleSince ??= state.t;
  if (state.t - o.idleSince > ORDERS.lineWaitDays * D) { call(`aucun chargement sur la ligne depuis ${ORDERS.lineWaitDays} jours`); return; }
  o.next = state.t + ORDERS.recheckH;
}

// ---------- Capitaine à la barre ----------
// Ce qui lui fait laisser un chargement, dit au joueur quand il l'appelle ; ASKS : les risques apparus depuis l'ordre, que
// « Accepter ce risque » règle (resumeOrders).
const WHY = {
  embargo: 'le pays est sous embargo', pirates: 'il faut passer par les pirates', wave: 'une vague de pirates frappe la route', vendetta: 'la Mafia l\'y attend',
  worn: 'ce port exigeant retiendrait un navire aussi usé', oil: 'c\'est du pétrole', polluting: 'c\'est une cargaison polluante',
  shaken: 'son prix est instable', // une crise du monde (sim/economy.js SHAKEN) : il n'achète jamais seul une marchandise à prix instable
};
const ASKS = { papers: 'papers', compassPirates: 'compass', compassFine: 'compass' };
// Ce qu'il voit du port où il est, avec les limites de son ordre (o) : les trajets qu'il refuse, les chargements d'ici et d'autour, son
// choix, et ce que ses limites lui font laisser. Rien ne bouge : la fenêtre du capitaine s'en sert aussi (captainPreview).
function captainEyes(state, ctx, ship, o) {
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const here = ship.port;
  const L = o.limits;
  // Ce que le joueur a exclu, et ce qu'un capitaine prudent ne fait jamais (glaces : tripCost les écarte).
  // Pourquoi il refuse un trajet (la clé de WHY), ou null s'il l'accepte. En dernier, les risques apparus depuis l'ordre
  // (ASKS) : le joueur ne les a jamais vus (règle 1), c'est à lui de dire oui ou non.
  const [low, high] = seaSeen(o), sea = orderOf(state);
  const refuse = (to, days, route) => {
    if (days > L.maxDays) return 'long';
    if (!L.embargo && (eco.isEmbargoedPort(to) || eco.isEmbargoedPort(here))) return 'embargo';
    const P = piracyNow(state), zones = route ? piracyAlong(route, P) : [];
    if (!L.pirates && zones.length) return 'pirates';
    // Vague de piraterie (elle grossit une zone, ou en réveille une que le cap moral laisse dormir) ou pirates autour d'un port sans aide.
    if (zones.some((z) => z.zone.port || (P.k[z.zone.id] || 1) > 1 || (z.zone.wake != null && sea >= z.zone.wake))) return 'wave';
    if (ship.condition < inspectionThreshold(eco.ageYears(state, ship)) && isStrict(to)) return 'worn'; // détention possible
    if (vendettaOf(state, company, to)) return 'vendetta'; // déchargé, cales vides, il y sauterait
    if (papersRisk(state, ship, to) && papersActive(state, ship).t > o.since) return 'papers'; // papiers refaits après l'ordre
    if (zones.length && orderBand(sea) < orderBand(low)) return 'compassPirates'; // cap moral un palier plus bas : plus d'attaques
    if (sanctionRisk(state, ship, to) && orderBand(sea) > orderBand(high)) return 'compassFine'; // un palier plus haut : plus d'amendes d'embargo
    return null;
  };
  const routeOk = (to, trip) => !refuse(to, trip.days, trip.plan.route);
  const goodOk = (g) => goodAllowed(L, g);
  // Les chargements, sans erreur d'estimation, sans prêt, dans les limites ; at : un navire à quai ailleurs (la recherche
  // autour de lui). goods : seulement ces marchandises ; tradeBudget 0 : contrats seulement.
  const reserve = tankOf(ship) * eco.fuelPrice(state, here, ship) + eco.fixedDayCost(T, company.flag, 'active', 0, ship.crew) * ORDERS.keepDays + ORDERS.keepCash;
  const purse = Math.max(0, (company.cash - reserve) * ORDERS.tradeShare), budget = Math.min(L.trade, purse);
  // loose : sans ses limites, pour dire au joueur ce qu'il laisse à quai (refused).
  const look = (at, goods = null, tradeBudget = budget, loose = false) => jobOptions(state, ctx, at, {
    costNoise: (v) => v, saleNoise: () => 1, avoidEmbargo: !L.embargo && !loose, virtuous: false, finance: false, tradeBudget, goods, noJobs: true,
    skip: loose ? null : (kind, g, to, trip) => !goodOk(g) || !routeOk(to, trip) || (kind === 'trade' && !!eco.shakenOf(state, g)),
  });
  // Chercher du travail autour (choix du propriétaire, 2026-12-21) : chaque port à portée à vide (L.search jours de mer,
  // dans les limites) pèse par son meilleur chargement, le trajet à vide compté en coût et en jours. Un contrat compte
  // s'il est encore là à l'arrivée et livrable à temps ; jamais retourner à vide d'où il vient.
  const reach = (goods, tradeBudget, loose = false) => {
    const out = [], open = new Map(); // port → la dernière heure où un contrat l'y attend (un achat : toujours)
    if (!L.search) return out;
    for (const c of state.contracts) if (c.takenBy === null && c.from !== here && eco.holdFor(ship.type, c.good) && (!goods || goods.includes(c.good))) open.set(c.from, Math.max(open.get(c.from) || 0, c.expires));
    if (goods && tradeBudget > 0) for (const p of PORT_IDS) if (goods.some((g) => PORTS[p].exp[g])) open.set(p, Infinity);
    for (const [p, until] of open) {
      if (p === o.cameFrom || !eco.fitsPort(p, ship) || strictRisk(ship, p) || grudgeAt(state, company, p) || vendettaOf(state, company, p)) continue;
      const empty = tripCost(state, ctx, ship, p);
      if (!empty || empty.days > L.search || (!loose && !routeOk(p, empty))) continue;
      const arrive = state.t + empty.days * D;
      if (until <= arrive) continue;
      for (const x of look({ ...ship, port: p }, goods, tradeBudget, loose)) {
        if (x.kind === 'contract' && (x.c.expires <= arrive || arrive + (x.days + 1) * D > x.c.deadline)) continue;
        const profit = x.profit - empty.cost;
        if (profit > 0) out.push({ port: p, job: x, empty, profit, perDay: profit / Math.max(1, empty.days + x.days) });
      }
    }
    return out.sort((a, b) => b.perDay - a.perDay);
  };
  const around = (goods, tradeBudget) => reach(goods, tradeBudget)[0] || null;
  // Ce qu'il laisse à quai : ce qui rapporterait sans ses limites, ici d'abord, puis à portée ; le meilleur en tête, avec sa
  // raison (why) et le port où elle joue (at).
  const refused = () => {
    const within = look(ship); // un achat qu'il pourrait faire en entier dans ses limites n'est pas refusé
    const stop = (from, x) => {
      const g = goodOf(x), route = act.planVoyage(state, ctx, { ...ship, port: from, cargo: null }, x.to, T.speed).route;
      if (!goodOk(g)) return OIL_GOODS.includes(g) && !L.oil ? 'oil' : 'polluting';
      return refuse(x.to, x.days, route) || (x.kind === 'trade' && eco.shakenOf(state, g) ? 'shaken' : null) || (x.kind === 'trade' && !within.some((w) => w.good === x.good && w.to === x.to && w.qty >= x.qty) ? 'trade' : null);
    };
    const list = look(ship, null, purse, true).filter((x) => x.profit > 0)
      .map((x) => ({ from: here, job: x, profit: x.profit, at: x.to, why: stop(here, x) }));
    for (const { port, job, profit, empty } of reach(null, 0, true)) {
      const leg = refuse(port, empty.days, empty.plan.route);
      list.push({ from: port, job, profit, empty, at: leg ? port : job.to, why: leg || stop(port, job) });
    }
    return list.filter((r) => r.why);
  };
  // 1. La marchandise préférée, ici puis à portée ; 2. le meilleur chargement d'ici ; 3. rien ne paie ici : le meilleur à portée.
  // { job } : pris ici ; { away } : il part à vide le chercher ; null : rien ne paie.
  const choose = () => {
    const fav = L.favour && goodOk(L.favour) ? L.favour : null, options = look(ship);
    const favHere = fav && options.find((x) => goodOf(x) === fav && x.profit > 0);
    if (favHere) return { job: favHere };
    const favAway = fav && around([fav], budget);
    if (favAway) return { away: favAway };
    if (options[0]?.profit > 0) return { job: options[0] };
    const away = around(null, 0);
    return away ? { away } : null;
  };
  // Rien à prendre, ni ici ni à portée : le port qui a d'ordinaire du travail pour lui (sim/worklead.js). Il garde keepCash en caisse.
  const nextLead = () => (L.search ? workLead(state, ctx, ship, { look, refuse, goodOk }, { max: L.search, cameFrom: o.cameFrom, cash: company.cash - ORDERS.keepCash }) : null);
  // Hors de ses limites, pour le dire au joueur quand il l'appelle.
  const farLead = () => workLead(state, ctx, ship, { look, refuse, goodOk }, { max: Infinity, cameFrom: o.cameFrom, loose: true });
  return { routeOk, choose, refused, nextLead, farLead, purse, low, high, sea };
}
const goodOf = (x) => (x.kind === 'contract' ? x.c.good : x.good);

function captainStep(state, ctx, ship, o, call, again) {
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const here = ship.port;
  const L = o.limits;
  if (!canCaptain(ship)) { call('le vieux briscard a quitté le navire : le capitaine ne choisit plus seul'); return; }
  const { routeOk, choose, refused, nextLead, farLead, low, high, sea } = captainEyes(state, ctx, ship, o);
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
  if (nothingAllowed(state, ship, L)) { call('vos limites lui interdisent tout ce que ce navire peut transporter'); return; }
  const leftText = ({ from, job, profit }) => {
    const g = GOODS[goodOf(job)].name.toLowerCase();
    return from === here ? `${g} pour ${portName(job.to)} (${money(profit)} à gagner)` : `${g}, ${portName(from)} → ${portName(job.to)} (${money(profit)} à gagner)`;
  };
  const whyText = ({ job, why }) => {
    if (why === 'long') return `le voyage dure ${Math.ceil(job.days)} jours, ${L.maxDays} au plus`;
    if (why === 'trade') return L.trade ? `l'achat dépasse ${money(L.trade)}` : 'vous lui interdisez d\'acheter';
    if (why === 'shaken') { const w = eco.shakenOf(state, goodOf(job)); return w ? `son prix est instable jusqu'au ${formatDate(w.until, true)}` : WHY.shaken; }
    return WHY[why];
  };
  // Un risque apparu depuis l'ordre : la chance, le prix, la cause (règle 1).
  const askText = ({ at, why }) => {
    if (why === 'compassPirates') return `les pirates attaquent ${pctOf(orderK(state, 'pirates') / orderK(state, 'pirates', low) - 1)} plus souvent : le cap moral a baissé`;
    if (why === 'papers') { const R = papersRisk(state, ship, at); return `ses papiers ont été refaits : ${pctOf(R.odds)} de risque d'une amende de ${money(R.fine)} et de ${R.held} jours de retenue`; }
    const R = sanctionRisk(state, ship, at);
    return `le risque d'une amende d'embargo de ${money(R.fine)} passe de ${pctOf(sanctionRisk(state, ship, at, high).odds)} à ${pctOf(R.odds)} : le cap moral a monté`;
  };
  const take = (best) => {
    o.idleSince = null; o.cameFrom = null; o.empties = 0;
    if (best.kind === 'contract') {
      const p = act.planVoyage(state, ctx, ship, best.c.to, T.speed);
      const fuel = p.error ? 0 : Math.max(0, Math.min(tankOf(ship), p.needFuel * 1.12) - ship.fuel) * eco.fuelPrice(state, here, ship);
      if (fuel > act.fuelPurse(state, company)) { call('pas de quoi payer le plein'); return; }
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
    const x = b.job, g = GOODS[goodOf(x)].name.toLowerCase();
    if (sail(state, ctx, ship, b.port, T.speed, call)) shipLog(state, ship, `Le capitaine part à vide chercher du travail à ${portName(b.port)} (${g} pour ${portName(x.to)})`);
  };
  const pick = choose();
  if (pick?.job) { take(pick.job); return; }
  if (pick?.away) { go(pick.away); return; }
  o.idleSince ??= state.t;
  const idle = state.t - o.idleSince, late = idle > ORDERS.callDays * D, tired = (o.empties || 0) >= LEADS.trips;
  if (again && Math.floor(idle / ORDERS.recheckH) % 2) return; // il a déjà appelé : la suite, plus longue à calculer, une fois par jour
  // Seul un risque apparu depuis l'ordre l'arrête : il demande tout de suite, sans attendre callDays jours.
  const fresh = orderBand(sea) !== orderBand(low) || orderBand(sea) !== orderBand(high) || papersActive(state, ship)?.t > o.since;
  const left = late || fresh ? refused() : [];
  const ask = left.find((r) => ASKS[r.why]);
  if (ask) {
    o.asks = ASKS[ask.why];
    call(`un risque a changé depuis votre accord ; laissé à quai : ${leftText(ask)}, mais ${askText(ask)}`);
    return;
  }
  const lead = !tired && (idle >= LEADS.scoutDays * D || noCargoEver(here, ship.type)) ? nextLead() : null;
  if (lead) {
    o.idleSince = null; o.cameFrom = here; o.empties = (o.empties || 0) + 1;
    if (sail(state, ctx, ship, lead.port, T.speed, call)) shipLog(state, ship, `Le capitaine part à vide pour ${portName(lead.port)}, où il y a du travail (contrats pour ce navire : ${lead.can})`);
    return;
  }
  if (late) {
    const n = ORDERS.callDays;
    if (left.length) { call(`rien ne paie dans vos limites depuis ${n} jours ; laissé à quai : ${leftText(left[0])}, mais ${whyText(left[0])}`); return; }
    const far = farLead(), why = tired ? `rien ne paie depuis ${n} jours, après ${LEADS.trips} trajets à vide`
      : L.search ? `rien ne paie depuis ${n} jours, ici ou à moins de ${L.search} jours de mer à vide, même hors de vos limites` : `rien ne paie ici depuis ${n} jours, même hors de vos limites`;
    const stop = far && (WHY[far.why] || (L.search && far.cost > company.cash - ORDERS.keepCash ? `il garde ${money(ORDERS.keepCash)} en caisse` : null));
    call(!far ? why : stop ? `${why} ; du travail pour lui à ${portName(far.port)} (${Math.ceil(far.days)} j à vide), mais ${stop}`
      : `${why} ; du travail pour lui à ${portName(far.port)} (${Math.ceil(far.days)} j à vide)`);
    return;
  }
  o.next = state.t + ORDERS.recheckH;
}

// Ce qu'il ferait aujourd'hui avec ces limites, cales vides, au port où il est (en route : celui où il va), pour la fenêtre qui les règle.
// pick : ce qu'il prend ; left : ce qui rapporterait plus par jour, et que l'une de vos limites (why) lui fait laisser ; none : elles
// ne lui laissent rien à porter ; yard : il passe d'abord au chantier ; purse : ce qu'il peut mettre dans un achat ; lead : sans rien à
// prendre, le port où il irait à vide chercher du travail ; far : celui que l'une de vos limites (why) lui interdit, quand il n'a rien d'autre.
const byPlayer = ['pirates', 'embargo', 'oil', 'polluting', 'long', 'trade'];
export function captainPreview(state, ctx, ship, limits) {
  const port = ship.status === 'sea' ? ship.voyage?.to : ship.plan?.to || ship.port;
  if (!port) return null;
  const at = { ...ship, port, status: 'port', cargo: null, plan: null, voyage: null, busyWhat: null };
  const { choose, refused, nextLead, farLead, purse } = captainEyes(state, ctx, at, { limits, seaOrder: orderOf(state), since: state.t });
  const job = (x, from, empty, profit) => ({ good: goodOf(x), from, to: x.to, days: x.days + (empty?.days || 0), profit });
  const perDay = (x) => (x ? x.profit / Math.max(1, x.days) : 0);
  const got = choose(), pick = !got ? null : got.job ? job(got.job, port, null, got.job.profit) : job(got.away.job, got.away.port, got.away.empty, got.away.profit);
  const left = refused().filter((r) => byPlayer.includes(r.why)).map((r) => ({ ...job(r.job, r.from, r.empty, r.profit), why: r.why }))
    .sort((a, b) => perDay(b) - perDay(a)).find((x) => perDay(x) > perDay(pick)) || null;
  const none = nothingAllowed(state, ship, limits), lead = pick || none ? null : nextLead(), beyond = pick || none || lead || left ? null : farLead();
  const why = !beyond ? null : byPlayer.includes(beyond.why) ? beyond.why : !beyond.why && beyond.days > limits.search ? 'search' : null;
  return { port, pick, left, purse, none, lead, far: why && { ...beyond, why }, yard: !!repairNeed(state, at, limits.repairBelow) };
}

// Honoraires du capitaine à la barre, chaque jour (même quand il attend : il reste à bord).
export function ordersDaily(state, ship, company) {
  if (ship.orders && !company.human) { ship.orders = null; return; } // navire passé à une IA (rachat) : ses ordres s'arrêtent
  if (ship.orders?.kind !== 'captain' || ship.status === 'laidup') return;
  book(state, company, -captainFeeDay(state, ship), 'equipage', ship);
}
