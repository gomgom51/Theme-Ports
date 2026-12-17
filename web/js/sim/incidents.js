// Incidents en mer : avaries, incendies, abordages, échouements, voies d'eau,
// cargaisons abîmées par le gros temps… Un navire vieux ou mal entretenu en subit
// bien plus, mais même un bon navire n'est jamais à l'abri d'un naufrage.
import { SHIP_TYPES, CREW_LEVELS, SURVEY } from '../data/ships.js';
import { GOODS } from '../data/goods.js';
import { PORTS } from '../data/ports.js';
import { HOURS_PER_DAY } from './util.js';
import * as eco from './economy.js';
import { equipMod, hasEquip } from './equipment.js';
import { SEAWORTHY, coverage } from './insurance.js';
import { money } from './format.js';
import { orderK, councilOn, COUNCIL } from './order.js';
// × les inspections des navires usés : l'ordre des mers, et la mesure « inspections » du conseil maritime (× 2 partout).
// departT absent : pour un écran, la mesure compte dès son annonce.
export const inspectK = (state, ord = null, departT = null) => orderK(state, 'inspect', ord) * (councilOn(state, 'inspections', departT) ? COUNCIL.inspect : 1);
export { SEAWORTHY };

const D = HOURS_PER_DAY;

// Fréquence de base : un incident tous les deux ans et demi de mer pour un navire neuf.
export const INCIDENT_BASE = 0.0016; // par jour de mer
// Réglages globaux (équilibrage, tests).
export const RISK = { incidents: 1, inspections: 1, sinking: 1 };

// Multiplicateur d'usure : l'âge et surtout l'état de la coque et des machines.
export function wearRisk(condition, age) {
  return (1 + age / 30) * (1 + Math.pow((100 - condition) / 40, 2));
}
export function weatherRisk(force) {
  return force >= 8 ? 1 + (force - 7) * 0.9 : 1;
}
// Probabilité qu'un incident grave finisse en perte totale.
export function sinkChance(condition, force, crewLevel = 0) {
  return 0.024 * RISK.sinking * CREW_LEVELS[crewLevel || 0].safety * (1 + Math.pow((100 - condition) / 40, 2)) * (force >= 10 ? 2 : 1);
}

// Tire un incident pour cette heure de mer (ou null).
// nearCoast : moins de NEAR_COAST_NM milles du départ ou de l'arrivée (abordages, échouements ; marée noire « près des côtes »).
export const NEAR_COAST_NM = 150;
// Port dont un navire en mer est proche (départ ou arrivée, à moins de NEAR_COAST_NM), ou null au large.
export function coastPort(voyage, routeNm) {
  if (!voyage) return null;
  return voyage.progress < NEAR_COAST_NM ? voyage.from : routeNm - voyage.progress < NEAR_COAST_NM ? voyage.to : null;
}
// Poids des différents incidents ; l'équipement (atelier de bord : incendies) en réduit certains.
function incidentKinds(ship, age, force, nearCoast, mods = true) {
  const m = (k) => (mods ? equipMod(ship, k) : 1);
  const laden = !!ship.cargo;
  return [
    ['machine', 4 + age / 8],
    ['incendie', 1 * m('fire')],
    ['abordage', (nearCoast ? 2.5 : 0.4) * m('collision')],
    ['echouement', (nearCoast ? 2 : 0) * m('grounding')],
    ['voie_eau', 0.4 + 2.5 * Math.pow((100 - ship.condition) / 100, 2)],
    ['gros_temps', laden && force >= 8 ? 5 : 0],
    ['froid', laden && ship.cargo.hold === 'frigo' ? 2 : 0],
  ].filter(([, w]) => w > 0);
}
const sumW = (list) => list.reduce((s, [, w]) => s + w, 0);
// Part des incidents évités par l'équipement.
export function equipIncidentFactor(ship, age, force = 0, nearCoast = false) {
  return sumW(incidentKinds(ship, age, force, nearCoast)) / sumW(incidentKinds(ship, age, force, nearCoast, false));
}

