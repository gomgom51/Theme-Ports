// Les images vivantes dans les panneaux (choix du propriétaire, 2026-12-22) : la mer d'un navire en route (livingsea.js), son
// quai quand il est au port, la cale sèche de l'onglet Chantier (livingdock.js) et le port (livingharbour.js), dessinés en continu, 30 images par seconde, sur une seule toile
// WebGL que le panneau affiché reprend à chaque rafraîchissement. Sans carte graphique (WebGL 2), sur une machine trop lente
// (SLOW) ou animations coupées (☰ → Animations), le jeu garde ses images fixes.
import { h } from './dom.js';
import { animationsOn } from './motion.js';
import { nightShown } from './mapambient.js';
import { Stage } from './livingstage.js';
import { SeaScene } from './livingsea.js';
import { HarbourScene } from './livingharbour.js';
import { DockScene } from './livingdock.js';

const FRAME_MS = 32;
const DAY_SECONDS = 360; // un jour de l'image dure six minutes : un jour du jeu passe en 1 à 8 s, elle clignoterait
const START_HOUR = 9; // l'heure de Greenwich au lancement

const SLOW = { ms: 110, frames: 90 }; // moins de 9 images par seconde en moyenne : la machine peine, le jeu reprend ses images fixes

let stage = null, broken = false, cur = null, raf = 0, last = 0, pace = FRAME_MS, drawn = 0;

export const sharedStage = () => getStage(); // la même toile, pour les quais des compagnies (ui/quays.js)
function getStage() {
  if (stage || broken) return stage;
  try {
    stage = new Stage(h('canvas', { 'aria-hidden': 'true' }));
    stage.canvas.addEventListener('webglcontextlost', () => { broken = true; stage = null; }); // l'image fixe revient au rafraîchissement suivant
  } catch (e) { broken = true; console.warn('Images vivantes : ', e.message); }
  return stage;
}

// L'heure qu'il fait dans l'image, à cette longitude. Avec la nuit affichée sur la carte (☰ → Affichage), c'est la même
// que sur la carte, l'heure réelle. Au-delà du cercle polaire, en plein hiver, il ne fait pas jour : midi est un crépuscule.
function hourAt(lon, lat, t) {
  const now = new Date(), gmt = nightShown() ? now.getUTCHours() + now.getUTCMinutes() / 60 : START_HOUR + (performance.now() / 1000 / DAY_SECONDS) * 24;
  const hour = (((gmt + lon / 15) % 24) + 24) % 24, day = Math.floor(t / 24) % 365;
  const polar = lat > 66.5 && (day > 325 || day < 20);
  return polar ? 24 - 3.6 * Math.max(0, Math.cos(((hour - 12) / 24) * 2 * Math.PI)) : hour;
}

function step(now) {
  if (!cur?.el.isConnected) { raf = 0; return; }
  raf = requestAnimationFrame(step);
  if (document.hidden || now - last < FRAME_MS || !stage) return;
  const gap = now - last, dt = cur.fresh ? 0 : Math.min(0.1, gap / 1000);
  if (!cur.fresh && gap < 500) pace += (gap - pace) * 0.04; // au-delà : fenêtre cachée ou chargement
  if (++drawn > SLOW.frames && pace > SLOW.ms) { broken = true; stage = null; return; }
  last = now;
  stage.t += dt;
  try {
    if (cur.scene.size) stage.size(...cur.scene.size);
    if (cur.scene.size || stage.fit(cur.el, cur.scene.want())) { cur.scene.frame(stage, dt, hourAt); cur.fresh = false; cur.show?.(stage.canvas); }
  } catch (e) { broken = true; stage = null; console.error(e); } // jamais de panneau bloqué pour une image
}

// Le cadre d'une image vivante, ou null (le jeu montre alors son image fixe). La même scène continue d'un rafraîchissement
// à l'autre tant que `key` et la partie ne changent pas.
function living(app, cls, key, title, make) {
  if (!animationsOn() || !getStage()) return null;
  const same = cur?.key === key && cur.state === app.state, el = h(`div.living.${cls}`, { role: 'img', 'aria-label': title, title }, [stage.canvas]);
  cur = { key, el, state: app.state, scene: same ? cur.scene : make(), fresh: !same };
  if (!raf) raf = requestAnimationFrame(step);
  return el;
}
/** La vue par la fenêtre du bureau (officeview.js) : peinte sur la même toile, à sa taille à elle (size), que show(toile) recopie
 * derrière la pièce (officeroom.js), dans el. Rend faux quand le jeu montre ses images fixes. */
export function livingWindow(app, key, el, make, show) {
  if (!animationsOn() || !getStage()) return false;
  const same = cur?.key === key && cur.state === app.state;
  cur = { key, el, show, state: app.state, scene: same ? cur.scene : make(), fresh: !same };
  if (same) show(stage.canvas); // le panneau se redessine : la vue reste, sans clignoter
  if (!raf) raf = requestAnimationFrame(step);
  return true;
}
export const livingSea = (app, ship, title) => living(app, 'living-sea', `sea:${ship.id}:${ship.voyage.from}:${ship.voyage.to}`, title, () => new SeaScene(app, ship));
export const livingBerth = (app, ship, title) => living(app, 'living-sea', `quay:${ship.id}:${ship.port}`, title, () => new HarbourScene(app, ship.port, ship));
// Le film de l'entrée en cale se joue une fois par escale : un navire ne compte ses heures de mer qu'en mer.
const docked = new Map();
export function livingDock(app, ship, title) {
  const call = `${ship.name}:${ship.port}:${Math.round((ship.hours?.laden || 0) + (ship.hours?.ballast || 0))}`;
  return living(app, 'living-sea', `dock:${ship.id}:${call}`, title, () => new DockScene(app, ship.port, ship, { docked: docked.get(ship.id) === call, onDry: () => docked.set(ship.id, call) }));
}
export const livingHarbour = (app, port, title) => living(app, 'living-harbour', `port:${port}`, title, () => new HarbourScene(app, port));
