// Les cerveaux qui jouent pour gagner : la base commune aux quatre chemins de victoire. Deux usages (choix du propriétaire
// 2026-12-18 : « l'IA doit être bonne pour ce qu'elle cherche à atteindre, son but avant son style ») :
// - les joueurs experts (tools/experts/play.mjs, outil d'équilibrage, pas en CI) : assis à la place d'un joueur
//   (company.human), ils n'agissent qu'avec les actions du joueur (sim/actions.js et les boutons des autres modules),
//   lisent ce que montrent les écrans et répondent à chaque question posée au joueur (encaissements, saisies, pirates,
//   offre de rachat, invitations, conseil), sans raté ni raccourci de l'IA. Guide : docs/balance/experts.md ;
// - les dirigeants de l'ordinateur (sim/leaders.js) : une compagnie de l'IA menée par le cerveau de son plan ; le jeu
//   décide pour elle ce qu'il décide pour toute IA (encaissements, saisies, ouragans), et elle rate comme l'IA selon la
//   difficulté (aiMisses : le deuxième meilleur fret). Sa mémoire vit dans la sauvegarde
//   (company.ai.leader.mind), en objets simples.
// Le « cerveau » (domination.js, reputation.js, legend.js, shadow.js) dit ce qu'il vise ; la base fait tourner les
// navires comme un armateur soigneux et défend la compagnie.
// Un armateur, un plan (choix du propriétaire 2026-12-19, option A, « gagner et grandir toute la partie, le but par-dessus ») :
// - l'armateur, le même pour tous : chaque navire prend le travail qui paie le mieux par jour, en vrai argent ; la flotte
//   grandit tant que le navire suivant paie ses frais de grande flotte (shipTarget), puis échange son plus faible contre un
//   nettement meilleur ; la trésorerie de sécurité et le crédit gardé libre suivent l'appétit pour le risque du dirigeant ;
// - le plan, un par victoire : chaque pas a un vrai prix (le bénéfice perdu face au meilleur voyage, l'allure plus lente,
//   le navire, le coup du QG stratégique ou le coup acheté) et un gain sur l'échelle de proximité (sim/closeness.js). Un pas presque aussi
//   payant que le meilleur voyage (K.tie) se prend pour rien ; les autres se paient avec la bourse du plan : le bénéfice
//   du mois que la flotte n'emploie plus (purseMonth), tout ce qui dépasse la sécurité pendant un compte à rebours (sprint).
// Aucun seuil à date ni somme fixe : chaque choix vient des chiffres de la compagnie.
// Les règles de la v0.053 (2026-12-19, le propriétaire : « they need to know how to play the shareholder game, the salon du
// bateau, the ship limit, and the sole master adjustments ») : la promesse aux actionnaires choisie et tenue (pact), des
// navires au-delà de la limite quand ils rapportent plus que la part des actionnaires (grow, buyPlan, overLimit), le salon
// naval (show, sabotage).
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { SHIP_TYPES, SURVEY } from '../../data/ships.js';
import * as eco from '../economy.js';
import * as act from '../actions.js';
import { Rng, HOURS_PER_DAY, dateOf } from '../util.js';
import { shipsOf, netWorth, assetWorth, levelOf, contractById, fleetFree, fleetStep, creditLimit, creditRoom, fleetValue, isIdle, standing, seizureLimit, bookTotal, bookNow, interestRate, shipYield } from '../core.js';
import { closeness } from '../closeness.js';
import { pactRoom, cutShare, pickPact, progress as pactProgress, track as pactTrack, outcome as pactOutcome, tierGives, saleDue, meetingShips, PACT } from '../pact.js';
import { sellOwn, tridentDay, tridentLure, tridentMove, tridentStays, tridentWreck } from '../trident/minds.js';
import { SHOW, showOf, showOpen, entered, entriesOf, enterShow, canEnter, showAnchors, afterRepair, reachT, fireshipWhy, fireshipOdds, sendFireship } from '../boatshow.js';
import { jobOptions, bestOutlet, carryCargo, aiShowMove } from '../ai.js';
import { inspectionThreshold, strictRisk, INCIDENT_BASE, wearRisk } from '../incidents.js';
import { pointCost } from '../defects.js';
import { surveyOpen, surveyLate, surveyDaysLeft, surveyQuote, surveyEstimate, refitDue } from '../survey.js';
import { collect, resolution, arbitrationOdds } from '../payments.js';
import { reportClient } from '../clients.js';
import { resolveSeized, grudgeAt } from '../dark.js';
import { resolveCase } from '../shady.js';
import { bestBribe } from '../bribe.js';
import { resolveHijack } from '../piracy.js';
import { askReprieve, ownBid, ownBreak, netCash } from '../takeover.js';
import { aiForce, forceSale, saleOn, wouldKeep, keepForced } from '../forcedsale.js';
import { ownPrice, ownWhy } from '../owntools.js';
import { aiReopen, startReopen } from '../reopen.js';
import { aiPlan, aiDefence, launchWar, warPrice, moveBites, AI_PAYS, MOVES, MOVE_OF, WAR } from '../warroom.js';
import { councilWaits, pickMeasure, canBack } from '../council.js';
import { VICTORY, VICTORY_KINDS, victoryProgress, victoryOn } from '../victory.js';
import { train, pointsFree, rank, MAX_RANK } from '../crew.js';
import { installEquipment, hasEquip, canEquip } from '../equipment.js';
import { canProspect, startProspect } from '../prospect.js';
import { tankOf, genNow } from '../tech.js';
import { auctionOpen, nextBid, auctionResale, auctionBid } from '../auction.js';
import { isSeasonal } from '../ice.js';
import { deedCount, recordCount, legendCount, RECORDS } from '../honours.js';
import { stormAhead, hurricaneOptions, crewPick, decideHurricane } from '../hurricanes.js';
import { yardDealOpen, yardDealPrice, takeYardDeal } from '../yarddeal.js';
import { BUILD_OPTIONS } from '../../data/tech.js';
import { aiMisses } from '../../data/aistyles.js';
import { stuntMove, stuntsDay, stuntSells } from './stunts.js';
import { granarySells } from '../trident/grainplan.js';
import { watch, counterGain, counterReposition, counterDay, counterKeepsWorking, counterCouncil, counterDenounce, clockOf } from './counter.js';
import { money } from '../format.js';
import { hireGuards } from '../seajobs.js';

export const D = HOURS_PER_DAY;
export const YEAR = 365 * D;

// Réglages communs (un cerveau peut en remplacer une partie avec `brain.knobs`).
export const BASE = {
  repairBelow: 66, repairTo: 92, // passer au chantier sous cet état (avec un chantier sur place)
  reserveDays: 30, // frais fixes gardés en caisse avant d'acheter une cargaison
  tradeShare: 0.6, // part de la trésorerie libre engagée dans le négoce
  layupFreight: 0.9, layupDays: 14, // désarmer un navire sans rien à faire depuis deux semaines, marché bas
  cushion: 1.5e6, // trésorerie gardée à l'achat d'un navire (la banque ne doit jamais saisir)
  threat: 0.75, // un concurrent à 75 % d'une victoire : on agit (règle 1 : c'est l'alerte que reçoit le joueur)
  tie: 0.1, // « presque aussi bien » : un pas du plan qui paie à 10 % près autant que le meilleur choix se prend pour rien
            // (voyage, navire) ; le seul nombre neuf de l'option A (le propriétaire, 2026-12-19)
  better: 1.4, // flotte faite : un navire n'en remplace un autre que s'il rapporte au moins 1,4 fois plus par an
  // … et seulement après swapDays jours à soi, jugé sur tout ce qu'il a rapporté depuis l'achat (improve, shipAverage ; choix
  // du propriétaire 2026-12-20 : « put a blocker on reselling a ship less than 24 months for inefficiency reasons »)
  swapDays: 730,
  // Ce que chaque modèle rapporte vraiment (modelK) : les navires suivis depuis au moins learnDays jours comptent ; learnPrior
  // navires « comme prévu » s'y ajoutent, pour que quelques navires seulement ne tirent pas l'estimation trop loin.
  learnDays: 180, learnPrior: 3,
};
// L'appétit pour le risque (choix du propriétaire 2026-12-19 : Lucía la plus audacieuse, Zafir un peu audacieux, Amani un
// peu prudente, Hector le plus prudent) : celui du dirigeant (data/leaders.js, risk), qu'il garde quand il change de plan ;
// un joueur expert est neutre. debt : dette au plus cette part de la valeur de la flotte ; free : part de la ligne de
// crédit gardée libre ; months : mois de frais gardés en caisse ; odds : les limites de risque du travail louche (colis,
// affaires noires) multipliées par ce nombre ; campaign : part de la trésorerie au plus dans l'argent d'un coup du QG
// stratégique (sim/warroom.js) ; promise : ce qu'il ose promettre aux actionnaires, le résultat de l'exercice clos × ce
// nombre (headroom ; à 1, il promet ce que l'exercice clos a fait).
const RISK_NEUTRAL = { debt: 0.5, free: 0.25, months: 1, odds: 1, campaign: 0.15, promise: 1 };

const YARD_CASH = 0.3; // part du prix d'une commande qui compte au choix du chantier (le reste revient dans la cote)

// Une table gardée dans un objet simple (sauvegardable) : l'interface d'une Map (get, set, has, delete) et d'un Set (add).
const keyed = (o) => ({
  get: (k) => o[k], has: (k) => k in o, delete: (k) => delete o[k],
  set(k, v) { o[k] = v; return this; }, add(k) { o[k] = 1; return this; },
  keys: () => Object.keys(o),
});

export class Expert {
  // opts : log (fonction : chaque décision importante), report (le relevé des outils : étapes, relevés mensuels),
  // mind (la mémoire, un objet simple : celle d'un dirigeant vit dans la sauvegarde), leader (un dirigeant de l'IA), risk
  // (son appétit pour le risque, data/leaders.js ; neutre sans lui).
  constructor(st, ctx, cid, brain, { log = null, report = false, mind = {}, leader = false, risk = null } = {}) {
    this.st = st; this.ctx = ctx; this.cid = cid; this.brain = this.road = brain; this.log = log; this.report = report; this.leader = leader;
    this.K = { ...BASE, ...(brain.knobs || {}) };
    this.R = { ...RISK_NEUTRAL, ...(risk || {}) };
    this.spent = {}; // ce que le plan a payé ce mois-ci, par poste (le relevé)
    this.rng = null; // un dirigeant reçoit le hasard de la journée (sim/game.js) ; un expert passe par state.rng
    const M = (this.mind = mind);
    this.wait = keyed(M.wait ??= {}); // navire → heure avant laquelle on ne le regarde plus
    this.idleSince = keyed(M.idle ??= {});
    this.cameFrom = keyed(M.from ??= {}); // navire → port quitté à vide (on n'y retourne pas aussitôt)
    this.retire = keyed(M.retire ??= {}); // navires à vendre dès qu'ils sont libres et vides (montée en gamme)
    this.marks = {}; // dates des étapes (le relevé de la partie)
    this.sheet = []; // un relevé par mois
    this.events = []; // ce qui s'est passé d'important (rachats, coups du QG stratégique, liste noire…)
    this.storms = { avoid: 0, cross: 0 }; // réponses aux ouragans (le relevé)
    if (M.mem === undefined) brain.init?.(this);
  }
  // La mémoire propre au cerveau (x.mem), dans celle de la compagnie.
  get mem() { return this.mind.mem; }
  set mem(v) { this.mind.mem = v; }
  get c() { return this.st.companies[this.cid]; }
  get ships() { return shipsOf(this.st, this.cid); }
  year() { return this.st.t / YEAR; }
  // Le hasard des actions passe par la suite de la partie, comme les boutons du jeu (main.js, app.withRng) ; un dirigeant
  // reçoit celui de la journée en cours.
  withRng(fn) {
    if (this.rng) return fn(this.rng);
    const r = new Rng(this.st.rng); const out = fn(r); this.st.rng = r.s; return out;
  }
  // Raté (difficulté) d'un dirigeant, comme toute IA : jamais pour un expert.
  misses() { return this.leader && this.withRng((r) => aiMisses(this.st, r)); }
  note(text) {
    const y = this.year().toFixed(2);
    if (this.report) this.events.push({ y: +y, text });
    this.log?.(`${y} ${this.brain.id} · ${text}`);
  }
  mark(key) { if (this.marks[key] == null) this.marks[key] = +this.year().toFixed(2); }
  // Ce qu'un joueur lit sous les médailles : la progression de chacun vers chaque victoire.
  progress(c, kind) { return victoryOn(this.st, kind) ? victoryProgress(this.st, c, kind).frac : 0; }
  // Le concurrent le plus proche d'une victoire (le plus menaçant) : { c, kind, frac } ou null.
  topThreat(min = this.K.threat) {
    let best = null;
    for (const c of this.st.companies) {
      if (c.id === this.cid || c.bankrupt) continue;
      for (const k of VICTORY_KINDS) {
        const f = this.progress(c, k);
        if (f >= min && (!best || f > best.frac)) best = { c, kind: k, frac: f };
      }
    }
    return best;
  }

  // ---------- Chaque heure ----------
  hour(notes) {
    const c = this.c;
    if (c.bankrupt || this.st.over) return;
    this.answer(notes);
    for (const ship of this.ships) if (isIdle(ship) && !ship.seized && !ship.hijacked) this.shipStep(ship);
  }

