// Ce que les conseillers surveillent (choix du propriétaire, 2026-12-28 : « The AI should have thresholds on multiple values that the players
// should hit, and just warn once when they drift about them, by explaining how to come back »). Dix-huit valeurs, lues chaque
// jour ; les phrases sont dans data/advisorwatch.js, et c'est sim/advisors.js qui parle (une parole par jour, les mises en garde
// à WATCH.apart jours l'une de l'autre).
// La règle : une dérive, une phrase. La première s'ouvre sur « Pourquoi ? » ; si la valeur est revenue du bon côté (back) puis
// replonge, une seconde, autre, s'ouvre sur « Comment faire ? » ; ensuite plus un mot : le bouton « Conseil » s'allume, et la page du
// conseiller montre ce qui dérive (watchList).
// Les relevés de la flotte et du fret servent aussi à la route (sim/advisors.js) et à la bibliothèque (sim/advisorbook.js) ; ce module
// n'importe aucun des deux.
import { HOURS_PER_DAY, dateOf } from './util.js';
import { WARN } from '../data/advisorwatch.js';
import { SHIP_TYPES } from '../data/ships.js';
import { activityOf, netWorth, shipsOf, ownShips, shipYield, levelOf, portName, infamyTotal, creditLimit, repCap, dry, STANDING_DRIFT, BACK_TO_TARGET, standing, fleetFree, fleetOverhead, activeCompanies, rivalsOf } from './core.js';
import { BALLAST_HOLD, fixedDayCost } from './economy.js';
import { VICTORY, VICTORY_INFO, victoryOn, victoryProgress } from './victory.js';
import { hon, recordsHeld, recordHolder, RECORDS } from './honours.js';
import { TAKEOVER, alone, sizeRatio } from './takeover.js';
import { BLACKLIST } from './shadow.js';
import { LOW_RESPECT } from './lowrespect.js';
import { TRUSTED } from './clients.js';
import { orderOf, familyOn } from './order.js';
import { toldPassed } from './leadersay.js';
import { PIRACY_ZONES } from './piracy.js';
import { inspectionThreshold } from './incidents.js';
import { track, cutShare } from './pact.js';
import { PERKS } from './perks.js';
import { money, pct, pctOf, dec } from './format.js';

const D = HOURS_PER_DAY;
const MONTH = 365 / 12 * D;

// Les limites (l'échantillon approuvé le 2026-12-28), et d'où l'on est « revenu » : une valeur ne compte de nouveau qu'après.
export const WATCH = {
  from: 1,                // rien avant la fin du premier mois
  settle: 14,             // jours de suite du bon côté avant de compter comme revenue : un encaissement ne referme pas une caisse vide
  apart: 20,              // jours entre deux mises en garde, sauf la caisse, la dette et un concurrent près de gagner
  rep: { low: 45, grace: 60, back: 10 }, // réputation ★ ; Grace veille de plus haut
  cash: { days: 30, back: 60 },   // la caisse, en jours de frais (ceux du mois dernier)
  debt: { share: 0.7, back: 0.5 }, // la dette, en part de la limite de crédit
  promise: { pace: 0.75, from: 0.25 }, // la promesse de juin : sous les trois quarts de son rythme, une fois un quart de l'exercice passé (octobre)
  wear: { over: 5 },      // un navire à moins de tant de points au-dessus de ce qu'un port strict accepte (60 %, 67 % passé 20 ans)
  // Voyages à vide sur `days` jours : part, voyages au moins, voyages à vide au moins.
  empty: { share: 0.3, back: 0.15, days: 90, min: 3, least: 2 },
  // Navires « aller simple » (Clement 2026-12-13 : « me dire de ne pas aller à vide de port en port avec un pétrolier et un
  // frigorifique, ce n'est pas malin ») : leurs contrats paient déjà le retour à vide (BALLAST_HOLD de toutes leurs cales à
  // oneWay ou plus : pétroliers, chimiquiers, gaziers, frigorifiques, transporteurs de voitures). Leurs voyages à vide ne
  // comptent ni ici ni pour l'étape « Plein à l'aller et au retour » ; leurs voyages chargés, si.
  oneWay: 1.3,
  idle: { days: 7 },      // un navire à quai sans rien à faire
  late: { n: 2, leo: 1, days: 90, run: 10 }, // retards sur `days` jours (Leo : le premier) ; revenu après `run` livraisons à l'heure d'affilée
  // Le fret moyen a baissé de `fall` en `days` jours (moneyMood, sim/advisors.js, le lit aussi). Sur les courbes de 28 parties
  // sauvées (tests/saves), c'est vrai 10 à 33 % du temps, par longues périodes.
  freight: { fall: 0.05, days: 60 },
  // Le navire le moins rentable depuis son achat (choix du propriétaire 2026-12-09 : les pertes sur six mois accusaient les longues
  // routes juste avant la paie). Jugé parmi les navires gardés `months` mois ou plus, s'il y en a `ships` : moins de `share` fois la
  // rentabilité médiane de la flotte, ou en perte depuis l'achat.
  weak: { ships: 3, months: 6, share: 0.5 },
  infamy: { at: 40, viktor: 60 },
  compass: { low: 45, back: 10, up: 5 }, // cap moral ; up : Viktor, de tant de points plus haut que son plus bas
  rank: { days: 14 },     // une place perdue depuis tant de jours
  prey: { fall: 0.2, months: 6 }, // Max : votre poids face à la proie, en fois sa valeur
  record: { near: 0.1, back: 0.2 }, // Leo : un concurrent à moins de 10 % d'un de vos records
  goal: { months: 6 },    // aucune étape de la route franchie
};

