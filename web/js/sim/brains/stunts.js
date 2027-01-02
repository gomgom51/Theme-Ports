// Les exploits de « Compagnie légendaire » (sim/stunts.js), côté ordinateur : les dirigeants (brains/base.js, brains/planner.js), les compagnies
// sans dirigeant (sim/ai.js) et les joueurs experts des outils s'en servent tous. Ils s'y mettent dès que le compte à rebours court, avec
// les navires qu'ils ont déjà : aucun achat, aucune somme fixe.
//  photo, soleil : un rendez-vous (c.stunts.plan { k, at: { navire: port }, meet, until }), le plus proche dans le temps ; chaque navire
//    appelé prend d'ici là ce qui le ramène à temps, sinon il y va, puis il attend les autres.
//  tour : un navire (c.stunts.world { ship, since }) qui sait comment finir avant de partir (wayHome) : une marchandise à charger dans chaque
//    port jusqu'au retour, sans canal. Un pétrolier, un gazier ou un frigorifique n'en trouve jamais assez : le tour va à un autre navire.
//    Dans les 64 parties de v0.117, aucun tour fini dans les 17 où il fallait le faire : le navire se retrouvait dans un port qui n'avait rien pour lui.
//  quai : rien à décider. Les équipages se croisent assez souvent dans les ports (une rivale à quai avec eux : 97 % sur six mois).
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { HOURS_PER_DAY } from '../util.js';
import { ownShips, assetWorth, shipById } from '../core.js';
import { shipDwt } from '../tech.js';
import * as eco from '../economy.js';
import { strictRisk } from '../incidents.js';
import { buyableStock, buysHere } from '../trade.js';
import { isSeasonal } from '../ice.js';
import { grudgeAt, vendettaOf } from '../dark.js';
import { SIX_SEAS, seaOf } from '../regions.js';
import { legendCount } from '../honours.js';
import { VICTORY, victoryOn } from '../victory.js';
import { STUNTS, stuntOpen, stuntStays, turned } from '../stunts.js';

const D = HOURS_PER_DAY;
const AIM = {
  week: 7,      // jours entre deux recherches d'un rendez-vous ou d'un navire pour le tour
  far: 80,      // un rendez-vous dans plus de jours que cela : on cherchera mieux la semaine d'après
  late: 20,     // jours attendus après la date du rendez-vous avant d'en chercher un autre
  slack: 12,    // jours d'avance au moins pour prendre encore un voyage avant le rendez-vous
  spare: 1,     // navires appelés en plus des STUNTS.photo, quand la flotte le permet
  hurry: 0.0006, // ce que vaut un tour fini un jour plus tôt dans le choix d'une étape, en part des actifs
  worth: 0.02,  // ce qu'une étape mal payée peut coûter au plus, en part des actifs
  load: 0.4,    // un port sert au tour s'il a de quoi remplir cette part du navire (le moins que charge l'ordinateur, sim/ai.js jobOptions)
  port: 4,      // jours à quai comptés à chaque escale
  sure: 140,    // jusqu'à tant de degrés entre deux ports, la route part du plus court côté ; au-delà, on regarde la vraie route (Los Angeles → Mombasa part à l'ouest)
  near: 1.25,   // entre des navires dont le tour dure à peu près autant (à cette fois près), le plus petit y va
  tired: 25,    // jours sans cargaison avant de laisser le tour à un autre navire
};
const wants = (st, c) => !!c.stunts && !c.bankrupt && victoryOn(st, 'legend') && (!!c.legendHold || legendCount(st, c) >= VICTORY.legendRecords - 1);
const usable = (s) => !s.lent && !s.seized && !s.hijacked && !s.dark && !s.aiRetire;
const hours = (ctx, s, from, to) => { if (from === to) return 0; const nm = ctx.distanceInfo(from, to)?.nm; return nm ? (nm / SHIP_TYPES[s.type].speed) * 1.1 : Infinity; };
const enters = (st, c, s, p) => eco.fitsPort(p, s) && !strictRisk(s, p) && !eco.isEmbargoedPort(p) && !isSeasonal(p) && !grudgeAt(st, c, p) && !vendettaOf(st, c, p);
// D'où et quand un navire sera libre ; un navire désarmé pose où il est, sans bouger.
const freeAt = (st, s) => (s.status === 'laidup' ? { from: s.port, t: st.t, still: true }
  : s.status === 'port' ? { from: s.port, t: Math.max(st.t, s.busyUntil || 0) } : s.voyage?.to ? { from: s.voyage.to, t: Math.max(st.t, s.voyage.eta || st.t) + 3 * D } : null);
