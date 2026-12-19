// Les cerveaux qui jouent pour gagner : la base commune aux quatre chemins de victoire. Deux usages (choix du propriétaire
// 2026-12-18 : « l'IA doit être bonne pour ce qu'elle cherche à atteindre, son but avant son style ») :
// - les joueurs experts (tools/experts/play.mjs, outil d'équilibrage, pas en CI) : assis à la place d'un joueur
//   (company.human), ils n'agissent qu'avec les actions du joueur (sim/actions.js et les boutons des autres modules),
//   lisent ce que montrent les écrans et répondent à chaque question posée au joueur (encaissements, saisies, pirates,
//   offre de rachat, invitations, conseil), sans raté ni raccourci de l'IA. Guide : docs/balance/experts.md ;
// - les dirigeants de l'ordinateur (sim/leaders.js) : une compagnie de l'IA menée par le cerveau de son plan ; le jeu
//   décide pour elle ce qu'il décide pour toute IA (encaissements, saisies, ouragans), et elle rate comme l'IA selon la
//   difficulté (aiMisses : le deuxième meilleur fret, une campagne pas parée). Sa mémoire vit dans la sauvegarde
//   (company.ai.leader.mind), en objets simples.
// Le « cerveau » (domination.js, reputation.js, legend.js, shadow.js) dit ce qu'il vise ; la base fait tourner les
// navires comme un armateur soigneux et défend la compagnie.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { SHIP_TYPES, SURVEY } from '../../data/ships.js';
import * as eco from '../economy.js';
import * as act from '../actions.js';
import { Rng, HOURS_PER_DAY } from '../util.js';
import { shipsOf, netWorth, assetWorth, levelOf, contractById, fleetFree, fleetStep, creditLimit, fleetValue, isIdle, standing, seizureLimit } from '../core.js';
import { pactRoom } from '../pact.js';
import { jobOptions, bestOutlet, carryCargo } from '../ai.js';
import { inspectionThreshold, strictRisk, INCIDENT_BASE, wearRisk } from '../incidents.js';
import { pointCost } from '../defects.js';
import { surveyOpen, surveyLate, surveyDaysLeft, surveyQuote, surveyEstimate, refitDue } from '../survey.js';
import { collect, resolution, arbitrationOdds } from '../payments.js';
import { reportClient } from '../clients.js';
import { resolveSeized, grudgeAt } from '../dark.js';
import { resolveCase } from '../shady.js';
import { resolveHijack } from '../piracy.js';
import { askReprieve } from '../takeover.js';
import { openInvites, answerInvite, inviteCheck, plotsAgainst, plotsBy, counterPlot, orderCampaign, campaignCheck, campaignPrice } from '../plots.js';
import { councilWaits, pickMeasure, canBack } from '../council.js';
import { VICTORY_KINDS, victoryProgress, victoryOn } from '../victory.js';
import { train, pointsFree, rank, MAX_RANK } from '../crew.js';
import { installEquipment, hasEquip, canEquip } from '../equipment.js';
import { canProspect, startProspect } from '../prospect.js';
import { tankOf } from '../tech.js';
import { auctionOpen, nextBid, auctionResale, auctionBid } from '../auction.js';
import { isSeasonal } from '../ice.js';
import { deedCount, recordsHeld } from '../honours.js';
import { stormAhead, hurricaneOptions, crewPick, decideHurricane } from '../hurricanes.js';
import { yardDealOpen, takeYardDeal } from '../yarddeal.js';
import { BUILD_OPTIONS } from '../../data/tech.js';
import { aiMisses } from '../../data/aistyles.js';
import { watch, counterBonus, counterReposition, counterDay, counterKeepsWorking, counterCouncil, counterDenounce } from './counter.js';
import { money } from '../format.js';

export const D = HOURS_PER_DAY;
export const YEAR = 365 * D;

