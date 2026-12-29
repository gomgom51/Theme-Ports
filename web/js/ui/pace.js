// Le rythme des images (choix du propriétaire, 2026-12-29) : le jeu s'en tient à 60 images par seconde, même sur un écran de 144
// ou 240 Hz qui en demandait autant ; le joueur peut suivre son écran (☰ → Affichage → Images par seconde). La carte ralentit
// quand rien n'y presse : 30 quand le temps est arrêté, 15 derrière un film ou une fenêtre. Dès que le joueur la déplace, ou que
// quelque chose y change, elle reprend le rythme entier.
// nextFrame remplace requestAnimationFrame dans la boucle du jeu et les films : tous avancent sur le même battement.
import { KEYS, read, write } from './storage.js';

export const PACE = { normal: 60, paused: 30, behind: 15 }; // images par seconde
// Un écran ne montre une image qu'à ses propres instants : à 144 Hz, 60 images par seconde tomberaient tantôt sur deux, tantôt sur
// trois rafraîchissements, et tout avancerait par saccades. On accepte une image un peu en avance (`SLACK` d'un rafraîchissement)
// pour rester régulier : 72 par seconde à 144 Hz, 60 à 120 ou 240, 55 à 165, et chaque image d'un écran de 60 ou 75.
const SLACK = 0.45;
const early = (every, step) => every - SLACK * Math.min(every, step);

export const RATES = [['60', '60'], ['max', 'celles de l\'écran']];
export const frameRate = () => (read(KEYS.fps) === 'max' ? 'max' : '60');
let full = frameRate() === 'max';
export function setFrameRate(v) { full = v === 'max'; write(KEYS.fps, v); }

// L'intervalle entre deux rafraîchissements de l'écran (ms) : le plus court vu récemment.
let screen = 1000 / 60, shortest = Infinity, seen = 0, before = 0;
function watchScreen(now) {
  const gap = now - before;
  before = now;
  if (gap > 3) shortest = Math.min(shortest, gap); // plus court : deux images du même instant (Firefox)
  if (++seen < 60 || shortest === Infinity) return;
  screen = shortest; shortest = Infinity; seen = 0;
}

let queue = [], asked = false, last = -Infinity;
function beat(now) {
  watchScreen(now);
  if (!full && now - last < early(1000 / PACE.normal, screen)) { requestAnimationFrame(beat); return; }
  last = now; asked = false;
  const run = queue;
  queue = [];
  // Une erreur dans l'un n'arrête pas les autres ; elle est signalée comme si le navigateur l'avait appelé (ui/safetynet.js).
  for (const f of run) try { f(now); } catch (e) { setTimeout(() => { throw e; }); }
}
/** Comme requestAnimationFrame, au rythme choisi par le joueur. */
export function nextFrame(run) {
  queue.push(run);
  if (!asked) { asked = true; requestAnimationFrame(beat); }
}

// La carte : due, à ce rythme-là ? step : le temps écoulé depuis la dernière image du jeu (ms).
let mapAt = -Infinity;
export function mapDue(now, step, fps) {
  if (fps && now - mapAt < early(1000 / fps, step)) return false;
  mapAt = now;
  return true;
}
