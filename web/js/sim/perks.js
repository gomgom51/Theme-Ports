// Avantages des hauts faits, records et méfaits (choix du propriétaire, 2026-12-08 : « records, deeds and misdeeds
// should give some kind of rewards or capacity, to reward players for reaching them, or unlock things »).
// Une règle à apprendre : chaque distinction donne à son détenteur un avantage dans son domaine, écrit sur sa carte
// avant même qu'elle soit gagnée (texte `perk` de DEEDS, RECORDS et EVIL, sim/honours.js).
//  - Un haut fait se garde pour toujours, son avantage aussi (sauf « Le Juste », perdu au premier écart, regagné après deux ans).
//  - Un record ou un méfait n'a qu'un détenteur : l'avantage part avec lui. Ce qui est déjà signé reste comme signé
//    (fret d'un contrat, paie et discrétion d'un colis ou d'une affaire noire, durée d'un tampon d'embargo, fuite
//    d'un coup du QG stratégique, date de livraison d'un chantier) : jamais de risque qui change en cours de route (règle n° 1).
// Ce module ne lit que l'état (aucun import de la simulation) : chaque règle l'appelle là où elle se calcule, pour que
// l'écran et le tirage donnent le même chiffre, au joueur comme à ses concurrents.

export const PERKS = {
  // Hauts faits
  // Sans tache : choix du propriétaire 2026-12-20 (« i want a real perk », carte : la banque prête 10 % de plus) ;
  // l'assurance 25 % moins chère d'avant valait 12 à 32 k$ par an en année 3.
  credit: 0.1,     // Sans tache : part de la valeur de la flotte que la banque prête en plus, au-dessus du plafond du pacte
  aidPay: 1,       // Main tendue : part du coût de son voyage que rembourse une aide d'urgence (sans le haut fait : rien)
  reserve: 2,      // Partenaires fidèles : × la part des contrats qu'un chargeur fidèle réserve
  loan: 0.02,      // Le Juste : intérêt de la banque en moins (2 points)
  crewXp: 2,       // École de la mer : points d'expérience d'un nouvel équipage
  pirates: 0.5,    // Corsaire : × la fréquence des attaques de pirates
  press: 0.5,      // Grand pavois : part des points de « Semer le doute » en moins (QG stratégique, sim/warroom.js)
  // Mers propres : choix du propriétaire 2026-12-20 (« it allows virtue to reach 110. now she got a mattress ») ; avant, le
  // meilleur prix des chargeurs soucieux de leur image (+12 %), quelle que soit la vertu.
  virtueCap: 110,  // Mers propres : plafond de la vertu (au-dessus de 100, elle ne rapporte rien de plus : un matelas)
  // Records
  // Choix du propriétaire 2026-12-20 (revue des distinctions) : Armada 2 navires, appels d'offres payés 10 % de plus,
  // affaires en or +30 %, passage du pôle pour « Le brise-glace », plus aucun droit de port pour « Toutes les escales ».
  freeShips: 2,    // L'Armada : navires de plus sans frais de grande flotte
  tenderPay: 0.1,  // L'ami des villes : part payée en plus sur la quantité livrée à un appel d'offres
  golden: 0.3,     // Le coup de l'année : fret des affaires en or en plus
  contracts: 0.03, // Réglé comme une horloge : fret de chaque contrat en plus
  portFees: 1,     // Toutes les escales : part des droits de port en moins (1 : plus aucun)
  yard: 0.2,       // La flotte complète : part du délai de livraison des chantiers en moins
  // …et du prix d'un navire neuf (choix du propriétaire 2026-12-25 : « Some records could be interesting to have regardless of
  // legend »). Pas plus : revendu aussitôt, un navire neuf rend 95 % de sa cote (economy.js SALE_SHARE).
  newShip: 0.05,
  // Tout l'avenir à bord (proposé au propriétaire le 2026-12-20, retenu sans autre choix de sa part ; non mesuré).
  future: 0.2,     // Tout l'avenir à bord : fret des contrats d'avenir en plus
  // Méfaits
  gangPay: 0.15,   // Menace mondiale : paie des gangs en plus (colis discrets, affaires noires)
  conceal: 1,      // Le passeur : crans de discrétion en plus à la douane
  // Choix du propriétaire 2026-12-20 : « allows 1 boat per month to go to a port that is excluding you » ; « it gives a
  // 30% bonus on the order gauge to all your actions influencing the order gauge towards the disorder ».
  passDays: 30,    // Briseur d'embargo : jours entre deux navires admis dans un port qui vous est fermé (liste noire)
  leak: 0.5,       // Le marionnettiste : × le risque de fuite de ses coups sous la table (QG stratégique)
  disorder: 0.3,   // Le fossoyeur : part en plus de chaque mouvement de l'ordre des mers vers le désordre
};