// Réglages communs (un cerveau peut en remplacer une partie avec `brain.knobs`).
export const BASE = {
  repairBelow: 66, repairTo: 92, // passer au chantier sous cet état (avec un chantier sur place)
  reserveDays: 30, // frais fixes gardés en caisse avant d'acheter une cargaison
  tradeShare: 0.6, // part de la trésorerie libre engagée dans le négoce
  layupFreight: 0.9, layupDays: 14, // désarmer un navire sans rien à faire depuis deux semaines, marché bas
  cushion: 1.5e6, // trésorerie gardée à l'achat d'un navire (la banque ne doit jamais saisir)
  debtShare: 0.5, // dette au plus cette part de la valeur de la flotte pour acheter
  repayAbove: 6e6, // rembourser au-dessus de cette trésorerie (plus deux mois de frais fixes)
  threat: 0.75, // un concurrent à 75 % d'une victoire : on agit (règle 1 : c'est l'alerte que reçoit le joueur)
  campaignCash: 0.15, // une campagne coûte au plus cette part de la trésorerie
  campaignGap: 30, // jours au moins entre deux campagnes contre la même cible, parée ou non (sinon, une campagne parée
                   // laissait la place le lendemain à une nouvelle : la cible payait une parade par jour)
  growYears: 2.5,  // gagner d'abord (grown) : au plus ces années avant de viser, même sans le niveau du cerveau
  growBonus: 0.25, // pendant ce temps, ce que vaut encore la valeur que le cerveau ajoute à un voyage (vertu, records…)
  growDebt: 0.6,   // … et la dette peut monter à cette part de la valeur de la flotte (comme la domination) pour grandir
};

const YARD_CASH = 0.3; // part du prix d'une commande qui compte au choix du chantier (le reste revient dans la cote)
const fleetPoints = (typeId) => Math.max(0.4, Math.sqrt(SHIP_TYPES[typeId].dwt / 50000));

// Une table gardée dans un objet simple (sauvegardable) : l'interface d'une Map (get, set, has, delete) et d'un Set (add).
const keyed = (o) => ({
  get: (k) => o[k], has: (k) => k in o, delete: (k) => delete o[k],
  set(k, v) { o[k] = v; return this; }, add(k) { o[k] = 1; return this; },
  keys: () => Object.keys(o),
});

