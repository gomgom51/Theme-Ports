// Les dirigeants de l'ordinateur parlent aux joueurs (choix du propriétaire, 2026-12-18 : leurs portraits « quand ils
// agissent contre vous, quand ils parent vos coups, ou quand ils les subissent », et ils se vantent près de la victoire).
// Une note 'leader' part au joueur humain ; ui/advisors.js la fait dire dans la boîte qui parle, avec le portrait du
// dirigeant (ui/leaders.js). Les paroles et les moments : data/leaderlines.js. Les crochets : sim/honours.js et sim/reopen.js (un
// record pris), sim/warroom.js, sim/forcedsale.js et sim/reopen.js (QG stratégique : un coup signé, le premier coup sous la table
// sur ses navires, le scandale), sim/plots.js (tuyau à la douane), sim/takeover.js (offres de rachat, créances), sim/victory.js
// (alertes à 75 et 90 % : la vantardise), sim/brains/counter.js (il se met à vous contrer), sim/actions.js (ce que vous regardiez,
// et le film de ses achats), sim/trident.js (la nuit du Trident), leaderRanks ci-dessous (le classement).
// Pas un disque rayé (règle des conseillers) : un coup parle une fois (son premier coup), jamais à chaque coup ; chaque phrase d'un
// moment à trois phrases sert une fois par partie, puis il se tait sur ce moment ; et LEADER_TALK espace les paroles, sauf
// pour ce qui ne revient pas souvent (LOUD : son offre, sa créance, ses alertes, le début de ses contres) ou répond à votre signature.
// Il se souvient (choix du propriétaire, 2026-12-29) : ce qui se passe entre lui et un joueur se garde, parole ou pas
// (`ai.leader.past`), revient dans ses paroles (data/leadermemory.js) et sur sa carte au classement (betweenYou).
import { HOURS_PER_DAY, formatDate, formatDay, monthName, rand01, yearOf } from './util.js';
import { LEADER_LINES } from '../data/leaderlines.js';
import { LEADER_MEMORY, BETWEEN } from '../data/leadermemory.js';
import { LEADER_ROSTER } from '../data/leaders.js';
import { TRIDENT_BRAGS } from '../data/leadertrident.js';

// gap : jours entre deux paroles d'un dirigeant au même joueur ; apart : entre deux dirigeants ; quiet : le silence du début de
// partie ; keep : combien de moments chacun garde en mémoire ; back : jusqu'où il remonte.
export const LEADER_TALK = { gap: 20, apart: 7, quiet: 30, keep: 12, back: 370 };
const D = HOURS_PER_DAY;
const LOUD = new Set(['bid', 'claim', 'brag1', 'brag2', 'counter', 'moveOn']);

const rulers = (state) => state.companies.filter((c) => c.ai?.leader && !c.bankrupt);
const players = (state) => state.companies.filter((c) => c.human && !c.bankrupt);
function mayTalk(state, L, to, event) {
  if (LOUD.has(event)) return true;
  if (state.t < LEADER_TALK.quiet * D || state.t - (L.said[to.id] ?? -1e9) < LEADER_TALK.gap * D) return false;
  return rulers(state).every((c) => state.t - (c.ai.leader.said[to.id] ?? -1e9) >= LEADER_TALK.apart * D);
}

// Le joueur a choisi la capitaine rousse (company.mood : herJolly, herFierce… ; ui/captains.js) : on lui parle au féminin.
const isHer = (c) => !!c.mood?.startsWith('her');

