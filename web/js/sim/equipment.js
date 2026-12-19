// Équipements des navires : installation au chantier, effets sur la simulation.
import { EQUIPMENT } from '../data/equipment.js';
import { SHIP_TYPES } from '../data/ships.js';
import { PORTS } from '../data/ports.js';
import { book, shipById, companyOf, shipLog, portName } from './core.js';
import { skillDefence, crewFight, crewWire, pointsEarned, xpCap, XP_STEPS } from './crew.js';
import { techBurn, sealedTransponder, stepsUpTo, selfRepairs } from './tech.js';
import { START_YEAR } from './util.js';
import { defectBurn } from './defects.js';
import { money } from './format.js';

const fail = (msg) => ({ ok: false, msg });
export const hasEquip = (ship, id) => !!ship?.equipment?.includes(id);
// Barbelés à bord : ceux de la protection anti-pirates (installée au chantier), ou posés par des combattants (sim/crew.js
// crewWire, niveau 2) ; crewWired : seulement ceux des combattants.
const wireFitted = (ship) => (ship?.equipment || []).some((id) => EQUIPMENT[id]?.wire);
export const crewWired = (ship) => crewWire(ship) && !wireFitted(ship);
export const wired = (ship) => wireFitted(ship) || crewWire(ship);
const WIRE_DEFENCE = 1; // les barbelés des combattants comptent comme ceux de la protection
// Produit des multiplicateurs d'un effet sur tous les équipements installés.
export function equipMod(ship, key) {
  let m = 1;
  for (const id of ship?.equipment || []) m *= EQUIPMENT[id]?.mods?.[key] ?? 1;
  return m;
}
// Consommation × d'un navire : équipements (hélice, rotors), génération ou moteur économique (sim/tech.js), avaries
// (carène sale, injecteurs encrassés, hélice ébréchée : sim/defects.js).
export const burnMod = (ship) => equipMod(ship, 'burn') * techBurn(ship) * defectBurn(ship);
// Équipements d'avenir (EQUIPMENT.from) : l'heure de jeu de leur arrivée, et s'ils existent déjà.
const gearOpensAt = (id) => { const f = EQUIPMENT[id]?.from; if (!f) return 0; const [y, mo, d] = f.split('-').map(Number); return (Date.UTC(y, mo - 1, d) - Date.UTC(START_YEAR, 0, 1)) / 3600e3; };
export const gearOpen = (state, id) => state.t >= gearOpensAt(id);
export const FUTURE_GEAR = Object.keys(EQUIPMENT).filter((id) => EQUIPMENT[id].from);
// Points de défense contre un abordage : équipements, plus un peu pour un équipage aguerri.
export function defence(ship) {
  let d = crewFight(ship) + skillDefence(ship); // l'équipage et ses combattants
  for (const id of ship.equipment || []) d += EQUIPMENT[id]?.defence || 0;
  if (crewWired(ship)) d += WIRE_DEFENCE; // barbelés posés par les combattants
  return d;
}
export const hasCitadel = (ship) => (ship.equipment || []).some((id) => EQUIPMENT[id]?.citadel);
export function equipPrice(ship, id) { return Math.round(EQUIPMENT[id].price(SHIP_TYPES[ship.type]) / 1000) * 1000; }
export function canEquip(ship, id) {
  const E = EQUIPMENT[id];
  if (!E) return false;
  if (id === 'brouilleur' && sealedTransponder(ship)) return false; // transpondeur scellé (sim/tech.js)
  if (id === 'rotors' && stepsUpTo(ship.gen || 0).some((s) => s.id === 'voiles')) return false; // voiles rigides d'origine
  if (E.selfRepair && selfRepairs(ship)) return false; // nanomachines d'origine (2033 et après)
  if (!E.holds) return true;
  return SHIP_TYPES[ship.type].holds.some((h) => E.holds.includes(h));
}

