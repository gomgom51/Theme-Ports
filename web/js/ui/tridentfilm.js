// Film 1 du trident des sept mers : la question, posée sur l'écran d'ouverture du jeu ; les six conseillers donnent chacun leur avis, très
// vite ; « Et qui décide ? » « Moi ! » ; on fonce vers l'horizon, le vent autour de nous ; le trident se lève devant le soleil ; on l'habille en
// prix à gagner ; il prend la forme de chaque conseiller et s'arrête sur celui de l'année.
import { shine } from './bigfilm.js';
import { SunsetFilm } from './sunsetfilm.js';
import { talker } from './talker.js';
import { drawTrident, stoneAt } from './trident.js';
import { runSea } from './tridentsea.js';
import { theatre, spots, sparkle, star, plate } from './tridentstage.js';
import { FW, FH, INK, CREAM, GOLD, HOSTS, HUE, DEEP, NAMES, back, out3, in3, mix, smooth, span, clamp01, hash, R, playOn, typed, widthOf, slab, rush, burst, face, closeUp } from './tridentkit.js';

export const WORDS = {
  en: { ask: 'What makes a great captain?', petruta: ['The one every', 'harbour knows.'], grace: ['The one the world', 'can count on.'], leo: ['The one history', 'remembers.'], max: ['The one who', 'owns the sea.'], viktor: ['The one who', 'dares everything.'], augustin: ['The one who', 'loves ships.'], who: 'And who decides?', me: 'Me!', name: 'The Seven Seas Trident', why: ['Every summer, one challenge.', 'One captain takes it home.'], test: 'Every year, one of them sets the test', year: (n) => `This year: ${n}` },
  fr: { ask: 'Qu\'est-ce qui fait un grand capitaine ?', petruta: ['Celui que tous', 'les ports connaissent.'], grace: ['Celui sur qui', 'le monde peut compter.'], leo: ['Celui dont l\'histoire', 'se souvient.'], max: ['Celui à qui', 'la mer appartient.'], viktor: ['Celui qui', 'ose tout.'], augustin: ['Celui qui aime', 'les bateaux.'], who: 'Et qui décide ?', me: 'Moi !', name: 'Le Trident des Sept Mers', why: ['Chaque été, un défi.', 'Un seul capitaine l\'emporte.'], test: 'Chaque année, l\'un d\'eux choisit l\'épreuve', year: (n) => `Cette année : ${n}` },
};
// Les temps forts, en secondes, mesurés sur la chanson « Harbour at Dawn » (Suno, faite par l'auteur ; 38,7 s, une mesure = 1,893 s). Le film suit
// la chanson, jamais l'inverse : une autre chanson, d'autres secondes, et rien d'autre à toucher.
const ASK = 0.38, KNOCK = [3.51, 3.75]; // premier coup : la question s'écrit ; les basses entrent : elle sursaute
const LAND = [4.23, 6.17, 8.11, 10, 11.92, 13.83], COME = 0.2, FACES = LAND.map((s) => s - COME), A = FACES[0]; // un avis par mesure ; le panneau se pose sur le temps (Max sur le premier fracas)
const B = 15.6, ME = 16.65, POP = 17.12, GO = 17.6; // plus doux : « Et qui décide ? » ; le roulement : « Moi ! » ; le grand fracas : le vent
const RISE = 18.3, LIT = 21.39, FLASH = 23.28, SHOW = FLASH; // la mélodie monte : le trident sort ; le coup grave : il prend la lumière ; les rideaux
const NAME = 25.17, WHY = 26.36, STONES = [27.05, 27.4, 27.76, 28.12, 28.46, 28.73]; // le deuxième fracas : le nom ; six coups : six pierres
const TURN = 28.93, STEPS = [28.93, 29.41, 29.89, 30.36, 30.84, 31.19, 31.55, 31.78, 32.12, 32.49, 32.72, 32.96, 33.2, 33.44, 33.66, 33.9, 34.14]; // une forme par coup, de plus en plus vite
const PICK = 34.61, SEAL = 35.08; // l'avant-dernier coup : la roue s'arrête ; le dernier : « Cette année », et le théâtre prend sa couleur
export const CLOTH = { max: '#4c4458', grace: '#c8507c' }; // le rideau de l'année : le rouge de Max est déjà celui du théâtre, le beige de Grace y paraît gris
export const LENGTH = 38.7;
// Le film et sa chanson passent un dixième plus lentement que la prise d'origine, sans changer de note (choix du propriétaire, 2026-12-26 : « 0.9 speed
// same pitch », des testeurs le trouvaient trop rapide). Les temps de ce fichier restent ceux de la prise ; l'extérieur, lui, compte en secondes de
// trident.mp3 et trident-court.mp3, déjà ralentis. 230 / 256 : à 0,9 tout rond, l'étirement du son dérive de 70 ms sur la longueur.
const SPEED = 230 / 256;
const slowed = ({ length, still, beats, draw }) => ({ length: length / SPEED, still: still / SPEED, beats: Object.fromEntries(Object.entries(beats).map(([k, s]) => [k, s / SPEED])), draw: (g, t) => draw(g, t * SPEED) });
export const BEATS = { ask: 0, faces: A, who: B, me: ME, go: GO, rise: RISE, lit: LIT, show: SHOW, name: NAME, turn: TURN, pick: PICK, seal: SEAL };

