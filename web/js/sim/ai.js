// Compagnies gérées par l'ordinateur. Elles jouent avec les mêmes règles et
// les mêmes actions que les joueurs humains.
import { shipperK } from './clients.js';
import { foulK } from './payments.js';
import { contractK, farePay } from './perks.js';
import { nationalYard, winterPayK, electricLead } from './home.js';
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES, SURVEY } from '../data/ships.js';
import { GOODS, OIL_GOODS, dirtyGood } from '../data/goods.js';
import * as eco from './economy.js';
import * as act from './actions.js';
import { shipsOf, ownShips, fleetValue, ordersValue, creditLimit, creditRoom, contractById, bookTotal, assetWorth, pickShipName, FLEET, fleetFree, hasCargo, boxLeft } from './core.js';
import { pactRoom } from './pact.js';
import { HOURS_PER_DAY } from './util.js';
import { INCIDENT_BASE, wearRisk, inspectionThreshold, strictRisk } from './incidents.js';
import { surveyOpen, surveyLate, surveyDaysLeft, surveyQuote, surveyEstimate, fakeQuote, refitDue } from './survey.js';
import { ENFORCING } from '../data/sanctions.js';
import { NAVY, navyStep } from './navy.js';
import { hasEquip, installEquipment, canEquip } from './equipment.js';
import { piracyRisk, piracyNow } from './piracy.js';
import { aiWeld } from './deadship.js';
import { acceptOffer, firstCatch, seizureFine, FINE_SHARE, detectionChance, cargoSteps, cargoCustomsK, sanctionFine, taintActive, markedValue, papersQuote, buyPapers, taintEnd } from './shady.js';
import { patrolRisk } from './patrols.js';
import { isSeasonal } from './ice.js';
import { grudgeAt, aidVirtue, vendettaOf } from './dark.js';
import { lenderTerms, loanQuote, quoteSellAt, buyableStock, lotRoom, lotSeen, buysHere } from './trade.js';
import { canProspect, startProspect, PROSPECT } from './prospect.js';
import { darkPort, darkCapable } from './dark.js';
import { aiContacts, starAt, starIn, partnerCut } from './mafia.js';
import { closedPort } from './shadow.js';
import { SUPPLY, aiSupply, startSupply, supplyOdds } from './supplies.js';
import { orderOf } from './order.js';
import { VICTORY } from './victory.js';
import { shipDwt, sealedTransponder, genNow, tankOf, electricRange, optionOpen } from './tech.js';
import { styleOf, aiMisses, AI_STYLE_NEUTRAL, AI_LATE_DAYS } from '../data/aistyles.js';
import { hullBanned } from './pollution.js';
import { pointCost, partOf } from './defects.js';
import { sellOwn, tridentLure, tridentMove } from './trident/minds.js';
import { stuntMove, stuntsDay, stuntSells } from './brains/stunts.js';
import { granarySells } from './trident/grainplan.js';
import { SHOW, showOf, showOpen, entered, reachT, leaveShow, afterRepair, showAnchors } from './boatshow.js';
import { jobRiskCost, hireGuards, withJob } from './seajobs.js';

const D = HOURS_PER_DAY;
// Tempérament : bâtisseur (records), vertueux (hauts faits, réputation), conquérant (rachats, coups),
// ombre (affaires noires, liste noire).
export const AI_LEANINGS = ['batisseur', 'vertueux', 'conquerant', 'ombre'];
export const AI_BUILDER_FLEET = 1.35; // un bâtisseur vise une flotte plus grande
// Navires neufs (course technologique) : le style (data/aistyles.js) dit à partir de quelle trésorerie la compagnie
// grandit avec du neuf (newCash) et à quel âge elle remplace un navire une fois sa flotte au plafond (renewAge).
// La vertueuse (victoire de la réputation, bonus de la flotte récente) renouvelle au plus tard à virtuousAge ans,
// commande dès virtuousCash et passe à l'électrique dès virtuousElectric jours de batterie. Une commande à la fois,
// une de plus par cashPerOrder de trésorerie (maxOrders au plus) ; yard : le chantier où elle commande.
// family : un remplaçant de la même famille, entre min et max fois le port en lourd du navire remplacé.
// starter : sous ce nombre de navires, la compagnie démarre comme tout le monde (pas de neuf, toutes les annonces
// d'occasion, emprunt permis) : un style ne doit pas la laisser sans navire au départ.
export const AI_RENEW = { virtuousAge: 12, virtuousCash: 10e6, virtuousElectric: 12, cashPerOrder: 60e6, maxOrders: 3, yard: 'shanghai', family: [0.4, 2.5], starter: 3 };
export const AI_CAPITAL_COST = 0.4; // par an : rendement attendu d'un navire, coût de l'argent bloqué dans une cargaison
// Grande refonte (sim/survey.js) : l'IA vend plutôt à la casse si elle coûte plus de tant de fois ce que vaudra le navire.
export const AI_REFIT_MAX = 1.5;

function noisy(rng, value, skill) {
  return value * (1 + rng.normal() * 0.12 / skill);
}

// Visite du chantier d'un navire libre (fenêtre ouverte) : vrai si le navire est occupé, parti ou vendu.
function aiSurvey(state, ctx, ship, company) {
  if (ship.aiRetire && !surveyLate(state, ship)) return false; // remplacé par un neuf : vendu à sa livraison, pas de visite payée pour rien
  const T = SHIP_TYPES[ship.type];
  if (refitDue(ship) && shipsOf(state, company.id).length > 1) {
    const est = surveyEstimate(state, ship);
    if (est && est.cost > eco.shipValue(state, { ...ship, condition: SURVEY.refitTo }) * AI_REFIT_MAX && sellOwn(state, ctx, ship).ok) return true;
  }
  const fake = company.ai?.leaning === 'ombre' ? fakeQuote(state, ship) : null;
  const q = fake || surveyQuote(state, ship);
  if (q) {
    if (q.cost > company.cash - 100000) act.borrow(state, company.id, q.cost - company.cash + 200000);
    if (act.survey(state, ship.id, { fake: !!fake }).ok) return true;
    if (surveyLate(state, ship)) { ship.aiWait = state.t + 72; return true; } // pas de quoi payer : attendre ici plutôt qu'errer
    return false;
  }
  if (!surveyLate(state, ship) && surveyDaysLeft(state, ship) > SURVEY.sail) return false;
  const need = refitDue(ship) ? 2 : 1;
  let best = null;
  for (const p of PORT_IDS) {
    if (p === ship.port || PORTS[p].repair < need || !eco.fitsPort(p, ship) || strictRisk(ship, p)) continue;
    const d = ctx.distanceInfo(ship.port, p)?.nm;
    if (d && (!best || d < best.d)) best = { p, d };
  }
  return !!best && act.depart(state, ctx, ship.id, best.p, T.speed, true).ok;
}

// Coût d'un trajet (sans la cargaison) pour comparer les options.
export function tripCost(state, ctx, ship, to, extraHours = 0) {
  const p = act.planVoyage(state, ctx, ship, to, SHIP_TYPES[ship.type].speed);
  if (p.error) return null;
  if (p.iceRisk > 0) return null; // l'IA ne joue pas avec les glaces
  const T = SHIP_TYPES[ship.type];
  const company = state.companies[ship.owner];
  const days = p.seaDays + extraHours / D;
  const age = eco.ageYears(state, ship);
  const upkeep = eco.upkeepPerSeaDay(state, T, age) * p.seaDays;
  return { cost: p.fuelCost + p.fees + (p.escortOut || 0) + upkeep + eco.fixedDayCost(T, company.flag, 'active', age, ship.crew) * days, days, plan: p };
}

