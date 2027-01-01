// L'édition spéciale du « Perroquet bourré » : elle paraît d'elle-même le jour où le défi de l'été est joué (sim/trident.js, note
// 'closed'). Le vainqueur en une, le classement final, un mot de l'hôte, le rendez-vous du 15 septembre et une brève. Les textes :
// data/tridentpress.js ; le titre, la date et l'image viennent du journal (ui/newspaper.js), le classement de ui/summerrank.js.
import { TRIDENT_GAMES, TRIDENT_HOSTS } from '../data/trident.js';
import { TRIDENT_PRESS } from '../data/tridentpress.js';
import { namesOf, tridentNow } from '../sim/trident.js';
import { advisorPortrait } from './advisors.js';
import { h, dialog } from './dom.js';
import { animationsOn } from './motion.js';
import { dateLine, mastTitle, tridentPicture } from './newspaper.js';
import { rankingEl } from './summerrank.js';

export async function specialEdition(app) {
  const { state } = app, now = tridentNow(state), me = app.ui.activeCompany;
  if (!now?.told) return; // chargée après la soirée : l'édition est passée
  const H = TRIDENT_HOSTS[now.host], w = now.won && state.companies[now.won.cid], team = now.won?.all?.length > 1 ? now.won.all : null, P = TRIDENT_PRESS[now.game][w ? 'won' : 'none'];
  const col = (title, kids) => h('section.np-col', [h('h3', title), ...kids]);
  const sheet = h('div.np-sheet', { class: animationsOn() ? 'spin' : '' }, [
    h('div.np-mast', [mastTitle(), dateLine(state.t, h('b.np-special', 'Édition spéciale'))]),
    h('div.np-page', [
      h('h2', P.bare && !now.data.got ? P.bare : P.head),
      h('p.np-sub', team ? (team.includes(me) ? `Votre équipe remporte ${H.of}` : `${namesOf(state, team)} remportent ${H.of}`) : w ? (w.id === me ? `Votre compagnie remporte ${H.of}` : `${w.name} remporte ${H.of}`) : `${H.name} garde son trident`),
      h('div.np-story.tri-paper', [h('figure', [tridentPicture(now.host)]), h('div', [h('h3', 'Classement final'), rankingEl(state, now, me)])]),
      h('div.np-cols', [
        col(`${H.name} a la parole`, [h('div.np-words', [advisorPortrait(now.host, 84), h('p', `« ${P.words} »`)])]),
        col('La cérémonie', [h('p', 'Le 15 septembre, dans la baie : le trident, son prix, et l\'hôte de l\'été prochain.')]),
        col('En bref', [h('p', P.brief), h('p.np-none', `« ${TRIDENT_GAMES[now.game].name} »`)]),
      ]),
    ]),
  ]);
  await dialog({ title: null, body: sheet, cls: 'np-dialog', shake: false, buttons: [{ label: 'Fermer', value: null, kind: 'shut' }] });
}
