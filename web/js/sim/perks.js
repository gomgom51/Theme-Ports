// Avantages des hauts faits, records et méfaits (choix du propriétaire, 2026-12-08 : « records, deeds and misdeeds
// should give some kind of rewards or capacity, to reward players for reaching them, or unlock things »).
// Une règle à apprendre : chaque distinction donne à son détenteur un avantage dans son domaine, écrit sur sa carte
// avant même qu'elle soit gagnée (texte `perk` de DEEDS, RECORDS et EVIL, sim/honours.js).
//  - Un haut fait se garde pour toujours, son avantage aussi.
//  - Un record ou un méfait n'a qu'un détenteur : l'avantage part avec lui. Ce qui est déjà signé reste comme signé
//    (fret d'un contrat, paie et discrétion d'un colis ou d'une affaire noire, durée d'un tampon d'embargo, fuite et
//    parade d'une campagne, date de livraison d'un chantier) : jamais de risque qui change en cours de route (règle n° 1).
// Ce module ne lit que l'état (aucun import de la simulation) : chaque règle l'appelle là où elle se calcule, pour que
// l'écran et le tirage donnent le même chiffre, au joueur comme à ses concurrents.

export const PERKS = {
  // Hauts faits
  insurance: 0.25, // Sans tache : part de la prime d'assurance en moins
  reserve: 2,      // Partenaires fidèles : × la part des contrats qu'un chargeur fidèle réserve
  loan: 0.02,      // Le Juste : intérêt de la banque en moins (2 points)
  crewXp: 2,       // École de la mer : points d'expérience d'un nouvel équipage
  pirates: 0.5,    // Corsaire : × la fréquence des attaques de pirates
  press: 0.5,      // Grand pavois : part des points d'une campagne de presse en moins (fixée au lancement de la campagne)
  // Records
  freeShips: 1,    // L'Armada : navires de plus sans frais de siège
  tenderDays: 1,   // L'ami des villes : jours d'avance sur chaque nouvel appel d'offres
  golden: 0.1,     // Le coup de l'année : fret des affaires en or en plus
  contracts: 0.03, // Réglé comme une horloge : fret de chaque contrat en plus
  portFees: 0.15,  // Toutes les escales : part des droits de port en moins
  yard: 0.2,       // La flotte complète : part du délai de livraison des chantiers en moins
  // Méfaits
  gangPay: 0.15,   // Le couteau dans le bureau : paie des gangs en plus (colis discrets, affaires noires)
  conceal: 1,      // Le passeur : crans de discrétion en plus à la douane
  taintDays: 182,  // Briseur d'embargo : durée du tampon de l'embargo, en jours (six mois au lieu de douze)
  leak: 0.5,       // Le marionnettiste : × le risque de fuite de ses campagnes
  parry: 0.25,     // Le fossoyeur : prix de la parade en plus pour sa cible
};

export const hasDeed = (company, id) => !!company?.hon?.deeds?.[id];
export const holdsRecord = (state, cid, id) => cid != null && state?.records?.[id]?.holder === cid;
export const holdsEvil = (state, cid, id) => cid != null && state?.evil?.[id]?.holder === cid;

// ---------- Hauts faits (acquis pour toujours) ----------
// Main tendue : plus aucun droit de port dans les villes aidées (hon.aidPorts, tenu par honours.onAid).
export const aidedPort = (company, port) => hasDeed(company, 'aide') && !!company.hon.aidPorts?.[port];
// Sans tache : prime d'assurance × 0,75.
export const insuranceK = (company) => (hasDeed(company, 'sanstache') ? 1 - PERKS.insurance : 1);
// Partenaires fidèles : un chargeur fidèle lui réserve deux fois plus de contrats.
export const reserveK = (company) => (hasDeed(company, 'fideles') ? PERKS.reserve : 1);
// Lanceur d'alerte : le mauvais procédé qu'un chargeur prépare se voit sur le contrat, avant la signature.
export const seesFoulPlay = (company) => hasDeed(company, 'alerte');
// Le Juste : la banque prête 2 points moins cher.
export const loanCut = (company) => (hasDeed(company, 'mainspropres') ? PERKS.loan : 0);
// École de la mer : points d'expérience d'un équipage qui arrive.
export const crewStart = (company) => (hasDeed(company, 'ecole') ? PERKS.crewXp : 0);
// Mers propres : les chargeurs soucieux de leur image paient leur meilleur prix.
export const imageTop = (company) => hasDeed(company, 'merspropres');
// Corsaire : attaques de pirates deux fois moins fréquentes. Les pirates d'une compagnie démantelée (sim/takeover.js
// DISMANTLE) chassent son racheteur : pirateHunt.k en plus, jusqu'à la date dite.
export const piratesK = (company) => (hasDeed(company, 'pirates') ? PERKS.pirates : 1) * (1 + (company?.pirateHunt?.k || 0));
// Grand pavois : une campagne de presse (front de l'image) frappe moitié moins fort la compagnie qui le tient.
export const pressK = (company) => (hasDeed(company, 'pavois') ? 1 - PERKS.press : 1);

