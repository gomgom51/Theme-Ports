// Les opérations de la marine (choix du propriétaire 2026-12-28, « Build everything as written » ; son idée : « you could play a
// support role as a moving goods company for a big scale operation that move heavily the compass ») : l'outil des compagnies
// respectées pour faire monter le cap moral, en face des pirates ravitaillés (sim/supplies.js).
//  L'appel : tous les NAVY.every jours, la marine demande l'aide de la compagnie la mieux réputée (NAVY.rep ou plus, hors de la
//    liste noire). Refusé, ou sans réponse pendant NAVY.answer jours, il passe à la suivante.
//  « Appeler la marine » (QG stratégique, sim/owntools.js, outil 'libere') : la même opération sans attendre l'appel, pour
//    OWN.share de la valeur de la compagnie, une fois par an. Elle remplace « Libérer un port » (2026-12-26).
//  La cible, au choix : une mer aux pirates (sim/piracy.js), ou un port tenu par un gang hors des quatre pays sous embargo (ceux-là
//    sont la route de l'ombre). Une seule opération par cible et par compagnie.
//  À porter : NAVY.cargoes cargaisons en NAVY.days jours, au port même, ou au port ouvert le plus proche de la mer. Chacune est à la
//    taille d'un de ses navires, assez près de lui pour arriver à temps, payée au fret d'habitude, réservée à cette compagnie, et
//    dite avant d'accepter (navyPlan, règle n° 1). Perdue ou abandonnée, elle est proposée de nouveau tant qu'il reste du temps.
//  Les trois arrivées : plus de pirates dans cette mer, ou plus de gang dans ce port (gangstars.js gangHere), pendant NAVY.gone
//    jours, et NAVY.order points de cap moral. Il en manque une : rien ne change là-bas ; un retard coûte la confiance d'un retard.
//  La dernière venue l'emporte : une nouvelle livraison aux pirates finit le calme.
// Nombres approuvés par le propriétaire, pas encore mesurés. L'état : state.navy { next, call: { to, t, until, refused } | null,
// ops: [{ id, by, kind: 'sea' | 'gang', at (la mer ou le port), t, until, price, cargoes: [{ good, id, done }], end, won }] }, et les
// ports libres dans state.gangsOut : { port: { t, until, by } }.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHADY_PORTS, gangName } from '../data/sanctions.js';
import { SHIP_TYPES } from '../data/ships.js';
import { OIL_GOODS } from '../data/goods.js';
import { HOURS_PER_DAY, formatDate, inPoly } from './util.js';
import { book, news, portName, shipsOf, contractById, tellPlayer, REP_BASE_CAP } from './core.js';
import * as eco from './economy.js';
import { PIRACY_ZONES, piracyNow, zoneOn, quietAt, quietSea, suppliedAt, zoneById } from './piracy.js';
import { darkPort, freedAt } from './gangstars.js';
import { hon } from './honours.js';
import { bannedUntil, hullBanned } from './pollution.js';
import { closedPort } from './shadow.js';
import { shipDwt, realKnots } from './tech.js';
import { ownPrice, ownWhy, ownUsed } from './owntools.js';
import { moveOrder, charterK } from './order.js';
import { hasDeed } from './perks.js';
import { money } from './format.js';
import { isSeasonal } from './ice.js';
import { haversineNm } from './routing.js';

