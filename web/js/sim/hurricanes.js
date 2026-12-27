// Ouragans (choix du propriétaire 2026-12-14, « les ouragans ne comptent presque pas ») : un cyclone tropical
// (ouragan, typhon, cyclone) de force 10 ou plus sur la route fait choisir le navire. Contourner : on passe au large
// par la vraie mer (ou on attend qu'il passe, si c'est plus court), sans dégâts, contre du temps et du fuel ; le retard
// compte pour les contrats. Traverser : on garde 80 % de la vitesse, contre de gros dégâts à la coque et à la
// cargaison, montrés avant (règle n° 1). Le choix peut être gardé pour un navire (fiche → Équipage : l'équipage
// décide), le capitaine à la barre choisit le moins cher, les rivales comptent ce que coûte chaque option.
// Les ports : l'œil qui passe près d'un port le ferme quelques jours (annoncé 24 h avant), puis la manutention
// s'engorge ; les délais des contrats de ce port sont repoussés d'autant (force majeure).
import { SHIP_TYPES } from '../data/ships.js';
import { PORTS, PORT_IDS } from '../data/ports.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import * as eco from './economy.js';
import { isTropical, stepStorm, stormForceAt } from './events.js';
import { pointAlong, makeRoute, haversineNm } from './routing.js';
import { companyOf, contractById, news, portName, shipLog, shipById } from './core.js';
import { stormOdds, STORM_SINK_BELOW } from './incidents.js';
import { realKnots } from './tech.js';
import { burnMod } from './equipment.js';
import { depotStormHit, depotOf } from './depot.js';
import { damage, pointCost } from './defects.js';
import { placeSpots } from './waypoints.js';

const D = HOURS_PER_DAY;

export const HURRICANE = {
  force: 10, // vent sur la route à partir duquel le navire choisit (et port fermé : force de l'ouragan)
  look: 24, // heures de route regardées devant le navire
  speed: 0.8, // vitesse gardée en traversant
  hull: [3, 5], // points de coque perdus par cran au-dessus de 8 (force 10 : 6 à 10, 11 : 9 à 15, 12 : 12 à 20)
  worn: 50, wornK: 1.5, // coque sous 50 % : dégâts × 1,5
  cargo: { boxes: [4, 8], general: [2, 4], bulk: [0, 1.25] }, // % de cargaison avariée par cran au-dessus de 8
  avoidK: 25, // prix d'une cellule au cœur de l'ouragan pour tracer le détour (1 en mer libre)
  rejoin: 120, // milles après la sortie de l'ouragan où le détour rejoint la route
  waitMax: 96, // heures d'attente au plus pour le laisser passer
  dayShare: 0.0006, // capitaine et rivales : un jour de navire perdu vaut cette part de son prix neuf
  gambler: 0.6, // le Flambeur compte les dégâts d'une traversée à 60 %
  near: 1 / 3, // port fermé : l'œil passe à moins d'un tiers du rayon
  warn: 24, // annonce, heures avant
  days: { 10: [1, 2], 11: [2, 4], 12: [4, 7] }, // jours de fermeture par force
  backlog: 1.5, // réouverture : manutention × 1,5 pendant autant de jours que la fermeture
};

// ---------- Prévisions ----------
// La route d'une tempête est connue d'avance (stepStorm n'a pas de hasard) : la prévision est exacte.
const tracks = new WeakMap();
function track(state, s, hours) {
  let k = tracks.get(s);
  if (!k || k.t !== state.t || k.pts.length <= hours) {
    const pts = [], c = { ...s };
    for (let h = 0; h <= hours; h++) { pts.push({ ...c }); stepStorm(c); }
    k = { t: state.t, pts };
    tracks.set(s, k);
  }
  return k.pts;
}
const knots = (ship) => realKnots(ship, ship.voyage.speed);
const span = (a) => HURRICANE.look + 72 + (a || 0);
const big = (s) => isTropical(s) && s.force >= HURRICANE.force;

