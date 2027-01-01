// Fonctions communes à toute la simulation : comptabilité, nouvelles, flotte.
import { PORTS, FLAGS } from '../data/ports.js';
import { SHIP_TYPES, SHIP_NAMES, SURVEY } from '../data/ships.js';
import { shipNamePool } from '../data/names.js';
import { HOURS_PER_DAY } from './util.js';
import { shipValue, aidOwed } from './economy.js';
import { depotWorth, depotStock } from '../data/depot.js';
import { loanCut, fullShadowCredit, freeShips, creditBonus, virtueTop } from './perks.js';
import { newCrewXp, pointsEarned } from './crew.js';
import { CREW_STAYS, boards, crewFor, crewNext, sameKind } from './crewmove.js';
import { imageShare } from './honours.js';
import { seedDefects, syncCondition } from './defects.js';

// Postes comptables (positif = recette, négatif = dépense).
export const BOOK_LABELS = {
  fret: 'Recettes de fret',
  negoce: 'Ventes de marchandises',
  achats: 'Achats de marchandises',
  stock: 'Stock de marchandises (variation)', // pas un mouvement d'argent : closeStock plus bas
  carburant: 'Carburant',
  equipage: 'Salaires d\'équipage',
  exploitation: 'Entretien et assurance',
  siege: 'Frais de grande flotte',
  ports: 'Ports, pilotes et canaux',
  reparations: 'Réparations',
  sinistres: 'Sinistres, amendes et indemnités',
  discret: 'Affaires discrètes',
  interets: 'Intérêts et frais de prêt',
  impots: 'Impôts',
  rachats: 'Rachats et ventes forcées', // ventes forcées : sim/forcedsale.js
  mers: 'Droit de la mer et caisses des chargeurs', // 0.053-0.054 seulement (mers retirées en 0.055) : les comptes d'une partie de ces versions
  entrepot: 'Entrepôt',
  actionnaires: 'Part des actionnaires',
  divers: 'Autres', // « Divers » est aussi une cale (« General cargo » en anglais)
  trident: 'Trident des Sept Mers', // prix et droits d'un port gagné (sim/trident/prizes.js) : ni impôt, ni promesse aux actionnaires
};
export const emptyBook = () => Object.fromEntries(Object.keys(BOOK_LABELS).map((k) => [k, 0]));
export const bookTotal = (b) => Object.values(b).reduce((s, v) => s + v, 0);
// La marchandise de négoce achetée et pas encore vendue vaut son prix d'achat dans tous les comptes de la compagnie (choix
// du propriétaire 2026-12-24 : « It doesn't make sense that your goods are not valued » ; depuis le 2026-12-21, la promesse
// aux actionnaires était seule à la compter). Ligne « stock » : de combien ce stock (tradeStock) a changé depuis le dernier
// 1er du mois (company.stockMark). Un achat ne change donc plus le résultat, une vente y met sa marge, une cargaison perdue
// son prix. Écrite à la clôture du mois (closeStock, game.monthly) ; d'ici là, le mois en cours et le total depuis le début
// se lisent par bookNow, avec la marchandise d'aujourd'hui, jamais company.month ou company.total nus.
const stockMove = (state, company) => tradeStock(state, company.id) - (company.stockMark || 0);
export const bookNow = (state, company, which = 'month') => ({ ...company[which], stock: (company[which].stock || 0) + stockMove(state, company) });
export function closeStock(state, company) {
  const move = stockMove(state, company);
  for (const b of [company.month, company.total]) b.stock = (b.stock || 0) + move;
  company.stockMark = (company.stockMark || 0) + move;
}
// Marchandise reçue sans achat aux comptes (la flotte d'une compagnie rachetée, sim/takeover.js : son prix va aux rachats) :
// comptée comme déjà là, elle ne fait que sa marge à la vente.
export function stockIn(company, amount) { company.stockMark = (company.stockMark || 0) + amount; }

// `ship` : le navire concerné, s'il y en a un (ses comptes à lui, pour le juger seul).
export function book(state, company, amount, category, ship = null) {
  company.cash += amount;
  company.month[category] = (company.month[category] || 0) + amount;
  company.total[category] = (company.total[category] || 0) + amount;
  if (ship) shipBook(state, ship, amount, category);
}

// ---------- Suivi de chaque navire (Bureau > Résultats > Par navire) ----------
// Recettes et dépenses par poste, emploi du temps, derniers voyages. Le suivi commence à
// l'achat ; pour un navire d'une ancienne sauvegarde, au premier jour suivi (`since`).
export const TRIPS_KEPT = 20;
export function shipTrack(state, ship) {
  return (ship.st ??= { since: state.t, book: {}, h: {}, trips: [], n: 0, nmL: 0, nmB: 0, late: 0, onTime: 0 });
}
// Ce qui reste dans la caisse d'un navire prêté pour acheter des marchandises (ship.lent.box, plus ou moins ce qu'il a gagné ; null : pas de caisse).
export const boxLeft = (ship) => (ship?.lent?.box ? ship.lent.box + bookTotal(ship.st?.book || {}) : null);
// Ce qu'un navire a rapporté depuis son achat (Bureau › Résultats › Par navire, et le conseil des conseillers) : le
// résultat de ses comptes, la marchandise de négoce encore à bord comptée à son prix d'achat (pas comme une perte avant
// la vente) ; par jour, et par an rapporté au prix payé (« Rentabilité » ; null sans prix connu ou avant un jour suivi).
export const shipStock = (ship) => (ship.cargo && !ship.cargo.contractId ? ship.cargo.cost || 0 : 0);
export function shipYield(state, ship) {
  const s = ship.st || { since: state.t, book: {} }, days = Math.max(0, (state.t - s.since) / HOURS_PER_DAY), stock = shipStock(ship);
  const result = bookTotal(s.book) + stock, perDay = days >= 1 ? result / days : null;
  return { days, stock, result, perDay, annual: ship.paid && perDay != null ? (perDay * 365) / ship.paid : null };
}
// Recette ou dépense d'un navire (sans mouvement de caisse : le fret facturé est encaissé plus tard).
export function shipBook(state, ship, amount, category) {
  if (amount >= 0) ship.earned += amount; else ship.spent -= amount;
  const b = shipTrack(state, ship).book;
  b[category] = (b[category] || 0) + amount;
}
// Le voyage en cours ou qui vient de finir (pour y inscrire la recette).
export function lastTrip(state, ship) {
  const tr = shipTrack(state, ship).trips;
  return tr.length ? tr[tr.length - 1] : null;
}
// Les cales sont prises : une marchandise, un contrat, ou une affaire noire. Une affaire noire est une cargaison comme une
// autre (choix du propriétaire, 2026-12-22) : ni vente ni désarmement du navire avec elle à bord, il navigue chargé.
export const hasCargo = (ship) => !!(ship.cargo || ship.dark);
// Emploi du temps, heure par heure.
const STOPPED = new Set(['réparation', 'installation', 'détention', 'retenue', 'saisie', 'confisqué', 'otages', 'recrutement', 'réarmement', 'inspection', 'refonte', 'papiers réécrits', 'soudure', 'convalescence', 'mission']);
export function activityOf(ship) {
  if (ship.status === 'laidup') return 'desarme';
  if (ship.hijacked || ship.seized) return 'immobile';
  if (ship.status === 'sea') return hasCargo(ship) ? 'charge' : 'lest';
  if (STOPPED.has(ship.busyWhat)) return 'immobile';
  if (ship.busyWhat === 'démarchage') return 'attente'; // à quai, sans cargaison, à chercher un chargeur
  if (ship.busyWhat || ship.plan || ship.pendingDelivery) return 'escale';
  return 'attente';
}

