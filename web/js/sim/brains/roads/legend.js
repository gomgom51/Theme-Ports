// « Compagnie légendaire », nouvel expert (sim/brains/planner.js) : cinq places de record tenues six mois (règles :
// sim/victory.js, sim/honours.js RECORDS).
// - Les collections (Toutes les escales et Tout l'avenir à bord comptent pour deux) restent au premier qui les complète :
//   elles se remplissent en chemin dès le premier jour, un port nouveau ou une marchandise nouvelle étant un pas comme un
//   autre, payé au prix du moment. Elles suffisent à gagner.
// - Les records de taille vont à la plus grande flotte : la compagnie grandit d'abord (planner.js growth), et ils ne comptent
//   que quand elle s'en approche (weight).
// - Un navire qui ouvre une famille ou une marchandise d'avenir vaut plus à l'achat (hullGain), et le seul de sa famille ne
//   s'échange pas (swapLoss).
import { PORTS, PORT_IDS } from '../../../data/ports.js';
import { SHIP_TYPES, familyOf } from '../../../data/ships.js';
import { OFFICE_TIERS } from '../../../data/offices.js';
import { GOODS, FUTURE_GOODS } from '../../../data/goods.js';
import { fleetOverhead, fleetFree } from '../../core.js';
import { goodOpen, goodGen } from '../../tech.js';
import { HONOURS, RECORDS, RECORD_IDS, BADGES, badgePlaces, legendCount, recordHolder, recordsHeld, recordWeight, hon } from '../../honours.js';
import { recordReach, ROAD } from '../../closeness.js';
import { VICTORY } from '../../victory.js';
import { proofGain, proofPorts } from '../../proofs.js';
import { imageDefects } from '../../defects.js';
import { recordGain } from '../counter.js';
import { D } from '../base.js';
import { oddParcel } from './parcel.js';

const ICE = new Set(PORT_IDS.filter((p) => PORTS[p].ice)), CHASE = ROAD.legend.chase / 100, BADGE = ROAD.legend.place / 100 / BADGES.per; // un haut fait : la moitié d'une place
const GRUDGE = 0.1; // ce que coûte un chargeur dénoncé (ses contrats pendant quatre mois), en part du bénéfice d'un mois

