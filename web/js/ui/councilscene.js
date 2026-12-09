// Le conseil maritime en pixel art fin (choix du propriétaire, 2026-12-08 : « une assemblée de gens respectables du commerce
// maritime mondial ») : 600 × 336 pixels, la toile de scène 200 × 112 en résolution 3, sans lissage. Deux vues :
// l'hémicycle (le joueur choisit la mesure ; les délégués lèvent leur carton de vote) et la grande table au couchant
// (une mesure annoncée par un autre). Les délégués sont tirés de leur numéro : peau, coiffure, tenue.
import { LAND_COARSE } from '../data/world.js';
import { hash, clamp01 } from './pixel.js';
import { logoMask } from './officepx.js';
import { emblemInk } from './logos.js';

const FW = 600, FH = 336;
const P = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const glow = (g, x, y, r, rgb, a) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a.toFixed(3)})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
};
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Dégradé tramé vertical entre deux couleurs, ligne par ligne.
function dither(g, x, y, w, h, c0, c1) {
  for (let j = 0; j < h; j++) {
    const f = h > 1 ? j / (h - 1) : 0;
    for (let i = 0; i < w; i += 4) {
      for (let k = 0; k < 4 && i + k < w; k++) {
        g.fillStyle = f * 16 > BAY[((y + j) & 3) * 4 + ((x + i + k) & 3)] ? c1 : c0;
        g.fillRect(x + i + k, y + j, 1, 1);
      }
    }
  }
}
const cache = new Map();
function baked(key, w, h, paint) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; paint(g);
  cache.set(key, c); return c;
}

