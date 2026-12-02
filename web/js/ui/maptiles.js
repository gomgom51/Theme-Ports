// Peinture d'une tuile des styles de carte (ui/mapstyle.js les commande, les garde et les pose). Ce module ne
// touche ni la page ni la carte : il reçoit tout ce qu'il lui faut (zoom, position, taille de l'interface, textures)
// et rend une toile. Il tourne ainsi dans les travailleurs de fond (ui/maptiles-worker.js), à côté de la boucle du
// jeu, ou sur la page même quand le navigateur n'a pas de travailleurs (secours).
import { LAND_DETAILED, LAND_COARSE } from '../data/world.js';
import { BORDERS, COUNTRIES } from '../data/countries.js';
import { ALLIANCES, UNALIGNED, DISPUTED } from '../data/alliances.js';

// Textures tirées de NASA Blue Marble (domaine public) par tools/map/textures.py, et celles qu'il faut à chaque style.
export const TEX = { depth: 'cartes/profondeur.jpg', land: 'cartes/terre.jpg', relief: 'cartes/relief.jpg', shade: 'cartes/ombre.jpg', milieux: 'cartes/milieux.png' };
export const NEED = { painted: ['depth', 'land', 'relief'], pixel: ['depth', 'land', 'shade'], fine: ['depth', 'milieux', 'shade'], paper: ['depth', 'milieux', 'shade'], political: ['depth', 'shade'] };

// Données qu'un seul style lit, trop lourdes pour les autres (contours des pays de la carte politique : 250 Ko),
// chargées à son premier usage. styleData(st) : promesse tenue quand le style a les siennes ; hasStyleData(st) : déjà là.
let countryLoading = null, countryShapes = null;
export const hasStyleData = (st) => st !== 'political' || !!countryShapes;
export function styleData(st) {
  if (st !== 'political') return Promise.resolve();
  return (countryLoading ||= import('../data/countryshapes.js').then((m) => { countryShapes = m; }));
}

// Toile de travail : read = on y relit les pixels (gardée en mémoire vive) ; sinon elle peut rester sur la carte
// graphique. Hors de la page (travailleur), une OffscreenCanvas.
const off = (w, h, read = false) => {
  let c;
  if (typeof document === 'undefined') c = new OffscreenCanvas(w, h);
  else { c = document.createElement('canvas'); c.width = w; c.height = h; }
  return [c, c.getContext('2d', read ? { willReadFrequently: true } : undefined)];
};
// Copies du monde (décalages de 360°) qui touchent la bande de longitudes [lon0, lon1].
function worldOffsets(lon0, lon1) {
  const out = [];
  for (let o = Math.floor((lon0 + 180) / 360) * 360; o - 180 < lon1; o += 360) out.push(o);
  return out;
}

// Une tuile : job = { st (style), kL (pixels de l'écran par degré), S (côté en pixels de l'écran),
// P (pixel de la carte pixel), tx, ty (rang de la tuile, posée sur le monde), dpr, ui (taille de l'interface),
// detailed (côtes détaillées) } ; tex = les textures de NEED[st] et waters (images ou ImageBitmap).
export function paintTile(job, tex) {
  if (job.st === 'fine') return finePixelTile(job, tex);
  if (job.st === 'paper') return paperTile(job, tex);
  if (job.st === 'political') return politicalTile(job, tex);
  return job.st === 'pixel' ? pixelTile(job, tex) : paintedTile(job, tex);
}

// ---------- Contours, découpés pour les tuiles ----------
// Chaque anneau de terre (pour remplir) et des tronçons de 48 points (pour les traits), chacun avec sa boîte : une
// tuile ne trace que ce qui la touche, pas les côtes du monde entier (un trait large sur tout le monde coûtait cher).
const SHAPES = {};
function decode(str) {
  return str.split(';').map((ring) => {
    const v = ring.split(','), q = new Float32Array(v.length);
    let x = 0, y = 0;
    for (let i = 0; i < v.length; i += 2) { x += +v[i]; y += +v[i + 1]; q[i] = x / 100; q[i + 1] = -y / 100; }
    return q;
  });
}
function boxed(q) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < q.length; i += 2) { x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); y0 = Math.min(y0, q[i + 1]); y1 = Math.max(y1, q[i + 1]); }
  return { q, x0, y0, x1, y1 };
}
function chunks(lines, closed) {
  const out = [];
  for (const q0 of lines) {
    const q = closed ? Float32Array.from([...q0, q0[0], q0[1]]) : q0;
    for (let i = 0; i < q.length - 2; i += 96) out.push(boxed(q.subarray(i, Math.min(q.length, i + 98))));
  }
  return out;
}
function shapes(detailed) {
  const k = detailed ? 'detailed' : 'coarse';
  if (!SHAPES[k]) {
    const rings = decode(detailed ? LAND_DETAILED : LAND_COARSE);
    SHAPES[k] = { rings: rings.map(boxed), coast: chunks(rings, true), borders: (SHAPES.borders ||= chunks(decode(BORDERS), false)) };
  }
  return SHAPES[k];
}
// Chemin des formes qui touchent la boîte [lon0, lon1] × [y0, y1] (+ marge, en degrés), dans le repère de la tuile :
// x = lon × k − ox, y = −lat × k − oy, pour chaque copie du monde.
function tilePath(items, box, k, ox, oy, closed) {
  const p = new Path2D(), [lon0, lon1, y0, y1, m] = box;
  for (const o of worldOffsets(lon0 - m, lon1 + m)) {
    for (const it of items) {
      if (it.x1 + o < lon0 - m || it.x0 + o > lon1 + m || it.y1 < y0 - m || it.y0 > y1 + m) continue;
      const q = it.q;
      p.moveTo((q[0] + o) * k - ox, q[1] * k - oy);
      for (let i = 2; i < q.length; i += 2) p.lineTo((q[i] + o) * k - ox, q[i + 1] * k - oy);
      if (closed) p.closePath();
    }
  }
  return p;
}

