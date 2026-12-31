// Dix drapeaux (Petruța) : dix drapeaux par compagnie pour l'été ; chaque livraison dans un port en plante un. Pour en garder un,
// on décoche la case du départ (ship.errand 'keep'). Un concurrent qui plante au même port fait tomber le vôtre, perdu.
// Jusqu'à la v0.115 il fallait cocher la case, et une livraison sans case ne comptait pas (choix du propriétaire, 2026-12-31).
import { PORTS } from '../../data/ports.js';
import { TRIDENT } from '../../data/trident.js';
import { alive, byCount, live } from './kit.js';

export const TEN = {
  id: 'ten',
  open: () => ({ used: {}, at: {} }), // used : drapeaux sortis par compagnie ; at : { port: { cid, t } }
  unload(state, now, { company, ship, port, share }) {
    const kept = flagKept(ship, port);
    if (ship.errand?.port === port) ship.errand = null;
    if (kept || flagWhy(state, company.id, port)) return null;
    if (share < TRIDENT.load) return { k: 'flagLight', port };
    const r = plant(state, now, company.id, port);
    return r ? { k: 'flag', port, over: r.over, n: standing(now, company.id) } : null;
  },
  ports: (now, cid) => Object.entries(now.data.at).filter(([, f]) => f.cid === cid).map(([p]) => p), // le vainqueur choisit parmi ses drapeaux
  rows: (state, now) => byCount(alive(state).map((c) => {
    const mine = Object.values(now.data.at).filter((f) => f.cid === c.id);
    return { cid: c.id, v: mine.length, t: mine.length ? Math.max(...mine.map((f) => f.t)) : null, ok: mine.length > 0, left: flagsLeft(now, c.id) };
  })),
};
export const standing = (now, cid) => Object.values(now.data.at).filter((f) => f.cid === cid).length;
export const flagsLeft = (now, cid) => TRIDENT.flags - (now.data.used[cid] || 0);
// La case décochée : ce navire livrera dans ce port sans y planter de drapeau.
export const flagKept = (ship, port) => ship.errand?.k === 'keep' && ship.errand.port === port;
export const flagAt = (state, port) => live(state, 'ten')?.data.at[port] || null;
// Peut-on planter ici ? (null : oui)
export function flagWhy(state, cid, port) {
  const now = live(state, 'ten');
  if (!now || !PORTS[port]) return 'Pas de drapeaux cet été.';
  if (flagsLeft(now, cid) <= 0) return 'Vos dix drapeaux sont sortis.';
  if (now.data.at[port]?.cid === cid) return 'Votre drapeau y flotte déjà.';
  return null;
}
function plant(state, now, cid, port) {
  if (flagWhy(state, cid, port)) return null;
  const over = now.data.at[port]?.cid ?? null;
  now.data.used[cid] = (now.data.used[cid] || 0) + 1;
  now.data.at[port] = { cid, t: state.t };
  return { over };
}
