// L'ardoise de la page Marchés (choix du propriétaire, 2027-01-01) : où acheter OU où vendre une marchandise, un côté à la fois
// (« I would rather go with a toggle for sell and buy than displaying both »), le meilleur prix d'abord, les ports sous embargo
// à part ; à côté, le cours mondial à la craie sur un an. Les mêmes prix vont sur la carte (ui/mapprices.js), de la même couleur.
import * as eco from '../sim/economy.js';
import { portName } from '../sim/core.js';
import { iceOpen } from '../sim/ice.js';
import { seesTrends } from '../sim/perks.js';
import { isEmbargoed } from '../sim/shady.js';
import { feedsGranary } from '../sim/trident/grainprice.js';
import { FUTURE_ROUTES, GOODS } from '../data/goods.js';
import { PORT_IDS, PORTS } from '../data/ports.js';
import { h, num, num1, tonnes } from './dom.js';
import { flagEl } from './flags.js';
import { marketTrendTag } from './intel.js';
import { EMBARGO_TAG } from './panel-ship-kit.js';
import { searchText } from './portfilters.js';
import { fixedGrain } from './summerkit.js';

// Ports montrés avant « Tous les ports » ; flat : en dessous de cet écart au milieu de la courbe, un cours calme reste plat.
const SLATE = { open: 5, embargo: 3, flat: 0.12 };
const DAY = 24, MONTH = 28 * DAY; // un mois de relevés : quatre semaines (sim/game.js recordHistory)
const unit = (v) => `${num(v)} $`; // 10 198 $ et non 10 k$ : ici, l'écart entre deux ports compte

// Ce qu'un port demande (buy) ou paie (sell). Le grenier vide du Trident paie un prix fixe, écrit à sa façon.
const priceOf = (state, p, g, side) => (side === 'buy' ? eco.buyPrice(state, p, g) : eco.sellPrice(state, p, g));
export const priceText = (state, p, g, side) => (side === 'sell' && fixedGrain(state, p, g, 'span')) || `${unit(priceOf(state, p, g, side))}/t`;

// Les ports d'un côté : les moins chers où acheter, les plus chers où vendre. Ceux sous embargo passent après, à part : pour les
// machines, les huit meilleurs prix de vente y sont, ils prendraient toute la liste. best : montré sans demander « Tous les ports ».
export function sideList(state, g, side) {
  const buying = side === 'buy', ids = PORT_IDS.filter((p) => (buying ? eco.exportsGood(p, g) : PORTS[p].imp[g] > 0));
  const rows = ids.map((p) => ({ p, side, emb: isEmbargoed(p), ice: !!PORTS[p].ice && !iceOpen(state, p),
    fixed: !buying && feedsGranary(state, p, g), // le grenier vide : un prix fixe n'est pas un cours, il passe en dernier
    v: priceOf(state, p, g, side) }));
  rows.sort((a, b) => a.emb - b.emb || a.fixed - b.fixed || (buying ? a.v - b.v : b.v - a.v));
  const shown = { true: 0, false: 0 };
  for (const r of rows) r.best = !r.fixed && shown[r.emb]++ < (r.emb ? SLATE.embargo : SLATE.open);
  return rows;
}

// Pour la carte (map.setMatchPorts) : les ports montrés, et leurs prix.
export function slatePorts(g, side, rows) {
  const list = rows.filter((r) => r.best).map((r, i) => ({ to: r.p, side, emb: r.emb, ice: r.ice, top: !i, sum: unit(r.v) }));
  return Object.assign(list.map((o) => o.to), { prices: { id: `${g}|${side}`, list } });
}

// L'interrupteur Acheter | Vendre, le même sur toutes les ardoises ; et un côté de l'ardoise : lui, ses ports, puis ceux sous embargo.
export const sideToggle = (side, pick) => h('div.seg.mk-toggle', [['buy', 'Acheter'], ['sell', 'Vendre']].map(([k, label]) => h('button', {
  type: 'button', class: k === side ? 'active' : '', 'aria-pressed': k === side ? 'true' : 'false', onclick: () => pick(k) }, label)));
export function priceSide(side, pick, rows, line) {
  const free = rows.filter((r) => !r.emb), barred = rows.filter((r) => r.emb);
  return h('div.mk-side', { class: side }, [sideToggle(side, pick), ...free.map(line), barred.length ? h('div.mk-emb', [EMBARGO_TAG()]) : null, ...barred.map(line)]);
}

