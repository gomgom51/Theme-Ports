// Un colis discret pour les nouveaux experts (règles : sim/shady.js). La chance qu'on le trouve sert à l'ombre (ghost.js) ; le
// colis de passage, à « Seul maître à bord » et à la légende (choix du propriétaire 2026-12-25 : « Small shadow actions should be
// worth it for anyone ») : celui qu'on propose sur le quai, quand il rapporte en moyenne plus que ce que coûterait une prise.
import { SHIP_TYPES } from '../../../data/ships.js';
import { assetWorth } from '../../core.js';
import { justAtRisk } from '../../honours.js';
import { patrolRisk } from '../../patrols.js';
import { PARCEL_HOLD, FINE_SHARE, detectionChance, cargoSteps, cargoCustomsK, firstCatch, seizureFine, seizureVirtue, proposeParcel, acceptProposal } from '../../shady.js';
import { m } from '../base.js';

// La chance d'être pris avec ce colis : les patrouilles en route, puis la douane à l'arrivée.
export function parcelOdds(x, ship, o) {
  const { st, ctx, c } = x, route = ctx.route(ship.port, o.to, ctx.closedCanals(st, ship)), pr = patrolRisk({ ...ship, contraband: o }, route, SHIP_TYPES[ship.type].speed);
  return 1 - (1 - detectionChance(ship, o.to, c, cargoSteps(st, ship), cargoCustomsK(st))) * (1 - (pr?.caught || 0));
}
// Un seul à la fois (la première prise de l'année est la seule légère), et pas au prix du haut fait « Le Juste ». cost : ce qu'il
// coûte à la route, pris ou non (respect.js handsLoss).
export function oddParcel(x, ship, o, cost = 0) {
  const { st, c } = x;
  if (o.kind !== 'contract' || justAtRisk(c) || x.ships.some((s) => s.contraband)) return;
  const offer = x.withRng((rng) => proposeParcel(st, x.ctx, rng, ship, o.to));
  if (!offer) return;
  const p = parcelOdds(x, ship, offer), first = firstCatch(st, c), fine = seizureFine(offer.pay, first);
  const idle = ((PARCEL_HOLD[0] + PARCEL_HOLD[1]) / 2 / 365) * Math.max(0, x.shipYearly(ship)); // le navire retenu
  if (fine > FINE_SHARE.sink * assetWorth(st, x.cid) || offer.pay * (1 - p) <= p * (fine + idle + seizureVirtue(first) * x.virtueCost()) + cost) return;
  if (acceptProposal(st, ship.id, offer).ok) x.note(`colis de passage : ${m(offer.pay)}, fouille ${Math.round(p * 100)} %`);
}
