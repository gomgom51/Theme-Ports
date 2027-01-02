// Panneau Marchés : les indices du fret, et chaque marchandise (prix, tendance, où l'acheter et la vendre).
import * as eco from '../sim/economy.js';
import { goodGen } from '../sim/tech.js';
import { yearOf } from '../sim/util.js';
import { GOODS, HOLDS, MARKET_GOODS } from '../data/goods.js';
import { tr } from '../i18n.js';
import { fold, h, lineChart, num, num1, searchBox, tips } from './dom.js';
import { futureSlate, sideList, slate, slatePorts } from './marketslate.js';
import { stat } from './panel-kit.js';

// ---------- Marchés ----------
// Une page (choix du propriétaire, 2026-12-22) : les marchandises, et repliés dessous le fret, le fuel et le prix des navires.
// L'ardoise des prix (ui/marketslate.js) montre un côté à la fois, et la carte le même (mapPorts, ui/mapprices.js).
export function marketsPanel(app) {
  const g = app.form.good || 'cereales', side = app.form.marketSide || 'buy', rows = GOODS[g].future ? null : sideList(app.state, g, side);
  const curves = fold('courbes-marche', h('span.market-charts', 'Fret, carburant et prix des navires : chiffres et courbes'), () => indicesTab(app));
  return { title: 'Marchés', body: h('div', [goodsTab(app, g, side, rows), curves]), mapPorts: rows && slatePorts(g, side, rows) };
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
function goodsTab(app, g, side, rows) {
  const { state } = app;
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
  if (!rows) { // une marchandise d'avenir : ni achat ni vente
    box.append(h('p', `Contrats d'avenir seulement, pas de négoce : pour les navires de ${goodGen(g)} ou plus récents.`), futureSlate(app, g));
    return box;
  }
  const search = searchBox(app.form, 'marketSearch'), more = h('button.btn.small.ghost', { type: 'button' });
  const holds = G.holds.flatMap((x, i) => [i ? ' ' : null, i ? h('span', 'ou') : null, i ? ' ' : null, h('span', HOLDS[x])]);
  box.append(h('div.mk-top', [h('p', [h('span', 'Transport :'), ' ', ...holds]), more, search.input]), slate(app, g, side, rows, more, search));
  search.apply(box);
  return box;
}
