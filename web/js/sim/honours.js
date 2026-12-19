// Hauts faits, records et méfaits.
//  Hauts faits (9 badges) : chaque compagnie peut tous les gagner. Ils ouvrent les cinq derniers
//    points de réputation (la réputation ordinaire plafonne à 95) : cinq hauts faits, et la
//    réputation parfaite devient possible.
//  Records (8 trophées) : un seul détenteur à la fois. Le premier qui atteint le seuil le prend ;
//    les records chiffrés se battent ensuite (il faut faire mieux que le détenteur), les autres
//    restent au premier. Ils trônent sur l'étagère du bureau.
//    Records « sur le papier » (idée du propriétaire, 2026-12-06) : chaque record a aussi sa part solide (voyages
//    chargés au moins à moitié et payants, navires gardés trois mois). Le papier suffit pour prendre un record,
//    mais un concurrent le vole par un coup honnête : une part solide plus grande que celle du détenteur, dès
//    la moitié du seuil. Les records « complets » aussi : ils ne restent au premier que face au papier.
//  Méfaits (6 preuves sinistres) : les records de l'ombre, mêmes règles, exposés sur le bureau.
//  Avantages (choix du propriétaire, 2026-12-08) : chaque distinction donne à son détenteur un avantage dans son
//    domaine, écrit sur sa carte (`perk`) ; les règles sont dans sim/perks.js. Un haut fait le garde pour toujours ;
//    un record ou un méfait le perd avec son détenteur.
// Les compteurs sont tenus ici (crochets appelés par la simulation) et vérifiés chaque jour.
import { PORT_IDS, PORTS } from '../data/ports.js';
import { GOODS, HOLDS, MARKET_GOODS } from '../data/goods.js';
import { SHIP_TYPES } from '../data/ships.js';
import { HOURS_PER_DAY } from './util.js';
import { news, changeReputation, changeVirtue, standing, shipsOf, STANDING } from './core.js';
import { pointsEarned, XP_STEPS } from './crew.js';
import { MAX_LOYALTY } from './clients.js';
import { money, num, num1, pctOf } from './format.js';
import { PERKS } from './perks.js';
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
  aid: 10, denounce: 14, repelled: 12, loyal: 14, school: 12,
  pavois: 4,             // « Grand pavois » : Pavillons d'honneur gagnés au défilé du salon naval (sim/boatshow.js ; choix du propriétaire 2026-12-19)
  aidFull: 2,            // « Main tendue » : un appel d'aide servi en entier (tous ses contrats livrés à temps par la même compagnie)
                         // compte chaque livraison ce nombre de fois (choix du propriétaire 2026-12-19, plutôt que moins d'aides)
  cleanDays: 540, cleanShips: 12, cleanDeliveries: 150,
  handsYears: 2, justLoss: 15, // « Le Juste » : 2 ans propres ; perdu au premier écart avec 15 de vertu, regagné après 2 ans (choix du propriétaire 2026-12-09)
  seasYears: 2, seasDeliveries: 100, // des années sans transporter de cargaison polluante (avec de l'activité) ; 2 ans : choix du propriétaire 2026-12-10 (3 le 2026-12-09, 4 avant)
  armada: 15, streak: 320, families: 7, goods: 15,
  // L'Armada (choix du propriétaire 2026-12-10) : la flotte gardée armadaDays jours sans descendre sous sa taille, tous ses
  // navires au travail en même temps (en mer, au chargement ou au déchargement) au moins armadaBusy jours. Une flotte
  // achetée d'un coup pour prendre le record ne suffit plus. 15 navires (choix du propriétaire 2026-12-19, 18 avant) : la
  // plupart des parties se finissent entre 5 et 10 ans, et 18 navires ne venaient à personne avec une flotte qui grandit lentement.
  armadaDays: 180, armadaBusy: 2,
  // L'ami des villes, Le coup de l'année, Le brise-glace (proposés au propriétaire le 2026-11-29, mesurés sur 16 parties
  // entre IA : 7 gagnées, médiane 9,7 ans, légende 5, réputation 2).
  cities: 20, cityShare: 0.25, coup: 20e6, ice: 30,
  dark: 30, parcels: 60, embargo: 300e6, hostile: 25,
  // « Le fossoyeur » : l'argent que vos campagnes ont fait perdre aux concurrents (choix du propriétaire, 2026-12-08 :
  // les rachats et les ruines ne venaient presque jamais, surtout pour une compagnie de l'ombre, qui ne rachète personne).
  dealt: 50e6,
  // Une faillite (première étape de « Seul maître à bord ») ne revient à un concurrent que s'il a payé pour : ses coups bas contre elle dans l'année ont coûté au
  // moins ruin × sa plus haute valeur nette de l'année (choix du propriétaire, 2026-12-05 ; avant, un seul coup bas à
  // 300 k$ sur une compagnie mourante comptait comme une ruine, donc comme un premier rachat).
  ruin: 0.1,
  // Part solide des records (proposition 2026-12-06, à confirmer par le propriétaire) : un voyage compte pour de vrai
  // s'il est chargé à solidFill de la cale au moins et payant (recette au-dessus des frais du voyage) ; un navire
  // compte pour de vrai après solidDays jours dans la flotte ; un coup honnête vole un record sur le papier dès que sa
  // part solide dépasse celle du détenteur et atteint stealShare du seuil.
  solidFill: 0.5, solidDays: 90, stealShare: 0.5,
};

