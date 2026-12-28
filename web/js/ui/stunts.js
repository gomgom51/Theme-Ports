// Les exploits de « Compagnie légendaire » (sim/stunts.js) sur sa page : les trois de votre compagnie, où ils en sont et où les tenter ;
// avant le tirage, les quatre possibles. Sur la carte de chaque concurrent dans la course, les siens, et où ses équipages croisent les vôtres.
import { h, date, pctOf, tips } from './dom.js';
import { tr } from '../i18n.js';
import { PORTS } from '../data/ports.js';
import { portName } from '../sim/core.js';
import { VICTORY, VICTORY_INFO } from '../sim/victory.js';
import { STUNTS, STUNT_IDS, STUNT_INFO, stuntState, stuntOpen, stuntText, stuntsDone } from '../sim/stunts.js';
import { BRAWL, rivalDocks } from '../sim/brawl.js';

const DOCKS = 6; // ports montrés pour la bagarre ; les autres s'allument sur la carte (stuntPorts)
const bar = (f) => h('span.rec-bar', [h('span', { style: { width: `${Math.round(Math.max(0, Math.min(1, f)) * 100)}%` } })]);
const goPort = (app, p) => { app.open('port', p); app.map.centerOn(PORTS[p].lon, PORTS[p].lat, Math.max(app.map.view.scale, 4)); };
const portKey = (app, p, title, on) => h('button.chip', { type: 'button', class: on ? 'active' : null, title, onclick: () => goPort(app, p) }, portName(p));
const fightTip = () => `Chaque jour, dans un port où des équipages de deux compagnies sont à quai, une bagarre éclate ${pctOf(BRAWL.chance)} du temps. Gagne l'équipage qui a le plus de Combattants, puis le plus aguerri, puis le plus gros navire.`;

// Où en est un exploit de votre compagnie, et ce qu'il faut pour le tenter.
function progress(app, me, k) {
  const { state } = app, x = stuntState(state, me, k);
  if (x.done != null) return [h('div.small.good', `Réussi le ${date(x.done, true)}. Il reste acquis.`)];
  if (k === 'photo') return [bar(x.frac), h('div.small.muted', x.port ? `Le plus rempli : ${portName(x.port)}, ${x.n} navires sur ${x.need}.` : 'Aucun de vos navires n\'est au port.')];
  if (k === 'soleil') return [bar(x.frac), h('div.stunt-seas', x.seas.map((s) => h('span.tag', { class: s.on ? 'good' : null }, [s.on ? '✓ ' : null, h('span', s.name)])))];
  if (k === 'tour') return x.ship
    ? [bar(x.frac), h('div.small.muted', [h('b', { 'data-no-tr': '' }, x.ship.name), ' · ', h('span', `${pctOf(x.frac)} du tour, parti de ${portName(x.stops[0])}`)]), h('div.small.muted', x.stops.flatMap((p, i) => [i ? ', ' : null, h('span', portName(p))]))]
    : [h('div.small.muted', 'Aucun navire en route. Un canal, ou une escale sans livraison, et le tour recommence de là.')];
  const docks = rivalDocks(state, me.id);
  return [
    h('div.small.muted', { title: fightTip() }, docks.length ? 'Des équipages rivaux sont à quai ici (vos navires y sont déjà : en foncé) :' : 'Aucun équipage rival à quai aujourd\'hui.'),
    h('div.stunt-docks', [...docks.slice(0, DOCKS).map((d) => portKey(app, d.port, tips([d.n > 1 ? `${d.n} navires rivaux à quai.` : 'Un navire rival à quai.', d.mine > 1 ? `${d.mine} des vôtres y sont.` : d.mine ? 'Un des vôtres y est.' : null]), d.mine > 0)),
      docks.length > DOCKS ? h('span.small.muted', `et ${docks.length - DOCKS} autres, allumés sur la carte`) : null]),
  ];
}
const card = (app, me, k, drawn) => {
  const I = STUNT_INFO[k], got = me.stunts?.done[k] != null;
  return h('div.trophy-card.stunt-card', { class: got ? 'mine' : drawn ? null : 'free' }, [
    h('span.stunt-ico', I.icon),
    h('div.grow', [h('b', I.name), h('div.small.honour-goal', { title: k === 'quai' ? fightTip() : null }, I.text), ...(drawn ? progress(app, me, k) : [])]),
  ]);
};
/** Les exploits, entre la course et les records (victoryPanel). */
export function stuntsTab(app) {
  const { state } = app, me = state.companies[app.ui.activeCompany], drawn = me.stunts?.list;
  return h('div.trophies', [
    h('h3.deeds-head', drawn ? `Exploits · ${stuntsDone(me)} sur ${STUNTS.drawn}` : `Exploits · ${STUNTS.drawn} à réussir, tirés parmi ${STUNT_IDS.length}`),
    h('p.small.muted', { title: `La victoire « ${VICTORY_INFO.legend.name} » vient quand les ${Math.round(VICTORY.legendHoldDays / 30)} mois sont tenus et que vos ${STUNTS.drawn} exploits sont faits.` },
      drawn ? 'Un exploit réussi le reste, même si le compte à rebours repart de zéro. Tout le monde voit les vôtres.' : 'Le tirage a lieu quand votre compte à rebours démarre pour la première fois. Un exploit réussi le reste.'),
    h('div.trophy-grid', (drawn || STUNT_IDS).map((k) => card(app, me, k, !!drawn))),
  ]);
}
/** Sur la carte d'une compagnie dans la course : ses trois exploits (✓ : fait) ; s'il lui faut une bagarre, les ports où ses équipages
 * sont à quai avec les vôtres. */
export function stuntLine(app, c) {
  const { state } = app, me = app.ui.activeCompany;
  if (!c.stunts) return null;
  const meet = c.id !== me && stuntOpen(c, 'quai') ? rivalDocks(state, me).filter((d) => d.mine && d.who.includes(c.id)) : [];
  return [
    h('div.stunt-line', c.stunts.list.map((k) => h('span.tag', { class: c.stunts.done[k] != null ? 'good' : null, title: tips([STUNT_INFO[k].text, `${tr('Où il en est :')} ${tr(stuntText(state, c, k))}`]) },
      [c.stunts.done[k] != null ? '✓ ' : `${STUNT_INFO[k].icon} `, h('span', STUNT_INFO[k].name)]))),
    meet.length ? h('div.small.warn-text', { title: fightTip() }, ['Il lui faut une bagarre gagnée. Ses équipages sont à quai avec les vôtres : ', ...meet.flatMap((d, i) => [i ? ', ' : null, h('span', portName(d.port))]), '.']) : null,
  ];
}
/** Les ports à allumer sur la carte, page ouverte : ceux où des équipages rivaux sont à quai, tant qu'il vous faut une bagarre. */
export const stuntPorts = (state, me) => (stuntOpen(state.companies[me], 'quai') ? rivalDocks(state, me).map((d) => d.port) : null);
