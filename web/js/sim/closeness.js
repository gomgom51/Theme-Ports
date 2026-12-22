// La route vers chaque victoire : à quel point une compagnie en est proche, et dans combien de temps elle peut gagner.
// Choix du propriétaire 2026-12-20 : « build an elaborate system, based on the data available, weighting the different
// distances between the goals of the game and the estimated time you might have to reach those goals », puis « the % has
// to rise when you are getting closer from achieving different parts that lead you to achieve the victory. Breaking those
// down in steps is the advisor's job. Your code needs to give an estimate about how far is the win ». Elle remplace les
// deux échelles d'avant (les médailles qui ne comptaient que les étapes finies, et une moyenne de parts à poids égaux qui
// donnait 95 % au seul maître sans un concurrent racheté) : une seule échelle, pour le joueur (anneaux des médailles,
// alertes à 75 et 90 %, page de chaque victoire, conseillers, juge du cap) et pour les cerveaux de l'ordinateur.
//
// Chaque victoire se découpe en parts, chacune une valeur du jeu qui va de là où elle en est à ce que la règle demande :
//  - sa distance : ce qui reste, dans son unité (points de réputation, records, missions pour un gang, taille face à un
//    concurrent, trésorerie pour le payer…) ;
//  - son rythme : ce que la compagnie y a gagné par jour sur ses ROAD.months derniers mois (company.closeLog, un relevé
//    de chaque valeur le 1er du mois ; la valeur nette, chaque semaine dans company.history) ;
//  - son temps : la distance divisée par ce rythme ; jamais (Infinity) si la valeur ne bouge pas ou recule ;
//  - sa longueur : la part entière au meilleur rythme qu'une compagnie de la partie y a montré sur six mois au moins
//    (gardé : une part finie ne bouge plus, sa longueur reste), au plus la partie entière (far). C'est le poids de la
//    part : ce qu'elle coûte dans ce monde-ci, pas un chiffre fixé à l'avance. Les parts d'argent se lisent en croissance
//    (le niveau de bureau, la taille face à un concurrent : doubler de 5 à 10 M$ prend autant que de 50 à 100 M$).
// Le % (frac) : la part de la route déjà faite, chaque part pesant sa longueur en jours. Il monte dès qu'une part avance.
// L'estimation (eta, en jours ; null : pas au rythme de la compagnie) : le temps des parts enchaîné comme la règle les
// enchaîne : ensemble, la plus longue ; cinq parmi huit, la cinquième plus courte ; le compte à rebours après ; les
// rachats un par un (un vote à la fois, la trésorerie de chacun, les tentatives accordées par le conseil).
import { HOURS_PER_DAY, dateOf } from './util.js';
import { assetWorth, netWorth, levelOf, infamyTotal, repCap, creditLimit } from './core.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { PORTS } from '../data/ports.js';
import { VICTORY, VICTORY_KINDS, victoryOn, activeCompanies, dominationRivals, shadowLead, shadowReady, setRoad } from './victory.js';
import { TAKEOVER, BREAK, OFFERS, mayBuy, sizeRatio, takeoverOdds, takeoverPrice, takeoverFee, netCash, pendingBid, breakOf, breakerOf, overLimit, reprieveOf, bidWaitOf } from './takeover.js';
import { RECORDS, RECORD_IDS, recordHolder, recordWeight, recordCount, DEEDS, DEED_IDS, HONOURS, hon, deedCount } from './honours.js';
import { DARK_FLAGS, MAFIA, starIn, ladderOf, familyIn } from './mafia.js';
import { BLACKLIST } from './shadow.js';
import { orderOf, pullOf, ORDER } from './order.js';
import { PACT, buysLeft } from './pact.js';

const D = HOURS_PER_DAY, MONTH = (365 / 12) * D;
const clamp01 = (v) => Math.max(0, Math.min(1, v || 0));

export const ROAD = {
  months: 12,   // le rythme se lit sur les douze derniers mois du relevé (moins en début de partie : dès un mois)
  steady: 6,    // le meilleur rythme du monde, gardé pour la partie (state.roadPace), se lit sur six mois au moins
  endless: 36,  // partie sans fin : une part que personne n'a encore fait bouger compte pour le temps écoulé plus 36 mois
                // (la « date limite » du juge du cap dans une partie sans fin, sim/course.js COURSE.endless)
};
export const CLOSE_LOG = 13; // relevés mensuels gardés (douze mois de rythme)

// La longueur de la partie (jours) : une part plus longue compte pour la partie entière.
const far = (state) => (state.settings?.duration ? state.settings.duration * 365 : state.t / D + ROAD.endless * 30.4);
// Jours restants avant la date limite (null : partie sans fin).
export const daysLeft = (state) => (state.settings?.duration ? Math.max(0, state.settings.duration * 365 - state.t / D) : null);

// ---------- Les valeurs relevées ----------
// Missions faites pour un gang, de ✮1 (0) à ✮4 (MISSIONS) : celles des étoiles franchies, plus celles de l'étoile en cours.
const BASE = (() => { const b = { 1: 0 }; for (let lv = 1; MAFIA.ladder[lv]; lv++) b[lv + 1] = b[lv] + Object.values(MAFIA.ladder[lv]).reduce((a, n) => a + n, 0); return b; })();
export const MISSIONS = BASE[4];
function missionsIn(c, flag) {
  let best = BASE[Math.max(1, Math.min(4, starIn(c, flag)))] ?? 0; // le port de l'ombre part de son étoile
  for (const p of Object.keys(c.mafia || {})) {
    if (PORTS[p]?.flag !== flag) continue;
    const L = ladderOf(c, p), cur = L.need ? Object.entries(L.need).reduce((a, [k, n]) => a + Math.min(n, L.have[k] || 0), 0) : 0;
    best = Math.max(best, (BASE[L.lv] ?? MISSIONS) + cur);
  }
  return best;
}
const tidy = (x) => (Math.abs(x) >= 1000 ? Math.round(x) : Math.round(x * 1000) / 1000);
// Chaque valeur que lit la route, aujourd'hui (le relevé du mois en garde une copie).
function measure(state, c) {
  const v = { assets: assetWorth(state, c.id), cash: netCash(state, c), debt: c.debt || 0, limit: creditLimit(state, c),
    rep: c.reputation ?? 50, infamy: infamyTotal(c), order: orderOf(state) };
  for (const id of DEED_IDS) v[`d.${id}`] = clamp01(DEEDS[id].progress(state, c).frac);
  for (const id of RECORD_IDS) {
    v[`r.${id}`] = RECORDS[id].value(state, c); // les voyages pour de vrai et les navires gardés (X1)
    if (RECORDS[id].progress) v[`p.${id}`] = clamp01(RECORDS[id].progress(state, c).frac); // sa jauge sous le seuil
  }
  v.clean = (state.t - (hon(c).cleanSince || 0)) / D; // jours sans incident (« Sans tache »)
  for (const f of DARK_FLAGS) v[`m.${f}`] = missionsIn(c, f);
  return v;
}

