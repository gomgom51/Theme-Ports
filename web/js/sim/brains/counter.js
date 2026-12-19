// Contrer celui qui commence à gagner (choix du propriétaire, 2026-12-18 : « au cœur du comportement de l'IA : regarder qui
// commence à gagner, et ce qu'il faut faire pour l'en empêcher »). Tous les cerveaux (les dirigeants de l'ordinateur et
// les joueurs experts) : chaque semaine, l'échelle de sim/closeness.js désigne qui menace ; quand une concurrente approche
// d'une victoire (closeness.js threatTo : LEAD_RULE.front de proximité, LEAD_RULE.ahead d'avance sur celui qui regarde),
// il la contre, avec ce qui arrête vraiment ce chemin :
// - « Seul maître à bord » : charger dans 1. sa mer la plus fragile (celle où son poursuivant le serre de plus près),
//   2. votre mer la plus forte ; et des campagnes contre ses navires ;
// - « Compagnie légendaire » : tout faire pour battre un de ses records, de autant que possible (« la marge la plus fine
//   ne le gênera pas : s'il l'a fait une fois, il le refera un peu plus »), celui qu'on approche le plus ;
// - « La plus respectée » : une campagne contre son image ;
// - « La flotte fantôme » : des campagnes contre ses navires (propres s'il est sur la liste noire), la douane prévenue
//   de ses cargaisons noires, la Chasse aux trafics au conseil.
// L'effort monte avec sa proximité : de LEAD_RULE.front à COUNTER.full, d'un navire à COUNTER.ships de la flotte, et de la
// campagne du cran 1 au cran 3. Son compte à rebours parti (légende ou maître des mers), l'effort est plein : toute la flotte
// sur le record qu'on peut lui prendre le plus tôt, ou sur la mer où l'on est le plus près de lui (choix du propriétaire
// 2026-12-19 ; un record pris donne aussi son avantage à qui le prend). Celui qui mène ne se contre pas lui-même (il est seul devant). Un dirigeant de
// l'ordinateur qui se met à contrer un joueur humain le lui dit (sim/leadersay.js, règle n° 1 : le risque se voit).
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { seaShares, seaChaser, SEA_RULE } from '../seas.js';
import { seaOf } from '../regions.js';
import { threatTo, recordReach, LEAD_RULE } from '../closeness.js';
import { VICTORY_INFO } from '../victory.js';
import { leaderSay } from '../leadersay.js';
import { RECORDS, recordHolder, hon, HONOURS, LEGAL_GOODS, recordsHeld } from '../honours.js';
import { tenderAt } from '../trade.js';
import { shipDwt } from '../tech.js';
import { tipDark, tipDarkCheck } from '../plots.js';
import { shipsOf } from '../core.js';
import { familyOn } from '../order.js';

const ICE = new Set(PORT_IDS.filter((p) => PORTS[p].ice));
const fam = (type) => SHIP_TYPES[type].holds[0];

export const COUNTER = {
  full: 0.7,      // effort plein à cette proximité d'une victoire (il commence à closeness.js LEAD_RULE.front ; 0,9 aux
                  // premiers essais du 2026-12-19 : trop tard, le maître des mers gagnait comme avant)
  ships: 1,       // part de la flotte au plus (au moins un navire ; 0,5 aux premiers essais)
  weak: 1,        // « Seul maître à bord » : un voyage qui compte dans sa mer la plus fragile vaut 100 % de plus (0,6 aux premiers essais)…
  strong: 0.3,    // …dans votre mer la plus forte, 30 %
  seaFlat: 400e3, // …plus de quoi y aller même pour un petit bénéfice
  record: 3e6,    // « Compagnie légendaire » : ce que vaut un voyage qui fait monter le record visé (×1 à ×2 avec l'effort)
  every: 7,       // jours entre deux regards
};

