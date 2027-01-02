// Joueur expert « Seul maître à bord » (racheter ou briser tout le monde, 2026-12-20 ; avant : les mers) : l'armateur grandit
// jusqu'au niveau des rachats, épargne pour un rachat quand il est en vue, et dépose sa créance sur un concurrent endetté au-delà de
// sa limite dès qu'il est celui qui a le plus dépensé contre lui ; les concurrents qu'il ne peut pas racheter, il les pousse
// dans la dette en frappant leurs affaires au QG stratégique (pushDebt, sim/warroom.js).
// Règles : sim/victory.js, sim/takeover.js (taille TAKEOVER.size, offre de +20 à +100 %, frais de 3 % par tentative, vote des
// actionnaires une semaine après l'offre, trésorerie nette ; briser : BREAK) : il offre comme l'IA (aiOffer, avec sa marge
// de trésorerie), et garde le prix en trésorerie nette jusqu'au vote ou à l'échéance (reserve, base.js reserved).
import * as eco from '../economy.js';
import { netWorth, assetWorth, levelOf, shipsOf, creditLimit } from '../core.js';
import { canTakeover, makeBid, raidCash, chestOf, investorsOf, alone, sellToFit, TAKEOVER, sizeRatio, aiOffer, ownBid, canBreak, fileBreak, ownBreak, overLimit, breakOf, breakerOf, pendingBid, spentAgainst, takeoverOdds } from '../takeover.js';
import { buysLeft } from '../pact.js';
import { warPrice, WAR } from '../warroom.js';
import { dominationRivals } from '../victory.js';
import { OFFICE_TIERS } from '../../data/offices.js';
import { imageDefects } from '../defects.js';
import { m, D } from './base.js';

const LV_BUY = OFFICE_TIERS[TAKEOVER.minLevel].min;

