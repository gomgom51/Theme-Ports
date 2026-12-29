// Forcer une vente (QG stratégique, « Pour votre propre victoire » : sim/owntools.js ; sim/warroom.js MOVES.vente ; idée du propriétaire 2026-12-25 : « We should
// be able as the sole master to buy a boat to another player at a very high price (like 5x). […] most of the money goes into
// the crew […] its a grey move. This force buying would allow to weaken the position of players, when sole master is
// struggling to win »). Un acheteur prend un navire à un concurrent qui ne le vend pas, en payant son équipage :
//  Prix : FORCED.price fois la valeur du navire, comptant. Son propriétaire en touche la moitié de la valeur (FORCED.owner) ;
//    l'équipage prend tout le reste, et vient avec le navire (son expérience et ses spécialités aussi).
//  Ce que ça coûte : FORCED.virtue points de vertu, comme briser un concurrent, et c'est toujours un coup bas.
//  Ce que ça rapporte : les actionnaires de la cible prennent peur. Pendant un an, chaque navire pris ajoute à votre prochaine
//    offre de rachat TAKEOVER.odds.scare fois la part de sa flotte qu'il valait (sim/takeover.js scaredBy).
//  Quand : au niveau des rachats (TAKEOVER.minLevel), jamais depuis la liste noire. Un navire à la fois, au plus FORCED.share
//    de la flotte d'un concurrent en un an, en valeur (une tentative compte, même s'il garde le navire), jamais le dernier.
//  La réponse (règle n° 1) : le concurrent est prévenu, il a FORCED.days jours. Il garde le navire en payant sa valeur à
//    l'équipage : l'acheteur est remboursé, sans retrouver sa vertu, et personne ne prend peur. Sinon le navire ne prend plus
//    rien, finit ce qu'il transporte, et change de compagnie au port, cales vides. Perdu entre-temps : l'acheteur est remboursé.
// Aucune défense ne couvre ce coup : la semaine de réponse est la parade. Le prix se compte avec les rachats, hors du bénéfice
// (l'impôt, la promesse aux actionnaires), et contre la cible pour une créance (honours.js onHostile) une fois le navire parti.
// L'état vit dans state.war, comme les autres coups : { move: 'vente', ship, shipName, value, half, price, share, until,
// leaving (préavis passé), done ('won', 'kept' ou 'void'), won (date du départ), used (sa peur a servi à une offre) }.
import { HOURS_PER_DAY, formatDate } from './util.js';
import { book, news, changeVirtue, standing, ownShips, shipById, shipLog, shipTrack, pastShip, fleetName, levelOf } from './core.js';
import { shipValue } from './economy.js';
import { boardHeld, buysLeft, saleFree } from './pact.js';
import { onHostile } from './honours.js';
import { leaveShow } from './boatshow.js';
import { TAKEOVER, outOfTakeovers, mayBuy, maxOffer, takeoverOdds, takeoverPrice, sizeRatio, pendingBid, ownBid, breakOf, ownBreak, reprieveOf } from './takeover.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { money } from './format.js';
import { leaderSigned } from './leadersay.js';

const D = HOURS_PER_DAY;
// Réglages (approuvés par le propriétaire le 2026-12-25, « Let's go with A » ; pas encore mesurés). La peur des actionnaires :
// TAKEOVER.odds.scare, scareMax et scareDays (sim/takeover.js).
export const FORCED = {
  name: 'Forcer une vente', // le coup au QG stratégique (sim/warroom.js MOVES.vente)
  price: 5,       // l'acheteur paie cinq fois la valeur du navire…
  owner: 0.5,     // …son propriétaire touche la moitié de cette valeur, l'équipage tout le reste
  virtue: 10,     // la vertu perdue par navire, gardé ou non par son propriétaire (comme BREAK.virtue)
  days: 7,        // le préavis : une semaine pour garder le navire en payant sa valeur à l'équipage
  share: 0.2,     // au plus un cinquième de la flotte d'un concurrent, en valeur…
  yearDays: 365,  // …en un an
  aiOdds: 0.3,    // l'ordinateur ne force une vente que si sa meilleure offre de rachat a moins de 30 % de chances
  aiKeep: 3,      // l'ordinateur garde son navire s'il a en caisse trois fois ce que cela lui coûte, et un acheteur assez gros en face
};

const sales = (state) => (state.war || []).filter((m) => m.move === 'vente');
// La vente forcée en cours chez cette cible (une à la fois), ou null.
export const saleOn = (state, targetId) => sales(state).find((m) => m.open && m.target === targetId) || null;
// Une vente forcée dont le préavis court encore : son propriétaire peut garder le navire.
export const saleToAnswer = (state, id) => sales(state).find((m) => m.id === id && m.open && !m.leaving) || null;
// La part de la flotte de cette cible que l'acheteur peut encore lui prendre aujourd'hui.
export const shareLeft = (state, byId, targetId) => Math.max(0, FORCED.share - sales(state)
  .filter((m) => m.by === byId && m.target === targetId && m.done !== 'void' && state.t - m.t < FORCED.yearDays * D).reduce((a, m) => a + m.share, 0));