// Passage d'une route dans un ouragan : en partant dans `delay` heures (navire immobile d'ici là), heures avant d'y
// entrer et d'en sortir, vent le plus fort. null : le navire ne rencontre pas de vent de force 10 ou plus.
function meet(state, route, from, kn, s, delay = 0, here = null) {
  const pts = track(state, s, delay + span());
  for (let h = 0; h < delay && here; h++) if (stormForceAt(pts[h], here.lon, here.lat, state.t + h) >= HURRICANE.force) return { enter: h, exit: h + 1, force: HURRICANE.force };
  let enter = null, exit = null, force = 0;
  for (let h = 0; h <= span(); h++) {
    const nm = from + h * kn;
    if (nm > route.nm) break;
    const p = pointAlong(route, nm), at = delay + h;
    const f = stormForceAt(pts[at], p.lon, p.lat, state.t + at);
    if (f >= HURRICANE.force) {
      if (enter == null) { if (h > HURRICANE.look) break; enter = at; }
      exit = at + 1; force = Math.max(force, f);
    } else if (enter != null) break;
  }
  return enter == null ? null : { enter, exit, force };
}

// Le prochain ouragan sur la route du navire (ou celui-là, `only`) : { s, enter, exit, force }, heures comptées d'ici.
export function stormAhead(state, ctx, ship, only = null) {
  const v = ship.voyage, route = v && ctx.shipRoute(ship);
  if (!route) return null;
  const kn = knots(ship), pos = pointAlong(route, v.progress);
  let best = null;
  for (const s of state.storms) {
    if (!big(s) || (only != null ? s.id !== only : v.hurr?.[s.id])) continue;
    if (haversineNm(pos.lon, pos.lat, s.lon, s.lat) > s.radius + span() * (kn + 30)) continue;
    const m = meet(state, route, v.progress, kn, s);
    if (m && (!best || m.enter < best.enter)) best = { s, ...m };
  }
  return best;
}

// ---------- Les deux options ----------
const holdClass = (hold) => (['conteneurs', 'vehicules'].includes(hold) ? 'boxes' : ['divers', 'lourd', 'frigo'].includes(hold) ? 'general' : 'bulk');
// Points de coque perdus en traversant à force f (fourchette), selon l'état de la coque.
export function crossHull(ship, f) {
  const k = (Math.max(9, f) - 8) * (ship.condition < HURRICANE.worn ? HURRICANE.wornK : 1);
  return HURRICANE.hull.map((x) => x * k);
}
// Part de la cargaison avariée en traversant à force f (fourchette, 0 à 1).
export function crossCargo(ship, f) {
  if (!ship.cargo) return null;
  return HURRICANE.cargo[holdClass(ship.cargo.hold)].map((x) => (x * (Math.max(9, f) - 8)) / 100);
}
// Ce que la cargaison perd en argent si elle est avariée de `share` de plus : la paie d'un contrat (réserves du
// réceptionnaire), ou ce que la marchandise a coûté.
function cargoLoss(state, ship, share) {
  const c = ship.cargo;
  if (!c || !share) return 0;
  const d0 = c.damage || 0, d1 = Math.min(0.9, d0 + share * (1 - d0));
  const k = contractById(state, c.contractId);
  if (k) return k.pay * (Math.min(0.85, d1 * 1.15) - Math.min(0.85, d0 * 1.15));
  return (c.cost || 0) * (d1 - d0);
}
// Réparation de `points` de coque à partir de l'état `cond` (prix d'un chantier courant).
function repairOf(state, ship, points, cond) {
  return points * pointCost(SHIP_TYPES[ship.type], 1 + (100 - cond + points / 2) / 120) * eco.repairIndex(state);
}
// Livraisons qui comptent une date : un contrat, une affaire de l'ombre (le gang n'attend pas).
function deliveries(state, ship) {
  const v = ship.voyage, out = [];
  const k = ship.cargo?.contractId != null ? contractById(state, ship.cargo.contractId) : null;
  if (k && k.to === v.to) out.push({ kind: 'contrat', deadline: k.deadline, pay: k.pay });
  if (ship.dark && ship.dark.to === v.to && ship.dark.deadline) out.push({ kind: 'ombre', deadline: ship.dark.deadline, pay: ship.dark.pay || 0 });
  return out;
}
// Retard à l'arrivée avec `extra` heures de plus : heures de retard, pénalité du contrat, affaire de l'ombre en retard.
function lateness(state, ctx, ship, extra) {
  const v = ship.voyage, route = ctx.shipRoute(ship);
  const eta = state.t + Math.max(0, route.nm - v.progress) / knots(ship) + extra;
  let hours = 0, penalty = 0, dark = false;
  for (const d of deliveries(state, ship)) {
    const late = Math.max(0, eta - d.deadline);
    if (!late) continue;
    hours = Math.max(hours, late);
    if (d.kind === 'contrat') penalty += d.pay * eco.latePenalty({ deadline: d.deadline }, eta);
    else dark = true;
  }
  return { hours, penalty, dark };
}
const burnHour = (state, ship) => {
  const T = SHIP_TYPES[ship.type];
  return (eco.burnPerDay(T, ship.voyage.speed, eco.ageYears(state, ship)) * burnMod(ship)) / D;
};

