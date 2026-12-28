// La signature (choix du propriétaire, 2026-12-27) : toute touche qui fait payer est un contrat (`.btn.pay`, payText dans
// dom.js). Quand l'argent est parti, l'encre se trace sur la ligne. La touche, elle, a souvent déjà disparu : son panneau s'est
// redessiné, sa boîte s'est fermée. Une copie inerte prend donc sa place le temps de signer, puis s'efface ; elle n'arrête
// rien et ne prend aucun clic. app.act (main.js) appelle signIt() quand l'action a réussi ; un refus ne signe rien.
import { localRect } from './scale.js';
import { reducedMotion } from './motion.js';

const INK = 620, REST = 260, FADE = 240; // ms : l'encre se trace, on la lit, la copie s'efface
const FRESH = 1500; // ms : au-delà, l'action ne vient plus de ce clic
let last = null; // la dernière touche pressée, si c'était un contrat : { copy, box, at }

document.addEventListener('click', (e) => {
  const key = e.target.closest?.('.btn.pay');
  if (!key || key.disabled) { last = null; return; }
  last = { copy: key.cloneNode(true), box: localRect(key), at: performance.now() };
}, true);

export function signIt() {
  const s = last;
  last = null;
  if (!s || reducedMotion() || performance.now() - s.at > FRESH || !s.box.width) return;
  const { copy, box } = s;
  copy.removeAttribute('data-guide');
  copy.removeAttribute('title');
  copy.setAttribute('aria-hidden', 'true');
  copy.inert = true;
  copy.classList.add('signing');
  Object.assign(copy.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  document.body.append(copy);
  const ease = 'cubic-bezier(.45,.1,.5,1)';
  copy.querySelector('.ink')?.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: INK, easing: ease, fill: 'forwards' });
  copy.querySelector('.pen')?.animate([{ transform: 'translate(3px, 0)' }, { transform: 'translate(82px, -1px)' }], { duration: INK, easing: ease, fill: 'forwards' });
  copy.animate([{ opacity: 1 }, { opacity: 0 }], { delay: INK + REST, duration: FADE, fill: 'forwards' }).finished.catch(() => {}).then(() => copy.remove());
}