  // Les questions posées au joueur, toutes traitées tout de suite.
  answer(notes) {
    const { st, ctx, c, cid } = this;
    for (const n of notes) {
      if (n.company !== cid) continue;
      if (n.kind === 'bigoffer' && n.offer) this.brain.bigOffer?.(this, n);
      if (n.kind === 'darkboard') this.brain.darkBoard?.(this, n);
    }
    // Encaisser (le bouton « Encaisser ») ; contester une retenue quand l'arbitrage a de bonnes chances ; dénoncer ou non.
    for (const p of st.payments.filter((x) => x.company === cid)) {
      const res = this.withRng((r) => resolution(st, r, p));
      const ev = res.event;
      const contest = ev?.kind === 'contestation' && ev.withheld > 100000 && arbitrationOdds(st, c, p.client) >= 0.6;
      const r = this.withRng((rng) => collect(st, rng, p.id, contest ? 'contester' : 'accepter'));
      if (r.incident) this.withRng((rng) => reportClient(st, rng, c, r.incident, this.brain.denounce?.(this, r.incident) || counterDenounce(this) ? 'denoncer' : 'discret'));
    }
    for (const ship of this.ships) {
      if (ship.seized) {
        // Navire saisi : payer s'il vaut plus que la rançon ; équipage enlevé : payer (son expérience, sa vertu), sauf sans le sou.
        const s = ship.seized, worth = eco.shipValue(st, ship);
        const pay = (s.kind === 'crew' || worth > s.ransom * 1.1) && this.cashFor(s.ransom);
        this.withRng((rng) => resolveSeized(st, ctx, rng, ship.id, pay ? 'payer' : 'abandonner'));
        this.note(pay ? `paie ${m(s.ransom)} pour le ${ship.name} (${s.by === 'justice' ? 'caution' : 'rançon'})` : `abandonne le ${ship.name} (rançon ${m(s.ransom)})`);
      }
      if (ship.hijacked) { this.cashFor(ship.hijacked.ransom); this.withRng((rng) => resolveHijack(st, rng, ship.id, 'payer')); }
      // Ouragan droit devant (sim/hurricanes.js, depuis la v0.044) : le choix de l'équipage, le moins cher tout compris
      // (réparations, cargaison, carburant, retard) sans jamais risquer le navire, avec les chiffres de la fenêtre. Sans
      // réponse, le navire attendait en mer jusqu'au passage de l'ouragan.
      if (ship.voyage?.askHurr) {
        const a = stormAhead(st, ctx, ship, ship.voyage.askHurr.id);
        const pick = a && crewPick(st, ship, hurricaneOptions(st, ctx, ship, a));
        if (pick && decideHurricane(st, ctx, ship.id, pick).ok) this.storms[pick]++;
      }
    }
    // Colis trouvé par une douane corrompue : l'enveloppe qui coûte le moins en moyenne (sim/bribe.js), sinon l'amende.
    for (const k of (st.cases || []).filter((x) => x.company === cid)) {
      const bribe = this.brain.bribes !== false ? bestBribe(st, k) : null;
      this.cashFor(bribe ? bribe.cost : k.fine);
      const r = this.withRng((rng) => resolveCase(st, rng, k.id, bribe ? bribe.id : 'payer'));
      this.note(bribe ? `soudoie la douane (${r.bribed ? 'réussi' : 'raté'})` : `paie une amende de douane de ${m(k.fine)}`);
    }
    // Offre de rachat : demander six mois aux actionnaires (une fois par offre).
    for (const b of (st.bids || []).filter((x) => x.target === cid && x.status === 'pending' && !x.asked)) {
      const r = this.withRng((rng) => askReprieve(st, rng, b.id));
      this.note(`offre de rachat de ${st.companies[b.by].name} (${m(b.price)}) : délai ${r.granted ? 'obtenu' : 'refusé'}`);
      if (!r.granted) this.brain.underBid?.(this, b);
    }
    // Un navire vendu de force (sim/forcedsale.js) : la réponse d'une compagnie de l'ordinateur, tout de suite (un expert assis à la
    // place d'un joueur ne la reçoit pas à la fin du préavis).
    const sale = saleOn(st, cid);
    if (sale && !sale.leaving && wouldKeep(st, sale) && keepForced(st, sale.id).ok) this.note(`garde le ${sale.shipName}, que ${st.companies[sale.by].name} voulait prendre : ${m(sale.value)} à l'équipage`);
    if (councilWaits(st, cid)) {
      // Sa réputation parfaite tient : un cerveau de la réputation se fait soutenir par le conseil (sim/council.js canBack).
      const id = (this.brain.backed && canBack(st, cid) ? 'soutien' : null) || counterCouncil(this) || this.brain.council?.(this) || 'charte';
      if (pickMeasure(st, cid, id).ok) this.note(`conseil maritime : « ${id} »`);
    }
  }
  // Trouver de quoi payer (emprunter ce qui manque, comme le bouton « Emprunter et payer »).
  cashFor(amount) {
    const c = this.c;
    if (c.cash >= amount + 50000) return true;
    const room = creditRoom(this.st, c);
    const need = amount + 200000 - c.cash;
    if (room >= need) act.borrow(this.st, this.cid, need);
    return c.cash >= amount;
  }

  // ---------- Un navire libre à quai ----------
  shipStep(ship) {
    const { st, ctx, c, K } = this;
    const T = SHIP_TYPES[ship.type], here = ship.port, B = this.brain;
    if ((this.wait.get(ship.id) || 0) > st.t) return;
    const pause = (h) => this.wait.set(ship.id, st.t + h);
    if (ship.dark) { if (!this.sail(ship, ship.dark.to, T.speed)) pause(24); return; }
    if (this.retire.has(ship.id) && !ship.cargo && !ship.contraband && sellOwn(st, ctx, ship).ok) { this.retire.delete(ship.id); return; }
    if (!ship.cargo && aiShowMove(st, ctx, ship)) return; // inscrit au salon naval : il y va à temps, se fait beau, attend (sim/ai.js)
    if (this.repair(ship, true)) return;
    // Contrat à bord (départ manqué) : repartir, ou abandonner si le port d'arrivée s'est fermé.
    if (ship.cargo?.contractId) {
      const k = contractById(st, ship.cargo.contractId);
      if (k && act.undeliverable(st, ship) && act.abandonContract(st, ship.id).ok) return;
      if (k && this.sail(ship, k.to, T.speed)) return;
      pause(12); return;
    }
    // Marchandise à bord : vendre ici ou là où elle se vend mieux.
    if ((stuntSells(c, ship) || granarySells(st, ship)) && act.sellCargo(st, ctx, ship.id).ok) return; // le tour du monde de la légende (brains/stunts.js)
    if (ship.cargo) {
      const best = bestOutlet(st, ctx, ship, { avoidEmbargo: B.avoidEmbargo(this), skip: (p) => !!B.portBlocked?.(this, ship, p) });
      if (best.port !== here && this.sail(ship, best.port, T.speed)) { carryCargo(ship, here); return; }
      if (!act.sellCargo(st, ctx, ship.id).ok) pause(24);
      return;
    }
    if (this.repair(ship, false)) return;
    if (this.fixNow(ship)) return;
    if (ship.condition < 52 && PORTS[here].repair < 2 && this.toYard(ship, 2)) return;
    if (surveyOpen(st, ship) && this.survey(ship)) return;
    if (tridentMove(st, ctx, c, ship)) return; // le défi de l'été (sim/trident/minds.js)
    if (this.stunt(ship)) return;
    if (B.shipHook?.(this, ship)) return;
    const opts = this.options(ship);
    const plan = this.choose(opts); // un pas du plan (ou d'un contre), pour rien ou payé par la bourse
    const best = plan || (opts[1]?.score > 0 && this.misses() ? opts[1] : opts[0]); // raté d'un dirigeant : le deuxième meilleur
    if (best && (plan || best.score > 0) && this.take(ship, best)) {
      if (plan) this.spend(plan.cost, plan.why);
      this.idleSince.delete(ship.id); this.cameFrom.delete(ship.id);
      return;
    }
    if (!canProspect(ship) && this.withRng((rng) => startProspect(st, rng, ship, ctx)).ok) return;
    if (this.reposition(ship)) return;
    if (!this.idleSince.has(ship.id)) this.idleSince.set(ship.id, st.t);
    // Désarmer seulement dans un marché déprimé (pas faute de trésorerie : un navire désarmé faute d'argent ne repart plus).
    // (jamais quand le cerveau veut toute la flotte au travail : L'Armada compte les jours où tous ses navires travaillent)
    if (!B.keepWorking?.(this) && !counterKeepsWorking(this) && st.t - this.idleSince.get(ship.id) > K.layupDays * D && eco.freightLevel(st, ship.type) < K.layupFreight && c.cash > this.monthlyFixed() && act.layUp(st, ship.id).ok) { this.idleSince.delete(ship.id); return; }
    pause(12);
  }

  // Les exploits de la légende (brains/stunts.js) : un navire attendu à un rendez-vous, ou en route autour du monde. Les chargements sont ceux
  // du jeu, sans prêt.
  stunt(ship) {
    const { st, ctx, c } = this, T = SHIP_TYPES[ship.type], spare = c.cash - tankOf(ship) * eco.fuelPrice(st, ship.port, ship) - this.monthlyFixed() * 0.5;
    return stuntMove(st, ctx, c, ship, {
      jobs: () => jobOptions(st, ctx, ship, { costNoise: (v) => v, saleNoise: () => 1, avoidEmbargo: true, virtuous: false, finance: false, tradeBudget: Math.max(0, spare) }),
      take: (o) => { if (o.kind === 'trade') o.own = o.buy = act.quoteBuy(st, ship, o.good, o.qty).total; return this.take(ship, o); },
      sail: (to) => this.sail(ship, to, T.speed),
      pause: (h) => this.wait.set(ship.id, st.t + h),
    });
  }

