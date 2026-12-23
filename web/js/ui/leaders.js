// Les dirigeants rivaux nommés (les compagnies de l'ordinateur) à l'écran : leur portrait au repos (ui/portraits.js), au
// Classement, au QG stratégique, sur les films, et leur carte d'identité (leaderLine). Quand ils parlent, c'est dans la boîte
// des conseillers (ui/advisors.js). Les dirigeants sont plus jeunes que les conseillers.
import { portraitImage } from './portraits.js';
import { h } from './dom.js';
import { crispSide } from './scale.js';
import { LEADER_ROSTER, planA } from '../data/leaders.js';
import { VICTORY_INFO } from '../sim/victory.js';

// Le portrait au repos dans son cadre de bois, à peu près `want` pixels de l'interface de côté : un multiple entier de pixels
// de l'écran par pixel du dessin (net à tous les zooms).
export function leaderPortrait(id, want = 88) {
  const img = portraitImage(id), cv = h('canvas.leader-face', { width: img.width, height: img.height, 'aria-hidden': 'true' });
  const px = crispSide(want, img.width);
  cv.style.width = `${px}px`; cv.style.height = `${px}px`;
  cv.getContext('2d').putImageData(img, 0, 0);
  return cv;
}
// Qui c'est : portrait, nom et surnom, devise, et ce qu'il vise d'ordinaire (son plan A ; il peut viser autre chose dans une
// partie donnée, et changer de cap en cours de route). Sous un siège de nouvelle partie (ui/screens.js) et sur la carte d'un
// concurrent (ui/rivals.js).
export function leaderLine(id, want = 64) {
  const L = LEADER_ROSTER[id];
  return h('div.leader-line', [
    leaderPortrait(id, want),
    h('div', [
      h('div', [h('b', L.name), h('span.muted', ` « ${L.nick} »`)]),
      h('div.small.muted', `« ${L.motto} »`),
      h('div.small', [h('span', 'Vise d\'ordinaire : '), h('b', VICTORY_INFO[planA(id)].name)]),
    ]),
  ]);
}