export function rollIncident(rng, ship, { age, force, nearCoast }) {
  const kinds = incidentKinds(ship, age, force, nearCoast);
  const p = (INCIDENT_BASE / D) * RISK.incidents * CREW_LEVELS[ship.crew || 0].safety * wearRisk(ship.condition, age) * weatherRisk(force)
    * (sumW(kinds) / sumW(incidentKinds(ship, age, force, nearCoast, false)));
  if (!rng.chance(p)) return null;
  const T = SHIP_TYPES[ship.type];
  const laden = !!ship.cargo;
  const kind = rng.weighted(kinds);
  const size = Math.sqrt(T.gt / 5000);
  const r = (a, b) => rng.range(a, b);
  const inc = { kind, cost: 0, cond: 0, delayH: 0, damage: 0, rep: 0, severe: false };
  switch (kind) {
    case 'machine':
      Object.assign(inc, { cost: r(20000, 60000) * size, cond: r(1, 4), delayH: rng.int(12, 72) });
      break;
    case 'incendie':
      Object.assign(inc, { cost: r(80000, 300000) * size, cond: r(8, 25), delayH: rng.int(24, 72), damage: laden ? r(0.1, 0.4) : 0, severe: true });
      break;
    case 'abordage':
      Object.assign(inc, { cost: r(100000, 500000) * size, cond: r(6, 20), delayH: rng.int(18, 48), damage: laden ? r(0, 0.2) : 0, rep: -2, severe: true });
      break;
    case 'echouement':
      Object.assign(inc, { cost: 50000 + r(0.015, 0.04) * T.price * 1e6, cond: r(10, 30), delayH: rng.int(48, 144), damage: laden ? r(0, 0.25) : 0, rep: -2, severe: true });
      break;
    case 'voie_eau':
      Object.assign(inc, { cost: r(40000, 150000) * size, cond: r(10, 20), delayH: rng.int(24, 48), damage: laden ? r(0.1, 0.3) : 0, severe: true });
      break;
    case 'gros_temps':
      Object.assign(inc, { cost: r(10000, 40000) * size, cond: r(2, 6), damage: r(0.05, 0.3), severe: force >= 10 });
      break;
    case 'froid':
      Object.assign(inc, { cost: r(15000, 50000) * size, cond: r(0, 2), damage: r(0.1, 0.4) });
      break;
  }
  // Atelier de bord (data/equipment.js `fix`) : une panne ou une voie d'eau fait moitié moins de dégâts et d'arrêt.
  const fix = equipMod(ship, 'fix');
  if (fix < 1 && (kind === 'machine' || kind === 'voie_eau')) {
    inc.cost *= fix; inc.cond *= fix; inc.damage *= fix;
    inc.delayH = Math.round(inc.delayH * fix);
  }
  inc.cost = Math.round(inc.cost);
  return inc;
}

// Traversée d'un ouragan (sim/hurricanes.js) : chances, sur `hours` heures de vent de force `force`, d'un incident grave
// (incendie, abordage, échouement, voie d'eau, gros temps qui fait ripper la cargaison) et d'y perdre le navire, avec
// l'état de coque `condition`. Les mêmes règles que rollIncident et sinkChance, comptées pour la fenêtre du choix.
export function stormOdds(ship, age, force, hours, condition = ship.condition) {
  const s = { ...ship, condition };
  const kinds = incidentKinds(s, age, force, false);
  const severe = kinds.filter(([k]) => ['incendie', 'abordage', 'echouement', 'voie_eau'].includes(k) || (k === 'gros_temps' && force >= 10));
  const p = (INCIDENT_BASE / D) * RISK.incidents * CREW_LEVELS[ship.crew || 0].safety * wearRisk(condition, age) * weatherRisk(force)
    * (sumW(kinds) / sumW(incidentKinds(s, age, force, false, false))) * (sumW(severe) / sumW(kinds));
  const serious = 1 - (1 - p) ** hours;
  const storm = condition < STORM_SINK_BELOW && force >= 10 ? 1 - (1 - 0.004 * (force - 9)) ** hours : 0;
  return { serious, sink: Math.min(1, serious * sinkChance(condition, force, ship.crew) + storm) };
}