// Un calcul par jour de jeu (les médailles, les conseillers et les cerveaux la lisent chacun).
const memos = new WeakMap();
function memoOf(state) {
  const day = Math.floor(state.t / D);
  let m = memos.get(state);
  if (!m || m.day !== day) memos.set(state, m = { day, live: new Map(), pace: new Map(), ref: new Map(), grow: new Map(), roads: new Map() });
  return m;
}
const liveOf = (state, c) => { const M = memoOf(state); if (!M.live.has(c.id)) M.live.set(c.id, measure(state, c)); return M.live.get(c.id); };

// Le rythme d'une valeur pour une compagnie (unités par jour) : depuis le plus ancien relevé des ROAD.months derniers
// mois, vieux d'un mois au moins (min mois : de ROAD.steady mois au moins). null : pas de relevé assez ancien (début
// de partie, ancienne sauvegarde).
function paceOf(state, c, key, min = 0.9) {
  const M = memoOf(state), k = `${c.id}|${key}|${min}`;
  if (M.pace.has(k)) return M.pace.get(k);
  const old = (c.closeLog || []).find((e) => e.v?.[key] != null && state.t - e.t <= (ROAD.months + 0.5) * MONTH && state.t - e.t >= min * MONTH);
  const p = old ? (liveOf(state, c)[key] - old.v[key]) / ((state.t - old.t) / D) : null;
  M.pace.set(k, p);
  return p;
}
// Le rythme d'une valeur depuis un moment t0 (une enquête, un doute semé, une étoile tombée) : depuis le premier relevé
// qui le suit, s'il a un mois ; sinon celui des ROAD.months mois d'avant t0 (la chute elle-même ne fait pas le rythme de la
// remontée). null : pas de relevé.
function paceAround(state, c, key, t0) {
  const L = (c.closeLog || []).filter((e) => e.v?.[key] != null);
  const after = L.find((e) => e.t >= t0 && state.t - e.t >= 0.9 * MONTH);
  if (after) return (liveOf(state, c)[key] - after.v[key]) / ((state.t - after.t) / D);
  const pre = L.filter((e) => e.t < t0 && t0 - e.t <= (ROAD.months + 0.5) * MONTH);
  if (pre.length < 2 || pre[pre.length - 1].t - pre[0].t < 0.9 * MONTH) return null;
  return (pre[pre.length - 1].v[key] - pre[0].v[key]) / ((pre[pre.length - 1].t - pre[0].t) / D);
}
// Le meilleur rythme qu'une compagnie de la partie a montré sur cette valeur : celui gardé pour la partie (sur six mois
// au moins), sinon le meilleur d'aujourd'hui (dès un mois de relevé). 0 : personne ne la fait monter.
function refOf(state, key) {
  const M = memoOf(state);
  if (!M.ref.has(key)) M.ref.set(key, state.roadPace?.[key] || Math.max(0, ...activeCompanies(state).map((o) => paceOf(state, o, key) ?? 0)));
  return M.ref.get(key);
}
// La croissance de la valeur nette (logarithme par jour) sur les ROAD.months derniers mois des relevés hebdomadaires.
function growthOf(state, c) {
  const M = memoOf(state);
  if (M.grow.has(c.id)) return M.grow.get(c.id);
  const H = c.history || [], since = state.t - ROAD.months * MONTH;
  let old = null;
  for (const e of H) { if (e.t <= since) old = e; else break; }
  old ??= H.find((e) => state.t - e.t >= 0.9 * MONTH) || null;
  const g = old ? Math.log(Math.max(TAKEOVER.minWorth, netWorth(state, c.id)) / Math.max(TAKEOVER.minWorth, old.nw)) / ((state.t - old.t) / D) : null;
  M.grow.set(c.id, g);
  return g;
}
// La croissance de référence des parts d'argent (leur longueur) : la meilleure croissance moyenne d'une compagnie depuis
// son plus ancien relevé, s'il a ROAD.steady mois (avant : la meilleure des douze derniers mois). Une moyenne longue bouge
// peu d'un mois à l'autre (test de justesse du 2026-12-20 : la meilleure croissance du jour faisait bouger le % sans
// progrès). 0 : personne ne grandit.
function refGrowth(state) {
  const M = memoOf(state);
  if (M.grow.has('ref')) return M.grow.get('ref');
  const live = activeCompanies(state), long = live.map((o) => {
    const a = o.history?.[0];
    return a && state.t - a.t >= ROAD.steady * MONTH ? (lg(netWorth(state, o.id)) - lg(a.nw)) / ((state.t - a.t) / D) : null;
  }).filter((g) => g != null);
  const g = Math.max(0, ...(long.length ? long : live.map((o) => growthOf(state, o) ?? 0)));
  M.grow.set('ref', g);
  return g;
}

