// Un mouillage hors des listes (data/ports.js FAR_IDS), au plus un par partie, au nom de la compagnie qui l'a reçu (doc 19) :
// state.trident.far = { id, cid (à qui il est), cid0 (le nom qu'il porte), name, year }. Il existe dès ce jour-là pour la carte et le
// choix d'une destination (sim/works.js, MAP_IDS). Seuls y entrent les navires de cette compagnie, et ceux qui ont une caisse à y
// vendre (state.trident.boxes : [{ ship, cid, v }]). Carburant au tiers de moins que le port le moins cher (economy.js fuelPrice),
// chantier complet, ni droits ni contrôle d'aucune sorte (game.js arrive), rien à charger. Rachetée, une compagnie le laisse à
// celle qui la reprend ; en faillite, il reste sur la carte sans que personne y entre, sauf pour vendre une caisse.
import { FAR_IDS } from '../data/ports.js';
import { GOODS } from '../data/goods.js';
import { say } from '../data/guest.js';
import { book, shipById, shipLog, shipsOf } from './core.js';
import { money } from './format.js';
import { syncWorks } from './works.js';

export const farOf = (state) => state.trident?.far || null;
export const boxOf = (state, ship) => (state.trident?.boxes || []).find((b) => b.ship === ship.id) || null;
// Ce navire peut-il entrer dans ce mouillage ?
export function farOpen(state, ship, port) {
  const F = farOf(state);
  return F?.id === port && ((F.cid === ship.owner && !state.companies[F.cid].bankrupt) || !!boxOf(state, ship));
}

// Le pays de chaque mouillage : [ouest, est, sud, nord] ; un ouest plus grand que l'est passe la ligne de date.
const SEAS = { large_1: [150, -80, -50, 50], large_2: [-50, 12, -45, 2], large_3: [45, 105, -45, 4] };
const within = ([w, e, s, n], lon, lat) => { const x = ((lon + 540) % 360) - 180; return lat > s && lat < n && (w < e ? x > w && x < e : x > w || x < e); };
// Lequel : la mer que les derniers voyages de ses navires ont le plus traversée (à égalité, la première).
function busiestSea(state, ctx, cid) {
  const miles = Object.fromEntries(FAR_IDS.map((id) => [id, 0]));
  for (const s of shipsOf(state, cid)) for (const t of s.st?.trips || []) {
    const r = t.from !== t.to && ctx.route(t.from, t.to);
    if (r) for (let i = 1; i < r.points.length; i++) for (const id of FAR_IDS) if (within(SEAS[id], (r.points[i - 1][0] + r.points[i][0]) / 2, (r.points[i - 1][1] + r.points[i][1]) / 2)) miles[id] += r.cum[i] - r.cum[i - 1];
  }
  return FAR_IDS.reduce((a, id) => (miles[id] > miles[a] ? id : a));
}
// Il apparaît, au nom de cette compagnie.
export function openFar(state, ctx, cid, year) {
  const id = busiestSea(state, ctx, cid);
  state.trident.far = { id, cid, cid0: cid, name: say('isle', state.companies[cid].name), year };
  farMarket(state);
  syncWorks(state);
  return state.trident.far;
}
// Un marché vide : personne n'y achète ni n'y vend, mais les calculs de prix y trouvent leurs cases.
export function farMarket(state) {
  const F = farOf(state);
  if (F) state.ports[F.id] ??= Object.fromEntries(Object.keys(GOODS).map((g) => [g, { ou: 0, imp: 0, stock: 0 }]));
}

// Un navire y arrive (game.js) : sa caisse trouve preneur. Rend ce qui se dit à la compagnie, ou null.
export function farArrival(state, ship) {
  const b = boxOf(state, ship);
  if (!b) return null;
  state.trident.boxes = state.trident.boxes.filter((x) => x !== b);
  book(state, state.companies[ship.owner], b.v, 'trident', ship);
  shipLog(state, ship, say('boxLog', money(b.v)));
  return say('boxSold', ship.name, money(b.v));
}
// Une caisse ne quitte pas sa compagnie : son navire vendu ou perdu, elle est sur le pont d'un autre. told(compagnie, texte).
export function boxesDaily(state, told) {
  for (const b of state.trident.boxes || []) {
    const s = shipById(state, b.ship), c = state.companies[b.cid];
    if (s) b.name = s.name;
    if (s?.owner === b.cid && !s.lent) continue;
    if (c.bankrupt) { b.gone = true; continue; }
    const free = shipsOf(state, b.cid).filter((x) => !x.lent && !boxOf(state, x)).sort((x, y) => (x.status !== 'port') - (y.status !== 'port') || x.id - y.id)[0];
    if (!free) continue; // plus un navire : elle attend le prochain
    told(c, say('boxMoved', b.name, free.name), free);
    b.ship = free.id; b.name = free.name;
  }
  if (state.trident.boxes?.some((b) => b.gone)) state.trident.boxes = state.trident.boxes.filter((b) => !b.gone);
}
// Une compagnie rachetée laisse à celle qui la reprend le mouillage à son nom et ses caisses (sim/takeover.js).
export function passFar(state, from, to) {
  const F = farOf(state);
  if (F?.cid === from) F.cid = to;
  for (const b of state.trident?.boxes || []) if (b.cid === from) b.cid = to;
}
