// Expérience de l'équipage et spécialités. Un équipage apprend en mer (plus vite s'il est
// de formation avancée ou d'élite) ; à chaque palier, le joueur choisit une spécialité (trois niveaux
// au plus, six points en tout : de quoi monter deux spécialités au maximum). L'équipage reste avec son navire ; à la
// vente, il peut passer sur un autre (sim/crewmove.js).
import { CREW_LEVELS } from '../data/ships.js';
import { pctOf, numMax2 } from './format.js';
import { crewStart } from './perks.js';
import { EQUIPMENT } from '../data/equipment.js';
import { DEFECT, PARTS } from '../data/defects.js';

// Spécialistes de l'entretien au niveau 3 : une remise en état, quelle qu'elle soit, prend au plus FAST_REPAIR_HOURS
// (economy.repairCost ; la part des travaux d'une détention aussi). Leurs conseils : sim/advice.js.
export const FAST_REPAIR_HOURS = 12;
// Beaux parleurs (choix du propriétaire, 2026-12-05) : part retirée, par niveau, des pénalités de retard, réserves,
// retenues et renégociations à l'encaissement (sim/payments.js). Au niveau 3 : démarchage sans attente avec des chances
// en plus (sim/prospect.js), litige abusif réglé sur place, retards de paiement raccourcis (× delay3).
export const TALK = { cut: 0.25, prospect3: 0.1, delay3: 0.5 };
// Logisticiens : capacité en plus par niveau (ils rangent mieux les cales, sim/tech.js shipDwt) ; au niveau 3, droits
// de port réduits de fees3 (economy.shipPortFee). Le chargement plus rapide reste dans skillHandling.
export const STOWAGE = { hold: 0.02, fees3: 0.25 };
// Combattants : au niveau `watch`, des vigies armées repèrent les pirates de loin, + `look` de défense à l'approche
// (sim/piracy.js, choix du propriétaire 2026-12-21 : elles remplacent les barbelés posés par l'équipage, partis avec
// l'équipement « Barbelés » dans la protection anti-pirates ; elles comptent avec tout ce qui est installé ou embarqué) ;
// au niveau 3, une attaque repoussée rapporte une prime des assureurs : `reward` de ce qu'un pillage aurait coûté,
// navire assuré seulement (sim/piracy.js).
export const FIGHTERS = { watch: 2, look: 2, reward: 0.6 };
// Usure de chaque partie du navire (carnet d'avaries, choix du propriétaire 2026-12-19) : − `wear` par niveau, la coque et
// le pont pour les spécialistes de l'entretien, les machines pour les mécaniciens experts ; `speed` : vitesse en plus
// des mécaniciens, par niveau (1,5 % avant ; 1,25 % depuis qu'ils usent aussi moins les machines, choix du propriétaire).
export const CREW_CARE = { wear: 0.06, speed: 0.0125 };
// Les spécialités de l'équipage : nom, icône, texte de tous les niveaux (`text`, au survol) et, sur une ligne, ce que donne chaque
// niveau (`each`) et ce qu'un niveau y ajoute (`at` ; le 3e, « a big advantage for all », reste écrit : le propriétaire, 2026-12-29).
export const SKILLS = {
  combat: { name: 'Combattants', icon: '🪖', text: `Défense contre les pirates : +0,6 à l'abordage et au combat à bord, par niveau. Niveau ${FIGHTERS.watch} : des vigies armées repèrent les pirates de loin, +${FIGHTERS.look} à l'approche. Niveau 3 : pour chaque attaque repoussée, les assureurs vous versent ${pctOf(FIGHTERS.reward)} de ce qu'un pillage leur aurait coûté, si le navire est assuré. Dans une bagarre sur les quais, l'équipage qui a le plus de combattants l'emporte.`,
    each: 'abordage et combat à bord +0,6', at: { 2: `vigies armées, +${FIGHTERS.look} à l'approche`, 3: 'une prime des assureurs à chaque attaque repoussée' } },
  entretien: { name: 'Spécialistes de l\'entretien', icon: '🧹', text: `La coque et le pont s'usent ${pctOf(CREW_CARE.wear)} moins vite, par niveau. Ils disent si réparer ici vaut le coup, et où réparer au mieux. Niveau 3 : réparations faites en ${FAST_REPAIR_HOURS} h, et l'équipage répare lui-même une avarie mineure du pont tous les ${DEFECT.crewDays} jours.`,
    each: `coque et pont : usure −${pctOf(CREW_CARE.wear)}`, at: { 3: `réparations en ${FAST_REPAIR_HOURS} h, petites avaries du pont réparées en mer` } },
  mecanique: { name: 'Mécaniciens experts', icon: '🛠', text: `+${numMax2(CREW_CARE.speed * 100)} % de vitesse au même régime (le voyage consomme donc moins) et des machines qui s'usent ${pctOf(CREW_CARE.wear)} moins vite, par niveau. Ils disent si le plein vaut le coup ici. Niveau 3 : plein automatique au départ quand c'est une bonne affaire.`,
    each: `vitesse +${numMax2(CREW_CARE.speed * 100)} %, machines : usure −${pctOf(CREW_CARE.wear)}`, at: { 3: 'le plein se fait seul quand le prix est bon' } },
  contrebande: { name: 'Contrebandiers', icon: '🥷', text: 'Les colis cachés sont 12 % moins souvent trouvés, par niveau.',
    each: 'colis cachés trouvés −12 %' },
  logistique: { name: 'Logisticiens', icon: '🦺', text: `Chargement et déchargement 8 % plus rapides et ${pctOf(STOWAGE.hold)} de capacité en plus (des cales mieux rangées), par niveau. Niveau 3 : droits de port réduits de ${pctOf(STOWAGE.fees3)}.`,
    each: `chargement 8 % plus rapide, capacité +${pctOf(STOWAGE.hold)}`, at: { 3: `droits de port −${pctOf(STOWAGE.fees3)}` } },
  negociation: { name: 'Beaux parleurs', icon: '💬', text: `Pénalités, réserves, retenues et renégociations à l'encaissement réduites de ${pctOf(TALK.cut)}, par niveau (le reçu dit ce qu'ils ont sauvé). Niveau 3 : démarchage immédiat, avec ${pctOf(TALK.prospect3)} de chances en plus ; un litige abusif réglé sur place ; les retards de paiement réduits de moitié.`,
    each: `pénalités et retenues −${pctOf(TALK.cut)}`, at: { 3: 'réponse immédiate au démarchage, litiges réglés sur place, retards de paiement ÷ 2' } },
  // Renseignements (sim/intel.js), affichés sur la fiche du navire. Les IA ne la prennent pas : elles voient déjà le marché.
  briscard: { name: 'Vieux briscards', icon: '🧔', text: 'Niveau 1 : la meilleure affaire à portée. Niveau 2 : les 3 ports d\'achat les plus proches pour chaque appel d\'offres, et un bouton « Préparer » sur leurs cartes. Niveau 3 : l\'équipage sent la tendance (prix probablement plus haut ou plus bas à l\'arrivée). Niveau 4 d\'équipage débloqué.',
    each: null, at: { 1: 'la meilleure affaire à portée', 2: 'où acheter pour chaque appel d\'offres', 3: 'la tendance des prix, et le 4e équipage' } },
};
export const BRISCARD_LEVEL = 3; // le 4e niveau d'équipage (data/ships.js), débloqué au niveau 3 de la spécialité
export const SKILL_IDS = Object.keys(SKILLS);
export const MAX_RANK = 3; // niveaux d'une spécialité
// Ce que donne le niveau r d'une spécialité, en un bout de phrase chacun.
export const rankGives = (id, r) => [SKILLS[id].each, SKILLS[id].at?.[r]].filter(Boolean);
export const XP_STEPS = [60, 150, 270, 420, 600, 810]; // jours de mer pour gagner chaque point (le 6e ajouté après les cinq d'origine)

