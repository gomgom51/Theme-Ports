// Rachat d'une compagnie concurrente, par tranches de parts (choix du propriétaire, 2026-12-01).
//  Prix : valeur nette × (1 + confiance / 50). Les actionnaires d'une compagnie réputée font confiance à leur
//    dirigeant : ils ne la cèdent pas au prix de ses actifs.
//  Tranches : on achète 10 % des parts à la fois, une tranche par mois au plus, payée comptant avec sa trésorerie
//    nette (liquidités moins dettes et prêts sur cargaison) : pas d'emprunt. Une tranche coûte 10 % du prix du jour,
//    plus cher à mesure que les vendeurs se font rares (÷ la part des parts qui se vendent). La moitié de chaque
//    paiement entre dans la caisse de la cible (le reste va aux porteurs qui vendent).
//  Fidèles : une part des actionnaires ne vend jamais. Compagnie en règle : sa confiance ÷ 5 (20 % au plus) ;
//    compagnie de l'ombre : son infamie connue × 0,6 (le dossier secret ne compte pas). Si les fidèles retiennent
//    plus de quatre tranches, le contrôle est hors d'atteinte. Une compagnie de la liste noire ne se rachète pas
//    (ses parts sont sous sanctions) : il ne reste qu'à la ruiner.
//  Contrôle : à la sixième tranche (51 %), le racheteur reprend tout, sans rien payer de plus : navires, commandes,
//    contrats en cours, liquidités et dettes, ses chargeurs (la meilleure fidélité des deux) ; sa réputation se
//    rapproche de celle de la cible.
//  Conditions : être au moins au niveau de la cible (maturité) ; un seul acheteur à la fois par compagnie.
//  La cible apprend chaque tranche. Elle peut racheter une tranche au prix du jour, ou demander six mois à ses
//    actionnaires (chance affichée, selon sa confiance ; une demande par tranche) : plus aucune tranche d'ici là.
import { takeoverDiscount, embargoPenalty, HOME } from './home.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { netWorth, cargoLoans, fleetValue, shipsOf, news, book, standing, changeTrust, changeVirtue, levelOf, fleetName } from './core.js';
import { onEliminated } from './honours.js';
import { crossesLine } from './shadow.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { money } from './format.js';
import { styleOf } from '../data/aistyles.js';

const D = HOURS_PER_DAY;
export const TAKEOVER = {
  repK: 50,              // prix = valeur nette × (1 + confiance / 50)
  minWorth: 1e6,         // une compagnie au bord du gouffre vaut au moins cela pour ses actionnaires
  slice: 0.1,            // une tranche : 10 % des parts
  control: 6,            // tranches qui donnent le contrôle (51 %)
  everyDays: 30,         // au plus une tranche par mois
  inject: 0.5,           // part de chaque paiement versée dans la caisse de la cible
  loyalTrust: 0.002,     // fidèles d'une compagnie en règle : confiance ÷ 5 (en %)…
  loyalTrustMax: 0.2,    // … 20 % au plus
  loyalInfamy: 0.006,    // fidèles d'une compagnie de l'ombre : infamie connue × 0,6 (en %)
  reprieveDays: 180,     // « donnez-moi six mois pour redresser la barre »
  reprieveBase: 0.3, reprieveRep: 0.006, reprieveRepeat: 0.25,
  repBlend: 0.5,         // poids de la réputation de la cible (pondérée par la taille des flottes)
  aiChance: 0.3,         // chaque mois, chance qu'une IA qui le peut commence à acheter les parts d'un concurrent
  aiMaxRatio: 1.8,       // l'IA ne vise pas une compagnie qui vaut plus de 1,8 fois sa valeur nette
  aiMaxRatioBold: 2.9,   // une conquérante va jusqu'à 2,9 fois (presque toute réputation)
  aiReserve: 1.3,        // et garde 30 % de marge sur les tranches qui lui manquent
  aiReserveBold: 1.1,    // une conquérante, 10 %
  aiDefendCash: 2.5,     // une IA visée rachète une tranche quand sa trésorerie nette en couvre 2,5
  aiAskFrom: 3,          // et demande six mois dès que l'acheteur détient 3 tranches
  riskWarnDays: 365,     // « X a de quoi prendre votre contrôle » : au plus une fois par an et par concurrent
};
export const SLICES = Math.round(1 / TAKEOVER.slice); // 10 tranches en tout

