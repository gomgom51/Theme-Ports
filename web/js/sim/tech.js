// Course technologique : ce que chaque génération de navires neufs apporte (data/tech.js).
// Tout se lit sur le navire (gen, opts) : changer un réglage de data/tech.js vaut aussi pour la flotte en service.
import { TECH_START, TECH_STEPS, TECH_YEARLY, BUILD_OPTIONS, SELF_REPAIR, ELECTRIC, TECH_TRUST } from '../data/tech.js';
import { SHIP_TYPES } from '../data/ships.js';
import { PORTS } from '../data/ports.js';
import { EQUIPMENT } from '../data/equipment.js';
import { GOODS } from '../data/goods.js';
import { yearOf, HOURS_PER_DAY, START_YEAR } from './util.js';
import { skillSpeed, skillHold } from './crew.js';
import { defectSpeed } from './defects.js';

// Génération proposée par les chantiers cette année (une annonce d'occasion garde celle de son année de construction).
export const genNow = (state) => Math.max(TECH_START, yearOf(state.t));
export const stepsUpTo = (gen) => TECH_STEPS.filter((s) => s.year <= gen);
// Étapes de l'année `year` : la grande étape (une par an jusqu'en 2033), ou le progrès annuel qui suit.
export function stepsOf(year) {
  const big = TECH_STEPS.filter((s) => s.year === year);
  return big.length ? big : year >= TECH_YEARLY.from ? [{ ...TECH_YEARLY, year, id: 'annuel' }] : [];
}
// Marchandises d'avenir (data/goods.js `future` : 'AAAA-MM') : ouvertes le 1er de ce mois (heure de jeu) ; un contrat
// d'avenir demande un navire commandé cette année-là ou après (goodGen).
export const goodOpensAt = (g) => { const [y, mo] = GOODS[g].future.split('-').map(Number); return (Date.UTC(y, mo - 1, 1) - Date.UTC(START_YEAR, 0, 1)) / 3600e3; };
export const goodOpen = (state, g) => !!GOODS[g].future && state.t >= goodOpensAt(g);
export const goodGen = (g) => +GOODS[g].future.slice(0, 4);
const yearlySteps = (gen) => Math.max(0, gen - TECH_YEARLY.from + 1);
const hasOpt = (ship, id) => (ship.opts || []).includes(id);

// Consommation × : progrès cumulés, progrès annuels, moteur économique.
export function techBurn(ship) {
  const gen = ship.gen || 0;
  let k = 1;
  for (const s of stepsUpTo(gen)) k *= s.burn ?? 1;
  k *= TECH_YEARLY.burn ** yearlySteps(gen);
  if (hasOpt(ship, 'eco')) k *= BUILD_OPTIONS.eco.burn;
  return k;
}
// Nœuds gagnés pour la même consommation (moteurs rapides, moteur renforcé) : un facteur sur la vitesse réelle.
export const techKnots = (ship) => stepsUpTo(ship.gen || 0).reduce((s, x) => s + (x.knots || 0), 0) + (hasOpt(ship, 'moteur') ? BUILD_OPTIONS.moteur.knots : 0);
export const techSpeed = (ship) => 1 + techKnots(ship) / SHIP_TYPES[ship.type].speed;
// Vitesse réelle × : mécaniciens experts (sim/crew.js) et nœuds gagnés par la génération ou l'option.
export const speedMod = (ship) => skillSpeed(ship) * techSpeed(ship) * defectSpeed(ship); // avaries des machines : nœuds perdus (sim/defects.js)
// Vitesse réelle en nœuds pour une allure donnée : celle à laquelle il avance vraiment (sim/game.js). Toute arrivée prévue,
// tout carburant à prévoir se calcule avec elle, jamais avec l'allure seule (la jauge mentait sur un navire avarié).
export const realKnots = (ship, speed) => speed * speedMod(ship);
export const autoFuel = (ship) => stepsUpTo(ship.gen || 0).some((s) => s.autoFuel);
export const sealedTransponder = (ship) => stepsUpTo(ship.gen || 0).some((s) => s.sealed);
export const selfRepairs = (ship) => stepsUpTo(ship.gen || 0).some((s) => s.selfRepair);
// Capacité et tirant d'eau du navire (options « cales agrandies », « faible tirant d'eau ») ; la capacité suit aussi
// les logisticiens à bord (sim/crew.js skillHold).
export const shipDwt = (ship) => Math.round(SHIP_TYPES[ship.type].dwt * (hasOpt(ship, 'cales') ? BUILD_OPTIONS.cales.dwt : 1) * skillHold(ship));
export const shipDraft = (ship) => Math.round((SHIP_TYPES[ship.type].draft + (hasOpt(ship, 'tirant') ? BUILD_OPTIONS.tirant.draft : 0)) * 10) / 10;

