// Joueur expert « La plus respectée » : propre dès le premier jour, livré à l'heure, des navires récents, cinq hauts
// faits choisis pour être à portée (Le Juste, Mers propres, Sans tache, École de la mer, puis Main tendue ou Lanceur
// d'alerte), le niveau 3 (VICTORY.repLevel), puis tenir six mois à 100. Règles : sim/victory.js, sim/core.js (TRUST, VIRTUE_SOURCES),
// sim/trust.js (cible de confiance), sim/honours.js (DEEDS).
import { SHIP_TYPES } from '../../data/ships.js';
import { GOODS, OIL_GOODS, USEFUL_GOODS, FOSSIL_GOODS } from '../../data/goods.js';
import * as eco from '../economy.js';
import * as act from '../actions.js';
import { VIRTUE_SOURCES, standing, shipsOf } from '../core.js';
import { aidVirtue, aidCompletes } from '../dark.js';
import { tipDark, tipDarkCheck } from '../plots.js';
import { hon, HONOURS } from '../honours.js';
import { tenderAt } from '../trade.js';
import { VICTORY } from '../victory.js';
import { D } from './base.js';

const dirty = (g) => (GOODS[g]?.pollution || 0) >= 0.2; // ☣ : ce qui casse « Mers propres »
// Familles qui ont assez de cargaisons propres (pas de pétrolier ni de chimiquier : tout ce qu'ils portent salit).
const CLEAN_FAMILIES = ['divers', 'lourd', 'vrac', 'conteneurs', 'vehicules', 'frigo', 'gpl', 'gnl'];
const clean = (type) => CLEAN_FAMILIES.includes(SHIP_TYPES[type].holds[0]);

