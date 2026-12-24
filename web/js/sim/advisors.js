// Conseillers (choix du propriétaire, 2026-12-07) : un guide par chemin de victoire, choisi après le premier contrat
// encaissé (Petruța, la conseillère par défaut, présente la visite guidée). Aucun bonus de jeu : il mène la
// compagnie sur « La route » de sa victoire, étape par étape, et donne au plus un conseil par mois. Changement libre une
// fois par mois du calendrier du jeu (le premier choix ne compte pas). Les compagnies de l'ordinateur n'en ont pas ;
// chaque compagnie d'un joueur a le sien. Aucun tirage au sort : la suite aléatoire de la partie ne bouge pas.
// La route (choix du propriétaire, 2026-12-22 : « short, and explain how some things work… hold your hand so you do the
// right things in the right order ») : un petit geste à la fois, dans l'ordre qui gagne. Une parole dit quoi faire
// maintenant, puis pourquoi, en 25 mots au plus ; « Comment ça marche », 40 mots au plus ; « Montrez-moi » ouvre l'écran.
// Cinq bases communes (à l'heure, plein dans les deux sens, remplir ses places, la promesse de juin, échanger pour plus
// gros), puis les étapes de la victoire. Jamais « achetez N navires » (2026-12-08 : « c'est une liste de courses »).
// Règle n° 1 : les alertes officielles (75 % et 90 % d'une victoire) restent celles de sim/victory.js ; une étape qu'une
// scène du jeu fête déjà (niveau, haut fait, record, liste noire) n'a pas de parole de victoire : le conseiller explique
// seulement l'étape suivante, après la scène.
import { HOURS_PER_DAY, dateOf, formatDate } from './util.js';
import { netWorth, assetWorth, shipsOf, activityOf, STANDING_DRIFT, BACK_TO_TARGET, levelOf, portName, infamyTotal, shipYield, REP_BASE_CAP, FLEET, SHADOW_BANK, creditLimit } from './core.js';
import { VICTORY, VICTORY_INFO, VICTORY_KINDS, victoryOn, victoryProgress, activeCompanies, shadowLead, shadowReady, legendFrozen, dominationRivals } from './victory.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { ORDER, COUNCIL, orderOf, pullOf } from './order.js';
import { councilWaits } from './council.js';
import { hon, deedCount, recordsHeld, recordCount, recordHolder, honoursHeld, imageShare, imageFor, RECORDS, RECORD_IDS, DEEDS, DEED_IDS, HONOURS, IMAGE } from './honours.js';
import { TAKEOVER, BREAK, sizeRatio, overLimit, breakerOf, ownBreak } from './takeover.js';
import { SANCTION, DARK_KINDS, darkPorts, vendettaOf } from './dark.js';
import { MAFIA, STAR_NAMES, starAt, starIn, familyIn, DARK_FLAGS } from './mafia.js';
import { SHADY_PORTS } from '../data/sanctions.js';
import { BLACKLIST } from './shadow.js';
import { shadowHome } from './home.js';
import { OIL_GOODS, USEFUL_GOODS } from '../data/goods.js';
import { PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { BALLAST_HOLD } from './economy.js';
import { inspectionThreshold } from './incidents.js';
import { sealedTransponder } from './tech.js';
import { bigReady } from './bigjob.js';
import { seizureFine, FINE_SHARE } from './shady.js';
import { money, pctOf, dec, numMax1 } from './format.js';
import { COURSE, COURSE_WORDS, courseDue, courseOpen, standOn, lagOn, otherRoad } from './course.js';
import { threatTo } from './closeness.js';
import { PACT, buysLeft } from './pact.js';
import { SHOW, showOf, showOpen, entriesOf } from './boatshow.js';
import { warMoves, blockBites, contestable, MOVE_OF } from './warroom.js';
import { PERKS } from './perks.js';

const D = HOURS_PER_DAY;
const MONTH = 365 / 12 * D;

export const ADVISOR_IDS = ['petruta', 'max', 'grace', 'leo', 'viktor'];
// Chemin de chaque conseiller : « riche » (finir le plus riche, et qu'aucun autre ne gagne avant) ou une victoire.
// Échange du propriétaire 2026-12-21 (« la domination, c'est surtout racheter et les actionnaires : Mako sur la
// domination, et Petruța conseillère générale, qui en sait plus sur tout ») : Petruța mène « Le plus riche » et
// présente la visite, Max mène « Seul maître à bord ». Chaque route reste celle de sa victoire ; les paroles sont dans
// la voix de qui la mène.
export const ADVISOR_PATH = { petruta: 'riche', max: 'domination', grace: 'reputation', leo: 'legend', viktor: 'shadow' };

// Seuils des étapes, des paroles et des conseils du mois (propositions approuvées le 2026-12-07, le 2026-12-08 et le
// 2026-12-22).
export const ADVISE = {
  // La route : ce qui franchit une étape.
  onTime: 3, onTimeLeo: 5, // livraisons à l'heure d'affilée (Leo : le record des livraisons à l'heure compte dès le premier jour)
  loadedRun: 3,           // voyages chargés d'affilée
  cleanRun: 3,            // Grace : livraisons sans cargaison ☣ d'affilée
  ports: 10,              // Leo : ports vus
  growTo: 3,              // Petruța et Leo : grandir jusqu'au niveau 4 du bureau (indice 3)
  // Une étape qui traîne laisse passer la suivante au bout de tant de mois (« When a step takes a year or depends on luck,
  // the advisor gives you the next one meanwhile ») : wait.luck, celles qui attendent une date ou la chance ; wait.basic,
  // les gestes de base ; wait.grow, celles qui demandent de grandir. Elle reste « en cours » sur la carte.
  wait: { luck: 1, basic: 3, grow: 6 },
  juneFrom: 1, juneFromGrace: 3, // la réunion des actionnaires, rappelée un mois avant (Grace : trois, le temps de monter sa réputation)
  listFrom: 0.5,          // Viktor : la liste noire, rappelée à la moitié de l'infamie qui y mène
  againDays: 25,          // l'étape en cours dite depuis moins que ça n'est pas redite quand son moment vient
  quietDays: 20,          // un conseiller qui vient de parler ne donne pas de conseil du mois (un message par mois, sauf urgence)
  // Les paroles de moments et les conseils.
  endMonths: 15,          // Petruța (le plus riche) : « un an et trois mois avant la fin » (parties à durée fixe)
  rivalAt: 0.75,          // Petruța (le plus riche) : un concurrent à 75 % d'une victoire (l'alerte officielle), comment le freiner
  holdMonths: 3,          // Grace et Leo : mois tenus (réputation 100, cinq records)
  emptyShare: 0.3, emptyDays: 90, emptyMin: 3, // conseil : part des voyages à vide sur 90 jours (au moins 3 voyages)
  // Navires « aller simple » (Clement 2026-12-13 : « me dire de ne pas aller à vide de port en port avec un pétrolier et un
  // frigorifique, ce n'est pas malin ») : leurs contrats paient déjà le retour à vide (BALLAST_HOLD de toutes leurs cales à
  // oneWay ou plus : pétroliers, chimiquiers, gaziers, frigorifiques, transporteurs de voitures). Leurs voyages à vide ne
  // comptent ni pour le conseil ni pour l'étape « Plein à l'aller et au retour » ; leurs voyages chargés, si.
  oneWay: 1.3,
  // Conseil : le navire le moins rentable depuis son achat (choix du propriétaire 2026-12-09 : les pertes sur six mois
  // accusaient les longues routes juste avant la paie). Jugé parmi les navires gardés yieldMonths mois ou plus, s'il y en
  // a yieldShips : moins de yieldShare fois la rentabilité médiane de la flotte, ou en perte depuis l'achat. Au plus tous
  // les yieldEvery mois, et jamais le même navire deux fois dans l'année.
  yieldShips: 3, yieldMonths: 6, yieldShare: 0.5, yieldEvery: 6,
  worn: 60,               // conseil : un navire sous 60 % d'état
  // Conseil : pourquoi la confiance ou la vertu a baissé le mois dernier (choix du propriétaire 2026-12-13). Une baisse
  // nette d'au moins fallMin points, la cause qui a le plus pesé ; la même cause pas redite avant fallEvery mois.
  fallMin: 2, fallEvery: 3,
  idleCash: 0.2,          // Petruța : trésorerie au-delà de 20 % de la valeur nette, sans dette
  recordNear: 0.1,        // Leo : un concurrent à moins de 10 % d'un de vos records
  log: 12,                // paroles gardées dans le carnet du conseiller
  tipFrom: 1,             // pas de conseil du mois avant la fin du premier mois de jeu (2026-12-08 : 3 → 1, les conseils disent quoi faire)
  parcelDays: 10,         // Viktor : un navire à quai dans un port louche, ou qui y arrive dans les 10 jours
  listedDays: 7,          // Viktor : ce qui change sur la liste noire (dénonciations, QG stratégique), dit une semaine après la scène
  pullMin: 1,             // Grace, conseil maritime : un concurrent qui a fait descendre l'ordre des mers d'un point ou plus sur 12 mois
  charterShare: 0.5,      // Grace, conseil maritime : la moitié des voyages chargés des six derniers mois en marchandises utiles
  remindMonths: 3, remindLast: 6, // l'étape en cours redite en conseil du mois au plus une fois tous les trois mois (la dernière : six)
  leadEvery: 6,           // qui mène (sim/closeness.js threatTo) : dit au plus tous les six mois, quand le meneur ou son chemin change
};

// L'état du conseiller d'une compagnie d'un joueur (nouvelle partie : Petruța, pas encore choisie). route : l'étape en cours
// de « La route » ({ key, since, t, mark } : son nom, le jour où elle s'est ouverte, la dernière fois qu'elle a été dite, le
// relevé pris à l'ouverture), qui n'avance que vers l'avant ; steps : les étapes franchies, une fois pour toutes, quel que
// soit le conseiller ({ nom: true }) ; cues : le dernier moment dit de chaque étape (la réunion de juin de telle année…) ;
// hit : le dernier coup du QG stratégique subi dont il a parlé (son numéro).
export const newAdvisor = (picked = false) => ({ id: 'petruta', picked, changed: null, done: {}, unread: picked, log: [], tip: null, recs: [], watch: {}, route: null, steps: {}, cues: {}, hit: 0, bigSaid: null, said: {}, gangs: {}, course: null, lead: null });

// ---------- Changement libre, une fois par mois ----------
const monthIndex = (t) => { const d = dateOf(t); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
export const canChange = (state, c) => c.advisor?.changed == null || monthIndex(c.advisor.changed) !== monthIndex(state.t);
// Le premier jour du mois qui suit le dernier changement (date à afficher sur la carte).
export function nextChange(c) {
  const t = c.advisor.changed, d = dateOf(t);
  return t + (Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - d.getTime()) / 3600e3;
}

// Choisir (ou garder) un conseiller. Le premier choix ne compte pas comme un changement. La route du nouveau conseiller
// commence à sa première étape pas encore faite (la fenêtre de choix la fait dire) ; ses paroles déjà méritées sont
// passées sans un mot.
export function chooseAdvisor(state, companyId, id) {
  const c = state.companies[companyId], A = c?.advisor;
  if (!A || !ADVISOR_PATH[id]) return { ok: false };
  if (A.picked && id !== A.id && !canChange(state, c)) return { ok: false, why: 'Un seul changement par mois.' };
  if (A.picked && id !== A.id) A.changed = state.t;
  const fresh = !A.picked || id !== A.id;
  A.id = id;
  A.picked = true;
  A.unread = false;
  if (fresh) {
    A.done = A.done?.oneWay ? { oneWay: true } : {}; // le retour à vide normal n'est expliqué qu'une fois par partie
    for (const s of momentsOf(state, c, id)) if (s.test()) A.done[s.key] = true;
    A.recs = recordsHeld(state, c.id);
    A.watch = rivalMarks(state, c);
    A.tip = null;
    const R = routeOf(state, c, id);
    tick(A, R);
    A.cues = {};
    openStep(state, c, R, 0);
    (A.said ??= {}).spoke = state.t; // la fenêtre de choix fait dire l'étape (ui/advisors.js)
    judgeCourse(state, c); // la carte du nouveau conseiller dit tout de suite où en est la compagnie sur son chemin
  }
  return { ok: true, fresh };
}

// ---------- Les paroles de moments (sans liste sur la carte) ----------
// Ce que la route ne dit pas déjà : un concurrent à portée, le compte à rebours qui démarre, les mois tenus, les années
// sur la liste noire. key ; label (titre de la parole) ; test() ; say() ; again : la parole se ré-arme quand le moment ne
// tient plus (compte à rebours perdu). Une étape finie ne parle pas ici : la route annonce la suivante.
const step = (key, label, test, say, opts = {}) => ({ key, label, test, say, ...opts });
const heldMonths = (state, hold) => (hold ? (state.t - hold.since) / MONTH : 0);
const monthsLeft = (state) => (state.settings.duration * 365 * D - state.t) / MONTH;
const holdMonthsOf = (days) => Math.round(days / 365 * 12);
const rankOf = (state, c) => {
  const own = netWorth(state, c.id);
  return 1 + activeCompanies(state).filter((o) => o.id !== c.id && netWorth(state, o.id) > own).length;
};

function momentsOf(state, c, id) {
  const path = ADVISOR_PATH[id];
  if (path === 'riche') {
    // Petruța ne loue presque jamais : « Bine » est son plus grand compliment (le propriétaire, 2026-12-15), gardé pour
    // les grands moments (la première place du classement).
    const solo = activeCompanies(state).length < 2;
    return [
      ...(solo ? [] : [step('first', 'Numéro un du classement', () => rankOf(state, c) === 1,
        () => 'Numéro un. … Bine. Maintenant, l\'écart : des cales pleines, des contrats enchaînés. Pas un navire qui dort.')]),
      ...(state.settings.duration ? [step('end', `${ADVISE.endMonths} mois avant la fin`, () => monthsLeft(state) <= ADVISE.endMonths, () => {
        const left = Math.max(1, Math.round(monthsLeft(state)));
        const lead = activeCompanies(state).filter((o) => o.id !== c.id).sort((a, b) => netWorth(state, b.id) - netWorth(state, a.id))[0];
        if (!lead || rankOf(state, c) === 1) return `${left} mois avant la fin. Vous êtes numéro un. … Gardez la tête : des contrats sûrs. Pas de pari.`;
        return `${left} mois avant la fin. ${lead.name} vaut ${money(netWorth(state, lead.id) - netWorth(state, c.id))} de plus que vous. … Les gros contrats. Et vendez ce qui ne rapporte pas.`;
      })] : []),
    ];
  }
  if (path === 'domination') {
    // Max, le courtier : le dernier concurrent encore debout.
    const R = dominationRivals(state, c);
    return [
      step('last', 'Un seul concurrent encore debout', () => R.out > 0 && R.left.length === 1,
        () => `Plus qu'un, capitaine : ${R.left[0].name} ! Ne lui laissez pas le temps de respirer, c'est le dernier article du catalogue.`),
    ];
  }
  if (id === 'grace') {
    const months = holdMonthsOf(VICTORY.repHoldDays);
    return [
      step('rep', 'Réputation 100 : la tenue commence', () => !!c.repHold,
        () => `Réputation parfaite, capitaine, quelle fierté ! Tenez-la ${months} mois. Sous 100, vous aurez ${VICTORY.repHoldGrace} jours pour y revenir.`, { again: true }),
      step('hold', `${ADVISE.holdMonths} mois tenus`, () => heldMonths(state, c.repHold) >= ADVISE.holdMonths,
        () => `${ADVISE.holdMonths} mois tenus, magnifique ! Plus que ${months - ADVISE.holdMonths}, et vous serez la compagnie la plus respectée des mers.`, { again: true }),
      // Le conseil attend la mesure du joueur (séance de l'année ou d'urgence) : celle qui sert le mieux maintenant.
      step('voice', 'Le Conseil vous donne sa voix', () => councilWaits(state, c.id), () => councilAdvice(state, c), { again: true }),
    ];
  }
  if (id === 'leo') {
    const months = holdMonthsOf(VICTORY.legendHoldDays);
    return [
      step('hold0', `${VICTORY.legendRecords} records : la tenue commence`, () => !!c.legendHold,
        () => `${VICTORY.legendRecords} records ! Moi, j'en avais ${VICTORY.legendRecords + 1} à votre âge. Tenez-les ${months} mois : on va essayer de vous en prendre un.`, { again: true }),
      step('hold', `${ADVISE.holdMonths} mois tenus`, () => heldMonths(state, c.legendHold) >= ADVISE.holdMonths,
        () => `${ADVISE.holdMonths} mois avec ${VICTORY.legendRecords} records. Moi, je n'ai jamais lâché les miens. Encore ${months - ADVISE.holdMonths} : défendez le plus fragile.`, { again: true }),
    ];
  }
  // viktor : une autre compagnie qui pourrait gagner tire plus fort sur l'ordre des mers (la jauge, ses paliers et les
  // alertes à 75 et 90 % ont déjà leurs annonces : rien de plus ici).
  const lead = shadowLead(state, c);
  return [
    // Sur la liste noire, les autres frappent sans retenue (dénonciation à la douane, coups sous la table sans fuite ni coup
    // bas : sim/warroom.js) ; dit une fois, une semaine après la scène de la liste.
    step('listed', 'Sur la liste', () => !!c.blacklisted && state.t - (c.blacklisted.t ?? 0) >= ADVISE.listedDays * D,
      () => 'Sur la liste, on vous vise sans remords. Vos affaires noires, dans un vieux petit cargo discret. Et au QG stratégique, prenez la sûreté.', { go: 'war' }),
    step('rival', 'Un autre tire plus fort', () => shadowSet(c) && !!lead.best && lead.best.pull > lead.mine,
      () => `${lead.best.c.name} fait plus descendre l'ordre des mers que vous : la victoire serait pour ${lead.best.c.name}. Plus d'affaires, plus souvent.`), // une fois (la page de la flotte fantôme suit la course)
  ];
}

// Grace, quand le conseil attend la mesure du joueur : un concurrent qui fait tomber l'ordre des mers → la chasse aux
// trafics ; le concurrent le plus près d'une victoire sur des navires usés → les inspections ; une flotte qui porte surtout
// des marchandises utiles → la charte. Le joueur choisit dans la fenêtre du conseil.
function councilAdvice(state, c) {
  const rivals = activeCompanies(state).filter((r) => r.id !== c.id);
  const puller = rivals.map((r) => ({ r, p: pullOf(state, r.id) })).filter((x) => x.p >= ADVISE.pullMin).sort((a, b) => b.p - a.p)[0];
  if (puller) return `Le Conseil vous donne sa voix ! La « Chasse aux trafics » ferait fouiller partout les cales de ${puller.r.name}, qui tire l'ordre des mers vers le bas.`;
  const kinds = Object.keys(VICTORY_INFO).filter((k) => victoryOn(state, k));
  const lead = rivals.map((r) => ({ r, f: Math.max(0, ...kinds.map((k) => victoryProgress(state, r, k).frac)) })).sort((a, b) => b.f - a.f)[0];
  const fleet = lead && shipsOf(state, lead.r.id), worn = fleet ? fleet.filter((s) => s.condition < inspectionThreshold((state.t - s.builtT) / (365 * D))).length : 0;
  if (lead?.f > 0 && worn && worn >= fleet.length / 3) return `Le Conseil vous donne sa voix ! Les « Inspections dans tous les ports » retiendraient à quai les navires usés de ${lead.r.name}, le plus près d'une victoire.`;
  const trips = shipsOf(state, c.id).flatMap((s) => (s.st?.trips || []).filter((tr) => tr.d0 >= state.t - 6 * MONTH && tr.kind !== 'lest'));
  if (trips.length && trips.filter((tr) => USEFUL_GOODS.includes(tr.good)).length >= ADVISE.charterShare * trips.length) return `Le Conseil vous donne sa voix ! Vous portez surtout des marchandises utiles : la « Charte des cargaisons propres » les paie ${pctOf(COUNCIL.charter)} de plus.`;
  return 'Le Conseil vous donne sa voix ! Prenez la mesure qui gêne vos concurrents plus que vous : navires usés, trafics, ou cargaisons polluantes.';
}

// ---------- Relevés de la flotte ----------
// Rentabilité depuis l'achat (choix du propriétaire 2026-12-09 : « souligner le moins rentable depuis le début ») : le
// chiffre de Bureau › Résultats › Par navire, tri « Rentabilité » (sim/core.js shipYield). Seuls les navires gardés
// ADVISE.yieldMonths mois ou plus sont jugés : sur une longue route, le fret n'est compté qu'à la livraison.
const judged = (state, c) => shipsOf(state, c.id).map((s) => ({ s, f: shipYield(state, s) })).filter((x) => x.f.annual != null && x.f.days >= ADVISE.yieldMonths * 365 / 12);
// Le moins rentable, s'il traîne loin derrière la flotte (moins de la moitié de la médiane) ou perd de l'argent ; mid : la
// rentabilité médiane de la flotte jugée.
function worstShip(state, c) {
  const xs = judged(state, c).sort((a, b) => a.f.annual - b.f.annual);
  if (xs.length < ADVISE.yieldShips) return null;
  const m = xs.length >> 1, mid = xs.length % 2 ? xs[m].f.annual : (xs[m - 1].f.annual + xs[m].f.annual) / 2;
  return xs[0].f.result < 0 || xs[0].f.annual < ADVISE.yieldShare * mid ? { ...xs[0], mid } : null;
}
// Un navire dont toutes les cales sont payées pour le retour à vide (ADVISE.oneWay).
const oneWay = (s) => SHIP_TYPES[s.type].holds.every((h) => (BALLAST_HOLD[h] || 1) >= ADVISE.oneWay);
// Les voyages de la flotte, sans les retours à vide des navires « aller simple » : leur contrat les a déjà payés.
const fleetTrips = (state, c) => shipsOf(state, c.id).flatMap((s) => (s.st?.trips || []).filter((tr) => !(tr.kind === 'lest' && oneWay(s))));
const isEmpty = (tr) => tr.kind === 'lest' && !tr.colis; // un colis caché à bord, c'est un voyage qui paie
// Voyages des 90 derniers jours : nombre, et à vide.
function recentTrips(state, c) {
  const trips = fleetTrips(state, c).filter((tr) => tr.d0 >= state.t - ADVISE.emptyDays * D);
  return { n: trips.length, empty: trips.filter(isEmpty).length };
}
// Les derniers départs chargés d'affilée.
function loadedRun(state, c) {
  const trips = fleetTrips(state, c).sort((a, b) => b.d0 - a.d0), i = trips.findIndex(isEmpty);
  return i < 0 ? trips.length : i;
}
// Le plus petit navire de la flotte (jauge) : relevé à l'ouverture de l'étape « Échanger pour plus gros ».
const gtOf = (s) => SHIP_TYPES[s.type].gt;
function smallest(state, c) {
  const s = shipsOf(state, c.id).sort((a, b) => gtOf(a) - gtOf(b))[0];
  return s ? { id: s.id, gt: gtOf(s), t: state.t } : null;
}
// Ce petit navire est parti, et un plus gros a été acheté depuis.
const tradedUp = (state, c, m) => !!m && !shipsOf(state, c.id).some((s) => s.id === m.id) && shipsOf(state, c.id).some((s) => (s.boughtT ?? 0) >= m.t && gtOf(s) > m.gt);

// Ports noirs où la compagnie a au moins `star` étoiles (sim/mafia.js), son port de l'ombre d'abord.
const starPorts = (c, star) => darkPorts().filter((p) => starAt(c, p) >= star).sort((a, b) => shadowHome(c, b) - shadowHome(c, a) || starAt(c, b) - starAt(c, a));
// La meilleure étoile de la compagnie, et où.
const bestStar = (c) => darkPorts().map((p) => ({ p, s: starAt(c, p) })).sort((a, b) => b.s - a.s)[0];
// Prête pour la fin de la flotte fantôme : sur la liste noire, ✮4 dans chaque pays sous embargo (sim/victory.js).
const shadowSet = shadowReady;

// ---------- La route : les étapes de chaque conseiller ----------
// key ; name (carte) ; goal (« Objectif », carte et fenêtre de choix) ; go : l'écran qu'ouvre « Montrez-moi »
// (ui/advisors.js) ; how() : « Comment ça marche », 40 mots au plus ; say() : ce que le conseiller dit à l'ouverture de
// l'étape (et en rappel, tous les trois mois au plus), 25 mots au plus : quoi faire, puis pourquoi ; prog() : où vous en
// êtes ; done() : franchie. Options : wait, les mois après lesquels l'étape suivante s'ouvre quand même (ADVISE.wait) ;
// cue(), le moment où l'étape compte (la réunion approche, le salon ouvre…) : une clé neuve la fait redire une fois, même
// passée ; early : son moment la fait dire même avant son tour ; now : sans attendre le calme ; mark(), un relevé gardé à l'ouverture. La dernière étape
// est la victoire elle-même : jamais franchie ici.
const stage = (key, name, goal, go, how, say, prog, done = () => false, opts = {}) => ({ key, name, goal, go, how, say, prog, done, ...opts });

// La réunion des actionnaires approche (fin juin, sim/pact.js) : l'année, du 1er du mois `before` mois avant, sinon null.
function juneOf(state, before) {
  const d = dateOf(state.t), m = d.getUTCMonth();
  return m >= PACT.month - before && m < PACT.month ? `june:${d.getUTCFullYear()}` : null;
}

// Les cinq bases, communes à toutes les victoires : elles font grandir une petite compagnie. Chacun les dit à sa manière.
// time(late) : late, la dernière livraison était en retard ; places(n) : la limite de navires des actionnaires.
const BASICS = {
  petruta: {
    time: (late) => (late ? 'En retard. La confiance 🤝 baisse : moins de contrats, crédit plus cher. … Ne prenez que ce que votre navire livre à temps.'
      : 'À l\'heure. C\'est comme ça que la confiance 🤝 monte : meilleurs contrats, crédit moins cher. … Ne prenez que ce que votre navire livre à temps.'),
    loaded: () => 'Un voyage à vide brûle du carburant et ne paie rien. … Avant d\'accepter une cargaison, regardez ce qui attend là où elle va.',
    places: (n) => `Vos actionnaires acceptent ${n} navires cette année. … Une place vide ne rapporte rien. Empruntez, si le navire gagne plus que le prêt ne coûte.`,
    june: () => 'Fin juin, les actionnaires se réunissent. … Promettez ce que vous tiendrez à coup sûr : de nouvelles places de navires s\'ouvrent le jour même.',
    trade: () => 'Les places sont rares. … Alors mettez-y de plus gros navires : vendez le plus petit, achetez-en un qui gagne plus.',
  },
  max: {
    time: (late) => (late ? 'En retard, capitaine ! La confiance 🤝, c\'est de l\'argent : meilleurs contrats, crédit moins cher. Ne signez que ce que votre navire livre à temps !'
      : 'À l\'heure, capitaine ! La confiance 🤝, c\'est de l\'argent : meilleurs contrats, crédit moins cher. Ne signez que ce que votre navire livre à temps !'),
    loaded: () => 'Un navire vide, capitaine, c\'est votre argent qui part en fumée ! Avant de signer, regardez ce qui attend à l\'arrivée : on revient plein !',
    places: (n) => `Vos actionnaires acceptent ${n} navires, capitaine, et une place vide ne rapporte rien ! Empruntez, tant que le navire gagne plus que le prêt ne coûte !`,
    june: () => 'Fin juin, capitaine, les actionnaires se réunissent ! Promettez ce que vous tiendrez à coup sûr : de nouvelles places de navires s\'ouvrent le jour même !',
  },
  grace: {
    time: (late) => (late ? 'Un retard, ça arrive ! La confiance 🤝 grandit à chaque livraison à l\'heure : meilleurs contrats, crédit moins cher. Prenez ceux que votre navire livre à temps !'
      : 'À l\'heure, bravo ! C\'est ainsi que la confiance 🤝 grandit : meilleurs contrats, crédit moins cher. Continuez à prendre les contrats que votre navire livre à temps !'),
    loaded: () => 'Vos navires peuvent gagner à l\'aller comme au retour ! Avant d\'accepter une cargaison, regardez ce qui attend là où elle va.',
    places: (n) => `Vos actionnaires acceptent ${n} navires, il reste de la place ! Empruntez l'esprit tranquille, si le navire gagne plus que le prêt ne coûte.`,
    june: () => `Fin juin, réunion des actionnaires ! Arrivez avec ${PACT.repHigh} de réputation : ils ajoutent une place de navire à tout ce que vous promettez.`,
  },
  leo: {
    time: () => `Moi, je n'étais jamais en retard. ${HONOURS.streak} livraisons à l'heure d'affilée, c'est un record, et votre compte commence aujourd'hui. Un seul retard : zéro.`,
    loaded: () => 'Moi, mes navires revenaient toujours pleins. Avant de signer, regardez ce qui attend à l\'arrivée : un voyage à vide ne paie rien.',
    places: (n) => `Moi, je n'ai jamais laissé une place vide. Vos actionnaires acceptent ${n} navires : empruntez, si le navire gagne plus que le prêt ne coûte.`,
    june: () => 'Moi, mes actionnaires m\'adoraient. Fin juin, promettez-leur ce que vous tiendrez à coup sûr : de nouvelles places de navires s\'ouvrent le jour même.',
  },
  viktor: {
    time: (late) => (late ? 'En retard. Bravo. La confiance 🤝 amène les contrats et le crédit pas cher, et il vous faut les deux jusqu\'à la liste noire.'
      : 'À l\'heure. Comme c\'est touchant. La confiance 🤝 amène les contrats et le crédit pas cher, et il vous faut les deux jusqu\'à la liste noire.'),
    places: (n) => `Remplissez vos ${n} places de vieux petits cargos. La douane les fouille moins, et en perdre un ne vous ruinera pas.`,
    june: () => 'Fin juin, vos actionnaires voudront une promesse. Donnez-leur la plus facile à tenir. Ils vous ouvrent des places de navires le jour même. Les naïfs.',
  },
};
// Les étapes de base d'un conseiller, prêtes à placer dans sa route.
function basicsOf(state, c, id) {
  const V = BASICS[id], late = hon(c).streak === 0 && (c.delivered || 0) > 0, k = id === 'leo' ? ADVISE.onTimeLeo : ADVISE.onTime;
  const limit = c.pact?.limit ?? PACT.charter, n = shipsOf(state, c.id).length;
  return {
    time: stage(id === 'leo' ? 'never-late' : 'time', id === 'leo' ? 'Jamais en retard' : 'À l\'heure', `${k} livraisons à l'heure d'affilée`, 'contracts',
      () => 'La confiance 🤝 compare vos livraisons à l\'heure à celles des autres, sur une dizaine de mois. Chaque offre montre l\'arrivée prévue, et « retard probable » quand votre navire ne peut pas y être à temps.',
      () => V.time(late),
      () => `À l'heure d'affilée : ${Math.min(hon(c).streak || 0, k)} / ${k}`,
      () => (hon(c).streak || 0) >= k, { wait: ADVISE.wait.basic }),
    loaded: V.loaded && stage('loaded', 'Plein à l\'aller et au retour', `${ADVISE.loadedRun} voyages chargés d'affilée`, 'sail',
      () => 'Dans Appareiller, le chiffre sur chaque port compte les contrats qui y attendent ce navire. Pétroliers, gaziers, frigorifiques et transporteurs de voitures rentrent à vide : leur contrat a déjà payé le retour.',
      V.loaded,
      () => `Voyages chargés d'affilée : ${Math.min(loadedRun(state, c), ADVISE.loadedRun)} / ${ADVISE.loadedRun}`,
      () => loadedRun(state, c) >= ADVISE.loadedRun, { wait: ADVISE.wait.basic }),
    places: stage('places', id === 'viktor' ? 'De vieux petits cargos' : 'Remplir ses places', 'Aucune place de navire vide', 'broker',
      () => (id === 'viktor'
        ? 'Une cale discrète se cache mieux : le courtier note la discrétion de chaque modèle, et un vieux petit cargo est le meilleur. Au-delà de la limite (Bureau › Actionnaires), les actionnaires prennent une part du bénéfice.'
        : 'Bureau › Actionnaires montre la limite de navires : au-delà, ils prennent une part du bénéfice. Bureau › Finances montre ce que coûte un prêt. Chez le courtier, les échelles disent à quoi sert chaque modèle.'),
      () => V.places(limit),
      () => `Navires : ${n} / ${limit}`,
      () => n >= limit, { wait: ADVISE.wait.basic }),
    june: stage('june', 'La promesse de juin', 'Signer une première promesse', 'pact',
      () => 'Chaque fin juin, vous promettez un résultat pour l\'année : bénéfice, respect, dividende ou honneurs. Plus elle est haute, plus elle ouvre de places. Rompue, elle coûte des places et de la confiance.',
      V.june,
      () => (c.pact?.open ? 'La réunion est ouverte' : 'Prochaine réunion : fin juin'),
      () => c.pact?.kind != null || !!c.pact?.last,
      { wait: ADVISE.wait.luck, early: true, cue: () => juneOf(state, id === 'grace' ? ADVISE.juneFromGrace : ADVISE.juneFrom) }),
  };
}

function routeOf(state, c, id) {
  const path = ADVISOR_PATH[id], B = basicsOf(state, c, id), H = hon(c), lv = levelOf(c);
  const levelGoal = (i) => `Niveau ${i + 1} du bureau : ${OFFICE_TIERS[i].name.toLowerCase()}`;
  const levelProg = (i) => () => `Niveau ${lv + 1} / ${i + 1} · actifs : ${money(assetWorth(state, c.id))} / ${money(OFFICE_TIERS[i].min)}`;
  if (path === 'riche') {
    // Petruța : peu de mots, des silences « … », toujours juste.
    const up = ADVISE.growTo, rivals = activeCompanies(state).length > 1 && VICTORY_KINDS.some((k) => victoryOn(state, k));
    return [
      B.time, B.loaded, B.places, B.june,
      stage('trade', 'Échanger pour plus gros', 'Remplacer votre plus petit navire', 'broker',
        () => 'Une place compte autant pour un petit navire que pour un grand. Bureau › Résultats › Par navire, tri « Rentabilité », dit lequel rapporte le moins. Le courtier reprend l\'ancien.',
        BASICS.petruta.trade,
        () => { const m = c.advisor.route?.mark, sh = m && shipsOf(state, c.id).find((x) => x.id === m.id); return sh ? `Le plus petit : le ${sh.name}` : 'Achetez-en un plus gros'; },
        () => lv >= VICTORY.repLevel || tradedUp(state, c, c.advisor.route?.key === 'trade' ? c.advisor.route.mark : null),
        { wait: ADVISE.wait.grow, mark: () => smallest(state, c) }),
      stage('bigger', 'Plus gros, pas plus nombreux', levelGoal(up), 'results',
        () => `Le niveau du bureau suit vos actifs : navires et trésorerie, moins les dettes. Au-delà de ${FLEET.free} navires, chacun de plus paie des frais de grande flotte ; un plus gros à la place d'un petit n'en ajoute pas.`,
        () => `Après ${FLEET.free} navires, chacun de plus coûte des frais de bureau. … Continuez à échanger pour plus gros. N'ajoutez pas.`,
        levelProg(up), () => lv >= up, { wait: ADVISE.wait.grow }),
      stage('image', 'Les honneurs valent de l\'argent', 'Un haut fait, un record ou un méfait', 'deeds',
        () => `Au classement, chaque haut fait, record ou méfait tenu ajoute une part de vos actifs à votre valeur : +${pctOf(imageFor(1))} pour un, +${pctOf(imageFor(3))} pour trois, jusqu'à +${pctOf(IMAGE.cap)}. Chacun donne aussi un avantage, écrit dessus.`,
        () => 'Chaque haut fait ou record fait valoir la compagnie plus cher. … Ouvrez les médailles, et prenez le plus proche.',
        () => `Distinctions : ${honoursHeld(state, c)} · image : +${pctOf(imageShare(state, c))} de vos actifs`,
        () => honoursHeld(state, c) >= 1, { wait: ADVISE.wait.grow }),
      ...(rivals ? [stage('block', 'Freiner celui qui mène', state.settings.duration ? 'Numéro un du classement à la date limite' : 'Numéro un du classement', 'war',
        () => 'Au QG stratégique, chaque coup vise une victoire : contester un record, semer le doute, barrer un rachat, faire tomber un contact. Le prix et l\'effet sont écrits avant de payer.',
        () => 'Si un concurrent gagne avant vous, être riche ne sert à rien. … Regardez qui mène, et freinez-le au QG stratégique.',
        () => (state.settings.duration ? `Rang : ${rankOf(state, c)} / ${activeCompanies(state).length} · ${Math.max(0, Math.round(monthsLeft(state)))} mois avant la fin` : `Rang : ${rankOf(state, c)} / ${activeCompanies(state).length}`))] : []),
    ];
  }
  if (path === 'domination') {
    // Max, le courtier (« capitaine », l'argent). « Seul maître à bord » : racheter ou briser tout le monde (choix du
    // propriétaire 2026-12-20, à la place des mers). Les tentatives de rachat s'accordent à la réunion de juin qui suit une
    // promesse de rachats tenue : il la fait promettre un an à l'avance.
    const R = dominationRivals(state, c), min = TAKEOVER.minLevel, n = R.counted.length, tries = buysLeft(c);
    // Le plus à portée : celui qu'on brise (endetté au-delà de sa limite, et l'on a le plus dépensé contre lui), sinon le
    // plus petit à côté de vous. Une phrase entière par cas.
    const prey = R.left.find((r) => overLimit(state, r) && breakerOf(state, r)?.c === c)
      || R.left.slice().sort((a, b) => sizeRatio(state, c, b) - sizeRatio(state, c, a))[0];
    const ratio = prey ? sizeRatio(state, c, prey) : 0;
    const out = (k) => () => {
      if (!prey) return `Concurrents éliminés : ${R.out} / ${n}`;
      if (overLimit(state, prey) && breakerOf(state, prey)?.c === c) return `Concurrents éliminés : ${Math.min(R.out, k)} / ${k} · ${prey.name} est à briser`;
      return `Concurrents éliminés : ${Math.min(R.out, k)} / ${k} · le plus à portée : ${prey.name}, vous pesez ${dec(Math.max(0, ratio), 1)} fois sa valeur nette`;
    };
    const promised = c.pact?.kind != null && c.pact.reward === 'buys';
    return [
      B.time, B.loaded, B.places, B.june,
      stage('level', 'Grossir jusqu\'aux rachats', levelGoal(min), 'broker',
        () => 'Vos actifs, ce sont vos navires et votre trésorerie, moins vos dettes. Vendez le plus petit navire, prenez-en un plus gros : il tient dans la même place, et il porte plus.',
        () => `Au niveau ${min + 1}, capitaine, vous pourrez racheter vos concurrents ! Il faut ${money(OFFICE_TIERS[min].min)} d'actifs : de plus gros navires, pas plus de navires.`,
        levelProg(min), () => lv >= min, { wait: ADVISE.wait.grow }),
      stage('promise', 'Promettre des rachats', 'Une promesse de rachats aux actionnaires', 'pact',
        () => `À la réunion de fin juin, choisissez « des rachats » plutôt que des navires. Tenue, la promesse vaut ${PACT.buys[0]} à ${PACT.buys[PACT.buys.length - 1]} tentatives, gardées tant qu'elles ne servent pas. Chaque offre ou créance en use une.`,
        () => 'En juin, promettez des rachats, pas des navires. Promesse tenue, vous pourrez faire des offres en juin suivant. Pensez un an à l\'avance, capitaine !',
        () => (promised ? 'Promesse de rachats en cours' : `Tentatives de rachat : ${tries}`),
        () => tries > 0 || promised || R.out > 0, { wait: ADVISE.wait.luck, cue: () => juneOf(state, ADVISE.juneFrom) }),
      stage('prey', 'Choisir sa proie', `Peser ${numMax1(TAKEOVER.size)} fois un concurrent`, 'rank',
        () => 'La médaille 🚩 compare votre taille à celle de chacun. Une bonne réputation retient ses actionnaires, une mauvaise les pousse à vendre. Plus vous attendez, plus il grandit et plus il coûte.',
        () => `Choisissez votre proie tant qu'elle est bon marché, capitaine : il faut peser ${numMax1(TAKEOVER.size)} fois sa valeur. Une mauvaise réputation la rend plus facile.`,
        () => (prey ? `${prey.name} : vous pesez ${dec(Math.max(0, ratio), 1)} / ${numMax1(TAKEOVER.size)} fois sa valeur` : `Concurrents éliminés : ${R.out} / ${n}`),
        () => R.out > 0 || ratio >= TAKEOVER.size),
      stage('offer', 'L\'offre', 'Racheter un premier concurrent', lv < min ? 'broker' : tries <= 0 ? 'pact' : 'rank',
        () => `Une offre va de +${pctOf(TAKEOVER.offerMin)} à +${pctOf(TAKEOVER.offerMax)} de sa valeur, plus ${pctOf(TAKEOVER.fee)} de frais à chaque tentative, même refusée. Vous reprenez ses navires et ses dettes. Après un refus, il faut attendre ${Math.round(TAKEOVER.waitDays / 30)} mois.`,
        () => (lv < min ? `Votre proie est à portée, capitaine ! Il vous manque le niveau ${min + 1} du bureau pour lui faire une offre : de plus gros navires d'abord !`
          : tries <= 0 ? 'Votre proie est à portée, capitaine, mais il vous faut une tentative : promettez des rachats en juin, et tenez parole !'
            : `La trésorerie est prête, capitaine ? Offrez au-dessus du prix : 10 % de plus, c'est environ ${Math.round(TAKEOVER.odds.offer * 10)} points de chance. Ils votent ${TAKEOVER.voteDays} jours plus tard.`),
        () => (Number.isFinite(tries) ? `Tentatives de rachat : ${tries}` : out(1)()),
        () => R.out >= 1, { cue: () => (lv < min ? null : tries > 0 ? `pret:${c.pact?.start?.t ?? 0}` : promised ? null : juneOf(state, ADVISE.juneFrom)) }),
      stage('break', 'Racheter ou briser', 'Deux concurrents éliminés', 'war',
        () => `La créance revient à qui a le plus dépensé contre lui en un an. Il a ${BREAK.graceDays} jours pour ramener sa dette sous sa limite. Elle use une tentative et vous coûte ${BREAK.virtue} points de vertu.`,
        () => 'Trop gros pour être racheté, capitaine ? Brisez-le ! Frappez ses affaires jusqu\'à ce que sa dette dépasse sa limite, puis déposez votre créance : pas de vote.',
        out(Math.min(2, n)), () => R.out >= Math.min(2, n)),
      stage('door', 'Garder sa porte', 'Racheter ou briser tous vos concurrents', 'finance',
        () => `Chaque concurrent en moins rend les autres prudents, et ils vous frappent ensemble. Celui qui a le plus dépensé contre vous peut vous briser si votre dette passe votre limite. Un concurrent trop gros se brise de la même façon.`,
        () => 'Tout est à vendre, capitaine, nous aussi ! Gardez votre dette sous votre limite de crédit : au-dessus, un concurrent peut nous prendre sans vote.',
        out(n)),
    ];
  }
  if (id === 'grace') {
    const months = holdMonthsOf(VICTORY.repHoldDays), grace = VICTORY.repHoldGrace, deeds = deedCount(c), had = H.deeds || {};
    const cheated = Object.values(c.clients || {}).reduce((k, r) => k + (r.incidents || 0), 0), show = showOf(state), up = VICTORY.repLevel;
    const near = () => DEED_IDS.filter((d) => !had[d]).map((d) => ({ d, p: DEEDS[d].progress(state, c) })).filter((x) => !x.p.impossible).sort((a, b) => b.p.frac - a.p.frac)[0];
    return [
      B.time,
      stage('denounce', 'Dénoncer les tricheurs', 'Un chargeur malhonnête dénoncé', 'deeds',
        () => 'Votre réputation est la plus basse de vos deux notes : la confiance 🤝 et la vertu 💚. Quand un chargeur paie mal, la fenêtre de paiement propose de le dénoncer. Il ne travaillera plus avec vous pendant des mois.',
        () => `Votre autre note, c'est la vertu 💚, ce que pense la presse. Un chargeur vous triche ? Dénoncez-le : la vertu monte, et ${HONOURS.denounce} font un haut fait !`,
        () => `Chargeurs dénoncés : ${H.denounced} / ${HONOURS.denounce}`,
        () => H.denounced > 0, { wait: ADVISE.wait.luck, now: true, cue: () => (cheated ? `cheat:${cheated}` : null) }),
      B.loaded, B.places, B.june,
      stage('clean', 'Laisser les ☣', `${ADVISE.cleanRun} livraisons d'affilée sans cargaison ☣`, 'contracts',
        () => `☣, c'est le pétrole, les produits raffinés, la chimie et les engrais. Une seule cargaison remet « ${DEEDS.merspropres.name} » à zéro. Céréales, café, fruits et bois font aussi monter la vertu 💚.`,
        () => `À paie égale, laissez la cargaison ☣ : ${HONOURS.seasYears} ans sans en porter et ${HONOURS.seasDeliveries} livraisons font un haut fait, et le compteur tourne !`,
        () => `« ${DEEDS.merspropres.name} » : ${DEEDS.merspropres.progress(state, c).text}`,
        () => (H.seasDeliveries || 0) >= ADVISE.cleanRun || !!had.merspropres, { wait: ADVISE.wait.basic }),
      stage('show', 'Le salon naval', 'Présenter un navire au défilé', 'show',
        () => `Les inscriptions ouvrent ${SHOW.notice} jours avant le 1er janvier : ${SHOW.max} navires au plus, à quai dans le port du salon ce jour-là. Un navire récent et en bon état reçoit plus d'ancres ⚓.`,
        () => `Le salon naval ouvre le 1er janvier ! Inscrivez votre plus beau navire et réparez sa coque avant : ${HONOURS.pavois} Pavillons d'honneur font un haut fait.`,
        () => `Pavillons d'honneur : ${H.showWins || 0} / ${HONOURS.pavois}`,
        () => entriesOf(state, c.id).length > 0 || (H.showWins || 0) > 0, { wait: ADVISE.wait.luck, cue: () => (showOpen(state) ? `show:${show.t}` : null) }),
      stage('grow', 'De plus gros navires', levelGoal(up), 'broker',
        () => 'Le niveau du bureau suit vos actifs : navires et trésorerie, moins les dettes. Un plus gros navire tient dans la même place qu\'un petit. Un équipage apprend en mer : le vendre avec son navire, c\'est recommencer.',
        () => `De plus gros navires maintenant, jusqu'au niveau ${up + 1} ! Et gardez les équipages qui apprennent : ${HONOURS.school} équipages formés font un autre haut fait.`,
        levelProg(up), () => lv >= up, { wait: ADVISE.wait.grow }),
      stage('spotless', 'Une année sans tache', `Le haut fait « ${DEEDS.sanstache.name} »`, 'deeds',
        () => `Un retard, une détention, une amende, une marée noire ou un contrat abandonné remet le compte à zéro. Gagné, ce haut fait vous prête ${pctOf(PERKS.credit)} de votre flotte en plus.`,
        () => (lv >= HONOURS.cleanLevel ? `Niveau ${HONOURS.cleanLevel + 1} ! Maintenant, ${Math.round(HONOURS.cleanDays / 30)} mois sans incident : réparez tôt, laissez les délais trop serrés. La banque vous prêtera plus, aussi !`
          : `${Math.round(HONOURS.cleanDays / 30)} mois sans incident font un haut fait dès le niveau ${HONOURS.cleanLevel + 1} : réparez tôt, laissez les délais trop serrés. Le compte tourne déjà !`),
        () => `« ${DEEDS.sanstache.name} » : ${DEEDS.sanstache.progress(state, c).text}`,
        () => !!had.sanstache, { wait: ADVISE.wait.luck }),
      stage('deeds', `Les ${VICTORY.repDeeds} hauts faits`, `${VICTORY.repDeeds} hauts faits`, 'deeds',
        () => `La réputation s'arrête à ${REP_BASE_CAP} ; chacun de vos ${VICTORY.repDeeds} premiers hauts faits relève ce plafond d'un point. Avec ${COUNCIL.rep} de réputation et ${COUNCIL.deeds} hauts faits, la mieux notée siège au Conseil maritime et choisit la mesure de l'année.`,
        () => (deeds >= 2 ? `${deeds} hauts faits, magnifique ! Il en faut ${VICTORY.repDeeds} : ouvrez la médaille 🌟, choisissez le plus proche, et mettez vos navires dessus.`
          : `Il vous faut ${VICTORY.repDeeds} hauts faits, et vous allez y arriver ! Ouvrez la médaille 🌟, choisissez le plus proche, et mettez vos navires dessus.`),
        () => { const x = near(); return x ? `Hauts faits : ${deeds} / ${VICTORY.repDeeds} · le plus proche : ${DEEDS[x.d].name} (${x.p.text})` : `Hauts faits : ${deeds} / ${VICTORY.repDeeds}`; },
        () => deeds >= VICTORY.repDeeds),
      stage('hold', 'Tenir 100', `Réputation 100 et niveau ${up + 1}, puis ${months} mois à 100`, 'war',
        () => `Sous 100, vous avez ${grace} jours pour y revenir, sinon le compte repart de zéro. Si on sème le doute contre vous, il attend seulement. Au Conseil maritime, votre voix peut ajouter ${COUNCIL.backBoost} points pendant ${COUNCIL.backDays} jours.`,
        () => `À 100, il faut tenir ${months} mois ! Des concurrents voudront vous salir : prenez dès maintenant le service de presse, il adoucit leurs attaques.`,
        () => {
          const rep = Math.floor(c.reputation ?? 0);
          return c.repHold ? `Réputation ${rep} · niveau ${lv + 1} / ${up + 1} · ${Math.floor(heldMonths(state, c.repHold))} / ${months} mois` : `Réputation ${rep} · niveau ${lv + 1} / ${up + 1}`;
        }),
    ];
  }
  if (id === 'leo') {
    const n = recordCount(state, c.id), need = VICTORY.legendRecords, months = holdMonthsOf(VICTORY.legendHoldDays), up = ADVISE.growTo;
    const prog = (k) => () => `Records : ${n} / ${k}`, seen = (c.portsServed || []).length;
    // Une collection tenue par une autre compagnie encore là ne se prend plus : son étape n'a plus lieu d'être.
    const taken = (rid) => { const o = state.companies[recordHolder(state, rid)?.holder]; return !!o && o.id !== c.id && !o.bankrupt; };
    return [
      B.time, B.loaded,
      stage('ports', 'Un nouveau port', `${ADVISE.ports} ports vus`, 'contracts',
        () => `« ${RECORDS.ports.name} » : un port compte dès que vous y faites affaire, et ce record compte pour deux. Il supprime aussi vos droits de port. La page de la médaille 🏆 liste les ports qui manquent.`,
        () => `Moi, j'ai pris un café dans chaque port. À paie égale, choisissez un port que vous n'avez jamais vu : les ${PORT_IDS.length} comptent pour deux records.`,
        () => `Ports vus : ${seen} / ${PORT_IDS.length}`,
        () => seen >= ADVISE.ports, { wait: ADVISE.wait.luck }),
      B.places, B.june,
      stage('bigger', 'Grandir d\'abord', levelGoal(up), 'broker',
        () => 'Le niveau du bureau suit vos actifs : navires et trésorerie, moins les dettes. Un plus gros navire tient dans la même place qu\'un petit : vendez le plus petit, achetez-en un plus récent et plus gros.',
        () => `Moi, j'ai d'abord grandi. Les records tombent devant de grands navires modernes : échangez les petits contre de plus gros, jusqu'au niveau ${up + 1}.`,
        levelProg(up), () => lv >= up, { wait: ADVISE.wait.grow }),
      stage('coup', 'Le grand voyage', 'Un premier record', 'records',
        () => `« ${RECORDS.coup.name} » : le plus gros bénéfice sur un seul voyage. La cale doit être remplie à ${pctOf(HONOURS.solidFill)} au moins, et le record reste à vous jusqu'à ce qu'un concurrent fasse mieux.`,
        () => `Moi, un seul voyage m'a rendu célèbre. Remplissez votre plus gros navire pour une longue route : ${money(HONOURS.coup)} sur un voyage, c'est un record.`,
        () => `Meilleur voyage : ${money(H.bestTrip || 0)} / ${money(HONOURS.coup)}`,
        () => n >= 1, { wait: ADVISE.wait.grow }),
      stage('families', 'Un de chaque', 'Un deuxième record', 'broker',
        () => `« ${RECORDS.familles.name} » : ${HONOURS.families} familles de navires en même temps, chacune gardée ${Math.round(HONOURS.solidDays / 30)} mois. Chaque famille ouvre d'autres marchandises, et donc d'autres records.`,
        () => `Moi, j'ai tout piloté. Prochain navire, prenez une famille que vous n'avez pas : ${HONOURS.families} familles gardées ${Math.round(HONOURS.solidDays / 30)} mois font un record.`,
        prog(2), () => n >= 2 || taken('familles'), { wait: ADVISE.wait.grow }),
      stage('gap', 'Le plus petit écart', `${need} records en même temps`, 'records',
        () => `La page de la médaille 🏆 donne la barre de chaque record, qui le tient et où vous en êtes. Pour prendre un record, faites plus que son détenteur ; une collection reste au premier qui la complète. Il en faut ${need} sur ${RECORD_IDS.length}.`,
        () => 'Moi, je connaissais toujours l\'écart. Ouvrez la médaille 🏆, et visez le record où vous êtes le plus près.',
        prog(need), () => n >= need),
      stage('hold', 'Les garder', `Garder ${need} records ${months} mois`, 'records',
        () => `Tout le monde est prévenu et vise votre record le plus fragile. Contesté au QG stratégique, un record reste à vous, mais s'il vous en reste moins de ${need} sûrs, le compte à rebours attend que vous refassiez la preuve. Un record de plus vous en protège. Les avocats du QG adoucissent les enquêtes officielles.`,
        () => `${need} records, ${months} mois. Moi, je surveillais le deuxième. Défendez le record où un concurrent est le plus proche : faites-en plus, il reste à vous.`,
        () => (c.legendHold ? `Records : ${n} / ${need} · ${Math.floor(heldMonths(state, c.legendHold))} / ${months} mois` : prog(need)())),
    ];
  }
  // viktor (étoiles de la Mafia, choix du propriétaire 2026-12-10, sim/mafia.js) : les colis (le revenu de la voie, ✮2 avec un
  // gang), les services (✮3 : ses affaires s'ouvrent), une première affaire noire, préparer la liste noire AVANT d'y tomber
  // (douze affaires pour les quatre ✮4, au moins 8 d'infamie chacune : on la franchit toujours avant la fin), puis ✮3 et ✮4
  // dans les quatre pays sous embargo, et l'ordre des mers à tenir. Les petits cargos (famille « divers ») sont les moins
  // contrôlés à la douane et prennent la plupart des affaires noires. Depuis un port de l'ombre, le gang vous voit ✮2
  // d'emblée : l'étape des colis compte alors les colis livrés. Les nombres en toutes lettres (« trois affaires, un service,
  // un colis », « deux services et un colis ») suivent MAFIA.ladder.
  const kinds = Object.values(DARK_KINDS).map((k) => k.infamy), home = darkPorts().find((p) => shadowHome(c, p));
  const lead = shadowLead(state, c), v = orderOf(state), fam = familyIn(c).length, two = MAFIA.ladder[1].parcel, inf = infamyTotal(c);
  const best = bestStar(c), months = Math.round(VICTORY.shadowHoldDays / 30), all = DARK_FLAGS.length;
  const three = DARK_FLAGS.filter((f) => starIn(c, f) >= 3).length, p2 = starPorts(c, 2)[0], p3 = starPorts(c, 3)[0];
  return [
    B.time,
    stage('parcels', 'Les colis', home ? `Livrer ${two} colis discrets` : `✮2 avec un gang : ${two} colis partis de sa ville`, 'parcels',
      () => 'Onglet Contrats des ports louches, « Propositions discrètes ». Plus la douane d\'arrivée est sévère, plus le colis paie et plus elle fouille ; pris, il coûte au moins trois fois sa paie. Un vieux petit cargo le cache mieux.',
      () => (home ? `Un colis se cache en plus d'une cargaison : un voyage, payé deux fois. Livrez-en ${two}. Qu'on voie si vous tenez.`
        : `Un colis se cache en plus d'une cargaison : un voyage, payé deux fois. ${two} colis partis de la même ville, et son gang se souvient.`),
      () => {
        if (home) return `Colis livrés : ${Math.min(H.parcels, two)} / ${two}`;
        return best.s > 0 ? `${portName(best.p)} : ✮${best.s} ${STAR_NAMES[best.s]}` : 'Gangs : ils ne vous connaissent pas';
      },
      () => (home ? H.parcels >= two : !!p2), { wait: ADVISE.wait.basic }),
    B.places, B.june,
    stage('services', 'Les services', '✮3 avec un gang', 'parcels',
      () => 'À ✮2, un gang demande des services : un prêt, une enveloppe, une planque. Peu payés, peu risqués, sans infamie. À quai chez lui, cales vides, vos contacts mettent un à six jours à chercher.',
      () => (p2 ? `Deux étoiles à ${portName(p2)}. Navire vide, à leur quai, « Activer vos contacts ». Deux services et un colis, et ils vous confient du vrai travail.`
        : `Toujours pas d'étoile. ${two} colis partis de la même ville sous embargo, et son gang se souvient de vous. Après, on parlera services.`),
      () => (p2 ? `${portName(p2)} : ✮${starAt(c, p2)} ${STAR_NAMES[starAt(c, p2)]}` : 'Aucun gang à ✮2'),
      () => !!p3),
    stage('dark', 'La première affaire noire', 'Livrer une affaire noire', 'parcels',
      () => 'Un navire à quai chez eux, cales vides, et vous voyez ce qu\'ils proposent. La paie, la date limite et le risque de fouille sont écrits avant de prendre. En retard, elle ne paie rien et coûte une mission.',
      () => (p3 ? `Trois étoiles à ${portName(p3)}. Lisez le risque de fouille avant de prendre une affaire. Bas, vous y allez. Haut, vous laissez : refuser ne coûte rien.`
        : 'Lisez le risque de fouille avant de prendre une affaire noire. Bas, vous y allez. Haut, vous laissez : refuser ne coûte rien.'),
      () => (H.darkDone > 0 ? 'Affaire noire : faite' : 'Affaire noire : pas encore'),
      () => H.darkDone > 0),
    stage('list', 'Avant la liste noire', `Infamie ${BLACKLIST.infamy} : la liste noire`, 'misdeeds',
      () => `Une affaire noire ajoute ${Math.min(...kinds)} à ${Math.max(...kinds)} d'infamie, une cargaison sous sanctions ${SANCTION.infamy}. Sur la liste, les ports qui appliquent les sanctions se ferment et seule la banque de l'ombre prête. Les chargeurs louches, eux, ne regardent plus votre réputation.`,
      () => `À ${BLACKLIST.infamy} d'infamie, la liste noire. Pour toujours. Avant : vos navires hors des ports qui vont fermer, et votre dette sous ${pctOf(SHADOW_BANK.credit)} de la flotte.`,
      () => `Infamie : ${Math.round(inf)} / ${BLACKLIST.infamy}`,
      () => !!c.blacklisted, { wait: ADVISE.wait.luck, early: true, cue: () => (inf >= ADVISE.listFrom * BLACKLIST.infamy ? 'moitie' : null) }),
    stage('three', 'Les autres pays', `✮3 en Iran, au Venezuela, en Russie et en Corée du Nord`, 'gangs',
      () => 'Chaque pays sous embargo a ses gangs, qui vous jugent à part. ✮2 : deux colis partis de la même ville. ✮3 : deux services et un colis. La Russie compte depuis n\'importe laquelle de ses villes.',
      () => (all - three === 1 ? 'Un pays manque encore. Recommencez là-bas : colis, services, trois étoiles.'
        : all - three === 2 ? 'Deux pays manquent encore. Recommencez là-bas : colis, services, trois étoiles.'
          : 'Un pays ne suffit pas. Recommencez dans les autres : colis, services, trois étoiles.'),
      () => `✮3 : ${three} / ${all} pays`, () => three >= all),
    stage('four', 'Les quatrièmes étoiles', '✮4 en Iran, au Venezuela, en Russie et en Corée du Nord', 'gangs',
      () => 'À ✮4, vous êtes de la famille : personne ne fouille plus vos navires dans la ville. Sur la liste noire, la grosse affaire de l\'année vous y attend. Prise par la douane, une affaire noire coûte une étoile ; à ✮3, seulement vos missions vers ✮4.',
      () => 'Maintenant, les quatrièmes étoiles, un gang à la fois. Trois affaires, un service, un colis. Pris une seule fois, tout est à refaire.',
      () => `De la famille : ${fam} / ${all} pays`, () => fam >= all && !!c.blacklisted),
    stage('order', 'Tenir le désordre', `L'ordre des mers à ${VICTORY.shadowOrder}, tenu ${months} mois`, 'shadow',
      () => `Chaque affaire noire livrée fait descendre l'ordre des mers, et il remonte seul chaque mois. À ${VICTORY.shadowOrder}, le compte à rebours démarre. Au bout, la compagnie qui l'a le plus fait descendre en ${ORDER.pullMonths} mois gagne, avec ses quatre ✮4.`,
      () => `Les quatre. Continuez à livrer, petits risques seulement : l'ordre des mers doit rester à ${VICTORY.shadowOrder} pendant ${months} mois, une seule prise peut tout recommencer.`,
      () => (shadowSet(c) ? `Ordre des mers : ${Math.round(v)} → ${VICTORY.shadowOrder} · traction : ${lead.text}` : `Ordre des mers : ${Math.round(v)} → ${VICTORY.shadowOrder} · de la famille : ${fam} / ${all} pays`)),
  ];
}

// Une étape vue faite l'est pour de bon, quel que soit le conseiller (A.steps).
function tick(A, R) { for (const s of R) if (!A.steps[s.key] && s.done()) A.steps[s.key] = true; }
// La première étape pas encore franchie à partir de `from` (la dernière ne l'est jamais).
const openAt = (A, R, from) => { let i = Math.min(from, R.length - 1); while (i < R.length - 1 && A.steps[R[i].key]) i++; return i; };
// Quand une étape qui traîne laisse la place à la suivante (wait ; Infinity : jamais).
const stageEnd = (A, s) => (s.wait ? A.route.since + s.wait * MONTH : Infinity);
// Ouvrir une étape : son relevé pris maintenant, son moment déjà là compté comme dit.
function openStep(state, c, R, from) {
  const A = c.advisor, s = R[openAt(A, R, from)], cue = s.cue?.();
  A.route = { key: s.key, since: state.t, t: state.t, ...(s.mark ? { mark: s.mark() } : {}) };
  if (cue) A.cues[s.key] = cue;
  return s;
}
// La route d'un conseiller pour la carte et la fenêtre de choix : nom et objectif de chaque étape, l'étape en cours
// (gardée pour le conseiller de la compagnie, calculée pour un autre), son explication, l'avancement, l'écran à ouvrir. ok :
// franchie ; une étape passée sans l'être encore (une date, la chance, une croissance) reste en cours.
export function advisorRoute(state, c, id = c.advisor.id) {
  const R = routeOf(state, c, id), A = c.advisor;
  const own = id === A.id ? R.findIndex((s) => s.key === A.route?.key) : -1, at = own >= 0 ? own : openAt(A, R, 0);
  return { at, stages: R.map((s) => ({ key: s.key, name: s.name, goal: s.goal, ok: !!A.steps[s.key] || s.done() })), how: R[at].how(), say: R[at].say(), prog: R[at].prog(), go: R[at].go };
}
// Le titre d'une parole d'étape (« Étape 2 / 5 · La première affaire noire »).
export const stageTitle = (route) => `Étape ${route.at + 1} / ${route.stages.length} · ${route.stages[route.at].name}`;

// Avancement vers le chemin du conseiller : la victoire (0..1), ou le rang au classement (« Le plus riche », Petruța).
export function advisorGoal(state, c) {
  const path = ADVISOR_PATH[c.advisor.id];
  if (path === 'riche') return { path, rank: rankOf(state, c), of: activeCompanies(state).length };
  return { path, frac: victoryProgress(state, c, path).frac, on: victoryOn(state, path) };
}

// ---------- Petruța (le plus riche) : un concurrent à 75 % d'une victoire, et comment le freiner ----------
// Une phrase par victoire, sur la carte (« À freiner »), après « qui mène » et à la mise en garde.
const BLOCK_HOW = {
  domination: 'Au QG stratégique, barrez ses rachats ou frappez ses affaires : endetté au-delà de sa limite, il se brise.',
  reputation: 'Semez le doute au QG stratégique : son compte à rebours attend que les points perdus soient revenus.',
  legend: 'Contestez un de ses records au QG stratégique : son compte à rebours attend qu\'il refasse la preuve.',
  shadow: 'Faites tomber un de ses contacts au QG stratégique : son compte à rebours attend qu\'il regagne l\'étoile.',
};
// Trop tôt pour ce coup (sim/warroom.js blockBites, choix du propriétaire 2026-12-23) : quand il servira, et quoi faire d'ici là.
const BLOCK_EARLY = {
  domination: () => 'Frappez ses affaires au QG stratégique : trop endetté, il se brise. Barrez ses rachats quand il peut en faire un.',
  reputation: () => `Le doute ne l'arrête qu'après ses ${VICTORY.repDeeds} hauts faits. D'ici là, gardez votre coup du QG stratégique.`,
  legend: (state, r) => (recordCount(state, r.id) < VICTORY.legendRecords ? `Battez un de ses records. L'enquête du QG stratégique attendra ses ${VICTORY.legendRecords} records : chacun ne se conteste qu'une fois.`
    : !contestable(state, r).length ? 'Battez un de ses records : tous ont déjà été contestés une fois au QG stratégique.'
      : 'Battez un de ses records. Il en a de trop : une enquête du QG stratégique n\'arrêterait pas encore son compte à rebours.'),
  shadow: () => 'Prévenez la douane de ses cargaisons noires. Au QG stratégique, ses contacts ne tombent qu\'une fois ✮4 dans les quatre pays, une fois par pays.',
};
// Comment freiner cette compagnie sur ce chemin, aujourd'hui.
export const blockHow = (state, r, kind) => (blockBites(state, r, MOVE_OF[kind]) ? BLOCK_HOW[kind] : BLOCK_EARLY[kind](state, r));
// Concurrents passés à 75 % (ou plus) d'une victoire : { 'id:victoire': true }.
function rivalMarks(state, c) {
  const out = {};
  for (const r of activeCompanies(state)) {
    if (r.id === c.id) continue;
    for (const [kind, step] of Object.entries(r.victoryMarks || {})) if (step >= 1 && victoryOn(state, kind)) out[`${r.id}:${kind}`] = true;
  }
  return out;
}
// Concurrents à surveiller (carte de Petruța, « Le plus riche ») : à 75 % ou plus d'une victoire.
export const rivalsToBlock = (state, c) => Object.keys(rivalMarks(state, c)).map((k) => {
  const [id, kind] = k.split(':');
  const r = state.companies[+id];
  return { rival: r, kind, frac: victoryProgress(state, r, kind).frac };
});

// ---------- Le conseil du mois ----------
// Au plus un, le plus utile d'abord, seulement quand un test se déclenche ; jamais le même deux mois de suite (pas de
// rengaine : le mois suivant, un autre conseil ou rien). 25 mots au plus : le geste, puis la cause dans CETTE partie.
// ---------- Pourquoi une note baisse ----------
// Choix du propriétaire 2026-12-13 : « c'est un jeu de gestion, avec beaucoup de règles à digérer. Pas « améliorez votre
// vertu », mais pourquoi elle baisse et comment elle remonte. » Le bilan du mois écoulé (company.standingLast, sim/game.js)
// donne la cause qui a le plus pesé ; FALL_DO dit quoi faire contre elle. Les causes sont les libellés de changeTrust /
// changeVirtue (sim/core.js) ; une cause absente d'ici reçoit ce qui fait remonter la note (FALL_UP).
const FALL_DO = {
  'retards': 'Prenez des contrats avec quelques jours de marge.',
  'cargaisons avariées': 'Réparez vos navires usés : la cargaison s\'y abîme plus souvent.',
  'détentions': 'Passez au chantier avant un port strict : les inspecteurs retiennent les navires usés.',
  'simple coque': 'Renforcez au chantier la coque de votre vieux pétrolier.',
  'pannes sèches': 'Faites le plein avant de partir : Appareiller montre ce que demande la route.',
  'contrats abandonnés': 'Ne signez que ce que votre navire peut livrer.',
  'naufrages': 'Réparez les vieux navires, et lisez les risques de la route avant de partir.',
  'navires détournés': 'Contournez les zones de pirates, en rouge sur la carte.',
  'saisies de la banque': 'Gardez de la trésorerie : trop de découvert, et la banque saisit un navire.',
  'marchandise louche': 'Laissez les lots douteux des ports louches.',
  [BACK_TO_TARGET]: 'Livrez à l\'heure à chaque voyage : la confiance finit toujours par suivre votre fiabilité.',
  'doute semé': 'Prenez le service de presse au QG stratégique : il adoucit la prochaine attaque.',
  'QG stratégique': 'C\'est le prix de votre dernier coup contre un concurrent.',
  'pétrole': 'Préférez les céréales, le café, les fruits ou le bois au pétrole.',
  'affaires noires': 'Compensez avec des cargaisons utiles : les affaires noires se savent, même sans preuve.',
  'contrebande': 'Lisez le risque de fouille avant de prendre un colis.',
  'douanes et amendes': 'Lisez le risque de douane avant de signer.',
  'marées noires': 'Réparez vos pétroliers usés, ou renforcez leur coque au chantier.',
  'scandales': 'Au QG stratégique, passez par la voie officielle : elle ne s\'ébruite jamais.',
  'coups bas': 'Au QG stratégique, passez par la voie officielle.',
  'faux certificats': 'Réparez le navire, plutôt que d\'acheter un certificat.',
  'infamie': 'Moins d\'affaires noires : l\'infamie plafonne vos deux notes, pour de bon.',
};
const FALL_UP = {
  confidence: 'Livrez à l\'heure : c\'est ce qui la fait remonter.',
  virtue: 'Portez des céréales, du café, des fruits ou du bois : ces cargaisons la font remonter.',
};
// La plus forte baisse nette du mois écoulé (au moins ADVISE.fallMin points) et la cause qui a le plus pesé, si elle n'a
// pas été dite depuis ADVISE.fallEvery mois. La lente dérive (conduite propre, oubli) n'est pas une cause ; le retour
// vers la cible, si : la note revient vers ce que vaut la fiabilité.
function fallOf(state, c) {
  const L = c.standingLast, said = c.advisor.said || {};
  if (!L) return null;
  return ['confidence', 'virtue'].map((key) => {
    const by = L[key] || {}, net = Object.values(by).reduce((a, b) => a + b, 0);
    const src = Object.entries(by).filter(([k, v]) => v < 0 && (!STANDING_DRIFT.has(k) || k === BACK_TO_TARGET)).sort((a, b) => a[1] - b[1])[0]?.[0];
    return { key, n: Math.round(-net), src };
  }).filter((x) => x.src && x.n >= ADVISE.fallMin && state.t - (said[`fall:${x.key}:${x.src}`] ?? -1e9) >= ADVISE.fallEvery * MONTH)
    .sort((a, b) => b.n - a.n)[0] || null;
}

// Les conseils communs, dans la voix de chaque conseiller (choix du propriétaire, 2026-12-07 : « Viktor presque jamais
// aimable, voire moqueur ; Grace toujours positive » ; Leo parle toujours de lui ; Petruța, peu de mots, des silences « … »,
// rarement positive, toujours juste, choix du propriétaire 2026-12-15).
const VOICE = {
  // Chaque conseil ouvre sur ce qu'il faut faire, puis pourquoi (choix du propriétaire, 2026-12-08 : « au lieu de dire ce
  // qu'il ne faut pas faire, dire quoi faire »). Jamais de Viktor sur les voyages à vide : ses affaires noires viennent aux
  // navires qui déchargent ou attendent vides à quai, et un colis caché à bord compte comme un chargement.
  empty: {
    max: (e, n) => `Prenez une cargaison qui finit là où une autre attend, capitaine : ${e} voyages sur ${n} sont partis à vide ces trois derniers mois !`,
    petruta: (e, n) => `Prenez une cargaison qui finit là où une autre attend. … ${e} voyages sur ${n} à vide, ces trois derniers mois.`,
    grace: (e, n) => `Prenez une cargaison qui finit là où une autre attend, et chaque retour paiera ! ${e} voyages sur ${n} à vide, ces trois derniers mois.`,
    leo: (e, n) => `Prenez une cargaison qui finit là où une autre attend. ${e} voyages sur ${n} à vide en trois mois ? Moi, je revenais toujours plein.`,
  },
  // Le navire le moins rentable depuis son achat (s : son nom ; le chiffre suit, rentWhy).
  rent: {
    max: (s) => `Remplacez le ${s}, capitaine : sa place rapporterait plus avec un plus gros navire !`,
    petruta: (s) => `Remplacez le ${s}. … Sa place rapporterait plus avec un plus gros navire.`,
    grace: (s) => `Et si le ${s} laissait sa place ? Un plus gros navire rapporterait plus !`,
    leo: (s) => `Remplacez le ${s} par plus gros. Moi, je ne gardais que des gagnants.`,
    viktor: (s) => `Remplacez le ${s}. Les autres paient pour lui.`,
  },
  // Le premier départ à vide d'un navire « aller simple » (choix du propriétaire 2026-12-13 : « que le joueur comprenne
  // qu'il ne fait pas une bêtise : selon les navires, c'est normal »). Une fois par partie, quel que soit le conseiller.
  oneWay: {
    max: () => 'Un retour à vide, capitaine ? Avec ce navire, c\'est normal : son contrat a déjà payé le retour. Cargos, vraquiers et porte-conteneurs, eux, reviennent pleins !',
    petruta: () => 'Un retour à vide. … Avec ce navire, c\'est normal : son contrat a payé le retour. Cargos, vraquiers et porte-conteneurs, eux, reviennent pleins.',
    grace: () => 'Un retour à vide, et tout va bien : le contrat de ce navire a déjà payé le retour ! Cargos, vraquiers et porte-conteneurs, eux, reviennent pleins.',
    leo: () => 'Un retour à vide ? Mes pétroliers en faisaient tout le temps : leur contrat avait payé le retour. Mes cargos et mes vraquiers, eux, revenaient pleins.',
    viktor: () => 'Un retour à vide. Ne vous excusez pas : le contrat de ce navire a payé le retour. Un cargo, lui, trouve toujours un colis à porter.',
  },
  // Combien la note a perdu le mois dernier et pourquoi (fallOf), après le geste (FALL_DO). Pas de Viktor : l'ombre se moque de l'image.
  fall: {
    max: (key, n, src) => (key === 'virtue' ? `Vous avez perdu ${n} points de vertu, capitaine (${src}) !` : `Vous avez perdu ${n} points de confiance, capitaine (${src}) !`),
    petruta: (key, n, src) => (key === 'virtue' ? `… ${n} points de vertu en moins (${src}).` : `… ${n} points de confiance en moins (${src}).`),
    grace: (key, n, src) => (key === 'virtue' ? `${n} points de vertu perdus (${src}), et vite rattrapés !` : `${n} points de confiance perdus (${src}), et vite rattrapés !`),
    leo: (key, n, src) => (key === 'virtue' ? `${n} points de vertu perdus (${src}). Moi, jamais.` : `${n} points de confiance perdus (${src}). Moi, jamais.`),
  },
  worn: {
    max: (s) => `Réparez le ${s} au prochain chantier, capitaine : un navire usé tombe plus souvent en panne, et les inspecteurs le retiennent !`,
    petruta: (s) => `Réparez le ${s} au prochain chantier. … Un navire usé casse plus souvent, et les inspecteurs le retiennent.`,
    grace: (s) => `Offrez un passage au chantier au ${s} : un navire usé casse plus souvent, et les inspecteurs le retiennent. Il repartira comme neuf !`,
    leo: (s) => `Réparez le ${s} au prochain chantier : un navire usé casse, et les inspecteurs le retiennent. Les miens brillaient comme ma première coupe.`,
    viktor: (s) => `Réparez le ${s}. Usé, il casse, et les inspecteurs le retiennent. Un vieux cargo, oui. Une épave, non.`,
  },
  // Qui mène (leadLine) : r, la compagnie ; p, la victoire qu'elle approche. Puis comment la freiner (blockHow).
  lead: {
    max: (r, p) => `Ouvrez l'œil, capitaine : ${r} mène, vers « ${p} ».`,
    petruta: (r, p) => `${r}. En tête, vers « ${p} ». …`,
    grace: (r, p) => `${r} mène, vers « ${p} », mais rien n'est joué !`,
    leo: (r, p) => `${r} mène, vers « ${p} ». Ça me rappelle moi.`,
    viktor: (r, p) => `${r} mène, vers « ${p} ». Ils se croient arrivés.`,
  },
  // Un coup du QG stratégique vient de vous toucher : l'ouverture, avant ce qu'il arrête et la réponse la plus rapide (hitLine).
  hit: {
    max: 'On nous attaque, capitaine !',
    petruta: 'On vous attaque. …',
    grace: 'Courage, capitaine !',
    leo: 'Moi aussi, on m\'attaquait.',
    viktor: 'On vous frappe. Vous comptez, enfin.',
  },
  // Le cap (farWarning) : la compagnie est vraiment loin derrière sur le chemin du conseiller. open : qui mène (r) sur quel
  // chemin (p) ; road : l'autre chemin (p) où elle est dans la course, et le conseiller qui y mène (who), dit seulement
  // s'il existe (choix du propriétaire 2026-12-18 : « sinon, aucun intérêt à changer »).
  far: {
    max: {
      open: (r, p) => `À ce rythme, ${r} gagne « ${p} » avant vous, capitaine.`,
      road: (p, who) => `Si l'argent ne suit pas : sur « ${p} », vous êtes dans la course. ${who} saurait vous y mener.`,
    },
    petruta: {
      open: (r, p) => `${r}. Loin devant vous, sur « ${p} ». …`,
      road: (p, who) => `Sur « ${p} », vous êtes dans la course. … ${who} vous y mènerait.`,
    },
    grace: {
      open: (r, p) => `Capitaine, ${r} a pris une belle avance sur « ${p} », mais rien n'est joué !`,
      road: (p, who) => `Et entre nous, sur « ${p} », vous êtes dans la course : ${who} saurait vous y mener !`,
    },
    leo: {
      open: (r, p) => `${r} vous a largement distancé sur « ${p} ». Moi, personne ne me distançait.`,
      road: (p, who) => `Sur « ${p} », vous êtes dans la course. ${who} vous y mènerait. Moins bien que moi.`,
    },
    viktor: {
      open: (r) => `${r} vous laisse loin derrière dans l'ombre. Je m'en doutais.`,
      road: (p, who) => `Sur « ${p} », vous êtes encore dans la course. Allez voir ${who}. Je ne vous retiendrai pas.`,
    },
  },
};
// Le chiffre du navire le moins rentable (f : sim/core.js shipYield ; mid : la médiane de la flotte jugée).
const rentWhy = (f, mid) => (f.result < 0 ? `Il a perdu ${money(-f.result)} depuis son achat.` : `Il rapporte ${pctOf(f.annual)} de son prix par an, les autres environ ${pctOf(mid)}.`);

// Qui mène (sim/closeness.js threatTo), et pourquoi, en phrases entières (chacune se traduit seule) ; sans le
// seuil (choix du propriétaire 2026-12-18 : « inutile que le conseiller dise le seuil lui-même »). Sur la carte
// (« En tête ») : la parole, elle, dit seulement qui mène et comment le freiner.
export function leadWhy(state, F) {
  const x = F.info, n = F.c.name, out = [];
  if (F.kind === 'domination') {
    if (!x.left) return [`${n} a racheté ou brisé tous ses concurrents.`];
    out.push(!x.held ? `${n} n'a encore racheté ni brisé personne, mais il grossit.`
      : x.held === 1 ? `${n} a déjà racheté ou brisé un concurrent.` : `${n} a déjà racheté ou brisé ${x.held} concurrents.`);
    out.push(x.level >= 1 ? 'Son bureau a le niveau des rachats.' : 'Son bureau grandit vers le niveau des rachats.');
  } else if (F.kind === 'legend') {
    out.push(!x.held ? `${n} ne tient encore aucun record, mais s'approche de plusieurs.`
      : x.held === 1 ? `${n} tient déjà un des ${VICTORY.legendRecords} records de la victoire.` : `${n} tient ${x.held} des ${VICTORY.legendRecords} records de la victoire.`);
  } else if (F.kind === 'reputation') {
    const r = Math.round(F.c.reputation);
    out.push(!x.done ? `${n} est à ${r} de réputation, sans haut fait encore.`
      : x.done === 1 ? `${n} est à ${r} de réputation, avec déjà un des ${VICTORY.repDeeds} hauts faits de la victoire.` : `${n} est à ${r} de réputation, avec ${x.done} des ${VICTORY.repDeeds} hauts faits de la victoire.`);
  } else if (!F.c.blacklisted) out.push(`${n} s'approche de la liste noire, et les gangs lui font confiance.`);
  else {
    out.push(!x.family ? `${n} est sur la liste noire, sans être encore de la famille (✮4) dans un des ${DARK_FLAGS.length} pays sous embargo.`
      : x.family === 1 ? `${n} est sur la liste noire, de la famille (✮4) dans un des ${DARK_FLAGS.length} pays sous embargo.` : `${n} est sur la liste noire, de la famille (✮4) dans ${x.family} des ${DARK_FLAGS.length} pays sous embargo.`);
  }
  if (x.parts.some((p) => p.key === 'hold' && p.frac > 0)) out.push('Son compte à rebours tourne déjà.');
  return out;
}
// Le 1er du mois : la concurrente qui approche d'une victoire avec de l'avance sur la compagnie, nommée par le conseiller quand elle change (ou son chemin), au plus
// tous les ADVISE.leadEvery mois, et comment la freiner (blockHow). Quand le coup du QG stratégique, trop tôt la première
// fois, se met à servir, il le redit sans attendre ces mois. Vrai si la parole est dite (elle prend la place du
// conseil du mois : une parole par mois).
function leadLine(state, notes, c) {
  const A = c.advisor, F = threatTo(state, c);
  if (!F) { A.lead = null; return false; }
  const who = `${F.c.id}:${F.kind}`, early = `${who}:tot`, key = blockBites(state, F.c, MOVE_OF[F.kind]) ? who : early;
  const now = key === who && A.lead?.key === early; // le coup sert enfin
  if (A.lead?.key === key || (!now && state.t - (A.said.lead ?? -1e9) < (ADVISE.leadEvery - 0.5) * MONTH) || spokeLately(state, A)) return false;
  A.lead = { key, t: state.t };
  A.said.lead = state.t;
  const text = [VOICE.lead[A.id](F.c.name, VICTORY_INFO[F.kind].name), blockHow(state, F.c, F.kind)].join(' ');
  A.tip = { t: state.t, key: 'lead', text, title: 'En tête', go: 'war' };
  speak(state, notes, c, text, 'En tête', { tip: 'lead', go: 'war' });
  return true;
}

// ---------- Un coup du QG stratégique vient de vous toucher ----------
// Choix du propriétaire 2026-12-22 : ce que le coup arrête, et la réponse la plus rapide, le jour même (le bandeau d'alerte
// dit qui et combien : sim/warroom.js launchWar). Rien pour un coup arrêté par une défense.
function hitLine(state, c, m) {
  if (m.move === 'contester') return c.legendHold
    ? [legendFrozen(state, c) ? `Une enquête vise votre record « ${RECORDS[m.record]?.name} » : votre compte à rebours attend.` : `Une enquête vise votre record « ${RECORDS[m.record]?.name} » : votre compte à rebours continue sans lui.`, 'Refaites la preuve, le record reste à vous.']
    : [`Une enquête vise votre record « ${RECORDS[m.record]?.name} ».`, 'Refaites la preuve, le record reste à vous.'];
  if (m.move === 'doute') {
    const official = m.route === 'official';
    if (c.repHold) return ['On sème le doute sur vous : votre compte à rebours attend.', official ? 'Livrez à l\'heure jusqu\'à revenir à 100.' : 'Portez des cargaisons utiles jusqu\'à revenir à 100.'];
    return official ? [`On sème le doute sur vous : ${m.points} points de confiance en moins.`, 'Des livraisons à l\'heure les ramènent.']
      : [`On sème le doute sur vous : ${m.points} points de vertu en moins.`, 'Des cargaisons utiles ou une aide d\'urgence les ramènent.'];
  }
  if (m.move === 'barrer') {
    const pts = c.voteMalus?.pts || 0;
    return [`Votre prochaine offre de rachat perd ${pts} points de chance.`, `Offrez ${pctOf(pts / 100 / TAKEOVER.odds.offer)} de plus, ou attendez le ${formatDate(m.until)}.`];
  }
  if (m.move === 'contact') return ['Un de vos gangs vous a lâché : une étoile de moins.', 'Regagnez-la avec des colis et des affaires.',
    ...(state.shadowHold ? ['Votre compte à rebours attend jusque-là.'] : [])];
  return [`On frappe vos affaires : environ ${money(m.loss || 0)} de pertes, en deux coups.`, 'Gardez votre dette sous votre limite de crédit.'];
}
const HIT_GO = { contester: 'records', doute: 'contracts', barrer: 'rank', contact: 'gangs', frapper: 'finance' };
function warHits(state, notes, c) {
  const A = c.advisor;
  for (const m of warMoves(state)) {
    if (m.target !== c.id || m.id <= (A.hit || 0)) continue;
    A.hit = m.id;
    if (!m.level || state.t - m.t > 2 * D) continue; // arrêté par une défense, ou d'avant ce conseiller
    speak(state, notes, c, [VOICE.hit[A.id], ...hitLine(state, c, m)].join(' '), 'QG stratégique', { go: HIT_GO[m.move] });
  }
}

// ---------- Le cap : vraiment loin derrière (sim/course.js) ----------
const PATH_ADVISOR = Object.fromEntries(Object.entries(ADVISOR_PATH).map(([id, p]) => [p, id]));
const FIRST = { max: 'Max', petruta: 'Petruța', grace: 'Grace', leo: 'Leo', viktor: 'Viktor' };
const roadName = (p) => (p === 'riche' ? 'Le plus riche' : VICTORY_INFO[p].name);
// Quoi faire sur la part de la victoire où le meneur a le plus d'avance (libellés de victoryProgress), en une phrase. Une
// part « Tenue » : le meneur tient déjà son compte à rebours, le geste est de le freiner (BLOCK_HOW). '' : « Le plus
// riche », qui n'a pas de parts. Une part absente d'ici : l'étape en cours de la route.
const LAG_MOVE = {
  riche: { '': () => 'De plus gros navires, des cales pleines, et un haut fait ou un record de plus.' },
  domination: { 'Concurrents éliminés': () => 'Promettez des rachats en juin, et visez le plus petit concurrent.' },
  reputation: {
    'Réputation': () => 'Remontez la plus basse de vos deux notes : votre réputation, c\'est elle.',
    'Hauts faits': () => 'Ouvrez la médaille 🌟, et visez le haut fait le plus proche.',
    'Niveau': () => 'De plus gros navires à la place des petits : le niveau du bureau suit vos actifs.',
  },
  legend: { 'Records détenus': () => 'Ouvrez la médaille 🏆, et visez le record où vous êtes le plus près.' },
  shadow: {
    'Sur la liste noire': () => `Enchaînez les affaires noires : à ${BLACKLIST.infamy} d'infamie, c'est la liste noire.`,
    'De la famille (✮4)': () => 'Montez vos étoiles, un gang à la fois : trois affaires, un service, un colis.',
    'Ordre des mers': () => 'Enchaînez les affaires noires : l\'ordre des mers remonte seul chaque mois.',
    'Traction sur 12 mois': () => `Enchaînez les affaires noires : celle qui tire le plus en ${ORDER.pullMonths} mois gagne.`,
  },
};
// Le relevé pour le chemin du conseiller, gardé pour sa carte : A.course = { word, path, t } (word null : pas de relevé,
// chemin fermé ou personne en face) ; rien avant le 18e mois.
function judgeCourse(state, c) {
  const A = c.advisor, path = ADVISOR_PATH[A.id];
  if (!courseOpen(state)) { A.course = null; return null; }
  const s = standOn(state, c, path);
  A.course = { word: s?.word || null, path, t: state.t };
  return s;
}
// La mise en garde, dans la voix du conseiller : qui mène, puis l'autre chemin si la compagnie y est dans la course, sinon
// quoi faire là où le meneur a le plus d'avance (LAG_MOVE).
function farWarning(state, c, s) {
  const A = c.advisor, path = ADVISOR_PATH[A.id], V = VOICE.far[A.id], open = V.open(s.best.c.name, roadName(path));
  const road = otherRoad(state, c, path, Object.values(ADVISOR_PATH));
  if (road) return [open, V.road(roadName(road), FIRST[PATH_ADVISOR[road]])].join(' ');
  const lag = lagOn(state, c, path, s.best);
  const R = advisorRoute(state, c);
  return [open, /Tenue$/.test(lag || '') ? BLOCK_HOW[path] : LAG_MOVE[path]?.[lag ?? '']?.() || `Votre étape en cours : « ${R.stages[R.at].name} ».`].join(' ');
}

// Le conseiller vient de parler : pas de conseil du mois en plus.
const spokeLately = (state, A) => state.t - (A.said?.spoke ?? -1e9) < ADVISE.quietDays * D;
function tips(state, c) {
  if (state.t < ADVISE.tipFrom * MONTH) return null; // la visite guidée et la première étape suffisent pour commencer
  const ships = shipsOf(state, c.id), A = c.advisor, out = [];
  // Le conseil propre à sa voie : une urgence (now : la dette, une créance), dite même si le conseiller vient de parler, ou
  // une occasion du moment (soon : un colis attend à quai) passe en premier, les autres après les conseils communs.
  const path = pathTip(state, c);
  if (path?.now || path?.soon) out.push(path);
  // Pourquoi la confiance ou la vertu a baissé le mois dernier, et quoi faire.
  const fall = VOICE.fall[A.id] && fallOf(state, c);
  if (fall) out.push({ key: `fall-${fall.key}`, mark: [`fall:${fall.key}:${fall.src}`], text: [FALL_DO[fall.src] || FALL_UP[fall.key], VOICE.fall[A.id](fall.key, fall.n, fall.src === BACK_TO_TARGET ? 'fiabilité face aux autres' : fall.src)].join(' ') });
  // Voyages à vide sur les 90 derniers jours.
  const t = recentTrips(state, c);
  if (VOICE.empty[A.id] && t.n >= ADVISE.emptyMin && t.empty / t.n >= ADVISE.emptyShare) out.push({ key: 'empty', go: 'sail', text: VOICE.empty[A.id](t.empty, t.n) });
  // Le navire le moins rentable depuis son achat : au plus tous les six mois, jamais le même deux fois dans l'année (mark :
  // les dates à garder dans A.said quand le conseil est dit).
  const w = worstShip(state, c), said = A.said || {};
  if (w && state.t - (said.rent ?? -1e9) >= ADVISE.yieldEvery * MONTH && state.t - (said[`rent:${w.s.id}`] ?? -1e9) >= 365 * D) out.push({ key: 'rent', go: 'results', text: [VOICE.rent[A.id](w.s.name), rentWhy(w.f, w.mid)].join(' '), mark: ['rent', `rent:${w.s.id}`] });
  // Un navire usé.
  const worn = ships.filter((s) => s.condition < ADVISE.worn && s.busyWhat !== 'réparation').sort((a, b) => a.condition - b.condition)[0];
  if (worn) out.push({ key: 'worn', go: `yard:${worn.id}`, text: VOICE.worn[A.id](worn.name) });
  if (path && !path.now && !path.soon) out.push(path);
  // En dernier : l'étape en cours de la route, redite avec l'avancement, au plus une fois tous les trois mois (A.route.t :
  // la dernière fois qu'elle a été dite ; la dernière étape : six), et pas si la suivante s'ouvre dans le mois.
  const R = advisorRoute(state, c), step = A.route && routeOf(state, c, A.id)[R.at], every = R.at === R.stages.length - 1 ? ADVISE.remindLast : ADVISE.remindMonths;
  if (step && state.t - A.route.t > (every - 0.5) * MONTH && stageEnd(A, step) - state.t > MONTH) out.push({ key: `stage-${R.stages[R.at].key}`, text: R.say, title: stageTitle(R), prog: R.prog, go: R.go, stage: true });
  const last = A.tip && state.t - A.tip.t <= 32 * D ? A.tip.key : null;
  const tip = out.find((x) => x.key !== last) || null;
  return tip && !tip.now && spokeLately(state, A) ? null : tip;
}

function pathTip(state, c) {
  const id = c.advisor.id, path = ADVISOR_PATH[id];
  if (path === 'riche') {
    // Petruța : la trésorerie qui dort. À la limite des actionnaires, un plus gros à la place d'un petit ; sinon, une place libre.
    const worth = netWorth(state, c.id);
    if (c.debt <= 0 && worth > 0 && c.cash > ADVISE.idleCash * worth) return { key: 'idle', go: 'broker', text: shipsOf(state, c.id).length >= Math.min(FLEET.free, c.pact?.limit ?? FLEET.free)
      ? `${money(c.cash)} qui dorment. … Vendez un petit navire, achetez-en un plus gros : plus de cale, même place.`
      : `${money(c.cash)} qui dorment, et une place de navire vide. … Remplissez-la, tant que les autres navires rapportent.` };
  } else if (path === 'domination') {
    // Max : votre dette d'abord (la porte s'ouvre aussi contre vous), puis un concurrent à briser, puis un qui s'en approche.
    const mine = creditLimit(state, c), top = breakerOf(state, c);
    if (top && c.debt > BREAK.watch * mine) return { key: 'ownDebt', now: true, go: 'finance', text: overLimit(state, c)
      ? `Remboursez, capitaine, tout de suite : votre dette dépasse votre limite de crédit, et ${top.c.name} peut nous briser !`
      : `Remboursez, capitaine : votre dette approche de votre limite de crédit. Au-dessus, ${top.c.name} pourra nous briser !` };
    if (levelOf(c) >= TAKEOVER.minLevel && !ownBreak(state, c.id)) {
      const over = activeCompanies(state).filter((r) => r.id !== c.id && overLimit(state, r));
      const mineToBreak = over.find((r) => breakerOf(state, r)?.c === c);
      if (mineToBreak) return { key: 'breakNow', now: true, go: 'rank', text: `Déposez votre créance, capitaine, au Classement : ${mineToBreak.name} doit plus que sa limite, et c'est nous qui avons le plus dépensé contre elle !` };
      const race = over[0], who = race && breakerOf(state, race);
      if (race && who) return { key: 'breakRace', go: 'war', text: `Frappez les affaires de ${race.name}, capitaine : elle doit plus que sa limite. Dépensez plus que ${who.c.name} contre elle, et la créance est à nous !` };
    }
  } else if (id === 'grace') {
    // L'ordre des mers en Eaux troubles : ce que la compagnie peut faire pour le remonter (sim/order.js ORDER.moves).
    if (orderOf(state) < ORDER.low[0]) return { key: 'order', go: 'shadow', text: 'Remontons l\'ordre des mers ! Une aide d\'urgence livrée à temps ou un tricheur dénoncé, et les pirates rôdent moins, les contrats premium reviennent.' };
    const oil = shipsOf(state, c.id).some((s) => (s.st?.trips || []).some((tr) => tr.d0 >= state.t - MONTH && OIL_GOODS.includes(tr.good)));
    if (oil) return { key: 'oil', go: 'contracts', text: 'Préférez les céréales, le café, les fruits ou le bois : ils font monter la vertu 💚. Chaque départ chargé de pétrole en coûte, laissez-le aux autres !' };
  } else if (id === 'leo') {
    let best = null;
    for (const rid of recordsHeld(state, c.id)) {
      const R = RECORDS[rid], rec = recordHolder(state, rid);
      if (R.binary || !(rec?.value > 0)) continue;
      for (const o of activeCompanies(state)) {
        if (o.id === c.id) continue;
        const v = R.value(state, o), gap = (rec.value - v) / rec.value;
        if (v < rec.value && gap <= ADVISE.recordNear && (!best || gap < best.gap)) best = { o, R, gap };
      }
    }
    if (best) return { key: 'near', go: 'records', text: `Creusez l'écart sur votre record « ${best.R.name} » : ${best.o.name} n'est plus qu'à ${pctOf(best.gap)}. À moi, personne n'a jamais rien pris.` };
  } else if (id === 'viktor') {
    // Un navire à quai dans un port louche, ou qui y arrive bientôt, sans colis à bord, alors que des colis y attendent :
    // le mieux payé.
    for (const s of shipsOf(state, c.id)) {
      if (s.contraband || sealedTransponder(s) || s.hijacked || s.seized) continue;
      const docked = s.status === 'port', p = docked ? s.port : s.status === 'sea' ? s.voyage?.to : null;
      if (!p || !SHADY_PORTS.includes(p) || (!docked && s.voyage.eta - state.t > ADVISE.parcelDays * D)) continue;
      const o = (state.offers || []).filter((x) => x.from === p && x.expires > state.t).sort((a, b) => b.pay - a.pay)[0];
      if (!o) continue;
      const go = `${docked ? 'load' : 'ship'}:${s.id}`;
      // Une prise qui coulerait la compagnie (FINE_SHARE.sink, sim/shady.js) : Viktor le dit, sans interdire (choix du propriétaire 2026-12-09).
      const fine = seizureFine(o.pay);
      if (fine > FINE_SHARE.sink * Math.max(1, assetWorth(state, c.id))) return { key: 'colis', soon: docked, go, text: `Des colis attendent à ${portName(p)}. Prenez un petit, vers une douane clémente. Le plus gros, pris, vous coûterait ${money(fine)}. Trop pour vous.` };
      return { key: 'colis', soon: docked, go, text: docked
        ? `Le ${s.name} est à quai à ${portName(p)}, sans colis. Le mieux payé rapporte ${money(o.pay)}. Lisez le risque de fouille, puis décidez.`
        : `Le ${s.name} arrive bientôt à ${portName(p)}. Des colis y attendent, jusqu'à ${money(o.pay)}. Prenez-en un avant de repartir.` };
    }
  }
  return null;
}

// ---------- Viktor : les gangs qui vous font confiance ----------
// Choix du propriétaire, 2026-12-10 (« il relance les joueurs comme un disque rayé ») : Viktor dit une seule fois par ville
// et par étoile gagnée (✮2, ✮3, ✮4, sim/mafia.js) ce que le gang vous ouvre, et c'est tout ; pour voir ses affaires, on va
// à quai. A.gangs : { port: étoile déjà dite }, jamais oubliée (une étoile perdue puis regagnée n'est pas redite). Une
// vendetta de la Mafia dans le pays : rien d'annoncé tant qu'elle dure, la ville est dite à sa fin. opened : l'étape de la
// route ouverte aujourd'hui ; si c'est elle qui explique cette étoile (les services à ✮2, l'affaire noire à ✮3) et nomme
// la ville, l'étoile n'est pas redite.
const darkTitle = 'Affaires noires';
const STAR_SAY = {
  2: (p, home) => (home ? `Chez vous, à ${portName(p)}, le gang vous voit déjà ✮2. Activez vos contacts à quai, cales vides : il aura des services à vous demander.` : `Les gens de ${portName(p)} vous voient ✮2, maintenant. Activez vos contacts à quai, cales vides : ils auront des services à vous demander.`),
  3: (p) => `${portName(p)} vous prend pour un associé : ✮3. Leurs affaires noires vous attendent à quai, cales vides.`,
  4: (p) => `À ${portName(p)}, vous êtes de la famille : ✮4. Personne n'y fouillera plus vos navires.`,
};
const STAR_STEP = { 2: 'services', 3: 'dark' };
function viktorDark(state, notes, c, opened) {
  const A = c.advisor, said = (A.said ??= {});
  if (Array.isArray(A.gangs)) A.gangs = Object.fromEntries(A.gangs.map((p) => [p, 2])); // ancienne liste des villes dites
  const heard = (A.gangs ??= {});
  // La levée des sanctions sur l'Iran et le Venezuela est annoncée (sim/events.js EMBARGO_LIFT) : les gangs restent.
  const lift = state.embargo?.next?.kind === 'lift' ? state.embargo.next : null;
  if (lift && state.t - (said[`levee:${lift.at}`] ?? -1e9) >= 365 * D) {
    said[`levee:${lift.at}`] = state.t;
    speak(state, notes, c, `L'Iran et le Venezuela sortent de l'embargo le ${formatDate(lift.at)}. Leurs gangs restent, vos étoiles aussi, et la victoire compte toujours les deux pays.`, darkTitle);
  }
  const named = opened && starPorts(c, 2)[0];
  for (const p of darkPorts()) {
    const s = starAt(c, p);
    if (s < 2 || s <= (heard[p] || 0) || vendettaOf(state, c, p)) continue;
    heard[p] = s;
    if (opened && opened === STAR_STEP[s] && p === (s === 3 ? starPorts(c, 3)[0] : named)) continue;
    speak(state, notes, c, STAR_SAY[s](p, shadowHome(c, p)), darkTitle, { go: 'gangs' });
  }
}

// ---------- Chaque jour ----------
// extra.prog : l'avancement, affiché à côté du titre dans son propre nœud de texte (traduit seul : un titre recollé
// « … · … · … » ne se traduirait pas) ; extra.go : l'écran qu'ouvre « Montrez-moi ».
function speak(state, notes, c, text, title, extra = {}) {
  const A = c.advisor;
  A.log.push({ t: state.t, id: A.id, title, text, ...(extra.prog ? { prog: extra.prog } : {}), ...(extra.go ? { go: extra.go } : {}) });
  if (A.log.length > ADVISE.log) A.log.splice(0, A.log.length - ADVISE.log);
  A.unread = true;
  (A.said ??= {}).spoke = state.t;
  notes.push({ kind: 'advisor', company: c.id, advisor: A.id, title, text, ...extra });
}
// La route, chaque jour : une étape franchie ouvre la suivante, annoncée tout de suite ; une étape qui traîne (wait) aussi,
// au calme (spokeLately) et jamais le 1er du mois, laissé au conseil du mois. Sinon, une étape dont le moment vient (cue :
// la réunion de juin, le salon naval, un chargeur qui triche…) est dite, même passée, tant qu'elle n'est pas faite : la plus
// avancée d'abord, une seule par moment (Max : « promettez des rachats » passe avant « promettez »), au calme aussi, sauf ce
// qui se joue aujourd'hui (now). Rend l'étape ouverte aujourd'hui, ou null. Une partie d'avant cette route annonce une fois
// son étape en cours.
function routeDaily(state, notes, c, first) {
  const A = c.advisor, R = routeOf(state, c, A.id);
  tick(A, R);
  const at = R.findIndex((s) => s.key === A.route?.key), now = R[at], last = at === R.length - 1;
  if (!now || (!last && (A.steps[now.key] || (!first && stageEnd(A, now) <= state.t && !spokeLately(state, A))))) {
    const told = { ...A.cues }, s = openStep(state, c, R, at + 1), r = advisorRoute(state, c);
    if (told[s.key] && told[s.key] === A.cues[s.key]) return null; // son moment vient d'être dit (la réunion de juin) : la carte suffit
    speak(state, notes, c, r.say, stageTitle(r), { go: s.go });
    return s.key;
  }
  for (let i = R.length - 1; i >= 0; i--) {
    const s = R[i], k = s.cue && !A.steps[s.key] && (i <= at || s.early) ? s.cue() : null;
    if (!k || A.cues[s.key] === k) continue;
    const told = Object.values(A.cues).includes(k);
    if (!told && !s.now && spokeLately(state, A)) continue; // une parole récente : redit dans quelques jours
    A.cues[s.key] = k;
    if (told) continue;
    if (i === at) {
      if (state.t - A.route.t < ADVISE.againDays * D) continue; // dite il y a peu : le moment est déjà couvert
      A.route.t = state.t;
      speak(state, notes, c, s.say(), stageTitle(advisorRoute(state, c)), { prog: s.prog(), go: s.go });
    } else speak(state, notes, c, s.say(), s.name, { go: s.go });
    break; // une à la fois
  }
  return null;
}
export function advisorsDaily(state, notes) {
  if (state.over) return;
  const first = dateOf(state.t).getUTCDate() === 1;
  for (const c of state.companies) {
    const A = c.advisor;
    // Première partie (ui/firstgame.js) : le choix du conseiller attend la fin du premier mois ; Petruța conseille dès la première
    // livraison. Sa première étape (livrer à l'heure) est déjà dite par la fenêtre d'encaissement : ouverte sans parole.
    const early = !!A && !A.picked && !!state.guide?.on && c.delivered > 0;
    if (!c.human || c.bankrupt || !A || !(A.picked || early)) continue;
    if (early && !A.route) {
      const R = routeOf(state, c, A.id);
      tick(A, R);
      A.cues = {};
      openStep(state, c, R, 0);
      (A.said ??= {}).spoke = state.t;
    }
    // A.said : la date de chaque parole datée (affaires noires de Viktor, conseil de rentabilité), oubliée après un an.
    if (first) for (const k of Object.keys(A.said ??= {})) if (state.t - A.said[k] > 365 * D) delete A.said[k];
    const opened = routeDaily(state, notes, c, first);
    // Avant le choix, une seule chose à la fois : l'étape en cours, et le conseil du mois. Le reste attend.
    if (early) { if (first) monthTipOf(state, notes, c); continue; }
    // Viktor : un gang qui vous fait confiance, dit une fois par ville et par étoile.
    if (A.id === 'viktor') viktorDark(state, notes, c, opened);
    warHits(state, notes, c);
    // Les moments : une parole chacun (ré-armée si le moment ne tient plus).
    for (const s of momentsOf(state, c, A.id)) {
      const ok = s.test();
      if (A.done[s.key]) { if (s.again && !ok) delete A.done[s.key]; continue; }
      if (!ok) continue;
      A.done[s.key] = true;
      speak(state, notes, c, s.say(), s.label, s.go ? { go: s.go } : {});
    }
    // Un navire « aller simple » part à vide pour la première fois : ce n'est pas une bêtise, dit une fois par partie.
    if (!A.done.oneWay && shipsOf(state, c.id).some((s) => oneWay(s) && activityOf(s) === 'lest')) {
      A.done.oneWay = true;
      speak(state, notes, c, VOICE.oneWay[A.id](), 'Retour à vide');
    }
    // Leo : un record perdu (la nouvelle officielle part de sim/honours.js) ; le conseil pour le reprendre.
    const held = recordsHeld(state, c.id);
    if (A.id === 'leo') for (const rid of A.recs.filter((r) => !held.includes(r))) {
      const by = state.companies[recordHolder(state, rid)?.holder];
      speak(state, notes, c, by ? `${by.name} vous a pris le record « ${RECORDS[rid].name} ». Moi, je les reprenais le mois suivant : faites plus que lui.` : `Vous n'avez plus le record « ${RECORDS[rid].name} ». Moi, je reprenais toujours les miens. Un record, ça se reprend.`, 'Record perdu', { go: 'records' });
    }
    A.recs = held;
    // Viktor : la grosse affaire de l'année est prête (sim/bigjob.js), dite une fois par affaire.
    if (A.id === 'viktor' && bigReady(state, c) && A.bigSaid !== (c.bigNext ?? 0)) {
      A.bigSaid = c.bigNext ?? 0;
      speak(state, notes, c, 'Les gangs ont un gros coup pour vous. Un navire vide, à quai dans une ville où vous êtes de la famille (✮4). Cargo, porte-conteneurs ou pétrolier de brut.', 'Le gros coup', { go: 'gangs' });
    }
    // Petruța (le plus riche) : un concurrent passe à 75 % d'une victoire (l'alerte officielle vient de partir) ; comment le freiner.
    const marks = rivalMarks(state, c);
    if (ADVISOR_PATH[A.id] === 'riche') for (const k of Object.keys(marks)) {
      if (A.watch[k]) continue;
      const [rid, kind] = k.split(':');
      speak(state, notes, c, [`${state.companies[+rid].name} approche de la victoire « ${VICTORY_INFO[kind].name} ». …`, blockHow(state, state.companies[+rid], kind)].join(' '), 'À freiner', { go: 'war' });
    }
    A.watch = marks;
    // Le cap (choix du propriétaire 2026-12-18) : du 18e mois, un relevé tous les trois mois, le 1er (et dès qu'un autre
    // chemin est sur la carte). Vraiment loin derrière, le conseiller le dit, au plus tous les COURSE.say mois : cette
    // parole prend la place du conseil du mois.
    let warned = false;
    if ((first && courseDue(state)) || (courseOpen(state) && A.course?.path !== ADVISOR_PATH[A.id])) {
      const s = judgeCourse(state, c);
      if (first && courseDue(state) && s?.word === 'far' && state.t - (A.said.far ?? -1e9) >= (COURSE.say - 0.5) * MONTH) {
        const text = farWarning(state, c, s);
        A.said.far = state.t;
        A.tip = { t: state.t, key: 'far', text, title: COURSE_WORDS.far };
        speak(state, notes, c, text, COURSE_WORDS.far, { tip: 'far' });
        warned = true;
      }
    }
    // Qui mène (choix du propriétaire 2026-12-18 : « votre conseiller doit vous dire que ce joueur mène, parce qu'il le
    // voit ») : à la place du conseil du mois, comme le cap.
    if (first && !warned) warned = leadLine(state, notes, c);
    // Le conseil du mois, le 1er.
    if (first && !warned) monthTipOf(state, notes, c);
  }
}
function monthTipOf(state, notes, c) {
  const A = c.advisor, tip = tips(state, c);
  if (!tip) return;
  A.tip = { t: state.t, key: tip.key, text: tip.text, title: tip.title, ...(tip.go ? { go: tip.go } : {}) };
  if (tip.stage) A.route.t = state.t;
  for (const k of tip.mark || []) (A.said ??= {})[k] = state.t;
  speak(state, notes, c, tip.text, tip.title || 'Ce mois-ci', { tip: tip.key, prog: tip.prog, ...(tip.go ? { go: tip.go } : {}) });
}
// Le conseil de ce mois-ci (carte du conseiller), s'il y en a un.
export const monthTip = (state, c) => (c.advisor?.tip && monthIndex(c.advisor.tip.t) === monthIndex(state.t) ? c.advisor.tip : null);
