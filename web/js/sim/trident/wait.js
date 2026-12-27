// Un jeu de l'hôte de passage : un petit port, et une nuit entre le 10 juillet et le 10 août que personne ne connaît. De tous les
// navires qui y sont alors à quai, cales vides, celui qui attend depuis le plus longtemps l'emporte. Un par compagnie : celui
// qui attend le plus. Chacun de ceux-là repart avec une caisse (state.trident.boxes, sim/far.js) : ensemble, TRIDENT.guest.share de
// ce que valent toutes les compagnies. Un navire repart quand il veut ; attendre ne se dit qu'en regardant le port.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { say } from '../../data/guest.js';
import { TRIDENT } from '../../data/trident.js';
import { embargoOn } from '../../data/sanctions.js';
import { hasCargo, portName, shipById } from '../core.js';
import { HOURS_PER_DAY } from '../util.js';
import { isSeasonal } from '../ice.js';
import { alive, allWorth, dayOf, draw, harbourOwner, live, oneOf, rounded } from './kit.js';

const G = TRIDENT.guest;
const quiet = (state) => { const homes = new Set(alive(state).map((c) => c.homePort)); return PORT_IDS.filter((p) => PORTS[p].size <= G.size && !isSeasonal(p) && !embargoOn(PORTS[p].flag) && !homes.has(p) && !harbourOwner(state, p)); };
const waits = (now, s) => s.status === 'port' && s.port === now.data.port && !s.lent && !hasCargo(s) && !s.seized;
// Les navires qui attendent, un par compagnie, le plus ancien d'abord : { ship, cid, since }.
export function waiting(state, now) {
  const all = Object.entries(now.data.since).map(([id, since]) => ({ ship: shipById(state, +id), since })).filter((x) => x.ship && waits(now, x.ship)).sort((a, b) => a.since - b.since || a.ship.id - b.ship.id);
  return all.filter((x, i) => all.findIndex((y) => y.ship.owner === x.ship.owner) === i).map((x) => ({ ship: x.ship.id, name: x.ship.name, cid: x.ship.owner, since: x.since }));
}
export const waitPort = (state) => { const now = live(state, 'wait'); return now && !now.data.light ? now.data.port : null; };
export const WAIT = {
  id: 'wait',
  fits: (state) => quiet(state).length > 0,
  open: (state, year) => ({ port: oneOf(quiet(state), draw(state, year, 'quai')), at: dayOf(year, G.open) + Math.floor(draw(state, year, 'nuit') * G.nights) * HOURS_PER_DAY, since: {}, light: null }),
  daily(state, now) {
    const X = now.data;
    if (X.light) return null;
    const here = new Set(state.ships.filter((s) => waits(now, s)).map((s) => String(s.id)));
    for (const id of here) X.since[id] ??= state.t;
    for (const id of Object.keys(X.since)) if (!here.has(id)) delete X.since[id];
    if (state.t < X.at) return null;
    const list = waiting(state, now), v = list.length ? Math.max(1e5, rounded((allWorth(state) * G.share) / list.length)) : 0;
    X.light = { t: state.t, list: list.map((x) => ({ ...x, v })) };
    for (const x of list) state.trident.boxes.push({ ship: x.ship, cid: x.cid, v, name: x.name });
    return [{ news: say('lightNews', portName(X.port)) }, ...list.map((x) => ({ k: 'light', only: x.cid, shipId: x.ship, port: X.port, good: true, text: say('lightShip', portName(X.port), x.name) }))];
  },
  rows: (state, now) => (now.data.light?.list || (now.closed ? [] : waiting(state, now))).filter((x) => !state.companies[x.cid].bankrupt).map((x) => ({ cid: x.cid, v: -x.since, t: x.since, days: Math.floor(((now.data.light?.t ?? state.t) - x.since) / HOURS_PER_DAY), ok: !!now.data.light, ship: x.ship, name: x.name })),
};