// Port nouveau (choix du propriétaire, 2026-12-22 : un joueur le croyait déjà) : la première affaire de la compagnie dans un
// port donne tant de jours d'expérience à l'équipage qui la fait (honours.onPortDeal). Une fois par port et par compagnie :
// rien à refaire en boucle, 65 ports en tout.
export const PORT_XP = 5;

export const rank = (ship, id) => ship.skills?.[id] || 0;
// Expérience d'un équipage qui arrive (navire acheté, équipage remplacé) : des points d'avance pour une compagnie qui a
// le haut fait « École de la mer » (sim/perks.js crewStart), rien sinon.
export const newCrewXp = (company) => { const n = crewStart(company); return n ? XP_STEPS[Math.min(n, XP_STEPS.length) - 1] : 0; };
// Paliers du navire : les six de tout équipage, plus ceux qu'ouvre un équipement (IA de bord : 7e et 8e, data/equipment.js
// `steps`, choix du propriétaire 2026-12-13 : « elle permet 8 points, mais ne les donne pas »).
export const xpSteps = (ship) => [...XP_STEPS, ...(ship?.equipment || []).flatMap((id) => EQUIPMENT[id]?.steps || [])].sort((a, b) => a - b);
// L'expérience s'arrête au dernier palier : rien ne s'amasse d'avance pour une IA posée plus tard.
export const xpCap = (ship) => xpSteps(ship).at(-1);
export const pointsEarned = (ship) => xpSteps(ship).filter((x) => (ship.xp || 0) >= x).length;
export const pointsSpent = (ship) => SKILL_IDS.reduce((s, id) => s + rank(ship, id), 0);
export const pointsFree = (ship) => Math.max(0, pointsEarned(ship) - pointsSpent(ship));
export const nextStep = (ship) => xpSteps(ship).find((x) => (ship.xp || 0) < x) ?? null;
// Expérience au maximum : les six paliers de tout équipage (automatisation, « École de la mer ») ; l'IA de bord n'en
// fait pas une condition plus dure.
export const crewMaxed = (ship) => pointsEarned(ship) >= XP_STEPS.length;
// k : nation de marins (port d'attache, home.seaLearnK), × 1,25… ; 1 sinon. IA de bord (data/equipment.js `learn`) : × 1,15.
export const gearLearn = (ship) => (ship?.equipment || []).reduce((m, id) => m * (EQUIPMENT[id]?.learn || 1), 1);
export const learnRate = (ship, k = 1) => (1 + 0.25 * (ship.crew || 0)) * k * gearLearn(ship);

