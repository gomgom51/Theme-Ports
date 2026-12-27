// La même bouteille pour tous (Augustin) : le 1er juin, chaque compagnie reçoit en prêt le même vieux caboteur, au même quai, avec
// la même caisse à bord pour acheter des marchandises (ship.lent, sim/trident/lent.js). Ce qu'il a gagné le 31 août, fuel, droits,
// équipage et réparations déduits, fait le classement ; un voyage pas fini ne compte pas. L'argent reste à la compagnie.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { TRIDENT } from '../../data/trident.js';
import { embargoOn } from '../../data/sanctions.js';
import { servesType } from '../economy.js';
import { book, bookTotal, createShip, lastTrip, removeShip, shipById, shipLog, shipStock, portName } from '../core.js';
import { saleFree } from '../pact.js';
import { isSeasonal } from '../ice.js';
import { tankOf } from '../tech.js';
import { Rng } from '../util.js';
import { alive, draw, live, oneOf } from './kit.js';

const B = TRIDENT.bottle;
export const BOTTLE = {
  id: 'bottle',
  open(state, year, now) {
    const quays = PORT_IDS.filter((p) => PORTS[p].size >= 4 && !isSeasonal(p) && !embargoOn(PORTS[p].flag) && servesType(p, B.type) && Object.keys(PORTS[p].exp).length > 2);
    const port = oneOf(quays, draw(state, year, 'quai')), ship = {};
    for (const c of alive(state)) ship[c.id] = lend(state, c, port, now).id;
    return { port, ship, no: {} }; // no : les compagnies qui ont dit non
  },
  rows: (state, now) => alive(state).filter((c) => now.data.ship[c.id] != null).map((c) => {
    const s = shipById(state, now.data.ship[c.id]), v = s?.owner === c.id ? bottleResult(state, s) : null;
    return { cid: c.id, v, t: null, ok: v > 0, ship: now.data.ship[c.id], gone: v == null };
  }).sort((a, b) => (b.ok - a.ok) || (b.v ?? -Infinity) - (a.v ?? -Infinity) || a.cid - b.cid),
};
// Le même navire pour chacun : même âge, même carnet d'avaries (graine de l'année), équipage neuf, plein fait.
function lend(state, c, port, now) {
  const rng = new Rng((state.seed ^ Math.imul(now.year * 100 + c.id, 6151)) >>> 0);
  const ship = createShip(state, rng, c.id, B.type, { port, age: B.age, condition: B.condition, seed: now.year });
  delete ship.xp;
  ship.fuel = tankOf(ship);
  ship.surveyDue = Math.max(ship.surveyDue, now.end + 1); // aucune visite du chantier pendant l'été
  ship.lent = { by: 'augustin', until: now.end, box: B.box };
  book(state, c, B.box, 'trident');
  shipLog(state, ship, `Prêté par Augustin pour l'été, à ${portName(port)}`);
  return ship;
}
// Ce qu'il a gagné : ses comptes, la marchandise à bord à son prix d'achat, sans les frais d'un voyage pas encore payé.
export function bottleResult(state, ship) {
  const tr = lastTrip(state, ship), going = tr && tr.rev == null && (ship.cargo || ship.dark) && (ship.status === 'sea' || ship.pendingDelivery) ? tr.cost || 0 : 0;
  return Math.round(bookTotal(ship.st?.book || {}) + shipStock(ship) + going);
}
export const bottleShip = (state, cid) => { const id = live(state, 'bottle')?.data.ship[cid], s = id == null ? null : shipById(state, id); return s?.owner === cid ? s : null; };
// « Non merci » : le navire et sa caisse repartent tout de suite.
export function refuseBottle(state, ctx, cid) {
  const s = bottleShip(state, cid);
  if (!s) return { ok: false, msg: 'Aucun navire à rendre.' };
  if (!saleFree(s) || s.dark || s.contraband) return { ok: false, msg: 'Il se rend à quai, les cales vides.' };
  const now = live(state, 'bottle');
  removeShip(state, ctx, s, 'rendu');
  delete now.data.ship[cid]; now.data.no[cid] = true;
  return { ok: true };
}