// Ce qu'il dit de ce moment : un souvenir qui s'y prête, sinon une de ses phrases, jamais deux fois la même ; null : il se tait.
function words(state, L, to, event, facts) {
  const x = { ...facts, her: isHer(to) }, used = (L.used[to.id] ??= {}), kept = remembers(state, L, to, event, x, used);
  if (kept) return kept;
  const lines = LEADER_LINES[L.id]?.[event];
  if (!Array.isArray(lines)) return lines?.(x) ?? null;
  const n = used[event] || 0;
  if (n >= lines.length) return null;
  used[event] = n + 1;
  const from = event === 'moveOn' ? 0 : Math.floor(rand01(state.seed, 'parole', L.id, event) * lines.length); // à votre signature, sa première réponse d'abord
  return lines[(from + n) % lines.length](x);
}
// Un souvenir : l'inverse d'aujourd'hui s'il vous l'avait fait (turned), ou ce que vous lui aviez fait et sa réponse (then, now).
const TURNED = { overtaken: 'passed', lostRecord: 'record', lostTrident: 'trident' };
function remembers(state, L, to, event, x, used) {
  const M = LEADER_MEMORY[L.id], before = TURNED[event], then = M?.then;
  if (!M || used[`now:${event}`] || !(before || M.now[event])) return null;
  const p = L.past[to.id]?.findLast((o) => (before ? o.k === before : then[o.k] && !used[`then:${o.k}`]) && farEnough(state, o));
  if (!p) return null;
  used[`now:${event}`] = 1;
  const m = monthOf(state, p.t);
  if (before) return M.turned[event]({ ...x, m, now: monthName(state.t) });
  used[`then:${p.k}`] = 1;
  return `${then[p.k]({ m, record: p.n, move: p.n })} ${M.now[event](x)}`;
}
// Pas le mois même (« En mai » se dirait en mai) ; un trident se rappelle d'un été à l'autre (« l'été dernier »).
const farEnough = (state, o) => state.t - o.t <= LEADER_TALK.back * D
  && (/trident/i.test(o.k) ? yearOf(o.t) !== yearOf(state.t) : monthOf(state, o.t) !== monthName(state.t));
const monthOf = (state, t) => (yearOf(t) === yearOf(state.t) ? monthName(t) : `${monthName(t)} de l'an dernier`);

// Ce qui se passe entre lui et un joueur, gardé.
function keep(L, to, moment) {
  const past = (L.past[to.id] ??= []);
  past.push(moment);
  if (past.length > LEADER_TALK.keep) past.shift();
}

// `from` (compagnie d'un dirigeant) parle à `to` (un joueur humain) : vrai si la parole part. x : { days, record, ship, move, port,
// what, goal, t (quand c'est arrivé) } ; notes : la liste du jour (sinon la parole part le lendemain, après la note qui dit les faits).
export function leaderSay(state, from, to, event, x = {}, notes = null) {
  const L = from?.ai?.leader;
  if (!L || from.bankrupt || !to?.human || to.bankrupt) return false;
  const text = mayTalk(state, L, to, event) ? words(state, L, to, event, x) : null;
  if (BETWEEN[event]) keep(L, to, { k: event, t: x.t ?? state.t, n: x.record ?? x.move ?? x.ship ?? x.port ?? null, said: !!text });
  if (!text) return false;
  L.said[to.id] = state.t;
  (notes || (state.queuedNotes ??= [])).push({ kind: 'leader', company: to.id, leader: L.id, by: from.id, path: L.plan, event, text, ...(event === 'moveOn' ? { title: x.move } : {}) });
  return true;
}

// Un coup du QG stratégique signé : le dirigeant qui le joue le dit au joueur visé ; celui qui le reçoit d'un joueur lui répond aussitôt
// (choix du propriétaire, 2027-01-01), le nom du coup au-dessus de sa phrase, et s'en souvient.
export function leaderSigned(state, payers, target, move) {
  for (const id of payers) { leaderSay(state, state.companies[id], target, 'official', { move }); leaderSay(state, target, state.companies[id], 'moveOn', { move }); }
}

// Un coup sous la table qui s'ébruite : il sait enfin qui. Pas de signature, pas de réponse : il s'en souvient.
export function leaderLearns(state, from, to, move) {
  const L = from?.ai?.leader;
  if (L && !from.bankrupt && to?.human && !to.bankrupt) keep(L, to, { k: 'moveOn', t: state.t, n: move, said: false });
}

