// Négoce : appels d'offres des villes et financement des cargaisons.
//
// Appel d'offres : une ville annonce qu'elle achète une marchandise à prix fixe (au-dessus du
// cours), jusqu'à une quantité et une date. Premier arrivé, premier servi : les livraisons des
// concurrents réduisent la quantité, et leurs engagements (un navire en route avec la
// marchandise) sont annoncés, avec la date d'arrivée : un navire plus proche peut leur souffler
// l'affaire, et l'on sait quand elle est perdue d'avance.
//
// Financement : la cargaison sert de garantie. Les négociants du port de chargement prêtent une
// part de sa valeur (prudents dans les grands ports établis, généreux et chers dans les ports
// louches et sous embargo) ; les acheteurs du port de destination prêtent davantage, contre la
// promesse d'y vendre. Le prêt est remboursé à la vente ; chaque prêt remboursé améliore les
// conditions de ce port. Tout est montré avant l'achat (règle 1).
import { PORTS, PORT_IDS } from '../data/ports.js';
import { GOODS, OIL_GOODS, isCleanGood } from '../data/goods.js';
import { embargoOn, SHADY_PORTS, customsLevel, gangName } from '../data/sanctions.js';
import { traderNameFor } from '../data/names.js';
import { sequelWarn } from '../data/sequels.js';
import { HOURS_PER_DAY, clamp, dateOf, formatDate } from './util.js';
import * as eco from './economy.js';
import { news, portName, companyOf, shipLog, book, loanOwedAt, loanFeeAt, loanInterestAt, LOAN_FEE, creditRoom, earnTrust, earnVirtue, VIRTUE_SOURCES, repeatShare, standing } from './core.js';
import { isSeasonal } from './ice.js';
import { shipDwt } from './tech.js';
import { HONOURS, onTenderWon } from './honours.js';
import { money, num } from './format.js';
import { gradeBonus, tenderLead } from './home.js';
import { respectCut } from './lowrespect.js';
import { reefOpen } from './reefs.js';
import { freedAt, gangHere } from './gangstars.js';
import { agreedPrice, feedsGranary } from './trident/grainprice.js';

const D = HOURS_PER_DAY;

// ---------- Opportunités du monde ----------
// Appels d'offres, lots soldés, lots louches, vente aux enchères, commande annulée, appels à l'aide d'urgence, récifs à
// replanter (sim/reefs.js) et missions spéciales de l'ordre des mers (sim/seajobs.js) : au plus
// OPPS.max ouverts en même temps dans le monde, pour que la colonne des opportunités reste lisible. Le
// compte plein, rien de nouveau n'apparaît (pas même ce qu'un événement aurait amené) avant qu'une ferme.
// Les commandes qui rouvrent une activité et l'aide qui chasse les pirates (relief, sim/sequels.js) ne comptent pas : elles
// attendent sur la page de leur port, sans carte.
export const OPPS = { max: 5 };
export function openOpps(state) {
  const live = (list) => (list || []).filter((x) => x.left > 0 && x.until > state.t && !x.relief).length;
  const aid = new Set(state.contracts.filter((c) => c.charity && !c.charity.relief && !c.charity.reef && c.takenBy === null && c.expires > state.t).map((c) => `${c.to}:${c.charity.t}`)).size;
  const jobs = state.contracts.filter((c) => c.special && c.takenBy === null && c.expires > state.t).length;
  const auction = state.auction && !state.auction.closed && state.auction.until > state.t ? 1 : 0;
  const deal = state.yardDeal && !state.yardDeal.closed && state.yardDeal.until > state.t ? 1 : 0; // commande annulée (yarddeal.js)
  const reefs = Object.keys(state.reefs).filter((id) => reefOpen(state, id)).length; // récif à replanter (reefs.js)
  return live(state.tenders) + live(state.lots) + live(state.dubiousLots) + auction + deal + aid + jobs + reefs;
}
export const oppsFull = (state) => openOpps(state) >= OPPS.max;
// Une suite ouverte (sim/sequels.js) prend la place de la prochaine opportunité tirée au hasard : celle-ci passe son tour.
export function yieldTurn(state) {
  if (!(state.sequels?.owed > 0)) return false;
  state.sequels.owed--;
  return true;
}

// ---------- Appels d'offres ----------
export const TENDER = {
  // Moitié moins d'opportunités, deux fois plus longues (choix du propriétaire, 2026-12-01 : « on est bombardés ») :
  // 0.09 et 24–42 jours avant.
  chance: 0.045,         // par jour : chance qu'une ville lance un appel d'offres (≈ un tous les 22 jours)
  max: 3,                // appels d'offres ouverts en même temps, au plus (sans compter ceux d'un événement)
  // Prime offerte au-dessus du prix de vente du port, proportionnelle à l'écart de prix naturel de la
  // marchandise (GOODS.spread) : une prime uniforme rendait les biens chers (machines, manufacturés)
  // bien trop lucratifs pour les petits cargos, au détriment du vrac.
  premium: [0.6, 1.2], premiumMin: 1.04, premiumMax: 1.3,
  days: [42, 70],        // durée (6 à 10 semaines)
  lots: [0.8, 2.0],      // quantité demandée, en lots typiques de la marchandise…
  minQty: 3000, maxQty: 150000, // … entre ces bornes (une course entre quelques navires, pas un puits sans fond)
};
// Pourquoi une ville lance un appel d'offres (dit sur la carte et dans les nouvelles), et le remerciement qui
// suit chaque livraison. need : la ville est dans le besoin, la servir rapporte aussi un peu de vertu
// (VIRTUE_SOURCES.tenderNeed) ; jamais pour une marchandise fossile ou polluante. season : cette raison et son merci ne se disent que
// si l'appel s'ouvre et se ferme dans les mois de TENDER_SEASON ; sa voisine sans saison prend le relais le reste de l'année.
const TENDER_WHY = {
  cereales: [{ why: 'les réserves de farine sont au plus bas', thanks: 'les boulangeries ont de nouveau de la farine', need: true }, { why: 'les minoteries refont leurs stocks', thanks: 'les minoteries tournent à plein' }],
  minerai: [{ why: 'une nouvelle aciérie démarre', thanks: 'les hauts-fourneaux sont allumés' }],
  charbon: [{ why: 'la centrale électrique veut ses réserves avant l\'hiver', thanks: 'la centrale passera l\'hiver', season: 'winter' }, { why: 'la centrale électrique n\'a plus que quelques jours de charbon', thanks: 'la centrale tourne à plein' }],
  engrais: [{ why: 'les agriculteurs attendent l\'engrais avant les semis', thanks: 'les semis se feront à temps' }],
  brut: [{ why: 'la raffinerie tourne à vide', thanks: 'la raffinerie redémarre' }],
  raffines: [{ why: 'les stations-service sont à sec', thanks: 'les pompes sont de nouveau pleines' }],
  manufactures: [{ why: 'les magasins se préparent pour les fêtes', thanks: 'les rayons sont pleins pour les fêtes', season: 'holidays' }, { why: 'les rayons des magasins se vident', thanks: 'les rayons sont de nouveau pleins' }],
  machines: [{ why: 'une usine s\'équipe', thanks: 'la nouvelle usine démarre' }],
  acier: [{ why: 'un grand pont est en chantier', thanks: 'le chantier du pont avance' }],
  cafe_cacao: [{ why: 'les torréfacteurs sont à court', thanks: 'les cafés de la ville sont servis' }],
  bois: [{ why: 'des quartiers inondés sont à reconstruire', thanks: 'la reconstruction avance', need: true }, { why: 'le bâtiment manque de bois', thanks: 'les chantiers reprennent' }],
  chimie: [{ why: 'les usines chimiques manquent de matière', thanks: 'les usines chimiques tournent' }],
  gpl: [{ why: 'les foyers manquent de bouteilles de gaz', thanks: 'les foyers ont de quoi cuisiner' }],
  gnl: [{ why: 'le réseau de gaz est bas avant l\'hiver', thanks: 'le réseau de gaz est plein pour l\'hiver', season: 'winter' }, { why: 'le réseau de gaz manque de pression', thanks: 'la pression est revenue dans le réseau de gaz' }],
  vehicules: [{ why: 'un grand concessionnaire ouvre', thanks: 'le concessionnaire a ses voitures' }],
  camions: [{ why: 'la ville renouvelle ses bus', thanks: 'les nouveaux bus roulent' }, { why: 'un grand chantier attend ses engins', thanks: 'les engins sont au travail' }],
  fruits: [{ why: 'les marchés sont vides après une tempête', thanks: 'les étals sont de nouveau pleins', need: true }],
  colis: [{ why: 'une centrale électrique est en construction', thanks: 'la centrale sort de terre' }],
};

