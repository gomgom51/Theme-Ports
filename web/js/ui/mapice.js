// Glaces de la carte (choix du propriétaire, 2026-12-22 : la « banquise brisée », sans trait bleu). La banquise
// saisonnière (passage du Nord-Est, mer autour des ports saisonniers pris) est faite de plaques : serrées et couvertes de
// neige au cœur, écartées au bord, puis quelques plaques à la dérive au large. Chaque plaque a son épaisseur et son
// ombre : la zone fermée se voit d'elle-même, même à côté de la neige des cartes à saisons. Les plaques sont accrochées
// au monde (un pavage de Voronoï tiré de leur rang : les mêmes à chaque dessin, sans couture à l'antiméridien) ; leur
// taille suit le zoom par paliers. Les cartes en pixels reçoivent les mêmes plaques en pixels de la carte, en cinq
// couleurs. Le dessin est gardé dans un calque un peu plus grand que l'écran : la carte le fait glisser et l'étire
// pendant un zoom, et ne le refait qu'une fois le zoom posé. La simulation ne lit jamais ce dessin.
import { mapStyle, pixelStyle, pixelSize } from './mapstyle.js';
import { mapSize } from './mapships.js';
import { GRID } from '../data/world.js';
import { Rng } from '../sim/util.js';

const ICE_PAINT = {
  shore: 6, // passes d'extension de la glace sous les cellules de côte (la côte dessinée la découpe ensuite)
  floe: 19, floePixel: 27, // largeur d'une plaque, en px à 1920 × 1080 (à un demi-palier de zoom près) ; cartes en pixels
  loose: 60, // jusqu'où dérivent les plaques détachées, en px à 1920 × 1080
  thick: 2.2, // épaisseur visible d'une plaque, en px
  snow: 34, // la neige couvre les plaques à partir de cette distance du bord, en px
  margin: 0.25, // le calque dépasse de l'écran de cette part de sa largeur (et de sa hauteur), de chaque côté
  settle: 150, // millisecondes sans changer de zoom avant de refaire le calque
  tile: 280, // côté d'un motif de texture à l'écran, en px à 1920 × 1080 (entre une et deux fois, selon le zoom)
  texels: 512, // côté du motif calculé (× densité de pixels de l'écran)
  pixelTexels: 112, // côté du motif de la carte pixel, en pixels de la carte
  fade: 8, // pas du fondu entre deux paliers de zoom de la texture
};

// Couleurs de la banquise (r, g, b). La carte pixel n'en garde que cinq (PIXEL_INK), sans dégradé.
const INK = { snow: [251, 253, 254], drift: [218, 231, 240], light: [255, 255, 255], shade: [196, 216, 228], ridge: [158, 190, 210] };
const FLOE = { milk: 'rgba(234,247,251,0.22)', under: '#bcd6e4', shade: 'rgba(28,84,116,0.28)', side: '#7fb4cf', top: ['#fdfeff', '#f9fcfd', '#f5f9fc', '#f0f6fa'] };
const PIXEL_INK = [[255, 255, 255], [238, 245, 249], [212, 228, 238], [158, 190, 210], [96, 138, 166]];

