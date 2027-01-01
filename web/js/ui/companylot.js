// Une concurrente à vendre (page 🚩, ui/rivals.js) : son quai en image (ui/companyquay.js), sa plaque à ses couleurs, son prix sur une
// étiquette, ce qui vous manque pour l'acheter. Ce qui ne dépend que de vous (tentatives, trésorerie) est dit une fois, sur votre carte.
import * as TK from '../sim/takeover.js';
import { buysLeft, buysFrom } from '../sim/pact.js';
import { levelOf, shipsOf } from '../sim/core.js';
import { LEADER_ROSTER } from '../data/leaders.js';
import { AI_STYLES } from '../data/aistyles.js';
import { PORTS } from '../data/ports.js';
import { h, money, date, dec, numMax1, pctOf, oddsText } from './dom.js';
import { tr } from '../i18n.js';
import { logoBadge } from './logos.js';
import { leaderPortrait } from './leaders.js';
import { companyFigure } from './figures.js';
import { roadPct } from '../sim/victory.js';
import { quayView } from './quays.js';

const opened = new Set(); // les enseignes ouvertes, d'un rafraîchissement à l'autre
const times = (x) => `×${x >= 10 ? Math.floor(x) : dec(Math.max(0, x), 1)}`;
// Une capsule : une barre dans son cadre, le nombre écrit dedans (propriétaire, 2027-01-01 : « progress bars need to be encapsulated »).
export const capsule = (f, text, cls = null) => h('span.road-cap', { class: cls, style: { '--f': `${Math.round(Math.max(0, Math.min(1, f)) * 100)}%` } }, [h('i'), h('b', text)]);
export const lamp = (ok, text, title) => h('span.lot-lamp', { class: ok ? 'on' : null, title }, [h('i', ok ? '✓' : '✕'), h('span', text)]);
const plate = (tag, c, right, more = {}) => h(`${tag}.lot-plate`, more, [h('span.badge-wrap', { html: logoBadge(c.logo, c.color, 26) }), h('b', { 'data-no-tr': '' }, c.name), h('span.lot-has', right)]);
export const boss = (c) => { const L = c.ai?.leader ? LEADER_ROSTER[c.ai.leader.id] : null; return c.human ? ['Joueur'] : L ? [h('b', L.name), h('span', ` « ${L.nick} »`)] : [AI_STYLES[c.ai?.style]?.name || 'Ordinateur']; };

/** Votre bourse, sur votre carte : ce qu'il faut à tout rachat, dit une fois. */
export function purse(state, me) {
  const left = buysLeft(me), cash = TK.raidCash(state, TK.alone(me)), I = me.investors;
  return h('div.lot-lamps', [
    levelOf(me) >= TK.TAKEOVER.minLevel ? null : lamp(false, `bureau de niveau ${TK.TAKEOVER.minLevel + 1}`),
    lamp(left > 0, left === Infinity ? 'tentatives libres' : left > 0 ? `${left} tentative(s) de rachat` : `tentative de rachat : dès ${buysFrom(state, me)}`, left > 0 ? null : 'Aucune tentative de rachat : promettez des rachats à vos actionnaires (Bureau → Actionnaires), et tenez la promesse.'),
    lamp(cash > 0, ['liquidités moins dettes : ', h('b', money(cash))]),
    I ? lamp(true, [h('span', 'investisseurs : '), h('b', money(I.money)), h('span', ` jusqu'au ${date(I.until, true)}`)], 'Leur argent compte dans votre taille et paie un rachat, un seul. Personne de racheté d\'ici là : ils repartent.') : null, // sim/investors.js
  ]);
}
/** Une concurrente, de haut en bas dans un cadre à ses couleurs : son quai, l'étiquette au bout d'une ficelle (le prix seul : les chances
 * au survol, et dans la fenêtre de l'offre), son enseigne, qui s'ouvre d'un clic (more), et qui la dirige. sold : comment elle est
 * sortie ; claim : la boîte d'une créance possible ou déposée, toujours visible. */
