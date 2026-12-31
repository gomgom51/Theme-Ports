// L'ordre des mers (choix du propriétaire, 2026-12-08 : « shadow companies should reach a level where some dark jobs
// actually could impact other players… some influence of the "order" could be lost… players succeeding at reputation
// should have another impact on the game »). Une jauge pour le monde entier, de 0 (mers sans loi) à 100 (mers bien
// tenues), qui part de 60 = les règles d'aujourd'hui et revient seule vers son point neutre (60 lui aussi, tant qu'aucun acte
// majeur ne l'a déplacé : ORDER.neutral). Une règle à apprendre : les affaires de l'ombre l'usent, les
// bonnes actions la remontent, les nouvelles du monde la bousculent un peu en Équilibre (ORDER.world), et six règles de
// la mer glissent avec elle, pour tout le monde.
// Règle n° 1 : ce qui se tire en route se tire à la valeur du jour du départ (`voyage.seaOrder`), ce qui est pris à bord
// garde la valeur du jour où on l'a pris (`customsK` d'un colis ou d'une cargaison noire) ; ce qui se paie au jour
// le jour (l'assurance) suit la valeur du jour ; les offres du jour (contrats premium) suivent celle du jour.
// Ce module ne lit que l'état et les données (aucun import de la simulation, sauf perks.js qui ne lit que l'état) : chaque règle l'appelle là où elle se calcule, pour que
// l'écran et le tirage donnent le même chiffre, au joueur comme à ses concurrents. L'apparence de la jauge est ailleurs
// (interface) : elle lit orderOf, orderRules et orderMonth.
import { USEFUL_GOODS, OIL_GOODS } from '../data/goods.js';
import { clamp } from './util.js';
import { disorderK } from './perks.js'; // (perks.js ne lit que l'état, comme ce module)

