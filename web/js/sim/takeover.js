// Rachat d'une compagnie concurrente : la règle de taille (choix du propriétaire, 1er décembre 2026).
//  Taille : il faut peser TAKEOVER.size fois la valeur nette de la cible (la même valeur nette que le classement).
//    Pas de trésor à amasser pendant que la cible grandit : grandir, c'est avancer.
//  Prix : sa valeur nette plus une prime, de 15 % (confiance 0) à 35 % (confiance 100) : la confiance garde
//    une petite influence. Payé comptant, avec sa trésorerie nette (liquidités moins dettes et prêts sur
//    cargaison) : pas d'emprunt. Jamais moins que la valeur nette (la remise des places financières s'arrête là).
//  Rythme : les rachats s'ouvrent au dernier niveau de bureau, et un seul par an (le conseil digère).
//  Liste noire : hors du jeu des rachats, dans les deux sens. Une compagnie de la liste noire ne s'achète pas,
//    n'achète personne, et ne compte pas pour « Seul maître à bord » (sim/victory.js).
//  Le racheteur reprend tout : navires, commandes, contrats en cours, liquidités et dettes, ses
//    chargeurs (la meilleure fidélité des deux) ; sa réputation se rapproche de celle de la cible.
//  Navires : un joueur choisit dans la fenêtre du rachat ceux qu'il garde ; les autres sont repris par le courtier le
//    jour même, voyage en cours compris (frais de siège, core.js : une flotte rachetée dépasse vite les 12 navires
//    sans frais ; règle n° 2, pas de corvée de vente). L'ordinateur revend de lui-même (ai.js).
//  Cible humaine : l'offre est annoncée ; elle aboutit au bout de 30 jours si elle tient toujours
//    (taille, prix). Le dirigeant peut demander six mois aux actionnaires pour redresser la barre
//    (chance affichée, selon sa confiance). Il est prévenu dès qu'un concurrent approche de la taille requise.
//  Ordinateur : seules les compagnies conquérantes rachètent (leur fiche le dit).
import { takeoverDiscount, embargoPenalty, HOME } from './home.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { netWorth, cargoLoans, fleetValue, shipsOf, news, book, standing, changeTrust, changeVirtue, levelOf, fleetName, removeShip, fleetOverhead, fleetFree } from './core.js';
import { salePrice } from './economy.js';
import { onEliminated } from './honours.js';
import { crossesLine } from './shadow.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { money, dec } from './format.js';
import { styleOf } from '../data/aistyles.js';
import { closeDepot } from './depot.js';

const D = HOURS_PER_DAY;
export const TAKEOVER = {
  size: 2.5,             // il faut peser 2,5 fois la valeur nette de la cible
  premium: 0.15,         // prime aux actionnaires : 15 % de la valeur nette…
  premiumTrust: 0.002,   // …plus 0,2 point par point de confiance de la cible (35 % à confiance 100)
  minLevel: 4,           // les rachats s'ouvrent au niveau 5 (indice 4) : « La tour de verre »
  everyDays: 365,        // un rachat par an et par acheteur
  warnAt: 0.8,           // la cible humaine est prévenue quand un concurrent atteint 80 % de la taille requise
  rewarnDays: 365,       // « il peut vous racheter » : au plus une fois par an et par concurrent
  minWorth: 1e6,         // une compagnie au bord du gouffre vaut au moins cela pour ses actionnaires
  bidDays: 30,           // délai avant qu'une offre sur une compagnie humaine aboutisse
  reprieveDays: 180,     // « donnez-moi six mois pour redresser la barre »
  reprieveBase: 0.3, reprieveRep: 0.006, reprieveRepeat: 0.25,
  repBlend: 0.5,         // poids de la réputation de la cible (pondérée par la taille des flottes)
  aiChance: 0.6,         // chaque mois, chance qu'une conquérante qui le peut tente un rachat (× son style)
  aiReserve: 1.1,        // elle garde 10 % de marge de trésorerie nette
};

