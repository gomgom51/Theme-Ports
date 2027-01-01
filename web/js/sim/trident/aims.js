// Ce que l'été apporte à la victoire que vise un dirigeant de l'ordinateur (choix du propriétaire, 2026-12-26 : « yes please » à
// « should each leader go harder for the prizes that help their own victory? »). Avant, un même prix valait la même somme pour
// tous. Ici, chaque prix se compte en points de sa route (sim/closeness.js ROAD, sur 100), payés à ce qu'un point vaut pour lui
// (pointPrice) : la somme s'ajoute à celle que le prix vaut pour tout le monde (prizes.js plainWorth) et règle ce qu'il met dans le jeu
// (minds.js stepWorth : pour ce prix-là, il lit le classement et force l'allure quand un pas de plus le met devant).
//  Seul maître à bord : l'argent de Leo et de Max (peser deux fois un concurrent, payer un rachat), un peu la confiance de Viktor
//   et la vertu de Grace (le vote des actionnaires).
//  La plus respectée : la vertu de Grace, la confiance de Viktor, tant qu'il en manque ; l'argent jusqu'au niveau demandé.
//  Compagnie légendaire : chaque trident, de n'importe quel hôte, vers « Le grand capitaine », le quatrième plus que les autres.
//  La flotte fantôme : la boussole de Grace vers le chaos (à mesure que la liste noire approche), la punition effacée de Viktor.
// Rien à un seuil ni à une date : un point déjà acquis ne vaut plus rien, un point près du but vaut plus. Un voyage à perte ne
// devient jamais bon (tridentLure), et l'argent reste celui que la compagnie s'accorde déjà.
import { TRIDENT } from '../../data/trident.js';
import { closeness, levelPart, recordReach, ROAD } from '../closeness.js';
import { legendCount, recordHolder } from '../honours.js';
import { netWorth, ownShips, standing, trustCap, virtueCap } from '../core.js';
import * as eco from '../economy.js';
import { HOURS_PER_DAY } from '../util.js';
import { ORDER, orderOf } from '../order.js';
import { dominationRivals, VICTORY } from '../victory.js';
import { alone, sizeGauge, sizeRatio, TAKEOVER, takeoverOdds, takeoverPrice } from '../takeover.js';
import { prizeChoices, setAims, tenth } from './prizes.js';
import { starTowns } from './acts.js';

// point : ce que vaut au moins un point de route pour un dirigeant, en part de sa compagnie (une victoire vaut deux compagnies) ;
// plus, quand son cerveau le paie déjà plus cher (sim/brains/planner.js M.pi). near : près du but, un point vaut jusqu'à 1 + near
// fois plus (comme PLAN.near). most : un prix n'apporte jamais à sa route plus que cette part de ce qu'il vaut. spare : la note qui
// ne retient pas la réputation compte pour cette part. star : une étoile de gang, sur les trois d'un pays.
const AIM = { point: 0.02, near: 5, most: 0.25, spare: 0.5, star: 1 / 3 };
const clamp = (v, top = 1) => Math.max(0, Math.min(top, v || 0));

// La route du dirigeant, ou null (une compagnie sans dirigeant, un joueur, une victoire fermée dans cette partie).
const roadOf = (state, c) => { const plan = c.ai?.leader?.plan; return plan ? closeness(state, c, plan) : null; };
const pointPrice = (state, c, road) => Math.max(c.ai.leader.mind?.pi || 0, AIM.point * netWorth(state, c.id), 0) * (1 + AIM.near * clamp((road.frac - 0.6) / 0.4) ** 2);
const dollars = (state, c, road, points) => (points > 0 ? Math.min(AIM.most * Math.max(0, netWorth(state, c.id)), points * pointPrice(state, c, road)) : 0);

