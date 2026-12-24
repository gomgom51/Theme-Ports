// « La plus respectée », nouvel expert (sim/brains/planner.js) : la réputation à 100, cinq hauts faits, le niveau 3, tenus
// six mois (règles : sim/victory.js, sim/honours.js DEEDS, sim/core.js VIRTUE_SOURCES, sim/trust.js).
// - La compagnie grandit d'abord, comme toutes : la part de son bénéfice qui va à la réputation monte quand un dollar remis
//   dans la flotte rapporte moins (planner.js growth), et un point de vertu se paie au prix du moment (M.pi).
// - Les deux hauts faits « propres » (Mers propres : rien de ☣ ; Le Juste : rien de gris) se décident une fois par mois : ce
//   que la compagnie laisserait en renonçant à ce travail (seen), face à ce que la route peut payer (commit).
// - Un pas vers un haut fait (une aide, un chargeur fidèle, un équipage formé) se paie comme les autres pas ; un appel d'aide
//   attire un navire libre même s'il est loin (pull).
// - Pendant les six mois de tenue, rien qui coûte ou risque un point.
import { SHIP_TYPES } from '../../../data/ships.js';
import { OFFICE_TIERS } from '../../../data/offices.js';
import { GOODS, OIL_GOODS } from '../../../data/goods.js';
import * as eco from '../../economy.js';
import { standing, oilVirtueLoss, slowVirtue, virtueCap, shipsOf } from '../../core.js';
import { hon, HONOURS, deedCount, justAtRisk } from '../../honours.js';
import { pointsEarned, XP_STEPS } from '../../crew.js';
import { aidVirtue, aidCompletes } from '../../dark.js';
import { tipDark, tipDarkCheck, TIP_DARK } from '../../plots.js';
import { payBlock, payReef, reefName } from '../../reefs.js';
import { REEF } from '../../../data/reefs.js';
import { VICTORY } from '../../victory.js';
import { ROAD } from '../../closeness.js';
import { dateOf } from '../../util.js';
import { reputation } from '../reputation.js';
import { D, YEAR } from '../base.js';

