// Moteur économique : cours mondiaux, marchés locaux (offre et demande),
// carburant, réparations, valeur des navires, contrats de fret.
import { GOODS, GOOD_IDS, isSealed, OIL_GOODS, FUTURE_GOODS, FUTURE_ROUTES, ROLL_ON_GOODS } from '../data/goods.js';
import { PORTS, PORT_IDS, FLAGS } from '../data/ports.js';
import { SHIP_TYPES, CREW_DAY_COST, CREW_LEVELS } from '../data/ships.js';
import { CLIENTS } from '../data/clients.js';
import { clientRel, clientDown, clientDemand, reserveFor, RESERVE_DAYS, RESERVE_BONUS } from './clients.js';
import { embargoOn } from '../data/sanctions.js';
import { clamp, HOURS_PER_DAY } from './util.js';
import { isSeasonal, iceOpen, iceRisk, ICE, ICE_SHIP } from './ice.js';
import { techValueK, shipDraft, underWarranty, isElectric, canCharge, goodOpen, goodGen } from './tech.js';
import { ELECTRIC, FUTURE_CONTRACTS } from '../data/tech.js';
import { TRIDENT } from '../data/trident.js';
import { portFeeShare } from './crew.js';
import { quoteJobs, idsToReach, pointCost } from './defects.js';
import { portFeeK } from './perks.js';
import { orderK, PREMIUM_REP, PREMIUM_SHARE, charterK } from './order.js';

export const FUEL_BASE = 620;          // $/t de fuel quand le cours des raffinés est à 1
export const HOLD_TYPES = ['vrac', 'liquide', 'divers', 'conteneurs', 'chimique', 'gpl', 'gnl', 'vehicules', 'frigo', 'lourd']; // les sortes de cales, une par marché du fret
export const CANAL_FEE = { suez: 12, panama: 10, nsr: 8 }; // $ par unité de jauge brute (Nord-Est : pilotes et brise-glaces)
export const BID_ASK = 0.01; // on achète 1 % au-dessus du cours, on vend 1 % au-dessous
export const BALLAST = 1.8; // ce qu'un contrat paie de plus pour le retour à vide et l'attente
export const SPREAD = 1.15;   // écart de prix entre ports exportateurs et importateurs (× GOODS.spread)
export const AI_FLEET = 10;   // taille de flotte visée par l'ordinateur, en « points » (habileté 1)
export const CYCLE = { sd: 0.0075, max: 0.3 }; // cycle mondial du fret : à-coups quotidiens et amplitude maximale (log)
// Décote des navires d'occasion (exposant de (1 - âge/durée de vie)) et hausse annuelle des frais fixes avec l'âge.
// Une décote lente garde le prix d'un vieux navire en rapport avec ce qu'il rapporte encore.
export const AGING = { dep: 0.75, opex: 0.015 };
export const TUNING = { ballast: BALLAST, spread: SPREAD, aiFleet: AI_FLEET, cycleSd: CYCLE.sd, cycleMax: CYCLE.max, dep: AGING.dep, opexAge: AGING.opex }; // réglages d'équilibrage (tests)
// Taux de fret « normal » (indice 100). Les taux suivent un cycle mondial lent
// (des années d'euphorie, puis des années de vaches maigres) et, autour de lui,
// les à-coups propres à chaque type de cargaison.
export const FREIGHT_NORMAL = 1.3;
export const FREIGHT_MIN = 0.6, FREIGHT_MAX = 2.6; // bornes de l'indice du fret
// Retour du fret vers le niveau du cycle : un écart se résorbe de 1/90 par jour (demi-vie d'environ deux mois).
export const FREIGHT_REVERT = 90;
// Trafics à sens unique (pétrole, gaz, fruits...) : le retour se fait presque toujours à vide.
// Le fret est d'autant plus cher que le navire a peu de chances de trouver un
// chargement pour le retour : un pétrolier rentre presque toujours à vide, un cargo
// polyvalent trouve quelque chose à charger dans chaque port.
// Calibré sur la part du temps passée chargée par chaque type de navire.
export const BALLAST_HOLD = {
  divers: 1.08, vrac: 1.1, conteneurs: 1.0, lourd: 1.15,
  chimique: 1.38, liquide: 1.46, vehicules: 1.45, gpl: 1.5, gnl: 1.45, frigo: 1.42,
};

// ---------- Marché ----------
export function initMarket(rng) {
  const world = {};
  for (const g of GOOD_IDS) world[g] = rng.range(0.94, 1.06);
  const cycle = rng.range(-0.04, 0.12); // la partie commence dans un marché à peu près normal
  const freight = {};
  for (const h of HOLD_TYPES) freight[h] = FREIGHT_NORMAL * Math.exp(cycle + rng.normal() * 0.06);
  const ports = {};
  for (const p of PORT_IDS) {
    ports[p] = {};
    for (const g of GOOD_IDS) {
      ports[p][g] = { ou: rng.normal() * GOODS[g].vol * 3, imp: 0, stock: stockCap(p, g) * rng.range(0.4, 0.9) };
    }
  }
  return { market: { world, freight, cycle, fuelPremium: 1, shipIndex: Math.exp(cycle * 0.9), repairLoad: 1, shaken: {}, ahead: {} }, ports }; // ahead : tirages d'avance (sim/maxcall.js)
}

export const role = (p, g) => (PORTS[p].imp[g] || 0) - (PORTS[p].exp[g] || 0);
export const exportsGood = (p, g) => (PORTS[p].exp[g] || 0) > 0;

export function production(p, g) {
  const P = PORTS[p];
  return (P.exp[g] || 0) * (P.size / 5) * GOODS[g].depth / 25; // t/jour
}
export function stockCap(p, g) { return production(p, g) * 40; }

function depth(p, g) {
  const P = PORTS[p];
  const intensity = Math.max(P.exp[g] || 0, P.imp[g] || 0);
  const roleFactor = intensity > 0 ? 0.5 + intensity : 0.35;
  // Pays sous embargo : peu d'acheteurs et de vendeurs, un gros lot fait vite bouger le prix.
  return GOODS[g].depth * (0.2 + 0.16 * P.size) * roleFactor * (embargoOn(P.flag) ? 0.15 : 1);
}

