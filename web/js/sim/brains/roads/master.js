// « Seul maître à bord », nouvel expert (sim/brains/planner.js) : racheter ou briser tout le monde (règles : sim/takeover.js,
// sim/victory.js). Le chemin de l'argent : les navires et les cargaisons d'abord, un rachat dès qu'il est payable.
// - À la réunion des actionnaires, il regarde un an devant (les tentatives n'arrivent qu'à la réunion d'après) : ce qu'il
//   pèsera et ce que pèsera chaque concurrent, au rythme de l'année écoulée. Il demande TRIES tentatives par rachat qui sera à
//   sa portée, et garde ses autres places en navires.
// - Une tentative est rare, l'argent d'une offre refusée revient (les frais seuls sont perdus) : il offre ce qui donne la
//   meilleure chance pour ce que vaut la cible, pas le moins cher. Un refus use ses actionnaires (sim/takeover.js odds.worn) :
//   avec plusieurs tentatives, il compte aussi ce que vaudra l'offre suivante, et une offre sans grande chance devient un pas.
// - Il épargne pour un rachat dès qu'il peut le payer dans l'année (saving : le prix, qui monte avec la cible, contre sa
//   trésorerie et son bénéfice) : plus un navire de plus, mais les cargaisons continuent ; il ne vide ses cales qu'au dernier
//   mois (reserve).
// - Un concurrent sur la liste noire ne se vend qu'à un acheteur respecté (sim/takeover.js clearedInfamy) : dès qu'il le dépasse en
//   taille, un point de vertu a pour lui un prix (cleanWorth), et le pétrole, les amendes et les colis lui coûtent ce prix-là. Aux
//   48 parties du 2026-12-25, c'est la vertu qui tenait sa réputation basse neuf mois sur dix, et le pétrole d'abord.
import * as eco from '../../economy.js';
import { netWorth, assetWorth, levelOf, shipsOf, tradeStock, standing, oilVirtueLoss, slowVirtue, netCash } from '../../core.js';
import { canTakeover, makeBid, raidCash, chestOf, investorsOf, alone, sellToFit, TAKEOVER, OFFERS, takeoverOdds, takeoverPrice, takeoverFee, sizeGauge, refusedBy, ownBid, canBreak, fileBreak, ownBreak, overLimit, breakerOf, reprieveOf, bidWaitOf } from '../../takeover.js';
import { buysLeft, buysPledged, PACT } from '../../pact.js';
import { dateOf } from '../../util.js';
import { warPrice, WAR } from '../../warroom.js';
import { dominationRivals } from '../../victory.js';
import { OFFICE_TIERS } from '../../../data/offices.js';
import { OIL_GOODS } from '../../../data/goods.js';
import { SHIP_TYPES } from '../../../data/ships.js';
import { imageDefects } from '../../defects.js';
import { domination } from '../domination.js';
import { m, D, YEAR } from '../base.js';
import { oddParcel } from './parcel.js';

const LEVEL = OFFICE_TIERS[TAKEOVER.minLevel].min, KEEP = TAKEOVER.aiReserve;
const PRIZE = 4;      // ce que vaut un concurrent sorti de la course, en fois sa valeur nette (le choix de l'offre)
const EARLY = 0.75;   // une tentative accordée se garde : il la demande dès que la cible sera aux trois quarts de la portée
const SOON = 0.08;    // un rachat « en vue » : payable en moins de cette part d'une année de bénéfice (un mois)
const AHEAD = 12;     // il épargne pour un rachat qu'il paiera en moins de ces mois
const WAIT = 0.93;    // ce que garde un rachat remis d'un mois : la cible grandit, la partie avance
const TRIES = 2;      // les tentatives qu'un rachat demande (64 parties de la 0.117 : 86 offres votées, 41 acceptées)
const DEEP = 4;       // les offres d'affilée à la même compagnie qu'il prévoit, au plus
const FLEET = 0.35;   // il ne vend pas sa flotte pour une chance plus petite
const FLOOR = 0.15;   // sous cette chance, il garde sa tentative
const LAST = 0.03;    // …sauf pour le dernier concurrent : une tentative gardée n'y sert plus à rien
const CLEAN = { goal: 70, top: 0.005 }; // la réputation qu'il vise contre la liste noire, et le prix d'un point au plus, en part de sa valeur
// Ce que pesait une compagnie il y a un an (relevés hebdomadaires), ou à son plus ancien relevé, rapporté à un an.
function growthOf(st, c) {
  const H = c.history || [], old = H.find((e) => e.t >= st.t - YEAR) || H[0], now = netWorth(st, c.id);
  if (!old || st.t - old.t < 60 * D) return 1;
  return Math.max(0.6, Math.min(4, (now / Math.max(TAKEOVER.minWorth, old.nw)) ** (YEAR / (st.t - old.t))));
}