// ---------- Les parts ----------
// Une part : have → need (from : là où elle commence, pour le %), mine : le rythme de la compagnie, ref : le meilleur du
// monde (unités par jour). done : faite, la règle le dit. { key, id, frac, days, len } (len : null, posée par weigh).
function leg(key, { id = null, have = 0, need = 1, from = 0, mine = null, ref = 0, done = false }) {
  const span = Math.max(1e-9, need - from), left = need - have;
  return { key, id, frac: done ? 1 : clamp01((have - from) / span), days: done || left <= 0 ? 0 : mine > 0 ? left / mine : Infinity, len: ref > 0 ? span / ref : null };
}
// Où en est la preuve d'une enquête sur un record (« Contester un record », QG stratégique, PR 311 : sim/warroom.js
// proofProgress) : posé par warroom.js (setProof), qui lit déjà ce module ; sans lui, une enquête ouverte n'a pas de date.
let proofOf = null;
export function setProof(fn) { proofOf = fn; }
// Le compte à rebours d'un chemin : sa longueur est celle de la règle. Il attend au lieu de repartir de zéro (QG
// stratégique, PR 311, les champs lus comme sim/victory.js les lit) : la légende, tant qu'une enquête est ouverte sur un
// de ses records (wait : le temps de refaire la preuve, au rythme de la preuve depuis l'ouverture, pendant que les
// records se font : le compte à rebours part quand les deux sont faits) ; la flotte fantôme,
// tant qu'une étoile tombée n'est pas regagnée (le temps de la regagner est dans ses parts « stars ») ; la réputation, tant
// que le doute semé la tient sous 100 (le temps d'y revenir est dans sa part « rep »).
function holdLeg(state, c, kind) {
  const days = { reputation: VICTORY.repHoldDays, legend: VICTORY.legendHoldDays, shadow: VICTORY.shadowHoldDays }[kind];
  const since = kind === 'reputation' ? c.repHold?.since : kind === 'legend' ? c.legendHold?.since
    : state.shadowHold && (shadowReady(c) || (c.blacklisted && (c.contactDebt || []).some((d) => starIn(c, d.flag) < d.back))) ? state.shadowHold.since : null;
  const held = since == null ? 0 : Math.min(days, (state.t - since) / D);
  const wait = kind === 'legend' ? proofWait(state, c) : 0;
  return { key: 'hold', id: null, frac: held / days, days: days - held, len: days, ...(wait ? { wait } : {}) }; // wait : en même temps que les records
}
function proofWait(state, c) {
  let w = 0;
  for (const [id, k] of Object.entries(c.contests || {})) {
    if (!k || k.done || recordHolder(state, id)?.holder !== c.id) continue;
    const pr = proofOf?.(state, c, id, k), age = (state.t - k.t) / D;
    const pace = pr && age >= 0.9 * 30.4 ? pr.have / age : 0;
    w = Math.max(w, !pr ? Infinity : pr.have >= pr.need ? 0 : pace > 0 ? (pr.need - pr.have) / pace : Infinity);
  }
  return w;
}
// La longueur de chaque part (au plus la partie entière ; une part que personne ne fait monter : la partie entière, ou,
// faite, la longueur du milieu des autres), puis le % : la part de la route faite, chaque part pesant sa longueur.
function weigh(state, legs) {
  const F = far(state), known = legs.filter((l) => l.len != null).map((l) => Math.min(F, l.len)).sort((a, b) => a - b);
  const mid = known.length ? known[Math.floor(known.length / 2)] : F;
  for (const l of legs) l.len = l.len == null ? (l.frac >= 1 ? mid : F) : Math.min(F, l.len);
  const tot = legs.reduce((a, l) => a + l.len, 0);
  return tot > 0 ? legs.reduce((a, l) => a + l.len * l.frac, 0) / tot : 0;
}
// La part faite de la route, chaque part à sa longueur commune (au meilleur rythme de la partie). Par groupes { legs, k }
// (k parts sur n suffisent : cinq records sur huit ; sans k, toutes) : les k plus petits restes (longueur × ce qui
// reste) sur les k plus courtes longueurs, continu quand une part en dépasse une autre. pre : sans le compte à rebours.
function share(groups) {
  const low = (xs, k) => xs.sort((a, b) => a - b).slice(0, k).reduce((a, x) => a + x, 0);
  let rest = 0, full = 0, rest0 = 0, full0 = 0;
  for (const { legs, k = legs.length } of groups) {
    const r = low(legs.map((l) => l.len * (1 - l.frac)), k), f = low(legs.map((l) => l.len), k);
    rest += r; full += f;
    if (legs.some((l) => l.key !== 'hold')) { rest0 += r; full0 += f; }
  }
  return { p: full > 0 ? 1 - rest / full : 0, p0: full0 > 0 ? 1 - rest0 / full0 : 0 };
}
// Le % d'un chemin, en temps (test de justesse du 2026-12-20 : la part faite seule passait 75 % pour des compagnies à
// deux ou trois ans de la victoire, ou bloquées ; 21 fois pour une victoire) : la route faite, en jours (p × T, T : la
// route entière au meilleur rythme de la partie, ses parts enchaînées comme la règle les enchaîne), sur elle plus le
// temps qu'il reste à la compagnie à son rythme (eta ; jamais à ce rythme : la partie entière). Il monte quand une part
// avance et quand le temps qui reste baisse ; à 75 %, il reste le tiers de la route faite. 0 au départ, 1 à la victoire.
function timePct(state, p, T, eta) {
  const done = p * T, left = Math.min(far(state), eta);
  return done + left > 0 ? done / (done + left) : 0;
}
// Les k plus courtes longueurs, la k-ième (k parts sur n, faites ensemble).
const kth = (legs, k) => [...legs].map((l) => l.len).sort((a, b) => a - b)[Math.min(k, legs.length) - 1] ?? 0;
// Les n parts les plus proches dans le temps (puis les plus avancées) : celles que la compagnie fera d'abord.
const nearest = (legs, n) => [...legs].sort((a, b) => a.days - b.days || b.frac - a.frac).slice(0, n);
const latest = (legs) => Math.max(0, ...legs.map((l) => l.days));
// Rythme face à un concurrent qui avance aussi (un record qu'il tient monte avec lui).
const against = (mine, theirs) => (mine == null ? null : mine - Math.max(0, theirs ?? 0));

