// Les dirigeants de l'ordinateur parlent aux joueurs (choix du propriétaire, 2026-12-18 : leurs portraits « quand ils
// agissent contre vous, quand ils parent vos coups, ou quand ils les subissent », et ils se vantent près de la victoire).
// Une note 'leader' part au joueur humain ; ui/advisors.js la fait dire dans la boîte qui parle, avec le portrait du
// dirigeant (ui/leaders.js). Les paroles et les moments : data/leaderlines.js. Les crochets : sim/honours.js (un record pris), sim/warroom.js (QG stratégique : le premier coup sous la table sur ses navires, le scandale), sim/plots.js (tuyau à la douane),
// sim/takeover.js (offres de rachat, créances), sim/victory.js (alertes à 75 et 90 % : la vantardise), sim/brains/counter.js (il
// se met à vous contrer).
// Pas un disque rayé (règle des conseillers) : un coup parle une fois (son premier coup), jamais à
// chaque coup ; et un dirigeant ne reparle pas au même joueur avant LEADER_TALK.gap jours, sauf pour ce qui ne revient
// pas souvent (LOUD : son offre, ses alertes, le début de ses contres).
import { HOURS_PER_DAY } from './util.js';
import { LEADER_LINES } from '../data/leaderlines.js';

export const LEADER_TALK = { gap: 20 }; // jours entre deux paroles d'un dirigeant au même joueur
const LOUD = new Set(['bid', 'claim', 'brag1', 'brag2', 'counter']);

// `from` (compagnie d'un dirigeant) parle à `to` (un joueur humain) : vrai si la parole part. x : { days, record, ship,
// goal } ; notes : la liste du jour (sinon la parole part le lendemain, après la note qui dit les faits).
export function leaderSay(state, from, to, event, x = {}, notes = null) {
  const L = from?.ai?.leader;
  if (!L || from.bankrupt || !to?.human || to.bankrupt) return false;
  const line = LEADER_LINES[L.id]?.[event];
  if (!line) return false;
  const said = (L.said ??= {});
  if (!LOUD.has(event) && state.t - (said[to.id] ?? -1e9) < LEADER_TALK.gap * HOURS_PER_DAY) return false;
  said[to.id] = state.t;
  (notes || (state.queuedNotes ??= [])).push({ kind: 'leader', company: to.id, leader: L.id, by: from.id, path: L.plan, event, text: line(x) });
  return true;
}
