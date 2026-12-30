// La grande course (Leo) : le même voilier prêté à chaque compagnie, pour traverser un océan et revenir, en quatre étapes. Trois
// chemins par étape : tout le monde en voit la longueur, le courant, les tempêtes et les chances de bon vent ; le plus court a les
// moins bonnes. Chaque capitaine connaît en plus le vrai vent d'un seul chemin, tiré pour lui. Le vent, bon ou mauvais, est le même
// pour tous sur un chemin ; on le découvre en partant. On choisit dans les cinq derniers jours de l'étape d'avant ; sans réponse, le
// voilier prend le chemin aux meilleures chances. Le premier rentré l'emporte, et garde son voilier (gift.js).
import { PORTS } from '../../data/ports.js';
import { TRIDENT } from '../../data/trident.js';
import { portName } from '../core.js';
import { makeRoute, pointAlong } from '../routing.js';
import { alive, dayOf, draw, live } from './kit.js';
import { currentAt } from './drift.js';

const R = TRIDENT.race, D = 24;
export const LEGS = 4; // étapes du tour du monde
const at = (port) => ({ lon: PORTS[port].lon, lat: PORTS[port].lat });
const short = (points) => points.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
// Le chemin d'un point à un autre en passant par `by`, ou null (aucun passage, ou par un canal).
function road(ctx, from, to, by = null) {
  const a = ctx.router.wayFrom(by || from, by ? from : to, ctx.router.canalIds);
  if (!a) return null;
  if (!by) return makeRoute(a.points);
  const b = ctx.router.wayFrom(by, to, ctx.router.canalIds);
  if (!b) return null;
  const first = [...a.points].reverse(), shift = 360 * Math.round((first.at(-1)[0] - b.points[0][0]) / 360);
  return makeRoute([...first, ...b.points.slice(1).map(([x, y]) => [x + shift, y])]);
}
// Le courant tout du long, en nœuds : pour (plus de zéro) ou contre.
function along(route) {
  let sum = 0, n = 0;
  for (let nm = 25; nm < route.nm; nm += 50, n++) {
    const p = pointAlong(route, nm), c = currentAt(p.lon, p.lat);
    if (c) sum += c.kn * (c.ux * Math.sin(p.heading) + c.uy * Math.cos(p.heading));
  }
  return n ? sum / n : 0;
}
// Un détour d'à peu près `more` (0,1 : un dixième de plus), d'un côté (1 : à gauche) ou, à défaut, de l'autre.
function detour(ctx, direct, from, to, more, side) {
  const m = pointAlong(direct, direct.nm / 2), c = Math.max(0.3, Math.cos((m.lat * Math.PI) / 180));
  let best = null;
  for (const s of [side, -side]) for (const k of [1, 0.85, 1.15, 0.7, 1.3]) { // le premier assez proche suffit : chaque essai demande un tracé
    if (best?.miss < 0.035) break;
    const off = (Math.sqrt((1 + more) ** 2 - 1) / 2) * direct.nm * k * s, by = { lon: ((m.lon - (off * Math.cos(m.heading)) / (60 * c) + 540) % 360 + 360) % 360 - 180, lat: m.lat + (off * Math.sin(m.heading)) / 60 };
    if (Math.abs(by.lat) > 62 || ctx.router.land[ctx.router.cellOf(by.lon, by.lat)]) continue;
    const r = road(ctx, from, to, by), miss = r && Math.abs(r.nm / direct.nm - 1 - more) + (s === side ? 0 : 0.02);
    if (r && miss < 0.06 && (!best || miss < best.miss)) best = { r, miss };
  }
  return best?.r || null;
}
const within = ([a, b], r) => a + (b - a) * r;
// Les trois chemins d'une étape. Le vrai vent et la tempête sont déjà tirés, et ne se disent pas (roadTruth).
function roadsOf(ctx, state, year, leg, from, to) {
  const direct = road(ctx, from, to);
  if (!direct) return null;
  const side = draw(state, year, 'cote', leg) < 0.5 ? 1 : -1, out = [direct];
  for (const [i, more] of R.longer.entries()) { const r = detour(ctx, direct, from, to, more, i ? -side : side); if (!r) return null; out.push(r); }
  return out.map((r, i) => {
    const odds = Math.round(within(R.odds[i], draw(state, year, 'chances', leg, i)) * 20) / 20, storm = Math.round(within(R.storm, draw(state, year, 'orage', leg, i)) * 20) / 20;
    return { points: short(r.points), nm: Math.round(r.nm), cur: Math.round(along(r) * 10) / 10, odds, storm, good: draw(state, year, 'vent', leg, i) < odds, hit: draw(state, year, 'tempete', leg, i) < storm };
  });
}
function course(ctx, state, year, [a, b]) {
  const whole = road(ctx, at(a), at(b));
  if (!whole) return null;
  const m = pointAlong(whole, whole.nm / 2), mid = { lon: ((m.lon + 540) % 360 + 360) % 360 - 180, lat: m.lat }, marks = [at(a), mid, at(b), mid, at(a)];
  const legs = Array.from({ length: LEGS }, (_, i) => roadsOf(ctx, state, year, i, marks[i], marks[i + 1]));
  return legs.every(Boolean) ? { from: a, to: b, mid, legs } : null;
}
// Les heures d'un chemin, selon le vent et la tempête.
export const roadHours = (r, good, hit) => r.nm / Math.max(R.least, (good ? R.good : R.bad) + r.cur) + (hit ? R.delay * D : 0);
// Ce qu'on peut en attendre ; known : le vrai vent, si on le connaît.
export const roadHope = (r, known = null) => { const p = known == null ? r.odds : known ? 1 : 0; return p * roadHours(r, true, false) + (1 - p) * roadHours(r, false, false) + r.storm * R.delay * D; };
export const bestOdds = (roads) => roads.reduce((b, r, i) => (r.odds > roads[b].odds ? i : b), 0);

