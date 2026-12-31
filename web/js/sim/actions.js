// Actions des joueurs (et de l'IA). Chaque action renvoie { ok: true, ... }
// ou { ok: false, msg } avec un message lisible par le joueur.
import { HOME, winterKit, familyBlocked, familyDiscount, gradeBonus, nationalYard, nationalYards, perkVal, winterPayK, electricLead } from './home.js';
import { handlingDelay, closedWhy } from './hurricanes.js';
import { slowHours, wayBy } from './waypoints.js';
import { windKnots } from './sail.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { SHIP_TYPES, SHIP_CATEGORIES, CREW_LEVELS, SURVEY } from '../data/ships.js';
import { GOODS, isSealed, OIL_GOODS, HOLD_NEEDS } from '../data/goods.js';
import * as eco from './economy.js';
import {
  boxLeft, book, news, shipById, contractById, companyOf, creditRoom, borrowCost, heavyDebt, createShip, shipLog, takeCrew, portName, changeTrust, standing, removeShip, shipTrack, lastTrip, TRIPS_KEPT, changeVirtue, oilVirtueLoss, costStat, hasCargo,
} from './core.js';
import { boardHeld, forcedOn, heldWhy } from './pact.js';
import { LENT } from '../data/trident.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { CANAL_NAMES } from './context.js';
import { bannedUntil, hullBanned, hullBanUntil } from './pollution.js';
import { taintShip, isEmbargoed, taintActive, taintEnd } from './shady.js';
import { burnMod } from './equipment.js';
import { clientRefusal, imageFactor, trustedK, ABANDON, abandonFee, abandonGrudge } from './clients.js';
import { foulPlay } from './payments.js';
import { councilWait, sealedSigned } from './trident/mandate.js';
import { contractK, farePay, yardK as yardTimeK, newShipK, tenderPayK, closedPassReady, closedPassAt } from './perks.js';
import { lenderTerms, openLoan, settleLoan, loanCost, tenderShare, deliverTender, commitOnDeparture, financedShare, lotShare, takeLot, lotById, commitLot, buyableStock, DUBIOUS, dubiousById, dubiousRisk, dubiousSellable, aimCargo, tradeVerdict, VERDICT } from './trade.js';
import { skillHandling, wearAvg, rank, MAX_RANK, fuelDealOpen, fuelDealOn, crewGoal, startTraining } from './crew.js';
import { crewNext } from './crewmove.js';
import { realKnots, genNow, genPriceK, optsShare, optsDays, iceOptPrice, shipDwt, shipDraft, isElectric, tankOf, canCharge, rangeDays, optionOpen } from './tech.js';
import { BUILD_OPTIONS } from '../data/tech.js';
import { paintOf } from '../data/paints.js';
import { isSeasonal, iceOpen, iceRisk, escortFee, escortText, iceClass, forecastText, polarFree } from './ice.js';
import { onTradeSale, onDirty, onVoyageProfit, onStain, onTripPaid, onPortDeal } from './honours.js';
import { surveyOpen, surveyLate, surveyQuote, fakeQuote, refitDue, nextSurveyDue } from './survey.js';
import { DEADSHIP, SHADY_PORTS, gangName } from '../data/sanctions.js';
import { closedPort } from './shadow.js';
import { money, num, num1 } from './format.js';
import { orderOf } from './order.js';
import { piracyNow, guardQuote, piracyAlong, convoyOf } from './piracy.js';
import { dropWait, partnerQuote, onPartnerSale } from './mafia.js';
import { respectCut } from './lowrespect.js';
import { icebergShip } from '../data/eggs.js';
import { tridentUnload, tridentBought } from './trident.js';
import { agreedPrice, feedsGranary } from './trident/grainprice.js';
import { tourUnload } from './stunts.js';
import { farOpen } from './far.js';
import { say } from '../data/guest.js';
import { syncCondition, handlingK } from './defects.js';
import { leaderTook, leaderBought } from './leadersay.js';
import { forgetFate } from './fate.js';

// why : la raison, quand l'interface doit y réagir (« carburant-fonds » : pas de quoi payer le plein).
const fail = (msg, why = null) => ({ ok: false, msg, why });

// Chantiers navals : coefficient de prix et délai de livraison (jours), et la spécialité de chacun (choix du
// propriétaire, 2026-12-12 : « de petits avantages, à peu près équilibrés, pour choisir un chantier ») :
// free = une option de construction offerte (ni prix ni délai, hors de la cote : un cadeau, pas une plus-value) ;
// sooner / soonerTypes = ces modèles livrés tant plus tôt ; fullTank = livré soutes pleines ; wear = usure du
// navire construit là, pour toute sa vie (gardée sur le navire, ship.wearK).
export const YARDS = {
  shanghai: { factor: 0.92, days: 80, free: 'cales' },
  busan: { factor: 0.95, days: 75, sooner: 0.3, soonerTypes: ['gazier', 'methanier', 'petrolier_vlcc', 'petrolier_ulcc', 'vraquier_capesize', 'pc_geant'] },
  yokohama: { factor: 1.0, days: 80, free: 'eco' },
  singapour: { factor: 1.03, days: 90, free: 'moteur', fullTank: true },
  dubai: { factor: 1.05, days: 90, free: 'tirant' },
  rotterdam: { factor: 1.12, days: 100, wear: 0.8 },
};

export function notReady(ship) {
  if (!ship) return 'Navire introuvable.';
  if (ship.status === 'laidup') return 'Le navire est désarmé.';
  if (ship.status !== 'port') return 'Le navire n\'est pas au port.';
  if (ship.busyWhat) return `Le navire est occupé (${ship.busyWhat}).`;
  return null;
}

// Une grève bloque le chargement et le déchargement jusqu'à sa fin.
export function startBusy(state, ship, what, hours) {
  let start = state.t;
  if (what === 'chargement' || what === 'déchargement') {
    hours *= skillHandling(ship) * handlingK(ship, what); // logisticiens ; grues grippées, pompes usées (sim/defects.js)
    ({ start, hours } = handlingDelay(state, ship.port, hours)); // ouragan : port fermé, puis quais engorgés (sim/hurricanes.js)
  }
  let until = start + hours;
  const strike = state.strikes[ship.port];
  if (strike && strike > state.t && (what === 'chargement' || what === 'déchargement')) until = Math.max(strike, start) + hours;
  ship.busyWhat = what;
  ship.busyUntil = until;
}

// ---------- Carburant ----------
export function buyFuel(state, shipId, tonnes) {
  const ship = shipById(state, shipId);
  if (!ship || ship.status !== 'port') return fail('Le navire doit être au port pour faire le plein.');
  const company = companyOf(state, ship);
  const electric = isElectric(ship);
  const qty = Math.max(0, Math.min(tonnes, tankOf(ship) - ship.fuel));
  if (qty < 1) return fail(electric ? 'La batterie est déjà chargée.' : 'Les soutes sont déjà pleines.');
  const price = eco.fuelPrice(state, ship.port, ship);
  const cost = qty * price;
  if (cost > company.cash) return fail(`Il faut ${money(cost)} pour ce plein.`, 'carburant-fonds');
  book(state, company, -cost, 'carburant', ship);
  ship.fuel += qty;
  return { ok: true, qty, cost };
}

// Ravitaillement automatique à l'arrivée (navires de 2030 et après, sim/tech.js autoFuel) : le plein, sauf au-dessus du
// prix fixé par le joueur pour toute sa flotte (choix du propriétaire 2026-12-22 : « just add a limiter to a price for
// auto fuel »). company.autoFuel.fuel : le prix au plus, en $/t (null : à tout prix, 0 : jamais). company.autoFuel.elec, la
// recharge des navires électriques : null, 0, ou 'borne' (jamais au groupe électrogène des petits ports, trois fois plus
// cher). Au départ, la case du plein automatique achète toujours de quoi faire l'étape : aucun navire ne reste coincé.
export const AUTO_FUEL_CHOICES = [0, 400, 450, 500, 550, 600, 650, 700, 750, 800, 900, 1000];
export const autoFuelCap = (company, ship) => company.autoFuel?.[isElectric(ship) ? 'elec' : 'fuel'] ?? null;
export function setAutoFuel(state, companyId, electric, cap) {
  const company = state.companies[companyId];
  (company.autoFuel ??= { fuel: null, elec: null })[electric ? 'elec' : 'fuel'] = cap;
  return { ok: true };
}
export function autoRefuel(state, ship) {
  const cap = autoFuelCap(companyOf(state, ship), ship), price = eco.fuelPrice(state, ship.port, ship);
  const tooMuch = cap === 'borne' ? !canCharge(ship.port) : cap != null && price > cap;
  if (!tooMuch) return buyFuel(state, ship.id, tankOf(ship));
  if (cap && tankOf(ship) - ship.fuel >= 1) {
    shipLog(state, ship, cap === 'borne' ? `Pas de recharge à ${portName(ship.port)} : pas de borne ici.` : `Pas de plein à ${portName(ship.port)} : ${money(price)} la tonne, votre limite est à ${money(cap)}.`);
  }
  return { ok: true, qty: 0, cost: 0 };
}

// Plein automatique des mécaniciens experts (niveau 3) : la case de la pompe (ui/pump.js).
export function setFuelDeal(state, shipId, on) {
  const ship = shipById(state, shipId);
  if (!ship || !fuelDealOpen(ship)) return fail('Il faut des mécaniciens experts au niveau 3.');
  ship.fuelDeal = !!on;
  return { ok: true };
}

// ---------- Réparations ----------
// Navire retenu par les inspecteurs (ou qui le sera après son déchargement) : la remise en état qu'ils exigent est
// déjà payée et en cours (ship.repairJobs), mais le joueur peut demander plus au chantier du port sans attendre sa
// libération.
export const heldForRepair = (ship) => ship?.status === 'port' && (ship.busyWhat === 'détention' || !!ship.detention);
// Avaries déjà aux mains du chantier (immobilisation, réparation, refonte en cours) : jamais payées deux fois.
const inWork = (ship) => new Set((ship.repairJobs || []).map((j) => j.id));
// Le carnet tel qu'il sera après les travaux en cours, et l'état d'où part une nouvelle réparation.
function afterWork(ship) {
  const busy = inWork(ship);
  if (!busy.size) return ship;
  const view = { ...ship, defects: ship.defects.filter((e) => !busy.has(e.id)) };
  syncCondition(view);
  return view;
}
export const repairFrom = (ship) => afterWork(ship).condition;
// Devis au port du navire : jusqu'à `target` %, ou les avaries `ids` cochées au carnet. Retenu, le surplus coûte et
// dure autant qu'une réparation faite juste après la libération.
export const repairQuote = (state, ship, target, ids = null) => eco.repairCost(state, afterWork(ship), ship.port, target, ids);
export function repair(state, shipId, target, ids = null) {
  const ship = shipById(state, shipId);
  const held = heldForRepair(ship);
  const err = held ? null : notReady(ship);
  if (err) return fail(err);
  const rc = repairQuote(state, ship, target, ids);
  if (!rc) return fail(`Pas de chantier de réparation à ${portName(ship.port)}.`);
  if (!rc.jobs.length) return fail('Rien à réparer ici.');
  const company = companyOf(state, ship);
  if (rc.cost > company.cash) return fail(`Il faut ${money(rc.cost)} pour ces réparations.`);
  if (rc.cost) book(state, company, -rc.cost, 'reparations', ship);
  const from = Math.round(repairFrom(ship));
  ship.repairJobs = [...(ship.repairJobs || []), ...rc.jobs];
  if (held) {
    // Les travaux s'ajoutent à ceux des inspecteurs et la détention dure d'autant. Vendu en l'état, le navire se fait
    // rembourser la part non faite, celle-ci comprise (sellShip).
    ship.detentionCost = (ship.detentionCost || 0) + rc.cost;
    if (ship.detention) ship.detention.hours += rc.hours;
    else ship.busyUntil += rc.hours;
    shipLog(state, ship, `Réparations à ${portName(ship.port)} pendant la détention (${from} → ${rc.to} %)`);
    return { ok: true, ...rc };
  }
  startBusy(state, ship, 'réparation', rc.hours);
  shipLog(state, ship, !rc.warranty ? `Réparations à ${portName(ship.port)} (${from} → ${rc.to} %)` : `Réparations sous garantie à ${portName(ship.port)} (${from} → ${rc.to} %)`);
  return { ok: true, ...rc };
}

