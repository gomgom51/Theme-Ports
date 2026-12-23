// Tuiles de la carte « Pixel HD » (choix du propriétaire, 2026-12-23 : « one step beyond fine pixel, still in the same style,
// but like HD ») : la carte « Pixel fin » redessinée deux fois plus fin. Mêmes milieux, mêmes couleurs, les mêmes dessins aux
// mêmes places ; mais sept tons par milieu au lieu de trois, treize pour la mer, des côtes qui ondulent, du sable au bord des
// mers chaudes, un relief éclairé du nord-ouest, et des dessins détaillés posés sur leur ombre. Un pixel de la carte vaut un
// pixel de l'écran à 2560 × 1440. Voir ui/maptiles.js.
import { off, frame, shapes, milieu, snowRow, dark, clamp01, HEX, FOREST, FARM, DESERT, SNOW } from './tilekit.js';
import { clamp } from '../sim/util.js';
import { PIXEL_LAND, PIXEL_SEA } from './tilepixel.js';

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const int = (c) => (255 << 24) | (Math.min(255, c[2]) << 16) | (Math.min(255, c[1]) << 8) | Math.min(255, c[0]); // [r, v, b] → pixel d'ImageData
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// Trame ordonnée 8 × 8 : assez fine pour qu'on voie un dégradé, pas un damier.
const TRAME = Float32Array.from({ length: 64 }, (_, i) => {
  let v = 0;
  for (let b = 0, x = i & 7, y = i >> 3; b < 3; b++) v = v * 4 + [0, 2, 3, 1][(((y >> b) & 1) << 1) | ((x >> b) & 1)];
  return (v + 0.5) / 64;
});

// Terre : les trois tons de « Pixel fin » (éclairé, plat, à l'ombre) et ceux d'entre eux, du plus clair au plus sombre.
const LAND = PIXEL_LAND.map((tones) => tones.map(HEX)), WARM = [255, 244, 200], COOL = [58, 88, 110];
const TONES = LAND.map(([a, b, c], k) => Int32Array.from((k === SNOW
  ? [a, a, mix(a, b, 0.6), b, mix(b, c, 0.6), mix(c, [168, 192, 214], 0.35), mix(c, [150, 178, 206], 0.7)]
  : [mix(a, WARM, 0.35), a, mix(a, b, 0.55), b, mix(b, c, 0.6), mix(c, dark(c, 0.86), 0.6), mix(dark(c, 0.78), COOL, 0.14)]).map(int)));
const SEA = PIXEL_SEA.map(HEX), SEAS = Int32Array.from({ length: 13 }, (_, i) => int(mix(SEA[Math.min(3, Math.floor(i / 3))], SEA[Math.min(4, Math.floor(i / 3) + 1)], (i % 3) / 3)));
const CUTS = [[1, 0], [0.66, 1.36], [0.5, 4], [0.34, 6.8], [0.2, 9.3], [0, 12.1]]; // profondeur (1 : haut-fond) → rang dans SEAS
const FOAM = int(HEX('#f2faf5')), NATIONAL = int(HEX('#b4e0e0')), SHALLOW = HEX('#b3e3dc'), SAND = [250, 236, 196];
const HD = {
  margin: 34, // marge de la tuile : le plus grand dessin d'à côté y tient, avec son ombre
  grid: [26, 20], // la place d'un dessin (deux fois celle de « Pixel fin »)
  peak: 120, high: 88, hilly: 44, // altitudes (niveaux de 25 m) : grand sommet, montagne, colline
  looks: 10, // dessins différents par sorte
};

