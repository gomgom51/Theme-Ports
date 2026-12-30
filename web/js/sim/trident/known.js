// Un jeu de l'hôte de passage : la livraison de l'été que cette partie connaissait le moins. Pour chacune, on ajoute les
// déchargements déjà faits dans ce port, les traversées déjà faites sur cette route et les livraisons de cette marchandise dans ce
// port, par n'importe qui depuis le début ; le total le plus bas l'emporte, à égalité le voyage le plus long. Une cargaison d'au
// moins TRIDENT.guest.load de la cale. Le compte ne se montre pas (ui/guestgames.js).
// state.trident.known : { p : { port: n }, r : { 'départ>arrivée': n }, g : { 'port:marchandise': n }, all : compté depuis le premier
// jour de la partie }, tenu toute la partie (sim/trident.js).
import { isSealed } from '../../data/goods.js';
import { TRIDENT } from '../../data/trident.js';
import { lastTrip } from '../core.js';
import { alive } from './kit.js';

const add = (o, k) => { o[k] = (o[k] || 0) + 1; };
export const newKnown = (all = true) => ({ p: {}, r: {}, g: {}, all });
// Une partie d'avant : ce que les derniers voyages de ses navires en disent encore.
export function knownFrom(state) {
  const K = newKnown(false);
  for (const s of state.ships) for (const t of s.st?.trips || []) if (t.d1) { add(K.r, `${t.from}>${t.to}`); if (t.kind !== 'lest') { add(K.p, t.to); if (t.good) add(K.g, `${t.to}:${t.good}`); } }
  return K;
}
export const sailed = (state, trip) => { if (trip) add(state.trident.known.r, `${trip.from}>${trip.to}`); };
const goodOf = (what) => { const g = what.contract?.good || what.ship.cargo?.good; return g && !isSealed(g) ? g : null; }; // null : une cargaison sans papiers
// Ce que valait cette livraison avant elle (sa propre traversée est déjà comptée), puis elle compte à son tour.
export function delivered(state, what) {
  const K = state.trident.known, tr = lastTrip(state, what.ship), good = goodOf(what), from = tr?.to === what.port ? tr.from : null, key = `${what.port}:${good}`;
  const v = (K.p[what.port] || 0) + (from ? Math.max(0, (K.r[`${from}>${what.port}`] || 0) - 1) : 0) + (K.g[key] || 0);
  add(K.p, what.port); add(K.g, key);
  return { v, from, good, nm: from ? tr.nm : 0 };
}
export const KNOWN = {
  id: 'known',
  open: () => ({ best: {} }),
  unload(state, now, { company, ship, port, share, seen }) {
    const B = now.data.best[company.id];
    if (share < TRIDENT.guest.load || !seen.from || (B && (B.v < seen.v || (B.v === seen.v && B.nm >= seen.nm)))) return null;
    now.data.best[company.id] = { v: seen.v, nm: seen.nm, from: seen.from, to: port, good: seen.good, ship: ship.name, t: state.t };
    return null;
  },
  // Le plus haut d'abord, comme partout : v est l'opposé du compte.
  rows: (state, now) => alive(state).filter((c) => now.data.best[c.id]).map((c) => ({ cid: c.id, ...now.data.best[c.id], v: -now.data.best[c.id].v, ok: true }))
    .sort((a, b) => b.v - a.v || b.nm - a.nm || a.t - b.t || a.cid - b.cid),
};