// ---------- Visite du chantier (sim/survey.js) ----------
// fake : certificat de complaisance, acheté dans un port d'un pays sous embargo (un jour, sans chantier).
export const LATE_SURVEY = 'Inspection au chantier en retard : les chargeurs refusent le navire.';
export function survey(state, shipId, { fake = false } = {}) {
  const ship = shipById(state, shipId);
  const err = notReady(ship);
  if (err) return fail(err);
  if (!surveyOpen(state, ship)) return fail(`La prochaine inspection se fait à partir du ${formatDate(ship.surveyDue - SURVEY.early * HOURS_PER_DAY)}.`);
  const q = fake ? fakeQuote(state, ship) : surveyQuote(state, ship);
  if (!q) return fail(fake ? 'Seuls les ports des pays sous embargo vendent ces certificats.'
    : refitDue(ship) ? `Une grande refonte demande un chantier moyen ou grand : pas à ${portName(ship.port)}.` : `Pas de chantier à ${portName(ship.port)}.`);
  const company = companyOf(state, ship);
  if (q.cost > company.cash) return fail(fake ? `Il faut ${money(q.cost)} pour ce certificat.` : q.refit ? `Il faut ${money(q.cost)} pour cette refonte.` : `Il faut ${money(q.cost)} pour cette inspection.`);
  book(state, company, -q.cost, 'reparations', ship);
  const due = ship.surveyDue;
  ship.surveyDue = nextSurveyDue(state, ship);
  if (fake) {
    ship.fakeCert = { t: state.t, port: ship.port, due, refit: q.refit };
    changeVirtue(company, SURVEY.fake.virtue, 'faux certificats');
    onDirty(state, company);
    startBusy(state, ship, 'inspection', q.hours);
    shipLog(state, ship, `Certificat de complaisance acheté à ${portName(ship.port)} (${money(q.cost)})`);
  } else {
    ship.fakeCert = null;
    if (q.jobs) ship.repairJobs = [...(ship.repairJobs || []), ...q.jobs];
    startBusy(state, ship, q.refit ? 'refonte' : 'inspection', q.hours);
    shipLog(state, ship, q.refit ? `Grande refonte à ${portName(ship.port)} (${money(q.cost)})` : `Inspection au chantier à ${portName(ship.port)} (${money(q.cost)})`);
  }
  return { ok: true, ...q };
}

// Côte fragile fermée aux pétroliers sans coque renforcée de la compagnie (sim/pollution.js) : la raison du refus.
const hullBanText = (company, port) => `Marée noire : ${portName(port)} refuse vos pétroliers sans coque renforcée jusqu'au ${formatDate(hullBanUntil(company, port))}.`;

// ---------- Préparation d'un voyage ----------
export function planVoyage(state, ctx, ship, to, speed) {
  const T = SHIP_TYPES[ship.type];
  const company = companyOf(state, ship);
  const from = ship.port;
  speed = Math.max(6, Math.min(T.maxSpeed, speed || T.speed));
  if (!from) return { error: 'Le navire n\'est pas au port.' };
  if (to === from) return { error: 'Le navire est déjà dans ce port.' };
  if (PORTS[to].far && (ship.dark || !farOpen(state, ship, to))) return { error: say('isleNo') }; // sim/far.js
  const drop = ship.dark?.drop && ship.dark.to === to; // largage au large d'un port fermé (sim/dark.js DROP) : le navire n'y entre pas
  if (!drop && !eco.fitsPort(to, ship)) {
    return { error: `Tirant d'eau trop important : ${shipDraft(ship)} m pour ${eco.portDraft(to, ship.type)} m maximum à ${portName(to)}.` };
  }
  if (bannedUntil(company, PORTS[to].flag) > state.t) {
    return { error: `${FLAGS[PORTS[to].flag].name} interdit ses ports à votre compagnie jusqu'au ${formatDate(bannedUntil(company, PORTS[to].flag))} (pollution).` };
  }
  // Liste noire : les pays qui appliquent les sanctions saisiraient le navire. Le méfait « Briseur d'embargo » y fait entrer un
  // navire tous les PERKS.passDays jours (sim/perks.js, choix du propriétaire 2026-12-20) ; le passage se prend au départ (launch).
  const closedPass = !drop && closedPort(company, to);
  if (closedPass && !closedPassReady(state, company)) {
    const at = closedPassAt(state, company);
    return { error: at != null ? `Liste noire : ${FLAGS[PORTS[to].flag].name} saisirait le navire à son arrivée. Prochain passage du « Briseur d'embargo » le ${formatDate(at)}.` : `Liste noire : ${FLAGS[PORTS[to].flag].name} saisirait le navire à son arrivée.` };
  }
  // Côte fragile fermée après une marée noire : la cargaison d'un contrat signé avant passe quand même.
  if (hullBanned(state, ship, to) && contractById(state, ship.cargo?.contractId)?.to !== to) return { error: hullBanText(company, to) };
  const stops = ship.stop?.port === to; // une escale pour le défi de l'été, cargaison à bord (sim/trident/stop.js)
  if (ship.cargo) {
    if (ship.cargo.contractId) {
      const c = contractById(state, ship.cargo.contractId);
      if (c && c.to !== to && !stops && !PORTS[to].far) return { error: `La cargaison est attendue à ${portName(c.to)}.` };
    } else if (!eco.portHandles(to, ship.cargo.hold) && !stops && !PORTS[to].far) {
      return { error: `${portName(to)} ne peut pas décharger cette cargaison.` };
    }
  }
  const closed = ctx.closedCanals(state, ship);
  // Distance et canaux depuis les tables pré-calculées ; le tracé n'est calculé que si on le demande.
  // Un point en mer choisi avec la destination (ship.via, sim/waypoints.js) : la route passe par lui.
  const via = ship.via?.to === to ? ship.via : null, way = via && wayBy(ctx, from, via, to, closed);
  if (via && !way) return { error: 'Aucun passage en mer par ce point.' };
  const info = way || ctx.distanceInfo(from, to, closed);
  if (!info) return { error: 'Aucune route maritime praticable.' };
  if (T.sail) speed = windKnots(way ? ctx.drawn(way) : ctx.route(from, to, closed)); // à la voile : le vent du trajet décide
  const route = { nm: info.nm, canals: info.canals };
  const seaDays = route.nm / (24 * realKnots(ship, speed)) + (via ? slowHours(via, realKnots(ship, speed)) / HOURS_PER_DAY : 0); // mécaniciens experts, moteurs rapides, avaries des machines
  const age = eco.ageYears(state, ship);
  // Largage : il repartira seul vers le port ouvert sans pouvoir faire le plein, le carburant de cette étape part avec.
  const more = drop ? ctx.distanceInfo(to, ship.dark.land, closed) : null;
  if (drop && !more) return { error: 'Aucune route maritime praticable.' };
  const needFuel = eco.burnPerDay(T, speed, age) * burnMod(ship) * (seaDays + (more ? more.nm / (24 * realKnots(ship, speed)) : 0)) * 1.08 + T.idleBurn;
  const est = eco.voyageEstimate(state, {
    typeId: ship.type, flag: company.flag, from, to, speed, nm: route.nm, canals: route.canals, age,
  });
  const res = {
    get route() { return way ? ctx.drawn(way) : ctx.route(from, to, closed); },
    way, // le tracé par un point choisi, ou null
    closedPass, // entre dans un port fermé par la liste noire, avec le passage du « Briseur d'embargo »
    speed, nm: route.nm, seaDays, needFuel, closed, canals: route.canals,
    fuelCost: needFuel * eco.fuelPrice(state, from, ship), fixed: est.fixed,
    fees: est.fees - eco.portFee(T, to) + (drop ? 0 : eco.shipPortFee(ship, to, state)), // droits réduits par des logisticiens au niveau 3, par un haut fait ou un record (sim/perks.js)
    eta: state.t + Math.ceil(seaDays * HOURS_PER_DAY),
  };
  // Glaces : arrivée dans un port saisonnier (risque qu'il soit pris, escorte alors obligatoire)
  // et départ d'un port pris (escorte d'un brise-glace, payée au départ).
  if (isSeasonal(to)) {
    const risk = iceRisk(state, to, res.eta, ship);
    if (risk > 0) { res.iceRisk = risk; res.iceFee = escortFee(ship); res.iceText = forecastText(state, to, ship); }
  }
  if (isSeasonal(from) && !iceOpen(state, from, state.t, ship)) res.escortOut = escortFee(ship);
  if (isElectric(ship)) electricLimits(ship, to, res);
  else if (needFuel > T.tank) {
    res.error = `Autonomie insuffisante : il faudrait ${Math.round(needFuel)} t de carburant pour ${T.tank} t de soutes. Réduisez la vitesse ou faites escale.`;
  }
  return res;
}

// Ce navire peut-il faire l'étape from → to d'une traite, cales vides, à sa vitesse de service ? La règle de
// l'onglet Contrats (« Hors de portée ») et de la carte du départ : tirant d'eau, autonomie, ports fermés.
export const legInReach = (state, ctx, ship, from, to) => !planVoyage(state, ctx, { ...ship, port: from, cargo: null, plan: null }, to, SHIP_TYPES[ship.type].speed).error;

// Ce que coûte un trajet planifié (planVoyage), en plus de ce qui se paie de toute façon à quai : carburant
// (au prix du port de départ), péages, frais de port à l'arrivée, escorte d'un brise-glace (départ d'un port pris,
// ou arrivée dans un port pris à coup sûr) et usure (réparations à venir). L'équipage et les frais fixes des jours
// de mer sont donnés à part (`fixed`) : ils tombent chaque jour, même à quai. Les mêmes postes que l'IA (ai.tripCost).
export function moveCost(state, ship, p) {
  const T = SHIP_TYPES[ship.type];
  const age = eco.ageYears(state, ship);
  const canals = p.canals.reduce((s, c) => s + eco.canalFee(T, c), 0);
  const escort = (p.escortOut || 0) + (p.iceRisk >= 1 ? p.iceFee : 0);
  const wear = eco.upkeepPerSeaDay(state, T, age) * p.seaDays * wearAvg(ship);
  const fuel = p.fuelCost, port = p.fees - canals;
  return { fuel, canals, port, escort, wear, total: fuel + canals + port + escort + wear,
    fixed: eco.fixedDayCost(T, companyOf(state, ship).flag, 'active', age, ship.crew) * p.seaDays };
}

