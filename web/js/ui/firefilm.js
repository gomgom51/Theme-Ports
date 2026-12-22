// L'incendie à bord (choix du propriétaire 2026-12-22, version A « la lumière vivante »), et les outils du feu et de la fumée
// partagés par les films : plume (colonne de fumée éclairée d'en bas), blaze (flammes), embers (braises).
import { ease, hash, rgb, R, bands, sea, stars, vignette, person, puff, lamp } from './pixel.js';
import { sceneShip, bowAt, deckUnder } from './sceneship.js';

const hexOf = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mixc = (a, b, k) => { const A = rgb(a), B = rgb(b); return hexOf(A.map((v, i) => v + (B[i] - v) * k)); };
// couleur le long d'une échelle, en paliers (peu de teintes, pour garder le grain du pixel)
export const along = (cols, k, n = 10) => { k = Math.round(Math.max(0, Math.min(0.999, k)) * n) / n; const f = k * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(f)); return mixc(cols[i], cols[i + 1], f - i); };

// Colonne de fumée : bouffées qui montent, poussées par le vent, éclairées du dessous par le feu (heat 0..1).
export function plume(g, x, y, t, { n = 34, life = 5, wind = 9, rise = 11, r0 = 2, r1 = 11, heat = 1, dark = ['#3a1d18', '#241c22', '#1a1a24', '#141722'], white = 0, seed = 0, spread = 5, rough = 0, whites = ['#d9dfe4', '#a9b3bc', '#77828f'] } = {}) {
  const P = [];
  for (let i = 0; i < n; i++) { const k = ((t / life) + i / n) % 1; P.push([k, i]); }
  P.sort((a, b) => b[0] - a[0]);
  for (const [k, i] of P) {
    const h1 = (hash(i, seed + 5) % 100) / 100 - 0.5, h2 = (hash(i, seed + 6) % 100) / 100;
    const px = x + h1 * spread * (1 + k) + wind * life * Math.pow(k, 1.35) + Math.sin(t * 1.1 + i) * 1.6 * k, py = y - rise * life * Math.pow(k, 0.82) + h2 * 3;
    const r = (r0 + (r1 - r0) * Math.pow(k, 0.7)) * (0.75 + h2 * 0.5) * (1 + rough * ((hash(i, seed + 7) % 100) / 100 - 0.5));
    let base = along(dark, k * 1.3 + rough * ((hash(i, seed + 8) % 100) / 100 - 0.5) * 0.5), glow = mixc(base, '#ff8a34', Math.round(Math.max(0, heat * (0.85 - k * 1.7)) * 6) / 6);
    if (white > 0) { base = mixc(base, along(whites, k), Math.round(white * 8) / 8); glow = mixc(glow, '#ffffff', Math.round(white * 5) / 5 * 0.4); }
    puff(g, px, py, r, base, glow, Math.max(0, (k - 0.45) / 0.55));
  }
}
// Flammes : langues en paliers, le cœur blanc-jaune ; w : largeur du foyer, s : hauteur.
export function blaze(g, x, y, t, w, s, seed = 0) {
  if (s < 1) return;
  const F = Math.floor(t * 12);
  for (let i = -Math.ceil(w / 2); i <= w / 2; i++) {
    const e = 1 - Math.pow(Math.abs(i) / (w / 2 + 0.5), 1.8);
    const wob = Math.sin(t * 7 + i * 0.9 + seed) * 0.25 + Math.sin(t * 11.3 + i * 0.47 + seed * 2) * 0.2 + ((hash(i + 99, F + seed) % 100) / 100 - 0.5) * 0.35;
    const hgt = Math.round(s * Math.max(0.05, e * (0.72 + wob)));
    const lean = (j) => Math.round((j / s) * 1.6 + Math.sin(t * 8 + j * 0.5) * 0.6 * (j / s));
    const px = Math.round(x + i), by = Math.round(y);
    let j0 = 0, c0 = null, l0 = 0; // colonne dessinée par tronçons d'une même couleur (peu de rectangles)
    for (let j = 0; j <= hgt; j++) {
      const core = e * (1 - j / Math.max(1, hgt)), c = j === hgt ? null : core > 0.62 ? '#fff6c8' : core > 0.42 ? '#ffd24a' : core > 0.2 ? '#ff9628' : '#e2461c', l = c ? lean(j) : l0;
      if (c === c0 && l === l0) continue;
      if (c0) { g.fillStyle = c0; g.fillRect(px + l0, by - j + 1, 1, j - j0); }
      j0 = j; c0 = c; l0 = l;
    }
  }
}
export function embers(g, x, y, t, n = 26, { life = 2.6, rise = 60, wind = 40, seed = 3, k: amount = 1 } = {}) {
  for (let i = 0; i < n * amount; i++) {
    const k = ((t / life) * (0.7 + (hash(i, seed) % 60) / 100) + i / n) % 1;
    const px = x + ((hash(i, seed + 1) % 20) - 10) + wind * k * (0.5 + (hash(i, seed + 2) % 100) / 100) + Math.sin(t * 4 + i * 2) * 3 * k, py = y - rise * k * (0.5 + (hash(i, seed + 4) % 100) / 100);
    if (k > 0.85 && Math.floor(t * 20 + i) % 2) continue;
    g.fillStyle = k < 0.35 ? '#ffe9a0' : k < 0.7 ? '#ff9a36' : '#b8401c'; g.fillRect(Math.round(px), Math.round(py), 1, 1);
  }
}

