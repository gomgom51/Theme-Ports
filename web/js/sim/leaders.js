// Les dirigeants de l'ordinateur (choix du propriétaire, 2026-12-18) : une compagnie de l'IA menée par un personnage
// (data/leaders.js) qui joue pour gagner. Son plan (le chemin de victoire visé) est tiré au début de la partie : A 60 fois
// sur 100, B et C 20 chacun, jamais celui qu'il refuse. Le plan donne le cerveau (sim/brains/, les mêmes que les joueurs
// experts : « l'IA doit être bonne pour ce qu'elle cherche à atteindre, son but avant son style ») et le tempérament de
// l'IA (leaning) que lisent les autres règles (rachats du conquérant, affaires noires de l'ombre…).
// Changer de cap (le propriétaire : « pivoter vers le plan B s'ils voient une occasion et que le plan A ne semble pas
// marcher », jugé comme les conseillers ; puis « ils doivent pouvoir pivoter quand le plan A n'est pas le plus adapté ») :
// à chaque relevé du juge (sim/course.js), son plan ne marche pas deux fois de suite (loin derrière sur ce chemin, ou loin
// derrière le concurrent le plus proche d'une victoire, quelle qu'elle soit) → il passe à un autre de ses plans où il
// est dans la course ; s'il n'y en a pas et qu'il suit un plan B, il revient à son plan A (ce qu'il sait le mieux faire).
// Au plus une fois tous les deux ans. Une nouvelle le dit, sans nommer le plan (les médailles et les alertes à 75 et 90 % montrent déjà où
// va un concurrent, règle n° 1). Les ratés de l'IA (difficulté) restent : sim/brains/base.js.
// Aux niveaux Difficile et Très difficile (data/aistyles.js AI_EXPERTS), les mêmes personnages et les mêmes plans, joués par
// les nouveaux experts (sim/brains/planner.js et ses routes ; choix du propriétaire 2026-12-24).
import { PORTS, PORT_IDS } from '../data/ports.js';
import { LEADER_ROSTER, LEADER_IDS, planA } from '../data/leaders.js';
import { HOURS_PER_DAY, dateOf } from './util.js';
import { news } from './core.js';
import { portKind } from './home.js';
import { victoryOn } from './victory.js';
import { COURSE, courseDue, standOn, otherRoad, raceTop } from './course.js';
import { Expert } from './brains/base.js';
import { counterDenounce } from './brains/counter.js';
import { domination } from './brains/domination.js';
import { reputation } from './brains/reputation.js';
import { legend } from './brains/legend.js';
import { shadow } from './brains/shadow.js';
import { Planner } from './brains/planner.js';
import { ROADS } from './brains/roads/index.js';
import { AI_EXPERTS } from '../data/aistyles.js';

const MONTH = (365 / 12) * HOURS_PER_DAY;
const BRAINS = { domination, reputation, legend, shadow };
const expert = (state) => AI_EXPERTS.includes(state.settings?.difficulty);
const brainOf = (state, plan) => (expert(state) ? ROADS : BRAINS)[plan];
// Le tempérament de l'IA qui va avec chaque plan (sim/ai.js AI_LEANINGS).
export const PLAN_LEANING = { domination: 'conquerant', reputation: 'vertueux', legend: 'batisseur', shadow: 'ombre' };

export const leaderOf = (c) => c?.ai?.leader || null;

// Le plan tiré au début de la partie, parmi les victoires ouvertes (toutes fermées : le plan A, sans effet).
export function rollPlan(rng, id, victories = {}) {
  const plans = Object.entries(LEADER_ROSTER[id].plans).filter(([p]) => victories[p] !== false);
  return plans.length ? rng.weighted(plans) : Object.keys(LEADER_ROSTER[id].plans)[0];
}
// Les dirigeants d'une nouvelle partie : ceux nommés pour un siège, puis, pour chaque siège « au hasard », un dirigeant
// pas encore pris (null quand il n'en reste plus : une IA d'avant les dirigeants).
export function castLeaders(picks, rng) {
  const used = new Set(picks.filter((p) => p && p !== 'random'));
  return picks.map((p) => {
    if (p !== 'random') return p || null;
    const free = LEADER_IDS.filter((id) => !used.has(id));
    if (!free.length) return null;
    const id = free[rng.int(0, free.length - 1)];
    used.add(id);
    return id;
  });
}
// Son port d'attache : le sien, ou, s'il est pris, un port libre de la même nature (même avantage), sinon un port libre.
export function leaderHome(id, taken) {
  const home = LEADER_ROSTER[id].home;
  if (!taken.has(home)) return home;
  const kind = portKind(home);
  return PORT_IDS.find((p) => !taken.has(p) && portKind(p) === kind && !PORTS[p].ice)
    || PORT_IDS.find((p) => !taken.has(p) && !PORTS[p].ice && PORTS[p].size >= 3) || PORT_IDS.find((p) => !taken.has(p));
}
// Ce que garde la sauvegarde (company.ai.leader) : qui, son plan, les relevés « loin derrière » de suite, son dernier
// changement de cap, la mémoire de son cerveau (sim/brains/base.js, objets simples), et quand il a parlé à chaque joueur
// (said), ses phrases déjà dites (used), ce qui s'est passé entre eux (past) et qui est devant (place, sim/leadersay.js).
export const newLeader = (id, plan) => ({ id, plan, far: 0, switched: null, mind: {}, said: {}, used: {}, past: {}, place: {} });

