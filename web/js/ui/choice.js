// Une ligne de réglage (menu ☰, panneau « L'apparence du jeu ») : son nom, puis le sélecteur à cases du jeu (.seg, comme
// « Joueur / Ordinateur » de la nouvelle partie ; la case choisie en bleu marine), qui bascule sur place.
import { h } from './dom.js';

export const YES_NO = [[true, 'oui'], [false, 'non']];

// Le sélecteur seul : toutes les cases se voient, celle qui est en cours en bleu marine.
export function segment(label, options, get, set, attrs = {}) {
  const seg = h('span.seg', { role: 'radiogroup', 'aria-label': label, ...attrs });
  const paint = () => seg.replaceChildren(...options.map(([value, text]) => h('button', {
    type: 'button', role: 'radio', class: value === get() ? 'active' : '', 'aria-checked': value === get() ? 'true' : 'false',
    onclick: () => { if (value !== get()) { set(value); paint(); } },
  }, text)));
  paint();
  return seg;
}

// wide : les cases passent sous le nom et prennent toute la largeur (beaucoup de choix).
export function choice(label, options, get, set, wide = false) {
  return h('div.menu-row', { class: wide ? 'wide' : null }, [h('span.menu-label', label), segment(label, options, get, set)]);
}
