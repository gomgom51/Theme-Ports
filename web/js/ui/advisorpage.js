// La page du conseiller (bouton « Conseil » du panneau de commande ; choix du propriétaire, 2026-12-28, « B : la carte marine »).
// En haut, sur la matière de sa victoire, il dit ce qu'il faut faire maintenant ; dessous, la bande d'acier dit ce qui manque pour
// gagner. La route est une carte marine (ui/seachart.js) : toucher une bouée ouvre son étape sous la carte, avec comment elle marche
// et vos chances du jour (ui/chances.js). Le conseil du mois et le concurrent près de gagner n'y prennent une ligne que quand
// il y a quelque chose à dire, comme ce qui dérive (sim/advisorwatch.js). Un second onglet ouvre sa bibliothèque (choix du propriétaire, 2026-12-28 ;
// ui/advisorbook.js) ; un mot d'une phrase y mène aussi (ui/keywords.js), et il dit alors ce qu'il en pense. Les règles (la route, les paroles, le conseil du mois) : sim/advisors.js.
import { h, fold, money, pctOf, tips } from './dom.js';
import { pixelRatio } from './scale.js';
import { shownStyle, wideFace } from './portraits.js';
import { leaderPortrait } from './leaders.js';
import { victoryArt } from './victoryart.js';
import { counter } from './victory.js';
import { seaChart } from './seachart.js';
import { chancesOf } from './chances.js';
import { firstGame } from './firstgame.js';
import { ADVISOR_INFO, pathName, pathIcon, pathFull, pickAdvisor, showMe, cardSays, hideBox, openBook, answer } from './advisors.js';
import { driftRows, isSubject, libraryPage, subjectPage, takeOf } from './advisorbook.js';
import { linkWords } from './keywords.js';
import { getLang } from '../i18n.js';
import { formatDate } from '../sim/util.js';
import { shipsOf, netWorth } from '../sim/core.js';
import { VICTORY, VICTORY_INFO, dominationRivals, levelOf, navyWon, roadPct } from '../sim/victory.js';
import { deedCount, legendCount } from '../sim/honours.js';
import { DARK_FLAGS, familyIn } from '../sim/mafia.js';
import { orderOf } from '../sim/order.js';
import { buysLeft } from '../sim/pact.js';
import { chestOf } from '../sim/takeover.js';
import { STUNTS, stuntsDone } from '../sim/stunts.js';
import { COURSE_WORDS } from '../sim/course.js';
import { threatTo } from '../sim/closeness.js';
import { blockBites, sparePays, MOVE_OF, RES } from '../sim/warroom.js';
import { ADVISOR_PATH, canChange, nextChange, advisorGoal, rivalsToBlock, monthTip, wheelsChoice, blockHow, advisorRoute, leadWhy, hear } from '../sim/advisors.js';
import { monthsOf30 } from '../sim/format.js';

// ---------- Il parle ----------
const FACE = 240; // px de l'interface : deux pixels de l'écran par pixel du dessin en 2560 × 1440
let top = null, said = null; // le haut de la page, gardé d'un rafraîchissement à l'autre (toutes les 1,2 s), et sa dernière parole
function speaker(app, id, text, subject = null) {
  const key = [app.ui.activeCompany, id, text, subject, getLang(), shownStyle(), pixelRatio()].join('|');
  if (top?.key === key) return top;
  const I = ADVISOR_INFO[id], path = ADVISOR_PATH[id], face = h('canvas.adv-view', { 'aria-hidden': 'true' }), p = h('p', { 'data-no-tr': '' }, linkWords(app, text, { skip: subject }));
  const draw = (st = {}) => wideFace(face, FACE, id, st);
  draw();
  const again = () => { said = null; say(app, true); };
  const el = h('div.vt.adv-top', { 'data-vic': path }, [h('div.vt-in', [victoryArt(path),
    h('button.adv-view-btn', { type: 'button', title: 'Réécouter sa dernière parole', onclick: again }, [face]),
    h('div.adv-who', [h('h2', I.name), h('small', `« ${I.nick} »`)]), h('div.adv-say', [p])])]);
  return (top = { key, el, id, text, p, draw });
}
// Une parole se dit une fois (cardSays) : celle que sa boîte a déjà dite s'affiche tout de suite. again : il la redit.
function say(app, again = false) {
  if (!top || said === top.key) return;
  said = top.key;
  if (again) hideBox();
  cardSays(app, top.id, top.el, [top.p], top.text, { again, draw: top.draw });
}

