// La cloche de bord (choix du propriétaire, 2026-12-29) : toute touche qui fait payer porte une cloche (`.btn.pay`, payText dans
// dom.js). Quand l'argent est parti, elle sonne. La touche qui emprunte est un contrat de crédit (`.btn.sign`, ui/signature.js) : quand
// l'argent est arrivé, le stylo signe. La touche, elle, a souvent déjà disparu : son panneau s'est redessiné, sa boîte s'est fermée.
// Une copie inerte prend donc sa place le temps du geste, puis s'efface ; elle n'arrête rien et ne prend aucun clic.
// app.act (main.js) appelle ringPaid() quand l'action a réussi, et joue le son ; un refus ne sonne pas.
import { localRect } from './scale.js';
import { reducedMotion } from './motion.js';
import { SIGN_MS, writeInk } from './signature.js';

const RING = 1080, FADE = 240; // ms : la cloche sonne (bell-ring, style.css), la copie s'efface
const FRESH = 1500; // ms : au-delà, l'action ne vient plus de ce clic
let last = null; // la dernière touche pressée, si elle fait payer ou emprunter : { copy, box, at, sign }

document.addEventListener('click', (e) => {
  const key = e.target.closest?.('.btn.pay, .btn.sign');
  if (!key || key.disabled) { last = null; return; }
  last = { copy: key.cloneNode(true), box: localRect(key), at: performance.now(), sign: key.classList.contains('sign') };
}, true);

// Rend le son à jouer (audio.js : « pay » ou « sign ») si l'action vient d'une de ces touches, animations coupées comprises ; null sinon.
export function ringPaid() {
  const s = last;
  last = null;
  if (!s || performance.now() - s.at > FRESH) return null;
  const { copy, box, sign } = s, sound = sign ? 'sign' : 'pay';
  if (reducedMotion() || !box.width) return sound;
  copy.removeAttribute('data-guide');
  copy.removeAttribute('title');
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  copy.classList.add(sign ? 'signing' : 'ringing');
  Object.assign(copy.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  document.body.append(copy);
  if (sign) writeInk(copy);
  copy.animate([{ opacity: 1 }, { opacity: 0 }], { delay: sign ? SIGN_MS : RING, duration: FADE, fill: 'forwards' }).finished.catch(() => {}).then(() => copy.remove());
  return sound;
}
