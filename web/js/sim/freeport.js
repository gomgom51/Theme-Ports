// Libérer un port de son gang (QG stratégique, « Pour votre propre victoire », sim/owntools.js ; idée du propriétaire 2026-12-25 :
// « Maybe a button to remove Mafia from a regular port? and then you send ships and goods there with the same mechanics »).
// L'outil de « La plus respectée » : pas besoin d'attendre une catastrophe pour aider.
//  Prix : OWN.share de la valeur de la compagnie, pour la police du port ; une fois par an.
//  Où : un port louche hors des pays sous embargo (gangstars.js darkPort : ceux-là sont la route de l'ombre). Pas deux compagnies au
//    même port, ni un port déjà libre.
//  Ce qu'il faut faire : apporter FREE.cargoes cargaisons d'aide en FREE.days jours, une seule échéance pour toutes. Ce sont des
//    contrats d'aide comme les autres (sim/dark.js charityContract), payés moins que leur coût, réservés à cette compagnie :
//    personne ne peut les lui prendre. Chacune est à la taille d'un de ses navires ; perdue, abandonnée ou retirée par un
//    événement, elle est proposée de nouveau tant qu'il reste du temps.
//  Ce que ça rapporte : la vertu de chaque aide, dégressive par marchandise (aidVirtue), et son point de boussole morale. Les
//    quatre arrivées, le port entier compte pour une aide de « Main tendue », et son gang part pour FREE.gone jours : ni colis,
//    ni lots volés, ni papiers réécrits chez lui, pour personne (gangstars.js gangHere).
//  Il en manque une à l'échéance : le gang reste, l'argent est perdu (dit avant de payer, règle n° 1).
// Nombres approuvés par le propriétaire le 2026-12-26 (« yes it works ») ; pas encore mesurés.
// L'état vit dans state.freePorts : { id, by, port, t, until, price, name, cargoes: [{ good, id, done }], end, won }, et les ports libres
// dans state.gangsOut : { port: { t, until, by } }.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHADY_PORTS, gangName } from '../data/sanctions.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { book, news, portName, shipsOf, contractById, repeatShare, oilVirtueLoss, standing, virtueCap } from './core.js';
import { holdFor, portHandles, fitsPort } from './economy.js';
import { charityContract, aidCompletes, CHARITY, CHARITIES, AID_GOODS } from './dark.js';
import { darkPort, freedAt } from './gangstars.js';
import { hon, onAid, HONOURS } from './honours.js';
import { bannedUntil, hullBanned } from './pollution.js';
import { shipDwt } from './tech.js';
import { ownPrice, ownWhy, ownUsed } from './owntools.js';
import { OIL_GOODS } from '../data/goods.js';
import { money } from './format.js';

const D = HOURS_PER_DAY;
export const FREE = {
  cargoes: 4,      // cargaisons d'aide à apporter…
  days: 120,       // …en quatre mois
  gone: 365,       // le gang parti : un an
  oilDays: 180,    // des produits raffinés parmi elles seulement s'ils ne coûtent rien à « Mers propres » : gagné, ou un polluant chargé depuis moins de six mois
  aiVirtue: 8,     // l'ordinateur : au moins cette vertu pour l'essayer
  tries: 20,       // tirages pour trouver une cargaison à la taille d'un de ses navires
};
export const freeablePorts = () => PORT_IDS.filter((p) => SHADY_PORTS.includes(p) && !darkPort(p));
const ops = (state) => (state.freePorts ??= []);
// Le port que cette compagnie libère en ce moment, ou null ; et la compagnie qui libère ce port.
export const freeOp = (state, cid) => ops(state).find((o) => o.by === cid && o.end == null) || null;
const opAt = (state, port) => ops(state).find((o) => o.port === port && o.end == null) || null;
export const freeDone = (op) => op.cargoes.filter((x) => x.done).length;

