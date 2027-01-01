// La spécialité de chaque conseiller, quel que soit celui que le joueur a choisi (demande du propriétaire, 2026-12-31 : « it would be cool
// if every advisor is appearing for their specialty ») : Petruța forme les équipages avancés et mène la première partie (ui/guide.js), Viktor
// forme ceux d'élite et vend ce qu'il sait d'un voyage (sim/viktorcall.js), Max Mako vend ses prix (sim/maxcall.js), Grace annonce les aides
// d'urgence, Leo le progrès de l'année au salon naval (ui/tech.js). Chacun ne parle que là, avec une raison (« advisors shouldn't speak on
// every screen without having a good reason to »), et ne donne aucun avantage à qui l'a choisi.
import { SHIP_TYPES } from '../data/ships.js';
import { closedCanals, distanceInfo } from './context.js';
import { portName, shipsOf } from './core.js';
import { TRAINING } from './crew.js';
import { fitsPort, holdFor, portHandles } from './economy.js';
import { shipDwt } from './tech.js';

const D = 24;

// ---------- Grace : une aide d'urgence qu'un de vos navires peut porter ----------
// Un appel à l'aide ouvert dans le monde (sim/dark.js openAid) qu'un navire de la compagnie peut servir : la bonne cale, assez grand, il
// entre dans les deux ports, il est au chargement avant la fin de l'offre et livre à temps. to : seulement les appels de ce port. Rend
// { contract, ship, t (l'heure où il est au chargement) }, le navire qui y est le plus tôt, ou null : on ne parle jamais d'une aide impossible.
export function aidWay(state, c, to = null) {
  const free = shipsOf(state, c.id).filter((s) => s.status !== 'laidup' && !s.seized && !s.hijacked && !(s.status === 'port' && (s.cargo || s.dark)));
  let best = null;
  for (const k of state.contracts) {
    if (!k.charity || k.charity.relief || k.charity.reef || k.takenBy != null || !(k.expires > state.t) || (to && k.to !== to)) continue;
    for (const s of free) {
      const T = SHIP_TYPES[s.type], hold = holdFor(s.type, k.good);
      if (!hold || shipDwt(s) < k.qty || ![k.from, k.to].every((p) => fitsPort(p, s) && portHandles(p, hold))) continue;
      const at = s.status === 'sea' ? s.voyage.to : s.port, since = s.status === 'sea' ? s.voyage.eta : Math.max(state.t, s.busyUntil || 0), closed = closedCanals(state, s);
      const there = at === k.from ? { nm: 0 } : distanceInfo(at, k.from, closed), leg = distanceInfo(k.from, k.to, closed);
      const t = there ? since + there.nm / T.speed : Infinity;
      if (leg && t <= k.expires && leg.nm / T.maxSpeed < (k.charity.leg ?? Infinity) && (!best || t < best.t)) best = { contract: k, ship: s, t };
    }
    if (best && !to) return best; // le premier appel servable suffit à l'étape de Grace (sim/advisors.js)
  }
  return best;
}
// Ses trois fins, à tour de rôle, une par appel (c.aidWord : le dernier annoncé, { key, n } ; relu le même jour ou plus tard, la même fin).
const AID_ENDS = ['Allons-y !', 'On nous attend !', 'Ils comptent sur nous !'];
function aidEnd(c, n) {
  const key = `${n.port}:${n.until}`;
  if (c.aidWord?.key !== key) c.aidWord = { key, n: c.aidWord ? (c.aidWord.n + 1) % AID_ENDS.length : 0 };
  return AID_ENDS[c.aidWord.n];
}
// Ce que Grace annonce (note 'aid' : port, cause), ou null si aucun de vos navires ne peut y aller (le message ordinaire suffit alors).
export function graceAid(state, c, n) {
  const way = n.cause ? aidWay(state, c, n.port) : null;
  if (!way) return null;
  const days = Math.ceil((way.t - state.t) / D), from = portName(way.contract.from), end = aidEnd(c, n);
  return days > 1 ? `${n.cause} à ${portName(n.port)} ! L'aide est prête à ${from}, votre ${way.ship.name} y est dans ${days} jours. ${end}`
    : days > 0 ? `${n.cause} à ${portName(n.port)} ! L'aide est prête à ${from}, votre ${way.ship.name} y est demain. ${end}`
    : `${n.cause} à ${portName(n.port)} ! L'aide est prête à ${from}, votre ${way.ship.name} est sur place. ${end}`;
}

// ---------- Petruța et Viktor : les deux formations ----------
// Qui forme à chaque niveau d'équipage, et ce qu'il dit la première fois qu'on lui confie des marins.
export const TRAINER = { 1: 'petruta', 2: 'viktor' };
const TRAINER_SAYS = {
  petruta: () => `${TRAINING.days[1]} jours… Ils apprendront que le silence parle, et que ce sont les détails qui font la différence.`, // mots du propriétaire (2027-01-01)
  viktor: () => `${TRAINING.days[2]} jours avec moi. Ils chiffreront chaque danger, au pour cent près. Ne demandez pas comment.`,
};
// La parole de celui qui forme à ce niveau, une fois par partie ({ advisor, text }), ou null.
export function trainerWord(company, level) {
  const id = TRAINER[level], A = company.advisor;
  if (!id || !A || A.heard[`trainer:${id}`]) return null;
  A.heard[`trainer:${id}`] = true;
  return { advisor: id, text: TRAINER_SAYS[id]() };
}
