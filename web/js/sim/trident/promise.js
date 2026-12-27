// La promesse scellée (Max) : avant le 10 juin, chacun scelle de combien son été battra la barre, en %. La barre : le
// bénéfice de l'été d'avant, ou une part de ce que vaut la compagnie si c'est plus. Les enveloppes s'ouvrent le 31 août : la
// plus haute promesse tenue l'emporte ; si personne ne tient, Max garde son argent.
import { TRIDENT } from '../../data/trident.js';
import { netWorth } from '../core.js';
import { alive, dayOf, live, rounded } from './kit.js';

const P = TRIDENT.promise;
export const PROMISE = {
  id: 'promise',
  open(state) {
    const bar = {};
    for (const c of alive(state)) bar[c.id] = summerBar(state, c);
    return { bar, sealed: {} };
  },
  // Pendant l'été : qui a scellé, sans le chiffre (ce que l'écran montre). Une fois fermé : promesse, résultat, tenue ou non.
  rows: (state, now) => alive(state).filter((c) => now.data.sealed[c.id]).map((c) => {
    const s = now.data.sealed[c.id], got = now.closed ? now.profit[c.id] ?? 0 : null, need = needOf(now, c.id, s.p);
    return { cid: c.id, v: s.p, t: s.t, need, got, ok: got != null && got >= need };
  }).sort((a, b) => (now.closed ? (b.ok - a.ok) || b.v - a.v : 0) || a.t - b.t),
};
// La barre d'une compagnie : son bénéfice de l'été d'avant, ou une part de ce qu'elle vaut si c'est plus (aussi pairs.js).
export const summerBar = (state, c) => Math.max(1e5, rounded(Math.max(state.trident.summer[c.id] || 0, P.floor * netWorth(state, c.id)), 1e4));
const needOf = (now, cid, p) => (now.data.bar[cid] || 0) * (1 + p / 100);
export const promiseNeed = (now, cid, p = now.data.sealed[cid]?.p ?? 0) => needOf(now, cid, p);
export function sealWhy(state, cid) {
  const now = live(state, 'promise');
  if (!now) return 'Aucune promesse cet été.';
  if (now.data.sealed[cid]) return 'Votre enveloppe est scellée.';
  if (now.data.bar[cid] == null) return 'Votre compagnie n\'a pas de barre cet été.';
  if (state.t >= dayOf(now.year, P.until)) return 'Il fallait sceller avant le 10 juin.';
  return null;
}
export function sealPromise(state, cid, p) {
  const why = sealWhy(state, cid);
  if (why) return { ok: false, msg: why };
  const v = Math.max(0, Math.min(P.max, Math.round((p || 0) / P.step) * P.step));
  live(state, 'promise').data.sealed[cid] = { p: v, t: state.t };
  return { ok: true, p: v };
}
