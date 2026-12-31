// Bilan du négoce (choix du propriétaire, 2026-12-02) : vendre une cargaison de négoce ouvre une fenêtre bâtie
// comme l'encaissement d'un contrat (ui/payment.js). Les lignes arrivent l'une après l'autre (prix d'achat, cours
// visé au départ, cours du port visé aujourd'hui si l'on vend ailleurs, prix obtenu ici), puis un cachet rond tombe
// avec le verdict (sim/trade.js tradeVerdict : cinq crans, du nez bouché au flair de génie). Le son de la caisse
// vient avec « Vendre » dans la fenêtre, plus avec le bouton de la carte. ☰ → Scènes « en un clic » : la vente
// directe d'avant (confirmation seulement à perte).
import { GOODS } from '../data/goods.js';
import { portName } from '../sim/core.js';
import { VERDICT } from '../sim/trade.js';
import { h, money, tonnes, pct, dialog } from './dom.js';
import { gradeEl, gradeSVG } from './grade.js';
import { artForShip } from './shipart.js';
import { gangCutLine } from './mafia.js';
import { respectLine } from './lowrespect.js';
import { KEYS, readFlag, writeFlag } from './storage.js';

export const saleReceiptOn = () => readFlag(KEYS.saleReceipt, true);
export const setSaleReceiptOn = (on) => writeFlag(KEYS.saleReceipt, on);

// Couleur d'un cran : vert au-dessus du cours visé, rouge en dessous, encre neutre « comme prévu ».
const toneOf = (step) => (step >= 4 ? 'good' : step <= 2 ? 'bad' : 'even');
// Le verdict en petit (derniers voyages) : les barres de l'échelle du jeu, le mot au survol.
export const verdictBars = (step) => gradeEl(step, { cls: toneOf(step), title: VERDICT.names[step - 1] });

// Écart à un cours de référence, en flèche et en pour cent (« stable » sous un demi-point).
function moveTag(r) {
  if (Math.abs(r) < 0.005) return h('span.move.muted', 'stable');
  return h('span.move', { class: r > 0 ? 'pos' : 'neg' }, `${r > 0 ? '▲ +' : '▼ −'}${pct(Math.abs(r) * 100)}`);
}

// La somme écrite sur les boutons « Vendre » d'une cargaison : ce qui entre en caisse (sim/actions.js quoteSale, received). Le
// bénéfice se lit juste à côté (choix du propriétaire 2026-12-27 : « the button should focus on the value getting in »).
export const receivedTip = (q) => (q.loan ? 'Ce qui entre en caisse, manutention et prêt déduits.' : 'Ce qui entre en caisse, manutention déduite.');
const receivedLabel = (q) => (q.received < 0 ? 'Vous payez, prêt remboursé' : q.loan ? 'Vous recevez, prêt remboursé' : 'Vous recevez');

// Vendu au grenier vide (sim/trident/grainprice.js) : le « résultat » d'une vente ne compte pas le voyage, déjà payé ; ici il ne fait que le rendre.
export const grainPaid = (q) => (q.profit > 0 ? `Prix fixe du grenier : ces ${money(q.profit)} couvrent le voyage, déjà payé. Rien de plus.` : 'Prix fixe : il couvre l\'achat et le voyage, rien de plus.');

// Pourquoi ce verdict, en une phrase : le cours du port visé pendant le voyage, ou le port choisi à la place.
function whyLine(v, here, q) {
  const days = Math.max(1, Math.round(v.days));
  if (q.fixed) return ['🔱 ', h('span', grainPaid(q))];
  if (v.fixed) return '📣 Toute la cargaison au prix promis de l\'appel d\'offres : aucun pari, pas de verdict.';
  if (v.elsewhere) {
    const r = v.unit / v.aimNow - 1;
    if (Math.abs(r) < 0.005) return `${portName(v.aim.port)} paie autant aujourd'hui : vendre ici ou là-bas revenait au même.`;
    return r > 0
      ? `Vendu à ${portName(here)} plutôt qu'à ${portName(v.aim.port)}, qui paie ${pct(r * 100)} de moins aujourd'hui : bien vu.`
      : `Vendu à ${portName(here)} plutôt qu'à ${portName(v.aim.port)}, qui paie ${pct(-r * 100)} de plus aujourd'hui : dommage.`;
  }
  if (Math.abs(v.ratio) < 0.005) return `Le cours de ${portName(here)} n'a presque pas bougé pendant vos ${days} jours de mer.`;
  return v.ratio > 0
    ? `Le cours de ${portName(here)} a monté de ${pct(v.ratio * 100)} pendant vos ${days} jours de mer.`
    : `Le cours de ${portName(here)} a baissé de ${pct(-v.ratio * 100)} pendant vos ${days} jours de mer.`;
}