// Statistiques de sinistres (équilibrage) : cumul par cause.
export function costStat(state, key, amount) {
  const st = (state.stats ??= { incidents: {}, detentions: 0, inspections: 0, sinkings: 0, uninsured: 0 });
  (st.costs ??= {})[key] = (st.costs[key] || 0) + amount;
}

// opts.ev : identifiant de l'événement du monde (sim/events.js), pour les pastilles « En ce moment » et la une du
// Manifeste ; opts.topic : 'opp' (une opportunité, déjà dans sa colonne), 'ice' (un port qui gèle ou dégèle),
// 'season' (le grand gel ou dégel), 'end' (la fin d'un événement) ; opts.host : l'hôte du Trident (son image en une). Sans eux : une nouvelle ordinaire.
export function news(state, text, opts = {}) {
  const n = { t: state.t, text, company: opts.company ?? null, kind: opts.kind || 'info' };
  if (opts.ev) n.ev = opts.ev;
  if (opts.topic) n.topic = opts.topic;
  if (opts.host) n.host = opts.host;
  state.news.unshift(n);
  if (state.news.length > 160) state.news.length = 160;
}

// Un message à un joueur (rien pour les autres compagnies), que main.js montre : ui/notes.js, une notification par `kind`. tellPlayer :
// dans la liste du jour quand on l'a (`notes`), sinon avec la prochaine journée ; queueNote : toujours avec la prochaine journée (celui
// qu'on vise est peut-être en train de jouer).
export function tellPlayer(state, company, kind, text, notes, extra = {}) {
  if (company?.human && !company.bankrupt) (notes || (state.queuedNotes ??= [])).push({ kind, company: company.id, text, ...extra });
}
export function queueNote(state, company, kind, text, extra = {}) {
  if (!company?.human) return;
  (state.queuedNotes ??= []).push({ kind, company: company.id, text, ...extra });
}

// La chronique d'une compagnie : les grands moments que le reste de la sauvegarde ne garde pas jusqu'au bout (le journal
// n'a que 160 nouvelles, pastShips les 30 derniers départs). Seule « La une de la partie » la lit, à la fin (ui/chronicle.js) :
// elle ne change aucune règle. Entrées { t, k, … } : 'ship' premier navire, 'sunk' naufrage, 'best' plus beau voyage
// (une seule, remplacée), 'level' nouveau bureau, 'bid' offre de rachat repoussée. CHRON_KEPT au plus : la plus ancienne
// part, sauf le premier navire.
export const CHRON_KEPT = 40;
export function chron(state, company, k, data = {}) {
  const L = company?.chron;
  if (!L) return;
  if (k === 'best') { const i = L.findIndex((e) => e.k === 'best'); if (i >= 0) L.splice(i, 1); }
  L.push({ t: state.t, k, ...data });
  if (L.length > CHRON_KEPT) L.splice(L.findIndex((e) => e.k !== 'ship'), 1);
}

export const companyOf = (state, ship) => state.companies[ship.owner];
export const companyName = (state, id) => state.companies[id]?.name ?? '?';
export const shipsOf = (state, companyId) => state.ships.filter((s) => s.owner === companyId);
// Les navires à elle : un navire prêté pour l'été (ship.lent, sim/trident/lent.js) travaille comme les autres, mais ne compte ni dans la
// flotte, ni dans ses frais, ni dans une vente.
export const ownShips = (state, companyId) => shipsOf(state, companyId).filter((s) => !s.lent);
// Concurrents encore en lice (ni la compagnie elle-même, ni les faillites).
export const activeCompanies = (state) => state.companies.filter((c) => !c.bankrupt); // celles qui jouent encore
export const rivalsOf = (state, companyId) => state.companies.filter((c) => c.id !== companyId && !c.bankrupt);
// Niveau de bureau acquis (0 à 4) : rachats, victoire de la réputation, pression de la banque.
export const levelOf = (company) => company.level ?? 0;
export const shipById = (state, id) => state.ships.find((s) => s.id === id);
export const contractById = (state, id) => state.contracts.find((c) => c.id === id);
export const portName = (p) => PORTS[p]?.name || p;

// Un navire « disponible » : à quai, pas occupé, sans départ programmé.
export function isIdle(ship) {
  return ship.status === 'port' && !ship.busyWhat && !ship.plan;
}

// ---------- Frais de grande flotte (choix du propriétaire 2026-12-20 : « Frais de grande flotte sounds better ») ----------
// Choix du propriétaire (2026-12-08 : « au-delà de 20 navires, c'est un cauchemar pour un joueur »). Jusqu'à FLEET.free
// navires, rien. Chaque navire au-delà coûte FLEET.step de plus par mois que le précédent : 250 k$ pour le 13e, 500 k$
// pour le 14e… (15 navires : 1,5 M$ par mois ; 18 : 5,25 ; 20 : 9). Tous les navires de la compagnie comptent, désarmés
// compris ; pas les commandes au chantier. Prélevés chaque jour (game.js), poste « Frais de grande flotte ».
export const FLEET = { free: 12, step: 250000 };
// Navires sans frais de grande flotte d'une compagnie : FLEET.free, plus PERKS.freeShips pour le détenteur du record « L'Armada » (sim/perks.js).
export const fleetFree = (state, cid) => FLEET.free + freeShips(state, cid);
export const fleetStep = (n, free = FLEET.free) => FLEET.step * Math.max(0, n - free); // ce que coûte par mois le n-ième navire
export const fleetOverhead = (n, free = FLEET.free) => { const k = Math.max(0, n - free); return FLEET.step * k * (k + 1) / 2; }; // par mois, pour n navires

