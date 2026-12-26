// Contrer celui qui commence à gagner (choix du propriétaire, 2026-12-18 : « au cœur du comportement de l'IA : regarder qui
// commence à gagner, et ce qu'il faut faire pour l'en empêcher »). Tous les cerveaux (les dirigeants de l'ordinateur et
// les joueurs experts) : chaque semaine, l'échelle de sim/closeness.js désigne qui menace ; quand une concurrente approche
// d'une victoire (closeness.js threatTo : LEAD_RULE.front de proximité, LEAD_RULE.ahead d'avance sur celui qui regarde ;
// le compte à rebours ne part qu'à 75 % : on contre avant),
// il la contre, avec ce qui arrête vraiment ce chemin :
// - chaque chemin : le coup du QG stratégique qui le vise, dès qu'il arrête quelque chose (sim/warroom.js moveBites, base.js
//   warMove ; un par trimestre) : barrer ses rachats (« Seul maître à bord »), contester un record (« Compagnie
//   légendaire »), semer le doute (« La plus respectée »), faire tomber un contact (« La flotte fantôme ») ;
// - « Compagnie légendaire » : en plus, tout faire pour battre un de ses records, de autant que possible (« la marge la plus
//   fine ne le gênera pas : s'il l'a fait une fois, il le refera un peu plus »), celui qu'on approche le plus ;
// - « La flotte fantôme » : en plus, la douane prévenue de ses cargaisons noires, la Chasse aux trafics au conseil.
// L'effort monte avec sa proximité : de LEAD_RULE.front à COUNTER.full, d'un navire à COUNTER.ships de la flotte, et du
// cran 1 au cran 3 au QG stratégique (une, deux ou trois sortes payées). Contrer est un pas comme un autre (choix du
// propriétaire 2026-12-19, option A) : un voyage qui le contre rapporte un gain sur son échelle (ce qu'il perd de
// proximité), × (1 + effort), et se paie comme un pas du plan (base.js choose) ; coups et navires se paient avec la bourse. Son compte à rebours parti (n'importe quel chemin :
// clockOf), l'effort est plein et la bourse s'ouvre à toute la trésorerie au-dessus de la sécurité : toute la flotte
// sur le record qu'on peut lui prendre le plus tôt (choix du propriétaire 2026-12-19 ; un record pris donne aussi son
// avantage à qui le prend). Celui qui mène ne se contre pas lui-même (il est seul devant). Un dirigeant de
// l'ordinateur qui se met à contrer un joueur humain le lui dit (sim/leadersay.js, règle n° 1 : le risque se voit).
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import { threatTo, recordReach, LEAD_RULE, ROAD } from '../closeness.js';
import { VICTORY_INFO, victoryOn, dominationRivals } from '../victory.js';
import { ownBid, ownBreak } from '../takeover.js';
import { leaderSay } from '../leadersay.js';
import { RECORDS, recordHolder, hon, HONOURS, LEGAL_GOODS, recordsHeld, recordWeight } from '../honours.js';
import { tenderAt } from '../trade.js';
import { shipDwt } from '../tech.js';
import { tipDark, tipDarkCheck, TIP_DARK } from '../plots.js';
import { MOVE_OF } from '../warroom.js';
import { shipsOf } from '../core.js';
import { familyOn } from '../order.js';
import { HOURS_PER_DAY } from '../util.js';

const ICE = new Set(PORT_IDS.filter((p) => PORTS[p].ice));
const fam = (type) => SHIP_TYPES[type].holds[0];

export const COUNTER = {
  full: 0.7,      // effort plein à cette proximité d'une victoire (il commence à closeness.js LEAD_RULE.front ; 0,9 aux
                  // premiers essais du 2026-12-19 : trop tard, le maître des mers gagnait comme avant)
  ships: 1,       // part de la flotte au plus (au moins un navire ; 0,5 aux premiers essais)
  every: 7,       // jours entre deux regards
};

