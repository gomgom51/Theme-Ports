// « Forcer une vente » (sim/forcedsale.js) : sa feuille d'ordre au QG stratégique (ui/warroom.js, ui/owntools.js), avec les navires du
// concurrent, leur prix et ce que chacun change au vote de ses actionnaires, tout avant de payer (règle n° 1) ; et la fenêtre
// du joueur visé, qui garde son navire ou le laisse partir.
import * as F from '../sim/forcedsale.js';
import { TAKEOVER, canTakeover, sizeRatio } from '../sim/takeover.js';
import { pactRoom, cutShare } from '../sim/pact.js';
import { shipsOf } from '../sim/core.js';
import { aidOwed } from '../sim/economy.js';
import { SHIP_TYPES } from '../data/ships.js';
import { h, money, date, pctOf, oddsText, numMax1, dialog, confirmBox, toast } from './dom.js';
import { embargoStamp } from './shady.js';
import { justWarn } from './risk.js';

const fifth = () => pctOf(F.FORCED.share);
// Où en est la vente (pour les deux compagnies).
export function saleState(state, m) {
  if (m.leaving) return `Le ${m.shipName} change de compagnie dès qu'il est au port, cales vides.`;
  return `Le ${m.shipName} : réponse d'ici le ${date(m.until, true)}.`;
}

// La liste défile dans une feuille de hauteur fixe (« Lancer » ne bouge jamais) : sa position survit au redessin du panneau.
let listTop = { id: null, y: 0 };
export function keepSaleList(body) {
  const el = body.querySelector('.war-ships');
  if (el && listTop.id === Number(el.dataset.of)) el.scrollTop = listTop.y;
}
function shipRow(state, c, me, x, on, pick) {
  const f = F.forceForecast(state, me.id, c.id, x);
  return h('button.war-ship', { type: 'button', class: on ? 'on' : null, disabled: !!x.why, 'aria-pressed': on ? 'true' : 'false', onclick: () => pick(x.ship.id) }, [
    h('span.war-ship-name', [h('b.nm', { 'data-no-tr': '' }, x.ship.name), h('small', SHIP_TYPES[x.ship.type].name)]),
    embargoStamp(state, x.ship) || h('span'),
    x.why ? h('span.war-ship-why', x.why) : h('span.war-ship-pts', `+${f.pts} points au vote`),
    h('b.war-ship-price', money(x.price)),
  ]);
}
// La feuille : à gauche le navire, ce que vous payez et qui le touche ; à droite ce que cela change, et « Lancer ».
// k : le choix en cours de ce dossier (k.ship) ; line : ce que fait le coup ; fire(texte, prêt, action) : le bouton du QG stratégique.
export function saleOrder(app, c, k, line, fire) {
  const { state } = app, me = state.companies[app.ui.activeCompany];
  const why = F.forceWhy(state, me.id, c.id), run = F.saleOn(state, c.id), left = F.shareLeft(state, me.id, c.id);
  const rows = F.forceShips(state, me.id, c.id).sort((a, b) => !!a.why - !!b.why), x = why ? null : rows.find((r) => r.ship.id === k.ship && !r.why) || null;
  const f = x ? F.forceForecast(state, me.id, c.id, x) : null;
  const list = h('div.war-ships', { 'data-of': String(c.id), onscroll: (e) => { listTop = { id: c.id, y: e.currentTarget.scrollTop }; } },
    rows.map((r) => shipRow(state, c, me, why ? { ...r, why: r.why || ' ' } : r, r === x, (id) => { k.ship = id; app.refresh(); })));
  const bid = x ? canTakeover(state, me.id, c.id, { offer: TAKEOVER.offerMin }) : null;
  const over = x ? shipsOf(state, me.id).length + 1 - pactRoom(me) : 0;
  return h('div.war-order', [
    h('div.war-plan', [
      h('div.war-row', [h('span.war-lbl', 'Quel navire'), list]),
      h('div.war-row', [h('span.war-lbl', 'Ce que vous payez'), h('div.war-pays', x
        ? [h('b', money(x.price)), ` · vertu −${F.FORCED.virtue} · un coup bas`]
        : `${F.FORCED.price} fois la valeur du navire · vertu −${F.FORCED.virtue} · un coup bas`)]),
      h('div.war-row', [h('span.war-lbl', 'Qui le touche'), h('div.war-pays', x
        ? `${money(x.half)} à ${c.name}, la moitié de sa valeur ; ${money(x.price - x.half)} à l'équipage, qui le suit.`
        : `La moitié de sa valeur à ${c.name}, tout le reste à l'équipage, qui le suit.`)]),
    ]),
    h('div.war-go', [
      run?.by === me.id ? h('div', [h('b', 'En cours'), ' · ', h('span', saleState(state, run))])
        : x ? h('div', [h('b', `À +${pctOf(TAKEOVER.offerMax)}, ses actionnaires vendraient : ${oddsText(f.now)} de chances aujourd'hui, ${oddsText(f.after)} après.`), h('div.small', 'Pour votre prochaine offre, d\'ici un an.')])
          : h('div', [h('div.war-line', line), why ? null : h('b', 'Choisissez un navire.')]),
      x ? h('div.small', f.able
        ? `${c.name} a ${F.FORCED.days} jours pour garder le navire, et de quoi le faire : ${money(x.value)} à l'équipage. Vous seriez remboursé, sans retrouver votre vertu.`
        : `${c.name} a ${F.FORCED.days} jours pour garder le navire : ${money(x.value)} à l'équipage. Elle ne les a pas aujourd'hui.`) : null,
      x && bid.small ? h('div.small.warn-text', `Pour faire une offre, il faut aussi peser ${numMax1(TAKEOVER.size)} fois sa valeur nette : vous en êtes à ${numMax1(Math.max(0, sizeRatio(state, me, c)))} fois.`)
        : x && bid.noBuys ? h('div.small.warn-text', 'Il ne vous reste aucune tentative de rachat pour faire cette offre.') : null,
      over > 0 ? h('div.small.warn-text', `Ce navire vous ferait dépasser votre limite de ${pactRoom(me)} navires : les actionnaires prendraient ${pctOf(cutShare(over))} du bénéfice de chaque mois.`) : null,
      why && run?.by !== me.id ? h('div.small.warn-text', why) : null,
      fire(x ? `Lancer · ${money(x.price)}` : 'Lancer', !!x, () => askSale(app, c, k, x, f)),
    ]),
    h('div.small.muted.war-foot', `Un navire à la fois, ${fifth()} de sa flotte par an au plus, en valeur : il vous reste ${pctOf(left)}. Aucune défense ne couvre ce coup.`),
  ]);
}
async function askSale(app, c, k, x, f) {
  const { state } = app, me = state.companies[app.ui.activeCompany];
  const aid = aidOwed(state, x.ship);
  const ok = await confirmBox(`Forcer la vente du ${x.ship.name} ?`, h('div', [
    h('p', `Vous payez ${money(x.price)} et ${F.FORCED.virtue} points de vertu. ${c.name} touche ${money(x.half)}, l'équipage le reste.`),
    h('p', `À +${pctOf(TAKEOVER.offerMax)}, ses actionnaires vendraient : ${oddsText(f.now)} de chances aujourd'hui, ${oddsText(f.after)} après.`),
    h('p.small.muted', `Public : ${c.name} saura que c'est vous, et la presse en parlera. Elle peut garder le navire en payant ${money(x.value)} à l'équipage ; l'argent vous revient alors, pas la vertu.`),
    aid > 0 ? h('p.small.muted', `Construit avec l'aide de son pavillon : le revendre aujourd'hui vous ferait rendre ${money(aid)}.`) : null,
    justWarn(me),
  ]), `Payer · ${money(x.price)}`, { pay: true });
  if (!ok) return;
  const r = app.act(() => F.forceSale(state, me.id, c.id, x.ship.id), { sound: 'pay' });
  if (!r?.ok) return;
  k.ship = null; // la feuille reste sur ce coup, avec « En cours » et la date de la réponse
  toast(`${c.name} a jusqu'au ${date(r.move.until, true)} pour garder le ${r.move.shipName}.`, { timeout: 5000 });
}

