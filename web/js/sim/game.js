// Boucle de simulation : création d'une partie, avancée du temps heure par heure.
import { portKind, winterKit, startPort, homeDaily, familyContract, seaLearnK, greenVirtueK, shadowHome, taxDue, taxDay, taxDateText, TAX } from './home.js';
import { PORTS, PORT_IDS } from '../data/ports.js';
import { seizingFlag, icebergShip, icebergWaters, ICEBERG } from '../data/eggs.js';
import { SHIP_TYPES, CREW_LEVELS, SURVEY, pickLook, yardLook } from '../data/ships.js';
import { GOODS, MARKET_GOODS, USEFUL_GOODS, isCleanGood, FUTURE_GOODS, FUTURE_ROUTES } from '../data/goods.js';
import { Rng, HOURS_PER_DAY, formatDate, dateOf, yearOf } from './util.js';
import * as eco from './economy.js';
import { forgetCalls } from './maxcall.js';
import { forgetFate } from './fate.js';
import * as act from './actions.js';
import { matchesAlert } from './brokeralerts.js';
import {
  book, news, emptyBook, bookTotal, closeStock, companyOf, shipsOf, ownShips, isIdle, netWorth, loanRate,
  changeTrust, changeVirtue, earnVirtue, TRUST, START_TRUST, startVirtue, slowGain, slowMiles, VIRTUE_SOURCES, createShip, shipLog, takeCrew, portName, removeShip, contractById, pickShipName, costStat,
  shipTrack, shipBook, lastTrip, activityOf, BANK, seizureLimit, fleetOverhead, fleetFree, FLEET, creditLimit, creditRoom, isEmpty, hasCargo,
} from './core.js';
import { dailyEvents, dailyStorms, moveStorms, weatherAt, embargoDaily, embargoMonthly } from './events.js';
import { setLifted } from '../data/sanctions.js';
import { onTimeTrust, closeTrustQuarter } from './trust.js';
import { closeLetter } from './letter.js';
import { coverCash, loansMonthly } from './loan.js';
import { newMarks } from './periods.js';
import { aiShipIdle, aiDaily } from './ai.js';
import { leaderOf, leaderShipIdle, leaderDaily, leaderDenounces, rollPlan, newLeader, PLAN_LEANING } from './leaders.js';
import { leaderRanks } from './leadersay.js';
import { closenessMonthly } from './closeness.js';
import { ordersHour, ordersDaily, onOrders, canLine } from './orders.js';
import { pointAlong } from './routing.js';
import { HURRICANE, hurricaneHour, crossingHit, skipOf, stormThe, portStormHour, portClosed, portStormOf } from './hurricanes.js';
import { CANAL_NAMES } from './context.js';
import { createPayment, resolution, collect, dailyReceivables } from './payments.js';
import { noteDelivery, reportClient, clientsDaily, aiDenounces } from './clients.js';
import { plotsDaily, aiPlots } from './plots.js';
import { warDaily, aiWar, aiDefence } from './warroom.js';
import { NAVY, navyDaily, navyDelivered, navyDone, navyName } from './navy.js';
import { supplyMet, supplyArrived, suppliesDaily } from './supplies.js';
import { chestDaily } from './chest.js';
import { reopenDaily } from './reopen.js';
import { rollIncident, incidentText, incidentDamage, sinkChance, hullInsurance, inspection, hullCheck, certCheck, STORM_SINK_BELOW, coastPort, isImagePort } from './incidents.js';
import { DEFECTS, DEFECT, PARTS } from '../data/defects.js';
import { wearPart, worsenDue, onboardFix, applyJobs, idsToReach, defectName, portOdds, virtueHit, stepCondition } from './defects.js';
import { surveyQuote, surveyEstimate } from './survey.js';
import { spill, isPolluting, endHullBans } from './pollution.js';
import { reefsDaily } from './reefs.js';
import { taintShip, checkSanctions, contrabandOnArrival, refreshOffers, isEmbargoed, caseDue } from './shady.js';
import { equipMod, burnMod, hasEquip, gearOpen, FUTURE_GEAR } from './equipment.js';
import { EQUIPMENT } from '../data/equipment.js';
import { piracyHour } from './piracy.js';
import { tradeDaily, loansDaily, eventOpps } from './trade.js';
import { auctionDaily } from './auction.js';
import { yardDealDaily } from './yarddeal.js';
import { councilContract, resolveProspect, sealedContract } from './prospect.js';
import { coverage, premiumPerDay } from './insurance.js';
import { patrolHour } from './patrols.js';
import { gainXp, aiTrain, hullWear, pointsEarned, pointsFree, xpSteps, fastRepair, trainingHour } from './crew.js';
import { realKnots, autoFuel, selfRepairMax, genNow, stepsOf, sealedTransponder, tankOf, isElectric, goodOpen, goodGen } from './tech.js';
import { boatShowDaily } from './boatshow.js';
import { newPassage, newTrident, tridentArrived, tridentAtSea, tridentDaily, tridentPassed, tridentUnload } from './trident.js';
import { spotKnots, spotsPassed } from './waypoints.js';
import { deadshipDaily, diveDone, wreckReached } from './deadship.js';
import { harbourOwner } from './trident/kit.js';
import { farArrival } from './far.js';
import { spare } from './trident/favour.js';
import { errandOnArrival, searchDone } from './trident/acts.js';
import { onward, stopsDaily } from './trident/stop.js';
import { SEARCH } from './trident/crate.js';
import { councilDelivered, mandateDaily } from './trident/mandate.js';
import { deliveredElsewhere, rivalElsewhere } from './trident/elsewhere.js';
import { tridentDay } from './trident/minds.js';
import { WARRANTY_DAYS, ELECTRIC, TECH_TRUST, TECH_START } from '../data/tech.js';
import { iceDaily, isSeasonal, iceOpen, escortFee, escortText, forecastText } from './ice.js';
import { darkOnArrival, darkDaily, maybeDarkOffer, darkPort, charityDelivered, aidVirtue, darkDrop } from './dark.js';
import { resolveContacts, endHideout, envelopeOnArrival, mafiaDaily } from './mafia.js';
import { bribeDaily } from './bribe.js';
import { brawlDaily } from './brawl.js';
import { stuntsCheck, tourArrived, tourUnload } from './stunts.js';
import { maybeBigOffer, bigCargo, bigDaily } from './bigjob.js';
import { honoursDaily, armadaHour, useMoralCredit, moralCredit, onDelivered, onPortDeal, onStain, onEliminated, onAid, onVoyageProfit, onTripPaid, DEEDS, HONOURS } from './honours.js';
import { levelsDaily, victoryDaily, victoryOn, navyWon, VICTORY, VICTORY_INFO } from './victory.js';
import { advisorsDaily, newAdvisor } from './advisors.js';
import { takeoverDaily, aiTakeover } from './takeover.js';
import { investorsDaily, aiCallInvestors } from './investors.js';
import { shadowDaily } from './shadow.js';
import { depotMonthly, liquidateDepot } from './depot.js';
import { AI_LEANINGS } from './ai.js';
import { pickStyle, styleOf } from '../data/aistyles.js';
import { money, numMax1, pctOf } from './format.js';
import { SAVE_VERSION } from './migrations.js';
import { moveOrder, orderMonthly, orderCrossing, orderOf, voyageOrder, ORDER } from './order.js';
import { councilDaily } from './council.js';
import { seaJobsDaily } from './seajobs.js';
import { familyDaily } from './family.js';
import { drawWorks, syncWorks, worksDaily } from './works.js';
import { emptySequels, sequelsDaily } from './sequels.js';
import { newPact, pactDaily, boardSales } from './pact.js';

const D = HOURS_PER_DAY;
export const COMPANY_COLORS = ['#e5484d', '#3e8ef7', '#2f8f2a', '#f76b15']; // ui/logos.js COLORS
export const COMPANY_LOGOS = ['ancre', 'phare', 'barre', 'rose'];
// Les niveaux de difficulté : la caisse de départ, l'habileté des concurrents (aiSkill, lue par sim/ai.js) et leurs ratés (data/aistyles.js).
export const DIFFICULTIES = {
  facile: { label: 'Facile', cash: 12e6, aiSkill: 0.7, text: '12 M$ au départ, concurrents prudents' },
  normal: { label: 'Normal', cash: 8e6, aiSkill: 1, text: '8 M$ au départ' },
  difficile: { label: 'Difficile', cash: 5e6, aiSkill: 1.3, text: '5 M$ au départ, concurrents redoutables' },
  tresdifficile: { label: 'Très difficile', cash: 5e6, aiSkill: 1.3, text: '5 M$ au départ, concurrents qui ne se trompent jamais' }, // les mêmes experts, sans raté (data/aistyles.js)
};
// Durée d'une partie, proposée d'abord : 10 ans (choix du propriétaire, 2026-12-22 ; 5 avant : la première victoire tombe vers
// l'an 9 ou 10, docs/balance/history.md).
export const DEFAULT_YEARS = 10;
export const DURATIONS = [
  { years: 5, label: '5 ans' }, { years: 10, label: '10 ans' }, { years: 0, label: 'Sans fin' },
];

export function newGame(opts, ctx) {
  const seed = opts.seed ?? ((Math.random() * 2 ** 32) >>> 0);
  const rng = new Rng(seed);
  syncWorks(null); // les ports tels que data/ports.js les décrit (une partie précédente a pu les agrandir, sim/works.js)
  const { market, ports } = eco.initMarket(rng);
  const state = {
    version: SAVE_VERSION, seed, t: 0, rng: 0, nextId: 1,
    settings: {
      duration: opts.duration ?? DEFAULT_YEARS,
      difficulty: opts.difficulty || 'normal',
      autoPause: opts.autoPause ?? true,
      // Conditions de victoire (toutes par défaut) ; le temps imparti départage si personne ne gagne.
      victories: { domination: true, reputation: true, legend: true, shadow: true, ...(opts.victories || {}) },
      // Issues définitives : une seule sauvegarde, réécrite à chaque événement (ui/save.js) ; choisi au départ.
      hardcore: !!opts.hardcore,
    },
    saveSeq: 0, // numéro de la dernière sauvegarde (issues définitives : un onglet en retard n'écrase pas la partie)
    market, ports, goodsHistory: [],
    companies: [], ships: [], contracts: [], used: [], orders: [],
    storms: [], portStorms: {}, canals: {}, strikes: {}, news: [], goodsOpen: [], gearOpen: [], over: null, payments: [], receivables: [], trustReport: null,
    seaOrder: null, council: null, // ordre des mers (sim/order.js) et conseil maritime (sim/council.js), créés au premier besoin
    seaJobs: { on: false, next: 0 }, // missions spéciales de l'ordre des mers (sim/seajobs.js)
    piracy: { boosts: [] }, // vagues de piraterie en cours (sim/piracy.js)
    bigJobs: [], oilGlut: null, // grosses affaires de l'année (sim/bigjob.js), brut volé sur le marché (events.js)
    boatShow: null, boatShowLast: null, // défilé du salon naval annoncé, et le dernier jugé (sim/boatshow.js)
    passage: newPassage(), // les mots de l'hôte de passage (ui/guestwords.js)
    trident: newTrident(), // le Trident des Sept Mers : défi de l'été, victoires, ports gagnés (sim/trident.js)
    maxCalls: { list: [], errs: {} }, // appels à Max Mako avant un achat (sim/maxcall.js)
    lots: [], dubiousLots: [], auction: null, yardDeal: null, followUps: [], aidCalls: [], reefs: {}, war: [], navy: null, supplies: [], gangsOut: {}, // lots soldés et louches (trade.js), enchères (auction.js), commande annulée (yarddeal.js), fins d'histoires (events.js), appels d'aide (dark.js), récifs blanchis (reefs.js), coups du QG stratégique (warroom.js), opérations de la marine et ports libres de leur gang (navy.js), livraisons aux pirates (supplies.js)
  };
  state.sequels = emptySequels(); // les suites des opportunités (sim/sequels.js)
  state.works = drawWorks(seed, 0, state.settings.duration); // grands travaux de la partie (sim/works.js), tirés à part
  syncWorks(state);
  const diff = DIFFICULTIES[state.settings.difficulty];
  // Tempérament de chaque IA : le chemin de victoire qu'elle poursuit (variés dans une même partie).
  const leanings = [...AI_LEANINGS];
  for (let i = leanings.length - 1; i > 0; i--) { const j = rng.int(0, i); [leanings[i], leanings[j]] = [leanings[j], leanings[i]]; }
  // Le tempérament suit le port d'attache : l'IA d'un port de l'ombre vise la flotte fantôme, celle d'une
  // place financière la domination, celle d'une ville verte la réputation, celle d'un chantier national bâtit
  // (échanges sans tirage : la suite aléatoire ne change pas ; un tempérament déjà placé n'est plus déplacé).
  // Les dirigeants (sim/leaders.js, data/leaders.js) : leur plan, tiré à part (la suite aléatoire de la partie ne bouge pas),
  // donne leur tempérament ; ils ne prennent pas part aux échanges de tempérament ci-dessous.
  const planRng = new Rng((seed ^ 0x1eade5) >>> 0);
  const seats = opts.companies.map((c) => {
    if (c.human || !c.leader) return c;
    const plan = rollPlan(planRng, c.leader, state.settings.victories);
    return { ...c, plan, leaning: PLAN_LEANING[plan] };
  });
  const aiSlots = seats.filter((c) => !c.human && !c.leaning), fixed = new Set();
  const want = (kind, lean) => {
    const k = aiSlots.findIndex((c) => portKind(c.homePort) === kind), cur = leanings.indexOf(lean);
    if (k < 0 || cur < 0 || k >= leanings.length || portKind(aiSlots[cur]?.homePort) === kind || fixed.has(k) || fixed.has(cur)) return;
    [leanings[k], leanings[cur]] = [leanings[cur], leanings[k]];
    fixed.add(k);
  };
  want('ombre', 'ombre');
  want('place', 'conquerant');
  want('verte', 'vertueux');
  want('chantier', 'batisseur');
  let nextLeaning = 0;
  // Style de jeu de chaque IA (data/aistyles.js), tiré à part pour ne pas décaler la suite aléatoire de la partie.
  const styleRng = new Rng((seed ^ 0x5717e5) >>> 0), stylesTaken = [];
  seats.forEach((c, i) => {
    // c.leaning : imposé (tests) ; 'neutre' : aucun chemin particulier (et pas de style, sauf c.style imposé).
    const leaning = c.human ? null : c.leaning === 'neutre' ? null : (c.leaning || leanings[nextLeaning++ % leanings.length]);
    const style = c.human || c.leader ? null : c.style || (leaning ? pickStyle(styleRng, leaning, stylesTaken) : null); // un dirigeant n'a pas de style : son but d'abord
    if (style) stylesTaken.push(style);
    const flag = PORTS[c.homePort].flag;
    state.companies.push({
      id: i, name: c.name, captain: c.captain || '', color: c.color || COMPANY_COLORS[i], logo: c.logo || COMPANY_LOGOS[i], human: !!c.human, mood: c.mood || null,
      homePort: c.homePort, flag, cash: diff.cash, debt: 0,
      reputation: Math.min(START_TRUST, startVirtue(flag)), confidence: START_TRUST, virtue: startVirtue(flag),
      portsServed: [c.homePort], delivered: 0, late: 0, bankrupt: false, bankNotice: 0, emptyUntil: 0, autoFuel: { fuel: null, elec: null }, depot: null, brokerAlerts: [], futureDone: [], hullBans: {}, lastBuyout: null, perShip: null, siegeTold: false, autoRepay: 0, creditOn: false, taxLoss: 0, taxWarned: 0, sizeWarned: [], riskWarned: {}, bidWait: {}, legendHold: null, legendTold: null, stunts: null, repNavy: null, hostileSeen: false,
      harbours: [], guests: [], // les ports gagnés chez Petruța (sim/trident/prizes.js) ; ceux de ses associées, un été (pairs.js)
      mandate: null, // la parole de Grace : un an de contrats du Conseil maritime (sim/trident/mandate.js)
      sealBroken: false, // sa cargaison confidentielle vendue à un gang (sim/trident/elsewhere.js)
      favour: null, // un ami de Viktor : la prochaine punition effacée (sim/trident/favour.js)
      rel: { d: 0, s: 0 }, secretInfamy: 0, bigNext: 0, bigAskAt: null, tipT: {}, helms: 0, family: { until: {}, next: {}, lost: 0 }, papersT: [], partner: {}, cover: null, trustQ: { start: START_TRUST, vStart: startVirtue(flag), onTime: 0, late: 0, byClient: {}, vBy: {}, vPay: 0 },
      month: emptyBook(), lastMonth: emptyBook(), total: emptyBook(), stockMark: 0, history: [], marks: null, lastLetter: null,
      ashore: [], // les équipages qui attendent un navire (sim/crewmove.js)
      chron: [], // les grands moments, pour « La une de la partie » à la fin (sim/core.js chron)
      // Certaines compagnies de l'ordinateur sont « audacieuses » : elles prennent des colis discrets (selon leur style).
      ai: c.human ? null : { skill: diff.aiSkill, nextFleet: rng.int(1, 5) * D, daring: leaning === 'ombre' || (leaning !== 'vertueux' && rng.chance(styleOf({ ai: { style } }).daring)), leaning, style, leader: c.leader ? newLeader(c.leader, c.plan) : null },
      advisor: c.human ? newAdvisor() : null, // conseiller (sim/advisors.js) : Petruța, choisi pour de bon après le premier contrat encaissé
    });
  });
  for (const c of state.companies) c.pact = newPact(state, c); // pacte des actionnaires (sim/pact.js) : la charte de l'an 1
  for (const c of state.companies) if (c.human) c.marks = newMarks(state, c); // le début du premier trimestre et de la première année (sim/periods.js)
  for (let d = 0; d < 3; d++) eco.dailyMarketUpdate(state, rng);
  eco.refreshContracts(state, ctx, rng, true);
  // Dans chaque port d'attache, quelques contrats à la portée des petits navires du départ.
  for (const c of state.companies) {
    for (const type of ['caboteur', 'caboteur', 'polyvalent']) {
      // Port saisonnier : au port ouvert le plus proche. Destinations à portée d'une traite de ce modèle.
      const from = startPort(c.homePort), T = SHIP_TYPES[type];
      const reach = (to) => (ctx.distanceInfo(from, to, ctx.closedCanals(state, T.draft))?.nm ?? Infinity) <= eco.serviceRangeNm(type);
      for (let tries = 0; tries < 6; tries++) {
        const k = eco.makeContract(state, ctx, rng, from, type, { reach });
        if (k) { k.minRep = 0; k.expires = Math.max(k.expires, state.t + 10 * D); state.contracts.push(k); break; }
      }
    }
  }
  refreshUsedMarket(state, rng, true);
  dailyStorms(state, rng);
  news(state, 'Le marché du fret ouvre. Achetez un premier navire chez le courtier !', { kind: 'event' });
  recordHistory(state);
  state.rng = rng.s;
  return state;
}