  // Les chargements d'ici : contrats et négoce (le même calcul que le capitaine à la barre, sans erreur d'estimation), en
  // vrai argent (score : le bénéfice par jour, l'amende attendue d'un voyage risqué déduite), et ce que chacun apporte au
  // plan (gain : la part de l'échelle de proximité gagnée, sim/closeness.js) ou à un contre (counter.js). Un navire inscrit
  // au salon naval ne prend que ce qui le ramène à temps.
  options(ship) {
    const { st, ctx, c, K } = this, B = this.brain, T = SHIP_TYPES[ship.type];
    const show = showOpen(st) && entered(st, ship) ? showOf(st) : null;
    // De quoi faire le plein ici et payer un mois de frais fixes de toute la flotte avant d'engager de l'argent dans une
    // cargaison (sinon les autres navires restent à quai faute de carburant).
    // Une réserve pour un rachat (reserved) : le négoce seulement avec la trésorerie nette au-dessus d'elle, sans prêt.
    const reserve = tankOf(ship) * eco.fuelPrice(st, ship.port, ship) + this.monthlyFixed() * (K.reserveDays / 30) + 1e6;
    const held = this.reserved(), cash = held > 0 ? Math.min(c.cash - reserve, netCash(st, c) - held) : c.cash - reserve;
    const raw = jobOptions(st, ctx, ship, {
      costNoise: (v) => v, saleNoise: () => 1, avoidEmbargo: B.avoidEmbargo(this), virtuous: false, finance: !!B.finance && !(held > 0),
      tradeBudget: Math.max(0, cash * (B.tradeShare ?? K.tradeShare)),
      skip: (kind, g, to, trip) => !!B.portBlocked?.(this, ship, to) || !!B.skip?.(this, ship, kind, g, to, trip),
    });
    const out = [];
    for (const o of raw) {
      if (B.keep && !B.keep(this, ship, o)) continue;
      if (show && st.t + (o.days + 2) * D + this.legHours(o.to, show.port, T) > show.t) continue;
      o.score = (o.profit + (o.profit > 0 ? tridentLure(st, ship, o) : 0)) / Math.max(1, o.days); // le défi de l'été ne rend jamais bon un voyage à perte
      const g = B.gain?.(this, ship, o) || 0, k = counterGain(this, ship, o);
      o.gain = g + k;
      o.why = k > g ? 'contre' : B.kind;
      out.push(o);
    }
    return out.sort((a, b) => b.score - a.score);
  }
  // Le pas du plan à prendre parmi ces chargements, ou null : un voyage qui fait avancer le plan (gain) et paie presque
  // autant que le meilleur (K.tie) ne coûte rien ; sinon il coûte ce qu'il fait perdre face au meilleur (bénéfice par jour
  // × jours), payé par la bourse s'il y tient. Le plus de progrès par dollar d'abord.
  choose(opts) {
    if (!opts.length) return null;
    const ref = Math.max(0, opts[0].score), purse = this.spendable(), tie = this.K.tie;
    let pick = null, best = 0;
    for (const o of opts) {
      if (!(o.gain > 0)) continue;
      const pay = o.profit;
      const free = pay > 0 && o.score >= ref * (1 - tie);
      const cost = free ? 0 : Math.max(0, ref * Math.max(1, o.days) - pay);
      if (cost > purse) continue;
      const r = o.gain / (cost + tie * ref * Math.max(1, o.days) + 1);
      if (r > best) { best = r; pick = o; pick.cost = cost; }
    }
    return pick;
  }
  // Heures de mer d'un port à un autre à la vitesse de service (Infinity sans route).
  legHours(from, to, T) {
    if (from === to) return 0;
    const nm = this.ctx.distanceInfo(from, to)?.nm;
    return nm ? nm / T.speed : Infinity;
  }
  take(ship, o) {
    const { st, ctx } = this, T = SHIP_TYPES[ship.type], B = this.brain;
    // Une allure plus lente que le plan paie (la vertu de la réputation) : { speed, cost }, prise si la bourse la couvre.
    const slow = B.slow?.(this, ship, o);
    const speed = slow && slow.cost <= this.spendable() ? slow.speed : T.speed;
    if (!this.fuelFor(ship, o.to, speed)) return false;
    if (o.kind === 'contract') {
      hireGuards(ship, o.c); // convoi de danger : des gardes au départ
      if (!act.acceptContract(st, ctx, ship.id, o.c.id, { speed, autoRefuel: true }).ok) return false;
      B.afterLoad?.(this, ship, o);
    } else {
      if (!act.buyCargo(st, ctx, ship.id, o.good, o.qty, o.finance).ok) return false;
      B.afterLoad?.(this, ship, o);
      if (!act.depart(st, ctx, ship.id, o.to, speed, true).ok) this.wait.set(ship.id, st.t + 6);
    }
    if (speed !== T.speed) this.spend(slow.cost, 'allure');
    return true;
  }
  fuelFor(ship, to, speed) {
    const p = act.planVoyage(this.st, this.ctx, ship, to, speed);
    if (p.error) return false;
    const cost = Math.max(0, Math.min(tankOf(ship), p.needFuel * 1.12) - ship.fuel) * eco.fuelPrice(this.st, ship.port, ship);
    return this.cashFor(cost);
  }
  sail(ship, to, speed) {
    if (!this.fuelFor(ship, to, speed)) return false;
    return act.depart(this.st, this.ctx, ship.id, to, speed, true).ok;
  }
  // Réparer : près du seuil des inspecteurs (nearOnly), ou sous le seuil d'entretien du cerveau.
  repair(ship, nearOnly) {
    const { st, ctx, K } = this, T = SHIP_TYPES[ship.type];
    if (PORTS[ship.port].repair < 1) return false;
    const age = eco.ageYears(st, ship), th = inspectionThreshold(age);
    const near = ship.condition < th + 6;
    // Un navire prêté se répare juste ce qu'il faut pour rester en règle : le neuf partirait avec lui le 31 août.
    if (!near && (nearOnly || ship.lent || ship.condition >= K.repairBelow)) return false;
    const to = ship.lent ? th + 12 : Math.max(K.repairTo, th + 12);
    const rc = eco.repairCost(st, ship, ship.port, to);
    if (!rc || rc.points <= 5) return false;
    // Une vieille coque dont la remise en état coûte plus du double de ce qu'elle vaudrait : vendue.
    if (!nearOnly && rc.cost > eco.shipValue(st, { ...ship, condition: 92 }) * 2 && age > T.life - 3 && this.ships.length > 1 && !ship.cargo && sellOwn(st, ctx, ship).ok) return true;
    return this.cashFor(rc.cost) && act.repair(st, ship.id, to).ok;
  }
  // Les avaries que le cerveau veut voir réparées dès qu'un chantier du port sait le faire, quel que soit l'état du navire
  // (brain.mustFix : des ids du carnet ; la réputation : celles qui coûtent de la vertu, « Coque rouillée à vue »).
  fixNow(ship) {
    const ids = this.brain.mustFix?.(this, ship);
    if (!ids?.length) return false;
    const rc = act.repairQuote(this.st, ship, 100, ids);
    if (!rc?.jobs.some((j) => j.how === 'fix')) return false;
    return this.cashFor(rc.cost) && act.repair(this.st, ship.id, 100, ids).ok;
  }
  toYard(ship, need) {
    const { st, ctx } = this;
    let best = null;
    for (const p of PORT_IDS) {
      if (p === ship.port || PORTS[p].repair < need || !eco.fitsPort(p, ship) || strictRisk(ship, p) || this.brain.portBlocked?.(this, ship, p)) continue;
      const d = ctx.distanceInfo(ship.port, p)?.nm;
      if (d && (!best || d < best.d)) best = { p, d };
    }
    return !!best && this.sail(ship, best.p, SHIP_TYPES[ship.type].speed);
  }
  // Visite du chantier : faite au premier chantier de la fenêtre ; la grande refonte seulement si elle vaut le coup.
  survey(ship) {
    const { st, ctx } = this;
    if (refitDue(ship) && this.ships.length > 1) {
      const est = surveyEstimate(st, ship);
      if (est && est.cost > eco.shipValue(st, { ...ship, condition: SURVEY.refitTo }) * 1.5) { if (sellOwn(st, ctx, ship).ok) { this.note(`vend le ${ship.name} plutôt que sa refonte`); return true; } }
    }
    if (this.brain.survey?.(this, ship)) return true; // l'ombre : un certificat de complaisance là où il se vend
    const q = surveyQuote(st, ship);
    if (q) return this.cashFor(q.cost) && act.survey(st, ship.id).ok;
    if (!surveyLate(st, ship) && surveyDaysLeft(st, ship) > SURVEY.sail) return false;
    return this.toYard(ship, refitDue(ship) ? 2 : 1);
  }
  // Rien ici : aller là où des contrats attendent ce navire (au plus près), jamais tout de suite d'où il vient à vide.
  reposition(ship) {
    const { st, ctx, c } = this, B = this.brain, T = SHIP_TYPES[ship.type], here = ship.port;
    let best = null;
    for (const p of PORT_IDS) {
      if (p === here || p === this.cameFrom.get(ship.id) || !eco.fitsPort(p, ship) || strictRisk(ship, p) || grudgeAt(st, c, p) || B.portBlocked?.(this, ship, p)) continue;
      if (B.avoidEmbargo(this) && eco.isEmbargoedPort(p)) continue;
      const d = ctx.distanceInfo(here, p)?.nm;
      if (!d) continue;
      if (isSeasonal(p) && act.planVoyage(st, ctx, ship, p, T.speed * 0.9).iceRisk > 0) continue;
      const n = st.contracts.filter((k) => k.from === p && k.takenBy === null && eco.holdFor(ship.type, k.good) && !act.checkContract(st, ctx, { ...ship, port: p, cargo: null }, k)).length;
      const w = (n + (B.repositionBonus?.(this, ship, p) || 0) + counterReposition(this, ship, p)) / (d + 800);
      if (w > 0 && (!best || w > best.w)) best = { p, w };
    }
    if (!best || !this.sail(ship, best.p, T.speed * 0.9)) return false;
    this.cameFrom.set(ship.id, here);
    return true;
  }

  // ---------- Chaque jour ----------
  day(notes) {
    const { st, c } = this;
    if (c.bankrupt || st.over) return;
    this.purseMonth(); // la bourse d'abord : le bénéfice du mois lui va avant de rembourser la dette (treasury)
    this.treasury();
    this.pact(); // la réunion des actionnaires, et la limite du pacte (sim/pact.js)
    this.crew();
    this.equip();
    this.laidUp();
    watch(this); // qui commence à gagner, et le contrer (counter.js)
    counterDay(this);
    // Enchères et commandes annulées : les boutons du joueur ; l'IA (et donc un dirigeant) a les siens (sim/auction.js,
    // sim/yarddeal.js aiTakesDeal).
    if (c.human) { this.auction(); this.yardDeal(); }
    this.show(); // le salon naval : les inscrits, à l'annonce (sim/boatshow.js)
    this.summer();
    this.sabotage();
    this.grow(); // les navires qui paient d'abord, le plan ensuite (option A)
    this.brain.day?.(this, notes);
    stuntsDay(st, this.ctx, c); // les exploits de la légende
    this.defend();
    if (st.t % (30 * D) === 0) this.prune();
    if (!this.report) return;
    this.marksDaily();
    if (st.t % (30 * D) === 0) this.snapshot();
  }
  // Le défi de l'été (sim/trident/minds.js) : les engagements d'un expert assis à la place du joueur (pour l'ordinateur, game.js
  // s'en charge), et l'épave d'Augustin, avec l'argent de tout achat de navire.
  summer() {
    this.withRng((rng) => {
      if (this.c.human) tridentDay(this.st, this.ctx, rng, this.c);
      const full = this.fleetCount() >= this.shipTarget(), old = full ? this.wreckSwap() : null;
      if (tridentWreck(this.st, this.ctx, rng, this.c, this.wreckMoney(), { full, old })) { if (old) this.retire.add(old.id); return; }
      const over = full ? this.wreckOver() : null;
      if (over != null && tridentWreck(this.st, this.ctx, rng, this.c, this.wreckMoney(), { over })) this.mind.wreck = this.st.trident.now.data.pick[this.cid].ship;
    });
  }
  // Flotte pleine et aucun navire à échanger : l'épave prend une place de plus que la limite des actionnaires, une seule, comme un
  // joueur peut le faire (choix du propriétaire, 2026-12-29 : un joueur s'était retrouvé seul dans ce défi, ses deux rivales à 4 navires
  // sur 4). Rend ce que les actionnaires en prendraient par an ; null si la place existe, ou si une promesse qui s'annonce rompue leur
  // ferait vendre un navire fin juin à cause d'elle (sim/pact.js saleDue). Vendue après l'été si elle est encore de trop (overLimit).
  wreckOver() {
    const { st, c } = this, P = c.pact, n = this.fleetCount();
    if (!P || n !== pactRoom(c)) return null;
    return pactTrack(st, c)?.tone === 'broken' && n <= P.prevLimit ? null : this.cutFor(1, 0, this.yearProfit());
  }
  wreckMoney() { return this.budget(); }
  // Flotte pleine : le navire qui céderait sa place à l'épave, le moins cher de ceux qu'on peut échanger (K.swapDays à soi).
  wreckSwap() {
    return this.ships.filter((s) => s.status !== 'laidup' && !s.dark && !s.contraband && !this.retire.has(s.id) && !this.brain.keepShip?.(this, s) && shipYield(this.st, s).days >= this.K.swapDays)
      .sort((a, b) => eco.shipValue(this.st, a) - eco.shipValue(this.st, b))[0] || null;
  }
  // Une fois par mois : oublier les navires partis (la mémoire d'un dirigeant est sauvegardée) ; une défense du QG stratégique
  // quand un coup l'a touchée dans l'année ou qu'il ne lui reste que la fin d'une victoire (sim/warroom.js aiDefence), payée par la bourse.
  prune() {
    const own = new Set(this.ships.map((s) => String(s.id)));
    for (const T of [this.wait, this.idleSince, this.cameFrom, this.retire]) for (const k of T.keys()) if (!own.has(k)) T.delete(k);
    delete this.mind.threats; delete this.mind.campT; // la mémoire des campagnes d'avant (v0.057)
    const d = aiDefence(this.st, this.c, { room: this.spendable() });
    if (d) { this.spend(d.price, 'campagnes'); this.note(`QG stratégique : défense « ${d.id} » pour un an (${m(d.price)})`); }
  }
  monthlyFixed() { return this.ships.reduce((s, sh) => s + eco.fixedDayCost(SHIP_TYPES[sh.type], this.c.flag, sh.status, 0, sh.crew) * 30, 0); }

