// Coups bas entre compagnies (les coups contre un concurrent sont au QG stratégique, sim/warroom.js, depuis le 2026-12-20).
//  - Débauchage d'un chargeur : de l'argent pour qu'il rompe avec son partenaire fidèle.
//  - Informateurs : qui joue sous la table contre vous au QG stratégique, quels navires rivaux cachent un colis (et
//    dénonciation à la douane, avec une prime si la saisie a lieu).
// Règle du jeu (règle n° 1) : chaque coup est rapporté à sa cible ; l'informateur dit qui est derrière.
import { PORTS } from '../data/ports.js';
import { CLIENTS } from '../data/clients.js';
import { corruption } from '../data/sanctions.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { book, news, changeVirtue, shipLog, shipsOf, netWorth, rivalsOf, queueNote } from './core.js';
import { bestFrac } from './victory.js';
import { relationOf, clientRel, LOYAL } from './clients.js';
import { onHostile } from './honours.js';
import { money, pctOf, numMax1 } from './format.js';
import { familyOn, familyEnd } from './order.js';
import { styleOf, aiMisses, STYLE_SAFE_CASH } from '../data/aistyles.js';
import { leaderSay } from './leadersay.js';

const D = HOURS_PER_DAY;
export const EXPOSE = { poach: 0.15 }; // débauchage d'un chargeur : risque que l'affaire s'ébruite
export const SCANDAL = { poach: { rep: 6, fine: 0 } }; // ce que coûte l'affaire quand elle s'ébruite : points de vertu, amende
export const TIP_DETECT = 0.8; // fouille quasi certaine d'un navire dénoncé
export const TIP_REWARD = 0.15; // prime de l'informateur : part de l'amende
export const TIP_DAYS = 60; // jours où un navire dénoncé reste attendu par la douane
// Dénoncer une cargaison noire (choix du propriétaire 2026-12-09 : l'outil d'une compagnie honnête contre l'ombre, « it
// needs to be reasonable ») : × k les chances de fouille, au plus cap (jamais moins que sans tuyau), pendant days jours ;
// prix fixe, vertu gagnée, une fois par an et par rivale, un seul tuyau à la fois sur une compagnie.
export const TIP_DARK = { k: 1.5, cap: 0.6, days: 60, price: 3e6, virtue: 2, every: 365 };

export const intelPrice = (port) => Math.round((60000 + 60000 * (1 - corruption(PORTS[port].flag))) / 10000) * 10000;

// Débaucher un chargeur : il rompt avec son partenaire le plus fidèle (s'il n'est pas vous).
export function topPartner(state, clientId, exceptId = -1) {
  let best = null;
  for (const c of state.companies) {
    if (c.bankrupt || c.id === exceptId) continue;
    const r = relationOf(c, clientId);
    if (r.loyalty >= LOYAL && (!best || r.loyalty > best.loyalty)) best = { id: c.id, loyalty: r.loyalty };
  }
  return best;
}
// Les partenariats sont publics : les compagnies adorent les annoncer.
export function officialPartners(state, clientId) {
  return state.companies.filter((c) => !c.bankrupt && relationOf(c, clientId).loyalty >= LOYAL)
    .sort((a, b) => relationOf(b, clientId).loyalty - relationOf(a, clientId).loyalty);
}
export function poachPrice(state, clientId, loyalty) {
  return Math.round(((150000 + 60000 * loyalty) * clientRel(state, clientId) / 70) / 10000) * 10000;
}
export function poachClient(state, rng, byId, clientId) {
  const by = state.companies[byId], C = CLIENTS[clientId];
  const tp = topPartner(state, clientId, byId);
  if (!by || !C || !tp) return { ok: false, msg: 'Ce chargeur n\'a pas de partenaire à qui le prendre.' };
  const price = poachPrice(state, clientId, tp.loyalty);
  if (by.cash < price) return { ok: false, msg: `Il faut ${money(price)} en caisse.` };
  const rival = state.companies[tp.id];
  book(state, by, -price, 'divers');
  onHostile(state, by, rival, price);
  rival.clients[clientId].loyalty = 0;
  for (const c of state.contracts) if (c.client === clientId && c.reservedFor === rival.id && c.takenBy === null) { c.reservedFor = null; c.reservedUntil = 0; }
  by.clients ??= {};
  const mine = (by.clients[clientId] ??= { loyalty: 0, deliveries: 0, grudgeUntil: 0, incidents: 0 });
  mine.loyalty = Math.min(10, mine.loyalty + 2);
  const leaked = rng.chance(EXPOSE.poach);
  if (leaked) {
    changeVirtue(by, -SCANDAL.poach.rep, 'scandales');
    news(state, `${by.name} aurait versé des fonds à ${C.name} pour lui faire rompre son partenariat avec ${rival.name}.`, { company: by.id, kind: 'event' });
    queueNote(state, rival, 'info', `${C.name} rompt son partenariat avec vous : ${by.name} l'a acheté, l'affaire s'est ébruitée.`);
    queueNote(state, by, 'scandal', `L'affaire avec ${C.name} s'est ébruitée : vertu −${SCANDAL.poach.rep}.`);
  } else {
    queueNote(state, rival, 'info', `${C.name} rompt son partenariat avec vous : une offre plus généreuse, dit-on.`);
  }
  return { ok: true, price, rival: rival.id, leaked };
}

