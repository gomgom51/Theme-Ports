// La lettre du mois (choix du propriétaire, 2026-12-22 : « just focusing on the important parts. really good. we need more of
// that in the game ») : ce que le mois a rapporté, puis les deux choses qui ont le plus compté, et rien d'autre. Le reste
// se lit au survol ou au Bureau. Elle remplace les mots du 1er du mois (bilan des deux notes, impôt, rapport du trimestre) ;
// ui/letter.js la montre avec le conseil du mois de votre conseiller (sim/advisors.js).
// Le 1er avril, juillet et octobre, elle couvre le trimestre ; le 1er janvier, l'année (choix du propriétaire, 2026-12-22 :
// « A quaterly maybe? », « Add all five ») : une seule lettre par mois, jamais deux. Périodes : sim/periods.js.
import { bookTotal, shipById, STANDING_DRIFT, ON_TIME, activeCompanies } from './core.js';
import { yearOf, dateOf } from './util.js';
import { advisorGoal, sayOnce } from './advisors.js';
import { ADVISOR_LINES } from '../data/advisorlines.js';
import { surveyDaysLeft } from './survey.js';
import { isBlacklisted } from './shadow.js';
import { yearsDone } from './wheels.js';
import { newMarks, periodOf, turnMarks, spanDue, shipGoods } from './periods.js';

export const LETTER = {
  rows: 2,          // les choses qui ont compté, en plus du résultat
  standing: 1,      // une note qui a bougé d'au moins tant de points
  cost: 0.12,       // une dépense dont on parle : au moins cette part des recettes du mois…
  costUsual: 1.6,   // … et tant de fois sa moyenne depuis le début
  days: 28,         // le classement comparé à celui d'il y a tant de jours (company.history, relevé chaque semaine)
  stock: 0.25,      // achats de marchandises pas encore revendus : dits dès cette part des recettes ou du résultat
  unpaid: 0.1,      // livré, pas encore payé (à encaisser, ou facture à venir) : dit dès cette part des recettes
  spanCost: 0.05,   // trimestre et année : la grosse dépense, dès cette part de ce qui est entré et sorti (la moitié du total)
  office: 3,        // le mois en mots, en haut des résultats du Bureau : tant de lignes
  early: 2,         // années où Viktor excuse encore un peu de vertu (viktorWord)
  survey: 120,      // jours : l'inspection qui approche, dite avec le navire qui a perdu de l'argent dans l'année
};
const D = 24;
// Les postes dont on parle quand ils sortent de l'ordinaire. Le carburant et les salaires suivent les voyages : pas ici.
const COSTS = ['rachats', 'reparations', 'sinistres', 'interets', 'siege', 'actionnaires', 'entrepot', 'ports'];
const ALWAYS = new Set(['sinistres', 'rachats']); // toujours dits s'ils pèsent, même habituels

function rankThen(state, c) {
  const worth = (x) => { const h = x.history.filter((p) => p.t <= state.t - LETTER.days * D); return h.length ? h[h.length - 1].nw : null; };
  const mine = worth(c);
  return mine == null ? null : 1 + state.companies.filter((x) => x !== c && !x.bankrupt && (worth(x) ?? -Infinity) > mine).length;
}
const rankNow = (state, c) => { const last = (x) => x.history[x.history.length - 1]?.nw ?? -Infinity; return 1 + state.companies.filter((x) => x !== c && !x.bankrupt && last(x) > last(c)).length; };

const mainShip = (ships, key, amount) => { const top = [...ships].sort((a, b) => b[key] - a[key])[0]; return top && ships.length > 1 && top[key] >= amount / 2 ? top.name : null; };
const SHIP_COST = { reparations: 'fix', sinistres: 'harm' };
// Le navire qui a le plus rapporté, et ce qu'il a transporté ; rien avec un seul navire (son résultat est celui de la compagnie).
function bestFact(state, P, since) {
  if (P.ships.length < 2) return null;
  const x = P.ships.reduce((a, b) => (b.r > a.r ? b : a));
  return x.r > 0 ? { k: 'best', ship: x.id, name: x.name, amount: x.r, runs: x.n, goods: shipGoods(shipById(state, x.id), since) } : null;
}

// Un chargeur qui paiera plus tard : la facture est à vous, elle n'est pas dans le résultat. Un arbitrage en cours (rep) n'en
// est pas une : son issue n'est pas connue. earned : ce que la période a rapporté ; une petite facture ne se dit pas.
function owedFact(state, c, earned) {
  const list = state.receivables.filter((r) => r.company === c.id && !r.rep), amount = list.reduce((a, r) => a + r.amount, 0);
  return amount > LETTER.unpaid * Math.max(earned, 1) ? { k: 'owed', amount, due: Math.min(...list.map((r) => r.due)) } : null;
}

