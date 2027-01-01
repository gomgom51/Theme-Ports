// Conditions de victoire (en plus du classement à la fin du temps imparti).
//  Seul maître à bord : racheter ou briser tous ses concurrents (choix du propriétaire 2026-12-20, « buy or break », à la
//                       place des mers : « too complicated to understand, to make AI play around, and it proves to be
//                       unbalancable »). Un concurrent sort de la course racheté (vote de ses actionnaires), brisé (trop
//                       endetté, sim/takeover.js) ou en faillite. Une compagnie de la liste noire compte comme les autres :
//                       rachetée, elle est démantelée (choix du propriétaire 2026-12-20).
//  La plus respectée  : réputation parfaite (100), cinq hauts faits, niveau 3, tenue six mois, et deux opérations de la marine
//                       réussies depuis le départ du compte à rebours (sim/navy.js ; choix du propriétaire 2027-01-01, carte « Two navy
//                       operations ») : une opération réussie le reste, même si le compte repart de zéro. Le cap moral n'y compte plus :
//                       « we need to drop this moral compass fixed amount for respect. Having win conditions that are mutually
//                       exclusive is going to end up even working for one player who has a rules advantage, or stay sterile forever »
//                       (de la v0.110 à la v0.116, seuls comptaient les jours où il était à 75 ou plus).
//  Légendaire         : détenir cinq records en même temps (sur neuf ; « Toutes les escales » et « Tout l'avenir à bord »
//                       comptent pour deux, deux hauts faits ou méfaits pour un, sim/honours.js legendCount), les garder six
//                       mois, et réussir les trois exploits tirés au premier compte à rebours (choix du propriétaire 2026-12-28,
//                       sim/stunts.js) : un exploit fait le reste, même si le compte repart de zéro.
//  La flotte fantôme  : sur la liste noire, ✮4 avec un gang dans chaque pays sous embargo (sim/mafia.js, choix du
//                       propriétaire 2026-12-10), et l'ordre des mers tombé à 10 puis tenu six mois (tout le monde
//                       prévenu ; au-dessus de 10, le compte repart de zéro) : la compagnie qui l'a le plus fait descendre
//                       sur douze mois l'emporte, si elle tient toujours ses quatre ✮4.
// Chaque compagnie voit la progression de toutes les autres (icônes de victoire de l'écran principal) ; à 75 % puis
// à 90 % d'une victoire, tout le monde est prévenu (règle n° 1 : pas de défaite surprise).
import { HOURS_PER_DAY, formatDate } from './util.js';
import { assetWorth, news, chron, levelOf, doubtLeft, activeCompanies } from './core.js';
import { OFFICE_TIERS, officeTier } from '../data/offices.js';
import { deedCount, legendCount, badgePlaces, recordWeight, RECORD_IDS, doublesNote, badgesNote } from './honours.js';
import { familyIn, DARK_FLAGS, starIn } from './mafia.js';
import { EMBARGOED } from '../data/sanctions.js';
import { TAKEOVER } from './takeover.js';
import { dec, numMax1, pctOf } from './format.js';
import { orderOf, pullOf, familyOn, ORDER, councilBacks, COUNCIL } from './order.js';
import { leaderSay } from './leadersay.js';
import { STUNTS, STUNT_INFO, STUNT_IDS, drawStunts, stuntsDone, stuntsLeft } from './stunts.js';

const D = HOURS_PER_DAY;

