// Joueur expert « Compagnie légendaire » : cinq records tenus six mois. Le plan : une flotte de sept familles
// (La flotte complète), des voyages pleins sur des marchandises nouvelles (Tout ce qui flotte), aucun retard
// (Réglé comme une horloge), les appels d'offres (L'ami des villes), puis le plus à portée de Le brise-glace, Le coup
// de l'année, L'Armada (une flotte de 18 gardée six mois, toute au travail en même temps deux fois : pas de désarmement)
// ou Toutes les escales. Toujours des voyages « solides » (cale à moitié pleine et payants) : un record tenu sur le papier
// se reprend. Règles : sim/honours.js (RECORDS, HONOURS, onTripPaid).
// Choix du propriétaire 2026-12-19 : gagner d'abord (base.js grown, jusqu'au niveau 3), et pas seulement dans la légalité :
// les pays sous embargo (ils paient, et Toutes les escales les compte) et des colis sur une partie de la flotte.
import { PORTS, PORT_IDS } from '../../data/ports.js';
import { SHIP_TYPES } from '../../data/ships.js';
import * as eco from '../economy.js';
import { assetWorth } from '../core.js';
import { hon, HONOURS, RECORDS, recordHolder, recordsHeld, LEGAL_GOODS } from '../honours.js';
import { tenderAt } from '../trade.js';
import { shipDwt } from '../tech.js';
import { D } from './base.js';
import { shadow } from './shadow.js';

const ICE = new Set(PORT_IDS.filter((p) => PORTS[p].ice));
const fam = (type) => SHIP_TYPES[type].holds[0];
// Les sept familles les moins chères à réunir (La flotte complète).
const SEVEN = ['divers', 'vrac', 'conteneurs', 'liquide', 'chimique', 'lourd', 'frigo'];
// Les cales qui ouvrent les dernières marchandises de « Tout ce qui flotte » (gaz, voitures).
const EXTRA = ['gpl', 'gnl', 'vehicules'];
const RICH = 150e6; // assez d'actifs pour acheter ce qu'un record demande (un géant, une cale de plus, l'Armada)
const SHADY = 1 / 3; // part de la flotte au plus avec un colis à bord