// ---------- Marché de l'occasion ----------
// Prix d'une annonce d'occasion, en part de la cote : jamais en dessous (une annonce sous la cote se revendait
// aussitôt avec bénéfice, et l'achat faisait monter la valeur nette : playtest du 28 novembre 2026).
const LISTING_MARKUP = [1.0, 1.1];
function makeListing(state, rng, port, typeId, ageRange, condRange) {
  const T = SHIP_TYPES[typeId];
  const age = rng.range(...ageRange);
  const condition = stepCondition(rng.range(...condRange)); // au cran du carnet d'avaries (sim/defects.js)
  // Génération de son année de construction (data/tech.js), sans options : un navire de 2031 revendu garde ses voiles.
  const builtT = state.t - age * 365 * D, year = yearOf(builtT), gen = year > TECH_START ? year : 0;
  const fake = { type: typeId, builtT, condition, gen };
  const price = Math.round((eco.shipValue(state, fake) * rng.range(...LISTING_MARKUP)) / 10000) * 10000;
  const id = state.nextId++;
  return {
    id, type: typeId, age: Math.round(age * 10) / 10, condition, port, price, gen, look: pickLook(typeId, year, id),
    name: pickShipName(state, rng, PORTS[port].flag), until: state.t + rng.int(20, 45) * D, // nom de la langue du port
  };
}

// Annonces de départ : réservées un mois à la compagnie du port d'attache (actions.listingOpen).
const STARTER_DAYS = 30;

function refreshUsedMarket(state, rng, initial = false, notes = null) {
  state.used = state.used.filter((l) => l.until > state.t);
  const firstNew = state.nextId;
  if (initial) {
    // De quoi démarrer dans chaque port d'attache : un caboteur fatigué et un cargo plus grand.
    for (const c of state.companies) {
      // (des coques en fin de carrière : à peu près 2,3 M$ et 4,5 M$, à la portée d'un débutant)
      const home = startPort(c.homePort); // port saisonnier, gelé en janvier : au port ouvert le plus proche
      const starter = (l) => state.used.push(Object.assign(l, { for: c.id, forUntil: state.t + STARTER_DAYS * D, until: Math.max(l.until, state.t + STARTER_DAYS * D) }));
      starter(makeListing(state, rng, home, 'caboteur', [22, 26], [62, 78]));
      const r = rng.next();
      if (r < 0.25) {
        // Un vieux cargo des années 60 : presque donné, mais assoiffé.
        starter(makeListing(state, rng, home, 'cargo_ancien', [38, 43], [52, 68]));
      } else {
        const second = PORTS[home].terminals.includes('liquide') && r < 0.45 ? 'petrolier_mr' : 'polyvalent';
        starter(makeListing(state, rng, home, second, second === 'petrolier_mr' ? [22.5, 24] : [23, 26], [58, 75]));
      }
    }
  }
  // Plus de petits navires que de géants sur le marché ; les modèles anciens sont rares et très âgés.
  const types = Object.entries(SHIP_TYPES).map(([id, T]) => [id, T.vintage ? 0.7 : Math.pow(T.price, -0.3)]);
  while (state.used.length < 16 + state.companies.length) {
    const typeId = rng.weighted(types);
    const T = SHIP_TYPES[typeId];
    const ports = PORT_IDS.filter((p) => eco.servesType(p, typeId) && !isSeasonal(p)); // pas de navire à vendre dans les glaces
    if (T.vintage) state.used.push(makeListing(state, rng, rng.pick(ports), typeId, [26, 42], [35, 72]));
    else state.used.push(makeListing(state, rng, rng.pick(ports), typeId, [2, T.life - 4], [45, 96]));
  }
  if (notes) alertBroker(state, notes, state.used.filter((l) => l.id >= firstNew));
}

// Salon naval (course technologique, sim/tech.js) : chaque 1er janvier, les chantiers présentent les progrès de
// l'année ; les navires commandés ensuite les emportent. La fenêtre (ui/tech.js) dit aussi les étapes suivantes.
function techShow(state, notes) {
  const today = dateOf(state.t), year = genNow(state), steps = stepsOf(year);
  if (today.getUTCMonth() !== 0 || today.getUTCDate() !== 1 || !steps.length) return;
  const [a, b] = steps.map((s) => s.name.toLowerCase());
  news(state, b ? `Salon naval ${year} : ${a} et ${b} sur les navires neufs.` : `Salon naval ${year} : ${a} sur les navires neufs.`, { kind: 'event' });
  notes.push({ kind: 'techshow', year });
}

// Une marchandise d'avenir arrive (une tous les neuf mois, data/goods.js `future`) : une ligne de nouvelles et, pour
// chaque compagnie humaine, une note `newgood` (la scène d'arrivée, ui ; sans scène, le message). Chaque marchandise
// une seule fois (state.goodsOpen) : une partie chargée ne rejoue pas celles déjà arrivées (sim/migrations.js).
function goodsArrive(state, notes) {
  for (const g of FUTURE_GOODS) {
    if (state.goodsOpen.includes(g) || !goodOpen(state, g)) continue;
    state.goodsOpen.push(g);
    const n = Object.keys(FUTURE_ROUTES[g].exp).length, gen = goodGen(g);
    const text = `Nouvelle marchandise : ${GOODS[g].name}. Contrats d'avenir au départ de ${n} ports, pour les navires de ${gen} ou plus récents.`;
    news(state, text, { kind: 'event' });
    for (const c of state.companies) if (c.human && !c.bankrupt) notes.push({ kind: 'newgood', company: c.id, good: g, text });
  }
}

// Un équipement d'avenir arrive (data/equipment.js `from`, choix du propriétaire 2026-12-13) : une ligne de nouvelles
// et, pour chaque compagnie humaine, une note `newgear` (son film, ui ; sans scène, le message). Chacun une seule fois
// (state.gearOpen) : une partie chargée ne rejoue pas ceux déjà arrivés (sim/migrations.js).
const GEAR_NEWS = {
  ia: 'Les IA de bord deviennent conscientes… de leur utilité. Elles s\'installent au chantier, et les équipages peuvent tout leur confier : deux points d\'expérience de plus, à gagner en mer.',
  rotors: 'Ce n\'est pas un poisson d\'avril : les chantiers posent désormais des rotors à vent sur les navires en service. Moins de carburant, et la presse applaudit.',
  nanos: 'Nanomachines : les chantiers les injectent désormais dans les navires en service. Chaque mois, ils réparent une avarie mineure du carnet, jusqu\'à 80 %.',
};
function gearArrives(state, notes) {
  for (const id of FUTURE_GEAR) {
    if (state.gearOpen.includes(id) || !gearOpen(state, id)) continue;
    state.gearOpen.push(id);
    const text = GEAR_NEWS[id] || `Nouvel équipement au chantier : ${EQUIPMENT[id].name}.`;
    news(state, text, { kind: 'event' });
    for (const c of state.companies) if (c.human && !c.bankrupt) notes.push({ kind: 'newgear', company: c.id, gear: id, text });
  }
}

// Alertes du courtier (sim/brokeralerts.js) : une notification par compagnie quand de nouvelles
// annonces correspondent ; « Voir » ouvre le courtier sur la première.
function alertBroker(state, notes, fresh) {
  for (const c of state.companies) {
    if (!c.human || c.bankrupt || !c.brokerAlerts.length) continue;
    const hits = fresh.filter((l) => act.listingOpen(state, l, c.id) && c.brokerAlerts.some((a) => matchesAlert(a, l)));
    if (!hits.length) continue;
    const l = hits[0], T = SHIP_TYPES[l.type];
    notes.push({ kind: 'broker', company: c.id, listingId: l.id, text: hits.length > 1
      ? `Alerte courtier : ${hits.length} navires trouvés, dont un ${T.name.toLowerCase()} à ${portName(l.port)} pour ${money(l.price)}.`
      : `Alerte courtier : un ${T.name.toLowerCase()} à ${portName(l.port)} pour ${money(l.price)}.` });
  }
}

// ---------- Avancée du temps ----------
// Renvoie la liste des notifications utiles à l'interface (navire disponible, naufrage...).
// Filet de sécurité : dans le jeu (main.js pose ctx.onError), une erreur d'un morceau de l'heure ou du jour est signalée et
// le reste continue, au lieu d'arrêter la partie. Sans ctx.onError (tests, robots, outils), l'erreur sort : on la voit.
function safely(ctx, run) {
  if (!ctx.onError) { run(); return; }
  try { run(); } catch (e) { ctx.onError(e); }
}
export function tick(state, ctx, hours = 1) {
  if (state.over) return [];
  setLifted(state.embargo?.lifted); // embargos levés de cette partie (data/sanctions.js)
  syncWorks(state); // ports agrandis par les grands travaux de cette partie (sim/works.js)
  const rng = new Rng(state.rng);
  const notes = [];
  for (let h = 0; h < hours && !state.over; h++) {
    const before = state.companies.map((c) => c.cash);
    safely(ctx, () => stepHour(state, ctx, rng, notes));
    lowCash(state, before, notes);
  }
  if (state.queuedNotes?.length) { notes.push(...state.queuedNotes); state.queuedNotes = []; } // étoiles des gangs (sim/mafia.js) et autres notes mises de côté
  state.rng = rng.s;
  return notes;
}

// Trésorerie qui passe sous BANK.lowCash pendant que le temps tourne (une amende, une saisie, les frais du jour ; pas un
// achat du joueur, fait entre deux heures) : le jeu s'arrête (ui/pause.js, sans reprise automatique). Revient au-dessus, puis
// repasse dessous : il s'arrête de nouveau.
function lowCash(state, before, notes) {
  state.companies.forEach((c, i) => {
    if (c.human && !c.bankrupt && before[i] >= BANK.lowCash && c.cash < BANK.lowCash) {
      const room = creditRoom(state, c);
      notes.push({ kind: 'lowCash', company: c.id, text: room >= BANK.lowCash
        ? `Trésorerie sous ${money(BANK.lowCash)} : le temps s'arrête. Encaissez ou vendez avant de repartir ; sous zéro, votre crédit libre (${money(room)}) paiera la suite.`
        : `Trésorerie sous ${money(BANK.lowCash)} : le temps s'arrête. Encaissez ou vendez avant de repartir : votre crédit est épuisé, et un découvert coûte ${pctOf(BANK.overdraft)} par an.` });
    }
  });
}

// Les contrats gardés pour un navire libre à quai : famille d'abord chez lui (home.js), vers un port qu'il atteint d'une traite ; ceux du
// Conseil maritime partout, l'année qui suit la nuit du Trident de Grace (prospect.js councilContract).
function offerReserved(state, ctx, rng, ship) {
  sealedContract(state, ctx, rng, ship);
  councilContract(state, ctx, rng, ship);
  familyContract(state, ctx, rng, ship, (to) => act.legInReach(state, ctx, ship, ship.port, to));
}
function note(state, notes, kind, ship, text) {
  const company = companyOf(state, ship);
  if (!company.human) return;
  if (kind === 'idle' && onOrders(ship)) return; // ligne régulière ou capitaine à la barre : il repart sans vous (sinon il appelle)
  notes.push({ kind, shipId: ship.id, company: company.id, text });
}

