// Les équipages qui restent quand leur navire s'en va (choix du propriétaire, 2026-12-30 : « The crew pool is fine, i just mean that it needs to
// be fully automated »). Un navire vendu, saisi par la banque ou coulé (l'équipage est sauf) laisse ses marins à la compagnie : ils passent sur
// un navire du même genre dont l'équipage n'a encore rien appris, sinon ils attendent, sans solde, le prochain navire de la compagnie
// (company.ashore). Le joueur n'a rien à faire : la fenêtre de vente dit où ils vont, celle d'achat qui monte à bord (ui/crewnext.js).
// core.js s'en sert : removeShip (ils partent), takeCrew (ils montent) ; ce module ne l'importe donc pas.
import { SHIP_TYPES } from '../data/ships.js';
import { seizingFlag } from '../data/eggs.js';
import { BRISCARD_LEVEL, checkBriscards, crewGoal, loseRank, newCrewXp, pointsEarned, pointsSpent, xpCap } from './crew.js';

// « a caboteur crew cannot just be top level on a panamax tanker » (le propriétaire, 2026-12-30) : sur un navire du même genre (les six genres du
// courtier, data/ships.js SHIP_CATEGORIES) ils gardent tout ; sur un autre, cette part de leur expérience et `level` niveaux de formation en moins.
export const CREW_MOVE = { keep: 0.5, level: 1 };
// Les départs qui laissent l'équipage à la compagnie (`why` de core.removeShip). Pas les autres : enlevé, disparu, abandonné ou rendu avec son navire.
export const CREW_STAYS = ['vendu', 'démoli', 'vendu par le conseil', 'saisi par la banque', 'naufrage', 'iceberg', 'explosion'];

export const sameKind = (a, b) => SHIP_TYPES[a].category === SHIP_TYPES[b].category;
// Les points d'un équipage tout neuf : 0, ou ceux du haut fait « École de la mer ». Un équipage qui n'en a pas plus n'a rien à garder.
const fresh = (company) => pointsEarned({ xp: newCrewXp(company) });
const green = (company, ship) => pointsEarned(ship) <= fresh(company) && pointsSpent(ship) === 0;
// Ce navire peut-il changer d'équipage ? Ni prêté, ni retenu (ses marins le sont aussi), ni en train de passer de force à un concurrent (sim/forcedsale.js).
const open = (state, s) => !s.lent && !s.seized && !s.hijacked && !(state.war || []).some((m) => m.move === 'vente' && m.open && m.ship === s.id);

// Un équipage à bord de `ship` : ce qu'il y vaut. Les points perdus se prennent sur la spécialité la moins avancée, les vieux briscards en
// dernier ; ceux d'une IA de bord restent avec elle (xpCap).
export function crewOn(crew, ship) {
  const same = sameKind(crew.type, ship.type);
  const c = { type: ship.type, equipment: ship.equipment, skills: { ...crew.skills }, crew: crew.crew, crewWas: crew.crewWas };
  c.xp = Math.min(xpCap(ship), crew.xp * (same ? 1 : CREW_MOVE.keep));
  while (pointsSpent(c) > pointsEarned(c) && loseRank(c)); // un point de moins à chaque tour
  checkBriscards(c);
  if (!same) {
    if (c.crew !== BRISCARD_LEVEL) c.crew = Math.max(0, c.crew - CREW_MOVE.level);
    c.crewWas = Math.max(0, c.crewWas - CREW_MOVE.level);
  }
  return c;
}
// Où va l'équipage d'un navire qui quitte la flotte : { crew, to } (to null : il attend le prochain), ou null s'il s'en va, n'ayant rien appris.
export function crewNext(state, ship) {
  const company = state.companies[ship.owner];
  if (!company || !open(state, ship) || pointsEarned(ship) <= fresh(company)) return null;
  if (seizingFlag(ship.captainName)) return null; // (celui-là fait saisir son navire : un seul suffit, sim/game.js seizedForCaptain)
  const crew = { type: ship.type, ship: ship.name, captain: ship.captainName || null, xp: ship.xp || 0, skills: { ...(ship.skills || {}) }, crew: crewGoal(ship), crewWas: ship.crewWas || 0,
    limits: (ship.orders?.kind === 'captain' ? ship.orders.limits : ship.captainLimits) || null };
  const to = state.ships.filter((s) => s.owner === ship.owner && s !== ship && sameKind(s.type, ship.type) && open(state, s) && !s.orders && green(company, s))
    .sort((a, b) => (b.boughtT || 0) - (a.boughtT || 0))[0] || null; // le dernier acheté
  return { crew, to };
}
// Qui monterait à bord de ce navire : ceux du même genre d'abord, puis les plus expérimentés ; null si un équipage neuf vaut autant.
export function crewFor(company, ship) {
  const start = { xp: Math.max(ship.xp || 0, newCrewXp(company)) };
  return (company.ashore || []).filter((c) => pointsEarned(crewOn(c, ship)) > pointsEarned(start))
    .sort((a, b) => sameKind(b.type, ship.type) - sameKind(a.type, ship.type) || b.xp - a.xp)[0] || null;
}
// Un navire commandé : qui sera encore à terre à sa livraison (`due`), les navires livrés avant lui servis d'abord.
export function crewAtDelivery(state, company, ship, due) {
  const left = { ...company };
  for (const o of state.orders.filter((x) => x.owner === company.id && !x.bench && x.due <= due).sort((a, b) => a.due - b.due)) {
    const taken = crewFor(left, { type: o.type });
    left.ashore = (left.ashore || []).filter((c) => c !== taken);
  }
  return crewFor(left, ship);
}
// Ils prennent le navire : leur expérience, le nom du capitaine et les limites qu'il avait à la barre.
export function boards(crew, ship) {
  const c = crewOn(crew, ship);
  Object.assign(ship, { xp: c.xp, skills: c.skills, crew: c.crew, crewWas: c.crewWas, training: null, captainName: crew.captain, captainLimits: crew.limits || ship.captainLimits });
  ship.fogg = null; ship.eggHome = 0; // les paris du capitaine d'avant (ui/eggs.js)
}
