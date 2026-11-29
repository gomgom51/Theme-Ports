// Fil des nouvelles dans la barre du haut (choix du propriétaire, 2026-11-29 : « que les nouvelles défilent
// doucement dans le grand bandeau vide, pour qu'on voie ce qui se passe »). Il remplace la ligne immobile posée
// sur la carte et les bulles 📰 des nouvelles du monde.
// - Les dernières nouvelles (RECENT) glissent lentement de droite à gauche, en boucle, séparées par une ligne de trois tirets.
// - Une nouvelle arrivée passe en tête de file, juste après celle qui entre ; point laiton tant qu'elle a moins
//   de FRESH_H heures (le rouge veut dire « ça vous coûte » : pas pour une simple nouveauté), et l'étiquette
//   📰 luit un instant. Survol : pause. Clic : le Journal (un clic sur un nom de ville la montre sur la carte).
// - Animations coupées (☰ → Animations) : la dernière nouvelle, immobile, entière au survol.
// - C'est l'élément souple de la barre : il raccourcit à côté du navire sélectionné, et laissera son quart
//   droit aux autres capitaines quand le jeu en ligne viendra.
// Les longueurs sont en px de l'interface (offsetWidth, avant le zoom de ui/scale.js) : la vitesse à l'écran
// suit la taille de l'interface, comme le reste.
import { h } from './dom.js';
import { logoBadge } from './logos.js';
import { animationsOn } from './motion.js';
import { formatDay } from '../sim/util.js';

const SPEED = 60;     // px de l'interface par seconde
const RECENT = 6;     // nouvelles qui tournent en boucle
const FRESH_H = 72;   // heures de jeu : point laiton « nouveau »
const AHEAD = 40;     // px : la suivante s'accroche avant que la queue de la précédente n'entre
const LEAD = 14;      // px : au départ, la plus récente commence juste après le fondu de gauche

let root = null, win = null, track = null, tag = null;
let shown = null;     // partie affichée (une nouvelle partie remet le fil à zéro)
let top = null;       // nouvelle la plus récente déjà vue
let pending = [];     // nouvelles arrivées, pas encore entrées (de la plus ancienne à la plus récente)
let batch = [];       // celles qui viennent de passer en tête de file (la boucle reprend après elles)
let cursor = 0;       // rang (0 = la plus récente) de la prochaine nouvelle de la boucle
let offset = 0, paused = false, moving = null, last = 0, glintTimer = 0;

export function initNewsLine(app) {
  root = document.getElementById('hud-news');
  if (!root) return;
  tag = h('span.hud-news-tag', { title: 'Journal', 'aria-hidden': 'true' }, '📰');
  track = h('span.hud-news-track');
  win = h('span.hud-news-win', [track]);
  root.replaceChildren(tag, win);
  root.addEventListener('pointerenter', () => { paused = true; });
  root.addEventListener('pointerleave', () => { paused = false; });
  root.addEventListener('click', () => { if (app.mode === 'game') app.open('news'); });
}

function itemEl(state, n, still) {
  const co = n.company != null ? state.companies[n.company] : null;
  return h('span.nw', { title: still ? n.text : null }, [
    state.t - n.t < FRESH_H ? h('i.nw-new') : null,
    h('span.nw-date', formatDay(n.t)),
    n.kind === 'disaster' ? h('span', '⚠️') : null,
    co ? h('span.badge-wrap', { html: logoBadge(co.logo, co.color, 18) }) : null,
    h('span', n.text),
  ]);
}

function reset(state, still) {
  shown = state;
  top = state.news[0] ?? null;
  pending = [];
  batch = [];
  cursor = 0;
  offset = -LEAD; // la fenêtre est remplie d'emblée, la plus récente d'abord
  moving = !still;
  track.style.transform = '';
  track.replaceChildren();
  root.classList.toggle('still', still);
  if (still && top) track.append(itemEl(state, top, true));
}

// Les nouvelles parues depuis la dernière image passent en tête de file ; ce qui attendait hors champ, derrière
// la nouvelle qui entre, est retiré (il reviendra avec la boucle).
function arrivals(state) {
  const fresh = [];
  for (const n of state.news) { if (n === top) break; fresh.push(n); }
  if (!fresh.length) return;
  top = state.news[0];
  pending = [...pending, ...fresh.reverse()].slice(-RECENT);
  cursor = 0;
  const edge = offset + win.offsetWidth;
  while (track.lastChild && track.lastChild.offsetLeft > edge) track.lastChild.remove();
  if (track.lastChild && !track.lastChild._news) track.lastChild.remove(); // tirets ou blanc restés en bout de fil
  tag.classList.remove('glint');
  void tag.offsetWidth; // relance l'animation
  tag.classList.add('glint');
  clearTimeout(glintTimer);
  glintTimer = setTimeout(() => tag.classList.remove('glint'), 1400);
}

function nextItem(state) {
  const len = Math.min(RECENT, state.news.length);
  if (pending.length) {
    const n = pending.shift();
    batch.push(n);
    if (!pending.length) {
      cursor = (Math.max(...batch.map((x) => state.news.indexOf(x))) + 1) % len;
      batch = [];
    }
    return n;
  }
  const n = state.news[cursor % len];
  cursor = (cursor + 1) % len;
  return n;
}

// Chaque image (boucle principale de main.js).
export function stepNewsLine(app, now) {
  if (!root) return;
  const state = app.mode === 'game' ? app.state : null;
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (!state) return;
  root.hidden = !state.news.length;
  if (!state.news.length) { if (shown !== state) reset(state, !animationsOn()); return; }
  const still = !animationsOn();
  if (shown !== state || moving !== !still) reset(state, still);
  if (still) {
    if (state.news[0] !== top) reset(state, true);
    return;
  }
  arrivals(state);
  if (!paused) offset += SPEED * dt;
  // ce qui est sorti à gauche quitte le fil
  for (let first = track.firstChild; first && first.offsetLeft + first.offsetWidth < offset; first = track.firstChild) {
    const w = (first.nextSibling ? first.nextSibling.offsetLeft : first.offsetLeft + first.offsetWidth) - first.offsetLeft;
    first.remove();
    offset -= w;
  }
  // de quoi remplir la fenêtre, et un peu plus
  const room = win.offsetWidth;
  for (let k = 0; k < 4 && track.scrollWidth - offset < room + AHEAD; k++) {
    const n = nextItem(state), prev = track.lastChild;
    // La même nouvelle deux fois de suite (une seule parue) : un blanc large comme la fenêtre, pour ne jamais la
    // voir deux fois à la fois (la copie entre quand l'autre sort).
    if (prev) track.append(prev._news === n ? h('i.nw-gap', { style: { width: `${room}px` } }) : h('i.nw-sep'));
    const el = itemEl(state, n, false);
    el._news = n;
    track.append(el);
  }
  track.style.transform = `translate3d(${(-offset).toFixed(2)}px, 0, 0)`;
}