// Une formation de l'équipage se termine (sim/crew.js trainingHour) : une ligne dans le carnet du navire, et un message court à son joueur, avec
// la ligne régulière si ce niveau vient de l'ouvrir.
function crewTrained(state, notes, ship) {
  const line = canLine(ship), level = trainingHour(state, ship);
  if (level == null) return;
  const { name } = CREW_LEVELS[level];
  shipLog(state, ship, `Équipage : ${name.toLowerCase()}`);
  note(state, notes, 'trained', ship, !line && canLine(ship) ? `${ship.name} : ${name.toLowerCase()} terminée. La ligne régulière est débloquée (rangée Ordres, en haut de sa fiche).` : `${ship.name} : ${name.toLowerCase()} terminée.`);
}

// Un point d'expérience vient d'être gagné, en mer (gainXp) ou à quai dans un port nouveau (ship.crewUp).
// Équipage d'un joueur : un message animé (ui/notes-ships.js) et une ligne dans le journal, comme un achat de navire ; pas de message
// si le joueur a déjà choisi la spécialité entre-temps.
function crewPoint(state, notes, ship) {
  const co = companyOf(state, ship);
  if (!co.human) { aiTrain(ship, SHIP_TYPES[ship.type].holds); return; }
  if (pointsFree(ship) > 0) note(state, notes, 'crew', ship, `L'équipage du ${ship.name} a gagné en expérience : une spécialité à choisir (fiche du navire → Équipage).`);
  news(state, `L'équipage du ${ship.name} (${co.name}) gagne un point d'expérience : ${pointsEarned(ship)} sur ${xpSteps(ship).length}.`, { company: co.id, kind: 'fleet' });
}

function stepHour(state, ctx, rng, notes) {
  state.t += 1;
  moveStorms(state);
  portStormHour(state, rng, notes); // ouragans sur les ports : annonce 24 h avant, fermeture, réouverture (sim/hurricanes.js)
  for (const ship of [...state.ships]) safely(ctx, () => shipHour(state, ctx, rng, ship, notes));
  for (const o of [...state.orders]) if (o.due <= state.t) deliverOrder(state, rng, o, notes);
  boardSales(state, ctx, notes); // le navire que le conseil vend après une promesse rompue part dès qu'il est libre (sim/pact.js), avant tout nouvel ordre
  const say = (kind, ship, text) => note(state, notes, kind, ship, text);
  for (const ship of state.ships) safely(ctx, () => {
    const c = companyOf(state, ship);
    if (!c.human && !c.bankrupt && isIdle(ship)) (leaderOf(c) ? leaderShipIdle : aiShipIdle)(state, ctx, rng, ship); // un dirigeant (sim/leaders.js) joue avec son cerveau
    else if (c.human && !c.bankrupt && ship.orders) ordersHour(state, ctx, ship, say); // ordres permanents des joueurs (sim/orders.js)
  });
  armadaHour(state); // L'Armada : navires de chaque compagnie au travail en même temps (sim/honours.js)
  if (state.t % D === 0) daily(state, ctx, rng, notes);
}
function shipHour(state, ctx, rng, ship, notes) {
  const h = ship.hours || (ship.hours = { laden: 0, ballast: 0, port: 0, laidup: 0 });
  if (ship.status === 'sea') h[hasCargo(ship) ? 'laden' : 'ballast']++;
  else h[ship.status === 'laidup' ? 'laidup' : 'port']++;
  const sh = shipTrack(state, ship).h, a = activityOf(ship); // emploi du temps détaillé
  sh[a] = (sh[a] || 0) + 1;
  if (ship.crewUp) { ship.crewUp = false; crewPoint(state, notes, ship); }
  if (ship.training) crewTrained(state, notes, ship);
  if (ship.status === 'sea') sailHour(state, ctx, rng, ship, notes);
  else if (ship.status === 'port') portHour(state, ctx, rng, ship, notes);
}

// Fin des travaux : les avaries réparées quittent le carnet, les rapiécées redeviennent mineures (sim/defects.js).
// repairTo : réparation commencée avant le carnet (sauvegarde de la version 8), faite sur les avaries les plus urgentes.
function finishRepairs(state, ship) {
  if (ship.repairJobs) applyJobs(ship, ship.repairJobs, state.t);
  if (ship.repairTo != null) applyJobs(ship, idsToReach(ship, ship.port, ship.repairTo, { anyYard: true }).map((id) => ({ id, how: 'fix' })), state.t);
  ship.repairJobs = null;
  ship.repairTo = null;
}
// Nouvelles avaries au carnet : une ligne au journal du navire ; une avarie 🏛 (le navire serait immobilisé s'il était
// inspecté) le dit tout de suite au joueur (règle 1).
function newDefects(state, notes, ship, list) {
  for (const e of list) {
    shipLog(state, ship, e.s && DEFECTS[e.id].worse ? `Avarie aggravée : ${defectName(e).toLowerCase()}` : `Nouvelle avarie : ${defectName(e).toLowerCase()}`);
    if (DEFECTS[e.id].legal) note(state, notes, 'info', ship, `Nouvelle avarie 🏛 sur le ${ship.name} : « ${defectName(e)} ». S'il est inspecté, il sera immobilisé jusqu'à sa réparation.`);
  }
}

function portHour(state, ctx, rng, ship, notes) {
  const T = SHIP_TYPES[ship.type];
  ship.fuel = Math.max(0, ship.fuel - T.idleBurn / D);
  // Le pont s'use au chargement et au déchargement (grues, panneaux, amarres : sim/defects.js).
  if ((ship.busyWhat === 'chargement' || ship.busyWhat === 'déchargement') && state.t < ship.busyUntil && ship.defects) {
    newDefects(state, notes, ship, wearPart(ship, 'pont', eco.wearPerHour(eco.ageYears(state, ship)) * DEFECT.handHour * hullWear(ship, 'pont'), rng, state.t));
  }
  if (ship.busyWhat && state.t >= ship.busyUntil) {
    const what = ship.busyWhat;
    ship.busyWhat = null;
    if (what === 'installation') ship.refit = null; // file du chantier terminée
    if (what === 'saisie') caseDue(state, rng, ship, (text) => note(state, notes, 'info', ship, text)); // douane restée sans réponse
    if (['saisie', 'otages', 'confisqué', 'recrutement'].includes(what) && ship.pendingDelivery && ship.cargo) {
      act.startBusy(state, ship, 'déchargement', eco.handlingHours(ship.port, ship.cargo.hold, ship.cargo.qty, ship.type));
      return;
    }
    if (what === SEARCH) searchDone(state, ship, notes); // la caisse de Viktor (sim/trident/acts.js)
    if (what === 'démarchage') { resolveProspect(state, ctx, rng, ship, notes); return; } // ses commerciaux ont fini : le résultat suffit
    if (what === 'contacts') { resolveContacts(state, ctx, rng, ship, notes); return; } // ses contacts reviennent, avec ou sans travail (sim/mafia.js)
    if (what === 'planque') endHideout(state, ctx, rng, ship, notes); // fin de la planque : la paie, ou la police et le départ à vide (sim/mafia.js)
    if (what === 'déchargement' && ship.pendingDelivery) deliverContract(state, ship, rng, notes);
    // Cales vides dans un port louche sous embargo : les gangs peuvent proposer une affaire.
    // La grosse affaire de l'année passe avant (sim/bigjob.js) : une seule proposition des gangs par escale.
    if (what === 'déchargement' && darkPort(ship.port) && !maybeBigOffer(state, ctx, rng, ship, ship.port, notes, note)) maybeDarkOffer(state, ctx, rng, ship, ship.port, notes, note);
    if (what === 'réparation' || what === 'détention' || what === 'refonte') finishRepairs(state, ship);
    // Navire retenu par les inspecteurs : la remise en état commence après le déchargement.
    if (ship.detention) { act.startBusy(state, ship, 'détention', ship.detention.hours); ship.detentionStart = state.t; ship.detention = null; return; }
    if (errandOnArrival(state, ship)) return; // un port à fouiller, une pièce à charger pour le défi : avant le départ programmé
    if (ship.plan) { sailOn(state, ctx, ship, notes); return; }
    const labels = { chargement: 'a terminé son chargement', 'déchargement': 'a terminé son déchargement', 'réparation': 'est réparé', 'réarmement': 'est réarmé', 'détention': 'est remis en état et libéré par les inspecteurs', saisie: 'est libéré par la douane', installation: 'a son nouvel équipement', retenue: 'est enfin autorisé à repartir', otages: 'est libéré par ses ravisseurs', 'confisqué': 'est rendu par la justice', recrutement: 'a un nouvel équipage', inspection: 'a passé son inspection', refonte: 'sort de sa grande refonte', 'papiers réécrits': 'a ses papiers réécrits', soudure: 'a son nouveau numéro', 'pièce': 'a chargé sa pièce pour le grand ouvrage', planque: 'a fini sa planque', abri: 'peut repartir, le port rouvre', convalescence: 'a son équipage remis sur pied', mission: 'rentre de sa mission pour le QG stratégique' };
    if (what === 'inspection' && ship.fakeCert?.t >= state.t - SURVEY.fake.hours - 1) labels.inspection = 'a ses nouveaux certificats';
    if (what !== 'chargement' && lotOnArrival(state, ctx, ship, notes)) return; // libéré : le lot soldé l'attendait
    offerReserved(state, ctx, rng, ship); // famille d'abord, Conseil maritime : un contrat l'attend
    note(state, notes, 'idle', ship, `Le ${ship.name} ${labels[what] || 'est prêt'} à ${portName(ship.port)}.`);
  }
}

// Le départ programmé (ship.plan), une fois le navire libre.
function sailOn(state, ctx, ship, notes) {
  // Port fermé par un ouragan (sim/hurricanes.js) : le départ attend la réouverture.
  if (portClosed(state, ship.port)) { ship.busyWhat = 'abri'; ship.busyUntil = portStormOf(state, ship.port).until; return; }
  rivalElsewhere(state, ctx, ship); // la cargaison confidentielle du Conseil, à bord d'une compagnie de l'ombre
  const { to, speed } = ship.plan, r = act.runPlan(state, ctx, ship);
  if (r.ok) { note(state, notes, 'depart', ship, `Le ${ship.name} appareille.`); return; }
  const n0 = notes.length;
  note(state, notes, 'idle', ship, `Le ${ship.name} n'a pas pu appareiller : ${r.msg}`);
  // Pas de quoi payer le plein : le son de la tasse vide, et l'allure à laquelle il peut partir quand même (bouton du message).
  if (notes.length > n0 && r.why === 'carburant-fonds') Object.assign(notes[n0], { noFuelCash: true, to, slow: act.topSpeed(state, ctx, ship, to, speed, true) });
}

