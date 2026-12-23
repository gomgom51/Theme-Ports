// Le rideau de la cérémonie du salon naval (ui/salon.js) : il joue le rideau de l'année (ui/salonrideaux.js) dans le
// panneau et, à l'est, sur tout l'écran (ui/salonopening.js). Fermé, il couvre la page ; ouvert, il ne peint plus rien.
import { h } from './dom.js';
import { clamp01 } from './pixel.js';
import { PORTS } from '../data/ports.js';
import { curtainOfYear, warmCurtains } from './salonrideaux.js';

const ROWS = { panel: 352, wide: 480 }; // hauteur du dessin, en pixels : environ 3 pixels d'écran chacun à 2560 × 1440

// wide : le rideau plein écran, ouvert au départ ; celui du panneau est fermé au départ. open(ms, attente) l'ouvre,
// shut(ms) le ferme ; sans durée, à son allure. times : ses durées (ms, voir RIDEAUX).
export function curtainOf(state, port, year, { wide = false } = {}) {
  const times = curtainOfYear(year), el = h('canvas.sal-rideau', { 'aria-hidden': 'true' }), g = el.getContext('2d'), born = performance.now();
  const o = { year, flag: PORTS[port]?.flag, companies: state.companies, wide };
  let k = wide ? 1 : 0, move = null, shutAt = -Infinity, on = false, odd = false;
  const frame = (now) => {
    if (!el.isConnected && now - born > 1000) { on = false; return; }
    if (!o.w && el.clientHeight) { // sa largeur suit la place qu'il couvre
      o.h = el.height = wide ? ROWS.wide : ROWS.panel;
      o.w = el.width = Math.round(o.h * el.clientWidth / el.clientHeight);
    }
    const moving = !!move;
    odd = !odd; // fermé, l'étoffe respire à une image sur deux
    if (move) {
      const q = clamp01((now - move.at) / move.ms);
      k = move.from + (move.to - move.from) * q;
      if (q >= 1) { if (!move.to) shutAt = now; move = null; }
    }
    if (o.w && (moving || odd)) times.paint(g, Math.max(0, now - born) / 1000, k, { ...o, shut: (now - shutAt) / 1000 });
    if (k < 1 || move) requestAnimationFrame(frame); else on = false;
  };
  const wake = () => { if (!on) { on = true; requestAnimationFrame(frame); } };
  const go = (to, ms, delay = 0) => { move = { from: k, to, ms, at: performance.now() + delay }; wake(); };
  warmCurtains(state.companies);
  if (k < 1) wake();
  return { el, times, open: (ms = times.open, delay = 0) => go(1, ms, delay), shut: (ms = times.shut) => go(0, ms) };
}