// ---------- Carte peinte ----------
const HEX = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
// Un pixel de ImageData lu comme un entier (ordre des octets des PC et des Mac : rouge d'abord), assombri de f.
const rgba = ([r, g, b], f, a = 255) => ((a << 24) | (Math.round(b * f) << 16) | (Math.round(g * f) << 8) | Math.round(r * f)) >>> 0;
const PAINT = {
  bands: ['#d4e9ec', '#c1dbe4', '#b0cfdc', '#a2c5d5'].map(HEX), // du haut-fond au grand large
  cuts: [0.62, 0.42, 0.22], // seuils de profondeur entre les aplats
  waters: 0.7, // opacité des eaux nationales (le calque de la carte classique)
  shoreLine: 9, // ligne d'eau : distance à la côte (px × taille de l'interface)
  land: '#efe5c9', coast: '#5f6f6c', border: 'rgba(120,96,60,0.7)', landTint: 0.34,
  // Relief au lavis : creux et pentes à l'ombre en brun (deux tons), sommets en blanc ; seuils sur la texture (0–255).
  relief: { cuts: [77, 95, 178], tones: [rgba([104, 80, 50], 1, 80), rgba([104, 80, 50], 1, 40), rgba([255, 253, 244], 1, 100)] },
};
let GRAIN = null; // grain du papier : taches douces et fibres, 512 px qui se répètent, posés sur le monde
function grain() {
  if (GRAIN) return GRAIN;
  const [c, g] = off(512, 512), im = g.createImageData(512, 512);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const blot = new Float32Array(64 * 64).map(() => rnd());
  const B = (a, b) => blot[((b & 63) * 64) + (a & 63)];
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const bx = x / 8, by = y / 8, x0 = bx | 0, y0 = by | 0, fx = bx - x0, fy = by - y0;
    const v = (B(x0, y0) * (1 - fx) + B(x0 + 1, y0) * fx) * (1 - fy) + (B(x0, y0 + 1) * (1 - fx) + B(x0 + 1, y0 + 1) * fx) * fy;
    const n = rnd(), a = Math.max(0, (v - 0.5) * 30) + (n > 0.985 ? 40 : n * 10);
    const o = (y * 512 + x) * 4;
    im.data[o] = 120; im.data[o + 1] = 98; im.data[o + 2] = 60; im.data[o + 3] = a;
  }
  g.putImageData(im, 0, 0);
  return (GRAIN = c);
}