// ---------- L'écran d'ouverture ----------
class Quay extends SunsetFilm { fit() { if (this.W) return; Object.assign(this, { W: FW, H: FH, px: 1, u: Math.min(FH / 270, FW / 380) }); this.canvas.width = FW; this.canvas.height = FH; this.build(); } }
let quay = null, quayAt = null;
function opening(g, t) { quay ||= new Quay(document.createElement('canvas')); const f = Math.floor(t * 24) / 24; if (f !== quayAt) { quay.draw(8 + f, f * 0.8 + 0.6); quayAt = f; } g.drawImage(quay.canvas, 0, 0); }

// ---------- Un avis ----------
const talks = new Map(), talk = (id, s) => { const k = `${id}|${s}`; if (!talks.has(k)) talks.set(k, talker(id, s, { lead: 1, tail: 3 })); return talks.get(k); };
const P = 330; // le panneau du portrait, 320 pixels de dessin
function opinion(g, t, i, W, say) {
  const EACH = (FACES[i + 1] ?? B) - FACES[i], id = HOSTS[i], left = i % 2 === 0, d = left ? -1 : 1, lines = W[id], T = talk(id, lines.join(' ')), last = EACH;
  const come = back(span(t, 0, 0.24)), band = out3(span(t, 0.02, 0.2)), go = in3(span(t, last, EACH + 0.2) * 0.98 + 0.02 * (t > last)), hit = Math.max(0, 1 - Math.abs(t - 0.2) / 0.12);
  const px = (left ? 2 : FW - P - 62) + d * (1 - come) * 460 - d * go * 760, drift = (left ? 1 : -1) * t * 5, sy = Math.round(hit * 4);
  slab(g, -60 + (left ? 1 : -1) * (1 - band) * 760 + (left ? 1 : -1) * go * 760, 92 + sy, FW + 120, 176, 0, (q) => rush(q, t + i, FW + 120, 176, HUE[id], DEEP[id], left ? 1 : -1));
  slab(g, px + drift, 15 - sy, P + 60, P, 60, (q) => { R(q, 0, 0, P + 60, P, DEEP[id]); T.draw(q, t - 0.12, 35, 5, 2); }, { rim: HUE[id] === '#d8b48a' ? '#fff5dc' : CREAM });
  if (hit > 0.3) { g.globalAlpha = hit * 0.4; R(g, 0, 0, FW, FH, '#fff'); g.globalAlpha = 1; }
  if (t > EACH) return; // les mots s'effacent dès que le suivant arrive
  const n = T.text(t - 0.12).length, cx = (left ? 508 : 124) + (left ? 1 : -1) * ((1 - band) * 500 + go * 700), a = lines[0].length, size = Math.min(32, 31 * 222 / Math.max(widthMax(lines), 1));
  say(NAMES[id], cx, 118 + sy, { size: 17, c: GOLD, font: 'bold', w: 0.3 });
  typed(say, lines[0], Math.min(n, a), cx, 162 + sy, { size }); typed(say, lines[1], Math.max(0, n - a - 1), cx, 202 + sy, { size });
}
const fit = (s, size, max) => Math.min(size, size * max / widthOf(s, size)); // le plus grand corps qui tient dans la largeur
const widthMax = (lines) => Math.max(...lines.map((s) => widthOf(s, 31)));