export const netCash = (state, c) => c.cash - c.debt - cargoLoans(state, c.id);
const round10k = (v) => Math.round(v / 10000) * 10000;
// Le prix de toute la compagnie (base des tranches) ; place financière : banquiers et avocats sur place.
export function takeoverPrice(state, target, buyer = null) {
  const k = 1 + standing(target).confidence / TAKEOVER.repK; // la confiance fait la valeur
  const discount = buyer ? takeoverDiscount(buyer) : 0;
  return round10k(Math.max(TAKEOVER.minWorth, netWorth(state, target.id)) * k * (1 - discount));
}
// Part des actionnaires qui ne vendent jamais (0..0,9).
export function loyalShare(c) {
  const clean = Math.min(TAKEOVER.loyalTrustMax, standing(c).confidence * TAKEOVER.loyalTrust);
  return Math.min(0.9, Math.max(clean, (c.infamy || 0) * TAKEOVER.loyalInfamy));
}
// Tranches que des porteurs vendraient (fidèles exclus).
export const freeSlices = (c) => Math.floor((1 - loyalShare(c)) * SLICES + 1e-9);
// Les parts d'une compagnie détenues par un acheteur (un seul à la fois) : { by, n, paid, since, last, asked }.
// Une compagnie de la liste noire n'en détient plus aucune, et les siennes ne se vendent plus : ces parts-là ne
// comptent plus (takeoverDaily les rend à l'acheteur, à leur prix d'achat ; choix du propriétaire, 2026-12-01).
export const stakeOf = (state, target) => {
  const st = target.stake, by = st && state.companies[st.by];
  return st && by && !target.bankrupt && !by.bankrupt && !target.blacklisted && !by.blacklisted ? st : null;
};
export const heldBy = (state, target, buyerId) => (stakeOf(state, target)?.by === buyerId ? target.stake.n : 0);
// Prix d'une tranche : 10 % du prix du jour, ÷ la part des parts qui se vendent.
export const slicePrice = (state, target, buyer = null) => round10k(takeoverPrice(state, target, buyer) * TAKEOVER.slice / (1 - loyalShare(target)));
// Ce qu'il faudrait encore payer pour le contrôle, au prix du jour.
export const controlCost = (state, target, buyer) => Math.max(0, TAKEOVER.control - heldBy(state, target, buyer.id)) * slicePrice(state, target, buyer);
export const reprieveOf = (state, c) => (c.reprieve && c.reprieve.until > state.t ? c.reprieve : null);
export const reprieveChance = (c) => Math.max(0.05, Math.min(0.95, TAKEOVER.reprieveBase + standing(c).confidence * TAKEOVER.reprieveRep - (c.reprieve?.n || 0) * TAKEOVER.reprieveRepeat));

