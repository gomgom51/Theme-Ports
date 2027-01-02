// L'apparence du jeu (choix du propriétaire, 2026-12-24 : « a better ui for all the cosmetic options », le panneau à côté de la
// carte plutôt qu'une étagère en bas) : tout ce qui ne change que l'image, en images, sur une page. Un clic, et la carte à côté
// change aussitôt. On y vient par le menu ☰, Affichage, ou par la carte de Petruța (ui/lookcard.js). Rien ici ne touche aux règles.
// Chaque réglage reste chez lui (mapstyle.js, mapsea.js, portraits.js…) : ici, on le lit et on le pose. Les images sont prises
// dans le jeu (tools/looks/pictures.mjs) : à refaire quand un style change de dessin.
import { h } from './dom.js';
import { choice, YES_NO } from './choice.js';
import { MAP_STYLES, mapStyle, setMapStyle, styleChanged, seasonsOn, setSeasonsOn, canShowSeasons } from './mapstyle.js';
import { mapKey } from './maptiles.js';
import { darkMode, setDarkMode } from './darkmode.js';
import { SEA_LOOKS, seaLook, setSeaLook, surfOn, setSurfOn } from './mapsea.js';
import { CURRENT_LOOKS, currentLook, setCurrentLook } from './mapcurrents.js';
import { MAP_SHIP_VIEWS, mapShipView, setMapShipView } from './mapheading.js';
import { SHIP_STYLES, shipStyle, setShipStyle } from './pixelship.js';
import { FACE_STYLES, faceStyle, setFaceStyle } from './portraits.js';
import { nightPicked, setNightShown } from './mapambient.js';
import { countryNamesOn, setCountryNamesOn } from './mapnames.js';
import { penOn, setPenOn } from './hudpen.js';
import { BAR_LOOKS, barLook, setBarLook } from './bars.js';
import { emblemGrid, colorGrid, moodGrid } from './identity.js';

// La carte de nuit du mode sombre est une carte comme les autres ; en choisir une autre éteint le mode sombre.
function setMap(v) {
  if (darkMode() !== (v === 'dark')) setDarkMode(v === 'dark');
  if (v === 'dark') styleChanged(); else setMapStyle(v);
}
// Les choix en images : [valeur, nom], lire, poser. L'image d'une valeur : img/looks/<famille>-<valeur>.webp.
const FAMILIES = {
  map: { name: 'Carte', options: [...MAP_STYLES, ['dark', 'Mode sombre']], get: mapStyle, set: setMap },
  sea: { name: 'Mer', options: SEA_LOOKS, get: seaLook, set: setSeaLook },
  current: { name: 'Courants marins', options: CURRENT_LOOKS, get: currentLook, set: setCurrentLook, note: 'Ils ne changent pas la vitesse des navires. Quelques défis du Trident se jouent avec eux.' },
  view: { name: 'Navires sur la carte', options: [...MAP_SHIP_VIEWS].reverse(), get: mapShipView, set: setMapShipView },
  bar: { name: 'Barres autour de la carte', options: BAR_LOOKS, get: barLook, set: setBarLook },
  draw: { name: 'Dessin des navires', options: SHIP_STYLES, get: shipStyle, set: setShipStyle },
  face: { name: 'Portraits', options: FACE_STYLES, get: faceStyle, set: setFaceStyle },
};
// Les petits détails, allumés ou éteints. wait : sans effet sur la carte choisie, la ligne attend, et la raison est au survol.
const TOUCHES = {
  seasons: { name: 'Saisons', get: seasonsOn, set: setSeasonsOn, wait: () => (canShowSeasons() ? null : 'Pas de neige sur cette carte.') },
  night: { name: 'Nuit à l\'heure réelle', get: nightPicked, set: setNightShown, wait: () => (darkMode() ? 'En mode sombre, il fait nuit partout.' : null) },
  surf: { name: 'Écume sur les côtes', get: surfOn, set: setSurfOn },
  names: { name: 'Noms des pays', get: countryNamesOn, set: setCountryNamesOn },
  pen: { name: 'Trésographe', get: penOn, set: setPenOn },
};
const SETTINGS = { ...FAMILIES, ...TOUCHES };
// Les valeurs de chaque famille (tools/looks/pictures.mjs en prend l'image).
export const choices = () => Object.fromEntries(Object.entries(FAMILIES).map(([k, f]) => [k, f.options.map(([v]) => v)]));

