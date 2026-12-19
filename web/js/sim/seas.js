// Maître des mers (choix du propriétaire 2026-12-15, « Master of the sea is a brilliant idea ») : « Seul maître à bord »
// se gagne en tenant les mers du monde, et non plus en pesant plus lourd que tous les autres réunis (la mesure par la
// valeur nette grandissait avec la taille : le premier arrivé au niveau 5 était déjà hors d'atteinte, puis attendait deux
// ans). Les sept mers (sim/regions.js SEAS ; choix du propriétaire 2026-12-17 : seize régions, « too complicated to follow
// for a human… you keep losing influence here and there » ; simplifier sans rendre la victoire plus facile).
// Le score d'une mer : les tonnes chargées des douze derniers mois. Un voyage payé (contrat, négoce, aide d'urgence), parti
// la cale remplie à moitié au moins, compte ses tonnes (port en lourd × cale remplie) dans la mer où il a chargé et dans
// celle où il livre (une seule fois si c'est la même) ; les affaires noires, les colis et les voyages à vide ne comptent
// pas. Pas de barème par taille (le propriétaire, 2026-12-17 : « this is making people swarm small boats everywhere ») :
// la tonne est la mesure ; un navire de cinq ans au plus compte une fois et demie, un navire de plus de vingt ans moitié.
// Tenir une mer (règle « tant qu'on est premier ») : une mer sans maître va à la compagnie qui y fait plus de la moitié
// des tonnes (SEA_RULE.floor au moins en tout) ; ensuite elle lui reste tant que personne n'en fait plus qu'elle, et passe
// à celle qui la dépasse, jamais à personne (sauf si son maître n'y a plus une tonne, ou sort de la course). Plafond (choix
// du propriétaire 2026-12-16) : une compagnie tient au plus autant de mers que son niveau de bureau ; à son plafond, elle
// n'en prend pas d'autre.
// Rachats (sim/takeover.js), un raccourci : les navires gardés marquent dès le rachat ; les tonnes de la compagnie rachetée
// restent dans ses mers, à personne, jusqu'à sortir des douze mois (choix du propriétaire 2026-12-17 : plus de bascule
// du jour au lendemain ; company.absorbed.ghost). Une compagnie en faillite perd les siennes. Rien de spécial pour la liste
// noire : ses voyages honnêtes comptent.
// Les tonnes vivent par paquets de 30 jours (state.seaBlock, company.seaPts : SEA_RULE.blocks paquets de sept mers) ;
// les maîtres (state.seaRulers) sont relus chaque jour, et chaque changement va aux nouvelles.
import { HOURS_PER_DAY } from './util.js';
import { news, lastTrip, levelOf, book, netWorth } from './core.js';
import { shipDwt } from './tech.js';
import { pctOf, money } from './format.js';
import { SEA_IDS, seaAt, seaOf, seasOn } from './regions.js';
import { leaderSay } from './leadersay.js';

const D = HOURS_PER_DAY, YEAR = 365 * D;

export const SEA_RULE = {
  blockDays: 30,   // un paquet de tonnes…
  blocks: 12,      // …et douze paquets : les douze derniers mois
  fill: 0.5,       // cale remplie à moitié au départ (comme la part solide des records, HONOURS.solidFill)
  floor: 100000,   // une mer sans maître ne se prend pas sous 100 000 t en tout sur douze mois (toutes compagnies ;
                   // deux cargaisons de Panamax : l'esprit des 12 points d'avant, une estimation à mesurer)
  young: 5, youngK: 1.5, // un navire de 5 ans au plus : ses tonnes comptent ×1,5…
  old: 20, oldK: 0.5,    // …un navire de plus de 20 ans : ×0,5
  kinds: ['contrat', 'negoce', 'aide'],
};
// Les mers elles-mêmes (SEA_IDS, SEAS) et les avantages de leur maître (SEA_PERKS) : sim/regions.js.

