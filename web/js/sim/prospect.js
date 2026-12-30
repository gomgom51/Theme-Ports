// Démarchage des chargeurs : quand rien ne convient au port, vos commerciaux proposent le navire
// aux chargeurs (comme un armateur annonce un navire libre). Un à deux jours à quai ; la chance
// de succès dépend du port, de votre réputation, de vos chargeurs fidèles, de votre bureau et des
// « beaux parleurs » de l'équipage. Résultat : un contrat taillé pour ce navire, une piste dans un
// port proche (réservée le temps d'y aller), ou rien. Une fois par escale. Jamais une offre que l'onglet
// Contrats mettrait « Hors de portée » : destination à portée d'une traite, port de la piste aussi.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { GOODS, isCleanGood } from '../data/goods.js';
import { CLIENTS } from '../data/clients.js';
import { SHIP_TYPES } from '../data/ships.js';
import { HOURS_PER_DAY, clamp, formatDate } from './util.js';
import * as eco from './economy.js';
import { portName, companyOf, shipLog } from './core.js';
import { relationOf } from './clients.js';
import { rank, talkMaster, TALK } from './crew.js';
import { familyBlocked } from './home.js';
import { isSeasonal } from './ice.js';
import { num } from './format.js';
import { shipDwt } from './tech.js';
import { checkContract, contractBlock, legInReach } from './actions.js';
import { mandateOn, sealedReady } from './trident/mandate.js';
import { TRIDENT } from '../data/trident.js';

const D = HOURS_PER_DAY;
export const PROSPECT = {
  hours: [24, 48],
  base: 0.1, perSize: 0.06,  // port (taille 1 à 5)
  rep: 0.004,                // par point de réputation au-dessus (ou au-dessous) de 50
  loyalty: 0.03,             // par niveau de fidélité du meilleur chargeur de ce port
  office: 0.04,              // par niveau de bureau
  talk: 0.05,                // par niveau de « beaux parleurs » à bord
  min: 0.08, max: 0.85,
  lead: 0.35,                // part des succès qui sont une piste dans un port proche
  leadNm: 1800,
  pay: 0.95,                 // on est venu le chercher : un fret un peu moins payé
  ai: 0.25,                  // chance qu'un navire IA désœuvré démarche avant de repartir à vide (c'est surtout un outil du joueur)
};

