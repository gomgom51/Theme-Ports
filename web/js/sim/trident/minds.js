// Ce que l'ordinateur fait du défi de l'été : toutes ses compagnies, dirigeants compris, avec les règles et les indices du
// joueur. Rien ne se déclenche à une date ou à une somme fixe : chaque geste se paie (jours perdus, voyage à perte) et vaut ce
// que vaut le prix × la chance de le gagner, partagée entre les compagnies en lice.
//  tridentDay : les engagements (choisir son navire, sceller) et la course de chaque navire en mer.
//  tridentWreck : l'épave d'Augustin, avec ce que la compagnie s'accorde pour un navire (un dirigeant : Expert.budget).
//  tridentMove : un navire libre à quai (fouiller ici, charger du grain, aller fouiller, réparer l'épave), avant de chercher du fret.
//  tridentLure : ce qu'un voyage vers ce port vaut de plus pour le défi, en dollars ; jamais de quoi prendre un voyage à perte.
import { PORTS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { TRIDENT } from '../../data/trident.js';
import * as eco from '../economy.js';
import * as act from '../actions.js';
import { bookTotal, creditRoom, fleetFree, netWorth, portName, shipById, shipLog, shipsOf, shipYield } from '../core.js';
import { pointCost } from '../defects.js';
import { HOURS_PER_DAY } from '../util.js';
import { shipDwt } from '../tech.js';
import { pactRoom } from '../pact.js';
import { alive, allWorth, dayOf, draw, live } from './kit.js';
import { tenth } from './prizes.js';
import { chooseNinety } from './ninety.js';
import { flagAt, flagsLeft, flagWhy } from './ten.js';
import { grainOffers } from './granary.js';
import { promiseNeed, sealPromise, sealWhy } from './promise.js';
import { crateOf, searchWhy, searchesLeft } from './crate.js';
import { enterMakeover, makeoverOpen } from './makeover.js';
import { buyWreck, searchPort, setErrand, takeGrain } from './acts.js';

const D = HOURS_PER_DAY;
// Ce que vaut le prix de l'été pour cette compagnie : l'argent de Leo et de Max ; les autres pèsent une part de ce qu'elle vaut.
function prizeWorth(state, c, host) {
  if (host === 'leo' || host === 'max') return tenth(state);
  if (host === 'augustin') return 4e6;
  return 1e6 + 0.02 * Math.max(0, netWorth(state, c.id));
}
const chance = (state) => 1 / Math.max(2, alive(state).length);
// Ce qu'un jour de ce navire rapporte d'habitude : ce que coûte de l'occuper à autre chose.
function dayWorth(state, c, ship) {
  const T = SHIP_TYPES[ship.type], y = shipYield(state, ship).perDay;
  return Math.max(eco.fixedDayCost(T, c.flag, 'active', eco.ageYears(state, ship)), y || 0);
}

// Le navire en lice (tour du monde, épave) : l'ordinateur ne le vend pas de l'été, sauf au bord de la saisie.
export function tridentStays(state, ship) {
  const d = live(state)?.data;
  return !!d && (d.pick?.[ship.owner]?.ship ?? d.ship?.[ship.owner]) === ship.id;
}
// La vente d'un navire par choix (remplacé, trop usé, visite trop chère) : pas celle d'un navire en lice.
export const sellOwn = (state, ctx, ship) => (tridentStays(state, ship) ? { ok: false } : act.sellShip(state, ctx, ship.id));

export function tridentDay(state, ctx, rng, c) {
  const now = live(state);
  if (!now || c.bankrupt) return;
  if (now.game === 'ninety') pickShip(state, now, c);
  if (now.game === 'promise') seal(state, now, c);
  if (now.game === 'makeover' && !c.ai?.leader && !c.human) {
    const kept = shipsOf(state, c.id).filter((s) => !s.aiRetire), full = kept.length >= Math.min(pactRoom(c), fleetFree(state, c.id));
    const old = full ? kept.filter((s) => s.status !== 'laidup').sort((a, b) => eco.shipValue(state, a) - eco.shipValue(state, b))[0] : null;
    if (tridentWreck(state, ctx, rng, c, shipBudget(state, c), { full, old })) { // son achat du mois ; flotte pleine : le moins bon part
      c.ai.nextFleet = Math.max(c.ai.nextFleet || 0, state.t + 30 * D);
      if (old) old.aiRetire = -1;
    }
    // Tant qu'elle n'est pas remise en état, l'argent lui va d'abord : pas d'autre navire.
    const mine = shipById(state, now.data.pick[c.id]?.ship);
    if (mine?.owner === c.id && mine.condition < TRIDENT.makeover.need) c.ai.nextFleet = Math.max(c.ai.nextFleet || 0, state.t + 2 * D);
  }
  if (now.game === 'ten' || now.game === 'crate') for (const s of shipsOf(state, c.id)) if (s.status === 'sea' && !s.errand && wants(state, now, c, s, s.voyage.to)) setErrand(state, s.id, s.voyage.to);
}
// Un bon tour du monde : vite, partout (petit tirant d'eau), avec des cales qui prennent de tout.
function pickShip(state, now, c) {
  if (now.data.ship[c.id] != null || state.t >= dayOf(now.year, TRIDENT.signBy)) return;
  const fit = (s) => { const T = SHIP_TYPES[s.type]; return (T.speed * (1 + 0.35 * T.holds.length)) / (6 + T.draft); };
  const best = shipsOf(state, c.id).filter((s) => !s.seized && !s.hijacked && s.status !== 'laidup').sort((a, b) => fit(b) - fit(a))[0];
  if (best) chooseNinety(state, c.id, best.id);
}
// La promesse : ce que le dernier mois annonce pour trois mois, face à la barre, avec un peu d'audace ou de prudence.
function seal(state, now, c) {
  if (sealWhy(state, c.id) || state.t < now.t0 + Math.floor(draw(state, now.year, 'sceau', c.id) * 7) * D) return;
  const m = c.lastMonth || {}, seen = 3 * (bookTotal(m) - (m.rachats || 0) - (m.trident || 0)), over = seen / Math.max(1, promiseNeed(now, c.id, 0)) - 1;
  sealPromise(state, c.id, Math.min(300, Math.max(0, over * (0.4 + 0.7 * draw(state, now.year, 'audace', c.id)) * 100)));
}
// Ce qu'une compagnie ordinaire s'accorde pour un navire d'occasion (ai.js, aiDaily) : l'essentiel de sa caisse, plus un crédit
// qui en dépend. Une épave est un navire comme un autre : elle rapporte du fret, et se revend.
function shipBudget(state, c) {
  const keep = shipsOf(state, c.id).reduce((s, sh) => s + eco.fixedDayCost(SHIP_TYPES[sh.type], c.flag, sh.status, 0, sh.crew) * 30, 0);
  return c.cash * 0.85 + Math.min(creditRoom(state, c), Math.max(0, c.cash * 0.6)) - keep;
}
// La remise en état d'une épave jusqu'à l'état exigé : ce que l'ordinateur ajoute au prix affiché, comme pour une occasion.
const refit = (state, l) => Math.max(0, TRIDENT.makeover.need + 5 - l.condition) * pointCost(SHIP_TYPES[l.type], 1 + (100 - l.condition) / 120) * eco.repairIndex(state);
// Une épave pour le concours : une trouvaille de juin s'il en a une, sinon l'une des cinq que son budget porte, remise en état
// comprise, à crédit s'il le faut. Flotte pleine (`full`) : seulement si, remise en état, elle vaut mieux que `old`, le navire qui
// lui céderait sa place (à l'appelant de le vendre). Vrai si une épave est achetée.
export function tridentWreck(state, ctx, rng, c, budget, { full = false, old = null } = {}) {
  const now = live(state, 'makeover');
  if (!now || c.bankrupt || now.data.pick[c.id] || !makeoverOpen(state) || state.t < now.t0 + Math.floor(draw(state, now.year, 'epave', c.id) * 14) * D) return false;
  const find = (now.data.finds[c.id] || []).find((f) => shipById(state, f.ship)?.owner === c.id);
  if (find) { enterMakeover(state, c.id, find.ship); return false; }
  if (full && !old) return false;
  const least = full ? eco.shipValue(state, old) : 0;
  const ok = now.data.lots.filter((l) => { const all = l.price + refit(state, l); return all <= budget && all > least; });
  if (!ok.length) return false;
  const l = ok[Math.floor(draw(state, now.year, 'choix', c.id) * ok.length)];
  if (l.price > c.cash - 300000) act.borrow(state, c.id, l.price - c.cash + 300000);
  return buyWreck(state, ctx, rng, c.id, l.i).ok;
}

// Les ports encore possibles pour la caisse (indices, moins les ports fouillés), et ce que vaut d'en fouiller un. Trois fouilles
// seulement : tant que les ports sont plus nombreux que toutes les fouilles qui restent en mer, attendre un indice ne risque
// presque rien ; chacun a sa patience (un tirage par compagnie et par été).
function crateHunt(state, c) {
  const X = crateOf(state), now = live(state, 'crate');
  if (!X || X.found || searchesLeft(now, c.id) - shipsOf(state, c.id).filter((s) => s.errand?.k === 'search').length <= 0) return null;
  const ports = X.left.filter((p) => !X.searched[p]), all = alive(state).reduce((a, o) => a + searchesLeft(now, o.id), 0);
  if (!ports.length || ports.length > all * (0.4 + 0.8 * draw(state, now.year, 'patience', c.id))) return null;
  return { ports, worth: (allWorth(state) * TRIDENT.crate.back.share + prizeWorth(state, c, 'viktor')) / ports.length };
}
// Planter ou fouiller à l'arrivée ? Un drapeau ne coûte rien, mais il n'y en a que dix : jusqu'en août, on en garde trois ; ils
// partent alors n'importe où, ou plus tôt chez un concurrent.
function wants(state, now, c, ship, port) {
  if (now.game === 'ten') {
    if (!ship.cargo || flagWhy(state, c.id, port)) return false;
    return flagsLeft(now, c.id) > 3 || flagAt(state, port) != null || state.t > now.end - 31 * D;
  }
  if (searchWhy(state, c.id, port)) return false;
  const H = crateHunt(state, c);
  return !!H && H.ports.includes(port) && H.worth > dayWorth(state, c, ship);
}

export function tridentMove(state, ctx, c, ship) {
  const now = live(state);
  if (!now || ship.cargo || ship.dark) return false;
  if (now.game === 'crate') return hunt(state, ctx, now, c, ship);
  if (now.game === 'granary') return grain(state, ctx, now, c, ship);
  // L'épave d'Augustin : remise au-dessus de l'état exigé au premier chantier.
  if (now.game === 'makeover' && now.data.pick[c.id]?.ship === ship.id && ship.condition < TRIDENT.makeover.need + 2 && PORTS[ship.port].repair >= 1) {
    const rc = act.repairQuote(state, ship, TRIDENT.makeover.need + 5);
    if (rc?.cost > c.cash - 100000) act.borrow(state, c.id, rc.cost - c.cash + 200000);
    return !!act.repair(state, ship.id, TRIDENT.makeover.need + 5).ok;
  }
  return false;
}
function hunt(state, ctx, now, c, ship) {
  const H = crateHunt(state, c), day = dayWorth(state, c, ship);
  if (!H) return false;
  if (H.ports.includes(ship.port)) return H.worth > day && !!searchPort(state, ship.id).ok;
  // Aller fouiller à vide : quand il reste peu de ports, le plus proche, et si aucun de ses navires n'y va déjà.
  const T = SHIP_TYPES[ship.type], busy = new Set(shipsOf(state, c.id).filter((s) => s.errand?.k === 'search').map((s) => s.errand.port));
  const best = H.ports.filter((p) => !busy.has(p) && eco.fitsPort(p, ship)).map((p) => {
    const nm = ctx.distanceInfo(ship.port, p, ctx.closedCanals(state, ship))?.nm;
    return nm ? { p, days: nm / (24 * T.speed) } : null;
  }).filter((x) => x && state.t + (x.days + 1) * D < now.end).sort((a, b) => a.days - b.days)[0];
  if (!best || H.worth * 0.5 < (best.days + 1) * day * 1.5) return false; // 0,5 : un autre peut arriver le premier ; 1,5 : le plein du voyage à vide
  if (!act.depart(state, ctx, ship.id, best.p, T.speed, true).ok) return false;
  setErrand(state, ship.id, best.p);
  shipLog(state, ship, `En route pour fouiller ${portName(best.p)}`);
  return true;
}
// Un chargement de grain : le premier navire d'une compagnie vaut la vertu de l'aide ; chacun compte pour le prix, plus il
// paraît possible de remplir le grenier.
function grain(state, ctx, now, c, ship) {
  const best = grainOffers(state, ctx, ship).filter((o) => !o.late).sort((a, b) => a.eta - b.eta)[0];
  if (!best) return false;
  const X = now.data, days = (best.eta - state.t) / D, loss = best.pay / TRIDENT.granary.pay - best.pay + days * dayWorth(state, c, ship) * 0.6;
  const hope = Math.min(1, 0.3 + X.got / X.goal), virtue = X.by[c.id] ? 0 : TRIDENT.granary.virtue * (c.ai?.leaning === 'vertueux' ? 400000 : 150000);
  if (hope * (virtue + (prizeWorth(state, c, 'grace') * chance(state)) / 3) < loss) return false;
  return !!takeGrain(state, ctx, ship.id, best.to).ok;
}

// o : un chargement (jobOptions, brains) : { to, days, c ou qty }.
export function tridentLure(state, ship, o) {
  const now = live(state), c = state.companies[ship.owner], port = o.to;
  if (!now || state.t + o.days * D > now.end) return 0;
  const load = (o.c?.qty ?? o.qty ?? 0) / Math.max(1, shipDwt(ship));
  const step = (host) => (prizeWorth(state, c, host) * chance(state)) / 8;
  if (now.game === 'ninety') return now.data.ship[c.id] === ship.id && load >= TRIDENT.load && !now.data.seen[c.id]?.flags.includes(PORTS[port].flag) ? step('leo') : 0;
  if (now.game === 'ten') return load >= TRIDENT.load && !flagWhy(state, c.id, port) && flagsLeft(now, c.id) > 0 ? step('petruta') * (flagAt(state, port) ? 1.5 : 1) : 0;
  if (now.game === 'crate') { const H = crateHunt(state, c); return H && H.ports.includes(port) ? Math.max(0, H.worth - dayWorth(state, c, ship)) : 0; }
  return 0;
}
