// Rachat d'une compagnie concurrente : la règle de taille (choix du propriétaire, 1er décembre 2026) et le vote des
// actionnaires (choix du propriétaire, 2026-12-17 : « pourquoi les actionnaires vendraient-ils si on ne leur offre que ce
// qu'ils ont déjà ? » ; chaque tentative coûte, la réussite est une chance, la réputation et l'infamie de la cible la
// retiennent : rester dans le jeu, sans qu'un joueur qui a grandi d'un coup avale les autres sans contrepartie).
//  Taille : il faut peser TAKEOVER.size fois la valeur nette de la cible (la même valeur nette que le classement).
//    Pas de trésor à amasser pendant que la cible grandit : grandir, c'est avancer.
//  Offre : l'acheteur choisit ce qu'il propose aux actionnaires, de 20 % à 100 % au-dessus de la valeur nette. Payée
//    comptant si le rachat se fait, avec sa trésorerie nette (liquidités moins dettes et prêts sur cargaison) : pas
//    d'emprunt. Une place financière paie jusqu'à 25 % de moins (home.js), jamais moins que la valeur nette.
//  Frais : chaque tentative coûte TAKEOVER.fee de la valeur nette de la cible (banquiers, avocats), perdus quoi qu'il arrive.
//  Vote : les actionnaires vendent avec une chance affichée avant de tenter (takeoverOdds) : l'offre la monte, la réputation
//    de la cible la baisse, son infamie publique bien plus (une compagnie très infâme ne trouve pas preneur : ses
//    actionnaires craignent les enquêtes ; le dossier secret ne compte qu'une fois sorti) ; la réputation de l'acheteur
//    l'ajuste un peu, son infamie publique la baisse. Après un refus, plus d'offre à ces actionnaires avant trois mois.
//    Ils se réunissent et votent une semaine après l'offre (TAKEOVER.voteDays ; choix du propriétaire, 2026-12-17 : « so
//    the player has to wait a bit »), à la chance affichée ce jour-là, si l'offre tient toujours (taille, trésorerie) ;
//    un acheteur n'a qu'une offre en attente à la fois, et un joueur est prévenu dès que la sienne ne tient plus.
//    Le verdict a son film (ui/votescene.js) pour le joueur acheteur ou visé.
//  Rythme : les rachats s'ouvrent au dernier niveau de bureau, et un seul rachat réussi par an (le conseil digère).
//  Liste noire : hors du jeu des rachats, dans les deux sens. Une compagnie de la liste noire ne s'achète pas,
//    n'achète personne, et ne compte pas pour « Seul maître à bord » (sim/victory.js).
//  Le racheteur reprend tout : navires, commandes, contrats en cours, liquidités et dettes, ses
//    chargeurs (la meilleure fidélité des deux) ; sa réputation se rapproche de celle de la cible.
//  Mers (« Maître des mers », sim/seas.js) : les tonnes de la compagnie rachetée restent dans ses mers, à personne,
//    jusqu'à sortir des douze mois (absorbed.ghost) : pas de bascule du jour au lendemain. Les navires gardés marquent
//    pour le racheteur dès le rachat.
//  Navires : un joueur choisit dans la fenêtre du rachat ceux qu'il garde ; les autres sont repris par le courtier le
//    jour même, voyage en cours compris (frais de siège, core.js : une flotte rachetée dépasse vite les 12 navires
//    sans frais ; règle n° 2, pas de corvée de vente). L'ordinateur revend de lui-même (ai.js).
//  Cible humaine : l'offre est annoncée, avec la chance du vote, figée ce jour-là (règle n° 1) ; ses actionnaires votent
//    au bout de 30 jours (TAKEOVER.bidDays, le temps de répondre) si l'offre tient toujours (taille, trésorerie). Le dirigeant peut demander six mois aux
//    actionnaires pour redresser la barre (chance affichée, selon sa confiance), ou vendre tout de suite. Il est prévenu
//    dès qu'un concurrent approche de la taille requise.
//  Ordinateur : seules les compagnies conquérantes rachètent (leur fiche le dit), avec la même règle (aiOffer).
import { takeoverDiscount, embargoPenalty, HOME } from './home.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { netWorth, cargoLoans, fleetValue, shipsOf, news, book, standing, changeTrust, changeVirtue, levelOf, fleetName, removeShip, fleetOverhead, fleetFree } from './core.js';
import { salePrice } from './economy.js';
import { onEliminated } from './honours.js';
import { crossesLine } from './shadow.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { money, dec, pctOf, oddsText } from './format.js';
import { styleOf } from '../data/aistyles.js';
import { closeDepot } from './depot.js';
import { leaderSay } from './leadersay.js';

