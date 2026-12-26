// « La plus respectée », nouvel expert (sim/brains/planner.js) : la réputation à 100, cinq hauts faits, le niveau 3, tenus
// six mois (règles : sim/victory.js, sim/honours.js DEEDS, sim/core.js VIRTUE_SOURCES, sim/trust.js).
// - La compagnie grandit d'abord, comme toutes : la part de son bénéfice qui va à la réputation monte quand un dollar remis
//   dans la flotte rapporte moins (planner.js growth), et un point de vertu se paie au prix du moment (M.pi).
// - Les deux hauts faits « propres » (Mers propres : rien de ☣ ; Le Juste : rien de gris) se tiennent quand elle peut se le
//   permettre (commit) : petite, elle prend tous les travaux, pétrole et colis de passage compris ; riche, une cargaison sale de
//   temps en temps ne vaut plus les deux ans qu'elle remet à zéro. Aux 48 parties du 2026-12-25, elle avait 20 M$ à deux ans quand les
//   trois autres en avaient 37 à 46 : aucun colis, trois fois moins de pétrole, et un renoncement qu'elle croyait presque gratuit,
//   parce qu'elle ne comptait que ses navires du jour, pas ceux qu'elle s'interdisait d'acheter (blocked).
// - Un pas vers un haut fait (une aide, un chargeur fidèle, un équipage formé) se paie comme les autres pas ; un appel d'aide
//   attire un navire libre même s'il est loin (pull).
// - Les concurrents sèment le doute dès le cinquième haut fait (sim/warroom.js moveBites) : le service de presse est en place avant
//   (press ; aux 48 parties, trois fois sur seize seulement).
// - Pendant les six mois de tenue, rien qui coûte ou risque un point.
import { SHIP_TYPES } from '../../../data/ships.js';
import { PORTS } from '../../../data/ports.js';
import { OFFICE_TIERS } from '../../../data/offices.js';
import { GOODS, OIL_GOODS } from '../../../data/goods.js';
import * as eco from '../../economy.js';
import * as act from '../../actions.js';
import { piracyRisk, piracyNow, guardQuote, boardedCost } from '../../piracy.js';
import { hasCitadel, installEquipment } from '../../equipment.js';
import { TECH_TRUST } from '../../../data/tech.js';
import { EQUIPMENT } from '../../../data/equipment.js';
import { genNow, isElectric } from '../../tech.js';
import { TRUST, standing, oilVirtueLoss, slowVirtue, virtueCap, shipsOf, netWorth, levelOf } from '../../core.js';
import { hon, HONOURS, DEEDS, DEED_IDS, deedCount, justAtRisk } from '../../honours.js';
import { pointsEarned, XP_STEPS } from '../../crew.js';
import { aidVirtue, aidOpen } from '../../dark.js';
import { FREE, aidStep, freeOp } from '../../freeport.js';
import { tipDark, tipDarkCheck, TIP_DARK } from '../../plots.js';
import { DENOUNCE_REP, denounceK } from '../../clients.js';
import { SHOW } from '../../boatshow.js';
import { payBlock, payReef, reefName } from '../../reefs.js';
import { REEF } from '../../../data/reefs.js';
import { VICTORY } from '../../victory.js';
import { WAR, defenceOn, defencePrice, buyDefence } from '../../warroom.js';
import { ROAD } from '../../closeness.js';
import { trustTarget } from '../../trust.js';
import { dateOf } from '../../util.js';
import { reputation } from '../reputation.js';
import { D, YEAR, m } from '../base.js';
import { PLAN } from '../planner.js';
import { oddParcel } from './parcel.js';

