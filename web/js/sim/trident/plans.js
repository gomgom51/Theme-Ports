// La suite de minds.js : ce que l'ordinateur fait des jeux de la deuxième vague (le sans-faute, la vieille dame, les deux villes,
// le grand ouvrage, la cargaison de Max, les associés, la bouteille d'Augustin ; ceux qui se jouent en mer : seaplans.js). Mêmes règles que les autres : ce qu'un joueur voit, et
// chaque geste se paie. Un plan par jeu : { day (une fois par jour), lure (ce qu'un chargement vaut de plus), move (un navire libre
// et vide à quai) }. W : les calculs partagés de minds.js (dayWorth, stepWorth, prizeWorth, odds, passed).
import { SHIP_TYPES } from '../../data/ships.js';
import { TRIDENT } from '../../data/trident.js';
import * as eco from '../economy.js';
import * as act from '../actions.js';
import { shipLog, shipsOf, portName } from '../core.js';
import { HOURS_PER_DAY } from '../util.js';
import { shipDwt } from '../tech.js';
import { allWorth, dayOf, draw, matesOf, summerProfit } from './kit.js';
import { waiting } from './wait.js';
import { isEntered } from './enter.js';
import { daysTo, enterBest, loadOf, roamer, stopOver, usable } from './plankit.js';
import { leadingCity, votesLeft, voteWhy } from './cities.js';
import { pieceOf, pieceWhy } from './light.js';
import { loadOdd, oddLoad, oddPrice } from './cargo.js';
import { loadPiece, passContract, passWhy, sellOddHere, setErrand } from './acts.js';
import { SEA_PLANS } from './seaplans.js';
import { granary } from './grainplan.js';

const D = HOURS_PER_DAY;
// Partir à vide vers ce port pour le défi, sa course cochée.
function goFor(state, ctx, ship, port, why) {
  if (!act.depart(state, ctx, ship.id, port, SHIP_TYPES[ship.type].speed, true).ok) return false;
  setErrand(state, ship.id, port);
  shipLog(state, ship, `En route vers ${portName(port)} ${why}`);
  return true;
}

