// Les nombres de la bibliothèque des conseillers (data/advisorbook.js) : les constantes des règles, lues là où elles vivent, et les
// chiffres du moment de la compagnie. Une seule source : un réglage changé change la page. Seul l'écran l'appelle (ui/advisorbook.js).
import { OFFICE_TIERS } from '../data/offices.js';
import { EQUIPMENT } from '../data/equipment.js';
import { DEFECT } from '../data/defects.js';
import { SURVEY } from '../data/ships.js';
import { TRIDENT } from '../data/trident.js';
import { PORT_IDS } from '../data/ports.js';
import { netWorth, shipsOf, ownShips, standing, infamyTotal, repCap, loanRate, creditLimit, seizureLimit, fleetFree, BANK, FLEET, REP_BASE_CAP, STANDING, VIRTUE_SOURCES, activeCompanies } from './core.js';
import { LATE, EMBARGO_PREMIUM } from './economy.js';
import { VICTORY } from './victory.js';
import { HONOURS, IMAGE, BADGES, DEEDS, DEED_IDS, RECORD_IDS, imageFor } from './honours.js';
import { TAKEOVER } from './takeover.js';
import { BLACKLIST } from './shadow.js';
import { CHARITY } from './dark.js';
import { SEIZURE, SANCTION, FINE_SHARE, sanctionFine } from './shady.js';
import { CHEST } from './chest.js';
import { MAFIA } from './mafia.js';
import { ORDER, orderOf, restOf, familyOn, familyEnd } from './order.js';
import { formatDate } from './util.js';
import { GUARDS, PIRACY } from './piracy.js';
import { NAVY } from './navy.js';
import { SUPPLY } from './supplies.js';
import { STUNTS, STUNT_IDS } from './stunts.js';
import { STOWAGE } from './crew.js';
import { WAR } from './warroom.js';
import { WORN, HULL_CHECK, DETENTION, STORM_SINK_BELOW } from './incidents.js';
import { SEAWORTHY } from './insurance.js';
import { EMBARGO_LIFT } from './events.js';
import { FINANCE } from './trade.js';
import { ABANDON, DENOUNCE_REP, GRUDGE_DAYS, TRUSTED } from './clients.js';
import { LOW_RESPECT } from './lowrespect.js';
import { PERKS } from './perks.js';
import { PACT, KIND_NAMES, track, cutShare } from './pact.js';
import { WATCH, WAKE, NOTE_NAMES, promisePace, dayCosts, freightMove, idleDay, idleShip, isIdle, lateRuns, lowNote, rankOf, recentTrips, worstShip } from './advisorwatch.js';
import { nearDeed } from './advisorfacts.js';
import { money, pct, pctOf, numMax1, monthsOf } from './format.js';

const top = TRUSTED.steps[TRUSTED.steps.length - 1];

// Les règles : les mêmes pour tous.
const rules = () => ({
  // La course.
  buyLv: TAKEOVER.minLevel + 1, buySum: money(OFFICE_TIERS[TAKEOVER.minLevel].min), size: numMax1(TAKEOVER.size), clean: TAKEOVER.odds.cleanFrom,
  offerStep: pctOf(TAKEOVER.offerStep), offerPts: Math.round(TAKEOVER.odds.offer * TAKEOVER.offerStep * 100),
  deeds: VICTORY.repDeeds, repLv: VICTORY.repLevel + 1, hold: monthsOf(VICTORY.repHoldDays), navyOps: VICTORY.repNavy, graceDays: VICTORY.repHoldGrace,
  recs: VICTORY.legendRecords, recs1: VICTORY.legendRecords + 1, allRecs: RECORD_IDS.length, allDeeds: DEED_IDS.length, low: VICTORY.shadowOrder, alert: pctOf(VICTORY.alerts[0]),
  stunts: STUNTS.drawn, allStunts: STUNT_IDS.length, photo: STUNTS.photo, img1: pctOf(imageFor(1)), img2: pctOf(imageFor(2)), img3: pctOf(imageFor(3)), imgCap: pctOf(IMAGE.cap),
  per: BADGES.per, trident: TRIDENT.record, gala: TRIDENT.gala.day, warPct: pctOf(WAR.share), leak: Math.round(WAR.leak * 10), underV: WAR.virtue, leakV: WAR.leakVirtue,
  // Records et hauts faits.
  streakN: HONOURS.streak, citiesN: HONOURS.cities, goodsN: HONOURS.goods, famN: HONOURS.families, armadaN: HONOURS.armada, armadaM: monthsOf(HONOURS.armadaDays), armadaD: HONOURS.armadaBusy, armadaFree: PERKS.freeShips, iceN: HONOURS.ice, darkN: HONOURS.dark, parcels: HONOURS.parcels,
  portsN: PORT_IDS.length, repelN: HONOURS.repelled, reportN: HONOURS.denounce, schoolN: HONOURS.school, loyalN: HONOURS.loyal, handsY: HONOURS.handsYears, seasY: HONOURS.seasYears, seasN: HONOURS.seasDeliveries,
  cleanM: monthsOf(HONOURS.cleanDays), cleanLv: HONOURS.cleanLevel + 1, righteous: DEEDS.mainspropres.name, cleanSeas: DEEDS.merspropres.name, spotless: DEEDS.sanstache.name, creditUp: pctOf(PERKS.credit),
  // L'argent et la flotte.
  over: pctOf(BANK.overdraft), heavyAt: pctOf(BANK.near), heavyBy: numMax1(100 * BANK.dear), notice: BANK.noticeDays, days30: 30, debtAt: pctOf(WATCH.debt.back), loanD: FINANCE.dueDays, chestY: CHEST.from + 1, makeGood: numMax1(PACT.makeGood), repHigh: PACT.repHigh,
  cut1: pctOf(cutShare(1)), cut2: pctOf(cutShare(2)), step1: money(FLEET.step), step2: money(2 * FLEET.step), lv2: money(OFFICE_TIERS[1].min), lv3: money(OFFICE_TIERS[2].min), lv4: money(OFFICE_TIERS[3].min), lv5: money(OFFICE_TIERS[4].min),
  lateDay: pctOf(LATE.day), slowAt: pctOf(VIRTUE_SOURCES.slowStart), slowBy: pctOf(0.1), eco: pctOf(1 - EQUIPMENT.economiseur.mods.burn), stow: pctOf(STOWAGE.hold), fdays: WATCH.freight.days,
  gravePts: DEFECT.pts[1], smallPts: DEFECT.pts[0], strict: pct(WORN.below), strictOld: pct(WORN.belowOld), oldAge: WORN.oldAge, insMin: pct(SEAWORTHY), sink: pct(STORM_SINK_BELOW), heldT: -HULL_CHECK.trust, heldMore: pctOf(DETENTION.yard - 1), fake: Math.round(1 / SURVEY.fake.odds),
  // Le nom.
  cap: REP_BASE_CAP, low40: LOW_RESPECT.from, lowPay: pctOf(10 * LOW_RESPECT.perPoint), silver: LOW_RESPECT.perStar, over60: TRUSTED.steps[0][0], topPay: pctOf(top[1]), topAt: top[0], abandon: ABANDON.trust, forgive: STANDING.forgiveTo,
  aidV: CHARITY.rep, rep1: DENOUNCE_REP, grudgeM: monthsOf(GRUDGE_DAYS), oil: VIRTUE_SOURCES.oil, caughtV: SEIZURE.next.virtue, black: BLACKLIST.infamy,
  // Les dangers et l'ombre.
  aidO: ORDER.moves.aid, deedO: ORDER.moves.deed, rest: ORDER.rest, pull: ORDER.pullMonths, ramp: ORDER.ramp, wake: WAKE, lift: EMBARGO_LIFT.at, liftM: EMBARGO_LIFT.months, navyN: NAVY.cargoes, navyUp: NAVY.order, supply: -SUPPLY.order,
  par2: MAFIA.ladder[1].parcel, fav3: MAFIA.ladder[2].favour, dark4: MAFIA.ladder[3].dark, guard: money(GUARDS.day), ransom: pctOf(PIRACY.ask.ship), tenth: pctOf(FINE_SHARE.show), embFine: money(SANCTION.min), embMore: pctOf(EMBARGO_PREMIUM - 1),
});