function paintedTile({ kL, S, tx, ty, dpr, ui, detailed }, tex) {
  const [c, g] = off(S, S), [rc, rg] = off(S, S, true);
  const lon0 = (tx * S) / kL, lon1 = ((tx + 1) * S) / kL, offs = worldOffsets(lon0, lon1);
  const world = (gg, o) => gg.setTransform(kL, 0, 0, kL, o * kL - tx * S, -ty * S);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  // Mer : la profondeur en quatre aplats, chaque limite d'aplat un peu plus sombre.
  rg.imageSmoothingEnabled = true; rg.imageSmoothingQuality = 'high';
  for (const o of offs) { world(rg, o); rg.drawImage(tex.depth, -180, -90, 360, 180); }
  rg.setTransform(1, 0, 0, 1, 0, 0);
  const d = rg.getImageData(0, 0, S, S), px = d.data, u = new Uint32Array(px.buffer), band = new Uint8Array(S * S);
  const [c1, c2, c3] = PAINT.cuts.map((v) => v * 255), flat = PAINT.bands.map((c) => rgba(c, 1)), edge = PAINT.bands.map((c) => rgba(c, 0.94));
  for (let i = 0; i < S * S; i++) { const v = px[i * 4 + 3] ? px[i * 4] : 0; band[i] = v > c1 ? 0 : v > c2 ? 1 : v > c3 ? 2 : 3; }
  for (let y = 0, i = 0; y < S; y++) {
    for (let x = 0; x < S; x++, i++) {
      const b = band[i], r = x + 1 < S ? band[i + 1] : b, dn = y + 1 < S ? band[i + S] : b;
      const e = b > r ? (b > dn ? b : dn) : (r > dn ? r : dn);
      u[i] = e !== b ? edge[e] : flat[e];
    }
  }
  rg.putImageData(d, 0, 0);
  g.drawImage(rc, 0, 0);
  // Eaux nationales (le calque de la carte classique), graticule tous les 30° et équateur en tirets.
  g.globalAlpha = PAINT.waters;
  for (const o of offs) { world(g, o); g.drawImage(tex.waters, -180, -90, 360, 180); }
  g.globalAlpha = 1;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.strokeStyle = 'rgba(30,58,85,0.09)'; g.lineWidth = dpr; g.beginPath();
  for (let lon = Math.ceil(lon0 / 30) * 30; lon <= lon1; lon += 30) { const x = Math.round(lon * kL - tx * S) + 0.5; g.moveTo(x, 0); g.lineTo(x, S); }
  for (let lat = -60; lat <= 60; lat += 30) { const y = Math.round(-lat * kL - ty * S) + 0.5; if (y > -1 && y < S + 1) { g.moveTo(0, y); g.lineTo(S, y); } }
  g.stroke();
  const ye = Math.round(-ty * S) + 0.5;
  if (ye > -1 && ye < S + 1) { g.strokeStyle = 'rgba(30,58,85,0.18)'; g.setLineDash([6 * dpr, 6 * dpr]); g.beginPath(); g.moveTo(0, ye); g.lineTo(S, ye); g.stroke(); g.setLineDash([]); }
  // Ligne d'eau le long des côtes, comme sur une carte marine : un trait tracé à distance du rivage.
  const D = PAINT.shoreLine * ui * dpr, sh = shapes(detailed), ty0 = (ty * S) / kL, ty1 = ((ty + 1) * S) / kL;
  const land = tilePath(sh.rings, [lon0, lon1, ty0, ty1, 0], kL, tx * S, ty * S, true);
  const coast = tilePath(sh.coast, [lon0, lon1, ty0, ty1, (D + 4 * dpr) / kL], kL, tx * S, ty * S, false);
  rg.clearRect(0, 0, S, S); rg.lineJoin = 'round';
  rg.strokeStyle = 'rgba(30,70,95,0.2)'; rg.lineWidth = 2 * D + 0.9 * dpr; rg.stroke(coast);
  rg.globalCompositeOperation = 'destination-out'; rg.lineWidth = 2 * D - 0.9 * dpr; rg.stroke(coast);
  g.drawImage(rc, 0, 0);
  // Terre : le papier crème, une teinte légère des milieux naturels, puis le relief en quatre tons (lavis à la main).
  g.save();
  g.clip(land);
  g.fillStyle = PAINT.land; g.fillRect(0, 0, S, S);
  g.globalAlpha = PAINT.landTint;
  for (const o of offs) { world(g, o); g.drawImage(tex.land, -180, -90, 360, 180); }
  g.globalAlpha = 1;
  rg.globalCompositeOperation = 'source-over'; rg.setTransform(1, 0, 0, 1, 0, 0); rg.clearRect(0, 0, S, S);
  rg.imageSmoothingEnabled = true; rg.imageSmoothingQuality = 'high';
  for (const o of offs) { world(rg, o); rg.drawImage(tex.relief, -180, -90, 360, 180); }
  rg.setTransform(1, 0, 0, 1, 0, 0);
  const h = rg.getImageData(0, 0, S, S), ho = h.data, hu = new Uint32Array(ho.buffer), R = PAINT.relief;
  for (let i = 0; i < S * S; i++) { const v = ho[i * 4]; hu[i] = v < R.cuts[0] ? R.tones[0] : v < R.cuts[1] ? R.tones[1] : v > R.cuts[2] ? R.tones[2] : 0; }
  rg.putImageData(h, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(rc, 0, 0);
  g.lineWidth = 7 * dpr; g.strokeStyle = 'rgba(251,246,232,0.5)'; g.stroke(coast); // liseré clair côté terre
  g.restore();
  g.lineWidth = 1.2 * dpr; g.strokeStyle = PAINT.coast; g.stroke(coast);
  g.setLineDash([3 * dpr, 2.5 * dpr]); g.lineWidth = 0.9 * dpr; g.strokeStyle = PAINT.border;
  g.stroke(tilePath(sh.borders, [lon0, lon1, ty0, ty1, 1 / kL], kL, tx * S, ty * S, false)); g.setLineDash([]);
  // Grain du papier (une tuile fait 512 px : le motif tombe juste d'une tuile à l'autre).
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.55;
  g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, S, S);
  return c;
}

// ---------- Carte pixel ----------
// Trame ordonnée 4 × 4 : les limites entre deux tons s'emmêlent en damier, comme en pixel art.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const PIX = {
  // milieux naturels : clair, moyen, ombre ; la couleur de référence de la texture choisit le milieu
  ramps: { forest: ['#a7cb80', '#86b265', '#5f8d4c'], grass: ['#d5dc8f', '#b9c56f', '#92a356'], desert: ['#f3dea2', '#e3c682', '#c4a062'],
    red: ['#efbd84', '#d89d64', '#b0764a'], tundra: ['#dfe2c9', '#c2c8aa', '#9fa68a'], ice: ['#fbfcfc', '#e4edf2', '#c3d3dc'] },
  anchors: [['forest', '#a6c189'], ['grass', '#d2d89e'], ['desert', '#efdcab'], ['red', '#e8c391'], ['tundra', '#d9dcc8'], ['ice', '#f2f4f2']],
  sea: ['#86cdd0', '#68b4c2', '#579eb2', '#4a8aa3'], foam: '#eef8f3', waters: '#b4e0e0',
};
const RAMPS = Object.fromEntries(Object.entries(PIX.ramps).map(([k, v]) => [k, v.map(HEX)]));
const ANCH = PIX.anchors.map(([k, h]) => [k, HEX(h)]);
const SEA_PX = PIX.sea.map(HEX), FOAM = HEX(PIX.foam), NAT_PX = HEX(PIX.waters);

