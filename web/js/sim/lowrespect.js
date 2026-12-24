// Une mauvaise réputation coûte au négoce honnête (choix du propriétaire 2026-12-24 : « give huge debuffs to players that have
// low respect. Let's make sure that legal trade is not interesting if you have low respect (illegal trade doesnt care) »).
// Sous LOW_RESPECT.from de réputation ★ (la plus basse des deux notes), les acheteurs paient perPoint de moins par point
// manquant, appel d'offres compris. Seulement une marchandise achetée ET vendue dans des ports sans embargo : le commerce de
// l'ombre, les lots louches et les contrats n'y perdent rien.
// La sortie de l'ombre (« Shadow should have a way out, provided they play their path », puis « What if we just counted the sum
// of their silver stars (after all, it's their own reputation system) ») : chaque étoile d'argent (✮, toutes villes de gang
// additionnées) compte pour perStar points de réputation aux yeux des acheteurs, dans tous les ports. L'histoire (« I'm tempted
// to say A, but we need something to explain it ») : les gangs prêtent leurs sociétés-écrans, qui signent les papiers ; l'acheteur
// de Shanghai lit un autre nom.
// Vaut pour toutes les compagnies. Dit avant d'acheter (règle n° 1, ui/lowrespect.js).
import { PORTS } from '../data/ports.js';
import { embargoOn } from '../data/sanctions.js';
import { standing } from './core.js';
import { silverStars } from './gangstars.js';

export const LOW_RESPECT = { from: 40, perPoint: 0.005, perStar: 3 };

// Ce qu'une compagnie perd aujourd'hui sur une vente honnête : { rep (arrondie vers le bas, comme à l'écran), stars, worth (ce
// que valent ses étoiles), k (part du prix perdue, 0 quand les étoiles suffisent) } ; null à partir de LOW_RESPECT.from.
export function lowRespect(company) {
  if (!company) return null;
  const { confidence, virtue } = standing(company), rep = Math.floor(Math.min(confidence, virtue));
  if (rep >= LOW_RESPECT.from) return null;
  const stars = silverStars(company), worth = stars * LOW_RESPECT.perStar;
  return { rep, stars, worth, k: Math.max(0, LOW_RESPECT.from - rep - worth) * LOW_RESPECT.perPoint };
}
// Le négoce honnête : deux ports sans embargo (levé : le port est redevenu honnête). from absent : seul le port de vente compte.
const honest = (port) => !embargoOn(PORTS[port]?.flag);
export const honestTrade = (from, to) => honest(from) && honest(to);
// La part du prix perdue sur une vente de from à to (0 : rien).
export const respectCut = (company, from, to) => (honestTrade(from, to) ? lowRespect(company)?.k || 0 : 0);