// Peut-on acheter une tranche de cette compagnie ? (raison sinon, et de quoi l'afficher)
// month : false pour ignorer l'attente d'un mois entre deux tranches (peut-on encore prendre le contrôle ?).
export function canBuySlice(state, buyerId, targetId, { month = true } = {}) {
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  if (!buyer || !target || buyer === target || buyer.bankrupt) return { ok: false, why: 'Rachat impossible.' };
  if (target.bankrupt) return { ok: false, why: target.absorbed ? 'Cette compagnie a déjà été rachetée.' : 'Cette compagnie a fait faillite.' };
  const held = heldBy(state, target, buyerId), free = freeSlices(target), price = slicePrice(state, target, buyer), cash = netCash(state, buyer);
  const last = held + 1 >= TAKEOVER.control; // la tranche du contrôle
  // Place financière qui prend le contrôle d'une compagnie d'un pays sous embargo : amende et expulsion (home.js),
  // sur tout ce qu'elle a payé ; annoncée dès la première tranche (règle n° 1).
  const embargo = embargoPenalty(buyer, target, (stakeOf(state, target)?.by === buyerId ? target.stake.paid : 0) + Math.max(1, TAKEOVER.control - held) * price);
  const base = { price, cash, held, free, last, embargo, loyal: loyalShare(target), ok: false };
  if (target.blacklisted) return { ...base, why: 'Sur la liste noire : ses parts sont sous sanctions, personne ne peut les acheter. Il ne reste qu\'à la ruiner.' };
  if (buyer.blacklisted) return { ...base, why: 'Sur la liste noire, votre compagnie ne peut acheter aucune part : les autorités bloqueraient la vente. Il reste à ruiner vos concurrents.' };
  if (levelOf(buyer) < levelOf(target)) return { ...base, why: `Il faut être au moins au niveau ${levelOf(target) + 1} (${OFFICE_TIERS[levelOf(target)].name.toLowerCase()}) pour acheter les parts d'une compagnie de ce niveau.` };
  const rp = reprieveOf(state, target);
  if (rp) return { ...base, why: `Ses actionnaires ont accordé six mois à son dirigeant : aucune tranche avant le ${formatDate(rp.until, true)}.`, reprieve: rp };
  const st = stakeOf(state, target);
  if (st && st.by !== buyerId) return { ...base, why: `${state.companies[st.by].name} achète déjà ses parts (elle en détient ${Math.round(st.n * TAKEOVER.slice * 100)} %) : un seul acheteur à la fois.`, rival: st.by };
  if (free < TAKEOVER.control) return { ...base, why: `Ses actionnaires fidèles (${Math.round(base.loyal * 100)} %) ne vendront jamais : les ${TAKEOVER.control} tranches du contrôle sont hors d'atteinte.`, blocked: true };
  if (month && st && state.t < st.last + TAKEOVER.everyDays * D) return { ...base, why: `Une tranche par mois : la prochaine dès le ${formatDate(st.last + TAKEOVER.everyDays * D, true)}.`, next: st.last + TAKEOVER.everyDays * D };
  const need = price + (last ? embargo?.fine || 0 : 0);
  if (cash < need) {
    const have = money(Math.max(0, cash));
    return { ...base, short: true, why: last && embargo
      ? `Il faut ${money(need)} de trésorerie nette, amende comprise (liquidités moins dettes et prêts sur cargaison) : une tranche se paie comptant, sans emprunt. Vous en avez ${have}.`
      : `Il faut ${money(need)} de trésorerie nette (liquidités moins dettes et prêts sur cargaison) : une tranche se paie comptant, sans emprunt. Vous en avez ${have}.` };
  }
  return { ...base, ok: true };
}

// Ce que le contrôle changerait pour le racheteur (aperçu avant d'acheter une tranche).
export function takeoverPreview(state, buyerId, targetId) {
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  const vb = fleetValue(state, buyer.id), vt = fleetValue(state, target.id);
  const w = TAKEOVER.repBlend * (vt / Math.max(1, vb + vt));
  return {
    cost: controlCost(state, target, buyer), worth: netWorth(state, target.id), ships: shipsOf(state, target.id).length,
    cash: target.cash, debt: target.debt + cargoLoans(state, target.id),
    confidence: standing(buyer).confidence * (1 - w) + standing(target).confidence * w, virtue: buyer.virtue * (1 - w) + target.virtue * w,
    get rep() { return Math.min(this.confidence, this.virtue); }, infamy: (buyer.infamy || 0) + (target.infamy || 0) * w,
  };
}

