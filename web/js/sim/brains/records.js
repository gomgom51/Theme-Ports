// Les records, pour les nouveaux experts qui ne jouent pas la légende (planner.js) : ce qu'un record leur rapporte à eux, et comment
// arrêter celle qui les collectionne. Aux 48 parties du 2026-12-25, la légende gagnait 27 fois, presque toujours sur les mêmes
// places : « Toutes les escales » (deux), « Tout ce qui flotte » et « La flotte complète », des collections qui restent à la première
// qui les complète, et que personne ne lui disputait. Demande du propriétaire (2026-12-25) : « Try to find angles to break legend
// (with potential plays from the others) » ; et le même jour : « Some records could be interesting to have regardless of legend. »
// Trois gestes, avec les règles d'aujourd'hui :
//  - recordWorth : un port nouveau vaut sa part de l'avantage de « Toutes les escales » (plus aucun droit de port), tant qu'on peut
//    encore finir le tour du monde avant les autres ; une famille nouvelle, sa part des navires neufs moins chers (hullWorth). Seulement
//    quand un dollar remis dans la flotte ne rapporte plus beaucoup (later) : payée dès le départ, la course laissait l'ombre et le
//    seul maître à bord deux fois plus pauvres à deux ans (18 parties sur les mêmes graines, 2026-12-25). Petite, la compagnie ne prend
//    un port nouveau que presque gratis (RACE.tie).
//  - raceGain : la légende menace, et une collection lui manque encore : chaque pas qui la complète avant elle est un contre.
//  - contestPick : l'enquête sur le record le plus long à prouver de nouveau, parmi ceux dont elle a besoin (avant : le premier de
//    la liste, souvent prouvé en deux mois).
import { PORT_IDS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { D } from './base.js';
import { RECORDS, RECORD_IDS, HONOURS, hon, recordHolder } from '../honours.js';
import { recordReach, ROAD } from '../closeness.js';
import { shipsOf } from '../core.js';
import { servesType } from '../economy.js';
import { PERKS } from '../perks.js';
import { WAR, PROOF, contestable, contestStops } from '../warroom.js';
import { recordGain, countering } from './counter.js';

export const RACE = {
  years: 2.5,   // ce que vaut un avantage gardé jusqu'à la fin, en années de ce qu'il rapporterait aujourd'hui (l'argent d'après vaut moins, la compagnie grandit)
  gap: 4,       // ports d'avance sur la première des autres : à égalité, une chance sur deux de finir le tour avant elle
  near: 0.7,    // une collection se dispute à la légende quand on en est au moins à cette part de ce qu'elle a fait
  last: 2,      // le dernier port : au plus la moitié de l'avantage
  tie: 0.05,    // à presque égalité, le port nouveau : ce chargement vaut cette part de son bénéfice en plus
  empty: 0.5,   // atteint à vide, un port nouveau vaut la moitié : reste à y faire affaire
};
const fam = (type) => SHIP_TYPES[type].holds[0];
// Ce qu'il reste de la valeur d'un avantage lointain quand un dollar d'aujourd'hui en rapporterait bien plus dans la flotte (planner.js growth).
const later = (x) => 1 - x.growth();
const free = (st, id) => { const h = recordHolder(st, id); return !h || !!st.companies[h.holder]?.bankrupt; };
// Ce que la compagnie a payé en douze mois en droits de port et en navires neufs (relevé chaque mois : planner.js purseMonth).
const yearOf = (x, k) => (x.mind.lines?.reduce((a, l) => a + l[k], 0) || 0) * (12 / Math.max(6, x.mind.lines?.length || 6));
export function noteLines(x) {
  x.mind.lines = [...(x.mind.lines || []), { ports: Math.max(0, -(x.c.lastMonth?.ports || 0)), navires: x.mind.built || 0 }].slice(-12);
  x.mind.built = 0;
}
// La chance de finir le tour du monde avant toutes les autres, d'après les ports déjà faits.
function firstRound(x) {
  const mine = (x.c.portsServed || []).length, best = Math.max(0, ...x.st.companies.filter((r) => r.id !== x.cid && !r.bankrupt).map((r) => (r.portsServed || []).length));
  return 1 / (1 + Math.exp((best - mine) / RACE.gap));
}
// En dollars, ce que vaut un port nouveau (−1 : record pris, ou ports que sa route s'interdit).
export function portWorth(x) {
  const day = Math.floor(x.st.t / (7 * D));
  if (x._portWorth?.day === day) return x._portWorth.v;
  const barred = x.ships[0] ? PORT_IDS.some((p) => x.brain.portBlocked?.(x, x.ships[0], p)) : false;
  const left = PORT_IDS.length - (x.c.portsServed || []).length; // les ports déjà faits ne se paient plus : tout l'avantage repose sur ceux qui restent
  const v = x.brain.kind === 'legend' || barred || x.c.blacklisted || !free(x.st, 'ports') ? -1 : (later(x) * PERKS.portFees * yearOf(x, 'ports') * RACE.years * firstRound(x)) / Math.max(RACE.last, left);
  x._portWorth = { day, v };
  return v;
}
export function recordWorth(x, ship, o) {
  const v = portWorth(x);
  if (v < 0) return 0;
  const done = x.c.portsServed || [], to = done.includes(o.to) || o.to === ship.port ? 0 : 1, n = to + (done.includes(ship.port) ? 0 : 1);
  return o.kind === 'empty' ? v * RACE.empty * to : n * Math.max(v, RACE.tie * Math.max(0, o.net));
}
// Les ports qui manquent et qu'aucun de ses navires ne peut servir (gaz, minerai, faible tirant d'eau) : sans la bonne coque, le tour du
// monde s'arrêtait à deux ports de la fin, pendant près de deux ans dans une partie d'essai du 2026-12-25.
function shut(x) {
  const day = Math.floor(x.st.t / (7 * D));
  if (x._shut?.day !== day) x._shut = { day, v: PORT_IDS.filter((p) => !(x.c.portsServed || []).includes(p) && !x.ships.some((s) => servesType(p, s.type))) };
  return x._shut.v;
}
// Un navire vers ces ports-là, ou d'une famille nouvelle vers « La flotte complète » : sa part de l'avantage, et le pas pris à la
// légende qui menace.
export function hullWorth(x, type) {
  const v = portWorth(x);
  return (v > 0 ? v * shut(x).filter((p) => servesType(p, type)).length : 0) + familyWorth(x, type);
}
function familyWorth(x, type) {
  if (x.brain.kind === 'legend' || !free(x.st, 'familles')) return 0;
  const have = new Set(x.ships.map((s) => fam(s.type)));
  if (have.has(fam(type))) return 0;
  const k = racing(x, 'familles') ? x.worthOfGain((ROAD.legend.chase / 100 / HONOURS.families) * (1 + x.mem.counter.e)) : 0;
  return k + (later(x) * PERKS.newShip * yearOf(x, 'navires') * RACE.years * (have.size / HONOURS.families)) / HONOURS.families;
}
// Une collection que la légende qui menace n'a pas encore, et qu'on peut finir avant elle.
function racing(x, id) {
  const k = x.mem.counter;
  return k?.kind === 'legend' && RECORDS[id].binary && free(x.st, id) && recordReach(x.st, id, x.c) >= RACE.near * recordReach(x.st, id, x.st.companies[k.by]);
}
export function raceGain(x, ship, o) {
  const k = x.mem.counter;
  if (k?.kind !== 'legend' || !countering(x, ship)) return 0;
  const day = Math.floor(x.st.t / D);
  if (x._race?.day !== day) x._race = { day, ids: RECORD_IDS.filter((id) => racing(x, id)) };
  return x._race.ids.reduce((g, id) => g + recordGain(x, ship, o, id), 0) * (1 + k.e);
}
// Les mois qu'il faudrait à cette compagnie pour refaire la preuve d'un record (les preuves : sim/warroom.js PROOF), à son rythme connu.
function proofMonths(st, tg, id, level) {
  const H = hon(tg), n = Math.max(1, shipsOf(st, tg.id).length), need = Math.ceil(PROOF[id] * WAR.mult[level]), life = Math.max(12, st.t / (30 * D));
  const pace = (v) => (2 * Math.max(1, v)) / life; // le rythme d'aujourd'hui : à peu près le double de la moyenne depuis le début
  if (id === 'villes') return need / pace(H.cities);
  if (id === 'glace') return need / pace(H.solid?.ice);
  if (id === 'ponctuel') return need / (0.6 * n);
  if (id === 'coup') return 4 * need;
  if (id === 'familles' || id === 'armada') return need; // le plus lent de ses navires : un vrai voyage par mois
  if (id === 'avenir') return 3 * WAR.mult[level];
  return 1.5 + need / n; // des ports, des marchandises nommés : plusieurs navires y vont à la fois
}
// Le record à contester : le plus long à prouver parmi ceux dont la perte arrête son compte à rebours ; null si aucun ne l'arrête.
export function contestPick(x, tg, level = 1) {
  const rows = contestable(x.st, tg).filter((id) => contestStops(x.st, tg, id)).map((id) => ({ id, m: proofMonths(x.st, tg, id, level) })).sort((a, b) => b.m - a.m);
  return rows[0]?.id ?? null;
}