// L'ombre et les papiers réécrits : au moins `days` jours de marquage à courir, et `cash` fois leur prix en caisse.
export const AI_PAPERS = { days: 180, cash: 3 };
function aiPapers(state, rng, ship, company) {
  const t = taintActive(state, ship), q = t && !company.blacklisted ? papersQuote(state, ship) : null;
  if (!q || (taintEnd(t) - state.t) / HOURS_PER_DAY < AI_PAPERS.days || company.cash < q.cost * AI_PAPERS.cash) return false;
  return buyPapers(state, ship.id, pickShipName(state, rng, PORTS[ship.port].flag)).ok;
}

export function aiShipIdle(state, ctx, rng, ship) {
  if (ship.aiWait && ship.aiWait > state.t) return;
  const company = state.companies[ship.owner];
  const skill = company.ai?.skill || 1;
  const T = SHIP_TYPES[ship.type];
  const here = ship.port;
  // Cargaison noire à bord : droit au port de livraison.
  if (ship.dark) { if (!act.depart(state, ctx, ship.id, ship.dark.to, T.speed, true).ok) ship.aiWait = state.t + 24; return; }

  // Navire remplacé par un neuf (aiNewBuild) : vendu dès que le nouveau est livré et qu'il est vide.
  if (ship.aiRetire && !ship.cargo && !state.orders.some((o) => o.id === ship.aiRetire) && sellOwn(state, ctx, ship).ok) return;
  const S = styleOf(company);

  // 0 bis. Près du seuil des inspecteurs et chantier sur place : réparer avant de repartir, même
  // cargaison à bord. Sinon un vieux navire remis à 65 % après une détention se fait retenir à
  // chaque escale dans un port exigeant (amende, réparations d'office, prêt sur cargaison échu).
  if (ship.condition < inspectionThreshold(eco.ageYears(state, ship)) + 6 && PORTS[here].repair >= 1) {
    const to = Math.max(S.repairTo, inspectionThreshold(eco.ageYears(state, ship)) + 12);
    const rc = eco.repairCost(state, ship, here, to);
    if (rc && rc.points > 5) {
      if (rc.cost > company.cash - 100000) act.borrow(state, company.id, rc.cost - company.cash + 200000);
      if (act.repair(state, ship.id, to).ok) return;
    }
  }

  // 0 ter. Grand chantier ici et avarie grave de coque au carnet (seuls les grands chantiers la réparent, sim/defects.js) :
  // la réparer en passant, avec les autres avaries graves.
  if (PORTS[here].repair === 3 && ship.defects?.some((e) => e.s === 1 && partOf(e) === 'coque')) {
    const rc = eco.repairCost(state, ship, here, 100, ship.defects.filter((e) => e.s === 1).map((e) => e.id));
    if (rc && rc.cost < company.cash - 100000 && act.repair(state, ship.id, 100, rc.ids).ok) return;
  }

  // 0. Cargaison sous contrat encore à bord (départ raté faute de carburant, port fermé) : repartir, ou abandonner.
  if (ship.cargo?.contractId) {
    const c = contractById(state, ship.cargo.contractId);
    // Port d'arrivée fermé à la compagnie après la signature (liste noire, pollution) : abandon, au prix du joueur.
    if (c && act.undeliverable(state, ship) && act.abandonContract(state, ship.id).ok) return;
    if (c) {
      const p = act.planVoyage(state, ctx, ship, c.to, T.speed);
      if (!p.error && ship.fuel < p.needFuel) {
        const cost = (Math.min(tankOf(ship), p.needFuel * 1.12) - ship.fuel) * eco.fuelPrice(state, here, ship);
        if (cost > company.cash) act.borrow(state, company.id, cost - company.cash + 100000);
      }
      if (act.depart(state, ctx, ship.id, c.to, T.speed, true).ok) return;
    }
    ship.aiWait = state.t + 12;
    return;
  }

  // 1. Marchandise à bord : vendre ici ou aller la vendre ailleurs (le tour du monde de la légende vend à chaque escale).
  if ((stuntSells(company, ship) || granarySells(state, ship)) && act.sellCargo(state, ctx, ship.id).ok) return;
  if (ship.cargo && !ship.cargo.contractId) {
    const best = bestOutlet(state, ctx, ship, { avoidEmbargo: avoidsEmbargo(state, company) });
    if (best.port !== here && act.depart(state, ctx, ship.id, best.port, T.speed, true).ok) { carryCargo(ship, here); return; }
    if (!act.sellCargo(state, ctx, ship.id).ok) ship.aiWait = state.t + 24;
    return;
  }

  // 1 bis. Inscrit au défilé du salon naval (sim/boatshow.js) : quand il est temps, il rejoint le port du salon (à vide) et y
  //        attend le jour dit ; trop tard ou bloqué, il se retire.
  if (aiShowMove(state, ctx, ship)) return;
  // 1 ter. Le défi de l'été (sim/trident/minds.js) : fouiller le port, charger du grain, remettre l'épave en état.
  if (tridentMove(state, ctx, company, ship)) return;
  // 1 quater. Un exploit de la légende (sim/brains/stunts.js) : un rendez-vous de la flotte, ou le tour du monde.
  if (stuntMove(state, ctx, company, ship, {
    jobs: () => jobOptions(state, ctx, ship, { costNoise: (v) => v, saleNoise: () => 1, avoidEmbargo: true, virtuous: false, finance: false, tradeBudget: company.cash - tankOf(ship) * eco.fuelPrice(state, here, ship) - 300000 }),
    take: (o) => (o.kind === 'contract' ? act.acceptContract(state, ctx, ship.id, o.c.id, { speed: T.speed, autoRefuel: true }).ok
      : act.buyCargo(state, ctx, ship.id, o.good, o.qty, null).ok && (act.depart(state, ctx, ship.id, o.to, T.speed, true), true)),
    sail: (to) => act.depart(state, ctx, ship.id, to, T.speed, true).ok,
    pause: (h) => { ship.aiWait = state.t + h; },
  })) return;

  // 2. Entretien : un navire usé coule, se fait retenir par les inspecteurs et
  //    n'est plus assuré. On répare, quitte à emprunter.
  if (ship.condition < S.repair && PORTS[here].repair >= 1) {
    const rc = eco.repairCost(state, ship, here, S.repairTo);
    // Une vieille coque dont la remise en état coûte plus qu'elle ne vaudrait : à la casse (au courtier).
    if (rc && rc.cost > eco.shipValue(state, { ...ship, condition: 92 }) * 2 && eco.ageYears(state, ship) > T.life - 3 && shipsOf(state, company.id).length > 1) {
      if (sellOwn(state, ctx, ship).ok) return;
    }
    if (rc && rc.points > 5) {
      if (rc.cost > company.cash - 100000) act.borrow(state, company.id, rc.cost - company.cash + 200000);
      if (act.repair(state, ship.id, S.repairTo).ok) return;
    }
  }
  // Très usé et pas de chantier ici : aller au chantier le plus proche avant tout.
  if (ship.condition < 52 && PORTS[here].repair < 2) {
    let best = null;
    for (const p of PORT_IDS) {
      if (p === here || PORTS[p].repair < 2 || !eco.fitsPort(p, ship) || strictRisk(ship, p)) continue;
      const d = ctx.distanceInfo(here, p)?.nm;
      if (d && (!best || d < best.d)) best = { p, d };
    }
    if (best && act.depart(state, ctx, ship.id, best.p, T.speed, true).ok) return;
  }

  // 2 bis. Visite du chantier : faite au premier chantier de la fenêtre (l'ombre achète un certificat dans un pays sous
  //        embargo) ; en fin de vie, refonte ou casse ; en retard sans chantier ici, au plus proche, à vide.
  if (!ship.cargo && surveyOpen(state, ship) && aiSurvey(state, ctx, ship, company)) return;

  // 2 ter. L'ombre fait réécrire les papiers d'un navire marqué par l'embargo, dans un port louche, s'il reste
  //        longtemps à courir et que la caisse le permet (sim/shady.js : PAPERS) ; avec le numéro d'un navire mort, il efface l'embargo (sim/deadship.js).
  if (company.ai?.leaning === 'ombre' && (aiWeld(state, ctx, ship, company) || aiPapers(state, rng, ship, company))) return;

  // 2 quater. L'ombre active ses contacts dans la ville d'un gang (✮2 et plus, sim/mafia.js), tant qu'elle n'est pas « de la
  //           famille » dans ce pays : un service ou une affaire, avant de chercher du fret.
  if (company.ai?.leaning === 'ombre' && darkPort(here) && starIn(company, PORTS[here].flag) < 4 && aiContacts(state, rng, ship)) return;

  // 2 quinquies. L'ombre ravitaille les pirates (sim/supplies.js) d'un port où elle est de la famille, tant que le cap moral doit descendre.
  if (company.ai?.leaning === 'ombre' && orderOf(state) > VICTORY.shadowOrder && supplyOdds(state, ship) <= SUPPLY.aiRisk) {
    const go = aiSupply(state, ctx, ship);
    if (go && startSupply(state, ctx, ship.id, go.zone.id, go.port).ok) return;
  }

  // 3. Évaluer les contrats et les occasions de négoce.
  // On garde de quoi faire le plein et payer quelques semaines de frais fixes.
  const reserve = tankOf(ship) * eco.fuelPrice(state, here, ship) + eco.fixedDayCost(T, company.flag, 'active') * 30 + 300000;
  const options = jobOptions(state, ctx, ship, {
    costNoise: (v) => noisy(rng, v, skill * 2),
    saleNoise: () => 1 + rng.normal() * 0.012 / skill,
    avoidEmbargo: avoidsEmbargo(state, company),
    virtuous: company.ai?.leaning === 'vertueux',
    tradeBudget: company.ai?.noTrade ? 0 : (company.cash - reserve) * S.trade,
    finance: S.finance,
  });
  // Ce que le défi de l'été ajoute à un voyage qui paie déjà (jamais dans jobOptions, que le capitaine du joueur partage).
  for (const o of options) if (o.profit > 0) o.perDay += tridentLure(state, ship, o) / Math.max(1, o.days);
  options.sort((a, b) => b.perDay - a.perDay);
  const best = options[1]?.profit > 0 && aiMisses(state, rng) ? options[1] : options[0]; // raté (difficulté) : le deuxième meilleur fret
  if (best && best.profit > 0) {
    ship.aiIdleSince = null;
    if (gearUp(state, ctx, company, ship, best.to, best.c)) return; // protection posée avant les eaux des pirates : il repart au prochain tour ; sinon des gardes peut-être
    if (best.kind === 'contract') {
      // S'assurer de pouvoir payer le plein avant de s'engager.
      const p = act.planVoyage(state, ctx, ship, best.c.to, T.speed);
      const fuelCost = Math.max(0, Math.min(tankOf(ship), p.needFuel * 1.12) - ship.fuel) * eco.fuelPrice(state, here, ship);
      if (fuelCost > company.cash - 100000 && !act.borrow(state, company.id, fuelCost - company.cash + 200000).ok) {
        ship.aiWait = state.t + 24;
        return;
      }
      hireGuards(ship, best.c);
      if (act.acceptContract(state, ctx, ship.id, best.c.id, { speed: T.speed, autoRefuel: true }).ok) takeParcel(state, ctx, company, ship, best.c.to);
    } else {
      const r = act.buyCargo(state, ctx, ship.id, best.good, best.qty, best.finance);
      if (r.ok) { takeParcel(state, ctx, company, ship, best.to); act.depart(state, ctx, ship.id, best.to, T.speed, true); }
    }
    return;
  }

  // 3 ter. Rien d'intéressant ici : démarcher les chargeurs (une fois par escale) avant de repartir à vide.
  if (!canProspect(ship) && rng.chance(PROSPECT.ai) && startProspect(state, rng, ship, ctx).ok) return;

  // 3 bis. Compagnie audacieuse sans rien de mieux : livrer un colis discret, ce qui la repositionne.
  if (company.ai?.daring && !ship.contraband && !ship.cargo) {
    const offers = (state.offers || []).filter((o) => o.from === here && o.pay >= 250000);
    for (const o of offers.sort((a, b) => b.pay - a.pay)) {
      const before = (state.offers || []).length;
      takeParcel(state, ctx, company, ship, o.to);
      if ((state.offers || []).length < before && act.depart(state, ctx, ship.id, o.to, T.speed, true).ok) return;
      if (ship.contraband) break;
    }
  }

  // 3 quater. Compagnie de l'ombre : aller chercher les affaires noires dans les ports louches sous embargo, d'abord dans
  // les pays où elle n'est pas encore « de la famille » (✮4, sim/mafia.js), là où elle a déjà le plus d'étoiles.
  if (aiContacts(state, rng, ship)) return;
  if (company.ai?.leaning === 'ombre' && darkCapable(ship) && !ship.cargo && rng.chance(0.4)) {
    const dark = PORT_IDS.filter((p) => p !== here && darkPort(p) && !grudgeAt(state, company, p) && !vendettaOf(state, company, p) && eco.fitsPort(p, ship) && !closedPort(company, p) && ctx.distanceInfo(here, p)
      && !(isSeasonal(p) && act.planVoyage(state, ctx, ship, p, T.speed * 0.9).iceRisk > 0)) // ports russes du réseau de l'ombre : pas vers les glaces
      .map((p) => [p, (starIn(company, PORTS[p].flag) >= 4 ? 1 : 3 + starAt(company, p)) / (ctx.distanceInfo(here, p).nm + 1500)]);
    if (dark.length && act.depart(state, ctx, ship.id, rng.weighted(dark), T.speed, true).ok) return;
  }

  // 4. Rien d'intéressant ici : se repositionner vers un port qui exporte ce que
  //    le navire sait transporter (même loin s'il n'y a rien à proximité), ou attendre.
  const candidates = [];
  for (const p of PORT_IDS) {
    if (p === here || !eco.fitsPort(p, ship) || strictRisk(ship, p)) continue;
    const d = ctx.distanceInfo(here, p)?.nm;
    if (!d) continue;
    if (isSeasonal(p) && act.planVoyage(state, ctx, ship, p, T.speed * 0.9).iceRisk > 0) continue; // pas vers les glaces
    const n = state.contracts.filter((c) => c.from === p && c.takenBy === null && eco.holdFor(ship.type, c.good)
      && !act.checkContract(state, ctx, { ...ship, port: p, cargo: null }, c)).reduce((a, c) => a + (c.navy != null ? 4 : 1), 0); // la marine attend ses cargaisons
    if (n) candidates.push([p, n / (d + 800)]);
  }
  // Lots soldés : un port qui solde ce que le navire sait charger vaut le détour, s'il a de quoi
  // l'acheter et peut y être à temps (il s'y engage au départ : les autres le voient venir).
  const lotFor = {};
  if (!company.ai?.noTrade && (company.cash - reserve) * S.trade > 300000) {
    for (const l of state.lots || []) {
      const hold = eco.holdFor(ship.type, l.good);
      if (l.left <= 0 || !lotSeen(state, l, company) || l.port === here || !hold || !eco.portHandles(l.port, hold) || !eco.fitsPort(l.port, ship) || strictRisk(ship, l.port) || grudgeAt(state, company, l.port)) continue;
      const d = ctx.distanceInfo(here, l.port)?.nm;
      if (!d || lotRoom(l, ship.id) < shipDwt(ship) * 0.4 || state.t + d / (T.speed * 0.9) + 12 > l.until) continue;
      lotFor[l.port] = l.id;
      candidates.push([l.port, 2 / (d + 800)]);
    }
  }
  const hereHasWork = Object.keys(PORTS[here].exp).some((g) => eco.holdFor(ship.type, g) && eco.portHandles(here, eco.holdFor(ship.type, g)));
  if (candidates.length && (!hereHasWork || rng.chance(0.35))) {
    candidates.sort((a, b) => b[1] - a[1]);
    const p = rng.weighted(candidates.slice(0, 3));
    ship.lotBuy = lotFor[p] ?? null;
    const r = act.depart(state, ctx, ship.id, p, T.speed * 0.9, true);
    if (r.ok) return;
    ship.lotBuy = null;
  }
  // 5. Marché déprimé et rien à faire depuis deux semaines : on désarme le navire
  //    (l'équipage débarque, les frais fixes tombent à un tiers) en attendant la reprise.
  ship.aiIdleSince ??= state.t;
  if (state.t - ship.aiIdleSince > 14 * D && eco.freightLevel(state, ship.type) < S.layup && !ship.cargo) {
    if (act.layUp(state, ship.id).ok) { ship.aiIdleSince = null; return; }
  }
  ship.aiWait = state.t + rng.int(18, 48);
}

