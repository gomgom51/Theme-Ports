// Les nouveaux experts : les rivaux des niveaux Difficile (80 % de bonnes décisions) et Très difficile (100 %), et les
// joueurs experts des outils (tools/experts/play.mjs --new). Choix du propriétaire 2026-12-24 : « build new experts from
// scratch », puis « make your new expert the hard level at 80% perfect decision making, and then push them at 100% at very
// hard ». Facile et Normal gardent les cerveaux d'avant (base.js et ses quatre plans), que le propriétaire trouve au bon
// niveau pour une partie normale.
// De la base commune, ils gardent les gestes (répondre aux questions, réparer, faire le plein, passer la visite, équiper,
// lancer un coup du QG stratégique) ; toutes les décisions sont neuves :
// - une seule bourse pour toute la flotte : un dollar bloqué dans une cale a un prix (purse, lambda) quand l'argent manque
//   aux autres navires, et aucun quand la caisse déborde ;
// - un voyage se juge avec ceux qui le suivent (ahead.js : ce que vaut chaque port pour ce navire), voyages à vide compris ;
// - un navire s'achète quand la compagnie entière gagne plus avec lui que sans, l'argent qu'il prend aux cargaisons compris
//   (earn, fleetWeek) : navires et cargaisons sur une seule liste ;
// - une prise de risque se paie à ce qu'elle coûte en moyenne (chance × amende), et rien qui puisse couler la compagnie
//   (PLAN.stake) ;
// - la victoire a un calendrier (calendar) : ce qui avance le moins vite décide de la part du bénéfice qui lui va (month), et
//   le prix payé par point de route s'ajuste chaque mois à cette part (M.pi) ;
// - les prix, les prêts et les limites se lisent dans les fonctions du jeu le jour même : une règle qui change change ses choix.
// Aucune date ni somme fixe qui déclenche quoi que ce soit.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { OIL_GOODS } from '../../data/goods.js';
import { SHIP_TYPES, SURVEY } from '../../data/ships.js';
import * as eco from '../economy.js';
import * as act from '../actions.js';
import { monthIndex } from '../util.js';
import { boxLeft, shipStock, netWorth, assetWorth, standing, contractById, creditLimit, creditRoom, fleetValue, bookTotal, loanRate, shipYield, tradeStock, cargoLoans, seizureLimit, oilVirtueLoss } from '../core.js';
import { closeness, recordReach } from '../closeness.js';
import { DEEDS, DEED_IDS, RECORD_IDS, hon } from '../honours.js';
import { outcome as pactOutcome, tierGives, saleDue, meetingShips, pickPact, PACT } from '../pact.js';
import { sellOwn, tridentLure, tridentMove, tridentStays } from '../trident/minds.js';
import { showOpen, entered, showOf } from '../boatshow.js';
import { jobOptions, tripCost, carryCargo, aiShowMove, OUTLET_HOPS } from '../ai.js';
import { strictRisk } from '../incidents.js';
import { surveyOpen, surveyLate } from '../survey.js';
import { grudgeAt, vendettaOf } from '../dark.js';
import { partnerCut } from '../mafia.js';
import { sanctionRisk, sanctionFine, markedValue, SANCTION_VIRTUE } from '../shady.js';
import { orderK } from '../order.js';
import { lenderTerms, loanCost, loanQuote, quoteSellAt, buysHere } from '../trade.js';
import { LOW_RESPECT } from '../lowrespect.js';
import { silverStars } from '../gangstars.js';
import { canProspect, startProspect } from '../prospect.js';
import { WAR, MOVE_OF, nextAt, moveBites, warPrice } from '../warroom.js';
import { VICTORY, navyLeft } from '../victory.js';
import { TAKEOVER, takeoverOdds } from '../takeover.js';
import { hireGuards } from '../seajobs.js';
import { tankOf, realKnots, genNow } from '../tech.js';
import { burnMod } from '../equipment.js';
import { auctionOpen, nextBid, auctionBid } from '../auction.js';
import { yardDealOpen, yardDealPrice, takeYardDeal } from '../yarddeal.js';
import { stuntsLeft, stuntStays } from '../stunts.js';
import { stuntSells, stuntsDay } from './stunts.js';
import { granarySells } from '../trident/grainplan.js';
import { watch, counterGain, counterReposition, counterDay, counterKeepsWorking, clockOf } from './counter.js';
import { noteLines, recordWorth, hullWorth, raceGain, contestPick } from './records.js';
import { worthOfPorts, laneDeal, lanesOf, marketOf, legOf, AHEAD, IX } from './ahead.js';
import { Expert, D, YEAR, m } from './base.js';

export const PLAN = {
  floor: 350000,       // la caisse sous laquelle aucune cargaison ne s'achète (le carburant du voyage est compté à part)
  floorMonth: 0.35,    // … plus cette part d'un mois de frais fixes
  cushion: 0.8e6,      // la caisse gardée à l'achat d'un navire, en plus d'un mois de frais (base.js safety)
  hurdle: 0.12,        // un navire doit rapporter au moins cette part de son prix par an, décote comprise
  stake: 0.25,         // une amende possible au plus cette part des actifs
  visits: 1.2,         // escales par an, en moyenne, d'un navire marqué dans un pays qui applique l'embargo malgré le détour
  keepEmpty: 1.1,      // partir à vide seulement si c'est au moins 10 % mieux que le meilleur chargement d'ici
  exact: 8,            // les meilleurs trajets de négoce repassés par les devis exacts du jeu
  share: [0.08, 0.65], // la part du bénéfice du mois qui va à la victoire : au moins, au plus (jusqu'à 95 % quand l'argent ne manque plus, enough)
  price: [0.001, 0.04], // le prix d'un point de route sur cent, en part de la valeur nette : au moins, au plus (purseMonth)
  near: 5,             // les derniers points avant le compte à rebours valent jusqu'à 1 + near fois plus
  years: 2,            // les années sur lesquelles la part du bénéfice paie les points qui manquent
  regain: 6,           // les mois qu'il faut pour regagner un point de vertu perdu, quand il coûte à chaque vente (saleCost)
  grow: 0.6,           // le rendement d'un dollar de plus (par an) à partir duquel la compagnie ne pense qu'à grandir (growth)
  steps: [2e6, 4e6, 8e6, 30e6], // les sommes par navire où son gain se calcule, entre rien et un plein (curve)
  opening: 1.4e6,      // le premier navire, travaux compris, au plus autant au-dessus de la caisse (192 débuts d'experts : 5 ruinés sur 19 au-delà de 1,5 M$, aucun des 173 autres)
  lone: { petrolier_ancien: 0 }, // … sauf pour ces modèles : travaux compris, ce premier navire tient dans la caisse, et l'argent de ses travaux attend avant le deuxième (64 parties de v0.117 : 5 débuts perdus sur 22 avec un vieux pétrolier seul, 7 sur 234 autrement)
  chest: 0.2,          // une enquête contre la légende : au plus cette part des actifs
  stuntDays: 30,       // une légende à qui il reste des exploits (sim/stunts.js), une respectée à qui il reste des opérations de la marine : au moins tant de jours chacun avant sa victoire
  every: { share: 2, full: 8, bare: 8 }, // jours entre deux calculs des tables
};

export class Planner extends Expert {
  // road : un des quatre chemins (roads/), les mêmes prises que les cerveaux d'avant (base.js) plus les siennes :
  //  gain(x, ship, o)  la part de la route (0 à 1) que fait gagner un chargement ;
  //  promised(x, o)  cette option tient une promesse (une cargaison de la marine) : elle se paie même la bourse du plan vide ;
  //  pull(x, ship, p)  celle que fait gagner une arrivée à ce port, cargaison ou non ;
  //  money(x)          les jours qu'il faut encore à la partie argent de la route (null : aucune) ;
  //  virtueCost(x)     ce que vaut un point de vertu, en dollars ;
  //  loss(x, ship, o)  ce que ce chargement coûte à la route, en dollars (un haut fait remis à zéro) ;
  //  portBlocked(x, ship, p), goodBlocked(x, g) un port, une marchandise que la route s'interdit : hors des tables et des choix ;
  //  monthShare(x, v)  la part du bénéfice que la route prend, quand elle en veut une autre que le calcul commun (v) ;
  //  price(x)          ses bornes à elle du prix d'un point de route (PLAN.price sinon) ;
  //  tank              la marge de son plein, en plus de celle du jeu ;
  //  guards(x, ship, to, speed) vrai si elle veut des gardes armés pour ce départ ;
  //  vowKey(x)         ce qu'elle s'interdit aujourd'hui, en un mot (les tables se gardent par mot) ;
  //  lure(x, ship, p, days) ce qui attend ce navire dans ce port, en dollars, et que les tables ne voient pas ;
  //  extra(x, ship, out) d'autres gestes possibles à ce quai (affaire noire, colis, contacts), avec leur run() ;
  //  hullGain(x, l)    la part de la route que fait gagner un modèle de navire ; hullK(x, l) : ce que vaut pour elle son travail ;
  //  swapLoss(x, s)    ce que la route perd avec un navire échangé, en dollars.
  constructor(st, ctx, cid, road, opts = {}) {
    super(st, ctx, cid, road, opts); // this.road : la route elle-même, celle que compare sim/leaders.js
    if (this.mind.road !== road.id) { this.mind.road = road.id; road.init?.(this); } // la mémoire d'un autre cerveau (partie commencée avant, changement de cap) ne sert pas ici
    this.brain = Object.assign(Object.create(road), { keepCash: (x) => x.keepCash() }); // la dette : base.js treasury
    this.K = { ...this.K, cushion: PLAN.cushion, ...(road.knobs || {}) };
    this.sights = new Map();
    this.sales = []; // (outils) chaque vente
  }
  // Raté (difficulté) : une bonne décision sur cinq manquée au niveau Difficile, aucune au Très difficile (data/aistyles.js).
  slip() { return this.misses(); }