// Du premier au dernier mois (1 à 12) où une raison de saison se dit, selon la latitude du port ; null : jamais (pas d'hiver sous les
// tropiques). Essai du 2027-01-01 : « les magasins se préparent pour les fêtes », un 9 janvier.
const TENDER_SEASON = { holidays: () => [9, 12], winter: (lat) => (Math.abs(lat) < 23.5 ? null : lat > 0 ? [8, 12] : [2, 6]) };
function inSeason(r, port, from, until) {
  const S = !r.season || TENDER_SEASON[r.season](PORTS[port].lat), a = dateOf(from), b = dateOf(until);
  return S === true || (!!S && a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() + 1 >= S[0] && b.getUTCMonth() + 1 <= S[1]);
}
export const tenderWhys = (port, good, from, until) => (TENDER_WHY[good] || [{ why: null, thanks: null }]).filter((r) => inSeason(r, port, from, until));
// Le merci d'un second appel (sim/sequels.js) : celui du premier, sauf si sa saison est passée.
export function thanksAgain(port, good, thanks, from, until) {
  const was = (TENDER_WHY[good] || []).find((r) => r.thanks === thanks);
  return was && !inSeason(was, port, from, until) ? tenderWhys(port, good, from, until)[0].thanks : thanks;
}

// L'oreille des villes (port d'attache, home.js) : un nouvel appel d'offres n'est public qu'à t.pub ; avant, seule la
// compagnie qui a cet avantage le voit (tenderLead jours d'avance). company null : ce que voit tout le monde.
export const tenderAhead = (state, company) => (company ? tenderLead(company) : 0);
// t.first : la suite d'une affaire réussie (sim/sequels.js), vue de cette seule compagnie jusqu'à t.pub.
export const tenderSeen = (state, t, company = null) => (t.first != null && state.t < t.pub ? company?.id === t.first : state.t >= (t.pub ?? t.t0) - tenderAhead(state, company) * D);
export const tenderAt = (state, port, good, company = null) => (state.tenders || []).find((t) => t.port === port && t.good === good && t.left > 0 && t.until > state.t && tenderSeen(state, t, company));
// Ce port achète-t-il cette marchandise ? Un importateur, ou une activité fermée dont la commande attend (relief, sim/sequels.js).
export const buysHere = (state, p, g) => PORTS[p].imp[g] > 0 || (state.tenders || []).some((t) => t.relief && t.port === p && t.good === g && t.left > 0 && t.until > state.t);
// Une activité dont la fermeture est annoncée (sim/sequels.js) : ni nouvel appel d'offres ni nouveau lot pour ses marchandises.
const closing = (state, p, g) => (state.sequels?.closed || []).some((x) => x.port === p && (x.good === g || x.out === g));
// Quantité encore libre pour un navire : ce qui reste, moins les engagements des autres navires
// (y compris ceux de sa propre compagnie : deux navires ne visent pas la même part).
export function tenderRoom(tender, shipId = null) {
  const others = tender.commits.filter((c) => c.shipId !== shipId).reduce((s, c) => s + c.qty, 0);
  return Math.max(0, tender.left - others);
}
// Prix de vente attendu à l'arrivée (t) d'une quantité, appel d'offres compris (part fixe au prix
// promis, le reste au cours attendu). from : port d'achat de la marchandise (premier choix du port d'attache) ;
// sans lui, la cargaison à bord si c'est cette marchandise, sinon un achat au port où est le navire.
// Pour les décisions des rivaux et du capitaine à la barre ; les écrans du joueur montrent quoteSellNow.
// fixed : le prix convenu avec un port du grenier vide ($/t, actions.grainDeal), à la place du cours ; null partout ailleurs.
export const quoteSellAt = (state, p, g, qty, days, shipId = null, from = undefined, fixed = null) => sellQuote(state, p, g, qty, days, shipId, from, false, fixed);
// La même vente au cours d'aujourd'hui (l'appel d'offres compte s'il est encore ouvert à l'arrivée) : ce que
// voit tout équipage. Seuls les vieux briscards (niveau 3) sentent dans quel sens il bougera (sellTrend).
export const quoteSellNow = (state, p, g, qty, days, shipId = null, from = undefined, fixed = null) => sellQuote(state, p, g, qty, days, shipId, from, true, fixed);
function sellQuote(state, p, g, qty, days, shipId, from, today, fixed) {
  const ship = shipId != null ? state.ships.find((s) => s.id === shipId) : null;
  const company = ship ? state.companies[ship.owner] : null;
  const tender = tenderAt(state, p, g, company);
  const arrive = state.t + days * D;
  const part = tender && arrive <= tender.until ? Math.min(qty, tenderRoom(tender, shipId)) : 0;
  const rest = qty - part;
  const market = rest <= 0 ? { total: 0, avg: 0 } : fixed != null ? { total: fixed * rest, avg: fixed } : today ? eco.quoteTrade(state, p, g, rest, 'sell') : eco.quoteTradeAt(state, p, g, rest, 'sell', days);
  const onboard = from === undefined && ship?.cargo && !ship.cargo.contractId && ship.cargo.good === g;
  const grade = !ship || fixed != null ? 0 : onboard ? ship.cargo.grade || 0 : gradeBonus(company, from ?? ship.port, g);
  // Mauvaise réputation (sim/lowrespect.js), au niveau d'aujourd'hui ; un lot louche à bord n'y perd rien.
  const cut = (onboard && ship.cargo.dubious) || fixed != null ? 0 : respectCut(company, onboard ? ship.cargo.boughtAt : from ?? ship?.port, p);
  const total = (part * (tender?.unit || 0) + market.total) * (1 + grade) * (1 - cut);
  return { total, avg: qty ? total / qty : 0, tenderQty: part, tender: part ? tender : null, grade, cut, fixed };
}

