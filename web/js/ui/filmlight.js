// La lumière des films d'événements (choix du propriétaire 2026-12-22 : « A is great », la lumière vivante) : une passe
// commune posée sur l'image déjà dessinée, avant de l'afficher. Le film n'a rien à déclarer : les outils de pixel.js
// relèvent ce qu'il dessine (trace) — ses mers, ses navires à flot, ses lampes et ses feux, ses soleils — et la passe y pose
//   · le reflet de ce qui flotte et de l'horizon dans l'eau, haché par les vagues ; le chemin de soleil sur la mer ;
//   · la lueur de chaque lampe sur les coques, l'eau et les quais, la nuit qui s'assombrit autour.
// Tout reste sur la grille de pixels du film, en paliers tramés (BAYER) : jamais de flou lisse.
// FILM_LOOK (en bas) : ce qu'un film change. camera : le lent rapprochement ; night : la nuit autour des lampes (0 à 1) ; glow :
// la force des lampes relevées ; lamps : des lampes en plus ; mirror : la force des reflets ; reach : leur hauteur.
import { W, H, BAYER, hash, clamp01, ease, rgb, trace, traceStart, vignette } from './pixel.js';
import { fireSpot } from './firefilm.js';

const N = W * H;
const buf = document.createElement('canvas'); buf.width = W; buf.height = H;
const b = buf.getContext('2d', { willReadFrequently: true });
const field = new Float32Array(N * 3), src = new Uint8ClampedArray(N * 4), wet = new Uint8Array(N);
const bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const soft = (v) => (v <= 170 ? v : 170 + 85 * (1 - Math.exp(-(v - 170) / 85))); // les hautes lumières s'arrondissent au lieu de brûler
const ONE = [1, 1, 1];
const colours = new Map();
const colour = (c) => { if (!colours.has(c)) colours.set(c, c[0] === '#' ? rgb(c) : (c.match(/[\d.]+/g) || [255, 200, 120]).slice(0, 3).map(Number)); return colours.get(c); };

