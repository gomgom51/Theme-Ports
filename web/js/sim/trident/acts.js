// Ce qu'une compagnie fait pour le défi de l'été (joueur ou ordinateur) : fouiller un port, charger une pièce ou du grain, vendre
// la cargaison de Max, passer un contrat à une associée, acheter une épave d'Augustin, décider du sort de la caisse. À part de sim/trident.js, que sim/actions.js appelle : ce module-ci
// importe les actions (sim/actions.js, sim/mafia.js), jamais l'inverse.
import { TRIDENT } from '../../data/trident.js';
import { notReady, startBusy, acceptContract, borrowFor } from '../actions.js';
import { book, contractById, createShip, news, portName, shipById, shipLog, shipsOf, takeCrew } from '../core.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { darkPorts, starAt } from '../gangstars.js';
import { grantStar } from '../mafia.js';
import { winterKit } from '../home.js';
import { money } from '../format.js';
import { tell } from '../trident.js';
import { shipDwt } from '../tech.js';
import { HOURS_PER_DAY } from '../util.js';
import { live, allWorth, matesOf, rounded, NOT_HERE } from './kit.js';
import { crateBack, crateFound, SEARCH, searched, searchWhy } from './crate.js';
import { flagWhy } from './ten.js';
import { voteWhy } from './cities.js';
import { PIECE, pieceWhy, takePiece } from './light.js';
import { oddLoad, sellOdd, sellOddWhy } from './cargo.js';
import { grainOffers } from './granary.js';
import { makeoverOpen } from './makeover.js';
import { giftPort } from './prizes.js';

const fail = (msg) => ({ ok: false, msg });

// ---------- Une course pour le défi, choisie avec la destination ----------
// ship.errand : { k, port } ; null : rien. Coché au choix de la destination, ou pendant le voyage. k, par jeu : planter un
// drapeau, fouiller, voter, charger une pièce, vendre la cargaison de Max.
const ERRANDS = { ten: 'flag', crate: 'search', cities: 'vote', light: 'piece', cargo: 'sell' };
export const errandOf = (state) => ERRANDS[live(state)?.game] || null;
// Ce navire peut-il y faire quelque chose pour le défi ? (null : oui)
export function errandWhy(state, ship, port) {
  const k = errandOf(state), cid = ship.owner;
  if (k === 'flag') return flagWhy(state, cid, port);
  if (k === 'search') return searchWhy(state, cid, port);
  if (k === 'vote') return voteWhy(state, cid, port);
  if (k === 'piece') return pieceWhy(state, cid, port, ship);
  if (k === 'sell') return oddLoad(live(state), cid)?.ship === ship.id ? sellOddWhy(state, cid, port) : NOT_HERE;
  return NOT_HERE;
}
// Ce que ce navire débarquera dans ce port compte-t-il (un drapeau, un pays) ? null : oui.
export function loadWhy(state, ship, port) {
  const c = ship.cargo, to = c?.contractId ? contractById(state, c.contractId)?.to : port;
  if (!c) return 'Cale vide : il faut livrer quelque chose.';
  if (to && to !== port) return `Sa cargaison va à ${portName(to)}.`;
  return c.qty / Math.max(1, shipDwt(ship)) < TRIDENT.load ? 'Moins d\'un quart de la cale à bord : trop peu pour compter.' : null;
}
export function setErrand(state, shipId, port, on = true) {
  const ship = shipById(state, shipId), k = errandOf(state);
  if (!ship) return fail('Navire introuvable.');
  if (!on || !port) { ship.errand = null; return { ok: true }; }
  const why = errandWhy(state, ship, port);
  if (why) return fail(why);
  ship.errand = { k, port };
  return { ok: true };
}

