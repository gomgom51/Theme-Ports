// À quel point une compagnie est proche de chaque victoire (choix du propriétaire, 2026-12-18 : « un système fiable qui
// mesure à quel point un joueur est proche de la victoire : pas seulement les étapes, mais aussi l'avancement de chaque
// étape ; un joueur de la légende à zéro record mais à 90 % de les atteindre est à 90 % »). Les médailles
// (victory.js victoryProgress) comptent les étapes finies ; cette échelle donne aussi le crédit d'une étape à moitié faite.
// Elle sert aux cerveaux de l'ordinateur (repérer qui commence à gagner et le contrer, sim/brains/counter.js), au juge du
// cap (sim/course.js) et au conseiller qui dit qui mène (sim/advisors.js). Les alertes officielles à 75 et 90 % (règle
// n° 1) restent sur les médailles ; un dirigeant de l'ordinateur les dit de sa voix (sim/leadersay.js).
//
// « Seul maître à bord » (racheter ou briser tout le monde, 2026-12-20) : le niveau de bureau vers celui qui ouvre les
// rachats (TAKEOVER.minLevel), au prorata des actifs vers le niveau suivant ; chaque concurrent en course en % (sorti : 100 ;
// sinon sa taille vers celle qui permet de le racheter, sizeGauge, ou presque 100 quand une offre ou une créance de la
// compagnie l'attend), la moyenne. Tout le monde sorti : 100.
// « Compagnie légendaire » : chaque record en % (tenu : 100 ; libre : sa valeur rapportée au seuil ; tenu par un autre :
// sa valeur rapportée à ce qu'il faut pour le prendre ; complet, 0), la moyenne des VICTORY.legendRecords meilleurs ;
// le compte à rebours.
// « La plus respectée » : la réputation de 50 à 100 ; les hauts faits (chacun à son avancement, les meilleurs) ; le niveau
// vers VICTORY.repLevel ; le compte à rebours.
// « La flotte fantôme » : l'infamie vers la liste noire ; les étoiles vers ✮4 dans chaque pays de la famille ; l'ordre des
// mers vers sa ligne ; le compte à rebours ; la traction.
// Chaque chemin : la moyenne de ses parts, de 0 à 1. Le rythme (mois avant la victoire au train des douze derniers mois)
// se lit dans company.closeLog, un relevé par mois (closenessMonthly).
import { HOURS_PER_DAY } from './util.js';
import { assetWorth, levelOf, infamyTotal } from './core.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { VICTORY, VICTORY_KINDS, victoryOn, activeCompanies, dominationRivals, shadowLead } from './victory.js';
import { TAKEOVER, sizeGauge, pendingBid, breakOf } from './takeover.js';
import { RECORDS, RECORD_IDS, recordHolder, DEEDS, DEED_IDS, hon, recordWeight } from './honours.js';
import { DARK_FLAGS, starIn } from './mafia.js';
import { BLACKLIST } from './shadow.js';
import { orderOf, ORDER } from './order.js';

const D = HOURS_PER_DAY, MONTH = (365 / 12) * D;
const clamp01 = (v) => Math.max(0, Math.min(1, v || 0));
const avg = (xs) => (xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : 0);
const best = (xs, n) => avg([...xs].sort((a, b) => b - a).slice(0, n).concat(new Array(Math.max(0, n - xs.length)).fill(0)));

export const CLOSE_LOG = 13; // relevés mensuels gardés (douze mois de rythme)

// Le niveau de bureau vers le niveau `want` (index) : les niveaux atteints, plus la part des actifs vers le suivant.
export function levelReach(state, c, want) {
  if (want <= 0) return 1;
  const k = levelOf(c);
  if (k >= want) return 1;
  const lo = OFFICE_TIERS[k].min, hi = OFFICE_TIERS[k + 1]?.min ?? lo;
  const f = hi > lo ? clamp01((assetWorth(state, c.id) - lo) / (hi - lo)) : 0;
  return clamp01((k + f) / want);
}

// Chaque concurrent en course en % pour une compagnie (« Seul maître à bord ») : sorti (racheté, brisé, en faillite), 1 ;
// une offre ou une créance de la compagnie sur lui, 0,95 ; sinon sa taille vers celle du rachat (sizeGauge), sous 1.
export function rivalReach(state, c) {
  return dominationRivals(state, c).counted.map((r) => ({ id: r.id, frac: r.bankrupt ? 1
    : pendingBid(state, r.id)?.by === c.id || breakOf(state, r.id)?.by === c.id ? 0.95 : Math.min(0.9, sizeGauge(state, c, r)) }));
}

// Un record en % pour une compagnie : tenu, 1 ; libre, sa valeur rapportée au seuil ; tenu par un autre, sa valeur
// rapportée à ce qu'il faut pour le prendre (faire plus que le détenteur : une seule règle, sim/honours.js checkRecords).
// Un record complet tenu par un autre (« Toutes les escales ») ne se prend plus : 0. Un record qui se compte d'abord
// autrement que sa valeur (« Tout l'avenir à bord » : les marchandises transportées, puis le tonnage) : sa propre jauge
// sous le seuil ; tenu par un autre, elle fait la moitié du chemin, faire plus que lui l'autre moitié.
export function recordReach(state, id, c) {
  const R = RECORDS[id], h = recordHolder(state, id), v = R.value(state, c);
  if (h?.holder === c.id) return 1;
  if (R.progress && v < R.min()) return Math.min(0.99, R.progress(state, c).frac * (h ? 0.5 : 1));
  if (R.progress && h) return Math.min(0.99, 0.5 + v / Math.max(1, h.value + 1) / 2);
  if (!h) return Math.min(0.99, v / Math.max(1, R.min()));
  if (R.binary) return 0;
  return Math.min(0.99, v / Math.max(1, R.min(), h.value + 1));
}