function sailHour(state, ctx, rng, ship, notes) {
  const T = SHIP_TYPES[ship.type];
  const v = ship.voyage;
  let route = ctx.shipRoute(ship);
  const company = companyOf(state, ship);
  if (!route) { arrive(state, ctx, ship, notes, rng); return; }
  // Au mouillage devant un port fermé par un ouragan (sim/hurricanes.js) : il entre à la réouverture.
  if (v.anchor) {
    if (portClosed(state, v.to)) { ship.fuel = Math.max(0, ship.fuel - T.idleBurn / D); return; }
    v.anchor = false;
    arrive(state, ctx, ship, notes, rng);
    return;
  }

  // En attente devant un canal fermé.
  if (v.waitCanal) {
    if (ctx.closedCanals(state, ship).includes(v.waitCanal)) { ship.fuel = Math.max(0, ship.fuel - T.idleBurn / D); return; }
    note(state, notes, 'info', ship, `Le ${ship.name} peut enfin franchir le ${CANAL_NAMES[v.waitCanal]}.`);
    v.waitCanal = null;
  }
  if (ship.hijacked) v.stalledUntil = Math.max(v.stalledUntil, state.t + D); // retenu tant que la rançon n'est pas payée (sim/piracy.js), même plus d'un an
  // Immobilisé par une avarie.
  if (v.stalledUntil > state.t) { if (v.dive == null) ship.fuel = Math.max(0, ship.fuel - T.idleBurn / D); return; } // une plongée ne vide pas ses soutes : il n'a que de quoi finir sa route
  if (v.dive != null) diveDone(state, ship, notes, note); // la plaque de l'épave est à bord (sim/deadship.js)
  // Démarrage raté (compresseur de lancement usé, sim/defects.js) : l'appareillage attend quelques heures.
  if (!v.started && v.progress === 0) {
    v.started = true;
    const odds = portOdds(ship, 'depart');
    if (odds && rng.chance(odds)) {
      v.stalledUntil = state.t + rng.int(DEFECT.departDelay[0], DEFECT.departDelay[1]);
      note(state, notes, 'breakdown', ship, DEFECTS.compresseur.text(ship.name));
      shipLog(state, ship, `Démarrage raté à ${portName(v.from)}`);
      return;
    }
  }
  // Relâché par les pirates après la rançon : la nouvelle donne la fin de l'histoire.
  if (v.released) {
    news(state, `Le ${ship.name} (${company.name}) a été relâché par les pirates après ${Math.max(1, Math.round((state.t - v.released.t0) / D))} jours de captivité. Il reprend sa route.`, { company: company.id, kind: 'event' });
    v.released = null;
  }
  // Ouragan devant (sim/hurricanes.js) : contourner ou traverser. Le navire attend votre décision, ou qu'il passe.
  const say = (kind, text, extra) => { const n0 = notes.length; note(state, notes, kind, ship, text); if (notes.length > n0) Object.assign(notes[n0], extra); };
  if (hurricaneHour(state, ctx, ship, say)) return;
  route = ctx.shipRoute(ship); // le détour, s'il vient d'être choisi

  const pos = pointAlong(route, v.progress);
  if (company.human && icebergDue(state, ship) && icebergWaters(pos.lon, pos.lat)) { icebergSinks(state, ctx, ship, notes, pos); return; }
  if (state.trident?.now) tridentAtSea(state, ship, pos, notes); // le défi de l'été : des baleines tout près (sim/trident.js)
  const wx = weatherAt(state, pos.lon, pos.lat, skipOf(ship)); // un ouragan contourné ne le touche pas
  // Ouragan traversé par choix : 80 % de la vitesse, et ses dégâts une fois (crossingHit) au lieu du gros temps.
  const crossing = !!wx.storm && v.hurr?.[wx.storm.id]?.c === 'cross';
  const slowed = wx.force >= 7 ? Math.max(0.45, 1 - (wx.force - 6) * 0.08) : 1;
  const speedFactor = crossing ? Math.max(HURRICANE.speed, slowed) : slowed;
  const pace = v.spots ? spotKnots(v, v.speed) : v.speed; // ralenti autour d'un point choisi (sim/waypoints.js)
  const step = realKnots(ship, pace) * speedFactor; // mécaniciens experts, moteurs rapides : un peu plus vite ; avaries des machines : moins
  // L'équipage apprend en mer : un point de spécialité à chaque palier.
  if (gainXp(ship, 1, seaLearnK(companyOf(state, ship)))) crewPoint(state, notes, ship); // nation de marins : plus vite

  // Canal fermé pendant le voyage : on s'arrête devant.
  for (const c of route.canals) {
    const at = route.canalAt?.[c];
    if (at == null || v.progress > at || v.progress + step < at) continue;
    // Passage du Nord-Est : si la glace arrive avant le navire (retard en route), un brise-glace
    // l'escorte (on n'attend pas l'été devant la banquise).
    if (c === 'nsr') {
      if (!v.nsrEscort && !v.polar && !iceOpen(state, 'nsr', state.t, ship)) { // polar : « Maître du Nord » au départ (record « Le brise-glace »)
        const fee = escortFee(ship);
        v.nsrEscort = true;
        if (fee) book(state, company, -fee, 'ports', ship);
        shipLog(state, ship, `Escorte d'un brise-glace dans le passage du Nord-Est : ${escortText(ship, state, fee)}`);
        note(state, notes, 'info', ship, `Les glaces sont revenues avant le ${ship.name} dans le passage du Nord-Est : un brise-glace l'escorte (${escortText(ship, state, fee)}).`);
      }
      continue;
    }
    if (ctx.closedCanals(state, ship).includes(c)) {
      v.progress = at;
      v.waitCanal = c;
      note(state, notes, 'info', ship, `Le ${ship.name} est bloqué devant le ${CANAL_NAMES[c]} fermé. Il attendra la réouverture.`);
      shipLog(state, ship, `Bloqué devant le ${CANAL_NAMES[c]}`);
      return;
    }
    v.canal = c; // franchi : la route redessinée derrière lui (un ouragan contourné) ne le dit plus ; l'exploit du tour du monde le lit (sim/stunts.js)
  }

  const age = eco.ageYears(state, ship);
  if (!T.sail) v.slow = slowMiles(v.slow, Math.min(step, Math.max(0, route.nm - v.progress)), v.speed, T.speed); // la vertu de l'allure économique, mille par mille
  v.progress += step;
  // Un point choisi vient de passer (sim/waypoints.js) : le rendez-vous des pirates (sim/supplies.js), une épave (sim/deadship.js), ou le défi de l'été.
  if (v.spots?.length) for (const s of spotsPassed(v)) { if (s.k === 'supply') supplyMet(state, rng, ship, notes, note); else if (s.k === 'wreck') wreckReached(state, ship, s, notes, note); else tridentPassed(state, ship, s, notes); }
  if (v.dive != null) return; // les plongeurs descendent
  ship.fuel -= (eco.burnPerDay(T, pace, age) * burnMod(ship) / D) * (1 + Math.max(0, wx.force - 6) * 0.06);

  // Usure : plus rapide pour un vieux navire, la coque par gros temps et dans les glaces, les machines à pleine vitesse.
  // Elle remplit le carnet d'avaries partie par partie (sim/defects.js) ; chaque partie a son équipage (la coque : les
  // spécialistes de l'entretien ; les machines : les mécaniciens experts, sim/crew.js hullWear) et le chantier de Rotterdam.
  const nearPort = coastPort(v, route.nm), icy = !!nearPort && isSeasonal(nearPort);
  const wear = eco.wearPerHour(age);
  const storm = wx.force >= 9 && !crossing ? (wx.force - 8) * 0.045 * (1 + (100 - ship.condition) / 100) : 0;
  newDefects(state, notes, ship, [
    ...wearPart(ship, 'coque', (wear * PARTS.coque.share + storm) * hullWear(ship, 'coque'), rng, state.t, icy),
    ...wearPart(ship, 'machines', wear * PARTS.machines.share * (v.speed / T.speed) ** 2 * hullWear(ship, 'machines'), rng, state.t),
  ]);

  if (crossing && wx.force >= HURRICANE.force) {
    const hit = crossingHit(state, rng, ship, wx.storm);
    if (hit) {
      v.storms.push(wx.storm.id);
      const boxes = ship.cargo?.hold === 'conteneurs', lost = hit.share >= 0.005;
      if (lost) { const st = (state.stats ??= { incidents: {}, detentions: 0, inspections: 0, sinkings: 0, uninsured: 0 }); st.incidents.tempete = (st.incidents.tempete || 0) + 1; }
      const cargo = !lost ? '' : boxes ? `, des conteneurs passés par-dessus bord (${pctOf(hit.share)} de la cargaison)` : `, ${pctOf(hit.share)} de la cargaison avariée`;
      newDefects(state, notes, ship, hit.defects);
      const n0 = notes.length;
      note(state, notes, 'incident', ship, `Le ${ship.name} traverse ${stormThe(wx.storm)} (force ${hit.force}) : la coque perd ${Math.round(hit.points)} points${cargo}.`);
      if (notes.length > n0) Object.assign(notes[n0], { storm: wx.storm.name, force: hit.force, lost: lost ? (boxes ? 'boxes' : 'cargo') : null });
      shipLog(state, ship, lost ? `${wx.storm.name} traversé : coque −${Math.round(hit.points)} points, cargaison avariée` : `${wx.storm.name} traversé : coque −${Math.round(hit.points)} points`);
    }
  }
  if (wx.storm && wx.force >= 9 && !crossing && !v.storms.includes(wx.storm.id)) {
    v.storms.push(wx.storm.id);
    // La cargaison souffre : conteneurs arrachés, cales qui prennent l'eau, chargement qui ripe.
    let lost = '';
    if (ship.cargo && rng.chance(0.25 + (wx.force - 9) * 0.12 + (100 - ship.condition) / 300)) {
      const d0 = ship.cargo.damage || 0, hit = rng.range(0.03, 0.08 + (wx.force - 9) * 0.06);
      ship.cargo.damage = Math.min(0.9, d0 + hit * (1 - d0));
      lost = ship.cargo.hold === 'conteneurs' ? `. Des conteneurs sont passés par-dessus bord (${pctOf(hit)} de la cargaison)`
        : `. Une partie de la cargaison est avariée (${pctOf(hit)})`; // le point final est mis par la phrase qui suit
      const st = (state.stats ??= { incidents: {}, detentions: 0, inspections: 0, sinkings: 0, uninsured: 0 });
      st.incidents.tempete = (st.incidents.tempete || 0) + 1;
    }
    const n0 = notes.length;
    note(state, notes, lost ? 'incident' : 'storm', ship, `Le ${ship.name} affronte ${articleStorm(wx.storm.name)} (force ${wx.force})${lost}.`);
    if (notes.length > n0) Object.assign(notes[n0], { storm: wx.storm.name, force: wx.force, lost: lost ? (ship.cargo.hold === 'conteneurs' ? 'boxes' : 'cargo') : null });
    shipLog(state, ship, `${wx.storm.name} : vent force ${wx.force}${lost ? ', cargaison avariée' : ''}`);
  }

  // Incidents : avarie, incendie, abordage, échouement, voie d'eau, gros temps…
  v.startCond ??= ship.condition;
  const inc = rollIncident(rng, ship, { age, force: wx.force, nearCoast: !!nearPort, icy });
  if (inc) {
    const st = (state.stats ??= { incidents: {}, detentions: 0, inspections: 0, sinkings: 0, uninsured: 0 });
    st.incidents[inc.kind] = (st.incidents[inc.kind] || 0) + 1;
    const hurt = incidentDamage(rng, ship, inc, state.t, wx.force); // ses dégâts entrent au carnet (sim/defects.js)
    if (inc.delayH) v.stalledUntil = state.t + inc.delayH;
    book(state, company, -inc.cost, inc.kind === 'machine' ? 'reparations' : 'sinistres', ship);
    if (inc.kind !== 'machine') costStat(state, 'incidents', inc.cost);
    if (inc.damage && ship.cargo) {
      const d = ship.cargo.damage || 0;
      ship.cargo.damage = Math.min(0.9, d + inc.damage * (1 - d));
    }
    if (inc.rep) changeTrust(company, inc.rep, 'incidents');
    const text = incidentText(inc, ship);
    // Échouement, abordage, voie d'eau ou incendie avec une cargaison polluante : une partie se déverse.
    if (inc.severe && inc.kind !== 'gros_temps' && ship.cargo && isPolluting(ship.cargo.good)) {
      const share = inc.kind === 'echouement' ? rng.range(0.03, 0.15) : rng.range(0.01, 0.08);
      spill(state, ship, company, pos, share, { coastPort: nearPort, notes, note });
      ship.cargo.qty = Math.round(ship.cargo.qty * (1 - share));
    }
    // Première phrase seulement, sans couper un nom de navire qui contient un point (« St. Malo »).
    const cut = text.replace(ship.name, '\u0000').split('.')[0].replace('\u0000', () => ship.name);
    shipLog(state, ship, cut);
    newDefects(state, notes, ship, hurt);
    if (inc.severe && rng.chance(sinkChance(ship.condition, wx.force, ship.crew) * (inc.kind === 'incendie' ? equipMod(ship, 'fireSink') : 1))) {
      sink(state, ctx, ship, notes, pos, wx, inc, rng);
      return;
    }
    const n0 = notes.length;
    note(state, notes, inc.kind === 'machine' ? 'breakdown' : 'incident', ship, text);
    if (notes.length > n0) Object.assign(notes[n0], { incident: inc.kind, force: wx.force, lost: inc.kind === 'gros_temps' ? (ship.cargo?.hold === 'conteneurs' ? 'boxes' : 'cargo') : null });
  }

  // Pirates : dans les zones à risque, une attaque peut survenir.
  const pir = piracyHour(state, rng, ship, pos, step);
  if (pir) {
    const n0 = notes.length;
    const texts = {
      repelled: pir.reward ? `Attaque de pirates repoussée ! Le ${ship.name} a tenu bon (${pir.zone}) : les assureurs vous versent une prime de ${money(pir.reward)}.` : `Attaque de pirates repoussée ! Le ${ship.name} a tenu bon (${pir.zone}).`,
      looted: `Des pirates ont pillé le ${ship.name} (${pir.zone}) ; l'équipage, réfugié dans la citadelle, est sain et sauf.`,
      hijacked: `Le ${ship.name} a été détourné par des pirates (${pir.zone}) ! Ils réclament ${money(pir.ransom)}.`,
    };
    note(state, notes, pir.outcome === 'hijacked' ? 'hijack' : 'pirates', ship, texts[pir.outcome]);
    if (notes.length > n0) notes[notes.length - 1].report = pir;
    if (pir.outcome === 'hijacked') return;
  }

  // Garde-côtes : un navire qui cache un colis peut être intercepté.
  const pat = patrolHour(state, rng, ship, pos);
  if (pat) {
    const n0 = notes.length;
    const texts = {
      evaded: `Le ${ship.name} a échappé à un contrôle des ${pat.zone}.`,
      searched: `Le ${ship.name} a été fouillé par les ${pat.zone} : ils n'ont rien trouvé.`,
      seized: `Les ${pat.zone} ont trouvé le colis du ${ship.name} : amende de ${money((pat.fine || 0))}, navire retenu ${pat.days} jours.`,
    };
    note(state, notes, 'patrol', ship, texts[pat.outcome]);
    if (notes.length > n0) notes[notes.length - 1].report = pat;
  }

  // Naufrage : coque très usée prise dans une forte tempête.
  if (ship.condition <= 0 || (ship.condition < STORM_SINK_BELOW && wx.force >= 10 && rng.chance(0.004 * (wx.force - 9)))) {
    sink(state, ctx, ship, notes, pos, wx, null, rng);
    return;
  }

  // Panne sèche : soutage d'urgence en mer, très cher (navire électrique : recharge par un navire-batterie).
  if (ship.fuel <= 0 && !T.sail) {
    const electric = isElectric(ship);
    const qty = Math.round(tankOf(ship) * 0.3);
    const cost = qty * (electric ? eco.elecPrice(state) : eco.worldFuelPrice(state)) * 2.5 + 40000;
    book(state, company, -cost, 'carburant', ship);
    ship.fuel = qty;
    v.stalledUntil = state.t + 24;
    changeTrust(company, -1, 'pannes sèches');
    note(state, notes, 'fuel', ship, electric ? `Batterie à plat ! Le ${ship.name} a dû être rechargé en mer (${money(cost)}).` : `Panne sèche ! Le ${ship.name} a dû être ravitaillé en mer (${money(cost)}).`);
    shipLog(state, ship, electric ? 'Batterie à plat, recharge d\'urgence' : 'Panne sèche, soutage d\'urgence');
  }

  if (v.progress >= route.nm) {
    // Port fermé par un ouragan : au mouillage jusqu'à la réouverture.
    if (portClosed(state, v.to)) {
      v.progress = route.nm;
      v.anchor = true;
      note(state, notes, 'info', ship, `Le ${ship.name} mouille devant ${portName(v.to)}, fermé par ${stormThe(portStormOf(state, v.to))} jusqu'au ${formatDate(portStormOf(state, v.to).until, true)}.`);
      shipLog(state, ship, `Au mouillage devant ${portName(v.to)} (port fermé)`);
      return;
    }
    arrive(state, ctx, ship, notes, rng);
  }
}

function articleStorm(name) {
  const lower = name.charAt(0).toLowerCase() + name.slice(1);
  if (/^(ouragan|typhon|cyclone)/.test(lower)) return `un ${lower}`;
  if (/^(quarantièmes)/.test(lower)) return `les ${lower}`;
  if (/^(mistral|coup)/.test(lower)) return `un ${lower}`;
  return `une ${lower}`;
}

// Capitaine au nom infâme (data/eggs.js, seizingFlag ; choix du propriétaire, 2026-12-07) : rien au baptême, mais à son
// arrivée dans ce pays le navire est saisi et vendu, sans un sou pour la compagnie. La scène de la douane qui confisque.
function seizedForCaptain(state, ctx, ship, company, to, notes) {
  const tr = lastTrip(state, ship);
  if (tr && tr.d1 == null) tr.d1 = state.t;
  shipLog(state, ship, `Saisi et vendu à ${portName(to)}`);
  news(state, `Le ${ship.name} (${company.name}) est saisi à son arrivée à ${portName(to)}, puis vendu.`, { company: company.id, kind: 'disaster' });
  const n0 = notes.length;
  note(state, notes, 'detention', ship, `Le ${ship.name} est saisi à son arrivée à ${portName(to)}, puis vendu. Avec ce capitaine, à quoi vous attendiez-vous ?`);
  if (notes.length > n0) Object.assign(notes[n0], { seizure: true, sceneTitle: 'Navire confisqué' }); // la scène de la douane, comme une confiscation par la justice
  removeShip(state, ctx, ship, 'saisi et vendu');
}