// Tendance du cours d'ici l'arrivée, sentie par les vieux briscards (spécialité au niveau 3) : 'fixed' si
// l'appel d'offres prend toute la cargaison, sinon 'up' / 'flat' / 'down' selon l'écart entre le cours
// attendu à l'arrivée (retour vers la normale) et celui d'aujourd'hui, au-delà de TREND_STEP. Une
// tendance, pas une promesse : le hasard de chaque jour peut la contredire (priceSwing).
export const TREND_STEP = 0.015;
export function sellTrend(state, p, g, qty, days, shipId = null) {
  const now = quoteSellNow(state, p, g, qty, days, shipId);
  const rest = qty - now.tenderQty;
  if (rest <= 0 || feedsGranary(state, p, g)) return 'fixed';
  const d = eco.quoteTradeAt(state, p, g, rest, 'sell', days).avg / eco.quoteTrade(state, p, g, rest, 'sell').avg - 1;
  return d > TREND_STEP ? 'up' : d < -TREND_STEP ? 'down' : 'flat';
}
// Tendance du cours d'un port sans navire en vue (onglet Marchés, record « Tout ce qui flotte ») : même mesure,
// sur une tonne, à un mois.
export function marketTrend(state, p, g, days = 30) {
  const d = eco.quoteTradeAt(state, p, g, 1, 'sell', days).avg / eco.quoteTrade(state, p, g, 1, 'sell').avg - 1;
  return d > TREND_STEP ? 'up' : d < -TREND_STEP ? 'down' : 'flat';
}
// Ampleur habituelle du hasard sur le cours d'une marchandise en `days` jours (un écart type, en part du
// prix) : le pas quotidien du cours mondial et celui du cours local, qui revient vers la normale en ~20 jours
// (dailyMarketUpdate dans economy.js). Environ 9 % en un mois pour le brut ou le café, 2 % pour les machines.
// Un prix instable (economy.js SHAKEN) bouge k fois plus fort les jours du voyage qui tombent avant la fin de sa crise.
export function priceSwing(state, g, days) {
  const v = GOODS[g].vol, n = Math.max(0, days), s = eco.shakenOf(state, g), wild = s ? Math.min(n, (s.until - state.t) / D) : 0;
  return v * Math.sqrt(n + (eco.SHAKEN.k ** 2 - 1) * wild + 3.7 * (1 - Math.exp(-n / 10)));
}

// ---------- Bilan d'un négoce : le cours visé au départ, le verdict à la vente ----------
// Au départ d'une cargaison de négoce (joueur humain), le cours que les écrans montraient pour le port visé
// (quoteSellNow, par tonne saine, appel d'offres compris) est gardé sur la cargaison (cargo.aim). À la vente,
// le prix obtenu est comparé à ce cours : cinq crans, du nez bouché au flair de génie (bornes en part du cours
// visé). Le verdict ne fait que s'afficher (fenêtre de vente, journal de bord, derniers voyages) : il ne change
// rien à l'économie. Pas de verdict pour une cargaison toute vendue au prix promis d'un appel d'offres (aucun
// pari), ni pour une reprise au port de chargement.
export const VERDICT = { cuts: [-0.08, -0.03, 0.03, 0.08], names: ['Nez bouché', 'Pas de veine', 'Comme prévu', 'Bon flair', 'Flair de génie'] };
// Cours par tonne saine de la cargaison à bord si elle se vendait au port p aujourd'hui (days : d'ici
// l'arrivée, pour savoir si l'appel d'offres de ce port sera encore ouvert).
export function cargoUnitNow(state, ship, p, days = 0) {
  const c = ship.cargo, unit = courseOf(quoteSellNow(state, p, c.good, c.qty * (1 - (c.damage || 0)), days, ship.id));
  return agreedPrice(state, c, p, unit) ?? unit;
}
// Le prix du marché derrière une vente, sans ce que coûte une mauvaise réputation (sim/lowrespect.js, dit à part) : le pari et
// son verdict jugent le flair, pas la réputation.
const courseOf = (q) => q.avg / (1 - (q.cut || 0));
// Appelé au départ (actions.launch) : le premier port visé reste celui du pari, même après une escale.
export function aimCargo(state, ship, to, days) {
  const c = ship.cargo;
  if (!c || c.contractId || c.aim || ship.dark || !c.qty) return;
  c.aim = { port: to, t: state.t, unit: cargoUnitNow(state, ship, to, days) };
}
// Le verdict d'une vente (q : actions.quoteSale au port où est le navire), ou null.
// step : 1 à 5 (VERDICT.names), 0 pour un prix fixé d'avance ; aimNow : cours du port visé aujourd'hui.
export function tradeVerdict(state, ship, q) {
  const c = ship.cargo, aim = c?.aim;
  if (!aim || !q || q.buyBack || !(aim.unit > 0) || !(q.avg > 0)) return null;
  const sound = c.qty * (1 - (c.damage || 0));
  const fixed = !!q.fixed || (!!q.tender && q.tender.qty >= sound - 1);
  const unit = courseOf(q), ratio = unit / aim.unit - 1;
  const elsewhere = ship.port !== aim.port;
  return {
    aim, unit, ratio, fixed, elsewhere, days: (state.t - aim.t) / D,
    step: fixed ? 0 : 1 + VERDICT.cuts.filter((x) => ratio >= x).length,
    aimNow: elsewhere ? cargoUnitNow(state, ship, aim.port) : unit,
  };
}

