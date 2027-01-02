// Les suites d'une opportunité, qu'on y ait répondu ou non (choix du propriétaire 2026-12-22, « B » : le port, puis le monde).
// Réglages et textes : data/sequels.js (SEQUEL).
//
//  Réussie par un joueur (HONOURS.cityShare de la commande livrée par une compagnie, ou une aide arrivée à temps) : l'histoire
//  continue, une nouvelle offre au même port, pour lui seul pendant SEQUEL.first jours ; la ville servie exporte plus. Un lot
//  soldé : le vendeur se souvient de lui. Réussie par un rival : elle finit là.
//  Personne n'est venu : l'appel revient une fois, et sa carte dit ce qui arrive si personne ne vient (règle n° 1). Manqué
//  encore : une aide laisse des pirates s'installer autour du port, puis dans la région ; une commande ferme l'activité qui
//  l'attendait, et le monde entier manque de ce qu'elle produisait (sim/events.js). La page du port garde de quoi en sortir :
//  une aide, ou la commande qui rouvre l'activité, ouvertes à toutes les compagnies.
//
//  Une suite à la fois, à la place de la prochaine opportunité tirée au hasard (sim/trade.js yieldTurn). Jamais au port
//  d'attache d'une compagnie, ni dans deux ports pour la même marchandise. Les règles valent pour les rivaux aussi.
import { PORTS, PORT_IDS, FLAGS } from '../data/ports.js';
import { GOODS, isCleanGood } from '../data/goods.js';
import { embargoOn } from '../data/sanctions.js';
import { SEQUEL, SEQUELS, REBUILD } from '../data/sequels.js';
import { HOURS_PER_DAY, clamp, formatDate } from './util.js';
import { news, portName } from './core.js';
import * as eco from './economy.js';
import { HONOURS } from './honours.js';
import { TENDER, addTender, addLot, tenderUnit, oppsFull, thanksAgain } from './trade.js';
import { openAid, openRelief, aidCall } from './dark.js';
import { regionZone } from './piracy.js';
import { syncWorks } from './works.js';
import { shipDwt } from './tech.js';
import { num } from './format.js';

const D = HOURS_PER_DAY, YEAR = 365 * D;

// state.sequels : wait (la suite qui attend son jour, ou null), owed (opportunités du hasard qui passent leur tour), closed
// (activités fermées ou qui vont l'être), pirates (ports que personne n'a aidés), grown (activités qui ont grandi), world
// (événements du monde dus par une fermeture).
export const emptySequels = () => ({ wait: null, owed: 0, closed: [], pirates: [], grown: [], world: [] });

const players = (state) => { const L = state.companies.filter((c) => !c.bankrupt), H = L.filter((c) => c.human); return H.length ? H : L; };
const isHome = (state, port) => state.companies.some((c) => !c.bankrupt && c.homePort === port);
const shipsFor = (state, companies) => { const ids = new Set(companies.map((c) => c.id)); return state.ships.filter((s) => ids.has(s.owner) && s.status !== 'laidup' && !s.seized && !s.hijacked); };
// Un de ces navires peut-il charger ou décharger cette marchandise dans ce port ?
const serves = (s, port, good) => { const hold = eco.holdFor(s.type, good); return !!hold && eco.fitsPort(port, s) && eco.portHandles(port, hold); };
const openAt = (state, list, port, good) => (list || []).some((x) => x.port === port && x.good === good && x.left > 0 && x.until > state.t);
// Ce que le joueur doit savoir tout de suite (un mot à l'écran, qui ouvre la page du port) ; le reste va aux nouvelles. kind :
// 'sequel', ou 'piratePort', un danger que la première partie guidée ne tait jamais (ui/firstgame.js).
function tell(state, notes, port, tone, text, kind = 'sequel') {
  news(state, text, { kind: tone === 'bad' ? 'disaster' : 'event' });
  for (const c of state.companies) if (c.human && !c.bankrupt) notes.push({ kind, company: c.id, port, tone, text });
}