// Le prix fixe que propose un port du grenier vide pour ce grain, $/t (sim/trident/grainprice.js) ; null : pas un de ces ports.
// Ce qu'il a coûté, la manutention des deux ports et le voyage à l'allure de service : vendu là, il ne laisse ni gain ni perte.
export function grainDeal(state, ctx, ship, to, { good, qty, hold, cost }) {
  if (!(qty > 0) || !ship.port || !feedsGranary(state, to, good)) return null;
  const T = SHIP_TYPES[ship.type], p = planVoyage(state, ctx, ship, to, T.speed);
  if (p.nm == null) return null;
  const days = p.seaDays + (eco.handlingHours(ship.port, hold, qty, ship.type) + eco.handlingHours(to, hold, qty, ship.type)) / HOURS_PER_DAY;
  const voyage = p.fuelCost + p.fees + eco.fixedDayCost(T, companyOf(state, ship).flag, 'active', eco.ageYears(state, ship), ship.crew) * days;
  return (cost + voyage) / qty + (eco.HANDLING_COST[hold] || 0);
}

// Navire électrique (sim/tech.js) : la batterie doit tenir l'étape. Sans borne de recharge (petits ports), un groupe
// électrogène loué recharge au triple du prix (eco.fuelPrice) : jamais bloqué, et le surcoût est dit avant le départ.
function electricLimits(ship, to, res) {
  if (res.needFuel <= tankOf(ship)) return;
  res.error = `Autonomie insuffisante : ${portName(to)} est à ${Math.round(res.seaDays)} jours de mer, la batterie en tient ${Math.floor(rangeDays(ship))}. Réduisez la vitesse ou faites escale.`;
}

// Le carburant à acheter au départ (tonnes) pour une étape qui en demande `need` : 12 % de marge, dans la limite des soutes ;
// et sa facture au port où il est.
export const fuelToBuy = (ship, need) => (need > ship.fuel ? Math.min(tankOf(ship), need * 1.12) - ship.fuel : 0);
export const fuelBill = (state, ship, need) => fuelToBuy(ship, need) * eco.fuelPrice(state, ship.port, ship);
// La caisse ne paie pas ce carburant. Rien à acheter : même une caisse dans le rouge ne retient pas le navire.
export const fuelTooDear = (state, ship, need) => { const bill = fuelBill(state, ship, need); return bill > 0 && bill > companyOf(state, ship).cash; };
// Le plus lent de la réglette, et l'allure la plus haute (pas de 0,5 nœud) à laquelle le navire rejoint `to` d'une traite,
// sous `speed` ; null si même la plus lente ne suffit pas. paid : et que la caisse paie le carburant qui manque. La
// consommation du trajet croît avec la vitesse : on monte jusqu'à l'échec.
export const speedMin = (T) => Math.max(6, Math.round(T.speed * 0.6));
export function topSpeed(state, ctx, ship, to, speed, paid = false) {
  let top = null;
  for (let v = speedMin(SHIP_TYPES[ship.type]); v < speed; v += 0.5) {
    const p = planVoyage(state, ctx, ship, to, v);
    if (p.error || (paid && fuelTooDear(state, ship, p.needFuel))) break;
    top = v;
  }
  return top;
}

function launch(state, ctx, ship, plan) {
  const T = SHIP_TYPES[ship.type];
  const company = companyOf(state, ship);
  const held = heldWhy(state, ship);
  if (held && !hasCargo(ship) && !ship.contraband) return fail(held); // mis en vente par le conseil, ou vendu de force (sim/pact.js) : il ne repart que pour livrer ce qu'il a à bord
  const shut = closedWhy(state, ship.port); // port fermé par un ouragan (sim/hurricanes.js)
  if (shut) return fail(shut);
  const p = planVoyage(state, ctx, ship, plan.to, plan.speed);
  if (p.error) return fail(p.error);
  // Mécaniciens experts au niveau 3, case cochée (sim/crew.js) : plein complet quand le fuel d'ici est une bonne
  // affaire face au prix attendu à l'arrivée (le seuil du conseil « bon plein », eco.FUEL_STEPS). Payé comptant :
  // sans assez d'argent, le plein automatique ordinaire prend le relais.
  if (fuelDealOn(ship) && !isElectric(ship) && ship.fuel < tankOf(ship) - 1
    && eco.fuelGap(state, ship.port, eco.fuelPriceAt(state, plan.to, p.seaDays)) >= eco.FUEL_STEPS[0]) {
    const r = buyFuel(state, ship.id, tankOf(ship) - ship.fuel);
    if (r.ok) shipLog(state, ship, `Plein complet à ${portName(ship.port)}, une bonne affaire selon vos mécaniciens : ${money(r.cost)}`);
  }
  if (ship.fuel < p.needFuel) {
    if (!plan.autoRefuel) return fail(isElectric(ship) ? 'Batterie insuffisante pour cette étape : rechargez avant de partir.' : `Carburant insuffisant : ${Math.round(p.needFuel)} t nécessaires, ${Math.round(ship.fuel)} t à bord.`);
    const r = buyFuel(state, ship.id, fuelToBuy(ship, p.needFuel));
    if (!r.ok || ship.fuel < p.needFuel) return fail(`Carburant insuffisant et pas assez d'argent pour faire le plein (${Math.round(p.needFuel)} t nécessaires).`, r.why === 'carburant-fonds' ? r.why : null);
  }
  const S = ship.stop, calls = S?.port === plan.to; // calls : il part pour une escale du défi, et repartira vers S.to (sim/trident/stop.js)
  let spared = 0; // ses péages déjà payés
  for (const c of p.canals) {
    const fee = eco.canalFee(T, c);
    if (S?.paid.includes(c)) { S.paid = S.paid.filter((x) => x !== c); spared += fee; continue; }
    book(state, company, -fee, 'ports', ship);
    shipLog(state, ship, `Péage du ${CANAL_NAMES[c]} : ${money(fee)}`);
  }
  if (p.closedPass) { // « Briseur d'embargo » : le passage du mois est pris
    company.closedPass = state.t;
    shipLog(state, ship, `Passage du « Briseur d'embargo » : entrée admise à ${portName(plan.to)} malgré la liste noire`);
  }
  if (p.escortOut != null) { // port pris par les glaces : un brise-glace ouvre le chenal
    if (p.escortOut) book(state, company, -p.escortOut, 'ports', ship);
    shipLog(state, ship, `Escorte d'un brise-glace pour sortir de ${portName(ship.port)} : ${escortText(ship, state, p.escortOut)}`);
    ship.iced = null;
  }
  // Gardes armés cochés pour ce départ (sim/piracy.js GUARDS) : payés ici, à bord jusqu'à l'arrivée ; sans pirates sur
  // la route, personne n'embarque et rien n'est payé.
  let guards = false;
  if (ship.guardsNext) {
    const q = guardQuote(p.route, p.speed, piracyNow(state, ship));
    if (q) {
      book(state, company, -q.price, 'equipage', ship);
      shipLog(state, ship, `Gardes armés embarqués pour ce voyage : ${money(q.price)}`);
      guards = true;
    }
    ship.guardsNext = false;
  }
  const convoy = convoyOf(ship);
  ship.voyage = {
    guards, // gardes armés à bord pour ce voyage (sim/piracy.js)
    from: ship.port, to: plan.to, speed: p.speed, closed: p.closed, progress: 0,
    departT: state.t, nm: p.nm, eta: p.eta, waitCanal: null, stalledUntil: 0, storms: [], startCond: Math.max(ship.condition, S?.cond || 0),
    seaOrder: orderOf(state), // ordre des mers du départ : pirates, amende d'embargo et inspection s'y tirent (sim/order.js, règle n° 1)
    pirates: piracyNow(state, ship), // zones réveillées et vagues de piraterie du départ (sim/piracy.js, règle n° 1)
    ...(convoy ? { convoyNm: piracyAlong(p.route, piracyNow(state, ship)).find((z) => z.zone.id === convoy.zone)?.nm || 0 } : {}), // convoi de danger : les milles où les pirates l'attendent
    ...(p.way ? { path: p.way.points, pathCanals: p.way.canals, spots: [{ ...ship.via, nm: p.way.at }] } : {}), // par un point choisi en mer (sim/waypoints.js)
    ...(polarFree(state, ship) ? { polar: true } : {}), // « Maître du Nord » au départ : le passage du Nord-Est reste libre jusqu'à l'arrivée
  };
  // Suivi du navire : un voyage de plus (sa recette s'inscrit à la livraison ou à la vente).
  const st = shipTrack(state, ship), ctr = ship.cargo?.contractId ? contractById(state, ship.cargo.contractId) : null;
  const cost = Math.round(p.fuelCost + p.fees - spared + (p.escortOut || 0)); // frais du voyage (record « Le coup de l'année »)
  const last = S ? lastTrip(state, ship) : null, same = last && last.d1 == null && last.rev == null && (ship.cargo || last.kind === 'lest') ? last : null; // parti d'une escale du défi : le même voyage continue
  if (same) { same.to = calls ? S.to : plan.to; same.nm += Math.round(p.nm); same.cost = (same.cost || 0) + cost; }
  else st.trips.push({
    from: ship.port, to: calls ? S.to : plan.to, d0: state.t, d1: null, nm: Math.round(p.nm),
    kind: ship.dark ? 'noir' : ctr ? (ctr.charity ? 'aide' : 'contrat') : ship.cargo ? 'negoce' : 'lest',
    good: ship.dark || isSealed(ship.cargo?.good) ? null : ship.cargo?.good || null, rev: null, cost, // la confidentielle ne compte pour aucune marchandise
    fill: ship.cargo ? Math.round((ship.cargo.qty / Math.max(1, shipDwt(ship))) * 100) / 100 : 0, // cale remplie (ce qui compte pour les records)
    qty: ship.cargo?.qty || 0, // tonnes à bord (record « Tout l'avenir à bord »)
    ...(ship.contraband ? { colis: true } : {}), // un colis discret caché à bord : pour les conseillers, un voyage qui rapporte
  });
  if (st.trips.length > TRIPS_KEPT) st.trips.shift();
  if (!same) st.n++;
  if (ship.cargo || ship.dark) st.nmL += p.nm; else st.nmB += p.nm;
  // Appel d'offres à destination, ou lot soldé choisi au départ : l'engagement s'annonce (sauf pour une escale, avant et après).
  if (!calls && !(same && plan.to === S.to)) { commitOnDeparture(state, ship, plan.to, p.eta); commitLot(state, ship, plan.to, p.eta); }
  if (ship.cargo && !ship.cargo.contractId) { // du grain pour le grenier vide : son prix se convient au départ
    const unit = grainDeal(state, ctx, ship, plan.to, ship.cargo);
    ship.cargo.fixed = unit == null ? null : { port: plan.to, unit };
  }
  if (company.human && !calls) aimCargo(state, ship, plan.to, (p.eta - state.t) / HOURS_PER_DAY); // négoce : le cours visé, pour le bilan à la vente
  // Pétrole : l'image d'un transporteur de pétrole se paie au départ, une fois par cargaison.
  if (ship.cargo && OIL_GOODS.includes(ship.cargo.good) && !ship.cargo.oilShame) {
    ship.cargo.oilShame = true;
    changeVirtue(company, -oilVirtueLoss(company), 'pétrole');
  }
  ship.via = null;
  forgetFate(state, ship, ship.port); // ce que Viktor Grom avait dit de l'arrivée ici ne vaut plus (sim/viktorcall.js)
  if (S && !calls) { if (S.errand?.port === plan.to) ship.errand = S.errand; ship.stop = null; } // reparti de son escale : la course cochée pour la suite revient
  if (ship.errand && ship.errand.port !== plan.to) ship.errand = null; // la course du défi (drapeau, fouille) était pour un autre port
  shipLog(state, ship, `Départ de ${portName(ship.port)} pour ${portName(plan.to)} (${Math.round(p.nm)} milles, ${p.speed} nœuds)`);
  ship.status = 'sea';
  ship.port = null;
  ship.plan = null;
  return { ok: true, plan: p };
}