// Chargeurs qui expédient depuis ce port (marchandises exportées), et le plus fidèle d'entre eux.
function portClients(port) {
  const goods = Object.keys(PORTS[port].exp);
  return Object.entries(CLIENTS).filter(([, c]) => c.goods.some((g) => goods.includes(g))).map(([id]) => id);
}
// Ce port expédie-t-il quelque chose que ce navire peut charger ?
export const loadsAt = (port, type) => Object.keys(PORTS[port].exp).some((g) => { const hd = eco.holdFor(type, g); return hd && eco.portHandles(port, hd); });
// Ports proches (pistes) où ce navire peut entrer, aller d'une traite (batterie d'un navire électrique)
// et charger quelque chose.
function nearbyPorts(state, ctx, ship) {
  const company = companyOf(state, ship);
  return PORT_IDS.filter((q) => q !== ship.port && eco.fitsPort(q, ship) && loadsAt(q, ship.type) && !familyBlocked(state, company, q)) // pas de piste au port familial d'un concurrent qui nous vise
    .map((q) => ({ q, nm: ctx.distanceInfo(ship.port, q, ctx.closedCanals(state, ship))?.nm ?? Infinity }))
    .filter((x) => x.nm <= PROSPECT.leadNm && legInReach(state, ctx, ship, ship.port, x.q));
}
export function prospectOdds(state, ship, ctx = null) {
  const company = companyOf(state, ship), port = ship.port;
  const fam = familyBlocked(state, company, port);
  if (fam) return { p: 0, parts: {}, loyal: 0, here: false, why: `Port familial de ${fam.name} : son plus grand concurrent ne peut pas y démarcher les chargeurs.` };
  const here = loadsAt(port, ship.type);
  if (!here && ctx && !nearbyPorts(state, ctx, ship).length) return { p: 0, parts: {}, loyal: 0, here, why: 'Ni ce port ni les ports proches n\'expédient ce que ce navire transporte.' };
  const best = Math.max(0, ...portClients(port).map((id) => relationOf(company, id).loyalty));
  const parts = {
    port: PROSPECT.base + PROSPECT.perSize * PORTS[port].size,
    rep: ((company.confidence ?? company.reputation) - 50) * PROSPECT.rep,
    loyalty: best * PROSPECT.loyalty,
    office: (company.level ?? 0) * PROSPECT.office,
    talk: rank(ship, 'negociation') * PROSPECT.talk + (talkMaster(rank(ship, 'negociation')) ? TALK.prospect3 : 0), // niveau 3 : un bonus en plus
  };
  return { p: clamp(Object.values(parts).reduce((a, b) => a + b, 0), PROSPECT.min, PROSPECT.max), parts, loyal: best, here };
}
// Déjà démarché pendant cette escale ?
export const prospectedHere = (ship) => ship.prospected?.port === ship.port && ship.prospected.trips === (ship.st?.n ?? 0);
export function canProspect(ship) {
  if (ship.status !== 'port' || ship.busyWhat || ship.plan || ship.cargo || ship.dark || ship.seized) return 'Le navire doit être à quai, cales vides et sans ordre en cours.';
  if (prospectedHere(ship)) return 'Vos commerciaux ont déjà démarché les chargeurs pendant cette escale.';
  return null;
}
export function startProspect(state, rng, ship, ctx = null) {
  const why = canProspect(ship);
  if (why) return { ok: false, msg: why };
  const odds = prospectOdds(state, ship, ctx);
  if (odds.why) return { ok: false, msg: odds.why };
  // Beaux parleurs au niveau 3 : la réponse tombe tout de suite, sans attendre à quai (notes à montrer par l'appelant).
  if (talkMaster(rank(ship, 'negociation')) && ctx) {
    ship.prospected = { port: ship.port, trips: ship.st?.n ?? 0, p: odds.p };
    shipLog(state, ship, `Démarchage des chargeurs à ${portName(ship.port)}`);
    const notes = [];
    resolveProspect(state, ctx, rng, ship, notes);
    return { ok: true, hours: 0, notes };
  }
  const hours = rng.int(PROSPECT.hours[0], PROSPECT.hours[1]);
  ship.prospected = { port: ship.port, trips: ship.st?.n ?? 0, p: odds.p };
  ship.busyWhat = 'démarchage';
  ship.busyUntil = state.t + hours;
  shipLog(state, ship, `Démarchage des chargeurs à ${portName(ship.port)}`);
  return { ok: true, hours };
}

// Un tirage de contrat au départ de `from` que ce navire peut porter et livrer (ou null : ce tirage ne lui va pas). Partagé avec
// les missions spéciales (sim/seajobs.js). reach(port) : les destinations admises.
export function fittedContract(state, ctx, rng, ship, from, reach) {
  // Les vieux modèles ne servent pas de référence aux contrats : on prend le modèle moderne le plus
  // proche (même type de cale), puis on ramène la quantité à la capacité du navire.
  const T = SHIP_TYPES[ship.type];
  const proxy = T.vintage ? Object.entries(SHIP_TYPES).filter(([, R]) => !R.vintage && R.holds.some((hd) => T.holds.includes(hd)))
    .sort((a, b) => Math.abs(a[1].dwt - T.dwt) - Math.abs(b[1].dwt - T.dwt))[0]?.[0] : ship.type;
  const c = proxy && eco.makeContract(state, ctx, rng, from, proxy, { reach });
  if (!c || !eco.holdFor(ship.type, c.good) || !eco.fitsPort(c.to, ship)) return null;
  if (c.qty > shipDwt(ship)) { const k2 = Math.floor((shipDwt(ship) * 0.95) / 100) * 100 / c.qty; c.qty = Math.floor((shipDwt(ship) * 0.95) / 100) * 100; c.pay = Math.round((c.pay * k2) / 1000) * 1000; }
  c.minSpeed = c.minSpeed && T.maxSpeed < c.minSpeed ? 0 : c.minSpeed; // le chargeur a accepté ce navire
  const slow = SHIP_TYPES[proxy].speed / T.speed; // un vieux navire plus lent : le délai suit
  if (slow > 1) c.deadline = Math.round(state.t + (c.deadline - state.t) * slow);
  return c;
}
// Seulement des destinations que ce navire atteint d'une traite depuis `from` (autonomie, tirant d'eau, ports fermés) : un
// caboteur ne part pas de Dubaï pour Houston. Chaque port regardé une fois.
export function reachFrom(state, ctx, ship, from) {
  const seen = new Map();
  return (to) => { if (!seen.has(to)) seen.set(to, legInReach(state, ctx, ship, from, to)); return seen.get(to); };
}