// Texte de l'incident pour le journal et les notifications.
export function incidentText(inc, ship) {
  const G = ship.cargo ? GOODS[ship.cargo.good] : null;
  const dmg = inc.damage > 0.005 && G ? ` ${Math.round(inc.damage * 100)} % de la cargaison (${G.name.toLowerCase()}) est perdue ou avariée.` : '';
  const days = inc.delayH ? ` Immobilisé ${Math.round((inc.delayH / 24) * 10) / 10} j.` : '';
  const cost = ` Coût : ${money(inc.cost)}.`;
  const containers = ship.cargo?.hold === 'conteneurs';
  const T = {
    machine: `Avarie de machine à bord du ${ship.name}.`,
    incendie: `Incendie à bord du ${ship.name} ! L'équipage a maîtrisé le feu.`,
    abordage: `Abordage : le ${ship.name} est entré en collision avec un autre navire.`,
    echouement: `Le ${ship.name} s'est échoué ! Il a fallu des remorqueurs pour le dégager.`,
    voie_eau: `Voie d'eau sur le ${ship.name} : une tôle fissurée a cédé, les pompes tournent à plein.`,
    gros_temps: containers ? `Gros temps : le ${ship.name} a perdu des conteneurs par-dessus bord.` : `Gros temps : la cargaison du ${ship.name} a ripé et pris l'eau.`,
    froid: `Panne des groupes frigorifiques à bord du ${ship.name}.`,
  }[inc.kind];
  return T + dmg + days + cost;
}

// Assurance corps et machines : selon la formule choisie, et seulement si le navire
// était en état de naviguer au départ (clause de navigabilité).
export function hullInsurance(state, ship, startCond, company) {
  const cov = coverage(company, startCond);
  return cov.hull ? eco.shipValue(state, { ...ship, condition: Math.max(ship.condition, 50) }) * cov.hull : 0;
}

// ---------- Contrôle par l'État du port ----------
// Les pays exigeants inspectent les navires fatigués ; un navire en mauvais état
// est retenu à quai jusqu'à ce qu'il soit remis en état, aux frais de l'armateur.
export const STRICT_FLAGS = new Set(['NL', 'DE', 'FR', 'GR', 'US', 'CA', 'JP', 'AU', 'KR', 'SG']);
export const DETENTION_REPAIR = 65;