// Appareiller tout de suite, ou dès la fin du chargement / des réparations.
export function depart(state, ctx, shipId, to, speed, autoRefuel = true) {
  const ship = shipById(state, shipId);
  if (!ship || ship.status !== 'port') return fail('Le navire n\'est pas au port.');
  const p = planVoyage(state, ctx, ship, to, speed);
  if (p.error) return fail(p.error);
  const plan = { to, speed: p.speed, autoRefuel };
  if (ship.busyWhat === 'contacts' || ship.busyWhat === 'planque') dropWait(state, ship); // appareiller arrête l'attente (sim/mafia.js)
  if (ship.busyWhat) {
    ship.plan = plan;
    const eta = p.eta + Math.max(0, (ship.busyUntil || state.t) - state.t);
    if (ship.stop?.port !== to) { commitOnDeparture(state, ship, to, eta); commitLot(state, ship, to, eta); } // s'engage dès la décision ; une escale du défi n'engage rien
    return { ok: true, queued: true, plan: p };
  }
  return launch(state, ctx, ship, plan);
}

// Appelé par la boucle de jeu quand un départ programmé peut partir.
export function runPlan(state, ctx, ship) {
  const plan = ship.plan;
  const r = launch(state, ctx, ship, plan);
  if (!r.ok) {
    ship.plan = null;
    shipLog(state, ship, `Départ annulé : ${r.msg}`);
  }
  return r;
}

// Changer de vitesse en mer (la consommation varie avec le cube de la vitesse).
export function setSpeed(state, shipId, speed) {
  const ship = shipById(state, shipId);
  if (!ship || ship.status !== 'sea') return fail('Le navire n\'est pas en mer.');
  const T = SHIP_TYPES[ship.type];
  if (T.sail) return fail('Le vent décide de sa vitesse.');
  ship.voyage.speed = Math.round(Math.max(6, Math.min(T.maxSpeed, speed)) * 2) / 2;
  return { ok: true, speed: ship.voyage.speed };
}

// Carburant nécessaire pour finir le voyage à une vitesse donnée.
export function fuelToFinish(state, ctx, ship, speed) {
  const route = ctx.shipRoute(ship);
  if (!route) return 0;
  const T = SHIP_TYPES[ship.type];
  const left = Math.max(0, route.nm - ship.voyage.progress);
  return eco.burnPerDay(T, speed, eco.ageYears(state, ship)) * burnMod(ship) * left / (24 * realKnots(ship, speed));
}

export function cancelPlan(state, shipId) {
  const ship = shipById(state, shipId);
  if (ship?.stop && ship.stop.port !== ship.port) { ship.errand = ship.stop.errand; ship.stop = null; } // l'escale du défi s'annule avec lui
  if (ship) ship.plan = null;
  return { ok: true };
}

// ---------- Contrats ----------
// Pourquoi ce navire ne peut pas prendre ce contrat : null (il peut), ou { k, text } ; k : la sorte d'empêchement (l'écran
// range et résume par sorte), text : une ligne, en mots simples, qui dit ce qui manque et combien (choix du propriétaire,
// 2026-12-22 : « the reason why you cannot take it in one line is huge in terms of ui »). Confiance trop basse : `need` et
// `have` en plus, pour la jauge. La confiance est regardée en dernier : k 'trust' veut dire que tout le reste convient.
export function contractBlock(state, ctx, ship, contract) {
  const T = SHIP_TYPES[ship.type];
  const company = companyOf(state, ship);
  const no = (k, text, more) => ({ k, text, ...more });
  if (!contract || contract.takenBy !== null) return no('gone', 'Ce contrat n\'est plus disponible.');
  if (contract.from !== ship.port) return no('gone', 'Le contrat part d\'un autre port.');
  const fam = familyBlocked(state, company, contract.from);
  if (fam) return no('closed', `Port familial de ${fam.name} : son plus grand concurrent n'y trouve aucun contrat.`);
  if (ship.cargo) return no('busy', 'Les cales ne sont pas vides.');
  if (ship.dark) return no('busy', 'Les cales sont occupées par la cargaison noire.');
  if (surveyLate(state, ship)) return no('busy', LATE_SURVEY);
  if (!eco.cargoOpen(contract, company.id)) {
    const who = state.companies[contract.reservedFor]?.name || 'une autre compagnie';
    return no('client', contract.council ? `Contrat du Conseil maritime, réservé à ${who}.` : `Cargaison de la marine, réservée à ${who}.`);
  }
  const hold = eco.holdFor(ship.type, contract.good), to = portName(contract.to);
  if (!hold) return no('hold', HOLD_NEEDS[GOODS[contract.good].holds[0]]);
  if (contract.minGen && (ship.gen || 0) < contract.minGen) return no('gen', `Réservé aux navires neufs de ${contract.minGen} ou plus récents.`);
  if (!contract.sealed && (!eco.portHandles(contract.from, hold) || !eco.portHandles(contract.to, hold))) return no('port', `${portName(eco.portHandles(contract.from, hold) ? contract.to : contract.from)} n'a pas de terminal pour cette cargaison.`);
  if (contract.qty > shipDwt(ship)) return no('size', `Trop lourd : ce navire porte ${num(shipDwt(ship))} t.`);
  if (bannedUntil(company, PORTS[contract.to].flag) > state.t) return no('closed', `${FLAGS[PORTS[contract.to].flag].name} interdit ses ports à votre compagnie (pollution).`);
  if (closedPort(company, contract.to)) return no('closed', `Liste noire : ${FLAGS[PORTS[contract.to].flag].name} saisirait le navire à son arrivée.`);
  const banned = [contract.from, contract.to].find((p) => hullBanned(state, ship, p));
  if (banned) return no('closed', hullBanText(company, banned));
  if (contract.minSpeed && T.maxSpeed < contract.minSpeed) return no('speed', `Trop lent : il faut ${num1(contract.minSpeed)} nœuds, ce navire en fait ${num1(T.maxSpeed)}.`);
  if (!eco.fitsPort(contract.to, ship)) return no('port', `${to} n'est pas assez profond pour ce navire.`);
  if (contract.ice && !iceClass(ship)) return no('port', `Les glaces arrivent à ${to} : il faut un navire de classe glace.`);
  // Navire électrique : l'étape doit tenir dans la batterie (à l'allure économique, 85 % de la vitesse de service).
  if (isElectric(ship)) {
    const p = planVoyage(state, ctx, { ...ship, port: contract.from, cargo: null, plan: null }, contract.to, T.speed * 0.85);
    if (p.error) return no('range', p.error);
  }
  // Cargaison d'État (sim/seajobs.js) : pas de navire marqué par un pays sous embargo.
  const stamp = contract.special?.kind === 'state' ? taintActive(state, ship) : null;
  if (stamp) return no('stamp', `L'État refuse ce navire : il porte le tampon d'un pays sous embargo jusqu'au ${formatDate(taintEnd(stamp))}.`);
  const refusal = clientRefusal(state, company, contract);
  if (refusal?.kind === 'rancune') return no('client', refusal.why === 'abandon'
    ? `${refusal.name} refuse vos navires depuis que vous avez abandonné sa cargaison (jusqu'au ${formatDate(refusal.until)}).`
    : `${refusal.name} ne travaille plus avec vous depuis que vous l'avez dénoncé (jusqu'au ${formatDate(refusal.until)}).`);
  if (refusal?.kind === 'reserve') return no('client', `${refusal.name} réserve ce contrat à son partenaire le plus fidèle jusqu'au ${formatDate(refusal.until)}.`);
  // Le réseau de l'ombre : dans les ports louches, on ne demande pas sa réputation à une compagnie de la liste noire.
  // Les chargeurs regardent la confiance (livrer, tenir parole), pas la vertu.
  if (!(company.blacklisted && SHADY_PORTS.includes(contract.from))) {
    const have = Math.floor(standing(company).confidence);
    if (refusal?.kind === 'exigence') return no('trust', `${refusal.name} veut une confiance de ${refusal.rep}, ou un partenaire fidèle. Vous avez ${have}.`, { need: refusal.rep, have });
    if (company.confidence < contract.minRep) return no('trust', `Ce chargeur veut une confiance de ${contract.minRep}. Vous avez ${have}.`, { need: contract.minRep, have });
  }
  if (contract.deadline <= state.t) return no('gone', 'Le délai est déjà dépassé.');
  const wait = contract.council ? councilWait(state, company.id) : null; // un seul contrat du Conseil à la fois (sim/trident/mandate.js)
  return wait ? no('council', wait) : null;
}
export const checkContract = (state, ctx, ship, contract) => contractBlock(state, ctx, ship, contract)?.text ?? null;

