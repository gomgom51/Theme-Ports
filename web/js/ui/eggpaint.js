// Œufs de Pâques des noms : la peinture de leurs effets sur la carte (posés par ui/mapeggs.js, commandés par
// ui/mapheading.js), au même grain que les navires et leur sillage (ui/shiprender.js). Deux sortes de dessins, en boucle :
// un manteau (paintCoat), à l'écran, qui épouse la silhouette du navire vers son cap : des flammes, une brume ; et une
// traîne (paintTrail), couchée sur l'eau derrière lui, à la place de son sillage : de la glace, des réacteurs. Ni page ni
// carte ici, rien que des tableaux de points : ce module tourne dans le travailleur de fond (ui/mapship-worker.js).
import { renderShip, noise, lerp, clamp, smooth, rgb } from './shiprender.js';

const h2 = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
// Un bruit qui défile de `run` cases pendant la boucle (fl : de 0 à 1) et reprend sans saut.
const flowing = (x, y, run, fl) => lerp(noise(x - fl * run, y), noise(x - fl * run + run, y), fl);
const put = (data, o, c, a) => { data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255 * a; };
// Pose une couleur sur ce qui est déjà là.
const over = (data, o, c, a) => {
  const b = data[o + 3] / 255, A = a + b * (1 - a);
  if (A <= 0) return;
  for (let j = 0; j < 3; j++) data[o + j] = (c[j] * a + data[o + j] * b * (1 - a)) / A;
  data[o + 3] = 255 * A;
};
// Distance de chaque point à la silhouette (deux passes, en points).
function distances(solid, w, h) {
  const d = new Float32Array(w * h).fill(1e6);
  for (let i = 0; i < d.length; i++) if (solid[i]) d[i] = 0;
  const near = (i, j, k) => { if (d[j] + k < d[i]) d[i] = d[j] + k; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x) near(i, i - 1, 1); if (y) { near(i, i - w, 1); if (x) near(i, i - w - 1, 1.414); if (x < w - 1) near(i, i - w + 1, 1.414); } }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (x < w - 1) near(i, i + 1, 1); if (y < h - 1) { near(i, i + w, 1); if (x < w - 1) near(i, i + w + 1, 1.414); if (x) near(i, i + w - 1, 1.414); } }
  return d;
}