const reach = (st, ctx, s, F, p) => (F.from === p ? F.t : F.still ? Infinity : F.t + hours(ctx, s, F.from, p));

// La photo : le port, parmi ceux où sa flotte est ou va, où le huitième navire arrive le plus tôt.
function photoPlan(st, ctx, c, fleet) {
  let best = null;
  for (const p of new Set([c.homePort, ...fleet.map((x) => x.F.from)])) {
    const rows = fleet.map((x) => ({ id: x.s.id, t: enters(st, c, x.s, p) || x.F.from === p ? reach(st, ctx, x.s, x.F, p) : Infinity })).filter((x) => x.t < Infinity).sort((a, b) => a.t - b.t);
    const last = rows[STUNTS.photo - 1];
    if (last && (!best || last.t < best.meet)) best = { meet: last.t, at: Object.fromEntries(rows.slice(0, STUNTS.photo + AIM.spare).map((x) => [x.id, p])) };
  }
  return best;
}
// Les six mers : la plus dure à atteindre d'abord, au navire qui y arrive le plus tôt.
function sunPlan(st, ctx, c, fleet) {
  if (fleet.length < SIX_SEAS.length) return null;
  const rows = SIX_SEAS.map(({ ix }) => fleet.map((x) => {
    let b = { id: x.s.id, t: Infinity, p: null };
    for (const p of PORT_IDS) if (seaOf(p) === ix && (x.F.from === p || enters(st, c, x.s, p))) { const t = reach(st, ctx, x.s, x.F, p); if (t < b.t) b = { id: x.s.id, t, p }; }
    return b;
  }).filter((b) => b.p).sort((a, b) => a.t - b.t)).sort((a, b) => (b[0]?.t ?? Infinity) - (a[0]?.t ?? Infinity));
  const at = {};
  let meet = st.t;
  for (const R of rows) { const pick = R.find((b) => !at[b.id]); if (!pick) return null; at[pick.id] = pick.p; meet = Math.max(meet, pick.t); }
  return { meet, at };
}

/** Chaque jour, pour une compagnie qui joue seule : un rendez-vous à la fois (la photo d'abord), et un navire pour le tour. */
export function stuntsDay(st, ctx, c) {
  const S = c.stunts;
  if (!S) return;
  const on = wants(st, c), P = S.plan, W = S.world;
  if (P && (!on || !stuntOpen(c, P.k) || st.t > P.until || Object.keys(P.at).some((id) => { const s = shipById(st, +id); return !s || s.owner !== c.id || !usable(s); }))) S.plan = null;
  if (W && (!on || !stuntOpen(c, 'tour') || shipById(st, W.ship)?.owner !== c.id || st.t - W.since > AIM.tired * D)) { S.world = null; S.tired = W.ship; }
  if (!on || Math.floor(st.t / D) % AIM.week) return;
  const fleet = ownShips(st, c.id).filter(usable).map((s) => ({ s, F: freeAt(st, s) })).filter((x) => x.F);
  if (stuntOpen(c, 'tour') && !S.world) {
    const pick = tourShip(st, ctx, c, fleet.filter((x) => x.s.id !== S.tired && !x.F.still)); // pas celui qui vient d'échouer
    if (pick) S.world = { ship: pick.s.id, since: pick.F.t };
    S.tired = null;
  }
  if (S.plan) return;
  const rest = fleet.filter((x) => x.s.id !== S.world?.ship);
  for (const [k, make] of [['photo', photoPlan], ['soleil', sunPlan]]) {
    const plan = stuntOpen(c, k) ? make(st, ctx, c, rest) : null;
    if (plan && plan.meet - st.t < AIM.far * D) { S.plan = { k, ...plan, until: plan.meet + AIM.late * D }; return; }
  }
}
/** Le navire du tour vend à chaque escale, même si un autre port paierait mieux : sans livraison, le tour recommence. */
export const stuntSells = (c, ship) => c.stunts?.world?.ship === ship.id && !!ship.cargo && !ship.cargo.contractId;