// ---------- Records (au détenteur du moment) ----------
// L'Armada : navires de plus sans frais de siège.
export const freeShips = (state, cid) => (holdsRecord(state, cid, 'armada') ? PERKS.freeShips : 0);
// L'ami des villes : jours d'avance sur les appels d'offres.
export const tenderDays = (state, cid) => (holdsRecord(state, cid, 'villes') ? PERKS.tenderDays : 0);
// Le coup de l'année (affaires en or) et Réglé comme une horloge (tous les contrats) : fret ×, fixé à la signature.
export const contractK = (state, cid, contract) => (holdsRecord(state, cid, 'ponctuel') ? 1 + PERKS.contracts : 1) * (contract?.golden && holdsRecord(state, cid, 'coup') ? 1 + PERKS.golden : 1);
// Le brise-glace : l'escorte d'un brise-glace est gratuite.
export const freeEscort = (state, cid) => holdsRecord(state, cid, 'glace');
// Tout ce qui flotte : chaque marché montre où vont ses prix (comme des vieux briscards au niveau 3, sur tout navire).
export const seesTrends = (state, cid) => holdsRecord(state, cid, 'produits');
// Droits de port : aucun dans une ville aidée (Main tendue), sinon 15 % de moins partout (Toutes les escales).
export const portFeeK = (state, company, port) => (!company ? 1 : aidedPort(company, port) ? 0 : holdsRecord(state, company.id, 'ports') ? 1 - PERKS.portFees : 1);
// La flotte complète : délai de livraison des chantiers × 0,8.
export const yardK = (state, cid) => (holdsRecord(state, cid, 'familles') ? 1 - PERKS.yard : 1);

// ---------- Méfaits (au détenteur du moment) ----------
// Le couteau dans le bureau : les gangs paient 15 % de plus (fixé sur l'offre).
export const gangPayK = (state, cid) => (holdsEvil(state, cid, 'couteau') ? 1 + PERKS.gangPay : 1);
// Le passeur : crans de discrétion en plus (gardés sur le colis ou l'affaire noire à l'embarquement).
export const concealSteps = (state, cid) => (holdsEvil(state, cid, 'passeur') ? PERKS.conceal : 0);
// Briseur d'embargo : durée d'un nouveau tampon, en jours (base : shady.TAINT_DAYS), gardée sur le tampon.
export const taintDays = (state, cid, base) => (holdsEvil(state, cid, 'embargo') ? Math.min(base, PERKS.taintDays) : base);
// Le marionnettiste : risque de fuite × 0,5 ; le fossoyeur : parade × 1,25. À deux, chacune pour sa moitié
// (comme les liens avec la Mafia, mafia.mafiaTies). `by` : les commanditaires (ids).
const mean = (by, f) => (by.length ? by.reduce((a, id) => a + f(id), 0) / by.length : 1);
export const leakK = (state, by) => mean(by, (id) => (holdsEvil(state, id, 'marionnettiste') ? PERKS.leak : 1));
export const parryK = (state, by) => mean(by, (id) => (holdsEvil(state, id, 'fossoyeur') ? 1 + PERKS.parry : 1));
// Ennemi public numéro un : la banque de l'ombre prête tout son crédit.
export const fullShadowCredit = (state, cid) => holdsEvil(state, cid, 'ennemi');