// Ses navires qui peuvent décharger cette marchandise dans ce port (une cale, le terminal, la profondeur, pas de fermeture).
const carriers = (state, cid, port, good) => shipsOf(state, cid).filter((s) => {
  const hold = holdFor(s.type, good);
  return !!hold && portHandles(port, hold) && fitsPort(port, s) && !hullBanned(state, s, port);
});
// Les quatre cargaisons pour ce port, dans l'ordre : les marchandises de l'aide que ses navires savent y apporter, en boucle.
export function freeGoods(state, c, port) {
  const H = hon(c), oilOk = !!H.deeds?.merspropres || (H.lastPolluting != null && state.t - H.lastPolluting < FREE.oilDays * D);
  const can = AID_GOODS.map(([g]) => g).filter((g) => carriers(state, c.id, port, g).length), clean = can.filter((g) => !OIL_GOODS.includes(g));
  const goods = clean.length && !oilOk ? clean : can;
  return goods.length ? Array.from({ length: FREE.cargoes }, (_, i) => goods[i % goods.length]) : [];
}
// La vertu des quatre, comme aidVirtue la comptera à chaque livraison (le pétrole coûte la sienne au départ), dans la limite du plafond.
export function freeVirtue(c, goods) {
  const n = {}, v = goods.reduce((a, g) => { n[g] = (n[g] || 0) + 1; return a + CHARITY.rep * repeatShare(n[g] - 1) - (OIL_GOODS.includes(g) ? oilVirtueLoss(c) : 0); }, 0);
  return Math.min(v, Math.max(0, virtueCap(c) - standing(c).virtue));
}
// Pourquoi ce port ne peut pas être libéré par cette compagnie aujourd'hui (null : il peut).
export function freePortWhy(state, c, port) {
  if (!freeablePorts().includes(port)) return 'Aucun gang à chasser ici.';
  const free = freedAt(state, port), run = opAt(state, port);
  if (free) return `Déjà libre jusqu'au ${formatDate(free.until, true)}.`;
  if (run) return `${state.companies[run.by].name} s'en occupe.`;
  if (bannedUntil(c, PORTS[port].flag) > state.t) return `Ses ports vous sont fermés jusqu'au ${formatDate(bannedUntil(c, PORTS[port].flag), true)}.`;
  if (!freeGoods(state, c, port).length) return 'Aucun de vos navires ne peut y apporter l\'aide.';
  return null;
}
export function freeWhy(state, cid, port = null) {
  const c = state.companies[cid], run = freeOp(state, cid);
  if (run) return `Vous libérez déjà ${portName(run.port)}.`;
  return ownWhy(state, c, 'libere') || (port ? freePortWhy(state, c, port) : null);
}
// La liste de la feuille d'ordre : ceux qu'on peut libérer d'abord, dans l'ordre de ce qu'ils rapportent.
export const freeRows = (state, cid) => {
  const c = state.companies[cid];
  return freeablePorts().map((port) => {
    const goods = freeGoods(state, c, port);
    return { port, gang: gangName(port), goods, virtue: freeVirtue(c, goods), why: freePortWhy(state, c, port) };
  }).sort((a, b) => !!a.why - !!b.why || b.virtue - a.virtue);
};

function tell(state, company, kind, text, notes, extra = {}) {
  if (company?.human && !company.bankrupt) (notes || (state.queuedNotes ??= [])).push({ kind, company: company.id, text, ...extra });
}
// Une cargaison sur le quai d'un port ordinaire, à la taille d'un de ses navires. Rien de possible aujourd'hui : on réessaie demain.
function offerCargo(state, ctx, rng, op, x) {
  const ships = carriers(state, op.by, op.port, x.good);
  const fits = (k) => ships.some((s) => holdFor(s.type, k.good) === k.hold && portHandles(k.from, k.hold) && fitsPort(k.from, s) && shipDwt(s) >= k.qty);
  let k = null;
  for (let i = 0; i < FREE.tries && !(k && fits(k)); i++) k = charityContract(state, ctx, rng, op.port, op.name, op.until, [[x.good, 1]]);
  if (!k) return;
  Object.assign(k, { urgent: false, deadline: op.until, reservedFor: op.by, reservedUntil: op.until });
  Object.assign(k.charity, { t: op.t, leg: null, free: op.id });
  state.contracts.push(k);
  x.id = k.id;
}
export function startFree(state, ctx, rng, cid, port) {
  const why = freeWhy(state, cid, port);
  if (why) return { ok: false, msg: why };
  const c = state.companies[cid], price = ownPrice(state, c);
  const op = { id: state.nextId++, by: cid, port, t: state.t, until: state.t + FREE.days * D, price, name: rng.pick(CHARITIES), cargoes: freeGoods(state, c, port).map((good) => ({ good, id: null, done: false })), end: null, won: false };
  book(state, c, -price, 'divers');
  ownUsed(state, c, 'libere');
  state.freePorts = [...ops(state).filter((o) => o.end == null), op];
  state.aidCalls.push({ port, t: state.t, served: {}, n: 0, relief: true, free: op.id }); // le compte de sa vertu, à elle (sim/dark.js aidCall)
  for (const x of op.cargoes) offerCargo(state, ctx, rng, op, x);
  news(state, `${c.name} paie la police de ${portName(port)} pour chasser ${gangName(port)}, et promet ${FREE.cargoes} cargaisons d'aide à la ville d'ici le ${formatDate(op.until, true)}.`, { company: cid, kind: 'event' });
  return { ok: true, op };
}

