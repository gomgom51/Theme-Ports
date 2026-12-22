// Le cap (choix du propriétaire, 2026-12-18) : où en est une compagnie face aux autres, sur chaque chemin de victoire.
// Rien avant le 18e mois (« le début de partie, c'est le développement ») ; ensuite, un relevé tous les trois mois, le 1er.
// Un seul juge pour deux usages : le conseiller du joueur dit quand il est vraiment loin derrière (sim/advisors.js), et
// un dirigeant de l'ordinateur change de plan (sim/leaders.js). Le propriétaire : « on ne conseille de changer de cap que
// si le joueur est vraiment derrière les autres, et si un autre chemin semble meilleur ; sinon, aucun intérêt ». Le juge
// ne compare que les compagnies d'une même partie : leur proximité de la victoire (sim/closeness.js, les étapes et
// l'avancement de chacune), en points sur 100, face au concurrent le plus avancé sur ce chemin. Pour « Le plus riche » (Petruța), la valeur nette à la date limite
// au rythme des douze derniers mois, face à la plus grosse.
import { HOURS_PER_DAY } from './util.js';
import { netWorth } from './core.js';
import { VICTORY_KINDS, victoryOn, victoryProgress, activeCompanies } from './victory.js';
import { closeness } from './closeness.js';

// Où en est une compagnie sur un chemin (0 à 1), étapes à moitié faites comprises.
const near = (state, c, path) => closeness(state, c, path)?.frac ?? 0;

const MONTH = (365 / 12) * HOURS_PER_DAY;

export const COURSE = {
  from: 18,           // mois de jeu : pas de relevé avant (le développement)
  every: 3,           // mois entre deux relevés
  behind: 0.1,        // un concurrent plus de 10 points devant (sur 100) : en retard
  far: 0.25,          // plus de 25 points devant : loin derrière
  alarm: [0.75, 0.5], // ou un concurrent passé à 75 % (l'alerte officielle) quand vous êtes sous 50 % ; pour le plan d'un
                      // dirigeant de l'ordinateur, sur n'importe quel chemin (sim/leaders.js steer)
  rich: [0.9, 0.75],  // « Le plus riche » : votre valeur nette à la date limite sous 90 % de la plus grosse (en retard),
                      // sous 75 % (loin), chacune poussée au rythme de ses douze derniers mois
  pace: 12,           // mois de valeur nette lus pour ce rythme
  endless: 36,        // partie sans fin : la « date limite » de ce calcul, en mois devant
  road: 0.25,         // un autre chemin ne « semble meilleur » qu'avec déjà 25 points dessus (pas un chemin où personne n'avance)
  say: 6,             // mois : le conseiller ne redit pas « loin derrière » avant
  switchAfter: 2,     // relevés « loin derrière » de suite avant qu'un dirigeant change de plan
  switchEvery: 24,    // mois entre deux changements de plan d'un dirigeant
};
// Les mots du juge, dans l'ordre : dans la course, en retard, loin derrière.
export const COURSE_WORDS = { race: 'Dans la course', behind: 'En retard', far: 'Loin derrière' };

// Mois de jeu écoulés (arrondis : le relevé tombe le 1er du mois).
const gameMonths = (state) => Math.round(state.t / MONTH);
// Aujourd'hui est-il un jour de relevé ? (à appeler le 1er du mois)
export const courseDue = (state) => {
  const m = gameMonths(state);
  return m >= COURSE.from && (m - COURSE.from) % COURSE.every === 0;
};
// Le juge a-t-il le droit de parler ? (avant le 18e mois, il se tait)
export const courseOpen = (state) => gameMonths(state) >= COURSE.from;

