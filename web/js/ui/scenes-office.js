// Scènes du bureau en pixel art (officescene.js), choix du propriétaire (2026-11-30) :
//  office    : nouveau niveau, l'ascenseur. L'ancienne pièce descend sur ses rails, une dalle passe (une par niveau
//              franchi, avec les pièces du milieu), la nouvelle pièce arrive d'en haut et se cale d'un pixel, sans
//              ressort ; un cadran d'étage en laiton suit la montée et s'allume à l'arrivée, puis les confettis.
//  blacklist : entrée sur la liste noire, le tableau des départs. Le même bureau se retourne case par case, en
//              vague, vers sa version de la liste noire (nuit, velours, lustre).
// Laiton : celui de la plaque du niveau du panneau Bureau (.office-plate) ; pas d'or de la réputation, pas de
// rouge (il veut dire « mauvais »), des chiffres et aucun mot dans l'image.
// variant (office) : { rooms (une pièce par niveau, de l'ancien au nouveau, officeShot), from, to (niveaux 0..n-1),
// levels (nombre de niveaux) } ; variant (blacklist) : { from, to (le bureau avant et après, officeShot) }.
// Son facultatif : sons/scene-office.mp3, sons/scene-blacklist.mp3 (sons/LISEZMOI.txt, SCENE_SOUNDS dans audio.js).
import { W, H, hash, clamp01 } from './pixel.js';
import { drawOfficeShot, officeLeft } from './officescene.js';

const U = 2 / 3; // un pixel du bureau en pixels de scène (deux pixels du canevas en résolution 3)
const BRASS = { hi: '#f2d48c', mid: '#d7aa55', lo: '#c3913e', edge: '#5a4119', screw: '#fff2c4', screwLo: '#7a5a22', ink: '#2a1a0e' };
const BACK = '#1b1f27';
const smooth = (p) => { const q = clamp01(p); return q * q * (3 - 2 * q); };
const inOut = (p) => { const q = clamp01(p); return q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; };
// Rectangle en pixels du bureau, calé sur la grille de deux pixels du canevas.
const P = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * U, y * U, w * U, h * U); };
const shotOf = (s) => (typeof s === 'function' ? s() : null);
function room(g, s, dy = 0) {
  const shot = shotOf(s);
  if (!shot) return;
  g.save(); g.translate(0, Math.round(dy * 3) / 3); drawOfficeShot(g, shot, officeLeft(shot)); g.restore();
}

// Chiffres 3 × 5, gravés ou peints.
const DIG = {
  1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'],
  4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'],
  7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'],
};
const digit = (g, n, x, y, c) => (DIG[n] || []).forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') P(g, x + i, y + j, 1, 1, c); }));

// Confettis aux couleurs de la compagnie et du laiton, une chute toutes les FALL secondes ; chacun part du haut
// (aucun n'est déjà en l'air quand ils commencent).
const FALL = 2;
function confetti(g, t, t0, color, n = 34) {
  if (t < t0) return;
  const cols = [color, BRASS.hi, '#f4f4f4', '#5fd3e8', '#ff8a7a'];
  for (let i = 0; i < n; i++) {
    const ph = (hash(i, 61) % 100) / 100, k = ((t - t0) / FALL + ph) % 1;
    if ((t - t0) / FALL < 1 - ph) continue;
    const x = Math.round(((hash(i, 62) % W) + Math.sin(t * 3 + i) * 3) / U), y = Math.round((-4 + k * (H + 8)) / U);
    P(g, x, y, 2, 1 + (i % 2), cols[i % cols.length]);
  }
}