// Le contrôle : le racheteur reprend tout, sans rien payer de plus (paid : ce que ses tranches lui ont coûté).
function executeTakeover(state, buyerId, targetId, paid, embargo, notes = null) {
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  const pv = takeoverPreview(state, buyerId, targetId);
  // Argent : les liquidités et les dettes de la cible passent au racheteur.
  book(state, buyer, target.cash, 'rachats');
  buyer.debt += target.debt;
  // Navires, commandes, contrats en cours, paiements à encaisser.
  for (const s of state.ships) if (s.owner === target.id) { s.owner = buyer.id; s.name = fleetName(state, buyer.id, s.name, s.id); s.aiRetire = null; } // pas deux noms pareils dans la flotte ; le racheteur décide seul de ses ventes
  for (const o of state.orders || []) if (o.owner === target.id) o.owner = buyer.id;
  for (const c of state.contracts) { if (c.takenCo === target.id) c.takenCo = buyer.id; if (c.reservedFor === target.id) c.reservedFor = buyer.id; } // takenBy désigne le navire, qui change de main
  for (const p of state.payments || []) if (p.company === target.id) p.company = buyer.id;
  for (const r of state.receivables || []) if (r.company === target.id) r.company = buyer.id;
  // Chargeurs : la meilleure fidélité des deux ; réseau de ports et de prêteurs.
  buyer.clients ??= {};
  for (const [id, r] of Object.entries(target.clients || {})) {
    const mine = (buyer.clients[id] ??= { loyalty: 0, deliveries: 0, grudgeUntil: 0, incidents: 0 });
    mine.loyalty = Math.max(mine.loyalty, r.loyalty); mine.deliveries += r.deliveries || 0;
  }
  buyer.portsServed = [...new Set([...(buyer.portsServed || []), ...(target.portsServed || [])])];
  for (const [p, n] of Object.entries(target.lenders || {})) (buyer.lenders ??= {})[p] = (buyer.lenders[p] || 0) + n;
  // Réputation et infamie : celles de la cible déteignent (la variation est notée au bilan du mois, cause « rachat »).
  buyer.infamy = pv.infamy;
  changeTrust(buyer, pv.confidence - buyer.confidence, 'rachat'); changeVirtue(buyer, pv.virtue - buyer.virtue, 'rachat');
  // Les coups bas de la cible et contre elle s'arrêtent ; les parts qu'elle détenait ailleurs retournent aux porteurs.
  for (const p of state.plots || []) if ((p.by === target.id || p.target === target.id) && p.until > state.t) p.until = state.t;
  for (const o of state.companies) if (o.stake?.by === target.id) o.stake = null;
  target.stake = null;
  target.cash = 0; target.debt = 0;
  target.bankrupt = true;
  target.absorbed = { by: buyer.id, t: state.t, price: paid };
  onEliminated(state, target, buyer.id);
  news(state, `${buyer.name} prend le contrôle de ${target.name} : sa flotte de ${pv.ships} navire(s) passe sous ses couleurs.`, { company: buyer.id, kind: 'event' });
  // Place financière qui a pris une compagnie d'un pays sous embargo : amende, et expulsion vers ce pays.
  if (embargo) {
    const F = FLAGS[PORTS[embargo.port].flag];
    book(state, buyer, -embargo.fine, 'sinistres');
    buyer.homePort = embargo.port; buyer.flag = PORTS[embargo.port].flag;
    const base = F.rating * 0.5 + 25;
    changeTrust(buyer, (standing(buyer).confidence * 0.7 + base * 0.3) - buyer.confidence, 'changement de pavillon');
    changeVirtue(buyer, (buyer.virtue * 0.7 + base * 0.3) - buyer.virtue - HOME.embargoVirtue, 'douanes et amendes');
    news(state, `Sanctions : ${buyer.name} paie ${money(embargo.fine)} d'amende pour avoir pris une compagnie de ${F.name}, et doit quitter sa place financière : son siège part à ${PORTS[embargo.port].name}.`, { company: buyer.id, kind: 'event' });
    if (notes && buyer.human) notes.push({ kind: 'info', company: buyer.id, text: `Sanctions : amende de ${money(embargo.fine)} et expulsion. Votre siège est désormais à ${PORTS[embargo.port].name} (pavillon ${F.name}).` });
  }
  if (notes) {
    if (buyer.human) notes.push({ kind: 'takeover', company: buyer.id, other: target.id, text: `Vous prenez le contrôle de ${target.name} (${money(paid)} en ${TAKEOVER.control} tranches) : sa flotte de ${pv.ships} navire(s) rejoint la vôtre.` });
    if (target.human) notes.push({ kind: 'absorbed', company: target.id, other: buyer.id, text: `${buyer.name} détient désormais ${Math.round(TAKEOVER.control * TAKEOVER.slice * 100)} % de vos parts et prend le contrôle de votre compagnie : la partie est finie pour ${target.name}.` });
  }
  return { ok: true, ships: pv.ships, control: true };
}

