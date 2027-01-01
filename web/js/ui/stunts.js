// Les exploits de « Compagnie légendaire » (sim/stunts.js) sur sa page : les trois de votre compagnie, où ils en sont et où les tenter ;
// avant le tirage, les quatre possibles. Sur la carte de chaque concurrent dans la course, les siens, et où ses équipages croisent les vôtres.
import { h, date, pctOf, tips } from './dom.js';
import { capsule } from './companylot.js';
import { stuntPicture } from './stuntart.js';
import { tr } from '../i18n.js';
import { PORTS } from '../data/ports.js';
import { portName } from '../sim/core.js';
import { VICTORY, VICTORY_INFO } from '../sim/victory.js';
import { STUNTS, STUNT_IDS, STUNT_INFO, stuntState, stuntOpen, stuntText, stuntsDone } from '../sim/stunts.js';
import { BRAWL, rivalDocks } from '../sim/brawl.js';

const DOCKS = 3; // ports montrés pour la bagarre ; les autres s'allument sur la carte (stuntPorts)
const goPort = (app, p) => { app.open('port', p); app.map.centerOn(PORTS[p].lon, PORTS[p].lat, Math.max(app.map.view.scale, 4)); };
const fightTip = () => `Chaque jour, dans un port où des équipages de deux compagnies sont à quai, une bagarre éclate ${pctOf(BRAWL.chance)} du temps. Gagne l'équipage qui a le plus de Combattants, puis le plus aguerri, puis le plus gros navire.`;
// Le but en quelques mots ; la règle entière au survol (STUNT_INFO.text).
const GOAL = {
  photo: () => `${STUNTS.photo} navires dans le même port`,
  soleil: () => 'Un navire dans les six mers, le même jour',
  tour: () => 'Une cargaison livrée à chaque escale',
  quai: () => 'Un équipage gagne une bagarre',
};
// Où en est un exploit de votre compagnie : sa capsule ; pour la bagarre, les ports où des équipages rivaux sont à quai (en bleu : vous y êtes).
function progress(app, me, k, x) {
  if (k === 'photo') return capsule(x.frac, x.port ? `${x.n} / ${x.need} · ${portName(x.port)}` : `0 / ${x.need}`);
  if (k === 'soleil') return capsule(x.frac, `${x.n} / ${x.need} mers`);
  if (k === 'tour') return x.ship ? capsule(x.frac, [pctOf(x.frac), ' · ', h('span', { 'data-no-tr': '' }, x.ship.name)]) : capsule(0, 'pas commencé');
  const docks = rivalDocks(app.state, me.id);
  return docks.length ? h('div.stunt-docks', docks.slice(0, DOCKS).map((d) => h('button.chip', { type: 'button', class: d.mine > 0 ? 'active' : null, onclick: () => goPort(app, d.port),
    title: tips([d.n > 1 ? `${d.n} navires rivaux à quai.` : 'Un navire rival à quai.', d.mine > 1 ? `${d.mine} des vôtres y sont.` : d.mine ? 'Un des vôtres y est.' : null]) }, portName(d.port))))
    : h('div.small', 'Aucun équipage rival à quai aujourd\'hui.');
}
const more = (k, x) => (k === 'quai' ? fightTip() : k === 'soleil' ? x.seas.map((s) => `${s.on ? '✓' : '○'} ${tr(s.name)}`).join('\n') : k === 'tour' ? (x.ship ? x.stops.map((p) => portName(p)).join(', ') : 'Un canal, ou une escale sans livraison, et le tour recommence de là.') : null);
/** Les exploits, dans votre cadre (ui/roadlot.js legendRoad ; propriétaire, 2027-01-01 : « the stunt part feels a bit left behind ») : une image
 * chacun, qui montre où vous en êtes (ui/stuntart.js). Avant le tirage, les quatre possibles. */
export function stuntsBoard(app, me) {
  const drawn = me.stunts?.list, months = Math.round(VICTORY.legendHoldDays / 30);
  return h('div.stunt-board', [
    h('h3', { title: tips([`La victoire « ${VICTORY_INFO.legend.name} » vient quand les ${months} mois sont tenus et que vos ${STUNTS.drawn} exploits sont faits.`, 'Un exploit réussi le reste, même si le compte à rebours repart de zéro. Tout le monde voit les vôtres.']) },
      drawn ? `Exploits · ${stuntsDone(me)} sur ${STUNTS.drawn}` : `Exploits · ${STUNTS.drawn} de ces ${STUNT_IDS.length}, tirés quand vos ${months} mois démarrent`),
    h('div.stunt-row', (drawn || STUNT_IDS).map((k) => {
      const x = stuntState(app.state, me, k), I = STUNT_INFO[k], won = x.done != null;
      return h('div.stunt-tile', { class: won ? 'won' : null, title: tips([I.text, won ? null : more(k, x)]) }, [
        h('div.stunt-pic', [stuntPicture(app, me, k), won ? h('span.stunt-stamp', ['✓ ', h('span', date(x.done, true))]) : null]),
        h('b', I.name), h('span.stunt-goal', GOAL[k]()), won || !drawn ? null : progress(app, me, k, x)]);
    })),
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