// Informateur (il faut un navire dans ce port) : qui joue sous la table contre vous au QG stratégique (state.war, sim/warroom.js :
// données simples, lues ici sans importer le module) et navires rivaux qui cachent un colis.
export function buyIntel(state, cid, port) {
  const company = state.companies[cid];
  if (!shipsOf(state, cid).some((s) => s.status === 'port' && s.port === port)) return { ok: false, msg: 'Il faut un navire à quai dans ce port.' };
  const price = intelPrice(port);
  if (company.cash < price) return { ok: false, msg: `Il faut ${money(price)} en caisse.` };
  book(state, company, -price, 'divers');
  const moves = (state.war || []).filter((m) => m.open && m.target === cid);
  for (const m of moves) if (!m.known.includes(cid)) m.known.push(cid);
  const traffickers = state.ships.filter((s) => s.owner !== cid && (s.contraband || (s.dark && s.dark.kind !== 'supply')) && !state.companies[s.owner].bankrupt)
    .map((s) => ({ shipId: s.id, name: s.name, company: s.owner, dark: !s.contraband, to: (s.contraband || s.dark).to, next: s.voyage?.to || s.port, tipped: !!(s.tip && s.tip.until > state.t) }));
  company.intel = { t: state.t, port, moves: moves.map((m) => m.id), traffickers };
  return { ok: true, price, moves, traffickers };
}
// Douane achetée (sim/family.js) : la prévenir d'un colis ou d'une cargaison noire de cette compagnie ne sert à rien (null : elle écoute).
const customsBought = (state, rival) => (familyOn(state, 'douane', rival.id)
  ? `${rival.name} a acheté la douane jusqu'au ${formatDate(familyEnd(state, 'douane', rival.id))} : la prévenir ne servirait à rien.` : null);
// Peut-on dénoncer le colis de ce navire ? (raison sinon)
export function tipOffCheck(state, cid, ship) {
  if (!ship?.contraband || ship.owner === cid) return 'Ce navire ne transporte plus rien de suspect.';
  return customsBought(state, state.companies[ship.owner]);
}
// Dénoncer un navire rival à la douane : fouille quasi certaine à ses prochaines escales.
export function tipOff(state, cid, shipId) {
  const ship = state.ships.find((s) => s.id === shipId), why = tipOffCheck(state, cid, ship);
  if (why) return { ok: false, msg: why };
  ship.tip = { by: cid, until: state.t + TIP_DAYS * D };
  queueNote(state, state.companies[ship.owner], 'threat', `Rumeurs : quelqu'un aurait parlé à la douane du colis caché à bord du ${ship.name}. Il sera presque sûrement fouillé à sa prochaine escale (environ ${Math.round(TIP_DETECT * 100)} %). Vous pouvez jeter le colis par-dessus bord.`, { shipId: ship.id });
  return { ok: true };
}
export const tipped = (state, ship) => !!(ship.tip && !ship.tip.dark && ship.tip.until > state.t);
export const tippedDark = (state, ship) => !!(ship?.tip?.dark && ship.tip.until > state.t);
// Chances de fouille d'une cargaison noire, tuyau compris (l'écran et le tirage lisent la même chose).
export const tipK = (state, ship, p) => (tippedDark(state, ship) && p < TIP_DARK.cap ? Math.min(TIP_DARK.cap, p * TIP_DARK.k) : p);
// Peut-on dénoncer la cargaison noire de ce navire ? (raison sinon)
export function tipDarkCheck(state, cid, ship) {
  const by = state.companies[cid];
  if (!ship?.dark || ship.owner === cid) return 'Ce navire ne transporte plus rien de suspect.';
  if (ship.dark.kind === 'supply') return 'La marine s\'occupe des pirates, pas la douane.'; // on paie la marine pour l'attendre (sim/supplies.js)
  const rival = state.companies[ship.owner];
  if (shipsOf(state, rival.id).some((s) => tippedDark(state, s))) return `La douane surveille déjà un navire de ${rival.name}.`;
  const bought = customsBought(state, rival); // le tuyau ne servirait à rien, il ne se vend pas
  if (bought) return bought;
  const next = by.tipT?.[rival.id] ?? -Infinity;
  if (state.t < next) return `Vous avez déjà dénoncé ${rival.name} cette année (de nouveau le ${formatDate(next)}).`;
  if (by.cash < TIP_DARK.price) return `Il faut ${money(TIP_DARK.price)} en caisse.`;
  return null;
}
export function tipDark(state, cid, shipId) {
  const ship = state.ships.find((s) => s.id === shipId), by = state.companies[cid];
  const why = tipDarkCheck(state, cid, ship);
  if (why) return { ok: false, msg: why };
  book(state, by, -TIP_DARK.price, 'divers');
  changeVirtue(by, TIP_DARK.virtue, 'dénonciations');
  onHostile(state, by, state.companies[ship.owner], TIP_DARK.price, true); // dépensé contre elle (créance, sim/takeover.js), sans être un coup bas
  (by.tipT ??= {})[ship.owner] = state.t + TIP_DARK.every * D;
  ship.tip = { by: cid, until: state.t + TIP_DARK.days * D, dark: true };
  queueNote(state, state.companies[ship.owner], 'threat', `Rumeurs : quelqu'un aurait parlé à la douane de la cargaison du ${ship.name}. Jusqu'au ${formatDate(ship.tip.until)}, ses chances d'être fouillé sont multipliées par ${numMax1(TIP_DARK.k)} (au plus ${pctOf(TIP_DARK.cap)}) : regardez-les avant chaque escale.`);
  return { ok: true };
}
// Saisie d'un navire dénoncé : la prime revient à l'informateur.
export function tipReward(state, ship, fine) {
  if (!tipped(state, ship)) return;
  const by = state.companies[ship.tip.by];
  ship.tip = null;
  if (!by || by.bankrupt) return;
  const reward = Math.round(fine * TIP_REWARD / 1000) * 1000;
  book(state, by, reward, 'divers');
  queueNote(state, by, 'paid', `Votre tuyau a payé : la douane a saisi le colis du ${ship.name}. Prime d'informateur : ${money(reward)}.`, { amount: reward });
  leaderSay(state, state.companies[ship.owner], by, 'seized', { ship: ship.name }); // un dirigeant saisi réagit, sans savoir qui
}
export function jettison(state, shipId) {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship?.contraband) return { ok: false, msg: 'Pas de colis à bord.' };
  ship.contraband = null;
  ship.tip = null;
  shipLog(state, ship, 'Colis jeté par-dessus bord');
  return { ok: true };
}