// Mis en gage au QG stratégique (sim/warroom.js, company.pawned) : l'honneur compte toujours (victoires, image, conseil),
// mais son avantage est coupé jusqu'à la date du gage.
const pawned = (company, kind, id) => company?.pawned?.[kind]?.[id] != null;
export const hasDeed = (company, id) => !!company?.hon?.deeds?.[id] && !pawned(company, 'deed', id);
export const holdsRecord = (state, cid, id) => cid != null && state?.records?.[id]?.holder === cid && !pawned(state.companies[cid], 'record', id);
export const holdsEvil = (state, cid, id) => cid != null && state?.evil?.[id]?.holder === cid && !pawned(state.companies[cid], 'evil', id);

// ---------- Hauts faits (acquis pour toujours) ----------
// Main tendue : plus aucun droit de port dans les villes aidées (hon.aidPorts, tenu par honours.onAid), et les voyages
// d'aide remboursés, PERKS.aidPay de leur coût (farePay ; choix du propriétaire 2026-12-20 : « keep both perks »).
export const aidedPort = (company, port) => hasDeed(company, 'aide') && !!company.hon.aidPorts?.[port];
// Sans tache : la banque prête PERKS.credit de la flotte en plus, quel que soit le prêteur (sim/core.js creditShare).
export const creditBonus = (company) => (hasDeed(company, 'sanstache') ? PERKS.credit : 0);
// Partenaires fidèles : un chargeur fidèle lui réserve deux fois plus de contrats.
export const reserveK = (company) => (hasDeed(company, 'fideles') ? PERKS.reserve : 1);
// Lanceur d'alerte : le mauvais procédé qu'un chargeur prépare se voit sur le contrat, avant la signature.
export const seesFoulPlay = (company) => hasDeed(company, 'alerte');
// Le Juste : la banque prête 2 points moins cher.
export const loanCut = (company) => (hasDeed(company, 'mainspropres') ? PERKS.loan : 0);
// École de la mer : points d'expérience d'un équipage qui arrive.
export const crewStart = (company) => (hasDeed(company, 'ecole') ? PERKS.crewXp : 0);
// Mers propres : la vertu peut monter jusqu'à PERKS.virtueCap (sim/core.js virtueCap) ; 0 sans le haut fait.
export const virtueTop = (company) => (hasDeed(company, 'merspropres') ? PERKS.virtueCap : 0);
// Corsaire : attaques de pirates deux fois moins fréquentes. Les pirates d'une compagnie démantelée (sim/takeover.js
// DISMANTLE) chassent son racheteur : pirateHunt.k en plus, jusqu'à la date dite.
export const piratesK = (company) => (hasDeed(company, 'pirates') ? PERKS.pirates : 1) * (1 + (company?.pirateHunt?.k || 0));
// Grand pavois : « Semer le doute » (QG stratégique) frappe moitié moins fort la compagnie qui le tient.
export const pressK = (company) => (hasDeed(company, 'pavois') ? 1 - PERKS.press : 1);

