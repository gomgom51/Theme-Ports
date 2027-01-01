// Le haut de la fenêtre de l'été (ui/challenge.js, doc 19) : « La course » (choix du propriétaire, 2027-01-01). L'hôte et sa phrase, puis
// le classement en mer : une plaque par compagnie, son navire (ou ceux du défi) d'autant plus près du trident qu'elle est bien placée, et
// les jours qui restent dans l'eau qui reste. Dessous, la règle et le prix. Le dessin : ui/tridentrace.js ; les comptes : ui/summerrank.js.
import { LEADER_ROSTER } from '../data/leaders.js';
import { SHIP_TYPES } from '../data/ships.js';
import { TRIDENT_GAMES, TRIDENT_HOSTS } from '../data/trident.js';
import { TRIDENT_PRESS } from '../data/tridentpress.js';
import { newShipPrice } from '../sim/economy.js';
import { tridentRows } from '../sim/trident.js';
import { enteredShips } from '../sim/trident/enter.js';
import { alive } from '../sim/trident/kit.js';
import { tenth } from '../sim/trident/prizes.js';
import { shipById } from '../sim/core.js';
import { advisorPortrait } from './advisors.js';
import { rim, sail } from './bigfilm.js';
import { h, money, tips } from './dom.js';
import { companyFigure } from './figures.js';
import { leaderPortrait } from './leaders.js';
import { absent, detail, has, ranked, score } from './summerrank.js';
import { PX, raceScene } from './tridentrace.js';
import { bigPhone, bottle, globe, key, sack, stand } from './tridentgifts.js';
import { yearShip } from './tridentgala.js';

const D = 24, px = (n) => `${n * PX}px`;
export const daysLeft = (state, t) => Math.max(0, Math.ceil((t - state.t) / D));

// ---------- Où est chacun ----------
// Les jeux sans ordre avant la fin : une promesse scellée, des fouilles et des noms qui ne disent pas qui gagne. Ceux qui y jouent voguent de front.
const ABREAST = { promise: () => true, crate: (r) => r.v > 0, paint: (r) => r.v > 0 || r.sealed };
// Les fanions d'un navire : ce qui se compte un par un.
const PENNANTS = { ninety: (r) => r.v, ten: (r) => r.v, cities: (r) => r.v, whales: (r) => r.v, light: (r) => r.n, dance: (r) => r.n };
// Les navires qui courent pour cette compagnie : ceux du défi quand il en demande un, sinon son plus grand.
function racers(state, now, c) {
  const X = now.data, one = { bottle: () => X.ship[c.id], makeover: () => X.pick[c.id]?.ship, cargo: () => X.load[c.id]?.ship }[now.game], own = one ? [shipById(state, one())].filter((s) => s?.owner === c.id) : enteredShips(state, now, c.id);
  if (now.game === 'race' && X.boats[c.id]) return [{ c, ship: { type: 'voilier' } }];
  return own.length ? own.map((ship) => ({ c, ship })) : [{ c, ship: null }];
}
function lanes(state, now, cid) {
  const rows = tridentRows(state, now), open = !now.closed && !now.won, free = open ? ABREAST[now.game] : null, top = Math.max(0, ...rows.map((r) => r.v || 0)) || 1, bag = now.game === 'brief' && open ? now.data.holder : null;
  const list = rows.map((r, i) => {
    const ids = r.all || [r.cid], won = now.won && has(r, now.won.cid), place = ranked(now, r) && !free;
    return { ids, r, bag, me: ids.includes(cid), place: place ? i + 1 : now.game === 'promise' && !now.closed ? '✉' : '–', n: PENNANTS[now.game]?.(r) || 0, ships: ids.length > 1 ? ids.map((id) => ({ c: state.companies[id], ship: null })) : racers(state, now, state.companies[r.cid]),
      k: free ? +free(r) : won ? 1 : r.gone || now.game === 'promise' && !r.ok ? 0 : Math.max(0, r.v || 0) / top, at: now.game === 'race' ? r.v / Math.max(1, r.v + r.left) : null };
  });
  const out = alive(state).filter((c) => !rows.some((r) => has(r, c.id))).map((c) => ({ ids: [c.id], r: null, me: c.id === cid, place: '–', n: 0, k: 0, ships: racers(state, now, c) }));
  return [...list, ...out].map((x) => ({ ...x, c: state.companies[x.ids[0]] }));
}

