// Bureau → Argent : le prêt de la banque, une seule barre pour emprunter et rembourser (choix du propriétaire, 2026-12-29, à la place des deux
// rangées de touches et des tuiles « Dette bancaire » et « Taux d'intérêt »). On tire la poignée : à gauche on rembourse, à droite on emprunte ;
// le prêt, les intérêts du mois, la caisse et ce qui reste à emprunter suivent. En bas, le prêt qui se rembourse tout seul (sim/loan.js).
import * as act from '../sim/actions.js';
import { BANK, bookTotal, cargoLoans, creditLimit, creditRoom, creditShare, heavyDebt, interestRate, loanRate } from '../sim/core.js';
import { creditBonus, loanCut, PERKS } from '../sim/perks.js';
import { LOAN, monthCosts, promisedCash, setAutoRepay, spareCash } from '../sim/loan.js';
import { h, money, num, num1, pctOf, tips } from './dom.js';
import { signText } from './signature.js';

const STEPS = [1e5, 5e5, 1e6, 5e6, 1e7, 5e7], STOPS = 400; // la poignée avance par sommes rondes : la plus petite qui tient en STOPS crans
const MAGNET = 0.012; // part de la barre : autour de la dette d'aujourd'hui, la poignée y revient (rien à signer)

// Les dettes où la poignée s'arrête : celle d'aujourd'hui, des sommes rondes de part et d'autre, et les deux bouts (ce que la caisse peut
// rendre, ce que la banque prête encore).
function stopsOf(debt, lo, hi) {
  const step = STEPS.find((s) => (hi - lo) / s <= STOPS) || STEPS[STEPS.length - 1], out = new Set([lo, debt, hi]);
  for (let v = debt - step; v > lo; v -= step) out.add(v);
  for (let v = debt + step; v < hi; v += step) out.add(v);
  return [...out].sort((a, b) => a - b);
}

// Quand la dette serait remboursée au rythme du mois dernier (au survol du prêt).
function repayPace(c) {
  const profit = bookTotal(c.lastMonth), months = profit > 0 ? Math.ceil(c.debt / profit) : null;
  return months == null ? 'Au rythme du mois dernier, vos bénéfices ne suffisent pas encore à le rembourser.'
    : months > 120 ? `Au rythme du mois dernier (${money(profit)} de bénéfice), il faudrait plus de dix ans pour le rembourser.`
      : `Au rythme du mois dernier (${money(profit)} de bénéfice), il serait remboursé en ${months} mois environ.`;
}
// D'où vient la part de la flotte que prête la banque (sim/core.js creditShare).
const lenderOf = (c) => (c.blacklisted ? 'la banque de l\'ombre de la liste noire, qui ignore le pacte des actionnaires' : c.lender ? 'le prêteur de l\'ombre, qui ignore le pacte des actionnaires'
  : c.pact?.bank != null ? 'votre pacte des actionnaires (Bureau → Actionnaires)' : 'la règle d\'avant le pacte, jusqu\'à la réunion de fin juin');