// Le cerveau au travail, gardé d'un appel à l'autre pour cette partie (sa mémoire, elle, est dans la sauvegarde).
const engines = new WeakMap();
function engine(state, ctx, c) {
  const L = c.ai.leader;
  let m = engines.get(state);
  if (!m) engines.set(state, (m = new Map()));
  let x = m.get(c.id);
  if (!x || x.road !== brainOf(state, L.plan) || x.mind !== L.mind || x.ctx !== ctx) {
    x = new (expert(state) ? Planner : Expert)(state, ctx, c.id, brainOf(state, L.plan), { mind: L.mind, leader: true, risk: LEADER_ROSTER[L.id]?.risk });
    m.set(c.id, x);
  }
  return x;
}

// Un navire libre à quai (à la place de sim/ai.js aiShipIdle).
export function leaderShipIdle(state, ctx, rng, ship) {
  if (ship.seized || ship.hijacked) return;
  const x = engine(state, ctx, state.companies[ship.owner]);
  x.rng = rng;
  try { x.shipStep(ship); } finally { x.rng = null; }
}
// Un chargeur malhonnête après une livraison (sim/game.js, à la place du tirage aiDenounces) : le cerveau du dirigeant
// décide, comme celui de l'expert (sa règle denounce, et contre un meneur de l'ombre, counterDenounce). null tant que le
// cerveau n'a pas encore pris son premier jour.
export function leaderDenounces(state, c, incident) {
  const x = engines.get(state)?.get(c.id);
  if (!x || x.road !== brainOf(state, c.ai.leader.plan)) return null;
  return !!(x.brain.denounce?.(x, incident) || counterDenounce(x));
}
// Chaque jour (à la place de sim/ai.js aiDaily, aiPlots et aiTakeover) : le cap le 1er des jours de relevé, puis le
// cerveau (trésorerie, équipages, équipement, flotte, rachats, QG stratégique, défense).
export function leaderDaily(state, ctx, rng, c, notes) {
  if (c.bankrupt || state.over) return;
  if (dateOf(state.t).getUTCDate() === 1 && courseDue(state)) steer(state, c);
  const x = engine(state, ctx, c);
  x.rng = rng;
  try { x.day(notes); } finally { x.rng = null; }
}

// Le cap : garder son plan, ou en changer.
function steer(state, c) {
  const L = c.ai.leader, R = LEADER_ROSTER[L.id];
  const open = Object.keys(R.plans).filter((p) => victoryOn(state, p));
  const closed = !victoryOn(state, L.plan); // sa victoire n'est plus en jeu (une partie qui continue après une victoire)
  const top = raceTop(state, c);
  // Un plan ne marche pas : loin derrière sur ce chemin, ou un concurrent a tout prêt pour une victoire, quel que soit son
  // chemin (COURSE.alarm : 75 %), quand la compagnie n'est pas à mi-route (50 %) du sien. Avant le 2026-12-22 : plus de 25
  // points derrière n'importe qui. Or le respect et la légende rapportent des points dès les premiers mois, le rachat et
  // l'ombre partent de zéro : neuf conquérants sur onze changeaient de plan avant la première victoire (docs/balance/history.md).
  const [ready, half] = COURSE.alarm;
  const fails = (p) => { const s = standOn(state, c, p); return !!s && (s.word === 'far' || (top?.frac >= ready && s.mine < half)); };
  L.far = !closed && fails(L.plan) ? L.far + 1 : 0;
  if (!closed && (L.far < COURSE.switchAfter || (L.switched != null && state.t - L.switched < COURSE.switchEvery * MONTH))) return;
  // Un autre de ses plans où il est dans la course (le plus proche du meneur) ; sinon, d'un plan B, retour au plan A ;
  // sa victoire fermée, le premier encore ouvert.
  const A = planA(L.id);
  const to = otherRoad(state, c, L.plan, open) || (A !== L.plan && open.includes(A) ? A : null) || (closed ? open[0] : null);
  if (!to || to === L.plan) return;
  // Pas pour un plan que le même relevé dirait aussitôt perdu : loin derrière partout, un dirigeant garde son plan (et ses
  // navires de plan) et contre le meneur (sim/brains/counter.js). Avant le 2026-12-19, il changeait tous les deux ans.
  if (!closed && fails(to)) return;
  L.plan = to;
  L.far = 0;
  L.switched = state.t;
  c.ai.leaning = PLAN_LEANING[to];
  L.mind = { wait: L.mind.wait, idle: L.mind.idle, from: L.mind.from, purse: L.mind.purse, purseM: L.mind.purseM, showY: L.mind.showY, base: L.mind.base, k: L.mind.k, sure: L.mind.sure }; // un nouveau cerveau : ses projets repartent de zéro (la bourse, les inscrits du salon et les bénéfices des douze derniers mois restent à la compagnie)
  news(state, `${R.name} (${c.name}) change de cap.`, { company: c.id });
}