export const ORDER = {
  rest: 60,     // valeur de départ, et milieu des règles qui glissent (slides) : les règles d'aujourd'hui
  drift: 1,     // points par mois vers le point neutre (restOf), tout seul, de près comme de loin
  // Le point neutre (choix du propriétaire 2026-12-29, « The world remembers ») : il part de rest, et cinq actes majeurs le
  // déplacent de step points, du côté où ils poussent la jauge, pour de bon (il ne revient pas tout seul), toujours entre min et
  // max : en Équilibre, assez bas pour que La plus respectée ait encore deux opérations de la marine à mener pour ses 75.
  neutral: { step: 5, min: 45, max: 65, by: ['council', 'navy', 'supply', 'bigjob', 'trident'], keep: 6 }, // keep : les derniers, gardés pour l'écran
  pullMonths: 12, // traction d'une compagnie (victoire « La flotte fantôme ») : ce qu'elle a fait descendre la jauge sur 12 mois
  // Poids qui monte avec la répétition (choix du propriétaire 2026-12-09 : « minimal la première fois, de plus en plus
  // quand ça se répète ») : une affaire de l'ombre pèse × (affaires livrées sur pullMonths mois) / ramp, plein poids dès
  // ramp ; un colis compte rampParcel d'affaire. Mois sur la liste, méfaits et grosse affaire gardent leur poids.
  ramp: 12, rampParcel: 0.25,
  renown: 90,   // réputation à partir de laquelle une compagnie remonte l'ordre chaque mois, même au-dessus de 60
  // Sous 60 (rest, où que soit le point neutre), chaque compagnie hors de la liste noire le remonte chaque mois selon sa réputation (choix du propriétaire
  // 2026-12-25 : « let respect players weight more on the game (even players not focusing on respect victory). I would rather
  // make the compass move more towards order than making the shadow swing less ») : rien à from, max point à 100, en ligne
  // droite, sans jamais dépasser 60.
  lift: { from: 50, max: 1 },
  // Ce qui la fait bouger (points).
  moves: {
    dark: -1.5,      // une affaire de l'ombre livrée
    parcel: -0.2,    // un colis discret livré
    evil: -5,        // un méfait signé ou ravi
    blacklist: -0.5, // un mois sur la liste noire, par compagnie
    // Commerce gris (choix du propriétaire 2026-12-18 : « making papers, and getting the embargo stamp should influence the
    // order gauge (except when you are black listed)… just make it flat ») : plein poids dès la première fois, sim/shady.js.
    stamp: -0.5,     // un navire prend le tampon de l'embargo (déjà marqué : rien)
    papers: -1,      // des papiers réécrits
    viktor: -1,      // un marin cédé à l'équipage de Viktor Grom (sim/viktorcall.js ; choix du propriétaire 2026-12-31 : « you basically give away someone to the shadow staffing »)
    aid: 1,          // une aide d'urgence livrée à temps
    denounce: 1,     // un chargeur malhonnête dénoncé (moitié moins à chaque nouvelle fois dans l'année : sim/clients.js DENOUNCE_WEAR)
    deed: 5,         // un haut fait gagné
    caught: 3,       // une affaire de l'ombre saisie par la douane (et autant de moins sur la traction du transporteur)
    fireship: -8,    // un brûlot fait annuler le défilé du salon naval (sim/boatshow.js)
    foiled: 3,       // un brûlot intercepté avant le défilé
    renown: 0.5,     // un mois à réputation 90 ou plus, par compagnie (à 60 et au-dessus ; dessous : lift)
  },
  // Ce que la « Loi du silence » étouffe (sim/family.js, choix du propriétaire 2026-12-31 : personne n'apprend plus le bien que font les
  // compagnies) : ces causes ne remontent plus la jauge, pour personne, tant qu'elle court. La marine, le conseil, les prises de
  // la douane, un contact tombé, les nouvelles du monde et le retour au point neutre passent toujours.
  hush: ['deed', 'aid', 'denounce', 'renown'],
  // Les nouvelles du monde (choix du propriétaire 2026-12-15 : « if there's no Shadow player or no respect player, it's
  // just sitting there… influenced by the random events that seem to impact the world order, shortages, pirates ») : un
  // événement mondial (sim/events.js) pousse la jauge de step points, -1 vers l'ombre (un coup dur), 1 vers l'ordre (une
  // embellie), seulement en Équilibre et sans jamais l'en faire sortir : les paliers restent l'affaire des compagnies
  // (trait argent, levée des sanctions, conseil d'urgence, pirates qui se réveillent). Les autres événements ne la bougent
  // pas. { variant, d } : seulement pour cette variante de l'événement (Suez fermé par des tensions, pas par un accident).
  world: {
    step: 3,
    events: {
      pirates: -1, secheresse: -1, recession: -1, crise_raffinage: -1, raffinerie: -1, petrole_hausse: -1,
      suez_ferme: { variant: 'tension', d: -1 },
      recolte_record: 1, reprise: 1, chine_relance: 1, boom_conteneurs: 1, petrole_baisse: 1,
      maree_noire: 1, // la marée noire d'un pétrolier étranger : les contrôles se durcissent
    },
  },
  // Paliers annoncés à tous : en descendant (40, 25), en montant (75, 90).
  low: [40, 25], high: [75, 90],
  // Ce qui glisse : valeur à 0 (Sans loi), à 60 (aujourd'hui), à 100 (Sous contrôle), en ligne droite entre les points.
  slides: {
    sanction: [0.1, 0.35, 0.55], // part des escales où un port qui applique l'embargo met à l'amende un navire marqué
    customs: [0.5, 1, 1.4],      // × les chances que la douane trouve un colis ou une cargaison noire
    inspect: [0.6, 1, 1.4],      // × les inspections des navires usés
    pirates: [2, 1, 1],          // × les attaques de pirates (plus de baisse au-dessus de 60 : choix du propriétaire 2026-12-09)
    insurance: [1.3, 1, 0.85],   // × la prime d'assurance
    premium: [0.7, 1, 1.3],      // × les contrats premium proposés (confiance exigée PREMIUM_REP ou plus)
  },
  // Les missions spéciales (choix du propriétaire 2026-12-22, « Open special jobs » ; sim/seajobs.js) : hors de l'Équilibre, la
  // jauge ouvre à tout le monde des contrats qui paient plus, contre un risque dit d'avance. Elles la lisent, jamais ne la bougent.
  jobs: {
    convoy: { pay: 1.5, odds: 1 / 3 }, // sous low[0], convoi de danger : × le fret d'habitude, chance d'être attaqué pendant le voyage
    state: { pay: 1.3 },               // au-dessus de high[0], cargaison d'État : × le fret d'habitude, inspection certaine à l'arrivée
    every: { 1: [45, 75], 2: [22, 38] }, // jours entre deux missions : premier palier (Eaux troubles, Surveillées), dernier (Sans loi, Sous contrôle)
    first: [5, 15],   // jours avant la première quand la jauge sort de l'Équilibre
    open: [20, 30],   // jours pour venir la prendre
    minNm: 150,       // convoi : milles au moins dans les eaux des pirates
    client: 70,       // fiabilité du chargeur, au moins : le risque est celui de la carte, pas un mauvais payeur
  },
};
// Le conseil maritime (sim/council.js) : une compagnie à réputation 90 avec trois hauts faits y siège et, une fois par
// an, choisit une mesure de six mois, annoncée à tous trente jours avant. Chaque mesure remonte l'ordre de 10 points.
// Sous 40 (Eaux troubles), il se réunit d'urgence, une fois par chute : la meilleure réputation à 75 ou plus y siège.
export const COUNCIL = {
  rep: 90, deeds: 3,  // pour siéger (pas sur la liste noire)
  urgent: 75,         // séance d'urgence (ordre sous ORDER.low[0]) : réputation pour siéger, sans haut fait (choix du propriétaire 2026-12-09)
  every: 365,         // jours entre deux mesures (pour le monde entier)
  notice: 30,         // jours d'annonce avant le début
  lasts: 182,         // jours d'application
  order: 10,          // points d'ordre des mers au début de la mesure
  inspect: 2,         // « inspections » : × les inspections des navires usés, dans tous les ports
  charter: 0.1,       // « charte » : fret des marchandises utiles en plus, du pétrole en moins
  hunt: 1.5,          // « chasse aux trafics » : × les chances que la douane trouve un colis ou une cargaison noire, partout
  ask: 30,            // jours avant de redemander sa mesure à un joueur qui a fermé la fenêtre sans choisir
  // « Le conseil vous soutient » (choix du propriétaire 2026-12-19, son « super power ») : au tour de l'année, le siège
  // peut se choisir lui-même plutôt qu'une mesure pour le monde, pendant que sa réputation parfaite tient.
  backDays: 90,       // jours de soutien, dès le choix
  backBoost: 5,       // points de réputation en plus pour tenir « La plus respectée » (jamais plus de 100)
};
// Mesure id en vigueur ? Pour un tirage (departT : le jour du départ du navire), seulement si elle avait été annoncée
// avant le départ (règle n° 1). Pour un écran (departT absent), dès son annonce : mieux vaut prévenir trop tôt.
export function councilOn(state, id, departT = null) {
  const m = state.council?.m;
  if (!m || m.id !== id || state.t >= m.end) return false;
  return departT == null || (m.start <= state.t && m.at <= departT);
}
// Le conseil soutient cette compagnie aujourd'hui (sa réputation compte COUNCIL.backBoost de plus pour la tenue) ?
export function councilBacks(state, cid) {
  const m = state.council?.m;
  return !!m && m.id === 'soutien' && m.by === cid && state.t < m.end;
}
// Charte des cargaisons propres : fret d'un contrat proposé pendant la mesure (figé à l'offre).
export function charterK(state, good) {
  const m = state.council?.m;
  if (!m || m.id !== 'charte' || state.t < m.start || state.t >= m.end) return 1;
  return USEFUL_GOODS.includes(good) ? 1 + COUNCIL.charter : OIL_GOODS.includes(good) ? 1 - COUNCIL.charter : 1;
}