const D = HOURS_PER_DAY;
const fail = (msg) => ({ ok: false, msg });
export const NAVY = {
  rep: 75,        // réputation pour recevoir l'appel
  every: 90,      // jours entre deux appels, pour le monde entier
  answer: 15,     // jours pour répondre, puis il passe à la suivante
  cargoes: 3,     // cargaisons à apporter…
  days: 60,       // …en deux mois
  gone: 180,      // les pirates, ou le gang, partis : six mois
  order: 8,       // cap moral quand les trois sont arrivées
  goods: ['manufactures', 'cereales', 'machines', 'camions', 'fruits', 'raffines'], // du matériel, des vivres, des engins, du carburant
  fill: 0.85,     // la part de la cale du navire pour qui la cargaison est taillée
  reach: 0.65,    // il doit pouvoir la livrer dans cette part du temps qui reste, en partant d'où il est
  ports: 3,       // une mer : parmi ses ports les plus proches…
  near: 1200,     // …à moins de tant de milles de ses eaux
  oilDays: 180,   // des produits raffinés seulement s'ils ne coûtent rien à « Mers propres » : gagné, ou un polluant chargé depuis moins de six mois (et navyPlan dry)
  aiShips: 3,     // l'ordinateur : au moins trois navires pour dire oui…
  aiPoint: 4e5,   // …et ce que vaut, sans dirigeant, un point de cap moral qu'une cargaison fait gagner (un point de vertu d'aide : 300 000 $)
};
export const navyState = (state) => (state.navy ??= { next: state.t + NAVY.every * D, call: null, ops: [] });
const ops = (state) => navyState(state).ops;
// L'opération que cette compagnie porte en ce moment, ou null ; celle qui vise cette cible ; les cargaisons arrivées.
export const navyOp = (state, cid) => ops(state).find((o) => o.by === cid && o.end == null) || null;
const opAt = (state, at) => ops(state).find((o) => o.at === at && o.end == null) || null;
export const navyDone = (op) => op.cargoes.filter((x) => x.done).length;
export const freeablePorts = () => PORT_IDS.filter((p) => SHADY_PORTS.includes(p) && !darkPort(p));
// Ce que vise l'opération, au milieu d'une phrase entière.
export const navyName = (op) => (op.kind === 'sea' ? zoneById(op.at).name : portName(op.at));