export const VICTORY = {
  repLevel: 2,          // niveau 3 (index 2) : « Le siège de la compagnie » (choix du propriétaire 2026-12-10 : le niveau 4 en
                        // demandait 100 M$, la mesure du seul maître ; l'expert attendait un an et demi après son 5e haut fait)
  repHoldDays: 180,     // la réputation parfaite doit tenir six mois…
  repHoldGrace: 30,     // …et, retombée sous 100, y revenir dans les 30 jours, sinon le compte à rebours repart de zéro
                        // (choix du propriétaire 2026-12-19, à la place du plancher de 95 : « go back to 100 in a defined
                        // limited time if he wants the streak to hold »)
  repDeeds: 5,
  repNavy: 2,           // …et autant d'opérations de la marine réussies depuis le départ du compte à rebours (choix du propriétaire 2027-01-01)
  legendRecords: 5,
  legendHoldDays: 180,  // …tenus six mois (proposition 2026-12-06) : la fenêtre où les concurrents peuvent en voler un
  shadowOrder: 10,      // « La flotte fantôme » : l'ordre des mers à faire tomber (de 60 au repos)…
  shadowHoldDays: 180,  // …et à y tenir six mois (choix du propriétaire 2026-12-10) ; au bout, la plus forte traction gagne
  retell: 90,           // jours : un compte à rebours qui repart aussitôt n'est pas annoncé une seconde fois
  alerts: [0.75, 0.9],
};
export const VICTORY_KINDS = ['domination', 'reputation', 'legend', 'shadow']; // les quatre chemins
// Le nom, l'icône et le texte de chaque victoire (ses nombres : VICTORY, plus haut).
export const VICTORY_INFO = {
  domination: { name: 'Seul maître à bord', icon: '🚩', get text() { return `Racheter, briser ou voir faire faillite tous ses concurrents, dès le niveau ${TAKEOVER.minLevel + 1}. Racheter : peser ${numMax1(TAKEOVER.size)} fois la cible, puis le vote de ses actionnaires. Briser : sa dette au-delà de sa limite de crédit, si vous avez le plus dépensé contre elle. Chaque essai use une tentative de rachat, accordée par vos actionnaires.`; } },
  reputation: { name: 'La plus respectée', icon: '🌟', get text() { return `Atteindre une réputation parfaite (100) avec au moins cinq hauts faits et le niveau ${VICTORY.repLevel + 1}, puis la tenir ${Math.round(VICTORY.repHoldDays / 30)} mois et, une fois à 100, réussir ${VICTORY.repNavy} opérations de la marine. Retombée sous 100, il faut y revenir en ${VICTORY.repHoldGrace} jours, sinon le compte à rebours repart de zéro.`; } },
  legend: { name: 'Compagnie légendaire', icon: '🏆', get text() { return `Détenir en même temps ${VICTORY.legendRecords} des ${RECORD_IDS.length} records, les garder ${Math.round(VICTORY.legendHoldDays / 30)} mois et réussir ${STUNTS.drawn} exploits, tirés parmi ${STUNT_IDS.length} quand le compte à rebours démarre. ${doublesNote()} ${badgesNote()}`; } },
  shadow: { name: 'La flotte fantôme', icon: '🗡', get text() { return `Sur la liste noire internationale, de la famille (✮4) pour un gang de chaque pays sous embargo, faire tomber le cap moral à ${VICTORY.shadowOrder} et l'y tenir ${Math.round(VICTORY.shadowHoldDays / 30)} mois : la compagnie qui l'a le plus fait descendre sur ${ORDER.pullMonths} mois l'emporte.`; } },
};

// Victoires activées pour cette partie (toutes par défaut, anciennes sauvegardes comprises).
export const victoryOn = (state, kind) => !state.victoryClaimed && (state.settings.victories?.[kind] ?? true)
  && (kind !== 'domination' || state.companies.length > 1);
export { levelOf }; // (défini dans core.js)

// Concurrents qui comptent pour « Seul maître à bord » : tous (choix du propriétaire 2026-12-20 : une compagnie de la
// liste noire s'achète, et se démantèle, sim/takeover.js). left : ceux encore debout ; out : rachetés, brisés ou en faillite.
export function dominationRivals(state, company) {
  const counted = state.companies.filter((c) => c.id !== company.id);
  const left = counted.filter((c) => !c.bankrupt);
  return { counted, left, out: counted.length - left.length };
}

// Progression d'une compagnie vers une victoire : parts (libellé, avancement 0..1, texte), le %, le temps estimé.
// « La flotte fantôme » : la traction de la compagnie sur la jauge (ce qu'elle l'a fait descendre sur ORDER.pullMonths mois)
// face à la plus forte d'une autre compagnie qui pourrait gagner (liste noire et les quatre pays). frac 1 : elle mène.
export const shadowReady = (c) => !!c.blacklisted && familyIn(c).length === DARK_FLAGS.length;
// Le compte à rebours de la flotte fantôme (state.shadowHold : { since, told }), en jours.
const shadowHeld = (state) => (state.shadowHold ? (state.t - state.shadowHold.since) / D : 0);
const shadowRival = (state, company) => state.companies.filter((c) => c.id !== company.id && !c.bankrupt && shadowReady(c))
  .map((c) => ({ c, pull: pullOf(state, c.id) })).sort((a, b) => b.pull - a.pull)[0] || null;