// Un contrat taillé pour ce navire, au départ de `from`, réservé à la compagnie.
function tailored(state, ctx, rng, ship, from, until) {
  const company = companyOf(state, ship), reach = reachFrom(state, ctx, ship, from);
  for (let k = 0; k < 10; k++) {
    const c = fittedContract(state, ctx, rng, ship, from, reach);
    if (!c) continue;
    // Le chargeur : celui de cette marchandise que vous connaissez le mieux.
    const known = Object.entries(CLIENTS).filter(([id, x]) => x.goods.includes(c.good) && !(relationOf(company, id).grudgeUntil > state.t)).sort((a, b) => relationOf(company, b[0]).loyalty - relationOf(company, a[0]).loyalty);
    if (known.length) c.client = known[0][0];
    c.pay = Math.round((c.pay * PROSPECT.pay) / 1000) * 1000;
    c.golden = false; c.minRep = 0; c.clientRep = 0; // le chargeur a accepté ce navire
    c.reservedFor = company.id; c.reservedUntil = Math.round(until);
    c.expires = Math.max(c.expires, Math.round(until));
    c.prospect = true;
    // Dernier garde-fou : la piste passe toutes les règles de l'onglet Contrats, navire posé à `from`.
    if (checkContract(state, ctx, { ...ship, port: from, cargo: null, dark: null, plan: null }, c)) continue;
    return c;
  }
  return null;
}

// Un contrat du Conseil maritime (la parole de Grace, sim/trident/mandate.js) : taillé pour ce navire libre, là où il est, tant que
// l'année court ; un nouveau quand le précédent a expiré. Marchandises propres seulement, jamais un port sous embargo.
export function councilContract(state, ctx, rng, ship) {
  const company = companyOf(state, ship);
  if (!mandateOn(state, company) || ship.status !== 'port' || ship.cargo || ship.dark || ship.busyWhat || eco.isEmbargoedPort(ship.port)) return null;
  const fits = (c) => { const b = contractBlock(state, ctx, ship, c); return !b || b.k === 'council'; }; // un autre est en mer : l'offre reste visible, fermée
  const suits = (c) => c.cutFor === ship.id || c.qty >= shipDwt(ship) / 2; // le sien, ou celui d'un autre de vos navires s'il remplit au moins la moitié de sa cale
  if (state.contracts.some((c) => c.council && c.from === ship.port && c.reservedFor === company.id && c.takenBy === null && suits(c) && fits(c))) return null;
  const reach = reachFrom(state, ctx, ship, ship.port);
  for (let k = 0; k < 14; k++) {
    const c = fittedContract(state, ctx, rng, ship, ship.port, (to) => !eco.isEmbargoedPort(to) && reach(to));
    if (!c || !isCleanGood(c.good) || c.golden || c.urgent || c.future || c.ice || c.embargo) continue;
    Object.assign(c, { council: true, cutFor: ship.id, client: null, minRep: 0, clientRep: 0, pay: Math.round((c.pay * TRIDENT.council.pay) / 1000) * 1000,
      reservedFor: company.id, expires: Math.min(c.expires, company.mandate.until) });
    c.reservedUntil = c.expires;
    if (!fits(c)) continue;
    state.contracts.push(c);
    return c;
  }
  return null;
}

