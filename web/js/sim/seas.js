// Maître des mers (choix du propriétaire 2026-12-15, « Master of the sea is a brilliant idea ») : « Seul maître à bord »
// se gagne en tenant les régions du monde, et non plus en pesant plus lourd que tous les autres réunis (la mesure par la
// valeur nette grandissait avec la taille : le premier arrivé au niveau 5 était déjà hors d'atteinte, puis attendait deux
// ans). Les seize régions du choix du port d'attache (data/ports.js PORT_REGIONS). Une région est à la compagnie qui y fait
// plus de la moitié des points des douze derniers mois (SEA_RULE.floor points au moins en tout, sinon à personne).
// Un voyage payé (contrat, négoce, aide d'urgence), parti la cale remplie à moitié au moins, marque des points dans la
// région où il a chargé et dans celle où il livre (une seule fois si c'est la même) ; les affaires noires, les colis et
// les voyages à vide ne comptent pas. Compromis sur la taille (le propriétaire, 2026-12-15 : ni « que des géants », ni
// « que des petits ») : un voyage vaut de 1 à 5 points selon le port en lourd du navire. Par dollar, les petits et moyens
// navires marquent plus ; par navire (frais de siège au-delà de douze), les géants.
// Rachats (sim/takeover.js), un raccourci : les navires gardés marquent dès le rachat ; les points de la compagnie rachetée
// restent dans ses régions, à personne, jusqu'à sortir des douze mois (choix du propriétaire 2026-12-17 : plus de bascule
// du jour au lendemain ; company.absorbed.ghost). Une compagnie en faillite perd les siens. Rien de spécial pour la liste
// noire : ses voyages honnêtes comptent.
// Les points vivent par paquets de 30 jours (state.seaBlock, company.seaPts : SEA_RULE.blocks paquets de 16 régions) ;
// les maîtres (state.seaRulers) sont relus chaque jour, et chaque changement va aux nouvelles.
import { SHIP_TYPES } from '../data/ships.js';
import { HOURS_PER_DAY } from './util.js';
import { news, lastTrip } from './core.js';
import { pctOf, num } from './format.js';
import { SEA_IDS, regionAt, regionOf, regionsOn } from './regions.js';

const D = HOURS_PER_DAY;

export const SEA_RULE = {
  blockDays: 30,   // un paquet de points…
  blocks: 12,      // …et douze paquets : les douze derniers mois
  fill: 0.5,       // cale remplie à moitié au départ (comme la part solide des records, HONOURS.solidFill)
  floor: 12,       // moins de 12 points en tout sur douze mois : la région n'a pas de maître
  steps: [15000, 40000, 90000, 200000], // points d'un voyage : 1 jusqu'à 15 000 t de port en lourd, 2 jusqu'à 40 000, … 5 au-delà
  kinds: ['contrat', 'negoce', 'aide'],
};
// Les régions elles-mêmes (SEA_IDS, REGIONS) et les avantages de leur maître (SEA_PERKS) : sim/regions.js.

// Points d'un voyage de ce type de navire (1 à 5), et leur barème en clair (aide, conseiller).
export const seaPoints = (type) => 1 + SEA_RULE.steps.filter((s) => SHIP_TYPES[type].dwt > s).length;
export const seaPointsText = () => { const S = SEA_RULE.steps; return `1 point jusqu'à ${num(S[0])} t de port en lourd, 2 jusqu'à ${num(S[1])} t, 3 jusqu'à ${num(S[2])} t, 4 jusqu'à ${num(S[3])} t, 5 au-delà`; };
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

// Un voyage payé (livraison d'un contrat ou vente du négoce, game.js et actions.js) : ses points dans ses deux régions.
export function onSeaTrip(state, company, ship, tr) {
  if (!tr || tr.rev == null || !SEA_RULE.kinds.includes(tr.kind) || (tr.fill ?? 0) < SEA_RULE.fill) return;
  rollSeas(state);
  const pts = seaPoints(ship.type), a = regionOf(tr.from), b = regionOf(tr.to);
  const now = (company.seaPts ??= emptySeaPts())[state.seaBlock % SEA_RULE.blocks];
  if (a >= 0) now[a] += pts;
  if (b >= 0 && b !== a) now[b] += pts;
  state.seaN = (state.seaN || 0) + 1;
}

// Les points de chaque compagnie dans chaque région sur douze mois (une compagnie en faillite ne compte plus ; celle qui a
// été rachetée garde les siens, à personne : ghostPts), leur total et le maître du jour (une compagnie en lice, plus de la
// moitié, au moins SEA_RULE.floor en tout) : un tableau dans l'ordre de SEA_IDS.
export const ghostPts = (c) => !!(c.bankrupt && c.absorbed?.ghost);
// La compagnie en lice qui a le plus de points (la première en cas d'égalité), ou -1.
function liveTop(state, pts) {
  let top = -1;
  pts.forEach((x, i) => { if (!state.companies[i].bankrupt && (top < 0 || x > pts[top])) top = i; });
  return top;
}
const cache = new WeakMap();
export function seaShares(state) {
  const key = `${state.seaBlock}:${state.seaN || 0}:${state.companies.map((c) => (c.bankrupt ? 1 : 0)).join('')}`;
  const hit = cache.get(state);
  if (hit?.key === key) return hit.val;
  const val = SEA_IDS.map((id, ix) => {
    const pts = state.companies.map((c) => ((c.bankrupt && !ghostPts(c)) || !c.seaPts ? 0 : c.seaPts.reduce((a, row) => a + (row[ix] || 0), 0)));
    const total = pts.reduce((a, x) => a + x, 0);
    const top = liveTop(state, pts);
    return { ix, pts, total, ruler: top >= 0 && total >= SEA_RULE.floor && pts[top] * 2 > total ? top : null };
  });
  cache.set(state, { key, val });
  return val;
}
export const seaShare = (row, id) => (row.total > 0 ? row.pts[id] / row.total : 0);
// Régions tenues par une compagnie (maîtres relus chaque jour, seasDaily).
export const seaHeld = (state, id) => (state.seaRulers || []).filter((r) => r === id).length;