// Un appel d'offres. forced : { good, why, thanks, need } quand un événement le provoque (une pénurie) :
// cette marchandise-là, chez un importateur, avec la raison de l'événement.
function newTender(state, rng, forced = null) {
  const open = (state.tenders || []).filter((t) => t.left > 0 && t.until > state.t);
  if (!forced && open.filter((t) => !t.relief).length >= TENDER.max) return null;
  for (let tries = 0; tries < 16; tries++) {
    const port = rng.pick(PORT_IDS);
    const P = PORTS[port];
    if (embargoOn(P.flag) || isSeasonal(port)) continue; // sous embargo : le négoce y paie déjà cher
    const goods = Object.entries(P.imp).filter(([g, w]) => w > 0 && (!forced || g === forced.good) && !closing(state, port, g) && !feedsGranary(state, port, g) && !open.some((t) => t.port === port && t.good === g) && !(OIL_GOODS.includes(g) && eco.oilCrisis(state))
      && PORT_IDS.some((q) => q !== port && eco.exportsGood(q, g) && !embargoOn(PORTS[q].flag)));
    if (!goods.length) continue;
    const good = rng.weighted(goods);
    const G = GOODS[good];
    const unit = tenderUnit(state, port, good, rng.range(TENDER.premium[0], TENDER.premium[1]));
    const qty = clamp(Math.round((G.lot * rng.range(TENDER.lots[0], TENDER.lots[1])) / 1000) * 1000, TENDER.minQty, TENDER.maxQty);
    const days = rng.int(TENDER.days[0], TENDER.days[1]);
    const until = Math.round(state.t + days * D), r = forced || rng.pick(tenderWhys(port, good, state.t, until));
    // L'oreille des villes, « L'ami des villes » : public seulement après l'avance de la compagnie qui en a (la plus
    // grande s'il y en a plusieurs). told : les compagnies déjà prévenues en privé.
    const lead = Math.max(0, ...state.companies.map((co) => (co.bankrupt ? 0 : tenderAhead(state, co))));
    return makeTender(state, { port, good, unit, qty, pub: Math.round(state.t + lead * D), until, why: r.why, thanks: r.thanks, need: !!r.need && isCleanGood(good) });
  }
  return null;
}
// Le prix promis : le prix de vente du port, plus k fois l'écart naturel de la marchandise (TENDER.premium).
export const tenderUnit = (state, port, good, k) => Math.round(eco.sellPrice(state, port, good) * clamp(1 + GOODS[good].spread * k, TENDER.premiumMin, TENDER.premiumMax));
const makeTender = (state, spec) => ({
  id: state.nextId++, left: spec.qty, t0: state.t, pub: state.t, told: [], commits: [], why: null, thanks: null, need: false, thanked: [], announced: false,
  by: {}, credited: false, // tonnes livrées par compagnie ; compté pour « L'ami des villes » à la clôture
  served: {}, // livraisons par compagnie : bonus de confiance et de vertu dégressif (tenderBonusShare)
  ...spec,
});
// Un appel d'offres décidé ailleurs (les suites, sim/sequels.js) : ouvert et annoncé, sauf la commande qui rouvre une
// activité (relief), qui attend sans bruit sur la page du port.
export function addTender(state, spec, notes) {
  const t = makeTender(state, spec);
  if (t.relief) t.announced = true;
  (state.tenders ??= []).push(t);
  if (!t.relief) announceTender(state, t, notes);
  return t;
}
// Annonce d'un appel d'offres : à tous quand il devient public (t.pub) ; avant, en privé à chaque compagnie qui a de
// l'avance (l'oreille des villes, son port d'attache), le jour où elle le voit, une seule fois (t.told).
function announceTender(state, t, notes) {
  const G = GOODS[t.good];
  const text = t.step === 'again'
    ? `Second appel d'offres : ${portName(t.port)} achète ${num(t.qty)} t de ${G.name.toLowerCase()} à ${num(t.unit)} $/t jusqu'au ${formatDate(t.until, true)} : ${t.why}. ${sequelWarn(t.good)}`
    : t.why
    ? `Appel d'offres : ${portName(t.port)} achète ${num(t.qty)} t de ${G.name.toLowerCase()} à ${num(t.unit)} $/t jusqu'au ${formatDate(t.until, true)} : ${t.why}.`
    : `Appel d'offres : ${portName(t.port)} achète ${num(t.qty)} t de ${G.name.toLowerCase()} à ${num(t.unit)} $/t, jusqu'au ${formatDate(t.until, true)}.`;
  // Partie d'avant t.told : les compagnies à l'oreille des villes ont déjà eu leur annonce.
  const told = (t.told ??= state.companies.filter((co) => tenderLead(co)).map((co) => co.id));
  if (state.t < (t.pub ?? t.t0)) {
    for (const co of state.companies) {
      if (!co.human || co.bankrupt || told.includes(co.id) || !tenderSeen(state, t, co)) continue;
      told.push(co.id);
      if (t.first === co.id) { notes.push({ kind: 'tender', company: co.id, tenderId: t.id, text: `Rien que pour vous jusqu'au ${formatDate(t.pub, true)}. ${text}` }); continue; }
      notes.push({ kind: 'tender', company: co.id, tenderId: t.id, text: `L'oreille des villes, avant tout le monde (public le ${formatDate(t.pub, true)}) : ${text}` });
    }
    return;
  }
  t.announced = true;
  news(state, text, { kind: 'event', topic: 'opp' });
  for (const co of state.companies) if (co.human && !co.bankrupt && !told.includes(co.id)) notes.push({ kind: 'tender', company: co.id, tenderId: t.id, text });
}