const D = HOURS_PER_DAY;
export const TAKEOVER = {
  size: 2.5,             // il faut peser 2,5 fois la valeur nette de la cible
  offerMin: 0.2,         // l'offre aux actionnaires : de 20 % au-dessus de la valeur nette…
  offerMax: 1,           // …à 100 % au-dessus…
  offerStep: 0.1,        // …par pas de 10 %
  fee: 0.03,             // chaque tentative : 3 % de la valeur nette de la cible (banquiers, avocats), perdus quoi qu'il arrive
  odds: {                // la chance que les actionnaires vendent (0 à max) :
    offer: 0.8,          //   +8 points par 10 % d'offre (+50 % → 40 points, +100 % → 80)
    rep: 0.003,          //   −0,3 point par point de réputation de la cible, jusqu'à repKnee…
    repKnee: 85,         //   …puis, au-dessus de 85, chaque point compte repTop (choix du propriétaire 2026-12-19 : « the
    repTop: 0.023,       //   highest respect points should actually be valued way more ») : −60 points à 100 (−25,5 à 85)
    infamy: 0.01,        //   −1 point par point d'infamie publique de la cible
    buyerRep: 0.2,       //   la réputation de l'acheteur : de −10 points (0) à +10 (100)
    buyerInfamy: 0.005,  //   −0,5 point par point d'infamie publique de l'acheteur
    max: 0.9,            //   jamais plus de 90 %
  },
  waitDays: 90,          // après un refus : trois mois avant de refaire une offre à ces actionnaires
  minLevel: 4,           // les rachats s'ouvrent au niveau 5 (indice 4) : « La tour de verre »
  everyDays: 365,        // un rachat réussi par an et par acheteur
  warnAt: 0.8,           // la cible humaine est prévenue quand un concurrent atteint 80 % de la taille requise
  rewarnDays: 365,       // « il peut vous racheter » : au plus une fois par an et par concurrent
  minWorth: 1e6,         // une compagnie au bord du gouffre vaut au moins cela pour ses actionnaires
  voteDays: 7,           // les actionnaires se réunissent et votent une semaine après l'offre…
  bidDays: 30,           // …ceux d'une compagnie humaine au bout de 30 jours : son dirigeant a le temps de répondre
  reprieveDays: 180,     // « donnez-moi six mois pour redresser la barre »
  reprieveBase: 0.3, reprieveRep: 0.006, reprieveRepeat: 0.25,
  repBlend: 0.5,         // poids de la réputation de la cible (pondérée par la taille des flottes)
  aiChance: 0.6,         // chaque mois, chance qu'une conquérante qui le peut tente un rachat (× son style)
  aiReserve: 1.1,        // elle garde 10 % de marge de trésorerie nette
  aiOdds: 0.5,           // elle offre le moins possible pour une chance sur deux…
  aiOddsMin: 0.3,        // …sinon le plus qu'elle peut, si cela fait au moins 30 % ; en dessous, elle ne tente pas
};

