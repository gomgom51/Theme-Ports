// Conseillers (choix du propriétaire, 2026-12-07) : un guide par chemin de victoire, choisi après le premier contrat
// encaissé (Petruța, la conseillère par défaut, présente la visite guidée). Aucun bonus de jeu : il mène la
// compagnie sur « La route » de sa victoire, étape par étape, et donne au plus un conseil par mois. Changement libre une
// fois par mois du calendrier du jeu (le premier choix ne compte pas). Les compagnies de l'ordinateur n'en ont pas ;
// chaque compagnie d'un joueur a le sien. Aucun tirage au sort : la suite aléatoire de la partie ne bouge pas.
// La route (choix du propriétaire, 2026-12-22 : « short, and explain how some things work… hold your hand so you do the
// right things in the right order ») : un petit geste à la fois, dans l'ordre qui gagne. Une parole dit quoi faire
// maintenant, puis pourquoi, en une quinzaine de mots (18 au plus depuis le 2026-12-24) ; « Comment ça marche », 40 mots au
// plus ; « Montrez-moi » ouvre l'écran. Des bases communes (à l'heure, plein dans les deux sens, remplir ses places, la
// promesse de juin), puis les étapes de la victoire. Jamais « achetez N navires » (2026-12-08 : « c'est une liste de courses »).
// Tout ce qu'ils disent est dans data/advisorlines.js, une page par personnage, avec la règle des paroles ; ici, quand le
// dire, les étapes et ce qu'il faut avoir lu avant (la caisse, la dette, le fret : moneyMood).
// Règle n° 1 : les alertes officielles (75 % et 90 % d'une victoire) restent celles de sim/victory.js ; une étape qu'une
// scène du jeu fête déjà (niveau, haut fait, record, liste noire) n'a pas de parole de victoire : le conseiller explique
// seulement l'étape suivante, après la scène.
import { HOURS_PER_DAY, dateOf, formatDate } from './util.js';
import { ADVISOR_LINES, SHARED } from '../data/advisorlines.js';
import { netWorth, assetWorth, shipsOf, activityOf, STANDING_DRIFT, BACK_TO_TARGET, levelOf, portName, infamyTotal, shipYield, REP_BASE_CAP, FLEET, SHADOW_BANK, BANK, creditLimit, repCap, TRUST } from './core.js';
import { VICTORY, VICTORY_INFO, VICTORY_KINDS, victoryOn, victoryProgress, activeCompanies, shadowLead, shadowReady, legendFrozen, dominationRivals } from './victory.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { ORDER, COUNCIL, orderOf, pullOf } from './order.js';
import { councilWaits } from './council.js';
import { hon, deedCount, recordsHeld, legendCount, recordHolder, honoursHeld, imageShare, imageFor, RECORDS, RECORD_IDS, DEEDS, DEED_IDS, HONOURS, IMAGE, BADGES, badgePlaces, badgesNote } from './honours.js';
import { TAKEOVER, BREAK, OFFERS, sizeRatio, raidCash, chestOf, takeoverOdds, takeoverPrice, takeoverFee, canTakeover, overLimit, breakerOf, ownBreak } from './takeover.js';
import { SANCTION, DARK_KINDS, CHARITY, darkPorts, vendettaOf } from './dark.js';
import { BRIBE } from './bribe.js';
import { MAFIA, STAR_NAMES, starAt, starIn, familyIn, DARK_FLAGS } from './mafia.js';
import { lowRespect } from './lowrespect.js';
import { SHADY_PORTS } from '../data/sanctions.js';
import { BLACKLIST } from './shadow.js';
import { shadowHome } from './home.js';
import { OIL_GOODS, USEFUL_GOODS } from '../data/goods.js';
import { PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { TECH_STEPS } from '../data/tech.js';
import { BALLAST_HOLD, holdFor, fitsPort, portHandles } from './economy.js';
import { closedCanals, distanceInfo } from './context.js';
import { inspectionThreshold } from './incidents.js';
import { sealedTransponder, shipDwt } from './tech.js';
import { bigReady } from './bigjob.js';
import { firstCatch, seizureFine, FINE_SHARE } from './shady.js';
import { money, pctOf, dec, numMax1, oddsText } from './format.js';
import { COURSE, COURSE_WORDS, courseDue, courseOpen, standOn, lagOn, otherRoad } from './course.js';
import { threatTo } from './closeness.js';
import { PACT, buysLeft } from './pact.js';
import { SHOW, showOf, showOpen, entriesOf } from './boatshow.js';
import { warMoves, blockBites, contestable, MOVE_OF } from './warroom.js';
import { FORCED, forceWhy, forceShips, forceForecast } from './forcedsale.js';
import { NAVY, navyOp, navyCall, navyWhy, navyRows, navyDone } from './navy.js';
import { distressSale, chestWhy } from './chest.js';
import { SUPPLY, supplyShut } from './supplies.js';
import { STUNTS, STUNT_IDS, STUNT_INFO, stuntOpen, stuntState, stuntText, stuntsDone, stuntsLeft } from './stunts.js';
import { SIX_SEAS } from './regions.js';
import { REOPEN, reopenOn, reopenWhy, reopenRows } from './reopen.js';
import { proofMonths } from './proofs.js';
import { ownPrice } from './owntools.js';
import { FAMILY, FAMILY_MOVES, FAMILY_IDS, familyCheck, councilAhead } from './family.js';
import { PERKS } from './perks.js';

const D = HOURS_PER_DAY;
const MONTH = 365 / 12 * D;
const SEALED_FROM = TECH_STEPS.find((s) => s.sealed).year; // la première génération au transpondeur scellé

// Une parole (data/advisorlines.js) : un texte, ou une fonction des noms et des nombres du moment.
const line = (v, x = {}) => (typeof v === 'function' ? v(x) : v);
const sayOf = (id, key, x) => line(ADVISOR_LINES[id][key], x);

export const ADVISOR_IDS = ['petruta', 'max', 'grace', 'leo', 'viktor'];
// Chemin de chaque conseiller : « riche » (finir le plus riche, et qu'aucun autre ne gagne avant) ou une victoire.
// Échange du propriétaire 2026-12-21 (« la domination, c'est surtout racheter et les actionnaires : Mako sur la
// domination, et Petruța conseillère générale, qui en sait plus sur tout ») : Petruța mène « Le plus riche » et
// présente la visite, Max mène « Seul maître à bord ». Chaque route reste celle de sa victoire ; les paroles sont dans
// la voix de qui la mène.
export const ADVISOR_PATH = { petruta: 'riche', max: 'domination', grace: 'reputation', leo: 'legend', viktor: 'shadow' };

// Seuils des étapes, des paroles et des conseils du mois (propositions approuvées le 2026-12-07, le 2026-12-08, le
// 2026-12-22 et le 2026-12-24).
export const ADVISE = {
  // La route : ce qui franchit une étape.
  onTime: 3, onTimeLeo: 5, // livraisons à l'heure d'affilée (Leo : le record des livraisons à l'heure compte dès le premier jour)
  loadedRun: 3,           // voyages chargés d'affilée
  chase: 5,               // Leo : lancer les collections, autant de ports et autant de marchandises
  ports: 10, goods: 8, families: 4, // Leo : ports vus, marchandises portées, familles de navires avant de passer à la suite
  cities: 5,              // Leo : appels d'offres remportés avant de passer à la suite
  denounceEvery: 5,       // Grace : les chargeurs dénoncés, comptés à voix haute au premier, puis tous les cinq
  growTo: 3, growToLeo: 4, // Petruța : grandir jusqu'au niveau 4 du bureau (indice 3) ; Leo : 5, les records des grandes flottes
  // Une étape qui traîne laisse passer la suivante au bout de tant de mois (« When a step takes a year or depends on luck,
  // the advisor gives you the next one meanwhile ») : wait.luck, celles qui attendent une date ou la chance ; wait.basic,
  // les gestes de base ; wait.grow, celles qui demandent de grandir ; wait.habit, une conduite à prendre dès le premier jour
  // (la suivante vient dès que le conseiller a fini de parler, quietDays). Elle reste « en cours » sur la carte.
  wait: { habit: 0.1, luck: 1, basic: 3, grow: 6 },
  juneFrom: 1, juneFromGrace: 3, // la réunion des actionnaires, rappelée un mois avant (Grace : trois, le temps de monter sa réputation)
  listFrom: 0.5,          // Viktor : la liste noire, rappelée à la moitié de l'infamie qui y mène
  againDays: 25,          // l'étape en cours dite depuis moins que ça n'est pas redite quand son moment vient
  quietDays: 20,          // un conseiller qui vient de parler ne donne pas de conseil du mois (un message par mois, sauf urgence)
  // L'argent avant « achetez » (moneyMood) : le fret moyen a baissé de freightFall en freightDays jours. Sur les courbes de 28
  // parties sauvées (tests/saves), c'est vrai 10 à 33 % du temps, par longues périodes.
  freightDays: 60, freightFall: 0.05,
  // Hors de la route, dit le jour même : Petruța, un navire dont la dette couvre creditShare du prix, au plus tous les offDays
  // jours (Leo aussi : une série d'au moins onTimeLeo) ; Max, une tentative de rachat qui dort, rappelée attemptFrom
  // mois avant la réunion.
  creditShare: 0.5, offDays: 90, attemptFrom: 3,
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
  familyCash: 1.5,        // Viktor : un coup de la famille conseillé avec une fois et demie son prix en caisse
  toolCash: 3,            // Grace, Leo : un outil de « Pour votre propre victoire » conseillé avec trois fois son prix en caisse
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
// hit : le dernier coup du QG stratégique subi dont il a parlé (son numéro) ; seen : la série à l'heure et la valeur livrée sous
// embargo relevées la veille, pour voir le jour où la compagnie quitte la route (offRoad).
export const newAdvisor = (picked = false) => ({ id: 'petruta', picked, changed: null, done: {}, unread: picked, log: [], tip: null, recs: [], watch: {}, route: null, steps: {}, cues: {}, hit: 0, seen: null, bigSaid: null, said: {}, gangs: {}, course: null, lead: null });

// Dit une fois par partie, quel que soit le conseiller du moment : le retour à vide normal ; Viktor : le navire au transpondeur
// scellé, le douanier qui vous connaît, celui qui refuse.
const ONCE = ['oneWay', 'sealed', 'officer', 'officerNo', 'fronts'];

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
    A.done = Object.fromEntries(ONCE.filter((k) => A.done?.[k]).map((k) => [k, true]));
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
  const path = ADVISOR_PATH[id], say = (key, x) => () => sayOf(id, key, x);
  if (path === 'riche') {
    const solo = activeCompanies(state).length < 2;
    return [
      ...(solo ? [] : [step('first', 'Numéro un du classement', () => rankOf(state, c) === 1, say('first'))]),
      ...(state.settings.duration ? [step('end', `${ADVISE.endMonths} mois avant la fin`, () => monthsLeft(state) <= ADVISE.endMonths, () => {
        const n = Math.max(1, Math.round(monthsLeft(state)));
        const lead = activeCompanies(state).filter((o) => o.id !== c.id).sort((a, b) => netWorth(state, b.id) - netWorth(state, a.id))[0];
        if (!lead || rankOf(state, c) === 1) return sayOf(id, 'endFirst', { n });
        return sayOf(id, 'endBehind', { n, r: lead.name, sum: money(netWorth(state, lead.id) - netWorth(state, c.id)) });
      })] : []),
    ];
  }
  if (path === 'domination') {
    const R = dominationRivals(state, c); // le dernier concurrent encore debout
    return [step('last', 'Un seul concurrent encore debout', () => R.out > 0 && R.left.length === 1, () => sayOf(id, 'last', { r: R.left[0].name }))];
  }
  if (id === 'grace') {
    const months = holdMonthsOf(VICTORY.repHoldDays);
    return [
      step('rep', 'Réputation 100 : la tenue commence', () => !!c.repHold, say('holdStart', { n: months, k: VICTORY.repHoldGrace }), { again: true }),
      step('hold', `${ADVISE.holdMonths} mois tenus`, () => heldMonths(state, c.repHold) >= ADVISE.holdMonths, say('holdOn', { n: ADVISE.holdMonths, k: months - ADVISE.holdMonths }), { again: true }),
      // Le conseil attend la mesure du joueur (séance de l'année ou d'urgence) : celle qui sert le mieux maintenant.
      step('voice', 'Le Conseil vous donne sa voix', () => councilWaits(state, c.id), () => councilAdvice(state, c), { again: true }),
    ];
  }
  if (id === 'leo') {
    const months = holdMonthsOf(VICTORY.legendHoldDays);
    return [
      step('hold0', `${VICTORY.legendRecords} records : la tenue commence`, () => !!c.legendHold, say('holdStart', { n: VICTORY.legendRecords, k: months, m: VICTORY.legendRecords + 1 }), { again: true }),
      step('hold', `${ADVISE.holdMonths} mois tenus`, () => heldMonths(state, c.legendHold) >= ADVISE.holdMonths, say('holdOn', { n: ADVISE.holdMonths, k: months - ADVISE.holdMonths }), { again: true }),
    ];
  }
  // viktor : une autre compagnie qui pourrait gagner tire plus fort sur l'ordre des mers (la jauge, ses paliers et les
  // alertes à 75 et 90 % ont déjà leurs annonces : rien de plus ici).
  const lead = shadowLead(state, c);
  return [
    // Sur la liste noire, les autres frappent sans retenue (dénonciation à la douane, coups sous la table sans fuite ni coup
    // bas : sim/warroom.js) ; dit une fois, une semaine après la scène de la liste.
    step('listed', 'Sur la liste', () => !!c.blacklisted && state.t - (c.blacklisted.t ?? 0) >= ADVISE.listedDays * D, say('listed'), { go: 'war' }),
    step('rival', 'Un autre tire plus fort', () => shadowSet(c) && !!lead.best && lead.best.pull > lead.mine, () => sayOf(id, 'rival', { r: lead.best.c.name })), // une fois (la page de la flotte fantôme suit la course)
  ];
}

// Grace, quand le conseil attend la mesure du joueur : un concurrent qui fait tomber l'ordre des mers → la chasse aux
// trafics ; le concurrent le plus près d'une victoire sur des navires usés → les inspections ; une flotte qui porte surtout
// des marchandises utiles → la charte. Le joueur choisit dans la fenêtre du conseil.
function councilAdvice(state, c) {
  const rivals = activeCompanies(state).filter((r) => r.id !== c.id);
  const puller = rivals.map((r) => ({ r, p: pullOf(state, r.id) })).filter((x) => x.p >= ADVISE.pullMin).sort((a, b) => b.p - a.p)[0];
  if (puller) return sayOf('grace', 'voiceHunt', { r: puller.r.name });
  const kinds = Object.keys(VICTORY_INFO).filter((k) => victoryOn(state, k));
  const lead = rivals.map((r) => ({ r, f: Math.max(0, ...kinds.map((k) => victoryProgress(state, r, k).frac)) })).sort((a, b) => b.f - a.f)[0];
  const fleet = lead && shipsOf(state, lead.r.id), worn = fleet ? fleet.filter((s) => s.condition < inspectionThreshold((state.t - s.builtT) / (365 * D))).length : 0;
  if (lead?.f > 0 && worn && worn >= fleet.length / 3) return sayOf('grace', 'voiceInspect', { r: lead.r.name });
  const trips = shipsOf(state, c.id).flatMap((s) => (s.st?.trips || []).filter((tr) => tr.d0 >= state.t - 6 * MONTH && tr.kind !== 'lest'));
  if (trips.length && trips.filter((tr) => USEFUL_GOODS.includes(tr.good)).length >= ADVISE.charterShare * trips.length) return sayOf('grace', 'voiceCharter', { share: pctOf(COUNCIL.charter) });
  return sayOf('grace', 'voiceAny');
}

// ---------- L'argent, lu avant de dire « achetez » ----------
// Choix du propriétaire 2026-12-24 : un conseiller regarde la caisse, la dette et le fret avant de pousser à acheter ou à
// emprunter. Le fret : le taux moyen d'aujourd'hui contre celui d'il y a ADVISE.freightDays jours (state.marketHistory, les
// courbes de Marchés : ce que le joueur voit, rien de l'avenir). Rend null, ou { cheaper } : le prix des navires baisse aussi.
const mean = (rates) => { const v = Object.values(rates); return v.reduce((a, b) => a + b, 0) / v.length; };
function freightFalls(state) {
  const then = (state.marketHistory || []).filter((x) => x.t <= state.t - ADVISE.freightDays * D).pop();
  if (!then || mean(state.market.freight) > (1 - ADVISE.freightFall) * mean(then.freight)) return null;
  return { cheaper: state.market.shipIndex < then.ships };
}
// 'broke' : la caisse est vide ; 'falling' : le fret baisse ; null : rien qui retienne d'acheter.
const moneyMood = (state, c) => (c.cash < 0 ? 'broke' : freightFalls(state) ? 'falling' : null);
// Une parole qui fait acheter, dite selon l'argent : la parole normale, « comptant », ou « n'achetez rien ».
function buying(state, c, id, key, x) {
  if (c.cash < 0) return sayOf(id, 'noBuy');
  const fall = freightFalls(state);
  return fall ? sayOf(id, 'cash', fall) : sayOf(id, key, x);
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
// Un appel à l'aide ouvert dans le monde (sim/dark.js openAid) qu'un navire de la compagnie peut servir : la bonne cale, assez
// grand, il entre dans les deux ports, il est au chargement avant la fin de l'offre et livre à temps. Le même tri que la carte
// des opportunités (ui/opps.js) ; sinon Grace parle du prochain appel, jamais d'une aide impossible.
function aidCall(state, c) {
  const free = shipsOf(state, c.id).filter((s) => s.status !== 'laidup' && !s.seized && !s.hijacked && !(s.status === 'port' && (s.cargo || s.dark)));
  return state.contracts.find((k) => k.charity && !k.charity.relief && !k.charity.reef && k.takenBy == null && k.expires > state.t && free.some((s) => {
    const T = SHIP_TYPES[s.type], hold = holdFor(s.type, k.good);
    if (!hold || shipDwt(s) < k.qty || ![k.from, k.to].every((p) => fitsPort(p, s) && portHandles(p, hold))) return false;
    const at = s.status === 'sea' ? s.voyage.to : s.port, since = s.status === 'sea' ? s.voyage.eta : Math.max(state.t, s.busyUntil || 0), closed = closedCanals(state, s);
    const there = at === k.from ? { nm: 0 } : distanceInfo(at, k.from, closed), leg = distanceInfo(k.from, k.to, closed);
    return !!there && !!leg && since + there.nm / T.speed <= k.expires && leg.nm / T.maxSpeed < (k.charity.leg ?? Infinity);
  }));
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
// l'étape (et en rappel, tous les trois mois au plus ; data/advisorlines.js) : quoi faire, puis pourquoi ; prog() : où vous en
// êtes ; done() : franchie. Options : wait, les mois après lesquels l'étape suivante s'ouvre quand même (ADVISE.wait) ;
// cue(), le moment où l'étape compte (la réunion approche, le salon ouvre…) : une clé neuve la fait redire une fois, même
// passée ; early : son moment la fait dire même avant son tour ; now : sans attendre le calme ; mark(), un relevé gardé à l'ouverture ;
// buy : l'étape fait acheter (dite selon l'argent, et redite quand le fret se met à baisser : tips) ; count() : où elle en est,
// [fait, à faire], pour sa bouée sur la carte (ui/seachart.js). La dernière étape est la victoire elle-même : jamais franchie ici.
const stage = (key, name, goal, go, how, say, prog, done = () => false, opts = {}) => ({ key, name, goal, go, how, say, prog, done, ...opts });

// La réunion des actionnaires approche (fin juin, sim/pact.js) : l'année, du 1er du mois `before` mois avant, sinon null.
function juneOf(state, before) {
  const d = dateOf(state.t), m = d.getUTCMonth();
  return m >= PACT.month - before && m < PACT.month ? `june:${d.getUTCFullYear()}` : null;
}

// Les cinq bases, communes à toutes les victoires : elles font grandir une petite compagnie. Chacun les dit à sa manière
// (data/advisorlines.js : timeLate et timeOk, loaded, places, june).
function basicsOf(state, c, id) {
  const L = ADVISOR_LINES[id], late = hon(c).streak === 0 && (c.delivered || 0) > 0, k = id === 'leo' ? ADVISE.onTimeLeo : ADVISE.onTime;
  const limit = c.pact?.limit ?? PACT.charter, n = shipsOf(state, c.id).length;
  return {
    time: stage(id === 'leo' ? 'never-late' : 'time', id === 'leo' ? 'Jamais en retard' : 'À l\'heure', `${k} livraisons à l'heure d'affilée`, 'contracts',
      () => 'La confiance 🤝 compare vos livraisons à l\'heure à celles des autres, sur une dizaine de mois. Chaque offre montre l\'arrivée prévue, et « retard probable » quand votre navire ne peut pas y être à temps.',
      () => (late ? L.timeLate : L.timeOk),
      () => `À l'heure d'affilée : ${Math.min(hon(c).streak || 0, k)} / ${k}`,
      () => (hon(c).streak || 0) >= k, { wait: ADVISE.wait.basic, count: () => [hon(c).streak || 0, k] }),
    loaded: L.loaded && stage('loaded', 'Plein à l\'aller et au retour', `${ADVISE.loadedRun} voyages chargés d'affilée`, 'sail',
      () => 'Dans Appareiller, le chiffre sur chaque port compte les contrats qui y attendent ce navire. Pétroliers, gaziers, frigorifiques et transporteurs de voitures rentrent à vide : leur contrat a déjà payé le retour.',
      () => L.loaded,
      () => `Voyages chargés d'affilée : ${Math.min(loadedRun(state, c), ADVISE.loadedRun)} / ${ADVISE.loadedRun}`,
      () => loadedRun(state, c) >= ADVISE.loadedRun, { wait: ADVISE.wait.basic, count: () => [loadedRun(state, c), ADVISE.loadedRun] }),
    places: stage('places', id === 'viktor' ? 'De vieux petits cargos' : 'Remplir ses places', 'Aucune place de navire vide', 'broker',
      () => (id === 'viktor'
        ? `Une cale discrète se cache mieux : le courtier note la discrétion de chaque modèle, et un vieux petit cargo est le meilleur. Les navires de génération ${SEALED_FROM} et après ont un transpondeur scellé : ni colis, ni affaire noire.`
        : 'Bureau › Actionnaires montre la limite de navires : au-delà, ils prennent une part du bénéfice. Bureau › Finances montre ce que coûte un prêt. Chez le courtier, les échelles disent à quoi sert chaque modèle.'),
      () => buying(state, c, id, 'places', { n: limit }),
      () => `Navires : ${n} / ${limit}`,
      () => n >= limit, { wait: ADVISE.wait.basic, buy: true, count: () => [n, limit] }),
    june: stage('june', 'La promesse de juin', 'Signer une première promesse', 'pact',
      () => 'Chaque fin juin, vous promettez un résultat pour l\'année : bénéfice, respect, dividende ou honneurs. Plus haute, elle ouvre plus de places. Rompue, elle en retire, et au-delà de la limite, le conseil vend un de vos navires.',
      () => sayOf(id, 'june', { n: PACT.repHigh }),
      () => (c.pact?.open ? 'La réunion est ouverte' : 'Prochaine réunion : fin juin'),
      () => c.pact?.kind != null || !!c.pact?.last,
      { wait: ADVISE.wait.luck, early: true, cue: () => juneOf(state, id === 'grace' ? ADVISE.juneFromGrace : ADVISE.juneFrom) }),
  };
}

// Le haut fait le plus proche, parmi ceux que la compagnie n'a pas : { d, p } (son nom, son avancement).
const nearDeed = (state, c) => DEED_IDS.filter((d) => !hon(c).deeds?.[d]).map((d) => ({ d, p: DEEDS[d].progress(state, c) })).filter((x) => !x.p.impossible).sort((a, b) => b.p.frac - a.p.frac)[0];

function routeOf(state, c, id) {
  const path = ADVISOR_PATH[id], B = basicsOf(state, c, id), H = hon(c), lv = levelOf(c);
  const say = (key, x) => () => sayOf(id, key, x), buy = (key, x) => () => buying(state, c, id, key, x);
  const levelGoal = (i) => `Niveau ${i + 1} du bureau : ${OFFICE_TIERS[i].name.toLowerCase()}`;
  const levelCount = (i) => () => [lv + 1, i + 1];
  const levelProg = (i) => () => `Niveau ${lv + 1} / ${i + 1} · actifs : ${money(assetWorth(state, c.id))} / ${money(OFFICE_TIERS[i].min)}`;
  if (path === 'riche') {
    const up = ADVISE.growTo, rivals = activeCompanies(state).length > 1 && VICTORY_KINDS.some((k) => victoryOn(state, k));
    return [
      B.time, B.loaded, B.places, B.june,
      stage('trade', 'Échanger pour plus gros', 'Remplacer votre plus petit navire', 'broker',
        () => 'Une place compte autant pour un petit navire que pour un grand. Bureau › Résultats › Par navire, tri « Rentabilité », dit lequel rapporte le moins. Le courtier reprend l\'ancien.',
        buy('trade'),
        () => { const m = c.advisor.route?.mark, sh = m && shipsOf(state, c.id).find((x) => x.id === m.id); return sh ? `Le plus petit : le ${sh.name}` : 'Achetez-en un plus gros'; },
        () => lv >= VICTORY.repLevel || tradedUp(state, c, c.advisor.route?.key === 'trade' ? c.advisor.route.mark : null),
        { wait: ADVISE.wait.grow, buy: true, mark: () => smallest(state, c) }),
      stage('bigger', 'Plus gros, pas plus nombreux', levelGoal(up), 'results',
        () => `Le niveau du bureau suit vos actifs : navires et trésorerie, moins les dettes. Au-delà de ${FLEET.free} navires, chacun de plus paie des frais de grande flotte ; un plus gros à la place d'un petit n'en ajoute pas.`,
        buy('bigger', { n: FLEET.free }),
        levelProg(up), () => lv >= up, { wait: ADVISE.wait.grow, buy: true, count: levelCount(up) }),
      stage('image', 'Les honneurs valent de l\'argent', 'Un haut fait, un record ou un méfait', 'deeds',
        () => `Au classement, chaque haut fait, record ou méfait tenu ajoute une part de vos actifs à votre valeur : +${pctOf(imageFor(1))} pour un, +${pctOf(imageFor(3))} pour trois, jusqu'à +${pctOf(IMAGE.cap)}. Chacun donne aussi un avantage, écrit dessus.`,
        say('image'),
        () => `Distinctions : ${honoursHeld(state, c)} · image : +${pctOf(imageShare(state, c))} de vos actifs`,
        () => honoursHeld(state, c) >= 1, { wait: ADVISE.wait.grow }),
      ...(rivals ? [stage('block', 'Freiner celui qui mène', state.settings.duration ? 'Numéro un du classement à la date limite' : 'Numéro un du classement', 'war',
        () => 'Au QG stratégique, chaque coup vise une victoire : contester un record, semer le doute, barrer un rachat, faire tomber un contact. Le prix et l\'effet sont écrits avant de payer.',
        say('block'),
        () => (state.settings.duration ? `Rang : ${rankOf(state, c)} / ${activeCompanies(state).length} · ${Math.max(0, Math.round(monthsLeft(state)))} mois avant la fin` : `Rang : ${rankOf(state, c)} / ${activeCompanies(state).length}`))] : []),
    ];
  }
  if (path === 'domination') {
    // « Seul maître à bord » : racheter ou briser tout le monde (choix du propriétaire 2026-12-20, à la place des mers).
    // L'ordre (choix du propriétaire 2026-12-24) : grossir, choisir sa proie, voir si ses actionnaires vendraient et mettre le
    // prix de côté, promettre des rachats une fois quelqu'un à portée, offrir. Les tentatives s'accordent à la réunion de juin
    // qui suit une promesse tenue : « à portée » se juge un an à l'avance (PACT.aiSight). Promises trop tôt, elles
    // attendent sans servir, et la promesse n'a pas donné de place de navire.
    const R = dominationRivals(state, c), min = TAKEOVER.minLevel, n = R.counted.length, tries = buysLeft(c), size = TAKEOVER.size;
    const sells = (r) => takeoverOdds(state, c, r, TAKEOVER.offerMax).p >= TAKEOVER.aiOddsMin;
    // La proie : celle qu'on brise (endettée au-delà de sa limite, et l'on a le plus dépensé contre elle), sinon la plus à
    // portée dont les actionnaires pourraient vendre, sinon la plus petite à côté de vous. Une phrase entière par cas.
    const byReach = R.left.slice().sort((a, b) => sizeRatio(state, c, b) - sizeRatio(state, c, a));
    const prey = R.left.find((r) => overLimit(state, r) && breakerOf(state, r)?.c === c)
      || byReach.find((r) => sizeRatio(state, c, r) >= size && sells(r)) || byReach[0];
    const ratio = prey ? sizeRatio(state, c, prey) : 0, near = ratio >= size * PACT.aiSight;
    // Ce que coûterait l'offre : la plus basse qui donne une chance sur deux (comme l'ordinateur), sinon la plus haute.
    const ask = prey ? OFFERS.find((k) => takeoverOdds(state, c, prey, k).p >= TAKEOVER.aiOdds) ?? TAKEOVER.offerMax : null;
    const price = prey ? takeoverPrice(state, prey, c, ask) + takeoverFee(state, prey) : 0, cash = raidCash(state, c, price);
    const out = (k) => () => {
      if (!prey) return `Concurrents éliminés : ${R.out} / ${n}`;
      if (overLimit(state, prey) && breakerOf(state, prey)?.c === c) return `Concurrents éliminés : ${Math.min(R.out, k)} / ${k} · ${prey.name} est à briser`;
      return `Concurrents éliminés : ${Math.min(R.out, k)} / ${k} · le plus à portée : ${prey.name}, vous pesez ${dec(Math.max(0, ratio), 1)} fois sa valeur nette`;
    };
    const promised = c.pact?.kind != null && c.pact.reward === 'buys';
    const sizeUp = () => (prey ? sayOf(id, 'prey', { r: prey.name, need: numMax1(size), have: dec(Math.max(0, ratio), 1) }) : sayOf(id, 'noPrey'));
    // Ses actionnaires refuseraient à toute offre : le doute fait baisser une bonne réputation ; l'infamie d'une compagnie de la
    // liste noire s'efface avec la vôtre (sim/takeover.js clearedInfamy), si vos propres affaires noires la laissent monter ; sinon, la briser.
    const from = TAKEOVER.odds.cleanFrom, clean = (r) => r.blacklisted && repCap(c) > from;
    const vote = () => {
      if (!prey || ratio < size) return sizeUp();
      if (!sells(prey) && clean(prey)) return sayOf(id, 'voteClean', { r: prey.name, n: from });
      if (!sells(prey)) return sayOf(id, Math.max(0, prey.infamy || 0) > (prey.reputation ?? 0) ? 'voteBreak' : 'voteNever', { r: prey.name });
      return cash < price ? sayOf(id, 'voteCash', { r: prey.name, sum: money(price) }) : null;
    };
    return [
      B.time, B.loaded, B.places, B.june,
      stage('level', 'Grossir jusqu\'aux rachats', levelGoal(min), 'broker',
        () => 'Vos actifs, ce sont vos navires et votre trésorerie, moins vos dettes. Vendez le plus petit navire, prenez-en un plus gros : il tient dans la même place, et il porte plus.',
        buy('level', { sum: money(OFFICE_TIERS[min].min) }),
        levelProg(min), () => lv >= min, { wait: ADVISE.wait.grow, buy: true, count: levelCount(min) }),
      stage('prey', 'Choisir sa proie', `Peser ${numMax1(size)} fois un concurrent`, 'rank',
        () => 'La médaille 🚩 compare votre taille à celle de chacun. Une bonne réputation retient ses actionnaires, une mauvaise les pousse à vendre. Plus vous attendez, plus il grandit et plus il coûte.',
        sizeUp,
        () => (prey ? `${prey.name} : vous pesez ${dec(Math.max(0, ratio), 1)} / ${numMax1(size)} fois sa valeur` : `Concurrents éliminés : ${R.out} / ${n}`),
        () => R.out > 0 || ratio >= size),
      stage('vote', 'Le vote et le prix', 'Des actionnaires prêts à vendre, et le prix en caisse', 'rank',
        () => prey && clean(prey) ? `Les actionnaires d'une compagnie de la liste noire tiennent à son infamie : au-dessus de ${from}, chaque point de votre réputation en efface un. Le prix se paie comptant : ce que vous avez en caisse, moins vos dettes.`
          : 'Les actionnaires votent selon votre offre, votre réputation et celle de leur compagnie : une bonne réputation ou une forte infamie les retient. Le prix se paie comptant : ce que vous avez en caisse, moins vos dettes.',
        () => vote() ?? sizeUp(),
        () => (prey ? `${prey.name} : ${oddsText(takeoverOdds(state, c, prey, ask).p)} de chances à +${pctOf(ask)} · en caisse, dettes déduites : ${money(Math.max(0, cash))} / ${money(price)}` : `Concurrents éliminés : ${R.out} / ${n}`),
        () => R.out > 0 || (!!prey && !vote()), { wait: ADVISE.wait.grow }),
      stage('promise', 'Promettre des rachats', 'Une promesse de rachats aux actionnaires', 'pact',
        () => `À la réunion de fin juin, choisissez « des rachats » plutôt que des navires. Tenue, la promesse vaut ${PACT.buys[0]} à ${PACT.buys[PACT.buys.length - 1]} tentatives, gardées tant qu'elles ne servent pas. Chaque offre ou créance en use une.`,
        () => sayOf(id, near ? 'promise' : 'promiseShips'),
        () => (promised ? 'Promesse de rachats en cours' : `Tentatives de rachat : ${tries}`),
        () => tries > 0 || promised || R.out > 0, { wait: ADVISE.wait.luck, early: true, cue: () => (c.advisor.steps.june ? juneOf(state, ADVISE.juneFrom) : null) }),
      // Le trésor de guerre (sim/chest.js, choix du propriétaire 2026-12-28) : une seule vente par an, au premier qui paie.
      stage('chest', 'Le trésor de guerre', 'Démanteler une compagnie en difficulté', 'rank',
        () => `Une fois par an, une compagnie en difficulté est à vendre à moitié prix, au premier qui paie comptant. Démantelée, sa valeur entière va dans votre trésor de guerre, qui ne paie que des rachats. Elle use une tentative et ${BREAK.virtue} points de vertu.`,
        say('chest'),
        () => (chestOf(c) > 0 ? `Trésor de guerre : ${money(chestOf(c))}` : distressSale(state) ? `${distressSale(state).name} : ${money(distressSale(state).price)}, jusqu'au ${formatDate(distressSale(state).until, true)}` : 'Aucune compagnie à vendre aujourd\'hui'),
        () => chestOf(c) > 0 || R.out > 0, { wait: ADVISE.wait.luck, cue: () => { const S = distressSale(state); return S && tries > 0 ? `vente:${S.id}` : null; } }),
      stage('offer', 'L\'offre', 'Racheter un premier concurrent', lv < min ? 'broker' : tries <= 0 ? 'pact' : 'rank',
        () => `Une offre va de +${pctOf(TAKEOVER.offerMin)} à +${pctOf(TAKEOVER.offerMax)} de sa valeur, plus ${pctOf(TAKEOVER.fee)} de frais à chaque tentative, même refusée. Vous reprenez ses navires et ses dettes. Après un refus, il faut attendre ${Math.round(TAKEOVER.waitDays / 30)} mois.`,
        () => (lv < min ? sayOf(id, 'offerLevel', { n: min + 1 }) : tries <= 0 ? sayOf(id, near ? 'offerTry' : 'promiseShips')
          : vote() ?? sayOf(id, 'offer', { share: pctOf(TAKEOVER.offerStep), n: Math.round(TAKEOVER.odds.offer * TAKEOVER.offerStep * 100) })),
        () => (Number.isFinite(tries) ? `Tentatives de rachat : ${tries}` : out(1)()),
        () => R.out >= 1, { count: () => [R.out, 1], cue: () => (lv < min ? null : tries > 0 ? `pret:${c.pact?.start?.t ?? 0}` : promised ? null : juneOf(state, ADVISE.juneFrom)) }),
      stage('break', 'Racheter ou briser', 'Deux concurrents éliminés', 'war',
        () => `La créance revient à qui a le plus dépensé contre lui en un an. Il a ${BREAK.graceDays} jours pour ramener sa dette sous sa limite. Elle use une tentative et vous coûte ${BREAK.virtue} points de vertu.`,
        say('break'),
        out(Math.min(2, n)), () => R.out >= Math.min(2, n), { count: () => [R.out, Math.min(2, n)] }),
      stage('door', 'Garder sa porte', 'Racheter ou briser tous vos concurrents', 'finance',
        () => `Chaque concurrent en moins rend les autres prudents, et ils vous frappent ensemble. Celui qui a le plus dépensé contre vous peut vous briser si votre dette passe votre limite. Un concurrent trop gros se brise de la même façon.`,
        say('door'),
        out(n), undefined, { count: () => [R.out, n] }),
    ];
  }
  if (id === 'grace') {
    const months = holdMonthsOf(VICTORY.repHoldDays), grace = VICTORY.repHoldGrace, deeds = deedCount(c), had = H.deeds || {};
    const cheated = Object.values(c.clients || {}).reduce((k, r) => k + (r.incidents || 0), 0), show = showOf(state), up = VICTORY.repLevel;
    const near = () => nearDeed(state, c);
    const call = aidCall(state, c);
    const cleanMonths = Math.round(HONOURS.cleanDays / 30);
    return [
      // Les hauts faits que tiennent les gagnantes (vingt parties du 2026-12-27, quatorze victoires du respect) : « Lanceur d'alerte »,
      // « Corsaire » et « Le Juste » quatorze fois, « Mers propres » treize. Les deux qui demandent deux ans de conduite commencent
      // le premier jour (choix du propriétaire 2026-12-27).
      stage('clean', 'Les mains propres', `Les hauts faits « ${DEEDS.mainspropres.name} » et « ${DEEDS.merspropres.name} »`, 'deeds',
        () => `« ${DEEDS.mainspropres.name} » : ${HONOURS.handsYears} ans sans colis, embargo, affaire noire ni coup bas ; un écart, et tout repart de zéro. « ${DEEDS.merspropres.name} » : ${HONOURS.seasYears} ans et ${HONOURS.seasDeliveries} livraisons sans ☣ (pétrole, chimie, engrais).`,
        say('clean', { n: Math.max(HONOURS.handsYears, HONOURS.seasYears) }),
        () => `« ${DEEDS.mainspropres.name} » : ${had.mainspropres ? '✓' : DEEDS.mainspropres.progress(state, c).text} · « ${DEEDS.merspropres.name} » : ${had.merspropres ? '✓' : DEEDS.merspropres.progress(state, c).text}`,
        () => !!had.mainspropres && !!had.merspropres, { wait: ADVISE.wait.habit, count: () => [!!had.mainspropres + !!had.merspropres, 2] }),
      B.time, B.loaded, B.places, B.june,
      // Redit chaque fois qu'un chargeur triche tant qu'aucun n'est dénoncé, puis au premier et tous les cinq.
      stage('denounce', 'Dénoncer les tricheurs', `${HONOURS.denounce} chargeurs malhonnêtes dénoncés`, 'deeds',
        () => 'Votre réputation est la plus basse de vos deux notes : la confiance 🤝 et la vertu 💚. Quand un chargeur paie mal, la fenêtre de paiement propose de le dénoncer. Il ne travaillera plus avec vous pendant des mois.',
        say(H.denounced > 0 ? 'denounceMore' : 'denounce', { k: H.denounced, n: HONOURS.denounce }),
        () => `Chargeurs dénoncés : ${H.denounced} / ${HONOURS.denounce}`,
        () => H.denounced >= HONOURS.denounce, { wait: ADVISE.wait.luck, early: true, now: !H.denounced, count: () => [H.denounced, HONOURS.denounce],
          cue: () => (H.denounced ? `denounced:${Math.floor(H.denounced / ADVISE.denounceEvery)}` : cheated ? `cheat:${cheated}` : null) }),
      // Six victoires du respect sur six avaient « Main tendue », une sur six « Mers propres » (run-bundle-33b972a) : l'aide
      // d'urgence est une étape, laisser les ☣ un conseil de « Comment ça marche ». Un appel ouvert est dit tout de suite, un par
      // trimestre au plus.
      stage('aid', 'Répondre à un appel à l\'aide', 'Une aide d\'urgence livrée', call ? `port:${call.from}` : 'deeds',
        () => `Après une catastrophe, une association cherche des navires : deux ou trois contrats vers le port touché, payés ${pctOf(CHARITY.payShare)} de ce que coûte le voyage. Si vous les livrez tous à temps, ils comptent ${HONOURS.aidFull} fois.`,
        () => sayOf(id, call ? 'aidNow' : 'aid', { n: HONOURS.aid, share: pctOf(CHARITY.payShare) }),
        () => `« ${DEEDS.aide.name} » : ${DEEDS.aide.progress(state, c).text}`,
        () => H.aid > 0, { wait: ADVISE.wait.luck, now: true, count: () => [H.aid, 1], cue: () => (call ? `aid:${Math.floor(state.t / (ADVISE.remindMonths * MONTH))}` : null) }),
      stage('show', 'Le salon naval', 'Présenter un navire au défilé', 'show',
        () => `Les inscriptions ouvrent ${SHOW.notice} jours avant le 1er janvier : ${SHOW.max} navires au plus, à quai dans le port du salon ce jour-là. Un navire récent et en bon état reçoit plus d'ancres ⚓.`,
        say('show', { n: HONOURS.pavois }),
        () => `Pavillons d'honneur : ${H.showWins || 0} / ${HONOURS.pavois}`,
        () => entriesOf(state, c.id).length > 0 || (H.showWins || 0) > 0, { wait: ADVISE.wait.luck, cue: () => (showOpen(state) ? `show:${show.t}` : null) }),
      stage('grow', 'De plus gros navires', levelGoal(up), 'broker',
        () => 'Le niveau du bureau suit vos actifs : navires et trésorerie, moins les dettes. Un plus gros navire tient dans la même place qu\'un petit. Un équipage apprend en mer : le vendre avec son navire, c\'est recommencer.',
        buy('grow', { n: up + 1 }),
        levelProg(up), () => lv >= up, { wait: ADVISE.wait.grow, buy: true, count: levelCount(up) }),
      stage('pirates', 'Repousser les pirates', `${HONOURS.repelled} attaques repoussées`, 'sail',
        () => 'Dans Appareiller, les gardes armés affichent leur prix et la chance de repousser une attaque. Équipement, combattants et bonne réputation aident aussi. Les pirates rôdent sous les drapeaux noirs de la carte ; les convois ne comptent pas.',
        say('pirates', { n: HONOURS.repelled }),
        () => `« ${DEEDS.pirates.name} » : ${DEEDS.pirates.progress(state, c).text}`,
        () => !!had.pirates, { wait: ADVISE.wait.luck, count: () => [H.repelled, HONOURS.repelled] }),
      stage('spotless', 'Une année sans tache', `Le haut fait « ${DEEDS.sanstache.name} »`, 'deeds',
        () => `Un retard, une détention, une amende, une marée noire ou un contrat abandonné remet le compte à zéro. Gagné, ce haut fait vous prête ${pctOf(PERKS.credit)} de votre flotte en plus.`,
        () => sayOf(id, lv >= HONOURS.cleanLevel ? 'spotless' : 'spotlessLevel', { n: cleanMonths, lv: HONOURS.cleanLevel + 1 }),
        () => `« ${DEEDS.sanstache.name} » : ${DEEDS.sanstache.progress(state, c).text}`,
        () => !!had.sanstache, { wait: ADVISE.wait.luck }),
      stage('deeds', `Les ${VICTORY.repDeeds} hauts faits`, `${VICTORY.repDeeds} hauts faits`, 'deeds',
        () => `La réputation s'arrête à ${REP_BASE_CAP} ; chacun de vos ${VICTORY.repDeeds} premiers hauts faits relève ce plafond d'un point. Avec ${COUNCIL.rep} de réputation et ${COUNCIL.deeds} hauts faits, la mieux notée siège au Conseil maritime et choisit la mesure de l'année.`,
        () => { const x = near(); return sayOf(id, x ? 'deeds' : 'deedsOpen', { p: x && DEEDS[x.d].name, k: deeds, n: VICTORY.repDeeds }); },
        () => { const x = near(); return x ? `Hauts faits : ${deeds} / ${VICTORY.repDeeds} · le plus proche : ${DEEDS[x.d].name} (${x.p.text})` : `Hauts faits : ${deeds} / ${VICTORY.repDeeds}`; },
        () => deeds >= VICTORY.repDeeds, { count: () => [deeds, VICTORY.repDeeds] }),
      // Les six mois ne comptent que le cap moral à VICTORY.repOrder ou plus (choix du propriétaire 2026-12-28).
      stage('navy', 'Aider la marine', `Le cap moral à ${VICTORY.repOrder} ou plus`, 'war',
        () => `Les ${months} mois de la victoire ne comptent que les jours où le cap moral est à ${VICTORY.repOrder} ou plus. La marine appelle la mieux réputée tous les ${NAVY.every} jours : ${NAVY.cargoes} cargaisons livrées, et il monte de ${NAVY.order} points. Au QG stratégique, vous pouvez l'appeler vous-même.`,
        say('navyStep', { n: NAVY.cargoes, k: NAVY.order }),
        () => { const op = navyOp(state, c.id), now = `Cap moral : ${Math.round(orderOf(state))} / ${VICTORY.repOrder}`; return op ? `${now} · cargaisons de la marine : ${navyDone(op)} / ${op.cargoes.length}` : now; },
        () => orderOf(state) >= VICTORY.repOrder, { wait: ADVISE.wait.grow, count: () => [Math.round(orderOf(state)), VICTORY.repOrder] }),
      stage('hold', 'Tenir 100', `Réputation 100, niveau ${up + 1} et cap moral à ${VICTORY.repOrder}, puis ${months} mois à 100`, 'war',
        () => `Sous 100, vous avez ${grace} jours pour y revenir, sinon le compte repart de zéro. Si on sème le doute contre vous, ou si le cap moral passe sous ${VICTORY.repOrder}, il attend seulement. Au Conseil maritime, votre voix peut ajouter ${COUNCIL.backBoost} points pendant ${COUNCIL.backDays} jours.`,
        say('hold', { n: months }),
        () => {
          const rep = Math.floor(c.reputation ?? 0);
          const all = `Réputation ${rep} · niveau ${lv + 1} / ${up + 1} · cap moral ${Math.round(orderOf(state))} / ${VICTORY.repOrder}`;
          return c.repHold ? `${all} · ${Math.floor(heldMonths(state, c.repHold))} / ${months} mois` : all;
        }),
    ];
  }
  if (id === 'leo') {
    // Les collections d'abord (choix du propriétaire 2026-12-24) : elles restent au premier qui les complète. « Le coup de
    // l'année » attend de grands navires : aucun des huit dirigeants de la légende ne l'a eu en premier (run-bundle-33b972a).
    const n = legendCount(state, c), need = VICTORY.legendRecords, months = holdMonthsOf(VICTORY.legendHoldDays), up = ADVISE.growToLeo;
    const prog = (k) => () => `Records : ${n} / ${k}`, count = (rid) => RECORDS[rid].value(state, c), mine = recordsHeld(state, c.id);
    const badges = deedCount(c) + recordsHeld(state, c.id, 'evil').length; // hauts faits et méfaits (BADGES)
    // Une collection tenue par une autre compagnie encore là ne se prend plus : son étape n'a plus lieu d'être.
    const gone = (rid) => { const o = state.companies[recordHolder(state, rid)?.holder]; return mine.includes(rid) || (!!o && !o.bankrupt); };
    // La barre du grand voyage : le record à battre, ou son minimum.
    const bar = Math.max(HONOURS.coup, recordHolder(state, 'coup')?.value || 0);
    return [
      B.time, B.loaded,
      stage('chase', 'Lancer les collections', `${ADVISE.chase} ports et ${ADVISE.chase} marchandises`, 'records',
        () => 'Quatre records sont des collections : les ports, les marchandises, les familles de navires, les marchandises d\'avenir. Le premier qui en complète une la garde. « Toutes les escales » et « Tout l\'avenir à bord » comptent pour deux.',
        say('chase'),
        () => `Ports : ${Math.min(count('ports'), ADVISE.chase)} / ${ADVISE.chase} · marchandises : ${Math.min(count('produits'), ADVISE.chase)} / ${ADVISE.chase}`,
        () => count('ports') >= ADVISE.chase && count('produits') >= ADVISE.chase, { wait: ADVISE.wait.basic, count: () => [Math.min(count('ports'), count('produits')), ADVISE.chase] }),
      stage('ports', 'Un nouveau port', `${ADVISE.ports} ports vus`, 'contracts',
        () => `« ${RECORDS.ports.name} » : un port compte dès que vous y faites affaire, et ce record compte pour deux. Il supprime aussi vos droits de port. La page de la médaille 🏆 liste les ports qui manquent.`,
        say('ports', { n: PORT_IDS.length }),
        () => `Ports vus : ${count('ports')} / ${PORT_IDS.length}`,
        () => count('ports') >= ADVISE.ports || gone('ports'), { wait: ADVISE.wait.luck, count: () => [count('ports'), ADVISE.ports] }),
      stage('goods', 'Une nouvelle marchandise', `${ADVISE.goods} marchandises portées`, 'contracts',
        () => `« ${RECORDS.produits.name} » : une marchandise compte quand un voyage payant la porte, cale remplie à ${pctOf(HONOURS.solidFill)} au moins. Ce record montre où vont les prix. La page de la médaille 🏆 liste celles qui manquent.`,
        say('goods', { n: HONOURS.goods }),
        () => `Marchandises : ${count('produits')} / ${HONOURS.goods}`,
        () => count('produits') >= ADVISE.goods || gone('produits'), { wait: ADVISE.wait.luck, count: () => [count('produits'), ADVISE.goods] }),
      // Quatorze légendes gagnantes sur quinze tenaient « L'ami des villes » (vingt parties du 2026-12-27) ; il se gagne tout du long.
      stage('cities', 'Les appels d\'offres', `${ADVISE.cities} appels d'offres remportés`, 'tenders',
        () => `« ${RECORDS.villes.name} » : une ville demande une marchandise, la carte est dans les Opportunités. Achetez-la ailleurs, livrez au moins ${pctOf(HONOURS.cityShare)} de la quantité, et plus que les autres : l'appel d'offres est à vous.`,
        say('cities', { n: HONOURS.cities }),
        () => `Appels d'offres remportés : ${H.cities} / ${HONOURS.cities}`,
        () => H.cities >= ADVISE.cities || mine.includes('villes'), { wait: ADVISE.wait.luck, count: () => [H.cities, ADVISE.cities] }),
      stage('families', 'Un de chaque', `${ADVISE.families} familles de navires`, 'broker',
        () => `« ${RECORDS.familles.name} » : ${HONOURS.families} familles de navires en même temps, chacune gardée ${Math.round(HONOURS.solidDays / 30)} mois. Chaque famille ouvre d'autres marchandises, et donc d'autres records.`,
        buy('families', { n: HONOURS.families }),
        () => `Familles : ${count('familles')} / ${HONOURS.families}`, () => count('familles') >= ADVISE.families || gone('familles'), { wait: ADVISE.wait.grow, buy: true, count: () => [count('familles'), ADVISE.families] }),
      B.june,
      stage('big', 'Une grande flotte', levelGoal(up), 'broker',
        () => 'Le niveau du bureau suit vos actifs : navires et trésorerie, moins les dettes. Un plus gros navire tient dans la même place qu\'un petit : vendez le plus petit, achetez-en un plus récent et plus gros.',
        buy('big'),
        levelProg(up), () => lv >= up, { wait: ADVISE.wait.grow, buy: true, count: levelCount(up) }),
      stage('badges', `${BADGES.per} hauts faits, un record`, `${BADGES.per} hauts faits ou méfaits`, 'deeds',
        () => `${badgesNote()} Beaucoup viennent en route : tricheurs dénoncés, pirates repoussés, mois sans incident. La page de la médaille 🌟 dit où vous en êtes de chacun.`,
        () => sayOf(id, 'badges', { p: DEEDS[nearDeed(state, c)?.d ?? 'alerte'].name, n: BADGES.per }),
        () => `Hauts faits et méfaits : ${Math.min(badges, BADGES.per)} / ${BADGES.per}`,
        () => badgePlaces(state, c) > 0, { wait: ADVISE.wait.grow, count: () => [badges, BADGES.per] }),
      stage('coup', 'Le grand voyage', `Le record « ${RECORDS.coup.name} »`, 'records',
        () => `« ${RECORDS.coup.name} » : le plus gros bénéfice sur un seul voyage. La cale doit être remplie à ${pctOf(HONOURS.solidFill)} au moins, et le record reste à vous jusqu'à ce qu'un concurrent fasse mieux.`,
        say('haul', { sum: money(bar) }),
        () => `Meilleur voyage : ${money(H.bestTrip || 0)} / ${money(bar)}`,
        () => mine.includes('coup'), { wait: ADVISE.wait.grow }),
      stage('gap', 'Le plus petit écart', `${need} records en même temps`, 'records',
        () => `La page de la médaille 🏆 donne la barre de chaque record, qui le tient et où vous en êtes. Pour prendre un record, faites plus que son détenteur ; une collection reste au premier qui la complète. Il en faut ${need} sur ${RECORD_IDS.length}.`,
        say('gap', { n: need }),
        prog(need), () => n >= need, { count: () => [n, need] }),
      // Les exploits tirés au premier compte à rebours (sim/stunts.js, choix du propriétaire 2026-12-28).
      stage('stunts', 'Les exploits', `Réussir vos ${STUNTS.drawn} exploits`, 'stunts',
        () => `Quand votre compte à rebours démarre, ${STUNTS.drawn} exploits sont tirés parmi ${STUNT_IDS.length}. La victoire demande les ${months} mois et les ${STUNTS.drawn}. Un exploit réussi le reste, même si vous perdez un record. La page de la médaille 🏆 montre où les tenter.`,
        () => { const k = nextStunt(state, c); return k ? stuntSay(state, c, k) : sayOf(id, 'stunts', { n: STUNTS.drawn }); },
        () => { const k = nextStunt(state, c), x = `Exploits : ${stuntsDone(c)} / ${STUNTS.drawn}`; return k ? `${x} · ${STUNT_INFO[k].name} : ${stuntText(state, c, k)}` : x; },
        () => !!c.stunts && !stuntsLeft(c), { wait: ADVISE.wait.grow, count: () => [stuntsDone(c), STUNTS.drawn] }),
      stage('hold', 'Les garder', `Garder ${need} records ${months} mois, et ${STUNTS.drawn} exploits`, 'records',
        () => `Tout le monde est prévenu et vise votre record le plus fragile. Contesté au QG stratégique, un record reste à vous, mais s'il vous en reste moins de ${need} sûrs, le compte à rebours attend que vous refassiez la preuve. Un record de plus vous en protège. Les avocats du QG adoucissent les enquêtes officielles.`,
        say('hold'),
        () => (c.legendHold ? `Records : ${n} / ${need} · ${Math.floor(heldMonths(state, c.legendHold))} / ${months} mois · exploits : ${stuntsDone(c)} / ${STUNTS.drawn}` : prog(need)())),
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
      () => 'Onglet « Offres discrètes » d\'un navire à quai dans un port louche. Plus la douane d\'arrivée est sévère, plus le colis paie et plus elle fouille ; pris, il coûte au moins trois fois sa paie. Un vieux petit cargo le cache mieux.',
      say(home ? 'parcelsHome' : 'parcels', { n: two }),
      () => {
        if (home) return `Colis livrés : ${Math.min(H.parcels, two)} / ${two}`;
        return best.s > 0 ? `${portName(best.p)} : ✮${best.s} ${STAR_NAMES[best.s]}` : 'Gangs : ils ne vous connaissent pas';
      },
      () => (home ? H.parcels >= two : !!p2), { wait: ADVISE.wait.basic, count: () => (home ? [H.parcels, two] : [best.s, 2]) }),
    B.places, B.june,
    stage('services', 'Les services', '✮3 avec un gang', 'gangship',
      () => 'À ✮2, un gang demande des services : un prêt, une enveloppe, une planque. Peu payés, peu risqués, sans infamie. À quai chez lui, cales vides, vos contacts mettent un à six jours à chercher.',
      () => (p2 ? sayOf(id, 'services', { p: portName(p2) }) : sayOf(id, 'servicesNone', { n: two })),
      () => (p2 ? `${portName(p2)} : ✮${starAt(c, p2)} ${STAR_NAMES[starAt(c, p2)]}` : 'Aucun gang à ✮2'),
      () => !!p3, { count: () => [best.s, 3] }),
    stage('dark', 'La première affaire noire', 'Livrer une affaire noire', 'gangship',
      () => 'Un navire à quai chez eux, cales vides, et vous voyez ce qu\'ils proposent. La paie, la date limite et le risque de fouille sont écrits avant de prendre. En retard, elle ne paie rien et coûte une mission.',
      () => (p3 ? sayOf(id, 'dark', { p: portName(p3) }) : sayOf(id, 'darkNone')),
      () => (H.darkDone > 0 ? 'Affaire noire : faite' : 'Affaire noire : pas encore'),
      () => H.darkDone > 0),
    stage('list', 'Avant la liste noire', `Infamie ${BLACKLIST.infamy} : la liste noire`, 'misdeeds',
      () => `Une affaire noire ajoute ${Math.min(...kinds)} à ${Math.max(...kinds)} d'infamie, une cargaison sous sanctions ${SANCTION.infamy}. Sur la liste, les ports qui appliquent les sanctions se ferment, et seule la banque de l'ombre prête, jusqu'à ${pctOf(SHADOW_BANK.credit)} de la flotte.`,
      say('list', { n: BLACKLIST.infamy }),
      () => `Infamie : ${Math.round(inf)} / ${BLACKLIST.infamy}`,
      () => !!c.blacklisted, { wait: ADVISE.wait.luck, early: true, count: () => [Math.round(inf), BLACKLIST.infamy], cue: () => (inf >= ADVISE.listFrom * BLACKLIST.infamy ? 'moitie' : null) }),
    stage('three', 'Les autres pays', `✮3 en Iran, au Venezuela, en Russie et en Corée du Nord`, 'gangs',
      () => 'Chaque pays sous embargo a ses gangs, qui vous jugent à part. ✮2 : deux colis partis de la même ville. ✮3 : deux services et un colis. La Russie compte depuis n\'importe laquelle de ses villes.',
      say(all - three === 1 ? 'threeLast' : all - three === 2 ? 'threeTwo' : 'three'),
      () => `✮3 : ${three} / ${all} pays`, () => three >= all, { count: () => [three, all] }),
    stage('four', 'Les quatrièmes étoiles', '✮4 en Iran, au Venezuela, en Russie et en Corée du Nord', 'gangs',
      () => 'À ✮4, vous êtes de la famille : personne ne fouille plus vos navires dans la ville. Sur la liste noire, la grosse affaire de l\'année vous y attend. Prise par la douane, une affaire noire coûte une étoile ; à ✮3, seulement vos missions vers ✮4.',
      say('four'),
      () => `De la famille : ${fam} / ${all} pays`, () => fam >= all && !!c.blacklisted, { count: () => [fam, all] }),
    // Dix-neuf flottes fantômes sur vingt les achetaient dès qu'elles étaient prêtes (vingt parties du 2026-12-27).
    stage('family', 'Les coups de la famille', 'Acheter un coup de la famille', 'war',
      () => `${FAMILY_MOVES.silence.name} (${money(FAMILY_MOVES.silence.price)}) : dénoncer un chargeur ne fait plus remonter le cap. ${FAMILY_MOVES.conseil.name} (${money(FAMILY_MOVES.conseil.price)}) : ses mesures sont rejetées. ${FAMILY_MOVES.douane.name} (${money(FAMILY_MOVES.douane.price)}) : la prévenir ne sert plus. ${Math.round(FAMILY.lasts / 30)} mois chacun, une fois par an.`,
      // Une étoile perdue entre-temps ferme ces coups : il redit d'abord comment la reprendre.
      () => (!shadowSet(c) ? sayOf(id, 'four') : FAMILY_IDS.some((k) => !familyCheck(state, c, k)) ? sayOf(id, 'family') : sayOf(id, 'familySave', { sum: money(Math.min(...FAMILY_IDS.map((k) => FAMILY_MOVES[k].price))) })),
      () => `Coups de la famille en cours : ${FAMILY_IDS.filter((k) => (c.family?.until?.[k] ?? 0) > state.t).length} / ${FAMILY_IDS.length}`,
      () => FAMILY_IDS.some((k) => c.family?.next?.[k]), { wait: ADVISE.wait.luck }),
    stage('order', 'Tenir le désordre', `Le cap moral à ${VICTORY.shadowOrder}, tenu ${months} mois`, 'shadow',
      () => `Chaque affaire noire livrée fait descendre le cap moral ; ravitailler les pirates lui enlève ${-SUPPLY.order} points. Il remonte seul. À ${VICTORY.shadowOrder}, le compte à rebours démarre : au bout gagne qui l'a le plus fait descendre en ${ORDER.pullMonths} mois.`,
      say('order', { n: VICTORY.shadowOrder, k: months }),
      () => (shadowSet(c) ? `Cap moral : ${Math.round(v)} → ${VICTORY.shadowOrder} · traction : ${lead.text}` : `Cap moral : ${Math.round(v)} → ${VICTORY.shadowOrder} · de la famille : ${fam} / ${all} pays`)),
  ];
}

// Une étape vue faite l'est pour de bon, quel que soit le conseiller (A.steps).
function tick(A, R) { for (const s of R) if (!A.steps[s.key] && s.done()) A.steps[s.key] = true; }
// La première étape pas encore franchie à partir de `from` (la dernière ne l'est jamais).
const openAt = (A, R, from) => { let i = Math.min(from, R.length - 1); while (i < R.length - 1 && A.steps[R[i].key]) i++; return i; };
// Quand une étape qui traîne laisse la place à la suivante (wait ; Infinity : jamais).
const stageEnd = (A, s) => (s.wait ? A.route.since + s.wait * MONTH : Infinity);
// L'étape en cours vient d'être dite : quand, et dans quel état de l'argent (moneyMood).
function toldStep(state, c) { c.advisor.route.t = state.t; c.advisor.route.mood = moneyMood(state, c); }
// Ouvrir une étape : son relevé pris maintenant, son moment déjà là compté comme dit.
function openStep(state, c, R, from) {
  const A = c.advisor, s = R[openAt(A, R, from)], cue = s.cue?.();
  A.route = { key: s.key, since: state.t, t: state.t, mood: moneyMood(state, c), ...(s.mark ? { mark: s.mark() } : {}) };
  if (cue) A.cues[s.key] = cue;
  return s;
}
// La route d'un conseiller pour la carte et la fenêtre de choix : nom et objectif de chaque étape, l'étape en cours
// (gardée pour le conseiller de la compagnie, calculée pour un autre), son explication, l'avancement, l'écran à ouvrir. ok :
// franchie ; une étape passée sans l'être encore (une date, la chance, une croissance) reste en cours ; count : [fait, à faire]
// ou null. look : la clé d'une autre étape, celle dont le joueur touche la bouée (on, how, prog et go sont alors les siens ; say reste la parole de l'étape en cours).
export function advisorRoute(state, c, id = c.advisor.id, look = null) {
  const R = routeOf(state, c, id), A = c.advisor;
  const own = id === A.id ? R.findIndex((s) => s.key === A.route?.key) : -1, at = own >= 0 ? own : openAt(A, R, 0);
  const seen = look ? R.findIndex((s) => s.key === look) : -1, on = seen >= 0 ? seen : at, S = R[on];
  const count = (s) => { const [k, n] = s.count(); return [Math.min(k, n), n]; }; // jamais « 162 / 3 » : l'objectif atteint suffit
  return { at, on, stages: R.map((s) => ({ key: s.key, name: s.name, goal: s.goal, ok: !!A.steps[s.key] || s.done(), count: s.count ? count(s) : null })), how: S.how(), say: R[at].say(), prog: S.prog(), go: S.go };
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
// Une phrase par victoire, sur la carte (« À freiner ») ; la parole, plus courte, nomme le concurrent (blockSay).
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
  legend: (state, r) => (legendCount(state, r) < VICTORY.legendRecords ? `Battez un de ses records. L'enquête du QG stratégique attendra ses ${VICTORY.legendRecords} records : chacun ne se conteste qu'une fois.`
    : !contestable(state, r).length ? 'Battez un de ses records : tous ont déjà été contestés une fois au QG stratégique.'
      : 'Battez un de ses records. Il en a de trop : une enquête du QG stratégique n\'arrêterait pas encore son compte à rebours.'),
  shadow: () => 'Prévenez la douane de ses cargaisons noires. Au QG stratégique, ses contacts ne tombent qu\'une fois ✮4 dans les quatre pays, une fois par pays.',
};
// Comment freiner cette compagnie sur ce chemin, aujourd'hui.
export const blockHow = (state, r, kind) => (blockBites(state, r, MOVE_OF[kind]) ? BLOCK_HOW[kind] : BLOCK_EARLY[kind](state, r));
// Le même conseil, dit par le conseiller : le coup, ou ce qui sert d'ici là (early).
function blockSay(state, id, r, kind) {
  const early = !blockBites(state, r, MOVE_OF[kind]);
  return { early, text: line((!early && ADVISOR_LINES[id].block?.[kind]) || (early ? SHARED.blockEarly : SHARED.block)[kind], { r: r.name, n: VICTORY.repDeeds }) };
}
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
// rengaine : le mois suivant, un autre conseil ou rien). Le geste, puis la cause dans CETTE partie (data/advisorlines.js).
// ---------- Pourquoi une note baisse ----------
// Choix du propriétaire 2026-12-13 : « c'est un jeu de gestion, avec beaucoup de règles à digérer. Pas « améliorez votre
// vertu », mais pourquoi elle baisse et comment elle remonte. » Le bilan du mois écoulé (company.standingLast, sim/game.js)
// donne la cause qui a le plus pesé ; SHARED.fall dit quoi faire contre elle (une cause absente reçoit ce qui fait remonter
// la note, SHARED.fallUp ; Grace a sa réponse à elle pour les gestes gris : ADVISOR_LINES.grace.fall).
// La plus forte baisse nette du mois écoulé (au moins ADVISE.fallMin points) et la cause qui a le plus pesé, si elle n'a
// pas été dite depuis ADVISE.fallEvery mois. La lente dérive (conduite propre, oubli) n'est pas une cause ; le retour
// vers la cible, si : la note revient vers ce que vaut la fiabilité.
function fallOf(state, c) {
  const L = c.standingLast, said = c.advisor.said || {};
  if (!L) return null;
  return ['confidence', 'virtue'].map((key) => {
    const by = L[key] || {}, net = Object.values(by).reduce((a, b) => a + b, 0);
    const src = Object.entries(by).filter(([k, v]) => v < 0 && (!STANDING_DRIFT.has(k) || k === BACK_TO_TARGET)).sort((a, b) => a[1] - b[1])[0]?.[0];
    return { key, n: Math.round(-net), src, loss: Math.round(-(by[src] || 0)) };
  }).filter((x) => x.src && x.n >= ADVISE.fallMin && state.t - (said[`fall:${x.key}:${x.src}`] ?? -1e9) >= ADVISE.fallEvery * MONTH)
    .sort((a, b) => b.n - a.n)[0] || null;
}

// Ce que la baisse d'une note fait dire (null : Viktor n'en parle pas, l'ombre se moque de l'image).
function fallText(id, F) {
  const L = ADVISOR_LINES[id], own = L.fall?.[F.src];
  if (!L.lossTrust) return null;
  if (typeof own === 'function') return own({ n: F.loss }); // la parole entière
  const why = F.src === BACK_TO_TARGET ? 'fiabilité face aux autres' : F.src;
  return [own || SHARED.fall[F.src] || SHARED.fallUp[F.key], sayOf(id, F.key === 'virtue' ? 'lossVirtue' : 'lossTrust', { n: F.n, why })].join(' ');
}
// Le chiffre du navire le moins rentable (f : sim/core.js shipYield ; mid : la médiane de la flotte jugée).
const rentWhy = (f, mid) => (f.result < 0 ? SHARED.rentLoss({ sum: money(-f.result) }) : SHARED.rentShare({ have: pctOf(f.annual), need: pctOf(mid) }));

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
// tous les ADVISE.leadEvery mois : le coup qui la freine d'abord (blockSay), puis vers quoi elle mène. Quand le coup du QG stratégique, trop tôt la première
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
  const B = blockSay(state, A.id, F.c, F.kind), text = [B.text, sayOf(A.id, 'lead', { p: VICTORY_INFO[F.kind].name, kind: F.kind, early: B.early })].join(' ');
  A.tip = { t: state.t, key: 'lead', text, title: 'En tête', go: 'war' };
  speak(state, notes, c, text, 'En tête', { tip: 'lead', go: 'war' });
  return true;
}

// ---------- Un coup du QG stratégique vient de vous toucher ----------
// Choix du propriétaire 2026-12-22 : la réponse la plus rapide, et ce que le coup arrête, le jour même (le bandeau d'alerte
// dit qui et combien : sim/warroom.js launchWar). Rien pour un coup arrêté par une défense.
function hitLine(state, c, m) {
  const say = (key, x) => line(SHARED.hit[key], x);
  if (m.move === 'contester') return say(c.legendHold && legendFrozen(state, c) ? 'contestHold' : 'contest', { p: RECORDS[m.record]?.name });
  if (m.move === 'doute') {
    const note = m.route === 'official' ? 'Trust' : 'Virtue';
    return say(c.repHold ? `doubtHold${note}` : `doubt${note}`, { n: m.points, k: TRUST.answer });
  }
  if (m.move === 'barrer') { const pts = c.voteMalus?.pts || 0; return say('vote', { n: pts, share: pctOf(pts / 100 / TAKEOVER.odds.offer) }); }
  if (m.move === 'contact') return say(state.shadowHold ? 'contactHold' : 'contact', { k: MAFIA.regain });
  if (m.move === 'vente') return say(c.cash >= m.value ? 'sale' : 'salePoor', { ship: m.shipName, sum: money(m.value) });
  if (m.move === 'rouvrir') return say('reopen', { p: RECORDS[m.record].name, r: state.companies[m.by].name });
  return say('business', { sum: money(m.loss || 0) });
}
const HIT_GO = { rouvrir: 'records', contester: 'records', doute: 'contracts', barrer: 'rank', contact: 'gangs', frapper: 'finance', vente: 'war' };
function warHits(state, notes, c) {
  const A = c.advisor;
  for (const m of warMoves(state)) {
    if (m.target !== c.id || m.id <= (A.hit || 0)) continue;
    A.hit = m.id;
    if (!m.level || state.t - m.t > 2 * D) continue; // arrêté par une défense, ou d'avant ce conseiller
    speak(state, notes, c, [hitLine(state, c, m), sayOf(A.id, 'hit')].join(' '), 'QG stratégique', { go: HIT_GO[m.move] });
  }
}

// ---------- Le cap : vraiment loin derrière (sim/course.js) ----------
const PATH_ADVISOR = Object.fromEntries(Object.entries(ADVISOR_PATH).map(([id, p]) => [p, id]));
const FIRST = { max: 'Max', petruta: 'Petruța', grace: 'Grace', leo: 'Leo', viktor: 'Viktor' };
const roadName = (p) => (p === 'riche' ? 'Le plus riche' : VICTORY_INFO[p].name);
// Le relevé pour le chemin du conseiller, gardé pour sa carte : A.course = { word, path, t } (word null : pas de relevé,
// chemin fermé ou personne en face) ; rien avant le 18e mois.
function judgeCourse(state, c) {
  const A = c.advisor, path = ADVISOR_PATH[A.id];
  if (!courseOpen(state)) { A.course = null; return null; }
  const s = standOn(state, c, path);
  A.course = { word: s?.word || null, path, t: state.t };
  return s;
}
// La mise en garde, dans la voix du conseiller : l'autre chemin si la compagnie y est dans la course, sinon quoi faire là où
// le meneur a le plus d'avance (SHARED.lag ; une part « Tenue » : il tient déjà son compte à rebours, le geste est de le
// freiner), puis qui est loin devant.
function farWarning(state, c, s) {
  const id = c.advisor.id, path = ADVISOR_PATH[id], r = s.best.c, road = otherRoad(state, c, path, Object.values(ADVISOR_PATH));
  const lag = lagOn(state, c, path, r), R = advisorRoute(state, c);
  const go = road ? sayOf(id, 'road', { p: roadName(road), who: FIRST[PATH_ADVISOR[road]] })
    : /Tenue$/.test(lag || '') ? blockSay(state, id, r, path).text
      : line(SHARED.lag[path]?.[lag ?? ''], { need: numMax1(TAKEOVER.size), n: BLACKLIST.infamy, k: ORDER.pullMonths }) || SHARED.lagStep({ p: R.stages[R.at].name });
  return [go, sayOf(id, 'far', { r: r.name })].join(' ');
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
  // L'étape en cours fait acheter, et le fret s'est mis à baisser depuis qu'elle a été dite : le conseil change, et dit pourquoi
  // (choix du propriétaire 2026-12-24 : « say why when today's advice changes last month's »).
  const R = advisorRoute(state, c), step = A.route && routeOf(state, c, A.id)[R.at], mood = moneyMood(state, c);
  const again = step && { text: R.say, title: stageTitle(R), prog: R.prog, go: R.go, stage: true }, open = step && stageEnd(A, step) - state.t > MONTH;
  if (open && step.buy && mood === 'falling' && !A.route.mood) out.push({ key: `turn-${step.key}`, ...again });
  // Pourquoi la confiance ou la vertu a baissé le mois dernier, et quoi faire.
  const fall = fallOf(state, c), why = fall && fallText(A.id, fall);
  if (why) out.push({ key: `fall-${fall.key}`, mark: [`fall:${fall.key}:${fall.src}`], text: why });
  // Voyages à vide sur les 90 derniers jours. Jamais de Viktor : ses affaires noires viennent aux navires qui déchargent ou
  // attendent vides à quai, et un colis caché à bord compte comme un chargement.
  const t = recentTrips(state, c);
  if (ADVISOR_LINES[A.id].empty && t.n >= ADVISE.emptyMin && t.empty / t.n >= ADVISE.emptyShare) out.push({ key: 'empty', go: 'sail', text: sayOf(A.id, 'empty', { k: t.empty, n: t.n }) });
  // Le navire le moins rentable depuis son achat : au plus tous les six mois, jamais le même deux fois dans l'année (mark :
  // les dates à garder dans A.said quand le conseil est dit). Pas quand la caisse est vide ou que le fret baisse : le remplacer,
  // c'est acheter.
  const w = mood ? null : worstShip(state, c), said = A.said || {};
  if (w && state.t - (said.rent ?? -1e9) >= ADVISE.yieldEvery * MONTH && state.t - (said[`rent:${w.s.id}`] ?? -1e9) >= 365 * D) out.push({ key: 'rent', go: 'results', text: [sayOf(A.id, 'rent', { s: w.s.name }), rentWhy(w.f, w.mid)].join(' '), mark: ['rent', `rent:${w.s.id}`] });
  // Un navire usé.
  const worn = ships.filter((s) => s.condition < ADVISE.worn && s.busyWhat !== 'réparation').sort((a, b) => a.condition - b.condition)[0];
  if (worn) out.push({ key: 'worn', go: `yard:${worn.id}`, text: sayOf(A.id, 'worn', { s: worn.name }) });
  if (path && !path.now && !path.soon) out.push(path);
  // En dernier : l'étape en cours de la route, redite avec l'avancement, au plus une fois tous les trois mois (A.route.t :
  // la dernière fois qu'elle a été dite ; la dernière étape : six), et pas si la suivante s'ouvre dans le mois.
  const every = R.at === R.stages.length - 1 ? ADVISE.remindLast : ADVISE.remindMonths;
  if (open && state.t - A.route.t > (every - 0.5) * MONTH) out.push({ key: `stage-${R.stages[R.at].key}`, ...again });
  const last = A.tip && state.t - A.tip.t <= 32 * D ? A.tip.key : null;
  const tip = out.find((x) => x.key !== last) || null;
  return tip && !tip.now && spokeLately(state, A) ? null : tip;
}

// Les outils de « Pour votre propre victoire » (QG stratégique, sim/owntools.js) : conseillés au plus une fois par an chacun, et
// seulement quand leur prix laisse de quoi faire tourner la flotte.
const toolDue = (state, c, key) => state.t - (c.advisor.said?.[key] ?? -1e9) >= 365 * D;
const spare = (state, c) => c.cash >= ADVISE.toolCash * ownPrice(state, c);
const faster = (state, c, o, rid) => {
  const months = proofMonths(state, c, rid, REOPEN.by);
  return months <= REOPEN.aiMonths && months <= REOPEN.aiLead * proofMonths(state, o, rid, REOPEN.holder);
};
// L'exploit de la légende à tenter : le plus avancé de ceux qui restent, la bagarre en dernier (elle vient toute seule) ; ce que Leo en dit.
const nextStunt = (state, c) => (c.stunts?.list || []).filter((k) => stuntOpen(c, k)).map((k) => ({ k, f: k === 'quai' ? -1 : stuntState(state, c, k).frac })).sort((a, b) => b.f - a.f)[0]?.k || null;
const stuntSay = (state, c, k) => sayOf('leo', { photo: 'stuntPhoto', soleil: 'stuntSun', tour: 'stuntTour', quai: 'stuntFight' }[k], { n: k === 'photo' ? STUNTS.photo : SIX_SEAS.length });
// Les actionnaires de r refuseraient même la meilleure offre, et le premier navire à prendre ferait monter ses chances.
function forceHelps(state, c, r) {
  if (takeoverOdds(state, c, r, TAKEOVER.offerMax).p >= FORCED.aiOdds || forceWhy(state, c.id, r.id)) return false;
  const row = forceShips(state, c.id, r.id).find((x) => !x.why), f = row && forceForecast(state, c.id, r.id, row);
  return !!f && f.after > f.now;
}
function pathTip(state, c) {
  const id = c.advisor.id, path = ADVISOR_PATH[id];
  if (path === 'riche') {
    // Petruța : la trésorerie qui dort. À la limite des actionnaires, un plus gros à la place d'un petit ; sinon, une place libre.
    const worth = netWorth(state, c.id);
    if (c.debt <= 0 && worth > 0 && c.cash > ADVISE.idleCash * worth) return { key: 'idle', go: 'broker', text: sayOf(id, shipsOf(state, c.id).length >= Math.min(FLEET.free, c.pact?.limit ?? FLEET.free) ? 'idleFull' : 'idleSlot', { sum: money(c.cash) }) };
  } else if (path === 'domination') {
    // Max : votre dette d'abord (la porte s'ouvre aussi contre vous), puis un concurrent à briser, puis un qui s'en approche.
    const mine = creditLimit(state, c), top = breakerOf(state, c);
    if (top && c.debt > BREAK.watch * mine) return { key: 'ownDebt', now: true, go: 'finance', text: sayOf(id, overLimit(state, c) ? 'ownDebtOver' : 'ownDebt', { r: top.c.name }) };
    // La compagnie en difficulté de l'année (sim/chest.js) : au premier qui paie, donc dite le jour même, une fois.
    const S = distressSale(state);
    if (S && !chestWhy(state, c.id) && (c.advisor.said?.distress ?? -1e9) < S.t) return { key: 'distress', now: true, go: 'rank', mark: ['distress'], text: sayOf(id, 'distress', { sum: money(S.price) }) };
    if (levelOf(c) >= TAKEOVER.minLevel && !ownBreak(state, c.id)) {
      const over = activeCompanies(state).filter((r) => r.id !== c.id && overLimit(state, r));
      const mineToBreak = over.find((r) => breakerOf(state, r)?.c === c);
      if (mineToBreak) return { key: 'breakNow', now: true, go: 'rank', text: sayOf(id, 'breakNow', { r: mineToBreak.name }) };
      const race = over[0], who = race && breakerOf(state, race);
      if (race && who) return { key: 'breakRace', go: 'war', text: sayOf(id, 'breakRace', { r: race.name, o: who.c.name }) };
      // Un concurrent à portée, une tentative en poche, et des actionnaires qui refuseraient : forcer une vente les fait réfléchir.
      const stuck = buysLeft(c) > 0 && toolDue(state, c, 'force') && activeCompanies(state).find((r) => r.id !== c.id && sizeRatio(state, c, r) >= TAKEOVER.size && forceHelps(state, c, r));
      if (stuck) return { key: 'force', go: 'war', mark: ['force'], text: sayOf(id, 'force', { r: stuck.name }) };
    }
  } else if (id === 'grace') {
    // L'ordre des mers en Eaux troubles : ce que la compagnie peut faire pour le remonter (sim/order.js ORDER.moves).
    if (orderOf(state) < ORDER.low[0]) return { key: 'order', go: 'shadow', text: sayOf(id, 'order') };
    const oil = shipsOf(state, c.id).some((s) => (s.st?.trips || []).some((tr) => tr.d0 >= state.t - MONTH && OIL_GOODS.includes(tr.good)));
    if (oil) return { key: 'oil', go: 'contracts', text: sayOf(id, 'oil') };
    // La marine (sim/navy.js) : les cargaisons promises d'abord, puis son appel, puis l'outil du QG stratégique tant que le cap moral
    // reste sous ce que demande la victoire.
    const op = navyOp(state, c.id);
    if (op) return { key: 'navyNow', now: op.until - state.t < MONTH, go: 'war', text: sayOf(id, 'navyNow', { n: op.cargoes.length - navyDone(op), date: formatDate(op.until, true) }) };
    if (navyCall(state, c.id)) return { key: 'navyCall', now: true, go: 'war', text: sayOf(id, 'navyCall', { n: NAVY.cargoes, k: NAVY.order }) };
    if (orderOf(state) < VICTORY.repOrder && toolDue(state, c, 'navy') && !navyWhy(state, c.id) && spare(state, c)) {
      const R = navyRows(state, c.id), best = [...R.seas, ...R.gangs].find((r) => !r.why);
      if (best) return { key: 'navy', go: 'war', mark: ['navy'], text: sayOf(id, 'navy', { n: NAVY.cargoes, k: NAVY.order }) };
    }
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
    // Le compte à rebours court et il lui reste des exploits (sim/stunts.js) : le plus avancé.
    const next = c.legendHold ? nextStunt(state, c) : null;
    if (next) return { key: `stunt-${next}`, go: 'stunts', text: stuntSay(state, c, next) };
    const run = reopenOn(state, c.id);
    if (run) return { key: 'reopenNow', go: 'records', text: sayOf(id, 'reopenNow', { p: RECORDS[run.record].name, r: state.companies[run.target].name }) };
    if (best) return { key: 'near', go: 'records', text: sayOf(id, 'near', { p: best.R.name, r: best.o.name, share: pctOf(best.gap) }) };
    // Un record de taille qu'elle referait avant sa détentrice, à son rythme, dans les temps (sim/reopen.js).
    if (toolDue(state, c, 'reopen') && spare(state, c)) for (const o of activeCompanies(state)) {
      if (o.id === c.id || reopenWhy(state, c.id, o.id)) continue;
      const row = reopenRows(state, c.id, o.id).find((r) => !r.why && faster(state, c, o, r.id));
      if (row) return { key: 'reopen', go: 'war', mark: ['reopen'], text: sayOf(id, 'reopen', { p: RECORDS[row.id].name, r: o.name }) };
    }
  } else if (id === 'viktor') {
    // Un coup de la famille à acheter (sim/family.js), dans l'ordre de ce qu'il arrête : au plus une fois par an chacun ; le conseil
    // acheté, seulement quand il a une mesure à faire tomber.
    const move = FAMILY_IDS.find((k) => !familyCheck(state, c, k) && c.cash >= ADVISE.familyCash * FAMILY_MOVES[k].price && toolDue(state, c, `family:${k}`) && (k !== 'conseil' || councilAhead(state)));
    if (move) return { key: 'family', go: 'war', mark: [`family:${move}`], text: sayOf(id, 'familyNow', { p: FAMILY_MOVES[move].name, sum: money(FAMILY_MOVES[move].price), n: Math.round(FAMILY.lasts / 30) }) };
    // Ravitailler les pirates (sim/supplies.js) : possible aujourd'hui, et le cap moral doit encore descendre ; une fois par trimestre.
    const gang = !supplyShut(state, c) && orderOf(state) > VICTORY.shadowOrder && state.t - (c.advisor.said?.supply ?? -1e9) >= SUPPLY.every * D ? starPorts(c, SUPPLY.star)[0] : null;
    if (gang) return { key: 'supply', go: 'gangship', mark: ['supply'], text: sayOf(id, 'supply', { p: portName(gang), n: -SUPPLY.order }) };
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
      const fine = seizureFine(o.pay, firstCatch(state, c));
      if (fine > FINE_SHARE.sink * Math.max(1, assetWorth(state, c.id))) return { key: 'colis', soon: docked, go, text: sayOf(id, 'parcelBig', { p: portName(p), sum: money(fine) }) };
      return { key: 'colis', soon: docked, go, text: sayOf(id, docked ? 'parcelDocked' : 'parcelSoon', { p: portName(p), s: s.name, sum: money(o.pay) }) };
    }
  }
  return null;
}

// ---------- Viktor : les gangs qui vous font confiance ----------
// Choix du propriétaire, 2026-12-10 (« il relance les joueurs comme un disque rayé ») : Viktor dit une seule fois par ville
// et par étoile gagnée (✮2, ✮3, ✮4, sim/mafia.js) ce que le gang vous ouvre, et une fois par partie les sociétés-écrans ;
// pour voir ses affaires, on va à quai. A.gangs : { port: étoile déjà dite }, jamais oubliée (une étoile perdue puis regagnée
// n'est pas redite). Une vendetta de la Mafia dans le pays : rien d'annoncé tant qu'elle dure, la ville est dite à sa fin.
// opened : l'étape de la route ouverte aujourd'hui ; si c'est elle qui explique cette étoile (les services à ✮2, l'affaire noire à ✮3) et nomme
// la ville, l'étoile n'est pas redite.
const darkTitle = 'Affaires noires';
const starSay = (star, p, home) => sayOf('viktor', star === 2 && home ? 'star2Home' : `star${star}`, { p: portName(p) });
const STAR_STEP = { 2: 'services', 3: 'dark' };
function viktorDark(state, notes, c, opened) {
  const A = c.advisor, said = (A.said ??= {});
  if (Array.isArray(A.gangs)) A.gangs = Object.fromEntries(A.gangs.map((p) => [p, 2])); // ancienne liste des villes dites
  const heard = (A.gangs ??= {});
  // La levée des sanctions sur l'Iran et le Venezuela est annoncée (sim/events.js EMBARGO_LIFT) : les gangs restent.
  const lift = state.embargo?.next?.kind === 'lift' ? state.embargo.next : null;
  if (lift && state.t - (said[`levee:${lift.at}`] ?? -1e9) >= 365 * D) {
    said[`levee:${lift.at}`] = state.t;
    speak(state, notes, c, sayOf('viktor', 'lift', { date: formatDate(lift.at) }), darkTitle);
  }
  const named = opened && starPorts(c, 2)[0];
  for (const p of darkPorts()) {
    const s = starAt(c, p);
    if (s < 2 || s <= (heard[p] || 0) || vendettaOf(state, c, p)) continue;
    heard[p] = s;
    if (opened && opened === STAR_STEP[s] && p === (s === 3 ? starPorts(c, 3)[0] : named)) continue;
    speak(state, notes, c, starSay(s, p, shadowHome(c, p)), darkTitle, { go: 'gangs' });
  }
  // Une fois par partie, au calme : une réputation basse, et des étoiles d'argent qui la rachètent déjà (sim/lowrespect.js).
  if (!A.done.fronts && !spokeLately(state, A) && lowRespect(c)?.stars) {
    A.done.fronts = true;
    speak(state, notes, c, sayOf('viktor', 'fronts'), 'Les sociétés-écrans', { go: 'gangs' });
  }
}

// La douane se souvient d'une enveloppe (sim/bribe.js), dite une fois par partie dans chaque sens : le douanier qui vous connaît,
// et celui qui a refusé.
function viktorCustoms(state, notes, c) {
  const A = c.advisor;
  for (const [port, m] of Object.entries(c.customs || {})) {
    const key = m.no ? 'officerNo' : 'officer';
    if (A.done[key]) continue;
    A.done[key] = true;
    speak(state, notes, c, sayOf('viktor', key, { p: portName(port), share: pctOf(1 - BRIBE.search), date: formatDate(m.until) }), 'La douane se souvient');
  }
}

// ---------- La caisse est vide ----------
// Choix du propriétaire 2026-12-24 : le jour où la trésorerie passe sous zéro, quoi faire, une fois par épisode (réarmé quand elle
// repasse au-dessus de BANK.lowCash) ; pendant la première partie aussi. Le navire à faire partir d'abord : un navire chargé
// d'un contrat resté à quai (à court d'argent pour le fuel : plus lent, il en brûle moins), sinon un navire vide.
function brokeLine(state, notes, c) {
  const A = c.advisor;
  if (c.cash >= BANK.lowCash) delete A.done.broke;
  if (c.cash >= 0 || A.done.broke) return;
  const ships = shipsOf(state, c.id).filter((s) => s.status !== 'laidup' && !s.seized && !s.hijacked);
  if (!ships.length) return;
  A.done.broke = true;
  const docked = ships.filter((s) => s.status === 'port' && !s.busyWhat && !s.plan && !s.pendingDelivery);
  const laden = docked.find((s) => s.cargo?.contractId), idle = docked.find((s) => !s.cargo);
  speak(state, notes, c, sayOf(A.id, laden ? 'brokeLoaded' : idle ? 'brokeIdle' : 'brokeSea', { s: laden?.name, rate: pctOf(BANK.overdraft) }), 'La caisse est vide',
    { go: laden ? `ship:${laden.id}` : idle ? `load:${idle.id}` : 'finance' });
}

// ---------- Hors de la route ----------
// Choix du propriétaire 2026-12-24 : le jour où la compagnie quitte la route de son conseiller, il le dit, une fois, avec ce qui
// y ramène. Petruța : un navire acheté à crédit pendant que le fret baisse ; Max : une tentative de rachat qui dort ;
// Grace : une affaire sous embargo ou grise ; Leo : une belle série à l'heure cassée ; Viktor : un navire suivi à la trace.
function offRoad(state, notes, c) {
  const A = c.advisor, H = hon(c), was = A.seen, said = (A.said ??= {}), today = (t) => t != null && t >= state.t - D;
  A.seen = { streak: H.streak || 0, embargo: H.embargoValue || 0 };
  if (!was) return; // premier relevé
  const tell = (key, days, go, text) => {
    if (state.t - (said[key] ?? -1e9) < days * D) return;
    said[key] = state.t;
    speak(state, notes, c, text(), 'Hors de la route', { go });
  };
  const bought = shipsOf(state, c.id).filter((s) => today(s.boughtT));
  if (A.id === 'petruta') {
    const s = bought.find((x) => x.paid > 0 && c.debt >= ADVISE.creditShare * x.paid);
    if (s && moneyMood(state, c) === 'falling') tell('credit', ADVISE.offDays, `load:${s.id}`, () => sayOf(A.id, 'credit'));
  } else if (A.id === 'max') {
    const m = dateOf(state.t).getUTCMonth(), tries = buysLeft(c);
    if (Number.isFinite(tries) && tries > 0 && m >= PACT.month - ADVISE.attemptFrom && m < PACT.month - 1) {
      const r = activeCompanies(state).find((o) => canTakeover(state, c.id, o.id).ok);
      if (r) tell('attempt', 300, 'rank', () => sayOf(A.id, 'attempt', { r: r.name }));
    }
  } else if (A.id === 'grace') {
    if (H.lastDirty > 0 && today(H.lastDirty)) tell('dirty', 365, 'deeds', () => sayOf(A.id, H.embargoValue > was.embargo ? 'embargo' : 'grey', { p: DEEDS.mainspropres.name, n: HONOURS.handsYears }));
  } else if (A.id === 'leo') {
    if (was.streak >= ADVISE.onTimeLeo && H.streak < was.streak) tell('streak', ADVISE.offDays, 'contracts', () => sayOf(A.id, 'streak'));
  } else if (!A.done.sealed) {
    const s = bought.find(sealedTransponder);
    if (s) { A.done.sealed = true; tell('sealed', 0, `ship:${s.id}`, () => sayOf(A.id, 'sealed')); }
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
      toldStep(state, c);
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
    brokeLine(state, notes, c);
    // Avant le choix, une seule chose à la fois : l'étape en cours, la caisse vide, et le conseil du mois. Le reste attend.
    if (early) { if (first) monthTipOf(state, notes, c); continue; }
    // Viktor : un gang qui vous fait confiance, dit une fois par ville et par étoile.
    if (A.id === 'viktor') { viktorDark(state, notes, c, opened); viktorCustoms(state, notes, c); }
    offRoad(state, notes, c);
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
      speak(state, notes, c, sayOf(A.id, 'oneWay'), 'Retour à vide');
    }
    // Leo : un record perdu (la nouvelle officielle part de sim/honours.js) ; le conseil pour le reprendre.
    const held = recordsHeld(state, c.id);
    if (A.id === 'leo') for (const rid of A.recs.filter((r) => !held.includes(r))) {
      const by = state.companies[recordHolder(state, rid)?.holder];
      speak(state, notes, c, sayOf(A.id, by ? 'lostTo' : 'lost', { p: RECORDS[rid].name, r: by?.name }), 'Record perdu', { go: 'records' });
    }
    A.recs = held;
    // Viktor : la grosse affaire de l'année est prête (sim/bigjob.js), dite une fois par affaire.
    if (A.id === 'viktor' && bigReady(state, c) && A.bigSaid !== (c.bigNext ?? 0)) {
      A.bigSaid = c.bigNext ?? 0;
      speak(state, notes, c, sayOf(A.id, 'big'), 'Le gros coup', { go: 'gangs' });
    }
    // Petruța (le plus riche) : un concurrent passe à 75 % d'une victoire (l'alerte officielle vient de partir) ; comment le freiner.
    const marks = rivalMarks(state, c);
    if (ADVISOR_PATH[A.id] === 'riche') for (const k of Object.keys(marks)) {
      if (A.watch[k]) continue;
      const [rid, kind] = k.split(':');
      speak(state, notes, c, [blockSay(state, A.id, state.companies[+rid], kind).text, sayOf(A.id, 'near', { p: VICTORY_INFO[kind].name })].join(' '), 'À freiner', { go: 'war' });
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
  if (tip.stage) toldStep(state, c);
  for (const k of tip.mark || []) (A.said ??= {})[k] = state.t;
  speak(state, notes, c, tip.text, tip.title || 'Ce mois-ci', { tip: tip.key, prog: tip.prog, ...(tip.go ? { go: tip.go } : {}) });
}
// Le conseil de ce mois-ci (carte du conseiller), s'il y en a un.
export const monthTip = (state, c) => (c.advisor?.tip && monthIndex(c.advisor.tip.t) === monthIndex(state.t) ? c.advisor.tip : null);