export const netCash = (state, c) => c.cash - c.debt - cargoLoans(state, c.id);
const worthOf = (state, c) => Math.max(TAKEOVER.minWorth, netWorth(state, c.id));
// Prime payée aux actionnaires de la cible (0,15 à 0,35) : la confiance fait un peu la valeur.
export const premiumOf = (target) => TAKEOVER.premium + Math.max(0, Math.min(100, standing(target).confidence)) * TAKEOVER.premiumTrust;
export function takeoverPrice(state, target, buyer = null) {
  const w = worthOf(state, target);
  const discount = buyer ? takeoverDiscount(buyer) : 0; // place financière : banquiers et avocats sur place
  return Math.round(Math.max(w, w * (1 + premiumOf(target)) * (1 - discount)) / 10000) * 10000; // jamais moins que sa valeur nette
}
// Taille de l'acheteur rapportée à celle de la cible, et jauge (0 : pas plus gros qu'elle ; 1 : la taille requise).
export const sizeRatio = (state, buyer, target) => netWorth(state, buyer.id) / worthOf(state, target);
export const sizeGauge = (state, buyer, target) => Math.max(0, Math.min(1, (sizeRatio(state, buyer, target) - 1) / (TAKEOVER.size - 1)));
// Date du prochain rachat possible pour cet acheteur (un par an).
export const nextBuyout = (buyer) => (buyer.lastBuyout == null ? 0 : buyer.lastBuyout + TAKEOVER.everyDays * D);
// Hors du jeu des rachats : la liste noire, dans les deux sens.
export const outOfTakeovers = (c) => !!c.blacklisted;
// Qui pourrait un jour racheter cette compagnie : un joueur, ou une conquérante de l'ordinateur ; en règle.
export const mayBuy = (c) => !c.bankrupt && !outOfTakeovers(c) && (c.human || c.ai?.leaning === 'conquerant');
export const reprieveOf = (state, c) => (c.reprieve && c.reprieve.until > state.t ? c.reprieve : null);
export const pendingBid = (state, targetId) => (state.bids || []).find((b) => b.target === targetId && b.status === 'pending') || null;
export const reprieveChance = (c) => Math.max(0.05, Math.min(0.95, TAKEOVER.reprieveBase + standing(c).confidence * TAKEOVER.reprieveRep - (c.reprieve?.n || 0) * TAKEOVER.reprieveRepeat));

// Peut-on racheter cette compagnie ? (raison sinon, et de quoi l'afficher)
export function canTakeover(state, buyerId, targetId, { ignoreBid = null } = {}) {
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  if (!buyer || !target || buyer === target || buyer.bankrupt) return { ok: false, why: 'Rachat impossible.' };
  if (target.bankrupt) return { ok: false, why: target.absorbed ? 'Cette compagnie a déjà été rachetée.' : 'Cette compagnie a fait faillite.' };
  const price = takeoverPrice(state, target, buyer), cash = netCash(state, buyer), ratio = sizeRatio(state, buyer, target);
  // Place financière qui rachète une compagnie d'un pays sous embargo : amende et expulsion (home.js).
  const embargo = embargoPenalty(buyer, target, price);
  const base = { price, cash, ratio, ok: false, embargo };
  // Liste noire : ses navires sanctionnés ne changent pas de main, et les autorités bloqueraient ses achats.
  if (outOfTakeovers(target)) return { ...base, out: true, why: 'Sur la liste noire, cette compagnie ne s\'achète pas : ses navires sanctionnés ne peuvent pas changer de main. Elle ne compte plus pour « Seul maître à bord » ; on peut encore la ruiner.' };
  if (outOfTakeovers(buyer)) return { ...base, out: true, why: 'Sur la liste noire, votre compagnie ne peut plus racheter personne : les autorités bloqueraient la vente. Il reste à ruiner vos concurrents.' };
  if (!mayBuy(buyer)) return { ...base, why: 'Cette compagnie ne rachète pas ses concurrents.' };
  if (levelOf(buyer) < TAKEOVER.minLevel) return { ...base, why: `Les rachats s'ouvrent au niveau ${TAKEOVER.minLevel + 1} (${OFFICE_TIERS[TAKEOVER.minLevel].name.toLowerCase()}).` };
  if (ratio < TAKEOVER.size) return { ...base, small: true, why: `Il faut peser ${dec(TAKEOVER.size, 1)} fois sa valeur nette : vous en êtes à ${dec(Math.max(0, ratio), 1)} fois.` };
  const next = nextBuyout(buyer);
  if (next > state.t) return { ...base, next, why: `Un rachat par an : votre conseil digère le dernier jusqu'au ${formatDate(next, true)}.` };
  const rp = reprieveOf(state, target);
  if (rp) return { ...base, why: `Ses actionnaires ont accordé six mois à son dirigeant : aucun rachat avant le ${formatDate(rp.until, true)}.`, reprieve: rp };
  const bid = pendingBid(state, targetId);
  if (bid && bid.id !== ignoreBid) return { ...base, why: bid.by === buyerId ? 'Votre offre est déjà sur la table.' : 'Une autre offre est déjà sur la table.' };
  const own = (state.bids || []).find((b) => b.by === buyerId && b.status === 'pending' && b.id !== ignoreBid);
  if (own) return { ...base, why: `Un rachat par an : votre offre sur ${state.companies[own.target].name} est déjà sur la table.` };
  const need = price + (embargo?.fine || 0);
  if (cash < need) {
    return { ...base, why: embargo
      ? `Il faut ${money(need)} de trésorerie nette, prix et amende compris (liquidités moins dettes et prêts sur cargaison) : un rachat se paie comptant, sans emprunt. Vous en avez ${money(Math.max(0, cash))}.`
      : `Il faut ${money(need)} de trésorerie nette (liquidités moins dettes et prêts sur cargaison) : un rachat se paie comptant, sans emprunt. Vous en avez ${money(Math.max(0, cash))}.` };
  }
  return { ...base, ok: true };
}

