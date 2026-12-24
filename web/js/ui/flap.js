// Les plaques à bascule de la barre du haut (choix du propriétaire, 2026-12-24 : « black moving tiles for the moving parts ») :
// un tableau des départs. Tout ce qui change (argent, date, nouvelles, touches du temps) est écrit en ivoire sur une plaque
// noire, qui bascule quand son texte change ; ce qui ne change pas est imprimé sur le ruban. Une information = une plaque.
// Rien ne paraît ni ne disparaît d'un coup : une plaque bascule, glisse ou se déroule. Animations coupées (☰ → Animations) :
// le texte change sur place. Style : « Plaques » dans css/style.css.
// Le texte d'une plaque est déjà traduit (tr) et l'élément porte data-no-tr : la bascule en montre deux moitiés à la fois.
import { h } from './dom.js';
import { animationsOn } from './motion.js';

const FLAP = {
  ms: 330,        // une bascule (les deux moitiés, voir @keyframes flap-down et flap-up)
  wave: 28,       // d'une plaque à la suivante, de droite à gauche
  unroll: 360,    // une plaque ou un cadre se déroule, ou s'enroule
  spin: [4, 3],   // une grosse somme : tours du premier chiffre, puis de plus par chiffre
  step: [92, 1.1], // ms entre deux tours, et le ralenti vers la fin (× tour²)
};
const THIN = /[.,\s\u202f\u00a0]/; // signes étroits : une plaque plus mince
const FACES = new WeakMap();       // plaque → { shown, want, busy }, chaque face : { key, build, cls }

const moving = () => animationsOn() && !document.hidden;
const face = (f, part = '') => h('span', { class: `${f.cls} ${part}` }, f.build ? f.build() : f.key);
const halves = (a, b) => [face(b, 'hi'), face(a, 'lo'), face(a, 'hi fa'), face(b, 'lo fb')]; // l'ancienne moitié tombe sur la nouvelle

// Écrit une plaque. key dit tout ce qu'elle montre (elle ne bascule que s'il change) ; build : son contenu, refait pour
// chaque moitié (sinon key est le texte) ; cls : 'iv' pour la face ivoire ; wait : retard ; quiet : sans bascule.
export function flap(el, key, { build = null, cls = '', wait = 0, quiet = false } = {}) {
  let f = FACES.get(el);
  if (!f) FACES.set(el, f = {});
  if (f.want?.key === key && f.want.cls === cls) return;
  f.want = { key, build, cls };
  if (f.busy) return; // elle bascule : la suite à la fin
  if (!f.shown || quiet || !moving()) { f.shown = f.want; el.replaceChildren(face(f.shown)); return; }
  f.busy = true;
  setTimeout(() => {
    const b = f.want;
    el.replaceChildren(...halves(f.shown, b));
    setTimeout(() => land(el, f, b), FLAP.ms);
  }, wait);
}
// La plaque est tombée ; si son texte a encore changé pendant ce temps, elle repart.
function land(el, f, b) {
  const next = f.want;
  f.shown = f.want = b;
  f.busy = false;
  el.replaceChildren(face(b));
  if (next !== b) flap(el, next.key, next);
}

