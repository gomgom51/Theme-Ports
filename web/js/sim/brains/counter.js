// Contrer celui qui commence à gagner (choix du propriétaire, 2026-12-18 : « au cœur du comportement de l'IA : regarder qui
// commence à gagner, et ce qu'il faut faire pour l'en empêcher »). Tous les cerveaux (les dirigeants de l'ordinateur et
// les joueurs experts) : chaque semaine, l'échelle de sim/closeness.js désigne qui menace ; quand une concurrente approche
// d'une victoire (closeness.js threatTo : LEAD_RULE.front de proximité, LEAD_RULE.ahead d'avance sur celui qui regarde ;
// lue sans la part « compte à rebours », beforeClock, pour contrer avant qu'il parte),
// il la contre, avec ce qui arrête vraiment ce chemin :
// - « Seul maître à bord » : charger dans 1. la mer à soi au partage de ses mers entre ceux qui le contrent (shareSeas),
//   2. votre mer la plus forte ; et des campagnes contre ses navires ;
// - « Compagnie légendaire » : tout faire pour battre un de ses records, de autant que possible (« la marge la plus fine
//   ne le gênera pas : s'il l'a fait une fois, il le refera un peu plus »), celui qu'on approche le plus ;
// - « La plus respectée » : une campagne contre son image ;
// - « La flotte fantôme » : des campagnes contre ses navires (propres s'il est sur la liste noire), la douane prévenue
//   de ses cargaisons noires, la Chasse aux trafics au conseil.
// L'effort monte avec sa proximité : de LEAD_RULE.front à COUNTER.full, d'un navire à COUNTER.ships de la flotte, et de la
// campagne du cran 1 au cran 3. Contrer est un pas comme un autre (choix du propriétaire 2026-12-19, option A) : un voyage
// qui le contre rapporte un gain sur son échelle (ce qu'il perd de proximité), × (1 + effort), et se paie comme un pas du
// plan (base.js choose) ; campagnes et navires se paient avec la bourse. Son compte à rebours parti (n'importe quel chemin :
// clockOf), l'effort est plein et la bourse s'ouvre à toute la trésorerie au-dessus de la sécurité : toute la flotte
// sur le record qu'on peut lui prendre le plus tôt, ou sur la mer où l'on est le plus près de lui (choix du propriétaire
// 2026-12-19 ; un record pris donne aussi son avantage à qui le prend). Celui qui mène ne se contre pas lui-même (il est seul devant). Un dirigeant de
// l'ordinateur qui se met à contrer un joueur humain le lui dit (sim/leadersay.js, règle n° 1 : le risque se voit).
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { seaShares, seaTonnes, seaHeld, seaCap, SEA_RULE } from '../seas.js';
import { seaOf, seaAt } from '../regions.js';
import { threatTo, recordReach, LEAD_RULE } from '../closeness.js';
import { VICTORY, VICTORY_INFO, victoryOn } from '../victory.js';
import { leaderSay } from '../leadersay.js';
import { RECORDS, recordHolder, hon, HONOURS, LEGAL_GOODS, recordsHeld } from '../honours.js';
import { tenderAt } from '../trade.js';
import { shipDwt } from '../tech.js';
import { tipDark, tipDarkCheck, TIP_DARK } from '../plots.js';
import { shipsOf } from '../core.js';
import { familyOn } from '../order.js';
import { HOURS_PER_DAY } from '../util.js';

const ICE = new Set(PORT_IDS.filter((p) => PORTS[p].ice));
const fam = (type) => SHIP_TYPES[type].holds[0];

export const COUNTER = {
  full: 0.7,      // effort plein à cette proximité d'une victoire (il commence à closeness.js LEAD_RULE.front ; 0,9 aux
                  // premiers essais du 2026-12-19 : trop tard, le maître des mers gagnait comme avant)
  ships: 1,       // part de la flotte au plus (au moins un navire ; 0,5 aux premiers essais)
  strong: 0.3,    // « Seul maître à bord » : vos tonnes dans votre mer la plus forte comptent pour 30 % de celles portées dans
                  // sa mer la plus fragile (avant le 2026-12-19, des sommes fixes : +100 % du bénéfice et 400 k$ dans la sienne,
                  // +30 % dans la vôtre ; et 3 M$ pour un voyage qui fait monter un record de la légende)
  every: 7,       // jours entre deux regards
};