// ---------- Planisphère (masque des terres, rendu une fois) ----------
function landMask(w, h, lat0 = 78, lat1 = -58) {
  const key = `land-${w}-${h}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = w * 4; c.height = h * 4;
  const g = c.getContext('2d'); g.fillStyle = '#000';
  const kx = c.width / 360, ky = c.height / (lat0 - lat1);
  g.beginPath();
  for (const ring of LAND_COARSE.split(';')) {
    const v = ring.split(','); let x = 0, y = 0;
    for (let i = 0; i < v.length; i += 2) {
      x += +v[i]; y += +v[i + 1];
      const px = (x / 100 + 180) * kx, py = (lat0 - y / 100) * ky;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
  }
  g.fill('evenodd');
  const d = g.getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let n = 0;
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) if (d[((j * 4 + b) * c.width + i * 4 + a) * 4 + 3] > 100) n++;
    m[j * w + i] = n >= 6 ? 1 : 0;
  }
  cache.set(key, m); return m;
}
// Carte marine murale : océan sarcelle tramé, terres parchemin, côte foncée, graticule discret.
function chart(g, x, y, w, h, { sea0 = '#2c6670', sea1 = '#357682', land = '#d9c58f', coast = '#8a7448', grid = '#4a8c96' } = {}) {
  const m = landMask(w, h);
  dither(g, x, y, w, h, sea1, sea0);
  for (let i = 0; i < w; i += Math.round(w / 12)) P(g, x + i, y, 1, h, grid);
  for (let j = 0; j < h; j += Math.round(h / 6)) P(g, x, y + j, w, 1, grid);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!m[j * w + i]) continue;
    const edge = !m[j * w + i - 1] || !m[j * w + i + 1] || !m[(j - 1) * w + i] || !m[(j + 1) * w + i];
    P(g, x + i, y + j, 1, 1, edge ? coast : land);
  }
}
// Routes de commerce : arcs pointillés laiton qui s'allument tour à tour.
const ROUTES = [[[-74, 40], [0, 50]], [[4, 51], [104, 1]], [[104, 1], [140, 35]], [[-80, 9], [-118, 33]], [[30, 31], [55, 25]], [[18, -34], [115, -32]], [[-43, -23], [4, 51]], [[121, 31], [-122, 37]]];
function routes(g, x, y, w, h, t, lat0 = 78, lat1 = -58) {
  const toP = ([lo, la]) => [x + (lo + 180) / 360 * w, y + (lat0 - la) / (lat0 - lat1) * h];
  ROUTES.forEach(([a, b], k) => {
    const [x0, y0] = toP(a); let [x1, y1] = toP(b);
    if (Math.abs(x1 - x0) > w / 2) x1 += x1 > x0 ? -w : w;
    const lit = clamp01(1 - Math.abs(((t * 0.35 + k / ROUTES.length) % 1) - 0.5) * 4);
    const n = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0) / 3));
    for (let s = 0; s <= n; s++) {
      if (s % 2) continue;
      const f = s / n, bx = x0 + (x1 - x0) * f, by = y0 + (y1 - y0) * f - Math.sin(f * Math.PI) * Math.hypot(x1 - x0, y1 - y0) * 0.12;
      if (bx < x || bx >= x + w) continue;
      P(g, bx, by, 1, 1, lit > 0.2 && f < lit * 1.2 ? '#ffe7a0' : '#c9a24a');
    }
    for (const [px, py] of [[x0, y0], [x1, y1]]) if (px >= x && px < x + w) { P(g, px - 1, py, 3, 1, '#f3e2b0'); P(g, px, py - 1, 1, 3, '#f3e2b0'); }
  });
}

// ---------- Délégués ----------
const SKIN = ['#f3cfae', '#e6b48c', '#cf9468', '#b07447', '#8a5534', '#64391f', '#f0c3a0', '#a5683f'];
const HAIR = ['#1b1714', '#2e2119', '#4a3222', '#6e4a2c', '#9a9690', '#d6d2c8', '#b8894e', '#5a1f14', '#141414'];
const COAT = ['#2a3040', '#1e2a46', '#3c414e', '#4b3a2c', '#53283a', '#2c4a40', '#62666f', '#23303b', '#3a2f4f', '#6b5a43'];
const TIE = ['#9c2b2b', '#c9a24a', '#2e6aa8', '#4f8a4a', '#7a3e8a', '#d0703a'];
const BLOUSE = ['#efe6d6', '#cfe0e8', '#e9c9c9', '#d9e6c8', '#f2dca0'];
const WRAP = ['#b8442e', '#2e7a6a', '#d1a032', '#6a3e8a'];
// Un délégué tiré de son numéro : peau, cheveux, coupe, tenue (costume, tailleur, col ouvert, col roulé, uniforme de marine).
function lookOf(n) {
  const r = (k, m) => hash(n * 7 + 3, k) % m;
  const woman = r(1, 5) < 2;
  const style = woman ? ['blazer', 'blazer', 'turtle', 'shawl', 'uniform'][r(2, 5)] : ['suit', 'suit', 'suit', 'open', 'turtle', 'uniform'][r(2, 6)];
  const old = r(3, 4) === 0;
  const hair = old ? HAIR[4 + r(4, 2)] : HAIR[r(5, 4) + (r(6, 3) === 0 ? 6 : 0)] || HAIR[0];
  const cut = woman ? ['long', 'bun', 'bob', 'curly', 'wrap'][r(7, 5)] : (old && r(8, 2) ? 'bald' : ['short', 'short', 'curly', 'short'][r(9, 4)]);
  return {
    skin: SKIN[r(10, SKIN.length)], hair, cut, style,
    coat: style === 'uniform' ? '#1b2440' : COAT[r(11, COAT.length)],
    shirt: woman ? BLOUSE[r(12, BLOUSE.length)] : (r(13, 4) ? '#eef0f2' : '#cfdbe6'),
    tie: TIE[r(14, TIE.length)], wrap: WRAP[r(15, WRAP.length)],
    glasses: r(16, 4) === 0, beard: !woman && r(17, 5) === 0,
  };
}
const shade = (hex, f) => {
  const v = [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))));
  return `#${v.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
};
// De face, assis : 9 × 13 cases de k pixels. look (lookOf), look.eye : -1 / 0 / 1 (regard), card : carton de vote levé.
function delegate(g, x, y, k, L, { eye = 0, card = null, blink = false } = {}) {
  const px = (i, j, c, w = 1, h = 1) => P(g, x + i * k, y + j * k, w * k, h * k, c);
  const coatD = shade(L.coat, 0.78), skinD = shade(L.skin, 0.84), hairD = shade(L.hair, 0.8);
  // Buste
  px(1, 8, L.coat, 7, 1); px(0, 9, L.coat, 9, 4); px(0, 9, coatD, 1, 4); px(8, 9, coatD, 1, 4);
  if (L.style === 'turtle') { px(3, 7, L.coat, 3, 2); px(3, 7, coatD, 3, 1); }
  else if (L.style === 'shawl') { px(3, 7, L.shirt, 3, 2); px(1, 8, L.wrap, 2, 1); px(2, 9, L.wrap, 2, 1); px(3, 10, L.wrap, 2, 1); px(6, 8, L.wrap, 2, 1); }
  else {
    px(3, 7, L.shirt, 3, 1); px(3, 8, L.shirt, 3, 1); px(4, 9, L.shirt, 1, 1);
    if (L.style === 'suit' || L.style === 'uniform') px(4, 7, L.style === 'uniform' ? '#14161c' : L.tie, 1, 4);
    if (L.style === 'blazer') px(4, 8, '#f6f0e0');
    if (L.style === 'uniform') { px(0, 9, '#d6b04a', 2, 1); px(7, 9, '#d6b04a', 2, 1); px(2, 11, '#d6b04a'); px(6, 11, '#d6b04a'); }
  }
  // Tête
  px(2, 2, L.skin, 5, 4); px(3, 6, L.skin, 3, 1); px(2, 5, skinD); px(6, 5, skinD); px(4, 6, skinD);
  if (k >= 2) px(4, 5, skinD);
  if (!blink) { px(3 + (eye > 0 ? 1 : 0) - (eye < 0 ? 0 : 0), 3, '#241a14'); px(5 + (eye < 0 ? -1 : 0), 3, '#241a14'); }
  else { px(3, 3, skinD); px(5, 3, skinD); }
  if (L.glasses) { px(2, 3, '#8a8f96'); px(6, 3, '#8a8f96'); px(4, 3, '#8a8f96'); } // monture fine, les yeux restent visibles
  if (L.beard) { px(2, 5, L.hair, 5, 1); px(3, 6, L.hair, 3, 1); px(4, 5, hairD); }
  // Cheveux
  const H = L.hair;
  switch (L.cut) {
    case 'bald': px(3, 1, L.skin, 3, 1); px(2, 2, H); px(6, 2, H); px(2, 3, hairD); px(6, 3, hairD); break;
    case 'long': px(3, 0, H, 3, 1); px(2, 1, H, 5, 1); px(1, 2, H, 2, 1); px(6, 2, H, 2, 1); px(1, 3, H, 1, 5); px(7, 3, H, 1, 5); px(1, 7, hairD); px(7, 7, hairD); break;
    case 'bob': px(3, 0, H, 3, 1); px(2, 1, H, 5, 1); px(1, 2, H, 2, 1); px(6, 2, H, 2, 1); px(1, 3, H, 1, 3); px(7, 3, H, 1, 3); break;
    case 'bun': px(4, -1, H); px(3, 0, H, 3, 1); px(2, 1, H, 5, 1); px(2, 2, H); px(6, 2, H); px(4, -1, hairD); break;
    case 'curly': px(2, 0, H, 5, 1); px(1, 1, H, 7, 1); px(1, 2, H, 2, 1); px(6, 2, H, 2, 1); px(1, 3, H); px(7, 3, H); px(2, 0, hairD); px(6, 1, hairD); break;
    case 'wrap': px(2, 0, L.wrap, 5, 2); px(1, 1, L.wrap, 1, 1); px(7, 1, L.wrap, 1, 1); px(2, 2, L.wrap); px(6, 2, L.wrap); px(5, 0, shade(L.wrap, 0.75), 2, 1); break;
    default: px(3, 0, H, 3, 1); px(2, 1, H, 5, 1); px(2, 2, H); px(6, 2, H); px(3, 1, hairD);
  }
  if (card) { px(8, 2, card, 3, 3); px(8, 2, shade(card, 1.12), 3, 1); px(9, 5, '#8a6a42', 1, 3); px(8, 7, L.skin, 2, 1); }
}
// De profil, assis, tourné vers la droite (flip : vers la gauche) : 9 × 13 cases, l'avant-bras posé devant.
function delegateSide(g, x, y, k, L, { flip = false, nod = 0 } = {}) {
  const px = (i, j, c, w = 1, h = 1) => P(g, flip ? x + (9 - i - w) * k : x + i * k, y + (j + (j < 7 ? nod : 0)) * k, w * k, h * k, c);
  const coatD = shade(L.coat, 0.78), skinD = shade(L.skin, 0.84), H = L.hair;
  px(0, 8, L.coat, 6, 5); px(0, 8, coatD, 1, 5); px(1, 7, L.coat, 4, 1);
  if (L.style !== 'turtle') { px(4, 7, L.shirt, 2, 2); if (L.style === 'suit' || L.style === 'uniform') px(5, 8, L.style === 'uniform' ? '#14161c' : L.tie, 1, 2); }
  else px(3, 7, L.coat, 3, 1);
  if (L.style === 'uniform') px(1, 8, '#d6b04a', 3, 1);
  if (L.style === 'shawl') px(2, 8, L.wrap, 3, 2);
  px(4, 10, coatD, 4, 2); px(8, 10, L.skin, 1, 2); // avant-bras sur la table, la main
  px(2, 2, L.skin, 4, 4); px(6, 3, L.skin); px(3, 6, L.skin, 2, 1); px(2, 5, skinD, 1, 1); px(5, 5, skinD);
  px(4, 3, '#241a14'); if (L.glasses) { px(5, 3, '#8a8f96'); px(3, 3, '#8a8f96'); }
  if (L.beard) { px(3, 5, H, 3, 1); px(3, 6, H, 2, 1); }
  switch (L.cut) {
    case 'bald': px(2, 1, L.skin, 3, 1); px(1, 2, H, 1, 2); break;
    case 'long': px(2, 0, H, 3, 1); px(1, 1, H, 5, 1); px(0, 2, H, 3, 6); break;
    case 'bob': px(2, 0, H, 3, 1); px(1, 1, H, 5, 1); px(0, 2, H, 3, 4); break;
    case 'bun': px(0, 0, H, 2, 2); px(2, 0, H, 3, 1); px(1, 1, H, 5, 1); px(1, 2, H, 2, 2); break;
    case 'curly': px(1, 0, H, 5, 1); px(0, 1, H, 6, 1); px(0, 2, H, 3, 3); break;
    case 'wrap': px(1, 0, L.wrap, 5, 2); px(0, 1, L.wrap, 2, 3); break;
    default: px(2, 0, H, 3, 1); px(1, 1, H, 5, 1); px(1, 2, H, 2, 2);
  }
}
// De dos, debout (l'orateur au pupitre) : 11 × 30 cases.
function speakerBack(g, x, y, k, t) {
  const px = (i, j, c, w = 1, h = 1) => P(g, x + i * k, y + j * k, w * k, h * k, c);
  const coat = '#1f2c48', coatD = '#162038', arm = Math.sin(t * 2.2) > 0.3 ? 1 : 0;
  px(3, 0, '#c9c4ba', 5, 2); px(2, 1, '#c9c4ba', 7, 4); px(3, 5, '#b9b3a8', 5, 1); px(4, 6, '#d29d76', 3, 1); // cheveux gris, nuque
  px(1, 7, coat, 9, 12); px(0, 8, coat, 1, 10); px(10, 8, coat, 1, 10); px(1, 7, coatD, 1, 12); px(5, 9, coatD, 1, 10);
  px(4, 7, '#eef0f2', 3, 1);
  px(2, 19, coat, 3, 1); px(6, 19, coat, 3, 1); px(2, 20, '#232a36', 3, 9); px(6, 20, '#232a36', 3, 9); px(2, 29, '#111', 3, 1); px(6, 29, '#111', 3, 1);
  // Bras droit levé, la main ouverte vers l'assemblée
  px(10, 8 - arm * 3, coat, 2, 6); px(11, 6 - arm * 4, '#d29d76', 2, 2);
}

