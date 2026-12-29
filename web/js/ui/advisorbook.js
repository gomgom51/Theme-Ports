// La bibliothèque des conseillers (choix du propriétaire, 2026-12-28 : « Every advisor should have an encyclopedia on how to play the game, and
// advices tailored to their goals » ; « we need to actually have an extended library of advices ») : une page par sujet, ouverte par un mot
// d'une phrase (ui/keywords.js), par « Pourquoi ? » dans leur boîte, ou depuis la liste. En haut, ce qu'il en pense, dit par lui ; dessous les
// faits, avec les chiffres du moment, puis sa méthode à lui, et l'écran où aller. Textes : data/advisorbook.js ; nombres : sim/advisorbook.js.
import { h } from './dom.js';
import { linkWords } from './keywords.js';
import { ADVISOR_INFO, showMe, hideBox, openBook } from './advisors.js';
import { CHAPTERS, SUBJECTS } from '../data/advisorbook.js';
import { bookNumbers } from '../sim/advisorbook.js';
import { watchList } from '../sim/advisorwatch.js';

const said = (v, x) => (typeof v === 'function' ? v(x) : v);
const p = (app, tag, text, key) => h(tag, { 'data-no-tr': '' }, linkWords(app, text, { skip: key }));
export const isSubject = (key) => !!key && Object.hasOwn(SUBJECTS, key);
/** Ce que ce conseiller pense de ce sujet : la bulle de la page. */
export const takeOf = (app, id, key) => said(SUBJECTS[key].take[id], bookNumbers(app.state, app.company()));

export function subjectPage(app, id, key) {
  const S = SUBJECTS[key], x = bookNumbers(app.state, app.company()), facts = (Array.isArray(S.facts) ? S.facts : S.facts[id]).map((f) => said(f, x)).filter(Boolean);
  return [
    h('div.adv-road', [h('h4.adv-h', S.name), h('button.link-btn', { type: 'button', onclick: () => app.open('advisor', null, 'livre') }, 'Toute la bibliothèque')]),
    h('div.adv-step', [
      h('ul.adv-facts', facts.map((f) => p(app, 'li', f, key))),
      h('div.adv-chances.adv-way', [
        h('div.adv-chances-k', `La méthode de ${ADVISOR_INFO[id].first}`),
        ...S.way[id].map(([go, text], i) => h('div.adv-chance', [
          h('span.adv-step-n', String(i + 1)), h('div.adv-chance-t', [p(app, 'p', said(text, x), key)]),
          h('button.btn.small', { type: 'button', class: i ? null : 'primary', onclick: () => { hideBox(); showMe(app, go); } }, 'Montrez-moi'),
        ])),
      ]),
    ]),
  ];
}

// Tous les sujets, par chapitre ; un point sur ceux dont la valeur dérive aujourd'hui.
export function libraryPage(app) {
  const hot = new Set(watchList(app.state, app.company()).map((w) => w.book));
  return CHAPTERS.map(([ch, name]) => h('section.adv-shelf', [
    h('h4.adv-h', name),
    h('div.adv-books', Object.entries(SUBJECTS).filter(([, S]) => S.ch === ch).map(([key, S]) => h('button.adv-bookbtn', { type: 'button', class: hot.has(key) ? 'hot' : null, title: hot.has(key) ? 'À regarder en ce moment' : null, onclick: () => openBook(app, key) }, S.name))),
  ]));
}

// Ce qui dérive, en une ligne sur sa page (« Vos chances aujourd'hui »). Le concurrent près de gagner a déjà la sienne.
const DRIFT = {
  cash: (x) => (x.d > 0 ? `De quoi payer ${x.d} jours de frais` : 'La caisse est vide'), debt: (x) => `${x.pct} de votre limite de crédit`, promise: (x) => `${x.pct} de son rythme`,
  wear: (x) => `Le ${x.s} est à ${x.pct} d'état`, rep: (x) => `Réputation : ${x.v}`, late: (x) => `Livraisons en retard en trois mois : ${x.k}`,
  compass: (x) => `Cap moral : ${x.v}`, weak: (x) => `Le ${x.s} rapporte ${x.have} de son prix par an`, empty: (x) => `${x.k} voyages à vide sur ${x.n} en trois mois`,
  idle: (x) => `Le ${x.s} attend depuis ${x.d} jours`, fleet: (x) => `${x.n} navires pour ${x.k} places`, large: (x) => `${x.n} navires, dont ${x.free} sans frais de grande flotte`, infamy: (x) => `Infamie : ${x.v}`, record: (x) => `${x.r} est à ${x.pct} d'un de vos records`,
  rank: (x) => `${x.r} est passée devant vous`, prey: (x) => `${x.r} grossit plus vite que vous`, freight: (x) => `Le fret moyen a perdu ${x.pct} en deux mois`, goal: (x) => `Aucune étape franchie en ${x.m} mois`,
};
export const driftRows = (app) => watchList(app.state, app.company()).filter((w) => DRIFT[w.k]).slice(0, 2)
  .map((w) => ({ cls: 'warn', icon: '⚠', title: SUBJECTS[w.book].name, sub: h('span', DRIFT[w.k](w.x)), go: () => openBook(app, w.book), label: 'Pourquoi ?' }));