export function loanBox(app, c) {
  const { state } = app, limit = creditLimit(state, c), loans = cargoLoans(state, c.id), room = Math.floor(creditRoom(state, c) / LOAN.step) * LOAN.step;
  const base = interestRate(c), dear = base + BANK.dear, from = limit * BANK.near, top = Math.max(limit, c.debt + loans, 1);
  const stops = stopsOf(c.debt, Math.max(0, c.debt - Math.max(0, c.cash)), c.debt + room), now = stops.indexOf(c.debt);
  const nearest = (v) => stops.reduce((best, s, i) => (Math.abs(s - v) < Math.abs(stops[best] - v) ? i : best), 0);
  const at = (v) => `${Math.max(0, Math.min(100, (v / top) * 100)).toFixed(2)}%`;
  const shift = (old, text, cls = '') => [old ? h('span.muted', `${old} → `) : null, h('b', { class: cls }, text)];

  // Ce qui suit la poignée. Les textes de la barre ne changent pas : elle glisse sous la souris.
  const input = h('input', { type: 'range', min: 0, max: stops.length - 1, step: 1, value: nearest(app.form.loanWant ?? c.debt), 'aria-label': 'Montant du prêt' });
  const owed = h('i.owed'), move = h('i.move'), knob = h('b.loan-knob'), was = h('i.loan-was', { style: { left: at(loans + c.debt) } });
  const bar = h('div.loan-bar', [h('div.loan-track', h('div.loan-in', [
    loans >= 1000 ? h('i.cargo', { style: { width: at(loans) } }) : null, owed, move,
    h('i.dear', { style: { left: at(from), width: at(top - from) } }, h('span', `${num1(dear * 100)} %`)),
  ])), was, knob, input]);
  const sum = h('span.loan-owed', { title: c.debt ? repayPace(c) : null }), rate = h('span.loan-rate', { title: tips(['Prêt « intérêts seuls » : le capital est remboursable quand vous voulez.',
    `Au-delà de ${pctOf(BANK.near)} du plafond, prêts sur cargaison compris, tout le prêt coûte ${num(BANK.dear * 100)} points de plus par an (la partie orange).`,
    loanCut(c) ? `⚖️ Haut fait « Le Juste » : ${num(PERKS.loan * 100)} points de moins sur votre taux, compris.` : null]) });
  const left = h('b'), foot = h('div.loan-foot');

  const back = now > 0, more = now < stops.length - 1; // ce que la caisse et la banque permettent aujourd'hui
  const hint = back && more ? '◂ rembourser · emprunter ▸' : more ? 'emprunter ▸' : back ? '◂ rembourser' : c.debt ? 'Ni crédit libre, ni trésorerie pour rembourser.' : 'Aucun crédit libre.';

  const paint = () => {
    const d = stops[+input.value], diff = Math.round(d - c.debt), heavy = d > 0 && heavyDebt(state, c, d), low = Math.min(d, c.debt);
    const nowRate = loanRate(state, c), newRate = loanRate(state, c, d), month = (v, r) => money((v * r) / 12);
    bar.className = `loan-bar${heavy ? ' near' : ''}${diff < 0 ? ' back' : diff > 0 ? ' more' : ''}`;
    Object.assign(owed.style, { left: at(loans), width: at(low) });
    Object.assign(move.style, { left: at(loans + low), width: at(Math.abs(diff)) });
    knob.style.left = at(loans + d);
    input.setAttribute('aria-valuetext', money(d));
    sum.replaceChildren(...shift(diff ? money(c.debt) : null, money(d)).filter(Boolean));
    rate.replaceChildren(h('b', { class: heavy ? 'warn' : '' }, `${num1(newRate * 100)} %/an`), ' · ', ...shift(diff ? month(c.debt, nowRate) : null, `${month(d, newRate)} par mois`, heavy ? 'warn' : diff < 0 ? 'pos' : '').filter(Boolean));
    left.textContent = money(Math.max(0, room - diff));
    foot.replaceChildren(
      h('span.loan-cash', [h('span', 'Trésorerie'), ' ', ...shift(diff ? money(c.cash) : null, money(c.cash + diff), c.cash + diff < 0 ? 'neg' : '')]),
      diff ? h('button.btn', { class: diff > 0 ? 'sign' : 'primary', onclick: () => { app.form.loanWant = null; app.act(() => (diff > 0 ? act.borrow(state, c.id, diff) : act.repay(state, c.id, -diff))); } },
        diff > 0 ? signText(`Emprunter ${money(diff)}`) : `Rembourser ${money(-diff)}`)
        : h('span.muted.loan-hint', hint));
  };
  input.addEventListener('input', () => { app.form.loanWant = +input.value === now ? null : stops[+input.value]; paint(); });
  // On attrape la barre n'importe où : la poignée vient sous la souris, et s'arrête sur la dette d'aujourd'hui quand elle passe tout près.
  const steer = (e) => {
    const r = bar.getBoundingClientRect(), v = ((e.clientX - r.left) / r.width) * top - loans, to = Math.abs(v - c.debt) < top * MAGNET ? now : nearest(v);
    if (to !== +input.value) { input.value = to; input.dispatchEvent(new Event('input', { bubbles: true })); }
  };
  bar.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); bar.setPointerCapture(e.pointerId); input.focus({ preventScroll: true }); steer(e); });
  bar.addEventListener('pointermove', (e) => { if (bar.hasPointerCapture(e.pointerId)) steer(e); });
  paint();

  return h('div.loan-box', [
    h('div.loan-head', [
      h('span.loan-title', 'Prêt bancaire'), sum,
      loans >= 1000 ? h('span.muted', { title: 'Un seul plafond pour la banque et les prêts sur cargaison : ce que vous devez sur des marchandises ne s\'emprunte plus pour un navire, et l\'inverse.' }, `+ ${money(loans)} sur cargaisons`) : null,
      rate,
      h('span.loan-left', { title: tips([`La banque prête jusqu'à ${pctOf(creditShare(state, c))} de la valeur de votre flotte (${lenderOf(c)}), plus une part selon votre confiance.`,
        creditBonus(c) ? `✨ Haut fait « Sans tache » : la banque vous prête ${pctOf(PERKS.credit)} de votre flotte en plus, compris dans ce crédit.` : null]) }, [left, ' ', h('span', `libres sur ${money(limit)}`)]),
    ]),
    bar, foot, c.debt >= 1000 || c.autoRepay ? autoRow(app, c) : null,
  ]);
}

// Le prêt qui se rembourse tout seul : l'interrupteur (éteint tant que le joueur ne l'allume pas), et les mois de frais que garde la caisse.
function autoRow(app, c) {
  const { state } = app, on = !!c.autoRepay, months = c.autoRepay || LOAN.months[0], set = (n) => () => app.act(() => setAutoRepay(c, n)), promised = promisedCash(state, c);
  return h('div.loan-auto', { class: on ? 'on' : '', title: tips(['Le 1er du mois, après l\'impôt, la trésorerie au-delà de cette somme rembourse le prêt.',
    `Un mois de frais : ${money(monthCosts(c))}, d'après le mois dernier.`,
    promised ? `L'argent promis aux actionnaires pour la réunion de juin (${money(promised)}) reste aussi en caisse.` : null,
    `Avec la trésorerie d'aujourd'hui, ${money(spareCash(state, c, months))} partiraient à la banque.`]) }, [
    h('button.loan-lamp', { 'aria-pressed': String(on), onclick: set(on ? 0 : months) }, [h('i'), h('span', 'Se rembourse tout seul le 1er')]),
    h('span.loan-keep', [h('span.muted', 'garder en caisse'),
      h('div.seg', LOAN.months.map((n) => h('button', { class: on && n === months ? 'active' : '', onclick: set(n) }, n === 1 ? '1 mois de frais' : `${n} mois`))),
      h('b', money(months * monthCosts(c))), promised ? h('span.muted', `+ ${money(promised)} promis aux actionnaires`) : null]),
  ]);
}