// Les pixels de mer (les teintes de sa palette, sous son horizon) : seuls eux reçoivent un reflet ; un skiff, un quai, une
// bouée devant le navire restent intacts.
function findSea(d) {
  wet.fill(0);
  let top = H;
  for (const { pal, y0 } of trace.seas) {
    const set = new Set([...pal.cols, pal.crest].filter((c) => c[0] === '#').map((c) => { const [r, v, u] = rgb(c); return (r << 16) | (v << 8) | u; }));
    top = Math.min(top, y0);
    for (let i = Math.max(0, y0) * W; i < N; i++) if (!wet[i] && set.has((d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2])) wet[i] = 1;
  }
  return top;
}
// Un reflet : la bande au-dessus de la ligne wl retournée, dans les pixels de mer entre x0 et x1.
function reflect(d, t, x0, x1, wl, depth, a, amp = 1) {
  x0 = Math.max(0, Math.round(x0) - 2); x1 = Math.min(W, Math.round(x1) + 2); wl = Math.round(wl);
  for (let y = Math.max(1, wl + 1); y < Math.min(H, wl + 1 + depth); y++) {
    const k = y - wl - 1, sy = wl - k;
    if (sy < 0) break;
    if (hash(y, Math.floor(t * 5 + y * 0.37)) % 5 === 0) continue; // une rangée de vague coupe le reflet
    const off = Math.round(Math.sin(y * 0.8 + t * 3.1) * (0.6 + k * 0.09) * amp + Math.sin(y * 0.31 - t * 2) * k * 0.05 * amp), f = a * (1 - k / depth) * 1.7;
    for (let x = x0; x < x1; x++) {
      const i = y * W + x, sx = x + off;
      if (!wet[i] || sx < 0 || sx >= W || bay(x, y) > f) continue;
      const o = i * 4, s = (sy * W + sx) * 4;
      if (wet[sy * W + sx]) continue; // la mer ne se reflète pas elle-même
      d[o] = src[s] * 0.72 + d[o] * 0.14; d[o + 1] = src[s + 1] * 0.7 + d[o + 1] * 0.16; d[o + 2] = src[s + 2] * 0.74 + d[o + 2] * 0.18;
    }
  }
}
// En plein jour, la mer vit : des risées plus sombres qui glissent, des éclats qui s'allument et s'éteignent.
function breeze(d, t, y0) {
  for (let y = y0; y < H; y++) {
    const k = (y - y0) / (H - y0);
    for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!wet[i]) continue;
      const v = Math.sin(x / (15 + k * 22) + y / 5 + t * 0.5) + Math.sin(x / 43 - y / 3.1 - t * 0.33) * 0.9;
      if (v * 0.5 + bay(x, y) * 0.5 > 0.72) { const o = i * 4; d[o] *= 0.88; d[o + 1] *= 0.9; d[o + 2] *= 0.93; }
    }
  }
  for (let n = 0; n < 26; n++) {
    const F = Math.floor(t * 2.6 + (hash(n, 91) % 100) / 100), h = hash(n * 7 + 3, F), k = ((h >>> 9) % 100) / 100, y = Math.floor(y0 + 2 + k * k * (H - y0 - 3)), x = h % W, w = k > 0.6 ? 2 : 1;
    for (let q = x; q < Math.min(W, x + w); q++) { const i = y * W + q; if (wet[i]) { d[i * 4] = 236; d[i * 4 + 1] = 248; d[i * 4 + 2] = 250; } }
  }
}
// Le chemin de soleil : des éclats qui s'élargissent vers nous.
function sunPath(d, t, s, y0) {
  const [r, v, u] = colour(s.c);
  for (let y = y0; y < H; y++) {
    const k = (y - y0) / (H - y0), half = s.r * (0.45 + k * 1.5), F = Math.floor(t * 4 + y * 0.6);
    for (let n = 0; n < 5; n++) {
      const h = hash(y * 5 + n, F); if (h % 100 > 62 - k * 34) continue;
      const x = Math.round(s.x + (((h >>> 7) % 200) / 100 - 1) * half), w = 1 + (h >>> 15) % (2 + Math.round(k * 4)), a = 0.75 - k * 0.35;
      for (let q = Math.max(0, x); q < Math.min(W, x + w); q++) { const i = y * W + q; if (!wet[i]) continue; d[i * 4] += (r - d[i * 4]) * a; d[i * 4 + 1] += (v - d[i * 4 + 1]) * a; d[i * 4 + 2] += (u - d[i * 4 + 2]) * a; }
    }
  }
}
// La lueur des lampes, sommée dans field (seulement la zone de chacune).
function shine(d, lamps, steps = 7, haze = 0.1) {
  field.fill(0);
  for (const l of lamps) {
    const [lr, lv, lu] = colour(l.c), m = Math.max(lr, lv, lu) / 1.12, c = [lr / m, lv / m, lu / m], ry = l.r * (l.sy || 1);
    for (let y = Math.max(0, Math.floor(l.y - ry)); y < Math.min(H, l.y + ry); y++) for (let x = Math.max(0, Math.floor(l.x - l.r)); x < Math.min(W, l.x + l.r); x++) {
      const dx = (x - l.x) / l.r, dy = (y - l.y) / ry, q = dx * dx + dy * dy;
      if (q >= 1) continue;
      let f = 1 - Math.sqrt(q); f = Math.floor(f * f * steps + bay(x, y)) / steps * l.k;
      const o = (y * W + x) * 3; field[o] += c[0] * f; field[o + 1] += c[1] * f; field[o + 2] += c[2] * f;
    }
  }
  return haze * 255;
}
// L'image finie du film à l'instant t, dans buf.
function paint(draw, look, t, o) {
  b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.imageSmoothingEnabled = false; b.clearRect(0, 0, W, H);
  traceStart();
  try { draw(b, t, o); } finally { trace.on = false; }
  const L = typeof look === 'function' ? look(t, o) : look, lamps = [...(L.glow === 0 ? [] : trace.lamps.map((l) => ({ ...l, k: l.k * (L.glow ?? 1) }))), ...(L.lamps || [])].filter((l) => l.k > 0.02 && l.r > 2);
  if (trace.seas.length || lamps.length) relight(L, lamps, t);
  if (trace.veil) vignette(b, ...trace.veil);
}
function relight(L, lamps, t) {
  const img = b.getImageData(0, 0, W, H), d = img.data;
  let sum = 0; for (let i = 0; i < N; i += 13) sum += d[i * 4] * 0.35 + d[i * 4 + 1] * 0.5 + d[i * 4 + 2] * 0.15;
  const mean = sum / (N / 13), day = clamp01((mean - 70) / 90); // la clarté du film : la nuit < 50, le plein jour > 130
  if (trace.seas.length && L.mirror !== 0) {
    const y0 = Math.round(findSea(d)), a = L.mirror ?? 1;
    if (day > 0.35) breeze(d, t, y0);
    src.set(d);
    reflect(d, t, 0, W, y0 - 1, Math.min(14 - day * 7, (H - y0) * 0.4), 0.24 * a, 0.7); // le ciel et la côte, près de l'horizon
    for (const f of trace.floats) if (f.wl > y0 - 2) reflect(d, t, f.x0, f.x1, f.wl, L.reach ?? Math.max(6, f.h * 0.95), 0.62 * a);
    for (const s of trace.suns) if (s.y < y0 + s.r) sunPath(d, t, s, y0);
  }
  if (lamps.length) {
    const power = Math.min(1, lamps.reduce((q, l) => q + l.k * Math.min(1, l.r / 40), 0));
    const night = (L.night ?? clamp01((105 - mean) / 55)) * power, A = [1 - 0.4 * night, 1 - 0.37 * night, 1 - 0.2 * night];
    const hz = shine(d, lamps) * (1 - day * 0.6), gain = 1 - day * 0.62; // en plein jour, une lampe se voit peu
    const S = trace.skips, round = trace.suns; // une lune, un soleil : ils gardent leur éclat
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (S.length && S.some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1)) continue;
      const i = y * W + x, o = i * 4, q = i * 3, r = d[o], v = d[o + 1], u = d[o + 2], lum = (r * 0.35 + v * 0.5 + u * 0.15) * 0.65 + hz;
      const a = night && lum > 90 && round.some((s) => (x - s.x) ** 2 + (y - s.y) ** 2 < (s.r + 1) ** 2) ? ONE : A;
      // la lumière prend sa propre teinte sur la matière (sinon l'orange sur la mer bleue tourne au gris)
      d[o] = soft(r * a[0] + (r * 0.35 + lum) * field[q] * gain); d[o + 1] = soft(v * a[1] + (v * 0.35 + lum) * field[q + 1] * gain); d[o + 2] = soft(u * a[2] + (u * 0.35 + lum) * field[q + 2] * gain);
    }
  }
  b.putImageData(img, 0, 0);
}
// Un film éclairé : même signature que draw(g, t, o). look.camera : [grossissement, x, y, durée] : la caméra s'approche
// lentement de (x, y), puis se pose (avant le début de la boucle).
export const lightFilm = (draw, look = {}) => (g, t, o) => {
  paint(draw, look, t, o || {});
  const c = typeof look.camera === 'function' ? look.camera(o || {}) : look.camera, was = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false;
  if (c) {
    const z = 1 + (c[0] - 1) * ease(clamp01(t / c[3])), vw = W / z, vh = H / z, k = (z - 1) / Math.max(0.001, c[0] - 1);
    const x = Math.max(0, Math.min(W - vw, W / 2 + (c[1] - W / 2) * k - vw / 2)), y = Math.max(0, Math.min(H - vh, H / 2 + (c[2] - H / 2) * k - vh / 2));
    g.drawImage(buf, x, y, vw, vh, 0, 0, W, H);
  } else g.drawImage(buf, 0, 0);
  g.imageSmoothingEnabled = was;
};

// Ce qui change d'un film à l'autre (le reste est relevé tout seul). Les films en mer : la caméra s'approche du navire.
const near = (z, x, y, s) => ({ camera: [z, x, y, s] });
export const FILM_LOOK = {
  fire: { camera: (o) => [1.24, ...fireSpot(o), 6] },
  hijack: near(1.18, 96, 72, 4.2), repelled: near(1.14, 96, 72, 4.6), looted: near(1.2, 106, 72, 4.4),
  patrol: near(1.12, 112, 50, 3.6), customs: near(1.12, 118, 52, 3.8), gang: near(1.12, 120, 80, 3.8),
  paid: near(1.14, 110, 60, 4.4), offer: near(1.14, 104, 80, 3.6),
  collision: near(1.16, 112, 72, 4.2), leak: { ...near(1.2, 104, 76, 3.8), reach: 8 }, breakdown: near(1.2, 110, 74, 3.4), reefer: near(1.1, 112, 70, 3.4),
};
