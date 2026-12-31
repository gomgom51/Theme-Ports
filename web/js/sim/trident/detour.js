// Ce qu'un navire fait en mer pour le défi de l'été : passer par un point (un appel au secours, des baleines) ou jeter une
// bouteille. Le détour se choisit au port, avec la destination (ship.via), ou en pleine mer ; ce qu'il coûte se lit avant de
// dire oui (règle n° 1). Le chemin et le passage : sim/waypoints.js.
import { TRIDENT } from '../../data/trident.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { planVoyage } from '../actions.js';
import { contractById, shipById, shipLog } from '../core.js';
import { fuelPrice } from '../economy.js';
import { pointAlong } from '../routing.js';
import { realKnots } from '../tech.js';
import { byQuote, passBy, slowHours } from '../waypoints.js';
import { live } from './kit.js';
import { isEntered } from './enter.js';
import { openCall } from './call.js';
import { dropBottle, throwWhy } from './ducks.js';

const D = 24, fail = (msg) => ({ ok: false, msg });
const cents = (v) => Math.round(v * 100) / 100;
export const whaleSpot = ({ lon, lat }) => ({ k: 'whales', id: `${cents(lon)},${cents(lat)}`, lon: cents(lon), lat: cents(lat), slow: { nm: TRIDENT.whales.near, kn: TRIDENT.whales.kn } });
export const callSpot = (c) => ({ k: 'call', id: c.id, lon: c.lon, lat: c.lat });
// Où est ce navire en mer : { lon, lat, heading } ; null : à quai, ou retenu.
export function seaAt(ctx, ship) {
  const route = ship.status === 'sea' && ship.voyage && !ship.hijacked ? ctx.shipRoute(ship) : null;
  if (!route) return null;
  const p = pointAlong(route, ship.voyage.progress);
  return { lon: ((p.lon + 540) % 360 + 360) % 360 - 180, lat: p.lat, heading: p.heading };
}
// Le point que ce navire doit encore passer pour le défi, ou null.
export const nextSpot = (ship) => (ship.status === 'sea' ? ship.voyage?.spots?.find((s) => s.k === 'whales' || s.k === 'call') : ship.via?.k === 'wreck' ? null : ship.via) || null;

// Dans combien d'heures ce navire en mer passe son point.
export const spotHours = (ship, spot) => { const kn = realKnots(ship, ship.voyage.speed); return Math.max(0, (spot.nm - ship.voyage.progress) / kn) + slowHours(spot, kn) / 2; };

// Ce que coûte ce passage : { days, fuelT, cost, add et pay (le carburant livré en mer, payé en disant oui), reach (l'heure du passage), eta, late (le délai du contrat à bord serait dépassé
// à cause de lui), points (le tracé) } ou { error }. En mer, vers le port où il va ; à quai, vers `to`, à l'allure `speed`.
export function detourQuote(state, ctx, ship, spot, to = null, speed = null) {
  const c = ship.cargo?.contractId ? contractById(state, ship.cargo.contractId) : null;
  if (ship.status === 'sea') {
    const q = byQuote(state, ctx, ship, spot);
    if (!q) return { error: 'Aucun passage en mer jusque-là.' };
    if (q.short) return { error: 'C\'est trop loin pour ses soutes.' };
    const was = ship.voyage.eta || state.t, eta = was + q.hours;
    return { days: q.hours / D, fuelT: q.fuelT, cost: Math.max(q.fuel, q.pay), add: q.add, pay: q.pay, reach: state.t + q.reach, eta, late: !!c && was <= c.deadline && eta > c.deadline, points: q.ahead };
  }
  if (!to) return { error: 'Choisissez d\'abord sa destination.' };
  const kn = speed ?? SHIP_TYPES[ship.type].speed, was = planVoyage(state, ctx, { ...ship, via: null }, to, kn), p = planVoyage(state, ctx, { ...ship, via: { ...spot, to } }, to, kn);
  if (was.error || p.error) return { error: p.error || was.error };
  const real = realKnots(ship, kn), fuelT = Math.max(0, p.needFuel - was.needFuel);
  return { days: Math.max(0, p.seaDays - was.seaDays), fuelT, add: 0, pay: 0, cost: fuelT * fuelPrice(state, ship.port, ship), reach: state.t + p.way.at / real + slowHours(spot, real) / 2, eta: p.eta, late: !!c && was.eta <= c.deadline && p.eta > c.deadline, points: p.way.points };
}
// Ce navire peut-il passer par ce point ? (null : oui)
export function detourWhy(state, ship, spot) {
  const now = live(state, spot.k);
  if (!now) return 'Le défi est fini.';
  if (!isEntered(now, ship)) return 'Ce navire n\'est pas inscrit au défi.';
  if (ship.via?.k === 'wreck' || ship.voyage?.dive != null || ship.voyage?.spots?.some((s) => s.k === 'wreck')) return 'Ce navire va plonger sur une épave.';
  if (spot.k === 'call' && !openCall(now.data.calls.find((c) => c.id === spot.id) || { over: true })) return 'Cet appel est fini.';
  return null;
}
// Le détour : en mer, tout de suite ; à quai, retenu pour le départ vers `to`. spot null : on y renonce (à quai seulement).
export function sendBy(state, ctx, shipId, spot, to = null) {
  const ship = shipById(state, shipId);
  if (!ship) return fail('Navire introuvable.');
  if (!spot) { ship.via = null; return { ok: true }; }
  const why = detourWhy(state, ship, spot);
  if (why) return fail(why);
  if (ship.status === 'sea') return passBy(state, ctx, ship, spot, spot.k === 'call' ? 'Se détourne vers un appel au secours' : 'Se détourne vers les baleines');
  const q = detourQuote(state, ctx, ship, spot, to);
  if (q.error) return fail(q.error);
  ship.via = { ...spot, to };
  return { ok: true };
}

// ---------- La bouteille à la mer ----------
export function throwBottle(state, ctx, shipId) {
  const ship = shipById(state, shipId), at = ship && seaAt(ctx, ship), why = throwWhy(state, ship?.owner, at);
  if (why) return fail(why);
  const b = dropBottle(state, ship.owner, ship, at);
  shipLog(state, ship, `Bouteille numéro ${b.n} jetée à la mer`);
  return { ok: true, bottle: b };
}
