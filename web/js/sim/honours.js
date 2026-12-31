// Hauts faits, records et méfaits.
//  Hauts faits (9 badges) : chaque compagnie peut tous les gagner. Ils ouvrent les cinq derniers
//    points de réputation (la réputation ordinaire plafonne à 95) : cinq hauts faits, et la
//    réputation parfaite devient possible.
//  Records (10 trophées) : un seul détenteur à la fois. Deux sortes (option retenue par le propriétaire sur la carte du
//    2026-12-22 ; une seule règle avant, X2 du 2026-12-20) : quatre collections (binary : « La flotte complète », « Tout ce
//    qui flotte », « Toutes les escales », « Tout l'avenir à bord »), au premier qui les complète, pour de bon ; et six
//    records de taille, où le premier qui atteint le seuil prend le record et où faire plus que le détenteur le lui prend.
//    « Toutes les escales » et « Tout l'avenir à bord » comptent pour deux (weight). Ils trônent sur l'étagère du bureau
//    (huit places : un record sans place à lui prend la première libre, ui/officepx.js).
//    Ne comptent que les voyages pour de vrai (choix du propriétaire 2026-12-20, X1 ; il remplace le « papier » et le
//    coup honnête du 2026-12-06) : chargés au moins à moitié et payants, navires gardés trois mois.
//  Méfaits (6 preuves sinistres) : les records de l'ombre, mêmes règles, exposés sur le bureau.
//  Avantages (choix du propriétaire, 2026-12-08) : chaque distinction donne à son détenteur un avantage dans son
//    domaine, écrit sur sa carte (`perk`) ; les règles sont dans sim/perks.js. Un haut fait le garde pour toujours ;
//    un record ou un méfait le perd avec son détenteur (sauf « Le grand capitaine » : keeps).
// Les compteurs sont tenus ici (crochets appelés par la simulation) et vérifiés chaque jour.
import { PORT_IDS, PORTS } from '../data/ports.js';
import { GOODS, HOLDS, isSealed, MARKET_GOODS, FUTURE_GOODS } from '../data/goods.js';
import { SHIP_TYPES } from '../data/ships.js';
import { HOURS_PER_DAY } from './util.js';
import { news, chron, shipLog, changeReputation, changeVirtue, changeTrust, standing, shipsOf, ownShips, levelOf, infamyTotal, STANDING, SHADOW_BANK, FLEET } from './core.js';
import { pointsEarned, XP_STEPS, giveXp } from './crew.js';
import { MAX_LOYALTY } from './clients.js';
import { money, num, num1, numMax1, pctOf, tonnes } from './format.js';
import { goodGen } from './tech.js';
import { TRIDENT } from '../data/trident.js';
import { PERKS, virtueTop } from './perks.js';
import { moveOrder, moveShady } from './order.js';
import { leaderSay } from './leadersay.js';

const D = HOURS_PER_DAY;
const YEAR = 365 * D;

// Familles de navires (cale principale) et marchandises légales : pour les records « complets ».
export const FAMILIES = [...new Set(Object.values(SHIP_TYPES).map((T) => T.holds[0]))];
export const LEGAL_GOODS = MARKET_GOODS; // sans les marchandises d'avenir (contrats des navires récents)
const ICE_PORTS = PORT_IDS.filter((p) => PORTS[p].ice); // ports saisonniers (Le brise-glace)
const ICE_SET = new Set(ICE_PORTS);

// Réglages (équilibrage : une victoire difficile mais atteignable vers dix ans).
export const HONOURS = {
  deedRep: 1,            // réputation gagnée (et plafond relevé) par haut fait, jusqu'à cinq
  // Partenaires fidèles 10 (14 avant) et École de la mer 10 (12 avant) : choix du propriétaire 2026-12-20 (« this one just
  // comes for free provided you don't sell all the time »).
  // Corsaire 7 (12 avant) : choix du propriétaire 2026-12-20 (une compagnie repousse environ 0,43 attaque par an, 12 en
  // demandaient 27 ans ; une fois en 32 compagnies sur 8 parties de 12 ans).
  aid: 10, denounce: 14, repelled: 7, loyal: 10, school: 10,
  pavois: 4,             // « Grand pavois » : Pavillons d'honneur gagnés au défilé du salon naval (sim/boatshow.js ; choix du propriétaire 2026-12-19)
  aidFull: 2,            // « Main tendue » : un appel d'aide servi en entier (tous ses contrats livrés à temps par la même compagnie)
                         // compte chaque livraison ce nombre de fois (choix du propriétaire 2026-12-19, plutôt que moins d'aides)
  // « Sans tache » (choix du propriétaire 2026-12-20 : « 12 months without any delivery incident, Level 3 required (we drop
  // all the other requirements) ») : cleanDays jours sans tache, niveau de bureau cleanLevel (index : 2 = niveau 3).
  cleanDays: 360, cleanLevel: 2,
  handsYears: 2, justLoss: 15, // « Le Juste » : 2 ans propres ; perdu au premier écart avec 15 de vertu, regagné après 2 ans (choix du propriétaire 2026-12-09)
  seasYears: 2, seasDeliveries: 100, // des années sans transporter de cargaison polluante (avec de l'activité) ; 2 ans : choix du propriétaire 2026-12-10 (3 le 2026-12-09, 4 avant)
  armada: 15, streak: 320, families: 7, goods: 15,
  // « Tout l'avenir à bord » (choix du propriétaire 2026-12-20 : « let's say 6 goods of 8. That will allow players to try
  // it sooner ») : HONOURS.future marchandises d'avenir sur 8 transportées pour de vrai ; la valeur du record est le plus
  // petit tonnage parmi les HONOURS.future plus transportées.
  future: 6,
  // L'Armada (choix du propriétaire 2026-12-10) : la flotte gardée armadaDays jours sans descendre sous sa taille, tous ses
  // navires au travail en même temps (en mer, au chargement ou au déchargement) au moins armadaBusy jours. Une flotte
  // achetée d'un coup pour prendre le record ne suffit plus. 15 navires (choix du propriétaire 2026-12-19, 18 avant) : la
  // plupart des parties se finissent entre 5 et 10 ans, et 18 navires ne venaient à personne avec une flotte qui grandit lentement.
  armadaDays: 180, armadaBusy: 2,
  // L'ami des villes, Le coup de l'année, Le brise-glace (proposés au propriétaire le 2026-11-29, mesurés sur 16 parties
  // entre IA : 7 gagnées, médiane 9,7 ans, légende 5, réputation 2).
  cities: 20, cityShare: 0.25, coup: 20e6, ice: 30,
  dark: 30, parcels: 60, embargo: 300e6, hostile: 25,
  // « Le fossoyeur » : l'argent que « Frapper ses affaires » a fait perdre aux concurrents (choix du propriétaire, 2026-12-08 :
  // les rachats et les ruines ne venaient presque jamais, surtout pour une compagnie de l'ombre, qui ne rachète personne).
  dealt: 50e6,
  // Une faillite (première étape de « Seul maître à bord ») ne revient à un concurrent que s'il a payé pour : ses coups bas contre elle dans l'année ont coûté au
  // moins ruin × sa plus haute valeur nette de l'année (choix du propriétaire, 2026-12-05 ; avant, un seul coup bas à
  // 300 k$ sur une compagnie mourante comptait comme une ruine, donc comme un premier rachat).
  ruin: 0.1,
  // Ce qui compte pour un record (choix du propriétaire 2026-12-20, X1) : un voyage chargé à solidFill de la cale au
  // moins et payant (recette au-dessus des frais du voyage) ; un navire gardé solidDays jours dans la flotte.
  solidFill: 0.5, solidDays: 90,
};

