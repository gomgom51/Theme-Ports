// Passer par un point en mer : le navire quitte sa route, passe par le point, puis reprend le chemin de son port. Le détour se
// choisit au port, avec la destination (ship.via, lu par actions.planVoyage : distance, fuel et arrivée le comptent), ou en
// pleine mer (passBy). voyage.spots : les points à venir, { id, k, lon, lat, nm, slow? } ; nm : où il est sur la route ; slow :
// { nm, kn }, l'allure la plus haute autour du point ; stay : les heures qu'il y reste arrêté (une épave, sim/deadship.js). Au passage, sim/game.js appelle tridentPassed (sim/trident.js). Un détour ne passe jamais par
// un canal qui n'était pas déjà sur la route (aucun péage de plus). En mer, un navire n'a que de quoi finir sa route : le carburant qui
// manque lui est livré sur place, au cours du monde, payé en disant oui ; refusé s'il ne tiendrait pas dans ses soutes (règle n° 1).
// Un point sans détour (`on`) est sur la route elle-même, à `nm` milles du départ.
import { SHIP_TYPES } from '../data/ships.js';
import { PORTS } from '../data/ports.js';
import { HOURS_PER_DAY as D } from './util.js';
import { ageYears, burnPerDay, worldFuelPrice } from './economy.js';
import { book, shipLog } from './core.js';
import { isElectric, realKnots, tankOf } from './tech.js';
import { burnMod } from './equipment.js';
import { haversineNm, makeRoute, pointAlong } from './routing.js';
import { money } from './format.js';

const MARGIN = 1.05; // carburant : la marge gardée sur ce qu'il reste à faire
const fail = (msg) => ({ ok: false, msg });

// La route qui passe par `spot` : de `from` (un port, ou { lon, lat }) au point, puis du point au port `to`. { points, canals,
// nm, at } ; at : milles jusqu'au point ; null : pas de passage.
const ways = new WeakMap(); // les derniers tracés de chaque contexte : un même départ se calcule à chaque réglage de vitesse
export function wayBy(ctx, from, spot, to, closed) {
  if (typeof from !== 'string') return traceBy(ctx, from, spot, to, closed);
  const kept = ways.get(ctx) || ways.set(ctx, new Map()).get(ctx), key = [from, to, spot.lon, spot.lat, ...closed].join('|');
  if (!kept.has(key)) { kept.set(key, traceBy(ctx, from, spot, to, closed)); if (kept.size > 40) kept.delete(kept.keys().next().value); }
  return kept.get(key);
}
function traceBy(ctx, from, spot, to, closed) {
  const start = typeof from === 'string' ? PORTS[from] : from, a = ctx.router.wayFrom(spot, start, closed), b = a && ctx.router.wayFrom(spot, PORTS[to], closed);
  if (!a || !b) return null;
  // Longitudes continues : la seconde moitié continue celle de la première.
  const first = [...a.points].reverse(), mid = first.at(-1)[0], shift = 360 * Math.round((mid - b.points[0][0]) / 360);
  const points = [...first, ...b.points.slice(1).map(([x, y]) => [x + shift, y])], route = makeRoute(points);
  return { points, canals: [...new Set([...a.canals, ...b.canals])], nm: route.nm, at: route.cum[first.length - 1] };
}

// Les heures perdues autour d'un point : à ralentir (il ne ralentit pas un navire déjà plus lent), et à l'arrêt.
export const slowHours = (spot, kn) => (spot.slow && spot.slow.kn < kn ? (2 * spot.slow.nm) / spot.slow.kn - (2 * spot.slow.nm) / kn : 0) + (spot.stay || 0);

// Un nouveau chemin depuis ici, à la suite de la route déjà faite (longitudes continues) : { points, at }, at : les milles déjà faits.
export function joined(route, progress, points) {
  const done = route.points.filter((_, i) => route.cum[i] < progress), shift = done.length ? 360 * Math.round((done.at(-1)[0] - points[0][0]) / 360) : 0;
  const next = points.map(([x, y]) => [x + shift, y]);
  return { points: [...done, ...next], at: done.length ? makeRoute([...done, next[0]]).nm : 0 };
}
// Le carburant de `nm` milles à cette allure, et ce qu'il faut lui livrer en mer pour les faire : { t (tonnes brûlées), add, short (elles
// ne tiendraient pas dans ses soutes) }.
export function seaFuel(state, ship, nm, speed = ship.voyage.speed) {
  const t = ((burnPerDay(SHIP_TYPES[ship.type], speed, ageYears(state, ship)) * burnMod(ship)) / D) * (nm / realKnots(ship, speed)), need = t * MARGIN;
  const add = Math.ceil(Math.max(0, need - ship.fuel));
  return { t, add, short: add > 0 && (isElectric(ship) || need > tankOf(ship)) };
}