// Sceau du conseil : une barre à roue dans un anneau de cordage et une couronne de laurier. Un sceau en deux parties, pour
// qu'il ne se lise ni comme l'ancre du jeu ni comme un emblème de compagnie (« Barre », « Ancre », « Rose »… dans logos.js).
function seal(g, cx, cy, r, c) {
  wheel(g, cx, cy, r, c);
  const R0 = r + 5;
  for (let k = 0; k < 48; k++) { if (k % 2) continue; const a = k * Math.PI / 24; P(g, cx + Math.round(Math.cos(a) * R0), cy + Math.round(Math.sin(a) * R0), 1, 1, '#d9c9a0'); }
  for (let k = 0; k < 14; k++) { // laurier : deux branches qui montent de part et d'autre, ouvertes en haut
    const a = Math.PI / 2 + (k + 1) * 0.19;
    for (const sd of [-1, 1]) {
      const aa = Math.PI / 2 + sd * (a - Math.PI / 2), x = cx + Math.cos(aa) * (R0 + 3), y = cy + Math.sin(aa) * (R0 + 3);
      P(g, x, y, 2, 1, k % 2 ? '#7fa25a' : '#9cbf6e');
    }
  }
}
// La barre à roue seule.
function wheel(g, cx, cy, r, c, hub = c) {
  for (let i = 0; i < 8; i++) { // rayons qui dépassent, poignées
    const a = i * Math.PI / 4;
    for (let d = 1; d <= r + 2; d++) P(g, cx + Math.round(Math.cos(a) * d), cy + Math.round(Math.sin(a) * d), 1, 1, c);
    P(g, cx + Math.round(Math.cos(a) * (r + 3)) - (r > 6 ? 1 : 0), cy + Math.round(Math.sin(a) * (r + 3)) - (r > 6 ? 1 : 0), r > 6 ? 2 : 1, r > 6 ? 2 : 1, c);
  }
  for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32; P(g, cx + Math.round(Math.cos(a) * r), cy + Math.round(Math.sin(a) * r), 1, 1, c); }
  P(g, cx - 1, cy - 1, 3, 3, hub);
}
// Bannière du conseil : bleu marine, rose des vents d'or, queue d'aronde (aucun pavillon national).
function councilBanner(g, x, y, w, h, t, ph) {
  P(g, x - 2, y - 2, w + 4, 2, BRASS);
  for (let j = 0; j < h; j++) {
    const off = Math.round(Math.sin(t * 1.3 + ph + j * 0.08) * (j / h) * 2), notch = j > h - 7 ? j - (h - 7) : 0;
    for (let i = 0; i < w; i++) {
      if (notch && Math.abs(i - (w - 1) / 2) < notch) continue;
      P(g, x + i + off, y + j, 1, 1, i === 0 || i === w - 1 ? BRASSD : j < 3 ? '#26407a' : '#1e3264');
    }
  }
  const cx = x + Math.floor(w / 2), cy = y + 18;
  for (let d = -5; d <= 5; d++) { P(g, cx + d, cy, 1, 1, BRASSL); P(g, cx, cy + d, 1, 1, BRASSL); }
  for (let d = -3; d <= 3; d++) { P(g, cx + d, cy + d, 1, 1, BRASS); P(g, cx + d, cy - d, 1, 1, BRASS); }
  P(g, x + 1, y + 34, w - 2, 1, BRASS); P(g, x + 1, y + 37, w - 2, 1, BRASS);
}