export function shadowLead(state, company) {
  const mine = pullOf(state, company.id), best = shadowRival(state, company);
  const frac = mine <= 0 ? 0 : !best || mine > best.pull ? 1 : mine / Math.max(best.pull, 0.1);
  return { mine, best, frac, text: best && best.pull > 0 ? `${dec(mine, 1)} (${best.c.name} : ${dec(best.pull, 1)})` : dec(mine, 1) }; // la meilleure autre compagnie qui pourrait gagner, entre parenthèses
}
// La réputation qui compte pour la tenue : avec le soutien du conseil, COUNCIL.backBoost points de plus (jamais plus de 100).
const holdRep = (state, c) => Math.min(100, (c.reputation ?? 0) + (councilBacks(state, c.id) ? COUNCIL.backBoost : 0));
// Les opérations de la marine réussies depuis le premier compte à rebours (company.repNavy : elles restent acquises), et celles qui manquent.
export const navyWon = (c) => Math.min(VICTORY.repNavy, c.repNavy || 0);
export const navyLeft = (c) => VICTORY.repNavy - navyWon(c);
// Tenue en cours et retombée sous 100 : les jours qui restent pour y revenir (arrondis au jour supérieur), sinon null.
export const repGraceLeft = (state, c) => (c.repHold?.below == null ? null
  : Math.max(0, Math.ceil(VICTORY.repHoldGrace - (state.t - c.repHold.below) / D)));
