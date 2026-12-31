// S'arrêter en chemin pour le défi de l'été (choix du propriétaire, 2026-12-31 : « Yes, she stops and the client waits ») : un navire
// qui a déjà où aller fait escale, cargaison à bord, dans un port du Trident, puis repart tout seul vers le port où on l'attend.
// Rien n'est abandonné et rien d'autre n'est puni : s'il livre en retard, c'est la pénalité d'un retard ordinaire (economy.paidAt), dite
// avant le oui (règle n° 1). Quatre jeux demandent une escale : la caisse à chercher, les pièces du grand ouvrage, la cargaison de Max à
// vendre, la mallette à prendre. (Les baleines et l'appel se passent en mer : detour.js.)
//  ship.stop : { port, to, paid, errand, cond } ; port : l'escale ; to : là où il repart ensuite ; paid : les péages déjà payés pour la
//  suite ; errand : la course qu'il avait cochée pour ce port-là ; cond : son état au premier départ, pour l'assureur. À l'arrivée, sim/game.js lui rend son départ (ship.plan) ; actions.launch
//  prolonge le même voyage. Si l'escale ne sert plus à rien avant qu'il y soit, il reprend sa route (stopsDaily).
import { TRIDENT } from '../../data/trident.js';
import { PORTS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { depart, planVoyage, topSpeed } from '../actions.js';
import { CANAL_NAMES } from '../context.js';
import { book, contractById, lastTrip, portName, shipById, shipLog, shipTrack } from '../core.js';
import { canalFee, fuelPrice, lateTrust, paidAt, shipPortFee, worldFuelPrice } from '../economy.js';
import { money } from '../format.js';
import { portStormOf } from '../hurricanes.js';
import { makeRoute, pointAlong } from '../routing.js';
import { realKnots } from '../tech.js';
import { joined, seaFuel } from '../waypoints.js';
import { errandOf, errandWhy } from './acts.js';
import { isEntered } from './enter.js';
import { pieceOf } from './light.js';
import { oddLoad } from './cargo.js';
import { live, NOT_HERE } from './kit.js';

const D = 24, fail = (msg) => ({ ok: false, msg });
const JUST = 80; // milles : un canal franchi à l'instant ne se repaie pas
const STAY = { search: TRIDENT.crate.search, piece: TRIDENT.light.hours }; // heures à quai ; ailleurs, il repart aussitôt

// Les ports où une escale peut servir le défi cet été.
export function stopPorts(state) {
  const now = live(state), X = now?.data;
  if (now?.game === 'crate') return X.found ? [] : X.left.filter((p) => !X.searched[p]);
  if (now?.game === 'light') return [...X.pieces.filter((p) => p.home == null && p.ship == null).map((p) => p.port), X.port];
  if (now?.game === 'cargo') return Object.keys(X.k);
  if (now?.game === 'brief') return X.port ? [X.port] : [];
  return [];
}
// Ce navire y ferait-il quelque chose pour le défi ? null : oui ; sinon pourquoi.
export function stopWhy(state, ship, port) {
  const now = live(state), X = now?.data;
  if (!now) return 'Le défi est fini.';
  if (now.game === 'brief') return !isEntered(now, ship) ? NOT_HERE : X.port !== port ? `La mallette n'est pas à ${portName(port)}.` : null;
  if (now.game === 'light' && port === X.port) return pieceOf(now, ship) ? null : NOT_HERE;
  if (now.game === 'cargo' && oddLoad(now, ship.owner)?.from == null) return NOT_HERE;
  return ['crate', 'light', 'cargo'].includes(now.game) ? errandWhy(state, ship, port) : NOT_HERE;
}
// Ce qu'il y fera (sa course), ou null : la mallette et la pièce livrée au chantier se font toutes seules à l'arrivée.
const errandAt = (state, port) => { const now = live(state), k = errandOf(state); return k && !(now.game === 'light' && port === now.data.port) ? { k, port } : null; };

// Où il va aujourd'hui, et repartira après l'escale ; null : nulle part.
export const goesTo = (state, ship) => ship.stop?.to || (ship.status === 'sea' ? ship.voyage?.to : ship.plan?.to ?? contractById(state, ship.cargo?.contractId)?.to) || null;
// Ce qui le retient de s'arrêter, quel que soit le port ; null : rien.
export function stopBlock(state, ship) {
  const c = contractById(state, ship.cargo?.contractId), v = ship.voyage, to = goesTo(state, ship);
  if (ship.hijacked || ship.seized || ship.status === 'laidup' || ship.pendingDelivery) return 'Ce navire est retenu.';
  if (ship.via?.k === 'wreck' || v?.dive != null || v?.spots?.some((s) => s.k === 'wreck')) return 'Ce navire va plonger sur une épave.'; // l'un ou l'autre (sim/deadship.js)
  if (ship.dark || ship.contraband || v?.spots?.length) return 'Ce qu\'il porte ne s\'arrête pas en chemin.';
  if (c?.special || c?.sealed) return 'Cette cargaison ne s\'arrête pas en chemin.';
  if (ship.stop && ship.stop.port !== ship.port) return `Il s'arrête déjà à ${portName(ship.stop.port)}.`;
  if (!to || to === ship.port) return 'Ce navire n\'a pas de voyage en cours : envoyez-le simplement là-bas.';
  if (PORTS[to].far || SHIP_TYPES[ship.type].sail) return 'Ce voyage ne s\'interrompt pas.';
  if (v?.askHurr || v?.waitStorm) return 'Un ouragan est devant lui : il faut d\'abord décider.';
  return v?.anchor ? 'Il attend devant un port fermé.' : null;
}

// En mer, changer de port : le chemin d'ici à `to`, les péages et le carburant à payer (le reste est déjà payé). null : aucun passage.
function turnQuote(state, ctx, ship, to) {
  const v = ship.voyage, route = ctx.shipRoute(ship), here = pointAlong(route, v.progress), closed = ctx.closedCanals(state, ship);
  const way = ctx.router.wayFrom(here, PORTS[to], closed);
  if (!way) return null;
  const T = SHIP_TYPES[ship.type], paid = [...new Set([...route.canals.filter((c) => (route.canalAt?.[c] ?? 0) > v.progress - JUST), ...(ship.stop?.paid || [])])];
  const nm = makeRoute(way.points).nm, left = Math.max(0, route.nm - v.progress), J = joined(route, v.progress, way.points), F = seaFuel(state, ship, nm);
  const tolls = way.canals.filter((c) => !paid.includes(c)), toll = tolls.reduce((a, c) => a + canalFee(T, c), 0), fuel = F.add * worldFuelPrice(state);
  return { to, nm, left, hours: nm / realKnots(ship, v.speed), ahead: way.points, points: J.points, total: J.at + nm, canals: way.canals, closed, paid: paid.filter((c) => !way.canals.includes(c)), tolls, toll, add: F.add, fuel, short: F.short, pay: toll + fuel };
}
function turn(state, ctx, ship, q) {
  const c = state.companies[ship.owner], v = ship.voyage, T = SHIP_TYPES[ship.type], tr = lastTrip(state, ship), st = shipTrack(state, ship), more = Math.round(q.total - (v.nm || q.total));
  if (q.add) { book(state, c, -q.fuel, 'carburant', ship); ship.fuel += q.add; }
  for (const k of q.tolls) { book(state, c, -canalFee(T, k), 'ports', ship); shipLog(state, ship, `Péage du ${CANAL_NAMES[k]} : ${money(canalFee(T, k))}`); }
  if (tr && tr.d1 == null) { tr.nm += more; tr.cost = (tr.cost || 0) + Math.round(q.pay); }
  if (ship.cargo) st.nmL += more; else st.nmB += more;
  Object.assign(v, { to: q.to, path: q.points, pathCanals: q.canals, closed: q.closed, nm: q.total, eta: Math.ceil(state.t + q.hours), waitCanal: null });
  ctx.forget(ship.id);
}

// La seconde étape : de l'escale à son port, à cette allure, ou à la plus haute que ses soutes permettent (planVoyage, avec son erreur).
export function onward(state, ctx, ship, port, to, speed) {
  const from = { ...ship, status: 'port', port, via: null, stop: null }, p = planVoyage(state, ctx, from, to, speed), top = p.error && p.nm != null ? topSpeed(state, ctx, from, to, speed) : null;
  return top ? planVoyage(state, ctx, from, to, top) : p;
}

// Un navire qui va faire escale : { port, to, reach (l'heure où il y sera), eta (chez son client) } ; null : aucune escale à venir.
export function stopTimes(state, ctx, ship) {
  const S = ship.stop, v = ship.voyage;
  if (!S || ship.port === S.port) return null;
  const kn = v ? v.speed : ship.plan?.speed || SHIP_TYPES[ship.type].speed;
  const reach = v ? state.t + Math.max(0, ctx.shipRoute(ship).nm - v.progress) / realKnots(ship, kn) : Math.max(state.t, ship.busyUntil || 0) + (planVoyage(state, ctx, ship, S.port, kn).seaDays || 0) * D;
  return { port: S.port, to: S.to, reach, eta: reach + (STAY[ship.errand?.k] || 0) + (onward(state, ctx, ship, S.port, S.to, kn).seaDays || 0) * D };
}

// Ce que coûte cette escale, avant de dire oui : { error }, ou { to, reach (l'heure où il y est), stay (heures à quai), eta (chez son client),
// k (ce qu'il y fait), days (perdus), fuel, dues, tolls, cost (les trois), pay (à payer tout de suite, en mer), add et addCost (le
// carburant livré en mer), points (les deux étapes), late (null : le contrat arrive à l'heure, ou n'arrive pas plus tard ; sinon { days, money, trust }) }.
export function stopQuote(state, ctx, ship, port) {
  const why = stopWhy(state, ship, port) || stopBlock(state, ship);
  if (why) return { error: why };
  const T = SHIP_TYPES[ship.type], to = goesTo(state, ship), now = live(state), sea = ship.status === 'sea', c = state.companies[ship.owner];
  if (port === to) return { error: `Il va déjà à ${portName(port)}.` };
  if (port === ship.port) return { error: `Il est déjà à ${portName(port)}.` };
  const kn = sea ? ship.voyage.speed : ship.plan?.speed || T.speed, trial = { ...ship, status: 'port', via: null, stop: { port } };
  // Ce port l'accepte-t-il (tirant d'eau, pavillon, liste noire) ? Sans distance : un refus ; avec : seulement trop loin d'une traite.
  const gate = planVoyage(state, ctx, sea ? { ...trial, port: to } : trial, port, kn);
  if (gate.nm == null || gate.closedPass) return { error: gate.error || `Liste noire : ${portName(port)} saisirait le navire à son arrivée.` };
  const q = sea ? turnQuote(state, ctx, ship, port) : null, p2 = onward(state, ctx, ship, port, to, kn);
  if (sea ? !q : false) return { error: 'Aucun passage en mer jusque-là.' };
  if (sea ? q.short : gate.error) return { error: sea ? 'C\'est trop loin pour ses soutes.' : gate.error };
  if (p2.error) return { error: p2.error };
  if (sea && q.pay > c.cash) return { error: `Il faut ${money(q.pay)} pour l'y envoyer.` };
  const start = Math.max(state.t, sea ? 0 : ship.busyUntil || 0), p0 = sea ? null : planVoyage(state, ctx, { ...ship, stop: null, via: null }, to, kn);
  const was = sea ? state.t + q.left / realKnots(ship, kn) : start + (p0.seaDays || 0) * D;
  const stay = STAY[errandAt(state, port)?.k] || 0, storm = portStormOf(state, port), reach = Math.max(sea ? state.t + q.hours : start + gate.seaDays * D, storm?.phase === 'fermé' ? storm.until : 0);
  if (reach + stay > now.end) return { error: 'Il y serait après la fin du défi.' };
  const eta = reach + stay + p2.seaDays * D, price = sea ? worldFuelPrice(state) : fuelPrice(state, ship.port, ship), tollOf = (list) => list.reduce((a, k) => a + canalFee(T, k), 0);
  const burnt = sea ? seaFuel(state, ship, q.nm).t + p2.needFuel - seaFuel(state, ship, q.left).t : gate.needFuel + p2.needFuel - (p0.needFuel || 0);
  const fuel = Math.max(0, burnt) * price, dues = shipPortFee(ship, port, state);
  const tolls = Math.max(0, sea ? q.toll + tollOf(p2.canals.filter((k) => !q.paid.includes(k))) : tollOf(gate.canals) + tollOf(p2.canals) - tollOf(p0.canals || []));
  return {
    to, k: errandAt(state, port)?.k || (now.game === 'light' ? 'home' : 'case'), reach, stay, eta, days: Math.max(0, (eta - was) / D), fuel, dues, tolls, cost: fuel + dues + tolls,
    pay: q?.pay || 0, add: q?.add || 0, addCost: q?.fuel || 0, late: lateBy(state, ship, was, eta), turn: q,
    get points() { return both(sea ? q.ahead : gate.route.points, p2.route.points); }, // calculé seulement si on le dessine
  };
}
const both = (a, b) => { const shift = 360 * Math.round((a.at(-1)[0] - b[0][0]) / 360); return [...a, ...b.slice(1).map(([x, y]) => [x + shift, y])]; };
// Ce que ce retard coûte de plus que ce qu'il aurait déjà coûté sans l'escale.
function lateBy(state, ship, was, eta) {
  const c = contractById(state, ship.cargo?.contractId);
  if (!c || eta <= c.deadline) return null;
  const a = paidAt(c, was, ship.cargo.damage), b = paidAt(c, eta, ship.cargo.damage), trust = (p) => (p > 0 ? lateTrust(p) : 0);
  return { days: (eta - c.deadline) / D, money: Math.max(0, a.pay - b.pay), trust: Math.max(0, trust(b.penalty) - trust(a.penalty)), first: was <= c.deadline, c };
}

// Le oui. En mer, il change de cap tout de suite ; à quai, il part pour l'escale (dès la fin du chargement s'il charge).
export function stopAt(state, ctx, shipId, port) {
  const ship = shipById(state, shipId);
  if (!ship) return fail('Navire introuvable.');
  const q = stopQuote(state, ctx, ship, port);
  if (q.error) return fail(q.error);
  const was = { stop: ship.stop, errand: ship.errand }, then = ship.stop ? ship.stop.errand : ship.errand;
  ship.stop = { port, to: q.to, paid: q.turn?.paid || ship.stop?.paid || [], errand: then?.port === q.to ? then : null };
  ship.errand = errandAt(state, port);
  if (q.turn) turn(state, ctx, ship, q.turn);
  else {
    const r = depart(state, ctx, ship.id, port, ship.plan?.speed || SHIP_TYPES[ship.type].speed);
    if (!r.ok) { Object.assign(ship, was); return r; }
  }
  shipLog(state, ship, `Escale à ${portName(port)} pour le défi, avant ${portName(q.to)}`);
  return { ok: true, quote: q };
}
// Renoncer à l'escale : il reprend sa route d'où il est. (À quai avant le départ : son départ redevient celui d'avant.)
export function dropStop(state, ctx, shipId) {
  const ship = shipById(state, shipId), S = ship?.stop, v = ship?.voyage;
  if (!S || ship.port === S.port) return fail('Aucune escale à annuler.');
  if (v) {
    if (v.askHurr || v.waitStorm) return fail('Un ouragan est devant lui : il faut d\'abord décider.');
    const q = turnQuote(state, ctx, ship, S.to);
    if (!q) return fail('Aucun passage en mer jusque-là.');
    if (q.short) return fail('C\'est trop loin pour ses soutes.');
    if (q.pay > state.companies[ship.owner].cash) return fail(`Il faut ${money(q.pay)} pour qu'il reprenne sa route.`);
    turn(state, ctx, ship, q);
  } else if (ship.plan) ship.plan = { ...ship.plan, to: S.to };
  ship.stop = null; ship.errand = live(state) ? S.errand : null;
  shipLog(state, ship, `Reprend sa route vers ${portName(S.to)}`);
  return { ok: true };
}
// Une fois par jour : l'escale ne sert plus à rien (la caisse est trouvée, la pièce est partie, l'été est fini…), il reprend sa route.
// say(ship, texte) : le prévenir. S'il ne le peut pas (soutes trop petites), il va au bout de l'escale, puis repart de là.
export function stopsDaily(state, ctx, say) {
  for (const ship of state.ships) {
    const S = ship.stop;
    if (!S || ship.port === S.port || ship.hijacked || ship.seized) continue;
    const why = stopWhy(state, ship, S.port);
    if (why && dropStop(state, ctx, ship.id).ok) say(ship, `${why} Le ${ship.name} reprend sa route vers ${portName(S.to)}.`);
  }
}
