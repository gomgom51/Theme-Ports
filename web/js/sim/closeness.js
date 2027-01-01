// La route vers chaque victoire : quelle part en est faite. Une seule échelle, pour le joueur (anneaux des médailles,
// alertes à 75 et 90 %, page de chaque victoire, conseillers, juge du cap) et pour les cerveaux de l'ordinateur.
// Choix du propriétaire 2026-12-20 : « the % has to rise when you are getting closer from achieving different parts that
// lead you to achieve the victory », puis 2026-12-22 (carte « New scale ») : des points fixes par part (ROAD), sans le
// rythme des douze derniers mois ni celui des autres compagnies. L'échelle d'avant (la route faite sur elle plus le temps
// restant au rythme de la compagnie) disait « jamais » 150 fois sur 160, baissait sans rien perdre et tombait de 98 à 50 %
// quand un compte à rebours se mettait en pause (docs/mechanics/15).
//  - de 0 à ROAD.ready (75) points : tout préparer ;
//  - les ROAD.last (25) derniers : la dernière ligne droite, le compte à rebours de six mois, ou, pour « Seul maître à
//    bord », le dernier concurrent, déjà distancé (de quoi le payer, puis l'offre ou la créance en cours).
// L'alerte à 75 % veut donc dire « tout est prêt », et le % ne baisse que si la compagnie perd vraiment quelque chose. Il
// dit ce qui reste à faire, pas quand : la dernière ligne droite a duré de trois mois à cinq ans dans les parties relevées,
// les autres la défendent.
import { HOURS_PER_DAY } from './util.js';
import { assetWorth, levelOf, infamyTotal, activeCompanies, netCash } from './core.js';
import { OFFICE_TIERS } from '../data/offices.js';
import { PORTS } from '../data/ports.js';
import { VICTORY, VICTORY_KINDS, victoryOn, dominationRivals, shadowLead, shadowReady, shadowFrozen, legendFrozen, repLow, setRoad } from './victory.js';
import { TAKEOVER, OFFERS, alone, canTakeover, mayBuy, sizeRatio, takeoverOdds, takeoverPrice, takeoverFee, chestOf, pendingBid, breakOf, breakerOf, overLimit, reprieveOf, bidWaitOf } from './takeover.js';
import { RECORDS, RECORD_IDS, recordHolder, recordWeight, legendCount, duelOf, BADGES, DEEDS, DEED_IDS, EVIL, EVIL_IDS, hon, deedCount } from './honours.js';
import { DARK_FLAGS, MAFIA, starIn, ladderOf, rungs, familyIn } from './mafia.js';
import { darkPorts } from './gangstars.js';
import { BLACKLIST } from './shadow.js';
import { orderOf, ORDER } from './order.js';
import { buysLeft } from './pact.js';
import { STUNTS, stuntsLeft } from './stunts.js';

const D = HOURS_PER_DAY, MONTH = (365 / 12) * D;
const clamp01 = (v) => Math.max(0, Math.min(1, v || 0));

// Les points de chaque part (choix du propriétaire 2026-12-22, docs/mechanics/15). La réputation suit les temps des cinq
// gagnantes relevées ; les autres chemins, trop peu gagnés pour être mesurés, sont une estimation.
export const ROAD = {
  last: 25,                                     // la dernière ligne droite, sur chaque chemin (le reste, 75 : tout préparer)
  level: 10,                                    // le niveau de bureau demandé (réputation, seul maître)
  reputation: { deed: 9, rep: 20, from: 50 },   // chaque haut fait (cinq) ; la réputation, de `from` à 100
  legend: { place: 15, chase: 10, proof: 5, stunt: 4 }, // une des cinq places de record : tenue ; au plus, tant qu'elle ne l'est pas ;
                                                // ce que perd un record contesté tant que sa preuve n'est pas refaite ;
                                                // chacun des trois exploits (sim/stunts.js), pris sur la dernière ligne droite
  shadow: { list: 10, star: 10, order: 25 },    // la liste noire ; ✮4 dans chaque pays ; l'ordre des mers, une fois sur la liste
  domination: { rivals: 65, size: 0.4, cash: 0.2, never: 0.6, pay: 15, offer: 10 },
  // Seul maître : `rivals` points partagés entre les concurrents. Un concurrent sorti vaut sa part ; debout, `size` de sa
  // part quand il est distancé, `cash` pour de quoi payer le prochain seulement (l'argent ne se compte qu'une fois) ; le
  // dernier, toute sa part quand il est distancé. never : au plus, pour celui dont les actionnaires ne vendraient jamais.
  // pay, offer : la dernière ligne droite, de quoi payer le dernier, puis son vote (ou son échéance) qui approche.
};
const CASH_LOG = 2; // relevés mensuels de trésorerie gardés (company.closeLog) : avec aujourd'hui, une moyenne sur trois mois

