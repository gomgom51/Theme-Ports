// Les quatre touches du temps (choix du propriétaire, 2026-12-27) : des touches crème en relief, comme 📰 et ☰ ; celle qui tourne
// reste enfoncée, en bleu marine. Les mêmes en haut (index.html) et sous un film (ui/scenes.js).
// La barre d'espace n'est dite qu'à un endroit : la bulle de la touche pause (ui/tooltip.js, data-tip-key).
import { h } from './dom.js';

export const SPEED_NAMES = ['Pause', 'Vitesse 1', 'Vitesse 2', 'Vitesse 3'];
const sign = (v) => (v ? h('i.tk-go', Array.from({ length: v }, () => h('i'))) : h('i.tk-stop', [h('i'), h('i')]));

// tips : la bulle de chaque vitesse ; pick(v) : le clic (sous un film ; en haut, main.js écoute la barre entière).
export function timeKeys(tips, pick) {
  return h('div.speed', { role: 'group', 'aria-label': 'Vitesse du temps' }, SPEED_NAMES.map((name, v) =>
    h('button', { type: 'button', 'data-speed': v, 'aria-label': name, title: v ? tips[v] : null, onclick: () => pick(v) })));
}
// speed : la vitesse en marche ; def : celle que la barre d'espace relance (trait rouge).
export function paintTimeKeys(group, speed, def) {
  const key = `${speed}|${def}`;
  if (group.dataset.key === key) return;
  group.dataset.key = key;
  for (const b of group.querySelectorAll('[data-speed]')) {
    const v = +b.dataset.speed, on = v === speed;
    if (!b.firstElementChild) b.append(sign(v));
    b.classList.toggle('active', on);
    b.classList.toggle('default', v === def);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (!v) { b.title = speed ? 'Pause' : 'Pour repartir'; b.dataset.tipKey = 'Espace'; }
  }
}