const D = HOURS_PER_DAY;
// Le compte à rebours d'une compagnie, sur n'importe quel chemin ouvert (le sien, ou celui de la flotte fantôme quand elle
// est sur la liste noire) : les autres n'ont plus que ces six mois pour l'arrêter.
export function clockOf(st, r) {
  if (r.bankrupt) return false;
  return !!((victoryOn(st, 'domination') && r.domHold) || (victoryOn(st, 'legend') && r.legendHold)
    || (victoryOn(st, 'reputation') && r.repHold) || (victoryOn(st, 'shadow') && r.blacklisted && st.shadowHold));
}

// ---------- Les records, voyage par voyage (le cerveau de la légende et ceux qui la contrent) ----------
// Ce qu'il faut pour un record : son seuil, ou un de plus que son détenteur (si c'est un autre).
export function recordNeed(st, id, cid) {
  const h = recordHolder(st, id);
  return Math.max(RECORDS[id].min(), h && h.holder !== cid ? h.value + 1 : 0);
}
// Ce qu'un voyage ajoute à un record, dans son unité (une marchandise nouvelle, un appel d'offres remporté, un voyage des
// glaces, un port nouveau, une livraison à l'heure, le bénéfice de plus qu'un plus gros voyage) : les gestes que compte
// sim/honours.js, en voyage « solide » (cale à moitié pleine) quand le record le demande. 0 si aucun.
export function recordUnits(x, ship, o, id) {
  const { st, c } = x, S = hon(c).solid || { goods: {} };
  const g = o.kind === 'contract' ? o.c.good : o.good, qty = o.kind === 'contract' ? o.c.qty : o.qty;
  const full = qty >= shipDwt(ship) * HONOURS.solidFill;
  if (id === 'produits') return full && LEGAL_GOODS.includes(g) && !S.goods?.[g] ? 1 : 0;
  if (id === 'ponctuel') return o.kind === 'contract' && st.t + (o.days * 1.15 + 2) * D <= o.c.deadline ? 1 : 0;
  if (id === 'villes') { const t = o.kind === 'trade' && tenderAt(st, o.to, g, c); return t && qty >= t.qty * HONOURS.cityShare ? 1 : 0; }
  if (id === 'glace') return full && (ICE.has(ship.port) || ICE.has(o.to)) ? 1 : 0;
  if (id === 'ports') return full && !(c.portsServed || []).includes(o.to) ? 1 : 0;
  if (id === 'coup') return Math.max(0, o.profit - RECORDS.coup.value(st, c));
  return 0;
}
// La part de l'échelle « Compagnie légendaire » (closeness.js) qu'un voyage fait gagner sur un record pas encore à soi :
// ses unités rapportées à ce qu'il en faut, dans la moyenne des VICTORY.legendRecords meilleurs records (la moitié de
// l'échelle, l'autre est le compte à rebours).
export function recordGain(x, ship, o, id) {
  const h = recordHolder(x.st, id);
  if (h?.holder === x.cid || (RECORDS[id].binary && h)) return 0; // à soi, ou « premier arrivé, pour toujours »
  const u = recordUnits(x, ship, o, id);
  if (!(u > 0)) return 0;
  const need = recordNeed(x.st, id, x.cid), left = Math.max(0, need - RECORDS[id].value(x.st, x.c));
  return Math.min(u, left) / need / VICTORY.legendRecords / 2;
}