// Effets.
export const skillSpeed = (ship) => 1 + CREW_CARE.speed * rank(ship, 'mecanique');
// Usure d'une partie du navire (data/defects.js PARTS) : les machines pour les mécaniciens, le reste pour l'entretien.
export const skillWear = (ship, part) => 1 - CREW_CARE.wear * rank(ship, part === 'machines' ? 'mecanique' : 'entretien');
// … et son chantier (Rotterdam : 20 % de moins, ship.wearK).
export const hullWear = (ship, part) => skillWear(ship, part) * (ship.wearK ?? 1);
// Usure moyenne en mer (coque et machines, à la vitesse de service) : les estimations (coût d'un voyage, conseils).
export const wearAvg = (ship) => (PARTS.coque.share * hullWear(ship, 'coque') + PARTS.machines.share * hullWear(ship, 'machines')) / (PARTS.coque.share + PARTS.machines.share);
export const skillDefence = (ship) => 0.6 * rank(ship, 'combat');
// Force de l'équipage lui-même à l'abordage et au combat à bord (niveau d'équipage).
export const crewFight = (ship) => CREW_LEVELS[ship.crew || 0]?.fight || 0;
export const skillConceal = (ship) => 1 - 0.12 * rank(ship, 'contrebande');
export const skillHandling = (ship) => 1 - 0.08 * rank(ship, 'logistique');
// Logisticiens : capacité × (sim/tech.js shipDwt) ; au niveau 3, part des droits de port encore payée (economy.shipPortFee).
export const skillHold = (ship) => 1 + STOWAGE.hold * rank(ship, 'logistique');
export const portFeeShare = (ship) => (rank(ship, 'logistique') >= MAX_RANK ? 1 - STOWAGE.fees3 : 1);
// Beaux parleurs : part encore retenue d'un coup dur à l'encaissement (talk = niveau noté sur le paiement) ;
// au niveau 3, ils règlent un litige abusif sur place et raccourcissent les retards de paiement.
export const talkSoft = (talk) => 1 - TALK.cut * Math.min(MAX_RANK, talk || 0);
export const talkMaster = (talk) => (talk || 0) >= MAX_RANK;
// Combattants : défense des vigies à l'approche (0 avant le niveau FIGHTERS.watch) ; prime des assureurs au niveau 3
// (sim/piracy.js).
export const lookout = (ship) => (rank(ship, 'combat') >= FIGHTERS.watch ? FIGHTERS.look : 0);
export const repelBounty = (ship) => rank(ship, 'combat') >= MAX_RANK;
// Spécialistes de l'entretien au niveau 3 : une remise en état prend au plus FAST_REPAIR_HOURS (plus haut), et l'équipage
// répare lui-même une avarie mineure du pont tous les DEFECT.crewDays jours (sim/defects.js onboardFix).
export const fastRepair = (ship) => rank(ship, 'entretien') >= MAX_RANK;
// Mécaniciens experts au niveau 3 : plein complet au départ quand le fuel est une bonne affaire ici (case à cocher,
// ship.fuelDeal ; actions.launch). Leurs conseils : sim/advice.js.
export const fuelDealOpen = (ship) => rank(ship, 'mecanique') >= MAX_RANK;
export const fuelDealOn = (ship) => fuelDealOpen(ship) && !!ship.fuelDeal;

