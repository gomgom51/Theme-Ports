// Avantages du port d'attache : un coup de pouce vers les victoires les moins jouées.
// - Port de l'ombre (port louche d'un pays sous embargo) : vers la flotte fantôme. Les gangs vous
//   connaissent (affaires noires proposées dès le départ), la douane regarde ailleurs chez vous,
//   un refus n'y attire pas d'ennuis, et les colis discrets y sont plus nombreux. Ses handicaps
//   restent : vertu de départ basse, crédit cher, et commercer chez soi marque le navire.
// - Place financière (grand port) : vers « Seul maître à bord ». Banquiers et avocats sur place :
//   un rachat coûte moins cher quand on a la confiance des marchés (0 % à 50, jusqu'à 25 % à 100).
// - Port d'hiver (près des glaces) : chaque navire acheté est livré avec la classe glace, gratuite, et les
//   contrats depuis ou vers un port d'hiver paient davantage (winterPay). Les ports saisonniers en font partie :
//   pris par les glaces en janvier, ils envoient les premiers navires et contrats au port ouvert le plus proche
//   (START_PORT).
// Les 36 autres ports (choix du propriétaire, 30 nov. 2026) : un avantage chacun, jamais deux, en version forte
// (big) pour les plus faibles sur le papier (pavillon, port, commerce, situation).
// - Premier choix : les marchandises phares du port, achetées chez soi, se revendent plus cher partout.
// - La Mafia (port louche hors embargo) : des papiers réécrits chez soi ne laissent aucune trace.
// - Nation de marins : les équipages apprennent plus vite.
// - L'oreille des villes : chaque nouvel appel d'offres se voit quelques jours avant les concurrents.
// - Chantier national : commander chez soi (un chantier s'y ouvre au besoin), livré plus tôt, deux ans de garantie.
// - Ville verte : les marchandises utiles depuis ou vers chez soi rapportent plus de vertu, et ses chantiers ont deux
//   ans d'avance sur l'électrique (choix du propriétaire, 2026-12-01).
import { PORTS, FLAGS } from '../data/ports.js';
import { EMBARGOED, embargoOn, SHADY_PORTS } from '../data/sanctions.js';
import { standing, netWorth, SHADOW_LENDER, bookTotal, bookNow, shadowRate } from './core.js';
import { SHIP_TYPES } from '../data/ships.js';
import * as eco from './economy.js';
import { HOURS_PER_DAY, formatDate, dateOf } from './util.js';
import { shipDwt } from './tech.js';
import { ICE } from './ice.js';

