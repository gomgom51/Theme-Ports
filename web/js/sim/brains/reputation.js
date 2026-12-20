// Joueur expert « La plus respectée » : l'armateur grandit (des coques propres à rendement presque égal) ; le plan paie
// la vertu et la confiance qui manquent (marchandises utiles, aides d'urgence, affaires en or et appels d'offres propres,
// contrats d'avenir, l'allure économique tant que la vertu tient la réputation en dessous), les cinq hauts faits à portée
// (Le Juste, Mers propres, Sans tache, École de la mer, puis Main tendue ou Lanceur d'alerte), le niveau 3
// (VICTORY.repLevel), puis tenir six mois à 100. Règles : sim/victory.js, sim/core.js (TRUST, VIRTUE_SOURCES),
// sim/trust.js (cible de confiance), sim/honours.js (DEEDS), data/tech.js (TECH_TRUST).
import { SHIP_TYPES } from '../../data/ships.js';
import { PORTS } from '../../data/ports.js';
import * as eco from '../economy.js';
import { tripCost } from '../ai.js';
import { GOODS, OIL_GOODS, USEFUL_GOODS, FOSSIL_GOODS } from '../../data/goods.js';
import { TECH_TRUST } from '../../data/tech.js';
import { VIRTUE_SOURCES, standing, shipsOf, virtueCap, trustCap } from '../core.js';
import { aidVirtue, aidCompletes } from '../dark.js';
import { tipDark, tipDarkCheck, TIP_DARK } from '../plots.js';
import { hon, HONOURS, DEEDS, DEED_IDS, deedCount } from '../honours.js';
import { MAX_LOYALTY } from '../clients.js';
import { tenderAt } from '../trade.js';
import { SHOW } from '../boatshow.js';
import { VICTORY } from '../victory.js';
import { dateOf } from '../util.js';
import { D } from './base.js';

const dirty = (g) => (GOODS[g]?.pollution || 0) >= 0.2; // ☣ : ce qui casse « Mers propres »
// Familles qui ont assez de cargaisons propres (pas de pétrolier ni de chimiquier : tout ce qu'ils portent salit).
const CLEAN_FAMILIES = ['divers', 'lourd', 'vrac', 'conteneurs', 'vehicules', 'frigo', 'gpl', 'gnl'];
const clean = (type) => CLEAN_FAMILIES.includes(SHIP_TYPES[type].holds[0]);
// Les hauts faits qu'un voyage ou un salon fait avancer tout de suite (Main tendue, Partenaires fidèles, Grand pavois) :
// visés tant qu'il en manque pour la victoire, même moins avancés que les autres (deedTarget).
const WORKABLE = ['aide', 'fideles', 'pavois'];
// Une coque propre de 30 ans au plus que le budget paie aujourd'hui (buyFilter), revu une fois par jour.
function youngFits(x) {
  const day = Math.floor(x.st.t / D);
  if (x._young?.day !== day) x._young = { day, v: !!x.bestListing(x.budget(true), (l) => l.age <= 30 && clean(l.type)) };
  return x._young.v;
}

