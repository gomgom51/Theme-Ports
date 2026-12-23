// Le rideau de la cérémonie du salon naval (ui/salon.js) : deux pans de velours rouge, dans le panneau et, à l'est, sur
// tout l'écran (ui/salonopening.js). Ouverts, ils se froncent sur les côtés puis s'effacent (choix du propriétaire,
// 2026-12-19) ; fermés, ils couvrent la page.
import { h } from './dom.js';

const SHUT = { transform: 'none', opacity: 1 }, GATHERED = { transform: 'scaleX(0.075)', opacity: 1 }, GONE = { transform: 'scaleX(0.04)', opacity: 0 };
const OPENING = [{ ...SHUT, easing: 'cubic-bezier(.45,.05,.3,1)' }, { ...GATHERED, offset: 0.78 }, GONE];
const CLOSING = [{ ...GONE, easing: 'cubic-bezier(.5,0,.4,1)' }, { ...GATHERED, offset: 0.2 }, SHUT];

// drawn : fermé au départ. open(ms, attente) l'ouvre, shut(ms) le ferme.
export function curtainOf(drawn) {
  const el = h('div.sal-curtains', { 'aria-hidden': 'true' }, [h('i.l'), h('i.r')]);
  const go = (state, frames, ms, delay = 0) => {
    for (const c of el.children) {
      c.getAnimations().forEach((a) => a.cancel());
      Object.assign(c.style, state);
      if (frames) c.animate(frames, { duration: ms, delay, fill: 'backwards' });
    }
  };
  go(drawn ? SHUT : GONE);
  return { el, open: (ms, delay) => go(GONE, OPENING, ms, delay), shut: (ms) => go(SHUT, CLOSING, ms) };
}