// Une heure de mer : renvoie true si un nouveau point vient d'être gagné.
export function gainXp(ship, hours = 1, k = 1) {
  const before = pointsEarned(ship);
  ship.xp = Math.min(xpCap(ship), (ship.xp || 0) + (hours / 24) * learnRate(ship, k));
  return pointsEarned(ship) > before;
}
// Des jours d'expérience donnés d'un coup, sans la vitesse à laquelle l'équipage apprend : un port nouveau (PORT_XP), un voyage pour le
// grenier vide (sim/trident/granary.js). Renvoie les jours vraiment gagnés (l'expérience s'arrête au dernier palier).
// Un point gagné ainsi s'annonce à l'heure suivante, comme en mer (ship.crewUp, lu par game.stepHour).
export function giveXp(ship, days = PORT_XP) {
  const had = ship.xp || 0, before = pointsEarned(ship);
  ship.xp = Math.min(xpCap(ship), had + days);
  if (pointsEarned(ship) > before) ship.crewUp = true;
  return ship.xp - had;
}

// ---------- La formation : le niveau de l'équipage ----------
// Demande du propriétaire (2026-12-29) : « since it's training, it could take a few days, but it can be done while navigating ». Le navire
// continue son travail, au port comme en mer ; le prix (actions.crewChangeFee) est payé au départ, le nouveau niveau et sa paie commencent à la
// fin. De base à élite : la formation avancée, puis celle d'élite. ship.training = { to (niveau payé), until (fin de l'étape en cours) }.
export const TRAINING = {
  days: [0, 5, 10], // jours pour atteindre chaque niveau depuis celui d'en dessous : de base, avancée, d'élite (choix du propriétaire, 2026-12-29)
};
// Le niveau payé : celui de la formation en cours, sinon celui d'aujourd'hui.
export const crewGoal = (ship) => ship.training?.to ?? (ship.crew || 0);
// Jours avant d'atteindre ce niveau : ce qui reste de l'étape en cours, puis les étapes suivantes.
export function trainDays(state, ship, level) {
  const now = ship.crew || 0, steps = TRAINING.days.slice(now + (ship.training ? 2 : 1), level + 1).reduce((a, d) => a + d, 0);
  return (ship.training ? Math.max(0, ship.training.until - state.t) / 24 : 0) + steps;
}
export function startTraining(state, ship, level) {
  if (ship.training) ship.training.to = level; // une étape de plus, à la suite
  else ship.training = { to: level, until: state.t + TRAINING.days[(ship.crew || 0) + 1] * 24 };
}
// Chaque heure (game.shipHour) : l'étape finie donne son niveau, et la suivante commence. Rend le niveau atteint, ou null.
export function trainingHour(state, ship) {
  const T = ship.training;
  if (!T || state.t < T.until) return null;
  ship.crew = (ship.crew || 0) + 1;
  if (ship.crew < T.to) T.until = state.t + TRAINING.days[ship.crew + 1] * 24; else ship.training = null;
  return ship.crew;
}
export function train(state, shipId, id) {
  const ship = state.ships.find((s) => s.id === shipId);
  if (!ship || !SKILLS[id]) return { ok: false, msg: 'Spécialité inconnue.' };
  if (pointsFree(ship) <= 0) return { ok: false, msg: 'L\'équipage n\'a pas de point à attribuer.' };
  if (rank(ship, id) >= MAX_RANK) return { ok: false, msg: 'Cette spécialité est déjà au plus haut niveau.' };
  ship.skills = { ...(ship.skills || {}), [id]: rank(ship, id) + 1 };
  // Vieux briscards au niveau 3 : l'équipage passe au 4e niveau, sans prime ni hausse de salaire.
  if (id === 'briscard' && rank(ship, id) >= MAX_RANK && (ship.crew || 0) !== BRISCARD_LEVEL) {
    ship.crewWas = crewGoal(ship); // une formation payée n'est pas perdue : ils y reviennent si les vieux briscards s'en vont
    ship.training = null;
    ship.crew = BRISCARD_LEVEL;
    const company = state.companies[ship.owner];
    company.helms += 1; // combien de capitaines nommés : les deux films se suivent à tour de rôle (ui/orders.js)
    return { ok: true, promoted: true };
  }
  return { ok: true };
}
// Le 4e niveau tient tant que la spécialité reste au niveau 3 (un débauchage peut la faire redescendre) :
// sinon l'équipage revient à son niveau d'avant.
export function checkBriscards(ship) {
  if ((ship.crew || 0) === BRISCARD_LEVEL && rank(ship, 'briscard') < MAX_RANK) { ship.crew = ship.crewWas || 0; return true; }
  return false;
}
export const briscardsUnlocked = (ship) => rank(ship, 'briscard') >= MAX_RANK;
// Le capitaine chevronné s'en va : la spécialité Vieux briscards perd un niveau et l'expérience redescend d'un palier
// (à regagner en mer, comme après un débauchage) ; l'équipage revient à son niveau d'avant s'il perd le 4e niveau.
// Appelé quand le joueur reprend la main sur le choix du capitaine sans que celui-ci l'ait appelé.
export function loseBriscardPoint(ship) {
  const r = rank(ship, 'briscard');
  if (r <= 0) return false;
  ship.skills = { ...ship.skills, briscard: r - 1 };
  const k = pointsEarned(ship);
  ship.xp = k >= 2 ? xpSteps(ship)[k - 2] : 0;
  checkBriscards(ship);
  return true;
}