  // ---------- L'argent : une seule bourse ----------
  floor() { return PLAN.floor + this.monthlyFixed() * PLAN.floorMonth + this.dividendDue() + this.chest(); }
  safety() { return super.safety() + this.chest(); }
  // Ce que chaque navire vaut plein (full) et sans argent pour des cargaisons (bare), et la situation de la bourse aujourd'hui :
  // need : un plein de toute la flotte sur ses meilleurs trajets, en argent à soi ; have : ce que la compagnie peut y mettre
  // (caisse, crédit qu'elle s'autorise, argent déjà dans les cales) ; back : ce que rapporterait par jour un dollar de plus en cargaison ;
  // lambda : le prix d'un dollar bloqué un jour.
  purse() {
    const day = Math.floor(this.st.t / D);
    if (this._purse?.day === day) return this._purse;
    const { st, c } = this, have = Math.max(0, Math.max(0, c.cash - this.floor()) + tradeStock(st, this.cid) + this.credit());
    const { need, back } = this.spread(this.ships, have), bank = loanRate(st, c) / 365, short = need > 0 ? Math.max(0, Math.min(1, 1 - have / need)) : 0;
    this._purse = { day, have, need, back, short, bank, lambda: Math.max(c.debt > 0 || short > 0 ? bank : 0, back) };
    return this._purse;
  }
  // Le crédit qu'on s'autorise pour des cargaisons, banque et prêteurs ensemble (core.js creditRoom), comme base.js room ; en
  // dessous de zéro, ce qu'il faudra rendre à la vente. Pendant un rachat, plus aucun emprunt : les prêts en cours se rendent.
  credit() {
    const { st, c, R } = this, L = creditLimit(st, c), owed = cargoLoans(st, this.cid);
    if (this.reserved() > 0) return -owed;
    return Math.min(L * (1 - R.free) - c.debt - owed, fleetValue(st, this.cid) * R.debt - c.debt);
  }
  // La table d'un navire (ahead.js). mode : 'share' (sa part de la bourse), 'full' (toutes les cales pleines), 'bare' (aucun
  // argent), ou une somme (PLAN.steps).
  sight(ship, mode) {
    const { st, c } = this, day = Math.floor(st.t / D), age = Math.round(eco.ageYears(st, ship) / 6);
    const mark = Math.round(markedValue(st, ship) / 2e6);
    let own = 0, room = 0, key = `${mode}|${ship.type}|${age}|${mark}|${ship.gen || 0}|${ship.cert ? 1 : 0}${ship.equip?.length || 0}|${this.brain.vowKey?.(this) ?? ''}`;
    if (mode === 'full') own = Infinity;
    else if (mode > 0) own = mode;
    if (mode === 'share') {
      const n = Math.max(1, this.ships.length), P = this.purse();
      own = Math.min(P.have, (P.have / n) * 1.25); room = (creditLimit(st, c) * this.R.free) / n; // la part gardée libre peut servir à un prêt sur cargaison, vite rendu
      // Un navire prêté n'achète qu'avec sa caisse, sans prêt (moneyFor) : un port ne vaut pour lui que ce que cette caisse y paie.
      const box = boxLeft(ship);
      if (box != null) { own = Math.max(0, Math.min(c.cash, box) + shipStock(ship)); room = 0; key += '|box'; }
      const step = Math.round(Math.log(1 + own / 250000) * 2.5); // des tranches : la table sert à plusieurs navires
      key += `|${step}`; own = (Math.exp(step / 2.5) - 1) * 250000;
    }
    const hit = this.sights.get(key);
    if (hit && day - hit.day < (PLAN.every[mode] ?? PLAN.every.full)) return hit.v;
    const v = worthOfPorts(this, ship, { own, room, lambda: 0, worth: Math.max(3e6, netWorth(st, this.cid)) });
    this.sights.set(key, { day, v });
    if (this.sights.size > 240) for (const [k, h] of this.sights) if (day - h.day > 8) this.sights.delete(k);
    return v;
  }
  // Ce que gagne un navire selon l'argent de sa cargaison : pts [argent, gain par jour], de rien au plein, aux sommes
  // PLAN.steps utiles à une bourse de `have` dollars. Peu d'argent n'ajoute souvent rien : les contrats paient mieux que la petite
  // cargaison qu'il achète ; il faut assez pour une vraie cargaison, et les derniers dollars (une cale d'électronique) rapportent moins.
  curve(s, have = Infinity) {
    const f = this.sight(s, 'full'), pts = [[0, this.sight(s, 'bare').rate]], add = (x, r) => pts.push([x, Math.max(r, pts[pts.length - 1][1])]);
    for (const x of PLAN.steps) if (x < f.need * 0.9 && x > have * 0.05 && x < have * 2.5) add(x, this.sight(s, x).rate);
    if (f.need > 0) add(f.need, f.rate);
    return { need: f.need, pts };
  }
  // `have` dollars répartis au mieux entre les cales de ces navires, chaque fois le palier qui rapporte le plus par dollar parmi
  // ceux que l'argent restant paie en entier, puis ce qui reste sur la courbe d'un navire : { rate (le gain par jour), need (un
  // plein de tous), back (ce que rapporterait un dollar de plus) }.
  spread(ships, have) {
    const rows = ships.map((s) => ({ ...this.curve(s, have), at: 0 }));
    let left = Math.max(0, have), back = 0;
    for (;;) {
      let best = null;
      for (const r of rows) for (let k = r.at + 1; k < r.pts.length; k++) {
        const w = r.pts[k][0] - r.pts[r.at][0], v = (r.pts[k][1] - r.pts[r.at][1]) / Math.max(1, w);
        if (w <= left && v > 0 && (!best || v > best.v)) best = { r, k, w, v };
      }
      if (!best) break;
      best.r.at = best.k; left -= best.w;
    }
    const rate = rows.reduce((a, r) => a + r.pts[r.at][1], 0);
    let more = 0;
    for (const r of rows) if (r.at + 1 < r.pts.length) {
      const [x, y] = r.pts[r.at], [u, v] = r.pts[r.at + 1], k = (v - y) / Math.max(1, u - x);
      if (k * left > more || (!more && k > back)) { more = k * left; back = k; }
    }
    return { rate: rate + more, need: rows.reduce((a, r) => a + r.need, 0), back };
  }
  // Ce que rapporte une flotte par jour avec `have` dollars à mettre dans ses cales.
  earn(ships, have) { return this.spread(ships, have).rate; }
  // Ce que la compagnie gagne vraiment, rapporté à ce que promettaient ces tables (relu chaque mois) : les prix d'un jour sont
  // trop beaux pour durer.
  get trueK() { return this.mind.k ?? 0.6; }
  // L'argent gardé en caisse avant de rembourser la banque (base.js treasury) : de quoi remplir les cales tant que la
  // cargaison rapporte plus que l'intérêt.
  keepCash() {
    if (this.reserved() > 0) return Infinity;
    const P = this.purse(), base = this.safety() + (this.mind.purse || 0);
    const stock = Math.max(0, tradeStock(this.st, this.cid) - cargoLoans(this.st, this.cid));
    return P.back > P.bank ? base + Math.max(0, P.need * 1.1 - stock) : base;
  }
  pending() { return 0; }
  growing() { return this.fleetCount() < this.shipTarget() && (this.mind.slot || 0) > 0; }