// Compteurs de la compagnie (créés à la demande, anciennes sauvegardes comprises).
export function hon(company) {
  return (company.hon ??= {
    tons: 0, streak: 0, goods: {}, aid: 0, denounced: 0, repelled: 0,
    lastPolluting: 0, seasDeliveries: 0, cleanSince: 0, lastDirty: 0,
    darkDone: 0, darkFrom: {}, parcels: 0, embargoValue: 0, hostile: 0, eliminated: 0, dealt: 0, attacks: [], // coups bas subis dans l'année (ruinedBy) ; dealt : pertes infligées par vos coups du QG stratégique
    cities: 0, bestTrip: 0, iceTrips: 0, // appels d'offres remportés, meilleur bénéfice d'un voyage ; iceTrips n'est plus tenu (Le brise-glace
    // compte les voyages pour de vrai, solid.ice, depuis le 2026-12-20)
    best: { fleet: 0, streak: 0, crew: 0 }, deeds: {},
    armada: { since: [], busy: [], today: 0 }, // L'Armada : pour n navires (case n − 1), depuis quand la flotte en compte au moins n, et combien de jours ils ont tous travaillé en même temps
    solid: { ice: 0, goods: {}, ports: {}, future: {} }, // part solide (voyages chargés à moitié et payants) ; future : tonnes par marchandise d'avenir
    forgiven: [], // crédit moral : dates des livraisons pardonnées (MORAL)
    aidPorts: {}, // villes aidées à temps (avantage de « Main tendue » : plus de droits de port chez elles, sim/perks.js)
    won: 0, // distinctions gagnées depuis le début : haut fait ou méfait 1, record 2 (promesse « honneurs » du pacte, sim/pact.js)
  });
}
// Les voyages pour de vrai (onTripPaid) : marchandises et voyages des glaces qui comptent pour les records (anciennes
// sauvegardes comprises : ils partent de zéro).
const solidOf = (company) => (hon(company).solid ??= { ice: 0, goods: {}, ports: {}, future: {} });
// « Tout l'avenir à bord » : tonnes transportées pour de vrai de chaque marchandise d'avenir, combien en ont été
// transportées, et la valeur du record (le plus petit tonnage des HONOURS.future plus transportées, 0 tant qu'il en manque).
const futureTons = (company) => FUTURE_GOODS.map((g) => solidOf(company).future?.[g] || 0);
const futureDone = (company) => futureTons(company).filter((t) => t > 0).length;
const futureValue = (company) => futureTons(company).sort((a, b) => b - a)[HONOURS.future - 1] || 0;
// Navires gardés assez longtemps pour compter (La flotte complète).
const keptShips = (state, company) => ownShips(state, company.id).filter((sh) => state.t - (sh.boughtT ?? -Infinity) >= HONOURS.solidDays * D);
export const deedCount = (company) => Object.keys(company.hon?.deeds || {}).length;
// Crédit moral (choix du propriétaire 2026-12-10, pour la victoire « La plus respectée ») : chaque haut fait tenu pardonne,
// sur MORAL.days jours glissants, MORAL.perDeed livraison en retard ou avariée : la pénalité du chargeur reste, la confiance
// ne baisse pas (et la fiabilité ne compte pas de faux pas). Pour toutes les compagnies.
export const MORAL = { perDeed: 1, days: 365 };
const forgivenOf = (state, c) => (hon(c).forgiven || []).filter((t) => state.t - t < MORAL.days * D);
export const moralCredit = (state, c) => { const total = deedCount(c) * MORAL.perDeed, used = forgivenOf(state, c).length; return { total, used, left: Math.max(0, total - used) }; };
export function useMoralCredit(state, c) {
  if (!moralCredit(state, c).left) return false;
  hon(c).forgiven = [...forgivenOf(state, c), state.t];
  return true;
}
// L'image (choix du propriétaire 2026-12-09) : chaque distinction tenue (haut fait, record, méfait) ajoute à la valeur de la
// compagnie IMAGE.k × n² de ses actifs, au plus IMAGE.cap. La première pèse peu, la troisième déjà bien plus.
export const IMAGE = { k: 0.02, cap: 0.5 };
export const honoursHeld = (state, c) => deedCount(c) + recordCount(state, c.id) + recordsHeld(state, c.id, 'evil').length;
export const imageFor = (n) => Math.min(IMAGE.cap, IMAGE.k * n * n); // part des actifs pour n distinctions (aussi la route de Max)
export const imageShare = (state, c) => imageFor(honoursHeld(state, c));