// ---------- A : l'hémicycle ----------
const WALL0 = '#22364a', WALL1 = '#2d475c', PIL = '#3d5c72', PILD = '#2f4a5e', BRASS = '#c9a24a', BRASSL = '#f0d88a', BRASSD = '#8a6a2a';
function archWindow(g, x, y, w, h, t, seed) {
  // Ciel de jour, mer, quais, grues et un cargo qui passe.
  const sky = baked(`win-sky-${w}-${h}`, w, h, (b) => {
    dither(b, 0, 0, w, Math.round(h * 0.62), '#7fb4dc', '#efe2c0');
    dither(b, 0, Math.round(h * 0.62), w, h - Math.round(h * 0.62), '#3f7f9a', '#2a5a72');
  });
  g.save(); g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); g.clip();
  // Ciel bleu en haut, doré à l'horizon.
  g.drawImage(sky, x, y);
  const hz = y + Math.round(h * 0.62);
  // Grues et silhouettes du port
  for (let i = 0; i < 3; i++) {
    const cx = x + 6 + ((hash(seed, i) % (w - 12)) | 0);
    P(g, cx, hz - 22, 2, 22, '#6a7a86'); P(g, cx - 8, hz - 22, 22, 2, '#6a7a86'); P(g, cx + 12, hz - 20, 1, 10, '#6a7a86');
  }
  P(g, x, hz - 4, w, 4, '#5d6c76');
  // Cargo qui glisse
  const sx = x - 30 + ((t * 4 + seed * 37) % (w + 40));
  P(g, sx, hz + 4, 26, 3, '#3a2e2a'); P(g, sx + 2, hz + 7, 22, 1, '#7a2a24'); P(g, sx + 18, hz, 6, 4, '#e8e2d6'); P(g, sx + 3, hz + 1, 12, 3, '#c0702a');
  for (let i = 0; i < 5; i++) P(g, x + ((hash(seed, i + 9) % w) | 0), hz + 6 + (i * 5) % (h - Math.round(h * 0.62) - 6), 4, 1, '#7fb0c4');
  g.restore();
  // Meneaux et cadre
  P(g, x + w / 2 - 1, y, 2, h, '#1a2a38'); P(g, x, y + Math.round(h * 0.45), w, 2, '#1a2a38');
  g.strokeStyle = BRASSD; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 1, y + h); g.lineTo(x - 1, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2 + 1, Math.PI, 0); g.lineTo(x + w + 1, y + h); g.stroke();
  P(g, x - 4, y + h, w + 8, 4, PIL); P(g, x - 4, y + h, w + 8, 1, '#5a7a90');
}
function compassRose(g, cx, cy, rx, ry, t) {
  // Rose des vents en marqueterie au sol, aplatie par la perspective.
  g.save();
  g.translate(cx, cy); g.scale(1, ry / rx);
  g.fillStyle = '#16302f'; g.beginPath(); g.arc(0, 0, rx + 6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = BRASS; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, rx + 3, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 1; g.strokeStyle = BRASSD; g.beginPath(); g.arc(0, 0, rx * 0.62, 0, Math.PI * 2); g.stroke();
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8 - Math.PI / 2, big = i % 4 === 0, mid = i % 2 === 0, r = rx * (big ? 1 : mid ? 0.7 : 0.45), w = big ? 0.16 : 0.12;
    for (const side of [0, 1]) {
      g.fillStyle = side ? (big ? '#efe2bd' : '#bfa66a') : (big ? '#b78d3c' : '#7c6230');
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + (side ? w : -w) * 2.4) * r * 0.22, Math.sin(a + (side ? w : -w) * 2.4) * r * 0.22); g.closePath(); g.fill();
    }
  }
  g.fillStyle = BRASSL; g.beginPath(); g.arc(0, 0, 3, 0, Math.PI * 2); g.fill();
  g.restore();
}
// Sièges de l'hémicycle : rangées en arc, délégués derrière leur pupitre (du fond vers l'avant).
function seatsOf() {
  const out = [], cx = 300;
  const tiers = [{ cy: 128, rx: 196, ry: 44, k: 1, n: 26 }, { cy: 136, rx: 236, ry: 66, k: 1, n: 30 }, { cy: 146, rx: 278, ry: 90, k: 1, n: 34 }];
  tiers.forEach((T, r) => {
    for (let s = 0; s < T.n; s++) {
      const a = 0.18 + (Math.PI - 0.36) * (s + 0.5) / T.n;
      if (Math.abs(a - Math.PI / 2) < 0.07 || Math.abs(a - 0.95) < 0.05 || Math.abs(a - (Math.PI - 0.95)) < 0.05) continue; // allées
      out.push({ r, a, x: cx - Math.cos(a) * T.rx, y: T.cy + Math.sin(a) * T.ry, k: T.k, n: r * 100 + s });
    }
  });
  return { out, tiers, cx };
}
function tierDesk(g, T, cx, k, r) {
  // Banquette (cuir sarcelle) derrière, pupitre en noyer devant, filet de laiton.
  const top = (x) => { const c = (cx - x) / T.rx; return Math.abs(c) > 1 ? null : T.cy + Math.sqrt(1 - c * c) * T.ry; };
  const a0 = 0.18, x0 = cx - Math.cos(a0) * T.rx, x1 = cx + Math.cos(a0) * T.rx;
  for (let x = Math.floor(x0); x <= x1; x++) {
    const y = top(x); if (y == null) continue;
    const a = Math.acos(clamp01((cx - x) / T.rx * 0.5 + 0.5) * 2 - 1);
    const aisle = Math.abs(a - Math.PI / 2) < 0.045 || Math.abs(a - 0.95) < 0.03 || Math.abs(a - (Math.PI - 0.95)) < 0.03;
    const dh = 9 + r * 2;
    if (aisle) { for (let s = 0; s < dh + 6; s += 3) P(g, x, y - 2 + s, 1, 1, '#3a4d58'); continue; }
    P(g, x, y - 1, 1, 1, BRASS); P(g, x, y, 1, 1, '#8a5a3a'); P(g, x, y + 1, 1, dh - 1, (x & 7) === 0 ? '#3e281c' : '#55382a');
    P(g, x, y + dh, 1, 1, '#2a1c14');
  }
}
function benchBack(g, T, cx) {
  const a0 = 0.18, x0 = cx - Math.cos(a0) * T.rx, x1 = cx + Math.cos(a0) * T.rx;
  for (let x = Math.floor(x0); x <= x1; x++) {
    const c = (cx - x) / T.rx; if (Math.abs(c) > 1) continue;
    const y = T.cy + Math.sqrt(1 - c * c) * T.ry;
    P(g, x, y - 18, 1, 6, (x & 15) === 0 ? '#16353a' : '#1d4448'); P(g, x, y - 18, 1, 1, '#2f6266');
    P(g, x, y - 12, 1, 12, '#1a2a33');
  }
}
function paintHemicycle(g, t, o) {
  const color = o.color || '#c0392b';
  // Mur, pilastres, frise
  const wall = baked('hemi-wall', FW, FH, (b) => {
    dither(b, 0, 0, FW, 190, WALL1, WALL0);
    for (let x = 0; x < FW; x += 2) P(b, x, 4 + (x % 4 ? 0 : 1), 1, 1, '#33506a');
    P(b, 0, 0, FW, 10, '#18283a'); P(b, 0, 10, FW, 2, BRASSD); P(b, 0, 12, FW, 1, BRASS);
    for (const px of [8, 160, 432, 584]) { P(b, px - 6, 13, 14, 170, PIL); P(b, px - 6, 13, 2, 170, '#4f7088'); P(b, px + 6, 13, 2, 170, PILD); P(b, px - 8, 13, 18, 5, BRASS); P(b, px - 8, 18, 18, 1, BRASSD); }
    // Médaillon : ancre et rose au-dessus de la carte
    P(b, 0, 186, FW, 4, '#16222c');
  });
  g.drawImage(wall, 0, 0);
  // Fenêtres en plein cintre, de chaque côté
  archWindow(g, 28, 34, 52, 104, t, 1); archWindow(g, 96, 34, 52, 104, t, 2); archWindow(g, 452, 34, 52, 104, t, 3); archWindow(g, 520, 34, 52, 104, t, 4);
  // La grande carte des mers
  const mx = 190, my = 26, mw = 220, mh = 102;
  P(g, mx - 7, my - 7, mw + 14, mh + 14, BRASSD); P(g, mx - 6, my - 6, mw + 12, mh + 12, BRASS); P(g, mx - 6, my - 6, mw + 12, 1, BRASSL); P(g, mx - 3, my - 3, mw + 6, mh + 6, '#3a2a1c');
  g.drawImage(baked('hemi-chart', mw, mh, (b) => chart(b, 0, 0, mw, mh)), mx, my);
  routes(g, mx, my, mw, mh, t);
  // Cartouche sous la carte : barre à roue et lauriers
  P(g, 280, my + mh + 2, 40, 24, BRASS); P(g, 281, my + mh + 3, 38, 22, '#2a3a48'); seal(g, 300, my + mh + 14, 2, BRASSL);
  // Bannières des pavillons, entre les fenêtres et sous la carte
  [176, 418].forEach((bx, i) => councilBanner(g, bx - 6, 40, 13, 70, t, i));
  // Rayons de lumière des fenêtres
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [wx, dir] of [[54, 1], [122, 1], [478, -1], [546, -1]]) {
    const gr = g.createLinearGradient(wx, 60, wx + dir * 120, 300); gr.addColorStop(0, 'rgba(255,214,150,0.10)'); gr.addColorStop(1, 'rgba(255,214,150,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(wx - 20, 60); g.lineTo(wx + 20, 60); g.lineTo(wx + dir * 160 + 40, 320); g.lineTo(wx + dir * 160 - 30, 320); g.closePath(); g.fill();
  }
  g.restore();
  // L'hémicycle : d'abord le sol de marbre, puis les gradins (du plus grand au plus petit), puis les rangs du fond vers l'avant
  const { out, tiers, cx } = seatsOf();
  const floor = baked('hemi-floor', FW, 150, (b) => {
    dither(b, 0, 0, FW, 150, '#1a2f2c', '#24433f');
    for (let i = 0; i < 60; i++) { let x = hash(i, 41) % FW, y = hash(i, 42) % 150; for (let s = 0; s < 22; s++) { P(b, x, y, 1, 1, '#2e534d'); x += (hash(i, s) % 3); y += (hash(i, s + 50) % 3) - 1; } }
  });
  g.drawImage(floor, 0, 186);
  [...tiers].reverse().forEach((T, rr) => {
    const r = tiers.length - 1 - rr, dh = 9 + r * 2;
    g.fillStyle = ['#1e3a3f', '#1a3337', '#162c30'][r];
    g.beginPath(); g.ellipse(cx, T.cy, T.rx + 10, T.ry + dh + 4, 0, 0, Math.PI); g.lineTo(cx - T.rx - 10, 186); g.lineTo(cx + T.rx + 10, 186); g.closePath(); g.fill();
    g.strokeStyle = '#2b5156'; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, T.cy, T.rx + 10, T.ry + dh + 4, 0, 0.12, Math.PI - 0.12); g.stroke();
  });
  tiers.forEach((T, r) => {
    benchBack(g, T, cx);
    out.filter((s) => s.r === r).forEach((s) => {
      const L = lookOf(s.n + 11);
      const lookT = Math.floor(t * 0.7 + (hash(s.n, 5) % 9));
      const eye = (hash(s.n, lookT) % 5) - 2; const blink = (hash(s.n, Math.floor(t * 3)) % 23) === 0;
      const vote = o.vote && (hash(s.n, 77) % 10) < 8 && t > 0.6 + (hash(s.n, 3) % 20) / 10 ? o.vote : null;
      delegate(g, Math.round(s.x - 4.5 * s.k), Math.round(s.y - 13 * s.k + 1), s.k, L, { eye: Math.sign(eye) * (Math.abs(eye) > 1 ? 1 : 0), blink, card: vote });
    });
    tierDesk(g, T, cx, 1, r);
    // Lampes de pupitre et micros
    out.filter((s) => s.r === r && hash(s.n, 9) % 3 === 0).forEach((s) => { P(g, s.x + 3, s.y - 5, 1, 4, '#2a2a2a'); P(g, s.x + 2, s.y - 6, 2, 1, '#3c3c3c'); });
    out.filter((s) => s.r === r && hash(s.n, 19) % 5 === 0).forEach((s) => { P(g, s.x - 4, s.y - 3, 3, 3, '#2f6a3a'); P(g, s.x - 4, s.y - 3, 3, 1, '#4fa25a'); glow(g, s.x - 3, s.y - 1, 6, '160,255,170', 0.25); });
  });
  // Votre siège : premier rang, au centre gauche, sous un fanion à vos couleurs
  const mine = out.filter((s) => s.r === 2).sort((p, q) => Math.abs(p.a - 1.25) - Math.abs(q.a - 1.25))[0];
  if (mine) {
    const pul = 0.5 + 0.5 * Math.sin(t * 3);
    glow(g, mine.x, mine.y - 6, 18, '255,230,160', 0.18 + 0.12 * pul);
    P(g, mine.x + 6, mine.y - 16, 1, 12, '#c9c9c9'); P(g, mine.x + 7, mine.y - 16, 6, 4, color);
  }
  // Rose des vents au sol, au pied de la tribune
  compassRose(g, cx, 300, 76, 22, t);
  // Pupitre de l'orateur, au premier plan, et l'orateur de dos qui s'adresse aux rangs
  speakerBack(g, 289, 252, 2, t);
  P(g, 266, 286, 68, 50, '#4a2e20'); P(g, 262, 280, 76, 7, '#6e4630'); P(g, 262, 280, 76, 1, '#8e6040'); P(g, 262, 287, 76, 1, BRASS);
  P(g, 268, 290, 2, 46, '#3a2418'); P(g, 330, 290, 2, 46, '#3a2418');
  P(g, 276, 276, 14, 4, '#efe8d8'); P(g, 278, 277, 9, 1, '#9a948a'); // ses notes
  // Écusson de laiton sur le pupitre : la barre à roue du conseil
  P(g, 284, 291, 32, 32, BRASS); P(g, 285, 292, 30, 30, '#2a3a48'); seal(g, 300, 307, 4, BRASSL);
  // Poussière dans la lumière
  for (let i = 0; i < 30; i++) {
    const x = (hash(i, 61) % FW + t * (3 + i % 4)) % FW, y = (hash(i, 62) % 240 + Math.sin(t + i) * 6 + 40);
    if ((hash(i, Math.floor(t * 2)) & 3) === 0) continue;
    P(g, x, y, 1, 1, 'rgba(255,236,190,0.55)');
  }
}

