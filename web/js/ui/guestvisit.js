// L'hôte de passage à l'écran (doc 19) : les lumières s'éteignent sur tout l'écran (le 1er juin, le 15 septembre : ui/challenge.js), ou
// la page s'assombrit et sa carte vient à la place de celle du conseiller, à la même taille (choix du propriétaire, 2026-12-31 ; quand
// et pour dire quoi : ui/guestwords.js). Il se forme, une phrase, il repart ; pas de bouton : un clic ou Échap l'abrège, la souris non.
// Certaines phrases se disent (sons/passage-<n>-<langue>.mp3), les autres viennent avec un souffle ; le son commence LEAD secondes
// avant la phrase.
import { WORDS, fill } from '../data/guest.js';
import { frenchGrammar, getLang } from '../i18n.js';
import { h, windowOpen } from './dom.js';
import { ARRIVE, guest, LEAVE, loadGuest } from './guest.js';
import { animationsOn } from './motion.js';
import { pixelRatio } from './scale.js';
import { talkPlace } from './toastplace.js';

const LEAD = 1.7, WIND = 'passage-vent', AWAY = 'passage-fin', GAIN = 0.9;
const LOW = 0.18, DOWN = 1.6, UP = 3; // sa carte : ce qui reste de la musique et de l'ambiance ; secondes pour descendre, pour revenir
const LETTER = 0.07, TAIL = 2.3, READ = 3.6; // secondes par lettre sans voix ; la fin d'un son après son dernier mot ; le temps de lire, tous les mots écrits
const CLOSE = { by: 1.5, x: 0.17, y: 0.095 }; // sa carte : le portrait serré comme celui d'un conseiller (agrandi, puis cadré : parts du dessin)
const SAID = ['lighthouse', 'depth', 'questions', 'time', 'storm', 'drawer', 'seas', 'wind', 'waves', 'goodbye', 'ends', 'road', 'company', 'story']; // l'ordre des fichiers
export const voiced = (key) => SAID.includes(key);
const english = () => getLang() === 'en';
// La phrase dans la langue du joueur, une majuscule au début : elle s'écrit d'un bloc, l'écran ne la retraduit pas.
export const words = (key, ...vals) => { const s = fill(WORDS[key][english() ? 1 : 0], vals), t = english() ? s : frenchGrammar(s); return t[0].toUpperCase() + t.slice(1); };
const covered = () => !!document.querySelector('.scene-wrap, .trif, .passing-all, .sal');
const soundOf = (key) => (voiced(key) ? `passage-${SAID.indexOf(key) + 1}-${english() ? 'en' : 'fr'}` : WIND);

