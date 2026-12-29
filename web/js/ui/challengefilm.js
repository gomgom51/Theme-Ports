// Les films du Trident des Sept Mers, plein écran (ui/tridentfilm.js, ui/tridentgala.js, ui/tridentprize.js : du fil des films).
// Une scène ouverte le temps de la soirée : elle enchaîne les films et les cartes de ui/challenge.js, puis s'efface.
//  const S = openStage() ; await S.film(film, { song }) ; await S.card(el) ; S.close(). S.still(film, t) : une image de fond.
// film : { length, still, draw(g, t) } sur une toile multiple de 640 × 360. song : une chanson de TRACKS (ui/audio.js), que le film
// suit ; sans musique, sa propre horloge. from : la seconde de la chanson où il commence (0 aussi compte) : elle est alors tenue d'un film à
// l'autre jusqu'à S.close(), last au dernier. sounds : [[son, seconde de la chanson, volume]], la foule et les feux, joués même sans musique. « Passer » (ou Échap) saute au film suivant ; animations coupées, une image fixe.
import { h } from './dom.js';
import { animationsOn } from './motion.js';
import { nextFrame } from './pace.js';

const FW = 640, FH = 360;
let over = null; // la scène ouverte
export const stageShown = () => !!over?.isConnected; // une scène couvre tout l'écran : main.js ne redessine plus la carte, cachée dessous

export function openStage(app) {
  const canvas = h('canvas.trif-film', { width: FW, height: FH, 'aria-hidden': 'true' }), g = canvas.getContext('2d');
  const foot = h('div.trif-foot'), slot = h('div.trif-slot');
  const root = h('div.trif', { role: 'dialog' }, [canvas, slot, foot]);
  let skip = null, held = null; // la chanson tenue pour toute la soirée
  const kept = []; // les sons lancés par les films, à couper quand on passe
  const onKey = (e) => { if (e.key === 'Escape' && skip) { e.preventDefault(); e.stopPropagation(); skip(); } };
  // La toile : le multiple de 640 × 360 le plus proche de la taille à l'écran, pour des gros pixels nets.
  const fit = () => { const r = canvas.getBoundingClientRect(), k = Math.max(1, Math.min(6, Math.round((r.width * (window.devicePixelRatio || 1)) / FW))); if (canvas.width !== FW * k) { canvas.width = FW * k; canvas.height = FH * k; } };
  document.getElementById('dialogs').append(root);
  over = root;
  document.addEventListener('keydown', onKey, true);
  fit();
  return {
    async film(film, { song = null, from = null, last = false, sounds = [] } = {}) {
      slot.replaceChildren();
      root.classList.remove('carded');
      await Promise.all([document.fonts?.load?.('700 40px "Stardos Stencil"'), document.fonts?.load?.('600 20px Saira')]).catch(() => {});
      if (!animationsOn()) {
        fit(); film.draw(g, film.still);
        await new Promise((ok) => { skip = ok; foot.replaceChildren(h('button.btn.primary', { onclick: ok }, 'Continuer')); });
      } else {
        const start = from ?? 0;
        if (from != null) { held = song; app.audio?.cueSong?.(song, from, { last }); } else if (song) app.audio?.playSong?.(song);
        await new Promise((ok) => {
          let t0 = performance.now(), seen = null, over = false, cue = 0;
          const done = () => { if (!over) { over = true; ok(); } };
          skip = () => { app.audio?.cutCues?.(kept); done(); };
          foot.replaceChildren(h('button.btn.ghost', { onclick: skip }, 'Passer'));
          const frame = (now) => {
            if (over) return;
            if (!root.isConnected) { done(); return; }
            // Le film suit sa chanson : recalé quand elle avance et s'écarte de plus de 0,08 s (comme ui/scenes.js).
            // Une chanson qui n'a pas pu sauter à sa place (loin avant `from`) ne retient pas le film : il suit sa propre horloge.
            const at = song ? app.audio?.songAt?.(song) : null;
            if (at && at !== seen && at > start - 1) { seen = at; if (Math.abs((now - t0) / 1000 + start - at) > 0.08) t0 = now - (at - start) * 1000; }
            const t = Math.max(0, now - t0) / 1000;
            if (t >= film.length) { done(); return; }
            for (; sounds[cue] && start + t > sounds[cue][1] - 0.1; cue++) app.audio?.playCue?.(sounds[cue][0], sounds[cue][2], sounds[cue][1] - start - t, kept);
            fit();
            film.draw(g, t);
            nextFrame(frame);
          };
          nextFrame(frame);
        });
        if (song && !held) app.audio?.releaseSong?.(song);
      }
      skip = null;
      foot.replaceChildren();
    },
    // Une image seule, derrière une carte quand aucun film n'a joué (pas de vainqueur, ou films coupés).
    still(film, t) { fit(); film.draw(g, t); },
    // Une carte posée sur la dernière image, assombrie. build(done) rend l'élément ; la promesse tient jusqu'à done(valeur).
    card(build) {
      foot.replaceChildren();
      root.classList.add('carded');
      return new Promise((ok) => { slot.replaceChildren(build((v) => { slot.replaceChildren(); ok(v); })); slot.querySelector('.btn.primary')?.focus({ preventScroll: true }); });
    },
    close() {
      over = null; // la carte repart avant que la scène s'efface
      if (held) app.audio?.releaseSong?.(held);
      document.removeEventListener('keydown', onKey, true);
      if (!animationsOn()) { root.remove(); return; }
      root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }).finished.catch(() => {}).then(() => root.remove());
    },
  };
}