// ---------- Les cellules prises, un peu agrandies sous la côte, et la distance au bord ----------
// ice : une valeur par cellule de la grille (1 = prise). shore : la terre qui borde la glace (Map.iceShore). Renvoie
// { cells, row0, rows, edge } : la glace tient dans les lignes row0 à row0 + rows ; edge(lon, y) est la distance au bord de
// la mer libre, en degrés (y = −latitude) : positive dans la glace, négative au large.
export function iceSheet(ice, shore) {
  const W = GRID.w, H = GRID.h, R = 360 / W, cells = Uint8Array.from(ice);
  // La terre du routage déborde un peu la terre dessinée : la glace gagne les cellules de côte qui ne touchent
  // aucune mer libre (sinon une bande de mer resterait bleue le long du rivage ; la côte dessinée coupe le reste).
  for (let pass = 0; pass < ICE_PAINT.shore; pass++) {
    const add = [];
    for (let i = 0; i < W * H; i++) {
      if (cells[i] || !shore[i]) continue;
      const r = (i / W) | 0, col = i % W;
      let near = false, open = false;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr; if (rr < 0 || rr >= H || (!dr && !dc)) continue;
        const n = rr * W + (col + dc + W) % W;
        if (cells[n]) { if (!dr || !dc) near = true; } else if (!shore[n]) open = true;
      }
      if (near && !open) add.push(i);
    }
    for (const i of add) cells[i] = 1;
  }
  let r0 = H, r1 = -1;
  for (let i = 0; i < W * H; i++) if (cells[i]) { const r = (i / W) | 0; r0 = Math.min(r0, r); r1 = Math.max(r1, r); }
  if (r1 < 0) return null;
  // Deux distances, en cellules, sur la bande de la glace et ses abords : jusqu'à la mer libre (la terre qui borde la
  // glace n'en est pas : la banquise reste épaisse contre une côte) et jusqu'à la glace.
  const PAD = 24, t0 = Math.max(0, r0 - PAD), rows = Math.min(H - 1, r1 + PAD) - t0 + 1, n = W * rows;
  const toSea = new Float32Array(n), toIce = new Float32Array(n);
  for (let i = 0; i < n; i++) { const c = t0 * W + i; toSea[i] = cells[c] || shore[c] ? 99 : 0; toIce[i] = cells[c] ? 0 : 99; }
  const spread = (d) => {
    const get = (r, c) => (r < 0 || r >= rows ? 99 : d[r * W + (c + W) % W]);
    const step = (r, c, s) => { d[r * W + c] = Math.min(d[r * W + c], get(r, c - s) + 1, get(r - s, c) + 1, get(r - s, c - 1) + 1.41, get(r - s, c + 1) + 1.41); };
    for (let pass = 0; pass < 2; pass++) { // deux fois : la distance passe l'antiméridien
      for (let r = 0; r < rows; r++) for (let c = 0; c < W; c++) step(r, c, 1);
      for (let r = rows - 1; r >= 0; r--) for (let c = W - 1; c >= 0; c--) step(r, c, -1);
    }
  };
  spread(toSea); spread(toIce);
  const f = Float32Array.from(toSea, (sea, i) => {
    const c = t0 * W + i;
    if (cells[c]) return (sea - 0.5) * R;
    return (shore[c] && toIce[i] < 2.2 ? Math.min(sea - 0.5, 1.5) : 0.5 - toIce[i]) * R; // la glace passe sous la côte dessinée
  });
  const val = (r, c) => f[Math.max(0, Math.min(rows - 1, r)) * W + ((c % W) + W) % W];
  const edge = (lon, y) => {
    const x = (lon + 180) / R - 0.5, v = (y + 90) / R - 0.5 - t0, i = Math.floor(x), j = Math.floor(v), tx = x - i, ty = v - j;
    return (val(j, i) * (1 - tx) + val(j, i + 1) * tx) * (1 - ty) + (val(j + 1, i) * (1 - tx) + val(j + 1, i + 1) * tx) * ty;
  };
  return { cells, row0: r0, rows: r1 - r0 + 1, edge };
}

// Bruit lissé qui se répète sur un motif de côté N : des grilles de valeurs (n × n, période N), interpolées en
// douceur et additionnées (octaves [n, poids]).
function tiledNoise(rng, N, octaves) {
  const oct = octaves.map(([n, w]) => [n, Float32Array.from({ length: n * n }, () => rng.next()), w]);
  return (x, y) => {
    let v = 0;
    for (const [n, g, w] of oct) {
      const fx = (x / N) * n, fy = (y / N) * n, i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), at = (a, b) => g[(((b % n) + n) % n) * n + ((a % n) + n) % n];
      v += w * ((at(i, j) * (1 - sx) + at(i + 1, j) * sx) * (1 - sy) + (at(i, j + 1) * (1 - sx) + at(i + 1, j + 1) * sx) * sy);
    }
    return v;
  };
}

