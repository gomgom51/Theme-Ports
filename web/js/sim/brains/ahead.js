// Voir plus loin que le prochain port : ce que vaut chaque port pour un navire, tous les voyages d'après compris. Le calcul
// des nouveaux experts (sim/brains/planner.js, rivaux des niveaux Difficile et Très difficile).
// Avant (sim/brains/base.js options) : un voyage se jugeait seul, son bénéfice divisé par ses jours. Un navire filait donc
// vers un port sans rien à charger pour un voyage un peu mieux payé, et repartait à vide.
// Ici : tous les trajets de négoce du monde (un peu plus de 3 000 : un port qui vend, une marchandise, un port qui achète),
// tous les contrats affichés et tous les voyages à vide, aux prix et aux règles du jour, lus par les fonctions du jeu
// (economy.js, trade.js). La valeur d'un port est ce que rapporte le meilleur départ, plus la valeur du port d'arrivée,
// de moins en moins sûre à mesure que les jours passent (AHEAD.look). Quelques passes suffisent à la stabiliser.
// Rien n'est sauvegardé : ces tables se refont en une ou deux millisecondes.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { GOODS } from '../../data/goods.js';
import { SHIP_TYPES } from '../../data/ships.js';
import * as eco from '../economy.js';
import { HOURS_PER_DAY } from '../util.js';
import { lenderTerms, loanQuote, buyableStock, tenderAt, tenderRoom } from '../trade.js';
import { lowRespect, honestTrade } from '../lowrespect.js';
import { strictRisk } from '../incidents.js';
import { grudgeAt, vendettaOf } from '../dark.js';
import { partnerCut } from '../mafia.js';
import { sanctionRisk } from '../shady.js';
import { closedPort } from '../shadow.js';
import { bannedUntil, hullBanned } from '../pollution.js';
import { isSeasonal, iceOpen } from '../ice.js';
import { shipDwt, realKnots } from '../tech.js';
import { burnMod } from '../equipment.js';
import { feedsGranary } from '../trident/grainprice.js';

const D = HOURS_PER_DAY, N = PORT_IDS.length;
export const IX = Object.fromEntries(PORT_IDS.map((p, i) => [p, i]));
const G_IDS = Object.keys(GOODS), GX = Object.fromEntries(G_IDS.map((g, i) => [g, i])), GN = G_IDS.length;

export const AHEAD = {
  look: 45,      // jours : la confiance dans un prix d'aujourd'hui baisse d'un facteur e tous les 45 jours
  sweeps: 9,     // passes du calcul (au-delà, les valeurs ne bougent presque plus)
  luck: 0.6,     // un contrat vu ailleurs a six chances sur dix d'être encore là à l'arrivée
  wait: 0.4,     // jours perdus à quai par escale, manutention à part
  days: [2, 8, 20, 45], // échéances où le prix de vente attendu est lu (entre deux : en ligne droite)
};

// ---------- La mer : distances et canaux, une table par liste de passages fermés ----------
const seas = new Map();
const CANALS = ['suez', 'panama', 'nsr'];
function seaOf(ctx, closed) {
  const key = [...closed].sort().join(',');
  let S = seas.get(key);
  if (S) return S;
  S = { nm: new Float64Array(N * N).fill(NaN), canals: new Uint8Array(N * N) };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    if (i === j) continue;
    const r = ctx.distanceInfo(PORT_IDS[i], PORT_IDS[j], closed);
    if (!r?.nm) continue;
    S.nm[i * N + j] = r.nm;
    S.canals[i * N + j] = r.canals.reduce((a, c) => a | (1 << CANALS.indexOf(c)), 0);
  }
  seas.set(key, S);
  return S;
}