export const legend = {
  id: 'legend', kind: 'legend', homes: ['hambourg'], // initié des appels d'offres : L'ami des villes
  knobs: { debtShare: 0.55 },
  growLevel: 2, // niveau 3 : de quoi payer les familles, un géant, l'Armada
  avoidEmbargo: () => false, // l'amende attendue entre dans le calcul du voyage (ai.js embargoCost)
  finance: true,
  init(x) { x.mem = { armada: false, plan: ['familles', 'produits', 'ponctuel', 'villes'], fifth: null, lastPlan: 0 }; },
  denounce: () => false,
  // Le plan : les quatre de base, puis le cinquième le plus à portée (revu chaque mois).
  replan(x) {
    const { st, c } = x;
    const reach = (id) => {
      const R = RECORDS[id], h = recordHolder(st, id), mine = R.value(st, c);
      if (R.binary && h && h.holder !== x.cid) return 0; // premier arrivé, pour toujours
      const need = Math.max(R.min(), h && h.holder !== x.cid ? h.value + 1 : 0);
      return Math.min(1, mine / Math.max(1, need));
    };
    const extra = ['glace', 'coup', 'armada', 'ports'].map((id) => ({ id, r: reach(id) + (id === 'armada' ? (assetWorth(st, x.cid) > 150e6 ? 0.5 : 0) : 0) + (id === 'glace' && x.near ? 0.3 : 0) }));
    x.mem.fifth = extra.sort((a, b) => b.r - a.r)[0].id;
    // L'Armada : quatre records tenus et le cinquième pas en vue, monter à 18 navires (ou un de plus que le détenteur),
    // les garder six mois et tous au travail ; c'est cher en frais de siège, donc seulement quand la caisse le permet.
    const held = recordsHeld(st, x.cid);
    // Riche : viser tous les records encore à prendre, et acheter ce qu'il faut pour eux (un record de base perdu, comme
    // une série ponctuelle battue, ne doit pas bloquer la victoire).
    x.mem.rich = assetWorth(st, x.cid) > RICH;
    x.mem.armada = !held.includes('armada') && held.length >= 3 && (x.mem.rich || c.cash > 60e6);
    if (x.mem.armada && !x.mem.plan.includes('armada')) x.mem.plan.push('armada');
  },
  keepWorking: (x) => x.mem.armada, // L'Armada : aucun navire désarmé, les désarmés repartent
  target(x, id) { return x.mem.plan.includes(id) || x.mem.fifth === id || (x.mem.rich && ['glace', 'coup'].includes(id)); },
  // Les contrats seulement avec de la marge (un retard remet la série à zéro).
  keep(x, ship, o) {
    if (o.kind === 'contract' && this.target(x, 'ponctuel') && x.st.t + (o.days * 1.15 + 2) * D > o.c.deadline) return false;
    return true;
  },
  bonus(x, ship, o) {
    const { st, c } = x, H = hon(c), S = H.solid || { goods: {} };
    const g = o.kind === 'contract' ? o.c.good : o.good, qty = o.kind === 'contract' ? o.c.qty : o.qty;
    const full = qty >= shipDwt(ship) * HONOURS.solidFill;
    let v = 0;
    if (this.target(x, 'produits') && full && LEGAL_GOODS.includes(g) && !S.goods[g]) v += 2.5e6;
    if (this.target(x, 'ponctuel') && o.kind === 'contract') v += 150000;
    if (this.target(x, 'villes') && o.kind === 'trade') { const t = tenderAt(st, o.to, g, c); if (t && qty >= t.qty * HONOURS.cityShare) v += 2.5e6; }
    if (this.target(x, 'glace') && full && (ICE.has(ship.port) || ICE.has(o.to))) v += 1.2e6;
    if (this.target(x, 'ports') && full && !(c.portsServed || []).includes(o.to)) v += 1.5e6;
    return v;
  },
  repositionBonus(x, ship, p) {
    if (this.target(x, 'glace') && ICE.has(p)) return 3;
    return this.target(x, 'ports') && !(x.c.portsServed || []).includes(p) ? 2 : 0;
  },
  // Un contrat signé : le colis qu'on propose avec, s'il passe (le calcul de l'ombre), sur une partie de la flotte.
  afterLoad(x, ship, o) {
    if (!x.grown() || x.ships.filter((s) => s.contraband).length >= Math.max(1, Math.floor(x.ships.length * SHADY))) return;
    shadow.afterLoad(x, ship, o);
  },
  day(x) {
    const { st } = x;
    if (st.t - x.mem.lastPlan > 30 * D) { x.near = PORT_IDS.some((p) => ICE.has(p) && (x.ctx.distanceInfo(x.c.homePort, p)?.nm ?? 1e9) < 3000); this.replan(x); x.mem.lastPlan = st.t; }
    this.fleet(x);
  },
  // Flotte : gagner d'abord (le rendement, jusqu'au niveau 3), puis une famille de plus à chaque achat jusqu'aux sept,
  // en revendant au besoin un doublon ; ensuite le rendement. Avant le 2026-12-19 : trois navires, puis plus rien que des
  // familles qui manquent (3 à 6 navires la première année, la domination en avait 7 à 12).
  fleet(x) {
    const { st } = x;
    const ships = x.ships, n = ships.length;
    const have = new Set(ships.filter((s) => !x.retire.has(s.id)).map((s) => fam(s.type)));
    const missing = SEVEN.filter((f) => !have.has(f));
    const ah = recordHolder(st, 'armada');
    const cap = x.mem.armada ? Math.max(HONOURS.armada, ah && ah.holder !== x.cid ? ah.value + 1 : 0) : x.shipTarget(14);
    const budget = x.budget(n < 8 || x.mem.armada);
    const held = recordsHeld(st, x.cid);
    // Riche : un géant pour « Le coup de l'année », une cale de gaz ou de voitures pour les dernières marchandises.
    if (x.mem.rich && budget > 1e6 && n < Math.max(cap, 16)) {
      if (this.target(x, 'coup') && !held.includes('coup') && !ships.some((s) => SHIP_TYPES[s.type].dwt >= 150000)
        && x.buyUsed(budget, (l) => SHIP_TYPES[l.type].dwt >= 150000, (l, y) => y.yearly / Math.max(1, l.price))) return;
      const extra = EXTRA.filter((f) => !have.has(f));
      if (this.target(x, 'produits') && !held.includes('produits') && extra.length && x.buyUsed(budget, (l) => extra.includes(fam(l.type)))) return;
    }
    if (n < cap && budget > 1e6) {
      if (x.mem.armada) { x.buyUsed(budget * 0.3, () => true, (l, y) => y.yearly / Math.max(1, l.price)); return; } // l'Armada : des navires bon marché qui paient
      // Après les trois premiers : seulement les familles qui manquent (on attend d'en avoir les moyens), sauf si la
      // flotte est encore trop petite pour vivre.
      // Pas de coque de plus de 30 ans passé les deux premiers navires, comme la réputation : en croissance à crédit, les
      // vieux cargos (les moins chers, au meilleur rendement sur le papier) finissaient vendus pour couvrir le découvert
      // (v0.051 : 16 parties sur 32).
      const sound = (l) => l.age <= 30 || n < 2;
      if (x.grown() && missing.length) { if (!x.buyUsed(budget, (l) => missing.includes(fam(l.type)) && sound(l)) && n < 5) x.buyUsed(budget, sound); return; }
      x.buyUsed(budget, sound);
      return;
    }
    // Flotte pleine et des familles qui manquent : en acheter une, et revendre le plus faible d'une famille en double.
    if (x.grown() && missing.length && budget > 1e6 && !x.mem.armada) {
      const twice = ships.filter((s) => !x.retire.has(s.id) && ships.filter((o) => fam(o.type) === fam(s.type)).length > 1);
      const weak = twice.sort((a, b) => x.yieldOf(a.type, eco.ageYears(st, a), a.condition, eco.shipValue(st, a)).roi - x.yieldOf(b.type, eco.ageYears(st, b), b.condition, eco.shipValue(st, b)).roi)[0];
      if (weak && x.buyUsed(budget + eco.salePrice(st, weak) * 0.9, (l) => missing.includes(fam(l.type)))) x.retire.add(weak.id);
    }
    // L'Armada prise et tenue : revendre le surplus n'est pas utile (la meilleure flotte compte), mais les frais de siège
    // pèsent : on revend les plus faibles une fois le record solide et la victoire en vue (pas avant).
  },
  speedFor: () => null,
  wantsType: (x, type) => !new Set(x.ships.map((s) => fam(s.type))).has(fam(type)) && SEVEN.includes(fam(type)),
  marks(x) {
    for (const id of recordsHeld(x.st, x.cid)) x.mark(`rec_${id}`);
    if (x.c.legendHold) x.mark('holdStart');
    if (x.mem.armada) x.mark('armadaPush');
  },
};