// Un record pour une compagnie (une seule règle depuis la revue des distinctions du 2026-12-20, X2 : sim/honours.js
// checkRecords) : tenu ; libre (sa valeur vers le seuil) ; tenu par un autre (faire plus que lui : sa valeur vers celle du
// détenteur plus un, au rythme de la compagnie moins le sien quand il la fait monter ; la valeur gardée du détenteur ne
// baisse jamais). Ne comptent que les voyages pour de vrai et les navires gardés (X1 : RECORDS[id].value). Un record complet
// (binary, « Toutes les escales ») tenu par un autre ne se prend plus : jamais, sa longueur la partie entière ; son détenteur
// disparu (faillite, rachat), l'égaler suffit.
function recordLeg(state, c, id) {
  const R = RECORDS[id], h = recordHolder(state, id), r = `r.${id}`;
  if (h?.holder === c.id) return leg('record', { id, need: R.min(), ref: refOf(state, r), done: true });
  if (R.progress && R.value(state, c) < R.min()) return gateLeg(state, c, id, h);
  if (!h) return leg('record', { id, have: R.value(state, c), need: R.min(), mine: paceOf(state, c, r), ref: refOf(state, r) });
  const o = state.companies[h.holder], alive = !!o && !o.bankrupt;
  if (R.binary && alive) return { key: 'record', id, frac: 0, days: Infinity, len: null };
  const theirs = alive && liveOf(state, o)[r] >= h.value ? paceOf(state, o, r) : 0; // sous sa valeur gardée, il ne la fait pas monter
  return leg('record', { id, have: R.value(state, c), need: Math.max(R.min(), h.value + (R.binary ? 0 : 1)), mine: against(paceOf(state, c, r), theirs), ref: refOf(state, r) });
}
// Un record qui se compte d'abord autrement que sa valeur (RECORDS[id].progress : « Tout l'avenir à bord », six
// marchandises d'avenir transportées avant que compte le tonnage, PR 309) : sous le seuil, sa propre jauge, à son rythme.
// Libre, elle suffit (le seuil franchi, le record est pris). Tenu par un autre, il reste ensuite à faire plus que lui
// (sa valeur gardée plus un, au rythme du meilleur de la partie pour la longueur) : la part enchaîne les deux, et sa
// date attend que la valeur de la compagnie bouge (avant, son rythme n'existe pas : jamais).
function gateLeg(state, c, id, h) {
  const p = `p.${id}`, g = leg('record', { id, have: liveOf(state, c)[p], mine: paceOf(state, c, p), ref: refOf(state, p) });
  if (!h) return g;
  const ref = refOf(state, `r.${id}`), len2 = ref > 0 ? (h.value + 1) / ref : null;
  const len = g.len != null && len2 != null ? g.len + len2 : null;
  return { key: 'record', id, frac: len ? (g.len * g.frac) / len : g.frac / 2, days: Infinity, len };
}
// Un record en % pour une compagnie (la part d'un record dans sa route) : lu par les cerveaux qui choisissent le record
// à prendre ou à reprendre (sim/brains/legend.js, sim/brains/counter.js).
export const recordReach = (state, id, c) => recordLeg(state, c, id).frac;
// Le niveau de bureau `want` (index) : les actifs vers son seuil, en croissance depuis la valeur de départ de la
// compagnie (au rythme de sa valeur nette ; la longueur, au rythme de la plus forte croissance du monde).
const lg = (x) => Math.log(Math.max(TAKEOVER.minWorth, x));
function levelLeg(state, c, want) {
  const start = c.history?.[0]?.nw ?? TAKEOVER.minWorth;
  return leg('level', { have: lg(liveOf(state, c).assets), need: lg(OFFICE_TIERS[want].min), from: lg(Math.min(start, OFFICE_TIERS[want].min / 2)), mine: growthOf(state, c), ref: refGrowth(state), done: levelOf(c) >= want });
}