// Tirage fixe pour (i, j) : le même d'une tuile à l'autre.
const draw = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 974634777) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Bruit posé sur le monde (−1 à 1) : les mêmes formes à tous les zooms, de plus en plus fines quand on s'approche.
// from : cases par degré de la première couche ; to : de la dernière ; gain : force de chacune sur la précédente.
function noise({ W, k, ox, oy }, from, to, gain, seed) {
  const out = new Float32Array(W * W), xf = new Float64Array(W);
  let amp = 1, sum = 0;
  for (let f = from, o = 0; f <= to && k / f >= 2.5; f *= 2, o++, amp *= gain) {
    const turn = Math.round(360 * f), step = f / k, i0 = Math.floor(ox * step), n = Math.floor((ox + W) * step) - i0 + 2;
    const cell = new Int32Array(n), ends = new Int32Array(n); // par case : son rang autour du monde, la colonne où elle finit
    for (let i = 0; i < n; i++) cell[i] = (((i0 + i) % turn) + turn) % turn;
    const row = (j) => { const l = new Float32Array(n); for (let i = 0; i < n; i++) l[i] = amp * (draw(cell[i], j, seed + o * 13) * 2 - 1); return l; };
    for (let x = 0; x < W; x++) { const u = (ox + x + 0.5) * step, i = Math.floor(u), t = u - i; ends[i - i0] = x + 1; xf[x] = t * t * (3 - 2 * t); }
    let at = null, a, b;
    for (let y = 0, p = 0; y < W; y++) {
      const v = (oy + y + 0.5) * step, j = Math.floor(v), t = v - j, s = t * t * (3 - 2 * t);
      if (j !== at) { a = at !== null && j === at + 1 ? b : row(j); b = row(j + 1); at = j; }
      for (let i = 0, x = 0; x < W; i++) {
        const l = a[i] + (b[i] - a[i]) * s, d = a[i + 1] + (b[i + 1] - a[i + 1]) * s - l, end = ends[i];
        for (; x < end; x++, p++) out[p] += l + d * xf[x];
      }
    }
    sum += amp;
  }
  if (sum) for (let p = 0; p < out.length; p++) out[p] /= sum;
  return out;
}