// Les faits du mois écoulé (P : sim/periods.js), du plus lourd au plus léger. runs : livraisons ; tax : l'impôt et son
// calcul (null s'il est petit).
function monthFacts(state, c, P, tax) {
  const B = c.lastMonth, months = Math.max(1, Math.round(state.t / (30.4 * D)));
  const earned = Math.max(0, B.fret || 0) + Math.max(0, B.negoce || 0);
  const facts = [];
  for (const key of ['confidence', 'virtue']) {
    const by = c.standingLast?.[key] || {}, net = Object.values(by).reduce((a, b) => a + b, 0);
    const why = Object.entries(by).filter(([k, v]) => Math.sign(v) === Math.sign(net) && (!STANDING_DRIFT.has(k) || k === ON_TIME)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0]?.[0] || null;
    const moved = Math.floor(c[key]) - Math.floor(c[key] - net);
    if (Math.abs(net) >= LETTER.standing) facts.push({ k: key, w: Math.abs(net) * (net < 0 ? 1.5 : 1), now: Math.floor(c[key]), delta: moved || Math.sign(net), why });
  }
  for (const k of COSTS) {
    const cost = -(B[k] || 0), usual = Math.max(0, -(c.total[k] || 0) - cost) / Math.max(1, months - 1);
    if (cost < LETTER.cost * Math.max(earned, 1) || cost < 50000 || (!ALWAYS.has(k) && months > 2 && cost < LETTER.costUsual * usual)) continue;
    facts.push({ k: 'cost', book: k, w: 2 + 10 * (cost / Math.max(earned, cost)), amount: cost });
  }
  // Acheté et pas encore revendu : l'argent est parti, le résultat compte la marchandise à son prix d'achat (core.closeStock).
  const bought = P.book.stock || 0;
  if (bought >= Math.max(100000, LETTER.stock * Math.max(earned, Math.abs(P.result)))) facts.push({ k: 'bought', w: 11, amount: bought });
  const due = state.payments.filter((p) => p.company === c.id).reduce((a, p) => a + p.pay * (1 - p.penalty), 0);
  if (due > LETTER.unpaid * Math.max(earned, 1)) facts.push({ k: 'due', w: 6, amount: due }); // livré, pas encore encaissé : le résultat du mois ne le compte pas
  const owed = owedFact(state, c, earned);
  if (owed) facts.push({ ...owed, w: P.result < 0 ? 12 : 6 }); // en tête quand le mois finit en perte
  if (tax) facts.push({ k: 'tax', w: 2, amount: tax.tax, how: tax.how });
  const was = rankThen(state, c), now = rankNow(state, c);
  if (was != null && was !== now) facts.push({ k: 'rank', w: 3 * Math.abs(was - now), now, was });
  return facts.sort((a, b) => b.w - a.w);
}

