// Largeur du panneau latéral : environ 40 % de l'écran par défaut, et une poignée de laiton sur son bord
// gauche (le panneau est un tiroir) pour l'élargir ou le rétrécir à la main. La largeur choisie est retenue ;
// un double-clic sur la poignée revient à la largeur par défaut. Le Bureau (body.room-open) a sa propre largeur,
// plus grande, pour que sa pièce s'étale ; la recherche de ports (body.narrow-open) une largeur plus étroite, pour
// laisser la carte où ses ports s'allument : la poignée règle chacune à part. Largeurs en px de l'interface (zoom de ui/scale.js).

import { toLocal, viewport } from './scale.js';
import { KEYS, read, write, remove } from './storage.js';

const MIN = 460;      // px : en dessous, les fiches se replient mal
const MAP_MIN = 420;  // px : la carte garde toujours au moins cette largeur

const root = document.documentElement;
const px = (v) => parseFloat(getComputedStyle(root).getPropertyValue(v)) || 0;

// Pas plus large que sur un écran 16:9 de même hauteur : sur un ultralarge (32:9), l'interface garde la taille du
// 16:9 et la carte prend le reste (ui/scale.js) ; un panneau étiré sur 3 000 px repoussait les listes sous l'écran.
function maxWidth() { const v = viewport(); return Math.min(v.w, v.h * 16 / 9) - px('--rail-w') - 24 - MAP_MIN; }
const current = () => (document.body.classList.contains('room-open') ? 'room' : document.body.classList.contains('narrow-open') ? 'narrow' : 'panel');
const SIZES = { panel: ['--panel-w', KEYS.panelWidth], room: ['--panel-room-w', KEYS.panelRoomWidth], narrow: ['--panel-narrow-w', KEYS.panelNarrowWidth] };
function apply(w, which = current()) {
  const v = SIZES[which][0];
  if (!w) { root.style.removeProperty(v); return; }
  root.style.setProperty(v, `${Math.round(Math.max(MIN, Math.min(maxWidth(), w)))}px`);
}
function load(which) { return +read(SIZES[which][1]) || 0; }
function save(w, which = current()) { const k = SIZES[which][1]; if (w) write(k, Math.round(w)); else remove(k); }

// La poignée se cache pendant que le tiroir sort (elle apparaît quand il est en place).
let grip = null, token = 0;
export function gripAfter(done) {
  if (!grip || !done) return;
  const t = ++token;
  grip.classList.add('waiting');
  done.catch(() => {}).then(() => { if (t === token) grip.classList.remove('waiting'); });
}

export function initPanelSize(onResize) {
  for (const which of Object.keys(SIZES)) apply(load(which), which);
  grip = document.createElement('div');
  grip.className = 'panel-grip';
  grip.innerHTML = '<span class="panel-pull"></span>';
  grip.firstChild.title = 'Glisser pour élargir · double-clic : largeur d\'origine'; // la bulle se pose près de la poignée
  document.body.append(grip);
  let drag = null;
  grip.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const panel = document.getElementById('panel');
    drag = { right: panel.getBoundingClientRect().right, w: 0 };
    grip.setPointerCapture(e.pointerId);
    document.body.classList.add('panel-resizing');
    e.preventDefault();
  });
  grip.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.w = toLocal(drag.right - e.clientX); // coordonnées de l'écran → px de l'interface
    apply(drag.w);
    onResize?.();
  });
  const end = () => {
    if (!drag) return;
    if (drag.w) save(px(SIZES[current()][0]));
    drag = null;
    document.body.classList.remove('panel-resizing');
  };
  grip.addEventListener('pointerup', end);
  grip.addEventListener('pointercancel', end);
  grip.addEventListener('dblclick', () => { apply(0); save(0); onResize?.(); });
  const refit = () => { for (const which of Object.keys(SIZES)) { const w = load(which); if (w) apply(w, which); } };
  window.addEventListener('resize', refit);
  window.addEventListener('uiscale', refit);
}