// Le compte à rebours d'un chemin, de 0 à 1.
function holdOf(state, c, kind) {
  const since = kind === 'reputation' ? c.repHold?.since : kind === 'legend' ? c.legendHold?.since : state.shadowHold?.since;
  if (since == null || (kind === 'shadow' && !(c.blacklisted && state.shadowHold))) return 0;
  const days = { reputation: VICTORY.repHoldDays, legend: VICTORY.legendHoldDays, shadow: VICTORY.shadowHoldDays }[kind];
  return clamp01((state.t - since) / D / days);
}

// Proche de quoi, et pourquoi : { frac, parts: [{ key, frac }], … le détail de chaque chemin }. null : chemin fermé.
export function closeness(state, c, kind) {
  if (!victoryOn(state, kind) || c.bankrupt) return null;
  if (kind === 'domination') {
    const r = dominationRivals(state, c), rivals = rivalReach(state, c);
    const level = levelReach(state, c, TAKEOVER.minLevel);
    const held = r.out; // concurrents sortis de la course
    if (r.counted.length && !r.left.length) return { kind, frac: 1, parts: [{ key: 'rivals', frac: 1 }], rivals, held, left: 0, level };
    const parts = [{ key: 'level', frac: level }, { key: 'rivals', frac: avg(rivals.map((x) => x.frac)) }];
    return { kind, frac: avg(parts.map((p) => p.frac)), parts, rivals, held, left: r.left.length, level };
  }
  const hold = holdOf(state, c, kind);
  if (kind === 'legend') {
    const recs = RECORD_IDS.map((id) => ({ id, frac: recordReach(state, id, c) }));
    const top = best(recs.flatMap((r) => Array(recordWeight(r.id)).fill(r.frac)), VICTORY.legendRecords); // « Toutes les escales » et « Tout l'avenir à bord » comptent pour deux
    const parts = [{ key: 'records', frac: top }, { key: 'hold', frac: hold }];
    return { kind, frac: avg(parts.map((p) => p.frac)), parts, records: recs, held: recs.reduce((n, r) => n + (r.frac >= 1 ? recordWeight(r.id) : 0), 0) };
  }
  if (kind === 'reputation') {
    const rep = c.repHold ? 1 : clamp01((c.reputation - 50) / 50);
    const H = hon(c);
    const deeds = DEED_IDS.map((id) => (H.deeds?.[id] ? 1 : clamp01(DEEDS[id].progress(state, c).frac)));
    const parts = [{ key: 'rep', frac: rep }, { key: 'deeds', frac: best(deeds, VICTORY.repDeeds) },
      { key: 'level', frac: levelReach(state, c, VICTORY.repLevel) }, { key: 'hold', frac: hold }];
    return { kind, frac: avg(parts.map((p) => p.frac)), parts, done: deeds.filter((x) => x >= 1).length };
  }
  // la flotte fantôme
  const list = c.blacklisted ? 1 : clamp01(infamyTotal(c) / BLACKLIST.infamy);
  const stars = DARK_FLAGS.map((f) => clamp01(starIn(c, f) / 4));
  const order = clamp01((ORDER.rest - orderOf(state)) / (ORDER.rest - VICTORY.shadowOrder));
  const parts = [{ key: 'list', frac: list }, { key: 'stars', frac: avg(stars) }, { key: 'order', frac: order },
    { key: 'hold', frac: hold }, { key: 'pull', frac: shadowLead(state, c).frac }];
  return { kind, frac: avg(parts.map((p) => p.frac)), parts, family: stars.filter((x) => x >= 1).length };
}

// L'échelle sans sa part « compte à rebours » (hold) : à 1, le chemin est fait et son compte à rebours part. Ce que lisent
// les cerveaux pour contrer (threatTo early, sim/brains/counter.js) : avec la tenue dans la moyenne, la légende plafonnait
// à 0,5 avant son compte à rebours, si bien que les contres partaient avec lui (lu sur les parties du 2026-12-19). Les
// avertissements du joueur gardent l'échelle entière.
export function beforeClock(x) {
  const P = x.parts.filter((p) => p.key !== 'hold');
  return P.length ? avg(P.map((p) => p.frac)) : x.frac;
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

// Le 1er du mois : un relevé par compagnie (chaque chemin ouvert), les CLOSE_LOG derniers gardés.
export function closenessMonthly(state) {
  for (const c of activeCompanies(state)) {
    const f = {};
    for (const k of VICTORY_KINDS) { const x = closeness(state, c, k); if (x) f[k] = Math.round(x.frac * 1000) / 1000; }
    (c.closeLog ??= []).push({ t: state.t, f });
    if (c.closeLog.length > CLOSE_LOG) c.closeLog.splice(0, c.closeLog.length - CLOSE_LOG);
  }
}
// Mois avant la victoire au rythme des douze derniers mois (ou depuis le premier relevé) ; null : pas d'élan.
export function paceOf(state, c, kind) {
  const log = c.closeLog || [], now = closeness(state, c, kind);
  if (!now || log.length < 2) return null;
  const old = log.find((e) => state.t - e.t <= 12.5 * MONTH && e.f[kind] != null);
  if (!old) return null;
  const months = (state.t - old.t) / MONTH, gain = now.frac - old.f[kind];
  if (months < 1 || gain <= 0) return null;
  return Math.max(0, Math.round((1 - now.frac) / (gain / months)));
}
