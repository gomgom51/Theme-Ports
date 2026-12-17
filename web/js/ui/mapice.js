// Glaces de la carte (choix du propriétaire : plus blanches et texturées, la neige et ses crêtes de pression). La
// banquise saisonnière (passage du Nord-Est, mer autour des ports saisonniers pris) est posée sur le fond, sous la
// nuit : un blanc presque opaque, découpé net par les côtes dessinées, avec une texture accrochée au monde (elle glisse
// avec la carte et grandit avec le zoom, par paliers fondus l'un dans l'autre, sans jamais bouger d'elle-même), puis
// son contour bleu glace sur un liseré de givre. La carte pixel reçoit la même texture en pixels de la carte, calée sur
// leur grille, sans fondu. Tout se fait en quelques aplats de la carte graphique, sur la seule bande de latitudes où il
// y a de la glace, et seulement quand le fond se redessine. La simulation ne lit jamais ce dessin.
import { pixelStyle, pixelSize } from './mapstyle.js';
import { mapSize } from './mapships.js';
import { GRID } from '../data/world.js';
import { Rng } from '../sim/util.js';

const ICE_PAINT = {
  alpha: 0.96, // opacité de la banquise sur la mer
  sheet: 4, // pixels du masque par cellule de la grille (le bord se lisse entre deux)
  edge: 96, // seuil du masque lissé (128 = mi-chemin entre glace et mer) : un peu plus bas, la glace passe sous le trait
  shore: 6, // passes d'extension de la glace sous les cellules de côte (la côte dessinée la découpe ensuite)
  tile: 280, // côté d'un motif de texture à l'écran, en px à 1920 × 1080 (entre une et deux fois, selon le zoom)
  texels: 512, // côté du motif calculé (× densité de pixels de l'écran)
  pixelTexels: 112, // côté du motif de la carte pixel, en pixels de la carte
  fade: 8, // pas du fondu entre deux paliers de zoom de la texture
  outline: '#4aa8dc', frost: 'rgba(255,255,255,0.8)', // contour : bleu glace (2 px) sur un liseré de givre (4,5 px)
};

// Couleurs de la banquise (r, g, b). La carte pixel n'en garde que cinq (PIXEL_INK), sans dégradé.
const INK = { snow: [251, 253, 254], drift: [218, 231, 240], light: [255, 255, 255], shade: [196, 216, 228], ridge: [158, 190, 210] };
const PIXEL_INK = [[255, 255, 255], [238, 245, 249], [212, 228, 238], [158, 190, 210], [96, 138, 166]];

