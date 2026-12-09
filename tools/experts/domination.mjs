// Joueur expert « Seul maître à bord » : grandir vite, garder de la trésorerie nette pour le niveau 5, racheter le
// concurrent dont la disparition allège le plus « les autres réunis », puis tenir 24 mois en tête.
// Règles : sim/victory.js (dominationLead), sim/takeover.js (taille 2,5×, prix, trésorerie nette).
import { SHIP_TYPES } from '../../web/js/data/ships.js';
import * as eco from '../../web/js/sim/economy.js';
import { netWorth, assetWorth, levelOf, shipsOf } from '../../web/js/sim/core.js';
import { canTakeover, makeBid, netCash, TAKEOVER, sizeRatio } from '../../web/js/sim/takeover.js';
import { dominationLead, victoryProgress } from '../../web/js/sim/victory.js';
import { OFFICE_TIERS } from '../../web/js/data/offices.js';
import { m, D } from './base.mjs';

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
      const need = chk.price - netCash(st, c);
      if (!best || need < best.need) best = { r, need, price: chk.price, ok: chk.ok };
    }
    return best;
  },
  keepCash(x) { return x.mem.saving ? Infinity : undefined; }, // en épargne : on ne rembourse rien (la dette compte déjà)
  day(x) {
    const { st, cid, c } = x;
    const target = this.saving(x);
    x.mem.saving = !!target && target.need > 0;
    // 1. Racheter dès que possible : la cible qui fait le plus baisser « les autres réunis » par dollar payé.
    if (levelOf(c) >= TAKEOVER.minLevel) this.buyout(x);
    // 2. Numéro un : premier rachat fait, mais pas encore devant tous les autres réunis → campagne contre le plus gros.
    const L = dominationLead(st, c);
    if (L.first && !L.ahead && L.own > L.rest * 0.7) {
      const big = st.companies.filter((r) => r.id !== cid && !r.bankrupt && !r.blacklisted).sort((a, b) => netWorth(st, b.id) - netWorth(st, a.id))[0];
      if (big) x.campaign(big, 'ships', 3);
    }
    // 3. Flotte : pas pendant l'épargne.
    if (!x.mem.saving) this.fleet(x);
  },
  buyout(x) {
    const { st, cid, c } = x;
    let best = null;
    for (const r of st.companies) {
      if (r.id === cid || r.bankrupt) continue;
      const chk = canTakeover(st, cid, r.id);
      if (!chk.ok) continue;
      // Ce que la cible pèse dans « les autres réunis », par dollar ; bonus si elle est proche d'une victoire.
      const threat = Math.max(...['reputation', 'legend', 'shadow', 'domination'].map((k) => x.progress(r, k)));
      const s = (netWorth(st, r.id) / chk.price) * (1 + threat);
      if (!best || s > best.s) best = { r, s, price: chk.price };
    }
    if (!best) return;
    // Garder les navires qui paient (jusqu'à la limite sans frais de siège qui pèsent trop), vendre le reste aussitôt.
    const mine = x.ships.length, cap = x.shipTarget(16);
    const theirs = shipsOf(st, best.r.id).sort((a, b) => x.yieldOf(b.type, eco.ageYears(st, b), b.condition, eco.shipValue(st, b)).roi - x.yieldOf(a.type, eco.ageYears(st, a), a.condition, eco.shipValue(st, a)).roi);
    const sell = theirs.slice(Math.max(0, cap - mine)).map((s) => s.id);
    const r = makeBid(st, cid, best.r.id, null, { sell, ctx: x.ctx });
    // Une compagnie de joueur reçoit une offre de 30 jours (elle peut demander six mois) ; une IA est rachetée sur-le-champ.
    if (r.ok) x.note(r.bid ? `offre de rachat à ${best.r.name} pour ${m(best.price)} (30 jours pour répondre)` : `RACHÈTE ${best.r.name} pour ${m(best.price)} (garde ${theirs.length - sell.length} navires, en vend ${sell.length})`);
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
  wantsType: (x, type) => SHIP_TYPES[type].dwt >= 20000,
  speedFor: () => null,
  marks(x) {
    const L = dominationLead(x.st, x.c);
    if (L.first) x.mark('firstBuy');
    if (L.first && L.ahead) x.mark('numberOne');
    if (x.c.domHold) x.mark('holdStart');
  },
};
