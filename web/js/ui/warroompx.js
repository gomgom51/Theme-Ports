// Le QG stratégique en pixel art, vu d'en haut (choix du propriétaire, 2026-12-21 : « une pièce à part, les options sur une
// grande table, le point de vue change ») : le sol de la pièce, les dossiers des fauteuils, et la grande table, dont le
// plateau reçoit les papiers de l'onglet (ui/warroom.js). La matière suit le niveau du bureau (officepx.js), la nuit la
// liste noire. Deux plateaux : une carte marine sous verre ('chart') ou un cuir vert doré au fer ('leather').
// paintWarRoom() peint au pixel du dessin (W × H) ; le panneau l'agrandit sans lissage, comme le bureau.
import { ramp } from './pixelship.js';
import { BAYER } from './pixel.js';

const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;

// ---------- Couleurs (entiers RGBA petit-boutistes, pour ImageData) ----------
const ints = new Map();
const I = (h) => {
  let v = ints.get(h);
  if (v === undefined) {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
    v = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; ints.set(h, v);
  }
  return v;
};
const mixI = (a, b, k) => {
  const r = (a & 255) + (((b & 255) - (a & 255)) * k), g = ((a >>> 8) & 255) + ((((b >>> 8) & 255) - ((a >>> 8) & 255)) * k);
  const bl = ((a >>> 16) & 255) + ((((b >>> 16) & 255) - ((a >>> 16) & 255)) * k);
  return ((255 << 24) | (Math.round(bl) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
};
const rampCache = new Map();
const RP = (h) => { let v = rampCache.get(h); if (!v) { v = ramp(h).map(I); rampCache.set(h, v); } return v; };
const DEEP = I('#0b1218'), WARM = I('#fff1c8'), INK = I('#121b21');

// ---------- Bruit (taches, veines, grain) : le même dessin à chaque fois ----------
const hash = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 7) * 0.3 + noise(x * 4.3, y * 4.3, s + 13) * 0.15;

// ---------- La matière de chaque niveau (tier 0 à 4, comme les pièces du bureau) ----------
// floor : le sol ; wood : le cadre de la table ; inlay : son filet ; chair : le dossier des fauteuils.
const LOOKS = [
  { floor: 'concrete', base: '#6b6f70', wood: '#9a7448', inlay: '#5e4428', chair: '#5f666c' }, // l'atelier
  { floor: 'planks', base: '#b89466', wood: '#86602f', inlay: '#e8dcc0', chair: '#3d6c97' }, // le port de pêche
  { floor: 'herring', base: '#7a5434', wood: '#5a3820', inlay: '#c9a24a', chair: '#2a3c5a' }, // le phare au couchant
  { floor: 'carpet', base: '#2a3f7c', wood: '#6e2a1a', inlay: '#d8a83a', chair: '#2c4c9e' }, // l'étage de direction
  { floor: 'marble', base: '#e6e3dc', wood: '#24272c', inlay: '#c8ccd2', chair: '#ece6da' }, // au-dessus des nuages
];
const TOPS = { chart: '#e2cfa0', leather: '#2f5a3f' };

/**
 * o : W, H (pixels du dessin), tier (0..4), shadow (liste noire : la nuit), top ('chart' | 'leather'), pawns (couleurs
 * des compagnies : leurs pions sur la carte). Renvoie { img, table: { x, y, w, h } } : le plateau, en pixels du dessin.
 */
export function paintWarRoom(o) {
  const W = Math.max(64, o.W | 0), H = Math.max(64, o.H | 0);
  const L = LOOKS[Math.max(0, Math.min(LOOKS.length - 1, o.tier | 0))];
  const buf = new Uint32Array(W * H);
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = c; };
  const get = (x, y) => buf[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
  const rect = (x, y, w, h, c) => { for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) buf[j * W + i] = c; };
  const shade = (x, y, k, to = DEEP) => { if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = mixI(buf[y * W + x], to, k); };

  // ---------- Le sol ----------
  const F = RP(L.base);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c;
    if (L.floor === 'concrete') {
      const n = fbm(x / 22, y / 22, 3), g = hash(x, y, 5);
      c = n > 0.62 ? F[1] : n > 0.36 ? F[2] : F[3];
      if (g > 0.93) c = F[1]; else if (g < 0.05) c = F[3];
      if (y % 64 === 0 || x % 96 === 0) c = F[1]; // joints de dalle
    } else if (L.floor === 'planks') {
      const row = Math.floor(y / 7), off = (row * 37) % 50, seam = (x + off) % 50 === 0 || y % 7 === 0;
      const g = noise(x / 9, row * 3.1, 11);
      c = seam ? F[1] : g > 0.62 ? F[3] : g < 0.3 ? F[1] : F[2];
      if (!seam && hash(x, y, 9) > 0.96) c = F[1];
    } else if (L.floor === 'herring') {
      const u = x + y, v = x - y, band = Math.floor(u / 10), k = ((band & 1) ? v : -v) + band * 7, cell = ((k % 30) + 30) % 30;
      const g = noise(x / 6, y / 6, band);
      c = cell === 0 || ((u % 10) + 10) % 10 === 0 ? F[0] : g > 0.6 ? F[3] : g < 0.32 ? F[1] : F[2];
    } else if (L.floor === 'carpet') {
      const g = hash(x, y, 21), d = (x % 12) + (y % 12), dd = Math.abs((x % 12) - 6) + Math.abs((y % 12) - 6);
      c = dd === 5 ? mixI(F[2], I('#d8a83a'), 0.35) : g > 0.85 ? F[3] : g < 0.12 ? F[1] : F[2];
      if (d === 0) c = I('#d8a83a');
    } else { // marbre blanc veiné
      const vein = Math.abs(Math.sin((x * 0.05 + y * 0.09) + fbm(x / 40, y / 40, 17) * 6));
      c = vein < 0.05 ? F[1] : vein < 0.12 ? mixI(F[2], F[1], 0.4) : hash(x, y, 4) > 0.94 ? F[3] : F[2];
      if (x % 80 === 0 || y % 80 === 0) c = mixI(F[2], F[1], 0.5);
    }
    buf[y * W + x] = c;
  }

  // ---------- La table ----------
  const m = Math.max(28, Math.round(Math.min(W, H) * 0.05)), RIM = 11, R0 = 10;
  const tx = m, ty = m, tw = W - 2 * m, th = H - 2 * m;
  const inTable = (x, y, inset = 0, r = R0) => {
    const x0 = tx + inset, y0 = ty + inset, x1 = tx + tw - 1 - inset, y1 = ty + th - 1 - inset, rr = Math.max(0, r - inset);
    if (x < x0 || y < y0 || x > x1 || y > y1) return false;
    const cx = x < x0 + rr ? x0 + rr : x > x1 - rr ? x1 - rr : x, cy = y < y0 + rr ? y0 + rr : y > y1 - rr ? y1 - rr : y;
    return (x - cx) ** 2 + (y - cy) ** 2 <= rr * rr + 0.5;
  };
  // Les fauteuils autour (leur dossier dépasse de la table), puis l'ombre de la table sur le sol.
  // Un fauteuil vu d'en haut : son dossier (cadre de bois, capitonnage) dépasse de la table, les accoudoirs de chaque côté.
  const C = RP(L.chair), FW = RP(L.wood), cw = 44, ch = Math.min(m - 6, 18), seats = Math.max(2, Math.floor((tw - 60) / 96));
  const chair = (cx, cy, horiz, flip) => {
    const w = horiz ? cw : ch, hh = horiz ? ch : cw, x0 = Math.round(cx - w / 2), y0 = Math.round(cy - hh / 2);
    for (let j = -1; j <= hh; j++) for (let i = -1; i <= w; i++) shade(x0 + i + 2, y0 + j + 3, 0.12); // son ombre
    for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) {
      const ex = Math.min(i, w - 1 - i), ey = Math.min(j, hh - 1 - j);
      if (ex + ey < 3) continue; // coins arrondis
      const a = horiz ? i : j, b = horiz ? (flip ? hh - 1 - j : j) : (flip ? w - 1 - i : i), along = horiz ? w : hh;
      const frame = ex < 2 || ey < 2, outer = ex === 0 || ey === 0;
      let c;
      if (outer) c = mixI(FW[0], INK, 0.4);
      else if (frame) c = b < 3 ? FW[3] : FW[1];
      else {
        const tuft = (a % 7 === 3 && b % 5 === 2); // capitons
        c = tuft ? C[0] : b < 4 ? C[3] : C[2];
        if (a < 4 || a > along - 5) c = C[1];
      }
      put(x0 + i, y0 + j, c);
    }
  };
  for (let s = 0; s < seats; s++) {
    const cx = tx + 30 + ((tw - 60) * (s + 0.5)) / seats;
    chair(cx, ty - ch / 2 + 2, true, false); chair(cx, ty + th + ch / 2 - 2, true, true);
  }
  chair(tx - ch / 2 + 2, ty + th / 2, false, false); chair(tx + tw + ch / 2 - 2, ty + th / 2, false, true);
  for (let y = ty; y < Math.min(H, ty + th + 6); y++) for (let x = tx; x < Math.min(W, tx + tw + 5); x++) {
    if (!inTable(x, y) && inTable(x - 4, y - 5)) shade(x, y, 0.45);
  }
  // Le cadre de bois (ou de marbre noir), lumière en haut à gauche, un filet doré, ombre en bas à droite.
  const Wd = RP(L.wood), inlay = I(L.inlay);
  for (let y = ty; y < ty + th; y++) for (let x = tx; x < tx + tw; x++) {
    if (!inTable(x, y)) continue;
    if (inTable(x, y, RIM)) continue;
    let c;
    if (!inTable(x, y, 1)) c = mixI(Wd[0], INK, 0.4); // contour
    else if (inTable(x, y, RIM - 1)) c = Wd[0]; // bord intérieur, contre le plateau
    else if (inTable(x, y, 4) && !inTable(x, y, 5)) c = inlay; // le filet
    else {
      // le fil du bois suit chaque côté ; lumière sur le bord haut et gauche, ombre en bas et à droite
      const side = Math.min(y - ty, ty + th - 1 - y) < Math.min(x - tx, tx + tw - 1 - x) ? 'h' : 'v';
      const g = L.floor === 'marble' ? hash(x, y, 8) : side === 'h' ? noise(x / 13, y * 0.9, 31) : noise(x * 0.9, y / 13, 37);
      const lit = (side === 'h' && y < ty + 3) || (side === 'v' && x < tx + 3), dim = (side === 'h' && y > ty + th - 4) || (side === 'v' && x > tx + tw - 4);
      c = lit ? Wd[3] : dim ? Wd[1] : g > 0.64 ? Wd[1] : g < 0.22 ? Wd[3] : Wd[2];
    }
    buf[y * W + x] = c;
  }

  // ---------- Le plateau ----------
  const px0 = tx + RIM, py0 = ty + RIM, pw = tw - 2 * RIM, ph = th - 2 * RIM;
  const top = o.top === 'leather' ? 'leather' : 'chart';
  const T = RP(TOPS[top]);
  const inside = (x, y) => inTable(x, y, RIM);
  if (top === 'chart') paintChart(); else paintLeather();

  function paintChart() {
    const sea = I('#d7d6b8'), seaDeep = I('#c3cdb8'), land = I('#e9d4a0'), landDk = I('#dcc28a'), coast = I('#7a5a34'), hatch = I('#8fb0ad');
    const isLand = (x, y) => fbm(x / 140, y / 110, 41) > 0.6;
    for (let y = py0; y < py0 + ph; y++) for (let x = px0; x < px0 + pw; x++) {
      if (!inside(x, y)) continue;
      const l = isLand(x, y);
      let c;
      if (l) {
        const edge = !isLand(x - 1, y) || !isLand(x + 1, y) || !isLand(x, y - 1) || !isLand(x, y + 1);
        c = edge ? coast : fbm(x / 18, y / 18, 3) > 0.66 ? landDk : land;
        if (!edge && (x + y) % 5 === 0 && fbm(x / 30, y / 30, 9) > 0.62) c = landDk; // relief hachuré
      } else {
        let near = false;
        for (let d = 2; d <= 5 && !near; d++) near = isLand(x - d, y) || isLand(x + d, y) || isLand(x, y - d) || isLand(x, y + d);
        c = near && y % 3 === 0 ? hatch : fbm(x / 80, y / 80, 5) > 0.64 ? seaDeep : sea;
      }
      // taches du vieux papier
      const st = fbm(x / 34, y / 34, 77);
      if (st > 0.72) c = mixI(c, I('#b89a62'), 0.14 + bay(x, y) * 0.08);
      buf[y * W + x] = c;
    }
    // Quadrillage (latitudes, longitudes) en pointillés.
    for (let y = py0; y < py0 + ph; y++) for (let x = px0; x < px0 + pw; x++) {
      if (!inside(x, y)) continue;
      const gx = (x - px0) % 64 === 32, gy = (y - py0) % 64 === 32;
      if ((gx && y % 3) || (gy && x % 3)) buf[y * W + x] = mixI(buf[y * W + x], I('#8a6a40'), 0.45);
    }
    // Rose des vents, en bas à droite, et ses lignes de rhumb sur toute la carte.
    const rx = px0 + pw - 70, ry = py0 + ph - 62, rr = 36;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
      for (let t = rr + 4; t < 2000; t += 1) {
        const x = Math.round(rx + dx * t), y = Math.round(ry + dy * t);
        if (x < px0 || y < py0 || x >= px0 + pw || y >= py0 + ph) break;
        if (inside(x, y) && t % 4 < 2) buf[y * W + x] = mixI(buf[y * W + x], k % 2 ? I('#9a7a4a') : I('#a0473a'), 0.55);
      }
    }
    rose(rx, ry, rr);
    // Le compas à pointes sèches, la loupe, les pions des compagnies.
    dividers(px0 + 40, py0 + ph - 30);
    loupe(px0 + pw - 150, py0 + ph - 34);
    (o.pawns || []).slice(0, 6).forEach((col, i) => pawn(px0 + 60 + i * 37 + (i % 2) * 9, py0 + ph - 72 + (i % 2) * 14, col));
    // Le verre sur la carte : deux reflets en biais.
    for (let y = py0; y < py0 + ph; y++) for (let x = px0; x < px0 + pw; x++) {
      if (!inside(x, y)) continue;
      const d = (x - px0) + (y - py0) * 1.6, band = ((d % 520) + 520) % 520;
      if ((band > 40 && band < 62) || (band > 70 && band < 76)) { if (bay(x, y) < 0.5) buf[y * W + x] = mixI(buf[y * W + x], I('#ffffff'), 0.1); }
    }
  }

  function paintLeather() {
    const gold = I('#c9a24a'), goldDk = I('#8a6a2a');
    for (let y = py0; y < py0 + ph; y++) for (let x = px0; x < px0 + pw; x++) {
      if (!inside(x, y)) continue;
      const g = hash(x, y, 51), p = fbm(x / 70, y / 70, 61) - 0.5 + (bay(x, y) - 0.5) * 0.12;
      let c = p > 0.1 ? mixI(T[2], T[1], Math.min(1, (p - 0.1) * 2.5)) : p < -0.12 ? mixI(T[2], T[3], Math.min(0.6, (-0.12 - p) * 2.5)) : T[2];
      if (g > 0.93) c = mixI(c, T[0], 0.3); else if (g < 0.04) c = mixI(c, T[3], 0.3);
      // le cuir marqué près du cadre
      if (!inside(x - 3, y) || !inside(x, y - 3) || !inside(x + 3, y) || !inside(x, y + 3)) c = T[1];
      buf[y * W + x] = c;
    }
    // Le filet doré au fer, en deux traits, et ses fleurons aux coins.
    for (let y = py0; y < py0 + ph; y++) for (let x = px0; x < px0 + pw; x++) {
      const a = inTable(x, y, RIM + 6) && !inTable(x, y, RIM + 7), b = inTable(x, y, RIM + 9) && !inTable(x, y, RIM + 10);
      if (a && (x + y) % 2 === 0) buf[y * W + x] = gold;
      if (b) buf[y * W + x] = goldDk;
    }
    for (const [cx, cy] of [[px0 + 16, py0 + 16], [px0 + pw - 17, py0 + 16], [px0 + 16, py0 + ph - 17], [px0 + pw - 17, py0 + ph - 17]]) {
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) + Math.abs(j) === 3 || (i === 0 && j === 0)) put(cx + i, cy + j, gold);
    }
    // Le téléphone, la lampe de banquier, deux tasses, un cendrier et son cigare : sur les bords, sous les papiers s'il le faut.
    phone(px0 + 44, py0 + ph - 46);
    lamp(px0 + pw - 54, py0 + ph - 52);
    cup(px0 + pw - 120, py0 + ph - 30); cup(px0 + 110, py0 + ph - 26);
    ashtray(px0 + pw - 170, py0 + ph - 40);
  }

  // ---------- Les objets ----------
  function disc(cx, cy, r, col) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.6) put(cx + i, cy + j, typeof col === 'function' ? col(i, j) : col); }
  function shadowDisc(cx, cy, r) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) shade(cx + i + 2, cy + j + 3, 0.3); }
  function tri(ax, ay, bx, by, cx, cy, col) {
    const x0 = Math.floor(Math.min(ax, bx, cx)), x1 = Math.ceil(Math.max(ax, bx, cx)), y0 = Math.floor(Math.min(ay, by, cy)), y1 = Math.ceil(Math.max(ay, by, cy));
    const s = (px, py, qx, qy, rx2, ry2) => (px - rx2) * (qy - ry2) - (qx - rx2) * (py - ry2);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const p = x + 0.5, q = y + 0.5, d1 = s(p, q, ax, ay, bx, by), d2 = s(p, q, bx, by, cx, cy), d3 = s(p, q, cx, cy, ax, ay);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) put(x, y, col);
    }
  }
  function rose(cx, cy, r) {
    const ring = (rad, col) => { for (let a = 0; a < 720; a++) { const t = (a / 720) * Math.PI * 2; put(Math.round(cx + Math.cos(t) * rad), Math.round(cy + Math.sin(t) * rad), col); } };
    ring(r, I('#6e5030')); ring(r - 3, I('#6e5030'));
    for (let a = 0; a < 64; a++) { const t = (a / 64) * Math.PI * 2; put(Math.round(cx + Math.cos(t) * (r - 1.5)), Math.round(cy + Math.sin(t) * (r - 1.5)), a % 2 ? I('#c9a24a') : I('#2a2420')); }
    // pointes secondaires (dorées), puis les quatre grandes en deux moitiés (rouge et noir)
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8, b1 = a - 0.32, b2 = a + 0.32, L2 = r * 0.62, w = r * 0.18;
      tri(cx + Math.cos(a) * L2, cy + Math.sin(a) * L2, cx + Math.cos(b1) * w, cy + Math.sin(b1) * w, cx, cy, I('#b88a3a'));
      tri(cx + Math.cos(a) * L2, cy + Math.sin(a) * L2, cx + Math.cos(b2) * w, cy + Math.sin(b2) * w, cx, cy, I('#e0c27a'));
    }
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 - Math.PI / 2, L2 = r - 4, w = r * 0.22;
      tri(cx + Math.cos(a) * L2, cy + Math.sin(a) * L2, cx + Math.cos(a - Math.PI / 2) * w, cy + Math.sin(a - Math.PI / 2) * w, cx, cy, I('#8a2a20'));
      tri(cx + Math.cos(a) * L2, cy + Math.sin(a) * L2, cx + Math.cos(a + Math.PI / 2) * w, cy + Math.sin(a + Math.PI / 2) * w, cx, cy, I('#2a2420'));
    }
    disc(cx, cy, 2, I('#c9a24a'));
    // le N au nord
    const nx = cx - 2, ny = cy - r - 9;
    for (let j = 0; j < 6; j++) { put(nx, ny + j, I('#2a2420')); put(nx + 4, ny + j, I('#2a2420')); put(nx + 1 + Math.min(3, Math.floor(j * 0.6)), ny + j, I('#2a2420')); }
  }
  function line(x0, y0, x1, y1, w, col) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n); for (let k = 0; k < w; k++) put(x + k, y, typeof col === 'function' ? col(k) : col); }
  }
  function dividers(x, y) {
    const B = RP('#c9a24a');
    for (const [ex, ey] of [[x - 22, y + 14], [x + 18, y + 16]]) { line(x + 2, y - 26 + 3, ex + 2, ey + 3, 2, () => mixI(get(ex, ey), DEEP, 0.35)); }
    line(x, y - 26, x - 22, y + 14, 2, (k) => (k ? B[1] : B[3]));
    line(x, y - 26, x + 18, y + 16, 2, (k) => (k ? B[1] : B[3]));
    put(x - 22, y + 15, I('#d8dde2')); put(x + 18, y + 17, I('#d8dde2'));
    disc(x + 1, y - 26, 2, B[2]); put(x, y - 27, B[4]);
  }
  function loupe(x, y) {
    const B = RP('#b8863a');
    shadowDisc(x, y, 13);
    line(x + 9, y + 9, x + 24, y + 22, 3, (k) => (k === 1 ? I('#5a2a1a') : I('#3a1a10')));
    disc(x, y, 13, (i, j) => { const d = Math.sqrt(i * i + j * j); return d > 11 ? (i + j < 0 ? B[3] : B[1]) : mixI(get(x + Math.round(i * 0.75), y + Math.round(j * 0.75)), I('#ffffff'), i + j < -8 ? 0.4 : 0.08); });
  }
  function pawn(x, y, col) {
    const P = RP(col || '#888888');
    for (let j = 0; j < 6; j++) for (let i = 0; i < 13; i++) {
      const tip = i < 4 ? 4 - i : 0; if (j < tip / 2 || j > 5 - tip / 2) continue; // l'étrave en pointe
      put(x + i + 1, y + j + 2, mixI(get(x + i + 1, y + j + 2), DEEP, 0.35));
      put(x + i, y + j, j === 0 || i === 0 ? P[3] : j === 5 || i === 12 ? P[0] : P[2]);
    }
    rect(x + 7, y + 1, 3, 4, I('#f4f1e8')); put(x + 8, y - 1, INK); put(x + 8, y - 2, INK); rect(x + 9, y - 3, 3, 2, P[3]); // passerelle et pavillon
  }
  function phone(x, y) {
    const K = RP('#2a2c30');
    for (let j = -14; j <= 15; j++) for (let i = -17; i <= 18; i++) if ((i / 18) ** 2 + (j / 15) ** 2 <= 1) shade(x + i + 3, y + j + 4, 0.35);
    for (let j = -13; j <= 13; j++) for (let i = -16; i <= 16; i++) if ((i / 16) ** 2 + (j / 13) ** 2 <= 1) put(x + i, y + j, i + j < -12 ? K[3] : i + j > 12 ? K[0] : K[1]);
    disc(x, y + 3, 7, (i, j) => (i * i + j * j < 9 ? I('#e8e2d0') : (Math.round(Math.atan2(j, i) * 3) & 1) ? K[2] : I('#d8d2c2')));
    rect(x - 18, y - 16, 37, 5, K[2]); rect(x - 18, y - 16, 37, 1, K[3]); rect(x - 20, y - 18, 6, 8, K[2]); rect(x + 15, y - 18, 6, 8, K[2]); // le combiné
  }
  function lamp(x, y) {
    const G = RP('#2f7a4a'), B = RP('#c9a24a');
    for (let j = -12; j <= 12; j++) for (let i = -30; i <= 30; i++) if ((i / 30) ** 2 + (j / 12) ** 2 <= 1) shade(x + i + 3, y + j + 5, 0.3);
    for (let j = -10; j <= 10; j++) for (let i = -28; i <= 28; i++) if ((i / 28) ** 2 + (j / 10) ** 2 <= 1) put(x + i, y + j, j < -6 ? G[4] : j < -2 ? G[3] : j > 6 ? G[0] : G[2]);
    rect(x - 28, y - 1, 57, 2, B[2]); disc(x, y + 16, 6, (i, j) => (i + j < -3 ? B[3] : B[1])); rect(x - 1, y + 9, 2, 6, B[2]);
  }
  function cup(x, y) {
    shadowDisc(x, y, 10);
    disc(x, y, 10, (i, j) => (i * i + j * j > 64 ? (i + j < 0 ? I('#fbf8f1') : I('#cfc8b8')) : I('#e9e3d4')));
    disc(x, y, 6, (i, j) => (i * i + j * j > 25 ? I('#fbf8f1') : I('#4a2c18')));
    put(x - 2, y - 2, I('#7a4a28'));
    rect(x + 6, y - 1, 4, 3, I('#e9e3d4'));
  }
  function ashtray(x, y) {
    shadowDisc(x, y, 9);
    disc(x, y, 9, (i, j) => (i * i + j * j > 49 ? (i + j < 0 ? I('#b8c4cc') : I('#6a7680')) : I('#3a4148')));
    line(x - 4, y + 1, x + 16, y - 3, 3, (k) => (k === 1 ? I('#8a5a32') : I('#5a3a20')));
    put(x + 16, y - 3, I('#e8e0d0')); put(x - 4, y + 1, I('#d84a20'));
  }

  // ---------- La lumière : la lampe au-dessus de la table, les coins dans l'ombre ; la nuit pour la liste noire ----------
  const lx = W * 0.5, ly = H * 0.42, reach = Math.hypot(W, H) * 0.55;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - lx, (y - ly) * 1.15) / reach, b = (bay(x, y) - 0.5) * 0.03;
    const c = buf[y * W + x], v = (d < 0.45 ? -0.07 * (1 - d / 0.45) : Math.min(0.42, (d - 0.45) * 0.55)) + b; // < 0 : la lampe, > 0 : l'ombre
    let out = v < 0 ? mixI(c, WARM, -v) : mixI(c, DEEP, v);
    if (o.shadow) out = mixI(out, DEEP, Math.min(0.62, 0.3 + d * 0.4));
    buf[y * W + x] = out;
  }
  const img = new ImageData(new Uint8ClampedArray(buf.buffer), W, H);
  return { img, table: { x: px0, y: py0, w: pw, h: ph } };
}