// ---------- Crochets (appelés par la simulation) ----------
// La preuve que cette compagnie refait pour ce record (sim/proofs.js) : une enquête du QG stratégique, ou un record rouvert
// (sim/reopen.js), jamais les deux à la fois. Elle se compte ici, au même geste que le record (données simples, lues et closes
// par warroom.js warDaily et reopen.js reopenDaily).
export const openProof = (company, id) => [company?.contests?.[id], company?.duels?.[id]].find((k) => k && !k.done) || null;
export function onDelivered(state, company, { qty, good, late }) {
  const H = hon(company);
  H.tons += qty;
  if (!isSealed(good)) H.goods[good] = true;
  if (late) { H.streak = 0; onStain(state, company); } else H.streak++;
  const k = openProof(company, 'ponctuel');
  if (k) k.got = late ? 0 : k.got + 1; // un retard remet la preuve à zéro, comme la série
  H.best.streak = Math.max(H.best.streak, H.streak);
  seasCount(state, H, good);
}
export function onTradeSale(state, company, { qty, good, value, embargo }) {
  const H = hon(company);
  H.tons += qty;
  H.goods[good] = true;
  if (embargo) H.embargoValue += value;
  seasCount(state, H, good);
}
// « Mers propres » : une cargaison polluante remet le compteur à zéro, les autres le font avancer.
function seasCount(state, H, good) {
  if ((GOODS[good]?.pollution || 0) >= 0.2) { H.lastPolluting = state.t; H.seasDeliveries = 0; } else H.seasDeliveries = (H.seasDeliveries || 0) + 1; // comme l'étiquette « ☣ polluant » des contrats
}
// Contrat avec un pays sous embargo, achat dans un port sous embargo : la valeur compte au « briseur d'embargo ».
export function onEmbargoTrade(company, value) { hon(company).embargoValue += value; }
// Une tache sur l'année sans incident : retard, détention, marée noire, amende, saisie.
export function onStain(state, company) { hon(company).cleanSince = state.t; }
// Un geste gris ou noir : commerce sous embargo, colis discret, affaire noire, coup bas.
// « Le Juste » se perd au premier écart (choix du propriétaire 2026-12-09) : grosse perte de vertu, plafond redescendu, et
// il revient après HONOURS.handsYears ans propres. L'écran prévient avant chaque geste qui le coûterait (justAtRisk).
export function onDirty(state, company) {
  const H = hon(company);
  H.lastDirty = state.t;
  if (!H.deeds.mainspropres) return;
  delete H.deeds.mainspropres;
  changeVirtue(company, -HONOURS.justLoss, 'Le Juste perdu');
  changeReputation(company, 0, 'hauts faits'); // le plafond redescend d'un cran
  news(state, `${company.name} perd le haut fait « Le Juste ».`, { company: company.id, kind: 'event' });
  if (company.human) (state.queuedNotes ??= []).push({ kind: 'deed', company: company.id, text: `Haut fait perdu : « Le Juste » (${-HONOURS.justLoss} de vertu). Il reviendra après ${HONOURS.handsYears} ans sans écart.` });
}
// Le geste coûterait « Le Juste » (pour l'écran, avant la décision).
export const justAtRisk = (company) => !!company?.hon?.deeds?.mainspropres;
export function onAid(company, port, n = 1) { const H = hon(company); H.aid += n; if (port) H.aidPorts[port] = true; }
// L'ami des villes : un appel d'offres clos ou échu revient à la compagnie qui y a livré le plus (sim/trade.js).
export function onTenderWon(company) { hon(company).cities++; const k = openProof(company, 'villes'); if (k) k.got++; }
// Le coup de l'année : bénéfice d'un voyage chargé, livré ou vendu (ni affaire noire, ni aide, ni pays sous embargo).
// tr : le voyage payé (ship.st.trips) ; un nouveau meilleur voyage entre dans la chronique de la compagnie (sim/core.js chron).
export function onVoyageProfit(state, company, tr, ship) {
  const H = hon(company), profit = tr.rev - (tr.cost || 0);
  if (Math.round(profit) > H.bestTrip) chron(state, company, 'best', { name: ship.name, type: ship.type, from: tr.from, to: tr.to, good: tr.good ?? null, profit: Math.round(profit) });
  H.bestTrip = Math.max(H.bestTrip, Math.round(profit));
  const k = openProof(company, 'coup');
  if (k && profit >= k.min) k.got++;
}
// Un voyage dont la recette vient d'être inscrite (livraison ou vente à destination) : s'il est chargé au moins à
// moitié et payant, il compte pour les records (marchandise : Tout ce qui flotte ; glaces : Le brise-glace ; tonnes d'une
// marchandise d'avenir : Tout l'avenir à bord). goodsN : vrais voyages par marchandise (les moins transportées, nommées par
// une enquête). ship : le navire (preuves par famille, par navire).
export function onTripPaid(company, tr, ship = null) {
  if (!tr || tr.rev == null || !['contrat', 'negoce', 'aide'].includes(tr.kind)) return;
  if ((tr.fill ?? 0) < HONOURS.solidFill || tr.rev - (tr.cost || 0) <= 0) return;
  const S = solidOf(company);
  if (tr.good) { S.goods[tr.good] = true; (S.goodsN ??= {})[tr.good] = (S.goodsN[tr.good] || 0) + 1; }
  if (GOODS[tr.good]?.future && tr.qty > 0) { S.future ??= {}; S.future[tr.good] = (S.future[tr.good] || 0) + tr.qty; }
  const ice = ICE_SET.has(tr.from) || ICE_SET.has(tr.to);
  if (ice) S.ice++;
  // Preuves d'une enquête ouverte ou d'un record rouvert (sim/proofs.js).
  let k = openProof(company, 'glace');
  if (k && ice) k.got++;
  k = openProof(company, 'produits');
  if (k && k.named.includes(tr.good)) k.got[tr.good] = true;
  k = openProof(company, 'avenir');
  if (k && k.named.includes(tr.good)) k.got[tr.good] = (k.got[tr.good] || 0) + (tr.qty || 0);
  if (!ship) return;
  k = openProof(company, 'familles');
  const f = SHIP_TYPES[ship.type]?.holds[0];
  if (k && k.got[f] != null) k.got[f]++;
  k = openProof(company, 'armada');
  if (k) k.got[ship.id] = (k.got[ship.id] || 0) + 1;
}
// « Toutes les escales » (choix du propriétaire 2026-12-20 : « a delivery, a trade sell, a contract signed or a trade buy
// should all count for the city being done. Parcels too ») : un port compte dès qu'on y fait affaire. Un nouveau port
// rapporte un peu de confiance, dégressif comme les autres gains, et de l'expérience à l'équipage qui fait l'affaire
// (choix du propriétaire 2026-12-22, crew.js PORT_XP).
export function onPortDeal(state, company, port, ship) {
  const k = openProof(company, 'ports'); // une enquête : le port nommé compte même déjà desservi
  if (k && k.named.includes(port)) k.got[port] = true;
  const served = (company.portsServed ??= []);
  if (!port || !PORTS[port] || served.includes(port)) return;
  served.push(port);
  changeTrust(company, 0.5 * (1 - standing(company).confidence / 110), 'nouveaux ports');
  const got = giveXp(ship);
  if (got > 0) shipLog(state, ship, `Première affaire à ${PORTS[port].name} : ${numMax1(got)} jours d'expérience pour l'équipage`);
}
export function onDenounce(company) { hon(company).denounced++; }
export function onRepelled(company) { hon(company).repelled++; }
export function onSpill(state, company) { onStain(state, company); hon(company).lastSpill = state.t; }
export function onDarkDone(state, company, fromPort, k = 1) {
  const H = hon(company);
  H.darkDone++;
  const flag = PORTS[fromPort]?.flag;
  if (flag) H.darkFrom[flag] = true;
  onDirty(state, company);
  return moveShady(state, 'dark', company.id, k); // l'ordre des mers s'use selon la répétition (sim/order.js) ; k : moitié pour une cargaison sous sanctions
}
export function onParcel(state, company) { hon(company).parcels++; onDirty(state, company); moveShady(state, 'parcel', company.id); }
// Coup bas contre un concurrent : compté (méfait) et retenu chez la victime avec son prix (à qui revient sa ruine).
// clean : un coup officiel du QG stratégique, ou n'importe quel coup contre la liste noire : pas un coup bas (ni « hostile », ni sale).
export function onHostile(state, by, target, cost, clean = false) {
  if (!clean) { hon(by).hostile++; onDirty(state, by); }
  if (!target) return;
  const H = hon(target);
  H.attacks = H.attacks.filter((a) => state.t - a.t < YEAR);
  H.attacks.push({ by: by.id, t: state.t, cost: Math.round(cost) });
}
// Un coup de « Frapper ses affaires » porté (sim/warroom.js) : le montant perdu par la cible compte pour « Le fossoyeur »,
// partagé à parts égales avec une associée (chacune a payé sa part).
export function onDealt(state, ids, amount) {
  for (const id of ids) {
    const H = hon(state.companies[id]);
    H.dealt = (H.dealt || 0) + amount / ids.length;
  }
}
// À qui revient une faillite : au concurrent qui a le plus dépensé en coups bas contre la victime dans l'année, pourvu
// que ce soit au moins HONOURS.ruin × sa plus haute valeur nette de l'année ; sinon à personne.
export function ruinedBy(state, victim) {
  const spent = {};
  for (const a of victim.hon?.attacks || []) if (state.t - a.t < YEAR) spent[a.by] = (spent[a.by] || 0) + a.cost;
  const [id, cost] = Object.entries(spent).sort((a, b) => b[1] - a[1])[0] || [];
  if (id == null) return null;
  const peak = Math.max(0, ...victim.history.filter((p) => state.t - p.t < YEAR).map((p) => p.nw));
  return cost >= HONOURS.ruin * peak ? Number(id) : null;
}
// Une compagnie disparaît (faillite ou rachat) : le racheteur, ou celui qui a payé pour sa ruine, l'a éliminée
// (première étape de « Seul maître à bord », sim/victory.js).
export function onEliminated(state, victim, byId = null) {
  const who = byId ?? ruinedBy(state, victim);
  const by = who != null ? state.companies[who] : null;
  if (by && by !== victim && !by.bankrupt) hon(by).eliminated++;
}

