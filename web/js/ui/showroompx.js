// Salles d'exposition des chantiers (choix du propriétaire, 2026-12-10 : « l'impression d'une concession de luxe quand
// on choisit ses options ») : dans la fenêtre de commande d'un navire neuf, le navire flotte dans un bassin d'exposition
// sous les projecteurs, devant la salle de son chantier, chaque chantier dans le style de son pays. Même pixel fin que
// les navires (pixelship.js) : la salle, fixe, est peinte une fois par taille ; le navire, son reflet ridé et l'eau sont
// recomposés à chaque image (8 images par seconde, comme la fiche du navire).
// Les dessins se calent sur la hauteur : u = H / 150 (la salle mesure 2 × 1).
import { ramp, registerBackdrop } from './pixelship.js';
import { BAYER } from './pixel.js';

const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;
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
  k = Math.max(0, Math.min(1, k));
  const r = (a & 255) + ((b & 255) - (a & 255)) * k, g = ((a >>> 8) & 255) + (((b >>> 8) & 255) - ((a >>> 8) & 255)) * k;
  const bl = ((a >>> 16) & 255) + (((b >>> 16) & 255) - ((a >>> 16) & 255)) * k;
  return ((255 << 24) | (Math.round(bl) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
};
const rps = new Map();
// Cinq tons d'une matière (ombre profonde, ombre, ton propre, lumière, reflet), comme les navires et le bureau.
const RP = (h) => { let v = rps.get(h); if (!v) { v = ramp(h).map(I); rps.set(h, v); } return v; };
let seedN = 7;
const reseed = (n) => { seedN = n; };
const rnd = () => { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; };

class Px {
  constructor(W, H) { this.W = W; this.H = H; this.d = new Uint32Array(W * H); }
  in(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H; }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (c && this.in(x, y)) this.d[y * this.W + x] = c; }
  get(x, y) { x = Math.round(x); y = Math.round(y); return this.in(x, y) ? this.d[y * this.W + x] : 0; }
  rect(x, y, w, h, c) { const x0 = Math.round(x), y0 = Math.round(y), x1 = Math.round(x + w), y1 = Math.round(y + h); for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.set(i, j, c); }
  vgrad(x, y, w, h, cols) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    const n = cols.length - 1;
    for (let j = 0; j < h; j++) {
      const f = (j / Math.max(1, h - 1)) * n, k = Math.min(n - 1, Math.floor(f)), fr = f - k;
      for (let i = 0; i < w; i++) this.set(x + i, y + j, fr > bay(x + i, y + j) ? cols[k + 1] : cols[k]);
    }
  }
  tint(x, y, c, k) { x = Math.round(x); y = Math.round(y); if (!this.in(x, y) || k <= 0) return; const i = y * this.W + x; this.d[i] = mixI(this.d[i], c, k); }
  glow(cx, cy, rx, ry, c, k) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d < 1) this.tint(x, y, c, k * (1 - d) * (1 - d));
    }
  }
  ellipse(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.set(x, y, c);
    }
  }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }
  poly(pts, c) {
    const ys = pts.map((p) => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y <= y1; y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= y + 0.5 && by > y + 0.5) || (by <= y + 0.5 && ay > y + 0.5)) xs.push(ax + ((y + 0.5 - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.set(x, y, c);
    }
  }
  blit(src, x, y, mask = null) {
    for (let j = 0; j < src.H; j++) for (let i = 0; i < src.W; i++) {
      const c = src.d[j * src.W + i];
      if (c && (!mask || mask(i, j))) this.set(x + i, y + j, c);
    }
  }
}

// ---------- Sceau du chantier : un disque (ou un carré) à la couleur du pays, une coque blanche sur sa cale ----------
// (le métier du chantier, jamais un pavillon : les pavillons sont les compagnies)
function seal(r, col, o = {}) {
  const n = r * 2 + 1, P = new Px(n, n), red = RP(col), wh = I(o.ink || '#fbf3e6');
  const inside = (x, y) => (o.square ? Math.max(Math.abs(x - r), Math.abs(y - r)) <= r - 0.2 : Math.hypot(x - r, y - r) <= r + 0.3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!inside(x, y)) continue;
    const edge = o.square ? Math.max(Math.abs(x - r), Math.abs(y - r)) > r - 1.2 : Math.hypot(x - r, y - r) > r - 0.9;
    P.set(x, y, edge ? red[0] : x + y < r * 1.4 ? red[3] : red[2]);
  }
  const ring = r - Math.max(2, r * 0.18);
  if (o.square) { const a = Math.round(r - ring); P.rect(a, a, n - 2 * a, 1, wh); P.rect(a, n - a - 1, n - 2 * a, 1, wh); P.rect(a, a, 1, n - 2 * a, wh); P.rect(n - a - 1, a, 1, n - 2 * a, wh); }
  else if (o.serrated) for (let a = 0; a < 360; a += 1) { const t = (a * Math.PI) / 180, z = ring - (Math.abs(((a / 40) % 1) - 0.5) * 2) * Math.max(1.5, r * 0.16); P.set(r + Math.cos(t) * z, r + Math.sin(t) * z, wh); P.set(r + Math.cos(t) * ring, r + Math.sin(t) * ring, wh); }
  else for (let a = 0; a < 360; a += 1.5) P.set(r + Math.cos((a * Math.PI) / 180) * ring, r + Math.sin((a * Math.PI) / 180) * ring, wh);
  const k = r / 10, X = (v) => r + v * k, Y = (v) => r + v * k;
  P.poly([[X(-6.2), Y(-0.6)], [X(5.2), Y(-0.6)], [X(6.6), Y(-2.2)], [X(6.2), Y(1.2)], [X(5.4), Y(2.6)], [X(-5), Y(2.6)], [X(-6.4), Y(0.6)]], wh);
  P.rect(X(-5.6), Y(-3.8), Math.max(2, Math.round(2.6 * k)), Math.max(2, Math.round(3.2 * k)), wh);
  P.rect(X(-4.9), Y(-5.2), Math.max(1, Math.round(1 * k)), Math.max(1, Math.round(1.6 * k)), wh);
  P.line(X(-6.2), Y(4.6), X(6.4), Y(3.8), wh);
  for (const v of [-3.4, 0, 3.4]) P.line(X(v), Y(2.8), X(v), Y(4.2 - v * 0.06), wh);
  reseed(99 + r);
  for (let i = 0; i < n * 1.2; i++) { const x = Math.floor(rnd() * n), y = Math.floor(rnd() * n); if (P.get(x, y) === wh) P.set(x, y, red[3]); }
  return P;
}

// ---------- Vues par la baie : morceaux de paysage communs ----------
function sky(V, hz, cols) { V.vgrad(0, 0, V.W, hz, cols.map(I)); }
function stars(V, hz, n, seed) { reseed(seed); for (let i = 0; i < n; i++) V.set(Math.floor(rnd() * V.W), Math.floor(rnd() * hz * 0.6), I(rnd() < 0.3 ? '#ffffff' : '#c9d2f0')); }
function streaks(V, list, a, b) {
  for (const [cx, cy, len] of list) {
    const y = Math.round(cy * V.H), x0 = Math.round((cx - len / 2) * V.W), x1 = Math.round((cx + len / 2) * V.W);
    for (let x = x0; x <= x1; x++) { V.set(x, y, I(a)); if (x > x0 + 3 && x < x1 - 2) V.set(x, y - 1, I(b)); }
  }
}
function sea(V, hz, qy, cols, glint, gx, seed) {
  V.vgrad(0, hz, V.W, qy - hz, cols.map(I));
  reseed(seed);
  if (glint) for (let y = hz + 1; y < qy; y += 2) for (let i = 0; i < 3; i++) { const x = Math.round(gx * V.W + (rnd() - 0.5) * (8 + (y - hz) * 2)); V.rect(x, y, 2 + Math.floor(rnd() * 3), 1, I(rnd() < 0.5 ? glint[0] : glint[1])); }
}
function quay(V, qy, cols) { V.vgrad(0, qy, V.W, V.H - qy, cols.map(I)); V.rect(0, qy, V.W, 1, I(cols[0])); }
function cityLights(V, x0, x1, y0, y1, n, cols, seed) { reseed(seed); for (let i = 0; i < n; i++) V.set(x0 + Math.floor(rnd() * (x1 - x0)), y0 + Math.floor(rnd() * (y1 - y0)), I(cols[Math.floor(rnd() * cols.length)])); }
// Grand portique de chantier : pieds écartés contreventés, poutre caisson, cabine, chariot, palonnier.
function gantry(V, lx, rx, gy0, qy, hookY, u, c = {}) {
  const stl = RP(c.leg || '#8ea2b6'), wh = RP(c.beam || '#e9e6e1'), rd = RP(c.band || '#d4553f');
  const gh = Math.max(3, Math.round(V.H * 0.055)), legTop = gy0 + gh, span = Math.max(1, qy - legTop);
  const legA = (xc) => {
    const half = Math.max(3, Math.round(V.W * 0.045)), at = (y) => Math.round(1 + half * ((y - legTop) / span));
    for (let y = legTop; y < qy + 1; y++) { const s = at(y); V.set(xc - s, y, stl[1]); V.set(xc - s + 1, y, stl[3]); V.set(xc + s, y, stl[0]); V.set(xc + s - 1, y, stl[2]); }
    for (let k = 0; k < 3; k++) {
      const ya = legTop + Math.round(span * (k / 3 + 0.06)), yb = legTop + Math.round(span * ((k + 1) / 3));
      V.line(xc - at(ya) + 1, ya, xc + at(yb) - 1, yb, stl[1]); V.line(xc + at(ya) - 1, ya, xc - at(yb) + 1, yb, stl[1]);
    }
    V.rect(xc - half - 2, qy, half * 2 + 5, 2, I('#2a2436'));
  };
  legA(lx); legA(rx);
  const bx0 = lx - Math.round(V.W * 0.035), bx1 = rx + Math.round(V.W * 0.035);
  for (let x = bx0; x <= bx1; x++) for (let j = 0; j < gh; j++) {
    const band = x - bx0 < 4 || bx1 - x < 4;
    V.set(x, gy0 + j, j === 0 ? wh[4] : j === gh - 1 ? wh[0] : band ? rd[2] : j === 1 ? wh[3] : wh[2]);
  }
  for (let x = bx0 + 6; x < bx1 - 4; x += 6) V.set(x, gy0 + gh - 2, wh[1]);
  const tx = Math.round(lx + (rx - lx) * 0.58);
  V.rect(tx - 3, gy0 - 2, 8, 2, wh[2]); V.rect(tx - 3, gy0 - 2, 8, 1, wh[4]);
  V.rect(lx + 3, legTop, 5, 3, I('#33405a')); V.set(lx + 5, legTop + 1, I('#ffd27a'));
  V.line(tx - 1, legTop, tx - 1, hookY - 3, I('#2c2a3c')); V.line(tx + 2, legTop, tx + 2, hookY - 3, I('#2c2a3c'));
  V.rect(tx - 3, hookY - 3, 8, 2, I('#e0aa3e'));
  V.set(bx0, gy0 - 1, I('#ff5a4a')); V.set(bx1, gy0 - 1, I('#ff5a4a'));
}
// Coque en construction (bloc d'acier sur la cale, flanc éclairé).
function hullBlock(V, x0, x1, top, qy, col = '#4c5a7a', lit = '#e8a882') {
  V.poly([[x0, top], [x1, top], [x1 - 3, qy + 2], [x0 + 6, qy + 2]], I(col));
  V.rect(x0, top, x1 - x0, 1, I(lit));
  const dk = mixI(I(col), I('#10141c'), 0.15);
  for (let x = x0 + 6; x < x1 - 4; x += 7) V.rect(x, top + 2, 1, qy - top - 1, dk);
}
function jib(V, x, y0, qy, col, light = '#ff6b55') {
  const c = I(col), W = V.W;
  V.rect(x, y0, 2, qy - y0, c);
  V.line(x - Math.round(W * 0.08), y0 + 1, x + Math.round(W * 0.05), y0 - 4, c);
  V.line(x, y0, x + Math.round(W * 0.05), y0 - 4, c);
  V.set(x + Math.round(W * 0.05), y0 - 5, I(light));
}
// Portique à conteneurs (quai) : jambes en A, flèche relevée vers la mer.
function stsCrane(V, x, qy, h, col, u) {
  const c = RP(col), w = Math.max(6, Math.round(h * 0.38)), top = qy - h;
  for (const lx of [x, x + w]) { V.rect(lx, top + Math.round(h * 0.25), 2, qy - top - Math.round(h * 0.25), c[1]); V.set(lx, top + Math.round(h * 0.25), c[3]); }
  V.rect(x - Math.round(w * 0.8), top + Math.round(h * 0.25), Math.round(w * 2.6), 2, c[2]);
  V.line(x + Math.round(w / 2), top, x - Math.round(w * 0.8), top + Math.round(h * 0.25), c[1]);
  V.line(x + Math.round(w / 2), top, x + Math.round(w * 1.8), top + Math.round(h * 0.25), c[1]);
  V.rect(x + Math.round(w / 2) - 1, top, 3, Math.round(h * 0.25), c[2]);
  V.rect(x + 1, top + Math.round(h * 0.25) + 2, 4, 2, I('#30394a'));
  V.set(x + Math.round(w / 2), top - 1, I('#ff5a4a'));
}
function containers(V, x0, x1, qy, rows, seed) {
  const cols = ['#c9463c', '#2f6db1', '#e0a63a', '#3e8a5a', '#8a4fa0', '#d9d4c8', '#d0743a'];
  reseed(seed);
  for (let r = 0; r < rows; r++) for (let x = x0; x < x1; x += 4) V.rect(x, qy - (r + 1) * 2, 4, 2, I(cols[Math.floor(rnd() * cols.length)]));
}
// Silhouette de ville : tours aux fenêtres allumées, flèches.
function towers(V, base, list, col, win, seed) {
  reseed(seed);
  for (const [fx, fw, fh, spire] of list) {
    const x0 = Math.round(fx * V.W), w = Math.max(2, Math.round(fw * V.W)), top = base - Math.round(fh * V.H);
    V.rect(x0, top, w, base - top, I(col));
    V.rect(x0, top, 1, base - top, mixI(I(col), I('#ffffff'), 0.12));
    for (let y = top + 2; y < base - 1; y += 2) for (let x = x0 + 1; x < x0 + w - 1; x += 2) if (rnd() < 0.42) V.set(x, y, I(win[Math.floor(rnd() * win.length)]));
    if (spire) { V.line(x0 + Math.floor(w / 2), top - Math.round(spire * V.H), x0 + Math.floor(w / 2), top, I(col)); V.set(x0 + Math.floor(w / 2), top - Math.round(spire * V.H) - 1, I('#ff6b55')); }
  }
}
function hills(V, hz, amp, freq, phase, col) {
  for (let x = 0; x < V.W; x++) {
    const hh = Math.round(amp * V.H * (0.55 + 0.3 * Math.sin(x * freq + phase) + 0.15 * Math.sin(x * freq * 2.7 + phase * 2)));
    for (let y = hz - hh; y < hz; y++) V.set(x, y, I(col));
  }
}
function snowfall(V, n, seed) { reseed(seed); for (let i = 0; i < n; i++) { const x = Math.floor(rnd() * V.W), y = Math.floor(rnd() * V.H); V.set(x, y, I(rnd() < 0.5 ? '#ffffff' : '#dfe8f2')); } }