// Prix « milieu » sans l'effet des transactions récentes.
// Pays sous embargo : ce qui lui manque se paie cher, ce qu'il exporte est bradé.
export function embargoFactor(p, g) {
  if (!embargoOn(PORTS[p].flag)) return 1;
  const r = role(p, g);
  return r > 0 ? 1.08 : r < 0 ? 0.95 : 1;
}
export const EMBARGO_PREMIUM = 1.25; // un contrat sous embargo paie un quart de plus
// Écart de prix d'une marchandise entre ports exportateurs et importateurs, resserré vers
// une valeur commune : les vracs (écarts larges) gardent à peu près leur marge d'avant, les
// marchandises chères (écarts minces) en gagnent. Sinon le négoce profite surtout au vrac.
// Les vracs liquides (volumes énormes) gardent leur marge d'avant : sinon les pétroliers
// raflent tout le négoce.
const LIQUID_GOODS = new Set(['brut', 'raffines', 'gpl', 'gnl', 'chimie']);
export const goodSpread = (g) => (LIQUID_GOODS.has(g) ? GOODS[g].spread * 0.74 : 0.12 + 0.5 * (GOODS[g].spread - 0.12));
export const isEmbargoedPort = (p) => embargoOn(PORTS[p].flag);
function basePrice(state, p, g) {
  const G = GOODS[g], e = state.ports[p][g];
  return G.price * state.market.world[g] * (1 + role(p, g) * goodSpread(g) * TUNING.spread / 2) * (1 + e.ou) * embargoFactor(p, g);
}
export function midPrice(state, p, g) { return basePrice(state, p, g) * (1 + state.ports[p][g].imp); }
export function buyPrice(state, p, g) { return midPrice(state, p, g) * (1 + BID_ASK); }
export function sellPrice(state, p, g) { return midPrice(state, p, g) * (1 - BID_ASK); }

// La marque qu'un achat ou une vente laisse sur le prix d'un port (choix du propriétaire 2026-12-24 : « prices should be
// influenced more by past trades, and longer ») : `mark` fois l'effet de cette transaction sur son propre prix, puis elle
// s'efface avec une constante de temps de `days` jours (moitié en six semaines, un tiers au bout de deux mois).
export const TRADE_MARK = { mark: 2, days: 60 };
// Prix moyen obtenu pour une transaction, en tenant compte de l'effet sur le marché.
export function quoteTrade(state, p, g, qty, side) {
  const e = state.ports[p][g];
  const delta = (side === 'buy' ? 1 : -1) * qty * 0.1 / depth(p, g);
  const avg = basePrice(state, p, g) * (1 + e.imp + delta / 2) * (side === 'buy' ? 1 + BID_ASK : 1 - BID_ASK);
  return { avg: Math.max(avg, 1), total: Math.max(avg, 1) * qty, delta };
}
// Cours attendu dans `days` jours (pour estimer une revente honnêtement) : la part passagère
// du prix d'un port (ou), l'effet des transactions récentes (imp) et l'écart du cours
// mondial s'estompent pendant le voyage. Sans cela, le « meilleur débouché » est souvent un
// port au prix momentanément haut, qui sera retombé à l'arrivée.
export function quoteTradeAt(state, p, g, qty, side, days = 0) {
  if (!(days > 0)) return quoteTrade(state, p, g, qty, side);
  const G = GOODS[g], e = state.ports[p][g];
  const world = Math.exp(Math.log(state.market.world[g]) * Math.exp(-days / 180));
  const ou = e.ou * Math.exp(-days / 20), imp = e.imp * Math.exp(-days / TRADE_MARK.days);
  const base = G.price * world * (1 + role(p, g) * goodSpread(g) * TUNING.spread / 2) * (1 + ou) * embargoFactor(p, g);
  const delta = (side === 'buy' ? 1 : -1) * qty * 0.1 / depth(p, g);
  const avg = base * (1 + imp + delta / 2) * (side === 'buy' ? 1 + BID_ASK : 1 - BID_ASK);
  return { avg: Math.max(avg, 1), total: Math.max(avg, 1) * qty, delta };
}
// La marque d'aujourd'hui sur un prix, en part de ce prix (0,03 : 3 % plus cher) ; déjà comptée partout où l'on lit ce prix.
export const tradeMark = (state, p, g) => state.ports[p][g].imp;
export function applyTrade(state, p, g, qty, side) {
  const q = quoteTrade(state, p, g, qty, side);
  const e = state.ports[p][g];
  e.imp = clamp(e.imp + q.delta * TRADE_MARK.mark, -0.5, 0.9);
  if (side === 'buy') e.stock = Math.max(0, e.stock - qty);
  return q;
}
export function availableStock(state, p, g) {
  return exportsGood(p, g) ? Math.floor(state.ports[p][g].stock / 100) * 100 : 0;
}

// Prix instable (une crise du monde, sim/events.js) : le cours mondial d'une marchandise bouge `k` fois plus fort jusqu'à `until`,
// sans pencher vers le haut ou vers le bas (en moyenne il vaut ce qu'il aurait valu). Le cours propre à chaque port ne change pas.
// market.shaken[g] = { until, why } : why, l'événement qui l'a rendu instable (son nom à l'écran, ui/panel-ship-kit.js).
export const SHAKEN = { k: 3 };
export const shakenOf = (state, g) => { const s = state.market.shaken?.[g]; return s && s.until > state.t ? s : null; };
export function shake(state, goods, until, why) {
  for (const g of goods) if (!(shakenOf(state, g)?.until > until)) state.market.shaken[g] = { until, why };
}
// Le pas quotidien du cours mondial aujourd'hui (GOODS.vol, ou k fois plus quand il est instable).
export const volOf = (state, g) => GOODS[g].vol * (shakenOf(state, g) ? SHAKEN.k : 1);

// Coûts de manutention payés par le négociant ($/t), à l'achat et à la vente.
export const HANDLING_COST = { vrac: 3, liquide: 1.5, divers: 12, conteneurs: 10, chimique: 4, gpl: 3, gnl: 2.5, vehicules: 35, frigo: 18, lourd: 60 };