export function lotCard(app, c, { p, worth, sold, more, claim, tips = {}, onOffer, between }) {
  const { state } = app, me = state.companies[app.ui.activeCompany], T = TK.TAKEOVER, ships = shipsOf(state, c.id).length, frame = { style: { '--co': c.color } };
  if (sold) return h('div.lot.sold', frame, [h('div.lot-view', [quayView(app, c, { flag: state.companies[c.absorbed?.by] }).cv]), plate('div', c, sold)]);
  const chk = TK.canTakeover(state, me.id, c.id), barred = TK.outOfTakeovers(me), bid = TK.pendingBid(state, c.id), waiting = bid?.by === me.id ? bid : null;
  const fill = () => h('div.lot-more', [between, ...more()].filter(Boolean)), body = h('div', [opened.has(c.id) ? fill() : null]);
  const lot = h('div.lot', { ...frame, class: opened.has(c.id) ? 'unfolded' : null }, [
    h('div.lot-view', [quayView(app, c).cv, barred ? null : priceTag(state, me, c, waiting, tips.rule)]),
    plate('button', c, h('span', { title: `Valeur nette : ${money(worth)}` }, ships === 1 ? '1 navire' : `${ships} navires`), { type: 'button', 'aria-expanded': String(opened.has(c.id)), onclick: () => {
      const on = !opened.has(c.id); if (on) opened.add(c.id); else opened.delete(c.id);
      lot.classList.toggle('unfolded', on); body.replaceChildren(...(on ? [fill()] : []));
    } }),
    body,
    h('div.lot-foot', [
      c.ai?.leader ? leaderPortrait(c.ai.leader.id, 46) : companyFigure(c, 46),
      h('div.lot-boss', { title: tips.road }, [h('div', boss(c)), p ? h('div.lot-road', [h('span.vic-bar.vic-road', [h('span', { style: { width: `${roadPct(p.frac)}%` } })]), h('b', pctOf(roadPct(p.frac) / 100))]) : null]),
      ...(barred ? [] : [h('div.lot-lamps', lampsOf(state, me, c, chk)),
        waiting ? h('b.lot-made', 'Offre faite') : h('button.btn.primary', { disabled: !chk.ok, title: chk.ok ? null : chk.why, onclick: onOffer }, 'Faire une offre')]),
    ]),
    bid && !waiting ? h('div.lot-note', `Offre de ${state.companies[bid.by].name} : ses actionnaires votent le ${date(bid.until, true)}.`) : null,
    // Les trois voyants sont verts et pourtant rien n'est possible : la raison, écrite (un délai, une autre offre, un vote perdu d'avance, des investisseurs qui refusent).
    !chk.ok && !waiting && !barred && lampsOf(state, me, c, chk).every((x) => x.classList.contains('on')) ? h('div.lot-note', chk.why) : null,
    TK.dismantled(c) && !barred ? h('div.lot-warn', '⛔ Sur la liste noire : rachetée, elle est démantelée. Aucun navire ne vous rejoint.') : null,
    chk.embargo && !barred ? h('div.lot-warn', `⚠ Pays sous embargo : ${money(chk.embargo.fine)} d'amende en plus, et votre siège part à ${PORTS[chk.embargo.port].name}.`) : null,
    claim ? h('div.lot-claim', claim) : null,
  ]);
  return lot;
}
// L'étiquette : les deux bouts du prix ; une fois l'offre faite, son prix et le jour du vote.
function priceTag(state, me, c, waiting, rule) {
  const T = TK.TAKEOVER, at = (k) => TK.takeoverPrice(state, c, me, k), odd = (k) => oddsText(TK.takeoverOdds(state, me, c, k).p);
  const odds = waiting ? `chances qu'ils acceptent : ${oddsText(waiting.odds ?? 1)}` : `chances qu'ils acceptent : ${odd(T.offerMin)} à ${odd(T.offerMax)}`;
  return h('div.lot-tag', { title: [tr(odds), tr(rule)].join('\n') }, [h('div.lot-card', waiting ? [h('b', money(waiting.price)), h('span', 'vote'), h('span', date(waiting.until, true))]
    : [h('b', money(at(T.offerMin))), h('span', 'à'), h('b', money(at(T.offerMax)))])]);
}
// Ce qui vous manque pour l'acheter : la taille, une tentative, de quoi payer la plus petite offre et ses frais.
function lampsOf(state, me, c, chk) {
  const T = TK.TAKEOVER, sized = chk.ratio >= T.size, cost = TK.takeoverPrice(state, c, me, T.offerMin) + chk.fee, room = TK.raidCash(state, me, cost - chk.fee, chk.fee, { fine: chk.embargo?.fine }) >= cost + (chk.embargo?.fine || 0);
  return [lamp(sized, sized ? `${times(chk.ratio)} sa taille` : `${times(chk.ratio)} sa taille, il faut ×${numMax1(T.size)}`),
    lamp(buysLeft(me) > 0 && levelOf(me) >= T.minLevel, 'tentative'), lamp(room, 'liquidités')];
}