// Ce que le rachat change pour le racheteur (aperçu avant de confirmer).
export function takeoverPreview(state, buyerId, targetId) {
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  const vb = fleetValue(state, buyer.id), vt = fleetValue(state, target.id);
  const w = TAKEOVER.repBlend * (vt / Math.max(1, vb + vt));
  return {
    price: takeoverPrice(state, target, buyer), worth: netWorth(state, target.id), ships: shipsOf(state, target.id).length,
    cash: target.cash, debt: target.debt + cargoLoans(state, target.id),
    confidence: standing(buyer).confidence * (1 - w) + standing(target).confidence * w, virtue: buyer.virtue * (1 - w) + target.virtue * w,
    get rep() { return Math.min(this.confidence, this.virtue); }, infamy: (buyer.infamy || 0) + (target.infamy || 0) * w,
  };
}

// ---------- Les navires de la cible : garder ou vendre le jour même ----------
// Ce que le courtier paie un navire repris au rachat : son prix de vente habituel, plus sa cargaison de négoce au
// prix payé (le prêt sur cargaison reste dû : opération blanche). Un contrat en cours part avec le navire, sans
// pénalité (le chargeur traitait avec la compagnie rachetée).
export const buyoutSale = (state, ship) => salePrice(state, ship) + (ship.cargo && !ship.cargo.contractId ? ship.cargo.cost || 0 : 0);
// Un navire pris dans une affaire qui ne se revend pas (affaire noire, colis discret, pirates, saisie) reste à l'acheteur.
export const buyoutLock = (ship) => (ship.dark ? 'affaire noire à bord' : ship.contraband ? 'colis discret à bord' : ship.hijacked ? 'aux mains des pirates' : ship.seized ? 'saisi' : null);
// La flotte de la cible telle que la fenêtre du rachat la présente, et les frais de siège du racheteur selon ce qu'il vend.
export function buyoutFleet(state, buyerId, targetId, sell = []) {
  const ships = shipsOf(state, targetId).map((ship) => ({ ship, price: buyoutSale(state, ship), lock: buyoutLock(ship) }));
  const gone = ships.filter((x) => !x.lock && sell.includes(x.ship.id));
  const mine = shipsOf(state, buyerId).length, after = mine + ships.length - gone.length;
  return { ships, mine, after, sold: gone.length, proceeds: gone.reduce((s, x) => s + x.price, 0), overheadNow: fleetOverhead(mine, fleetFree(state, buyerId)), overhead: fleetOverhead(after, fleetFree(state, buyerId)) };
}