export const reputation = {
  id: 'reputation', kind: 'reputation', homes: ['vancouver', 'auckland', 'sydney'],
  knobs: { repairBelow: 74, repairTo: 95, debtShare: 0.45, campaignCash: 0.1 },
  avoidEmbargo: () => true,
  finance: true,
  bribes: false,
  // Gagner d'abord (base.js grown) : jusqu'au niveau de bureau que demande la victoire, ni navires ralentis pour la vertu
  // ni bonus pleins. Avant le 2026-12-19, il ralentissait dès le premier jour et restait à 2 à 5 navires trois ans.
  growLevel: VICTORY.repLevel,
  init(x) { x.mem = { lastOrder: 0, lastTradeUp: 0, clean: false }; },
  // Deux temps : d'abord grandir avec tout ce qui paie (pétroliers compris : c'est là qu'est l'argent du départ) jusqu'au
  // niveau de bureau que demande la victoire (3 depuis la version 0.037, 35 M$ d'actifs) ou BASE.growYears ; puis plus
  // une goutte de pétrole ni de cargaison ☣ (les pétroliers et chimiquiers sont vendus dès qu'ils sont libres) :
  // l'horloge de « Mers propres » (deux ans) part de là. Avant 0.037 : 40 M$ ou trois ans, pour le niveau 4 à 100 M$.
  clean(x) {
    if (!x.mem.clean && x.grown()) {
      x.mem.clean = true;
      x.note('passe à une flotte propre (plus de pétrole ni de cargaison polluante)');
      for (const s of x.ships) if (!clean(s.type)) x.retire.add(s.id);
    }
    return x.mem.clean;
  },
  denounce: () => true, // vertu, ordre des mers et « Lanceur d'alerte »
  // Jamais de pétrole ni de cargaison ☣ ; un contrat seulement avec de la marge sur le délai (un retard coûte la
  // confiance, la série et « Sans tache »).
  keep(x, ship, o) {
    const g = o.kind === 'contract' ? o.c.good : o.good;
    if (this.clean(x) && (OIL_GOODS.includes(g) || dirty(g))) return false;
    if (o.kind === 'contract' && x.st.t + (o.days * 1.15 + 2) * D > o.c.deadline) return false;
    return true;
  },
  // Ce que rapporte un voyage à la réputation, en dollars : la vertu (marchandise utile, aide d'urgence, affaire en or ou
  // appel d'offres propres), la confiance (affaire en or, contrat d'avenir), et les hauts faits encore à faire.
  bonus(x, ship, o) {
    const { st, c } = x, s = standing(c);
    const vPt = s.virtue < 95 ? 250000 : 60000; // un point de vertu vaut plus tant qu'on n'est pas au plafond
    const tPt = s.confidence < 95 ? 200000 : 50000;
    const g = o.kind === 'contract' ? o.c.good : o.good;
    let v = 0;
    if (USEFUL_GOODS.includes(g)) v += VIRTUE_SOURCES.useful * vPt;
    if (o.kind === 'contract') {
      if (o.c.charity) v += aidVirtue(st, c, o.c) * vPt + (hon(c).aid < HONOURS.aid ? 1.5e6 * (aidCompletes(st, c, o.c) ? 2 : 1) : 0);
      if (o.c.golden) v += tPt * 1.5 + (FOSSIL_GOODS.includes(g) ? 0 : VIRTUE_SOURCES.opportunity * vPt);
      if (o.c.future) v += tPt;
    } else if (tenderAt(st, o.to, g, c)) v += VIRTUE_SOURCES.tenderTrust * tPt + (FOSSIL_GOODS.includes(g) ? 0 : VIRTUE_SOURCES.tenderNeed * vPt);
    return v;
  },
  // Ralentir (bonus de vertu sous le curseur) quand le délai le permet : 0,75 × la vitesse de service en plein, au
  // moins 1,25 × la marge du délai. Le négoce : 0,8 (le cours bouge peu en quelques jours).
  speedFor(x, ship, o) {
    const T = SHIP_TYPES[ship.type];
    if (standing(x.c).virtue >= 93) return T.speed; // la vertu suit sans cela : le temps gagné rapporte plus
    if (o.kind !== 'contract') return T.speed * 0.8;
    const left = (o.c.deadline - x.st.t) / D - 2; // jours disponibles, chargement compris
    const need = o.days * 1.15;
    const k = Math.max(VIRTUE_SOURCES.slowFull, Math.min(1, need / Math.max(1, left)));
    return T.speed * k;
  },
  crewLevel: (x, sh) => (SHIP_TYPES[sh.type].price >= 40 ? 2 : 1), // moins d'incidents : « Sans tache »
  skills: () => ['briscard', 'entretien', 'mecanique', 'negociation', 'logistique', 'combat'],
  day(x) {
    const { st, c } = x;
    this.fleet(x);
    // Liste noire : la dénoncer à la douane (vertu +2, l'ordre des mers) dès qu'un de ses navires porte une cargaison noire.
    for (const r of st.companies) {
      if (r.id === x.cid || r.bankrupt || !r.blacklisted) continue;
      const sh = shipsOf(st, r.id).find((s) => s.dark && !tipDarkCheck(st, x.cid, s));
      if (sh && c.cash > 3e6 + x.K.cushion && tipDark(st, x.cid, sh.id).ok) x.note(`dénonce la cargaison noire du ${sh.name} (${r.name})`);
    }
  },
  // Flotte : propre, 12 navires (Sans tache, École de la mer) gardés longtemps (l'expérience part avec le navire),
  // et des navires neufs dès que la caisse le permet (les bonus de confiance des navires récents).
  fleet(x) {
    const { st, c } = x;
    const n = x.ships.length, cap = Math.max(12, x.shipTarget(13));
    const budget = x.budget(true);
    // Pas de coque de plus de 30 ans (sauf pour les deux premiers navires) : une flotte gardée longtemps et tenue à 95
    // paie l'usure rapide et la grande refonte de fin de vie d'une vieille coque ; avec elles, l'expert finissait en
    // faillite une fois sur deux, à la première visite du chantier. (Essai du 2026-12-19 : de vieilles coques pour
    // grandir, revendues au passage propre : plus de navires, mais un actif trop faible pour le niveau 3, atteint dans
    // 7 parties sur 23 au lieu de 15 sur 16.)
    if (n < cap && budget > 1e6) { x.buyUsed(budget, (l) => (l.age <= 30 || n < 2) && (!x.mem.clean || clean(l.type))); return; }
    // Navires neufs : un à la fois, remplaçant le plus vieux (vendu à la livraison, sim/ai.js fait de même).
    const pending = st.orders.filter((o) => o.owner === x.cid).length;
    if (n >= 6 && !pending && st.t - x.mem.lastOrder > 120 * D) {
      const old = x.ships.filter((s) => !x.retire.has(s.id)).sort((a, b) => eco.ageYears(st, b) - eco.ageYears(st, a))[0];
      const type = this.newType(x, old);
      const yard = act.homeYard(c), price = type && act.newBuildPrice(st, c, type, yard, ['eco']);
      if (type && c.cash - c.debt > price * 0.6 && x.budget(true) > price + 3e6 && x.orderNew(type, ['eco'])) {
        x.mem.lastOrder = st.t;
        if (old && n >= cap && eco.ageYears(st, old) > 8) x.mem.replace = old.id; // vendu à la livraison
      }
    }
    if (x.mem.replace && st.orders.every((o) => o.owner !== x.cid)) { x.retire.add(x.mem.replace); x.mem.replace = null; }
  },
  // Le modèle neuf qui rapporte le plus par dollar dans les familles propres, près de la taille du navire remplacé.
  newType(x, old) {
    let best = null;
    for (const [id, T] of Object.entries(SHIP_TYPES)) {
      if (T.vintage || !clean(id)) continue;
      if (old && Math.abs(Math.log(T.dwt / SHIP_TYPES[old.type].dwt)) > 1.2) continue;
      const price = act.newBuildPrice(x.st, x.c, id, act.homeYard(x.c), ['eco']);
      const y = x.yieldOf(id, 0, 100, price);
      if (y.yearly > 0 && (!best || y.roi > best.roi)) best = { id, roi: y.roi };
    }
    return best?.id || null;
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
  wantsType: (x, type) => !x.mem.clean || clean(type),
  marks(x) {
    const s = standing(x.c);
    if (s.confidence >= 95) x.mark('trust95');
    if (s.virtue >= 95) x.mark('virtue95');
    if (x.c.reputation >= 100) x.mark('rep100');
    if (x.c.repHold) x.mark('holdStart');
  },
};