// ---------- Les neuf vues ----------
const VIEWS = {
  // Yokohama : crépuscule, montagne enneigée au sommet plat, portique et grues à flèche.
  yokohama(w, h, u) {
    const V = new Px(w, h), hz = Math.round(h * 0.66), qy = Math.round(h * 0.82);
    sky(V, hz, ['#2c2b62', '#45397a', '#6e4886', '#a8577f', '#de7b6c', '#f2a872', '#f8cf8c']);
    V.glow(w * 0.22, hz, w * 0.34, h * 0.3, I('#ffe0a0'), 0.55);
    streaks(V, [[0.15, 0.2, 0.22], [0.7, 0.13, 0.18], [0.42, 0.32, 0.14], [0.86, 0.38, 0.12]], '#f5a58c', '#e98a86');
    const cx = w * 0.62, peak = h * 0.2, bw = w * 0.42, top = w * 0.035;
    for (let x = Math.floor(cx - bw); x <= cx + bw; x++) {
      const dx = Math.abs(x - cx), uu = Math.max(0, (dx - top) / (bw - top));
      const yTop = hz - (hz - peak) * (dx < top ? 1 : (1 - uu) ** 1.55);
      const snow = yTop + (hz - peak) * (0.2 + 0.07 * Math.sin(x * 1.7) + 0.05 * Math.sin(x * 0.6)) * (dx < bw * 0.45 ? 1 : 0);
      for (let y = Math.round(yTop); y < hz; y++) {
        const lit = x < cx;
        let c = lit ? (y < (yTop + hz) / 2 ? '#8c74a3' : '#7a6597') : (y < (yTop + hz) / 2 ? '#665487' : '#5a4a7c');
        if (y < snow) c = lit ? '#fbeff2' : '#d8cde6';
        if (y === Math.round(yTop)) c = lit ? '#ffffff' : '#e6dcef';
        V.set(x, y, I(c));
      }
    }
    for (let x = 0; x < w; x++) { const hh = 2 + Math.round(1.2 + Math.sin(x * 0.3) * 0.8 + (x % 9 === 0 ? 1 : 0)); for (let y = hz - hh; y < hz; y++) V.set(x, y, I('#3b3561')); }
    cityLights(V, 0, w, hz - 2, hz, w / 3, ['#ffd27a', '#ffd27a', '#ffffff'], 5);
    sea(V, hz, qy, ['#6d68a0', '#55558e', '#434a80'], ['#ffc98a', '#f49a76'], 0.22, 6);
    quay(V, qy, ['#6b5a7c', '#3a3150', '#2a2440']);
    const hy = qy - Math.round(h * 0.1);
    hullBlock(V, Math.round(w * 0.06), Math.round(w * 0.48), hy, qy);
    gantry(V, Math.round(w * 0.07), Math.round(w * 0.46), Math.round(h * 0.2), qy, hy, u);
    for (const fx of [0.74, 0.9]) jib(V, Math.round(w * fx), Math.round(h * 0.42), qy, '#2c2640');
    return V;
  },
  // Shanghai : heure bleue sur le fleuve, tours illuminées et néons, portique rouge à droite.
  shanghai(w, h, u) {
    const V = new Px(w, h), hz = Math.round(h * 0.7), qy = Math.round(h * 0.86);
    sky(V, hz, ['#151a40', '#232b62', '#3d3a7c', '#76508a', '#c06a80', '#e99a7a']);
    stars(V, hz, w / 6, 3);
    towers(V, hz, [[0.02, 0.06, 0.28, 0], [0.09, 0.05, 0.4, 0.05], [0.15, 0.07, 0.33, 0], [0.24, 0.04, 0.55, 0.12], [0.3, 0.08, 0.3, 0],
      [0.4, 0.05, 0.46, 0.06], [0.47, 0.07, 0.62, 0.1], [0.56, 0.06, 0.38, 0], [0.63, 0.05, 0.5, 0.04], [0.7, 0.08, 0.3, 0], [0.8, 0.05, 0.44, 0.07], [0.87, 0.07, 0.34, 0], [0.95, 0.05, 0.25, 0]],
    '#232546', ['#ffd27a', '#ffe9b0', '#7fe0ff', '#ff8fc8'], 11);
    // néons des toits
    for (const [fx, col] of [[0.24, '#ff5fb0'], [0.47, '#5fe6ff'], [0.63, '#ffd24a']]) V.rect(Math.round(fx * w), Math.round(hz - h * 0.2), Math.max(2, Math.round(w * 0.04)), 1, I(col));
    sea(V, hz, qy, ['#3b3f78', '#2c3166', '#20264f'], null, 0, 2);
    reseed(4);
    for (let y = hz + 1; y < qy; y += 2) for (let i = 0; i < 6; i++) { const x = Math.floor(rnd() * w); V.rect(x, y, 1 + Math.floor(rnd() * 3), 1, I(['#ffd27a', '#7fe0ff', '#ff8fc8'][i % 3])); }
    quay(V, qy, ['#5a4a6a', '#2d2640', '#201b30']);
    const hy = qy - Math.round(h * 0.09);
    hullBlock(V, Math.round(w * 0.5), Math.round(w * 0.95), hy, qy, '#55506e', '#f2a98a');
    gantry(V, Math.round(w * 0.54), Math.round(w * 0.92), Math.round(h * 0.24), qy, hy, u, { leg: '#c4473a', beam: '#efe8e0', band: '#c4473a' });
    return V;
  },
  // Busan : heure bleue, collines piquées de fenêtres, pont suspendu illuminé, portique.
  busan(w, h, u) {
    const V = new Px(w, h), hz = Math.round(h * 0.64), qy = Math.round(h * 0.84);
    sky(V, hz, ['#14234f', '#1f3a72', '#2f5a8e', '#5b7fa6', '#a8a4b4', '#e7b996']);
    stars(V, hz, w / 8, 8);
    hills(V, hz, 0.22, 0.045, 1.2, '#26365a');
    hills(V, hz, 0.12, 0.08, 3.1, '#1d2a48');
    cityLights(V, 0, w, Math.round(hz - h * 0.2), hz, w * 1.4, ['#ffd27a', '#ffe9b0', '#ffffff', '#ffb46a'], 21);
    sea(V, hz, qy, ['#29457a', '#203a69', '#182d55'], null, 0, 3);
    // pont suspendu : deux pylônes, câbles en chaînette, tablier, lumières
    const deck = Math.round(hz + (qy - hz) * 0.25), t1 = Math.round(w * 0.3), t2 = Math.round(w * 0.78), th = Math.round(h * 0.3);
    const cab = I('#bfe8ff'), dk = I('#d9e4ee');
    for (const tx of [t1, t2]) { V.rect(tx, deck - th, 2, th + 3, I('#cfd8e2')); V.rect(tx, deck - th, 2, 1, I('#ffffff')); V.set(tx, deck - th - 1, I('#ff5a4a')); }
    for (let x = 0; x < w; x++) {
      let y;
      if (x < t1) y = deck - th + (th * 0.9) * ((t1 - x) / t1) ** 0.6 * 0.4 + th * 0.0;
      else if (x <= t2) { const f = (x - t1) / (t2 - t1); y = deck - th + th * 0.85 * (1 - (2 * f - 1) ** 2); }
      else y = deck - th + th * 0.4 * ((x - t2) / (w - t2)) ** 0.6;
      V.set(x, Math.round(y), cab);
      if (x % 4 === 0 && x > t1 && x < t2) V.line(x, Math.round(y) + 1, x, deck - 1, mixI(cab, I('#20365e'), 0.55));
      V.set(x, deck, dk); if (x % 3 === 0) V.set(x, deck + 1, I('#ffd27a'));
    }
    reseed(9);
    for (let y = deck + 3; y < qy; y += 2) for (let i = 0; i < 5; i++) { const x = Math.floor(rnd() * w); V.rect(x, y, 1 + Math.floor(rnd() * 2), 1, I(rnd() < 0.5 ? '#bfe8ff' : '#ffd27a')); }
    quay(V, qy, ['#4d5a78', '#2a3450', '#1f273e']);
    const hy = qy - Math.round(h * 0.09);
    hullBlock(V, Math.round(w * 0.04), Math.round(w * 0.42), hy, qy, '#4a5a78', '#c9d2e8');
    gantry(V, Math.round(w * 0.06), Math.round(w * 0.4), Math.round(h * 0.28), qy, hy, u, { leg: '#e08a3a', beam: '#e9edf2', band: '#2d5fa8' });
    return V;
  },
  // Singapour : nuit tropicale, rade pleine de navires au mouillage, tours au loin, portiques à conteneurs.
  singapour(w, h, u) {
    const V = new Px(w, h), hz = Math.round(h * 0.6), qy = Math.round(h * 0.85);
    sky(V, hz, ['#12203a', '#1d3552', '#2f4f66', '#5c6f78', '#b08a7a']);
    // banc de nuages roses sur l'horizon
    for (let x = 0; x < w; x++) { const hh = Math.round(h * (0.05 + 0.03 * Math.sin(x * 0.09) + 0.02 * Math.sin(x * 0.27))); for (let y = hz - hh - Math.round(h * 0.12); y < hz - Math.round(h * 0.12); y++) V.set(x, y, I(y < hz - hh - Math.round(h * 0.12) + 2 ? '#d99a8a' : '#a77a7e')); }
    towers(V, hz, [[0.55, 0.04, 0.24, 0], [0.6, 0.05, 0.32, 0.04], [0.66, 0.04, 0.27, 0], [0.71, 0.05, 0.36, 0], [0.77, 0.04, 0.22, 0], [0.82, 0.06, 0.3, 0.05], [0.9, 0.04, 0.2, 0]],
      '#25374a', ['#ffe0a0', '#bff3ff', '#ffffff'], 13);
    sea(V, hz, qy, ['#24485a', '#1c3b4d', '#152e3e'], null, 0, 2);
    // navires au mouillage : coques sombres et feux
    reseed(17);
    for (let i = 0; i < 14; i++) {
      const y = hz + 2 + Math.floor(rnd() * (qy - hz - 6)), len = Math.round((4 + rnd() * 10) * (0.5 + (y - hz) / (qy - hz))), x = Math.floor(rnd() * (w - len));
      V.rect(x, y, len, 1, I('#0f1d28')); V.rect(x + len - 2, y - 2, 2, 2, I('#0f1d28'));
      V.set(x, y - 1, I('#fff1c0')); V.set(x + len - 1, y - 3, I('#fff1c0')); V.set(x + Math.floor(len / 2), y + 1, I('#3a6070'));
    }
    quay(V, qy, ['#4a5a5e', '#2a3638', '#1d2729']);
    containers(V, Math.round(w * 0.03), Math.round(w * 0.6), qy, 2, 7);
    for (const fx of [0.06, 0.25, 0.44]) stsCrane(V, Math.round(w * fx), qy, Math.round(h * 0.42), '#d24b3c', u);
    return V;
  },
  // Dubaï : couchant doré sur le Golfe, tours effilées au loin, cale sèche et grand navire.
  dubai(w, h, u) {
    const V = new Px(w, h), hz = Math.round(h * 0.68), qy = Math.round(h * 0.84);
    sky(V, hz, ['#3b4a8a', '#6a5c98', '#c4708a', '#f09a6a', '#ffc670', '#ffe2a0']);
    V.ellipse(w * 0.7, hz - h * 0.08, h * 0.07, h * 0.07, I('#fff2c8'));
    V.glow(w * 0.7, hz - h * 0.08, w * 0.3, h * 0.25, I('#fff0b0'), 0.5);
    towers(V, hz, [[0.08, 0.04, 0.3, 0], [0.13, 0.03, 0.4, 0.06], [0.18, 0.05, 0.26, 0], [0.32, 0.03, 0.6, 0.16], [0.37, 0.04, 0.34, 0], [0.44, 0.04, 0.42, 0.05], [0.86, 0.04, 0.28, 0], [0.92, 0.05, 0.36, 0.04]],
      '#5a4a6e', ['#ffe0a0', '#fff6d8'], 19);
    sea(V, hz, qy, ['#d9a07a', '#a07a8a', '#6a6a94'], ['#fff2c0', '#ffd890'], 0.7, 5);
    quay(V, qy, ['#9a8470', '#5a4c44', '#3e3530']);
    // cale sèche : grand navire à sec, portique jaune
    const hy = qy - Math.round(h * 0.12);
    hullBlock(V, Math.round(w * 0.1), Math.round(w * 0.55), hy, qy, '#4a4f6a', '#ffc690');
    V.rect(Math.round(w * 0.42), hy - Math.round(h * 0.06), Math.round(w * 0.08), Math.round(h * 0.06), I('#e9e4dc'));
    gantry(V, Math.round(w * 0.06), Math.round(w * 0.58), Math.round(h * 0.26), qy, hy - Math.round(h * 0.07), u, { leg: '#e0b13a', beam: '#f2ede4', band: '#e0b13a' });
    return V;
  },
  // Rotterdam : soir couvert avec une éclaircie rose, terminal à conteneurs, pont à haubans, éoliennes.
  rotterdam(w, h, u) {
    const V = new Px(w, h), hz = Math.round(h * 0.7), qy = Math.round(h * 0.84);
    sky(V, hz, ['#4a5468', '#5c667a', '#77808e', '#a9a2a2', '#e8b49a', '#f2cfa8']);
    for (const [cx, cy, rw, rh] of [[0.2, 0.18, 0.3, 0.07], [0.62, 0.12, 0.36, 0.08], [0.9, 0.3, 0.2, 0.05], [0.4, 0.36, 0.28, 0.05]]) {
      V.ellipse(cx * w, cy * h, rw * w * 0.5, rh * h, I('#6b7488')); V.ellipse(cx * w - 2, cy * h - 1, rw * w * 0.45, rh * h * 0.6, I('#7f879a'));
    }
    // éoliennes au large
    for (const fx of [0.08, 0.14, 0.2, 0.9]) { const x = Math.round(fx * w), tp = hz - Math.round(h * 0.12); V.line(x, tp, x, hz, I('#c9ccd2')); V.line(x, tp, x - 3, tp - 2, I('#e2e4e8')); V.line(x, tp, x + 3, tp - 2, I('#e2e4e8')); V.line(x, tp, x, tp + 3, I('#e2e4e8')); }
    // pont à haubans
    const px = Math.round(w * 0.64), deck = hz - Math.round(h * 0.03), ph = Math.round(h * 0.32);
    V.line(px, deck, px + Math.round(w * 0.03), deck - ph, I('#f0f0ec')); V.line(px + 1, deck, px + Math.round(w * 0.03) + 1, deck - ph, I('#d0d2d0'));
    for (let i = 1; i <= 7; i++) { V.line(px + Math.round(w * 0.03) * (1 - i / 9), deck - ph + Math.round((ph * i) / 9), px - Math.round(w * 0.025 * i), deck, I('#cfd3d6')); V.line(px + Math.round(w * 0.03) * (1 - i / 9), deck - ph + Math.round((ph * i) / 9), px + Math.round(w * 0.02 * i), deck, I('#cfd3d6')); }
    V.rect(Math.round(w * 0.45), deck, Math.round(w * 0.4), 1, I('#e8e8e4'));
    sea(V, hz, qy, ['#7a8890', '#5e6e78', '#4a5a66'], ['#f2c6a0', '#d8b4a0'], 0.8, 4);
    quay(V, qy, ['#6e6a66', '#3e3a38', '#2c2a28']);
    containers(V, Math.round(w * 0.02), Math.round(w * 0.55), qy, 3, 9);
    for (const fx of [0.05, 0.22, 0.39]) stsCrane(V, Math.round(w * fx), qy, Math.round(h * 0.46), '#2f6db1', u);
    return V;
  },
  // Ras Laffan : nuit sur l'usine à gaz, rampes de tuyaux éclairées, réservoirs, torchères, méthanier à quai.
  ras_laffan(w, h, u) {
    const V = new Px(w, h), hz = Math.round(h * 0.66), qy = Math.round(h * 0.84);
    sky(V, hz, ['#0f1430', '#1b2148', '#2e2a58', '#5a3a5a', '#a2565a']);
    stars(V, hz, w / 5, 12);
    // réservoirs à dôme
    for (const [fx, fw] of [[0.58, 0.12], [0.73, 0.12], [0.87, 0.1]]) {
      const x0 = Math.round(fx * w), tw = Math.round(fw * w), th = Math.round(h * 0.16), top = hz - th;
      V.rect(x0, top, tw, th, I('#c9ccd6')); V.rect(x0, top, Math.max(1, Math.round(tw * 0.2)), th, I('#e4e6ee')); V.rect(x0 + tw - 2, top, 2, th, I('#9aa0b2'));
      V.ellipse(x0 + tw / 2, top, tw / 2, Math.max(2, th * 0.18), I('#d8dae2'));
      for (let y = top + 3; y < hz; y += 4) V.rect(x0, y, tw, 1, I('#b4b8c6'));
      V.set(x0 + Math.floor(tw / 2), top - Math.round(th * 0.18) - 1, I('#ff5a4a'));
    }
    // rampes de tuyaux et colonnes éclairées
    for (let x = 0; x < w * 0.56; x += 3) { const hh = Math.round(h * (0.06 + 0.05 * ((x * 7) % 5) / 5)); V.rect(x, hz - hh, 2, hh, I('#3a3550')); if ((x * 13) % 7 < 3) V.set(x, hz - hh, I('#ffb24a')); }
    for (const fx of [0.12, 0.3, 0.46]) { const x = Math.round(fx * w), hh = Math.round(h * 0.26); V.rect(x, hz - hh, 3, hh, I('#46405e')); for (let y = hz - hh + 2; y < hz; y += 3) V.set(x + 1, y, I('#ffd27a')); }
    // torchères
    for (const fx of [0.22, 0.52]) {
      const x = Math.round(fx * w), top = hz - Math.round(h * 0.4);
      V.rect(x, top, 1, hz - top, I('#5a5470'));
      V.glow(x, top - 4, w * 0.08, h * 0.12, I('#ffb04a'), 0.55);
      V.poly([[x - 2, top], [x + 2, top], [x + 1, top - 7], [x, top - 10], [x - 1, top - 6]], I('#ffcf5a')); V.poly([[x - 1, top], [x + 1, top], [x, top - 5]], I('#fff4c0'));
    }
    sea(V, hz, qy, ['#3a3868', '#2a2a55', '#1d1f42'], ['#ffb04a', '#ff8a4a'], 0.37, 3);
    quay(V, qy, ['#55506a', '#2e2a40', '#221f30']);
    // méthanier à quai, cuves sphériques
    const sy = qy - 1, sx0 = Math.round(w * 0.05), sx1 = Math.round(w * 0.6);
    V.poly([[sx0, sy - Math.round(h * 0.05)], [sx1, sy - Math.round(h * 0.05)], [sx1 - 4, sy], [sx0 + 3, sy]], I('#2f3a55'));
    for (let i = 0; i < 4; i++) { const cx = sx0 + Math.round((sx1 - sx0) * (0.18 + i * 0.2)); V.ellipse(cx, sy - Math.round(h * 0.07), Math.round(w * 0.045), Math.round(h * 0.055), I('#e8e2d8')); V.ellipse(cx - 1, sy - Math.round(h * 0.085), Math.round(w * 0.025), Math.round(h * 0.025), I('#fbf6ee')); }
    V.rect(sx0 + 2, sy - Math.round(h * 0.12), Math.round(w * 0.04), Math.round(h * 0.07), I('#f0ece4'));
    return V;
  },
  // Haïfa : crépuscule méditerranéen, la montagne et ses terrasses de lumières, cyprès, grues du port.
  haifa(w, h, u) {
    const V = new Px(w, h), hz = Math.round(h * 0.7), qy = Math.round(h * 0.85);
    sky(V, hz, ['#283a78', '#3d4f92', '#6a62a2', '#b07aa2', '#ef9e8a', '#f8c89a']);
    streaks(V, [[0.2, 0.22, 0.2], [0.55, 0.15, 0.16]], '#f2a69a', '#d98a96');
    // la montagne en pente vers la droite, ville en terrasses
    for (let x = 0; x < w; x++) {
      const f = x / w, top = hz - Math.round(h * (0.06 + 0.5 * Math.max(0, f - 0.25) ** 1.2 + 0.02 * Math.sin(x * 0.2)));
      for (let y = top; y < hz; y++) V.set(x, y, I(y < top + 2 ? '#5a5a86' : '#3e4270'));
    }
    reseed(31);
    for (let i = 0; i < w * 1.2; i++) {
      const x = Math.floor(rnd() * w), f = x / w, top = hz - Math.round(h * (0.06 + 0.5 * Math.max(0, f - 0.25) ** 1.2));
      const y = top + 2 + Math.floor(rnd() * Math.max(1, hz - top - 2));
      if (y < hz) V.set(x, y, I(rnd() < 0.7 ? '#ffd890' : '#ffffff'));
    }
    for (const [fx, fh] of [[0.62, 0.12], [0.66, 0.09], [0.82, 0.14]]) { // cyprès
      const x = Math.round(fx * w), top = hz - Math.round(h * 0.3 * (fx - 0.2)) - Math.round(fh * h);
      for (let y = top; y < top + Math.round(fh * h); y++) { const s = Math.round(1.5 * Math.sin(((y - top) / (fh * h)) * Math.PI)); V.rect(x - s, y, s * 2 + 1, 1, I('#243a3a')); }
    }
    sea(V, hz, qy, ['#5a6aa8', '#44569a', '#334685'], ['#ffc49a', '#f29a8a'], 0.35, 6);
    quay(V, qy, ['#6a6680', '#3a3850', '#2a283c']);
    const hy = qy - Math.round(h * 0.09);
    hullBlock(V, Math.round(w * 0.08), Math.round(w * 0.46), hy, qy, '#4a5a7e', '#f0b090');
    gantry(V, Math.round(w * 0.1), Math.round(w * 0.44), Math.round(h * 0.28), qy, hy, u, { leg: '#f2f2ee', beam: '#2a5aa8', band: '#f2f2ee' });
    return V;
  },
  // Gdańsk : soir d'hiver, neige, maisons à pignons colorées sur l'eau, vieille grue de bois, grues du chantier.
  gdansk(w, h, u) {
    const V = new Px(w, h), hz = Math.round(h * 0.72), qy = Math.round(h * 0.86);
    sky(V, hz, ['#1d2a4e', '#2c3d66', '#44587e', '#6f7c98', '#a8a6b4']);
    // grues du chantier, à gauche
    for (const [fx, fh] of [[0.06, 0.55], [0.2, 0.48]]) {
      const x = Math.round(fx * w), top = hz - Math.round(fh * h);
      V.rect(x, top, 2, hz - top, I('#3d6a5a')); V.line(x - Math.round(w * 0.05), top + 2, x + Math.round(w * 0.1), top - 3, I('#3d6a5a')); V.line(x, top, x + Math.round(w * 0.1), top - 3, I('#3d6a5a'));
      V.set(x + Math.round(w * 0.1), top - 4, I('#ff6b55'));
    }
    // maisons à pignons, étroites et colorées, toits enneigés, fenêtres allumées
    const housesCol = ['#c9584a', '#e0b05a', '#5a8a7a', '#d98a6a', '#8a6aa0', '#e6d6b0', '#4a7aa8', '#c97a3a'];
    reseed(41);
    let x = Math.round(w * 0.3);
    const base = hz;
    while (x < w * 0.96) {
      const hw = Math.round(w * (0.05 + rnd() * 0.025)), hh = Math.round(h * (0.2 + rnd() * 0.12)), top = base - hh, col = housesCol[Math.floor(rnd() * housesCol.length)];
      const dk = mixI(I(col), I('#202040'), 0.45);
      V.rect(x, top, hw, hh, dk);
      // pignon à gradins
      const gh = Math.round(hw * 0.7);
      for (let s = 0; s < 3; s++) V.rect(x + Math.round((hw * s) / 6), top - Math.round((gh * (s + 1)) / 3), hw - Math.round((hw * s) / 3), Math.round(gh / 3), dk);
      V.rect(x + Math.round(hw / 2) - 1, top - gh - 1, 2, 2, I('#f4f6fa'));
      for (let s = 0; s < 3; s++) V.rect(x + Math.round((hw * s) / 6), top - Math.round((gh * (s + 1)) / 3), hw - Math.round((hw * s) / 3), 1, I('#f4f6fa'));
      for (let y = top + 2; y < base - 2; y += 4) for (let i = x + 1; i < x + hw - 1; i += 3) if (rnd() < 0.6) V.rect(i, y, 1, 2, I(rnd() < 0.7 ? '#ffd27a' : '#ffb46a'));
      x += hw + 1;
    }
    // vieille grue de bois : tour sombre et son bras
    const gx = Math.round(w * 0.82), gt = base - Math.round(h * 0.42);
    V.rect(gx, gt, Math.round(w * 0.07), base - gt, I('#3a2f36')); V.rect(gx - 2, gt - 2, Math.round(w * 0.07) + 4, 3, I('#2a2228'));
    V.rect(gx - 2, gt - 3, Math.round(w * 0.07) + 4, 1, I('#f4f6fa'));
    sea(V, hz, qy, ['#3a4a6a', '#2e3c5a', '#24304a'], ['#ffd27a', '#ffb46a'], 0.6, 7);
    quay(V, qy, ['#e8eef6', '#c9d3e0', '#a9b4c6']); // quai enneigé
    snowfall(V, w * h * 0.012, 43);
    return V;
  },
};