// Le rachat lui-même.
export function executeTakeover(state, buyerId, targetId, notes = null, { sell = [], ctx = null } = {}) {
  const chk = canTakeover(state, buyerId, targetId, { ignoreBid: pendingBid(state, targetId)?.id });
  if (!chk.ok) return { ok: false, msg: chk.why };
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  const pv = takeoverPreview(state, buyerId, targetId);
  // Entrepôt de la cible (sim/depot.js) : son stock est vendu au cours et le bâtiment revendu, l'argent suit la caisse.
  closeDepot(state, target);
  // Argent : le prix aux actionnaires ; les liquidités et les dettes de la cible passent au racheteur.
  book(state, buyer, -chk.price, 'rachats');
  book(state, buyer, target.cash, 'rachats');
  buyer.debt += target.debt;
  buyer.lastBuyout = state.t; // un rachat par an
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
  // Réputation et infamie : celles de la cible déteignent.
  buyer.infamy = pv.infamy;
  // Les notes de la cible déteignent (la variation est notée au bilan du mois, cause « rachat »).
  const d1 = pv.confidence - buyer.confidence, d2 = pv.virtue - buyer.virtue;
  changeTrust(buyer, d1, 'rachat'); changeVirtue(buyer, d2, 'rachat');
  // Les campagnes de la cible (seule ou à deux) et contre elle s'arrêtent sans rapport ; l'offre est close.
  for (const p of state.plots || []) if ((p.by === target.id || p.partner === target.id || p.target === target.id) && p.until > state.t) { p.until = state.t; p.plan = []; p.end ??= 'done'; }
  for (const b of state.bids || []) if ((b.target === target.id || b.by === target.id) && b.status === 'pending') b.status = b.target === target.id ? 'done' : 'void';
  target.cash = 0; target.debt = 0;
  target.bankrupt = true;
  target.absorbed = { by: buyer.id, t: state.t, price: chk.price };
  onEliminated(state, target, buyer.id);
  news(state, `${buyer.name} rachète ${target.name} pour ${money(chk.price)} : sa flotte de ${pv.ships} navire(s) passe sous ses couleurs.`, { company: buyer.id, kind: 'event' });
  // Les navires que le racheteur ne garde pas : repris par le courtier le jour même.
  let sold = 0, proceeds = 0;
  for (const s of state.ships.filter((x) => x.owner === buyer.id && sell.includes(x.id) && !buyoutLock(x))) {
    const price = buyoutSale(state, s);
    buyer.cash += price; proceeds += price; sold++;
    removeShip(state, ctx, s, 'vendu', price);
  }
  if (sold) news(state, `${buyer.name} revend ${sold} navire(s) de ${target.name} pour ${money(proceeds)}.`, { company: buyer.id, kind: 'fleet' });
  // Place financière qui a racheté une compagnie d'un pays sous embargo : amende, et expulsion vers ce pays.
  if (chk.embargo) {
    const e = chk.embargo, F = FLAGS[PORTS[e.port].flag];
    book(state, buyer, -e.fine, 'sinistres');
    const depotCash = buyer.depot ? closeDepot(state, buyer) : 0; // départ forcé : stock vendu au cours, bâtiment revendu
    buyer.homePort = e.port; buyer.flag = PORTS[e.port].flag;
    const base = F.rating * 0.5 + 25;
    changeTrust(buyer, (standing(buyer).confidence * 0.7 + base * 0.3) - buyer.confidence, 'changement de pavillon');
    changeVirtue(buyer, (buyer.virtue * 0.7 + base * 0.3) - buyer.virtue - HOME.embargoVirtue, 'douanes et amendes');
    news(state, `Sanctions : ${buyer.name} paie ${money(e.fine)} d'amende pour avoir racheté une compagnie de ${F.name}, et doit quitter sa place financière : son siège part à ${PORTS[e.port].name}.`, { company: buyer.id, kind: 'event' });
    if (notes && buyer.human) notes.push({ kind: 'info', company: buyer.id, text: `Sanctions : amende de ${money(e.fine)} et expulsion. Votre siège est désormais à ${PORTS[e.port].name} (pavillon ${F.name}).` });
    if (notes && buyer.human && depotCash) notes.push({ kind: 'info', company: buyer.id, text: `Expulsion : votre entrepôt est fermé, stock vendu au cours et bâtiment revendu (${money(depotCash)}).` });
  }
  if (notes) {
    if (buyer.human) notes.push({ kind: 'takeover', company: buyer.id, other: target.id, text: sold
      ? `Vous avez racheté ${target.name} pour ${money(chk.price)} : ${pv.ships - sold} navire(s) gardé(s), ${sold} vendu(s) le jour même pour ${money(proceeds)}.`
      : `Vous avez racheté ${target.name} pour ${money(chk.price)} : sa flotte de ${pv.ships} navire(s) rejoint la vôtre.` });
    if (target.human) notes.push({ kind: 'absorbed', company: target.id, other: buyer.id, text: `${buyer.name} a racheté votre compagnie pour ${money(chk.price)}. Vos actionnaires ont vendu : la partie est finie pour ${target.name}.` });
  }
  return { ok: true, price: chk.price, ships: pv.ships, sold, proceeds };
}

