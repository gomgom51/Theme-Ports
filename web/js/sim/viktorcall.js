// L'appel à Viktor Grom avant d'appareiller (choix du propriétaire 2026-12-31 : « if he could actually tell you if you gonna get
// caught [...] for a significant price (not only money), that would be great », « a crew point and money is a great idea », « let's say
// he's right 95% of the time »). Pas un pourcentage de plus : oui ou non, pour ce voyage, et qui vous arrête (douane, garde-côtes,
// amende d'embargo, inspecteurs, gang, pirates). Le même prix quel que soit votre conseiller.
// Comment il le sait : le sort du voyage est tiré à l'appel (sim/fate.js) et les contrôles le lisent ; les chances ne changent pas.
// Son prix : un marin (un point d'équipage du navire, sim/crew.js spareSailor : jamais celui qui tient la barre), `fee` de ce que
// coûterait le pire de ces dangers, et le cap moral qui recule (ORDER.moves.viktor).
// Les rivaux ne l'appellent pas (comme Max Mako) : ils pèsent le risque eux-mêmes.
import { PORTS } from '../data/ports.js';
import { book, companyOf, shipById, shipLog } from './core.js';
import { bigDetect } from './bigjob.js';
import { coverReady } from './cover.js';
import { dropStep, spareSailor } from './crew.js';
import { DARK, RANSOM, bailOf, darkFine, darkOddsAt, grudgeAt } from './dark.js';
import * as eco from './economy.js';
import { rngAfter } from './fate.js';
import { money } from './format.js';
import { certRisk, detentionFine, detentionWork, holdSerious, hullRisk, inspectK, inspectionOdds } from './incidents.js';
import { moveOrder, orderK } from './order.js';
import { patrolRisk, patrolSearch } from './patrols.js';
import { boardedCost, boarding, piracyNow, piracyRisk } from './piracy.js';
import { Rng } from './util.js';
import { firstCatch, papersRisk, parcelOdds, sanctionRisk, seizureFine } from './shady.js';
import { favourReady } from './trident/favour.js';

// from, to : il ne se montre que si le voyage a de `from` à `to` de chances de finir arrêté (en dessous, rien à dire ; au-dessus, l'écran
// le dit déjà) ; right : la part de ses réponses qui sont justes, au moins ; fee : sa part du pire de ces dangers ; min : son prix le plus
// bas ; keep : les jours où le sort tiré reste le même pour ce navire et ce port (rappeler ne le change pas).
export const VIKTOR_CALL = { from: 0.1, to: 0.95, right: 0.95, fee: 0.1, min: 10000, keep: 30 };
const D = 24;

// Ce qui peut arrêter ce voyage : { id, p (la chance, celle que la simulation tire), cost } ; dans l'ordre où le navire les rencontre.
// trip : { route, speed, seaDays }. Rien au large d'un mouillage hors des listes, sauf en mer.
function dangersOf(state, ship, to, { route, speed, seaDays }) {
  const co = companyOf(state, ship), out = [], add = (id, p, cost) => { if (p > 0) out.push({ id, p, cost }); };
  const pir = piracyRisk(ship, route, speed, co, orderK(state, 'pirates'), piracyNow(state, ship), !!ship.guardsNext);
  if (pir) add('pirates', pir.attack * (1 - pir.repel), boardedCost(state, ship));
  // Un ami de Viktor (prix du Trident, sim/trident/favour.js) efface déjà la prochaine punition ; la Mafia, la première prise.
  const friend = favourReady(co), hushed = coverReady(co), eta = state.t + seaDays * D, cb = ship.contraband, dk = ship.dark;
  const cbCost = cb ? (hushed ? cb.pay : seizureFine(cb.pay, firstCatch(state, co))) : 0;
  if (cb && !friend) add('patrol', patrolRisk(ship, route, speed)?.caught || 0, cbCost);
  if (PORTS[to].far) return out;
  if (!friend) {
    const s = sanctionRisk(state, ship, to), pr = papersRisk(state, ship, to);
    if (s) add('mark', s.odds, s.fine);
    if (pr) add('papers', pr.odds, pr.fine);
    if (cb && eta <= cb.deadline) add('parcel', parcelOdds(state, ship, to), cbCost);
  }
  if (grudgeAt(state, co, to)) add('gang', DARK.grudgeSeize, eco.shipValue(state, ship) * RANSOM.ship);
  if (friend) return out;
  if (dk && dk.kind !== 'supply' && eta <= dk.deadline) add('dark', dk.big ? bigDetect(state, ship, to) : darkOddsAt(state, ship, to), hushed || dk.kind === 'vip' ? dk.pay : bailOf(state, ship) + darkFine(dk.pay));
  const ins = inspectionOdds(ship, to, eco.ageYears(state, ship), co.virtue ?? 50, inspectK(state, null, state.t), holdSerious(state));
  if (ins.detain) add('held', ins.detain, detentionFine(ship) + detentionWork(state, ship, to, ins.holding.map((e) => e.id)).cost);
  const hull = hullRisk(ship, to), cert = certRisk(ship, to);
  if (hull) add('hull', hull.odds, hull.fine);
  if (cert) add('cert', cert.odds, cert.fine);
  return out;
}