// ---------- Pièces de salle communes ----------
// Arc brisé : profondeur sous la pointe à l'écart dx (0 au centre, 1 aux naissances). Chaque moitié est un arc de cercle
// centré sur la naissance opposée (arc gothique), aplati à la hauteur a.
const gothic = (dx, a) => a * (1 - Math.sqrt(Math.max(0, 4 - (Math.min(1, dx) + 1) ** 2)) / Math.sqrt(3));
function post(P, x, y0, y1, w, base) {
  const r = RP(base);
  for (let y = y0; y < y1; y++) for (let i = 0; i < w; i++) P.set(x + i, y, i === 0 || i === w - 1 ? r[0] : i === 1 ? r[4] : i === 2 ? r[3] : i === w - 2 ? r[1] : r[2]);
}
function roundPost(P, x, y0, y1, w, base) { // colonne ronde : lumière sur un côté, ombre de l'autre
  const r = RP(base);
  for (let y = y0; y < y1; y++) for (let i = 0; i < w; i++) { const f = i / (w - 1); P.set(x + i, y, f < 0.12 ? r[1] : f < 0.35 ? r[4] : f < 0.55 ? r[3] : f < 0.85 ? r[2] : r[0]); }
}
function beamH(P, x0, x1, y, h, base) {
  const r = RP(base);
  for (let x = x0; x < x1; x++) for (let j = 0; j < h; j++) P.set(x, y + j, j === 0 ? r[3] : j === h - 1 ? r[0] : j === 1 ? r[2] : r[1]);
}
function spotCone(P, sx, top, bottom, spread, k, col) {
  for (let y = top + 2; y < bottom; y++) {
    const f = (y - top) / (bottom - top), half = 1.5 + spread * f;
    for (let x = Math.floor(sx - half); x <= sx + half; x++) {
      const e = Math.abs(x - sx) / half, kk = k * (1 - f * 0.55) * (e > 0.8 ? (bay(x, y) < 0.5 ? 0.5 : 0) : 1);
      P.tint(x, y, I(col), kk);
    }
  }
  P.rect(sx - 2, top - 1, 5, 3, I('#1d1a1c')); P.rect(sx - 1, top + 1, 3, 1, I('#fff6dc'));
}
// Une plante en pot sur un socle (utilitaire des accessoires).
function leafPad(P, cx, cy, rx, ry, base) { const r = RP(base); P.ellipse(cx, cy + 0.6, rx, ry, r[0]); P.ellipse(cx, cy, Math.max(1, rx - 0.5), Math.max(1, ry - 0.4), r[2]); for (let i = -rx + 1; i < rx - 1; i += 2) P.set(cx + i, cy - ry + 1, r[3]); }

// ---------- Les neuf salles : murs, bandeau, plafond, poteaux, lumières, sol, accessoire, sceau ----------
// panel(P, x, y, w, h, c) : un pan de mur entre deux poteaux ; frieze(P, c) : le bandeau sous le plafond ;
// light(P, cx, c) : la lumière suspendue de chaque pan ; floor : teinte du sol (reflet poli) et son motif ;
// prop(P, c) : l'accessoire au premier plan à gauche ; seal : couleur et forme du sceau sur le chevalet de droite.
const STYLES = {
  yokohama: {
    dark: '#3a2a20', postCol: '#d3a96a', ceil: '#b98d55', beam: '#6e4c2f', mullion: '#2a2420', rim: '#b9b4ab',
    water: ['#3a8a8e', '#2b6f78', '#1f5562'], lamp: '#fff4d6', floorCol: '#4a3226', floorTint: '#3b281e', seal: { col: '#cf3d2b' }, board: '#231c20',
    panel(P, x, y, w, h, c) { shoji(P, x, y, w, h - c.q(6), c); beamH(P, x, x + w, y + h - c.q(6), c.q(6), '#8f6a3f'); },
    frieze(P, c) { transomJp(P, 0, c.W, c.ceil + c.q(3), c.q(10)); beamH(P, 0, c.W, c.wy - c.q(3), c.q(4), '#6e4c2f'); },
    light(P, cx, c) { chochin(P, cx, c.ceil + c.q(6), c.q(7), c.q(9)); },
    floorLines: '#26180f', prop(P, c) { bonsai(P, c.q(2), c.H, c.u * 1.2); },
  },
  shanghai: {
    dark: '#161214', postCol: '#24201f', ceil: '#221c1e', beam: '#1a1517', mullion: '#121012', rim: '#2c2b30', rimEdge: '#5fa58e',
    water: ['#2f7d6d', '#226357', '#184a42'], lamp: '#f6f1e4', floorCol: '#1c1a1d', floorTint: '#121014', seal: { col: '#c8322a', square: true }, board: '#1b1618',
    panel(P, x, y, w, h, c) { decoPanel(P, x, y, w, h, c); },
    frieze(P, c) { decoFrieze(P, c); },
    light(P, cx, c) { decoSconce(P, cx, c); },
    post(P, x, y0, y1, w, c) { post(P, x, y0, y1, w, '#2a2426'); for (let y = y0; y < y1; y++) { P.set(x + 2, y, I('#5fa58e')); P.set(x + w - 3, y, I('#3e7a68')); } P.rect(x, y0 + c.q(4), w, 1, I('#a8784e')); },
    floorLines: '#e8dfc8', floorInlay: true, prop(P, c) { porcelainVase(P, c); },
  },
  busan: {
    dark: '#2a1d16', postCol: '#7a4a2c', ceil: '#5a3a26', beam: '#4a2f20', mullion: '#2a1d16', rim: '#c4c0b6',
    water: ['#6fb3a0', '#4f9584', '#3a7666'], lamp: '#fff3d8', floorCol: '#c9944e', floorTint: '#a8773c', seal: { col: '#2d4f9e' }, board: '#2a1d16',
    panel(P, x, y, w, h, c) { hanji(P, x, y, w, h, c); },
    frieze(P, c) { dancheong(P, c); },
    light(P, cx, c) { cheongsa(P, cx, c); },
    post(P, x, y0, y1, w) { roundPost(P, x, y0, y1, w, '#7a4a2c'); },
    floorLines: '#8a5f2c', floorGrid: true, prop(P, c) { moonJar(P, c); },
  },
  singapour: {
    dark: '#24302c', postCol: '#f2ece0', ceil: '#f4efe6', beam: '#d9cfc0', mullion: '#2f4a3e', rim: '#e8e3da', speckle: true,
    water: ['#3fb6b0', '#2a9696', '#1d7377'], lamp: '#fff8e6', floorCol: '#b9644a', floorTint: '#8a4a3a', seal: { col: '#1e8c86' }, board: '#2f4a3e',
    panel(P, x, y, w, h, c) { peranakan(P, x, y, w, h, c); },
    frieze(P, c) { cornice(P, c); },
    light(P, cx, c) { ceilingFan(P, cx, c); },
    post(P, x, y0, y1, w, c) { post(P, x, y0, y1, w, '#f2ece0'); P.rect(x - 1, y0, w + 2, c.q(3), I('#9fd8c4')); },
    floorLines: '#e8d6b8', floorTiles: true, prop(P, c) { orchid(P, c); },
  },
  dubai: {
    dark: '#2b2118', postCol: '#efe9e0', ceil: '#f4efe8', beam: '#d8cfc2', mullion: '#3a3028', rim: '#f0ebe4',
    water: ['#45c1c4', '#2ea3ab', '#1f8090'], lamp: '#fff2d6', floorCol: '#e6dfd4', floorTint: '#bfb3a2', seal: { col: '#16697a' }, board: '#2b2118',
    panel(P, x, y, w, h, c) { mashrabiya(P, x, y, w, h, c); },
    frieze(P, c) { starFrieze(P, c); },
    light(P, cx, c) { copperLantern(P, cx, c); },
    post(P, x, y0, y1, w) { marblePost(P, x, y0, y1, w); },
    floorLines: '#a89a86', floorStars: true, prop(P, c) { datePalm(P, c); },
  },
  rotterdam: {
    dark: '#211a17', postCol: '#2a2c30', ceil: '#2c2a2a', beam: '#3a3c40', mullion: '#1c1d20', rim: '#9a9893',
    water: ['#5f8a86', '#4a726f', '#385a58'], lamp: '#fff0d0', floorCol: '#8a5e36', floorTint: '#5e3e22', seal: { col: '#2a4f9c' }, board: '#1c1d20',
    panel(P, x, y, w, h, c, side) { brickWall(P, x, y, w, h, c); delftTiles(P, x, y, w, h, c, side); },
    frieze(P, c) { steelFrieze(P, c); },
    light(P, cx, c) { enamelLamp(P, cx, c); },
    post(P, x, y0, y1, w) { steelPost(P, x, y0, y1, w); },
    floorLines: '#5e3e22', floorHerring: true, prop(P, c) { tulips(P, c); },
  },
  ras_laffan: {
    dark: '#2a1d1c', postCol: '#d8c7a4', ceil: '#3a2a22', beam: '#2a1d18', mullion: '#2a1d1c', rim: '#d8c7a4',
    water: ['#2f9fa6', '#21818c', '#186270'], lamp: '#fff0d0', floorCol: '#cdb894', floorTint: '#9a8462', seal: { col: '#7d1d3f', serrated: true }, board: '#3a1424',
    panel(P, x, y, w, h, c) { limestoneNiche(P, x, y, w, h, c); },
    frieze(P, c) { carvedFrieze(P, c); },
    light(P, cx, c) { fanous(P, cx, c); },
    post(P, x, y0, y1, w) { post(P, x, y0, y1, w, '#d8c7a4'); },
    ceilDraw(P, c) { palmCeiling(P, c); },
    floorLines: '#9a8462', prop(P, c) { dallah(P, c); },
  },
  haifa: {
    dark: '#2c2a28', postCol: '#f4f2ee', ceil: '#f6f4f0', beam: '#e2ded6', mullion: '#1e1e20', rim: '#e3d3b0',
    water: ['#3a86c0', '#2b6ca3', '#1f5486'], lamp: '#f6f8ff', floorCol: '#b8b0a4', floorTint: '#8e867c', seal: { col: '#2a5aa8' }, board: '#1e1e20',
    panel(P, x, y, w, h, c) { bauhaus(P, x, y, w, h, c); },
    frieze(P, c) { bauhausFrieze(P, c); },
    light(P, cx, c) { globeLamp(P, cx, c); },
    post(P, x, y0, y1, w) { roundPost(P, x, y0, y1, w, '#efece6'); },
    floorLines: '#a39a8e', floorTerrazzo: true, prop(P, c) { oliveTree(P, c); },
  },
  gdansk: {
    dark: '#1f1714', postCol: '#4a3324', ceil: '#3a281c', beam: '#2e2016', mullion: '#1f1714', rim: '#8e8c8a', arch: true,
    water: ['#4f6f7c', '#3c5966', '#2c4450'], lamp: '#ffe6b8', floorCol: '#3a2a20', floorTint: '#2a1d16', seal: { col: '#b8322a' }, board: '#2a1d16',
    panel(P, x, y, w, h, c) { hanseatic(P, x, y, w, h, c); },
    frieze(P, c) { brickArches(P, c); },
    light(P, cx, c) { amberLamp(P, cx, c); },
    post(P, x, y0, y1, w) { post(P, x, y0, y1, w, '#4a3324'); },
    floorLines: '#1a120c', prop(P, c) { amberCase(P, c); },
  },
};