// Qui contrer, et avec quel effort ? x.mem.counter = { by, kind, e, sea?, strong?, record? } ou null.
export function watch(x) {
  const { st } = x;
  if (st.t - (x.mem.counterT ?? -1e9) < COUNTER.every * 24) return;
  x.mem.counterT = st.t;
  const F = threatTo(st, x.c);
  if (!F) { x.mem.counter = null; return; }
  const clock = (F.kind === 'legend' && F.c.legendHold) || (F.kind === 'domination' && F.c.domHold);
  const e = clock ? 1 : Math.max(0, Math.min(1, (F.frac - LEAD_RULE.front) / (COUNTER.full - LEAD_RULE.front)));
  const k = { by: F.c.id, kind: F.kind, e };
  if (F.kind === 'domination') Object.assign(k, seasToHit(x, F.c.id));
  if (F.kind === 'legend') k.record = recordToBeat(x, F.c.id);
  const was = x.mem.counter;
  x.mem.counter = k;
  if (!was || was.by !== k.by || was.kind !== k.kind) {
    x.note(`contre ${counterText(x)}`);
    leaderSay(st, x.c, F.c, 'counter', { goal: VICTORY_INFO[F.kind].name }); // un dirigeant prévient le joueur qu'il contre
  }
}
// Sa mer où l'on est le plus près de lui (une mer ne passe qu'à une compagnie qui le dépasse seule : plusieurs concurrentes
// réparties sur ses mers ne s'additionnent jamais ; avant le 2026-12-19, toutes visaient la mer de son poursuivant), à
// égalité celle où son poursuivant le serre de plus près ; et votre mer la plus forte.
function seasToHit(x, by) {
  const S = seaShares(x.st);
  let weak = null, wk = -1, strong = null, sk = -1;
  for (const row of S) {
    if (row.ruler !== by) continue;
    const ch = seaChaser(x.st, row, by), his = Math.max(1, row.pts[by] || 0);
    const k = (row.pts[x.cid] || 0) / his + (ch ? ch.k : 0) * 0.01;
    if (k > wk) { wk = k; weak = row.ix; }
  }
  for (const row of S) {
    if (row.ix === weak) continue;
    const mine = row.total > 0 ? row.pts[x.cid] / row.total : 0;
    if (mine > sk) { sk = mine; strong = row.ix; }
  }
  return { sea: weak, strong };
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
// Ce qu'un chargement vaut de plus pour contrer (navires de l'escouade seulement).
export function counterBonus(x, ship, o) {
  const k = x.mem.counter;
  if (!k || !countering(x, ship)) return 0;
  const qty = o.kind === 'contract' ? o.c.qty : o.qty, full = qty >= shipDwt(ship) * SEA_RULE.fill;
  if (k.kind === 'domination') {
    if (!full) return 0;
    const seas = new Set([seaOf(ship.port), seaOf(o.to)]);
    const w = seas.has(k.sea) ? COUNTER.weak : seas.has(k.strong) ? COUNTER.strong : 0;
    return w ? w * Math.max(0, o.profit) + w * COUNTER.seaFlat : 0;
  }
  if (k.kind === 'legend' && k.record) return recordBonus(x, ship, o, k.record, full) * (1 + k.e);
  return 0;
}
// Un voyage qui fait monter le record visé (les mêmes gestes que le cerveau de la légende, sim/brains/legend.js).
function recordBonus(x, ship, o, id, full) {
  const { st, c } = x, H = hon(c), S = H.solid || { goods: {}, ports: {} };
  const g = o.kind === 'contract' ? o.c.good : o.good, qty = o.kind === 'contract' ? o.c.qty : o.qty;
  const V = COUNTER.record;
  if (id === 'produits') return full && LEGAL_GOODS.includes(g) && !S.goods?.[g] ? V : 0;
  if (id === 'ponctuel') return o.kind === 'contract' && st.t + (o.days * 1.15 + 2) * 24 <= o.c.deadline ? V * 0.1 : 0;
  if (id === 'villes') { const t = o.kind === 'trade' && tenderAt(st, o.to, g, c); return t && qty >= t.qty * HONOURS.cityShare ? V : 0; }
  if (id === 'glace') return full && (ICE.has(ship.port) || ICE.has(o.to)) ? V * 0.5 : 0;
  if (id === 'ports') return full && !(c.portsServed || []).includes(o.to) ? V * 0.4 : 0;
  if (id === 'coup') { const h = recordHolder(st, 'coup'); return h && o.profit > h.value ? o.profit : 0; } // battre son plus gros voyage, et de loin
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
  else if (k.kind === 'domination') x.campaign(F, 'ships', step, k.e >= 0.5); // ses navires frappés : moins de quoi grossir (le niveau ouvre ses mers)
  else if (k.kind === 'shadow') {
    x.campaign(F, 'ships', step, k.e >= 0.5);
    // La douane prévenue de la cargaison noire d'un de ses navires (une fois par an et par concurrent, tipDarkCheck).
    const dark = shipsOf(st, F.id).find((s) => s.dark && !tipDarkCheck(st, x.cid, s));
    if (dark && x.c.cash > 5e6 && tipDark(st, x.cid, dark.id).ok) x.note(`prévient la douane de la cargaison du ${dark.name} (${F.name})`);
  } else if (k.kind === 'legend' && k.record) {
    // Les records de flotte se battent en achetant : une famille qui manque, ou des navires pour l'Armada.
    const budget = x.budget(true) * k.e;
    if (budget < 1e6) return;
    if (k.record === 'familles') { const have = new Set(x.ships.map((s) => fam(s.type))); x.buyUsed(budget, (l) => !have.has(fam(l.type))); }
    if (k.record === 'armada') { const h = recordHolder(st, 'armada'); if (h && x.ships.length <= h.value) x.buyUsed(budget * 0.5, () => true, (l, y) => y.yearly / Math.max(1, l.price)); }
  }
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