function pixelTile({ kL, P, S, tx, ty, detailed }, tex) {
  const n = S / P, m = n + 2, kP = kL / P; // n pixels de carte par tuile, une marge d'un pixel pour les voisins
  const lon0 = (tx * n) / kP, lon1 = ((tx + 1) * n) / kP, offs = worldOffsets(lon0 - 1 / kP, lon1 + 1 / kP);
  const [, g] = off(m, m, true);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const world = (o) => g.setTransform(kP, 0, 0, kP, o * kP - tx * n + 1, -ty * n + 1);
  const grab = (draw) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, m, m); for (const o of offs) { world(o); draw(); } return g.getImageData(0, 0, m, m).data; };
  const dep = grab(() => g.drawImage(tex.depth, -180, -90, 360, 180));
  const lan = grab(() => g.drawImage(tex.land, -180, -90, 360, 180));
  const sha = grab(() => g.drawImage(tex.shade, -180, -90, 360, 180));
  const wat = grab(() => g.drawImage(tex.waters, -180, -90, 360, 180));
  const sh = shapes(detailed), box = [lon0, lon1, (ty * n) / kP, ((ty + 1) * n) / kP, 2 / kP];
  const flat = (draw) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, m, m); draw(); return g.getImageData(0, 0, m, m).data; };
  const msk = flat(() => { g.fillStyle = '#000'; g.fill(tilePath(sh.rings, box, kP, tx * n - 1, ty * n - 1, true)); });
  const brd = flat(() => { g.lineWidth = 0.8; g.strokeStyle = '#000'; g.stroke(tilePath(sh.borders, box, kP, tx * n - 1, ty * n - 1, false)); });
  const land = new Uint8Array(m * m);
  for (let i = 0; i < m * m; i++) land[i] = msk[i * 4 + 3] > 127 ? 1 : 0;
  const out = g.createImageData(n, n), o = out.data;
  const put = (j, rgb) => { o[j * 4] = rgb[0]; o[j * 4 + 1] = rgb[1]; o[j * 4 + 2] = rgb[2]; o[j * 4 + 3] = 255; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y + 1) * m + x + 1, j = y * n + x;
    const gx = tx * n + x, gy = ty * n + y, th = BAYER[((gy & 3) * 4) + (gx & 3)]; // trame posée sur le monde
    const near = land[i + 1] + land[i - 1] + land[i + m] + land[i - m];
    if (land[i]) {
      const r = lan[i * 4], gg = lan[i * 4 + 1], b = lan[i * 4 + 2];
      let best = 'grass', bd = Infinity;
      for (const [k, a] of ANCH) { const dd = (r - a[0]) ** 2 + (gg - a[1]) ** 2 + (b - a[2]) ** 2; if (dd < bd) { bd = dd; best = k; } }
      const sd = sha[i * 4] / 255 + (th - 0.5) * 0.14;
      const coast = near < 4; // contour : le ton sombre de la matière (comme les navires fins)
      let rgb = RAMPS[best][coast ? 2 : sd > 0.7 ? 0 : sd > 0.3 ? 1 : 2];
      if (!coast && brd[i * 4 + 3] > 90 && (gx + gy) % 2 === 0) rgb = rgb.map((v) => v * 0.72);
      put(j, rgb);
    } else {
      const v = (dep[i * 4 + 3] ? dep[i * 4] / 255 : 0) + (th - 0.5) * 0.09;
      let rgb = SEA_PX[v > 0.62 ? 0 : v > 0.42 ? 1 : v > 0.22 ? 2 : 3];
      if (near) rgb = FOAM; // écume le long des côtes
      else if (wat[i * 4 + 3] > 30 && wat[i * 4] < 128 && (gx + gy) % 3 === 0) rgb = NAT_PX; // limite des eaux nationales en pointillé
      put(j, rgb);
    }
  }
  const [t, tg] = off(n, n);
  tg.putImageData(out, 0, 0);
  return t;
}

// ---------- Milieux naturels (cartes pixel fine et papier découpé) ----------
// Une couleur = un milieu, toujours le même (légende) : forêt, prairies et cultures, herbes sèches, désert, toundra,
// glace. La texture des milieux (tools/map/textures.py) garde, lissés, la verdure (rouge), la clarté (vert) et la
// glace (bleu) du satellite ; le relief n'y entre pas (il éclaire ou ombre la couleur, sans la changer).
const MILIEUX = ['Forêt', 'Cultures et prairies', 'Herbes sèches et maquis', 'Désert', 'Toundra', 'Glace et neige'];
const MIL = { forest: 0.03, dark: 0.165, farm: -0.03, dry: -0.095, tundraLat: 55, tundraGreen: 0.015 };
function milieu(r, g, b, lat) {
  if (b > 127) return 5;
  const gr = (r / 255) * 0.3 - 0.15, L = (g / 255) * 0.6, forest = gr > MIL.forest && L < MIL.dark;
  if (forest) return 0;
  if (Math.abs(lat) > MIL.tundraLat && gr < MIL.tundraGreen) return 4;
  return gr > MIL.farm ? 1 : gr > MIL.dry ? 2 : 3;
}

// ---------- Carte pixel fine ----------
// Le pixel deux fois plus petit que la carte pixel : chaque milieu en trois tons (versant éclairé, plat, versant à
// l'ombre), un trait de côte sombre d'un pixel, l'écume puis un anneau de haut-fond clair.
const FINE = {
  sea: ['#94d7d4', '#79c3ca', '#63adbf', '#5298b0', '#44819d'], cuts: [0.66, 0.5, 0.34, 0.2],
  foam: '#f2faf5', shallow: '#b3e3dc', waters: '#b4e0e0',
  // par milieu (ordre de MILIEUX) : éclairé, plat, à l'ombre
  land: [['#78b05e', '#5f9a4e', '#4a7f3f'], ['#bfdc88', '#a8cc72', '#8db25d'], ['#e4dc9a', '#d4ca85', '#b9ae6e'],
    ['#f8e8bb', '#efd9a2', '#dcc28a'], ['#d6dbc5', '#c2c8b0', '#a7ae95'], ['#ffffff', '#f2f6f8', '#d8e4ea']],
};
const FINE_SEA = FINE.sea.map(HEX), FINE_FOAM = HEX(FINE.foam), FINE_SHALLOW = HEX(FINE.shallow), FINE_NAT = HEX(FINE.waters);
const FINE_LAND = FINE.land.map((r) => r.map(HEX)), FINE_EDGE = FINE_LAND.map(([, , c]) => c.map((v) => v * 0.74));

