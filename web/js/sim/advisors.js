// Conseillers (choix du propriétaire, 2026-12-07) : un guide par chemin de victoire, choisi après le premier contrat
// encaissé (Max, le conseiller par défaut, se présente pendant la visite guidée). Aucun bonus de jeu : il mène la
// compagnie sur « La route » de sa victoire, étape par étape, et donne au plus un conseil par mois. Changement libre une
// fois par mois du calendrier du jeu (le premier choix ne compte pas). Les compagnies de l'ordinateur n'en ont pas ;
// chaque compagnie d'un joueur a le sien. Aucun tirage au sort : la suite aléatoire de la partie ne bouge pas.
// La route (choix du propriétaire, 2026-12-08, après « 16 cargos le premier mois, c'est une liste de courses ») :
// chaque étape a un objectif à portée de quelques mois et explique comment cette partie du jeu marche, et pourquoi ;
// jamais « achetez N navires » (les nombres d'une victoire n'apparaissent qu'à la dernière étape, comme avancement).
// Règle n° 1 : les alertes officielles (75 % et 90 % d'une victoire) restent celles de sim/victory.js ; une étape qu'une
// scène du jeu fête déjà (niveau, haut fait, record, liste noire) n'a pas de parole de victoire : le conseiller explique
// seulement l'étape suivante, après la scène.
import { HOURS_PER_DAY, dateOf, formatDate } from './util.js';
import { netWorth, assetWorth, shipsOf, activityOf, STANDING_DRIFT, BACK_TO_TARGET, levelOf, portName, infamyTotal, shipYield, TRUST, REP_BASE_CAP, FLEET } from './core.js';
import { VICTORY, VICTORY_INFO, victoryOn, victoryProgress, activeCompanies, shadowLead, shadowReady } from './victory.js';
import { SEA_RULE, SEA_FUND, seaShares, seaShare, seaHeld, seaScoreText, seaCap, seaReach, seaChaser, nearSea } from './seas.js';
import { seaOf, seaAt } from './regions.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { ORDER, COUNCIL, orderOf, pullOf } from './order.js';
import { councilWaits, seatOf } from './council.js';
import { hon, deedCount, recordsHeld, recordHolder, honoursHeld, imageShare, imageFor, RECORDS, RECORD_IDS, DEEDS, DEED_IDS, HONOURS, IMAGE } from './honours.js';
import { TAKEOVER } from './takeover.js';
import { DARK_KINDS, SANCTION, darkPorts, vendettaOf } from './dark.js';
import { MAFIA, STAR_NAMES, starAt, familyIn, DARK_FLAGS } from './mafia.js';
import { SHADY_PORTS } from '../data/sanctions.js';
import { BLACKLIST } from './shadow.js';
import { HOME, shadowHome, homeKind } from './home.js';
import { OIL_GOODS, USEFUL_GOODS } from '../data/goods.js';
import { SHIP_TYPES } from '../data/ships.js';
import { BALLAST_HOLD } from './economy.js';
import { inspectionThreshold } from './incidents.js';
import { sealedTransponder } from './tech.js';
import { bigReady } from './bigjob.js';
import { seizureFine, FINE_SHARE } from './shady.js';
import { money, pct, pctOf, dec, tonnesShort } from './format.js';
import { COURSE, COURSE_WORDS, courseDue, courseOpen, standOn, lagOn, otherRoad } from './course.js';
import { threatTo } from './closeness.js';

const D = HOURS_PER_DAY;
const MONTH = 365 / 12 * D;

export const ADVISOR_IDS = ['max', 'petruta', 'grace', 'leo', 'viktor'];
// Chemin de chaque conseiller : « riche » (finir le plus riche, et qu'aucun autre ne gagne avant) ou une victoire.
export const ADVISOR_PATH = { max: 'riche', petruta: 'domination', grace: 'reputation', leo: 'legend', viktor: 'shadow' };

// Seuils des étapes, des paroles et des conseils du mois (propositions approuvées le 2026-12-07 et le 2026-12-08).
export const ADVISE = {
  endMonths: 15,          // Max : « un an et trois mois avant la fin » (parties à durée fixe)
  rivalAt: 0.75,          // Max : un concurrent à 75 % d'une victoire (l'alerte officielle), comment le freiner
  trust: 90, virtue: 90,  // Grace, étapes 1 et 2 : confiance 90, vertu 90
  domMonths: [6],         // Petruța : mois tenus avec les mers de la victoire (à mi-chemin des douze)
  seaThin: 0.8,           // Petruța : une mer à vous où un concurrent fait 80 % de vos tonnes ou plus ne tient qu'à un fil
  holdMonths: 3,          // Grace et Leo : mois tenus (réputation 100, cinq records)
  emptyShare: 0.3, emptyDays: 90, emptyMin: 3, // conseil : part des voyages à vide sur 90 jours (au moins 3 voyages)
  // Navires « aller simple » (Clement 2026-12-13 : « me dire de ne pas aller à vide de port en port avec un pétrolier et un
  // frigorifique, ce n'est pas malin ») : leurs contrats paient déjà le retour à vide (BALLAST_HOLD de toutes leurs cales à
  // oneWay ou plus : pétroliers, chimiquiers, gaziers, frigorifiques, transporteurs de voitures). Leurs voyages à vide ne
  // comptent ni pour le conseil ni pour l'étape « Gagner à l'aller et au retour » de Max ; leurs voyages chargés, si.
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
  idleCash: 0.2,          // Max : trésorerie au-delà de 20 % de la valeur nette, sans dette
  recordNear: 0.1,        // Leo : un concurrent à moins de 10 % d'un de vos records
  log: 12,                // paroles gardées dans le carnet du conseiller
  tipFrom: 1,             // pas de conseil du mois avant la fin du premier mois de jeu (2026-12-08 : 3 → 1, les conseils disent quoi faire)
  parcelDays: 10,         // Viktor : un navire à quai dans un port louche, ou qui y arrive dans les 10 jours
  listedDays: 7,          // Viktor : ce qui change sur la liste noire (dénonciations, campagnes), dit une semaine après la scène
  pullMin: 1,             // Grace, conseil maritime : un concurrent qui a fait descendre l'ordre des mers d'un point ou plus sur 12 mois
  charterShare: 0.5,      // Grace, conseil maritime : la moitié des voyages chargés des six derniers mois en marchandises utiles
  remindMonths: 3,        // l'étape en cours redite en conseil du mois au plus une fois tous les trois mois
  // La route (2026-12-08). Les nombres écrits en toutes lettres dans les paroles (« trois voyages sur quatre »,
  // « quatre pays », « six mois ») suivent loaded, DARK_FLAGS (sim/mafia.js) et VICTORY : à réécrire s'ils changent.
  loaded: 0.75, loadedMin: 4, // Max, étape 1 : trois voyages sur quatre chargés (90 derniers jours, au moins 4 voyages)
  earners: 3,             // Max, étape 2 : trois navires, aucun en perte depuis son achat (parmi ceux gardés yieldMonths mois)
  images: 3,              // Max, étape 3 : trois distinctions en même temps (hauts faits, records, méfaits : l'image, sim/honours.js)
  records: 3,             // Leo, étape 2 : trois records
  leadEvery: 6,           // qui mène (sim/closeness.js threatTo) : dit au plus tous les six mois, quand le meneur ou son chemin change
};

// L'état du conseiller d'une compagnie d'un joueur (nouvelle partie : Max, pas encore choisi). route : l'étape en cours
// de « La route » ({ at, t } : son indice, la dernière fois qu'elle a été dite), qui n'avance que vers l'avant.
export const newAdvisor = (picked = false) => ({ id: 'max', picked, changed: null, done: {}, unread: picked, log: [], tip: null, recs: [], watch: {}, route: null, bigSaid: null, said: {}, gangs: {}, course: null, lead: null });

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
    A.route = { at: openAt(routeOf(state, c, id), 0), t: state.t };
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
// Une mer vue par la compagnie : ses tonnes face au seuil à passer (le maître à dépasser, ou la moitié si elle est à personne).
const seaVs = (state, row, c) => (row.ruler != null && row.ruler !== c.id
  ? `vous ${tonnesShort(row.pts[c.id])}, ${state.companies[row.ruler].name} ${tonnesShort(row.pts[row.ruler])}`
  : `vous ${pctOf(seaShare(row, c.id))} des tonnes`);

function momentsOf(state, c, id) {
  if (id === 'max') {
    const solo = activeCompanies(state).length < 2;
    return [
      ...(solo ? [] : [step('first', 'Numéro un du classement', () => rankOf(state, c) === 1,
        () => 'Numéro un du classement ! Maintenant, on creuse l\'écart, capitaine : des cales pleines, des contrats enchaînés, et pas un navire qui dort.')]),
      ...(state.settings.duration ? [step('end', `${ADVISE.endMonths} mois avant la fin`, () => monthsLeft(state) <= ADVISE.endMonths, () => {
        const left = Math.max(1, Math.round(monthsLeft(state)));
        const lead = activeCompanies(state).filter((o) => o.id !== c.id).sort((a, b) => netWorth(state, b.id) - netWorth(state, a.id))[0];
        if (!lead || rankOf(state, c) === 1) return `Plus que ${left} mois avant la fin, et vous êtes numéro un ! Gardez la tête, capitaine : des contrats sûrs, pas de pari.`;
        return `Plus que ${left} mois avant la fin, et ${lead.name} vaut ${money(netWorth(state, lead.id) - netWorth(state, c.id))} de plus que vous ! Les gros contrats, capitaine, et vendez ce qui ne rapporte pas.`;
      })] : []),
    ];
  }
  if (id === 'petruta') {
    // Petruța ne loue presque jamais : « Bine » est son plus grand compliment (le propriétaire, 2026-12-15), gardé pour
    // les grands moments (les mers de la victoire).
    const months = holdMonthsOf(VICTORY.domHoldDays), need = VICTORY.domSeas;
    return [
      step('clock', `${need} mers : la tenue commence`, () => !!c.domHold,
        () => `${need} mers. … Bine. Tenez-les ${months} mois. Ils vont tous venir en reprendre une.`, { again: true }),
      ...ADVISE.domMonths.filter((m) => m < months).map((m) => step(`dom${m}`, `${m} mois tenus`, () => heldMonths(state, c.domHold) >= m,
        () => `${m} mois. … Encore ${months - m}. Les mers où l'on vous suit de près : c'est là qu'on vous attend.`, { again: true })),
    ];
  }
  if (id === 'grace') {
    const months = holdMonthsOf(VICTORY.repHoldDays);
    return [
      step('rep', 'Réputation 100 : la tenue commence', () => !!c.repHold,
        () => `Réputation parfaite, capitaine, quelle fierté ! Tenez-la ${months} mois : si elle retombe sous 100, vous aurez ${VICTORY.repHoldGrace} jours pour y revenir. Vous en êtes capable.`, { again: true }),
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
        () => `${VICTORY.legendRecords} records ! Moi, j'en avais ${VICTORY.legendRecords + 1} à votre âge. Tenez-les ${months} mois, pour de vrai, cales pleines : on va essayer de vous en prendre un.`, { again: true }),
      step('hold', `${ADVISE.holdMonths} mois tenus`, () => heldMonths(state, c.legendHold) >= ADVISE.holdMonths,
        () => `${ADVISE.holdMonths} mois avec ${VICTORY.legendRecords} records. Moi, je n'ai jamais lâché les miens. Encore ${months - ADVISE.holdMonths} : défendez le plus fragile.`, { again: true }),
    ];
  }
  // viktor : une autre compagnie qui pourrait gagner tire plus fort sur l'ordre des mers (la jauge, ses paliers et les
  // alertes à 75 et 90 % ont déjà leurs annonces : rien de plus ici).
  const lead = shadowLead(state, c);
  return [
    // Sur la liste noire, les autres frappent sans retenue (dénonciation à la douane, campagnes sans vertu ni fuite :
    // sim/plots.js) ; dit une fois, une semaine après la scène de la liste.
    step('listed', 'Sur la liste', () => !!c.blacklisted && state.t - (c.blacklisted.t ?? 0) >= ADVISE.listedDays * D,
      () => 'Sur la liste, on vous vise sans remords. Les honnêtes paient un informateur pour signaler vos cargaisons noires à la douane, et leurs campagnes contre vous ne leur coûtent plus aucune vertu ni ne s\'ébruitent jamais. Vos affaires noires, dans un vieux petit cargo discret. Et quand la rumeur d\'une campagne arrive, parez.'),
    step('rival', 'Un autre tire plus fort', () => shadowSet(c) && !!lead.best && lead.best.pull > lead.mine,
      () => `${lead.best.c.name} a fait plus descendre l'ordre des mers que vous sur ${ORDER.pullMonths} mois. Si la jauge tombait à ${VICTORY.shadowOrder} aujourd'hui, c'est elle qui gagnerait. Plus d'affaires, plus souvent, et la grosse affaire de l'année dès qu'elle est prête.`), // une fois (la page de la flotte fantôme suit la course)
  ];
}