// ---------- Chaque chemin ----------
// « Compagnie légendaire » : les cinq records les plus proches, puis le compte à rebours. « Toutes les escales » compte
// pour deux (recordWeight, revue des distinctions du 2026-12-20) : il tient deux des cinq places, dans la part faite, la
// route entière et l'estimation.
function legendRoad(state, c) {
  const all = RECORD_IDS.map((id) => recordLeg(state, c, id)), hold = holdLeg(state, c, 'legend');
  weigh(state, [...all, hold]);
  const slots = all.flatMap((l) => Array(recordWeight(l.id)).fill(l)), top = nearest(slots, VICTORY.legendRecords);
  const S = share([{ legs: slots, k: VICTORY.legendRecords }, { legs: [hold] }]), T = kth(slots, VICTORY.legendRecords), eta = Math.max(latest(top), hold.wait || 0) + hold.days;
  return { frac: timePct(state, S.p, T + hold.len, eta), pre: timePct(state, S.p0, T, latest(top)), eta, parts: [...new Set(top), hold],
    records: all.map((l) => ({ id: l.id, frac: l.frac, days: l.days })), held: recordCount(state, c.id) };
}
// « Sans tache » (revue des distinctions du 2026-12-20 : HONOURS.cleanDays jours sans incident, au niveau de bureau
// HONOURS.cleanLevel) est une horloge, pas un rythme : un incident la remet à zéro (sur l'ancien rythme, un incident récent
// donnait « jamais »). Ce qui reste de la série, sachant les incidents de la compagnie sur ses ROAD.months derniers mois
// (un relevé plus court que le précédent plus le temps passé : au moins un incident entre les deux) : à λ incidents par
// jour, une série de L jours dont il reste m se finit en moyenne en (1 − e^(−λm)) e^(λL) / λ jours (m sans incident).
// Le niveau en même temps. Sa longueur : la série entière, L jours.
function cleanLeg(state, c, level) {
  const L = HONOURS.cleanDays, now = liveOf(state, c).clean, m = Math.max(0, L - now);
  const pts = (c.closeLog || []).filter((e) => e.v?.clean != null && state.t - e.t <= (ROAD.months + 0.5) * MONTH).map((e) => ({ t: e.t, v: e.v.clean }));
  pts.push({ t: state.t, v: now });
  let stains = 0;
  for (let i = 1; i < pts.length; i++) if (pts[i].v < pts[i - 1].v + (pts[i].t - pts[i - 1].t) / D - 1) stains++;
  const span = (state.t - pts[0].t) / D, lam = span >= 0.9 * 30.4 ? stains / span : 0;
  const clock = lam > 0 ? (1 - Math.exp(-lam * m)) * Math.exp(lam * L) / lam : m;
  const lv = HONOURS.cleanLevel === VICTORY.repLevel ? level : levelLeg(state, c, HONOURS.cleanLevel);
  return { key: 'deed', id: 'sanstache', frac: Math.min(clamp01(now / L), HONOURS.cleanLevel > VICTORY.repLevel ? lv.frac : 1), days: Math.max(clock, lv.days), len: L };
}
// « La plus respectée » : le niveau, les cinq hauts faits les plus proches, la réputation vers 100 (le plafond monte d'un
// point par haut fait : arrivée à son plafond, elle attend les hauts faits), puis le compte à rebours.
function repRoad(state, c) {
  const level = levelLeg(state, c, VICTORY.repLevel), H = hon(c);
  const deeds = DEED_IDS.map((id) => (id === 'sanstache' && !H.deeds?.[id] ? cleanLeg(state, c, level)
    : leg('deed', { id, have: liveOf(state, c)[`d.${id}`], mine: paceOf(state, c, `d.${id}`), ref: refOf(state, `d.${id}`), done: !!H.deeds?.[id] })));
  const top = nearest(deeds, VICTORY.repDeeds), rep = c.reputation ?? 50, cap = Math.min(100, repCap(c));
  const r = leg('rep', { have: rep, need: 100, from: 50, mine: paceOf(state, c, 'rep'), ref: refOf(state, 'rep'), done: !!c.repHold });
  if (!c.repHold) { const mine = paceOf(state, c, 'rep'); r.days = rep >= cap - 0.5 ? 0 : mine > 0 ? (cap - rep) / mine : Infinity; }
  else if (c.doubt && rep < 100) { const mine = paceAround(state, c, 'rep', c.doubt.t); r.frac = clamp01((rep - 50) / 50); r.days = mine > 0 ? (100 - rep) / mine : Infinity; } // doute semé (PR 311) : le compte à rebours attend son retour à 100
  const hold = holdLeg(state, c, 'reputation');
  weigh(state, [level, ...deeds, r, hold]);
  const S = share([{ legs: [level] }, { legs: deeds, k: VICTORY.repDeeds }, { legs: [r] }, { legs: [hold] }]);
  const T = Math.max(level.len, kth(deeds, VICTORY.repDeeds), r.len), before = Math.max(level.days, r.days, latest(top));
  return { frac: timePct(state, S.p, T + hold.len, before + hold.days), pre: timePct(state, S.p0, T, before), eta: before + hold.days, parts: [level, ...top, r, hold], done: deedCount(c) };
}
// « La flotte fantôme » : l'infamie vers la liste noire, les missions vers ✮4 dans chaque pays, l'ordre des mers vers sa
// ligne (la jauge du monde : son rythme, ou la plus forte traction d'une compagnie moins la remontée du mois), puis le
// compte à rebours. Une autre compagnie en lice qui tire plus fort pendant le compte à rebours : la victoire serait la sienne.
function shadowRoad(state, c) {
  const list = leg('list', { have: infamyTotal(c), need: BLACKLIST.infamy, mine: paceOf(state, c, 'infamy'), ref: refOf(state, 'infamy'), done: !!c.blacklisted });
  const stars = DARK_FLAGS.map((f) => leg('stars', { id: f, have: liveOf(state, c)[`m.${f}`], need: MISSIONS, mine: paceOf(state, c, `m.${f}`), ref: refOf(state, `m.${f}`), done: starIn(c, f) >= 4 }));
  const v = orderOf(state), fell = paceOf(state, c, 'order'), mine = fell == null ? null : -fell;
  const pull = Math.max(0, ...activeCompanies(state).map((o) => pullOf(state, o.id))) / (ORDER.pullMonths * 30) - ORDER.drift / 30.4;
  const order = leg('order', { have: ORDER.rest - v, need: ORDER.rest - VICTORY.shadowOrder, mine, ref: Math.max(mine || 0, pull), done: v <= VICTORY.shadowOrder });
  const hold = holdLeg(state, c, 'shadow'), parts = [list, ...stars, order, hold];
  const behind = hold.frac > 0 && shadowLead(state, c).frac < 1;
  weigh(state, parts);
  const S = share([{ legs: [list, ...stars, order] }, { legs: [hold] }]), T = Math.max(list.len, order.len, ...stars.map((l) => l.len));
  const before = Math.max(list.days, order.days, latest(stars)), eta = behind ? Infinity : before + hold.days;
  return { frac: timePct(state, S.p, T + hold.len, eta), pre: timePct(state, S.p0, T, before), eta, parts, family: familyIn(c).length };
}