// Qui contrer, et avec quel effort ? x.mem.counter = { by, kind, e, sea?, strong?, record? } ou null.
export function watch(x) {
  const { st } = x;
  if (st.t - (x.mem.counterT ?? -1e9) < COUNTER.every * D) return;
  x.mem.counterT = st.t;
  const F = threatTo(st, x.c, true); // lue avant son compte à rebours (closeness.js beforeClock)
  if (!F) { x.mem.counter = null; return; }
  const clock = clockOf(st, F.c);
  const e = clock ? 1 : Math.max(0, Math.min(1, (F.frac - LEAD_RULE.front) / (COUNTER.full - LEAD_RULE.front)));
  const k = { by: F.c.id, kind: F.kind, e, clock };
  if (F.kind === 'domination') Object.assign(k, seasToHit(x, F.c.id));
  if (F.kind === 'legend') k.record = recordToBeat(x, F.c.id);
  const was = x.mem.counter;
  x.mem.counter = k;
  if (!was || was.by !== k.by || was.kind !== k.kind) {
    x.note(`contre ${counterText(x)}`);
    leaderSay(st, x.c, F.c, 'counter', { goal: VICTORY_INFO[F.kind].name }); // un dirigeant prévient le joueur qu'il contre
  }
}
// Une concurrente par mer (une mer ne passe qu'à une compagnie qui le dépasse seule : plusieurs concurrentes sur la même mer
// ne s'additionnent jamais). Ses mers sont partagées entre les cerveaux de l'ordinateur sans qu'ils se parlent : tous lisent
// les mêmes tonnes, publiques, et font le même partage (shareSeas). Le joueur n'y est pas compté : personne ne lui laisse
// une mer. Sans mer au partage, aucune (ses navires restent frappés par les campagnes, counterDay). Avant (2026-12-19),
// chacune visait sa mer où elle était le plus près de lui, si bien que deux dirigeants prenaient la même, ou une où une
// autre était bien mieux placée ; puis seulement celle où elle était son premier poursuivant, et la deuxième d'une mer
// prise ailleurs restait sans rien. Et votre mer la plus forte.
function seasToHit(x, by) {
  const S = seaShares(x.st), weak = shareSeas(x, by, S);
  let strong = null, sk = -1;
  for (const row of S) {
    if (row.ix === weak) continue;
    const mine = row.total > 0 ? row.pts[x.cid] / row.total : 0;
    if (mine > sk) { sk = mine; strong = row.ix; }
  }
  return { sea: weak, strong };
}
// Le partage : chaque paire (sa mer, un cerveau qui y a des tonnes et la place d'une mer de plus, seaCap), de la plus
// serrée (ses tonnes sur les siennes) à la moins serrée ; une mer et un cerveau pris une fois chacun. Les cerveaux : celui
// qui lit, et les dirigeants de l'ordinateur qui le contrent déjà (les joueurs experts des outils sont à des sièges de
// joueur ; un dirigeant qui contre quelqu'un d'autre ne prend pas de mer au partage).
function shareSeas(x, by, S) {
  const st = x.st, cos = st.companies;
  const fights = (c) => { const k = c.ai?.leader?.mind?.mem?.counter; return k?.by === by && k.kind === 'domination'; };
  const ids = cos.filter((c) => c.id !== by && !c.bankrupt && (c.id === x.cid || fights(c)) && seaHeld(st, c.id) < seaCap(c)).map((c) => c.id);
  const pairs = [];
  for (const row of S) {
    if (row.ruler !== by) continue;
    for (const id of ids) if (row.pts[id] > 0) pairs.push({ ix: row.ix, id, k: row.pts[id] / Math.max(1, row.pts[by] || 0) });
  }
  const seaTaken = new Set(), coTaken = new Set();
  for (const p of pairs.sort((a, b) => b.k - a.k || a.id - b.id || a.ix - b.ix)) {
    if (seaTaken.has(p.ix) || coTaken.has(p.id)) continue;
    if (p.id === x.cid) return p.ix;
    seaTaken.add(p.ix); coTaken.add(p.id);
  }
  return null;
}
// Le record qu'il tient et qu'on approche le plus (pas un record « premier arrivé, pour toujours » : il ne se reprend pas).
function recordToBeat(x, by) {
  const held = recordsHeld(x.st, by);
  let id = null, r = -1;
  for (const k of held) { if (RECORDS[k]?.binary) continue; const v = recordReach(x.st, k, x.c); if (v > r) { r = v; id = k; } }
  return id;
}
// Ce navire fait-il partie de ceux qui contrent ? (les premiers de la flotte, assez pour la part voulue)
export function countering(x, ship) {
  const k = x.mem.counter;
  if (!k) return false;
  const ships = x.ships.map((s) => s.id).sort((a, b) => a - b);
  const n = Math.max(1, Math.round(ships.length * COUNTER.ships * k.e));
  return ships.indexOf(ship.id) < n;
}
// Ce qu'un chargement lui fait perdre de proximité, × (1 + effort) (navires de l'escouade seulement) : le gain d'un contre.
// « Seul maître à bord » : les tonnes portées dans sa mer la plus fragile, rapportées aux siennes (les dépasser lui prend
// la mer, une des VICTORY.domSeas de sa part « mers », le tiers de son échelle), et dans votre mer la plus forte
// (COUNTER.strong). « Compagnie légendaire » : le record visé, comme le cerveau de la légende (recordGain).
export function counterGain(x, ship, o) {
  const k = x.mem.counter;
  if (!k || !countering(x, ship)) return 0;
  const qty = o.kind === 'contract' ? o.c.qty : o.qty, dwt = shipDwt(ship);
  if (k.kind === 'domination') {
    if (qty < dwt * SEA_RULE.fill) return 0;
    const S = seaShares(x.st), w = seaTonnes(ship, qty / dwt, x.st.t), seas = new Set([seaOf(ship.port), seaOf(o.to)]);
    let g = 0;
    if (k.sea != null && seas.has(k.sea)) g += w / Math.max(1, S[k.sea].pts[k.by]);
    if (k.strong != null && seas.has(k.strong)) {
      const row = S[k.strong], bar = row.ruler != null ? row.pts[row.ruler] : row.total - (row.pts[x.cid] || 0);
      g += (COUNTER.strong * w) / Math.max(SEA_RULE.floor, bar);
    }
    return (g * (1 + k.e)) / VICTORY.domSeas / 3;
  }
  if (k.kind === 'legend' && k.record) return recordGain(x, ship, o, k.record) * (1 + k.e);
  return 0;
}
// Vers où repositionner un navire de l'escouade (en plus des contrats).
export function counterReposition(x, ship, p) {
  const k = x.mem.counter;
  if (!k || !countering(x, ship)) return 0;
  if (k.kind === 'domination') { const s = seaOf(p); return s === k.sea ? 3 : s === k.strong ? 2 : 0; }
  if (k.kind === 'legend' && k.record === 'glace') return ICE.has(p) ? 3 : 0;
  if (k.kind === 'legend' && k.record === 'ports') return (x.c.portsServed || []).includes(p) ? 0 : 2;
  return 0;
}
// Chaque jour : les gestes qui ne sont pas des voyages (campagnes, douane, achats pour un record).
export function counterDay(x) {
  const k = x.mem.counter;
  if (!k) return;
  const { st } = x, F = st.companies[k.by];
  if (!F || F.bankrupt) { x.mem.counter = null; return; }
  const step = 1 + Math.round(2 * k.e);
  if (k.kind === 'reputation') x.campaign(F, 'image', step, k.e >= 0.5);
  else if (k.kind === 'domination') {
    x.campaign(F, 'ships', step, k.e >= 0.5); // ses navires frappés : moins de quoi grossir (le niveau ouvre ses mers)
    bigHulls(x, k);
  } else if (k.kind === 'shadow') {
    x.campaign(F, 'ships', step, k.e >= 0.5);
    // La douane prévenue de la cargaison noire d'un de ses navires (une fois par an et par concurrent, tipDarkCheck), payée
    // par la bourse.
    const dark = shipsOf(st, F.id).find((s) => s.dark && !tipDarkCheck(st, x.cid, s));
    if (dark && x.spendable() >= TIP_DARK.price && tipDark(st, x.cid, dark.id).ok) { x.spend(TIP_DARK.price, 'contre'); x.note(`prévient la douane de la cargaison du ${dark.name} (${F.name})`); }
  } else if (k.kind === 'legend' && k.record) {
    // Les records de flotte se battent en achetant, à leur vrai prix (base.js buyPlan) : une famille qui manque, ou des
    // navires pour l'Armada (le temps de la tenir).
    if (k.record === 'familles') { const have = new Set(x.ships.map((s) => fam(s.type))); x.buyPlan((l) => !have.has(fam(l.type)), { why: 'contre' }); }
    if (k.record === 'armada') { const h = recordHolder(st, 'armada'); if (h && x.ships.length <= h.value) x.buyPlan(() => true, { why: 'contre', months: HONOURS.armadaDays / 30, score: (l, y) => y.yearly / Math.max(1, l.price) }); }
  }
}
// Contre « Seul maître à bord », à l'effort plein, une mer au partage : un gros navire de plus (plus lourd que la moyenne
// de la flotte, le plus de tonnes de la mer par dollar, SEA_RULE : neuf compte plus, vieux moins), payé par la bourse à son
// vrai prix (base.js buyPlan), un par regard (COUNTER.every). Choix du propriétaire, 2026-12-19, « Tonnage against the sole
// master » : avant, ses concurrents n'avaient que 3 à 29 % de ses tonnes au départ de son compte à rebours, et aucune mer
// ne lui était reprise.
function bigHulls(x, k) {
  const { st } = x;
  if (k.e < 1 || k.sea == null || x.retire.keys().length || st.t - (x.mem.hullT ?? -1e9) < COUNTER.every * D) return;
  const avg = x.ships.length ? x.ships.reduce((s, sh) => s + shipDwt(sh), 0) / x.ships.length : 0;
  const ageK = (l) => (l.age <= SEA_RULE.young ? SEA_RULE.youngK : l.age > SEA_RULE.old ? SEA_RULE.oldK : 1);
  const ok = (l) => shipDwt(l) > avg && (x.brain.buyFilter?.(x, l) ?? true);
  const ship = x.buyPlan(ok, { why: 'contre', score: (l) => (shipDwt(l) * ageK(l)) / Math.max(1, l.price) });
  if (!ship) return;
  x.mem.hullT = st.t;
  x.note(`achète le ${ship.name} pour porter des tonnes dans ${seaAt(k.sea).name} (contre ${st.companies[k.by]?.name})`);
}
// L'Armada visée : tous les navires au travail (pas de désarmement).
export const counterKeepsWorking = (x) => x.mem.counter?.kind === 'legend' && x.mem.counter.record === 'armada';
// Contre un meneur de l'ombre, sauf pour qui joue lui-même l'ombre (faire remonter l'ordre des mers lui nuirait aussi).
const againstShadow = (x) => x.mem.counter?.kind === 'shadow' && x.brain.kind !== 'shadow';
// Au conseil maritime : la Chasse aux trafics.
export const counterCouncil = (x) => (againstShadow(x) ? 'patrouilles' : null);
// Un chargeur malhonnête : le dénoncer, comme le fait la réputation (choix du propriétaire 2026-12-19) ; chaque dénonciation
// fait remonter l'ordre des mers (ORDER.moves.denounce, sim/order.js), au prix de la fidélité de ce chargeur.
export const counterDenounce = (x) => againstShadow(x) && !familyOn(x.st, 'silence'); // sous la loi du silence, plus rien à y gagner
// Pour le journal des experts : ce que le cerveau contre en ce moment.
const counterText = (x) => { const k = x.mem.counter; return k ? `${k.kind} de ${x.st.companies[k.by]?.name} (effort ${Math.round(k.e * 100)} %${k.record ? `, record ${RECORDS[k.record]?.name}` : ''})` : null; };