// La nuit du Trident (sim/trident.js gala), pour ceux qui y ont tous les deux pris part (une ligne qui compte au tableau de l'été) :
// vous l'avez gagné, il le dit ; lui, il s'en souvient seulement, sa phrase est sur la carte du soir (tridentBrag). winners : le
// vainqueur, ou toute son équipe.
export function leaderTrident(state, winners, rows, notes) {
  const joined = new Set([...winners, ...rows.filter((r) => r.ok || r.v > 0).flatMap((r) => r.all || [r.cid])]), won = (c) => winners.includes(c.id);
  for (const from of rulers(state)) for (const to of players(state)) {
    if (!joined.has(from.id) || !joined.has(to.id) || won(from) === won(to)) continue;
    if (won(from)) keep(from.ai.leader, to, { k: 'trident', t: state.t, n: null, said: true });
    else leaderSay(state, from, to, 'lostTrident', {}, notes);
  }
}
// La phrase du dirigeant qui gagne le Trident, pour la carte du soir (ui/challenge.js nightCard) : toujours, sans attente, que les
// joueurs aient pris part ou non ; dans une équipe, celui qui en est. null : pas de dirigeant, ou un joueur a gagné avec lui.
// Il vient de parler : LEADER_TALK compte à partir de là. key : le jeu (data/leadertrident.js).
export function tridentBrag(state, winners, key) {
  const team = winners.map((id) => state.companies[id]), L = team.find((c) => c.ai?.leader)?.ai.leader, line = TRIDENT_BRAGS[L?.id]?.[key];
  if (!line || team.some((c) => c.human)) return null;
  for (const c of players(state)) L.said[c.id] = state.t;
  return { leader: L.id, text: typeof line === 'function' ? line({ her: players(state).every(isHer) }) : line }; // la carte est la même pour tous les joueurs
}

// Le classement (valeur nette), à chaque relevé de la semaine (sim/game.js recordHistory) : une place gagnée ou perdue compte quand
// deux relevés de suite la montrent, donc une semaine. Le premier mois, il regarde sans rien dire ni retenir.
export function leaderRanks(state, notes) {
  for (const from of rulers(state)) for (const to of players(state)) {
    const [was, now] = from.history.slice(-2), [mineWas, mineNow] = to.history.slice(-2), place = from.ai.leader.place;
    if (!now || !mineNow) continue;
    const ahead = Math.sign(now.nw - mineNow.nw), known = place[to.id];
    if (!ahead || ahead !== Math.sign(was.nw - mineWas.nw) || known === ahead) continue;
    place[to.id] = ahead;
    if (known != null && state.t >= LEADER_TALK.quiet * D) leaderSay(state, from, to, ahead > 0 ? 'passed' : 'overtaken', { t: was.t }, notes);
  }
}
// Il a dit lui-même à ce joueur qu'il le dépassait, depuis cette date ? Le conseiller n'a plus à le dire (sim/advisorwatch.js rank).
export const toldPassed = (from, to, since) => !!from?.ai?.leader?.past[to.id]?.some((o) => o.k === 'passed' && o.said && o.t >= since - LEADER_TALK.apart * D);

// Un dirigeant prend ce qu'un joueur regardait (`seenOpps` : l'affaire en or, la mission ou le navire qu'il a ouverts) : vrai s'il le dit.
export function leaderTook(state, from, keys, event, x) {
  if (!from.ai?.leader) return false;
  return players(state).filter((c) => keys.some((k) => c.seenOpps?.[k] != null)).map((c) => leaderSay(state, from, c, event, x)).some(Boolean);
}
// Sa phrase dans le film de son achat (ui/notes-rivals.js, note 'rivalship') : pas une parole de plus, le film passe déjà.
export function leaderBought(state, from) {
  const L = from.ai?.leader, to = players(state)[0];
  return L && to && state.t >= LEADER_TALK.quiet * D ? words(state, L, to, 'bought', {}) : null;
}

// Sur sa carte au classement : les deux derniers moments entre lui et ce joueur ; null pour une compagnie sans dirigeant.
export function betweenYou(state, from, to) {
  const L = from.ai?.leader;
  if (!L || !to?.human) return null;
  const say = (o) => BETWEEN[o.k][LEADER_ROSTER[L.id].she ? 1 : 0]({ d: yearOf(o.t) === yearOf(state.t) ? formatDay(o.t) : formatDate(o.t, true), n: o.n });
  const [last, before] = (L.past[to.id] || []).slice(-2).reverse().map(say);
  return !last ? 'Entre vous : rien encore.' : before ? `Entre vous : ${last} ; ${before}.` : `Entre vous : ${last}.`;
}