// ---------- Les parts ----------
// Une part : ce qui en est fait (frac, 0 à 1) et ce qu'elle vaut (pts, sur 100).
const part = (key, id, frac, pts) => ({ key, id, frac: clamp01(frac), pts });
const total = (parts) => Math.round(parts.reduce((a, p) => a + p.frac * p.pts, 0) * 1e6) / 1e8; // arrondi : tout prêt fait 0,75 juste, l'alerte part

// Missions faites pour un gang, de ✮1 (0) à ✮4 (MISSIONS) : celles des étoiles franchies, plus celles de l'étoile en cours.
const BASE = (() => { const b = { 1: 0 }; for (let lv = 1; MAFIA.ladder[lv]; lv++) b[lv + 1] = b[lv] + rungs(lv); return b; })();
const MISSIONS = BASE[4];
export function missionsIn(c, flag) {
  let best = BASE[Math.max(1, Math.min(4, starIn(c, flag)))] ?? 0; // le port de l'ombre part de son étoile
  for (const p of Object.keys(c.mafia || {})) {
    if (PORTS[p]?.flag !== flag) continue;
    const L = ladderOf(c, p), cur = L.need ? (rungs(L.lv) * L.done) / L.size : 0; // une étoile prise par un rival : deux missions valent toute l'échelle
    best = Math.max(best, (BASE[L.lv] ?? MISSIONS) + cur);
  }
  return best;
}
// Ce qui reste jusqu'à ✮4 dans un pays, sorte par sorte ({ port, left: { parcel, favour, dark, any }, n }), par la ville où il en reste le
// moins ; n : 0 à ✮4 (page de la flotte fantôme : « where's the count per country of what's still needed? », propriétaire 2027-01-01).
export const missionsLeft = (company, flag) => darkPorts().filter((p) => PORTS[p].flag === flag).map((port) => {
  const L = ladderOf(company, port), left = {};
  for (const [k, n] of Object.entries(L.need || {})) left[k] = Math.max(0, n - (L.have[k] || 0));
  for (let lv = L.lv + 1; lv < 4; lv++) for (const [k, n] of Object.entries(MAFIA.ladder[lv])) left[k] = (left[k] || 0) + n;
  return { port, left, n: Object.values(left).reduce((a, n) => a + n, 0) };
}).sort((a, b) => a.n - b.n)[0];
// Le niveau de bureau `want` (index) : les actifs vers son seuil, depuis la valeur de départ de la compagnie, en
// croissance (doubler de 5 à 10 M$ prend autant que de 50 à 100 M$).
const lg = (x) => Math.log(Math.max(TAKEOVER.minWorth, x));
// more : des actifs de plus (un prix du Trident, sim/trident/aims.js).
export function levelPart(state, c, want, more = 0) {
  const need = OFFICE_TIERS[want].min, from = lg(Math.min(c.history?.[0]?.nw ?? TAKEOVER.minWorth, need / 2));
  return part('level', null, levelOf(c) >= want ? 1 : (lg(assetWorth(state, c.id) + more) - from) / (lg(need) - from), ROAD.level);
}
// Le compte à rebours d'un chemin : les jours tenus. Il attend sans repartir de zéro (wait) tant que le cap moral est sous 75
// pour « La plus respectée » (repLow), qu'un doute semé tient la réputation sous 100, qu'une enquête vise un record qu'il lui faut, ou qu'une étoile tombée n'est pas regagnée
// (sim/victory.js, QG stratégique). left : les jours qui restent, null s'il ne court pas.
function holdPart(state, c, kind, pts = ROAD.last) {
  const days = { reputation: VICTORY.repHoldDays, legend: VICTORY.legendHoldDays, shadow: VICTORY.shadowHoldDays }[kind];
  const H = kind === 'reputation' ? c.repHold : kind === 'legend' ? c.legendHold : shadowReady(c) || (c.blacklisted && shadowFrozen(c)) ? state.shadowHold : null;
  const wait = !!H && (kind === 'reputation' ? !!c.doubt || repLow(state) : kind === 'legend' ? legendFrozen(state, c) : shadowFrozen(c));
  const held = H ? Math.min(days, (state.t - H.since) / D) : 0;
  return { ...part('hold', null, held / days, pts), left: H && !wait ? days - held : null };
}

