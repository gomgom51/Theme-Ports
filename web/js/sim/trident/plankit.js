// Ce que partagent les plans de l'ordinateur pour les défis de l'été (minds.js, plans.js, seaplans.js) : ses navires libres, le
// chargement, les jours de mer, le navire (ou les navires) qu'il inscrit, et l'escale en chemin.
import { PORTS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { shipsOf } from '../core.js';
import { haversineNm } from '../routing.js';
import { shipDwt } from '../tech.js';
import { HOURS_PER_DAY as D } from '../util.js';
import { enterCount, enteredShips, enterShip, enterOpen, enterWhy, isEntered } from './enter.js';
import { stopAt, stopBlock, stopQuote } from './stop.js';
import { grudgeAt, vendettaOf } from '../dark.js';
import { strictRisk } from '../incidents.js';

export const usable = (state, c) => shipsOf(state, c.id).filter((s) => !s.seized && !s.hijacked && !s.lent && s.status !== 'laidup');
export const loadOf = (ship, o) => (o.c?.qty ?? o.qty ?? 0) / Math.max(1, shipDwt(ship));
export const daysTo = (ctx, state, ship, port) => { const nm = ctx.distanceInfo(ship.port, port, ctx.closedCanals(state, ship))?.nm; return nm ? nm / (24 * SHIP_TYPES[ship.type].speed) : Infinity; };
// Un bon navire pour beaucoup de voyages : vite, partout (petit tirant d'eau), avec des cales qui prennent de tout.
export const roamer = (s) => { const T = SHIP_TYPES[s.type]; return (T.speed * (1 + 0.35 * T.holds.length)) / (6 + T.draft); };
// Son navire, ou ses navires (TRIDENT_GAMES[jeu].ships), inscrits dès juin ; un navire vendu ou perdu est remplacé jusqu'au 1er juillet.
export function enterBest(state, now, c, fit = roamer) {
  const need = enterCount(now.game) - enteredShips(state, now, c.id).length;
  if (need <= 0 || !enterOpen(state, now)) return;
  for (const s of usable(state, c).filter((x) => !isEntered(now, x) && !enterWhy(state, c.id, x)).sort((a, b) => fit(b) - fit(a)).slice(0, need)) enterShip(state, c.id, s.id);
}

// ---------- S'arrêter en chemin (stop.js) ----------
// Une escale pour un navire déjà en mer, quand ce qu'elle rapporte au défi (gain, en dollars) vaut les jours perdus et ce qu'elle coûte.
// Jamais au prix d'un contrat en retard, comme les détours en mer (seaplans.js). list : [{ ship, port, gain }] ; un jour sur deux, la
// meilleure à vue d'œil se chiffre, et une seule.
const ASIDE = 2500; // milles de détour, à vol d'oiseau, au-delà desquels il n'essaie pas
export function stopOver(state, ctx, c, list, W) {
  if (Math.floor(state.t / D) % 2 !== c.id % 2) return false;
  const nm = (a, b) => haversineNm(a.lon, a.lat, b.lon, b.lat);
  const mine = new Set(shipsOf(state, c.id).flatMap((s) => [s.errand?.port, s.stop?.port])); // un autre de ses navires y va déjà pour le défi
  const risky = (ship, p) => grudgeAt(state, c, p) || (!ship.cargo && vendettaOf(state, c, p)) || strictRisk(ship, p); // un gang l'y attend, ou une amende
  const best = list.filter(({ ship, port, gain }) => gain > 0 && !mine.has(port) && !risky(ship, port) && ship.status === 'sea' && !ship.stop && !ship.errand && !stopBlock(state, ship)).map((x) => {
    const here = ctx.shipPosition(x.ship), to = PORTS[x.ship.voyage.to], at = PORTS[x.port], more = nm(here, at) + nm(at, to) - nm(here, to);
    return { ...x, more, left: x.gain - (more / (24 * x.ship.voyage.speed)) * W.dayWorth(state, c, x.ship) };
  }).filter((x) => x.more < ASIDE && x.left > 0).sort((a, b) => b.left - a.left)[0];
  if (!best) return false;
  const q = stopQuote(state, ctx, best.ship, best.port);
  return !q.error && !q.late && best.gain > q.days * W.dayWorth(state, c, best.ship) + q.cost && stopAt(state, ctx, best.ship.id, best.port).ok;
}