export const HOME = {
  hubs: ['rotterdam', 'dubai', 'singapour', 'shanghai', 'new_york', 'houston', 'los_angeles', 'hong_kong'],
  customs: 0.3,        // port de l'ombre : risque de fouille chez soi (colis, cargaisons noires) × 0,3
  parcels: 3,          // port de l'ombre : colis discrets proposés en même temps (2 ailleurs)
  takeoverFrom: 50,    // place financière : la remise sur les rachats part de cette confiance…
  takeoverMax: 0.25,   // … et atteint 25 % à 100
  off: false,          // tests : coupe les avantages (le tempérament des IA suit toujours le port)
  winter: ['murmansk', 'valdez', 'ust_luga', 'sabetta', 'prudhoe_bay', 'nome', 'churchill'],
  winterPay: [0.3, 0.5], // port d'hiver : fret des contrats depuis ou vers un port d'hiver (+30 %, +50 % en version forte)
  // Famille d'abord : les ports sans autre atout (pavillons défavorisés).
  family: ['buenos_aires', 'luanda', 'lagos', 'cartagena', 'veracruz', 'arzew', 'durban', 'richards_bay'],
  familyDays: 5,       // le contrat familial reste réservé ce nombre de jours
  familyDiscount: 0.05, // marchandises achetées 5 % moins cher chez soi
  // Un avantage par port, [version normale, version forte] (big : les ports les plus faibles sur le papier).
  grade: { // premier choix : marchandises phares du port
    port_hedland: ['minerai'], valparaiso: ['fruits', 'minerai'], tubarao: ['minerai'], ras_tanura: ['brut'], jorf_lasfar: ['engrais'],
    colombo: ['cafe_cacao'], mersin: ['fruits'], ho_chi_minh: ['cafe_cacao'], santos: ['cafe_cacao', 'cereales'], le_havre: ['cereales'],
  },
  gradeBonus: [0.1, 0.15], // achetées chez soi, revendues tant de plus (marché ou appel d'offres)
  // Djibouti prend la Mafia de Mombasa, devenue ville verte (choix du propriétaire 2026-12-18, Amani Kamau, ancienne
  // gardienne d'un parc national kényan) ; le gang de Mombasa reste dans sa ville (data/sanctions.js).
  mafia: ['es_sider', 'manille', 'tema', 'chittagong', 'djibouti', 'abidjan', 'karachi', 'colon', 'alexandrie', 'marseille'],
  mafiaPapers: [1, 0.5], // la Mafia : prix des papiers réécrits chez soi (jamais de trace)
  sea: ['vladivostok', 'jakarta', 'constanta', 'piree', 'mumbai'],
  seaLearn: [0.25, 0.5], // nation de marins : les équipages apprennent tant plus vite
  tender: ['algesiras', 'port_klang', 'genes', 'djeddah', 'hambourg'],
  tenderDays: [3, 5],    // l'oreille des villes : jours d'avance sur chaque nouvel appel d'offres
  yard: ['ras_laffan', 'haifa', 'yokohama', 'busan', 'gdansk'],
  yardSooner: [0.25, 0.4], // chantier national : livraison chez soi tant plus tôt…
  yardWarranty: 730,     // … garantie (jours) des navires construits chez soi
  yardNew: { factor: 1, days: 90 }, // chantier ouvert chez soi là où il n'y en avait pas : prix catalogue
  green: ['auckland', 'vancouver', 'sydney', 'mombasa'],
  greenElectric: 2,    // ville verte : années d'avance de ses chantiers sur l'électrique (choix du propriétaire, 2026-12-01)
  greenVirtue: [2, 3],   // ville verte : vertu des marchandises utiles livrées depuis ou vers chez soi, × tant
  greenTax: { from: 60, cut: 0.3 }, // ville verte : impôt sur les bénéfices réduit de 0 à vertu `from` jusqu'à `cut` à vertu 100 (choix du propriétaire 2026-12-09 ; 60 % mesuré : la réputation gagnait 35 parties sur 64)
  big: ['auckland', 'port_hedland', 'valparaiso', 'vladivostok', 'vancouver', 'tubarao', 'es_sider', 'sydney', 'manille', 'tema',
    'chittagong', 'mombasa', 'djibouti', 'prudhoe_bay', 'nome', 'valdez', 'sabetta', 'churchill'],
  // Racheter une compagnie d'un pays sous embargo depuis un pays en règle : amende et expulsion.
  embargoFine: 0.5,    // part du prix de rachat
  embargoFineMin: 5e6,
  embargoVirtue: 10,
};
// Ports saisonniers choisis comme port d'attache : où trouver les premiers navires et contrats.
export const START_PORT = { sabetta: 'murmansk', prudhoe_bay: 'valdez', nome: 'valdez', churchill: 'new_york' };
export const startPort = (home) => START_PORT[home] || home;