export function dailyMarketUpdate(state, rng) {
  const m = state.market;
  // Les tirages faits d'avance pour l'appel à Max Mako (sim/maxcall.js) passent d'abord : ce qu'il a lu arrive vraiment.
  const draw = (k) => { const a = m.ahead?.[k]; if (!a?.length) return rng.normal(); const z = a.shift(); if (!a.length) delete m.ahead[k]; return z; };
  const oilShock = draw('oil');
  for (const g of GOOD_IDS) {
    const G = GOODS[g];
    const z = g === 'brut' || g === 'raffines' ? 0.8 * oilShock + 0.6 * draw(g) : draw(g);
    let x = Math.log(m.world[g]);
    const v = volOf(state, g);
    x += -x / 180 + v * z - (v * v - G.vol * G.vol) / 2; // le dernier terme : instable ne veut pas dire plus cher en moyenne
    m.world[g] = clamp(Math.exp(x), 0.45, 2.6);
  }
  // Cycle mondial : demi-vie d'environ neuf mois, écart type d'environ 11 %.
  m.cycle = clamp((m.cycle ?? 0) - (m.cycle ?? 0) / 400 + TUNING.cycleSd * rng.normal(), -TUNING.cycleMax, TUNING.cycleMax);
  for (const h of HOLD_TYPES) {
    let x = Math.log(m.freight[h] / FREIGHT_NORMAL);
    x += -(x - m.cycle) / FREIGHT_REVERT + 0.013 * rng.normal();
    m.freight[h] = clamp(FREIGHT_NORMAL * Math.exp(x), FREIGHT_MIN, FREIGHT_MAX);
  }
  // Le prix des navires suit les gains qu'ils promettent : cher en haut de cycle.
  const avgFreight = HOLD_TYPES.reduce((s, h) => s + m.freight[h], 0) / HOLD_TYPES.length;
  m.shipIndex = clamp(m.shipIndex + (Math.pow(avgFreight / FREIGHT_NORMAL, 0.9) - m.shipIndex) / 75 + 0.004 * rng.normal(), 0.5, 1.8);
  m.fuelPremium = clamp(m.fuelPremium + (1 - m.fuelPremium) / 40 + 0.004 * rng.normal(), 0.8, 1.4);
  m.repairLoad = clamp(m.repairLoad + (1 - m.repairLoad) / 60 + 0.004 * rng.normal(), 0.8, 1.4);
  const impDecay = Math.exp(-1 / TRADE_MARK.days);
  for (const p of PORT_IDS) {
    for (const g of GOOD_IDS) {
      const e = state.ports[p][g];
      e.ou = clamp(e.ou - e.ou / 20 + GOODS[g].vol * 0.6 * rng.normal(), -0.3, 0.3);
      e.imp *= impDecay;
      if (exportsGood(p, g)) e.stock = Math.min(stockCap(p, g), e.stock + production(p, g));
    }
  }
}

// ---------- Carburant et réparations ----------
export function worldFuelPrice(state) {
  return FUEL_BASE * state.market.world.raffines * state.market.fuelPremium;
}
// ship : un navire électrique paie l'électricité (indexée sur le fuel mais bien plus calme), au prix d'un groupe
// électrogène loué dans un port sans borne (data/tech.js ELECTRIC.generator).
export function fuelPrice(state, p, ship = null) {
  if (ship && isElectric(ship)) return elecPrice(state) * (canCharge(p) || PORTS[p].far ? 1 : ELECTRIC.generator);
  if (PORTS[p].far) return Math.min(...PORT_IDS.map((x) => fuelPrice(state, x))) * TRIDENT.guest.fuel;
  return worldFuelPrice(state) * PORTS[p].fuel * (1 + state.ports[p].raffines.ou * 0.4);
}
// Prix de l'énergie d'un navire électrique, par tonne-équivalent fuel (data/tech.js ELECTRIC).
export const elecPrice = (state) => FUEL_BASE * ELECTRIC.priceShare * (1 + (worldFuelPrice(state) / FUEL_BASE - 1) * ELECTRIC.calm);
// Cours mondial du fuel attendu dans `days` jours : l'écart des raffinés et la prime s'estompent (comme quoteTradeAt).
export function worldFuelAt(state, days) {
  const m = state.market;
  const raf = Math.exp(Math.log(m.world.raffines) * Math.exp(-days / 180));
  return FUEL_BASE * raf * (1 + (m.fuelPremium - 1) * Math.exp(-days / 40));
}
// Prix du fuel attendu au port p en y arrivant dans `days` jours (l'écart propre au port s'estompe aussi).
export const fuelPriceAt = (state, p, days) => (PORTS[p].far ? fuelPrice(state, p) : worldFuelAt(state, days) * PORTS[p].fuel * (1 + state.ports[p].raffines.ou * Math.exp(-days / 20) * 0.4));
// Conseil des mécaniciens experts (sim/advice.js, plein automatique de actions.launch) : écart entre le prix attendu
// ailleurs et celui d'ici (> 0 : moins cher ici). FUEL_STEPS : bon plein (ou cher) et très bon plein (ou très cher).
export const FUEL_STEPS = [0.04, 0.10];
export const fuelGap = (state, here, ref) => ref / fuelPrice(state, here) - 1;
export function repairIndex(state) {
  return (0.65 + 0.35 * state.market.world.acier) * state.market.repairLoad;
}
// Devis de réparation au port p (null sans chantier) : les avaries du carnet (sim/defects.js) que ce chantier sait
// traiter, les plus urgentes d'abord, jusqu'à `target` % (IA, ordres permanents, refonte), ou la liste `ids` choisie à
// l'écran. { ids, jobs, points, cost, hours, to, warranty }
export function repairCost(state, ship, p, target, ids = null) {
  if (!PORTS[p]?.repair) return null;
  const q = quoteJobs(state, ship, p, ids ?? idsToReach(ship, p, target));
  // Garantie du chantier (sim/tech.js) : réparations gratuites la première année d'un navire neuf.
  const warranty = underWarranty(state, ship);
  return { ...q, cost: warranty ? 0 : q.cost, warranty };
}

// ---------- Navires ----------
export const ageYears = (state, ship) => (state.t - ship.builtT) / (HOURS_PER_DAY * 365);