export function fleetValue(state, companyId) {
  return shipsOf(state, companyId).reduce((s, sh) => s + shipValue(state, sh) - aidOwed(state, sh), 0); // aide du pavillon encore due : une dette
}
export function cargoValue(state, companyId) {
  return shipsOf(state, companyId).reduce((s, sh) => s + (sh.cargo && sh.cargo.cost ? sh.cargo.cost : 0), 0);
}
// La marchandise de négoce achetée et pas encore vendue, à son prix d'achat : en cale (une cargaison de contrat n'a pas
// de prix d'achat) et à l'entrepôt. Tous les comptes de la compagnie la comptent (closeStock, plus haut).
export const tradeStock = (state, companyId) => cargoValue(state, companyId) + depotStock(state.companies[companyId]);
export function ordersValue(state, companyId) {
  return state.orders.filter((o) => o.owner === companyId).reduce((s, o) => s + o.paid, 0);
}
// Paiements à encaisser et créances à venir.
export function pendingValue(state, companyId) {
  let v = 0;
  for (const p of state.payments || []) if (p.company === companyId) v += p.pay * (1 - p.penalty);
  for (const r of state.receivables || []) if (r.company === companyId) v += r.amount;
  return v;
}
// Ce que possède la compagnie : trésorerie, flotte, cargaisons, entrepôt, commandes et créances, moins ses dettes. Les
// prêteurs et les niveaux du bureau ne regardent que cela.
export function assetWorth(state, companyId) {
  const c = state.companies[companyId];
  return c.cash + fleetValue(state, companyId) + cargoValue(state, companyId) + depotWorth(c) + ordersValue(state, companyId) + pendingValue(state, companyId) + lentOut(c) - c.debt - cargoLoans(state, companyId);
}
// L'argent prêté aux gangs (« Le prêt », sim/mafia.js), encore dû : il reste à l'actif jusqu'au remboursement.
export const lentOut = (c) => (c?.mafiaLoans || []).reduce((a, L) => a + L.amount, 0);
// Valeur de la compagnie = ses actifs + son image (choix du propriétaire 2026-12-09 : « image also has value ») : chaque
// distinction tenue (haut fait, record, méfait) en ajoute une part, de plus en plus grosse (imageShare, sim/honours.js).
// C'est elle que lisent le classement et les rachats (règle de taille et prix).
export const imageValue = (state, c, assets = assetWorth(state, c.id)) => Math.max(0, assets) * imageShare(state, c);
export function netWorth(state, companyId) {
  const a = assetWorth(state, companyId);
  return a + imageValue(state, state.companies[companyId], a);
}
// Frais de prêt court d'un prêt sur cargaison (choix du propriétaire 2026-12-24 : « what if the loan companies had a % fee for
// each loan bigger for shorter loans? ») : `share` du prêt, de moins en moins chaque jour, plus rien au bout de `days` jours
// (4 %, un point de moins tous les 5 jours). loan.fee : la part prévue à la signature ; un prêt d'avant la règle n'en a pas.
export const LOAN_FEE = { share: 0.04, days: 20 };
const loanDays = (loan, t) => Math.max(1, (t - loan.t0) / HOURS_PER_DAY); // un jour au moins
export const loanFeeAt = (loan, t) => loan.amount * (loan.fee || 0) * Math.max(0, 1 - loanDays(loan, t) / LOAN_FEE.days);
export const loanInterestAt = (loan, t) => (loan.amount * loan.rate * loanDays(loan, t)) / 365; // intérêts simples, au jour
// Ce qui est dû à l'instant t : le prêt, ses intérêts et ses frais de prêt court.
export const loanOwedAt = (loan, t) => loan.amount + loanInterestAt(loan, t) + loanFeeAt(loan, t);
// Ce que la compagnie doit sur ses cargaisons.
export function cargoLoans(state, companyId) {
  let v = 0;
  for (const s of state.ships) if (s.owner === companyId && s.cargo?.loan) v += loanOwedAt(s.cargo.loan, state.t);
  return v;
}
// La caisse, une fois rendues les dettes : prêt de la banque et prêts sur cargaison.
export const netCash = (state, c) => c.cash - c.debt - cargoLoans(state, c.id);