// La nature du port (portKind, même avantages coupés) : 'ombre', 'place', 'hiver', 'famille', 'choix' (premier choix),
// 'mafia', 'marins', 'oreille', 'chantier', 'verte', ou null.
const KIND_LISTS = [['hiver', 'winter'], ['famille', 'family'], ['mafia', 'mafia'], ['marins', 'sea'], ['oreille', 'tender'], ['chantier', 'yard'], ['verte', 'green']];
export function portKind(port) {
  // Port de l'ombre : un port louche sous embargo qui n'a pas déjà son avantage (Mourmansk, Oust-Louga et Sabetta restent des
  // ports d'hiver, Vladivostok une nation de marins, depuis que leurs gangs sont arrivés, 2026-12-09).
  if (EMBARGOED[PORTS[port]?.flag] && SHADY_PORTS.includes(port) && !KIND_LISTS.some(([, list]) => HOME[list].includes(port))) return 'ombre';
  if (HOME.hubs.includes(port)) return 'place';
  if (HOME.grade[port]) return 'choix';
  for (const [kind, list] of KIND_LISTS) if (HOME[list].includes(port)) return kind;
  return null;
}
// Version forte de l'avantage (ports les plus faibles sur le papier) : vals = [normale, forte].
export const bigPerk = (port) => HOME.big.includes(port);
export const perkVal = (vals, port) => vals[bigPerk(port) ? 1 : 0];
// Chez elle : le port d'attache d'une compagnie, et les ports gagnés chez Petruța la nuit du Trident (company.harbours,
// sim/trident/prizes.js), qui lui donnent aussi leur avantage. Seule exception à « un seul avantage par compagnie » (choix du
// propriétaire, 2026-12-26). Deux ports du même genre ne s'additionnent pas : ce qui vaut partout prend le plus fort des deux.
// L'été des « Drôles d'associés » (sim/trident/pairs.js), le port d'attache de l'associée aussi (company.guests) : son avantage
// seulement, pas le port fermé au plus grand concurrent d'une famille (ownHome, familyBlocked).
const ownHome = (company, port) => !!company && !company.bankrupt && (company.homePort === port || !!company.harbours?.includes(port));
export const isHome = (company, port) => ownHome(company, port) || (!!company?.guests?.includes(port) && !company.bankrupt);
const perkHomes = (company, kind) => (!company || company.bankrupt ? [] : [company.homePort, ...(company.harbours || []), ...(company.guests || [])].filter((p, i, all) => homeKind(p) === kind && all.indexOf(p) === i));
// Le port de cette compagnie qui donne cet avantage (le plus fort s'il y en a deux), ou null.
const perkHome = (company, kind) => { const list = perkHomes(company, kind); return list.find(bigPerk) ?? list[0] ?? null; };
const perkAt = (company, kind, port) => isHome(company, port) && homeKind(port) === kind;
// Gagner ce port n'ajouterait rien : un avantage qui vaut partout, que la compagnie a déjà d'un autre port, au moins aussi fort.
const EVERYWHERE = ['place', 'marins', 'oreille', 'hiver'];
export function perkTwice(company, port) {
  const kind = homeKind(port), others = perkHomes(company, kind).filter((p) => p !== port);
  return EVERYWHERE.includes(kind) && others.length > 0 && (!bigPerk(port) || others.some(bigPerk));
}
export const embargoedPort = (port) => !!EMBARGOED[PORTS[port]?.flag];
export const homeKind = (port) => (HOME.off ? null : portKind(port));
export const homeOf = (state, ship) => state?.companies?.[ship?.owner]?.homePort || null;
// Ce port est-il le port de l'ombre de cette compagnie ?
export const shadowHome = (company, port) => perkAt(company, 'ombre', port);
// Port d'hiver : la coque de classe glace offerte à chaque navire acheté (d'occasion ou neuf).
export function winterKit(company, ship) {
  if (!perkHome(company, 'hiver')) return;
  ship.equipment ??= [];
  if (!ship.equipment.includes('glace')) ship.equipment.push('glace');
}
// Port d'hiver : fret d'un contrat depuis ou vers un port d'hiver, × (1 + winterPay). Sans cumul avec la prime de fin
// de saison des navires de classe glace (contrat c.ice, déjà × ICE.iceContract) : la plus forte des deux.
export function winterPayK(company, c) {
  const home = perkHome(company, 'hiver');
  if (!home || !c || !(HOME.winter.includes(c.from) || HOME.winter.includes(c.to))) return 1;
  const k = 1 + perkVal(HOME.winterPay, home);
  return c.ice ? Math.max(1, k / ICE.iceContract) : k;
}
// Premier choix : bonus de revente (0,1…) d'une marchandise achetée à `port` par cette compagnie, 0 sinon.
export function gradeBonus(company, port, good) {
  return perkAt(company, 'choix', port) && HOME.grade[port].includes(good) ? perkVal(HOME.gradeBonus, port) : 0;
}
// La Mafia : papiers réécrits chez soi, sans trace ; leur prix × (1 ou 0,5). null si ce n'est pas chez soi.
export function mafiaPapers(company, port) {
  return perkAt(company, 'mafia', port) ? perkVal(HOME.mafiaPapers, port) : null;
}
// Nation de marins : vitesse d'apprentissage des équipages (× 1,25…).
export function seaLearnK(company) {
  const home = perkHome(company, 'marins');
  return home ? 1 + perkVal(HOME.seaLearn, home) : 1;
}
// L'oreille des villes : jours d'avance de cette compagnie sur les nouveaux appels d'offres (0 sinon).
export function tenderLead(company) {
  const home = perkHome(company, 'oreille');
  return home ? perkVal(HOME.tenderDays, home) : 0;
}
// Ville verte : la vertu d'une marchandise utile livrée depuis ou vers chez soi, × tant (1 sinon).
export function greenVirtueK(company, c) {
  return c ? Math.max(1, ...perkHomes(company, 'verte').filter((p) => c.from === p || c.to === p).map((p) => perkVal(HOME.greenVirtue, p))) : 1;
}
// Ville verte : part de l'impôt sur les bénéfices en moins selon la vertu (0 sinon), et le taux qui en résulte.
export function greenTaxCut(company) {
  if (!perkHome(company, 'verte')) return 0;
  const G = HOME.greenTax, v = company.virtue ?? company.reputation ?? 0;
  return Math.max(0, Math.min(1, (v - G.from) / (100 - G.from))) * G.cut;
}
export const taxRate = (company) => FLAGS[company.flag].tax * (1 - greenTaxCut(company));
// Impôt sur les bénéfices, prélevé le 1er sur le mois écoulé (game.monthly) et annoncé avant (Bureau, alertes) : le
// taux × le résultat du mois, rachats de compagnies mis à part (un achat, comme un navire, sinon un rachat effacerait
// l'impôt des années), moins les pertes des mois d'avant pas encore déduites (company.taxLoss). Un mois en perte ne
// paie rien et reporte sa perte (choix du propriétaire, 2026-12-10). Une cargaison achetée et pas encore vendue compte à
// son prix d'achat (core.bookNow, 2026-12-24) : l'impôt ne prend que sur la marge, le mois de la vente.
// `note` : un prélèvement à partir de ce montant est dit au joueur ; `warnDays` : jours d'avance de l'avertissement
// quand l'impôt estimé dépasse la trésorerie.
export const TAX = { note: 500000, warnDays: 7 };
export function taxDue(state, company) {
  const month = bookNow(state, company), result = bookTotal(month) - (month.rachats || 0) - (month.impots || 0) - (month.trident || 0);
  const carried = company.taxLoss || 0, rate = taxRate(company);
  const used = result > 0 ? Math.min(carried, result) : 0;
  return { result, carried, used, rate, tax: Math.max(0, result - used) * rate, carryAfter: carried - used + Math.max(0, -result) };
}
// Le 1er du mois qui vient (date du prochain prélèvement), en heures de jeu.
export function taxDay(state) {
  const d = dateOf(state.t);
  return state.t + (Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - d.getTime()) / 3600e3;
}
export const taxDateText = (state) => formatDate(taxDay(state)).replace(/^1 /, '1er ');
// Ville verte : années d'avance sur les navires électriques (0 sinon) : l'option plus tôt, gros navires compris, et la
// batterie de l'année + cette avance (sim/tech.js optionOpen, rangeDays ; gardée sur le navire, ship.elecAhead).
export const electricLead = (company) => (perkHome(company, 'verte') ? HOME.greenElectric : 0);
// Chantier national : le port d'attache où commander ses navires (null sinon), et tous les siens. Les chantiers : actions.yardsFor.
export const nationalYard = (company) => perkHome(company, 'chantier');
export const nationalYards = (company) => perkHomes(company, 'chantier');

