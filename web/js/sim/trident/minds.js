// Ce que l'ordinateur fait du défi de l'été : toutes ses compagnies, dirigeants compris, avec les règles et les indices du
// joueur. Rien ne se déclenche à une date ou à une somme fixe : chaque geste se paie (jours perdus, voyage à perte) et vaut ce
// que vaut le prix × la chance de le gagner, partagée entre les compagnies en lice. Un dirigeant y ajoute ce que le prix apporte à
// la victoire qu'il vise (aims.js) : il met plus dans les jeux qui la servent. Les jeux de la deuxième vague : plans.js.
//  tridentDay : les engagements (choisir son navire, sceller) et la course de chaque navire en mer.
//  tridentWreck : l'épave d'Augustin, avec ce que la compagnie s'accorde pour un navire (un dirigeant : Expert.budget).
//  tridentMove : un navire libre à quai (fouiller ici, charger du grain, aller fouiller, réparer l'épave), avant de chercher du fret.
//  tridentLure : ce qu'un voyage vers ce port vaut de plus pour le défi, en dollars ; jamais de quoi prendre un voyage à perte.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { TRIDENT } from '../../data/trident.js';
import * as eco from '../economy.js';
import * as act from '../actions.js';
import { bookTotal, contractById, creditRoom, fleetFree, portName, shipById, shipLog, shipsOf, ownShips, shipYield } from '../core.js';
import { pointCost } from '../defects.js';
import { HOURS_PER_DAY } from '../util.js';
import { shipDwt } from '../tech.js';
import { pactRoom } from '../pact.js';
import { tridentRows } from '../trident.js';
import { alive, allWorth, draw, live, summerProfit } from './kit.js';
import { plainWorth } from './prizes.js';
import { prizeAim, starAim, virtueAim } from './aims.js';
import { flagAt, flagsLeft, flagWhy } from './ten.js';
import { grainOffers } from './granary.js';
import { promiseNeed, sealPromise, sealWhy } from './promise.js';
import { crateOf, searchWhy, searchesLeft } from './crate.js';
import { enterMakeover, makeoverOpen } from './makeover.js';
import { buyWreck, searchPort, sells, setErrand, takeGrain } from './acts.js';
import { daysTo, enterBest } from './plankit.js';
import { boxOf, farOf } from '../far.js';
import { stuntStays } from '../stunts.js';
import { planShip, PLANS } from './plans.js';

const D = HOURS_PER_DAY;
// Une chance égale pour toutes les compagnies : qui joue le jeu sans courir après le prix.
const chance = (state) => 1 / Math.max(2, alive(state).length);
// Le prix de l'été, pour cette compagnie : ce qu'il vaut pour toutes, et ce qu'il apporte à la victoire que vise un dirigeant.
const prizeWorth = (state, c, host) => plainWorth(state, c, host) + prizeAim(state, c, host).v;
// L'envie d'un dirigeant (0 à 1), selon ce que ce prix apporte à sa victoire. Les autres compagnies : 0.
const keen = (state, c, host) => prizeAim(state, c, host).keen;
// Sa chance s'il s'y met vraiment : à partager avec ceux qui s'y mettent aussi, les joueurs et les dirigeants que ce prix sert.
const goesFor = (state, c, host) => 1 / (1 + alive(state).reduce((a, o) => a + (o === c ? 0 : o.human ? 1 : keen(state, o, host)), 0));
const odds = (state, c, host) => { const k = keen(state, c, host); return (1 - k) * chance(state) + k * goesFor(state, c, host); };
// Ce que vaut un pas de plus (un pays, un drapeau, un voyage de grain), sur les STEPS d'un bel été : une chance égale pour toutes,
// et, à la mesure de son envie, le calcul d'un joueur qui veut gagner. Sa chance de juin laisse alors la place, à mesure que l'été
// passe, à ce que dit le classement : ce qui lui manque pour passer seul devant (ou son avance). coming : ses pas déjà en route ;
// unit : ce qu'un pas ajoute au classement (des milles, des points) ; steps : les pas d'un bel été, quand ce jeu en compte moins.
const STEPS = 8;
const passed = (state, now) => Math.max(0, Math.min(1, (state.t - now.t0) / (now.end - now.t0))); // la part de l'été déjà passée
function stepWorth(state, now, c, coming = 0, unit = 1, steps = STEPS) {
  const k = keen(state, c, now.host), share = ((1 - k) * chance(state)) / steps;
  if (!k) return prizeWorth(state, c, now.host) * share;
  const rows = tridentRows(state, now), mine = (rows.find((r) => r.cid === c.id)?.v || 0) / unit + coming, top = Math.max(0, ...rows.filter((r) => r.cid !== c.id).map((r) => r.v || 0)) / unit;
  const gone = passed(state, now), gap = mine > top ? mine - top + 1 : top + 1 - mine;
  return prizeWorth(state, c, now.host) * (share + (k * ((1 - gone) * goesFor(state, c, now.host) + gone / gap)) / (1 + steps * (1 - gone)));
}
// Ce qu'un jour de ce navire rapporte d'habitude : ce que coûte de l'occuper à autre chose.
function dayWorth(state, c, ship) {
  const T = SHIP_TYPES[ship.type], y = shipYield(state, ship).perDay;
  return Math.max(eco.fixedDayCost(T, c.flag, 'active', eco.ageYears(state, ship)), y || 0);
}