// ---------- Lots soldés ----------
// L'inverse d'un appel d'offres, à moindre enjeu : un négociant d'un port exportateur solde un petit lot à
// prix fixe sous le cours (surplus, commande annulée, entrepôt qui ferme). Petit (une aubaine pour un petit
// navire, sans intérêt pour un gros), premier arrivé, premier servi ; les navires en route pour l'acheter
// s'engagent et sont annoncés. L'acheter rend service au vendeur : un peu de confiance. La remise suit l'écart
// naturel de la marchandise (même leçon que pour les appels d'offres : un pourcentage uniforme ferait la
// fortune des petits cargos sur les biens chers), et la revente reste au cours (le négoce garde son risque).
export const LOT = {
  chance: 0.04,          // par jour : chance qu'un port mette un lot en vente (≈ un tous les 25 jours ; 0.08 avant)
  max: 3,                // lots ouverts en même temps, au plus
  discount: [0.6, 1.0], discountMin: 0.8, discountMax: 0.94, // prix = cours × (1 − écart × U), entre −20 % et −6 %
  days: [21, 35],        // durée (3 à 5 semaines ; 10–18 jours avant)
  lots: [0.15, 0.4],     // quantité, en lots typiques de la marchandise…
  minQty: 1000, maxQty: 8000, // … entre ces bornes : ce qu'un négociant a en trop, pas une cargaison de vraquier
  trust: 1,              // confiance gagnée au premier achat d'une compagnie dans ce lot (base, comme les autres gains)
  never: ['brut', 'gnl'], // ne se vendent jamais en petits lots
};
// L'histoire du lot : pourquoi ce négociant solde, dite sur la carte et dans les nouvelles.
const LOT_STORIES = ['surplus', 'annule', 'dettes', 'entrepot'];
export function lotStory(l) {
  const s = l.seller || 'Un négociant';
  if (l.why) return l.why; // la suite d'un appel réussi (sim/sequels.js)
  if (l.story === 'fidele') return `${s} se souvient de vous et vous montre son stock en premier`;
  if (l.story === 'recolte') return `${s} n'a plus de place dans ses silos après une récolte record`;
  if (l.story === 'annule') return `${s} a vu une commande annulée et revend la marchandise`;
  if (l.story === 'dettes') return `${s}, en difficulté, vend son stock pour payer ses dettes`;
  if (l.story === 'entrepot') return `${s} vide un entrepôt qui va fermer`;
  return `${s} écoule un surplus avant son inventaire`;
}
// l.first : la suite d'une affaire réussie (sim/sequels.js), vue de cette seule compagnie jusqu'à l.pub.
export const lotSeen = (state, l, company = null) => l.first == null || state.t >= l.pub || company?.id === l.first;
// company : qui regarde ou achète (sans elle, un lot réservé reste invisible).
export const lotAt = (state, port, good, company = null) => (state.lots || []).find((l) => l.port === port && l.good === good && l.left > 0 && l.until > state.t && lotSeen(state, l, company));
export const lotById = (state, id) => (state.lots || []).find((l) => l.id === id) || null;
// Part encore libre pour un navire : ce qui reste, moins les engagements des autres navires.
export function lotRoom(lot, shipId = null) {
  const others = lot.commits.filter((c) => c.shipId !== shipId).reduce((s, c) => s + c.qty, 0);
  return Math.max(0, lot.left - others);
}
// Petite quantité tirée pour un lot (soldé ou louche).
const smallQty = (rng, G, K) => clamp(Math.round((G.lot * rng.range(K.lots[0], K.lots[1])) / 500) * 500, K.minQty, K.maxQty);
// Un lot soldé. forced : { good, story } quand un événement l'amène (récolte record : silos pleins).
function newLot(state, rng, forced = null) {
  const open = (state.lots || []).filter((l) => l.left > 0 && l.until > state.t);
  if (!forced && open.length >= LOT.max) return null;
  for (let tries = 0; tries < 16; tries++) {
    const port = rng.pick(PORT_IDS);
    const P = PORTS[port];
    if (embargoOn(P.flag) || isSeasonal(port)) continue;
    const goods = Object.entries(P.exp).filter(([g, w]) => w > 0 && (!forced || g === forced.good) && !closing(state, port, g) && !LOT.never.includes(g) && !open.some((l) => l.port === port && l.good === g) && !(OIL_GOODS.includes(g) && eco.oilCrisis(state)));
    if (!goods.length) continue;
    const good = rng.weighted(goods);
    const G = GOODS[good];
    return makeLot(state, rng, port, good, () => ({ story: forced?.story || rng.pick(LOT_STORIES) }));
  }
  return null;
}
// more : ce qui s'y ajoute, tiré en dernier (la suite aléatoire ne bouge pas).
function makeLot(state, rng, port, good, more) {
  const G = GOODS[good], P = PORTS[port];
  const unit = Math.round(eco.buyPrice(state, port, good) * clamp(1 - G.spread * rng.range(LOT.discount[0], LOT.discount[1]), LOT.discountMin, LOT.discountMax));
  const qty = smallQty(rng, G, LOT);
  const days = rng.int(LOT.days[0], LOT.days[1]);
  const seller = traderNameFor(P.name, P.flag, (list) => rng.pick(list));
  return { id: state.nextId++, port, good, unit, qty, left: qty, t0: state.t, until: Math.round(state.t + days * D), commits: [], trusted: [], by: {}, seller, ...more() };
}
// Un lot décidé ailleurs (les suites, sim/sequels.js) : ouvert et annoncé.
export function addLot(state, rng, { port, good, ...more }, notes) {
  const l = makeLot(state, rng, port, good, () => more);
  (state.lots ??= []).push(l);
  announceLot(state, l, notes);
  return l;
}
function announceLot(state, l, notes) {
  const G = GOODS[l.good];
  const text = `Lot soldé à ${portName(l.port)} : ${lotStory(l)}. ${num(l.qty)} t de ${G.name.toLowerCase()} à ${num(l.unit)} $/t, jusqu'au ${formatDate(l.until, true)}.`;
  if (l.first != null && state.t < l.pub) { // réservé : dit à cette compagnie seulement
    if (state.companies[l.first]?.human) notes.push({ kind: 'lot', company: l.first, lotId: l.id, text: `Rien que pour vous jusqu'au ${formatDate(l.pub, true)}. ${text}` });
    return;
  }
  news(state, text, { kind: 'event', topic: 'opp' });
  for (const co of state.companies) if (co.human && !co.bankrupt) notes.push({ kind: 'lot', company: co.id, lotId: l.id, text });
}
// Un navire part vers un port pour y acheter le lot soldé (ship.lotBuy, choisi au départ) : il s'engage.
// Ailleurs, ou cales occupées, l'intention tombe.
export function commitLot(state, ship, to, eta) {
  const lot = ship.lotBuy != null ? lotById(state, ship.lotBuy) : null;
  const had = lot?.commits.some((c) => c.shipId === ship.id); // départ programmé, puis départ : une seule annonce
  if (lot) lot.commits = lot.commits.filter((c) => c.shipId !== ship.id);
  if (!lot || lot.port !== to || lot.left <= 0 || eta > lot.until || ship.cargo || ship.dark || !eco.holdFor(ship.type, lot.good)) { ship.lotBuy = null; return; }
  const qty = Math.min(shipDwt(ship), lotRoom(lot, ship.id));
  if (qty <= 0) return;
  lot.commits.push({ company: ship.owner, shipId: ship.id, qty, eta: Math.round(eta) });
  if (had) return;
  const co = companyOf(state, ship);
  const left = Math.max(0, lot.left - lot.commits.reduce((s, c) => s + c.qty, 0));
  const text = `${co.name} viendra acheter ${num(qty)} t de ${GOODS[lot.good].name.toLowerCase()} soldé à ${portName(lot.port)} vers le ${formatDate(eta, true)} : il en resterait ${num(left)} t.`;
  (state.queuedNotes ??= []).push({ kind: 'lotCommit', lotId: lot.id, by: ship.owner, text });
}
// Ce qu'un navire peut acheter ici : le stock du marché, plus le lot soldé (un surplus hors marché).
export const buyableStock = (state, port, good, company = null) => eco.availableStock(state, port, good) + (lotAt(state, port, good, company)?.left || 0);
// À l'achat : la part prise dans le lot (au prix soldé, premier arrivé premier servi).
export function lotShare(state, port, good, qty, company = null) {
  const lot = lotAt(state, port, good, company);
  const part = lot ? Math.min(qty, lot.left) : 0;
  return part > 0 ? { lot, qty: part } : null;
}
export function takeLot(state, ship, share) {
  const lot = share.lot;
  lot.left -= share.qty;
  lot.commits = lot.commits.filter((c) => c.shipId !== ship.id);
  if (lot.left <= 0) { lot.left = 0; lot.closedAt = state.t; }
  if (ship.lotBuy === lot.id) ship.lotBuy = null;
  const co = companyOf(state, ship);
  (lot.by ??= {})[co.id] = (lot.by[co.id] || 0) + share.qty; // tonnes achetées par compagnie (sim/sequels.js : le vendeur s'en souvient)
  // On a tiré le vendeur d'affaire : une fois par compagnie et par lot, pas à chaque achat de 100 t.
  if (!lot.trusted.includes(co.id)) { lot.trusted.push(co.id); earnTrust(co, LOT.trust, 'lots soldés'); }
  const text = lot.left > 0
    ? `${co.name} a acheté ${num(share.qty)} t du lot soldé de ${portName(lot.port)} : il en reste ${num(lot.left)} t.`
    : `${co.name} a acheté ${num(share.qty)} t du lot soldé de ${portName(lot.port)} : le lot est épuisé.`;
  (state.queuedNotes ??= []).push({ kind: 'lotSold', lotId: lot.id, by: ship.owner, text });
}