  // ---------- La victoire : calendrier, part du bénéfice, prix d'un point de route ----------
  // Chaque morceau de la route (sim/closeness.js) : ce qui en est fait, son rythme sur les douze derniers mois, les jours
  // qu'il lui faut encore à ce rythme.
  calendar() {
    const { st, c } = this, info = closeness(st, c, this.road.kind);
    if (!info) return {};
    const now = {};
    for (const p of info.parts) { const r = (now[p.key] ??= { done: 0, pts: 0 }); r.done += p.frac * p.pts; r.pts += p.pts; }
    const old = (this.mind.past || [])[0], out = {};
    for (const [k, r] of Object.entries(now)) {
      if (!(r.pts > 0)) continue;
      const done = r.done / r.pts, was = old?.v[k], days = old ? (st.t - old.t) / D : 0;
      const pace = was != null && days > 25 ? (done - was) / days : 0;
      out[k] = { done, pts: r.pts, left: done >= 1 ? 0 : pace > 0 ? Math.min(7300, (1 - done) / pace) : 7300 };
    }
    return out;
  }
  // Une fois par mois : le bénéfice du mois, la part qui va à la victoire, le prix d'un point de route.
  purseMonth() {
    const { st, c } = this, M = this.mind, key = monthIndex(st.t);
    if (M.purseM === key) return;
    M.purseM = key;
    if (!this.report) this.spent = {};
    const L = c.lastMonth || {}, result = bookTotal(L) - (L.rachats || 0), spare = Math.max(0, c.cash - this.safety());
    if (c.lastMonth) {
      noteLines(this);
      M.base = [...(M.base || []), result - (L.impots || 0) - (L.actionnaires || 0)].slice(-12);
      const want = (M.hope || 0) * 30;
      if (want > 50000 && M.base.length > 2) M.k = Math.max(0.25, Math.min(1.1, (M.k ?? 0.6) * 0.85 + 0.15 * (Math.max(0, result) / want)));
    }
    M.hope = this.earn(this.ships, this.purse().have);
    // La part : ce qui avance le moins vite décide. La route attend l'argent (niveau, taille) : la compagnie grandit d'abord ;
    // elle attend le reste (réputation, hauts faits, records, étoiles) : elle y met plus.
    const cal = this.calendar(), money = this.road.money?.(this, cal) ?? cal.level?.left ?? 0;
    const other = Math.max(0, ...Object.entries(cal).filter(([k]) => k !== 'level' && k !== 'hold').map(([, v]) => v.left));
    const E = this.enough(), lo = PLAN.share[0], hi = PLAN.share[1] + (0.95 - PLAN.share[1]) * E, grow = this.growth() * (1 - E), all = lo + (hi - lo) * (other / Math.max(1, other + money * 2)) * (1 - grow), share = this.road.monthShare?.(this, all) ?? all;
    M.share = share;
    const was = M.purse || 0;
    M.purse = Math.max(0, Math.min(was + Math.max(0, result) * share, spare, Math.max(0, result) * share * 6 + was, this.road.purseCap?.(this) ?? Infinity));
    // Le prix d'un point de route : ce que la part paiera en PLAN.years ans, réparti sur les points qui manquent (hors argent et
    // compte à rebours). Puis à l'usage : la bourse s'accumule, il monte ; elle se vide, il baisse (rate).
    const flow = Math.max(1, Math.max(0, result) * share), w = netWorth(st, this.cid);
    const left = Math.max(8, Object.entries(cal).reduce((a, [k, v]) => a + (k === 'level' || k === 'hold' ? 0 : v.pts * (1 - v.done)), 0));
    M.rate = Math.max(0.5, Math.min(3, (M.rate ?? 1) * (was > flow * 3 ? 1.25 : was < flow * 0.2 ? 0.85 : 1)));
    const [low, top] = this.road.price?.(this) || PLAN.price;
    M.pi = Math.max(20000, w * low, Math.min(w * top, (M.rate * share * Math.max(0, this.yearProfit()) * PLAN.years * (1 + E)) / left));
    const road = Object.entries(cal).filter(([k]) => k !== 'hold').map(([, v]) => v), done = road.reduce((a, v) => a + v.pts * v.done, 0) / Math.max(1, road.reduce((a, v) => a + v.pts, 0));
    M.near = 1 + PLAN.near * Math.max(0, (done - 0.6) / 0.4) ** 2;
    const past = (M.past ??= []);
    past.push({ t: st.t, v: Object.fromEntries(Object.entries(cal).map(([k, r]) => [k, Math.round(r.done * 1e4) / 1e4])) });
    if (past.length > 13) past.shift();
  }
  // Ce que rapporterait un dollar remis dans la flotte ou dans ses cales, de 0 (rien à y mettre) à 1 (PLAN.grow par an ou plus) :
  // tant que grandir rapporte beaucoup, la victoire attend, et un même dollar y vaudra bien plus dans deux ans.
  growth() {
    const P = this.purse(), roi = this.fleetCount() < this.shipTarget() ? this.mind.roi || 0 : 0;
    return Math.max(0, Math.min(1, Math.max(roi, P.back * 365 * this.trueK) / PLAN.grow));
  }
  // Les actifs vers ce que demande la route (road.needs), de 0 à 1, sans regarder les autres.
  wealth() {
    const need = this.road.needs, start = Math.min(8e6, need / 4);
    return need ? Math.max(0, Math.min(1, Math.log(Math.max(start, this.assets()) / start) / Math.log(need / start))) ** 2 : 0;
  }
  // De quoi tenir la route sans plus d'argent, de 0 à 1 : les actifs vers ce qu'elle demande (road.needs), et assez gros pour
  // qu'aucun concurrent dont ses actionnaires accepteraient l'offre ne puisse le racheter (sim/takeover.js). Au-delà, grandir ne sert plus la victoire.
  enough() {
    const rich = this.wealth(), mine = this.assets();
    if (!rich) return 0;
    const top = Math.max(1, ...this.st.companies.filter((r) => r.id !== this.cid && !r.bankrupt && takeoverOdds(this.st, r, this.c, TAKEOVER.offerMax).p > 0.15).map((r) => assetWorth(this.st, r.id)));
    return Math.min(rich, Math.max(0, Math.min(1, (TAKEOVER.size * mine) / top - 0.5)));
  }
  // Ce que vaut une part de route (0 à 1), en dollars. Pendant un compte à rebours (le sien ou celui d'un autre), trois fois plus.
  // Près du but, chaque point vaut de plus en plus (near) : le dernier donne la partie.
  worthOfGain(g) { return g > 0 ? g * 100 * (this.mind.pi ?? 30000) * Math.max(this.mind.near ?? 1, this.sprint() ? 3 : 1) : 0; }

  // ---------- Les risques ----------
  virtueCost() { return (this.road.virtueCost?.(this) ?? this.plainVirtue()) + this.saleCost(); }
  // Un peu de respect sert à tous : la limite de navires, les votes, les chargeurs.
  plainVirtue() { return Math.max(3e6, netWorth(this.st, this.cid)) * (this.c.reputation < 45 ? 0.0012 : 0.0004); }
  // Ce que coûte aux ventes honnêtes un point de vertu perdu (sim/lowrespect.js) : la part du prix, sur les ventes du mois
  // passé, les mois qu'il faut pour le regagner (PLAN.regain) ; de plus en plus à l'approche du seuil, rien quand la vertu n'est
  // pas la note la plus basse ou que les étoiles d'argent suffisent.
  saleCost() {
    const { c } = this, s = standing(c), gap = LOW_RESPECT.from + 5 - s.virtue - silverStars(c) * LOW_RESPECT.perStar;
    if (gap <= 0 || s.virtue > s.confidence + 3) return 0;
    return Math.min(1, gap / 10) * LOW_RESPECT.perPoint * Math.max(0, c.lastMonth?.negoce || 0) * PLAN.regain;
  }
  assets() { const t = this.st.t; if (this._assets?.t !== t) this._assets = { t, v: assetWorth(this.st, this.cid) }; return this._assets.v; }
  fineVirtue() { return SANCTION_VIRTUE * this.virtueCost(); }
  // Ce que coûte en moyenne une affaire sous embargo de `value` dollars : l'amende qu'elle ajoute au navire marqué, à la chance
  // des ports qui l'appliquent aujourd'hui (sim/order.js), pour les escales d'un an. Infinity quand l'amende entière pèserait
  // trop lourd (PLAN.stake).
  taxOf(ship, value) {
    const { st, c } = this, prev = markedValue(st, ship), fine = sanctionFine(c, { value: prev + value });
    const part = fine / Math.max(1e6, this.assets());
    if (part > PLAN.stake) return Infinity;
    const odds = Math.min(0.9, orderK(st, 'sanction') * PLAN.visits) * (1 + 2 * part); // une amende lourde coûte plus que ses dollars : la compagnie grandit moins vite après
    return odds * (fine - (prev ? sanctionFine(c, { value: prev }) : 0) + (prev ? 0 : this.fineVirtue()));
  }