// more, search : le bouton « Tous les ports » et la recherche, posés au-dessus de l'ardoise (ui/panel-markets.js).
export function slate(app, g, side, rows, more, search) {
  const { state } = app, cid = app.company()?.id, trends = side === 'sell' && seesTrends(state, cid);
  const point = (p) => { if (app.map.prices) app.map.prices.on = p; }; // la ligne sous le pointeur : son étiquette grandit sur la carte
  const hover = `On ne peut acheter que dans les ports exportateurs. Vendre en masse fait baisser le prix local, acheter beaucoup le fait monter : la trace s'efface peu à peu, la moitié en ${Math.round(eco.TRADE_MARK.days * Math.LN2)} jours environ.`;
  const row = (r) => h('button.mk-row', { type: 'button', 'data-search': searchText(r.p), 'data-no-city': '', class: r.best ? '' : 'mk-far',
    onclick: () => app.focusPort(r.p), onmouseenter: () => point(r.p), onmouseleave: () => point(null) }, [
    flagEl(PORTS[r.p].flag),
    h('span.mk-name', [h('span', portName(r.p)), r.ice ? h('span.tag.warn', '❄ glaces') : null]),
    side === 'buy' ? h('span.mk-stock', tonnes(eco.availableStock(state, r.p, g))) : trends ? marketTrendTag(state, cid, r.p, g) : null,
    h('b.mk-price', { title: hover }, priceText(state, r.p, g, side))]);
  const pick = (k) => { app.form.marketSide = k; app.refresh(); };
  const box = h('div.mk-slate', [h('div.mk-halves', [
    priceSide(side, pick, rows, row),
    worldPrice(state, g)])]);
  const cut = () => {
    const all = !!app.form.allMarket, typed = !!search.input.value.trim();
    box.classList.toggle('mk-short', !all && !typed);
    more.hidden = typed || rows.every((r) => r.best);
    more.textContent = all ? 'Seulement les meilleurs prix' : `Tous les ports (${rows.length})`;
  };
  more.onclick = () => { app.form.allMarket = !app.form.allMarket; cut(); };
  search.input.addEventListener('input', cut);
  cut();
  return box;
}

// Une marchandise d'avenir : ni achat ni vente, qui l'envoie et qui la reçoit (FUTURE_ROUTES).
export function futureSlate(app, g) {
  const R = FUTURE_ROUTES[g] || { exp: {}, imp: {} };
  const row = (p) => h('button.mk-row', { type: 'button', 'data-no-city': '', onclick: () => app.focusPort(p) },
    [flagEl(PORTS[p].flag), h('span.mk-name', [h('span', portName(p)), isEmbargoed(p) ? EMBARGO_TAG() : null])]);
  const half = (title, from) => h('div.mk-side', [h('h3', title), ...Object.keys(from).filter((p) => PORTS[p]).sort((a, b) => isEmbargoed(a) - isEmbargoed(b)).map(row)]);
  return h('div.mk-slate', [h('div.mk-halves', [half('Exporte', R.exp), half('Importe', R.imp)])]);
}

// Le cours mondial : sa courbe (un relevé par semaine, state.goodsHistory, puis aujourd'hui) et ce qu'il a fait en un mois. Le passé
// seulement : où il va reste l'avantage du record « Tout ce qui flotte » (▲ ▼ sur chaque ligne) et de l'appel à Max Mako.
function worldPrice(state, g) {
  const base = GOODS[g].price, now = base * state.market.world[g];
  const pts = [...state.goodsHistory.filter((e) => e.world[g] && e.t < state.t).map((e) => [e.t, base * e.world[g]]), [state.t, now]];
  const days = Math.round((state.t - pts[0][0]) / DAY), ago = pts.findLast(([t]) => t <= state.t - MONTH), pct = ago && (now / ago[1] - 1) * 100;
  return h('div.mk-world', [
    h('div.mk-line', [h('span', 'Cours mondial'), h('b', `${unit(now)}/t`)]),
    ...(days < 7 ? [h('p.mk-wait', 'La courbe commence cette semaine.')] : [chalkCurve(pts),
      h('div.mk-line', [h('small', days < 60 ? `${days} jours` : `${Math.round(days / 30.4)} mois`),
        ago ? h('span.mk-pct', `${pct > 0 ? '▲' : '▼'} ${num1(Math.abs(pct))} % sur un mois`) : null])])]);
}
function chalkCurve(pts) {
  const W = 340, H = 128, edge = 12, vs = pts.map((p) => p[1]), lo = Math.min(...vs), hi = Math.max(...vs), mid = (lo + hi) / 2;
  const half = Math.max((hi - lo) / 2, mid * SLATE.flat), t0 = pts[0][0], span = pts.at(-1)[0] - t0;
  const xy = pts.map(([t, v]) => [(4 + ((W - 14) * (t - t0)) / span).toFixed(1), (H / 2 - ((H / 2 - edge) * (v - mid)) / half).toFixed(1)]);
  const d = `M${xy.map((p) => p.join(' ')).join('L')}`, [x, y] = xy.at(-1);
  return h('div.mk-curve', { html: `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}"/><path d="${d}" class="dust" transform="translate(0.8 1.1)"/><circle cx="${x}" cy="${y}" r="5.5"/></svg>` });
}