// Le navire est pris dans la nuit ; le foyer se trouve aux trois cinquièmes du pont, en (x, y).
const pose = (o, bob = 0) => { const sh = sceneShip(o), bx = bowAt(sh, 104), wy = 80 + bob, x = Math.round(bx + sh.x(0.6)); return { sh, bx, wy, x, y: deckUnder(sh, bx, wy, x) }; };
export const fireSpot = (o) => { const p = pose(o); return [p.x, p.y]; };
export function paintFire(g, t, o) {
  const I = t < 2.4 ? 0.12 + 0.88 * ease(t / 2.2) : Math.max(0.1, 1 - ease((t - 3.4) / 3) * 0.9 * (t > 3.4 ? 1 : 0)); // la force du feu
  const f = I * (1 + Math.sin(t * 13) * 0.05 + Math.sin(t * 21.7) * 0.05 + Math.sin(t * 5.1) * 0.04), wet = t > 3 ? ease((t - 3) / 2.6) : 0;
  g.drawImage(bands('sky-fire', ['#1a1c33', '#262444', '#352c50', '#4a3557'], 52), 0, 0);
  stars(g, t, 26, 36);
  sea(g, t, { cols: ['#25395a', '#203252', '#1b2b48', '#17253f'], crest: '#5f7fa8' }, 52);
  const { sh, bx, wy, x: fx, y: deck } = pose(o, Math.round(Math.sin(t * 1.3) * 0.9));
  plume(g, fx, deck - 5, t + 20, { n: 46, heat: f, r1: 13, r0: 2 + I * 1.5, wind: 10, rise: 10, white: wet * 0.75, life: 5.5 });
  sh.draw(g, bx, wy);
  const w = 6 + I * 13, s = 3 + I * 17;
  blaze(g, fx, deck, t, w, s, 1); blaze(g, fx - w * 0.55, deck, t + 3, w * 0.6, s * 0.6, 4); blaze(g, fx + w * 0.6, deck, t + 7, w * 0.55, s * 0.55, 7);
  embers(g, fx, deck - 6, t, 30, { k: 0.3 + I * 0.7, rise: 62, wind: 44 });
  for (const [fr, dir] of [[0.32, 1], [0.88, -1]]) { // l'équipage, de part et d'autre ; puis les lances, un arc d'eau continu
    const x0 = Math.round(bx + sh.x(fr)), y0 = deckUnder(sh, bx, wy, x0 + 1) - 7, dx = Math.abs(fx - x0) - 3;
    person(g, x0, y0, '#e8a33a', { hat: '#c0392b' });
    if (t > 2.8) for (let i = 0; i < 34; i++) { const k = (t * 1.5 + i / 34) % 1; R(g, x0 + 1 + dir * k * dx, y0 + 3 - Math.sin(k * Math.PI) * 11 + k * (deck - 6 - y0) + (i % 3) * 0.7, 1, 1, i % 3 ? '#cfe6f4' : '#ffffff'); }
  }
  if (wet > 0.05) for (let i = 0; i < 12; i++) { const k = (t * 0.55 + i / 12) % 1; puff(g, fx + (i % 5 - 2) * 4 + k * 8, deck - 2 - k * 20, 2 + k * 5 * wet, '#c9d2da', '#ffd9a8', 0.25 + k * 0.75); }
  // les lueurs : le foyer, la fumée, la mer devant lui, la passerelle
  lamp(g, fx, deck - 6, 30 + 44 * f, '#ff6f1b', 0.4 + 0.8 * f); lamp(g, fx + 12, deck - 28, 74 * f, '#ff5116', 0.5 * f);
  lamp(g, fx, 94, 88 * f, '#ff6213', 0.6 * f, 0.3); if (sh.bridge) lamp(g, bx + sh.bridge.x2, wy - 14, 16, '#ffcc66', 0.35);
  vignette(g, 'rgba(6,4,14,A)', 0.4);
}