// Le droit de la mer et la caisse des chargeurs (choix du propriétaire 2026-12-19 : « we need the sole master to pay in a
// way or an other the ability to reign on a sea, while contesting it should be easier », « It shouldnt be the whole pot »).
// Chaque mois, une compagnie qui tient plus d'une mer paie, pour chaque mer au-delà de la première, `levy` de sa valeur
// nette ; la somme va, à parts égales, dans la caisse des chargeurs de chacune de ses mers. Le jour où une autre compagnie
// prend une mer à son maître, elle touche `share` de sa caisse ; le conseil des chargeurs garde le reste. Une mer qui
// retombe à personne : sa caisse reste au conseil (remise à zéro).
export const SEA_FUND = { levy: 0.005, share: 0.9 };
// Ce que paie chaque mois une compagnie qui tient `n` mers (0 pour une seule ; rien sur une valeur nette négative).
export const seaLevy = (state, id, n = seaHeld(state, id)) => (n > 1 ? Math.round((n - 1) * SEA_FUND.levy * Math.max(0, netWorth(state, id))) : 0);

// Poids de l'âge du navire au jour t, et les tonnes qu'un voyage compte (port en lourd × cale remplie × âge).
export const seaAgeK = (ship, t) => {
  const age = (t - (ship.builtT ?? t)) / YEAR;
  return age <= SEA_RULE.young ? SEA_RULE.youngK : age > SEA_RULE.old ? SEA_RULE.oldK : 1;
};
export const seaTonnes = (ship, fill, t) => Math.round(shipDwt(ship) * fill * seaAgeK(ship, t));
export const seaScoreText = () => `ses tonnes (port en lourd × cale remplie), une fois et demie pour un navire de ${SEA_RULE.young} ans au plus, moitié pour un navire de plus de ${SEA_RULE.old} ans`;
// Plafond : autant de mers que le niveau du bureau (1 à 5).
export const seaCap = (c) => levelOf(c) + 1;
const blockOf = (t) => Math.floor(t / (SEA_RULE.blockDays * D));
export const emptySeaPts = () => Array.from({ length: SEA_RULE.blocks }, () => new Array(SEA_IDS.length).fill(0));

// Un nouveau paquet de 30 jours : celui d'il y a douze paquets est vidé pour le recevoir.
function rollSeas(state) {
  const b = blockOf(state.t);
  if (state.seaBlock == null) state.seaBlock = b;
  if (b <= state.seaBlock) return;
  const n = Math.min(SEA_RULE.blocks, b - state.seaBlock);
  for (const c of state.companies) {
    c.seaPts ??= emptySeaPts();
    for (let k = 1; k <= n; k++) c.seaPts[(state.seaBlock + k) % SEA_RULE.blocks].fill(0);
  }
  state.seaBlock = b;
  state.seaN = (state.seaN || 0) + 1;
}

const counts = (tr) => tr && tr.rev != null && SEA_RULE.kinds.includes(tr.kind) && (tr.fill ?? 0) >= SEA_RULE.fill;
function addTrip(row, ship, tr, t) {
  const w = seaTonnes(ship, tr.fill, t), a = seaOf(tr.from), b = seaOf(tr.to);
  if (a >= 0) row[a] += w;
  if (b >= 0 && b !== a) row[b] += w;
}
// Un voyage payé (livraison d'un contrat ou vente du négoce, game.js et actions.js) : ses tonnes dans ses deux mers.
export function onSeaTrip(state, company, ship, tr) {
  if (!counts(tr)) return;
  rollSeas(state);
  addTrip((company.seaPts ??= emptySeaPts())[state.seaBlock % SEA_RULE.blocks], ship, tr, state.t);
  state.seaN = (state.seaN || 0) + 1;
}