export const reputation = {
  id: 'reputation', kind: 'reputation', homes: ['vancouver', 'auckland', 'sydney'],
  knobs: { repairBelow: 74, repairTo: 95 },
  avoidEmbargo: () => true,
  finance: true,
  bribes: false,
  promise: ['respect', 'profit', 'honours'], // sa promesse aux actionnaires, à marge égale (base.js promise)
  init(x) { x.mem = { clean: false, targets: [], planM: null }; },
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
  // Mers propres : plus une goutte de pétrole ni de cargaison ☣ dès qu'aucun navire de la flotte n'en a besoin pour vivre
  // (les pétroliers et chimiquiers sont échangés un à un, day). Pas de date ni de niveau : l'horloge de « Mers propres »
  // (deux ans) part de là. Avant le 2026-12-19 : au niveau 3 ou à deux ans et demi, tous les pétroliers mis en vente d'un coup.
  clean(x) {
    if (!x.mem.clean && x.ships.length && x.ships.every((s) => clean(s.type))) {
      x.mem.clean = true;
      x.note('passe à une flotte propre (plus de pétrole ni de cargaison polluante)');
    }
    return x.mem.clean;
  },
  denounce: () => true, // vertu, ordre des mers et « Lanceur d'alerte »
  // Flotte propre : jamais de pétrole ni de cargaison ☣ ; un contrat seulement avec de la marge sur le délai (un retard
  // coûte la confiance, la série et « Sans tache »).
  keep(x, ship, o) {
    const g = o.kind === 'contract' ? o.c.good : o.good;
    if (this.clean(x) && (OIL_GOODS.includes(g) || dirty(g))) return false;
    if (o.kind === 'contract' && x.st.t + (o.days * 1.15 + 2) * D > o.c.deadline) return false;
    return true;
  },
  // Le gain d'un voyage sur l'échelle (closeness.js) : la réputation (le plus bas de la confiance et de la vertu, de 50 à
  // 100, le quart de l'échelle) qu'il fait monter, aux gains du jeu (dégressifs, sous les plafonds) ; et l'aide d'urgence
  // vers « Main tendue » (un appel servi en entier compte HONOURS.aidFull fois) et le contrat qui fidélise son chargeur
  // (« Partenaires fidèles »), quand ces hauts faits sont visés (replan).
  // Avant le 2026-12-19 : des sommes fixes (250 k$ le point de vertu, 1,5 M$ une aide), qui faisaient gagner des voyages à perte.
  gain(x, ship, o) {
    const { st, c } = x, s = standing(c), H = hon(c);
    const g = o.kind === 'contract' ? o.c.good : o.good;
    let dV = 0, dT = 0, deeds = 0;
    if (USEFUL_GOODS.includes(g)) dV += VIRTUE_SOURCES.useful;
    if (o.kind === 'contract') {
      if (o.c.charity) {
        dV += aidVirtue(st, c, o.c);
        if (this.deedTarget(x, 'aide') && H.aid < HONOURS.aid) deeds += (aidCompletes(st, c, o.c) ? HONOURS.aidFull : 1) / HONOURS.aid;
      }
      // « Partenaires fidèles » : un contrat livré à temps fait monter d'un point la fidélité de son chargeur
      const r = o.c.client && c.clients?.[o.c.client];
      if (this.deedTarget(x, 'fideles') && o.c.client && !(r?.loyalty >= MAX_LOYALTY)) deeds += 1 / MAX_LOYALTY / HONOURS.loyal;
      if (o.c.golden && !FOSSIL_GOODS.includes(g)) dV += VIRTUE_SOURCES.opportunity;
      // contrat d'avenir : la cible de confiance monte de TECH_TRUST.future pendant un an (au plus futureMax)
      if (o.c.future && (c.futureDone || []).length * TECH_TRUST.future < TECH_TRUST.futureMax) dT += TECH_TRUST.future;
    } else if (tenderAt(st, o.to, g, c)) {
      dT += VIRTUE_SOURCES.tenderTrust;
      if (!FOSSIL_GOODS.includes(g)) dV += VIRTUE_SOURCES.tenderNeed + VIRTUE_SOURCES.opportunity;
    }
    return this.lift(x, dV * (1 - s.virtue / 110), dT * (1 - s.confidence / 110)) + deeds / VICTORY.repDeeds / 4;
  },
  // La réputation (le plus bas de la confiance et de la vertu) qu'élèvent dV de vertu et dT de confiance, sous leurs plafonds,
  // sur l'échelle (de 50 à 100, le quart de l'échelle). Aussi pendant la tenue : retombée sous 100, elle a
  // VICTORY.repHoldGrace jours pour y revenir.
  lift(x, dV, dT = 0) {
    const { c } = x, s = standing(c);
    dV = Math.min(dV, Math.max(0, virtueCap(c) - s.virtue));
    dT = Math.min(dT, Math.max(0, trustCap(c) - s.confidence));
    return Math.max(0, Math.min(s.confidence + dT, s.virtue + dV) - Math.min(s.confidence, s.virtue)) / 50 / 4;
  },
  // La vertu du salon naval (sim/boatshow.js, sans dégressivité : changeVirtue) sur l'échelle (base.js show).
  virtueGain(x, dV) { return this.lift(x, dV); },
  // Un Pavillon d'honneur sur l'échelle (base.js show) : sa vertu, et un pas vers « Grand pavois » s'il est visé.
  prizeGain(x, dV) { return this.lift(x, dV + SHOW.prize) - this.lift(x, dV) + (this.deedTarget(x, 'pavois') ? 1 / HONOURS.pavois / VICTORY.repDeeds / 4 : 0); },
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
    if (ship.cargo || ship.contraband || !this.deedTarget(x, 'aide') || hon(c).aid >= HONOURS.aid) return false;
    const chased = (x._aid ??= new Map());
    for (const [id, v] of chased) if (v.until < st.t || v.ship === ship.id) chased.delete(id);
    const calls = st.contracts.filter((k) => k.charity && k.takenBy === null && k.from !== here && !chased.has(k.id) && eco.holdFor(ship.type, k.good)
      && !(this.clean(x) && (OIL_GOODS.includes(k.good) || dirty(k.good))));
    if (!calls.length) return false;
    let best = null;
    for (const k of calls) {
      const go = tripCost(st, ctx, ship, k.from);
      if (!go || st.t + (go.days + 2) * D > (k.expires ?? k.deadline)) continue;
      if (!best || go.days < best.go.days) best = { k, go };
    }
    if (!best) return false;
    const opts = x.options(ship);
    if (x.choose(opts)) return false;
    const cost = best.go.cost + Math.max(0, opts[0]?.score || 0) * best.go.days;
    if (cost > x.spendable() || !x.sail(ship, best.k.from, T.speed)) return false;
    x.spend(cost, 'aide');
    chased.set(best.k.id, { ship: ship.id, until: st.t + (best.go.days + 2) * D });
    x.note(`part à vide vers ${PORTS[best.k.from].name} pour un appel d'aide`);
    return true;
  },
  crewLevel: (x, sh) => (SHIP_TYPES[sh.type].price >= 40 ? 2 : 1), // moins d'incidents : « Sans tache »
  skills: () => ['briscard', 'entretien', 'mecanique', 'negociation', 'logistique', 'combat'],
  // Les achats de l'armateur : pas de coque de plus de 30 ans (sauf pour les deux premiers navires : une flotte gardée
  // longtemps et tenue à 95 paie l'usure rapide et la grande refonte de fin de vie ; avec elles, l'expert finissait en
  // faillite une fois sur deux), et plus que des coques propres une fois la flotte propre ; à rendement presque égal, une
  // coque propre (base.js grow, K.tie). Une vieille coque propre quand même, tant qu'aucune coque propre de 30 ans au plus
  // ne tient dans le budget (choix du propriétaire, 2026-12-19, « Grow while small » : avant, une compagnie petite n'avait
  // rien à acheter, ne promettait rien aux actionnaires et sa limite ne montait jamais ; Amani de 3 à 15 M$ en huit ans).
  buyFilter: (x, l) => (!x.mem.clean || clean(l.type)) && (l.age <= 30 || x.ships.length < 2 || (clean(l.type) && !youngFits(x))),
  shipWish: (x, type) => clean(type),
  day(x) {
    const { st } = x, d = dateOf(st.t), month = d.getUTCFullYear() * 12 + d.getUTCMonth();
    if (x.mem.planM !== month) { x.mem.planM = month; this.replan(x); }
    // Vers la flotte propre : un pétrolier ou un chimiquier à la fois, échangé contre une coque propre qui rapporte ; le prix
    // pour le plan est ce qu'il rapportait de plus en un an (rien si la coque propre rapporte autant), payé par la bourse.
    if (!this.clean(x) && !x.retire.keys().length) {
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
  // Campagne seulement contre la liste noire (propre : sans vertu perdue ni scandale).
  campaignsOk: (x, target, forced) => !!target.blacklisted || !!forced,
  // Défense : la campagne propre contre la liste noire ; contre un autre, la campagne de presse seulement quand sa victoire
  // est là et que la nôtre est loin (elle coûte de la vertu et peut s'ébruiter).
  defendWith(x, t) {
    if (t.c.blacklisted) { x.campaign(t.c, 'ships', 3); return; }
    if (t.kind !== 'legend' && x.progress(x.c, 'reputation') < 0.6) x.campaign(t.c, t.kind === 'reputation' ? 'image' : 'ships', 3, true);
  },
  // Une campagne contre l'image coûte des points de confiance et de vertu : toujours la parer si possible.
  imageCost: (x, p) => (p.impact - p.dealt) * 400000,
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
