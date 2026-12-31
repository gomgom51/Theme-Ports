// La suite de plans.js : ce que l'ordinateur fait des jeux qui se jouent en mer (la grande course, l'appel, les baleines, la
// mallette, la bouteille à la mer) et du tableau. Il ne sait que ce qu'un joueur voit : les chances des chemins et son propre
// secret, les positions du lundi, les courants d'habitude et les bouteilles qui dérivent, les noms encore possibles.
import { SHIP_TYPES } from '../../data/ships.js';
import { PORT_IDS, PORTS } from '../../data/ports.js';
import { TRIDENT } from '../../data/trident.js';
import * as act from '../actions.js';
import { fitsPort } from '../economy.js';
import { portName, shipById, shipLog, shipsOf } from '../core.js';
import { HOURS_PER_DAY } from '../util.js';
import { haversineNm } from '../routing.js';
import { draw, oneOf } from './kit.js';
import { enteredShips, isEntered } from './enter.js';
import { daysTo, enterBest, stopOver } from './plankit.js';
import { chooseRoad, choiceLeg, roadHope, secretOf, thinkHours } from './race.js';
import { openCalls, rescueChoice } from './call.js';
import { podGuess, spotted } from './whales.js';
import { briefEta, waitingAt } from './brief.js';
import { guessesLeft, guessWhy, nextClue, paintEntry, sealGuess } from './paint.js';
import { bottlesLeft, throwWhy } from './ducks.js';
import { currentAt, drift } from './drift.js';
import { callSpot, detourQuote, nextSpot, seaAt, sendBy, throwBottle, whaleSpot } from './detour.js';

const D = HOURS_PER_DAY;
// Un détour vaut-il le coup ? gain : ce qu'il rapporte au défi. Jamais au prix d'un contrat en retard.
function worthIt(state, ctx, c, ship, spot, gain, W) {
  const q = detourQuote(state, ctx, ship, spot);
  return !q.error && !q.late && gain > q.days * W.dayWorth(state, c, ship) + q.cost ? q : null;
}

// Son chemin : le plus court en espérance, son secret compris, et une humeur par capitaine ; décidé plus ou moins vite.
const race = {
  day(state, ctx, now, c) {
    const leg = choiceLeg(state, now, c.id), b = now.data.boats[c.id];
    if (leg == null || b.pick != null || state.t < b.eta - thinkHours(leg) * (1 - 0.7 * draw(state, now.year, 'allure', leg, c.id))) return;
    const S = secretOf(state, now, c.id, leg);
    const best = now.data.legs[leg].map((r, i) => ({ i, h: roadHope(r, S.i === i ? S.good : null) * (0.92 + 0.16 * draw(state, now.year, 'humeur', leg, i, c.id)) })).sort((x, y) => x.h - y.h)[0];
    chooseRoad(state, c.id, best.i);
  },
};

