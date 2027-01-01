// Joueur expert « La plus respectée » : l'armateur grandit (des coques propres seulement), commerce comme tout armateur et
// dépense sa réputation quand l'année le permet (RESPECT) ; le plan paie
// la vertu et la confiance qui manquent (marchandises utiles, aides d'urgence, affaires en or et appels d'offres propres,
// contrats d'avenir, l'allure économique tant que la vertu tient la réputation en dessous), les cinq hauts faits à portée
// (Le Juste, Mers propres, Sans tache, École de la mer, puis Main tendue ou Lanceur d'alerte), le niveau 3
// (VICTORY.repLevel), puis tenir six mois à 100. Règles : sim/victory.js, sim/core.js (TRUST, VIRTUE_SOURCES),
// sim/trust.js (cible de confiance), sim/honours.js (DEEDS), data/tech.js (TECH_TRUST).
import { SHIP_TYPES } from '../../data/ships.js';
import { PORTS } from '../../data/ports.js';
import * as eco from '../economy.js';
import { tripCost } from '../ai.js';
import { OIL_GOODS, USEFUL_GOODS, FOSSIL_GOODS, dirtyGood } from '../../data/goods.js';
import { TECH_TRUST } from '../../data/tech.js';
import { TRIDENT } from '../../data/trident.js';
import { VIRTUE_SOURCES, standing, shipsOf, levelOf, virtueCap, trustCap, repCap, oilVirtueLoss } from '../core.js';
import { aidVirtue, aidStep } from '../dark.js';
import { NAVY, navyOp, navyStep, navyWhy, navyName, navyCall, navyNext, aiTarget, callNavy } from '../navy.js';
import { ownPrice } from '../owntools.js';
import { tipDark, tipDarkCheck, TIP_DARK } from '../plots.js';
import { hon, HONOURS, DEEDS, DEED_IDS, deedCount, justAtRisk } from '../honours.js';
import { proposeParcel, acceptProposal, seizureVirtue } from '../shady.js';
import { MAX_LOYALTY } from '../clients.js';
import { tenderAt } from '../trade.js';
import { SHOW } from '../boatshow.js';
import { imageDefects } from '../defects.js';
import { VICTORY, navyLeft } from '../victory.js';
import { ROAD } from '../closeness.js';
import { monthIndex } from '../util.js';
import { D, m } from './base.js';
import { shadow } from './shadow.js';

// Familles qui ont assez de cargaisons propres (pas de pétrolier ni de chimiquier : tout ce qu'ils portent salit).
const CLEAN_FAMILIES = ['divers', 'lourd', 'vrac', 'conteneurs', 'vehicules', 'frigo', 'gpl', 'gnl'];
const clean = (type) => CLEAN_FAMILIES.includes(SHIP_TYPES[type].holds[0]);
// Les hauts faits qu'un voyage ou un salon fait avancer tout de suite (Main tendue, Partenaires fidèles, Grand pavois) :
// visés tant qu'il en manque pour la victoire, même moins avancés que les autres (deedTarget).
const WORKABLE = ['aide', 'fideles', 'pavois'];
// La réputation, une ressource (choix du propriétaire, 2026-12-20 : « The goal is not to be an all time virtue player,
// it's to win ») : jouer comme tout armateur, garder un haut fait propre seulement quand ses propres navires portent
// l'affaire, dépenser la vertu et la confiance tant que l'année reste en hausse.
//  cleanShare : un haut fait propre (« Mers propres » : rien de ☣ ; « Le Juste » : ni colis ni embargo) se garde dès que ce
//               travail a rapporté moins que cette part du bénéfice des `months` derniers mois (les vieilles coques ne
//               font plus vivre la compagnie). Bénéfice : celui que chaque chargement promettait au départ (afterLoad).
//  months     : la fenêtre de ce compte, et de la tendance de la réputation (trendOk).
export const RESPECT = { cleanShare: 0.1, months: 12 };
// Le compte à rebours de « La plus respectée » court (sim/victory.js) : rien qui coûte ou risque de la vertu ou de la confiance
// (choix du propriétaire 2026-12-20, après l'analyse des parties de la v0.057 : un point perdu sous 100 se regagne mal en
// VICTORY.repHoldGrace jours, les gains étant réduits près du plafond).
const counting = (x) => !!x.c.repHold;
// Une coque propre de 30 ans au plus que le budget paie aujourd'hui (buyFilter), revu une fois par jour.
function youngFits(x) {
  const day = Math.floor(x.st.t / D);
  if (x._young?.day !== day) x._young = { day, v: !!x.bestListing(x.budget(true), (l) => l.age <= 30 && clean(l.type)) };
  return x._young.v;
}