// ---------- « Moi ! » : six bandes en biais, gros plans ----------
const ORDER = ['leo', 'petruta', 'max', 'grace', 'viktor', 'augustin'], SW = 158, LEAN = 46, AX = { leo: 71, petruta: 77, grace: 78, max: 85, viktor: 76, augustin: 77 };
function strips(g, t, W, say, away = 0) {
  const bar = Math.round(22 * out3(span(t, 0, 0.2)) * (1 - away)); R(g, 0, 0, FW, bar, INK); R(g, 0, FH - bar, FW, bar, INK);
  const at = [0, 3, 1, 4, 2, 5]; // l'ordre d'arrivée
  ORDER.forEach((id, i) => {
    const k = at[i] * 0.075, come = out3(span(t, k, k + 0.13)), d = i % 2 ? 1 : -1; if (come <= 0) return;
    const x0 = -26 + i * 107, mx = i - 2.5, x = x0 + mx * away * 330, y = d * (1 - come) * 380 + (i % 2 ? 1 : -1) * away * 90, pop = POP - ME + at[i] * 0.05, open = t > pop, jump = open ? Math.round(Math.abs(Math.sin((t - pop) * 15 + i)) * 3 * Math.max(0, 1 - (t - pop) * 1.2)) : 0;
    slab(g, x, y + 14, SW, 332, LEAN, (q) => { R(q, 0, 0, SW, 332, DEEP[id]); const f = face(id, { mouth: open ? 'open' : 'rest', lift: open && id !== 'viktor' ? 1 : 0 }); q.drawImage(f, SW / 2 - AX[id] * 2, 6 + jump, 320, 320); });
    if (open && away < 0.98) { const z = back(span(t, pop, pop + 0.14)), bx = x + SW / 2 + (i % 2 ? -8 : 10), by = (i % 2 ? 314 : 46) + (i % 2 ? 1 : -1) * away * 150, // ils s'envolent avec le vent
      r = 36, s = burst(r, i + 3, i % 2 ? CREAM : '#ffe9a0'), w = s.width * z, h = s.height * z; g.drawImage(s, Math.round(bx - w / 2), Math.round(by - h / 2), Math.round(w), Math.round(h)); say(W.me, bx, by, { size: 30, c: '#c4281e', edge: null, zoom: z, turn: (i % 2 ? 1 : -1) * 0.06 }); }
  });
}