// L'appel : le navire de secours se détourne si personne n'y sera avant, et si les personnes valent le détour.
const CREW = 24; // personnes d'un appel ordinaire
// Ses chances de l'emporter avec tant de personnes sauvées : face à celles des autres, et à ce que les appels à venir peuvent encore donner.
function wins(state, now, c, n) {
  const rest = CREW * 0.25 * (TRIDENT.call.calls - now.data.calls.length), others = Object.entries(now.data.saved).reduce((a, [cid, S]) => a + (+cid === c.id ? 0 : S.n * S.n), 0);
  return n ? (n * n) / (n * n + others + rest * rest) : 0;
}
const crewWorth = (state, now, c, call, W) => { const n = now.data.saved[c.id]?.n || 0; return W.prizeWorth(state, c, now.host) * (wins(state, now, c, n + call.people) - wins(state, now, c, n)); };
const callWorth = (state, now, c, call, W) => Math.max(call.cash, crewWorth(state, now, c, call, W));
// Un autre y va-t-il déjà, pour y être plus tôt ? (le classement de la fenêtre le montre à tout le monde)
const beaten = (state, now, c, call, reach) => state.companies.some((o) => o.id !== c.id && enteredShips(state, now, o.id).some((s) => { const at = s.voyage?.spots?.find((x) => x.id === call.id); return at && state.t + (at.nm - s.voyage.progress) / s.voyage.speed < reach; }));
const call = {
  day(state, ctx, now, c, W) {
    enterBest(state, now, c, (s) => SHIP_TYPES[s.type].speed);
    for (const x of now.data.calls) if (x.wait && x.cid === c.id) rescueChoice(state, c.id, x.id, x.cash > crewWorth(state, now, c, x, W) ? 'cargo' : 'crew');
    const s = enteredShips(state, now, c.id)[0];
    if (!s || s.status !== 'sea' || nextSpot(s)) return;
    const here = seaAt(ctx, s), kn = s.voyage.speed;
    const list = openCalls(now).filter((x) => state.t + (haversineNm(here.lon, here.lat, x.lon, x.lat) / kn) < x.until).sort((a, b) => haversineNm(here.lon, here.lat, a.lon, a.lat) - haversineNm(here.lon, here.lat, b.lon, b.lat));
    for (const x of list.slice(0, 2)) {
      const q = worthIt(state, ctx, c, s, callSpot(x), callWorth(state, now, c, x, W), W);
      if (q && q.reach < x.until && !beaten(state, now, c, x, q.reach) && sendBy(state, ctx, s.id, callSpot(x)).ok) return;
    }
  },
  // Vide à quai : partir pour l'appel, vers le port le plus proche de lui.
  move(state, ctx, now, c, ship, W) {
    if (!isEntered(now, ship)) return false;
    const kn = SHIP_TYPES[ship.type].speed, day = W.dayWorth(state, c, ship);
    for (const x of openCalls(now)) {
      const port = PORT_IDS.filter((p) => p !== ship.port && fitsPort(p, ship)).map((p) => ({ p, nm: haversineNm(PORTS[p].lon, PORTS[p].lat, x.lon, x.lat) })).sort((a, b) => a.nm - b.nm)[0];
      const to = port && haversineNm(PORTS[ship.port].lon, PORTS[ship.port].lat, x.lon, x.lat) < 4500 ? port.p : null;
      if (!to || callWorth(state, now, c, x, W) < daysTo(ctx, state, ship, to) * day * 1.5) continue;
      const q = detourQuote(state, ctx, ship, callSpot(x), to, kn);
      if (q.error || q.reach > x.until || beaten(state, now, c, x, q.reach) || callWorth(state, now, c, x, W) < ((q.eta - state.t) / D) * day * 1.5) continue;
      if (!sendBy(state, ctx, ship.id, callSpot(x), to).ok) continue;
      if (act.depart(state, ctx, ship.id, to, kn, true).ok) { shipLog(state, ship, 'En route vers un appel au secours'); return true; }
      ship.via = null;
    }
    return false;
  },
};

// Les baleines : passer là où un groupe devrait être quand le navire y arrivera. Plus le lundi est loin, moins c'est sûr.
const SIGHTS = 10, FAR = 600; // observations d'un bel été ; milles de détour au-delà desquels il n'essaie pas
const whales = {
  day(state, ctx, now, c, W) {
    enterBest(state, now, c);
    if (Math.floor(state.t / D) % 2 !== c.id % 2) return;
    for (const s of enteredShips(state, now, c.id)) {
      if (s.status !== 'sea' || nextSpot(s)) continue;
      const here = seaAt(ctx, s), to = PORTS[s.voyage.to], kn = s.voyage.speed;
      if (!here) continue;
      const direct = haversineNm(here.lon, here.lat, to.lon, to.lat);
      const best = now.data.pods.filter((p) => !spotted(state, now, s, p.id)).map((p) => {
        const days = haversineNm(here.lon, here.lat, p.seen.lon, p.seen.lat) / (24 * kn), g = podGuess(state, p, days), a = haversineNm(here.lon, here.lat, g.lon, g.lat);
        const blur = 30 + 12 * ((state.t - p.seen.t) / D + days); // milles : ce que l'allure tirée chaque lundi peut changer
        return { g, more: a + haversineNm(g.lon, g.lat, to.lon, to.lat) - direct, p: Math.min(0.9, TRIDENT.whales.near / blur) };
      }).filter((x) => x.more < FAR && x.p > 0.2).sort((a, b) => b.p / (200 + b.more) - a.p / (200 + a.more))[0];
      if (best && worthIt(state, ctx, c, s, whaleSpot(best.g), W.stepWorth(state, now, c, 0, 1, SIGHTS) * best.p, W)) sendBy(state, ctx, s.id, whaleSpot(best.g));
    }
  },
};

