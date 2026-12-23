// Pollution : une cargaison dangereuse qui se déverse en mer (naufrage, échouement,
// abordage, voie d'eau) coûte un nettoyage, surtout près des côtes.
// L'assurance paie pour un navire en état de naviguer ; sinon l'armateur paie.
// Côtes fragiles (PORTS.fragile) : une marée noire à l'approche d'un de ces ports coûte bien plus cher, en argent
// et en vertu ; la ville ferme alors son port aux pétroliers sans coque renforcée du pollueur (lui seul : choix du
// propriétaire, 2026-12-01), et le pays du port ferme les siens un an à un pollueur négligent (navire inapte).
// Récifs de corail (data/reefs.js, 2026-12-23) : le même prix qu'une côte fragile, sans port fermé, et le récif blanchit.
import { GOODS } from '../data/goods.js';
import { SHIP_TYPES } from '../data/ships.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { book, news, changeVirtue, costStat, shipsOf } from './core.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { coverage } from './insurance.js';
import { equipMod, hasEquip } from './equipment.js';
import { onSpill } from './honours.js';
import { money, num } from './format.js';
import { reefAt, reefName, hurtReef } from './reefs.js';
import { REEF } from '../data/reefs.js';

export const CLEANUP_RATE = 600;    // $ par tonne de « pollution équivalent brut »
export const OPEN_SEA_FACTOR = 0.15; // déversement au large, loin des côtes
export const COAST_FACTOR = 0.6;     // déversement près d'une côte (à l'approche ou au départ d'un port)
export const BAN_DAYS = 365;         // pollueur négligent : le pays lui ferme ses ports
export const FUEL_POLLUTION = 1;     // fuel lourd des soutes : aussi tenace que le brut
// Côte fragile : nettoyage × factor, vertu −virtue (au lieu de −2 à −20 selon la facture), et la ville ferme son
// port aux pétroliers sans coque renforcée du pollueur pendant banDays (les navires déjà en route et les contrats
// signés passent).
export const FRAGILE = { factor: 3, virtue: 30, banDays: 365 };

export const isFragile = (port) => !!PORTS[port]?.fragile;
// Navires visés par la fermeture : citernes à pétrole ou à produits chimiques sans coque renforcée.
export const hullBanShip = (ship) => SHIP_TYPES[ship.type].holds.some((h) => h === 'liquide' || h === 'chimique') && !hasEquip(ship, 'double_coque');
// Fin de la fermeture d'un port aux pétroliers sans coque renforcée d'une compagnie (company.hullBans, port → date ;
// 0 ou date passée : aucune). Seule la compagnie fautive est visée (choix du propriétaire, 2026-12-01).
export const hullBanUntil = (company, port) => company?.hullBans?.[port] || 0;
export const hullBanned = (state, ship, port) => hullBanUntil(state.companies[ship.owner], port) > state.t && hullBanShip(ship);
// La ville d'une côte fragile ferme son port aux pétroliers sans coque renforcée du pollueur (prolongée si déjà fermé).
export function startHullBan(state, company, port) {
  const until = state.t + FRAGILE.banDays * HOURS_PER_DAY;
  company.hullBans[port] = Math.max(hullBanUntil(company, port), until);
  return company.hullBans[port];
}
// Fin des fermetures : la nouvelle passe dans le journal.
export function endHullBans(state) {
  for (const c of state.companies) {
    for (const [port, until] of Object.entries(c.hullBans)) {
      if (until > state.t) continue;
      delete c.hullBans[port];
      if (!c.bankrupt) news(state, `${PORTS[port].name} rouvre son port aux pétroliers sans coque renforcée de ${c.name}.`, { company: c.id });
    }
  }
}

// Gravité d'une cargaison (équivalent brut, en tonnes) si elle se déverse entièrement.
export function cargoPollution(cargo) {
  if (!cargo) return 0;
  return cargo.qty * (GOODS[cargo.good].pollution || 0);
}
export const isPolluting = (good) => (GOODS[good]?.pollution || 0) >= 0.2;

// Ce que coûterait un déversement, et qui le paierait.
export function spillCost(ship, pollutionT, factor, startCond, company) {
  const liability = pollutionT * CLEANUP_RATE * factor;
  const cov = coverage(company, startCond);
  const insured = cov.pi;
  const T = SHIP_TYPES[ship.type];
  // Navire en état : l'assurance paie, il reste une franchise. Sinon, l'armateur paie
  // jusqu'à la limite de responsabilité (liée à la jauge du navire).
  const due = insured ? Math.min(liability, Math.max(100000, Math.min(5e6, liability * 0.05))) : Math.min(liability, 1500 * T.gt * Math.max(1, factor));
  return { liability, insured, seaworthy: cov.seaworthy, due };
}

// Pire cas d'un voyage (affiché avant le départ) : naufrage à l'approche du port le plus fragile du trajet.
// reefs : les récifs que sa route traverse (sim/reefs.js reefsOn).
export function worstCase(ship, from, to, startCond = ship.condition, company = null, reefs = []) {
  const fragile = [from, to].find(isFragile) || null;
  const factor = fragile || reefs.length ? FRAGILE.factor : COAST_FACTOR;
  const pollutionT = cargoPollution(ship.cargo) * equipMod(ship, 'spill') + ship.fuel * FUEL_POLLUTION;
  return { fragile, reefs, factor, pollutionT, ...spillCost(ship, pollutionT, factor, startCond, company) };
}