// ----- Yokohama -----
function shoji(P, x0, y0, w, h, c) {
  const pap = ['#fdf3d6', '#f8e8c2', '#f1dcae'].map(I), lat = RP('#a37a46');
  P.vgrad(x0, y0, w, h, pap);
  P.glow(x0 + w / 2, y0 + c.q(24), w * 0.6, c.q(30), I('#fffbea'), 0.6);
  const cw = c.q(9), ch = c.q(12);
  for (let x = x0 + cw; x < x0 + w - 2; x += cw) for (let y = y0; y < y0 + h; y++) { P.set(x, y, lat[2]); P.set(x + 1, y, mixI(P.get(x + 1, y), lat[0], 0.18)); }
  for (let y = y0 + ch; y < y0 + h - 2; y += ch) for (let x = x0; x < x0 + w; x++) { P.set(x, y, lat[2]); P.set(x, y + 1, mixI(P.get(x, y + 1), lat[0], 0.15)); }
  for (let y = y0; y < y0 + h; y++) { P.set(x0, y, lat[1]); P.set(x0 + 1, y, lat[3]); P.set(x0 + w - 1, y, lat[0]); P.set(x0 + w - 2, y, lat[1]); }
}
function transomJp(P, x0, x1, y, h) {
  const r = RP('#8f6a3f'), pap = I('#f6e2b6');
  P.rect(x0, y, x1 - x0, h, r[1]);
  for (let x = x0 + 2; x < x1 - 1; x++) {
    const m = (x - x0) % 8;
    for (let j = 2; j < h - 2; j++) P.set(x, y + j, m === 0 ? r[2] : (m === 1 ? r[3] : (((x + j) % 8 === 0 || (x - j) % 8 === 0) ? r[2] : pap)));
  }
  for (let x = x0; x < x1; x++) { P.set(x, y, r[3]); P.set(x, y + h - 1, r[0]); }
}
function chochin(P, cx, top, rx, ry) {
  const lac = RP('#231c20'), cy = top + 3 + ry;
  P.line(cx, 0, cx, top, I('#2a1f1a'));
  P.glow(cx, cy, rx * 4.2, ry * 3.2, I('#ffd99a'), 0.42);
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) continue;
    const e = Math.abs(x - cx) / rx;
    let col = e < 0.35 ? '#fffbe8' : e < 0.65 ? '#ffeec4' : e < 0.88 ? '#f7d394' : '#e3a95e';
    if ((y - Math.round(cy - ry)) % 3 === 0) col = e < 0.5 ? '#f6dea8' : '#dca05a';
    P.set(x, y, I(col));
  }
  P.ellipse(cx, cy + 1, Math.max(1.5, rx * 0.32), Math.max(1.5, rx * 0.32), I('#cf3d2b'));
  const bw = Math.round(rx * 1.2) + 1, bx = cx - Math.round(rx * 0.6);
  P.rect(bx, cy - ry - 2, bw, 3, lac[1]); P.rect(bx, cy - ry - 2, bw, 1, lac[3]);
  P.rect(bx, cy + ry, bw, 3, lac[1]); P.rect(bx, cy + ry + 2, bw, 1, lac[0]);
  P.set(cx, cy + ry + 3, I('#cf3d2b')); P.set(cx, cy + ry + 4, I('#cf3d2b'));
}
function bonsai(P, x, floorY, s) {
  const lac = RP('#231c20'), bark = RP('#6a4a32'), pot = RP('#2f4f66');
  const tw = Math.round(30 * s), th = Math.round(14 * s), ty = floorY - th;
  P.rect(x, ty, tw, 2, lac[3]); P.rect(x, ty + 2, tw, 2, lac[1]);
  P.rect(x + 2, ty + 4, 2, th - 4, lac[1]); P.rect(x + tw - 4, ty + 4, 2, th - 4, lac[1]);
  P.rect(x + 2, ty + 4, tw - 4, 1, lac[0]);
  const pw = Math.round(18 * s), px0 = x + Math.round((tw - pw) / 2), py = ty - Math.round(4 * s);
  P.rect(px0, py, pw, Math.round(4 * s), pot[2]); P.rect(px0, py, pw, 1, pot[3]); P.rect(px0 + 1, py + Math.round(4 * s) - 1, pw - 2, 1, pot[0]);
  const bx = px0 + Math.round(pw * 0.45);
  const trunk = [[0, 0], [-2, -3], [-1, -6], [2, -9], [4, -11], [3, -14]].map(([dx, dy]) => [bx + dx * s, py + dy * s]);
  for (let i = 0; i + 1 < trunk.length; i++) { P.line(trunk[i][0], trunk[i][1], trunk[i + 1][0], trunk[i + 1][1], bark[1]); P.line(trunk[i][0] + 1, trunk[i][1], trunk[i + 1][0] + 1, trunk[i + 1][1], bark[2]); }
  for (const [dx, dy, rx, ry] of [[-6, -9, 7, 2.6], [7, -12, 6, 2.4], [2, -16, 6, 2.6], [-3, -5, 4, 1.8]]) leafPad(P, bx + dx * s, py + dy * s, rx * s, ry * s, '#3f6b45');
}

// ----- Shanghai : Art déco du quai -----
function decoPanel(P, x, y, w, h, c) {
  const iv = ['#f3ead6', '#eadfc6', '#dcceb0'].map(I), jade = RP('#5fa58e'), br = I('#a8784e'), blk = I('#1f1a1c');
  P.vgrad(x, y, w, h, iv);
  // éventail de rayons depuis le bas, jade
  const cx = x + w / 2, by = y + h - c.q(10), R = Math.min(w * 0.46, h * 0.62);
  for (let a = 0; a < 13; a++) {
    const t = Math.PI * (0.06 + (a / 12) * 0.88);
    P.line(cx, by, cx - Math.cos(t) * R, by - Math.sin(t) * R, a % 2 ? jade[2] : jade[3]);
  }
  for (let a = 0; a < 180; a += 1) { const t = (a * Math.PI) / 180; P.set(cx - Math.cos(t) * R, by - Math.sin(t) * R, br); P.set(cx - Math.cos(t) * R * 0.3, by - Math.sin(t) * R * 0.3, jade[1]); }
  P.ellipse(cx, by, R * 0.18, R * 0.18, jade[2]);
  P.rect(x, by, w, h - (by - y), blk); P.rect(x, by, w, 1, br); P.rect(x, by + c.q(3), w, 1, jade[2]);
  // cadre en gradins : filet de bronze aux coins à redans, cannelures de jade sur les bords
  const m = c.q(5), st2 = c.q(3), fx0 = x + m, fx1 = x + w - m - 1, fy0 = y + m + c.q(2), fy1 = by - c.q(4);
  P.rect(fx0 + st2, fy0, fx1 - fx0 - 2 * st2, 1, br); P.rect(fx0 + st2, fy1, fx1 - fx0 - 2 * st2, 1, br);
  P.rect(fx0, fy0 + st2, 1, fy1 - fy0 - 2 * st2, br); P.rect(fx1, fy0 + st2, 1, fy1 - fy0 - 2 * st2, br);
  for (const [ax, ay, sx, sy] of [[fx0, fy0, 1, 1], [fx1, fy0, -1, 1], [fx0, fy1, 1, -1], [fx1, fy1, -1, -1]]) { P.rect(Math.min(ax, ax + sx * st2), ay + sy * st2, st2 + 1, 1, br); P.rect(ax + sx * st2, Math.min(ay, ay + sy * st2), 1, st2 + 1, br); }
  for (let yy = y + c.q(4); yy < by; yy++) for (const fx of [x + c.q(2), x + w - c.q(3)]) P.set(fx, yy, jade[1]);
  P.rect(x, y, w, c.q(2), blk); P.rect(x, y + c.q(2), w, 1, br);
  P.glow(cx, y + c.q(18), w * 0.6, c.q(26), I('#fffaf0'), 0.35);
}
function decoFrieze(P, c) {
  const y = c.ceil + c.q(2), h = c.wy - y, blk = I('#1d181a'), jade = I('#5fa58e'), iv = I('#efe5cf'), br = I('#a8784e');
  P.rect(0, y, c.W, h, blk);
  const step = c.q(8);
  for (let x = 0; x < c.W; x++) {
    const m = x % step, zig = Math.abs(m - step / 2) / (step / 2); // dents en gradins
    const top = y + c.q(3) + Math.round(zig * (h - c.q(7)) * 0.5);
    for (let j = top; j < y + h - c.q(3); j++) P.set(x, j, (j - top) % c.q(3) === 0 ? jade : iv);
  }
  P.rect(0, y, c.W, 1, br); P.rect(0, y + h - c.q(2), c.W, 1, br);
}
function decoSconce(P, cx, c) {
  const y = c.wy + c.q(10), g = ['#fffdf6', '#f6efdc', '#e6dcc2'].map(I), br = I('#a8784e');
  P.glow(cx, y + c.q(6), c.q(30), c.q(24), I('#fff6dc'), 0.45);
  for (let s = 0; s < 3; s++) { const ww = c.q(10 - s * 3), hh = c.q(4); P.vgrad(cx - ww / 2, y + s * hh, ww, hh, g); P.rect(cx - ww / 2, y + s * hh + hh - 1, ww, 1, br); }
  P.rect(cx - 1, y + c.q(12), 2, c.q(3), br);
}
function porcelainVase(P, c) {
  const u = c.u, x = c.q(6), fy = c.H, sw = c.q(26), sh = c.q(10), ro = RP('#5a2e22');
  P.rect(x, fy - sh, sw, c.q(2), ro[3]); P.rect(x, fy - sh + c.q(2), sw, c.q(2), ro[1]);
  P.rect(x + c.q(2), fy - sh + c.q(4), c.q(2), sh, ro[1]); P.rect(x + sw - c.q(4), fy - sh + c.q(4), c.q(2), sh, ro[1]);
  const cx = x + sw / 2, vb = fy - sh, vh = c.q(30), wh = RP('#f4f2ec'), bl = RP('#2c4f9e');
  for (let j = 0; j < vh; j++) {
    const f = j / vh, half = (f < 0.12 ? 3.2 : f < 0.25 ? 3.2 + (f - 0.12) * 50 : 9.6 - (f - 0.25) * 6) * u;
    for (let i = -half; i <= half; i++) {
      const e = i / half;
      let col = e < -0.6 ? wh[1] : e < 0.2 ? wh[2] : wh[3];
      if ((f > 0.3 && f < 0.36) || (f > 0.8 && f < 0.85)) col = bl[2];
      else if (f > 0.42 && f < 0.75 && ((Math.round(i + j * 0.6) % 5 === 0) || (Math.round(i - j * 0.5) % 7 === 0))) col = e > 0.4 ? bl[1] : bl[2];
      P.set(cx + i, vb - vh + j, col);
    }
  }
  P.rect(cx - 3.6 * u, vb - vh - c.q(2), 7.2 * u, c.q(2), bl[1]);
}

// ----- Busan : maison traditionnelle, poutres peintes -----
function hanji(P, x, y, w, h, c) {
  const pap = ['#fbf4e2', '#f4e9cf', '#ecdcb8'].map(I), wd = RP('#6e4428');
  const kb = c.q(16);
  P.vgrad(x, y, w, h - kb, pap);
  P.glow(x + w / 2, y + c.q(26), w * 0.6, c.q(32), I('#fffbea'), 0.55);
  // treillis à barreaux serrés, trois bandes de papier nu
  const bars = c.q(3), band = c.q(5);
  const free = (j) => { const hh = h - kb, b1 = Math.round(hh * 0.12), b2 = Math.round(hh * 0.5), b3 = Math.round(hh * 0.86); return (j > b1 && j < b1 + band) || (j > b2 && j < b2 + band) || (j > b3 && j < b3 + band); };
  for (let j = 0; j < h - kb; j++) {
    if (free(j)) { P.set(x + Math.round(w * 0.5), y + j, wd[2]); continue; }
    for (let i = x + c.q(3); i < x + w - 2; i += bars) P.set(i, y + j, wd[2]);
  }
  for (let j = 0; j < h - kb; j++) { P.set(x, y + j, wd[1]); P.set(x + 1, y + j, wd[3]); P.set(x + w - 1, y + j, wd[0]); }
  // soubassement : panneau de bois, cadre
  P.rect(x, y + h - kb, w, kb, wd[2]); P.rect(x, y + h - kb, w, 1, wd[3]);
  P.rect(x + c.q(4), y + h - kb + c.q(3), w - c.q(8), kb - c.q(6), wd[1]); P.rect(x + c.q(4), y + h - kb + c.q(3), w - c.q(8), 1, wd[0]);
}
function dancheong(P, c) {
  const y = c.ceil + c.q(1), h = c.wy - y, gr = RP('#2f8f6f'), rd = I('#c0392b'), bl = I('#2d5fa8'), or = I('#e8913a'), wh = I('#f6efe0');
  P.rect(0, y, c.W, h, gr[2]);
  P.rect(0, y, c.W, c.q(2), rd); P.rect(0, y + h - c.q(2), c.W, c.q(2), rd);
  P.rect(0, y + c.q(2), c.W, 1, wh); P.rect(0, y + h - c.q(2) - 1, c.W, 1, wh);
  const step = c.q(18), r = Math.max(2, (h - c.q(6)) / 2), cy = y + h / 2;
  for (let x0 = Math.round(step / 2); x0 < c.W + step; x0 += step) {
    P.ellipse(x0, cy, r * 1.25, r, wh); P.ellipse(x0, cy, r * 1.0, r * 0.78, or); P.ellipse(x0, cy, r * 0.6, r * 0.45, rd); P.set(x0, cy, wh);
    for (const s of [-1, 1]) { P.ellipse(x0 + s * step * 0.5, cy, r * 0.5, r * 0.85, bl); P.ellipse(x0 + s * step * 0.5, cy, r * 0.25, r * 0.5, wh); }
  }
}
function cheongsa(P, cx, c) {
  const top = c.ceil + c.q(6), w = c.q(12), hh = c.q(16), y = top + c.q(2);
  P.line(cx, 0, cx, top, I('#2a1d16'));
  P.glow(cx, y + hh / 2, c.q(34), c.q(30), I('#ffe6b0'), 0.42);
  for (let j = 0; j < hh; j++) {
    const f = j / hh, half = (w / 2) * (f < 0.15 ? 0.6 + f * 2.6 : f > 0.85 ? 1 - (f - 0.85) * 2.6 : 1);
    for (let i = -half; i <= half; i++) {
      const e = Math.abs(i) / half;
      const blue = f < 0.32 || f > 0.84, base = blue ? (e < 0.4 ? '#6f9ae0' : e < 0.8 ? '#3f6ec4' : '#2a4f9a') : (e < 0.4 ? '#ffb39a' : e < 0.8 ? '#e2553f' : '#b8382c');
      P.set(cx + i, y + j, I(base));
    }
  }
  P.rect(cx - w / 2, y, w, 1, I('#e0b04a')); P.rect(cx - w / 2, y + hh - 1, w, 1, I('#e0b04a'));
  P.line(cx, y + hh, cx, y + hh + c.q(5), I('#e8913a'));
}
function moonJar(P, c) {
  const x = c.q(4), fy = c.H, tw = c.q(30), th = c.q(10), wd = RP('#4a2f20');
  P.rect(x, fy - th, tw, c.q(2), wd[3]); P.rect(x, fy - th + c.q(2), tw, c.q(2), wd[1]);
  P.rect(x + c.q(3), fy - th + c.q(4), c.q(2), th, wd[1]); P.rect(x + tw - c.q(5), fy - th + c.q(4), c.q(2), th, wd[1]);
  const cx = x + tw / 2, r = c.q(11), cy = fy - th - r + c.q(1), wh = RP('#f1ece0');
  for (let y = cy - r; y <= cy + r; y++) for (let xx = cx - r; xx <= cx + r; xx++) {
    const dx = (xx - cx) / r, dy = (y - cy) / r, d = dx * dx + dy * dy;
    if (d > 1) continue;
    const l = -dx * 0.6 - dy * 0.5;
    P.set(xx, y, l > 0.45 ? wh[4] : l > 0.1 ? wh[3] : l > -0.35 ? wh[2] : wh[1]);
  }
  P.rect(cx - r * 0.35, cy - r - c.q(2), r * 0.7, c.q(3), wh[2]); P.rect(cx - r * 0.35, cy - r - c.q(2), r * 0.7, 1, wh[4]);
}

