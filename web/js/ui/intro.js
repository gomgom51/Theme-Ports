// Intro au lancement : un petit cargo quitte le port au coucher du soleil, en pixel art dessiné dans le code
// (aucune image à charger). Le film lui-même est dans sunsetfilm.js ; ici, le clic, la corne, la musique et le menu.
// Les navigateurs n'autorisent le son qu'après un premier clic : l'intro attend
// donc « Embarquer », puis la corne de brume retentit (une seule), la chanson démarre quand elle s'est tue, le
// bateau appareille vers le soleil et le menu apparaît. Quand le son est déjà
// permis (application Android, site autorisé), le bateau part tout de suite.
import { h } from './dom.js';
import { brandTitle } from './brand.js';
import { reducedMotion } from './motion.js';
import { SunsetFilm, SAIL_SECONDS } from './sunsetfilm.js';

// Les couleurs du couchant (celles de l'intro d'avant), que reprennent les plaques des ports (portplaque.js) et la scène des
// pirates : ciel du zénith à l'horizon, mer de l'horizon vers le rivage.
export const SKY = ['#1b1035', '#2b1544', '#461b55', '#6c2459', '#982f53', '#c44a44', '#e7783c', '#f6aa4c', '#fbd06a'];
export const SEA = ['#5a3566', '#43295d', '#322253', '#251c47', '#1b163a', '#141130'];
export const DARK = '#120b1e';
export const LIT = '#ffd877';

const HOLD_SECONDS = 0.9; // le cargo devant le soleil, avant le menu
const FADE_MS = 900;
const FRAME_MS = 30; // 30 images par seconde suffisent à des pixels de cette taille

export function playIntro(app) {
  const a = app.audio;
  const reduce = reducedMotion();
  const soundOn = a.settings.ambience || a.settings.sfx || a.settings.music;
  const needClick = soundOn && !a.unlocked;
  if (reduce && !needClick) return; // rien à attendre, et pas d'animation voulue
  const touch = window.matchMedia?.('(pointer: coarse)').matches;

  const canvas = h('canvas.intro-canvas.unzoom', { 'aria-hidden': 'true' }); // au pixel de l'écran, hors du zoom de l'interface
  const root = h('div.intro', { role: 'button', tabindex: '0', 'aria-label': 'Embarquer' }, [
    canvas,
    brandTitle('h1.intro-title'),
    h('div.intro-prompt', touch ? 'Touchez l\'écran pour embarquer' : 'Cliquez pour embarquer'),
    h('div.intro-skip', touch ? 'Toucher pour passer' : 'Cliquer pour passer'),
  ]);
  document.body.append(root);
  const film = new SunsetFilm(canvas);
  const still = reduce ? () => film.draw(6, null) : null; // animations coupées : une image fixe, lampes allumées
  const layout = () => { film.fit(); still?.(); };
  window.addEventListener('resize', layout);

  const t0 = performance.now();
  let phase = needClick ? 'wait' : 'sail';
  let sailStart = needClick ? null : t0;
  let last = 0, raf = 0;

  // Une seule corne, puis la chanson d'accueil : la musique attend la corne (audio.introHorn).
  if (soundOn) a.holdMusic(true);
  const horn = () => { a.introHorn(); };
  function finish() {
    if (phase === 'done') return;
    phase = 'done';
    a.holdMusic(false); // passée avant la corne : la musique entre tout de suite
    root.classList.add('leaving');
    document.querySelector('#screen .title-card')?.classList.add('pop-in');
    window.removeEventListener('keydown', onKey);
    setTimeout(() => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', layout);
      root.remove();
    }, FADE_MS);
  }
  function advance() {
    if (phase === 'wait') {
      if (reduce) { finish(); return; } // le son est lancé, on passe directement au menu
      phase = 'sail';
      sailStart = performance.now();
      root.classList.add('sailing');
      horn();
    } else if (phase === 'sail') finish();
  }
  function onKey(e) {
    if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return;
    advance();
  }
  root.addEventListener('click', advance);
  window.addEventListener('keydown', onKey);
  if (phase === 'sail') { root.classList.add('sailing'); horn(); }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < FRAME_MS) return;
    last = now;
    const sail = sailStart == null ? null : Math.max(0, (now - sailStart) / 1000);
    film.draw((now - t0) / 1000, sail);
    if (phase === 'sail' && sail > SAIL_SECONDS + HOLD_SECONDS) finish(); // le cargo a atteint le soleil : le menu
  }
  if (still) still(); else raf = requestAnimationFrame(frame);
}