// Œuf de Pâques « Titanic » (data/eggs.js ICEBERG ; choix du propriétaire, 2026-12-12) : cinq ans après son baptême, au
// premier passage dans les eaux à icebergs du Nord, le navire heurte un iceberg et coule. Comme le capitaine « Hitler »,
// une exception voulue aux règles : aucun avertissement, aucune assurance, la cargaison perdue avec lui (un prêt sur la
// cargaison reste dû, removeShip) ; le contrat s'arrête sans pénalité ni perte de confiance ; l'équipage est sauf.
const icebergDue = (state, ship) => ship.icebergT != null && state.t - ship.icebergT >= ICEBERG.years * 365 * D && icebergShip(ship.name);
function icebergSinks(state, ctx, ship, notes, pos) {
  const company = companyOf(state, ship);
  const tr = lastTrip(state, ship);
  if (tr && tr.d1 == null) tr.d1 = state.t;
  const st = (state.stats ??= { incidents: {}, detentions: 0, inspections: 0, sinkings: 0, uninsured: 0 });
  st.sinkings++;
  st.uninsured++;
  shipLog(state, ship, 'Heurte un iceberg et coule');
  news(state, `Le ${ship.name} (${company.name}) a heurté un iceberg et coulé. L'équipage a été recueilli sain et sauf ; les assureurs, eux, ne paient pas.`, { company: company.id, kind: 'disaster' });
  const n0 = notes.length;
  note(state, notes, 'sunk', ship, `Le ${ship.name} a heurté un iceberg et coulé. L'équipage est sauf, l'assurance ne paie rien. À quoi vous attendiez-vous ?`);
  if (notes.length > n0) notes[n0].titanic = true; // sa scène à lui, « Iceberg droit devant » (ui/notes.js ; le naufrage ordinaire tant qu'elle manque)
  removeShip(state, ctx, ship, 'iceberg');
  leaveWreck(state, ship, pos);
}

// Son épave reste sur la carte ; son numéro est à qui plonge le premier (sim/deadship.js).
const leaveWreck = (state, ship, pos) => (state.wrecks ??= []).push({ id: state.nextId++, lon: pos.lon, lat: pos.lat, name: ship.name, type: ship.type, t: state.t, cid: ship.owner, by: null });

function arrive(state, ctx, ship, notes, rng) {
  const T = SHIP_TYPES[ship.type];
  const company = companyOf(state, ship);
  const to = ship.voyage.to, speed = ship.voyage.speed;
  const S = ship.stop?.port === to ? ship.stop : null; // une escale pour le défi : rien ne se décharge, et il repart (sim/trident/stop.js)
  if (S) S.cond = ship.voyage.startCond ?? ship.condition; // un seul voyage : l'assureur regarde l'état au premier départ
  tourArrived(state, ship, ctx.shipRoute(ship), !!S); // l'exploit « Le tour du monde sans canal » (sim/stunts.js)
  const ord = voyageOrder(state, ship), departT = ship.voyage.departT; // ordre des mers et mesures du conseil du jour du départ : amende d'embargo et inspection s'y tirent (règle n° 1)
  // Allure économique : moins d'émissions, un peu de vertu (selon le ralentissement, mille par mille, et la longueur du voyage).
  const sv = slowGain(company, ship.voyage.slow);
  if (sv > 0) changeVirtue(company, sv, 'allure économique');
  // Navire électrique : de la vertu pour chaque mois passé en mer (data/tech.js ELECTRIC.virtue).
  if (isElectric(ship)) earnVirtue(company, ELECTRIC.virtue * ((state.t - ship.voyage.departT) / (30 * D)), 'navire électrique');
  // Rotors à vent (data/equipment.js) : un peu de vertu pour chaque mois passé en mer.
  if (hasEquip(ship, 'rotors')) earnVirtue(company, EQUIPMENT.rotors.virtue * ((state.t - ship.voyage.departT) / (30 * D)), 'rotors à vent');
  ship.status = 'port';
  ship.port = to;
  ship.voyage = null;
  ctx.forget(ship.id);
  // Largage au large d'un port fermé (sim/dark.js DROP) : le navire n'accoste pas, ni droits ni escale ; livré (ou en
  // retard), il repart seul vers le port ouvert nommé à l'offre, le plein des deux étapes déjà fait.
  if (ship.dark?.drop && ship.dark.to === to && rng) {
    const land = darkDrop(state, rng, ship, notes, note);
    if (land && !act.depart(state, ctx, ship.id, land, speed, false).ok && !act.depart(state, ctx, ship.id, land, speed, true).ok) {
      note(state, notes, 'idle', ship, `Le ${ship.name} attend au large de ${portName(to)} : impossible de repartir vers ${portName(land)}. Donnez-lui une autre destination.`);
    }
    return;
  }
  stuntsCheck(state, company, notes); // un navire de plus au port : la photo de famille, les six mers (sim/stunts.js)
  if (company.human && seizingFlag(ship.captainName) === PORTS[to].flag) { seizedForCaptain(state, ctx, ship, company, to, notes); return; }
  const fee = eco.shipPortFee(ship, to, state); // droits réduits : logisticiens au niveau 3, haut fait ou record (sim/perks.js)
  book(state, company, -fee, 'ports', ship);
  const lord = harbourOwner(state, to); // un port gagné au Trident : les concurrents versent leurs droits à son propriétaire (sim/trident/prizes.js)
  if (lord && lord !== company && fee) book(state, lord, fee, 'trident');
  // Ravitaillement automatique (navires de 2030 et après, sim/tech.js) : le plein à chaque escale, sauf au-dessus du
  // prix fixé par le joueur (actions.autoRefuel).
  if (autoFuel(ship)) act.autoRefuel(state, ship);
  const tr = lastTrip(state, ship);
  if (S) ship.plan = { to: S.to, speed: onward(state, ctx, ship, to, S.to, speed).speed || speed, autoRefuel: true };
  else if (tr && tr.d1 == null) tr.d1 = state.t;
  tridentArrived(state, ship, S ? null : tr, notes); // le défi de l'été : un voyage à vide, une pièce livrée, une cargaison vendue (sim/trident.js)
  // (Un port desservi compte dès qu'on y fait affaire, plus à la seule escale : honours.onPortDeal, record « Toutes les escales ».)
  shipLog(state, ship, `Arrivée à ${portName(to)}`);
  // Un mouillage hors des listes (sim/far.js) : ni douane, ni inspection, ni gang ; une caisse y trouve preneur.
  if (PORTS[to].far) { note(state, notes, 'idle', ship, farArrival(state, ship) || `Le ${ship.name} est arrivé à ${portName(to)}.`); return; }
  // Port saisonnier déjà pris par les glaces : un brise-glace escorte le navire jusqu'au quai.
  if (isSeasonal(to) && !iceOpen(state, to, state.t, ship)) {
    const ice = escortFee(ship);
    if (ice) book(state, company, -ice, 'ports', ship);
    ship.iced = to;
    shipLog(state, ship, `Escorte d'un brise-glace jusqu'au quai : ${escortText(ship, state, ice)}`);
    note(state, notes, 'info', ship, `Les glaces sont arrivées avant le ${ship.name} : un brise-glace l'a escorté jusqu'au quai de ${portName(to)} (${escortText(ship, state, ice)}). Pour repartir, il faudra de nouveau un brise-glace, ou attendre le dégel (${forecastText(state, to, ship)}).`);
  }
  // Sanctions (navire passé par un pays sous embargo) et douane (colis caché à bord).
  if (rng) {
    const onNote = (kind, text, extra = {}) => { const n0 = notes.length; note(state, notes, kind, ship, text); if (notes.length > n0) Object.assign(notes[notes.length - 1], extra); };
    checkSanctions(state, rng, ship, to, onNote, ord, departT);
    contrabandOnArrival(state, rng, ship, to, onNote);
    envelopeOnArrival(state, ship, to, notes); // l'enveloppe d'un gang, remise ou rapportée (sim/mafia.js)
    // Gangs, cargaison noire ; la grosse affaire de l'année (sim/bigjob.js) : sa douane, sa livraison, sa proposition.
    darkOnArrival(state, ctx, rng, ship, to, notes, note, { cargo: () => bigCargo(state, rng, ship, to, notes, note), supply: () => supplyArrived(state, rng, ship, to, notes, note), offer: () => maybeBigOffer(state, ctx, rng, ship, to, notes, note) });
    if (ship.officer) ship.officer = null; // le douanier d'avant (sim/bribe.js) ne valait que pour cette arrivée
  }
  // Navire retenu par un gang ou confisqué : le déchargement attendra sa libération.
  if (ship.seized) { if (ship.cargo?.contractId && !S) ship.pendingDelivery = ship.cargo.contractId; return; }
  // Inspection par l'État du port.
  const insp = rng && ship.busyWhat !== 'saisie' ? inspection(state, rng, ship, to, eco.ageYears(state, ship), ord, departT) : null;
  if (insp) {
    const st = (state.stats ??= { incidents: {}, detentions: 0, inspections: 0, sinkings: 0, uninsured: 0 });
    st.inspections++;
    if (insp.kind === 'detention') st.detentions++;
  }
  if (insp?.kind === 'etat') shipLog(state, ship, `Cargaison d'État inspectée à ${portName(to)} : rien à signaler`);
  else if (insp?.kind === 'remarques') {
    note(state, notes, 'info', ship, `Inspection du ${ship.name} à ${portName(to)} : quelques remarques, mais le navire est autorisé à repartir. Pensez à le faire réparer.`);
  } else if (insp?.kind === 'detention' && spare(state, company, ship, 'detention', to)) {
    // effacée par un ami de Viktor (sim/trident/favour.js)
  } else if (insp?.kind === 'detention') {
    book(state, company, -insp.fine, 'sinistres', ship);
    costStat(state, 'detentions', insp.fine);
    book(state, company, -insp.cost, 'reparations', ship);
    changeTrust(company, -3, 'détentions');
    onStain(state, company);
    ship.repairJobs = [...(ship.repairJobs || []), ...insp.jobs];
    ship.detentionCost = insp.cost;
    const days = Math.round((insp.hours / 24) * 10) / 10;
    const why = insp.holding.map((id) => `« ${defectName(ship.defects.find((e) => e.id === id))} »`).join(', ');
    shipLog(state, ship, `Immobilisé par les inspecteurs à ${portName(to)}`);
    news(state, `Le ${ship.name} (${company.name}) est immobilisé à ${portName(to)} : navire jugé dangereux par les inspecteurs.`, { company: company.id, kind: 'disaster' });
    note(state, notes, 'detention', ship, `Le ${ship.name} est immobilisé à ${portName(to)} par les inspecteurs pour ${why} : amende de ${money(insp.fine)} et réparations imposées (${money(insp.cost)}, ${days} j).`);
    ship.detention = { hours: insp.hours };
  }
  // Pétrolier à simple coque dans un port exigeant : contrôle possible, amende et confiance perdue.
  const hull = rng && ship.busyWhat !== 'saisie' ? hullCheck(rng, ship, to) : null;
  if (hull && !spare(state, company, ship, 'fine', to)) {
    book(state, company, -hull.fine, 'sinistres', ship);
    costStat(state, 'detentions', hull.fine);
    changeTrust(company, hull.trust, 'simple coque');
    onStain(state, company);
    shipLog(state, ship, `Amende pour simple coque à ${portName(to)}`);
    news(state, `Le ${ship.name} (${company.name}), un pétrolier à simple coque, est verbalisé à ${portName(to)}.`, { company: company.id, kind: 'disaster' });
    note(state, notes, 'sanction', ship, `Contrôle à ${portName(to)} : le ${ship.name} est un pétrolier à simple coque. Amende de ${money(hull.fine)} et confiance en baisse. Une coque renforcée, posée au chantier, met fin à ces contrôles.`);
  }
  // Certificat de complaisance découvert : vraie visite imposée au prix fort, amende, confiance perdue (sim/survey.js).
  const cert = rng && ship.busyWhat !== 'saisie' ? certCheck(rng, ship, to) : null;
  if (cert && !spare(state, company, ship, 'detention', to)) {
    const real = { ...ship, surveyDue: ship.fakeCert.due };
    const q = surveyQuote(state, real, to) || surveyEstimate(state, real);
    const cost = Math.round(q.cost * SURVEY.fake.urgent / 1000) * 1000;
    book(state, company, -cert.fine, 'sinistres', ship);
    costStat(state, 'detentions', cert.fine);
    book(state, company, -cost, 'reparations', ship);
    changeTrust(company, cert.trust, 'détentions');
    onStain(state, company);
    ship.fakeCert = null;
    if (q.jobs) ship.repairJobs = [...(ship.repairJobs || []), ...q.jobs];
    const prevH = ship.detention?.hours || 0; // déjà retenu par une inspection : les deux à la suite
    ship.detentionCost = (prevH ? ship.detentionCost || 0 : 0) + cost;
    ship.detention = { hours: prevH + q.hours };
    shipLog(state, ship, `Faux certificat découvert à ${portName(to)}`);
    news(state, `Le ${ship.name} (${company.name}) est retenu à ${portName(to)} : son certificat d'inspection est un faux.`, { company: company.id, kind: 'disaster' });
    const days = Math.round(q.hours / 24);
    note(state, notes, 'detention', ship, q.refit ? `Le certificat d'inspection du ${ship.name} est un faux, découvert à ${portName(to)} : amende de ${money(cert.fine)} et vraie refonte imposée au prix fort (${money(cost)}, ${days} j).`
      : `Le certificat d'inspection du ${ship.name} est un faux, découvert à ${portName(to)} : amende de ${money(cert.fine)} et vraie inspection imposée au prix fort (${money(cost)}, ${days} j).`);
  }
  // Coque rouillée à vue dans un port soucieux de son image : la vertu en pâtit (sim/defects.js).
  const rust = virtueHit(ship);
  if (rust && isImagePort(to)) changeVirtue(company, rust, 'coque rouillée');
  // Treuils et amarres usés : l'amarre peut casser à quai (six heures, la facture du port).
  const moor = portOdds(ship, 'moor');
  if (moor && rng && rng.chance(moor)) {
    book(state, company, -DEFECT.moorBill, 'ports', ship);
    if (ship.busyWhat) ship.busyUntil += DEFECT.moorDelay;
    note(state, notes, 'breakdown', ship, DEFECTS.amarres.text(ship.name));
    shipLog(state, ship, `Amarre cassée à ${portName(to)}`);
  }
  if (ship.cargo?.contractId && !S) {
    ship.pendingDelivery = ship.cargo.contractId;
    // Navire saisi par la douane : le déchargement attendra sa libération.
    if (ship.busyWhat !== 'saisie') act.startBusy(state, ship, 'déchargement', eco.handlingHours(to, ship.cargo.hold, ship.cargo.qty, ship.type));
    const strike = state.strikes[to] > state.t ? ' (grève en cours : déchargement retardé)' : '';
    if (!ship.detention) note(state, notes, 'arrival', ship, `Le ${ship.name} est arrivé à ${portName(to)} et décharge${strike}.`);
  } else if (ship.detention) {
    act.startBusy(state, ship, 'détention', ship.detention.hours);
    ship.detentionStart = state.t;
    ship.detention = null;
  } else if (S) {
    if (!ship.busyWhat && !errandOnArrival(state, ship)) sailOn(state, ctx, ship, notes); // rien à y faire de plus : il repart aussitôt
  } else if (!errandOnArrival(state, ship) && !lotOnArrival(state, ctx, ship, notes)) {
    offerReserved(state, ctx, rng, ship);
    note(state, notes, 'idle', ship, `Le ${ship.name} est arrivé à ${portName(to)}.`);
  }
}