// Un inscrit au défilé du salon naval (sim/boatshow.js) : à moins de SHOW.aiLead jours (trajet compris), il ne prend plus
// de fret et y va ; à quai, coque et pont remis en état s'il en a le temps, puis il attend. Aussi pour les dirigeants
// (sim/leaders.js leaderShipIdle). true : le navire a reçu sa consigne.
export function aiShowMove(state, ctx, ship) {
  if (ship.cargo || !showOpen(state) || !entered(state, ship)) return false;
  const S = showOf(state), at = reachT(state, ctx, ship, S.port);
  if (at == null || at > S.t) { leaveShow(state, ship.owner, ship.id); return false; }
  if (S.t - at > SHOW.aiLead * HOURS_PER_DAY) return false; // pas encore : il travaille
  if (ship.port === S.port) {
    // À quai au salon : la coque et le pont remis en état s'il en a le temps (sim/boatshow.js afterRepair), puis il attend.
    const fix = afterRepair(state, ship, S.port);
    if (fix && fix.r.anchors > showAnchors(state, ship).anchors && state.t + fix.q.hours < S.t && act.repair(state, ship.id, 100, fix.q.ids).ok) return true;
    ship.aiWait = Math.min(S.t + 1, state.t + 2 * HOURS_PER_DAY);
    return true;
  }
  return act.depart(state, ctx, ship.id, S.port, SHIP_TYPES[ship.type].speed, true).ok;
}