// La route vers chaque victoire (sim/closeness.js) : son %, et les jours qui restent quand son compte à rebours court. Posée par closeness.js
// (pas d'import dans ce sens : closeness.js lit les règles d'ici) ; sans elle (ce module chargé seul), la moyenne des parts.
let roadOf = null;
export const setRoad = (fn) => { roadOf = fn; };
// Les parts (étapes, à l'écran sur la page de chaque victoire), le % (frac : la route, une seule échelle pour le joueur,
// les conseillers et l'ordinateur), eta (jours avant la fin du compte à rebours s'il court, sinon null) et la victoire.
export function victoryProgress(state, company, kind) {
  const part = (label, f, text) => ({ label, frac: Math.max(0, Math.min(1, f)), text });
  // Un compte à rebours « en attente » (enquête ouverte, doute semé) n'est jamais plein : six mois déjà tenus ne donnent pas la
  // victoire tant que le meneur n'a pas répondu, comme l'écran le dit.
  const waits = (on, f) => (on ? Math.min(0.99, f) : f);
  let parts;
  if (kind === 'domination') {
    // Une seule part : les concurrents en course rachetés, brisés ou en faillite. Tous : victoire.
    const { counted, out } = dominationRivals(state, company);
    parts = [part('Concurrents éliminés', counted.length ? out / counted.length : 0, `${out} / ${counted.length}`)];
  } else if (kind === 'reputation') {
    const n = deedCount(company), lv = levelOf(company);
    const hold = company.repHold ? (state.t - company.repHold.since) / D : 0;
    parts = [
      part('Réputation', company.repHold ? 1 : (company.reputation - 80) / 20, `${company.repHold ? `${Math.floor(company.reputation)} (100 atteint)` : `${Math.floor(company.reputation)} / 100`} · confiance ${Math.floor(company.confidence ?? company.reputation)}, vertu ${Math.floor(company.virtue ?? company.reputation)}`),
      part('Hauts faits', n / VICTORY.repDeeds, `${n} / ${VICTORY.repDeeds}`),
      part('Niveau', (lv + 1) / (VICTORY.repLevel + 1), `${lv + 1} / ${VICTORY.repLevel + 1}`),
      part('Tenue', waits(company.doubt, hold / VICTORY.repHoldDays), !company.repHold ? 'pas encore (atteindre 100)'
        : company.doubt ? (company.rumor ? `${Math.floor(hold)} jours sur ${Math.round(VICTORY.repHoldDays / 30)} mois · en attente : encore ${doubtLeft(company)} livraisons à l'heure (doute semé)`
          : `${Math.floor(hold)} jours sur ${Math.round(VICTORY.repHoldDays / 30)} mois · en attente : revenir à 100 (doute semé)`)
        : company.repHold.below == null ? `${Math.floor(hold)} jours sur ${Math.round(VICTORY.repHoldDays / 30)} mois`
        : `${Math.floor(hold)} jours sur ${Math.round(VICTORY.repHoldDays / 30)} mois · sous 100 : y revenir sous ${repGraceLeft(state, company)} j`),
      part('Opérations de la marine', navyWon(company) / VICTORY.repNavy, company.repHold || company.repNavy ? `${navyWon(company)} / ${VICTORY.repNavy}` : 'pas encore (atteindre 100)'),
    ];
  } else if (kind === 'legend') {
    const n = legendCount(state, company), b = badgePlaces(state, company); // « Toutes les escales » et « Tout l'avenir à bord » comptent pour deux
    const hold = company.legendHold ? (state.t - company.legendHold.since) / D : 0;
    parts = [
      part('Records détenus', n / VICTORY.legendRecords, b ? `${n} / ${VICTORY.legendRecords} (dont ${b} par hauts faits ou méfaits)` : `${n} / ${VICTORY.legendRecords} (sur ${RECORD_IDS.length})`),
      part('Tenue', waits(legendFrozen(state, company), hold / VICTORY.legendHoldDays), n >= VICTORY.legendRecords && legendFrozen(state, company)
        ? `${Math.floor(hold)} jours sur ${Math.round(VICTORY.legendHoldDays / 30)} mois · en attente : la preuve d'un record contesté`
        : company.legendHold ? `${Math.floor(hold)} jours sur ${Math.round(VICTORY.legendHoldDays / 30)} mois avec ${VICTORY.legendRecords} records` : `pas encore (${VICTORY.legendRecords} records)`),
      part('Exploits', stuntsDone(company) / STUNTS.drawn, company.stunts ? `${stuntsDone(company)} / ${STUNTS.drawn}` : `pas encore tirés (${VICTORY.legendRecords} records)`),
    ];
  } else {
    const done = familyIn(company);
    const v = orderOf(state), fall = (ORDER.rest - v) / (ORDER.rest - VICTORY.shadowOrder);
    const lead = shadowLead(state, company), held = shadowHeld(state), months = Math.round(VICTORY.shadowHoldDays / 30);
    parts = [
      part('Sur la liste noire', company.blacklisted ? 1 : 0, company.blacklisted ? 'oui' : 'pas encore'),
      part('De la famille (✮4)', done.length / DARK_FLAGS.length, [`${done.length} / ${DARK_FLAGS.length}`, ...(done.length < DARK_FLAGS.length // pays un à un (traduits chacun à l'écran)
        ? [' ', '(reste :', ' ', ...DARK_FLAGS.filter((f) => !done.includes(f)).flatMap((f, i) => [i ? ', ' : null, EMBARGOED[f].name]), ')'] : [])]),
      part('Cap moral', Math.max(0, Math.min(1, fall)), `${Math.round(v)} → ${VICTORY.shadowOrder}`),
      part('Tenue', held / VICTORY.shadowHoldDays, shadowFrozen(company) ? `${Math.floor(held / 30)} / ${months} mois · en attente : une étoile de gang à regagner`
        : state.shadowHold ? `${Math.floor(held / 30)} / ${months} mois à ${VICTORY.shadowOrder} ou moins` : `pas encore (cap moral à ${VICTORY.shadowOrder})`),
      part('Traction sur 12 mois', lead.frac, lead.text),
    ];
  }
  const won = parts.every((p) => p.frac >= 1), road = won ? null : roadOf?.(state, company, kind);
  // La route n'atteint 100 % qu'avec la victoire (une traction plus faible qu'un autre en lice la retient en dessous).
  const frac = won ? 1 : road ? Math.min(0.99, road.frac) : parts.reduce((a, p) => a + p.frac, 0) / parts.length;
  return { parts, frac, eta: won ? 0 : road?.eta ?? null, won };
}
// Le chemin le plus avancé d'une compagnie, de 0 à 1.
export const bestFrac = (state, c) => Math.max(0, ...VICTORY_KINDS.filter((k) => victoryOn(state, k)).map((k) => victoryProgress(state, c, k).frac));

// Le % affiché, arrondi vers le bas : 75 % ne se lit qu'une fois tout prêt (sim/closeness.js).
export const roadPct = (f) => Math.floor(Math.max(0, Math.min(1, f)) * 100 + 1e-6);