// ---------- Le vent autour de nous ----------
const VX = 320, HZ = 214;
function wind(g, t, k) {
  if (k <= 0.01) return;
  for (let i = 0; i < 170; i++) { // des traits qui partent du soleil et s'allongent en passant près de nous
    const p = t * (0.7 + (hash(i, 51) % 100) / 80) + (hash(i, 52) % 1000) / 1000, u = p % 1, n = Math.floor(p), a = (hash(i * 7 + n, 53) % 6283) / 1000, r = 40 + 560 * u ** 2.2, l = (8 + 190 * u ** 1.6) * k, ca = Math.cos(a), sa = Math.sin(a) * 0.86, flat = Math.abs(ca) > Math.abs(sa), w = u > 0.72 ? 3 : u > 0.5 ? 2 : 1;
    g.fillStyle = i % 5 ? (sa > 0.1 ? '#fbd9a8' : '#ffeccc') : '#fff'; g.globalAlpha = Math.min(1, u * 2.4) * (0.35 + 0.5 * k) * (i % 3 ? 0.7 : 1);
    const m = flat ? Math.abs(ca) : Math.abs(sa), steps = Math.max(1, Math.round(l * m / 3));
    for (let s = 0; s < steps; s++) { const q = r + s * 3 / m, x = VX + ca * q, y = HZ + sa * q; if (x > -4 && x < FW + 4 && y > -4 && y < FH + 4) g.fillRect(Math.round(x), Math.round(y), flat ? 3 : w, flat ? w : 3); }
  }
  for (let i = 0; i < 6; i++) { // des rubans de vent, avec leur boucle
    const p = t * 0.8 + i / 6, u = p % 1, n = Math.floor(p), side = (i + n) % 2 ? 1 : -1, a = ((hash(i + n * 9, 61) % 200) / 100 - 1) * 0.8, r = 70 + 380 * u ** 1.5, z = 0.5 + u * 2.1, w = 1 + Math.round(u * 2.4); g.globalAlpha = Math.min(1, Math.sin(u * Math.PI) * 1.5) * k; g.fillStyle = '#fff8e8';
    const shown = span(u, 0, 0.45), gone = span(u, 0.55, 1), N = Math.round(150 * z);
    for (let s = Math.round(gone * N); s < shown * N; s++) { const q = s / N, lp = clamp01((q - 0.5) / 0.5), b = lp * Math.PI * 1.75, rr = 19 * (1 - lp * 0.4), cx = q < 0.5 ? q * 170 : 85 + Math.sin(b) * rr, cy = q < 0.5 ? Math.sin(q * 6.3) * 6 : 19 - Math.cos(b) * rr - 19 * lp * 0.3 - 19 * (1 - lp) + 0; const t2 = Math.max(1, Math.round(w * Math.min(1, q * 5, (1 - q) * 4))); g.fillRect(Math.round(VX + side * (Math.cos(a) * r + cx * z)), Math.round(HZ + Math.sin(a) * r * 0.8 - cy * z), t2, t2); }
  }
  g.globalAlpha = 1;
}
// Ce que l'on dépasse : des bouées sur l'eau, des mouettes en l'air. x et z dans le monde ; 300 / z pixels par unité.
const PASS = [['buoy', -2.6, 20, '#d8382c'], ['buoy', 3.3, 29, '#2f9a5c'], ['gull', -5, 26, 1.5], ['gull', 4.2, 36, 2.2], ['buoy', -4, 42, '#d8382c'], ['gull', -3, 47, 2.6], ['gull', 6, 19, 1.2]];
function passing(g, t, dist) {
  for (const [kind, X, z0, o] of PASS) {
    const z = z0 - dist * 2; if (z < 1.3 || z > 44) continue; const s = 300 / z, x = VX + X * s / 1.6, y = HZ + s * (kind === 'gull' ? -o * 0.6 : 1); if (x < -160 || x > FW + 160) continue;
    if (kind === 'gull') { const f = Math.sin(t * 11 + z0), w = s * 0.55; for (let i = -Math.round(w); i <= w; i++) { const u = Math.abs(i) / w, h = Math.max(1, Math.round(s * 0.05 * (1 - u * 0.7))); R(g, x + i, y - Math.sin(u * 2.2) * s * 0.16 * f - u * u * s * 0.05, 1, h, u > 0.8 ? '#2a1836' : u < 0.12 ? '#fff' : '#e8d4d0'); } R(g, x - s * 0.04, y - s * 0.03, s * 0.08, s * 0.1, '#fff'); continue; }
    const H = s * 0.95, tilt = Math.sin(t * 3 + z0) * 0.12, w0 = s * 0.34, leg = Math.max(1, Math.round(s * 0.035)); // la bouée : flotteur rond, pylône ajouré, feu
    for (let j = 0; j < H; j++) {
      const u = j / H, xx = x + tilt * j;
      if (u < 0.3) { const w = w0 * (0.86 + 0.14 * Math.sin(u / 0.3 * Math.PI)); R(g, xx - w - 1, y - j, w * 2 + 2, 1, INK); R(g, xx - w, y - j, w * 2, 1, u > 0.1 && u < 0.16 ? '#f0e2cc' : o); R(g, xx - w, y - j, w * 0.8, 1, '#2a1236'); R(g, xx + w * 0.66, y - j, w * 0.3, 1, '#ffd9a0'); continue; }
      const q = (u - 0.3) / 0.7, w = mix(w0 * 0.62, w0 * 0.2, q), bar = (q * 3) % 1; R(g, xx - w - leg, y - j, leg + 1, 1, '#2a1236'); R(g, xx + w, y - j, leg + 1, 1, o); R(g, xx - w + bar * w * 2, y - j, leg, 1, '#3a1a3c'); if (bar < 0.12 || q > 0.94) R(g, xx - w - leg, y - j, w * 2 + leg * 2, 1, '#3a1a3c');
    }
    const lx = x + tilt * H, on = Math.floor(t * 3) % 2; R(g, lx - s * 0.05, y - H - s * 0.1, s * 0.1, s * 0.1, on ? '#fff3c0' : '#c89040'); if (on) shine(g, lx, y - H - s * 0.05, Math.min(90, s * 0.5), Math.min(90, s * 0.5), '#ffcf70', 0.8);
    for (let i = 0; i < 16; i++) R(g, x - w0 * 1.3 + (hash(i, 91) % 100) / 100 * w0 * 2.6, y + ((hash(i, Math.floor(t * 9)) % 100) / 100 - 0.4) * s * 0.09, Math.max(2, s * 0.05), Math.max(1, s * 0.02), i % 3 ? '#fde4b0' : '#fff');
  }
}
// ---------- La course vers le soleil, le trident se lève ----------
function race(g, t) {
  const q = LIT - GO - 4.1; // le freinage finit toujours quand le trident prend la lumière
  const up = span(t, RISE - GO, LIT - GO), sp = 1 - smooth(span(t, 2.6 + q, 4.2 + q)) * 0.82, sun = 24 + smooth(span(t, 0.2, 3.4 + q)) * 68, brake = clamp01((t - 2.6 - q) / 1.8) * 1.8, dist = t * 9 - brake * brake * 2.1 - Math.max(0, t - 4.4 - q) * 7.5;
  runSea(g, t, { vx: VX, hz: HZ, sun, dist, zoom: 1 + smooth(span(t, 0, 4 + q)) * 0.8 });
  passing(g, t, dist);
  // Les rayons derrière le trident.
  if (up > 0) { g.save(); g.beginPath(); g.rect(0, 0, FW, HZ); g.clip(); g.globalCompositeOperation = 'lighter'; const o = span(up, 0.1, 0.6); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2 + t * 0.16, b = a + 0.13; g.globalAlpha = 0.16 * o; g.fillStyle = '#ffcf70'; g.beginPath(); g.moveTo(VX, HZ - sun * 0.4); g.lineTo(VX + Math.cos(a) * 600, HZ + Math.sin(a) * 600); g.lineTo(VX + Math.cos(b) * 600, HZ + Math.sin(b) * 600); g.fill(); } g.restore(); }
  if (up > 0) {
    const h = Math.round(mix(270, 390, smooth(up))), seen = smooth(up) * 184 + smooth(span(t, LIT - GO, FLASH - GO)) * 18, foot = HZ - seen + h, sway = Math.sin(t * 1.1) * 0.5; // la longue hampe : on ne voit que ce qui dépasse de l'horizon
    g.save(); g.beginPath(); g.rect(0, 0, FW, HZ + 1); g.clip(); drawTrident(g, VX, foot, h, { host: 'seas', turn: sway, dark: 1 - smooth(span(t, LIT - GO - 0.25, LIT - GO + 0.25)), glint: t * 2, lit: 0 }); g.restore();
    const flare = span(t, LIT - GO, LIT - GO + 0.18) * (1 - span(t, LIT - GO + 0.45, LIT - GO + 0.95)); if (flare > 0) star(g, VX, HZ - seen + 3, flare * 74);
    // L'eau qui ruisselle, l'écume à son pied, son reflet.
    for (let i = 0; i < 46; i++) { const u = (t * (1.1 + (hash(i, 71) % 60) / 100) + (hash(i, 72) % 100) / 100) % 1, x = VX + ((hash(i, 73) % 100) / 50 - 1) * h * 0.1, top = Math.max(HZ - seen * 0.8, 0), y = mix(top + (hash(i, 74) % 60) / 100 * seen * 0.5, HZ, u * u); if (y < HZ && y > foot - h) { g.globalAlpha = (1 - up * 0.7); R(g, x, y, 1, 3 + u * 5, i % 3 ? '#ffd890' : '#fff6dc'); } }
    g.globalAlpha = 1; for (let i = 0; i < 60; i++) { const u = (t * 1.6 + (hash(i, 75) % 100) / 100) % 1, a = ((hash(i, 76) % 100) / 50 - 1), x = VX + a * (24 + u * 60), y = HZ + 2 - Math.sin(u * Math.PI) * (9 + hash(i, 77) % 13) * (1 - Math.abs(a) * 0.6) * (1 - up * 0.6); R(g, x, y, 2, 2, i % 2 ? '#fff5cf' : '#fccd6b'); }
    for (let y = HZ + 2; y < HZ + 92; y++) { const u = (y - HZ) / 92, wob = Math.sin(y * 0.6 - t * 7) * (2 + u * 9); if (hash(y, Math.floor(t * 9)) % 4 === 0) continue; g.globalAlpha = (1 - u) * 0.62; R(g, VX - 4 - u * 12 + wob, y, 8 + u * 22, 1, '#2a1238'); } g.globalAlpha = 1;
  }
  wind(g, t, Math.min(1, t * 2.4) * (0.25 + sp * 0.75) * (1 - span(t, LIT - GO - 0.6, LIT - GO + 0.2) * 0.75));
}
// ---------- Le prix à gagner ----------
const WALL = [[56, 44], [56, 132], [56, 220], [504, 44], [504, 132], [504, 220]]; // où pendent les portraits
const TX = 320, TY = 300, TH = 262;
function shown(g, t, W, say, year) {
  const u = t - (TURN - SHOW), seq = HOSTS, stop = PICK - TURN; let who = 'seas', idx = -1, flip = 0;
  let calm = 1; const s = t + SHOW, seal = s >= SEAL; // s : la seconde de la chanson
  if (u >= stop) { who = year; idx = seq.indexOf(year); flip = Math.max(0, 1 - (u - stop) / 0.16); }
  else if (u >= 0) { // chacun à son tour, une forme par coup ; on part du suivant de l'année pour finir juste avant lui
    let k = STEPS.length - 1; while (k > 0 && STEPS[k] > s) k--; idx = (seq.indexOf(year) - STEPS.length + k + 60) % 6; who = seq[idx]; flip = Math.max(0, 1 - (s - STEPS[k]) / 0.16);
    calm = clamp01(((STEPS[k + 1] ?? PICK) - STEPS[k] - 0.2) / 0.27); // presque pas d'éclair blanc quand ça va vite
  }
  theatre(g, t, { hue: seal ? CLOTH[year] || HUE[year] : null, dress: t });
  spots(g, t, TX, 210, span(t, 1.1, 1.8), u >= 0 && idx >= 0 ? HUE[who] : '#ffe9b0');
  if (u > -0.4) seq.forEach((id, i) => {
    const [x, y] = WALL[i], k = back(span(u, -0.4 + i * 0.05, -0.12 + i * 0.05)); if (k <= 0) return; const on = i === idx, X = x + (x < 320 ? -1 : 1) * (1 - k) * 200, done = u >= stop; if (on) shine(g, X + 40, y + 40, 84, 76, '#ffe7a0', done ? 0.9 : 0.7);
    R(g, X - 5, y - 5, 90, 90, INK); R(g, X - 4, y - 4, 88, 88, on ? '#ffe28a' : '#8a5a2c'); R(g, X - 2, y - 2, 84, 84, on ? '#c8861c' : '#4a2a14'); closeUp(g, id, { mouth: on && done && u < stop + 1.4 && Math.floor(u * 7) % 2 ? 'open' : on ? 'half' : 'rest', dy: on && done && u > stop + 0.2 && u < stop + 0.6 ? 1 : 0 }, X, y);
    if (!on) { g.globalAlpha = done ? 0.62 : 0.4; R(g, X, y, 80, 80, '#160a1c'); g.globalAlpha = 1; }
  });
  // Le trident : posé d'un coup, il se balance ; ses pierres s'allument, la septième reste noire.
  const lit = STONES.filter((x) => s >= x).length, drop = 1 - out3(span(t, 0, 0.45)), o = { host: who, turn: (flip ? flip * 1.4 : 0) + Math.sin(t * 1.15) * 0.55, glint: t * 1.7, base: true, lit };
  shine(g, TX, 170, 150, 150, who === 'seas' ? '#ffd070' : HUE[who], 0.5 + 0.12 * Math.sin(t * 3)); drawTrident(g, TX, TY - drop * 24, TH, o);
  if (who === 'seas') for (let i = 0; i < lit; i++) { const [x, y] = stoneAt(i, TX, TY, TH, o), f = Math.max(0, 1 - (s - STONES[i]) * 1.6); shine(g, x, y, 14 + f * 24, 14 + f * 24, '#8fe4ff', 0.55 + f * 0.45); }
  sparkle(g, t, TX, TY - TH * 0.62, 78, 104, 9);
  if (flip > 0 || t < 0.3) { g.globalAlpha = Math.max(flip * 0.28 * calm, 1 - t / 0.3); R(g, 0, 0, FW, FH, '#fff8e0'); g.globalAlpha = 1; }
  // La plaque, au pied.
  const pk = back(span(s, NAME - 0.22, NAME + 0.12)); if (pk > 0) { const y = 306 + (1 - pk) * 80; plate(g, 85, y, 470, 46);
    const b = seal ? 2 : u >= 0 ? 1 : 0; if (b === 0) { const m = s < WHY ? 1 : 0; if (m && s >= NAME - 0.04) say(W.name, 320, y + 23, { size: 32, c: GOLD, edge: null, zoom: 1.25 - 0.25 * out3(span(s, NAME, NAME + 0.25)) }); if (!m) { say(W.name, 320, y + 13, { size: 22, c: GOLD, edge: null }); say(W.why.join(' '), 320, y + 34, { size: 15, edge: null, font: 'plain', c: '#f0e4cc' }); } }
    if (b === 1) say(W.test, 320, y + 23, { size: fit(W.test, 23, 430), edge: null }); if (b === 2) say(W.year(NAMES[year]), 320, y + 23, { size: 33, edge: null, c: GOLD, zoom: back(span(s, SEAL, SEAL + 0.2)) * 0.5 + 0.5 }); }
}

