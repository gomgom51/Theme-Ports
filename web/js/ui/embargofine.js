// L'amende d'embargo en jeu, au survol du tampon d'un navire et de chaque ⚖ d'une affaire (choix du propriétaire 2027-01-02 : une
// carte plutôt qu'un texte) : la somme en grand, le risque, les pavillons des pays qui contrôlent, et jusqu'à quand.
import { ENFORCING } from '../data/sanctions.js';
import { councilOn } from '../sim/order.js';
import { SANCTION, isEmbargoed, markedValue, sanctionFine, sanctionK, sanctionPreview, taintActive, taintEnd } from '../sim/shady.js';
import { date, h, money, pctOf } from './dom.js';
import { flagEl } from './flags.js';

const sum = (v, under, cls = '') => h('div.fine-sum', { class: cls }, [h('b', money(v)), h('small', under)]);

// Ce qu'un contrat ajoute à la valeur marquée : son fret, compté au chargement et à la livraison (deux fois entre deux pays sous embargo).
export const contractMark = (c) => c.pay * Math.max(1, isEmbargoed(c.from) + isEmbargoed(c.to));

// value : ce que l'affaire ajoute à la valeur marquée (0 : le navire tel qu'il est). Rend le title (lecteurs d'écran) et la carte
// (ui/tooltip.js tipCard).
export function embargoFine(state, ship, value = 0) {
  const taint = taintActive(state, ship), company = state.companies[ship.owner], k = sanctionK(company), { fine, odds } = sanctionPreview(state, ship, value);
  const now = taint && value ? sanctionFine(company, taint) : fine;
  const why = fine >= SANCTION.max * k ? 'le maximum' : fine <= SANCTION.min * k ? 'le minimum' : `${pctOf(SANCTION.share * k)} des ${money(markedValue(state, ship) + value)} sous embargo`;
  const card = () => h('div.fine-card', [
    h('div.fine-head', [h('span.fine-icon', { 'aria-hidden': 'true' }, '⚖'), h('div', [
      h('strong', 'Amende en cas de contrôle'),
      h('div.fine-sums', now < fine ? [sum(now, 'aujourd\'hui', 'past'), h('span.fine-to', '→'), sum(fine, 'avec cette affaire')] : [sum(fine, why)]),
    ])]),
    h('div.fine-body', [
      h('div', [h('b', pctOf(odds)), ' ', h('span', 'de risque à chaque escale ici :')]),
      h('div.fine-flags', [...ENFORCING].map((f) => flagEl(f))),
      councilOn(state, 'patrouilles') ? h('div.fine-all', `Et dans tous les ports jusqu'au ${date(state.council.m.end, true)} (Conseil maritime)`) : null,
    ]),
    h('div.fine-foot', value || !taint ? 'Pendant un an' : `Jusqu'au ${date(taintEnd(taint), true)}`),
  ]);
  return { title: `Amende en cas de contrôle : ${money(fine)}`, card };
}