// ---------- Hauts faits ----------
const frac = (v, goal) => Math.max(0, Math.min(1, goal ? v / goal : 0));
// Les hauts faits : comment chacun se gagne (progress) et l'avantage qu'il donne (perk ; ses nombres : PERKS, sim/perks.js).
export const DEEDS = {
  aide: {
    name: 'Main tendue', icon: '❤️', get text() { return `Livrer à temps ${HONOURS.aid} aides d'urgence.`; },
    get more() { return `Après une catastrophe. Un appel servi en entier (tous ses contrats livrés à temps) compte ${HONOURS.aidFull} fois.`; },
    perk: 'Aides au prix plein, sans droits de port',
    perkMore: 'Les aides d\'urgence vous sont payées au prix plein du voyage, et vous ne payez plus de droits de port dans les villes que vous avez aidées.',
    progress: (s, c) => { const v = hon(c).aid; return { frac: frac(v, HONOURS.aid), text: `${v} / ${HONOURS.aid} aides` }; },
  },
  sanstache: {
    name: 'Sans tache', icon: '✨', get text() { return `${Math.round(HONOURS.cleanDays / 30)} mois sans incident, au niveau ${HONOURS.cleanLevel + 1}.`; },
    get more() { return `Incident : retard, détention, marée noire, amende, saisie, contrat abandonné ou navire vendu par la banque. Le compte repart de zéro au premier. Niveau de bureau ${HONOURS.cleanLevel + 1} au moins.`; },
    get perk() { return `Crédit : +${pctOf(PERKS.credit)} de la flotte`; },
    get perkMore() { return `La banque vous prête ${pctOf(PERKS.credit)} de la valeur de votre flotte en plus, au-dessus du plafond du pacte, quel que soit le prêteur.`; },
    progress: (s, c) => {
      const H = hon(c), days = (s.t - H.cleanSince) / D, lv = levelOf(c), months = Math.round(HONOURS.cleanDays / 30);
      return { frac: Math.min(frac(days, HONOURS.cleanDays), frac(lv + 1, HONOURS.cleanLevel + 1)), text: `${num(Math.min(months, Math.floor(days / 30)))} / ${months} mois · niveau ${lv + 1} / ${HONOURS.cleanLevel + 1}` };
    },
  },
  fideles: {
    name: 'Partenaires fidèles', icon: '🤝', get text() { return `${HONOURS.loyal} chargeurs fidèles (${MAX_LOYALTY}/${MAX_LOYALTY}) en même temps.`; },
    get more() { return `Fidélité : +1 par livraison à l'heure, −1 en retard, −2 avariée, −1 par mois sans livraison après 2 mois ; 0 si vous dénoncez ou abandonnez ce chargeur, ou si un concurrent vous le prend.`; },
    get perk() { return `Contrats réservés × ${PERKS.reserve}`; },
    get perkMore() { return `Un chargeur fidèle (${MAX_LOYALTY}/${MAX_LOYALTY}) vous réserve ${PERKS.reserve} fois plus de contrats.`; },
    progress: (s, c) => { const v = Object.values(c.clients || {}).filter((r) => r.loyalty >= MAX_LOYALTY).length; return { frac: frac(v, HONOURS.loyal), text: `${v} / ${HONOURS.loyal} chargeurs` }; },
  },
  alerte: {
    name: 'Lanceur d\'alerte', icon: '📣', get text() { return `Dénoncer ${HONOURS.denounce} chargeurs malhonnêtes.`; },
    perk: 'Mauvais tours vus avant de signer',
    perkMore: 'Le mauvais tour qu\'un chargeur malhonnête prépare se voit sur son contrat, avant que vous signiez.',
    progress: (s, c) => { const v = hon(c).denounced; return { frac: frac(v, HONOURS.denounce), text: `${v} / ${HONOURS.denounce} dénonciations` }; },
  },
  mainspropres: {
    name: 'Le Juste', icon: '⚖️', get text() { return `${HONOURS.handsYears} ans sans affaire grise ni coup bas.`; },
    get more() { return `Ni commerce sous embargo, ni colis discret, ni affaire noire, ni coup bas. Perdu au premier écart (${-HONOURS.justLoss} de vertu), regagné après ${HONOURS.handsYears} ans.`; },
    get perk() { return `Prêts : −${num(PERKS.loan * 100)} points`; },
    get perkMore() { return `Le taux d'intérêt de la banque baisse de ${num(PERKS.loan * 100)} points, tant que vous gardez ce haut fait.`; },
    progress: (s, c) => {
      const y = (s.t - hon(c).lastDirty) / YEAR;
      return { frac: frac(y, HONOURS.handsYears), text: `${num1(Math.min(y, HONOURS.handsYears))} / ${HONOURS.handsYears} ans` };
    },
  },
  ecole: {
    name: 'École de la mer', icon: '🎖', get text() { return `${HONOURS.school} navires aux équipages formés.`; },
    get more() { return `Un équipage formé a gagné ses ${XP_STEPS.length} points d'expérience en mer.`; },
    get perk() { return `Équipages neufs : +${PERKS.crewXp} points`; },
    get perkMore() { return `Chaque nouvel équipage arrive avec ${PERKS.crewXp} points d'expérience.`; },
    progress: (s, c) => { const v = shipsOf(s, c.id).filter((sh) => pointsEarned(sh) >= XP_STEPS.length).length; return { frac: frac(v, HONOURS.school), text: `${v} / ${HONOURS.school} équipages` }; },
  },
  merspropres: {
    name: 'Mers propres', icon: '🌊', get text() { return `${HONOURS.seasYears} ans sans cargaison polluante ☣, ${HONOURS.seasDeliveries} livraisons.`; },
    more: '☣ : pétrole brut, produits raffinés, chimie, engrais. Une fois gagné, il se garde.',
    get perk() { return `Vertu jusqu'à ${PERKS.virtueCap}`; },
    get perkMore() { return `Votre vertu peut monter jusqu'à ${PERKS.virtueCap}. Au-dessus de 100 elle ne rapporte rien de plus, mais une perte de vertu n'entame pas votre réputation tant qu'elle reste au-dessus de votre confiance. « Semer le doute » officiel vise votre confiance : là, le matelas ne sert à rien.`; },
    progress: (s, c) => {
      const H = hon(c);
      H.lastPolluting ??= s.t; // ancienne sauvegarde : on compte à partir d'aujourd'hui
      const y = (s.t - H.lastPolluting) / YEAR, n = H.seasDeliveries || 0;
      return { frac: Math.min(frac(y, HONOURS.seasYears), frac(n, HONOURS.seasDeliveries)), text: `${num1(Math.min(y, HONOURS.seasYears))} / ${HONOURS.seasYears} ans sans cargaison polluante · ${n} / ${HONOURS.seasDeliveries} livraisons` };
    },
  },
  pavois: {
    name: 'Grand pavois', icon: '⛵', get text() { return `Gagner ${HONOURS.pavois} fois le Pavillon d'honneur du salon naval.`; },
    more: 'Au défilé du salon naval, le 1er janvier : le plus d\'ancres ⚓ pour vos navires.',
    get perk() { return `Doute semé contre vous : −${pctOf(PERKS.press)}`; },
    get perkMore() { return `« Semer le doute » (QG stratégique) vous coûte ${pctOf(PERKS.press)} de points de moins.`; },
    progress: (s, c) => { const v = hon(c).showWins || 0; return { frac: frac(v, HONOURS.pavois), text: `${v} / ${HONOURS.pavois} Pavillons d'honneur` }; },
  },
  pirates: {
    name: 'Corsaire', icon: '⚔️', get text() { return `Repousser ${HONOURS.repelled} attaques de pirates.`; },
    get perk() { return `Attaques de pirates : −${pctOf(1 - PERKS.pirates)}`; },
    get perkMore() { return `Les pirates vous attaquent ${pctOf(1 - PERKS.pirates)} moins souvent.`; },
    progress: (s, c) => { const v = hon(c).repelled; return { frac: frac(v, HONOURS.repelled), text: `${v} / ${HONOURS.repelled} attaques repoussées` }; },
  },
};
export const DEED_IDS = Object.keys(DEEDS);

