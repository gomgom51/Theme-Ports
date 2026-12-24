// Illustrations des navires, générées à partir du modèle : le pixel art de pixelship.js (style fin ou en
// gros pixels, au choix du joueur). L'âge et l'état ne changent jamais les couleurs : ils se voient à la
// rouille, aux rayures, aux bosses, à la peinture arrachée, aux trous et à la suie.
import { SHIP_TYPES } from '../data/ships.js';
import { pixelShipMarkup } from './pixelship.js';
import { artKey } from './futureships.js';
import './shipbow.js'; // la vue de l'avant (view: 'bow'), enregistrée auprès de pixelship.js
import { hasCargo } from '../sim/core.js';

// Usure de 0 (neuf) à 1 (épave) : l'état pèse plus que l'âge.
export function wearOf(typeId, condition = 100, age = 0) {
  const life = SHIP_TYPES[typeId]?.life || 25;
  return Math.max(0, Math.min(1, ((100 - condition) / 100) * 0.85 + (age / life) * 0.4));
}

/**
 * Illustration d'un navire, en pixel art (pixelship.js) dans le style choisi par le joueur.
 * opts : condition, age (années), color et logo (compagnie : cheminée), name, laden, seed,
 *        gen et buildOpts (génération et options d'un navire neuf : dessin de demain, futureships.js),
 *        look (son allure parmi celles du modèle, data/ships.js SHIP_LOOKS),
 *        title (texte lu par les lecteurs d'écran), sky (false : pas de ciel, vignettes),
 *        slot ('big' : grand cadre animé ; 'hero', 'card', 'thumb' : fixes),
 *        view ('bow' : vu de l'avant, à quai si docked, en mer sinon ; shipbow.js).
 */
export function shipMarkup(typeId, opts = {}) {
  const { condition = 100, age = 0 } = opts;
  return pixelShipMarkup(artKey(typeId, opts.gen, opts.buildOpts, opts.look, opts.paint), { ...opts, wear: wearOf(typeId, condition, age), dmg: (100 - condition) / 100 });
}

// Un navire du jeu. Vu de l'avant (extra.view 'bow', en tête des onglets Désarmé et Chantier), il est amarré au quai
// tant qu'il n'est pas en mer : l'image suit toujours son état.
export function artForShip(state, ship, extra = {}) {
  const c = state.companies[ship.owner];
  const age = (state.t - ship.builtT) / (24 * 365);
  return shipMarkup(ship.type, { condition: ship.condition, age, color: c.color, logo: c.logo, name: ship.name, laden: hasCargo(ship), seed: ship.id + ship.name, gen: ship.gen, buildOpts: ship.opts, look: ship.look, paint: ship.paint, docked: ship.status !== 'sea', ...extra });
}