// ---------- Ce qui manque pour gagner ----------
const held = (state, since, days) => ['Tenue', `${Math.floor((state.t - since) / 24 / 30)} / ${monthsOf30(days)} mois`];
const NEED = {
  riche: (state, c, goal) => [['Rang', `${goal.rank} / ${goal.of}`], ['Valeur nette', money(netWorth(state, c.id))]],
  domination: (state, c) => { const { counted, out } = dominationRivals(state, c), n = buysLeft(c); return [['Concurrents éliminés', `${out} / ${counted.length}`], Number.isFinite(n) ? ['Tentatives de rachat', String(n)] : null, chestOf(c) > 0 ? ['Trésor de guerre', money(chestOf(c))] : null]; },
  reputation: (state, c) => [c.repHold ? held(state, c.repHold.since, VICTORY.repHoldDays) : ['Réputation', `${Math.floor(c.reputation)} / 100`], ['Hauts faits', `${deedCount(c)} / ${VICTORY.repDeeds}`], ['Niveau', `${levelOf(c) + 1} / ${VICTORY.repLevel + 1}`], ['Opérations de la marine', `${navyWon(c)} / ${VICTORY.repNavy}`]],
  legend: (state, c) => [['Records', `${legendCount(state, c)} / ${VICTORY.legendRecords}`], c.legendHold ? held(state, c.legendHold.since, VICTORY.legendHoldDays) : null, c.stunts ? ['Exploits', `${stuntsDone(c)} / ${STUNTS.drawn}`] : null],
  shadow: (state, c) => [['Liste noire', c.blacklisted ? '✓' : '✕'], ['Pays acquis', `${familyIn(c).length} / ${DARK_FLAGS.length}`], ['Cap moral', `${Math.round(orderOf(state))} → ${VICTORY.shadowOrder}`]],
};
function strip(app, path, goal, off) {
  const { state } = app, c = app.company(), course = c.advisor.course?.path === path ? c.advisor.course.word : null, rich = path === 'riche';
  return h('div.war-cards.war-own.vt-lip.adv-lip', { 'data-vic': path }, [
    h('button.adv-goal', { type: 'button', title: tips(['Pour gagner :', pathFull(path, !state.settings.duration)]), onclick: () => (rich ? showMe(app, 'rank') : app.open('victory', path)) }, [h('span.adv-goal-ic', pathIcon(path)), h('b', pathName(path))]),
    off ? h('span.adv-course.far', 'désactivée') : course ? h('span.adv-course', { class: course, title: 'Votre place face aux autres compagnies sur ce chemin, relevée tous les trois mois.' }, COURSE_WORDS[course]) : null,
    h('span.vt-counts', NEED[path](state, c, goal).filter(Boolean).map(counter)),
  ]);
}

// ---------- Vos chances aujourd'hui ----------
const row = (r, first) => h('div.adv-chance', { class: r.cls || null }, [h('span.adv-chance-ic', r.icon), h('div.adv-chance-t', [h('b', r.title), r.sub ? h('span', r.sub) : null]), r.gain ? h('span.adv-chance-gain', r.gain) : null,
  r.go ? h('button.btn.small', { type: 'button', class: first ? 'primary' : null, onclick: () => { hideBox(); r.go(); } }, r.label || 'Montrez-moi') : null]);