// ---------- Texture (un motif qui se répète sans couture) ----------
const tiles = {};
function tileFor(pix, dpr) {
  const key = pix ? 'pixel' : dpr;
  return (tiles[key] ||= snowTile(pix ? ICE_PAINT.pixelTexels : Math.round(ICE_PAINT.texels * dpr), pix ? 1 : dpr, pix));
}
// Le motif et le même deux fois plus petit (2 × 2 dans la même place), fondus à t (ICE_PAINT.fade pas) : les deux paliers de
// zoom en un seul aplat. Gardés une fois faits.
const blends = {};
function blendFor(dpr, t) {
  const step = Math.round(t * ICE_PAINT.fade), key = `${dpr}|${step}`, base = tileFor(false, dpr);
  if (!step) return base;
  if (!blends[key]) {
    const N = base.width, c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    g.drawImage(base, 0, 0);
    g.globalAlpha = step / ICE_PAINT.fade; g.imageSmoothingQuality = 'high';
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.drawImage(base, (x * N) / 2, (y * N) / 2, N / 2, N / 2);
    blends[key] = c;
  }
  return blends[key];
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// Couleur la plus proche parmi les cinq de la carte pixel (par la clarté : la banquise va du blanc au bleu des ombres).
const lum = (c) => c[0] * 0.3 + c[1] * 0.5 + c[2] * 0.2;
const PIXEL_LUM = PIXEL_INK.map(lum);
function toPixelInk(c) {
  const l = lum(c);
  let best = 0;
  for (let i = 1; i < PIXEL_INK.length; i++) if (Math.abs(PIXEL_LUM[i] - l) < Math.abs(PIXEL_LUM[best] - l)) best = i;
  return PIXEL_INK[best];
}
function put(img, N, x, y, c, pix) {
  const o = (y * N + x) * 4, k = pix ? toPixelInk(c) : c;
  img.data[o] = k[0]; img.data[o + 1] = k[1]; img.data[o + 2] = k[2]; img.data[o + 3] = 255;
}
function canvasOf(N, img) {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  c.getContext('2d').putImageData(img, 0, 0);
  return c;
}

// La neige tassée par le vent (congères bleu pâle, grain fin) et des crêtes de pression : des
// rangées de petits blocs en pointe, face éclairée au nord-ouest, face ombrée au sud-est (rien qui ressemble aux
// vagues de la mer).
function snowTile(N, u, pix) {
  const rng = new Rng(4127), noise = tiledNoise(rng, N, [[4, 0.55], [9, 0.3], [19, 0.15]]);
  const img = new ImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const drift = clamp01((noise(x, y) - 0.52) / 0.22);
    let c = mix(INK.snow, INK.drift, drift * 0.85);
    if (!pix) { const gr = (rng.next() - 0.5) * 5; c = [c[0] + gr, c[1] + gr, c[2] + gr]; }
    put(img, N, x, y, c, pix);
  }
  // Crêtes : rangées de 3 à 6 blocs le long d'une ligne un peu courbe.
  const ridges = [], count = pix ? 8 : 11;
  for (let r = 0; r < count; r++) {
    const ang = (rng.next() - 0.5) * 1.1, bend = (rng.next() - 0.5) * 0.5, n = 3 + rng.int(0, 3), blocks = [];
    let x = rng.next() * N, y = rng.next() * N, t = ang;
    for (let k = 0; k < n; k++) {
      const s = (pix ? 1 : u) * (0.75 + 0.5 * rng.next());
      blocks.push({ x, y, w: (pix ? 4 : 8.5) * s, h: (pix ? 3 : 6) * s });
      const step = (pix ? 4 : 7.5) * s;
      x += Math.cos(t) * step; y += Math.sin(t) * step; t += bend;
    }
    ridges.push(blocks);
  }
  if (pix) {
    // En pixels : un petit bloc de 4 × 3, pointe et flanc gauche blancs, flanc droit ombré.
    const dot = (x, y, c) => put(img, N, ((Math.round(x) % N) + N) % N, ((Math.round(y) % N) + N) % N, c, true);
    for (const blocks of ridges) for (const { x, y } of blocks) {
      dot(x, y - 2, INK.light); dot(x - 1, y - 1, INK.light); dot(x, y - 1, INK.shade);
      dot(x - 2, y, INK.light); dot(x - 1, y, INK.shade); dot(x, y, INK.ridge); dot(x + 1, y, INK.ridge);
    }
    return canvasOf(N, img);
  }
  const c = canvasOf(N, img), g = c.getContext('2d');
  for (const blocks of ridges) for (const { x, y, w, h } of blocks) for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
    const X = x + ox, Y = y + oy;
    g.fillStyle = 'rgba(140,176,200,0.4)'; // ombre portée au pied du bloc
    g.beginPath(); g.ellipse(X + w * 0.2, Y + 0.8 * u, w * 0.62, 1.6 * u, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; // face éclairée
    g.beginPath(); g.moveTo(X - w / 2, Y); g.lineTo(X - w * 0.08, Y - h); g.lineTo(X + w * 0.05, Y); g.closePath(); g.fill();
    g.fillStyle = 'rgb(150,186,208)'; // face ombrée
    g.beginPath(); g.moveTo(X - w * 0.08, Y - h); g.lineTo(X + w / 2, Y); g.lineTo(X + w * 0.05, Y); g.closePath(); g.fill();
  }
  return c;
}

