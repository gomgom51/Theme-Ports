// Panneau Marchés : les indices du fret, et chaque marchandise (prix, tendance, où l'acheter et la vendre).
import * as eco from '../sim/economy.js';
import { portName } from '../sim/core.js';
import { seesTrends } from '../sim/perks.js';
import { goodGen } from '../sim/tech.js';
import { yearOf } from '../sim/util.js';
import { FUTURE_ROUTES, GOODS, HOLDS, MARKET_GOODS } from '../data/goods.js';
import { PORT_IDS, PORTS } from '../data/ports.js';
import { tr } from '../i18n.js';
import { fold, h, lineChart, money, num, num1, searchBox, tips, tonnes } from './dom.js';
import { marketTrendTag } from './intel.js';
import { stat } from './panel-kit.js';
import { searchText } from './portsearch.js';
import { fixedGrain } from './summerkit.js';

// ---------- Marchés ----------
// Une page (choix du propriétaire, 2026-12-22) : les marchandises, et repliés dessous le fret, le fuel et le prix des navires.
export function marketsPanel(app) {
  return { title: 'Marchés', body: h('div', [goodsTab(app), fold('courbes-marche', h('span.market-charts', 'Fret, carburant et prix des navires : chiffres et courbes'), () => indicesTab(app))]) };
}

function trendOf(history, pick) {
  if (!history || history.length < 5) return null;
  const now = pick(history[history.length - 1]), before = pick(history[Math.max(0, history.length - 5)]);
  return (now / before - 1) * 100;
}
// Le taux de fret des cales d'un navire à vendre (100 = normal), et où il va depuis un mois : ce que paieraient ses contrats.
export function freightLine(state, T) {
  const at = (k) => num((state.market.freight[k] / 1.3) * 100), k = T.holds[0], v = trendOf(state.marketHistory, (x) => x.freight[k]);
  const way = v == null || Math.abs(v) < 2 ? null : v > 0 ? h('span.up', '▲ en hausse') : h('span.down', '▼ en baisse');
  return h('div.card-freight', { title: tips(['Taux de fret, 100 = normal : plus il est haut, plus les contrats de ces cales paient.', ...T.holds.map((x) => `${tr(HOLDS[x])} : ${at(x)}`)]) },
    [h('span', 'Taux de fret'), ' · ', h('span', HOLDS[k]), ' ', h('b', at(k)), way ? ' ' : null, way]);
}
function trendTag(v) {
  if (v == null) return null;
  return h('span', { class: v > 0.5 ? 'up' : v < -0.5 ? 'down' : 'muted' }, `${v > 0 ? '▲' : v < 0 ? '▼' : '■'} ${num1(Math.abs(v))} % sur un mois`);
}

function indicesTab(app) {
  const { state } = app;
  const m = state.market;
  const hist = state.marketHistory || [];
  const box = h('div');
  box.append(h('div.ship-stats', [
    stat('Carburant marin', `${num(eco.worldFuelPrice(state))} $/t`, trendTag(trendOf(hist, (x) => x.fuel))),
    stat('Navires (occasion)', num(m.shipIndex * 100), trendTag(trendOf(hist, (x) => x.ships))),
    stat('Coût des réparations', num(eco.repairIndex(state) * 100)),
  ]));
  box.append(h('h3', 'Taux de fret (100 = normal)'));
  box.append(h('div.ship-stats', eco.HOLD_TYPES.map((k) => stat(HOLDS[k], num((m.freight[k] / 1.3) * 100), trendTag(trendOf(hist, (x) => x.freight[k])))))); // fermetures de canaux et grèves : la barre du haut les dit (ui/worldnow.js)
  box.append(h('p.hint', 'Un taux de fret élevé rend les contrats plus généreux. Le prix du carburant suit celui des produits pétroliers et réagit aux crises.'));
  if (hist.length > 2) {
    box.append(h('h3', 'Carburant marin ($/t)'));
    box.append(lineChart([{ color: '#f2b544', points: hist.map((x) => [x.t, x.fuel]) }], { height: 140, yFormat: (v) => num(v), xFormat: (t) => String(yearOf(t)) }));
    box.append(h('h3', 'Taux de fret'));
    const colors = {
      vrac: '#3a7ca5', liquide: '#c4362c', divers: '#5f8f3e', conteneurs: '#8a5aa8',
      chimique: '#2f9c95', gpl: '#e08a1e', gnl: '#1c2a33', vehicules: '#b0476d', frigo: '#62a8d6', lourd: '#8a6a3a',
    };
    const chart = (keys) => {
      box.append(lineChart(keys.map((k) => ({ color: colors[k], points: hist.filter((x) => x.freight[k]).map((x) => [x.t, (x.freight[k] / 1.3) * 100]) })), { height: 140, yFormat: (v) => num(v), xFormat: (t) => String(yearOf(t)) }));
      box.append(h('div.legend', keys.map((k) => h('span', [h('span.dot', { style: { background: colors[k] } }), HOLDS[k]]))));
    };
    chart(eco.HOLD_TYPES.slice(0, 4));
    box.append(h('h3', 'Fret spécialisé'));
    chart(eco.HOLD_TYPES.slice(4));
  }
  return box;
}

