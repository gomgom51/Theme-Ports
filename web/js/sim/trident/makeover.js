// La seconde jeunesse (Augustin) : chacun achète un navire fatigué avant le 1er juillet, l'une des cinq épaves d'Augustin (les
// mêmes pour tous, chacun reçoit la sienne) ou une trouvaille du courtier sous 60 % d'état. Le 31 août : sa cote, plus ce qu'il
// a gagné, moins son prix et ses réparations, par dollar de prix. Il doit finir à 85 % d'état ou plus.
import { SHIP_TYPES, pickLook } from '../../data/ships.js';
import { TECH_START } from '../../data/tech.js';
import { TRIDENT } from '../../data/trident.js';
import * as eco from '../economy.js';
import { bookTotal, shipById, shipStock, pickShipName } from '../core.js';
import { HOURS_PER_DAY, Rng, yearOf } from '../util.js';
import { stepCondition } from '../defects.js';
import { alive, dayOf, draw, live } from './kit.js';

const D = HOURS_PER_DAY, M = TRIDENT.makeover;
const CHEAP = ['caboteur', 'cargo_ancien']; // toujours là : à la portée de toutes les caisses

export const MAKEOVER = {
  id: 'makeover',
  open(state, year) {
    const rest = Object.keys(SHIP_TYPES).filter((id) => !CHEAP.includes(id) && SHIP_TYPES[id].price <= 60)
      .map((id) => ({ id, r: draw(state, year, 'epave', id) })).sort((a, b) => a.r - b.r).slice(0, M.lots - CHEAP.length).map((x) => x.id);
    const names = new Rng((state.seed ^ Math.imul(year, 7919)) >>> 0);
    const lots = [...CHEAP, ...rest].map((type, i) => {
      const T = SHIP_TYPES[type], r = (k) => draw(state, year, 'epave', k, i);
      const age = Math.round(T.life * (M.age[0] + (M.age[1] - M.age[0]) * r('age')) * 10) / 10;
      const condition = stepCondition(M.condition[0] + (M.condition[1] - M.condition[0]) * r('etat'));
      const builtT = state.t - age * 365 * D, built = yearOf(builtT), gen = built > TECH_START ? built : 0;
      const price = Math.max(1e4, Math.round(eco.shipValue(state, { type, builtT, condition, gen }) / 1e4) * 1e4);
      return { i, type, age, condition, gen, price, look: pickLook(type, built, `${year}/${i}`), name: pickShipName(state, names) };
    }).sort((a, b) => a.price - b.price).map((l, i) => ({ ...l, i }));
    return { lots, pick: {}, finds: {} }; // pick : le navire au concours de chaque compagnie ; finds : ses trouvailles du courtier
  },
  rows: (state, now) => alive(state).filter((c) => now.data.pick[c.id]).map((c) => {
    const p = now.data.pick[c.id], ship = shipById(state, p.ship);
    if (!ship || ship.owner !== c.id) return { cid: c.id, v: null, t: p.t, ok: false, ship: p.ship, gone: true };
    const r = makeoverResult(state, ship, p.price);
    return { cid: c.id, v: r.k * 100, t: p.t, ok: ship.condition >= M.need, ship: ship.id, ...r };
  }).sort((a, b) => (b.ok - a.ok) || (b.v ?? -Infinity) - (a.v ?? -Infinity) || a.t - b.t),
};
// Le résultat d'un navire aujourd'hui : sa cote, ce qu'il a gagné (réparations déjà déduites), son prix ; k par dollar de prix.
export function makeoverResult(state, ship, price) {
  const worth = eco.shipValue(state, ship), earned = bookTotal(ship.st?.book || {}) + shipStock(ship), gain = worth + earned - price;
  return { worth, earned, price, gain, k: gain / Math.max(1, price), condition: ship.condition };
}
export const makeoverOpen = (state) => { const now = live(state, 'makeover'); return !!now && state.t < dayOf(now.year, TRIDENT.signBy); };
// Un navire acheté au courtier pendant le mois de juin, sous 60 % d'état : une trouvaille, à inscrire si l'on veut.
export function foundWreck(state, now, cid, ship, price) {
  if (state.t >= dayOf(now.year, TRIDENT.signBy) || ship.condition >= M.under) return;
  (now.data.finds[cid] ??= []).push({ ship: ship.id, price, t: state.t });
}
export function enterMakeover(state, cid, shipId) {
  const now = live(state, 'makeover'), f = now?.data.finds[cid]?.find((x) => x.ship === shipId);
  if (!now || !makeoverOpen(state)) return { ok: false, msg: 'Il fallait inscrire son navire avant le 1er juillet.' };
  if (!f || shipById(state, shipId)?.owner !== cid) return { ok: false, msg: 'Ce navire n\'est pas une trouvaille de juin.' };
  now.data.pick[cid] = { ...f };
  return { ok: true };
}