// Remise sur les rachats (0 à 0,25) pour une compagnie chez elle sur une place financière.
export function takeoverDiscount(company) {
  if (!perkHome(company, 'place')) return 0;
  const t = standing(company).confidence;
  return HOME.takeoverMax * Math.max(0, Math.min(1, (t - HOME.takeoverFrom) / (100 - HOME.takeoverFrom)));
}

// ---------- Famille d'abord ----------
// Un contrat à la mesure du navire l'attend toujours au port d'attache (si ses cales conviennent aux
// marchandises du port) : créé dès qu'il s'y libère, réservé quelques jours, vers un port qu'il atteint d'une traite
// (`reach` : port → vrai, fourni par game.js avec actions.legInReach).
export function familyContract(state, ctx, rng, ship, reach) {
  const company = state.companies[ship.owner];
  if (ship.status !== 'port' || !perkAt(company, 'famille', ship.port) || ship.cargo || ship.dark || ship.busyWhat) return null;
  const T = SHIP_TYPES[ship.type];
  const fits = (c) => c.from === ship.port && c.takenBy === null && eco.holdFor(ship.type, c.good) && c.qty <= shipDwt(ship);
  if (state.contracts.some((c) => fits(c) && c.family && c.reservedFor === company.id && c.reservedUntil > state.t)) return null;
  for (let tries = 0; tries < 8; tries++) {
    const k = eco.makeContract(state, ctx, rng, ship.port, ship.type, { reach });
    if (!k || !fits(k)) continue;
    k.reservedFor = company.id;
    k.reservedUntil = state.t + HOME.familyDays * HOURS_PER_DAY;
    k.family = true;
    k.minRep = 0; k.clientRep = 0;
    state.contracts.push(k);
    return k;
  }
  return null;
}
// Le plus grand concurrent d'une compagnie « famille » ne trouve rien chez elle (ni contrat, ni démarchage).
// Renvoie la compagnie dont c'est le port familial, ou null.
export function familyBlocked(state, company, port) {
  if (!company || homeKind(port) !== 'famille') return null;
  for (const x of state.companies) {
    if (x !== company && ownHome(x, port) && state.familyRival?.[x.id] === company.id) return x;
  }
  return null;
}
// Achats de marchandises au port familial : 5 % moins cher.
export const familyDiscount = (company, port) => (perkAt(company, 'famille', port) ? HOME.familyDiscount : 0);

