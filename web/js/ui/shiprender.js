// Peinture des navires de la carte à partir de leur volume (ui/shipmesh.js) : le navire tourné vers son cap, la lumière de
// sa compagnie sur l'eau (les néons de Need for Speed Underground, idée du propriétaire, 2026-12-23) et son sillage. Ni page
// ni carte ici, rien que des tableaux de points : ce module tourne dans un travailleur de fond (ui/mapship-worker.js),
// ou sur la page en secours. Des points nets : chaque cap est rendu, jamais une image tournée.
import { shipMesh } from './shipmesh.js';

export const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const colours = new Map();
export const rgb = (h) => { let v = colours.get(h); if (!v) { v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); colours.set(h, v); } return v; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Lumière du nord-ouest, comme sur la carte (x est, y sud, z haut), et les deux axes du plan vu depuis elle ; de profil, elle
// vient de l'avant-scène, en haut à gauche : sinon le flanc qu'on regarde serait toujours à l'ombre.
const lamp = (...v) => {
  const n = Math.hypot(...v), L = v.map((x) => x / n), m = Math.hypot(L[0], L[1]), U = [-L[1] / m, L[0] / m, 0];
  return [L, U, [L[1] * U[2] - L[2] * U[1], L[2] * U[0] - L[0] * U[2], L[0] * U[1] - L[1] * U[0]]];
};
const SUN = lamp(-0.52, -0.62, 0.86), SIDE_SUN = lamp(-0.42, 0.5, 0.72);

const RISE = 1.35; // de profil, les hauteurs sont poussées : à cinquante points de long, une coque n'en a que trois ou quatre

// La lumière des compagnies. r : largeur de la nappe sur l'eau (points à la vue du monde), pool : sa force, line : force du trait
// au ras de la coque, hot : sa blancheur, tint : teinte du bas de la coque, night : nappe plus large en mode sombre. Douce
// (choix du propriétaire, 2026-12-23), sauf le bleu, à pleine force : sinon il se perd dans la mer (sa demande, même jour).
const NEON = {
  own: { r: 8, pool: 0.5, line: 0.8, hot: 0.6, tint: 0.55, night: 1.2 },
  rival: { r: 6, pool: 0.4, line: 0.65, hot: 0.3, tint: 0.5, night: 1.2 },
  ownBlue: { r: 10, pool: 0.95, line: 1, hot: 0.95, tint: 0.85, night: 1.35 },
  rivalBlue: { r: 7, pool: 0.9, line: 0.95, hot: 0.6, tint: 0.85, night: 1.35 },
  frames: 4,
};