// Des points de réputation : la note la plus basse la fait monter, l'autre ne compte que comme réserve.
function respectPoints(c, trust, virtue) {
  const s = standing(c), up = (v, d, cap) => clamp(cap - v, d);
  const a = up(s.confidence, trust, trustCap(c)), b = up(s.virtue, virtue, virtueCap(c));
  const rep = Math.min(s.confidence + a, s.virtue + b) - Math.min(s.confidence, s.virtue);
  return ((rep + (a + b - rep) * AIM.spare) * ROAD.reputation.rep) / (100 - ROAD.reputation.from);
}
// Le vote des actionnaires du concurrent le plus à portée : ce que change une compagnie mieux vue, ou un concurrent moins bien vu
// (after : { me, them }, les notes changées), en points de la part de ce concurrent.
function votePoints(state, c, me, them = null) {
  const V = dominationRivals(state, c), share = ROAD.domination.rivals / Math.max(1, V.counted.length), s = standing(c);
  const mine = { ...c, confidence: s.confidence + (me.trust || 0), virtue: s.virtue + (me.virtue || 0) };
  const odds = (a, r) => takeoverOdds(state, a, r, TAKEOVER.offerMax).p;
  return Math.max(0, ...V.left.filter((r) => !them || r.id === them.id).map((r) => {
    const t = them ? { ...r, confidence: Math.max(TRIDENT.trustFloor, standing(r).confidence - TRIDENT.trust), virtue: standing(r).virtue } : r;
    return sizeGauge(state, c, r) * (odds(mine, t) - odds({ ...c }, r)) * share * (1 - ROAD.domination.size);
  }));
}
// L'argent d'un prix : le niveau de bureau qui manque, puis, pour les rachats, la taille face à chacun et de quoi payer le prochain.
function cashPoints(state, c, plan, cash) {
  const level = (want) => { const now = levelPart(state, c, want).frac; return (levelPart(state, c, want, cash).frac - now) * ROAD.level; };
  if (plan === 'reputation') return level(VICTORY.repLevel);
  if (plan !== 'domination') return 0;
  const P = ROAD.domination, V = dominationRivals(state, c), share = P.rivals / Math.max(1, V.counted.length), nw = Math.max(TAKEOVER.minWorth, netWorth(state, c.id));
  const size = (ratio) => clamp(Math.log(Math.max(0.01, ratio)) / Math.log(TAKEOVER.size));
  const rows = V.left.map((r) => ({ r, ratio: sizeRatio(state, alone(c), r) })).sort((a, b) => b.ratio - a.ratio);
  const grown = rows.reduce((a, x) => a + (size(x.ratio * (1 + cash / nw)) - size(x.ratio)) * share * P.size, 0);
  const next = rows[0] ? clamp(cash / takeoverPrice(state, rows[0].r, c, TAKEOVER.offerMin)) * size(rows[0].ratio) * share * P.cash : 0;
  return level(TAKEOVER.minLevel) + grown + next;
}
// Un trident de plus vers « Le grand capitaine » : une part du record, et le reste quand c'est celui qui le donne.
function tridentPoints(state, c) {
  const h = recordHolder(state, 'capitaine');
  if (h?.holder === c.id || legendCount(state, c) >= VICTORY.legendRecords) return 0;
  const need = Math.max(TRIDENT.record, h ? h.value + 1 : 0), won = state.trident.wins.filter((w) => w.cid === c.id).length, L = ROAD.legend;
  return won + 1 >= need ? L.place - recordReach(state, 'capitaine', c) * L.chase : L.chase / need;
}
// Vers le chaos : ce que la boussole descend encore jusqu'à la ligne, à la mesure de la liste noire (elle ne compte qu'une fois dessus).
function chaosPoints(state, c, road) {
  const listed = c.blacklisted ? 1 : road.parts.find((p) => p.key === 'list')?.frac || 0;
  return (clamp(orderOf(state) - VICTORY.shadowOrder, TRIDENT.compass) / (ORDER.rest - VICTORY.shadowOrder)) * ROAD.shadow.order * listed;
}
// Ce que vaut, pour sa route, le prix de cet hôte avec ce choix (opt : { side }, { favour, target }).
function choiceWorth(state, c, road, host, opt) {
  const plan = road.kind, v = (points) => dollars(state, c, road, points);
  if (host === 'leo' || host === 'max') return v(cashPoints(state, c, plan, tenth(state)));
  if (host === 'grace' && opt.side === 'chaos') return plan === 'shadow' ? v(chaosPoints(state, c, road)) : 0;
  const good = host === 'grace' ? { virtue: TRIDENT.compassVirtue } : opt.favour === 'trust' ? { trust: TRIDENT.trust } : null;
  if (good) return plan === 'reputation' ? v(respectPoints(c, good.trust || 0, good.virtue || 0)) : plan === 'domination' ? v(votePoints(state, c, good)) : 0;
  if (opt.favour === 'doubt') return plan === 'domination' ? v(votePoints(state, c, {}, state.companies[opt.target])) : 0;
  // La punition effacée : pour qui vit de la contrebande, la moitié d'un navire de sa flotte.
  const fleet = ownShips(state, c.id);
  return opt.favour === 'wipe' && plan === 'shadow' && fleet.length ? (AIM.spare * fleet.reduce((a, s) => a + eco.shipValue(state, s), 0)) / fleet.length : 0;
}
// Tous les choix que donne ce prix à cette compagnie, le meilleur pour sa route d'abord : [{ opt, v }].
function choices(state, c, road, host) {
  const ch = prizeChoices(state, c.id, host);
  const all = ch?.sides ? ch.sides.map((side) => ({ side })) : ch?.favours ? ch.favours.flatMap((favour) => (favour === 'doubt' ? ch.targets.map((target) => ({ favour, target })) : [{ favour }])) : [{}];
  return all.map((opt) => ({ opt, v: choiceWorth(state, c, road, host, opt) })).sort((a, b) => b.v - a.v);
}
// Le prix de cet hôte vu par ce dirigeant : { v (en dollars, le trident compris), keen (son envie), opt (le choix qui sert sa route,
// null si aucun) }.
// Un calcul par jour de jeu : chaque chargement comparé le lit.
const memos = new WeakMap(), NONE = { v: 0, keen: 0, opt: null };
export function prizeAim(state, c, host) {
  const road = roadOf(state, c);
  if (!road) return NONE;
  const day = Math.floor(state.t / HOURS_PER_DAY), key = `${c.id}:${road.kind}:${host}`;
  let M = memos.get(state);
  if (M?.day !== day) memos.set(state, M = { day, at: {} });
  return M.at[key] ??= aimNow(state, c, road, host);
}
// Son envie, de 0 à 1 : une moitié pour un point de route gagné, neuf dixièmes pour neuf.
function aimNow(state, c, road, host) {
  const best = choices(state, c, road, host)[0];
  const v = best.v + (road.kind === 'legend' ? dollars(state, c, road, tridentPoints(state, c)) : 0);
  return v > 0 ? { v, keen: v / (v + Math.max(1, AIM.point * netWorth(state, c.id))), opt: best.v > 0 ? best.opt : null } : NONE;
}
// La vertu d'une aide (le grenier de Grace, la caisse rendue), et une étoile de gang (la caisse vendue), en dollars pour sa route.
export function virtueAim(state, c, virtue) {
  const road = roadOf(state, c);
  return road?.kind === 'reputation' ? dollars(state, c, road, respectPoints(c, 0, virtue)) : 0;
}
export function starAim(state, c) {
  const road = roadOf(state, c);
  return road?.kind === 'shadow' && starTowns(c).length ? dollars(state, c, road, ROAD.shadow.star * AIM.star) : 0;
}
setAims(prizeAim); // le choix du prix, le soir du 15 septembre (prizes.js aiPrize, aiSecond)
