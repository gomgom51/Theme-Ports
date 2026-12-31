// La cargaison confidentielle du Conseil maritime, portée ailleurs (l'idée du propriétaire, 2026-12-30 : « when you are Mafia level 2, you
// could ship it elsewhere »). Rien ne l'annonce avant qu'elle soit à bord : le sceau du Conseil se voit sur le quai, et le gang d'une ville où
// la compagnie a ✮E.star envoie quelqu'un. Tout est écrit avant de choisir (ui/elsewhere.js, règle n° 1) :
//  - à l'arrivée dans la ville du gang : E.pay fois la paie, une étoile de plus auprès de lui ;
//  - la confiance d'un contrat abandonné (ABANDON.trust), l'année du Conseil finie, plus jamais de cargaison confidentielle. Le Conseil
//    n'accuse personne : la cargaison n'a jamais existé, la vertu ne bouge pas ;
//  - E.letter jours plus tard, une lettre de Grace, qui a pris la faute sur elle (sa parole peut se regagner) ; puis la nouvelle dans le
//    journal, et la ville grandit vraiment d'une taille (choix du propriétaire, même jour), comme celle de Petruța (state.trident.built).
// Le contrat garde c.sealed ; c.councilTo : le port où le Conseil l'attend toujours. company.sealBroken : le sceau rompu, pour toujours.
// Importe les actions, jamais l'inverse (comme acts.js).
import { TRIDENT } from '../../data/trident.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { planVoyage } from '../actions.js';
import { ABANDON } from '../clients.js';
import { changeTrust, companyOf, contractById, portName, shipById, shipLog } from '../core.js';
import { grudgeAt, vendettaOf } from '../dark.js';
import { darkPorts, starAt } from '../gangstars.js';
import { isSeasonal } from '../ice.js';
import { grantStar } from '../mafia.js';
import { HOURS_PER_DAY as D } from '../util.js';
import { sells } from './acts.js';
import { sealedLeg } from './mandate.js';

const S = TRIDENT.council.sealed, E = S.elsewhere;
const LETTER = 'J\'ai dit au Conseil que l\'erreur venait de moi. Ils m\'ont crue.'; // du fil des personnages : elle ne reproche rien
const BOOM = '{p} connaît un nouveau boom économique. Une ville où le dollar en liquide est redevenu roi. Pour vous : le port a grandi pour de bon, avec plus de contrats, plus de marchandises à acheter et des grues plus rapides.'; // les mots du propriétaire

// Ce que propose le gang à ce navire, encore à quai avec la cargaison confidentielle, ou null. Une seule ville : celle où l'étoile est la plus
// haute sous ✮4 (la plus proche à égalité), que le navire atteint d'une traite ; jamais un gang qui en veut à la compagnie, ni un port pris par les glaces.
export function elsewhereOffer(state, ctx, ship) {
  const company = companyOf(state, ship), c = contractById(state, ship?.cargo?.contractId);
  if (!c?.sealed || c.councilTo || ship.status !== 'port') return null;
  const free = { ...ship, cargo: null, plan: null, via: null }, speed = ship.plan?.speed || SHIP_TYPES[ship.type].speed;
  const [best] = darkPorts().filter((p) => p !== ship.port && starAt(company, p) >= E.star && !isSeasonal(p) && !grudgeAt(state, company, p) && !vendettaOf(state, company, p))
    .map((p) => ({ port: p, star: starAt(company, p), plan: planVoyage(state, ctx, free, p, speed) })).filter((x) => !x.plan.error)
    .sort((a, b) => (b.star % 4) - (a.star % 4) || a.plan.nm - b.plan.nm);
  if (!best) return null;
  const leg = sealedLeg(ship, best.plan.nm);
  return { ...best, more: best.star < 4, contract: c, pay: c.pay * E.pay, trust: ABANDON.trust, leg, deadline: state.t + leg };
}

// Le joueur (ou une compagnie de l'ombre) dit oui : le navire partira pour l'autre ville une fois chargé.
export function sailElsewhere(state, ctx, shipId) {
  const ship = shipById(state, shipId), o = ship && elsewhereOffer(state, ctx, ship);
  if (!o) return { ok: false, msg: 'Le navire est déjà parti.' };
  const c = o.contract;
  Object.assign(c, { councilTo: c.to, to: o.port, pay: o.pay, nm: Math.round(o.plan.nm), leg: o.leg, deadline: o.deadline });
  ship.plan = { autoRefuel: true, ...ship.plan, to: o.port, speed: o.plan.speed };
  shipLog(state, ship, `La cargaison confidentielle part pour ${portName(o.port)}`);
  return { ok: true, to: o.port };
}
// Une compagnie de l'ordinateur, au moment d'appareiller : celle qui vendrait la caisse de Viktor vend aussi celle du Conseil.
export function rivalElsewhere(state, ctx, ship) {
  const company = companyOf(state, ship);
  if (company && !company.human && sells(company)) sailElsewhere(state, ctx, ship.id);
}

// Arrivée dans la ville du gang (sim/game.js deliverContract, après la paie).
export function deliveredElsewhere(state, company, c, rng) {
  changeTrust(company, -ABANDON.trust, 'Conseil maritime');
  grantStar(state, company, c.to);
  company.mandate = null; company.sealBroken = true;
  state.contracts = state.contracts.filter((x) => !(x.council && x.takenBy === null && x.reservedFor === company.id));
  const told = { company: company.id, port: c.to, delivered: state.t, dark: false, calm: true };
  (state.aftermath ??= []).push({ ...told, due: state.t + E.letter * D, key: 'lettre', text: LETTER, letter: true }, { ...told, due: state.t + rng.int(...S.news) * D, key: 'conseil', text: BOOM, grow: E.size }); // sim/dark.js aftermathDaily
}