function finePixelTile({ kL, P, S, tx, ty, detailed }, tex) {
  const M = 3, n = S / P, m = n + 2 * M, kP = kL / P; // marge de trois pixels : la distance à la côte
  const lon0 = (tx * n) / kP, lon1 = ((tx + 1) * n) / kP, offs = worldOffsets(lon0 - M / kP, lon1 + M / kP);
  const [, g] = off(m, m, true);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const world = (o) => g.setTransform(kP, 0, 0, kP, o * kP - tx * n + M, -ty * n + M);
  const grab = (draw) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, m, m); for (const o of offs) { world(o); draw(); } return g.getImageData(0, 0, m, m).data; };
  const dep = grab(() => g.drawImage(tex.depth, -180, -90, 360, 180));
  const mil = grab(() => g.drawImage(tex.milieux, -180, -90, 360, 180));
  const sha = grab(() => g.drawImage(tex.shade, -180, -90, 360, 180));
  const wat = grab(() => g.drawImage(tex.waters, -180, -90, 360, 180));
  const sh = shapes(detailed), box = [lon0, lon1, (ty * n) / kP, ((ty + 1) * n) / kP, (M + 1) / kP];
  const flat = (draw) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, m, m); draw(); return g.getImageData(0, 0, m, m).data; };
  const msk = flat(() => { g.fillStyle = '#000'; g.fill(tilePath(sh.rings, box, kP, tx * n - M, ty * n - M, true)); });
  const brd = flat(() => { g.lineWidth = 0.7; g.strokeStyle = '#000'; g.stroke(tilePath(sh.borders, box, kP, tx * n - M, ty * n - M, false)); });
  const land = new Uint8Array(m * m), dist = new Uint8Array(m * m).fill(9);
  for (let i = 0; i < m * m; i++) if (msk[i * 4 + 3] > 127) { land[i] = 1; dist[i] = 0; }
  for (let d = 1; d <= M; d++) { // distance à la terre, en pixels (4 voisins), jusqu'à M
    for (let y = 1; y < m - 1; y++) for (let x = 1; x < m - 1; x++) {
      const i = y * m + x;
      if (dist[i] === 9 && (dist[i - 1] === d - 1 || dist[i + 1] === d - 1 || dist[i - m] === d - 1 || dist[i + m] === d - 1)) dist[i] = d;
    }
  }
  const out = g.createImageData(n, n), o = out.data;
  const put = (j, rgb) => { o[j * 4] = rgb[0]; o[j * 4 + 1] = rgb[1]; o[j * 4 + 2] = rgb[2]; o[j * 4 + 3] = 255; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y + M) * m + x + M, j = y * n + x;
    const gx = tx * n + x, gy = ty * n + y, th = BAYER[((gy & 3) * 4) + (gx & 3)];
    if (land[i]) {
      const k = milieu(mil[i * 4], mil[i * 4 + 1], mil[i * 4 + 2], -gy / kP), sd = sha[i * 4] / 255 + (th - 0.5) * 0.1;
      const coast = !land[i + 1] || !land[i - 1] || !land[i + m] || !land[i - m];
      let rgb = coast ? FINE_EDGE[k] : FINE_LAND[k][sd > 0.66 ? 0 : sd > 0.36 ? 1 : 2];
      if (!coast && brd[i * 4 + 3] > 90 && (gx + gy) % 3 !== 0) rgb = FINE_EDGE[k]; // frontière : deux pixels sombres sur trois
      put(j, rgb);
    } else {
      const d = dist[i];
      if (d === 1) { put(j, FINE_FOAM); continue; }
      if (d === 2) { put(j, FINE_SHALLOW); continue; }
      const v = (dep[i * 4 + 3] ? dep[i * 4] / 255 : 0) + (th - 0.5) * 0.06, c = FINE.cuts;
      const band = v > c[0] ? 0 : v > c[1] ? 1 : v > c[2] ? 2 : v > c[3] ? 3 : 4;
      put(j, wat[i * 4 + 3] > 30 && wat[i * 4] < 128 && (gx + gy) % 3 === 0 ? FINE_NAT : FINE_SEA[band]);
    }
  }
  const [t, tg] = off(n, n);
  tg.putImageData(out, 0, 0);
  return t;
}