// ---------- Ce qui peut arriver à un port ----------
// Ce que l'activité produisait et que le port exporte (null : rien, ou sa seule exportation, ou l'une des dernières du monde).
function outOf(port, good) {
  const g = SEQUELS[good]?.out, P = PORTS[port];
  if (!g || !(P.exp[g] > 0) || Object.keys(P.exp).length < 2) return null;
  return PORT_IDS.filter((p) => p !== port && eco.exportsGood(p, g) && !embargoOn(PORTS[p].flag)).length >= 2 ? g : null;
}
function canClose(state, port, good) {
  const P = PORTS[port], L = state.sequels.closed, goods = [good, outOf(port, good)];
  if (!SEQUELS[good] || L.length >= SEQUEL.close.max || embargoOn(P.flag) || isHome(state, port)) return false;
  if (L.some((x) => x.port === port || goods.includes(x.good) || (x.out && goods.includes(x.out)))) return false;
  if (!(P.imp[good] > 0) || Object.keys(P.imp).length < 2) return false;
  return PORT_IDS.filter((p) => p !== port && PORTS[p].imp[good] > 0 && !embargoOn(PORTS[p].flag)).length >= 2;
}
function canPirate(state, port) {
  const L = state.sequels.pirates;
  return L.length < SEQUEL.pirates.max && !L.some((x) => x.port === port) && !isHome(state, port) && FLAGS[PORTS[port].flag].rating <= SEQUEL.pirates.rating;
}

// ---------- Fin d'une opportunité ----------
const later = (state, rng) => state.t + rng.int(...SEQUEL.wait) * D;
// Une suite attend son jour : une seule. Celle d'une affaire réussie par un joueur passe devant un second appel.
function wait(state, rng, story) {
  const S = state.sequels;
  if (S.wait && !(story.step === 'next' && S.wait.step === 'again')) return;
  S.wait = { ...story, due: later(state, rng) };
}
// La compagnie qui a pris au moins HONOURS.cityShare de la quantité (à égalité, la première), et la part de tous.
function served(state, x) {
  const all = Object.entries(x.by || {}), top = all.reduce((a, e) => (!a || e[1] > a[1] ? e : a), null);
  return { by: top && top[1] >= x.qty * HONOURS.cityShare ? state.companies[top[0]] : null, share: all.reduce((s, e) => s + e[1], 0) / x.qty };
}
const player = (c) => !!c?.human && !c.bankrupt;
function endings(state, rng, notes) {
  for (const t of state.tenders || []) {
    if (!t.credited || t.followed || t.relief) continue; // credited : fini, complet ou échu (tradeDaily)
    t.followed = true;
    if (t.step === 'next') continue;
    const { by, share } = served(state, t);
    if (player(by)) {
      grow(state, t.port, t.good);
      if (!t.step) wait(state, rng, { step: 'next', kind: 'tender', port: t.port, good: t.good, company: by.id });
    } else if (!by && share < HONOURS.cityShare) {
      if (t.step === 'again') shut(state, t, notes);
      else wait(state, rng, { step: 'again', kind: 'tender', port: t.port, good: t.good, qty: t.qty, thanks: t.thanks, need: t.need });
    }
  }
  for (const a of state.aidCalls) {
    if (a.until == null || a.followed) continue; // un secours (relief) ou un appel d'avant les suites
    if (a.by == null && (state.t < a.until || state.contracts.some((c) => c.charity && c.takenBy !== null && aidCall(state, c) === a))) continue; // encore ouvert, ou une aide est en mer
    a.followed = true;
    if (a.by != null) { if (!a.step && player(state.companies[a.by])) wait(state, rng, { step: 'next', kind: 'aid', port: a.port, company: a.by }); } else if (!a.late) {
      if (a.step === 'again') infest(state, a.port, notes);
      else wait(state, rng, { step: 'again', kind: 'aid', port: a.port, charity: a.charity });
    }
  }
  for (const l of state.lots || []) {
    if (l.followed || (l.left > 0 && l.until > state.t)) continue;
    l.followed = true;
    const { by } = served(state, l);
    if (!l.step && player(by)) wait(state, rng, { step: 'next', kind: 'lot', port: l.port, good: l.good, seller: l.seller, company: by.id });
  }
}
// La ville bien servie exporte plus de ce que l'activité produit, sinon elle demande plus de cette marchandise.
function grow(state, port, good) {
  const P = PORTS[port], out = SEQUELS[good]?.out, side = P.exp[out] > 0 ? 'exp' : 'imp', g = side === 'exp' ? out : good;
  if (!(P[side][g] > 0)) return;
  const L = state.sequels.grown, until = state.t + SEQUEL.grow.years * YEAR, old = L.find((x) => x.port === port && x.side === side && x.good === g);
  if (old) { old.until = until; return; }
  L.push({ port, side, good: g, what: good, until });
  syncWorks(state);
  news(state, `À ${portName(port)}, ${SEQUELS[good].full} : plus de contrats pendant ${SEQUEL.grow.years} ans (${GOODS[g].name.toLowerCase()}).`, { kind: 'event' });
}

// ---------- La suite s'ouvre ----------
const stepOpen = (state) => [...(state.tenders || []), ...(state.lots || [])].some((x) => x.step && x.left > 0 && x.until > state.t)
  || state.contracts.some((c) => c.charity?.step && c.takenBy === null && c.expires > state.t);