// Ce que vaut son acier, à la démolition.
export const scrapValue = (state, ship) => (ship.lent ? 0 : SHIP_TYPES[ship.type].price * 1e6 * 0.04 * state.market.shipIndex);
export function shipValue(state, ship) {
  if (ship.lent) return 0; // prêté (sim/trident/lent.js) : il ne vaut rien pour qui l'emploie
  const T = SHIP_TYPES[ship.type];
  const age = ageYears(state, ship);
  const dep = Math.max(0.06, Math.pow(Math.max(0, 1 - age / T.life), TUNING.dep));
  // En bon état ; un navire neuf garde la cote de son chantier (yardK : bon marché à Shanghai, cher à Rotterdam).
  const sound = T.price * 1e6 * dep * state.market.shipIndex * (ship.yardK ?? 1) * techValueK(ship); // génération et options (sim/tech.js)
  // L'acheteur déduit les réparations à prévoir : elles dépendent de la taille du
  // navire, pas de sa valeur, et peuvent dépasser ce que vaut une vieille coque.
  const repairs = Math.max(0, 90 - ship.condition) * pointCost(T, 1 + (100 - ship.condition) / 120);
  return Math.max(scrapValue(state, ship), sound - repairs * 0.8);
}
// Prix catalogue d'un navire neuf, avant chantier et aide du pavillon : le même indice que la cote, sinon
// un navire livré vaut plus qu'il n'a coûté dès que l'indice dépasse 1 (commander puis revendre sans risque).
export function newShipPrice(state, typeId) {
  return SHIP_TYPES[typeId].price * 1e6 * state.market.shipIndex;
}
// Aide du pavillon aux navires neufs (FLAGS.subsidy) : elle baisse le prix payé, mais le navire revendu avant
// `years` ans en rend une part (au prorata du temps restant). Sans cela, commander puis revendre à la livraison
// rapportait 17 % sans risque (playtest du 28 novembre 2026).
export const NEWBUILD_AID = { years: 5 };
export const aidOwed = (state, ship) => (ship.aid || 0) * Math.max(0, 1 - ageYears(state, ship) / NEWBUILD_AID.years);
// Ce que le courtier paie pour un navire : 95 % de sa cote, moins l'aide encore due (actions.sellShip et
// tous les boutons « Vendre » lisent ce chiffre).
const SALE_SHARE = 0.95;
export const salePrice = (state, ship) => Math.max(0, shipValue(state, ship) * SALE_SHARE - aidOwed(state, ship));
// Revente immédiate d'un navire qu'on s'apprête à acheter (annonce ou commande) : affichée sous son prix.
export const resaleAt = (state, type, { age = 0, condition = 100, yardK = 1, aid = 0, gen = 0, opts = [], freeOpt = null } = {}) =>
  salePrice(state, { type, builtT: state.t - age * 365 * HOURS_PER_DAY, condition, yardK, aid, gen, opts, freeOpt });

// Un vieux navire consomme plus (coque encrassée, moteur fatigué) et coûte plus
// cher à entretenir. `age` en années (0 pour un navire neuf ou une estimation).
export function burnPerDay(T, speed, age = 0) { return T.burn * Math.pow(speed / T.speed, 3) * (1 + age * 0.006); }
// Distance (nm) qu'un navire neuf de ce modèle couvre d'une traite à sa vitesse de service, soutes pleines :
// la règle d'autonomie de planVoyage, pour un modèle sans navire (contrats du départ).
export const serviceRangeNm = (typeId) => { const T = SHIP_TYPES[typeId]; return T.sail ? Infinity : ((T.tank - T.idleBurn) / (burnPerDay(T, T.speed) * 1.08)) * 24 * T.speed; };
export function crewDayCost(T, flag, crewLevel = 0) { return T.crew * CREW_DAY_COST * (FLAGS[flag]?.crew ?? 1) * CREW_LEVELS[crewLevel || 0].wage; }
export function opexDay(T, age = 0) { return T.opex * (1 + age * TUNING.opexAge); }
export function fixedDayCost(T, flag, status, age = 0, crewLevel = 0) {
  const crew = crewDayCost(T, flag, crewLevel);
  if (status === 'laidup') return opexDay(T, age) * 0.3 + crew * 0.2;
  return opexDay(T, age) + crew;
}
export function portFee(T, p) { return (5000 + T.gt) * PORTS[p].fees; }
// Droits de port d'un navire donné : les logisticiens au niveau 3 en font économiser une part (sim/crew.js portFeeShare) ;
// avec l'état, les avantages de sa compagnie comptent (sim/perks.js portFeeK : aucun droit dans une ville aidée pour
// « Main tendue », PERKS.portFees de moins partout pour le détenteur de « Toutes les escales »).
export const shipPortFee = (ship, p, state = null) => portFee(SHIP_TYPES[ship.type], p) * portFeeShare(ship) * (state ? portFeeK(state, state.companies[ship.owner], p) : 1);
export function canalFee(T, canal) { return T.gt * (CANAL_FEE[canal] || 0); }

// Cadence de manutention (t/jour) selon le port et le type de cale.
// Les gros chargements vont aux terminaux les mieux équipés (pompes, portiques,
// convoyeurs) : la cadence augmente avec la taille du lot.
const HANDLING = {
  vrac: 6000, liquide: 14000, divers: 2500, conteneurs: 7000,
  chimique: 9000, gpl: 10000, gnl: 16000, vehicules: 3000, frigo: 3000, lourd: 1500,
};
// Grues de bord (SHIP_TYPES.gear) : le navire se sert lui-même, un petit port le charge aussi vite
// qu'un port moyen (taille GEAR_SIZE). Au-delà, les portiques du port font mieux que ses grues.
export const GEAR_SIZE = 3;
export const geared = (typeId) => !!SHIP_TYPES[typeId]?.gear;
export function handlingRate(p, hold, qty = 0, typeId = null) {
  const size = geared(typeId) ? Math.max(PORTS[p].size, GEAR_SIZE) : PORTS[p].size;
  return HANDLING[hold] * Math.pow(size, 0.8) * Math.pow(Math.max(1, qty / 20000), 0.6);
}
export function handlingHours(p, hold, qty, typeId = null) {
  return Math.max(6, Math.ceil((qty / handlingRate(p, hold, qty, typeId)) * HOURS_PER_DAY));
}

// Tirant d'eau admis pour un type de navire : certains ports ont des terminaux
// plus profonds que leurs quais principaux (bouées pétrolières au large, quais minéraliers).
export function portDraft(p, typeId) {
  const P = PORTS[p];
  let d = P.draft;
  if (P.deep) for (const h of SHIP_TYPES[typeId].holds) if (P.deep[h] > d) d = P.deep[h];
  return d;
}
// who : un type de navire, ou un navire (son tirant d'eau à lui : option « faible tirant d'eau »).
export const fitsPort = (p, who) => (typeof who === 'object' ? shipDraft(who) <= portDraft(p, who.type) : SHIP_TYPES[who].draft <= portDraft(p, who));
// Port utilisable par ce type : assez profond et capable de manutentionner une de ses cales.
// Niveau du fret (1 = normal) pour le meilleur type de cale d'un navire.
export function freightLevel(state, typeId) {
  return Math.max(...SHIP_TYPES[typeId].holds.map((h) => state.market.freight[h] || FREIGHT_NORMAL)) / FREIGHT_NORMAL;
}
export const servesType = (p, typeId) => fitsPort(p, typeId) && SHIP_TYPES[typeId].holds.some((h) => PORTS[p].terminals.includes(h));

// Cale utilisée par un navire pour une marchandise (null si impossible).
export function holdFor(typeId, good) {
  const T = SHIP_TYPES[typeId];
  if (isSealed(good)) return GOODS[good].holds[0]; // la cargaison confidentielle du Conseil maritime : des colis, sur n'importe quel navire
  return GOODS[good].holds.find((h) => T.holds.includes(h)) || null;
}
export function portHandles(p, hold) { return PORTS[p].terminals.includes(hold); }

