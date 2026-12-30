// Le grenier vide (Grace) : trois ports d'un même continent manquent de grain. Tout le monde remplit le même grenier avant le
// 31 août. Plein : de la vertu pour tous ceux qui ont aidé, de l'expérience pour les équipages qui ont porté le grain, et le prix à qui a apporté le plus de
// grain. Sinon : rien pour personne, et des pirates autour des trois ports pendant un an (dit dès le 1er juin, règle n° 1).
// Tout grain débarqué dans l'un des trois ports compte, vendu ou livré par contrat, sans condition (choix du propriétaire,
// 2026-12-30 : « it's a game where you need to bring grain in some ports. and when you bring grain in some ports, it doesnt
// count »). Grace en confie aussi, à cale pleine, dans tout port qui en exporte, payé une part du coût (grainOffers).
import { PORTS, PORT_IDS, PORT_REGIONS, FLAGS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { TRIDENT } from '../../data/trident.js';
import { embargoOn } from '../../data/sanctions.js';
import * as eco from '../economy.js';
import { changeVirtue, contractById, shipById, shipLog } from '../core.js';
import { numMax1 } from '../format.js';
import { giveXp } from '../crew.js';
import { HOURS_PER_DAY } from '../util.js';
import { isSeasonal } from '../ice.js';
import { shipDwt } from '../tech.js';
import { alive, byCount, draw, live, oneOf } from './kit.js';

const D = HOURS_PER_DAY, G = TRIDENT.granary, GRAIN = 'cereales';
const CONTINENTS = ['Afrique', 'Asie', 'Amériques']; // là où trois ports peuvent manquer de grain et voir venir des pirates
export const GRAIN_PORTS = PORT_IDS.filter((p) => PORTS[p].exp[GRAIN] > 0 && !isSeasonal(p));

export const GRANARY = {
  id: 'granary',
  open(state, year) {
    const homes = new Set(alive(state).map((c) => c.homePort));
    const fits = (p, rating) => PORTS[p].imp[GRAIN] > 0 && !homes.has(p) && !isSeasonal(p) && !embargoOn(PORTS[p].flag) && FLAGS[PORTS[p].flag].rating <= rating;
    const lands = Object.fromEntries(PORT_REGIONS.filter(([n]) => CONTINENTS.includes(n)).map(([n, subs]) => [n, subs.flatMap(([, list]) => list)]));
    const of = (rating) => CONTINENTS.map((n) => ({ n, list: lands[n].filter((p) => fits(p, rating)) })).filter((x) => x.list.length >= G.ports);
    const land = oneOf(of(G.rating).length ? of(G.rating) : of(100), draw(state, year, 'continent'));
    const ports = land.list.map((p) => ({ p, r: draw(state, year, 'port', p) })).sort((a, b) => a.r - b.r).slice(0, G.ports).map((x) => x.p);
    // L'objectif : tant de fois ce que tous les navires à grain du monde portent en un voyage, aujourd'hui.
    const fleet = state.ships.filter((s) => eco.holdFor(s.type, GRAIN)).reduce((a, s) => a + shipDwt(s), 0);
    return { land: land.n, ports, goal: Math.max(20000, Math.round((fleet * G.goal) / 1000) * 1000), got: 0, full: null, by: {} };
  },
  // by : ce que chaque compagnie a apporté ; ships : ses livraisons par navire, pour l'expérience des équipages (proud).
  unload(state, now, { company, ship, port, qty, good }) {
    if (good !== GRAIN || !now.data.ports.includes(port)) return null;
    const B = (now.data.by[company.id] ??= { ships: {}, qty: 0, t: null });
    B.ships[ship.id] = (B.ships[ship.id] || 0) + 1; B.qty += qty; B.t = state.t;
    now.data.got += qty;
    const filled = now.data.full == null && now.data.got >= now.data.goal;
    if (filled) {
      now.data.full = state.t;
      for (const [cid, X] of Object.entries(now.data.by)) for (const [id, n] of Object.entries(X.ships)) proud(state, shipById(state, +id), +cid, n);
    } else if (now.data.full != null) proud(state, ship, company.id, 1);
    return { k: filled ? 'granaryFull' : 'grain', port, qty: B.qty };
  },
  rows: (state, now) => byCount(alive(state).filter((c) => now.data.by[c.id]).map((c) => {
    const B = now.data.by[c.id];
    return { cid: c.id, v: B.qty, t: B.t, qty: B.qty, ok: now.data.full != null };
  })),
  // Le 31 août : le grenier est plein, ou les pirates arrivent.
  close(state, now) {
    if (now.data.full != null) {
      for (const c of alive(state)) if (now.data.by[c.id]) changeVirtue(c, G.virtue, 'Trident des Sept Mers');
      return;
    }
    const until = state.t + G.pirates * D;
    for (const port of now.data.ports) {
      if (state.sequels.pirates.some((x) => x.port === port)) continue;
      state.sequels.pirates.push({ port, t: state.t, spread: until, until, told: true, by: null }); // told : ils ne gagnent pas la région (sim/sequels.js)
    }
  },
};
// « Des équipages fiers » (choix du propriétaire, 2026-12-28 : un prix de plus pour ceux qui aident, pas de l'argent) : le jour où le
// grenier est plein, chaque voyage déjà fait donne G.xp jours d'expérience à l'équipage du navire, et chaque voyage suivant au
// déchargement. Un navire vendu entre-temps n'a rien : c'est l'équipage de la compagnie qu'on remercie.
function proud(state, ship, cid, trips) {
  if (ship?.owner !== cid) return;
  const got = giveXp(ship, G.xp * trips);
  if (got > 0) shipLog(state, ship, `Le grenier est plein : ${numMax1(got)} jours d'expérience pour l'équipage`);
}

// Vendre ou livrer cette marchandise dans ce port remplit-il le grenier ? (l'écran met 🔱 à côté)
export const feedsGranary = (state, port, good) => good === GRAIN && !!live(state, 'granary')?.data.ports.includes(port);
// Le grain à bord qui ira au grenier : { qty, to }, ou null. to : le port de son contrat, sinon là où il va, ou là où il est.
export function grainAboard(state, now, ship) {
  const c = ship.cargo;
  if (c?.good !== GRAIN) return null;
  const to = c.contractId ? contractById(state, c.contractId)?.to : ship.status === 'sea' ? ship.voyage?.to : ship.plan?.to ?? ship.port;
  return now.data.ports.includes(to) ? { qty: c.qty, to } : null;
}

// Le grain qu'un navire libre peut charger ici pour le grenier : un contrat par port qui manque, à sa cale pleine. Il n'existe
// dans la partie qu'une fois pris (sim/trident/acts.js takeGrain) : aucune quantité à se disputer, chacun charge le sien.
// from : un autre port, pour savoir ce qu'il y trouverait (sim/trident/grainplan.js).
export function grainOffers(state, ctx, ship, from = ship?.port) {
  const now = live(state, 'granary'), hold = ship && eco.holdFor(ship.type, GRAIN);
  if (!now || !hold || !from || !GRAIN_PORTS.includes(from) || !eco.portHandles(from, hold)) return [];
  const T = SHIP_TYPES[ship.type], qty = Math.floor(shipDwt(ship) / 10) * 10, flag = state.companies[ship.owner]?.flag || null;
  return now.data.ports.map((to) => {
    if (to === from || !eco.fitsPort(to, ship) || !eco.portHandles(to, hold)) return null;
    const info = ctx.distanceInfo(from, to, ctx.closedCanals(state, ship));
    if (!info) return null;
    const est = eco.voyageEstimate(state, { typeId: ship.type, flag, from, to, qty, hold, nm: info.nm, canals: info.canals, age: eco.ageYears(state, ship) });
    const leg = Math.round((est.days * 1.3 + 6) * D);
    return {
      id: -1 - now.data.ports.indexOf(to), from, to, good: GRAIN, qty, hold, pay: Math.round((est.total * G.pay) / 1000) * 1000, urgent: false, minRep: 0, client: null,
      regional: false, big: false, minSpeed: 0, embargo: false, ice: false, golden: false, clientRep: 0, reservedFor: null, reservedUntil: 0,
      charity: { name: 'Le grenier vide', rep: 0, t: state.t, leg, share: G.pay, granary: now.year },
      fuelAtStart: Math.round(eco.worldFuelPrice(state)), priceAtStart: state.market.world[GRAIN], nm: Math.round(info.nm),
      deadline: state.t + leg, expires: now.end, takenBy: null, eta: state.t + est.days * D, late: state.t + est.days * D > now.end, speed: T.speed,
    };
  }).filter(Boolean);
}