// ---------- La caisse disparue ----------
// La fouille commence : l'une des trois de l'été (TRIDENT.crate.tries).
function startSearch(state, ship) {
  const X = live(state, 'crate').data;
  X.used[ship.owner] = (X.used[ship.owner] || 0) + 1;
  startBusy(state, ship, SEARCH, TRIDENT.crate.search);
  shipLog(state, ship, `Fouille du port de ${portName(ship.port)} pour la caisse de Viktor`);
}
export function searchPort(state, shipId) {
  const ship = shipById(state, shipId), err = notReady(ship);
  if (err) return fail(err);
  const why = searchWhy(state, ship.owner, ship.port);
  if (why) return fail(why);
  ship.errand = null;
  startSearch(state, ship);
  return { ok: true };
}
// Le navire vient de se libérer dans le port de sa course : la fouille, ou la pièce à charger, commence avant tout départ
// programmé. (Voter, planter, vendre : au déchargement ou à l'arrivée, dans le fichier du jeu.)
export function errandOnArrival(state, ship) {
  const k = ship.errand?.k;
  if ((k !== 'search' && k !== 'piece') || ship.errand.port !== ship.port || ship.status !== 'port' || ship.busyWhat) return false;
  ship.errand = null;
  if (k === 'piece') { const r = loadPiece(state, ship.id); if (!r.ok) shipLog(state, ship, `Pas de pièce à charger à ${portName(ship.port)} : ${r.msg}`); return r.ok; }
  if (searchWhy(state, ship.owner, ship.port)) { shipLog(state, ship, `Pas de fouille à ${portName(ship.port)} : un autre est passé avant, ou vos fouilles sont faites`); return false; }
  startSearch(state, ship);
  return true;
}
// La fouille est finie (game.portHour). Trouvée : le vainqueur est connu, le journal sort une édition spéciale.
export function searchDone(state, ship, notes) {
  const now = live(state, 'crate'), c = state.companies[ship.owner], r = now && searched(state, now, ship.owner, ship.port);
  if (!r) return;
  const say = (step, text) => { if (c.human) notes.push({ kind: 'trident', step, company: c.id, shipId: ship.id, port: ship.port, text }); };
  if (!r.found) { say('empty', `Le ${ship.name} a fouillé ${portName(ship.port)} : pas de caisse.`); return; }
  const F = now.data.found, all = allWorth(state);
  F.back = Math.max(1e5, rounded(all * TRIDENT.crate.back.share)); F.sell = Math.max(1e5, rounded(all * TRIDENT.crate.sell.share)); // fixés le jour de la trouvaille
  now.won = { cid: c.id, t: state.t };
  shipLog(state, ship, `La caisse de Viktor trouvée à ${portName(ship.port)}`);
  tell(state, notes, now);
  if (!c.human) crateChoice(state, c.id, sells(c) ? 'sell' : 'back', sells(c) ? starTowns(c)[0] : null);
}
// Une compagnie de l'ordinateur vend la caisse quand elle vit dans l'ombre ; les autres la rendent.
export const sells = (c) => c.ai?.leaning === 'ombre' || !!c.blacklisted;
export const cratePending = (state, cid) => { const F = crateFound(state); return F?.cid === cid ? F : null; };
// Les villes dont le gang peut encore donner une étoile, la mieux engagée d'abord.
export const starTowns = (c) => darkPorts().filter((p) => starAt(c, p) < 4).sort((a, b) => starAt(c, b) - starAt(c, a));
// how : 'back' (rendue : de la vertu et la récompense), 'sell' (vendue : le double, et une étoile auprès du gang choisi).
export function crateChoice(state, cid, how, port = null) {
  const F = cratePending(state, cid), c = state.companies[cid];
  if (!F) return fail('Aucune caisse à remettre.');
  if (how === 'back') { crateBack(state, F); return { ok: true, cash: F.back }; }
  const towns = starTowns(c), at = towns.includes(port) ? port : towns[0] || null;
  F.how = 'sell'; F.gang = at;
  book(state, c, F.sell, 'trident');
  if (at) grantStar(state, c, at);
  news(state, `La caisse de Viktor a changé de mains. ${c.name} n'en dit pas plus.`, { company: cid, kind: 'event' });
  return { ok: true, cash: F.sell, port: at };
}

// ---------- Le grand ouvrage ----------
// Une pièce sur le pont, à côté de la cargaison : une demi-journée à quai.
export function loadPiece(state, shipId) {
  const ship = shipById(state, shipId), err = notReady(ship);
  if (err) return fail(err);
  const why = pieceWhy(state, ship.owner, ship.port, ship);
  if (why) return fail(why);
  takePiece(state, ship);
  startBusy(state, ship, PIECE, TRIDENT.light.hours);
  shipLog(state, ship, `Pièce du grand ouvrage chargée à ${portName(ship.port)}`);
  return { ok: true };
}

// ---------- La même cargaison pour tous ----------
// Vendre ici, à quai (sim/trident/cargo.js) ; le journal l'annonce à tout le monde.
export function sellOddHere(state, shipId) {
  const ship = shipById(state, shipId);
  if (ship?.status !== 'port') return fail('Il faut être à quai pour vendre.');
  const r = sellOdd(state, ship);
  if (r.ok) news(state, r.news, { company: ship.owner, kind: 'event' });
  return r;
}