// Estimation complète d'un voyage (utilisée par l'interface, l'IA et les contrats).
// Usure de la coque et des machines en mer (points d'état par heure), plus rapide avec l'âge.
export const wearPerHour = (age) => 0.0025 * (1 + age / 15);
// Coût de l'entretien qui compensera cette usure (réparations au prix d'un chantier courant).
export function upkeepPerSeaDay(state, T, age) {
  return wearPerHour(age) * HOURS_PER_DAY * pointCost(T, 1.17) * repairIndex(state);
}

// gear = false : manutention par les grues du port, même pour un navire qui a les siennes (prix du fret).
export function voyageEstimate(state, { typeId, flag, from, to, qty = 0, hold = 'vrac', speed, nm, canals = [], age = 0, gear = true }) {
  const T = SHIP_TYPES[typeId];
  const v = speed || T.speed;
  const seaDays = nm / (24 * v);
  const hType = gear ? typeId : null;
  const portDays = (qty ? (handlingHours(from, hold, qty, hType) + handlingHours(to, hold, qty, hType)) / HOURS_PER_DAY : 0) + 0.5;
  const fuelT = burnPerDay(T, v, age) * seaDays + T.idleBurn * portDays;
  const fuelCost = fuelT * fuelPrice(state, from);
  const fixed = fixedDayCost(T, flag, 'active', age) * (seaDays + portDays);
  const fees = portFee(T, to) + canals.reduce((s, c) => s + canalFee(T, c), 0);
  const upkeep = upkeepPerSeaDay(state, T, age) * seaDays;
  return { nm, seaDays, portDays, days: seaDays + portDays, fuelT, fuelCost, fixed, fees, upkeep, total: fuelCost + fixed + fees + upkeep };
}

// ---------- Contrats de fret ----------
// Densité de contrats : le volume total de fret ne doit pas croître avec le nombre de ports.
export const CONTRACT_DENSITY = 0.75;
export function contractTarget(p) { return Math.max(1, Math.round((3 + PORTS[p].size * 1.7) * CONTRACT_DENSITY)); }

// Choisit un type de navire « de référence » capable de faire le transport.
// (Données des ports : mises en cache par liaison et marchandise, vidées par clearPortCaches.)
const refCache = new Map();
function referenceTypes(from, to, good) {
  const key = from + '>' + to + ':' + good;
  if (!refCache.has(key)) refCache.set(key, computeReferenceTypes(from, to, good));
  return refCache.get(key);
}
// Cale d'un navire de référence pour cette marchandise : pas le chargement d'appoint d'un transporteur de véhicules
// (ROLL_ON_GOODS), dont le fret se calcule sur les cargos.
const refHold = (id, good) => { const hd = holdFor(id, good); return hd && !(hd === 'vehicules' && ROLL_ON_GOODS.includes(good)) ? hd : null; };
function computeReferenceTypes(from, to, good) {
  const list = [];
  for (const [id, T] of Object.entries(SHIP_TYPES)) {
    if (T.vintage) continue;
    const hold = refHold(id, good);
    if (!hold || !portHandles(from, hold) || !portHandles(to, hold)) continue;
    if (!fitsPort(from, id) || !fitsPort(to, id)) continue;
    // Chaque marchandise a sa taille de lot typique : le brut part en superpétroliers,
    // les machines en petits lots. Les navires proches de cette taille sont favoris.
    const x = Math.log(T.dwt / GOODS[good].lot);
    list.push([id, Math.exp(-(x * x) / 3)]);
  }
  return list;
}

// Cabotage : petits lots vers les ports proches, le gagne-pain des petits navires.
export const REGIONAL_NM = 3200, REGIONAL_DWT = 15000;
export function regionalTarget(p) { return Math.round((1 + PORTS[p].size * 0.7) * CONTRACT_DENSITY); }
// Grands volumes : cargaisons géantes au départ des ports profonds (brut, minerai, conteneurs).
export const BIG_DWT = 50000;
export function bigTarget(p) {
  const P = PORTS[p];
  const deep = Math.max(P.draft, ...Object.values(P.deep || {}));
  return deep >= 14 ? Math.round(P.size * 0.6 * CONTRACT_DENSITY) : 0;
}

// Cargaisons géantes : plus de GIANT.cargo tonnes, qu'un Capesize, un VLCC, un ULCC ou un porte-conteneurs géant prend
// d'un coup. Le chargeur s'épargne deux navires : prime de grand volume (× GIANT.prime, montrée sur le contrat).
// En plus des lots des ports, le monde offre en permanence GIANT.open cargaisons taillées pour un géant (GIANT.ship
// tonnes ou plus), réparties entre les modèles : chacune dépasse ce que prend le navire plus petit sur cette route (un
// ULCC y trouve ses 300 000 t et plus). Sans elles, un géant trouvait rarement une cargaison à sa taille.
export const GIANT = { cargo: 150000, prime: 1.3, ship: 165000, open: 20 };
const isGiantCargo = (qty) => qty > GIANT.cargo;
const GIANT_TYPES = Object.keys(SHIP_TYPES).filter((id) => !SHIP_TYPES[id].vintage && SHIP_TYPES[id].dwt >= GIANT.ship);
// Ports où ce géant charge une de leurs exportations pour un port où il peut la livrer, pondérés par la taille du port et
// ces exportations (données des ports, en cache).
const giantPortsCache = new Map();
// Grands travaux (sim/works.js) : un port a changé (tirant d'eau, taille, terminal, commerce), les caches tirés des ports
// sont à refaire.
export function clearPortCaches() { refCache.clear(); giantPortsCache.clear(); }
const giantRoute = (id, p, g) => PORT_IDS.some((d) => d !== p && (PORTS[d].imp[g] || 0) > 0 && referenceTypes(p, d, g).some(([r]) => r === id));
function giantPorts(id) {
  if (!giantPortsCache.has(id)) {
    giantPortsCache.set(id, PORT_IDS.filter((p) => fitsPort(p, id)).map((p) => [p, PORTS[p].size * Object.entries(PORTS[p].exp)
      .filter(([g, w]) => w > 0 && !GOODS[g].future && giantRoute(id, p, g)).reduce((t, [, w]) => t + w, 0)])
      .filter(([, w]) => w > 0));
  }
  return giantPortsCache.get(id);
}

