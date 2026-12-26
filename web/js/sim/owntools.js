// « Pour votre propre victoire » : la seconde rangée du QG stratégique (idée du propriétaire 2026-12-25 : « i think everyone
// should have a tool that costs resources to help »). Un outil par chemin de victoire, ouvert à tous les joueurs :
//  - Seul maître à bord : forcer une vente (sim/forcedsale.js), à son prix à lui ;
//  - La plus respectée : libérer un port (sim/freeport.js) ;
//  - Compagnie légendaire : rouvrir un record (sim/reopen.js) ;
//  - La flotte fantôme : les coups de la famille (sim/family.js), à leurs prix à eux.
// Ici, ce que partagent les deux nouveaux (nombres approuvés par le propriétaire le 2026-12-26, « yes it works » ; pas encore
// mesurés) : le même prix, le même niveau de bureau, une fois par an chacun, jamais depuis la liste noire.
import { HOURS_PER_DAY, formatDate } from './util.js';
import { netWorth, levelOf } from './core.js';
import { TAKEOVER } from './takeover.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { money } from './format.js';

export const OWN = {
  share: 0.05,  // le prix : 5 % de la valeur de votre compagnie
  every: 365,   // chaque outil : une fois par an
};
export const ownPrice = (state, c) => Math.max(10000, Math.round((OWN.share * netWorth(state, c.id)) / 10000) * 10000);
// Le jour où cette compagnie peut reprendre cet outil (company.toolT, par outil).
export const ownNext = (c, tool) => c.toolT?.[tool] ?? 0;
export const ownUsed = (state, c, tool) => { (c.toolT ??= {})[tool] = state.t + OWN.every * HOURS_PER_DAY; };
// Pourquoi cette compagnie ne peut pas s'en servir aujourd'hui, quel que soit le port ou le record (null : elle peut).
export function ownWhy(state, c, tool) {
  if (c.blacklisted) return 'Sur la liste noire, personne ne vous aiderait : cet outil vous est fermé.';
  if (levelOf(c) < TAKEOVER.minLevel) return `S'ouvre au niveau ${TAKEOVER.minLevel + 1} (${OFFICE_TIERS[TAKEOVER.minLevel].name.toLowerCase()}).`;
  if (ownNext(c, tool) > state.t) return `Une fois par an : de nouveau le ${formatDate(ownNext(c, tool), true)}.`;
  if (c.cash < ownPrice(state, c)) return `Il faut ${money(ownPrice(state, c))} en caisse.`;
  return null;
}
