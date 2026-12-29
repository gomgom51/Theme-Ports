// Le théâtre de la cérémonie du salon naval (ui/salon.js) : le rideau de l'année (ui/salonrideaux.js), joué dans le panneau
// et, à l'est, sur tout l'écran (ui/salonopening.js) ; sa frise en haut de l'écran (ui/salonfrises.js). Fermé, le rideau
// couvre la page ; ouvert, il ne peint plus rien.
import { h } from './dom.js';
import { nextFrame } from './pace.js';
import { clamp01 } from './pixel.js';
import { viewport } from './scale.js';
import { PORTS } from '../data/ports.js';
import { boxes, hull, sail, velvet, warmCurtains } from './salonrideaux.js';
import { FRIEZE, chains, crane, drapes, yard } from './salonfrises.js';

// Ils se relaient, un par an (choix du propriétaire, 2026-12-23). paint, top : le rideau et sa frise ; open : l'ouverture à
// l'entrée ; shut, again : la fermeture et la réouverture entre deux actes ; lead : l'attente avant que la page commence à
// paraître (ms) ; pale : une toile claire, le titre plein écran s'y écrit en bleu.
const RIDEAUX = [
  { paint: hull, top: chains, open: 2300, shut: 750, again: 1700, lead: 800 },
  { paint: boxes, top: crane, open: 1900, shut: 700, again: 1400, lead: 350 },
  { paint: sail, top: yard, open: 2000, shut: 700, again: 1500, lead: 350, pale: true },
  { paint: velvet, top: drapes, open: 2000, shut: 750, again: 1500, lead: 350 },
];
const ofYear = (year) => RIDEAUX[year % RIDEAUX.length];
const ROWS = { panel: 352, wide: 480 }; // hauteur du dessin, en pixels : environ 3 pixels d'écran chacun à 2560 × 1440
const active = (state) => state.companies.filter((c) => !c.bankrupt);

// wide : le rideau plein écran, ouvert au départ ; celui du panneau est fermé au départ. open(ms, attente) l'ouvre,
// shut(ms) le ferme ; sans durée, à son allure. times : ses durées (ms).
export function curtainOf(state, port, year, { wide = false } = {}) {
  const times = ofYear(year), el = h('canvas.sal-rideau', { 'aria-hidden': 'true' }), g = el.getContext('2d'), born = performance.now();
  const o = { year, flag: PORTS[port]?.flag, companies: active(state), wide };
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
    if (k < 1 || move) nextFrame(frame); else on = false;
  };
  const wake = () => { if (!on) { on = true; nextFrame(frame); } };
  const go = (to, ms, delay = 0) => { move = { from: k, to, ms, at: performance.now() + delay }; wake(); };
  warmCurtains(o.companies);
  if (k < 1) wake();
  return { el, times, open: (ms = times.open, delay = 0) => go(1, ms, delay), shut: (ms = times.shut) => go(0, ms) };
}

// La frise de l'année, à la largeur de l'écran : sa peinture, sa taille et ce qu'elle montre, pour `picture`
// (ui/salonopening.js).
export function friezeOf(state, year, me) {
  const comps = active(state), mine = state.companies[me] || comps[0], view = viewport(), w = Math.round(FRIEZE * view.w / (view.h * 0.2084)); // la hauteur de .sal-valance
  return { paint: ofYear(year).top, w, h: FRIEZE, o: { w, me: mine, others: comps.filter((c) => c !== mine) } };
}
