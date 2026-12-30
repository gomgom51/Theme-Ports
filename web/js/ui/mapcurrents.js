// Les courants marins sur la carte (choix du propriétaire, 2026-12-26 : « Let's add both options […] the off option should also be
// available ») : des filets d'eau qui filent, ou des flèches qui avancent, plus vite et plus gros là où le courant est fort. C'est un
// décor pour les navires ordinaires ; les défis en mer du Trident et le voilier lisent les mêmes courants (sim/trident/drift.js). Les encres changent avec la carte ; sur une mer de nuit et sur l'eau noire
// des pirates, ce sont celles de la nuit. Sur les cartes en pixels, chaque trait est posé point par point sur leur grille. Les vagues
// (ui/mapsea.js) laissent la place : la houle s'y couche, les vagues dessinées n'y passent pas.
import { KEYS, read, write } from './storage.js';
import { CURRENTS } from '../data/currents.js';
import { monthOf } from '../sim/util.js';
import { reducedMotion } from './motion.js';
import { isNight } from './mapambient.js';
import { mapInk, nightInk } from './mapink.js';
import { mapSize } from './mapships.js';
import { mapStyle, pixelStyle, pixelSize } from './mapstyle.js';
import { inDarkWater } from './mapzones.js';

export const CURRENT_LOOKS = [['threads', 'Filets d\'eau'], ['arrows', 'Flèches'], ['none', 'Aucun']];
const DEFAULT = 'threads';
let look = null;
export const currentLook = () => (look ??= CURRENT_LOOKS.some(([id]) => id === read(KEYS.mapCurrents)) ? read(KEYS.mapCurrents) : DEFAULT);
export function setCurrentLook(v) { look = v; write(KEYS.mapCurrents, v); }

// Tailles en px à 1920 × 1080, à la vue du monde ; kn : la force du courant, en nœuds.
const FLOW = {
  grow: 0.6, most: 1.9, // tout grandit moins vite que la carte : (zoom / vue du monde) puissance grow, × most au plus
  thread: { long: (kn) => 26 + kn * 26, speed: (kn) => 5 + kn * 14, width: (kn) => 1 + kn * 0.19, dense: (kn) => 0.002 + kn * 0.0037, sway: 4.8, bend: 9 }, // sway : balancement ; bend : longueur d'un segment
  arrow: { long: (kn) => 18 + kn * 13, speed: (kn) => 4 + kn * 10, width: (kn) => 0.75 + kn * 0.46, lane: 13, lanes: [2, 5], bend: 8 },
  cuts: [[0.6, 0.14], [0.8, 0.4], [1, 0.72], [1.15, 1]], // un filet, de la queue à la tête : largeur et opacité de chaque quart
  pen: { width: 1.2, dense: 0.5, a: 0.78 }, // avec les vagues à la plume : la même encre, plus rare
  pace: 50, // cartes en pixels : millisecondes entre deux images des courants, tant que la carte ne bouge pas
  dark: 3, // secondes entre deux regards sur la nuit et les zones de pirates
  still: 40, // instant montré quand les animations sont coupées (secondes)
};
// Encres : le filet et son ombre (ou son reflet) ; la flèche et son bord. Sur une mer pâle, un filet blanc se perdrait dans l'écume.
const PALE = { hi: '#22698c', lo: '#ffffff', deep: 0.5, arrow: '#0f6078', rim: '#e6f1f1' }, PIXEL = { hi: '#f2fffb', lo: '#0f4668', deep: 0.4, arrow: '#f2fffb', rim: '#154a6b' };
const INK = {
  seasons: PALE, classic: { ...PALE, hi: '#2f7f9f' }, political: { ...PALE, hi: '#3c8299', deep: 0.7 },
  paper: { hi: '#ffffff', lo: '#08395c', deep: 0.4, arrow: '#ffffff', rim: '#12476b' },
  pixel: PIXEL, fine: PIXEL, hd: PIXEL,
  dark: { hi: '#c4eef8', lo: '#020a14', deep: 0.5, arrow: '#7fcfe4', rim: '#04101c' },
};

// ---------- Où ils coulent ----------
const summer = (map) => { const m = map.state ? monthOf(map.state.t) : 6; return m >= 4 && m <= 9; };
const flowing = (warm) => CURRENTS.filter((c) => !c.months || (c.months === 'summer') === warm);