// Acheter une tranche : la moitié du prix entre dans la caisse de la cible ; la sixième donne le contrôle.
export function buySlice(state, buyerId, targetId, notes = null) {
  const chk = canBuySlice(state, buyerId, targetId);
  if (!chk.ok) return { ok: false, msg: chk.why };
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  book(state, buyer, -chk.price, 'rachats');
  book(state, target, chk.price * TAKEOVER.inject, 'rachats');
  const st = stakeOf(state, target) || { by: buyerId, n: 0, paid: 0, since: state.t };
  target.stake = { ...st, n: st.n + 1, paid: st.paid + chk.price, last: state.t, asked: false };
  const n = target.stake.n, first = !target.hostileSeen;
  target.hostileSeen = true;
  if (n >= TAKEOVER.control) return { ...executeTakeover(state, buyerId, targetId, target.stake.paid, chk.embargo, notes), price: chk.price };
  const pc = Math.round(n * TAKEOVER.slice * 100);
  news(state, `${buyer.name} achète une tranche des parts de ${target.name} : elle en détient ${pc} % (contrôle à ${TAKEOVER.control} tranches).`, { company: buyer.id, kind: 'event' });
  if (notes && target.human) notes.push({ kind: 'stake', company: target.id, other: buyer.id, first, text: `${buyer.name} achète une tranche de vos parts : elle en détient ${pc} %. À ${TAKEOVER.control} tranches, elle prendra le contrôle de votre compagnie. ${money(chk.price * TAKEOVER.inject)} entrent dans votre caisse.` });
  return { ok: true, price: chk.price, n };
}

// La cible rachète une tranche à son acheteur, au prix du jour, payée comptant.
export function canBuyBack(state, targetId) {
  const target = state.companies[targetId], st = target && stakeOf(state, target);
  if (!st) return { ok: false, why: 'Personne ne détient vos parts.' };
  const price = slicePrice(state, target, state.companies[st.by]), cash = netCash(state, target);
  if (cash < price) return { ok: false, price, why: `Il faut ${money(price)} de trésorerie nette (liquidités moins dettes et prêts sur cargaison). Vous en avez ${money(Math.max(0, cash))}.` };
  return { ok: true, price };
}
export function buyBack(state, targetId, notes = null) {
  const chk = canBuyBack(state, targetId);
  if (!chk.ok) return { ok: false, msg: chk.why };
  const target = state.companies[targetId], st = target.stake, buyer = state.companies[st.by];
  book(state, target, -chk.price, 'rachats');
  book(state, buyer, chk.price, 'rachats');
  const n = st.n - 1;
  target.stake = n > 0 ? { ...st, n, paid: st.paid * (n / st.n) } : null;
  news(state, n ? `${target.name} rachète une tranche de ses parts à ${buyer.name} : il lui en reste ${Math.round(n * TAKEOVER.slice * 100)} %.` : `${target.name} rachète sa dernière tranche à ${buyer.name}, qui ne détient plus aucune de ses parts.`, { company: target.id, kind: 'event' });
  if (notes && buyer.human) notes.push({ kind: 'info', company: buyer.id, text: `${target.name} vous rachète une tranche de ses parts (${money(chk.price)} pour vous) : vous en détenez ${Math.round(n * TAKEOVER.slice * 100)} %.` });
  return { ok: true, price: chk.price, n };
}

