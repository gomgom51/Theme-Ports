// Le pavillon noir des zones de piraterie sur la carte (choix du propriétaire, 2026-12-23) : une vraie étoffe en pixels nets,
// qui ondule de la hampe vers son bord déchiré, éclairée du nord-ouest, tête de mort et tibias croisés. Un fil clair la
// borde : elle se lit sur l'eau noire comme sur la terre. Le mât sort de l'eau, deux ronds d'écume à son pied.
import { clamp01 } from './pixel.js';

const CLOTH = {
  frames: 16, fps: 11, // images d'une ondulation, images par seconde
  h: 0.68, // hauteur, en part de la largeur
  mast: 1.05, // hauteur du mât, en part de la largeur
  wave: 0.075, // hauteur des plis, en part de la largeur
  thread: [244, 236, 216], // le fil clair du bord
  fine: 3, // points calculés par pixel, dans chaque sens
};
const SKULL = { w: 240, h: 160 };
let art = null; // le dessin posé sur l'étoffe, lu point par point par sheet()
function skull() {
  if (art) return art;
  const c = document.createElement('canvas'), bone = '#f6efdd', dark = '#17110f';
  c.width = SKULL.w; c.height = SKULL.h;
  const g = c.getContext('2d', { willReadFrequently: true });
  const oval = (x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); };
  g.translate(118, 76); g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = g.fillStyle = bone; g.lineWidth = 12;
  for (const s of [1, -1]) { // les tibias et leurs quatre têtes
    g.beginPath(); g.moveTo(-62 * s, 14); g.lineTo(62 * s, 62); g.stroke();
    for (const [x, y] of [[-66, 6], [-70, 20], [66, 70], [70, 56]]) { oval(x * s, y, 9.5, 9.5); g.fill(); }
  }
  g.strokeStyle = dark; g.lineWidth = 9; oval(0, -18, 43, 41); g.stroke(); g.strokeRect(-25, 8, 50, 32); // le crâne se détache des os
  oval(0, -20, 42, 39); g.fill();
  g.beginPath(); g.moveTo(-36, -4); g.quadraticCurveTo(-36, 14, -24, 18); g.lineTo(-22, 40); g.quadraticCurveTo(0, 47, 22, 40);
  g.lineTo(24, 18); g.quadraticCurveTo(36, 14, 36, -4); g.fill();
  g.fillStyle = dark;
  for (const s of [1, -1]) { oval(17 * s, -10, 12.5, 13.5, 0.25 * s); g.fill(); }
  g.beginPath(); g.moveTo(0, 3); g.lineTo(-6, 15); g.lineTo(6, 15); g.fill();
  g.lineWidth = 4.5; g.lineCap = 'butt';
  for (const x of [-11, 0, 11]) { g.beginPath(); g.moveTo(x, 26); g.lineTo(x, 45); g.stroke(); }
  return (art = g.getImageData(0, 0, SKULL.w, SKULL.h).data);
}