// La mallette : aller la prendre, l'attendre là où elle arrive, puis l'emmener loin des navires inscrits des autres.
const STRETCH = 6; // jours : un pas du classement
const carries = (now, ship) => now.data.holder === ship.id;
const rivalAt = (state, now, c, port) => waitingAt(state, now, port).some((s) => s.owner !== c.id);
const brief = {
  day(state, ctx, now, c, W) {
    enterBest(state, now, c);
    if (now.data.port) stopOver(state, ctx, c, enteredShips(state, now, c.id).map((ship) => ({ ship, port: now.data.port, gain: W.stepWorth(state, now, c, 0, STRETCH) * 1.5 })), W); // elle attend près de sa route
  },
  lure(state, now, c, ship, o, W) {
    if (!isEntered(now, ship)) return 0;
    const X = now.data, step = W.stepWorth(state, now, c, 0, STRETCH), stay = X.cid === c.id;
    if (carries(now, ship)) return o.days > TRIDENT.brief.days - 2 ? 0 : step * (o.days / STRETCH) * (rivalAt(state, now, c, o.to) ? 0.4 : 1);
    if (stay) return 0;
    if (X.port === o.to) return step * 1.5;
    const eta = briefEta(state, now), H = shipById(state, X.holder);
    return eta != null && H.voyage.to === o.to && o.days < eta - 0.5 ? step * 1.5 : 0;
  },
  move(state, ctx, now, c, ship, W) {
    const X = now.data;
    if (!isEntered(now, ship) || carries(now, ship) || X.cid === c.id) return false;
    const gain = W.stepWorth(state, now, c, 0, STRETCH) * 1.5, day = W.dayWorth(state, c, ship), eta = briefEta(state, now), H = X.holder != null ? shipById(state, X.holder) : null;
    if (H && eta != null && H.voyage.to === ship.port) return gain > eta * day; // elle vient ici : l'attendre
    const to = X.port || H?.voyage?.to;
    if (!to || to === ship.port || !fitsPort(to, ship)) return false;
    const days = daysTo(ctx, state, ship, to);
    if (gain < days * day * 1.5 || (eta != null && days > eta - 0.5) || !act.depart(state, ctx, ship.id, to, SHIP_TYPES[ship.type].speed, true).ok) return false;
    shipLog(state, ship, `En route vers ${portName(to)} pour la mallette`);
    return true;
  },
};

// Le tableau : un nom ne coûte rien, mais il n'y en a que trois. Il en donne un quand la liste est assez courte pour lui, ou quand il
// ne reste pas plus d'indices que de noms.
const paint = {
  day(state, ctx, now, c) {
    if (guessWhy(state, c.id)) return;
    const X = now.data, n = X.clues.length, start = X.clues.at(-1)?.t ?? now.t0;
    if (state.t < start + (nextClue(now) - start) * 0.6 * draw(state, now.year, 'hesite', n, c.id)) return;
    const rivals = X.left.filter((id) => (shipById(state, id)?.owner ?? paintEntry(now, id).cid) !== c.id), list = rivals.length ? rivals : X.left;
    if (guessesLeft(now, c.id) <= TRIDENT.paint.clues.length - n && 1 / X.left.length < 0.12 + 0.2 * draw(state, now.year, 'audace', c.id)) return;
    sealGuess(state, c.id, oneOf(list, draw(state, now.year, 'nom', n, c.id)));
  },
};

// La bouteille : jetée là où elle devrait aller loin d'ici le 31 août, aux forces d'habitude, corrigées par ce que montrent les
// bouteilles déjà à la mer. Il devient moins exigeant à mesure que l'été passe.
const GOOD = 1500; // milles : une bonne bouteille, jetée le 1er juin
function flows(now) {
  const k = {};
  for (const b of now.data.bottles) { const c = b.run && !b.land && currentAt(b.lon, b.lat); if (c) k[c.id] = Math.max(TRIDENT.ducks.weak, Math.min(TRIDENT.ducks.strong, b.run / (c.kn * 24))); }
  return k;
}
const ducks = {
  day(state, ctx, now, c, W) {
    if (bottlesLeft(now, c.id) <= 0) return;
    const left = now.end - state.t, need = GOOD * (left / (now.end - now.t0)) * (1.25 - 0.75 * W.passed(state, now)) * (0.8 + 0.4 * draw(state, now.year, 'exigence', c.id)), k = flows(now);
    let best = null;
    for (const s of shipsOf(state, c.id)) {
      const at = s.status === 'sea' ? seaAt(ctx, s) : null;
      if (!at || !currentAt(at.lon, at.lat) || throwWhy(state, c.id, at)) continue;
      const f = drift(ctx.router, { lon: at.lon, lat: at.lat, ux: 0, uy: 0 }, left, k), nm = haversineNm(at.lon, at.lat, f.lon, f.lat);
      if (nm > need && (!best || nm > best.nm)) best = { s, nm };
    }
    if (best) throwBottle(state, ctx, best.s.id);
  },
};
export const SEA_PLANS = { race, call, whales, brief, paint, ducks };