// Les aspects tout prêts : un clic pose tous leurs réglages. Le premier est le jeu tel qu'on l'ouvre la première fois ; owner : les
// réglages du propriétaire (2026-12-24). Ce qu'un aspect ne nomme pas (courants, barres, noms des pays, plume) reste au goût du joueur.
const DAY = { seasons: true, night: false, surf: true };
export const LOOKS = [
  { id: 'chart', name: 'Carte marine', set: { map: 'seasons', sea: 'living', view: 'top', draw: 'fine', face: 'comic', ...DAY } },
  { id: 'owner', name: 'Choix du capitaine', set: { map: 'hd', sea: 'living', view: 'top', draw: 'fine', face: 'fine', ...DAY, night: true } },
  { id: 'console', name: 'Vieille console', set: { map: 'pixel', sea: 'small', view: 'side', draw: 'chunky', face: 'chunky', ...DAY } },
  { id: 'paper', name: 'Théâtre de papier', set: { map: 'paper', sea: 'pen', view: 'three', draw: 'fine', face: 'tattoo', ...DAY } },
  { id: 'night', name: 'Quart de nuit', set: { map: 'dark', sea: 'living', view: 'top', draw: 'fine', face: 'fine', surf: true } },
];
const wears = (look) => Object.entries(look.set).every(([k, v]) => SETTINGS[k].get() === v);
export function pose(set) { for (const [k, v] of Object.entries(set)) if (SETTINGS[k].get() !== v) SETTINGS[k].set(v); }

// ---------- Les images à cliquer ----------
export const pic = (cls, name) => h(`span.lk-pic.p-${cls}`, { style: { backgroundImage: `url(img/looks/${name}.webp)` } });
// La carte se redessine tout de suite ; le panneau, s'il est ouvert, montre ce qui est choisi.
function changed(app) { app.map.dirty = true; app.refresh(); }
export function tiles(label, cls, list, on, pick) {
  const grid = h(`div.lk-grid.g-${cls}`, { role: 'radiogroup', 'aria-label': label }, list.map((x) => h('button.lk-tile', {
    type: 'button', role: 'radio', onclick: () => { pick(x); grid.paint(); },
  }, [x.pic, h('span.lk-name', x.name)])));
  grid.paint = () => [...grid.children].forEach((b, i) => { const yes = on(list[i]); b.classList.toggle('on', yes); b.setAttribute('aria-checked', yes ? 'true' : 'false'); });
  grid.paint();
  return grid;
}
function family(app, k) {
  const { name, options, get, set, note } = FAMILIES[k];
  return [h('h3', name), tiles(name, k, options.map(([v, label]) => ({ v, name: label, pic: pic(k, `${k}-${v}`) })), (x) => x.v === get(), (x) => { if (x.v !== get()) { set(x.v); changed(app); } }), note ? h('p.muted.small', note) : null];
}
export const readyLooks = (app) => tiles('Aspects tout prêts', 'ready', LOOKS.map((look) => ({ look, name: look.name, pic: h('span.lk-both', [pic('ready', `look-${look.id}`), pic('who', `who-${look.id}`)]) })), (x) => wears(x.look), (x) => { pose(x.look.set); changed(app); });
// Le bouton du menu ☰ : les aspects côte à côte.
export const looksButton = (onclick) => h('button.lk-open', { type: 'button', onclick }, [h('span.lk-strip', LOOKS.map((look) => pic('ready', `look-${look.id}`))), h('b', [h('span', 'Changer l\'apparence du jeu'), h('span', '→')])]);

function touch(app, { name, get, set, wait }) {
  const row = choice(name, YES_NO, get, (v) => { set(v); changed(app); }), why = wait?.();
  if (why) { row.classList.add('off'); row.title = why; for (const b of row.querySelectorAll('button')) b.disabled = true; }
  return row;
}
// Une couleur de la carte choisie veut dire quelque chose (pixel, papier découpé, politique) : sa légende, sous les cartes.
const legend = () => h('div.lk-key', mapKey(mapStyle()).map(([color, label, hatch]) => h('span.menu-key-item', [h('span.menu-key-sw', { class: hatch ? 'hatch' : null, style: { backgroundColor: color } }), label])));

// ---------- Le panneau ----------
const gamePage = (app) => h('div.lk-page', [
  h('h3', 'Aspects tout prêts'), readyLooks(app),
  ...family(app, 'map'), legend(),
  ...family(app, 'sea'), ...family(app, 'current'), ...family(app, 'bar'),
  h('div.lk-two', [h('div.lk-view', family(app, 'view')), h('div.lk-draw', family(app, 'draw'))]),
  h('div.lk-two', [h('div', family(app, 'face')), h('div.lk-touches', [h('h3', 'Petits détails'), ...Object.values(TOUCHES).map((t) => touch(app, t))])]),
]);
// Votre compagnie : ce qui se choisissait seulement en commençant une partie. Les couleurs des autres compagnies sont prises.
function companyPage(app) {
  const c = app.company(), taken = new Set(app.state.companies.filter((o) => o !== c).map((o) => o.color));
  const set = (k, v) => app.act(() => { c[k] = v; app.map.dirty = true; });
  return h('div.lk-page', [
    h('h3', 'Votre capitaine'), moodGrid(c, set),
    h('h3', 'Votre couleur'), colorGrid(c, taken, set),
    h('h3', 'Votre emblème'), emblemGrid(c, set),
  ]);
}
export const looksPanel = (app) => ({ title: 'L\'apparence du jeu', tabs: [['jeu', 'Le jeu', () => gamePage(app)], ['compagnie', 'Votre compagnie', () => companyPage(app)]] });