// ---------- Évaluation partagée avec le capitaine à la barre des joueurs (sim/orders.js) ----------
// Les mêmes calculs servent à l'IA et au « capitaine à la barre » : l'IA se trompe un peu (costNoise,
// saleNoise : son erreur d'estimation), le capitaine voit juste et reste dans les limites du joueur (skip).

// Meilleur débouché pour la marchandise à bord (sans contrat) : ici, ou un autre port après le voyage.
// Jamais un port où elle est déjà passée sans être vendue, ni celui où elle a été achetée (deux ports dont les cours
// se croisent la faisaient naviguer sans fin de l'un à l'autre) ; après OUTLET_HOPS détours, elle se vend où elle est.
// Qui l'emmène ailleurs le note avec carryCargo. o : { avoidEmbargo, skip(port, trip) }.
export const OUTLET_HOPS = 2;
export function bestOutlet(state, ctx, ship, o = {}) {
  const company = state.companies[ship.owner];
  const here = ship.port;
  const sale = act.quoteSale(state, ship);
  let best = { port: here, value: sale && sale.possible ? sale.net : -Infinity };
  const passed = ship.cargo.passed || [];
  if (passed.length >= OUTLET_HOPS && best.value > -Infinity) return best;
  for (const p of PORT_IDS) {
    if (p === here || p === ship.cargo.boughtAt || passed.includes(p)) continue;
    if (!eco.portHandles(p, ship.cargo.hold) || !eco.fitsPort(p, ship) || strictRisk(ship, p)) continue;
    // Même prudence qu'à l'achat : pas de détour par un pays sous embargo si l'on s'en abstient,
    // et sinon l'amende possible est comptée (sans quoi l'IA y vend dès que le cours y est meilleur).
    const emb = eco.isEmbargoedPort(p);
    if (emb && o.avoidEmbargo) continue;
    if (grudgeAt(state, company, p) || vendettaOf(state, company, p)) continue; // un gang nous y attend
    const trip = tripCost(state, ctx, ship, p);
    if (!trip) continue;
    if (o.skip?.(p, trip)) continue;
    const gross = quoteSellAt(state, p, ship.cargo.good, ship.cargo.qty, trip.days, ship.id, undefined, act.grainDeal(state, ctx, ship, p, ship.cargo)).total;
    const net = gross * 0.97 - trip.cost - (emb ? embargoCost(state, company, ship, gross) : 0) - partnerCut(state, company, p, gross * 0.97 - ship.cargo.cost); // la part du gang (sim/mafia.js PARTNER)
    if (net > best.value * 1.05) best = { port: p, value: net };
  }
  return best;
}

// La marchandise est partie de `from` vers un meilleur débouché : ce port est noté (bestOutlet ne l'y ramène plus).
export function carryCargo(ship, from) {
  if (ship.cargo && !ship.cargo.contractId && !ship.cargo.passed.includes(from)) ship.cargo.passed.push(from);
}

