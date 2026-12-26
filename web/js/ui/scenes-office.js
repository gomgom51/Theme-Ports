// Scènes du bureau en pixel art (officescene.js), choix du propriétaire (2026-11-30) :
//  office    : nouveau niveau, l'ascenseur, avec le vieux capitaine dedans (bigoffice.js).
//  blacklist : entrée sur la liste noire, le tableau des départs. Le même bureau se retourne case par case, en
//              vague, vers sa version de la liste noire (nuit, velours, lustre).
// Laiton : celui de la plaque du niveau du panneau Bureau (.office-plate) ; pas d'or de la réputation, pas de
// rouge (il veut dire « mauvais »), des chiffres et aucun mot dans l'image.
// variant (office) : { rooms (une pièce par niveau, de l'ancien au nouveau, officeShot), from, to (niveaux 0..n-1),
// levels (nombre de niveaux) } ; variant (blacklist) : { from, to (le bureau avant et après, officeShot) }.
// Son facultatif : sons/scene-office.mp3, sons/scene-blacklist.mp3 (sons/LISEZMOI.txt, SCENE_SOUNDS dans audio.js).
import { W, H, hash, clamp01 } from './pixel.js';
import { drawOfficeShot, officeLeft } from './officescene.js';
import { paintBigOffice } from './bigoffice.js';

const BACK = '#1b1f27';
const smooth = (p) => { const q = clamp01(p); return q * q * (3 - 2 * q); };
const shotOf = (s) => (typeof s === 'function' ? s() : null);

// ---------- Le tableau des départs ----------
const TILE = 8, FLAP = 0.15, WAVE = { start: 0.7, across: 1.6, down: 0.35, jitter: 0.22 };
const TCOLS = Math.ceil(W / TILE), TROWS = Math.ceil(H / TILE);
const flipAt = (c, r) => WAVE.start + (c / TCOLS) * WAVE.across + (r / TROWS) * WAVE.down + ((hash(c, r * 7 + 3) % 100) / 100) * WAVE.jitter;
const FLAP_END = WAVE.start + WAVE.across + WAVE.down + WAVE.jitter + 2 * FLAP; // la dernière case est retournée
// Les deux bureaux et l'ardoise des palettes, peints une fois en pleine résolution de scène (repeints quand
// l'emblème ou les trophées arrivent : officeShot rend alors un autre dessin).
const flapCache = new WeakMap();
function flapBuffers(v) {
  const a = shotOf(v.from), b = shotOf(v.to);
  if (!a || !b) return null;
  const old = flapCache.get(v);
  if (old && old.a0 === a && old.b0 === b) return old;
  const mk = (fn) => {
    const c = document.createElement('canvas'); c.width = W * 3; c.height = H * 3;
    const g = c.getContext('2d'); g.setTransform(3, 0, 0, 3, 0, 0); g.imageSmoothingEnabled = false;
    g.fillStyle = BACK; g.fillRect(0, 0, W, H); fn(g); return c;
  };
  const buf = {
    a0: a, b0: b,
    a: mk((g) => drawOfficeShot(g, a, officeLeft(a))),
    b: mk((g) => drawOfficeShot(g, b, officeLeft(b))),
    s: mk((g) => { g.fillStyle = '#20242b'; g.fillRect(0, 0, W, H); g.fillStyle = '#2c3139'; for (let y = 0; y < H; y += TILE / 2) g.fillRect(0, y, W, 1 / 3); }),
  };
  flapCache.set(v, buf);
  return buf;
}
const snap = (v) => Math.round(v * 3) / 3;
const tile = (g, src, x, y) => g.drawImage(src, x * 3, y * 3, TILE * 3, TILE * 3, x, y, TILE, TILE);
// Une palette qui tombe (k de 0 à 1) : derrière, le haut de la case suivante ; devant, le bas de la case d'avant.
// La moitié haute se rabat sur la charnière, puis la moitié basse de la case suivante se déplie.
function flap(g, A, B, x, y, k) {
  const half = TILE / 2;
  g.drawImage(B, x * 3, y * 3, TILE * 3, half * 3, x, y, TILE, half);
  g.drawImage(A, x * 3, (y + half) * 3, TILE * 3, half * 3, x, y + half, TILE, half);
  const hh = snap(half * Math.abs(1 - 2 * k)), shade = k < 0.5 ? 2 * k : 2 - 2 * k;
  if (hh > 0) {
    if (k < 0.5) g.drawImage(A, x * 3, y * 3, TILE * 3, half * 3, x, y + half - hh, TILE, hh);
    else g.drawImage(B, x * 3, (y + half) * 3, TILE * 3, half * 3, x, y + half, TILE, hh);
    g.fillStyle = `rgba(0,0,0,${0.5 * shade})`; g.fillRect(x, k < 0.5 ? y + half - hh : y + half, TILE, hh);
  }
  g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y + half - 1 / 6, TILE, 1 / 3); // la charnière
}

export const OFFICE_SCENES = {
  office: { title: 'Un nouveau bureau !', mood: 'good', big: true, draw: paintBigOffice },
  blacklist: {
    title: '⛔ Liste noire internationale', mood: 'bad', big: true,
    draw(g, t, o) {
      const buf = flapBuffers(o.variant || {});
      g.fillStyle = BACK; g.fillRect(0, 0, W, H);
      if (!buf) return;
      if (t > FLAP_END + 1) { g.drawImage(buf.b, 0, 0, W, H); return; } // retourné : le nouveau bureau reste
      for (let r = 0; r < TROWS; r++) for (let c = 0; c < TCOLS; c++) {
        const x = c * TILE, y = r * TILE, t1 = flipAt(c, r);
        const k1 = (t - t1) / FLAP, k2 = (t - t1 - FLAP) / FLAP; // ancien → ardoise, puis ardoise → nouveau
        if (k1 <= 0) tile(g, buf.a, x, y);
        else if (k1 < 1) flap(g, buf.a, buf.s, x, y, k1);
        else if (k2 < 1) flap(g, buf.s, buf.b, x, y, Math.max(0, k2));
        else tile(g, buf.b, x, y);
      }
      // Les joints du tableau paraissent au début et s'effacent une fois tout retourné.
      const seam = Math.min(smooth((t - 0.25) / 0.4), 1 - smooth((t - FLAP_END) / 0.5));
      if (seam > 0) {
        g.fillStyle = `rgba(10,12,16,${0.55 * seam})`;
        for (let c = 1; c < TCOLS; c++) g.fillRect(c * TILE - 1 / 3, 0, 1 / 3, H);
        for (let r = 1; r < TROWS; r++) g.fillRect(0, r * TILE - 1 / 3, W, 1 / 3);
        g.fillStyle = `rgba(10,12,16,${0.3 * seam})`;
        for (let r = 0; r < TROWS; r++) g.fillRect(0, r * TILE + TILE / 2 - 1 / 6, W, 1 / 3);
      }
    },
  },
};
