// Commande annulée (choix du propriétaire, 2026-12-12) : de temps en temps, un chantier met en vente un navire dont
// l'acheteur s'est retiré. Un modèle précis, déjà à moitié construit, avec l'option offerte du chantier (et parfois
// une option de plus), moins cher et livré vite. Premier arrivé, premier servi : les concurrents peuvent le prendre.
// Comptée dans les opportunités ouvertes (trade.js OPPS). Payé à l'achat (prêt de la banque possible, comme une
// commande), livré au chantier. Pas d'aide du pavillon : ce n'est pas votre commande. La remise entre dans la cote
// du navire (yardK), comme le prix d'un chantier bon marché : revendu aussitôt, il ne rapporte rien.
import { SHIP_TYPES } from '../data/ships.js';
import { BUILD_OPTIONS } from '../data/tech.js';
import { HOURS_PER_DAY, formatDate } from './util.js';
import * as eco from './economy.js';
import { YARDS, withFree, yardTraits, borrowFor } from './actions.js';
import { news, portName } from './core.js';
import { genNow, genPriceK, optsShare } from './tech.js';
import { yardK as yardTimeK, newShipK } from './perks.js';
import { oppsFull } from './trade.js';
import { aiTakesDeal } from './ai.js';
import { money } from './format.js';

const D = HOURS_PER_DAY;
const fail = (msg) => ({ ok: false, msg });

export const YARD_DEAL = {
  chance: 1 / 120,       // par jour (≈ une tous les quatre mois), une seule à la fois
  offer: [14, 21],       // jours en vente
  build: [20, 30],       // jours jusqu'à la livraison, une fois acheté
  cut: 0.1,              // remise sur le prix du chantier
  half: 0.5,             // déjà construit (le suivi de chantier part de là)
  extra: 0.5,            // chance d'une option de plus, déjà posée
  aiOdds: 0.05,          // par jour : un concurrent qui le peut l'achète
};
const WHY = ['son armateur a fait faillite', 'la banque de son armateur a coupé le crédit', 'son armateur a renoncé, le marché ayant tourné', 'son armateur a changé de stratégie'];
const EXTRA = ['eco', 'moteur', 'cales', 'tirant'];

export const yardDealOpen = (state) => !!state.yardDeal && !state.yardDeal.closed && state.yardDeal.until > state.t;
// Ce que le navire rapporterait revendu aussitôt (même revente que partout) : sous son prix.
export const yardDealResale = (state, d) => eco.resaleAt(state, d.type, { yardK: d.yardK, gen: d.gen, opts: d.opts, freeOpt: d.free });

function newDeal(state, rng) {
  const yard = rng.pick(Object.keys(YARDS));
  const Y = YARDS[yard];
  const type = rng.weighted(Object.entries(SHIP_TYPES).filter(([, T]) => !T.vintage).map(([id, T]) => [id, Math.pow(T.price, -0.3)]));
  const gen = genNow(state);
  const extra = rng.chance(YARD_DEAL.extra) ? [rng.pick(EXTRA.filter((x) => x !== Y.free))] : [];
  const opts = withFree(Y, extra);
  const yardK = Y.factor * (1 - YARD_DEAL.cut);
  const price = Math.round(eco.newShipPrice(state, type) * yardK * genPriceK(gen) * (1 + optsShare(extra)) / 10000) * 10000;
  return {
    id: state.nextId++, yard, type, gen, opts, free: Y.free || null, yardK, price, why: rng.pick(WHY),
    build: rng.int(YARD_DEAL.build[0], YARD_DEAL.build[1]), closed: false,
    until: Math.round(state.t + rng.int(YARD_DEAL.offer[0], YARD_DEAL.offer[1]) * D),
  };
}

// Délai de livraison pour cette compagnie (le record « La flotte complète » le raccourcit, sim/perks.js).
export const yardDealDays = (state, d, companyId) => Math.max(1, Math.round(d.build * yardTimeK(state, companyId)));

// Son prix pour cette compagnie (le même record le baisse).
export const yardDealPrice = (state, d, companyId) => Math.round((d.price * newShipK(state, companyId)) / 10000) * 10000;

// Acheter le navire : payé tout de suite, mis en chantier à moitié construit, livré au chantier.
export function takeYardDeal(state, companyId, { loan = false, name = '', bench = false } = {}) {
  const d = state.yardDeal, company = state.companies[companyId];
  if (!yardDealOpen(state)) return fail('Ce navire est déjà vendu.');
  const price = yardDealPrice(state, d, companyId);
  if (loan) { const b = borrowFor(state, companyId, price); if (!b.ok) return b; }
  if (price > company.cash) return fail(`Il faut ${money(price)} pour ce navire.`);
  company.cash -= price;
  const due = state.t + yardDealDays(state, d, companyId) * D;
  state.orders.push({ id: state.nextId++, owner: companyId, type: d.type, yard: d.yard, yardK: d.yardK, warranty: null, start: state.t, due, paid: price, aid: 0, gen: d.gen, opts: [...d.opts], elecAhead: 0, name: String(name || '').trim().slice(0, 24) || null, bench, ...yardTraits(YARDS[d.yard], d.free), startShare: YARD_DEAL.half });
  d.closed = true;
  news(state, `${company.name} rachète à ${portName(d.yard)} un ${SHIP_TYPES[d.type].name.toLowerCase()} dont la commande avait été annulée (livraison le ${formatDate(due)}).`, { company: companyId, kind: 'fleet' });
  return { ok: true, due, price };
}

// Une fois par jour : la vente échue part à un armateur du dehors ; un concurrent peut la prendre ; parfois, une
// nouvelle.
export function yardDealDaily(state, rng, notes) {
  const d = state.yardDeal;
  if (d && (d.closed || d.until <= state.t)) {
    if (!d.closed) news(state, `Chantier de ${portName(d.yard)} : le ${SHIP_TYPES[d.type].name.toLowerCase()} de la commande annulée part à un armateur étranger.`, { kind: 'event' });
    state.yardDeal = null;
    return;
  }
  if (d) {
    if (!rng.chance(YARD_DEAL.aiOdds)) return;
    const able = state.companies.filter((c) => aiTakesDeal(state, c, d, yardDealPrice(state, d, c.id)));
    if (able.length) takeYardDeal(state, rng.pick(able).id);
    return;
  }
  if (oppsFull(state) || !rng.chance(YARD_DEAL.chance)) return;
  const n = newDeal(state, rng);
  state.yardDeal = n;
  const extra = n.opts.filter((x) => x !== n.free).map((x) => BUILD_OPTIONS[x].icon).join(' ');
  const text = `Commande annulée au chantier de ${portName(n.yard)} : un ${SHIP_TYPES[n.type].name.toLowerCase()} à moitié construit${extra ? ` (${extra})` : ''}, ${n.why}. ${money(n.price)}, livré ${n.build} jours après l'achat. En vente jusqu'au ${formatDate(n.until, true)}.`;
  news(state, text, { kind: 'event', topic: 'opp' });
  for (const co of state.companies) if (co.human && !co.bankrupt) notes.push({ kind: 'yarddeal', company: co.id, text });
}