// Un contrat premium : confiance exigée de 40 ou plus (de 40 à 75, sim/economy.js).
export const PREMIUM_REP = 40;
// Part des offres ouvertes qui sont premium au repos (mesurée sur un an de partie, 2026-12-08) : sert à viser
// le bon nombre de contrats premium en plus quand l'ordre monte.
export const PREMIUM_SHARE = 0.29;

const round1 = (x) => Math.round(x * 10) / 10;

export const orderOf = (state) => state.seaOrder?.v ?? ORDER.rest;
// Le point neutre : où la jauge revient seule (ORDER.neutral).
export const restOf = (state) => state.seaOrder?.rest ?? ORDER.rest;
// De combien un acte majeur le déplacerait aujourd'hui, vers l'ordre (dir 1) ou vers l'ombre (-1) : 0 à sa limite.
export function restMove(state, dir) {
  const N = ORDER.neutral, r = restOf(state);
  return clamp(r + dir * N.step, N.min, N.max) - r;
}
// Un coup de la famille (sim/family.js) en cours : celui de la compagnie cid, ou de n'importe laquelle (cid absent). Lu là
// où chaque règle se calcule : les bonnes actions (moveOrder, ORDER.hush), le conseil (sim/council.js), le tuyau à la douane
// (sim/plots.js). familyEnd : le jour où il finit (0 s'il n'y en a pas).
const familyUntil = (c, id) => (c.bankrupt ? 0 : c.family?.until?.[id] ?? 0);
export const familyEnd = (state, id, cid = null) => Math.max(0, ...state.companies.filter((c) => cid == null || c.id === cid).map((c) => familyUntil(c, id)));
export const familyOn = (state, id, cid = null) => familyEnd(state, id, cid) > state.t;
// Valeur d'une règle pour un niveau d'ordre v (ligne droite entre 0, 60 et 100).
export function slideAt(v, [a, b, c]) {
  const r = ORDER.rest;
  return v <= r ? a + ((b - a) * clamp(v, 0, r)) / r : b + ((c - b) * (clamp(v, r, 100) - r)) / (100 - r);
}
// La règle id au niveau v (par défaut : le jour même).
export const orderK = (state, id, v = null) => slideAt(v ?? orderOf(state), ORDER.slides[id]);
// Niveau d'ordre d'un voyage : celui du jour du départ (en mer), sinon celui du jour.
export const voyageOrder = (state, ship) => ship?.voyage?.seaOrder ?? orderOf(state);