const totalOf = (list) => 1 - list.reduce((a, x) => a * (1 - x.p), 1);
// Le voyage dont il a parlé : quand il change (colis jeté, navire réparé, gardes pris), sa réponse ne vaut plus.
const sigOf = (ship, list) => [...list.map((x) => x.id), ship.guardsNext ? 'gardes' : '', ship.contraband?.id || ''].join();

// Ce que vaut l'appel pour ce voyage : { call } (sa réponse, déjà payée), ou son prix (fee) et le marin qu'il prend (sailor, null :
// personne à donner). null : il n'a rien à dire (trop peu de risque, ou un danger déjà certain).
export function viktorQuote(state, ship, to, trip) {
  if (ship.dark?.kind === 'supply') return null; // la livraison aux pirates se joue avec la marine, au rendez-vous (sim/supplies.js)
  const list = dangersOf(state, ship, to, trip), total = totalOf(list), F = ship.viktor?.[to];
  if (F?.until > state.t && F.sig === sigOf(ship, list)) return { call: F };
  if (total < VIKTOR_CALL.from || total > VIKTOR_CALL.to) return null;
  return { call: null, sailor: spareSailor(ship), fee: Math.max(VIKTOR_CALL.min, Math.round((VIKTOR_CALL.fee * Math.max(...list.map((x) => x.cost))) / 1000) * 1000) };
}

// Le premier danger qui arrête ce voyage selon le sort tiré, ou null : les mêmes tirages que la simulation (sim/fate.js).
function whoStops(state, ship, list, F, { route, speed }) {
  const co = companyOf(state, ship), R = (id) => rngAfter(new Rng(0), [...F.then[id]]);
  return list.find(({ id, p }) => {
    if (id === 'pirates') {
      const r = piracyRisk(ship, route, speed, co, orderK(state, 'pirates'), piracyNow(state, ship), !!ship.guardsNext);
      return F.u.pirates < r.attack && !boarding(R('pirates'), ship, speed, r.worst, co.reputation, !!ship.guardsNext).repelled;
    }
    if (id === 'patrol') {
      const s = F.u.patrol < patrolRisk(ship, route, speed).intercept ? patrolSearch(R('patrol'), ship, speed) : null;
      return !!s && !s.evaded && !s.hidden;
    }
    return F.u[id] < p;
  })?.id || null;
}
const IDS = ['pirates', 'patrol', 'mark', 'papers', 'parcel', 'gang', 'dark', 'held', 'hull', 'cert'];
function drawFate(state, rng) {
  return { until: state.t + VIKTOR_CALL.keep * D, say: null, sig: null, lie: rng.next(), u: Object.fromEntries(IDS.map((id) => [id, rng.next()])),
    then: { pirates: [rng.next(), rng.next(), rng.next(), rng.next()], patrol: [rng.next(), rng.next()] } };
}

// Appeler Viktor : le prix est payé, le sort du voyage tiré (ou relu s'il l'était déjà), et sa réponse gardée : say.who, le danger qui
// arrête le voyage, null si la voie est libre ; lost : le marin parti. Il se trompe rarement : `right` de ses « arrêté » et au moins
// `right` de ses « voie libre » sont justes, quel que soit le risque (la fausse alerte pèse autant que l'arrestation manquée).
export function ringViktor(state, rng, shipId, to, trip) {
  const ship = shipById(state, shipId), q = ship && viktorQuote(state, ship, to, trip);
  if (!q) return { ok: false, msg: 'Viktor Grom n\'a rien à dire de ce voyage.' };
  if (q.call) return { ok: true, call: q.call };
  const company = companyOf(state, ship);
  if (!q.sailor) return { ok: false, msg: 'Cet équipage n\'a personne à lui donner.' };
  if (company.cash < q.fee) return { ok: false, msg: `Il faut ${money(q.fee)} en caisse.` };
  book(state, company, -q.fee, 'discret', ship);
  dropStep(ship);
  moveOrder(state, 'viktor', company.id);
  // Sa réponse compte ce qu'il vient de prendre : un contrebandier de moins cache moins bien le colis.
  const list = dangersOf(state, ship, to, trip), p = totalOf(list), old = ship.viktor?.[to], F = old?.until > state.t ? old : drawFate(state, rng);
  const who = whoStops(state, ship, list, F, trip), rare = p <= 0.5 ? !!who : !who;
  const wrong = F.lie < (1 - VIKTOR_CALL.right) * (rare ? 1 : Math.min(p, 1 - p) / Math.max(p, 1 - p));
  const top = [...list].sort((a, b) => b.p - a.p)[0]?.id;
  Object.assign(F, { sig: sigOf(ship, list), say: { who: wrong ? (who ? null : top) : who, lost: q.sailor } });
  ship.viktor = { ...ship.viktor, [to]: F };
  shipLog(state, ship, `Un marin passe dans l'équipage de Viktor Grom (${money(q.fee)})`);
  return { ok: true, call: F, fee: q.fee };
}
