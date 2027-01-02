// « Appeler des investisseurs » (sim/investors.js) : sa feuille d'ordre au QG stratégique (ui/warroom.js, ui/owntools.js). Chaque
// concurrent, votre taille face à lui aujourd'hui et avec leur argent, et ce qui empêcherait encore une offre : tout avant de payer
// (règle n° 1). Ils sont là : la même feuille dit jusqu'à quand, et chaque ligne possible mène aux compagnies à vendre.
import { INVEST, callInvestors, investMoney, investWhy, withInvestors } from '../sim/investors.js';
import * as TK from '../sim/takeover.js';
import { ownPrice } from '../sim/owntools.js';
import { rivalsOf } from '../sim/core.js';
import { monthsOf30 } from '../sim/format.js';
import { h, money, date, dec, pctOf, oddsText, confirmBox, toast } from './dom.js';
import { pays, sheet, line, list } from './owntools.js';

const times = (x) => `×${dec(Math.max(0, x), 1)}`;
/** Sur la carte d'une compagnie qui en a (ui/rivals.js), la vôtre en voyant (ui/companylot.js). */
export const investorsLine = (c) => (TK.investorsOf(c) > 0 ? h('div.rank-chest', { title: 'Cet argent compte dans sa taille quand elle vise quelqu\'un, et paie un rachat, un seul. Il ne la protège pas.' },
  [h('span', `Investisseurs, jusqu'au ${date(c.investors.until, true)} : `), h('b', money(TK.investorsOf(c)))]) : null);

// Ce que ce concurrent deviendrait avec leur argent : la taille avant et après, l'offre la plus haute qui se paie, et sa chance.
function rowOf(state, me, c) {
  const now = TK.sizeRatio(state, TK.alone(me), c);
  return withInvestors(state, me.id, () => {
    const chk = TK.canTakeover(state, me.id, c.id), top = chk.ok ? TK.maxOffer(state, me.id, c.id) : null;
    const p = top == null ? 0 : TK.takeoverOdds(state, me, c, top).p;
    return { c, now, then: TK.sizeRatio(state, me, c), chk, top, p, able: top != null };
  });
}
// Ce qui empêche encore l'offre, assez court pour le bout de la ligne.
function shortWhy(chk) {
  const until = chk.wait || chk.reprieve?.until;
  return chk.small ? 'encore trop grosse' : chk.noBuys ? 'aucune tentative de rachat' : until ? `pas avant le ${date(until, true)}` : chk.over ? 'trop de dettes après'
    : chk.ok || chk.cash < chk.price + chk.fee + (chk.embargo?.fine || 0) ? 'encore trop chère' : 'pas aujourd\'hui'; // ok : permise, mais aucun prix ne se paie
}
const toMarket = (app) => app.open('victory', 'domination', 'classement');
/** fire(texte, prêt, action) : le bouton « Lancer » du QG stratégique. */
export function investorsOrder(app, fire) {
  const { state } = app, me = state.companies[app.ui.activeCompany], I = me.investors, price = ownPrice(state, me), sum = I ? I.money : investMoney(state, me);
  const why = I ? null : investWhy(state, me.id), rows = rivalsOf(state, me.id).map((c) => rowOf(state, me, c)).sort((a, b) => b.able - a.able || b.then - a.then), able = rows.filter((r) => r.able), bid = I && TK.ownBid(state, me.id);
  const row = (r) => line({ name: r.c.name, sub: `${times(r.now)} → ${times(r.then)} sa taille`, note: r.able ? `${oddsText(r.p)} de chances à +${pctOf(r.top)}` : why ? ' ' : null, why: why || r.able ? null : shortWhy(r.chk), on: !!I && r.able, off: !I, pick: () => toMarket(app) });
  return sheet([
    h('div.war-row', [h('span.war-lbl', 'Avec leur argent'), list('investisseurs', rows.map(row))]),
    I ? null : pays('Ce que vous payez', [h('b', money(price)), ' ', h('span', 'qui ne reviennent pas, rachat ou non')]),
    pays('Ce qu\'ils apportent', [h('b', money(sum)), ' ', h('span', I ? `jusqu'au ${date(I.until, true)}, pour un seul rachat` : `pendant ${monthsOf30(INVEST.days)} mois, pour un seul rachat`)]),
    pays('Ce que vous rendez', 'Ses liquidités et ses navires vendus, puis votre dette.'),
  ], [
    I ? h('div', [h('b', `Vos investisseurs restent jusqu'au ${date(I.until, true)}.`)])
      : h('div', [h('div.war-line', 'Leur argent compte dans votre taille, et paie le rachat d\'un concurrent.'), why || !able.length ? null : h('b', able.length > 1 ? `Avec eux, vous pourriez faire une offre à ${able.length} compagnies.` : `Avec eux, vous pourriez faire une offre à ${able[0].c.name}.`)]),
    why || able.length || bid ? null : h('div.small.warn-text', I ? 'Personne n\'est à votre portée aujourd\'hui.' : 'Même avec eux, personne n\'est à votre portée aujourd\'hui.'),
    bid ? h('div.small', `Votre offre à ${state.companies[bid.target].name} : vote le ${date(bid.until, true)}. Ils attendent le résultat.`) : h('div.small', 'Personne de racheté d\'ici là : ils repartent, et votre argent est perdu.'),
    why ? h('div.small.warn-text', why) : null,
    I ? h('button.war-chip', { type: 'button', onclick: () => toMarket(app) }, 'Voir les compagnies à vendre') : null,
    fire(why || I ? 'Lancer' : `Lancer · ${money(price)}`, !why && !I, () => ask(app, price, sum)),
  ], `Une fois par an. Votre niveau fait leur part : ${INVEST.share.map((k) => pctOf(k)).join(', ')} de votre valeur aux niveaux ${INVEST.share.map((_, i) => TK.TAKEOVER.minLevel + 1 + i).join(', ')}.`);
}
async function ask(app, price, sum) {
  const { state } = app, cid = app.ui.activeCompany, until = date(state.t + INVEST.days * 24, true);
  const ok = await confirmBox('Appeler des investisseurs ?', h('div', [
    h('p', `Vous payez ${money(price)}. Jusqu'au ${until}, ${money(sum)} comptent dans votre taille et paient un rachat, un seul.`),
    h('p', 'Personne de racheté d\'ici là : ils repartent, et votre argent est perdu.'),
    h('p.small.muted', 'Public : la presse en parlera.'),
  ]), `Payer · ${money(price)}`, { pay: true });
  if (!ok) return false;
  const r = app.act(() => callInvestors(state, cid, state.queuedNotes ??= []), { sound: 'pay' });
  if (r?.ok) toast(`Vos investisseurs sont là jusqu'au ${date(r.until, true)}, avec ${money(r.money)}.`, { kind: 'money', timeout: 5000 });
  return !!r?.ok;
}