// Une rangée de plaques, un signe chacune (somme, date). Le nombre de plaques suit le texte : elles entrent et sortent par la gauche.
export function cells(row, text, cls = '') {
  if (row.flapText === `${cls}${text}`) return;
  const kids = fitCells(row, text, cls);
  kids.forEach((e, i) => flap(e, text[i], { cls, wait: (kids.length - 1 - i) * FLAP.wave }));
}
function fitCells(row, text, cls = '') {
  const first = row.flapText == null, live = [...row.children].filter((e) => !e.classList.contains('gone'));
  row.flapText = `${cls}${text}`;
  row.setAttribute('aria-label', text);
  while (live.length < text.length) {
    const e = h('span.flap', { class: first ? null : 'new', 'aria-hidden': 'true' });
    if (!first) flap(e, '');
    if (live[0]) live[0].before(e); else row.append(e);
    live.unshift(e);
  }
  while (live.length > text.length) {
    const e = live.shift();
    if (!moving()) { e.remove(); continue; }
    e.classList.add('gone');
    setTimeout(() => e.remove(), FLAP.unroll);
  }
  live.forEach((e, i) => e.classList.toggle('thin', THIN.test(text[i])));
  return live;
}
// Une grosse somme : les chiffres défilent et s'arrêtent de gauche à droite. clack : le bruit d'un chiffre qui s'arrête.
// Rend combien défilent, et en combien de ms le dernier s'arrête.
export function spin(row, text, clack, cls = '') {
  if (row.flapText === `${cls}${text}`) return { n: 0, ms: 0 };
  if (row.flapText == null || !moving()) { if (row.flapText != null) clack(); cells(row, text, cls); return { n: 0, ms: 0 }; }
  let k = 0, ms = 0;
  fitCells(row, text, cls).forEach((e, i) => {
    const f = FACES.get(e), c = text[i];
    if (!/\d/.test(c) || f.busy) { flap(e, c, { cls }); return; }
    const turns = FLAP.spin[0] + FLAP.spin[1] * k++, pause = (n) => FLAP.step[0] + n * n * FLAP.step[1];
    ms = k * 18;
    for (let n = 1; n < turns; n++) ms += pause(n);
    let a = f.shown, j = 0;
    f.busy = true;
    f.want = { key: c, build: null, cls };
    e.classList.add('quick');
    const step = () => {
      j++;
      const b = j === turns ? f.want : { key: String((+a.key + 1 + Math.floor(Math.random() * 8)) % 10 || 0), build: null, cls };
      e.replaceChildren(...halves(a, b));
      a = b;
      if (j < turns) { setTimeout(step, pause(j)); return; }
      clack();
      setTimeout(() => { e.classList.remove('quick'); land(e, f, b); }, 110);
    };
    setTimeout(step, k * 18);
  });
  return { n: k, ms };
}

// Un cadre de la barre entre ou sort : il se déroule en poussant ses voisins, ou s'enroule. quiet : tout de suite (une partie s'ouvre).
export function unroll(el, on, quiet = false) {
  if ((el.dataset.open === '1') === on) return;
  el.dataset.open = on ? '1' : '';
  el.getAnimations().forEach((a) => a.cancel());
  el.hidden = false;
  if (quiet || !moving() || !el.offsetWidth) { el.hidden = !on; return; }
  const gap = parseFloat(getComputedStyle(el.parentElement).columnGap) || 0;
  const shut = { width: '0px', marginLeft: `${-gap}px`, overflow: 'hidden' }, open = { width: `${el.offsetWidth}px`, marginLeft: '0px', overflow: 'hidden' };
  const a = el.animate(on ? [shut, open] : [open, shut], { duration: FLAP.unroll, easing: 'ease-in-out' });
  if (!on) a.onfinish = () => { if (!el.dataset.open) el.hidden = true; };
}

// Un cadre entier se retourne (la promesse d'une nouvelle année) : swap() change son contenu quand il est sur la tranche.
export function turnOver(el, swap) {
  if (!moving() || !el.offsetWidth) { swap(); return; }
  el.animate([{ transform: 'none' }, { transform: 'perspective(400px) rotateX(-90deg)' }], { duration: FLAP.ms / 2, easing: 'ease-in' }).onfinish = () => {
    swap();
    el.animate([{ transform: 'perspective(400px) rotateX(90deg)' }, { transform: 'none' }], { duration: FLAP.ms / 2, easing: 'ease-out' });
  };
}

// La largeur que prend un contenu sur une plaque de la classe donnée (les plaques larges ont leur largeur écrite : elle glisse).
let ruler = null;
const WIDE = new Map();
export function widthOf(cls, key, build) {
  const id = `${cls}|${key}`;
  let w = WIDE.get(id);
  if (w == null) {
    if (!ruler) document.getElementById('hud').append(ruler = h('span.flap-ruler', { 'data-no-tr': '', 'data-no-name': '', 'aria-hidden': 'true' }));
    ruler.className = `flap-ruler ${cls}`;
    ruler.replaceChildren(h('span.flap', [h('span', build())]));
    w = Math.ceil(ruler.offsetWidth);
    if (!w) return 0; // barre cachée : mesurée plus tard
    if (WIDE.size > 600) WIDE.clear();
    WIDE.set(id, w);
  }
  return w;
}
// Les polices arrivent après la première mesure : on recommence.
document.fonts?.ready.then(() => WIDE.clear());