// Lot soldé choisi au départ : le navire libre l'achète à l'arrivée (ou dit pourquoi il n'a pas pu).
// Vrai s'il charge (il est occupé : pas de contrat de la famille, pas d'appel « en attente d'ordres »).
function lotOnArrival(state, ctx, ship, notes) {
  const msg = act.buyLotOnArrival(state, ctx, ship);
  if (!msg) return false;
  const loading = ship.busyWhat === 'chargement';
  note(state, notes, loading ? 'lotBought' : 'idle', ship, msg);
  return loading;
}

function deliverContract(state, ship, rng, notes) {
  const c = contractById(state, ship.pendingDelivery);
  const company = companyOf(state, ship);
  const was = ship.cargo?.damage || 0;
  ship.pendingDelivery = null;
  ship.cargo = null;
  if (!c) return;
  const { pay, penalty, damage } = eco.paidAt(c, state.t, was); // le retard, et la denrée périssable qu'il gâte
  shipBook(state, ship, pay, 'fret'); // fret facturé (l'encaissement passe par le client)
  const st = shipTrack(state, ship), tr = lastTrip(state, ship);
  if (tr && tr.rev == null) {
    tr.rev = Math.round(pay);
    tr.qty ??= c.qty; // voyage parti avant que les voyages gardent leurs tonnes (record « Tout l'avenir à bord »)
    if (!c.charity && !isEmbargoed(c.from) && !isEmbargoed(c.to)) onVoyageProfit(state, company, tr, ship);
    onTripPaid(company, tr, ship); // ce qui compte pour les records
  }
  if (penalty > 0) st.late++; else st.onTime++;
  company.delivered++;
  if (!c.councilTo) company.rel.d += 1; // fiabilité face au marché (sim/core.js, TRUST)
  // Crédit moral (sim/honours.js) : un haut fait tenu pardonne un retard ou une avarie par an, la pénalité reste.
  const forgiven = !c.councilTo && (penalty > 0 || damage > 0.005) && useMoralCredit(state, company);
  if (forgiven) {
    const left = moralCredit(state, company).left;
    note(state, notes, 'moral', ship, penalty > 0
      ? `Crédit moral : vos hauts faits font pardonner le retard du ${ship.name} à ${portName(c.to)}. La pénalité du chargeur reste, mais votre confiance ne baisse pas (encore ${left} cette année).`
      : `Crédit moral : vos hauts faits font pardonner la cargaison avariée du ${ship.name} à ${portName(c.to)}. La pénalité du chargeur reste, mais votre confiance ne baisse pas (encore ${left} cette année).`);
  }
  const trustWas = company.confidence; // avant l'avarie et la livraison : la fenêtre de paiement dit la variation entière
  if (damage > 0.005 && !forgiven && !c.councilTo) changeTrust(company, -damage * 8, 'cargaisons avariées');
  // Le paiement passe par l'encaissement (bouton « Encaisser » pour les joueurs).
  const payment = c.charity && !c.pay ? null : createPayment(state, ship, c, penalty, damage); // une aide d'urgence ne paie rien : rien à encaisser
  if (c.embargo) taintShip(state, ship, c.to, c.pay); // le statut d'embargo signé fait foi (règle n° 1, embargo levé ou revenu)
  if (c.charity?.granary) note(state, notes, 'charity', ship, `Le ${ship.name} a livré du grain à ${portName(c.to)} pour le grenier vide.`);
  else if (c.charity?.reef) note(state, notes, 'reef', ship, penalty > 0 ? `Le ${ship.name} a livré de jeunes coraux à ${portName(c.to)}, mais en retard : le récif est replanté, sans gain de vertu.` : `Le ${ship.name} a livré de jeunes coraux à ${portName(c.to)} : le récif est replanté, vertu +${numMax1(aidVirtue(state, company, c))}.`);
  else if (c.charity) note(state, notes, 'charity', ship, penalty > 0 ? `Le ${ship.name} a livré l'aide d'urgence de ${c.charity.name} à ${portName(c.to)}, mais en retard : pas de gain de vertu.` : `Le ${ship.name} a livré l'aide d'urgence de ${c.charity.name} à ${portName(c.to)}. La population vous remercie : vertu +${numMax1(aidVirtue(state, company, c))}.`);
  if (payment && company.human) {
    note(state, notes, 'payment', ship, `Le ${ship.name} a livré à ${portName(c.to)}. Paiement à encaisser.`);
    notes[notes.length - 1].paymentId = payment.id;
  } else if (payment) {
    const res = resolution(state, rng, payment);
    const contest = res.event?.kind === 'contestation' && res.event.withheld > 150000 && rng.chance(0.5);
    const r = collect(state, rng, payment.id, contest ? 'contester' : 'accepter');
    // Les IA dénoncent parfois, sinon restent discrètes : la réputation des chargeurs vit aussi sans le joueur.
    // Un dirigeant (sim/leaders.js) : son cerveau décide.
    if (r.incident) {
      const say = (leaderOf(company) ? leaderDenounces(state, company, r.incident) : null) ?? aiDenounces(rng, company, r.incident);
      reportClient(state, rng, company, r.incident, say ? 'denoncer' : 'discret');
    }
  }
  if (c.imageK) company.trustQ.vPay = (company.trustQ.vPay || 0) + pay * (1 - 1 / c.imageK); // ce que la vertu a ajouté à ce fret (ou coûté) : dit dans la lettre du trimestre
  noteDelivery(state, company, c.client, { late: penalty > 0, damaged: damage > 0.005 });
  onDelivered(state, company, { qty: c.qty, good: c.good, late: penalty > 0 }); // records et hauts faits
  onPortDeal(state, company, c.to, ship); // « Toutes les escales »
  tridentUnload(state, { company, ship, port: c.to, qty: c.qty, contract: c }); // le défi de l'été
  tourUnload(state, ship, c.to, notes); // l'exploit du tour du monde (sim/stunts.js)
  // L'ordre des mers remonte à chaque aide (sim/order.js) ; le grain du grenier (sim/trident) n'en est pas une.
  if (c.charity && !c.charity.granary && !(penalty > 0)) { onAid(company, c.to); moveOrder(state, 'aid', company.id); }
  const full = !c.charity?.granary && charityDelivered(state, company, ship, c, penalty > 0); // aide d'urgence : réputation et bonne presse
  if (full) note(state, notes, 'charity', ship, `Vous avez servi en entier l'appel de ${c.charity.name} à ${portName(c.to)} : ses ${full} livraisons comptent ${HONOURS.aidFull} fois pour « ${DEEDS.aide.name} ».`);
  const helped = navyDelivered(state, company, c, penalty > 0, notes); // une cargaison promise à la marine (sim/navy.js)
  if (helped) note(state, notes, 'info', ship, helped.all && company.repHold && victoryOn(state, 'reputation')
    ? `L'opération de la marine a réussi grâce à vous (${navyName(helped.op)}) : le calme pour ${NAVY.gone} jours, et ${NAVY.order} points de cap moral. Pour « ${VICTORY_INFO.reputation.name} » : ${navyWon(company)} sur ${VICTORY.repNavy}.`
    : helped.all ? `L'opération de la marine a réussi grâce à vous (${navyName(helped.op)}) : le calme pour ${NAVY.gone} jours, et ${NAVY.order} points de cap moral.`
    : `Cargaisons arrivées pour la marine (${navyName(helped.op)}) : ${navyDone(helped.op)} sur ${helped.op.cargoes.length}. Les autres d'ici le ${formatDate(helped.op.until, true)}.`);
  if (c.councilTo) { // portée ailleurs (sim/trident/elsewhere.js) : ni à l'heure ni en retard aux yeux du marché
    deliveredElsewhere(state, company, c, rng);
    shipLog(state, ship, `Livraison à ${portName(c.to)} : ${money(pay)}`);
  } else if (penalty > 0) {
    company.late++;
    company.trustQ.late++;
    if (!forgiven) changeTrust(company, -eco.lateTrust(penalty), 'retards');
    shipLog(state, ship, `Livraison en retard à ${portName(c.to)} : ${money(pay)} (pénalité ${Math.round(penalty * 100)} %)`);
  } else {
    onTimeTrust(state, company); // un pas vers la cible : fiabilité face aux concurrents
    company.trustQ.onTime++;
    if (c.client) company.trustQ.byClient[c.client] = (company.trustQ.byClient[c.client] || 0) + 1;
    if (USEFUL_GOODS.includes(c.good)) earnVirtue(company, VIRTUE_SOURCES.useful * greenVirtueK(company, c), 'marchandises utiles'); // marchandise utile (ville verte : × 2 ou 3 depuis ou vers chez soi)
    if (c.golden && isCleanGood(c.good)) earnVirtue(company, VIRTUE_SOURCES.opportunity, 'affaires propres'); // affaire en or propre
    // Contrat d'avenir livré à l'heure : compte pour le bonus de confiance (sim/tech.js techTrustBonuses), un an.
    if (c.future) company.futureDone = [...company.futureDone.filter((t) => state.t - t < TECH_TRUST.futureDays * D), state.t];
    shipLog(state, ship, `Livraison à ${portName(c.to)} : ${money(pay)}`);
  }
  if (!c.councilTo) councilDelivered(state, company, c, penalty > 0, rng, notes); // Conseil maritime : confiance et vertu en plus à l'heure (sim/trident/mandate.js)
  if (payment) payment.trust = company.confidence - trustWas; // ce que la livraison a fait à la confiance : dit à l'encaissement (ui/payment.js)
  state.contracts = state.contracts.filter((x) => x !== c);
}

function sink(state, ctx, ship, notes, pos, wx, inc = null, rng = null) {
  const company = companyOf(state, ship);
  const startCond = ship.voyage?.startCond ?? ship.condition;
  // La cargaison et le fuel des soutes se répandent : pollution, plus chère près des côtes (et des côtes fragiles).
  const route = ctx.shipRoute(ship);
  const nearPort = route ? coastPort(ship.voyage, route.nm) : null;
  if (pos) spill(state, ship, company, pos, rng ? rng.range(0.4, 1) : 0.7, { sinking: true, coastPort: nearPort, notes, note });
  // L'assureur ne paie que si le navire était en état de naviguer au départ.
  const insurance = hullInsurance(state, ship, startCond, company);
  const cov = coverage(company, startCond);
  const st = (state.stats ??= { incidents: {}, detentions: 0, inspections: 0, sinkings: 0, uninsured: 0 });
  st.sinkings++;
  if (!insurance) st.uninsured++;
  if (insurance) { book(state, company, insurance, 'sinistres', ship); costStat(state, 'indemnites', -insurance); }
  // La cargaison : le chargeur réclame sa marchandise ; un négoce est couvert à 70 % si le navire était sain.
  let cargoLine = '';
  if (ship.cargo?.contractId) {
    // Le chargeur réclame sa marchandise. Le club P&I (assurance responsabilité) paie
    // pour un navire en état de naviguer : l'armateur ne règle que la franchise.
    const c = contractById(state, ship.cargo.contractId);
    const claim = c ? Math.round(c.qty * GOODS[c.good].price * 0.25) : 0;
    const covered = cov.pi;
    const due = covered ? Math.min(claim, Math.max(50000, Math.min(300000, claim * 0.1))) : claim;
    if (due) { book(state, company, -due, 'sinistres', ship); costStat(state, 'reclamations', due); }
    changeTrust(company, -10, 'naufrages');
    cargoLine = !claim ? '' : covered
      ? ` Le chargeur réclame ${money(claim)} : l'assurance P&I paie, il vous reste la franchise (${money(due)}).`
      : ` Le chargeur réclame ${money(claim)}, ${cov.seaworthy ? 'que votre assurance ne couvre pas' : 'que l\'assurance refuse de couvrir'}.`;
  } else if (ship.cargo) {
    const cover = Math.round((ship.cargo.cost || 0) * cov.cargo);
    if (cover) { book(state, company, cover, 'sinistres', ship); costStat(state, 'indemnites', -cover); }
    cargoLine = cover ? ` La marchandise est remboursée à ${Math.round(cov.cargo * 100)} % (${money(cover)}).` : ' La marchandise est perdue.';
  }
  changeTrust(company, -5, 'naufrages');
  const causes = {
    incendie: 'a sombré après un incendie', abordage: 'a coulé après un abordage', echouement: 's\'est brisé sur des récifs',
    voie_eau: 'a sombré : une voie d\'eau a eu raison de lui', gros_temps: 'a sombré dans la tempête',
  };
  const cause = inc && causes[inc.kind] ? causes[inc.kind] : wx.storm ? `a sombré dans ${articleStorm(wx.storm.name)}` : 'a sombré : sa coque, à bout de souffle, a cédé';
  const ins = insurance
    ? `L'assurance verse ${money(insurance)}.`
    : cov.seaworthy ? 'Le navire n\'était pas assuré.' : 'L\'assureur refuse de payer : le navire n\'était pas en état de naviguer.';
  news(state, `Naufrage ! Le ${ship.name} (${company.name}) ${cause}. L'équipage a été hélitreuillé. ${ins}${cargoLine}`, { company: company.id, kind: 'disaster' });
  note(state, notes, 'sunk', ship, `Le ${ship.name} ${cause}. L'équipage est sauf. ${ins}${cargoLine}`);
  removeShip(state, ctx, ship, 'naufrage');
  leaveWreck(state, ship, pos);
}