// Une apparition sur cette toile ; p : où la phrase s'écrit. Rend { leave } ; `gone` quand tout est noir de nouveau.
// card (sa carte) : les mots viennent un à un, au rythme de la voix, et le jour se lève dans le portrait ; card(t, bye) à chaque dessin.
// Un grand film s'ouvre pendant ce temps : il s'en va, deux sons ne se mêlent pas ; lost() si sa phrase n'était pas finie. Une
// simple fenêtre (l'encaissement d'une livraison) passe devant, et il finit.
function appear(app, { cv, p, side, key, text, at, gone, bye: fading, card = null, lost = null }) {
  const still = !animationsOn(), zoom = card ? CLOSE.by : 1, px = () => Math.round(side() * pixelRatio()), sound = soundOf(key), kept = [];
  const g = guest({ ...(at ? { at } : {}), ...(card ? { sunrise: -1, bright: 0.4 } : {}), ships: () => (app.state?.ships ?? []).filter((s) => s.status === 'sea').map((s) => app.ctx.shipPosition(s)).filter(Boolean) });
  const says = still ? 0 : ARRIVE, floor = at && !still ? 11 : 0, t0 = performance.now(), slow = card && !still;
  const stayFor = (spread) => Math.max(floor, says + (slow ? spread + READ + text.length * 0.02 : 3.5 + text.length * 0.06));
  let begun = false, blown = false, bye = null, spread = text.length * LETTER, until = stayFor(spread), last = -1, spans = null;
  loadGuest(Math.round(px() * zoom));
  app.audio?.loadCues?.([sound, ...(voiced(key) ? [] : [AWAY])]);
  const clock = () => (performance.now() - t0) / 1000;
  const leave = (early = false) => { if (bye != null) return; bye = clock(); p.classList.remove('on'); if (early) app.audio?.cutCues?.(kept, 0.5); fading?.(); };
  const write = (t) => {
    if (!spans) {
      const all = text.split(' '); let n = 0;
      spans = slow ? all.map((w) => { const el = h('span', w), from = says - 0.15 + (n / text.length) * spread; n += w.length + 1; return { el, from }; }) : [];
      if (slow) p.append(...spans.flatMap(({ el }, i) => (i ? [' ', el] : [el]))); else p.textContent = text;
      requestAnimationFrame(() => bye == null && p.classList.add('on'));
    }
    for (const s of spans) if (t >= s.from) s.el.classList.add('on');
  };
  const step = () => {
    if (!cv.isConnected) { app.audio?.cutCues?.(kept, 0.5); gone(); return; }
    const t = clock(), q = px();
    const from = Math.max(0, says - LEAD), long = app.audio?.buffers?.[sound]?.duration;
    if (!begun && t >= from && (long || t > from + 2)) { // pas encore chargé : pris en cours de route, ou tant pis
      begun = true;
      app.audio?.playCue?.(sound, GAIN, Math.min(0, from - t), kept);
      if (voiced(key) && long) {
        if (!spans) spread = Math.max(1.6, long - LEAD - TAIL);
        const stay = stayFor(spread); until = Math.min(stay + 6, Math.max(stay, from + long));
      }
    }
    if (t >= says - (slow ? 0.15 : 0) && bye == null) write(t);
    if (!voiced(key) && !blown && bye == null && t >= until - LEAD) { blown = true; if (!still) app.audio?.playCue?.(AWAY, GAIN, 0, kept); }
    if (card && bye == null && covered()) { if (t < says + spread + 1) lost?.(); leave(true); }
    if (t >= until) leave();
    if (bye != null && t > bye + (still ? 0 : LEAVE)) { gone(); return; }
    if (t - last > 0.038) { // 25 images par seconde suffisent
      last = t;
      if (cv.width !== q) cv.width = cv.height = q;
      const big = Math.round(q * zoom), a = g.draw(still ? 6 : t, big, still ? undefined : bye ?? undefined), x = cv.getContext('2d');
      if (card) { x.drawImage(a, Math.round(big * CLOSE.x), Math.round(big * CLOSE.y), q, q, 0, 0, q, q); card(t, bye); } else x.drawImage(a, 0, 0);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return { leave };
}

// Sa carte, à la place de celle du conseiller (talkPlace) ; la page autour s'assombrit et reste jouable, le temps passe à la vitesse 1
// (ui/smallfilm.js). La musique et l'ambiance descendent le temps qu'il est là.
let here = null;
export const visiting = () => !!here?.isConnected;
export function visit(app, key, vals = [], at = null, lost = null) {
  here?.remove();
  const text = words(key, ...vals), cv = h('canvas', { 'aria-hidden': 'true' }), p = h('p', { 'data-no-tr': '' });
  const box = h('div.passing-card', { role: 'status' }, [h('div.passing-frame', cv), p]), el = here = h('div.passing', [h('div.passing-veil'), h('div.passing-halo'), box]);
  const place = () => {
    const spot = talkPlace();
    el.classList.toggle('compact', spot.compact);
    for (const [k, v] of [['--x', spot.left], ['--y', spot.top], ['--w', spot.width]]) el.style.setProperty(k, `${v}px`);
  };
  const esc = (e) => { if (e.key !== 'Escape' || windowOpen()) return; e.preventDefault(); e.stopPropagation(); it.leave(true); };
  const drop = () => document.removeEventListener('keydown', esc, true);
  place();
  document.body.append(el);
  const it = appear(app, {
    cv, p, side: () => cv.clientWidth || 248, key, text, at, lost,
    card: (t, bye) => { place(); app.audio?.lower?.(bye == null ? 1 - (1 - LOW) * Math.min(1, t / DOWN) : LOW + (1 - LOW) * Math.min(1, (t - bye) / UP)); },
    gone: () => { drop(); el.remove(); app.audio?.lower?.(1); },
    bye: () => { drop(); el.classList.add('off'); },
  });
  document.addEventListener('keydown', esc, true);
  box.addEventListener('click', () => it.leave(true));
  requestAnimationFrame(() => el.classList.add('on'));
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
