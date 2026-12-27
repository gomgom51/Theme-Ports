// Inscrire un navire au défi de l'été, avant le 1er juillet : un seul pour la plupart des jeux, plusieurs pour d'autres
// (TRIDENT_GAMES[jeu].ships). now.data.ship : le numéro du navire de chaque compagnie, ou la liste s'il y en a plusieurs ;
// now.data.seen (saved, days) : ce qu'ils ont fait.
import { TRIDENT, TRIDENT_GAMES } from '../../data/trident.js';
import { ageYears } from '../economy.js';
import { shipById } from '../core.js';
import { dayOf, live } from './kit.js';

const fail = (msg) => ({ ok: false, msg });
export const enterCount = (game) => TRIDENT_GAMES[game]?.ships || 0;
export const enteredIds = (now, cid) => { const v = now?.data.ship?.[cid]; return v == null ? [] : Array.isArray(v) ? v : [v]; };
export const isEntered = (now, ship) => enteredIds(now, ship.owner).includes(ship.id);
export const enteredShips = (state, now, cid) => enteredIds(now, cid).map((id) => shipById(state, id)).filter((s) => s?.owner === cid);
export const enterOpen = (state, now) => state.t < dayOf(now.year, TRIDENT.signBy);
// Ce navire peut-il être inscrit ? (null : oui)
export function enterWhy(state, cid, ship) {
  const now = live(state);
  if (!now || !enterCount(now.game)) return 'Aucun navire à inscrire pour ce défi.';
  if (!enterOpen(state, now)) return 'Il fallait choisir avant le 1er juillet.';
  if (!ship || ship.owner !== cid || ship.lent) return 'Ce navire n\'est pas à vous.';
  if (now.game === 'dance' && ageYears(state, ship) <= TRIDENT.dance.age) return `Il faut un navire de plus de ${TRIDENT.dance.age} ans.`;
  return null;
}
// Changer de navire, ou en retirer un, remet à zéro le compte de la compagnie : on ne passe pas d'un navire bien placé à l'autre.
const fresh = (now, cid) => { for (const k of ['seen', 'saved', 'days']) if (now.data[k]) delete now.data[k][cid]; };
// Inscrire (ou retirer, on = false). Un seul navire : le nouveau prend la place de l'ancien.
export function enterShip(state, cid, shipId, on = true) {
  const ship = shipById(state, shipId), why = enterWhy(state, cid, ship);
  if (why) return fail(why);
  const now = live(state), n = enterCount(now.game), mine = enteredIds(now, cid);
  if (mine.includes(shipId) === on) return { ok: true };
  if (n === 1) {
    if (on) now.data.ship[cid] = shipId; else delete now.data.ship[cid];
    fresh(now, cid);
    return { ok: true };
  }
  const kept = mine.filter((id) => id !== shipId && shipById(state, id)?.owner === cid);
  if (on && kept.length >= n) return fail(`${n} navires au plus : retirez-en un d'abord.`);
  now.data.ship[cid] = on ? [...kept, shipId] : kept;
  if (!on) fresh(now, cid);
  return { ok: true };
}