// « Seul maître à bord » : pour chaque concurrent debout, le chemin le plus court pour le sortir de la course.
//  Racheter : la taille (valeur nette ×TAKEOVER.size la sienne, au rythme de croissance des deux), la trésorerie nette
//  pour le prix et les frais (à l'offre la plus basse qui donne une chance sur deux, sinon la plus haute), puis le vote
//  (essais attendus 1/p, TAKEOVER.waitDays entre deux refus ; jamais si ses actionnaires refuseraient même à +100 %).
//  Briser (seulement pour celui qui a le plus dépensé contre lui) : sa dette au-delà de sa limite de crédit (au rythme
//  de l'écart entre les deux), la trésorerie pour son prix, puis BREAK.graceDays jours.
// Ce que la compagnie met de côté par jour pour payer un rachat : le meilleur de sa trésorerie nette et de ses actifs (des
// navires achetés font baisser la trésorerie, pas ce qu'elle gagne : elle peut garder ses gains en caisse).
function earnOf(state, c) {
  const a = paceOf(state, c, 'cash'), b = paceOf(state, c, 'assets');
  return a == null && b == null ? null : Math.max(a ?? -Infinity, b ?? -Infinity);
}
// Lissé sur trois mois (test de justesse du 2026-12-20 : Seul maître à bord bougeait de plus de 5 points un mois sur
// cinq, la trésorerie et la taille face à un concurrent montant et descendant avec les navires achetés et les cargaisons).
// La trésorerie : aujourd'hui et les deux derniers relevés du mois. La taille : aujourd'hui et les relevés hebdomadaires
// des deux compagnies sur trois mois. Aujourd'hui seul dit si la règle est remplie (done).
function steadyCash(state, c) {
  const L = (c.closeLog || []).slice(-2).map((e) => e.v?.cash).filter((x) => x != null);
  return (liveOf(state, c).cash + L.reduce((a, x) => a + x, 0)) / (1 + L.length);
}
function steadyRatio(state, c, r) {
  const since = state.t - 3 * MONTH, w = (x) => Math.max(TAKEOVER.minWorth, x);
  const theirs = new Map((r.history || []).filter((e) => e.t > since).map((e) => [e.t, e.nw]));
  const xs = (c.history || []).filter((e) => e.t > since && theirs.has(e.t)).map((e) => w(e.nw) / w(theirs.get(e.t)));
  return (sizeRatio(state, c, r) + xs.reduce((a, x) => a + x, 0)) / (1 + xs.length);
}
function rivalRoute(state, c, r, level) {
  const t = state.t, gap = (u) => (u != null && u > t ? (u - t) / D : 0);
  const after = Math.max(gap(reprieveOf(state, r)?.until), gap(bidWaitOf(state, c, r.id)));
  const g = growthOf(state, c), gr = growthOf(state, r), best = refGrowth(state);
  const ratio = Math.max(0.01, steadyRatio(state, c, r)), cashNow = steadyCash(state, c);
  // Les chances sans « Barrer ses rachats » (QG stratégique, PR 311 : la part 'barred', sur le seul prochain vote) : l'offre
  // se choisit sur elles ; le prochain vote les prend avec la part barrée s'il tombe avant sa fin, les suivants sans.
  const odds = (x) => { const o = takeoverOdds(state, c, r, x), bar = o.parts.find((y) => y.key === 'barred')?.v || 0; return { p: o.p, p0: bar ? Math.max(0, Math.min(TAKEOVER.odds.max, o.raw - bar)) : o.p }; };
  const k = OFFERS.find((x) => odds(x).p0 >= TAKEOVER.aiOdds) ?? TAKEOVER.offerMax, { p: pBar, p0: p } = odds(k);
  const price = takeoverPrice(state, r, c, k) + takeoverFee(state, r), cashMine = earnOf(state, c), cashRef = Math.max(TAKEOVER.minWorth, liveOf(state, c).assets) * best; // ce que ses actifs rapporteraient à la plus forte croissance du monde
  const size = leg('size', { id: r.id, have: Math.log(ratio), need: Math.log(TAKEOVER.size), mine: g == null || gr == null ? null : g - gr, ref: best, done: sizeRatio(state, c, r) >= TAKEOVER.size }); // longueur : distancer un concurrent qui ne grandirait pas, à la plus forte croissance (son rythme moins le sien, 0 quand il est le plus rapide, donnait la partie entière)
  const cash = leg('cash', { id: r.id, have: cashNow, need: price, mine: cashMine, ref: cashRef });
  const p1 = pBar < p && (c.voteMalus?.until ?? 0) > t + Math.max(level.days, size.days, cash.days, after) * D ? pBar : p;
  const wait = r.human ? TAKEOVER.bidDays : TAKEOVER.voteDays, tries = p > 0 ? 1 + (1 - p1) / p : Infinity;
  const bid = pendingBid(state, r.id), mineBid = bid?.by === c.id;
  const voteLen = wait + (tries - 1) * (TAKEOVER.waitDays + wait);
  const vote = { key: 'vote', id: r.id, frac: mineBid ? clamp01((t - bid.t) / Math.max(1, bid.until - bid.t)) : 0,
    days: mineBid ? gap(bid.until) + (tries - 1) * (TAKEOVER.waitDays + wait) : voteLen, len: Number.isFinite(voteLen) ? voteLen : null };
  const buy = { legs: [size, cash, vote], ready: mineBid ? 0 : Math.max(level.days, size.days, cash.days, after), decide: vote.days, price, tries };
  const claim = breakOf(state, r.id);
  let brk = null;
  if (claim?.by === c.id) {
    brk = { legs: [{ key: 'claim', id: r.id, frac: clamp01((t - claim.t) / (BREAK.graceDays * D)), days: gap(claim.until), len: BREAK.graceDays }], ready: 0, decide: gap(claim.until), price: 0, tries: 0 };
  } else if (breakerOf(state, r)?.c === c) {
    const lim = creditLimit(state, r), dm = paceOf(state, r, 'debt'), lm = paceOf(state, r, 'limit');
    const debt = leg('debt', { id: r.id, have: r.debt || 0, need: lim + 1, mine: dm == null || lm == null ? null : dm - lm, ref: refOf(state, 'debt'), done: overLimit(state, r) }); // longueur : au plus fort rythme d'endettement de la partie (son rythme du jour, souvent lent, donnait la partie entière)
    const bprice = takeoverPrice(state, r, c, TAKEOVER.offerMin), bcash = leg('cash', { id: r.id, have: cashNow, need: bprice, mine: cashMine, ref: cashRef });
    const grace = { key: 'claim', id: r.id, frac: 0, days: BREAK.graceDays, len: BREAK.graceDays };
    brk = { legs: [debt, bcash, grace], ready: Math.max(level.days, debt.days, bcash.days), decide: BREAK.graceDays, price: bprice, tries: 1 };
  }
  const end = (x) => x.ready + x.decide;
  const pick = brk && end(brk) <= end(buy) ? brk : buy;
  // Sans fin à ce rythme : ce qui bloque le rachat (grow : elle ne grandit pas plus vite que lui ; level : ses actifs ne
  // montent pas vers le niveau ; cash : sa trésorerie ne grossit pas ; vote : ses actionnaires refuseraient toujours).
  // null : les relevés manquent encore (premier mois de partie, ou d'une sauvegarde d'avant la route).
  const why = Number.isFinite(end(pick)) ? null : !Number.isFinite(size.days) && g != null && gr != null ? 'grow'
    : !Number.isFinite(level.days) && g != null ? 'level' : !Number.isFinite(cash.days) && cashMine != null ? 'cash' : !Number.isFinite(tries) ? 'vote' : null;
  return { ...pick, why, alt: pick === buy ? brk : buy }; // alt : l'autre voie (le % prend la plus avancée des deux)
}
// Le temps pour les sortir tous : un par un, du premier prêt au dernier (un vote ou une créance à la fois), la trésorerie
// de chacun s'ajoutant à celle des précédents, et les tentatives que le conseil accorde (au plus PACT.buys le meilleur,
// à chaque réunion de juillet).
function sequence(state, c, routes) {
  const cashPace = earnOf(state, c);
  let t = 0, spent = 0, tries = 0;
  for (const x of [...routes].sort((a, b) => a.ready - b.ready)) {
    const more = spent <= 0 ? 0 : cashPace > 0 ? spent / cashPace : Infinity;
    t = Math.max(t, x.ready + more) + x.decide;
    spent += x.price; tries += x.tries;
  }
  const left = buysLeft(c), need = Math.ceil(tries - 1e-9);
  let board = 0;
  if (need > left) {
    const d = dateOf(state.t), year = d.getUTCFullYear() + (d.getUTCMonth() >= PACT.month ? 1 : 0);
    const next = (Date.UTC(year, PACT.month, 1) - d.getTime()) / 86400e3;
    // Les tentatives ne viennent qu'à la réunion qui juge une promesse « rachats » tenue (sim/pact.js settle) : sans
    // promesse « rachats » en cours, elle se fait à la prochaine réunion et paie à la suivante, un an plus tard.
    const running = c.pact?.kind != null && c.pact.reward === 'buys';
    board = next + (running ? 0 : 365) + (Math.ceil((need - left) / Math.max(...PACT.buys)) - 1) * 365;
    t = Math.max(t, board);
  }
  return { t, need, left, board };
}
function dominationRoad(state, c) {
  const R = dominationRivals(state, c), level = levelLeg(state, c, TAKEOVER.minLevel);
  if (!R.counted.length) return { frac: 0, eta: Infinity, parts: [level], rivals: [], held: 0, left: 0, level: level.frac };
  if (!R.left.length) return { frac: 1, eta: 0, parts: [{ key: 'rivals', id: null, frac: 1, days: 0, len: 1 }], rivals: [], held: R.out, left: 0, level: 1 };
  // Qui ne peut ni racheter ni briser (sim/takeover.js mayBuy) n'a pas de route : 0 et pas de date. Sur la liste noire ;
  // ou une compagnie de l'ordinateur qui n'est pas conquérante et ne le deviendra pas (un dirigeant peut changer de plan,
  // sim/leaders.js, et devenir conquérant : il garde sa route, que lit son changement de cap).
  if (c.blacklisted || (!mayBuy(c) && !c.ai?.leader)) return { frac: 0, pre: 0, eta: Infinity, parts: [level], stuck: { why: c.blacklisted ? 'list' : 'never', ids: [] }, rivals: [], held: R.out, left: R.left.length, level: level.frac };
  const routes = R.left.map((r) => ({ r, ...rivalRoute(state, c, r, level) }));
  weigh(state, [level, ...routes.flatMap((x) => [...x.legs, ...(x.alt?.legs || [])])]); // les longueurs, sur tout le chemin
  // Un concurrent pèse le temps de le sortir (la taille et la trésorerie ensemble, puis le vote ou la créance), au plus la
  // partie entière ; son % mêle ses parts au poids de chacune.
  const F = far(state);
  // Racheter ou briser : le % prend la voie la plus avancée (parmi celles qui ont une fin à ce rythme, s'il y en a), la
  // longueur la plus courte, la date la plus proche ; passer d'une voie à l'autre ne fait plus sauter la route (test de
  // justesse du 2026-12-20 : 114 des 368 chutes de plus de 5 points).
  const way = (x) => {
    const sum = x.legs.reduce((a, l) => a + l.len, 0), last = x.legs[x.legs.length - 1];
    return { frac: sum > 0 ? x.legs.reduce((a, l) => a + l.len * l.frac, 0) / sum : 0, len: Math.min(F, Math.max(0, ...x.legs.slice(0, -1).map((l) => l.len)) + last.len), end: x.ready + x.decide };
  };
  const rivals = routes.map((x) => {
    const both = [x, x.alt].filter(Boolean).map(way), live = both.filter((w) => Number.isFinite(w.end));
    return { key: 'rival', id: x.r.id, frac: Math.max(...(live.length ? live : both).map((w) => w.frac)), days: x.ready + x.decide,
      len: Math.min(...both.map((w) => w.len)),
      legs: x.legs.map(({ key, frac, days, len }) => ({ key, frac, days, len })) }; // size, cash, vote (ou debt, cash, claim) de la voie la plus rapide
  });
  // Un concurrent que la compagnie a sorti (racheté, brisé, démantelé) est un bout de route fait, de la longueur d'un
  // rachat type au meilleur rythme : distancer de TAKEOVER.size, puis le vote (la moyenne des concurrents debout, quand
  // l'un pèse la partie entière, gonflait la route faite : test de justesse du 2026-12-20, 93 % à deux ans de la date).
  // Sorti sans elle (faillite, racheté par un autre), il n'est plus sur sa route.
  const g0 = refGrowth(state), each = Math.min(far(state), (g0 > 0 ? Math.log(TAKEOVER.size) / g0 : far(state)) + TAKEOVER.voteDays);
  const mine = R.counted.filter((r) => r.bankrupt && r.absorbed?.by === c.id);
  const parts = [level, ...rivals, ...mine.map((r) => ({ key: 'rival', id: r.id, frac: 1, days: 0, len: each }))];
  // Les tentatives de rachat du conseil (sim/pact.js) : celles qu'il faut (les essais attendus de chaque vote, une par
  // créance) face à celles accordées ; la part pèse le temps que mettent les réunions de juillet à les accorder toutes.
  const S = sequence(state, c, routes);
  if (Number.isFinite(S.left) && Number.isFinite(S.need) && S.need > 0) {
    parts.push({ key: 'board', id: null, frac: clamp01(S.left / S.need), days: S.board, len: Math.min(F, (S.need / Math.max(...PACT.buys)) * 365) });
  }
  // Pas de date à ce rythme : pourquoi (stuck.why, « grow » d'abord, sinon la raison du premier concurrent bloqué ;
  // « cash » aussi quand chacun se rachète seul mais que la trésorerie ne grossit pas pour payer le suivant) et les
  // concurrents en cause (stuck.ids). null : une date existe, ou les relevés manquent encore.
  const late = routes.filter((x) => !Number.isFinite(x.ready + x.decide));
  const why = Number.isFinite(S.t) ? null : !late.length ? (earnOf(state, c) != null ? 'cash' : null)
    : late.some((x) => x.why === 'grow') ? 'grow' : late.find((x) => x.why)?.why ?? null;
  const ids = late.filter((x) => x.why === why).map((x) => x.r.id);
  // La route entière au meilleur rythme : le niveau, la taille (ou la dette) de chacun en même temps, la trésorerie de
  // chacun l'une après l'autre (elle s'additionne), les tentatives du conseil ; puis chaque vote (ou créance) l'un après
  // l'autre, et ceux qu'elle a déjà sortis.
  const firstOf = (x) => (x.legs.length > 1 ? x.legs[0].len : 0), cashOf = (x) => (x.legs.length > 2 ? x.legs[1].len : 0);
  const board = parts.find((x) => x.key === 'board')?.len ?? 0;
  const T = Math.max(level.len, board, ...routes.map(firstOf), routes.reduce((a, x) => a + cashOf(x), 0))
    + routes.reduce((a, x) => a + x.legs[x.legs.length - 1].len, 0) + each * mine.length;
  const frac = timePct(state, share([{ legs: parts }]).p, T, S.t);
  return { frac, pre: frac, eta: S.t, parts, stuck: why ? { why, ids } : null,
    rivals: parts.filter((x) => x.key === 'rival').map((x) => ({ id: x.id, frac: x.frac, days: x.days })), held: R.out, left: R.left.length, level: level.frac };
}