  // ---------- Un navire libre à quai ----------
  shipStep(ship) {
    const { st, ctx, c, K } = this, B = this.brain, T = SHIP_TYPES[ship.type], here = ship.port;
    if ((this.wait.get(ship.id) || 0) > st.t) return;
    const pause = (h) => this.wait.set(ship.id, st.t + h);
    if (ship.dark) { if (!this.sail(ship, ship.dark.to, T.speed)) pause(24); return; }
    if (this.retire.has(ship.id) && !ship.cargo && !ship.contraband && sellOwn(st, ctx, ship).ok) { this.retire.delete(ship.id); this.mind.fleetT = null; return; }
    if (!ship.cargo && aiShowMove(st, ctx, ship)) return;
    if (this.repair(ship, true)) return;
    if (ship.cargo?.contractId) {
      const k = contractById(st, ship.cargo.contractId);
      if (k && act.undeliverable(st, ship) && act.abandonContract(st, ship.id).ok) return;
      if (k && this.sail(ship, k.to, T.speed)) return;
      pause(12); return;
    }
    if ((stuntSells(c, ship) || granarySells(st, ship)) && act.sellCargo(st, ctx, ship.id).ok) return; // le tour du monde de la légende (brains/stunts.js)
    if (ship.cargo) { if (!this.outlet(ship)) pause(24); return; }
    if (this.repair(ship, false) || this.fixNow(ship)) return;
    if (ship.condition < 52 && PORTS[here].repair < 2 && this.toYard(ship, 2)) return;
    if (surveyOpen(st, ship) && this.survey(ship)) return;
    if (tridentMove(st, ctx, c, ship)) return; // le défi de l'été (sim/trident/minds.js)
    if (this.stunt(ship)) return; // les exploits de la légende (base.js)
    if (B.shipHook?.(this, ship)) return;
    const jobs = this.options(ship), pick = this.choose(ship, jobs);
    if (pick && (pick.run ? pick.run() : pick.kind === 'empty' ? this.sail(ship, pick.to, this.pace(ship, pick.to)) : this.take(ship, pick))) {
      if (pick.cost > 0) this.spend(pick.cost, pick.why);
      if (pick.kind === 'empty') this.cameFrom.set(ship.id, here); else this.cameFrom.delete(ship.id);
      this.idleSince.delete(ship.id);
      return;
    }
    if (!canProspect(ship) && this.withRng((rng) => startProspect(st, rng, ship, ctx)).ok) return;
    if (!this.idleSince.has(ship.id)) this.idleSince.set(ship.id, st.t);
    // Désarmé seulement quand rien ne paie nulle part depuis deux semaines, jamais faute d'argent pour le plein.
    if (!B.keepWorking?.(this) && !counterKeepsWorking(this) && st.t - this.idleSince.get(ship.id) > K.layupDays * D && eco.freightLevel(st, ship.type) < K.layupFreight && c.cash > this.monthlyFixed() && act.layUp(st, ship.id).ok) { this.idleSince.delete(ship.id); return; }
    pause(12);
  }
  // Tout ce que ce navire peut faire d'ici : contrats, négoce, départ à vide. money : le bénéfice et ce que vaut le port
  // d'arrivée ; gain : la part de la route gagnée (chemin, contre, port visé). La meilleure en argent d'abord.
  options(ship) {
    const { st, ctx, c } = this, B = this.brain, T = SHIP_TYPES[ship.type], here = ship.port, i = IX[here];
    if (surveyLate(st, ship)) return [];
    const S = this.sight(ship, 'share'), P = this.purse(), out = [];
    const show = showOpen(st) && entered(st, ship) ? showOf(st) : null;
    // Un navire prêté travaille jusqu'à son retour : un port ne vaut pour lui que les jours qui lui restent après l'arrivée, et il
    // ne part pas à vide pour les affaires de la compagnie (un port manquant, un gang) : l'été s'y perdait.
    const lent = ship.lent, ahead = (days) => Math.exp(-days / AHEAD.look) * (lent ? 1 - Math.exp(-Math.max(0, (lent.until - st.t) / D - days) / AHEAD.look) : 1);
    const late = (days, to) => show && st.t + (days + 2) * D + this.legHours(to, show.port, T) > show.t;
    const add = (o) => {
      if (o.kind !== 'empty' && !o.run && B.goodBlocked?.(this, o.kind === 'contract' ? o.c.good : o.good)) return;
      if (late(o.days, o.to) || (B.keep && o.kind !== 'empty' && !B.keep(this, ship, o))) return;
      const idle = lent && o.kind === 'empty', g = (o.kind === 'empty' ? 0 : B.gain?.(this, ship, o) || 0) + (idle ? 0 : B.pull?.(this, ship, o.to, o) || 0);
      const k = o.kind === 'empty' ? 0 : counterGain(this, ship, o) + raceGain(this, ship, o), r = counterReposition(this, ship, o.to) ? 0.004 : 0;
      if (o.kind !== 'empty' && !o.run && OIL_GOODS.includes(o.kind === 'contract' ? o.c.good : o.good)) o.net -= oilVirtueLoss(c) * this.saleCost();
      if (o.kind !== 'empty' && !o.run && B.loss) { o.loss = B.loss(this, ship, o) || 0; o.net -= o.loss; }
      o.money = o.net + ahead(o.days) * S.V[IX[o.to]] + (idle ? 0 : recordWorth(this, ship, o) + (B.lure?.(this, ship, o.to, o.days) || 0))
        + (o.kind !== 'empty' && !o.run && o.net > 0 ? tridentLure(st, ship, o) : 0); // le défi de l'été
      o.gain = (o.gain || 0) + g + k + r; o.why = k + r > g ? 'contre' : B.kind;
      out.push(o);
    };
    const E = { ...S.E, ship }, money = this.moneyFor(ship);
    // Contrats : le calcul du jeu (primes, risque des missions spéciales), l'amende d'embargo comptée ici autrement.
    for (const o of jobOptions(st, ctx, ship, { costNoise: (v) => v, saleNoise: () => 1, avoidEmbargo: false, virtuous: false, finance: false, tradeBudget: 0, skip: (kind, g, to) => !!B.portBlocked?.(this, ship, to) })) {
      if (o.c.embargo) {
        const load = eco.handlingHours(here, o.c.hold, o.c.qty, ship.type) + eco.handlingHours(o.to, o.c.hold, o.c.qty, ship.type);
        o.profit = o.c.pay - (tripCost(st, ctx, ship, o.to, load)?.cost ?? Infinity) - this.taxOf(ship, o.c.pay);
      }
      const r = sanctionRisk(st, ship, o.to);
      if (r) o.profit -= r.odds * (r.fine + this.fineVirtue());
      o.net = o.profit;
      if (Number.isFinite(o.net)) add(o);
    }
    // Négoce : tous les trajets d'ici, vite ; puis les meilleurs aux devis exacts du jeu.
    if (money.own > 200000 && S.E.open[i]) {
      const M = marketOf(st), rows = [];
      for (const L of lanesOf(M, ship.type)) if (L.i === i && !B.goodBlocked?.(this, L.g)) { const d = laneDeal(this, E, M, L, money); if (d && d.profit > 0) { d.rank = d.net + ahead(d.days) * S.V[d.j] + this.worthOfGain((B.gain?.(this, ship, d) || 0) + raceGain(this, ship, d)) + recordWorth(this, ship, d); rows.push(d); } }
      for (const d of rows.sort((a, b) => b.rank - a.rank).slice(0, PLAN.exact)) { const o = this.exact(ship, d, P, money.cash); if (o) add(o); }
    }
    // À vide.
    for (let j = 0; j < PORT_IDS.length; j++) {
      if (j === i || !S.E.open[j]) continue;
      if (!(S.V[j] > 0) && !B.pull?.(this, ship, PORT_IDS[j], null) && !B.lure?.(this, ship, PORT_IDS[j], 5)) continue;
      const leg = legOf(E, i, j);
      if (leg) add({ kind: 'empty', to: PORT_IDS[j], days: leg.days, net: -leg.cost, profit: -leg.cost });
    }
    if (B.extra) for (const o of B.extra(this, ship, out.sort((a, b) => b.money - a.money))) add(o);
    return out.sort((a, b) => b.money - a.money);
  }
  // L'argent pour une cargaison de ce navire : la caisse au-dessus du plancher et de son plein, plus le crédit que la
  // compagnie s'autorise tant que la cargaison rapporte plus que l'intérêt ; pendant un rachat, seulement la trésorerie nette
  // au-dessus de sa réserve.
  moneyFor(ship) {
    const { st, c } = this, P = this.purse(), held = this.reserved(), tank = Math.max(0, tankOf(ship) - ship.fuel) * 0.6 * eco.fuelPrice(st, ship.port, ship);
    const bank = held <= 0 && P.back > P.bank ? this.room() : 0, cash = c.cash - this.floor() - tank;
    const own = held > 0 ? Math.min(cash, c.cash - c.debt - cargoLoans(st, this.cid) - held) : cash + bank;
    const box = boxLeft(ship), worth = Math.max(3e6, netWorth(st, this.cid));
    // Un navire prêté : sa caisse, sans prêt (sim/trident/bottle.js). Cet argent-là est donné pour ses achats : le plancher de la compagnie n'y touche pas.
    if (box != null) { const mine = Math.max(0, Math.min(c.cash - tank, box)); return { own: mine, room: 0, cash: mine, lambda: 0, worth }; }
    return { own: Math.max(0, own), room: held > 0 ? 0 : Math.max(0, creditRoom(st, c) - bank), cash: Math.max(0, cash), lambda: P.lambda, worth };
  }
  exact(ship, d, P, cash) {
    const { st, ctx, c } = this, hold = eco.holdFor(ship.type, d.good), q = act.quoteBuy(st, ship, d.good, d.qty);
    const loadH = eco.handlingHours(ship.port, hold, d.qty, ship.type) + eco.handlingHours(d.to, hold, d.qty, ship.type), trip = tripCost(st, ctx, ship, d.to, loadH);
    if (!trip || trip.plan.error) return null;
    const mine = this.ships.reduce((a, s) => a + (s.id !== ship.id && s.cargo && !s.cargo.contractId && s.cargo.good === d.good && s.voyage?.to === d.to ? s.cargo.qty : 0), 0); // ses autres cales en route pour ce marché
    const fixed = act.grainDeal(st, ctx, ship, d.to, { good: d.good, qty: d.qty, hold, cost: q.total }), at = (n) => quoteSellAt(st, d.to, d.good, n, trip.days, ship.id, ship.port, fixed).total;
    const sell = (mine ? at(d.qty + mine) - at(mine) : at(d.qty)) - d.qty * (eco.HANDLING_COST[hold] || 0);
    const t = d.finance ? lenderTerms(c, d.finance.dest || ship.port, d.finance.source === 'dest') : null;
    // Le prêteur avance sa part entière, dans le crédit que laisse ce qu'il faut emprunter à la banque pour l'apport.
    const loan = t ? Math.max(0, Math.min(q.total * t.ltv, creditRoom(st, c) - Math.max(0, q.total * (1 - t.ltv) - cash))) : 0, L = loanQuote(loan, t?.rate || 0, trip.days), interest = L.interest + L.short;
    const emb = (eco.isEmbargoedPort(ship.port) ? q.total : 0) + (eco.isEmbargoedPort(d.to) ? sell : 0), r = sanctionRisk(st, ship, d.to);
    const profit = sell - q.total - trip.cost - interest - partnerCut(st, c, d.to, sell - q.total - interest) - (emb ? this.taxOf(ship, emb) : 0) - (r ? r.odds * (r.fine + this.fineVirtue()) : 0);
    if (!(profit > 0)) return null;
    return { kind: 'trade', good: d.good, qty: d.qty, to: d.to, finance: d.finance, buy: q.total, own: q.total - loan, profit, days: trip.days, net: profit - P.lambda * (q.total - loan) * trip.days };
  }
  // La décision : ce qui vaut le plus, argent et route ensemble. Ce que la route coûte face au meilleur choix en argent se paie
  // avec sa part du bénéfice (spendable) ; sans elle, l'argent décide, sauf pour une promesse du chemin (promised), qui se tient
  // dès qu'elle vaut plus qu'elle ne coûte. Raté : le deuxième meilleur choix.
  choose(ship, opts) {
    if (!opts.length) return null;
    const jobs = opts.filter((o) => o.kind !== 'empty' && o.net > 0), empty = opts.filter((o) => o.kind === 'empty');
    const came = this.cameFrom.has(ship.id) ? 1.6 : 1; // arrivé à vide : il ne repart pas à vide pour un rien
    const bestJob = jobs[0], bestEmpty = empty.filter((o) => o.to !== this.cameFrom.get(ship.id))[0];
    const goes = bestEmpty && bestEmpty.money > 0 && (!bestJob || bestEmpty.money > bestJob.money + Math.max(40000, Math.abs(bestJob.money) * (PLAN.keepEmpty - 1)) * came);
    let top = goes ? bestEmpty : bestJob || null;
    const purse = this.spendable();
    if (top && this.slip()) { const rest = (goes ? empty : jobs).filter((o) => o !== top && o.money > 0); if (rest.length) return { ...rest[0], cost: 0 }; }
    const ref = Math.max(0, top?.money ?? 0);
    let pick = null, bestV = ref;
    for (const o of opts) {
      if (!(o.gain > 0)) continue;
      const cost = Math.max(0, ref - o.money);
      if (cost > purse && !this.brain.promised?.(this, o)) continue;
      const v = o.money + this.worthOfGain(o.gain);
      if (v > bestV) { bestV = v; pick = { ...o, cost }; }
    }
    return pick || (top ? { ...top, cost: 0 } : null);
  }
  // L'allure : le prix du carburant contre celui des jours (ce que le navire gagne par jour, ses frais) ; un contrat arrive à
  // l'heure avec un jour de marge.
  pace(ship, to, { until = null, slow = null } = {}) {
    const { st, ctx, c } = this, T = SHIP_TYPES[ship.type], age = eco.ageYears(st, ship), nm = ctx.distanceInfo(ship.port, to, ctx.closedCanals(st, ship))?.nm;
    if (!nm) return T.speed;
    const price = eco.fuelPrice(st, ship.port, ship), day = eco.fixedDayCost(T, c.flag, 'active', age, ship.crew) + Math.max(0, this.sight(ship, 'share').rate * this.trueK);
    let best = T.speed, low = Infinity;
    for (let k = 0.7; k <= 1.31; k += 0.05) {
      const v = Math.round(Math.min(T.maxSpeed, T.speed * k) * 2) / 2, days = nm / (24 * realKnots(ship, v));
      if (until != null && st.t + days * D > until && k < 1) continue;
      const fuel = eco.burnPerDay(T, v, age) * burnMod(ship) * days;
      if (fuel * 1.08 + T.idleBurn > tankOf(ship)) continue;
      const cost = fuel * price + days * day - (slow ? slow(v, days) : 0);
      if (cost < low - 1) { low = cost; best = v; }
    }
    return best;
  }
  // Au départ, les gardes que la route demande (guards).
  fuelFor(ship, to, speed) {
    if (!super.fuelFor(ship, to, speed)) return false;
    if (this.brain.guards) ship.guardsNext = this.brain.guards(this, ship, to, speed);
    return true;
  }
  // Le plein d'abord, puis la cargaison : payé au départ, après le chargement, l'argent du plein partait entre-temps dans la
  // cale d'un autre navire, et le chargement se revendait à perte au port d'achat.
  fill(ship, p) { const n = act.fuelToBuy(ship, (p.needFuel || 0) * (this.brain.tank || 1)); if (n >= 1) act.buyFuel(this.st, ship.id, n); }
  take(ship, o) {
    const { st, ctx, c } = this, T = SHIP_TYPES[ship.type], B = this.brain, contract = o.kind === 'contract';
    const until = contract ? o.c.deadline - (eco.handlingHours(ship.port, o.c.hold, o.c.qty, ship.type) + eco.handlingHours(o.to, o.c.hold, o.c.qty, ship.type)) - 1.5 * D : null;
    let speed = this.pace(ship, o.to, { until, slow: B.slowGain ? (v, days) => B.slowGain(this, ship, v, days) : null });
    if (act.planVoyage(st, ctx, ship, o.to, speed).error) speed = T.speed;
    if (!this.fuelFor(ship, o.to, speed)) return false;
    if (contract) {
      hireGuards(ship, o.c);
      this.fill(ship, act.planVoyage(st, ctx, ship, o.to, speed));
      if (!act.acceptContract(st, ctx, ship.id, o.c.id, { speed, autoRefuel: true }).ok) return false;
      B.afterLoad?.(this, ship, o);
      return true;
    }
    const p = act.planVoyage(st, ctx, ship, o.to, speed), fuel = Math.max(0, Math.min(tankOf(ship), p.needFuel * 1.12) - ship.fuel) * eco.fuelPrice(st, ship.port, ship);
    const lack = o.own * 1.005 + fuel + 100000 - c.cash;
    if (lack > 0) act.borrow(st, this.cid, Math.min(lack, Math.max(0, creditRoom(st, c) - (o.buy - o.own))));
    if (c.cash < o.own + fuel) return false; // jamais une cale pleine sans de quoi faire le plein
    this.fill(ship, p);
    if (!act.buyCargo(st, ctx, ship.id, o.good, o.qty, o.finance).ok) return false;
    ship.cargo.hope = Math.round(o.profit);
    B.afterLoad?.(this, ship, o);
    if (!act.depart(st, ctx, ship.id, o.to, speed, true).ok) this.wait.set(ship.id, st.t + 6);
    return true;
  }
  // Marchandise à bord : vendre ici, ou la porter où la vente et la suite valent plus.
  outlet(ship) {
    const { st, ctx, c } = this, B = this.brain, here = ship.port, S = this.sight(ship, 'share'), K = ship.cargo, sale = act.quoteSale(st, ship);
    const fee = K.qty * (eco.HANDLING_COST[K.hold] || 0), passed = K.passed || [];
    const owed = (port, days) => { if (!K.loan) return 0; const o = loanCost({ t: st.t + days * D }, K.loan, port); return o.interest + o.short + o.fee; }; // le prêt : intérêts, frais de prêt court
    let best = { port: here, v: sale?.possible ? sale.net - owed(here, 0) + S.V[IX[here]] : -Infinity };
    if (!(passed.length >= OUTLET_HOPS && best.v > -Infinity)) for (const p of PORT_IDS) {
      if (p === here || p === K.boughtAt || passed.includes(p) || !buysHere(st, p, K.good) || !eco.portHandles(p, K.hold) || !eco.fitsPort(p, ship) || strictRisk(ship, p)) continue;
      if (grudgeAt(st, c, p) || vendettaOf(st, c, p) || B.portBlocked?.(this, ship, p)) continue;
      const trip = tripCost(st, ctx, ship, p, eco.handlingHours(p, K.hold, K.qty, ship.type));
      if (!trip || trip.plan.error) continue;
      const gross = quoteSellAt(st, p, K.good, K.qty, trip.days, ship.id, undefined, act.grainDeal(st, ctx, ship, p, K)).total - fee;
      const r = sanctionRisk(st, ship, p);
      const net = gross - trip.cost - owed(p, trip.days) - partnerCut(st, c, p, gross - K.cost) - (eco.isEmbargoedPort(p) ? this.taxOf(ship, gross) : 0) - (r ? r.odds * (r.fine + this.fineVirtue()) : 0);
      const v = net + Math.exp(-trip.days / AHEAD.look) * S.V[IX[p]] - K.cost * this.purse().lambda * trip.days;
      if (v > best.v + Math.abs(sale?.net || 0) * 0.04) best = { port: p, v };
    }
    if (best.port !== here) {
      if (this.sail(ship, best.port, SHIP_TYPES[ship.type].speed)) { carryCargo(ship, here); this.idleSince.delete(ship.id); return true; }
      // De quoi faire le plein manque : une autre vente le paiera, plutôt que brader ici (dix jours au plus).
      if (!this.idleSince.has(ship.id)) this.idleSince.set(ship.id, st.t);
      if (st.t - this.idleSince.get(ship.id) < 10 * D) return false;
    }
    const cost = K.cost, good = K.good, from = K.boughtAt, qty = K.qty, hope = K.hope;
    if (!act.sellCargo(st, ctx, ship.id).ok) return false;
    if (this.report && sale) this.sales.push({ d: Math.round(st.t / D), good, qty, from, to: here, cost, hope, profit: sale.profit, type: ship.type });
    return true;
  }