// ---------- Le marché du jour, partagé par toutes les compagnies ----------
// Les trajets de négoce : relus chaque mois (les grands travaux ouvrent des terminaux, sim/works.js).
function readLanes() {
  const out = [];
  for (let i = 0; i < N; i++) for (const g of Object.keys(PORTS[PORT_IDS[i]].exp)) {
    if (!(PORTS[PORT_IDS[i]].exp[g] > 0) || GOODS[g].future) continue;
    for (let j = 0; j < N; j++) if (j !== i && PORTS[PORT_IDS[j]].imp[g] > 0) out.push({ i, j, g, gx: GX[g] });
  }
  return out;
}
const markets = new WeakMap();
export function marketOf(st) {
  const day = Math.floor(st.t / D), old = markets.get(st);
  if (old?.day === day) return old;
  const keep = old && day - old.laneDay < 30;
  const M = { day, laneDay: keep ? old.laneDay : day, lanes: keep ? old.lanes : readLanes(), rows: keep ? old.rows : {}, buy: new Float64Array(N * GN).fill(-1), sell: new Float64Array(N * GN * AHEAD.days.length).fill(-1), slope: new Float64Array(N * GN) };
  markets.set(st, M);
  return M;
}
// Les trajets qu'un modèle de navire peut faire (la cale, les terminaux des deux ports), et leur cadence de manutention.
export function lanesOf(M, type) {
  return (M.rows[type] ??= M.lanes.flatMap((L) => {
    const hold = eco.holdFor(type, L.g), from = PORT_IDS[L.i], to = PORT_IDS[L.j];
    return hold && eco.portHandles(from, hold) && eco.portHandles(to, hold) ? [{ ...L, hold, from, to, fee: eco.HANDLING_COST[hold] || 0, out: eco.handlingRate(from, hold, 0, type), in: eco.handlingRate(to, hold, 0, type) }] : [];
  }));
}
function buyAt(st, M, i, g) {
  const k = i * GN + GX[g];
  if (M.buy[k] < 0) M.buy[k] = eco.buyPrice(st, PORT_IDS[i], g);
  return M.buy[k];
}
// Le prix de vente attendu d'une petite quantité dans `days` jours, et ce que chaque tonne de plus lui fait perdre.
function sellAt(st, M, j, g, days) {
  const L = AHEAD.days, k = (j * GN + GX[g]) * L.length;
  if (M.sell[k] < 0) {
    if (feedsGranary(st, PORT_IDS[j], g)) return 0; // prix fixe du grenier vide : rien à y gagner, sim/trident/grainplan.js décide d'y aller
    L.forEach((d, n) => { M.sell[k + n] = eco.quoteTradeAt(st, PORT_IDS[j], g, 1, 'sell', d).avg; });
    M.slope[j * GN + GX[g]] = Math.max(0, (M.sell[k + 1] - eco.quoteTradeAt(st, PORT_IDS[j], g, 1001, 'sell', L[1]).avg) / 1000);
  }
  if (days <= L[0]) return M.sell[k];
  for (let n = 1; n < L.length; n++) if (days <= L[n]) return M.sell[k + n - 1] + ((M.sell[k + n] - M.sell[k + n - 1]) * (days - L[n - 1])) / (L[n] - L[n - 1]);
  return M.sell[k + L.length - 1];
}