// lang : 'en' ou 'fr' ; year : le conseiller sur qui la roue s'arrête.
export function tridentFilm({ lang = 'en', year = 'viktor' } = {}) {
  const W = WORDS[lang];
  return slowed({ length: LENGTH, beats: BEATS, still: TURN - 0.42, draw: playOn((g, t, say) => {
    if (t < ME) {
      opening(g, t); let i = FACES.length; if (t < B) while (i > 0 && FACES[i - 1] > t) i--; i--; if (t >= B) i = 6;
      if (t < A) { typed(say, W.ask, Math.floor((t - ASK) / 0.08 * 2.2), 320, 78 - in3(span(t, A - 0.15, A)) * 90 - KNOCK.reduce((n, k) => n + (t >= k ? 5 * Math.max(0, 1 - (t - k) / 0.18) : 0), 0), { size: fit(W.ask, 38, 590) }); }
      else { // celui qui s'en va est poussé par celui qui arrive
        if (i > 0 && t - (FACES[i] ?? B) < 0.2) opinion(g, t - FACES[i - 1], i - 1, W, say);
        if (i < 6) opinion(g, t - FACES[i], i, W, say); else typed(say, W.who, Math.floor((t - B - 0.08) / 0.08 * 3.4), 320, 78, { size: 38 });
      }
      return;
    }
    if (t < GO) { opening(g, t); strips(g, t - ME, W, say); return; }
    if (t < FLASH) { race(g, t - GO); const a = span(t, GO, GO + 0.42) ** 1.6; if (a < 1) strips(g, t - ME, W, say, a); const f = span(t, FLASH - 0.16, FLASH); if (f > 0) { g.globalAlpha = f; R(g, 0, 0, FW, FH, '#fff8e0'); g.globalAlpha = 1; } return; }
    shown(g, t - SHOW, W, say, year);
  }) });
}

