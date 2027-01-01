// L'appel à Viktor Grom (sim/viktorcall.js) sur la carte du départ : une rangée sous les risques, seulement quand ce voyage peut
// vraiment être arrêté ; la touche ouvre son marché (le marin, l'argent, le cap moral), et sa réponse prend la place de la rangée.
// Il ne dit rien avant d'être payé (choix du propriétaire 2026-12-31 : « he's not the free advisor of everyone »). Viktor parle comme
// partout (docs/lore/advisors.md) : froid, sec, sans point d'exclamation.
import { VIKTOR_CALL, ringViktor, viktorQuote } from '../sim/viktorcall.js';
import { portName } from '../sim/core.js';
import { SKILLS, XP_STEPS, pointsEarned } from '../sim/crew.js';
import { canCaptain, canLine } from '../sim/orders.js';
import { ORDER } from '../sim/order.js';
import { dialog, h, money, pctOf } from './dom.js';
import { advisorPortrait } from './advisors.js';
import { jettisonDialog } from './plots.js';

// Ce qu'il dit : le danger, où, et quoi faire. guards : des gardes sont déjà pris pour ce voyage.
const SAYS = {
  parcel: (p) => `La douane de ${p}. Ils trouveront le colis. Jetez-le, ou oubliez ${p}.`,
  patrol: () => 'Les garde-côtes, en mer. Ils trouveront le colis. Jetez-le, ou changez de route.',
  dark: (p) => `La douane de ${p}. Ils ouvriront la cale. N'y allez pas cette fois.`,
  mark: (p) => `À ${p}, on lira votre tampon d'embargo. Il y a des quais où personne ne lit.`,
  papers: (p) => `À ${p}, on retrouvera l'ancien nom du navire. Ailleurs, on a la mémoire plus courte.`,
  gang: (p) => `Le gang de ${p} n'a rien oublié. Il prendra le navire. Allez ailleurs.`,
  held: (p) => `Les inspecteurs de ${p} garderont le navire. Ils s'attachent vite. Réparez-le avant, ou allez ailleurs.`,
  hull: (p) => `À ${p}, on contrôlera cette vieille coque. Il y a des quais moins curieux.`,
  cert: (p) => `À ${p}, on verra que le certificat est faux. Ailleurs, on ne regarde que la signature.`,
  pirates: (p, guards) => (guards ? 'Des pirates sur la route. Vos gardes ne feront pas le poids. Changez de cap.' : 'Des pirates sur la route. Ils vont nous aborder. Renforcez votre équipage, ou évitez cette route.'), // mots du propriétaire (2027-01-01)
};
const CLEAR = (p) => `Personne ne vous attend à ${p}. Partez. Et vous ne m'avez jamais appelé.`;
const oneIn = () => Math.round(1 / (1 - VIKTOR_CALL.right));

// La rangée, sa réponse, ou null quand il n'a rien à dire. trip : { route, speed, seaDays }.
export function viktorBlock(app, ship, to, trip) {
  const { state } = app, q = viktorQuote(state, ship, to, trip), port = portName(to);
  if (!q) return null;
  if (q.call) {
    const { who } = q.call.say;
    return h('div.max-call', [advisorPortrait('viktor', 66), h('div.grow', [
      h('span.tag', { class: who ? 'bad' : 'good' }, who ? 'On vous attend' : 'Voie libre'),
      h('p.max-say', who ? SAYS[who](port, ship.guardsNext) : CLEAR(port)),
      h('p.small', `Il se trompe une fois sur ${oneIn()}.`),
      ['parcel', 'patrol'].includes(who) ? h('button.btn.small.danger', { type: 'button', onclick: () => jettisonDialog(app, ship.id) }, 'Jeter le colis…') : null,
    ])]);
  }
  const short = state.companies[ship.owner].cash < q.fee;
  const why = !q.sailor ? (pointsEarned(ship) ? 'Il ne reste que vos vieux briscards : Viktor Grom vous les laisse.' : 'Viktor Grom ne prend que des marins d\'expérience : cet équipage n\'a pas encore de point.') : null;
  return h('div.max-call.ask', [advisorPortrait('viktor', 44), h('div.grow.max-row', [
    h('span.small', why || 'Viktor Grom sait si on vous arrêtera, cette fois.'),
    h('button.btn.small', { type: 'button', disabled: !!why || short, title: short ? `Il faut ${money(q.fee)} en caisse.` : null, onclick: () => deal(app, ship, to, trip, q) }, `Appeler Viktor Grom… · un marin et ${money(q.fee)}`)])]);
}

// Son marché : pourquoi il prend un marin, et tout ce que cela coûte, avant de payer (règle n° 1).
async function deal(app, ship, to, trip, q) {
  const { state } = app, { id, from } = q.sailor, line = (icon, main, sub) => h('li', [h('span', icon), h('span', [h('b', main), sub ? h('span.sub', sub) : null])]);
  const sailor = [h('span', 'Un point d\'équipage :'), ' ', h('span', id ? SKILLS[id].name : 'pas encore attribué'), id ? ` ${from} → ${from - 1}` : null];
  const yes = await dialog({ title: 'Une place chez Viktor Grom', cls: 'viktor-deal', body: h('div', [
    h('div.viktor-head', [advisorPortrait('viktor', 132), h('div', [
      h('p.max-say', 'Est-ce que vous vous ferez prendre ? Je peux le savoir. Le prix, c\'est un de vos hommes, qui passe dans mon équipe.'), // mots du propriétaire (2027-01-01)
      h('p.small', `Votre marin change de bord et navigue désormais pour lui. La réponse de Viktor vaut pour ce voyage vers ${portName(to)} ; il se trompe une fois sur ${oneIn()}.`)])]),
    h('ul.cost-list', [
      line(id ? SKILLS[id].icon : '⭐', sailor, [canCaptain(ship) ? 'Votre capitaine reste à la barre.' : null, ...(canLine(ship) && pointsEarned(ship) <= XP_STEPS.length ? [' ', h('span', 'La ligne régulière se referme, le temps de regagner ce point.')] : [])]),
      line('💰', money(q.fee), `${pctOf(VIKTOR_CALL.fee)} de ce que vous risquez de perdre`),
      line('🧭', [h('span', 'Cap moral'), ` −${-ORDER.moves.viktor}`], 'Un bon marin de plus chez les équipages de l\'ombre.'),
    ]),
  ]), buttons: [{ label: 'Garder mon marin', value: false, kind: 'ghost' }, { label: `Donner le marin et payer · ${money(q.fee)}`, value: true, kind: 'pay' }] });
  if (yes) app.act(() => app.withRng((rng) => ringViktor(state, rng, ship.id, to, trip)), { sound: 'pay' });
}