// Les tonnes de chaque compagnie dans chaque mer sur douze mois (une compagnie en faillite ne compte plus ; celle qui a
// été rachetée garde les siennes, à personne : ghostPts), leur total et le maître du jour (state.seaRulers) : un tableau
// dans l'ordre de SEA_IDS.
export const ghostPts = (c) => !!(c.bankrupt && c.absorbed?.ghost);
const cache = new WeakMap();
export function seaShares(state) {
  const rulers = state.seaRulers || [];
  const key = `${state.seaBlock}:${state.seaN || 0}:${state.companies.map((c) => (c.bankrupt ? 1 : 0)).join('')}:${rulers.join(',')}`;
  const hit = cache.get(state);
  if (hit?.key === key) return hit.val;
  const val = SEA_IDS.map((id, ix) => {
    const pts = state.companies.map((c) => ((c.bankrupt && !ghostPts(c)) || !c.seaPts ? 0 : c.seaPts.reduce((a, row) => a + (row[ix] || 0), 0)));
    return { ix, pts, total: pts.reduce((a, x) => a + x, 0), ruler: rulers[ix] ?? null };
  });
  cache.set(state, { key, val });
  return val;
}
export const seaShare = (row, id) => (row.total > 0 ? row.pts[id] / row.total : 0);
// Mers tenues par une compagnie (maîtres relus chaque jour, seasDaily).
export const seaHeld = (state, id) => (state.seaRulers || []).filter((r) => r === id).length;
// Où en est `id` pour prendre une mer : ses tonnes rapportées au seuil (celles du maître à dépasser, ou l'autre moitié
// si elle est à personne) ; au-delà de 1, elle est à lui (si son plafond le permet).
export function seaReach(row, id) {
  const mine = row.pts[id] || 0, bar = row.ruler != null ? row.pts[row.ruler] : row.total - mine;
  return bar > 0 ? mine / bar : mine > 0 ? 1 : 0;
}
// La mer qui basculerait le plus vite vers `id` (pas encore à lui, où il a des tonnes), ou null.
export const nearSea = (state, id) => seaShares(state).filter((r) => r.ruler !== id && r.pts[id] > 0).sort((a, b) => seaReach(b, id) - seaReach(a, id))[0] || null;
// Dans une mer que tient `id` : le concurrent en lice qui le suit de plus près, { co, k } (k : ses tonnes rapportées à
// celles de id), ou null.
export function seaChaser(state, row, id) {
  let co = -1;
  row.pts.forEach((x, i) => { if (i !== id && x > 0 && !state.companies[i].bankrupt && (co < 0 || x > row.pts[co])) co = i; });
  return co < 0 ? null : { co, k: row.pts[id] > 0 ? row.pts[co] / row.pts[id] : 1 };
}

// Le maître d'une mer selon la règle, à tonnes données (pts) : was, le maître d'avant ; held, les mers tenues par chaque
// compagnie (pour le plafond, sans compter celle-ci). Une mer sans maître va à la première compagnie en lice si elle y
// fait plus de la moitié des tonnes (SEA_RULE.floor au moins en tout) ; une mer tenue reste à son maître tant que personne
// n'en fait plus que lui, sinon elle passe à celle qui en fait le plus parmi celles qui le dépassent et ont encore la
// place. Le maître qui n'y a plus une tonne, ou qui sort de la course, la perd (elle est alors à prendre).
function ruleOf(state, pts, total, was, held) {
  const cos = state.companies, room = (i) => !cos[i].bankrupt && (held[i] || 0) < seaCap(cos[i]);
  if (was != null && (cos[was]?.bankrupt || !(pts[was] > 0))) was = null;
  if (was == null) {
    let top = -1;
    pts.forEach((x, i) => { if (!cos[i].bankrupt && (top < 0 || x > pts[top])) top = i; });
    return top >= 0 && total >= SEA_RULE.floor && pts[top] * 2 > total && room(top) ? top : null;
  }
  let by = was;
  pts.forEach((x, i) => { if (i !== was && x > pts[by] && room(i)) by = i; });
  return by;
}
// Les maîtres du jour, mer par mer dans l'ordre des sauvegardes (le plafond se relit après chaque mer).
function nextRulers(state, S, rulers) {
  const held = new Array(state.companies.length).fill(0), out = rulers.slice();
  rulers.forEach((r) => { if (r != null && held[r] != null) held[r]++; });
  for (const row of S) {
    const was = out[row.ix] ?? null;
    if (was != null) held[was]--;
    const is = ruleOf(state, row.pts, row.total, was, held);
    if (is != null) held[is]++;
    out[row.ix] = is;
  }
  return out;
}