export const RACE = {
  id: 'race',
  // legs : les étapes, trois chemins chacune ; boats : { cid: { leg (−1 : au port), road, t0, eta, pick, think, took, done } } ; think :
  // les heures prises pour choisir, qui départagent ; took : ses chemins ; home : l'arrivée du premier.
  open(state, year, now, ctx) {
    const list = R.courses.map((c) => ({ c, r: draw(state, year, 'course', c[0]) })).sort((a, b) => a.r - b.r).map((x) => x.c);
    let X = null;
    for (const c of list) { X = course(ctx, state, year, c); if (X) break; }
    return { ...X, start: dayOf(year, R.start), boats: Object.fromEntries(alive(state).map((c) => [c.id, { leg: -1, road: null, t0: null, eta: dayOf(year, R.start), pick: null, think: 0, took: [], done: null }])), home: null };
  },
  daily(state, now) {
    const X = now.data, out = [];
    for (const c of alive(state)) {
      const b = X.boats[c.id];
      if (!b) continue;
      while (b.done == null && state.t >= b.eta) {
        if (b.leg === LEGS - 1) { b.done = b.eta; out.push({ k: 'raceHome', only: c.id, good: true, text: `Votre voilier est rentré à ${portName(X.from)}.` }); break; }
        const ev = sets(now, c.id);
        if (X.home == null) out.push(ev); // la course est gagnée : les autres rentrent sans déranger
      }
      if (X.home == null && b.done == null && b.pick == null && !b.asked && choiceOpen(state, now, c.id)) { b.asked = true; if (b.leg >= 0) out.push({ k: 'raceAsk', only: c.id, text: `La grande course : encore ${R.think} jours pour choisir le prochain chemin de votre voilier.` }); }
    }
    const first = X.home == null ? raceRows(state, now)[0] : null;
    if (first && X.boats[first.cid].done != null) { X.home = X.boats[first.cid].done; now.won = { cid: first.cid, t: X.home }; }
    return out;
  },
  rows: (state, now) => raceRows(state, now),
};
// Le voilier repart, sur le chemin choisi ou, sans réponse, sur le plus sûr ; on découvre le vent.
function sets(now, cid) {
  const X = now.data, b = X.boats[cid], leg = b.leg + 1, roads = X.legs[leg], i = b.pick ?? bestOdds(roads), r = roads[i], own = b.pick != null;
  if (!own) b.think += thinkHours(leg);
  Object.assign(b, { leg, road: i, t0: b.eta, eta: b.eta + roadHours(r, r.good, r.hit), pick: null, asked: false, took: [...b.took, i] });
  const n = leg + 1, wind = r.good ? `Étape ${n} sur ${LEGS} : bon vent sur le chemin ${i + 1}.` : `Étape ${n} sur ${LEGS} : mauvais vent sur le chemin ${i + 1}.`;
  const all = [own ? null : 'Sans réponse de votre part, le voilier prend le chemin aux meilleures chances.', wind, r.hit ? `Une tempête lui coûtera ${R.delay} jours.` : null];
  return { k: 'raceGo', only: cid, good: r.good, warn: !r.good, text: all.filter(Boolean).join(' ') };
}
export const thinkHours = (leg) => (leg === 0 ? 14 : R.think) * D; // la première étape se choisit du 1er au 15 juin
// L'étape à choisir maintenant (0 à 3), ou null : rien à choisir.
export function choiceLeg(state, now, cid) {
  const b = now?.data.boats?.[cid];
  return b && b.done == null && b.leg < LEGS - 1 && state.t < b.eta && b.eta - state.t <= thinkHours(b.leg + 1) ? b.leg + 1 : null;
}
export const choiceOpen = (state, now, cid) => choiceLeg(state, now, cid) != null;
export function chooseRoad(state, cid, i) {
  const now = live(state, 'race'), leg = choiceLeg(state, now, cid), b = now?.data.boats[cid];
  if (leg == null) return { ok: false, msg: 'Aucun chemin à choisir pour le moment.' };
  if (!now.data.legs[leg][i]) return { ok: false, msg: 'Ce chemin n\'existe pas.' };
  if (b.pick == null) b.think += Math.max(0, thinkHours(leg) - (b.eta - state.t)); // changer d'avis ne rend pas le temps pris
  b.pick = i;
  return { ok: true };
}
// Ce que ce capitaine sait de plus : { i, good }, le vrai vent d'un des trois chemins de l'étape.
export const secretOf = (state, now, cid, leg) => { const i = Math.min(2, Math.floor(draw(state, now.year, 'secret', leg, cid) * 3)); return { i, good: now.data.legs[leg][i].good }; };
// Où est ce voilier : { lon, lat, heading, nm (faits depuis le départ), left (jusqu'à l'arrivée, par le chemin le plus court) }.
export function boatAt(state, now, cid) {
  const X = now.data, b = X.boats[cid], sum = (list) => list.reduce((a, r) => a + r.nm, 0), all = sum(X.legs.map((l) => l[0]));
  if (b.done != null || b.leg < 0) { const p = at(X.from); return { ...p, heading: 0, sailed: b.done != null ? all : 0, left: b.done != null ? 0 : all }; }
  const r = X.legs[b.leg][b.road], k = Math.max(0, Math.min(1, (state.t - b.t0) / (b.eta - b.t0))), p = pointAlong(makeRoute(r.points), r.nm * k), left = sum(X.legs.slice(b.leg + 1).map((l) => l[0])) + X.legs[b.leg][0].nm * (1 - k);
  return { lon: p.lon, lat: p.lat, heading: p.heading, sailed: all - left, left };
}
function raceRows(state, now) {
  const X = now.data;
  return alive(state).filter((c) => X.boats[c.id]).map((c) => { const b = X.boats[c.id]; return { cid: c.id, v: Math.round(boatAt(state, now, c.id).sailed), left: Math.round(boatAt(state, now, c.id).left), leg: b.leg, road: b.road, t: b.done, think: b.think, ok: b.leg >= 0 }; })
    .sort((a, b) => (a.t ?? Infinity) - (b.t ?? Infinity) || b.v - a.v || a.think - b.think || a.cid - b.cid);
}