  // ---------- L'argent : sécurité, crédit, bourse du plan (option A) ----------
  // Les frais d'un mois quoi qu'il arrive : ceux des navires et les frais de grande flotte du mois écoulé (ce que le joueur lit dans
  // ses comptes : la règle qui les calcule peut changer sans toucher au cerveau).
  costsMonth() { return this.monthlyFixed() + Math.max(0, -(this.c.lastMonth?.siege || 0)); }
  // La trésorerie gardée pour les mauvais mois (R.months de frais), plus le coussin, plus le dividende promis aux
  // actionnaires mis de côté au fil de l'exercice (dividendDue).
  safety() { return this.costsMonth() * this.R.months + this.K.cushion + this.dividendDue(); }
  // Le crédit qu'on s'autorise : la ligne, prêts sur cargaison déduits, moins sa part gardée libre (R.free), une dette au plus R.debt de la flotte.
  // Pendant qu'une offre de rachat ou une créance attend, ou qu'un rachat en vue s'épargne (brain.reserve), aucun emprunt :
  // un rachat se paie en trésorerie nette, et chaque dollar emprunté la baisse d'autant.
  room() {
    const { st, c, R } = this;
    if (this.reserved() > 0) return 0;
    return Math.max(0, Math.min(creditRoom(st, c) - creditLimit(st, c) * R.free, fleetValue(st, this.cid) * R.debt - c.debt));
  }
  // La caisse libre pour les navires : au-dessus de la sécurité et de la bourse du plan (choix du propriétaire, 2026-12-19,
  // carte « Protect it » : la bourse reste au plan, les navires s'achètent avec ce qui la dépasse ; avant, un navire qui
  // payait reprenait l'argent mis de côté, et la légende et la réputation n'avançaient presque que sur des voyages gratuits).
  // Peut être négative (la caisse sous la sécurité). Avec une réserve (reserved), jamais plus que la trésorerie nette
  // au-dessus d'elle.
  freeCash() {
    const free = this.c.cash - this.safety() - (this.mind.purse || 0), r = this.reserved();
    return r > 0 ? Math.min(free, netCash(this.st, this.c) - r) : free;
  }
  // La trésorerie nette (liquidités moins dettes et prêts sur cargaison) que garde le cerveau pour un rachat ou une créance
  // (brain.reserve : le prix d'une offre ou d'une créance en cours, ou du rachat en vue, avec la marge de l'IA). Choix du
  // propriétaire, 2026-12-20, « Offers keep their cash until the vote » : avant, les navires continuaient d'acheter des
  // cargaisons à crédit et le plan de dépenser pendant la semaine du vote, et 28 offres sur 55 tombaient faute de
  // trésorerie nette le jour du vote. Revue à chaque heure de jeu.
  reserved() {
    const t = this.st.t;
    if (this._reserved?.t !== t) this._reserved = { t, v: Math.max(0, this.brain.reserve?.(this) || 0) };
    return this._reserved.v;
  }
  // De quoi acheter un navire : la caisse libre, plus le crédit qu'on s'autorise.
  budget(extraDebt = true) { return Math.max(0, this.freeCash() + (extraDebt ? this.room() : 0)); }
  // Navires et commandes au chantier ; ce que le suivant ajouterait chaque mois aux frais de grande flotte.
  fleetCount() { return this.ships.filter((s) => !s.lent).length + this.st.orders.filter((o) => o.owner === this.cid).length; }
  siegeNext() { return fleetStep(this.fleetCount() + 1, fleetFree(this.st, this.cid)); }
  // La flotte grandit encore : sous la taille où le navire suivant paie ses frais de grande flotte, et un navire qui rapporte est à
  // vendre dans son budget, intérêts payés (bestListing). Un navire hors de portée ne compte pas : sinon, une compagnie qui
  // gagne lentement « grandissait » toujours (le pacte relève sa limite chaque juillet) et sa bourse ne se remplissait
  // jamais (parties du 2026-12-19 : bourses à 0-3 M$, légende à 0-20 %).
  growing() {
    const B = this.brain;
    if (this.fleetCount() >= this.shipTarget()) return false;
    return !!this.bestListing(this.budget(true), (l) => B.buyFilter?.(this, l) ?? true);
  }
  // La bourse du plan, au premier jour du mois : le résultat du mois écoulé (rachats à part), quand il est positif, que la
  // trésorerie de sécurité est faite et que la flotte ne grandit plus (les navires qui paient passent d'abord). Jamais plus
  // que ce que la caisse a au-dessus de la sécurité (un remboursement de la dette la réduit d'autant).
  purseMonth() {
    const { st, c } = this, M = this.mind, d = dateOf(st.t), key = d.getUTCFullYear() * 12 + d.getUTCMonth();
    if (M.purseM === key) return;
    M.purseM = key;
    if (!this.report) this.spent = {}; // (le relevé des outils le vide à chaque feuille du mois)
    const L = c.lastMonth || {}, result = bookTotal(L) - (L.rachats || 0), spare = c.cash - this.safety();
    // Le bénéfice du mois avant l'impôt et la part des actionnaires (ce sur quoi elle se prend, sim/pact.js cutBase), les
    // douze derniers (yearProfit).
    if (c.lastMonth) M.base = [...(M.base || []), result - (L.impots || 0) - (L.actionnaires || 0)].slice(-12);
    if (result > 0 && spare > 0 && !this.growing()) M.purse = (M.purse || 0) + result;
    M.purse = Math.max(0, Math.min(M.purse || 0, spare, this.brain.purseCap?.(this) ?? Infinity));
  }
  // Le bénéfice gagné mais pas encore versé à la bourse (purseMonth le verse un mois après sa clôture) : quand la flotte ne
  // grandit plus, la caisse le garde au lieu de rembourser la dette avec (choix du propriétaire, 2026-12-19, « Savings
  // before debt » : avant, treasury remboursait chaque jour tout ce qui dépassait la sécurité et la bourse, et la bourse
  // d'un dirigeant endetté restait à zéro). Le 1er, le mois d'avant vient d'être versé : seul le mois qui se clôt compte.
  pending() {
    const { st, c } = this, day = Math.floor(st.t / D);
    if (this._pending?.day === day) return this._pending.v;
    const res = (b) => (b ? Math.max(0, bookTotal(b) - (b.rachats || 0)) : 0);
    const v = this.growing() ? 0 : res(bookNow(st, c)) + (dateOf(st.t).getUTCDate() === 1 ? 0 : res(c.lastMonth));
    this._pending = { day, v };
    return v;
  }
  // Un compte à rebours court (le sien, ou celui d'un concurrent) : le plan et les contres peuvent prendre tout ce qui
  // dépasse la trésorerie de sécurité (les six derniers mois d'une victoire, ou ceux qui restent pour l'empêcher).
  sprint() {
    const { st } = this, day = Math.floor(st.t / D);
    if (this._sprint?.day !== day) {
      const own = (closeness(st, this.c, this.brain.kind)?.parts.find((p) => p.key === 'hold')?.frac || 0) > 0;
      this._sprint = { day, v: own || st.companies.some((r) => r.id !== this.cid && clockOf(st, r)) };
    }
    return this._sprint.v;
  }
  // Ce que le plan peut dépenser maintenant, et ce qu'il dépense (why : le poste, pour le relevé).
  // Une promesse de bénéfice en retard sur son rythme (sim/pact.js progress) : le plan attend, la flotte gagne d'abord (hors
  // compte à rebours).
  spendable() {
    const r = this.reserved();
    const spare = Math.max(0, Math.min(this.c.cash - this.safety(), r > 0 ? netCash(this.st, this.c) - r : Infinity));
    if (this.sprint()) return spare;
    return this.promiseBehind() ? 0 : Math.min(this.mind.purse || 0, spare);
  }
  spend(v, why = 'plan') {
    if (!(v > 0)) return;
    this.mind.purse = Math.max(0, (this.mind.purse || 0) - v);
    this.spent[why] = (this.spent[why] || 0) + v;
  }
  treasury() {
    const { st, c } = this, fixed = this.monthlyFixed();
    if (c.cash < 0) act.borrow(st, this.cid, -c.cash + fixed * 0.5);
    // Découvert que la banque ne couvre plus : vendre soi-même le navire qui rapporte le moins (à quai et vide), avant
    // qu'elle ne saisisse (elle vend au hasard, et chaque navire saisi baisse encore le plafond de crédit).
    // Même chose quand il ne reste ni trésorerie ni crédit pour le carburant du mois : les navires resteraient à quai.
    const dry = c.cash + creditRoom(st, c) < fixed * 0.5 + 300000 && st.t - (this.mind.rescue ?? -1e9) > 20 * D;
    if ((c.bankNotice || c.cash < -0.8 * seizureLimit(st, c) || dry) && this.ships.length > 1) {
      this.mind.rescue = st.t;
      const idle = this.ships.filter((s) => s.status !== 'sea' && !s.lent && !s.cargo && (!s.busyWhat || s.status === 'laidup') && !s.dark && !s.contraband);
      const weak = idle.sort((a, b) => this.yieldOf(a.type, eco.ageYears(st, a), a.condition, eco.shipValue(st, a)).roi - this.yieldOf(b.type, eco.ageYears(st, b), b.condition, eco.shipValue(st, b)).roi)[0];
      if (weak && act.sellShip(st, this.ctx, weak.id).ok) this.note(`vend le ${weak.name} pour couvrir un découvert`);
    }
    // La dette, un outil et pas un état : tout ce que la caisse a au-dessus de la sécurité, de la bourse du plan et du
    // bénéfice qui va à la bourse (pending) la rembourse (la ligne se tire de nouveau au prochain achat qui paie ses
    // intérêts, bestListing). Au-dessus du plafond (une promesse rompue ou manquée l'abaisse, chaque navire vendu aussi),
    // la bourse rembourse aussi, l'argent d'un navire vendu compris. Avant (2026-12-19), la caisse remboursait au-dessus de
    // 6 M$ et deux mois de frais : les dirigeants restaient au bout de leur ligne, et Lucía, à 27-35 % d'intérêts (liste
    // noire, confiance basse), y laissait tout son bénéfice.
    const over = c.debt > creditLimit(st, c);
    const keep = over ? this.safety() : this.brain.keepCash?.(this) ?? this.safety() + (this.mind.purse || 0) + this.pending();
    if (c.debt > 0 && c.cash > keep) act.repay(st, this.cid, Math.min(c.debt, c.cash - keep));
    // Toujours au-delà : une créance peut la briser (sim/takeover.js BREAK) et toute la bourse part à la dette. Le navire
    // qui rapporte le moins est vendu dès qu'il est libre, un à la fois, jusqu'à revenir sous la limite (choix du
    // propriétaire, 2026-12-20, « Respect goes after its fifth deed » : la réputation y restait 21 à 22 mois, sans rien
    // pour l'aide ni le salon).
    if (c.debt > creditLimit(st, c) && this.ships.length > 1 && !this.retire.keys().length) {
      const weak = this.ships.filter((s) => !s.lent).map((s) => ({ s, y: this.shipYearly(s) })).sort((a, b) => a.y - b.y)[0].s;
      this.retire.add(weak.id);
      this.note(`vendra le ${weak.name} : sa dette dépasse sa limite de crédit`);
    }
  }
  // Équipage : le niveau voulu par le cerveau (par défaut : chevronné sur les navires chers ou récents), et les points
  // d'expérience dépensés aussitôt (écran Équipage).
  crew() {
    const { st, c } = this;
    for (const sh of this.ships) {
      if (sh.status !== 'port' || sh.busyWhat) continue;
      const T = SHIP_TYPES[sh.type], age = eco.ageYears(st, sh);
      // Vieux briscards au niveau 3 : le meilleur équipage, au salaire de base (on y passe dès qu'il est débloqué).
      const briscards = rank(sh, 'briscard') >= MAX_RANK;
      const want = briscards ? 3 : this.brain.crewLevel?.(this, sh) ?? (T.price >= 120 ? 2 : T.price >= 55 && age < 20 ? 1 : 0);
      if ((sh.crew || 0) !== want && ((sh.crew || 0) < 3 || briscards) && c.cash > act.crewChangeFee(st, sh, want) + this.K.cushion) act.setCrew(st, sh.id, want);
    }
    for (const sh of this.ships) {
      const order = this.brain.skills?.(this, sh) || ['briscard', 'entretien', 'mecanique', 'negociation', 'logistique', 'combat'];
      while (pointsFree(sh) > 0) {
        const id = order.find((k) => rank(sh, k) < MAX_RANK);
        if (!id || !train(st, sh.id, id).ok) break;
      }
    }
  }
  // Au chantier : protection anti-pirates, hélice économe, atelier de bord ; le cerveau ajoute le sien (cachettes…).
  equip() {
    const { st, c, K } = this;
    for (const sh of this.ships) {
      if (sh.status !== 'port' || sh.busyWhat || !PORTS[sh.port].repair) continue;
      const want = this.brain.equipment?.(this, sh) || [];
      // L'armateur soigneux : la protection anti-pirates, l'hélice économe sur un navire gardé, l'atelier sur un vieux.
      if (c.cash > 3e6 + K.cushion) want.push('citadelle');
      if (c.cash > 8e6 + K.cushion && eco.ageYears(st, sh) < 18) want.push('economiseur');
      if (c.cash > 4e6 + K.cushion && eco.ageYears(st, sh) >= 18) want.push('atelier');
      for (const id of want) if (!hasEquip(sh, id) && canEquip(sh, id) && installEquipment(st, sh.id, id).ok) break;
    }
  }
  laidUp() {
    const { st, ctx, c } = this;
    for (const sh of this.ships) {
      if (sh.status !== 'laidup') continue;
      if (this.retire.has(sh.id)) { if (sellOwn(st, ctx, sh).ok) this.retire.delete(sh.id); continue; }
      if ((eco.freightLevel(st, sh.type) >= 0.97 || this.brain.keepWorking?.(this)) && c.cash > 20000 + SHIP_TYPES[sh.type].opex * 3 + 400000) act.reactivate(st, sh.id);
    }
  }
  // Enchères (joueurs seulement) : un navire voulu, sous sa cote de revente, sans toucher à la bourse du plan.
  auction() {
    const { st, c } = this, a = st.auction;
    if (!auctionOpen(st) || a.out.includes(this.cid) || a.leader === 'joueur' || !this.brain.shipWish?.(this, a.type)) return;
    const bid = nextBid(a);
    if (bid < auctionResale(st, a) * 0.85 && c.cash - (this.mind.purse || 0) > bid + this.K.cushion * 2) {
      const r = this.withRng((rng) => auctionBid(st, rng, this.cid));
      if (r.outcome === 'won') this.note(`emporte aux enchères un ${SHIP_TYPES[a.type].name} pour ${m(r.price)}`);
    }
  }
  // Commande annulée (sim/yarddeal.js) : un modèle que le cerveau veut, à moitié construit, 10 % sous le prix du chantier
  // et livré en un mois, s'il rapporte, si la flotte a de la place et si le budget garde de la marge.
  yardDeal() {
    const { st, c } = this, d = st.yardDeal;
    if (!yardDealOpen(st) || !this.brain.shipWish?.(this, d.type)) return;
    const price = yardDealPrice(st, d, this.cid);
    if (this.fleetCount() >= this.shipTarget()) return;
    if (this.yieldOf(d.type, 0, 100, price).yearly <= interestRate(c) * Math.max(0, price - this.freeCash()) || price * 1.3 > this.budget()) return;
    const r = takeYardDeal(st, this.cid, { loan: price > c.cash - this.K.cushion });
    if (r.ok) this.note(`rachète un ${SHIP_TYPES[d.type].name} d'une commande annulée (${m(r.price)})`);
  }
  // Défense : quand une victoire adverse est imminente (règle n° 1 : tout le monde est prévenu), le coup du QG stratégique
  // qui vise son chemin (sim/warroom.js MOVE_OF : contester un record, semer le doute, barrer ses rachats, faire tomber un
  // contact), avec les trois sortes que son propre chemin ne demande pas (AI_PAYS). Un coup par trimestre (warMove).
  defend() {
    const { st } = this;
    for (const r of st.companies) {
      if (r.id === this.cid || r.bankrupt) continue;
      const kind = this.imminent(r);
      if (!kind) continue;
      if (this.brain.defendWith) this.brain.defendWith(this, { c: r, kind, frac: this.progress(r, kind) });
      else this.warMove(r, MOVE_OF[kind], 3);
    }
    if (st.t % (7 * D) === 0) this.reopenOne();
  }
  // Imminente : la concurrente est à l'alerte (VICTORY.alerts[0], 75 % : tout est prêt, sim/closeness.js ROAD), ou son compte
  // à rebours court, ou son offre ou sa créance. Une seule ligne pour les quatre chemins depuis l'échelle à points fixes
  // (2026-12-22). Avant : 90 % et une réputation de 97 pour le respect, que l'échelle n'atteint plus qu'une fois le compte à
  // rebours parti (r.repHold le dit déjà) ; 85 % pour l'ombre, soit 72 jours après le départ de son compte à rebours, quand
  // l'échelle d'avant y passait un an plus tôt (parties rejouées du 2026-12-22 : 85 % à 6,3 et 6,4 ans, compte à rebours à
  // 7,3 et 7,4 ans).
  imminent(r) {
    const { st } = this, at = (k) => this.progress(r, k) >= VICTORY.alerts[0];
    if (victoryOn(st, 'reputation') && (r.repHold || at('reputation'))) return 'reputation';
    if (victoryOn(st, 'domination') && (at('domination') || ownBid(st, r.id) || ownBreak(st, r.id))) return 'domination'; // presque tout le monde racheté, ou une offre ou une créance en cours
    if (victoryOn(st, 'shadow') && at('shadow')) return 'shadow';
    if (victoryOn(st, 'legend') && (r.legendHold || at('legend'))) return 'legend';
    return null;
  }
  // Un coup du QG stratégique (sim/warroom.js) contre une concurrente : move (son chemin, ou « Frapper ses affaires »), n sortes
  // au plus (le cran). Au plus un coup par trimestre (WAR.aiEvery), avec ce que son propre chemin ne demande pas (AI_PAYS :
  // la réputation ne paie ni confiance, ni vertu, ni infamie ; la légende aucun record ; le seul maître ni tentative ni place ;
  // l'ombre aucune étoile), par sa voie préférée. L'argent au plus une part de la trésorerie (R.campaign, l'appétit pour le
  // risque), payé par la bourse du plan ; sans lui, d'autres sortes. Seulement quand il arrête quelque chose (sim/warroom.js
  // moveBites, choix du propriétaire 2026-12-23) : joué trop tôt, il use le trimestre, et un record ne se conteste qu'une fois.
  warMove(target, move, n = 1) {
    const { st, c } = this;
    if (!target || target.bankrupt || !move || st.t - (c.warLast ?? -Infinity) < WAR.aiEvery * D || !moveBites(st, target, move)) return false;
    const pays = AI_PAYS[this.brain.kind] || { route: 'official', never: [] };
    const price = warPrice(st, target.id);
    const record = move === 'contester' ? this.warRecord(target, n) : undefined;
    if (record === null) return false;
    const plan = aiPlan(st, this.cid, target.id, move, { n: Math.max(1, Math.min(3, n)), never: pays.never, route: pays.route, cash: this.warCash(price, target), record });
    if (!plan) return false;
    const r = this.withRng((rng) => launchWar(st, rng, this.cid, plan));
    if (!r.ok) return false;
    c.warLast = st.t;
    if (plan.kinds.includes('argent')) this.spend(price, 'campagnes');
    this.note(`QG stratégique : « ${MOVES[move].name} » contre ${target.name}, ${plan.route === 'official' ? 'officiel' : 'sous la table'}, cran ${r.move.level} (${plan.kinds.join(', ')})${plan.record ? `, ${RECORDS[plan.record]?.name}` : ''}`);
    return true;
  }
  warCash(price) { return price <= this.c.cash * this.R.campaign && price <= this.spendable(); }
  // Le record à contester : le premier de la liste (undefined : sim/warroom.js aiPlan) ; null : aucun, le coup attend (planner.js).
  warRecord() { return undefined; }

