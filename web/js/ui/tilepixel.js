// Tuiles des deux cartes en pixels, « Pixel » (gros pixels) et « Pixel fin » (choix du propriétaire, 2026-12-22) : mer en
// aplats tramés, écume et haut-fond le long des côtes, un milieu naturel par couleur en trois tons (versant éclairé, plat,
// versant à l'ombre), et par-dessus de petits dessins : montagnes à neige éternelle, collines, sapins, feuillus, palmiers,
// dunes. La neige suit le mois de la partie, sur le sol comme sur les dessins. Voir ui/maptiles.js.
import { off, frame, shapes, milieu, snowRow, dark, HEX, BAYER, FOREST, FARM, DESERT, SNOW } from './tilekit.js';

const pal = (list) => list.map(HEX);
// Par milieu (ordre de MILIEUX) : éclairé, plat, à l'ombre. « Pixel HD » (ui/tilehd.js) part des mêmes.
export const PIXEL_LAND = [['#7fb765', '#69a457', '#548a47'], ['#c3df8f', '#b0d27c', '#95ba65'], ['#e6dfa1', '#d9cf8d', '#c0b576'],
  ['#f8e9c0', '#f1dda9', '#dfc78f'], ['#d9decb', '#c8cdb8', '#aeb59d'], ['#ffffff', '#f3f7f9', '#dbe7ed']];
const LAND = PIXEL_LAND.map(pal), FOAM = HEX('#f2faf5'), SHALLOW = HEX('#b3e3dc'), NATIONAL = HEX('#b4e0e0');
const DEPTHS = [0.66, 0.5, 0.34, 0.2]; // du haut-fond au grand large
// La mer de « Pixel fin », du haut-fond au grand large ; « Pixel HD » (ui/tilehd.js) la reprend.
export const PIXEL_SEA = ['#94d7d4', '#79c3ca', '#63adbf', '#5298b0', '#44819d'];
// grid : la place d'un dessin, en pixels de la carte ; border : opacité du trait de frontière, un pixel sur combien il saute
const KINDS = {
  fine: { sea: pal(PIXEL_SEA), grid: [13, 10], line: 0.7, border: 0.8, skip: 3 },
  pixel: { sea: pal(['#8fd3d6', '#70bdc9', '#5da8ba', '#4d95ad', '#417f99']), grid: [11, 9], line: 0.8, border: 0.88, skip: 2 },
};
// Les dessins : # trait, l face éclairée, d face à l'ombre, w neige du sommet, g feuillage, t tronc, s ombre du sable.
const MOUNTAIN = ['....#....', '...#wd...', '..#wwdd..', '..#lwddd.', '.#llldddd', '#lllldddd'];
const HILL = ['..###..', '.#lld#.', '#llldd#'];
const PINE = ['..#..', '.#gd.', '.#gd.', '#ggdd', '..t..'];
const LEAFY = ['.##..', '#ggd.', '#gddd', '.dt..'];
const PALM = ['g.g..', '.ggd.', 'g.t.d', '..t..'];
const DUNE = ['..ss...', '.s..ss.', 's.....s'];
const PEAK = 120, HIGH = 88, HILLY = 44; // altitudes (niveaux de 25 m) : sommet toujours blanc, montagne, colline
const EDGE = 11; // marge de la tuile : le plus grand dessin d'à côté y tient

// Tirage fixe pour la place (i, j) : le même d'une tuile à l'autre.
const draw = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 974634777) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Le dessin d'une place (ou rien), d'après son altitude, son milieu, sa latitude et son tirage r.
function drawingFor(alt, kind, lat, r) {
  if (kind === SNOW) return null;
  const tree = lat > 47 ? PINE : lat < 16 && r < 0.2 ? PALM : LEAFY;
  if (alt > HIGH && r < 0.62) return MOUNTAIN;
  if (alt > HILLY && r < 0.34) return HILL;
  if (kind === FOREST && r < 0.6) return tree;
  if (kind === DESERT && r < 0.22) return DUNE;
  return kind === FARM && r < 0.07 ? tree : null;
}
function inkFor(drawing, kind, alt, white) {
  const [light, flat, shade] = LAND[kind], [sl, sf, ss] = LAND[SNOW], [leaf, , leafShade] = LAND[FOREST];
  if (drawing === DUNE) return { s: dark(white ? ss : shade, 0.94) };
  if (drawing === MOUNTAIN || drawing === HILL) {
    return { '#': dark(white ? ss : shade, white ? 0.7 : 0.66), l: white ? sl : light.map((v) => Math.min(255, v + 10)), d: white ? [186, 206, 220] : dark(shade, 0.86), w: white || alt > PEAK ? sl : light };
  }
  return { '#': white ? [120, 146, 150] : dark(leafShade, 0.78), g: white ? sf : leaf, d: white ? [150, 178, 172] : leafShade, t: [122, 92, 62] };
}