// Faire une offre : immédiate sur une compagnie de l'ordinateur, annoncée sur une compagnie humaine.
// `sell` : les navires de la cible que le racheteur ne garde pas (retenus avec l'offre sur une compagnie humaine).
export function makeBid(state, buyerId, targetId, notes = null, { sell = [], ctx = null } = {}) {
  const chk = canTakeover(state, buyerId, targetId);
  if (!chk.ok) return { ok: false, msg: chk.why };
  const target = state.companies[targetId], buyer = state.companies[buyerId];
  if (!target.human) return executeTakeover(state, buyerId, targetId, notes, { sell, ctx });
  const bid = { id: state.nextId++, by: buyerId, target: targetId, price: chk.price, t: state.t, until: state.t + TAKEOVER.bidDays * D, status: 'pending', asked: false, sell };
  (state.bids ??= []).push(bid);
  news(state, `${buyer.name} fait une offre de rachat sur ${target.name} : ${money(chk.price)}.`, { company: buyer.id, kind: 'event' });
  const first = !target.hostileSeen; // la première offre de la partie : la scène du bureau (ui)
  target.hostileSeen = true;
  (notes || (state.queuedNotes ??= [])).push({ kind: 'bid', company: targetId, bidId: bid.id, by: buyerId, first, text: `${buyer.name} propose ${money(chk.price)} à vos actionnaires pour racheter votre compagnie. Sans réaction, la vente se fera dans ${TAKEOVER.bidDays} jours si l'offre tient toujours.` });
  return { ok: true, bid };
}

// Le dirigeant visé demande six mois à ses actionnaires (une fois par offre).
export function askReprieve(state, rng, bidId) {
  const bid = (state.bids || []).find((b) => b.id === bidId && b.status === 'pending');
  if (!bid) return { ok: false, msg: 'Cette offre n\'est plus sur la table.' };
  if (bid.asked) return { ok: false, msg: 'Vous avez déjà demandé un délai pour cette offre.' };
  const c = state.companies[bid.target];
  const p = reprieveChance(c);
  bid.asked = true;
  if (!rng.chance(p)) return { ok: true, granted: false, chance: p };
  c.reprieve = { until: state.t + TAKEOVER.reprieveDays * D, n: (c.reprieve?.n || 0) + 1 };
  bid.status = 'refused';
  news(state, `Les actionnaires de ${c.name} repoussent l'offre de ${state.companies[bid.by].name} et donnent six mois à leur dirigeant.`, { company: c.id, kind: 'event' });
  return { ok: true, granted: true, chance: p, until: c.reprieve.until };
}
// Le dirigeant visé accepte de vendre tout de suite.
export function acceptBid(state, bidId, notes = null, ctx = null) {
  const bid = (state.bids || []).find((b) => b.id === bidId && b.status === 'pending');
  if (!bid) return { ok: false, msg: 'Cette offre n\'est plus sur la table.' };
  return executeTakeover(state, bid.by, bid.target, notes, { sell: bid.sell || [], ctx });
}