export const reputation = {
  id: 'reputation', kind: 'reputation', homes: ['vancouver', 'auckland', 'sydney'],
  knobs: { repairBelow: 74, repairTo: 95 },
  // Le commerce sous embargo : pas pendant la garde du « Juste », ni quand il coûterait ce haut fait sans que l'année le permette,
  // ni pendant le compte à rebours (une amende de sanctions plus tard : −8 de vertu, sim/shady.js).
  avoidEmbargo(x) { return counting(x) || this.guard(x, 'mainspropres') || !this.affordable(x, justAtRisk(x.c) ? HONOURS.justLoss : 0); },
  finance: true,
  bribes: false,
  promise: ['respect', 'profit', 'honours'], // sa promesse aux actionnaires, à marge égale (base.js promise)
  init(x) { x.mem = { targets: [], planM: null, rep: [], work: null }; },
  // Les hauts faits visés (comme les records de la légende, legend.js replan), revus chaque mois : ceux déjà gagnés,
  // puis les plus avancés, VICTORY.repDeeds en tout et un de rechange ; et, tant qu'il en manque, ceux qu'un voyage ou un
  // salon fait avancer tout de suite (WORKABLE : choix du propriétaire, 2026-12-19, « Aim for a fifth deed » ; avant, la
  // réputation restait à quatre hauts faits, plafonnée à 99, sans jamais viser l'aide, le salon ni les chargeurs). Un pas
  // vers un haut fait visé compte dans le gain d'un voyage (aide d'urgence, chargeur fidèle) et au salon naval (Pavillon
  // d'honneur, base.js show). Les autres viennent de sa façon de jouer (flotte propre, mains propres, dénonciations,
  // contrats avec de la marge).
  replan(x) {
    const { st, c } = x, H = hon(c);
    const rows = DEED_IDS.map((id) => ({ id, f: H.deeds[id] ? 2 : DEEDS[id].progress(st, c).frac }));
    x.mem.targets = rows.sort((a, b) => b.f - a.f).slice(0, VICTORY.repDeeds + 1).map((r) => r.id);
  },
  deedTarget(x, id) {
    if (hon(x.c).deeds[id]) return false;
    return (x.mem.targets || []).includes(id) || (WORKABLE.includes(id) && deedCount(x.c) < VICTORY.repDeeds);
  },
  // Les gardes des hauts faits propres (RESPECT) : jugées sur douze mois de chargements. « Mers propres » gagné, plus de
  // garde (il ne se perd pas) ; « Le Juste » se perd au premier écart : sa garde tient tant que le travail gris reste petit.
  // Avant le 2026-12-20 : rien de ☣ dès les deux premiers caboteurs, et jamais de colis ni d'embargo (une même coque
  // gagnait −0,1 M$ par an chez elle, 3,8 à 5,6 chez les autres, partie 1 de la v0.056).
  guard(x, id) {
    const W = x.mem.work;
    if (!W || monthIndex(x.st.t) - W.from < RESPECT.months) return false;
    if (id === 'merspropres' && hon(x.c).deeds.merspropres) return false;
    return this.share(x, id === 'merspropres' ? 1 : 2) < RESPECT.cleanShare;
  },
  // La part du bénéfice des douze derniers mois venue du travail ☣ (1) ou gris (2 : colis, ports sous embargo).
  share(x, i) {
    const rows = Object.values(x.mem.work?.m || {}), all = rows.reduce((a, r) => a + r[0], 0);
    return all > 0 ? rows.reduce((a, r) => a + r[i], 0) / all : 0;
  },
  // Un chargement au compte du mois (afterLoad) : [tout, ☣, gris] ; les mois sortis de la fenêtre s'oublient.
  log(x, v, { dirty: d = false, grey = false } = {}) {
    if (!(v > 0)) return;
    const now = monthIndex(x.st.t), W = (x.mem.work ??= { from: now, m: {} }), row = (W.m[now] ??= [0, 0, 0]);
    row[0] += v;
    if (d) row[1] += v;
    if (grey) row[2] += v;
    for (const k of Object.keys(W.m)) if (Number(k) <= now - RESPECT.months) delete W.m[k];
  },
  // L'année en hausse : la réputation au moins celle d'il y a douze mois (relevés de day), ou à son plafond (à l'arrondi près).
  trendOk(x) {
    const c = x.c, R = x.mem.rep || [];
    return c.reputation >= repCap(c) - 0.5 || c.reputation >= (R[0] ?? c.reputation);
  },
  // Ce que coûte (ou risque) un travail en vertu : payé par la vertu au-dessus de la confiance (elle ne compte pas dans la
  // réputation, le plus bas des deux), sinon seulement quand l'année reste en hausse. Jamais pendant le compte à rebours :
  // tout point perdu sous 100 le met en danger (VICTORY.repHoldGrace jours pour y revenir).
  // Au-dessus de 100 (« Mers propres » : jusqu'à PERKS.virtueCap), la vertu est le matelas du compte à rebours : jamais
  // dépensée (choix du propriétaire 2026-12-20, « now she got a mattress »).
  affordable(x, cost) {
    const s = standing(x.c);
    if (cost > 0 && (counting(x) || s.virtue > 100)) return false;
    return cost <= Math.max(0, s.virtue - s.confidence) || this.trendOk(x);
  },
  // Un chargement que la garde d'un haut fait (« Sans tache », « Mers propres ») ferait laisser, hors du compte à rebours :
  // laissé seulement quand la bourse du plan tient ce qu'il paie ; sinon il se prend et le haut fait attendra. Choix du
  // propriétaire 2026-12-21 (« the deeds are not a top prio, they dont offer perks that allow her to bounce back the
  // drawbacks. So yes, flexibility ») : les deux gardes lui laissaient 2,6 M$ par navire et par an au port (3,3 ses trois
  // premières années), petit test v0.058. Sans chargement (o absent : l'appel d'aide), la garde tient.
  guardPaid(x, o) { return !o || x.spendable() >= Math.max(0, o.profit || 0); },
  // Une cargaison : rien de ☣ pendant le compte à rebours (une marée noire coûte de la vertu), ni pendant la garde de « Mers
  // propres » quand la bourse paie le chargement laissé (guardPaid) ; du pétrole (de la vertu à chaque départ) quand on peut
  // se le permettre.
  cargoOk(x, g, o = null) {
    const oil = OIL_GOODS.includes(g);
    if ((oil || dirtyGood(g)) && (counting(x) || (this.guard(x, 'merspropres') && this.guardPaid(x, o)))) return false;
    return !oil || this.affordable(x, oilVirtueLoss(x.c));
  },
  denounce: () => true, // vertu, ordre des mers et « Lanceur d'alerte »
  // Un contrat avec de la marge sur le délai pendant le compte à rebours (un retard coûte de la confiance, sim/game.js), et
  // quand « Sans tache » est visé (un retard en remet le compte à zéro) si la bourse paie le contrat laissé (guardPaid).
  keep(x, ship, o) {
    if (!this.cargoOk(x, o.kind === 'contract' ? o.c.good : o.good, o)) return false;
    const guarded = counting(x) || (this.deedTarget(x, 'sanstache') && this.guardPaid(x, o));
    if (o.kind === 'contract' && guarded && x.st.t + (o.days * 1.15 + 2) * D > o.c.deadline) return false;
    return true;
  },
  // Après un chargement : son bénéfice au compte du mois ; après un contrat signé, le colis proposé (comme à l'écran du
  // joueur) quand « Le Juste » n'est pas gardé, que le risque passe le test de l'ombre (shadow.parcelOk : fouille, amende à la
  // taille de la caisse et de l'appétit pour le risque) et que la vertu en jeu (trouvé, seizureVirtue ; livré, « Le Juste »
  // s'il est tenu) se paie.
  afterLoad(x, ship, o) {
    const g = o.kind === 'contract' ? o.c.good : o.good, from = o.kind === 'contract' ? o.c.from : ship.port;
    this.log(x, o.profit, { dirty: OIL_GOODS.includes(g) || dirtyGood(g), grey: !o.c?.charity && (eco.isEmbargoedPort(from) || eco.isEmbargoedPort(o.to)) });
    if (o.kind !== 'contract' || ship.contraband || this.guard(x, 'mainspropres')) return;
    const offer = x.withRng((rng) => proposeParcel(x.st, x.ctx, rng, ship, o.to));
    const ok = offer && shadow.parcelOk(x, ship, offer);
    if (!ok || !this.affordable(x, ok.p * seizureVirtue(ok.light) + (justAtRisk(x.c) ? HONOURS.justLoss : 0))) return;
    if (acceptProposal(x.st, ship.id, offer).ok) {
      this.log(x, offer.pay, { grey: true });
      x.note(`colis discret pour ${PORTS[offer.to].name} : ${m(offer.pay)}, fouille ${Math.round(ok.p * 100)} %`);
    }
  },
  // Le gain d'un voyage sur l'échelle (closeness.js ROAD.reputation, ses points : la réputation de `from` à 100 en vaut
  // `rep`, chaque haut fait `deed`) : la réputation (le plus bas de la confiance et de la vertu) qu'il fait monter, aux
  // gains du jeu (dégressifs, sous les plafonds) ; et l'aide d'urgence
  // vers « Main tendue » (un appel servi en entier compte HONOURS.aidFull fois) et le contrat qui fidélise son chargeur
  // (« Partenaires fidèles »), quand ces hauts faits sont visés (replan).
  // Avant le 2026-12-19 : des sommes fixes (250 k$ le point de vertu, 1,5 M$ une aide), qui faisaient gagner des voyages à perte.
  // Jusqu'à l'échelle à points fixes (2026-12-22), la réputation et les hauts faits comptaient chacun pour un quart : un haut
  // fait valait dix points de réputation ; aux points de l'échelle (9 contre 20 pour cinquante points), il en vaut 22,5.
  gain(x, ship, o) {
    const { st, c } = x, s = standing(c), H = hon(c);
    const g = o.kind === 'contract' ? o.c.good : o.good;
    let dV = 0, dT = 0, deeds = 0;
    if (USEFUL_GOODS.includes(g)) dV += VIRTUE_SOURCES.useful;
    if (o.kind === 'contract') {
      if (o.c.charity) {
        dV += aidVirtue(st, c, o.c);
        if (this.deedTarget(x, 'aide') && H.aid < HONOURS.aid) deeds += aidStep(st, c, o.c) / HONOURS.aid;
      }
      // « Partenaires fidèles » : un contrat livré à temps fait monter d'un point la fidélité de son chargeur
      const r = o.c.client && c.clients?.[o.c.client];
      if (this.deedTarget(x, 'fideles') && o.c.client && !(r?.loyalty >= MAX_LOYALTY)) deeds += 1 / MAX_LOYALTY / HONOURS.loyal;
      if (o.c.golden && !FOSSIL_GOODS.includes(g)) dV += VIRTUE_SOURCES.opportunity;
      if (o.c.sealed) dT += TRIDENT.council.sealed.trust; else if (o.c.council) { dT += TRIDENT.council.trust; dV += TRIDENT.council.virtue; } // un contrat du Conseil maritime (sim/trident/mandate.js)
      // contrat d'avenir : la cible de confiance monte de TECH_TRUST.future pendant un an (au plus futureMax)
      if (o.c.future && (c.futureDone || []).length * TECH_TRUST.future < TECH_TRUST.futureMax) dT += TECH_TRUST.future;
    } else if (tenderAt(st, o.to, g, c)) {
      dT += VIRTUE_SOURCES.tenderTrust;
      if (!FOSSIL_GOODS.includes(g)) dV += VIRTUE_SOURCES.tenderNeed + VIRTUE_SOURCES.opportunity;
    }
    // Une cargaison promise à la marine (sim/navy.js) : sa part de l'opération (navyValue).
    const navy = o.kind === 'contract' && o.c.navy != null ? this.navyShare(x, o.c) : 0;
    return this.lift(x, dV * (1 - s.virtue / 110), dT * (1 - s.confidence / 110)) + (deeds * ROAD.reputation.deed) / 100 + navy;
  },
  // Une opération de la marine menée au bout, sur l'échelle : sa part de la victoire tant qu'il en manque (sim/victory.js navyLeft), le
  // compte à rebours parti ou sur le point de l'être (elle compte si elle finit après son départ) ; ce qu'elle remonte du cap moral
  // face à une compagnie de la liste noire, d'autant plus que 100 approche ; presque rien sinon.
  navyValue(x) {
    const { st, c } = x, rep = c.reputation ?? 0, near = c.repHold ? 1 : Math.max(0, (rep - 70) / 30);
    const soon = c.repHold || (rep >= 95 && deedCount(c) >= VICTORY.repDeeds && levelOf(c) >= VICTORY.repLevel);
    return Math.max(0.012, soon && navyLeft(c) > 0 ? ROAD.reputation.navy / 100 : 0, st.companies.some((r) => r.blacklisted && !r.bankrupt && r.id !== c.id) ? 0.006 * NAVY.order * near : 0);
  },
  // La part d'une de ses cargaisons dans ce qui reste à livrer.
  navyShare(x, k) { return (navyStep(x.st, x.c, k) / NAVY.order) * this.navyValue(x); },
  // La réputation (le plus bas de la confiance et de la vertu) qu'élèvent dV de vertu et dT de confiance, sous leurs plafonds,
  // sur l'échelle (ROAD.reputation : `rep` points de `from` à 100). Aussi pendant la tenue : retombée sous 100, elle a
  // VICTORY.repHoldGrace jours pour y revenir.
  lift(x, dV, dT = 0) {
    const { c } = x, s = standing(c);
    dV = Math.min(dV, Math.max(0, virtueCap(c) - s.virtue));
    dT = Math.min(dT, Math.max(0, trustCap(c) - s.confidence));
    const R = ROAD.reputation;
    return (Math.max(0, Math.min(s.confidence + dT, s.virtue + dV) - Math.min(s.confidence, s.virtue)) / (100 - R.from)) * (R.rep / 100);
  },
  // La vertu du salon naval (sim/boatshow.js, sans dégressivité : changeVirtue) sur l'échelle (base.js show).
  virtueGain(x, dV) { return this.lift(x, dV); },
  // Au salon naval tant que « Grand pavois » manque : son plus beau navire chaque année, sans compter, et deux autres quand la
  // bourse les paie sous la limite de crédit (base.js showAll ; choix du propriétaire 2026-12-20, « Hard code something so she
  // is participating to the salon until she gets the deed », et 2026-12-21 pour l'argent des deux autres).
  mustShow: (x) => !hon(x.c).deeds.pavois,
  // Un Pavillon d'honneur sur l'échelle (base.js show) : sa vertu, et un pas vers « Grand pavois » s'il est visé.
  prizeGain(x, dV) { return this.lift(x, dV + SHOW.prize) - this.lift(x, dV) + (this.deedTarget(x, 'pavois') ? ROAD.reputation.deed / HONOURS.pavois / 100 : 0); },
  // L'allure économique (sim/core.js slowVirtue) tant que la vertu tient la réputation en dessous de la confiance et sous son
  // plafond : au plus lent que permet le délai (VIRTUE_SOURCES.slowFull × la vitesse de service, 1,25 × la marge du délai
  // au moins ; le négoce à 0,8, le cours bouge peu en quelques jours), au prix des jours perdus (le bénéfice par jour du
  // voyage), que paie la bourse (base.js take).
  slow(x, ship, o) {
    const { c } = x, s = standing(c), T = SHIP_TYPES[ship.type];
    if (s.virtue > s.confidence || s.virtue >= virtueCap(c) - 1) return null;
    let k = 0.8;
    if (o.kind === 'contract') {
      const left = (o.c.deadline - x.st.t) / D - 2; // jours disponibles, chargement compris
      k = Math.max(VIRTUE_SOURCES.slowFull, Math.min(1, (o.days * 1.15) / Math.max(1, left)));
    }
    if (k >= VIRTUE_SOURCES.slowStart) return null;
    return { speed: T.speed * k, cost: Math.max(0, o.score) * o.days * (1 / k - 1) };
  },
  // « Main tendue » visée : un navire libre et vide, sans pas du plan à prendre ici (base.js choose), part à vide vers le
  // port d'un appel d'aide qu'il peut servir (la cale qui convient, le port atteint avant la fin de l'appel : le délai de
  // livraison part de la signature, sim/dark.js), le plus proche, un navire par contrat. Le prix pour le plan, payé par la
  // bourse : le voyage à vide et ce qu'il aurait gagné ici pendant ces jours. Sur place, l'aide est un pas du plan comme un
  // autre (gain). Choix du propriétaire, 2026-12-20, « Respect goes after its fifth deed » : un appel ne se prend qu'au port
  // où il charge, et la réputation n'y passait presque jamais (aucune aide dans les huit parties de la v0.055).
  shipHook(x, ship) {
    const { st, ctx, c } = x, here = ship.port, T = SHIP_TYPES[ship.type];
    // Les cargaisons promises à la marine (sim/navy.js) d'abord : une seule manque et l'opération est perdue.
    const own = navyOp(st, x.cid), any = this.deedTarget(x, 'aide') && hon(c).aid < HONOURS.aid;
    if (ship.cargo || ship.contraband || (!any && !own)) return false;
    const chased = (x._aid ??= new Map());
    for (const [id, v] of chased) if (v.until < st.t || v.ship === ship.id) chased.delete(id);
    const calls = st.contracts.filter((k) => (k.charity ? any : k.navy != null && eco.cargoOpen(k, x.cid)) && k.takenBy === null && k.from !== here && !chased.has(k.id) && eco.holdFor(ship.type, k.good)
      && this.cargoOk(x, k.good));
    if (!calls.length) return false;
    let best = null;
    for (const k of calls) {
      const go = tripCost(st, ctx, ship, k.from);
      if (!go || st.t + (go.days + 2) * D > (k.expires ?? k.deadline)) continue;
      const mine = k.navy != null;
      if (!best || mine > best.mine || (mine === best.mine && go.days < best.go.days)) best = { k, go, mine };
    }
    if (!best) return false;
    const opts = x.options(ship);
    if (!best.mine && x.choose(opts)) return false;
    const cost = best.go.cost + Math.max(0, opts[0]?.score || 0) * best.go.days;
    if ((!best.mine && cost > x.spendable()) || !x.sail(ship, best.k.from, T.speed)) return false;
    x.spend(cost, 'aide');
    chased.set(best.k.id, { ship: ship.id, until: st.t + (best.go.days + 2) * D });
    x.note(best.mine ? `part à vide vers ${PORTS[best.k.from].name} pour la marine` : `part à vide vers ${PORTS[best.k.from].name} pour un appel d'aide`);
    return true;
  },
  // Les avaries qui coûtent de la vertu (data/defects.js, fx.virtue : « Coque rouillée à vue », −1 à chaque escale dans un port
  // soucieux de son image, et refusée au défilé du salon naval) : réparées au premier chantier qui sait le faire (base.js fixNow),
  // quel que soit l'état du navire (choix du propriétaire 2026-12-20 : « repairing rusty hull and all potential virtue losing
  // parts is a priority » ; avant, réparée seulement sous l'état 74 et pas forcément la première).
  // Ses coques propres ne se vendent pas tant que « École de la mer » manque (choix du propriétaire 2026-12-20 : « the clean boats
  // should never be sold until the deed is reached ») : ni échange (base.js improve), ni vente au-delà de la limite du pacte
  // (overLimit). Un échange jette l'expérience de l'équipage (un navire neuf repart de zéro, sim/crew.js). Restent les ventes
  // de sauvetage (découvert, dette au-delà de la limite de crédit) et la vieille coque dont la remise en état ou la refonte
  // coûte plus qu'elle ne vaut.
  keepShip: (x, s) => !hon(x.c).deeds.ecole && clean(s.type),
  mustFix: (x, ship) => imageDefects(ship),
  crewLevel: (x, sh) => (SHIP_TYPES[sh.type].price >= 40 ? 2 : 1), // moins d'incidents : « Sans tache »
  skills: () => ['briscard', 'entretien', 'mecanique', 'negociation', 'logistique', 'combat'],
  // Les achats de l'armateur : seulement des coques propres, dès le premier navire (choix du propriétaire, 2026-12-20 : « make
  // her focus buying ships that will help her get clean business easily », « If she starts buying multiple tankers, that
  // will never help her » ; avant, n'importe quelle coque tant que la flotte n'était pas propre) ; pas de coque de plus de
  // 30 ans (sauf pour les deux premiers navires : une flotte gardée longtemps et tenue à 95 paie l'usure rapide et la
  // grande refonte de fin de vie ; avec elles, l'expert finissait en faillite une fois sur deux). Une vieille coque propre quand même, tant qu'aucune coque propre de 30 ans au plus
  // ne tient dans le budget (choix du propriétaire, 2026-12-19, « Grow while small » : avant, une compagnie petite n'avait
  // rien à acheter, ne promettait rien aux actionnaires et sa limite ne montait jamais ; Amani de 3 à 15 M$ en huit ans).
  buyFilter: (x, l) => clean(l.type) && (l.age <= 30 || x.ships.length < 2 || !youngFits(x)),
  shipWish: (x, type) => clean(type),
  day(x) {
    const { st } = x, month = monthIndex(st.t);
    if (x.mem.planM !== month) {
      x.mem.planM = month;
      this.replan(x);
      x.mem.rep = [...(x.mem.rep || []), x.c.reputation].slice(-(RESPECT.months + 1)); // la tendance de l'année (trendOk)
      this.navyOne(x);
    }
    // Pendant la garde de « Mers propres » : un pétrolier ou un chimiquier à la fois (venu d'un autre plan), échangé contre une
    // coque propre qui rapporte ; le prix pour le plan est ce qu'il rapportait de plus en un an, payé par la bourse.
    if (this.guard(x, 'merspropres') && !x.retire.keys().length) {
      const dirtyShip = x.ships.filter((s) => !clean(s.type)).sort((a, b) => x.shipYearly(a) - x.shipYearly(b))[0];
      if (dirtyShip) x.buyPlan((l) => clean(l.type) && this.buyFilter(x, l), { swap: dirtyShip, why: 'flotte propre' });
    }
    // Liste noire : la dénoncer à la douane (vertu +2, l'ordre des mers) dès qu'un de ses navires porte une cargaison noire,
    // quand la bourse le paie.
    for (const r of st.companies) {
      if (r.id === x.cid || r.bankrupt || !r.blacklisted) continue;
      const sh = shipsOf(st, r.id).find((s) => s.dark && !tipDarkCheck(st, x.cid, s));
      if (sh && x.spendable() >= TIP_DARK.price && tipDark(st, x.cid, sh.id).ok) { x.spend(TIP_DARK.price, 'dénonciations'); x.note(`dénonce la cargaison noire du ${sh.name} (${r.name})`); }
    }
  },
  // Appeler la marine sans attendre son appel (QG stratégique, sim/navy.js), une fois par an : quand ses appels gratuits ne suffiraient
  // pas à finir les deux opérations avec les six mois, ou contre le compte à rebours de la flotte fantôme (navyWorth). Le
  // prochain appel gratuit dans le mois passe d'abord. Le compte à rebours parti, toute la caisse au-dessus de la sécurité peut payer.
  navyOne(x) {
    const { st, c } = x, price = ownPrice(st, c), left = c.repHold ? navyLeft(c) : 0, purse = x.spendable();
    if (price > (left ? Math.max(purse, c.cash - x.safety()) : purse) || navyWhy(st, x.cid) || navyCall(st, x.cid)) return;
    if (!left && !st.shadowHold) return; // payée avant le départ du compte à rebours, elle ne compterait pas, et manquerait ensuite
    if (left) {
      const next = Math.max(st.t, navyNext(st)), end = c.repHold.since + VICTORY.repHoldDays * D;
      if (next < st.t + 30 * D || next + ((left - 1) * NAVY.every + NAVY.days) * D <= end) return;
    }
    if (!this.navyWorth(x, price)) return;
    const k = aiTarget(st, x.ctx, c), r = k && callNavy(st, x.ctx, x.cid, k.kind, k.at);
    if (!r?.ok) return;
    x.spend(Math.min(price, purse), 'marine');
    x.note(`QG stratégique : appelle la marine (${navyName(r.op)}, ${m(price)})`);
  },
  navyWorth(x) { return this.navyValue(x) > 0.02; },
  backed: true, // pendant sa tenue, il choisit le soutien du conseil quand il y siège (sim/brains/base.js)
  council(x) { return x.st.companies.some((r) => r.blacklisted && !r.bankrupt) ? 'patrouilles' : 'charte'; },
  marks(x) {
    const s = standing(x.c);
    if (s.confidence >= 95) x.mark('trust95');
    if (s.virtue >= 95) x.mark('virtue95');
    if (x.c.reputation >= 100) x.mark('rep100');
    if (x.c.repHold) x.mark('holdStart');
  },
};