// ---------- Carte en papier découpé ----------
// Le monde en feuilles de papier superposées : chaque aplat de profondeur est une feuille posée sur la plus profonde,
// avec son ombre douce ; la terre est un carton plus épais (ombre portée sur la mer, tranche claire le long des côtes),
// embossé par le relief. Un carton de couleur par milieu naturel (la forêt en relief), mer en bleus francs, fibre du papier.
const PAPER = {
  sea: ['#bfe9ec', '#86d0de', '#4fb0cf', '#2f8bb8'], cuts: [0.62, 0.42, 0.22], // du haut-fond au grand large
  // un carton par milieu (ordre de MILIEUX) ; la forêt est un carton de plus, posé avec son ombre
  cards: ['#79b46c', '#bddb8f', '#e3d898', '#f5e0ab', '#d3d9c3', '#fafcfc'],
  emboss: 0.8, waters: 0.35,
};
// Un masque à bords doux : là où la valeur (canal choisi, 0–255) dépasse cut.
function soft(src, W, cut, ch = 0, k = 40) {
  const im = new ImageData(W, W), q = im.data;
  for (let i = 0; i < W * W; i++) { const v = src[i * 4 + 3] ? src[i * 4 + ch] : 0; q[i * 4 + 3] = Math.max(0, Math.min(255, (v - cut) * k + 128)); }
  return im;
}

function paperTile({ kL, S, tx, ty, dpr, ui, detailed }, tex) {
  // z : les ombres rapetissent quand on dézoome, pour ne pas boucher les détroits ni cerner les îlots.
  const u = ui * dpr, z = Math.max(0.55, Math.min(1, kL / dpr / 25)), M = Math.ceil(14 * u), W = S + 2 * M;
  const lon0 = (tx * S - M) / kL, lon1 = ((tx + 1) * S + M) / kL, offs = worldOffsets(lon0, lon1);
  const world = (gg, o) => gg.setTransform(kL, 0, 0, kL, o * kL - tx * S + M, -ty * S + M);
  const [c, g] = off(W, W), [rc, rg] = off(W, W, true), [lc, lg] = off(W, W);
  for (const x of [g, rg, lg]) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; }
  const grab = (img) => { rg.setTransform(1, 0, 0, 1, 0, 0); rg.clearRect(0, 0, W, W); for (const o of offs) { world(rg, o); rg.drawImage(img, -180, -90, 360, 180); } rg.setTransform(1, 0, 0, 1, 0, 0); return rg.getImageData(0, 0, W, W).data; };
  // Une feuille : le masque mis à la couleur, posé avec son ombre.
  const sheet = (im, fill, shadow) => {
    lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, W, W); lg.putImageData(im, 0, 0);
    lg.globalCompositeOperation = 'source-in'; lg.fillStyle = fill; lg.fillRect(0, 0, W, W); lg.globalCompositeOperation = 'source-over';
    g.save(); Object.assign(g, shadow); g.drawImage(lc, 0, 0); g.restore();
  };
  const sh = (a, ox, oy, b) => ({ shadowColor: `rgba(24,54,72,${a})`, shadowOffsetX: ox * u, shadowOffsetY: oy * u, shadowBlur: b * u });
  // Mer : la feuille du grand large, puis chaque feuille moins profonde par-dessus, avec son ombre.
  g.fillStyle = PAPER.sea[3]; g.fillRect(0, 0, W, W);
  const dep = grab(tex.depth);
  [2, 1, 0].forEach((b) => sheet(soft(dep, W, PAPER.cuts[b] * 255), PAPER.sea[b], sh(0.22, 0.6 * z, 1 * z, 3.5 * z)));
  g.globalAlpha = PAPER.waters;
  for (const o of offs) { world(g, o); g.drawImage(tex.waters, -180, -90, 360, 180); }
  g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0);
  // Terre : le carton, son ombre portée sur la mer.
  const shp = shapes(detailed), ty0 = (ty * S - M) / kL, ty1 = ((ty + 1) * S + M) / kL;
  const landP = tilePath(shp.rings, [lon0, lon1, ty0, ty1, 0], kL, tx * S - M, ty * S - M, true);
  const coast = tilePath(shp.coast, [lon0, lon1, ty0, ty1, 2 / kL], kL, tx * S - M, ty * S - M, false);
  g.save(); Object.assign(g, sh(0.42, 1.8 * z, 3 * z, 6 * z)); g.fillStyle = PAPER.cards[1]; g.fill(landP); g.restore();
  g.save(); g.clip(landP);
  // Les milieux en aplats de carton, la forêt sur un carton de plus avec son ombre.
  const mil = grab(tex.milieux), cards = rg.createImageData(W, W), cq = cards.data, wood = new ImageData(W, W), wq = wood.data;
  const CARD = PAPER.cards.map(HEX);
  for (let Y = 0, i = 0; Y < W; Y++) {
    const lat = -(ty * S - M + Y) / kL;
    for (let X = 0; X < W; X++, i++) {
      const k = milieu(mil[i * 4], mil[i * 4 + 1], mil[i * 4 + 2], lat), q = CARD[k === 0 ? 1 : k];
      cq[i * 4] = q[0]; cq[i * 4 + 1] = q[1]; cq[i * 4 + 2] = q[2]; cq[i * 4 + 3] = 255;
      if (k === 0) wq[i * 4 + 3] = 255;
    }
  }
  rg.putImageData(cards, 0, 0); g.drawImage(rc, 0, 0);
  sheet(wood, PAPER.cards[0], { shadowColor: 'rgba(30,60,30,0.35)', shadowOffsetX: 0.7 * u * z, shadowOffsetY: 1.1 * u * z, shadowBlur: 2 * u * z });
  // Relief : le carton embossé (le relief ombré en lumière douce).
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = PAPER.emboss; g.filter = 'contrast(240%)';
  for (const o of offs) { world(g, o); g.drawImage(tex.shade, -180, -90, 360, 180); }
  g.filter = 'none'; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0);
  g.lineWidth = 3.2 * u * z; g.strokeStyle = 'rgba(255,252,242,0.9)'; g.stroke(coast); // tranche claire du carton
  g.restore();
  g.lineWidth = 0.7 * u; g.strokeStyle = 'rgba(70,90,92,0.55)'; g.stroke(coast);
  g.setLineDash([1.2 * u, 2.2 * u]); g.lineCap = 'round'; g.lineWidth = 1.1 * u; g.strokeStyle = 'rgba(120,96,60,0.55)';
  g.stroke(tilePath(shp.borders, [lon0, lon1, ty0, ty1, 1 / kL], kL, tx * S - M, ty * S - M, false)); g.setLineDash([]);
  // Fibre du papier, puis la tuile découpée dans la grande toile (la marge porte les ombres venues d'à côté).
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.3;
  g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, W, W);
  const [t, tg] = off(S, S);
  tg.drawImage(c, -M, -M);
  return t;
}

