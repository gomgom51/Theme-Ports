// Un nouveau bureau (niveau gagné), en grand écran (bigfilm.js), dans les pièces repeintes en profondeur (officepx.js). L'ascenseur
// d'avant (choix du propriétaire, 2026-11-30), et quelqu'un dedans : le vieux capitaine monte avec son carton d'affaires, les étages
// défilent derrière sa cage de laiton ; il arrive dans une pièce éteinte que la fenêtre seule éclaire, la traverse, les lampes
// s'allument sur son passage, il fait le tour du bureau, pose son carton, s'assoit et lève sa tasse. Puis l'image se promène dans
// la pièce, la vue vivante derrière lui (officeview.js ; la photo si la carte graphique manque).
// variant : { rooms (une pièce par niveau, de l'ancien au nouveau, officeShot), from, to (niveaux 0..n-1), levels (nombre de niveaux) }.
import { hash, R, clamp01 } from './pixel.js';
import { GW, GH, span, smooth, keep, sheet, grad, shine, oval, dark, lite, bigFilm } from './bigfilm.js';
import { eyes, shutEyes, beam, tune } from './bigcast.js';
import { captain, COAT } from './bigcaptain.js';
import { officeLayers } from './officescene.js';
import { officeView, PHOTO } from './officeview.js';
import { Stage } from './livingstage.js';
import { logoMask } from './officepx.js';
import { isLightColor } from './logos.js';

const INK = '#17100e', HI = '#f2d48c', BRASS = '#d7aa55', MID = '#b1823a', LO = '#8a6426', DEEP = '#5a3c14', SKIN = '#f0c8a0', NIGHT = '#0e1430';
const LIFT = { start: 0.6, ride: 1.8, perLevel: 0.7 }; // le son fourni (sons/scene-office.mp3) est calé dessus : la cloche à l'arrivée, la grille 0,9 s après
// Après l'arrivée : la grille s'ouvre, il marche, les lampes (droite, centre, gauche), le carton, le fauteuil, la tasse, la promenade.
const ON = { gate: 0.75, walk: [1.1, 3.5], lamps: [1.4, 2.05, 2.7], box: 3.6, sit: 4.2, toast: 4.9, stroll: 7.4 };
const S = 6, FLOOR = 318, SLAB = 84, TALL = 236, HALF = 78; // le capitaine, le sol de la cage, l'épaisseur entre deux étages, la cage
const RIGHT = 445, CAGE = 500 + RIGHT; // la pièce fait 1045 pixels de large, l'image 600 : au bout à droite, là où la cage arrive
// Chaque pièce où l'on monte, niveaux 2 à 5 (pixels de l'image, comptés depuis son bord gauche) : le milieu du fauteuil, ses pieds une fois assis, le bout du bureau, son plateau.
const SEATS = [{ x: 535, y: 318, desk: 704, top: 266 }, { x: 523, y: 306, desk: 699, top: 254 }, { x: 552, y: 308, desk: 744, top: 254 }, { x: 552, y: 312, desk: 705, top: 276 }];
const mix = (a, b, k) => a + (b - a) * k;
// Des rectangles à l'échelle u, posés en (x, y), sans jour entre deux voisins.
const at = (g, x, y, u) => (a, b, w, h, c) => { const X = Math.round(x + a * u), Y = Math.round(y + b * u); g.fillStyle = c; g.fillRect(X, Y, Math.round(x + (a + w) * u) - X, Math.round(y + (b + h) * u) - Y); };

