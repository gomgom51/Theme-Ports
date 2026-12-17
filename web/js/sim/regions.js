// Les sept mers du monde (Maître des mers, sim/seas.js ; choix du propriétaire 2026-12-17 : seize régions, trop de
// sous-ensembles à suivre) et ce que donne d'en être le maître. Module feuille : il ne lit que l'état et les données
// (comme sim/perks.js), pour que l'économie, le démarchage et l'écran l'appellent sans boucle d'imports. Les points, les
// parts et le maître du jour vivent dans sim/seas.js (state.seaRulers).
// Chaque mer a sa propre liste de ports, faite des groupes du choix du port d'attache (data/ports.js PORT_REGIONS, qui
// restent tels quels) : Djibouti y passe de l'Afrique au Moyen-Orient (choix du propriétaire 2026-12-17).
import { PORT_REGIONS } from '../data/ports.js';
import { pctOf } from './format.js';

// Les groupes du choix du port d'attache qui font chaque mer ; MOVE : un port déplacé d'une mer à une autre.
const GROUPS = {
  eur: ['Europe du Nord et Baltique', 'Méditerranée européenne', 'Mer Noire'],
  afr: ['Afrique du Nord', 'Afrique de l\'Ouest et centrale', 'Afrique de l\'Est et australe'],
  moy: ['Moyen-Orient'],
  ias: ['Asie du Sud', 'Asie du Sud-Est'],
  aeo: ['Asie de l\'Est', 'Océanie'],
  ame: ['Amérique du Nord', 'Amérique centrale et Caraïbes', 'Amérique du Sud'],
  gno: ['Arctique russe', 'Alaska et Canada'],
};
const MOVE = { djibouti: 'moy' };
const NAMES = {
  eur: 'Europe', afr: 'Afrique', moy: 'Moyen-Orient', ias: 'Inde et Asie du Sud-Est', aeo: 'Asie de l\'Est et Océanie',
  ame: 'Amériques', gno: 'Grand Nord',
};
// Ordre des sauvegardes (company.seaPts, state.seaRulers) : une nouvelle mer s'ajoute à la fin, jamais au milieu.
export const SEA_IDS = ['eur', 'afr', 'moy', 'ias', 'aeo', 'ame', 'gno'];
const groupPorts = Object.fromEntries(PORT_REGIONS.flatMap(([, subs]) => subs));
// Les mers dans l'ordre des sauvegardes : { id, ix, name, ports }.
export const SEAS = SEA_IDS.map((id, ix) => ({
  id, ix, name: NAMES[id],
  ports: [
    ...GROUPS[id].flatMap((g) => groupPorts[g]).filter((p) => !MOVE[p] || MOVE[p] === id),
    ...Object.keys(MOVE).filter((p) => MOVE[p] === id && !GROUPS[id].some((g) => groupPorts[g].includes(p))),
  ],
}));
export const seaAt = (ix) => SEAS[ix];
const PORT_SEA = Object.fromEntries(SEAS.flatMap((r) => r.ports.map((p) => [p, r.ix])));
export const seaOf = (port) => PORT_SEA[port] ?? -1;

// Avantages du maître d'une mer (choix du propriétaire 2026-12-16 : « Increase golden contracts, and demarchage odds,
// with 1 and 5 »), dans les ports de chaque mer qu'il tient, pour tous (joueur et concurrents) :
//  - droits de port (economy.js shipPortFee, à l'arrivée) : SEA_PERKS.fees de moins, en plus du record « Toutes les escales » ;
//  - affaires en or (economy.js makeContract) : une seconde chance de GOLDEN_CHANCE pour chaque nouveau contrat du port,
//    gardée à lui seul SEA_PERKS.goldenDays jours, puis ouverte à tous (les affaires en or ordinaires restent à tous) ;
//  - démarchage des chargeurs (sim/prospect.js prospectOdds) : SEA_PERKS.prospect points de chance en plus.
// Ce qui est signé reste signé : l'avantage compte au jour du départ, du contrat ou du démarchage (règle n° 1).
export const SEA_PERKS = { fees: 0.25, goldenDays: 5, prospect: 0.1 };
// Le maître de la mer de ce port (compagnie encore en course), ou null. Victoire « Seul maître à bord » désactivée
// dans les réglages de la partie : les mers ne donnent rien (leurs maîtres suivent sans bruit, seasDaily).
export const seasOn = (state) => (state.settings?.victories?.domination ?? true) && state.companies.length > 1;
export function holderOf(state, port) {
  if (!seasOn(state)) return null;
  const ix = seaOf(port), r = ix >= 0 ? state.seaRulers?.[ix] : null;
  return r != null && !state.companies[r]?.bankrupt ? r : null;
}
export const holdsPort = (state, id, port) => id != null && holderOf(state, port) === id;
export const seaFeeK = (state, id, port) => (holdsPort(state, id, port) ? 1 - SEA_PERKS.fees : 1);
export const seaPerksText = () => `droits de port −${pctOf(SEA_PERKS.fees)}, deux fois plus d'affaires en or (la seconde vous est gardée ${SEA_PERKS.goldenDays} jours), démarchage +${Math.round(SEA_PERKS.prospect * 100)} points`;
