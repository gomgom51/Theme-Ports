// Les missions spéciales de l'ordre des mers à l'écran (sim/seajobs.js, choix du propriétaire 2026-12-22 « Open special jobs ») :
// leur étiquette, leurs raisons (ui/tile.js) et les lignes de risque du voyage. La carte de la colonne est dans ui/opps.js, le
// contrat dans la fiche du navire (ui/panel-ship-contracts.js), la bande de la jauge dans ui/seaorder.js. Règle n° 1 : la chance, ce que
// ça coûte et comment l'éviter se lisent avant de signer, avec les formules du voyage.
import { portName } from '../sim/core.js';
import { withJob, jobZone, jobBonus, attackIn, stateBill } from '../sim/seajobs.js';
import { stateHolding } from '../sim/incidents.js';
import { defectName } from '../sim/defects.js';
import { convoyOf, piracyNow, piracyRisk, guardQuote, boardedCost, PIRACY_ZONES } from '../sim/piracy.js';
import { hasCitadel } from '../sim/equipment.js';
import { orderK } from '../sim/order.js';
import { h, money, pctOf, days } from './dom.js';
import { pro, risk, sign, signBad } from './tile.js';

export const JOB_ICON = { convoy: '☠', state: '🏛' };
export const jobTitle = (c) => (c.special.kind === 'convoy' ? 'Convoi de danger' : 'Cargaison d\'État');
export const jobMore = (c) => h('span.pos', { title: `${pctOf(jobBonus(c))} de plus que d'habitude` }, `▲ ${pctOf(jobBonus(c))}`);
export const jobTag = (c) => (c.special.kind === 'convoy'
  ? h('span.tag.job-convoy', { title: `Payé ${pctOf(jobBonus(c))} de plus que d'habitude : des pirates guettent sa route.` }, '☠ convoi de danger')
  : h('span.tag.job-state', { title: `Payée ${pctOf(jobBonus(c))} de plus que d'habitude : le navire est inspecté à coup sûr à l'arrivée.` }, '🏛 cargaison d\'État'));

// Sur la carte (ui/panel-ship-contracts.js mapOffers) : la mission n'avertit que si elle menace ce navire (les pirates ; une inspection
// qui le retiendrait).
export const jobWarn = (state, ship, c) => (!c.special ? null : c.special.kind === 'convoy' ? '☠ convoi de danger'
  : stateBill(state, ship, c).holding.length ? '🏛 cargaison d\'État' : null);