// ----- Singapour : maison-boutique peranakan -----
function peranakan(P, x, y, w, h, c) {
  const pink = ['#f6c9c0', '#f0b8ae', '#e8a89e'].map(I), tl = c.q(8), dado = tl * 2 + c.q(2);
  P.vgrad(x, y, w, h - dado, pink);
  // haute fenêtre à persiennes vertes ouvertes
  const ww = Math.round(w * 0.36), wx = x + Math.round((w - ww) / 2), wy = y + c.q(22), wh = h - dado - c.q(28), gr = RP('#3e8f6b');
  P.ellipse(wx + ww / 2, wy, ww / 2, ww / 2.6, I('#2a5560'));
  P.vgrad(wx, wy, ww, wh, ['#2a5560', '#24505a', '#1d4048'].map(I));
  reseed(Math.round(x)); // fenêtres allumées de l'autre côté de la cour
  for (let i = 0; i < ww * wh * 0.012; i++) P.rect(wx + 2 + Math.floor(rnd() * (ww - 5)), wy + Math.floor(wh * 0.3 + rnd() * wh * 0.6), 2, 2, I(rnd() < 0.6 ? '#ffd890' : '#f6b46a'));

  for (const [sx, sw] of [[wx - Math.round(ww * 0.5), Math.round(ww * 0.5)], [wx + ww, Math.round(ww * 0.5)]]) {
    P.rect(sx, wy, sw, wh, gr[2]);
    for (let j = wy + 2; j < wy + wh - 1; j += 2) P.rect(sx + 1, j, sw - 2, 1, gr[1]);
    P.rect(sx, wy, 1, wh, gr[3]); P.rect(sx + sw - 1, wy, 1, wh, gr[0]);
  }
  P.rect(wx - 2, wy + wh, ww + 4, c.q(2), I('#f4efe6'));
  // carreaux peints du soubassement
  const cols = [['#f6f1e4', '#2a9696', '#e2607a', '#e9b84a'], ['#f6f1e4', '#e2607a', '#2a9696', '#6a8ac8']];
  for (let r = 0; r < 2; r++) for (let tx = x; tx < x + w; tx += tl) {
    const ty = y + h - dado + c.q(1) + r * tl, k = cols[((tx - x) / tl + r) % 2 | 0];
    P.rect(tx, ty, tl, tl, I(k[0]));
    const m = tl / 2;
    P.poly([[tx + m, ty + 1], [tx + tl - 1, ty + m], [tx + m, ty + tl - 1], [tx + 1, ty + m]], I(k[1]));
    P.ellipse(tx + m - 0.5, ty + m - 0.5, tl * 0.18, tl * 0.18, I(k[2]));
    for (const [cx2, cy2] of [[tx, ty], [tx + tl, ty], [tx, ty + tl], [tx + tl, ty + tl]]) P.ellipse(cx2, cy2, tl * 0.16, tl * 0.16, I(k[3]));
    P.rect(tx, ty, tl, 1, I('#d9cfc0')); P.rect(tx, ty, 1, tl, I('#d9cfc0'));
  }
  P.rect(x, y + h - dado, w, c.q(1), I('#2a9696'));
}
function cornice(P, c) {
  const y = c.ceil, h = c.wy - y;
  P.rect(0, y, c.W, h, I('#f4efe6'));
  P.rect(0, y + c.q(2), c.W, c.q(3), I('#9fd8c4'));
  for (let x = 0; x < c.W; x += c.q(4)) P.rect(x, y + c.q(6), c.q(2), c.q(3), I('#e0d6c6'));
  P.rect(0, y + h - c.q(3), c.W, c.q(2), I('#f0b8ae')); P.rect(0, y + h - 1, c.W, 1, I('#c8bca8'));
}
function ceilingFan(P, cx, c) {
  const y = c.wy, wd = RP('#5a3a26');
  P.rect(cx - 1, c.ceil, 2, y - c.ceil + c.q(3), I('#3a3030'));
  P.glow(cx, y + c.q(8), c.q(34), c.q(22), I('#fff4d6'), 0.45);
  const bl = c.q(20);
  P.poly([[cx - bl, y + c.q(3)], [cx - c.q(2), y + c.q(2)], [cx - c.q(2), y + c.q(4)], [cx - bl, y + c.q(5)]], wd[2]);
  P.poly([[cx + bl, y + c.q(3)], [cx + c.q(2), y + c.q(2)], [cx + c.q(2), y + c.q(4)], [cx + bl, y + c.q(5)]], wd[1]);
  P.rect(cx - c.q(3), y + c.q(2), c.q(6), c.q(3), I('#4a3a32'));
  P.ellipse(cx, y + c.q(7), c.q(3), c.q(2), I('#fff4cc'));
}
function orchid(P, c) {
  const q = (n) => c.q(n * 1.35); // un peu plus grand que le dessin de base
  const x = q(6), fy = c.H, st = RP('#3a2a22'), pot = RP('#2c6fa8');
  P.rect(x + q(6), fy - q(14), q(16), q(2), st[3]); P.rect(x + q(9), fy - q(12), q(2), q(12), st[1]); P.rect(x + q(17), fy - q(12), q(2), q(12), st[1]);
  const px = x + q(7), py = fy - q(22), pw = q(14);
  for (let j = 0; j < q(8); j++) { const sh = Math.round(j * 0.25 * c.u); P.rect(px + sh, py + j, pw - sh * 2, 1, j % 3 === 1 ? I('#f4f2ec') : pot[2]); }
  P.rect(px, py, pw, 1, pot[3]);
  for (const [dx, len] of [[-4, 7], [3, 6], [8, 7]]) leafPad(P, px + pw / 2 + dx * c.u, py - q(1), q(len) * 0.6, q(1.4), '#4a8a4a');
  const stemTop = py - q(22);
  P.line(px + pw / 2, py - q(1), px + pw / 2 + q(3), stemTop, I('#4a6a3a'));
  for (let i = 0; i < 5; i++) { const fx = px + pw / 2 + q(3) + Math.round(Math.sin(i) * q(4)), fy2 = stemTop + i * q(4); P.ellipse(fx, fy2, q(2.4), q(1.8), I('#b45ac8')); P.set(fx, fy2, I('#f6d84a')); P.set(fx - 1, fy2 - 1, I('#e2a8ee')); }
}

// ----- Dubaï : marbre, moucharabieh, lanternes de cuivre -----
function mashrabiya(P, x, y, w, h, c) {
  const wd = RP('#6a4a32'), glowc = ['#ffe9b8', '#ffd890', '#f6c070'].map(I), mb = c.q(4);
  P.rect(x, y, w, h, I('#efe9e0'));
  const ix = x + mb, iy = y + mb, iw = w - mb * 2, ih = h - mb * 2;
  P.vgrad(ix, iy, iw, ih, glowc);
  const cell = c.q(9);
  for (let yy = iy; yy < iy + ih; yy++) for (let xx = ix; xx < ix + iw; xx++) {
    const lx = ((xx - ix) % cell) - cell / 2 + 0.5, ly = ((yy - iy) % cell) - cell / 2 + 0.5;
    const star = Math.max(Math.abs(lx), Math.abs(ly)) < cell * 0.36 || Math.abs(lx) + Math.abs(ly) < cell * 0.5; // étoile à huit branches
    if (!star) P.set(xx, yy, (xx + yy) % 7 === 0 ? wd[3] : wd[2]);
  }
  P.rect(ix, iy, iw, 1, wd[0]); P.rect(ix, iy, 1, ih, wd[0]);
  P.glow(x + w / 2, y + h * 0.45, w * 0.7, h * 0.5, I('#fff2d0'), 0.25);
}
function starFrieze(P, c) {
  const y = c.ceil, h = c.wy - y, sand = I('#d8b98a'), cu = I('#b8734a'), wh = I('#f4efe8');
  P.rect(0, y, c.W, h, wh);
  const cell = c.q(10), cy = y + h / 2;
  for (let x0 = cell / 2; x0 < c.W + cell; x0 += cell) for (let yy = Math.floor(cy - cell / 2); yy < cy + cell / 2; yy++) for (let xx = Math.floor(x0 - cell / 2); xx < x0 + cell / 2; xx++) {
    const lx = xx - x0, ly = yy - cy;
    const sq = Math.max(Math.abs(lx), Math.abs(ly)) < cell * 0.3, di = Math.abs(lx) + Math.abs(ly) < cell * 0.42;
    if (sq || di) P.set(xx, yy, (sq && di) ? sand : cu);
  }
  P.rect(0, y, c.W, 1, cu); P.rect(0, y + h - 1, c.W, 1, cu);
  // gorge lumineuse au plafond
  P.rect(0, c.ceil - 1, c.W, 1, I('#fff2c8'));
}
function copperLantern(P, cx, c) {
  const top = c.ceil + c.q(4), w = c.q(9), hh = c.q(14), y = top + c.q(2), cu = RP('#b8734a');
  P.line(cx, 0, cx, top + 1, I('#5a3a26'));
  P.glow(cx, y + hh / 2, c.q(36), c.q(32), I('#ffd890'), 0.45);
  reseed(cx | 0);
  for (let i = 0; i < 28; i++) { const a = rnd() * Math.PI * 2, r = c.q(12) + rnd() * c.q(22); P.set(cx + Math.cos(a) * r, y + hh / 2 + Math.sin(a) * r * 0.8, I('#fff0c0')); } // étoiles de lumière projetées
  P.poly([[cx - w / 2, y + c.q(3)], [cx, y], [cx + w / 2, y + c.q(3)], [cx + w / 2, y + hh - c.q(3)], [cx, y + hh], [cx - w / 2, y + hh - c.q(3)]], cu[1]);
  for (let j = y + c.q(4); j < y + hh - c.q(3); j += c.q(3)) for (let i = cx - w / 2 + 2; i < cx + w / 2 - 1; i += c.q(3)) P.set(i, j, I('#fff4c8'));
  P.line(cx - w / 2, y + c.q(3), cx - w / 2, y + hh - c.q(3), cu[3]);
  P.rect(cx - 1, y - c.q(2), 2, c.q(2), cu[2]); P.rect(cx - 1, y + hh, 2, c.q(2), cu[2]);
}
function marblePost(P, x, y0, y1, w) {
  post(P, x, y0, y1, w, '#efe9e0');
  reseed(x + 3);
  for (let i = 0; i < (y1 - y0) / 6; i++) { const y = y0 + Math.floor(rnd() * (y1 - y0)); P.line(x + 1, y, x + w - 2, y + 2, I('#cfc6b8')); }
}
function datePalm(P, c) {
  const x = c.q(8), fy = c.H, pl = RP('#d8b98a'), tr = RP('#8a6a48');
  P.rect(x, fy - c.q(14), c.q(24), c.q(14), pl[2]); P.rect(x, fy - c.q(14), c.q(24), c.q(2), pl[3]); P.rect(x + c.q(22), fy - c.q(12), c.q(2), c.q(12), pl[1]);
  const tx = x + c.q(12), top = fy - c.q(58);
  for (let y = top; y < fy - c.q(14); y++) { P.set(tx - 1, y, tr[1]); P.set(tx, y, (y % 3 === 0) ? tr[1] : tr[2]); P.set(tx + 1, y, tr[3]); }
  const fr = RP('#4a8a4a');
  for (const [ang, len] of [[-2.6, 22], [-2.1, 25], [-1.6, 18], [-1.1, 25], [-0.55, 22], [-3.0, 16], [-0.2, 16]]) {
    const L = c.q(len);
    for (let i = 0; i < L; i++) {
      const t = i / L, px = tx + Math.cos(ang) * i, py = top + Math.sin(ang) * i + t * t * L * 0.55;
      P.set(px, py, fr[2]); P.set(px, py + 1, fr[1]);
      if (i % 2 === 0 && i > 2) { P.set(px + Math.cos(ang + 1.6) * 2, py + 2, fr[3]); P.set(px + Math.cos(ang - 1.6) * 2, py + 2, fr[1]); }
    }
  }
  P.ellipse(tx, top + 1, c.q(2), c.q(2), I('#c87a3a'));
}

// ----- Rotterdam : entrepôt de brique, carreaux de Delft, acier riveté -----
function brickWall(P, x, y, w, h, c) {
  const br = RP('#9a4a36'), mortar = I('#6a3a2c'), bw = c.q(6), bh = c.q(3);
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
    const row = Math.floor((yy - y) / bh), off = row % 2 ? bw / 2 : 0, mx = (xx - x + off) % bw, my = (yy - y) % bh;
    P.set(xx, yy, mx < 1 || my < 1 ? mortar : ((row * 7 + Math.floor((xx - x + off) / bw) * 3) % 5 === 0 ? br[1] : (my === 1 ? br[3] : br[2])));
  }
  P.glow(x + w / 2, y + c.q(18), w * 0.7, c.q(30), I('#ffd9a8'), 0.25);
}
function delftTiles(P, x, y, w, h, c, side) {
  const t = c.q(9), nx = Math.max(2, Math.floor((w - c.q(10)) / t)), ny = 4, tx0 = x + Math.round((w - nx * t) / 2), ty0 = y + c.q(18);
  const bl = I('#2a4f9c'), lb = I('#6a8ccc'), wh = I('#f4f2ea');
  P.rect(tx0 - 2, ty0 - 2, nx * t + 4, ny * t + 4, I('#3a2c24'));
  P.rect(tx0, ty0, nx * t, ny * t, wh);
  for (let i = 1; i < nx; i++) P.rect(tx0 + i * t, ty0, 1, ny * t, I('#d8d6ce'));
  for (let j = 1; j < ny; j++) P.rect(tx0, ty0 + j * t, nx * t, 1, I('#d8d6ce'));
  const cx = tx0 + (nx * t) / 2, by = ty0 + ny * t - c.q(8);
  if (side === 'L') { // un trois-mâts sur la vague
    P.poly([[cx - t * 1.2, by], [cx + t * 1.3, by], [cx + t, by + c.q(4)], [cx - t, by + c.q(4)]], bl);
    for (const [dx, hh] of [[-0.6, 2.4], [0.1, 2.9], [0.8, 2.2]]) { P.line(cx + dx * t, by, cx + dx * t, by - hh * t, bl); P.poly([[cx + dx * t + 1, by - hh * t + 2], [cx + dx * t + t * 0.5, by - hh * t * 0.5], [cx + dx * t + 1, by - 2]], lb); }
  } else { // un phare et ses rayons
    P.poly([[cx - c.q(3), by + c.q(4)], [cx + c.q(3), by + c.q(4)], [cx + c.q(2), by - t * 2.2], [cx - c.q(2), by - t * 2.2]], bl);
    P.rect(cx - c.q(3), by - t * 2.2 - c.q(4), c.q(6), c.q(4), lb);
    for (const s of [-1, 1]) P.line(cx + s * c.q(4), by - t * 2.2 - c.q(2), cx + s * t * 1.6, by - t * 2.6, lb);
  }
  for (let i = tx0 + 2; i < tx0 + nx * t - 2; i += 3) P.set(i, by + c.q(6) + ((i >> 1) % 2), lb);
}
function steelFrieze(P, c) {
  const y = c.ceil, h = c.wy - y, st = RP('#3a3c40');
  brickWall(P, 0, y, c.W, h, c);
  P.rect(0, y + h - c.q(5), c.W, c.q(5), st[2]); P.rect(0, y + h - c.q(5), c.W, 1, st[3]); P.rect(0, y + h - 1, c.W, 1, st[0]);
  for (let x = c.q(3); x < c.W; x += c.q(6)) { P.set(x, y + h - c.q(4), st[4]); P.set(x, y + h - c.q(2), st[4]); }
}
function enamelLamp(P, cx, c) {
  const top = c.ceil + c.q(8), w = c.q(14), sh = RP('#2f5a48');
  P.line(cx, 0, cx, top, I('#1c1d20'));
  P.glow(cx, top + c.q(14), c.q(24), c.q(30), I('#ffe2a8'), 0.4);
  for (let j = 0; j < c.q(6); j++) { const half = c.q(2) + (j / c.q(6)) * (w / 2 - c.q(2)); P.rect(cx - half, top + j, half * 2, 1, j === 0 ? sh[3] : sh[2]); }
  P.rect(cx - w / 2, top + c.q(6), w, 1, I('#f2eee4'));
  P.ellipse(cx, top + c.q(7), c.q(2), c.q(1.5), I('#fff4c8'));
}
function steelPost(P, x, y0, y1, w) {
  post(P, x, y0, y1, w, '#3a3c40');
  for (let y = y0 + 4; y < y1; y += 8) { P.set(x + 1, y, I('#8a8e96')); P.set(x + w - 2, y, I('#8a8e96')); }
}
function tulips(P, c) {
  const q = (n) => c.q(n * 1.15); // un peu plus grand que le dessin de base
  const x = q(8), fy = c.H, st = RP('#2a2c30'), vb = RP('#2a4f9c');
  P.rect(x + q(4), fy - q(12), q(18), q(2), st[3]); P.rect(x + q(6), fy - q(10), q(2), q(10), st[1]); P.rect(x + q(18), fy - q(10), q(2), q(10), st[1]);
  const vx = x + q(9), vy = fy - q(26), vw = q(8);
  for (let j = 0; j < q(14); j++) { const s = Math.round(Math.sin((j / q(14)) * Math.PI) * q(2)); P.rect(vx - s, vy + j, vw + s * 2, 1, j % 4 === 2 ? I('#f4f2ea') : vb[2]); }
  const cols = ['#d83a3a', '#f2c23a', '#e85a8a', '#d83a3a', '#f2c23a'];
  cols.forEach((col, i) => {
    const sx = vx + vw / 2, ex = sx + (i - 2) * q(4), ey = vy - q(10) - (i % 2) * q(4);
    P.line(sx, vy, ex, ey + q(3), I('#4a7a3a'));
    const t = RP(col); P.rect(ex - q(2), ey, q(4), q(4), t[2]); P.set(ex - q(2), ey, t[3]); P.set(ex, ey - 1, t[2]); P.set(ex + q(2) - 1, ey, t[1]);
  });
}