// Chaque jour : les offres arrivées à échéance aboutissent (si elles tiennent toujours) ;
// les compagnies humaines rachetables sont prévenues.
export function takeoverDaily(state, notes, ctx = null) {
  for (const bid of state.bids || []) {
    if (bid.status !== 'pending' || bid.until > state.t) continue;
    const chk = canTakeover(state, bid.by, bid.target, { ignoreBid: bid.id });
    if (!chk.ok) {
      bid.status = 'failed';
      const t = state.companies[bid.target], b = state.companies[bid.by];
      if (t.human && !t.bankrupt) notes.push({ kind: 'info', company: t.id, text: `L'offre de rachat de ${b.name} tombe d'elle-même : elle ne tient plus.` });
      continue;
    }
    executeTakeover(state, bid.by, bid.target, notes, { sell: bid.sell || [], ctx });
  }
  state.bids = (state.bids || []).filter((b) => b.status === 'pending' || state.t - b.until < 90 * D);
  // Compagnies humaines : prévenues quand un concurrent approche de la taille requise (une fois par concurrent),
  // puis quand il a la taille et les moyens (règle n° 1 : pas de rachat surprise). Ce second avis revient au plus
  // une fois par an et par concurrent (sa trésorerie passe et repasse la ligne : huit avis en quatre mois à la
  // partie d'essai), et jamais pour celui dont l'offre est déjà sur la table.
  for (const c of state.companies) {
    if (!c.human || c.bankrupt || outOfTakeovers(c)) continue;
    const warned = (c.sizeWarned ??= []), risk = (c.riskWarned ??= {});
    const bidBy = pendingBid(state, c.id)?.by;
    for (const o of state.companies) {
      if (o === c || !mayBuy(o)) continue;
      const able = o.id === bidBy || canTakeover(state, o.id, c.id).ok;
      if (able) {
        if (o.id !== bidBy && (risk[o.id] == null || state.t - risk[o.id] >= TAKEOVER.rewarnDays * D)) notes.push({ kind: 'takeoverRisk', company: c.id, other: o.id, text: `${o.name} a désormais la taille et les moyens de racheter votre compagnie (${money(takeoverPrice(state, c, o))}). Pour lui échapper : grandir plus vite que lui (il doit peser ${dec(TAKEOVER.size, 1)} fois votre valeur nette) ; si son offre arrive, vous pourrez demander six mois à vos actionnaires.` });
        risk[o.id] = state.t;
        if (!warned.includes(o.id)) warned.push(o.id);
      } else if (!warned.includes(o.id) && levelOf(o) >= TAKEOVER.minLevel && sizeRatio(state, o, c) >= TAKEOVER.size * TAKEOVER.warnAt) {
        warned.push(o.id);
        notes.push({ kind: 'takeoverRisk', company: c.id, other: o.id, text: `${o.name} pèse déjà ${dec(sizeRatio(state, o, c), 1)} fois votre compagnie : à ${dec(TAKEOVER.size, 1)} fois, elle pourra la racheter. Pour lui échapper : grandir plus vite qu'elle ; si son offre arrive, vous pourrez demander six mois à vos actionnaires.` });
      }
    }
  }
}

// ---------- IA ----------
// Une fois par mois : une conquérante qui a la taille et les moyens rachète un concurrent, en gardant une marge.
// Elle vise le plus gros de ceux qu'elle peut s'offrir (celui qui lui échapperait le premier).
export function aiTakeover(state, rng, company, notes = null) {
  if (company.human || !mayBuy(company)) return;
  if (!rng.chance(Math.min(0.9, TAKEOVER.aiChance * styleOf(company).takeover))) return; // selon son style
  const cash = netCash(state, company);
  const clean = state.companies.filter((x) => x !== company && !x.bankrupt && !outOfTakeovers(x)).length;
  let best = null;
  for (const t of state.companies) {
    if (t === company || t.bankrupt) continue;
    const chk = canTakeover(state, company.id, t.id);
    if (!chk.ok || cash < (chk.price + (chk.embargo?.fine || 0)) * TAKEOVER.aiReserve) continue;
    // Racheter sous embargo depuis une place financière (amende, expulsion) : seulement pour le tout dernier
    // concurrent en règle, celui qui donne la victoire.
    if (chk.embargo && clean > 1) continue;
    const pv = takeoverPreview(state, company.id, t.id);
    if (crossesLine(company, pv.infamy - (company.infamy || 0))) continue; // son infamie la mettrait sur la liste noire
    const worth = netWorth(state, t.id);
    if (!best || worth > best.worth) best = { t, worth };
  }
  if (best) makeBid(state, company.id, best.t.id, notes);
}