// ---------- Les dessins ----------
// Un dessin : w × h pixels (0 : rien), son pied (ax, ay), la demi-largeur de son ombre. Peint une fois, puis gardé.
const kept = new Map();
const keep = (key, make) => { let s = kept.get(key); if (!s) kept.set(key, (s = make())); return s; };
const dice = (seed) => () => draw(seed++, 91, 7);
function blank(w, h) {
  const px = new Int32Array(w * h);
  return { w, h, px, dot: (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c; } };
}
// Montagne : des arêtes tombent du sommet, chacune éclairée à gauche et sombre à droite ; une neige au bord déchiré.
function mountain(v, kind, white, big) {
  const r = dice(1000 + v * 97 + kind * 11), w = Math.round((big ? 26 : 20) + r() * 6), h = Math.round(w * (0.62 + r() * 0.14)), s = blank(w + 2, h + 2);
  const cx = Math.round(w * (0.42 + r() * 0.14)) + 1, [light, flat, shade] = LAND[kind];
  const rock = white ? [[250, 252, 254], [222, 232, 242], [160, 184, 210], [118, 142, 172]]
    : [mix(light, [240, 226, 196], 0.5), mix(flat, [186, 166, 134], 0.55), mix(dark(shade, 0.8), [122, 108, 104], 0.5), mix(dark(shade, 0.62), [88, 80, 90], 0.5)];
  const ink = white ? [88, 110, 142] : mix(dark(shade, 0.46), [58, 52, 58], 0.5);
  const side = r() < 0.65 ? (r() < 0.5 ? -1 : 1) : 0, x2 = cx + side * w * 0.27, h2 = h * (0.5 + r() * 0.16); // un second sommet, plus bas
  const top = new Array(w + 2).fill(0), zig = [0];
  for (let x = 1, jag = 0; x <= w; x++) {
    jag = jag * 0.55 + (r() - 0.5) * 1.5;
    const a = h * (1 - (Math.abs(x - cx) / (x < cx ? cx : w + 1 - cx)) ** 0.88), b = side ? h2 * (1 - Math.abs(x - x2) / (w * 0.25)) : 0;
    top[x] = Math.max(0, Math.round(Math.max(a, b) + (x === cx ? 0 : jag)));
  }
  for (let y = 1; y <= h; y++) zig.push(zig[y - 1] * 0.8 + (r() - 0.5) * 1.9);
  const [left, main, right] = [-0.62 + r() * 0.16, 0.02 + r() * 0.1, 0.56 + r() * 0.16], cap = h * (big ? 0.56 : 0.72);
  for (let x = 1; x <= w; x++) for (let y = 0; y < top[x]; y++) { // y : depuis le pied
    if (y < 1 && (x & 1)) continue; // le pied se fond dans le sol
    const down = h - y, u = (x - cx + zig[down] * 1.1) / Math.max(2, down * (w / h) * 0.5);
    let i = 0; // éclairé, demi-ton, ombre, ombre profonde
    if (u >= right) i = u - right < 0.12 ? 3 : 2;
    else if (u >= main) i = right - u < 0.1 ? 1 : u - main < 0.3 ? 3 : 2;
    else if (u >= left) i = u - left < 0.2 ? 2 : u - left < 0.34 ? 1 : 0;
    if (y < h * 0.24 && i === 0 && ((x + down) & 1)) i = 1;
    let c = rock[i];
    if (!white && (big || h > 15) && y > cap + Math.sin(x * 1.9 + v) * 1.7) c = [[255, 255, 255], [255, 255, 255], [206, 220, 234], [168, 188, 210]][i];
    if (y >= top[x] - 1) c = u >= main ? ink : mix(ink, rock[1], white ? 0.12 : 0.22);
    s.dot(x, h - y, int(c));
  }
  return { ...s, ax: cx, ay: h, shadow: w / 2 };
}
function hill(v, kind, white) {
  const r = dice(3000 + v * 31 + kind), w = 14 + Math.round(r() * 6), h = 5 + Math.round(r() * 2.4), s = blank(w + 2, h + 2), [light, flat, shade] = LAND[white ? SNOW : kind], ink = white ? [160, 184, 204] : dark(shade, 0.68);
  for (let x = 0; x <= w; x++) {
    const u = (x / w) * 2 - 1, top = Math.round(h * (1 - u * u) ** 0.7);
    for (let y = x & 1; y < top; y++) {
      const l = u + (1 - y / h) * 0.25;
      s.dot(x + 1, h - y, int(y === top - 1 ? (u < 0.05 ? mix(ink, shade, 0.35) : ink) : l < -0.1 ? mix(light, WARM, white ? 0 : 0.25) : l < 0.35 ? flat : l < 0.62 ? shade : dark(shade, 0.88)));
    }
  }
  return { ...s, ax: w >> 1, ay: h, shadow: w / 2 };
}
// Feuillages, du plus clair au plus sombre ; sous la neige, blancs du côté de la lumière.
const LEAFY = [[151, 201, 116], [118, 178, 92], [92, 153, 77], [70, 126, 64], [50, 98, 55]], NEEDLES = [[120, 176, 112], [84, 146, 90], [62, 120, 78], [46, 97, 68], [34, 74, 56]], DRY = [[190, 196, 112], [160, 172, 92], [130, 146, 78], [104, 120, 66], [78, 94, 54]];
const leaves = (list, white) => (white ? list.map((c, i) => mix(c, [244, 249, 252], [0.97, 0.93, 0.74, 0.46, 0.26][i])) : list).map(int);
function pine(v, white) {
  const h = Math.round((12 + dice(5000 + v * 17)() * 3) * 0.86), w = Math.round(h * 0.62) | 1, s = blank(w + 2, h + 3), cx = (w >> 1) + 1, C = leaves(NEEDLES, white), trunk = int([98, 72, 50]);
  for (let y = 0; y < h; y++) { // trois étages de branches
    const tier = ((y / h) * 3) % 1, half = Math.max(0.4, (0.22 + (y / h) * 0.6 + tier * 0.24) * (w / 2)), edge = Math.floor(half);
    for (let x = -edge; x <= edge; x++) {
      const u = x / (half + 0.01);
      let i = u < -0.35 ? 1 : u < 0.1 ? 2 : 3;
      if (u < -0.1 && tier < 0.4) i = 0;
      if (tier > 0.78 && y < h - 2) i = Math.min(4, i + 1);
      if (Math.abs(x) === edge && u > 0) i = 4;
      if (Math.abs(x) === edge && u < 0 && tier > 0.5) i = 3;
      if ((x * 3 + y * 5 + v) % 7 === 0) i = Math.min(4, i + 1);
      s.dot(cx + x, y + 1, C[i]);
    }
  }
  s.dot(cx, h + 1, trunk); if (h > 11) s.dot(cx, h + 2, trunk);
  return { ...s, ax: cx, ay: h + 2, shadow: w * 0.42 };
}
function broadleaf(v, white) {
  const r = dice(7000 + v * 23), R = 4.4 + r() * 1.2, w = Math.ceil(R * 2 + 3), h = Math.ceil(R * 1.8 + 4), s = blank(w, h + 2), cx = w / 2, cy = R + 1, C = leaves(LEAFY, white), trunk = int([104, 78, 52]), foot = Math.round(cy + R * 0.82);
  const lobes = [[0, 0, R], [-R * 0.42, R * 0.28, R * 0.68], [R * 0.46, R * 0.22, R * 0.66], [r() * 2 - 1, -R * 0.3, R * 0.72]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // des boules de feuilles, éclairées d'en haut à gauche
    let best = 0, light = 0;
    for (const [lx, ly, lr] of lobes) { const a = (x + 0.5 - cx - lx) / lr, b = (y + 0.5 - cy - ly) / (lr * 0.88), z = 1 - a * a - b * b; if (z > best) { best = z; light = -(a * 0.62 + b * 0.78); } }
    if (!best) continue;
    const t = light + (draw(x, y, v) - 0.5) * 0.34;
    s.dot(x, y, C[best < 0.14 && light < 0.2 ? 4 : t > 0.52 ? 0 : t > 0.12 ? 1 : t > -0.28 ? 2 : t > -0.66 ? 3 : 4]);
  }
  for (let y = foot; y < foot + 3; y++) s.dot(cx, y, trunk);
  return { ...s, ax: Math.floor(cx), ay: foot + 2, shadow: R * 0.8 };
}
function acacia(v) {
  const w = 12 + Math.round(dice(8000 + v * 29)() * 4), s = blank(w + 2, 11), cx = (w >> 1) + 1, trunk = int([112, 84, 56]), C = leaves(DRY, false);
  for (let y = 5; y <= 10; y++) s.dot(cx + (y < 7 ? -1 : 0), y, trunk);
  s.dot(cx + 2, 5, trunk); s.dot(cx + 1, 6, trunk);
  for (let y = 0; y < 5; y++) {
    const half = (w / 2) * Math.sqrt(1 - ((y - 2.6) / 2.9) ** 2);
    for (let x = -Math.floor(half); x <= half; x++) s.dot(cx + x, y, C[Math.min(4, (y < 1 ? 0 : y < 3 ? (x / half < 0.3 ? 1 : 2) : y < 4 ? 3 : 4) + (draw(x, y, v) < 0.2 ? 1 : 0))]);
  }
  return { ...s, ax: cx, ay: 10, shadow: w * 0.42 };
}
function palm(v) {
  const s = blank(15, 15), C = leaves(LEAFY, false), trunk = [[104, 78, 52], [132, 100, 64]].map(int), lean = dice(8500 + v)() < 0.5 ? -1 : 1, tx = 7 + Math.round(lean * 1.6);
  for (let y = 5; y < 14; y++) s.dot(7 + Math.round(((14 - y) / 9) * lean * 1.6), y, trunk[y % 2]);
  for (const [dx, dy] of [[-1, -0.35], [-0.8, 0.4], [1, -0.35], [0.8, 0.4], [-0.45, -1], [0.45, -1]]) for (let i = 0; i < 6; i++) { // les palmes
    const x = Math.round(tx + dx * i), y = Math.round(5 + dy * i * 0.75 + i * i * 0.11);
    s.dot(x, y, dx < 0 ? C[i > 3 ? 2 : 1] : C[i > 2 ? 4 : 2]); if (i > 1 && i < 5) s.dot(x, y + 1, C[4]);
  }
  return { ...s, ax: 7, ay: 13, shadow: 4 };
}
// Dune : une crête courbée comme un arc, claire du côté du vent, l'ombre derrière elle.
function dune(v, kind, white) {
  const r = dice(9000 + v * 19), w = 20 + Math.round(r() * 12), h = 7, s = blank(w + 2, h + 2), [light, , shade] = LAND[white ? SNOW : kind], at = 0.3 + r() * 0.35;
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1), up = u < at ? Math.sin((u / at) * 1.57) : Math.cos(((u - at) / (1 - at)) * 1.57), y = h - Math.round(up * (h - 2)), fall = Math.round(up * 3.4 * Math.min(1, u * 2.2));
    s.dot(x, y - 1, int(mix(light, [255, 250, 226], 0.6)));
    for (let i = 0; i < fall; i++) if (i < fall - 1 || (x & 1)) s.dot(x + (i >> 1), y + i, int(i < 1 ? dark(shade, 0.93) : shade));
    if (fall < 1) s.dot(x, y, int(shade));
  }
  return { ...s, ax: w >> 1, ay: h, shadow: 0 };
}
// Le dessin d'une place (ou rien), comme sur « Pixel fin » : d'après l'altitude, le milieu, la latitude et des tirages.
function drawingFor(alt, kind, white, lat, r, which, look) {
  if (kind === SNOW) return null;
  const tree = (dry) => (lat > 47 || (white && lat > 30) ? keep(`p${look}${white}`, () => pine(look, white)) : dry ? keep(`a${look}`, () => acacia(look))
    : lat < 17 && which < 0.3 ? keep(`q${look}`, () => palm(look)) : keep(`l${look}${white}`, () => broadleaf(look, white)));
  if (alt > HD.high && r < 0.62) return keep(`m${look}${kind}${white}${alt > HD.peak}`, () => mountain(look, kind, white, alt > HD.peak));
  if (alt > HD.hilly && r < 0.34) return keep(`h${look}${kind}${white}`, () => hill(look, kind, white));
  if (kind === FOREST && r < 0.62) return tree(false);
  if (kind === DESERT && r < 0.22) return keep(`d${look}${white}`, () => dune(look, kind, white));
  if (kind === FARM && r < 0.07) return tree(lat < 20 && which > 0.6);
  return kind === 2 && r < 0.06 ? tree(lat < 32) : null; // 2 : herbes sèches et maquis
}