const COATS = {
  // Aura dorée : des langues de feu nettes, du blanc chaud à l'orange, qui montent et filent vers la poupe.
  aura: { frames: 12, fps: 15, tongue: 0.3, base: 7, shell: 3.2, wide: 4.2, run: 5, lean: 0.75, front: 0.24, bands: [[0.74, '#fffdf0', 1], [0.46, '#ffee8a', 0.98], [0.2, '#ffcd34', 0.96], [0, '#f39a1c', 0.9]], pool: ['#ffc21e', 0.5, 15] },
  // Brume du Hollandais volant : elle coule le long de la coque et s'effiloche.
  ghost: { frames: 16, fps: 8, tongue: 0.16, base: 7, shell: 5, wide: 6.5, run: 2, lean: 1.5, front: 0.75, bands: [[0.7, '#eafff4', 0.86], [0.42, '#a4f5cd', 0.74], [0.18, '#4fd39c', 0.6], [0, '#1f9a78', 0.42]], pool: ['#27c48c', 0.55, 17] },
};
// En points : au-delà, un effet se peint en points doublés (ui/mapheading.js), pour rester prêt en un clin d'œil.
export const EGG_FINE = 200;
/** Le manteau d'un navire : ses images derrière lui, puis devant lui (parts), et le milieu du navire dans l'image (center). */
export function paintCoat({ egg, pace, ship: job }) {
  const C = COATS[egg], { ship, center } = renderShip(job), { theta, pitch, len, u } = job, night = job.night, sp = Math.sin(pitch), N = C.frames;
  const calm = pace === 'full' || egg !== 'aura' ? 1 : 0.5, top = Math.ceil((len * C.tongue + C.base * u) * calm), m = Math.ceil(C.pool[2] * u) + 3, mt = Math.max(top + 3, m);
  const w = ship.w + m * 2, h = ship.h + mt + m, solid = new Uint8Array(w * h);
  for (let y = 0; y < ship.h; y++) for (let x = 0; x < ship.w; x++) if (ship.data[(y * ship.w + x) * 4 + 3] === 255) solid[(y + mt) * w + x + m] = 1;
  const D = distances(solid, w, h), at = (x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < w && y < h && solid[y * w + x] === 1; };
  // Le sens des flammes : vers le haut, couchées vers la poupe.
  const ax = -Math.sin(theta), ay = Math.cos(theta) * sp, F = (() => { const x = ax * C.lean, y = ay * C.lean * 0.6 - 1, n = Math.hypot(x, y); return [x / n, y / n]; })(), S = [-F[1], F[0]];
  // Pour chaque point : combien de points jusqu'à la silhouette en redescendant la flamme (dehors), ou jusqu'à son bord bas (dedans).
  const reach = new Float32Array(w * h).fill(-1), deep = new Float32Array(w * h).fill(-1), fr = Math.ceil(top * C.front);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (solid[i]) { for (let k = 1; k <= fr; k++) if (!at(x - F[0] * k, y - F[1] * k)) { deep[i] = k; break; } continue; }
    for (let k = 1; k <= top; k++) if (at(x - F[0] * k, y - F[1] * k)) { reach[i] = k; break; }
  }
  const bands = C.bands.map(([v, c, a]) => [v, rgb(c), a]), pool = rgb(C.pool[0]), back = new Uint8ClampedArray(w * h * N * 4), front = new Uint8ClampedArray(w * h * N * 4), W = C.wide * u;
  const lit = (v) => bands.find((b) => v > b[0]);
  for (let f = 0; f < N; f++) {
    const fl = f / N;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, o = (f * h * w + i) * 4;
      if (D[i] > m) continue;
      const s = x * S[0] + y * S[1], q = x * F[0] + y * F[1];
      if (!solid[i]) { const g = 1 - D[i] / m; if (g > 0) put(back, o, pool, Math.round(C.pool[1] * (night ? 1.15 : 1) * g ** 1.7 * 14) / 14); }
      const inside = solid[i], d = inside ? deep[i] : reach[i];
      // Une langue : une crête tirée de deux bruits, qui ondule en montant.
      const sway = (flowing(q / (6 * u), 11, C.run, fl) - 0.5) * 3.2 * u * (d > 0 ? Math.min(1, d / (4 * u)) : 0);
      const a = noise((s + sway) / W + 7, 3 + 0.0), ridge = 1 - Math.abs(2 * flowing(q / (9 * u), (s + sway) / W + 20, C.run, fl) - 1);
      const tall = clamp(0.18 + 0.5 * ridge ** 1.4 + 0.55 * a * a);
      let v = -1;
      if (d > 0) v = inside ? 0.8 * (1 - d / (top * C.front * tall + 0.6 * u)) : 1 - d / (top * tall + u);
      if (!inside) v = Math.max(v, 0.62 * (1 - D[i] / (C.shell * u * (0.55 + 0.9 * flowing(q / (5 * u), s / (4 * u) + 50, C.run, fl)))));
      const b = v > 0 && lit(v);
      if (b) over(inside ? front : back, o, b[1], inside ? b[2] * 0.82 : b[2]);
    }
    if (egg === 'aura' && calm === 1) bolts(front, f, w, h, solid, D, u);
  }
  return { parts: [{ w, h, data: back, frames: N }, { w, h, data: front, frames: N }], center: [center[0] + m, center[1] + mt], fps: C.fps, len };
}
// De petits éclairs bleutés qui courent dans l'aura, deux images sur douze à chaque endroit.
function bolts(data, f, w, h, solid, D, u) {
  for (let n = 0; n < 5; n++) {
    if ((f + n * 5) % 12 > 1) continue;
    let x = 0, y = 0;
    for (let k = 0; k < 60; k++) { x = Math.floor(h2(n * 17 + k, 5) * w); y = Math.floor(h2(n * 31 + k, 9) * h); if (D[y * w + x] > 0 && D[y * w + x] < 5 * u) break; }
    let a = h2(n, 77) * 6.28;
    for (let s = 0; s < 5; s++) {
      a += (h2(n * 7 + s, f) - 0.5) * 2.6;
      const l = (2 + 3 * h2(s, n)) * u;
      for (let k = 0; k < l; k += 0.5) {
        x += Math.cos(a) * 0.5; y += Math.sin(a) * 0.5;
        const X = Math.round(x), Y = Math.round(y);
        if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) break;
        for (const [i, j, c, al] of [[1, 0, [70, 160, 255], 0.75], [0, 1, [70, 160, 255], 0.75], [0, 0, [255, 255, 255], 1]]) { const o = (((f * h) + Y + j) * w + X + i) * 4; if (al === 1 || data[o + 3] < 200) put(data, o, c, al); }
      }
    }
  }
}

