// Eaux nationales (≤ 200 milles des côtes) et leur limite avec les eaux internationales. Deux formes : l'image douce
// que lisent les cartes à fond peint (ui/maptiles.js), et un contour net pour la carte classique (choix du propriétaire,
// 2026-12-22 : une bande côtière franche et un filet, plus de flou).
import { WATERS } from '../data/countries.js';

const W = 720, H = 360; // la grille des eaux : un demi-degré par case

export function buildWaters() {
  const owner = new Uint8Array(W * H);
  const v = WATERS.split(',').map(Number);
  let i = 0;
  for (let k = 0; k < v.length; k += 2) { owner.fill(v[k], i, i + v[k + 1]); i += v[k + 1]; }
  return { canvas: softImage(owner), ...contour(owner) };
}

function softImage(owner) {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  const img = g.createImageData(W, H);
  for (let c = 0; c < W * H; c++) {
    const row = (c / W) | 0, col = c % W;
    let a = 0, rgb = [255, 255, 255];
    if (owner[c]) a = 80;
    else {
      // Case des eaux internationales qui touche des eaux nationales : trait de limite.
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const r = row + dr;
        if (r >= 0 && r < H && owner[r * W + (col + dc + W) % W]) { a = 60; rgb = [30, 58, 85]; break; }
      }
    }
    img.data.set([rgb[0], rgb[1], rgb[2], a], c * 4);
  }
  g.putImageData(img, 0, 0);
  // Agrandi et adouci pour éviter l'effet d'escalier de la grille.
  const smooth = document.createElement('canvas');
  smooth.width = W * 4; smooth.height = H * 4;
  const sg = smooth.getContext('2d');
  sg.imageSmoothingEnabled = true;
  if ('filter' in sg) sg.filter = 'blur(3px)';
  sg.drawImage(canvas, 0, 0, W * 4, H * 4);
  return smooth;
}

// Contour (carrés marchants sur la grille adoucie), en coordonnées du monde (x = longitude, y = −latitude), sur un tour
// du monde exactement (de −180,25° à 179,75°) : near, les eaux nationales à remplir (règle « evenodd ») ; line, leur limite.
function contour(owner) {
  const a = Float32Array.from(owner, (o) => (o ? 1 : 0)), b = new Float32Array(W * H);
  for (let p = 0; p < 3; p++) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) b[y * W + x] = (a[y * W + (x + W - 1) % W] + a[y * W + x] * 2 + a[y * W + (x + 1) % W]) / 4;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = (b[Math.max(0, y - 1) * W + x] + b[y * W + x] * 2 + b[Math.min(H - 1, y + 1) * W + x]) / 4;
  }
  // Colonnes : la dernière du monde, les W colonnes, et une colonne vide de chaque côté, à la même place que sa voisine :
  // les formes se ferment au bord par un trait droit, que la limite dessinée laisse de côté.
  const N = W + 3, val = (c, r) => (c <= 0 || c > W + 1 ? 0 : a[r * W + (c - 2 + W) % W]);
  const X = (c) => -180 + (Math.max(1, Math.min(W + 1, c)) - 2 + 0.5) / 2, Y = (r) => -90 + (r + 0.5) / 2;
  const links = new Map(), at = new Map();
  const point = (key, c0, r0, c1, r1) => {
    if (!at.has(key)) { const v0 = val(c0, r0), t = (0.5 - v0) / (val(c1, r1) - v0); at.set(key, [X(c0) + (X(c1) - X(c0)) * t, Y(r0) + (Y(r1) - Y(r0)) * t]); }
    return key;
  };
  const link = (p, q) => { for (const [k, n] of [[p, q], [q, p]]) (links.get(k) || links.set(k, []).get(k)).push(n); };
  for (let r = 0; r < H - 1; r++) for (let c = 0; c < N - 1; c++) {
    const on = [val(c, r), val(c + 1, r), val(c + 1, r + 1), val(c, r + 1)].map((v) => v > 0.5), cut = [];
    if (on[0] !== on[1]) cut.push(point((r * N + c) * 2, c, r, c + 1, r));
    if (on[1] !== on[2]) cut.push(point((r * N + c + 1) * 2 + 1, c + 1, r, c + 1, r + 1));
    if (on[2] !== on[3]) cut.push(point(((r + 1) * N + c) * 2, c, r + 1, c + 1, r + 1));
    if (on[3] !== on[0]) cut.push(point((r * N + c) * 2 + 1, c, r, c, r + 1));
    for (let k = 0; k + 1 < cut.length; k += 2) link(cut[k], cut[k + 1]);
  }
  const near = new Path2D(), line = new Path2D(), rim = (x) => x <= X(1) + 1e-6 || x >= X(W + 1) - 1e-6;
  for (const start of links.keys()) {
    let cur = start, prev = null, pen = false;
    while (cur !== undefined) {
      const [x, y] = at.get(cur);
      if (prev) near.lineTo(x, y); else near.moveTo(x, y);
      if (prev && !(rim(prev[0]) && rim(x))) { if (!pen) line.moveTo(prev[0], prev[1]); line.lineTo(x, y); pen = true; } else pen = false;
      prev = [x, y];
      const next = links.get(cur)?.pop();
      if (next === undefined) break;
      const back = links.get(next); back.splice(back.indexOf(cur), 1);
      cur = next;
    }
    near.closePath();
  }
  return { near, line };
}