// ---------- Chaque chemin ----------
// Un record pour une compagnie, de 0 à 1 (les règles : sim/honours.js checkRecords) : tenu ; libre (sa valeur vers le
// seuil) ; un record de taille tenu par un autre (faire plus que lui : sa valeur vers celle du détenteur plus un). Une
// collection (binary) tenue par un autre ne se prend plus : 0 ; son détenteur disparu (faillite, rachat), elle est libre
// de nouveau, à son seuil. Un record qui se compte d'abord autrement que sa valeur (progress : « Tout l'avenir à bord »,
// six marchandises d'avenir avant le tonnage, PR 309) : sa propre jauge sous le seuil. Lu aussi par les cerveaux qui
// choisissent le record à prendre ou à reprendre (sim/brains/legend.js, sim/brains/counter.js).
export function recordReach(state, id, c, set = RECORDS) { // set : EVIL pour un méfait (mêmes règles, page de la flotte fantôme)
  const R = set[id], h = recordHolder(state, id, set === EVIL ? 'evil' : 'record');
  if (h?.holder === c.id) return 1;
  const o = h ? state.companies[h.holder] : null, v = R.value(state, c); // les voyages pour de vrai et les navires gardés (X1)
  if (R.binary && o && !o.bankrupt) return 0;
  if (R.progress && v < R.min()) return clamp01(R.progress(state, c).frac) / (h && !R.binary ? 2 : 1);
  return clamp01(v / Math.max(1e-9, R.min(), h && !R.binary ? h.value + 1 : 0));
}
// « Compagnie légendaire » : cinq places de record, puis le compte à rebours. Les plus avancés d'abord ; « Toutes les
// escales » et « Tout l'avenir à bord » en tiennent deux (recordWeight). Pas tenu, un record vaut au plus ROAD.legend.chase.
// Tenu mais contesté (une enquête ouverte ou un record rouvert, sim/proofs.js), il perd ROAD.legend.proof points, rendus à mesure que la preuve
// se refait (choix du propriétaire 2026-12-22 : le compte à rebours l'attend, tout n'est donc pas prêt). Les records sans
// enquête remplissent les cinq places d'abord : à cinq places sûres, l'enquête n'arrête plus rien (legendFrozen). Un record rouvert,
// et celui mis en gage contre lui (sim/reopen.js), se lisent comme un record contesté.
// Deux hauts faits ou méfaits en tiennent une aussi (BADGES) : les plus avancés, deux par deux ; un méfait tenu par un autre se
// mesure à ce qu'il a fait.
function badgeRows(state, c) {
  const deeds = DEED_IDS.map((id) => (hon(c).deeds?.[id] ? 1 : Math.min(0.99, clamp01(DEEDS[id].progress(state, c).frac))));
  const evil = EVIL_IDS.map((id) => { const h = recordHolder(state, id, 'evil'); return h?.holder === c.id ? 1 : Math.min(0.99, clamp01(EVIL[id].value(state, c) / Math.max(1e-9, EVIL[id].min(), h ? h.value + 1 : 0))); });
  const all = [...deeds, ...evil].sort((a, b) => b - a), R = ROAD.legend;
  return Array.from({ length: BADGES.places }, (_, i) => {
    const near = all.slice(i * BADGES.per, (i + 1) * BADGES.per), f = near.reduce((a, v) => a + v, 0) / BADGES.per;
    return { ...part('record', 'badges', f >= 1 ? 1 : (f * R.chase) / R.place, R.place), open: false };
  });
}
let proofOf = () => null; // (state, c, id) → { have, need } : posé par sim/warroom.js, que ce module n'importe pas
export const setProof = (fn) => { proofOf = fn; };
function legendRoad(state, c) {
  const R = ROAD.legend, places = RECORD_IDS.flatMap((id) => {
    const n = recordWeight(id), mine = recordHolder(state, id)?.holder === c.id, k = mine && c.contests?.[id], duel = mine && duelOf(state, id), open = !!duel || (!!k && !k.done);
    const p = open ? proofOf(state, c, duel?.record ?? id) : null, proved = p?.need ? clamp01(p.have / p.need) : 0;
    const pts = mine ? R.place - (open ? (R.proof / n) * (1 - proved) : 0) : recordReach(state, id, c) * R.chase;
    return Array(n).fill({ ...part('record', id, pts / R.place, R.place), open });
  }).concat(badgeRows(state, c)).sort((a, b) => b.frac - a.frac || b.open - a.open).slice(0, VICTORY.legendRecords);
  // La dernière ligne droite : les six mois, et les trois exploits, comptés une fois faits (la photo ou les six mers montent et descendent
  // chaque jour avec les navires : le % ne baisse que si la compagnie perd vraiment quelque chose). Tant qu'il en reste un,
  // la fin du compte à rebours ne suffit pas : pas de date (eta).
  const hold = holdPart(state, c, 'legend', ROAD.last - STUNTS.drawn * R.stunt);
  const parts = [...places, hold, ...(c.stunts?.list || []).map((k) => part('stunt', k, c.stunts.done[k] != null ? 1 : 0, R.stunt))];
  return { frac: total(parts), eta: !stuntsLeft(c) ? hold.left : null, parts, held: legendCount(state, c) };
}
// « La plus respectée » : le niveau, les cinq hauts faits les plus avancés, la réputation vers 100 (faite tant que la tenue
// court à 100, soutien du conseil compris), puis le compte à rebours.
function repRoad(state, c) {
  const R = ROAD.reputation, H = hon(c), hold = holdPart(state, c, 'reputation');
  const deeds = DEED_IDS.map((id) => part('deed', id, H.deeds?.[id] ? 1 : DEEDS[id].progress(state, c).frac, R.deed))
    .sort((a, b) => b.frac - a.frac).slice(0, VICTORY.repDeeds);
  const at100 = !!c.repHold && !c.doubt && c.repHold.below == null;
  const parts = [levelPart(state, c, VICTORY.repLevel), ...deeds, part('rep', null, at100 ? 1 : ((c.reputation ?? R.from) - R.from) / (100 - R.from), R.rep), hold];
  return { frac: total(parts), eta: hold.left, parts, done: deedCount(c) };
}
// « La flotte fantôme » : l'infamie vers la liste noire, les missions vers ✮4 dans chaque pays, l'ordre des mers vers sa
// ligne (la jauge du monde : elle ne compte que pour une compagnie de la liste noire), puis le compte à rebours. Une autre
// compagnie en lice qui tire plus fort sur la jauge gagnerait à sa place : ses jours comptent à la mesure de sa traction.
function shadowRoad(state, c) {
  const R = ROAD.shadow, hold = holdPart(state, c, 'shadow'), lead = hold.frac > 0 ? shadowLead(state, c).frac : 1;
  const parts = [part('list', null, c.blacklisted ? 1 : infamyTotal(c) / BLACKLIST.infamy, R.list),
    ...DARK_FLAGS.map((f) => part('stars', f, starIn(c, f) >= 4 ? 1 : missionsIn(c, f) / MISSIONS, R.star)),
    part('order', null, (ORDER.rest - orderOf(state)) / (ORDER.rest - VICTORY.shadowOrder), c.blacklisted ? R.order : 0),
    { ...hold, frac: hold.frac * clamp01(lead) }];
  return { frac: total(parts), eta: lead < 1 ? null : hold.left, parts, family: familyIn(c).length };
}