// Le convoi c à bord de ce navire, sur cette route : le risque de tout le voyage, avec et sans gardes, et ce que coûte un abordage.
function convoyRisk(state, ship, c, route, speed) {
  const s = withJob(ship, c), P = piracyNow(state, s), company = state.companies[ship.owner], ok = orderK(state, 'pirates');
  const at = (guards) => piracyRisk(s, route, speed, company, ok, P, guards);
  return { now: at(!!ship.guardsNext), bare: at(false), guarded: at(true), price: guardQuote(route, speed, P)?.price ?? 0, cost: boardedCost(state, s) };
}
const held = (hours) => days(Math.max(1, Math.round(hours / 24)));
const oneIn = (n) => `Environ 1 risque sur ${n} d'être attaqué par des pirates`;
// Les raisons propres à la mission, pour ce navire : la chance, puis ce qu'elle coûte. Le contrat montre la case des
// gardes juste dessous (ui/piracy.js guardFixes).
export function jobReasons(state, ship, c, route, speed) {
  if (c.special.kind === 'convoy') {
    const R = convoyRisk(state, ship, c, route, speed), zone = jobZone(c);
    if (!R.now) return [];
    const odds = `Les pirates (${zone.name}) l'attendent : le risque est le même à n'importe quelle vitesse. Sur tout le voyage : ${pctOf(R.now.attack)} de risque d'attaque.`;
    const fight = ship.guardsNext ? `Gardes à bord : ${pctOf(R.now.repel)} de chances de les repousser.`
      : `L'équipage a ${pctOf(R.bare.repel)} de chances de les repousser ; avec des gardes armés (${money(R.price)}), ${pctOf(R.guarded.repel)}.`;
    return [
      risk('☠', oneIn(attackIn(state.companies[ship.owner])), odds),
      hasCitadel(ship) ? { ...pro(`Protégé : au pire un pillage, ≈ ${money(R.cost)}`, fight), keep: true }
        : ship.guardsNext ? risk('🪖', `Avec les gardes : ${pctOf(R.now.repel)} de chances de les repousser, sinon rançon de ≈ ${money(R.cost)}`, fight)
          : risk('⚠', `Pas protégé : rançon de ≈ ${money(R.cost)} s'ils montent à bord`, fight),
    ];
  }
  const { holding, bill, hours } = stateBill(state, ship, c), n = holding.length;
  if (!n) return [{ ...pro('Inspecté à coup sûr à l\'arrivée : rien à craindre pour ce navire', `Aucune avarie 🏛 au carnet du ${ship.name} : les inspecteurs le laisseront repartir.`), keep: true }];
  return [risk('🏛', n > 1 ? `Inspecté à coup sûr à l'arrivée : ${n} réparations à faire avant` : 'Inspecté à coup sûr à l\'arrivée : 1 réparation à faire avant',
    `Sinon, immobilisé environ ${held(hours)} : ≈ ${money(bill)} d'amende et de réparations au prix fort, à vos frais.`)];
}
// Les mêmes, en signes, sur la carte de la colonne (ui/opps.js) : la chance, puis ce qu'elle coûte, chacune avec son mot (règle n° 1) ;
// la phrase entière au survol, dans le détail de la carte et sur le contrat, avant de signer.
export function jobSigns(state, ship, c, route, speed) {
  const say = jobReasons(state, ship, c, route, speed);
  if (!say.length) return [];
  if (c.special.kind === 'convoy') {
    const cost = money(convoyRisk(state, ship, c, route, speed).cost), [odds, then] = say;
    return [signBad('☠', `1 / ${attackIn(state.companies[ship.owner])}`, odds.text, odds.title),
      hasCitadel(ship) ? sign('🛡', `pillage ≈ ${cost}`, then.text, then.title) : signBad(ship.guardsNext ? '🪖' : '⚠', `rançon ≈ ${cost}`, then.text, then.title)];
  }
  const n = stateBill(state, ship, c).holding.length;
  return [n ? signBad('🏛', `🔧 ${n} avant d'arriver`, say[0].text, say[0].title) : sign('🏛', '✔', say[0].text, say[0].title)];
}
// Le détail d'une mission, déplié au survol de sa carte (ui/opps.js).
export function jobDetails(state, ship, c, route, speed) {
  if (c.special.kind === 'convoy') {
    const R = convoyRisk(state, ship, c, route, speed);
    if (!R.now) return [];
    return [
      h('div', [h('span', 'Les pirates l\'attendent ici :'), ' ', h('b', jobZone(c).name), h('span', '. La vitesse ne change pas ce risque.')]),
      h('div', hasCitadel(ship) ? `S'ils montent à bord, la protection anti-pirates évite la rançon : au pire un pillage, ≈ ${money(R.cost)}.` : `S'ils montent à bord, le navire est détourné : rançon de ≈ ${money(R.cost)}, et la livraison est en retard.`),
      h('div', `Des gardes armés pour ce voyage (${money(R.price)}) portent la chance de les repousser de ${pctOf(R.bare.repel)} à ${pctOf(R.guarded.repel)}.`),
    ];
  }
  const { holding, bill, hours } = stateBill(state, ship, c);
  return [
    h('div', 'Les inspecteurs montent à bord à l\'arrivée, quel que soit l\'état du navire. Ils l\'immobilisent pour une avarie 🏛 notée au carnet avant la signature.'),
    holding.length ? h('div.warn-text', [h('b', { 'data-no-tr': '' }, ship.name), ' ', h('span', `serait immobilisé environ ${held(hours)}, pour ≈ ${money(bill)} :`), ...holding.map((e) => h('div', `🏛 ${defectName(e)}`))]) : null,
    h('div.muted', 'L\'État refuse un navire qui porte le tampon d\'un pays sous embargo.'),
  ];
}
// Mission déjà à bord : sa ligne de risque (fiche du navire, Appareiller). to : le port visé (null : la fiche).
export function jobLines(state, ship, to = null) {
  const job = ship.cargo?.special;
  if (!job) return [];
  if (convoyOf(ship)) return [h('div.risk-line.warn-text', `☠ Convoi de danger : les pirates l'attendent (${PIRACY_ZONES.find((z) => z.id === job.zone)?.name}), quelle que soit la vitesse.`)];
  if (job.kind !== 'state' || (to && to !== job.to)) return [];
  const n = stateHolding(state, ship)?.length || 0;
  return [n ? h('div.risk-line.neg', n > 1 ? `🏛 Cargaison d'État : inspection certaine à ${portName(job.to)}, navire immobilisé pour ${n} avaries 🏛.` : `🏛 Cargaison d'État : inspection certaine à ${portName(job.to)}, navire immobilisé pour 1 avarie 🏛.`)
    : h('div.risk-line', `🏛 Cargaison d'État : inspection certaine à ${portName(job.to)}, rien à craindre.`)];
}