// Navire usé aux yeux d'un port exigeant : état sous `below` %, sous `belowOld` % passé `oldAge` ans (écrit tel quel à l'écran).
export const WORN = { below: 55, belowOld: 62, oldAge: 20 };
export const inspectionThreshold = (age) => (age > WORN.oldAge ? WORN.belowOld : WORN.below);
// Autres seuils de la coque (marqués sur la barre d'état, ui/gauge.js) : sous SLOW_BELOW le navire ralentit,
// sous STORM_SINK_BELOW une tempête de force 10 ou plus peut le couler (game.js) ; SEAWORTHY : l'assurance.
export const SLOW_BELOW = 50, STORM_SINK_BELOW = 22;
// Ports attentifs à l'image : la vertu de l'armateur y module la probabilité d'inspection d'un navire
// usé (× low à vertu 0, × 1 à 50, × high à 100). La détention, elle, ne dépend que de l'état du navire.
export const IMAGE_PORT_FLAGS = new Set(['NL', 'DE', 'FR', 'CA', 'AU', 'SG', 'JP']);
export const INSPECT_VIRTUE = { low: 1.3, high: 0.6 };
export const isImagePort = (port) => IMAGE_PORT_FLAGS.has(PORTS[port].flag);
export function inspectVirtueK(port, virtue = 50) {
  if (!isImagePort(port)) return 1;
  return virtue >= 50 ? 1 + (INSPECT_VIRTUE.high - 1) * (virtue - 50) / 50 : 1 + (INSPECT_VIRTUE.low - 1) * (50 - virtue) / 50;
}
export const isStrict = (port) => STRICT_FLAGS.has(PORTS[port].flag);
// Simple coque (SHIP_TYPES.singleHull) : à chaque escale dans un port exigeant, un vieux pétrolier
// risque un contrôle : amende et confiance perdue (comme une détention). Une coque renforcée
// (double_coque) lève le risque. Annoncé au courtier, sur les contrats et dans les risques du départ.
// cleanPorts : les trois ports exigeants les plus propres, sur des côtes fragiles (PORTS.fragile : Valdez
// au détroit du Prince-William, Le Havre en Manche, Yokohama en baie de Tokyo) : amende × cleanK.
export const HULL_CHECK = { odds: 0.49, fineMin: 250000, finePerGt: 12, trust: -3, cleanPorts: ['valdez', 'le_havre', 'yokohama'], cleanK: 2 };
export const singleHull = (ship) => !!SHIP_TYPES[ship.type]?.singleHull && !hasEquip(ship, 'double_coque');
export function hullRisk(ship, port) {
  if (!singleHull(ship) || !isStrict(port)) return null;
  const clean = HULL_CHECK.cleanPorts.includes(port);
  const fine = Math.round(Math.max(HULL_CHECK.fineMin, HULL_CHECK.finePerGt * SHIP_TYPES[ship.type].gt) * (clean ? HULL_CHECK.cleanK : 1) / 1000) * 1000;
  return { odds: Math.min(0.95, HULL_CHECK.odds * RISK.inspections), fine, trust: HULL_CHECK.trust, flag: PORTS[port].flag, clean };
}
// Tirage à l'arrivée : le contrôle (ou null).
export function hullCheck(rng, ship, port) {
  const r = hullRisk(ship, port);
  return r && rng.chance(r.odds) ? r : null;
}
// Certificat de complaisance (sim/survey.js, acheté dans un pays sous embargo) : chaque port exigeant peut le
// découvrir (SURVEY.fake.odds). Détention le temps d'une vraie visite payée au prix fort, amende, confiance perdue.
export const certFine = (ship) => Math.round(Math.max(SURVEY.fake.fineMin, SURVEY.fake.finePerGt * SHIP_TYPES[ship.type].gt) / 1000) * 1000;
export const certOdds = () => Math.min(0.95, SURVEY.fake.odds * RISK.inspections);
export function certRisk(ship, port) {
  if (!ship.fakeCert || !isStrict(port)) return null;
  return { odds: certOdds(), fine: certFine(ship), trust: SURVEY.fake.trust, flag: PORTS[port].flag };
}
export function certCheck(rng, ship, port) {
  const r = certRisk(ship, port);
  return r && rng.chance(r.odds) ? r : null;
}
// Un contrôle de port exigeant à craindre (simple coque, faux certificat) : l'IA et les ordres évitent ces ports.
export const strictRisk = (ship, port) => hullRisk(ship, port) || certRisk(ship, port);
// Probabilités d'inspection et de détention à l'arrivée (affichées au joueur avant le départ).
// ok : × les inspections selon l'ordre des mers (sim/order.js : orderK 'inspect', celui du jour du départ).
export function inspectionOdds(condition, port, age, virtue = 50, ok = 1) {
  const threshold = inspectionThreshold(age);
  if (condition >= threshold) return { inspect: 0, detain: 0 };
  const gap = threshold - condition;
  const inspect = Math.min(0.95, RISK.inspections * (isStrict(port) ? Math.min(0.95, 0.3 + gap / 50) : Math.min(0.5, 0.06 + gap / 150)) * inspectVirtueK(port, virtue) * ok);
  const detainIfInspected = Math.min(0.95, Math.max(0.08, gap / 35));
  return { inspect, detain: inspect * detainIfInspected, detainIfInspected };
}

