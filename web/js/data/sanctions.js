// Commerce gris et noir : pays sous embargo, pays qui font respecter les
// sanctions, douanes et corruption des ports, aptitude des navires à cacher un colis.
import { FLAGS } from './ports.js';

// Pays sous embargo : leurs ports paient cher ce qui leur manque et bradent leur brut.
// (at : comment on dit « là-bas », pour les conseillers)
export const EMBARGOED = {
  IR: { name: 'Iran', at: 'en Iran', why: 'sanctions sur le pétrole et la finance' },
  VE: { name: 'Venezuela', at: 'au Venezuela', why: 'sanctions sur le pétrole' },
  RU: { name: 'Russie', at: 'en Russie', why: 'sanctions sur le pétrole, la finance et la flotte' },
  KP: { name: 'Corée du Nord', at: 'en Corée du Nord', why: 'embargo des Nations unies' },
};
// Embargos levés quand l'ordre des mers l'emporte (choix du propriétaire 2026-12-09, sim/order.js embargoMonthly) :
// l'Iran et le Venezuela, ensemble. La partie tient la liste (state.embargo.lifted) ; elle est recopiée ici à chaque tour
// (setLifted, game.js) pour que chaque règle la lise sans l'état sous la main. EMBARGOED reste la liste de base : les
// gangs, les ports de l'ombre et la victoire de la flotte fantôme ne changent pas.
export const LIFTABLE = ['IR', 'VE'];
const lifted = new Set();
export const setLifted = (flags) => { lifted.clear(); for (const f of flags || []) lifted.add(f); };
export const embargoOn = (flag) => !!EMBARGOED[flag] && !lifted.has(flag);
// Pays qui font respecter ces sanctions dans leurs ports (et y punissent les contrevenants).
export const ENFORCING = new Set(['US', 'CA', 'NL', 'DE', 'FR', 'IT', 'ES', 'PL', 'RO', 'GR', 'JP', 'KR', 'AU', 'NZ']);

// Douane d'un port : probabilité de fouille poussée d'un navire suspect (0 à 1).
export function customsLevel(flag) {
  const r = FLAGS[flag]?.rating ?? 50;
  return r >= 75 ? 0.35 : r >= 55 ? 0.22 : r >= 40 ? 0.14 : 0.08;
}
// Corruption : chance qu'un pot-de-vin soit accepté.
export function corruption(flag) {
  const r = FLAGS[flag]?.rating ?? 50;
  return Math.max(0, Math.min(0.85, (70 - r) / 60));
}
// Plus le chiffre est bas, mieux le navire cache un colis (cales et ponts encombrés des cargos).
export const CONCEALMENT = {
  caboteur: 0.5, cargo_ancien: 0.45, polyvalent: 0.55, colis_lourds: 0.6,
  frigorifique: 0.7, porte_voitures: 0.65, feeder: 0.75, pc_panamax: 0.8, pc_geant: 0.85,
  vraquier_handy: 1, vraquier_supramax: 1, vraquier_panamax: 1.05, vraquier_capesize: 1.1,
  petrolier_ancien: 1.1, petrolier_mr: 1.2, chimiquier: 1.15, petrolier_aframax: 1.25, petrolier_suezmax: 1.25,
  petrolier_vlcc: 1.3, petrolier_ulcc: 1.3, gazier: 1.3, methanier: 1.35,
};
// Ports où des intermédiaires proposent des colis discrets.
// Le milieu de chaque port louche : un nom inventé (jamais un vrai groupe), toujours le même, pour que le
// monde se souvienne de qui vous avez fâché (rancune, saisie, refus). « La Mafia » reste le service de
// coups bas loué partout (plots.js), une autre affaire.
export const GANGS = {
  colon: 'la Hermandad de las Esclusas', cartagena: 'la Cofradía de Bocachica', puerto_la_cruz: 'la Cofradía del Jaguar',
  lagos: 'la Confrérie de la Lagune', tema: 'la Bande du Brise-lames', abidjan: 'la Clique de Treichville', luanda: 'la Fraternité de l\'Île',
  djibouti: 'la Confrérie du Sel', bandar_abbas: 'la Fraternité des Dhows', karachi: 'la Confrérie de Manora', mombasa: 'la Bande du Vieux-Port',
  manille: 'la Hermandad del Galeón', veracruz: 'la Cofradía de Ulúa', alexandrie: 'la Confrérie du Phare', nampo: 'la Maison du Barrage',
  es_sider: 'la Fraternité des Sables', chittagong: 'la Bande de la Karnaphuli', novorossiysk: 'la Brigade de Tsemes',
  marseille: 'Hauts l\'un pique', // nom choisi par l'auteur du jeu
  // Le réseau de l'ombre (choix du propriétaire, 2026-12-09) : chaque port d'un pays sous embargo a son gang.
  ust_luga: 'la Confrérie du Chenal', murmansk: 'la Bande de la Kola', sabetta: 'la Meute de Yamal', vladivostok: 'la Fraternité de la Corne d\'Or',
};
export const SHADY_PORTS = ['colon', 'cartagena', 'puerto_la_cruz', 'lagos', 'tema', 'abidjan', 'luanda', 'djibouti', 'bandar_abbas', 'karachi', 'mombasa', 'manille', 'veracruz', 'alexandrie', 'nampo', 'es_sider', 'chittagong', 'novorossiysk', 'marseille',
  'ust_luga', 'murmansk', 'sabetta', 'vladivostok']; // tout port d'un pays sous embargo a son gang (réseau de l'ombre, 2026-12-09)
// Le numéro d'un navire mort (sim/deadship.js), qui efface pour de bon le tampon Embargo d'un navire.
export const DEADSHIP = {
  ports: ['karachi', 'chittagong'], // là où l'on démolit un navire, et où l'on soude un numéro
  days: 365,                        // jours entre deux numéros soudés, pour toute la compagnie
  hours: 48,                        // heures à quai pour la soudure
  dive: 48,                         // heures au-dessus d'une épave, le temps de la plongée
  off: 40,                          // milles : plus loin de l'épave (un ouragan contourné), pas de plongée
  ai: { left: 180, cash: 3, days: 6, nm: 4500 }, // l'ordinateur : jours de marquage restants, caisse (× le prix), jours perdus au plus pour une épave, milles au plus vers la soudure
};
// Le gang du port, toujours le même, au milieu d'une phrase (« aux mains de la Brigade de Tsemes ») ; « la pègre
// locale » là où aucun gang n'a de nom.
export const gangName = (port) => GANGS[port] || 'la pègre locale';