// ---------- La pièce, ses lampes, sa vue ----------
const lampAt = (T, k) => (T < k ? 0 : T < k + 0.05 ? 0.7 : T < k + 0.12 ? 0.12 : smooth(span(T, k + 0.12, k + 0.3))); // elle hésite, puis tient
const ZONES = [0.24, 0.42, 0.6, 0.78]; // la gauche, le centre, la droite : où l'une laisse place à l'autre (part de la largeur)
const lightAt = (x, [r, c, l]) => { const u = x / (RIGHT + GW); return u < ZONES[1] ? mix(l, c, span(u, ZONES[0], ZONES[1])) : mix(c, r, span(u, ZONES[2], ZONES[3])); };
const cutOut = (img, mask, c = null) => { c ||= sheet(img.width, GH, () => {}); const q = c.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(img, 0, 0); q.globalCompositeOperation = 'destination-in'; q.drawImage(mask, 0, 0); q.globalCompositeOperation = 'source-over'; return c; };
// La pièce à la lumière du moment, et ce qui passe devant lui : [pièce, devant].
function lighted(s, set, on) {
  if (s.set !== set) Object.assign(s, { set, near: [cutOut(set.dark, set.front), cutOut(set.lit, set.front)] });
  if (on.every((k) => k <= 0)) return [set.dark, s.near[0]];
  if (on.every((k) => k >= 1)) return [set.lit, s.near[1]];
  const w = set.lit.width, [a, b] = (s.pair ||= [0, 1].map(() => sheet(w, GH, () => {}))), q = a.getContext('2d'), [r, c, l] = on, veil = q.createLinearGradient(0, 0, w, 0);
  ZONES.forEach((z, i) => veil.addColorStop(z, `rgba(0,0,0,${[l, c, c, r][i]})`));
  q.globalCompositeOperation = 'copy'; q.drawImage(set.lit, 0, 0); q.globalCompositeOperation = 'destination-in'; q.fillStyle = veil; q.fillRect(0, 0, w, GH);
  const p = b.getContext('2d'); p.globalCompositeOperation = 'copy'; p.drawImage(set.dark, 0, 0); p.globalCompositeOperation = 'source-over'; p.drawImage(a, 0, 0);
  return [b, cutOut(b, set.front, a)];
}
let gl = null; // une seule toile WebGL pour tous les bureaux gagnés ; false : pas de carte graphique, la vue reste une photo
function windowOf(s, o, set, t) {
  if (gl === null) try { gl = new Stage(document.createElement('canvas')); gl.canvas.addEventListener('webglcontextlost', () => { gl = false; }); } catch { gl = false; }
  if (!gl) return set?.view;
  s.view ||= officeView(o.tier, o.shadow, { color: o.color, logo: o.logo });
  if (!s.pane || Math.abs(t - s.at) > 0.03) { const { w, h } = s.view; gl.size(w, h); s.view.frame(gl, PHOTO + t); s.at = t; s.pane ||= sheet(w * 2, h * 2, () => {}); s.pane.getContext('2d').drawImage(gl.canvas, 0, 0, w * 2, h * 2); }
  return s.pane;
}

