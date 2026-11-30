// Peinture d'une tuile des cartes peinte et pixel (ui/mapstyle.js les commande, les garde et les pose). Ce module ne
// touche ni la page ni la carte : il reçoit tout ce qu'il lui faut (zoom, position, taille de l'interface, textures)
// et rend une toile. Il tourne ainsi dans les travailleurs de fond (ui/maptiles-worker.js), à côté de la boucle du
// jeu, ou sur la page même quand le navigateur n'a pas de travailleurs (secours).
import { LAND_DETAILED, LAND_COARSE } from '../data/world.js';
import { BORDERS } from '../data/countries.js';

// Textures tirées de NASA Blue Marble (domaine public) par tools/map/textures.py, et celles qu'il faut à chaque style.
export const TEX = { depth: 'cartes/profondeur.jpg', land: 'cartes/terre.jpg', relief: 'cartes/relief.jpg', shade: 'cartes/ombre.jpg' };
export const NEED = { painted: ['depth', 'land', 'relief'], pixel: ['depth', 'land', 'shade'] };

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

// Une tuile : job = { st (painted | pixel), kL (pixels de l'écran par degré), S (côté en pixels de l'écran),
// P (pixel de la carte pixel), tx, ty (rang de la tuile, posée sur le monde), dpr, ui (taille de l'interface),
// detailed (côtes détaillées) } ; tex = { depth, land, relief, shade, waters } (images ou ImageBitmap).
export function paintTile(job, tex) {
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