// ---------- Lots louches ----------
// Dans un port louche, le gang du coin écoule un petit lot sans papiers, bien sous le cours. Deux façons de
// l'acheter, choisies à l'achat (fiche du navire, onglet Négoce) : tel quel, il ne se revend que dans un port
// louche ; avec des papiers réécrits (plus cher), il se vend partout, mais hors des ports louches la douane
// peut découvrir la fraude à la vente : marchandise saisie, amende, confiance et vertu entamées. Le risque et
// la sanction sont dits avant l'achat et avant la vente (règle n° 1). Jamais de financement, jamais acheté ni
// vendu par l'ordinateur ou par un capitaine sous ordres (le navire appelle).
export const DUBIOUS = {
  chance: 0.0125,        // par jour : chance qu'un lot louche paraisse dans un port louche (≈ un tous les 80 jours ; 0.025 avant)
  max: 1,                // ouverts en même temps, au plus
  discount: [1.2, 2.0], discountMin: 0.6, discountMax: 0.85, // prix = cours × (1 − écart × U), entre −40 % et −15 %
  days: [14, 21], lots: [0.15, 0.4], minQty: 1000, maxQty: 6000, // 2 à 3 semaines (6–12 jours avant)
  papers: 0.12,          // papiers réécrits : 12 % du prix du lot en plus
  check: 0.6,            // risque d'être pris en le vendant hors d'un port louche = check × sévérité de la douane
  fine: 0.5,             // pris : marchandise saisie et amende de la moitié de sa valeur au cours
  virtue: 4, trust: 3,   // pris : points perdus
  never: ['brut', 'gnl'],
};
const DUBIOUS_STORIES = ['camion', 'saisie', 'sinistre', 'detourne'];
export function dubiousStory(l) {
  const g = gangName(l.port);
  if (l.story === 'saisie') return `${g} revend le reste d'une cargaison saisie`;
  if (l.story === 'sinistre') return `${g} écoule le stock d'un entrepôt sinistré`;
  if (l.story === 'detourne') return `${g} écoule une marchandise détournée en mer`;
  return `${g} écoule une marchandise « tombée du camion »`;
}
export const dubiousAt = (state, port) => (state.dubiousLots || []).filter((l) => l.port === port && l.left > 0 && l.until > state.t);
export const dubiousById = (state, id) => (state.dubiousLots || []).find((l) => l.id === id) || null;
// Risque d'être pris en vendant une marchandise aux papiers réécrits dans ce port (0 dans un port louche).
export const dubiousRisk = (port) => (SHADY_PORTS.includes(port) ? 0 : DUBIOUS.check * customsLevel(PORTS[port].flag));
// Où cette cargaison louche peut se vendre : 'raw' (sans papiers) seulement dans un port louche.
// Un port libéré de son gang (sim/navy.js) n'achète plus rien de volé, sauf ce qui était déjà à bord ce jour-là (règle n° 1).
export const dubiousSellable = (state, cargo, port) => !cargo?.dubious || cargo.dubious === 'papers' || gangHere(state, port)
  || (SHADY_PORTS.includes(port) && (cargo.rawT ?? 0) < freedAt(state, port).t);
function newDubious(state, rng) {
  const open = (state.dubiousLots || []).filter((l) => l.left > 0 && l.until > state.t);
  if (open.length >= DUBIOUS.max) return null;
  for (let tries = 0; tries < 8; tries++) {
    const port = rng.pick(SHADY_PORTS);
    if (isSeasonal(port) || freedAt(state, port)) continue;
    // Marchandise volée ou détournée : n'importe quoi que le port sait charger, surtout des marchandises diverses.
    const goods = Object.keys(GOODS).filter((g) => !DUBIOUS.never.includes(g) && GOODS[g].holds.some((hd) => eco.portHandles(port, hd)) && (PORTS[port].imp[g] || PORTS[port].exp[g]))
      .map((g) => [g, GOODS[g].holds.some((hd) => hd === 'divers' || hd === 'conteneurs') ? 3 : 1]);
    if (!goods.length) continue;
    const good = rng.weighted(goods);
    const G = GOODS[good];
    const market = eco.buyPrice(state, port, good);
    const unit = Math.round(market * clamp(1 - G.spread * rng.range(DUBIOUS.discount[0], DUBIOUS.discount[1]), DUBIOUS.discountMin, DUBIOUS.discountMax));
    const qty = smallQty(rng, G, DUBIOUS);
    const days = rng.int(DUBIOUS.days[0], DUBIOUS.days[1]);
    return { id: state.nextId++, port, good, unit, qty, left: qty, t0: state.t, until: Math.round(state.t + days * D), story: rng.pick(DUBIOUS_STORIES) };
  }
  return null;
}

// Une fois par jour : nouveaux appels d'offres, engagements à jour, fin des appels échus.
export function tradeDaily(state, ctx, rng, notes) {
  state.tenders ??= [];
  // Engagements : le navire doit toujours être en route vers ce port avec la marchandise.
  for (const t of state.tenders) {
    t.commits = t.commits.filter((c) => {
      const s = state.ships.find((x) => x.id === c.shipId);
      return s && s.cargo && !s.cargo.contractId && s.cargo.good === t.good && (s.stop?.to === t.port || (s.status === 'sea' && s.voyage.to === t.port) || (s.status === 'port' && s.plan?.to === t.port));
    });
  }
  // Record « L'ami des villes » : un appel d'offres complet ou échu revient à la compagnie qui y a livré le plus, si
  // elle en a livré au moins HONOURS.cityShare (à égalité, la première arrivée).
  for (const t of state.tenders) {
    if (t.credited || (t.left > 0 && t.until > state.t)) continue;
    t.credited = true;
    const top = Object.entries(t.by).reduce((a, e) => (!a || e[1] > a[1] ? e : a), null);
    const co = top && top[1] >= t.qty * HONOURS.cityShare ? state.companies[top[0]] : null;
    if (co && !co.bankrupt) onTenderWon(co);
  }
  // L'oreille des villes : l'appel d'offres vu en avance devient public.
  for (const t of state.tenders) if (!t.announced && t.left > 0 && t.until > state.t) announceTender(state, t, notes);
  // Fin : complet ou échu (gardé quelques jours pour l'affichage, puis oublié).
  state.tenders = state.tenders.filter((t) => state.t - t.until < 5 * D && (t.left > 0 || state.t - (t.closedAt ?? state.t) < 5 * D));
  if (!oppsFull(state) && rng.chance(TENDER.chance) && !yieldTurn(state)) {
    const t = newTender(state, rng);
    if (t) { state.tenders.push(t); announceTender(state, t, notes); }
  }
  lotsDaily(state, rng, notes);
}