// Grace, quand le conseil attend la mesure du joueur : un concurrent qui fait tomber l'ordre des mers → la chasse aux
// trafics ; le concurrent le plus près d'une victoire sur des navires usés → les inspections ; une flotte qui porte surtout
// des marchandises utiles → la charte. Le joueur choisit dans la fenêtre du conseil.
function councilAdvice(state, c) {
  const rivals = activeCompanies(state).filter((r) => r.id !== c.id);
  const puller = rivals.map((r) => ({ r, p: pullOf(state, r.id) })).filter((x) => x.p >= ADVISE.pullMin).sort((a, b) => b.p - a.p)[0];
  if (puller) return `Le Conseil vous donne sa voix ! ${puller.r.name} tire l'ordre des mers vers le bas avec ses affaires de l'ombre : la « Chasse aux trafics » fera fouiller ses cales partout, et l'ordre remontera. À vous de choisir, bien sûr.`;
  const kinds = Object.keys(VICTORY_INFO).filter((k) => victoryOn(state, k));
  const lead = rivals.map((r) => ({ r, f: Math.max(0, ...kinds.map((k) => victoryProgress(state, r, k).frac)) })).sort((a, b) => b.f - a.f)[0];
  const fleet = lead && shipsOf(state, lead.r.id), worn = fleet ? fleet.filter((s) => s.condition < inspectionThreshold((state.t - s.builtT) / (365 * D))).length : 0;
  if (lead?.f > 0 && worn && worn >= fleet.length / 3) return `Le Conseil vous donne sa voix ! ${lead.r.name}, le plus près d'une victoire, navigue sur des navires usés : les « Inspections dans tous les ports » les retiendront plus souvent à quai. À vous de choisir, bien sûr.`;
  const trips = shipsOf(state, c.id).flatMap((s) => (s.st?.trips || []).filter((tr) => tr.d0 >= state.t - 6 * MONTH && tr.kind !== 'lest'));
  if (trips.length && trips.filter((tr) => USEFUL_GOODS.includes(tr.good)).length >= ADVISE.charterShare * trips.length) return `Le Conseil vous donne sa voix ! Vos navires portent surtout des marchandises utiles : avec la « Charte des cargaisons propres », elles paient ${pctOf(COUNCIL.charter)} de plus pour tout le monde, et le pétrole ${pctOf(COUNCIL.charter)} de moins. À vous de choisir, bien sûr.`;
  return `Le Conseil vous donne sa voix ! Les inspections visent les navires usés, la chasse aux trafics vise l'ombre, la charte paie les cargaisons utiles : prenez celle qui gêne vos concurrents plus que vous. Chaque mesure remonte l'ordre des mers de ${COUNCIL.order}.`;
}

// ---------- La route : les étapes de chaque conseiller ----------
// key ; name (carte) ; goal (« Objectif », carte et fenêtre de choix) ; how() : « Comment ça marche », neutre, pour
// relire ; say() : la même chose dans sa voix, dite à l'ouverture de l'étape (et en rappel, tous les trois mois au plus) ; prog() :
// où vous en êtes ; done() : franchie. La dernière étape est la victoire elle-même : jamais franchie ici.
const stage = (key, name, goal, how, say, prog, done = () => false) => ({ key, name, goal, how, say, prog, done });
// Rentabilité depuis l'achat (choix du propriétaire 2026-12-09 : « souligner le moins rentable depuis le début ») : le
// chiffre de Bureau › Résultats › Par navire, tri « Rentabilité » (sim/core.js shipYield). Seuls les navires gardés
// ADVISE.yieldMonths mois ou plus sont jugés : sur une longue route, le fret n'est compté qu'à la livraison.
const judged = (state, c) => shipsOf(state, c.id).map((s) => ({ s, f: shipYield(state, s) })).filter((x) => x.f.annual != null && x.f.days >= ADVISE.yieldMonths * 365 / 12);
const lossMakers = (state, c) => judged(state, c).filter((x) => x.f.result < 0);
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
// Voyages des 90 derniers jours : nombre, et à vide (sans cargaison ni colis discret). Les retours à vide des navires
// « aller simple » ne comptent pas : leur contrat les a déjà payés.
function recentTrips(state, c) {
  const trips = shipsOf(state, c.id).flatMap((s) => (s.st?.trips || []).filter((tr) => tr.d0 >= state.t - ADVISE.emptyDays * D && !(tr.kind === 'lest' && oneWay(s))));
  return { n: trips.length, empty: trips.filter((tr) => tr.kind === 'lest' && !tr.colis).length }; // un colis caché à bord, c'est un voyage qui paie
}
// Ports noirs où la compagnie a au moins `star` étoiles (sim/mafia.js), son port de l'ombre d'abord.
const starPorts = (c, star) => darkPorts().filter((p) => starAt(c, p) >= star).sort((a, b) => shadowHome(c, b) - shadowHome(c, a) || starAt(c, b) - starAt(c, a));
// La meilleure étoile de la compagnie, et où.
const bestStar = (c) => darkPorts().map((p) => ({ p, s: starAt(c, p) })).sort((a, b) => b.s - a.s)[0];
// Prête pour la fin de la flotte fantôme : sur la liste noire, ✮4 dans chaque pays sous embargo (sim/victory.js).
const shadowSet = shadowReady;