// ---------- Records (trophées) et méfaits (preuves) ----------
// value : meilleure valeur de la compagnie ; binary : une collection, au premier qui la complète (son seuil) : il la garde
// tant que sa compagnie existe, quoi que fassent les autres (checkRecords) ;
// missing : ce qui manque encore à la compagnie (liste affichée, pour ne pas avoir à s'en souvenir).
export const RECORDS = {
  armada: { get perk() { return `+${PERKS.freeShips} navires sans frais de grande flotte`; }, get perkMore() { return `Les frais de grande flotte commencent au-delà de ${FLEET.free + PERKS.freeShips} navires au lieu de ${FLEET.free}.`; }, name: 'L\'Armada', get text() { return `Garder ${HONOURS.armada} navires ${Math.round(HONOURS.armadaDays / 30)} mois, tous au travail ensemble ${HONOURS.armadaBusy} jours.`; }, get more() { return `La plus grande flotte gardée ${Math.round(HONOURS.armadaDays / 30)} mois sans descendre sous sa taille, tous ses navires au travail en même temps (en mer, au chargement ou au déchargement) au moins ${HONOURS.armadaBusy} jours. Faire plus le prend.`; }, unit: 'navires', min: () => HONOURS.armada, value: (s, c) => hon(c).best.fleet, fmt: (v) => `${v} navires` },
  villes: { get perk() { return `Appels d'offres : +${pctOf(PERKS.tenderPay)}`; }, get perkMore() { return `Ce que vous livrez à un appel d'offres vous est payé ${pctOf(PERKS.tenderPay)} de plus.`; }, name: 'L\'ami des villes', get text() { return `Remporter ${HONOURS.cities} appels d'offres.`; }, get more() { return `Un appel d'offres revient à la compagnie qui y a livré le plus, au moins ${pctOf(HONOURS.cityShare)} de la quantité demandée. Faire plus le prend.`; }, min: () => HONOURS.cities, value: (s, c) => hon(c).cities, unit: 'appels d\'offres', fmt: (v) => `${v} appels d'offres` },
  coup: { get perk() { return `Affaires en or : +${pctOf(PERKS.golden)}`; }, get perkMore() { return `Le fret des affaires en or que vous signez est payé ${pctOf(PERKS.golden)} de plus.`; }, name: 'Le coup de l\'année', get text() { return `Gagner ${money(HONOURS.coup)} sur un seul voyage.`; }, more: 'Fret ou marge du négoce, moins carburant, ports, canaux et brise-glace. Ni affaire noire, ni aide d\'urgence, ni pays sous embargo. Faire plus le prend.', min: () => HONOURS.coup, value: (s, c) => hon(c).bestTrip, fmt: money },
  ponctuel: { get perk() { return `Contrats : +${pctOf(PERKS.contracts)}`; }, get perkMore() { return `Le fret de tous vos contrats est payé ${pctOf(PERKS.contracts)} de plus, fixé à la signature.`; }, name: 'Réglé comme une horloge', get text() { return `Livrer ${num(HONOURS.streak)} contrats à l'heure, d'affilée.`; }, more: 'La plus longue série de contrats livrés à l\'heure. Un retard la remet à zéro. Faire plus le prend.', min: () => HONOURS.streak, value: (s, c) => hon(c).best.streak, unit: 'livraisons', fmt: (v) => `${num(v)} livraisons` },
  glace: { perk: 'Nord-Est ouvert toute l\'année', perkMore: 'Maître du Nord : vos navires classe glace passent le passage du Nord-Est toute l\'année, comme s\'il n\'y avait pas de glace.', name: 'Le brise-glace', get text() { return `${HONOURS.ice} voyages chargés depuis ou vers un port pris par les glaces l'hiver.`; }, term: { word: 'port pris par les glaces l\'hiver', get tip() { return ICE_PORTS.map((p) => PORTS[p].name).join(', '); } }, get more() { return `Un voyage compte si la cale est remplie à ${pctOf(HONOURS.solidFill)} au moins et s'il rapporte plus qu'il ne coûte. Faire plus le prend.`; }, min: () => HONOURS.ice, value: (s, c) => solidOf(c).ice, unit: 'voyages', fmt: (v) => `${v} voyages` },
  produits: { perk: 'Tendance des prix visible', perkMore: 'Chaque marché montre où vont ses prix, pour tous vos navires.', missing: (s, c) => LEGAL_GOODS.filter((g) => !solidOf(c).goods[g]).map((g) => GOODS[g].name), name: 'Tout ce qui flotte', get text() { return `Transporter ${HONOURS.goods} marchandises différentes.`; }, get more() { return `Parmi les ${LEGAL_GOODS.length} marchandises légales, livrées ou vendues, cale remplie à ${pctOf(HONOURS.solidFill)} au moins et voyage payant. Le premier qui y arrive le garde.`; }, binary: true, min: () => HONOURS.goods, value: (s, c) => LEGAL_GOODS.filter((g) => solidOf(c).goods[g]).length, unit: 'marchandises', fmt: (v) => `${v} / ${LEGAL_GOODS.length} marchandises` },
  // Toutes les escales (choix du propriétaire 2026-12-20) : un port compte dès qu'on y fait affaire (onPortDeal) ; plus aucun
  // droit de port ; compte pour deux records (weight : légende, promesse « honneurs », image).
  ports: { get perk() { return PERKS.portFees >= 1 ? 'Plus aucun droit de port' : `Droits de port : −${pctOf(PERKS.portFees)}`; }, get perkMore() { return PERKS.portFees >= 1 ? 'Vous ne payez plus aucun droit de port, nulle part.' : `Vos droits de port coûtent ${pctOf(PERKS.portFees)} de moins, partout.`; }, missing: (s, c) => PORT_IDS.filter((p) => !(c.portsServed || []).includes(p)).map((p) => PORTS[p].name).sort((a, b) => a.localeCompare(b, 'fr')), name: 'Toutes les escales', get text() { return `Faire affaire dans les ${PORT_IDS.length} ports du monde.`; }, more: 'Livrer ou signer un contrat, acheter ou vendre une cargaison, prendre ou remettre un colis : le port compte. Le premier qui fait le tour le garde. Ce record compte pour deux.', weight: 2, binary: true, min: () => PORT_IDS.length, value: (s, c) => (c.portsServed || []).length, unit: 'ports', fmt: (v) => `${v} / ${PORT_IDS.length} ports` },
  familles: { get perk() { return `Navires neufs : −${pctOf(PERKS.newShip)}, livrés plus tôt`; }, get perkMore() { return `Vos navires neufs coûtent ${pctOf(PERKS.newShip)} de moins, et les chantiers les livrent avec ${pctOf(PERKS.yard)} de délai en moins.`; }, missing: (s, c) => { const have = new Set(keptShips(s, c).map((sh) => SHIP_TYPES[sh.type].holds[0])); return FAMILIES.filter((f) => !have.has(f)).map((f) => HOLDS[f] || f); }, name: 'La flotte complète', get text() { return `Avoir ${HONOURS.families} familles de navires en même temps.`; }, get more() { return `Parmi les ${FAMILIES.length} familles de navires, dans votre flotte au même moment ; un navire compte après ${Math.round(HONOURS.solidDays / 30)} mois dans la flotte. Le premier qui y arrive le garde.`; }, binary: true, min: () => HONOURS.families, value: (s, c) => new Set(keptShips(s, c).map((sh) => SHIP_TYPES[sh.type].holds[0])).size, unit: 'familles', fmt: (v) => `${v} / ${FAMILIES.length} familles` },
  // Tout l'avenir à bord (choix du propriétaire 2026-12-20) : HONOURS.future marchandises d'avenir sur 8 transportées pour de
  // vrai ; la valeur est le plus petit tonnage parmi les plus transportées (ce que mesure la preuve d'une enquête,
  // sim/warroom.js). Une collection depuis le 2026-12-22 : au premier qui en a transporté HONOURS.future. Compte pour
  // deux records. Sous le seuil, progress compte les marchandises (page 🏆, sim/closeness.js recordReach).
  avenir: { get perk() { return `Contrats d'avenir : +${pctOf(PERKS.future)}`; }, get perkMore() { return `Le fret des contrats d'avenir que vous signez est payé ${pctOf(PERKS.future)} de plus.`; }, missing: (s, c) => FUTURE_GOODS.filter((g) => !(solidOf(c).future?.[g] > 0)).map((g) => `${GOODS[g].name} (navire ${goodGen(g)}+)`), name: 'Tout l\'avenir à bord', get text() { return `Transporter ${HONOURS.future} des ${FUTURE_GOODS.length} marchandises d'avenir.`; }, get more() { return `Votre valeur : le plus petit tonnage parmi vos ${HONOURS.future} marchandises d'avenir les plus transportées. Elles arrivent une à une de ${goodGen(FUTURE_GOODS[0])} à ${goodGen(FUTURE_GOODS[FUTURE_GOODS.length - 1])}, chacune pour les navires de son année ou plus récents. Cale remplie à ${pctOf(HONOURS.solidFill)} au moins et voyage payant. Le premier qui y arrive le garde. Ce record compte pour deux.`; }, weight: 2, binary: true, min: () => 1, value: (s, c) => futureValue(c), progress: (s, c) => { const n = Math.min(HONOURS.future, futureDone(c)); return { frac: n / HONOURS.future, text: `${n} / ${HONOURS.future} marchandises d'avenir` }; }, fmt: tonnes },
  // Le grand capitaine (choix du propriétaire 2026-12-26 : « a record for 4 cups and a reward ») : les Tridents des Sept Mers
  // gagnés, un par été. keeps : qui le perd garde l'avantage (dès le quatrième trident, un second prix à chaque victoire :
  // sim/trident.js). yearly : rien à faire voyage par voyage, l'ordinateur ne le vise pas pour contrer (sim/brains/counter.js).
  // Aucune enquête ne le conteste (sim/warroom.js PROOF) : la preuve ne se referait qu'un été sur l'autre.
  capitaine: { perk: 'Deux prix à chaque trident', get perkMore() { return `Dès votre ${TRIDENT.record}e trident, vous recevez aussi le prix d'un autre conseiller, celui que vous voulez.`; }, name: 'Le grand capitaine', get text() { return `Gagner ${TRIDENT.record} fois le Trident des Sept Mers.`; }, more: 'Un trident se gagne chaque été, contre toutes les compagnies : un conseiller donne le jeu le 1er juin. En gagner plus le prend, mais personne ne peut le contester au QG stratégique.', keeps: true, yearly: true, min: () => TRIDENT.record, value: (s, c) => (s.trident?.wins || []).filter((w) => w.cid === c.id).length, unit: 'tridents', fmt: (v) => (v > 1 ? `${v} tridents` : `${v} trident`) },
};
// Les méfaits : de même, du côté de l'ombre.
export const EVIL = {
  // Menace mondiale (« Le couteau dans le bureau » avant : choix du propriétaire 2026-12-20, « it's the description of the
  // misdeed, it shouldn't be its name »).
  couteau: { get perk() { return `Paie des gangs : +${pctOf(PERKS.gangPay)}`; }, get perkMore() { return `Les gangs vous paient ${pctOf(PERKS.gangPay)} de plus pour leurs colis et leurs affaires noires, fixé sur l'offre.`; }, name: 'Menace mondiale', get text() { return `Mener à bien ${HONOURS.dark} affaires noires.`; }, more: 'Le plus d\'affaires noires menées à bien. Faire plus le prend.', min: () => HONOURS.dark, value: (s, c) => hon(c).darkDone, unit: 'affaires', fmt: (v) => `${v} affaires` },
  passeur: { get perk() { return `Douane : +${PERKS.conceal} cran de discrétion`; }, get perkMore() { return `Vos colis et affaires noires prennent +${PERKS.conceal} cran de discrétion à l'embarquement : la douane les trouve moins souvent.`; }, name: 'Le passeur', get text() { return `Livrer ${HONOURS.parcels} colis discrets.`; }, more: 'Le plus de colis discrets livrés. Faire plus le prend.', min: () => HONOURS.parcels, value: (s, c) => hon(c).parcels, unit: 'colis', fmt: (v) => `${v} colis` },
  // Briseur d'embargo (choix du propriétaire 2026-12-20 : « the misdeed usually happens when you are black listed, so the perk
  // is useless ») : un navire par mois entre dans un port que la liste noire vous ferme (sim/perks.js closedPassReady).
  embargo: { get perk() { return `Port fermé : 1 navire / ${PERKS.passDays} jours`; }, get perkMore() { return `Sur la liste noire, un navire tous les ${PERKS.passDays} jours peut entrer dans un port qui vous est fermé. Voyages seulement : les contrats vers ces ports restent refusés.`; }, name: 'Briseur d\'embargo', get text() { return `${money(HONOURS.embargo)} de commerce sous embargo.`; }, get more() { return `Le plus de commerce avec les pays sous embargo. Faire plus le prend. Avantage : sur la liste noire, un navire tous les ${PERKS.passDays} jours peut entrer dans un port des pays qui appliquent les sanctions.`; }, min: () => HONOURS.embargo, value: (s, c) => hon(c).embargoValue, fmt: money },
  marionnettiste: { get perk() { return `Fuites sous la table : −${pctOf(1 - PERKS.leak)}`; }, get perkMore() { return `Vos coups sous la table (QG stratégique) risquent ${pctOf(1 - PERKS.leak)} de moins de s'ébruiter ; avec une associée, chacune pour sa moitié.`; }, name: 'Le marionnettiste', get text() { return `Lancer ${HONOURS.hostile} coups bas contre les concurrents.`; }, more: 'Le plus de coups bas contre les concurrents. Faire plus le prend.', min: () => HONOURS.hostile, value: (s, c) => hon(c).hostile, unit: 'coups bas', fmt: (v) => `${v} coups bas` },
  // Ennemi public numéro un (choix du propriétaire 2026-12-20) : la plus grande infamie sur la liste noire, et non plus la
  // première compagnie inscrite ; un concurrent plus infâme le prend. La liste noire tombe à shadow.BLACKLIST.infamy.
  ennemi: { get perk() { return `Banque de l'ombre : ${pctOf(SHADOW_BANK.full)} de la flotte`; }, get perkMore() { return `La banque de l'ombre vous prête ${pctOf(SHADOW_BANK.full)} de votre flotte au lieu de ${pctOf(SHADOW_BANK.credit)}.`; }, name: 'Ennemi public numéro un', text: 'La plus grande infamie, sur la liste noire.', more: 'Seule une compagnie sur la liste noire peut le prendre. Faire plus le prend.', min: () => 1, value: (s, c) => (c.blacklisted ? Math.round(infamyTotal(c)) : 0), fmt: (v) => (v ? `infamie ${v}` : 'pas sur la liste noire') },
  // Le fossoyeur (choix du propriétaire 2026-12-20) : vos mouvements de l'ordre des mers vers le désordre pèsent 30 % de plus.
  fossoyeur: { get perk() { return `Vos coups pour le désordre : +${pctOf(PERKS.disorder)}`; }, get perkMore() { return `Chaque geste qui pousse le cap moral vers le désordre pèse ${pctOf(PERKS.disorder)} de plus.`; }, name: 'Le fossoyeur', get text() { return `Faire perdre ${money(HONOURS.dealt)} aux concurrents en frappant leurs affaires.`; }, more: 'L\'argent que « Frapper ses affaires » (QG stratégique) leur a fait perdre, coup après coup. Faire plus le prend.', min: () => HONOURS.dealt, value: (s, c) => Math.round(hon(c).dealt || 0), fmt: money },
};
export const RECORD_IDS = Object.keys(RECORDS);
export const EVIL_IDS = Object.keys(EVIL);

