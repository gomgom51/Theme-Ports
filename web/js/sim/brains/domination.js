// Joueur expert « Seul maître à bord » (racheter ou briser tout le monde, 2026-12-20 ; avant : les mers) : l'armateur grandit
// jusqu'au niveau des rachats, épargne pour un rachat quand il est en vue, et dépose sa créance sur un concurrent endetté au-delà de
// sa limite dès qu'il est celui qui a le plus dépensé contre lui. Pousser un concurrent dans la dette par des campagnes est
// à apprendre (cerveaux de l'ordinateur, après le 2026-12-20).
// Règles : sim/victory.js, sim/takeover.js (taille 2,5×, offre de +20 à +100 %, frais de 3 % par tentative, vote des
// actionnaires une semaine après l'offre, trésorerie nette ; briser : BREAK) : il offre comme l'IA (aiOffer), sans marge de
// trésorerie, et garde le prix en caisse jusqu'au vote.
import * as eco from '../economy.js';
import { netWorth, assetWorth, levelOf, shipsOf } from '../core.js';
import { canTakeover, makeBid, netCash, TAKEOVER, sizeRatio, aiOffer, ownBid, canBreak, fileBreak, ownBreak, overLimit } from '../takeover.js';
import { dominationRivals } from '../victory.js';
import { OFFICE_TIERS } from '../../data/offices.js';
import { m, D } from './base.js';

const LV_BUY = OFFICE_TIERS[TAKEOVER.minLevel].min;

export const domination = {
  id: 'domination', kind: 'domination', homes: ['rotterdam', 'singapour', 'shanghai', 'houston', 'dubai', 'new_york', 'los_angeles', 'hong_kong'],
  avoidEmbargo: () => true, // les amendes d'embargo coûtent plus qu'elles ne rapportent à qui veut peser lourd
  finance: true,
  promise: ['profit', 'respect', 'honours'], // à marge égale, la promesse aux actionnaires que fait sa flotte (base.js promise)
  init(x) { x.mem = { saving: false }; },
  denounce: () => false, // la fidélité des chargeurs rapporte plus que la vertu, ici
  // Économiser pour un rachat : plus aucun achat de navire quand il ne manque que de la trésorerie nette.
  saving(x) {
    const { st, cid, c } = x;
    if (assetWorth(st, cid) < LV_BUY * 0.7) return null;
    let best = null;
    for (const r of st.companies) {
      if (r.id === cid || r.bankrupt) continue; // la liste noire s'achète aussi (démantelée, 2026-12-20)
      const chk = canTakeover(st, cid, r.id);
      const size = sizeRatio(st, c, r);
      if (size < TAKEOVER.size * 0.9) continue;
      const need = chk.price + chk.fee - netCash(st, c); // l'offre la plus basse, frais compris
      if (!best || need < best.need) best = { r, need, price: chk.price, ok: chk.ok };
    }
    return best;
  },
  // À la réunion des actionnaires : des rachats plutôt que des navires quand une cible est en vue l'an prochain (près du
  // niveau des rachats, et un concurrent à 80 % de la taille requise ou endetté au-delà de sa limite).
  reward(x) {
    const { st, cid, c } = x;
    if (assetWorth(st, cid) < LV_BUY * 0.7) return 'ships';
    return st.companies.some((r) => r.id !== cid && !r.bankrupt && (sizeRatio(st, c, r) >= TAKEOVER.size * 0.8 || overLimit(st, r))) ? 'buys' : 'ships';
  },
  keepCash(x) { return x.mem.saving ? Infinity : undefined; }, // en épargne : on ne rembourse rien (la dette compte déjà)
  holdFleet: (x) => x.mem.saving, // en épargne : plus aucun achat de navire (base.js grow)
  day(x) {
    const { st, cid, c } = x;
    const target = this.saving(x);
    x.mem.saving = (!!target && target.need > 0) || !!ownBid(st, cid) || !!ownBreak(st, cid); // une offre ou une créance attend : le prix reste en caisse
    if (levelOf(c) < TAKEOVER.minLevel) return;
    // 1. Briser : un concurrent endetté au-delà de sa limite, contre qui il a le plus dépensé (pas de vote, l'offre la plus basse).
    for (const r of st.companies) {
      if (r.id === cid || r.bankrupt || !canBreak(st, cid, r.id).ok) continue;
      const k = fileBreak(st, cid, r.id);
      if (k.ok) { x.note(`créance déposée sur ${r.name} (${m(k.claim.price)}, échéance dans ${Math.round((k.claim.until - st.t) / D)} jours)`); return; }
    }
    // 2. Racheter dès que possible : la cible qui pèse le plus par dollar payé et par chance de réussir.
    this.buyout(x);
  },
  buyout(x) {
    const { st, cid, c } = x;
    let best = null;
    for (const r of st.companies) {
      if (r.id === cid || r.bankrupt) continue;
      const chk = canTakeover(st, cid, r.id);
      if (!chk.ok) continue;
      const o = aiOffer(st, cid, r.id, 1); // la plus basse offre pour une chance sur deux, sinon la plus haute qu'il paie
      if (!o) continue;
      // Ce que la cible pèse, par dollar et par chance de réussir ; bonus si elle est proche d'une victoire.
      const threat = Math.max(...['reputation', 'legend', 'shadow', 'domination'].map((k) => x.progress(r, k)));
      const s = (netWorth(st, r.id) / o.price) * o.p * (1 + threat);
      if (!best || s > best.s) best = { r, s, price: o.price, offer: o.offer, p: o.p };
    }
    if (!best) return;
    // Garder les navires qui paient (jusqu'à la limite sans frais de siège qui pèsent trop), vendre le reste aussitôt.
    const mine = x.ships.length, cap = x.shipTarget();
    const theirs = shipsOf(st, best.r.id).sort((a, b) => x.yieldOf(b.type, eco.ageYears(st, b), b.condition, eco.shipValue(st, b)).roi - x.yieldOf(a.type, eco.ageYears(st, a), a.condition, eco.shipValue(st, a)).roi);
    const sell = theirs.slice(Math.max(0, cap - mine)).map((s) => s.id);
    const r = makeBid(st, cid, best.r.id, null, { sell, offer: best.offer });
    // Les actionnaires votent une semaine plus tard (ceux d'un joueur au bout de 30 jours) : le verdict est dans les nouvelles.
    const at = `+${Math.round(best.offer * 100)} %, ${Math.round(best.p * 100)} % de chances`;
    if (r.ok) x.note(`offre de rachat à ${best.r.name} pour ${m(best.price)} (${at} ; frais ${m(r.fee)} ; vote dans ${Math.round((r.bid.until - st.t) / D)} jours ; garderait ${theirs.length - sell.length} navires, en vendrait ${sell.length})`);
  },
  // Défense : ce chemin a besoin de valeur nette ; contre un concurrent proche d'une victoire, la campagne sur ses
  // navires baisse aussi « les autres réunis ».
  defendWith(x, t) { if (t.kind !== 'legend') x.campaign(t.c, t.kind === 'reputation' ? 'image' : 'ships', 3); },
  marks(x) {
    const out = dominationRivals(x.st, x.c).out;
    if (out >= 1) x.mark('firstOut');
    if (out >= 2) x.mark('twoOut');
  },
};