// ---------- Records (au détenteur du moment) ----------
// L'Armada : navires de plus sans frais de grande flotte.
export const freeShips = (state, cid) => (holdsRecord(state, cid, 'armada') ? PERKS.freeShips : 0);
// L'ami des villes : la part livrée à un appel d'offres payée 10 % de plus (à la vente, actions.quoteSale).
export const tenderPayK = (state, cid) => (holdsRecord(state, cid, 'villes') ? 1 + PERKS.tenderPay : 1);
// Le fret d'un contrat pour cette compagnie, avant ses suppléments. Une aide d'urgence ne paie rien (sim/dark.js charityContract) ;
// « Main tendue » s'en fait rembourser le voyage, PERKS.aidPay de son coût (contract.charity.cost), écrit dans pay à la signature.
export const aidRefund = (state, cid, contract) => (contract?.charity?.cost && !contract.pay && hasDeed(state?.companies?.[cid], 'aide') ? contract.charity.cost * PERKS.aidPay : 0);
export const farePay = (state, cid, contract) => contract.pay + aidRefund(state, cid, contract);
// Le coup de l'année (affaires en or), Réglé comme une horloge (tous les contrats), Tout l'avenir à bord (contrats d'avenir) :
// fret ×, fixé à la signature.
export const contractK = (state, cid, contract) => (holdsRecord(state, cid, 'ponctuel') ? 1 + PERKS.contracts : 1) * (contract?.golden && holdsRecord(state, cid, 'coup') ? 1 + PERKS.golden : 1)
  * (contract?.future && holdsRecord(state, cid, 'avenir') ? 1 + PERKS.future : 1);
// Le brise-glace, « Maître du Nord » : les navires de classe glace de son détenteur passent le passage du Nord-Est comme
// s'il n'y avait pas de glace (sim/ice.js ; fixé au départ sur le voyage, voyage.polar).
export const polarPass = (state, cid) => holdsRecord(state, cid, 'glace');
// Tout ce qui flotte : chaque marché montre où vont ses prix (comme des vieux briscards au niveau 3, sur tout navire).
export const seesTrends = (state, cid) => holdsRecord(state, cid, 'produits');
// Droits de port : aucun dans une ville aidée (Main tendue) ; Toutes les escales : PERKS.portFees de moins partout (plus aucun).
// Un port gagné au Trident (sim/trident/prizes.js) : aucun droit pour son propriétaire.
export const portFeeK = (state, company, port) => (!company ? 1 : aidedPort(company, port) || company.harbours?.includes(port) ? 0 : holdsRecord(state, company.id, 'ports') ? 1 - PERKS.portFees : 1);
// La flotte complète : délai de livraison des chantiers × 0,8.
export const yardK = (state, cid) => (holdsRecord(state, cid, 'familles') ? 1 - PERKS.yard : 1);
export const newShipK = (state, cid) => (holdsRecord(state, cid, 'familles') ? 1 - PERKS.newShip : 1);

// ---------- Méfaits (au détenteur du moment) ----------
// Menace mondiale : les gangs paient 15 % de plus (fixé sur l'offre).
export const gangPayK = (state, cid) => (holdsEvil(state, cid, 'couteau') ? 1 + PERKS.gangPay : 1);
// Le passeur : crans de discrétion en plus (gardés sur le colis ou l'affaire noire à l'embarquement).
export const concealSteps = (state, cid) => (holdsEvil(state, cid, 'passeur') ? PERKS.conceal : 0);
// Briseur d'embargo : un navire par PERKS.passDays jours entre dans un port fermé par la liste noire (sim/actions.js
// depart ; company.closedPass = date du dernier passage). Renvoie la date où le prochain passage est libre, ou null sans le méfait.
export const closedPassAt = (state, company) => (holdsEvil(state, company?.id, 'embargo') ? (company.closedPass ?? -Infinity) + PERKS.passDays * 24 : null); // (24 : heures par jour, util.HOURS_PER_DAY)
export const closedPassReady = (state, company) => { const at = closedPassAt(state, company); return at != null && state.t >= at; };
// Le marionnettiste : risque de fuite × 0,5. À deux, chacune pour sa moitié (comme les liens avec la Mafia,
// mafia.mafiaTies). `by` : les commanditaires (ids).
const mean = (by, f) => (by.length ? by.reduce((a, id) => a + f(id), 0) / by.length : 1);
export const leakK = (state, by) => mean(by, (id) => (holdsEvil(state, id, 'marionnettiste') ? PERKS.leak : 1));
// Le fossoyeur : chaque mouvement de l'ordre des mers que la compagnie fait vers le désordre pèse 30 % de plus (sim/order.js).
export const disorderK = (state, cid) => (holdsEvil(state, cid, 'fossoyeur') ? 1 + PERKS.disorder : 1);
// Ennemi public numéro un : la banque de l'ombre prête sa part pleine (core.SHADOW_BANK.full au lieu de .credit).
export const fullShadowCredit = (state, cid) => holdsEvil(state, cid, 'ennemi');