// ----- Ras Laffan : pierre calcaire, niches en arc, plafond de palmes, lanterne -----
function limestoneNiche(P, x, y, w, h, c) {
  const ls = RP('#d8c7a4');
  P.vgrad(x, y, w, h, [ls[3], ls[2], ls[2]]);
  for (let yy = y + c.q(6); yy < y + h; yy += c.q(6)) P.rect(x, yy, w, 1, ls[1]);
  const nw = Math.round(w * 0.46), nx = x + Math.round((w - nw) / 2), ny = y + c.q(16), nh = h - c.q(30);
  const inNiche = (xx, yy) => { if (xx < nx || xx >= nx + nw || yy >= ny + nh) return false; if (yy >= ny + nw * 0.5) return true; const dx = Math.abs(xx - nx - nw / 2) / (nw / 2), top = ny + nw * 0.5 * (1 - Math.sqrt(Math.max(0, 1 - (1 - dx) ** 2)) * 0) - (nw * 0.5) * Math.sqrt(Math.max(0, 1 - dx * dx * 0.9)) * 0.9 + nw * 0.45; return yy >= top - nw * 0.45 + nw * 0.5 * dx ** 1.4; };
  for (let yy = ny - c.q(4); yy < ny + nh; yy++) for (let xx = nx; xx < nx + nw; xx++) if (inNiche(xx, yy)) P.set(xx, yy, I('#7a1f3d'));
  P.glow(nx + nw / 2, ny + nh * 0.6, nw * 0.7, nh * 0.6, I('#ffd8a0'), 0.55);
  for (let yy = ny - c.q(4); yy < ny + nh; yy++) for (let xx = nx - 1; xx <= nx + nw; xx++) if (!inNiche(xx, yy) && (inNiche(xx + 1, yy) || inNiche(xx - 1, yy) || inNiche(xx, yy + 1))) P.set(xx, yy, ls[0]);
  P.rect(nx - c.q(2), ny + nh, nw + c.q(4), c.q(2), ls[3]);
}
function carvedFrieze(P, c) {
  const y = c.ceil, h = c.wy - y, ls = RP('#d8c7a4');
  P.rect(0, y, c.W, h, ls[2]);
  const cell = c.q(8), cy = y + h / 2;
  for (let x0 = cell / 2; x0 < c.W + cell; x0 += cell) { P.poly([[x0, cy - cell * 0.4], [x0 + cell * 0.4, cy], [x0, cy + cell * 0.4], [x0 - cell * 0.4, cy]], ls[1]); P.poly([[x0, cy - cell * 0.22], [x0 + cell * 0.22, cy], [x0, cy + cell * 0.22], [x0 - cell * 0.22, cy]], I('#7a1f3d')); }
  P.rect(0, y, c.W, 1, ls[3]); P.rect(0, y + h - 1, c.W, 1, ls[0]);
}
function palmCeiling(P, c) {
  const wd = RP('#4a3022'), mat = RP('#b89a68');
  for (let y = 0; y < c.ceil; y++) for (let x = 0; x < c.W; x++) P.set(x, y, ((x + (y % 2) * 2) % 4 < 2) ? mat[2] : mat[1]);
  for (let x = 0; x < c.W; x += c.q(12)) for (let y = 0; y < c.ceil; y++) { P.set(x, y, wd[1]); P.set(x + 1, y, wd[2]); P.set(x + 2, y, wd[0]); }
}
function fanous(P, cx, c) {
  const top = c.ceil + c.q(5), w = c.q(8), hh = c.q(15), y = top + c.q(3), cu = RP('#a8683a');
  P.line(cx, 0, cx, top, I('#3a2418'));
  P.glow(cx, y + hh / 2, c.q(32), c.q(30), I('#ffcf8a'), 0.45);
  P.poly([[cx, top], [cx + w / 2 + 1, y], [cx - w / 2 - 1, y]], cu[2]);
  P.rect(cx - w / 2, y, w, hh, I('#ffdca0'));
  for (let i = cx - w / 2; i < cx + w / 2; i += c.q(3)) P.rect(i, y, 1, hh, cu[1]);
  P.rect(cx - w / 2 - 1, y, w + 2, 1, cu[3]); P.rect(cx - w / 2 - 1, y + hh, w + 2, c.q(2), cu[1]);
  P.ellipse(cx, y + hh / 2, c.q(2), c.q(3), I('#fff6d8'));
}
function dallah(P, c) {
  const q = (n) => c.q(n * 1.3); // un peu plus grand que le dessin de base
  const x = q(6), fy = c.H, tb = RP('#7a1f3d'), cu = RP('#c08a4a');
  P.rect(x, fy - q(10), q(30), q(3), tb[2]); P.rect(x, fy - q(10), q(30), 1, tb[3]); P.rect(x + q(2), fy - q(7), q(2), q(7), tb[1]); P.rect(x + q(26), fy - q(7), q(2), q(7), tb[1]);
  const cx = x + q(11), by = fy - q(10);
  for (let j = 0; j < q(12); j++) { const half = q(5) - Math.round((j / q(12)) * q(2.5)); P.rect(cx - half, by - j, half * 2, 1, j % 4 === 0 ? cu[3] : cu[2]); }
  P.rect(cx - q(2), by - q(16), q(4), q(4), cu[2]); P.ellipse(cx, by - q(18), q(2.5), q(2), cu[3]); P.set(cx, by - q(21), cu[4]);
  P.line(cx + q(4), by - q(5), cx + q(9), by - q(13), cu[1]); P.line(cx - q(5), by - q(4), cx - q(7), by - q(11), cu[1]); P.line(cx - q(7), by - q(11), cx - q(3), by - q(14), cu[1]);
  for (const dx of [17, 22]) { P.rect(x + q(dx), by - q(3), q(4), q(3), I('#f4efe4')); P.rect(x + q(dx), by - q(3), q(4), 1, cu[2]); }
}

// ----- Haïfa : blanc moderniste, fenêtre en thermomètre, pierre dorée -----
function bauhaus(P, x, y, w, h, c) {
  const wh = ['#fbfaf7', '#f2efe9', '#e6e2da'].map(I), st = RP('#e3d3b0'), dado = c.q(22);
  P.vgrad(x, y, w, h - dado, wh);
  // bande verticale de briques de verre, lumineuse
  const gw = Math.max(c.q(10), Math.round(w * 0.22)), gx = x + Math.round((w - gw) / 2), gy = y + c.q(6), gh = h - dado - c.q(12), cell = c.q(5);
  P.rect(gx - 1, gy - 1, gw + 2, gh + 2, I('#2a2a2e'));
  for (let yy = gy; yy < gy + gh; yy++) for (let xx = gx; xx < gx + gw; xx++) {
    const lx = (xx - gx) % cell, ly = (yy - gy) % cell;
    P.set(xx, yy, lx === 0 || ly === 0 ? I('#9fb6d0') : (lx + ly < cell * 0.6 ? I('#f2f8ff') : I('#cfe2f6')));
  }
  P.glow(gx + gw / 2, gy + gh / 2, gw * 2.2, gh * 0.6, I('#e8f2ff'), 0.3);
  // rampe d'acier noire, soubassement de pierre en assises
  P.rect(x, y + h - dado - c.q(3), w, 1, I('#1e1e20'));
  for (let yy = y + h - dado; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) {
    const row = Math.floor((yy - y - h + dado) / c.q(7)), off = row % 2 ? c.q(9) : 0, mx = (xx - x + off) % c.q(18), my = (yy - y - h + dado) % c.q(7);
    P.set(xx, yy, mx === 0 || my === 0 ? st[1] : (my === 1 ? st[3] : st[2]));
  }
}
function bauhausFrieze(P, c) {
  const y = c.ceil, h = c.wy - y;
  P.vgrad(0, y, c.W, h, ['#f6f4f0', '#ebe7e0'].map(I));
  P.rect(0, y + h - c.q(4), c.W, 1, I('#1e1e20')); P.rect(0, y + h - c.q(2), c.W, 1, I('#2a5aa8'));
  for (let x = c.q(10); x < c.W; x += c.q(26)) P.ellipse(x, y + c.q(4), c.q(2), c.q(1), I('#fff8e0'));
}
function globeLamp(P, cx, c) {
  const top = c.ceil + c.q(10), r = c.q(6), cy = top + r;
  P.line(cx, 0, cx, top, I('#1e1e20'));
  P.glow(cx, cy, c.q(30), c.q(26), I('#fffaf0'), 0.42);
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { const dx = (x - cx) / r, dy = (y - cy) / r; if (dx * dx + dy * dy <= 1) P.set(x, y, I(-dx * 0.5 - dy * 0.5 > 0.3 ? '#ffffff' : dx * dx + dy * dy > 0.7 ? '#e6e8ee' : '#f6f8fc')); }
  P.rect(cx - c.q(2), top - 1, c.q(4), c.q(2), I('#1e1e20'));
}
function oliveTree(P, c) {
  const x = c.q(6), fy = c.H, tc = RP('#c4673a'), bark = RP('#7a6a58');
  const pw = c.q(20), ph = c.q(14), px = x + c.q(4);
  for (let j = 0; j < ph; j++) { const s = Math.round((j / ph) * c.q(3)); P.rect(px + s, fy - ph + j, pw - s * 2, 1, j === 0 ? tc[3] : j < 3 ? tc[1] : tc[2]); }
  const bx = px + pw / 2;
  for (const [dx1, dy1, dx2, dy2] of [[0, 0, -3, -12], [-3, -12, -1, -22], [0, 0, 4, -14], [4, -14, 2, -24], [-1, -16, -7, -22]]) { P.line(bx + dx1 * c.u, fy - ph + dy1 * c.u, bx + dx2 * c.u, fy - ph + dy2 * c.u, bark[1]); P.line(bx + dx1 * c.u + 1, fy - ph + dy1 * c.u, bx + dx2 * c.u + 1, fy - ph + dy2 * c.u, bark[2]); }
  for (const [dx, dy, rx, ry] of [[-8, -24, 7, 3.4], [4, -27, 8, 3.6], [-2, -32, 7, 3.2], [9, -20, 5, 2.6], [-11, -18, 5, 2.4]]) leafPad(P, bx + dx * c.u, fy - ph + dy * c.u, rx * c.u, ry * c.u, '#7a8a5a');
  reseed(5); for (let i = 0; i < 8; i++) P.set(bx + (rnd() - 0.5) * 24 * c.u, fy - ph - (18 + rnd() * 14) * c.u, I('#3a3a4a'));
}

// ----- Gdańsk : chêne sombre, brique gothique aux niches blanchies, lampes d'ambre -----
function hanseatic(P, x, y, w, h, c) {
  const oak = RP('#4a3324'), pan = c.q(30);
  brickWall(P, x, y, w, h - pan, c);
  // niche blanchie en arc brisé (le gothique de brique des villes de la Hanse)
  const nw = Math.round(w * 0.42), nx = x + Math.round((w - nw) / 2), ny = y + c.q(8), nh = h - pan - c.q(14);
  for (let yy = ny; yy < ny + nh; yy++) for (let xx = nx; xx < nx + nw; xx++) {
    const archTop = ny + gothic(Math.abs(xx + 0.5 - nx - nw / 2) / (nw / 2), nw * 0.7);
    if (yy >= archTop) P.set(xx, yy, yy < archTop + 2 || xx === nx || xx === nx + nw - 1 ? I('#cfc6b8') : I('#efe9df'));
  }
  P.glow(x + w / 2, y + c.q(24), w * 0.6, c.q(26), I('#ffd8a0'), 0.3);
  // lambris de chêne en panneaux
  P.rect(x, y + h - pan, w, pan, oak[1]); P.rect(x, y + h - pan, w, c.q(2), oak[3]);
  const pw = Math.max(c.q(12), Math.round((w - c.q(4)) / 2));
  for (let px = x + c.q(3); px + pw <= x + w - c.q(1); px += pw + c.q(2)) {
    P.rect(px, y + h - pan + c.q(5), pw - c.q(2), pan - c.q(9), oak[2]); P.rect(px, y + h - pan + c.q(5), pw - c.q(2), 1, oak[0]); P.rect(px, y + h - pan + c.q(5), 1, pan - c.q(9), oak[0]);
    P.rect(px + pw - c.q(2) - 1, y + h - pan + c.q(5), 1, pan - c.q(9), oak[3]);
  }
}
function brickArches(P, c) {
  const y = c.ceil, h = c.wy - y;
  brickWall(P, 0, y, c.W, h, c);
  const aw = c.q(10), br = RP('#9a4a36');
  for (let x0 = 0; x0 < c.W; x0 += aw) for (let a = 0; a <= 180; a += 6) { const t = (a * Math.PI) / 180; P.set(x0 + aw / 2 - Math.cos(t) * (aw / 2 - 1), y + h - c.q(3) - Math.sin(t) * (aw / 2 - 1), br[3]); }
  P.rect(0, y + h - c.q(3), c.W, c.q(3), br[1]); P.rect(0, y + h - c.q(3), c.W, 1, br[3]);
}
function amberLamp(P, cx, c) { // descend dans la niche blanchie : la lampe s'y détache
  const top = c.wy + c.q(16), w = c.q(9), hh = c.q(12), y = top + c.q(2), ir = RP('#2a2220');
  P.line(cx, 0, cx, top, ir[1]);
  P.glow(cx, y + hh / 2, c.q(32), c.q(30), I('#ffb04a'), 0.5);
  for (let j = 0; j < hh; j++) { const f = j / hh, half = (w / 2) * (0.55 + 0.45 * Math.sin(f * Math.PI)); for (let i = -half; i <= half; i++) { const e = Math.abs(i) / half; P.set(cx + i, y + j, I(e < 0.35 ? '#ffe08a' : e < 0.7 ? '#f6a83a' : '#c8701e')); } }
  P.rect(cx - w / 2, y - 1, w, 2, ir[2]); P.rect(cx - c.q(2), y + hh, c.q(4), 2, ir[2]);
  for (let j = y + c.q(3); j < y + hh - 1; j += c.q(4)) P.rect(cx - w / 2 + 1, j, w - 2, 1, I('#a85a18'));
}
function amberCase(P, c) { // vitrine sur pied de chêne : morceaux d'ambre sur un coussin de velours, sous verre
  const q = (n) => c.q(n * 1.25), x = c.q(4), fy = c.H, oak = RP('#4a3324'), cw = q(26);
  P.rect(x + q(3), fy - q(14), q(2), q(14), oak[1]); P.rect(x + cw - q(5), fy - q(14), q(2), q(14), oak[1]);
  P.rect(x, fy - q(16), cw, q(3), oak[2]); P.rect(x, fy - q(16), cw, 1, oak[3]); P.rect(x, fy - q(13) - 1, cw, 1, oak[0]);
  const gy = fy - q(16) - q(12), gx0 = x + q(2), gx1 = x + cw - q(2);
  P.ellipse(x + cw / 2, fy - q(17), (gx1 - gx0) * 0.42, q(2.2), I('#6a1a24')); P.ellipse(x + cw / 2, fy - q(17.6), (gx1 - gx0) * 0.36, q(1.4), I('#8a2a34'));
  P.glow(x + cw / 2, fy - q(19), cw * 0.6, q(9), I('#ffc060'), 0.45);
  for (const [dx, dy, r] of [[-0.24, -2.6, 2.2], [0.02, -3.4, 2.8], [0.26, -2.4, 2], [-0.06, -1.6, 1.5]]) {
    const ax = x + cw / 2 + dx * cw, ay = fy - q(17) + q(dy);
    P.ellipse(ax, ay, q(r) * 1.25, q(r), I('#c8701e')); P.ellipse(ax - 0.5, ay - 0.5, q(r) * 0.9, q(r) * 0.7, I('#f2a43a')); P.set(ax - q(r) * 0.4, ay - q(r) * 0.4, I('#fff0b0')); P.set(ax + 1, ay + 1, I('#7a3a10'));
  }
  for (let yy = gy; yy < fy - q(16); yy++) for (let xx = gx0; xx <= gx1; xx++) P.tint(xx, yy, I('#e9f6f8'), 0.1);
  for (let yy = gy; yy < fy - q(16); yy++) { P.set(gx0, yy, I('#c9dfe3')); P.set(gx1, yy, I('#9fb9bf')); }
  P.rect(gx0, gy, gx1 - gx0 + 1, 1, I('#eef8fa')); P.line(gx0 + q(3), gy + 2, gx0 + q(7), fy - q(18), I('#ffffff'));
}