const D = HOURS_PER_DAY;
// Le compte à rebours d'une compagnie, sur n'importe quel chemin ouvert (le sien, ou celui de la flotte fantôme quand elle
// est sur la liste noire) : les autres n'ont plus que ces six mois pour l'arrêter. « Seul maître à bord » : son offre ou sa
// créance sur son dernier concurrent (le vote ou l'échéance la fait gagner).
const lastMove = (st, r) => dominationRivals(st, r).left.length === 1 && !!(ownBid(st, r.id) || ownBreak(st, r.id));
export function clockOf(st, r) {
  if (r.bankrupt) return false;
  return !!((victoryOn(st, 'domination') && lastMove(st, r)) || (victoryOn(st, 'legend') && r.legendHold)
    || (victoryOn(st, 'reputation') && r.repHold) || (victoryOn(st, 'shadow') && r.blacklisted && st.shadowHold));
}

// ---------- Les records, voyage par voyage (le cerveau de la légende et ceux qui la contrent) ----------
// Ce qu'il faut pour un record : son seuil (une collection ne demande jamais plus), ou un de plus que son détenteur (si
// c'est un autre).
export function recordNeed(st, id, cid) {
  const h = recordHolder(st, id);
  return Math.max(RECORDS[id].min(), !RECORDS[id].binary && h && h.holder !== cid ? h.value + 1 : 0);
}
// Ce qu'un voyage ajoute à un record, dans son unité (une marchandise nouvelle, un appel d'offres remporté, un voyage des
// glaces, un port nouveau, une livraison à l'heure, le bénéfice de plus qu'un plus gros voyage) : les gestes que compte
// sim/honours.js, en vrai voyage (cale à moitié pleine et payant, onTripPaid) quand le record le demande. 0 si aucun.
// Depuis la revue des distinctions (choix du propriétaire 2026-12-20, X1) : Tout ce qui flotte et Le brise-glace ne comptent
// que les vrais voyages, payants compris (avant : la cale à moitié pleine suffisait ici) ; Toutes les escales compte un port
// dès qu'on y fait affaire (honours.js onPortDeal : le contrat signé ou la cargaison achetée ici, livrée ou vendue là-bas),
// sans condition de cale (avant : un voyage à moitié plein vers un port nouveau).
export function recordUnits(x, ship, o, id) {
  const { st, c } = x, S = hon(c).solid || { goods: {} };
  const g = o.kind === 'contract' ? o.c.good : o.good, qty = o.kind === 'contract' ? o.c.qty : o.qty;
  const real = qty >= shipDwt(ship) * HONOURS.solidFill && o.profit > 0;
  if (id === 'produits') return real && LEGAL_GOODS.includes(g) && !S.goods?.[g] ? 1 : 0;
  if (id === 'ponctuel') return o.kind === 'contract' && st.t + (o.days * 1.15 + 2) * D <= o.c.deadline ? 1 : 0;
  if (id === 'villes') { const t = o.kind === 'trade' && tenderAt(st, o.to, g, c); return t && qty >= t.qty * HONOURS.cityShare ? 1 : 0; }
  if (id === 'glace') return real && (ICE.has(ship.port) || ICE.has(o.to)) ? 1 : 0;
  if (id === 'ports') { const done = c.portsServed || []; return (done.includes(ship.port) ? 0 : 1) + (o.to !== ship.port && !done.includes(o.to) ? 1 : 0); }
  if (id === 'coup') return Math.max(0, o.profit - RECORDS.coup.value(st, c));
  return 0;
}
// La part de l'échelle « Compagnie légendaire » (closeness.js) qu'un voyage fait gagner sur un record pas encore à soi :
// ses unités rapportées à ce qu'il en faut, aux points d'une place de record pas encore tenue (closeness.js
// ROAD.legend.chase : dix sur cent, la même valeur qu'avant l'échelle à points fixes, où cinq records faisaient la moitié
// de l'échelle) ; « Toutes les escales » et « Tout l'avenir à bord » comptent pour deux (recordWeight, comme la victoire).
export function recordGain(x, ship, o, id) {
  const h = recordHolder(x.st, id);
  if (h?.holder === x.cid || (RECORDS[id].binary && h && !x.st.companies[h.holder]?.bankrupt)) return 0; // à soi, ou une collection chez un autre
  const u = recordUnits(x, ship, o, id);
  if (!(u > 0)) return 0;
  const need = recordNeed(x.st, id, x.cid), left = Math.max(0, need - RECORDS[id].value(x.st, x.c));
  return (Math.min(u, left) / need) * (ROAD.legend.chase / 100) * recordWeight(id);
}

