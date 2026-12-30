// Un mouillage hors des listes (sim/far.js) à l'écran : l'île sous son point sur la carte (ui/map.js), et sa page, plus courte que
// celle d'un port (ui/panel-port.js portPanel) : rien ne s'y charge ni ne s'y vend.
import { FLAGS, PORTS } from '../data/ports.js';
import { say } from '../data/guest.js';
import { SHIP_TYPES } from '../data/ships.js';
import { TRIDENT } from '../data/trident.js';
import * as eco from '../sim/economy.js';
import { boxOf, farOf, farOpen } from '../sim/far.js';
import { shipsOf } from '../sim/core.js';
import { money, num } from '../sim/format.js';
import { badge } from './summerkit.js';
import { darkMode } from './darkmode.js';
import { flagEl } from './flags.js';
import { livingHarbour } from './living.js';
import { h } from './dom.js';

// Le contour : un galet irrégulier, le même chaque fois ([angle, rayon]).
const SHAPE = [1, 0.86, 1.08, 0.92, 0.78, 0.98, 1.12, 0.9, 0.8, 1.04];
function blob(g, x, y, r) {
  const at = (i) => { const n = SHAPE.length, a = (i / n) * Math.PI * 2, k = SHAPE[(i + n) % n] * r; return [x + Math.cos(a) * k * 1.18, y + Math.sin(a) * k * 0.86]; };
  g.beginPath();
  for (let i = 0; i <= SHAPE.length; i++) { const [ax, ay] = at(i), [bx, by] = at(i + 1), mx = (ax + bx) / 2, my = (ay + by) / 2; if (i) g.quadraticCurveTo(ax, ay, mx, my); else g.moveTo(mx, my); }
  g.closePath();
}
// scale : px par degré ; u : taille de l'interface ; R : le rayon du point. L'île garde sa taille sur la carte et reste visible de loin.
export function drawIsle(g, x, y, R, u, scale) {
  const r = Math.max(R + 5.5 * u, 0.42 * scale), dark = darkMode();
  g.save();
  for (const [k, ink] of [[1.42, dark ? 'rgba(150,200,215,0.10)' : 'rgba(255,255,255,0.28)'], [1.2, dark ? 'rgba(150,200,215,0.16)' : 'rgba(255,255,255,0.45)'], [1, dark ? '#6f6a55' : '#e2cf9c'], [0.78, dark ? '#39513d' : '#8aa967']]) { blob(g, x, y, r * k); g.fillStyle = ink; g.fill(); }
  g.restore();
}

export function farPanel(app, id) {
  const { state } = app, P = PORTS[id], F = farOf(state), me = app.ui.activeCompany, owner = state.companies[F.cid], mine = F.cid === me && !owner.bankrupt;
  const sells = shipsOf(state, me).some((s) => boxOf(state, s));
  const line = (icon, text) => h('div.row', [h('span.goods-icon', icon), h('span.grow', text)]);
  const here = state.ships.filter((s) => s.port === id && s.status !== 'sea');
  const body = h('div', [
    h('p.blurb', say('isleBlurb')),
    h('div.row', [badge(owner, 34), h('b.grow', mine ? say('isleOnly') : say('isleTheirs', owner.name))]),
    h('div.list.compact', [
      line('⛽', [say('isleFuel', Math.round((1 - TRIDENT.guest.fuel) * 100)), h('span.muted.small', ` ${num(eco.fuelPrice(state, id))} $/t`)]),
      line('🔧', say('isleYard')),
      line('⚓', say('isleFree')),
      line('🚢', say('isleDeep')),
      sells ? line('📦', say('isleBox')) : null,
    ]),
    here.length ? h('div.port-docked', [
      h('h3', 'Navires à quai'),
      h('div.list.compact', here.map((s) => h('button.row.selectable', { onclick: () => app.open('ship', s.id) }, [badge(state.companies[s.owner], 26), h('span.grow', [h('b', s.name), h('span.muted.small', ` ${SHIP_TYPES[s.type].name}`)])]))),
    ]) : null,
  ]);
  const view = livingHarbour(app, id, P.name);
  if (view) body.prepend(view);
  return { title: P.name, subtitle: FLAGS[P.flag].name, icon: flagEl(P.flag, FLAGS[P.flag].name), body };
}
// Ce que la page d'un navire dit de sa caisse (ui/panel-ship-head.js), ou null.
export function boxLine(app, ship) {
  const { state } = app, b = boxOf(state, ship), F = farOf(state);
  if (!b || b.cid !== app.ui.activeCompany) return null;
  return h('div.tri-line', ['📦 ', h('span', F ? say('boxTo', PORTS[F.id].name, money(b.v)) : say('box')), ' ',
    F && ship.status === 'port' && ship.port !== F.id && farOpen(state, ship, F.id) ? h('button.btn.small', { onclick: () => app.sailTo(ship, F.id) }, 'Appareiller') : null]);
}