// ord, departT : l'ordre des mers du jour du départ et ce jour-là (une mesure du conseil annoncée après le départ ne compte pas).
export function inspection(state, rng, ship, port, age, ord = null, departT = state.t) {
  const strict = isStrict(port);
  const odds = inspectionOdds(ship.condition, port, age, state.companies[ship.owner]?.virtue ?? 50, inspectK(state, ord, departT));
  if (!odds.inspect || !rng.chance(odds.inspect)) return null;
  if (!rng.chance(odds.detainIfInspected)) return { kind: 'remarques', strict };
  const T = SHIP_TYPES[ship.type];
  const fine = Math.round((30000 + rng.next() * 90000) * Math.sqrt(T.gt / 5000));
  // Remise en état imposée : au chantier du port s'il y en a un (au prix fort, c'est urgent),
  // sinon par une équipe dépêchée sur place, plus chère et limitée à 50 %.
  let target = DETENTION_REPAIR, cost, hours;
  const rc = eco.repairCost(state, ship, port, target);
  if (rc && rc.points > 0) {
    target = rc.to; cost = rc.cost * 1.25; hours = rc.hours + 48;
  } else {
    target = Math.max(50, Math.round(ship.condition) + 8);
    const points = target - ship.condition;
    cost = points * T.price * 1e6 * 0.0011 * (1 + (100 - ship.condition) / 120) * 2.2 * eco.repairIndex(state);
    hours = Math.ceil(points * 0.12 * 1.5 * D) + 48;
  }
  return { kind: 'detention', strict, fine, target, cost: Math.round(cost), hours };
}

// ---------- Ce que le joueur voit ----------
// Profil de risque d'un navire, calculé avec les mêmes formules que la simulation.
const SEA_SHARE = 0.75; // part du temps passé en mer
export function riskProfile(state, ship, condition = ship.condition) {
  const age = eco.ageYears(state, ship);
  const safety = CREW_LEVELS[ship.crew || 0].safety;
  const perSeaDay = INCIDENT_BASE * RISK.incidents * safety * wearRisk(condition, age) * (0.8 * equipIncidentFactor(ship, age) + 0.2 * equipIncidentFactor(ship, age, 0, true));
  const incidentsPerYear = perSeaDay * 365 * SEA_SHARE;
  // Part des incidents graves (incendie, abordage, échouement, voie d'eau) parmi tous les incidents.
  const severeW = equipMod(ship, 'fire') * (1 + 0.5 * equipMod(ship, 'fireSink')) / 1.5 + 1.2 * equipMod(ship, 'collision') + 0.8 * equipMod(ship, 'grounding') + 0.4 + 2.5 * Math.pow((100 - condition) / 100, 2);
  const severeShare = severeW / (severeW + 4 + age / 8);
  const sinkPerYear = 1 - Math.exp(-incidentsPerYear * severeShare * sinkChance(condition, 7, ship.crew) * 1.15);
  const insured = condition >= SEAWORTHY;
  const level = sinkPerYear < 0.012 ? 0 : sinkPerYear < 0.03 ? 1 : sinkPerYear < 0.08 ? 2 : 3;
  return { age, incidentsPerYear, sinkPerYear, insured, level, label: ['faible', 'moyen', 'élevé', 'très élevé'][level] };
}
// Risque sur un voyage précis (au moins un incident, naufrage), d'après sa durée en mer.
export function voyageRisk(state, ship, seaDays) {
  const p = riskProfile(state, ship);
  const perDay = p.incidentsPerYear / (365 * SEA_SHARE);
  return { incident: 1 - Math.exp(-perDay * seaDays), sink: 1 - Math.pow(1 - p.sinkPerYear, seaDays / (365 * SEA_SHARE)), insured: p.insured };
}