const heldOf = (state, kind) => (kind === 'evil' ? (state.evil ??= {}) : (state.records ??= {}));
export const recordHolder = (state, id, kind = 'record') => heldOf(state, kind)[id] || null;
// (seulement les records d'aujourd'hui : une ancienne partie garde ceux qui ont été remplacés, sans qu'ils comptent)
export const recordsHeld = (state, cid, kind = 'record') => Object.entries(heldOf(state, kind)).filter(([id, r]) => r.holder === cid && (kind === 'evil' ? EVIL : RECORDS)[id]).map(([id]) => id);
// Records comptés : « Toutes les escales » et « Tout l'avenir à bord » comptent pour deux (RECORDS.weight ; légende,
// promesse « honneurs », image).
// Un record rouvert (QG stratégique, sim/reopen.js) : le coup en cours où il est en jeu, visé (record) ou laissé en gage (stake), ou null.
// D'ici la fin il ne compte pour la légende de personne (sim/victory.js legendClear).
export const duelOf = (state, id) => (state.war || []).find((m) => m.move === 'rouvrir' && m.open && (m.record === id || m.stake === id)) || null;
// Les records de taille : les cinq qui se battent, et les seuls qui se rouvrent (une collection reste au premier ; « Le grand
// capitaine », keeps, se gagne au Trident : ni contesté, ni rouvert, ni laissé en gage).
export const SIZE_IDS = RECORD_IDS.filter((id) => !RECORDS[id].binary && !RECORDS[id].keeps);
export const recordWeight = (id) => RECORDS[id]?.weight || 1;
export const recordCount = (state, cid) => recordsHeld(state, cid).reduce((n, id) => n + recordWeight(id), 0);
// La phrase des règles qui nomme les records comptés deux fois (victoire, conseillers, image).
const DOUBLE_IDS = RECORD_IDS.filter((id) => recordWeight(id) > 1);
export const doublesNote = () => {
  const n = DOUBLE_IDS.map((id) => RECORDS[id].name);
  if (n.length === 1) return `« ${n[0]} » compte pour deux.`;
  if (n.length === 2) return `« ${n[0]} » et « ${n[1]} » comptent pour deux.`;
  return n.length ? `${n.slice(0, -1).map((x) => `« ${x} »`).join(', ')} et « ${n[n.length - 1]} » comptent pour deux.` : '';
};