// Part de la valeur de la flotte que prête la banque : celle du pacte des actionnaires (sim/pact.js, choix du propriétaire
// 2026-12-19), BANK.lend avant la première réunion d'une partie d'avant le pacte. Le prêteur de l'ombre (pays sous
// embargo, sim/home.js) ignore le pacte : il prête toujours BANK.lend.
export const bankShare = (company) => (company.lender || company.pact?.bank == null ? BANK.lend : company.pact.bank);
// Liste noire : la banque de l'ombre prête sa part de la flotte, pacte ou non (choix du propriétaire 2026-12-20 : « make it
// 40% and this perk will raise it to 60% ») ; le détenteur du méfait « Ennemi public numéro un » a la part pleine (sim/perks.js).
// Le haut fait « Sans tache » ajoute sa part au-dessus, pacte ou non (sim/perks.js creditBonus).
export const SHADOW_BANK = { credit: 0.4, full: 0.6 };
const lenderShare = (state, company) => (company.blacklisted ? (fullShadowCredit(state, company.id) ? SHADOW_BANK.full : SHADOW_BANK.credit) : bankShare(company));
export const creditShare = (state, company) => lenderShare(state, company) + creditBonus(company);
// fleet : la valeur de flotte à prendre (0 pour une compagnie sans navire, isEmpty).
export function creditLimit(state, company, fleet = fleetValue(state, company.id)) {
  return Math.max(0, creditShare(state, company) * fleet + standing(company).confidence * 25000); // les banques regardent la confiance
}
// Ce qu'une compagnie peut encore emprunter, à la banque comme aux prêteurs de cargaisons : un seul plafond pour les deux
// (choix du propriétaire 2026-12-24 : « If your shareholders limit your financing, why are you still able to get credits to
// buy goods instead of the rest? »). Avant, les prêts sur cargaison avaient le leur (la moitié des actifs), en plus.
export const creditRoom = (state, company) => Math.max(0, creditLimit(state, company) - (company.debt || 0) - cargoLoans(state, company.id));
// Sans navire ni navire commandé au chantier (game.checkEmpty) : sa dette au-delà de sa limite de crédit, une compagnie
// a BANK.emptyDays jours pour s'en sortir, sinon c'est la faillite (choix du propriétaire, 2026-12-20).
export const isEmpty = (state, company) => !state.ships.some((s) => s.owner === company.id) && !state.orders.some((o) => o.owner === company.id);
// Découvert et banque (game.checkBank, choix du propriétaire 2026-12-04) : le jeu s'arrête quand la trésorerie passe
// sous `lowCash` pendant que le temps tourne ; le banquier prévient à `warn` de découvert ; au-delà de la limite
// (`limit` + `limitFleet` × valeur de la flotte), il tire d'abord sur la ligne de crédit libre, puis laisse `noticeDays`
// jours au joueur avant de saisir un navire (les concurrents : saisie immédiate, comme avant).
// emptyDays : sans navire ni commande et la dette au-delà de la limite de crédit, les jours avant la faillite (game.checkEmpty).
export const BANK = { lowCash: 100000, warn: 300000, limit: 300000, limitFleet: 0.1, noticeDays: 14, lend: 0.6, emptyDays: 30, overdraft: 0.2, near: 0.85, dear: 0.03 }; // lend : part de la flotte prêtée hors pacte (bankShare) ; overdraft : intérêts d'un découvert, par an ; near : part du plafond de crédit à partir de laquelle l'écran prévient (Alertes, barre du haut) et le prêt coûte `dear` de plus (loanRate)
export const seizureLimit = (state, company) => BANK.limit + BANK.limitFleet * fleetValue(state, company.id);
// Pays sous embargo : pas de banque, un prêteur de l'ombre (sim/home.js tient son quota de colis). La banque de l'ombre de
// la liste noire (sim/shadow.js) prête au même taux. Choix du propriétaire 2026-12-19 : « Put it at 8% for the shadow bank.
// 35% is stupid », « it shouldnt be subject to trust (rather improve with the silver stars of the city) », puis « Let's put
// the median at 8,5. So it should start at 10, then 9, then 8 then 7 ») : rate jusqu'à ✮`from`, `star` de moins par étoile
// de la Mafia au-dessus (✮1 10 %, ✮2 9 %, ✮3 8 %, ✮4 7 %), ni confiance ni surcoût de liste noire.
export const SHADOW_LENDER = { rate: 0.1, star: 0.01, from: 1, quota: 2, days: 180 };
// L'étoile que lit l'ombre : celle du gang de votre ville ; sans gang chez vous (liste noire hors d'un pays sous embargo),
// votre meilleure étoile, toutes villes confondues (company.mafia, sim/mafia.js ; une ville où l'on n'a rien fait compte ✮0,
// sous `from` de toute façon).
export function shadowStar(company) {
  const S = company.mafia || {}, own = S[company.homePort]?.lv;
  if (own != null || company.lender) return own || 0;
  return Math.max(0, ...Object.values(S).map((e) => e?.lv || 0));
}
// Le taux de l'ombre, quand c'est elle qui prête (liste noire, ou prêteur de l'ombre au quota tenu) ; null sinon.
export const shadowRateAt = (star) => SHADOW_LENDER.rate - SHADOW_LENDER.star * Math.max(0, star - SHADOW_LENDER.from);
export function shadowRate(company) {
  if (!company.blacklisted && !company.lender?.good) return null;
  return shadowRateAt(shadowStar(company));
}
export function interestRate(company) {
  // La banque : le taux du pays, plus jusqu'à 6 points selon la confiance (un prêteur de l'ombre au quota manqué aussi).
  const rate = shadowRate(company) ?? FLAGS[company.flag].rate + ((100 - standing(company).confidence) / 100) * 0.06;
  return Math.max(0.01, rate - loanCut(company)); // haut fait « Le Juste » : 2 points de moins (sim/perks.js)
}
// Une dette lourde coûte plus cher (choix du propriétaire, 2026-12-29, « heavy debt costs more ») : BANK.dear de plus sur tout le prêt
// de la banque tant que ce qu'on doit, prêts sur cargaison compris, dépasse BANK.near du plafond. Pour toutes les compagnies et tous les
// prêteurs, celui de l'ombre compris. heavyFrom : la dette bancaire à partir de laquelle ça commence.
export const heavyFrom = (state, company) => creditLimit(state, company) * BANK.near - cargoLoans(state, company.id);
export const heavyDebt = (state, company, debt = company.debt || 0) => debt > heavyFrom(state, company);
// Le taux du prêt, pour la dette d'aujourd'hui ou une autre (ce qu'on s'apprête à devoir). interestRate : le taux de base, sans ce surcoût.
export const loanRate = (state, company, debt = company.debt || 0) => interestRate(company) + (heavyDebt(state, company, debt) ? BANK.dear : 0);
// La caisse est vide : sous zéro, ou le crédit libre paie depuis (sim/loan.js coverCash) et elle n'est pas remontée à BANK.lowCash. Lu par les conseillers.
export const dry = (company) => company.cash < 0 || !!company.creditOn;
// Ce que coûterait par an d'emprunter `more` de plus, le surcoût sur la dette déjà là compris : une fonction, pour peser une liste de navires.
export function borrowCost(state, company) {
  const base = interestRate(company), from = heavyFrom(state, company), owed = company.debt || 0;
  const year = (debt) => debt * (base + (debt > from ? BANK.dear : 0));
  return (more) => (more > 0 ? year(owed + more) - year(owed) : 0);
}
// Infamie (affaires noires, sim/dark.js) : une tache définitive qui abaisse le plafond de réputation.
// Réputation = la plus basse de deux notes, pour qu'on ne puisse pas n'en pousser qu'une
// (champs confidence et virtue ; company.mafia porte les étoiles des gangs, port par port, voir mafia.js) :
//  - la confiance : on peut compter sur vous (livraisons à l'heure, contrats tenus, cargaisons
//    intactes ; retards, détentions, naufrages, rançons la font baisser) ;
//  - la vertu : le bien commun (aide d'urgence, dénonciations, conduite propre ; marées noires,
//    contrebande, affaires noires, coups bas la font baisser).
// L'économie ne regarde que la confiance (contrats, chargeurs, crédit, prêts sur cargaison, démarchage,
// litiges, prix de rachat) ; la vertu, c'est l'image dans la presse : la réputation (le minimum des deux)
// compte pour la victoire « La plus respectée ». Plafond : 95 pour la conduite ordinaire, un point de
// plus par haut fait (cinq au plus) ; l'infamie (affaires noires) abaisse pour toujours les deux.
export const REP_BASE_CAP = 95;
// Conduite propre : la vertu monte doucement chaque mois sans geste gris ou noir ni marée noire
// depuis cleanDays jours (gain mensuel × (1 − vertu / 110)). On oublie : sous forgiveTo, elle
// remonte d'elle-même vers forgiveTo, même sans conduite propre (forgiveMonthly × l'écart relatif).
// Sans cet oubli, les compagnies qui prennent des risques (embargo, colis, coups bas) tombaient
// vers 20 de réputation pour toujours, perdaient contrats et crédit et se faisaient racheter.
export const STANDING = { cleanMonthly: 2.5, cleanDays: 180, forgiveTo: 50, forgiveMonthly: 4 };
// Petites sources de vertu (et de confiance), toutes dégressives près du haut (× (1 − note / 110)) :
//  useful      : contrat livré à l'heure de céréales, café et cacao, fruits et viandes ou bois ;
//  opportunity : affaire en or ou appel d'offres servi, marchandise ni fossile ni polluante ;
//  tenderTrust : appel d'offres servi (confiance, quelle que soit la marchandise) ;
//  repeat      : livraisons répétées (choix du propriétaire, 2026-12-05) : la 1re livraison d'une compagnie à un appel
//                d'offres (ou d'une marchandise à un appel d'aide) rapporte le bonus entier, chaque suivante repeat × la
//                précédente (100 %, 40 %, 16 %…) ; sinon découper la livraison en petits lots multipliait le bonus.
//  slow        : allure économique, payée à l'arrivée, chaque mille compté à l'allure où il a été fait : entier sous slowFull × la
//                vitesse de service, rien au-dessus de slowStart, et proportionnel aux jours de mer jusqu'à slowDays.
//  oil         : perte à chaque départ chargé de pétrole (contrat ou négoce, une fois par cargaison), × (oilFloor + vertu / 100) : elle mord
//                tant que l'image est bonne, moins quand on est déjà connu comme transporteur de pétrole.
export const VIRTUE_SOURCES = { useful: 0.8, opportunity: 2, tenderTrust: 1.5, tenderNeed: 1, repeat: 0.4, slow: 1.2, slowStart: 0.95, slowFull: 0.75, slowDays: 10, oil: 1, oilFloor: 0.2 };
// Part du bonus pour une livraison répétée : n = livraisons déjà faites (0 → 100 %, 1 → 40 %, 2 → 16 %…).
export const repeatShare = (n) => VIRTUE_SOURCES.repeat ** (n || 0);
export const oilVirtueLoss = (company) => VIRTUE_SOURCES.oil * (VIRTUE_SOURCES.oilFloor + Math.min(100, standing(company).virtue) / 100);
export const deedBonus = (company) => Math.min(5, Object.keys(company.hon?.deeds || {}).length);
// L'infamie (affaires noires) abaisse pour toujours les deux plafonds : c'est le prix des affaires noires.
// « Mers propres » (sim/perks.js virtueTop) : la vertu monte jusqu'à PERKS.virtueCap, quel que soit le nombre de hauts faits ;
// au-dessus de 100 elle ne rapporte rien de plus (chaque effet de la vertu s'arrête à 100), elle amortit seulement ses pertes
// (la réputation est le plus bas des deux notes).
export const trustCap = (company) => Math.min(100 - Math.min(80, company.infamy || 0), REP_BASE_CAP + deedBonus(company));
export const virtueCap = (company) => Math.min((virtueTop(company) || 100) - Math.min(80, company.infamy || 0), virtueTop(company) || REP_BASE_CAP + deedBonus(company));
export const repCap = (company) => Math.min(trustCap(company), virtueCap(company));
// Infamie publique + dossier secret (sim/shadow.js) : la ligne de la liste noire se juge sur le total.
export const infamyTotal = (company) => (company?.infamy || 0) + (company?.secretInfamy || 0);
// Anciennes sauvegardes : les deux notes partent de la réputation d'alors.
export function standing(company) {
  company.confidence ??= company.reputation ?? 50;
  company.virtue ??= company.reputation ?? 50;
  return company;
}
function syncReputation(company) {
  company.confidence = Math.max(0, Math.min(trustCap(company), company.confidence));
  company.virtue = Math.max(0, Math.min(virtueCap(company), company.virtue));
  company.reputation = Math.min(company.confidence, company.virtue);
}
// Bilan du mois : chaque variation (après plafonds) est notée par cause, pour le résumé mensuel.
// Lente dérive (conduite propre, oubli, retour de la confiance vers sa cible) : pas de son ni de chiffre à
// chaque pas. Une livraison à l'heure qui ramène la confiance vers une cible plus basse ne sonne pas comme une faute.
export const ON_TIME = 'livraisons à l\'heure', BACK_TO_TARGET = 'retour vers votre cible';
export const STANDING_DRIFT = new Set(['conduite propre', 'on oublie', BACK_TO_TARGET]);
function logStanding(company, key, src, applied) {
  if (!src || Math.abs(applied) < 1e-6) return;
  const L = (company.standingMonth ??= { confidence: {}, virtue: {} });
  (L[key] ??= {})[src] = (L[key][src] || 0) + applied;
  if (key === 'virtue' && company.trustQ) (company.trustQ.vBy ??= {})[src] = (company.trustQ.vBy[src] || 0) + applied; // rapport du trimestre
  // Chez un joueur, par cause depuis la dernière image : la barre du haut montre aussitôt un événement ponctuel (chiffre,
  // cause et son), même pour moins d'un point (ex. pétrole : −0,7 vertu au départ) ; la lente dérive, à chaque point.
  if (company.human) {
    const P = ((company.standingPings ??= {})[key] ??= {});
    P[src] = (P[src] || 0) + applied;
  }
}
export function changeTrust(company, delta, src) {
  standing(company);
  const b = company.confidence;
  company.confidence += delta;
  syncReputation(company);
  logStanding(company, 'confidence', src, company.confidence - b);
  // Toute perte de confiance due à votre service compte comme un faux pas, pesé par sa gravité (un retard ≈ 1).
  if (company.rel && !NOT_SLIPS.has(src) && company.confidence - b < -0.01) company.rel.s += Math.min(TRUST.maxSlip, (b - company.confidence) / TRUST.slip);
}