// ---------- Plaques ----------
// Tirage fixe pour la plaque (i, j) : la même à chaque dessin.
function draw3(i, j, k) {
  let v = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647)) | 0;
  v = Math.imul(v ^ (v >>> 13), 1274126177);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}
// Les plaques de la boîte [x0, x1] × [y0, y1] (degrés, y = −latitude), px d'écran de large environ. e : distance au
// bord en px à 1920 × 1080. Un nombre entier de plaques par tour du monde : le pavage se referme à l'antiméridien.
function floes(sheet, [x0, x1, y0, y1], pxPerDeg, px) {
  const n = Math.round(2 ** (Math.round(Math.log2((360 * pxPerDeg) / px) * 2) / 2)), S = 360 / n, out = [];
  const seed = (i, j) => { const m = ((i % n) + n) % n; return [(i + 0.5 + (draw3(m, j, 1) - 0.5) * 0.86) * S, (j + 0.5 + (draw3(m, j, 2) - 0.5) * 0.86) * S]; };
  for (let j = Math.floor(y0 / S); j <= y1 / S; j++) for (let i = Math.floor(x0 / S); i <= x1 / S; i++) {
    const [x, y] = seed(i, j), e = sheet.edge(x, y) * pxPerDeg;
    if (e < -ICE_PAINT.loose) continue;
    let P = [[x - S * 1.4, y - S * 1.4], [x + S * 1.4, y - S * 1.4], [x + S * 1.4, y + S * 1.4], [x - S * 1.4, y + S * 1.4]];
    let far = S * 2; // le sommet le plus loin : une voisine deux fois plus loin ne coupe plus rien
    for (const [a, b] of AROUND) {
      const [qx, qy] = seed(i + a, j + b), nx = qx - x, ny = qy - y;
      if (nx * nx + ny * ny > 4 * far * far) continue;
      const mx = (qx + x) / 2, my = (qy + y) / 2, cut = [];
      far = 0;
      for (let k = 0; k < P.length; k++) {
        const A = P[k], B = P[(k + 1) % P.length], da = (A[0] - mx) * nx + (A[1] - my) * ny, db = (B[0] - mx) * nx + (B[1] - my) * ny;
        if (da <= 0) cut.push(A);
        if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); cut.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); }
      }
      P = cut;
      for (const [vx, vy] of P) far = Math.max(far, Math.hypot(vx - x, vy - y));
      if (P.length < 3) break;
    }
    const m = ((i % n) + n) % n;
    if (P.length > 2) out.push({ P, x, y, e, tint: draw3(m, j, 3), luck: draw3(m, j, 4) });
  }
  return out;
}
const AROUND = [];
for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (a || b) AROUND.push([a, b]);
AROUND.sort((p, q) => Math.hypot(...p) - Math.hypot(...q)); // les plus proches d'abord : la plaque se taille vite