// La fenêtre : rend true si le joueur vend (la vente elle-même est faite par l'appelant, avec le son de la caisse).
export async function saleReceipt(app, ship, q, v) {
  const { state } = app;
  const c = ship.cargo, G = GOODS[c.good];
  const here = ship.port;
  const at = (i) => ({ animationDelay: `${0.15 + i * 0.45}s` });
  const lines = [
    [`Acheté à ${portName(c.boughtAt)}`, `${money(c.cost / c.qty)}/t`, ''],
    [`Visé au départ, à ${portName(v.aim.port)}`, `${money(v.aim.unit)}/t`, ''],
    v.elsewhere ? [`${portName(v.aim.port)} aujourd'hui`, `${money(v.aimNow)}/t`, v.fixed ? '' : v.aimNow >= v.aim.unit ? 'good-event' : 'bad-event', moveTag(v.aimNow / v.aim.unit - 1)] : null,
    [`Vente à ${portName(here)}`, `${money(v.unit)}/t`, v.fixed ? '' : v.ratio >= 0 ? 'good-event' : 'bad-event', v.fixed ? null : moveTag(v.ratio)],
  ].filter(Boolean);
  const tone = v.fixed ? 'even' : toneOf(v.step);
  const body = h('div.sale-receipt', [
    h('div.pay-ship', [
      h('span.pay-ship-art', { html: artForShip(state, ship, { sky: false, slot: 'thumb' }) }),
      h('div', [h('div.pay-ship-name', { 'data-no-tr': '' }, ship.name), h('div.pay-ship-sub', `à quai à ${portName(here)}`)]),
    ]),
    h('p', [h('b', `${G.icon} ${tonnes(c.qty)} de ${G.name.toLowerCase()}`), ` achetées à ${portName(c.boughtAt)}, ${Math.max(1, Math.round(v.days))} jours de mer.`]),
    h('div.pay-lines', lines.map(([label, amount, cls, tag], i) => h('div.pay-line', { class: cls, style: at(i) }, [h('span', tag ? [h('span', label), ' ', tag] : label), h('b', amount)]))),
    q.tender && !v.fixed ? h('p.small.muted', `📣 ${tonnes(q.tender.qty)} payées au prix promis de l'appel d'offres, le reste au cours.`) : null,
    c.damage > 0.005 ? h('p.small.muted', `${pct(c.damage * 100)} de la cargaison est perdue ou avariée : elle se vendra d'autant moins.`) : null,
    q.loan ? h('p.small.muted', `Prêt de ${portName(q.loan.lender)} remboursé sur la vente : ${money(q.loan.interest + q.loan.short + q.loan.fee)} d'intérêts et de frais.`) : null,
    q.cut ? respectLine(state.companies[ship.owner], c.boughtAt, here, { lost: q.lost, counted: false }) : null, // mauvaise réputation (sim/lowrespect.js)
    gangCutLine(state, ship, q), // la part du gang de la ville (sim/mafia.js PARTNER)
    h('div.pay-line', { style: at(lines.length) }, [h('span', receivedLabel(q)), h('b', money(Math.abs(q.received)))]),
    h('div.pay-total', { style: { animation: 'pay-in .35s ease-out both', ...at(lines.length) } }, [h('span', 'Résultat'), h('span', { class: q.profit >= 0 ? 'pos' : 'neg' }, money(q.profit, true))]),
    h('p.receipt-why', { style: { animation: 'pay-in .35s ease-out both', ...at(lines.length + 1) } }, whyLine(v, here, q)),
    // Le cachet : encre marine, les barres de l'échelle du jeu en couleur (vert, rouge, ou encre « comme prévu »).
    h('span.verdict-seal', { class: tone, style: { '--seal-at': `${0.15 + (lines.length + 1) * 0.45}s` } }, v.fixed
      ? [h('span.seal-icon', q.fixed ? '🔱' : '📣'), h('span', q.fixed ? 'Prix fixe' : 'Prix promis')]
      : [h('span', { html: gradeSVG(v.step, 5) }), h('span', VERDICT.names[v.step - 1])]),
  ]);
  const choice = await dialog({
    title: 'Bilan du négoce', body, shake: false,
    buttons: [{ label: 'Plus tard', value: null, kind: 'ghost' }, { label: `Vendre · ${money(q.received)}`, value: 'sell', kind: q.profit >= 0 ? 'primary' : 'danger', attrs: { title: receivedTip(q) } }],
  });
  return choice === 'sell';
}