// Deux hauts faits ou méfaits tenus (per) valent un record pour la légende, places fois au plus (idée du propriétaire
// 2026-12-25 : « Should we make 2 deeds / misdeeds count as records for legend? ») : elle s'ouvre à qui suit un autre chemin, et il
// lui faut toujours de vrais records, que les autres peuvent prendre ou contester. Pour la victoire seulement : l'image et la
// promesse « honneurs » comptent déjà chaque distinction.
export const BADGES = { per: 2, places: 2 };
export const badgePlaces = (state, c) => Math.min(BADGES.places, Math.floor((deedCount(c) + recordsHeld(state, c.id, 'evil').length) / BADGES.per));
// Les records comptés pour la légende (sim/victory.js, sim/closeness.js, sim/warroom.js).
export const legendCount = (state, c) => recordCount(state, c.id) + badgePlaces(state, c);
export const badgesNote = () => `${BADGES.per} hauts faits ou méfaits comptent pour un record, ${BADGES.places} fois au plus.`;

// La phrase des règles qui nomme les collections (binary) : au premier qui les complète.
const FIRST_IDS = RECORD_IDS.filter((id) => RECORDS[id].binary);
export const firstsNote = () => {
  const n = FIRST_IDS.map((id) => RECORDS[id].name);
  return n.length === 4 ? `Quatre records sont des collections, au premier qui les complète : « ${n[0]} », « ${n[1]} », « ${n[2]} » et « ${n[3]} ».`
    : 'Une collection reste au premier qui la complète.';
};

// ---------- L'Armada ----------
// Au travail : en mer (ni détourné, ni saisi), ou à quai à charger ou décharger.
const atWork = (ship) => (ship.status === 'sea' && !ship.hijacked && !ship.seized)
  || (ship.status === 'port' && (ship.busyWhat === 'chargement' || ship.busyWhat === 'déchargement'));
const armadaOf = (company) => (hon(company).armada ??= { since: [], busy: [], today: 0 });
// Chaque heure (game.js) : le plus de navires de chaque compagnie au travail en même temps, aujourd'hui.
export function armadaHour(state) {
  const n = {};
  for (const sh of state.ships) if (atWork(sh)) n[sh.owner] = (n[sh.owner] || 0) + 1;
  for (const c of state.companies) if (!c.bankrupt) { const A = armadaOf(c); A.today = Math.max(A.today, n[c.id] || 0); }
}
// Chaque jour : une flotte tombée sous n navires recommence à compter pour n ; un jour où n navires ont tous travaillé
// en même temps compte pour n. Rend la plus grande flotte prouvée aujourd'hui (gardée assez longtemps, assez de jours au travail).
function armadaDaily(state, company, fleet) {
  const A = armadaOf(company), today = Math.min(A.today, fleet);
  A.today = 0;
  A.since.length = Math.min(A.since.length, fleet);
  A.busy.length = Math.min(A.busy.length, fleet);
  let proven = 0;
  for (let i = 0; i < fleet; i++) {
    if (A.since[i] == null) { A.since[i] = state.t; A.busy[i] = 0; }
    if (i < today) A.busy[i]++;
    if (state.t - A.since[i] >= HONOURS.armadaDays * D && A.busy[i] >= HONOURS.armadaBusy) proven = i + 1;
  }
  return proven;
}
// Où en est une compagnie pour une flotte de n navires (page 🏆) : jours gardés, jours tous au travail.
export function armadaTrack(state, company, n) {
  const A = armadaOf(company), fleet = ownShips(state, company.id).length;
  if (n < 1 || fleet < n || A.since[n - 1] == null) return { fleet, days: 0, busy: 0 };
  return { fleet, days: Math.floor((state.t - A.since[n - 1]) / D), busy: A.busy[n - 1] || 0 };
}