  // ---------- Le QG stratégique ----------
  // Un coup par trimestre, pour ce qui retarde le plus : « Frapper ses affaires » attend quand une concurrente approche d'une victoire qu'un
  // autre coup peut arrêter d'ici là, et « Semer le doute » quand une légende finira avant (une enquête l'arrête environ quatre mois,
  // un doute se dément en dix livraisons). Aux parties du 2026-12-25, les trois rivales usaient leurs coups contre la plus respectée
  // pendant que la légende finissait.
  warMove(target, move, n) {
    const { st, c } = this, next = (r, k) => nextAt(c, r.id, k) <= st.t + WAR.aiEvery * D;
    if (move === 'frapper' && st.companies.some((r) => r.id !== this.cid && !r.bankrupt && ((k) => !!k && next(r, MOVE_OF[k]))(this.imminent(r)))) return false;
    if (move === 'doute') { const L = this.legend(); if (L && L.left <= (target.repHold ? Math.max(VICTORY.repHoldDays - (st.t - target.repHold.since) / D, navyLeft(target) * PLAN.stuntDays) : Infinity)) return false; }
    return super.warMove(target, move, n);
  }
  // La légende à contester : cinq places de record, un record dont l'enquête l'arrêterait, le coup possible dans le trimestre et payable.
  // { r, price, left (les jours qui lui restent), at (quand ce coup sera possible) } ou null.
  legend() {
    const { st, c } = this, day = Math.floor(st.t / D);
    if (this._legend?.day === day) return this._legend.v;
    let v = null;
    for (const r of st.companies) {
      if (r.id === this.cid || r.bankrupt || !moveBites(st, r, 'contester') || !contestPick(this, r)) continue;
      const price = warPrice(st, r.id), at = Math.max(st.t, nextAt(c, r.id, 'contester'), (c.warLast ?? -Infinity) + WAR.aiEvery * D);
      const left = Math.max(VICTORY.legendHoldDays - (r.legendHold ? (st.t - r.legendHold.since) / D : 0), stuntsLeft(r) * PLAN.stuntDays); // ses exploits la retiennent aussi
      if (at <= st.t + WAR.aiEvery * D && price <= PLAN.chest * this.assets() && (!v || left < v.left)) v = { r, price, left, at };
    }
    this._legend = { day, v };
    return v;
  }
  // L'argent de cette enquête, gardé en caisse le mois d'avant plutôt que remis dans les cales : au départ du compte à rebours, la plus
  // respectée n'avait de quoi la payer que quatre fois sur dix-sept, le seul maître à bord six fois.
  chest() { const L = this.legend(); return L && L.at <= this.st.t + 30 * D ? L.price : 0; }
  // L'argent d'un coup : contre un compte à rebours, toute la caisse au-dessus du plancher ; la partie se joue là.
  warCash(price, target) { return super.warCash(price, target) || (clockOf(this.st, target) && price <= this.c.cash - this.floor() + this.chest()); }
  // Le record à contester : le plus long à prouver, et seulement s'il arrête le compte à rebours (records.js). Un record ne se
  // conteste qu'une fois : mal choisi, ou trop tôt, il est perdu.
  warRecord(target, n) { return contestPick(this, target, n); }

