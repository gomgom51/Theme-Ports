// La première partie (choix du propriétaire, 2026-12-22, « Build all eight moments ») : l'écran s'ouvre au fil du jeu, chaque
// chose le jour où elle commence à compter. Ici, ce qui est ouvert et ce que Petruța conseille ; les paroles et leurs
// moments sont dans ui/guide.js. Une partie sans « première partie » (ou l'interrupteur du menu ☰) montre tout, dès le
// premier jour. Rien de dangereux n'est caché : une alerte urgente ouvre la cloche tout de suite (règle n° 1), et les
// offres douteuses, l'informateur et les pirates de la carte restent en vue (choix du propriétaire).
import { shipsOf } from '../sim/core.js';
import { pointsEarned } from '../sim/crew.js';
import { yearOf, dateOf } from '../sim/util.js';
import { startPort } from '../sim/home.js';
import { paymentRisk } from '../sim/clients.js';
import { foulPlay } from '../sim/payments.js';
import { orderBand, orderOf } from '../sim/order.js';
import { h } from './dom.js';

const DAY = 24;
export const VERSION = 2; // 1 : les bulles de la visite guidée (jusqu'au 2026-12-22)
// La première partie en cours, ou null (tout est ouvert).
export const firstGame = (app) => (app.mode === 'game' && app.state?.guide?.on ? app.state.guide : null);
export const newGuide = (state) => ({ v: VERSION, on: true, done: {}, open: {}, t0: state.t });
// Une partie enregistrée pendant l'ancienne visite : elle continue avec tout l'écran.
export function adoptGuide(state) { if (state.guide && state.guide.v !== VERSION) state.guide = { v: VERSION, on: false, done: {}, open: {}, t0: state.guide.t0 ?? state.t }; }

const monthsIn = (state) => (yearOf(state.t) - yearOf(state.guide?.t0 ?? 0)) * 12 + dateOf(state.t).getUTCMonth() - dateOf(state.guide?.t0 ?? 0).getUTCMonth();
const mine = (app) => shipsOf(app.state, app.ui.activeCompany);

