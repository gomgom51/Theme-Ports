// Les petites roues (demande du propriétaire, 2026-12-30 : « ideally, we should ask every year if the player wants more simple tips about the
// game after year 1 », « the advisor should ask in his own style if the player still need training wheels »). La première année, rien ne change.
// Ensuite, chaque janvier, le conseiller demande. Oui : pour l'année, un conseil simple les mois où il n'a rien de plus pressé, tiré de sa
// bibliothèque (data/advisorbook.js : sa première façon de faire). Non : ses étapes de débutant quittent la route, et il ne demande plus ; le bas
// de sa page les rend. Sans réponse : tout reste comme avant, et il redemande en janvier. Ce qu'il dit : data/advisorlines.js (wheels1 à
// wheelsOff) ; quand il le dit : sim/advisors.js ; les deux réponses : ui/advisors.js. Aucune règle du jeu n'en dépend.
import { SUBJECTS } from '../data/advisorbook.js';
import { bookNumbers } from './advisorbook.js';
import { START_YEAR, dateOf } from './util.js';

// Les sujets des conseils simples, dans l'ordre où ils servent. Pas « Naviguer à vide » : une étape de la route le dit déjà.
export const LESSONS = ['costs', 'contracts', 'cash', 'wear', 'choose', 'crew', 'trade', 'idle', 'insure', 'weak', 'inspect', 'cheats', 'gear', 'board', 'goods', 'tenders', 'rep', 'weather', 'debt'];
// Les étapes de débutant (sim/advisors.js basicsOf). Remplir ses places reste chez Viktor : ses vieux petits cargos sont sa méthode.
const STEPS = ['time', 'never-late', 'loaded', 'places'];

const yearOf = (state) => dateOf(state.t).getUTCFullYear();
/** Les années de jeu finies. */
export const yearsDone = (state) => yearOf(state) - START_YEAR;
// advisor.wheels : null (jamais demandé), ou { year, on } : l'année de la question, et la réponse (true, false, ou null sans réponse).
export const setWheels = (state, c, on) => { c.advisor.wheels = { year: yearOf(state), on }; };
/** Un oui vaut jusqu'au 31 décembre. */
export const wheelsOn = (state, c) => c.advisor.wheels?.on === true && c.advisor.wheels.year === yearOf(state);
/** La route sans les étapes de débutant pas encore faites, pour qui n'en veut plus (id : le conseiller de cette route). */
export const withoutWheels = (c, id, R) => (c.advisor.wheels?.on !== false ? R
  : R.filter((s) => c.advisor.steps[s.key] || !STEPS.includes(s.key) || (s.key === 'places' && id === 'viktor')));

// fresh(clé) : ce conseiller ne l'a pas encore dit. La dette n'apprend rien à qui n'en a pas.
const left = (c, fresh) => LESSONS.filter((k) => fresh(`lesson:${k}`) && (k !== 'debt' || c.debt > 0));
/** Le conseil simple suivant : { key, text, go, book }, ou null. */
export function nextLesson(state, c, fresh) {
  const k = left(c, fresh)[0];
  if (!k) return null;
  const [go, text] = SUBJECTS[k].way[c.advisor.id][0];
  return { key: `lesson:${k}`, text: typeof text === 'function' ? text(bookNumbers(state, c)) : text, go, book: k };
}
/** Le bas de sa page : où en est la réponse, { on }, ou null quand il n'y a rien à choisir (la première année, ou plus rien à apprendre). */
export const wheelsOf = (state, c, fresh) => (yearsDone(state) >= 1 && (c.advisor.wheels?.on === false || left(c, fresh).length > 0)
  ? { on: wheelsOn(state, c) ? true : c.advisor.wheels?.on === false ? false : null } : null);
// Le 1er janvier a déjà le salon naval et la lettre de l'année : la question vient à partir de ce jour de janvier.
export const ASK_FROM = 8;
/** En janvier, une fois, tant qu'il n'a pas dit non et qu'il reste quelque chose à apprendre. */
export const wheelsDue = (state, c, fresh) => dateOf(state.t).getUTCMonth() === 0 && dateOf(state.t).getUTCDate() >= ASK_FROM && yearsDone(state) >= 1 && c.advisor.wheels?.on !== false
  && c.advisor.wheels?.year !== yearOf(state) && left(c, fresh).length > 0;
