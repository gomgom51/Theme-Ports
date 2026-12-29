// L'appel (Grace) : chaque compagnie inscrit un navire de secours (enter.js). Neuf appels dans l'été, près d'une vraie tempête : tant
// de personnes, tant de jours. Le navire quitte sa route pour y passer (sim/waypoints.js), puis reprend la sienne. Le premier arrivé n'a
// la place que d'une chose : l'équipage (c'est ce qui compte pour gagner) ou la cargaison (de l'argent, tout de suite ; les
// garde-côtes ramènent alors l'équipage, et personne ne marque). Si personne n'arrive à temps, les garde-côtes le ramènent aussi.
import { TRIDENT } from '../../data/trident.js';
import { book, news, shipById, shipLog } from '../core.js';
import { haversineNm, pointAlong } from '../routing.js';
import { money } from '../format.js';
import { allWorth, alive, byCount, draw, rounded } from './kit.js';
import { enteredIds } from './enter.js';

const C = TRIDENT.call, D = 24;
// Le point d'un appel : en mer, près de la tempête, d'où l'on peut partir vers un port.
const seaPoint = (ctx, ship) => { const r = ship.voyage && ctx.shipRoute(ship); return r ? pointAlong(r, ship.voyage.progress) : null; };
function placeNear(state, ctx, year, n, late) {
  const R = ctx.router, open = (lon, lat) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => !R.land[R.cellOf(lon + a, lat + b)]);
  // Là où passe du monde : la tempête qui a le plus de navires en mer autour d'elle. Une mer vide attend quelques jours une autre tempête.
  const sea = state.ships.filter((s) => s.status === 'sea').map((s) => seaPoint(ctx, s)).filter(Boolean);
  const storms = state.storms.filter((s) => Math.abs(s.lat) <= C.lat && s.until > state.t + D).map((s) => ({ s, near: sea.filter((p) => haversineNm(p.lon, p.lat, s.lon, s.lat) < C.around).length })).filter((x) => x.near >= (late > 5 ? 1 : 3)).sort((a, b) => b.near - a.near || a.s.id - b.s.id);
  for (const { s } of storms) for (let i = 0; i < 12; i++) {
    const a = draw(state, year, 'cap', n, i) * Math.PI * 2, d = (s.radius + 60) * (0.5 + 0.6 * draw(state, year, 'loin', n, i)) / 60;
    const lat = s.lat + Math.sin(a) * d, lon = ((s.lon + (Math.cos(a) * d) / Math.max(0.3, Math.cos((lat * Math.PI) / 180)) + 540) % 360 + 360) % 360 - 180;
    if (Math.abs(lat) <= C.lat && open(lon, lat) && R.wayFrom({ lon, lat }, { lon: -30, lat: 30 }, [])) return { lon: Math.round(lon * 100) / 100, lat: Math.round(lat * 100) / 100, storm: s.name };
  }
  return null;
}
const toAll = (text) => ({ text, news: text }); // dit au joueur et écrit dans le journal
const between = ([a, b], r) => Math.round(a + (b - a) * r);
export const CALL = {
  id: 'call',
  open: () => ({ ship: {}, calls: [], saved: {} }), // saved : { cid: { n (personnes), t, cash } }
  daily(state, now, ctx) {
    const X = now.data, out = [];
    for (const c of X.calls) if (openCall(c) && state.t >= c.until) { c.over = true; out.push({ k: 'callOver', quiet: true, ...toAll(`L'appel numéro ${c.n} : les garde-côtes ont ramené tout le monde.`) }); }
    for (const c of X.calls) if ((c.ask != null || c.wait) && state.t >= c.by + C.think * D) rescueChoice(state, c.cid, c.id, 'crew'); // sans réponse : l'équipage
    const n = X.calls.length + 1;
    const due = now.t0 + (C.first + (n - 1) * C.every) * D;
    if (n > C.calls || state.t < due) return out;
    const at = placeNear(state, ctx, now.year, n, (state.t - due) / D);
    if (!at) return out; // pas de tempête aujourd'hui : demain
    const people = between(C.people, draw(state, now.year, 'monde', n)), days = between(C.days, draw(state, now.year, 'jours', n));
    X.calls.push({ id: `appel-${n}`, n, ...at, people, cash: Math.max(5e4, rounded(allWorth(state) * C.share, 1e4)), t: state.t, until: Math.min(now.end, state.t + days * D), cid: null, by: null, ship: null, ask: null, how: null, over: false });
    out.push({ k: 'call', call: n, ...toAll(`Un appel au secours : ${people} personnes sur un cargo désemparé, près d'une tempête. Elles tiendront ${days} jours.`) });
    return out;
  },
  passed(state, now, ship, spot) {
    const c = now.data.calls.find((x) => x.id === spot.id), company = state.companies[ship.owner];
    if (!c || !enteredIds(now, ship.owner).includes(ship.id)) return null;
    if (!openCall(c) || (spot.off || 0) > C.miss) return { k: 'callLate', text: c.cid != null ? `Le ${ship.name} arrive trop tard : ${state.companies[c.cid].name} était là avant.` : `Le ${ship.name} arrive trop tard : les garde-côtes sont passés.`, warn: true };
    c.cid = company.id; c.by = state.t; c.ship = ship.id;
    shipLog(state, ship, `Premier arrivé à l'appel numéro ${c.n}`);
    if (!company.human) { c.ask = null; c.wait = true; return null; } // l'ordinateur choisit tout de suite (minds.js)
    c.ask = company.id;
    return { k: 'rescue', call: c.id, text: `Le ${ship.name} est le premier sur place. L'équipage, ou la cargaison ?`, good: true };
  },
  // Fin de l'été : un choix jamais fait, et les appels encore ouverts.
  last(state, now) {
    for (const c of now.data.calls) { if (c.ask != null || c.wait) rescueChoice(state, c.cid, c.id, 'crew'); if (openCall(c)) c.over = true; }
  },
  rows: (state, now) => byCount(alive(state).filter((c) => enteredIds(now, c.id).length || now.data.saved[c.id]).map((c) => ({ cid: c.id, v: now.data.saved[c.id]?.n || 0, cash: now.data.saved[c.id]?.cash || 0, t: now.data.saved[c.id]?.t ?? null, ok: !!now.data.saved[c.id]?.n }))),
};
export const openCall = (c) => c.cid == null && !c.over;
export const openCalls = (now) => (now?.data.calls || []).filter(openCall);
// Une décision attend cette compagnie : l'appel où son navire est arrivé le premier.
export const rescueAsked = (now, cid) => (now?.game === 'call' ? now.data.calls.find((c) => c.ask === cid) : null) || null;
// how : 'crew' (les personnes sauvées comptent), 'cargo' (la cargaison se vend sur place).
export function rescueChoice(state, cid, id, how) {
  const now = state.trident?.now, c = now?.game === 'call' && now.data.calls.find((x) => x.id === id);
  if (!c || c.cid !== cid || c.how) return { ok: false, msg: 'Cet appel est déjà réglé.' };
  const S = (now.data.saved[cid] ??= { n: 0, t: null, cash: 0 }), co = state.companies[cid], ship = shipById(state, c.ship);
  c.ask = null; c.wait = false; c.how = how;
  if (how === 'crew') { S.n += c.people; S.t = state.t; }
  else { S.cash += c.cash; book(state, co, c.cash, 'trident', ship || undefined); }
  news(state, how === 'crew' ? `${co.name} ramène ${c.people} personnes à bord de son navire de secours.` : `${co.name} prend la cargaison (${money(c.cash)}). Les garde-côtes ramènent l'équipage.`, { company: cid, kind: 'event' });
  return { ok: true, people: how === 'crew' ? c.people : 0, cash: how === 'crew' ? 0 : c.cash };
}
// Le navire arrivé le premier à cet appel.
export const callOf = (state, c) => shipById(state, c.ship);