export const fame = {
  id: 'légendaire', kind: 'legend', homes: ['hambourg'], // initié des appels d'offres : L'ami des villes
  avoidEmbargo: () => false,
  finance: true,
  needs: OFFICE_TIERS[3].min, // une famille de chaque et des coques neuves pour les marchandises d'avenir (planner.js enough)
  init(x) { x.mem = {}; },
  // Deux hauts faits ou méfaits valent un record (sim/honours.js BADGES) : un chargeur malhonnête se dénonce quand le pas vers
  // « Lanceur d'alerte » vaut plus que sa brouille (GRUDGE d'un mois de bénéfice, comme respect.js), tant qu'une place est à prendre.
  denounce(x) {
    const { st, c } = x;
    if (hon(c).deeds.alerte || badgePlaces(st, c) >= BADGES.places || legendCount(st, c) >= VICTORY.legendRecords) return false;
    return x.worthOfGain(BADGE / HONOURS.denounce) > (GRUDGE * Math.max(0, x.yearProfit())) / 12;
  },
  afterLoad: oddParcel,
  mustFix: (x, ship) => imageDefects(ship),
  // Ce que pèse un record dans ses choix : une collection encore libre, toujours ; un record de taille, selon sa portée
  // (au carré : à mi-chemin, un quart), et moitié moins si les collections suffisent déjà.
  weights(x) {
    const { st, cid, c } = x, day = Math.floor(st.t / (7 * D));
    if (x._w?.day === day) return x._w.v;
    const v = {}, held = recordsHeld(st, cid);
    const taken = (id) => { const h = recordHolder(st, id); return !!h && h.holder !== cid && !st.companies[h.holder]?.bankrupt; };
    const free = badgePlaces(st, c) + RECORD_IDS.filter((id) => RECORDS[id].binary && (held.includes(id) || !taken(id))).reduce((a, id) => a + recordWeight(id), 0);
    for (const id of RECORD_IDS) {
      if (held.includes(id)) v[id] = 0;
      else if (RECORDS[id].binary) v[id] = taken(id) ? 0 : 1;
      else v[id] = recordReach(st, id, c) ** 2 * (free >= VICTORY.legendRecords ? 0.5 : 1);
    }
    x._w = { day, v };
    return v;
  },
  gain(x, ship, o) {
    const W = this.weights(x);
    let g = proofGain(x.st, x.c, ship, o);
    for (const id of RECORD_IDS) if (W[id] > 0) g += recordGain(x, ship, o, id) * W[id];
    return g;
  },
  // Un port qui manque, atteint à vide : le chargement qu'il y prendra comptera (la moitié du pas) ; un port nommé par une
  // enquête ; un port arctique tant que Le brise-glace se vise.
  pull(x, ship, p, o) {
    if (o && o.kind !== 'empty') return 0;
    const W = this.weights(x);
    return (proofPorts(x.c).includes(p) ? CHASE * 0.5 : 0) + (W.glace > 0.1 && ICE.has(p) ? (CHASE / HONOURS.ice) * W.glace * 0.5 : 0)
      + (W.ports && !(x.c.portsServed || []).includes(p) ? ((CHASE * recordWeight('ports')) / RECORDS.ports.min()) * 0.5 : 0);
  },
  // Tout l'avenir à bord : les marchandises ouvertes qu'il n'a pas encore portées et qu'aucune de ses coques ne peut prendre.
  futureMissing(x) {
    const done = hon(x.c).solid?.future || {}, hulls = [...x.ships, ...x.st.orders.filter((o) => o.owner === x.cid)];
    return FUTURE_GOODS.filter((g) => goodOpen(x.st, g) && !(done[g] > 0) && !hulls.some((s) => (s.gen || 0) >= goodGen(g) && SHIP_TYPES[s.type].holds.some((h) => GOODS[g].holds.includes(h))));
  },
  opens(x, type, gen) { return this.futureMissing(x).filter((g) => gen >= goodGen(g) && SHIP_TYPES[type].holds.some((h) => GOODS[g].holds.includes(h))).length; },
  hullGain(x, l) {
    const W = this.weights(x);
    let g = 0;
    if (W.familles && !x.ships.some((s) => familyOf(s.type) === familyOf(l.type))) g += CHASE / HONOURS.families;
    if (W.avenir) g += (this.opens(x, l.type, l.gen || 0) * CHASE * recordWeight('avenir')) / HONOURS.future;
    return g;
  },
  swapLoss(x, s) {
    const alone = x.ships.filter((o) => familyOf(o.type) === familyOf(s.type)).length < 2;
    return alone && (this.weights(x).familles || recordsHeld(x.st, x.cid).includes('familles')) ? x.worthOfGain((2 * CHASE) / HONOURS.families) + 1e6 : 0;
  },
  keepShip(x, s) { return this.weights(x).familles > 0 && x.ships.filter((o) => familyOf(o.type) === familyOf(s.type)).length < 2 && x.fleetCount() >= HONOURS.families; },
  honoursAhead(x) { // les places de record qu'il peut encore prendre dans l'année
    const W = this.weights(x);
    return RECORD_IDS.reduce((a, id) => a + (W[id] > 0 && recordReach(x.st, id, x.c) > 0.6 ? recordWeight(id) : 0), 0);
  },
  keepWorking(x) { return this.weights(x).armada > 0.5; },
  day(x) {
    if (x.retire.keys().length) return; // un échange à la fois
    const W = this.weights(x), ships = x.ships;
    if (W.familles) {
      const have = new Set(ships.map((s) => familyOf(s.type)));
      if (have.size < HONOURS.families) {
        const twice = x.fleetCount() >= x.shipTarget() ? ships.filter((s) => ships.filter((o) => familyOf(o.type) === familyOf(s.type)).length > 1).sort((a, b) => x.shipYearly(a) - x.shipYearly(b))[0] : null;
        if ((twice || x.fleetCount() < x.shipTarget()) && x.buyPlan((l) => !have.has(familyOf(l.type)), { swap: twice, why: 'familles' })) return;
      }
    }
    if (W.avenir && this.futureMissing(x).length && x.buildPlan((l) => this.opens(x, l.type, l.gen) > 0, { why: 'avenir' })) return;
    // L'Armada : des navires qui paient, le temps de la tenir, quand le bénéfice en porte les frais.
    if (W.armada > 0.4) {
      const n = Math.max(HONOURS.armada, (recordHolder(x.st, 'armada')?.value || 0) + 1), extra = (fleetOverhead(n, fleetFree(x.st, x.cid)) - fleetOverhead(ships.length, fleetFree(x.st, x.cid))) * 12;
      if (ships.length < Math.min(n, x.shipTarget()) && extra < x.yearProfit() * 0.3) x.buyPlan(() => true, { why: 'Armada', months: HONOURS.armadaDays / 30 });
    }
  },
  marks(x) {
    for (const id of recordsHeld(x.st, x.cid)) x.mark(`rec_${id}`);
    if (x.c.legendHold) x.mark('holdStart');
  },
};