// Niveaux de toutes les compagnies (maturité) : un niveau atteint est acquis.
export function levelsDaily(state, notes) {
  for (const co of state.companies) {
    if (co.bankrupt) continue;
    const t = officeTier(assetWorth(state, co.id)); // les niveaux ne comptent que les actifs (pas l'image)
    if (co.level == null) { co.level = t; continue; } // nouvelle partie ou ancienne sauvegarde : sans fanfare
    if (t <= co.level) continue;
    const from = co.level;
    co.level = t;
    chron(state, co, 'level', { to: t });
    if (co.human) notes.push({ kind: 'level', company: co.id, from, to: t });
    else if (t >= 2) news(state, `${co.name} passe au niveau ${t + 1} : ${OFFICE_TIERS[t].name.toLowerCase()}.`, { company: co.id, kind: 'fleet' });
  }
}

// Les comptes à rebours qui attendent (QG stratégique, sim/warroom.js ; lus ici sans l'importer) : une enquête ouverte sur
// un record dont il a besoin ; une étoile de gang tombée, pas encore regagnée.
// Une enquête n'arrête la légende que s'il lui reste moins de cinq places de record sans enquête (choix du propriétaire
// 2026-12-24) : avant, une seule l'arrêtait même avec sept records, et dans 11 parties d'experts sur 12 le compte à rebours
// n'allait jamais au bout (docs/balance/history.md). legendClear : ces places sûres (un record double en
// compte deux ; deux hauts faits ou méfaits en font une, qu'aucune enquête ne vise).
// Un record rouvert, et celui laissé en gage contre lui (sim/reopen.js), attendent de même : aucun des deux ne compte d'ici là.
const openContests = (state, c) => [...new Set([...Object.entries(c?.contests || {}).filter(([, k]) => !k.done).map(([id]) => id),
  ...(state.war || []).filter((m) => m.move === 'rouvrir' && m.open).flatMap((m) => [m.record, m.stake])])].filter((id) => state.records?.[id]?.holder === c.id);
export const legendClear = (state, c) => legendCount(state, c) - openContests(state, c).reduce((n, id) => n + recordWeight(id), 0);
export const legendFrozen = (state, c) => openContests(state, c).length > 0 && legendClear(state, c) < VICTORY.legendRecords;
export const shadowFrozen = (c) => (c?.contactDebt || []).some((d) => starIn(c, d.flag) < d.back);

// Les opérations de la marine ne comptent que depuis le départ du compte à rebours (sim/navy.js navyDelivered les compte). Une partie
// enregistrée avant cette règle, en plein compte à rebours, reçoit celles déjà réussies depuis son départ, et son joueur l'apprend.
function navyCount(state, c, notes) {
  if (c.repNavy != null) return;
  const late = state.t > c.repHold.since;
  c.repNavy = late ? (state.navy?.ops || []).filter((o) => o.by === c.id && o.won && o.end >= c.repHold.since).length : 0;
  if (late && c.human && victoryOn(state, 'reputation')) notes.push({ kind: 'victoryAlert', company: c.id, about: c.id, victory: 'reputation', step: 0, text: `« ${VICTORY_INFO.reputation.name} » ne dépend plus du cap moral : il faut tenir 100 pendant ${Math.round(VICTORY.repHoldDays / 30)} mois et réussir ${VICTORY.repNavy} opérations de la marine (déjà ${navyWon(c)}).` });
}