// Voyage de référence d'une cargaison : le moins cher des navires de référence (8 ans) qui prennent `qty` sur cette
// route, frais du port de départ compris. Le chargeur paie la manutention au rythme des grues du port : un navire qui a
// les siennes gagne le temps économisé dans les petits ports. Rend l'estimation (voyageEstimate) et `id`, le modèle, ou null.
export function refVoyage(state, ctx, from, to, good, qty) {
  let est = null;
  for (const [id] of referenceTypes(from, to, good)) {
    const R = SHIP_TYPES[id];
    if (R.dwt < qty) continue;
    const rr = ctx.distanceInfo(from, to, ctx.closedCanals(state, R.draft));
    if (!rr) continue;
    const e = voyageEstimate(state, { typeId: id, flag: null, from, to, qty, hold: holdFor(id, good), nm: rr.nm, canals: rr.canals, age: 8, gear: false });
    e.total += portFee(R, from);
    if (!est || e.total < est.total) est = { ...e, id };
  }
  return est;
}

// forType : impose un type de navire de référence (contrats garantis en début de partie).
// regional : contrat de cabotage (petit navire, destination proche).
// big : grand volume (navire de plus de BIG_DWT tonnes).
// giant : cargaison géante taillée pour ce géant (lot mondial GIANT.open, plus de GIANT.cargo tonnes).
// Crise mondiale du raffinage en cours (events.js) : jusqu'à state.oilCrisis.until.
export const oilCrisis = (state) => (state.oilCrisis?.until || 0) > state.t;

// Marchandises d'avenir déjà arrivées (une tous les neuf mois, sim/tech.js goodOpen), au départ de ce port.
const futureGoodsAt = (state, from) => FUTURE_GOODS.filter((g) => goodOpen(state, g) && FUTURE_ROUTES[g].exp[from]);
export const futureTarget = (state, p) => (futureGoodsAt(state, p).length ? FUTURE_CONTRACTS.perPort : 0);

// future : contrat d'avenir (marchandise réservée aux navires récents, data/goods.js FUTURE_ROUTES).
// reach : filtre des destinations (port → vrai si le navire visé peut y aller), pour un contrat taillé
// pour un navire précis (démarchage, famille d'abord, contrats du départ).
// giant : id d'un géant (GIANT_TYPES) : cargaison taillée pour lui, au-delà de ce que prend le navire plus petit.
export function makeContract(state, ctx, rng, from, forType = null, { regional = false, big = false, giant = null, future = false, reach = null, again = false } = {}) {
  const P = PORTS[from];
  // Port saisonnier : des offres seulement s'il est libre de glace pour quelques jours encore.
  if (isSeasonal(from) && iceRisk(state, from, state.t + 4 * HOURS_PER_DAY) > 0) return null;
  const sizeOk = (id) => (!regional || SHIP_TYPES[id].dwt <= REGIONAL_DWT) && (!big || (SHIP_TYPES[id].dwt >= BIG_DWT && fitsPort(from, id)))
    && (!giant || (id === giant && fitsPort(from, id)));
  const exports = future ? futureGoodsAt(state, from).map((g) => [g, FUTURE_ROUTES[g].exp[from]]) : Object.entries(P.exp);
  const goods = exports.filter(([g, w]) => w > 0
    && (!forType || (refHold(forType, g) && portHandles(from, refHold(forType, g))))
    && (!(regional || big || giant) || Object.keys(SHIP_TYPES).some((id) => sizeOk(id) && !SHIP_TYPES[id].vintage && holdFor(id, g) && portHandles(from, holdFor(id, g)))));
  if (!goods.length) return null;
  const good = rng.weighted(goods);
  const imports = (p) => (future ? FUTURE_ROUTES[good].imp[p] : PORTS[p].imp[good]) || 0;
  const orders = state.trident?.now?.closed === false ? state.trident.now.orders : null; // « Deux villes, un port » : elles commandent plus cet été (sim/trident/cities.js)
  const dests = PORT_IDS.filter((p) => p !== from && imports(p) > 0
    && (!isSeasonal(p) || iceOpen(state, p, state.t, ICE_SHIP))
    && (!regional || (ctx.distanceInfo(from, p)?.nm ?? Infinity) <= REGIONAL_NM)
    && (!giant || referenceTypes(from, p, good).some(([id]) => sizeOk(id))) // un géant doit pouvoir y entrer
    && (!reach || reach(p)))
    .map((p) => [p, imports(p) * (orders?.[p] || 1)]);
  if (!dests.length) return null;
  const to = rng.weighted(dests);
  let refs = referenceTypes(from, to, good).filter(([id]) => (!forType || id === forType) && sizeOk(id));
  if (big || giant) refs = refs.map(([id]) => [id, SHIP_TYPES[id].dwt]); // grands volumes : les plus grands navires sont favoris
  if (!refs.length) return null;
  const typeId = rng.weighted(refs);
  const T = SHIP_TYPES[typeId];
  const hold = holdFor(typeId, good);
  const closed = ctx.closedCanals(state, T.draft);
  const route = ctx.distanceInfo(from, to, closed);
  if (!route) return null;
  // Cargaison géante : au-delà de GIANT.cargo et de ce que prend le plus grand navire plus petit sur cette route.
  const floor = giant ? Math.max(GIANT.cargo, ...referenceTypes(from, to, good).map(([id]) => SHIP_TYPES[id].dwt).filter((d) => d < T.dwt)) * 1.01 : 0;
  const qty = Math.round((T.dwt * rng.range(giant ? Math.min(0.96, floor / T.dwt) : 0.5, 0.97)) / 100) * 100;
  // Le marché paie ce que coûterait le transporteur le plus efficace capable de
  // faire ce voyage (navire « moyen » de 8 ans) : aucun modèle ne gagne plus que
  // le marché en prenant des cargaisons prévues pour des navires plus coûteux.
  const est = refVoyage(state, ctx, from, to, good, qty);
  if (!est) return null;
  // Le fret couvre le coût du voyage d'un navire de référence, plus le retour à
  // vide et l'attente entre deux contrats (BALLAST), multiplié par l'état du marché.
  // Économies d'échelle : les gros chargements rapportent un peu plus par rapport à leur coût.
  const scale = Math.pow(T.dwt / 12500, 0.05);
  const margin = (state.market.freight[hold] / FREIGHT_NORMAL) * rng.range(0.9, 1.12) * scale;
  const urgent = rng.chance(0.2);
  // Le chargeur (pas ceux en redressement judiciaire) : les clients peu fiables, ou dont la
  // réputation a pris un coup, paient mieux pour attirer les armateurs.
  // (Ceux qui soignent leur image ne touchent pas aux pays sous embargo.)
  const sanctioned = isEmbargoedPort(from) || isEmbargoedPort(to);
  const clients = Object.entries(CLIENTS).filter(([id, c]) => c.goods.includes(good) && !clientDown(state, id) && !(c.image && sanctioned));
  const client = clients.length ? rng.pick(clients)[0] : null;
  const riskPremium = client ? 1 + (70 - clientRel(state, client)) / 300 : 1;
  // Son partenaire le plus fidèle a la priorité quelques jours, avec un fret un peu meilleur.
  const reservedFor = reserveFor(state, rng, client, from);
  // Commerce avec un pays sous embargo : peu d'armateurs acceptent, le fret se paie cher.
  const embargo = isEmbargoedPort(from) || isEmbargoedPort(to);
  // Crise mondiale du raffinage (events.js) : plus de contrat de pétrole, sauf avec les pays sous embargo.
  if (OIL_GOODS.includes(good) && oilCrisis(state) && !embargo) return null;
  // La prime de retour à vide s'ajoute au taux de base (elle ne le multiplie pas).
  const ballast = TUNING.ballast + ((BALLAST_HOLD[hold] || 1) - 1) * 1.5;
  // Affaire en or (rare) : un chargeur pressé paie bien plus, mais l'offre ne dure pas. Ensuite, refreshContracts lui
  // garde son avance sur les autres contrats du port (keepGoldenAhead, GOLDEN_LEAD).
  const golden = reservedFor == null && rng.chance(GOLDEN_CHANCE);
  const express = golden && rng.chance(GOLDEN_EXPRESS.share);
  // Charte des cargaisons propres du conseil maritime (sim/order.js charterK) : marchandises utiles +10 %, pétrole −10 %.
  // Prime de grand volume : la cargaison qu'un seul géant prend d'un coup (GIANT).
  const giantPay = isGiantCargo(qty);
  const pay = Math.round((est.total * charterK(state, good) * ballast * margin * riskPremium * (giantPay ? GIANT.prime : 1) * (future ? FUTURE_CONTRACTS.pay : 1) * (urgent ? 1.18 : 1) * (embargo ? EMBARGO_PREMIUM : 1) * (reservedFor != null ? 1 + RESERVE_BONUS : 1) * (golden ? rng.range(1.6, 2.2) : 1) * (express ? GOLDEN_EXPRESS.pay : 1)) / 1000) * 1000;
  const deadlineDays = express ? est.days * GOLDEN_EXPRESS.deadline[0] + GOLDEN_EXPRESS.deadline[1] : est.days * (urgent ? 1.12 : 1.35) + 3;
  // Vers un port saisonnier : livrable avant les glaces, ou réservé (mieux payé) aux navires de
  // classe glace en fin de saison ; sinon, pas de contrat.
  let ice = false;
  if (isSeasonal(to)) {
    const due = state.t + deadlineDays * HOURS_PER_DAY;
    if (iceRisk(state, to, due) > 0) {
      if (iceRisk(state, to, due, ICE_SHIP) > 0) return null;
      ice = true;
    }
  }
  // Lignes régulières (conteneurs) et denrées réfrigérées : le chargeur exige un navire
  // presque aussi rapide que celui de référence. Un cargo lent ne peut pas les prendre.
  // Affaire en or express : un navire plus rapide que celui de référence.
  const minSpeed = express ? Math.round(T.speed * GOLDEN_EXPRESS.speed * 10) / 10 : hold === 'conteneurs' || hold === 'frigo' ? Math.round(T.speed * 9) / 10 : 0;
  const minRep = clamp(Math.round((margin - 0.96) * 117 + (pay > 1.5e6 ? 15 : 0) + (urgent ? 5 : 0)), 0, 75);
  // Ordre des mers (sim/order.js) : moins de contrats premium en mers sans loi (l'offre ne paraît pas), plus en mers bien
  // tenues (une offre ordinaire est tirée une seconde fois, ce qui donne parfois une premium). Au repos, rien ne change.
  const ok = again || forType ? 1 : orderK(state, 'premium'); // seulement les offres du port, pas celles faites pour un navire
  if (ok < 1 && minRep >= PREMIUM_REP && !rng.chance(ok)) return null;
  if (ok > 1 && minRep < PREMIUM_REP && rng.chance(Math.min(1, (ok - 1) / (1 - PREMIUM_SHARE)))) return makeContract(state, ctx, rng, from, forType, { regional, big, giant, future, reach, again: true });
  return {
    id: state.nextId++, from, to, good, qty, hold, pay: ice ? Math.round((pay * ICE.iceContract) / 1000) * 1000 : pay, urgent, minRep, client, regional, big, giant, giantPay, minSpeed, embargo, ice,
    future, minGen: future ? goodGen(good) : 0, // contrat d'avenir : navire de l'année d'arrivée de la marchandise ou plus récent
    clientRep: client ? clientDemand(state, client) : 0,
    reservedFor, reservedUntil: reservedFor != null ? Math.round(state.t + RESERVE_DAYS * HOURS_PER_DAY) : 0,
    fuelAtStart: Math.round(worldFuelPrice(state)), priceAtStart: state.market.world[good],
    nm: Math.round(route.nm),
    deadline: Math.round(state.t + deadlineDays * HOURS_PER_DAY),
    expires: Math.round(state.t + (golden ? rng.range(2, 4) : rng.range(4, 12)) * HOURS_PER_DAY),
    golden, express,
    takenBy: null,
  };
}