// Teinte d'une couleur, de 0 à 6 (0 rouge, 2 vert, 4 bleu).
function hueOf(color) {
  const [r, g, b] = rgb(color), M = Math.max(r, g, b), d = M - Math.min(r, g, b);
  return !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
}
const isBlue = (color) => { const h = hueOf(color); return h > 3.3 && h < 4.1; }; // ni le turquoise (3,1) ni le violet (4,4)
// La couleur de la compagnie en lumière : même teinte, saturée à fond.
function neonOf(color) {
  const h = hueOf(color);
  const l = h > 1.6 && h < 2.6 ? 0.46 : h > 0.25 && h < 1.2 ? 0.5 : 0.56, C = 1 - Math.abs(2 * l - 1), X = C * (1 - Math.abs((h % 2) - 1));
  const q = [[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][Math.floor(h) % 6];
  return q.map((v) => Math.round((v + l - C / 2) * 255));
}

// Le métal liquide : pour chaque clarté, sa couleur.
const CHROME = [[0, 26, 34, 46], [0.24, 66, 80, 96], [0.4, 176, 194, 210], [0.5, 240, 246, 251], [0.6, 122, 140, 158], [0.74, 214, 226, 236], [0.86, 255, 255, 255]];
/**
 * Un navire vers le cap theta (0 : haut de l'écran, sens horaire), sous une caméra à pitch radians au-dessus de l'horizon.
 * len : longueur en points ; ss : échantillons par côté de point ; ink : contour encré (gros pixels) ; u : points par point
 * de base (vue du monde) ; side : la vue de profil (SIDE_SUN, RISE, le trait des néons sous la coque) ; skin : 'snow', enneigé ;
 * 'white', tout blanc ; 'chrome', en métal liquide ; 'ghost', un vaisseau fantôme sans ombre (ui/mapeggs.js). Renvoie { ship, neon } : ship { w, h, data } ; neon : ses images les unes
 * sous les autres, l'ombre du navire comprise ; plus les repères (center, funnel, mast : son plus haut point, beam), en points du dessin.
 */
export function renderShip({ key, color, laden, own, night, theta, pitch, len, ss, ink, u, side = false, skin }) {
  const [LIGHT, LU, LV] = side ? SIDE_SUN : SUN, rise = side ? RISE : 1;
  const M = shipMesh(key, color, laden, side), ppm = len / M.L, k = ppm * ss, L = NEON[(own ? 'own' : 'rival') + (isBlue(color) ? 'Blue' : '')];
  const sf = Math.sin(theta), cf = Math.cos(theta), sp = Math.sin(pitch), cp = Math.cos(pitch), view = [0, cp, sp];
  const G = (p) => [p[0] * sf + p[1] * cf, -p[0] * cf + p[1] * sf, p[2] * rise]; // sur l'eau : x est, y sud
  const n = M.T.length, tris = new Array(n), min = [1e9, 1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9, -1e9];
  let peak = [0, 0, -1e9];
  for (let i = 0; i < n; i++) {
    const t = M.T[i], a = G(t.a), b = G(t.b), c = G(t.c);
    let nn;
    if (t.n) nn = G(t.n);
    else {
      const p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      nn = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      const l = Math.hypot(...nn) || 1; nn = nn.map((v) => v / l);
    }
    if (dot(nn, view) < 0) nn = nn.map((v) => -v);
    const S = [], Q = [];
    for (const g of [a, b, c]) {
      const s = [g[0] * k, (g[1] * sp - g[2] * cp) * k, g[1] * cp + g[2] * sp], q = [dot(g, LU) * k * 0.8, dot(g, LV) * k * 0.8, dot(g, LIGHT)];
      S.push(s); Q.push(q);
      if (g[2] > peak[2]) peak = g;
      const v = [s[0], s[1], q[0], q[1]];
      for (let j = 0; j < 4; j++) { if (v[j] < min[j]) min[j] = v[j]; if (v[j] > max[j]) max[j] = v[j]; }
    }
    tris[i] = { g: [a, b, c], S, Q, n: nn, col: rgb(t.col) };
  }
  const raster = (p, ox, oy, W, H, fn) => {
    const [a, b, c] = p, ax = a[0] - ox, ay = a[1] - oy, bx = b[0] - ox, by = b[1] - oy, cx = c[0] - ox, cy = c[1] - oy;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
    const D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(D) < 1e-6) return;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5 - ax, py = y + 0.5 - ay, v = (px * (cy - ay) - (cx - ax) * py) / D, w = ((bx - ax) * py - px * (by - ay)) / D;
      if (v < -0.001 || w < -0.001 || v + w > 1.001) continue;
      fn(y * W + x, a[2] + v * (b[2] - a[2]) + w * (c[2] - a[2]), v, w);
    }
  };
  // Vu depuis la lumière : ce qu'elle touche en premier, pour les ombres portées.
  const lx = min[2] - 2, ly = min[3] - 2, lw = Math.ceil(max[2] - min[2]) + 4, lh = Math.ceil(max[3] - min[3]) + 4, near = new Float32Array(lw * lh).fill(-1e9);
  for (const t of tris) raster(t.Q, lx, ly, lw, lh, (i, d) => { if (d > near[i]) near[i] = d; });
  const shaded = (x, y, z, bias) => {
    const X = ((x * LU[0] + y * LU[1]) * k * 0.8 - lx) | 0, Y = ((x * LV[0] + y * LV[1] + z * LV[2]) * k * 0.8 - ly) | 0;
    return X >= 0 && Y >= 0 && X < lw && Y < lh && near[Y * lw + X] > x * LIGHT[0] + y * LIGHT[1] + z * LIGHT[2] + bias;
  };
  // Vu par le joueur. Le bas de la coque prend la lumière des néons, jamais le pont (il garde les couleurs du navire).
  const pad = Math.ceil(6 * u) + 2, ox = Math.floor(min[0] / ss) - pad, oy = Math.floor(min[1] / ss) - pad, w = Math.ceil(max[0] / ss) + pad - ox, h = Math.ceil(max[1] / ss) + pad - oy, W = w * ss;
  const z = new Float32Array(W * h * ss).fill(-1e9), C = new Float32Array(W * h * ss * 3), glow = neonOf(color), low = Math.max(3.2 / ppm, Math.min(M.H * (side ? 0.5 : 0.6), (6 * u) / ppm)) * (laden ? 1 : 0.45), bias = 1.6 / Math.max(0.35, ppm);
  for (const t of tris) {
    const nl = Math.max(0, dot(t.n, LIGHT)), wall = t.n[2] < 0.6, [a, b, c] = t.g;
    raster(t.S, ox * ss, oy * ss, W, h * ss, (i, d, v, q) => {
      if (d <= z[i]) return;
      z[i] = d;
      const gx = a[0] + v * (b[0] - a[0]) + q * (c[0] - a[0]), gy = a[1] + v * (b[1] - a[1]) + q * (c[1] - a[1]), gz = a[2] + v * (b[2] - a[2]) + q * (c[2] - a[2]);
      const dark = nl > 0 && shaded(gx, gy, gz, bias), li = dark ? 0.6 : nl <= 0 ? 0.74 : 0.66 + 0.42 * nl, lit = wall && gz < low ? L.tint * (1 - gz / low) : 0;
      for (let j = 0; j < 3; j++) {
        const base = t.col[j] * li, cool = j === 0 ? 26 : j === 1 ? 44 : 74;
        const o = dark ? lerp(base, cool, 0.18) : nl <= 0.02 ? lerp(base, cool, 0.07) : Math.min(255, base * (j === 0 ? 1.03 : j === 1 ? 1 : 0.95) + 4);
        C[i * 3 + j] = lit ? lerp(o, glow[j], lit) : o;
      }
      if (skin === 'snow' && t.n[2] > 0.7 && noise(gx * ppm / (3.2 * u), gy * ppm / (3.2 * u) + 30) > 0.36) for (let j = 0; j < 3; j++) C[i * 3 + j] = lerp(C[i * 3 + j], (dark ? [196, 216, 236] : [252, 254, 255])[j], 0.86); // neige sur ce qui regarde le ciel
      else if (skin === 'white') { const l = clamp((C[i * 3] * 0.35 + C[i * 3 + 1] * 0.5 + C[i * 3 + 2] * 0.15) / 235); for (let j = 0; j < 3; j++) C[i * 3 + j] = lerp([112, 136, 160][j], [255, 255, 252][j], l ** 0.42); } // blanc comme une baleine
      else if (skin === 'chrome') { // métal liquide : des bandes claires et sombres, qui ondulent
        const v = clamp((C[i * 3] * 0.35 + C[i * 3 + 1] * 0.5 + C[i * 3 + 2] * 0.15) / 235) ** 0.8 * 0.66 + 0.08 + 0.2 * Math.sin((gx + gy * 1.3 + gz * 1.8) * ppm / (6.5 * u)), e = CHROME.findIndex((c) => c[0] >= v), [a0, ...c0] = CHROME[Math.max(0, e - 1)], [a1, ...c1] = CHROME[e < 0 ? CHROME.length - 1 : e], q = a1 > a0 ? clamp((v - a0) / (a1 - a0)) : 1;
        for (let j = 0; j < 3; j++) C[i * 3 + j] = lerp(c0[j], c1[j], q);
      }
      else if (skin === 'ghost') { const l = clamp((C[i * 3] * 0.35 + C[i * 3 + 1] * 0.5 + C[i * 3 + 2] * 0.15) / 235); for (let j = 0; j < 3; j++) C[i * 3 + j] = lerp([10, 74, 66][j], [226, 255, 242][j], l ** 0.8); } // vert d'outre-tombe
    });
  }
  // Échantillons → points : un point est plein ou vide, jamais à moitié.
  const data = new Uint8ClampedArray(w * h * 4), solid = new Uint8Array(w * h), level = (v) => (v - 118) * 1.12 + 120;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let m = 0, R = 0, V = 0, B = 0;
    for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) { const q = (y * ss + j) * W + x * ss + i; if (z[q] < -1e8) continue; m++; R += C[q * 3]; V += C[q * 3 + 1]; B += C[q * 3 + 2]; }
    if (m < ss * ss * 0.42) continue;
    const o = (y * w + x) * 4;
    solid[y * w + x] = 1; data[o] = level(R / m); data[o + 1] = level(V / m); data[o + 2] = level(B / m); data[o + 3] = 255;
  }
  let x0 = w, y0 = h, x1 = 0, y1 = 0; // le cadre du navire sans ses marges
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid[y * w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = y + 1; }
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && solid[y * w + x] === 1;
  // Un contour sombre (pâle pour un fantôme) ; de profil, sous la coque, c'est le trait des néons.
  const line = skin === 'ghost' ? [206, 255, 232] : [16, 28, 40];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (solid[y * w + x] || !(at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1))) continue;
    const o = (y * w + x) * 4, under = side && skin !== 'ghost' && at(x, y - 1) && y > -oy, gap = side && at(x - 1, y) && at(x + 1, y);
    for (let j = 0; j < 3; j++) data[o + j] = under ? lerp(glow[j], 255, L.hot * 0.6) : line[j];
    data[o + 3] = under ? 230 : ink && !gap ? 235 : 158;
  }
  const place = (g) => [(g[0] * k) / ss - ox, ((g[1] * sp - g[2] * cp) * k) / ss - oy];
  const foot = M.foot.map((p) => { const g = G(p); return [g[0] * ppm, g[1] * ppm]; });
  const neon = light({ foot, glow, sp, night, u, r: Math.max(2.5, L.r * u ** 0.8), L, hollow: skin === 'ghost', shade: (x, y) => shaded(x / ppm, y / ppm, 0, 0.5) });
  return { ship: { w, h, data }, neon, center: [-ox, -oy], funnel: M.funnel && place(G(M.funnel)), mast: place(peak), beam: (M.B * ppm) / 2, box: [x0, y0, x1, y1], len };
}