// ---------- Où, et quoi porter ----------
// Les ports où livrer : le port lui-même, ou les plus proches de la mer que cette compagnie peut rejoindre.
const seaPorts = new Map();
function nearSea(zone) {
  if (!seaPorts.has(zone.id)) {
    const nm = (p) => (inPoly(PORTS[p].lon, PORTS[p].lat, zone.poly) ? 0 : Math.min(...zone.poly.map(([lon, lat]) => haversineNm(PORTS[p].lon, PORTS[p].lat, lon, lat))));
    seaPorts.set(zone.id, PORT_IDS.filter((p) => !darkPort(p) && !isSeasonal(p)).map((p) => ({ p, d: nm(p) })).filter((x) => x.d <= NAVY.near).sort((a, b) => a.d - b.d).map((x) => x.p));
  }
  return seaPorts.get(zone.id);
}
const shut = (state, c, port) => closedPort(c, port) || eco.isEmbargoedPort(port) || bannedUntil(c, PORTS[port].flag) > state.t;
export const navyPorts = (state, c, kind, at) => (kind === 'gang' ? [at] : nearSea(zoneById(at))).filter((p) => !shut(state, c, p)).slice(0, NAVY.ports);
const carries = (state, s, port, good) => { const hold = eco.holdFor(s.type, good); return !!hold && eco.portHandles(port, hold) && eco.fitsPort(port, s) && !hullBanned(state, s, port); };
const usable = (state, cid) => shipsOf(state, cid).filter((s) => s.status !== 'laidup' && !s.seized && !s.hijacked && !SHIP_TYPES[s.type].sail);
// Le fret d'habitude pour cette cargaison (le calcul de makeContract, sim/economy.js, sans le hasard).
function freight(state, ctx, from, to, good, qty, hold) {
  const est = eco.refVoyage(state, ctx, from, to, good, qty);
  if (!est) return null;
  const ballast = eco.TUNING.ballast + ((eco.BALLAST_HOLD[hold] || 1) - 1) * 1.5;
  const margin = ((state.market.freight[hold] || eco.FREIGHT_NORMAL) / eco.FREIGHT_NORMAL) * Math.pow(SHIP_TYPES[est.id].dwt / 12500, 0.05);
  return Math.round((est.total * charterK(state, good) * ballast * margin) / 1000) * 1000;
}
const noOil = (c) => !!c.repHold || (c.reputation ?? 0) >= REP_BASE_CAP;
// Les cargaisons à porter à cette cible, sans hasard (l'écran les montre avant d'accepter, et ce sont elles qui viendront) :
// pour chacune, le navire qui la livrerait le plus tôt, un autre à chaque fois tant qu'il y en a (ensuite, l'un d'eux repart de là
// où il aura livré). n : combien, until : l'échéance, taken : les marchandises déjà prises. Moins de n si ses navires ne peuvent pas
// tout livrer à temps. Une compagnie à REP_BASE_CAP de réputation ou plus, ou qui tient 100 (dry), ne reçoit pas de produits raffinés :
// le pétrole coûte de la vertu au chargement. Ses autres navires n'y suffisent pas : le plan ordinaire.
export function navyPlan(state, ctx, cid, kind, at, { n = NAVY.cargoes, until = state.t + NAVY.days * D, taken = [], dry = noOil(state.companies[cid]) } = {}) {
  const c = state.companies[cid], H = hon(c), dests = navyPorts(state, c, kind, at), limit = ((until - state.t) / D) * NAVY.reach;
  const oilOk = hasDeed(c, 'merspropres') || (H.lastPolluting != null && state.t - H.lastPolluting < NAVY.oilDays * D);
  const ships = usable(state, cid), list = dry ? NAVY.goods.filter((g) => !OIL_GOODS.includes(g)) : NAVY.goods, used = new Map(), goods = [...taken], out = [];
  const find = (again) => {
    let best = null;
    for (const s of ships) {
      const last = used.get(s.id);
      if (!!last !== again) continue;
      const pos = last ? last.to : s.port || s.voyage?.to, kn = realKnots(s, SHIP_TYPES[s.type].speed) * 24;
      if (!pos || !PORTS[pos] || PORTS[pos].far) continue;
      const wait = last ? last.days : s.status === 'sea' ? Math.max(0, (s.voyage.eta || state.t) - state.t) / D + 2 : Math.max(0, (s.busyUntil || 0) - state.t) / D;
      for (const good of list) {
        const hold = eco.holdFor(s.type, good);
        if (!hold) continue;
        for (const to of dests) {
          if (!carries(state, s, to, good)) continue;
          for (const from of PORT_IDS) {
            if (from === to || !(PORTS[from].exp[good] > 0) || isSeasonal(from) || shut(state, c, from) || !carries(state, s, from, good)) continue;
            const a = from === pos ? 0 : ctx.distanceInfo(pos, from)?.nm, b = ctx.distanceInfo(from, to)?.nm;
            if (a == null || b == null) continue;
            const days = wait + (a + b) / kn + 4;
            if (days > limit) continue;
            const score = days + goods.filter((g) => g === good).length * 8 + (OIL_GOODS.includes(good) && !oilOk ? 30 : 0);
            if (!best || score < best.score) best = { score, ship: s, good, hold, from, to, nm: b, days };
          }
        }
      }
    }
    return best;
  };
  for (let i = 0; i < n; i++) {
    const best = find(false) || find(true);
    if (!best) break;
    used.set(best.ship.id, { to: best.to, days: best.days }); goods.push(best.good);
    const qty = Math.round((shipDwt(best.ship) * NAVY.fill) / 100) * 100, pay = freight(state, ctx, best.from, best.to, best.good, qty, best.hold);
    if (pay == null) break;
    out.push({ good: best.good, hold: best.hold, from: best.from, to: best.to, qty, pay, nm: Math.round(best.nm), ship: best.ship.id, days: Math.ceil(best.days) });
  }
  return dry && out.length < n ? navyPlan(state, ctx, cid, kind, at, { n, until, taken, dry: false }) : out;
}
const contractOf = (state, op, k) => ({
  id: state.nextId++, from: k.from, to: k.to, good: k.good, qty: k.qty, hold: k.hold, pay: k.pay, urgent: false, minRep: 0, client: null,
  regional: false, big: false, minSpeed: 0, embargo: false, ice: false, golden: false, clientRep: 0, reservedFor: op.by, reservedUntil: op.until, navy: op.id,
  fuelAtStart: Math.round(eco.worldFuelPrice(state)), priceAtStart: state.market.world[k.good], nm: k.nm, deadline: op.until, expires: op.until, takenBy: null,
});