// Une cargaison promise à la marine (navy, sim/navy.js) ne se voit et ne se prend que par la compagnie qui l'a promise.
export const cargoOpen = (c, cid) => (c.navy == null && !c.council) || c.reservedFor === cid;

export const GOLDEN_CHANCE = 0.03; // part des contrats qui sont une affaire en or
// Affaire en or express (un tiers environ) : le chargeur exige un navire plus rapide que celui de référence
// et un délai sans marge (le voyage du navire de référence, plus 3 jours : qui la prend tard doit forcer
// l'allure), et paie encore un peu plus. Vitesse exigée et délai montrés sur le contrat (⏰). Une affaire en or ne
// s'annonce pas : on la découvre au port, sur la fiche du navire (son de pièces, offre qui clignote).
export const GOLDEN_EXPRESS = { share: 0.33, speed: 1.04, deadline: [1.0, 3], pay: 1.15 };
// Une affaire en or est la meilleure offre (choix du propriétaire 2026-12-12 : « the golden deals need to be golden »).
// priced : à son apparition, pour le navire de référence (le moins cher qui la prend), son bénéfice par jour dépasse
// d'au moins 50 % celui du meilleur autre contrat ouvert dans ce port qu'il peut porter ; revu chaque jour tant
// qu'elle est ouverte (le chargeur relève son offre, le fret ne baisse jamais).
// shown : un navire ne la voit « en or » (étiquette, son de pièces, clignotement) que si elle bat d'au moins 25 %, par
// jour, chaque contrat ordinaire qu'il peut prendre dans ce port (goldenShown) ; ailleurs, c'est un contrat ordinaire.
export const GOLDEN_LEAD = { priced: 0.5, shown: 0.25 };