const SHARED = { dayWorth, stepWorth, prizeWorth, odds, passed };

// Le navire en lice (tour du monde, épave, cargaison de Max…) : l'ordinateur ne le vend pas de l'été, sauf au bord de la saisie.
export function tridentStays(state, ship) {
  if (ship.lent) return true;
  const now = live(state);
  return !!now && (now.data.pick?.[ship.owner]?.ship === ship.id || planShip(now, ship));
}
// La vente d'un navire par choix (remplacé, trop usé, visite trop chère) : pas celle d'un navire en lice, ni d'un navire attendu pour un
// exploit de la légende (sim/stunts.js).
export const sellOwn = (state, ctx, ship) => (tridentStays(state, ship) || stuntStays(state.companies[ship.owner], ship) ? { ok: false } : act.sellShip(state, ctx, ship.id));

export function tridentDay(state, ctx, rng, c) {
  const now = live(state);
  if (!now || c.bankrupt) return;
  if (now.game === 'ninety') enterBest(state, now, c);
  PLANS[now.game]?.day?.(state, ctx, now, c, SHARED);
  if (now.game === 'promise') seal(state, now, c);
  if (now.game === 'makeover' && !c.ai?.leader && !c.human) {
    const kept = ownShips(state, c.id).filter((s) => !s.aiRetire), full = kept.length >= Math.min(pactRoom(c), fleetFree(state, c.id));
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
// La promesse : ce que le dernier mois annonce pour trois mois, face à la barre, avec un peu d'audace ou de prudence. Un dirigeant
// que le prix sert promet au plus près de ce qu'il croit pouvoir tenir.
function seal(state, now, c) {
  if (sealWhy(state, c.id) || state.t < now.t0 + Math.floor(draw(state, now.year, 'sceau', c.id) * 7) * D) return;
  const m = c.lastMonth || {}, seen = 3 * (bookTotal(m) - (m.rachats || 0) - (m.trident || 0)), over = seen / Math.max(1, promiseNeed(now, c.id, 0)) - 1;
  const low = 0.4 + 0.35 * keen(state, c, now.host);
  sealPromise(state, c.id, Math.min(300, Math.max(0, over * (low + (1.1 - low) * draw(state, now.year, 'audace', c.id)) * 100)));
}
// Ce qu'une compagnie ordinaire s'accorde pour un navire d'occasion (ai.js, aiDaily) : l'essentiel de sa caisse, plus un crédit
// qui en dépend. Une épave est un navire comme un autre : elle rapporte du fret, et se revend.
function shipBudget(state, c) {
  const keep = shipsOf(state, c.id).reduce((s, sh) => s + eco.fixedDayCost(SHIP_TYPES[sh.type], c.flag, sh.status, 0, sh.crew) * 30, 0);
  return c.cash * 0.85 + Math.min(creditRoom(state, c), Math.max(0, c.cash * 0.6)) - keep;
}
// La remise en état d'une épave jusqu'à l'état exigé : ce que l'ordinateur ajoute au prix affiché, comme pour une occasion.
const refit = (state, l) => Math.max(0, TRIDENT.makeover.need + 5 - l.condition) * pointCost(SHIP_TYPES[l.type], 1 + (100 - l.condition) / 120) * eco.repairIndex(state);
// Ce qu'une épave laisserait par dollar de prix, une fois remise en état (makeover.js makeoverResult, sans ce qu'elle gagnera).
const wreckYield = (state, l) => (eco.shipValue(state, { type: l.type, builtT: state.t - l.age * 365 * D, condition: TRIDENT.makeover.need + 5, gen: l.gen }) - l.price - refit(state, l)) / l.price;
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
  // Un dirigeant dont ce trident sert la victoire prend le meilleur ; les autres, au hasard.
  const l = keen(state, c, now.host) > 0 ? ok.map((x) => ({ x, v: wreckYield(state, x) })).sort((a, b) => b.v - a.v)[0].x : ok[Math.floor(draw(state, now.year, 'choix', c.id) * ok.length)];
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
  // La caisse elle-même : rendue (récompense et vertu) ou vendue (le double et une étoile), comme acts.js searchDone le choisira.
  const K = TRIDENT.crate, box = sells(c) ? allWorth(state) * K.sell.share + starAim(state, c) : allWorth(state) * K.back.share + virtueAim(state, c, K.back.virtue);
  return { ports, worth: (box + prizeWorth(state, c, 'viktor')) / ports.length };
}
// Planter ou fouiller à l'arrivée ? Un drapeau ne coûte rien, mais il n'y en a que dix : jusqu'en août, on en garde trois ; ils
// partent alors n'importe où, ou plus tôt chez un concurrent. Un drapeau planté tôt a tout l'été pour tomber : un dirigeant que le
// prix sert en garde d'autant plus que l'été est jeune.
function wants(state, now, c, ship, port) {
  if (now.game === 'ten') {
    if (!ship.cargo || flagWhy(state, c.id, port)) return false;
    const left = flagsLeft(now, c.id), save = keen(state, c, now.host) * (1 - passed(state, now)), anywhere = flagAt(state, port) != null || state.t > now.end - 31 * D;
    return left > (anywhere ? TRIDENT.flags * save : 3 + (TRIDENT.flags - 3) * save);
  }
  if (searchWhy(state, c.id, port)) return false;
  const H = crateHunt(state, c);
  return !!H && H.ports.includes(port) && H.worth > dayWorth(state, c, ship);
}

export function tridentMove(state, ctx, c, ship) {
  if (PORTS[ship.port].far) return leaveFar(state, ctx, ship);
  if (!ship.cargo && !ship.dark && sellBox(state, ctx, c, ship)) return true;
  const now = live(state);
  if (!now || ship.cargo || ship.dark) return false;
  if (PLANS[now.game]) return PLANS[now.game].move?.(state, ctx, now, c, ship, SHARED) || false;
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
// Un mouillage hors des listes (sim/far.js) : l'ordinateur n'y va que pour vendre une caisse, quand elle vaut mieux que les jours du
// voyage, et en repart vers le port le plus proche.
function sellBox(state, ctx, c, ship) {
  const b = boxOf(state, ship), F = farOf(state);
  if (!b || !F || b.v < (daysTo(ctx, state, ship, F.id) + 4) * 1.5 * dayWorth(state, c, ship)) return false;
  return !!act.depart(state, ctx, ship.id, F.id, SHIP_TYPES[ship.type].speed, true).ok;
}
function leaveFar(state, ctx, ship) {
  const near = PORT_IDS.filter((p) => eco.fitsPort(p, ship)).map((p) => ({ p, days: daysTo(ctx, state, ship, p) })).sort((a, b) => a.days - b.days);
  near.slice(0, 6).some((x) => act.depart(state, ctx, ship.id, x.p, SHIP_TYPES[ship.type].speed, true).ok);
  return true;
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
// paraît possible de remplir le grenier d'ici fin août.
function grain(state, ctx, now, c, ship) {
  const best = grainOffers(state, ctx, ship).filter((o) => !o.late).sort((a, b) => a.eta - b.eta)[0];
  if (!best) return false;
  const X = now.data, days = (best.eta - state.t) / D, loss = best.pay / TRIDENT.granary.pay - best.pay + days * dayWorth(state, c, ship) * 0.6;
  const hope = Math.min(1, X.got / X.goal + 0.3 * (1 - passed(state, now))), G = TRIDENT.granary, virtue = X.by[c.id] ? 0 : G.virtue * (c.ai?.leaning === 'vertueux' ? 400000 : 150000);
  // Un dirigeant : la vertu de l'aide une seule fois, et le prix pour ses trois meilleurs navires seulement, ceux en route compris.
  const going = shipsOf(state, c.id).filter((s) => contractById(state, s.cargo?.contractId)?.charity?.granary === now.year).map((s) => String(s.id));
  const mine = new Set([...Object.keys(X.by[c.id]?.ships || {}), ...going]), counts = mine.size < G.best || mine.has(String(ship.id));
  if (hope * (virtue + (mine.size ? 0 : virtueAim(state, c, G.virtue)) + (counts ? stepWorth(state, now, c, going.length) : 0)) < loss) return false;
  return !!takeGrain(state, ctx, ship.id, best.to).ok;
}

// o : un chargement (jobOptions, brains) : { to, days, profit, c ou qty }.
export function tridentLure(state, ship, o) {
  const now = live(state), c = state.companies[ship.owner], port = o.to;
  if (!now || state.t + o.days * D > now.end) return 0;
  if (PLANS[now.game]) return PLANS[now.game].lure?.(state, now, c, ship, o, SHARED) || 0;
  const load = (o.c?.qty ?? o.qty ?? 0) / Math.max(1, shipDwt(ship));
  if (now.game === 'ninety') return now.data.ship[c.id] === ship.id && load >= TRIDENT.load && !now.data.seen[c.id]?.flags.includes(PORTS[port].flag) ? stepWorth(state, now, c) : 0;
  if (now.game === 'ten') return load >= TRIDENT.load && !flagWhy(state, c.id, port) && flagsLeft(now, c.id) > 0 ? stepWorth(state, now, c) * (flagAt(state, port) ? 1.5 : 1) : 0;
  // La promesse scellée : le prix, à la part de ce qui manque que ce voyage apporte. Fin août, un voyage qui rentre à temps vaut donc
  // mieux qu'un plus long.
  if (now.game === 'promise' && now.data.sealed[c.id]) { const left = promiseNeed(now, c.id) - summerProfit(state, c); return left > 0 ? prizeWorth(state, c, 'max') * odds(state, c, 'max') * Math.min(1, Math.max(0, o.profit || 0) / left) : 0; }
  if (now.game === 'crate') { const H = crateHunt(state, c); return H && H.ports.includes(port) ? Math.max(0, H.worth - dayWorth(state, c, ship)) : 0; }
  return 0;
}