// Où en est la compagnie sur ce chemin ('domination', 'reputation', 'legend', 'shadow', ou 'riche') face aux autres :
// { word: 'race' | 'behind' | 'far', mine, best: { c, frac } | null, gap } ; null si le chemin est fermé dans cette partie
// ou s'il n'y a personne en face.
export function standOn(state, c, path) {
  const rivals = activeCompanies(state).filter((o) => o.id !== c.id);
  if (!rivals.length) return null;
  if (path === 'riche') {
    const left = monthsLeft(state);
    const top = rivals.map((o) => ({ c: o, frac: paceWorth(state, o, left) })).sort((a, b) => b.frac - a.frac)[0];
    const k = top.frac > 0 ? paceWorth(state, c, left) / top.frac : 1;
    const word = k < COURSE.rich[1] ? 'far' : k < COURSE.rich[0] ? 'behind' : 'race';
    return { word, mine: Math.min(1, k), best: top, gap: 1 - k };
  }
  if (!victoryOn(state, path)) return null;
  const mine = near(state, c, path);
  const best = rivals.map((o) => ({ c: o, frac: near(state, o, path) })).sort((a, b) => b.frac - a.frac)[0];
  const gap = best.frac - mine;
  const alarm = best.frac >= COURSE.alarm[0] && mine < COURSE.alarm[1];
  const word = alarm || gap > COURSE.far ? 'far' : gap > COURSE.behind ? 'behind' : 'race';
  return { word, mine, best, gap };
}

// Mois avant la date limite (COURSE.endless dans une partie sans fin).
const monthsLeft = (state) => {
  const years = state.settings?.duration;
  return years ? Math.max(0, years * 365 * HOURS_PER_DAY - state.t) / MONTH : COURSE.endless;
};
// La valeur nette d'une compagnie dans `left` mois, au rythme de ses COURSE.pace derniers mois (relevés hebdomadaires de
// company.history, sim/game.js) ; jamais sous zéro.
function paceWorth(state, c, left) {
  const now = netWorth(state, c.id), H = c.history || [], since = state.t - COURSE.pace * MONTH;
  let old = null;
  for (let i = H.length - 1; i >= 0 && !old; i--) if (H[i].t <= since) old = H[i];
  old ??= H[0];
  const months = old ? (state.t - old.t) / MONTH : 0;
  const slope = months > 0 ? (now - old.nw) / months : 0;
  return Math.max(0, now + slope * left);
}

// Ce qui retient la compagnie sur ce chemin : la part de la victoire (libellé des médailles) où le concurrent le plus
// avancé la devance le plus. null pour « Le plus riche ».
export function lagOn(state, c, path, best) {
  if (path === 'riche' || !best) return null;
  const mine = victoryProgress(state, c, path).parts, theirs = victoryProgress(state, best.c, path).parts;
  let lag = null;
  mine.forEach((p, i) => {
    const d = (theirs[i]?.frac ?? 0) - p.frac;
    if (d > 0 && (!lag || d > lag.d)) lag = { label: p.label, d };
  });
  return lag?.label || null;
}

// Le plus avancé des autres compagnies, tous chemins de victoire confondus (« Le plus riche » n'en est pas un) :
// { c, path, frac }, ou null. Un dirigeant de l'ordinateur se juge aussi face à lui : quand celui-là a tout prêt pour une
// autre victoire et que lui n'est pas à mi-route de la sienne, son plan ne marche pas (sim/leaders.js).
export function raceTop(state, c) {
  let top = null;
  for (const o of activeCompanies(state)) {
    if (o.id === c.id) continue;
    for (const p of VICTORY_KINDS) {
      if (!victoryOn(state, p)) continue;
      const frac = near(state, o, p);
      if (!top || frac > top.frac) top = { c: o, path: p, frac };
    }
  }
  return top;
}

// Un autre chemin où la compagnie est dans la course avec déjà COURSE.road points, parmi `paths` (sans `path` lui-même) :
// celui où elle se tient le mieux (le plus petit écart, une avance comptant comme un écart négatif). null : aucun, et donc
// aucun changement de cap à conseiller.
export function otherRoad(state, c, path, paths = VICTORY_KINDS) {
  let best = null;
  for (const p of paths) {
    if (p === path) continue;
    const s = standOn(state, c, p);
    if (s?.word === 'race' && s.mine >= COURSE.road && (!best || s.gap < best.s.gap)) best = { path: p, s };
  }
  return best?.path || null;
}