  // ---------- Chaque jour ----------
  day(notes) {
    const { st, c } = this;
    if (c.bankrupt || st.over) return;
    this.purseMonth();
    this.treasury();
    this.pact();
    this.crew();
    this.equip();
    this.laidUp();
    watch(this); // qui commence à gagner, et l'arrêter (counter.js : les coups qui arrêtent vraiment, choix du propriétaire)
    counterDay(this);
    if (c.human) { this.auction(); this.yardDeal(); }
    this.show();
    this.summer();
    this.sabotage();
    this.fleetWeek();
    this.overLimit();
    this.brain.day?.(this, notes);
    stuntsDay(st, this.ctx, c); // les exploits de la légende
    this.defend();
    if (st.t % (30 * D) === 0) this.prune();
    if (!this.report) return;
    this.marksDaily();
    if (st.t % (30 * D) === 0) this.snapshot();
  }

  wreckMoney() { return Math.min(super.wreckMoney(), this.shipMoney()); }

  // ---------- La flotte ----------
  // Un navire à vendre comme s'il était à soi (pour les tables).
  asShip(type, age, condition, gen = 0) { return { id: -1, type, owner: this.cid, port: null, status: 'port', gen, builtT: this.st.t - age * YEAR, condition, crew: 0, fuel: 0, equip: [], cargo: null }; }
  // Ce que coûtent par an l'âge et la décote d'un navire (base.js yieldParts : décote, visites, usure, incidents), face à un
  // navire de huit ans.
  ageCost(type, age, condition) {
    const a = this.yieldParts(type, age, condition, true), b = this.yieldParts(type, 8, 90, true);
    return a.dep + Math.max(-0.5 * Math.abs(b.run), b.run - a.run) + a.fix * 0.5;
  }
  // Ce qu'un navire acheté demande tout de suite en plus de son prix : la remise en état, et la visite du chantier (tous les
  // SURVEY.every ans depuis sa construction ; une grande refonte en fin de vie) quand elle tombe dans les deux ans.
  upfront(l) {
    const T = SHIP_TYPES[l.type], wait = SURVEY.every - (l.age % SURVEY.every), age = ((l.age + wait) * SURVEY.life) / T.life, S = SURVEY.share;
    const k = S.findIndex(([a]) => a >= age), refit = age >= SURVEY.refitAge;
    const share = refit ? SURVEY.refit + (SURVEY.refitStep * (age - SURVEY.refitAge)) / SURVEY.every + 0.03 : S[k < 0 ? S.length - 1 : k][1];
    return Math.max(0, 85 - l.condition) * T.price * 2500 + (l.age > 0 ? T.price * 1e6 * share * Math.max(0, 1 - wait / 2) : 0);
  }
  // Ce que la compagnie gagne de plus par an avec ce navire, son prix sorti de la bourse des cargaisons (moins ce que la
  // banque prête de plus sur lui).
  gainOf(s, price, { fleet = this.ships, have = this.purse().have, days = 0 } = {}) {
    const backed = Math.max(0, creditLimit(this.st, this.c, fleetValue(this.st, this.cid) + price) - creditLimit(this.st, this.c)) * (1 - this.R.free);
    const left = have - price + backed;
    if (left < 0) return -Infinity;
    const more = (this.earn([...fleet, s], left) - this.earn(fleet, have)) * 365 * 0.92 * this.trueK;
    return (more - this.ageCost(s.type, eco.ageYears(this.st, s), s.condition)) * (365 / (365 + days)) - this.siegeNext() * 12;
  }
  // La dette après un achat tient-elle sous la limite de crédit, une marge en plus ? L'échange compte sans le navire qui
  // part, une commande sans le neuf (il ne vaut quelque chose pour la banque qu'à sa livraison).
  owes(price, { out = 0, days = 0 } = {}) {
    const { st, c } = this, debt = c.debt + cargoLoans(st, this.cid) + Math.max(0, price - Math.max(0, c.cash - this.floor())) - out * 0.9;
    return debt <= creditLimit(st, c, Math.max(0, fleetValue(st, this.cid) - out + (days ? 0 : price * 0.9))) * 0.92;
  }
  // Tout ce qui s'achète aujourd'hui dans le budget : occasions et chantiers. { l, s, price, days, gain }
  market(budget, opts) {
    const { st, c } = this, out = [], ok = (l) => this.brain.buyFilter?.(this, l) ?? true, wish = (g, l) => (g > 0 ? g * (this.brain.hullK?.(this, l) ?? 1) : g) + this.worthOfGain(this.brain.hullGain?.(this, l) || 0) + hullWorth(this, l.type);
    const add = (l, price, days = 0) => { const soon = this.upfront(l); if (price + soon > budget) return; const s = this.asShip(l.type, l.age, Math.max(80, l.condition), l.gen || 0), gain = wish(this.gainOf(s, price + soon, { ...opts, days }), l); if (gain > price * PLAN.hurdle && (budget === Infinity || this.owes(price, { days, out: opts.out || 0 }))) out.push({ l, s, price, days, gain }); };
    for (const l of st.used) if (act.listingOpen(st, l, this.cid) && l.price <= budget && l.condition >= 35 && ok(l)) add(l, l.price);
    if (this.fleetCount() >= 3) for (const [type, T] of Object.entries(SHIP_TYPES)) {
      if (T.vintage || eco.newShipPrice(st, type) * 0.8 > budget) continue;
      const q = act.newBuildQuote(st, c, type, act.homeYard(c)), l = { type, age: 0, condition: 100, gen: genNow(st), price: q.price };
      if (q.price <= budget && ok(l)) add(l, q.price, q.days);
    }
    return out;
  }
  // Acheter, une fois par semaine : la compagnie gagne-t-elle plus avec un navire de plus ? Quand les places manquent (la
  // limite des actionnaires), le plus gros gain ; quand l'argent manque, le meilleur gain par dollar. Flotte faite : le navire
  // le plus faible laisse sa place à un bien meilleur.
  fleetWeek() {
    const { st } = this, M = this.mind, wk = Math.floor(st.t / (5 * D));
    if (M.fleetT === wk || this.retire.keys().length) return;
    M.fleetT = wk;
    if (!this.fleetCount()) { this.startOver(); return; }
    const keep = this.shipMoney(), P = this.purse(), works = this.loneWorks(), budget = Math.min(keep, Math.max(0, this.freeCash() + (works > 0 ? -works : this.room()))), free = this.shipTarget() - this.fleetCount();
    if ((keep < Infinity || this.reserved() > 0) && budget <= 0) return;
    if (free > 0) {
      const rows = this.market(budget, { have: P.have });
      const tight = (r) => r.price * free > P.have + this.yearProfit() * 0.5;
      rows.sort((a, b) => (tight(b) ? b.gain / b.price : b.gain / Math.max(b.price, P.have / free)) - (tight(a) ? a.gain / a.price : a.gain / Math.max(a.price, P.have / free)));
      M.slot = rows[0] ? rows[0].gain - rows[0].price * PLAN.hurdle : 0;
      M.roi = rows[0] ? rows[0].gain / rows[0].price : 0;
      const pick = rows.length > 1 && this.slip() ? rows[1] : rows[0];
      if (pick && !this.better(pick, P, budget, free)) this.buy(pick);
      return;
    }
    this.swap(P, budget);
  }
  // Plus un seul navire (le début de la partie, ou le premier perdu en mer) : toute la caisse va au prochain, sans coussin.
  // D'abord ceux dont les travaux de suite (upfront) ne la mettent pas à plus de PLAN.opening (PLAN.lone) sous zéro ; sinon, tout ce qu'elle
  // peut acheter (sans cela, une compagnie qui perdait son premier navire gardait 3 M$ et ne rachetait rien pendant quatre ans).
  startOver() {
    const { st } = this, budget = this.c.cash - 150000, open = st.used.filter((u) => act.listingOpen(st, u, this.cid) && u.price <= budget && u.condition >= 35);
    const sound = open.filter((u) => u.price + this.upfront(u) <= this.c.cash + (PLAN.lone[u.type] ?? PLAN.opening)), l = sound.length ? sound : open;
    const rows = l.map((u) => ({ l: u, price: u.price, gain: this.sight(this.asShip(u.type, u.age, Math.max(80, u.condition), u.gen || 0), 'bare').rate * 365 - Math.max(0, this.upfront(u)) * 0.5 })).sort((a, b) => b.gain - a.gain);
    if (rows[0]) this.buy(rows[0]);
  }
  // Son seul navire est un modèle de PLAN.lone : tant que ses travaux sont à faire, leur argent reste en caisse et le deuxième ne s'achète pas à crédit.
  loneWorks() {
    const s = this.ships.length === 1 ? this.ships[0] : null;
    return s && PLAN.lone[s.type] != null ? this.upfront({ type: s.type, age: eco.ageYears(this.st, s), condition: s.condition }) : 0;
  }
  // Une place prise l'est pour deux ans (K.swapDays). Quand le bénéfice de l'année paierait plus de navires qu'il n'y a de places,
  // un petit navire aujourd'hui coûte la place d'un grand demain : il attend s'il gagnerait plus sur ces deux ans.
  better(pick, P, budget, free) {
    const year = this.yearProfit();
    if (!(year > 0) || (budget + year) / pick.price <= free) return false;
    const wait = (r) => Math.max(0, r.price - budget) / year, two = this.K.swapDays / 365;
    return this.market(budget + year, { have: P.have + year }).some((r) => r.gain * Math.max(0, two - wait(r)) > pick.gain * two * 1.15);
  }
  // Ce que la route laisse pour des navires (le seul maître à bord épargne pour un rachat : roads/master.js shipMoney).
  shipMoney() { return this.brain.shipMoney?.(this) ?? Infinity; }
  buy(r) {
    if (r.days) { const ok = this.orderNew(r.l.type); if (ok) this.mind.built = (this.mind.built || 0) + r.price; return ok; } // built : les navires neufs du mois (records.js noteLines)
    return !!this.buyListing(r.l);
  }
  // Un meilleur navire à la place du plus faible, jamais avant K.swapDays jours à soi (24 mois, choix du propriétaire
  // 2026-12-20 : pas de revente pour manque de rendement ; aux quatre premières parties, une exception pour bien plus grand
  // faisait la moitié des échanges). L'écart d'une année paie ce que l'échange laisse au courtier et l'équipage à refaire.
  swap(P, budget) {
    const { st, ctx } = this, M = this.mind;
    const mine = this.ships.filter((s) => s.status !== 'laidup' && !tridentStays(st, s) && !stuntStays(this.c, s) && !this.brain.keepShip?.(this, s) && !s.dark && !s.contraband && this.ripe(s)).map((s) => ({ s, r: this.sight(s, 'full').rate * 365 * this.trueK - this.ageCost(s.type, eco.ageYears(st, s), s.condition) }));
    mine.sort((a, b) => a.r - b.r);
    const weak = mine[0];
    if (!weak) return;
    const sale = eco.salePrice(st, weak.s) * 0.95, rest = this.ships.filter((s) => s !== weak.s), have = P.have + sale;
    const rows = this.market(budget + sale, { fleet: rest, have, out: eco.shipValue(st, weak.s) }).map((r) => {
      const full = this.sight(r.s, 'full').rate * 365 * this.trueK, lost = this.gainOf(weak.s, sale, { fleet: rest, have });
      return { ...r, full, more: r.gain - Math.max(0, lost) - this.brokerCut(weak.s, r.l) - 100000 - (this.brain.swapLoss?.(this, weak.s) || 0) };
    }).filter((r) => r.more > r.price * 0.05 && r.full > Math.max(0, weak.r) * this.K.better);
    rows.sort((a, b) => b.more - a.more);
    M.slot = rows[0]?.more || 0;
    const pick = rows.length > 1 && this.slip() ? rows[1] : rows[0];
    if (!pick) return;
    const w = weak.s;
    if (pick.price <= budget) { if (this.buy(pick)) { this.retire.add(w.id); this.note(`remplacera le ${w.name} (${SHIP_TYPES[w.type].name})`); } return; }
    // L'argent manque sans la vente : le vieux part d'abord, dès qu'il est à quai et vide.
    if (w.status === 'port' && !w.busyWhat && !w.cargo) { if (act.sellShip(st, ctx, w.id).ok) { this.note(`vend le ${w.name} pour plus grand`); this.buy(pick); } } else { this.retire.add(w.id); }
  }
  ripe(s) { return shipYield(this.st, s).days >= this.K.swapDays; }
  // Un navire que veut la route (une famille, l'Armada, un record à contester : base.js) : jamais au-delà de la limite du pacte,
  // et jamais à la place d'un navire de moins de 24 mois. Aux premières parties, la course à l'Armada a mis jusqu'à neuf
  // navires de trop, et les actionnaires ont pris des mois entiers de bénéfice.
  buyPlan(filter, o = {}) { return (o.swap ? this.ripe(o.swap) : this.fleetCount() < this.shipTarget()) ? super.buyPlan(filter, o) : null; }
  buildPlan(filter, o = {}) { return this.fleetCount() < this.shipTarget() ? super.buildPlan(filter, o) : null; }
  auction() {
    const { st, c } = this, a = st.auction;
    if (!auctionOpen(st) || a.out.includes(this.cid) || a.leader === 'joueur' || this.fleetCount() >= this.shipTarget()) return;
    const bid = nextBid(a), s = this.asShip(a.type, a.age ?? 10, a.condition ?? 80);
    if (bid > Math.min(this.shipMoney(), c.cash - this.safety()) || this.gainOf(s, bid) < bid * PLAN.hurdle * 1.5 || !(this.brain.buyFilter?.(this, { type: a.type, age: a.age ?? 10 }) ?? true)) return;
    const r = this.withRng((rng) => auctionBid(st, rng, this.cid));
    if (r.outcome === 'won') this.note(`emporte aux enchères un ${SHIP_TYPES[a.type].name} pour ${m(r.price)}`);
  }
  yardDeal() {
    const { st, c } = this, d = st.yardDeal;
    if (!yardDealOpen(st)) return;
    const price = yardDealPrice(st, d, this.cid);
    if (this.fleetCount() >= this.shipTarget() || price > Math.min(this.shipMoney(), this.budget()) || !(this.brain.buyFilter?.(this, { type: d.type, age: 0 }) ?? true)) return;
    if (this.gainOf(this.asShip(d.type, 0, 100, genNow(st)), price) < price * PLAN.hurdle) return;
    const r = takeYardDeal(st, this.cid, { loan: price > c.cash - this.K.cushion });
    if (r.ok) this.note(`rachète un ${SHIP_TYPES[d.type].name} d'une commande annulée (${m(r.price)})`);
  }
  // Un navire du plan (buyPlan, buildPlan de base.js) se mesure à ces tables plutôt qu'à la fiche du courtier.
  yieldOf(type, age, condition, price, o = {}) {
    if (!(this.st.companies[this.cid] && this.sights)) return super.yieldOf(type, age, condition, price, o);
    const s = this.asShip(type, age, condition), P = this.purse(), fill = P.need > 0 ? Math.min(1, P.have / P.need) : 1;
    const f = this.sight(s, 'full').rate, b = this.sight(s, 'bare').rate, yearly = (b + Math.max(0, f - b) * fill) * 365 * 0.92 * this.trueK - this.ageCost(type, age, condition);
    return { yearly, roi: yearly / (price + Math.max(0, 90 - condition) * SHIP_TYPES[type].price * 2500) };
  }