// ---------- Ce que voit un navire ----------
// Les ports où il peut aller, ce que coûte un jour de mer et une escale : aux règles du jeu, pour cette compagnie.
// x : l'expert (st, ctx, c, brain, virtueCost : ce que vaut pour lui un point de vertu, en dollars).
function viewOf(x, ship) {
  const { st, ctx, c } = x, T = SHIP_TYPES[ship.type], age = eco.ageYears(st, ship);
  const v = realKnots(ship, T.speed), S = seaOf(ctx, ctx.closedCanals(st, ship));
  const E = {
    ship, T, S, v, dwt: shipDwt(ship), day: eco.fixedDayCost(T, c.flag, 'active', age, ship.crew),
    burn: eco.burnPerDay(T, T.speed, age) * burnMod(ship), sea: eco.upkeepPerSeaDay(st, T, age),
    open: new Uint8Array(N), arrive: new Float64Array(N), fuel: new Float64Array(N), gang: new Float64Array(N), emb: new Uint8Array(N),
    canal: [0, 1, 2, 3, 4, 5, 6, 7].map((m) => CANALS.reduce((a, k, n) => a + (m & (1 << n) ? eco.canalFee(T, k) : 0), 0)),
    origin: [], dest: [], cut: lowRespect(c)?.k || 0, stock: new Float64Array(N * GN).fill(-1), sized: new Map(),
  };
  for (let i = 0; i < N; i++) {
    const p = PORT_IDS[i];
    E.open[i] = eco.fitsPort(p, ship) && !strictRisk(ship, p) && !grudgeAt(st, c, p) && !vendettaOf(st, c, p) && !closedPort(c, p)
      && !(bannedUntil(c, PORTS[p].flag) > st.t) && !hullBanned(st, ship, p) && !(isSeasonal(p) && !(iceOpen(st, p, st.t + 10 * D, ship) && iceOpen(st, p, st.t + 30 * D, ship)))
      && !x.brain.portBlocked?.(x, ship, p) ? 1 : 0;
    if (!E.open[i] && p !== ship.port) continue;
    const r = sanctionRisk(st, ship, p);
    E.arrive[i] = eco.shipPortFee(ship, p, st) + (r ? r.odds * (r.fine + x.fineVirtue()) : 0);
    E.fuel[i] = eco.fuelPrice(st, p, ship);
    E.emb[i] = eco.isEmbargoedPort(p) ? 1 : 0;
    E.gang[i] = partnerCut(st, c, p, 1e6) / 1e6;
    const a = lenderTerms(c, p), b = lenderTerms(c, p, true);
    E.origin[i] = a.why ? null : a;
    E.dest[i] = b.why ? null : b;
  }
  return E;
}
// Un trajet sans cargaison : { days, cost } (jours de mer et escale).
function legOf(E, i, j, load = 0) {
  const k = i * N + j, nm = E.S.nm[k];
  if (!(nm > 0)) return null;
  const sea = nm / (24 * E.v), days = sea + load + AHEAD.wait;
  return { days, cost: sea * (E.burn * E.fuel[i] + E.sea) + E.T.idleBurn * (load + AHEAD.wait) * E.fuel[i] + days * E.day + E.arrive[j] + E.canal[E.S.canals[k]] };
}
// Combien charger : la cale pleine en argent comptant si la caisse le peut (own), sinon avec le prêt du négociant le plus
// généreux (celui de l'arrivée ou celui du départ), dans la limite `room` du crédit. { qty, fin, terms, loan } ou null.
function loadOf(E, i, j, unit, max, own, room) {
  const full = max * unit;
  if (own >= full) return { qty: max, fin: null, terms: null, loan: 0 };
  const a = E.dest[j], b = E.origin[i], t = a && (!b || a.ltv - a.rate * 0.06 >= b.ltv - b.rate * 0.06) ? a : b;
  const plain = Math.floor(own / unit / 100) * 100;
  if (!t || room < 200000) return plain > 0 ? { qty: plain, fin: null, terms: null, loan: 0 } : null;
  const cost = Math.min(full, own / Math.max(0.05, 1 - t.ltv), own + room), qty = Math.floor(cost / unit / 100) * 100;
  if (qty <= plain * 1.05) return plain > 0 ? { qty: plain, fin: null, terms: null, loan: 0 } : null;
  return { qty, fin: t === a ? { source: 'dest', dest: PORT_IDS[j] } : { source: 'origin' }, terms: t, loan: Math.min(qty * unit * t.ltv, room) };
}
// Un trajet de négoce (une ligne de lanesOf), chiffré vite, sans arrondir comme le jeu : le choix final repasse par ses devis
// (planner.js exact). money : { own, room, lambda (ce que coûte un dollar bloqué un jour), worth }.
export function laneDeal(x, E, M, L, money) {
  if (!E.open[L.j]) return null;
  const { st, c } = x, k = L.i * GN + L.gx, { from, to, fee } = L;
  if (E.stock[k] < 0) E.stock[k] = buyableStock(st, from, L.g, c);
  const max = Math.min(E.dwt, E.stock[k]);
  if (max < E.dwt * 0.15) return null;
  const unit = (buyAt(st, M, L.i, L.g) + fee) * 1.005, near = sellAt(st, M, L.j, L.g, 2);
  if (Math.max(near, sellAt(st, M, L.j, L.g, AHEAD.days[AHEAD.days.length - 1])) <= unit && !st.tenders?.some((t) => t.port === to && t.good === L.g)) return null; // aucune marge, à aucune date
  const deal = (Q) => (Q && Q.qty >= Math.min(1000, E.dwt * 0.2) ? dealOf(x, E, M, L, money, unit, Q) : null), Q = loadOf(E, L.i, L.j, unit, max, money.own, money.room);
  // Avec un prêt, ou ce que l'argent à soi peut payer : un prêt court coûte cher (core.js LOAN_FEE), le trajet dit lequel gagne.
  const a = deal(Q), b = Q?.fin ? deal(loadOf(E, L.i, L.j, unit, max, money.own, 0)) : null;
  return !a || (b && b.net > a.net) ? b : a;
}
// Le même trajet, pour un chargement donné (loadOf).
function dealOf(x, E, M, L, money, unit, Q) {
  const { st, c } = x, { from, to, fee } = L;
  let big = E.sized.get(Q.qty); // un gros lot va plus vite (economy.js handlingRate)
  if (big === undefined) E.sized.set(Q.qty, big = eco.handlingRate(from, L.hold, Q.qty, E.ship.type) / L.out);
  const load = Math.max(0.25, Q.qty / (L.out * big)) + Math.max(0.25, Q.qty / (L.in * big));
  const leg = legOf(E, L.i, L.j, load);
  if (!leg) return null;
  let sell = Q.qty * (sellAt(st, M, L.j, L.g, leg.days) - M.slope[L.j * GN + L.gx] * Q.qty);
  const t = tenderAt(st, to, L.g, c);
  if (t && st.t + leg.days * D < t.until) { const part = Math.min(Q.qty, tenderRoom(t, E.ship.id)); sell = sell * (1 - part / Q.qty) + part * t.unit; }
  if (E.cut && honestTrade(from, to)) sell *= 1 - E.cut; // mauvaise réputation (sim/lowrespect.js)
  sell -= Q.qty * fee;
  const lent = loanQuote(Q.loan, Q.terms?.rate || 0, leg.days), buy = Q.qty * unit, own = buy - Q.loan, interest = lent.interest + lent.short;
  const margin = sell - buy - interest;
  if (margin <= 0) return null;
  const tainted = (E.emb[L.i] ? buy : 0) + (E.emb[L.j] ? sell : 0);
  const spread = buy * eco.volOf(st, L.g), danger = (spread * spread * leg.days) / (2 * money.worth); // le risque du cours pèse selon la taille de la compagnie
  const profit = margin * (1 - E.gang[L.j]) - leg.cost - danger - (tainted ? x.taxOf(E.ship, tainted) : 0);
  return { kind: 'trade', i: L.i, j: L.j, good: L.g, to, qty: Q.qty, finance: Q.fin, own, buy, days: leg.days, profit, net: profit - money.lambda * own * leg.days };
}