// Pourquoi cet acheteur ne peut forcer aucune vente chez cette cible aujourd'hui (null : il peut).
export function forceWhy(state, byId, targetId) {
  const by = state.companies[byId], tg = state.companies[targetId];
  if (outOfTakeovers(by)) return 'Sur la liste noire, votre compagnie ne peut forcer aucune vente : les autorités la bloqueraient.';
  if (!mayBuy(by)) return 'Cette compagnie ne rachète pas ses concurrents.';
  if (levelOf(by) < TAKEOVER.minLevel) return `Forcer une vente s'ouvre au niveau ${TAKEOVER.minLevel + 1} (${OFFICE_TIERS[TAKEOVER.minLevel].name.toLowerCase()}).`;
  const run = saleOn(state, targetId);
  if (run) return run.by === byId ? `La vente du ${run.shipName} est en cours : un navire à la fois.` : `${state.companies[run.by].name} lui prend déjà le ${run.shipName} : un acheteur à la fois.`;
  if (standing(by).virtue < FORCED.virtue) return `Il faut ${FORCED.virtue} points de vertu : vous en avez ${Math.floor(by.virtue)}.`;
  const ships = ownShips(state, targetId);
  if (!ships.length) return `${tg.name} n'a aucun navire.`;
  if (ships.length === 1) return `${tg.name} n'a plus qu'un navire : le dernier ne se prend pas.`;
  if (!rowsOf(state, by, tg).some((x) => x.fits)) return 'Aucun de ses navires ne tient dans ce que vous pouvez encore lui prendre cette année.';
  return null;
}
// Les navires de la cible, du plus gros au plus petit en valeur : le prix, la part de sa flotte, et pourquoi pas celui-là.
function rowsOf(state, by, tg) {
  const ships = ownShips(state, tg.id).map((ship) => ({ ship, value: shipValue(state, ship) }));
  const fleet = ships.reduce((a, x) => a + x.value, 0), left = shareLeft(state, by.id, tg.id);
  return ships.map(({ ship, value }) => {
    const share = value / fleet, price = Math.round(FORCED.price * value / 10000) * 10000, fits = ships.length > 1 && share <= left + 1e-9;
    const why = ship.hijacked || ship.seized || boardHeld(state, ship) ? 'retenu aujourd\'hui' : !fits ? 'trop gros pour cette année' : by.cash < price ? 'pas assez en caisse' : null;
    return { ship, value: Math.round(value), half: Math.round(FORCED.owner * value), price, share, fits, why };
  }).sort((a, b) => b.share - a.share);
}
export const forceShips = (state, byId, targetId) => rowsOf(state, state.companies[byId], state.companies[targetId]);
// Ce que ce navire changerait au vote (règle n° 1, avant de payer) : les chances à la meilleure offre, aujourd'hui et après, la
// vertu perdue comprise ; pts : les points qu'il ajoute ; able : la cible a de quoi le garder.
export function forceForecast(state, byId, targetId, row) {
  const by = state.companies[byId], tg = state.companies[targetId], at = TAKEOVER.offerMax;
  const now = takeoverOdds(state, by, tg, at), after = takeoverOdds(state, less(by), tg, at, row.share);
  const part = (o) => o.parts.find((x) => x.key === 'scared').v;
  return { now: now.p, after: after.p, pts: Math.round((part(after) - part(now)) * 100), able: tg.cash >= row.value };
}
// Cette compagnie, une fois payée la vertu de n ventes forcées.
const less = (c, n = 1) => ({ ...c, virtue: Math.max(0, standing(c).virtue - n * FORCED.virtue) });

// Un message à un joueur : la liste du jour quand on l'a, sinon il part avec la prochaine journée.
function tell(state, company, kind, text, notes, extra = {}) {
  if (company?.human && !company.bankrupt) (notes || (state.queuedNotes ??= [])).push({ kind, company: company.id, text, ...extra });
}