// Déversement réel : share = part de la cargaison perdue (1 au naufrage) ; coastPort = port dont le navire est
// proche (départ ou arrivée, à moins de NEAR_COAST_NM), null au large.
export function spill(state, ship, company, pos, share, { sinking = false, coastPort = null, notes = null, note = null } = {}) {
  const cargoT = cargoPollution(ship.cargo) * share * equipMod(ship, 'spill'); // coque renforcée : moins de déversement
  const fuelT = sinking ? ship.fuel * 0.8 * FUEL_POLLUTION : 0;
  const pollutionT = cargoT + fuelT;
  if (pollutionT < 50) return null;
  const fragile = isFragile(coastPort) ? coastPort : null;
  const reef = reefAt(pos.lon, pos.lat);
  const factor = fragile || reef ? FRAGILE.factor : coastPort ? COAST_FACTOR : OPEN_SEA_FACTOR;
  const startCond = ship.voyage?.startCond ?? ship.condition;
  const c = spillCost(ship, pollutionT, factor, startCond, company);
  book(state, company, -c.due, 'sinistres', ship);
  costStat(state, 'pollution', c.due);
  const virtue = fragile || reef ? FRAGILE.virtue : Math.min(20, 2 + c.liability / 10e6);
  changeVirtue(company, -virtue, 'marées noires');
  onSpill(state, company);
  if (reef) hurtReef(state, reef, 'maree', company.id);
  const st = (state.stats ??= { incidents: {}, detentions: 0, inspections: 0, sinkings: 0, uninsured: 0 });
  st.spills = (st.spills || 0) + 1;
  (state.spills ??= []).push({ lon: pos.lon, lat: pos.lat, t: state.t, tonnes: Math.round(pollutionT), port: fragile, company: company.id });
  if (state.spills.length > 40) state.spills.shift();
  const where = fragile ? `au large de ${PORTS[fragile].name}, côte fragile` : reef ? 'sur un récif de corail' : coastPort ? 'près des côtes' : 'au large';
  // Le récif touché (choix du propriétaire, 2026-12-23) : il reste gris, à replanter (ui/reefs.js).
  const coral = reef ? ` Un récif blanchit pour ${REEF.years} ans : ${reefName(reef)}.` : '';
  let ban = '', yourBan = '', untilT = 0, yoursToo = false;
  if (fragile) {
    // La ville ferme son port aux pétroliers sans coque renforcée du pollueur ; un pollueur négligent (navire inapte)
    // perd en plus tout le pays pendant un an.
    untilT = startHullBan(state, company, fragile);
    const until = formatDate(untilT), flag = PORTS[fragile].flag, name = PORTS[fragile].name;
    if (!c.seaworthy) (company.bans ??= {})[flag] = state.t + BAN_DAYS * HOURS_PER_DAY;
    ban = c.seaworthy ? ` ${name} ferme son port aux pétroliers sans coque renforcée de ${company.name} jusqu'au ${until}.`
      : ` ${name} ferme son port aux pétroliers sans coque renforcée de ${company.name} jusqu'au ${until}, et ${FLAGS[flag].name} interdit ses ports à ${company.name} pendant un an.`;
    // Pour l'armateur (choix du propriétaire) : sa faute, ce qu'elle lui coûte, et comment rentrer quand même.
    yoursToo = shipsOf(state, company.id).some(hullBanShip);
    const closed = yoursToo
      ? ` ${name} ferme son port jusqu'au ${until} à vos pétroliers sans coque renforcée : une coque renforcée, posée au chantier, vous le rouvre.`
      : ` ${name} ferme son port jusqu'au ${until} à vos pétroliers sans coque renforcée.`;
    const country = c.seaworthy ? '' : ` Vos navires sont aussi interdits dans tous les ports du pays (${FLAGS[flag].name}) pendant un an.`;
    yourBan = `${closed}${country}`;
  }
  const text = `Marée noire ${where} : ${num(pollutionT)} t de polluants échappés du ${ship.name}. Nettoyage : ${money(c.liability)}, ${c.insured ? `l'assurance paie, franchise de ${money(c.due)}` : `entièrement à la charge de ${company.name} (${money(c.due)}), ${c.seaworthy ? 'son assurance ne couvrant pas la pollution' : 'le navire n\'étant pas en état de naviguer'}`}.${coral}${ban}`;
  news(state, text, { company: company.id, kind: 'disaster' });
  const yourWhere = fragile ? `au large de ${PORTS[fragile].name}, une côte fragile (${PORTS[fragile].fragile})` : reef ? 'sur un récif de corail' : coastPort ? 'près des côtes' : 'au large';
  const yours = `Votre ${ship.name} a causé une marée noire ${yourWhere} : ${num(pollutionT)} t de polluants. Nettoyage : ${money(c.liability)}, ${c.insured ? `l'assurance paie, il vous reste une franchise de ${money(c.due)}` : `entièrement à votre charge (${money(c.due)}), ${c.seaworthy ? 'votre assurance ne couvrant pas la pollution' : 'le navire n\'étant pas en état de naviguer'}`}. Vertu −${Math.round(virtue)}.${coral}${yourBan}`;
  // Les chiffres à part, pour la scène (ui/risk.js spillReport) : ils y ressortent en cases.
  const n0 = notes?.length ?? 0;
  if (note) note(state, notes, 'pollution', ship, yours);
  if (notes && notes.length > n0) {
    notes[n0].spill = { ship: ship.name, where: yourWhere, tonnes: Math.round(pollutionT), liability: c.liability, due: c.due, insured: c.insured,
      seaworthy: c.seaworthy, virtue: Math.round(virtue), port: fragile, until: untilT, yours: yoursToo, reef, flag: fragile && !c.seaworthy ? PORTS[fragile].flag : null };
  }
  return { ...c, pollutionT, fragile, reef };
}

export const bannedUntil = (company, flag) => (company?.bans?.[flag] || 0);