function routeOf(state, c, id) {
  if (id === 'max') {
    const n = shipsOf(state, c.id).length;
    return [
      stage('loaded', 'Gagner à l\'aller et au retour', 'Trois voyages sur quatre chargés',
        () => 'Un voyage à vide brûle du carburant et paie les escales pour rien. Dans Appareiller, le chiffre sur chaque port est le nombre de contrats qui y attendent ce navire : choisissez une destination qui en a, et il repart chargé. Selon votre flotte, un retour à vide peut être normal : pétroliers, gaziers, frigorifiques et transporteurs de voitures chargent dans un sens, et leur contrat paie déjà le retour. Ces voyages-là ne comptent pas.',
        () => 'Règle numéro un, capitaine : un navire ne voyage jamais pour rien. À vide, c\'est du carburant et des escales payés de votre poche. Dans Appareiller, le chiffre sur chaque port, c\'est le nombre de contrats qui y attendent ce navire : visez-en un, et il gagne à l\'aller comme au retour ! Vos pétroliers, gaziers, frigorifiques ou transporteurs de voitures rentrent à vide ? Normal : leur contrat a payé le retour, je ne les compte pas.',
        () => { const t = recentTrips(state, c); return `Voyages chargés : ${t.n - t.empty} / ${t.n} (${ADVISE.emptyDays} derniers jours)`; },
        () => { const t = recentTrips(state, c); return t.n >= ADVISE.loadedMin && (t.n - t.empty) / t.n >= ADVISE.loaded; }),
      stage('earn', 'Grandir avec ce qui rapporte', `${ADVISE.earners} navires, tous rentables`,
        () => `On grandit avec des navires qui gagnent. Bureau › Résultats › Par navire, tri « Rentabilité », montre ce que chacun rapporte pour son prix depuis l'achat ; un navire est jugé après ${ADVISE.yieldMonths} mois, le temps que ses longues routes paient. Chez le courtier, chaque modèle montre ses points forts sur des échelles ; un vieux navire bon marché coûte plus en réparations.`,
        () => 'Un navire de plus quand les autres rapportent, pas avant. Bureau › Résultats › Par navire, tri « Rentabilité » : vous voyez qui gagne et qui coûte, depuis l\'achat. Chez le courtier, les échelles disent à quoi sert chaque modèle. Les vieux pas chers ? Ils passent leur vie au chantier. Faites vos comptes, capitaine !',
        () => `Navires : ${Math.min(n, ADVISE.earners)} / ${ADVISE.earners} · en perte depuis l'achat : ${lossMakers(state, c).length}`,
        () => n >= ADVISE.earners && !lossMakers(state, c).length),
      stage('image', 'Une image qui vaut de l\'or', `${ADVISE.images} distinctions en même temps`,
        () => `Le classement lit la valeur nette : vos actifs (navires et trésorerie, moins les dettes) plus l'image de vos distinctions. Chaque haut fait, record ou méfait tenu en ajoute une part : ${pctOf(imageFor(1))} des actifs pour une, ${pctOf(imageFor(2))} pour deux, ${pctOf(imageFor(3))} pour trois, jusqu'à ${pctOf(IMAGE.cap)}. Les hauts faits restent acquis (sauf « Le Juste ») ; un record ou un méfait part avec celui qui le prend. Les niveaux du bureau et les prêteurs ne comptent que les actifs. Chaque distinction donne aussi un avantage, écrit dessus.`,
        () => `Vous voulez valoir plus sans acheter un seul navire ? Des distinctions, capitaine ! Chaque haut fait, record ou méfait tenu ajoute une part de vos actifs à votre valeur : ${pctOf(imageFor(ADVISE.images))} de plus au classement avec ${ADVISE.images}. Et les hauts faits, c'est à vie ! Les médailles 🌟 🏆 🗡 disent lesquels sont à portée.`,
        () => `Distinctions : ${Math.min(honoursHeld(state, c), ADVISE.images)} / ${ADVISE.images} · image : +${pctOf(imageShare(state, c))} de vos actifs`,
        () => honoursHeld(state, c) >= ADVISE.images),
      stage('first', 'Rester numéro un', state.settings.duration ? 'Numéro un du classement à la date limite' : 'Numéro un du classement',
        () => `Le classement, c'est la valeur nette : navires et trésorerie, moins les dettes, plus l'image de vos distinctions. Un concurrent à ${pctOf(ADVISE.rivalAt)} d'une victoire reçoit un point rouge, et Max vous dit comment le freiner (« À freiner », plus bas).`,
        () => 'Maintenant, on reste devant ! Le classement, c\'est la valeur nette : navires plus caisse, moins les dettes, plus l\'image de vos distinctions. Et si un concurrent approche d\'une victoire, je vous le dis, avec la façon de le freiner. Personne ne gagne avant nous, capitaine !',
        () => (state.settings.duration ? `Rang : ${rankOf(state, c)} / ${activeCompanies(state).length} · ${Math.max(0, Math.round(monthsLeft(state)))} mois avant la fin` : `Rang : ${rankOf(state, c)} / ${activeCompanies(state).length}`)),
    ];
  }
  if (id === 'petruta') {
    // Maître des mers (choix du propriétaire 2026-12-15 ; sept mers le 2026-12-17) : la mer d'attache, deux mers, cinq
    // (VICTORY.domSeas, 2026-12-19), puis les garder. Le plafond (une mer par niveau de bureau) suit la même marche : niveau 2
    // pour deux, 5 pour cinq.
    const S = seaShares(state), need = VICTORY.domSeas, months = holdMonthsOf(VICTORY.domHoldDays), n = seaHeld(state, c.id), cap = seaCap(c);
    const home = seaAt(seaOf(c.homePort)), H = home ? S[home.ix] : null, near = nearSea(state, c.id), R = near ? seaAt(near.ix) : null;
    // Une phrase entière par cas : des morceaux collés (« …${a}${b} ») se traduisent mal.
    const heldText = (x, k) => {
      if (cap < k && near) return `Mers tenues : ${x} / ${k} · niveau ${k} du bureau pour en tenir ${k} · la plus à portée : ${R.name} (${seaVs(state, near, c)})`;
      if (cap < k) return `Mers tenues : ${x} / ${k} · niveau ${k} du bureau pour en tenir ${k}`;
      if (near) return `Mers tenues : ${x} / ${k} · la plus à portée : ${R.name} (${seaVs(state, near, c)})`;
      return `Mers tenues : ${x} / ${k}`;
    };
    return [
      stage('home', 'Votre mer', `Être maître de votre mer : ${home?.name}`,
        () => `Une mer sans maître va à la compagnie qui y fait plus de la moitié des tonnes chargées des douze derniers mois (${tonnesShort(SEA_RULE.floor)} au moins en tout). Ensuite, elle lui reste tant que personne n'y en fait plus qu'elle. Chaque voyage payé, parti la cale à moitié pleine au moins (contrat, négoce, aide d'urgence), compte ${seaScoreText()}, dans la mer où il charge et dans celle où il livre. Les affaires noires et les colis ne comptent pas. Votre niveau de bureau dit combien de mers vous pouvez tenir : une au niveau 1, ${need} au niveau ${need}. La médaille 🚩 montre les sept mers, et les colore sur la carte.`,
        () => `${home?.name}. Votre mer d'abord. … Plus de la moitié des tonnes, sur douze mois. Ensuite, restez devant. C'est tout.`,
        () => (H ? `${home.name} : ${seaVs(state, H, c)} · ${H.ruler != null ? 'il faut faire plus que son maître' : 'il en faut plus de la moitié'}` : 'Aucune mer'),
        () => !!H && H.ruler === c.id),
      stage('two', 'Deux mers', 'Tenir deux mers en même temps',
        () => `Un voyage compte à son départ et à son arrivée : la même ligne fait vivre deux mers. Une mer tenue par un concurrent passe à vous dès que vous y chargez plus de tonnes que lui sur douze mois. Un navire neuf compte plus qu'un vieux. Il faut le niveau 2 du bureau (${OFFICE_TIERS[1].name.toLowerCase()}) pour tenir deux mers. Dès la deuxième, le droit de la mer se paie : chaque mois, ${dec(SEA_FUND.levy * 100, 1)} % de votre valeur nette pour chaque mer au-delà de la première, versés à la caisse des chargeurs de vos mers. Qui vous en prend une touche ${pctOf(SEA_FUND.share)} de sa caisse, et vous de même chez les autres.`,
        () => 'Une mer. … Ce n\'est rien. Une ligne chargée en nourrit deux. Et un navire neuf pèse plus qu\'un vieux. La deuxième se paie. Chaque mois.',
        () => heldText(Math.min(n, 2), 2),
        () => n >= 2),
      stage('four', `${need} mers`, `Tenir ${need} mers en même temps`,
        () => `À ${need} mers, le compte à rebours de ${months} mois démarre, et tout le monde est prévenu. Il faut le niveau ${need} du bureau (${OFFICE_TIERS[need - 1].name.toLowerCase()}) pour les tenir. Un concurrent vous prend une mer en y chargeant plus de tonnes que vous ; il peut aussi lancer une campagne contre vos navires (parez-la, onglet Concurrents). Un rachat reste un raccourci, dès le niveau ${TAKEOVER.minLevel + 1}, si ses actionnaires acceptent votre offre : les navires gardés comptent pour vous dès le rachat, mais les tonnes de la compagnie rachetée restent dans ses mers, à personne, jusqu'à sortir des douze mois.`,
        () => `Deux. … Correct. Maintenant, ${need}. Quand vous y serez, tout le monde le saura. Le reste se gagne voyage après voyage.`,
        () => heldText(n, need),
        () => n >= need),
      stage('hold', 'Les garder', `${need} mers, ${months} mois`,
        () => `Sous ${need} mers, le compte repart de zéro. Une mer reste à vous tant que personne n'y charge plus de tonnes que vous : surveillez celles où un concurrent vous suit de près (⛵ et ⚠ sur la médaille 🚩 : ses navires chargés en route).`,
        () => `${months} mois avec ${need} mers. … Sous ${need}, tout recommence. Regardez qui vous suit de près.`,
        () => (c.domHold ? `${Math.floor(heldMonths(state, c.domHold))} / ${months} mois · mers tenues : ${n}` : `Mers tenues : ${n} / ${need}`)),
    ];
  }
  if (id === 'grace') {
    // Grace siège au conseil maritime (choix du propriétaire 2026-12-09 : « elle devrait faire partie du conseil ») : la
    // route passe par un siège à sa table. Le mot « conseil » reste hors des noms d'étape (le rail, la fenêtre du conseil
    // et son titre le portent déjà).
    const months = holdMonthsOf(VICTORY.repHoldDays), grace = VICTORY.repHoldGrace, green = homeKind(c.homePort) === 'verte';
    const seat = seatOf(state), G = HOME.greenTax;
    return [
      stage('trust', 'Être fiable', `Confiance ${ADVISE.trust}`,
        () => 'La confiance suit vos livraisons à l\'heure comparées à celles des autres compagnies, sur une dizaine de mois : chaque retard ou cargaison abîmée compte. Prenez les contrats que votre navire peut tenir (l\'offre montre son arrivée prévue, et « retard probable » quand ça ne passe pas).',
        () => 'Commençons par le plus beau : être quelqu\'un sur qui l\'on peut compter ! La confiance compare vos livraisons à l\'heure à celles des autres, sur une dizaine de mois. Prenez les contrats que votre navire tiendra à temps : l\'offre vous montre son arrivée prévue. Vous allez y arriver !',
        () => `Confiance : ${Math.floor(c.confidence ?? 0)} / ${ADVISE.trust}`,
        () => (c.confidence ?? 0) >= ADVISE.trust),
      stage('virtue', 'Soigner son image', `Vertu ${ADVISE.virtue}`,
        () => `La vertu, c'est votre image dans la presse. Les cargaisons utiles (céréales, café et cacao, fruits, bois, vaccins), les aides d'urgence et la vitesse réduite (bonus sous le curseur de vitesse) la font monter ; le pétrole, la contrebande et les amendes la font baisser. La réputation est la plus basse de la confiance et de la vertu.${green ? ` Votre port d'attache est une ville verte : au-dessus de ${G.from} de vertu, l'impôt sur les bénéfices baisse, jusqu'à ${pctOf(G.cut)} de moins à 100.` : ''}`,
        () => `Maintenant, votre image ! La presse adore les cargaisons utiles : céréales, café, fruits, bois. Elle adore aussi les aides d'urgence et les navires qui ralentissent, le bonus est sous le curseur de vitesse. Le pétrole et les affaires louches, beaucoup moins. Votre réputation, c'est la plus basse de vos deux notes : soignons les deux !${green ? ` Et chez vous, ville verte, chaque point de vertu au-dessus de ${G.from} fait baisser vos impôts : jusqu'à ${pctOf(G.cut)} de moins à 100 !` : ''}`,
        () => `Vertu : ${Math.floor(c.virtue ?? 0)} / ${ADVISE.virtue}`,
        () => (c.virtue ?? 0) >= ADVISE.virtue),
      stage('seat', 'Une place à la table', `Réputation ${COUNCIL.rep} et ${COUNCIL.deeds} hauts faits, la meilleure note`,
        () => `Au conseil maritime siège la compagnie la mieux notée parmi celles à réputation ${COUNCIL.rep} avec ${COUNCIL.deeds} hauts faits, hors liste noire. Une fois par an, elle choisit une mesure de ${holdMonthsOf(COUNCIL.lasts)} mois pour le monde entier (inspections des navires usés, chasse aux trafics ou charte des cargaisons propres), annoncée ${COUNCIL.notice} jours avant ; au début de la mesure, l'ordre des mers monte de ${COUNCIL.order}. Sous ${ORDER.low[0]}, le conseil se réunit d'urgence : la meilleure réputation à ${COUNCIL.urgent} ou plus y siège. Les hauts faits les plus rapides : livrer à temps les aides d'urgence, dénoncer un chargeur qui vous triche (proposé au paiement), garder des chargeurs fidèles (Bureau › Chargeurs). Les huit sont sur la page de la médaille 🌟.`,
        () => `Au Conseil, on parle de vous ! Pour y siéger : réputation ${COUNCIL.rep}, ${COUNCIL.deeds} hauts faits, et la meilleure note de toutes les compagnies. Les plus rapides : les aides d'urgence livrées à temps, un chargeur tricheur dénoncé, des chargeurs fidèles. Et une fois à la table, c'est vous qui choisissez la mesure de l'année : l'ordre des mers monte de ${COUNCIL.order}. Je vous garde une place !`,
        () => {
          const rep = Math.floor(c.reputation ?? 0), n = Math.min(deedCount(c), COUNCIL.deeds);
          return seat && seat !== c ? `Réputation ${rep} / ${COUNCIL.rep} · hauts faits ${n} / ${COUNCIL.deeds} · ${seat.name} siège devant vous` : `Réputation ${rep} / ${COUNCIL.rep} · hauts faits ${n} / ${COUNCIL.deeds}`;
        },
        () => seat === c),
      stage('deeds', 'Les hauts faits', `${VICTORY.repDeeds} hauts faits`,
        () => `La réputation s'arrête à ${REP_BASE_CAP} ; chacun de vos ${VICTORY.repDeeds} premiers hauts faits relève ce plafond d'un point et votre confiance de ${TRUST.deed}. Chaque haut fait donne aussi un avantage, écrit dessus, gardé pour de bon (sauf « Le Juste », qui se perd et se regagne). Les huit sont sur la page de la médaille 🌟, avec ce qui manque pour chacun.`,
        () => `Les hauts faits, maintenant : c'est là que vous allez briller ! La réputation s'arrête à ${REP_BASE_CAP}, et chacun de vos ${VICTORY.repDeeds} premiers hauts faits relève ce plafond et fait monter votre confiance. Chacun vous donne aussi un avantage, écrit dessus. La page de la médaille 🌟 dit lequel est le plus proche. Je suis sûre que vous en avez déjà un en vue !`,
        () => {
          const n = deedCount(c), had = c.hon?.deeds || {};
          const near = DEED_IDS.filter((d) => !had[d]).map((d) => ({ d, p: DEEDS[d].progress(state, c) })).filter((x) => !x.p.impossible).sort((a, b) => b.p.frac - a.p.frac)[0];
          return near ? `Hauts faits : ${n} / ${VICTORY.repDeeds} · le plus proche : ${DEEDS[near.d].name} (${near.p.text})` : `Hauts faits : ${n} / ${VICTORY.repDeeds}`;
        },
        () => deedCount(c) >= VICTORY.repDeeds),
      stage('hold', 'Cent, tenu six mois', `Réputation 100 et niveau ${VICTORY.repLevel + 1}, puis ${months} mois à 100 (${grace} jours pour y revenir après une chute)`,
        () => `Vos concurrents sont prévenus à ${pctOf(VICTORY.alerts[0])} et ${pctOf(VICTORY.alerts[1])} de votre victoire et peuvent lancer une campagne contre votre image. Retombée sous 100, votre réputation a ${grace} jours pour y revenir, sinon le compte repart de zéro. Si vous siégez au conseil maritime, à son tour de l'année, il peut vous soutenir : ${COUNCIL.backBoost} points de plus pour la tenue pendant ${COUNCIL.backDays} jours. Plus la réputation monte, plus la marine répond vite à vos appels : à 100, vos navires se défendent au mieux contre les pirates.`,
        () => `Le sommet, capitaine ! Réputation 100 et le niveau ${VICTORY.repLevel + 1}, puis ${months} mois à la tenir. Vos concurrents seront prévenus, et certains essaieront de vous salir. Si vous retombez sous 100, vous aurez ${grace} jours pour y revenir : passé ce délai, le compte repart de zéro. Et à 100, la marine accourt dès que vos navires appellent : les pirates n'ont qu'à bien se tenir. Je crois en vous !`,
        () => {
          const rep = Math.floor(c.reputation ?? 0), lv = levelOf(c) + 1, need = VICTORY.repLevel + 1;
          return c.repHold ? `Réputation ${rep} · niveau ${lv} / ${need} · ${Math.floor(heldMonths(state, c.repHold))} / ${months} mois` : `Réputation ${rep} · niveau ${lv} / ${need}`;
        }),
    ];
  }
  if (id === 'leo') {
    const n = recordsHeld(state, c.id).length, need = VICTORY.legendRecords, months = holdMonthsOf(VICTORY.legendHoldDays);
    const prog = () => `Records : ${n} / ${need}`;
    return [
      stage('pick', 'Choisir ses records', 'Détenir un premier record',
        () => `La page de la médaille 🏆 liste les ${RECORD_IDS.length} records, la barre à battre et qui la tient. Certains prennent des années (appels d'offres remportés, voyages chargés vers les glaces) : commencez-les tôt. D'autres tombent en un grand coup (le plus gros bénéfice sur un voyage).`,
        () => 'Moi, mon premier record, je l\'ai choisi. La page des records vous dit la barre à battre et qui la tient. Les appels d\'offres et les glaces, ça prend des années : moi, j\'ai commencé à vingt-deux ans. Le plus gros coup sur un seul voyage, ça se fait en une fois. Choisissez, et battez.',
        prog, () => n >= 1),
      stage('broad', 'Élargir la flotte', `${ADVISE.records} records`,
        () => `Chaque famille de navires ouvre d'autres records : plusieurs familles pour « Tout ce qui flotte » (chaque marchandise a ses cales), ${HONOURS.families} familles en même temps pour « La flotte complète », des voyages chargés vers les glaces pour « Le brise-glace ». Une flotte d'une seule famille n'en tient jamais ${need}.`,
        () => `Moi, j'avais ${HONOURS.families} familles de navires en même temps. Chaque famille ouvre ses records : les marchandises, la flotte complète, les glaces. Une flotte d'une seule famille n'a jamais tenu ${need} records. La mienne en tenait ${need + 1}.`,
        prog, () => n >= ADVISE.records),
      stage('real', 'Les tenir pour de vrai', `${need} records en même temps`,
        () => 'Un record tenu sur le papier (voyages à moitié vides ou à perte, navires gardés moins de trois mois) est repris par un concurrent qui fait mieux pour de vrai. Gardez les cales pleines et les voyages rentables.',
        () => `Un record sur le papier, ça ne tient pas. Moi, les miens étaient en béton : cales pleines, voyages qui paient, navires gardés. Un concurrent qui fait mieux pour de vrai vous reprend le reste. ${need} records, et des vrais.`,
        prog, () => n >= need),
      stage('hold', 'Six mois', `Garder ${need} records ${months} mois`,
        () => `Tout le monde est prévenu et visera votre record le plus fragile ; Leo vous dit quand un concurrent est à moins de ${pctOf(ADVISE.recordNear)} de l'un d'eux.`,
        () => `Moi, j'ai tenu les miens des années. Vous, tenez-les ${months} mois. Ils vont tous viser le plus fragile : je vous préviendrai dès que quelqu'un s'en approche. C'est comme ça qu'on entre dans la légende. Comme moi.`,
        () => (c.legendHold ? `Records : ${n} / ${need} · ${Math.floor(heldMonths(state, c.legendHold))} / ${months} mois` : prog())),
    ];
  }
  // viktor : les colis (le revenu de la voie, ✮2 avec un gang), les services de ✮2 (✮3 : ses affaires s'ouvrent), première
  // affaire noire, ✮4 dans les quatre pays sous embargo, la liste noire, faire basculer l'ordre des mers et le tenir
  // (étoiles de la Mafia, choix du propriétaire 2026-12-10, sim/mafia.js). Les petits cargos (famille « divers ») sont les
  // moins contrôlés à la douane et prennent la plupart des affaires noires ; pétroliers et vraquiers prennent les cargaisons
  // sous sanctions et les déchets. Depuis un port de l'ombre, le gang vous voit ✮2 d'emblée : l'étape des colis compte
  // alors les colis livrés.
  const H = hon(c), kinds = Object.values(DARK_KINDS).map((k) => k.infamy), home = darkPorts().find((p) => shadowHome(c, p));
  const lead = shadowLead(state, c), v = orderOf(state), fam = familyIn(c).length, two = MAFIA.ladder[1].parcel;
  const best = bestStar(c);
  const months = Math.round(VICTORY.shadowHoldDays / 30);
  return [
    stage('colis', 'Les colis', home ? `Livrer ${two} colis discrets` : `✮2 avec un gang : ${two} colis partis de sa ville`,
      () => `Les colis discrets sont dans l'onglet Contrats des ports louches (« Propositions discrètes »). Un colis se cache à bord en plus de la cargaison : avec un contrat pour le même port, le voyage paie deux fois. Plus la douane d'arrivée est sévère, plus il paie et plus elle fouille ; pris, il coûte au moins trois fois sa paie. Un vieux petit cargo cache bien (discrétion 4 sur 5) : même les douanes sévères restent rentables. Avec un vraquier ou un pétrolier (1 ou 2 sur 5), tenez-vous-en aux douanes clémentes. ${home ? `Le gang de ${portName(home)} vous voit déjà ✮2 : vos contacts y sont ouverts.` : `Chaque port d'un pays sous embargo (Iran, Venezuela, Russie, Corée du Nord) a son gang, qui vous juge de ✮1 à ✮4. ${two} colis livrés au départ de sa ville, et vous êtes ✮2 : vos contacts s'ouvrent.`}`,
      () => (home
        ? `Prenez des colis discrets. Le fret paie le carburant, les colis paient le reste. Onglet Contrats, « Propositions discrètes » : le colis se cache en plus de la cargaison, alors prenez aussi un contrat pour le même port, et le voyage paie deux fois. Douane sévère : plus d'argent, plus de fouilles, et pris, c'est trois fois la paie. Un vieux petit cargo passe presque partout ; un vraquier, seulement chez les douaniers endormis. Livrez-en ${two}, qu'on voie si vous tenez.`
        : `Prenez des colis discrets. Le fret paie le carburant, les colis paient le reste. Onglet Contrats, « Propositions discrètes » : le colis se cache en plus de la cargaison, alors prenez aussi un contrat pour le même port, et le voyage paie deux fois. Douane sévère : plus d'argent, plus de fouilles, et pris, c'est trois fois la paie. Un vieux petit cargo passe presque partout ; un vraquier, seulement chez les douaniers endormis. Et les gangs ne parlent pas aux inconnus : ${two} colis livrés au départ d'une même ville sous embargo, et son gang vous voit ✮2.`),
      () => {
        if (home) return `Colis livrés : ${Math.min(H.parcels, two)} / ${two}`;
        return best.s > 0 ? `${portName(best.p)} : ✮${best.s} ${STAR_NAMES[best.s]}` : 'Gangs : ils ne vous connaissent pas';
      },
      () => (home ? H.parcels >= two : starPorts(c, 2).length > 0)),
    stage('services', 'Les services', '✮3 avec un gang',
      () => `À ✮2, un gang ne vous confie pas encore ses affaires : il vous demande des services. Un navire à quai dans sa ville, cales vides : « Activer vos contacts » (onglet Contrats). Un à six jours d'attente, moitié moins chez vous ; trois fois sur quatre, vos hommes reviennent avec un service. Le prêt, l'enveloppe, la planque : peu payés, peu risqués, sans infamie. Deux services et un colis, et vous êtes ✮3, un associé : ses affaires noires s'ouvrent, à quai comme par vos contacts.`,
      () => 'Maintenant, ils veulent voir si vous rendez service. Activez vos contacts à quai, cales vides. Un prêt, une enveloppe, une planque : rien de glorieux. Deux services, un colis, et ils vous traitent en associé.',
      () => { const p = starPorts(c, 2)[0]; return p ? `${portName(p)} : ✮${starAt(c, p)} ${STAR_NAMES[starAt(c, p)]}` : 'Aucun gang à ✮2'; },
      () => starPorts(c, 3).length > 0),
    stage('dark', 'La première affaire noire', 'Livrer une affaire noire',
      () => `À ✮3, un gang pose ses affaires sans les afficher : une par mois, une par semaine dans votre port de l'ombre, et vos contacts en trouvent d'autres, pour vous seul. Viktor vous dit, une fois par étoile, quel gang vous prend pour associé ; ce qu'il propose, vous le voyez à quai : amenez un navire dans son port, cales vides. Armes, passagers, contrefaçons ou cigarettes voyagent en cargo ou en porte-conteneurs ; les déchets et les cargaisons sous sanctions en pétrolier, méthanier ou vraquier. La drogue, le passager de marque, le brut et le gaz sous sanctions attendent ✮4. La paie, la date limite et la douane sont fixées quand vous la prenez. La laisser ne coûte rien ; la livrer en retard ne paie rien et coûte une mission. Le meilleur outil reste un vieux petit cargo : la douane le regarde moins, et le perdre ne ruine pas.`,
      () => {
        const p = starPorts(c, 3)[0];
        if (!p) return routeOf(state, c, 'viktor')[1].how();
        return shadowHome(c, p)
          ? `Le gang vous prend pour un associé. Chez vous, à ${portName(p)}, il a du travail chaque semaine. Un navire à quai chez vous, cales vides, et vous verrez ce qu'il propose. Toute la cale, des millions, et un dossier secret à votre nom. Regardez la discrétion du navire avant de prendre : c'est votre risque à la douane. Laisser une affaire ne coûte rien. La livrer en retard, si.`
          : 'Les gangs qui vous prennent pour associé, je vous les ai nommés. Je ne me répète pas. Un contrat jusque là-bas, vous videz les cales, et vous verrez à quai ce qu\'ils proposent. Regardez la discrétion avant de prendre. Laisser une affaire ne coûte rien.';
      },
      () => (H.darkDone > 0 ? 'Affaire noire : faite' : 'Affaire noire : pas encore'),
      () => H.darkDone > 0),
    stage('countries', 'De la famille', '✮4 en Iran, au Venezuela, en Russie et en Corée du Nord',
      () => `La victoire veut ✮4, « de la famille », dans chaque pays sous embargo. De ✮3 à ✮4 : trois affaires noires, un service et un colis pour le même gang. Pris par la douane, une affaire noire coûte une étoile ; un colis trouvé, une mission. La Russie compte depuis n'importe laquelle de ses villes. À ✮4, personne ne fouille plus vos navires dans la ville, et la grosse affaire de l'année vous y attend une fois sur la liste noire.`,
      () => 'Quatre pays, quatre familles. Iran, Venezuela, Russie, Corée du Nord. Trois affaires, un service, un colis, à chaque fois pour le même gang. Et ne vous faites pas prendre : ils oublient vite qui vous étiez.',
      () => `De la famille : ${fam} / ${DARK_FLAGS.length} pays`,
      () => fam >= DARK_FLAGS.length),
    stage('list', 'La liste noire', `Franchir la ligne : infamie ${BLACKLIST.infamy}`,
      () => `Chaque affaire noire ajoute ${Math.min(...kinds)} à ${Math.max(...kinds)} d'infamie à votre dossier secret, une cargaison sous sanctions ${SANCTION.infamy}. À ${BLACKLIST.infamy}, il sort au grand jour : liste noire internationale, pour toujours. Les ports des pays qui appliquent les sanctions se ferment et seule la banque de l'ombre prête, mais les chargeurs des ports louches ne regardent plus votre réputation. Alerte à ${BLACKLIST.warn}. Le tableau dit combien d'affaires il reste avant la ligne.`,
      () => `Le dossier grossit. À ${BLACKLIST.infamy} d'infamie, il sort, et c'est la liste noire. Pour toujours. Les ports honnêtes ferment, la banque de l'ombre prête cher, mais les ports louches vous ouvrent leurs chargeurs. C'est là que la vraie partie commence. Vous êtes prévenu.`,
      () => `Dossier : ${Math.round(infamyTotal(c))} / ${BLACKLIST.infamy}`,
      () => !!c.blacklisted),
    stage('order', 'Faire basculer l\'ordre des mers', `Faire tomber l'ordre des mers à ${VICTORY.shadowOrder}, et l'y tenir ${months} mois`,
      () => `L'ordre des mers est une jauge pour le monde entier, au repos à ${ORDER.rest}. Chaque affaire noire livrée la fait descendre, d'autant plus que vous les enchaînez (plein effet à ${ORDER.ramp} sur ${ORDER.pullMonths} mois), une cargaison sous sanctions moitié moins ; les colis, les mois sur la liste, les méfaits et la grosse affaire de l'année aussi. Les compagnies honnêtes la remontent (aides d'urgence, dénonciations, hauts faits, conseil maritime), et elle remonte seule chaque mois : une flotte qui s'arrête perd du terrain. Sous ${ORDER.low[0]}, le conseil maritime se réunit d'urgence. À ${VICTORY.shadowOrder}, avec une compagnie sur la liste noire et de la famille dans les quatre pays, un compte à rebours de ${months} mois démarre, tout le monde est prévenu : la jauge doit rester à ${VICTORY.shadowOrder} ou moins, sinon il repart de zéro. Au bout, la compagnie qui l'a le plus fait descendre sur ${ORDER.pullMonths} mois gagne, si elle tient toujours ses quatre ✮4. Plus la jauge tombe, plus les pirates, l'assurance et les douanes distraites pèsent sur tout le monde : les autres ont une raison de la remonter.`,
      () => `Bienvenue sur la liste. Il n'y a rien à attendre : il faut tirer. Chaque affaire livrée fait descendre l'ordre des mers, et il remonte tout seul chaque mois. Les honnêtes le remontent aussi, parce que ça leur coûte. À ${VICTORY.shadowOrder}, il faut encore l'y tenir ${months} mois. Et garder vos quatre familles.`,
      () => (shadowSet(c) ? `Ordre des mers : ${Math.round(v)} → ${VICTORY.shadowOrder} · traction : ${lead.text}` : `Ordre des mers : ${Math.round(v)} → ${VICTORY.shadowOrder} · de la famille : ${fam} / ${DARK_FLAGS.length} pays`)),
  ];
}
// La première étape pas encore franchie à partir de `from` (la dernière ne l'est jamais).
const openAt = (R, from) => { let i = Math.min(from, R.length - 1); while (i < R.length - 1 && R[i].done()) i++; return i; };
// La route d'un conseiller pour la carte et la fenêtre de choix : nom et objectif de chaque étape, l'étape en cours
// (gardée pour le conseiller de la compagnie, calculée pour un autre), son explication et l'avancement.
export function advisorRoute(state, c, id = c.advisor.id) {
  const R = routeOf(state, c, id), A = c.advisor;
  const at = id === A.id && A.route ? Math.min(A.route.at, R.length - 1) : openAt(R, 0);
  return { at, stages: R.map((s) => ({ key: s.key, name: s.name, goal: s.goal })), how: R[at].how(), say: R[at].say(), prog: R[at].prog() };
}
// Le titre d'une parole d'étape (« Étape 2 / 5 · La première affaire noire »).
export const stageTitle = (route) => `Étape ${route.at + 1} / ${route.stages.length} · ${route.stages[route.at].name}`;