export function acceptContract(state, ctx, shipId, contractId, opts = {}) {
  const ship = shipById(state, shipId);
  const err = notReady(ship);
  if (err) return fail(err);
  const held = heldWhy(state, ship);
  if (held) return fail(held);
  const c = contractById(state, contractId);
  const why = checkContract(state, ctx, ship, c);
  if (why) return fail(why);
  const T = SHIP_TYPES[ship.type];
  const p = planVoyage(state, ctx, ship, c.to, opts.speed || T.speed);
  if (p.error) return fail(p.error);
  const hold = eco.holdFor(ship.type, c.good);
  c.takenBy = ship.id;
  onPortDeal(state, companyOf(state, ship), ship.port, ship); // « Toutes les escales » : un contrat signé ici
  c.takenAt = state.t; c.takenCo = ship.owner; // pour les cartes d'opportunité (« prise par … »)
  const leg = eco.legOf(c);
  if (leg) c.deadline = state.t + leg; // aide d'urgence, mission spéciale : le délai court à partir de la signature
  c.pay = farePay(state, ship.owner, c); // une aide d'urgence : rien, ou son voyage remboursé (« Main tendue »)
  // Chargeur soucieux de son image : le fret suit la vertu du transporteur (affiché avant).
  const img = imageFactor(companyOf(state, ship), c.client);
  if (img !== 1) { c.pay = Math.round((c.pay * img) / 1000) * 1000; c.imageK = img; }
  // Transporteur de confiance : dès 60 de réputation, tout chargeur paie un peu plus (affiché avant).
  const tk = trustedK(companyOf(state, ship), c);
  if (tk !== 1) { c.pay = Math.round((c.pay * tk) / 1000) * 1000; c.trustedK = tk; }
  // Port d'hiver : contrat depuis ou vers un port d'hiver mieux payé (affiché avant).
  const wk = winterPayK(companyOf(state, ship), c);
  if (wk !== 1) { c.pay = Math.round((c.pay * wk) / 1000) * 1000; c.winterK = wk; }
  // Records « Réglé comme une horloge » (tout contrat) et « Le coup de l'année » (affaires en or) : mieux payé (affiché avant).
  const hk = contractK(state, ship.owner, c);
  if (hk !== 1) c.pay = Math.round((c.pay * hk) / 1000) * 1000;
  // Ce que le chargeur prépare à l'encaissement se décide ici (sim/payments.js foulPlay).
  c.fate = foulPlay(state, companyOf(state, ship), c);
  // Affaire en or prise : les joueurs humains le savent (la concurrence se voit).
  if (c.golden) (state.queuedNotes ??= []).push({ kind: 'goldenTaken', contractId: c.id, by: ship.owner, text: `${companyOf(state, ship).name} a pris l'affaire en or de ${portName(c.from)} (${GOODS[c.good].name.toLowerCase()} pour ${portName(c.to)}).` });
  if (c.special) (state.queuedNotes ??= []).push({ kind: 'jobTaken', contractId: c.id, by: ship.owner, text: c.special.kind === 'convoy'
    ? `${companyOf(state, ship).name} a pris le convoi de danger de ${portName(c.from)} à ${portName(c.to)}.`
    : `${companyOf(state, ship).name} a pris la cargaison d'État de ${portName(c.from)} à ${portName(c.to)}.` });
  // Un joueur l'avait vue : le dirigeant qui la prend le lui dit (sim/leadersay.js).
  if (c.golden || c.special) {
    const port = portName(c.from), what = c.golden ? `L'affaire en or de ${port}` : c.special.kind === 'convoy' ? `Le convoi de danger de ${port}` : `La cargaison d'État de ${port}`;
    leaderTook(state, companyOf(state, ship), c.golden ? [`golden:${c.id}`] : [`convoy:${c.id}`, `state:${c.id}`], 'took', { what, port });
  }
  ship.cargo = { good: c.good, qty: c.qty, hold, contractId: c.id };
  if (c.sealed) sealedSigned(state, companyOf(state, ship), c); // la cargaison confidentielle du Conseil : une seule fois
  if (c.special) ship.cargo.special = { kind: c.special.kind, zone: c.special.zone || null, to: c.to, t: state.t, hit: false }; // convoi de danger ou cargaison d'État : son risque voyage avec elle
  if (c.embargo) taintShip(state, ship, c.from, c.pay); // statut d'embargo du contrat (règle n° 1)
  startBusy(state, ship, 'chargement', eco.handlingHours(ship.port, hold, c.qty, ship.type));
  ship.plan = { to: c.to, speed: p.speed, autoRefuel: opts.autoRefuel ?? true };
  shipLog(state, ship, c.sealed ? `Contrat : une cargaison confidentielle pour ${portName(c.to)} avant le ${formatDate(c.deadline)}` : `Contrat : ${num(c.qty)} t de ${GOODS[c.good].name.toLowerCase()} pour ${portName(c.to)} avant le ${formatDate(c.deadline)}`);
  return { ok: true };
}

// Abandon d'urgence d'un contrat (choix du propriétaire, 2026-12-05) : au port, avant le départ, toujours le même
// prix (ABANDON dans clients.js) : le fret entier en dédit au chargeur, la confiance d'un naufrage avec sa cargaison,
// le chargeur qui refuse vos navires six mois. Livrer en retard coûte toujours moins. La seule issue quand le port
// d'arrivée vous ferme ses portes après la signature (pollution, liste noire), ou pour vendre un navire retenu.
export function abandonContract(state, shipId) {
  const ship = shipById(state, shipId);
  if (!ship || ship.status !== 'port' || !ship.cargo?.contractId) return fail('Aucun contrat à abandonner au port.');
  if (ship.orders && !ship.orders.calling) return fail('Reprenez d\'abord la main sur le navire.');
  const c = contractById(state, ship.cargo.contractId);
  const company = companyOf(state, ship);
  const fee = abandonFee(c);
  book(state, company, -fee, 'sinistres', ship);
  changeTrust(company, -ABANDON.trust, 'contrats abandonnés');
  onStain(state, company);
  if (c) abandonGrudge(state, company, c.client);
  state.contracts = state.contracts.filter((x) => x !== c);
  ship.cargo = null;
  ship.plan = null;
  ship.lotBuy = null;
  if (ship.stop) { const tr = lastTrip(state, ship); if (tr) tr.d1 ??= state.t; ship.stop = null; } // rendu à son escale du défi : le voyage finit là
  // Cargaison rendue à quai ; un navire déjà occupé (retenu par les inspecteurs, en réparation) la rend pendant ce temps.
  if (!ship.busyWhat || ship.busyWhat === 'chargement') startBusy(state, ship, 'déchargement', ABANDON.unloadHours);
  shipLog(state, ship, `Contrat abandonné : dédit de ${money(fee)} au chargeur`);
  return { ok: true, fee };
}

// Contrat qui ne peut plus être livré utilement : la liste noire ferme le port d'arrivée, ou une interdiction
// (pollution) y dure au-delà du retard le plus pénalisé. L'IA n'abandonne que dans ce cas.
export function undeliverable(state, ship) {
  const c = contractById(state, ship.cargo?.contractId), company = companyOf(state, ship);
  if (!c) return false;
  if (closedPort(company, c.to)) return true;
  const until = bannedUntil(company, PORTS[c.to].flag);
  return until > state.t && eco.latePenalty(c, until) >= eco.latePenalty(c, Infinity);
}

// ---------- Négoce ----------
export function quoteBuy(state, ship, good, qty) {
  // Lot soldé dans ce port : sa part au prix fixe, hors marché (le cours n'en bouge pas) ; le reste au cours.
  const share = lotShare(state, ship.port, good, qty, state.companies[ship.owner]);
  const marketQty = qty - (share?.qty || 0);
  const q0 = marketQty > 0 ? eco.quoteTrade(state, ship.port, good, marketQty, 'buy') : { avg: 0, total: 0, delta: 0 };
  const k = 1 - familyDiscount(state.companies[ship.owner], ship.port); // famille d'abord : 5 % moins cher chez soi
  const total = q0.total * k + (share ? share.qty * share.lot.unit : 0);
  const lot = share ? { id: share.lot.id, qty: share.qty, unit: share.lot.unit } : null;
  const q = { ...q0, avg: qty > 0 ? total / qty : 0, total, family: k < 1 && marketQty > 0, lot, marketQty };
  const hold = eco.holdFor(ship.type, good);
  const handling = qty * (eco.HANDLING_COST[hold] || 0);
  return { ...q, handling, total: q.total + handling, hold };
}

// finance : { source: 'origin' } (négociants du port de chargement) ou { source: 'dest', dest }
// (acheteurs du port de destination, contre la promesse d'y vendre). Sans : comptant.
export function buyCargo(state, ctx, shipId, good, qty, finance = null) {
  const ship = shipById(state, shipId);
  const err = notReady(ship);
  if (err) return fail(err);
  const held = heldWhy(state, ship);
  if (held) return fail(held);
  const T = SHIP_TYPES[ship.type];
  const company = companyOf(state, ship);
  if (!eco.exportsGood(ship.port, good)) return fail(`${portName(ship.port)} n'exporte pas ce produit.`);
  if (ship.dark) return fail('Les cales sont occupées par la cargaison noire.');
  if (surveyLate(state, ship)) return fail('Inspection au chantier en retard : aucun vendeur ne charge ce navire.');
  if (hullBanned(state, ship, ship.port)) return fail(hullBanText(company, ship.port));
  const hold = eco.holdFor(ship.type, good);
  if (!hold) return fail('Ce navire ne peut pas charger ce produit.');
  if (!eco.portHandles(ship.port, hold)) return fail('Le port ne peut pas charger ce type de cargaison.');
  if (ship.cargo && (ship.cargo.contractId || ship.cargo.good !== good)) return fail('Les cales contiennent déjà une autre cargaison.');
  const onboard = ship.cargo ? ship.cargo.qty : 0;
  qty = Math.floor(Math.min(qty, shipDwt(ship) - onboard, buyableStock(state, ship.port, good, company)) / 100) * 100;
  if (qty <= 0) return fail('Plus de place à bord ou plus de stock disponible.');
  const q = quoteBuy(state, ship, good, qty);
  let terms = null;
  const purse = boxLeft(ship); // un navire prêté paie ses marchandises avec sa caisse (sim/trident/bottle.js)
  if (purse != null && finance) return fail(LENT.loan);
  if (purse != null && q.total > purse) return fail(`La caisse de ce navire ne contient que ${money(Math.max(0, purse))} : achetez moins.`);
  if (finance) {
    if (ship.cargo) return fail('Le financement ne porte que sur une cale vide.');
    const lender = finance.source === 'dest' ? finance.dest : ship.port;
    if (!PORTS[lender]) return fail('Prêteur inconnu.');
    terms = { ...lenderTerms(company, lender, finance.source === 'dest'), destPort: finance.source === 'dest' ? lender : null };
    if (terms.why) return fail(`Les prêteurs de ${portName(lender)} refusent : ${terms.why}.`);
    terms.share = financedShare(state, company, terms, q.total);
    if (terms.share < 0.1) return fail('Plafond de crédit atteint, dette bancaire et prêts sur cargaison ensemble : remboursez la banque ou vendez une cargaison financée.');
  }
  const down = terms ? q.total - Math.round((q.total * terms.share) / 1000) * 1000 : q.total;
  if (down > company.cash) return fail(terms ? `Il faut ${money(down)} d'apport pour cet achat.` : `Il faut ${money(q.total)} pour cet achat.`);
  if (q.marketQty > 0) eco.applyTrade(state, ship.port, good, q.marketQty, 'buy');
  if (q.lot) takeLot(state, ship, { lot: lotById(state, q.lot.id), qty: q.lot.qty });
  book(state, company, -q.total, 'achats', ship);
  // Compléter une cargaison louche : elle reste louche (toute la cale est vendue d'un bloc).
  // Premier choix (port d'attache) : marchandise phare achetée chez soi, revendue plus cher ; une cale mêlée ne l'est plus.
  const gb = gradeBonus(company, ship.port, good);
  const grade = gb && (!onboard || ship.cargo.grade) ? gb : null;
  const hurt = ((ship.cargo?.damage || 0) * onboard) / (onboard + qty); // une cale avariée complétée garde ses tonnes perdues
  ship.cargo = { good, qty: onboard + qty, hold, cost: (ship.cargo?.cost || 0) + q.total, boughtAt: ship.port, loan: ship.cargo?.loan || null, dubious: ship.cargo?.dubious || null, rawT: ship.cargo?.rawT ?? 0, grade, passed: [], aim: null, ...(hurt > 0 ? { damage: hurt } : {}) }; // passed : ports où l'IA ou le capitaine ne l'a pas vendue (ai.bestOutlet)
  if (terms) {
    ship.cargo.loan = openLoan(state, company, ship, terms, q.total);
    if (isEmbargoed(terms.port)) taintShip(state, ship, terms.port, ship.cargo.loan.amount); // argent d'un pays sous embargo
  }
  taintShip(state, ship, ship.port, q.total);
  startBusy(state, ship, 'chargement', eco.handlingHours(ship.port, hold, qty, ship.type));
  shipLog(state, ship, `Achat de ${num(qty)} t de ${GOODS[good].name.toLowerCase()} à ${portName(ship.port)} (${money(q.total)})`);
  onPortDeal(state, companyOf(state, ship), ship.port, ship); // « Toutes les escales » : une cargaison achetée ici
  return { ok: true, qty, total: q.total, lot: q.lot };
}

