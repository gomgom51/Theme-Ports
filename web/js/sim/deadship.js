// Le numéro d'un navire mort (demande du propriétaire, 2026-12-31 : « literally pay to remove embargo from the ship », « once a year »,
// « some actions are required to unlock it ») : un gang soude sur un navire marqué le numéro OMI d'un navire qui n'existe plus. Le tampon
// Embargo part pour de bon, sans piste, et le navire garde son nom ; un nouveau commerce sous embargo le marquera à partir de zéro.
//  Il faut ce numéro, d'un navire du même genre (sim/crewmove.js sameKind), gardé dans company.deadNumbers jusqu'à ce qu'il serve :
//   - faire démolir un navire à soi sur la plage de Karachi ou de Chittagong (actions.sellShip, `scrap`) : l'acier seulement ;
//   - ou plonger sur une épave, la sienne ou celle d'un concurrent (« Great idea », 2026-12-31) : un navire quitte sa route
//     (sim/waypoints.js), reste DEADSHIP.dive heures au-dessus, et remonte la plaque. Un numéro par épave, au premier arrivé.
//  Le prix est celui des papiers réécrits (shady.papersCost) : le vrai prix, c'est le navire donné, ou le temps perdu.
// Nombres approuvés par le propriétaire, pas mesurés. L'état : company.deadNumbers [{ name, type, t, port (démoli) | wreck: true }],
// company.deadShipT (la dernière soudure), state.wrecks [{ id, lon, lat, name, type, t, cid, by (qui a pris le numéro), byT }],
// ship.voyage.dive (l'épave sous le navire, le temps de la plongée).
import { DEADSHIP } from '../data/sanctions.js';
import { PORTS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { depart, planVoyage } from './actions.js';
import { book, companyOf, news, portName, shipById, shipLog, shipsOf } from './core.js';
import { sameKind } from './crewmove.js';
import { money } from './format.js';
import { gangHere } from './gangstars.js';
import { onDirty } from './honours.js';
import { moveOrder } from './order.js';
import { haversineNm, pointAlong } from './routing.js';
import { papersActive, papersCost, taintActive, taintEnd } from './shady.js';
import { detourQuote } from './trident/detour.js';
import { HOURS_PER_DAY as D } from './util.js';
import { passBy } from './waypoints.js';

const fail = (msg) => ({ ok: false, msg });
const KIND = { Cargo: 'cargos', Vraquier: 'vraquiers', Pétrolier: 'pétroliers', Gazier: 'gaziers', 'Porte-conteneurs': 'porte-conteneurs', Spécialisé: 'navires spécialisés' };
/** Le genre d'un navire, au pluriel, dans une phrase : « un de vos cargos ». */
export const kindWord = (type) => KIND[SHIP_TYPES[type].category];

// ---------- La soudure ----------
const numberFor = (company, type) => (company.deadNumbers || []).find((n) => sameKind(n.type, type)) || null;
const nextWeld = (company) => (company.deadShipT != null ? company.deadShipT + DEADSHIP.days * D : 0);
/** Ce que coûte la soudure pour ce navire marqué, dans ce port de gang : { number, cost, why ('port' | 'year' | 'number' | null), next } ; null : rien à effacer ici. */
export function deadQuote(state, ship, port = ship.port) {
  if (!(taintActive(state, ship) || papersActive(state, ship)?.taint) || !gangHere(state, port)) return null;
  const company = companyOf(state, ship), next = nextWeld(company), number = numberFor(company, ship.type);
  const why = !DEADSHIP.ports.includes(port) ? 'port' : state.t < next ? 'year' : !number ? 'number' : null;
  return { number, cost: papersCost(state, ship, port, company), why, next };
}
export function buyDeadNumber(state, shipId) {
  const ship = shipById(state, shipId), q = ship && deadQuote(state, ship), company = ship && companyOf(state, ship);
  if (!q || q.why || ship.busyWhat || company.blacklisted) return fail('Impossible ici.');
  if (q.cost > company.cash) return fail(`Il faut ${money(q.cost)} pour ces papiers.`);
  book(state, company, -q.cost, 'discret', ship);
  onDirty(state, company);
  moveOrder(state, 'papers', company.id);
  company.deadNumbers = company.deadNumbers.filter((n) => n !== q.number);
  company.deadShipT = state.t;
  ship.taint = null; ship.papers = null;
  ship.busyWhat = 'soudure'; ship.busyUntil = state.t + DEADSHIP.hours;
  shipLog(state, ship, `Numéro du ${q.number.name} soudé à ${portName(ship.port)} : le tampon Embargo est effacé (${money(q.cost)})`);
  return { ok: true };
}

// ---------- L'épave ----------
export const wreckById = (state, id) => (state.wrecks || []).find((w) => w.id === id) || null;
/** Les épaves dont le numéro sert encore, pour ce genre de navire (type), la plus récente d'abord. */
export const freeWrecks = (state, type) => (state.wrecks || []).filter((w) => w.by == null && sameKind(w.type, type)).sort((a, b) => b.t - a.t);
const spotOf = (w) => ({ k: 'wreck', id: w.id, lon: w.lon, lat: w.lat, stay: DEADSHIP.dive });
/** L'épave vers laquelle ce navire va, ou au-dessus de laquelle il plonge ; null sinon. */
export function wreckAhead(state, ship) {
  const v = ship.status === 'sea' ? ship.voyage : null, s = v ? v.spots?.find((x) => x.k === 'wreck') : ship.via;
  return wreckById(state, v?.dive ?? (s?.k === 'wreck' ? s.id : null));
}
/** Pourquoi ce navire ne peut pas y plonger (null : il peut). */
export function diveWhy(state, ship, w) {
  const v = ship.status === 'sea' ? ship.voyage : null, spot = v ? v.spots?.find((s) => !s.on) : ship.via;
  if (w.by != null) return `Trop tard : ${state.companies[w.by].name} a déjà pris son numéro.`;
  if (ship.hijacked || ship.seized || ship.status === 'laidup') return 'Ce navire est retenu.';
  if (ship.dark || ship.contraband) return 'Ce qu\'il porte ne s\'arrête pas en chemin.';
  if (ship.stop) return `Il s'arrête déjà à ${portName(ship.stop.port)}.`; // une escale du Trident : son retard se compte chez le client, pas ici (sim/trident/stop.js)
  if (v?.dive != null || (spot && (spot.k !== 'wreck' || spot.id !== w.id))) return 'Il a déjà un passage prévu en mer.';
  if (v && (v.anchor || PORTS[v.to].far)) return 'Ce voyage ne s\'interrompt pas.';
  return null;
}
/** Ce que coûte la plongée : detourQuote (jours, carburant, arrivée, retard), et up : l'heure où la plaque est à bord. En mer, ou à quai vers `to`. */
export function diveQuote(state, ctx, ship, w, to = null, speed = null) {
  const q = detourQuote(state, ctx, ship, spotOf(w), to, speed);
  return q.error ? q : { ...q, up: q.reach + DEADSHIP.dive / 2 };
}
/** L'y envoyer : en mer, tout de suite ; à quai, au prochain départ vers `to`. w null : il y renonce (à quai). */
export function sendDive(state, ctx, shipId, wreckId, to = null) {
  const ship = shipById(state, shipId), w = wreckById(state, wreckId);
  if (!ship) return fail('Navire introuvable.');
  if (wreckId == null) { if (ship.via?.k === 'wreck') ship.via = null; return { ok: true }; }
  const why = w ? diveWhy(state, ship, w) : 'Impossible ici.';
  if (why) return fail(why);
  if (ship.status === 'sea') return passBy(state, ctx, ship, spotOf(w), `Se détourne vers l'épave du ${w.name}`);
  const q = diveQuote(state, ctx, ship, w, to);
  if (q.error) return fail(q.error);
  ship.via = { ...spotOf(w), to };
  return { ok: true };
}
/** Le navire arrive au-dessus de l'épave (sim/game.js, spotsPassed) : il s'arrête, les plongeurs descendent. Un numéro par épave : au premier arrivé. */
export function wreckReached(state, ship, spot, notes, note) {
  const w = wreckById(state, spot.id), v = ship.voyage, late = !w || w.by != null;
  if (late || spot.off > DEADSHIP.off) {
    v.eta -= spot.stay;
    if (w) note(state, notes, 'info', ship, late ? `Le ${ship.name} arrive trop tard sur l'épave du ${w.name} : ${state.companies[w.by].name} a déjà pris son numéro. Il reprend sa route.` : `L'ouragan a trop éloigné le ${ship.name} de l'épave du ${w.name} : pas de plongée, il reprend sa route.`);
    return;
  }
  w.by = ship.owner; w.byT = state.t;
  v.dive = w.id;
  v.progress = spot.nm;
  v.stalledUntil = state.t + spot.stay;
  shipLog(state, ship, `Plongée sur l'épave du ${w.name}`);
}
/** La plaque est à bord : le numéro est à la compagnie (sim/game.js, l'attente finie). */
export function diveDone(state, ship, notes, note) {
  const w = wreckById(state, ship.voyage.dive), company = companyOf(state, ship);
  ship.voyage.dive = null;
  if (!w) return;
  w.by = company.id; // le navire a pu changer de mains pendant la plongée
  (company.deadNumbers ??= []).push({ name: w.name, type: w.type, t: state.t, wreck: true });
  shipLog(state, ship, `Plaque du ${w.name} remontée`);
  news(state, `Rumeurs : des plongeurs ont été vus au-dessus de l'épave du ${w.name}.`, { kind: 'event' });
  const n0 = notes.length;
  note(state, notes, 'dive', ship, `Les plongeurs du ${ship.name} remontent la plaque du ${w.name}. À Karachi ou à Chittagong, son numéro effacera l'embargo d'un de vos ${kindWord(w.type)}.`);
  if (notes.length > n0) notes[n0].wreck = { name: w.name, type: w.type, own: w.cid === company.id };
}

// ---------- L'ordinateur (l'ombre seulement, comme pour les papiers : ai.js aiPapers) ----------
const marked = (state, ship) => { const t = taintActive(state, ship); return !!t && (taintEnd(t) - state.t) / D >= DEADSHIP.ai.left; };
/** Un navire marqué, à quai sans cargaison : il fait souder le numéro que sa compagnie garde, ou va là où on le soude. Rend vrai s'il s'en occupe. */
export function aiWeld(state, ctx, ship, company) {
  const A = DEADSHIP.ai;
  if (company.blacklisted || ship.cargo || state.t < nextWeld(company) || !marked(state, ship) || !numberFor(company, ship.type)) return false;
  const q = deadQuote(state, ship);
  if (q && !q.why) return company.cash >= q.cost * A.cash && buyDeadNumber(state, ship.id).ok;
  const T = SHIP_TYPES[ship.type], to = DEADSHIP.ports.filter((p) => gangHere(state, p)).map((p) => ({ p, plan: planVoyage(state, ctx, ship, p, T.speed) })).filter((x) => !x.plan.error && x.plan.nm <= A.nm).sort((a, b) => a.plan.nm - b.plan.nm)[0];
  return !!to && company.cash >= (to.plan.fuelCost + papersCost(state, ship, to.p, company)) * A.cash && depart(state, ctx, ship.id, to.p, T.speed, true).ok;
}
/** Une fois par semaine : une épave dont le numéro servirait à un de ses navires marqués, et un navire en mer qui y perd peu de jours, sans retard. */
export function deadshipDaily(state, ctx) {
  const free = (state.wrecks || []).filter((w) => w.by == null);
  if (!free.length) return;
  for (const c of state.companies) {
    if (c.human || c.bankrupt || c.blacklisted || c.ai?.leaning !== 'ombre' || Math.floor(state.t / D) % 7 !== c.id % 7) continue;
    const fleet = shipsOf(state, c.id);
    if (fleet.some((s) => wreckAhead(state, s))) continue;
    for (const w of free) {
      if (numberFor(c, w.type) || !fleet.some((s) => sameKind(s.type, w.type) && marked(state, s))) continue;
      const near = fleet.filter((s) => s.status === 'sea' && !diveWhy(state, s, w)).map((s) => ({ s, nm: off(ctx, s, w) })).sort((a, b) => a.nm - b.nm)[0];
      if (!near || near.nm / (D * SHIP_TYPES[near.s.type].speed) > DEADSHIP.ai.days) continue;
      const q = diveQuote(state, ctx, near.s, w);
      if (!q.error && !q.late && q.days <= DEADSHIP.ai.days && c.cash >= q.pay * DEADSHIP.ai.cash && sendDive(state, ctx, near.s.id, w.id).ok) break;
    }
  }
}
// Les milles que ce navire en mer ferait en plus pour passer par l'épave, à vol d'oiseau.
function off(ctx, ship, w) {
  const route = ctx.shipRoute(ship), to = PORTS[ship.voyage.to];
  if (!route) return Infinity;
  const p = pointAlong(route, ship.voyage.progress);
  return haversineNm(p.lon, p.lat, w.lon, w.lat) + haversineNm(w.lon, w.lat, to.lon, to.lat) - haversineNm(p.lon, p.lat, to.lon, to.lat);
}