// Bruit doux, périodique le long de x (l'animation boucle sans saut).
const PER = 64, hash = (i, j) => { const x = Math.sin((((i % PER) + PER) % PER) * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
export const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, s = fx * fx * (3 - 2 * fx), t = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(i, j), hash(i + 1, j), s), lerp(hash(i, j + 1), hash(i + 1, j + 1), s), t);
};

// La lumière sur l'eau, autour de la ligne de flottaison (pas autour du dessin) : un trait chaud au ras de la coque, puis une
// nappe que les rides brisent. L'ombre du navire sur la mer est dessous, dans les mêmes images. hollow : ni ombre ni lumière
// sous la coque, on verra la mer à travers le navire.
function light({ foot, glow, sp, night, u, r, L, hollow, shade }) {
  const reach = r * 1.9, m = Math.ceil(reach + 14 * u), X = foot.map((p) => p[0]), Y = foot.map((p) => p[1] * sp);
  const x0 = Math.floor(Math.min(...X)) - m, y0 = Math.floor(Math.min(...Y)) - m, w = Math.ceil(Math.max(...X)) + m - x0, h = Math.ceil(Math.max(...Y)) + m - y0, N = NEON.frames;
  const data = new Uint8ClampedArray(w * h * N * 4), E = foot.length;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = x + x0 + 0.5, gy = (y + y0 + 0.5) / sp, sh = !hollow && shade(gx, gy) ? 0.37 : 0;
    let d = 1e9, ins = false;
    for (let i = 0, j = E - 1; i < E; j = i++) {
      const ax = foot[j][0], ay = foot[j][1], ex = foot[i][0] - ax, ey = foot[i][1] - ay, q = ex * ex + ey * ey, t = q ? clamp(((gx - ax) * ex + (gy - ay) * ey) / q) : 0, dx = gx - ax - t * ex, dy = gy - ay - t * ey, e = dx * dx + dy * dy;
      if (e < d) d = e;
      if ((ay > gy) !== (ay + ey > gy) && gx < (ex * (gy - ay)) / ey + ax) ins = !ins;
    }
    if (ins && hollow) continue;
    d = ins ? 0 : Math.sqrt(d);
    if (d > reach && !sh) continue;
    const core = Math.exp(-((d / (2.3 * u)) ** 2)), white = L.hot * Math.exp(-((d / (1.9 * u)) ** 2)), nx = (x + x0) / (5 * u), ny = (y + y0) / (1.7 * u) + 40;
    for (let f = 0; f < N; f++) {
      const kf = f / N, rip = d > reach ? 0 : lerp(noise(nx + kf, ny), noise(nx + kf - 1, ny), kf), t = d / (r * (night ? L.night : 1) * (0.8 + 0.5 * rip));
      const pool = t < 1 ? (1 - t) ** (night ? 1.35 : 1.1) : 0, al = Math.max(L.line * core, L.pool * pool), wh = clamp(white + (night ? 0 : 0.16 * (1 - pool))), A = al + sh * (1 - al);
      if (A < 0.03) continue;
      const o = ((f * h + y) * w + x) * 4;
      for (let j = 0; j < 3; j++) data[o + j] = (lerp(glow[j], 255, wh) * al + (j === 0 ? 10 : j === 1 ? 38 : 62) * sh * (1 - al)) / A;
      data[o + 3] = 255 * A;
    }
  }
  return { w, h, data, dx: x0, dy: y0, frames: N };
}