  // Forcer la vente d'un navire (QG stratégique, sim/forcedsale.js) : quand sa meilleure offre de rachat a trop peu de chances, et que
  // la peur des actionnaires la remettrait à sa portée (aiForce).
  forceOne() {
    const { st, cid } = this, k = aiForce(st, cid);
    if (!k || !forceSale(st, cid, k.target.id, k.row.ship.id).ok) return false;
    this.note(`QG stratégique : force la vente du ${k.row.ship.name} de ${k.target.name} (${m(k.row.price)}, ${Math.round(k.row.share * 100)} % de sa flotte ; ${k.ships} navire(s) pour ${Math.round(k.p * 100)} % de chances)`);
    return true;
  }

  // Rouvrir un record (QG stratégique, sim/reopen.js aiReopen) : quand il lui manque une place à sa légende, ou que celle d'une autre
  // tient à ce record, et que sa propre preuve irait plus vite. Payé par la bourse du plan.
  reopenOne() {
    const { st, cid, c } = this, price = ownPrice(st, c);
    if (ownWhy(st, c, 'rouvrir') || price > this.spendable()) return;
    const k = aiReopen(st, cid, this.brain.kind === 'legend');
    if (!k || !this.withRng((rng) => startReopen(st, rng, cid, k.target.id, k.record, k.stake)).ok) return;
    this.spend(price, 'campagnes');
    this.note(`QG stratégique : rouvre « ${RECORDS[k.record].name} » de ${k.target.name} (${m(price)}, « ${RECORDS[k.stake].name} » en gage)`);
  }

  // ---------- Le pacte des actionnaires (sim/pact.js) ----------
  // La réunion de fin juin (la même pour un joueur expert et un dirigeant) : dédommager une promesse d'argent rompue quand
  // cela coûte moins que ce que la limite garde, puis promettre. Le reste de l'exercice : tenir la promesse (spendable,
  // safety) et rester sous la limite tant qu'un navire de trop ne paie pas la part des actionnaires (overLimit).
  pact() {
    const { st, c } = this, P = c.pact;
    if (!P?.open) { this.overLimit(); return; }
    const v = P.open.verdict, pay = this.makeGood(v);
    // L'exercice clos tel que le lit la réunion (sim/pact.js yearStats) : le bénéfice sur la valeur d'aujourd'hui, sur
    // laquelle la promesse se chiffre (le même bénéfice pèse moins dans une compagnie qui a grandi), et porté à douze mois
    // à la première réunion (an 1, six mois).
    const stats = P.open.stats;
    // Navires ou rachats (sim/pact.js, 2026-12-20) : le cerveau qui veut racheter (brain.reward) promet des rachats, au palier
    // le plus haut que l'exercice clos aurait tenu ; sinon, ou s'il n'en tiendrait aucun, la promesse à navires.
    const o = pactOutcome(c, v, pay), buys = this.brain.reward?.(this) === 'buys' ? this.buysPromise(stats, o) : null;
    const pick = buys || { ...this.promise(stats, o, P.open.start.worth), reward: 'ships' };
    // Promesse rompue avec une flotte au-delà de la limite où elle retombe (sim/pact.js saleDue, choix du propriétaire
    // 2026-12-23) : le conseil vend un navire et garde le prix ; il lui désigne celui qui lui rapporte le moins (cede).
    const gone = saleDue(o, meetingShips(st, c)) ? this.cede() : null;
    if (pickPact(st, this.cid, { kind: pick.kind, tier: pick.tier, makeGood: pay, reward: pick.reward, ship: gone?.id ?? null }).ok) {
      const was = v ? `promesse ${v.grade}${pay ? ' (dédommagée)' : ''}, ` : '';
      this.note(`réunion des actionnaires : ${was}${pick.kind ? `promet ${pick.kind} (${PACT.tiers[pick.tier].id}, ${pick.reward === 'buys' ? 'rachats' : 'navires'})` : 'aucune promesse'} : limite ${c.pact.limit} navires, ${c.pact.buys} tentative(s) de rachat${c.pact.sale ? `, le conseil vend le ${c.pact.sale.name}` : ''}`);
    }
  }
  // Le navire désigné au conseil quand il en vend un : celui qui a le moins rapporté depuis son achat (shipAverage, comme
  // overLimit, sans durée de possession : ici le conseil en prend un de toute façon), hors ceux que le plan garde s'il en
  // reste d'autres.
  cede() {
    // Jamais, s'il y en a un autre, un navire en lice au Trident (tridentStays) : l'épave à peine achetée partait au conseil.
    const out = this.ships.filter((s) => !tridentStays(this.st, s)), free = out.filter((s) => !this.brain.keepShip?.(this, s));
    return (free.length ? free : out.length ? out : this.ships).map((s) => ({ s, y: this.shipAverage(s) })).sort((a, b) => a.y - b.y)[0]?.s || null;
  }
  // La promesse part du besoin (choix du propriétaire 2026-12-19 : « why promising things that don't help her? ») : le
  // palier le plus bas qui donne les navires voulus (pactNeed) et, sans prêteur de l'ombre (qui ignore le pacte), le
  // crédit qui porte la dette ; rien quand il ne faut ni l'un ni l'autre. Puis, de ce palier vers le bas, le premier que
  // l'exercice clos (yearStats, ce que lit la réunion) aurait tenu, dans le genre où il l'aurait tenu avec le plus de marge
  // (à égalité, l'ordre du plan, brain.promise). Ce qu'il ose promettre (R.promise) fixe la marge (headroom). Le dividende, de
  // l'argent qui sort, en dernier : quand les navires qu'il ouvre rapportent plus en un an qu'il ne coûte.
  //
  // Une dette au-dessus de ce que prête le plancher (PACT.floor : où tombe le plafond sans promesse, et à peu près après une
  // promesse rompue) ne survivrait pas à un échec : la promesse se juge alors sans optimisme (R.promise ramené
  // à 1 au plus), et faute de mieux, la promesse prudente la plus à portée, si l'exercice clos l'aurait au moins « juste »
  // tenue (PACT.short). De même sous surveillance, dont seule une promesse tenue fait sortir, quand il veut des navires.
  promise(stats, o, worth) {
    const { st, c } = this, order = this.brain.promise || ['profit', 'respect', 'honours'];
    const top = o.watch ? 0 : PACT.tiers.length - 1, want = this.pactNeed(o), fleet = fleetValue(st, this.cid);
    const tierFor = (ok) => { const t = PACT.tiers.findIndex((_, i) => ok(tierGives(c, i, o))); return t < 0 ? top : Math.min(t, top); };
    const need = Math.max(want.ships > 0 ? tierFor((g) => g.ships >= want.ships) : -1, want.bank ? tierFor((g) => g.bank * fleet >= c.debt) : -1);
    if (need < 0) return { kind: null, tier: null };
    const odds = want.bank ? Math.min(1, this.R.promise) : this.R.promise;
    for (let tier = need; tier >= 0; tier--) {
      let best = null;
      for (const kind of order) {
        const h = this.headroom(kind, tier, stats, odds);
        if (h >= 1 && (!best || h > best.h)) best = { kind, tier, h };
      }
      if (best) return best;
    }
    const ship = want.ships > 0 ? Math.max(0, this.bestListing(Infinity)?.y.yearly || 0) : 0;
    for (let tier = need; tier >= 0; tier--) {
      if (this.headroom('dividend', tier, stats, odds) >= 1 && tierGives(c, tier, o).ships * ship > PACT.goal.dividend[tier] * worth) return { kind: 'dividend', tier };
    }
    if (want.bank || o.watch) {
      const best = order.map((kind) => ({ kind, tier: 0, h: this.headroom(kind, 0, stats, odds) })).sort((a, b) => b.h - a.h)[0];
      if (best && best.h >= PACT.short) return best;
    }
    return { kind: null, tier: null };
  }
  // Une promesse « rachats » : le palier le plus haut que l'exercice clos aurait tenu, dans le genre où il l'aurait tenu
  // avec le plus de marge (ordre du plan à égalité) ; null s'il n'en tiendrait aucune.
  buysPromise(stats, o) {
    const order = this.brain.promise || ['profit', 'respect', 'honours'];
    for (let tier = o.watch ? 0 : PACT.tiers.length - 1; tier >= 0; tier--) {
      const best = order.map((kind) => ({ kind, tier, reward: 'buys', h: this.headroom(kind, tier, stats) })).filter((x) => x.h >= 1).sort((a, b) => b.h - a.h)[0];
      if (best) return best;
    }
    return null;
  }
  // Ce qu'il attend du pacte. Les navires : ceux que l'année qui vient paierait (la trésorerie au-dessus de la sécurité, un
  // an de bénéfice et le crédit qu'on s'autorise, au prix de la meilleure occasion qui paie ses intérêts), au plus la taille
  // où le suivant paie ses frais de grande flotte (fleetTarget), au-delà de la limite sans promesse (o.base). Le crédit : sans
  // prêteur de l'ombre, quand la dette dépasse ce que prête le plancher.
  pactNeed(o) {
    const { st, c } = this;
    const best = this.bestListing(Infinity, (l) => this.brain.buyFilter?.(this, l) ?? true);
    const money = Math.max(0, this.freeCash()) + this.yearProfit() + this.room();
    const more = best ? Math.floor(money / Math.max(1, best.l.price)) : 0;
    return {
      ships: Math.max(0, Math.min(this.fleetTarget(), this.fleetCount() + more) - o.base),
      bank: !c.lender && c.debt > PACT.floor * fleetValue(st, this.cid),
    };
  }
  // Ce que l'exercice clos a fait, rapporté à ce que demande la promesse, × ce que le dirigeant ose promettre (R.promise,
  // data/leaders.js) : à 1, ce que dit l'étiquette « risqué » de la réunion (sim/pact.js risky), et c'est là que sont Hector
  // et Lucía depuis le 2026-12-22 ; Zafir (×1,25) promet jusqu'à un quart de plus que ce qu'il a fait, Amani (×0,75) un quart
  // de moins. Une réputation à tenir (PACT.holdFrom et plus) : seulement le niveau qu'on a déjà ; pas
  // encore au premier (80 à 84), les points gagnés face à ceux qui manquent.
  headroom(kind, tier, s, odds = this.R.promise) {
    if (kind === 'respect' && s.rep >= PACT.holdFrom && s.rep < PACT.hold[0]) return (s.repGain * odds) / (PACT.hold[tier] - s.rep);
    if (kind === 'respect' && s.rep >= PACT.holdFrom) return s.rep >= PACT.hold[tier] ? s.rep / PACT.hold[tier] : 0;
    const have = kind === 'profit' ? s.profit : kind === 'respect' ? s.repGain : kind === 'honours' ? s.won : Math.max(s.profit, s.cash);
    return (have * odds) / PACT.goal[kind][tier];
  }
  // Dédommager (sim/pact.js makeGoodPrice) : quand le prix tient dans la trésorerie au-dessus de la sécurité et coûte moins
  // que ce que rapportent en un an les navires que la limite garde (ceux du dernier palier, au rendement moyen de la flotte).
  // Rompue avec une flotte au-delà de la limite où elle retombe, le conseil vendrait aussi un navire et garderait le prix
  // (sim/pact.js saleDue) : le prix de celui qu'il lui désignerait (cede) s'ajoute à ce que le dédommagement épargne.
  makeGood(v) {
    if (v?.makeGood == null) return false;
    const P = this.c.pact, ships = this.ships, kept = Math.max(0, P.limit - P.prevLimit);
    const avg = ships.length ? ships.reduce((a, sh) => a + Math.max(0, this.shipYearly(sh)), 0) / ships.length : 0;
    const gone = meetingShips(this.st, this.c) > P.prevLimit ? this.cede() : null;
    return v.makeGood <= this.c.cash - this.safety() && v.makeGood < kept * avg + (gone ? eco.salePrice(this.st, gone) : 0);
  }
  // Au-delà de la limite (une promesse rompue, un rachat, un navire du plan) : le navire qui rapporte le moins
  // est vendu dès qu'il est libre s'il rapporte moins que ce qu'il fait prendre aux actionnaires. Comme un remplacement
  // (improve) : seulement un navire à soi depuis K.swapDays jours au moins, jugé sur tout ce qu'il a rapporté depuis son
  // achat (shipAverage). Choix du propriétaire, 2026-12-22 (proposition B retenue : pas de revente pour la limite avant 24 mois) :
  // au fret du jour et sans durée, l'achat au-delà de la limite (grow) suivi de cette vente faisait un remplacement en deux
  // temps qui contournait la règle des 24 mois ; sur la v0.061, 1 875 des 2 413 navires partis d'une flotte l'étaient
  // ainsi, après 165 jours en médiane. En attendant, la part des actionnaires se paie. Le même jour, second choix : l'armateur
  // n'achète plus au-delà de la limite (grow), la vente ne sert plus qu'aux flottes qui la dépassent autrement.
  overLimit() {
    const k = this.ships.filter((s) => !s.lent).length - pactRoom(this.c), wreck = this.mind.wreck;
    // L'épave d'Augustin prise en plus (wreckOver) : l'été jugé, elle repart si elle est encore de trop, sinon elle reste.
    if (wreck != null && !tridentStays(this.st, { id: wreck, owner: this.cid })) {
      delete this.mind.wreck;
      if (k > 0 && this.ships.some((s) => s.id === wreck)) { this.retire.add(wreck); this.note('vendra l\'épave d\'Augustin remise à neuf : l\'été est fini, et elle dépasse la limite du pacte'); return; }
    }
    if (k <= 0 || this.retire.keys().length) return;
    const weak = this.ships.filter((s) => !s.lent && !this.brain.keepShip?.(this, s) && shipYield(this.st, s).days >= this.K.swapDays)
      .map((s) => ({ s, y: this.shipAverage(s) })).sort((a, b) => a.y - b.y)[0];
    if (!weak || weak.y >= this.cutFor(k, weak.y, this.yearProfit() - Math.max(0, weak.y))) return;
    this.retire.add(weak.s.id);
    this.note(`vendra le ${weak.s.name} : au-delà de la limite du pacte, il rapporte moins que la part des actionnaires`);
  }
  // Ce que prennent de plus par an les actionnaires pour le k-ième navire au-delà de la limite (sim/pact.js cutShare, sur le
  // bénéfice du mois), s'il rapporte y par an et que le reste de la flotte fait base.
  cutFor(k, y, base) {
    if (k <= 0) return 0;
    return (cutShare(k) - cutShare(k - 1)) * Math.max(0, base) + cutShare(k) * Math.max(0, y);
  }
  // Le bénéfice d'une année avant l'impôt et la part des actionnaires (ce sur quoi elle se prend), au rythme des douze
  // derniers mois (purseMonth). Lu après la part (P.profit), il baissait à chaque navire au-delà de la limite et la faisait
  // paraître petite : au premier essai (2026-12-19), des dirigeants lui laissaient presque tout leur bénéfice.
  yearProfit() {
    const B = this.mind.base || [];
    return B.length ? (Math.max(0, B.reduce((a, v) => a + v, 0)) / B.length) * 12 : 0;
  }
  // Le dividende promis, mis de côté au fil de l'exercice (la réunion le verse de la trésorerie).
  dividendDue() {
    const P = this.c.pact;
    if (P?.kind !== 'dividend' || P.open) return 0;
    const p = pactProgress(this.st, this.c);
    return p ? p.need * p.elapsed : 0;
  }
  promiseBehind() {
    const P = this.c.pact;
    if (P?.kind !== 'profit' || P.open) return false;
    const day = Math.floor(this.st.t / D);
    if (this._behind?.day !== day) this._behind = { day, v: !!pactProgress(this.st, this.c)?.behind };
    return this._behind.v;
  }