// Un point d'équipage cédé (QG stratégique, sim/warroom.js) : l'expérience redescend d'un palier ; si le point était
// attribué, la spécialité la moins avancée perd un niveau (Vieux briscards en dernier).
export function dropStep(ship) {
  const k = pointsEarned(ship);
  if (k <= 0) return false;
  ship.xp = k >= 2 ? xpSteps(ship)[k - 2] : 0;
  if (pointsSpent(ship) > pointsEarned(ship)) {
    loseRank(ship);
    checkBriscards(ship);
  }
  return true;
}
// La spécialité la moins avancée, les vieux briscards en dernier (undefined s'il n'en reste aucune).
const weakest = (ship) => SKILL_IDS.filter((x) => rank(ship, x) > 0).sort((a, b) => (a === 'briscard') - (b === 'briscard') || rank(ship, a) - rank(ship, b))[0];
// Le marin que Viktor Grom prend dans son équipage (sim/viktorcall.js) : un point, comme dropStep, mais jamais celui qui ferait
// partir le capitaine à la barre (choix du propriétaire 2026-12-31 : « it shouldn't remove the auto-captain »). Rend { id, from } :
// la spécialité qui perd un niveau et le niveau qu'elle avait (id null : un point pas encore attribué) ; null : personne à donner.
export function spareSailor(ship) {
  if (pointsEarned(ship) <= 0) return null;
  if (pointsFree(ship) > 0) return { id: null, from: 0 };
  const id = weakest(ship);
  return !id || (id === 'briscard' && briscardsUnlocked(ship)) ? null : { id, from: rank(ship, id) };
}
// Un niveau de moins à la spécialité la moins avancée ; false s'il n'en reste aucune.
export function loseRank(ship) {
  const id = weakest(ship);
  if (id) ship.skills = { ...ship.skills, [id]: rank(ship, id) - 1 };
  return !!id;
}

// Les IA choisissent selon le type de navire.
function aiPriority(holds) {
  if (holds.some((h) => ['liquide', 'chimique', 'gpl', 'gnl'].includes(h))) return ['entretien', 'logistique', 'mecanique', 'negociation'];
  if (holds.includes('vrac')) return ['entretien', 'mecanique', 'logistique', 'negociation'];
  if (holds.some((h) => ['conteneurs', 'frigo', 'vehicules'].includes(h))) return ['logistique', 'mecanique', 'entretien', 'negociation'];
  return ['logistique', 'entretien', 'combat', 'negociation'];
}
export function aiTrain(ship, holds) {
  const order = aiPriority(holds);
  while (pointsFree(ship) > 0) {
    const id = order.find((k) => rank(ship, k) < MAX_RANK) || SKILL_IDS.find((k) => k !== 'briscard' && rank(ship, k) < MAX_RANK);
    if (!id) break;
    ship.skills = { ...(ship.skills || {}), [id]: rank(ship, id) + 1 };
  }
}