// Forcer la vente : tout est payé aujourd'hui, et le préavis commence.
export function forceSale(state, byId, targetId, shipId) {
  const why = forceWhy(state, byId, targetId);
  if (why) return { ok: false, msg: why };
  const by = state.companies[byId], tg = state.companies[targetId], x = rowsOf(state, by, tg).find((r) => r.ship.id === shipId);
  if (!x) return { ok: false, msg: 'Ce navire n\'est plus à elle.' };
  if (x.why) return { ok: false, msg: x.fits && by.cash < x.price ? `Il faut ${money(x.price)} en caisse.` : `Le ${x.ship.name} ne peut pas être pris : ${x.why}.` };
  book(state, by, -x.price, 'rachats');
  changeVirtue(by, -FORCED.virtue, 'QG stratégique');
  onHostile(state, by, null, 0); // un coup bas, liste noire en face ou non ; l'argent ne se compte contre la cible qu'au départ du navire
  const until = state.t + FORCED.days * D;
  const m = {
    id: state.nextId++, move: 'vente', route: 'official', by: byId, partner: null, target: targetId, t: state.t, kinds: [], costs: [], level: 1, raw: 1, shield: null,
    price: x.price, paid: { [byId]: x.price }, known: [byId, targetId], open: true, until, leakAt: 0, leaked: false, hits: [], plan: [], end: null,
    ship: shipId, shipName: x.ship.name, value: x.value, half: x.half, share: x.share, leaving: false, done: null, won: null, used: false,
  };
  (state.war ??= []).push(m);
  shipLog(state, x.ship, `${by.name} paie l'équipage pour prendre ce navire : réponse d'ici le ${formatDate(until)}`);
  news(state, `${by.name} force la vente du ${m.shipName} de ${tg.name} : ${money(m.price)}, ${FORCED.price} fois sa valeur, presque tout pour l'équipage. ${tg.name} a une semaine pour le garder.`, { company: byId, kind: 'event' });
  tell(state, tg, 'threat', `${by.name} force la vente du ${m.shipName} : l'équipage est payé pour partir avec. Sans réponse d'ici le ${formatDate(until, true)}, il change de compagnie et vous touchez ${money(m.half)}, la moitié de sa valeur. Pour le garder : ${money(m.value)} à l'équipage.`, null, { saleId: m.id });
  leaderSigned(state, [byId], tg, FORCED.name);
  return { ok: true, move: m };
}

const close = (state, m, done) => { m.done = done; m.open = false; m.end = state.t; };
// Garder le navire : sa valeur à l'équipage ; l'acheteur retrouve son argent, pas sa vertu.
export function keepForced(state, id, notes = null) {
  const m = saleToAnswer(state, id);
  if (!m) return { ok: false, msg: 'Le préavis est passé : ce navire ne peut plus être gardé.' };
  const by = state.companies[m.by], tg = state.companies[m.target];
  if (tg.cash < m.value) return { ok: false, msg: `Il faut ${money(m.value)} en caisse.` };
  book(state, tg, -m.value, 'rachats');
  book(state, by, m.price, 'rachats');
  close(state, m, 'kept');
  news(state, `${tg.name} garde le ${m.shipName} : ${money(m.value)} à son équipage. L'achat forcé de ${by.name} tombe.`, { company: tg.id, kind: 'event' });
  tell(state, by, 'info', `${tg.name} garde le ${m.shipName} en payant son équipage : vos ${money(m.price)} vous sont rendus, pas vos ${FORCED.virtue} points de vertu.`, notes);
  return { ok: true, move: m };
}
// Laisser partir le navire sans attendre la fin du préavis.
export function letForced(state, id) {
  const m = saleToAnswer(state, id);
  if (!m) return { ok: false, msg: 'Le préavis est déjà passé.' };
  m.until = state.t;
  return { ok: true };
}
// Une compagnie de l'ordinateur garde son navire quand elle en a largement les moyens et que l'acheteur est assez gros pour la
// racheter bientôt (la peur de ses actionnaires compte alors) ; sinon elle prend la moitié de sa valeur.
export function wouldKeep(state, m) {
  const by = state.companies[m.by], tg = state.companies[m.target];
  return tg.cash >= FORCED.aiKeep * m.value && mayBuy(by) && sizeRatio(state, by, tg) >= TAKEOVER.size * TAKEOVER.warnAt;
}