// ---------- Le tour du monde, prévu jusqu'au bout ----------
const east = (a, b) => (((PORTS[b].lon - PORTS[a].lon + 540) % 360) + 360) % 360 - 180; // degrés d'un port à l'autre, par le plus court côté
// Les escales qui comptent encore si le navire repart de ce port (sim/stunts.js tourArrived) : { p, x } ; aucune, et le tour part d'ici.
function stopsFrom(c, ship, port) {
  const T = ship.tour?.cid === c.id ? ship.tour.stops : [], e = T.at(-1), v = ship.status === 'sea' ? ship.voyage : null;
  if (!e || !(e.ok || T.length === 1)) return [{ p: port, x: 0 }];
  if (e.p === port && !v) return T;
  return v && e.p === v.from && v.to === port && ship.cargo && !v.canal ? [...T, { p: port, x: e.x + east(e.p, port) }] : [{ p: port, x: 0 }];
}
// Les étapes que ce navire peut faire chargé : d'un port qui a de quoi le remplir vers un port qui l'achète, sans canal. Rangées par
// port d'arrivée : { arrivée: [{ a: départ, x: degrés, d: jours }] }. Tout vient des tables (ports, distances), aucune route n'est calculée.
function legsInto(st, ctx, c, ship) {
  const T = SHIP_TYPES[ship.type], shut = ctx.closedCanals(st, ship), ports = PORT_IDS.filter((p) => enters(st, c, ship, p)), into = {};
  for (const a of ports) {
    const goods = Object.keys(PORTS[a].exp).map((g) => [g, eco.holdFor(ship.type, g)]).filter(([g, h]) => h && eco.portHandles(a, h) && buyableStock(st, a, g, c) >= shipDwt(ship) * AIM.load);
    if (goods.length) for (const b of ports) {
      if (a === b || !goods.some(([g, h]) => buysHere(st, b, g) && eco.portHandles(b, h))) continue;
      const r = ctx.distanceInfo(a, b, shut);
      if (!r || r.canals.some((k) => k !== 'nsr')) continue;
      (into[b] ??= []).push({ a, x: east(a, b), d: r.nm / T.speed / D + AIM.port });
    }
  }
  return into;
}
// Le chemin de chaque port au bout du tour, chargé à chaque étape. Le bout : une de ses escales, un tour plus loin d'un côté ou de l'autre ;
// on remonte depuis là, le plus court d'abord. left(port, degrés parcourus) : les jours qui restent, Infinity s'il n'y a pas de chemin.
// sure(port, degrés) : pareil, les longues étapes de ce chemin-là vérifiées sur la vraie route (AIM.sure), le calcul refait s'il y en a une fausse.
function wayHome(st, ctx, c, ship, stops) {
  const into = legsInto(st, ctx, c, ship), o = stops[0], shut = ctx.closedCanals(st, ship);
  const key = (p, x) => `${p} ${Math.round((x - o.x - ((east(o.p, p) + 360) % 360)) / 360)}`;
  let way;
  const solve = () => {
    const open = new Map();
    way = new Map();
    for (const s of stops) for (const k of [360, -360]) open.set(key(s.p, s.x + k), { p: s.p, x: s.x + k, d: 0 });
    while (open.size) {
      let k = null, at = null;
      for (const [i, v] of open) if (!at || v.d < at.d) { k = i; at = v; }
      open.delete(k); way.set(k, at);
      for (const leg of into[at.p] || []) {
        const x = at.x - leg.x, i = key(leg.a, x), d = at.d + leg.d;
        if (Math.abs(x - o.x) < 720 && !way.has(i) && !(open.get(i)?.d <= d)) open.set(i, { p: leg.a, x, d, leg, next: at });
      }
    }
  };
  solve();
  const left = (p, x) => way.get(key(p, x))?.d ?? Infinity;
  const sure = (p, x) => {
    let wrong = false;
    for (let n = way.get(key(p, x)); n?.leg; n = n.next) if (Math.abs(n.leg.x) > AIM.sure && !n.leg.seen) {
      const r = ctx.route(n.p, n.next.p, shut), real = r ? turned(r) : n.leg.x;
      n.leg.seen = true;
      if (Math.abs(real - n.leg.x) > 5) { n.leg.x = real; wrong = true; }
    }
    if (!wrong) return left(p, x);
    solve();
    return sure(p, x);
  };
  return { left, sure };
}
// Le navire qui aurait fini le plus tôt, ce qu'il a déjà parcouru compris ; entre deux à peu près pareils, le plus petit. Seul le chemin de
// celui qu'on retient est vérifié (way.sure) : s'il était plus long que prévu, on regarde de nouveau.
function tourShip(st, ctx, c, fleet) {
  const rows = fleet.map(({ s, F }) => {
    const stops = stopsFrom(c, s, F.from), x = stops.at(-1).x, way = wayHome(st, ctx, c, s, stops), wait = (F.t - st.t) / D;
    return { s, F, days: wait + way.left(F.from, x), sure: () => wait + way.sure(F.from, x) };
  });
  for (;;) {
    const soon = Math.min(...rows.map((x) => x.days)) * AIM.near, pick = rows.filter((x) => x.days < Infinity && x.days <= soon).sort((a, b) => SHIP_TYPES[a.s.type].dwt - SHIP_TYPES[b.s.type].dwt)[0];
    if (!pick) return null;
    const days = pick.sure();
    if (days === pick.days) return pick;
    pick.days = days;
  }
}