// ---------- Dessin ----------
// Peint le calque : lw × lh pixels (de l'écran, ou de la carte pixel), son coin à (ox, oy) pixels du point (0°, 0°).
function paintLayer(map, c, sheet, { a, ox, oy, lw, lh, u, pix, cutLand }) {
  if (c.width !== lw || c.height !== lh) { c.width = lw; c.height = lh; }
  const g = c.getContext('2d', { willReadFrequently: pix });
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.clearRect(0, 0, lw, lh);
  const perDeg = a / u, pad = 3 / perDeg; // px à 1920 × 1080 par degré
  const all = floes(sheet, [ox / a - pad, (ox + lw) / a + pad, oy / a - pad, (oy + lh) / a + pad], perDeg, pix ? ICE_PAINT.floePixel : ICE_PAINT.floe);
  // Une plaque ajoutée au chemin : gap = retrait du bord, (dx, dy) = décalage, size = taille (les plaques détachées sont plus petites).
  const add = (f, gap, dx, dy, size) => {
    f.P.forEach(([vx, vy], n) => {
      const px = (vx - f.x) * size * a, py = (vy - f.y) * size * a, m = Math.max(0.2, 1 - gap / Math.max(1, Math.hypot(px, py)));
      const X = f.x * a - ox + px * m + dx, Y = f.y * a - oy + py * m + dy;
      if (n) g.lineTo(X, Y); else g.moveTo(X, Y);
    });
    g.closePath();
  };
  const fill = (color, list, each) => { g.fillStyle = color; g.beginPath(); for (const f of list) each(f); g.fill(); };
  const plates = [];
  for (const f of all) {
    if (f.e >= 0) plates.push({ ...f, size: 1, gap: (0.55 + 2.1 * Math.max(0, 1 - f.e / 46) ** 1.4) * u });
    else { const p = Math.exp(f.e / 20); if (f.luck < p * 1.05) plates.push({ ...f, size: 0.36 + 0.5 * p, gap: 1.2 * u }); }
  }
  if (pix) for (const f of plates) f.gap = Math.max(0.6, f.gap); // un pixel entre deux plaques
  const T = Math.max(1, ICE_PAINT.thick * u), solid = plates.filter((f) => f.e > 26), rim = plates.filter((f) => f.e < 44);
  fill(FLOE.milk, all.filter((f) => f.e > -16), (f) => add(f, 0, 0, 0, 1)); // eau laiteuse entre les plaques
  g.strokeStyle = FLOE.under; g.lineWidth = 1.2;
  fill(FLOE.under, solid, (f) => add(f, 0, 0, 0, 1)); g.stroke();
  fill(FLOE.shade, plates.filter((f) => f.e < 30), (f) => add(f, f.gap, 1.2 * u, T + 1.6 * u, f.size));
  fill(FLOE.side, rim, (f) => { for (let d = T; d > 0; d--) add(f, f.gap, 0, d, f.size); });
  FLOE.top.forEach((color, i) => fill(color, plates.filter((f) => Math.floor(f.tint * FLOE.top.length) === i), (f) => add(f, f.gap, 0, 0, f.size)));
  // La neige et ses crêtes sur le cœur de la banquise, accrochées au point (0°, 0°) : leur taille suit le zoom par paliers.
  let tile, D;
  if (pix) { tile = tileFor(true, 1); D = 360 / 2 ** Math.floor(Math.log2((360 * a) / tile.width)); }
  else { const lv = Math.log2((360 * perDeg) / ICE_PAINT.tile), n0 = Math.floor(lv); tile = blendFor(map.dpr, lv - n0); D = 360 / 2 ** n0; }
  const snow = g.createPattern(tile, 'repeat'), s = (D * a) / tile.width;
  snow.setTransform(new DOMMatrix([s, 0, 0, s, -ox, -oy]));
  g.imageSmoothingEnabled = !pix;
  g.globalAlpha = pix ? 1 : 0.42;
  fill(snow, plates.filter((f) => f.e > ICE_PAINT.snow), (f) => add(f, f.gap, 0, 0, 1));
  g.globalAlpha = 1;
  if (pix) toPixels(g, lw, lh);
  if (cutLand) { // la terre est déjà dessinée dessous (cartes à fond peint) : on la retire de la glace
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    for (let off = -720; off <= 720; off += 360) {
      if ((off + 180) * a < ox || (off - 180) * a > ox + lw) continue;
      g.setTransform(a, 0, 0, a, off * a - ox, -oy); g.fill(map.landPath || map.paths.coarse);
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
  }
}
// Cartes en pixels : des pixels francs, dans les cinq couleurs de la banquise.
function toPixels(g, w, h) {
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let o = 0; o < d.length; o += 4) {
    if (d[o + 3] < 128) { d[o + 3] = 0; continue; }
    const k = toPixelInk([d[o], d[o + 1], d[o + 2]]);
    d[o] = k[0]; d[o + 1] = k[1]; d[o + 2] = k[2]; d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

// La banquise sur le fond g. cutLand : la terre est déjà dessinée (toutes les cartes sauf la classique, où la glace se
// pose avant la terre, qui la couvre).
export function drawIce(map, g, sheet, cutLand) {
  if (!sheet) { map.iceLayer = null; return; }
  const pix = pixelStyle(), dpr = map.dpr, { cx, cy, scale } = map.view, k = scale * dpr, P = pix ? pixelSize(map) : 1;
  const W = g.canvas.width, H = g.canvas.height, R = 360 / GRID.w, u = (mapSize().ui * dpr) / P;
  const X0 = Math.round((dpr * map.w) / 2 - cx * k), Y0 = Math.round((dpr * map.h) / 2 - cy * k); // le point (0°, 0°), en pixels de l'écran
  // La bande de latitudes de la glace et de ses plaques détachées ; rien à faire si elle est hors de vue.
  const reach = ICE_PAINT.loose * mapSize().ui * dpr, top = (-90 + sheet.row0 * R) * k - reach, bottom = (-90 + (sheet.row0 + sheet.rows) * R) * k + reach;
  const y0 = Math.max(-Y0, top), y1 = Math.min(H - Y0, bottom);
  if (y1 <= y0) return;
  // Ce que le calque gardé couvre, à l'échelle d'aujourd'hui, à un tour du monde près.
  const id = [mapStyle(), P, dpr, mapSize().ui, cutLand].join('|'), old = map.iceLayer;
  const place = (L) => {
    const z = k / L.k;
    for (const off of [0, -360 * k, 360 * k]) {
      const x = L.x * z + off, y = L.y * z;
      if (x <= -X0 && x + L.w * z >= W - X0 && y <= y0 + 1 && y + L.h * z >= y1 - 1) return [x, y, L.w * z, L.h * z];
    }
    return null;
  };
  const now = performance.now();
  if (map.iceZoom?.k !== k) {
    clearTimeout(map.iceZoom?.timer);
    map.iceZoom = { k, at: map.iceZoom ? now : -Infinity, timer: setTimeout(() => { map.dirty = true; }, ICE_PAINT.settle + 10) };
  }
  let L = old?.sheet === sheet && old.id === id ? old : null, at = L && place(L);
  if (!at || (L.k !== k && now - map.iceZoom.at >= ICE_PAINT.settle)) {
    const mx = W * ICE_PAINT.margin, my = H * ICE_PAINT.margin, snap = (v) => Math.floor(v / P) * P;
    const x = snap(-X0 - mx), y = snap(Math.max(top, -Y0 - my)), w = Math.ceil((W + 2 * mx) / P) * P, h = Math.ceil((Math.min(bottom, H - Y0 + my) - y) / P) * P;
    L = map.iceLayer = { sheet, id, k, x, y, w, h, c: old?.c || document.createElement('canvas') };
    paintLayer(map, L.c, sheet, { a: k / P, ox: x / P, oy: y / P, lw: w / P, lh: h / P, u, pix, cutLand });
    at = [x, y, w, h];
  }
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = !pix;
  g.drawImage(L.c, X0 + at[0], Y0 + at[1], at[2], at[3]);
  g.restore();
}

// Un point de l'écran est-il sur la banquise ou tout contre ? (Les vagues l'évitent.)
export function onIce(map, x, y) {
  const sheet = map.iceSheet;
  if (!sheet) return false;
  const [lon, lat] = map.toWorld(x, y);
  return sheet.edge(lon, -lat) * map.view.scale > -16 * mapSize().ui;
}