  // ---------- Le salon naval (sim/boatshow.js) ----------
  // (Un plan qui le veut coûte que coûte, brain.mustShow : showAll, plus bas.) À l'annonce (une fois par salon) : les inscrits, parmi les navires qui peuvent y être SHOW.aiLead jours avant. Un plan
  // qui lit la vertu (brain.virtueGain : ce qu'elle fait monter de son échelle) inscrit ceux qui en apportent le plus par
  // dollar, jusqu'à SHOW.max, payés par la bourse : la remise en état au chantier du salon et le travail perdu (SHOW.aiLead
  // jours de ce que rapporte le navire) ; le Pavillon d'honneur en plus pour le plan qui le lit (brain.prizeGain), avec
  // l'équipe qui en passe la barre d'abord (ses navires aux plus d'ancres), même quand la vertu est à son plafond et
  // qu'aucun navire seul ne la passe (choix du propriétaire, 2026-12-19, « Aim for a fifth deed » : avant, un navire sans
  // vertu à gagner ne s'inscrivait pas, et « Grand pavois » ne venait jamais). Les autres montrent leur plus beau navire
  // tel quel (deux ancres au moins, comme l'IA, sim/boatshow.js aiEntries) : un mois sans fret, moins que K.tie de son
  // année, un pas presque gratuit.
  show() {
    const { st, ctx } = this, S = showOf(st), B = this.brain;
    if (!S || !showOpen(st)) return;
    if (B.mustShow?.(this)) { this.showAll(S); return; }
    if (this.mind.showY === S.year) return;
    this.mind.showY = S.year;
    const rows = [];
    for (const s of this.ships) {
      if (canEnter(st, s)) continue;
      const at = reachT(st, ctx, s, S.port);
      if (at == null || at > S.t - SHOW.aiLead * D) continue;
      const now = showAnchors(st, s), fix = afterRepair(st, s, S.port), better = !!fix && fix.r.anchors > now.anchors;
      const anchors = better ? fix.r.anchors : now.anchors;
      rows.push({ s, now: now.anchors, a: anchors, repair: better ? fix.q.cost : 0, v: Math.min(SHOW.virtueMax, anchors * SHOW.perAnchor), work: (Math.max(0, this.shipYearly(s)) * SHOW.aiLead) / 365 });
    }
    const picks = [];
    let cost = 0;
    if (B.virtueGain) {
      // Le Pavillon d'honneur (brain.prizeGain) compte pour l'inscrit dont les ancres passent le total gagnant du dernier
      // salon (dit par le journal ; au premier salon, aucun repère : le premier inscrit).
      const bar = Math.max(1, st.boatShowLast?.best ?? 0), purse = this.spendable();
      const gain = (v, a) => B.virtueGain(this, v) + (B.prizeGain && a >= bar ? B.prizeGain(this, v) : 0);
      const price = (r) => r.repair + r.work;
      let v = 0, a = 0;
      const team = [];
      for (const r of [...rows].sort((p, q) => q.a - p.a || price(p) - price(q))) {
        if (team.length >= SHOW.max || team.reduce((s, t) => s + t.a, 0) >= bar) break;
        team.push(r);
      }
      const tv = team.reduce((s, t) => s + t.v, 0), ta = team.reduce((s, t) => s + t.a, 0), tc = team.reduce((s, t) => s + price(t), 0);
      if (B.prizeGain && ta >= bar && tc <= purse && gain(tv, ta) > 0) { picks.push(...team); v = tv; a = ta; cost = tc; }
      for (const r of rows.sort((p, q) => q.v / (price(q) + 1) - p.v / (price(p) + 1))) {
        if (picks.length >= SHOW.max) break;
        if (picks.includes(r)) continue;
        const g = gain(v + r.v, a + r.a) - gain(v, a);
        if (!(g > 0) || cost + price(r) > purse) continue;
        picks.push(r); v += r.v; a += r.a; cost += price(r);
      }
    } else {
      const r = rows.filter((x) => x.now >= 2).sort((a, b) => b.now - a.now || a.work - b.work)[0];
      if (r) picks.push(r);
    }
    const ok = picks.filter((r) => enterShow(st, this.cid, r.s.id).ok);
    if (!ok.length) return;
    if (B.virtueGain) this.spend(cost, 'salon');
    this.note(`salon naval ${S.year} : inscrit ${ok.map((r) => r.s.name).join(', ')}`);
  }
  // Un plan qui veut le salon coûte que coûte (brain.mustShow : « Grand pavois » pas encore gagné, reputation.js) : chaque jour
  // du salon annoncé, ses navires les plus beaux (ancres après la remise en état au chantier du salon, sim/boatshow.js
  // afterRepair) qui peuvent être à quai deux jours avant le jour dit, jusqu'à SHOW.max inscrits, sans regarder ce qu'ils
  // coûtent ni rapportent. Un inscrit ne prend plus que le fret qui le ramène à temps (options), puis y va (sim/ai.js
  // aiShowMove). Choix du propriétaire 2026-12-20, « Hard code something so she is participating to the salon until she gets
  // the deed » : avant, un seul regard le jour de l'annonce, seulement les navires à SHOW.aiLead jours du port, et une
  // inscription payée par la bourse (les dirigeants « réputation » de la partie 2 de la v0.056 : 10 salons sur 83).
  // Le premier inscrit (le plus beau) sans compter ; les deux autres seulement quand la bourse paie leur remise en état et
  // le mois de fret perdu (SHOW.aiLead jours de ce que rapporte le navire) et que la dette reste sous la limite de crédit.
  // Choix du propriétaire 2026-12-21 (« Yes, all three ») : sans ce regard, deux ou trois de ses trois à cinq navires
  // partaient chaque année ; ventes forcées (dette au-dessus de la limite) un à trois mois après le salon, rachetée dans
  // cinq parties sur sept (petit test v0.058, graines 1 à 8).
  showAll(S) {
    const { st, ctx, cid, c } = this, have = entriesOf(st, cid);
    if (have.length >= SHOW.max) return;
    const rows = [];
    for (const s of this.ships) {
      if (have.includes(s.id) || canEnter(st, s)) continue;
      const at = reachT(st, ctx, s, S.port);
      if (at == null || at > S.t - 2 * D) continue;
      const now = showAnchors(st, s).anchors, fix = afterRepair(st, s, S.port), better = !!fix && fix.r.anchors > now;
      const a = better ? fix.r.anchors : now;
      if (a > 0) rows.push({ s, a, at, price: (better ? fix.q.cost : 0) + (Math.max(0, this.shipYearly(s)) * SHOW.aiLead) / 365 });
    }
    rows.sort((p, q) => q.a - p.a || p.at - q.at);
    const ok = [];
    for (const r of rows) {
      if (have.length + ok.length >= SHOW.max) break;
      const extra = have.length + ok.length > 0;
      if (extra && (r.price > this.spendable() || !creditRoom(st, c))) continue;
      if (!enterShow(st, cid, r.s.id).ok) continue;
      if (extra) this.spend(r.price, 'salon');
      ok.push(r);
    }
    if (ok.length) this.note(`salon naval ${S.year} : inscrit ${ok.map((r) => r.s.name).join(', ')} (Grand pavois visé)`);
  }
  // Saboter l'écluse du salon (sim/boatshow.js sendFireship, ✮2 dans un gang) : pour le plan de l'ombre (brain.sabotage :
  // l'ordre des mers recule), ou contre une concurrente qui file vers « La plus respectée » et y défile (elle en perd la
  // vertu). Le jour où l'ordinateur le fait (SHOW.fireship.aiDays avant), payé par la bourse, si la chance d'être pris
  // reste sous celle de la règle (SHOW.fireship.caught) × l'appétit pour le risque (R.odds).
  sabotage() {
    const { st } = this, S = showOf(st), F = SHOW.fireship;
    if (!S || Math.round((S.t - st.t) / D) !== F.aiDays || fireshipWhy(st, this.cid)) return;
    const others = Object.keys(S.entries).map(Number).filter((id) => id !== this.cid && S.entries[id]?.length);
    const k = this.mem?.counter, against = k?.kind === 'reputation' && others.includes(k.by);
    if (!against && !(this.brain.sabotage && others.length)) return;
    if (fireshipOdds(st) > F.caught * this.R.odds || F.price > this.spendable()) return;
    if (!sendFireship(st, this.cid).ok) return;
    this.spend(F.price, against ? 'contre' : 'sabotage');
    this.note(`sabote l'écluse du salon naval ${S.year} (${m(F.price)}, pris ${Math.round(fireshipOdds(st) * 100)} %)`);
  }

