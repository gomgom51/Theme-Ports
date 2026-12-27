// La même cargaison pour tous (Max) : le 1er juin, chaque compagnie reçoit la même drôle de cargaison, sur le pont du navire
// qu'elle choisit avant le 1er juillet, à côté de sa cargaison. Douze ports l'achètent ; leurs cours bougent chaque lundi, et une
// vente fait baisser celui du port pendant un mois. Elle se vend une fois ; le meilleur prix l'emporte, et l'argent est gardé.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { ODD_CARGO, TRIDENT } from '../../data/trident.js';
import { embargoOn } from '../../data/sanctions.js';
import { book, portName, shipById, shipLog } from '../core.js';
import { money } from '../format.js';
import { HOURS_PER_DAY, dateOf } from '../util.js';
import { isSeasonal } from '../ice.js';
import { alive, allWorth, dayOf, draw, live, rounded, NOT_HERE } from './kit.js';

const D = HOURS_PER_DAY, G = TRIDENT.cargo;
const fail = (msg) => ({ ok: false, msg });
export const CARGO = {
  id: 'cargo',
  open(state, year) {
    const base = Math.max(1e4, rounded(allWorth(state) * G.share, 1e4)), r = (k, p) => draw(state, year, k, p);
    const ports = PORT_IDS.filter((p) => !isSeasonal(p) && !embargoOn(PORTS[p].flag) && PORTS[p].terminals.length > 1).sort((a, b) => r('acheteur', a) - r('acheteur', b)).slice(0, G.ports);
    const used = state.trident.wins.length + year; // une cargaison différente à chaque fois
    // k : le cours de chaque port (1 : normal) ; hit : jusqu'à quand il paie moins, après une vente ; load : la cargaison de chaque
    // compagnie ({ ship, from, t }, from : le port où elle est montée à bord) ; sold : { port, price, t }.
    return { good: ODD_CARGO[used % ODD_CARGO.length], base, k: Object.fromEntries(ports.map((p) => [p, Math.round((G.low + 0.1 + (G.high - G.low - 0.2) * r('cours', p)) * 100) / 100])), was: {}, hit: {}, load: {}, sold: {}, week: 0 };
  },
  // Chaque lundi, les cours bougent. Un navire perdu ou vendu : la cargaison revient, à mettre sur un autre.
  daily(state, now) {
    const X = now.data;
    for (const [cid, l] of Object.entries(X.load)) if (!X.sold[cid] && shipById(state, l.ship)?.owner !== +cid) delete X.load[cid];
    if (dateOf(state.t).getUTCDay() !== 1) return null;
    X.week += 1; X.was = { ...X.k };
    for (const p of Object.keys(X.k)) X.k[p] = Math.round(Math.min(G.high, Math.max(G.low, X.k[p] + (2 * draw(state, now.year, 'lundi', X.week, p) - 1) * G.step)) * 100) / 100;
    return null;
  },
  arrived(state, now, ship) {
    const X = now.data, l = X.load[ship.owner];
    if (l?.ship !== ship.id || X.sold[ship.owner]) return null;
    if (l.from == null) { l.from = ship.port; return { k: 'odd', text: `${X.good} : à bord du ${ship.name}, à ${portName(ship.port)}. À vendre ailleurs.` }; }
    if (ship.errand?.k !== 'sell' || ship.errand.port !== ship.port) return null;
    ship.errand = null;
    const r = sellOdd(state, ship);
    return r.ok ? { k: 'oddSold', text: r.text, good: true, news: r.news } : null;
  },
  // Pendant l'été : les ventes, le meilleur prix d'abord, puis ceux qui portent encore la leur.
  rows: (state, now) => alive(state).map((c) => {
    const S = now.data.sold[c.id], l = now.data.load[c.id];
    return { cid: c.id, v: S?.price ?? null, port: S?.port ?? null, t: S?.t ?? null, ok: !!S, ship: l?.ship ?? null };
  }).sort((a, b) => (b.ok - a.ok) || (b.v ?? 0) - (a.v ?? 0) || (a.t ?? Infinity) - (b.t ?? Infinity) || a.cid - b.cid),
};
// Ce que ce port en donne aujourd'hui (null : il n'en veut pas).
export const oddPrice = (state, now, port) => (now.data.k[port] == null ? null : Math.round((now.data.base * now.data.k[port] * (now.data.hit[port] > state.t ? 1 - G.hit : 1)) / 1000) * 1000);
export const oddLoad = (now, cid) => now?.data.load?.[cid] || null;
// Peut-on la charger sur ce navire ? (null : oui) Jusqu'au 1er juillet ; après, seulement si le navire qui la portait est perdu.
export function loadOddWhy(state, cid, ship) {
  const now = live(state, 'cargo'), l = oddLoad(now, cid);
  if (!now) return 'Aucune cargaison à porter cet été.';
  if (now.data.sold[cid]) return 'Votre cargaison est vendue.';
  if (l?.from != null) return 'Votre cargaison est déjà à bord.';
  if (!ship || ship.owner !== cid) return 'Ce navire n\'est pas à vous.';
  return !l && state.t >= dayOf(now.year, TRIDENT.signBy) && !now.data.had?.[cid] ? 'Il fallait la charger avant le 1er juillet.' : null;
}
export function loadOdd(state, cid, shipId) {
  const ship = shipById(state, shipId), why = loadOddWhy(state, cid, ship);
  if (why) return fail(why);
  const X = live(state, 'cargo').data, from = ship.status === 'sea' ? null : ship.port; // en mer : elle montera à bord à la prochaine escale
  X.load[cid] = { ship: shipId, from, t: state.t };
  (X.had ??= {})[cid] = true;
  return { ok: true, from };
}
export function sellOddWhy(state, cid, port) {
  const now = live(state, 'cargo'), l = oddLoad(now, cid);
  if (!now || now.data.k[port] == null) return NOT_HERE;
  if (now.data.sold[cid]) return 'Votre cargaison est vendue.';
  if (!l) return 'Choisissez d\'abord le navire qui la porte.';
  return l.from === port ? 'Elle a été chargée ici : ce port ne l\'achète pas.' : null;
}
// Le navire est à quai dans un des douze ports : la vente, en une fois.
export function sellOdd(state, ship) {
  const now = live(state, 'cargo'), c = state.companies[ship.owner], why = sellOddWhy(state, c.id, ship.port), X = now?.data;
  if (why) return fail(why);
  if (X.load[c.id].ship !== ship.id || X.load[c.id].from == null) return fail('Cette cargaison n\'est pas à bord de ce navire.');
  const price = oddPrice(state, now, ship.port), port = ship.port;
  X.sold[c.id] = { port, price, t: state.t };
  X.hit[port] = state.t + G.days * D;
  book(state, c, price, 'trident');
  shipLog(state, ship, `Vente à ${portName(port)} pour ${money(price)} : ${X.good}`);
  return { ok: true, price, port, text: `${X.good} : ${money(price)} à ${portName(port)}. L'argent est à vous.`, news: `La même cargaison pour tous : ${c.name} vend la sienne à ${portName(port)} pour ${money(price)}. Le port en offre moins pendant un mois.` };
}