// ---------- Votre navire est visé ----------
// L'avertissement d'avant (règle n° 1), sur la page 🚩 et dans les notifications : un acheteur aux faibles chances peut commencer par là.
export const forcedWarning = () => `Avec si peu de chances, l'acheteur peut d'abord forcer la vente d'un de vos navires, pour faire peur à vos actionnaires. Vous auriez ${F.FORCED.days} jours pour le garder, en payant sa valeur à l'équipage.`;
export async function saleDialog(app, id) {
  const { state } = app, m = F.saleToAnswer(state, id);
  if (!m) return;
  const me = state.companies[m.target], by = state.companies[m.by], poor = me.cash < m.value;
  const v = await dialog({
    title: `${by.name} force la vente du ${m.shipName}`, wide: true,
    body: h('div', [
      h('p', `${by.name} a payé ${money(m.price)}, ${F.FORCED.price} fois sa valeur, presque tout pour l'équipage. Sans réponse d'ici le ${date(m.until, true)}, le navire part avec son équipage dès qu'il est au port, cales vides.`),
      h('p', [h('b', 'Le garder'), ' : ', h('span', `payez sa valeur à l'équipage, ${money(m.value)}. ${by.name} est remboursé, sans retrouver sa vertu.`)]),
      h('p', [h('b', 'Le laisser partir'), ' : ', h('span', `vous touchez ${money(m.half)}, la moitié de sa valeur. Vos actionnaires prennent peur : +${F.forceForecast(state, m.by, m.target, m).pts} points de chances à sa prochaine offre de rachat, d'ici un an.`)]),
      poor ? h('p.warn-text', `Il faut ${money(m.value)} en caisse pour le garder ; vous avez ${money(me.cash)}. Un emprunt ou la vente d'un autre navire d'ici là peut suffire.`) : null,
    ]),
    buttons: [
      { label: `Laisser partir · ${money(m.half)}`, value: 'go', kind: 'ghost' },
      { label: 'Plus tard', value: null, kind: 'ghost' },
      poor ? null : { label: `Garder · ${money(m.value)}`, value: 'keep', kind: 'pay' },
    ].filter(Boolean),
  });
  if (v === 'keep') {
    const r = app.act(() => F.keepForced(state, id), { sound: 'pay' });
    if (r?.ok) toast(`Le ${m.shipName} reste à vous.`, { kind: 'money', timeout: 5000 });
  } else if (v === 'go') app.act(() => F.letForced(state, id));
}