// Le détour : la route redessinée en mer de la position du navire à un point de la route après l'ouragan, autour de
// la trace prévue de l'œil (chaque cellule plus chère près de l'œil). null : pas de passage.
function detourPath(state, ctx, ship, a) {
  const v = ship.voyage, route = ctx.shipRoute(ship), kn = knots(ship);
  const pts = track(state, a.s, a.exit + 48).filter((_, h) => h % 6 === 0 && h <= a.exit + 48);
  const weight = (lon, lat) => {
    let w = 0;
    for (const p of pts) {
      const d = haversineNm(lon, lat, p.lon, p.lat);
      if (d < p.radius) w = Math.max(w, 1 - d / p.radius);
    }
    return 1 + HURRICANE.avoidK * w;
  };
  // Où rejoindre la route : passé la sortie, au premier point hors de la trace, plus une marge.
  let back = v.progress + a.exit * kn;
  while (back < route.nm) {
    const p = pointAlong(route, back);
    if (weight(p.lon, p.lat) <= 1) break;
    back += 30;
  }
  back = Math.min(route.nm, back + HURRICANE.rejoin);
  const pos = pointAlong(route, v.progress), end = pointAlong(route, back);
  const ahead = new Set(route.canals.filter((c) => (route.canalAt?.[c] ?? 0) > v.progress));
  const shut = v.closed?.includes('recifs') ? new Set([...ahead, 'recifs']) : ahead; // un navire profond ne coupe pas non plus par un récif
  const way = ctx.router.detour([pos.lon, pos.lat], [end.lon, end.lat], weight, shut);
  if (!way) return null;
  const done = route.points.filter((_, i) => route.cum[i] < v.progress);
  const rest = route.points.filter((_, i) => route.cum[i] > back);
  const points = [...done, ...way, ...rest];
  const nm = makeRoute(points).nm;
  return { points, canals: [...ahead], extra: Math.max(0, nm - route.nm) };
}
// Attendre qu'il passe : la première attente (par trois heures) après laquelle la route est libre, ou null.
function waitHours(state, ctx, ship, a) {
  const v = ship.voyage, route = ctx.shipRoute(ship), kn = knots(ship), here = pointAlong(route, v.progress);
  for (let w = 3; w <= HURRICANE.waitMax; w += 3) if (!meet(state, route, v.progress, kn, a.s, w, here)) return w;
  return null;
}