// Confiance face aux concurrents (choix du propriétaire, 2026-11-28) : les chargeurs comparent votre fiabilité à
// celle du marché. Chaque livraison à l'heure rapproche la confiance d'une cible (step × l'écart) :
//   cible = base + rivals × (votre fiabilité − celle du marché) + bonus (flotte récente, contrats d'avenir…),
// bornée entre floor et le plafond. Fiabilité = 1 − faux pas / livraisons ; faux pas = pertes de confiance / slip,
// maxSlip au plus pour un même coup dur (un naufrage ne vaut pas six retards) ; les deux s'effacent de (1 − memory)
// chaque mois (les chargeurs se souviennent d'environ dix mois). Petit historique, jugement prudent : l'écart au
// marché est pesé par d / (d + prior), comme si vous aviez aussi prior livraisons dans la moyenne. Sans cela, un
// seul retard faisait chuter de 15 points la cible d'une compagnie de deux navires (règle 3 : les petites flottes
// doivent rester viables). Avant cette règle, chaque livraison à l'heure ajoutait +1,5 : les gains grandissaient
// avec la flotte et toute compagnie honnête touchait 95 en un an et demi.
// La cible peut dépasser le plafond de overshoot points (choix du propriétaire, 2026-11-28) : la confiance s'arrête au
// plafond, mais elle l'atteint vraiment. Bornée au plafond, elle n'en approchait qu'à l'infini (2,5 % de l'écart par
// livraison, et les faux pas ordinaires la tenaient environ 4 points en dessous) : 100 restait hors d'atteinte.
// Toutes les compagnies commencent à la même confiance (choix du propriétaire, 2026-12-22 : « Everyone starts at 50 ») :
// elle se gagne, elle ne vient plus du pavillon. La vertu de départ, elle, garde la qualité du registre.
export const START_TRUST = 50;
export const startVirtue = (flag) => Math.round(FLAGS[flag].rating * 0.5 + 25);
// La confiance vise une cible (sim/trust.js) : base, plus rivals × l'écart de fiabilité avec le marché (adouci tant qu'il y a peu de
// livraisons : prior), plus deed par haut fait ; jamais sous floor, ni plus de overshoot points au-dessus du plafond. Une livraison à
// l'heure en rapproche d'une part step. Une perte de slip points compte comme un faux pas, maxSlip au plus ; memory : ce que les
// chargeurs en gardent d'un mois à l'autre.
export const TRUST = { base: 82, rivals: 300, step: 0.025, slip: 2.5, maxSlip: 3, memory: 0.9, prior: 20, floor: 20, overshoot: 5, deed: 3, answer: 10 };
// answer : « Semer le doute » (sim/warroom.js) prend des points de confiance d'un coup ; ce nombre de livraisons à l'heure les rend
// (choix du propriétaire, 2026-12-25 ; sowDoubt). Avant, ils ne revenaient qu'au pas ordinaire (step) : aux 48 parties du
// 2026-12-25, quatre à cinq mois par doute, et 13 des 16 compagnies arrivées à 100 n'ont jamais fini leurs six mois.
// Pertes qui ne disent rien de votre service : le retour vers la cible, un rachat, un changement de pavillon.
const NOT_SLIPS = new Set([ON_TIME, BACK_TO_TARGET, 'rachat', 'changement de pavillon', 'promesse rompue', 'QG stratégique', 'doute semé', 'Trident des Sept Mers']); // une promesse aux actionnaires, un coup du QG stratégique ne sont pas un service
// « Semer le doute » (sim/warroom.js) : la confiance prise revient en TRUST.answer livraisons à l'heure, en plus du pas ordinaire
// (TRUST.answer, choix du propriétaire, 2026-12-25). company.rumor : { left, each }, les points à rendre et ceux de chaque livraison. Un
// deuxième doute s'ajoute à ce qui reste du premier, et le tout revient dans le même nombre de livraisons.
export function sowDoubt(company, points) {
  const was = standing(company).confidence;
  changeTrust(company, -points, 'doute semé');
  const left = (company.rumor?.left || 0) + was - company.confidence;
  company.rumor = left > 0 ? { left, each: left / TRUST.answer } : null;
}
// Une livraison à l'heure (trust.js onTimeTrust) : sa part de la confiance prise revient.
export function answerDoubt(company) {
  const R = company.rumor;
  if (!R) return;
  const back = Math.min(R.left, R.each);
  changeTrust(company, back, 'doute démenti');
  R.left -= back;
  if (R.left < 0.01 || company.confidence >= trustCap(company)) company.rumor = null; // au plafond, il ne reste rien à rendre
}
// Les livraisons à l'heure qui restent avant que tout soit rendu (0 : aucun doute en cours).
export const doubtLeft = (company) => (company?.rumor ? Math.max(1, Math.ceil(company.rumor.left / company.rumor.each - 1e-6)) : 0);
// Gains dégressifs : de moins en moins près du haut.
export const earnTrust = (company, base, src) => changeTrust(company, base * (1 - standing(company).confidence / 110), src);
export const earnVirtue = (company, base, src) => changeVirtue(company, base * (1 - standing(company).virtue / 110), src);
// Allure économique : part du bonus (0..1) pour une vitesse donnée. Un voyage se compte mille par mille (choix du propriétaire, 2027-01-01 ;
// avant, seule la vitesse à l'arrivée comptait) : S = { nm, eco, h }, milles faits, les mêmes × leur part, heures de mer à l'allure ordonnée
// (voyage.slow, sim/game.js) ; slowGain : sa vertu à l'arrivée ; slowVirtue : celle d'un voyage fait d'une seule allure.
export function slowShare(speed, serviceSpeed) {
  const V = VIRTUE_SOURCES, r = speed / serviceSpeed;
  return Math.max(0, Math.min(1, (V.slowStart - r) / (V.slowStart - V.slowFull)));
}
export const slowMiles = (S, nm, speed, serviceSpeed) => ({ nm: (S?.nm || 0) + nm, eco: (S?.eco || 0) + nm * slowShare(speed, serviceSpeed), h: (S?.h || 0) + nm / speed });
export const slowGain = (company, S) => (S?.nm ? VIRTUE_SOURCES.slow * (S.eco / S.nm) * Math.min(1, S.h / (24 * VIRTUE_SOURCES.slowDays)) * (1 - standing(company).virtue / 110) : 0);
export const slowVirtue = (company, speed, serviceSpeed, seaDays) => slowGain(company, slowMiles(null, seaDays * 24 * speed, speed, serviceSpeed));
export function changeVirtue(company, delta, src) {
  standing(company);
  const b = company.virtue;
  company.virtue += delta;
  syncReputation(company);
  logStanding(company, 'virtue', src, company.virtue - b);
}
// Les deux à la fois : hauts faits (le plafond monte), plafond à réappliquer (0).
export function changeReputation(company, delta, src) {
  standing(company);
  const b1 = company.confidence, b2 = company.virtue;
  company.confidence += delta; company.virtue += delta;
  syncReputation(company);
  logStanding(company, 'confidence', src, company.confidence - b1);
  logStanding(company, 'virtue', src, company.virtue - b2);
}
// Laquelle des deux retient la réputation (pour l'expliquer au joueur).
export const repLimit = (company) => (standing(company).virtue < company.confidence ? 'virtue' : company.confidence < company.virtue ? 'trust' : null);