// Le joueur coche « acheter le lot soldé à l'arrivée » avant d'appareiller (null : décoché).
export function setLotBuy(state, shipId, lotId) {
  const ship = shipById(state, shipId);
  if (ship) ship.lotBuy = lotId ?? null;
}

// Lot soldé choisi au départ (ship.lotBuy) : à l'arrivée, cales libres, le navire achète sa part au prix
// soldé, comptant. Pour les joueurs (l'IA décide à l'escale, le lot compté dans ses options de négoce).
// Rend le message pour le joueur, ou null.
export function buyLotOnArrival(state, ctx, ship) {
  const id = ship.lotBuy;
  if (id == null) return null;
  ship.lotBuy = null;
  const lot = lotById(state, id);
  if (lot) lot.commits = lot.commits.filter((c) => c.shipId !== ship.id);
  if (!lot || !companyOf(state, ship).human || lot.port !== ship.port) return null;
  const what = GOODS[lot.good].name.toLowerCase();
  if (lot.left <= 0 || lot.until <= state.t) return `Le ${ship.name} est arrivé à ${portName(ship.port)} : le lot soldé de ${what} est déjà parti.`;
  // Le cours a tant baissé que le lot n'est plus une affaire : on n'achète pas à l'aveugle.
  if (lot.unit >= eco.buyPrice(state, lot.port, lot.good)) return `Le ${ship.name} est arrivé à ${portName(ship.port)} : le cours est tombé sous le prix du lot soldé de ${what}, rien acheté.`;
  const r = buyCargo(state, ctx, ship.id, lot.good, Math.min(shipDwt(ship), lot.left));
  if (!r.ok) return `Le ${ship.name} est arrivé à ${portName(ship.port)} mais n'a pas pu acheter le lot soldé : ${r.msg}`;
  return `Le ${ship.name} est arrivé à ${portName(ship.port)} et charge ${num(r.qty)} t de ${what} du lot soldé (${money(r.total)}).`;
}

export function quoteSale(state, ship) {
  if (!ship.cargo || ship.cargo.contractId || !ship.port) return null;
  // Une cargaison avariée se vend moins : la part perdue ou abîmée ne vaut plus rien.
  const sound = ship.cargo.qty * (1 - (ship.cargo.damage || 0));
  // Chargée dans ce port : le négociant la reprend, jamais plus cher qu'elle n'a été payée (ni appel d'offres, ni
  // gain). Racheter un lot soldé, un lot louche ou une remise « famille d'abord » pour la revendre sur place
  // rapportait sans risque ; une erreur d'achat se défait encore, au prix de la manutention.
  const buyBack = ship.cargo.boughtAt === ship.port;
  // Sortie de l'entrepôt de ce port (sim/depot.js) : jamais d'appel d'offres ici (un navire doit livrer), et la vente
  // ne compte ni comme voyage ni pour les hauts faits.
  const fromDepot = ship.cargo.depot === ship.port;
  // Appel d'offres de ce port pour cette marchandise : sa part est payée au prix promis.
  const share = buyBack || fromDepot ? null : tenderShare(state, ship, sound);
  const marketQty = sound - (share?.qty || 0);
  let q = marketQty > 0 ? eco.quoteTrade(state, ship.port, ship.cargo.good, marketQty, 'sell') : { avg: 0, total: 0, delta: 0 };
  // Prix garanti à ce port (anciennes parties) : jamais moins que le cours promis.
  const fl = ship.cargo.floor;
  if (fl && fl.port === ship.port && state.t <= fl.until && fl.unit * marketQty > q.total) q = { ...q, avg: fl.unit, total: fl.unit * marketQty, guaranteed: true };
  // Grain convenu avec un port du grenier vide : son prix fixe, ni premier choix ni mauvaise réputation.
  const agreed = buyBack || fromDepot || !marketQty ? null : agreedPrice(state, ship.cargo, ship.port, q.avg);
  if (agreed != null) q = { avg: agreed, total: agreed * marketQty, delta: 0, fixed: true };
  const grade = q.fixed ? 0 : ship.cargo.grade || 0;
  // Premier choix : la marchandise phare achetée au port d'attache se paie plus cher (marché comme appel d'offres).
  // Record « L'ami des villes » : la part livrée à l'appel d'offres payée PERKS.tenderPay de plus (sim/perks.js).
  let total = (q.total + (share ? share.qty * share.tender.unit * tenderPayK(state, ship.owner) : 0)) * (1 + grade);
  // Mauvaise réputation : les acheteurs honnêtes paient moins (sim/lowrespect.js). Ni reprise, ni lot louche, ni prix garanti.
  const cut = buyBack || ship.cargo.dubious || q.guaranteed || q.fixed ? 0 : respectCut(state.companies[ship.owner], ship.cargo.boughtAt, ship.port);
  const lost = total * cut;
  total -= lost;
  const handling = ship.cargo.qty * (eco.HANDLING_COST[ship.cargo.hold] || 0);
  const paid = Math.max(0, ship.cargo.cost - handling); // la marchandise seule, sans la manutention de l'achat
  if (buyBack && total > paid) total = paid;
  const net = total - handling;
  // Prêt sur la cargaison : remboursé sur la vente (intérêts, frais de prêt court, et frais si ce n'est pas le port promis).
  const loan = ship.cargo.loan, owed = loan ? loanCost(state, loan, ship.port, buyBack) : null;
  const lent = owed ? owed.interest + owed.short + owed.fee : 0;
  // Le partenariat du gang de la ville (sim/mafia.js PARTNER) : sa part du bénéfice, prise sur la vente. `net` et `profit`
  // sont ce qui reste à la compagnie ; gang.taken : ce qu'il garde.
  const gang = buyBack || fromDepot ? null : partnerQuote(state, state.companies[ship.owner], ship.port, net - ship.cargo.cost - lent);
  const taken = gang?.taken || 0;
  return {
    ...q, avg: sound ? total / sound : 0, total, handling, net: net - taken, marketQty, tender: share, buyBack, fromDepot, grade, cut, lost,
    loan: loan ? { amount: loan.amount, ...owed, lender: loan.lender, dest: loan.dest } : null,
    // received : ce qui entre en caisse, le prêt sur la cargaison remboursé (la somme écrite sur les boutons « Vendre »).
    received: net - taken - (loan ? loan.amount + lent : 0),
    profit: net - ship.cargo.cost - lent - taken, possible: eco.portHandles(ship.port, ship.cargo.hold), gang,
    // Marchandise louche : sans papiers, invendable hors d'un port louche ; papiers réécrits, risque d'être pris.
    dubious: ship.cargo.dubious ? { kind: ship.cargo.dubious, sellable: dubiousSellable(state, ship.cargo, ship.port), risk: dubiousRisk(ship.port), fine: Math.round((total * DUBIOUS.fine) / 1000) * 1000 } : null,
  };
}

// checked : la douane a laissé passer une marchandise aux papiers réécrits (sellDubious).
export function sellCargo(state, ctx, shipId, checked = false) {
  const ship = shipById(state, shipId);
  const err = notReady(ship);
  if (err) return fail(err);
  if (!ship.cargo || ship.cargo.contractId) return fail('Aucune marchandise à vendre.');
  const q = quoteSale(state, ship);
  if (!q.possible) return fail(`${portName(ship.port)} ne peut pas décharger cette cargaison.`);
  if (q.dubious && !q.dubious.sellable) return fail('Marchandise sans papiers : personne ne l\'achète ici, seulement dans un port louche.');
  if (q.dubious && q.dubious.risk > 0 && !checked) return fail('Marchandise aux papiers réécrits : la vente passe par la douane, à décider sur la fiche du navire.');
  const company = companyOf(state, ship);
  if (q.marketQty > 0 && !q.fixed) eco.applyTrade(state, ship.port, ship.cargo.good, q.marketQty, 'sell'); // un prix fixe ne touche pas au cours
  const taken = q.gang?.taken || 0, value = q.net + taken; // la vente entière ; la part du gang sort en affaires discrètes
  book(state, company, value, 'negoce', ship);
  if (taken) book(state, company, -taken, 'discret', ship);
  if (q.tender) deliverTender(state, ship, q.tender);
  // Reprise au port de chargement : ni bon point du prêteur, ni voyage, ni haut fait (sinon on les gagnerait
  // à quai, en achetant et revendant sur place).
  settleLoan(state, company, ship, ship.port, !q.buyBack); // remboursement du prêt sur la cargaison
  const verdict = tradeVerdict(state, ship, q); // bilan : prix obtenu face au cours visé au départ
  const quiet = q.buyBack || q.fromDepot; // reprise sur place ou sortie de l'entrepôt d'ici : ni voyage, ni haut fait
  const tr = quiet ? null : lastTrip(state, ship);
  if (tr && tr.rev == null && tr.to === ship.port) {
    tr.rev = Math.round(q.net - (ship.cargo.cost || 0)); // marge du négoce
    if (verdict?.step) tr.verdict = verdict.step;
    if (!isEmbargoed(ship.port) && !isEmbargoed(ship.cargo.boughtAt)) onVoyageProfit(state, company, tr, ship);
    onTripPaid(company, tr, ship); // ce qui compte pour les records
  }
  taintShip(state, ship, ship.port, value);
  if (!quiet) onTradeSale(state, company, { qty: ship.cargo.qty, good: ship.cargo.good, value });
  if (!quiet) onPartnerSale(state, company, ship.port, { value, profit: q.profit + taken, gang: q.gang }); // le gang compte (sim/mafia.js)
  onPortDeal(state, company, ship.port, ship); // « Toutes les escales » : une cargaison vendue ici
  if (!quiet) { tridentUnload(state, { company, ship, port: ship.port, qty: ship.cargo.qty, good: ship.cargo.good }); tourUnload(state, ship, ship.port); } // le défi de l'été (sim/trident.js) ; l'exploit du tour du monde (sim/stunts.js)
  const what = GOODS[ship.cargo.good].name.toLowerCase();
  shipLog(state, ship, q.buyBack
    ? `Reprise au port de chargement de ${portName(ship.port)} : ${num(ship.cargo.qty)} t de ${what}, perte de ${money(Math.max(0, -q.profit))}`
    : verdict?.step
      ? `Vente de ${num(ship.cargo.qty)} t de ${what} à ${portName(ship.port)} : ${q.profit >= 0 ? 'bénéfice' : 'perte'} de ${money(Math.abs(q.profit))} (${VERDICT.names[verdict.step - 1].toLowerCase()})`
      : `Vente de ${num(ship.cargo.qty)} t de ${what} à ${portName(ship.port)} : ${q.profit >= 0 ? 'bénéfice' : 'perte'} de ${money(Math.abs(q.profit))}`);
  if (taken) shipLog(state, ship, `Part de ${gangName(ship.port)} à ${portName(ship.port)} : ${money(taken)}`);
  const hours = eco.handlingHours(ship.port, ship.cargo.hold, ship.cargo.qty, ship.type);
  ship.cargo = null;
  startBusy(state, ship, 'déchargement', hours);
  return { ok: true, ...q, verdict };
}