  // ---------- Flotte ----------
  // Rendement attendu d'un navire, par dollar : le fret d'un voyage type payé comme pour un navire de 8 ans (c'est ainsi
  // que les chargeurs fixent le prix), moins ce que coûte ce navire-là (âge, consommation), sur une année d'activité.
  // Ce qu'un armateur averti estime en lisant la fiche du courtier, corrigé par ce que ce modèle a vraiment rapporté dans la
  // partie (modelK). normal : au fret normal plutôt qu'à celui du jour (un échange se juge sur la durée).
  yieldOf(typeId, age, condition, price, { normal = false } = {}) {
    const p = this.yieldParts(typeId, age, condition, normal), k = this.modelK(typeId);
    const yearly = (p.run > 0 ? p.run * k : p.run) - p.dep;
    return { yearly, roi: yearly / (price + p.fix) };
  }
  // L'estimation seule, sans la correction : ce que le navire gagne en un an avant sa décote (run, ce que montrent ses
  // comptes, shipYield), sa décote d'une année (dep) et sa remise en état (fix).
  yieldParts(typeId, age, condition, normal = false) {
    const { st, c } = this, T = SHIP_TYPES[typeId], hold = T.holds[0], home = c.homePort;
    const leg = { typeId, flag: c.flag, from: home, to: home, qty: T.dwt, hold, nm: 3500 };
    const ref = eco.voyageEstimate(st, { ...leg, age: 8 }), mine = eco.voyageEstimate(st, { ...leg, age });
    const ballast = eco.TUNING.ballast + ((eco.BALLAST_HOLD[hold] || 1) - 1) * 1.5;
    const margin = normal ? 1 : (st.market.freight[hold] || eco.FREIGHT_NORMAL) / eco.FREIGHT_NORMAL;
    // Prime de grand volume des cargaisons géantes (GIANT, × 1,3 au-delà de 150 000 t), quand le jeu l'a (PR 206).
    const giant = eco.GIANT && T.dwt > eco.GIANT.cargo ? eco.GIANT.prime : 1;
    const perTrip = ref.total * ballast * margin * giant - mine.total;
    const trips = (365 * 0.6) / mine.days; // une partie du temps à vide ou à quai
    const reach = Math.sqrt(PORT_IDS.filter((p) => eco.servesType(p, typeId)).length / 40);
    // Ce que la fiche du courtier laisse voir d'un vieux navire : la décote d'une année, les visites du chantier (et la
    // grande refonte en fin de vie), les incidents d'une coque usée (même calcul que l'IA, sim/ai.js efficiency).
    const at = (a) => ({ type: typeId, builtT: st.t - a * YEAR, condition, gen: 0 });
    const dep = Math.max(0, eco.shipValue(st, at(age)) - eco.shipValue(st, at(age + 1)));
    const sAge = (age * SURVEY.life) / T.life;
    const S = SURVEY.share, k = S.findIndex(([a]) => a > sAge);
    const share = k < 0 ? S[S.length - 1][1] : S[k - 1][1] + ((sAge - S[k - 1][0]) / (S[k][0] - S[k - 1][0])) * (S[k][1] - S[k - 1][1]);
    const surveys = (T.price * 1e6 * share) / SURVEY.every + (sAge + SURVEY.every >= SURVEY.refitAge ? (T.price * 1e6 * (SURVEY.refit + 0.04)) / SURVEY.every : 0);
    const incidents = INCIDENT_BASE * wearRisk(Math.max(condition, 85), age) * 150000 * Math.sqrt(T.gt / 5000) * 365 * 0.6;
    const fix = Math.max(0, 90 - condition) * T.price * 2500; // remise en état estimée
    // L'entretien courant : l'usure d'une année en mer (plus rapide pour une vieille coque), payée au chantier au prix
    // du point de ce modèle (eco.repairCost compte sur le prix neuf : une vieille coque achetée pour rien se répare
    // comme une neuve). Oublié avant le 2026-12-11 : l'expert de la réputation, qui tient ses navires à 95, achetait des
    // pétroliers de 40 ans et y laissait tout son fret.
    const upkeep = eco.wearPerHour(age + 0.5) * HOURS_PER_DAY * 365 * 0.6 * pointCost(T, 1.15) * eco.repairIndex(st);
    return { run: perTrip * trips * reach - surveys - incidents - upkeep, dep, fix };
  }
  // Ce que chaque modèle a vraiment rapporté dans cette partie face à ce qu'on en attendait (choix du propriétaire, 2026-12-20,
  // option A) : tous les navires suivis depuis au moins K.learnDays jours, toutes compagnies (le mot du courtier), leurs
  // comptes (shipYield, avant décote) contre l'estimation au fret normal ; K.learnPrior navires « comme prévu » en plus, pour
  // que deux ou trois navires ne tirent pas l'estimation trop loin. Relu une fois par mois. Avant, l'estimation seule :
  // sur quatre parties de la v0.056, les vieux pétroliers rapportaient 0,57 fois l'attendu et les Aframax 1,64 fois, et les
  // dirigeants achetaient puis échangeaient sans fin de vieilles coques.
  modelK(typeId) {
    const month = Math.floor(this.st.t / (30 * D));
    if (this.learned?.month !== month) this.learned = { month, k: this.learnK() };
    return this.learned.k[typeId] ?? 1;
  }
  learnK() {
    const { st } = this, sum = {};
    for (const s of st.ships) {
      const y = shipYield(st, s);
      if (y.days < this.K.learnDays || y.perDay == null) continue;
      const e = this.yieldParts(s.type, eco.ageYears(st, s), s.condition, true).run;
      if (!(e > 0)) continue;
      const t = (sum[s.type] ??= { got: 0, exp: 0, n: 0 });
      t.got += y.perDay * 365; t.exp += e; t.n++;
    }
    const k = {};
    for (const [type, t] of Object.entries(sum)) {
      const w = (this.K.learnPrior * t.exp) / t.n;
      k[type] = Math.max(0, (t.got + w) / (t.exp + w));
    }
    return k;
  }
  // Combien de navires garder : ceux qui ne paient pas de frais de grande flotte, plus ceux dont le pas reste sous ce que
  // rapporte un navire (Bureau → Argent). La seule taille de flotte : aucun cerveau n'en a d'autre ; le pacte des
  // actionnaires la borne (pactRoom).
  shipTarget() { return Math.min(this.fleetTarget(), pactRoom(this.c)); } // la limite du pacte des actionnaires (sim/pact.js)
  // La taille où le navire suivant paie encore ses frais de grande flotte, sans le pacte (au-delà de sa limite, grow pèse la part
  // des actionnaires).
  fleetTarget() {
    const free = fleetFree(this.st, this.cid), g = Math.max(0, this.c.perShip ?? 0);
    let n = free;
    while (fleetStep(n + 1, free) < g * 0.6) n++;
    return n;
  }
  // Ce qu'un navire à soi a vraiment rapporté par an depuis son achat (ses comptes, shipYield : fret, carburant, ports,
  // équipage, réparations…), moins sa décote d'une année (comme l'estimation d'une annonce) ; l'estimation avant un jour suivi.
  shipAverage(s) {
    const y = shipYield(this.st, s);
    if (y.perDay == null) return this.shipYearly(s, true);
    return y.perDay * 365 - this.yieldParts(s.type, eco.ageYears(this.st, s), s.condition, true).dep;
  }
  // Ce qu'un navire à soi rapporte par an (le même calcul que pour une annonce).
  shipYearly(s, normal = false) { return this.yieldOf(s.type, eco.ageYears(this.st, s), s.condition, Math.max(1, eco.shipValue(this.st, s)), { normal }).yearly; }
  // Ce qu'un échange laisse au courtier : le vieux navire vendu sous sa cote, et l'occasion qui, revendue aussitôt, vaudrait
  // moins que son prix.
  brokerCut(old, l) {
    const { st } = this;
    return Math.max(0, eco.shipValue(st, old) - eco.salePrice(st, old)) + Math.max(0, l.price - eco.resaleAt(st, l.type, { age: l.age, condition: l.condition, gen: l.gen || 0 }));
  }
  // L'armateur : sous la taille où le navire suivant paie ses frais de grande flotte, acheter l'occasion qui rapporte le plus par
  // dollar, celle que veut le plan à K.tie près (brain.shipWish) ; flotte faite, améliorer. Un échange à la fois, aucune
  // minuterie : dès que la caisse et le crédit sûr le paient. Pendant un rachat, seulement avec la trésorerie nette au-dessus
  // de sa réserve, sans emprunt (reserved ; avant le 2026-12-20, plus aucun achat tant qu'il s'épargnait).
  // Le classement : le rendement par dollar tant que l'argent manque plus que les places ; le bénéfice de l'année, intérêts
  // de ce qu'on emprunte déduits, quand les places manquent (le budget en remplirait plus qu'il n'en reste sous la limite,
  // et flotte faite) : sinon les places comptées se remplissaient de petites coques bon marché
  // (2026-12-19). Lu de l'état, sans date ni somme.
  // Un plan qui commande au chantier (brain.builds : la légende dès le niveau 3, choix du propriétaire 2026-12-21) y compare
  // aussi le meilleur navire neuf, à la même mesure que les occasions (bestBuild) : il le commande quand il passe devant.
  grow() {
    const B = this.brain;
    if (this.retire.keys().length) return null;
    const budget = this.budget(true), ok = (l) => B.buyFilter?.(this, l) ?? true;
    const wish = (l) => (B.yieldK?.(this, l.type) ?? 1) / (B.shipWish?.(this, l.type, l.gen || 0) ? 1 - this.K.tie : 1);
    const score = (l, y) => y.roi * wish(l);
    const net = this.perSlot(wish);
    const n = this.fleetCount();
    if (n < this.shipTarget()) {
      const b = this.bestListing(budget, ok, score);
      const by = b && budget / Math.max(1, b.l.price) > this.shipTarget() - n ? net : score;
      const used = by === net ? this.bestListing(budget, ok, net) : b;
      const yard = B.builds?.(this) ? this.bestBuild(budget, ok, by) : null;
      if (yard && (!used || yard.s > used.s)) return this.orderNew(yard.l.type) ? yard : null;
      return used ? this.buyListing(used.l) : null;
    }
    // À la limite du pacte, l'armateur n'achète plus de navire en plus : un meilleur navire n'entre que par un remplacement
    // (improve : 24 mois à soi, K.better fois mieux, le courtier remboursé), comme les autres compagnies de l'ordinateur
    // (sim/ai.js shipLimit). Choix du propriétaire, 2026-12-22 (option retenue : jamais d'achat au-delà). Avant, il achetait au-delà de
    // la limite le navire qui rapportait plus que ce qu'il faisait prendre de plus aux actionnaires et K.better fois le plus
    // faible ; overLimit jugeait ensuite le plus faible, et le vendait : sur les 8 parties rejouées, 909 des 1 954 achats
    // étaient de ceux-là et 858 des 1 548 navires partis l'étaient pour la limite, 674 dans les 60 jours après leurs 24 mois.
    // La limite se relève à la réunion (une promesse récompensée en navires, pactNeed). Un navire du plan (buyPlan, buildPlan)
    // peut encore la dépasser, une promesse rompue l'abaisser : overLimit s'en charge.
    return this.improve(budget, ok, wish);
  }
  // Le bénéfice d'une place : ce que le navire rapporte en un an, moins les intérêts de ce qu'on emprunte pour lui (own : ce
  // que la caisse paie), × le goût du plan (wish).
  perSlot(wish, own = Math.max(0, this.freeCash())) {
    const rate = interestRate(this.c);
    return (l, y) => Math.max(0, y.yearly - rate * Math.max(0, l.price - own)) * wish(l);
  }
  // Flotte faite : son navire qui rapporte le moins par an (ni désarmé, ni déjà en vente, à soi depuis K.swapDays jours au
  // moins) est vendu dès qu'il est libre, contre une occasion qui rapporte au moins K.better fois plus, payée avec sa revente.
  // Un vieux navire que les réparations et les visites du chantier rendent mauvais finit ainsi remplacé. Le navire à soi se
  // juge sur tout ce qu'il a rapporté depuis son achat (shipAverage), l'occasion sur son estimation au fret normal, et le gain
  // d'une année doit aussi rendre ce que l'échange laisse au courtier (brokerCut). Choix du propriétaire, 2026-12-20 : option A
  // (avant, au fret du jour et sans le courtier, Zafir achetait 87 navires pour en garder 6, la plupart repartis dans
  // l'année), puis « make a bigger average on the money a boat does well […] and put a blocker on reselling a ship less than
  // 24 months for inefficiency reasons » (sur la v0.056, Amani gardait un navire 100 à 466 jours en médiane et en achetait
  // jusqu'à 196 par partie : une mauvaise passe suffisait à le vendre). Les autres ventes ne changent pas.
  improve(budget, ok, wish) {
    const { st } = this;
    // (brain.keepShip : un navire que le plan garde, le seul d'une famille pour « La flotte complète », legend.js ; les
    // coques propres tant que « École de la mer » manque, reputation.js)
    const kept = this.ships.filter((s) => !this.retire.has(s.id) && s.status !== 'laidup' && !this.brain.keepShip?.(this, s)
      && shipYield(st, s).days >= this.K.swapDays).map((s) => ({ s, y: this.shipAverage(s) }));
    const weak = kept.sort((a, b) => a.y - b.y)[0];
    if (!weak) return null;
    const bar = Math.max(0, weak.y) * this.K.better;
    const sale = eco.salePrice(st, weak.s) * 0.9, own = Math.max(0, this.freeCash()) + sale, net = this.perSlot(wish, own);
    const pays = (l) => {
      const y = this.yieldOf(l.type, l.age, l.condition, l.price, { normal: true }).yearly;
      return y > bar && y - weak.y >= this.brokerCut(weak.s, l);
    };
    const bought = this.buyUsed(budget + sale, ok, (l, y) => (pays(l) ? net(l, y) : 0), own);
    if (bought) { this.retire.add(weak.s.id); this.note(`remplacera le ${weak.s.name}`); }
    return bought;
  }
  // La meilleure occasion que le budget paie et que le filtre garde (score : rendement par dollar par défaut) : { l, y, s }.
  // Ce que la caisse ne paie pas (own : la trésorerie au-dessus de la sécurité, plus une revente) s'emprunte : le navire doit
  // rapporter plus par an que les intérêts de ce qu'on emprunte (core.interestRate : la liste noire, la confiance basse le
  // rendent cher). L'appétit fixe jusqu'où on peut s'endetter (room), pas qu'on s'y tienne.
  bestListing(budget, filter = () => true, score = null, own = Math.max(0, this.freeCash())) {
    const { st } = this, rate = interestRate(this.c);
    let best = null;
    for (const l of st.used) {
      if (!act.listingOpen(st, l, this.cid) || l.price > budget || !filter(l)) continue;
      const y = this.yieldOf(l.type, l.age, l.condition, l.price);
      if (y.yearly <= rate * Math.max(0, l.price - own)) continue;
      const s = score ? score(l, y) : y.roi;
      if (s > 0 && (!best || s > best.s)) best = { l, y, s };
    }
    return best;
  }
  buyListing(l) {
    const r = this.withRng((rng) => act.buyUsedShip(this.st, this.ctx, rng, this.cid, l.id, { loan: l.price > this.c.cash - this.K.cushion }));
    if (!r.ok) return null;
    this.note(`achète un ${SHIP_TYPES[l.type].name} de ${Math.round(l.age)} ans pour ${m(l.price)} (${this.ships.length} navires)`);
    return r.ship;
  }
  buyUsed(budget, filter, score, own) { const b = this.bestListing(budget, filter, score, own); return b ? this.buyListing(b.l) : null; }
  // Le meilleur navire neuf que le budget paie, jugé comme une occasion (même filtre, même score, intérêts de l'emprunt
  // payés) : { l, y, s }, l étant le navire tel qu'il sortira du chantier le moins cher pour lui (bestYard : neuf, de la
  // génération de l'année). Son année de fret ne commence qu'à la livraison : rendement × 365 / (365 + jours du chantier).
  // Ni modèles anciens (plus construits), ni options.
  bestBuild(budget, filter = () => true, score = null, own = Math.max(0, this.freeCash())) {
    const { st, c } = this, rate = interestRate(c), gen = genNow(st);
    let best = null;
    for (const [type, T] of Object.entries(SHIP_TYPES)) {
      if (T.vintage) continue;
      const q = act.newBuildQuote(st, c, type, this.bestYard(type)), l = { type, age: 0, condition: 100, gen, price: q.price };
      if (q.price > budget || !filter(l)) continue;
      const y0 = this.yieldOf(type, 0, 100, q.price), k = 365 / (365 + q.days);
      const y = { yearly: y0.yearly * k, roi: y0.roi * k };
      if (y.yearly <= rate * Math.max(0, q.price - own)) continue;
      const s = score ? score(l, y) : y.roi;
      if (s > 0 && (!best || s > best.s)) best = { l, y, s };
    }
    return best;
  }
  // Un navire que veut le plan (une famille, un géant, l'Armada, une coque propre…), payé par la bourse à son vrai prix :
  // ce qu'il fait perdre face au navire qu'il remplace (swap : au fret normal, plus ce que l'échange laisse au courtier, depuis
  // le 2026-12-20), face au meilleur achat (flotte à compléter), ou, flotte faite,
  // les frais de grande flotte et la part des actionnaires qu'il ajoute (au-delà de la limite du pacte) moins ce qu'il rapporte ;
  // sur `months` mois (le temps où le plan en a besoin).
  buyPlan(filter, { swap = null, months = 12, why = 'navires', score = null } = {}) {
    const { st } = this;
    const sale = swap ? eco.salePrice(st, swap) * 0.9 : 0, own = Math.max(0, this.freeCash()) + sale;
    const budget = this.budget(true) + sale;
    const pick = this.bestListing(budget, filter, score, own);
    if (!pick) return null;
    let yearly, cut = 0;
    if (swap) {
      yearly = this.shipYearly(swap, true) - this.yieldOf(pick.l.type, pick.l.age, pick.l.condition, pick.l.price, { normal: true }).yearly;
      cut = this.brokerCut(swap, pick.l); // ce que l'échange laisse au courtier, payé une fois
    } else yearly = this.planYearly(pick, budget, own);
    const cost = Math.max(0, yearly) * (months / 12) + cut;
    if (cost > this.spendable()) return null;
    const ship = this.buyListing(pick.l);
    if (!ship) return null;
    this.spend(cost, why);
    if (swap) this.retire.add(swap.id);
    return ship;
  }
  // Ce qu'un navire du plan (pick : { l, y }) fait perdre en un an face au meilleur achat (flotte à compléter) ou, flotte
  // faite, les frais de grande flotte et la part des actionnaires qu'il ajoute moins ce qu'il rapporte.
  planYearly(pick, budget, own) {
    const B = this.brain;
    if (this.fleetCount() < this.shipTarget()) {
      const top = this.bestListing(budget, (l) => B.buyFilter?.(this, l) ?? true, null, own);
      return top ? (top.y.roi - pick.y.roi) * pick.l.price : 0;
    }
    return this.siegeNext() * 12 + this.cutFor(this.fleetCount() + 1 - pactRoom(this.c), pick.y.yearly, this.yearProfit()) - pick.y.yearly;
  }
  // Un navire neuf que veut le plan (« Tout l'avenir à bord » : une coque de l'année pour une marchandise d'avenir, legend.js),
  // payé par la bourse comme buyPlan, sur `months` mois.
  buildPlan(filter, { months = 12, why = 'navires' } = {}) {
    const own = Math.max(0, this.freeCash()), budget = this.budget(true);
    const pick = this.bestBuild(budget, filter, null, own);
    if (!pick) return null;
    const cost = Math.max(0, this.planYearly(pick, budget, own)) * (months / 12);
    if (cost > this.spendable() || !this.orderNew(pick.l.type)) return null;
    this.spend(cost, why);
    return pick;
  }
  // Le chantier le plus avantageux pour ce modèle (actions.YARDS, leurs spécialités). Le coefficient du chantier entre
  // dans la cote du navire (yardK) : payer moins, c'est aussi valoir moins (valeur nette, revente). Le prix ne compte
  // donc que pour la trésorerie immobilisée (YARD_CASH) ; s'y ajoutent ce que vaut la spécialité (l'option offerte que
  // le cerveau ne demandait pas, l'usure plus lente de Rotterdam, la garantie du chantier national, les soutes
  // pleines) et le fret perdu à attendre la livraison.
  bestYard(typeId, opts = []) {
    const { st, c } = this;
    const daily = Math.max(0, this.yieldOf(typeId, 0, 100, eco.newShipPrice(st, typeId)).yearly) / 365;
    let best = null;
    for (const [yard, Y] of Object.entries(act.yardsFor(c))) {
      const q = act.newBuildQuote(st, c, typeId, yard, opts);
      const gift = Y.free && !opts.includes(Y.free) ? q.gross * BUILD_OPTIONS[Y.free].price * 0.7 : 0;
      const extra = q.gross * ((Y.wear ? 0.04 : 0) + (q.warranty ? 0.02 : 0) + (Y.fullTank ? 0.01 : 0));
      const cost = q.price * YARD_CASH - gift - extra + q.days * daily;
      if (!best || cost < best.cost) best = { yard, cost };
    }
    return best?.yard || act.homeYard(c);
  }
  orderNew(typeId, opts = []) {
    const { st, c } = this;
    const yard = this.bestYard(typeId, opts);
    const price = act.newBuildPrice(st, c, typeId, yard, opts);
    const r = act.orderNewShip(st, this.cid, typeId, yard, null, { opts, loan: price > c.cash - this.K.cushion });
    if (r.ok) this.note(`commande un ${SHIP_TYPES[typeId].name} neuf à ${yard} (${m(r.price)})`);
    return r.ok;
  }