// Les chargements possibles au port (contrats, puis négoce), triés par bénéfice par jour.
// o : { costNoise(v), saleNoise(), avoidEmbargo, virtuous, tradeBudget, finance (prêts des négociants),
//       skip(kind, good, to, trip) : filtre en plus (les limites du capitaine à la barre),
//       goods : seulement ces marchandises, écartées avant tout calcul de trajet (sa marchandise préférée) }.
export function jobOptions(state, ctx, ship, o) {
  const company = state.companies[ship.owner];
  const T = SHIP_TYPES[ship.type];
  const here = ship.port;
  const options = [];
  // La vertueuse vise « Mers propres » une fois sa flotte faite (AI_VIRTUOUS.cleanFrom navires) : plus de cargaison polluante
  // si le navire sait porter autre chose. Plus tôt, s'en priver freinait trop sa croissance (rachetée 60 fois sur 64).
  const clean = o.virtuous && cleanHolds(T) && shipsOf(state, company.id).length >= AI_VIRTUOUS.cleanFrom;
  const shuns = (g) => clean && dirtyGood(g);
  if (surveyLate(state, ship)) return options; // visite du chantier en retard : ni contrat ni négoce
  for (const c of state.contracts) {
    if (c.from !== here || c.takenBy !== null) continue;
    if ((c.special || c.sealed) && o.noJobs) continue; // le capitaine à la barre laisse les missions spéciales (sim/seajobs.js) et la cargaison confidentielle au patron
    if (o.goods && !o.goods.includes(c.good)) continue;
    if (c.embargo && o.avoidEmbargo) continue; // pavillon qui applique les sanctions, ou déjà sanctionnée : on s'abstient
    if (shuns(c.good)) continue;
    if (act.checkContract(state, ctx, ship, c)) continue;
    if (grudgeAt(state, company, c.to) || vendettaOf(state, company, c.to)) continue; // un gang nous y attend
    if (strictRisk(ship, c.to)) continue; // simple coque, faux certificat : on évite les ports exigeants plutôt que de risquer l'amende
    const loadH = eco.handlingHours(here, c.hold, c.qty, ship.type) + eco.handlingHours(c.to, c.hold, c.qty, ship.type);
    const trip = tripCost(state, ctx, ship, c.to, loadH);
    if (!trip || trip.plan.error) continue;
    if (state.t + (trip.days + 1) * D > c.deadline) continue;
    if (o.skip?.('contract', c.good, c.to, trip)) continue;
    // (Le risque d'impayé n'est pas déduit : la prime de risque des chargeurs peu fiables le
    // compense, et le déduire faisait pencher toutes les stratégies vers les citernes.)
    // Aide d'urgence : à perte ; seule l'IA vertueuse (qui vise la victoire de la réputation) y gagne de la vertu utile.
    const virtuous = !!o.virtuous;
    const repValue = c.charity && virtuous ? aidVirtue(state, company, c) * 300000 : c.navy != null && !company.human ? navyStep(state, company, c) * NAVY.aiPoint : 0; // vertu dégressive si elle a déjà livré cette marchandise à cet appel ; une cargaison de la marine : le cap moral qu'elle fait monter
    const pay = farePay(state, company.id, c) * shipperK(company, c) * winterPayK(company, c) * contractK(state, company.id, c) * foulK(state, company, c); // chargeur soucieux de son image ; port d'hiver ; records et haut fait (sim/perks.js)
    // L'IA vertueuse (victoire de la réputation) fuit le pétrole, qui lui coûte de la vertu : elle n'en
    // transporte que faute de mieux.
    const oilShame = virtuous && OIL_GOODS.includes(c.good) ? pay * VIRTUOUS_OIL_PENALTY : 0;
    const risk = c.special ? jobRiskCost(state, company, ship, c, trip.plan.route, T.speed) : 0; // mission spéciale : ce que son risque coûte en moyenne
    let profit = pay - o.costNoise(trip.cost) - risk - (c.embargo ? embargoCost(state, company, ship, c.pay) : 0) + repValue - oilShame;
    options.push({ kind: 'contract', c, to: c.to, profit, perDay: profit / Math.max(1, trip.days), days: trip.days });
  }
  const purse = boxLeft(ship), tradeBudget = purse == null ? o.tradeBudget || 0 : Math.min(o.tradeBudget || 0, purse); // un navire prêté : sa caisse, sans prêt (sim/trident/bottle.js)
  if (tradeBudget > 300000 && !(eco.isEmbargoedPort(here) && o.avoidEmbargo) && !hullBanned(state, ship, here)) { // côte fragile fermée : pas de chargement
    for (const g of Object.keys(PORTS[here].exp)) {
      const hold = eco.holdFor(ship.type, g);
      if (!hold || !eco.portHandles(here, hold) || shuns(g) || (o.goods && !o.goods.includes(g))) continue;
      const stock = buyableStock(state, here, g, company); // lot soldé compris (quoteBuy le compte à son prix)
      const unit = eco.buyPrice(state, here, g);
      // Financement par les négociants du port : une cale plus pleine, contre des intérêts.
      const terms = lenderTerms(company, here);
      const plans = [[tradeBudget, null]];
      if (o.finance && !terms.why && purse == null) {
        // Dans la limite du crédit : apport + ce qu'il reste à emprunter.
        const room = creditRoom(state, company);
        const cap = Math.min(tradeBudget / (1 - terms.ltv), tradeBudget + room);
        if (cap > tradeBudget * 1.2) plans.push([cap, { ...terms, ltv: Math.min(terms.ltv, room / cap) }]);
      }
      for (const [budget, fin] of plans) {
        const qty = Math.floor(Math.min(shipDwt(ship), stock, budget / (unit * 1.05)) / 100) * 100;
        if (qty < shipDwt(ship) * 0.4) continue;
        const buy = act.quoteBuy(state, ship, g, qty);
        const loan = fin ? buy.total * fin.ltv : 0;
        for (const p of PORT_IDS) {
          if (eco.isEmbargoedPort(p) && o.avoidEmbargo) continue;
          if (grudgeAt(state, company, p) || vendettaOf(state, company, p)) continue; // un gang nous y attend
          if (p === here || !buysHere(state, p, g) || !eco.portHandles(p, hold) || !eco.fitsPort(p, ship) || strictRisk(ship, p)) continue;
          const loadH = eco.handlingHours(here, hold, qty, ship.type) + eco.handlingHours(p, hold, qty, ship.type);
          const trip = tripCost(state, ctx, ship, p, loadH);
          if (!trip || trip.plan.error) continue;
          if (o.skip?.('trade', g, p, trip)) continue;
          // Cours attendu à l'arrivée (les prix momentanément hauts retombent pendant le voyage),
          // appel d'offres compris (sa part encore libre, si l'on arrive avant la date limite).
          const fixed = act.grainDeal(state, ctx, ship, p, { good: g, qty, hold, cost: buy.total }); // un port du grenier vide : prix fixe
          const sell = quoteSellAt(state, p, g, qty, trip.days, ship.id, undefined, fixed).total - qty * eco.HANDLING_COST[hold];
          const L = fin ? loanQuote(loan, fin.rate, trip.days) : null, interest = L ? L.interest + L.short : 0; // frais de prêt court compris
          // Coût d'opportunité de l'argent immobilisé dans la cargaison (il aurait pu acheter des
          // navires) : sans lui, l'IA négocie trop, sa flotte grandit moins et elle devient fragile.
          const locked = ((buy.total - loan) * AI_CAPITAL_COST * Math.max(1, trip.days)) / 365;
          // Prudence : on retire une marge de risque proportionnelle à la durée et à la volatilité.
          const risk = buy.total * eco.volOf(state, g) * Math.sqrt(trip.days) * 1.2; // un prix instable pèse trois fois plus
          // Le bruit porte sur le cours de revente (quelques %), pas sur toute la valeur :
          // sinon l'IA choisit systématiquement les erreurs d'estimation les plus optimistes.
          const tainted = (eco.isEmbargoedPort(here) ? buy.total : 0) + (eco.isEmbargoedPort(p) ? sell : 0);
          const oilShame = o.virtuous && OIL_GOODS.includes(g) ? sell * VIRTUOUS_OIL_PENALTY : 0; // l'IA vertueuse fuit le pétrole
          const gang = partnerCut(state, company, p, sell - buy.total - interest); // la part du gang de la ville (sim/mafia.js PARTNER)
          let profit = sell * o.saleNoise() - buy.total - trip.cost - risk - interest - locked - (tainted ? embargoCost(state, company, ship, tainted) : 0) - oilShame - gang;
          options.push({ kind: 'trade', good: g, qty, to: p, finance: fin ? { source: 'origin' } : null, profit, perDay: profit / Math.max(1, trip.days), days: trip.days });
        }
      }
    }
  }
  options.sort((a, b) => b.perDay - a.perDay);
  return options;
}

// Pas de commerce avec les pays sous embargo : pavillon qui applique les sanctions,
// ou compagnie mise à l'amende il y a moins d'un an.
// (Une compagnie de l'ombre passe outre : elle vise la flotte fantôme, et compte les amendes.)
// Part du fret que l'IA vertueuse « paie » pour transporter du pétrole (sa vertu y fond).
export const VIRTUOUS_OIL_PENALTY = 0.35;
// Un navire qui sait porter au moins une marchandise propre.
const cleanHolds = (T) => Object.entries(GOODS).some(([g, G]) => !G.future && !dirtyGood(g) && G.holds.some((hd) => T.holds.includes(hd)));
const avoidsEmbargo = (state, company) => company.ai?.leaning !== 'ombre' && (ENFORCING.has(company.flag) || company.ai?.leaning === 'vertueux' || (company.ai?.noEmbargoUntil || 0) > state.t);
// Amende attendue pour un commerce sous embargo (le navire finira presque toujours
// par faire escale dans un pays qui applique les sanctions dans l'année).
function embargoCost(state, company, ship, value) {
  const prev = taintActive(state, ship)?.value || 0; // amende déjà en jeu (des papiers réécrits, eux, tomberaient)
  const fine = sanctionFine(company, { value: markedValue(state, ship) + value });
  // Une amende possible que la compagnie ne pourrait pas encaisser : on s'abstient (sinon une seule
  // amende met une petite compagnie à découvert et la banque saisit ses navires).
  if (fine > Math.max(0, assetWorth(state, company.id)) * EMBARGO_FINE_MAX) return Infinity;
  return (fine - (prev ? sanctionFine(company, { value: prev }) : 0)) * 0.85;
}
// Part de la valeur nette qu'une amende possible peut atteindre avant que l'IA renonce au commerce sous embargo.
export const EMBARGO_FINE_MAX = 0.3;

