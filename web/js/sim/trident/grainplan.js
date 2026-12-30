// Ce que l'ordinateur fait du grenier vide (choix du propriétaire, 2026-12-28 : « please teach the players to fill the granary as
// well »). Le grenier se remplit ensemble : chaque compagnie y met sa part, à la mesure de ce que ses navires à grain portent, tant
// que cette part lui coûte moins que ce que l'été lui rapporte. Avant, un navire n'en chargeait que s'il se trouvait vide, par
// hasard, dans un port à grain, et chacun ne comptait que ses propres chances de gagner.
//  day  : (un jour sur trois) ce que vaudrait un chargement depuis chaque port à grain, pour chaque modèle de sa flotte.
//  lure : un fret qui finit dans un port à grain vaut un peu plus : il repartira avec du grain. Du grain pour l'un des trois ports, en
//         fret ou en négoce, vaut ce qu'il apporte au grenier (il compte comme celui de Grace, payé au prix fort).
//  move : charger ici, ou aller chercher du grain à vide quand le port est tout près.
import { SHIP_TYPES } from '../../data/ships.js';
import { TRIDENT } from '../../data/trident.js';
import * as eco from '../economy.js';
import * as act from '../actions.js';
import { netWorth, portName, shipLog } from '../core.js';
import { HOURS_PER_DAY } from '../util.js';
import { shipDwt } from '../tech.js';
import { alive } from './kit.js';
import { xpCap } from '../crew.js';
import { virtueAim } from './aims.js';
import { GRAIN_PORTS, grainAboard, grainOffers } from './granary.js';
import { daysTo, usable } from './plankit.js';
import { takeGrain } from './acts.js';

const D = HOURS_PER_DAY, G = TRIDENT.granary, GRAIN = 'cereales';
// care : ce qu'elle accepte de perdre pour que le grenier ne reste pas vide (un an de pirates autour de trois ports, et pas de
// trident), en part de ce qu'elle vaut. over : sa part, un peu plus large que la juste part : un joueur n'en fera peut-être pas
// autant. trip : jours d'un aller et retour, pour deviner si le grenier peut encore se remplir. work : part de ce qu'un jour rapporte
// d'habitude perdue en portant du grain. empty : un jour à vide coûte tant de jours d'habitude (le carburant). far : jours à vide au
// plus pour aller en chercher. lure : part de ce que vaut le grain qu'on ira charger après un fret. crew : ce
// qu'un équipage formé rapporte de plus (cales, vitesse, usure), en part d'un jour : G.xp jours d'avance valent autant de jours de ce plus.
const PLAN = { care: 0.01, over: 1.2, trip: 30, work: 0.6, empty: 1.5, far: 12, lure: 0.5, crew: 0.12 };
const grainShip = (s) => !!eco.holdFor(s.type, GRAIN);
const hold = (list) => list.reduce((a, s) => a + shipDwt(s), 0);

