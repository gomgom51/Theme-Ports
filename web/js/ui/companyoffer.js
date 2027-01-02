// La fenêtre où l'on fait une offre de rachat (ouverte par « Faire une offre », ui/companylot.js) : la compagnie en image, le prix sur
// une étiquette qu'on tire le long du rail, votre pavillon qui monte à leur mât avec la chance qu'ils vendent, ses navires dessinés
// (un clic en revend un), votre compagnie après, et ce que l'essai coûte.
import * as TK from '../sim/takeover.js';
import { BLACKLIST, crossesLine } from '../sim/shadow.js';
import { h, dialog, money, date, dec, num, pct, pctOf, oddsText, payText, toast } from './dom.js';
import { ageYears } from '../sim/economy.js';
import { tr } from '../i18n.js';
import { SHIP_TYPES } from '../data/ships.js';
import { logoBadge } from './logos.js';
import { artForShip } from './shipart.js';
import { quayView } from './quays.js';
import { pactAfter } from './pact.js';

const D = 24;
// ---------- Ses navires : dessinés, gardés par défaut ; un clic revend l'un d'eux au courtier le jour même ----------
export function shipShelf(state, me, targetId, sell, onChange) {
  const pick = TK.buyoutFleet(state, me, targetId).ships;
  if (!pick.length) return null;
  const grid = h('div.deal-ships', pick.map(({ ship, price, lock }) => h('button.deal-ship', { type: 'button', disabled: !!lock, 'data-id': ship.id,
    title: [tr(SHIP_TYPES[ship.type].name), lock ? tr(`reste à vous : ${lock}`) : null].filter(Boolean).join('\n'),
    onclick: () => { if (sell.has(ship.id)) sell.delete(ship.id); else sell.add(ship.id); draw(); } }, [
    h('span.deal-ship-art', { html: artForShip(state, ship, { sky: false, slot: 'thumb' }) }),
    h('b.nm', { 'data-no-tr': '' }, ship.name), h('span.deal-ship-price', money(price)),
    h('span.deal-ship-age', `${dec(ageYears(state, ship), 0)} ans · état ${pct(ship.condition)}`),
  ])));
  const draw = () => { for (const el of grid.children) { const on = sell.has(Number(el.dataset.id)); el.classList.toggle('sold', on); el.setAttribute('aria-pressed', String(on)); } onChange(TK.buyoutFleet(state, me, targetId, [...sell])); };
  const all = (on) => { sell.clear(); if (on) for (const x of pick) if (!x.lock) sell.add(x.ship.id); draw(); };
  draw();
  return h('div.deal-fleet', [
    h('div.deal-fleet-head', [h('b', { title: 'Un navire revendu est repris par le courtier le jour du rachat, voyage en cours compris : sa cargaison de négoce vous est payée au prix d\'achat, son contrat en cours part avec lui sans pénalité.' }, 'Cliquez sur un navire pour le revendre'),
      h('button.chip', { type: 'button', onclick: () => all(false) }, 'Tout garder'), h('button.chip', { type: 'button', onclick: () => all(true) }, 'Tout vendre')]),
    grid]);
}
// ---------- Ce qui fait la chance du vote, au survol : chaque part en points, signée ----------
const PARTS = { offer: 'votre offre', rep: 'sa réputation', infamy: 'son infamie', buyerRep: 'votre réputation', buyerInfamy: 'votre infamie', worn: 'offres déjà refusées', barred: 'rachats barrés' };
const partsTip = (odds) => odds.parts.map((x) => [Math.round(x.v * 100), x.key]).filter(([n]) => n).map(([n, k]) => `${n > 0 ? '+' : '−'}${num(Math.abs(n))} ${tr(PARTS[k])}`).join('\n');
const heat = (p) => `color-mix(in oklab, ${p < 0.5 ? `#c98a1e ${Math.round(p * 200)}%, #b3382c` : `#2c8a57 ${Math.round(p * 200 - 100)}%, #c98a1e`})`;
const from = (a, b, bad) => [`${a}`, h('i', '→'), h('b', { class: bad ? 'warn-text' : null }, `${b}`)];

/** Votre compagnie après : x, ce qu'on prévoit (takeoverPreview) ; F, la flotte gardée (buyoutFleet), absente si elle est démantelée (gone) ;
 * y, ce que vous devrez, vos investisseurs remboursés, et votre limite de crédit (debtAfter). */