// Lots soldés et louches : engagements à jour (le navire doit toujours s'y rendre, cales vides), fin des lots,
// nouveaux lots.
function lotsDaily(state, rng, notes) {
  state.lots ??= [];
  for (const l of state.lots) {
    l.commits = l.commits.filter((c) => {
      const s = state.ships.find((x) => x.id === c.shipId);
      return s && s.lotBuy === l.id && !s.cargo && (s.stop?.to === l.port || (s.status === 'sea' && s.voyage.to === l.port) || (s.status === 'port' && (s.port === l.port || s.plan?.to === l.port)));
    });
  }
  state.lots = state.lots.filter((l) => state.t - l.until < 3 * D && (l.left > 0 || state.t - (l.closedAt ?? state.t) < 3 * D));
  state.dubiousLots = (state.dubiousLots || []).filter((l) => l.until > state.t && l.left > 0);
  if (!oppsFull(state) && rng.chance(LOT.chance) && !yieldTurn(state)) {
    const l = newLot(state, rng);
    if (l) { state.lots.push(l); announceLot(state, l, notes); }
  }
  // Lot louche : rien dans les nouvelles (c'est discret) ; la carte paraît à qui peut s'en servir.
  if (!oppsFull(state) && rng.chance(DUBIOUS.chance)) {
    const l = newDubious(state, rng);
    if (l) {
      state.dubiousLots.push(l);
      for (const co of state.companies) if (co.human && !co.bankrupt) notes.push({ kind: 'dubious', company: co.id, lotId: l.id, text: `À ${portName(l.port)}, ${dubiousStory(l)} : ${num(l.qty)} t de ${GOODS[l.good].name.toLowerCase()} à ${num(l.unit)} $/t, sans papiers, jusqu'au ${formatDate(l.until, true)}.` });
    }
  }
}

// Ce qu'un événement mondial amène (events.js) : appels d'offres d'une pénurie, lots d'un surplus. Dans la
// limite des opportunités ouvertes (OPPS). Rend les ports concernés, pour le dire avec l'événement.
export function eventOpps(state, rng, asks) {
  const ports = [];
  for (const a of asks || []) {
    for (let i = 0; i < (a.n || 1); i++) {
      if (oppsFull(state)) return ports;
      if (a.kind === 'tender') {
        const t = newTender(state, rng, a) || (a.or && newTender(state, rng, a.or)); // or : le repli, si aucune ville n'achète la première marchandise
        if (t) { (state.tenders ??= []).push(t); announceTender(state, t, (state.queuedNotes ??= [])); ports.push(t.port); }
      } else if (a.kind === 'lot') {
        const l = newLot(state, rng, a);
        if (l) { (state.lots ??= []).push(l); announceLot(state, l, (state.queuedNotes ??= [])); ports.push(l.port); }
      }
    }
  }
  return ports;
}

// Un navire part avec une marchandise vers un port qui en demande : il s'engage (annoncé aux autres).
export function commitOnDeparture(state, ship, to, eta) {
  if (!ship.cargo || ship.cargo.contractId) return;
  const t = tenderAt(state, to, ship.cargo.good, companyOf(state, ship));
  if (!t || eta > t.until) return;
  const had = t.commits.find((c) => c.shipId === ship.id)?.qty; // départ programmé, puis départ : une seule annonce, sauf si la quantité a changé
  t.commits = t.commits.filter((c) => c.shipId !== ship.id);
  const qty = Math.min(Math.round(ship.cargo.qty * (1 - (ship.cargo.damage || 0))), tenderRoom(t, ship.id));
  if (qty <= 0) return;
  t.commits.push({ company: ship.owner, shipId: ship.id, qty, eta: Math.round(eta) });
  if (had === qty) return;
  const co = companyOf(state, ship);
  const left = Math.max(0, t.left - t.commits.reduce((s, c) => s + c.qty, 0));
  const text = `${co.name} livrera ${num(qty)} t de ${GOODS[t.good].name.toLowerCase()} à ${portName(t.port)} vers le ${formatDate(eta, true)} : il en resterait ${num(left)} t.`;
  if (tenderSeen(state, t)) (state.queuedNotes ??= []).push({ kind: 'tenderCommit', tenderId: t.id, by: ship.owner, text }); // pas encore public : rien à dire aux autres
}

// À la vente : la part couverte par l'appel d'offres est payée au prix promis.
export function tenderShare(state, ship, qty) {
  const t = tenderAt(state, ship.port, ship.cargo.good, companyOf(state, ship));
  if (!t) return null;
  const part = Math.min(qty, t.left);
  return part > 0 ? { tender: t, qty: part } : null;
}
// Part du bonus (confiance, vertu) que la prochaine livraison de cette compagnie rapportera à cet appel d'offres.
export const tenderBonusShare = (t, coId) => repeatShare(t.served?.[coId]);
export function deliverTender(state, ship, share) {
  const t = share.tender;
  // On a servi la ville : confiance ; vertu si la marchandise n'est ni fossile ni polluante, et un peu plus si
  // la ville était dans le besoin. Entier à la 1re livraison de la compagnie, puis dégressif (repeatShare).
  const co = companyOf(state, ship);
  const k = tenderBonusShare(t, co.id);
  earnTrust(co, VIRTUE_SOURCES.tenderTrust * k, 'appels d\'offres');
  if (isCleanGood(t.good)) earnVirtue(co, VIRTUE_SOURCES.opportunity * k, 'affaires propres');
  if (t.need) earnVirtue(co, VIRTUE_SOURCES.tenderNeed * k, 'villes dans le besoin');
  t.served[co.id] = (t.served[co.id] || 0) + 1;
  t.left -= share.qty;
  t.by[co.id] = (t.by[co.id] || 0) + share.qty;
  t.commits = t.commits.filter((c) => c.shipId !== ship.id);
  if (t.left <= 0) { t.left = 0; t.closedAt = state.t; }
  const text = t.left > 0
    ? `${co.name} a livré ${num(share.qty)} t de ${GOODS[t.good].name.toLowerCase()} à ${portName(t.port)} : il en reste ${num(t.left)} t.`
    : `${co.name} a livré ${num(share.qty)} t de ${GOODS[t.good].name.toLowerCase()} à ${portName(t.port)} : l'appel d'offres est complet.`;
  (state.queuedNotes ??= []).push({ kind: 'tenderDelivered', tenderId: t.id, by: ship.owner, text });
  // La ville remercie, une fois par compagnie et par appel d'offres (nouvelles, et un mot au joueur).
  t.thanked ??= [];
  if (!t.thanks || t.thanked.includes(co.id)) return;
  t.thanked.push(co.id);
  const thanks = `${portName(t.port)} remercie ${co.name} : ${t.thanks}.`;
  news(state, thanks, { company: co.id, kind: 'event' });
  if (co.human) (state.queuedNotes ??= []).push({ kind: 'thanks', company: co.id, shipId: ship.id, port: t.port, need: t.need, text: thanks });
}