// « Seul maître à bord » (racheter ou briser, sim/takeover.js). La taille face à un concurrent et la trésorerie se lisent
// sur trois mois : elles montent et descendent avec les navires achetés et les cargaisons (test de justesse du 2026-12-20).
// La trésorerie : aujourd'hui et les deux derniers relevés du mois. La taille : aujourd'hui et les relevés hebdomadaires
// des deux compagnies.
function steadyCash(state, c) {
  const L = (c.closeLog || []).slice(-CASH_LOG).map((e) => e.v?.cash).filter((x) => x != null);
  return (netCash(state, c) + L.reduce((a, x) => a + x, 0)) / (1 + L.length) + chestOf(c); // le trésor de guerre (sim/chest.js) est là pour ça
}
function steadyRatio(state, c, r) {
  const since = state.t - 3 * MONTH, w = (x) => Math.max(TAKEOVER.minWorth, x);
  const theirs = new Map((r.history || []).filter((e) => e.t > since).map((e) => [e.t, e.nw]));
  const xs = (c.history || []).filter((e) => e.t > since && theirs.has(e.t)).map((e) => w(e.nw + chestOf(c)) / w(theirs.get(e.t)));
  return (sizeRatio(state, alone(c), r) + xs.reduce((a, x) => a + x, 0)) / (1 + xs.length);
}
// Un concurrent debout : own (l'offre ou la créance de la compagnie sur lui, en cours), never (ses actionnaires
// refuseraient même la plus forte offre, et il ne se brise pas aujourd'hui), size (1 : distancé de TAKEOVER.size),
// pay (de quoi payer : le prix de l'offre la plus basse qui donne une chance sur deux, sinon de la plus haute, et les frais).
function rivalOf(state, c, r) {
  const bid = pendingBid(state, r.id), claim = breakOf(state, r.id), own = bid?.by === c.id ? bid : claim?.by === c.id ? claim : null;
  // Les chances sans « Barrer ses rachats » (QG stratégique) : la barre ne pèse que sur le prochain vote.
  const odds = (x) => { const o = takeoverOdds(state, c, r, x); return o.raw - (o.parts.find((y) => y.key === 'barred')?.v || 0); };
  const never = !own && odds(TAKEOVER.offerMax) <= 0 && !(overLimit(state, r) && breakerOf(state, r)?.c === c);
  const price = takeoverPrice(state, r, c, OFFERS.find((x) => odds(x) >= TAKEOVER.aiOdds) ?? TAKEOVER.offerMax) + takeoverFee(state, r);
  const ratio = Math.max(0.01, steadyRatio(state, c, r)), size = own ? 1 : clamp01(Math.log(ratio) / Math.log(TAKEOVER.size));
  return { r, own, never, price, ratio, size, reach: never ? Math.min(size, ROAD.domination.never) : size, pay: own ? 1 : clamp01(steadyCash(state, c) / price) };
}
// Ce qui retient la compagnie, pour la phrase de la page : { why, id (le concurrent), ratio, until }.
function stuckOn(state, c, level, x) {
  const id = x.r.id, wait = Math.max(reprieveOf(state, x.r)?.until ?? 0, bidWaitOf(state, c, id) ?? 0);
  if (x.own) return { why: x.own === breakOf(state, id) ? 'claim' : 'offer', id, until: x.own.until };
  if (level.frac < 1) return { why: 'level' };
  if (x.never) return { why: 'never', id };
  if (c.investors && canTakeover(state, c.id, id).ok) return { why: 'ready', id }; // avec ses investisseurs, le temps qu'ils restent (sim/investors.js)
  if (x.size < 1) return { why: 'size', id, ratio: x.ratio };
  if (buysLeft(c) <= 0) return { why: 'board', id };
  if (wait > state.t) return { why: 'wait', id, until: wait };
  return { why: x.pay < 1 ? 'cash' : 'ready', id };
}
function dominationRoad(state, c) {
  const P = ROAD.domination, V = dominationRivals(state, c), level = levelPart(state, c, TAKEOVER.minLevel);
  const base = { eta: null, held: V.out, left: V.left.length, level: level.frac };
  // Qui ne peut ni racheter ni briser (sim/takeover.js mayBuy) n'a pas de route : 0. Sur la liste noire ; ou une compagnie
  // de l'ordinateur qui n'est pas conquérante et ne le deviendra pas (un dirigeant peut changer de plan, sim/leaders.js, et
  // devenir conquérant : il garde sa route, que lit son changement de cap).
  const out = c.blacklisted ? 'list' : !mayBuy(c) && !c.ai?.leader ? 'pacifist' : null;
  if (!V.counted.length || out) return { ...base, frac: 0, parts: [level], stuck: out ? { why: out } : null };
  // Du prochain (celui déjà visé par son offre, puis le plus distancé, puis le moins cher) au dernier.
  const line = V.left.map((r) => rivalOf(state, c, r)).sort((a, b) => !!b.own - !!a.own || b.reach - a.reach || a.price - b.price);
  const share = P.rivals / V.counted.length, end = line.length - 1;
  const parts = [level, ...V.counted.filter((r) => r.bankrupt).map((r) => part('rival', r.id, 1, share)),
    ...line.map((x, i) => part('rival', x.r.id, i === end ? x.reach : P.size * x.reach + (i === 0 ? P.cash * x.pay * x.reach : 0), share))];
  // La dernière ligne droite : un seul concurrent, distancé (sur trois mois), le niveau atteint.
  const x = line[0], own = x?.own;
  if (line.length === 1 && level.frac >= 1 && x.reach >= 1) {
    parts.push(part('pay', x.r.id, x.pay, P.pay), part('offer', x.r.id, own ? (state.t - own.t) / Math.max(1, own.until - own.t) : 0, P.offer));
  }
  return { ...base, frac: line.length ? total(parts) : 1, parts, stuck: x ? stuckOn(state, c, level, x) : null };
}