// Lot louche (trade.js) : acheté comptant, cale vide, tel quel (papers false : ne se revend que dans un port
// louche) ou avec des papiers réécrits (DUBIOUS.papers en plus : se vend partout, au risque de la douane).
export function buyDubious(state, ctx, shipId, lotId, papers) {
  const ship = shipById(state, shipId);
  const err = notReady(ship);
  if (err) return fail(err);
  const held = heldWhy(state, ship);
  if (held) return fail(held);
  const lot = dubiousById(state, lotId);
  if (!lot || lot.left <= 0 || lot.until <= state.t) return fail('Ce lot est parti.');
  if (ship.port !== lot.port) return fail('Le navire doit être à quai dans ce port.');
  if (ship.cargo || ship.dark) return fail('Il faut des cales vides pour ce lot.');
  const hold = eco.holdFor(ship.type, lot.good);
  if (!hold) return fail('Ce navire ne peut pas charger ce produit.');
  if (!eco.portHandles(ship.port, hold)) return fail('Le port ne peut pas charger ce type de cargaison.');
  const qty = Math.floor(Math.min(shipDwt(ship), lot.left) / 100) * 100;
  if (qty <= 0) return fail('Plus de place à bord.');
  const company = companyOf(state, ship);
  const total = Math.round(qty * lot.unit * (papers ? 1 + DUBIOUS.papers : 1) + qty * (eco.HANDLING_COST[hold] || 0));
  if (total > company.cash) return fail(`Il faut ${money(total)} en liquide pour ce lot.`);
  if (total > (boxLeft(ship) ?? Infinity)) return fail(`La caisse de ce navire ne contient que ${money(Math.max(0, boxLeft(ship)))} : trop peu pour ce lot.`);
  book(state, company, -total, 'achats', ship);
  lot.left -= qty;
  ship.cargo = { good: lot.good, qty, hold, cost: total, boughtAt: ship.port, loan: null, dubious: papers ? 'papers' : 'raw', rawT: state.t, passed: [], aim: null };
  taintShip(state, ship, ship.port, total);
  startBusy(state, ship, 'chargement', eco.handlingHours(ship.port, hold, qty, ship.type));
  shipLog(state, ship, `Achat discret de ${num(qty)} t de ${GOODS[lot.good].name.toLowerCase()} à ${portName(ship.port)} (${money(total)}, ${papers ? 'papiers réécrits' : 'sans papiers'})`);
  return { ok: true, qty, total };
}
// Vendre une marchandise louche : hors d'un port louche, des papiers réécrits passent la douane… ou non
// (dubiousRisk, dit avant) : marchandise saisie, amende, confiance et vertu entamées. Sinon, vente normale.
export function sellDubious(state, ctx, rng, shipId) {
  const ship = shipById(state, shipId);
  const q = ship?.cargo && !notReady(ship) ? quoteSale(state, ship) : null;
  if (!q?.dubious || q.dubious.risk <= 0 || !q.dubious.sellable) return sellCargo(state, ctx, shipId);
  if (!rng.chance(q.dubious.risk)) return sellCargo(state, ctx, shipId, true);
  const company = companyOf(state, ship);
  const G = GOODS[ship.cargo.good];
  book(state, company, -q.dubious.fine, 'sinistres', ship);
  costStat(state, 'douane', q.dubious.fine);
  onStain(state, company); // une amende comme les autres pour « Sans tache » (choix du propriétaire, 2026-12-22)
  changeTrust(company, -DUBIOUS.trust, 'marchandise louche');
  changeVirtue(company, -DUBIOUS.virtue, 'marchandise louche');
  shipLog(state, ship, `Papiers réécrits découverts à ${portName(ship.port)} : ${G.name.toLowerCase()} saisi, amende de ${money(q.dubious.fine)}`);
  news(state, `À ${portName(ship.port)}, la douane découvre des papiers réécrits à bord du ${ship.name} (${company.name}) : ${num(ship.cargo.qty)} t de ${G.name.toLowerCase()} saisies, amende de ${money(q.dubious.fine)}.`, { company: company.id, kind: 'event' });
  ship.cargo = null;
  return { ok: true, caught: true, fine: q.dubious.fine, msg: `La douane a découvert les papiers réécrits : marchandise saisie, amende de ${money(q.dubious.fine)}, 🤝 −${DUBIOUS.trust}, 💚 −${DUBIOUS.virtue}.` };
}

// ---------- Désarmement ----------
export function layUp(state, shipId) {
  const ship = shipById(state, shipId);
  const err = notReady(ship);
  if (err) return fail(err);
  if (ship.cargo) return fail('Déchargez d\'abord la cargaison.');
  if (ship.dark) return fail('Livrez d\'abord la cargaison noire : elle est à bord.');
  ship.status = 'laidup';
  ship.laidAt = state.t;
  shipLog(state, ship, `Désarmé à ${portName(ship.port)}`);
  return { ok: true };
}

export function reactivate(state, shipId) {
  const ship = shipById(state, shipId);
  if (!ship || ship.status !== 'laidup') return fail('Ce navire n\'est pas désarmé.');
  const T = SHIP_TYPES[ship.type];
  const cost = 20000 + T.opex * 3;
  const company = companyOf(state, ship);
  if (cost > company.cash) return fail(`Il faut ${money(cost)} pour réarmer.`);
  book(state, company, -cost, 'divers', ship);
  ship.status = 'port';
  delete ship.laidAt;
  startBusy(state, ship, 'réarmement', 48);
  shipLog(state, ship, 'Réarmement : l\'équipage revient à bord');
  return { ok: true, cost };
}

// ---------- Courtier ----------
// Annonces de départ réservées à la compagnie du port d'attache pendant un mois (playtest : les rivaux
// achetaient les cinq navires bon marché du jour 1 en quelques heures).
export const reservedFor = (state, l) => (l.for != null && state.t < (l.forUntil || 0) ? l.for : null);
export const listingOpen = (state, l, companyId) => { const r = reservedFor(state, l); return r == null || r === companyId; };

// Délai avant la première visite du chantier d'un navire d'occasion (une annonce de départ : le vendeur l'a fait visiter).
export const listingGrace = (l) => (l.for != null ? SURVEY.graceStarter : SURVEY.graceBuy);
// loan : emprunter d'abord ce qui manque (bouton « Emprunter X et acheter »).
export function buyUsedShip(state, ctx, rng, companyId, listingId, { loan = false, bench = false } = {}) { // bench : l'équipage qui attend reste à terre
  const company = state.companies[companyId];
  const l = state.used.find((x) => x.id === listingId);
  if (!l) return fail('Ce navire a déjà été vendu.');
  if (!listingOpen(state, l, companyId)) return fail('Ce navire est réservé à une autre compagnie.');
  if (loan) { const b = borrowFor(state, companyId, l.price); if (!b.ok) return b; }
  if (l.price > company.cash) return fail(`Il faut ${money(l.price)} pour cet achat.`);
  company.cash -= l.price;
  const ship = createShip(state, rng, companyId, l.type, { port: l.port, age: l.age, condition: l.condition, name: l.name, grace: listingGrace(l), seed: l.id, look: l.look });
  ship.gen = l.gen || 0; // génération de son année de construction (annonce)
  ship.paid = l.price;
  tridentBought(state, companyId, ship, l.price); // une trouvaille pour la seconde jeunesse ? (sim/trident.js)
  winterKit(company, ship); // port d'hiver : classe glace offerte
  state.used = state.used.filter((x) => x !== l);
  shipLog(state, ship, `Acheté d'occasion à ${portName(l.port)} pour ${money(l.price)}`);
  if (!bench) takeCrew(state, ship); // l'équipage qui attendait un navire (sim/crewmove.js)
  news(state, `${company.name} achète le ${ship.name} (${SHIP_TYPES[l.type].name.toLowerCase()}) à ${portName(l.port)}.`, { company: companyId, kind: 'fleet' });
  notifyRivals(state, company, ship, `${company.name} achète le ${ship.name} (${SHIP_TYPES[l.type].name.toLowerCase()}) à ${portName(l.port)}.`, false, leaderTook(state, company, [`used:${l.id}`], 'tookShip', { ship: ship.name }));
  return { ok: true, ship };
}

// Un concurrent agrandit sa flotte : les joueurs humains le voient (scène « à la longue-vue »).
// Navire neuf : toujours ; occasion : au plus une fois par mois, pour ne pas interrompre la
// partie à chaque achat (le journal les montre tous). Partie à plusieurs : les
// joueurs partagent l'écran, l'achat d'un humain a déjà sa propre scène. Un dirigeant y dit sa phrase (say), sauf s'il vient de
// parler de ce navire à un joueur qui le regardait (spoke).
export function notifyRivals(state, company, ship, text, newbuild, spoke = false) {
  if (company.human || !state.companies.some((c) => c.human && !c.bankrupt)) return;
  if (!newbuild && state.t - (state.rivalSeen ?? 0) < 30 * HOURS_PER_DAY) return; // pas avant le 2e mois (achats de départ)
  state.rivalSeen = state.t;
  (state.queuedNotes ??= []).push({ kind: 'rivalship', rival: company.id, color: company.color, shipId: ship.id, shipType: ship.type, newbuild, text, say: spoke ? null : leaderBought(state, company) });
}

// Ce que la spécialité du chantier laisse au navire livré (game.js deliverOrder) : option offerte (hors cote),
// soutes pleines, usure.
export const yardTraits = (Y, free = Y.free || null) => ({ free, fullTank: !!Y.fullTank, wearK: Y.wear ?? 1, startShare: 0 });

// Les chantiers où cette compagnie peut commander : YARDS, plus le sien si son port d'attache est un chantier
// national (home.js) : ouvert au prix catalogue là où il n'y en avait pas, livraison plus tôt, deux ans de garantie.
export function yardsFor(company) {
  const homes = nationalYards(company);
  if (!homes.length) return YARDS;
  const own = (p) => { const base = YARDS[p] || HOME.yardNew; return [p, { ...base, days: Math.round(base.days * (1 - perkVal(HOME.yardSooner, p))), home: true }]; };
  return { ...YARDS, ...Object.fromEntries(homes.map(own)) };
}
// Chantier proposé par défaut : le chantier national, sinon celui du pays de la compagnie, sinon le moins cher.
export const homeYard = (company) => nationalYard(company) || Object.keys(YARDS).find((y) => PORTS[y].flag === company.flag)
  || Object.keys(YARDS).reduce((a, b) => (YARDS[b].factor < YARDS[a].factor ? b : a));

// Alertes du courtier : un modèle ({ type }) ou toute une catégorie ({ cat }, « Tous les pétroliers », choix du
// propriétaire 2026-12-21), un prix maximum facultatif. Prévenu dès qu'une annonce correspond (game.refreshUsedMarket),
// le joueur ouvre le courtier sur ce navire.
export const BROKER_ALERTS_MAX = 6;
export const matchesAlert = (a, l) => (a.cat ? SHIP_TYPES[l.type].category === a.cat : l.type === a.type) && (!a.max || l.price <= a.max);
// pick : un modèle (clé de SHIP_TYPES) ou une catégorie (clé de SHIP_CATEGORIES).
export function addBrokerAlert(state, companyId, pick, max = null) {
  const company = state.companies[companyId];
  const what = SHIP_TYPES[pick] ? { type: pick } : SHIP_CATEGORIES[pick] ? { cat: pick } : null;
  if (!what) return fail('Modèle inconnu.');
  if (company.brokerAlerts.length >= BROKER_ALERTS_MAX) return fail(`${BROKER_ALERTS_MAX} alertes au plus.`);
  company.brokerAlerts.push({ ...what, max: max > 0 ? Math.round(max) : null });
  return { ok: true };
}
export function removeBrokerAlert(state, companyId, index) {
  state.companies[companyId].brokerAlerts.splice(index, 1);
  return { ok: true };
}

