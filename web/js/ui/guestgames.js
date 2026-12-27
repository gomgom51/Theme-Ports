// Les jeux de l'hôte de passage à l'écran (doc 19, sim/trident/known.js, habit.js, wait.js). L'été, rien n'explique ces jeux : l'hôte
// qui devait parler, la phrase, et ce que tout le monde peut voir (une enveloppe scellée, le port et ceux qui y attendent). Le
// classement se lit la nuit de septembre (ui/challenge.js nightCard).
import { GOODS } from '../data/goods.js';
import { say } from '../data/guest.js';
import { TRIDENT_GAMES, TRIDENT_HOSTS } from '../data/trident.js';
import { waiting, waitPort } from '../sim/trident/wait.js';
import { landName } from '../sim/trident/habit.js';
import { hasCargo, portName } from '../sim/core.js';
import { num } from '../sim/format.js';
import { advisorPortrait } from './advisors.js';
import { badge, leaveTo, portButton } from './summerkit.js';
import { h } from './dom.js';

const sinceText = (days) => (days > 1 ? say('since', num(days)) : days ? say('since1') : say('since0'));

// Le classement du 15 septembre, une ligne par compagnie (ui/challenge.js score, detail).
export const GUEST = {
  known: { score: (r) => (r.good ? GOODS[r.good].name : say('noPapers')), detail: (now, r) => `${portName(r.from)} → ${portName(r.to)}`, absent: say('nothing') },
  habit: { score: (r) => say('envIn', landName(r.land)), detail: (now, r) => (r.ok ? say('envShare', num(Math.round((1 - r.v) * 100))) : say('envFew')), absent: say('nothing'), ranked: (r) => r.ok },
  wait: {
    ranked: (r) => r.ok,
    score: (r) => sinceText(r.days), detail: (now, r) => r.name, absent: say('nothing'),
    // Sur la page d'un navire à quai dans ce port : ce qu'il attend ne se dit pas.
    ship(app, now, ship) {
      if (ship.status !== 'port' || ship.port !== waitPort(app.state)) return null;
      const since = now.data.since[ship.id];
      return h('div.tri-line', ['🔱 ', h('span', hasCargo(ship) ? say('full') : sinceText(since == null ? 0 : Math.floor((app.state.t - since) / 24)))]);
    },
  },
};

const nights = (x, state) => Math.floor((state.t - x.since) / 24);
// La fenêtre de l'été (ui/challenge.js challengeDialog). when : l'étiquette des jours qui restent. first : l'hôte n'a pas fini sa phrase.
export function guestWindow(app, now, when, first = false) {
  const { state } = app, cid = app.ui.activeCompany, H = TRIDENT_HOSTS[now.stead];
  const top = h('div.tri-top', [advisorPortrait(now.stead, 132), h('div.tri-say', [h('span.tri-who', { 'data-no-tr': '' }, H.name), h('p', `« ${say(first ? 'begin' : 'again')} »`)]), h('div.tri-side', first ? [] : [when])]);
  if (first) return [top];
  const more = { known: () => [], habit: () => [h('p.tri-envelope', say('envelope'))],
    wait() {
      const port = waitPort(state), list = port ? waiting(state, now) : [];
      if (!port) return [h('p', say('gone'))];
      return [h('p', [portButton(app, now.data.port, say('before', portName(port)))]), h('h3', say('waiting')),
        ...(list.length ? list.map((x) => h('div.tri-row.tri-still', { class: x.cid === cid ? 'on' : '' }, [badge(state.companies[x.cid], 26), h('div.tri-row-main', [h('button.tri-port', { onclick: () => leaveTo(app, 'ship', x.ship) }, h('b', { 'data-no-tr': '' }, x.name)), h('span.small.muted', sinceText(nights(x, state)))])])) : [h('p.muted.small', say('nobody'))])];
    } }[now.game]();
  return [top, h('p.tri-dark', TRIDENT_GAMES[now.game].say), ...more, h('p.muted.small', say('free'))];
}
// La carte des opportunités (ui/challenge.js challengeCard).
export const guestCard = (now, open, left) => ({
  head: [h('span.opp-icon', '🔱'), h('b', TRIDENT_GAMES[now.game].name)], sum: '?', sub: null, shut: null,
  reasons: [{ s: '…', text: TRIDENT_GAMES[now.game].say }], facts: `Encore ${left} j`,
  actions: [h('button.btn.small.primary', { type: 'button', onclick: open }, 'Voir')],
  more: [h('b', `Le Trident des Sept Mers ${now.year}`), h('div', say('free'))],
});