export const master = {
  id: 'maitre', kind: 'domination', homes: ['singapour', 'rotterdam', 'dubai', 'hong_kong', 'shanghai', 'houston', 'new_york', 'los_angeles'],
  avoidEmbargo: () => false, // l'embargo se paie à son vrai prix (planner.js taxOf)
  finance: true,
  init(x) { x.mem = {}; },
  // Ce que vaut un point de réputation face au plus à portée des concurrents de la liste noire : ce qu'il ajoute à la chance du vote
  // (de TAKEOVER.odds.cleanFrom à CLEAN.goal), fois ce que le rachat lui rapporte, de plus en plus quand sa taille approche celle
  // qu'il faut. Le but atteint, il n'en paie plus que le quart, pour le garder. 0 : personne sur la liste noire, ou plus gros que lui.
  cleanWorth(x) {
    const { st, c } = x, O = TAKEOVER.odds, s = standing(c);
    if (c.blacklisted || s.virtue > s.confidence + 2) return 0;
    const at = (r, rep) => takeoverOdds(st, { ...c, confidence: rep, virtue: rep, voteMalus: null }, r, TAKEOVER.offerMax).p;
    const best = Math.max(0, ...this.rivals(x).filter((r) => r.blacklisted).map((r) => sizeGauge(st, c, r) * ((at(r, CLEAN.goal) - at(r, O.cleanFrom)) / (CLEAN.goal - O.cleanFrom))
      * Math.max(0, PRIZE * netWorth(st, r.id) - takeoverPrice(st, r, c, TAKEOVER.offerMax))));
    return Math.min(best, CLEAN.top * netWorth(st, x.cid)) * (s.virtue >= CLEAN.goal ? 0.25 : 1);
  },
  virtueCost: (x) => Math.max(x.mem.clean || 0, x.plainVirtue()),
  loss: (x, ship, o) => (x.mem.clean && OIL_GOODS.includes(o.kind === 'contract' ? o.c.good : o.good) ? oilVirtueLoss(x.c) * x.mem.clean : 0),
  slowGain: (x, ship, v, days) => slowVirtue(x.c, v, SHIP_TYPES[ship.type].speed, days) * (x.mem.clean || 0),
  denounce: () => false,
  afterLoad: oddParcel,
  mustFix: (x, ship) => imageDefects(ship),
  monthShare: () => 0.1, // rien à acheter sur la route que des rachats, payés en trésorerie nette ; un dixième pour le QG stratégique
  purseCap(x) { const { st, cid } = x; return st.companies.filter((r) => r.id !== cid && !r.bankrupt).reduce((a, r) => Math.max(a, warPrice(st, r.id) * (365 / WAR.aiEvery)), 0); },
  rivals(x) { return x.st.companies.filter((r) => r.id !== x.cid && !r.bankrupt); },
  // L'offre : la chance d'être acceptée × ce que vaut la cible, moins son prix ; null si aucune ne passe ou ne se paie. Avec d'autres
  // tentatives, un refus garde la valeur de l'offre d'après, trois mois plus tard, à des actionnaires plus usés ; q : la chance de
  // l'avoir avant de les avoir toutes usées.
  offerFor(x, r) {
    const { st, c } = x, O = TAKEOVER.odds, floor = this.rivals(x).length === 1 ? LAST : FLOOR, prize = PRIZE * Math.max(TAKEOVER.minWorth, netWorth(st, r.id)), fee = takeoverFee(st, r);
    const rows = [];
    for (const offer of OFFERS) {
      const price = takeoverPrice(st, r, c, offer), chk = canTakeover(st, x.cid, r.id, { offer }), fine = chk.embargo?.fine || 0;
      if (chk.ok && (price + fee + fine) * KEEP <= raidCash(st, c, price, fee, { k: KEEP, fine })) rows.push({ offer, price, fee, fine, raw: takeoverOdds(st, c, r, offer).raw });
    }
    const wait = WAIT ** (TAKEOVER.waitDays / 30), best = (refusals, left) => {
      const after = left > 1 && rows.length ? best(refusals + 1, left - 1) : null;
      let top = null;
      for (const w of rows) {
        const p = Math.max(0, Math.min(O.max, w.raw + refusals * O.worn));
        if (p < floor && !after) continue;
        const v = p * (prize - w.price - w.fine) - fee + (after ? (1 - p) * wait * after.v : 0);
        if (v > 0 && (!top || v > top.v)) top = { ...w, p, v, q: p + (after ? (1 - p) * after.q : 0) };
      }
      return top;
    };
    return best(0, Math.min(DEEP, buysLeft(c)));
  },
  // Quand il aura une tentative : 0 s'il en a une, les mois jusqu'à la réunion si sa promesse en rapporte, null sinon.
  tryIn(x) {
    const { st, c } = x, P = c.pact;
    if (buysLeft(c) > 0) return 0;
    if (!buysPledged(c) || P.open) return null;
    const d = dateOf(st.t), y = d.getUTCFullYear(), end = (k) => Date.UTC(k, PACT.month, 1);
    return ((end(y) > d ? end(y) : end(y + 1)) - d) / (30.4 * 864e5);
  },
  // Le rachat en vue : la cible la plus tôt payable, à une offre qui a au moins une chance sur deux (la plus haute sinon). Mois
  // par mois, sa trésorerie nette et son bénéfice contre le prix, qui monte au rythme de la cible ; les tailles aussi. `need` :
  // ce qui manque aujourd'hui ; `spare` : ce qu'il peut encore mettre dans des navires sans retarder ce rachat. Le dernier
  // concurrent, c'est la victoire : il vend alors sa flotte s'il le faut pour le payer (`fleet`).
  target(x) {
    const { st, c } = x, ready = this.tryIn(x);
    if (levelOf(c) < TAKEOVER.minLevel || c.blacklisted || ready == null) return null;
    // La marchandise en mer redevient de l'argent en quelques semaines dès qu'il cesse d'en racheter (reserve).
    const net = raidCash(st, alone(c)) + 0.95 * tradeStock(st, x.cid); // netCash a déjà ôté les prêts sur cargaison ; le trésor de guerre paie et pèse
    const year = x.yearProfit(), mine = netWorth(st, x.cid) + chestOf(c), all = this.rivals(x), hulls = all.length === 1 ? 0.9 * x.ships.reduce((a, s) => a + eco.salePrice(st, s), 0) : 0;
    let best = null;
    for (const r of all) {
      const offer = OFFERS.find((k) => takeoverOdds(st, c, r, k).p >= 0.5) ?? TAKEOVER.offerMax, o = takeoverOdds(st, c, r, offer);
      const chk = canTakeover(st, x.cid, r.id, { offer });
      if (o.p <= 0 && buysLeft(c) < TRIES) continue; // une seule tentative n'userait personne assez
      const price = (chk.price || 0) + (chk.fee || 0) + (chk.embargo?.fine || 0), g = growthOf(st, r), size = Math.max(TAKEOVER.minWorth, netWorth(st, r.id));
      const until = Math.max(reprieveOf(st, r)?.until ?? 0, bidWaitOf(st, c, r.id) ?? 0), from = Math.max(ready, until > st.t ? (until - st.t) / (30.4 * D) : 0);
      const left = (k) => net + (year * k) / 12 - price * KEEP * g ** (k / 12), big = (k) => mine + (year * k) / 12 >= TAKEOVER.size * 0.95 * size * g ** (k / 12);
      let at = from;
      while (at <= AHEAD && !(left(at) >= 0 && big(at))) at++;
      // Commencée, la vente va au bout ; pour commencer, une marge en plus (la cible grandit pendant qu'il vend).
      const begun = x.mem.target?.fleet && x.mem.target.id === r.id, room = begun ? 0.95 : 1.12;
      const fleet = hulls > 0 && at > from && from <= 1 && o.p >= FLEET && net + hulls >= price * KEEP * room && mine - 0.1 * hulls >= TAKEOVER.size * 1.05 * size;
      if (fleet) at = from;
      if (at > AHEAD) continue;
      const v = o.p * (PRIZE * size - price) - (chk.fee || 0);
      const row = { id: r.id, price, at, fleet, v, wait: from, need: price * KEEP - net, spare: fleet ? 0 : Math.max(0, left(at)) };
      if (!best || row.at < best.at || (row.at === best.at && row.need < best.need)) best = row;
    }
    return best;
  },
  // Ce qu'il peut mettre dans des navires tant qu'un rachat est en vue (planner.js shipMoney).
  shipMoney(x) { return x.mem.target ? x.mem.target.spare : Infinity; },
  reserve(x) {
    const { st, cid, c } = x;
    const bid = ownBid(st, cid);
    if (bid) { const k = canTakeover(st, cid, bid.target, { ignoreBid: bid.id, offer: bid.offer, feePaid: true }); return (Math.max(0, (k.price || 0) - chestOf(c) - investorsOf(c)) + (k.embargo?.fine || 0)) * KEEP; }
    const claim = ownBreak(st, cid);
    if (claim) { const k = canBreak(st, cid, claim.target, { ignore: claim.id, due: true }); return (Math.max(0, (k.price || 0) - chestOf(c)) + (k.embargo?.fine || 0)) * KEEP; }
    const t = x.mem.target;
    return t && t.wait <= 1 && (t.fleet || t.need <= x.yearProfit() * SOON) ? Math.max(0, t.price - chestOf(c)) * KEEP : 0;
  },
  // Combien de rachats seront à portée dans l'année des tentatives : la taille, le niveau et la caisse projetés d'un an.
  within(x) {
    const { st, c } = x, year = Math.max(x.yearProfit(), 0), mine = netWorth(st, c.id) + chestOf(c) + year;
    if (assetWorth(st, c.id) + year < LEVEL) return 0;
    let cash = raidCash(st, alone(c)) + year + 0.8 * Math.max(0, assetWorth(st, c.id) - netCash(st, c) - x.ships.reduce((a, s) => a + eco.shipValue(st, s), 0)), n = 0;
    for (const w of this.rivals(x).map((r) => Math.max(TAKEOVER.minWorth, netWorth(st, r.id) * growthOf(st, r))).sort((a, b) => a - b)) {
      if (mine / w < TAKEOVER.size * EARLY || cash < w * 1.6 * EARLY) break;
      cash -= w * 1.6 * 0.6; n++; // une bonne part du prix revient avec les navires de la cible
    }
    return n;
  },
  // Les places de la promesse de juin qu'il change en tentatives (planner.js pact).
  tries(x) {
    const { st, c } = x, broken = this.rivals(x).some((r) => overLimit(st, r) && breakerOf(st, r)?.c === c);
    return Math.max(0, TRIES * this.within(x) + (broken ? 1 : 0) - buysLeft(c));
  },
  day(x) {
    const { st, cid, c } = x;
    x.mem.target = this.target(x);
    x.mem.clean = this.cleanWorth(x);
    domination.pushDebt(x); // pousser dans la dette celui qu'il ne pourra pas racheter (choix du propriétaire 2026-12-20)
    if (levelOf(c) < TAKEOVER.minLevel || buysLeft(c) <= 0) return;
    this.sellFleet(x);
    for (const r of this.rivals(x)) {
      const chk = canBreak(st, cid, r.id);
      if (!chk.ok || chk.cash < (chk.price + (chk.embargo?.fine || 0)) * KEEP) continue;
      const k = fileBreak(st, cid, r.id);
      if (k.ok) { x.note(`créance déposée sur ${r.name} (${m(k.claim.price)})`); return; }
    }
    // Rien à racheter seul, ou presque sans chance : des investisseurs, si leur argent ouvre une vraie offre aujourd'hui (base.js invest).
    let best = this.pick(x);
    if ((!best || best.p < TAKEOVER.aiOddsMin) && x.invest()) best = this.pick(x);
    else if (best && x.slip()) return;
    if (!best) return;
    // Il garde les navires qui gagnent le plus tant qu'il a des places, et vend les autres.
    const room = Math.max(0, x.shipTarget() - x.fleetCount()), theirs = shipsOf(st, best.r.id).map((s) => ({ s, y: x.shipYearly(s) })).sort((a, b) => b.y - a.y);
    const order = theirs.map((t) => t.s.id), sell = sellToFit(st, cid, best.r.id, best.offer, order.slice(room), order.reverse()), r = makeBid(st, cid, best.r.id, null, { sell, offer: best.offer });
    if (r.ok) x.note(`offre de rachat à ${best.r.name} pour ${m(best.price)} (+${Math.round(best.offer * 100)} %, ${Math.round(best.p * 100)} % de chances${refusedBy(c, best.r.id) ? `, ${refusedBy(c, best.r.id)} refus avant` : ''} ; frais ${m(r.fee)})`);
  },
  // La meilleure offre payable aujourd'hui ({ r, offer, p, price… }), ou null.
  pick(x) {
    const { st, cid, c } = x, t = x.mem.target;
    let best = null;
    for (const r of this.rivals(x)) {
      if (!canTakeover(st, cid, r.id).ok) continue;
      const o = this.offerFor(x, r);
      if (!o) continue;
      // Une tentative est rare : la meilleure offre, payable bientôt, vaut mieux (sauf avec des investisseurs : ils repartent).
      if (!investorsOf(c) && t?.id === r.id && t.at > 0 && t.v * WAIT ** t.at > o.v) continue;
      const threat = Math.max(...['reputation', 'legend', 'shadow', 'domination'].map((k) => x.progress(r, k)));
      const s = (o.q * (1 + 2 * threat)) / o.price;
      if (!best || s > best.s) best = { r, s, ...o };
    }
    return best;
  },
  // Le dernier concurrent, plus de deux fois plus petit : ses navires partent, le moins utile d'abord, jusqu'à payer l'offre.
  sellFleet(x) {
    const { st } = x, t = x.mem.target;
    if (!t?.fleet || ownBid(st, x.cid)) return;
    let need = t.need - x.ships.filter((s) => x.retire.has(s.id)).reduce((a, s) => a + 0.9 * eco.salePrice(st, s), 0);
    const rows = x.ships.filter((s) => !x.retire.has(s.id)).map((s) => ({ s, y: x.shipYearly(s) / Math.max(1, eco.salePrice(st, s)) })).sort((a, b) => a.y - b.y);
    if (need > 0 && rows.length) x.note(`vend sa flotte pour racheter ${st.companies[t.id].name}, le dernier concurrent (il manque ${m(need)})`);
    for (const { s } of rows) { if (need <= 0) break; x.retire.add(s.id); need -= 0.9 * eco.salePrice(st, s); }
  },
  marks(x) { const n = dominationRivals(x.st, x.c).out; for (let i = 1; i <= n; i++) x.mark(`out${i}`); },
};