// L'étape suivante du tour, parmi les chargements d'ici qui le rapprochent du bout (sinon il ferait la navette entre deux ports qui
// paient) : celle qui le laisse finir le plus tôt, à son bénéfice près, même mal payée.
// null : rien à charger aujourd'hui ; false : plus aucun chemin depuis ce port pour ce navire.
function worldJob(st, ctx, c, ship, jobs) {
  const stops = stopsFrom(c, ship, ship.port), x = stops.at(-1).x, way = wayHome(st, ctx, c, ship, stops), shut = ctx.closedCanals(st, ship), worth = assetWorth(st, c.id);
  const rows = jobs.filter((o) => o.profit > -AIM.worth * worth).map((o) => ({ o, r: ctx.route(ship.port, o.to, shut) })).filter(({ r }) => r && !r.canals.some((k) => k !== 'nsr')).map(({ o, r }) => ({ o, x: x + turned(r) }));
  for (;;) {
    const here = way.sure(ship.port, x);
    let best = null;
    for (const w of rows) {
      const left = way.left(w.o.to, w.x), v = w.o.profit - (w.o.days + left) * AIM.hurry * worth;
      if (left < here && (!best || v > best.v)) best = { ...w, left, v };
    }
    if (!best) return here < Infinity ? null : false;
    if (way.sure(best.o.to, best.x) === best.left) return best.o; // sinon une longue étape partait de l'autre côté : on recommence
  }
}

/** Un navire vide à quai qui a un rôle dans un exploit reçoit sa consigne. api : { jobs() (les chargements d'ici : to, days, profit),
 * take(o), sail(port), pause(heures) }. true : c'est fait. */
export function stuntMove(st, ctx, c, ship, api) {
  const S = c.stunts;
  if (!S || !stuntStays(c, ship)) return false;
  if (S.world?.ship === ship.id) {
    const o = worldJob(st, ctx, c, ship, api.jobs());
    if (o === false) { S.world = null; S.tired = ship.id; return false; } // il reprend son travail, un autre navire fera le tour (stuntsDay)
    if (o && api.take(o)) { S.world.since = st.t + o.days * D; return true; }
    api.pause(24); // d'autres cargaisons demain ; au bout de AIM.tired jours, un autre navire (stuntsDay)
    return true;
  }
  const P = S.plan, to = P.at[ship.id], here = ship.port === to || (P.k === 'soleil' && seaOf(ship.port) === seaOf(to)), left = (P.meet - st.t) / D;
  // De l'avance : un voyage qui paie et le ramène à temps ; sinon une cargaison pour le rendez-vous ; sinon à vide.
  const jobs = here && left < AIM.slack ? [] : api.jobs().filter((o) => o.profit > 0);
  const back = left < AIM.slack ? null : jobs.filter((o) => o.days + hours(ctx, ship, o.to, to) / D + 3 < left).sort((a, b) => b.profit / Math.max(1, b.days) - a.profit / Math.max(1, a.days))[0];
  const there = here ? null : jobs.filter((o) => (o.to === to || (P.k === 'soleil' && seaOf(o.to) === seaOf(to))) && o.days < left + AIM.late / 2).sort((a, b) => b.profit - a.profit)[0];
  for (const o of [back, there]) if (o && api.take(o)) return true;
  if (!here && api.sail(to)) return true;
  api.pause(24);
  return true;
}
