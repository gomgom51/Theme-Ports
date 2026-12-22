// La lettre du mois (choix du propriétaire, 2026-12-22 : « just focusing on the important parts. really good. we need more of
// that in the game ») : ce que le mois a rapporté, puis les deux choses qui ont le plus compté, et rien d'autre. Le reste
// se lit au survol ou au Bureau. Elle remplace les mots du 1er du mois (bilan des deux notes, impôt, rapport du trimestre) ;
// ui/letter.js la montre avec le conseil du mois de votre conseiller (sim/advisors.js).
import { bookTotal, STANDING_DRIFT, ON_TIME } from './core.js';
import { yearOf, dateOf } from './util.js';

export const LETTER = {
  rows: 2,          // les choses qui ont compté, en plus du résultat
  standing: 1,      // une note qui a bougé d'au moins tant de points
  cost: 0.12,       // une dépense dont on parle : au moins cette part des recettes du mois…
  costUsual: 1.6,   // … et tant de fois sa moyenne depuis le début
  days: 28,         // le classement comparé à celui d'il y a tant de jours (company.history, relevé chaque semaine)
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

// Les faits du mois écoulé, relevés le 1er (sim/game.js monthly, après la clôture des comptes). book : les comptes du
// mois ; runs : livraisons ; log : causes des deux notes ; tax : l'impôt et son calcul (null s'il est petit).
export function monthLetter(state, c, { runs, tax = null } = {}) {
  const B = c.lastMonth, months = Math.max(1, Math.round(state.t / (30.4 * D)));
  const earned = Math.max(0, B.fret || 0) + Math.max(0, B.negoce || 0), result = bookTotal(B);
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
  const due = state.payments.filter((p) => p.company === c.id).reduce((a, p) => a + p.pay * (1 - p.penalty), 0);
  if (due > 0.1 * Math.max(earned, 1)) facts.push({ k: 'due', w: 6, amount: due }); // livré, pas encore encaissé : le résultat du mois ne le compte pas
  if (tax) facts.push({ k: 'tax', w: 2, amount: tax.tax, how: tax.how });
  const was = rankThen(state, c), now = rankNow(state, c);
  if (was != null && was !== now) facts.push({ k: 'rank', w: 3 * Math.abs(was - now), now, was });
  facts.sort((a, b) => b.w - a.w);
  const last = new Date(Date.UTC(yearOf(state.t), dateOf(state.t).getUTCMonth() - 1, 1));
  return { month: last.getUTCMonth(), year: last.getUTCFullYear(), runs, earned, result, facts: facts.slice(0, LETTER.rows), quarter: dateOf(state.t).getUTCMonth() % 3 === 0 };
}