// Compteurs de la compagnie (créés à la demande, anciennes sauvegardes comprises).
export function hon(company) {
  return (company.hon ??= {
    tons: 0, streak: 0, goods: {}, aid: 0, denounced: 0, repelled: 0,
    lastPolluting: 0, seasDeliveries: 0, cleanSince: 0, cleanDeliveries: 0, lastDirty: 0,
    darkDone: 0, darkFrom: {}, parcels: 0, embargoValue: 0, hostile: 0, eliminated: 0, dealt: 0, attacks: [], // coups bas subis dans l'année (ruinedBy) ; dealt : pertes infligées par vos campagnes
    cities: 0, bestTrip: 0, iceTrips: 0, // appels d'offres remportés, meilleur bénéfice d'un voyage, voyages chargés des glaces
    best: { fleet: 0, streak: 0, crew: 0 }, deeds: {},
    armada: { since: [], busy: [], today: 0 }, // L'Armada : pour n navires (case n − 1), depuis quand la flotte en compte au moins n, et combien de jours ils ont tous travaillé en même temps
    solid: { ice: 0, goods: {}, ports: {} }, // part solide (voyages chargés à moitié et payants)
    forgiven: [], // crédit moral : dates des livraisons pardonnées (MORAL)
    aidPorts: {}, // villes aidées à temps (avantage de « Main tendue » : plus de droits de port chez elles, sim/perks.js)
    won: 0, // distinctions gagnées depuis le début : haut fait ou méfait 1, record 2 (promesse « honneurs » du pacte, sim/pact.js)
  });
}
// Part solide (anciennes sauvegardes comprises : elle part de zéro).
const solidOf = (company) => (hon(company).solid ??= { ice: 0, goods: {}, ports: {} });
// Navires gardés assez longtemps pour compter pour de vrai (La flotte complète).
const keptShips = (state, company) => shipsOf(state, company.id).filter((sh) => state.t - (sh.boughtT ?? -Infinity) >= HONOURS.solidDays * D);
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
export const honoursHeld = (state, c) => deedCount(c) + recordsHeld(state, c.id).length + recordsHeld(state, c.id, 'evil').length;
export const imageFor = (n) => Math.min(IMAGE.cap, IMAGE.k * n * n); // part des actifs pour n distinctions (aussi la route de Max)
export const imageShare = (state, c) => imageFor(honoursHeld(state, c));