export function pixelTile({ st, kL, P, S, tx, ty, detailed, mo }, tex) {
  const K = KINDS[st], n = S / P, F = frame(kL / P, n, tx, ty, EDGE), { W, k } = F, [GX, GY] = K.grid;
  const depth = F.grab(tex.depth), mil = F.grab(tex.milieux), shade = F.grab(tex.shade), waters = F.grab(tex.waters), alt = F.grab(tex.alt);
  const sh = shapes(detailed), near = (EDGE + 1) / k;
  const mask = F.read((g) => { g.fillStyle = '#000'; g.fill(F.path(sh.rings, near, true)); }).data;
  const border = F.read((g) => { g.lineWidth = K.line; g.strokeStyle = '#000'; g.stroke(F.path(sh.borders, near, false)); }).data;
  // Chaque pixel : terre ou mer (distance à la terre jusqu'à 3), milieu, neige. La trame est posée sur le monde.
  const bayer = (gx, gy) => BAYER[((gy & 3) * 4) + (gx & 3)];
  const land = new Uint8Array(W * W), toLand = new Uint8Array(W * W).fill(9), kind = new Uint8Array(W * W), white = new Uint8Array(W * W);
  for (let y = 0, i = 0; y < W; y++) {
    const lat = -(F.oy + y) / k, snow = snowRow(lat, mo);
    for (let x = 0; x < W; x++, i++) {
      const o = i * 4;
      if (mask[o + 3] <= 127) continue;
      land[i] = 1; toLand[i] = 0;
      kind[i] = milieu(mil[o], mil[o + 1], mil[o + 2], lat);
      white[i] = kind[i] === SNOW || snow((F.ox + x) / k, alt[o], mil[o + 1]) > 0.25 + bayer(F.ox + x, F.oy + y) * 0.6 ? 1 : 0;
    }
  }
  for (let d = 1; d <= 3; d++) for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    if (toLand[i] === 9 && (toLand[i - 1] === d - 1 || toLand[i + 1] === d - 1 || toLand[i - W] === d - 1 || toLand[i + W] === d - 1)) toLand[i] = d;
  }
  const [t, tg] = off(n, n), img = tg.createImageData(n, n), q = img.data;
  const put = (x, y, c) => { const o = (y * n + x) * 4; q[o] = c[0]; q[o + 1] = c[1]; q[o + 2] = c[2]; q[o + 3] = 255; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y + EDGE) * W + x + EDGE, o = i * 4, gx = tx * n + x, gy = ty * n + y, th = bayer(gx, gy);
    if (land[i]) {
      const [a, b, c] = LAND[white[i] ? SNOW : kind[i]], light = shade[o] / 255 + (th - 0.5) * 0.1;
      if (!land[i + 1] || !land[i - 1] || !land[i + W] || !land[i - W]) put(x, y, dark(c, white[i] ? 0.66 : 0.72)); // trait de côte
      else if (border[o + 3] > 90 && (gx + gy) % K.skip) put(x, y, dark(c, K.border));
      else put(x, y, light > 0.7 ? a : light > 0.3 ? b : c);
    } else if (toLand[i] < 3) put(x, y, toLand[i] === 1 ? FOAM : SHALLOW);
    else if (waters[o + 3] > 30 && waters[o] < 128 && (gx + gy) % 3 === 0) put(x, y, NATIONAL); // limite des eaux nationales, en pointillé
    else {
      const v = (depth[o + 3] ? depth[o] / 255 : 0) + (th - 0.5) * 0.05;
      let b = 0;
      while (b < DEPTHS.length && v <= DEPTHS[b]) b++;
      put(x, y, K.sea[b]);
    }
  }
  // Les dessins, un par place d'une grille du monde, du nord au sud (le plus au sud passe devant), jamais à cheval sur l'eau.
  const X0 = tx * n, Y0 = ty * n, list = [];
  for (let j = Math.floor((Y0 - 2) / GY); j <= (Y0 + n + 9) / GY; j++) for (let i = Math.floor((X0 - 6) / GX); i <= (X0 + n + 6) / GX; i++) {
    const wx = Math.round((i + (draw(i, j, 1) - 0.5) * 0.6) * GX), wy = Math.round((j + (draw(i, j, 2) - 0.5) * 0.5) * GY);
    const x = wx - X0 + EDGE, y = wy - Y0 + EDGE, at = y * W + x;
    if (x < 1 || y < 1 || x >= W - 1 || y >= W - 1 || !land[at]) continue;
    const drawing = drawingFor(alt[at * 4], kind[at], Math.abs(wy / k), draw(i, j, 3));
    if (drawing) list.push({ wx, wy, drawing, at });
  }
  list.sort((a, b) => a.wy - b.wy || a.wx - b.wx);
  for (const { wx, wy, drawing, at } of list) {
    const w = drawing[0].length, h = drawing.length, x0 = wx - (w >> 1) - X0, y0 = wy - h + 1 - Y0;
    const wet = drawing.some((_, y) => { for (let x = 0; x < w; x++) { const X = x0 + x + EDGE, Y = y0 + y + EDGE; if (X >= 0 && Y >= 0 && X < W && Y < W && !land[Y * W + X]) return true; } return false; });
    if (wet) continue;
    const ink = inkFor(drawing, kind[at], alt[at * 4], white[at]);
    drawing.forEach((row, y) => { for (let x = 0; x < w; x++) { const X = x0 + x, Y = y0 + y; if (row[x] !== '.' && X >= 0 && Y >= 0 && X < n && Y < n) put(X, Y, ink[row[x]]); } });
  }
  tg.putImageData(img, 0, 0);
  return t;
}
