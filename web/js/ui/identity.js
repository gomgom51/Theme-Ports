// Ce qui fait reconnaître une compagnie : son emblème, sa couleur et son capitaine. Les mêmes choix sur l'écran
// « Nouvelle partie » (ui/screens.js) et en cours de partie (ui/looks.js) : des images, jamais une règle du jeu.
// x : { name, color, logo, mood } ; set(clé, valeur) : le choix du joueur.
import { h } from './dom.js';
import { LOGOS, LOGO_IDS, COLORS, logoBadge, initialLogo, isInitialLogo } from './logos.js';
import { CAPTAIN_MOODS, moodOf } from './captains.js';
import { companyFigure } from './figures.js';
import { brandFor } from '../data/eggs.js';

const EMBLEM = 44; // médaillon d'un choix, en pixels de l'interface

// Les emblèmes, celui qu'un nom impose (data/eggs.js), puis l'initiale du nom ; retype() : le nom vient de changer.
export function emblemGrid(x, set) {
  const brand = brandFor(x.name), option = (id, name, on) => h('button.logo-option', {
    type: 'button', class: on ? 'active' : '', title: name, 'aria-label': name, 'aria-pressed': on ? 'true' : 'false',
    onclick: () => set('logo', id === 'initial' ? initialLogo(x.name) : id), html: logoBadge(id === 'initial' ? initialLogo(x.name) : id, x.color, EMBLEM),
  });
  const initial = option('initial', 'Initiale', isInitialLogo(x.logo));
  const grid = h('div.logo-grid', [...[...LOGO_IDS, ...(brand?.logo ? [brand.logo] : [])].map((id) => option(id, LOGOS[id].name, id === x.logo)), initial]);
  grid.retype = () => { initial.innerHTML = logoBadge(initialLogo(x.name), x.color, EMBLEM); };
  return grid;
}

// taken : les couleurs des autres compagnies ; un nom qui impose la sienne (Ferrari en rouge) ferme les autres.
export function colorGrid(x, taken, set) {
  const brand = brandFor(x.name);
  return h('div.color-grid', COLORS.map((c) => h('button.color-option', {
    type: 'button', class: c.id === x.color ? 'active' : '', title: c.name, 'aria-label': c.name, 'aria-pressed': c.id === x.color ? 'true' : 'false',
    disabled: taken.has(c.id) || (brand?.color === x.color && c.id !== x.color),
    onclick: () => set('color', c.id),
  }, h('span', { style: { background: c.id } }))));
}

// Le vieux capitaine en huit humeurs, puis la capitaine en quatre, chaque image entière à toutes les tailles d'écran (whole,
// ui/portraits.js fitFace) : par rangées de quatre sur l'écran « Nouvelle partie », autant que la largeur en met dans le panneau ; elle
// commence toujours une rangée (mood-break).
export function moodGrid(x, set) {
  const mine = moodOf(x.mood);
  return h('div.mood-grid', { role: 'group', 'aria-label': 'Votre capitaine' }, Object.entries(CAPTAIN_MOODS).flatMap(([mood, name]) => [mood === 'herJolly' ? h('span.mood-break') : null, h('button.mood-option', {
    type: 'button', class: mood === mine ? 'active' : '', title: name, 'aria-label': name, 'aria-pressed': mood === mine ? 'true' : 'false',
    onclick: () => set('mood', mood),
  }, companyFigure({ human: true, mood, color: x.color, logo: x.logo }, 130, { whole: true }))]));
}
