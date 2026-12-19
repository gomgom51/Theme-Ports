// Onglet Chantier du navire (choix du propriétaire 2026-12-13) : ce que vaut chaque équipement sur ce navire (barres et
// quelques mots, l'estimation au survol), son image dans son cadre de laiton (web/img/equipement/, dessinées par
// tools/icons/equipment.mjs), et tout ce que le navire porte déjà : options de construction, progrès de sa génération,
// équipement, spécialités de l'équipage qui touchent le navire lui-même.
import { SHIP_TYPES } from '../data/ships.js';
import { EQUIPMENT } from '../data/equipment.js';
import { DEFECT } from '../data/defects.js';
import { TECH_YEARLY, SELF_REPAIR, BUILD_OPTIONS } from '../data/tech.js';
import { INCIDENT_BASE, wearRisk } from '../sim/incidents.js';
import * as eco from '../sim/economy.js';
import { equipPrice } from '../sim/equipment.js';
import { stepsUpTo } from '../sim/tech.js';
import { rank, crewMaxed, crewWire, skillWear, skillSpeed, skillHandling, skillDefence, skillConceal, SKILLS, STOWAGE, FIGHTERS, MAX_RANK, FAST_REPAIR_HOURS } from '../sim/crew.js';
import { optionName, optionWhat } from './tech.js';
import { h, pctOf, num1, numMax2 } from './dom.js';

// L'image d'un équipement (les gardes armés en ont une aussi : la case de l'appareillage n'en montre pas).
const PIC = { citadelle: 'protection' };
export const gearPic = (id) => h('img.gear-pic', { src: `img/equipement/${PIC[id] || id}.svg`, alt: '', width: 81, height: 81, draggable: 'false' });
// En petit, sous les boutons de la fiche du navire (demande du propriétaire 2026-12-19) : ce que le navire porte.
export const gearMini = (id) => h('img.gear-mini', { src: `img/equipement/${PIC[id] || id}.svg`, alt: '', width: 36, height: 36, draggable: 'false' });

// Estimation de l'onglet : un navire au travail passe WORTH.seaDays jours en mer par an ; une journée d'arrêt lui coûte
// WORTH.day de son prix neuf ; un point d'état se répare WORTH.point de son prix neuf (economy.repairCost, en moyenne).
const WORTH = { seaDays: 250, day: 0.0004, point: 0.0011 };
// Ce que l'atelier de bord épargne en un an : la moitié des pannes et des voies d'eau, 40 % des incendies.
function workshopSaving(ship, T, age) {
  const price = T.price * 1e6, size = Math.sqrt(T.gt / 5000), cond = ship.condition;
  const pt = price * WORTH.point * (1 + (100 - cond) / 120), day = price * WORTH.day;
  const w = { machine: 4 + age / 8, fire: 1, coast: 0.5, leak: 0.4 + 2.5 * ((100 - cond) / 100) ** 2 };
  const sum = w.machine + w.fire + w.coast + w.leak;
  const n = INCIDENT_BASE * WORTH.seaDays * wearRisk(cond, age);
  const machine = 40000 * size + 2.5 * pt + 1.75 * day, leak = 95000 * size + 15 * pt + 1.5 * day, fire = 190000 * size + 16.5 * pt + 2 * day;
  return n * (w.machine / sum * 0.5 * machine + w.leak / sum * 0.5 * leak + w.fire / sum * 0.4 * fire);
}
// Années pour qu'un équipement se rembourse sur ce navire (null : son intérêt ne se compte pas en argent).
function payback(state, ship, id) {
  const T = SHIP_TYPES[ship.type], age = eco.ageYears(state, ship), price = equipPrice(ship, id);
  const fuel = eco.burnPerDay(T, T.speed, age) * eco.worldFuelPrice(state) * WORTH.seaDays;
  const save = { economiseur: fuel * (1 - EQUIPMENT.economiseur.mods.burn), rotors: fuel * (1 - EQUIPMENT.rotors.mods.burn), atelier: workshopSaving(ship, T, age) }[id];
  return save ? price / save : null;
}
const WORDS = ['Peu rentable sur ce navire', 'Rentable sur un navire gardé longtemps', 'Rentable en quelques années', 'Vite rentabilisé', 'Très vite rentabilisé'];
// Ce que vaut l'équipement sur ce navire : { steps (1 à 5), words, title } en barres, ou { for } en quelques mots.
export function gearWorth(state, ship, id) {
  const years = payback(state, ship, id);
  if (years != null) {
    const steps = years <= 1.5 ? 5 : years <= 2.5 ? 4 : years <= 4 ? 3 : years <= 7 ? 2 : 1;
    const y = Math.max(1, Math.round(years));
    return { steps, words: WORDS[steps - 1], title: `${y > 1 ? `Se rembourse en ≈ ${y} ans sur ce navire` : 'Se rembourse en moins d\'un an sur ce navire'} (${WORTH.seaDays} jours de mer par an, carburant du jour, son âge et son état).${id === 'rotors' ? ' La vertu en plus.' : ''}` };
  }
  const T = SHIP_TYPES[ship.type];
  if (id === 'citadelle') return { steps: 5, words: 'Indispensable par Aden et la Guinée, inutile ailleurs', title: 'Un navire abordé sans protection est détourné contre rançon.' };
  if (id === 'double_coque') return T.singleHull ? { steps: 5, words: 'Lève le contrôle des simples coques', title: 'Plus d\'amende dans les ports exigeants.' } : { steps: 1, words: 'Pour la vertu et les côtes fragiles', title: 'L\'assurance paie déjà la plupart des marées noires.' };
  if (id === 'ia') return { for: crewMaxed(ship) ? 'Pour un équipage déjà à 6 points : deux de plus à gagner' : 'Pour un navire gardé longtemps : deux points de plus à gagner' };
  return { for: { cachettes: 'Pour les colis discrets', brouilleur: 'Pour les escales sous embargo et les colis', glace: 'Pour les ports arctiques et le passage du Nord-Est', nanos: 'Pour ne plus repasser au chantier' }[id] || null };
}