// ---------- Crochets (appelés par la simulation) ----------
export function onDelivered(state, company, { qty, good, late }) {
  const H = hon(company);
  H.tons += qty;
  H.goods[good] = true;
  if (late) { H.streak = 0; onStain(state, company); } else { H.streak++; H.cleanDeliveries++; }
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
export function onStain(state, company) { const H = hon(company); H.cleanSince = state.t; H.cleanDeliveries = 0; }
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
export function onTenderWon(company) { hon(company).cities++; }
// Le coup de l'année : bénéfice d'un voyage chargé, livré ou vendu (ni affaire noire, ni aide, ni pays sous embargo).
export function onVoyageProfit(company, profit) { const H = hon(company); H.bestTrip = Math.max(H.bestTrip, Math.round(profit)); }
// Le brise-glace : un voyage chargé vers ou depuis un port des glaces, arrivé à bon port.
export function onIceTrip(company) { hon(company).iceTrips++; }
// Un voyage dont la recette vient d'être inscrite (livraison ou vente à destination) : s'il est chargé au moins à
// moitié et payant, il compte pour la part solide des records (marchandise, ports de départ et d'arrivée, glaces).
export function onTripPaid(company, tr) {
  if (!tr || tr.rev == null || !['contrat', 'negoce', 'aide'].includes(tr.kind)) return;
  if ((tr.fill ?? 0) < HONOURS.solidFill || tr.rev - (tr.cost || 0) <= 0) return;
  const S = solidOf(company);
  if (tr.good) S.goods[tr.good] = true;
  S.ports[tr.from] = true; S.ports[tr.to] = true;
  if (ICE_SET.has(tr.from) || ICE_SET.has(tr.to)) S.ice++;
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
// clean : une campagne contre la liste noire, qui n'est pas un coup bas (ni « hostile », ni sale).
export function onHostile(state, by, target, cost, clean = false) {
  if (!clean) { hon(by).hostile++; onDirty(state, by); }
  if (!target) return;
  const H = hon(target);
  H.attacks = H.attacks.filter((a) => state.t - a.t < YEAR);
  H.attacks.push({ by: by.id, t: state.t, cost: Math.round(cost) });
}
// Un coup de campagne porté (sim/plots.js) : le montant perdu par la cible compte pour « Le fossoyeur », partagé à
// parts égales entre les commanditaires d'une campagne commune (chacun a payé sa part). Le front de l'image (des
// points, pas de l'argent) ne compte pas ; une campagne parée ne frappe plus, donc ne compte plus.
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
export const DEEDS = {
  aide: {
    name: 'Main tendue', icon: '❤️', get text() { return `Livrer à temps ${HONOURS.aid} aides d'urgence après une catastrophe. Un appel servi en entier compte ${HONOURS.aidFull} fois.`; },
    perk: 'Aucun droit de port dans les villes que vous avez aidées',
    progress: (s, c) => { const v = hon(c).aid; return { frac: frac(v, HONOURS.aid), text: `${v} / ${HONOURS.aid} aides livrées` }; },
  },
  sanstache: {
    name: 'Sans tache', icon: '✨', get text() { return `${Math.round(HONOURS.cleanDays / 30)} mois sans retard, détention, marée noire, amende ni saisie, avec au moins ${HONOURS.cleanShips} navires et ${HONOURS.cleanDeliveries} livraisons.`; },
    get perk() { return `Assurance ${pctOf(PERKS.insurance)} moins chère`; },
    progress: (s, c) => {
      const H = hon(c), days = (s.t - H.cleanSince) / D, n = shipsOf(s, c.id).length;
      return { frac: Math.min(frac(days, HONOURS.cleanDays), frac(H.cleanDeliveries, HONOURS.cleanDeliveries), frac(n, HONOURS.cleanShips)), text: `${num(Math.min(days, HONOURS.cleanDays))} / ${HONOURS.cleanDays} jours · ${H.cleanDeliveries} / ${HONOURS.cleanDeliveries} livraisons · ${n} / ${HONOURS.cleanShips} navires` };
    },
  },
  fideles: {
    name: 'Partenaires fidèles', icon: '🤝', get text() { return `${HONOURS.loyal} chargeurs à la fidélité maximale en même temps.`; },
    perk: 'Vos chargeurs fidèles vous réservent deux fois plus de contrats',
    progress: (s, c) => { const v = Object.values(c.clients || {}).filter((r) => r.loyalty >= MAX_LOYALTY).length; return { frac: frac(v, HONOURS.loyal), text: `${v} / ${HONOURS.loyal} chargeurs` }; },
  },
  alerte: {
    name: 'Lanceur d\'alerte', icon: '📣', get text() { return `Dénoncer publiquement ${HONOURS.denounce} chargeurs malhonnêtes.`; },
    perk: 'Le mauvais tour qu\'un chargeur vous prépare est signalé sur le contrat, avant la signature',
    progress: (s, c) => { const v = hon(c).denounced; return { frac: frac(v, HONOURS.denounce), text: `${v} / ${HONOURS.denounce} dénonciations` }; },
  },
  mainspropres: {
    name: 'Le Juste', icon: '⚖️', get text() { return `${HONOURS.handsYears} ans sans commerce sous embargo, colis discret, affaire noire ni coup bas. Perdu au premier écart (${-HONOURS.justLoss} de vertu), regagné après ${HONOURS.handsYears} ans.`; },
    get perk() { return `La banque vous prête ${num(PERKS.loan * 100)} points moins cher`; },
    progress: (s, c) => {
      const y = (s.t - hon(c).lastDirty) / YEAR;
      return { frac: frac(y, HONOURS.handsYears), text: `${num1(Math.min(y, HONOURS.handsYears))} / ${HONOURS.handsYears} ans` };
    },
  },
  ecole: {
    name: 'École de la mer', icon: '🎖', get text() { return `${HONOURS.school} navires aux équipages pleinement formés.`; },
    get perk() { return `Tout nouvel équipage arrive avec ${PERKS.crewXp} points d'expérience`; },
    progress: (s, c) => { const v = shipsOf(s, c.id).filter((sh) => pointsEarned(sh) >= XP_STEPS.length).length; return { frac: frac(v, HONOURS.school), text: `${v} / ${HONOURS.school} équipages` }; },
  },
  merspropres: {
    name: 'Mers propres', icon: '🌊', get text() { return `${HONOURS.seasYears} ans sans transporter la moindre cargaison polluante (☣ : pétrole brut, produits raffinés, chimie, engrais), avec au moins ${HONOURS.seasDeliveries} livraisons.`; },
    perk: 'Les chargeurs soucieux de leur image vous paient leur meilleur prix',
    progress: (s, c) => {
      const H = hon(c);
      H.lastPolluting ??= s.t; // ancienne sauvegarde : on compte à partir d'aujourd'hui
      const y = (s.t - H.lastPolluting) / YEAR, n = H.seasDeliveries || 0;
      return { frac: Math.min(frac(y, HONOURS.seasYears), frac(n, HONOURS.seasDeliveries)), text: `${num1(Math.min(y, HONOURS.seasYears))} / ${HONOURS.seasYears} ans sans cargaison polluante · ${n} / ${HONOURS.seasDeliveries} livraisons` };
    },
  },
  pavois: {
    name: 'Grand pavois', icon: '⛵', get text() { return `Remporter ${HONOURS.pavois} fois le Pavillon d'honneur au défilé du salon naval (1er janvier) : le plus d'ancres ⚓ pour vos navires.`; },
    get perk() { return `Les campagnes de presse contre vous frappent ${pctOf(PERKS.press)} moins fort`; },
    progress: (s, c) => { const v = hon(c).showWins || 0; return { frac: frac(v, HONOURS.pavois), text: `${v} / ${HONOURS.pavois} Pavillons d'honneur` }; },
  },
  pirates: {
    name: 'Corsaire', icon: '⚔️', get text() { return `Repousser ${HONOURS.repelled} attaques de pirates.`; },
    perk: 'Les pirates attaquent vos navires deux fois moins souvent',
    progress: (s, c) => { const v = hon(c).repelled; return { frac: frac(v, HONOURS.repelled), text: `${v} / ${HONOURS.repelled} attaques repoussées` }; },
  },
};
export const DEED_IDS = Object.keys(DEEDS);

// ---------- Records (trophées) et méfaits (preuves) ----------
// value : meilleure valeur de la compagnie ; binary : premier arrivé, pour toujours ;
// missing : ce qui manque encore à la compagnie (liste affichée, pour ne pas avoir à s'en souvenir).
export const RECORDS = {
  armada: { perk: 'Un navire de plus sans frais de siège', name: 'L\'Armada', get text() { return `La plus grande flotte gardée ${Math.round(HONOURS.armadaDays / 30)} mois, tous ses navires au travail en même temps (en mer, au chargement ou au déchargement) au moins ${HONOURS.armadaBusy} fois`; }, unit: 'navires', min: () => HONOURS.armada, value: (s, c) => hon(c).best.fleet, fmt: (v) => `${v} navires` },
  villes: { perk: 'Chaque appel d\'offres, un jour avant les autres', name: 'L\'ami des villes', get text() { return `Le plus d'appels d'offres remportés : chacun revient à la compagnie qui y a livré le plus, au moins ${pctOf(HONOURS.cityShare)} de la quantité demandée`; }, min: () => HONOURS.cities, value: (s, c) => hon(c).cities, fmt: (v) => `${v} appels d'offres` },
  coup: { get perk() { return `Les affaires en or vous paient ${pctOf(PERKS.golden)} de plus`; }, name: 'Le coup de l\'année', text: 'Le plus gros bénéfice sur un seul voyage : fret ou marge du négoce, moins carburant, ports, canaux et brise-glace (ni affaire noire, ni aide d\'urgence, ni pays sous embargo)', min: () => HONOURS.coup, value: (s, c) => hon(c).bestTrip, fmt: money },
  ponctuel: { get perk() { return `Chaque contrat vous paie ${pctOf(PERKS.contracts)} de plus`; }, name: 'Réglé comme une horloge', text: 'La plus longue série de livraisons à l\'heure', min: () => HONOURS.streak, value: (s, c) => hon(c).best.streak, fmt: (v) => `${num(v)} livraisons` },
  glace: { perk: 'Les brise-glaces vous escortent gratuitement', name: 'Le brise-glace', get text() { return `Le plus de voyages chargés vers ou depuis un port des glaces (${ICE_PORTS.map((p) => PORTS[p].name).join(', ')})`; }, min: () => HONOURS.ice, value: (s, c) => hon(c).iceTrips, solid: (s, c) => solidOf(c).ice, fmt: (v) => `${v} voyages` },
  produits: { perk: 'Chaque marché vous montre où vont ses prix', missing: (s, c) => LEGAL_GOODS.filter((g) => !hon(c).goods[g]).map((g) => GOODS[g].name),  name: 'Tout ce qui flotte', get text() { return `Avoir transporté ${HONOURS.goods} des ${LEGAL_GOODS.length} marchandises légales`; }, binary: true, min: () => HONOURS.goods, value: (s, c) => LEGAL_GOODS.filter((g) => hon(c).goods[g]).length, solid: (s, c) => LEGAL_GOODS.filter((g) => solidOf(c).goods[g]).length, fmt: (v) => `${v} / ${LEGAL_GOODS.length} marchandises` },
  ports: { get perk() { return `Droits de port ${pctOf(PERKS.portFees)} moins chers, partout`; }, missing: (s, c) => PORT_IDS.filter((p) => !(c.portsServed || []).includes(p)).map((p) => PORTS[p].name).sort((a, b) => a.localeCompare(b, 'fr')),  name: 'Toutes les escales', text: 'Avoir desservi tous les ports du monde', binary: true, min: () => PORT_IDS.length, value: (s, c) => (c.portsServed || []).length, solid: (s, c) => (c.portsServed || []).filter((p) => solidOf(c).ports[p]).length, fmt: (v) => `${v} / ${PORT_IDS.length} ports` },
  familles: { get perk() { return `Les chantiers livrent vos commandes ${pctOf(PERKS.yard)} plus vite`; }, missing: (s, c) => { const have = new Set(shipsOf(s, c.id).map((sh) => SHIP_TYPES[sh.type].holds[0])); return FAMILIES.filter((f) => !have.has(f)).map((f) => HOLDS[f] || f); },  name: 'La flotte complète', get text() { return `${HONOURS.families} familles de navires sur les ${FAMILIES.length} en même temps`; }, binary: true, min: () => HONOURS.families, value: (s, c) => new Set(shipsOf(s, c.id).map((sh) => SHIP_TYPES[sh.type].holds[0])).size, solid: (s, c) => new Set(keptShips(s, c).map((sh) => SHIP_TYPES[sh.type].holds[0])).size, fmt: (v) => `${v} / ${FAMILIES.length} familles` },
};
export const EVIL = {
  couteau: { get perk() { return `Les gangs vous paient ${pctOf(PERKS.gangPay)} de plus`; }, name: 'Le couteau dans le bureau', text: 'Le plus d\'affaires noires menées à bien', min: () => HONOURS.dark, value: (s, c) => hon(c).darkDone, fmt: (v) => `${v} affaires` },
  passeur: { perk: 'Vos navires gagnent un cran de discrétion à la douane', name: 'Le passeur', text: 'Le plus de colis discrets livrés', min: () => HONOURS.parcels, value: (s, c) => hon(c).parcels, fmt: (v) => `${v} colis` },
  embargo: { perk: 'Le tampon de l\'embargo dure six mois sur vos navires, au lieu de douze', name: 'Briseur d\'embargo', text: 'Le plus de commerce avec les pays sous embargo', min: () => HONOURS.embargo, value: (s, c) => hon(c).embargoValue, fmt: money },
  marionnettiste: { perk: 'Vos campagnes s\'ébruitent deux fois moins souvent', name: 'Le marionnettiste', text: 'Le plus de coups bas contre les concurrents', min: () => HONOURS.hostile, value: (s, c) => hon(c).hostile, fmt: (v) => `${v} coups bas` },
  ennemi: { perk: 'La banque de l\'ombre vous prête tout son crédit, au lieu de la moitié', name: 'Ennemi public numéro un', text: 'La première compagnie sur la liste noire internationale', binary: true, min: () => 1, value: (s, c) => (c.blacklisted ? 1 : 0), fmt: (v) => (v ? 'sur la liste noire' : 'pas encore') },
  fossoyeur: { get perk() { return `Parer vos campagnes coûte ${pctOf(PERKS.parry)} de plus à un concurrent`; }, name: 'Le fossoyeur', text: 'Le plus d\'argent fait perdre aux concurrents par vos campagnes (navires et clients ; seuls les coups portés comptent, pas ceux qu\'une parade a arrêtés)', min: () => HONOURS.dealt, value: (s, c) => Math.round(hon(c).dealt || 0), fmt: money },
};
export const RECORD_IDS = Object.keys(RECORDS);
export const EVIL_IDS = Object.keys(EVIL);

const heldOf = (state, kind) => (kind === 'evil' ? (state.evil ??= {}) : (state.records ??= {}));
export const recordHolder = (state, id, kind = 'record') => heldOf(state, kind)[id] || null;
// (seulement les records d'aujourd'hui : une ancienne partie garde ceux qui ont été remplacés, sans qu'ils comptent)
export const recordsHeld = (state, cid, kind = 'record') => Object.entries(heldOf(state, kind)).filter(([id, r]) => r.holder === cid && (kind === 'evil' ? EVIL : RECORDS)[id]).map(([id]) => id);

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
// Où en est une compagnie pour une flotte de n navires (onglet Records) : jours gardés, jours tous au travail.
export function armadaTrack(state, company, n) {
  const A = armadaOf(company), fleet = shipsOf(state, company.id).length;
  if (n < 1 || fleet < n || A.since[n - 1] == null) return { fleet, days: 0, busy: 0 };
  return { fleet, days: Math.floor((state.t - A.since[n - 1]) / D), busy: A.busy[n - 1] || 0 };
}

// ---------- Chaque jour ----------
function refreshBest(state, company) {
  const H = hon(company);
  const ships = shipsOf(state, company.id);
  H.best.fleet = Math.max(H.best.fleet, armadaDaily(state, company, ships.length));
  H.best.crew = Math.max(H.best.crew, ships.reduce((n, sh) => n + pointsEarned(sh), 0)); // (générique de fin)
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
    say(state, notes, company, 'deed', n <= 5 ? `Haut fait : « ${DEEDS[id].name} ». Le plafond de votre confiance et de votre vertu monte à ${95 + n}. Avantage : ${DEEDS[id].perk}.` : `Haut fait : « ${DEEDS[id].name} ». Avantage : ${DEEDS[id].perk}.`, { deed: id });
  }
}
// Part solide d'un record pour une compagnie (le record entier quand il n'a pas de part « papier »).
const solidValue = (state, R, c) => (R.solid ? R.solid(state, c) : R.value(state, c));
// Un record tenu « sur le papier » : sa part solide reste sous la valeur affichée (bornée au seuil).
const paperHeld = (value, solid, min) => solid < Math.min(value, min);
// Pour l'affichage (onglet Records, guide) : part solide d'une compagnie, record tenu sur le papier, seuil du coup honnête.
export const recordSolid = (state, id, c) => solidValue(state, RECORDS[id], c);
export const onPaper = (rec, id) => !!rec && rec.solid != null && !!RECORDS[id]?.solid && paperHeld(rec.value, rec.solid, RECORDS[id].min());
export const stealFloor = (id) => Math.ceil(RECORDS[id].min() * HONOURS.stealShare);
function checkRecords(state, notes, kind) {
  const defs = kind === 'evil' ? EVIL : RECORDS, b = heldOf(state, kind);
  const active = state.companies.filter((c) => !c.bankrupt);
  const solidOn = kind !== 'evil'; // les méfaits n'ont pas de part « papier »
  for (const [id, R] of Object.entries(defs)) {
    const cur = b[id];
    const min = R.min();
    const sv = (c) => (solidOn ? solidValue(state, R, c) : R.value(state, c));
    let best = null;
    if (!cur) { // record libre : le premier qui atteint le seuil le prend (papier compris)
      for (const c of active) {
        const v = R.value(state, c);
        if (v < min) continue;
        const s = sv(c);
        if (!best || v > best.v || (v === best.v && s > best.s)) best = { c, v, s };
      }
      if (!best) continue;
    } else {
      const h = state.companies[cur.holder], alive = h && !h.bankrupt;
      const hs = alive ? sv(h) : (cur.solid ?? cur.value);
      const floor = Math.ceil(min * HONOURS.stealShare);
      for (const c of active) {
        if (c.id === cur.holder) continue;
        const v = R.value(state, c), s = sv(c);
        // Coup honnête : une part solide plus grande que celle du détenteur, dès la moitié du seuil.
        const honest = solidOn && s >= floor && s > hs;
        // Record chiffré battu comme avant (le papier ne bat pas une part solide plus grande).
        const better = !R.binary && v >= min && v > cur.value && s >= hs;
        if (!honest && !better) continue;
        const k = honest ? [1, s, v] : [0, v, s];
        if (!best || k[0] > best.k[0] || (k[0] === best.k[0] && (k[1] > best.k[1] || (k[1] === best.k[1] && k[2] > best.k[2])))) best = { c, v, s, k, paper: honest && paperHeld(cur.value, hs, min) };
      }
      if (!best) { // le détenteur garde son record : valeur et part solide à jour
        if (alive) { if (!R.binary) cur.value = Math.max(cur.value, R.value(state, h)); if (solidOn) cur.solid = hs; }
        continue;
      }
    }
    const prev = cur ? state.companies[cur.holder] : null;
    b[id] = solidOn ? { holder: best.c.id, value: best.v, solid: best.s, t: state.t } : { holder: best.c.id, value: best.v, t: state.t };
    const evil = kind === 'evil';
    hon(best.c).won += evil ? 1 : 2; // promesse « honneurs » (sim/pact.js) : un record compte double
    if (evil) moveOrder(state, 'evil', best.c.id); // un méfait signé ou ravi use l'ordre des mers (sim/order.js)
    // L'avantage suit la distinction (sim/perks.js) : les nouvelles disent qu'il change de mains, les deux compagnies
    // lisent lequel (gagné ici, perdu là).
    news(state, prev
      ? (evil ? `${best.c.name} ravit le méfait « ${R.name} » à ${prev.name}, et son avantage : ${R.fmt(best.v)}.`
        : best.paper ? `${best.c.name} reprend pour de vrai le record « ${R.name} » à ${prev.name}, qui le tenait sur le papier, et son avantage : ${R.fmt(best.v)}.`
          : `${best.c.name} bat le record « ${R.name} » de ${prev.name} et prend son avantage : ${R.fmt(best.v)}.`)
      : (evil ? `${best.c.name} signe le méfait « ${R.name} » : ${R.fmt(best.v)}.` : `${best.c.name} établit le record « ${R.name} » : ${R.fmt(best.v)}.`), { company: best.c.id, kind: 'event' });
    say(state, notes, best.c, evil ? 'evil' : 'record', evil ? `Méfait « ${R.name} » : ${R.fmt(best.v)}. Avantage : ${R.perk}.`
      : best.paper ? `Record « ${R.name} » repris pour de vrai à ${prev.name}, qui le tenait sur le papier : ${R.fmt(best.v)}. Avantage : ${R.perk}.`
        : `Record « ${R.name} » : ${R.fmt(best.v)}. Avantage : ${R.perk}.`, { record: id, from: prev?.id ?? null });
    if (prev && prev.human && !prev.bankrupt) say(state, notes, prev, 'recordLost', evil ? `${best.c.name} vous ravit le méfait « ${R.name} » (${R.fmt(best.v)}). Vous perdez son avantage : ${R.perk}.`
      : best.paper ? `${best.c.name} vous reprend le record « ${R.name} » par un coup honnête : vous le teniez sur le papier. Vous perdez son avantage : ${R.perk}. Pour le reprendre, faites mieux pour de vrai.`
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