// ---------- La tuile ----------
const lit = (c, k) => (255 << 24) | ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k); // un pixel assombri
const blend = (c, to, f) => { const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255; return (255 << 24) | ((b + (to[2] - b) * f) << 16) | ((g + (to[1] - g) * f) << 8) | (r + (to[0] - r) * f); };
const seaRank = (v) => { let i = 1; while (v < CUTS[i][0]) i++; const [a, ra] = CUTS[i - 1], [b, rb] = CUTS[i]; return ra + ((a - v) / (a - b)) * (rb - ra); };
// Distance aux points déjà à zéro, en demi-pixels (jusqu'à 60) : deux passes.
function spread(d, W) {
  for (let y = 1; y < W; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) { const v = Math.min(d[i - 1] + 2, d[i - W] + 2, d[i - W - 1] + 3, d[i - W + 1] + 3); if (v < d[i]) d[i] = v; }
  for (let y = W - 2; y >= 0; y--) for (let x = W - 2, i = y * W + x; x > 0; x--, i--) { const v = Math.min(d[i + 1] + 2, d[i + W] + 2, d[i + W + 1] + 3, d[i + W - 1] + 3); if (v < d[i]) d[i] = v; }
}

export function hdTile({ kL, P, S, tx, ty, detailed, mo }, tex) {
  const M = HD.margin, n = S / P, F = frame(kL / P, n, tx, ty, M), { W, k, ox, oy } = F, size = W * W, sh = shapes(detailed), near = (M + 1) / k;
  const [t, tg] = off(n, n), img = tg.createImageData(n, n), q = new Int32Array(img.data.buffer);
  const depth = F.grab(tex.depth), wide = noise(F, 0.5, 16, 0.62, 11), trame = (x, y) => TRAME[(((oy + y) & 7) << 3) | ((ox + x) & 7)];
  // Relire une toile coûte cher (surtout dans Firefox) : une seule fois pour les eaux nationales (blanches, leur limite en bleu
  // sombre, toujours très transparentes), la terre par-dessus en rouge, et ses frontières ajoutées en bleu.
  const mask = F.read((g) => {
    F.put(g, tex.waters);
    g.fillStyle = '#f00'; g.fill(F.path(sh.rings, near, true));
    g.globalCompositeOperation = 'lighter'; g.lineWidth = 1.3; g.strokeStyle = '#00f'; g.stroke(F.path(sh.borders, near, false));
  }).data;
  const isLand = (o) => mask[o + 3] > 127 && mask[o] > 127 && mask[o + 1] < 60, isLimit = (o) => mask[o + 3] > 30 && mask[o] < 128 && mask[o + 1] > 20;
  let some = false;
  for (let o = 0; o < mask.length && !some; o += 4) some = isLand(o);
  const land = new Uint8Array(size), toLand = new Uint8Array(size).fill(60), fine = some ? noise(F, 1, 16, 0.6, 47) : wide;
  // En pleine mer, rien d'autre à calculer.
  if (some) {
    const amp = 2.2 * Math.min(2.4, k * 0.055); // la côte ondule d'un pixel ou deux : aucun bord droit quand on s'approche
    for (let y = 0, i = 0; y < W; y++) for (let x = 0; x < W; x++, i++) {
      const X = clamp(Math.trunc(x + wide[i] * amp), 0, W - 1), Y = clamp(Math.trunc(y + fine[i] * amp), 0, W - 1);
      if (isLand((Y * W + X) * 4)) { land[i] = 1; toLand[i] = 0; }
    }
  }
  const mainland = some ? paintLand() : null;
  if (some) spread(toLand, W);
  for (let y = 0, p = 0; y < n; y++) for (let x = 0, i = (y + M) * W + M; x < n; x++, i++, p++) {
    if (land[i]) continue;
    const o = i * 4, e = toLand[i], th = trame(x + M, y + M);
    if (e <= 3) { q[p] = FOAM; continue; }
    let c = SEAS[clamp(Math.round(seaRank(clamp01((depth[o + 3] ? depth[o] / 255 : 0) + wide[i] * 0.05)) + (th - 0.5) * 1.1), 0, 12)];
    if (e > 10 && isLimit(o) && ((ox + x + oy + y) >> 1) % 3 === 0) c = NATIONAL; // limite des eaux nationales, en pointillé
    const reach = 22 + fine[i] * 10;
    if (e < reach) { const v = ((reach - e) / 18) * 0.9 + (th - 0.5) * 0.12; c = blend(c, SHALLOW, v > 0.5 ? 0.85 : v > 0.2 ? 0.45 : 0.12); } // le haut-fond
    q[p] = c;
  }
  mainland?.();
  tg.putImageData(img, 0, 0);
  return t;

  // Le sol, puis (la fonction rendue) les dessins, par-dessus la mer : leurs ombres débordent sur elle sans la teinter.
  function paintLand() {
    const mil = F.grab(tex.milieux), rel = F.grab(tex.relief), alt = F.grab(tex.alt), ridges = noise(F, 1.5, 24, 0.56, 83), toSea = new Uint8Array(size);
    for (let i = 0; i < size; i++) toSea[i] = land[i] * 60;
    spread(toSea, W);
    const D = clamp(Math.round(k * 0.35), 2, M >> 1), alti = (i) => alt[i * 4]; // dénivelé autour d'un point, à 0,35° près
    const kindAt = (i, lat) => { const o = i * 4; return milieu(mil[o] + wide[i] * 26, mil[o + 1] + fine[i] * 22, mil[o + 2] > 70 ? mil[o + 2] + fine[i] * 60 : 0, lat); };
    const whiteAt = (i, kind, snow, lon, th) => { if (kind === SNOW) return 1; const v = snow(lon, alti(i) + fine[i] * 16, mil[i * 4 + 1]); return v > 0.03 && v > 0.34 + wide[i] * 0.5 + (th - 0.5) * 0.22 ? 1 : 0; };
    for (let y = 0, p = 0; y < n; y++) {
      const lat = -(oy + y + M) / k, warm = Math.abs(lat) < 52, snow = snowRow(lat, mo);
      for (let x = 0, i = (y + M) * W + M; x < n; x++, i++, p++) {
        if (!land[i]) continue;
        const o = i * 4, th = trame(x + M, y + M), kind = kindAt(i, lat), white = whiteAt(i, kind, snow, (ox + x + M) / k, th), e = toSea[i];
        // Lumière du nord-ouest : le relief du satellite, puis des arêtes de plus en plus fines là où le terrain est accidenté.
        const steep = Math.abs(alti(i - D) - alti(i + D)) + Math.abs(alti(i - D * W) - alti(i + D * W)), rough = smooth(5, 45, steep) * (0.4 + 0.6 * smooth(10, 60, alti(i)));
        const light = 0.5 + (rel[o] / 255 - 0.5) * 0.85 * (0.55 + 0.45 * rough) + (Math.abs(ridges[i - 2 * W - 2]) - Math.abs(ridges[i + 2 * W + 2])) * 1.3 * (0.05 + rough) + wide[i] * 0.13;
        let c = TONES[white ? SNOW : kind][clamp(Math.round((1 - clamp(light, 0.02, 0.98)) * 6 + (th - 0.5) * 0.7), 0, 6)];
        if (warm && !white && e > 2 && e < 9 && fine[i] > -0.28 && th > (e - 3) / 7) c = blend(c, SAND, 0.72); // la plage
        if (e <= 2) c = lit(c, white ? 0.66 : 0.6); // trait de côte
        else if (mask[o + 2] > 110 && ((ox + x + oy + y) & 7) < 5) c = lit(c, white ? 0.76 : 0.7);
        q[p] = c;
      }
    }
    // Les dessins, un par place d'une grille du monde, du nord au sud (le plus au sud passe devant), jamais à cheval sur l'eau.
    const [GX, GY] = HD.grid, list = [];
    for (let j = Math.floor(oy / GY) - 1; j * GY < oy + W + GY; j++) for (let i = Math.floor(ox / GX) - 1; i * GX < ox + W + GX; i++) {
      const wx = Math.round((i + (draw(i, j, 1) - 0.5) * 0.55 + (j & 1) * 0.5) * GX), wy = Math.round((j + (draw(i, j, 2) - 0.5) * 0.55) * GY), x = wx - ox, y = wy - oy, at = y * W + x;
      if (x < 1 || y < 1 || x >= W - 1 || y >= W - 1 || !land[at]) continue;
      const lat = -wy / k, kind = kindAt(at, lat), white = whiteAt(at, kind, snowRow(lat, mo), wx / k, trame(x, y));
      const s = drawingFor(alti(at), kind, white, Math.abs(lat) + wide[at] * 7, draw(i, j, 3), draw(i, j, 5), Math.floor(draw(i, j, 4) * HD.looks));
      if (s && dry(s, x - s.ax, y - s.ay)) list.push({ s, x: x - s.ax, y: y - s.ay, wy, wx });
    }
    return () => {
      const shade = new Uint8Array(n * n);
      for (const { s, x, y } of list) if (s.shadow) { // une ombre ovale, vers le sud-est
        const cx = x + s.ax + s.shadow * 0.55 - M, cy = y + s.ay - 0.5 - M, rx = s.shadow * 1.15, ry = Math.max(1.6, s.shadow * 0.34);
        for (let Y = Math.max(0, Math.ceil(cy - ry)); Y <= Math.min(n - 1, cy + ry); Y++) for (let X = Math.max(0, Math.ceil(cx - rx)); X <= Math.min(n - 1, cx + rx); X++) {
          const p = Y * n + X;
          if (shade[p] || !land[(Y + M) * W + X + M] || ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 > 1) continue;
          shade[p] = 1; q[p] = lit(q[p], (q[p] & 255) > 215 && ((q[p] >> 16) & 255) > 225 ? 0.9 : 0.82); // plus légère sur la neige
        }
      }
      list.sort((a, b) => a.wy - b.wy || a.wx - b.wx);
      for (const { s, x, y } of list) for (let j = Math.max(0, M - y); j < s.h && y + j < M + n; j++) for (let i = Math.max(0, M - x); i < s.w && x + i < M + n; i++) {
        const c = s.px[j * s.w + i];
        if (c) q[(y + j - M) * n + x + i - M] = c;
      }
    };
  }
  function dry(s, x0, y0) {
    for (let y = 0; y < s.h; y += 2) for (let x = 0; x < s.w; x += 2) {
      const X = x0 + x, Y = y0 + y;
      if (s.px[y * s.w + x] && X >= 0 && Y >= 0 && X < W && Y < W && !land[Y * W + X]) return false;
    }
    return true;
  }
}