// La valeur de chaque port pour ce navire : { V (dollars, par port), rate (ce qu'il gagne par jour, en moyenne sur ses
// bons ports), need (ce que coûte, en argent à soi, un plein de ses meilleurs trajets) }.
export function worthOfPorts(x, ship, money) {
  const { st, c } = x, E = viewOf(x, ship), M = marketOf(st), edges = [];
  if (money.own > 200000) for (const L of lanesOf(M, ship.type)) {
    if (!E.open[L.i] || x.brain.goodBlocked?.(x, L.g)) continue;
    const d = laneDeal(x, E, M, L, money);
    if (d && d.net > 0) edges.push(d);
  }
  for (const k of st.contracts) {
    const i = IX[k.from], j = IX[k.to];
    if (k.takenBy !== null || k.special || k.charity || !eco.cargoOpen(k, c.id) || !E.open[i] || !E.open[j] || x.brain.goodBlocked?.(x, k.good) || k.qty > E.dwt || (k.minRep || 0) > c.confidence || k.minGen > (ship.gen || 0)) continue;
    const hold = eco.holdFor(ship.type, k.good);
    if (!hold || !eco.portHandles(k.from, hold) || !eco.portHandles(k.to, hold)) continue;
    const leg = legOf(E, i, j, (eco.handlingHours(k.from, hold, k.qty, ship.type) + eco.handlingHours(k.to, hold, k.qty, ship.type)) / D);
    if (!leg || k.deadline - st.t < (leg.days + 4) * D) continue;
    const net = k.pay - leg.cost - (k.embargo ? x.taxOf(ship, k.pay) : 0);
    if (net > 0) edges.push({ kind: 'contract', i, j, days: leg.days, net, luck: AHEAD.luck });
  }
  // Les voyages à vide : seulement vers les ports où quelque chose se charge.
  const loads = [...new Set(edges.map((e) => e.i))], n = edges.length;
  const eI = Int16Array.from(edges, (e) => e.i), eJ = Int16Array.from(edges, (e) => e.j), eNet = Float64Array.from(edges, (e) => e.net);
  const eKeep = Float64Array.from(edges, (e) => Math.exp(-e.days / AHEAD.look)), eLuck = Float64Array.from(edges, (e) => e.luck ?? 1);
  const cost = new Float64Array(N * loads.length).fill(NaN), fades = new Float64Array(N * loads.length);
  for (let i = 0; i < N; i++) if (E.open[i]) loads.forEach((j, q) => {
    const leg = i === j ? null : legOf(E, i, j);
    if (leg) { cost[i * loads.length + q] = leg.cost; fades[i * loads.length + q] = Math.exp(-leg.days / AHEAD.look); }
  });
  let V = new Float64Array(N), W = new Float64Array(N);
  const best = new Int32Array(N), fade = Math.exp(-3 / AHEAD.look), rest = 3 * E.day;
  for (let s = 0; s < AHEAD.sweeps; s++) {
    for (let i = 0; i < N; i++) { W[i] = V[i] * fade - rest; best[i] = -1; } // attendre trois jours sur place
    for (let k = 0; k < n; k++) {
      const i = eI[k], sure = eNet[k] + eKeep[k] * V[eJ[k]], v = eLuck[k] === 1 ? sure : eLuck[k] * sure + (1 - eLuck[k]) * W[i];
      if (v > W[i]) { W[i] = v; best[i] = k; }
    }
    for (let i = 0; i < N; i++) if (E.open[i]) for (let q = 0; q < loads.length; q++) {
      const v = fades[i * loads.length + q] * V[loads[q]] - cost[i * loads.length + q];
      if (v > W[i]) { W[i] = v; best[i] = -1; }
    }
    [V, W] = [W, V];
  }
  const top = loads.map((i) => V[i]).sort((a, b) => b - a), q = top.slice(0, Math.max(1, Math.ceil(top.length / 3)));
  const trades = loads.map((i) => edges[best[i]]).filter((e) => e?.kind === 'trade').sort((a, b) => b.net / b.days - a.net / a.days).slice(0, 12);
  return { V, E, t: st.t, rate: q.length ? q.reduce((a, v) => a + v, 0) / q.length / AHEAD.look : 0, need: trades.length ? trades.reduce((a, e) => a + e.own, 0) / trades.length : 0 };
}
export { legOf, viewOf };
