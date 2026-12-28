// La carte de Petruța et la lettre du mois : une seule carte crème à la fois, en haut à gauche, là où parle aussi la boîte
// du conseiller (ui/advisors.js, qui attend tant qu'une carte est là : jamais deux voix en même temps). Elle n'arrête pas le
// temps et ne passe jamais devant une fenêtre ou une scène.
import { h, keyText } from './dom.js';
import { localRect, viewport } from './scale.js';

let card = null, cur = null; // cur : { key, owner }
const BESIDE = 0.3;
export const calmOpen = () => !!card && !card.hidden;
export const calmKey = () => (calmOpen() ? cur?.key : null);

// view : { face (élément), title, body (éléments ou texte), buttons: [{ label, kind, on }], big, onclose (sans : pas de ✕) }.
// Redonner la même clé ne redessine rien ; rend la carte quand elle vient d'être dessinée (pour y faire parler, ui/advisors.js cardSays).
export function showCalm(owner, key, view) {
  if (!card) document.body.append(card = h('div.calm-card', { role: 'dialog', 'aria-live': 'polite', hidden: true }));
  const fresh = cur?.key !== key || cur.owner !== owner;
  if (fresh) {
    cur = { key, owner };
    card.className = `calm-card${view.big ? ' big' : ''}`;
    card.replaceChildren(...[
      view.face || null,
      h('div.calm-main', [
        h('h3', view.title),
        ...[view.body].flat().filter(Boolean).map((x) => (typeof x === 'string' ? h('p', x) : x)),
        view.buttons?.length ? h('div.calm-buttons', view.buttons.map((b) => h('button', { type: 'button', class: b.kind === 'link' ? 'calm-link' : `btn small ${b.kind || ''}`, onclick: b.on }, keyText(b)))) : null,
      ]),
      view.onclose ? h('button.icon-btn.shut.calm-close', { type: 'button', 'aria-label': 'Fermer', title: 'Fermer', onclick: view.onclose }, '✕') : null,
    ].filter(Boolean));
    if (card.hidden) { card.classList.add('pop'); setTimeout(() => card.classList.remove('pop'), 400); }
  }
  card.hidden = false;
  placeCalm();
  return fresh ? card : null;
}
export function hideCalm(owner) {
  if (owner && cur?.owner !== owner) return;
  if (card) card.hidden = true;
  cur = null;
}
export const calmHover = () => !!card?.matches(':hover');

// Le bas de la carte de Petruța (px de l'interface), ou null : la colonne des opportunités commence dessous (ui/opps.js),
// pour que l'anneau de la visite montre une carte et ne soit pas caché par elle.
export const guideBottom = () => (calmOpen() && cur?.owner === 'guide' ? localRect(card).bottom : null);

// Même place que la boîte du conseiller : à gauche, sous le bouton « Opportunités (n) » quand il est là, jusqu'au panneau. La
// carte de la visite reste au-dessus de lui (guideBottom).
export function placeCalm() {
  if (!card || card.hidden) return;
  const { w: W } = viewport(), col = cur?.owner === 'guide' ? null : document.querySelector('.opps');
  const toggle = col && !col.hidden && getComputedStyle(col).display !== 'none' ? col.querySelector('.opps-toggle') : null;
  const t = toggle && localRect(toggle), hud = localRect(document.querySelector('#hud'));
  // Panneau ouvert : la carte se serre, pour laisser leur colonne aux messages qui passent (#toasts).
  const panel = document.querySelector('#panel'), end = panel && !panel.hidden ? Math.min(localRect(panel).left, W * BESIDE) : W;
  card.style.top = `${Math.round((t?.height ? t.bottom : hud.bottom) + 8)}px`;
  card.style.maxWidth = `${Math.max(300, Math.round(end - 26))}px`;
}