// Pourquoi cette cible ne se prend pas aujourd'hui (null : elle se prend).
function targetWhy(state, c, kind, at) {
  const run = opAt(state, at);
  if (run) return `${state.companies[run.by].name} s'en occupe.`;
  if (kind === 'sea') {
    const quiet = quietAt(state, at);
    if (quiet) return `Déjà calme jusqu'au ${formatDate(quiet.until, true)}.`;
    if (!zoneOn(zoneById(at), piracyNow(state))) return 'Endormie : personne à y chasser aujourd\'hui.';
  } else {
    const free = freedAt(state, at);
    if (!freeablePorts().includes(at)) return 'Aucun gang à chasser ici.';
    if (free) return `Déjà libre jusqu'au ${formatDate(free.until, true)}.`;
    if (shut(state, c, at)) return 'Ses ports vous sont fermés.';
  }
  const dests = navyPorts(state, c, kind, at);
  return usable(state, c.id).some((s) => dests.some((p) => NAVY.goods.some((g) => carries(state, s, p, g)))) ? null : 'Aucun de vos navires ne peut y livrer.';
}
// Les cibles, celles qu'on peut prendre d'abord : les mers (la plus dangereuse aujourd'hui en tête), puis les ports des gangs.
export function navyRows(state, cid) {
  const c = state.companies[cid], P = piracyNow(state), heat = (z) => z.rate * (P.k[z.id] || 1);
  const seas = [...PIRACY_ZONES].sort((a, b) => heat(b) - heat(a)).map((z) => ({ kind: 'sea', at: z.id, name: z.name, wave: P.k[z.id] || 1, supplied: suppliedAt(state, z.id), why: targetWhy(state, c, 'sea', z.id) }));
  const gangs = freeablePorts().map((p) => ({ kind: 'gang', at: p, name: portName(p), gang: gangName(p), why: targetWhy(state, c, 'gang', p) }));
  const first = (list) => [...list.filter((r) => !r.why), ...list.filter((r) => r.why)];
  return { seas: first(seas), gangs: first(gangs) };
}
/** Pourquoi cette compagnie ne peut pas appeler la marine aujourd'hui (null : elle peut). */
export function navyWhy(state, cid) {
  const run = navyOp(state, cid);
  return run ? `Vous portez déjà les cargaisons de la marine (${navyName(run)}).` : ownWhy(state, state.companies[cid], 'libere');
}
function begin(state, ctx, cid, kind, at, price) {
  const c = state.companies[cid], why = targetWhy(state, c, kind, at);
  if (why) return fail(why);
  const plan = navyPlan(state, ctx, cid, kind, at);
  if (plan.length < NAVY.cargoes) return fail('Vos navires ne pourraient pas livrer les trois cargaisons à temps.');
  const op = { id: state.nextId++, by: cid, kind, at, t: state.t, until: state.t + NAVY.days * D, price, cargoes: [], end: null, won: false };
  for (const k of plan) { const x = contractOf(state, op, k); state.contracts.push(x); op.cargoes.push({ good: k.good, id: x.id, done: false }); }
  navyState(state).ops = [...ops(state).filter((o) => o.end == null || state.t - o.end < NAVY.gone * D), op];
  const end = formatDate(op.until, true);
  news(state, kind === 'sea'
    ? `La marine prépare une opération contre les pirates (${zoneById(at).name}) : ${c.name} lui apporte ${NAVY.cargoes} cargaisons d'ici le ${end}.`
    : `La marine prépare une opération contre ${gangName(at)} à ${portName(at)} : ${c.name} lui apporte ${NAVY.cargoes} cargaisons d'ici le ${end}.`, { company: cid, kind: 'event' });
  return { ok: true, op };
}
/** « Appeler la marine » : la même opération, payée, sans attendre l'appel. */
export function callNavy(state, ctx, cid, kind, at) {
  const why = navyWhy(state, cid);
  if (why) return fail(why);
  const c = state.companies[cid], price = ownPrice(state, c), r = begin(state, ctx, cid, kind, at, price);
  if (!r.ok) return r;
  book(state, c, -price, 'divers');
  ownUsed(state, c, 'libere');
  if (navyState(state).call?.to === cid) passCall(state); // une seule opération à la fois : l'appel qui l'attendait passe à la suivante
  return r;
}