export const netCash = (state, c) => c.cash - c.debt - cargoLoans(state, c.id);
const worthOf = (state, c) => Math.max(TAKEOVER.minWorth, netWorth(state, c.id));
// Les offres possibles (0,2 à 1, par pas de 0,1), et une offre ramenée sur ce barème.
export const OFFERS = Array.from({ length: Math.round((TAKEOVER.offerMax - TAKEOVER.offerMin) / TAKEOVER.offerStep) + 1 }, (_, i) => Math.round((TAKEOVER.offerMin + i * TAKEOVER.offerStep) * 100) / 100);
export const offerOf = (x) => OFFERS.reduce((a, k) => (Math.abs(k - (x ?? 0)) < Math.abs(a - (x ?? 0)) ? k : a), OFFERS[0]);
// Prix payé aux actionnaires si le rachat se fait : la valeur nette plus l'offre, moins la remise d'une place financière.
export function takeoverPrice(state, target, buyer = null, offer = TAKEOVER.offerMin) {
  const w = worthOf(state, target);
  const discount = buyer ? takeoverDiscount(buyer) : 0; // place financière : banquiers et avocats sur place
  return Math.round(Math.max(w, w * (1 + offerOf(offer)) * (1 - discount)) / 10000) * 10000; // jamais moins que sa valeur nette
}
// Frais d'une tentative (banquiers, avocats) : perdus que les actionnaires acceptent ou non.
export const takeoverFee = (state, target) => Math.round((worthOf(state, target) * TAKEOVER.fee) / 10000) * 10000;
// Réputation (★, la plus basse des deux notes) et infamie publique (le dossier secret ne compte qu'une fois sorti).
const repOf = (c) => { standing(c); return Math.max(0, Math.min(100, Math.min(c.confidence, c.virtue))); };
const infamyOf = (c) => Math.max(0, c.infamy || 0);
// Les points de chance qu'une réputation r retire à l'acheteur (actionnaires fidèles) : TAKEOVER.odds.rep par point
// jusqu'à repKnee, repTop par point au-dessus.
export function repShield(r) {
  const O = TAKEOVER.odds;
  return Math.min(r, O.repKnee) * O.rep + Math.max(0, r - O.repKnee) * O.repTop;
}
// La chance que les actionnaires de la cible vendent à cette offre, et ce qui la fait (parts en fraction, signées).
export function takeoverOdds(state, buyer, target, offer = TAKEOVER.offerMin) {
  const O = TAKEOVER.odds;
  const parts = [
    { key: 'offer', v: offerOf(offer) * O.offer },
    { key: 'rep', v: -repShield(repOf(target)) },
    { key: 'infamy', v: -infamyOf(target) * O.infamy },
    { key: 'buyerRep', v: (repOf(buyer) / 100 - 0.5) * O.buyerRep },
    { key: 'buyerInfamy', v: -infamyOf(buyer) * O.buyerInfamy },
  ];
  const raw = parts.reduce((a, x) => a + x.v, 0);
  return { p: Math.max(0, Math.min(O.max, raw)), raw, parts };
}
// Taille de l'acheteur rapportée à celle de la cible, et jauge (0 : pas plus gros qu'elle ; 1 : la taille requise).
export const sizeRatio = (state, buyer, target) => netWorth(state, buyer.id) / worthOf(state, target);
export const sizeGauge = (state, buyer, target) => Math.max(0, Math.min(1, (sizeRatio(state, buyer, target) - 1) / (TAKEOVER.size - 1)));
// Date du prochain rachat possible pour cet acheteur (un réussi par an).
export const nextBuyout = (buyer) => (buyer.lastBuyout == null ? 0 : buyer.lastBuyout + TAKEOVER.everyDays * D);
// Hors du jeu des rachats : la liste noire, dans les deux sens.
export const outOfTakeovers = (c) => !!c.blacklisted;
// Qui pourrait un jour racheter cette compagnie : un joueur, ou une conquérante de l'ordinateur ; en règle.
export const mayBuy = (c) => !c.bankrupt && !outOfTakeovers(c) && (c.human || c.ai?.leaning === 'conquerant');
export const reprieveOf = (state, c) => (c.reprieve && c.reprieve.until > state.t ? c.reprieve : null);
export const pendingBid = (state, targetId) => (state.bids || []).find((b) => b.target === targetId && b.status === 'pending') || null;
// L'offre de cet acheteur qui attend le vote (une à la fois).
export const ownBid = (state, buyerId, ignore = null) => (state.bids || []).find((b) => b.by === buyerId && b.status === 'pending' && b.id !== ignore) || null;
export const reprieveChance = (c) => Math.max(0.05, Math.min(0.95, TAKEOVER.reprieveBase + standing(c).confidence * TAKEOVER.reprieveRep - (c.reprieve?.n || 0) * TAKEOVER.reprieveRepeat));
// Après un refus : la date d'avant laquelle cet acheteur ne peut pas refaire d'offre à ces actionnaires.
export const bidWaitOf = (state, buyer, targetId) => { const u = buyer.bidWait?.[targetId]; return u != null && u > state.t ? u : null; };

