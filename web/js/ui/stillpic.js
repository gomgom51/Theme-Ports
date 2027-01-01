// Les petites images fixes des pages de victoire (ui/stuntart.js, ui/gangrooms.js) : peintes une fois à la taille de leur cadre, à un point
// par pixel de l'écran, gardées d'une page redessinée à l'autre (toutes les 1,2 s), repeintes quand ce qu'elles montrent change.
import { h } from './dom.js';
import { pixelRatio } from './scale.js';
import { nextFrame } from './pace.js';

const pics = new Map(); // clé → { cv, sign, size } ; vidé à la partie suivante
let game = null, due = false;
function paintAll() {
  due = false;
  for (const p of pics.values()) {
    const box = p.cv.isConnected && p.cv.parentElement; if (!box?.clientWidth) continue;
    const r = pixelRatio(), k = Math.max(1, Math.floor(r)), W = Math.round((box.clientWidth * r) / k), H = Math.round((box.clientHeight * r) / k), size = `${W}x${H}`;
    if (p.seen === p.sign && p.size === size) continue;
    Object.assign(p.cv, { width: W, height: H }); const g = p.cv.getContext('2d'); g.imageSmoothingEnabled = false;
    Object.assign(p, { seen: p.sign, size });
    try { p.paint(g, W, H); } catch (e) { console.error(e); } // jamais de page bloquée pour une image
  }
}
/** Une image fixe qui remplit son cadre : paint(g, largeur, hauteur) ; sign : ce qui la fait repeindre. */
export function stillPic(state, key, sign, paint) {
  if (game !== state) { pics.clear(); game = state; }
  let p = pics.get(key); if (!p) pics.set(key, p = { cv: h('canvas.still-pic', { 'aria-hidden': 'true' }) });
  Object.assign(p, { sign, paint });
  if (!due) { due = true; nextFrame(paintAll); }
  return p.cv;
}
