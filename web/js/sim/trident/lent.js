// Un navire prêté pour l'été (ship.lent = { by: l'hôte, until }) : il travaille pour la compagnie, mais ne lui appartient pas. Il ne
// vaut rien dans ses comptes (economy.shipValue), ne compte ni dans la flotte ni dans ses frais (core.ownShips), ne se vend pas, ne
// se rachète pas, et garde l'équipage et l'équipement avec lesquels il est arrivé. Le dernier jour passé, il ne prend plus rien
// (pact.js heldWhy) et repart dès que ses cales sont vides.
import { news, removeShip } from '../core.js';
import { saleFree } from '../pact.js';

// Chaque jour : les navires dont le prêt est fini repartent, un par un, dès qu'ils sont libres.
export function lentDaily(state, ctx) {
  for (const s of state.ships.filter((x) => x.lent && state.t >= x.lent.until)) {
    if (!saleFree(s) || s.dark || s.contraband) continue;
    removeShip(state, ctx, s, 'rendu');
    const c = state.companies[s.owner];
    if (c?.human) news(state, `Le ${s.name} repart chez son propriétaire.`, { company: c.id, kind: 'fleet' });
  }
}
