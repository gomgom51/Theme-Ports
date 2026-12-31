// Les exploits de « Compagnie légendaire » (choix du propriétaire 2026-12-28, « Build everything as written » ; son idée : « ask the
// legend player to perform specific stunts? ») : quand son premier compte à rebours démarre, trois des quatre sont tirés pour la
// compagnie, sous les yeux de tous. La victoire vient quand les six mois sont tenus ET que les trois sont faits ; un exploit fait
// le reste, même si le compte à rebours repart de zéro. Aucun ne dépend du hasard d'un événement (« isn't it a bit chasing random events
// though? ») : la compagnie décide où vont ses navires.
//  photo : STUNTS.photo de ses navires dans le même port, le même jour (un navire désarmé pose aussi).
//  soleil : le même jour, un de ses navires au port dans chacune des six mers (sim/regions.js, toutes sauf le Grand Nord).
//  tour : un même navire fait le tour du globe et revient au port d'où il est parti, sans Suez ni Panama, une cargaison livrée à
//    chaque escale. ship.tour { cid, stops: [{ p, x, ok }] } : ses escales depuis la dernière remise à zéro, x la longitude parcourue (en
//    degrés, signée) ; un canal, ou une escale sans livraison, et le tour recommence de là.
//  quai : l'équipage d'un de ses navires gagne une bagarre contre celui d'une rivale (sim/brawl.js, dont les règles ne changent pas :
//    « i'm advising against the change of the rules for the fights »). La page montre où des équipages rivaux sont à quai, et les
//    rivales voient l'exploit : à elles de l'éviter.
// Nombres approuvés par le propriétaire, pas encore mesurés. L'état : company.stunts { t, list: [trois clés], done: { clé: date } }, ou null ;
// une compagnie de l'ordinateur y garde aussi ses rendez-vous, plan et world (sim/brains/stunts.js).
import { rand01 } from './util.js';
import { news, ownShips, portName, shipById, shipLog, companyOf } from './core.js';
import { SIX_SEAS, seaOf } from './regions.js';
import { pctOf } from './format.js';

export const STUNTS = {
  drawn: 3,      // tirés parmi les quatre
  photo: 8,      // navires dans le même port
  turn: 180,     // de retour au port de départ : plus de degrés que cela parcourus, le globe est derrière lui (un aller-retour en fait 0)
  stops: 30,     // escales gardées par navire
};
export const STUNT_IDS = ['photo', 'soleil', 'tour', 'quai'];
export const STUNT_INFO = {
  photo: { name: 'La photo de famille', icon: '🎬', get text() { return `${STUNTS.photo} de vos navires dans le même port, le même jour.`; } },
  soleil: { name: 'Le soleil ne se couche jamais', icon: '🌊', text: 'Le même jour, un de vos navires au port dans chacune des six mers.' },
  tour: { name: 'Le tour du monde sans canal', icon: '🧭', text: 'Un navire fait le tour du monde et revient à son port de départ, sans Suez ni Panama, une cargaison livrée à chaque escale.' },
  quai: { name: 'La bagarre sur les quais', icon: '⚔', text: 'Un de vos équipages gagne une bagarre contre celui d\'un concurrent.' },
};
export const stuntsDone = (c) => (c.stunts ? c.stunts.list.filter((k) => c.stunts.done[k]).length : 0);
export const stuntsLeft = (c) => STUNTS.drawn - stuntsDone(c);
/** Cet exploit est tiré pour cette compagnie, et reste à faire. */
export const stuntOpen = (c, k) => !!c.stunts && c.stunts.list.includes(k) && !c.stunts.done[k];

// Le tirage, une fois pour toutes (sim/victory.js, au premier compte à rebours de la légende) : celui des quatre qui n'y est pas.
export function drawStunts(state, c) {
  const out = STUNT_IDS[Math.floor(rand01(state.seed, 'exploits', c.id) * STUNT_IDS.length)];
  c.stunts = { t: state.t, list: STUNT_IDS.filter((k) => k !== out), done: {} };
  return c.stunts.list;
}
function achieve(state, c, k, notes) {
  if (!stuntOpen(c, k)) return;
  c.stunts.done[k] = state.t;
  const n = stuntsDone(c), name = STUNT_INFO[k].name;
  if (k === 'tour') for (const s of state.ships) if (s.owner === c.id) s.tour = null;
  news(state, `${c.name} réussit l'exploit « ${name} » : ${n} sur ${STUNTS.drawn} pour « Compagnie légendaire ».`, { company: c.id, kind: 'event' });
  if (c.human) (notes || (state.queuedNotes ??= [])).push({ kind: 'victoryAlert', company: c.id, about: c.id, victory: 'legend', step: 0, text: n >= STUNTS.drawn
    ? `Exploit réussi : « ${name} ». Vos ${STUNTS.drawn} exploits sont faits.` : `Exploit réussi : « ${name} ». Il vous en reste ${STUNTS.drawn - n}.` });
}