// La cargaison confidentielle du Conseil (sim/trident/mandate.js) : une offre dans chaque port où un navire libre passe, vers un port à une distance
// ordinaire (SEALED.nm), ou au plus près de cette distance pour un petit navire. Des colis : n'importe quel navire, n'importe quel quai.
const SEALED = TRIDENT.council.sealed;
export function sealedContract(state, ctx, rng, ship) {
  const company = companyOf(state, ship), from = ship.port;
  if (!sealedReady(state, company) || ship.status !== 'port' || ship.cargo || ship.dark || ship.busyWhat || eco.isEmbargoedPort(from)) return null;
  const fits = (c) => { const b = contractBlock(state, ctx, ship, c); return !b || b.k === 'council'; };
  if (state.contracts.some((c) => c.sealed && c.from === from && c.reservedFor === company.id && c.takenBy === null && fits(c))) return null;
  const closed = ctx.closedCanals(state, ship), [near, far] = SEALED.nm, until = company.mandate.until;
  const off = (nm) => (nm < near ? near - nm : nm > far ? nm - far : rng.next()); // dans la fourchette : au hasard
  const towns = PORT_IDS.filter((p) => p !== from && !eco.isEmbargoedPort(p) && !isSeasonal(p)).map((p) => ({ p, nm: ctx.distanceInfo(from, p, closed)?.nm })).filter((x) => x.nm)
    .map((x) => ({ ...x, off: off(x.nm) })).sort((a, b) => a.off - b.off);
  for (const { p: to, nm } of towns) {
    if (!legInReach(state, ctx, ship, from, to)) continue;
    const leg = Math.round((nm / (24 * SHIP_TYPES[ship.type].speed)) * 1.35 + 4) * D;
    const c = { id: state.nextId, from, to, good: 'scelle', qty: 40, hold: 'divers', pay: company.mandate.pay, council: true, sealed: true, cutFor: ship.id, leg, deadline: state.t + leg, expires: until,
      reservedFor: company.id, reservedUntil: until, takenBy: null, client: null, minRep: 0, clientRep: 0, minSpeed: 0, minGen: 0, nm: Math.round(nm), fuelAtStart: null, priceAtStart: null,
      urgent: false, regional: false, big: false, giant: null, giantPay: false, embargo: false, ice: false, future: false, golden: false, express: false };
    if (!fits(c)) continue;
    state.nextId++;
    state.contracts.push(c);
    return c;
  }
  return null;
}

// Fin du démarchage (appelé quand le navire a fini d'attendre).
export function resolveProspect(state, ctx, rng, ship, notes) {
  const company = companyOf(state, ship), port = ship.port;
  const p = ship.prospected?.p ?? prospectOdds(state, ship).p;
  const say = (text, extra = {}) => { if (company.human) notes.push({ kind: 'prospect', shipId: ship.id, company: company.id, text, ...extra }); };
  if (!rng.chance(p)) { say(`Démarchage à ${portName(port)} : vos commerciaux n'ont rien trouvé pour le ${ship.name} cette fois.`); return null; }
  // Une piste dans un port proche, que le navire peut atteindre (toujours, si rien ne se charge ici).
  if (!loadsAt(port, ship.type) || rng.chance(PROSPECT.lead)) {
    const T = SHIP_TYPES[ship.type];
    const near = nearbyPorts(state, ctx, ship);
    for (let i = near.length - 1; i > 0; i--) { const j = rng.int(0, i); [near[i], near[j]] = [near[j], near[i]]; } // ordre au hasard
    for (const { q, nm } of near) {
      const arrive = state.t + nm / T.speed;
      const c = tailored(state, ctx, rng, ship, q, arrive + 3 * D);
      if (!c) continue;
      c.prospectShip = ship.id; // la carte « piste » et la liste des destinations s'en souviennent
      state.contracts.push(c);
      say(`Démarchage réussi : ${CLIENTS[c.client]?.name || 'un chargeur'} chargera ${num(c.qty)} t de ${GOODS[c.good].name.toLowerCase()} à ${portName(q)} pour ${portName(c.to)}, réservé au ${ship.name} jusqu'au ${formatDate(c.reservedUntil, true)}.`, { contractId: c.id, port: q });
      return c;
    }
  }
  const c = tailored(state, ctx, rng, ship, port, state.t + 2 * D);
  if (!c) { say(`Démarchage à ${portName(port)} : vos commerciaux n'ont rien trouvé pour le ${ship.name} cette fois.`); return null; }
  c.prospectShip = ship.id;
  state.contracts.push(c);
  say(`Démarchage réussi à ${portName(port)} : ${CLIENTS[c.client]?.name || 'un chargeur'} confie au ${ship.name} ${num(c.qty)} t de ${GOODS[c.good].name.toLowerCase()} pour ${portName(c.to)} (réservé jusqu'au ${formatDate(c.reservedUntil, true)}).`, { contractId: c.id, port });
  return c;
}