// Rayons des marchandises (Marchés) : [famille, marchandises, nom affiché].
const GOOD_SHELVES = [
  ['vrac', ['cereales', 'minerai', 'charbon', 'engrais'], 'Vrac sec'],
  ['citernes', ['brut', 'raffines', 'chimie', 'gpl', 'gnl'], 'Citernes'],
  ['divers', ['manufactures', 'machines', 'cafe_cacao', 'acier', 'bois'], 'Conteneurs et divers'],
  ['speciaux', ['fruits', 'vehicules', 'camions', 'colis'], 'Navires spéciaux'],
];
function goodsTab(app) {
  const { state } = app;
  const g = app.form.good || 'cereales';
  const G = GOODS[g];
  const box = h('div');
  // Rayons par navire qui les porte (une couleur chacun) : on reconnaît une marchandise sans lire.
  const placed = new Set(GOOD_SHELVES.flatMap(([, ids]) => ids));
  const shelves = GOOD_SHELVES.map(([fam, ids, name]) => [fam, ids.filter((id) => GOODS[id]), name]);
  shelves[shelves.length - 1][1].push(...MARKET_GOODS.filter((id) => !placed.has(id))); // une marchandise ajoutée sans rayon (pas celles d'avenir : contrats seulement)
  // Les marchandises d'avenir arrivées (state.goodsOpen) : leur rayon, leurs routes, pas de cours (contrats seulement).
  const fut = (state.goodsOpen || []).filter((id) => GOODS[id]);
  if (fut.length) shelves.push(['avenir', fut, 'Marchandises d\'avenir']);
  box.append(h('div.goods-shelves', shelves.flatMap(([fam, ids, name]) => [h('div.goods-fam', { 'data-fam': fam }, name),
    h('div.chips', { 'data-fam': fam }, ids.map((id) => h('button.chip.good-tile', { class: id === g ? 'active' : '', onclick: () => { app.form.good = id; app.refresh(); } },
      [h('span.gi', { 'aria-hidden': 'true' }, GOODS[id].icon), h('span.gn', GOODS[id].name)])))])));
  if (G.future) { // ni achat ni vente : qui l'envoie, qui la reçoit (FUTURE_ROUTES), et pour quels navires
    const R = FUTURE_ROUTES[g] || { exp: {}, imp: {} };
    box.append(h('p', `Contrats d'avenir seulement, pas de négoce : pour les navires de ${goodGen(g)} ou plus récents.`));
    box.append(h('table.table', [
      h('thead', h('tr', [h('th', 'Port'), h('th', 'Rôle')])),
      h('tbody', [...Object.keys(R.exp).map((p) => [p, true]), ...Object.keys(R.imp).map((p) => [p, false])].filter(([p]) => PORTS[p])
        .map(([p, exp]) => h('tr', [h('td', portName(p)), h('td', exp ? h('span.tag.good', 'exporte') : h('span.tag', 'importe'))]))),
    ]));
    return box;
  }
  box.append(h('p', [h('span', 'Cours mondial :'), ' ', h('b', `${money(G.price * state.market.world[g])}/t`), ' · ', h('span', 'transport :'), ' ', ...G.holds.flatMap((x, i) => [i ? ' ' : null, i ? h('span', 'ou') : null, i ? ' ' : null, h('span', HOLDS[x])])]));
  const search = searchBox(app.form, 'marketSearch');
  box.append(search.input);
  const rows = PORT_IDS.map((p) => ({ p, role: eco.role(p, g), exp: eco.exportsGood(p, g), buy: eco.buyPrice(state, p, g), sell: eco.sellPrice(state, p, g), stock: eco.availableStock(state, p, g) }))
    .filter((r) => r.exp || (PORTS[r.p].imp[g] > 0))
    .sort((a, b) => a.buy - b.buy);
  // Record « Tout ce qui flotte » : la tendance à un mois de chaque cours de vente (ui/intel.js marketTrendTag).
  const cid = app.company()?.id, trends = seesTrends(state, cid);
  if (trends) box.append(h('p.hint.small', 'Votre record « Tout ce qui flotte » : ▲ ▼ montrent où va chaque cours de vente d\'ici un mois. Une tendance, pas une promesse.'));
  box.append(h('table.table', [
    h('thead', h('tr', [h('th', 'Port'), h('th', 'Rôle'), h('th', 'Achat'), h('th', 'Vente'), h('th', 'Stock')])),
    h('tbody', rows.map((r) => h('tr', { 'data-search': searchText(r.p) }, [
      h('td', portName(r.p)),
      h('td', r.exp ? h('span.tag.good', 'exporte') : h('span.tag', 'importe')),
      h('td', r.exp ? `${money(r.buy)}` : '—'),
      fixedGrain(state, r.p, g, 'td') || h('td', [h('span', money(r.sell)), trends ? ' ' : null, trends ? marketTrendTag(state, cid, r.p, g) || h('span.tag.trend', { style: 'visibility:hidden', 'aria-hidden': 'true' }, '■') : null]), // stable : la place de la flèche reste, les prix restent alignés
      h('td.muted', r.exp ? tonnes(r.stock) : '—'),
    ]))),
  ]));
  box.append(h('p.hint', { title: `On ne peut acheter que dans les ports exportateurs. Vendre en masse fait baisser le prix local, acheter beaucoup le fait monter : la trace s'efface peu à peu, la moitié en ${Math.round(eco.TRADE_MARK.days * Math.LN2)} jours environ.` }, 'Achat dans les ports exportateurs · les gros volumes font bouger les prix.'));
  search.apply(box);
  return box;
}
