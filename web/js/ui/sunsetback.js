// Le couchant du film d'ouverture reste derrière l'accueil, la nouvelle partie, le chargement et la fin de partie, à la place de
// la carte délavée (choix du propriétaire, 2026-12-24). Un seul film (sunsetfilm.js) pour l'intro et pour ces écrans : quand
// l'intro finit, le menu se pose dessus et le cargo continue sa route, sans coupure. La feuille de style le montre tant
// qu'un de ces écrans est là (#screen) ; ici, on le dessine. Choisir son port d'attache garde la carte : on y voit le port.
import { h } from './dom.js';
import { reducedMotion } from './motion.js';
import { SunsetFilm, SAIL_SECONDS } from './sunsetfilm.js';

const SAIL_MS = 30; // 30 images par seconde suffisent à des pixels de cette taille, tant que le cargo navigue
const REST_MS = 60; // puis la moitié : il ne reste que l'eau, les lampes et les mouettes
const DUSK = 6; // sans l'intro, le film commence là (secondes) : déjà éclairé, une partie des lampes allumées

let box = null, film = null, raf = 0, last = 0;
let start = null, sail = null; // l'heure du lever de rideau ; celle du départ du cargo, ou null : à quai
let ahead = false; // pendant l'intro, le film passe devant le menu

const wanted = () => ahead || !!document.querySelector('#screen:is(.title, .setup:not(.ports)):not([hidden])');
export const sunsetShown = () => !!box && wanted();
const since = (from, now) => Math.max(0, now - from) / 1000;

function paint(now) {
  if (reducedMotion()) film.draw(DUSK, null); // animations coupées : une image fixe, le cargo à quai
  else film.draw(since(start, now), sail == null ? null : since(sail, now));
}
function frame(now) {
  if (!wanted() || reducedMotion()) { raf = 0; return; }
  raf = requestAnimationFrame(frame);
  if (now - last < (sail != null && since(sail, now) < SAIL_SECONDS ? SAIL_MS : REST_MS)) return;
  last = now;
  paint(now);
}
// Appelé à chaque écran (screens.js) : si le film tourne déjà, il continue.
export function showSunset() {
  if (!box) {
    const canvas = h('canvas.intro-canvas.unzoom'); // au pixel de l'écran, hors du zoom de l'interface
    document.body.append(box = h('div.sunset', { 'aria-hidden': 'true' }, [canvas]));
    film = new SunsetFilm(canvas);
    window.addEventListener('resize', () => { if (wanted()) { film.fit(); paint(performance.now()); } });
  }
  if (!wanted() || raf) return;
  film.fit(); // la fenêtre a pu changer pendant la partie
  start ??= performance.now() - DUSK * 1000;
  paint(performance.now());
  if (!reducedMotion()) raf = requestAnimationFrame(frame);
}
// La partie commence : le cargo sera de nouveau à quai la prochaine fois.
export function dockSunset() { start = sail = null; }

// L'intro (intro.js) : le film repart de son lever de rideau, devant le menu ; leave() le rend au menu.
export function openSunset() {
  start = performance.now(); sail = null; ahead = true;
  showSunset();
  box.classList.add('ahead');
  return {
    sail: () => { sail = performance.now(); },
    leave: () => { ahead = false; box.classList.remove('ahead'); },
  };
}