// ---------- Carte politique ----------
// Une couleur par pays ; les membres d'une même alliance (data/alliances.js) dans des tons de la même famille, les pays
// sans alliance en couleurs sourdes. Deux voisins n'ont jamais le même ton. Les territoires disputés en neutre hachuré,
// cernés de tirets (la convention des atlas) : la carte ne prend pas parti. La mer reste neutre : ses teintes ont déjà
// un sens (zones fragiles, piraterie, glaces).
const POL = {
  sea: ['#e2f2f5', '#d3eaf0', '#c4e0ea', '#b5d6e4'], cuts: [0.62, 0.42, 0.22], // du haut-fond au grand large
  waters: 0.6, base: '#ebe5d3', relief: 0.25,
  // tons d'une famille : décalage de teinte, de saturation, de clarté
  tones: [[0, 0, 0], [-6, 6, -6], [6, -8, 5], [0, 8, -10]],
  disputed: '#f2efe9', hatch: 'rgba(92,92,92,0.42)', disputedEdge: 'rgba(70,70,70,0.7)',
};
const hsl = (h, s, l) => { // → [r, g, b]
  s /= 100; l /= 100;
  const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return [f(0), f(8), f(4)];
};
let POLI = null;
function politics() {
  if (POLI) return POLI;
  const fam = COUNTRIES.map((c) => ALLIANCES.findIndex((a) => a.codes.includes(c.c || c.n)));
  const near = COUNTRIES.map(() => []);
  const { PAYS, VOISINS } = countryShapes;
  for (const pr of VOISINS.split(',')) { const [a, b] = pr.split('-').map(Number); near[a].push(b); near[b].push(a); }
  // Les grands pays choisissent d'abord ; chacun prend le premier ton qu'aucun voisin de sa famille n'a déjà (le ton
  // de la famille d'abord, les autres pour les voisins ; les pays sans alliance partent chacun d'une couleur).
  const tone = new Int8Array(COUNTRIES.length).fill(-1);
  for (const i of COUNTRIES.map((_, i) => i).sort((a, b) => COUNTRIES[b].a - COUNTRIES[a].a)) {
    const n = fam[i] < 0 ? UNALIGNED.length : POL.tones.length, used = new Set(near[i].filter((j) => fam[j] === fam[i]).map((j) => tone[j]));
    let t = fam[i] < 0 ? i % n : 0;
    for (let k = 0; k < n && used.has(t); k++) t = (t + 1) % n;
    tone[i] = t;
  }
  const rgb = COUNTRIES.map((_, i) => {
    if (fam[i] < 0) return hsl(...UNALIGNED[tone[i]]);
    const a = ALLIANCES[fam[i]], [dh, ds, dl] = POL.tones[tone[i]];
    return hsl(a.h + dh, Math.max(0, a.s + ds), a.l + dl);
  });
  const css = rgb.map(([r, g, b]) => `rgb(${r},${g},${b})`);
  const disputed = new Set(COUNTRIES.map((c, i) => (DISPUTED.includes(c.c || c.n) ? i : -1)).filter((i) => i >= 0));
  // Contours des pays, chacun avec sa boîte.
  const shapesOf = PAYS.split('|').map((e) => { const at = e.indexOf(':'); return { i: +e.slice(0, at), rings: decode(e.slice(at + 1)).map(boxed) }; });
  for (const sh of shapesOf) Object.assign(sh, { x0: Math.min(...sh.rings.map((r) => r.x0)), x1: Math.max(...sh.rings.map((r) => r.x1)), y0: Math.min(...sh.rings.map((r) => r.y0)), y1: Math.max(...sh.rings.map((r) => r.y1)) });
  const litiges = countryShapes.LITIGES.split(';').map((r) => boxed(decode(r)[0]));
  // Pays disputés déjà dans la couche des litiges (Sahara occidental, Chypre du Nord…) : un seul trait de tirets.
  const inLitige = (c) => litiges.some((r) => c.x >= r.x0 && c.x <= r.x1 && -c.y >= r.y0 && -c.y <= r.y1);
  const edged = new Set([...disputed].filter((i) => !inLitige(COUNTRIES[i])));
  return (POLI = { css, shapesOf, disputed, edged, litiges });
}