function openWaiting(state, ctx, rng, notes) {
  const S = state.sequels, w = S.wait;
  if (!w || state.t < w.due) return;
  if (state.t > w.due + SEQUEL.give * D) { S.wait = null; return; }
  if (stepOpen(state) || oppsFull(state)) return;
  S.wait = null;
  if (w.step === 'again' ? again(state, ctx, rng, notes, w) : next(state, rng, notes, w)) S.owed++;
}
// Le second appel : seulement si ce qu'il annonce peut arriver, et si un joueur a un navire pour y répondre.
function again(state, ctx, rng, notes, w) {
  const ships = shipsFor(state, players(state));
  if (w.kind === 'aid') {
    return canPirate(state, w.port) && !!openAid(state, ctx, rng, w.port, w.charity, null, (c) => ships.some((s) => serves(s, c.from, c.good) && serves(s, c.to, c.good) && shipDwt(s) >= c.qty));
  }
  if (!canClose(state, w.port, w.good) || openAt(state, state.tenders, w.port, w.good) || !ships.some((s) => serves(s, w.port, w.good))) return false;
  const qty = clamp(Math.round((w.qty * SEQUEL.share) / 1000) * 1000, TENDER.minQty, TENDER.maxQty);
  const until = Math.round(state.t + rng.int(...TENDER.days) * D);
  addTender(state, { port: w.port, good: w.good, qty, asked: w.qty, unit: tenderUnit(state, w.port, w.good, TENDER.premium[1]), until,
    why: SEQUELS[w.good].still, thanks: thanksAgain(w.port, w.good, w.thanks, state.t, until), need: w.need, step: 'again' }, notes);
  return true;
}
// La suite d'une affaire réussie : la première que ce port permet et qu'un navire de la compagnie peut porter.
function next(state, rng, notes, w) {
  const P = PORTS[w.port], ships = shipsFor(state, [state.companies[w.company]]), pub = Math.round(state.t + SEQUEL.first * D);
  if (embargoOn(P.flag) || !player(state.companies[w.company])) return false;
  const can = (o) => (o.kind === 'lot' ? P.exp[o.good] > 0 && !openAt(state, state.lots, w.port, o.good)
    : P.imp[o.good] > 0 && !openAt(state, state.tenders, w.port, o.good) && PORT_IDS.some((p) => p !== w.port && eco.exportsGood(p, o.good) && !embargoOn(PORTS[p].flag)))
    && !state.sequels.closed.some((x) => x.port === w.port && (x.good === o.good || x.out === o.good)) && ships.some((s) => serves(s, w.port, o.good));
  const list = w.kind === 'aid' ? REBUILD : w.kind === 'lot' ? [{ kind: 'lot', good: w.good }] : SEQUELS[w.good].next;
  const o = list.find(can);
  if (!o) return false;
  const base = { port: w.port, good: o.good, step: 'next', first: w.company, pub };
  if (o.kind === 'lot') addLot(state, rng, w.kind === 'lot' ? { ...base, seller: w.seller, story: 'fidele' } : { ...base, why: o.story }, notes);
  else {
    const qty = clamp(Math.round((GOODS[o.good].lot * rng.range(...TENDER.lots)) / 1000) * 1000, TENDER.minQty, TENDER.maxQty);
    addTender(state, { ...base, qty, unit: tenderUnit(state, w.port, o.good, rng.range(...TENDER.premium)), until: Math.round(state.t + rng.int(...TENDER.days) * D), why: o.why, thanks: o.thanks, need: w.kind === 'aid' && isCleanGood(o.good) }, notes);
  }
  return true;
}