// Le trimestre ou l'année : une facture à venir si la période finit en perte, le meilleur navire, la grosse dépense, puis (trimestre) la confiance, la vertu et la victoire
// visée, ou (année) le rang. M : le repère du début ; ask : le navire qui a perdu de l'argent dans l'année.
function spanFacts(state, c, span, P, M, goal, rank) {
  const earned = Math.max(0, P.book.fret || 0) + Math.max(0, P.book.negoce || 0);
  const facts = [P.result < 0 ? owedFact(state, c, earned) : null, bestFact(state, P, M.t)];
  const [book, spent] = COSTS.map((k) => [k, -(P.book[k] || 0)]).sort((a, b) => b[1] - a[1])[0], flow = Object.entries(P.book).reduce((a, [k, v]) => a + (k === 'stock' ? 0 : Math.abs(v)), 0) / 2;
  if (spent >= 50000 && spent >= LETTER.spanCost * flow) facts.push({ k: 'big', book, amount: spent, ship: SHIP_COST[book] ? mainShip(P.ships, SHIP_COST[book], spent) : null, was: M.prev ? Math.max(0, -(M.prev.book[book] || 0)) : null });
  if (span === 'year') facts.push({ k: 'place', now: rank, was: M.rank ?? null, of: activeCompanies(state).length });
  else {
    const R = state.trustReport?.rows.find((x) => x.id === c.id);
    if (R) {
      const step = (now, by) => Math.floor(now) - Math.floor(now - by);
      facts.push({ k: 'trustQ', now: Math.floor(R.trust), delta: step(R.trust, R.delta), onTime: R.onTime, late: R.late }, { k: 'virtueQ', now: Math.floor(R.virtue), delta: step(R.virtue, R.vDelta), why: R.vWhy || null, pay: R.vPay || 0 });
    }
    if (goal) facts.push({ k: 'goal', ...goal, was: M.goal?.path === goal.path ? M.goal.at : null });
  }
  return facts.filter(Boolean);
}
// Le navire qui a le plus perdu dans l'année, et son inspection si elle approche : le conseil de la lettre du 1er janvier, une
// fois par partie (le conseiller ne redit rien, sim/advisors.js).
function loserOf(state, c, P) {
  const x = P.ships.length > 1 ? P.ships.reduce((a, b) => (b.r < a.r ? b : a)) : null;
  if (!x || x.r > -50000 || (state.t - x.from) / D < 120 || !shipById(state, x.id) || !sayOnce(c.advisor, 'loser')) return null;
  const s = shipById(state, x.id), left = surveyDaysLeft(state, s);
  return { ship: x.id, name: x.name, lost: -x.r, survey: left > 0 && left <= LETTER.survey ? s.surveyDue : null };
}
// La victoire visée, une fois le conseiller choisi : sa part faite, ou le rang pour « Le plus riche ».
function goalNow(state, c, rank) {
  if (!c.advisor?.picked) return null;
  const G = advisorGoal(state, c);
  return G.path === 'riche' ? { path: G.path, at: rank, of: G.of } : G.on ? { path: G.path, at: G.frac } : null;
}

// Viktor, sous « La vertu monte » (choix du propriétaire, 2027-01-01 : « the advisor understands that some compromises are necessary early
// game, but doesn't like it ») : une phrase par lettre, chacune une fois par partie, puis plus rien. La deuxième excuse un début de partie :
// passé LETTER.early années, elle se saute. Sur la liste noire, la vertu ne le regarde plus.
function viktorWord(state, c) {
  const A = c.advisor;
  if (A?.id !== 'viktor' || !A.picked || isBlacklisted(c)) return null;
  const key = ['virtue1', yearsDone(state) < LETTER.early && 'virtue2', 'virtue3'].find((k) => k && sayOnce(A, k));
  return key ? { advisor: A.id, text: ADVISOR_LINES.viktor[key] } : null;
}

// La lettre du 1er (sim/game.js monthly, après la clôture des comptes et du rapport du trimestre) : null pour l'ordinateur,
// au lancement, ou quand rien ne s'est passé. Garde le mois en mots pour le Bureau (company.lastLetter) et repart d'un
// nouveau repère.
export function closeLetter(state, c, { runs, tax = null } = {}) {
  if (!c.human || state.t <= 0) return null;
  c.marks ??= newMarks(state, c); // partie d'avant ces lettres : le trimestre et l'année se comptent d'aujourd'hui
  const span = spanDue(state, c), P = periodOf(state, c, c.marks.m), result = bookTotal(c.lastMonth), facts = monthFacts(state, c, P, tax);
  const last = new Date(Date.UTC(yearOf(state.t), dateOf(state.t).getUTCMonth() - 1, 1)), when = { month: last.getUTCMonth(), year: last.getUTCFullYear(), quarter: dateOf(state.t).getUTCMonth() % 3 === 0 };
  const best = bestFact(state, P, c.marks.m.t), said = facts.slice(0, best ? LETTER.office - 1 : LETTER.office);
  c.lastLetter = { ...when, runs, result, facts: best ? [...said, best] : said };
  const rank = rankNow(state, c), goal = goalNow(state, c, rank), M = span === 'year' ? c.marks.y : c.marks.q, S = span === 'month' ? null : periodOf(state, c, M);
  const letter = S ? { ...when, span, runs: S.runs, result: S.result, book: S.book, was: M.prev?.result ?? null, facts: spanFacts(state, c, span, S, M, goal, rank), loser: span === 'year' ? loserOf(state, c, S) : null }
    : { ...when, span, runs, result, facts: facts.slice(0, LETTER.rows) };
  turnMarks(state, c, { extra: { rank, goal }, quarter: span === 'month' ? null : span === 'quarter' ? S : periodOf(state, c, c.marks.q), year: span === 'year' ? S : null });
  if (!letter.runs && !letter.result && (S || !letter.facts.length)) return null;
  if (!state.settings.noLetter && letter.facts.some((f) => (f.k === 'virtue' || f.k === 'virtueQ') && f.delta > 0)) letter.word = viktorWord(state, c);
  return letter;
}