// Tout ce qui change ce navire, d'où que ça vienne, en trois groupes de lignes { icon, name, what, tag }.
export function shipBuffs(ship) {
  const build = [];
  for (const o of ship.opts || []) if (o !== 'glace') build.push({ icon: BUILD_OPTIONS[o]?.icon || '', name: optionName(o), what: optionWhat(o), tag: ship.freeOpt === o ? 'offert par le chantier' : null });
  // Progrès de la génération (course technologique) : chacun dit son effet.
  const gen = ship.gen || 0;
  for (const s of stepsUpTo(gen)) {
    const what = s.burn ? `carburant −${pctOf(1 - s.burn)}` : s.knots ? `+${s.knots} nœud` : s.autoFuel ? 'fait le plein seul à chaque escale' : s.selfRepair ? `une avarie mineure réparée chaque mois, jusqu'à ${SELF_REPAIR.max} %` : null;
    if (what) build.push({ icon: s.icon, name: `${s.name} (${s.year})`, what });
  }
  const yearly = Math.max(0, gen - TECH_YEARLY.from + 1);
  if (yearly) build.push({ icon: TECH_YEARLY.icon, name: yearly > 1 ? `Progrès de ${TECH_YEARLY.from} à ${gen}` : `Progrès de ${gen}`, what: `carburant −${pctOf(1 - TECH_YEARLY.burn ** yearly)}` });
  if ((ship.wearK ?? 1) < 1) build.push({ icon: '🏗', name: 'Construit pour durer', what: `usure −${pctOf(1 - ship.wearK)}` });
  const gear = (ship.equipment || []).filter((id) => EQUIPMENT[id]).map((id) => ({ id, icon: EQUIPMENT[id].icon, name: EQUIPMENT[id].name, what: EQUIPMENT[id].short }));
  // Spécialités de l'équipage qui touchent le navire lui-même (pas l'argent ni les contacts).
  const crew = [];
  const r = (id) => rank(ship, id), lv = (id) => `${SKILLS[id].name} · niveau ${r(id)}`;
  const top = (id) => r(id) >= MAX_RANK;
  if (r('logistique')) {
    const hold = pctOf(STOWAGE.hold * r('logistique')), load = pctOf(1 - skillHandling(ship));
    crew.push({ icon: SKILLS.logistique.icon, name: lv('logistique'), what: top('logistique') ? `capacité +${hold}, chargement −${load}, droits de port −${pctOf(STOWAGE.fees3)}` : `capacité +${hold}, chargement −${load}` });
  }
  if (r('entretien')) crew.push({ icon: SKILLS.entretien.icon, name: lv('entretien'), what: top('entretien') ? `coque et pont : usure −${pctOf(1 - skillWear(ship, 'coque'))}, réparations en ${FAST_REPAIR_HOURS} h, une avarie mineure du pont réparée tous les ${DEFECT.crewDays} j` : `coque et pont : usure −${pctOf(1 - skillWear(ship, 'coque'))}` });
  if (r('mecanique')) crew.push({ icon: SKILLS.mecanique.icon, name: lv('mecanique'), what: `vitesse +${numMax2((skillSpeed(ship) - 1) * 100)} %, usure des machines −${pctOf(1 - skillWear(ship, 'machines'))}` });
  if (r('combat')) {
    const def = num1(skillDefence(ship)), wire = crewWire(ship), prime = pctOf(FIGHTERS.reward);
    crew.push({ icon: SKILLS.combat.icon, name: lv('combat'), what: top('combat')
      ? (wire ? `défense +${def}, barbelés posés, prime des assureurs ${prime}` : `défense +${def}, prime des assureurs ${prime}`)
      : (wire ? `défense +${def}, barbelés posés` : `défense +${def}`) });
  }
  if (r('contrebande')) crew.push({ icon: SKILLS.contrebande.icon, name: lv('contrebande'), what: `colis trouvés −${pctOf(1 - skillConceal(ship))}` });
  return { build, gear, crew };
}