// Un nom libre : porté par aucun navire ni aucune annonce du courtier (ni le navire mis aux enchères), dans la
// langue du pavillon `flag` (armateur, ou port de l'annonce) ; sinon un nom français, puis un nom numéroté.
export function pickShipName(state, rng, flag = null) {
  const used = new Set([...state.ships.map((s) => s.name), ...(state.used || []).map((l) => l.name), state.auction?.name]);
  for (const pool of [shipNamePool(flag), SHIP_NAMES]) {
    const free = pool.filter((n) => !used.has(n));
    if (free.length) return rng.pick(free);
  }
  for (let i = 0; i < 20; i++) { const n = `${rng.pick(SHIP_NAMES)} ${rng.int(2, 9)}`; if (!used.has(n)) return n; }
  return `${rng.pick(SHIP_NAMES)} ${state.nextId}`;
}
// Deux navires d'une même flotte ne portent pas le même nom (un navire renommé, puis une annonce achetée) : « II », « III »…
export function fleetName(state, owner, name, self = null) {
  const mine = new Set(state.ships.filter((s) => s.owner === owner && s.id !== self).map((s) => s.name));
  if (!mine.has(name)) return name;
  for (const k of ['II', 'III', 'IV', 'V', 'VI']) if (!mine.has(`${name} ${k}`)) return `${name} ${k}`;
  return `${name} ${state.nextId}`;
}