// Bénéfice par jour du navire de référence `id` (8 ans) sur le contrat `o`, ou null s'il ne peut pas le porter (cale,
// tonnage, tirant d'eau et terminaux des deux ports, route).
function refPerDay(state, ctx, id, o) {
  const R = SHIP_TYPES[id];
  const hold = holdFor(id, o.good);
  if (!hold || o.qty > R.dwt || !portHandles(o.from, hold) || !portHandles(o.to, hold) || !fitsPort(o.from, id) || !fitsPort(o.to, id)) return null;
  const rr = ctx.distanceInfo(o.from, o.to, ctx.closedCanals(state, R.draft));
  if (!rr) return null;
  const e = voyageEstimate(state, { typeId: id, flag: null, from: o.from, to: o.to, qty: o.qty, hold, nm: rr.nm, canals: rr.canals, age: 8, gear: false });
  return (o.pay - e.total - portFee(R, o.from)) / Math.max(1, e.days);
}
// Garde l'avance d'une affaire en or ouverte (GOLDEN_LEAD.priced) sur les autres contrats ouverts de son port que son
// navire de référence peut porter : ni une autre affaire en or (elles se relanceraient sans fin), ni une offre réservée à
// une compagnie (démarchage, famille d'abord, partenaire fidèle : on ne gonfle pas l'affaire en or avec sa propre piste),
// ni une aide d'urgence, ni une mission spéciale. Le fret ne fait que monter.
// Délai de livraison compté depuis la signature (heures) : aide d'urgence (sim/dark.js) et missions spéciales (sim/seajobs.js) ;
// 0 : date fixe, comme tout autre contrat.
export const legOf = (c) => c.charity?.leg || c.special?.leg || c.leg || 0; // c.leg : la cargaison confidentielle (sim/trident/mandate.js)
export function keepGoldenAhead(state, ctx, c) {
  if (!c.golden || c.takenBy !== null) return;
  const ref = refVoyage(state, ctx, c.from, c.to, c.good, c.qty);
  if (!ref) return;
  let best = 0;
  for (const o of state.contracts) {
    if (o.from !== c.from || o.golden || o.takenBy !== null || o.charity || o.special || (o.reservedFor != null && o.reservedUntil > state.t)) continue;
    const v = refPerDay(state, ctx, ref.id, o);
    if (v != null && v > best) best = v;
  }
  const need = Math.ceil((ref.total + (1 + GOLDEN_LEAD.priced) * best * Math.max(1, ref.days)) / 1000) * 1000;
  if (need > c.pay) c.pay = need;
}
// Les affaires en or qu'un navire voit « en or » : rows = [{ c, perDay }], les contrats d'un même port que ce navire
// peut prendre, avec son bénéfice par jour. Rend l'ensemble des id de celles qui battent d'au moins GOLDEN_LEAD.shown
// chaque contrat ordinaire de la liste (deux affaires en or peuvent l'être toutes les deux).
export function goldenShown(rows) {
  const plain = Math.max(0, ...rows.filter((r) => !r.c.golden && !r.c.special && !r.c.council).map((r) => r.perDay));
  return new Set(rows.filter((r) => r.c.golden && r.perDay > 0 && r.perDay >= (1 + GOLDEN_LEAD.shown) * plain).map((r) => r.c.id));
}
export function refreshContracts(state, ctx, rng, fill = false) {
  state.contracts = state.contracts.filter((c) => c.takenBy !== null || c.expires > state.t);
  // Contrats ouverts par port et par catégorie, comptés en une seule passe.
  const count = {};
  for (const c of state.contracts) {
    if (c.takenBy !== null) continue;
    if (c.reservedFor != null && c.reservedUntil > state.t) continue; // offre réservée : en plus du lot du port
    if (c.special) continue; // mission spéciale (sim/seajobs.js) : de même
    const k = c.giant ? 'giant' : c.from + (c.future ? ':future' : c.regional ? ':regional' : c.big ? ':big' : ':normal');
    count[k] = (count[k] || 0) + 1;
  }
  for (const p of PORT_IDS) {
    for (const kind of ['normal', 'regional', 'big', 'future']) {
      const open = count[p + ':' + kind] || 0;
      const target = kind === 'regional' ? regionalTarget(p) : kind === 'big' ? bigTarget(p) : kind === 'future' ? futureTarget(state, p) : contractTarget(p);
      for (let k = 0; k < target - open; k++) {
        if (!fill && k > 0 && !rng.chance(0.6)) break;
        const c = makeContract(state, ctx, rng, p, null, { regional: kind === 'regional', big: kind === 'big', future: kind === 'future' });
        if (c) state.contracts.push(c);
      }
    }
  }
  // Cargaisons géantes (GIANT) : un modèle de géant au hasard, puis un port où il charge.
  for (let k = 0; k < GIANT.open - (count.giant || 0); k++) {
    if (!fill && k > 0 && !rng.chance(0.6)) break;
    const id = rng.pick(GIANT_TYPES), ports = giantPorts(id);
    if (!ports.length) continue;
    const c = makeContract(state, ctx, rng, rng.weighted(ports), null, { giant: id });
    if (c) state.contracts.push(c);
  }
  // Affaires en or : chacune garde son avance sur les nouveaux contrats de son port (GOLDEN_LEAD).
  for (const c of state.contracts) if (c.golden && c.takenBy === null) keepGoldenAhead(state, ctx, c);
}

// Retard : pénalité par jour (part de la paie), plafonnée ; spoil : la part d'une denrée périssable gâtée par jour.
export const LATE = { day: 0.03, max: 0.6, spoil: 0.04 };
export function latePenalty(contract, t) {
  const daysLate = Math.max(0, (t - contract.deadline) / HOURS_PER_DAY);
  return Math.min(LATE.max, daysLate * LATE.day);
}
// Les points de confiance que coûte ce retard (sim/game.js deliverContract), dits sur la carte du contrat avant de signer.
export const lateTrust = (penalty) => 2 + penalty * 10;
// Ce que paie un contrat livré à cette heure, avec cette part de la cargaison déjà abîmée : { pay, penalty, damage }. Une denrée
// périssable se gâte un peu plus chaque jour de retard.
export function paidAt(contract, t, damage = 0) {
  const penalty = latePenalty(contract, t);
  if (GOODS[contract.good].perishable && t > contract.deadline) damage = Math.min(0.9, damage + ((t - contract.deadline) / HOURS_PER_DAY) * LATE.spoil);
  return { pay: contract.pay * (1 - penalty) * (1 - Math.min(0.85, damage * 1.15)), penalty, damage };
}
