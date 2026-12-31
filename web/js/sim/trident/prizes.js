// Les prix du Trident, remis la nuit du 15 septembre (sim/trident.js). Chaque hôte a le sien :
//  Leo : son navire de l'année, neuf, montré un an avant ; s'il vaut moins qu'un dixième de ce que valent toutes les
//   compagnies ensemble, la différence vient avec lui en argent. Max : ce dixième, en argent.
//  Petruța : un port à votre nom, pour de bon (company.harbours) : vous n'y payez plus de droits de port, les concurrents vous
//   versent les leurs, et son avantage de port d'attache est à vous (sim/home.js isHome). Après « Le grand ouvrage », si les neuf
//   pièces sont arrivées, ce que ce port devient (light.js lightWorks, state.trident.built).
//  Grace : sa parole ouvre un an de contrats du Conseil maritime (mandate.js), et le cap moral bouge de 20 points, vers l'ordre (et 15
//   de vertu) ou vers le chaos (à votre compte).
//  Viktor : 20 points de confiance, 20 de moins pour un concurrent (jamais sous 30), ou la prochaine punition effacée.
//  Augustin : un vieux cargo de sa cave, qui ne s'use jamais.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { SHIP_TYPES, yardLook } from '../../data/ships.js';
import { TRIDENT, TRIDENT_HOST_IDS } from '../../data/trident.js';
import * as eco from '../economy.js';
import { book, changeTrust, changeVirtue, createShip, netWorth, portName, rivalsOf, shipLog, shipsOf, standing, takeCrew, pickShipName } from '../core.js';
import { Rng } from '../util.js';
import { genNow, tankOf } from '../tech.js';
import { startPort } from '../home.js';
import { moveOrder, orderOf } from '../order.js';
import { isSeasonal } from '../ice.js';
import { allWorth, draw, harbourOwner, rounded } from './kit.js';
import { lightWorks } from './light.js';
import { giveMandate, mandateWorth } from './mandate.js';
import { openFar } from '../far.js';

const WET = ['liquide', 'chimique', 'gpl', 'gnl']; // jamais un pétrolier (choix du propriétaire)
export const tenth = (state) => Math.max(1e6, rounded(allWorth(state) * TRIDENT.share));

// Le navire de l'année de Leo : le plus cher que paie le dixième du jour, ou l'un des deux juste en dessous ; pas celui d'avant.
export function yearShip(state, year) {
  const budget = tenth(state) * 1.15, past = state.trident.ships;
  const dry = Object.keys(SHIP_TYPES).filter((id) => !SHIP_TYPES[id].vintage && !SHIP_TYPES[id].holds.some((h) => WET.includes(h)));
  const by = (list) => list.map((id) => ({ id, p: eco.newShipPrice(state, id) })).sort((a, b) => b.p - a.p);
  const fresh = by(dry.filter((id) => !past.includes(id))), all = fresh.length ? fresh : by(dry);
  const top = all.filter((x) => x.p <= budget).slice(0, 3), pick = top.length ? top[Math.floor(draw(state, year, 'navire') * top.length)] : all.at(-1);
  const name = pickShipName(state, new Rng((state.seed ^ Math.imul(year, 104729)) >>> 0));
  return { type: pick.id, name };
}

// Où un navire gagné attend son nouveau propriétaire : chez lui, sinon au port ouvert le plus proche où il entre.
export function giftPort(state, ctx, company, type) {
  const home = startPort(company.homePort), ok = (p) => eco.servesType(p, type) && !isSeasonal(p);
  if (ok(home)) return home;
  const near = PORT_IDS.filter(ok).map((p) => ({ p, nm: ctx.distanceInfo(home, p)?.nm ?? Infinity })).sort((a, b) => a.nm - b.nm)[0];
  return near && near.nm < Infinity ? near.p : home;
}
// Le vainqueur de la grande course garde son voilier, en plus du prix de Leo (SHIP_TYPES.voilier, sim/sail.js).
export function giveBoat(state, ctx, cid) {
  const s = giveShip(state, ctx, state.companies[cid], { type: 'voilier', name: null, gen: 0, from: 'leo' });
  return { id: s.id, name: s.name, port: s.port };
}
function giveShip(state, ctx, company, { type, name, gen = genNow(state), wearK = 1, from }) {
  const port = giftPort(state, ctx, company, type), rng = new Rng((state.seed ^ Math.imul(Math.round(state.t), 31)) >>> 0);
  const ship = createShip(state, rng, company.id, type, { port, name, look: yardLook(type, gen, port) });
  ship.gen = gen; ship.wearK = wearK;
  ship.gift = from; // hors du compte du pacte des actionnaires (sim/pact.js pactShips) : un prix ne doit rien coûter
  ship.fuel = tankOf(ship);
  shipLog(state, ship, `Gagné la nuit du Trident, à ${portName(port)}`);
  takeCrew(state, ship); // l'équipage qui attendait un navire (sim/crewmove.js)
  return ship;
}