// ---------- Masque : les cellules prises, un peu agrandies sous la côte, lissées puis seuillées ----------
// ice : une valeur par cellule de la grille (1 = prise). shore : la terre qui borde la glace (Map.iceShore). Renvoie
// { c, row0, rows, cells } : c couvre les lignes row0 à row0 + rows de la grille, sur tout le tour du monde.
export function iceSheet(ice, shore) {
  const W = GRID.w, H = GRID.h, cells = Uint8Array.from(ice);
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
  r0 = Math.max(0, r0 - 2); r1 = Math.min(H - 1, r1 + 2);
  const rows = r1 - r0 + 1, K = ICE_PAINT.sheet;
  // Une colonne de chaque côté, reprise de l'autre bord : le lissage passe l'antiméridien sans couture.
  const small = document.createElement('canvas');
  small.width = W + 2; small.height = rows;
  const sg = small.getContext('2d'), img = sg.createImageData(W + 2, rows);
  for (let r = 0; r < rows; r++) for (let x = 0; x < W + 2; x++) {
    if (cells[(r0 + r) * W + (x - 1 + W) % W]) img.data[(r * (W + 2) + x) * 4 + 3] = 255;
  }
  sg.putImageData(img, 0, 0);
  const big = document.createElement('canvas');
  big.width = W * K; big.height = rows * K;
  const bg = big.getContext('2d', { willReadFrequently: true });
  bg.imageSmoothingEnabled = true;
  bg.drawImage(small, -K, 0, (W + 2) * K, rows * K);
  const out = bg.getImageData(0, 0, big.width, big.height), d = out.data, s = 255 / K;
  for (let o = 3; o < d.length; o += 4) {
    const a = Math.max(0, Math.min(255, (d[o] - ICE_PAINT.edge) * (256 / s) + 128));
    d[o - 3] = d[o - 2] = d[o - 1] = 255; d[o] = a;
  }
  bg.putImageData(out, 0, 0);
  return { c: big, row0: r0, rows, cells };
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

// ---------- Dessin ----------
// La banquise et son contour sur le fond g (repère : pixels de l'écran). cutLand : la terre est déjà dessinée (cartes
// peinte et pixel), on la retire de la glace ; sur la carte classique, la glace se pose avant la terre, qui la couvre.
export function drawIce(map, g, sheet, edge, cutLand) {
  if (!sheet) return;
  const pix = pixelStyle(), dpr = map.dpr, { cx, cy, scale } = map.view, k = scale * dpr;
  const P = pix ? pixelSize(map) : 1, Wd = g.canvas.width, Hd = g.canvas.height, R = 360 / GRID.w;
  const X0 = (dpr * map.w) / 2 - cx * k, Y0 = (dpr * map.h) / 2 - cy * k; // le point (0°, 0°), en pixels de l'écran
  // La bande de latitudes de la glace, à l'écran : rien à faire si elle est hors de vue.
  const by0 = Math.max(0, Y0 + (-90 + sheet.row0 * R) * k), by1 = Math.min(Hd, Y0 + (-90 + (sheet.row0 + sheet.rows) * R) * k);
  if (by1 <= by0) return;
  // Le calque : un pixel par pixel de l'écran, ou par pixel de la carte pixel (calé sur sa grille).
  const mod = (v, m) => ((v % m) + m) % m, gy = mod(Math.round(Y0), P);
  const lx0 = pix ? mod(Math.round(X0), P) - P : 0, ly0 = gy + P * Math.floor((Math.floor(by0) - gy) / P);
  const lw = Math.ceil((Wd - lx0) / P) + 1, lh = Math.ceil((by1 - ly0) / P) + 1;
  const layer = (map.iceLayer ||= document.createElement('canvas'));
  if (layer.width < lw || layer.height < lh) { layer.width = Math.max(layer.width, lw); layer.height = Math.max(layer.height, lh); }
  const lg = layer.getContext('2d');
  lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1;
  lg.clearRect(0, 0, lw, lh);
  const a = k / P, e = (X0 - lx0) / P, f = (Y0 - ly0) / P;
  const world = (off) => lg.setTransform(a, 0, 0, a, e + off * a, f);
  // Le masque, pour chaque copie visible du monde.
  lg.imageSmoothingEnabled = true;
  map.copies((off) => { world(off); lg.drawImage(sheet.c, -180, -90 + sheet.row0 * R, 360, sheet.rows * R); });
  // La texture, posée sur le masque, accrochée au point (0°, 0°) : sa taille suit le zoom par paliers (× 2 de l'un à
  // l'autre, fondus entre eux sur la carte lisse ; la carte pixel prend le palier où chaque pixel du motif couvre un à
  // deux pixels de la carte).
  // (Le motif est opaque : « source-atop » donne la même chose que « source-in », deux fois plus vite.)
  lg.setTransform(1, 0, 0, 1, 0, 0);
  lg.globalCompositeOperation = 'source-atop';
  lg.imageSmoothingEnabled = !pix;
  let tile, D;
  if (pix) { tile = tileFor(true, dpr); D = 360 / 2 ** Math.floor(Math.log2((360 * a) / tile.width)); }
  else {
    const lv = Math.log2((360 * scale) / (ICE_PAINT.tile * mapSize().ui)), n0 = Math.floor(lv);
    tile = blendFor(dpr, lv - n0); D = 360 / 2 ** n0;
  }
  const pattern = lg.createPattern(tile, 'repeat'), s = (D * a) / tile.width;
  pattern.setTransform(new DOMMatrix([s, 0, 0, s, e, f]));
  lg.fillStyle = pattern; lg.fillRect(0, 0, lw, lh);
  lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1;
  // Contour, le long de la mer libre. Il passe l'antiméridien d'un seul tenant (x au-delà de 180) : les copies se
  // choisissent sur l'étendue du contour, pas sur celle d'un monde. La terre le coupe net là où il touche la côte.
  if (edge) {
    lg.lineJoin = 'round'; lg.lineCap = 'round';
    const u = (mapSize().ui * dpr) / P / a, span = map.w / scale / 2 + 5; // 1 px à 1920 × 1080, en degrés
    for (let kk = -2; kk <= 2; kk++) {
      const off = kk * 360;
      if (edge.x0 + off > cx + span || edge.x1 + off < cx - span) continue;
      world(off);
      lg.strokeStyle = ICE_PAINT.frost; lg.lineWidth = Math.max(4.5 * u, pix ? 2 / a : 0); lg.stroke(edge.path); // givre clair
      lg.strokeStyle = ICE_PAINT.outline; lg.lineWidth = Math.max(2 * u, pix ? 1 / a : 0); lg.stroke(edge.path);
    }
  }
  if (cutLand) {
    lg.globalCompositeOperation = 'destination-out';
    lg.fillStyle = '#000';
    map.copies((off) => { world(off); lg.fill(map.landPath || map.paths.coarse); });
    lg.globalCompositeOperation = 'source-over';
  }
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = !pix; g.globalAlpha = ICE_PAINT.alpha;
  g.drawImage(layer, 0, 0, lw, lh, lx0, ly0, lw * P, lh * P);
  g.restore();
}

// Un point de l'écran est-il sur la banquise ? (Les vagues l'évitent.)
export function onIce(map, x, y) {
  const cells = map.iceSheet?.cells;
  if (!cells) return false;
  const [lon, lat] = map.toWorld(x, y), W = GRID.w, R = 360 / W;
  const col = Math.floor(((((lon + 180) % 360) + 360) % 360) / R), row = Math.floor((90 - lat) / R);
  return row >= 0 && row < GRID.h && !!cells[row * W + col];
}
