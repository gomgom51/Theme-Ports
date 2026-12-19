// Joueur expert « Seul maître à bord » (Maître des mers, 2026-12-15 ; sept mers le 2026-12-17) : grandir vite (une mer
// par niveau de bureau), préférer les voyages chargés qui touchent les mers les plus à portée (sim/seas.js), racheter
// quand c'est possible (raccourci : ses navires comptent aussitôt), puis tenir les mers demandées (VICTORY.domSeas) six mois.
// Règles : sim/victory.js (VICTORY.domSeas), sim/seas.js, sim/takeover.js (taille 2,5×, offre de +20 à +100 %, frais de
// 3 % par tentative, vote des actionnaires une semaine après l'offre, trésorerie nette) : il offre comme l'IA (aiOffer), sans
// marge de trésorerie, et garde le prix en caisse jusqu'au vote.
import { SHIP_TYPES } from '../../data/ships.js';
import * as eco from '../economy.js';
import { netWorth, assetWorth, levelOf, shipsOf } from '../core.js';
import { seaShares, seaHeld, seaReach, nearSea, SEA_RULE } from '../seas.js';
import { seaOf } from '../regions.js';
import { canTakeover, makeBid, netCash, TAKEOVER, sizeRatio, aiOffer, ownBid } from '../takeover.js';
import { VICTORY } from '../victory.js';
import { OFFICE_TIERS } from '../../data/offices.js';
import { m, D } from './base.js';

const LV5 = OFFICE_TIERS[TAKEOVER.minLevel].min;