// ---------- Drôles d'associés ----------
// Passer un contrat à une associée : il lui est gardé TRIDENT.pairs.pass jours, et le chargeur ne regarde pas sa confiance. Un
// seul à la fois ; il faut un navire à quai là où il part (on ne passe que ce qu'on voit). null : on peut.
export function passWhy(state, cid, c) {
  const now = live(state, 'pairs'), mates = matesOf(state, cid), had = now && contractById(state, now.data.passed[cid]);
  if (!now || !mates.length) return 'Aucune associée cet été.';
  if (!c || c.takenBy !== null || c.charity || c.special || c.embargo || !c.client || (c.reservedFor != null && c.reservedUntil > state.t)) return 'Ce contrat ne se passe pas.';
  if (!shipsOf(state, cid).some((s) => s.status === 'port' && s.port === c.from)) return 'Il faut un navire à quai dans ce port.';
  return had && had.takenBy === null && had.reservedUntil > state.t ? 'Vous avez déjà passé un contrat, qui l\'attend encore.' : null;
}
export function passContract(state, cid, contractId, to = null) {
  const c = contractById(state, contractId), why = passWhy(state, cid, c), mates = matesOf(state, cid);
  if (why) return fail(why);
  const mate = state.companies[mates.includes(to) ? to : mates[0]];
  const until = state.t + TRIDENT.pairs.pass * HOURS_PER_DAY;
  Object.assign(c, { reservedFor: mate.id, reservedUntil: until, expires: Math.max(c.expires, until), minRep: 0, clientRep: 0, passedBy: cid });
  live(state, 'pairs').data.passed[cid] = c.id;
  if (mate.human) (state.queuedNotes ??= []).push({ kind: 'trident', step: 'passed', company: mate.id, port: c.from, good: true, text: `${state.companies[cid].name} vous passe un contrat : de ${portName(c.from)} à ${portName(c.to)}, gardé pour vous pendant ${TRIDENT.pairs.pass} jours.` });
  return { ok: true, mate: mate.id };
}

// ---------- Le grenier vide ----------
// Charger du grain pour l'un des trois ports : le contrat n'existe qu'à partir d'ici, à la cale du navire.
export function takeGrain(state, ctx, shipId, to, opts = {}) {
  const ship = shipById(state, shipId), err = notReady(ship);
  if (err) return fail(err);
  const o = grainOffers(state, ctx, ship).find((x) => x.to === to);
  if (!o) return fail('Pas de grain à charger ici pour ce port.');
  const { eta, late, speed, ...c } = o;
  c.id = state.nextId++;
  state.contracts.push(c);
  const r = acceptContract(state, ctx, shipId, c.id, opts);
  if (!r.ok) state.contracts = state.contracts.filter((x) => x !== c);
  return r;
}

// ---------- La seconde jeunesse ----------
export const wreckPort = (state, ctx, company, lot) => giftPort(state, ctx, company, lot.type);
export function buyWreck(state, ctx, rng, cid, i, { loan = false } = {}) {
  const now = live(state, 'makeover'), c = state.companies[cid], l = now?.data.lots[i];
  if (!l || !makeoverOpen(state)) return fail('Il fallait choisir avant le 1er juillet.');
  if (now.data.pick[cid]) return fail('Vous avez déjà votre navire pour ce défi.');
  if (loan) { const b = borrowFor(state, cid, l.price); if (!b.ok) return b; }
  if (l.price > c.cash) return fail(`Il faut ${money(l.price)} pour cet achat.`);
  c.cash -= l.price;
  const port = wreckPort(state, ctx, c, l);
  const ship = createShip(state, rng, cid, l.type, { port, age: l.age, condition: l.condition, name: l.name, seed: l.i + now.year * 10, look: l.look });
  ship.gen = l.gen; ship.paid = l.price;
  winterKit(c, ship);
  now.data.pick[cid] = { ship: ship.id, price: l.price, t: state.t, lot: i };
  takeCrew(state, ship); // l'équipage qui attendait un navire (sim/crewmove.js)
  shipLog(state, ship, `Acheté à Augustin pour ${money(l.price)}, à ${portName(port)}`);
  news(state, `${c.name} achète le ${ship.name} (${SHIP_TYPES[l.type].name.toLowerCase()}) à Augustin.`, { company: cid, kind: 'fleet' });
  return { ok: true, ship };
}
export const freeShips = (state, cid) => shipsOf(state, cid).filter((s) => !s.seized && !s.hijacked && s.status !== 'laidup');