// Le navire change de compagnie, avec son équipage : ses comptes repartent de zéro chez l'acheteur, à sa valeur (les quatre
// cinquièmes du prix ont payé un coup, pas un navire : sa rentabilité se juge comme celle des autres).
function handOver(state, m, ship, notes) {
  const by = state.companies[m.by], tg = state.companies[m.target];
  leaveShow(state, tg.id, ship.id);
  pastShip(state, tg, ship, 'vendu de force', m.half);
  tg.cash += m.half; // comme une vente au courtier : ni au bénéfice, ni aux dépenses
  ship.owner = by.id; ship.gift = null; // un prix du Trident ne l'est que pour qui l'a gagné (sim/pact.js pactShips)
  ship.name = fleetName(state, by.id, ship.name, ship.id);
  Object.assign(ship, { boughtT: state.t, paid: m.value, earned: 0, spent: 0, orders: null, captainLimits: null, plan: null, lotBuy: null, aiRetire: null, aiLate: null, guardsNext: false, hurricane: null, fogg: null, st: null });
  shipTrack(state, ship);
  shipLog(state, ship, `${tg.name} le perd : son équipage passe chez ${by.name}`);
  onHostile(state, by, tg, m.price, true); // le coup bas est déjà compté ; l'argent, contre la cible (créance, sim/takeover.js spentAgainst)
  close(state, m, 'won');
  m.won = state.t;
  news(state, `Le ${ship.name} et son équipage quittent ${tg.name} pour ${by.name}.`, { company: by.id, kind: 'fleet' });
  tell(state, by, 'info', `Le ${ship.name} est à vous, avec son équipage. Les actionnaires de ${tg.name} prennent peur : votre prochaine offre d'ici un an a plus de chances.`, notes, { shipId: ship.id });
  tell(state, tg, 'warn', `Le ${m.shipName} et son équipage sont partis chez ${by.name}. Vous touchez ${money(m.half)}.`, notes);
}
// Le navire n'est plus là, ou l'une des deux compagnies : l'acheteur encore debout est remboursé.
function cancel(state, m, notes) {
  const by = state.companies[m.by];
  close(state, m, 'void');
  if (by.bankrupt) return;
  book(state, by, m.price, 'rachats');
  tell(state, by, 'info', `Le ${m.shipName} n'est plus à ${state.companies[m.target].name} : la vente forcée tombe, vos ${money(m.price)} vous sont rendus.`, notes);
}
// Chaque heure (game.stepHour, avec la vente du conseil, entre les navires et leurs ordres) : la réponse au bout du préavis, et le
// départ du navire dès qu'il est libre.
export function forcedSales(state, notes) {
  for (const m of state.war || []) {
    if (m.move !== 'vente' || m.done) continue;
    const by = state.companies[m.by], tg = state.companies[m.target], ship = shipById(state, m.ship);
    if (!ship || ship.owner !== tg.id || tg.bankrupt || by.bankrupt) { cancel(state, m, notes); continue; }
    if (!m.leaving && m.until <= state.t) {
      if (!tg.human && wouldKeep(state, m)) { keepForced(state, m.id, notes); continue; }
      m.leaving = true;
    }
    if (m.leaving && saleFree(ship) && !ship.contraband && !ship.pendingDelivery) handOver(state, m, ship, notes);
  }
}

// ---------- L'ordinateur ----------
// Les conquérantes et les cerveaux de « Seul maître à bord » (sim/brains) : la vente à forcer aujourd'hui, ou null. Seulement contre un
// concurrent deux fois plus petit que leur meilleure offre laisserait à moins de FORCED.aiOdds (« Respect players were already
// bought out in 21 of the 48 recorded games »), et si les navires qu'elles peuvent lui prendre dans l'année portent l'offre
// payable ensuite, vertu perdue comprise, au moins jusque-là : sinon c'est de l'argent jeté. Le plus gros concurrent d'abord.
export function aiForce(state, cid) {
  const c = state.companies[cid];
  if (!mayBuy(c) || levelOf(c) < TAKEOVER.minLevel || buysLeft(c) < 1 || ownBid(state, cid) || ownBreak(state, cid)) return null;
  let best = null;
  for (const tg of state.companies) {
    if (tg === c || tg.bankrupt || sizeRatio(state, c, tg) < TAKEOVER.size || pendingBid(state, tg.id) || breakOf(state, tg.id) || reprieveOf(state, tg)) continue;
    const top = maxOffer(state, cid, tg.id, TAKEOVER.aiReserve);
    if (top == null || takeoverOdds(state, c, tg, top).p >= FORCED.aiOdds || forceWhy(state, cid, tg.id)) continue;
    const left = shareLeft(state, cid, tg.id), take = [];
    let share = 0, cost = 0;
    for (const x of rowsOf(state, c, tg)) {
      if (x.why || share + x.share > left + 1e-9) continue;
      take.push(x); share += x.share; cost += x.price;
      const offer = maxOffer(state, cid, tg.id, TAKEOVER.aiReserve, cost), next = less(c, take.length);
      if (offer == null || standing(c).virtue < take.length * FORCED.virtue) break;
      const p = takeoverOdds(state, next, tg, offer, share).p;
      if (p < FORCED.aiOdds) continue;
      const worth = takeoverPrice(state, tg);
      if (!best || worth > best.worth) best = { target: tg, row: take[0], ships: take.length, p, worth };
      break;
    }
  }
  return best;
}
// Une compagnie sans cerveau, une fois par mois, après ses offres de rachat (game.js, à côté de aiTakeover).
export function aiForcedSale(state, company) {
  if (company.human) return;
  const k = aiForce(state, company.id);
  if (k) forceSale(state, company.id, k.target.id, k.row.ship.id);
}