// ---------- Chaque jour ----------
function refreshBest(state, company) {
  const H = hon(company);
  const ships = ownShips(state, company.id);
  H.best.fleet = Math.max(H.best.fleet, armadaDaily(state, company, ships.length));
  H.best.crew = Math.max(H.best.crew, ships.reduce((n, sh) => n + pointsEarned(sh), 0)); // (générique de fin)
}
// Un record change de mains sans avoir été battu : la première preuve faite l'emporte (sim/reopen.js). Pour le lui reprendre, il
// faut faire plus que l'ancien détenteur, et plus d'une preuve de plus (extra) : sinon il le reprendrait à sa livraison suivante.
// duel : sa valeur est la barre à passer, pas ce que le nouveau détenteur a fait (ui/victory.js).
export function moveRecord(state, id, to, extra) {
  const cur = recordHolder(state, id), R = RECORDS[id];
  state.records[id] = { holder: to.id, value: Math.max(cur.value + extra, R.value(state, to)), t: state.t, duel: true };
  hon(to).won += 2 * recordWeight(id); // promesse « honneurs » (sim/pact.js), comme un record battu
}
function say(state, notes, company, kind, text, extra = {}) {
  if (company.human) notes.push({ kind, company: company.id, text, ...extra });
}
function checkDeeds(state, company, notes) {
  const H = hon(company);
  for (const id of DEED_IDS) {
    if (H.deeds[id]) continue;
    if (DEEDS[id].progress(state, company).frac < 1) continue;
    H.deeds[id] = state.t;
    H.won += 1; // promesse « honneurs » (sim/pact.js)
    if (!H.deedsEver?.[id]) moveOrder(state, 'deed', company.id); // l'ordre des mers remonte (sim/order.js), une fois par haut fait (« Le Juste » se regagne)
    (H.deedsEver ??= {})[id] = true;
    const n = deedCount(company);
    if (n <= 5) changeReputation(company, HONOURS.deedRep, 'hauts faits'); // le plafond vient de monter d'un point
    news(state, `${company.name} gagne le haut fait « ${DEEDS[id].name} ».`, { company: company.id, kind: 'event' });
    const text = n > 5 ? `Haut fait : « ${DEEDS[id].name} ». Avantage : ${DEEDS[id].perk}.`
      : virtueTop(company) ? `Haut fait : « ${DEEDS[id].name} ». Le plafond de votre confiance monte à ${95 + n}, celui de votre vertu est à ${PERKS.virtueCap}. Avantage : ${DEEDS[id].perk}.`
        : `Haut fait : « ${DEEDS[id].name} ». Le plafond de votre confiance et de votre vertu monte à ${95 + n}. Avantage : ${DEEDS[id].perk}.`;
    say(state, notes, company, 'deed', text, { deed: id });
  }
}
function checkRecords(state, notes, kind) {
  const defs = kind === 'evil' ? EVIL : RECORDS, b = heldOf(state, kind);
  const active = state.companies.filter((c) => !c.bankrupt);
  for (const [id, R] of Object.entries(defs)) {
    const cur = b[id];
    const h = cur ? state.companies[cur.holder] : null, alive = !!h && !h.bankrupt;
    // Le premier qui atteint le seuil prend le record. Un record de taille : faire plus que la meilleure valeur du
    // détenteur le lui prend (à égalité, il le garde ; choix du propriétaire 2026-12-20, X2). Une collection (binary ; option
    // retenue par le propriétaire sur la carte du 2026-12-22) : elle reste au premier, quoi que fassent les autres ; s'il a
    // disparu (faillite, rachat), elle revient au premier qui est au seuil. Avant, seul « Toutes les escales » restait au
    // premier, et « La flotte complète » montait de 7 à 10 familles entre deux compagnies, un navire acheté à chaque marche.
    if (alive && R.value(state, h) >= cur.value) { cur.value = R.value(state, h); if (cur.duel) cur.duel = false; } // duel : pris sans l'avoir battu (moveRecord) ; c'est fait
    const beats = (v) => v >= R.min() && (!cur || (R.binary ? !alive : v > cur.value));
    let best = null;
    for (const c of active) {
      if (c.id === cur?.holder) continue;
      const v = R.value(state, c);
      if (beats(v) && (!best || v > best.v)) best = { c, v };
    }
    if (!best) continue;
    const prev = cur ? state.companies[cur.holder] : null;
    b[id] = { holder: best.c.id, value: best.v, t: state.t };
    const evil = kind === 'evil';
    hon(best.c).won += evil ? 1 : 2 * recordWeight(id); // promesse « honneurs » (sim/pact.js) : un record compte double
    if (evil) moveOrder(state, 'evil', best.c.id); // un méfait signé ou ravi use l'ordre des mers (sim/order.js)
    // L'avantage suit la distinction (sim/perks.js) : les nouvelles disent qu'il change de mains, les deux compagnies
    // lisent lequel (gagné ici, perdu là).
    news(state, prev
      ? (evil ? `${best.c.name} ravit le méfait « ${R.name} » à ${prev.name}, et son avantage : ${R.fmt(best.v)}.`
        : R.keeps ? `${best.c.name} bat le record « ${R.name} » de ${prev.name} : ${R.fmt(best.v)}.`
          : `${best.c.name} bat le record « ${R.name} » de ${prev.name} et prend son avantage : ${R.fmt(best.v)}.`)
      : (evil ? `${best.c.name} signe le méfait « ${R.name} » : ${R.fmt(best.v)}.` : `${best.c.name} établit le record « ${R.name} » : ${R.fmt(best.v)}.`), { company: best.c.id, kind: 'event' });
    say(state, notes, best.c, evil ? 'evil' : 'record', evil ? `Méfait « ${R.name} » : ${R.fmt(best.v)}. Avantage : ${R.perk}.`
      : `Record « ${R.name} » : ${R.fmt(best.v)}. Avantage : ${R.perk}.`, { record: id, from: prev?.id ?? null });
    if (prev && prev.human && !prev.bankrupt) say(state, notes, prev, 'recordLost', evil ? `${best.c.name} vous ravit le méfait « ${R.name} » (${R.fmt(best.v)}). Vous perdez son avantage : ${R.perk}.`
      : R.keeps ? `${best.c.name} vous prend le record « ${R.name} » (${R.fmt(best.v)}). Vous gardez son avantage : ${R.perk}.`
        : `${best.c.name} vous prend le record « ${R.name} » (${R.fmt(best.v)}). Vous perdez son avantage : ${R.perk}.`, { record: id, evil });
    // Un dirigeant de l'ordinateur le dit de sa voix (sim/leadersay.js) : il vous prend un record, ou vous le lui prenez.
    if (prev && !evil) { leaderSay(state, best.c, prev, 'record', { record: R.name }); leaderSay(state, prev, best.c, 'lostRecord', { record: R.name }); }
  }
}
// Conduite propre : sans geste gris ou noir (embargo, colis discret, affaire noire, coup bas) ni marée
// noire depuis STANDING.cleanDays jours, la vertu monte un peu chaque jour (de moins en moins près du haut).
// Et l'on oublie : sous STANDING.forgiveTo, elle y remonte doucement quoi qu'on fasse.
function cleanConduct(state, company) {
  const H = hon(company), V = standing(company).virtue, last = Math.max(H.lastDirty ?? -Infinity, H.lastSpill ?? -Infinity);
  let gain = V < STANDING.forgiveTo ? (STANDING.forgiveMonthly / 30) * (1 - V / STANDING.forgiveTo) : 0, src = 'on oublie';
  if (state.t - last >= STANDING.cleanDays * 24) {
    const clean = (STANDING.cleanMonthly / 30) * (1 - V / 110);
    if (clean >= gain) { gain = clean; src = 'conduite propre'; }
  }
  if (gain > 0) changeVirtue(company, gain, src);
}
export function honoursDaily(state, notes) {
  for (const c of state.companies) {
    if (c.bankrupt) continue;
    cleanConduct(state, c);
    refreshBest(state, c);
    checkDeeds(state, c, notes);
  }
  checkRecords(state, notes, 'record');
  checkRecords(state, notes, 'evil');
}