// ---------- Une activité ferme ----------
// Prévenue SEQUEL.close.notice jours avant ; la commande qui la sauve ou la rouvre attend aussitôt sur la page du port.
function shut(state, t, notes) {
  const { port, good } = t, K = SEQUEL.close, S = SEQUELS[good];
  if (!canClose(state, port, good)) return;
  const from = state.t + K.notice * D, out = outOf(port, good), unit = tenderUnit(state, port, good, TENDER.premium[1]);
  const x = { id: state.nextId++, port, good, out, from, until: from + K.years * YEAR, done: false, k: unit / (GOODS[good].price * state.market.world[good]) }; // k : le prix de sa commande suit le cours du monde
  state.sequels.closed.push(x);
  const qty = clamp(Math.round(((t.asked || t.qty) * K.order) / 1000) * 1000, TENDER.minQty, TENDER.maxQty);
  addTender(state, { port, good, qty, unit, until: x.until, relief: x.id }, notes);
  tell(state, notes, port, 'bad', `Personne n'est venu. À ${portName(port)}, ${S.shut} le ${formatDate(from, true)}, pour ${K.years} ans. Une livraison de ${num(qty)} t l'éviterait.`);
}
export const reliefOf = (state, x) => (state.tenders || []).find((t) => t.relief === x.id) || null;
function closuresDaily(state, notes) {
  const S = state.sequels;
  for (const x of [...S.closed]) {
    const t = reliefOf(state, x), T = SEQUELS[x.good], saved = !!t && t.left <= 0;
    if (saved || x.until <= state.t) {
      S.closed = S.closed.filter((y) => y !== x);
      S.world = S.world.filter((w) => w.id !== x.id); // le monde n'en manquera plus
      if (x.done) syncWorks(state);
      if (!saved) { news(state, `À ${portName(x.port)}, ${T.open}.`, { kind: 'event' }); continue; }
      const co = state.companies[Object.entries(t.by).reduce((a, e) => (!a || e[1] > a[1] ? e : a), null)?.[0]];
      tell(state, notes, x.port, 'good', `Grâce à ${co?.name || '?'}, ${x.done ? T.open : T.full} à ${portName(x.port)}.`);
      continue;
    }
    // Le prix de sa commande suit le cours du monde, tant qu'aucun navire n'est en route pour elle.
    if (t && !t.commits.length) t.unit = Math.round(GOODS[x.good].price * state.market.world[x.good] * x.k);
    if (x.done || state.t < x.from) continue;
    x.done = true;
    syncWorks(state);
    // Les contrats que personne n'a signés s'en vont ; les signés, les réservés et les missions restent.
    const gone = (c) => c.takenBy === null && !c.special && !c.charity && c.reservedFor == null && ((c.to === x.port && c.good === x.good) || (x.out && c.from === x.port && c.good === x.out));
    state.contracts = state.contracts.filter((c) => !gone(c));
    for (const l of state.lots || []) if (l.port === x.port && l.good === x.out) l.until = Math.min(l.until, state.t);
    news(state, `À ${portName(x.port)}, ${T.shut}, jusqu'au ${formatDate(x.until, true)}.`, { kind: 'disaster' });
    if (x.out && T.world) S.world.push({ id: x.id, ev: T.world, port: x.port });
  }
}

// ---------- Des pirates s'installent ----------
function infest(state, port, notes) {
  const K = SEQUEL.pirates;
  if (!canPirate(state, port)) return;
  const x = { port, t: state.t, spread: state.t + K.spread * D, until: state.t + K.years * YEAR, told: false, by: null }; // by : la compagnie qui a apporté le secours (sim/dark.js charityDelivered)
  state.sequels.pirates.push(x);
  tell(state, notes, port, 'bad', `Personne n'est venu. Des pirates s'installent autour de ${portName(port)}, jusqu'au ${formatDate(x.until, true)}. Une aide livrée au port les chasserait.`, 'piratePort');
}
export const reliefTo = (state, port) => state.contracts.find((c) => c.charity?.relief && c.to === port && (c.takenBy !== null || c.expires > state.t)) || null;
function piratesDaily(state, ctx, rng, notes) {
  const S = state.sequels;
  for (const x of [...S.pirates]) {
    if (x.by != null || x.until <= state.t) {
      S.pirates = S.pirates.filter((y) => y !== x);
      state.contracts = state.contracts.filter((c) => !(c.charity?.relief && c.to === x.port && c.takenBy === null));
      if (x.by != null) tell(state, notes, x.port, 'good', `Grâce à l'aide de ${state.companies[x.by]?.name || '?'}, les pirates quittent les abords de ${portName(x.port)}.`, 'piratePort');
      else news(state, `Les pirates quittent les abords de ${portName(x.port)}.`, { kind: 'event' });
      continue;
    }
    if (!reliefTo(state, x.port)) openRelief(state, ctx, rng, x.port, x.until);
    if (x.told || state.t < x.spread) continue;
    x.told = true;
    const z = regionZone(x.port);
    if (z) tell(state, notes, x.port, 'bad', `Toujours sans aide, les pirates de ${portName(x.port)} gagnent toute la région (${z.name}).`, 'piratePort');
  }
}

// Chaque jour (game.js), après les appels d'offres et les appels à l'aide.
export function sequelsDaily(state, ctx, rng, notes) {
  const S = state.sequels, n = S.grown.length;
  endings(state, rng, notes);
  closuresDaily(state, notes);
  piratesDaily(state, ctx, rng, notes);
  S.grown = S.grown.filter((x) => x.until > state.t);
  if (S.grown.length < n) syncWorks(state);
  openWaiting(state, ctx, rng, notes);
}