const R = ROAD.reputation, POINT = R.rep / (100 - R.from) / 100, DEED = R.deed / 100; // un point de réputation, un haut fait, sur la route
const dirty = (g) => (GOODS[g]?.pollution || 0) >= 0.2; // ☣ : ce qui remet « Mers propres » à zéro
const goodOf = (o) => (o.kind === 'contract' ? o.c.good : o.good);
const grey = (ship, o) => eco.isEmbargoedPort(ship.port) || eco.isEmbargoedPort(o.to);
const cleanHull = (type) => SHIP_TYPES[type].holds.some((h) => !['liquide', 'chimique'].includes(h));
const monthOf = (st) => { const d = dateOf(st.t); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
const FREE_LEFT = 1;  // les points de route d'une cargaison d'un port à libérer : l'argent est déjà payé, une seule manque et il est perdu
const TRIP = 30;      // les jours d'un navire pour en apporter une, de son port à celui du gang
const SHARE = 0.15;   // au plus cette part du bénéfice du mois va à la réputation
const HIJACK = 3;     // les points de confiance d'un navire détourné (sim/piracy.js)
const RAIDS = 0.08;   // les détournements par navire et par an, à peu près (parties du 2026-12-25 : un ou deux par an pour dix à quinze navires)
const LATE = 2.7;     // ceux d'un retard ordinaire (sim/economy.js lateTrust)
const KEEP = 2;       // un renoncement commencé se garde jusqu'à ce prix-là
const SPARE = 2;      // la cible de confiance visée au-dessus de 100 : une livraison n'en rapproche que d'un quarantième
const RISKY = 3;      // un point pendant la tenue vaut trois fois plus, gagné ou perdu
const LAST = 0.025;   // le prix d'un point de route, en part de la compagnie, quand il ne manque plus que la réputation
const KEPT = [66, 74]; // passer au chantier sous cet état : petite (comme toutes, base.js), et une fois riche
const GRUDGE = 0.1;   // ce que coûte un chargeur dénoncé (ses contrats pendant quatre mois), en part du bénéfice d'un mois
const VOW = [0, 0.3]; // ce qu'un renoncement (Mers propres, Le Juste) peut coûter, en part du bénéfice : petite, et une fois assez riche ; le double près du but

// Les calculs de règles viennent du cerveau d'avant (ce qu'un voyage rapporte en points, lift, gain, le salon) ; ses choix, non.
export const respect = Object.assign(Object.create(reputation), {
  id: 'respectée', kind: 'reputation', homes: ['vancouver', 'auckland', 'sydney'],
  needs: OFFICE_TIERS[VICTORY.repLevel].min * 1.5, // planner.js enough
  init(x) { x.mem = { rep: [], vow: { mers: false, mains: false } }; },
  avoidEmbargo: () => false, // compté au voyage (loss, taxOf)
  keep: null, slow: null, buyFilter: null, shipWish: null, keepShip: null, skip: null,
  // Un colis de passage, comme les autres chemins (parcel.js) : tant qu'elle n'a pas renoncé au travail gris, au prix de ce qu'il
  // remet à zéro vers « Le Juste ».
  afterLoad(x, ship, o) { if (!x.c.repHold && !this.gives(x, 'mains')) oddParcel(x, ship, o, this.handsLoss(x)); },
  deedTarget(x, id) { return !hon(x.c).deeds[id] && deedCount(x.c) < VICTORY.repDeeds; },
  // La réputation s'achète peu : elle vient des voyages (à l'heure, propres) et des hauts faits, et le reste de la route est de
  // l'argent (niveau 3). Une grosse part du bénéfice, ou un point payé trop cher, arrêtait la croissance sans la rapprocher : la
  // part reste petite, monte avec l'argent que demande la route (ready), et un point a son propre plafond (price).
  // Dénoncer un chargeur brouille avec lui quatre mois, et le salon naval prend un navire des semaines : au prix d'un point de route,
  // comme le reste. À huit compagnies d'essai par graine (2026-12-25), la valeur à deux ans doublait sans l'un ou sans l'autre.
  denounce(x) {
    const { st, c } = x, step = this.deedTarget(x, 'alerte') ? x.worthOfGain(DEED / HONOURS.denounce) : 0;
    return step + DENOUNCE_REP * denounceK(st, c) * this.virtueCost(x) > (GRUDGE * Math.max(0, x.yearProfit())) / 12;
  },
  mustShow(x) {
    return !hon(x.c).deeds.pavois && x.ships.length > 0 && x.worthOfGain(DEED / HONOURS.pavois) > (Math.min(...x.ships.map((s) => Math.max(0, x.shipYearly(s)))) * SHOW.aiLead) / 365;
  },
  // De quoi y mettre, de 0 à 1 : l'argent que demande la route, et moitié moins sous la menace d'un rachat (planner.js enough).
  // Grandir protège du rachat, mais la victoire aussi : à quatre hauts faits, une compagnie menacée trois ans n'y mettait plus rien.
  ready: (x) => (x.wealth() + x.enough()) / 2,
  // Le plafond monte avec la fortune : dix fois ce que demande la route, l'argent ne sert plus qu'à la réputation. Le niveau et les
  // cinq hauts faits acquis, il ne manque que 100 à atteindre et à tenir : un point vaut au moins LAST de la compagnie. Sans cela,
  // une flotte de négoce livrait trop peu de contrats, et sa confiance flottait trois ans entre 91 et 100.
  price(x) {
    const rich = Math.max(0, Math.min(1, Math.log10(Math.max(1, x.assets() / this.needs)))), ready = this.ready(x);
    const last = deedCount(x.c) >= VICTORY.repDeeds && levelOf(x.c) >= VICTORY.repLevel;
    return [last ? Math.max(0.001, LAST * ready) : 0.001, Math.max(last ? LAST : 0, 0.005 + 0.035 * rich * ready)];
  },
  monthShare(x, v) { return Math.min(v, SHARE) * this.ready(x); },
  // La protection anti-pirates au premier chantier où le navire est vide, avant de repartir (un navire détourné coûte sa rançon et
  // trois points de confiance, sim/piracy.js), quand elle rapporte par an ce que rapporterait son prix dans les cales. Vrai : il reste au chantier.
  shipHook(x, ship) {
    if (hasCitadel(ship) || !PORTS[ship.port].repair) return false;
    const price = EQUIPMENT.citadelle.price(SHIP_TYPES[ship.type]), hit = boardedCost(x.st, ship) + this.slip(x, HIJACK) * x.worthOfGain(POINT);
    return RAIDS * hit > price * PLAN.grow && x.c.cash > x.floor() + 2 * price && installEquipment(x.st, ship.id, 'citadelle').ok;
  },
  // Un faux pas coûte deux fois : ses points, puis la fiabilité face au marché, qui baisse la cible de confiance pour des mois
  // (sim/trust.js rivalsGap ; la moitié, puisqu'elle s'oublie avant que la confiance l'ait toute suivie).
  slip: (x, pts) => pts + 0.5 * Math.min(TRUST.maxSlip, pts / TRUST.slip) * (TRUST.rivals / ((x.c.rel?.d || 0) + TRUST.prior)),
  tank: 1.12, // un plein plus large : une panne sèche en mer coûte un point, et le fuel reste à bord
  // Les pirates sur ce trajet : la chance d'une attaque, de la repousser sans et avec gardes (sim/piracy.js), et ce que coûte un
  // abordage : la rançon, et la confiance d'un navire détourné (avec la protection à bord, un pillage n'en coûte pas).
  raid(x, ship, to, speed) {
    const { st, c, ctx } = x, day = Math.floor(st.t / D), key = `${ship.id}>${ship.port}>${to}`;
    if (x._raids?.day !== day) x._raids = { day, at: {} };
    if (key in x._raids.at) return x._raids.at[key];
    const plan = act.planVoyage(st, ctx, ship, to, speed), P = piracyNow(st, ship), bare = plan.error ? null : piracyRisk(ship, plan.route, speed, c, 1, P);
    if (!bare) return (x._raids.at[key] = null);
    const safe = piracyRisk(ship, plan.route, speed, c, 1, P, true), price = guardQuote(plan.route, speed, P).price;
    const hit = boardedCost(st, ship) + (hasCitadel(ship) ? 0 : this.slip(x, HIJACK) * x.worthOfGain(POINT) * (c.repHold ? RISKY : 1));
    const alone = bare.attack * (1 - bare.repel) * hit, held = bare.attack * (1 - safe.repel) * hit + price;
    return (x._raids.at[key] = { guards: held < alone, cost: Math.min(alone, held) });
  },
  guards(x, ship, to, speed) { return !!this.raid(x, ship, to, speed)?.guards; },
  // Le gain d'un voyage du cerveau d'avant, plus la confiance d'un contrat livré à l'heure (sim/trust.js onTimeTrust : un pas vers la
  // cible). Une flotte de négoce ne livre presque pas de contrats : à cinq hauts faits, sa confiance restait à 80 pour une cible près de 100.
  gain(x, ship, o) {
    const g = reputation.gain.call(this, x, ship, o);
    if (o.kind !== 'contract') return g;
    const s = standing(x.c), T = x._trust?.t === x.st.t ? x._trust.v : (x._trust = { t: x.st.t, v: trustTarget(x.st, x.c).value }).v;
    // Après un doute semé, chaque livraison à l'heure rend aussi sa part de ce qu'il a pris (sim/core.js answerDoubt).
    return g + this.lift(x, 0, TRUST.step * Math.max(0, T - s.confidence) + (x.c.rumor?.each || 0)) * (1 - this.lateRisk(x, o)) * (x.c.repHold ? RISKY : 1);
  },
  // Le risque d'arriver en retard, selon les jours de marge (avaries, pirates, attente à quai) : aux parties du 2026-12-25, une
  // compagnie riche avait moins d'un retard par an. Compté trop haut, un contrat coûtait plus qu'il ne rapportait, et la flotte n'en prenait plus.
  lateRisk(x, o) { const spare = (o.c.deadline - x.st.t) / D - o.days * 1.1; return spare > 8 ? 0.004 : spare > 4 ? 0.01 : spare > 2 ? 0.05 : 0.25; },
  // Un point de vertu : au prix d'un point de route quand la vertu tient la réputation, de moins en moins quand elle dépasse
  // la confiance (elle ne compte plus que comme réserve).
  virtueCost(x) {
    const s = standing(x.c), over = Math.max(0, s.virtue - s.confidence - 2);
    const low = s.virtue < 50 ? 1 + (50 - s.virtue) / 25 : 1; // tombée bas, elle se regagne lentement
    return x.worthOfGain(POINT) * low * Math.max(0.15, Math.exp(-over / 8)) * (x.c.repHold ? RISKY : 1);
  },
  // Renoncer à un travail (mers : ☣, pour « Mers propres » ; mains : gris, pour « Le Juste ») : tant que ce qu'il rapporterait
  // en plus par mois (moyenne de six) reste sous VOW du bénéfice. Petite, elle n'y renonce que pour presque rien : elle
  // grandit d'abord ; plus l'argent suffit à la route (ready), plus elle y met. Une seule cargaison remet
  // deux ans à zéro : c'est tenu, ou ce n'est rien. Les ports et les marchandises d'un travail laissé
  // sortent des tables (goodBlocked, portBlocked) : la flotte s'achète et se place sans lui.
  gives(x, k) { return x.mem.trial?.[k] ?? !!x.mem.vow?.[k]; },
  vowKey(x) { return `${this.gives(x, 'mers') ? 1 : 0}${this.gives(x, 'mains') ? 1 : 0}${x.c.repHold ? 1 : 0}`; },
  goodBlocked(x, g) { return (dirty(g) || OIL_GOODS.includes(g)) && this.gives(x, 'mers'); }, // pendant la tenue, au prix (loss) : interdits d'office, les pétroliers restaient à quai deux ans
  portBlocked(x, ship, p) { return eco.isEmbargoedPort(p) && (!!x.c.repHold || this.gives(x, 'mains')); },
  // Ce qu'un renoncement ferme à la flotte de demain, par mois : le bénéfice du mois remis dans le meilleur navire permis plutôt que dans
  // le meilleur tout court, sur l'année qui vient. Le calcul d'avant ne regardait que la flotte du jour : sans pétrolier, renoncer au
  // pétrole y semblait gratuit.
  blocked(x, vow, k) {
    if (x.fleetCount() >= x.shipTarget()) return 0;
    const P = x.purse(), year = Math.max(0, x.yearProfit()), budget = Math.max(0, x.freeCash() + x.room()) + year / 2;
    const best = (trial) => { x.mem.trial = trial; const r = Math.max(0, ...x.market(budget, { have: P.have + year / 2 }).map((l) => l.gain / l.price)); x.mem.trial = null; return r; };
    return (year / 12) * Math.max(0, best({ ...vow, [k]: false }) - best({ ...vow, [k]: true }));
  },
  // Une fois par mois : ce que toute la flotte gagnerait avec et sans ce travail, lu dans les tables du jour, et ce qu'il lui ferme (blocked).
  commit(x) {
    const { st, c, mem } = x, H = hon(c), old = mem.vow || { mers: false, mains: false }, vow = { ...old }, month = Math.max(netWorth(st, x.cid) * 0.01, x.yearProfit() / 12);
    const rate = (trial) => { mem.trial = trial; const v = x.ships.reduce((a, s) => a + x.sight(s, 'share').rate, 0); mem.trial = null; return v; };
    for (const [k, id] of [['mers', 'merspropres'], ['mains', 'mainspropres']]) {
      const won = !!H.deeds[id], need = deedCount(c) - (won ? 1 : 0) < VICTORY.repDeeds;
      if (!need || (won && k === 'mers')) { vow[k] = false; continue; } // « Mers propres » ne se perd plus ; un haut fait de trop se paie au voyage (loss)
      const C = ((mem.cost ??= {})[k] = [...(mem.cost[k] || []), Math.max(0, rate({ ...vow, [k]: false }) - rate({ ...vow, [k]: true })) * 30 * x.trueK + this.blocked(x, vow, k)].slice(-6)), cost = C.reduce((a, v) => a + v, 0) / C.length;
      const done = won ? 1 : Math.min(1, (st.t - ((k === 'mers' ? H.lastPolluting : H.lastDirty) ?? st.t)) / YEAR / (k === 'mers' ? HONOURS.seasYears : HONOURS.handsYears));
      vow[k] = cost < month * (VOW[0] + (VOW[1] - VOW[0]) * this.ready(x)) * (1 + done) * (old[k] ? KEEP : 1); // repris puis lâché tous les trois mois, il coûtait sans jamais tenir deux ans
      if (vow[k] !== !!old[k]) x.note(`${vow[k] ? 'renonce au' : 'reprend le'} travail ${k === 'mers' ? 'polluant' : 'gris'} (${m(cost)} par mois)`);
    }
    mem.vow = vow;
  },
  // Ce que vaut un haut fait : peu tant que l'argent manque à la route.
  deedWorth(x) { return x.worthOfGain(DEED) * (0.1 + 0.9 * this.ready(x)); },
  // Ce qu'une affaire grise remet à zéro vers « Le Juste », quand il lui faut encore des hauts faits.
  handsLoss(x) { return deedCount(x.c) < VICTORY.repDeeds ? this.deedWorth(x) * Math.min(1, (x.st.t - (hon(x.c).lastDirty || 0)) / YEAR / HONOURS.handsYears) : 0; },
  loss(x, ship, o) {
    const { st, c } = x, H = hon(c), g = goodOf(o), hold = !!c.repHold;
    let v = o.c?.special ? 0 : this.raid(x, ship, o.to, SHIP_TYPES[ship.type].speed)?.cost || 0; // un convoi compte déjà son risque (sim/seajobs.js)
    if (OIL_GOODS.includes(g)) v += oilVirtueLoss(c) * this.virtueCost(x);
    const deed = this.deedWorth(x), need = deedCount(c) < VICTORY.repDeeds;
    if (dirty(g) && !H.deeds.merspropres && need) {
      const y = Math.min(1, (st.t - (H.lastPolluting ?? st.t)) / YEAR / HONOURS.seasYears);
      v += deed * y;
    }
    if (dirty(g) && hold) v += deed * 0.2; // une marée noire pendant la tenue
    if (grey(ship, o)) {
      if (justAtRisk(c)) v += deed + HONOURS.justLoss * this.virtueCost(x);
      else v += this.handsLoss(x);
    }
    // Un contrat sans marge : le retard coûte de la confiance, et remet « Sans tache » à zéro.
    if (o.kind === 'contract') {
      const p = this.lateRisk(x, o);
      v += p * (x.worthOfGain(POINT) * this.slip(x, LATE) * (hold ? RISKY : 1) + (!H.deeds.sanstache && need ? deed * Math.min(1, (st.t - H.cleanSince) / D / HONOURS.cleanDays) : 0));
    }
    return v;
  },
  // Un appel d'aide qu'un navire libre peut encore servir : son pas de haut fait et sa vertu, tant qu'aucun autre n'y va.
  calls(x) {
    const day = Math.floor(x.st.t / D);
    if (x._calls?.day !== day) {
      const at = {};
      for (const k of x.st.contracts) if (k.charity && k.takenBy === null && aidOpen(k, x.cid)) (at[k.from] ??= []).push(k);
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
    return 0.6 * Math.max(...mine.map((k) => (this.deedTarget(x, 'aide') ? (aidStep(st, c, k) / HONOURS.aid) * DEED : 0) + this.lift(x, aidVirtue(st, c, k) * (1 - standing(c).virtue / 110)) + (k.charity.free ? FREE_LEFT / 100 : 0)));
  },
  aidLeft(x) { return !!freeOp(x.st, x.cid) || this.deedTarget(x, 'aide') || standing(x.c).virtue < virtueCap(x.c) - 1; },
  // Libérer un port (reputation.js freeOne) : le pas de haut fait et la vertu, au prix du moment, contre le prix de la police et les
  // voyages à perte (la moitié de ce que gagnent ses navires pendant ces jours).
  freeWorth(x, k, price) {
    const gain = (this.deedTarget(x, 'aide') ? DEED / HONOURS.aid : 0) + this.lift(x, k.virtue);
    return k.virtue >= FREE.aiVirtue && x.worthOfGain(gain) > price + (Math.max(0, x.yearProfit()) / Math.max(1, x.ships.length)) * FREE.cargoes * (TRIP / 365) * 0.5;
  },
  // L'allure lente rapporte de la vertu : ce qu'elle vaut entre dans le choix de la vitesse (planner.js pace).
  slowGain(x, ship, v, days) {
    const s = standing(x.c);
    if (s.virtue >= virtueCap(x.c) - 0.5) return 0;
    return slowVirtue(x.c, v, SHIP_TYPES[ship.type].speed, days) * this.virtueCost(x);
  },
  // Une coque qui ne porte que du travail polluant vaut moins (et rien une fois ce travail laissé : les tables ne le voient plus).
  hullK(x, l) { return cleanHull(l.type) ? 1 : 1 - 0.2 * this.ready(x); },
  // Cinq hauts faits mènent la cible de confiance à 97 : le reste vient d'une flotte récente et du dernier cri (sim/tech.js
  // TECH_TRUST), et d'une fiabilité au-dessus du marché. Un navire vaut donc ce qu'il ajoute à la cible, tant qu'elle ne passe pas 100.
  hullGain(x, l) {
    const T = TECH_TRUST, young = (age) => (age < T.newYears ? 1 : age < T.recentYears ? T.recentShare : 0), dwt = SHIP_TYPES[l.type].dwt;
    const short = 100 + SPARE - trustTarget(x.st, x.c).value;
    if (short <= 0) return 0;
    const all = x.ships.reduce((a, s) => a + SHIP_TYPES[s.type].dwt, 0), now = x.ships.reduce((a, s) => a + SHIP_TYPES[s.type].dwt * young(eco.ageYears(x.st, s)) * (isElectric(s) ? T.electric : 1), 0);
    const share = (k, d) => (d > 0 ? Math.min(1, k / d) : 0), fresh = (l.gen || 0) > 0 && l.gen >= genNow(x.st) && x.ships.filter((s) => (s.gen || 0) >= genNow(x.st)).length * T.latest < T.latestMax;
    return Math.min(short, Math.max(0, T.fleet * (share(now + dwt * young(l.age), all + dwt) - share(now, all)) + (fresh ? T.latest : 0))) * POINT;
  },
  // Un équipage formé part avec son navire (« École de la mer »).
  swapLoss(x, s) { return this.deedTarget(x, 'ecole') ? x.worthOfGain((DEED / HONOURS.school) * Math.min(1, pointsEarned(s) / XP_STEPS.length)) : 0; },
  // Un bon équipage apprend plus vite : une fois l'argent là, tous, tant que « École de la mer » compte.
  // Petite, elle choisit ses équipages comme les autres (base.js crew) : un confirmé sur chaque caboteur mangeait sa croissance.
  crewLevel(x, sh) { const small = 1 - (this.deedTarget(x, 'ecole') ? x.wealth() : this.ready(x) * 0.7), p = SHIP_TYPES[sh.type].price; return p >= 120 * small ? 2 : p >= 55 * small ? 1 : 0; },
  respectAhead(x) { const h = x.mem.rep || []; return h.length > 6 ? Math.max(3, ((x.c.reputation - h[0]) * 9) / (h.length - 1)) : 5; },
  // Le service de presse (sim/warroom.js DEFENCES), avant le cinquième haut fait : dès qu'il ne manque que la fin du dernier, au prix des
  // points qu'un doute prendrait. Payé par la caisse au-dessus de la sécurité : la bourse du plan, souvent vide, l'achetait trop tard.
  press(x) {
    const { st, c } = x, left = VICTORY.repDeeds - deedCount(c);
    if (left > 1 || defenceOn(st, c, 'presse')) return;
    const next = left > 0 ? Math.max(0, ...DEED_IDS.filter((id) => !hon(c).deeds[id]).map((id) => Math.min(1, DEEDS[id].progress(st, c)?.frac || 0))) : 1;
    const saved = 2 * (WAR.doubt[2] - WAR.doubt[1]) * next ** 4, price = defencePrice(st, c.id); // deux doutes dans l'année, un cran de moins chacun
    if (saved * x.worthOfGain(POINT) * RISKY < price || c.cash - x.safety() < price || !buyDefence(st, c.id, 'presse').ok) return;
    x.note(`QG stratégique : service de presse pour un an (${m(price)}), ${deedCount(c)} hauts faits`);
  },
  day(x) {
    const now = monthOf(x.st), ready = this.ready(x);
    x.K.repairBelow = KEPT[0] + (KEPT[1] - KEPT[0]) * ready; // des coques mieux tenues à mesure qu'elle en a les moyens
    if (x.mem.planM !== now) {
      x.mem.planM = now;
      x.mem.rep = [...(x.mem.rep || []), x.c.reputation].slice(-13);
      this.commit(x);
      this.press(x);
      this.freeOne(x);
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