const ROADS = { domination: dominationRoad, reputation: repRoad, legend: legendRoad, shadow: shadowRoad };
// La route d'une compagnie vers une victoire, que le chemin soit ouvert ou non (la page d'une victoire déjà remportée la
// montre encore) : { kind, frac, eta, parts: [{ key, id, frac, days, len }], … le détail de chaque chemin }. null :
// compagnie en faillite.
function road(state, c, kind) {
  if (!c || c.bankrupt || !ROADS[kind]) return null;
  const M = memoOf(state), key = `${c.id}:${kind}`;
  if (!M.roads.has(key)) {
    const x = { kind, ...ROADS[kind](state, c) };
    x.eta = Number.isFinite(x.eta) ? Math.round(x.eta) : null;
    M.roads.set(key, x);
  }
  return M.roads.get(key);
}
setRoad(road); // victory.js (victoryProgress) en tire son %, sans importer ce module (il lit les règles d'ici)
// Proche de quoi, et pourquoi. null : chemin fermé dans cette partie (ou compagnie en faillite).
export const closeness = (state, c, kind) => (victoryOn(state, kind) ? road(state, c, kind) : null);

// L'échelle sans sa part « compte à rebours » (hold) : à 1, le chemin est fait et son compte à rebours part. Ce que lisent
// les cerveaux pour contrer (threatTo early, sim/brains/counter.js) : avant son compte à rebours, la légende ne doit pas
// attendre qu'il parte pour être contrée. Les avertissements du joueur gardent l'échelle entière.
export function beforeClock(x) {
  if (x.pre != null) return x.pre;
  const P = x.parts.filter((p) => p.key !== 'hold'), tot = P.reduce((a, p) => a + p.len, 0);
  return tot > 0 ? P.reduce((a, p) => a + p.len * p.frac, 0) / tot : x.frac;
}