const listed = (items, sep) => items.flatMap((x, i) => (i ? [sep, h('span', x)] : [h('span', x)]));
// Celui qui approche d'une victoire (sim/closeness.js threatTo) : pourquoi, et de quoi payer le coup qui le freine sans gêner sa
// propre victoire (sim/warroom.js sparePays), quand ce coup sert déjà. Petruța dit aussi comment freiner ceux qui sont à 75 %.
function warnings(app, path) {
  const { state } = app, c = app.company(), lead = threatTo(state, c), war = () => app.open('office', null, 'concurrents');
  const pay = lead && blockBites(state, lead.c, MOVE_OF[lead.kind]) ? sparePays(state, c, lead.c.id, MOVE_OF[lead.kind], path) : null;
  const face = (co) => (co.ai?.leader ? leaderPortrait(co.ai.leader.id, 40) : h('span.adv-dot', { style: { background: co.color } }));
  const who = (co, kind) => [h('span', { 'data-no-tr': '' }, co.name), ' · ', h('span', VICTORY_INFO[kind].name)];
  return [
    lead && { cls: 'warn', icon: face(lead.c), title: who(lead.c, lead.kind), go: war, label: 'Le freiner', sub: [...listed(leadWhy(state, lead), ' '), ...(pay?.kinds.length ? [' ',
      h('span', pay.route === 'under' ? 'Au QG stratégique, sous la table, payez avec ce que votre victoire ne demande pas :' : 'Au QG stratégique, payez avec ce que votre victoire ne demande pas :'), ' ', ...listed(pay.kinds.map((id) => RES[id].name), ' · ')] : [])] },
    ...(path === 'riche' ? rivalsToBlock(state, c) : []).map((b) => ({ cls: 'warn', icon: face(b.rival), title: [...who(b.rival, b.kind), ' · ', h('span', pctOf(roadPct(b.frac) / 100))], sub: blockHow(state, b.rival, b.kind), go: war, label: 'Le freiner' })),
  ].filter(Boolean);
}
// Le conseil du mois, sauf s'il redit le rival en tête (sa ligne est juste au-dessus).
const freshTip = (state, c, warn) => { const t = monthTip(state, c); return t?.key === 'lead' && warn.length ? null : t; };
function chances(app, id, route, current) {
  const { state } = app, S = route.stages[route.on], warn = current ? [...warnings(app, ADVISOR_PATH[id]), ...driftRows(app)] : [], tip = current ? freshTip(state, app.company(), warn) : null;
  const { own, also, none } = chancesOf(app, id, S.key, { current, most: 3 - !!tip - !!warn.length }), go = route.go ? () => showMe(app, route.go) : null;
  return h('div.adv-chances', [
    h('div.adv-chances-k', 'Vos chances aujourd\'hui'),
    ...own.map((r, i) => row(r, !i)),
    own.length ? null : h('div.adv-chance.none', [h('div.adv-chance-t', [h('span', none)]), go ? h('button.btn.small.primary', { type: 'button', onclick: () => { hideBox(); go(); } }, 'Montrez-moi') : null]),
    ...warn.map((r) => row(r)),
    ...also.map((r) => row(r)),
    tip ? row({ cls: 'tip', icon: '🗣', title: 'Ce mois-ci', sub: tip.text, go: tip.go ? () => showMe(app, tip.go) : null }) : null,
  ]);
}

// ---------- L'étape montrée ----------
function stepCard(app, id, route, back) {
  const { stages, at, on } = route, S = stages[on], current = on === at, done = S.ok && !current, [k, n] = S.count || [0, 0];
  return h('div.adv-step', { class: done ? 'done' : null }, [
    h('div.adv-step-h', [h('span.adv-step-n', done ? '✓' : String(on + 1)), h('h3', S.name), done ? null : h('span.adv-step-c', route.prog),
      current ? null : h('button.btn.small', { type: 'button', title: 'Revenir à l\'étape en cours', onclick: back }, ['←', ' ', h('span', `Étape ${at + 1}`)])]),
    done || !n ? null : h('div.adv-step-bar', [h('i', { style: { width: `${Math.round(Math.min(1, k / n) * 100)}%` } })]),
    h('p.adv-step-how', [h('b', done ? 'Faite :' : 'Objectif :'), ' ', h('b', S.goal), '. ', h('span', route.how)]),
    done ? null : chances(app, id, route, current),
  ]);
}

// Ses conseils de débutant (sim/wheels.js), après la première année : la réponse de janvier, à changer quand on veut.
function wheelsRow(app, c) {
  const W = wheelsChoice(app.state, c);
  const key = (label, yes) => h('button', { type: 'button', class: W.on === yes ? 'active' : '', 'aria-pressed': String(W.on === yes), onclick: () => W.on !== yes && answer(app, c.id, yes) }, label);
  return W && h('div.adv-wheels', { title: 'Oui : un conseil simple par mois, jusqu\'à la fin de l\'année. Non : plus d\'étapes de débutant sur la route.' }, [h('span', 'Conseils de débutant'), h('div.seg', [key('Oui', true), key('Non', false)])]);
}