// Visite du chantier (sim/survey.js) : la prochaine échéance du calendrier (tous les SURVEY.every ans depuis la
// construction), au plus tôt dans graceDays jours.
export function firstSurveyDue(t, builtT, graceDays = 0) {
  const Y = 365 * HOURS_PER_DAY, step = SURVEY.every * Y;
  const mark = builtT + Math.max(1, Math.ceil((t - builtT) / step - 1e-6)) * step;
  return Math.round(Math.max(mark, t + graceDays * HOURS_PER_DAY));
}

// grace : délai minimal avant la première visite du chantier (navire d'occasion, navire de départ).
export function createShip(state, rng, owner, typeId, { port, age = 0, condition = 100, name, grace = 0, seed = null, look = 0, paint = null } = {}) {
  const T = SHIP_TYPES[typeId];
  const first = !state.ships.some((s) => s.owner === owner) && !state.companies[owner]?.pastShips?.length; // le tout premier navire
  const builtT = Math.round(state.t - age * 365 * HOURS_PER_DAY);
  const ship = {
    id: state.nextId++, owner, type: typeId, name: name ? fleetName(state, owner, name) : pickShipName(state, rng, state.companies[owner]?.flag),
    builtT, condition,
    fuel: Math.round(T.tank * 0.4), status: 'port', port,
    busyUntil: 0, busyWhat: null, voyage: null, cargo: null, plan: null, pendingDelivery: null,
    earned: 0, spent: 0, log: [], boughtT: state.t, paid: null,
    look, // allure (data/ships.js SHIP_LOOKS) : son dessin parmi ceux du modèle, sans effet sur le jeu
    paint, // couleurs de son chantier (data/paints.js, « busan2 »), null : la livrée du modèle ; sans effet sur le jeu
    yardK: 1, aid: 0, // navire neuf : coefficient de cote de son chantier, aide du pavillon (economy.aidOwed)
    gen: 0, opts: [], elecAhead: 0, freeOpt: null, wearK: 1, warrantyUntil: 0, // course technologique (sim/tech.js) : génération, options, avance de la batterie (ville verte), option offerte par le chantier, usure (Rotterdam), garantie
    orders: null, captainLimits: null, // ordres permanents (sim/orders.js) : ligne régulière ou capitaine à la barre
    lotBuy: null, // lot soldé à acheter à l'arrivée (sim/trade.js)
    stop: null, // escale pour le défi, avant de reprendre sa route (sim/trident/stop.js)
    errand: null, gift: null, lent: null, via: null, // course pour le défi de l'été ({ k, port }, sim/trident/acts.js) ; l'hôte du Trident qui l'a offert
    surveyDue: firstSurveyDue(state.t, builtT, grace), fakeCert: null, // visite du chantier (sim/survey.js), certificat de complaisance
    aiRetire: null, // IA : commande du navire neuf qui le remplace (vendu à sa livraison, sim/ai.js)
    aiLate: null, // IA : tirage du raté de renouvellement (null : pas encore ; 0 : à l'heure ; sinon remplacé à partir de cette date)
    guardsNext: false, // gardes armés cochés pour le prochain départ (sim/piracy.js GUARDS)
    hurricane: null, // choix gardé devant un ouragan, 'avoid' ou 'cross' (fiche → Équipage, sim/hurricanes.js) ; null : il demande
    papers: null, // papiers réécrits (sim/shady.js) : ancien marquage caché, que les inspecteurs peuvent remonter
    viktor: null, // ce que Viktor Grom a dit de ses prochains voyages, par port d'arrivée (sim/viktorcall.js, sim/fate.js)
    fogg: null, // œuf de Pâques du capitaine « Fogg » : le pari du tour du monde en cours (ui/eggs.js)
    eggHome: 0, // œuf de Pâques du capitaine « Ulysse » : retours au port d'attache depuis son baptême (ui/eggs.js)
    icebergT: null, // œuf de Pâques « Titanic » : date du baptême, l'iceberg vient cinq ans plus tard (data/eggs.js ICEBERG)
    training: null, // formation de l'équipage en cours (sim/crew.js TRAINING) : { to, until }
    crewUp: false, // un point d'équipage gagné à quai (port nouveau, sim/crew.js giveXp), annoncé à l'heure suivante
    pace: null, // l'allure choisie par le joueur pour ses départs (ui/panel-ship.js) ; null : l'allure de service
    fuelDeal: false, // plein automatique quand c'est une bonne affaire (mécaniciens experts au niveau 3, sim/crew.js)
    brawlT: null, // dernière bagarre d'équipage sur les quais (sim/brawl.js : repos avant la suivante)
    defects: [], wear: { coque: 0, machines: 0, pont: 0 }, repairJobs: null, // carnet d'avaries, usure de chaque partie, travaux en cours (sim/defects.js)
  };
  // Navire d'occasion : un carnet qui donne son état, celui que montrait l'annonce (seed : son numéro).
  if (condition < 100) { ship.defects = seedDefects(typeId, condition, seed ?? ship.id, state.t); syncCondition(ship); }
  // Équipement livré avec le navire (petits cargos : transpondeur « discret », toujours actif).
  if (T.stock) ship.equipment = [...T.stock];
  // Haut fait « École de la mer » : l'équipage arrive avec de l'expérience (sim/crew.js newCrewXp).
  const xp = newCrewXp(state.companies[owner]);
  if (xp) ship.xp = xp;
  shipTrack(state, ship);
  state.ships.push(ship);
  if (first) chron(state, state.companies[owner], 'ship', { name: ship.name, type: typeId, look, paint });
  return ship;
}