// À chaque livraison d'une de ces cargaisons (sim/game.js) : rend { op, all } quand elle compte (all : c'était la dernière), sinon null.
export function freeDelivered(state, company, c, late, notes) {
  const op = c.charity?.free ? ops(state).find((o) => o.id === c.charity.free && o.end == null && o.by === company.id) : null, x = op?.cargoes.find((y) => y.id === c.id);
  if (!x || late) return null;
  x.done = true;
  if (freeDone(op) < op.cargoes.length) return { op, all: false };
  op.end = state.t; op.won = true;
  const until = state.t + FREE.gone * D;
  (state.gangsOut ??= {})[op.port] = { t: state.t, until, by: op.by };
  state.offers = (state.offers || []).filter((o) => o.from !== op.port);
  state.dubiousLots = (state.dubiousLots || []).filter((l) => l.port !== op.port);
  onAid(company, op.port); // le port entier : une aide de « Main tendue »
  const text = `${company.name} libère ${portName(op.port)} de ${gangName(op.port)} jusqu'au ${formatDate(until, true)} : ni colis, ni marchandise volée, ni papiers réécrits dans ce port.`;
  news(state, text, { company: company.id, kind: 'event' });
  for (const o of state.companies) if (o !== company) tell(state, o, 'info', text, notes); // règle n° 1 : un port de colis en moins
  return { op, all: true };
}
const drop = (state, op) => { state.contracts = state.contracts.filter((c) => c.charity?.free !== op.id || c.takenBy !== null); };
// Chaque jour (sim/game.js) : une cargaison disparue est proposée de nouveau, l'échéance passe, un gang revient.
export function freeDaily(state, ctx, rng, notes) {
  for (const op of ops(state)) {
    if (op.end != null) continue;
    const c = state.companies[op.by];
    if (c.bankrupt) { op.end = state.t; drop(state, op); continue; }
    // Une cargaison signée dont un ouragan a repoussé le délai (sim/hurricanes.js) garde ce délai.
    const until = Math.max(op.until, ...op.cargoes.map((x) => contractById(state, x.id)).filter((k) => k && k.takenBy !== null).map((k) => k.deadline));
    if (until <= state.t) {
      op.end = state.t; drop(state, op);
      const n = freeDone(op);
      news(state, `À ${portName(op.port)}, ${gangName(op.port)} reste en place : ${c.name} n'a pas apporté toute l'aide promise (${n} sur ${op.cargoes.length}).`, { company: c.id, kind: 'event' });
      tell(state, c, 'warn', `À ${portName(op.port)}, ${gangName(op.port)} reste en place, cargaisons arrivées à temps : ${n} sur ${op.cargoes.length}. Vos ${money(op.price)} sont perdus.`, notes);
      continue;
    }
    if (op.until > state.t) for (const x of op.cargoes) if (!x.done && !contractById(state, x.id)) offerCargo(state, ctx, rng, op, x);
  }
  for (const [port, g] of Object.entries(state.gangsOut || {})) {
    if (g.until > state.t) continue;
    delete state.gangsOut[port];
    news(state, `À ${portName(port)}, ${gangName(port)} est de retour.`, { kind: 'event' });
  }
}

// ---------- L'ordinateur (sim/brains/reputation.js, roads/respect.js) ----------
// Ce qu'une livraison d'aide compte pour « Main tendue » : une, plusieurs quand elle finit l'appel d'une ville, et pour un port à
// libérer sa part de ce qui reste (les quatre n'en font qu'une).
export function aidStep(state, company, c) {
  const op = c.charity.free ? freeOp(state, company.id) : null;
  return op ? 1 / (op.cargoes.length - freeDone(op)) : aidCompletes(state, company, c) ? HONOURS.aidFull : 1;
}
// Le port à libérer : assez de navires pour les quatre cargaisons, la vertu entière (freeGoods), et le plus près de sa flotte.
export function aiFree(state, ctx, cid) {
  const ships = shipsOf(state, cid);
  if (ships.length < FREE.cargoes || freeWhy(state, cid)) return null;
  const rows = freeRows(state, cid).filter((r) => !r.why), top = Math.max(0, ...rows.map((r) => r.virtue));
  const far = (port) => ships.reduce((a, s) => { const at = s.status === 'sea' ? s.voyage.to : s.port; return a + (at === port ? 0 : ctx.distanceInfo(at, port)?.nm ?? 1e5); }, 0);
  return rows.filter((r) => r.virtue >= top - 0.01).map((r) => ({ ...r, far: far(r.port) })).sort((a, b) => a.far - b.far)[0] || null;
}