// Peut-on faire une offre sur cette compagnie ? (raison sinon, et de quoi l'afficher). offer : de TAKEOVER.offerMin à
// offerMax. feePaid : les frais de la tentative sont déjà payés (le jour du vote, vente acceptée).
export function canTakeover(state, buyerId, targetId, { ignoreBid = null, offer = TAKEOVER.offerMin, feePaid = false } = {}) {
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  if (!buyer || !target || buyer === target || buyer.bankrupt) return { ok: false, why: 'Rachat impossible.' };
  if (target.bankrupt) return { ok: false, why: target.absorbed ? 'Cette compagnie a déjà été rachetée.' : 'Cette compagnie a fait faillite.' };
  const k = offerOf(offer);
  const price = takeoverPrice(state, target, buyer, k), fee = feePaid ? 0 : takeoverFee(state, target), cash = netCash(state, buyer), ratio = sizeRatio(state, buyer, target);
  const odds = takeoverOdds(state, buyer, target, k);
  // Place financière qui rachète une compagnie d'un pays sous embargo : amende et expulsion (home.js).
  const embargo = embargoPenalty(buyer, target, price);
  const base = { price, fee, offer: k, odds, cash, ratio, ok: false, embargo };
  // Liste noire : ses navires sanctionnés ne changent pas de main, et les autorités bloqueraient ses achats.
  if (outOfTakeovers(target)) return { ...base, out: true, why: 'Sur la liste noire, cette compagnie ne s\'achète pas : ses navires sanctionnés ne peuvent pas changer de main. Elle ne compte plus pour « Seul maître à bord » ; on peut encore la ruiner.' };
  if (outOfTakeovers(buyer)) return { ...base, out: true, why: 'Sur la liste noire, votre compagnie ne peut plus racheter personne : les autorités bloqueraient la vente. Il reste à ruiner vos concurrents.' };
  if (!mayBuy(buyer)) return { ...base, why: 'Cette compagnie ne rachète pas ses concurrents.' };
  if (levelOf(buyer) < TAKEOVER.minLevel) return { ...base, why: `Les rachats s'ouvrent au niveau ${TAKEOVER.minLevel + 1} (${OFFICE_TIERS[TAKEOVER.minLevel].name.toLowerCase()}).` };
  if (ratio < TAKEOVER.size) return { ...base, small: true, why: `Il faut peser ${dec(TAKEOVER.size, 1)} fois sa valeur nette : vous en êtes à ${dec(Math.max(0, ratio), 1)} fois.` };
  const next = nextBuyout(buyer);
  if (next > state.t) return { ...base, next, why: `Un rachat réussi par an : votre conseil digère le dernier jusqu'au ${formatDate(next, true)}.` };
  const rp = reprieveOf(state, target);
  if (rp) return { ...base, why: `Ses actionnaires ont accordé six mois à son dirigeant : aucun rachat avant le ${formatDate(rp.until, true)}.`, reprieve: rp };
  const bid = pendingBid(state, targetId);
  if (bid && bid.id !== ignoreBid) return { ...base, why: bid.by === buyerId ? 'Votre offre est déjà sur la table.' : 'Une autre offre est déjà sur la table.' };
  const own = ownBid(state, buyerId, ignoreBid);
  if (own) return { ...base, why: `Votre offre sur ${state.companies[own.target].name} attend le vote de ses actionnaires, le ${formatDate(own.until, true)} : une à la fois.` };
  const wait = !feePaid && bidWaitOf(state, buyer, targetId);
  if (wait) return { ...base, wait, why: `Ses actionnaires ont refusé votre dernière offre : pas de nouvelle offre avant le ${formatDate(wait, true)}.` };
  // Même à l'offre la plus haute, ses actionnaires ne vendraient pas : pas de tentative perdue d'avance (règle n° 4).
  if (!feePaid && takeoverOdds(state, buyer, target, TAKEOVER.offerMax).p <= 0) return { ...base, never: true, why: 'Même à +100 %, ses actionnaires refuseraient : sa réputation et son infamie les retiennent.' };
  const need = price + fee + (embargo?.fine || 0);
  if (cash < need) {
    return { ...base, why: embargo
      ? `Il faut ${money(need)} de trésorerie nette, prix, frais et amende compris (liquidités moins dettes et prêts sur cargaison) : un rachat se paie comptant, sans emprunt. Vous en avez ${money(Math.max(0, cash))}.`
      : `Il faut ${money(need)} de trésorerie nette, prix et frais compris (liquidités moins dettes et prêts sur cargaison) : un rachat se paie comptant, sans emprunt. Vous en avez ${money(Math.max(0, cash))}.` };
  }
  return { ...base, ok: true };
}