export function shipLog(state, ship, text) {
  ship.log.unshift({ t: state.t, text });
  if (ship.log.length > 30) ship.log.length = 30;
}

// Un navire quitte une compagnie : sa ligne dans les comptes de celle-ci (Bureau › Résultats, navires passés).
// `why` : vendu, naufrage, saisi par la banque, abandonné, vendu de force…
export function pastShip(state, company, ship, why, price = 0) {
  const s = shipTrack(state, ship);
  (company.pastShips ??= []).unshift({
    id: ship.id, name: ship.name, type: ship.type, gen: ship.gen || 0, opts: ship.opts || [], look: ship.look || 0, paint: ship.paint || null, since: s.since, boughtT: ship.boughtT ?? null, paid: ship.paid ?? null,
    end: state.t, why, price: Math.round(price), result: Math.round(bookTotal(s.book)), n: s.n,
  });
  if (company.pastShips.length > 30) company.pastShips.length = 30;
  return s;
}
export function removeShip(state, ctx, ship, why = 'retiré', price = 0, { fire = false } = {}) {
  const company = state.companies[ship.owner];
  if (company && ship.cargo?.loan) { company.debt += loanOwedAt(ship.cargo.loan, state.t); ship.cargo.loan = null; } // cargaison perdue : le prêt reste dû
  // La caisse d'un navire prêté (sim/trident/bottle.js) repart avec lui ; s'il est perdu, ce qu'il en reste seulement.
  if (company && ship.lent?.box) book(state, company, -(why === 'rendu' ? ship.lent.box : Math.min(ship.lent.box, Math.max(0, boxLeft(ship)))), 'trident');
  if (company) {
    const s = pastShip(state, company, ship, why, price);
    if (why === 'naufrage' || why === 'iceberg') chron(state, company, 'sunk', { name: ship.name, type: ship.type, gen: ship.gen || 0, look: ship.look || 0, paint: ship.paint || null, n: s.n, to: ship.voyage?.to ?? null });
  }
  if (company && !fire && CREW_STAYS.includes(why)) crewLeaves(state, company, ship, why);
  state.ships = state.ships.filter((s) => s !== ship);
  ctx?.forget(ship.id);
  if (ship.cargo?.contractId) {
    const c = contractById(state, ship.cargo.contractId);
    if (c) state.contracts = state.contracts.filter((x) => x !== c);
  }
}
// L'équipage d'un navire perdu ou vendu reste à la compagnie (sim/crewmove.js) : il passe sur un autre navire, ou attend le prochain. À la vente,
// la fenêtre l'a déjà dit (ui/sellship.js).
function crewLeaves(state, company, ship, why) {
  const next = crewNext(state, ship);
  if (!next) return;
  const { crew, to } = next;
  if (to) {
    boards(crew, to);
    shipLog(state, to, `L'équipage du ${ship.name} monte à bord`);
  } else (company.ashore ??= []).push(crew);
  if (why === 'vendu' || why === 'démoli') return;
  queueNote(state, company, 'info', to ? crew.captain ? `Le capitaine ${crew.captain} et son équipage passent sur le ${to.name}.` : `L'équipage du ${ship.name} passe sur le ${to.name}.`
    : crew.captain ? `Le capitaine ${crew.captain} et son équipage attendent votre prochain navire.` : `L'équipage du ${ship.name} attend votre prochain navire.`);
}
// Un navire arrive dans la flotte : l'équipage qui l'attendait monte à bord. À appeler une fois le navire complet (équipement compris), jamais pour un prêt.
export function takeCrew(state, ship) {
  const company = state.companies[ship.owner], crew = crewFor(company, ship);
  if (!crew) return;
  company.ashore = company.ashore.filter((c) => c !== crew);
  const had = pointsEarned(crew);
  boards(crew, ship);
  const now = pointsEarned(ship), less = !sameKind(crew.type, ship.type);
  shipLog(state, ship, `L'équipage du ${crew.ship} monte à bord`);
  queueNote(state, company, 'info', crew.captain
    ? less ? `Le capitaine ${crew.captain} et son équipage montent à bord du ${ship.name}. Un autre genre de navire, points gardés : ${now} sur ${had}.` : `Le capitaine ${crew.captain} et son équipage montent à bord du ${ship.name}.`
    : less ? `L'équipage du ${crew.ship} monte à bord du ${ship.name}. Un autre genre de navire, points gardés : ${now} sur ${had}.` : `L'équipage du ${crew.ship} monte à bord du ${ship.name}.`);
}