// ---------- L'appel ----------
export const navyCall = (state, cid) => { const k = state.navy?.call; return k && k.to === cid && k.until > state.t ? k : null; };
const fitForCall = (state, c) => !c.bankrupt && !c.blacklisted && (c.reputation ?? 0) >= NAVY.rep && !navyOp(state, c.id);
function nextFor(state, refused) {
  return state.companies.filter((c) => fitForCall(state, c) && !refused.includes(c.id)).sort((a, b) => b.reputation - a.reputation || a.id - b.id)[0] || null;
}
// L'appel passe à la compagnie suivante, ou se perd jusqu'au prochain.
function passCall(state) {
  const N = navyState(state), refused = [...(N.call?.refused || []), ...(N.call ? [N.call.to] : [])], c = nextFor(state, refused);
  N.call = c ? { to: c.id, t: state.t, until: state.t + NAVY.answer * D, refused } : null;
  if (c?.human) (state.queuedNotes ??= []).push({ kind: 'navy', company: c.id, call: true, text: `La marine demande votre aide : ${NAVY.cargoes} cargaisons à porter, au fret d'habitude, contre des pirates ou un gang au choix. Réponse attendue avant le ${formatDate(N.call.until, true)}.` });
}
export function answerNavy(state, ctx, cid, kind, at) {
  if (!navyCall(state, cid)) return fail('La marine n\'attend plus votre réponse.');
  const r = begin(state, ctx, cid, kind, at, 0);
  if (r.ok) navyState(state).call = null;
  return r;
}
export function refuseNavy(state, cid) {
  if (!navyCall(state, cid)) return fail('La marine n\'attend plus votre réponse.');
  passCall(state);
  return { ok: true };
}