// Où s'arrête l'étoffe à la hauteur v (0 en haut, 1 en bas) : un bord usé, avec un accroc.
const torn = (v) => 0.965 - 0.05 * Math.abs(Math.sin(v * 9.4 + 0.6)) - 0.07 * Math.max(0, Math.sin(v * 23 + 1)) ** 3 - 0.12 * Math.max(0, 1 - Math.abs(v - 0.67) / 0.05);
// Une image de l'étoffe, large de w pixels : { c, padX, padY } (marges autour d'elle).
function sheet(w, frame) {
  const h = Math.round(w * CLOTH.h), A = w * CLOTH.wave, padX = 3, padY = Math.ceil(A * 2.2) + 3, W = w + padX * 2 + 1, H = h + padY * 2, S = CLOTH.fine, px = skull();
  // Hauteur des plis, colonne par colonne : deux ondes qui courent vers le bord libre, nulles à la hampe.
  const ph = (frame / CLOTH.frames) * 2 * Math.PI, N = W * S, D = Math.max(1, Math.round(0.02 * w * S)), lift = new Float32Array(N), cols = [];
  for (let i = 0; i < N; i++) {
    const u = Math.max(0, ((i + 0.5) / S - padX) / w), k = u ** 0.8 * A, a = u * 7.2 - ph, b = u * 12.5 - 2 * ph + 1;
    cols.push([u, 1.15 * k * Math.sin(a), 1.15 * k * Math.cos(a), 0.4 * k * Math.sin(b), 0.4 * k * Math.cos(b), u * u * h * 0.05]);
  }
  const img = new ImageData(W, H), o = img.data, on = new Uint8Array(W * H), sum = new Float32Array(W * 4);
  for (let y = 0; y < H; y++) {
    sum.fill(0);
    for (let j = 0; j < S; j++) {
      const py = y + (j + 0.5) / S - padY, v0 = clamp01(py / h), [s1, c1, s2, c2] = [Math.sin(v0 * 0.7), Math.cos(v0 * 0.7), Math.sin(v0), Math.cos(v0)]; // les plis penchent un peu vers le bas
      for (let i = 0; i < N; i++) { const q = cols[i]; lift[i] = q[1] * c1 + q[2] * s1 + q[3] * c2 - q[4] * s2 + q[5]; }
      for (let i = padX * S; i < N; i++) {
        const u = cols[i][0], v = (py - lift[i]) / h;
        if (u > 1) break;
        if (v < 0 || v > 1 || u > torn(v)) continue;
        const slope = ((lift[Math.min(N - 1, i + D)] - lift[i - D] || 0) * S) / (2 * D), light = clamp01(0.5 - slope * 1.25), n = Math.floor(i / S) * 4;
        const q = (Math.min(SKULL.h - 1, Math.floor(v * SKULL.h)) * SKULL.w + Math.min(SKULL.w - 1, Math.floor(u * SKULL.w))) * 4;
        sum[n]++;
        if (px[q + 3] > 127 && px[q] > 120) { const k = 0.72 + 0.32 * light; sum[n + 1] += px[q] * k; sum[n + 2] += px[q + 1] * k; sum[n + 3] += px[q + 2] * (0.76 + 0.24 * light); }
        else { const k = light ** 1.6; sum[n + 1] += 12 + 62 * k; sum[n + 2] += 9 + 54 * k; sum[n + 3] += 10 + 52 * k; }
      }
    }
    for (let x = 0; x < W; x++) {
      const n = sum[x * 4], q = (y * W + x) * 4;
      if (n < S * S * 0.45) continue;
      on[y * W + x] = 1; o[q] = sum[x * 4 + 1] / n; o[q + 1] = sum[x * 4 + 2] / n; o[q + 2] = sum[x * 4 + 3] / n; o[q + 3] = 255;
    }
  }
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && on[y * W + x];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!on[y * W + x] && (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1))) {
    const q = (y * W + x) * 4;
    [o[q], o[q + 1], o[q + 2]] = CLOTH.thread; o[q + 3] = 235;
  }
  const c = document.createElement('canvas');
  c.width = W; c.height = H; c.getContext('2d').putImageData(img, 0, 0);
  return { c, padX, padY };
}
const sheets = new Map(); // « largeur|image » → étoffe : chaque image se peint quand son tour vient (quelques millisecondes)
function sheetFor(w, frame) {
  const key = `${w}|${frame}`;
  if (!sheets.has(key)) sheets.set(key, sheet(w, frame));
  return sheets.get(key);
}

// Le pavillon, large de w pixels de l'écran, le pied de son mât à (x, y) (pixels de l'écran, toile g sans transformation).
// t : secondes (0 : immobile).
export function drawPirateFlag(g, x, y, w, t) {
  const z = Math.max(1, Math.round(w / 21) / 2), mast = Math.round(w * CLOTH.mast), top = Math.round(y) - mast, X = Math.round(x);
  const s = sheetFor(w, Math.floor(t * CLOTH.fps) % CLOTH.frames);
  for (const p of [(t * 0.35) % 1, (t * 0.35 + 0.5) % 1]) { // l'écume au pied du mât
    g.beginPath(); g.ellipse(x, y, (4 + p * 9) * z, (2 + p * 5) * z, 0, 0, Math.PI * 2);
    g.lineWidth = 1.3 * z; g.strokeStyle = `rgba(255,255,255,${0.7 * (1 - p)})`; g.stroke();
  }
  g.beginPath(); g.ellipse(x, y, 4 * z, 2 * z, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fill();
  g.fillStyle = 'rgba(244,236,216,0.9)'; g.fillRect(X - 2 * z, top - 3 * z, 4 * z, mast + 3 * z);
  g.fillStyle = '#5a3d24'; g.fillRect(X - z, top - 2 * z, 2 * z, mast + 2 * z);
  g.fillStyle = '#8a6238'; g.fillRect(X - z, top - 2 * z, z, mast + 2 * z);
  g.fillStyle = '#e0b64f'; g.fillRect(X - 2 * z, top - 4 * z, 4 * z, 2 * z); // la pomme du mât
  g.drawImage(s.c, X + z - s.padX, top - s.padY);
}
// La place qu'il prend autour du pied de son mât : [gauche, haut, droite, bas], en pixels.
export const flagReach = (w) => [-w * 0.1, -w * (CLOTH.mast + 0.18), w * 1.08, w * 0.12];