// ---------- Relevés du fret et de la flotte ----------
const mean = (rates) => { const v = Object.values(rates); return v.reduce((a, b) => a + b, 0) / v.length; };
// De combien le fret moyen a bougé en WATCH.freight.days jours (state.marketHistory, les courbes de Marchés : ce que le joueur voit,
// rien de l'avenir) : { d (part, négative quand il baisse), ships (l'indice du prix des navires d'alors) }, ou null.
export function freightMove(state) {
  const then = (state.marketHistory || []).filter((x) => x.t <= state.t - WATCH.freight.days * D).pop();
  return then ? { d: mean(state.market.freight) / mean(then.freight) - 1, ships: then.ships } : null;
}
// Le fret baisse : null, ou { cheaper } : le prix des navires baisse aussi.
export function freightFalls(state) {
  const m = freightMove(state);
  return m && m.d <= -WATCH.freight.fall ? { cheaper: state.market.shipIndex < m.ships } : null;
}
// Rentabilité depuis l'achat (choix du propriétaire 2026-12-09 : « souligner le moins rentable depuis le début ») : le chiffre de
// Bureau › Résultats › Par navire, tri « Rentabilité » (sim/core.js shipYield).
export const judged = (state, c) => shipsOf(state, c.id).map((s) => ({ s, f: shipYield(state, s) })).filter((x) => x.f.annual != null && x.f.days >= WATCH.weak.months * 365 / 12);
// Le moins rentable, s'il traîne loin derrière la flotte ou perd de l'argent ; mid : la rentabilité médiane de la flotte jugée.
export function worstShip(state, c) {
  const xs = judged(state, c).sort((a, b) => a.f.annual - b.f.annual);
  if (xs.length < WATCH.weak.ships) return null;
  const m = xs.length >> 1, mid = xs.length % 2 ? xs[m].f.annual : (xs[m - 1].f.annual + xs[m].f.annual) / 2;
  return xs[0].f.result < 0 || xs[0].f.annual < WATCH.weak.share * mid ? { ...xs[0], mid } : null;
}
// Un navire dont toutes les cales sont payées pour le retour à vide (WATCH.oneWay).
const oneWay = (s) => SHIP_TYPES[s.type].holds.every((h) => (BALLAST_HOLD[h] || 1) >= WATCH.oneWay);
// Le retour à vide que son contrat a payé : ce navire est en mer sans cargaison, juste après un contrat livré. Un navire qu'on vient d'acheter, ou
// qui a vendu son pétrole au négoce, rentre à vide à vos frais (essai du 2027-01-01 : « son contrat couvrait le retour », d'un pétrolier tout neuf).
export function paidReturn(s) {
  const [before, now] = (s.st?.trips || []).slice(-2);
  return oneWay(s) && activityOf(s) === 'lest' && now?.kind === 'lest' && before.kind === 'contrat' && before.rev > 0;
}
// Les voyages de la flotte, sans les retours à vide des navires « aller simple » : leur contrat les a déjà payés.
const fleetTrips = (state, c) => shipsOf(state, c.id).flatMap((s) => (s.st?.trips || []).filter((tr) => !(tr.kind === 'lest' && oneWay(s))));
const isEmpty = (tr) => tr.kind === 'lest' && !tr.colis; // un colis caché à bord, c'est un voyage qui paie
// Voyages des WATCH.empty.days derniers jours : nombre, à vide, et ce que ceux-là ont coûté.
export function recentTrips(state, c) {
  const trips = fleetTrips(state, c).filter((tr) => tr.d0 >= state.t - WATCH.empty.days * D), empty = trips.filter(isEmpty);
  return { n: trips.length, empty: empty.length, cost: empty.reduce((a, tr) => a + (tr.cost || 0), 0) };
}
// Les derniers départs chargés d'affilée.
export function loadedRun(state, c) {
  const trips = fleetTrips(state, c).sort((a, b) => b.d0 - a.d0), i = trips.findIndex(isEmpty);
  return i < 0 ? trips.length : i;
}
const ageOf = (state, s) => (state.t - s.builtT) / (365 * D);
// L'état sous lequel un port strict peut retenir ce navire, et celui à partir duquel le conseiller s'inquiète.
export const strictFor = (state, s) => inspectionThreshold(ageOf(state, s));
const worry = (state, s) => strictFor(state, s) + WATCH.wear.over;
// Les navires usés, le plus près de sa limite d'abord (pas celui qui est au chantier).
export const wornShips = (state, c) => shipsOf(state, c.id).filter((s) => s.condition < worry(state, s) && s.busyWhat !== 'réparation' && s.status !== 'laidup').sort((a, b) => (a.condition - strictFor(state, a)) - (b.condition - strictFor(state, b)));
// Un navire à quai sans rien à faire : vide ou chargé, personne ne l'attend (ni travaux, ni départ prévu).
export const isIdle = (s) => s.status === 'port' && !s.busyWhat && !s.plan && !s.pendingDelivery && !s.seized && !s.hijacked;
// Ce qu'il coûte par jour : équipage et entretien.
export const idleDay = (state, s) => fixedDayCost(SHIP_TYPES[s.type], s.flag, s.status, ageOf(state, s), s.crew);
// Le navire qui attend depuis le plus longtemps : { s, days }, ou null.
export function idleShip(state, c) {
  const from = c.advisor?.watches?.idle?.from || {};
  return shipsOf(state, c.id).filter((s) => isIdle(s) && from[s.id] != null).map((s) => ({ s, days: Math.floor((state.t - from[s.id]) / D) })).sort((a, b) => b.days - a.days)[0] || null;
}
// Les frais courants du mois dernier, par jour : ce que la caisse doit payer quoi qu'il arrive (ni achats, ni rachats, ni amendes).
const RUNNING = ['carburant', 'equipage', 'exploitation', 'siege', 'ports', 'reparations', 'interets', 'entrepot'];
export const dayCosts = (c) => RUNNING.reduce((a, k) => a + Math.max(0, -(c.lastMonth?.[k] || 0)), 0) / 30;
export const rankOf = (state, c) => {
  const own = netWorth(state, c.id);
  return 1 + activeCompanies(state).filter((o) => o.id !== c.id && netWorth(state, o.id) > own).length;
};
// La compagnie juste devant au classement, et de combien : { r, sum }, ou null.
export function justAhead(state, c) {
  const own = netWorth(state, c.id);
  const r = activeCompanies(state).filter((o) => o.id !== c.id && netWorth(state, o.id) > own).sort((a, b) => netWorth(state, a.id) - netWorth(state, b.id))[0];
  return r ? { r, sum: netWorth(state, r.id) - own } : null;
}
// Livraisons en retard des WATCH.late.days derniers jours (relevées chaque jour).
export const lateRuns = (state, c) => (c.advisor?.watches?.late?.runs || []).filter((x) => x.t >= state.t - WATCH.late.days * D).reduce((a, x) => a + x.k, 0);
// La note qui retient la réputation : 'confidence' ou 'virtue'.
export const lowNote = (c) => { const S = standing(c); return S.virtue < S.confidence ? 'virtue' : 'confidence'; };
export const NOTE_NAMES = { confidence: 'la confiance 🤝', virtue: 'la vertu 💚' };
// Ce qui a le plus fait baisser cette note ce mois-ci et le mois dernier (company.standingMonth, standingLast) : le nom de la cause, comme
// dans la lettre du mois, ou la note elle-même. La lente dérive n'est pas une cause ; le retour vers la cible, si.
export function whyLow(c) {
  const key = lowNote(c), by = {};
  for (const M of [c.standingMonth, c.standingLast]) for (const [k, v] of Object.entries(M?.[key] || {})) by[k] = (by[k] || 0) + v;
  const src = Object.entries(by).filter(([k, v]) => v < 0 && (!STANDING_DRIFT.has(k) || k === BACK_TO_TARGET)).sort((a, b) => a[1] - b[1])[0]?.[0];
  return src === BACK_TO_TARGET ? 'fiabilité face aux autres' : src || NOTE_NAMES[key];
}
// Sous quel cap moral les premières zones de pirates endormies se réveillent (sim/piracy.js).
export const WAKE = Math.max(...PIRACY_ZONES.map((z) => z.wake || 0));