// Avancement vers le chemin du conseiller : la victoire (0..1), ou le rang au classement pour Max.
export function advisorGoal(state, c) {
  const path = ADVISOR_PATH[c.advisor.id];
  if (path === 'riche') return { path, rank: rankOf(state, c), of: activeCompanies(state).length };
  return { path, frac: victoryProgress(state, c, path).frac, on: victoryOn(state, path) };
}

// ---------- Max : un concurrent à 75 % d'une victoire, et comment le freiner ----------
export const BLOCK_HOW = {
  domination: 'Pour le freiner : reprenez-lui une mer (y charger plus de tonnes que lui, médaille 🚩). Une campagne contre ses navires y aide.',
  get reputation() { return `Pour le freiner : une campagne contre son image le fait retomber sous 100 ; s'il n'y revient pas en ${VICTORY.repHoldGrace} jours, son compte à rebours repart de zéro.`; },
  legend: 'Pour le freiner : prenez-lui un record. Un record tenu sur le papier se reprend par un coup honnête.',
  shadow: 'Pour le freiner : ruinez-le. Une faillite efface sa flotte fantôme (campagnes contre ses navires ou ses clients, à deux c\'est plus fort).',
};
// Concurrents passés à 75 % (ou plus) d'une victoire : { 'id:victoire': true }.
function rivalMarks(state, c) {
  const out = {};
  for (const r of activeCompanies(state)) {
    if (r.id === c.id) continue;
    for (const [kind, step] of Object.entries(r.victoryMarks || {})) if (step >= 1 && victoryOn(state, kind)) out[`${r.id}:${kind}`] = true;
  }
  return out;
}
// Concurrents à surveiller (carte de Max) : à 75 % ou plus d'une victoire.
export const rivalsToBlock = (state, c) => Object.keys(rivalMarks(state, c)).map((k) => {
  const [id, kind] = k.split(':');
  const r = state.companies[+id];
  return { rival: r, kind, frac: victoryProgress(state, r, kind).frac };
});