// Chaque porte et son moment. Une porte ouverte le reste (guide.open), même navire vendu.
const GATES = {
  fleet: (app) => mine(app).length > 0,
  trust: (app, c) => c.delivered > 0,
  port: (app, c) => c.delivered > 0 || app.form.noCargoHere, // l'escale et le départ à vide : au premier retour, ou sans contrat ici
  alerts: (app, c) => c.delivered > 0 || !!document.querySelector('#badge-alerts.urgent:not([hidden])'),
  virtue: (app) => monthsIn(app.state) >= 1, // ou le premier jour où elle est en jeu (openGate)
  office: (app, c) => monthsIn(app.state) >= 1 || c.debt > 0 || c.cash < 0,
  crew: (app) => mine(app).some((s) => pointsEarned(s) > 0) || monthsIn(app.state) >= 3, // l'onglet Équipage : dès le premier point gagné
  // Le deuxième navire ouvre une chose à la fois (choix du propriétaire, 2026-12-22, après l'essai de la première heure : tout
  // arrivait le même jour) : le classement, puis à la livraison suivante les marchés et le négoce (à celle d'après si elle vient
  // d'ouvrir l'onglet Équipage, qui a son film), puis les opportunités.
  rivals: (app) => mine(app).length > 1 || monthsIn(app.state) >= 3,
  trade: (app, c, g) => isOpen(app, 'rivals') && (c.delivered > Math.max(g.at.rivals.n, g.at.crew?.n ?? 0) || waited(app, 'rivals')),
  opps: (app, c, g) => g.oppsReach && isOpen(app, 'trade') && (!!g.done.commerce || waited(app, 'trade')), // la première qu'il peut saisir (ui/opps.js)

  world: (app) => monthsIn(app.state) >= 2, // journal, ports
  order: (app) => isOpen(app, 'trade') && outOfBalance(app.state), // la jauge de l'ordre des mers : le jour où elle change quelque chose, ou à la dernière carte (openAll)
  // Le but : après le premier mois, dans la première lettre (ui/letter.js) ; remis à plus tard, ou sans lettres, il se choisit
  // un mois après (choix du propriétaire, 2026-12-22 : au bout de six mois, le débutant jouait encore sans savoir pourquoi).
  victory: (app) => monthsIn(app.state) >= 2 || (monthsIn(app.state) >= 1 && !!app.state.settings.noLetter),
  // Deux onglets du Bureau qui ne servent pas tout de suite (choix du propriétaire, 2026-12-22). Le pacte : au troisième
  // navire, ou le 1er juin (la réunion est fin juin ; la pastille du haut, elle, reste). Le QG stratégique : un concurrent
  // passe 75 % d'une victoire, quelqu'un vous frappe, ou vous allez voir comment l'affaiblir (officePanel, ui/panel-office.js).
  pact: (app) => mine(app).length > 2 || dateOf(app.state.t).getUTCMonth() >= JUNE || yearOf(app.state.t) > yearOf(app.state.guide.t0),
  war: (app, c) => !!c.warHit || app.state.companies.some((o) => o !== c && !o.bankrupt && Object.values(o.victoryMarks || {}).some((step) => step > 0)),
};
// Une porte ouverte depuis un mois : la suivante n'attend plus.
const waited = (app, key) => app.state.t - app.state.guide.at[key].t >= 30 * DAY;
const JUNE = 5;
// La fin de la première partie guidée, tout ouvert : six mois, et deux semaines (pas le jour de la réunion des actionnaires,
// fin juin, sim/pact.js, la grosse fenêtre de l'été).
const END_DAYS = 196;
export const guideOver = (state) => state.t - state.guide.t0 >= END_DAYS * DAY;
// La jauge de l'ordre des mers (choix du propriétaire, 2026-12-22) : en Équilibre, elle ne change rien ; pendant la première partie,
// elle ne s'ouvre qu'à sa première sortie.
const outOfBalance = (state) => orderBand(orderOf(state)) !== 0;
// La dernière carte (« Tout l'écran est ouvert ») ouvre vraiment tout, le jour où elle est dite : les portes encore fermées, les médailles des
// autres victoires et le cap moral (choix du propriétaire, 2026-12-30 ; elles attendaient la fin de l'année et la première sortie d'Équilibre).
export const openAll = (app) => { const g = firstGame(app); if (g && !g.open.all) { g.open.all = true; stepGates(app); } };
export function openGate(app, key) { const g = firstGame(app); if (g) g.open[key] = true; }
export const isOpen = (app, key) => { const g = firstGame(app); return !g || !!g.open.all || !!g.open[key]; };

// À chaque passage de la visite : ouvrir ce qui doit l'être, et le dire à la feuille de style (body.first, body.o-…).
export function stepGates(app) {
  const g = firstGame(app), part = !!g && !g.open.all, body = document.body;
  body.classList.toggle('first', part);
  // Après le choix de la victoire, sa médaille seule (et celle d'un concurrent qui approche) jusqu'à la dernière carte.
  const medal = (part && g.medal) || '';
  if (body.dataset.medal !== medal) body.dataset.medal = medal;
  body.classList.toggle('no-order', part && !g.open.order);
  if (!g) return;
  const c = app.state.companies[app.ui.activeCompany];
  g.at ??= {}; // le jour où chaque porte s'est ouverte, et combien de livraisons étaient faites
  if (g.open.trade && !g.at.trade) for (const key of ['rivals', 'trade', 'opps']) openAt(g, key, app.state.t, c); // partie d'avant : ces trois-là s'ouvraient ensemble
  for (const [key, when] of Object.entries(GATES)) {
    if (g.open[key] ? !g.at[key] : when(app, c, g)) openAt(g, key, app.state.t, c);
    body.classList.toggle(`o-${key}`, !!g.open[key]);
  }
}
function openAt(g, key, t, c) { g.open[key] = true; g.at[key] = { t, n: c.delivered }; }

