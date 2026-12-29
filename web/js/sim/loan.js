// Le prêt de la banque au fil des jours (choix du propriétaire, 2026-12-29) : la caisse vide que le crédit libre couvre, et le
// prêt qui se rembourse tout seul le 1er du mois. Emprunter et rembourser à la main : sim/actions.js ; le taux, le plafond : sim/core.js.
import * as act from './actions.js';
import { BANK, creditRoom, loanRate } from './core.js';
import { dayCosts } from './advisorwatch.js';
import { money, num1 } from './format.js';
import { provision } from './pact.js';

export const LOAN = { months: [1, 2, 3], floor: 200000, step: 10000 }; // le prêt qui se rembourse seul : les mois de frais à garder en caisse, au choix ; un mois compte au moins `floor` ; `step` : la tranche de la banque

// Les frais courants d'un mois, d'après le mois dernier (les postes de advisorwatch.dayCosts), au moins LOAN.floor.
export const monthCosts = (c) => Math.max(LOAN.floor, Math.round((30 * dayCosts(c)) / 1e5) * 1e5);
// L'argent promis aux actionnaires pour la réunion de juin (dividende, dédommagement) : jamais donné à la banque, sinon rembourser
// ferait rompre la promesse.
export const promisedCash = (state, c) => (c.pact?.open ? c.pact.open.verdict?.makeGood : provision(state, c)?.pay) || 0;
// Ce que garde la caisse avant de rembourser, pour `months` mois de frais.
const keptCash = (state, c, months = c.autoRepay || LOAN.months[0]) => months * monthCosts(c) + promisedCash(state, c);
// Ce qui partirait à la banque aujourd'hui, si c'était le 1er.
export const spareCash = (state, c, months) => Math.max(0, Math.min(c.debt, Math.floor((c.cash - keptCash(state, c, months)) / LOAN.step) * LOAN.step));

// L'interrupteur du Bureau : `months` mois de frais gardés, 0 pour l'éteindre.
export function setAutoRepay(c, months) {
  c.autoRepay = months;
  return { ok: true };
}

// Le 1er du mois, une fois pris l'impôt et la part des actionnaires (game.dailyClose) : la caisse au-delà de keptCash rembourse le
// prêt des joueurs qui l'ont demandé (company.autoRepay, 0 : non). Les compagnies de l'ordinateur le font déjà (ai.js, brains/base.js treasury).
export function loansMonthly(state, notes) {
  for (const c of state.companies) {
    if (!c.human || c.bankrupt || !c.autoRepay || !(c.debt > 0)) continue;
    const spare = spareCash(state, c);
    if (spare <= 0 || !act.repay(state, c.id, spare).ok) continue;
    notes.push({ kind: 'loanPaid', company: c.id, text: c.debt >= 1000 ? `Prêt : ${money(spare)} remboursés ce 1er du mois, il reste ${money(c.debt)}.` : `Prêt : ${money(spare)} remboursés ce 1er du mois. Vous ne devez plus rien à la banque.` });
  }
}

// Caisse sous zéro chez un joueur : le crédit libre couvre, au taux du prêt ; le découvert (BANK.overdraft) ne commence qu'une fois
// le crédit épuisé (avant le 2026-12-29 : 20 % par an tout de suite, et la banque ne tirait sur le crédit qu'au-delà de seizureLimit).
// Dit une fois, puis de nouveau si la caisse est remontée au-dessus de BANK.lowCash entre-temps. L'ordinateur emprunte lui-même.
export function coverCash(state, c, notes) {
  if (c.cash >= BANK.lowCash) c.creditOn = false;
  if (!c.human || c.cash >= 0 || creditRoom(state, c) < LOAN.step) return;
  const r = act.borrow(state, c.id, Math.ceil(-c.cash / LOAN.step) * LOAN.step);
  if (!r.ok || c.creditOn) return;
  c.creditOn = true;
  notes.push({ kind: 'bankDraw', company: c.id, text: `Caisse vide : votre crédit libre paie la suite, au taux de votre prêt (${num1(loanRate(state, c) * 100)} %/an). Il en reste ${money(creditRoom(state, c))}.` });
}