export const domination = {
  id: 'domination', kind: 'domination', homes: ['rotterdam', 'singapour', 'shanghai', 'houston', 'dubai', 'new_york', 'los_angeles', 'hong_kong'],
  knobs: { debtShare: 0.6 },
  avoidEmbargo: () => true, // les amendes d'embargo coûtent plus qu'elles ne rapportent à qui veut peser lourd
  finance: true,
  init(x) { x.mem = { lastTradeUp: 0, saving: false }; },
  denounce: () => false, // la fidélité des chargeurs rapporte plus que la vertu, ici
  // Économiser pour un rachat : plus aucun achat de navire quand il ne manque que de la trésorerie nette.
  saving(x) {
    const { st, cid, c } = x;
    if (assetWorth(st, cid) < LV5 * 0.7) return null;
    let best = null;
    for (const r of st.companies) {
      if (r.id === cid || r.bankrupt || r.blacklisted) continue;
      const chk = canTakeover(st, cid, r.id);
      const size = sizeRatio(st, c, r);
      if (size < TAKEOVER.size * 0.9) continue;
      const need = chk.price + chk.fee - netCash(st, c); // l'offre la plus basse, frais compris
      if (!best || need < best.need) best = { r, need, price: chk.price, ok: chk.ok };
    }
    return best;
  },
  keepCash(x) { return x.mem.saving ? Infinity : undefined; }, // en épargne : on ne rembourse rien (la dette compte déjà)
  day(x) {
    const { st, cid, c } = x;
    const target = this.saving(x);
    x.mem.saving = (!!target && target.need > 0) || !!ownBid(st, cid); // une offre attend le vote : le prix reste en caisse
    // 1. Racheter dès que possible : la cible qui fait le plus baisser « les autres réunis » par dollar payé.
    if (levelOf(c) >= TAKEOVER.minLevel) this.buyout(x);
    // 2. Mers : à une mer des quatre, campagne contre le maître de la plus à portée.
    const held = seaHeld(st, cid);
    if (held >= VICTORY.domSeas - 1 && held < VICTORY.domSeas) {
      const near = nearSea(st, cid);
      if (near?.ruler != null) x.campaign(st.companies[near.ruler], 'ships', 3);
    }
    // 3. Flotte : pas pendant l'épargne.
    if (!x.mem.saving) this.fleet(x);
  },
  buyout(x) {
    const { st, cid, c } = x;
    let best = null;
    const mineSeas = seaShares(st).filter((row) => row.ruler === cid);
    for (const r of st.companies) {
      if (r.id === cid || r.bankrupt) continue;
      const chk = canTakeover(st, cid, r.id);
      if (!chk.ok) continue;
      const o = aiOffer(st, cid, r.id, 1); // la plus basse offre pour une chance sur deux, sinon la plus haute qu'il paie
      if (!o) continue;
      // Ce que la cible pèse, par dollar et par chance de réussir ; bonus si elle est proche d'une victoire, et si elle
      // le serre dans ses mers (le propriétaire, 2026-12-18 : le maître des mers est celui que tous contrent, « c'est
      // pourquoi racheter des joueurs reste un coup à envisager ») : ses tonnes rapportées aux siennes, dans la mer où
      // elle le serre le plus (sim/brains/counter.js : les autres y chargent pour le contrer).
      const threat = Math.max(...['reputation', 'legend', 'shadow', 'domination'].map((k) => x.progress(r, k)));
      const chase = Math.min(1, Math.max(0, ...mineSeas.map((row) => (row.pts[r.id] || 0) / Math.max(1, row.pts[cid] || 0))));
      const s = (netWorth(st, r.id) / o.price) * o.p * (1 + threat + chase);
      if (!best || s > best.s) best = { r, s, price: o.price, offer: o.offer, p: o.p };
    }
    if (!best) return;
    // Garder les navires qui paient (jusqu'à la limite sans frais de siège qui pèsent trop), vendre le reste aussitôt.
    const mine = x.ships.length, cap = x.shipTarget(16);
    const theirs = shipsOf(st, best.r.id).sort((a, b) => x.yieldOf(b.type, eco.ageYears(st, b), b.condition, eco.shipValue(st, b)).roi - x.yieldOf(a.type, eco.ageYears(st, a), a.condition, eco.shipValue(st, a)).roi);
    const sell = theirs.slice(Math.max(0, cap - mine)).map((s) => s.id);
    const r = makeBid(st, cid, best.r.id, null, { sell, offer: best.offer });
    // Les actionnaires votent une semaine plus tard (ceux d'un joueur au bout de 30 jours) : le verdict est dans les nouvelles.
    const at = `+${Math.round(best.offer * 100)} %, ${Math.round(best.p * 100)} % de chances`;
    if (r.ok) x.note(`offre de rachat à ${best.r.name} pour ${m(best.price)} (${at} ; frais ${m(r.fee)} ; vote dans ${Math.round((r.bid.until - st.t) / D)} jours ; garderait ${theirs.length - sell.length} navires, en vendrait ${sell.length})`);
  },
  fleet(x) {
    const { st, c } = x;
    const n = x.ships.length, cap = x.shipTarget(15);
    const budget = x.budget(true);
    if (n < cap) { if (budget > 1e6) x.buyUsed(budget); return; }
    if (st.t - x.mem.lastTradeUp > 45 * D && budget > 8e6) { if (x.tradeUp(budget)) x.mem.lastTradeUp = st.t; }
  },
  // Défense : ce chemin a besoin de valeur nette ; contre un concurrent proche d'une victoire, la campagne sur ses
  // navires baisse aussi « les autres réunis ».
  defendWith(x, t) { if (t.kind !== 'legend') x.campaign(t.c, t.kind === 'reputation' ? 'image' : 'ships', 3); },
  // Les mers les plus à portée (autant qu'il en faut, plus une) : un voyage chargé qui les touche vaut 30 % de plus par
  // mer (comme le conquérant de l'IA, sim/ai.js AI_SEAS).
  bonus(x, ship, o) {
    if (!(o.value ?? o.profit) || o.profit <= 0) return 0;
    const qty = o.kind === 'contract' ? o.c.qty : o.qty;
    if (qty < SEA_RULE.fill * SHIP_TYPES[ship.type].dwt) return 0;
    const S = seaShares(x.st), id = x.cid;
    const reach = (r) => (r.ruler === id ? 9 : seaReach(r, id));
    const aim = new Set(S.slice().sort((a, b) => reach(b) - reach(a) || a.total - b.total).slice(0, VICTORY.domSeas + 1).map((r) => r.ix));
    const a = seaOf(ship.port), b = seaOf(o.to);
    return o.profit * 0.3 * ((aim.has(a) ? 1 : 0) + (b !== a && aim.has(b) ? 1 : 0));
  },
  wantsType: (x, type) => SHIP_TYPES[type].dwt >= 20000,
  speedFor: () => null,
  marks(x) {
    const held = seaHeld(x.st, x.cid);
    if (held >= 1) x.mark('firstSea');
    if (held >= 2) x.mark('twoSeas');
    if (x.c.domHold) x.mark('holdStart');
  },
};
