// La première partie (choix du propriétaire, 2026-12-22, « Build all eight moments ») : l'écran s'ouvre au fil du jeu, chaque
// chose le jour où elle commence à compter. Ici, ce qui est ouvert et ce que Petruța conseille ; les paroles et leurs
// moments sont dans ui/guide.js. Une partie sans « première partie » (ou l'interrupteur du menu ☰) montre tout, dès le
// premier jour. Rien de dangereux n'est caché : une alerte urgente ouvre la cloche tout de suite (règle n° 1), et les
// offres douteuses, l'informateur et les pirates de la carte restent en vue (choix du propriétaire).
import { shipsOf } from '../sim/core.js';
import { yearOf, dateOf } from '../sim/util.js';
import { h } from './dom.js';

const DAY = 24;
export const VERSION = 2; // 1 : les bulles de la visite guidée (jusqu'au 2026-12-22)
// La première partie en cours, ou null (tout est ouvert).
export const firstGame = (app) => (app.mode === 'game' && app.state?.guide?.on ? app.state.guide : null);
export const newGuide = (state) => ({ v: VERSION, on: true, done: {}, open: {}, t0: state.t });
// Une partie enregistrée pendant l'ancienne visite : elle continue avec tout l'écran.
export function adoptGuide(state) { if (state.guide && state.guide.v !== VERSION) state.guide = { v: VERSION, on: false, done: {}, open: {}, t0: state.guide.t0 ?? state.t }; }

export const monthsIn = (state) => (yearOf(state.t) - yearOf(state.guide?.t0 ?? 0)) * 12 + dateOf(state.t).getUTCMonth() - dateOf(state.guide?.t0 ?? 0).getUTCMonth();
const mine = (app) => shipsOf(app.state, app.ui.activeCompany);

// Chaque porte et son moment. Une porte ouverte le reste (guide.open), même navire vendu.
const GATES = {
  fleet: (app) => mine(app).length > 0,
  trust: (app, c) => c.delivered > 0,
  port: (app, c) => c.delivered > 0 || app.form.noCargoHere, // l'escale et le départ à vide : au premier retour, ou sans contrat ici
  alerts: (app, c) => c.delivered > 0 || !!document.querySelector('#badge-alerts.urgent:not([hidden])'),
  virtue: (app) => monthsIn(app.state) >= 1, // ou le premier jour où elle est en jeu (openGate)
  office: (app, c) => monthsIn(app.state) >= 1 || c.debt > 0 || c.cash < 0,
  trade: (app) => mine(app).length > 1 || monthsIn(app.state) >= 3, // marchés, opportunités, concurrents, négoce, chantier, équipage
  world: (app) => monthsIn(app.state) >= 2, // journal, ports, ordre des mers
  victory: (app) => monthsIn(app.state) >= VICTORY_MONTHS,
};
export const VICTORY_MONTHS = 6;
export function openGate(app, key) { const g = firstGame(app); if (g) g.open[key] = true; }
export const isOpen = (app, key) => { const g = firstGame(app); return !g || !!g.open[key]; };

// À chaque passage de la visite : ouvrir ce qui doit l'être, et le dire à la feuille de style (body.first, body.o-…).
export function stepGates(app) {
  const g = firstGame(app), body = document.body;
  body.classList.toggle('first', !!g);
  body.classList.toggle('one-medal', !!(app.mode === 'game' && app.state?.guide?.medal));
  if (!g) return;
  const c = app.state.companies[app.ui.activeCompany];
  for (const [key, when] of Object.entries(GATES)) {
    if (!g.open[key] && when(app, c)) g.open[key] = true;
    body.classList.toggle(`o-${key}`, !!g.open[key]);
  }
}

// ---------- Le conseil de Petruța ----------
// Pour les deux premiers contrats, elle en montre un : pas d'embargo, à l'heure avec de la marge, un chargeur solide, puis
// ce qui rapporte le plus par jour. rows : les contrats possibles (ui/panel-ship.js contractsBase).
export function adviseContract(app, rows) {
  if (!firstGame(app) || app.state.companies[app.ui.activeCompany].delivered >= 2) return null;
  const spare = (r) => (r.c.deadline - app.state.t) / DAY - r.est.totalDays;
  const good = rows.filter((r) => !r.c.embargo && !r.c.charity && r.profit > 0 && spare(r) >= 1);
  return good.reduce((a, r) => (!a || r.perDay > a.perDay ? r : a), null)?.c.id ?? null;
}
// Pour le premier navire : le moins cher de ceux qui attendent dans le port, s'il laisse de quoi le réparer ; trois
// annonces montrées, le reste derrière « Voir tous les navires ». list : les annonces à portée, triées (usedTab).
export function adviseShips(app, list) {
  if (!firstGame(app) || mine(app).length || app.form.brokerAll) return null;
  const home = app.state.companies[app.ui.activeCompany].homePort, near = list.filter((l) => l.port === list[0]?.port || l.port === home);
  const pick = near.reduce((a, l) => (!a || l.price < a.price ? l : a), null) || list[0];
  if (!pick) return null;
  return { pick: pick.id, three: [pick, ...list.filter((l) => l !== pick)].slice(0, 3) };
}
export const adviceRibbon = () => h('div.adv-ribbon', 'Le conseil de Petruța');