// Devis d'une commande : prix catalogue × coefficient du chantier, moins l'aide du pavillon (remboursable en
// partie si le navire est revendu avant eco.NEWBUILD_AID.years ans).
// La génération de l'année (sim/tech.js) et les options de construction s'ajoutent au prix ; la classe glace se
// paie à part (moitié du prix de l'équipement), les autres options en part du prix.
// Options proposées pour ce modèle cette année (l'électrique : dès ELECTRIC.from, les gros navires dès ELECTRIC.bigFrom ; lead années plus
// tôt pour une ville verte, sim/home.js electricLead).
export const buildOpts = (state, typeId, opts = [], lead = 0) => [...new Set(opts)].filter((id) => BUILD_OPTIONS[id] && optionOpen(id, typeId, genNow(state), lead));
// Délai de livraison d'un chantier, options comprises ; le record « La flotte complète » le raccourcit (sim/perks.js),
// fixé à la commande.
// Spécialité d'un chantier : son délai pour ce modèle (Busan : gaziers et géants plus tôt), l'option offerte.
const yardDays = (Y, typeId) => (typeId && Y.soonerTypes?.includes(typeId) ? Y.days * (1 - Y.sooner) : Y.days);
export const yardSooner = (yard, typeId) => !!YARDS[yard]?.soonerTypes?.includes(typeId);
// Les options d'une commande dans ce chantier : l'option offerte y est toujours (ni prix ni délai).
export const withFree = (Y, opts) => (Y.free && !opts.includes(Y.free) ? [...opts, Y.free] : opts);
const paidOpts = (Y, opts) => opts.filter((x) => x !== Y.free);
export const buildDays = (state, company, yard, opts = [], typeId = null) => {
  const Y = yardsFor(company)[yard];
  return Math.round((yardDays(Y, typeId) + optsDays(paidOpts(Y, opts))) * yardTimeK(state, company.id));
};
export function newBuildQuote(state, company, typeId, yard, opts = []) {
  const Y = yardsFor(company)[yard];
  opts = withFree(Y, buildOpts(state, typeId, opts, electricLead(company)));
  const base = eco.newShipPrice(state, typeId) * Y.factor * genPriceK(genNow(state));
  const gross = (base * (1 + optsShare(paidOpts(Y, opts))) + (opts.includes('glace') ? iceOptPrice(typeId) : 0)) * newShipK(state, company.id);
  const aid = gross * (FLAGS[company.flag]?.subsidy || 0);
  return { gross, aid, price: gross - aid, days: buildDays(state, company, yard, opts, typeId), yardK: Y.factor, warranty: Y.home ? HOME.yardWarranty : null, opts, free: Y.free || null };
}
export const newBuildPrice = (state, company, typeId, yard, opts = []) => newBuildQuote(state, company, typeId, yard, opts).price;

// paint : l'une des couleurs du chantier (data/paints.js, gratuite), null pour la livrée du modèle. Les concurrents n'en demandent jamais. bench : l'équipage qui
// attend un navire reste à terre à la livraison (sim/crewmove.js).
export function orderNewShip(state, companyId, typeId, yard, name, { loan = false, opts = [], paint = null, bench = false } = {}) {
  const company = state.companies[companyId];
  const Y = yardsFor(company)[yard];
  if (!Y) return fail('Chantier inconnu.');
  if (SHIP_TYPES[typeId].sail) return fail('Aucun chantier ne construit ce navire.');
  const { price, aid, days, yardK, warranty, opts: built, free } = newBuildQuote(state, company, typeId, yard, opts);
  opts = built;
  if (loan) { const b = borrowFor(state, companyId, price); if (!b.ok) return b; }
  if (price > company.cash) return fail(`Il faut ${money(price)} pour cette commande.`);
  company.cash -= price;
  const due = state.t + days * HOURS_PER_DAY;
  state.orders.push({ id: state.nextId++, owner: companyId, type: typeId, yard, yardK, warranty, start: state.t, due, paid: price, aid, gen: genNow(state), opts, elecAhead: opts.includes('electrique') ? electricLead(company) : 0, name: String(name || '').trim().slice(0, 24) || null, paint: paintOf(yard, paint), bench, ...yardTraits(Y, free) });
  news(state, `${company.name} commande un ${SHIP_TYPES[typeId].name.toLowerCase()} neuf à ${portName(yard)} (livraison le ${formatDate(due)}).`, { company: companyId, kind: 'fleet' });
  return { ok: true, due, price };
}

export function sellShip(state, ctx, shipId, { fire = false, scrap = false } = {}) { // fire : l'équipage s'en va avec le navire ; scrap : démoli sur la plage, son numéro reste (sim/deadship.js)
  const ship = shipById(state, shipId);
  if (ship?.lent) return fail(LENT.sale);
  if (boardHeld(state, ship)) return fail('Le conseil a mis ce navire en vente : il le vend lui-même, et garde le prix.');
  if (forcedOn(state, ship)) return fail('Un concurrent force la vente de ce navire : vous ne pouvez pas le vendre vous-même.'); // QG stratégique (sim/forcedsale.js)
  if (!ship || (ship.status !== 'port' && ship.status !== 'laidup')) return fail('Le navire doit être au port pour être vendu.');
  // Un navire retenu par les inspecteurs peut être vendu en l'état : la part des
  // réparations imposées qui n'a pas encore été faite est remboursée.
  const detained = ship.busyWhat === 'détention';
  if (ship.busyWhat && !detained) return fail('Le navire est occupé.');
  if (ship.cargo) return fail('Déchargez d\'abord la cargaison.');
  if (ship.dark) return fail('Livrez d\'abord la cargaison noire : elle est à bord.');
  const company = companyOf(state, ship);
  let refund = 0;
  if (detained && ship.detentionCost) {
    const left = Math.max(0, ship.busyUntil - state.t) / Math.max(1, ship.busyUntil - (ship.detentionStart ?? state.t));
    refund = Math.round(ship.detentionCost * left);
    book(state, company, refund, 'reparations', ship);
  }
  if (scrap && !DEADSHIP.ports.includes(ship.port)) return fail('Impossible ici.');
  const price = scrap ? Math.round(eco.scrapValue(state, ship)) : eco.salePrice(state, ship), stays = !fire && !!crewNext(state, ship);
  company.cash += price;
  removeShip(state, ctx, ship, scrap ? 'démoli' : 'vendu', price, { fire });
  if (scrap) (company.deadNumbers ??= []).push({ name: ship.name, type: ship.type, port: ship.port, t: state.t });
  news(state, scrap ? `${company.name} fait démolir le ${ship.name} à ${portName(ship.port)}.` : `${company.name} vend le ${ship.name} pour ${money(price)}.`, { company: company.id, kind: 'fleet' });
  return { ok: true, price, stays }; // stays : l'équipage reste à la compagnie (sim/crewmove.js)
}

// ---------- Équipage ----------
// Former l'équipage coûte un mois de la différence de salaire, payé au départ (depuis le niveau déjà payé, si une formation est en cours).
export function crewChangeFee(state, ship, level) {
  const T = SHIP_TYPES[ship.type], company = companyOf(state, ship), cur = crewGoal(ship);
  return level > cur ? Math.max(0, Math.round((eco.crewDayCost(T, company.flag, level) - eco.crewDayCost(T, company.flag, cur)) * 30)) : 0;
}
// Monter : une formation de quelques jours, à bord, au port ou en mer (sim/crew.js TRAINING). Descendre, ou reprendre les vieux briscards : au port, aussitôt.
export function setCrew(state, shipId, level) {
  const ship = shipById(state, shipId);
  if (!ship) return fail('Navire introuvable.');
  if (ship.lent) return fail(LENT.crew);
  level = Math.max(0, Math.min(CREW_LEVELS.length - 1, level | 0));
  const goal = crewGoal(ship), { unlock, name } = CREW_LEVELS[level];
  if (level === goal) return fail(ship.training ? 'Cette formation est déjà en cours.' : 'C\'est déjà l\'équipage actuel.');
  if (unlock && rank(ship, unlock) < MAX_RANK) return fail('Il faut d\'abord la spécialité Vieux briscards au niveau 3.');
  const up = level > goal && !unlock;
  if (!up && ship.status !== 'port' && ship.status !== 'laidup') return fail('Ce niveau d\'équipage se reprend au port.');
  if (!up && !unlock && ship.training) return fail('Une formation est en cours : attendez qu\'elle se termine.');
  const company = companyOf(state, ship);
  const fee = crewChangeFee(state, ship, level);
  if (fee > company.cash) return fail(`Il faut ${money(fee)} pour cette formation.`);
  if (fee) book(state, company, -fee, 'equipage', ship);
  if (up) startTraining(state, ship, level);
  else {
    if (unlock) { ship.crewWas = goal; ship.training = null; }
    ship.crew = level;
    shipLog(state, ship, `Équipage : ${name.toLowerCase()}`);
  }
  return { ok: true, fee, training: up };
}

export function renameShip(state, shipId, name) {
  const ship = shipById(state, shipId);
  const clean = String(name || '').trim().slice(0, 24);
  if (!ship || !clean) return fail('Nom invalide.');
  // Œuf « Titanic » (data/eggs.js ICEBERG) : l'horloge part du baptême ; un autre nom l'efface, le même nom la garde.
  if (!icebergShip(clean)) ship.icebergT = null;
  else if (ship.icebergT == null || !icebergShip(ship.name)) ship.icebergT = state.t;
  ship.name = clean;
  return { ok: true };
}

// ---------- Banque ----------
export function borrow(state, companyId, amount) {
  const company = state.companies[companyId];
  amount = Math.floor(Math.min(amount, creditRoom(state, company)) / 10000) * 10000;
  if (amount <= 0) return fail('La banque refuse : plafond de crédit atteint, prêts sur cargaison compris.');
  company.debt += amount;
  company.cash += amount;
  return { ok: true, amount };
}

// De quoi payer un achat : la trésorerie, puis la marge de crédit. `miss` = ce qu'il faudrait emprunter,
// `short` = ce qui manque même avec le crédit (bouton grisé, avec sa raison).
export function buyingPower(state, company, price) {
  const room = creditRoom(state, company);
  const miss = Math.ceil(Math.max(0, price - company.cash) / 10000) * 10000; // la banque prête par tranches de 10 000
  // interestDay : ce que l'emprunt ajoute aux intérêts d'un jour ; heavy : il fait passer la dette dans la zone chère (core.loanRate).
  const heavy = miss > 0 && heavyDebt(state, company, company.debt + miss) && !heavyDebt(state, company);
  return { room, miss, short: Math.max(0, miss - Math.floor(room / 10000) * 10000), interestDay: borrowCost(state, company)(miss) / 365, heavy };
}
// Emprunter juste ce qu'il manque pour un achat (bouton « Emprunter X et acheter »).
export function borrowFor(state, companyId, price) {
  const company = state.companies[companyId];
  const p = buyingPower(state, company, price);
  if (!p.miss) return { ok: true, amount: 0 };
  if (p.short > 0) return fail(`Il manque ${money(p.short)}, même avec le crédit.`);
  return borrow(state, companyId, p.miss);
}

export function repay(state, companyId, amount) {
  const company = state.companies[companyId];
  amount = Math.min(amount, company.debt, Math.max(0, company.cash));
  if (amount <= 0) return fail('Rien à rembourser (ou pas de trésorerie).');
  company.debt -= amount;
  company.cash -= amount;
  return { ok: true, amount };
}

export { CANAL_NAMES };
