// Les bravos des conseillers (choix du propriétaire, 2026-12-28 : « are they commenting and praising the player when he's reaching a milestone
// or in a good shape to keep towards winning? »). Les phrases sont dans data/advisorwatch.js (PRAISE), une par moment et par
// conseiller ; sim/advisors.js les dit, une par jour, jamais le jour d'une mise en garde. Chaque moment n'est fêté qu'une fois par
// partie ; ceux déjà passés au choix du conseiller, ou dans une partie d'avant, le sont sans un mot. Le bravo d'une étape de la
// route franchie (« step:… ») est dit par la route elle-même.
import { HOURS_PER_DAY, dateOf } from './util.js';
import { PRAISE } from '../data/advisorwatch.js';
import { netWorth, levelOf, bookTotal, bookNow } from './core.js';
import { VICTORY, victoryOn, victoryProgress, activeCompanies, shadowReady, legendFrozen, dominationRivals, VICTORY_KINDS } from './victory.js';
import { hon, deedCount, recordsHeld, honoursHeld, HONOURS } from './honours.js';
import { LEAD_RULE } from './closeness.js';
import { warMoves } from './warroom.js';
import { WATCHES, rankOf } from './advisorwatch.js';
import { money } from './format.js';

const D = HOURS_PER_DAY, YEAR = 365 * D, MONTH = YEAR / 12;
export const CHEER = {
  streaks: [25, 100],   // livraisons à l'heure d'affilée
  keep: 15,             // jours pendant lesquels un bravo attend son tour
  leadFrom: 1,          // années avant de fêter une première place (tout le monde part égal)
  double: 2,            // Petruța : valoir tant de fois la deuxième
  endMonths: 15,        // Petruța : en tête, à tant de mois de la fin
};
export const monthsLeft = (state) => (state.settings.duration * YEAR - state.t) / MONTH;
export const heldMonths = (state, hold) => (hold ? (state.t - hold.since) / MONTH : 0);
export const holdMonthsOf = (days) => Math.round(days / 365 * 12);

// Le sujet qui dit la suite (« Et maintenant ? »), selon le but de chacun.
const GOAL = { max: 'buyouts', petruta: 'rank', grace: 'deeds', leo: 'records', viktor: 'gangs' };
const goal = (id) => GOAL[id];
const YEARLY = { max: 'choose', petruta: 'cash', grace: 'tenders', leo: 'records', viktor: 'customs' };

const PATHS = { max: 'domination', grace: 'reputation', leo: 'legend', viktor: 'shadow' };
const others = (state, c) => activeCompanies(state).filter((r) => r.id !== c.id);
const best = (state, c) => Math.max(0, ...VICTORY_KINDS.filter((k) => victoryOn(state, k)).map((k) => victoryProgress(state, c, k).frac));
// Son compte à rebours à lui : { since }, ou null.
const holdOf = (state, c, id) => (id === 'grace' ? c.repHold : id === 'leo' ? c.legendHold : id === 'viktor' && shadowReady(c) ? state.shadowHold : null) || null;
const HOLD_DAYS = { grace: VICTORY.repHoldDays, leo: VICTORY.legendHoldDays, viktor: VICTORY.shadowHoldDays };

// Les moments. key ; own : à refaire avec un autre conseiller (son but n'est pas le même) ; book(id) ; when(state, c, id) : ce
// que dit la phrase (ses nombres), ou null tant que le moment n'est pas là.
const MOMENTS = [
  { key: 'last', own: true, book: (id) => (id === 'max' ? 'buyouts' : 'countdown'), when(state, c, id) {
    if (id === 'max') { const R = dominationRivals(state, c); return R.out > 0 && R.left.length === 1 ? { r: R.left[0].name } : null; }
    if (id === 'petruta') { const n = monthsLeft(state); return state.settings.duration && n <= CHEER.endMonths && n > 1 && others(state, c).length && rankOf(state, c) === 1 ? { n: Math.round(n) } : null; }
    if (!holdOf(state, c, id)) return null;
    return { n: id === 'leo' ? VICTORY.legendRecords : VICTORY.repDeeds, lv: VICTORY.repLevel + 1, k: holdMonthsOf(HOLD_DAYS[id]) };
  } },
  { key: 'half', own: true, book: (id) => (id === 'max' ? 'buyouts' : id === 'petruta' ? 'rank' : 'countdown'), when(state, c, id) {
    if (id === 'max') { const R = dominationRivals(state, c); return R.left.length > 1 && R.out >= R.counted.length / 2 ? {} : null; }
    if (id === 'petruta') { const top = Math.max(0, ...others(state, c).map((r) => netWorth(state, r.id))); return state.t >= CHEER.leadFrom * YEAR && top > 0 && netWorth(state, c.id) >= CHEER.double * top ? {} : null; }
    const all = holdMonthsOf(HOLD_DAYS[id]), n = Math.floor(heldMonths(state, holdOf(state, c, id)));
    return n >= all / 2 ? { n: id === 'viktor' ? all - n : n } : null;
  } },
  { key: 'lead', own: true, monthly: true, book: () => 'win', when(state, c, id) {
    if (state.t < CHEER.leadFrom * YEAR || !others(state, c).length) return null;
    if (id === 'petruta') return rankOf(state, c) === 1 ? {} : null;
    if (!victoryOn(state, PATHS[id])) return null;
    const mine = victoryProgress(state, c, PATHS[id]).frac; // la même avance que « En tête » demande à un concurrent
    return mine >= LEAD_RULE.front && mine - Math.max(0, ...others(state, c).map((r) => best(state, r))) >= LEAD_RULE.ahead ? {} : null;
  } },
  { key: 'first', own: true, book: goalOrDeeds, when(state, c, id) {
    if (id === 'grace') return deedCount(c) > 0 ? { n: VICTORY.repDeeds - deedCount(c) } : null;
    if (id === 'leo') return recordsHeld(state, c.id).length ? { n: VICTORY.legendRecords - recordsHeld(state, c.id).length } : null;
    return (id === 'viktor' ? recordsHeld(state, c.id, 'evil').length : honoursHeld(state, c)) > 0 ? {} : null;
  } },
  ...[4, 3, 2, 1].map((i) => ({ key: `level${i}`, book: i === 1 ? () => 'fleet' : goal, when: (state, c) => (levelOf(c) >= i ? {} : null) })), // le plus haut d'abord : les autres passent sans un mot
  { key: 'promise', book: () => 'board', when: (state, c) => (c.pact?.last?.grade === 'kept' ? {} : null) },
  ...[...CHEER.streaks].reverse().map((n) => ({ key: `streak${n}`, book: () => 'trust', when: (state, c) => ((hon(c).streak || 0) >= n ? { n, k: HONOURS.streak } : null) })),
];
function goalOrDeeds(id) { return id === 'max' || id === 'petruta' ? 'deeds' : GOAL[id]; }
const nameOf = (M, id) => (M.own ? `${M.key}:${id}` : M.key);