// Un courant à l'échelle s (pixels par degré), depuis le point (0°, 0°) : son axe, le côté gauche (nx, ny) et la place de chaque côté.
function lay(c, s) {
  const n = c.line.length / 4, col = (k, by) => Float32Array.from({ length: n }, (_, i) => (c.line[i * 4 + k] * by) / 100);
  const x = col(0, s), y = col(1, -s), l = col(2, s), r = col(3, s), nx = new Float32Array(n), ny = new Float32Array(n);
  let len = 0, room = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), d = Math.hypot(x[b] - x[a], y[b] - y[a]) || 1;
    nx[i] = (y[b] - y[a]) / d; ny[i] = -(x[b] - x[a]) / d; room += l[i] + r[i];
    if (i) len += Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
  }
  return { c, n, x, y, l, r, nx, ny, len, step: len / (n - 1), room: room / n, dark: new Uint8Array(n), x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) };
}
// Le point à la distance d le long d'un courant, décalé de off (−1 : son bord droit, 1 : son bord gauche) : dans px, py.
let px = 0, py = 0;
function at(p, d, off) {
  const f = Math.max(0, Math.min(p.n - 1.001, d / p.step)), i = f | 0, j = i + 1, t = f - i, w = off > 0 ? p.l : p.r, o = off * (w[i] + (w[j] - w[i]) * t);
  px = p.x[i] + (p.x[j] - p.x[i]) * t + (p.nx[i] + (p.nx[j] - p.nx[i]) * t) * o;
  py = p.y[i] + (p.y[j] - p.y[i]) * t + (p.ny[i] + (p.ny[j] - p.ny[i]) * t) * o;
}
const darkAt = (p, d) => p.dark[Math.max(0, Math.min(p.n - 1, Math.round(d / p.step)))];

// Leur place sur le monde, par demi-degré (0 à 255, les bords adoucis) : là où les vagues s'effacent.
export const CALM = [720, 360];
const calms = {};
function calmOf(warm) {
  if (calms[warm]) return calms[warm];
  const [W, H] = CALM, on = new Uint8Array(W * H), out = new Uint8Array(W * H);
  for (const c of flowing(warm)) {
    const p = lay(c, 2);
    for (let d = 0; d < p.len; d += 0.5) for (let o = -1; o <= 1; o += 0.125) { at(p, d, o); const j = Math.floor(py + 180); if (j >= 0 && j < H) on[j * W + (((Math.floor(px + 360) % W) + W) % W)] = 1; }
  }
  for (let j = 1; j < H - 1; j++) for (let i = 0; i < W; i++) {
    let n = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) n += on[(j + b) * W + ((i + a + W) % W)];
    out[j * W + i] = (n / 9) * 255;
  }
  return (calms[warm] = out);
}
export const calmNow = (map) => (currentLook() === 'none' ? null : calmOf(summer(map)));
// Une vague de demi-largeur half, au point (x, y) de l'écran, toucherait-elle un courant ?
export function inCurrent(map, x, y, half = 0) {
  const calm = calmNow(map), [W, H] = CALM;
  return !!calm && [-half, 0, half].some((v) => { const [lon, lat] = map.toWorld(x + v, y), j = Math.floor((90 - lat) * 2); return j >= 0 && j < H && calm[j * W + (((Math.floor((lon + 180) * 2) % W) + W) % W)] > 0; });
}

// ---------- Le dessin ----------
// Le hasard d'un filet, tiré une fois pour toutes : place en largeur, onde, allure, début, fin, départ, longueur.
const LOTS = 7, lots = [];
const lot = (i) => { while (lots.length <= i) { const v = Math.sin(lots.length * 127.1 + 311.7) * 43758.5453; lots.push(v - Math.floor(v)); } return lots[i]; };