// ---------- L'ascenseur ----------
const SLAB = 42; // épaisseur de la dalle entre deux pièces (pixels du bureau)
const COLS = Math.ceil(W / U);
function slab(g, y0) { // y0 : haut de la dalle (pixels du bureau)
  P(g, 0, y0, COLS, 2, '#2a2018'); // dessous du plancher
  for (let j = 2; j < SLAB - 12; j++) for (let i = 0; i < COLS; i++) { // béton tramé
    const k = hash(i, j + 977) % 7;
    P(g, i, y0 + j, 1, 1, k === 0 ? '#5f636b' : k === 1 ? '#80848b' : '#6f737a');
  }
  const by = y0 + SLAB - 12; // poutre d'acier et ses rivets
  P(g, 0, by, COLS, 10, '#3d434c'); P(g, 0, by, COLS, 2, '#59606b'); P(g, 0, by + 8, COLS, 2, '#2b3037');
  for (let x = 4; x < COLS; x += 12) { P(g, x, by + 3, 2, 2, '#9aa1ab'); P(g, x, by + 6, 2, 1, '#2b3037'); }
  for (const x of [38, 41, 262]) P(g, x, y0 + 2, 2, SLAB - 14, '#4a4f57'); // gaines
  P(g, 0, by + 10, COLS, 2, '#1d2026');
}
// Cadran d'étage suspendu en haut au centre. a : position de l'aiguille (0 = niveau 1) ; lit : le niveau allumé.
function dial(g, a, n, lit) {
  const cx = Math.round(W / 2 / U), cy = 27, R0 = 24, R1 = 21;
  P(g, cx - 13, 0, 2, 4, BRASS.edge); P(g, cx + 11, 0, 2, 4, BRASS.edge); // tiges
  for (let dy = -R0; dy <= 0; dy++) { // jante et cadran
    const hw = Math.floor(Math.sqrt(R0 * R0 - dy * dy)), fw = dy > -R1 ? Math.floor(Math.sqrt(R1 * R1 - dy * dy)) : -1;
    P(g, cx - hw - 1, cy + dy, 1, 1, BRASS.edge); P(g, cx + hw, cy + dy, 1, 1, BRASS.edge);
    P(g, cx - hw, cy + dy, hw * 2, 1, dy < -R0 + 4 ? BRASS.hi : dy < -8 ? BRASS.mid : BRASS.lo);
    if (fw > 0) P(g, cx - fw, cy + dy, fw * 2, 1, '#241e17');
  }
  P(g, cx - R0 - 1, cy, R0 * 2 + 2, 5, BRASS.edge); P(g, cx - R0, cy, R0 * 2, 4, BRASS.lo); P(g, cx - R0, cy, R0 * 2, 1, BRASS.hi); // barre du bas
  for (const sx of [cx - R0 + 3, cx + R0 - 5]) { P(g, sx, cy + 1, 2, 2, BRASS.screwLo); P(g, sx, cy + 1, 1, 1, BRASS.screw); } // vis
  const ang = (i) => Math.PI * (0.86 - (n > 1 ? i / (n - 1) : 0.5) * 0.72); // de gauche (niveau 1) à droite (dernier)
  for (let i = 0; i < n; i++) {
    const x = Math.round(cx + Math.cos(ang(i)) * 15) - 1, y = Math.round(cy - Math.sin(ang(i)) * 15) - 2;
    if (i === lit) { P(g, x - 2, y - 2, 7, 9, BRASS.edge); P(g, x - 1, y - 1, 5, 7, BRASS.hi); }
    digit(g, i + 1, x, y, i === lit ? BRASS.ink : '#c9b48a');
  }
  const th = ang(a); // aiguille
  for (let r = 0; r <= 11; r++) P(g, Math.round(cx + Math.cos(th) * r), Math.round(cy - 1 - Math.sin(th) * r), 1, 1, BRASS.hi);
  P(g, cx - 2, cy - 3, 4, 3, BRASS.edge); P(g, cx - 1, cy - 3, 2, 1, BRASS.hi); // moyeu
  P(g, cx - 2, cy - R0 - 3, 4, 2, lit != null ? BRASS.screw : '#5a4a2a'); // lampe d'arrivée
  if (lit != null) P(g, cx - 3, cy - R0 - 4, 6, 1, 'rgba(255,242,196,0.55)');
}
// Instants de l'ascenseur : départ, arrivée (le son fourni est calé dessus, voir sons/LISEZMOI.txt).
const LIFT = { start: 0.6, ride: 1.8, perLevel: 0.7 };
const liftArrival = (levels) => LIFT.start + LIFT.ride + LIFT.perLevel * (levels - 1);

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
  office: {
    title: 'Un nouveau bureau !', mood: 'good', res: 3, crisp: true,
    draw(g, t, o) {
      const v = o.variant || {}, rooms = v.rooms || [], from = v.from ?? 0, to = v.to ?? from + 1;
      const levels = Math.max(1, to - from), n = v.levels || 5;
      g.fillStyle = BACK; g.fillRect(0, 0, W, H);
      const dur = liftArrival(levels) - LIFT.start, ta = liftArrival(levels);
      const t0 = ta + 2.2; // arrivé et confettis lancés : on boucle sur une chute entière, sans saut
      if (t > t0 + FALL) t = t0 + ((t - t0) % FALL);
      const step = H + SLAB * U, p = inOut((t - LIFT.start) / dur);
      // Tassement à l'arrivée : la cabine descend d'un pixel, puis se cale.
      const settle = t > ta && t < ta + 0.12 ? U : t >= ta + 0.12 && t < ta + 0.22 ? U / 2 : 0;
      const cam = p * levels * step - settle; // la caméra monte : tout descend
      const blur = Math.sin(clamp01((t - LIFT.start) / dur) * Math.PI); // un double léger, au plus vite seulement
      rooms.forEach((s, i) => {
        const y = cam - i * step;
        if (y >= H || y <= -H) return;
        room(g, s, y);
        if (blur > 0.5) { g.save(); g.globalAlpha = (blur - 0.5) * 0.5; room(g, s, y - 2); g.restore(); }
      });
      for (let i = 1; i <= levels; i++) { const y = cam - i * step + H; if (y > -SLAB * U && y < H) slab(g, Math.round(y / U)); }
      // L'aiguille suit la montée, avec une petite hésitation mécanique à chaque niveau.
      const a = from + levels * p + (p < 1 ? Math.sin(p * Math.PI * levels * 2) * 0.03 : 0);
      dial(g, a, n, t >= ta ? to : null);
      confetti(g, t, ta + 0.15, o.color);
    },
  },
  blacklist: {
    title: '⛔ Liste noire internationale', mood: 'bad', res: 3, crisp: true,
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