// ---------- Financement des cargaisons ----------
export const FINANCE = {
  dueDays: 60,      // délai pour vendre ; ensuite le prêt devient une dette bancaire, avec pénalité
  lateFee: 0.05,
  destFee: 0.04,    // vente ailleurs que dans le port promis : remboursement anticipé et frais
  profiles: {
    etabli: { label: 'place financière établie', ltv: 0.55, rate: 0.07, minRep: 40 },
    standard: { label: 'place ordinaire', ltv: 0.65, rate: 0.12, minRep: 20 },
    louche: { label: 'place peu regardante', ltv: 0.75, rate: 0.19, minRep: 0 },
    embargo: { label: 'pays sous embargo', ltv: 0.9, rate: 0.3, minRep: 0 },
  },
  destLtv: 0.15,    // les acheteurs à destination prêtent davantage…
  destRate: -0.03,  // … et moins cher, contre la promesse d'y vendre
  trackLtv: 0.03, trackRate: 0.005, trackMax: 5, // par prêt remboursé à ce port (au plus 5)
};
// Part réellement financée d'un achat : ce qu'offre le prêteur, dans la limite du crédit qui reste (core.js creditRoom, commun
// à la banque et aux prêts sur cargaison).
export const financedShare = (state, company, terms, cost) => Math.max(0, Math.min(terms.ltv, creditRoom(state, company) / Math.max(1, cost)));
export function financeProfile(port) {
  const P = PORTS[port];
  if (embargoOn(P.flag)) return 'embargo';
  if (SHADY_PORTS.includes(port)) return 'louche';
  return P.size >= 4 ? 'etabli' : 'standard';
}
// Conditions d'un prêteur (port) pour une compagnie : part financée, taux annuel, refus éventuel.
export function lenderTerms(company, port, dest = false) {
  const key = financeProfile(port), F = FINANCE.profiles[key];
  const track = Math.min(FINANCE.trackMax, company.lenders?.[port] || 0);
  const repK = clamp(0.75 + standing(company).confidence / 200, 0.75, 1.15);
  const ltv = clamp((F.ltv + (dest ? FINANCE.destLtv : 0) + track * FINANCE.trackLtv) * repK, 0.2, 0.95);
  const rate = Math.max(0.03, F.rate + (dest ? FINANCE.destRate : 0) - track * FINANCE.trackRate);
  const why = company.confidence < F.minRep ? `confiance ${F.minRep} exigée` : null;
  return { port, profile: key, label: F.label, ltv, rate, track, why, dest };
}
// Crée le prêt au moment de l'achat (appelé par buyCargo, qui a déjà vérifié la trésorerie).
export function openLoan(state, company, ship, terms, cost) {
  const amount = Math.round((cost * (terms.share ?? terms.ltv)) / 1000) * 1000;
  company.cash += amount;
  return { lender: terms.port, profile: terms.profile, amount, rate: terms.rate, fee: LOAN_FEE.share, t0: state.t, due: state.t + FINANCE.dueDays * D, dest: terms.dest ? terms.destPort : null };
}
// Ce que coûterait un prêt pris aujourd'hui et remboursé dans `days` jours (fenêtre d'achat, choix de l'ordinateur).
export function loanQuote(amount, rate, days) {
  const loan = { amount, rate, fee: LOAN_FEE.share, t0: 0 };
  return { interest: loanInterestAt(loan, days * D), short: loanFeeAt(loan, days * D) };
}
// Ce que coûte un prêt remboursé maintenant à ce port : intérêts, frais de prêt court (pas pour une reprise au port de
// chargement), frais de vente ailleurs que promis.
export const loanCost = (state, loan, port, back = false) => ({
  interest: loanInterestAt(loan, state.t), short: back ? 0 : loanFeeAt(loan, state.t),
  fee: loan.dest && loan.dest !== port ? loan.amount * FINANCE.destFee : 0,
});
// Remboursement à la vente, sur le produit de la vente. Renvoie le détail pour l'affichage.
// credit : un remboursement après une vraie vente compte au dossier du prêteur, et paie ses frais de prêt court ; pas une
// reprise au port de chargement (un achat qu'on annule).
export function settleLoan(state, company, ship, port, credit = true) {
  const loan = ship.cargo?.loan;
  if (!loan) return null;
  const cost = loanCost(state, loan, port, !credit), { fee } = cost;
  company.cash -= loan.amount;
  book(state, company, -(cost.interest + cost.short + fee), 'interets', ship);
  if (!fee && credit) (company.lenders ??= {})[loan.lender] = Math.min(FINANCE.trackMax, (company.lenders[loan.lender] || 0) + 1); // bon payeur
  ship.cargo.loan = null;
  return { amount: loan.amount, ...cost };
}
// Cargaison perdue (naufrage…) ou délai dépassé : le prêt devient une dette bancaire ordinaire.
export function loanToDebt(state, company, ship, late = false) {
  const loan = ship.cargo?.loan;
  if (!loan) return 0;
  const owed = loanOwedAt(loan, state.t) + (late ? loan.amount * FINANCE.lateFee : 0);
  company.debt += owed;
  ship.cargo.loan = null;
  shipLog(state, ship, late ? `Prêt sur cargaison échu : ${money(owed)} passent en dette bancaire` : `Cargaison perdue : le prêt (${money(owed)}) passe en dette bancaire`);
  return owed;
}
// Une fois par jour : les prêts échus deviennent des dettes (le joueur est prévenu à l'avance).
export function loansDaily(state, notes) {
  for (const s of state.ships) {
    const loan = s.cargo?.loan;
    if (!loan) continue;
    const co = state.companies[s.owner];
    if (state.t >= loan.due) {
      const owed = loanToDebt(state, co, s, true);
      if (co.human) notes.push({ kind: 'info', shipId: s.id, company: co.id, text: `Le prêt sur la cargaison du ${s.name} est échu : ${money(owed)} passent en dette bancaire (pénalité de ${Math.round(FINANCE.lateFee * 100)} %).` });
    } else if (co.human && !loan.warned && loan.due - state.t <= 7 * D) {
      loan.warned = true;
      notes.push({ kind: 'info', shipId: s.id, company: co.id, text: `Le prêt sur la cargaison du ${s.name} arrive à échéance le ${formatDate(loan.due, true)} : vendez avant, ou il deviendra une dette bancaire (pénalité de ${Math.round(FINANCE.lateFee * 100)} %).` });
    }
  }
}