// ---------- Le bassin vidé : la cale de construction ----------
// Mur du fond en gradins (les « autels » d'une forme de radoub), radier de béton aux joints fuyants, flaques où brillent
// les lampes. Les tins (les cales sous la quille) se posent avec le navire, à sa longueur.
function dryDock(P, c, S) {
  const { q, W } = c, cs = RP('#8f8b83'), wet = I('#4f5862'), wallB = Math.round(c.w0 + (c.w1 - c.w0) * 0.36);
  const vx = W / 2, vy = c.w0 - (c.w1 - c.w0) * 2.2, step = q(5);
  for (let y = c.w0; y < c.w1; y++) {
    const f = (y - c.w0) / (c.w1 - c.w0), inL = Math.ceil(c.bx0 + c.inset + 2 - (c.inset - 1) * f), inR = c.bx1 - c.inset - 2 + (c.inset - 1) * f;
    for (let x = inL; x < inR; x++) {
      let col;
      if (y < wallB) { const s = (y - c.w0) % step; col = s === 0 ? cs[3] : s === 1 ? cs[2] : s === step - 1 ? cs[0] : cs[1]; }
      else {
        const g = (y - wallB) / (c.w1 - wallB), a = ((x - vx) / (y - vy)) * 14, fr = a - Math.floor(a);
        col = y === wallB ? cs[0] : g < 0.12 ? cs[1] : cs[2];
        if (fr < 0.06 * (1 + g)) col = cs[1];
        if ((y - wallB) % Math.max(2, Math.round(q(3) + g * q(5))) === 0) col = cs[1];
      }
      P.d[y * P.W + x] = col;
    }
  }
  reseed(21); // coulures d'humidité sur les gradins, flaques sur le radier
  for (let i = 0; i < 26; i++) { const x = c.bx0 + c.inset + 4 + Math.floor(rnd() * (c.bx1 - c.bx0 - c.inset * 2 - 8)), len = q(2) + Math.floor(rnd() * q(6)); for (let k = 0; k < len; k++) P.tint(x, c.w0 + 1 + k, wet, 0.35 * (1 - k / len)); }
  const wt = S.water.map(I), lamp = I(S.lamp);
  for (let i = 0; i < 7; i++) {
    const cx = c.bx0 + c.inset + q(10) + rnd() * (c.bx1 - c.bx0 - c.inset * 2 - q(20)), cy = wallB + q(3) + rnd() * (c.w1 - wallB - q(6)), rx = q(5) + rnd() * q(10), ry = Math.max(1, rx * 0.16);
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) P.tint(x, y, wt[1], 0.55);
    P.line(cx - rx * 0.5, Math.round(cy), cx + rx * 0.2, Math.round(cy), mixI(wt[0], lamp, 0.6));
  }
}

// ---------- La salle entière ----------
function geometry(W, H) {
  const u = H / 150, q = (n) => Math.max(1, Math.round(n * u));
  const ceil = q(9), wy = ceil + q(13), floorY = Math.round(H * 0.66), pw = q(6);
  const p1 = Math.round(W * 0.245), p2 = Math.round(W * 0.735);
  const bx0 = Math.round(W * 0.035), bx1 = W - bx0, by0 = floorY + q(3), by1 = H - q(11), inset = q(7);
  const w0 = by0 + 2, w1 = by1, wl = Math.round(w0 + (w1 - w0) * 0.42);
  return { W, H, u, q, ceil, wy, floorY, pw, p1, p2, bx0, bx1, by0, by1, inset, w0, w1, wl, spots: [Math.round(W * 0.4), Math.round(W * 0.62)] };
}
function paintRoom(yard, W, H, dry = false) {
  const S = STYLES[yard] || STYLES.rotterdam, c = geometry(W, H), P = new Px(W, H), { q } = c;
  P.rect(0, 0, W, H, I(S.dark));
  // la baie : la vue du chantier, meneaux, reflets sur la vitre (arc brisé à Gdańsk)
  const vx = c.p1 + c.pw, vw = c.p2 - vx, vh = c.floorY - c.wy;
  const archTop = (i) => gothic(Math.abs(i + 0.5 - vw / 2) / (vw / 2), vw * 0.3);
  const inView = S.arch ? (i, j) => j >= archTop(i) : null;
  if (S.arch) S.panel(P, vx, c.wy, vw, vh, c, 'C');
  P.blit(VIEWS[yard] ? VIEWS[yard](vw, vh, c.u) : VIEWS.rotterdam(vw, vh, c.u), vx, c.wy, inView);
  for (let y = c.wy; y < c.floorY; y++) for (let x = vx; x < c.p2; x++) {
    if (inView && !inView(x - vx, y - c.wy)) continue;
    const m = (x - vx - q(8) - (y - c.wy) * 0.7 + 600) % q(70); if (m < q(3) || (m > q(6) && m < q(8))) P.tint(x, y, I('#ffffff'), 0.12);
  }
  const third = Math.round(vw / 3);
  for (const mx of [vx + third, vx + third * 2]) for (let y = c.wy; y < c.floorY; y++) if (!inView || inView(mx - vx, y - c.wy)) { P.set(mx, y, I(S.mullion)); P.set(mx + 1, y, mixI(I(S.mullion), I('#ffffff'), 0.2)); }
  if (S.arch) for (let i = 0; i < vw; i++) { const t = Math.round(archTop(i)); for (let k = 0; k < q(2); k++) P.set(vx + i, c.wy + t - 1 - k, I('#2a1d16')); }
  beamH(P, vx, c.p2, c.floorY - q(4), q(4), S.beam);
  // pans de mur, bandeau, plafond, poteaux
  S.panel(P, c.pw, c.wy, c.p1 - c.pw, c.floorY - c.wy, c, 'L');
  S.panel(P, c.p2 + c.pw, c.wy, W - c.p2 - c.pw * 2, c.floorY - c.wy, c, 'R');
  S.frieze(P, c);
  if (S.ceilDraw) S.ceilDraw(P, c);
  else { const r = RP(S.ceil); for (let y = 0; y < c.ceil; y++) for (let x = 0; x < W; x++) P.set(x, y, y % q(4) === q(4) - 1 ? r[1] : y % q(4) === 0 ? r[3] : r[2]); }
  beamH(P, 0, W, c.ceil, q(3), S.beam);
  for (const x of [0, c.p1, c.p2, W - c.pw]) (S.post || ((PP, xx, y0, y1, w) => post(PP, xx, y0, y1, w, S.postCol)))(P, x, c.ceil + q(3), c.floorY, c.pw, c);
  S.light(P, Math.round((c.pw + c.p1) / 2), c); S.light(P, Math.round((c.p2 + W - c.pw) / 2), c);
  // sol poli : le décor s'y reflète
  const fb = I(S.floorTint);
  for (let y = c.floorY; y < H; y++) {
    const d = y - c.floorY, sy = c.floorY - d - 1;
    for (let x = 0; x < W; x++) { const src = P.get(x, sy); P.d[y * W + x] = src ? mixI(src, fb, Math.min(1, 0.62 + d * 0.012)) : fb; }
  }
  const fl = I(S.floorLines);
  if (S.floorHerring) for (let y = c.floorY; y < H; y++) for (let x = 0; x < W; x++) { const a = (x + y * 2) % q(10), b = (x - y * 2 + 999) % q(10); if (((Math.floor((x + y) / q(5)) % 2) ? a : b) === 0) P.tint(x, y, fl, 0.5); }
  else if (S.floorTiles) for (let y = c.floorY; y < H; y++) for (let x = 0; x < W; x++) { const a = (x + y + 999) % q(10), b = (x - y + 999) % q(10); if (a === 0 || b === 0) P.tint(x, y, fl, 0.35); }
  else if (S.floorGrid) for (let y = c.floorY; y < H; y++) for (let x = 0; x < W; x++) { if ((y - c.floorY) % q(8) === 0 || x % q(12) === 0) P.tint(x, y, fl, 0.25); }
  else if (S.floorTerrazzo) { reseed(3); for (let i = 0; i < W * (H - c.floorY) * 0.06; i++) P.tint(Math.floor(rnd() * W), c.floorY + Math.floor(rnd() * (H - c.floorY)), I(['#5a5048', '#e8e2d6', '#a86a4a'][i % 3]), 0.5); }
  else if (S.floorStars || S.floorInlay) for (let y = c.floorY; y < H; y++) for (let x = 0; x < W; x++) { if ((y - c.floorY) % q(9) === 0) P.tint(x, y, fl, 0.45); }
  else for (let y = c.floorY + 3, g = q(5); y < H; y += g, g += 1) for (let x = 0; x < W; x++) P.tint(x, y, fl, 0.35);
  // le bassin : margelle, eau qui reflète la baie
  const st = RP(S.rim), wt = S.water.map(I);
  P.poly([[c.bx0 + c.inset, c.by0], [c.bx1 - c.inset, c.by0], [c.bx1, c.by1 + 2], [c.bx0, c.by1 + 2]], st[1]);
  if (dry) dryDock(P, c, S);
  else for (let y = c.w0; y < c.w1; y++) {
    const f = (y - c.w0) / (c.w1 - c.w0), inL = c.bx0 + c.inset + 2 - (c.inset - 1) * f, inR = c.bx1 - c.inset - 2 + (c.inset - 1) * f;
    const base = f < 0.4 ? wt[0] : f < 0.75 ? wt[1] : wt[2];
    for (let x = Math.ceil(inL); x < inR; x++) {
      const sy = c.floorY - (y - c.w0) * 1.5 - 2, off = (y % 3 === 0) ? Math.round(Math.sin(y * 0.8 + x * 0.04)) : 0;
      const src = P.get(x + off, sy);
      P.d[y * W + x] = src ? mixI(src, base, 0.66 + f * 0.22) : base;
    }
  }
  P.line(c.bx0 + c.inset, c.by0, c.bx1 - c.inset, c.by0, st[3]); P.line(c.bx0 + c.inset, c.by0 + 1, c.bx1 - c.inset, c.by0 + 1, st[2]);
  P.line(c.bx0 + c.inset, c.by0, c.bx0, c.by1 + 2, st[2]); P.line(c.bx1 - c.inset, c.by0, c.bx1, c.by1 + 2, st[1]);
  P.rect(c.bx0, c.by1, c.bx1 - c.bx0, 3, st[3]); P.rect(c.bx0, c.by1, c.bx1 - c.bx0, 1, st[4]);
  P.rect(c.bx0, c.by1 + 3, c.bx1 - c.bx0, H - c.by1 - 3, st[1]); P.rect(c.bx0, H - 2, c.bx1 - c.bx0, 2, st[0]);
  if (S.rimEdge) P.rect(c.bx0, c.by1 + 3, c.bx1 - c.bx0, 1, I(S.rimEdge));
  if (S.speckle) { reseed(8); for (let i = 0; i < (c.bx1 - c.bx0) * 2; i++) P.set(c.bx0 + Math.floor(rnd() * (c.bx1 - c.bx0)), c.by1 + Math.floor(rnd() * (H - c.by1)), I(['#9a948a', '#c8a890', '#7aa8a0'][i % 3])); }
  for (let x = c.bx0 + q(18); x < c.bx1; x += q(26)) P.rect(x, c.by1 + 3, 1, H - c.by1 - 3, st[0]);
  // projecteurs et flaque de lumière sur l'eau
  for (const sx of c.spots) spotCone(P, sx, c.ceil + 1, dry ? c.w1 - q(8) : c.wl, q(30), 0.2, S.lamp);
  if (dry) P.glow(W * 0.51, c.w1 - q(8), W * 0.36, q(6), I(S.lamp), 0.22);
  else P.glow(W * 0.51, c.wl + q(5), W * 0.34, q(7), I(S.lamp), 0.3);
  // premier plan, devant le navire : l'accessoire du pays, le sceau du chantier sur son chevalet. Peints sur une copie de
  // la salle ; ce qui a changé devient le calque de premier plan (lueurs comprises).
  const back = P.d.slice();
  S.prop(P, c);
  const bd = RP(S.board), sv = RP(S.seal.col), r = q(10), pl = r * 2 + q(9), plx = W - pl - q(4), ply = H - pl - q(10);
  P.rect(plx + Math.round(pl / 2) - 1, ply + pl - q(4), q(3), H - ply - pl + q(4), bd[1]); P.rect(plx + Math.round(pl / 2) - q(8), H - 2, q(17), 2, bd[1]);
  P.rect(plx, ply, pl, pl - q(5), bd[1]); P.rect(plx, ply, pl, 1, bd[3]); P.rect(plx, ply + pl - q(5) - 1, pl, 1, bd[0]);
  P.rect(plx + 1, ply + 1, pl - 2, 1, sv[2]); P.rect(plx + 1, ply + pl - q(5) - 2, pl - 2, 1, sv[1]);
  P.blit(seal(r, S.seal.col, S.seal), plx + Math.round((pl - r * 2 - 1) / 2), ply + Math.round((pl - q(5) - r * 2 - 1) / 2));
  const fg = new Uint32Array(W * H);
  for (let i = 0; i < fg.length; i++) if (P.d[i] !== back[i]) fg[i] = P.d[i];
  return { d: P.d, fg, c, light: I(S.lamp), deep: wt[2], hi: mixI(wt[0], I('#ffffff'), 0.45) };
}

const rooms = new Map(); // salles déjà peintes (une par chantier et par taille)
function room(yard, W, H, dry = false) {
  const key = `${yard}|${W}x${H}|${dry ? 1 : 0}`;
  let R = rooms.get(key);
  if (!R) { R = paintRoom(yard, W, H, dry); rooms.set(key, R); if (rooms.size > 12) rooms.delete(rooms.keys().next().value); }
  return R;
}
// Le navire au-dessus de la flottaison, recadré (gardé sur le bâti du navire) : { w, h, d } en entiers RGBA, la
// dernière rangée juste au-dessus de l'eau. Aussi pour les bouteilles du courtier (bottlepx.js).
export function shipSprite(S) {
  if (S._room) return S._room;
  let x0 = S.W, x1 = -1, y0 = S.H;
  for (let y = 0; y < S.WL; y++) for (let x = 0; x < S.W; x++) if (S.sh.c[y * S.W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); }
  const w = Math.max(1, x1 - x0 + 1), h = Math.max(1, S.WL - y0), d = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const col = S.sh.c[(y + y0) * S.W + x + x0]; if (col) d[y * w + x] = I(col); }
  S._room = { w, h, d };
  return S._room;
}

// Une image : la salle, le reflet ridé du navire, le navire sous les projecteurs, les clapotis.
function frame(S, t, W, H, yard) {
  const R = room(yard, W, H), { c } = R, img = new ImageData(W, H), px = new Uint32Array(img.data.buffer);
  px.set(R.d);
  const sp = shipSprite(S), sx = Math.round((W - sp.w) / 2), wl = c.wl, xl = c.bx0 + c.inset + 2, xr = c.bx1 - c.inset - 2;
  for (let dd = 0; dd < Math.min(sp.h, c.w1 - wl - 1); dd++) {
    if (dd % 4 === 3) continue;
    const row = sp.h - 1 - dd, y = wl + dd, off = Math.round(Math.sin(dd * 0.9 + t * 2.4) * Math.min(2, dd * 0.2));
    for (let x = 0; x < sp.w; x++) { const col = sp.d[row * sp.w + x], X = sx + x + off; if (col && X >= xl && X < xr) px[y * W + X] = mixI(col, R.deep, 0.5 + dd * 0.012); }
  }
  const reach = 22 * c.u;
  for (let y = 0; y < sp.h; y++) for (let x = 0; x < sp.w; x++) {
    const col = sp.d[y * sp.w + x];
    if (!col) continue;
    const X = sx + x, Y = wl - sp.h + y;
    if (X < 0 || X >= W || Y < 0) continue;
    const dx = Math.min(...c.spots.map((s) => Math.abs(X - s)));
    px[Y * W + X] = dx < reach ? mixI(col, R.light, 0.14 * (1 - dx / reach)) : col;
  }
  const lap = Math.floor(t * 4);
  for (let x = sx - 3; x < sx + sp.w + 3; x += 3) { const X = x + ((x + lap) & 1); if (X >= xl && X < xr) px[wl * W + X] = R.hi; }
  reseed(3);
  for (let i = 0; i < 16; i++) {
    const y = c.w0 + 2 + Math.floor(rnd() * (c.w1 - c.w0 - 3)), base = rnd() * (xr - xl), len = 3 + Math.floor(rnd() * 4);
    if (Math.abs(y - wl) < 3) continue;
    const x0 = xl + Math.floor((base + t * (2 + (i % 3))) % (xr - xl - len));
    for (let k = 0; k < len; k++) px[y * W + x0 + k] = mixI(px[y * W + x0 + k], R.hi, 0.6);
  }
  for (let i = 0; i < px.length; i++) if (R.fg[i]) px[i] = R.fg[i]; // accessoire et chevalet devant le navire
  return img;
}