// Les moments déjà là : passés sans un mot.
export function passCheers(state, c) {
  const A = c.advisor, id = A.id;
  A.cheers ??= {};
  A.glad = [];
  A.struck = state.nextId - 1; // les coups du QG stratégique d'avant
  for (const M of MOMENTS) if (M.when(state, c, id)) A.cheers[nameOf(M, id)] = true;
}
// Un de vos coups du QG stratégique qui fait attendre le compte à rebours d'un concurrent.
function stopped(state, m) {
  const r = state.companies[m.target];
  if (!m.level || !r || r.bankrupt) return false;
  return m.move === 'contester' ? !!r.legendHold && legendFrozen(state, r) : m.move === 'doute' ? !!r.repHold : m.move === 'contact' && !!r.blacklisted && !!state.shadowHold;
}
// Chaque jour : ce qu'il y a à fêter, et le bravo à dire { k, x, book }, ou null. back : les valeurs revenues du bon côté
// (sim/advisorwatch.js watchDaily) ; name(book) : le nom de leur sujet.
export function cheersDaily(state, c, back, name) {
  const A = c.advisor, id = A.id, date = dateOf(state.t), first = date.getUTCDate() === 1;
  if (!A.cheers) passCheers(state, c); // une partie d'avant
  const add = (key, k, x, book) => { A.cheers[key] = true; A.glad.push({ k, x, book, t: state.t }); };
  let level = false, streak = false; // un seul bravo par échelle
  for (const M of MOMENTS) {
    const key = nameOf(M, id);
    if (A.cheers[key] || (M.monthly && !first)) continue;
    const x = M.when(state, c, id);
    if (!x) continue;
    const isLevel = M.key.startsWith('level'), isStreak = M.key.startsWith('streak');
    if ((isLevel && level) || (isStreak && streak)) { A.cheers[key] = true; continue; }
    level ||= isLevel; streak ||= isStreak;
    add(key, M.key, x, M.book(id));
  }
  // Une valeur dont il avait parlé est revenue : la réputation a son bravo à elle ; pour les autres, un seul par partie.
  for (const { k, r } of back) {
    const book = WATCHES[k].book;
    if (k === 'rep') { if (!A.cheers.backrep) add('backrep', 'backrep', { v: r.x.v }, 'rep'); }
    else if (!A.cheers.back) add('back', 'back', { w: name(book) }, book);
  }
  for (const m of warMoves(state)) {
    if (m.id <= (A.struck || 0)) continue;
    A.struck = m.id;
    if (m.by === c.id && !A.cheers.hit && stopped(state, m)) add('hit', 'hit', { r: state.companies[m.target].name }, goal(id));
  }
  // Le 1er janvier : l'année écoulée, si c'est la meilleure (à partir de la deuxième). Sans les rachats : une compagnie achetée n'est pas une perte.
  if (first && date.getUTCMonth() === 0) {
    const T = bookNow(state, c, 'total'), sum = bookTotal(T) - (T.rachats || 0), year = A.year ? sum - A.year.mark : null;
    if (year != null && A.year.best != null && year > Math.max(0, A.year.best) && !A.cheers.year) add('year', 'year', { sum: money(year) }, YEARLY[id]);
    A.year = { mark: sum, best: year == null ? A.year?.best ?? null : Math.max(year, A.year.best ?? year) };
  }
  A.glad = A.glad.filter((g) => state.t - g.t <= CHEER.keep * D && PRAISE[g.k]?.[id]);
  return A.glad[0] || null;
}
export const cheered = (A) => { A.glad.shift(); };
export const praiseLine = (k, id) => PRAISE[k]?.[id] || null;