// La cible demande six mois à ses actionnaires (une fois par tranche achetée contre elle).
export function askReprieve(state, rng, targetId) {
  const c = state.companies[targetId], st = c && stakeOf(state, c);
  if (!st) return { ok: false, msg: 'Personne n\'achète vos parts.' };
  if (st.asked) return { ok: false, msg: 'Vous avez déjà demandé un délai depuis la dernière tranche.' };
  if (reprieveOf(state, c)) return { ok: false, msg: 'Vos actionnaires vous ont déjà donné six mois.' };
  const p = reprieveChance(c);
  st.asked = true;
  if (!rng.chance(p)) return { ok: true, granted: false, chance: p };
  c.reprieve = { until: state.t + TAKEOVER.reprieveDays * D, n: (c.reprieve?.n || 0) + 1 };
  news(state, `Les actionnaires de ${c.name} donnent six mois à leur dirigeant : ${state.companies[st.by].name} ne peut plus acheter de leurs parts d'ici là.`, { company: c.id, kind: 'event' });
  return { ok: true, granted: true, chance: p, until: c.reprieve.until };
}

// Pourrait-elle prendre le contrôle de cette compagnie avec sa trésorerie nette ? (sans attendre le mois)
export function couldControl(state, buyer, target) {
  const chk = canBuySlice(state, buyer.id, target.id, { month: false });
  return (chk.ok || chk.short) && chk.cash >= controlCost(state, target, buyer) + (chk.embargo?.fine || 0);
}

// Chaque jour : les parts que détenait une compagnie disparue retournent aux porteurs ; celles d'une compagnie
// qui a fait faillite avant le contrôle sont perdues (annoncé à l'achat) ; la liste noire (de l'acheteur ou de la
// cible) les rend au marché, et l'acheteur récupère ce qu'il a payé. Les compagnies humaines sont prévenues quand
// un concurrent a de quoi prendre leur contrôle (au plus une fois par an et par concurrent ; pas celui qui achète
// déjà leurs parts, l'encadré rose le dit).
export function takeoverDaily(state, notes) {
  for (const c of state.companies) {
    const st = c.stake;
    if (!st || stakeOf(state, c)) continue;
    c.stake = null;
    const by = state.companies[st.by];
    if (!by || by.bankrupt) continue;
    const pc = Math.round(st.n * TAKEOVER.slice * 100);
    if (c.bankrupt) {
      if (by.human) notes.push({ kind: 'info', company: by.id, text: `${c.name} a fait faillite avant que vous en preniez le contrôle : vos ${pc} % de ses parts (${money(st.paid)} payés) sont perdus.` });
      continue;
    }
    book(state, by, st.paid, 'rachats');
    news(state, `Sanctions : les ${pc} % de ${c.name} que détenait ${by.name} retournent au marché, et ${by.name} récupère les ${money(st.paid)} qu'elle avait payés.`, { company: by.id, kind: 'event' });
    if (by.human) notes.push({ kind: 'info', company: by.id, text: `Sanctions : vos ${pc} % de ${c.name} retournent au marché. Vous récupérez les ${money(st.paid)} que vous aviez payés.` });
    if (c.human) notes.push({ kind: 'info', company: c.id, text: `Sanctions : les ${pc} % de vos parts que détenait ${by.name} retournent au marché. Elle ne peut plus en acheter.` });
  }
  for (const c of state.companies) {
    if (!c.human || c.bankrupt) continue;
    const buying = stakeOf(state, c)?.by;
    c.riskWarned ??= {};
    for (const o of state.companies) {
      if (o === c || o.bankrupt || o.id === buying) continue;
      const last = c.riskWarned[o.id];
      if (last != null && state.t < last + TAKEOVER.riskWarnDays * D) continue;
      if (!couldControl(state, o, c)) continue;
      c.riskWarned[o.id] = state.t;
      const cost = money(controlCost(state, c, o));
      notes.push({ kind: 'takeoverRisk', company: c.id, other: o.id, text: levelOf(o) < OFFICE_TIERS.length - 1
        ? `${o.name} a désormais de quoi acheter les ${TAKEOVER.control} tranches qui donnent le contrôle de votre compagnie (${cost}). Pour vous protéger : une meilleure confiance (elle multiplie votre prix et vos actionnaires fidèles), un niveau supérieur au sien, ou une valeur nette qui grandit plus vite que sa trésorerie.`
        : `${o.name} a désormais de quoi acheter les ${TAKEOVER.control} tranches qui donnent le contrôle de votre compagnie (${cost}). Pour vous protéger : une meilleure confiance (elle multiplie votre prix et vos actionnaires fidèles), ou une valeur nette qui grandit plus vite que sa trésorerie.` });
    }
  }
}