// Où en est le grenier pour cette compagnie : left (ce qui manque, son grain en route déduit), fair (sa part du grenier entier), mine
// (ce qu'elle devrait encore y mettre de ce qui manque : si une autre n'apporte rien, chacune en remet), hope (la chance qu'il se
// remplisse encore, selon ce que tous les navires à grain peuvent porter d'ici fin août), bring (ses tonnes en route), helped (elle a
// déjà aidé, ou un navire y va).
function stand(state, now, c) {
  const X = now.data, world = alive(state).flatMap((o) => usable(state, o).filter(grainShip)), own = world.filter((s) => s.owner === c.id);
  const going = own.reduce((a, s) => a + (grainAboard(state, now, s)?.qty || 0), 0), coming = own.filter((s) => s.status === 'sea' && !s.cargo && GRAIN_PORTS.includes(s.voyage.to));
  const left = Math.max(0, X.goal - X.got - going), share = hold(own) / Math.max(1, hold(world));
  const can = hold(world) * Math.max(0, ((now.end - state.t) / D) / PLAN.trip - 0.3);
  return {
    left, fair: Math.max(1, Math.min(left, X.goal * Math.min(1, share * PLAN.over))), mine: Math.max(0, left * Math.min(1, share * PLAN.over) - hold(coming)),
    hope: X.full != null || !left ? 1 : Math.min(1, can / left), bring: going + hold(coming), helped: !!X.by[c.id] || going > 0 || coming.length > 0,
  };
}
// Ce que vaut un chargement de qty tonnes : la part du grenier qu'il remplit, ou ce qu'il ajoute au classement (qui
// a apporté le plus), le plus grand des deux ; la vertu de l'aide, une seule fois ; et l'expérience de l'équipage. fetch : aller le chercher exprès se fait pour
// remplir le grenier, jamais pour le seul classement (sinon l'été entier n'est plus qu'une course de grain).
function loadWorth(state, now, c, ship, qty, S, W, fetch) {
  const all = W.prizeWorth(state, c, now.host) * W.odds(state, c, now.host) + PLAN.care * Math.max(0, netWorth(state, c.id));
  const part = S.mine > 0 ? all * Math.min(1, qty / S.fair) : 0;
  const step = fetch ? 0 : W.stepWorth(state, now, c, S.bring / qty, qty);
  const virtue = S.helped ? 0 : G.virtue * (c.ai?.leaning === 'vertueux' ? 400000 : 150000) + virtueAim(state, c, G.virtue);
  const crew = G.xp * PLAN.crew * W.dayWorth(state, c, ship) * Math.max(0, 1 - (ship.xp || 0) / xpCap(ship));
  return S.hope * ((fetch && !S.left ? 0 : virtue + crew) + Math.max(part, step));
}
// Le meilleur chargement depuis ce port : { o, v }, v ce qu'il laisse une fois payé (le coût que l'aide ne couvre pas, les jours).
function bestLoad(state, ctx, now, c, ship, from, S, W, after = 0) {
  const day = W.dayWorth(state, c, ship);
  return grainOffers(state, ctx, ship, from).filter((o) => o.eta + after * D < now.end - D)
    .map((o) => ({ o, v: loadWorth(state, now, c, ship, o.qty, S, W, from !== ship.port) - (o.pay / G.pay - o.pay) - ((o.eta - state.t) / D) * day * PLAN.work })).sort((a, b) => b.v - a.v)[0] || null;
}

// Ce que vaut d'arriver dans chaque port à grain, par modèle : relu tous les trois jours (un fret comparé le lit, sans carte à la main).
const memos = new WeakMap(), key = (cid, type) => `${cid}:${type}`;
export const granary = {
  day(state, ctx, now, c, W) {
    if ((Math.floor(state.t / D) + c.id) % 3) return;
    let M = memos.get(state);
    if (M?.year !== now.year) memos.set(state, M = { year: now.year, at: {} });
    const S = stand(state, now, c), one = new Map(usable(state, c).filter(grainShip).map((s) => [s.type, s]));
    for (const [type, s] of one) M.at[key(c.id, type)] = Object.fromEntries(GRAIN_PORTS.map((p) => [p, bestLoad(state, ctx, now, c, s, p, S, W, 15)?.v || 0]));
  },
  lure(state, now, c, ship, o, W) {
    const next = PLAN.lure * Math.max(0, memos.get(state)?.at[key(c.id, ship.type)]?.[o.to] || 0), qty = o.c?.qty ?? o.qty;
    if ((o.c?.good ?? o.good) !== GRAIN || !(qty > 0) || !now.data.ports.includes(o.to)) return next;
    return next + loadWorth(state, now, c, ship, qty, stand(state, now, c), W, false);
  },
  move(state, ctx, now, c, ship, W) {
    if (!grainShip(ship) || ship.lent) return false;
    const S = stand(state, now, c), here = bestLoad(state, ctx, now, c, ship, ship.port, S, W);
    if (here?.v > 0) return !!takeGrain(state, ctx, ship.id, here.o.to).ok;
    // Aller en chercher à vide : le port qui laisse le plus, les jours du trajet payés.
    const day = W.dayWorth(state, c, ship);
    const best = GRAIN_PORTS.filter((p) => p !== ship.port && eco.fitsPort(p, ship)).map((p) => ({ p, days: daysTo(ctx, state, ship, p) })).filter((x) => x.days <= PLAN.far)
      .map((x) => ({ ...x, v: (bestLoad(state, ctx, now, c, ship, x.p, S, W, x.days + 1)?.v || 0) - (x.days + 1) * day * PLAN.empty })).sort((a, b) => b.v - a.v)[0];
    if (!best || best.v <= 0 || !act.depart(state, ctx, ship.id, best.p, SHIP_TYPES[ship.type].speed, true).ok) return false;
    shipLog(state, ship, `En route vers ${portName(best.p)} pour charger du grain`);
    return true;
  },
};