// ---------- Les plaques ----------
const face = (c) => (LEADER_ROSTER[c.ai?.leader?.id] ? leaderPortrait(c.ai.leader.id, 54) : companyFigure(c, 54));
// Ce qui s'écrit sous le compte ; le reste (ce qu'il y a en réserve…) est au survol.
const SHOWN = new Set(['race', 'cargo', 'promise', 'pairs']);
function plate(state, now, x) {
  const more = x.r && detail(now, x.r), seen = more && SHOWN.has(now.game), team = x.ids.length > 1, count = x.r ? score(now, x.r, x.me) : absent(now);
  return h('div.tw-plate', { class: `${x.me ? 'me' : ''} ${team ? 'team' : ''}`, title: tips([seen ? null : more, TRIDENT_GAMES[now.game].tie || null]), style: { '--co': x.c.color, top: px(x.y - 44) } }, [
    h('i', x.place), ...x.ids.map((id) => face(state.companies[id])),
    h('span', [...x.ids.map((id) => h('b', { 'data-no-tr': '', 'data-no-name': '' }, state.companies[id].name)), team && seen ? h('small', [h('span', count), ' ', h('span', more)]) : h('small', count), seen && !team ? h('small.more', more) : null])]);
}

// ---------- Le prix ----------
// L'objet du prix, déjà dessiné pour la soirée de septembre (ui/tridentgifts.js, ui/tridentgala.js).
const GIFT = {
  petruta: (g) => key(g, 38, 78, 74, 0, { tag: false }), max: (g) => sack(g, 42, 80, 26, 0), grace: (g) => { stand(g, 42, 40, 30, 78); globe(g, 42, 40, 28, 300); }, viktor: (g) => { g.save(); g.scale(0.5, 0.5); bigPhone(g, 90, 130, 2); g.restore(); },
  augustin: (g) => bottle(g, 40, 62, 74, 0), leo: (g, ship) => { const v = yearShip(ship, 80, { name: null }); sail(g, v, 82, 62, { img: rim(v.img, v.key, '#ffe0a8') }); },
};
function prizeEl(state, now) {
  const H = TRIDENT_HOSTS[now.host], T = now.ship && SHIP_TYPES[now.ship.type], cash = T ? tenth(state) - newShipPrice(state, now.ship.type) : 0; // le complément en argent, au cours du jour
  const cv = h('canvas', { width: 84, height: 84 }), g = cv.getContext('2d'); g.imageSmoothingEnabled = false; GIFT[now.host]?.(g, now.ship);
  return h('div.tw-win', { title: T ? null : H.what }, [cv, h('span', [h('small', 'À gagner'), h('b', H.prize), T ? h('small', cash >= 1e5 ? `Le ${now.ship.name}, ${T.name.toLowerCase()} neuf, et environ ${money(cash)}.` : `Le ${now.ship.name}, ${T.name.toLowerCase()} neuf.`) : null])]);
}
// Ce que dit l'hôte. Au grenier, Grace suit ce qui se passe : l'annonce, puis le grenier plein, puis ses mots du journal.
const hostSays = (now, G) => (now.game !== 'granary' ? G.say : now.closed ? TRIDENT_PRESS.granary[now.won ? 'won' : 'none'].words : now.data.full != null ? G.full : G.say);

export function summerStage(app, now, cid) {
  const { state } = app, H = TRIDENT_HOSTS[now.host], G = TRIDENT_GAMES[now.game], f = now.closed ? 1 : Math.max(0.02, Math.min(1, (state.t - now.t0) / (now.end - now.t0))), rows = lanes(state, now, cid), won = now.closed || !!now.won, alone = !won && !ABREAST[now.game] && rows[0]?.k > 0;
  const S = raceScene(state, { host: now.host, rows, f, buoys: alone }), lead = S.ships[0], n = daysLeft(state, now.end);
  return h('div.tw-scene', { style: { '--host': H.color } }, [S.cv,
    h('div.tw-sea', { style: { height: px(S.sea + 6) } }, [
      h('div.tw-host', [advisorPortrait(now.host, 150)]),
      h('div.tw-say.tri-say', h('p', [h('b', { 'data-no-tr': '' }, H.name), h('span', hostSays(now, G))])),
      ...S.ships.map((x) => plate(state, now, x)),
      won || !lead ? null : h('div.tw-left', { style: { left: px((Math.min(lead.x, S.X1 - 20) + S.X1 + 66) / 2), top: px(lead.y - 36) } }, [h('b', String(n)), h('span', n > 1 ? 'jours restants' : 'jour restant')]),
    ]),
    h('div.tw-signs', [
      h('div.tw-title', { title: now.closed ? null : 'Ne pas jouer ne coûte rien.' }, [h('small', `Le Trident des Sept Mers ${now.year}`), h('b', G.name), h('p', G.win), h('p.soft', G.rule || G.limit)]),
      prizeEl(state, now),
    ]),
  ]);
}
