// Quatre-vingt-dix jours autour du monde (Leo) : chaque compagnie choisit un navire avant le 1er juillet ; chaque nouveau
// pays où il décharge une cargaison d'au moins un quart de sa cale compte pour un.
import { PORTS } from '../../data/ports.js';
import { TRIDENT } from '../../data/trident.js';
import { alive, byCount } from './kit.js';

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