export const domination = {
  id: 'domination', kind: 'domination', homes: ['rotterdam', 'singapour', 'shanghai', 'houston', 'dubai', 'new_york', 'los_angeles', 'hong_kong'],
  avoidEmbargo: () => true, // les amendes d'embargo coûtent plus qu'elles ne rapportent à qui veut peser lourd
  finance: true,
  promise: ['profit', 'respect', 'honours'], // à marge égale, la promesse aux actionnaires que fait sa flotte (base.js promise)
  init(x) { x.mem = { saving: false }; },
  denounce: () => false, // la fidélité des chargeurs rapporte plus que la vertu, ici
  // La coque rouillée à vue se répare dès qu'un chantier du port le peut, comme le fait la réputation (option retenue par le
  // propriétaire sur la carte du 2026-12-22). Avant, rien : un point de vertu par escale dans un port soucieux de son image,
  // 17 points par an sur les parties rejouées avec le relevé de la vertu, et avec le pétrole (23 points) une réputation
  // sous 30 dans 71 % des mois passé la sixième année (un navire de moins par promesse, sim/pact.js ; un bouclier plus
  // mince et de moins bonnes chances à ses propres offres, sim/takeover.js).
  mustFix: (x, ship) => imageDefects(ship),
  // Le rachat en vue : la cible la moins chère à payer parmi celles qui ont presque la taille requise.
  saving(x) {
    const { st, cid } = x, c = alone(x.c); // sans ses investisseurs (sim/investors.js) : ils ne restent que trois mois
    if (assetWorth(st, cid) < LV_BUY * 0.7) return null;
    let best = null;
    for (const r of st.companies) {
      if (r.id === cid || r.bankrupt) continue; // la liste noire s'achète aussi (démantelée, 2026-12-20)
      const chk = canTakeover(st, cid, r.id);
      const size = sizeRatio(st, c, r);
      if (size < TAKEOVER.size * 0.9) continue;
      const need = chk.price + chk.fee - raidCash(st, c, chk.price + chk.fee); // l'offre la plus basse, frais compris
      if (!best || need < best.need) best = { r, need, price: chk.price, fee: chk.fee, ok: chk.ok };
    }
    return best;
  },
  // À la réunion des actionnaires : des tentatives à la place de navires seulement quand un concurrent se rachète ou se brise
  // déjà (niveau des rachats atteint, et un concurrent à la taille requise, ou endetté au-delà de sa limite avec lui en tête
  // de ceux qui ont dépensé contre lui) ; sinon des navires, pour grandir jusqu'à la taille. Choix du propriétaire
  // (2026-12-20, option B : « you cannot build complex rules for AI ») : avant, il promettait des rachats dès qu'un
  // concurrent était à 80 % de la taille ; les écarts restaient à 1,8-2,2 fois pendant des années, sa limite du pacte ne
  // montait plus (5 ou 6 navires après 12 ans) et il n'atteignait jamais 2,5 fois (la taille demandée alors).
  // Les places de juin qu'il change en tentatives (base.js pact) : deux par concurrent à portée (une offre sur deux passe), une par créance.
  tries(x) {
    const { st, cid, c } = x;
    if (levelOf(c) < TAKEOVER.minLevel) return 0;
    const want = st.companies.filter((r) => r.id !== cid && !r.bankrupt).reduce((a, r) => a + (overLimit(st, r) && breakerOf(st, r)?.c === c ? 1 : sizeRatio(st, alone(c), r) >= TAKEOVER.size ? 2 : 0), 0);
    return Math.max(0, want - buysLeft(c));
  },
  // La trésorerie nette gardée (base.js reserved), en plus du trésor de guerre (sim/chest.js), avec la marge de l'IA (TAKEOVER.aiReserve) : le prix d'une offre en
  // cours au jour d'aujourd'hui (la valeur de la cible bouge pendant la semaine du vote), celui d'une créance déposée, ou
  // celui du rachat en vue quand le conseil lui a laissé une tentative et que ce qui manque tient dans une année de
  // bénéfice. Plus loin, la trésorerie achète des navires (choix du propriétaire, 2026-12-20, « Idle cash buys ships » :
  // avant, l'épargne arrêtait toute la flotte tant qu'une cible existait, et les conquérants finissaient avec 4 à 10
  // navires et 0,5 à 2,8 G$ dormants).
  reserve(x) {
    const { st, cid, c } = x, M = TAKEOVER.aiReserve;
    const bid = ownBid(st, cid);
    if (bid) { const k = canTakeover(st, cid, bid.target, { ignoreBid: bid.id, offer: bid.offer, feePaid: true }); return (Math.max(0, (k.price || 0) - chestOf(c) - investorsOf(c)) + (k.embargo?.fine || 0)) * M; }
    const claim = ownBreak(st, cid);
    if (claim) { const k = canBreak(st, cid, claim.target, { ignore: claim.id, due: true }); return (Math.max(0, (k.price || 0) - chestOf(c)) + (k.embargo?.fine || 0)) * M; }
    const t = x.mem.target;
    return t && buysLeft(c) > 0 && t.need <= x.yearProfit() ? Math.max(0, t.price + t.fee - chestOf(c)) * M : 0;
  },
  // La bourse ne garde que ce que coûte un an de coups du QG stratégique (un par trimestre) contre le plus gros concurrent (ses
  // autres dépenses : le rachat se paie en trésorerie nette) ; le reste achète des navires (« Idle cash buys ships » : elle
  // montait jusqu'à 1,4 G$).
  purseCap(x) {
    const { st, cid } = x, per = 365 / WAR.aiEvery;
    return st.companies.filter((r) => r.id !== cid && !r.bankrupt).reduce((a, r) => Math.max(a, warPrice(st, r.id) * per), 0);
  },
  keepCash(x) { return x.reserved() > 0 ? Infinity : undefined; }, // une réserve : on ne rembourse rien (la dette compte déjà)
  day(x) {
    const { st, cid, c } = x;
    const target = this.saving(x);
    x.mem.target = target ? { id: target.r.id, need: target.need, price: target.price, fee: target.fee } : null;
    x.mem.saving = x.reserved() > 0;
    // Pousser dans la dette, dès que les rachats approchent (être celui qui a le plus dépensé contre elle prend un an).
    this.pushDebt(x);
    if (levelOf(c) < TAKEOVER.minLevel) return;
    // 1. Briser : un concurrent endetté au-delà de sa limite, contre qui il a le plus dépensé (pas de vote, l'offre la plus
    // basse), quand la trésorerie nette paie le prix avec la marge de l'IA.
    for (const r of st.companies) {
      if (r.id === cid || r.bankrupt) continue;
      const chk = canBreak(st, cid, r.id);
      if (!chk.ok || chk.cash < (chk.price + (chk.embargo?.fine || 0)) * TAKEOVER.aiReserve) continue;
      const k = fileBreak(st, cid, r.id);
      if (k.ok) { x.note(`créance déposée sur ${r.name} (${m(k.claim.price)}, échéance dans ${Math.round((k.claim.until - st.t) / D)} jours)`); return; }
    }
    // 2. Racheter dès que possible : la cible qui pèse le plus par dollar payé et par chance de réussir.
    this.buyout(x);
    // 3. Rien à racheter seul : des investisseurs, si leur argent ouvre une offre aujourd'hui (base.js invest), et cette offre.
    if (x.invest()) this.buyout(x);
  },
  // Les concurrents qu'il ne rachètera pas (pas la taille, ou des actionnaires qui refuseraient même à +100 %) : « Frapper ses
  // affaires » (QG stratégique) contre celui qu'il rapproche le plus d'une créance, au cran 3 quand il le peut. Le chemin : ce
  // qu'il peut perdre avant de passer sa limite (sa trésorerie et le crédit qui lui reste), plus ce qu'il faut encore
  // dépenser pour être celui qui a le plus dépensé contre lui ; un coup au cran 3 en fait perdre WAR.hit[3] fois le prix.
  // Seulement si ce chemin coûte moins qu'une année de bénéfice. Choix du propriétaire, 2026-12-20, « Conquerors campaign
  // rivals into debt » : avant, deux ou trois conquérants par partie en prenaient un chacun et restaient au tiers (trois
  // créances, une seule compagnie brisée en huit parties).
  pushDebt(x) {
    const { st, cid, c } = x;
    if (assetWorth(st, cid) < LV_BUY * 0.7) return;
    const hit = WAR.hit[3], year = Math.max(0, x.yearProfit());
    let best = null;
    for (const r of st.companies) {
      if (r.id === cid || r.bankrupt || breakOf(st, r.id) || pendingBid(st, r.id)) continue;
      if (sizeRatio(st, c, r) >= TAKEOVER.size && takeoverOdds(st, c, r, TAKEOVER.offerMax).p > 0) continue; // le rachat d'abord
      const head = Math.max(0, r.cash) + Math.max(0, creditLimit(st, r) - (r.debt || 0));
      const spent = spentAgainst(st, r), mine = spent.find((e) => e.c === c)?.cost || 0, top = spent[0];
      const lead = top && top.c !== c ? top.cost - mine : 0;
      const cost = head / hit + lead;
      if (cost > year) continue;
      if (!best || cost < best.cost) best = { r, cost };
    }
    if (!best) return;
    x.warMove(best.r, 'frapper', 3);
  },
  buyout(x) {
    const { st, cid, c } = x;
    let best = null;
    for (const r of st.companies) {
      if (r.id === cid || r.bankrupt) continue;
      const chk = canTakeover(st, cid, r.id);
      if (!chk.ok) continue;
      // La plus basse offre pour une chance sur deux, sinon la plus haute qu'il paie, avec la marge de l'IA (TAKEOVER.aiReserve :
      // sans elle, la moitié des offres tombaient avant le vote).
      const o = aiOffer(st, cid, r.id);
      if (!o) continue;
      // Ce que la cible pèse, par dollar et par chance de réussir ; bonus si elle est proche d'une victoire.
      const threat = Math.max(...['reputation', 'legend', 'shadow', 'domination'].map((k) => x.progress(r, k)));
      const s = (netWorth(st, r.id) / o.price) * o.p * (1 + threat);
      if (!best || s > best.s) best = { r, s, price: o.price, offer: o.offer, p: o.p };
    }
    if (!best) return;
    // Garder les navires qui paient (jusqu'à la limite sans frais de grande flotte qui pèsent trop), vendre le reste aussitôt.
    const mine = x.ships.length, cap = x.shipTarget();
    const theirs = shipsOf(st, best.r.id).sort((a, b) => x.yieldOf(b.type, eco.ageYears(st, b), b.condition, eco.shipValue(st, b)).roi - x.yieldOf(a.type, eco.ageYears(st, a), a.condition, eco.shipValue(st, a)).roi);
    const order = theirs.map((s) => s.id), sell = sellToFit(st, cid, best.r.id, best.offer, order.slice(Math.max(0, cap - mine)), order.reverse()); // ses investisseurs : sous sa limite
    const r = makeBid(st, cid, best.r.id, null, { sell, offer: best.offer });
    // Les actionnaires votent une semaine plus tard (ceux d'un joueur au bout de 30 jours) : le verdict est dans les nouvelles.
    const at = `+${Math.round(best.offer * 100)} %, ${Math.round(best.p * 100)} % de chances`;
    if (r.ok) x.note(`offre de rachat à ${best.r.name} pour ${m(best.price)} (${at} ; frais ${m(r.fee)} ; vote dans ${Math.round((r.bid.until - st.t) / D)} jours ; garderait ${theirs.length - sell.length} navires, en vendrait ${sell.length})`);
  },
  marks(x) {
    const out = dominationRivals(x.st, x.c).out;
    if (out >= 1) x.mark('firstOut');
    if (out >= 2) x.mark('twoOut');
  },
};