function politicalTile({ kL, S, tx, ty, dpr, ui, detailed }, tex) {
  const u = ui * dpr, P = politics();
  const [c, g] = off(S, S), [rc, rg] = off(S, S, true);
  const lon0 = (tx * S) / kL, lon1 = ((tx + 1) * S) / kL, offs = worldOffsets(lon0, lon1);
  const ty0 = (ty * S) / kL, ty1 = ((ty + 1) * S) / kL;
  const world = (gg, o) => gg.setTransform(kL, 0, 0, kL, o * kL - tx * S, -ty * S);
  for (const x of [g, rg]) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; }
  // Mer : la profondeur en quatre aplats très clairs, puis les eaux nationales (le calque de la carte classique).
  for (const o of offs) { world(rg, o); rg.drawImage(tex.depth, -180, -90, 360, 180); }
  rg.setTransform(1, 0, 0, 1, 0, 0);
  const d = rg.getImageData(0, 0, S, S), px = d.data, pu = new Uint32Array(px.buffer);
  const [c1, c2, c3] = POL.cuts.map((x) => x * 255), flat = POL.sea.map((x) => rgba(HEX(x), 1));
  for (let i = 0; i < S * S; i++) { const x = px[i * 4 + 3] ? px[i * 4] : 0; pu[i] = flat[x > c1 ? 0 : x > c2 ? 1 : x > c3 ? 2 : 3]; }
  rg.putImageData(d, 0, 0); g.drawImage(rc, 0, 0);
  g.globalAlpha = POL.waters;
  for (const o of offs) { world(g, o); g.drawImage(tex.waters, -180, -90, 360, 180); }
  g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0);
  // Terre : chaque pays à sa couleur, découpé sur les côtes du jeu. Un trait épais de chaque pays d'abord (il comble
  // l'écart entre ses contours simplifiés et les côtes), puis les aplats par-dessus.
  const sh = shapes(detailed), box = [lon0, lon1, ty0, ty1, 0.2];
  const land = tilePath(sh.rings, [lon0, lon1, ty0, ty1, 0], kL, tx * S, ty * S, true);
  const coast = tilePath(sh.coast, [lon0, lon1, ty0, ty1, 2 / kL], kL, tx * S, ty * S, false);
  g.save(); g.clip(land);
  g.fillStyle = POL.base; g.fillRect(0, 0, S, S);
  const here = [];
  for (const o of worldOffsets(lon0 - 0.2, lon1 + 0.2)) {
    for (const s of P.shapesOf) if (!(s.x1 + o < lon0 - 0.2 || s.x0 + o > lon1 + 0.2 || s.y1 < ty0 - 0.2 || s.y0 > ty1 + 0.2)) here.push(s);
  }
  const shown = [...new Set(here)];
  const paths = shown.map((s) => [P.disputed.has(s.i) ? POL.disputed : P.css[s.i], tilePath(s.rings, box, kL, tx * S, ty * S, true)]);
  g.lineJoin = 'round'; g.lineWidth = 10 * u;
  for (const [col, p] of paths) { g.strokeStyle = col; g.stroke(p); }
  for (const [col, p] of paths) { g.fillStyle = col; g.fill(p); }
  // Territoires disputés : zones de la couche des litiges et pays disputés, en neutre, hachures calées sur le monde.
  const zone = tilePath(P.litiges, box, kL, tx * S, ty * S, true);
  const edge = new Path2D(zone);
  for (const s of shown) {
    if (!P.disputed.has(s.i)) continue;
    const p = tilePath(s.rings, box, kL, tx * S, ty * S, true);
    zone.addPath(p);
    if (P.edged.has(s.i)) edge.addPath(p);
  }
  g.fillStyle = POL.disputed; g.fill(zone);
  g.save(); g.clip(zone); g.beginPath();
  const sp = Math.max(4, Math.round(6 * u));
  for (let k = -(((tx + ty) * S) % sp + sp) % sp; k < 2 * S; k += sp) { g.moveTo(k, 0); g.lineTo(k - S, S); }
  g.lineWidth = 0.9 * u; g.strokeStyle = POL.hatch; g.stroke(); g.restore();
  // Relief discret (lumière douce), liseré clair le long des côtes.
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = POL.relief;
  for (const o of offs) { world(g, o); g.drawImage(tex.shade, -180, -90, 360, 180); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0);
  g.lineWidth = 2.4 * u; g.strokeStyle = 'rgba(255,255,255,0.45)'; g.stroke(coast);
  g.restore();
  // Frontières : un filet blanc et un trait d'encre fin ; côtes à l'encre.
  const borders = tilePath(sh.borders, [lon0, lon1, ty0, ty1, 1 / kL], kL, tx * S, ty * S, false);
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.lineWidth = 2.2 * u; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.stroke(borders);
  g.lineWidth = 0.7 * u; g.strokeStyle = 'rgba(64,56,48,0.6)'; g.stroke(borders);
  g.lineWidth = 0.9 * u; g.strokeStyle = 'rgba(40,66,84,0.8)'; g.stroke(coast);
  // Limites des territoires disputés en tirets, sur la terre seulement (la côte garde son trait).
  g.save(); g.clip(land); g.setLineDash([3 * u, 2.5 * u]); g.lineWidth = 1 * u; g.strokeStyle = POL.disputedEdge; g.stroke(edge); g.restore();
  return c;
}

// Légende des cartes qui en ont une (☰ → Affichage, sous le style de carte) : [couleur, nom, hachures].
export function mapKey(st) {
  if (st === 'fine') return FINE.land.map(([, flat], k) => [flat, MILIEUX[k]]);
  if (st === 'paper') return PAPER.cards.map((card, k) => [card, MILIEUX[k]]);
  if (st !== 'political') return [];
  const css = ([h, s, l]) => `hsl(${h} ${s}% ${l}%)`;
  return [...ALLIANCES.map((a) => [css([a.h, a.s, a.l]), a.n]), [css(UNALIGNED[0]), 'Sans alliance'], [POL.disputed, 'Territoires disputés', true]];
}