// L'offre la plus haute que cet acheteur peut payer aujourd'hui (frais et amende compris, `reserve` de marge), ou null.
export function maxOffer(state, buyerId, targetId, reserve = 1) {
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  const cash = netCash(state, buyer), fee = takeoverFee(state, target);
  let best = null;
  for (const k of OFFERS) {
    const price = takeoverPrice(state, target, buyer, k), fine = embargoPenalty(buyer, target, price)?.fine || 0;
    if (cash >= (price + fee + fine) * reserve) best = k;
  }
  return best;
}
// L'offre d'une compagnie de l'ordinateur (et des joueurs experts, tools/experts) : la plus basse qui donne une chance sur
// deux (TAKEOVER.aiOdds), sinon la plus haute qu'elle peut payer si elle donne au moins aiOddsMin ; null : elle ne tente pas.
export function aiOffer(state, buyerId, targetId, reserve = TAKEOVER.aiReserve) {
  const top = maxOffer(state, buyerId, targetId, reserve);
  if (top == null) return null;
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  const ks = OFFERS.filter((k) => k <= top + 1e-9);
  const k = ks.find((x) => takeoverOdds(state, buyer, target, x).p >= TAKEOVER.aiOdds) ?? top;
  const p = takeoverOdds(state, buyer, target, k).p;
  return p >= TAKEOVER.aiOddsMin ? { offer: k, p, price: takeoverPrice(state, target, buyer, k), fee: takeoverFee(state, target) } : null;
}