// La compagnie la plus proche d'une victoire, quelle qu'elle soit : { c, kind, frac, info, next } (next : la plus proche
// des autres compagnies, tous chemins confondus, ou 0). null s'il n'y a personne. early : lue sans le compte à rebours
// (beforeClock).
const fronts = new WeakMap(); // un calcul par jour de jeu (les cerveaux le lisent chacun)
export function frontRunner(state, kinds = VICTORY_KINDS, early = false) {
  const key = `${Math.floor(state.t / D)}:${kinds.join(',')}`, memo = fronts.get(state) || {}, hit = memo[early ? 1 : 0];
  if (hit?.key === key) return hit.val;
  const rows = rowsOf(state, kinds, early);
  const val = rows.length ? { ...rows[0], next: rows[1]?.frac ?? 0, rows } : null;
  memo[early ? 1 : 0] = { key, val }; // les deux lectures (conseillers, cerveaux) gardées côte à côte
  fronts.set(state, memo);
  return val;
}
// Chaque compagnie à son chemin le plus proche, de la plus proche à la moins proche.
function rowsOf(state, kinds, early = false) {
  const rows = [];
  for (const c of activeCompanies(state)) {
    let top = null;
    for (const k of kinds) {
      const x = closeness(state, c, k), f = x && (early ? beforeClock(x) : x.frac);
      if (x && (!top || f > top.frac)) top = { c, kind: k, frac: f, info: x };
    }
    if (top) rows.push(top);
  }
  rows.sort((a, b) => b.frac - a.frac);
  return rows;
}

// Qui menace une compagnie (choix du propriétaire, 2026-12-18 : « regarder qui commence à gagner ») : la concurrente la
// plus proche d'une victoire, quand elle en est à LEAD_RULE.front au moins, avec LEAD_RULE.ahead d'avance sur la
// compagnie qui regarde (son chemin le plus proche). Les cerveaux la contrent (sim/brains/counter.js) ; le conseiller la
// nomme (sim/advisors.js). D'abord « d'avance sur toutes les autres » : aux premières parties d'essai, deux compagnies
// au coude à coude (l'ombre et le maître des mers) ne laissaient jamais personne 15 points devant, et personne ne contrait.
export const LEAD_RULE = { front: 0.5, ahead: 0.15 };
export function threatTo(state, c, early = false) {
  const F = frontRunner(state, VICTORY_KINDS, early);
  if (!F) return null;
  const mine = F.rows.find((r) => r.c.id === c.id)?.frac ?? 0;
  const top = F.rows.find((r) => r.c.id !== c.id);
  return top && top.frac >= LEAD_RULE.front && top.frac - mine >= LEAD_RULE.ahead ? { ...top, mine } : null;
}

// Le 1er du mois : chaque valeur de la route, par compagnie, les CLOSE_LOG derniers relevés gardés (le rythme) ; puis le
// meilleur rythme de chaque valeur sur ROAD.steady mois au moins, gardé pour la partie s'il dépasse l'ancien.
export function closenessMonthly(state) {
  const live = activeCompanies(state);
  const P = (state.roadPace ??= {});
  for (const k of Object.keys(live.length ? liveOf(state, live[0]) : {})) {
    const best = Math.max(0, ...live.map((c) => paceOf(state, c, k, ROAD.steady - 0.1) ?? 0));
    if (best > (P[k] || 0)) P[k] = Number(best.toPrecision(4));
  }
  for (const c of live) {
    const v = {};
    for (const [k, x] of Object.entries(liveOf(state, c))) v[k] = tidy(x);
    (c.closeLog ??= []).push({ t: state.t, v });
    if (c.closeLog.length > CLOSE_LOG) c.closeLog.splice(0, c.closeLog.length - CLOSE_LOG);
  }
}