function deliverOrder(state, rng, order, notes) {
  state.orders = state.orders.filter((o) => o !== order);
  const company = state.companies[order.owner];
  if (company.bankrupt) return;
  const ship = createShip(state, rng, order.owner, order.type, { port: order.yard, name: order.name || undefined, look: yardLook(order.type, order.gen, order.yard), paint: order.paint });
  ship.paid = order.paid;
  ship.yardK = order.yardK ?? act.YARDS[order.yard]?.factor ?? 1; // la cote garde le coefficient du chantier
  ship.aid = order.aid || 0; // aide du pavillon, remboursée en partie si revendu avant eco.NEWBUILD_AID.years ans
  // Course technologique (sim/tech.js) : la génération de l'année de la commande, les options, un an de garantie.
  ship.gen = order.gen || 0;
  ship.opts = [...(order.opts || [])];
  // Spécialité du chantier (actions.YARDS) : l'option offerte reste hors de la cote, l'usure suit le navire.
  ship.freeOpt = order.free || null;
  ship.wearK = order.wearK ?? 1;
  ship.elecAhead = order.elecAhead; // ville verte : batterie en avance (sim/home.js electricLead)
  ship.warrantyUntil = state.t + (order.warranty || WARRANTY_DAYS) * D; // chantier national : deux ans
  ship.equipment ??= [];
  if (ship.opts.includes('glace') && !ship.equipment.includes('glace')) ship.equipment.push('glace');
  if (sealedTransponder(ship)) ship.equipment = ship.equipment.filter((id) => id !== 'brouilleur'); // toujours suivi
  winterKit(company, ship); // port d'hiver : classe glace offerte
  ship.fuel = tankOf(ship) * (order.fullTank ? 1 : 0.6); // Singapour : livré soutes pleines
  shipLog(state, ship, `Livré neuf par le chantier de ${portName(order.yard)}`);
  if (!order.bench) takeCrew(state, ship); // l'équipage qui attendait un navire (sim/crewmove.js)
  news(state, `${company.name} prend livraison du ${ship.name}, ${SHIP_TYPES[order.type].name.toLowerCase()} neuf, à ${portName(order.yard)}.`, { company: company.id, kind: 'fleet' });
  const n0 = notes.length;
  note(state, notes, 'idle', ship, `Le ${ship.name} sort du chantier de ${portName(order.yard)} : il attend vos ordres.`);
  if (notes.length > n0) notes[n0].newbuild = true; // scène du baptême
  act.notifyRivals(state, company, ship, `${company.name} prend livraison du ${ship.name}, ${SHIP_TYPES[order.type].name.toLowerCase()} neuf, à ${portName(order.yard)}.`, true);
}

// Le carnet chaque jour (sim/defects.js) : les mineures laissées trop longtemps s'aggravent (pas sur un navire désarmé) ;
// l'atelier de bord et les nanomachines (navires de 2033 et après, ou posées au chantier) réparent ce qu'ils savent.
function defectsDaily(state, ship, notes) {
  if (!ship.defects || ship.status === 'laidup') return;
  for (const e of worsenDue(ship, state.t)) {
    shipLog(state, ship, `Avarie aggravée : ${DEFECTS[e.id].name.toLowerCase()} → ${DEFECTS[e.id].worse.toLowerCase()}`);
    note(state, notes, 'info', ship, `Sur le ${ship.name}, « ${DEFECTS[e.id].name} » est devenu « ${DEFECTS[e.id].worse} », faute de réparation.`);
  }
  for (const fix of onboardFix(ship, state.t, ship.status === 'sea', selfRepairMax(ship), fastRepair(ship))) {
    const what = defectName(fix.e).toLowerCase();
    shipLog(state, ship, fix.by === 'atelier' ? `Atelier de bord : ${what}, réparé en mer` : fix.by === 'equipage' ? `Spécialistes de l'entretien : ${what}, réparé par l'équipage` : `Nanomachines : ${what}, réparé`);
  }
}

// ---------- Une fois par jour ----------
// La journée, en morceaux : une erreur dans l'un (safely) ne prive pas des autres (salaires, fin du mois, victoires…).
function daily(state, ctx, rng, notes) {
  safely(ctx, () => dailyWorld(state, ctx, rng, notes));
  for (const ship of state.ships) safely(ctx, () => dailyShip(state, ship, notes));
  for (const company of state.companies) if (!company.bankrupt) safely(ctx, () => dailyCompany(state, ctx, rng, company, notes));
  safely(ctx, () => dailyClose(state, ctx, rng, notes));
}
function dailyWorld(state, ctx, rng, notes) {
  eco.dailyMarketUpdate(state, rng);
  forgetCalls(state); // appels à Max Mako d'hier (sim/maxcall.js)
  for (const s of state.ships) forgetFate(state, s); // voyages dont Viktor Grom avait dit le sort (sim/viktorcall.js)
  const ev = dailyEvents(state, rng, (asks) => eventOpps(state, rng, asks)); // une pénurie amène des appels d'offres
  if (ev) notes.push({ kind: 'event', id: ev.id, variant: ev.variant || null, reef: ev.reef || null, title: ev.title, body: ev.text, you: ev.you || null, text: ev.you ? `${ev.title} — ${ev.text} Pour vous : ${ev.you}` : `${ev.title} — ${ev.text}` });
  const emb = embargoDaily(state); // sanctions levées ou revenues (events.js)
  if (emb) notes.push({ kind: 'event', id: emb.id, variant: null, title: emb.title, body: emb.text, you: emb.you, text: `${emb.title} — ${emb.text} Pour vous : ${emb.you}` });
  dailyStorms(state, rng);
  eco.refreshContracts(state, ctx, rng);
  refreshOffers(state, ctx, rng);
  dailyReceivables(state, notes);
  clientsDaily(state, notes);
  reopenDaily(state, notes); // records rouverts : la première preuve faite l'emporte (sim/reopen.js), avant la fin des coups du QG
  warDaily(state, notes, rng); // QG stratégique (sim/warroom.js) : fuites, coups, enquêtes, gages, défenses
  plotsDaily(state, notes); // messages différés de la journée
  takeoverDaily(state, notes, ctx, rng); // offres de rachat (vote des actionnaires), compagnies rachetables prévenues
  investorsDaily(state, notes); // leurs investisseurs repartent au bout de trois mois (sim/investors.js)
  chestDaily(state, rng, notes); // une compagnie en difficulté à vendre, une fois par an (sim/chest.js)
  shadowDaily(state, notes); // liste noire internationale
  iceDaily(state, notes);
  reefsDaily(state, rng); // récifs : guérison, et compagnies vertueuses qui les replantent
  endHullBans(state); // côtes fragiles : fin des fermetures aux pétroliers sans coque renforcée
  navyDaily(state, ctx, rng, notes); // opérations de la marine : l'appel, cargaisons à refaire, échéance, retour des pirates ou du gang (sim/navy.js)
  deadshipDaily(state, ctx); // les épaves où l'ordinateur envoie plonger (sim/deadship.js)
  suppliesDaily(state, ctx, rng, notes); // pirates ravitaillés : la marine que paient les IA (sim/supplies.js)
  darkDaily(state, ctx, rng, notes, note); // vendettas de la Mafia : un navire resté cales vides peut sauter
  mafiaDaily(state, rng, notes); // prêts aux gangs échus, enveloppes en retard (sim/mafia.js)
  bigDaily(state, rng, notes); // grosses affaires : surveillance des IA, événement le jour dit
  brawlDaily(state, rng, notes); // bagarres d'équipage entre navires rivaux à quai dans le même port (sim/brawl.js)
  // Port de l'ombre : un navire libre et vide qui attend à quai chez lui reçoit aussi une affaire (sim/dark.js).
  for (const ship of state.ships) if (isIdle(ship) && !onOrders(ship) && shadowHome(companyOf(state, ship), ship.port)) maybeDarkOffer(state, ctx, rng, ship, ship.port, notes, note);
  tradeDaily(state, ctx, rng, notes); // appels d'offres des villes
  sequelsDaily(state, ctx, rng, notes); // leurs suites et celles des appels à l'aide : second appel, activités fermées, pirates d'un port
  auctionDaily(state, rng, notes); // vente aux enchères d'un navire (très rare)
  yardDealDaily(state, rng, notes); // commande annulée dans un chantier (≈ tous les quatre mois)
  loansDaily(state, notes); // prêts sur cargaison échus
  homeDaily(state, ctx, rng, notes); // ports d'attache : famille d'abord, prêteur de l'ombre
  for (const ship of state.ships) offerReserved(state, ctx, rng, ship); // un contrat familial attend chaque navire libre chez lui, un du Conseil partout
  boatShowDaily(state, ctx, notes); // le défilé du salon naval : annonce en novembre, jugement le 1er janvier (sim/boatshow.js)
  mandateDaily(state, notes); // la parole de Grace : la fin de son année (sim/trident/mandate.js)
  tridentDaily(state, ctx, notes); // le Trident des Sept Mers : défi du 1er juin au 31 août, remis le 15 septembre (sim/trident.js)
  stopsDaily(state, ctx, (ship, text) => note(state, notes, 'info', ship, text)); // une escale qui ne sert plus au défi : il reprend sa route
  techShow(state, notes); // chaque 1er janvier : le salon naval
  worksDaily(state, notes); // grands travaux : annonces et ouvertures (sim/works.js)
  goodsArrive(state, notes); // une marchandise d'avenir tous les neuf mois
  gearArrives(state, notes); // un équipement d'avenir à sa date (IA de bord, rotors, nanomachines)
}
// Un jour d'un navire : assurance, équipage, entretien, avaries.
function dailyShip(state, ship, notes) {
  const T = SHIP_TYPES[ship.type];
  const company = companyOf(state, ship);
  // Prime d'assurance selon la formule choisie par la compagnie.
  const prem = premiumPerDay(state, ship, company);
  if (prem) book(state, company, -prem, 'exploitation', ship);
  // Salaires (les gardes armés se paient au départ, pour un voyage : sim/piracy.js GUARDS).
  const crew = eco.crewDayCost(T, company.flag, ship.crew) * (ship.status === 'laidup' ? 0.2 : 1);
  const opex = eco.opexDay(T, eco.ageYears(state, ship)) * (ship.status === 'laidup' ? 0.3 : 1);
  book(state, company, -crew, 'equipage', ship);
  book(state, company, -opex, 'exploitation', ship);
  ordersDaily(state, ship, company); // honoraires du capitaine à la barre
  defectsDaily(state, ship, notes); // le carnet d'avaries : aggravations, atelier de bord, nanomachines
}
// Un jour d'une compagnie : intérêts, frais de grande flotte, banque ; et le cerveau de celles de l'ordinateur.
function dailyCompany(state, ctx, rng, company, notes) {
  if (company.debt > 0) book(state, company, -(company.debt * loanRate(state, company)) / 365, 'interets');
  // Frais de grande flotte : au-delà de FLEET.free navires (core.js ; un de plus pour le détenteur de « L'Armada »), un trentième du mois chaque jour.
  {
    const n = ownShips(state, company.id).length, free = fleetFree(state, company.id), oh = fleetOverhead(n, free);
    if (oh) {
      book(state, company, -oh / 30, 'siege');
      // La première fois (une partie reprise avec plus de FLEET.free navires, surtout) : la règle, dite une fois (règle n° 1).
      if (company.human && !company.siegeTold) {
        company.siegeTold = true;
        notes.push({ kind: 'info', company: company.id, text: `Frais de grande flotte : au-delà de ${free} navires, chaque navire de plus coûte ${money(FLEET.step)} par mois de plus que le précédent. Votre flotte de ${n} navires : ${money(oh)} par mois (Bureau, Finances).` });
      }
    }
  }
  coverCash(state, company, notes); // caisse sous zéro : le crédit libre d'abord (sim/loan.js)
  if (company.cash < 0) book(state, company, (company.cash * BANK.overdraft) / 365, 'interets'); // découvert : ce que le crédit ne couvre plus
  checkBank(state, ctx, company, notes);
  checkEmpty(state, ctx, company, notes);
  if (!company.human) tridentDay(state, ctx, rng, company); // le défi de l'été, dirigeants compris (sim/trident/minds.js)
  if (leaderOf(company)) leaderDaily(state, ctx, rng, company, notes); // un dirigeant : son cerveau (sim/leaders.js)
  else if (!company.human) {
    aiDaily(state, ctx, rng, company);
    if (Math.round(state.t / D) % 30 === 15) { // une fois par mois : coups bas, QG stratégique, une défense (un dixième de la caisse au plus)
      aiPlots(state, rng, company); aiWar(state, rng, company); aiDefence(state, company, { room: company.cash * 0.1 });
    }
    if (Math.round(state.t / D) % 30 === 20) { aiCallInvestors(state, company, notes); aiTakeover(state, rng, company, notes); }
  }
}
function dailyClose(state, ctx, rng, notes) {
  const day = state.t / D;
  if (day % 7 === 0) { refreshUsedMarket(state, rng, false, notes); recordHistory(state); leaderRanks(state, notes); }
  const d = dateOf(state.t);
  if (d.getUTCDate() === 1) { monthly(state, notes); depotMonthly(state, rng, notes); } // entrepôts : frais et risques du mois
  pactDaily(state, notes); // pacte des actionnaires (sim/pact.js) : part au-delà de la limite, réunion de fin juin, lettres du conseil
  if (d.getUTCDate() === 1) loansMonthly(state, notes); // le prêt qui se rembourse tout seul, après l'impôt et la part des actionnaires (sim/loan.js)
  taxWarn(state, notes); // impôt du 1er plus gros que la trésorerie : prévenu une semaine avant
  levelsDaily(state, notes); // maturité des compagnies (niveaux acquis)
  honoursDaily(state, notes); // hauts faits, records, méfaits
  orderDaily(state, notes); // ordre des mers : palier franchi, annoncé à tous
  bribeDaily(state, notes); // douaniers qui vous connaissent (sim/bribe.js)
  seaJobsDaily(state, ctx, rng, notes); // missions spéciales qu'il ouvre (convois de danger, cargaisons d'État)
  familyDaily(state); // coups de la famille : finis, ou raccourcis par une étoile perdue (avant le conseil, qui les lit)
  councilDaily(state, notes); // conseil maritime : siège, mesure de l'année, début et fin
  for (const c of state.companies) if (!c.bankrupt) stuntsCheck(state, c, notes); // les exploits de la légende (sim/stunts.js)
  victoryDaily(state, notes);
  safely(ctx, () => advisorsDaily(state, notes)); // conseillers : caps franchis, conseil du mois (après les victoires du jour)
  checkEnd(state, notes);
}

