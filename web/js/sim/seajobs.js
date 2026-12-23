// Les missions spéciales de l'ordre des mers (choix du propriétaire, 2026-12-22 : « what could we do with the current order of
// the sea gauge, without disrupting the win condition of shadow? I would really like to see being usefull » ; carte « Open
// special jobs »). Hors de l'Équilibre, la jauge ouvre à toutes les compagnies un contrat qui paie plus que d'habitude,
// contre un risque écrit sur sa carte :
//  - sous l'Équilibre, un convoi de danger : les pirates de sa route l'attendent (sim/piracy.js convoyOf) ;
//  - au-dessus, une cargaison d'État : pas de navire au tampon d'embargo (sim/actions.js contractBlock), inspection certaine à
//    l'arrivée (sim/incidents.js stateHolding).
// Elles lisent la jauge et ne la bougent jamais (aucun moveOrder ici), pour que « La flotte fantôme » se gagne comme avant.
// Un contrat comme les autres pour tout le reste (chargeur, retard, encaissement, records), avec `special` : { kind, leg,
// zone } ; une seule mission ouverte à la fois, comptée parmi les opportunités du monde (sim/trade.js OPPS). Les réglages
// sont dans ORDER.jobs (sim/order.js). Pas mesurées : fréquence et fret sont des propositions.
import { PORT_IDS } from '../data/ports.js';
import { GOODS } from '../data/goods.js';
import { SHIP_TYPES } from '../data/ships.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import * as eco from './economy.js';
import { news, portName } from './core.js';
import { clientRel } from './clients.js';
import { ORDER, orderOf, orderBand, jobSide } from './order.js';
import { PIRACY_ZONES, piracyAlong, piracyNow, piracyRisk, guardQuote, boardedCost, convoyOdds } from './piracy.js';
import { stateHolding, detentionWork, detentionFine } from './incidents.js';
import { oppsFull } from './trade.js';
import { fittedContract, reachFrom, loadsAt } from './prospect.js';
import { portClosed } from './hurricanes.js';
import { pctOf } from './format.js';

const D = HOURS_PER_DAY, J = ORDER.jobs;
const TRIES = 60; // tirages au plus pour trouver un contrat qui convient ; sinon, demain

// La mission encore ouverte, ou null.
export const openJob = (state) => state.contracts.find((c) => c.special && c.takenBy === null && c.expires > state.t) || null;
// Ce navire comme s'il avait déjà chargé la mission c : ses risques se calculent avant de signer avec les formules du voyage.
export const withJob = (ship, c) => (c?.special ? { ...ship, cargo: { good: c.good, qty: c.qty, hold: c.hold, contractId: c.id, special: { kind: c.special.kind, zone: c.special.zone, hit: false } } } : ship);
export const jobZone = (c) => PIRACY_ZONES.find((z) => z.id === c.special?.zone) || null;
// La part payée en plus du fret d'habitude (0,5 : moitié plus).
export const jobBonus = (c) => J[c.special.kind].pay - 1;
// « 1 risque sur 3 » : le nombre, pour cette compagnie (« Corsaire » et la chasse des pirates comptent, sim/perks.js).
export const attackIn = (company) => Math.max(1, Math.round(1 / convoyOdds(company)));