// ---------- La dalle, le cadran, la cage ----------
const DIG = { 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'] };
const digit = (g, n, x, y, z, c) => (DIG[n] || []).forEach((r, j) => [...r].forEach((b, k) => { if (b === '1') R(g, x + k * z, y + j * z, z, z, c); }));
const slab = (n) => keep(`of-slab${n}`, () => sheet(GW, SLAB, (g) => { // entre deux étages : le plancher du dessus, le béton et ses tuyaux, la poutre ; n : l'étage où l'on arrive
  R(g, 0, 0, GW, SLAB, INK); g.drawImage(grad(['#8a5a32', '#5a3820'], GW, 7), 0, 1); R(g, 0, 1, GW, 1, '#c08a54'); for (let x = 0; x < GW; x += 38) R(g, x, 1, 1, 7, INK);
  g.drawImage(grad(['#8b8d8e', '#6d7075', '#50545c'], GW, 44), 0, 9); for (let i = 0; i < 700; i++) R(g, hash(i, 977) % GW, 10 + hash(i, 978) % 42, 1 + i % 2, 1, i % 3 ? '#5c6066' : '#a0a2a2');
  for (let i = 0; i < 9; i++) for (let j = 0, x = hash(i, 5) % GW, y = 12 + hash(i, 6) % 12; j < 26; j++) { R(g, x, y, 1, 1, '#3e4148'); x += hash(j, i) % 3 - 1; y += hash(j, i + 40) % 2; if (y > 50) break; }
  for (const [y, h, c] of [[18, 7, '#b8693a'], [38, 5, '#7d8894']]) { R(g, 0, y - 1, GW, h + 2, INK); R(g, 0, y, GW, h, c); R(g, 0, y + 1, GW, 1, lite(c, 0.45)); R(g, 0, y + h - 2, GW, 2, dark(c, 0.6)); for (let x = 34 + y * 2; x < GW; x += 128) { R(g, x - 1, y - 4, 9, h + 8, INK); R(g, x, y - 3, 7, h + 6, '#565c66'); R(g, x, y - 3, 7, 1, '#9aa1ab'); R(g, x + 3, y - 2, 1, 1, '#d0d4da'); } }
  g.drawImage(grad(['#6a727e', '#454c57', '#2f353e'], GW, 25), 0, 55); R(g, 0, 53, GW, 2, INK); R(g, 0, 55, GW, 1, '#9aa4b0'); R(g, 0, 61, GW, 1, INK); R(g, 0, 74, GW, 1, INK); R(g, 0, 75, GW, 1, '#8a94a0'); for (let x = 9; x < GW; x += 24) { R(g, x - 1, 65, 6, 6, INK); R(g, x, 66, 4, 4, '#8a94a0'); R(g, x, 66, 2, 2, '#c8d0d8'); }
  oval(g, 120, 31, 21, 21, INK); oval(g, 120, 31, 19, 19, BRASS, MID); oval(g, 120, 31, 15, 15, '#241e17'); digit(g, n, 114, 21, 4, HI);
}));
function dial(g, cx, cy, a, n, lit) { // le cadran d'étage : l'aiguille suit la montée, l'arrivée s'allume
  g.drawImage(keep('of-dial', () => sheet(108, 64, (q) => { for (let d = -50; d <= 0; d++) { const w = Math.round(Math.sqrt(50 * 50 - d * d)); R(q, 54 - w - 1, 51 + d, w * 2 + 2, 1, INK); } for (let d = -48; d <= 0; d++) { const w = Math.round(Math.sqrt(48 * 48 - d * d)), f = d > -41 ? Math.round(Math.sqrt(41 * 41 - d * d)) : 0; R(q, 54 - w, 51 + d, w * 2, 1, d < -42 ? HI : d < -22 ? BRASS : MID); R(q, 54 - w, 51 + d, 2, 1, HI); if (f) { R(q, 54 - f - 1, 51 + d, f * 2 + 2, 1, DEEP); R(q, 54 - f, 51 + d, f * 2, 1, '#241e17'); } } R(q, 2, 51, 104, 12, INK); R(q, 3, 52, 102, 10, MID); R(q, 3, 52, 102, 2, HI); R(q, 3, 60, 102, 2, LO); })), cx - 54, cy - 51);
  const ang = (i) => Math.PI * (0.86 - (n > 1 ? i / (n - 1) : 0.5) * 0.72);
  for (let i = 0; i < n; i++) { const x = Math.round(cx + Math.cos(ang(i)) * 30) - 3, y = Math.round(cy - Math.sin(ang(i)) * 30) - 5; if (i === lit) { shine(g, x + 3, y + 5, 26, 26, '#ffe0a0', 0.9); R(g, x - 4, y - 4, 14, 18, INK); R(g, x - 3, y - 3, 12, 16, HI); } digit(g, i + 1, x, y, 2, i === lit ? '#2a1a0e' : '#c9b48a'); }
  const th = ang(a); beam(g, cx, cy - 2, cx + Math.cos(th) * 23, cy - 2 - Math.sin(th) * 23, 2, HI); oval(g, cx, cy - 2, 5, 5, INK); oval(g, cx, cy - 2, 3, 3, BRASS); R(g, cx - 1, cy - 4, 2, 2, HI);
}
// La cage de laiton, dessinée une fois : le fond (boiserie, grillage, main courante), puis ce qui passe devant lui (montants, frise, corniche).
const CW = HALF * 2 + 24, CH = TALL + 18; // la feuille ; le sol à CH - 14
const cageArt = (front) => keep(`of-cage${front}`, () => sheet(CW, CH, (g) => {
  const m = CW / 2, y = CH - 14, top = y - TALL, x0 = m - HALF, x1 = m + HALF;
  if (!front) {
    for (let v = top + 34; v < y - 92; v++) for (let x = x0 + 8; x < x1 - 8; x++) { const p = (x + v) % 14, q = (x - v + 1400) % 14; if (p < 2 || q < 2) R(g, x, v, 1, 1, p === 0 || q === 0 ? '#7a5a26' : DEEP); }
    R(g, x0 + 6, y - 92, HALF * 2 - 12, 92, INK); g.drawImage(grad(['#7c4426', '#5c2f1a', '#3e1f12'], HALF * 2 - 16, 82), x0 + 8, y - 84);
    for (let i = 0; i < 4; i++) { const x = x0 + 12 + i * 34; R(g, x, y - 78, 30, 66, INK); g.drawImage(grad(['#6a3820', '#4e2716'], 28, 64), x + 1, y - 77); R(g, x + 1, y - 77, 28, 1, '#a8683c'); R(g, x + 1, y - 77, 1, 64, '#8a5230'); }
    R(g, x0 + 6, y - 94, HALF * 2 - 12, 9, INK); R(g, x0 + 6, y - 93, HALF * 2 - 12, 7, BRASS); R(g, x0 + 6, y - 92, HALF * 2 - 12, 2, '#fff0c0'); R(g, x0 + 6, y - 88, HALF * 2 - 12, 2, LO);
    R(g, x0 - 2, y - 1, HALF * 2 + 4, 14, INK); g.drawImage(grad(['#8a5a34', '#5c3a20'], HALF * 2, 6), x0, y); return;
  }
  const post = (x) => { R(g, x - 1, top + 16, 12, TALL - 14, INK); [DEEP, MID, BRASS, HI, '#fff0c0', HI, BRASS, MID, LO, DEEP].forEach((c, i) => R(g, x + i, top + 16, 1, TALL - 15, c)); for (const v of [40, 132, TALL - 12]) { R(g, x - 3, top + v, 16, 10, INK); R(g, x - 2, top + v + 1, 14, 8, BRASS); R(g, x - 2, top + v + 2, 14, 2, '#fff0c0'); R(g, x - 2, top + v + 7, 14, 2, LO); } };
  post(x0); post(x1 - 10);
  R(g, x0 + 10, top + 16, HALF * 2 - 20, 22, INK); for (let i = 0; i < 9; i++) { const x = x0 + 18 + i * 15; for (let j = -6; j <= 6; j++) { const w = 6 - Math.abs(j); R(g, x - w, top + 26 + j, w * 2 + 1, 1, j < 0 ? HI : MID); if (w > 2) R(g, x - w + 2, top + 26 + j, w * 2 - 3, 1, '#2c2013'); } R(g, x, top + 25, 1, 3, '#fff0c0'); }
  R(g, x0 + 10, top + 35, HALF * 2 - 20, 4, BRASS); R(g, x0 + 10, top + 35, HALF * 2 - 20, 1, '#fff0c0'); R(g, x0 + 10, top + 39, HALF * 2 - 20, 1, INK);
  [[-10, 0, 4], [-7, 4, 4], [-3, 8, 4], [0, 12, 4]].forEach(([d, v, h], i) => { R(g, x0 + d - 1, top + v - 1, HALF * 2 - d * 2 + 2, h + 2, INK); R(g, x0 + d, top + v, HALF * 2 - d * 2, h, i % 2 ? MID : BRASS); R(g, x0 + d, top + v, HALF * 2 - d * 2, 1, i % 2 ? HI : '#fff0c0'); });
  R(g, m - 12, top + 39, 24, 7, INK); R(g, m - 10, top + 40, 20, 5, '#fff6d8'); // le plafonnier
  R(g, x0 - 5, y + 2, HALF * 2 + 10, 12, INK); R(g, x0 - 4, y + 3, HALF * 2 + 8, 9, MID); R(g, x0 - 4, y + 3, HALF * 2 + 8, 2, '#fff0c0'); R(g, x0 - 4, y + 10, HALF * 2 + 8, 2, LO); for (let x = x0 + 4; x < x1; x += 15) { R(g, x, y + 6, 3, 3, DEEP); R(g, x, y + 6, 1, 1, HI); }
}));
function gate(g, x, y, open) { // la grille en accordéon, à hauteur de poitrine : elle se replie à droite
  const w = mix(HALF * 2 - 22, 30, open), x1 = x + HALF - 11, x0 = x1 - w, n = 9, y0 = y - 104, y1 = y - 2;
  for (let i = 0; i < n - 1; i++) { const a = x0 + (i * w) / (n - 1), b = x0 + ((i + 1) * w) / (n - 1); for (const [p, q] of [[y0 + 8, y0 + 46], [y0 + 50, y0 + 92]]) { beam(g, a, p, b, q, 2, LO); beam(g, a, q, b, p, 2, MID); } }
  for (let i = 0; i < n; i++) { const a = Math.round(x0 + (i * w) / (n - 1)); R(g, a - 1, y0, 4, y1 - y0, INK); R(g, a, y0, 2, y1 - y0, BRASS); R(g, a, y0, 1, y1 - y0, HI); }
  for (const v of [y0 - 1, y1 - 5]) { R(g, x0 - 3, v - 1, w + 7, 7, INK); R(g, x0 - 2, v, w + 5, 5, BRASS); R(g, x0 - 2, v, w + 5, 1, '#fff0c0'); } R(g, x0 - 5, y0 + 34, 6, 18, INK); R(g, x0 - 4, y0 + 35, 4, 16, HI);
}
function cage(g, x, y, front, open, a, n, lit) { // y : son sol
  const top = y - TALL; if (!front) for (const d of [-16, -11, 9, 14]) { R(g, x + d, -10, 3, top + 12, INK); R(g, x + d + 1, -10, 1, top + 12, '#8e98a4'); }
  g.drawImage(cageArt(front), x - CW / 2, y - CH + 14); if (!front) { shine(g, x, top + 60, 82, 90, '#ffd890', 0.5); return; }
  gate(g, x, y, open); dial(g, x, top - 13, a, n, lit); shine(g, x, top + 43, 46, 22, '#ffe8b0', 0.8);
}

// ---------- Le capitaine, son carton, sa tasse ----------
function carton(g, x, y, c, logo, hop) { // ses affaires : la carte marine roulée, la plante, sa première maquette ; hop : elles sautent quand il le pose
  const P = at(g, x, y, S / 5), h = (i) => -Math.round(Math.abs(Math.sin(clamp01(hop - i * 0.12) * Math.PI)) * (8 + i * 3)), a = h(1), b = h(2), d = h(3);
  P(-22, -63 + a, 7, 36, INK); P(-21, -62 + a, 5, 34, '#e8dcb8'); P(-21, -62 + a, 2, 34, '#fbf4dc'); P(-21, -62 + a, 5, 3, '#c8b888'); P(-21, -50 + a, 5, 3, '#b8322a');
  const px = x + 18, py = y - 50 + b; for (const [k, q] of [[7, INK], [4, null]]) for (let i = 0; i < 7; i++) { const e = -2.7 + i * 0.36; beam(g, px, py, px + Math.cos(e) * 17, py + Math.sin(e) * (16 + (i % 2) * 6), k, q || (i % 2 ? '#3f8a4c' : '#5cb060')); } P(8, -43 + b, 14, 16, INK); P(9, -42 + b, 12, 14, '#b8643c'); P(9, -42 + b, 12, 3, '#e0906a'); P(18, -39 + b, 3, 11, '#8a4628');
  P(-5, -55 + d, 3, 23, INK); P(-14, -35 + d, 22, 10, INK); P(-13, -34 + d, 20, 5, '#2c3e50'); P(-11, -29 + d, 16, 3, '#8e2f24'); P(-4, -54 + d, 1, 21, '#c8a878'); for (let i = 0; i < 14; i++) { P(-2, -52 + i + d, 1 + i * 0.6, 1, '#f4f0e4'); if (i < 12) P(-5 - i * 0.6, -50 + i + d, i * 0.6 + 1, 1, '#dcd4c0'); }
  P(-29, -33, 58, 33.5, INK); P(-28, -32, 56, 31.5, '#c08a52'); P(-28, -32, 56, 3, '#ecc48c'); P(-28, -3, 56, 2.5, '#94622f'); P(18, -29, 10, 26, '#a4713c'); P(-4, -32, 8, 10, '#efdcb2'); for (let i = 0; i < 9; i++) P(-24 + (hash(i, 8) % 38), -20 + (hash(i, 9) % 14), 4, 1, '#b07c46');
  oval(g, x - 1, y - 14, 13, 13, INK); oval(g, x - 1, y - 14, 12, 12, c); const m = logoMask(logo, 18); m?.forEach((r, j) => r.forEach((v, i) => { if (v) R(g, x - 1 - r.length / 2 + i, y - 14 - m.length / 2 + j, 1, 1, isLightColor(c) ? '#1c1a20' : '#ffffff'); }));
}
function cup(g, x, y, c, shadow) { // sa tasse, aux couleurs de la compagnie ; sur la liste noire, un verre
  const P = at(g, x, y, 1.1); if (shadow) { P(-9, -19, 18, 20, INK); P(-8, -18, 16, 18, '#a8bcc8'); P(-8, -10, 16, 8, '#c8762a'); P(-8, -10, 16, 2, '#f0b050'); P(-7, -18, 3, 17, '#eaf4f8'); P(5, -18, 2, 17, '#7a8e9a'); P(-3, -13, 6, 6, '#e8f0f4'); return; }
  P(6, -16, 9, 13, INK); P(7, -14, 6, 9, c); P(7, -12, 3, 5, INK); P(-10, -20, 18, 21, INK); P(-9, -19, 16, 19, c); P(-9, -19, 4, 19, lite(c, 0.35)); P(4, -19, 3, 19, dark(c, 0.7)); P(-9, -19, 16, 3, '#f4f0e4');
}
const SHADY = ['#7a4cc0', '#2a1746', '#e8ecf4']; // sa casquette sur la liste noire : le violet et l'argent de la flotte fantôme (demande du propriétaire, 2026-12-24)
const old = (g, x, y, look, { step = 0, sing = 0, shut = false, smile = false, shadow = false } = {}) => { captain(g, x, y, S, { arms: [null, null], step, sing, ...(shadow ? { crown: SHADY } : {}) }); if (smile) { R(g, x - 7, y - 109, 4, 3, '#6a3a30'); R(g, x - 4, y - 107, 13, 3, '#6a3a30'); R(g, x + 8, y - 109, 4, 3, '#6a3a30'); } if (shut) shutEyes(g, x, y, S, SKIN); else eyes(g, x, y, S, look[0], look[1]); };
const sleeve = (g, d, x0, y0, x1, y1, x2, y2) => { const c = d > 0 ? lite(COAT, 0.12) : dark(COAT, 0.82); beam(g, x0, y0, x1, y1, 17, c); beam(g, x1, y1, x2, y2, 14, COAT); R(g, x2 - 7, y2 - 7, 14, 13, SKIN); };
// Lui et ce qu'il porte, peints à part : cernés d'encre comme les meubles, assombris par la pièce éteinte (dim), puis posés.
let layer = null, shape = null;
function inked(g, dim, paint) {
  layer ||= sheet(GW, GH, () => {}); shape ||= sheet(GW, GH, () => {}); const a = layer.getContext('2d'), b = shape.getContext('2d');
  a.clearRect(0, 0, GW, GH); paint(a); if (dim > 0.01) { a.save(); a.globalCompositeOperation = 'source-atop'; a.globalAlpha = dim; R(a, 0, 0, GW, GH, NIGHT); a.restore(); }
  b.save(); b.globalCompositeOperation = 'copy'; b.drawImage(layer, 0, 0); b.globalCompositeOperation = 'source-in'; R(b, 0, 0, GW, GH, INK); b.restore();
  for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(shape, x, y); g.drawImage(layer, 0, 0);
}

// Ce qu'un film garde d'une image à l'autre (les couches de sa pièce, sa vue), tant que sa scène est à l'écran.
const films = new WeakMap();
function stateOf(v, room) { let s = films.get(v); if (!s) { s = { layers: room ? officeLayers(room) : () => null }; films.set(v, s); } return s; }

export const paintBigOffice = bigFilm((g, t, o) => {
  const v = o.variant || {}, rooms = v.rooms || [], from = v.from ?? 0, to = v.to ?? from + 1, levels = Math.max(1, to - from), n = v.levels || 5, home = rooms.at(-1)?.o || { tier: to }, C = o.color || home.color || '#c0392b';
  const s = stateOf(v, rooms.at(-1)), set = s.layers(), seat = SEATS[Math.max(0, Math.min(SEATS.length - 1, to - 1))];
  const dur = LIFT.ride + LIFT.perLevel * (levels - 1), T = t - LIFT.start - dur, p = clamp01((t - LIFT.start) / dur), q = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2, step = GH + SLAB;
  const settle = T > 0 && T < 0.12 ? 2 : T >= 0.12 && T < 0.22 ? 1 : 0, cam = q * levels * step - settle, on = ON.lamps.map((k) => lampAt(T, k));
  // la caméra : au bout de la pièce où la cage arrive, puis elle le suit jusqu'à son fauteuil, puis elle se promène
  const face = seat.x - 296, roam = Math.max(0, T - ON.stroll), pan = Math.round(mix(RIGHT, face, smooth(span(T, 1.25, 3.8))) + Math.sin(roam * 0.14) * Math.min(face, RIGHT - face) * 0.92 * smooth(roam / 5));
  R(g, 0, 0, GW, GH, '#1b1f27'); let near = null;
  rooms.forEach((shot, i) => {
    const y = Math.round(cam - i * step), last = i === rooms.length - 1; if (last && t < 0.1) windowOf(s, home, set, t); // la vue se prépare avant le départ
    if (y >= GH || y <= -GH) return; if (!last || !set) { const c = shot()?.canvas; if (c) g.drawImage(c, last ? -pan : Math.round((GW - c.width) / 2), y); return; }
    const [room, front] = lighted(s, set, on), [x, vy, w, h] = set.at, view = windowOf(s, home, set, t); near = front;
    R(g, 0, y, GW, GH, INK); if (view) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(view, x - pan, y + vy, w, h); g.imageSmoothingEnabled = false; } g.drawImage(room, -pan, y);
  });
  for (let i = 1; i <= levels; i++) { const y = Math.round(cam - i * step + GH); if (y > -SLAB && y < GH) g.drawImage(slab(from + i + 1), 0, y); }
  // la cage : ses lampes éclairent la pièce noire ; elle repart quand il est sorti
  const away = smooth(span(T, 2.1, 3.1)), cx = T > 0 ? CAGE - pan : 500, cy = FLOOR + settle - Math.round(away * 420), open = smooth(span(T, ON.gate, ON.gate + 0.35)), here = cy > -20, dusk = T > 0 ? 1 - on[0] : 0;
  if (here && T > 0) { shine(g, cx, cy - 110, 250, 190, '#ffc878', 0.22 * dusk * (1 - away)); shine(g, cx - 30, FLOOR + 6, 190, 22, '#ffd890', 0.4 * dusk * (1 - away)); }
  const go = mix(span(T, ...ON.walk), smooth(span(T, ...ON.walk)), 0.6), rx = mix(CAGE, seat.x, go), x = Math.round(T > 0 ? rx - pan : 500), inside = T < ON.walk[0] + 0.1, walking = go > 0 && go < 1;
  const cageFront = () => { if (here) { cage(g, cx, cy, true, open, from + levels * q + (p < 1 ? Math.sin(p * Math.PI * levels * 2) * 0.03 : 0), n, T > 0 ? to : null); if (T > 0 && T < 0.4) shine(g, cx, cy - TALL - 30, 150, 110, '#fff2c0', 0.9 * (1 - T / 0.4)); } };
  if (here) cage(g, cx, cy, false); if (!inside) cageFront();
  // lui : debout dans la cage, puis au premier plan, puis derrière son bureau, puis assis
  const back = smooth(span(rx, seat.desk + 100, seat.desk + 32)), sit = smooth(span(T, ON.sit, ON.sit + 0.25)), ride = p > 0 && p < 1 ? Math.round(Math.sin(t * 22) * 0.7) : 0, stride = walking ? 1 + (Math.floor(T * 7) % 2) : 0;
  const feet = Math.round(mix(mix(FLOOR + (inside ? settle : 0) + ride, 328, smooth(span(go, 0, 0.15))), 298, back) + (seat.y - 298) * sit) + (T > ON.sit + 0.25 && T < ON.sit + 0.37 ? 3 : 0), put = smooth(span(T, ON.box, ON.box + 0.4)), wow = T > ON.lamps[0] && T < ON.box;
  const blink = (t + 0.4) % 2.9 < 0.12, dim = inside ? 0.12 * dusk : 0.62 * (1 - lightAt(rx, on)) * smooth(span(T, 1.2, 1.7)), boxTo = [seat.desk - 38 - pan, seat.top], sh = feet - 15.5 * S;
  const u = T - ON.toast, cheer = u < 0 ? 0 : smooth(span(u, 0, 0.35)) * (1 - smooth(span(u, 1.7, 2.1))), w = Math.max(0, u - 4.5) % 8, sip = u > 4.5 ? smooth(span(w, 0.2, 0.6)) * (1 - smooth(span(w, 1.8, 2.2))) : 0, resting = T > ON.sit;
  const bx = Math.round(mix(x + 1, boxTo[0], put)), by = Math.round(mix(feet - 28 - (walking ? Math.abs(Math.sin(T * 11)) * 2 : 0), boxTo[1], put) - Math.sin(put * Math.PI) * 46), holding = T < ON.sit;
  const look = T < 0 ? (p > 0 ? [0, -1] : [-1, 0]) : wow ? [T < 2.9 ? -1 : Math.sin(T * 5), -0.6] : holding ? [T > ON.box ? 1 : -1, 0] : cheer > 0.4 ? [0, 0] : sip > 0.4 ? [0, -0.4] : [Math.sin(T * 0.7) > 0.5 ? -1 : Math.sin(T * 0.7) < -0.75 ? 1 : 0, 0];
  if (inside || set) inked(g, dim, (a) => { // sans la découpe du bureau (image absente), il ne sort pas de la cage
    old(a, x, feet, look, { shadow: home.shadow, step: stride, sing: wow && T > ON.lamps[1] ? 0.8 : 0, smile: resting && sip < 0.3, shut: blink || sip > 0.85 || (T > ON.sit + 0.1 && T < ON.sit + 0.5) });
    if (holding) { if (put < 0.3) carton(a, bx, by, C, home.logo, T > 0 && T < 0.7 ? T / 0.7 : p > 0 && t < LIFT.start + 0.5 ? (t - LIFT.start) / 0.5 : 0); for (const d of [-1, 1]) sleeve(a, d, x + (d > 0 ? 25 : -19), sh + 3, mix(x + (d > 0 ? 39 : -33), (x + bx) / 2 + d * 20, put), Math.min(by - 22, sh + 48), bx + (d > 0 ? 33 : -33), by - 17); }
    else if (home.model && to > 1) sleeve(a, -1, x - 19, sh + 3, x - 34, sh + 40, x - 20, sh + 66); // sa main gauche, derrière la maquette
  });
  if (near && T > 0) g.drawImage(near, -pan, 0); // son bureau et ce qui est dessus passent devant lui
  if (set && put >= 0.3) inked(g, 0, (a) => carton(a, bx, by, C, home.logo, T > ON.box + 0.4 ? (T - ON.box - 0.4) / 0.6 : 0));
  if (set && resting) { // la tasse levée à votre santé, puis une gorgée de temps en temps
    const hx = x + 50 - cheer * 4 - sip * 38, hy = seat.top - 10 - cheer * (seat.top - sh + 32) - sip * (seat.top - sh + 6), ex = x + 42 + cheer * 6, ey = Math.min(sh + 42, seat.top - 14) - cheer * 16 - sip * 6; inked(g, 0, (a) => {
      if (!(home.model && to > 1)) sleeve(a, -1, x - 19, sh + 3, x - 36, Math.max(sh + 34, seat.top - 26), x - 18, seat.top - 6); beam(a, x + 25, sh + 3, ex, ey, 17, lite(COAT, 0.12)); beam(a, ex, ey, hx, hy, 14, COAT); cup(a, hx + 4, hy + 9, C, home.shadow); R(a, hx - 8, hy - 7, 9, 13, SKIN); });
    if (!home.shadow) for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; g.globalAlpha = 0.6 * (1 - k); R(g, hx + 2 + Math.sin(k * 7 + i) * 3, hy - 16 - k * 20, 2, 4, '#ffffff'); } g.globalAlpha = 1;
  }
  if (inside) cageFront();
  if (set && T > ON.lamps[2] + 1) tune(g, t, set.juke.x - pan, set.juke.y - 4); // la musique de la maison
  if (T > ON.sit + 0.1) for (let i = 0; i < 170; i++) { const d = (hash(i, 61) % 100) / 100, k = (T - ON.sit - 0.1) / 2.8 - d * 0.5; if (k < 0 || k > 1) continue; R(g, hash(i, 62) % GW + Math.sin(T * 3 + i) * 9, -8 + k * 350, i % 3 ? 5 : 4, Math.abs(Math.sin(T * 7 + i)) * 6 + 1, [C, HI, '#ffffff', '#5fd3e8', '#ff8a7a', lite(C, 0.35)][i % 6]); }
});