// Compagnie audacieuse : accepter un colis discret qui va dans la même direction,
// si le risque de se faire prendre paraît raisonnable.
function takeParcel(state, ctx, company, ship, to) {
  if (!company.ai?.daring || ship.contraband) return;
  const o = (state.offers || []).find((x) => x.from === ship.port && x.to === to);
  if (!o) return;
  const route = ctx.route(ship.port, to, ctx.closedCanals(state, ship));
  const pr = patrolRisk({ ...ship, contraband: o }, route, SHIP_TYPES[ship.type].speed);
  const caught = 1 - (1 - detectionChance(ship, to, company, cargoSteps(state, ship), cargoCustomsK(state))) * (1 - (pr?.caught || 0));
  // Ce que coûterait une prise, à sa taille (choix du propriétaire 2026-12-09 : les jeunes compagnies de l'ombre mouraient
  // de leurs premiers colis) : la chance d'être pris avec ce navire et cet équipage × l'amende, puis l'amende seule.
  const fine = seizureFine(o.pay, firstCatch(state, company)), worth = Math.max(1, assetWorth(state, company.id));
  if (fine > FINE_SHARE.sink * worth || caught * fine > FINE_SHARE.expect * worth) return;
  if (caught < (company.ai?.leaning === 'ombre' ? 0.1 : 0.08)) acceptOffer(state, ship.id, o.id);
}

// Coût par tonne et par mille d'un navire d'occasion, comparé au navire moderne
// de taille la plus proche (> 1 : plus économique, < 1 : gouffre à carburant).
function efficiency(state, company, listing) {
  const fuel = eco.worldFuelPrice(state);
  // Carburant, frais fixes, entretien et risque d'incident (un incident moyen coûte ~150 k$ × taille).
  const perTnm = (T, age, cond = 90) => (eco.burnPerDay(T, T.speed, age) * fuel + eco.fixedDayCost(T, company.flag, 'active', age)
    + eco.upkeepPerSeaDay(state, T, age) * 0.7 + INCIDENT_BASE * wearRisk(cond, age) * 150000 * Math.sqrt(T.gt / 5000)) / (T.dwt * T.speed);
  const T = SHIP_TYPES[listing.type];
  let ref = null, best = Infinity;
  for (const R of Object.values(SHIP_TYPES)) {
    if (R.vintage || !R.holds.some((h) => T.holds.includes(h))) continue;
    const d = Math.abs(Math.log(R.dwt / T.dwt));
    if (d < best) { best = d; ref = R; }
  }
  return ref ? Math.min(1.5, perTnm(ref, 0) / perTnm(T, listing.age, Math.max(listing.condition, 85))) : 1;
}

