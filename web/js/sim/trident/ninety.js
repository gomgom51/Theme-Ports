// Quatre-vingt-dix jours autour du monde (Leo) : chaque compagnie choisit un navire avant le 1er juillet ; chaque nouveau
// pays où il décharge une cargaison d'au moins un quart de sa cale compte pour un.
import { PORTS } from '../../data/ports.js';
import { TRIDENT } from '../../data/trident.js';
import { shipById } from '../core.js';
import { alive, byCount, dayOf, live } from './kit.js';

export const NINETY = {
  id: 'ninety',
  open: () => ({ ship: {}, seen: {} }), // ship : le navire de chaque compagnie ; seen : { flags, t } de chacune
  unload(state, now, { company, ship, port, share }) {
    if (now.data.ship[company.id] !== ship.id || share < TRIDENT.load) return null;
    const S = (now.data.seen[company.id] ??= { flags: [], t: null }), flag = PORTS[port].flag;
    if (S.flags.includes(flag)) return null;
    S.flags.push(flag); S.t = state.t;
    return { k: 'country', n: S.flags.length, port };
  },
  rows: (state, now) => byCount(alive(state).filter((c) => now.data.ship[c.id] != null).map((c) => {
    const S = now.data.seen[c.id];
    return { cid: c.id, v: S?.flags.length || 0, t: S?.t ?? null, ok: !!S?.flags.length, ship: now.data.ship[c.id] };
  })),
};
export const ninetyShip = (state, cid) => { const id = live(state, 'ninety')?.data.ship[cid]; return id == null ? null : shipById(state, id) || null; };
// Choisir (ou changer) son navire, avant le 1er juillet : le compte repart de zéro avec un autre.
export function ninetyWhy(state, cid, ship) {
  const now = live(state, 'ninety');
  if (!now) return 'Aucun tour du monde cet été.';
  if (state.t >= dayOf(now.year, TRIDENT.signBy)) return 'Il fallait choisir avant le 1er juillet.';
  if (!ship || ship.owner !== cid) return 'Ce navire n\'est pas à vous.';
  return null;
}
export function chooseNinety(state, cid, shipId) {
  const ship = shipById(state, shipId), why = ninetyWhy(state, cid, ship);
  if (why) return { ok: false, msg: why };
  const now = live(state, 'ninety');
  if (now.data.ship[cid] === shipId) return { ok: true };
  now.data.ship[cid] = shipId;
  delete now.data.seen[cid];
  return { ok: true };
}