// Une couleur de lueur, plus vive : une lueur pâle se perd sur la mer du jour. [bord, milieu]
function ionTones(color) {
  const c = rgb(color), M = Math.max(...c), m = Math.min(...c), k = M - m || 1;
  const deep = c.map((v) => 235 * ((v - m) / k) ** 0.9 + 18 * (1 - (v - m) / k)), mid = c.map((v, j) => lerp(deep[j], 255, 0.45));
  return [deep, mid];
}
const TRAILS = {
  ion: { frames: 16, fps: 20, long: { eco: 0.8, service: 1.9, full: 3.2 }, wide: 3.2 },
  jet: { frames: 16, fps: 20, long: { eco: 0.45, service: 0.75, full: 1.3 }, wide: 3.2 }, // les réacteurs seuls, sur le sillage habituel
  ice: { frames: 32, fps: 10, long: { eco: 1.5, service: 2.3, full: 3 }, wide: 3.4, flanks: true },
  frost: { frames: 32, fps: 10, long: { eco: 0.15, service: 0.2, full: 0.25 }, wide: 3.4, flanks: true }, // le givre autour de la coque seulement
  ghostly: { frames: 24, fps: 8, long: { eco: 1.3, service: 2.2, full: 3 }, wide: 3.6 },
  gold: { frames: 12, fps: 16, long: { eco: 1.2, service: 1.8, full: 3 }, wide: 3.4 },
};
/** La traîne d'un navire de len points et de demi-largeur hb, vue d'aplomb, l'étrave à gauche : mêmes repères que renderWake. */
export function paintTrail({ egg, color, len: L, hb, pace, night, u }) {
  const T = TRAILS[egg], long = L * T.long[pace], a0 = Math.floor(T.flanks ? -L / 2 - 6 * u : L / 2 - hb * 1.2), w = Math.ceil(L / 2 + long) - a0, wd = Math.ceil(hb * T.wide + 7 * u), h = wd * 2, N = T.frames, data = new Uint8ClampedArray(w * h * N * 4);
  const ink = { ion, jet: ion, ice, frost: ice, ghostly, gold }[egg]({ L, hb, u, long, wd, pace, night, tones: color && ionTones(color), short: egg === 'jet' || egg === 'frost' });
  for (let f = 0; f < N; f++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) ink(data, ((f * h + y) * w + x) * 4, x + a0 + 0.5, y - wd + 0.5, f / N, f);
  return { w, h, data, a0, wd, frames: N, fps: T.fps };
}
// Réacteurs : deux tuyères blanches, leurs jets qui s'effilent, la lumière sur l'eau, puis deux rubans qui filent au loin.
function ion({ L, hb, u, long, pace, night, tones: [deep, mid], short }) {
  const J = L * { eco: 0.35, service: 0.7, full: 1.25 }[pace], gap = hb * 0.5, wj = Math.max(1.6 * u, hb * 0.42), WHITE = [255, 255, 255];
  return (data, o, a, b, fl) => {
    const st = a - L / 2 + hb * 0.25;
    if (st < -hb * 0.4) return;
    const t = clamp(st / long), ab = Math.abs(b), fade = 1 - t;
    const glow = Math.exp(-((ab / ((hb * 1.25 + 2 * u) * (1 - 0.6 * t))) ** 2)) * fade ** 1.5 * smooth(-hb * 0.4, hb * 0.3, st);
    if (glow > 0.05) put(data, o, deep, Math.round((night ? 0.72 : 0.5) * glow * 12) / 12);
    // Les rubans : au-delà des jets, deux lignes de lumière qui s'écartent à peine.
    if (!short) {
      const rib = Math.abs(ab - gap * (1 + 0.5 * t)) / (1.5 * u * (1 - 0.55 * t)), q = flowing(st / (7 * u), Math.sign(b) * 3 + 30, 6, fl);
      if (rib < 1 && q > t * 0.75 - 0.05) over(data, o, rib < 0.45 ? WHITE : mid, Math.min(1, 1.25 * fade));
    }
    // Les jets.
    const tj = st / (J * (0.9 + 0.2 * flowing(0.5, 5 + Math.sign(b), 3, fl)));
    if (tj < 1) {
      const wob = (flowing(st / (5 * u), Math.sign(b) * 9 + 60, 8, fl) - 0.5) * 1.6 * u * Math.max(0, tj);
      const e = Math.abs(ab - gap + wob) / (wj * (tj < 0.12 ? 0.75 + 2 * Math.max(0, tj) : 1.02 - tj) ** 1);
      const ring = 0.12 * Math.cos((st / (3.6 * u)) * 3.14); // les losanges d'un jet à pleine poussée
      if (e < 1) over(data, o, e < 0.46 + ring - tj * 0.2 ? WHITE : e < 0.78 ? mid : deep, 1);
    }
  };
}
// Glace : la mer gèle au ras de la coque et derrière elle, en plaques qui se fendent, dérivent et fondent.
function ice({ L, hb, u, long, night, short, wd }) {
  const step = Math.max(1, Math.round(1.3 * u)), run = step * TRAILS.ice.frames, P = Math.max(3, Math.round(run / (8.5 * u))), cell = run / P; // la boucle fait défiler P plaques
  const TOP = night ? [[206, 232, 246], [168, 206, 230], [226, 244, 252]] : [[252, 255, 255], [214, 236, 248], [236, 248, 254]], RIM = night ? [96, 176, 220] : [104, 188, 234], DEEP = [20, 88, 138];
  const pt = (i, j) => { const k = ((i % P) + P) % P; return [(i + 0.5 + 0.9 * (h2(k, j + 40) - 0.5)) * cell, (j + 0.5 + 0.9 * (h2(k + 9, j + 80) - 0.5)) * cell]; };
  // Les plaques ne changent pas d'une image à l'autre : une fois pour toutes, la plaque de chaque point d'une boucle.
  const cx = new Float32Array(run * wd * 2), cy = new Float32Array(run * wd * 2), wide = new Float32Array(run * wd * 2), ids = new Float32Array(run * wd * 2);
  for (let y = 0; y < wd * 2; y++) for (let x = 0; x < run; x++) {
    const b = y - wd + 0.5, i0 = Math.floor(x / cell), j0 = Math.floor(b / cell), n = y * run + x, bend = (noise(x / run * 64 * 0.25, y / (3 * u)) - 0.5) * 2 * u;
    let d1 = 1e9, d2 = 1e9;
    for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) { const p = pt(i, j), d = Math.hypot(x + 0.5 + bend - p[0], b + bend * 0.5 - p[1]); if (d < d1) { d2 = d1; d1 = d; cx[n] = p[0]; cy[n] = p[1]; ids[n] = h2((((i % P) + P) % P) + 3, j + 7); } else if (d < d2) d2 = d; }
    wide[n] = (d2 - d1) / u;
  }
  return (data, o, a, b, fl, f) => {
    const st = a - L / 2, bw = a + L / 2, ab = Math.abs(b), x = a - 0.5 - f * step, xm = ((x % run) + run) % run, n = (b - 0.5 + wd) * run + xm; // l'eau défile vers l'arrière
    if (bw < -3 * u) return;
    const c = cx[n] - xm + a, far = Math.abs(cy[n]), id = ids[n], age = clamp((c - L / 2) / long), k = clamp((c + L / 2) / L);
    const flank = hb * Math.min(1, Math.sqrt(Math.max(0, c + L / 2 + 3 * u) / (L * 0.16))) + (0.5 + 7 * k) * u;
    const edge = c < L / 2 ? flank : (hb + 7.5 * u) * (short ? 1 - age : 1 + 0.25 * age - 0.75 * age * age);
    if (far > edge + 3 * u * (id - 0.35) || id > 1.3 - 1.25 * age ** 1.6 || ab > edge + 9 * u) return; // un bord en dents ; les plaques fondent une à une
    const crack = 0.5 + 5.2 * age ** 1.25 + (c < L / 2 ? 0 : 0.3), al = Math.min(1, 2.2 * (1 - age)), gap = wide[n];
    if (gap < crack) { if (gap > crack - 1.2) over(data, o, DEEP, 0.34 * al); return; }
    const shade = (b - cy[n] + (a - c) * 0.5) / cell;
    over(data, o, gap < crack + 1 ? RIM : shade > 0.2 ? TOP[1] : TOP[id > 0.4 ? 0 : 2], al);
  };
}
// Traîne du Hollandais volant : une eau phosphorescente, des écharpes de brume qui serpentent.
function ghostly({ L, hb, u, long, night }) {
  const A = [[234, 255, 244], [136, 240, 192], [52, 196, 142], [18, 120, 96]];
  return (data, o, a, b, fl) => {
    const st = a - L / 2 + hb * 0.5;
    if (st < 0) return;
    const t = clamp(st / long), W = (hb * 1.1 + 3 * u) * (1 + 0.9 * t), bend = Math.sin(st / (L * 0.23) - fl * 6.283) * hb * 0.9 * t, e = Math.abs(b - bend) / W;
    if (e > 1.6) return;
    const n = 0.6 * flowing(st / (11 * u), (b - bend) / (4 * u) + 40, 3, fl) + 0.4 * flowing(st / (5 * u), (b - bend) / (2 * u) + 90, 6, fl);
    const v = n * 1.25 * (1 - t) ** 0.55 * Math.exp(-e * e * 1.2) * smooth(0, hb, st);
    const q = v > 0.62 ? 0 : v > 0.46 ? 1 : v > 0.31 ? 2 : v > 0.2 ? 3 : -1;
    if (q >= 0) put(data, o, A[q], [0.95, 0.85, 0.7, night ? 0.6 : 0.42][q] * (1 - t * 0.4));
  };
}
// Traîne d'or : l'eau brassée par l'aura, une écume dorée et des éclairs de feu qui s'étirent.
function gold({ L, hb, u, long }) {
  return (data, o, a, b, fl) => {
    const st = a - L / 2 + hb * 0.6;
    if (st < 0) return;
    const t = clamp(st / long), e = Math.abs(b) / (hb * (1.15 + 0.5 * t));
    if (e > 1.5) return;
    const n = 0.65 * flowing(st / (9 * u), b / (1.7 * u) + 40, 6, fl) + 0.35 * flowing(st / (4 * u), b / (0.9 * u) + 90, 10, fl);
    const v = (n + 0.42 * (1 - t)) * (1 - t) ** 0.45 * Math.exp(-e * e * 1.5);
    const c = v > 0.72 ? [255, 253, 240] : v > 0.52 ? [255, 236, 132] : v > 0.36 ? [255, 202, 48] : v > 0.25 ? [240, 150, 28] : null;
    if (c) put(data, o, c, v > 0.36 ? 0.96 : 0.7);
  };
}
