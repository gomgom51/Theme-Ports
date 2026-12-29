// L'hôte de passage à l'écran (doc 19) : les lumières s'éteignent (le 1er juin, le 15 septembre : ui/challenge.js), ou une petite
// image vient dans un coin de la carte (quand et pour dire quoi : ui/guestwords.js). Il se forme, une phrase, il repart ; pas de
// bouton, et il s'en va si on passe la souris dessus. Certaines phrases se disent (sons/passage-<n>-<langue>.mp3), les autres
// viennent avec un souffle ; le son commence LEAD secondes avant la phrase.
import { WORDS, fill } from '../data/guest.js';
import { frenchGrammar, getLang } from '../i18n.js';
import { h } from './dom.js';
import { ARRIVE, guest, LEAVE, loadGuest } from './guest.js';
import { animationsOn } from './motion.js';
import { pixelRatio } from './scale.js';

const LEAD = 1.7, WIND = 'passage-vent', AWAY = 'passage-fin', GAIN = 0.9;
const SAID = ['lighthouse', 'depth', 'questions', 'time', 'storm', 'drawer', 'seas', 'wind', 'waves', 'goodbye', 'ends', 'road', 'company', 'story']; // l'ordre des fichiers
const english = () => getLang() === 'en';
// La phrase dans la langue du joueur, une majuscule au début : elle s'écrit d'un bloc, l'écran ne la retraduit pas.
export const words = (key, ...vals) => { const s = fill(WORDS[key][english() ? 1 : 0], vals), t = english() ? s : frenchGrammar(s); return t[0].toUpperCase() + t.slice(1); };
const soundOf = (key) => { const n = SAID.indexOf(key); return n < 0 ? WIND : `passage-${n + 1}-${english() ? 'en' : 'fr'}`; };

// Une apparition sur cette toile ; p : où la phrase s'écrit. Rend { leave } ; `gone` quand tout est noir de nouveau.
function appear(app, { cv, p, side, key, text, at, gone, bye: fading }) {
  const still = !animationsOn(), px = () => Math.round(side() * pixelRatio()), sound = soundOf(key), voiced = sound !== WIND, kept = [];
  const g = guest({ ...(at ? { at } : {}), ships: () => (app.state?.ships ?? []).filter((s) => s.status === 'sea').map((s) => app.ctx.shipPosition(s)).filter(Boolean) });
  const says = still ? 0 : ARRIVE, stay = Math.max(at && !still ? 11 : 0, says + 3.5 + text.length * 0.06), t0 = performance.now();
  let begun = false, blown = false, bye = null, until = stay, last = -1;
  loadGuest(px());
  app.audio?.loadCues?.([sound, ...(voiced ? [] : [AWAY])]);
  const clock = () => (performance.now() - t0) / 1000;
  const leave = (early = false) => { if (bye != null) return; bye = clock(); p.classList.remove('on'); if (early) app.audio?.cutCues?.(kept, 0.5); fading?.(); };
  const step = () => {
    if (!cv.isConnected) { app.audio?.cutCues?.(kept, 0.5); gone(); return; }
    const t = clock(), q = px();
    const from = Math.max(0, says - LEAD), long = app.audio?.buffers?.[sound]?.duration;
    if (!begun && t >= from && (long || t > from + 2)) { // pas encore chargé : pris en cours de route, ou tant pis
      begun = true;
      app.audio?.playCue?.(sound, GAIN, Math.min(0, from - t), kept);
      if (voiced && long) until = Math.min(stay + 6, Math.max(stay, from + long));
    }
    if (t >= says && !p.textContent) { p.textContent = text; requestAnimationFrame(() => bye == null && p.classList.add('on')); }
    if (!voiced && !blown && bye == null && t >= until - LEAD) { blown = true; if (!still) app.audio?.playCue?.(AWAY, GAIN, 0, kept); }
    if (t >= until) leave();
    if (bye != null && t > bye + (still ? 0 : LEAVE)) { gone(); return; }
    if (t - last > 0.038) { // 25 images par seconde suffisent
      last = t;
      if (cv.width !== q) cv.width = cv.height = q;
      cv.getContext('2d').drawImage(g.draw(still ? 6 : t, q, still ? undefined : bye ?? undefined), 0, 0);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return { leave };
}

// Dans le coin de la carte.
let here = null;
export const visiting = () => !!here?.isConnected;
export function visit(app, key, vals = [], at = null) {
  here?.remove();
  const text = words(key, ...vals), cv = h('canvas', { 'aria-hidden': 'true' }), p = h('p', { 'data-no-tr': '' }), el = here = h('div.passing', { role: 'status' }, [cv, p]);
  document.body.append(el);
  const it = appear(app, { cv, p, side: () => cv.clientWidth || 230, key, text, at, gone: () => el.remove(), bye: () => el.classList.add('off') });
  el.addEventListener('mouseenter', () => it.leave(true));
}

// Les lumières s'éteignent sur tout l'écran. dark() : quand tout est noir (la fenêtre derrière change) ; un clic ou Échap abrège.
export function lightsOut(app, key, { text = null, dark = null } = {}) {
  return new Promise((ok) => {
    const cv = h('canvas', { 'aria-hidden': 'true' }), p = h('p', { 'data-no-tr': '' }), root = h('div.passing-all', { role: 'dialog' }, [cv, p]), slow = animationsOn() ? 1200 : 0;
    document.getElementById('dialogs').append(root);
    let it = null, over = false;
    const end = () => { if (over) return; over = true; document.removeEventListener('keydown', key2, true); root.classList.remove('on'); setTimeout(() => { root.remove(); ok(); }, slow); };
    const skip = () => { if (it) it.leave(true); };
    const key2 = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); skip(); } };
    document.addEventListener('keydown', key2, true);
    root.addEventListener('click', skip);
    requestAnimationFrame(() => root.classList.add('on'));
    setTimeout(() => { dark?.(); it = appear(app, { cv, p, side: () => cv.clientWidth || 640, key, text: text ?? words(key), at: null, gone: end }); }, slow + (slow ? 300 : 0));
  });
}
