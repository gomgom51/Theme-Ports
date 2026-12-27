// La bouteille à la mer (Augustin) : trois bouteilles par compagnie, jetées de n'importe quel navire en mer, là où il est
// (sim/trident/acts.js throwBottle). Les courants de la carte les emportent, chacun plus fort ou plus faible que d'habitude cet été
// (now.data.k, que personne ne connaît : on le voit en regardant une bouteille dériver). Celle qui finit le plus loin de son point de
// départ, en ligne droite, l'emporte. Une bouteille qui touche terre s'arrête là.
import { TRIDENT } from '../../data/trident.js';
import { CURRENTS } from '../../data/currents.js';
import { haversineNm } from '../routing.js';
import { alive, byCount, draw, live } from './kit.js';
import { drift } from './drift.js';

const B = TRIDENT.ducks;
export const DUCKS = {
  id: 'ducks',
  open: (state, year) => ({ bottles: [], k: Object.fromEntries(CURRENTS.map((c) => [c.id, Math.round((B.weak + (B.strong - B.weak) * draw(state, year, 'courant', c.id)) * 100) / 100])) }),
  // Un jour de mer pour chacune. nm : à quelle distance de son départ ; run : milles faits en un jour, pour l'écran.
  daily(state, now, ctx) {
    const out = [];
    for (const b of now.data.bottles) {
      if (b.land) continue;
      const lon = b.lon, lat = b.lat;
      drift(ctx.router, b, 24, now.data.k);
      b.run = Math.round(haversineNm(lon, lat, b.lon, b.lat)); b.nm = Math.round(haversineNm(b.lon0, b.lat0, b.lon, b.lat));
      if (b.land) { b.end = state.t; out.push({ k: 'bottleLand', only: b.cid, warn: true, text: `Votre bouteille numéro ${b.n} a touché terre, à ${b.nm} milles de son départ. Elle s'arrête là.` }); }
    }
    return out;
  },
  rows: (state, now) => byCount(alive(state).map((c) => {
    const mine = now.data.bottles.filter((b) => b.cid === c.id), far = mine.reduce((a, b) => (!a || b.nm > a.nm ? b : a), null);
    return { cid: c.id, v: far?.nm || 0, n: mine.length, left: B.each - mine.length, t: far?.t ?? null, ok: !!far && far.nm > 0 };
  })),
};
export const bottlesOf = (now, cid) => now.data.bottles.filter((b) => b.cid === cid);
export const bottlesLeft = (now, cid) => B.each - bottlesOf(now, cid).length;
// Peut-on en jeter une ici ({ lon, lat }) ? (null : oui)
export function throwWhy(state, cid, at) {
  const now = live(state, 'ducks');
  if (!now) return 'Le défi est fini.';
  if (bottlesLeft(now, cid) <= 0) return `Vos ${B.each} bouteilles sont à la mer.`;
  if (!at) return 'Il faut un navire en mer.';
  const near = now.data.bottles.find((b) => !b.land && haversineNm(b.lon, b.lat, at.lon, at.lat) < B.apart);
  return !near ? null : near.cid === cid ? `Une de vos bouteilles flotte à moins de ${B.apart} milles.` : `Une bouteille de ${state.companies[near.cid].name} flotte à moins de ${B.apart} milles.`;
}
export function dropBottle(state, cid, ship, at) {
  const now = live(state, 'ducks'), n = bottlesOf(now, cid).length + 1;
  const b = { cid, n, ship: ship.name, t: state.t, lon0: at.lon, lat0: at.lat, lon: at.lon, lat: at.lat, ux: 0, uy: 0, nm: 0, run: 0, land: false };
  now.data.bottles.push(b);
  return b;
}