// La compagnie aujourd'hui. Une valeur null : rien à en dire, le fait ne s'affiche pas.
function today(state, c) {
  const S = standing(c), T = track(state, c), fleet = shipsOf(state, c.id), near = nearDeed(state, c);
  const top1 = activeCompanies(state).filter((r) => r.id !== c.id).sort((a, b) => netWorth(state, b.id) - netWorth(state, a.id))[0];
  const gap = top1 ? netWorth(state, top1.id) - netWorth(state, c.id) : 0;
  const worst = [...fleet].sort((a, b) => a.condition - b.condition)[0], weak = worstShip(state, c), trips = recentTrips(state, c), f = freightMove(state), idle = idleShip(state, c);
  const free = fleetFree(state, c.id), day = dayCosts(c) || fleet.reduce((a, s) => a + idleDay(state, s), 0); // le premier mois : équipages et entretien seulement
  return {
    endless: !state.settings.duration,
    place: rankOf(state, c), of: activeCompanies(state).length, behind: gap > 0 ? money(gap) : null,
    cash: money(c.cash), costs: money(30 * day), seize: money(seizureLimit(state, c)), debt: money(c.debt || 0), limit: money(creditLimit(state, c)), rate: `${numMax1(100 * loanRate(state, c))} %`,
    slots: c.pact?.limit ?? free, ships: ownShips(state, c.id).length, free, pledge: T && KIND_NAMES[T.kind], pace: T && pctOf(promisePace(T)),
    fdown: f && f.d < 0 ? pctOf(-f.d) : null,
    worst: worst?.name ?? null, worstAt: worst && pct(Math.round(worst.condition)), weak: weak?.s.name ?? null, weakGet: weak && pctOf(weak.f.annual), weakMid: weak && pctOf(weak.mid),
    emptyK: trips.empty || null, emptyN: trips.n, emptyCost: money(trips.cost), idle: idle && isIdle(idle.s) && idle.days > 0 ? idle.s.name : null, idleD: idle?.days, idleDay: idle && money(idleDay(state, idle.s)),
    lateK: lateRuns(state, c) || null, nearDeed: near ? DEEDS[near.d].name : null, nearHave: near?.p.text,
    rep: Math.floor(Math.min(S.confidence, S.virtue)), trust: Math.floor(S.confidence), virtue: Math.floor(S.virtue), lowNote: NOTE_NAMES[lowNote(c)],
    infamy: Math.round(infamyTotal(c)), infCap: Math.round(repCap(c)), compass: Math.round(orderOf(state)), rest: restOf(state), hush: familyOn(state, 'silence') ? formatDate(familyEnd(state, 'silence')) : null, embFine: money(sanctionFine(c, { value: 0 })),
  };
}
/** Tout ce que les textes de la bibliothèque demandent ; sans partie, les règles seules (tools/advisor-lines.mjs). */
export const bookNumbers = (state = null, c = null) => ({ ...rules(), free: FLEET.free, ...(state ? today(state, c) : {}) });