// Chaque jour : les messages différés (de ce module, du QG stratégique, des gangs…) partent avec la journée.
export function plotsDaily(state, notes) {
  if (state.queuedNotes?.length) { notes.push(...state.queuedNotes); state.queuedNotes = []; }
}

// ---------- IA ----------
// Une fois par mois : débaucher un chargeur ; une compagnie vertueuse dénonce la cargaison noire de la liste noire. Ses
// coups contre un concurrent sont au QG stratégique (sim/warroom.js aiWar).
export const AI_POACH_CHANCE = 0.04;
// Le concurrent à abattre : celui qui approche d'une victoire, sinon le plus riche.
function aiTarget(state, company, rivals) {
  if (company.ai?.leaning === 'conquerant') {
    const prey = rivals.filter((c) => (c.level ?? 0) <= (company.level ?? 0)).sort((a, b) => netWorth(state, a.id) * (1 + (a.confidence ?? a.reputation) / 50) - netWorth(state, b.id) * (1 + (b.confidence ?? b.reputation) / 50))[0];
    if (prey) return { c: prey, f: bestFrac(state, prey) };
  }
  let lead = null;
  for (const c of rivals) {
    const f = bestFrac(state, c);
    if (f >= 0.6 && (!lead || f > lead.f)) lead = { c, f };
  }
  if (lead) return lead;
  const rich = rivals.reduce((a, b) => (netWorth(state, b.id) > netWorth(state, a.id) ? b : a));
  return netWorth(state, rich.id) >= netWorth(state, company.id) * 0.8 ? { c: rich, f: bestFrac(state, rich) } : null; // on ne s'attaque pas aux petits
}
export function aiPlots(state, rng, company) {
  if (company.bankrupt) return;
  const S = styleOf(company);
  if (company.ai?.leaning === 'vertueux' && company.cash > TIP_DARK.price * 3) {
    const ship = state.ships.find((s) => s.dark && s.dark.kind !== 'supply' && s.owner !== company.id && state.companies[s.owner].blacklisted && bestFrac(state, state.companies[s.owner]) >= 0.5
      && !tipDarkCheck(state, company.id, s));
    if (ship && !aiMisses(state, rng)) tipDark(state, company.id, ship.id);
  }
  if (company.cash < 2.5e6 || company.ai?.leaning === 'vertueux') return; // un vertueux ne débauche pas
  const rivals = rivalsOf(state, company.id);
  if (!rivals.length) return;
  const aim = aiTarget(state, company, rivals);
  if (!aim) return;
  const attack = company.cash > STYLE_SAFE_CASH ? S.attack : Math.min(1, S.attack); // un requin fragile ne se ruine pas en coups
  if (rng.chance(AI_POACH_CHANCE * attack)) {
    const ids = Object.keys(CLIENTS).filter((id) => { const tp = topPartner(state, id, company.id); return tp && tp.id === aim.c.id && tp.loyalty >= 6; });
    if (ids.length) poachClient(state, rng, company.id, rng.pick(ids));
  }
}