// Décisions de flotte et de trésorerie, une fois par jour.
export function aiDaily(state, ctx, rng, company) {
  if (company.bankrupt) return;
  stuntsDay(state, ctx, company); // les exploits de la légende (sim/brains/stunts.js)
  const ships = shipsOf(state, company.id);
  const S = styleOf(company);
  const monthlyFixed = ships.reduce((s, sh) => s + eco.fixedDayCost(SHIP_TYPES[sh.type], company.flag, sh.status, 0, sh.crew) * 30, 0);

  // Trésorerie : couvrir un découvert, rembourser quand on est à l'aise.
  if (company.cash < 0) act.borrow(state, company.id, -company.cash + monthlyFixed * 0.5);
  else if (company.debt > 0 && company.cash > 4e6 + monthlyFixed * 2) {
    act.repay(state, company.id, company.cash - (3e6 + monthlyFixed * 2));
  }

  // Équipage : un équipage aguerri se rentabilise sur un navire cher ou vieux (un cran de plus ou de moins selon le style).
  for (const sh of ships) {
    if (sh.status !== 'port') continue;
    const T = SHIP_TYPES[sh.type], age = eco.ageYears(state, sh);
    const want = Math.max(0, Math.min(2, (T.price >= 120 ? 2 : T.price >= 55 && age < 20 ? 1 : 0) + S.crew));
    if ((sh.crew || 0) !== want && (sh.crew || 0) < 3 && company.cash > 2e6) act.setCrew(state, sh.id, want);
  }
  // Au chantier, l'équipement qui paie sur ce navire (AI_GEAR) : cachettes pour l'ombre, atelier de bord sur un vieux
  // navire, hélice économe sur un jeune. La protection anti-pirates et les gardes se décident selon la route (gearUp).
  for (const sh of ships) {
    if (sh.status !== 'port' || sh.busyWhat || !PORTS[sh.port].repair) continue;
    const age = eco.ageYears(state, sh), want = (id, cash) => !hasEquip(sh, id) && canEquip(sh, id) && company.cash > cash;
    if (company.ai.leaning === 'ombre' && darkCapable(sh) && want('cachettes', AI_GEAR.hideCash)) installEquipment(state, sh.id, 'cachettes');
    else if (age >= AI_GEAR.workshopAge && want('atelier', AI_GEAR.workshopCash)) installEquipment(state, sh.id, 'atelier');
    else if (age < AI_GEAR.ecoAge && want('economiseur', AI_GEAR.ecoCash)) installEquipment(state, sh.id, 'economiseur');
  }
  // Réarmer les navires désarmés quand le fret repart. Une petite compagnie n'attend pas d'avoir
  // 1 M$ en caisse : sinon elle s'éteint, navires à quai, pendant que sa dette grossit.
  for (const sh of ships) {
    if (sh.status !== 'laidup') continue;
    sh.laidAt ??= state.t;
    const cost = 20000 + SHIP_TYPES[sh.type].opex * 3;
    // Remplacé par un neuf déjà livré : vendu tel quel.
    if (sh.aiRetire && !state.orders.some((o) => o.id === sh.aiRetire)) sellOwn(state, ctx, sh);
    else if (eco.freightLevel(state, sh.type) >= 0.97 && company.cash > cost + 400000) act.reactivate(state, sh.id);
    // Désarmé depuis plus d'un an et compagnie endettée : capital mort, on le vend.
    else if (company.debt > 0 && state.t - sh.laidAt > 365 * D && ships.length > 1) act.sellShip(state, ctx, sh.id);
  }
  // Au bord de la saisie : vendre soi-même un navire (mieux payé que par la banque).
  if (company.cash < 0 && company.debt >= creditLimit(state, company) * 0.95) {
    const sellable = ships.filter((sh) => (sh.status === 'laidup' || (sh.status === 'port' && !sh.busyWhat)) && !hasCargo(sh) && !sh.lent)
      .sort((a, b) => (a.status === 'laidup' ? -1 : 0) - (b.status === 'laidup' ? -1 : 0) || eco.shipValue(state, a) - eco.shipValue(state, b));
    if (sellable.length) act.sellShip(state, ctx, sellable[0].id);
  }

  // Frais de grande flotte (core.js, FLEET) : le nombre de navires au-delà duquel un navire de plus ne paie plus ses frais.
  // Nettement au-delà (après un rachat surtout) : vendre tout de suite les moins bons. À la limite : monter en gamme
  // (un navire plus gros remplace le plus petit).
  const kept = ships.filter((sh) => !sh.aiRetire && !sh.lent);
  const limit = shipLimit(state, company);
  if (kept.length > limit + 1) {
    const worst = kept.slice().sort((a, b) => eco.shipValue(state, a) - eco.shipValue(state, b)).slice(0, kept.length - limit);
    for (const sh of worst) sh.aiRetire = -1; // vendu dès qu'il est libre et vide
  }
  // Navires comptés : ceux qu'on garde, plus les neufs commandés qui ne remplacent personne.
  const count = kept.length + state.orders.filter((o) => o.owner === company.id && !ships.some((sh) => sh.aiRetire === o.id)).length;
  const full = count >= limit;
  // Achat d'un navire environ une fois par mois si les finances le permettent.
  if (state.t < (company.ai.nextFleet || 0)) return;
  company.ai.nextFleet = state.t + rng.int(30, 60) * D;
  // Valeur de la flotte, commandes au chantier comprises (un navire neuf payé à crédit n'est pas encore livré).
  const value = fleetValue(state, company.id) + ordersValue(state, company.id);
  if (company.debt > value * (ships.length < AI_RENEW.starter ? AI_STYLE_NEUTRAL.debt : S.debt) && ships.length) return; // sans navire, on rachète de quoi repartir (sinon la compagnie reste à quai pour toujours)
  // Taille de flotte en « points » : un petit cargo compte moins qu'un géant (un navire déjà remplacé ne compte plus).
  const points = ships.filter((sh) => !sh.aiRetire).reduce((s, sh) => s + fleetPoints(sh.type), 0);
  // La vertueuse grandit jusqu'à AI_VIRTUOUS.fleet navires quels que soient leurs points (« École de la mer »).
  const cap = company.ai.leaning === 'vertueux' && count < AI_VIRTUOUS.fleet ? Infinity
    : eco.TUNING.aiFleet * (0.5 + 0.5 * (company.ai.skill || 1)) * (company.ai.leaning === 'batisseur' ? AI_BUILDER_FLEET : 1);
  // En marché déprimé ou après un mois déficitaire : pas d'emprunt, et une réserve de trois mois.
  const avgFreight = eco.HOLD_TYPES.reduce((x, h) => x + state.market.freight[h], 0) / eco.HOLD_TYPES.length / eco.FREIGHT_NORMAL;
  const prudent = avgFreight < 0.88 || bookTotal(company.lastMonth) < 0;
  // Navires neufs : remplacer le plus vieux une fois la flotte au plafond, ou grandir avec du neuf.
  if (aiNewBuild(state, rng, company, ships, { atCap: points >= cap || full, avgFreight, prudent, value, S })) return;
  if (points >= cap) return;
  const credit = S.borrow || ships.length < AI_RENEW.starter ? Math.min(creditRoom(state, company), Math.max(0, company.cash * 0.6)) : 0;
  const budget = prudent ? company.cash - monthlyFixed * 3 : company.cash * 0.85 + credit;
  if (full) {
    // Monter en gamme : un navire nettement plus gros que le plus petit de la flotte, qui est vendu dès qu'il est libre.
    const small = kept.filter((sh) => sh.status !== 'laidup').sort((a, b) => fleetPoints(a.type) - fleetPoints(b.type) || eco.shipValue(state, a) - eco.shipValue(state, b))[0];
    if (!small || budget < 1.5e6) return;
    const bought = buyOne(state, ctx, rng, company, budget, fleetPoints(small.type) * 1.4);
    if (bought) small.aiRetire = -1;
    return;
  }
  // Plusieurs petits navires d'un coup si le budget le permet (comme le ferait un joueur).
  let left = budget, pts = points, have = count;
  for (let n = 0; n < 3 && left >= 1.5e6 && pts < cap && have < limit; n++) {
    const bought = buyOne(state, ctx, rng, company, left);
    if (!bought) break;
    left -= bought.price;
    pts += fleetPoints(bought.type);
    have++;
  }
}
// Avant un voyage dans les eaux des pirates (choix du propriétaire 2026-12-13 : « selon la route ») : au chantier, la
// protection anti-pirates si l'attaque est probable (AI_GEAR.protectOdds), le navire repart au prochain tour ; sinon des
// gardes armés pour ce voyage quand le risque reste fort (AI_GEAR.guardOdds ; la vertueuse, qui vise « Corsaire », dès
// AI_VIRTUOUS.guardOdds). Renvoie vrai si le navire reste au chantier.
// c : le contrat visé (un convoi de danger : les pirates de sa route l'attendent, sim/seajobs.js).
function gearUp(state, ctx, company, ship, to, c = null) {
  const T = SHIP_TYPES[ship.type], plan = act.planVoyage(state, ctx, ship, to, T.speed);
  const loaded = withJob(ship, c), r = plan.error ? null : piracyRisk(loaded, plan.route, T.speed, company, 1, piracyNow(state, loaded));
  ship.guardsNext = false;
  if (!r) return false;
  if (!hasEquip(ship, 'citadelle') && !ship.busyWhat && PORTS[ship.port].repair && r.attack >= AI_GEAR.protectOdds && company.cash > AI_GEAR.protectCash
    && installEquipment(state, ship.id, 'citadelle').ok) return true;
  const odds = company.ai?.leaning === 'vertueux' ? AI_VIRTUOUS.guardOdds : AI_GEAR.guardOdds;
  ship.guardsNext = r.attack >= odds && company.cash > AI_GEAR.guardCash;
  return false;
}
// Équipement des rivaux : protection anti-pirates dès protectOdds d'attaque sur la route et protectCash en caisse ;
// gardes pour un voyage dès guardOdds (guardCash en caisse) ; cachettes pour l'ombre (hideCash) ; atelier de bord à
// partir de workshopAge ans (workshopCash) ; hélice économe sous ecoAge ans (ecoCash).
export const AI_GEAR = { protectOdds: 0.03, protectCash: 3e6, guardOdds: 0.08, guardCash: 1e6, hideCash: 1e6, workshopAge: 18, workshopCash: 4e6, ecoAge: 15, ecoCash: 6e6 };
// La vertueuse (victoire de la réputation) : flotte d'au moins `fleet` navires (« École de la mer », « Sans tache »),
// cargaisons propres dès cleanFrom navires (« Mers propres »), gardes armés dès guardOdds d'attaque sur la route (« Corsaire »).
export const AI_VIRTUOUS = { fleet: 12, cleanFrom: 12, guardOdds: 0.05 };
// Frais de grande flotte : la limite que se donne l'ordinateur, comme un joueur qui lit ses résultats. Le n-ième navire coûte
// (n − FLEET.free) × FLEET.step par mois : il l'achète tant que ces frais ne prennent pas plus de AI_OVERHEAD_SHARE de
// ce que lui rapporte un navire en moyenne (company.perShip, game.js). Jamais plus de AI_OVERHEAD_MAX navires au-delà.
export const AI_OVERHEAD_SHARE = 0.7, AI_OVERHEAD_MAX = 12;
function shipLimit(state, company) {
  const g = Math.max(0, company.perShip ?? 0);
  // Jamais au-delà de la limite du pacte des actionnaires (sim/pact.js) : la part qu'ils prendraient coûte plus qu'un navire ne rapporte.
  return Math.min(pactRoom(company), fleetFree(state, company.id) + Math.min(AI_OVERHEAD_MAX, Math.floor(AI_OVERHEAD_SHARE * g / FLEET.step)));
}
const fleetPoints = (typeId) => Math.max(0.4, Math.sqrt(SHIP_TYPES[typeId].dwt / 50000));

// Navires neufs (course technologique). Flotte au plafond : la compagnie remplace son plus vieux navire, une fois
// l'âge de son style atteint, par un neuf de la même famille (le vieux est vendu à la livraison). Sous le plafond :
// elle grandit avec du neuf quand sa trésorerie dépasse le seuil de son style. Elle emprunte au chantier comme le joueur
// (« Emprunter et acheter ») si son style emprunte, sans dépasser sa dette maximale, et prend les options de son style.
const aiYard = (typeId, opts) => (act.yardSooner('busan', typeId) ? 'busan'
  : Object.keys(act.YARDS).find((y) => opts.includes(act.YARDS[y].free)) || AI_RENEW.yard);