// Ce qu'une compagnie peut choisir pour ce prix, ou null si rien n'est à choisir. last : la soirée, si c'est le prix de son hôte
// (last.flagged : les ports que le jeu désigne ; last.build : celui où un ouvrage se choisit).
export function prizeChoices(state, cid, host, last = null) {
  const c = state.companies[cid];
  if (host === 'petruta') {
    // Un port déjà gagné n'est plus à prendre, tant que sa compagnie existe.
    const served = (c.portsServed || []).filter((p) => PORTS[p]), free = (list) => list.filter((p) => PORTS[p] && !harbourOwner(state, p));
    return { ports: [free(last?.flagged || []), free(served), served].find((l) => l.length) || [], works: last?.build ? lightWorks(last.build) : null };
  }
  if (host === 'grace') return { sides: ['order', 'chaos'] };
  if (host === 'viktor') {
    const targets = rivalsOf(state, cid).filter((r) => standing(r).confidence > TRIDENT.trustFloor).map((r) => r.id);
    return { favours: ['trust', ...(targets.length ? ['doubt'] : []), ...(c.favour ? [] : ['wipe'])], targets };
  }
  return null;
}
// Le prix, remis : ce que la soirée raconte ({ host, … }). opt : le choix (port, side, favour, target) ; faute de choix, le premier.
export function givePrize(state, ctx, cid, host, opt = {}, { ship = null, last = null } = {}) {
  const c = state.companies[cid], ch = prizeChoices(state, cid, host, last);
  if (host === 'guest') return { host, port: openFar(state, ctx, cid, last?.year).id }; // l'hôte de passage (sim/far.js)
  if (host === 'max') { // une équipe gagnante (pairs.js) partage le sac
    const team = last?.team || [cid], cash = Math.round(tenth(state) / team.length);
    for (const id of team) book(state, state.companies[id], cash, 'trident');
    return { host, cash, team: last?.team || null };
  }
  if (host === 'leo') {
    const S = ship || yearShip(state, state.trident.last?.year ?? 0), worth = eco.newShipPrice(state, S.type), cash = Math.max(0, rounded(tenth(state) - worth));
    const s = giveShip(state, ctx, c, { ...S, from: 'leo' });
    if (cash) book(state, c, cash, 'trident');
    return { host, ship: { id: s.id, type: s.type, name: s.name, look: s.look, gen: s.gen }, port: s.port, cash, worth };
  }
  if (host === 'augustin') {
    const s = giveShip(state, ctx, c, { type: 'cargo_ancien', name: null, gen: 0, wearK: 0, from: 'augustin' });
    return { host, ship: { id: s.id, type: s.type, name: s.name, look: s.look, gen: 0 }, port: s.port };
  }
  if (host === 'petruta') {
    const port = ch.ports.includes(opt.port) ? opt.port : ch.ports[0] || c.homePort;
    if (!c.harbours.includes(port)) c.harbours.push(port);
    const { k, ...work } = ch.works?.find((x) => x.k === opt.work) || ch.works?.[0] || {};
    if (k) state.trident.built.push({ port: last.build, by: cid, year: last.year, ...work });
    return { host, port, ...(k ? { work: k, site: last.build } : {}) };
  }
  if (host === 'grace') {
    const side = opt.side === 'chaos' ? 'chaos' : 'order', before = Math.round(orderOf(state));
    moveOrder(state, 'trident', cid, side === 'chaos' ? -TRIDENT.compass : TRIDENT.compass);
    if (side === 'order') changeVirtue(c, TRIDENT.compassVirtue, 'Trident des Sept Mers');
    giveMandate(state, c, tenth(state)); // et sa parole : un an de contrats du Conseil maritime
    return { host, side, before, after: Math.round(orderOf(state)), council: true };
  }
  // Viktor
  const favour = ch.favours.includes(opt.favour) ? opt.favour : 'trust';
  if (favour === 'wipe') { c.favour = { t: state.t }; return { host, favour }; }
  const t = favour === 'doubt' ? state.companies[ch.targets.includes(opt.target) ? opt.target : ch.targets[0]] : c;
  const before = Math.round(standing(t).confidence);
  changeTrust(t, favour === 'doubt' ? -Math.min(TRIDENT.trust, Math.max(0, standing(t).confidence - TRIDENT.trustFloor)) : TRIDENT.trust, 'Trident des Sept Mers');
  return { host, favour, target: favour === 'doubt' ? t.id : null, before, after: Math.round(standing(t).confidence) };
}
// Le choix qui sert la victoire que vise un dirigeant, et ce que vaut pour elle le prix de chaque hôte (aims.js, qui se pose ici :
// ce module, lu par sim/trident.js, ne peut pas importer les règles des victoires).
let aimOf = () => ({ v: 0, opt: null });
export const setAims = (fn) => { aimOf = fn; };
// Ce que choisirait une compagnie de l'ordinateur (ou un joueur qui a laissé passer la nuit).
export function aiPrize(state, cid, host, last = null) {
  const c = state.companies[cid], ch = prizeChoices(state, cid, host, last), aim = aimOf(state, c, host).opt;
  // Un ouvrage : de l'eau pour ses grands navires si elle en a trop pour ce port, sinon un chantier, sinon le terminal.
  const work = ch?.works ? (shipsOf(state, cid).some((s) => SHIP_TYPES[s.type].draft > PORTS[last.build].draft) ? 'deep' : ch.works.find((x) => x.k === 'yard')?.k || ch.works.at(-1).k) : null;
  if (aim && ch) return work ? { ...aim, work } : aim;
  if (host === 'petruta') return { port: ch.ports.sort((a, b) => PORTS[b].size - PORTS[a].size)[0], ...(work ? { work } : {}) };
  if (host === 'grace') return { side: c.ai?.leaning === 'ombre' || c.blacklisted ? 'chaos' : 'order' };
  if (host === 'viktor') {
    const best = ch.targets.map((id) => ({ id, w: netWorth(state, id) })).sort((a, b) => b.w - a.w)[0];
    if (standing(c).confidence < 75 || !best) return { favour: 'trust' };
    return c.ai?.leaning === 'ombre' && ch.favours.includes('wipe') ? { favour: 'wipe' } : { favour: 'doubt', target: best.id };
  }
  return {};
}
// Ce que vaut un prix pour n'importe quelle compagnie de l'ordinateur : l'argent de Leo et de Max ; les autres pèsent une part de ce
// qu'elle vaut. Un dirigeant y ajoute ce que le prix apporte à la victoire qu'il vise (aims.js).
export const plainWorth = (state, c, host) => (host === 'leo' || host === 'max' ? tenth(state) : host === 'augustin' ? 4e6 : 1e6 + 0.02 * Math.max(0, netWorth(state, c.id)) + (host === 'grace' ? mandateWorth(state, c) : 0));
// Le second prix d'un ordinateur à partir de sa quatrième victoire : celui qui vaut le plus pour lui, sauf celui du soir.
export function aiSecond(state, cid, host) {
  const c = state.companies[cid], worth = (h) => plainWorth(state, c, h) + aimOf(state, c, h).v;
  return TRIDENT_HOST_IDS.filter((h) => h !== host).sort((a, b) => worth(b) - worth(a) || (b === 'max') - (a === 'max'))[0]; // à égalité, l'argent plutôt qu'un navire
}