// ---------- Sillage ----------
// trail : remous derrière la poupe, arms : le V de l'étrave (en longueurs de navire), bow : vague d'étrave, core : force du
// remous, step : points d'une image à l'autre, fps : images par seconde.
const WAKE = {
  eco: { trail: 0.45, arms: 0, bow: 0, core: 0.55, step: 1, fps: 6 },
  service: { trail: 1.35, arms: 0.75, bow: 0.55, core: 0.9, step: 1.5, fps: 10 },
  full: { trail: 2.7, arms: 1.7, bow: 1, core: 1, step: 2, fps: 16 },
};
/**
 * Le sillage d'un navire de len points et de demi-largeur hb, vu d'aplomb, l'étrave à gauche : ses images les unes sous les
 * autres. ui/mapheading.js le tourne et l'écrase au moment de le poser : un seul dessin sert à tous les caps et à toutes les
 * compagnies. a0 : distance de son bord gauche au milieu du navire (vers l'arrière) ; loops : pas de l'animation (4 images chacun) ;
 * flat : le sillage peint déjà couché (la vue de profil : l'écraser au moment de le poser n'en laisserait que des miettes).
 */
export function renderWake({ len: L, hb, pace, night, u, loops, flat = 1 }) {
  const p = WAKE[pace], N = loops * 4, cell = 4 * p.step * u;
  const a0 = Math.floor(p.bow ? -L / 2 - 4 * u : L / 2 - hb * 1.4), end = Math.ceil(L / 2 + L * p.trail + 4), wd = Math.ceil(hb * 1.8 + p.arms * L * 0.3 + 6 * u), w = end - a0, wf = Math.ceil(wd * flat), h = wf * 2, ar = L * (1 + p.arms), data = new Uint8ClampedArray(w * h * N * 4);
  for (let f = 0; f < N; f++) {
    const fl = f / N, flow = fl * loops * cell;
    const nz = (a, b, k) => lerp(noise((a - flow) / (cell * k), b), noise((a - flow) / (cell * k) + loops / k, b), fl);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = x + a0 + 0.5, b = (y - wf + 0.5) / flat, ab = Math.abs(b), st = a - L / 2, bw = a + L / 2;
      let foam = 0, air = 0, deep = 0;
      if (st > -hb && st < L * p.trail && ab < hb * 2.4) { // l'eau brassée : blanche, puis des paquets d'écume de plus en plus rares
        const t = clamp(st / (L * p.trail)), e = ab / (hb * (0.8 + 0.55 * t)), g = Math.exp(-e * e * 1.1), need = lerp(0.12, 0.72, t ** 0.6) + 0.34 * e * e;
        air = p.core * 0.62 * (1 - t) ** 1.1 * g;
        deep = 0.2 * p.core * (1 - t) ** 0.9 * Math.exp(-(((e - 1.35) / 0.45) ** 2));
        if (need < 1.12) foam = p.core * smooth(need, need + 0.2, 0.62 * nz(st, b / (1.9 * u) + 40, 1) + 0.38 * nz(st, b / (0.95 * u) + 90, 0.5) + 0.12) * (1 - t) ** 0.5;
      }
      if (p.arms && bw > 0 && bw < ar) { // le V de l'étrave : de l'écume lâche, jamais des tirets (ceux des routes)
        const t = bw / ar, arm = hb * Math.min(1, Math.sqrt(bw / (L * 0.16))) + 1.1 * u + Math.max(0, bw - L * 0.12) * 0.25, dd = (ab - arm) / u;
        if (dd > -14 && dd < 4) {
          const env = dd > 0 ? Math.exp(-dd * dd * 0.8) : Math.exp(dd / (1.1 + t * 4.2)), fade = (1 - t) ** 1.05, close = smooth(0.85, 0.25, bw / L), q = nz(bw, Math.sign(b) * 7 + 20 + ab / (3 * u), 1.6);
          foam = Math.max(foam, env * fade * Math.max(close * (0.75 + 0.5 * q), smooth(0.34, 0.8, q) * 0.62) * (pace === 'full' ? 2 : 1.6));
          deep = Math.max(deep, 0.2 * env * fade);
        }
      }
      if (p.bow && bw > -4 * u && bw < L * 0.22 && ab < hb * Math.min(1, Math.sqrt(Math.max(0, bw + 3 * u) / (L * 0.16))) + (0.8 + 3 * p.bow) * u) foam = Math.max(foam, p.bow * (0.6 + 0.6 * nz(bw, b / (1.6 * u) + 5, 0.6)) * (1 - (0.5 * bw) / (L * 0.22)));
      foam = (Math.round(clamp(foam) * 6) / 6) * (night ? 0.88 : 1); air = air > 0.03 ? air * (night ? 0.55 : 0.8) : 0; deep = deep > 0.02 ? deep : 0;
      // Trois couches : l'eau sombre qui borde l'écume, l'eau pâle pleine d'air, l'écume blanche.
      const a1 = air + deep * (1 - air), A = foam + a1 * (1 - foam);
      if (A <= 0) continue;
      const o = ((f * h + y) * w + x) * 4, mixed = (d, e) => (255 * foam + (e * air + d * deep * (1 - air)) * (1 - foam)) / A;
      data[o] = night ? mixed(30, 120) : mixed(40, 226); data[o + 1] = night ? mixed(84, 176) : mixed(104, 244); data[o + 2] = night ? mixed(116, 200) : mixed(142, 247); data[o + 3] = 255 * A;
    }
  }
  return { w, h, data, a0, wd: wf, frames: N, fps: p.fps };
}
