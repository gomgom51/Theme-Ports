// Vente aux enchères d'un navire (très rare) : un navire sans armateur dans la partie (saisi par un port pour
// des droits impayés, vendu par la justice après une faillite à l'étranger…) est mis aux enchères là où il est
// à quai. La carte d'opportunité l'annonce ; les enchères s'ouvrent quand le joueur clique dessus. Il enchérit
// palier par palier contre quelques acheteurs du dehors, dont chacun a son plafond (tiré à l'annonce, gardé
// dans la sauvegarde) ; il peut quitter la salle et revenir avant la date, ou se retirer pour de bon. Payé
// comptant, le navire est livré à quai, dans l'état annoncé. Sans gagnant humain à la date, l'acheteur du
// dehors le mieux placé l'emporte (nouvelles). L'ordinateur n'y prend pas part.
// Le prix suit la valeur du navire (shipValue) : les acheteurs s'arrêtent entre 75 % et 102 % de cette valeur,
// autour de ce qu'on en tirerait en le revendant (95 %) ; une affaire reste possible quand ils sont peu nombreux.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES, SURVEY, pickLook } from '../data/ships.js';
import { embargoOn } from '../data/sanctions.js';
import { HOURS_PER_DAY, formatDate, yearOf } from './util.js';
import * as eco from './economy.js';
import { news, portName, createShip, pickShipName, shipLog, takeCrew } from './core.js';
import { isSeasonal } from './ice.js';
import { winterKit } from './home.js';
import { oppsFull } from './trade.js';
import { money } from './format.js';
import { stepCondition } from './defects.js';

const D = HOURS_PER_DAY;
const fail = (msg) => ({ ok: false, msg });

export const AUCTION = {
  chance: 0.003,         // par jour (≈ une par an), une seule à la fois, comptée dans les opportunités ouvertes
  days: [10, 20],        // durée avant la vente
  start: 0.55,           // mise à prix, en part de la valeur du navire
  step: 0.025,           // palier d'enchère, en part de la valeur
  bidders: [2, 4],       // acheteurs du dehors
  max: [0.75, 1.02],     // plafond de chacun, en part de la valeur
  age: [5, 6],           // âge : de 5 ans à la durée de vie du modèle moins 6 ans
  condition: [45, 80],   // état annoncé (%)
};
const BIDDERS = ['un armateur grec', 'un ferrailleur', 'un fonds d\'investissement', 'une compagnie locale', 'un armateur norvégien', 'un négociant de Dubaï'];
const WHY = ['saisi par le port pour des droits impayés', 'vendu par la justice après la faillite de son armateur étranger', 'abandonné par son armateur, l\'équipage rapatrié', 'saisi par une banque étrangère'];

export const auctionOpen = (state) => !!state.auction && !state.auction.closed && state.auction.until > state.t;
// Ce que le navire rapporterait revendu aussitôt, au cours du jour : la même part que sa vente (actions.js
// sellShip, ui/sellship.js). Montré sur la carte et dans la salle : une enchère sous ce prix est une affaire connue.
export const auctionResale = (state, a) => eco.resaleAt(state, a.type, { age: a.age, condition: a.condition }); // la même revente que partout (eco.salePrice)
// Prochaine enchère possible pour le joueur (la mise à prix tant que personne n'a enchéri).
export const nextBid = (a) => (a.leader == null ? a.start : a.price + a.step);

function newAuction(state, rng) {
  const types = Object.entries(SHIP_TYPES).filter(([, T]) => !T.vintage).map(([id, T]) => [id, Math.pow(T.price, -0.3)]);
  for (let tries = 0; tries < 8; tries++) {
    const type = rng.weighted(types);
    const T = SHIP_TYPES[type];
    const ports = PORT_IDS.filter((p) => eco.servesType(p, type) && !isSeasonal(p) && !embargoOn(PORTS[p].flag));
    if (!ports.length) continue;
    const port = rng.pick(ports);
    const age = Math.round(rng.range(AUCTION.age[0], Math.max(AUCTION.age[0] + 1, T.life - AUCTION.age[1])) * 10) / 10;
    const condition = stepCondition(rng.int(AUCTION.condition[0], AUCTION.condition[1])); // au cran du carnet (sim/defects.js)
    const value = eco.shipValue(state, { type, builtT: state.t - age * 365 * D, condition });
    const round = (x) => Math.max(10000, Math.round(x / 10000) * 10000);
    const names = [...BIDDERS];
    const bidders = Array.from({ length: rng.int(AUCTION.bidders[0], AUCTION.bidders[1]) }, () => {
      const who = names.splice(rng.int(0, names.length - 1), 1)[0];
      return { who, max: round(value * rng.range(AUCTION.max[0], AUCTION.max[1])) };
    });
    const id = state.nextId++;
    return {
      id, port, type, look: pickLook(type, yearOf(state.t - age * 365 * D), id), age, condition, name: pickShipName(state, rng, PORTS[port].flag), why: rng.pick(WHY),
      value: round(value), start: round(value * AUCTION.start), step: round(value * AUCTION.step),
      price: 0, leader: null, bidders, out: [], closed: false,
      until: Math.round(state.t + rng.int(AUCTION.days[0], AUCTION.days[1]) * D),
    };
  }
  return null;
}