// Les deux options devant l'ouragan `a` (stormAhead), telles que la fenêtre les montre et que l'équipage les compte.
export function hurricaneOptions(state, ctx, ship, a) {
  const T = SHIP_TYPES[ship.type], age = eco.ageYears(state, ship), kn = knots(ship), fuelPrice = eco.worldFuelPrice(state);
  const hours = Math.max(1, a.exit - a.enter);
  // Traverser.
  const hull = crossHull(ship, a.force), cargo = crossCargo(ship, a.force);
  const condAfter = hull.map((x) => Math.max(0, ship.condition - x)).reverse(); // [pire, meilleur]
  const slow = hours / HURRICANE.speed - hours;
  const cross = {
    hull, condAfter, cargo, hours, extra: slow,
    repair: hull.map((x) => repairOf(state, ship, x, ship.condition)),
    loss: cargo ? cargo.map((x) => cargoLoss(state, ship, x)) : [0, 0],
    fuelT: slow * burnHour(state, ship), fuel: slow * burnHour(state, ship) * fuelPrice,
    odds: stormOdds(ship, age, a.force, hours / HURRICANE.speed, (condAfter[0] + condAfter[1]) / 2),
    sinkable: condAfter[0] < STORM_SINK_BELOW, // la coque peut passer sous 22 % : naufrage possible dans l'ouragan
    late: lateness(state, ctx, ship, slow),
  };
  // Contourner : le détour, ou l'attente si elle est plus courte.
  const path = detourPath(state, ctx, ship, a), wait = waitHours(state, ctx, ship, a);
  const detourH = path ? path.extra / kn : Infinity;
  let avoid = null;
  if (wait != null && wait <= detourH) {
    avoid = { how: 'wait', hours: wait, nm: 0, fuelT: wait * T.idleBurn / D, fuel: (wait * T.idleBurn / D) * fuelPrice };
  } else if (path) {
    avoid = { how: 'detour', hours: detourH, nm: path.extra, path: path.points, canals: path.canals, fuelT: detourH * burnHour(state, ship), fuel: detourH * burnHour(state, ship) * fuelPrice };
  }
  if (avoid) {
    avoid.late = lateness(state, ctx, ship, avoid.hours);
    const route = ctx.shipRoute(ship), need = ((route.nm - ship.voyage.progress) / kn + avoid.hours) * burnHour(state, ship);
    avoid.fuelShort = avoid.how === 'detour' && ship.fuel < need; // il faudra un soutage en mer
  }
  return { a, cross, avoid };
}

// Ce que coûte chaque option, tout compris (réparations, cargaison, fuel, retard, temps du navire, risques) :
// le capitaine à la barre, l'équipage d'un choix gardé et les rivales choisissent ainsi.
function costs(state, ship, o, gamble = 1) {
  const T = SHIP_TYPES[ship.type], day = T.price * 1e6 * HURRICANE.dayShare;
  const mid = (r) => (r[0] + r[1]) / 2;
  const c = o.cross;
  const cross = (mid(c.repair) + mid(c.loss) + c.odds.sink * eco.shipValue(state, ship) + c.odds.serious * T.price * 1e6 * 0.02) * gamble
    + c.fuel + c.late.penalty + (c.extra / D) * day + (c.late.dark ? 1e12 : 0);
  const a = o.avoid;
  const avoid = a ? a.fuel + a.late.penalty + (a.hours / D) * day + (a.late.dark ? 1e12 : 0) + (a.fuelShort ? 200000 : 0) : Infinity;
  return { cross, avoid };
}
// Le choix de l'équipage : le moins cher, sans jamais risquer le navire (coque possible sous 22 %). Les joueurs
// experts (tools/experts) répondent ainsi à la fenêtre.
export function crewPick(state, ship, o, gamble = 1) {
  if (!o.avoid) return 'cross';
  if (o.cross.sinkable) return 'avoid';
  const k = costs(state, ship, o, gamble);
  return k.cross < k.avoid ? 'cross' : 'avoid';
}
// Le choix gardé reste-t-il valable devant cet ouragan ? Traverser : jamais si la coque peut passer sous 22 %.
// Contourner : redemander si le détour met un contrat en retard alors que traverser arriverait à l'heure.
function keptStands(o, kept) {
  if (kept === 'cross') return !o.cross.sinkable;
  if (kept === 'avoid') return !!o.avoid && !(o.avoid.late.hours > 0 && !o.cross.late.hours);
  return false;
}