function orderState(state) {
  state.seaOrder ??= { v: ORDER.rest, from: ORDER.rest, moves: {}, last: null, band: 0, pull: {}, rest: ORDER.rest, kept: [] };
  return state.seaOrder;
}
// Fait bouger l'ordre des mers. why : la cause (une clé de ORDER.moves), cid : la compagnie qui l'a fait (null : le
// monde). Retenu par cause et par compagnie pour le bilan du mois (ce que la jauge montre au clic).
export function moveOrder(state, why, cid = null, delta = ORDER.moves[why]) {
  if (ORDER.hush.includes(why) && familyOn(state, 'silence')) return; // la loi du silence : la bonne action compte pour tout le reste
  if (cid != null && delta < 0) delta *= disorderK(state, cid); // méfait « Le fossoyeur » : 30 % de plus vers le désordre
  if (!delta) return;
  const o = orderState(state);
  const v = clamp(o.v + delta, 0, 100);
  const key = `${why}|${cid ?? ''}`;
  const m = (o.moves[key] ??= { why, cid, n: 0, d: 0 });
  // Valeurs gardées entières (sans arrondi) : un colis au début de la répétition pèse moins de 0,05 point, l'arrondi au
  // dixième l'effaçait à chaque fois (dix colis livrés laissaient la jauge à 60). L'écran arrondit, pas la règle.
  m.n++; m.d += v - o.v;
  if (cid != null && v < o.v) addPull(state, o, cid, o.v - v);
  o.v = v;
  if (ORDER.neutral.by.includes(why)) shiftRest(state, o, why, cid, Math.sign(delta));
}
// Un acte majeur déplace aussi le point neutre ; kept : les derniers à l'avoir fait, { t, why, cid, d, to } (le monde s'en souvient).
function shiftRest(state, o, why, cid, dir) {
  const d = restMove(state, dir);
  if (!d) return;
  o.rest = restOf(state) + d;
  o.kept = [...(o.kept || []), { t: state.t, why, cid, d, to: o.rest }].slice(-ORDER.neutral.keep);
}
// Traction de chaque compagnie (victoire « La flotte fantôme », sim/victory.js, choix du propriétaire 2026-12-09) : ce
// qu'elle a fait descendre la jauge, mois par mois (mois de 30 jours), gardé ORDER.pullMonths mois. Ni la dérive ni le
// conseil n'en font partie (cid null ou montée).
const MONTH_H = 30 * 24;
function addPull(state, o, cid, d) {
  const row = ((o.pull ??= {})[cid] ??= {}), now = Math.floor(state.t / MONTH_H);
  row[now] = (row[now] || 0) + d;
  for (const k of Object.keys(row)) if (+k <= now - ORDER.pullMonths) delete row[k];
}
// Poids d'une compagnie sur l'ordre des mers : { n : affaires comptées sur ORDER.pullMonths mois, k : × du mouvement }.
export function shadyWeight(state, cid) {
  const list = state.seaOrder?.shady?.[cid] || [], from = state.t - ORDER.pullMonths * MONTH_H;
  const n = list.reduce((a, [t, w]) => a + (t > from ? w : 0), 0);
  return { n, k: Math.min(1, n / ORDER.ramp) };
}
// Une affaire de l'ombre (why 'dark') ou un colis ('parcel') livré : compté avec celui du jour, puis la jauge bouge selon
// le poids de la compagnie (k : moitié pour une cargaison sous sanctions). Renvoie le mouvement (points, négatif).
export function moveShady(state, why, cid, k = 1) {
  const o = orderState(state), from = state.t - ORDER.pullMonths * MONTH_H;
  const list = ((o.shady ??= {})[cid] ??= []);
  while (list.length && list[0][0] <= from) list.shift();
  list.push([state.t, why === 'parcel' ? ORDER.rampParcel : 1]);
  const v0 = o.v;
  moveOrder(state, why, cid, (ORDER.moves[why] || 0) * k * shadyWeight(state, cid).k);
  return o.v - v0;
}
// Une affaire saisie (choix du propriétaire 2026-12-09) : la traction du transporteur perd d points, pris sur ses mois
// les plus récents, jamais en dessous de zéro.
export function cutPull(state, cid, d) {
  const row = state.seaOrder?.pull?.[cid];
  if (!row) return;
  for (const k of Object.keys(row).sort((a, b) => b - a)) {
    if (d <= 0) break;
    const take = Math.min(row[k], d);
    row[k] -= take; d -= take;
    if (row[k] <= 1e-9) delete row[k];
  }
}
// Ce qu'une compagnie a fait descendre la jauge sur les ORDER.pullMonths derniers mois (points, positif).
export function pullOf(state, cid) {
  const row = state.seaOrder?.pull?.[cid];
  if (!row) return 0;
  const now = Math.floor(state.t / MONTH_H);
  return round1(Object.entries(row).reduce((a, [k, d]) => a + (+k > now - ORDER.pullMonths ? d : 0), 0));
}
// Un événement mondial id (variante variant) vient d'arriver : la jauge bouge de ORDER.world.step points s'il en fait partie,
// tant qu'elle est en Équilibre et sans en sortir (bornée à ORDER.low[0] et ORDER.high[0]). Cause : l'identifiant de
// l'événement, sans compagnie (pas de traction pour personne). Renvoie le mouvement (points, 0 si rien n'a bougé).
export function worldPush(state, id, variant = null) {
  const e = ORDER.world.events[id];
  const dir = typeof e === 'object' ? (e.variant === variant ? e.d : 0) : e || 0;
  const o = state.seaOrder, v0 = o?.v ?? ORDER.rest;
  if (!dir || orderBand(v0) !== 0) return 0;
  const v = clamp(v0 + dir * ORDER.world.step, ORDER.low[0], ORDER.high[0]);
  if (v === v0) return 0;
  moveOrder(state, id, null, v - v0);
  return v - v0;
}
// Le bilan du mois en cours : d'où l'ordre est parti, où il en est, et chaque cause (la plus forte d'abord).
export function orderMonth(state) {
  const o = state.seaOrder;
  if (!o) return { from: ORDER.rest, to: ORDER.rest, moves: [], last: null };
  return { from: o.from, to: o.v, moves: Object.values(o.moves).filter((m) => m.d).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)), last: o.last };
}
// Les six règles du jour, pour la bulle de la jauge et les écrans de risque : { id, k, rest } (k : la valeur du jour).
export const orderRules = (state, v = null) => Object.keys(ORDER.slides).map((id) => ({ id, k: orderK(state, id, v), rest: ORDER.slides[id][1] }));