// ---------- Les mesures ----------
// Une par valeur, dans l'ordre où elles passent quand plusieurs dérivent le même jour. book : le sujet de la bibliothèque qu'ouvre « Pourquoi ? »
// (son nom est le titre de la parole) ; now : dite sans attendre WATCH.apart ; once : une seule fois par partie ; armed : ne compte
// qu'une fois la valeur vue du bon côté (une compagnie qui part de bas n'a pas dérivé) ; glad : son retour mérite un bravo ; who : seulement
// ces conseillers-là. read(state, c, m) rend null (rien à juger aujourd'hui) ou { bad, good, x (les noms et les nombres de la
// phrase), go (« Montrez-moi ») } ; m : la mémoire de cette valeur (A.watches[clé]).
const LAST_STEPS = new Set(['block', 'door', 'hold', 'order']); // la dernière étape de chaque route (sim/advisors.js)
export const WATCHES = {
  cash: { book: 'cash', now: true, glad: true, read(state, c) {
    const day = dayCosts(c);
    if (day <= 0) return null;
    // Sous zéro, c'est brokeLine qui parle (sim/advisors.js) : pas « -122 jours de caisse », ni « plus que 3 jours » en remontant.
    const quiet = dry(c), d = Math.floor(c.cash / day);
    return { bad: d < WATCH.cash.days, good: d >= WATCH.cash.back, quiet, x: { d }, go: 'finance' };
  } },
  rival: { book: 'rival', now: true, read(state, c, m) {
    // Les alertes officielles (75 et 90 % d'une victoire, sim/victory.js) : la première phrase à la première, la seconde à la seconde.
    const near = rivalsOf(state, c.id).flatMap((r) => Object.entries(r.victoryMarks || {}).filter(([kind, k]) => k > 0 && victoryOn(state, kind)).map(([kind, k]) => ({ r, kind, k, f: victoryProgress(state, r, kind).frac }))).sort((a, b) => b.f - a.f);
    const top = near[0];
    if (!top) return { bad: false, good: true };
    if (m.said === 1 && top.k > m.step) m.on = false; // la seconde alerte compte comme une nouvelle dérive
    m.step = top.k;
    return { bad: true, good: false, x: { r: top.r.name, p: VICTORY_INFO[top.kind].name, pct: pctOf(Math.max(top.f, VICTORY.alerts[Math.min(top.k, VICTORY.alerts.length) - 1])) }, go: 'war' };
  } },
  debt: { book: 'debt', now: true, glad: true, read(state, c) {
    const limit = creditLimit(state, c);
    if (!(limit > 0)) return null;
    const f = c.debt / limit;
    return { bad: f >= WATCH.debt.share, good: f <= WATCH.debt.back, x: { pct: pctOf(f) }, go: 'finance' };
  } },
  promise: { book: 'board', glad: true, read(state, c) {
    const T = track(state, c);
    if (!T) return { bad: false, good: true };
    const at = promisePace(T);
    return { bad: T.elapsed >= WATCH.promise.from && T.behind && at < WATCH.promise.pace, good: !T.behind, x: { pct: pctOf(at) }, go: 'pact' };
  } },
  wear: { book: 'wear', glad: true, read(state, c) {
    const s = wornShips(state, c)[0];
    return s ? { bad: true, good: false, x: { s: s.name, pct: pct(Math.round(s.condition)), strict: pct(strictFor(state, s)) }, go: `yard:${s.id}` } : { bad: false, good: true };
  } },
  rep: { book: 'rep', armed: true, glad: true, read(state, c) {
    if (c.blacklisted) return null;
    const S = standing(c), v = Math.floor(Math.min(S.confidence, S.virtue)), low = c.advisor.id === 'grace' ? WATCH.rep.grace : WATCH.rep.low;
    if (repCap(c) < low + WATCH.rep.back) return null; // l'infamie la retient : aucun chemin de retour à montrer
    return { bad: v < low, good: v >= low + WATCH.rep.back, x: { v, low40: LOW_RESPECT.from, over60: TRUSTED.steps[0][0], why: whyLow(c) }, go: 'rep' };
  } },
  late: { book: 'late', glad: true, read(state, c, m) {
    // Les retards du jour, d'après le compteur de la compagnie.
    const was = m.count ?? c.late ?? 0;
    m.count = c.late || 0;
    m.runs = (m.runs || []).filter((x) => x.t >= state.t - WATCH.late.days * D);
    if (m.count > was) m.runs.push({ t: state.t, k: m.count - was });
    const k = m.runs.reduce((a, x) => a + x.k, 0);
    return { bad: m.count > was && k >= (c.advisor.id === 'leo' ? WATCH.late.leo : WATCH.late.n), hold: true, good: (hon(c).streak || 0) >= WATCH.late.run, x: { k }, go: 'clients' };
  } },
  infamy: { book: 'infamy', once: true, read(state, c) {
    if (c.blacklisted) return null;
    const viktor = c.advisor.id === 'viktor', v = Math.round(c.advisor.id === 'grace' ? c.infamy || 0 : infamyTotal(c)); // Grace : ce qui retient la réputation, l'infamie publique
    return { bad: v >= (viktor ? WATCH.infamy.viktor : WATCH.infamy.at), good: false, x: { v, black: BLACKLIST.infamy, cap: Math.round(repCap(c)) }, go: 'misdeeds' };
  } },
  compass: { book: 'compass', armed: true, read(state, c, m) {
    const v = orderOf(state), at = Math.round(v), id = c.advisor.id, x = { v: at, wake: WAKE, hush: familyOn(state, 'silence') };
    if (id === 'viktor') { // il le veut bas : de combien il est remonté depuis son plus bas
      m.top = m.on ? Math.max(m.top ?? v, v) : null;
      m.low = m.on && v <= m.top - WATCH.compass.up ? v : Math.min(m.low ?? v, v); // redescendu d'autant depuis sa phrase : on repart d'ici
      const up = Math.round(v - m.low);
      return { bad: up >= WATCH.compass.up, good: up < WATCH.compass.up, x: { ...x, up }, go: 'compass' };
    }
    return { bad: v < WATCH.compass.low, good: v >= WATCH.compass.low + WATCH.compass.back, x, go: 'compass' };
  } },
  weak: { book: 'weak', glad: true, read(state, c, m) {
    const w = worstShip(state, c);
    if (!w || (m.ship != null && m.on && w.s.id !== m.ship)) return { bad: false, good: true }; // vendu, ou repassé devant
    m.ship = w.s.id;
    return { bad: true, good: false, mute: dry(c) || !!freightFalls(state), x: { s: w.s.name, have: pctOf(w.f.annual), need: pctOf(w.mid) }, go: 'results' }; // le remplacer, c'est acheter : pas la caisse vide, pas quand le fret baisse
  } },
  empty: { book: 'empty', glad: true, read(state, c) {
    if (c.blacklisted && c.advisor.id === 'viktor') return null; // ses affaires noires viennent aux navires qui attendent vides à quai
    const t = recentTrips(state, c), f = t.n ? t.empty / t.n : 0;
    return { bad: t.n >= WATCH.empty.min && t.empty >= WATCH.empty.least && f >= WATCH.empty.share, good: t.n > 0 && f <= WATCH.empty.back, x: { k: t.empty, n: t.n, cost: money(t.cost) }, go: 'sail' };
  } },
  idle: { book: 'idle', read(state, c, m) {
    // Depuis quand chaque navire attend à quai : relevé ici, chaque jour.
    const was = m.from || {};
    m.from = Object.fromEntries(shipsOf(state, c.id).filter(isIdle).map((s) => [s.id, was[s.id] ?? state.t]));
    const w = idleShip(state, c);
    return w && w.days >= WATCH.idle.days ? { bad: true, good: false, x: { s: w.s.name, p: portName(w.s.port), d: w.days, day: money(idleDay(state, w.s)) }, go: `load:${w.s.id}` } : { bad: false, good: true };
  } },
  fleet: { book: 'fleet', glad: true, read(state, c) {
    const k = c.pact?.limit, n = ownShips(state, c.id).length;
    if (!Number.isFinite(k)) return null;
    return { bad: n > k, good: n <= k, x: { n, k, cut: pctOf(cutShare(n - k)) }, go: 'pact' };
  } },
  large: { book: 'fleet', once: true, read(state, c) {
    const n = ownShips(state, c.id).length, free = fleetFree(state, c.id);
    return { bad: n > free, good: false, x: { n, free, step: money(fleetOverhead(n, free)), k: PERKS.freeShips }, go: 'results' };
  } },
  record: { book: 'records', who: ['leo'], read(state, c) {
    let best = null;
    for (const rid of recordsHeld(state, c.id)) {
      const R = RECORDS[rid], rec = recordHolder(state, rid);
      if (R.binary || !(rec?.value > 0)) continue;
      for (const r of rivalsOf(state, c.id)) {
        const f = R.value(state, r) / rec.value;
        if (f < 1 && (!best || f > best.f)) best = { r, R, f };
      }
    }
    const f = best?.f ?? 0;
    return { bad: f >= 1 - WATCH.record.near, good: f <= 1 - WATCH.record.back, x: best && { r: best.r.name, p: best.R.name, pct: pctOf(f) }, go: 'records' };
  } },
  rank: { book: 'rank', who: ['max', 'petruta'], read(state, c, m) {
    const n = rankOf(state, c), lost = n > (m.best ?? n);
    m.best = Math.min(m.best ?? n, n);
    m.since = lost ? m.since ?? state.t : null; // les valeurs bougent chaque jour : une place perdue pour de bon
    const a = lost ? justAhead(state, c) : null;
    return { bad: !!a && state.t - m.since >= WATCH.rank.days * D && !toldPassed(a.r, c, m.since), good: !lost, x: a && { r: a.r.name, n, sum: money(a.sum) }, go: 'rank' };
  } },
  prey: { book: 'buyouts', who: ['max'], read(state, c, m) {
    // Votre poids face à chacun, relevé le 1er du mois, WATCH.prey.months mois en arrière.
    if (dateOf(state.t).getUTCDate() === 1) {
      m.past = (m.past || []).slice(-WATCH.prey.months);
      m.past.push({ t: state.t, by: Object.fromEntries(rivalsOf(state, c.id).map((r) => [r.id, sizeRatio(state, alone(c), r)])) });
    }
    const then = m.past?.length > WATCH.prey.months ? m.past[0].by : null;
    const r = rivalsOf(state, c.id).sort((a, b) => netWorth(state, a.id) - netWorth(state, b.id))[0], was = r && then?.[r.id];
    if (was == null || levelOf(c) + 1 < TAKEOVER.minLevel) return null;
    const have = sizeRatio(state, alone(c), r); // sans ses investisseurs : ils ne restent que trois mois
    return { bad: have < TAKEOVER.size && have <= was - WATCH.prey.fall, good: have >= was + WATCH.prey.fall || have >= TAKEOVER.size, x: { r: r.name, have: dec(Math.max(0, have), 1), was: dec(was, 1) }, go: 'rank' };
  } },
  freight: { book: 'freight', read(state) {
    const m = freightMove(state);
    return m && { bad: m.d <= -WATCH.freight.fall, good: m.d >= WATCH.freight.fall, x: { pct: pctOf(-m.d) }, go: 'markets' };
  } },
  goal: { book: 'win', read(state, c, m) {
    const A = c.advisor, k = Object.keys(A.steps).length;
    if (m.k !== k || m.who !== A.id) { m.k = k; m.who = A.id; m.since = state.t; }
    if (c.repHold || c.legendHold || state.shadowHold || LAST_STEPS.has(A.route?.key)) return { bad: false, good: true }; // un compte à rebours court, ou la dernière étape : tenir, c'est avancer
    const n = Math.floor((state.t - m.since) / MONTH);
    return { bad: n >= WATCH.goal.months, good: n < 1, x: { m: n }, go: 'advice' };
  } },
};
export const WATCH_IDS = Object.keys(WATCHES);
// Où en est la promesse de juin face à son rythme (1 : pile à l'heure). Des honneurs se comptent un par un : le premier de deux est
// attendu au quart de l'exercice, le second aux trois quarts.
export function promisePace(T) {
  const want = T.hold ? T.from + (T.need - T.from) * T.elapsed : T.kind === 'honours' ? Math.round(T.need * T.elapsed) : T.need * T.elapsed;
  return want > 0 ? Math.max(0, T.have / want) : 1;
}