const ROADS = { domination: dominationRoad, reputation: repRoad, legend: legendRoad, shadow: shadowRoad };
// La route d'une compagnie vers une victoire, que le chemin soit ouvert ou non (la page d'une victoire déjà remportée la
// montre encore) : { kind, frac, eta (jours avant la fin de son compte à rebours s'il court, sinon null), parts: [{ key,
// id, frac, pts }], … le détail de chaque chemin }. null : compagnie en faillite. Un calcul par jour de jeu (les médailles,
// les conseillers et les cerveaux la lisent chacun).
const memos = new WeakMap();
function road(state, c, kind) {
  if (!c || c.bankrupt || !ROADS[kind]) return null;
  const day = Math.floor(state.t / D), key = `${c.id}:${kind}`;
  let M = memos.get(state);
  if (!M || M.day !== day) memos.set(state, M = { day, roads: new Map() });
  if (!M.roads.has(key)) M.roads.set(key, { kind, ...ROADS[kind](state, c) });
  return M.roads.get(key);
}
setRoad(road); // victory.js (victoryProgress) en tire son %, sans importer ce module (il lit les règles d'ici)
// Proche de quoi, et pourquoi. null : chemin fermé dans cette partie (ou compagnie en faillite).
export const closeness = (state, c, kind) => (victoryOn(state, kind) ? road(state, c, kind) : null);

