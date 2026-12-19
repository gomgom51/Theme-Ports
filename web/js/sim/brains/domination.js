// Joueur expert « Seul maître à bord » (Maître des mers, 2026-12-15 ; sept mers le 2026-12-17) : l'armateur grandit (une mer
// par niveau de bureau) ; le plan paie les voyages chargés qui touchent les mers les plus à portée (sim/seas.js), épargne
// pour un rachat quand il est en vue (raccourci : ses navires comptent aussitôt), une campagne contre le maître de la
// dernière mer qui manque, puis tenir les mers demandées (VICTORY.domSeas) douze mois (VICTORY.domHoldDays).
// Règles : sim/victory.js (VICTORY.domSeas), sim/seas.js, sim/takeover.js (taille 2,5×, offre de +20 à +100 %, frais de
// 3 % par tentative, vote des actionnaires une semaine après l'offre, trésorerie nette) : il offre comme l'IA (aiOffer), sans
// marge de trésorerie, et garde le prix en caisse jusqu'au vote.
import { SHIP_TYPES } from '../../data/ships.js';
import * as eco from '../economy.js';
import { netWorth, assetWorth, levelOf, shipsOf } from '../core.js';
import { seaShares, seaHeld, seaReach, seaChaser, seaTonnes, nearSea, SEA_RULE } from '../seas.js';
import { shipDwt } from '../tech.js';
import { seaOf } from '../regions.js';
import { AI_SEAS } from '../ai.js';
import { canTakeover, makeBid, netCash, TAKEOVER, sizeRatio, aiOffer, ownBid } from '../takeover.js';
import { VICTORY } from '../victory.js';
import { OFFICE_TIERS } from '../../data/offices.js';
import { m, D } from './base.js';

const LV5 = OFFICE_TIERS[TAKEOVER.minLevel].min;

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
  holdFleet: (x) => x.mem.saving, // en épargne : plus aucun achat de navire (base.js grow)
  day(x) {
    const { st, cid, c } = x;
    const target = this.saving(x);
    x.mem.saving = (!!target && target.need > 0) || !!ownBid(st, cid); // une offre attend le vote : le prix reste en caisse
    // 1. Racheter dès que possible : la cible qui fait le plus baisser « les autres réunis » par dollar payé.
    if (levelOf(c) >= TAKEOVER.minLevel) this.buyout(x);
    // 2. Mers : à une mer de la victoire, campagne contre le maître de la plus à portée (payée par la bourse).
    const held = seaHeld(st, cid);
    if (held >= VICTORY.domSeas - 1 && held < VICTORY.domSeas) {
      const near = nearSea(st, cid);
      if (near?.ruler != null) x.campaign(st.companies[near.ruler], 'ships', 3);
    }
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
  // Les mers visées : les plus à portée, celles qu'il tient d'abord, autant qu'il en faut (VICTORY.domSeas). Une de plus
  // seulement quand un concurrent serre une des siennes (AI_SEAS.threat de ses tonnes, comme l'IA) : chaque mer au-delà de
  // la première se paie chaque mois (droit de la mer, sim/seas.js SEA_FUND), une mer de trop ne rapporte que sa note.
  aim(x, S) {
    const id = x.cid, reach = (r) => (r.ruler === id ? 9 : seaReach(r, id));
    const spare = S.some((r) => r.ruler === id && (seaChaser(x.st, r, id)?.k ?? 0) >= AI_SEAS.threat) ? 1 : 0;
    return new Set(S.slice().sort((a, b) => reach(b) - reach(a) || a.total - b.total).slice(0, VICTORY.domSeas + spare).map((r) => r.ix));
  },
  // Le gain d'un voyage chargé (cale à moitié pleine, SEA_RULE.fill) sur l'échelle (closeness.js : la part « mers » est la
  // moyenne des VICTORY.domSeas meilleures, le tiers de l'échelle) : dans une mer visée pas encore à lui, ses tonnes vers
  // celles qu'il faut pour la prendre (celles du maître, ou l'autre moitié, SEA_RULE.floor en tout au moins) ; au-delà, rien
  // (le plafond de son niveau l'empêche de la prendre). Dans une mer à lui, ses tonnes rapportées aux siennes, pesées par la
  // poursuite (un poursuivant à 90 % de ses tonnes : 0,9). Avant le 2026-12-19 : 30 % du bénéfice du voyage par mer visée.
  gain(x, ship, o) {
    const qty = o.kind === 'contract' ? o.c.qty : o.qty, dwt = shipDwt(ship);
    if (qty < SEA_RULE.fill * dwt) return 0;
    const { st, cid } = x, S = seaShares(st), w = seaTonnes(ship, qty / dwt, st.t), aim = this.aim(x, S);
    let g = 0;
    for (const ix of new Set([seaOf(ship.port), seaOf(o.to)])) {
      const row = S[ix];
      if (!row || !aim.has(ix)) continue;
      const mine = row.pts[cid] || 0;
      if (row.ruler === cid) { const ch = seaChaser(st, row, cid); if (ch) g += (w / Math.max(1, mine)) * Math.min(1, ch.k); continue; }
      const bar = row.ruler != null ? row.pts[row.ruler] : Math.max(row.total - mine, SEA_RULE.floor / 2);
      if (bar > mine) g += Math.min(w, bar - mine) / bar;
    }
    return g / VICTORY.domSeas / 3;
  },
  shipWish: (x, type) => SHIP_TYPES[type].dwt >= 20000, // des cales qui pèsent dans les mers (à rendement presque égal)
  marks(x) {
    const held = seaHeld(x.st, x.cid);
    if (held >= 1) x.mark('firstSea');
    if (held >= 2) x.mark('twoSeas');
    if (x.c.domHold) x.mark('holdStart');
  },
};