// Chaque jour : nouveau paquet au besoin, puis les maîtres relus ; une mer qui change de main va aux nouvelles, et
// le joueur qui en gagne ou en perd une reçoit une note.
export function seasDaily(state, notes) {
  rollSeas(state);
  const rulers = (state.seaRulers ??= SEA_IDS.map(() => null));
  const fund = (state.seaFunds ??= SEA_IDS.map(() => 0));
  // Un nouveau paquet de trente jours : le droit de la mer du mois (une seule fois par paquet, même s'il a commencé
  // pendant un voyage payé, onSeaTrip).
  if (state.seaLevyBlock !== state.seaBlock) {
    if (state.seaLevyBlock != null && seasOn(state)) levySeas(state, rulers, fund);
    state.seaLevyBlock = state.seaBlock;
  }
  // Victoire désactivée ou déjà remportée (sim/victory.js victoryOn) : les maîtres suivent, sans nouvelles ni notes.
  const told = !state.victoryClaimed && (state.settings.victories?.domination ?? true) && state.companies.length > 1;
  const S = seaShares(state), next = nextRulers(state, S, rulers);
  for (const row of S) {
    const was = rulers[row.ix] ?? null, is = next[row.ix];
    if (was === is) continue;
    rulers[row.ix] = is;
    // Une mer prise à son maître : sa caisse des chargeurs va (pour SEA_FUND.share) à celle qui la prend ; une mer qui
    // retombe à personne : la caisse reste au conseil.
    const paid = was != null && is != null && fund[row.ix] > 0 ? Math.round(fund[row.ix] * SEA_FUND.share) : 0;
    if (paid) book(state, state.companies[is], paid, 'mers');
    if (was != null) fund[row.ix] = 0;
    if (!told) continue;
    const R = seaAt(row.ix), who = is != null ? state.companies[is] : null, old = was != null ? state.companies[was] : null;
    if (who && old && paid) news(state, `${R.name} : ${who.name} y fait plus de tonnes que ${old.name}, en devient le maître et touche ${money(paid)} de la caisse des chargeurs.`, { company: is, kind: 'fleet' });
    else if (who) news(state, old ? `${R.name} : ${who.name} y fait plus de tonnes que ${old.name} et en devient le maître.` : `${R.name} : ${who.name} en devient le maître (${pctOf(seaShare(row, is))} des tonnes sur douze mois).`, { company: is, kind: 'fleet' });
    else if (old) news(state, `${R.name} : ${old.name} n'en est plus le maître.`, { company: was, kind: 'fleet' });
    if (who?.human) {
      const n = seaHeld(state, is), cap = seaCap(who);
      // Une phrase entière par cas (la traduction ne recolle pas des morceaux).
      const text = paid && n > 1 ? `${R.name} : la mer est à vous (${n} sur ${cap} possibles à votre niveau), et la caisse des chargeurs vous verse ${money(paid)}. Droit de la mer : ${money(seaLevy(state, is, n))} par mois tant que vous en tenez ${n}.`
        : paid ? `${R.name} : la mer est à vous (${n} sur ${cap} possibles à votre niveau), et la caisse des chargeurs vous verse ${money(paid)}.`
        : n > 1 ? `${R.name} : la mer est à vous (${n} sur ${cap} possibles à votre niveau). Droit de la mer : ${money(seaLevy(state, is, n))} par mois tant que vous en tenez ${n}.`
        : `${R.name} : la mer est à vous (${n} sur ${cap} possibles à votre niveau).`;
      notes.push({ kind: 'sea', company: is, gain: true, paid, sea: row.ix, text });
    }
    if (old?.human && !old.bankrupt) notes.push({ kind: 'sea', company: was, gain: false, paid, sea: row.ix, text: who && paid
      ? `${R.name} : ${who.name} y a fait plus de tonnes que vous, vous prend la mer (${seaHeld(state, was)} tenues) et touche ${money(paid)} de sa caisse des chargeurs.`
      : who
      ? `${R.name} : ${who.name} y a fait plus de tonnes que vous et vous prend la mer (${seaHeld(state, was)} tenues).`
      : `${R.name} : vos navires n'y ont plus rien chargé depuis douze mois, la mer n'est plus à vous (${seaHeld(state, was)} tenues).` });
    // Un dirigeant de l'ordinateur le dit de sa voix (sim/leadersay.js) : il vous la prend, ou vous la lui prenez.
    if (who && old) { leaderSay(state, who, old, 'sea', { sea: R.name }); leaderSay(state, old, who, 'lostSea', { sea: R.name }); }
  }
}

// Le droit de la mer du mois : chaque compagnie qui tient plus d'une mer paie (seaLevy), à parts égales dans la caisse
// des chargeurs de chacune de ses mers.
function levySeas(state, rulers, fund) {
  state.companies.forEach((c, id) => {
    if (c.bankrupt) return;
    const mine = rulers.map((r, ix) => (r === id ? ix : -1)).filter((ix) => ix >= 0), due = seaLevy(state, id, mine.length);
    if (!due) return;
    book(state, c, -due, 'mers');
    for (const ix of mine) fund[ix] += due / mine.length;
  });
}