// ---------- Les cargaisons arrivent ----------
// À chaque livraison d'une de ces cargaisons (sim/game.js) : { op, all } quand elle compte (all : c'était la dernière), sinon null.
export function navyDelivered(state, company, c, late, notes) {
  const op = c.navy != null ? ops(state).find((o) => o.id === c.navy && o.end == null && o.by === company.id) : null, x = op?.cargoes.find((y) => y.id === c.id);
  if (!x || late) return null;
  x.done = true;
  if (navyDone(op) < op.cargoes.length) return { op, all: false };
  op.end = state.t; op.won = true;
  if (company.repHold && company.repNavy != null) company.repNavy++; // « La plus respectée » en demande deux, son compte à rebours parti (sim/victory.js navyLeft)
  const until = state.t + NAVY.gone * D, end = formatDate(until, true);
  let text;
  if (op.kind === 'sea') {
    quietSea(state, op.at, op.by, NAVY.gone);
    text = `La marine chasse les pirates (${zoneById(op.at).name}) avec l'aide de ${company.name} : plus une attaque jusqu'au ${end}. Un navire déjà en mer garde le risque de son départ.`;
  } else {
    (state.gangsOut ??= {})[op.at] = { t: state.t, until, by: op.by };
    state.offers = (state.offers || []).filter((o) => o.from !== op.at);
    state.dubiousLots = (state.dubiousLots || []).filter((l) => l.port !== op.at);
    text = `La marine chasse ${gangName(op.at)} de ${portName(op.at)} avec l'aide de ${company.name}, jusqu'au ${end} : ni colis, ni marchandise volée, ni papiers réécrits dans ce port.`;
  }
  moveOrder(state, 'navy', company.id, NAVY.order);
  news(state, text, { company: company.id, kind: 'event' });
  for (const o of state.companies) if (o !== company) tellPlayer(state, o, 'info', text, notes);
  return { op, all: true };
}
const drop = (state, op) => { state.contracts = state.contracts.filter((c) => c.navy !== op.id || c.takenBy !== null); };
// Chaque jour (sim/game.js) : une cargaison disparue est proposée de nouveau, l'échéance passe, un gang ou des pirates reviennent.
export function navyDaily(state, ctx, rng, notes, decide) {
  const N = navyState(state);
  for (const op of ops(state)) {
    if (op.end != null) continue;
    const c = state.companies[op.by];
    if (c.bankrupt) { op.end = state.t; drop(state, op); continue; }
    // Une cargaison signée dont un ouragan a repoussé le délai (sim/hurricanes.js) garde ce délai.
    const until = Math.max(op.until, ...op.cargoes.filter((x) => !x.done).map((x) => contractById(state, x.id)).filter((k) => k && k.takenBy !== null).map((k) => k.deadline));
    if (until <= state.t) {
      op.end = state.t; drop(state, op);
      const n = navyDone(op), sea = op.kind === 'sea';
      news(state, sea ? `La marine renonce à son opération (${zoneById(op.at).name}) : ${c.name} n'a pas apporté toutes les cargaisons promises (${n} sur ${op.cargoes.length}).`
        : `La marine renonce à son opération à ${portName(op.at)} : ${c.name} n'a pas apporté toutes les cargaisons promises (${n} sur ${op.cargoes.length}).`, { company: c.id, kind: 'event' });
      const lost = op.price ? ` Vos ${money(op.price)} sont perdus.` : '';
      tellPlayer(state, c, 'warn', sea ? `L'opération de la marine est abandonnée (${zoneById(op.at).name}), cargaisons arrivées à temps : ${n} sur ${op.cargoes.length}. Les pirates restent.${lost}`
        : `L'opération de la marine à ${portName(op.at)} est abandonnée, cargaisons arrivées à temps : ${n} sur ${op.cargoes.length}. Le gang reste.${lost}`, notes);
      continue;
    }
    for (const x of op.cargoes) {
      if (x.done || contractById(state, x.id)) continue;
      const k = navyPlan(state, ctx, op.by, op.kind, op.at, { n: 1, until: op.until, taken: op.cargoes.filter((y) => y !== x).map((y) => y.good) })[0];
      if (!k) continue;
      const again = contractOf(state, op, k);
      state.contracts.push(again); x.good = k.good; x.id = again.id;
    }
  }
  if (N.call && (N.call.until <= state.t || !fitForCall(state, state.companies[N.call.to]))) passCall(state);
  if (!N.call && state.t >= N.next && nextFor(state, [])) { N.next = state.t + NAVY.every * D; passCall(state); }
  if (N.call && !state.companies[N.call.to].human) {
    const c = state.companies[N.call.to], pick = decide ? decide(c) : aiTarget(state, ctx, c);
    if (!pick || !answerNavy(state, ctx, c.id, pick.kind, pick.at).ok) refuseNavy(state, c.id);
  }
  for (const [port, g] of Object.entries(state.gangsOut || {})) {
    if (g.until > state.t) continue;
    delete state.gangsOut[port];
    news(state, `À ${portName(port)}, ${gangName(port)} est de retour.`, { kind: 'event' });
  }
  for (const [id, q] of Object.entries(state.piracy?.quiet || {})) {
    if (q.until > state.t) continue;
    delete state.piracy.quiet[id];
    news(state, `Les pirates sont de retour (${zoneById(id).name}).`, { kind: 'event', topic: 'end', ev: 'pirates' });
  }
}

// ---------- L'ordinateur ----------
// Sa cible : la mer qu'une rivale ravitaille, sinon la plus dangereuse, sinon un port ; et seulement s'il peut tout livrer à temps.
// Une compagnie de l'ombre dit toujours non.
export function aiTarget(state, ctx, c) {
  if (c.ai?.leaning === 'ombre' || usable(state, c.id).length < NAVY.aiShips) return null;
  const R = navyRows(state, c.id), can = [...R.seas.filter((r) => !r.why).sort((a, b) => !!b.supplied - !!a.supplied), ...R.gangs.filter((r) => !r.why)];
  for (const r of can.slice(0, 5)) {
    const plan = navyPlan(state, ctx, c.id, r.kind, r.at);
    if (plan.length >= NAVY.cargoes && !(noOil(c) && plan.some((k) => OIL_GOODS.includes(k.good)))) return r; // du pétrole qu'elle laisserait à quai
  }
  return null;
}
/** Le jour du prochain appel de la marine, à la compagnie la mieux réputée ce jour-là. */
export const navyNext = (state) => navyState(state).next;
// Ce que vaut une de ces cargaisons pour la compagnie qui les a promises (points de cap moral) : sa part de ce qui reste à livrer.
export function navyStep(state, company, c) {
  const op = c.navy != null ? navyOp(state, company.id) : null;
  return op && op.id === c.navy ? NAVY.order / (op.cargoes.length - navyDone(op)) : 0;
}
