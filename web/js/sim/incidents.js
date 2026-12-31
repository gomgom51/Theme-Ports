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
import { drawn } from './fate.js';
import { orderK, councilOn, COUNCIL } from './order.js';
import { DEFECTS } from '../data/defects.js';
import { defectOdds, newKindOdds, fxOf, defectsOf, holdingDefects, quoteJobs, damage, conditionOf } from './defects.js';
// × les inspections des navires usés : l'ordre des mers, et la mesure « inspections » du conseil maritime (× 2 partout).
// departT absent : pour un écran, la mesure compte dès son annonce.
export const inspectK = (state, ord = null, departT = null) => orderK(state, 'inspect', ord) * (councilOn(state, 'inspections', departT) ? COUNCIL.inspect : 1);
export { SEAWORTHY };

const D = HOURS_PER_DAY;

// Fréquence de base : un incident tous les deux ans et demi de mer pour un navire neuf.
export const INCIDENT_BASE = 0.0016; // par jour de mer
// Réglages globaux (équilibrage, tests).
export const RISK = { incidents: 1, inspections: 1, sinking: 1 };

// Multiplicateur d'usure : l'âge, et les avaries du carnet (sim/defects.js) incident par incident (incidentKinds).
export const ageRisk = (age) => 1 + age / 30;
// Estimation pour un navire dont on ne connaît que l'état (annonces jugées par l'IA) : l'âge et l'état.
export function wearRisk(condition, age) {
  return ageRisk(age) * (1 + Math.pow((100 - condition) / 40, 2));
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
// Poids des différents incidents. L'équipement (atelier de bord : incendies) en réduit certains ; les avaries du carnet
// (data/defects.js fx.odds) en multiplient d'autres, et la gîte et le black-out n'arrivent que par elles.
// icy : près d'un port saisonnier (glaces) ; mods, wear : compter l'équipement, le carnet.
const DRY_HOLDS = new Set(['divers', 'vrac', 'lourd']);
function incidentKinds(ship, age, force, nearCoast, { mods = true, wear = true, icy = false, list = defectsOf(ship) } = {}) {
  const m = (k) => (mods ? equipMod(ship, k) : 1);
  const d = (k) => (wear ? defectOdds(ship, k, list) : 1);
  const laden = !!ship.cargo, hold = ship.cargo?.hold;
  const storm = laden && force >= 8 ? 5 * d('gros_temps') * (hold === 'conteneurs' ? d('boxes') : DRY_HOLDS.has(hold) ? d('wet') : 1) : 0;
  return [
    ['machine', (4 + age / 8) * d('machine')],
    ['incendie', 1 * m('fire') * d('incendie')],
    ['abordage', (nearCoast ? 2.5 : 0.4) * m('collision') * d('abordage')],
    ['echouement', (nearCoast ? 2 : 0) * m('grounding') * d('echouement')],
    ['voie_eau', 0.4 * d('voie_eau') * (icy ? d('iceLeak') : 1)],
    ['gros_temps', storm],
    ['froid', laden && hold === 'frigo' ? 2 * d('froid') : 0],
    ['gite', wear ? 0.8 * newKindOdds(ship, 'gite', list) : 0],
    ['blackout', wear ? 0.8 * newKindOdds(ship, 'blackout', list) : 0],
  ].filter(([, w]) => w > 0);
}
const sumW = (list) => list.reduce((s, [, w]) => s + w, 0);
// Part des incidents évités par l'équipement.
export function equipIncidentFactor(ship, age, force = 0, nearCoast = false) {
  return sumW(incidentKinds(ship, age, force, nearCoast, { wear: false })) / sumW(incidentKinds(ship, age, force, nearCoast, { mods: false, wear: false }));
}
// × la fréquence des incidents dû au carnet (avec l'équipement), par rapport à un navire sans avarie.
export function defectIncidentFactor(ship, age, force = 0, nearCoast = false, list = defectsOf(ship)) {
  return sumW(incidentKinds(ship, age, force, nearCoast, { list })) / sumW(incidentKinds(ship, age, force, nearCoast, { wear: false }));
}
// L'avarie qui a causé l'incident (son récit, et elle s'aggrave), ou null : tirée parmi celles qui le provoquent, d'autant
// plus probable que leur effet est fort. Gîte et black-out ont toujours la leur.
function causeOf(rng, ship, kind, icy) {
  const hold = ship.cargo?.hold;
  const list = (ship.defects || []).filter((e) => {
    const D = DEFECTS[e.id];
    if (D.inc !== kind || (e.id === 'quille' && !icy)) return false;
    const o = fxOf(e).odds || {};
    if (o.boxes && hold !== 'conteneurs') return false;
    if (o.wet && !DRY_HOLDS.has(hold)) return false;
    return true;
  });
  if (!list.length) return null;
  const ws = list.map((e) => [e.id, Math.max(0.25, Math.max(1, ...Object.values(fxOf(e).odds || {})) - 1)]);
  const sum = sumW(ws);
  if (kind !== 'gite' && kind !== 'blackout' && !rng.chance(sum / (sum + 1))) return null;
  return rng.weighted(ws);
}

// Fréquence de tous les incidents par heure de mer (sans le temps qu'il fait), et les poids de chacun.
function incidentRate(ship, age, force, nearCoast, opts = {}) {
  const kinds = incidentKinds(ship, age, force, nearCoast, opts);
  const p = (INCIDENT_BASE / D) * RISK.incidents * CREW_LEVELS[ship.crew || 0].safety * ageRisk(age) * weatherRisk(force)
    * (sumW(kinds) / sumW(incidentKinds(ship, age, force, nearCoast, { mods: false, wear: false })));
  return { p, kinds };
}
export function rollIncident(rng, ship, { age, force, nearCoast, icy = false }) {
  const { p, kinds } = incidentRate(ship, age, force, nearCoast, { icy });
  if (!rng.chance(p)) return null;
  const T = SHIP_TYPES[ship.type];
  const laden = !!ship.cargo;
  const kind = rng.weighted(kinds);
  const size = Math.sqrt(T.gt / 5000);
  const r = (a, b) => rng.range(a, b);
  const inc = { kind, cost: 0, cond: 0, delayH: 0, damage: 0, rep: 0, severe: false, cause: causeOf(rng, ship, kind, icy) };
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
    case 'gite': // ballast qui fuit : le navire ralentit le temps de pomper
      Object.assign(inc, { cost: r(10000, 40000) * size, cond: r(0, 3), delayH: rng.int(12, 36), damage: laden ? r(0, 0.05) : 0 });
      break;
    case 'blackout': // plus de courant : il dérive, la cargaison réfrigérée se réchauffe
      Object.assign(inc, { cost: r(10000, 40000) * size, cond: r(0, 3), delayH: rng.int(6, 18), damage: laden && ship.cargo.hold === 'frigo' ? r(0.05, 0.2) : 0 });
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
// Ce que l'incident laisse au carnet (sim/defects.js) : ses points d'état deviennent des avaries de la partie touchée,
// en commençant par celle qui l'a causé (elle s'aggrave) ou celle qu'il fait d'habitude. Les avaries touchées.
const HIT = {
  machine: ['machines'], incendie: ['pont', 'cablage'], abordage: ['coque', 'toles'], echouement: ['coque', 'toles'],
  voie_eau: ['coque', 'rouille'], gros_temps: ['coque'], froid: ['machines', 'frigo'], gite: ['coque', 'ballasts'], blackout: ['machines', 'electrogene'],
};
export function incidentDamage(rng, ship, inc, t, force = 0) {
  let [part, prefer = null] = HIT[inc.kind];
  if (inc.kind === 'echouement' && rng.chance(0.4)) prefer = 'quille';
  if (inc.kind === 'gros_temps' && force >= 10) prefer = 'fissure';
  if (inc.cause) { part = DEFECTS[inc.cause].part; prefer = inc.cause; }
  return damage(ship, part, inc.cond, rng, t, prefer);
}

// Traversée d'un ouragan (sim/hurricanes.js) : chances, sur `hours` heures de vent de force `force`, d'un incident grave
// (incendie, abordage, échouement, voie d'eau, gros temps qui fait ripper la cargaison) et d'y perdre le navire, avec
// l'état de coque `condition` (le carnet du navire pour les incidents). Les mêmes règles que rollIncident et sinkChance,
// comptées pour la fenêtre du choix.
export function stormOdds(ship, age, force, hours, condition = ship.condition) {
  const { p: all, kinds } = incidentRate(ship, age, force, false);
  const severe = kinds.filter(([k]) => ['incendie', 'abordage', 'echouement', 'voie_eau'].includes(k) || (k === 'gros_temps' && force >= 10));
  const p = all * (sumW(severe) / sumW(kinds));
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
    gite: `Le ${ship.name} prend de la gîte : il ralentit le temps de pomper.`,
    blackout: `Black-out à bord du ${ship.name} : plus de courant, le navire dérive.`,
  }[inc.kind];
  // L'avarie qui l'a causé raconte l'incident (data/defects.js text).
  return (inc.cause ? DEFECTS[inc.cause].text(ship.name) : T) + dmg + days + cost;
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

// Navire usé aux yeux d'un port exigeant : état sous `below` %, sous `belowOld` % passé `oldAge` ans (écrit tel quel à l'écran).
export const WORN = { below: 55, belowOld: 62, oldAge: 20 };
export const inspectionThreshold = (age) => (age > WORN.oldAge ? WORN.belowOld : WORN.below);
// Autres seuils de l'état (marqués sur la barre d'état, ui/gauge.js) : sous STORM_SINK_BELOW une tempête de force 10 ou
// plus peut le couler (game.js) ; SEAWORTHY : l'assurance. La vitesse, elle, dépend des avaries des machines (sim/defects.js).
export const STORM_SINK_BELOW = 22;
// Ports attentifs à l'image : la vertu de l'armateur y module la probabilité d'inspection d'un navire
// usé (× low à vertu 0, × 1 à 50, × high à 100). La détention, elle, ne dépend que de l'état du navire.
export const IMAGE_PORT_FLAGS = new Set(['NL', 'DE', 'FR', 'CA', 'AU', 'SG', 'JP']);
export const INSPECT_VIRTUE = { low: 1.3, high: 0.6 }; // inspections dans un port attentif à l'image : × low sans vertu, × high à 100
export const isImagePort = (port) => IMAGE_PORT_FLAGS.has(PORTS[port].flag);
export function inspectVirtueK(port, virtue = 50) {
  if (!isImagePort(port)) return 1;
  virtue = Math.min(100, virtue); // au-dessus de 100 (« Mers propres ») : rien de plus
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
  return r && drawn(rng, ship, port, 'hull', r.odds) ? r : null;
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
  return r && drawn(rng, ship, port, 'cert', r.odds) ? r : null;
}
// Un contrôle de port exigeant à craindre (simple coque, faux certificat) : l'IA et les ordres évitent ces ports.
export const strictRisk = (ship, port) => hullRisk(ship, port) || certRisk(ship, port);
// Probabilités d'inspection et de détention à l'arrivée (affichées au joueur avant le départ).
// ok : × les inspections selon l'ordre des mers (sim/order.js : orderK 'inspect', celui du jour du départ).
// Les inspecteurs montent à bord d'un navire usé (sous le seuil d'état) ; ils l'immobilisent s'il a une avarie 🏛
// (data/defects.js legal), ou une avarie grave sous la mesure du conseil « Inspections dans tous les ports » (hold).
export function inspectionOdds(ship, port, age, virtue = 50, ok = 1, hold = false) {
  const threshold = inspectionThreshold(age), condition = ship.condition;
  if (condition >= threshold) return { inspect: 0, detain: 0, detainIfInspected: 0, holding: [] };
  const gap = threshold - condition;
  const inspect = Math.min(0.95, RISK.inspections * (isStrict(port) ? Math.min(0.95, 0.3 + gap / 50) : Math.min(0.5, 0.06 + gap / 150)) * inspectVirtueK(port, virtue) * ok);
  const holding = holdingDefects(ship, hold);
  const detainIfInspected = holding.length ? 1 : 0;
  return { inspect, detain: inspect * detainIfInspected, detainIfInspected, holding };
}
// La mesure du conseil qui fait aussi immobiliser pour une avarie grave (celle du jour du départ).
export const holdSerious = (state, departT = null) => councilOn(state, 'inspections', departT);
// Cargaison d'État à bord (sim/seajobs.js) : les inspecteurs montent à coup sûr à son port d'arrivée, quel que soit l'état du
// navire, et l'immobilisent pour ce que le carnet montrait à la signature ; une avarie née ensuite ne compte pas ici (règle n° 1 :
// rien que le joueur n'ait pu réparer avant). Les avaries qui l'immobiliseraient, ou null sans cargaison d'État.
export function stateHolding(state, ship, departT = ship.voyage?.departT ?? state.t) {
  const job = ship.cargo?.special;
  if (job?.kind !== 'state') return null;
  return holdingDefects(ship, holdSerious(state, departT)).filter((e) => e.t <= (job.t ?? departT));
}
// Remise en état d'un navire immobilisé : les avaries qui l'immobilisent, au chantier du port (au prix fort, c'est
// urgent : DETENTION.yard, plus DETENTION.hours) ; sans chantier, une équipe envoyée sur place répare les avaries 🏛
// (DEFECT.team, durée × DETENTION.team). Une avarie que ni l'un ni l'autre ne sait réparer reste au carnet.
export const DETENTION = { yard: 1.25, hours: 48, team: 1.5 };
// L'amende d'une immobilisation : draw de 0 à 1, 0,5 pour la moyenne (sim/seajobs.js).
export const detentionFine = (ship, draw = 0.5) => Math.round((30000 + draw * 90000) * Math.sqrt(SHIP_TYPES[ship.type].gt / 5000));
export function detentionWork(state, ship, port, ids) {
  const yard = PORTS[port]?.repair > 0;
  const q = quoteJobs(state, ship, port, ids, !yard);
  return { jobs: q.jobs, to: q.to, cost: Math.round(q.cost * (yard ? DETENTION.yard : 1)), hours: Math.ceil(q.hours * (yard ? 1 : DETENTION.team)) + DETENTION.hours };
}

// ord, departT : l'ordre des mers du jour du départ et ce jour-là (une mesure du conseil annoncée après le départ ne compte pas).
export function inspection(state, rng, ship, port, age, ord = null, departT = state.t) {
  const strict = isStrict(port);
  const odds = inspectionOdds(ship, port, age, state.companies[ship.owner]?.virtue ?? 50, inspectK(state, ord, departT), holdSerious(state, departT));
  const sure = ship.cargo?.special?.to === port ? stateHolding(state, ship, departT) : null; // cargaison d'État : inspection certaine là où elle est livrée
  const holding = sure?.length ? sure : odds.holding;
  if (!sure?.length && (!odds.inspect || !drawn(rng, ship, port, 'held', odds.inspect))) return sure ? { kind: 'etat', strict } : null;
  if (!holding.length) return { kind: 'remarques', strict };
  const fine = detentionFine(ship, rng.next());
  return { kind: 'detention', strict, fine, holding: holding.map((e) => e.id), ...detentionWork(state, ship, port, holding.map((e) => e.id)) };
}

// ---------- Ce que le joueur voit ----------
// Profil de risque d'un navire, calculé avec les mêmes formules que la simulation.
const SEA_SHARE = 0.75; // part du temps passé en mer
// list : un autre carnet (après des réparations, par exemple) ; l'état se calcule dessus.
export function riskProfile(state, ship, list = defectsOf(ship)) {
  const age = eco.ageYears(state, ship);
  const condition = conditionOf(list);
  const safety = CREW_LEVELS[ship.crew || 0].safety;
  const perSeaDay = INCIDENT_BASE * RISK.incidents * safety * ageRisk(age) * (0.8 * equipIncidentFactor(ship, age) + 0.2 * equipIncidentFactor(ship, age, 0, true))
    * (0.8 * defectIncidentFactor(ship, age, 0, false, list) + 0.2 * defectIncidentFactor(ship, age, 0, true, list));
  const incidentsPerYear = perSeaDay * 365 * SEA_SHARE;
  // Part des incidents graves (incendie, abordage, échouement, voie d'eau) parmi tous les incidents.
  const W = Object.fromEntries(incidentKinds(ship, age, 0, false, { list }));
  const Wc = Object.fromEntries(incidentKinds(ship, age, 0, true, { list }));
  const severeW = 0.8 * ((W.incendie || 0) * (1 + 0.5 * equipMod(ship, 'fireSink')) / 1.5 + (W.abordage || 0) + (W.voie_eau || 0))
    + 0.2 * ((Wc.incendie || 0) * (1 + 0.5 * equipMod(ship, 'fireSink')) / 1.5 + (Wc.abordage || 0) + (Wc.echouement || 0) + (Wc.voie_eau || 0));
  const allW = 0.8 * sumW(Object.entries(W)) + 0.2 * sumW(Object.entries(Wc));
  const severeShare = severeW / allW;
  const sinkPerYear = 1 - Math.exp(-incidentsPerYear * severeShare * sinkChance(condition, 7, ship.crew) * 1.15);
  const insured = condition >= SEAWORTHY;
  const level = sinkPerYear < 0.012 ? 0 : sinkPerYear < 0.03 ? 1 : sinkPerYear < 0.08 ? 2 : 3;
  return { age, condition, incidentsPerYear, sinkPerYear, insured, level, label: ['faible', 'moyen', 'élevé', 'très élevé'][level] };
}
// Risque sur un voyage précis (au moins un incident, naufrage), d'après sa durée en mer.
export function voyageRisk(state, ship, seaDays) {
  const p = riskProfile(state, ship);
  const perDay = p.incidentsPerYear / (365 * SEA_SHARE);
  return { incident: 1 - Math.exp(-perDay * seaDays), sink: 1 - Math.pow(1 - p.sinkPerYear, seaDays / (365 * SEA_SHARE)), insured: p.insured };
}