// Ce qui vient prendre une mer (règle n° 1 ; choix du propriétaire 2026-12-16 : « the only valuable info for humans :
// a potential ship coming for the steal ») : les voyages payés en cours (en mer, ou un contrat qu'on décharge), partis la
// cale à moitié pleine au moins, compteront à la livraison dans leur mer de chargement et dans celle de livraison.
// Pour chaque mer que tient `id` où un concurrent en a, ses navires (date d'arrivée estimée, tonnes) et, à tonnes
// d'aujourd'hui, le jour où elle lui échapperait (lost : { at, by }). Ce calcul ne retire pas les vieux paquets qui
// sortiront des douze mois d'ici là : il ne dit que ce que les navires apportent.
function pendingAt(state, ctx, s) {
  const tr = lastTrip(state, s);
  if (!tr || tr.rev != null || !SEA_RULE.kinds.includes(tr.kind) || (tr.fill ?? 0) < SEA_RULE.fill) return null;
  if (s.status === 'port') return s.pendingDelivery != null && s.port === tr.to ? Math.max(state.t, s.busyUntil || 0) : null;
  const v = s.voyage;
  if (s.status !== 'sea' || !v || v.to !== tr.to) return null;
  const route = ctx?.shipRoute?.(s);
  return route && v.speed > 0 ? state.t + Math.max(0, route.nm - v.progress) / v.speed : Math.max(state.t, v.eta || state.t);
}
export function seaThreats(state, ctx, id) {
  if (!seasOn(state)) return [];
  const S = seaShares(state), rulers = state.seaRulers || [];
  const mine = new Set(S.filter((r) => rulers[r.ix] === id).map((r) => r.ix));
  if (!mine.size) return [];
  const evs = new Map(); // mer → voyages qui y compteront
  for (const s of state.ships) {
    const co = state.companies[s.owner];
    if (!co || co.bankrupt) continue;
    const at = pendingAt(state, ctx, s);
    if (at == null) continue;
    const tr = lastTrip(state, s), pts = seaTonnes(s, tr.fill, at);
    for (const ix of new Set([seaOf(tr.from), seaOf(tr.to)])) {
      if (!mine.has(ix)) continue;
      if (!evs.has(ix)) evs.set(ix, []);
      evs.get(ix).push({ ship: s, co: s.owner, to: tr.to, pts, at });
    }
  }
  const held = state.companies.map((c) => seaHeld(state, c.id));
  held[id]--; // la mer en jeu ne compte pas dans le plafond de son maître
  const out = [];
  for (const [ix, list] of evs) {
    const rivals = list.filter((e) => e.co !== id).sort((a, b) => a.at - b.at);
    if (!rivals.length) continue;
    const row = S[ix], pts = row.pts.slice();
    let total = row.total, lost = null;
    for (const e of [...list].sort((a, b) => a.at - b.at)) {
      pts[e.co] += e.pts;
      total += e.pts;
      const is = ruleOf(state, pts, total, id, held);
      if (is === id) continue;
      lost = { at: e.at, by: is };
      break;
    }
    out.push({ ix, rivals, lost, gain: rivals.reduce((a, e) => a + e.pts, 0) });
  }
  return out;
}

// Ancienne sauvegarde (seize régions, ou avant la version 0.046) : les tonnes des voyages encore dans le suivi des navires
// (les vingt derniers de chacun) sur les douze derniers mois, puis les maîtres relus jusqu'à ce que la règle soit stable,
// pour que les mers aient déjà leurs maîtres au chargement.
export function seasFromTrips(state) {
  state.seaBlock = blockOf(state.t);
  state.seaN = 0;
  for (const c of state.companies) c.seaPts = emptySeaPts();
  for (const s of state.ships) {
    const c = state.companies[s.owner];
    for (const tr of s.st?.trips || []) {
      if (!c || tr.d1 == null || !counts(tr)) continue;
      const b = blockOf(tr.d1);
      if (b > state.seaBlock || state.seaBlock - b >= SEA_RULE.blocks) continue;
      addTrip(c.seaPts[b % SEA_RULE.blocks], s, tr, tr.d1);
    }
  }
  state.seaRulers = SEA_IDS.map(() => null);
  for (let k = 0; k < SEA_IDS.length; k++) {
    const next = nextRulers(state, seaShares(state), state.seaRulers);
    if (next.every((r, i) => r === state.seaRulers[i])) break;
    state.seaRulers = next;
  }
}