// Le choix appliqué au voyage. keep : le garder pour les prochains ouragans de ce navire.
function applyHurricane(state, ctx, ship, o, pick, keep = false) {
  const v = ship.voyage, s = o.a.s;
  if (!v) return { ok: false };
  (v.hurr ??= {});
  v.askHurr = null;
  if (keep) ship.hurricane = pick;
  if (pick === 'avoid' && o.avoid) {
    v.hurr[s.id] = { c: 'avoid' };
    if (o.avoid.how === 'wait') v.waitStorm = { id: s.id, until: state.t + o.avoid.hours };
    else {
      v.path = o.avoid.path;
      v.pathCanals = o.avoid.canals;
      ctx.forget(ship.id);
      placeSpots(ctx, ship); // un point où il devait passer (sim/waypoints.js)
    }
    v.eta = (v.eta || state.t) + Math.round(o.avoid.hours);
    shipLog(state, ship, o.avoid.how === 'wait' ? `Attend que ${stormThe(s)} passe` : `Contourne ${stormThe(s)} : ${Math.round(o.avoid.nm)} milles de plus`);
  } else {
    v.hurr[s.id] = { c: 'cross', f: o.a.force, hit: false };
    shipLog(state, ship, `Traverse ${stormThe(s)} (force ${o.a.force})`);
  }
  return { ok: true, pick };
}
// « l'ouragan », « le typhon », « le cyclone » ; « de l'ouragan », « du typhon » (le nom vient de la tempête, sim/events.js).
export const stormThe = (s) => (/^typhon/i.test(s.name) ? 'le typhon' : /^cyclone/i.test(s.name) ? 'le cyclone' : 'l\'ouragan');
const stormOf = (s) => (/^typhon/i.test(s.name) ? 'du typhon' : /^cyclone/i.test(s.name) ? 'du cyclone' : 'de l\'ouragan');
// La fenêtre du choix (ui/hurricane.js) : contourner ou traverser l'ouragan qui attend ; keep : le garder pour ce navire.
export function decideHurricane(state, ctx, shipId, pick, keep = false) {
  const ship = shipById(state, shipId), v = ship?.voyage;
  if (!v?.askHurr) return { ok: false, msg: 'Ce navire n\'attend plus de décision.' };
  const a = stormAhead(state, ctx, ship, v.askHurr.id);
  if (!a) { v.askHurr = null; return { ok: false, msg: 'L\'ouragan est passé.' }; }
  const o = hurricaneOptions(state, ctx, ship, a);
  if (pick === 'avoid' && !o.avoid) return { ok: false, msg: 'Aucun passage pour contourner cet ouragan.' };
  return applyHurricane(state, ctx, ship, o, pick, keep);
}
// Fiche → Équipage : le choix gardé pour ce navire ('avoid', 'cross' ; null : l'équipage vous demande).
export function setHurricaneChoice(state, shipId, pick) {
  const ship = shipById(state, shipId);
  if (!ship) return { ok: false };
  ship.hurricane = pick === 'avoid' || pick === 'cross' ? pick : null;
  return { ok: true };
}
// Tempêtes que ce navire contourne : elles ne le touchent pas (weatherAt).
export const skipOf = (ship) => {
  const h = ship.voyage?.hurr;
  if (!h) return null;
  const ids = Object.keys(h).filter((id) => h[id].c === 'avoid').map(Number);
  return ids.length ? new Set(ids) : null;
};