// ---------- B : la grande table, le port en plein jour ----------
// Pierre bleu ardoise et laiton comme l'hémicycle (pas le velours ni les lustres des bureaux), cuir sarcelle, ciel de jour.
function paintTable(g, t, o) {
  const color = o.color || '#c0392b';
  const room = baked('table-room', FW, FH, (b) => {
    // Pierre bleu ardoise et plafond à caissons
    dither(b, 0, 0, FW, 336, WALL1, WALL0);
    // Plafond : caissons qui fuient vers le point de fuite (300, 150)
    const vx = 300, vy = 148;
    b.strokeStyle = '#3a5870'; b.lineWidth = 1;
    for (let i = -6; i <= 6; i++) { b.beginPath(); b.moveTo(vx + i * 8, 52); b.lineTo(vx + i * 70, -10); b.stroke(); }
    for (const y of [4, 18, 32, 44]) P(b, 0, y, FW, 1, '#3a5870');
    P(b, 0, 52, FW, 2, BRASSD);
    // Murs latéraux : lambris, cartes encadrées
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const w = 52 - j * 8, h = 30 - j * 4, x0 = side < 0 ? 10 + j * 50 : 590 - j * 50 - w, y0 = 84 + j * 10;
        P(b, x0 - 2, y0 - 2, w + 4, h + 4, BRASS); P(b, x0, y0, w, h, '#2c6670');
        const m = landMask(w, h); for (let jj = 0; jj < h; jj++) for (let ii = 0; ii < w; ii++) if (m[jj * w + ii]) P(b, x0 + ii, y0 + jj, 1, 1, '#d9c58f');
      }
    }
    // Lambris bas et plancher à lames qui fuient vers la baie
    P(b, 0, 150, FW, 32, '#1d3040'); P(b, 0, 150, FW, 1, BRASSD);
    for (const px of [176, 424]) { P(b, px - 8, 54, 16, 128, PIL); P(b, px - 8, 54, 2, 128, '#4f7088'); P(b, px + 6, 54, 2, 128, PILD); P(b, px - 10, 54, 20, 5, BRASS); }
    for (let y = 182; y < FH; y++) {
      const f = (y - vy) / (FH - vy);
      P(b, 0, y, FW, 1, (y & 1) ? '#2e2119' : '#33251c');
      for (let i = -14; i <= 14; i++) P(b, vx + i * 18 * f * 2.2, y, 1, 1, '#211710');
      if ((Math.floor(Math.log(f) * 9)) % 2 === 0 && (y & 1)) P(b, 0, y, FW, 1, '#2a1e16');
    }
  });
  g.drawImage(room, 0, 0);
  // La grande baie au fond : le port en plein jour
  const bx = 200, by = 62, bw = 200, bh = 120;
  g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip();
  g.drawImage(baked('table-sky', bw, bh, (b) => {
    dither(b, 0, 0, bw, 50, '#5d9fd0', '#9cc8e4'); dither(b, 0, 50, bw, 28, '#9cc8e4', '#e8e0c4');
    dither(b, 0, 78, bw, bh - 78, '#4c8fae', '#2a5f7c');
    for (const [cx, cy, w] of [[30, 18, 34], [130, 30, 44], [170, 12, 26]]) { P(b, cx, cy, w, 4, '#f4f6f8'); P(b, cx + 6, cy - 3, w - 14, 3, '#f4f6f8'); P(b, cx + 2, cy + 4, w - 4, 1, '#cfdbe6'); }
  }), bx, by);
  // Scintillement sur l'eau
  for (let i = 0; i < 26; i++) { const x = bx + (hash(i, 31) % bw), y = by + 82 + (hash(i, 32) % 36); if ((hash(i, Math.floor(t * 3)) & 3) === 0) continue; P(g, x, y, 3 + (i % 3), 1, '#a8d4e6'); }
  // Silhouettes : grues, porte-conteneurs, grand voilier école
  for (const [x, hgt] of [[12, 40], [36, 46], [160, 44], [184, 38]]) { P(g, bx + x, by + 78 - hgt, 3, hgt, '#c0562a'); P(g, bx + x - 14, by + 78 - hgt, 34, 3, '#c0562a'); P(g, bx + x + 16, by + 78 - hgt + 3, 1, 14, '#6a7a86'); }
  P(g, bx, by + 76, bw, 3, '#7d8a92');
  const sx = bx + 40 + ((t * 3) % 160) - 20;
  P(g, sx, by + 82, 50, 5, '#2e3a46'); P(g, sx, by + 86, 50, 1, '#7a2a24'); P(g, sx + 40, by + 72, 8, 10, '#e8e2d6');
  for (let i = 0; i < 7; i++) P(g, sx + 4 + i * 5, by + 76, 4, 6, ['#b8442e', '#2e6aa8', '#d1a032', '#2e7a6a'][i % 4]);
  const tx = bx + 150 - ((t * 1.5) % 230) + 40;
  P(g, tx, by + 92, 28, 3, '#f4f4f0'); P(g, tx, by + 95, 28, 1, '#2a3a48'); for (const [mx, mh] of [[6, 30], [14, 34], [22, 26]]) { P(g, tx + mx, by + 92 - mh, 1, mh, '#4a3a2a'); for (let s = 0; s < 3; s++) P(g, tx + mx - 4 + s, by + 92 - mh + 4 + s * 8, 9 - s * 2, 6, '#fbf6ea'); }
  g.restore();
  // Croisillons de la baie
  P(g, bx - 4, by - 4, bw + 8, 4, BRASS); P(g, bx - 4, by + bh, bw + 8, 4, BRASS);
  for (let i = 0; i <= 4; i++) P(g, bx + i * 50 - 1, by, 2, bh, '#1a2a38');
  P(g, bx, by + 40, bw, 2, '#1a2a38');
  // Lumière du jour qui tombe sur la table
  g.save(); g.globalCompositeOperation = 'lighter';
  const gr = g.createLinearGradient(300, 180, 300, 336); gr.addColorStop(0, 'rgba(200,225,255,0.14)'); gr.addColorStop(1, 'rgba(200,225,255,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(200, 182); g.lineTo(400, 182); g.lineTo(560, 336); g.lineTo(40, 336); g.closePath(); g.fill();
  g.restore();
  // La table : plateau de cuir vert sombre cerclé de noyer et de laiton, une rose des vents incrustée, vers la baie
  const vx = 300, vy = 148;
  const edge = (y, side) => vx + side * (12 + (y - 182) * 1.25);
  for (let y = 182; y < FH; y++) {
    const xl = edge(y, -1), xr = edge(y, 1);
    const rim = 3 + (y - 182) * 0.06;
    P(g, xl, y, xr - xl, 1, '#5a3524'); P(g, xl + rim, y, xr - xl - rim * 2, 1, (y & 3) ? '#24493f' : '#204238');
    P(g, xl, y, 2, 1, BRASS); P(g, xr - 2, y, 2, 1, BRASS);
  }
  g.save(); g.globalCompositeOperation = 'lighter'; glow(g, 300, 250, 90, '200,225,255', 0.08); g.restore();
  compassRose(g, 300, 262, 54, 16, t);
  // Délégués de part et d'autre, de plus en plus près
  const rows = [{ y: 184, k: 1 }, { y: 192, k: 1 }, { y: 201, k: 1 }, { y: 211, k: 2 }, { y: 230, k: 2 }, { y: 252, k: 3 }, { y: 284, k: 3 }];
  rows.forEach((rw, i) => {
    for (const side of [-1, 1]) {
      const L = lookOf(i * 2 + (side > 0 ? 1 : 0) + 40);
      const ex = edge(rw.y + 13 * rw.k * 0.6, side);
      const x = side < 0 ? ex - 9 * rw.k + 2 * rw.k : ex - 2 * rw.k;
      // Dossier de fauteuil, cuir sarcelle et laiton
      const cxp = side < 0 ? x - 3 * rw.k : x + 9 * rw.k - 1 * rw.k;
      P(g, cxp, rw.y - 2 * rw.k, 4 * rw.k, 17 * rw.k, '#1d4448'); P(g, cxp, rw.y - 2 * rw.k, 4 * rw.k, rw.k, BRASS);
      const nod = (hash(i * 3 + side, Math.floor(t * 0.8)) % 6) === 0 ? 1 : 0;
      delegateSide(g, x, rw.y, rw.k, L, { flip: side > 0, nod });
      // Papiers et verres devant eux
      const py = rw.y + 10 * rw.k, pxx = side < 0 ? ex + rw.k * 2 : ex - rw.k * 8;
      P(g, pxx, py, 5 * rw.k, 3 * rw.k, '#efe8d8'); P(g, pxx + rw.k, py + rw.k, 3 * rw.k, 1, '#9a948a');
    }
  });
  // Au bout de la table, le président, debout à contre-jour, le marteau à la main
  const pl = lookOf(7);
  delegate(g, 296, 166, 1, { ...pl, coat: '#151a26', cut: 'short', hair: '#9a9690' }, { eye: 0 });
  const strike = (t % 4) > 3.6;
  P(g, 306, strike ? 178 : 172, 4, 2, '#6e4630'); P(g, 307, strike ? 180 : 174, 1, 4, '#3a2418');
  // Votre fauteuil : au premier plan, de dos, haut dossier de cuir capitonné, votre écusson (couleur et emblème)
  const cy0 = 286, leather = '#1d4448';
  P(g, 268, cy0, 64, 50, leather); P(g, 266, cy0 + 4, 68, 46, leather); P(g, 270, cy0 - 2, 60, 2, '#2f6266');
  P(g, 272, cy0 + 4, 56, 46, '#225056');
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) P(g, 277 + i * 9 + (j % 2) * 4, cy0 + 10 + j * 9, 1, 1, '#123236');
  for (let i = 0; i < 16; i++) P(g, 266 + i * 4.3, cy0 + 2, 1, 1, BRASSL);
  P(g, 266, cy0 + 4, 1, 46, BRASS); P(g, 333, cy0 + 4, 1, 46, BRASS);
  P(g, 288, cy0 + 9, 24, 24, BRASS); P(g, 289, cy0 + 10, 22, 22, color); P(g, 289, cy0 + 10, 22, 2, shade(color, 1.25));
  const m = logoMask(o.logo || 'ancre', 16);
  if (m) { const ink = emblemInk(color), x0 = 300 - Math.round(m[0].length / 2), y0 = cy0 + 21 - Math.round(m.length / 2); m.forEach((row, j) => row.forEach((on, i) => { if (on) P(g, x0 + i, y0 + j, 1, 1, ink); })); }
}

const VIEWS = { hemicycle: paintHemicycle, table: paintTable };
export function paintCouncil(g, t, o = {}) {
  g.save(); g.scale(1 / 3, 1 / 3); g.imageSmoothingEnabled = false;
  (VIEWS[o.view] || paintHemicycle)(g, t, o);
  g.restore();
}
