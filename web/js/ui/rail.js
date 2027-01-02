// Le panneau de commande à droite de la carte (choix du propriétaire, 2026-12-23) : sept touches blanches qui s'allument tant
// que leur page est ouverte, leur nom peint dessous, l'interrupteur de la musique, les quatre médailles et leurs huit lampes.
// Les dessins sont dans ui/railart.js et ui/railkeys.js ; ici, on les pose à la taille de l'écran et on suit la partie. Tout se compte en
// points : --dot, 1,5 px de l'interface, moins quand la hauteur manque (interface agrandie dans le menu ☰).
import { PANEL_W, RING, SWITCH, lamps, musicSwitch } from './railart.js';
import { BARS, barLook, corner, panel, rivets, strip } from './bars.js';
import { HALO, KEY, key } from './railkeys.js';
import { darkMode } from './darkmode.js';
import { animationsOn } from './motion.js';
import { localRect, pixelRatio } from './scale.js';
import { shownStyle } from './portraits.js';
import { $ } from './dom.js';
import { shownTier } from '../data/offices.js';
import { assetWorth } from '../sim/core.js';
import { HOURS_PER_DAY } from '../sim/util.js';

const DOT = 1.5, STEP = 54, MEDAL = 57; // la taille d'un point ; d'un bouton au suivant ; d'une médaille à la suivante
const HEIGHT = 678; // ce que tout demande, en points : un écran 16:9
const TIGHT = { step: 42, height: 418 }; // écran très bas (téléphone couché) : sans les noms, les médailles deux par deux
const KEY_X = 15, RING_X = 8;

let layout = '', bar = '', pushed = null, swing = null;
let office = { key: '', tier: 0 }; // la maison peinte sur le bouton Bureau

// Un dessin à la taille voulue (px de l'écran) : agrandi net, puis réduit en douceur quand ce n'est pas un nombre rond.
function fitted(src, k) {
  const n = Math.ceil(k - 0.01), scaled = (from, w, h, smooth) => {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = w; c.height = h; g.imageSmoothingEnabled = smooth; g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, w, h);
    return c;
  };
  const big = n === 1 ? src : scaled(src, src.width * n, src.height * n, false);
  return Math.abs(n - k) < 0.01 ? big : scaled(big, Math.round(src.width * k), Math.round(src.height * k), true);
}
const dot = () => parseFloat($('.rail').style.getPropertyValue('--dot')) || DOT;
// Le dessin d'un élément, refait seulement quand ce qu'il montre change. half : peint au demi-point.
function show(el, cls, sig, paint, half = true) {
  const old = el.querySelector(`:scope > .${cls}`);
  if (old?.dataset.sig === sig) return;
  const c = fitted(paint(), dot() * pixelRatio() / (half ? 2 : 1));
  c.className = cls; c.dataset.sig = sig; c.setAttribute('aria-hidden', 'true');
  if (old) old.replaceWith(c); else el.prepend(c);
}

// La place de chacun, d'après la hauteur du panneau.
function place(rail) {
  const { height } = localRect(rail), sig = `${barLook()}|${Math.round(height)}|${pixelRatio()}`;
  if (!height || sig === layout) return;
  layout = sig;
  const tight = height < HEIGHT, pr = pixelRatio(), want = Math.min(DOT, height / (tight ? TIGHT.height : HEIGHT)) * pr;
  const px = Math.abs(want - Math.round(want)) < 0.03 ? Math.round(want) : want; // presque rond : rond, les dessins restent nets
  const u = px / pr, h = Math.ceil(height / u), step = tight ? TIGHT.step : STEP;
  rail.style.setProperty('--dot', `${u}px`);
  rail.classList.toggle('tight', tight);
  document.documentElement.style.setProperty('--rail-w', `${PANEL_W * u}px`);
  const keys = [...rail.querySelectorAll('.rail-key')], medals = [...rail.querySelectorAll('.vic-btn')];
  const put = (el, x, y) => { el.style.setProperty('--x', x); el.style.setProperty('--y', y); };
  keys.forEach((b, i) => put(b, KEY_X, 8 + i * step));
  const music = 8 + keys.length * step + 6, vic = tight ? music + SWITCH + 4 : h - medals.length * MEDAL - 1;
  put($('#hud-music'), KEY_X, music);
  medals.forEach((b, i) => put(b, tight ? RING_X + (i % 2) * 27 : RING_X, tight ? vic + (i >> 1) * 27 : vic + i * MEDAL - 4));
  const old = rail.querySelector(':scope > .rail-steel'), steel = fitted(panel(barLook(), h, {
    seams: [music - 5, music + SWITCH + 3],
    blanks: keys.map((_, i) => [KEY_X + 2, 8 + i * step + 2, KEY.w - 4, KEY.h - 4]),
    rounds: tight ? [] : medals.map((_, i) => [RING_X + 11, vic + i * MEDAL + 7, RING - 22]),
  }), px / 2);
  steel.className = 'rail-steel'; steel.setAttribute('aria-hidden', 'true');
  if (old) old.replaceWith(steel); else rail.prepend(steel);
  rail.querySelector('.bar-corner')?.remove();
  const bend = fitted(corner(barLook()), px);
  bend.className = 'bar-corner'; bend.setAttribute('aria-hidden', 'true');
  steel.after(bend);
}