// ---------- Le conseil du mois ----------
// Au plus un, le plus utile d'abord, seulement quand un test se déclenche ; jamais le même deux mois de suite (pas de
// rengaine : le mois suivant, un autre conseil ou rien).
// ---------- Pourquoi une note baisse ----------
// Choix du propriétaire 2026-12-13 : « c'est un jeu de gestion, avec beaucoup de règles à digérer. Pas « améliorez votre
// vertu », mais pourquoi elle baisse et comment elle remonte. » Le bilan du mois écoulé (company.standingLast, sim/game.js)
// donne la cause qui a le plus pesé ; FALL_WHY dit ce qu'elle veut dire et comment l'éviter, FALL_UP comment la note
// remonte. Les causes sont les libellés de changeTrust / changeVirtue (sim/core.js) ; une cause absente d'ici n'a que
// FALL_UP.
const FALL_WHY = {
  'retards': 'Un retard reste dans la mémoire des chargeurs une dizaine de mois. Prenez les contrats que le navire tient à temps : l\'offre montre son arrivée prévue, et « retard probable » quand ça ne passe pas.',
  'cargaisons avariées': 'Les tempêtes et les avaries en mer abîment la cargaison. Un navire en bon état en subit moins : passez au chantier les navires usés.',
  'détentions': 'Les inspecteurs retiennent les navires usés. Passez au chantier avant un port strict : le risque d\'inspection est affiché avant d\'appareiller.',
  'simple coque': 'Le vieux pétrolier à simple coque est contrôlé à chaque escale dans un port strict. Une coque renforcée, au chantier, y met fin.',
  'pannes sèches': 'Un navire à court de carburant reste en panne en mer. Faites le plein avant de partir : Appareiller montre ce que demande la route.',
  'contrats abandonnés': 'Un contrat abandonné, c\'est un chargeur laissé sans navire. Ne signez que ce que le navire peut tenir.',
  'naufrages': 'Les vieux navires usés coulent plus souvent dans la tempête. Réparez-les, et lisez les risques de la route avant de partir.',
  'navires détournés': 'Les pirates attaquent dans leurs zones, en rouge sur la carte. Contournez-les, ou prenez un équipage qui sait se défendre.',
  'saisies de la banque': 'La banque saisit un navire quand le découvert dépasse ce qu\'elle tolère. Gardez de la trésorerie : le banquier prévient avant.',
  'marchandise louche': 'Les lots douteux des ports louches coûtent de la confiance et de la vertu.',
  [BACK_TO_TARGET]: 'Vos concurrents livrent plus souvent à l\'heure que vous : votre confiance glisse vers ce que vaut votre fiabilité face à eux.',
  'campagnes de presse': 'Un concurrent mène une campagne de presse contre vous. La rumeur dit ce que coûte la parade.',
  'pétrole': 'Chaque départ chargé de pétrole en coûte, brut ou raffiné.',
  'affaires noires': 'Les affaires noires se savent, même sans preuve.',
  'contrebande': 'Une cargaison de contrebande saisie fait la une.',
  'douanes et amendes': 'Les amendes et les saisies de la douane font la une. Le risque de chaque colis et de chaque port sous embargo est écrit sur l\'offre.',
  'marées noires': 'Une marée noire vient d\'un pétrolier usé ou à simple coque. Réparez-le, ou faites renforcer sa coque au chantier.',
  'scandales': 'Une campagne contre un concurrent s\'est ébruitée : chaque coup peut fuir, et le scandale retombe sur vous.',
  'coups bas': 'Le milieu jase sur vos coups bas, même sans preuve.',
  'faux certificats': 'Le certificat de complaisance a été découvert.',
  'infamie': 'L\'infamie, le prix des affaires noires découvertes, plafonne la confiance et la vertu, pour de bon.',
};
const FALL_UP = {
  confidence: 'Pour la remonter : des livraisons à l\'heure, plus souvent que vos concurrents. Bureau › Compagnie compare votre fiabilité à celle du marché.',
  virtue: 'Pour la remonter : des cargaisons utiles (céréales, café et cacao, fruits et viande, bois), une aide d\'urgence livrée à temps, un chargeur tricheur dénoncé, ou la vitesse réduite (bonus sous le curseur de vitesse).',
};
// La plus forte baisse nette du mois écoulé (au moins ADVISE.fallMin points) et la cause qui a le plus pesé, si elle n'a
// pas été dite depuis ADVISE.fallEvery mois. La lente dérive (conduite propre, oubli) n'est pas une cause ; le retour
// vers la cible, si : il dit que les concurrents font mieux.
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
    max: () => 'Faites travailler vos cargos, vraquiers et porte-conteneurs dans les deux sens, capitaine : dans Appareiller, le chiffre sur chaque port compte les contrats qui y attendent ce navire. Visez un port qui en a : le retour paie aussi le carburant et les escales. Pétroliers, gaziers, frigorifiques et transporteurs de voitures, eux, rentrent à vide : c\'est normal, leur contrat paie le retour.',
    petruta: () => 'Faites revenir vos cargos, vraquiers et porte-conteneurs chargés. Dans Appareiller, le chiffre sur chaque port : les contrats qui y attendent ce navire. Un retour chargé paie son carburant, ses escales, et compte ses tonnes dans deux mers. … À vide, rien. Pétroliers, gaziers, frigorifiques et transporteurs de voitures, eux, rentrent à vide : leur contrat paie le retour.',
    grace: () => 'Une astuce pour vos cargos, vraquiers et porte-conteneurs : dans Appareiller, le chiffre sur chaque port compte les contrats qui y attendent votre navire. Choisissez un port qui en a, et chaque retour paiera son carburant et ses escales ! Vos pétroliers, gaziers, frigorifiques et transporteurs de voitures, eux, rentrent à vide, et c\'est très bien : leur contrat paie le retour.',
    leo: () => 'Mon secret, rien que pour vous : dans Appareiller, le chiffre sur chaque port compte les contrats qui y attendent le navire. Mes cargos, mes vraquiers et mes porte-conteneurs n\'ont jamais visé un port à zéro. Un retour chargé paie son carburant et ses escales. Mes pétroliers et mes gaziers, eux, rentraient à vide : leur contrat payait le retour.',
  },
  // Le navire le moins rentable depuis son achat (s : son nom ; f : ses chiffres, sim/core.js shipYield ; mid : la
  // rentabilité médiane de la flotte jugée). En perte, la somme ; sinon, sa rentabilité contre celle de la flotte.
  rent: {
    max: (s, f, mid) => (f.result < 0
      ? `Trouvez au ${s} des contrats à sa taille, ou vendez-le pour un navire qui rapporte, capitaine : il a perdu ${money(-f.result)} depuis son achat. Bureau › Résultats › Par navire, tri « Rentabilité » : il est en bas de la liste !`
      : `Trouvez au ${s} des contrats à sa taille, ou vendez-le pour un navire qui rapporte, capitaine : depuis son achat, il rapporte ${pctOf(f.annual)} de son prix par an, quand la moitié de la flotte fait ${pctOf(mid)} ou plus. Bureau › Résultats › Par navire, tri « Rentabilité » !`),
    petruta: (s, f, mid) => (f.result < 0
      ? `Des contrats à sa taille pour le ${s}, ou vendez-le. Il a perdu ${money(-f.result)} depuis son achat. … Bureau › Résultats › Par navire, tri « Rentabilité ».`
      : `Des contrats à sa taille pour le ${s}, ou vendez-le. Depuis son achat, ${pctOf(f.annual)} de son prix par an ; la moitié de votre flotte fait ${pctOf(mid)} ou plus. … Bureau › Résultats › Par navire, tri « Rentabilité ».`),
    grace: (s, f, mid) => (f.result < 0
      ? `Des contrats à sa mesure pour le ${s}, ou un nouveau propriétaire qui saura l'employer ! Il a perdu ${money(-f.result)} depuis son achat : Bureau › Résultats › Par navire, tri « Rentabilité », montre ce qui lui coûte.`
      : `Des contrats à sa mesure pour le ${s}, et il repartira ! Depuis son achat, il rapporte ${pctOf(f.annual)} de son prix par an, quand la moitié de vos navires font ${pctOf(mid)} ou plus : Bureau › Résultats › Par navire, tri « Rentabilité ».`),
    leo: (s, f, mid) => (f.result < 0
      ? `Changez la route du ${s}, ou vendez-le : il a perdu ${money(-f.result)} depuis son achat. Moi, je trie Bureau › Résultats › Par navire par « Rentabilité » chaque semaine. Un navire qui perd ne bat aucun record.`
      : `Changez la route du ${s}, ou vendez-le : depuis son achat, il rapporte ${pctOf(f.annual)} de son prix par an, quand la moitié de vos navires font ${pctOf(mid)} ou plus. Moi, je trie Bureau › Résultats › Par navire par « Rentabilité » chaque semaine. Mes navires étaient tous en haut de la liste.`),
    viktor: (s, f) => (f.result < 0
      ? `Un contrat et un colis à chaque voyage pour le ${s}, ou vendez-le. Il a perdu ${money(-f.result)} depuis que vous l'avez acheté. Les autres paient pour lui. Bureau › Résultats › Par navire, tri « Rentabilité », si les chiffres vous intéressent.`
      : `Un contrat et un colis à chaque voyage pour le ${s}, ou vendez-le. C'est le plus mauvais placement de votre flotte depuis que vous l'avez acheté : ${pctOf(f.annual)} de son prix par an. Les autres paient pour lui. Bureau › Résultats › Par navire, tri « Rentabilité », si les chiffres vous intéressent.`),
  },
  // Le premier départ à vide d'un navire « aller simple » (choix du propriétaire 2026-12-13 : « que le joueur comprenne
  // qu'il ne fait pas une bêtise : selon les navires, c'est normal »). Une fois par partie, quel que soit le conseiller.
  oneWay: {
    max: () => 'Un retour à vide n\'est pas toujours de l\'argent perdu, capitaine : pétroliers, gaziers, frigorifiques et transporteurs de voitures chargent dans un sens, et leur contrat a déjà payé le retour. Ce sont vos cargos, vraquiers et porte-conteneurs qui doivent revenir pleins !',
    petruta: () => 'Un retour à vide. … C\'est normal. Pétroliers, gaziers, frigorifiques et transporteurs de voitures chargent dans un sens ; leur contrat paie le retour. Les cargos, vraquiers et porte-conteneurs, eux, reviennent pleins.',
    grace: () => 'Un retour à vide, et tout va bien ! Pétroliers, gaziers, frigorifiques et transporteurs de voitures chargent dans un sens ; leur contrat paie déjà le retour. Vos cargos, vraquiers et porte-conteneurs, eux, peuvent charger à l\'aller comme au retour.',
    leo: () => 'Un retour à vide ? Mes pétroliers en faisaient tout le temps, et ils battaient des records : pétroliers, gaziers, frigorifiques et transporteurs de voitures chargent dans un sens, et leur contrat paie le retour. Mes cargos et mes vraquiers, eux, ne rentraient jamais vides.',
    viktor: () => 'Un retour à vide. Ne vous excusez pas. Pétroliers, gaziers, frigorifiques et transporteurs de voitures chargent dans un sens, et le contrat paie le retour. Un cargo, lui, trouve toujours quelque chose à porter. Un colis, par exemple.',
  },
  // Pourquoi une note a baissé (fallOf) : la phrase d'ouverture ; la cause, ce qu'elle veut dire et comment remonter
  // suivent. Pas de Viktor : l'ombre se moque de l'image.
  fall: {
    max: (key, n) => (key === 'virtue' ? `Votre vertu a perdu ${n} points le mois dernier, capitaine.` : `Votre confiance a perdu ${n} points le mois dernier, capitaine.`),
    petruta: (key, n) => (key === 'virtue' ? `Vertu : ${n} points de moins le mois dernier. …` : `Confiance : ${n} points de moins le mois dernier. …`),
    grace: (key, n) => (key === 'virtue' ? `Votre vertu a perdu ${n} points le mois dernier, rien d'irréparable !` : `Votre confiance a perdu ${n} points le mois dernier, rien d'irréparable !`),
    leo: (key, n) => (key === 'virtue' ? `Votre vertu a perdu ${n} points le mois dernier. La mienne ne baissait jamais.` : `Votre confiance a perdu ${n} points le mois dernier. Moi, les chargeurs m'attendaient.`),
  },
  worn: {
    max: (s, x) => `Passez le ${s} au chantier, capitaine (onglet Escale) : à ${x} d'état, il tombe plus souvent en avarie et les inspecteurs le retiennent. Un navire réparé gagne de l'argent, un navire retenu en perd !`,
    petruta: (s, x) => `Le ${s} au chantier (onglet Escale). ${x} d'état. … Il casse plus souvent, et les inspecteurs le retiennent.`,
    grace: (s, x) => `Un petit passage au chantier pour le ${s} (onglet Escale) ! À ${x} d'état, il risque plus d'avaries et de retenues aux inspections, donc des retards.`,
    leo: (s, x) => `Réparez le ${s} (onglet Escale) : à ${x} d'état, il tombe en avarie et se fait retenir aux inspections. Mes navires, eux, brillaient comme ma première coupe.`,
    viktor: (s, x) => `Réparez le ${s} (onglet Escale). À ${x} d'état, il casse, et les inspecteurs le retiennent. Un vieux cargo, oui. Une épave, non.`,
  },
  // Qui mène (leadLine) : r, la compagnie ; p, la victoire qu'elle approche. Puis le pourquoi (leadWhy) et BLOCK_HOW.
  lead: {
    max: (r, p) => `Ouvrez l'œil, capitaine : ${r} mène la partie, en route vers « ${p} ».`,
    petruta: (r, p) => `${r}. En tête. Vers « ${p} ». …`,
    grace: (r, p) => `Capitaine, ${r} mène la course vers « ${p} », mais rien n'est joué !`,
    leo: (r, p) => `${r} mène la partie, vers « ${p} ». Ça me rappelle quelqu'un : moi.`,
    viktor: (r, p) => `${r} mène, vers « ${p} ». Ils se croient déjà arrivés.`,
  },
  // Le cap (farWarning) : la compagnie est vraiment loin derrière sur le chemin du conseiller. open : qui mène (r) sur quel
  // chemin (p) ; road : l'autre chemin (p) où elle est dans la course, et le conseiller qui y mène (who), dit seulement
  // s'il existe (choix du propriétaire 2026-12-18 : « sinon, aucun intérêt à changer »).
  far: {
    max: {
      open: (r) => `À ce rythme, ${r} finira bien plus riche que vous, capitaine.`,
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
      road: (p, who) => `Ou alors, sur « ${p} », vous êtes dans la course. ${who} vous y mènerait. Moins bien que moi, évidemment.`,
    },
    viktor: {
      open: (r) => `${r} vous laisse loin derrière dans l'ombre. Je m'en doutais.`,
      road: (p, who) => `Sur « ${p} », vous êtes encore dans la course. Allez voir ${who}. Je ne vous retiendrai pas.`,
    },
  },
};

