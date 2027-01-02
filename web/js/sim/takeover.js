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
//    de la cible la baisse, et son infamie publique autant, sur la même échelle (ses actionnaires la gardent comme ceux
//    d'une compagnie respectée ; le dossier secret ne compte qu'une fois sorti) ; la réputation de l'acheteur l'ajuste un
//    peu, son infamie publique la baisse. Face à une compagnie de la liste noire, une bonne réputation fait plus : au-dessus
//    de odds.cleanFrom, chaque point de l'acheteur efface un point de l'infamie de la cible (clearedInfamy). Après un refus,
//    plus d'offre à ces actionnaires avant trois mois, mais chaque refus les use : les offres suivantes de cet acheteur-là partent avec
//    odds.worn de chances de plus (refusedBy). Un gros prix d'un coup, ou plusieurs essais : une offre à 0 % est donc permise.
//    Ils se réunissent et votent une semaine après l'offre (TAKEOVER.voteDays ; choix du propriétaire, 2026-12-17 : « so
//    the player has to wait a bit »), à la chance affichée ce jour-là, si l'offre tient toujours (taille, trésorerie) ;
//    un acheteur n'a qu'une offre en attente à la fois, et un joueur est prévenu dès que la sienne ne tient plus.
//    Le verdict a son film (ui/bigboard.js) pour le joueur acheteur ou visé.
//  Rythme : les rachats s'ouvrent au niveau TAKEOVER.minLevel + 1, et chacun demande une tentative accordée par le conseil
//    des actionnaires (sim/pact.js : des places de la promesse de juin, tenue, changées en tentatives ; choix du propriétaire
//    2026-12-20, à la place d'« un rachat réussi par an »). Une offre en use une, acceptée ou non ; une créance aussi.
//  Liste noire : une compagnie de la liste noire n'achète personne (les autorités bloqueraient la vente). Elle s'achète,
//    avec la même règle (son infamie publique retient ses actionnaires comme avant), mais elle est démantelée au lieu
//    d'être reprise (choix du propriétaire 2026-12-20 : « you dont absorb, you dismantle the company if it has infamy.
//    Some ships can be sold, other become pirates ») : ses navires marqués par l'embargo passent aux pirates, qui
//    chassent ceux du racheteur DISMANTLE.huntDays jours ; les autres sont vendus au courtier pour le racheteur. Rien ne
//    rejoint sa flotte, rien de sa réputation ni de son infamie ne déteint ; il reprend ses liquidités et ses dettes.
//  Le racheteur reprend tout : navires, commandes, contrats en cours, liquidités et dettes, ses
//    chargeurs (la meilleure fidélité des deux) ; sa réputation se rapproche de celle de la cible.
//  Briser (choix du propriétaire 2026-12-20, « buy or break ») : une compagnie endettée au-delà de sa limite de crédit
//    (core.js creditLimit) peut être reprise sans la règle de taille ni le vote par celle qui a le plus dépensé contre
//    elle sur douze mois (coups du QG stratégique, chargeurs débauchés, dénonciations : honours.js), qui dépose une créance. Prix :
//    l'offre la plus basse, payée comptant, dettes reprises, sans frais ; les mêmes suites qu'un rachat (navires sous la
//    limite du pacte, frais de grande flotte, réputation qui déteint, une tentative accordée par le conseil), et BREAK.virtue de
//    vertu en moins. La cible a BREAK.graceDays jours pour ramener sa dette sous sa limite : la créance tombe alors.
//  Navires : un joueur choisit dans la fenêtre du rachat ceux qu'il garde ; les autres sont repris par le courtier le
//    jour même, voyage en cours compris (frais de grande flotte, core.js : une flotte rachetée dépasse vite les 12 navires
//    sans frais ; règle n° 2, pas de corvée de vente). L'ordinateur revend de lui-même (ai.js).
//  Cible humaine : l'offre est annoncée, avec la chance du vote, figée ce jour-là (règle n° 1) ; ses actionnaires votent
//    au bout de 30 jours (TAKEOVER.bidDays, le temps de répondre) si l'offre tient toujours (taille, trésorerie). Le dirigeant peut demander six mois aux
//    actionnaires pour redresser la barre (chance affichée, selon sa confiance), ou vendre tout de suite. Il est prévenu
//    dès qu'un concurrent approche de la taille requise.
//  Trésor de guerre (sim/chest.js, choix du propriétaire 2026-12-28) : l'argent d'une compagnie en difficulté rachetée et démantelée.
//    Il paie le prix et les frais d'un rachat avant la caisse, et compte dans la taille de l'acheteur ; jamais dans sa valeur.
//  Investisseurs (sim/investors.js, choix du propriétaire 2027-01-01) : leur argent compte dans la taille et paie ce qui manque au prix d'un
//    rachat (sim/raidmoney.js lentFor ; pas ses frais, ni une créance). Ils sont remboursés le jour même (repay) avec les liquidités
//    de la cible et ses navires vendus ; ce qui manque va à la dette de l'acheteur, et ils refusent une offre qui la porterait
//    au-dessus de sa limite de crédit (debtAfter).
//  Ordinateur : seules les compagnies conquérantes rachètent (leur fiche le dit), avec la même règle (aiOffer).
import { takeoverDiscount, embargoPenalty, HOME } from './home.js';
import { PORTS, FLAGS } from '../data/ports.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import { netWorth, chron, cargoLoans, fleetValue, shipsOf, ownShips, news, book, standing, changeTrust, changeVirtue, levelOf, fleetName, removeShip, fleetOverhead, fleetFree, creditLimit, shipStock, stockIn } from './core.js';
import { taintActive } from './shady.js';
import { PACT, buysLeft, setBuySight } from './pact.js';
import { salePrice, shipValue } from './economy.js';
import { onEliminated } from './honours.js';
import { passFar } from './far.js';
import { crossesLine } from './shadow.js';
import { chestOf, investorsOf, alone, raidCash, lentFor, payRaid, repay } from './raidmoney.js';
export { chestOf, investorsOf, alone, raidCash };
import { OFFICE_TIERS } from '../data/offices.js';
import { money, dec, num, numMax1, pctOf, oddsText } from './format.js';
import { styleOf } from '../data/aistyles.js';
import { closeDepot } from './depot.js';
import { leaderSay } from './leadersay.js';

