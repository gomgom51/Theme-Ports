// La cloche de bord (choix du propriétaire, 2026-12-29) : toute touche qui fait payer porte une cloche (`.btn.pay`, payText dans
// dom.js). Quand l'argent est parti, elle sonne deux coups. La touche, elle, a souvent déjà disparu : son panneau s'est redessiné,
// sa boîte s'est fermée. Une copie inerte prend donc sa place le temps de sonner, puis s'efface ; elle n'arrête rien et ne prend
// aucun clic. app.act (main.js) appelle ringPaid() quand l'action a réussi, et joue le son ; un refus ne sonne pas.
import { localRect } from './scale.js';
import { reducedMotion } from './motion.js';

const RING = 880, FADE = 240; // ms : la cloche sonne (bell-ring, style.css), la copie s'efface
const FRESH = 1500; // ms : au-delà, l'action ne vient plus de ce clic
let last = null; // la dernière touche pressée, si elle fait payer : { copy, box, at }

document.addEventListener('click', (e) => {
  const key = e.target.closest?.('.btn.pay');
  if (!key || key.disabled) { last = null; return; }
  last = { copy: key.cloneNode(true), box: localRect(key), at: performance.now() };
}, true);

// Rend vrai si l'action vient d'une touche qui fait payer (animations coupées comprises : le son, lui, reste).
export function ringPaid() {
  const s = last;
  last = null;
  if (!s || performance.now() - s.at > FRESH) return false;
  if (reducedMotion() || !s.box.width) return true;
  const { copy, box } = s;
  copy.removeAttribute('data-guide');
  copy.removeAttribute('title');
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  copy.classList.add('ringing');
  Object.assign(copy.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  document.body.append(copy);
  copy.animate([{ opacity: 1 }, { opacity: 0 }], { delay: RING, duration: FADE, fill: 'forwards' }).finished.catch(() => {}).then(() => copy.remove());
  return true;
}
