// La page « Ports » (le bouton du panneau de commande ; choix du propriétaire, 2026-12-05, option B, redessinée le 2027-01-02) : des
// filtres en images (ui/portfilters.js), et les ports qui conviennent, du plus proche au plus loin. Ils s'allument sur la carte tant que
// la page est ouverte (map.setMatchPorts, ui/map.js), les plus proches avec leur étiquette (ui/mapprices.js) ; les autres gardent leur
// point, leurs traits d'état et leurs étiquettes de navires, seuls les noms des ports sans rien à signaler s'effacent. L'ardoise ne sert
// qu'aux prix : elle vient avec une marchandise, sinon chaque port a sa plaque. Étroite (body.narrow-open), la page laisse voir la carte.
import { h } from './dom.js';
import { PORTS, PORT_IDS } from '../data/ports.js';
import { SHIP_TYPES } from '../data/ships.js';
import { embargoOn } from '../data/sanctions.js';
import { shipsOf, portName } from '../sim/core.js';
import { flagEl } from './flags.js';
import { priceSide, priceText } from './marketslate.js';
import { EMBARGO_TAG } from './panel-ship-kit.js';
import { filtersEl, matches, noFilter, picked } from './portfilters.js';
import { portPlaque } from './portplaque.js';

const SPEED_DEFAULT = 14; // nœuds : jours de mer depuis le port d'attache quand aucun navire ne sert de repère
const NEAR = { plaques: 6, free: 5, embargo: 3 }; // ports montrés avant « Tous les ports » : en plaques, et sur l'ardoise (sous embargo à part)

// D'où compter les jours de mer : le navire choisi, sinon le premier de la flotte (son port, ou celui où il va),
// sinon le port d'attache à vitesse moyenne.
function origin(app, ships) {
  const s = ships.find((x) => x.id === app.ui.selectedShip) || ships[0];
  const port = s ? (s.status === 'sea' ? s.voyage?.to : s.port) : null;
  if (s && port) return { port, knots: SHIP_TYPES[s.type].speed };
  return { port: app.company().homePort, knots: SPEED_DEFAULT };
}
// Les ports à montrer, le plus proche d'abord ; best : sans demander « Tous les ports ». Avec une marchandise, ceux sous embargo à part.
function nearest(app, ids, from, f) {
  const days = (p) => { if (p === from.port) return 0; const d = app.ctx.distanceInfo(from.port, p); return d ? Math.max(1, Math.round(d.nm / (from.knots * 24))) : null; };
  const rows = ids.map((p) => ({ p, d: days(p), emb: embargoOn(PORTS[p].flag) })).sort((a, b) => (f.good ? a.emb - b.emb : 0) || (a.d ?? 1e9) - (b.d ?? 1e9));
  const shown = { true: 0, false: 0 };
  rows.forEach((r, i) => { r.best = f.good ? shown[r.emb]++ < (r.emb ? NEAR.embargo : NEAR.free) : i < NEAR.plaques; });
  return rows;
}
const away = (d) => (d == null ? '—' : d > 1 ? `${d} jours` : d ? '1 jour' : 'ici');
// Le port sous le pointeur : son étiquette grandit sur la carte.
const onMap = (app, p) => { const point = (id) => { if (app.map.prices) app.map.prices.on = id; }; return { onclick: () => app.focusPort(p), onmouseenter: () => point(p), onmouseleave: () => point(null) }; };

const plaques = (app, rows) => h('div.pt-ports', rows.map(({ p, d, emb }) => h('button.pt-port', { type: 'button', 'data-no-city': '', ...onMap(app, p) }, [
  portPlaque(PORTS[p], portName(p)),
  h('span.pt-pname', [h('b', [flagEl(PORTS[p].flag), h('span', portName(p))]), h('span.muted', [away(d), emb ? EMBARGO_TAG() : null])])])));
function prices(app, f, rows) {
  const side = f.dir === 'imp' ? 'sell' : 'buy';
  const line = ({ p, d }) => h('button.mk-row', { type: 'button', 'data-no-city': '', ...onMap(app, p) }, [
    flagEl(PORTS[p].flag), h('span.mk-name', portName(p)), h('span.mk-stock', d ? `${d} j` : d == null ? '—' : 'ici'),
    h('b.mk-price', priceText(app.state, p, f.good, side))]);
  return h('div.mk-slate', [priceSide(side, (k) => { f.dir = k === 'sell' ? 'imp' : 'exp'; app.refresh(); }, rows, line)]);
}

// Pour la carte : les ports trouvés, et l'étiquette des plus proches. Elle glisse vers eux quand un filtre change, pas à chaque lettre tapée.
function lit(f, rows) {
  const list = rows.filter((r) => r.best).map((r, i) => ({ to: r.p, emb: r.emb, top: !i, sum: away(r.d) }));
  return Object.assign(rows.map((r) => r.p), { prices: { id: JSON.stringify({ ...f, q: '' }), still: !picked(f), list } });
}

export function portSearchPanel(app) {
  const { state } = app, f = (app.form.portFilter ||= noFilter()), ships = shipsOf(state, app.ui.activeCompany);
  if (f.model && !ships.some((s) => s.type === f.model)) f.model = null; // le dernier navire de ce modèle est parti
  const found = matches(state, f), from = origin(app, ships), rows = nearest(app, found || PORT_IDS, from, f);
  const all = !!app.form.allNear, shown = all ? rows : rows.filter((r) => r.best);
  const search = h('input.input.search-box.pt-search', {
    type: 'search', placeholder: 'Rechercher un port…', 'aria-label': 'Rechercher un port…', value: f.q || '', 'data-focus-key': 'portSearch', autocomplete: 'off',
    oninput: (e) => { f.q = e.target.value; app.refresh(); },
  });
  const body = h('div.port-search', [
    filtersEl(app, f, ships),
    h('div.mk-top', [h('p', rows.length ? `Jours de mer depuis ${portName(from.port)}` : 'Aucun port ne convient : retirez un filtre.'),
      rows.some((r) => !r.best) ? h('button.btn.small', { type: 'button', onclick: () => { app.form.allNear = !all; app.refresh(); } }, all ? 'Les plus proches' : `Tous les ports (${rows.length})`) : null,
      found ? h('button.btn.small.ghost', { type: 'button', onclick: () => { app.form.portFilter = noFilter(); app.refresh(); } }, 'Effacer') : null]),
    !rows.length ? null : f.good ? prices(app, f, shown) : plaques(app, shown),
  ]);
  return { title: 'Ports', subtitle: found ? `${found.length} sur ${PORT_IDS.length}` : `${PORT_IDS.length} ports`, headArt: search, body, narrow: true, mapPorts: found && lit(f, rows) };
}