// Navires électriques : batterie en « tonnes-équivalent fuel » (ship.fuel), pour que consommation, jauges et
// voyages gardent les mêmes calculs ; seuls la contenance, le prix de l'énergie et les ports de recharge changent.
export const isElectric = (ship) => hasOpt(ship, 'electrique');
export const isSail = (ship) => !!SHIP_TYPES[ship.type].sail; // à la voile : ni soutes ni fuel (sim/sail.js)
export const electricRange = (gen) => Math.min(ELECTRIC.rangeMax, ELECTRIC.range + ELECTRIC.rangeStep * Math.max(0, gen - ELECTRIC.from));
// Jours de mer que tient la batterie, à la vitesse de service (plafonnés par les soutes du modèle) ; elecAhead : années
// d'avance de la batterie (navire commandé par une ville verte, sim/home.js electricLead).
export const rangeDays = (ship) => Math.min(electricRange((ship.gen || 0) + (ship.elecAhead || 0)), SHIP_TYPES[ship.type].tank / (SHIP_TYPES[ship.type].burn * techBurn(ship)));
// Contenance des soutes, ou de la batterie (en tonnes-équivalent fuel).
export const tankOf = (ship) => (isElectric(ship) ? Math.round(SHIP_TYPES[ship.type].burn * techBurn(ship) * rangeDays(ship)) : SHIP_TYPES[ship.type].tank);
export const canCharge = (p) => (PORTS[p]?.size || 0) >= ELECTRIC.minPortSize;
// Une option est-elle proposée pour ce modèle cette année ? (l'électrique : dès ELECTRIC.from, les gros dès ELECTRIC.bigFrom ; lead années
// plus tôt pour une ville verte, sim/home.js electricLead)
export const optionOpen = (id, typeId, gen, lead = 0) => id !== 'electrique' || (gen + lead >= ELECTRIC.from && (SHIP_TYPES[typeId].dwt <= ELECTRIC.bigDwt || gen + lead >= ELECTRIC.bigFrom));
export const optionVisible = (id, gen, lead = 0) => id !== 'electrique' || gen + lead >= ELECTRIC.from;

// Prix d'une génération (× sur le prix catalogue) : les surcoûts des étapes se cumulent.
export const genPriceK = (gen) => stepsUpTo(gen).reduce((k, s) => k * (1 + (s.price || 0)), 1);
// Options : part du prix du navire ; la classe glace se paie à part (moitié du prix de l'équipement).
export const optsShare = (opts = []) => opts.reduce((k, id) => k + (BUILD_OPTIONS[id]?.price || 0), 0);
export const optsDays = (opts = []) => opts.reduce((d, id) => d + (BUILD_OPTIONS[id]?.days || 0), 0);
export const iceOptPrice = (typeId) => Math.round((EQUIPMENT.glace.price(SHIP_TYPES[typeId]) * BUILD_OPTIONS.glace.share) / 1000) * 1000;
// Ce qu'un navire neuf vaut de plus que le modèle de base, pour toujours (valeur, revente) : génération et options.
// L'option offerte par le chantier (ship.freeOpt) ne compte pas dans la cote : jamais payée, elle ne se revend pas.
export const techValueK = (ship) => genPriceK(ship.gen || 0) * (1 + optsShare((ship.opts || []).filter((x) => x !== ship.freeOpt)));

// Garantie et nanomachines (appelé chaque jour pour chaque navire).
export const underWarranty = (state, ship) => state.t < (ship.warrantyUntil || 0);
// Plafond de l'auto-réparation : nanomachines d'origine (max) ou posées au chantier (fitted, data/equipment.js), sinon null.
export const selfRepairMax = (ship) => (selfRepairs(ship) ? SELF_REPAIR.max : (ship.equipment || []).some((id) => EQUIPMENT[id]?.selfRepair) ? SELF_REPAIR.fitted : null);
// Bonus de confiance de la flotte récente, du dernier cri et des contrats d'avenir (TECH_TRUST), chacun en ligne
// { src, value } : la cible de confiance (sim/trust.js) les ajoute et le rapport trimestriel les affiche tels quels.
// Dernier cri : chaque navire en service qui porte le progrès du dernier salon naval (commandé cette année, ship.gen)
// ajoute `latest`, au plus `latestMax` ; au salon suivant, il devient le modèle de l'an dernier.
export function techTrustBonuses(state, company) {
  const T = TECH_TRUST, year = 365 * HOURS_PER_DAY, gen = genNow(state);
  let all = 0, recent = 0, latest = 0;
  for (const s of state.ships) {
    if (s.owner !== company.id) continue;
    if (gen > TECH_START && (s.gen || 0) >= gen) latest++;
    const dwt = SHIP_TYPES[s.type].dwt, age = (state.t - s.builtT) / year;
    const w = age < T.newYears ? 1 : age < T.recentYears ? T.recentShare : 0;
    all += dwt;
    recent += dwt * w * (isElectric(s) ? T.electric : 1);
  }
  const done = (company.futureDone || []).filter((t) => state.t - t < T.futureDays * HOURS_PER_DAY).length;
  const round = (v) => Math.round(v * 10) / 10;
  const out = [];
  if (recent > 0) out.push({ src: 'flotte récente', value: round(T.fleet * Math.min(1, recent / all)) });
  if (latest) out.push({ src: 'dernier cri', value: Math.min(T.latestMax, T.latest * latest) });
  if (done) out.push({ src: 'contrats d\'avenir', value: Math.min(T.futureMax, T.future * done) });
  return out;
}