export const afterLine = (state, buyer, x, F, gone, y) => [
  F && h('span', ['flotte ', ...from(F.mine, F.after)]),
  F && F.overhead !== F.overheadNow && h('span', { title: 'Frais de grande flotte, par mois' }, ['frais par mois ', ...from(money(F.overheadNow), money(F.overhead), F.overhead > F.overheadNow)]),
  h('span', ['liquidités ', h('b', `+${money(Math.max(0, Math.round(x.cash + (F?.proceeds || 0) - (y.lent - y.left))))}`)]),
  h('span', { title: y.june == null ? null : `Votre limite si la promesse de juin est rompue : ${money(y.june)}.` }, ['dettes ', ...from(money(y.before), money(y.debt), y.debt > y.limit), h('span', `, limite ${money(y.limit)}`)]),
  gone ? null : h('span', ['🤝 ', ...from(Math.floor(buyer.confidence ?? 0), Math.floor(x.confidence))]), gone ? null : h('span', ['💚 ', ...from(Math.floor(buyer.virtue ?? 0), Math.floor(x.virtue))]),
  !gone && (x.infamy || 0) > (buyer.infamy || 0) + 0.5 && h('span', { title: 'Vous hériteriez aussi d\'une part de son infamie.' }, ['infamie ', ...from(Math.round(buyer.infamy || 0), Math.round(x.infamy), true)]),
  F && pactAfter(buyer, F.after),
].filter(Boolean);
export async function offerWindow(app, targetId, { ruleTip, dismantle, embargoWarning, cleared }) {
  const { state } = app, me = app.ui.activeCompany, buyer = state.companies[me], c = state.companies[targetId], T = TK.TAKEOVER;
  const chk = TK.canTakeover(state, me, targetId);
  if (!chk.ok) { toast(chk.why, { kind: 'warn' }); return; }
  const top = TK.maxOffer(state, me, targetId) ?? T.offerMin; // la plus haute offre que votre trésorerie nette paie
  let offer = Math.min(top, TK.offerOf(0.5)), fleet = null;
  const gone = TK.dismantled(c), at = (k) => (k - T.offerMin) / (T.offerMax - T.offerMin), oddsAt = (k) => TK.takeoverOdds(state, buyer, c, k);
  const cents = (k) => Math.round(k * 100), steps = Array.from({ length: 9 }, (_, i) => i / 8);
  while (offer < top && oddsAt(offer).p <= 0) offer = Math.min(top, TK.offerOf(offer + T.offerStep)); // l'étiquette part d'un prix qu'ils pourraient accepter
  const sell = new Set(TK.sellToFit(state, me, targetId, offer)); // les navires à vendre pour que vos investisseurs acceptent ce prix
  const quay = quayView(app, c, { key: 'deal' });
  const tag = h('div.lot-tag', h('div.lot-card')), vote = h('div.deal-vote', { tabindex: 0 }), after = h('div.deal-after'), warn = h('div'), go = h('button.btn.pay'), keep = h('div.warn-text');
  const range = h('input', { type: 'range', min: cents(T.offerMin), max: cents(T.offerMax), step: cents(T.offerStep), value: cents(offer), disabled: top <= T.offerMin, 'aria-label': 'Votre offre' });
  const rail = h('div.deal-rail', { style: { '--heat': `linear-gradient(90deg, ${steps.map((k) => heat(oddsAt(T.offerMin + k * (T.offerMax - T.offerMin)).p)).join(', ')})`, '--top': at(top) } }, [h('span.deal-track'), tag, range]);
  // Les deux bouts du rail ; un prix au-dessus de vos moyens reste visible, grisé, avec ce que vous avez.
  const end = (k) => h('span', { class: k > top ? 'shut' : null }, [h('b', money(TK.takeoverPrice(state, c, buyer, k))), h('small', k > top ? `vous avez ${money(chk.cash)}` : oddsText(oddsAt(k).p))]);
  // Ce qui dépend aussi des navires gardés : ce que vous devrez, et ce que vos investisseurs en disent.
  const drawAfter = () => {
    const x = TK.takeoverPreview(state, me, targetId, offer), now = TK.canTakeover(state, me, targetId, { offer, sell: gone ? null : [...sell] }), y = TK.debtAfter(state, me, targetId, { offer, sell: gone ? null : [...sell] }), p = oddsAt(offer).p;
    const own = Math.max(0, x.price + (now.embargo?.fine || 0) - y.lent), until = date(state.t + (c.human ? T.bidDays : T.voteDays) * D, true);
    after.replaceChildren(...afterLine(state, buyer, x, fleet, gone, y));
    warn.replaceChildren(...[now.embargo ? embargoWarning(state, now.embargo, buyer) : null,
      y.left > 0 && !now.over && y.june != null && y.debt > y.june ? h('div.warn-text', `Promesse de juin rompue, votre limite tomberait à ${money(y.june)} : au-dessus, un concurrent pourrait vous briser.`) : null].filter(Boolean));
    go.disabled = !now.ok;
    keep.textContent = tr(p <= 0 && now.ok ? 'À cette offre, ils refuseront à coup sûr.' : now.over ? `Vos investisseurs refusent : vous devriez ${money(y.debt)}, pour une limite de ${money(y.limit)}. Vendez plus de ses navires, ou offrez moins.`
      : own > 0 ? `Vote le ${until} : gardez ${money(own)} et votre taille jusque-là.` : `Vote le ${until} : gardez votre taille jusque-là.`);
  };
  const draw = () => {
    const x = TK.takeoverPreview(state, me, targetId, offer), odds = oddsAt(offer);
    rail.style.setProperty('--k', at(offer)); quay.scene.climb = { c: buyer, p: odds.p }; quay.moved();
    tag.firstChild.replaceChildren(h('b', money(x.price))); range.title = [tr(`sa valeur nette + ${pctOf(offer)}`), TK.chestOf(buyer) > 0 ? tr(`Votre trésor de guerre (${money(TK.chestOf(buyer))}) paie d'abord, votre caisse ensuite.`) : null,
      buyer.investors ? tr(`Vos investisseurs paient ce qui vous manque, jusqu'à ${money(TK.investorsOf(buyer))}.`) : null].filter(Boolean).join('\n');
    vote.replaceChildren(h('span', 'Chances qu\'ils vendent'), h('b', { style: { color: heat(odds.p) } }, oddsText(odds.p))); vote.title = `${partsTip(odds)}\n\n${tr(ruleTip)}`;
    go.replaceChildren(...payText(`Faire l'offre · ${money(x.fee)}`));
    drawAfter();
  };
  range.oninput = () => { offer = Math.min(top, TK.offerOf(Number(range.value) / 100)); range.value = cents(offer); draw(); };
  const shelf = gone ? dismantle(state, c) : shipShelf(state, me, targetId, sell, (f) => { fleet = f; drawAfter(); });
  const pv = TK.takeoverPreview(state, me, targetId, offer);
  draw();
  const ok = await dialog({ title: null, cls: 'deal-box', wide: true, buttons: [], body: (close) => {
    go.onclick = () => close(true);
    return h('div.deal', { style: { '--co': c.color } }, [
      h('div.lot-view.deal-view', [quay.cv]),
      h('h2.lot-plate', [h('span.badge-wrap', { html: logoBadge(c.logo, c.color, 30) }), h('b', `Racheter ${c.name} ?`)]),
      h('div.deal-offer', [h('div.deal-rail-box', [h('div.deal-ends', [end(T.offerMin), end(T.offerMax)]), rail]), vote]),
      cleared,
      shelf,
      h('div.deal-title', 'Après le rachat'), after,
      !gone && crossesLine(buyer, pv.infamy - (buyer.infamy || 0)) ? h('p.warn-text', `⛔ Son infamie porterait la vôtre à ${Math.round(pv.infamy + (buyer.secretInfamy || 0))} : à ${BLACKLIST.infamy}, votre compagnie entrerait sur la liste noire internationale, pour toujours.`) : null,
      warn,
      h('div.deal-foot', [h('div.grow', [keep, h('div', `Qu'ils vendent ou non, vous perdez ${money(pv.fee)} et une tentative. S'ils refusent : ${Math.round(T.waitDays / 30)} mois d'attente, puis ${num(T.odds.worn * 100)} points de plus.`), c.human ? h('div.warn-text', 'Un joueur la dirige : il peut demander six mois à ses actionnaires.') : null]),
        h('button.btn.ghost', { onclick: () => close(false) }, 'Annuler'), go]),
    ]);
  } });
  if (!ok) return;
  const r = app.act(() => TK.makeBid(state, me, targetId, state.queuedNotes ??= [], { sell: [...sell], offer }), { sound: 'pay' });
  if (r?.ok) toast(`Offre déposée : les actionnaires de ${c.name} voteront le ${date(r.bid.until, true)} (${oddsText(r.p)} de chances qu'ils vendent).`, { kind: 'money', timeout: 8000 });
}