const mindOf = (A, k) => ((A.watches ??= {})[k] ??= { said: 0, on: false });
const linesOf = (id, k) => WARN[k]?.[id] || [];
const mine = (id, k) => (!WATCHES[k].who || WATCHES[k].who.includes(id)) && linesOf(id, k).length > 0;
// Chaque jour : relève tout, et rend { due : les mises en garde à dire (la plus pressée d'abord), back : les valeurs revenues du bon côté
// après une phrase }. m.on : la valeur dérive ; m.told : la phrase de cette dérive est dite (quiet : une autre parole l'a dite) ; m.ok :
// depuis quand elle est du bon côté.
export function watchDaily(state, c) {
  const A = c.advisor, due = [], back = [];
  for (const k of WATCH_IDS) {
    const W = WATCHES[k];
    if (!mine(A.id, k)) continue;
    const m = mindOf(A, k), r = W.read(state, c, m);
    if (!r) { m.on = false; continue; }
    if (r.good) {
      m.seen = true;
      if (m.on && m.told && state.t - (m.ok ??= state.t) < WATCH.settle * D) continue;
      if (m.on && m.told && W.glad) back.push({ k, r });
      m.on = m.told = false;
      delete m.ok;
      continue;
    }
    delete m.ok;
    if (r.bad && !m.on && (!W.armed || m.seen)) { m.on = true; m.told = false; }
    if (r.quiet) m.told = true;
    if (!m.on || m.told || !(r.bad || r.hold) || r.mute || state.t < WATCH.from * MONTH) continue;
    const L = linesOf(A.id, k);
    if (m.said >= L.length) { // déjà tout dit : le bouton s'allume, sans un mot
      if (!W.once) A.unread = true;
      m.told = true;
      continue;
    }
    if (W.now || state.t - (A.warned ?? -1e9) >= WATCH.apart * D) due.push({ k, n: m.said, x: r.x, go: r.go, now: !!W.now });
  }
  return { due, back };
}
// Cette mise en garde vient d'être dite.
export function warned(state, A, w) { const m = mindOf(A, w.k); m.said++; m.told = true; A.warned = state.t; }
// Un autre conseiller : ses limites ne sont pas celles du précédent, chaque valeur repart d'aujourd'hui ; ce qui a été dit le reste.
export function watchAnew(A) {
  for (const m of Object.values(A.watches || {})) { m.on = m.told = m.seen = false; delete m.low; delete m.best; delete m.ok; }
}
// Ce qui dérive aujourd'hui, pour la page du conseiller : { k, x, go, book }, la plus pressée d'abord. Rien n'est relevé ici.
export function watchList(state, c) {
  const A = c.advisor;
  return WATCH_IDS.filter((k) => mine(A.id, k) && !WATCHES[k].once && A.watches?.[k]?.on).map((k) => {
    const r = WATCHES[k].read(state, c, { ...A.watches[k] });
    return r && (r.bad || r.hold) && r.x ? { k, x: r.x, go: r.go, book: WATCHES[k].book } : null;
  }).filter(Boolean);
}
