// Les dirigeants rivaux nommés (les compagnies de l'ordinateur) à l'écran : leur portrait au repos (ui/portraits.js), au
// Classement, au QG stratégique, sur les films, et leur carte d'identité (leaderWords). Quand ils parlent, c'est dans la boîte
// des conseillers (ui/advisors.js). Les dirigeants sont plus jeunes que les conseillers.
import { drawFace, fitFace, portraitImage } from './portraits.js';
import { h } from './dom.js';
import { LEADER_ROSTER, planA } from '../data/leaders.js';
import { VICTORY_INFO } from '../sim/victory.js';

// Le portrait au repos dans son cadre de bois, à peu près `want` pixels de l'interface de côté ; whole : jamais le gros plan (fitFace).
export function leaderPortrait(id, want = 88, { whole = false } = {}) {
  const cv = h('canvas.leader-face', { 'aria-hidden': 'true' });
  fitFace(cv, want, { whole });
  drawFace(cv, (side) => portraitImage(id, {}, side));
  return cv;
}
// Qui c'est : nom et surnom, devise, et ce qu'il vise d'ordinaire (son plan A ; il peut viser autre chose dans une partie donnée, et
// changer de cap en cours de route). Sous les portraits d'un siège de nouvelle partie (ui/screens.js).
export function leaderWords(id) {
  const L = LEADER_ROSTER[id];
  return h('div', [
    h('div', [h('b', L.name), h('span.muted', ` « ${L.nick} »`)]),
    h('div.small.muted', `« ${L.motto} »`),
    h('div.small', [h('span', 'Vise d\'ordinaire : '), h('b', VICTORY_INFO[planA(id)].name)]),
  ]);
}
