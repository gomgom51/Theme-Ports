// La brume du port entre le profil d'un navire et sa vue de l'avant (choix du propriétaire 2026-12-21) : la vue de
// l'avant se dessine hors de la page (shipbow-worker.js, 0,2 à 0,5 s) ; pendant ce temps, la brume entre par l'étrave,
// couvre le profil, la vue change dessous, puis elle se retire vers la gauche, le quai d'abord, le navire ensuite.
// Lente exprès (« apply the mist slowly and uncover it at a slower pace ») : un peu moins de 3 s en tout, et seulement
// quand le dessin n'est pas déjà prêt. pixelship.js mène le passage (veils), ce module dit où en est la brume et la peint.
import { toInt } from './pixelship.js';
import { bay } from './pixmath.js';

// Durées en ms : le profil seul, la brume qui monte, au plus épais (la vue change au milieu), la brume qui se lève.
const MIST_MS = { hold: 200, cover: 1000, peak: 280, clear: 1400 };
// Trois tons de brume, du bord au cœur ; toujours une trame, jamais un aplat : on devine le décor dans les trous.
const EDGE = '#c6dadf', VEIL = '#dce8ea', CORE = '#eff4f2';
const smooth = (u) => u * u * (3 - 2 * u);
const pace = (u) => 0.5 * smooth(u) + 0.5 * u; // d'un pas presque régulier, adouci aux deux bouts

/** Où en est la brume, ms après le début du passage ; ready : ms où la vue de l'avant était prête (null : pas encore,
 *  la brume reste alors au plus épais). Rend { stage: 'in' | 'peak' | 'out', u, view } ou { done: true }. view : la
 *  vue de l'avant est sous la brume (sinon le profil). */
export function mistPhase(ms, ready) {
  const { hold, cover, peak, clear } = MIST_MS, top = hold + cover;
  if (ms < hold) return { view: false };
  if (ms < top) return { stage: 'in', u: (ms - hold) / cover, view: false };
  const swap = Math.max(top + peak / 2, ready ?? Infinity), out = swap + peak / 2;
  if (ms < out) return { stage: 'peak', view: ms >= swap };
  if (ms < out + clear) return { stage: 'out', u: (ms - out) / clear, view: true };
  return { done: true, view: true };
}

/** Peint la brume de l'étape ph dans img (ImageData à la taille du dessin de la vue de l'avant, transparente hors de la
 *  brume) ; t : secondes depuis le début, pour la dérive des bancs. */
export function drawMist(img, ph, t) {
  const W = img.width, H = img.height, px = new Uint32Array(img.data.buffer);
  if (!ph.stage) { px.fill(0); return; }
  const S = W * 0.55, edge = toInt(EDGE), veil = toInt(VEIL), core = toInt(CORE);
  // Le bord de la brume file de l'étrave (à droite) vers la gauche, à l'entrée comme à la sortie.
  const v = ph.stage === 'peak' ? 1 : pace(ph.u), front = (W + S) * (1 - v) - S * v;
  const dir = ph.stage === 'in' ? 1 : ph.stage === 'out' ? -1 : 0;
  const gain = ph.stage === 'in' ? 1 + 0.15 * v : ph.stage === 'out' ? 1.15 - 0.15 * v : 1.15;
  for (let y = 0; y < H; y++) {
    const low = 0.88 + (0.24 * y) / H; // plus épaisse au ras de l'eau
    for (let x = 0; x < W; x++) {
      // Bancs allongés qui ondulent (bord), et des épaisseurs qui dérivent dedans (cœur).
      const n = Math.sin(y * 0.21 + Math.sin(x * 0.03 + t * 1.2) * 2) * 0.5 + Math.sin(x * 0.05 - t * 1.8 + y * 0.06) * 0.3
        + Math.sin(y * 0.09 - x * 0.017 + t * 0.9) * 0.2;
      const dens = 0.8 + 0.2 * (Math.sin(y * 0.16 + Math.sin(x * 0.025 - t * 1.1) * 2.4) * 0.6 + Math.sin(x * 0.04 + y * 0.05 - t * 1.6) * 0.4);
      let d = dens * low * gain;
      if (dir) d *= Math.max(0, Math.min(1, (dir * (x - front)) / S + 0.5 + 0.3 * n));
      px[y * W + x] = d > bay(x, y) ? (d > 0.74 ? core : d > 0.46 ? veil : edge) : 0;
    }
  }
}