  // ---------- Les actionnaires ----------
  // La promesse de l'année : chaque genre et chaque palier pesés, la chance de les tenir (l'année qui vient au rythme des
  // derniers mois) × ce que rapportent leurs navires et leur crédit, moins ce que coûte une promesse rompue. Des tentatives de
  // rachat à la place des navires quand le chemin en veut (road.reward).
  pact() {
    const { st, c } = this, P = c.pact;
    if (!P?.open) return;
    const v = P.open.verdict, pay = this.makeGood(v), o = pactOutcome(c, v, pay), stats = P.open.stats, worth = P.open.start.worth;
    // Une promesse rompue rend ses prévisions plus prudentes, une promesse tenue leur rend confiance.
    if (v) this.mind.sure = Math.max(0.5, Math.min(1, (this.mind.sure ?? 1) * (v.grade === 'broken' ? 0.75 : v.grade === 'short' ? 0.9 : 1.1)));
    const reward = this.brain.reward?.(this) === 'buys' ? 'buys' : 'ships';
    let rows = [];
    for (const rw of reward === 'buys' ? ['buys', 'ships'] : ['ships']) {
      rows = this.promises(stats, o, worth, rw);
      if (rows.length) break;
    }
    const pick = rows.length > 1 && this.slip() ? rows[1] : rows[0] || { kind: null, tier: null, reward: 'ships' };
    const gone = saleDue(o, meetingShips(st, c)) ? this.cede() : null;
    if (pickPact(st, this.cid, { kind: pick.kind, tier: pick.tier, makeGood: pay, reward: pick.reward, ship: gone?.id ?? null }).ok) {
      this.mind.fleetT = null;
      this.note(`réunion des actionnaires : ${v ? `promesse ${v.grade}${pay ? ' (dédommagée)' : ''}, ` : ''}${pick.kind ? `promet ${pick.kind} (${PACT.tiers[pick.tier].id}, ${pick.reward === 'buys' ? 'rachats' : 'navires'}, tenue ${Math.round(pick.p * 100)} %)` : 'aucune promesse'} : limite ${c.pact.limit} navires, ${c.pact.buys} tentative(s) de rachat${c.pact.sale ? `, le conseil vend le ${c.pact.sale.name}` : ''}`);
    }
  }
  // L'année qui vient, rapportée à ce que demande une promesse : 1 = juste tenue.
  forecast(kind, tier, s, worth) {
    const c = this.c, B = this.mind.base || [], late = B.slice(-4), pace = late.length ? (late.reduce((a, v) => a + v, 0) / late.length) * 12 : 0;
    const hope = this.earn(this.ships, this.purse().have) * 365 * this.trueK * 0.8; // ce que promettent les tables aujourd'hui
    if (kind === 'profit') return (0.3 * Math.max(0, s.profit) * worth + 0.3 * pace + 0.4 * hope) / worth / PACT.goal.profit[tier];
    if (kind === 'dividend') return (Math.max(0, c.cash) + Math.max(0, Math.max(s.profit * worth, pace)) * 0.6) / (PACT.goal.dividend[tier] * worth);
    if (kind === 'honours') return Math.max(s.won, this.brain.honoursAhead?.(this) ?? 0) / PACT.goal.honours[tier];
    if (s.rep >= PACT.holdFrom) return s.rep >= PACT.hold[tier] ? 1.2 : s.rep / PACT.hold[tier] - 0.05;
    const ahead = Math.min((95 - s.rep) * 0.35, (this.brain.respectAhead?.(this) ?? Math.max(0, s.repGain) * 0.4)); // les points se gagnent de moins en moins vite
    return ahead / PACT.goal.respect[tier];
  }
  promises(s, o, worth, reward) {
    const { st, c } = this, rows = [], top = o.watch ? 0 : PACT.tiers.length - 1;
    const slot = Math.max(0, this.mind.slot || 0), fleetV = fleetValue(st, this.cid), best = this.nextShipPrice();
    const can = Math.max(0, Math.min(this.fleetTarget() - o.base, this.fleetCount() - o.base + Math.floor((Math.max(0, this.freeCash()) + this.room() + this.yearProfit() * 0.7) / Math.max(1e6, best))));
    const P = this.purse(), backYear = Math.max(0, P.back * this.trueK * 365 - P.bank * 365) * (P.short > 0 ? 1 : 0.1);
    // Sans promesse, la banque revient à son plancher : la dette de trop se paierait en navires vendus.
    const over = (bank) => Math.max(0, c.debt - bank * fleetV - standing(c).confidence * 25000) * 0.3;
    for (const kind of ['profit', 'respect', 'honours', 'dividend']) for (let tier = 0; tier <= top; tier++) {
      const h = this.forecast(kind, tier, s, worth) * Math.min(1.1, this.R.promise) * (this.mind.sure ?? 1);
      const p = Math.max(0, Math.min(0.97, h >= 1.3 ? 0.95 : h >= 1 ? 0.6 + (h - 1) * 1.15 : h >= 0.75 ? 0.15 + (h - 0.75) * 1.8 : h * 0.2));
      const g = tierGives(c, tier, o, reward), ships = Math.min(Math.max(0, g.ships), can);
      const unit = Math.max(slot, best * 0.25), loan = Math.max(0, g.bank - PACT.floor) * fleetV * backYear;
      const cost = kind === 'dividend' ? PACT.goal.dividend[tier] * worth : 0;
      const broken = (1 - p) * (PACT.brokenShips[tier] * unit * 1.5 + worth * 0.02);
      let v = ships * unit + loan + over(PACT.floor) - over(g.bank) - cost - broken;
      if (reward === 'buys') { if (p < 0.55) continue; v = g.buys * p * worth + loan - cost * 0.5; }
      if (v > 0 && p >= 0.4) rows.push({ kind, tier, reward, v, p });
    }
    if (!rows.length && o.watch) { const k = ['profit', 'dividend', 'respect', 'honours'].map((kind) => ({ kind, tier: 0, reward: 'ships', h: this.forecast(kind, 0, s, worth) })).sort((a, b) => b.h - a.h)[0]; if (k.h >= PACT.short) rows.push({ ...k, v: 0, p: 0.6 }); }
    return rows.sort((a, b) => b.v - a.v);
  }
  nextShipPrice() {
    const P = this.purse(), rows = this.market(Infinity, { have: Math.max(P.have, P.need) * 3 + 60e6 }).sort((a, b) => b.gain / b.price - a.gain / a.price);
    return rows[0]?.price || 15e6;
  }
  // Le relevé du mois, avec d'où vient et où part la vertu (outils).
  snapshot() {
    super.snapshot();
    const by = this.c.standingMonth?.virtue || {}, S = this.sheet.at(-1), r2 = (v) => Math.round(v * 100) / 100;
    S.virtueBy = Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.round(v * 10) / 10]));
    S.deedAt = Object.fromEntries(DEED_IDS.map((id) => [id, hon(this.c).deeds[id] ? 1 : r2(DEEDS[id].progress(this.st, this.c)?.frac || 0)]));
    S.reach = Object.fromEntries(RECORD_IDS.map((id) => [id, r2(recordReach(this.st, id, this.c))]));
    S.counter = this.mem.counter ? { by: this.mem.counter.by, kind: this.mem.counter.kind, e: r2(this.mem.counter.e) } : null;
  }
  // Seuil de saisie, pour le relevé : la caisse ne doit jamais s'en approcher.
  get danger() { return this.c.cash < -0.5 * seizureLimit(this.st, this.c); }
}