// ---------- Le navire en construction (fiche d'une commande) ----------
// La même salle, bassin vidé : le navire y prend forme au fil du délai. Coque en blocs posés du milieu vers les
// extrémités par le pont roulant, en apprêt (gris, quelques blocs rouille), sous les échafaudages et les étincelles de
// soudure ; puis la superstructure monte par étages ; puis la peinture gagne de l'arrière vers l'avant ; les
// échafaudages tombent. À la livraison, le bassin se remplit : c'est la salle d'exposition.
const HULL_END = 0.6, HOUSE_END = 0.8, PAINT_END = 0.93;
// Étapes montrées au joueur (fiche d'une commande), à la part du délai écoulé où elles commencent.
export const BUILD_STAGES = [[0, 'Coque'], [HULL_END, 'Superstructure'], [HOUSE_END, 'Peinture'], [PAINT_END, 'Essais'], [1, 'Livraison']];
const PRIMERS = ['#8a918d', '#7f8884', '#9a6248'];
const lumOf = (v) => (0.3 * (v & 255) + 0.59 * ((v >>> 8) & 255) + 0.11 * ((v >>> 16) & 255)) / 255;
// Le navire entier : œuvres mortes du bâti (pixelship) + œuvres vives dessinées ici (antifouling, bulbe, hélice,
// safran), son double en apprêt, la partie de chaque pixel (1 coque, 2 superstructure) et le bloc de chaque colonne.
function fullShip(S, depth, u) {
  const key = `${depth}`;
  if (S._yard?.key === key) return S._yard;
  let x0 = S.W, x1 = -1, y0 = S.H;
  for (let y = 0; y < S.WL; y++) for (let x = 0; x < S.W; x++) if (S.sh.c[y * S.W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); }
  const w0 = Math.max(1, x1 - x0 + 1), h = Math.max(1, S.WL - y0);
  let hx0 = w0, hx1 = -1;
  for (let x = 0; x < w0; x++) if (S.sh.c[(S.WL - 1) * S.W + x + x0]) { hx0 = Math.min(hx0, x); hx1 = Math.max(hx1, x); }
  if (hx1 < 0) { hx0 = 0; hx1 = w0 - 1; }
  const len = Math.max(4, hx1 - hx0), pad = Math.max(1, Math.round(depth * 0.4)), w = Math.max(w0, hx1 + pad + 1), H = h + depth;
  const paint = new Uint32Array(w * H), part = new Uint8Array(w * H), deck = new Int16Array(w);
  for (let x = 0; x < w; x++) deck[x] = Math.min(h - 1, Math.round(S.deckAt(((x + x0 + 0.5) - S.X(0)) * S.mpp / S.L)) - y0 + 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w0; x++) {
    const col = S.sh.c[(y + y0) * S.W + x + x0];
    if (col) { paint[y * w + x] = I(col); part[y * w + x] = y >= deck[x] ? 1 : 2; }
  }
  // œuvres vives : fond plat, voûte et hélice à l'arrière, étrave et bulbe à l'avant
  const red = RP('#a8382c'), bronze = RP('#c48a3c');
  const big = depth > 8; // bulbe d'étrave et hélice : pas sur une vignette
  const inside = (x, j) => {
    const fx = (x - hx0) / len, fj = (j + 0.5) / depth, dxb = hx1 - x;
    if (big && x > hx1 - depth * 0.3 && ((x - hx1 - depth * 0.08) / (depth * 0.34)) ** 2 + ((j - depth * 0.62) / (depth * 0.2)) ** 2 <= 1) return true; // le bulbe
    if (fx < 0 || x > hx1) return false;
    if (fx < 0.075) return fj <= 0.32 + 0.68 * Math.max(0, (fx - 0.03) / 0.045) ** 0.6 || (big && fx > 0.012 && fx < 0.026 && fj > 0.28 && fj < 0.96);
    // l'étrave : presque droite, un peu inclinée, le pied arrondi vers la quille
    return dxb >= fj * depth * 0.12 + Math.max(0, (fj - 0.7) / 0.3) ** 2 * depth * 0.9;
  };
  for (let j = 0; j < depth; j++) for (let x = 0; x < w; x++) {
    if (!inside(x, j)) continue;
    const edge = !inside(x, j + 1) || !inside(x - 1, j) || !inside(x + 1, j), fj = j / depth;
    paint[(h + j) * w + x] = edge ? red[0] : fj < 0.14 ? red[3] : fj < 0.6 ? red[2] : red[1];
    part[(h + j) * w + x] = 1;
  }
  const px = hx0 + Math.round(len * 0.047), py = h + Math.round(depth * 0.62), pr = Math.max(2, Math.round(depth * 0.26)); // l'hélice
  if (big) for (let j = -pr; j <= pr; j++) for (let i = -1; i <= 1; i++) { const k = (py + j) * w + px + i; if (px + i >= 0 && py + j < H) { paint[k] = Math.abs(j) === pr ? bronze[0] : i < 0 ? bronze[3] : bronze[2]; part[k] = 1; } }
  // blocs : de la longueur de la coque, posés du milieu (salle des machines) vers les deux bouts
  const nb = Math.max(5, Math.min(11, Math.round(len / (26 * u)))), block = new Int8Array(w), order = [];
  for (let x = 0; x < w; x++) block[x] = Math.max(0, Math.min(nb - 1, Math.floor(((x - hx0) / len) * nb)));
  const s0 = Math.floor(nb * 0.42);
  for (let k = 0; order.length < nb; k++) for (const b of k ? [s0 + k, s0 - k] : [s0]) if (b >= 0 && b < nb) order.push(b);
  const rank = new Int8Array(nb); order.forEach((b, i) => { rank[b] = i; });
  const tone = (b) => RP(PRIMERS[(b * 7 + 3) % 10 < 3 ? 2 : b % 2]);
  // l'apprêt est à plat (ni nom, ni hublots, ni liston) : contour, pont éclairé, bordé, œuvres vives plus sombres
  const primer = new Uint32Array(w * H), rim = new Int16Array(w);
  for (let x = 0; x < w; x++) rim[x] = Math.round(S.rimAt(((x + x0 + 0.5) - S.X(0)) * S.mpp / S.L)) - y0;
  const has = (x, y) => x >= 0 && y >= 0 && x < w && y < H && part[y * w + x] === 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x, v = paint[k];
    if (!v) continue;
    const r = tone(block[x]);
    if (part[k] === 2) { const l = lumOf(v); primer[k] = l < 0.16 ? r[0] : l < 0.33 ? r[1] : l < 0.6 ? r[2] : l < 0.82 ? r[3] : r[4]; continue; }
    primer[k] = !has(x - 1, y) || !has(x + 1, y) || !has(x, y + 1) || !has(x, y - 1) ? r[0] : y < rim[x] ? r[3] : y === h ? r[1] : y > h ? (y > h + depth * 0.6 ? r[1] : r[2]) : r[2];
  }
  for (let b = 1; b < nb; b++) { const x = hx0 + Math.round((b / nb) * len); for (let y = 0; y < H; y++) if (part[y * w + x] === 1) primer[y * w + x] = mixI(primer[y * w + x], I('#2a2c2e'), 0.45); } // joints
  let sup = 0;
  for (let x = 0; x < w; x++) for (let y = 0; y < deck[x]; y++) if (part[y * w + x] === 2) { sup = Math.max(sup, deck[x] - y); break; }
  S._yard = { key, w, H, h, depth, paint, primer, part, deck, block, rank, nb, hx0, hx1, len, sup };
  return S._yard;
}

// Hauteur du bordé au milieu du navire (de la flottaison au pont) : les œuvres vives en découlent, au tirant d'eau
// d'un navire lège (les deux tiers du franc-bord).
function sideOf(S) {
  if (S._side) return S._side;
  let n = 0, sum = 0;
  for (let fr = 0.35; fr <= 0.65; fr += 0.05) { sum += S.WL - S.rimAt(fr); n++; }
  S._side = Math.max(2, Math.round(sum / n));
  return S._side;
}
function buildFrame(S, t, W, H, yard, p) {
  const R = room(yard, W, H, true), { c } = R, { q } = c, img = new ImageData(W, H), px = new Uint32Array(img.data.buffer);
  px.set(R.d);
  const keelY = c.w1 - q(7), depth = Math.max(q(4), Math.min(keelY - c.w0 - q(4), Math.round(sideOf(S) * 0.65)));
  const F = fullShip(S, depth, c.u), sx = Math.round((W - (F.hx1 + F.hx0)) / 2), top = keelY - F.H; // le navire centré sur sa coque
  const put = (x, y, v) => { if (v && x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = v; };
  // tins sous la quille : socle de béton, chapeau de bois
  const tb = RP('#9a958c'), tw = RP('#8a5a34');
  for (let x = sx + F.hx0 + q(5); x < sx + F.hx1 - q(4); x += q(13)) { for (let j = 0; j < q(4); j++) for (let i = 0; i < q(5); i++) put(x + i, keelY + j, j < 1 ? tw[2] : i === 0 ? tb[3] : i === q(5) - 1 ? tb[0] : tb[1]); }
  const ph = Math.max(0, Math.min(1, (p - 0.03) / (HULL_END - 0.03))) * F.nb, placed = Math.floor(ph), frac = ph - placed;
  const ps = Math.max(0, Math.min(1, (p - HULL_END) / (HOUSE_END - HULL_END))), pp = Math.max(0, Math.min(1, (p - HOUSE_END) / (PAINT_END - HOUSE_END)));
  const supShown = Math.floor((ps * (F.sup + 1)) / q(6)) * q(6) + (ps >= 1 ? F.sup + 1 : 0), paintX = pp > 0 ? F.hx0 - 2 + pp * (F.w - F.hx0 + 4) : -1e9; // jusqu'au bout de l'étrave, élancée ou non
  const reach = 22 * c.u, light = (X, v) => { const dx = Math.min(...c.spots.map((s2) => Math.abs(X - s2))); return dx < reach ? mixI(v, R.light, 0.12 * (1 - dx / reach)) : v; };
  const hang = placed < F.nb ? F.rank.indexOf(placed) : -1, lift = Math.round((1 - frac) ** 1.4 * q(34)), sway = Math.round(Math.sin(t * 1.3) * Math.min(2, lift / q(8)));
  for (let y = 0; y < F.H; y++) for (let x = 0; x < F.w; x++) {
    const k = y * F.w + x, part = F.part[k];
    if (!part) continue;
    const b = F.block[x], r = F.rank[b], painted = x < paintX;
    if (part === 1) {
      if (r < placed) put(sx + x, top + y, light(sx + x, painted ? F.paint[k] : F.primer[k]));
      else if (b === hang) put(sx + x + sway, top + y - lift, F.primer[k]);
    } else if (ps > 0 && F.deck[x] - y <= supShown) put(sx + x, top + y, light(sx + x, F.paint[k]));
  }
  // échafaudages devant la coque posée (ils tombent derrière la peinture) : montants d'acier, planchers de bois
  if (p < PAINT_END) {
    const pole = RP('#c3c8c6'), plank = RP('#c79a5c'), gap = q(16), deckTop = (x) => top + F.deck[Math.max(0, Math.min(F.w - 1, x))] - q(2);
    const on = (x) => x >= F.hx0 - 1 && x <= F.hx1 + 1 && F.rank[F.block[Math.max(0, Math.min(F.w - 1, x))]] < placed && x >= paintX;
    for (let x = F.hx0 + 2; x <= F.hx1; x += gap) if (on(x)) for (let y = deckTop(x); y < keelY + q(4); y++) { put(sx + x, y, pole[3]); put(sx + x + 1, y, pole[1]); }
    for (let y = keelY + q(4) - q(11); y > top + q(4); y -= q(11)) for (let x = F.hx0; x <= F.hx1 + 1; x++) if (on(x) && y >= deckTop(x)) { put(sx + x, y, plank[3]); put(sx + x, y + 1, plank[1]); }
  }
  // étincelles de soudure au joint du dernier bloc posé (pendant la coque), au pied des étages (superstructure)
  const seams = [];
  if (placed > 0 && placed <= F.nb && p < HULL_END + 0.02) { const b = F.rank.indexOf(placed - 1); for (const e of [b, b + 1]) if (e > 0 && e < F.nb) seams.push([F.hx0 + Math.round((e / F.nb) * F.len), 'v']); }
  else if (ps > 0 && ps < 1) seams.push([F.hx0 + Math.round(F.len * 0.12), 'h']);
  const n8 = Math.floor(t * 8), hot = I('#fff6c8'), warm = I('#ffbf4a'), glowC = I('#ffd27a');
  seams.forEach(([x, kind], si) => {
    reseed(1 + n8 * 13 + si * 7);
    const yTop = top + F.deck[x] - (kind === 'h' ? supShown : 0), yBot = kind === 'h' ? top + F.deck[x] : keelY - 1;
    const sy = yTop + Math.floor(rnd() * Math.max(1, yBot - yTop)), gx = sx + x;
    const gr = q(9);
    for (let yy = sy - gr; yy <= sy + gr; yy++) for (let xx = gx - gr; xx <= gx + gr; xx++) { const d = Math.hypot(xx - gx, yy - sy) / gr; if (d < 1 && xx >= 0 && yy >= 0 && xx < W && yy < H) px[yy * W + xx] = mixI(px[yy * W + xx], glowC, 0.6 * (1 - d) ** 2); }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) put(gx + i, sy + j, Math.abs(i) + Math.abs(j) < 2 ? hot : warm);
    for (let i = 0; i < 14; i++) { // la gerbe : jaillit, retombe en arc
      const dir = rnd() < 0.5 ? -1 : 1, vx = (0.4 + rnd() * 1.2) * dir, age = (rnd() + (t * 2.5 + i * 0.37)) % 1, d = age * q(10);
      const x = Math.round(gx + vx * d), y = Math.round(sy - d * 0.5 + d * d * 0.09 / c.u);
      put(x, y, age < 0.5 ? hot : warm); if (age < 0.4) put(x - Math.sign(vx), y - 1, warm);
    }
  });
  // le pont roulant : poutre jaune sous la frise, chariot au-dessus du bloc suspendu (ou garé au bout, en peinture)
  const cr = RP('#e2b236'), dk = I('#2a2624'), by = c.wy + q(2), bh = q(4);
  for (let x = c.pw; x < W - c.pw; x++) for (let j = 0; j < bh; j++) {
    const diag = (x + j * 2) % (bh * 2) === 0 || (x - j * 2 + 999) % (bh * 2) === 0;
    put(x, by + j, j === 0 ? cr[3] : j === bh - 1 ? cr[0] : diag ? cr[1] : cr[2]);
  }
  let tx = c.pw + q(14), hookY = by + bh + q(6);
  if (hang >= 0) { tx = sx + F.hx0 + Math.round(((hang + 0.5) / F.nb) * F.len) + sway; let yb = keelY; for (let x = 0; x < F.w; x++) if (F.block[x] === hang) for (let y = 0; y < F.H; y++) if (F.part[y * F.w + x] === 1) { yb = Math.min(yb, top + y - lift); break; } hookY = yb - q(5); }
  else if (ps > 0 && ps < 1) { tx = sx + F.hx0 + Math.round(F.len * 0.12); hookY = top + F.deck[F.hx0 + Math.round(F.len * 0.12)] - supShown - q(10); }
  hookY = Math.max(by + bh + q(3), hookY);
  // bandes noir et jaune aux bouts de la poutre et sur le chariot : une machine, pas une moulure dorée
  const stripe = (x, y) => (Math.floor((x + y) / q(2)) & 1 ? dk : cr[2]);
  for (const x0 of [c.pw, W - c.pw - q(10)]) for (let x = x0; x < x0 + q(10); x++) for (let j = 1; j < bh - 1; j++) put(x, by + j, stripe(x, by + j));
  for (let j = 0; j < q(4); j++) for (let i = -q(4); i <= q(4); i++) put(tx + i, by - q(2) + j, j === 0 ? cr[4] : i === -q(4) || i === q(4) ? cr[0] : stripe(tx + i, by + j)); // chariot
  for (let y = by + bh; y < hookY; y++) { put(tx - 1, y, dk); put(tx + 1, y, dk); }
  for (let j = 0; j < q(3); j++) for (let i = -q(2); i <= q(2); i++) put(tx + i, hookY + j, j === 0 ? I('#f0c040') : I('#3a3634'));
  if (hang >= 0) { const bl = sx + F.hx0 + Math.round((hang / F.nb) * F.len) + sway, br = sx + F.hx0 + Math.round(((hang + 1) / F.nb) * F.len) + sway; const yy = hookY + q(5); for (let k = 0; k <= 20; k++) { put(Math.round(tx + ((bl + 1 - tx) * k) / 20), Math.round(hookY + q(3) + ((yy - hookY - q(3)) * k) / 20), dk); put(Math.round(tx + ((br - 2 - tx) * k) / 20), Math.round(hookY + q(3) + ((yy - hookY - q(3)) * k) / 20), dk); } }
  for (let i = 0; i < px.length; i++) if (R.fg[i]) px[i] = R.fg[i];
  return img;
}

registerBackdrop('showroom', {
  // le navire tient dans les trois quarts de la largeur, la moitié de la hauteur
  ship: (W, H, arg = '') => ({ W: Math.round(W * 0.74), H: Math.round(H * 0.46), bare: /@0?\.\d|@0$/.test(arg) }),
  // « chantier@0.45 » : le navire en construction, à 45 % du délai (fiche d'une commande)
  frame: (S, t, W, H, arg) => { const [yard, p] = String(arg).split('@'); return p !== undefined && +p < 1 ? buildFrame(S, t, W, H, yard, Math.max(0, +p)) : frame(S, t, W, H, yard); },
});
// Chantiers qui ont leur salle (les six chantiers et les trois chantiers nationaux, sim/home.js).
export const SHOWROOMS = Object.keys(STYLES);
// La couleur du sceau d'un chantier (plaque et ruban de sa marque, ui/yards.js).