// Chaque heure de mer, avant d'avancer (sim/game.js sailHour). true : le navire ne bouge pas cette heure
// (il attend votre décision, ou que l'ouragan passe). say(kind, text, extra) : une note pour son armateur.
export function hurricaneHour(state, ctx, ship, say) {
  const v = ship.voyage, T = SHIP_TYPES[ship.type];
  const idle = () => { ship.fuel = Math.max(0, ship.fuel - T.idleBurn / D); return true; };
  if (v.askHurr) {
    const a = stormAhead(state, ctx, ship, v.askHurr.id);
    if (a && a.enter > 0) return idle();
    // L'ouragan est passé, ou il est sur le navire qui attendait : plus de choix (dans l'ouragan, il le traverse).
    v.askHurr = null;
    if (a) (v.hurr ??= {})[a.s.id] = { c: 'cross', f: a.force, hit: false };
  }
  if (v.waitStorm) {
    if (state.t < v.waitStorm.until) return idle();
    v.waitStorm = null;
  }
  const a = stormAhead(state, ctx, ship);
  if (!a) return false;
  (v.hurr ??= {});
  if (a.enter === 0) { v.hurr[a.s.id] = { c: 'pris' }; return false; } // déjà dans l'ouragan : les règles du gros temps
  const company = companyOf(state, ship), o = hurricaneOptions(state, ctx, ship, a);
  let pick = null, why = null;
  if (!company.human) pick = crewPick(state, ship, o, company.ai?.style === 'flambeur' ? HURRICANE.gambler : 1);
  else if (ship.orders?.kind === 'captain') { pick = crewPick(state, ship, o); why = 'capitaine'; }
  else if (ship.hurricane && keptStands(o, ship.hurricane)) { pick = ship.hurricane; why = 'garde'; }
  if (pick) {
    applyHurricane(state, ctx, ship, o, pick);
    if (why) say('hurricaneAuto', autoText(ship, o, pick, why), { storm: a.s.id, pick });
    return pick === 'avoid' && o.avoid?.how === 'wait' ? idle() : false;
  }
  v.askHurr = { id: a.s.id, t: state.t };
  say('hurricane', `${a.s.name} droit devant le ${ship.name} : contourner ou traverser ?`, { storm: a.s.id });
  return idle();
}
function autoText(ship, o, pick, why) {
  const days = (h) => `${String(Math.round((h / D) * 10) / 10).replace('.', ',')} j`, s = stormThe(o.a.s);
  if (why === 'capitaine') {
    if (pick === 'cross') return `Le capitaine du ${ship.name} traverse ${s} (force ${o.a.force}) : la coque va souffrir.`;
    return o.avoid.how === 'wait' ? `Le capitaine du ${ship.name} laisse passer ${s} : ${days(o.avoid.hours)} d'attente.` : `Le capitaine du ${ship.name} contourne ${s} : ${days(o.avoid.hours)} de plus.`;
  }
  if (pick === 'cross') return `L'équipage du ${ship.name} traverse ${s} (force ${o.a.force}), votre choix gardé : la coque va souffrir.`;
  return o.avoid.how === 'wait' ? `L'équipage du ${ship.name} laisse passer ${s}, votre choix gardé : ${days(o.avoid.hours)} d'attente.` : `L'équipage du ${ship.name} contourne ${s}, votre choix gardé : ${days(o.avoid.hours)} de plus.`;
}

// Entrée dans le vent de force 10 d'un ouragan que le navire a choisi de traverser : les dégâts annoncés, une fois.
export function crossingHit(state, rng, ship, s) {
  const h = ship.voyage?.hurr?.[s.id];
  if (!h || h.c !== 'cross' || h.hit) return null;
  h.hit = true;
  const f = h.f || HURRICANE.force;
  const [lo, hi] = crossHull(ship, f), before = ship.condition;
  // Les dégâts entrent au carnet de la coque (sim/defects.js) ; un ouragan de force 10 ou plus fissure la structure.
  const defects = damage(ship, 'coque', rng.range(lo, hi), rng, state.t, f >= 10 ? 'fissure' : null);
  const points = before - ship.condition;
  let share = 0;
  const range = crossCargo(ship, f);
  if (range) {
    share = rng.range(range[0], range[1]);
    const d0 = ship.cargo.damage || 0;
    ship.cargo.damage = Math.min(0.9, d0 + share * (1 - d0));
  }
  return { points, share, force: f, defects };
}

// ---------- Ports fermés ----------
// state.portStorms[port] = { storm, name, force, warn, from, until, backlog, hit, open } (heures de jeu).
export function portStormOf(state, port) {
  const r = state.portStorms?.[port];
  if (!r || state.t >= r.backlog) return null;
  return { ...r, phase: state.t < r.from ? 'annonce' : state.t < r.until ? 'fermé' : 'engorgé' };
}
export const portClosed = (state, port) => portStormOf(state, port)?.phase === 'fermé';
// Heures de manutention commencées maintenant, port fermé et engorgement compris (actions.startBusy).
export function handlingDelay(state, port, hours) {
  const r = portStormOf(state, port);
  if (!r) return { start: state.t, hours };
  if (r.phase === 'engorgé') return { start: state.t, hours: hours * HURRICANE.backlog };
  if (r.phase === 'fermé') return { start: r.until, hours: hours * HURRICANE.backlog };
  // Annoncé : le travail s'arrête pendant la fermeture.
  const end = state.t + hours;
  return { start: state.t, hours: end > r.from ? hours + (r.until - r.from) : hours };
}
const closeDays = (f) => HURRICANE.days[Math.max(10, Math.min(12, Math.round(f)))];