const D = HOURS_PER_DAY;
export const TAKEOVER = {
  size: 2,               // il faut peser deux fois la valeur nette de la cible (choix du propriétaire 2026-12-24 ; 2,5 avant)
  offerMin: 0.2,         // l'offre aux actionnaires : de 20 % au-dessus de la valeur nette…
  offerMax: 1,           // …à 100 % au-dessus…
  offerStep: 0.1,        // …par pas de 10 %
  fee: 0.03,             // chaque tentative : 3 % de la valeur nette de la cible (banquiers, avocats), perdus quoi qu'il arrive
  odds: {                // la chance que les actionnaires vendent (0 à max) :
    offer: 0.8,          //   +8 points par 10 % d'offre (+50 % → 40 points, +100 % → 80)
    rep: 0.003,          //   −0,3 point par point de réputation de la cible, jusqu'à repKnee…
    repKnee: 85,         //   …puis, au-dessus de 85, chaque point compte repTop (choix du propriétaire 2026-12-19 : « the
    repTop: 0.023,       //   highest respect points should actually be valued way more ») : −60 points à 100 (−25,5 à 85)
                         //   l'infamie publique de la cible la retient comme sa réputation, sur la même échelle (choix du
                         //   propriétaire 2026-12-20 : « Like trust » ; −1 point par point avant) : −24 points à 80, la ligne
                         //   de la liste noire
    infamyMax: 100,      //   …et s'arrête à 100, comme elle (choix du propriétaire 2026-12-24) : l'infamie ne redescend
                         //   jamais, et à 300 ou 900 personne ne pouvait plus racheter une compagnie de l'ombre
    buyerRep: 0.2,       //   la réputation de l'acheteur : de −10 points (0) à +10 (100)
    cleanFrom: 50,       //   face à la liste noire, chaque point de sa réputation au-dessus de 50 efface un point de l'infamie
                         //   de la cible (choix du propriétaire 2026-12-25) : à +100 %, 17 % de chances à 50, 57 % à 70
    buyerInfamy: 0.005,  //   −0,5 point par point d'infamie publique de l'acheteur
    worn: 0.1,           //   +10 points par offre que ces actionnaires lui ont déjà refusée, pour toute la partie (choix du
                         //   propriétaire 2027-01-02 : « either try to make one big buy by burning cash, or erode the shareholder's
                         //   willingness to keep by sending multiple offers over time » ; « let's try to not make it too strong :
                         //   every refused offer adds 10% »)
    max: 0.9,            //   jamais plus de 90 %
  },
  waitDays: 90,          // après un refus : trois mois avant de refaire une offre à ces actionnaires
  minLevel: 2,           // rachats et créances s'ouvrent au niveau 3 (indice 2) : « Le siège de la compagnie » (choix du
                         // propriétaire 2026-12-20 : « Level 3 is enough. A player that will take buying attempts will
                         // sacrifice his growth » ; le niveau 5 avant)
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

// Les offres de cet acheteur que les actionnaires de cette compagnie ont déjà refusées : chacune les a usés un peu (odds.worn).
export const refusedBy = (buyer, targetId) => buyer.swayed?.[targetId] || 0;
// « Vous en avez … », à la fin des refus faute d'argent.
const haveText = (buyer, cash) => (investorsOf(buyer) > 0 ? `Avec vos investisseurs, vous en avez ${money(Math.max(0, cash))}.` : chestOf(buyer) > 0 ? `Avec votre trésor de guerre, vous en avez ${money(Math.max(0, cash))}.` : `Vous en avez ${money(Math.max(0, cash))}.`);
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
const infamyOf = (c) => Math.max(0, Math.min(TAKEOVER.odds.infamyMax, c.infamy || 0));
// Les points de chance qu'une réputation r retire à l'acheteur (actionnaires fidèles) : TAKEOVER.odds.rep par point
// jusqu'à repKnee, repTop par point au-dessus.
export function repShield(r) {
  const O = TAKEOVER.odds;
  return Math.min(r, O.repKnee) * O.rep + Math.max(0, r - O.repKnee) * O.repTop;
}
// Les points d'infamie d'une compagnie de la liste noire que la réputation de l'acheteur efface dans ce vote.
export function clearedInfamy(buyer, target) {
  return target.blacklisted ? Math.min(infamyOf(target), Math.max(0, repOf(buyer) - TAKEOVER.odds.cleanFrom)) : 0;
}
// La chance que les actionnaires de la cible vendent à cette offre, et ce qui la fait (parts en fraction, signées).
export function takeoverOdds(state, buyer, target, offer = TAKEOVER.offerMin) {
  const O = TAKEOVER.odds;
  const parts = [
    { key: 'offer', v: offerOf(offer) * O.offer },
    { key: 'rep', v: -repShield(repOf(target)) },
    { key: 'infamy', v: -repShield(infamyOf(target) - clearedInfamy(buyer, target)) },
    { key: 'buyerRep', v: (repOf(buyer) / 100 - 0.5) * O.buyerRep },
    { key: 'buyerInfamy', v: -infamyOf(buyer) * O.buyerInfamy },
    { key: 'worn', v: refusedBy(buyer, target.id) * O.worn },
    // « Barrer ses rachats » (QG stratégique, sim/warroom.js) : des points en moins au prochain vote de l'acheteur.
    { key: 'barred', v: buyer.voteMalus && buyer.voteMalus.until > state.t ? -buyer.voteMalus.pts / 100 : 0 },
  ];
  const raw = parts.reduce((a, x) => a + x.v, 0);
  return { p: Math.max(0, Math.min(O.max, raw)), raw, parts };
}
// Taille de l'acheteur, son trésor de guerre et ses investisseurs compris, rapportée à celle de la cible (qui n'a pas le sien pour se défendre), et jauge (0 : pas plus gros qu'elle ; 1 : la taille requise).
export const sizeRatio = (state, buyer, target) => (netWorth(state, buyer.id) + chestOf(buyer) + investorsOf(buyer)) / worthOf(state, target);
export const sizeGauge = (state, buyer, target) => Math.max(0, Math.min(1, (sizeRatio(state, buyer, target) - 1) / (TAKEOVER.size - 1)));
// Plus de tentative accordée par le conseil (sim/pact.js) : la raison, une phrase entière.
export const NO_BUYS = 'Il ne vous reste aucune tentative de rachat : demandez-en à votre conseil en juin, et tenez la promesse.';
// Un concurrent en vue (k de la taille requise) : l'ordinateur sans dirigeant demande alors des tentatives (sim/pact.js aiPick).
setBuySight((state, c, k) => state.companies.some((r) => r !== c && !r.bankrupt && sizeRatio(state, alone(c), r) >= TAKEOVER.size * k));
// Hors du jeu des rachats comme acheteur : la liste noire (les autorités bloqueraient la vente).
export const outOfTakeovers = (c) => !!c.blacklisted;
// Rachetée, une compagnie de la liste noire est démantelée (dismantle), pas reprise.
export const dismantled = (c) => !!c.blacklisted;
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
// offerMax. feePaid : les frais de la tentative sont déjà payés (le jour du vote, vente acceptée). sell : les navires de la cible qu'il
// vendrait (des investisseurs regardent ce qu'il devrait après ; null : tous ceux qui se vendent).
export function canTakeover(state, buyerId, targetId, { ignoreBid = null, offer = TAKEOVER.offerMin, feePaid = false, sell = null } = {}) {
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  if (!buyer || !target || buyer === target || buyer.bankrupt) return { ok: false, ratio: 0, why: 'Rachat impossible.' };
  if (target.bankrupt) return { ok: false, why: target.absorbed ? 'Cette compagnie a déjà été rachetée.' : 'Cette compagnie a fait faillite.' };
  const k = offerOf(offer);
  const price = takeoverPrice(state, target, buyer, k), fee = feePaid ? 0 : takeoverFee(state, target), ratio = sizeRatio(state, buyer, target);
  const odds = takeoverOdds(state, buyer, target, k);
  // Place financière qui rachète une compagnie d'un pays sous embargo : amende et expulsion (home.js).
  const embargo = embargoPenalty(buyer, target, price), cash = raidCash(state, buyer, price, fee, { fine: embargo?.fine });
  const base = { price, fee, offer: k, odds, cash, ratio, ok: false, embargo };
  // Liste noire : les autorités bloqueraient ses achats.
  if (outOfTakeovers(buyer)) return { ...base, out: true, why: 'Sur la liste noire, votre compagnie ne peut plus racheter personne : les autorités bloqueraient la vente. Il reste à ruiner vos concurrents.' };
  if (!mayBuy(buyer)) return { ...base, why: 'Cette compagnie ne rachète pas ses concurrents.' };
  if (levelOf(buyer) < TAKEOVER.minLevel) return { ...base, why: `Les rachats s'ouvrent au niveau ${TAKEOVER.minLevel + 1} (${OFFICE_TIERS[TAKEOVER.minLevel].name.toLowerCase()}).` };
  if (ratio < TAKEOVER.size) return { ...base, small: true, why: `Il faut peser ${numMax1(TAKEOVER.size)} fois sa valeur nette : vous en êtes à ${dec(Math.max(0, ratio), 1)} fois.` };
  if (!feePaid && buysLeft(buyer) <= 0) return { ...base, noBuys: true, why: NO_BUYS };
  const rp = reprieveOf(state, target);
  if (rp) return { ...base, why: `Ses actionnaires ont accordé six mois à son dirigeant : aucun rachat avant le ${formatDate(rp.until, true)}.`, reprieve: rp };
  const bid = pendingBid(state, targetId);
  if (bid && bid.id !== ignoreBid) return { ...base, why: bid.by === buyerId ? 'Votre offre est déjà sur la table.' : 'Une autre offre est déjà sur la table.' };
  const own = ownBid(state, buyerId, ignoreBid);
  if (own) return { ...base, why: `Votre offre sur ${state.companies[own.target].name} attend le vote de ses actionnaires, le ${formatDate(own.until, true)} : une à la fois.` };
  const claim = breakOf(state, targetId);
  if (claim) return { ...base, why: claim.by === buyerId ? 'Votre créance sur elle est déjà déposée.' : 'Un concurrent a déjà déposé une créance sur elle.' };
  const mine = ownBreak(state, buyerId);
  if (mine) return { ...base, why: `Votre créance sur ${state.companies[mine.target].name} attend son échéance, le ${formatDate(mine.until, true)} : une affaire à la fois.` };
  const wait = !feePaid && bidWaitOf(state, buyer, targetId);
  if (wait) return { ...base, wait, why: `Ses actionnaires ont refusé votre dernière offre : pas de nouvelle offre avant le ${formatDate(wait, true)}.` };
  const need = price + fee + (embargo?.fine || 0);
  if (cash < need) {
    return { ...base, why: embargo
      ? `Il faut ${money(need)} de trésorerie nette, prix, frais et amende compris (liquidités moins dettes et prêts sur cargaison) : un rachat se paie comptant, sans emprunt. ${haveText(buyer, cash)}`
      : `Il faut ${money(need)} de trésorerie nette, prix et frais compris (liquidités moins dettes et prêts sur cargaison) : un rachat se paie comptant, sans emprunt. ${haveText(buyer, cash)}` };
  }
  // Ses investisseurs refusent une offre qui le laisserait au-dessus de sa limite de crédit (règle n° 1) ; le jour du vote, c'est signé.
  if (!feePaid && investorsOf(buyer) > 0) {
    const after = debtAfter(state, buyerId, targetId, { offer: k, sell });
    if (after.over) return { ...base, after, over: true,
      why: `Vos investisseurs refusent : après ce rachat, vous devriez ${money(after.debt)}, pour une limite de crédit de ${money(after.limit)}. Vendez plus de ses navires, offrez moins, ou remboursez d'abord une partie de votre dette.` };
  }
  return { ...base, ok: true };
}
// Ce que l'acheteur devra le lendemain du rachat (sa dette, celle de la cible, leurs prêts sur cargaison, et ce que ses investisseurs
// n'ont pas retrouvé), face à sa limite de crédit avec les navires gardés (core.js creditLimit). lent : ce que les investisseurs paient ;
// june : sa limite si la promesse de juin est rompue (sim/pact.js, au pire le plancher), null s'il n'a rien promis ; over : il leur devrait encore de l'argent, au-dessus de sa limite (ils refusent).
export function debtAfter(state, buyerId, targetId, { offer = TAKEOVER.offerMin, sell = null, claim = false } = {}) {
  const buyer = state.companies[buyerId], target = state.companies[targetId], gone = dismantled(target), P = buyer.pact;
  const price = takeoverPrice(state, target, buyer, offer), fee = claim ? 0 : takeoverFee(state, target);
  const lent = claim ? 0 : lentFor(state, buyer, price, fee, embargoPenalty(buyer, target, price)?.fine);
  let got = target.cash, kept = 0;
  if (gone) got += dismantleFleet(state, targetId).proceeds + (state.orders || []).filter((o) => o.owner === targetId).reduce((a, o) => a + (o.paid || 0), 0);
  else for (const s of ownShips(state, targetId)) { if (!buyoutLock(s) && (!sell || sell.includes(s.id))) got += buyoutSale(state, s); else kept += shipValue(state, s); }
  const left = lent - Math.min(lent, Math.max(0, got)), fleet = fleetValue(state, buyerId) + kept, x = { ...buyer, confidence: takeoverPreview(state, buyerId, targetId, offer).confidence };
  const debts = (c) => (c.debt || 0) + cargoLoans(state, c.id), debt = debts(buyer) + debts(target) + left, limit = creditLimit(state, x, fleet);
  return { lent, left, before: debts(buyer), debt, limit, over: left > 0 && debt > limit,
    june: P?.kind && !buyer.lender && P.bank > PACT.floor ? creditLimit(state, { ...x, confidence: x.confidence - PACT.brokenTrust, pact: { ...P, bank: PACT.floor } }, fleet) : null };
}
// Les navires à vendre pour que ses investisseurs acceptent cette offre : ceux qu'il ne garde pas déjà (sell), puis les autres dans cet
// ordre (order, des id ; par défaut du moins cher au plus cher), jusqu'à repasser sous sa limite. Sans investisseurs : sell tel quel.
export function sellToFit(state, buyerId, targetId, offer, sell = [], order = null) {
  const out = [...sell], rest = (order || ownShips(state, targetId).sort((a, b) => salePrice(state, a) - salePrice(state, b)).map((s) => s.id)).filter((id) => !out.includes(id));
  if (investorsOf(state.companies[buyerId]) > 0) while (rest.length && debtAfter(state, buyerId, targetId, { offer, sell: out }).over) out.push(rest.shift());
  return out;
}

// L'offre la plus haute que cet acheteur peut payer aujourd'hui (frais et amende compris, `reserve` de marge), ou null.
export function maxOffer(state, buyerId, targetId, reserve = 1) {
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  const fee = takeoverFee(state, target);
  let best = null;
  for (const k of OFFERS) {
    const price = takeoverPrice(state, target, buyer, k), fine = embargoPenalty(buyer, target, price)?.fine || 0, cash = raidCash(state, buyer, price, fee, { k: reserve, fine });
    if (cash < (price + fee + fine) * reserve) continue;
    if (investorsOf(buyer) > 0 && debtAfter(state, buyerId, targetId, { offer: k }).over) continue;
    best = k;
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
  // Démantelée (liste noire) : rien de sa réputation ni de son infamie ne déteint.
  const w = dismantled(target) ? 0 : TAKEOVER.repBlend * (vt / Math.max(1, vb + vt));
  return {
    price: takeoverPrice(state, target, buyer, offer), fee: takeoverFee(state, target), worth: netWorth(state, target.id), ships: ownShips(state, target.id).length,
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
// La flotte de la cible telle que la fenêtre du rachat la présente, et les frais de grande flotte du racheteur selon ce qu'il vend.
export function buyoutFleet(state, buyerId, targetId, sell = []) {
  const ships = ownShips(state, targetId).map((ship) => ({ ship, price: buyoutSale(state, ship), lock: buyoutLock(ship) }));
  const gone = ships.filter((x) => !x.lock && sell.includes(x.ship.id));
  const mine = ownShips(state, buyerId).length, after = mine + ships.length - gone.length;
  return { ships, mine, after, sold: gone.length, proceeds: gone.reduce((s, x) => s + x.price, 0), overheadNow: fleetOverhead(mine, fleetFree(state, buyerId)), overhead: fleetOverhead(after, fleetFree(state, buyerId)) };
}

// ---------- Démanteler une compagnie de la liste noire ----------
export const DISMANTLE = {
  huntDays: 120,  // les navires passés aux pirates chassent ceux du racheteur quatre mois…
  huntPer: 0.1,   // …chacun +10 % aux chances d'attaque de ses voyages en zone de pirates (perks.js piratesK)…
  huntMax: 1,     // …jusqu'au double
};
// Un navire qui passe aux pirates au démantèlement : marqué par l'embargo (shady.js), ou pris dans une affaire qui ne se
// revend pas (affaire noire, colis discret, déjà aux mains des pirates). Un navire saisi reste aux autorités.
const piratePick = (state, ship) => !!(taintActive(state, ship) || ship.dark || ship.contraband || ship.hijacked);
// Ce que donnerait le démantèlement aujourd'hui (montré avant l'offre, règle n° 1).
export function dismantleFleet(state, targetId) {
  const ships = ownShips(state, targetId);
  const pirates = ships.filter((s) => piratePick(state, s)), seized = ships.filter((s) => !piratePick(state, s) && s.seized);
  const sold = ships.filter((s) => !piratePick(state, s) && !s.seized);
  const k = Math.min(DISMANTLE.huntMax, DISMANTLE.huntPer * pirates.length);
  return { pirates: pirates.length, seized: seized.length, sold: sold.length, proceeds: sold.reduce((a, s) => a + buyoutSale(state, s), 0), k };
}
// Les pirates d'une compagnie démantelée chassent le racheteur (company.pirateHunt, lu par perks.js piratesK) ; une
// seconde compagnie démantelée ajoute ses navires et repousse la date.
function startHunt(state, buyer, n, from) {
  if (!n) return null;
  const H = buyer.pirateHunt, total = (H?.n || 0) + n;
  buyer.pirateHunt = { n: total, k: Math.min(DISMANTLE.huntMax, DISMANTLE.huntPer * total), until: Math.max(H?.until || 0, state.t + DISMANTLE.huntDays * D), from };
  return buyer.pirateHunt;
}
// Le démantèlement : les navires marqués passent aux pirates, les autres sont vendus au courtier ; les commandes sont
// annulées (ce qui est payé revient au racheteur) ; le racheteur reprend liquidités, dettes et paiements à encaisser.
function dismantle(state, buyer, target, chk, notes, ctx, vote, claim) {
  closeDepot(state, target);
  const pirates = [], sold = [];
  let proceeds = 0;
  for (const s of shipsOf(state, target.id)) {
    if (piratePick(state, s)) { pirates.push(s); removeShip(state, ctx, s, 'pirates'); continue; }
    if (s.seized) { removeShip(state, ctx, s, 'saisi'); continue; }
    const price = buyoutSale(state, s);
    proceeds += price; sold.push(s);
    removeShip(state, ctx, s, 'vendu', price); // un prêt sur cargaison reste dû par la cible : il passe au racheteur avec ses dettes
  }
  let refund = 0;
  for (const o of (state.orders || []).filter((x) => x.owner === target.id)) refund += o.paid || 0;
  state.orders = (state.orders || []).filter((x) => x.owner !== target.id);
  const lent = claim ? 0 : lentFor(state, buyer, chk.price, 0, chk.embargo?.fine), got = target.cash + proceeds + refund;
  payRaid(state, buyer, chk.price, lent);
  book(state, buyer, got, 'rachats');
  buyer.debt += target.debt;
  buyer.lastBuyout = state.t;
  for (const c of state.contracts) { if (c.takenCo === target.id) c.takenCo = buyer.id; if (c.reservedFor === target.id) c.reservedFor = null; }
  for (const p of state.payments || []) if (p.company === target.id) p.company = buyer.id;
  for (const r of state.receivables || []) if (r.company === target.id) r.company = buyer.id;
  if (claim) { claim.status = 'done'; changeVirtue(buyer, -BREAK.virtue, 'créance'); }
  closeAffairs(state, target, claim);
  target.cash = 0; target.debt = 0;
  target.bankrupt = true;
  target.absorbed = { by: buyer.id, t: state.t, price: chk.price, dismantled: true, broken: !!claim };
  onEliminated(state, target, buyer.id);
  passFar(state, target.id, buyer.id);
  const hunt = startHunt(state, buyer, pirates.length, target.name);
  news(state, `${buyer.name} reprend ${target.name}, sur la liste noire, et la démantèle : ses navires sont vendus, et ceux marqués par l'embargo passent aux pirates.`, { company: buyer.id, kind: 'event' });
  if (notes) {
    if (buyer.human) {
      notes.push({ kind: 'takeover', company: buyer.id, other: target.id, vote, text: claim
        ? `Les créanciers de ${target.name} vous la cèdent pour ${money(chk.price)}, et vous la démantelez : ${sold.length} navire(s) vendu(s) pour ${money(proceeds)}. Ses dettes sont les vôtres.`
        : `Vous avez racheté ${target.name} pour ${money(chk.price)} et l'avez démantelée : ${sold.length} navire(s) vendu(s) pour ${money(proceeds)}. Ses dettes sont les vôtres.` });
      if (hunt) notes.push({ kind: 'info', company: buyer.id, text: `${pirates.length} navire(s) de ${target.name} marqué(s) par l'embargo passent aux pirates : jusqu'au ${formatDate(hunt.until, true)}, ils chassent vos navires, chances d'attaque +${pctOf(hunt.k)} en zone de pirates.` });
    }
    if (target.human) notes.push({ kind: 'absorbed', company: target.id, other: buyer.id, vote, dismantled: true, text: `${buyer.name} a repris votre compagnie pour ${money(chk.price)} et la démantèle. La partie est finie pour ${target.name}.` });
  }
  if (!claim) repay(state, buyer, target, lent, got, notes);
  return { ok: true, price: chk.price, ships: 0, sold: sold.length, proceeds, pirates: pirates.length, dismantled: true };
}
// Les coups du QG stratégique de la cible (seule ou à deux) et contre elle s'arrêtent sans rapport (sim/warroom.js, le champ
// state.war lu tel quel : pas d'import, ce module est dans un nœud) ; ses offres et ses créances sont closes.
function closeAffairs(state, target, claim = null) {
  for (const m of state.war || []) if ((m.by === target.id || m.partner === target.id || m.target === target.id) && m.open) { m.open = false; m.end = state.t; m.plan = []; }
  for (const b of state.bids || []) if ((b.target === target.id || b.by === target.id) && b.status === 'pending') b.status = b.target === target.id ? 'done' : 'void';
  for (const b of state.breaks || []) if ((b.target === target.id || b.by === target.id) && b.status === 'pending' && b !== claim) b.status = 'void';
}

// Le rachat lui-même.
// offer : l'offre retenue ; feePaid : les frais de la tentative sont déjà payés (makeBid) ; vote : le verdict des actionnaires
// (takeoverDaily), joint aux notes des joueurs pour son film ; claim : une créance arrivée à échéance (briser, breakDaily).
export function executeTakeover(state, buyerId, targetId, notes = null, { sell = [], ctx = null, offer = TAKEOVER.offerMin, feePaid = true, vote = null, claim = null } = {}) {
  const chk = claim ? { ...canBreak(state, buyerId, targetId, { ignore: claim.id, due: true }), fee: 0, offer: TAKEOVER.offerMin }
    : canTakeover(state, buyerId, targetId, { ignoreBid: pendingBid(state, targetId)?.id, offer, feePaid, sell });
  if (!chk.ok) return { ok: false, msg: chk.why };
  for (const s of state.ships.filter((x) => x.owner === targetId && x.lent)) removeShip(state, ctx, s, 'rendu'); // un navire prêté ne se rachète pas
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  if (chk.fee) payRaid(state, buyer, chk.fee); // frais pas encore payés (appel direct)
  if (dismantled(target)) return dismantle(state, buyer, target, chk, notes, ctx, vote, claim);
  const pv = takeoverPreview(state, buyerId, targetId, chk.offer);
  // Entrepôt de la cible (sim/depot.js) : son stock est vendu au cours et le bâtiment revendu, l'argent suit la caisse.
  closeDepot(state, target);
  // Argent : le prix aux actionnaires (le trésor de guerre, la caisse, puis les investisseurs) ; les liquidités et les dettes de la cible passent au racheteur.
  const lent = claim ? 0 : lentFor(state, buyer, chk.price, 0, chk.embargo?.fine), till = target.cash;
  payRaid(state, buyer, chk.price, lent);
  book(state, buyer, till, 'rachats');
  buyer.debt += target.debt;
  buyer.lastBuyout = state.t;
  // Navires, commandes, contrats en cours, paiements à encaisser. La marchandise de négoce à bord vient avec les navires,
  // payée par le rachat (hors du bénéfice) : elle ne fait que sa marge à la vente (core.stockIn).
  stockIn(buyer, shipsOf(state, target.id).reduce((a, s) => a + shipStock(s), 0));
  for (const s of state.ships) if (s.owner === target.id) { s.owner = buyer.id; s.name = fleetName(state, buyer.id, s.name, s.id); s.aiRetire = null; s.gift = null; } // pas deux noms pareils dans la flotte ; le racheteur décide seul de ses ventes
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
  closeAffairs(state, target, claim);
  if (claim) { claim.status = 'done'; changeVirtue(buyer, -BREAK.virtue, 'créance'); }
  target.cash = 0; target.debt = 0;
  target.bankrupt = true;
  target.absorbed = { by: buyer.id, t: state.t, price: chk.price, broken: !!claim };
  onEliminated(state, target, buyer.id);
  passFar(state, target.id, buyer.id);
  news(state, claim
    ? `Les créanciers de ${target.name}, endettée au-delà de sa limite, la cèdent à ${buyer.name} : ${money(chk.price)}, dettes reprises ; sa flotte de ${pv.ships} navire(s) passe sous ses couleurs.`
    : `Les actionnaires de ${target.name} acceptent l'offre de ${buyer.name} : ${money(chk.price)}, sa flotte de ${pv.ships} navire(s) passe sous ses couleurs.`, { company: buyer.id, kind: 'event' });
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
    if (buyer.human) notes.push({ kind: 'takeover', company: buyer.id, other: target.id, vote, text: claim
      ? (sold
        ? `Les créanciers de ${target.name} vous la cèdent pour ${money(chk.price)}, dettes reprises : ${pv.ships - sold} navire(s) gardé(s), ${sold} vendu(s) le jour même pour ${money(proceeds)}. Briser un concurrent vous coûte ${BREAK.virtue} points de vertu.`
        : `Les créanciers de ${target.name} vous la cèdent pour ${money(chk.price)}, dettes reprises : sa flotte de ${pv.ships} navire(s) rejoint la vôtre. Briser un concurrent vous coûte ${BREAK.virtue} points de vertu.`)
      : sold
        ? `Vous avez racheté ${target.name} pour ${money(chk.price)} : ${pv.ships - sold} navire(s) gardé(s), ${sold} vendu(s) le jour même pour ${money(proceeds)}.`
        : `Vous avez racheté ${target.name} pour ${money(chk.price)} : sa flotte de ${pv.ships} navire(s) rejoint la vôtre.` });
    if (target.human) notes.push({ kind: 'absorbed', company: target.id, other: buyer.id, vote, broken: !!claim, text: claim
      ? `Votre dette n'est pas revenue sous votre limite de crédit : vos créanciers cèdent votre compagnie à ${buyer.name} pour ${money(chk.price)}. La partie est finie pour ${target.name}.`
      : `${buyer.name} a racheté votre compagnie pour ${money(chk.price)}. Vos actionnaires ont vendu : la partie est finie pour ${target.name}.` });
  }
  if (!claim) repay(state, buyer, target, lent, till + proceeds, notes);
  return { ok: true, price: chk.price, ships: pv.ships, sold, proceeds };
}

// Un refus des actionnaires : les frais sont perdus, et plus d'offre de cet acheteur avant TAKEOVER.waitDays ; mais ce refus les a
// usés : ses prochaines offres partent avec TAKEOVER.odds.worn de plus (pas quand ils donnent six mois à leur dirigeant, askReprieve).
// vote : le verdict (takeoverDaily), joint aux notes des joueurs pour son film.
function refuse(state, buyer, target, offer, fee, notes, vote) {
  const until = state.t + TAKEOVER.waitDays * D;
  (buyer.bidWait ??= {})[target.id] = until;
  (buyer.swayed ??= {})[target.id] = refusedBy(buyer, target.id) + 1;
  const more = num(TAKEOVER.odds.worn * 100);
  chron(state, target, 'bid', { by: buyer.id });
  news(state, `Les actionnaires de ${target.name} refusent l'offre de ${buyer.name} (valeur nette + ${pctOf(offer)}).`, { company: target.id, kind: 'event' });
  if (notes && buyer.human) notes.push({ kind: 'info', company: buyer.id, vote, text: `Les actionnaires de ${target.name} refusent votre offre : les frais (${money(fee)}) sont perdus, et pas de nouvelle offre à ces actionnaires avant le ${formatDate(until, true)}. Ce refus ajoute ${more} points à vos prochaines offres.` });
  if (notes && target.human) notes.push({ kind: 'info', company: target.id, vote,
    text: `Vos actionnaires refusent l'offre de ${buyer.name} : ${target.name} reste à vous. Pas de nouvelle offre de sa part avant le ${formatDate(until, true)}, mais ce refus ajoute ${more} points à ses prochaines offres.` });
  return { ok: true, refused: true, until, fee };
}

// Faire une offre : les frais sont payés tout de suite, la chance du vote est figée ce jour-là, et les actionnaires
// votent au bout de TAKEOVER.voteDays (ceux d'une compagnie humaine, prévenue, au bout de TAKEOVER.bidDays).
// offer : de TAKEOVER.offerMin à offerMax ; `sell` : les navires de la cible que le racheteur ne garde pas.
export function makeBid(state, buyerId, targetId, notes = null, { sell = [], offer = TAKEOVER.offerMin } = {}) {
  const chk = canTakeover(state, buyerId, targetId, { offer, sell });
  if (!chk.ok) return { ok: false, msg: chk.why };
  const target = state.companies[targetId], buyer = state.companies[buyerId];
  payRaid(state, buyer, chk.fee); // banquiers et avocats : payés quoi qu'il arrive
  if (buyer.pact) buyer.pact.buys = Math.max(0, (buyer.pact.buys || 0) - 1); // une tentative du conseil, acceptée ou non
  if (buyer.voteMalus && chk.odds.parts.some((x) => x.key === 'barred' && x.v)) buyer.voteMalus = null; // « Barrer ses rachats » : ce vote-là
  const days = target.human ? TAKEOVER.bidDays : TAKEOVER.voteDays;
  const bid = { id: state.nextId++, by: buyerId, target: targetId, offer: chk.offer, price: chk.price, fee: chk.fee, odds: chk.odds.p, worn: refusedBy(buyer, targetId), t: state.t, until: state.t + days * D, status: 'pending', asked: false, sell };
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

// ---------- Briser un concurrent trop endetté (choix du propriétaire 2026-12-20, « buy or break ») ----------
export const BREAK = {
  graceDays: 30,  // la cible a 30 jours pour ramener sa dette sous sa limite de crédit (tout le monde, choix du propriétaire)
  virtue: 10,     // celui qui brise perd 10 points de vertu
  watch: 0.85,    // un joueur est prévenu quand sa dette atteint 85 % de sa limite et qu'un concurrent pourrait le briser
};
const YEAR = 365 * D;
// Endettée au-delà de sa limite de crédit (core.js : la part de la flotte que la banque prête selon le pacte, plus la confiance).
export const overLimit = (state, c) => !c.bankrupt && (c.debt || 0) > creditLimit(state, c);
// Ce que chaque concurrent encore debout a dépensé contre cette compagnie sur douze mois (honours.js onHostile :
// coups du QG stratégique, chargeurs débauchés, dénonciations), du plus au moins.
export function spentAgainst(state, target) {
  const spent = {};
  for (const a of target.hon?.attacks || []) if (state.t - a.t < YEAR) spent[a.by] = (spent[a.by] || 0) + a.cost;
  return Object.entries(spent).map(([id, cost]) => ({ c: state.companies[Number(id)], cost }))
    .filter((x) => x.c && x.c !== target && !x.c.bankrupt && x.cost > 0).sort((a, b) => b.cost - a.cost);
}
// Le seul qui peut la briser : celui qui a le plus dépensé contre elle sur douze mois ({ c, cost }), ou null.
export const breakerOf = (state, target) => spentAgainst(state, target)[0] || null;
// La créance déposée sur cette compagnie, et celle de cet acheteur (une affaire à la fois).
export const breakOf = (state, targetId) => (state.breaks || []).find((b) => b.target === targetId && b.status === 'pending') || null;
export const ownBreak = (state, byId, ignore = null) => (state.breaks || []).find((b) => b.by === byId && b.status === 'pending' && b.id !== ignore) || null;

// Peut-on déposer une créance sur cette compagnie ? due : la créance arrive à échéance (on ne regarde plus qui a le plus
// dépensé, seulement si l'acheteur peut toujours payer) ; ignore : la créance en cours.
export function canBreak(state, buyerId, targetId, { ignore = null, due = false } = {}) {
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  if (!buyer || !target || buyer === target || buyer.bankrupt) return { ok: false, why: 'Impossible.' };
  if (target.bankrupt) return { ok: false, why: target.absorbed ? 'Cette compagnie a déjà été rachetée.' : 'Cette compagnie a fait faillite.' };
  const price = takeoverPrice(state, target, buyer, TAKEOVER.offerMin), cash = raidCash(state, alone(buyer), price);
  const embargo = embargoPenalty(buyer, target, price), limit = creditLimit(state, target), top = breakerOf(state, target);
  const base = { price, cash, embargo, debt: target.debt || 0, limit, top, ok: false };
  if (outOfTakeovers(buyer)) return { ...base, out: true, why: 'Sur la liste noire, votre compagnie ne peut reprendre personne : les autorités bloqueraient la vente.' };
  if (!mayBuy(buyer)) return { ...base, why: 'Cette compagnie ne reprend pas ses concurrents.' };
  if (!overLimit(state, target)) return { ...base, safe: true, why: `Sa dette (${money(base.debt)}) reste sous sa limite de crédit (${money(limit)}) : elle ne se brise pas.` };
  if (!due) {
    if (!top) return { ...base, why: 'Personne n\'a rien dépensé contre elle en un an : seul celui qui a le plus dépensé contre elle (coups du QG stratégique, chargeurs débauchés, dénonciations) peut la briser.' };
    if (top.c !== buyer) return { ...base, why: `Seul celui qui a le plus dépensé contre elle en un an peut la briser : ${top.c.name} (${money(top.cost)}).` };
  }
  if (levelOf(buyer) < TAKEOVER.minLevel) return { ...base, why: `Briser un concurrent s'ouvre au niveau ${TAKEOVER.minLevel + 1} (${OFFICE_TIERS[TAKEOVER.minLevel].name.toLowerCase()}).` };
  if (!due) {
    if (buysLeft(buyer) <= 0) return { ...base, noBuys: true, why: NO_BUYS };
    const claim = breakOf(state, targetId);
    if (claim && claim.id !== ignore) return { ...base, why: claim.by === buyerId ? 'Votre créance sur elle est déjà déposée.' : 'Un concurrent a déjà déposé une créance sur elle.' };
    if (pendingBid(state, targetId)) return { ...base, why: 'Une offre de rachat est déjà sur la table : ses actionnaires votent d\'abord.' };
    const bid = ownBid(state, buyerId);
    if (bid) return { ...base, why: `Votre offre sur ${state.companies[bid.target].name} attend le vote de ses actionnaires, le ${formatDate(bid.until, true)} : une affaire à la fois.` };
    const mine = ownBreak(state, buyerId, ignore);
    if (mine) return { ...base, why: `Votre créance sur ${state.companies[mine.target].name} attend son échéance, le ${formatDate(mine.until, true)} : une affaire à la fois.` };
  }
  const need = price + (embargo?.fine || 0);
  if (cash < need) return { ...base, why: `Il faut ${money(need)} de trésorerie nette (liquidités moins dettes et prêts sur cargaison) : une compagnie brisée se paie comptant, sans emprunt. ${haveText(buyer, cash)}` };
  return { ...base, ok: true };
}

// Déposer une créance : rien n'est payé ce jour-là ; la cible a BREAK.graceDays jours pour ramener sa dette sous sa limite
// (règle n° 1 : un joueur visé est prévenu, avec la date et le moyen d'y échapper). `sell` : les navires qu'un joueur ne
// garderait pas (ceux d'une compagnie de la liste noire sont vendus ou passent aux pirates, sans choix).
export function fileBreak(state, buyerId, targetId, notes = null, { sell = [] } = {}) {
  const chk = canBreak(state, buyerId, targetId);
  if (!chk.ok) return { ok: false, msg: chk.why };
  const buyer = state.companies[buyerId], target = state.companies[targetId];
  const claim = { id: state.nextId++, by: buyerId, target: targetId, t: state.t, until: state.t + BREAK.graceDays * D, status: 'pending', price: chk.price, sell };
  (state.breaks ??= []).push(claim);
  if (buyer.pact) buyer.pact.buys = Math.max(0, (buyer.pact.buys || 0) - 1); // une tentative du conseil, qu'elle aboutisse ou non
  news(state, `${buyer.name} dépose une créance sur ${target.name}, endettée au-delà de sa limite de crédit : si sa dette n'y revient pas d'ici le ${formatDate(claim.until, true)}, ses créanciers la lui cèdent.`, { company: buyer.id, kind: 'event' });
  if (target.human) (notes || (state.queuedNotes ??= [])).push({ kind: 'breakClaim', company: targetId, other: buyerId, text: `${buyer.name} a déposé une créance sur votre compagnie : votre dette (${money(chk.debt)}) dépasse votre limite de crédit (${money(chk.limit)}). Ramenez-la sous cette limite d'ici le ${formatDate(claim.until, true)} (rembourser, vendre un navire), sinon vos créanciers cèdent ${target.name} à ${buyer.name}, et la partie est finie pour vous.` });
  leaderSay(state, target, buyer, 'claimOn'); // un dirigeant de l'ordinateur répond à votre créance (sim/leadersay.js)
  leaderSay(state, buyer, target, 'claim', { days: BREAK.graceDays }, notes); // ou la dépose de sa voix
  return { ok: true, claim };
}

// Chaque jour : une créance tombe si la cible repasse sous sa limite (ou disparaît) ; à échéance, la compagnie est cédée
// au déposant s'il peut toujours payer, sinon la créance tombe. Les pirates d'une compagnie démantelée lâchent prise.
function breakDaily(state, notes, ctx) {
  for (const b of state.breaks || []) {
    if (b.status !== 'pending') continue;
    const by = state.companies[b.by], t = state.companies[b.target];
    if (t.bankrupt || by.bankrupt) { b.status = 'void'; continue; }
    if (!overLimit(state, t)) {
      b.status = 'lifted';
      news(state, `${t.name} ramène sa dette sous sa limite de crédit : la créance de ${by.name} tombe.`, { company: t.id, kind: 'event' });
      if (t.human) notes.push({ kind: 'info', company: t.id, text: `Votre dette est revenue sous votre limite de crédit : la créance de ${by.name} tombe, ${t.name} reste à vous.` });
      if (by.human) notes.push({ kind: 'info', company: by.id, text: `${t.name} a ramené sa dette sous sa limite de crédit : votre créance tombe.` });
      continue;
    }
    if (b.until > state.t) continue;
    const r = executeTakeover(state, b.by, b.target, notes, { sell: b.sell || [], ctx, claim: b });
    if (!r.ok) {
      b.status = 'failed';
      if (by.human) notes.push({ kind: 'info', company: by.id, text: `Votre créance sur ${t.name} tombe : ${r.msg}` });
      if (t.human) notes.push({ kind: 'info', company: t.id, text: `${by.name} ne peut plus payer le prix : sa créance tombe, ${t.name} reste à vous.` });
    }
  }
  state.breaks = (state.breaks || []).filter((b) => b.status === 'pending' || state.t - b.until < 90 * D);
  for (const c of state.companies) {
    if (!c.pirateHunt || c.pirateHunt.until > state.t) continue;
    if (c.human && !c.bankrupt) notes.push({ kind: 'info', company: c.id, text: `Les pirates de ${c.pirateHunt.from} ont perdu la trace de vos navires : leurs chances d'attaque reviennent à la normale.` });
    c.pirateHunt = null;
  }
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
  chron(state, c, 'bid', { by: bid.by });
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
  breakDaily(state, notes, ctx);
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
    if (!c.human || c.bankrupt) continue;
    const warned = (c.sizeWarned ??= []), risk = (c.riskWarned ??= {});
    const bidBy = pendingBid(state, c.id)?.by;
    for (const o of state.companies) {
      if (o === c || !mayBuy(o)) continue;
      const able = o.id === bidBy || canTakeover(state, o.id, c.id).ok;
      if (able) {
        if (o.id !== bidBy && (risk[o.id] == null || state.t - risk[o.id] >= TAKEOVER.rewarnDays * D)) {
          const p = oddsText(takeoverOdds(state, o, c, TAKEOVER.offerMax).p);
          notes.push({ kind: 'takeoverRisk', company: c.id, other: o.id, text: c.blacklisted
            ? `${o.name} a désormais la taille et les moyens de faire une offre à vos actionnaires. À ${pctOf(TAKEOVER.offerMax)} au-dessus de votre valeur nette, ils vendraient avec ${p} de chances : votre infamie les retient, mais sa réputation au-dessus de ${TAKEOVER.odds.cleanFrom} en efface une partie (« Semer le doute » la fait baisser). Pour lui échapper : grandir plus vite que lui (il doit peser ${numMax1(TAKEOVER.size)} fois votre valeur nette) ; si son offre arrive, vous pourrez demander six mois à vos actionnaires.`
            : `${o.name} a désormais la taille et les moyens de faire une offre à vos actionnaires. À ${pctOf(TAKEOVER.offerMax)} au-dessus de votre valeur nette, ils vendraient avec ${p} de chances : votre réputation et votre infamie les retiennent. Pour lui échapper : grandir plus vite que lui (il doit peser ${numMax1(TAKEOVER.size)} fois votre valeur nette) ; si son offre arrive, vous pourrez demander six mois à vos actionnaires.` });
        }
        risk[o.id] = state.t;
        if (!warned.includes(o.id)) warned.push(o.id);
      } else if (!warned.includes(o.id) && levelOf(o) >= TAKEOVER.minLevel && sizeRatio(state, o, c) >= TAKEOVER.size * TAKEOVER.warnAt) {
        warned.push(o.id);
        notes.push({ kind: 'takeoverRisk', company: c.id, other: o.id, text: `${o.name} pèse déjà ${dec(sizeRatio(state, o, c), 1)} fois votre compagnie : à ${numMax1(TAKEOVER.size)} fois, elle pourra faire une offre à vos actionnaires. Pour lui échapper : grandir plus vite qu'elle ; si son offre arrive, vous pourrez demander six mois à vos actionnaires.` });
      }
    }
  }
}

// ---------- IA ----------
// Une fois par mois : une conquérante qui a la taille et les moyens fait une offre à un concurrent (aiOffer : la plus basse
// pour une chance sur deux, sinon la plus haute qu'elle peut payer, si elle donne au moins 30 %), en gardant une marge.
// Elle vise le plus gros de ceux qu'elle peut tenter (celui qui lui échapperait le premier). Avant tout, si elle peut
// briser un concurrent trop endetté (elle a le plus dépensé contre lui), elle dépose sa créance, en gardant la même marge.
// (Le reste du jeu des créances, pousser un concurrent endetté en frappant ses affaires, est l'affaire des cerveaux.)
export function aiTakeover(state, rng, company, notes = null) {
  if (company.human || !mayBuy(company)) return;
  const clean = state.companies.filter((x) => x !== company && !x.bankrupt).length;
  for (const t of state.companies) {
    if (t === company || t.bankrupt) continue;
    const chk = canBreak(state, company.id, t.id);
    if (!chk.ok || chk.cash < (chk.price + (chk.embargo?.fine || 0)) * TAKEOVER.aiReserve) continue;
    if (chk.embargo && clean > 1) continue;
    if (!dismantled(t) && crossesLine(company, takeoverPreview(state, company.id, t.id).infamy - (company.infamy || 0))) continue;
    if (fileBreak(state, company.id, t.id, notes).ok) return;
  }
  if (!rng.chance(Math.min(0.9, TAKEOVER.aiChance * styleOf(company).takeover))) return; // selon son style
  const best = aiTarget(state, company);
  if (best) makeBid(state, company.id, best.t.id, notes, { offer: best.offer, sell: sellToFit(state, company.id, best.t.id, best.offer) });
}
// Le rachat qu'elle ferait aujourd'hui ({ t, worth, offer }), ou null (aussi sim/investors.js : ce que des investisseurs lui ouvriraient).
export function aiTarget(state, company) {
  const clean = state.companies.filter((x) => x !== company && !x.bankrupt).length;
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
  return best;
}
