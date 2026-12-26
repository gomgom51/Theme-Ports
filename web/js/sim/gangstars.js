// Les villes des gangs et l'étoile d'une compagnie auprès de chacun. Module feuille : la douane (bribe.js) la lit sans entrer
// dans la boucle dark.js / mafia.js / shady.js ; comment l'étoile se gagne et se perd est dans mafia.js.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { EMBARGOED, SHADY_PORTS } from '../data/sanctions.js';
import { shadowHome } from './home.js';

export const HOME_STAR = 2; // port de l'ombre : son gang vous connaît déjà
export const darkPort = (port) => !!EMBARGOED[PORTS[port]?.flag] && SHADY_PORTS.includes(port); // les gangs restent quand un embargo est levé
let darkList = null; // les ports noirs : tout port d'un pays sous embargo (réseau de l'ombre, 2026-12-09) ; lus à la demande (modules croisés)
export const darkPorts = () => (darkList ??= PORT_IDS.filter(darkPort));
// La fiche d'un gang pour une compagnie ({ lv, p: { parcel, favour, dark } }), créée au premier colis livré.
export const entryOf = (company, port) => company?.mafia?.[port] || null;
// L'étoile d'une compagnie auprès du gang de ce port : 0 s'il ne la connaît pas.
export function starAt(company, port) {
  if (!company || !darkPort(port)) return 0;
  return Math.max(entryOf(company, port)?.lv || 0, shadowHome(company, port) ? HOME_STAR : 0);
}
// Un port libéré (« Libérer un port », sim/freeport.js) : son gang en est parti pour un an ({ t, until, by }), ou null. D'ici là, ni
// colis, ni lots volés, ni papiers réécrits chez lui, pour personne ; les quatre pays sous embargo ne se libèrent pas.
export const freedAt = (state, port) => { const g = state.gangsOut?.[port]; return g && g.until > state.t ? g : null; };
export const gangHere = (state, port) => SHADY_PORTS.includes(port) && !freedAt(state, port);
// Ses étoiles d'argent, toutes villes de gang additionnées (sim/lowrespect.js : la réputation de l'ombre).
export const silverStars = (company) => darkPorts().reduce((n, p) => n + starAt(company, p), 0);