// File du chantier : pendant une installation, d'autres équipements s'ajoutent à la suite (payés tout de
// suite, posés l'un après l'autre). Le navire ne s'arrête qu'une fois, quand le dernier est posé.
// `ship.refit` : [{ id, start, until, price }], vidé à la fin des travaux.
export const refitQueue = (state, ship) => (ship?.busyWhat === 'installation' ? (ship.refit || []).filter((r) => r.until > state.t) : []);
// Pourquoi « Installer » est indisponible (null s'il est possible) : dit sur le bouton, jamais grisé sans raison.
export function installBlock(state, ship, id) {
  const P = PORTS[ship.port];
  if (ship.status !== 'port') return 'En mer : à installer au prochain port avec un chantier.';
  if (!P?.repair) return `Pas de chantier à ${portName(ship.port)} : il faut un port avec chantier naval.`;
  if (ship.busyWhat && ship.busyWhat !== 'installation') return `Le navire est occupé (${ship.busyWhat}) : possible dès qu'il sera libre.`;
  if (hasEquip(ship, id)) return 'Déjà installé.';
  if (!gearOpen(state, id)) return 'Pas encore inventé.';
  if (!canEquip(ship, id)) return 'Inutile sur ce type de navire.';
  const price = equipPrice(ship, id);
  if (price > companyOf(state, ship).cash) return `Il faut ${money(price)} en caisse.`;
  return null;
}
export function installEquipment(state, shipId, id) {
  const ship = shipById(state, shipId);
  const E = EQUIPMENT[id];
  if (!ship || !E) return fail('Équipement inconnu.');
  const why = installBlock(state, ship, id);
  if (why) return fail(why);
  const company = companyOf(state, ship);
  const price = equipPrice(ship, id);
  book(state, company, -price, 'reparations', ship);
  (ship.equipment ??= []).push(id);
  const queued = ship.busyWhat === 'installation';
  if (!queued || !ship.refit) ship.refit = []; // (installation d'une ancienne sauvegarde : pas de file connue)
  const start = queued ? Math.max(state.t, ship.busyUntil) : state.t;
  ship.refit.push({ id, start, until: start + E.hours, price });
  ship.busyWhat = 'installation';
  ship.busyUntil = start + E.hours;
  shipLog(state, ship, queued ? `Installation ajoutée à la file du chantier : ${E.name.toLowerCase()}` : `Installation : ${E.name.toLowerCase()}`);
  return { ok: true, price, queued };
}
// Ce qui empêche de retirer un équipement : l'IA de bord, dès que l'équipage a gagné un point qu'elle seule permet.
export const removeBlock = (ship, id) => (EQUIPMENT[id]?.steps && pointsEarned(ship) > XP_STEPS.length ? 'L\'équipage s\'appuie sur elle : il perdrait les points qu\'elle lui permet.' : null);
export function removeEquipment(state, shipId, id) {
  const ship = shipById(state, shipId);
  if (!ship || !hasEquip(ship, id)) return fail('Rien à retirer.');
  if (ship.status === 'sea') return fail('Impossible en mer.');
  const block = removeBlock(ship, id);
  if (block) return fail(block);
  // Encore dans la file, pas commencé : annulé et remboursé, les suivants avancent d'autant.
  const q = refitQueue(state, ship), k = q.findIndex((r) => r.id === id && r.start > state.t);
  if (k >= 0) {
    const r = q[k], hours = r.until - r.start;
    book(state, companyOf(state, ship), r.price, 'reparations', ship);
    ship.refit = ship.refit.filter((x) => x !== r);
    for (const x of ship.refit) if (x.start >= r.until) { x.start -= hours; x.until -= hours; }
    ship.busyUntil -= hours;
    ship.equipment = ship.equipment.filter((x) => x !== id);
    shipLog(state, ship, `Installation annulée et remboursée : ${EQUIPMENT[id].name.toLowerCase()}`);
    return { ok: true, refunded: r.price };
  }
  // En cours de pose : retiré sans remboursement, mais le chantier s'arrête là pour lui.
  const cur = q.find((r) => r.id === id && r.start <= state.t);
  if (cur) {
    const left = cur.until - state.t;
    ship.refit = ship.refit.filter((x) => x !== cur);
    for (const x of ship.refit) if (x.start >= cur.until) { x.start -= left; x.until -= left; }
    ship.busyUntil -= left;
  }
  ship.equipment = ship.equipment.filter((x) => x !== id);
  ship.xp = Math.min(ship.xp || 0, xpCap(ship)); // l'avance vers un palier qu'elle ouvrait s'en va avec elle
  shipLog(state, ship, `Retiré : ${EQUIPMENT[id].name.toLowerCase()}`);
  return { ok: true };
}