// Les filets d'un courant : pour chacun, quatre quarts, de la queue à la tête, en un à trois segments selon leur longueur.
// draw(dark, q, n) en trace un : ses n points sont dans TRAIL (x, y), à partir de celui de rang q × (n − 1).
const CUTS = FLOW.cuts.length, TRAIL = new Float32Array((CUTS * 3 + 1) * 2);
function threads(p, t, u, k, seen, draw) {
  const kn = p.c.kn, { long, speed, dense, sway, bend } = FLOW.thread, wide = Math.max(10 * u, p.room), n = Math.round((p.len * wide * dense(kn) * k) / (u * u)), L0 = long(kn) * u, run = p.len + L0, amp = Math.min(0.14, (sway * u) / wide);
  const parts = Math.max(1, Math.min(3, Math.round(L0 / CUTS / (bend * u)))), last = parts * CUTS;
  for (let i = 0; i < n; i++) {
    const o = i * LOTS, off = (lot(o) * 2 - 1) * 0.98, ph = lot(o + 1) * 9, from = p.len * 0.13 * lot(o + 3), to = p.len * (1 - 0.13 * lot(o + 4)), L = L0 * (0.65 + lot(o + 6) * 0.7);
    const head = (lot(o + 5) * run + t * speed(kn) * u * (0.8 + lot(o + 2) * 0.45)) % run, tail = head - L;
    if (head <= from || tail >= to) continue;
    at(p, head, off);
    if (!seen(px, py)) continue;
    for (let j = 0; j <= last; j++) { const e = Math.max(from, Math.min(to, tail + (L * j) / last)); at(p, e, off * 0.86 + Math.sin(e / (47 * u) + ph) * amp); TRAIL[j * 2] = px; TRAIL[j * 2 + 1] = py; }
    const dark = darkAt(p, head - L / 2);
    for (let q = 0; q < CUTS; q++) if (tail + (L * (q + 1)) / CUTS > from && tail + (L * q) / CUTS < to) draw(dark, q, parts + 1);
  }
}
// Les flèches d'un courant, en files : un corps qui s'épaissit et sa pointe. draw(dark, opacité, contour) en remplit une.
function arrows(p, t, u, least, seen, draw) {
  const kn = p.c.kn, { long, speed, width, lane, lanes: [few, most], bend } = FLOW.arrow, L = long(kn) * u, gap = L * (kn > 1.5 ? 1.42 : 1.75), lanes = Math.max(few, Math.min(most, Math.round(p.room / (lane * u)))), w = Math.max(least * 0.5, width(kn) * u);
  const strong = Math.min(0.95, 0.5 + kn * 0.17), tip = Math.max(least * 1.4, 2.4 * u + w * 2), back = tip * 0.45, body = Math.max(3, Math.round(L / (bend * u)));
  for (let k = 0; k < lanes; k++) {
    const off = ((k / (lanes - 1)) * 2 - 1) * 0.78;
    for (let d = ((t * speed(kn) * u + k * gap * 0.43) % gap) - gap; d < p.len; d += gap) {
      const a = Math.max(0, d), b = Math.min(p.len, d + L);
      if (b - a < L * 0.45) continue;
      at(p, (a + b) / 2, off);
      if (!seen(px, py)) continue;
      const left = [], right = [];
      let x = 0, y = 0, dx = 0, dy = 0;
      for (let i = 0; i <= body; i++) {
        const e = a + ((b - a) * i) / body, h = w * (i / body) ** 0.9;
        at(p, e, off + Math.sin(e / (45 * u) + k * 2) * 0.1);
        if (i) { const l = Math.hypot(px - x, py - y) || 1; dx = (px - x) / l; dy = (py - y) / l; }
        x = px; y = py;
        left.push(x - dy * h, y + dx * h); right.push(y - dx * h, x + dy * h); // retourné plus bas
      }
      const fade = Math.min(1, (a + L) / (L * 2.2), (p.len - b + L * 0.6) / (L * 1.6)) * strong;
      draw(darkAt(p, (a + b) / 2), fade, [...left, x - dy * tip - dx * back, y + dx * tip - dy * back, x + dx * tip * 1.7, y + dy * tip * 1.7, x + dy * tip - dx * back, y - dx * tip - dy * back, ...right.reverse()]);
    }
  }
}
const outline = (c, v) => { c.moveTo(v[0], v[1]); for (let i = 2; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]); };