// ---------- Juin, dès la deuxième année ----------
// Ni question ni avis : le trident se lève et le choix se fait. On connaît le conseiller depuis septembre (les lanternes de la cérémonie), la roue
// choisit son épreuve. La chanson garde ses mesures, il en manque une entre les deux : 17,5 à 27,05 s, puis 28,93 à la fin.
const S0 = GO - 0.1, CUT = 27.05, JOIN = CUT - S0, SKIP = TURN - CUT;
export const YEAR_LENGTH = JOIN + LENGTH - TURN;
const cutAt = (s) => (s < CUT ? s - S0 : s - S0 - SKIP); // de la seconde de la chanson à celle du film court
const TOLD = { en: (n) => `${n}'s challenge`, fr: (n) => `L'épreuve ${/^[AEIOU]/.test(n) ? 'd\'' : 'de '}${n}` };
// Une seule épreuve à tirer : les lettres de son nom roulent et se calent une à une, sur les coups.
const REEL = [...'ABCDEFGHIJKLMNOPRSTUV'], SMALL = [...'abcdefghijklmnoprstuvwxyz'], thick = new Map(), wide = (c) => { if (!thick.has(c)) thick.set(c, widthOf(c, 20)); return thick.get(c); };
const alike = (c) => { const set = c === c.toLowerCase() ? SMALL : REEL, w = wide(c), L = set.filter((x) => x !== c && Math.abs(wide(x) - w) < w * 0.2 + 0.6); return L.length ? L : [c]; }; // des lettres de même largeur, pour que rien ne se chevauche
function reel(say, word, n, t, x, y, o) { // n : le coup en cours, de 0 à STEPS.length - 1
  const all = [...word], spots = all.map((c, i) => i).filter((i) => /\p{L}|\d/u.test(all[i])).sort((a, b) => hash(a, 7) - hash(b, 7)), done = Math.floor(spots.length * (n / (STEPS.length - 1)) * 0.86), w = widthOf(word, o.size); let at = x - w / 2, was = 0;
  all.forEach((c, i) => {
    const end = widthOf(all.slice(0, i + 1).join(''), o.size), mid = at + (was + end) / 2, r = spots.indexOf(i); was = end; if (c === ' ') return;
    if (r < 0 || r < done) { say(c, mid, y, { ...o, c: CREAM }); return; }
    const f = Math.floor(t * 11 + i * 0.37), set = alike(c); say(set[hash(i * 5 + f, 11) % set.length], mid, y + (((t * 11 + i * 0.37) % 1) - 0.5) * 5, o);
  });
}
function hosted(g, s, say, lang, id, games) { // s : la seconde de la chanson ; games : ses épreuves, celle de l'année d'abord
  const t = s - (s < CUT ? FLASH : FLASH + SKIP), on = s >= NAME, spin = s >= TURN && s < PICK, k = s >= SEAL, since = s - SEAL, hue = CLOTH[id] || HUE[id];
  let n = -1, beat = 0; if (spin) { n = STEPS.length - 1; while (n > 0 && STEPS[n] > s) n--; beat = Math.max(0, 1 - (s - STEPS[n]) / 0.16); } else if (s >= PICK) beat = Math.max(0, 1 - (s - PICK) / 0.2);
  const flip = Math.max(0, 1 - (s - NAME) / 0.2), hit = k ? Math.max(0, 1 - since / 0.35) : 0;
  theatre(g, t, { hue, dress: t }); spots(g, t, TX, 210, span(t, 1.1, 1.8), on ? HUE[id] : '#ffe9b0');
  const drop = 1 - out3(span(t, 0, 0.45)), who = on ? id : 'seas', glow = hit * 90 + beat * 26;
  shine(g, TX, 170, 150 + glow, 150 + glow, on ? HUE[id] : '#ffd070', Math.min(1, 0.5 + 0.12 * Math.sin(t * 3) + hit * 0.4 + beat * 0.25));
  drawTrident(g, TX, TY - drop * 24, TH, { host: who, turn: (on ? flip * 1.4 : 0) + Math.sin(t * 1.15) * 0.55, glint: t * 1.7, base: true, lit: on ? 0 : 6 }); sparkle(g, t, TX, TY - TH * 0.62, 78, 104, k ? 16 : 9);
  const come = back(span(s, NAME - 0.12, NAME + 0.16)); if (come > 0) { // son portrait, en grand, contre le rideau
    const X = Math.round(8 - (1 - come) * 200), Y = 104, says = k && since < 1.5 && Math.floor(since * 8) % 2 === 0; shine(g, X + 80, Y + 80, 130, 120, '#ffe7a0', 0.55 + hit * 0.4);
    R(g, X - 5, Y - 5, 170, 170, INK); R(g, X - 4, Y - 4, 168, 168, '#ffe28a'); R(g, X - 2, Y - 2, 164, 164, '#c8861c'); g.drawImage(face(id, { mouth: says ? 'open' : 'rest', blink: t % 2.9 < 0.12 ? 'closed' : undefined, lift: k && since < 0.5 && id !== 'viktor' ? 1 : 0 }), X, Y, 160, 160); }
  const white = Math.max(on ? flip * 0.35 : 0, 1 - t / 0.3, hit * 0.3); if (white > 0) { g.globalAlpha = white; R(g, 0, 0, FW, FH, '#fff8e0'); g.globalAlpha = 1; }
  const pk = back(span(s, NAME - 0.1, NAME + 0.2)); if (pk > 0) { const y = 306 + (1 - pk) * 80; plate(g, 85, y, 470, 46);
    // La roue : à chaque coup un autre nom passe, de plus en plus vite ; au dernier, celui de l'année éclate.
    const one = games.length < 2, w = s < TURN ? TOLD[lang](NAMES[id]) : spin && !one ? games[(n - STEPS.length + 60 * games.length) % games.length] : games[0], size = fit(w, k ? 36 : s < TURN ? 27 : 28, 430);
    if (one && spin) reel(say, w, n, s, 320, y + 23 - beat * 4, { size, edge: null, c: '#cbb8dc' });
    else say(w, 320, y + 23 - (spin ? beat * 7 : 0), { size, edge: null, c: k ? GOLD : spin ? '#cbb8dc' : CREAM, zoom: k ? 1.5 - 0.5 * out3(since / 0.22) : 1 }); }
}
// year : le conseiller ; games : les noms de ses épreuves, déjà dans la langue du joueur, celle de l'année d'abord.
// Sa chanson, trident-court.mp3 : les deux morceaux de la prise bout à bout (S0 à CUT, puis TURN à la fin), ralentis comme elle.
export function tridentYear({ lang = 'en', year = 'leo', games = [''] } = {}) {
  const T = { rise: RISE, lit: LIT, show: SHOW, name: NAME, turn: TURN, pick: PICK, seal: SEAL };
  return slowed({ length: YEAR_LENGTH, still: YEAR_LENGTH - 2, beats: Object.fromEntries(Object.entries(T).map(([k, s]) => [k, cutAt(s)])), draw: playOn((g, t, say) => {
    const s = S0 + t + (t < JOIN ? 0 : SKIP);
    if (s >= FLASH) { hosted(g, s, say, lang, year, games); return; }
    race(g, Math.max(0, s - GO)); const f = Math.max(span(s, FLASH - 0.16, FLASH), 1 - t / 0.25); if (f > 0) { g.globalAlpha = f; R(g, 0, 0, FW, FH, '#fff8e0'); g.globalAlpha = 1; }
  }) });
}