// ---------- Prêteur de l'ombre (pays sous embargo) ----------
// La banque du pays reste (chère) ; le prêteur de l'ombre est une autre voie, au choix : bon taux tant
// que la compagnie livre SHADOW_LENDER.quota colis discrets avant chaque échéance, sinon le taux de la
// banque jusqu'à ce qu'elle rattrape le quota. On revient à la banque quand on veut.
export function setLender(state, company, on) {
  if (!company) return { ok: false, msg: 'Compagnie introuvable.' };
  if (on && !embargoedPort(company.homePort)) return { ok: false, msg: 'Le prêteur de l\'ombre ne finance que les compagnies installées dans un pays sous embargo.' };
  if (on) company.lender ??= { due: state.t + SHADOW_LENDER.days * HOURS_PER_DAY, done: 0, good: true };
  else delete company.lender;
  return { ok: true };
}
export function lenderParcel(state, company, notes = null) {
  const L = company?.lender;
  if (!L) return;
  L.done++;
  if (!L.good && L.done >= SHADOW_LENDER.quota) {
    L.good = true;
    if (notes && company.human) notes.push({ kind: 'info', company: company.id, text: `Prêteur de l'ombre : colis livrés, votre taux redescend à ${Math.round(shadowRate(company) * 100)} % (selon vos étoiles ✮, sans regarder la confiance).` });
  }
}

// Une fois par jour : le plus grand concurrent de chaque compagnie « famille » et les échéances du prêteur de
// l'ombre (les contrats familiaux suivent, dans game.js : offerFamily).
export function homeDaily(state, ctx, rng, notes) {
  state.familyRival ??= {};
  const alive = state.companies.filter((c) => !c.bankrupt);
  for (const x of alive) {
    if (!perkHome(x, 'famille')) { delete state.familyRival[x.id]; continue; }
    let best = null, bw = -Infinity;
    for (const o of alive) { if (o === x) continue; const w = netWorth(state, o.id); if (w > bw) { bw = w; best = o; } }
    state.familyRival[x.id] = best ? best.id : null;
  }
  for (const c of alive) {
    if (!embargoedPort(c.homePort)) { delete c.lender; continue; }
    if (!c.lender && c.ai?.leaning === 'ombre') setLender(state, c, true); // l'IA de l'ombre choisit le prêteur
    const L = c.lender;
    if (!L || state.t < L.due) continue;
    const ok = L.done >= SHADOW_LENDER.quota;
    L.good = ok; L.done = 0; L.due = state.t + SHADOW_LENDER.days * HOURS_PER_DAY;
    if (c.human) {
      notes.push({ kind: 'info', company: c.id, text: ok
        ? `Prêteur de l'ombre : vos colis ont été livrés, votre taux reste bas. Prochaine échéance le ${formatDate(L.due, true)} (${SHADOW_LENDER.quota} colis).`
        : `Prêteur de l'ombre : pas assez de colis livrés. Votre taux remonte à celui de votre pavillon ; livrez ${SHADOW_LENDER.quota} colis discrets pour le faire redescendre (échéance le ${formatDate(L.due, true)}).` });
    }
  }
}

// ---------- Racheter une compagnie d'un pays sous embargo ----------
// Pour une compagnie basée sur une place financière ($) seulement : amende énorme, et elle est expulsée,
// son siège part au port de la compagnie rachetée (pays sous embargo). Les autres rachètent normalement.
export function embargoPenalty(buyer, target, price) {
  if (!buyer || !target || !embargoOn(PORTS[target.homePort]?.flag) || homeKind(buyer.homePort) !== 'place') return null; // embargo levé : pas d'amende
  return { fine: Math.max(HOME.embargoFineMin, Math.round((price * HOME.embargoFine) / 10000) * 10000), port: target.homePort };
}