// Sur une carte lisse : un trait par quart de filet et par encre, pour tout le courant.
function smoothThreads(g, p, t, u, inks, seen) {
  const kn = p.c.kn, pen = inks[0].pen, w = (pen ? FLOW.pen.width : FLOW.thread.width(kn)) * u, a = pen ? FLOW.pen.a : Math.min(1, 0.86 + kn * 0.1), paths = inks.map(() => FLOW.cuts.map(() => null));
  threads(p, t, u, pen ? FLOW.pen.dense : 1, seen, (dark, q, n) => {
    const c = (paths[dark][q] ||= new Path2D()), o = q * (n - 1) * 2;
    c.moveTo(TRAIL[o], TRAIL[o + 1]);
    for (let i = 1; i < n; i++) c.lineTo(TRAIL[o + i * 2], TRAIL[o + i * 2 + 1]);
  });
  inks.forEach((ink, i) => {
    if (ink.lo) { g.strokeStyle = ink.lo; g.lineWidth = w + 1.7 * u; paths[i].forEach((c, q) => { if (c && q >= CUTS / 2) { g.globalAlpha = a * ink.deep * FLOW.cuts[q][1]; g.stroke(c); } }); } // sous la tête seulement : ailleurs, elle ne se voit pas
    g.strokeStyle = ink.hi;
    paths[i].forEach((c, q) => { if (c) { g.lineWidth = w * FLOW.cuts[q][0]; g.globalAlpha = a * FLOW.cuts[q][1]; g.stroke(c); } });
  });
}
function smoothArrows(g, p, t, u, inks, seen) {
  g.lineWidth = 1.8 * u;
  arrows(p, t, u, 0, seen, (dark, a, v) => {
    g.beginPath(); outline(g, v); g.closePath();
    g.globalAlpha = a * 0.6; g.strokeStyle = inks[dark].rim; g.stroke();
    g.globalAlpha = a; g.fillStyle = inks[dark].arrow; g.fill();
  });
}

// Sur une carte en pixels : une image d'un point par pixel de la carte, écrite point par point (bien plus vite que de tracer
// puis de relire la toile), avec des opacités franches. L'encre claire passe sur l'ombre, jamais l'inverse.
const STEPS = [58, 112, 180, 255];
const abgr = (hex, a) => { const v = parseInt(hex.slice(1), 16); return ((a << 24) | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0; };
function sheetOf(map, W, H) {
  let s = map.flowSheet;
  if (s?.W !== W || s.H !== H) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const im = new ImageData(W, H);
    s = map.flowSheet = { W, H, c, g: c.getContext('2d'), im, px: new Uint32Array(im.data.buffer), key: '', when: 0 };
  }
  return s;
}
function dotThreads(s, p, t, u, inks, seen, X, Y) {
  const { W, H, px: d } = s, hi = inks.map((k) => STEPS.map((a) => abgr(k.hi, a))), lo = inks.map((k) => STEPS.map((a) => abgr(k.lo, Math.round(a * k.deep))));
  threads(p, t, u, 1, seen, (dark, q, points) => {
    for (let i = q * (points - 1) * 2, end = i + (points - 1) * 2; i < end; i += 2) {
      let x = TRAIL[i] + X, y = TRAIL[i + 1] + Y; const dx = TRAIL[i + 2] + X - x, dy = TRAIL[i + 3] + Y - y, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
      for (let k = 0; k < n; k++, x += dx / n, y += dy / n) {
        if (x < 0 || y < 0 || x >= W || y >= H - 1) continue;
        const o = (y | 0) * W + (x | 0);
        if (d[o] >>> 24 < STEPS[q]) d[o] = hi[dark][q];
        if (!d[o + W]) d[o + W] = lo[dark][q];
      }
    }
  });
}
function dotArrows(s, p, t, u, inks, seen, X, Y) {
  const { W, H, px: d } = s;
  arrows(p, t, u, 1, seen, (dark, fade, v) => {
    const a = STEPS[Math.max(0, Math.min(3, Math.round(fade * 4) - 1))], hi = abgr(inks[dark].arrow, a), lo = abgr(inks[dark].rim, Math.round(a * 0.6));
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 1; i < v.length; i += 2) { y0 = Math.min(y0, v[i] + Y); y1 = Math.max(y1, v[i] + Y); }
    for (let y = Math.max(1, Math.floor(y0)); y <= Math.min(H - 2, y1); y++) {
      // Où cette ligne de points entre dans le contour et en sort ; un trait plus fin qu'un point en garde un.
      const cuts = [], Yc = y + 0.5 - Y;
      for (let i = 0, j = v.length - 2; i < v.length; j = i, i += 2) if (v[i + 1] > Yc !== v[j + 1] > Yc) cuts.push(v[j] + ((Yc - v[j + 1]) * (v[i] - v[j])) / (v[i + 1] - v[j + 1]) + X);
      cuts.sort((m, n) => m - n);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const x0 = Math.max(1, Math.round(cuts[i])), x1 = Math.min(W - 2, Math.max(x0, Math.round(cuts[i + 1]) - 1));
        for (let x = x0 - 1; x <= x1 + 1; x++) for (const o of x < x0 || x > x1 ? [y * W + x] : [y * W + x - W, y * W + x + W]) if (!d[o]) d[o] = lo;
        for (let x = x0; x <= x1; x++) if (d[y * W + x] >>> 24 < a) d[y * W + x] = hi;
      }
    }
  });
}