// Une fois par jour : la vente échue part au meilleur acheteur du dehors ; parfois, une nouvelle vente.
export function auctionDaily(state, rng, notes) {
  const a = state.auction;
  if (a && (a.closed || a.until <= state.t)) {
    if (!a.closed) {
      // Personne dans la partie ne l'a emporté : le mieux placé des acheteurs du dehors.
      const sorted = [...a.bidders].sort((x, y) => y.max - x.max);
      const top = a.leader != null && a.leader !== 'joueur' ? a.leader : sorted[0].who;
      const price = a.leader != null && a.leader !== 'joueur' ? a.price : Math.max(a.start, Math.min(sorted[0].max, (sorted[1]?.max ?? a.start) + a.step));
      news(state, `Enchères à ${portName(a.port)} : le ${a.name} (${SHIP_TYPES[a.type].name.toLowerCase()}) est adjugé à ${top} pour ${money(price)}.`, { kind: 'event' });
    }
    state.auction = null;
    return;
  }
  if (a || oppsFull(state) || !rng.chance(AUCTION.chance)) return;
  const n = newAuction(state, rng);
  if (!n) return;
  state.auction = n;
  const text = `Vente aux enchères à ${portName(n.port)} le ${formatDate(n.until, true)} : le ${n.name}, ${SHIP_TYPES[n.type].name.toLowerCase()} de ${Math.round(n.age)} ans, ${n.why}. Mise à prix ${money(n.start)}.`;
  news(state, text, { kind: 'event', topic: 'opp' });
  for (const co of state.companies) if (co.human && !co.bankrupt) notes.push({ kind: 'auction', company: co.id, text });
}

// Le joueur enchérit (nextBid). Les acheteurs du dehors qui peuvent suivre surenchérissent d'un palier (le plus
// riche en tête) ; ceux qui ne peuvent plus se retirent. Personne ne suit : adjugé, le navire est livré.
// Rend { ok, outcome: 'raised' | 'won', by, price, dropped, ship }.
export function auctionBid(state, rng, companyId) {
  const a = state.auction;
  const company = state.companies[companyId];
  if (!auctionOpen(state)) return fail('La vente est terminée.');
  if (a.out.includes(companyId)) return fail('Vous vous êtes retiré de cette vente.');
  const bid = nextBid(a);
  if (bid > company.cash) return fail(`Il faut ${money(bid)} en caisse pour enchérir (paiement comptant).`);
  a.price = bid;
  a.leader = 'joueur';
  const dropped = a.bidders.filter((b) => !b.gone && b.max < bid + a.step);
  for (const b of dropped) b.gone = true;
  const still = a.bidders.filter((b) => !b.gone).sort((x, y) => y.max - x.max);
  if (still.length) {
    a.price = bid + a.step;
    a.leader = still[0].who;
    return { ok: true, outcome: 'raised', by: still[0].who, price: a.price, dropped: dropped.map((b) => b.who) };
  }
  // Adjugé : payé comptant, livré à quai dans l'état annoncé.
  company.cash -= bid;
  const ship = createShip(state, rng, companyId, a.type, { port: a.port, age: a.age, condition: a.condition, name: a.name, grace: SURVEY.graceBuy, seed: a.id, look: a.look });
  ship.paid = bid;
  winterKit(company, ship); // port d'hiver : classe glace offerte
  a.closed = true;
  takeCrew(state, ship); // l'équipage qui attendait un navire (sim/crewmove.js)
  shipLog(state, ship, `Acheté aux enchères à ${portName(a.port)} pour ${money(bid)}`);
  news(state, `Enchères à ${portName(a.port)} : ${company.name} emporte le ${ship.name} (${SHIP_TYPES[a.type].name.toLowerCase()}) pour ${money(bid)}.`, { company: companyId, kind: 'fleet' });
  return { ok: true, outcome: 'won', price: bid, dropped: dropped.map((b) => b.who), ship };
}
// Se retirer de la vente pour de bon (la carte disparaît pour cette compagnie).
export function auctionQuit(state, companyId) {
  const a = state.auction;
  if (!a) return fail('La vente est terminée.');
  if (!a.out.includes(companyId)) a.out.push(companyId);
  if (a.leader === 'joueur') { a.leader = null; a.price = 0; } // sa dernière enchère tombe
  return { ok: true };
}
