// Les exploits de « Compagnie légendaire » (sim/stunts.js), côté ordinateur : les dirigeants (brains/base.js, brains/planner.js), les compagnies
// sans dirigeant (sim/ai.js) et les joueurs experts des outils s'en servent tous. Ils s'y mettent dès que le compte à rebours court, avec
// les navires qu'ils ont déjà : aucun achat, aucune somme fixe.
//  photo, soleil : un rendez-vous (c.stunts.plan { k, at: { navire: port }, meet, until }), le plus proche dans le temps ; chaque navire
//    appelé prend d'ici là ce qui le ramène à temps, sinon il y va, puis il attend les autres.
//  tour : un navire (c.stunts.world { ship, since }) dont chaque voyage avance dans le même sens, sans canal, une cargaison à chaque escale.
//  quai : rien à décider. Les équipages se croisent assez souvent dans les ports (une rivale à quai avec eux : 97 % sur six mois).
import { PORT_IDS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { HOURS_PER_DAY } from '../util.js';
import { ownShips, assetWorth, shipById } from '../core.js';
import * as eco from '../economy.js';
import { strictRisk } from '../incidents.js';
import { isSeasonal } from '../ice.js';
import { grudgeAt, vendettaOf } from '../dark.js';
import { SIX_SEAS, seaOf } from '../regions.js';
import { legendCount } from '../honours.js';
import { VICTORY, victoryOn } from '../victory.js';
import { STUNTS, stuntOpen, stuntState, stuntStays, turned } from '../stunts.js';

const D = HOURS_PER_DAY;
const AIM = {
  week: 7,      // jours entre deux recherches d'un rendez-vous ou d'un navire pour le tour
  far: 80,      // un rendez-vous dans plus de jours que cela : on cherchera mieux la semaine d'après
  late: 20,     // jours attendus après la date du rendez-vous avant d'en chercher un autre
  slack: 12,    // jours d'avance au moins pour prendre encore un voyage avant le rendez-vous
  spare: 1,     // navires appelés en plus des STUNTS.photo, quand la flotte le permet
  step: 15,     // degrés de longitude gagnés au moins par une étape du tour
  worth: 0.05,  // ce que vaut un tour entier dans le choix d'une étape, en part des actifs
  tired: 25,    // jours sans cargaison qui avance avant de laisser le tour à un autre navire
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
    // Le navire déjà le plus avancé, sinon le plus rapide des plus petites cales (elles se remplissent partout) ; pas celui qui vient d'échouer.
    const lead = stuntState(st, c, 'tour').ship, free = fleet.filter((x) => x.s.id !== S.tired && !x.F.still);
    const pick = free.find((x) => x.s === lead) || free.sort((a, b) => SHIP_TYPES[a.s.type].dwt / SHIP_TYPES[a.s.type].speed - SHIP_TYPES[b.s.type].dwt / SHIP_TYPES[b.s.type].speed)[0];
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

// L'étape suivante du tour : la cargaison qui avance le plus dans le même sens, sans canal, au meilleur prix par jour ; de retour vers une
// escale déjà faite une fois le globe derrière lui, celle-là d'abord.
function worldJob(st, ctx, c, ship, jobs) {
  const T = ship.tour?.cid === c.id ? ship.tour.stops : [], e = T.at(-1), on = e && e.p === ship.port && (e.ok || T.length === 1);
  const stops = on ? T : [{ p: ship.port, x: 0 }], x = stops.at(-1).x, x0 = stops[0].x, dir = Math.sign(x - x0), shut = ctx.closedCanals(st, ship);
  const dry = (from, to) => { const r = ctx.route(from, to, shut); return r && !r.canals.some((k) => k !== 'nsr') ? r : null; };
  const deg = (AIM.worth * assetWorth(st, c.id)) / 360;
  let best = null;
  for (const o of jobs) {
    const r = dry(ship.port, o.to);
    if (!r) continue;
    const d = turned(r), nx = x + d, home = stops.some((s) => s.p === o.to && Math.abs(nx - s.x) > STUNTS.turn);
    if (!home && ((dir || Math.sign(d)) * d < AIM.step || Math.abs(nx - x0) > 330)) continue;
    // À mi-tour, une étape d'où l'on ne peut plus rentrer sans canal ne sert à rien.
    if (!home && Math.abs(nx - x0) > 150 && !stops.some((s) => s.p !== o.to && dry(o.to, s.p))) continue;
    const v = (o.profit + Math.abs(d) * deg + (home ? 90 * deg : 0)) / Math.max(1, o.days);
    if (v > 0 && (!best || v > best.v)) best = { o, v };
  }
  return best?.o || null;
}

/** Un navire vide à quai qui a un rôle dans un exploit reçoit sa consigne. api : { jobs() (les chargements d'ici : to, days, profit),
 * take(o), sail(port), pause(heures) }. true : c'est fait. */
export function stuntMove(st, ctx, c, ship, api) {
  const S = c.stunts;
  if (!S || !stuntStays(c, ship)) return false;
  if (S.world?.ship === ship.id) {
    const o = worldJob(st, ctx, c, ship, api.jobs());
    if (o && api.take(o)) { S.world.since = st.t + o.days * D; return true; }
    api.pause(24); // d'autres contrats demain ; au bout de AIM.tired jours, un autre navire (stuntsDay)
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