// Chaque jour : alertes à 75 % et 90 %, puis victoire éventuelle (fin de partie).
export function victoryDaily(state, notes) {
  if (state.over || state.victoryClaimed) return;
  // Compte à rebours de la réputation parfaite : il démarre à 100 (niveau requis atteint). Retombée sous 100, la
  // compagnie a VICTORY.repHoldGrace jours pour y revenir (les jours continuent de compter) ; sinon il repart de zéro.
  // Le soutien du conseil (sim/council.js) fait compter sa réputation COUNCIL.backBoost points de plus pendant la tenue.
  for (const c of activeCompanies(state)) {
    if (!c.repHold) {
      if (c.reputation < 100 || levelOf(c) < VICTORY.repLevel) continue;
      c.repHold = { since: state.t, below: null };
      navyCount(state, c, notes);
      continue;
    }
    const H = c.repHold;
    navyCount(state, c, notes);
    if (c.doubt && holdRep(state, c) < 100) H.since += D; // il attend : ce jour ne compte pas
    if (holdRep(state, c) >= 100) { H.below = null; c.doubt = null; continue; }
    // « Semer le doute » pendant la tenue (QG stratégique, sim/warroom.js) : le compte à rebours attend son retour à 100,
    // sans repartir de zéro (la règle des enquêtes, appliquée à la réputation : choix du propriétaire 2026-12-20).
    if (c.doubt) { H.below = null; continue; }
    if (H.below == null) {
      H.below = state.t;
      if (c.human) notes.push({ kind: 'victoryAlert', company: c.id, about: c.id, victory: 'reputation', step: 0, warn: true, text: `Votre réputation est retombée sous 100 : revenez-y d'ici le ${formatDate(state.t + VICTORY.repHoldGrace * D, true)}, sinon le compte à rebours de « ${VICTORY_INFO.reputation.name} » repart de zéro. Les jours déjà tenus comptent toujours.` });
    }
    if (state.t - H.below >= VICTORY.repHoldGrace * D) {
      c.repHold = null;
      if (c.human) notes.push({ kind: 'victoryAlert', company: c.id, about: c.id, victory: 'reputation', step: 0, lost: true, text: `Votre réputation n'est pas revenue à 100 en ${VICTORY.repHoldGrace} jours : le compte à rebours de « ${VICTORY_INFO.reputation.name} » repart de zéro.` });
    }
  }
  // Compte à rebours de la légende : il démarre avec cinq records (tout le monde est prévenu, règle n° 1) et repart
  // de zéro dès qu'un record est perdu. Les concurrents ont ces six mois pour en voler un. Au premier, ses trois exploits sont
  // tirés (sim/stunts.js) ; une partie enregistrée avant les exploits, en plein compte à rebours, les reçoit le lendemain.
  if (victoryOn(state, 'legend')) for (const c of activeCompanies(state)) {
    const on = legendCount(state, c) >= VICTORY.legendRecords;
    // Une enquête ouverte sur un record qu'il lui faut (« Contester un record », sim/warroom.js ; legendFrozen) : le compte à
    // rebours attend la preuve, ou ne démarre pas (choix du propriétaire 2026-12-20 : « suspended until he performs the
    // required action »).
    if (on && legendFrozen(state, c)) { if (c.legendHold) c.legendHold.since += D; continue; }
    const humans = state.companies.filter((x) => x.human && !x.bankrupt);
    const months = Math.round(VICTORY.legendHoldDays / 30), late = !!c.legendHold && !c.stunts;
    const [A, B, C] = (on && !c.stunts ? drawStunts(state, c) : []).map((k) => STUNT_INFO[k].name); // tirés aujourd'hui, ou rien
    if (late && A) for (const h of humans) notes.push({ kind: 'victoryAlert', company: h.id, about: c.id, victory: 'legend', step: 0, text: h.id === c.id
      ? `« ${VICTORY_INFO.legend.name} » demande maintenant trois exploits en plus des ${months} mois : « ${A} », « ${B} » et « ${C} ». Un exploit réussi le reste.`
      : `${c.name} doit aussi réussir trois exploits pour « ${VICTORY_INFO.legend.name} » : « ${A} », « ${B} » et « ${C} ».` });
    if (c.legendHold && !on) {
      if (c.legendHold.told) {
        news(state, `${c.name} n'a plus ${VICTORY.legendRecords} records : son compte à rebours de « ${VICTORY_INFO.legend.name} » repart de zéro.`, { company: c.id, kind: 'event' });
        for (const h of humans) notes.push({ kind: 'victoryAlert', company: h.id, about: c.id, victory: 'legend', step: 0, lost: true, text: h.id === c.id
          ? `Vous n'avez plus ${VICTORY.legendRecords} records : le compte à rebours de « ${VICTORY_INFO.legend.name} » repart de zéro.`
          : `${c.name} n'a plus ${VICTORY.legendRecords} records : son compte à rebours de « ${VICTORY_INFO.legend.name} » repart de zéro.` });
      }
      c.legendHold = null;
      if (c.victoryMarks) c.victoryMarks.legend = 0; // les alertes à 75 % et 90 % préviendront de nouveau
    } else if (!c.legendHold && on) {
      const told = c.legendTold == null || state.t - c.legendTold > VICTORY.retell * D;
      c.legendHold = { since: state.t, told };
      if (told) {
        c.legendTold = state.t;
        news(state, `${c.name} détient ${VICTORY.legendRecords} records : « ${VICTORY_INFO.legend.name} » dans ${months} mois s'il les garde.`, { company: c.id, kind: 'event' });
        if (A) news(state, `Les trois exploits de ${c.name} : « ${A} », « ${B} » et « ${C} ».`, { company: c.id, kind: 'event' });
        const n = stuntsLeft(c);
        for (const h of humans) notes.push({ kind: 'victoryAlert', company: h.id, about: c.id, victory: 'legend', step: 0, text: h.id === c.id
          ? A ? `Vous détenez ${VICTORY.legendRecords} records. Gardez-les ${months} mois et réussissez trois exploits : « ${A} », « ${B} » et « ${C} ». La victoire « ${VICTORY_INFO.legend.name} » est alors à vous. Le compte repart de zéro si vous perdez un record ; un exploit réussi le reste.`
            : n > 0 ? `Vous détenez de nouveau ${VICTORY.legendRecords} records : gardez-les ${months} mois et finissez vos exploits (${STUNTS.drawn - n} sur ${STUNTS.drawn}), et la victoire « ${VICTORY_INFO.legend.name} » est à vous.`
              : `Vous détenez de nouveau ${VICTORY.legendRecords} records, et vos trois exploits sont faits : gardez-les ${months} mois et la victoire « ${VICTORY_INFO.legend.name} » est à vous.`
          : A ? `${c.name} détient ${VICTORY.legendRecords} records : s'il les garde ${months} mois et réussit trois exploits (« ${A} », « ${B} » et « ${C} »), il remporte la victoire « ${VICTORY_INFO.legend.name} ». Pour l'arrêter : lui prendre un record en faisant plus que lui (pas une collection : elle reste au premier), en contester un (Bureau → QG stratégique), ou éviter ses équipages s'il cherche la bagarre.`
            : `${c.name} détient de nouveau ${VICTORY.legendRecords} records (exploits : ${STUNTS.drawn - n} sur ${STUNTS.drawn}) : s'il les garde ${months} mois et finit ses exploits, il remporte la victoire « ${VICTORY_INFO.legend.name} ». Pour l'arrêter : lui prendre un record en faisant plus que lui (pas une collection : elle reste au premier), ou en contester un (Bureau → QG stratégique).` });
      }
    }
  }
  // Compte à rebours de la flotte fantôme (choix du propriétaire 2026-12-10 : « it leaves some room for players to react,
  // and a bit of tension for the others ») : il démarre quand l'ordre des mers tombe à 10 avec au moins une compagnie en
  // lice (liste noire, ✮4 dans les quatre pays), tout le monde est prévenu ; il repart de zéro si la jauge remonte
  // au-dessus de 10 ou s'il ne reste personne en lice.
  if (victoryOn(state, 'shadow')) {
    const on = orderOf(state) <= VICTORY.shadowOrder && activeCompanies(state).some(shadowReady);
    // Une étoile tombée par « Faire tomber un contact » (sim/warroom.js) : tant qu'elle n'est pas regagnée, le compte à
    // rebours attend (ou ne démarre pas) au lieu de repartir de zéro.
    const frozen = !on && orderOf(state) <= VICTORY.shadowOrder && activeCompanies(state).some((c) => c.blacklisted && shadowFrozen(c));
    const humans = state.companies.filter((x) => x.human && !x.bankrupt);
    const months = Math.round(VICTORY.shadowHoldDays / 30), name = VICTORY_INFO.shadow.name;
    if (frozen) { if (state.shadowHold) state.shadowHold.since += D; }
    else if (state.shadowHold && !on) {
      if (state.shadowHold.told) {
        news(state, `Le cap moral remonte : le compte à rebours de « ${name} » repart de zéro.`, { kind: 'event' });
        for (const h of humans) notes.push({ kind: 'victoryAlert', company: h.id, about: h.id, victory: 'shadow', step: 0, lost: true, text: `Le cap moral n'est plus à ${VICTORY.shadowOrder} (ou plus personne n'est en lice) : le compte à rebours de « ${name} » repart de zéro.` });
      }
      state.shadowHold = null;
    } else if (!state.shadowHold && on) {
      const told = state.shadowTold == null || state.t - state.shadowTold > VICTORY.retell * D;
      state.shadowHold = { since: state.t, told };
      if (told) {
        state.shadowTold = state.t;
        const top = activeCompanies(state).filter(shadowReady).sort((x, y) => pullOf(state, y.id) - pullOf(state, x.id))[0];
        news(state, `Le cap moral est tombé à ${VICTORY.shadowOrder} : « ${name} » dans ${months} mois s'il y reste.`, { kind: 'event' });
        for (const h of humans) notes.push({ kind: 'victoryAlert', company: h.id, about: top.id, victory: 'shadow', step: 0, text: shadowReady(h)
          ? `Le cap moral est tombé à ${VICTORY.shadowOrder} : tenez-le là ${months} mois, gardez vos quatre ✮4, et la compagnie qui l'a le plus fait descendre sur ${ORDER.pullMonths} mois gagne « ${name} ».`
          : familyOn(state, 'silence')
            ? `Le cap moral est tombé à ${VICTORY.shadowOrder} : s'il y reste ${months} mois, la flotte fantôme gagne « ${name} ». Pour l'arrêter malgré la loi du silence : le remonter au-dessus de ${VICTORY.shadowOrder} (la marine, et le conseil maritime s'il n'est pas acheté), ou faire perdre une étoile à son chef (dénoncer ses cargaisons noires, ou « Faire tomber un contact » au QG stratégique).`
            : `Le cap moral est tombé à ${VICTORY.shadowOrder} : s'il y reste ${months} mois, la flotte fantôme gagne « ${name} ». Pour l'arrêter : le remonter au-dessus de ${VICTORY.shadowOrder} (aides d'urgence, dénonciations, conseil maritime), ou faire perdre une étoile à son chef (dénoncer ses cargaisons noires, ou « Faire tomber un contact » au QG stratégique).` });
      }
    }
  }
  for (const kind of VICTORY_KINDS) {
    if (!victoryOn(state, kind)) continue;
    for (const c of activeCompanies(state)) {
      const p = victoryProgress(state, c, kind);
      if (p.won) {
        state.victoryClaimed = kind;
        const reason = `${c.name} remporte la victoire « ${VICTORY_INFO[kind].name} » !`;
        news(state, reason, { company: c.id, kind: 'event' });
        state.over = { reason, t: state.t, winner: c.id, kind };
        notes.push({ kind: 'over', text: reason, winner: c.id, victory: kind });
        return;
      }
      const marks = (c.victoryMarks ??= {});
      const step = VICTORY.alerts.filter((a) => p.frac >= a).length;
      if (step > (marks[kind] || 0)) {
        marks[kind] = step;
        const pc = Math.round(VICTORY.alerts[step - 1] * 100);
        news(state, `${c.name} approche de la victoire « ${VICTORY_INFO[kind].name} » (${pc} %).`, { company: c.id, kind: 'event' });
        for (const h of state.companies.filter((x) => x.human && !x.bankrupt)) {
          notes.push({ kind: 'victoryAlert', company: h.id, about: c.id, victory: kind, step, voiced: h.id !== c.id && !!c.ai?.leader, text: h.id === c.id
            ? kind === 'reputation' && step === 1 && c.repHold && navyLeft(c) > 0 // 100 atteint : ce qui reste à faire, plutôt qu'un pourcentage
              ? `Votre réputation est à 100 : tenez-la ${Math.round(VICTORY.repHoldDays / 30)} mois et réussissez ${VICTORY.repNavy} opérations de la marine (${navyWon(c)} sur ${VICTORY.repNavy}), et la victoire « ${VICTORY_INFO.reputation.name} » est à vous.`
              : `Vous approchez de la victoire « ${VICTORY_INFO[kind].name} » : ${pc} % du chemin.`
            : kind === 'domination' // à 75 %, il ne reste qu'un concurrent (sim/closeness.js)
              ? `${c.name} approche de la victoire « ${VICTORY_INFO[kind].name} » (${pc} %) : il ne lui reste qu'un concurrent à racheter ou briser. Pour l'arrêter : peser plus de ${pctOf(1 / TAKEOVER.size)} de sa valeur nette, garder votre dette sous votre limite de crédit, et lui barrer ses rachats (Bureau → QG stratégique).`
              : `${c.name} approche de la victoire « ${VICTORY_INFO[kind].name} » : ${pc} % du chemin. Touchez l'icône de cette victoire pour voir où il en est.` });
          // Un dirigeant de l'ordinateur le dit de sa voix, à tout le monde (choix du propriétaire 2026-12-18 : « ils se
          // vantent quand ils approchent de la victoire ») : la même alerte, son portrait dans la boîte qui parle.
          if (h.id !== c.id) leaderSay(state, c, h, step >= 2 ? 'brag2' : 'brag1', { goal: VICTORY_INFO[kind].name }, notes);
        }
      } else if (step < (marks[kind] || 0) && p.frac < VICTORY.alerts[0] - 0.1) marks[kind] = step; // reparti en arrière : on pourra prévenir de nouveau
    }
  }
}