// Commande annulée dans un chantier (sim/yarddeal.js) : l'ordinateur la prend si le modèle est des siens, sous sa
// limite de navires, avec de quoi payer comptant et garder une marge.
export const AI_YARD_DEAL = { cash: 1.5 };
export function aiTakesDeal(state, company, d, price) {
  if (!company.ai || company.bankrupt || company.cash < price * AI_YARD_DEAL.cash) return false;
  if (company.ai.pool && !company.ai.pool.includes(d.type)) return false;
  if (company.ai.leaning === 'vertueux' && SHIP_TYPES[d.type].holds.includes('liquide')) return false;
  const fleet = ownShips(state, company.id).length + state.orders.filter((o) => o.owner === company.id).length;
  return fleet < shipLimit(state, company);
}
function aiNewBuild(state, rng, company, ships, { atCap, avgFreight, prudent, value, S }) {
  if (company.ai.leaning === 'ombre' && sealedTransponder({ gen: genNow(state) })) return false; // ni colis ni affaires noires
  if (avgFreight < 0.88) return false; // marché déprimé : on attend la reprise
  const R = AI_RENEW, virtuous = company.ai.leaning === 'vertueux';
  const orders = state.orders.filter((o) => o.owner === company.id).length;
  if (orders >= Math.min(R.maxOrders, 1 + Math.floor(company.cash / R.cashPerOrder))) return false;
  let old = null;
  if (atCap) {
    const age = virtuous ? Math.min(S.renewAge ?? Infinity, R.virtuousAge) : S.renewAge;
    if (age == null) return false;
    // Le plus vieux navire à l'âge de son remplacement, ou qui l'aura avant sa visite du chantier (fenêtre ouverte) :
    // remplacé tout de suite plutôt que de payer une visite pour un navire vendu peu après.
    const due = (sh) => { const a = eco.ageYears(state, sh); return a >= age || (surveyOpen(state, sh) && !surveyLate(state, sh) && a + (sh.surveyDue - state.t) / (365 * D) >= age); };
    old = ships.filter((sh) => !sh.aiRetire && sh.status !== 'laidup' && due(sh)).sort((a, b) => a.builtT - b.builtT)[0];
    if (!old) return false;
    // Raté (difficulté), tiré une fois par navire : remplacé AI_LATE_DAYS plus tard (sa visite payée entre-temps).
    if (old.aiLate == null) old.aiLate = aiMisses(state, rng) ? state.t + AI_LATE_DAYS * D : 0;
    if (old.aiLate > state.t) return false;
  } else if (ships.length < R.starter || prudent || avgFreight < 0.95 || company.cash < (virtuous ? Math.min(S.newCash, R.virtuousCash) : S.newCash)) return false;
  // Renouveler (ou grandir à crédit, pour un style qui veut du neuf d'abord) : trésorerie et prêt du chantier. Grandir
  // sinon : un navire d'au plus 60 % de la trésorerie, sans emprunt (le neuf rapporte moins par dollar que l'occasion).
  const room = S.borrow && !prudent ? Math.max(0, Math.min(creditRoom(state, company), value * S.debt - company.debt)) : 0;
  const budget = atCap || S.newFirst ? company.cash * 0.85 + room : company.cash * 0.6;
  const gen = genNow(state), lead = electricLead(company); // ville verte : l'électrique en avance (sim/home.js)
  const electric = (S.electric != null && electricRange(gen + lead) >= S.electric) || (virtuous && electricRange(gen + lead) >= R.virtuousElectric);
  const optsFor = (id) => [...new Set([...S.opts, ...(virtuous ? ['eco'] : []), ...(electric && optionOpen('electrique', id, gen, lead) ? ['electrique'] : [])])];
  const O = old && SHIP_TYPES[old.type];
  const yard = nationalYard(company) || R.yard; // chantier national : chez soi (plus tôt, deux ans de garantie)
  const options = Object.entries(SHIP_TYPES).filter(([id, T]) => !T.vintage && (!company.ai.pool || company.ai.pool.includes(id)) && !(virtuous && T.holds.includes('liquide'))
    && (!O || (T.holds[0] === O.holds[0] && T.dwt >= O.dwt * R.family[0] && T.dwt <= O.dwt * R.family[1]))
    && act.newBuildPrice(state, company, id, yard, optsFor(id)) <= budget)
    .map(([id, T]) => [id, Math.pow(T.dwt, S.size - 0.15) / Math.pow(T.price, S.thrift) * Math.sqrt(PORT_IDS.filter((p) => eco.servesType(p, id)).length / 12)
      * (company.ai.leaning === 'batisseur' && !ships.some((sh) => SHIP_TYPES[sh.type].holds[0] === T.holds[0]) ? 4 : 1)]);
  if (!options.length) return false;
  const typeId = rng.weighted(options), opts = optsFor(typeId);
  // Le chantier par sa spécialité (actions.YARDS) : Busan pour ses gaziers et géants, sinon celui qui offre une option
  // que veut son style, sinon le moins cher ; le chantier national d'abord. Gardé s'il reste dans le budget.
  const pick = nationalYard(company) || aiYard(typeId, opts);
  const at = act.newBuildPrice(state, company, typeId, pick, opts) <= budget ? pick : yard;
  const r = act.orderNewShip(state, company.id, typeId, at, null, { opts, loan: act.newBuildPrice(state, company, typeId, at, opts) > company.cash });
  if (!r.ok) return false;
  if (old) old.aiRetire = state.orders[state.orders.length - 1].id; // vendu à la livraison du remplaçant
  return true;
}

function buyOne(state, ctx, rng, company, budget, minPoints = 0) {
  const S = styleOf(company);
  // Une compagnie spécialisée (ai.pool) n'achète que ses types de navires ; son style dit quelles annonces elle regarde
  // (pas au départ : avec ses premiers navires, elle prend ce qu'elle trouve). L'IA vertueuse n'achète pas de pétroliers.
  const starter = shipsOf(state, company.id).length < AI_RENEW.starter;
  const minCond = starter ? Math.min(S.minCond, AI_STYLE_NEUTRAL.minCond) : S.minCond, maxAge = starter ? AI_STYLE_NEUTRAL.maxAge : S.maxAge;
  const affordable = state.used.filter((l) => l.price <= budget && l.condition > minCond && l.age <= maxAge && act.listingOpen(state, l, company.id) && fleetPoints(l.type) >= minPoints && (!company.ai.pool || company.ai.pool.includes(l.type)) && !(company.ai.leaning === 'vertueux' && SHIP_TYPES[l.type].holds.includes('liquide')));
  if (!affordable.length) return null;
  // Préférence pour les navires qui servent beaucoup de ports (un ULCC n'a que trois terminaux)
  // et qui coûtent peu à exploiter par rapport à un navire moderne de même taille.
  const reach = (typeId) => Math.sqrt(PORT_IDS.filter((p) => eco.servesType(p, typeId)).length / 12);
  // Prix réel : le prix affiché plus la remise en état à prévoir.
  const fix = (l) => {
    const T = SHIP_TYPES[l.type];
    return Math.max(0, 85 - l.condition) * pointCost(T, 1 + (100 - l.condition) / 120) * eco.repairIndex(state);
  };
  // Un bâtisseur veut un navire de chaque famille (record « La flotte complète »).
  const have = new Set(shipsOf(state, company.id).map((s) => SHIP_TYPES[s.type].holds[0]));
  const novelty = (l) => (company.ai.leaning === 'batisseur' && !have.has(SHIP_TYPES[l.type].holds[0]) ? 3 : 1);
  // Goûts du style : la taille (size), le prix (thrift), l'économie de carburant (eff).
  const pick = rng.weighted(affordable.map((l) => [l, Math.pow(SHIP_TYPES[l.type].dwt, S.size) / Math.pow(l.price + fix(l), S.thrift)
    * reach(l.type) * Math.pow(efficiency(state, company, l), S.eff) * novelty(l)]));
  if (pick.price > company.cash) act.borrow(state, company.id, pick.price - company.cash + 300000);
  return act.buyUsedShip(state, ctx, rng, company.id, pick.id).ok ? { price: pick.price, type: pick.type } : null;
}

export { contractById };