// Ce que coûte le passage par `spot` pour ce navire en mer : { nm, hours, fuelT, fuel (son prix), add (tonnes à lui livrer
// en mer), pay (leur prix, payé en disant oui), short (elles ne tiendraient pas dans ses soutes), reach (heures jusqu'au point),
// points, ahead (ce qu'il reste de route), canals, at }, ou null (pas en mer, retenu, ou aucun passage).
export function byQuote(state, ctx, ship, spot) {
  const v = ship.voyage, route = v && ship.status === 'sea' && !v.anchor ? ctx.shipRoute(ship) : null;
  if (!route) return null;
  const kn = realKnots(ship, v.speed), here = pointAlong(route, v.progress);
  const ahead = route.canals.filter((c) => (route.canalAt?.[c] ?? 0) > v.progress);
  const way = wayBy(ctx, here, spot, v.to, [...new Set([...v.closed, ...ctx.router.canalIds.filter((c) => !ahead.includes(c))])]);
  if (!way) return null;
  const left = Math.max(0, route.nm - v.progress), nm = Math.max(0, way.nm - left), wait = slowHours(spot, kn), hours = nm / kn + wait;
  const J = joined(route, v.progress, way.points), F = seaFuel(state, ship, way.nm), fuelT = seaFuel(state, ship, nm).t, price = worldFuelPrice(state);
  return {
    nm, hours, fuelT, fuel: fuelT * price, add: F.add, pay: F.add * price, reach: way.at / kn + wait / 2, short: F.short,
    ahead: way.points, points: J.points, canals: way.canals, at: J.at + way.at,
  };
}
// Le détour, en mer. Un seul à la fois : un nouveau point remplace celui qui n'est pas encore passé.
export function passBy(state, ctx, ship, spot, text = null) {
  if (!ship?.voyage) return fail('Le navire n\'est pas en mer.');
  if (ship.voyage.askHurr || ship.voyage.waitStorm) return fail('Un ouragan est devant lui : il faut d\'abord décider.');
  const q = byQuote(state, ctx, ship, spot);
  if (!q) return fail('Aucun passage en mer jusque-là.');
  if (q.short) return fail('C\'est trop loin pour ses soutes.');
  const c = state.companies[ship.owner], v = ship.voyage;
  if (q.pay > c.cash) return fail(`Il faut ${money(q.pay)} pour lui livrer le carburant du détour.`);
  if (q.add) { book(state, c, -q.pay, 'carburant', ship); ship.fuel += q.add; }
  v.path = q.points; v.pathCanals = q.canals;
  v.spots = [...(v.spots || []).filter((s) => s.on), { ...spot, nm: q.at }];
  v.eta = (v.eta || state.t) + Math.round(q.hours);
  ctx.forget(ship.id);
  if (text) shipLog(state, ship, text);
  return { ok: true, quote: q };
}

// ---------- Pendant le voyage ----------
// L'allure permise ici : ralentie autour d'un point qui le demande.
export function spotKnots(v, kn) {
  for (const s of v.spots || []) if (s.slow && Math.abs(s.nm - v.progress) <= s.slow.nm) kn = Math.min(kn, s.slow.kn);
  return kn;
}
// Les points que le navire vient de passer, retirés de son voyage.
export function spotsPassed(v) {
  const hit = (v.spots || []).filter((s) => s.nm <= v.progress);
  if (hit.length) v.spots = v.spots.filter((s) => s.nm > v.progress);
  return hit;
}
// Sa route a changé (un ouragan contourné, sim/hurricanes.js) : où sont ses points maintenant ? `off` : milles entre la nouvelle
// route et le point ; à qui le compte de voir s'il est passé assez près.
export function placeSpots(ctx, ship) {
  const v = ship.voyage, route = v?.spots?.length ? ctx.shipRoute(ship) : null;
  if (!route) return;
  for (const s of v.spots) {
    let best = Infinity;
    for (let nm = v.progress; nm <= route.nm; nm += 20) {
      const p = pointAlong(route, nm), d = haversineNm(p.lon, p.lat, s.lon, s.lat);
      if (d < best) { best = d; s.nm = nm; }
    }
    s.off = Math.round(best);
  }
}