// Qui contrer, et avec quel effort ? x.mem.counter = { by, kind, e, record? } ou null.
export function watch(x) {
  const { st } = x;
  if (st.t - (x.mem.counterT ?? -1e9) < COUNTER.every * D) return;
  x.mem.counterT = st.t;
  const F = threatTo(st, x.c);
  if (!F) { x.mem.counter = null; return; }
  const clock = clockOf(st, F.c);
  const e = clock ? 1 : Math.max(0, Math.min(1, (F.frac - LEAD_RULE.front) / (COUNTER.full - LEAD_RULE.front)));
  const k = { by: F.c.id, kind: F.kind, e, clock };
  if (F.kind === 'legend') k.record = recordToBeat(x, F.c.id);
  const was = x.mem.counter;
  x.mem.counter = k;
  if (!was || was.by !== k.by || was.kind !== k.kind) {
    x.note(`contre ${counterText(x)}`);
    leaderSay(st, x.c, F.c, 'counter', { goal: VICTORY_INFO[F.kind].name }); // un dirigeant prévient le joueur qu'il contre
  }
}
// Le record qu'il tient et qu'on approche le plus (pas une collection, elle reste à son premier détenteur ; ni « Le grand
// capitaine », qui ne se gagne qu'une fois l'an).
function recordToBeat(x, by) {
  const held = recordsHeld(x.st, by);
  let id = null, r = -1;
  for (const k of held) { if (RECORDS[k]?.binary || RECORDS[k]?.yearly) continue; const v = recordReach(x.st, k, x.c); if (v > r) { r = v; id = k; } }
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
// « Compagnie légendaire » : le record visé, comme le cerveau de la légende (recordGain). « Seul maître à bord » ne se
// contre pas voyage par voyage : par le QG stratégique (counterDay).
export function counterGain(x, ship, o) {
  const k = x.mem.counter;
  if (!k || !countering(x, ship)) return 0;
  if (k.kind === 'legend' && k.record) return recordGain(x, ship, o, k.record) * (1 + k.e);
  return 0;
}
// Vers où repositionner un navire de l'escouade (en plus des contrats).
export function counterReposition(x, ship, p) {
  const k = x.mem.counter;
  if (!k || !countering(x, ship)) return 0;
  if (k.kind === 'legend' && k.record === 'glace') return ICE.has(p) ? 3 : 0;
  if (k.kind === 'legend' && k.record === 'ports') return (x.c.portsServed || []).includes(p) ? 0 : 2;
  return 0;
}
// Chaque jour : les gestes qui ne sont pas des voyages (QG stratégique, douane, achats pour un record).
export function counterDay(x) {
  const k = x.mem.counter;
  if (!k) return;
  const { st } = x, F = st.companies[k.by];
  if (!F || F.bankrupt) { x.mem.counter = null; return; }
  // Le coup qui vise son chemin, dès qu'il arrête quelque chose, une à trois sortes selon l'effort.
  x.warMove(F, MOVE_OF[k.kind], 1 + Math.round(2 * k.e));
  if (k.kind === 'shadow') {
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