// ---------- La photo et le soleil ----------
// Ses navires au port, désarmés compris, par port ; ni saisi, ni aux mains des pirates, ni prêté.
const docked = (state, c) => ownShips(state, c.id).filter((s) => s.port && (s.status === 'port' || s.status === 'laidup') && !s.seized && !s.hijacked);
function photoOf(state, c) {
  const by = {};
  for (const s of docked(state, c)) by[s.port] = (by[s.port] || 0) + 1;
  const [port, n] = Object.entries(by).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  return { port, n, need: STUNTS.photo, frac: n / STUNTS.photo };
}
function sunOf(state, c) {
  const on = new Set(docked(state, c).map((s) => seaOf(s.port))), seas = SIX_SEAS.map((x) => ({ ...x, on: on.has(x.ix) })), n = seas.filter((x) => x.on).length;
  return { seas, n, need: seas.length, frac: n / seas.length };
}
// Un navire de plus au port (sim/game.js arrive), et chaque jour : le nombre ne monte qu'à une arrivée.
export function stuntsCheck(state, c, notes) {
  if (stuntOpen(c, 'photo') && photoOf(state, c).frac >= 1) achieve(state, c, 'photo', notes);
  if (stuntOpen(c, 'soleil') && sunOf(state, c).frac >= 1) achieve(state, c, 'soleil', notes);
}

// ---------- Le tour du monde ----------
// Les degrés de longitude d'une route, signés (vers l'est : plus).
export const turned = (route) => route.points.reduce((a, p, i) => (i ? a + (((p[0] - route.points[i - 1][0] + 540) % 360) + 360) % 360 - 180 : 0), 0);
// À l'arrivée (route : celle du voyage qui finit) : une escale de plus, ou le tour qui recommence d'ici ou du port d'avant.
// call : une simple escale pour le défi de l'été (sim/trident/stop.js), sa cargaison toujours à bord : elle n'interrompt pas le tour.
export function tourArrived(state, ship, route, call = false) {
  const c = companyOf(state, ship), v = ship.voyage;
  if (!stuntOpen(c, 'tour') || !route || !v) { if (ship.tour) ship.tour = null; return; }
  const T = ship.tour?.cid === c.id ? ship.tour.stops : [], last = T.at(-1), here = (stops, x) => [...stops, { p: v.to, x: Math.round(x * 10) / 10, ok: call }].slice(-STUNTS.stops);
  if (v.canal || route.canals.some((k) => k !== 'nsr')) ship.tour = { cid: c.id, stops: here([], 0) };
  else {
    const on = last && last.p === v.from && (last.ok || T.length === 1), from = on ? T : [{ p: v.from, x: 0, ok: true }];
    ship.tour = { cid: c.id, stops: here(from, from.at(-1).x + turned(route)) };
  }
}
// La dernière escale où il est revenu après un tour complet (de `stops[i]` à la fin), ou -1.
const loopAt = (stops) => { const e = stops.at(-1); return stops.findIndex((s, i) => i < stops.length - 1 && s.p === e.p && Math.abs(e.x - s.x) > STUNTS.turn); };
// Une cargaison livrée ou vendue à cette escale (contrat, négoce, affaire noire).
export function tourUnload(state, ship, port, notes = null) {
  const c = companyOf(state, ship), T = ship.tour, e = T?.cid === c.id ? T.stops.at(-1) : null;
  if (!e || e.p !== port || !stuntOpen(c, 'tour')) return;
  e.ok = true;
  const i = loopAt(T.stops);
  if (i < 0) return;
  shipLog(state, ship, `Tour du monde sans canal, bouclé à ${portName(port)} : ${T.stops.length - i - 1} escales`);
  achieve(state, c, 'tour', notes);
}
// Le navire le plus avancé : ses escales depuis celle d'où il a le plus tourné, et la part du tour derrière lui.
function tourOf(state, c) {
  let best = { ship: null, stops: [], frac: 0 };
  for (const s of ownShips(state, c.id)) {
    const T = s.tour?.cid === c.id ? s.tour.stops : [], e = T.at(-1);
    T.forEach((a, i) => { const f = Math.min(0.99, Math.abs(e.x - a.x) / 360); if (f > best.frac) best = { ship: s, stops: T.slice(i).map((x) => x.p), frac: f }; });
  }
  return best;
}

// ---------- La bagarre (sim/brawl.js) ----------
export const fightWon = (state, c, notes) => achieve(state, c, 'quai', notes);

/** Un navire de l'ordinateur qui tient un rôle dans un exploit (sim/brains/stunts.js) : il ne se vend pas. */
export const stuntStays = (c, ship) => !!c.stunts && (c.stunts.world?.ship === ship.id || !!c.stunts.plan?.at[ship.id]);

/** Où en est une compagnie : { done (date ou null), frac, … } ; photo : port, n, need ; soleil : seas, n, need ; tour : ship, stops. */
export function stuntState(state, c, k) {
  const done = c.stunts?.done[k] ?? null;
  const now = k === 'photo' ? photoOf(state, c) : k === 'soleil' ? sunOf(state, c) : k === 'tour' ? tourOf(state, c) : { frac: 0 };
  return { ...now, done, frac: done != null ? 1 : Math.min(0.99, now.frac) };
}
/** En quelques mots, pour les conseillers et les survols. */
export function stuntText(state, c, k) {
  const x = stuntState(state, c, k);
  if (x.done != null) return 'fait';
  if (k === 'photo') return x.port ? `${x.n} / ${x.need} à ${portName(x.port)}` : `0 / ${x.need}`;
  if (k === 'soleil') return `${x.n} / ${x.need} mers`;
  if (k === 'tour') return x.ship ? `${pctOf(x.frac)} du tour (${shipById(state, x.ship.id).name})` : 'pas commencé';
  return 'à gagner';
}
