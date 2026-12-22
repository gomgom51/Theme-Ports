// Les comptes d'une période (choix du propriétaire, 2026-12-22 : « A quaterly maybe? » puis « Add all five ») : ce que la
// compagnie et chacun de ses navires ont fait depuis un repère. Les comptes ne connaissent que ce mois, le mois dernier et
// le total ; un repère (company.marks) garde les totaux au 1er du mois (m), du trimestre (q) et de l'année (y), et la
// période est la différence. p : le repère de l'année d'avant, pour lire un navire en janvier. Joueurs seulement.
// Lus par sim/letter.js (les lettres), ui/recap.js (journal de bord d'un navire) et ui/panels.js (résultats par an).
import { bookTotal, shipStock, shipsOf } from './core.js';
import { depotStock } from '../data/depot.js';
import { dateOf } from './util.js';

export const PERIOD = {
  quarter: 80, year: 330, // jours : un repère plus jeune (partie d'avant ces lettres) ne fait pas une lettre du trimestre ou de l'année
  young: 90,              // jours : au début de l'année, le journal de bord d'un navire remonte au repère d'avant
};
const D = 24;
const rounded = (b) => Object.fromEntries(Object.entries(b || {}).filter(([, v]) => Math.abs(v) >= 1).map(([k, v]) => [k, Math.round(v)]));
// La marchandise pas encore vendue, à son prix d'achat : dans les cales et à l'entrepôt.
const stockOf = (state, c) => Math.round(shipsOf(state, c.id).reduce((a, s) => a + shipStock(s), 0) + depotStock(c));

// Un navire : son résultat (marchandise à bord comprise), ses voyages, ses milles chargés et à vide, ses heures
// immobilisé et sans ordres, ses réparations et ses sinistres.
function shipMark(ship) {
  const s = ship.st || {}, b = s.book || {}, H = s.h || {};
  return { r: Math.round(bookTotal(b) + shipStock(ship)), n: s.n || 0, laden: Math.round(s.nmL || 0), empty: Math.round(s.nmB || 0), held: H.immobile || 0, wait: H.attente || 0, fix: Math.round(-(b.reparations || 0)), harm: Math.round(-(b.sinistres || 0)) };
}
// extra : ce que la lettre compare d'une période à l'autre (rank, goal, prev ; sim/letter.js).
const markNow = (state, c, extra = {}) => ({ t: state.t, total: rounded(c.total), delivered: c.delivered || 0, stock: stockOf(state, c), ships: Object.fromEntries(shipsOf(state, c.id).map((s) => [s.id, shipMark(s)])), ...extra });
export const newMarks = (state, c) => ({ m: markNow(state, c), q: markNow(state, c), y: markNow(state, c), p: null });

// Ce qu'un navire a fait depuis le repère. Acheté depuis (bought) : depuis son achat. Repris avec une compagnie rachetée :
// null jusqu'au repère suivant, ses comptes ont commencé chez un autre armateur.
function shipSince(ship, M) {
  const m = M.ships[ship.id], x = shipMark(ship), since = ship.st?.since ?? M.t;
  if (!m && since < M.t) return null;
  if (m) for (const k of Object.keys(x)) x[k] -= m[k];
  return { id: ship.id, name: ship.name, bought: !m, from: m ? M.t : since, ...x };
}
// Ce que la compagnie a fait depuis le repère.
export function periodOf(state, c, M) {
  const book = {};
  for (const [k, v] of Object.entries(c.total)) { const d = v - (M.total[k] || 0); if (Math.abs(d) >= 1) book[k] = d; }
  return { book, result: bookTotal(book), runs: Math.max(0, (c.delivered || 0) - M.delivered), stock: stockOf(state, c) - M.stock, ships: shipsOf(state, c.id).map((s) => shipSince(s, M)).filter(Boolean) };
}
// Le mois, le trimestre et l'année se ferment le 1er (sim/letter.js, après les lettres) : le repère repart d'aujourd'hui.
// extra : ce que la prochaine lettre comparera (rang, victoire) ; done : la période qui finit, gardée comme « d'avant ».
export function turnMarks(state, c, { extra = {}, quarter = null, year = null } = {}) {
  const M = c.marks, month = dateOf(state.t).getUTCMonth(), prev = (x) => (x ? { result: Math.round(x.result), book: rounded(x.book) } : null);
  M.m = markNow(state, c);
  if (month % 3 === 0) M.q = markNow(state, c, { ...extra, prev: prev(quarter) });
  if (month === 0) { M.p = { t: M.y.t, ships: M.y.ships }; M.y = markNow(state, c, { ...extra, prev: prev(year) }); }
}
// La période assez longue pour sa lettre, le 1er : 'year', 'quarter', ou 'month' (partie d'avant ces lettres, repère trop jeune).
export function spanDue(state, c) {
  const month = dateOf(state.t).getUTCMonth(), old = (M) => (state.t - M.t) / D;
  return month === 0 && old(c.marks.y) >= PERIOD.year ? 'year' : month % 3 === 0 && old(c.marks.q) >= PERIOD.quarter ? 'quarter' : 'month';
}
// Un navire cette année, pour son journal de bord : depuis le 1er janvier, ou depuis le repère d'avant tant que l'année est
// jeune. null : pas encore de repère, ou un navire repris à une autre compagnie.
export function shipYear(state, c, ship) {
  const M = c.marks;
  if (!M) return null;
  const base = M.p && (state.t - M.y.t) / D < PERIOD.young ? M.p : M.y;
  return shipSince(ship, base);
}
// Ce qu'un navire a surtout transporté depuis une date : deux marchandises au plus, les plus payées de ses derniers voyages.
export function shipGoods(ship, since) {
  const by = {};
  for (const t of ship.st?.trips || []) if (t.good && t.rev > 0 && (t.d1 ?? t.d0) >= since) by[t.good] = (by[t.good] || 0) + t.rev;
  return Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([g]) => g);
}