// Les navires pour qui la mission est taillée : ceux des joueurs (que la jauge serve à quelqu'un qui la regarde), sinon ceux de
// tout le monde. L'offre reste ouverte à toutes les compagnies, au premier arrivé.
function pool(state) {
  const live = new Map(state.companies.filter((c) => !c.bankrupt).map((c) => [c.id, c]));
  const ships = state.ships.filter((s) => live.has(s.owner) && s.status !== 'laidup' && !s.seized && !s.hijacked);
  const players = ships.filter((s) => live.get(s.owner).human);
  return players.length ? players : ships;
}
function drawJob(state, ctx, rng, kind) {
  const ships = pool(state);
  if (!ships.length) return null;
  for (let i = 0; i < TRIES; i++) {
    const ship = rng.pick(ships), at = ship.port || ship.voyage?.to, T = SHIP_TYPES[ship.type];
    // Un port que ce navire peut rejoindre à temps, une fois sa traversée finie.
    const near = PORT_IDS.filter((p) => eco.fitsPort(p, ship) && loadsAt(p, ship.type) && !eco.isEmbargoedPort(p) && !portClosed(state, p)
      && (p === at ? 0 : ctx.distanceInfo(at, p)?.nm ?? Infinity) / (T.speed * 24) <= J.open[0] / 2);
    if (!near.length) continue;
    const from = rng.pick(near), fits = reachFrom(state, ctx, ship, from);
    const c = fittedContract(state, ctx, rng, ship, from, (to) => !eco.isEmbargoedPort(to) && fits(to));
    if (!c || c.golden || c.urgent || c.ice || c.embargo || c.reservedFor != null || !c.client || clientRel(state, c.client) < J.client) continue;
    const special = { kind, leg: c.deadline - state.t };
    if (kind === 'convoy') {
      // La zone de pirates la plus risquée de sa route, parmi celles d'aujourd'hui.
      const route = ctx.route(c.from, c.to, ctx.closedCanals(state, ship));
      const z = piracyAlong(route, piracyNow(state)).filter((x) => !x.zone.port && x.nm >= J.minNm).sort((a, b) => b.zone.rate * b.nm - a.zone.rate * a.nm)[0];
      if (!z) continue;
      special.zone = z.zone.id;
    }
    c.pay = Math.round((c.pay * J[kind].pay) / 1000) * 1000;
    c.minRep = 0; c.clientRep = 0; // ouverte à tous, quelle que soit la confiance
    c.expires = Math.round(state.t + rng.int(J.open[0], J.open[1]) * D);
    c.special = special;
    return c;
  }
  return null;
}
// Chaque jour (game.js, après le palier du jour) : la prochaine mission. La jauge sort de l'Équilibre : la première vient vite.
export function seaJobsDaily(state, ctx, rng, notes) {
  // Mission encore ouverte : son délai suit la date du jour (signée aujourd'hui, livrée avant…), fixé à la signature.
  for (const c of state.contracts) if (c.special && c.takenBy === null) c.deadline = state.t + c.special.leg;
  const o = state.seaJobs, kind = jobSide(state);
  if (!kind) { o.on = false; return; }
  if (!o.on) { o.on = true; o.next = Math.max(o.next, state.t + rng.int(J.first[0], J.first[1]) * D); }
  const every = J.every[Math.abs(orderBand(orderOf(state)))];
  o.next = Math.min(o.next, state.t + every[1] * D); // un palier plus loin : elles viennent plus souvent
  if (state.t < o.next || openJob(state) || oppsFull(state)) return;
  const c = drawJob(state, ctx, rng, kind);
  if (!c) return;
  o.next = state.t + rng.int(every[0], every[1]) * D;
  state.contracts.push(c);
  const good = GOODS[c.good].name.toLowerCase(), more = pctOf(jobBonus(c)), until = formatDate(c.expires, true);
  const text = kind === 'convoy'
    ? `Convoi de danger : ${good} de ${portName(c.from)} à ${portName(c.to)}, payé ${more} de plus que d'habitude. Des pirates guettent la route. À prendre avant le ${until}.`
    : `Cargaison d'État : ${good} de ${portName(c.from)} à ${portName(c.to)}, payée ${more} de plus que d'habitude. Navire inspecté à coup sûr à l'arrivée. À prendre avant le ${until}.`;
  news(state, text, { kind: 'event', topic: 'opp' });
  for (const co of state.companies) if (co.human && !co.bankrupt) notes.push({ kind: 'seajob', company: co.id, contractId: c.id, text });
}

// ---------- Ce que la mission peut coûter ----------
// Pour ce navire, avant de signer une cargaison d'État : les avaries à réparer avant (holding), et ce que coûterait
// l'immobilisation (bill : amende moyenne et réparations ; hours : sa durée). Les formules du voyage, rien d'estimé à part.
export function stateBill(state, ship, c) {
  const holding = stateHolding(state, withJob({ ...ship, voyage: null }, c)) || [];
  if (!holding.length) return { holding, bill: 0, hours: 0 };
  const W = detentionWork(state, ship, c.to, holding.map((e) => e.id));
  return { holding, bill: detentionFine(ship) + W.cost, hours: W.hours };
}
// Le coût moyen du risque, pour les compagnies de l'ordinateur et le capitaine (sim/ai.js jobOptions) ; des gardes sont pris pour
// un convoi (hireGuards). route : celle du voyage, speed : sa vitesse.
export function jobRiskCost(state, company, ship, c, route, speed) {
  if (!c.special) return 0;
  if (c.special.kind === 'state') return stateBill(state, ship, c).bill;
  const s = withJob(ship, c), P = piracyNow(state, s), r = piracyRisk(s, route, speed, company, 1, P, true);
  if (!r) return 0;
  return r.attack * (1 - r.repel) * boardedCost(state, s) + (guardQuote(route, speed, P)?.price || 0);
}
// Une compagnie de l'ordinateur qui signe un convoi embarque des gardes au départ (payés à l'appareillage, sim/actions.js launch).
export function hireGuards(ship, c) { if (c.special?.kind === 'convoy') ship.guardsNext = true; }