// Compagnies concernées par un port : port d'attache, entrepôt, navire à quai, en route ou programmé pour y aller.
function concerned(state, port) {
  const out = new Set();
  for (const c of state.companies) if (c.human && !c.bankrupt && (c.homePort === port || depotOf(c)?.port === port)) out.add(c.id);
  for (const s of state.ships) {
    if (!state.companies[s.owner]?.human) continue;
    if (s.port === port && s.status !== 'sea') out.add(s.owner);
    if (s.voyage?.to === port || s.plan?.to === port) out.add(s.owner);
  }
  return out;
}

// Chaque heure (sim/game.js stepHour) : annonces, fermetures, réouvertures.
export function portStormHour(state, rng, notes) {
  const ps = (state.portStorms ??= {});
  const say = (cid, port, phase, r, text) => notes.push({ kind: 'portStorm', company: cid, port, phase, force: r.force, storm: r.name, text });
  // Annonces : l'œil d'un ouragan de force 10 ou plus passera à moins d'un tiers de son rayon d'un port dans 24 h.
  for (const s of state.storms) {
    if (!big(s)) continue;
    const pts = track(state, s, HURRICANE.warn);
    for (const id of PORT_IDS) {
      if (ps[id]) continue;
      const P = PORTS[id];
      if (haversineNm(P.lon, P.lat, s.lon, s.lat) > s.radius + HURRICANE.warn * 30) continue;
      let at = -1;
      for (let h = 0; h <= HURRICANE.warn; h++) {
        const p = pts[h];
        if (state.t + h >= p.until || p.force < HURRICANE.force) continue;
        if (haversineNm(P.lon, P.lat, p.lon, p.lat) <= p.radius * HURRICANE.near) { at = h; break; }
      }
      if (at < 0) continue;
      const f = Math.round(pts[at].force), [d0, d1] = closeDays(f);
      const from = state.t + at, until = from + Math.round(rng.range(d0, d1) * D);
      const r = ps[id] = { storm: s.id, name: s.name, force: f, warn: state.t, from, until, backlog: until + (until - from), hit: false, open: false };
      // Force majeure : les délais des contrats de ce port reculent d'autant.
      for (const c of state.contracts) if (c.from === id || c.to === id) c.deadline += until - from;
      news(state, at < 6
        ? `${s.name} (force ${f}) : le port de ${portName(id)} fermera dans quelques heures, jusqu'au ${formatDate(until, true)}. Les délais des contrats de ce port sont repoussés d'autant.`
        : `${s.name} (force ${f}) : le port de ${portName(id)} fermera le ${formatDate(from, true)}, jusqu'au ${formatDate(until, true)}. Les délais des contrats de ce port sont repoussés d'autant.`, { kind: 'event' });
      for (const cid of concerned(state, id)) say(cid, id, 'annonce', r, `${s.name} sur ${portName(id)} : port fermé du ${formatDate(from, true)} au ${formatDate(until, true)}. Délais des contrats repoussés d'autant ; vos navires peuvent encore partir.`);
    }
  }
  for (const [id, r] of Object.entries(ps)) {
    if (!r.hit && state.t >= r.from) {
      r.hit = true;
      // Le travail s'arrête : un chargement en cours reprend à la réouverture.
      for (const s of state.ships) {
        if (s.port !== id || s.status !== 'port' || !['chargement', 'déchargement'].includes(s.busyWhat) || s.busyUntil <= state.t) continue;
        s.busyUntil += r.until - state.t;
      }
      for (const c of state.companies) if (depotOf(c)?.port === id) depotStormHit(state, c, notes);
      for (const cid of concerned(state, id)) say(cid, id, 'fermé', r, `${r.name} sur ${portName(id)} : le port est fermé jusqu'au ${formatDate(r.until, true)}.`);
    }
    if (!r.open && state.t >= r.until) {
      r.open = true;
      news(state, `${portName(id)} rouvre après le passage ${stormOf(r)} : quais engorgés, manutention ralentie jusqu'au ${formatDate(r.backlog, true)}.`, { kind: 'event', topic: 'end' });
    }
    if (state.t >= r.backlog) delete ps[id];
  }
}
// Pourquoi un navire ne peut pas quitter ce port (ou null) : actions.launch.
export function closedWhy(state, port) {
  const r = portStormOf(state, port);
  return r?.phase === 'fermé' ? `Port fermé par ${stormThe(r)} jusqu'au ${formatDate(r.until, true)}.` : null;
}