/** Le panneau « Conseil ». L'étape dont on a touché la bouée reste montrée tant que la page est ouverte. */
export function advisorPanel(app) {
  const { state } = app, c = app.company(), A = c.advisor, page = app.ui.panel;
  if (!A) return { title: 'Conseil', body: h('p.muted', 'Pas de conseiller pour cette compagnie.') };
  A.unread = false; // ouvrir la page, c'est la lire
  const I = ADVISOR_INFO[A.id], path = ADVISOR_PATH[A.id], goal = advisorGoal(state, c), off = goal.path !== 'riche' && !goal.on;
  const route = advisorRoute(state, c, A.id, page.step), done = route.stages.filter((s, i) => s.ok && i !== route.at).length;
  if (page.viaTab) page.id = null; // un onglet touché : la route, ou toute la bibliothèque, plus le sujet ouvert
  const subject = isSubject(page.id) ? page.id : null;
  if (subject) page.take ??= takeOf(app, A.id, subject); // sa parole ne bouge pas avec les chiffres du jour
  else hear(A, route.sayKey); // lue ici, sa boîte ne la redira pas
  const pick = (key) => { page.step = key === route.stages[route.at].key ? null : key; app.refresh(); };
  const free = !A.picked || canChange(state, c);
  return {
    title: I.name, banner: h('div', [speaker(app, A.id, subject ? page.take : route.say, subject).el, strip(app, path, goal, off)]), mount: () => say(app),
    ident: 'advisor', tab: subject ? 'livre' : page.tab, // d'un sujet à l'autre, le panneau ne rentre pas sous le rail
    tabs: [['route', 'La route', road], ['livre', 'La bibliothèque', () => h('div.adv-page', { 'data-vic': path }, subject ? subjectPage(app, A.id, subject) : libraryPage(app))]],
  };
  function road() {
    return h('div.adv-page', { 'data-vic': path }, [
      A.picked ? null : h('p.adv-note', firstGame(app) ? 'Votre conseiller pour commencer. Vous choisirez votre but, et qui vous y mène, après le premier mois.' : 'Votre conseiller par défaut. Après votre premier contrat encaissé, vous choisirez qui vous conseille.'),
      off ? h('p.adv-note', 'Cette victoire est désactivée dans cette partie : changez de conseiller.') : null,
      h('div.adv-road', [h('h4.adv-h', 'La route'), h('span', `${done} sur ${route.stages.length} faites · touchez une bouée pour lire son étape`)]),
      seaChart(state, { ...route, medal: pathIcon(path), ship: shipsOf(state, c.id)[0] || null, onPick: pick }),
      stepCard(app, A.id, route, () => pick(route.stages[route.at].key)),
      h('div.adv-foot', [
        A.log.length ? fold('conseiller-carnet', `Conseils passés (${A.log.length})`, () => h('div.adv-log', A.log.slice().reverse().map((l) => h('div.adv-log-row', [h('span.adv-log-date', formatDate(l.t, true)), h('b', l.title || ADVISOR_INFO[l.id]?.name || ''), ...(l.title && l.id !== A.id && ADVISOR_INFO[l.id] ? [' · ', h('span', { 'data-no-tr': '' }, ADVISOR_INFO[l.id].name)] : []), ...(l.prog ? [' · ', h('span', l.prog)] : []), h('p', l.text), l.book ? h('button.link-btn', { type: 'button', onclick: () => openBook(app, l.book, !!l.way) }, 'En savoir plus') : null])))) : null,
        wheelsRow(app, c),
        h('span.adv-free', free ? 'Changement libre : maintenant' : `Changement libre : ${formatDate(nextChange(c))}`),
        h('button.btn.small', { type: 'button', disabled: free ? null : true, onclick: () => pickAdvisor(app, { change: A.picked }) }, A.picked ? 'Changer de conseiller' : 'Choisir maintenant'),
      ]),
    ]);
  }
}