  // ---------- Relevé ----------
  marksDaily() {
    const { st, c } = this;
    const n = this.ships.length;
    for (const k of [3, 6, 9, 12]) if (n >= k) this.mark(`ships${k}`);
    for (let lv = 1; lv <= 4; lv++) if (levelOf(c) >= lv) this.mark(`level${lv + 1}`);
    const d = deedCount(c);
    for (let i = 1; i <= d; i++) this.mark(`deed${i}`);
    const r = recordCount(st, this.cid); // « Toutes les escales » compte pour deux
    for (let i = 1; i <= r; i++) this.mark(`records${i}`);
    if (c.blacklisted) this.mark('blacklist');
    this.brain.marks?.(this);
  }
  snapshot() {
    const { st, c } = this;
    const s = standing(c);
    this.sheet.push({
      y: +this.year().toFixed(2), worth: Math.round(netWorth(st, this.cid) / 1e5) / 10, assets: Math.round(assetWorth(st, this.cid) / 1e5) / 10,
      cash: Math.round(c.cash / 1e5) / 10, debt: Math.round(c.debt / 1e5) / 10, ships: this.ships.length, level: levelOf(c) + 1,
      trust: Math.round(s.confidence), virtue: Math.round(s.virtue), deeds: deedCount(c), records: recordCount(st, this.cid), places: legendCount(st, c), // places : comptées comme la victoire (hauts faits et méfaits compris)
      path: Math.round(this.progress(c, this.brain.kind) * 100),
      // la bourse du plan (k$) et ce qu'il a payé ce mois-ci, par poste (k$) : « 2 M$ de son mois de 9 M$ pour l'aide »
      purse: Math.round((this.mind.purse || 0) / 1000), spent: Object.fromEntries(Object.entries(this.spent).map(([k, v]) => [k, Math.round(v / 1000)])),
      // le mois écoulé par poste (k$), pour voir où part l'argent
      book: Object.fromEntries(Object.entries(c.lastMonth || {}).filter(([, v]) => Math.abs(v) >= 50000).map(([k, v]) => [k, Math.round(v / 1000)])),
    });
    this.spent = {};
  }

  // Pour le débogage (--dump) : la flotte navire par navire.
  fleet() {
    const { st, c } = this;
    const lines = [`  ${c.name} · trésorerie ${m(c.cash)} · dette ${m(c.debt)} · plafond ${m(creditLimit(st, c))} · saisie au-delà de ${m(seizureLimit(st, c))} · valeur nette ${m(netWorth(st, this.cid))}`];
    for (const s of this.ships) {
      const late = surveyLate(st, s) ? 'EN RETARD' : `${Math.round(surveyDaysLeft(st, s))} j`;
      lines.push(`    ${s.name.padEnd(18)} ${s.type.padEnd(14)} ${String(s.status).padEnd(7)} ${String(s.port || '→ ' + s.dest).padEnd(16)} ${(s.busyWhat || '').padEnd(10)} cargaison ${s.cargo ? s.cargo.good + (s.cargo.contractId ? ' (contrat)' : '') : s.dark ? 'noire' : '—'} · état ${Math.round(s.condition)} · ${eco.ageYears(st, s).toFixed(0)} ans · visite ${late} · carburant ${Math.round(s.fuel)} · valeur ${m(eco.shipValue(st, s))}`);
    }
    return lines.join('\n');
  }
}

// Les sommes des notes du relevé (outils) : la mise en forme du jeu.
export const m = (v) => money(v);