// Les annonces d'affaires à saisir ne surgissent pas tant que leur coin de l'écran est fermé (elles y seront le jour où il
// s'ouvre). Jamais un risque, une perte ou une offre douteuse : ceux-là se disent dès le premier jour.
const QUIET = { trade: ['broker', 'goldenTaken', 'order'], opps: ['tender', 'tenderDelivered', 'tenderCommit', 'lot', 'lotSold', 'lotCommit', 'auction', 'yarddeal', 'aid', 'sequel', 'seajob', 'jobTaken'], world: ['newgood', 'techshow'] };
export const quietNote = (app, n) => !!firstGame(app) && Object.entries(QUIET).some(([gate, kinds]) => kinds.includes(n.kind) && !isOpen(app, gate));

// ---------- Le conseil de Petruța ----------
// Pour les deux premiers contrats, elle en montre un : pas d'embargo, à l'heure avec de la marge, un chargeur solide, puis
// ce qui rapporte le plus par jour. rows : les contrats possibles (ui/panel-ship-contracts.js contractsBase).
const CALM_SHARE = 0.5, WORTH_SHARE = 0.25;
export function adviseContract(app, rows) {
  if (!firstGame(app) || app.state.companies[app.ui.activeCompany].delivered >= 2) return null;
  const me = app.state.companies[app.ui.activeCompany], sure = (r) => paymentRisk(app.state, me, r.c.client).bankrupt < 0.02;
  const spare = (r) => (r.c.deadline - app.state.t) / DAY - r.est.totalDays;
  const good = rows.filter((r) => !r.c.embargo && !r.c.charity && !r.c.special && r.profit > 0 && spare(r) >= 1 && sure(r) && foulPlay(app.state, me, r.c) !== 'faillite');
  // Petruța connaît ses chargeurs : d'abord ceux qui paieront sans histoire (sim/payments.js foulPlay) et laissent de la marge, tant qu'ils
  // rapportent au moins CALM_SHARE du meilleur par jour (essai du 2026-12-29 : son cadre doré montrait 2 982 $ en 23 jours, à côté de 81 k$ en 4).
  const most = Math.max(...good.map((r) => r.perDay)), calm = good.filter((r) => spare(r) >= 2 && !foulPlay(app.state, me, r.c) && r.perDay >= CALM_SHARE * most);
  const pick = (calm.length ? calm : good).reduce((a, r) => (!a || r.perDay > a.perDay ? r : a), null);
  // Rien d'honnête à montrer (moins de WORTH_SHARE du meilleur contrat ordinaire, tenu à l'heure ou non) : elle se tait, plutôt que de dorer un mauvais.
  const top = Math.max(...rows.filter((r) => !r.c.embargo && !r.c.charity && !r.c.special).map((r) => r.perDay));
  return pick && pick.perDay >= WORTH_SHARE * top ? pick.c.id : null;
}
// Pour le premier navire : le moins cher de ceux qui attendent dans le port, remise en état comprise ; trois annonces
// montrées, le reste derrière « Voir tous les navires ». list : les annonces à portée, triées (usedTab).
// info(l) : { cost (prix et remise en état), safe (assurable, pas d'inspection en vue) }.
export function adviseShips(app, list, info) {
  if (!firstGame(app) || mine(app).length || app.form.brokerAll || !list.length) return null;
  const home = startPort(app.state.companies[app.ui.activeCompany].homePort), best = (ls) => ls.reduce((a, l) => (!a || info(l).cost < info(a).cost ? l : a), null);
  const near = list.filter((l) => l.port === home), pick = best(near.filter((l) => info(l).safe)) || best(near) || best(list);
  return { pick: pick.id, three: [pick, ...list.filter((l) => l !== pick)].slice(0, 3) };
}
export const adviceRibbon = () => h('div.adv-ribbon', 'Le conseil de Petruța');