const LEG = 2500; // milles : un voyage ordinaire du sans-faute
const streak = {
  day: (state, ctx, now, c) => enterBest(state, now, c),
  lure: (state, now, c, ship, o, W) => (isEntered(now, ship) && loadOf(ship, o) >= TRIDENT.streak.load ? W.stepWorth(state, now, c, 0, LEG) * Math.min(2, (o.days * 24 * SHIP_TYPES[ship.type].speed) / LEG) : 0),
};
const dance = {
  day: (state, ctx, now, c) => enterBest(state, now, c, (s) => roamer(s) * eco.ageYears(state, s)),
  lure: (state, now, c, ship, o, W) => (o.c && isEntered(now, ship) && loadOf(ship, o) >= TRIDENT.load ? W.stepWorth(state, now, c, 0, eco.ageYears(state, ship)) : 0),
};
// La bouteille : tout ce que gagne le vieux caboteur rapproche du prix ; un voyage qui rentrerait trop tard ne compte pas.
const SUMMER = 1.5e6; // $ : un bel été pour lui
const bottle = { lure: (state, now, c, ship, o, W) => (ship.lent ? W.prizeWorth(state, c, now.host) * W.odds(state, c, now.host) * Math.min(1, Math.max(0, o.profit || 0) / SUMMER) : 0) };
const VOTES = 4; // voix d'un bel été : ces petites villes commandent peu
// Les deux villes : elle vote pour celle qu'elle a déjà choisie, sinon pour celle qui mène.
const votesHere = (now, c, port) => { const mine = now.data.ports.filter((p) => now.data.votes[p][c.id]); return !mine.length || mine.includes(port); };
const cities = {
  day(state, ctx, now, c) {
    for (const s of shipsOf(state, c.id)) if (s.status === 'sea' && !s.errand && s.cargo && now.data.ports.includes(s.voyage.to) && !voteWhy(state, c.id, s.voyage.to) && votesHere(now, c, s.voyage.to)) setErrand(state, s.id, s.voyage.to);
  },
  lure: (state, now, c, ship, o, W) => (now.data.ports.includes(o.to) && loadOf(ship, o) >= TRIDENT.load && votesLeft(now, c.id) > 0 && votesHere(now, c, o.to) ? W.stepWorth(state, now, c, 0, 1, VOTES) * (leadingCity(now) === o.to ? 1.2 : 1) : 0),
};
// Le grand ouvrage : prendre une pièce là où un navire passe, si la ramener vaut le temps perdu ; ce qu'il porte l'attire au chantier.
const PIECES = 3; // pièces de deux points d'un bel été
const pieceWorth = (state, now, c, p, W) => W.stepWorth(state, now, c, 0, 2, PIECES) * (p.pts / 2);
function takes(state, now, c, ship, port, W) {
  const p = now.data.pieces.find((x) => x.port === port), days = p.nm / (24 * SHIP_TYPES[ship.type].speed);
  return !pieceWhy(state, c.id, port, ship) && eco.fitsPort(now.data.port, ship) && state.t + (days * 1.4 + 4) * D < now.end && pieceWorth(state, now, c, p, W) > W.dayWorth(state, c, ship) * (0.5 + days * 0.35);
}
const light = {
  day(state, ctx, now, c, W) {
    for (const s of shipsOf(state, c.id)) if (s.status === 'sea' && !s.errand && now.data.pieces.some((p) => p.port === s.voyage.to) && takes(state, now, c, s, s.voyage.to, W)) setErrand(state, s.id, s.voyage.to);
    // En chemin : une pièce près de la route d'un navire, ou le chantier pour celui qui en porte une.
    stopOver(state, ctx, c, shipsOf(state, c.id).filter((s) => s.status === 'sea').flatMap((ship) => {
      const p = pieceOf(now, ship);
      return p ? [{ ship, port: now.data.port, gain: pieceWorth(state, now, c, p, W) }] : now.data.pieces.filter((x) => takes(state, now, c, ship, x.port, W)).map((x) => ({ ship, port: x.port, gain: pieceWorth(state, now, c, x, W) * 0.4 }));
    }), W);
  },
  lure(state, now, c, ship, o, W) {
    const p = pieceOf(now, ship);
    if (p) return o.to === now.data.port ? pieceWorth(state, now, c, p, W) : 0;
    const q = now.data.pieces.find((x) => x.port === o.to);
    return q && takes(state, now, c, ship, o.to, W) ? pieceWorth(state, now, c, q, W) * 0.4 : 0;
  },
  move(state, ctx, now, c, ship, W) {
    const p = pieceOf(now, ship), day = W.dayWorth(state, c, ship);
    if (!p) return now.data.pieces.some((x) => x.port === ship.port) && takes(state, now, c, ship, ship.port, W) && !!loadPiece(state, ship.id).ok;
    // La ramener à vide : quand le trajet coûte moins que ses points, ou que l'été finit.
    const days = daysTo(ctx, state, ship, now.data.port);
    if (state.t + (days + 1) * D > now.end || pieceWorth(state, now, c, p, W) < days * day * 1.5) return false;
    return goFor(state, ctx, ship, now.data.port, 'avec sa pièce');
  },
};
// La cargaison de Max : elle attend un bon cours, de moins en moins exigeante à mesure que l'été passe.
const least = (state, now, c, W) => 1.12 + 0.12 * draw(state, now.year, 'exigence', c.id) - 0.5 * W.passed(state, now) ** 2;
const rate = (state, now, port) => oddPrice(state, now, port) / now.data.base;
const cargo = {
  day(state, ctx, now, c, W) {
    const l = oddLoad(now, c.id);
    if (now.data.sold[c.id]) return;
    if (!l) {
      if (state.t < now.t0 + Math.floor(draw(state, now.year, 'pont', c.id) * 8) * D) return;
      const best = usable(state, c).filter((s) => s.status === 'port').sort((a, b) => roamer(b) - roamer(a))[0];
      if (best && (now.data.had?.[c.id] || state.t < dayOf(now.year, TRIDENT.signBy))) loadOdd(state, c.id, best.id);
      return;
    }
    const s = usable(state, c).find((x) => x.id === l.ship);
    if (!s || l.from == null) return;
    const here = s.status === 'sea' ? s.voyage.to : s.port;
    if (now.data.k[here] == null || here === l.from || rate(state, now, here) < least(state, now, c, W)) {
      stopOver(state, ctx, c, Object.keys(now.data.k).filter((p) => p !== l.from && rate(state, now, p) >= least(state, now, c, W)).map((port) => ({ ship: s, port, gain: cargo.lure(state, now, c, s, { to: port }, W) })), W);
      return;
    }
    if (s.status === 'sea') { if (!s.errand) setErrand(state, s.id, here); } else sellOddHere(state, s.id);
  },
  lure(state, now, c, ship, o, W) {
    const l = oddLoad(now, c.id);
    if (l?.ship !== ship.id || now.data.sold[c.id] || now.data.k[o.to] == null || o.to === l.from) return 0;
    const k = rate(state, now, o.to), best = Math.max(0, ...Object.values(now.data.sold).map((s) => s.price)) / now.data.base;
    return Math.max(0, now.data.base * (k - least(state, now, c, W) + 0.15)) + (k > best ? W.prizeWorth(state, c, now.host) * W.odds(state, c, now.host) * Math.max(0, k - 0.9) : 0);
  },
  move(state, ctx, now, c, ship, W) {
    const l = oddLoad(now, c.id);
    if (l?.ship !== ship.id || l.from == null || now.data.sold[c.id] || W.passed(state, now) < 0.5) return false;
    const best = Object.keys(now.data.k).filter((p) => p !== l.from && p !== ship.port && eco.fitsPort(p, ship)).map((p) => ({ p, days: daysTo(ctx, state, ship, p) }))
      .filter((x) => state.t + (x.days + 1) * D < now.end).map((x) => ({ ...x, v: oddPrice(state, now, x.p) - x.days * W.dayWorth(state, c, ship) * 1.5 })).sort((a, b) => b.v - a.v)[0];
    return !!best && best.v > 0 && goFor(state, ctx, ship, best.p, 'pour vendre la cargaison de Max');
  },
};
// Les associés : chaque bénéfice compte, à la mesure de ce qui manque ; et un contrat que ses navires à quai ne peuvent pas prendre
// va à l'associée, si l'un des siens le peut.
const pairs = {
  day(state, ctx, now, c) {
    if (Math.floor(state.t / D) % 7 !== c.id % 7) return;
    const mates = matesOf(state, c.id), docked = usable(state, c).filter((s) => s.status === 'port'), ports = new Set(docked.map((s) => s.port));
    if (!mates.length || !docked.length) return;
    const can = (s, k) => { const hold = eco.holdFor(s.type, k.good); return !!hold && k.qty <= shipDwt(s) && k.qty >= shipDwt(s) * 0.4 && eco.portHandles(k.from, hold) && eco.portHandles(k.to, hold) && eco.fitsPort(k.from, s) && eco.fitsPort(k.to, s); };
    const best = state.contracts.filter((k) => ports.has(k.from) && !passWhy(state, c.id, k) && k.deadline - state.t > 25 * D && !docked.some((s) => s.port === k.from && !act.checkContract(state, ctx, s, k)))
      .map((k) => ({ k, to: mates.find((m) => usable(state, state.companies[m]).some((s) => can(s, k))) })).filter((x) => x.to != null).sort((a, b) => b.k.pay - a.k.pay)[0];
    if (best) passContract(state, c.id, best.k.id, best.to);
  },
  lure(state, now, c, ship, o, W) {
    const bar = now.data.bar[c.id] || 1, left = Math.max(bar * 0.25, bar * 1.4 - summerProfit(state, c));
    return W.prizeWorth(state, c, now.host) * W.odds(state, c, now.host) * Math.min(1, Math.max(0, o.profit || 0) / left) * 0.5;
  },
};
// Les trois jeux de l'hôte de passage : l'ordinateur n'en sait que ce que le joueur en sait. Le premier : un port où sa compagnie
// n'a jamais livré vaut un peu plus que d'habitude. Le deuxième : il ne devine rien. Le troisième : une compagnie sur deux ou trois
// envoie un navire vide attendre au petit port, quand il en passe un tout près, et l'y laisse le temps qu'elle s'est fixé.
const known = {
  lure: (state, now, c, ship, o, W) => (loadOf(ship, o) >= TRIDENT.guest.load && !(c.portsServed || []).includes(o.to) ? (W.prizeWorth(state, c, now.host) * W.odds(state, c, now.host)) / 8 : 0),
};
const patience = (state, now, c) => 10 + 30 * draw(state, now.year, 'attente', c.id); // en jours
const wait = {
  move(state, ctx, now, c, ship, W) {
    const X = now.data;
    if (X.light || draw(state, now.year, 'curieux', c.id) > 0.4) return false;
    if (ship.port === X.port) {
      const since = X.since[ship.id] ?? state.t, all = waiting(state, now).filter((x) => x.cid === c.id);
      return (state.t - since) / D < patience(state, now, c) && (!all.length || all[0].ship === ship.id);
    }
    if (shipsOf(state, c.id).some((s) => X.since[s.id] != null || s.voyage?.to === X.port) || !eco.fitsPort(X.port, ship)) return false;
    const days = daysTo(ctx, state, ship, X.port), pays = allWorth(state) * TRIDENT.guest.share * 0.3; // sa part de la caisse, s'ils sont trois ou quatre
    if (days > 6 || state.t < now.t0 + 20 * D || pays < (days + patience(state, now, c)) * W.dayWorth(state, c, ship)) return false;
    return goFor(state, ctx, ship, X.port, 'cales vides');
  },
};
export const PLANS = { known, wait, streak, dance, bottle, cities, light, cargo, pairs, granary, ...SEA_PLANS };
// Le navire qui porte la cargaison de Max ou une pièce : il ne se vend pas avec.
export const planShip = (now, ship) => isEntered(now, ship) || (oddLoad(now, ship.owner)?.ship === ship.id && !now.data.sold[ship.owner]) || !!pieceOf(now, ship);