// La barre du haut, derrière ce qu'elle porte ; ses trois rivets, entre l'argent et la réputation.
function placeBar(hud) {
  const { width, height } = localRect(hud), pr = pixelRatio(), id = barLook(), M = BARS[id], sig = `${id}|${Math.round(width)}|${Math.round(height)}|${pr}`;
  if (!height || sig === bar) return;
  bar = sig;
  document.documentElement.classList.toggle('bars-deep', !!M.deep);
  hud.style.setProperty('--bar-lo', M.lo); hud.style.setProperty('--bar-hi', M.hi);
  for (const [home, cls, c] of [[hud, 'hud-steel', strip(id, Math.round(width * pr), Math.round(height * pr), DOT * pr)], [$('#hud-rep'), 'hud-rivets', fitted(rivets(id, 38), DOT * pr / 2)]]) {
    c.className = cls; c.setAttribute('aria-hidden', 'true');
    home.querySelector(`:scope > .${cls}`)?.remove();
    home.prepend(c);
  }
}

// L'état du panneau : appelé quand une page s'ouvre ou se ferme, et par la barre du haut (main.js updateHud).
export function paintRail(app) {
  const rail = $('.rail'), c = app.mode === 'game' ? app.company() : null;
  if (!rail || !c) return;
  place(rail);
  placeBar($('#hud'));
  // La maison suit le bureau affiché, relu une fois par jour, comme l'usure des plaques du ruban (ui/ribbon.js).
  const s = app.state, day = `${s.seed}|${c.id}|${c.level}|${Math.floor(s.t / HOURS_PER_DAY)}`;
  if (office.key !== day) office = { key: day, tier: shownTier(c, assetWorth(s, c.id)) };
  const open = app.ui.panel, dark = darkMode();
  for (const b of rail.querySelectorAll('.rail-key')) {
    const k = b.dataset.panel, on = open?.type === k, down = on || pushed === b, ring = k === 'alerts' && !$('#badge-alerts').hidden;
    if (b.hidden) continue;
    const look = { down, lit: on, ring, dark, color: c.color, advisor: c.advisor?.id, office: office.tier };
    b.classList.toggle('lit', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.style.setProperty('--halo', HALO[k]);
    show(b, 'rail-art', [layout, down, on, ring, dark, k === 'office' ? `${c.color} ${office.tier}` : '', k === 'advisor' ? `${look.advisor} ${shownStyle()}` : ''].join('|'), () => key(k, look));
  }
  for (const b of rail.querySelectorAll('.vic-btn')) {
    const k = b.dataset.victory, on = open?.type === 'victory' && open.id === k, p = b.classList.contains('off') ? 0 : +b.dataset.p || 0;
    b.classList.toggle('lit', on);
    b.classList.toggle('push', on || pushed === b);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    show(b, 'vic-lamps', `${layout}|${p}`, () => lamps(k, p / 100));
  }
  const music = !!app.audio.settings.music, sw = $('#hud-music');
  if (!swing) show(sw, 'rail-art', `${layout}|${music}`, () => musicSwitch(music));
}

// Le levier bascule : quelques images, puis il claque en place.
function flip(app) {
  const on = !!app.audio.settings.music, sw = $('#hud-music');
  cancelAnimationFrame(swing);
  swing = null;
  if (!animationsOn()) return;
  const t0 = performance.now(), step = (now) => {
    const k = Math.min(1, (now - t0) / 110), t = Math.round(k * k * 5) / 5;
    if (k === 1) { swing = null; paintRail(app); return; }
    show(sw, 'rail-art', `${layout}|${on}|${t}`, () => musicSwitch(on, on ? t : 1 - t));
    swing = requestAnimationFrame(step);
  };
  swing = requestAnimationFrame(step);
}

export function initRail(app) {
  const rail = $('.rail'), paint = () => paintRail(app);
  // Le bouton s'enfonce sous le doigt, avant même le clic.
  rail.addEventListener('pointerdown', (e) => { pushed = e.target.closest('.rail-key, .vic-btn'); paint(); });
  for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, () => { if (pushed) { pushed = null; setTimeout(paint); } });
  // Un déclic par famille (fichiers du propriétaire, ui/audio.js).
  rail.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) app.audio.play(b.id === 'hud-music' ? 'railSwitch' : b.matches('.vic-btn') ? 'railMedal' : 'railKey');
  });
  $('#hud-music').addEventListener('click', () => { app.audio.setMusic(!app.audio.settings.music); paintMusic(app); flip(app); paint(); });
  window.addEventListener('uiscale', paint);
  const size = new ResizeObserver(paint);
  size.observe(rail); size.observe($('#hud'));
}

// Ce que dit l'interrupteur ; la musique se coupe aussi par ☰ → Son ou le juke-box.
export function paintMusic(app) {
  const b = $('#hud-music'), on = !!app.audio.settings.music;
  if (b.dataset.on === String(on)) return; // le title, déjà traduit, n'est réécrit qu'au changement
  b.dataset.on = String(on);
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  b.title = on ? 'Couper la musique (M)' : 'Remettre la musique (M)';
}