// Chaque compagnie à son chemin le plus proche ({ c, kind, frac, info }), de la plus proche à la moins proche. Un calcul par
// jour de jeu (les cerveaux le lisent chacun).
const fronts = new WeakMap();
function raceOf(state) {
  const day = Math.floor(state.t / D), hit = fronts.get(state);
  if (hit?.day === day) return hit.rows;
  const rows = [];
  for (const c of activeCompanies(state)) {
    let top = null;
    for (const kind of VICTORY_KINDS) {
      const info = closeness(state, c, kind);
      if (info && (!top || info.frac > top.frac)) top = { c, kind, frac: info.frac, info };
    }
    if (top) rows.push(top);
  }
  rows.sort((x, y) => y.frac - x.frac);
  fronts.set(state, { day, rows });
  return rows;
}

// Qui menace une compagnie (choix du propriétaire, 2026-12-18 : « regarder qui commence à gagner ») : la concurrente la
// plus proche d'une victoire, quand elle en est à LEAD_RULE.front au moins, avec LEAD_RULE.ahead d'avance sur la
// compagnie qui regarde (son chemin le plus proche). Les cerveaux la contrent (sim/brains/counter.js) ; le conseiller la
// nomme (sim/advisors.js). D'abord « d'avance sur toutes les autres » : aux premières parties d'essai, deux compagnies
// au coude à coude (l'ombre et le maître des mers) ne laissaient jamais personne 15 points devant, et personne ne contrait.
export const LEAD_RULE = { front: 0.5, ahead: 0.15 };
export function threatTo(state, c) {
  const rows = raceOf(state), mine = rows.find((r) => r.c.id === c.id)?.frac ?? 0, top = rows.find((r) => r.c.id !== c.id);
  return top && top.frac >= LEAD_RULE.front && top.frac - mine >= LEAD_RULE.ahead ? { ...top, mine } : null;
}

// Le 1er du mois : la trésorerie nette de chaque compagnie, les CASH_LOG derniers relevés gardés (steadyCash).
export function closenessMonthly(state) {
  for (const c of activeCompanies(state)) {
    (c.closeLog ??= []).push({ t: state.t, v: { cash: Math.round(netCash(state, c)) } });
    c.closeLog.splice(0, c.closeLog.length - CASH_LOG);
  }
}