// Palier où se trouve un niveau : −2 sous 25, −1 sous 40, 0 entre les deux, 1 au-dessus de 75, 2 au-dessus de 90.
export const orderBand = (v) => (v < ORDER.low[1] ? -2 : v < ORDER.low[0] ? -1 : v > ORDER.high[1] ? 2 : v > ORDER.high[0] ? 1 : 0);
// Chaque jour : un palier franchi ? Renvoie { band, up } (à annoncer à tous) ou null.
export function orderCrossing(state) {
  const o = orderState(state), b = orderBand(o.v);
  if (b === o.band) return null;
  const up = b > o.band;
  o.band = b;
  return { band: b, up };
}
// La sorte de mission que la jauge ouvre aujourd'hui : 'convoy', 'state', ou null en Équilibre (ORDER.jobs).
export const jobSide = (state) => { const b = orderBand(orderOf(state)); return b < 0 ? 'convoy' : b > 0 ? 'state' : null; };
// Ce qu'une compagnie remonte l'ordre en un mois tant qu'il est sous 60 (points, 0 sur la liste noire ou sous lift.from).
export const liftOf = (c) => (c.blacklisted ? 0 : ORDER.lift.max * clamp(((c.reputation ?? 0) - ORDER.lift.from) / (100 - ORDER.lift.from), 0, 1));
// Le 1er du mois : liste noire et réputation de chaque compagnie, retour vers le point neutre, puis le bilan du mois se ferme.
// companies : celles encore en jeu ({ blacklisted, reputation }).
export function orderMonthly(state, companies) {
  const o = orderState(state);
  for (const c of companies) {
    if (c.blacklisted) moveOrder(state, 'blacklist', c.id);
    const up = o.v < ORDER.rest ? Math.min(ORDER.rest - o.v, liftOf(c)) : (c.reputation ?? 0) >= ORDER.renown ? ORDER.moves.renown : 0;
    if (up) moveOrder(state, 'renown', c.id, up);
  }
  const gap = restOf(state) - o.v;
  if (gap) moveOrder(state, 'drift', null, Math.sign(gap) * Math.min(Math.abs(gap), ORDER.drift));
  o.last = { from: o.from, to: o.v, moves: Object.values(o.moves).filter((m) => m.d) };
  o.from = o.v;
  o.moves = {};
}