// Ce que le rachat change pour le racheteur (aperçu avant de confirmer).
export function takeoverPreview(state, buyerId, targetId, offer = TAKEOVER.offerMin) {
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  const vb = fleetValue(state, buyer.id), vt = fleetValue(state, target.id);
  const w = TAKEOVER.repBlend * (vt / Math.max(1, vb + vt));
  return {
    price: takeoverPrice(state, target, buyer, offer), fee: takeoverFee(state, target), worth: netWorth(state, target.id), ships: shipsOf(state, target.id).length,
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
// offer : l'offre retenue ; feePaid : les frais de la tentative sont déjà payés (makeBid) ; vote : le verdict des actionnaires
// (takeoverDaily), joint aux notes des joueurs pour son film.
export function executeTakeover(state, buyerId, targetId, notes = null, { sell = [], ctx = null, offer = TAKEOVER.offerMin, feePaid = true, vote = null } = {}) {
  const chk = canTakeover(state, buyerId, targetId, { ignoreBid: pendingBid(state, targetId)?.id, offer, feePaid });
  if (!chk.ok) return { ok: false, msg: chk.why };
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  const pv = takeoverPreview(state, buyerId, targetId, chk.offer);
  if (chk.fee) book(state, buyer, -chk.fee, 'rachats'); // frais pas encore payés (appel direct)
  // Entrepôt de la cible (sim/depot.js) : son stock est vendu au cours et le bâtiment revendu, l'argent suit la caisse.
  closeDepot(state, target);
  // Argent : le prix aux actionnaires ; les liquidités et les dettes de la cible passent au racheteur.
  book(state, buyer, -chk.price, 'rachats');
  book(state, buyer, target.cash, 'rachats');
  buyer.debt += target.debt;
  buyer.lastBuyout = state.t; // un rachat réussi par an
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
  // ghost : ses tonnes dans les mers restent là où elles sont, à personne, jusqu'à sortir des douze mois (sim/seas.js).
  target.absorbed = { by: buyer.id, t: state.t, price: chk.price, ghost: true };
  onEliminated(state, target, buyer.id);
  news(state, `Les actionnaires de ${target.name} acceptent l'offre de ${buyer.name} : ${money(chk.price)}, sa flotte de ${pv.ships} navire(s) passe sous ses couleurs.`, { company: buyer.id, kind: 'event' });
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
    if (buyer.human) notes.push({ kind: 'takeover', company: buyer.id, other: target.id, vote, text: sold
      ? `Vous avez racheté ${target.name} pour ${money(chk.price)} : ${pv.ships - sold} navire(s) gardé(s), ${sold} vendu(s) le jour même pour ${money(proceeds)}.`
      : `Vous avez racheté ${target.name} pour ${money(chk.price)} : sa flotte de ${pv.ships} navire(s) rejoint la vôtre.` });
    if (target.human) notes.push({ kind: 'absorbed', company: target.id, other: buyer.id, vote, text: `${buyer.name} a racheté votre compagnie pour ${money(chk.price)}. Vos actionnaires ont vendu : la partie est finie pour ${target.name}.` });
  }
  return { ok: true, price: chk.price, ships: pv.ships, sold, proceeds };
}

// Un refus des actionnaires : les frais sont perdus, et plus d'offre de cet acheteur avant TAKEOVER.waitDays.
// vote : le verdict (takeoverDaily), joint aux notes des joueurs pour son film.
function refuse(state, buyer, target, offer, fee, notes, vote) {
  const until = state.t + TAKEOVER.waitDays * D;
  (buyer.bidWait ??= {})[target.id] = until;
  news(state, `Les actionnaires de ${target.name} refusent l'offre de ${buyer.name} (valeur nette + ${pctOf(offer)}).`, { company: target.id, kind: 'event' });
  if (notes && buyer.human) notes.push({ kind: 'info', company: buyer.id, vote, text: `Les actionnaires de ${target.name} refusent votre offre : les frais (${money(fee)}) sont perdus, et pas de nouvelle offre à ces actionnaires avant le ${formatDate(until, true)}.` });
  if (notes && target.human) notes.push({ kind: 'info', company: target.id, vote, text: `Vos actionnaires refusent l'offre de ${buyer.name} : ${target.name} reste à vous. Pas de nouvelle offre de sa part avant le ${formatDate(until, true)}.` });
  return { ok: true, refused: true, until, fee };
}

// Faire une offre : les frais sont payés tout de suite, la chance du vote est figée ce jour-là, et les actionnaires
// votent au bout de TAKEOVER.voteDays (ceux d'une compagnie humaine, prévenue, au bout de TAKEOVER.bidDays).
// offer : de TAKEOVER.offerMin à offerMax ; `sell` : les navires de la cible que le racheteur ne garde pas.
export function makeBid(state, buyerId, targetId, notes = null, { sell = [], offer = TAKEOVER.offerMin } = {}) {
  const chk = canTakeover(state, buyerId, targetId, { offer });
  if (!chk.ok) return { ok: false, msg: chk.why };
  if (chk.odds.p <= 0) return { ok: false, msg: 'À cette offre, ses actionnaires refuseraient à coup sûr : montez-la.' };
  const target = state.companies[targetId], buyer = state.companies[buyerId];
  book(state, buyer, -chk.fee, 'rachats'); // banquiers et avocats : payés quoi qu'il arrive
  const days = target.human ? TAKEOVER.bidDays : TAKEOVER.voteDays;
  const bid = { id: state.nextId++, by: buyerId, target: targetId, offer: chk.offer, price: chk.price, fee: chk.fee, odds: chk.odds.p, t: state.t, until: state.t + days * D, status: 'pending', asked: false, sell };
  (state.bids ??= []).push(bid);
  news(state, `${buyer.name} fait une offre de rachat sur ${target.name} : ${money(chk.price)} (valeur nette + ${pctOf(chk.offer)}). Ses actionnaires voteront dans ${days} jours.`, { company: buyer.id, kind: 'event' });
  leaderSay(state, target, buyer, 'bidOn'); // un dirigeant de l'ordinateur répond à votre offre (sim/leadersay.js)
  if (!target.human) return { ok: true, bid, fee: chk.fee, p: chk.odds.p };
  const first = !target.hostileSeen; // la première offre de la partie : la scène du bureau (ui)
  target.hostileSeen = true;
  (notes || (state.queuedNotes ??= [])).push({ kind: 'bid', company: targetId, bidId: bid.id, by: buyerId, first, text: `${buyer.name} propose ${money(chk.price)} à vos actionnaires (votre valeur nette + ${pctOf(chk.offer)}) pour racheter votre compagnie. Ils voteront le ${formatDate(bid.until, true)} si l'offre tient toujours : ${oddsText(chk.odds.p)} de chances qu'ils vendent.` });
  leaderSay(state, buyer, target, 'bid', {}, notes); // un dirigeant de l'ordinateur le dit de sa voix
  return { ok: true, bid, fee: chk.fee, p: chk.odds.p };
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
// Le dirigeant visé accepte de vendre tout de suite (sans vote : il convainc ses actionnaires).
export function acceptBid(state, bidId, notes = null, ctx = null) {
  const bid = (state.bids || []).find((b) => b.id === bidId && b.status === 'pending');
  if (!bid) return { ok: false, msg: 'Cette offre n\'est plus sur la table.' };
  return executeTakeover(state, bid.by, bid.target, notes, { sell: bid.sell || [], ctx, offer: bid.offer, feePaid: true });
}

// Chaque jour : les actionnaires votent les offres arrivées à échéance (si elles tiennent toujours), avec la chance
// annoncée le jour de l'offre ; un joueur dont l'offre attend est prévenu dès qu'elle ne tient plus ; les compagnies
// humaines rachetables sont prévenues.
export function takeoverDaily(state, notes, ctx, rng) {
  for (const bid of state.bids || []) {
    if (bid.status !== 'pending') continue;
    const t = state.companies[bid.target], b = state.companies[bid.by];
    const chk = canTakeover(state, bid.by, bid.target, { ignoreBid: bid.id, offer: bid.offer, feePaid: true });
    if (bid.until > state.t) {
      // En attendant le vote : l'acheteur humain est prévenu quand son offre cesse de tenir (règle n° 1), puis si elle tient à nouveau.
      if (b.human && !b.bankrupt && !chk.ok !== !!bid.risk) {
        bid.risk = !chk.ok;
        notes.push(chk.ok
          ? { kind: 'info', company: b.id, text: `Votre offre sur ${t.name} tient de nouveau : ses actionnaires votent le ${formatDate(bid.until, true)}.` }
          : { kind: 'bidRisk', company: b.id, other: t.id, text: `Votre offre sur ${t.name} ne tient plus : ${chk.why} Si rien ne change d'ici le vote, le ${formatDate(bid.until, true)}, elle tombera et les frais seront perdus.` });
      }
      continue;
    }
    if (!chk.ok) {
      bid.status = 'failed';
      if (t.human && !t.bankrupt) notes.push({ kind: 'info', company: t.id, text: `L'offre de rachat de ${b.name} tombe d'elle-même : elle ne tient plus.` });
      if (b.human && !b.bankrupt) notes.push({ kind: 'info', company: b.id, text: `Votre offre sur ${t.name} tombe d'elle-même, les frais sont perdus : ${chk.why}` });
      continue;
    }
    const yes = rng.chance(bid.odds ?? 1), vote = { yes, by: b.id, target: t.id, odds: bid.odds ?? 1, offer: bid.offer, id: bid.id };
    if (yes) executeTakeover(state, bid.by, bid.target, notes, { sell: bid.sell || [], ctx, offer: bid.offer, feePaid: true, vote });
    else { bid.status = 'refused'; refuse(state, b, t, bid.offer, bid.fee || 0, notes, vote); }
  }
  state.bids = (state.bids || []).filter((b) => b.status === 'pending' || state.t - b.until < 90 * D);
  // Compagnies humaines : prévenues quand un concurrent approche de la taille requise (une fois par concurrent),
  // puis quand il a la taille et les moyens (règle n° 1 : pas de rachat surprise), avec ses meilleures chances. Ce
  // second avis revient au plus une fois par an et par concurrent (sa trésorerie passe et repasse la ligne : huit avis
  // en quatre mois à la partie d'essai), et jamais pour celui dont l'offre est déjà sur la table.
  for (const c of state.companies) {
    if (!c.human || c.bankrupt || outOfTakeovers(c)) continue;
    const warned = (c.sizeWarned ??= []), risk = (c.riskWarned ??= {});
    const bidBy = pendingBid(state, c.id)?.by;
    for (const o of state.companies) {
      if (o === c || !mayBuy(o)) continue;
      const able = o.id === bidBy || canTakeover(state, o.id, c.id).ok;
      if (able) {
        if (o.id !== bidBy && (risk[o.id] == null || state.t - risk[o.id] >= TAKEOVER.rewarnDays * D)) notes.push({ kind: 'takeoverRisk', company: c.id, other: o.id, text: `${o.name} a désormais la taille et les moyens de faire une offre à vos actionnaires. À ${pctOf(TAKEOVER.offerMax)} au-dessus de votre valeur nette, ils vendraient avec ${oddsText(takeoverOdds(state, o, c, TAKEOVER.offerMax).p)} de chances : votre réputation et votre infamie les retiennent. Pour lui échapper : grandir plus vite que lui (il doit peser ${dec(TAKEOVER.size, 1)} fois votre valeur nette) ; si son offre arrive, vous pourrez demander six mois à vos actionnaires.` });
        risk[o.id] = state.t;
        if (!warned.includes(o.id)) warned.push(o.id);
      } else if (!warned.includes(o.id) && levelOf(o) >= TAKEOVER.minLevel && sizeRatio(state, o, c) >= TAKEOVER.size * TAKEOVER.warnAt) {
        warned.push(o.id);
        notes.push({ kind: 'takeoverRisk', company: c.id, other: o.id, text: `${o.name} pèse déjà ${dec(sizeRatio(state, o, c), 1)} fois votre compagnie : à ${dec(TAKEOVER.size, 1)} fois, elle pourra faire une offre à vos actionnaires. Pour lui échapper : grandir plus vite qu'elle ; si son offre arrive, vous pourrez demander six mois à vos actionnaires.` });
      }
    }
  }
}

// ---------- IA ----------
// Une fois par mois : une conquérante qui a la taille et les moyens fait une offre à un concurrent (aiOffer : la plus basse
// pour une chance sur deux, sinon la plus haute qu'elle peut payer, si elle donne au moins 30 %), en gardant une marge.
// Elle vise le plus gros de ceux qu'elle peut tenter (celui qui lui échapperait le premier).
export function aiTakeover(state, rng, company, notes = null) {
  if (company.human || !mayBuy(company)) return;
  if (!rng.chance(Math.min(0.9, TAKEOVER.aiChance * styleOf(company).takeover))) return; // selon son style
  const clean = state.companies.filter((x) => x !== company && !x.bankrupt && !outOfTakeovers(x)).length;
  let best = null;
  for (const t of state.companies) {
    if (t === company || t.bankrupt) continue;
    const chk = canTakeover(state, company.id, t.id);
    if (!chk.ok) continue;
    // Racheter sous embargo depuis une place financière (amende, expulsion) : seulement pour le tout dernier
    // concurrent en règle, celui qui donne la victoire.
    if (chk.embargo && clean > 1) continue;
    const o = aiOffer(state, company.id, t.id);
    if (!o) continue;
    const pv = takeoverPreview(state, company.id, t.id, o.offer);
    if (crossesLine(company, pv.infamy - (company.infamy || 0))) continue; // son infamie la mettrait sur la liste noire
    const worth = netWorth(state, t.id);
    if (!best || worth > best.worth) best = { t, worth, offer: o.offer };
  }
  if (best) makeBid(state, company.id, best.t.id, notes, { offer: best.offer });
}