// Qui mène (sim/closeness.js threatTo), et pourquoi, en phrases entières (chacune se traduit seule) ; sans le
// seuil (choix du propriétaire 2026-12-18 : « inutile que le conseiller dise le seuil lui-même »).
export function leadWhy(state, F) {
  const x = F.info, n = F.c.name, out = [];
  if (F.kind === 'domination') {
    if (x.parts[0].key === 'buyout') return [`${n} a racheté ou dépassé tous ses concurrents.`];
    out.push(!x.held ? `${n} charge plus que les autres dans plusieurs mers, sans en tenir encore une.`
      : x.held === 1 ? `${n} tient déjà une des ${VICTORY.domSeas} mers de la victoire.` : `${n} tient ${x.held} des ${VICTORY.domSeas} mers de la victoire.`);
    out.push(x.level >= 1 ? `Son bureau a déjà le niveau qui ouvre ${VICTORY.domSeas} mers.` : `Son bureau grandit vers le niveau qui ouvre ${VICTORY.domSeas} mers.`);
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
// tous les ADVISE.leadEvery mois ; puis pourquoi, puis comment la freiner (BLOCK_HOW). Vrai si la parole est dite (elle
// prend la place du conseil du mois : une parole par mois).
function leadLine(state, notes, c) {
  const A = c.advisor, F = threatTo(state, c);
  if (!F) { A.lead = null; return false; }
  const key = `${F.c.id}:${F.kind}`;
  if (A.lead?.key === key || state.t - (A.said.lead ?? -1e9) < (ADVISE.leadEvery - 0.5) * MONTH) return false;
  A.lead = { key, t: state.t };
  A.said.lead = state.t;
  const text = [VOICE.lead[A.id](F.c.name, VICTORY_INFO[F.kind].name), ...leadWhy(state, F), BLOCK_HOW[F.kind]].join(' ');
  A.tip = { t: state.t, key: 'lead', text, title: 'En tête' };
  speak(state, notes, c, text, 'En tête', { tip: 'lead' });
  return true;
}

// ---------- Le cap : vraiment loin derrière (sim/course.js) ----------
const PATH_ADVISOR = Object.fromEntries(Object.entries(ADVISOR_PATH).map(([id, p]) => [p, id]));
const FIRST = { max: 'Max', petruta: 'Petruța', grace: 'Grace', leo: 'Leo', viktor: 'Viktor' };
const roadName = (p) => (p === 'riche' ? 'Le plus riche' : VICTORY_INFO[p].name);
// Quoi faire sur la part de la victoire où le meneur a le plus d'avance (libellés de victoryProgress), le geste d'abord,
// puis pourquoi. Une part « Tenue » : le meneur tient déjà son compte à rebours, le geste est de le freiner (BLOCK_HOW).
// '' : « Le plus riche », qui n'a pas de parts. Une part absente d'ici : l'étape en cours de la route.
const LAG_MOVE = {
  riche: { '': () => 'Faites grossir votre valeur nette : des navires qui rapportent, des voyages chargés dans les deux sens, et des distinctions (chaque haut fait, record ou méfait tenu ajoute une part de vos actifs).' },
  domination: { '1. Mers': () => 'Prenez une mer de plus : chargez-y plus de tonnes que son maître sur douze mois (la page de la médaille 🚩 montre chaque mer). Une mer par niveau de bureau : grossir ouvre la suivante.' },
  reputation: {
    'Réputation': () => 'Remontez la plus basse de vos deux notes : votre réputation, c\'est elle. Des livraisons à l\'heure pour la confiance ; des cargaisons utiles, des aides d\'urgence et la vitesse réduite pour la vertu.',
    'Hauts faits': () => 'Visez les hauts faits les plus rapides : les aides d\'urgence livrées à temps, un chargeur tricheur dénoncé, des chargeurs fidèles (Bureau › Chargeurs). Chacun relève aussi le plafond de votre réputation.',
    'Niveau': () => 'Grossissez : le niveau du bureau suit vos actifs, navires et trésorerie moins les dettes. Des contrats longs et bien payés, et un navire de plus quand les autres rapportent.',
  },
  legend: { 'Records détenus': () => 'Battez un record mal gardé : la page de la médaille 🏆 donne chaque barre et qui la tient. Le plus gros bénéfice sur un voyage tombe en un grand coup ; un record tenu sur le papier se reprend par un coup honnête.' },
  shadow: {
    'Sur la liste noire': () => `Franchissez la ligne : chaque affaire noire grossit votre dossier secret, et à ${BLACKLIST.infamy} d'infamie, c'est la liste noire. Les ports louches vous ouvrent alors leurs chargeurs.`,
    'De la famille (✮4)': () => 'Montez vos étoiles dans les pays sous embargo qui vous manquent : trois affaires noires, un service et un colis pour le même gang font passer de ✮3 à ✮4. Prise par la douane, une affaire noire coûte une étoile.',
    'Ordre des mers': () => 'Enchaînez les affaires noires : chacune fait descendre l\'ordre des mers, d\'autant plus que vous les enchaînez, et la jauge remonte seule chaque mois.',
    'Traction sur 12 mois': () => `Enchaînez les affaires noires : la victoire va à la compagnie qui a le plus fait descendre l'ordre des mers sur ${ORDER.pullMonths} mois.`,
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
// La mise en garde, dans la voix du conseiller : qui mène, là où ça coince (la part de la victoire où le meneur a le plus
// d'avance), quoi faire (LAG_MOVE), puis l'autre chemin, seulement si la compagnie y est dans la course.
function farWarning(state, c, s) {
  const A = c.advisor, path = ADVISOR_PATH[A.id], V = VOICE.far[A.id];
  const lag = lagOn(state, c, path, s.best);
  const R = advisorRoute(state, c);
  const move = /Tenue$/.test(lag || '') ? BLOCK_HOW[path] : LAG_MOVE[path]?.[lag ?? '']?.() || `Votre étape en cours : « ${R.stages[R.at].name} ».`;
  const road = otherRoad(state, c, path, Object.values(ADVISOR_PATH));
  return [V.open(s.best.c.name, roadName(path)), lag ? `Là où ça coince : « ${lag} ».` : null, move,
    road ? V.road(roadName(road), FIRST[PATH_ADVISOR[road]]) : null].filter(Boolean).join(' ');
}
function tips(state, c) {
  if (state.t < ADVISE.tipFrom * MONTH) return null; // la visite guidée et la première étape suffisent pour commencer
  const ships = shipsOf(state, c.id), A = c.advisor, out = [];
  // Le conseil propre à sa voie : une occasion du moment (un colis qui attend) passe en premier, les autres après les
  // conseils communs.
  const path = pathTip(state, c);
  if (path?.now) out.push(path);
  // Pourquoi la confiance ou la vertu a baissé le mois dernier, et comment elle remonte.
  const fall = VOICE.fall[A.id] && fallOf(state, c);
  if (fall) out.push({ key: `fall-${fall.key}`, mark: [`fall:${fall.key}:${fall.src}`],
    text: [VOICE.fall[A.id](fall.key, fall.n), `Cause principale : ${fall.src}.`, FALL_WHY[fall.src], FALL_UP[fall.key]].filter(Boolean).join(' ') });
  // Voyages à vide sur les 90 derniers jours.
  const t = recentTrips(state, c);
  if (VOICE.empty[A.id] && t.n >= ADVISE.emptyMin && t.empty / t.n >= ADVISE.emptyShare) out.push({ key: 'empty', text: VOICE.empty[A.id]() });
  // Le navire le moins rentable depuis son achat : au plus tous les six mois, jamais le même deux fois dans l'année (mark :
  // les dates à garder dans A.said quand le conseil est dit).
  const w = worstShip(state, c), said = A.said || {};
  if (w && state.t - (said.rent ?? -1e9) >= ADVISE.yieldEvery * MONTH && state.t - (said[`rent:${w.s.id}`] ?? -1e9) >= 365 * D) out.push({ key: 'rent', text: VOICE.rent[A.id](w.s.name, w.f, w.mid), mark: ['rent', `rent:${w.s.id}`] });
  // Un navire usé.
  const worn = ships.filter((s) => s.condition < ADVISE.worn && s.busyWhat !== 'réparation').sort((a, b) => a.condition - b.condition)[0];
  if (worn) out.push({ key: 'worn', text: VOICE.worn[A.id](worn.name, pct(worn.condition)) });
  if (path && !path.now) out.push(path);
  // En dernier : l'étape en cours de la route, redite avec l'avancement, au plus une fois tous les trois mois (A.route.t :
  // la dernière fois qu'elle a été dite).
  const R = advisorRoute(state, c);
  if (A.route && state.t - A.route.t > (ADVISE.remindMonths - 0.5) * MONTH) out.push({ key: `stage-${R.stages[R.at].key}`, text: R.say, title: stageTitle(R), prog: R.prog, stage: true });
  const last = A.tip && state.t - A.tip.t <= 32 * D ? A.tip.key : null;
  return out.find((x) => x.key !== last) || null;
}

function pathTip(state, c) {
  const id = c.advisor.id;
  if (id === 'max') {
    const worth = netWorth(state, c.id);
    // Passé FLEET.free navires, un navire de plus paie des frais de siège : un plus gros à la place d'un petit.
    if (c.debt <= 0 && worth > 0 && c.cash > ADVISE.idleCash * worth) return { key: 'idle', text: shipsOf(state, c.id).length >= FLEET.free
      ? `Mettez ces ${money(c.cash)} au travail, capitaine : au-delà de ${FLEET.free} navires, chaque navire de plus ajoute des frais de siège. Vendez un petit navire et achetez-en un plus gros : plus de cale, et pas un sou de frais en plus !`
      : `Mettez ces ${money(c.cash)} au travail, capitaine : un navire de plus, tant que les autres rapportent. L'argent qui dort en caisse, sans dette, ne rapporte rien !` };
  } else if (id === 'petruta') {
    // Une mer à vous où un concurrent vous suit de près d'abord, sinon celle qui basculerait le plus vite vers vous.
    const thin = seaShares(state).filter((r) => r.ruler === c.id).map((r) => ({ r, ch: seaChaser(state, r, c.id) }))
      .filter((x) => x.ch && x.ch.k >= ADVISE.seaThin).sort((a, b) => b.ch.k - a.ch.k)[0];
    if (thin) return { key: 'seaThin', text: `Des voyages chargés vers ${seaAt(thin.r.ix).name}. ${state.companies[thin.ch.co].name} y charge déjà ${pctOf(thin.ch.k)} de vos tonnes. … Ça ne tient pas.` };
    const near = nearSea(state, c.id);
    if (near && seaHeld(state, c.id) < seaCap(c)) {
      const R = seaAt(near.ix), by = near.ruler != null ? state.companies[near.ruler] : null;
      return { key: 'seaNear', text: by
        ? `Des voyages chargés vers ${R.name}. Vous y chargez ${pctOf(seaReach(near, c.id))} des tonnes de ${by.name} ; plus que lui, et elle est à vous. … Elle est à prendre.`
        : `Des voyages chargés vers ${R.name}. Vous y faites ${pctOf(seaShare(near, c.id))} des tonnes ; il en faut plus de la moitié. … Elle est à prendre.` };
    }
  } else if (id === 'grace') {
    // L'ordre des mers en Eaux troubles : ce que la compagnie peut faire pour le remonter (sim/order.js ORDER.moves).
    if (orderOf(state) < ORDER.low[0]) return { key: 'order', text: 'Remontons l\'ordre des mers ! Une aide d\'urgence livrée à temps, un chargeur tricheur dénoncé, ou l\'informateur d\'un port : il vous dit quel navire rival porte une cargaison noire, et la douane fait le reste. Plus l\'ordre remonte, plus il y a de contrats premium, et moins les pirates rôdent.' };
    const oil = shipsOf(state, c.id).some((s) => (s.st?.trips || []).some((tr) => tr.d0 >= state.t - MONTH && OIL_GOODS.includes(tr.good)));
    if (oil) return { key: 'oil', text: 'Pour « La plus respectée », préférez les céréales, le café et le cacao, les fruits et la viande, le bois : ils rapportent de la vertu. Chaque départ chargé de pétrole en coûte, laissez-le aux autres !' };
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
    if (best) return { key: 'near', text: `Creusez l'écart sur votre record « ${best.R.name} » : ${best.o.name} n'est plus qu'à ${pctOf(best.gap)}. À moi, personne n'a jamais rien pris.` };
  } else if (id === 'viktor') {
    // Un navire à quai dans un port louche, ou qui y arrive bientôt, sans colis à bord, alors que des colis y attendent :
    // le mieux payé.
    for (const s of shipsOf(state, c.id)) {
      if (s.contraband || sealedTransponder(s) || s.hijacked || s.seized) continue;
      const docked = s.status === 'port', p = docked ? s.port : s.status === 'sea' ? s.voyage?.to : null;
      if (!p || !SHADY_PORTS.includes(p) || (!docked && s.voyage.eta - state.t > ADVISE.parcelDays * D)) continue;
      const o = (state.offers || []).filter((x) => x.from === p && x.expires > state.t).sort((a, b) => b.pay - a.pay)[0];
      if (!o) continue;
      // Une prise qui coulerait la compagnie (FINE_SHARE.sink, sim/shady.js) : Viktor le dit, sans interdire (choix du propriétaire 2026-12-09).
      const fine = seizureFine(o.pay);
      if (fine > FINE_SHARE.sink * Math.max(1, assetWorth(state, c.id))) return { key: 'colis', now: true, text: `Des colis attendent à ${portName(p)}. Le mieux payé rapporte ${money(o.pay)}, mais pris, il vous coûterait ${money(fine)} : plus du quart de ce que vous possédez. À votre taille, prenez un petit colis vers une douane clémente, ou grandissez d'abord. Les gangs attendront.` };
      return { key: 'colis', now: true, text: docked
        ? `Le ${s.name} est à quai à ${portName(p)}, sans colis. Des colis y attendent, onglet Contrats ; le mieux payé va à ${portName(o.to)} : ${money(o.pay)}. Lisez le risque affiché sur l'offre : c'est votre navire qui le court.`
        : `Le ${s.name} arrive bientôt à ${portName(p)}. Des colis y attendent ; le mieux payé va à ${portName(o.to)} : ${money(o.pay)}. Prenez-en un avant de repartir, s'il en reste. Lisez le risque affiché sur l'offre.` };
    }
  }
  return null;
}

// ---------- Viktor : les gangs qui vous font confiance ----------
// Choix du propriétaire, 2026-12-10 (« il relance les joueurs comme un disque rayé ») : Viktor dit une seule fois par ville
// et par étoile gagnée (✮2, ✮3, ✮4, sim/mafia.js) ce que le gang vous ouvre, et c'est tout ; pour voir ses affaires, on va
// à quai. A.gangs : { port: étoile déjà dite }, jamais oubliée (une étoile perdue puis regagnée n'est pas redite). Une
// vendetta de la Mafia dans le pays : rien d'annoncé tant qu'elle dure, la ville est dite à sa fin. Viktor parle avant la
// route : l'étape « La première affaire noire » renvoie aux villes qu'il vient de nommer, sans les redire.
const darkTitle = 'Affaires noires';
const STAR_SAY = {
  2: (p, home) => (home ? `Chez vous, à ${portName(p)}, le gang vous voit déjà ✮2. Activez vos contacts à quai, cales vides : il aura des services à vous demander.` : `Les gens de ${portName(p)} vous voient ✮2, maintenant. Je ne demanderai pas comment. Activez vos contacts à quai, cales vides : ils auront des services à vous demander.`),
  3: (p) => `${portName(p)} vous prend pour un associé : ✮3. Leurs affaires noires vous attendent à quai, cales vides, et vos contacts en trouveront d'autres.`,
  4: (p) => `À ${portName(p)}, vous êtes de la famille : ✮4. Personne n'y fouillera plus vos navires, et ils vous gardent leurs plus gros coups.`,
};
function viktorDark(state, notes, c) {
  const A = c.advisor, said = (A.said ??= {});
  if (Array.isArray(A.gangs)) A.gangs = Object.fromEntries(A.gangs.map((p) => [p, 2])); // ancienne liste des villes dites
  const heard = (A.gangs ??= {});
  // La levée des sanctions sur l'Iran et le Venezuela est annoncée (sim/events.js EMBARGO_LIFT) : les gangs restent.
  const lift = state.embargo?.next?.kind === 'lift' ? state.embargo.next : null;
  if (lift && state.t - (said[`levee:${lift.at}`] ?? -1e9) >= 365 * D) {
    said[`levee:${lift.at}`] = state.t;
    speak(state, notes, c, `L'Iran et le Venezuela sortent de l'embargo le ${formatDate(lift.at)}. Les gangs restent, leurs étoiles aussi ; seules les cargaisons sous sanctions s'arrêtent là-bas. Et la victoire veut toujours ✮4 dans chaque pays : l'Iran et le Venezuela comptent encore.`, darkTitle);
  }
  for (const p of darkPorts()) {
    const s = starAt(c, p);
    if (s < 2 || s <= (heard[p] || 0) || vendettaOf(state, c, p)) continue;
    heard[p] = s;
    speak(state, notes, c, STAR_SAY[s](p, shadowHome(c, p)), darkTitle);
  }
}

// ---------- Chaque jour ----------
// extra.prog : l'avancement, affiché à côté du titre dans son propre nœud de texte (traduit seul : un titre recollé
// « … · … · … » ne se traduirait pas).
function speak(state, notes, c, text, title, extra = {}) {
  const A = c.advisor;
  A.log.push({ t: state.t, id: A.id, title, text, ...(extra.prog ? { prog: extra.prog } : {}) });
  if (A.log.length > ADVISE.log) A.log.splice(0, A.log.length - ADVISE.log);
  A.unread = true;
  notes.push({ kind: 'advisor', company: c.id, advisor: A.id, title, text, ...extra });
}
export function advisorsDaily(state, notes) {
  if (state.over) return;
  const first = dateOf(state.t).getUTCDate() === 1;
  for (const c of state.companies) {
    const A = c.advisor;
    if (!c.human || c.bankrupt || !A || !A.picked) continue;
    // A.said : la date de chaque parole datée (affaires noires de Viktor, conseil de rentabilité), oubliée après un an.
    if (first) for (const k of Object.keys(A.said ??= {})) if (state.t - A.said[k] > 365 * D) delete A.said[k];
    // Viktor : un gang qui vous fait confiance, dit une fois par ville, avant l'étape qui y renvoie.
    if (A.id === 'viktor') viktorDark(state, notes, c);
    // La route : une étape franchie ouvre la suivante pas encore faite, annoncée une fois (une partie d'avant la route
    // annonce son étape en cours, une fois).
    const R = routeOf(state, c, A.id);
    if (!A.route || A.route.at >= R.length || (A.route.at < R.length - 1 && R[A.route.at].done())) {
      A.route = { at: openAt(R, A.route ? A.route.at + 1 : 0), t: state.t };
      const r = advisorRoute(state, c);
      speak(state, notes, c, r.say, stageTitle(r));
    }
    // Les moments : une parole chacun (ré-armée si le moment ne tient plus).
    for (const s of momentsOf(state, c, A.id)) {
      const ok = s.test();
      if (A.done[s.key]) { if (s.again && !ok) delete A.done[s.key]; continue; }
      if (!ok) continue;
      A.done[s.key] = true;
      speak(state, notes, c, s.say(), s.label);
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
      speak(state, notes, c, by ? `${by.name} vous a pris le record « ${RECORDS[rid].name} ». Moi, quand on m'en prenait un, je le reprenais le mois suivant. Battez-le pour de vrai.` : `Vous n'avez plus le record « ${RECORDS[rid].name} ». Moi, je reprenais toujours les miens. Un record, ça se reprend.`, 'Record perdu');
    }
    A.recs = held;
    // Viktor : la grosse affaire de l'année est prête (sim/bigjob.js), dite une fois par affaire.
    if (A.id === 'viktor' && bigReady(state, c) && A.bigSaid !== (c.bigNext ?? 0)) {
      A.bigSaid = c.bigNext ?? 0;
      speak(state, notes, c, 'Les gangs ont un gros coup pour vous. Amenez un navire libre et vide à quai dans une ville où vous êtes de la famille (✮4) : un cargo ou un porte-conteneurs pour les armes ou la grève, un pétrolier de brut pour le brut volé.', 'Le gros coup');
    }
    // Max : un concurrent passe à 75 % d'une victoire (l'alerte officielle vient de partir) ; comment le freiner.
    const marks = rivalMarks(state, c);
    if (A.id === 'max') for (const k of Object.keys(marks)) {
      if (A.watch[k]) continue;
      const [rid, kind] = k.split(':');
      speak(state, notes, c, `Alerte, capitaine ! ${state.companies[+rid].name} est à ${pctOf(ADVISE.rivalAt)} de la victoire « ${VICTORY_INFO[kind].name} ». ${BLOCK_HOW[kind]}`, 'À freiner');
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
    if (first && !warned) {
      const tip = tips(state, c);
      if (tip) {
        A.tip = { t: state.t, key: tip.key, text: tip.text, title: tip.title };
        if (tip.stage) A.route.t = state.t;
        for (const k of tip.mark || []) (A.said ??= {})[k] = state.t;
        speak(state, notes, c, tip.text, tip.title || 'Ce mois-ci', { tip: tip.key, prog: tip.prog });
      }
    }
  }
}
// Le conseil de ce mois-ci (carte du conseiller), s'il y en a un.
export const monthTip = (state, c) => (c.advisor?.tip && monthIndex(c.advisor.tip.t) === monthIndex(state.t) ? c.advisor.tip : null);