export class Expert {
  // opts : log (fonction : chaque décision importante), report (le relevé des outils : étapes, relevés mensuels),
  // mind (la mémoire, un objet simple : celle d'un dirigeant vit dans la sauvegarde), leader (un dirigeant de l'IA).
  constructor(st, ctx, cid, brain, { log = null, report = false, mind = {}, leader = false } = {}) {
    this.st = st; this.ctx = ctx; this.cid = cid; this.brain = brain; this.log = log; this.report = report; this.leader = leader;
    this.K = { ...BASE, ...(brain.knobs || {}) };
    this.rng = null; // un dirigeant reçoit le hasard de la journée (sim/game.js) ; un expert passe par state.rng
    const M = (this.mind = mind);
    this.wait = keyed(M.wait ??= {}); // navire → heure avant laquelle on ne le regarde plus
    this.idleSince = keyed(M.idle ??= {});
    this.cameFrom = keyed(M.from ??= {}); // navire → port quitté à vide (on n'y retourne pas aussitôt)
    this.retire = keyed(M.retire ??= {}); // navires à vendre dès qu'ils sont libres et vides (montée en gamme)
    this.threats = keyed(M.threats ??= {}); // campagnes dont la rumeur est arrivée
    this.marks = {}; // dates des étapes (le relevé de la partie)
    this.sheet = []; // un relevé par mois
    this.events = []; // ce qui s'est passé d'important (rachats, campagnes, liste noire…)
    this.storms = { avoid: 0, cross: 0 }; // réponses aux ouragans (le relevé)
    if (M.mem === undefined) brain.init?.(this);
  }
  // La mémoire propre au cerveau (x.mem), dans celle de la compagnie.
  get mem() { return this.mind.mem; }
  set mem(v) { this.mind.mem = v; }
  get c() { return this.st.companies[this.cid]; }
  get ships() { return shipsOf(this.st, this.cid); }
  year() { return this.st.t / YEAR; }
  // Gagner d'abord, viser ensuite (choix du propriétaire 2026-12-19 : « un minimum d'argent à encaisser avant de se fixer
  // ses buts », comme le joueur de stratégie qui prend d'autres bases avant de jouer sa victoire) : tant que le bureau n'a
  // pas le niveau brain.growLevel (index de levelOf) ni BASE.growYears passées, le cerveau joue pour le bénéfice : ses
  // bonus pèsent K.growBonus, ses navires vont à pleine vitesse. Sans growLevel, il vise dès le premier jour.
  grown() { const L = this.brain.growLevel; return L == null || levelOf(this.c) >= L || this.year() >= this.K.growYears; }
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
      if (n.kind === 'threat' && n.plotId != null) this.threats.add(n.plotId);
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
    // Colis trouvé par une douane corrompue : l'arrangement quand il coûte moins en moyenne que l'amende (pot-de-vin
    // perdu et amende ×1,5 si le douanier refuse), sinon l'amende.
    for (const k of (st.cases || []).filter((x) => x.company === cid)) {
      const bribe = this.brain.bribes !== false && k.bribe + (1 - k.chance) * k.fine * 1.5 < k.fine;
      this.cashFor(bribe ? k.bribe : k.fine);
      const r = this.withRng((rng) => resolveCase(st, rng, k.id, bribe ? 'soudoyer' : 'payer'));
      this.note(bribe ? `soudoie la douane (${r.bribed ? 'réussi' : 'raté'})` : `paie une amende de douane de ${m(k.fine)}`);
    }
    // Offre de rachat : demander six mois aux actionnaires (une fois par offre).
    for (const b of (st.bids || []).filter((x) => x.target === cid && x.status === 'pending' && !x.asked)) {
      const r = this.withRng((rng) => askReprieve(st, rng, b.id));
      this.note(`offre de rachat de ${st.companies[b.by].name} (${m(b.price)}) : délai ${r.granted ? 'obtenu' : 'refusé'}`);
      if (!r.granted) this.brain.underBid?.(this, b);
    }
    for (const inv of openInvites(st, cid)) {
      const join = !inviteCheck(st, inv) && (this.brain.joinInvite ? this.brain.joinInvite(this, inv) : this.wantsCampaignOn(inv.target));
      const r = this.withRng((rng) => answerInvite(st, rng, inv.id, join));
      if (join && r.ok) this.note(`rejoint la campagne commune contre ${st.companies[inv.target].name}`);
    }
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
    const room = creditLimit(this.st, c) - c.debt;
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
    if (this.retire.has(ship.id) && !ship.cargo && !ship.contraband && act.sellShip(st, ctx, ship.id).ok) { this.retire.delete(ship.id); return; }
    if (this.repair(ship, true)) return;
    // Contrat à bord (départ manqué) : repartir, ou abandonner si le port d'arrivée s'est fermé.
    if (ship.cargo?.contractId) {
      const k = contractById(st, ship.cargo.contractId);
      if (k && act.undeliverable(st, ship) && act.abandonContract(st, ship.id).ok) return;
      if (k && this.sail(ship, k.to, T.speed)) return;
      pause(12); return;
    }
    // Marchandise à bord : vendre ici ou là où elle se vend mieux.
    if (ship.cargo) {
      const best = bestOutlet(st, ctx, ship, { avoidEmbargo: B.avoidEmbargo(this), skip: (p) => !!B.portBlocked?.(this, ship, p) });
      if (best.port !== here && this.sail(ship, best.port, T.speed)) { carryCargo(ship, here); return; }
      if (!act.sellCargo(st, ctx, ship.id).ok) pause(24);
      return;
    }
    if (this.repair(ship, false)) return;
    if (ship.condition < 52 && PORTS[here].repair < 2 && this.toYard(ship, 2)) return;
    if (surveyOpen(st, ship) && this.survey(ship)) return;
    if (B.shipHook?.(this, ship)) return;
    const opts = this.options(ship);
    const best = opts[1]?.score > 0 && this.misses() ? opts[1] : opts[0]; // raté d'un dirigeant : le deuxième meilleur
    if (best && best.score > 0) { if (this.take(ship, best)) { this.idleSince.delete(ship.id); this.cameFrom.delete(ship.id); return; } }
    if (!canProspect(ship) && this.withRng((rng) => startProspect(st, rng, ship, ctx)).ok) return;
    if (this.reposition(ship)) return;
    if (!this.idleSince.has(ship.id)) this.idleSince.set(ship.id, st.t);
    // Désarmer seulement dans un marché déprimé (pas faute de trésorerie : un navire désarmé faute d'argent ne repart plus).
    // (jamais quand le cerveau veut toute la flotte au travail : L'Armada compte les jours où tous ses navires travaillent)
    if (!B.keepWorking?.(this) && !counterKeepsWorking(this) && st.t - this.idleSince.get(ship.id) > K.layupDays * D && eco.freightLevel(st, ship.type) < K.layupFreight && c.cash > this.monthlyFixed() && act.layUp(st, ship.id).ok) { this.idleSince.delete(ship.id); return; }
    pause(12);
  }

  // Les chargements d'ici : contrats et négoce (le même calcul que le capitaine à la barre, sans erreur d'estimation),
  // puis la valeur que le cerveau y ajoute (vertu, records, hauts faits…), par jour.
  options(ship) {
    const { st, ctx, c, K } = this, B = this.brain, T = SHIP_TYPES[ship.type];
    // De quoi faire le plein ici et payer un mois de frais fixes de toute la flotte avant d'engager de l'argent dans une
    // cargaison (sinon les autres navires restent à quai faute de carburant).
    const reserve = tankOf(ship) * eco.fuelPrice(st, ship.port, ship) + this.monthlyFixed() * (K.reserveDays / 30) + 1e6;
    const raw = jobOptions(st, ctx, ship, {
      costNoise: (v) => v, saleNoise: () => 1, avoidEmbargo: B.avoidEmbargo(this), virtuous: false, finance: !!B.finance,
      tradeBudget: Math.max(0, (c.cash - reserve) * (B.tradeShare ?? K.tradeShare)),
      skip: (kind, g, to, trip) => !!B.portBlocked?.(this, ship, to) || !!B.skip?.(this, ship, kind, g, to, trip),
    });
    const out = [], grown = this.grown();
    for (const o of raw) {
      if (B.keep && !B.keep(this, ship, o)) continue;
      o.value = o.profit + (B.bonus?.(this, ship, o) || 0) * (grown ? 1 : K.growBonus) + counterBonus(this, ship, o); // contrer le meneur (counter.js)
      o.score = o.value / Math.max(1, o.days);
      out.push(o);
    }
    return out.sort((a, b) => b.score - a.score);
  }
  take(ship, o) {
    const { st, ctx } = this, T = SHIP_TYPES[ship.type], B = this.brain;
    const speed = (this.grown() && B.speedFor?.(this, ship, o)) || T.speed;
    if (!this.fuelFor(ship, o.to, speed)) return false;
    if (o.kind === 'contract') {
      if (!act.acceptContract(st, ctx, ship.id, o.c.id, { speed, autoRefuel: true }).ok) return false;
      B.afterLoad?.(this, ship, o);
      return true;
    }
    if (!act.buyCargo(st, ctx, ship.id, o.good, o.qty, o.finance).ok) return false;
    B.afterLoad?.(this, ship, o);
    if (!act.depart(st, ctx, ship.id, o.to, speed, true).ok) this.wait.set(ship.id, st.t + 6);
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
    if (!near && (nearOnly || ship.condition >= K.repairBelow)) return false;
    const to = Math.max(K.repairTo, th + 12);
    const rc = eco.repairCost(st, ship, ship.port, to);
    if (!rc || rc.points <= 5) return false;
    // Une vieille coque dont la remise en état coûte plus du double de ce qu'elle vaudrait : vendue.
    if (!nearOnly && rc.cost > eco.shipValue(st, { ...ship, condition: 92 }) * 2 && age > T.life - 3 && this.ships.length > 1 && !ship.cargo && act.sellShip(st, ctx, ship.id).ok) return true;
    return this.cashFor(rc.cost) && act.repair(st, ship.id, to).ok;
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
      if (est && est.cost > eco.shipValue(st, { ...ship, condition: SURVEY.refitTo }) * 1.5) { if (act.sellShip(st, ctx, ship.id).ok) { this.note(`vend le ${ship.name} plutôt que sa refonte`); return true; } }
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
    this.treasury();
    this.crew();
    this.equip();
    this.laidUp();
    this.parry();
    watch(this); // qui commence à gagner, et le contrer (counter.js)
    counterDay(this);
    // Enchères et commandes annulées : les boutons du joueur ; l'IA (et donc un dirigeant) a les siens (sim/auction.js,
    // sim/yarddeal.js aiTakesDeal).
    if (c.human) { this.auction(); this.yardDeal(); }
    this.brain.day?.(this, notes);
    this.defend();
    if (st.t % (30 * D) === 0) this.prune();
    if (!this.report) return;
    this.marksDaily();
    if (st.t % (30 * D) === 0) this.snapshot();
  }
  // Une fois par mois : oublier les navires partis et les campagnes finies (la mémoire d'un dirigeant est sauvegardée).
  prune() {
    const own = new Set(this.ships.map((s) => String(s.id)));
    for (const T of [this.wait, this.idleSince, this.cameFrom, this.retire]) for (const k of T.keys()) if (!own.has(k)) T.delete(k);
    const live = new Set(plotsAgainst(this.st, this.cid).map((p) => String(p.id)));
    for (const k of this.threats.keys()) if (!live.has(k)) this.threats.delete(k);
  }
  monthlyFixed() { return this.ships.reduce((s, sh) => s + eco.fixedDayCost(SHIP_TYPES[sh.type], this.c.flag, sh.status, 0, sh.crew) * 30, 0); }
  treasury() {
    const { st, c, K } = this, fixed = this.monthlyFixed();
    if (c.cash < 0) act.borrow(st, this.cid, -c.cash + fixed * 0.5);
    // Découvert que la banque ne couvre plus : vendre soi-même le navire qui rapporte le moins (à quai et vide), avant
    // qu'elle ne saisisse (elle vend au hasard, et chaque navire saisi baisse encore le plafond de crédit).
    // Même chose quand il ne reste ni trésorerie ni crédit pour le carburant du mois : les navires resteraient à quai.
    const dry = c.cash + Math.max(0, creditLimit(st, c) - c.debt) < fixed * 0.5 + 300000 && st.t - (this.mind.rescue ?? -1e9) > 20 * D;
    if ((c.bankNotice || c.cash < -0.8 * seizureLimit(st, c) || dry) && this.ships.length > 1) {
      this.mind.rescue = st.t;
      const idle = this.ships.filter((s) => s.status !== 'sea' && !s.cargo && (!s.busyWhat || s.status === 'laidup') && !s.dark && !s.contraband);
      const weak = idle.sort((a, b) => this.yieldOf(a.type, eco.ageYears(st, a), a.condition, eco.shipValue(st, a)).roi - this.yieldOf(b.type, eco.ageYears(st, b), b.condition, eco.shipValue(st, b)).roi)[0];
      if (weak && act.sellShip(st, this.ctx, weak.id).ok) this.note(`vend le ${weak.name} pour couvrir un découvert`);
    }
    const keep = this.brain.keepCash?.(this) ?? (K.repayAbove + fixed * 2);
    if (c.debt > 0 && c.cash > keep) act.repay(st, this.cid, Math.min(c.debt, c.cash - keep));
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
      if (this.retire.has(sh.id)) { if (act.sellShip(st, ctx, sh.id).ok) this.retire.delete(sh.id); continue; }
      if ((eco.freightLevel(st, sh.type) >= 0.97 || this.brain.keepWorking?.(this)) && c.cash > 20000 + SHIP_TYPES[sh.type].opex * 3 + 400000) act.reactivate(st, sh.id);
    }
  }
  // Parer une campagne dont on a eu la rumeur, quand la parade coûte moins que ce qui reste à perdre.
  parry() {
    const { st, c } = this;
    for (const p of plotsAgainst(st, this.cid)) {
      // Un joueur pare ce dont la rumeur lui est parvenue ; une IA voit tout ce qui la vise, et rate comme toute IA (une
      // campagne pas parée, une fois pour toutes : p.aiMissed, sim/plots.js aiPlots).
      if (p.countered || (!this.leader && !this.threats.has(p.id))) continue;
      if (this.leader && (p.aiMissed ??= this.misses())) continue;
      const left = p.front === 'image' ? (this.brain.imageCost?.(this, p) ?? 0) : p.impact - p.dealt;
      if (left > p.counter * 1.05 && c.cash > p.counter + this.K.cushion && counterPlot(st, this.cid, p.id).ok) this.note(`pare une campagne (${p.front}) pour ${m(p.counter)}`);
    }
  }
  // Enchères (joueurs seulement) : un navire voulu, sous sa cote de revente.
  auction() {
    const { st, c } = this, a = st.auction;
    if (!auctionOpen(st) || a.out.includes(this.cid) || a.leader === 'joueur' || !this.brain.wantsType?.(this, a.type)) return;
    const bid = nextBid(a);
    if (bid < auctionResale(st, a) * 0.85 && c.cash > bid + this.K.cushion * 2) {
      const r = this.withRng((rng) => auctionBid(st, rng, this.cid));
      if (r.outcome === 'won') this.note(`emporte aux enchères un ${SHIP_TYPES[a.type].name} pour ${m(r.price)}`);
    }
  }
  // Commande annulée (sim/yarddeal.js) : un modèle que le cerveau veut, à moitié construit, 10 % sous le prix du chantier
  // et livré en un mois, s'il rapporte, si la flotte a de la place et si le budget garde de la marge.
  yardDeal() {
    const { st, c } = this, d = st.yardDeal;
    if (!yardDealOpen(st) || !this.brain.wantsType?.(this, d.type)) return;
    if (this.ships.length + st.orders.filter((o) => o.owner === this.cid).length >= this.shipTarget(16)) return;
    if (this.yieldOf(d.type, 0, 100, d.price).yearly <= 0 || d.price * 1.3 > this.budget()) return;
    const r = takeYardDeal(st, this.cid, { loan: d.price > c.cash - this.K.cushion });
    if (r.ok) this.note(`rachète un ${SHIP_TYPES[d.type].name} d'une commande annulée (${m(r.price)})`);
  }
  // Défense : frapper quand une victoire adverse est imminente, dans la fenêtre que laissent les règles (règle n° 1 :
  // tout le monde est prévenu) : la réputation parfaite qui tient (une campagne de presse la fait retomber sous 95),
  // le compte à rebours du numéro un (une campagne sur ses navires baisse sa valeur nette), la flotte fantôme prête (la
  // douane, et ses navires). Contre la légende, une campagne ne reprend aucun record : rien. Une campagne à la fois par
  // cible (sim/plots.js), et pas pour rien : au plus une part de la trésorerie (BASE.campaignCash).
  defend() {
    const { st } = this;
    for (const r of st.companies) {
      if (r.id === this.cid || r.bankrupt) continue;
      const kind = this.imminent(r);
      if (!kind) continue;
      if (this.brain.defendWith) this.brain.defendWith(this, { c: r, kind, frac: this.progress(r, kind) });
      else if (kind !== 'legend') this.campaign(r, kind === 'reputation' ? 'image' : 'ships', 3);
    }
  }
  imminent(r) {
    const { st } = this;
    if (victoryOn(st, 'reputation') && (r.repHold || (r.reputation >= 97 && this.progress(r, 'reputation') >= 0.9))) return 'reputation';
    if (victoryOn(st, 'domination') && r.domHold) return 'domination';
    if (victoryOn(st, 'shadow') && this.progress(r, 'shadow') >= 0.85) return 'shadow';
    if (victoryOn(st, 'legend') && r.legendHold) return 'legend';
    return null;
  }
  wantsCampaignOn(targetId) { const t = this.topThreat(); return !!t && t.c.id === targetId && (this.brain.campaignsOk?.(this, this.st.companies[targetId]) ?? true); }
  campaign(target, front, step, forced = false) {
    const { st, c, K } = this;
    if (!(this.brain.campaignsOk?.(this, target, forced) ?? true)) return false;
    if (plotsBy(st, this.cid).some((p) => p.target === target.id)) return false;
    const last = (this.mind.campT ??= {})[target.id];
    if (last != null && st.t - last < K.campaignGap * HOURS_PER_DAY) return false;
    const price = campaignPrice(st, target.id, step);
    if (price > c.cash * K.campaignCash || campaignCheck(st, this.cid, { target: target.id, front, step })) return false;
    const r = this.withRng((rng) => orderCampaign(st, rng, this.cid, { target: target.id, front, step }));
    if (r.ok) {
      this.mind.campT[target.id] = st.t;
      this.note(`campagne (${front}, cran ${step}) contre ${target.name} pour ${m(r.price)}`);
    }
    return r.ok;
  }

  // ---------- Flotte ----------
  // Rendement attendu d'un navire, par dollar : le fret d'un voyage type payé comme pour un navire de 8 ans (c'est ainsi
  // que les chargeurs fixent le prix), moins ce que coûte ce navire-là (âge, consommation), sur une année d'activité.
  // Ce qu'un armateur averti estime en lisant la fiche du courtier.
  yieldOf(typeId, age, condition, price) {
    const { st, c } = this, T = SHIP_TYPES[typeId], hold = T.holds[0], home = c.homePort;
    const leg = { typeId, flag: c.flag, from: home, to: home, qty: T.dwt, hold, nm: 3500 };
    const ref = eco.voyageEstimate(st, { ...leg, age: 8 }), mine = eco.voyageEstimate(st, { ...leg, age });
    const ballast = eco.TUNING.ballast + ((eco.BALLAST_HOLD[hold] || 1) - 1) * 1.5;
    const margin = (st.market.freight[hold] || eco.FREIGHT_NORMAL) / eco.FREIGHT_NORMAL;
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
    const yearly = perTrip * trips * reach - dep - surveys - incidents - upkeep;
    return { yearly, roi: yearly / (price + fix) };
  }
  // Combien de navires garder : ceux qui ne paient pas de frais de siège, plus ceux dont le pas reste sous ce que
  // rapporte un navire (Bureau → Finances).
  shipTarget(cap = Infinity) {
    const free = fleetFree(this.st, this.cid), g = Math.max(0, this.c.perShip ?? 0);
    let n = free;
    while (n < cap && fleetStep(n + 1, free) < g * 0.6) n++;
    return Math.min(n, cap, pactRoom(this.c)); // jamais au-delà de la limite du pacte des actionnaires (sim/pact.js)
  }
  budget(extraDebt = true) {
    const { st, c, K } = this;
    const fixed = this.monthlyFixed();
    const value = fleetValue(st, this.cid);
    // Un quart de la ligne de crédit reste libre (carburant, réparations, une amende) : sans elle, un mauvais trimestre
    // finit en navires saisis par la banque.
    const share = this.grown() ? K.debtShare : Math.max(K.debtShare, K.growDebt);
    const room = extraDebt ? Math.max(0, Math.min(creditLimit(st, c) * 0.75 - c.debt, value * share - c.debt)) : 0;
    return Math.max(0, c.cash - K.cushion - fixed + room);
  }
  // Acheter le meilleur navire d'occasion qui passe le filtre du cerveau (score : rendement par dollar par défaut).
  buyUsed(budget, filter = () => true, score = null) {
    const { st, ctx } = this;
    let best = null;
    for (const l of st.used) {
      if (!act.listingOpen(st, l, this.cid) || l.price > budget || !filter(l)) continue;
      const y = this.yieldOf(l.type, l.age, l.condition, l.price);
      if (y.yearly <= 0) continue;
      const s = score ? score(l, y) : y.roi;
      if (s > 0 && (!best || s > best.s)) best = { l, s };
    }
    if (!best) return null;
    const loan = best.l.price > this.c.cash - this.K.cushion;
    const r = this.withRng((rng) => act.buyUsedShip(st, ctx, rng, this.cid, best.l.id, { loan }));
    if (!r.ok) return null;
    this.note(`achète un ${SHIP_TYPES[best.l.type].name} de ${Math.round(best.l.age)} ans pour ${m(best.l.price)} (${this.ships.length} navires)`);
    return r.ship;
  }
  // Monter en gamme : un navire plus gros remplace le plus petit (vendu dès qu'il est libre).
  tradeUp(budget, filter = () => true) {
    const kept = this.ships.filter((s) => !this.retire.has(s.id) && s.status !== 'laidup');
    const small = kept.sort((a, b) => fleetPoints(a.type) - fleetPoints(b.type) || eco.shipValue(this.st, a) - eco.shipValue(this.st, b))[0];
    if (!small) return null;
    const room = budget + eco.salePrice(this.st, small) * 0.9;
    const bought = this.buyUsed(room, (l) => filter(l) && fleetPoints(l.type) >= fleetPoints(small.type) * 1.4);
    if (bought) this.retire.add(small.id);
    return bought;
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
    const r = recordsHeld(st, this.cid).length;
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
      trust: Math.round(s.confidence), virtue: Math.round(s.virtue), deeds: deedCount(c), records: recordsHeld(st, this.cid).length,
      path: Math.round(this.progress(c, this.brain.kind) * 100),
      // le mois écoulé par poste (k$), pour voir où part l'argent
      book: Object.fromEntries(Object.entries(c.lastMonth || {}).filter(([, v]) => Math.abs(v) >= 50000).map(([k, v]) => [k, Math.round(v / 1000)])),
    });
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