const R = ROAD.reputation, POINT = R.rep / (100 - R.from) / 100, DEED = R.deed / 100; // un point de réputation, un haut fait, sur la route
const dirty = (g) => (GOODS[g]?.pollution || 0) >= 0.2; // ☣ : ce qui remet « Mers propres » à zéro
const goodOf = (o) => (o.kind === 'contract' ? o.c.good : o.good);
const grey = (ship, o) => eco.isEmbargoedPort(ship.port) || eco.isEmbargoedPort(o.to);
const cleanHull = (type) => SHIP_TYPES[type].holds.some((h) => !['liquide', 'chimique'].includes(h));
const monthOf = (st) => { const d = dateOf(st.t); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
const RISKY = 3;      // un point pendant la tenue vaut trois fois plus
const PAY = 0.6;      // la part de la bourse du mois que les deux renoncements peuvent prendre ensemble

// Les calculs de règles viennent du cerveau d'avant (ce qu'un voyage rapporte en points, lift, gain, le salon) ; ses choix, non.
export const respect = Object.assign(Object.create(reputation), {
  id: 'respectée', kind: 'reputation', homes: ['vancouver', 'auckland', 'sydney'],
  knobs: { repairBelow: 74, repairTo: 95 },
  needs: OFFICE_TIERS[VICTORY.repLevel].min * 1.5, // planner.js enough
  init(x) { x.mem = { rep: [] }; },
  avoidEmbargo: () => false, // compté au voyage (loss, taxOf)
  keep: null, slow: null, shipHook: null, buyFilter: null, shipWish: null, keepShip: null, afterLoad: null, skip: null,
  deedTarget(x, id) { return !hon(x.c).deeds[id] && deedCount(x.c) < VICTORY.repDeeds; },
  // Un point de vertu : au prix d'un point de route quand la vertu tient la réputation, de moins en moins quand elle dépasse
  // la confiance (elle ne compte plus que comme réserve).
  virtueCost(x) {
    const s = standing(x.c), over = Math.max(0, s.virtue - s.confidence - 2);
    const low = s.virtue < 50 ? 1 + (50 - s.virtue) / 25 : 1; // tombée bas, elle se regagne lentement
    return x.worthOfGain(POINT) * low * Math.max(0.15, Math.exp(-over / 8)) * (x.c.repHold ? RISKY : 1);
  },
  // Renoncer à un travail (mers : ☣ ; mains : gris) : décidé chaque mois (commit), tenu tant que le haut fait manque.
  gives(x, k) { return !!x.mem.vow?.[k]; },
  commit(x) {
    const { st, c, mem } = x, now = monthOf(st), E = (mem.extra ??= {}), rows = Object.entries(E).filter(([m]) => now - m <= 3 && Number(m) < now);
    const flow = Math.max(0, x.yearProfit() / 12) * (x.mind.share || 0) * PAY, H = hon(c), vow = {};
    for (const [k, id] of [['mers', 'merspropres'], ['mains', 'mainspropres']]) {
      const cost = rows.length ? rows.reduce((a, [, r]) => a + (r[k] || 0), 0) / rows.length : Infinity, was = this.gives(x, k);
      // Déjà commencé : tenu tant que le prix ne double pas (chaque jour tenu rapproche le haut fait).
      vow[k] = !(k === 'mers' && H.deeds[id]) && (H.deeds[id] || deedCount(c) < VICTORY.repDeeds) && cost < flow * (was || H.deeds[id] ? 2 : 1);
      if (vow[k] !== was) x.note(vow[k] ? `renonce au travail ${k === 'mers' ? 'polluant' : 'gris'}` : `reprend le travail ${k === 'mers' ? 'polluant' : 'gris'}`);
    }
    mem.vow = vow;
    for (const m of Object.keys(E)) if (now - m > 3) delete E[m];
  },
  // Ce que ce navire laisserait en ne prenant que du travail propre, au compte du mois (choose).
  seen(x, ship, opts) {
    const jobs = opts.filter((o) => (o.kind === 'contract' || o.kind === 'trade') && o.net + (o.loss || 0) > 0).map((o) => ({ o, v: o.money + (o.loss || 0), d: dirty(goodOf(o)) || OIL_GOODS.includes(goodOf(o)), g: grey(ship, o) }));
    if (!jobs.length) return;
    const top = Math.max(...jobs.map((j) => j.v)), row = ((x.mem.extra ??= {})[monthOf(x.st)] ??= { mers: 0, mains: 0 });
    const best = (f) => Math.max(top - 2e6, ...jobs.filter(f).map((j) => j.v));
    row.mers += top - best((j) => !j.d); row.mains += top - best((j) => !j.g);
  },
  loss(x, ship, o) {
    const { st, c } = x, H = hon(c), g = goodOf(o), hold = !!c.repHold;
    let v = 0;
    if (OIL_GOODS.includes(g)) v += oilVirtueLoss(c) * this.virtueCost(x);
    const deed = x.worthOfGain(DEED), need = deedCount(c) < VICTORY.repDeeds;
    if (dirty(g) && !H.deeds.merspropres && need) {
      const y = Math.min(1, (st.t - (H.lastPolluting ?? st.t)) / YEAR / HONOURS.seasYears);
      v += deed * (this.gives(x, 'mers') ? Math.max(0.35, y) : y);
    }
    if (dirty(g) && hold) v += deed * 0.2; // une marée noire pendant la tenue
    if (grey(ship, o)) {
      if (justAtRisk(c)) v += deed + HONOURS.justLoss * this.virtueCost(x);
      else if (need) { const y = Math.min(1, (st.t - (H.lastDirty || 0)) / YEAR / HONOURS.handsYears); v += deed * (this.gives(x, 'mains') ? Math.max(0.35, y) : y); }
    }
    // Un contrat sans marge : le retard coûte de la confiance, et remet « Sans tache » à zéro.
    if (o.kind === 'contract') {
      const spare = (o.c.deadline - st.t) / D - o.days * 1.1, p = spare > 3 ? 0.01 : spare > 1 ? 0.08 : 0.3;
      v += p * (x.worthOfGain(POINT) * 2 * (hold ? RISKY : 1) + (!H.deeds.sanstache && need ? deed * Math.min(1, (st.t - H.cleanSince) / D / HONOURS.cleanDays) : 0));
    }
    return v;
  },
  // Un appel d'aide qu'un navire libre peut encore servir : son pas de haut fait et sa vertu, tant qu'aucun autre n'y va.
  calls(x) {
    const day = Math.floor(x.st.t / D);
    if (x._calls?.day !== day) {
      const at = {};
      for (const k of x.st.contracts) if (k.charity && k.takenBy === null) (at[k.from] ??= []).push(k);
      x._calls = { day, at };
    }
    return x._calls.at;
  },
  pull(x, ship, p, o) {
    if (o && o.kind !== 'empty') return 0;
    const { st, c } = x, list = this.calls(x)[p];
    if (!list?.length || !this.aidLeft(x)) return 0;
    const going = x.ships.filter((s) => s.id !== ship.id && !s.cargo && (s.voyage?.to === p || s.port === p)).length;
    const mine = list.filter((k) => eco.holdFor(ship.type, k.good) && k.qty <= SHIP_TYPES[ship.type].dwt && (k.expires ?? k.deadline) > st.t + ((o?.days ?? 5) + 1.5) * D);
    if (mine.length <= going) return 0;
    return 0.6 * Math.max(...mine.map((k) => (this.deedTarget(x, 'aide') ? ((aidCompletes(st, c, k) ? HONOURS.aidFull : 1) / HONOURS.aid) * DEED : 0) + this.lift(x, aidVirtue(st, c, k) * (1 - standing(c).virtue / 110))));
  },
  aidLeft(x) { return this.deedTarget(x, 'aide') || standing(x.c).virtue < virtueCap(x.c) - 1; },
  // L'allure lente rapporte de la vertu : ce qu'elle vaut entre dans le choix de la vitesse (planner.js pace).
  slowGain(x, ship, v, days) {
    const s = standing(x.c);
    if (s.virtue >= virtueCap(x.c) - 0.5) return 0;
    return slowVirtue(x.c, v, SHIP_TYPES[ship.type].speed, days) * this.virtueCost(x);
  },
  // Une coque qui ne porte que du travail polluant vaut moins, et presque rien une fois ce travail abandonné.
  hullK(x, l) { return cleanHull(l.type) ? 1 : this.gives(x, 'mers') ? 0.2 : 0.8; },
  // Un équipage formé part avec son navire (« École de la mer »).
  swapLoss(x, s) { return this.deedTarget(x, 'ecole') ? x.worthOfGain((DEED / HONOURS.school) * Math.min(1, pointsEarned(s) / XP_STEPS.length)) : 0; },
  crewLevel: (x, sh) => (SHIP_TYPES[sh.type].price >= 40 ? 2 : 1),
  respectAhead(x) { const h = x.mem.rep || []; return h.length > 6 ? Math.max(3, ((x.c.reputation - h[0]) * 9) / (h.length - 1)) : 5; },
  day(x) {
    const now = monthOf(x.st);
    if (x.mem.planM !== now) {
      x.mem.planM = now;
      x.mem.rep = [...(x.mem.rep || []), x.c.reputation].slice(-13);
      this.commit(x);
    }
    // Un récif gris à replanter : sa vertu, au prix du moment (sim/reefs.js).
    const s = standing(x.c), room = Math.min(REEF.payVirtue, virtueCap(x.c) - s.virtue);
    if (room > 1 && x.spendable() >= REEF.pay && room * this.virtueCost(x) > REEF.pay) {
      const id = Object.keys(x.st.reefs || {}).find((r) => !payBlock(x.st, x.c, r));
      if (id && payReef(x.st, x.c, id).ok) { x.spend(REEF.pay, 'récifs'); x.note(`fait replanter un récif : ${reefName(id)}`); }
    }
    // Une cargaison noire d'une compagnie de la liste : prévenir la douane (vertu, ordre des mers), quand la bourse le paie.
    for (const r of x.st.companies) {
      if (r.id === x.cid || r.bankrupt || !r.blacklisted || x.spendable() < TIP_DARK.price) continue;
      const sh = shipsOf(x.st, r.id).find((s) => s.dark && !tipDarkCheck(x.st, x.cid, s));
      if (sh && tipDark(x.st, x.cid, sh.id).ok) { x.spend(TIP_DARK.price, 'dénonciations'); x.note(`dénonce la cargaison noire du ${sh.name} (${r.name})`); }
    }
  },
});
