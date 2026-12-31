// Le menu de l'alerte du courtier (onglet Occasion ; choix du propriétaire 2026-12-21, maquette B) : un bouton montre le
// choix (image du navire et nom) ; il ouvre sous le formulaire les catégories à gauche (les mots des étiquettes de
// l'onglet Neuf, au singulier : « Porte-conteneurs » ne se traduirait pas deux fois) et, à droite, les navires de la
// catégorie du plus petit au plus grand (en tonnes, le premier chiffre de chaque carte du courtier), avec leur image, ce
// qui est en vente aujourd'hui et combien la compagnie en a déjà. En tête de chaque catégorie, « Tous les … » pose
// l'alerte sur toute la catégorie (sim/brokeralerts.js addBrokerAlert, { cat }).
// Le panneau se redessine souvent (code-health, règle 11) : ouvert ou non, catégorie montrée et choix vivent dans app.form
// (alertMenu, alertCat, alertPick). Un clic ailleurs ou Échap le ferme.
import { h, tonnes } from './dom.js';
import { shipMarkup } from './shipart.js';
import { LISTING_COLOR } from './sceneship.js';
import { SHIP_TYPES, SHIP_CATEGORIES } from '../data/ships.js';
import { shipsOf } from '../sim/core.js';

// Les navires d'une catégorie, du plus petit au plus grand.
const bySize = (cat) => Object.keys(SHIP_TYPES).filter((id) => SHIP_TYPES[id].category === cat).sort((a, b) => SHIP_TYPES[a].dwt - SHIP_TYPES[b].dwt);
const catOf = (pick) => (SHIP_TYPES[pick] ? SHIP_TYPES[pick].category : pick);

// Le nom d'un choix : un modèle (« Pétrolier Aframax ») ou une catégorie (« Tous les pétroliers »). Une alerte posée se
// lit de même (alertLabel(a.type || a.cat)).
export const alertLabel = (pick) => (SHIP_TYPES[pick] ? SHIP_TYPES[pick].name : SHIP_CATEGORIES[pick] || pick);

// L'image d'un modèle, dans la livrée grise des annonces (scène du courtier, sceneship.js).
const thumb = (id) => h('span.ba-thumb', { html: shipMarkup(id, { slot: 'thumb', sky: false, color: LISTING_COLOR, seed: id, condition: 85, age: 8 }) });

// ---------- Fermeture : un clic hors du menu, Échap ----------
let watching = null; // l'app dont le menu est ouvert
function unwatch() {
  if (!watching) return;
  watching = null;
  document.removeEventListener('pointerdown', outside, true);
  document.removeEventListener('keydown', onKey, true);
}
// Pas de refresh ici : le panneau redessiné avant le clic avalerait le bouton visé (« Créer l'alerte »). L'état passe à
// fermé et le menu quitte l'écran ; le prochain refresh dessine la même chose.
function shut() {
  const app = watching;
  unwatch();
  if (!app) return;
  app.form.alertMenu = false;
  document.querySelectorAll('.ba-menu').forEach((e) => e.remove());
  document.querySelectorAll('.ba-pick').forEach((e) => { e.classList.remove('open'); e.setAttribute('aria-expanded', 'false'); });
}
const outside = (e) => { if (!e.target.closest?.('.ba-menu, .ba-pick')) shut(); };
const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); shut(); } };
function watch(app) {
  if (watching) { watching = app; return; }
  watching = app;
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('keydown', onKey, true);
}

// Le bouton du choix et, ouvert, le menu. pick : le choix actuel ; forSale : les annonces ouvertes à la compagnie.
export function alertPicker(app, pick, forSale) {
  const open = !!app.form.alertMenu;
  if (open) watch(app); else unwatch();
  const shownCat = SHIP_CATEGORIES[app.form.alertCat] ? app.form.alertCat : catOf(pick);
  const choose = (p) => { app.form.alertPick = p; app.form.alertMenu = false; app.refresh(); };
  const button = h('button.ba-pick', {
    type: 'button', class: open ? 'open' : '', 'aria-haspopup': 'listbox', 'aria-expanded': open ? 'true' : 'false', 'aria-label': 'Navire de l\'alerte',
    onclick: () => { app.form.alertMenu = !app.form.alertMenu; app.form.alertCat = null; app.refresh(); }, // shut() a pu fermer sans redessiner
  }, [SHIP_TYPES[pick] ? thumb(pick) : null, h('span.ba-pick-name', alertLabel(pick)), h('span.type-caret', '▾')]);
  if (!open) return [button];
  const count = (ids) => forSale.filter((l) => ids.includes(l.type)).length;
  // Ce que la compagnie a déjà de ce modèle ou de cette catégorie (demande du propriétaire 2026-12-21).
  const fleet = shipsOf(app.state, app.company().id);
  const mine = (ids) => { const n = fleet.filter((s) => ids.includes(s.type)).length; return n ? h('span.ba-mine', ` · ${n} dans votre flotte`) : null; };
  const sale = (n) => (n ? h('span.tag.good', `${n} à vendre`) : h('span.ba-none', 'aucun'));
  const ids = bySize(shownCat);
  const T0 = SHIP_TYPES[ids[0]], T1 = SHIP_TYPES[ids[ids.length - 1]];
  const row = (p, art, name, sub, ofType) => h('button.ba-row', { type: 'button', role: 'option', class: p === pick ? 'on' : '', 'aria-selected': p === pick ? 'true' : 'false', onclick: () => choose(p) }, [
    art, h('span.ba-row-main', [h('b', name), h('small', [sub, mine(ofType)])]), sale(count(ofType)),
  ]);
  const menu = h('div.ba-menu', [
    h('div.ba-cats', Object.keys(SHIP_CATEGORIES).map((c) => h('button.ba-cat', {
      type: 'button', class: c === shownCat ? 'on' : '', onclick: () => { app.form.alertCat = c; app.refresh(); },
    }, [h('span', c), h('small', String(bySize(c).length))]))),
    h('div.ba-models', { role: 'listbox', 'aria-label': shownCat }, [
      h('div.ba-models-head', [h('span', 'Du plus petit au plus grand'), h('span', 'En vente')]),
      row(shownCat, h('span.ba-thumb.ba-all', '🔔'), SHIP_CATEGORIES[shownCat], `${tonnes(T0.dwt)} à ${tonnes(T1.dwt)}`, ids),
      ...ids.map((id) => row(id, thumb(id), SHIP_TYPES[id].name, tonnes(SHIP_TYPES[id].dwt), [id])),
    ]),
  ]);
  return [button, menu];
}
