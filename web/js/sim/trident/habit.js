// Un jeu de l'hôte de passage : le continent où chaque compagnie a le plus livré ces TRIDENT.guest.months derniers mois est noté le
// 1er juin ; la plus petite part de ses livraisons de l'été sur ce continent l'emporte, avec TRIDENT.guest.least livraisons au
// moins. Rien ne se dit avant septembre (ui/guestgames.js).
import { PORT_REGIONS } from '../../data/ports.js';
import { TRIDENT } from '../../data/trident.js';
import { shipsOf } from '../core.js';
import { HOURS_PER_DAY } from '../util.js';
import { alive } from './kit.js';

const LAND = Object.fromEntries(PORT_REGIONS.flatMap(([, subs], i) => subs.flatMap(([, ports]) => ports.map((p) => [p, i]))));
export const landName = (i) => PORT_REGIONS[i][0];
function usual(state, c) {
  const n = PORT_REGIONS.map(() => 0), since = state.t - TRIDENT.guest.months * 30.4 * HOURS_PER_DAY;
  for (const s of shipsOf(state, c.id)) for (const t of s.st?.trips || []) if (t.d1 > since && t.kind !== 'lest' && LAND[t.to] != null) n[LAND[t.to]]++;
  const top = Math.max(...n);
  return top ? n.indexOf(top) : LAND[c.homePort];
}
export const HABIT = {
  id: 'habit',
  open: (state) => ({ land: Object.fromEntries(alive(state).map((c) => [c.id, usual(state, c)])), n: {} }), // n : { compagnie: { all, there } }
  unload(state, now, { company, port }) {
    const N = (now.data.n[company.id] ??= { all: 0, there: 0 });
    N.all++; if (LAND[port] === now.data.land[company.id]) N.there++;
    return null;
  },
  rows: (state, now) => alive(state).filter((c) => now.data.land[c.id] != null).map((c) => {
    const N = now.data.n[c.id] || { all: 0, there: 0 };
    return { cid: c.id, v: N.all ? 1 - N.there / N.all : 0, n: N.all, land: now.data.land[c.id], ok: N.all >= TRIDENT.guest.least };
  }).sort((a, b) => b.ok - a.ok || b.v - a.v || b.n - a.n || a.cid - b.cid),
};