// Chaque jour : nouveau paquet au besoin, puis les maîtres relus ; une région qui change de main va aux nouvelles, et
// le joueur qui en gagne ou en perd une reçoit une note.
export function seasDaily(state, notes) {
  rollSeas(state);
  const rulers = (state.seaRulers ??= SEA_IDS.map(() => null));
  // Victoire désactivée ou déjà remportée (sim/victory.js victoryOn) : les maîtres suivent, sans nouvelles ni notes.
  const told = !state.victoryClaimed && (state.settings.victories?.domination ?? true) && state.companies.length > 1;
  for (const row of seaShares(state)) {
    const was = rulers[row.ix] ?? null, is = row.ruler;
    if (was === is) continue;
    rulers[row.ix] = is;
    if (!told) continue;
    const R = regionAt(row.ix), who = is != null ? state.companies[is] : null, old = was != null ? state.companies[was] : null;
    if (who) news(state, `${R.name} : ${who.name} en devient le maître (${pctOf(seaShare(row, is))} des points sur douze mois).`, { company: is, kind: 'fleet' });
    else if (old) news(state, `${R.name} : ${old.name} n'en est plus le maître.`, { company: was, kind: 'fleet' });
    if (who?.human) notes.push({ kind: 'sea', company: is, gain: true, text: `${R.name} : la région est à vous (${seaHeld(state, is)} régions tenues).` });
    if (old?.human && !old.bankrupt) notes.push({ kind: 'sea', company: was, gain: false, text: who
      ? `${R.name} : ${who.name} vous prend la région (${seaHeld(state, was)} régions tenues).`
      : `${R.name} : la région n'est plus à vous (${seaHeld(state, was)} régions tenues).` });
  }
}

// Ce qui vient prendre une région (règle n° 1 ; choix du propriétaire 2026-12-16 : « the only valuable info for humans :
// a potential ship coming for the steal ») : les voyages payés en cours (en mer, ou un contrat qu'on décharge), partis la
// cale à moitié pleine au moins, marqueront à la livraison dans leur région de chargement et dans celle de livraison.
// Pour chaque région que tient `id` où un concurrent en a, ses navires (date d'arrivée estimée) et, à points d'aujourd'hui,
// le jour où elle lui échapperait (lost : { at, by } ; by = null si elle n'est plus à personne). Ce calcul ne retire pas
// les vieux paquets qui sortiront des douze mois d'ici là : il ne dit que ce que les navires apportent.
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
  if (!regionsOn(state)) return [];
  const S = seaShares(state), rulers = state.seaRulers || [];
  const mine = new Set(S.filter((r) => rulers[r.ix] === id).map((r) => r.ix));
  if (!mine.size) return [];
  const evs = new Map(); // région → voyages qui y marqueront
  for (const s of state.ships) {
    const co = state.companies[s.owner];
    if (!co || co.bankrupt) continue;
    const at = pendingAt(state, ctx, s);
    if (at == null) continue;
    const tr = lastTrip(state, s), pts = seaPoints(s.type);
    for (const ix of new Set([regionOf(tr.from), regionOf(tr.to)])) {
      if (!mine.has(ix)) continue;
      if (!evs.has(ix)) evs.set(ix, []);
      evs.get(ix).push({ ship: s, co: s.owner, to: tr.to, pts, at });
    }
  }
  const out = [];
  for (const [ix, list] of evs) {
    const rivals = list.filter((e) => e.co !== id).sort((a, b) => a.at - b.at);
    if (!rivals.length) continue;
    const row = S[ix], pts = row.pts.slice();
    let total = row.total, lost = null;
    for (const e of [...list].sort((a, b) => a.at - b.at)) {
      pts[e.co] += e.pts;
      total += e.pts;
      if (pts[id] * 2 > total) continue;
      const top = liveTop(state, pts);
      lost = { at: e.at, by: top >= 0 && pts[top] * 2 > total ? top : null };
      break;
    }
    out.push({ ix, rivals, lost, gain: rivals.reduce((a, e) => a + e.pts, 0) });
  }
  return out;
}

// Ancienne sauvegarde (avant la version 0.046) : les points des voyages encore dans le suivi des navires (les vingt
// derniers de chacun) sur les douze derniers mois, pour que les régions aient déjà leurs maîtres au chargement.
export function seasFromTrips(state) {
  state.seaBlock = blockOf(state.t);
  state.seaN = 0;
  for (const c of state.companies) c.seaPts = emptySeaPts();
  for (const s of state.ships) {
    const c = state.companies[s.owner];
    for (const tr of s.st?.trips || []) {
      if (!c || tr.d1 == null || tr.rev == null || !SEA_RULE.kinds.includes(tr.kind) || (tr.fill ?? 0) < SEA_RULE.fill) continue;
      const b = blockOf(tr.d1);
      if (b > state.seaBlock || state.seaBlock - b >= SEA_RULE.blocks) continue;
      const row = c.seaPts[b % SEA_RULE.blocks], pts = seaPoints(s.type), x = regionOf(tr.from), y = regionOf(tr.to);
      if (x >= 0) row[x] += pts;
      if (y >= 0 && y !== x) row[y] += pts;
    }
  }
  state.seaRulers = seaShares(state).map((row) => row.ruler);
}