// ---------- IA ----------
// Une fois par mois : une IA visée se défend (rachète une tranche si elle en a les moyens, demande six mois quand
// l'acheteur s'approche du contrôle) ; une IA qui achète les parts d'un concurrent poursuit ; une IA riche commence
// à acheter celles d'un concurrent bon marché (réputation faible), en gardant une marge ; plus volontiers si elle est
// conquérante.
export function aiTakeover(state, rng, company, notes = null) {
  if (company.bankrupt || company.human) return;
  const st = stakeOf(state, company);
  if (st) {
    if (netCash(state, company) >= slicePrice(state, company, state.companies[st.by]) * TAKEOVER.aiDefendCash) buyBack(state, company.id, notes);
    else if (stakeOf(state, company)?.n >= TAKEOVER.aiAskFrom && !st.asked && !reprieveOf(state, company)) askReprieve(state, rng, company.id);
  }
  const bold = company.ai?.leaning === 'conquerant';
  const reserve = bold ? TAKEOVER.aiReserveBold : TAKEOVER.aiReserve;
  const cash = netCash(state, company);
  // Elle poursuit ce qu'elle a commencé.
  const mine = state.companies.find((t) => stakeOf(state, t)?.by === company.id);
  if (mine) {
    const chk = canBuySlice(state, company.id, mine.id);
    if (chk.ok && cash >= (chk.price + (chk.last ? chk.embargo?.fine || 0 : 0)) * reserve) buySlice(state, company.id, mine.id, notes);
    return;
  }
  if (!rng.chance(Math.min(0.9, (bold ? TAKEOVER.aiChance * 2 : TAKEOVER.aiChance) * styleOf(company).takeover))) return; // selon son style
  let best = null;
  for (const t of state.companies) {
    if (t === company || t.bankrupt) continue;
    const chk = canBuySlice(state, company.id, t.id);
    if (!chk.ok) continue;
    const need = controlCost(state, t, company) + (chk.embargo?.fine || 0);
    if (cash < need * reserve) continue;
    // Prendre une compagnie sous embargo depuis une place financière : seulement le tout dernier concurrent (la
    // victoire), ou pour une IA de l'ombre (l'expulsion l'installe là où elle veut être).
    if (chk.embargo && company.ai?.leaning !== 'ombre' && state.companies.filter((x) => x !== company && !x.bankrupt).length > 1) continue;
    const pv = takeoverPreview(state, company.id, t.id);
    if (company.ai?.leaning !== 'ombre' && crossesLine(company, pv.infamy - (company.infamy || 0))) continue; // son infamie la mettrait sur la liste noire
    const ratio = takeoverPrice(state, t, company) / Math.max(TAKEOVER.minWorth, netWorth(state, t.id));
    if (ratio > (bold ? TAKEOVER.aiMaxRatioBold : TAKEOVER.aiMaxRatio)) continue;
    if (!best || ratio < best.ratio) best = { t, ratio };
  }
  if (best) buySlice(state, company.id, best.t.id, notes);
}
