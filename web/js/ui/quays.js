// Les quais des compagnies en images (pages des victoires, ui/companylot.js et ui/roadlot.js ; fenêtre de l'offre, ui/companyoffer.js),
// peints à tour de rôle sur la toile vivante du jeu (ui/living.js), chacun recopié dans la sienne. Animations coupées, machine trop
// lente ou sans carte graphique : chaque quai est peint une fois, et seulement repeint quand sa compagnie change.
import { h } from './dom.js';
import { pixelRatio } from './scale.js';
import { nextFrame } from './pace.js';
import { animationsOn } from './motion.js';
import { emblemMask, shipStyle } from './pixelship.js';
import { levelOf, shipsOf } from '../sim/core.js';
import { sharedStage } from './living.js';
import { FlatStage } from './flatstage.js';
import { CompanyScene } from './companyquay.js';

const SLOW = { ms: 110, frames: 60 }; // moins de 9 images par seconde : on s'arrête sur la dernière
const views = new Map(); // clé → { cv, scene } ; vidé dès que plus aucun n'est à l'écran
let game = null, running = false, turn = 0, last = 0, flat = null, pace = 32, drawn = 0, slow = false;
const still = () => slow || !animationsOn() || !sharedStage();

function paint(v, st, dt) {
  const box = v.cv.parentElement, cw = box?.clientWidth, ch = box?.clientHeight;
  if (!cw || !ch) return;
  const r = pixelRatio(), dev = Math.max(1, Math.round((cw * r) / v.scene.want())), W = Math.ceil((cw * r) / dev), H = Math.ceil((ch * r) / dev);
  st.size(W, H); st.t = v.t += dt;
  v.scene.frame(st, dt, (lon) => 9.5 + ((lon + 180) / 360) * 6); // en plein jour : l'image se lit
  if (v.cv.width !== W || v.cv.height !== H) Object.assign(v.cv, { width: W, height: H });
  Object.assign(v.cv.style, { width: `${(W * dev) / r}px`, height: `${(H * dev) / r}px` });
  v.cv.getContext('2d').drawImage(st.canvas, 0, 0); v.seen = v.sign; v.wide = cw;
}
function step(now) {
  running = false;
  const list = [...views.values()].filter((v) => v.cv.isConnected), fixed = still(), due = list.filter((v) => v.seen !== v.sign || v.wide !== v.cv.parentElement.clientWidth);
  if (!list.length) { views.clear(); return; }
  if (fixed && !due.length) return;
  run();
  if (document.hidden || (now - last < 32 && !due.length)) return;
  const gap = now - last; last = now;
  if (!fixed && !due.length && gap < 500) { pace += (gap - pace) * 0.04; if (++drawn > SLOW.frames && pace > SLOW.ms) slow = true; }
  const deal = views.get('deal'), v = due[0] || (deal?.cv.isConnected ? deal : list[turn++ % list.length]); // sous la fenêtre de l'offre, les autres attendent
  const dt = fixed || !v.at ? 0 : Math.min(0.3, (now - v.at) / 1000); v.at = now;
  try { paint(v, sharedStage() || (flat ||= new FlatStage()), dt); } catch (e) { v.seen = v.sign; slow = true; console.error(e); } // jamais de page bloquée pour une image
}
const run = () => { if (!running) { running = true; nextFrame(step); } };

// Une image vivante de plus sur la même toile : make() donne sa scène, une fois ; sign : ce qui la fait repeindre.
export function sceneView(app, key, sign, make) {
  if (game !== app.state) { views.clear(); game = app.state; }
  let v = key === 'deal' ? null : views.get(key);
  if (!v) views.set(key, v = { cv: h('canvas', { 'aria-hidden': 'true' }), scene: make(), t: 3 + views.size * 41, moved() { v.sign += '.'; run(); } });
  if (v.base !== sign) { v.base = v.sign = sign; v.scene.shipsAt = -9; }
  run();
  return v;
}
/** Le quai d'une compagnie : { cv, scene }. flag : la compagnie dont le mât porte les couleurs, une fois rachetée ; key : 'deal' pour la
 * fenêtre de l'offre, un quai neuf à chaque fois. sea : la part de la hauteur laissée en eau devant le quai (les trophées de la légende). climb (scene) : le pavillon de l'acheteur, qui monte (moved()). */
export function quayView(app, c, { flag = null, key = c.id, sea = 0 } = {}) {
  const sign = [shipStyle(), !!emblemMask(c.logo, 12, 9), flag?.id, levelOf(c), c.color, c.logo, ...shipsOf(app.state, c.id).map((s) => s.id)].join();
  const v = sceneView(app, key, sign, () => new CompanyScene(app, c, { sea }));
  v.scene.flag = flag;
  return v;
}
