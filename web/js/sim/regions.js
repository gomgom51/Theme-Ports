// Les seize régions du monde (Maître des mers, sim/seas.js) et ce que donne d'en être le maître. Module feuille : il ne lit
// que l'état et les données (comme sim/perks.js), pour que l'économie, le démarchage et l'écran l'appellent sans boucle
// d'imports. Les points, les parts et le maître du jour vivent dans sim/seas.js (state.seaRulers).
import { PORT_REGIONS } from '../data/ports.js';
import { pctOf } from './format.js';

// Ordre des sauvegardes (company.seaPts, state.seaRulers) : une nouvelle région s'ajoute à la fin, jamais au milieu.
export const SEA_IDS = ['eun', 'med', 'noi', 'afn', 'afo', 'afe', 'moy', 'asu', 'ase', 'aes', 'amn', 'amc', 'ams', 'oce', 'arc', 'ala'];
const KEY = {
  'Europe du Nord et Baltique': 'eun', 'Méditerranée européenne': 'med', 'Mer Noire': 'noi',
  'Afrique du Nord': 'afn', 'Afrique de l\'Ouest et centrale': 'afo', 'Afrique de l\'Est et australe': 'afe',
  'Moyen-Orient': 'moy', 'Asie du Sud': 'asu', 'Asie du Sud-Est': 'ase', 'Asie de l\'Est': 'aes',
  'Amérique du Nord': 'amn', 'Amérique centrale et Caraïbes': 'amc', 'Amérique du Sud': 'ams',
  'Océanie': 'oce', 'Arctique russe': 'arc', 'Alaska et Canada': 'ala',
};
// Les régions dans l'ordre du choix du port d'attache (continent, nom, ports) ; ix : leur place dans SEA_IDS.
export const REGIONS = PORT_REGIONS.flatMap(([cont, subs]) => subs.map(([name, ports]) => ({ id: KEY[name], ix: SEA_IDS.indexOf(KEY[name]), name, cont, ports })));
export const regionAt = (ix) => REGIONS.find((r) => r.ix === ix);
const PORT_REGION = Object.fromEntries(REGIONS.flatMap((r) => r.ports.map((p) => [p, r.ix])));
export const regionOf = (port) => PORT_REGION[port] ?? -1;

// Avantages du maître d'une région (choix du propriétaire 2026-12-16 : « Increase golden contracts, and demarchage odds,
// with 1 and 5 »), dans les ports de chaque région qu'il tient, pour tous (joueur et concurrents) :
//  - droits de port (economy.js shipPortFee, à l'arrivée) : SEA_PERKS.fees de moins, en plus du record « Toutes les escales » ;
//  - affaires en or (economy.js makeContract) : une seconde chance de GOLDEN_CHANCE pour chaque nouveau contrat du port,
//    gardée à lui seul SEA_PERKS.goldenDays jours, puis ouverte à tous (les affaires en or ordinaires restent à tous) ;
//  - démarchage des chargeurs (sim/prospect.js prospectOdds) : SEA_PERKS.prospect points de chance en plus.
// Ce qui est signé reste signé : l'avantage compte au jour du départ, du contrat ou du démarchage (règle n° 1).
export const SEA_PERKS = { fees: 0.25, goldenDays: 5, prospect: 0.1 };
// Le maître de la région de ce port (compagnie encore en course), ou null. Victoire « Seul maître à bord » désactivée
// dans les réglages de la partie : les régions ne donnent rien (leurs maîtres suivent sans bruit, seasDaily).
export const regionsOn = (state) => (state.settings?.victories?.domination ?? true) && state.companies.length > 1;
export function holderOf(state, port) {
  if (!regionsOn(state)) return null;
  const ix = regionOf(port), r = ix >= 0 ? state.seaRulers?.[ix] : null;
  return r != null && !state.companies[r]?.bankrupt ? r : null;
}
export const holdsPort = (state, id, port) => id != null && holderOf(state, port) === id;
export const seaFeeK = (state, id, port) => (holdsPort(state, id, port) ? 1 - SEA_PERKS.fees : 1);
export const seaPerksText = () => `droits de port −${pctOf(SEA_PERKS.fees)}, deux fois plus d'affaires en or (la seconde vous est gardée ${SEA_PERKS.goldenDays} jours), démarchage +${Math.round(SEA_PERKS.prospect * 100)} points`;