// Ordre des mers (sim/order.js) : un palier franchi est annoncé à tous, dans les nouvelles et aux joueurs.
// up : la jauge monte. Les zones de piraterie endormies (sim/piracy.js, wake 40 et 25) s'éveillent ou se rendorment.
// Ce que le palier ouvre à tout le monde (sim/seajobs.js), au bout de l'annonce.
const CONVOYS = () => `Des convois de danger s'ouvrent à tous, payés ${pctOf(ORDER.jobs.convoy.pay - 1)} de plus.`;
const CARGOES = () => `Des cargaisons d'État s'ouvrent à tous, payées ${pctOf(ORDER.jobs.state.pay - 1)} de plus.`;
const ORDER_SAY = { // les cinq paliers de la jauge (orderBand), mêmes noms que la carte du classement
  '-2': (v) => `Cap moral à ${v} : Sans loi. Les douanes et les ports qui appliquent l'embargo regardent à peine, les pirates et l'assurance flambent, les contrats premium se font rares. Les pirates s'éveillent aussi dans le golfe du Bengale et sur les côtes d'Haïti. ${CONVOYS()}`,
  '-1': (v, up) => (up
    ? `Cap moral à ${v} : Eaux troubles. Douanes et amendes d'embargo plus rares, inspections plus légères ; plus de pirates, assurance plus chère, moins de contrats premium. Les pirates du golfe du Bengale et des côtes d'Haïti se rendorment. ${CONVOYS()}`
    : `Cap moral à ${v} : Eaux troubles. Douanes et amendes d'embargo plus rares, inspections plus légères ; plus de pirates, assurance plus chère, moins de contrats premium. Les pirates s'éveillent dans le canal du Mozambique et en mer de Chine méridionale. ${CONVOYS()}`),
  0: (v, up) => (up
    ? `Cap moral à ${v} : Équilibre. Douanes, inspections, pirates et assurance reviennent à la normale ; les pirates du canal du Mozambique et de la mer de Chine méridionale se rendorment.`
    : `Cap moral à ${v} : Équilibre. Douanes, inspections, pirates et assurance reviennent à la normale.`),
  1: (v) => `Cap moral à ${v} : Surveillées. Douanes, inspections et amendes d'embargo plus sévères ; assurance moins chère, plus de contrats premium. ${CARGOES()}`,
  2: (v) => `Cap moral à ${v} : Sous contrôle. La douane trouve presque tout, les contrats premium abondent. ${CARGOES()}`,
};
function orderDaily(state, notes) {
  const x = orderCrossing(state);
  if (!x) return;
  const text = ORDER_SAY[x.band](Math.round(orderOf(state)), x.up);
  news(state, text, { kind: 'event' });
  for (const c of state.companies) if (c.human && !c.bankrupt) notes.push({ kind: 'order', company: c.id, text, up: x.up });
}
// Impôt à venir (règle 1) : dans la semaine avant le 1er, un joueur dont l'impôt estimé (sim/home.js taxDue) dépasse la
// trésorerie est prévenu une fois ; la ligne reste dans les notifications importantes jusqu'au prélèvement (ui/alerts.js).
function taxWarn(state, notes) {
  const due = taxDay(state);
  if (due - state.t > TAX.warnDays * D) return;
  for (const c of state.companies) {
    if (!c.human || c.bankrupt || c.taxWarned === due) continue;
    const T = taxDue(state, c);
    if (T.tax <= Math.max(0, c.cash)) continue;
    c.taxWarned = due;
    notes.push({ kind: 'taxWarn', company: c.id, text: `Impôts du ${taxDateText(state)} : environ ${money(T.tax)} sur les bénéfices de ce mois, plus que votre trésorerie (${money(c.cash)}). Encaissez ou vendez une cargaison avant, sinon votre crédit libre paiera le reste, puis le découvert.` });
  }
}
function monthly(state, notes) {
  closenessMonthly(state); // proximité de chaque victoire (sim/closeness.js) : le relevé du mois, pour le rythme
  orderMonthly(state, state.companies.filter((c) => !c.bankrupt)); // ordre des mers : liste noire, renom, retour vers 60
  embargoMonthly(state); // l'ordre l'emporte : sanctions levées (events.js)
  // Rapport du trimestre (confiance et vertu) au début de chaque trimestre (janvier, avril, juillet, octobre), sauf au lancement.
  if (dateOf(state.t).getUTCMonth() % 3 === 0 && state.t > 0) closeTrustQuarter(state);
  for (const company of state.companies) {
    if (company.bankrupt) continue;
    company.rel.d *= TRUST.memory; company.rel.s *= TRUST.memory; // les chargeurs oublient peu à peu
    // Impôt du mois écoulé (sim/home.js taxDue) : pertes des mois d'avant déduites, rachats à part ; ville verte : moins
    // d'impôt avec la vertu. Un gros prélèvement est dit au joueur, avec son calcul (lettre du mois).
    closeStock(state, company); // la marchandise pas encore vendue, à son prix d'achat, dans les comptes du mois (core.js)
    const T = taxDue(state, company);
    if (T.tax > 0) book(state, company, -T.tax, 'impots');
    company.taxLoss = T.carryAfter;
    const tax = T.tax >= TAX.note ? { tax: T.tax, how: T.used
      ? `Impôts sur les bénéfices du mois écoulé : ${money(T.tax)}, soit ${pctOf(T.rate)} de ${money(T.result - T.used)} (bénéfice de ${money(T.result)}, moins ${money(T.used)} de pertes reportées).`
      : `Impôts sur les bénéfices du mois écoulé : ${money(T.tax)}, soit ${pctOf(T.rate)} de ${money(T.result)} de bénéfice.` } : null;
    company.lastMonth = company.month;
    // Ce que rapporte un navire en moyenne par mois, frais de grande flotte, part des actionnaires et rachats mis à part (moyenne glissante) : ce
    // qu'un joueur lirait dans ses résultats avant d'acheter un navire de plus, et ce que l'IA pèse (ai.js, shipLimit).
    { const n = shipsOf(state, company.id).length; if (n) { const x = (bookTotal(company.lastMonth) - (company.lastMonth.siege || 0) - (company.lastMonth.rachats || 0) - (company.lastMonth.actionnaires || 0)) / n; company.perShip = company.perShip == null ? x : company.perShip * 0.75 + x * 0.25; } }
    company.month = emptyBook();
    // Bilan du mois : ce qui a fait monter ou baisser la confiance et la vertu, par cause.
    company.standingLast = company.standingMonth || null;
    company.standingMonth = { confidence: {}, virtue: {} };
    // La lettre du mois (sim/letter.js) : le résultat et ce qui a compté, à la place d'un mot par sujet.
    const runs = Math.max(0, (company.delivered || 0) - (company.deliveredMark || 0));
    company.deliveredMark = company.delivered || 0;
    const letter = closeLetter(state, company, { runs, tax });
    if (letter && notes) notes.push({ kind: 'month', company: company.id, letter });
  }
}

// En faillite : plus en course, et le navire qu'on lui prêtait pour l'été repart chez son prêteur (il restait sur la carte).
function ruin(state, ctx, company) {
  company.bankrupt = true;
  for (const s of state.ships.filter((x) => x.owner === company.id && x.lent)) removeShip(state, ctx, s, 'rendu');
  onEliminated(state, company);
}

// La banque saisit un navire quand le découvert dépasse ce qu'elle tolère. Joueurs (règles 1 et 2) : le crédit libre a déjà tout
// couvert (sim/loan.js coverCash) ; elle laisse BANK.noticeDays jours (compte à rebours dans les notifications importantes),
// et épargne les navires chargés tant qu'il en reste un à vide. Concurrents : saisie immédiate, comme avant.
function checkBank(state, ctx, company, notes) {
  const limit = seizureLimit(state, company);
  // Le banquier prévient dès BANK.warn de découvert, avant toute saisie, et dit où est la limite.
  if (company.cash < -BANK.warn && company.cash >= -limit && !company.bankerWarned) { // déjà au-delà : son préavis suffit
    company.bankerWarned = true;
    if (company.human) notes.push({ kind: 'banker', company: company.id, text: `Votre banquier s'impatiente : découvert de ${money(-company.cash)}, à 20 % d'intérêts. Au-delà de ${money(limit)}, la banque vous laissera ${BANK.noticeDays} jours, puis saisira un navire.` });
  } else if (company.cash > -BANK.warn / 2) company.bankerWarned = false;
  if (company.cash >= -limit) { company.bankNotice = 0; return; }
  if (company.human) {
    if (!company.bankNotice) {
      company.bankNotice = state.t + BANK.noticeDays * D;
      notes.push({ kind: 'banker', company: company.id, text: `Découvert de ${money(-company.cash)}, au-delà des ${money(limit)} que tolère la banque. Elle vous laisse jusqu'au ${formatDate(company.bankNotice)} pour revenir sous la limite : votre crédit est épuisé, encaissez, vendez une cargaison ou un navire. Sinon, elle saisira un navire.` });
      return;
    }
    if (state.t < company.bankNotice) return;
  }
  // Avant tout navire, la banque vend le stock de l'entrepôt au cours (sim/depot.js).
  if (company.depot?.lots.length) {
    const got = liquidateDepot(state, company);
    news(state, `La banque de ${company.name} fait vendre le stock de son entrepôt pour ${money(got)}.`, { company: company.id, kind: 'disaster' });
    if (company.human) notes.push({ kind: 'depotBank', company: company.id, port: company.depot.port, amount: got, text: `Découvert trop important : la banque a fait vendre tout le stock de votre entrepôt (${money(got)} encaissés).` });
    if (company.cash >= -limit) { company.bankNotice = 0; return; }
  }
  // Le navire le moins cher ; un joueur garde ses navires chargés tant qu'il en reste un à vide.
  const loaded = (s) => (company.human && hasCargo(s) ? 1 : 0);
  const ships = ownShips(state, company.id).sort((a, b) => (loaded(a) - loaded(b)) || eco.shipValue(state, a) - eco.shipValue(state, b));
  if (ships.length) {
    const s = ships[0];
    const price = eco.shipValue(state, s) * 0.75;
    company.cash += price;
    if (s.cargo?.contractId) changeTrust(company, -10, 'saisies de la banque');
    changeTrust(company, -6, 'saisies de la banque');
    onStain(state, company);
    news(state, `La banque de ${company.name} saisit et vend le ${s.name} pour ${money(price)}.`, { company: company.id, kind: 'disaster' });
    if (company.human) notes.push({ kind: 'bank', company: company.id, shipId: s.id, text: `Découvert trop important : la banque a saisi et vendu le ${s.name}.` });
    removeShip(state, ctx, s, 'saisi par la banque', price);
  } else if (company.cash < -limit) {
    ruin(state, ctx, company);
    news(state, `${company.name} est en faillite.`, { company: company.id, kind: 'disaster' });
    if (company.human) notes.push({ kind: 'bankrupt', company: company.id, text: `${company.name} est en faillite.` });
  }
}

// Sans navire ni commande, la dette au-delà de la limite de crédit (choix du propriétaire, 2026-12-20 : une compagnie vide
// restait en jeu, et « Seul maître à bord » ne pouvait plus être gagné). Pour tous, joueurs et ordinateurs (règles 1 et 2) :
// BANK.emptyDays jours pour s'en sortir (acheter ou commander un navire, rembourser), compte à rebours dans les
// notifications importantes ; au bout, les créanciers prennent la trésorerie, et la faillite si la dette reste au-delà.
function checkEmpty(state, ctx, company, notes) {
  if (company.bankrupt) return;
  const limit = creditLimit(state, company);
  if (!isEmpty(state, company) || (company.debt || 0) <= limit) {
    if (company.emptyUntil && company.human) notes.push({ kind: 'info', company: company.id, text: 'Vos créanciers sont rassurés : plus de menace de faillite.' });
    company.emptyUntil = 0;
    return;
  }
  if (!company.emptyUntil) {
    company.emptyUntil = state.t + BANK.emptyDays * D;
    const until = formatDate(company.emptyUntil);
    news(state, `${company.name} n'a plus de navire et doit plus que sa limite de crédit : faillite le ${until} si elle ne se reprend pas.`, { company: company.id });
    if (company.human) notes.push({ kind: 'banker', company: company.id, text: `Plus aucun navire, et votre dette (${money(company.debt)}) dépasse votre limite de crédit (${money(limit)}) : vos créanciers vous laissent jusqu'au ${until}. Achetez ou commandez un navire, ou remboursez jusqu'à la limite ; sinon, ils prendront votre trésorerie, et ce sera la faillite.` });
    return;
  }
  if (state.t < company.emptyUntil) return;
  // L'échéance : les créanciers prennent ce qu'il y a en caisse, jusqu'à ramener la dette à la limite.
  const pay = Math.min(Math.max(0, company.cash), company.debt - limit);
  if (pay > 0) { company.cash -= pay; company.debt -= pay; }
  company.emptyUntil = 0;
  if (company.debt <= limit) {
    if (company.human) notes.push({ kind: 'info', company: company.id, text: `Vos créanciers ont pris ${money(pay)} dans votre trésorerie : votre dette revient à votre limite de crédit, pas de faillite.` });
    return;
  }
  ruin(state, ctx, company);
  news(state, `${company.name} est en faillite.`, { company: company.id, kind: 'disaster' });
  if (company.human) notes.push({ kind: 'bankrupt', company: company.id, text: `${company.name} est en faillite : plus aucun navire, et une dette au-delà de sa limite de crédit.` });
}

const PRICE_WEEKS = 53; // relevés gardés du cours mondial de chaque marchandise (un par semaine) : un an, la courbe de l'ardoise de Marchés
export function recordHistory(state) {
  state.marketHistory = state.marketHistory || [];
  state.marketHistory.push({
    t: state.t, fuel: Math.round(eco.worldFuelPrice(state)), ships: state.market.shipIndex,
    freight: { ...state.market.freight },
  });
  if (state.marketHistory.length > 600) state.marketHistory.splice(0, state.marketHistory.length - 600);
  state.goodsHistory.push({ t: state.t, world: Object.fromEntries(MARKET_GOODS.map((g) => [g, Math.round(state.market.world[g] * 1000) / 1000])) });
  state.goodsHistory.splice(0, state.goodsHistory.length - PRICE_WEEKS);
  for (const c of state.companies) {
    c.history.push({ t: state.t, nw: Math.round(netWorth(state, c.id)) });
    if (c.history.length > 600) c.history.splice(0, c.history.length - 600);
  }
}

export function ranking(state) {
  return state.companies
    .map((c) => ({ company: c, worth: netWorth(state, c.id) }))
    .sort((a, b) => (a.company.bankrupt - b.company.bankrupt) || b.worth - a.worth);
}

function checkEnd(state, notes) {
  if (state.over) return; // une victoire vient de terminer la partie
  const humans = state.companies.filter((c) => c.human);
  const years = state.settings.duration;
  let reason = null;
  if (years && state.t >= years * 365 * D) reason = `Fin de la partie : ${years} ans se sont écoulés.`;
  else if (humans.length && humans.every((c) => c.bankrupt)) {
    // Rachetée n'est pas ruinée : l'écran de fin dit ce qui s'est passé.
    const bought = humans.filter((c) => c.absorbed);
    if (humans.length === 1 && bought.length) reason = `${humans[0].name} a été rachetée par ${state.companies[humans[0].absorbed.by]?.name || '?'}.`;
    else if (bought.length === humans.length) reason = 'Toutes les compagnies des joueurs ont été rachetées.';
    else if (bought.length) reason = 'Toutes les compagnies des joueurs ont fait faillite ou ont été rachetées.';
    else reason = 'Toutes les compagnies des joueurs ont fait faillite.';
  }
  if (reason) {
    state.over = { reason, t: state.t };
    recordHistory(state);
    notes.push({ kind: 'over', text: reason });
  }
}

export { formatDate };
