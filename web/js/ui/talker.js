// Un personnage qui parle dans un film (toile de 600 × 336, ui/bigfilm.js), dans le style de portraits choisi par le joueur.
// const T = talker('viktor', 'Celui qui ose tout'); T.draw(g, t, x, y, 2) à chaque image ; T.text(t) = les mots déjà dits ; T.dur en secondes.
// scale : 1 = 160 pixels de côté, 2 = 320. Toujours un nombre entier : les pixels restent nets.
import { bareImage, shownStyle } from './portraits.js';
import { FRAME_MS, timeline } from './advisors.js';

const SIDE = 160, kept = new Map();
function still(id, st) { // un état peint une fois, gardé ; le style est dans la clé, les fichiers de l'anime et du tatouage arrivent parfois après
  const style = shownStyle(), n = style === 'chunky' ? SIDE / 2 : SIDE, key = `${style}|${id}|${st.mouth}|${st.blink}|${st.lift}|${st.dy}|${st.gy}`; // « gros pixels » n'existe qu'en 80 : sans ce choix, bareImage rend l'anime fin
  if (kept.size > 400) kept.clear();
  if (!kept.has(key)) { const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').putImageData(bareImage(id, st, n), 0, 0); kept.set(key, c); }
  return kept.get(key);
}
export function talker(id, text, { lead = 2, tail = 6 } = {}) {
  const shout = text.length < 6; // « Moi ! » : la bouche reste grande ouverte, sinon on ne la voit pas (une seule image de 80 ms)
  const F = shout ? [...Array(lead).fill({ chars: 0, st: { mouth: 'rest' } }), ...Array(6).fill({ chars: text.length, st: { mouth: 'open' } })] : timeline(id, text, lead);
  const rest = { chars: text.length, st: { mouth: 'rest' } }, at = (t) => (t < 0 ? { chars: 0, st: { mouth: 'rest' } } : F[Math.floor((t * 1000) / FRAME_MS)] || rest);
  return {
    dur: ((F.length + tail) * FRAME_MS) / 1000,
    text: (t) => text.slice(0, at(t).chars),
    draw(g, t, x, y, scale = 1) { const c = still(id, at(t).st), s = SIDE * scale; g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(x), Math.round(y), s, s); },
  };
}