// zones : les zones de pirates du jour ; pen : la mer est à la plume.
export function drawCurrents(map, g, zones, pen) {
  const pick = currentLook();
  if (pick === 'none') return;
  const { dpr, w, h } = map, { cx, cy, scale } = map.view, warm = summer(map), style = mapStyle(), now = performance.now(), t = reducedMotion() ? FLOW.still : FLOW.still + (map.animT || 0); // comme les sillages : en pause, la mer s'arrête (choix du propriétaire, 2026-12-29)
  const P = pixelStyle() ? pixelSize(map) : 1, dots = P > 1, ui = mapSize().ui * Math.min(FLOW.most, Math.max(1, scale / map.minScale) ** FLOW.grow);
  // Les courants, remis à l'échelle quand le zoom change (ou la saison) ; la nuit et l'eau noire avancent lentement.
  let F = map.flow;
  if (F?.scale !== scale || F.warm !== warm) F = map.flow = { scale, warm, dark: '', list: flowing(warm).map((c) => lay(c, scale)) };
  const dark = [Math.floor(now / 1000 / FLOW.dark), style, zones.map((z) => z.id)].join();
  if (F.dark !== dark) { F.dark = dark; for (const p of F.list) for (let i = 0; i < p.n; i++) { const lon = ((p.x[i] / scale + 540) % 360 + 360) % 360 - 180, lat = -p.y[i] / scale; p.dark[i] = style !== 'dark' && (inDarkWater(zones, lon, lat) || isNight(lon, lat)) ? 1 : 0; } }
  const plume = pen && !pixelStyle() && pick === 'threads', inks = plume ? [mapInk(), nightInk].map((k) => ({ hi: `rgb(${k.pen})`, pen: true })) : [INK[style], INK.dark];
  // Chaque copie visible d'un courant : draw(courant, place de son point (0°, 0°) à l'écran, est-ce que ce point se voit).
  const each = (draw) => {
    const Y = h / 2 - cy * scale, m = 90 * ui;
    for (const p of F.list) for (let k = Math.ceil((cx - (w / 2 + m + p.x1) / scale) / 360); ; k++) {
      const X = w / 2 + (k * 360 - cx) * scale;
      if (p.x0 + X > w + m) break;
      if (p.x1 + X > -m && p.y0 + Y < h + m && p.y1 + Y > -m) draw(p, X, Y, (x, y) => x + X > -m && x + X < w + m && y + Y > -m && y + Y < h + m);
    }
  };
  g.save();
  if (!dots) {
    g.lineCap = 'butt'; g.lineJoin = 'bevel'; // des bouts ronds coûtent un tiers de plus sans carte graphique, et ne se voient pas
    each((p, X, Y, seen) => { g.save(); g.translate(X, Y); (pick === 'arrows' ? smoothArrows : smoothThreads)(g, p, t, ui, inks, seen); g.restore(); });
  } else {
    // La grille de la carte : l'image déborde d'un point de chaque côté, et son coin tombe sur elle.
    const W = Math.ceil(g.canvas.width / P) + 2, H = Math.ceil(g.canvas.height / P) + 2, s = sheetOf(map, W, H), k = P / dpr;
    const ox = (Math.round((dpr * w) / 2 - cx * scale * dpr) % P) - P, oy = (Math.round((dpr * h) / 2 - cy * scale * dpr) % P) - P, key = [cx, cy, scale, pick, style, F.dark, reducedMotion()].join();
    if (s.key !== key || (t !== s.t && now - s.when >= FLOW.pace)) {
      s.key = key; s.when = now; s.t = t; s.px.fill(0);
      const small = F.dots?.k === k ? F.dots : (F.dots = { k, list: new Map(F.list.map((p) => [p, lay(p.c, scale / k)])) });
      each((p, X, Y, seen) => { const q = small.list.get(p); q.dark = p.dark; (pick === 'arrows' ? dotArrows : dotThreads)(s, q, t, ui / k, inks, (x, y) => seen(x * k, y * k), (X * dpr - ox) / P, (Y * dpr - oy) / P); });
      s.g.putImageData(s.im, 0, 0);
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
    g.drawImage(s.c, ox, oy, W * P, H * P);
  }
  g.restore();
}
