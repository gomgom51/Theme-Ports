// Le film d'ouverture (choix du propriétaire, 2026-12-22) : un petit cargo quitte son port et part vers le soleil couchant.
// Tout ce qui est entre nous et le soleil est une ombre bordée d'un mince trait de lumière ; les seules autres lumières sont
// les lampes et les fenêtres. Une seule gamme de couleurs du couchant pour le ciel, la mer et les bords. Un pixel dessiné =
// un bloc entier à l'écran. Joué par ui/intro.js.
import { BAYER, hash } from './pixel.js';

export const RAMP = [
  '#120c20',
  '#1b1330',
  '#281a40',
  '#3a214f',
  '#54295a',
  '#76325f',
  '#9c3e5c',
  '#c04f50',
  '#db6a43',
  '#ee8c40',
  '#f7ae4d',
  '#fccd6b',
  '#fee597',
  '#fff5cf',
].map(rgb);
export const LAMP = ['#8a4a34', '#d98a45', '#ffc869', '#ffeab0'].map(rgb);
// Couleur en entier, dans l'ordre des octets d'une ImageData (petit-boutiste).
function rgb(h) {
  const n = parseInt(h.slice(1), 16);
  return (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16);
}
const BAY = BAYER.map((v) => (v + 0.5) / 16);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, k) => a + (b - a) * k,
  ease = (p) => p * p * (3 - 2 * p);
const rnd = (i) => hash(i, 0) / 4294967296;
// Bruit doux tiré d'une table de 64 × 64 qui se répète.
const N = 64,
  TAB = Float32Array.from({ length: N * N }, (_, i) => rnd(i + 5));
export function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y);
  let f = x - i,
    g = y - j;
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  const a = i & 63,
    b = (i + 1) & 63,
    c = (j & 63) * N,
    d = ((j + 1) & 63) * N;
  const p = TAB[a + c] + (TAB[b + c] - TAB[a + c]) * f,
    q = TAB[a + d] + (TAB[b + d] - TAB[a + d]) * f;
  return p + (q - p) * g;
}
// Le même bruit sur une ligne de l'image : out[x] = noise(x0 + x * dx, y), de x = from à to - 1. y ne bouge pas, et les quatre coins d'une case
// ne se relisent qu'en changeant de case : plus léger qu'un appel par pixel.
export function noiseRow(out, from, to, x0, dx, y) {
  const j = Math.floor(y), c = (j & 63) * N, d = ((j + 1) & 63) * N;
  let g = y - j, was = NaN, p = 0, k = 0;
  g = g * g * (3 - 2 * g);
  for (let x = from; x < to; x++) {
    const X = x0 + x * dx, i = Math.floor(X);
    if (i !== was) {
      was = i;
      const a = i & 63, b = (i + 1) & 63, A = TAB[a + c], C = TAB[a + d], h = TAB[b + c] - A;
      p = A + (C - A) * g;
      k = h + (TAB[b + d] - C - h) * g;
    }
    const f = X - i;
    out[x] = p + k * (f * f * (3 - 2 * f));
  }
}

export const SAIL_SECONDS = 12; // traversée jusqu'au soleil (7.5 s avant le 2026-12-14 : le propriétaire la voulait plus lente)
const CAM = 17; // notre œil, en mètres au-dessus de l'eau : tailles et distances en découlent, rien ne peut flotter en l'air

// Une forme tracée une fois, puis coupée en pixels entiers : 1 = ombre, 2 = ombre un peu plus claire (bandes, assises de pierre).
function cut(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = g.strokeStyle = '#f00';
  draw(g);
  const p = g.getImageData(0, 0, w, h).data,
    m = new Uint8Array(w * h);
  for (let i = 0; i < m.length; i++) if (p[i * 4 + 3] > 105) m[i] = p[i * 4 + 1] > 128 ? 2 : 1;
  return { w, h, m };
}

export class SunsetFilm {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d', { alpha: false });
    this.fit();
  }
  // Environ 270 pixels de haut, chacun un nombre entier de pixels de l'écran.
  fit() {
    const dpr = window.devicePixelRatio || 1,
      vw = window.innerWidth * dpr,
      vh = window.innerHeight * dpr;
    const px = Math.max(1, Math.round(vh / 270)),
      W = Math.max(60, Math.ceil(vw / px)),
      H = Math.max(120, Math.ceil(vh / px));
    if (W === this.W && H === this.H && px === this.px) return;
    Object.assign(this, { W, H, px, u: Math.min(H / 270, W / 380) });
    this.canvas.width = W;
    this.canvas.height = H;
    this.canvas.style.width = `${(W * px) / dpr}px`;
    this.canvas.style.height = `${(H * px) / dpr}px`;
    this.build();
  }
  build() {
    const { W, H } = this,
      HZ = (this.HZ = Math.round(H * 0.6)),
      SX = (this.SX = Math.round(W * 0.67)),
      SR = (this.SR = Math.round(H * 0.077));
    this.im = this.g.createImageData(W, H);
    this.buf = new Uint32Array(this.im.data.buffer);
    this.boats = new Map();
    // Ciel : clair seulement autour du soleil, violet sombre ailleurs.
    const sky = new Float32Array(W * (HZ + 1)),
      glow = (this.glow = new Float32Array(W * (HZ + 1))),
      SY = (this.SY = HZ - Math.round(SR * 0.35));
    for (let y = 0; y <= HZ; y++)
      for (let x = 0; x < W; x++) {
        const v = y / HZ,
          dx = Math.abs(x - SX) / H,
          d = Math.hypot((x - SX) * 0.62, y - SY) / H;
        let r = 1 + 8.1 * v ** 1.75 - 3.1 * v * (dx / 0.9) ** 1.15 + 3.4 * Math.exp(-d / 0.15);
        // Longs nuages minces, sombres dessus, éclairés par-dessous, jamais devant le soleil.
        const n = noise(x * 0.012 + 9, y * 0.11) * 0.62 + noise(x * 0.034, y * 0.23 + 7) * 0.38,
          band = clamp((v - 0.3) / 0.25) * clamp((1.02 - v) / 0.1),
          k = clamp((n - 0.6) * 9) * band * clamp((d - 0.13) * 9);
        if (k > 0) {
          const under = noise(x * 0.012 + 9, (y + 3) * 0.11) * 0.62 + noise(x * 0.034, (y + 3) * 0.23 + 7) * 0.38;
          r += under < n - 0.035 ? k * 1.7 : -k * 1.9;
        }
        glow[y * W + x] = clamp(r, 0, 10.5); // ce que la mer reflète : la lueur, pas le disque
        if (dist(x, y, SX, SY) < SR) r = 12.4 + clamp((SY - y + SR * 0.2) / SR) * 0.9;
        sky[y * W + x] = clamp(r, 0, 13);
      }
    this.town();
    // Ce qui ne bouge jamais, peint une fois : le ciel, et le port posé devant (la place et la couleur de chaque pixel).
    const { port, portV, WLP } = this, shade = (v, x, y, k = 1) => RAMP[clamp(v + BAY[(y & 3) * 4 + (x & 3)] * k, 0, 13) | 0], at = [];
    this.skyPx = Uint32Array.from({ length: W * HZ }, (_, i) => shade(sky[i], i % W, (i / W) | 0));
    for (let i = 0; i < W * H; i++) if (port[i] !== 255 && !(((i / W) | 0) > WLP && port[i] < 3)) at.push(i);
    this.portAt = Uint32Array.from(at);
    this.portPx = Uint32Array.from(at, (i) => shade(portV[i], i % W, (i / W) | 0, 0.9));
    this.rows = [0, 1, 2].map(() => new Float64Array(W)); // le bruit d'une ligne de mer
  }
  // Le port d'attache, à gauche : la colline et ses maisons au loin, le vieux quai, puis la jetée et son phare, près de nous.
  town() {
    const { W, H, HZ, u } = this,
      add = (o) => {
        this.layers.push(o);
      };
    this.layers = [];
    this.lit = [];
    const win = (x, y, s, on, w = 1, h = 2) => this.lit.push({ x: Math.round(x), y: Math.round(y), w, h, s, on });
    // Un cap très bas, à droite du soleil.
    add({
      x: 0,
      y: 0,
      z: 5,
      ...cut(W, H, (g) => {
        g.beginPath();
        g.moveTo(W, HZ + 1);
        g.lineTo(W * 0.83, HZ + 1);
        for (let x = W * 0.83; x <= W + 2; x += 3) g.lineTo(x, HZ - 9 * u * ((x - W * 0.83) / (W * 0.17)) ** 1.2 - noise(x * 0.09, 3) * 2.4 * u);
        g.fill();
      }),
    });
    // La colline et ses maisons.
    const top = (x) => HZ - (47 * Math.exp(-(((x / u + 6) / 74) ** 2)) + 15 * Math.exp(-(((x / u - 88) / 40) ** 2))) * u + noise(x * 0.06, 1) * 3 * u;
    const E1 = 150 * u;
    add({
      x: 0,
      y: 0,
      z: 3,
      ...cut(W, H, (g) => {
        g.beginPath();
        g.moveTo(0, HZ + 14);
        for (let x = 0; x <= E1; x += 2) g.lineTo(x, Math.min(top(x), HZ + 8));
        g.lineTo(E1 + 6, HZ + 14);
        g.fill();
        for (let row = 0; row < 4; row++)
          for (let i = 0; i < 24; i++) {
            const n = row * 31 + i,
              x = (-3 + i * 6.1 + rnd(n) * 4 + row * 2.6) * u,
              w = (6 + rnd(n + 40) * 4) * u,
              h = (4 + rnd(n + 80) * 4) * u,
              y = top(x + w / 2) + (2 + row * 10.5 + rnd(n + 11) * 3) * u,
              e = (2.6 + rnd(n + 9) * 2) * u;
            if (x > (126 - row * 5) * u || y > HZ + 6 * u || (row && rnd(n + 77) > 0.74)) continue;
            house(g, x, y, w, h, e, rnd(n + 3) > 0.4, u, row);
            for (let k = 0; k < 2; k++) if (rnd(n * 7 + k) > 0.3) win(x + w * (0.22 + k * 0.42), y - h * 0.62, 1, 1.5 + rnd(n * 5 + k) * 11);
          }
        // L'église.
        const cx = 57 * u,
          cy = top(57 * u) + 2 * u;
        g.fillRect(cx, cy - 17 * u, 6 * u, 17 * u);
        g.beginPath();
        g.moveTo(cx - 1 * u, cy - 17 * u);
        g.lineTo(cx + 3 * u, cy - 33 * u);
        g.lineTo(cx + 7 * u, cy - 17 * u);
        g.fill();
        g.fillRect(cx + 2.6 * u, cy - 36 * u, 1, 4 * u);
        g.beginPath();
        g.moveTo(cx + 6 * u, cy);
        g.lineTo(cx + 6 * u, cy - 8 * u);
        g.lineTo(cx + 9 * u, cy - 12 * u);
        g.lineTo(cx + 19 * u, cy - 12 * u);
        g.lineTo(cx + 21 * u, cy - 8 * u);
        g.lineTo(cx + 21 * u, cy);
        g.fill();
        win(cx + 3 * u, cy - 12 * u, 1, 3);
        // Les pins de la crête.
        for (let i = 0; i < 9; i++) {
          const x = (30 + i * 2.9 + rnd(i + 60) * 2) * u,
            y = top(x) + 1,
            h = (7 + rnd(i + 20) * 5) * u;
          for (let k = 0; k < h; k++) {
            const w = (k / h) * 3 * u * (k % 3 === 0 ? 1.2 : 0.8);
            g.fillRect(x - w / 2, y - h + k, Math.max(1, w), 1);
          }
        }
      }),
    });
    // Le quai : des entrepôts tous différents, une cheminée, la grue à flèche.
    const Q = (this.Q = Math.round(HZ + 38 * u)),
      yb = HZ + 27 * u;
    add({
      x: 0,
      y: 0,
      z: 2,
      ...cut(W, H, (g) => {
        g.fillRect(0, yb - 1, 133 * u, 16 * u);
        gable(g, -8, yb, 30, 21, 10, u);
        g.fillRect(6 * u, yb - 34 * u, 1.6 * u, 6 * u); // maison à poulie
        flat(g, 22, yb, 27, 26, u);
        g.fillRect(27 * u, yb - 31 * u, 7 * u, 5 * u);
        g.fillRect(29 * u, yb - 33 * u, 3 * u, 2 * u); // citerne sur le toit
        g.beginPath();
        g.moveTo(41 * u, yb - 25 * u);
        g.lineTo(41.8 * u, yb - 49 * u);
        g.lineTo(45.2 * u, yb - 49 * u);
        g.lineTo(46 * u, yb - 25 * u);
        g.fill();
        g.fillRect(41 * u, yb - 50 * u, 5 * u, 2 * u); // cheminée
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          g.moveTo((49 + k * 11) * u, yb);
          g.lineTo((49 + k * 11) * u, yb - 21 * u);
          g.lineTo((58 + k * 11) * u, yb - 15 * u);
          g.lineTo((60 + k * 11) * u, yb - 15 * u);
          g.lineTo((60 + k * 11) * u, yb);
          g.fill();
        } // toit en dents de scie
        // Grue : portique, cabine, flèche en treillis.
        const L = (a, b, c, d, w = 1) => {
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(a * u, yb - b * u);
          g.lineTo(c * u, yb - d * u);
          g.stroke();
        };
        L(88, 0, 92, 21, 1.5);
        L(106, 0, 102, 21, 1.5);
        L(90, 10, 104, 10, 1.3);
        L(89, 1, 104, 10, 0.9);
        L(105, 1, 90, 10, 0.9);
        g.fillRect(90 * u, yb - 24 * u, 14 * u, 3 * u);
        g.fillRect(91 * u, yb - 36 * u, 12 * u, 12 * u);
        g.fillRect(89 * u, yb - 32 * u, 3 * u, 8 * u);
        g.beginPath();
        g.moveTo(90 * u, yb - 36 * u);
        g.lineTo(97 * u, yb - 40 * u);
        g.lineTo(104 * u, yb - 36 * u);
        g.fill();
        L(102, 27, 128, 63, 1.1);
        L(103.5, 25, 129, 62, 1.1);
        for (let k = 0; k < 9; k++) {
          const a = k / 9,
            b = (k + 1) / 9;
          L(lerp(102, 128, a), lerp(27, 63, a), lerp(103.5, 129, b), lerp(25, 62, b), 0.8);
        }
        L(97, 39, 95, 52, 1.2);
        L(95, 52, 128, 63, 0.8);
        L(95, 52, 91, 36, 0.8);
        L(128.5, 62, 128.5, 34, 0.8);
        g.fillRect(127 * u, yb - 34 * u, 3 * u, 2 * u);
      }),
    });
    for (const [x, y, s] of [
      [2, 13, 4],
      [8, 13, 2],
      [14, 13, 9],
      [27, 19, 3],
      [33, 19, 6],
      [39, 19, 1],
      [27, 12, 7],
      [39, 12, 11],
      [53, 9, 5],
      [64, 9, 2],
      [75, 9, 8],
      [95, 31, 2],
      [99, 31, 2],
    ])
      win(x * u, yb - y * u, 2, 1 + s, Math.max(1, Math.round(1.6 * u)), Math.max(2, Math.round(2.4 * u)));
    // La jetée : pierre, bittes, échelle, et le phare au bout.
    const PW = 178 * u,
      lx = (this.lx = Math.round(151 * u)),
      WLP = (this.WLP = Math.round(HZ + 58 * u)),
      pt = Q + 2 * u;
    add({
      x: 0,
      y: 0,
      z: 0,
      ...cut(W, H, (g) => {
        g.beginPath();
        g.moveTo(0, pt);
        g.lineTo(PW - 8 * u, pt);
        g.quadraticCurveTo(PW - 1 * u, pt, PW, pt + 5 * u);
        g.lineTo(PW + 3 * u, WLP + 1);
        g.lineTo(0, WLP + 1);
        g.fill();
        g.fillRect(0, pt - 3 * u, 128 * u, 3 * u); // parapet
        for (const x of [20, 52, 84, 116, 139, 170]) {
          g.fillRect((x - 1.5) * u, pt - 6 * u, 3 * u, 6 * u);
          g.fillRect((x - 2.5) * u, pt - 6.5 * u, 5 * u, 1.6 * u);
        }
        for (const x of [36, 100]) {
          g.fillRect(x * u, pt - 27 * u, 1.3 * u, 27 * u);
          g.fillRect((x - 3) * u, pt - 27.5 * u, 7 * u, 1);
          g.fillRect((x - 3.6) * u, pt - 27 * u, 2.6 * u, 2 * u);
          g.fillRect((x + 2.4) * u, pt - 27 * u, 2.6 * u, 2 * u);
        }
        // La maison du gardien, contre la tour.
        g.fillRect(lx - 21 * u, pt - 12 * u, 20 * u, 12 * u);
        g.beginPath();
        g.moveTo(lx - 23 * u, pt - 11.5 * u);
        g.lineTo(lx - 18 * u, pt - 20 * u);
        g.lineTo(lx - 4 * u, pt - 20 * u);
        g.lineTo(lx + 1 * u, pt - 11.5 * u);
        g.fill();
        g.fillRect(lx - 16 * u, pt - 25 * u, 3 * u, 7 * u);
        g.fillRect(lx - 16.6 * u, pt - 25.6 * u, 4.2 * u, 1.3 * u);
        // La tour : pied large, courbe douce, corniche, galerie, lanterne, dôme, girouette.
        const T = 66 * u,
          a = 8.2 * u,
          b = 4.6 * u;
        g.beginPath();
        g.moveTo(lx - a - 2 * u, pt);
        g.lineTo(lx - a - 2 * u, pt - 3 * u);
        g.lineTo(lx - a, pt - 4 * u);
        g.quadraticCurveTo(lx - b - 1 * u, pt - T * 0.5, lx - b, pt - T);
        g.lineTo(lx + b, pt - T);
        g.quadraticCurveTo(lx + b + 1 * u, pt - T * 0.5, lx + a, pt - 4 * u);
        g.lineTo(lx + a + 2 * u, pt - 3 * u);
        g.lineTo(lx + a + 2 * u, pt);
        g.fill();
        g.beginPath();
        g.moveTo(lx - b, pt - T + 2 * u);
        g.lineTo(lx - b - 3.4 * u, pt - T - 2 * u);
        g.lineTo(lx + b + 3.4 * u, pt - T - 2 * u);
        g.lineTo(lx + b, pt - T + 2 * u);
        g.fill();
        const gy = pt - T - 2 * u;
        g.fillRect(lx - b - 4 * u, gy - 5 * u, 2 * b + 8 * u, 1);
        for (let k = 0; k <= 6; k++) g.fillRect(Math.round(lx - b - 4 * u + (k * (2 * b + 7.2 * u)) / 6), gy - 5 * u, 1, 5 * u);
        g.fillRect(lx - 3.6 * u, gy - 2.4 * u, 7.2 * u, 2.6 * u);
        for (const k of [-3.4, 0, 3]) g.fillRect(Math.round(lx + k * u), gy - 10 * u, 1, 10 * u);
        g.fillRect(lx - 4.4 * u, gy - 11 * u, 8.8 * u, 1.4 * u);
        g.beginPath();
        g.ellipse(lx, gy - 11 * u, 4 * u, 4.2 * u, 0, Math.PI, 0);
        g.fill();
        g.fillRect(Math.round(lx - 0.5), gy - 20 * u, 1, 6 * u);
        g.fillRect(lx - 1 * u, gy - 16.6 * u, 2 * u, 1.6 * u);
        g.fillRect(lx, gy - 19 * u, 3 * u, 1);
        this.lamp = [lx, Math.round(gy - 6 * u)];
        // Assises de pierre et bandes de la tour : une nuance d'ombre, pas une couleur.
        g.fillStyle = '#ff0';
        g.globalCompositeOperation = 'source-atop';
        for (let y = pt + 4 * u, r = 0; y < WLP - 4 * u; y += 5 * u, r++)
          for (let x = -(r % 2) * 7 * u; x < PW; x += 14 * u) if (rnd(x * 3 + r) > 0.4) g.fillRect(x, y, 11 * u, 1);
        for (const k of [0.12, 0.47, 0.82]) g.fillRect(lx - 12 * u, pt - T * (k + 0.17), 24 * u, T * 0.17);
        g.fillStyle = '#f00';
        g.fillRect(92 * u, pt + 2 * u, 1, WLP - pt);
        g.fillRect(97 * u, pt + 2 * u, 1, WLP - pt);
        for (let y = pt + 3 * u; y < WLP; y += 3 * u) g.fillRect(92 * u, y, 5 * u, 1);
      }),
    });
    win(lx - 15 * u, pt - 8 * u, 0, 1.5, Math.round(2 * u) || 1, Math.round(3 * u));
    win(lx - 8 * u, pt - 8 * u, 0, 4, Math.round(2 * u) || 1, Math.round(3 * u));
    win(lx, pt - 24 * u, 0, 2.5, 1, 2);
    win(lx, pt - 45 * u, 0, 2.5, 1, 2);
    this.posts = [36, 100]
      .flatMap((x) => [
        [(x - 2.6) * u, pt - 24.6 * u],
        [(x + 3.4) * u, pt - 24.6 * u],
      ])
      .map((p) => p.map(Math.round));
    this.stack = [43.5 * u, yb - 51 * u];
    // Une seule image du port : forme, éloignement et trait de lumière, calculés une fois.
    const S = (this.port = new Uint8Array(W * H).fill(255)),
      DARK = { 0: [0.2, 1.15], 2: [1.35, 1.8], 3: [2.9, 4.1], 5: [6.1, 6.1] };
    this.portV = new Float32Array(W * H);
    for (const o of this.layers)
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const k = o.m[y * W + x];
          if (!k) continue;
          const at = (a, b) => (a < 0 || b < 0 || a >= W || b >= H ? 1 : o.m[b * W + a]),
            i = y * W + x;
          let v = DARK[o.z][k - 1];
          if (o.z < 5) {
            const near = clamp(1.25 - Math.abs(x - this.SX) / (W * 0.75));
            const thick = at(x - 1, y) && x > 0,
              deep = at(x, y + 1);
            if (!at(x + 1, y) && thick) v = lerp(v, o.z === 3 ? 6.4 : o.z ? 7 : 9.4, near);
            else if (!at(x, y - 1) && deep && (thick || at(x + 1, y))) v = lerp(v, o.z === 3 ? 5 : o.z ? 5.4 : 7, near * 0.8);
            else if (o.z === 0 && !at(x + 2, y) && thick) v = lerp(v, 4.6, near * 0.7);
          }
          if (o.z === 3) v += clamp((y - (HZ - 24 * u)) / (50 * u)) * 1.1; // brume du soir au pied de la colline
          S[i] = o.z;
          this.portV[i] = v;
        }
  }
  // Le cargo à une longueur donnée, en pixels. `turn` le resserre quand il nous tourne le dos.
  boat(len, turn) {
    const w = Math.max(3, Math.round(len * turn)),
      key = w * 1000 + Math.round(len);
    let b = this.boats.get(key);
    if (b) return b;
    const k = len / 100,
      kx = w / 100,
      pad = 2,
      bw = w + pad * 2,
      bh = Math.ceil(46 * k) + pad * 2,
      X = (x) => pad + x * kx,
      Y = (y) => bh - pad - y * k;
    const thin = Math.max(0.9, 0.9 * k);
    b = cut(bw, bh, (g) => {
      const P = (...p) => {
          g.beginPath();
          p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y)));
          g.closePath();
          g.fill();
        },
        L = (a, y1, c, y2, t = thin) => {
          g.lineWidth = t;
          g.beginPath();
          g.moveTo(X(a), Y(y1));
          g.lineTo(X(c), Y(y2));
          g.stroke();
        };
      // Coque : arrière à voûte, dunette et gaillard surélevés, étrave élancée ; dessinée sous la flottaison, la mer cache le reste.
      g.beginPath();
      g.moveTo(X(4), Y(-3));
      g.lineTo(X(1), Y(5));
      g.lineTo(X(0), Y(10.5));
      g.lineTo(X(30), Y(9.8));
      g.lineTo(X(30.5), Y(7.2));
      g.quadraticCurveTo(X(58), Y(5.4), X(83), Y(7.8));
      g.lineTo(X(84), Y(11));
      g.lineTo(X(100), Y(12.6));
      g.quadraticCurveTo(X(96), Y(6), X(94), Y(-3));
      g.fill();
      P([5, 10], [5, 16], [29, 16], [29, 9]);
      P([9, 15], [9, 21.5], [27, 21.5], [27, 15]);
      P([15, 21], [15, 26.5], [27.5, 26.5], [28.5, 21]);
      P([13, 26], [13, 27.6], [30, 27.6], [30, 26]); // château, passerelle, aileron
      P([8.6, 21], [9, 33], [14, 33], [14.4, 21]);
      P([8.2, 32], [8.2, 34], [14.8, 34], [14.8, 32]); // cheminée
      P([33, 7], [33, 10.2], [52, 9.6], [52, 6]);
      P([60, 6], [60, 9.6], [80, 10.4], [80, 7]); // panneaux de cale
      L(56, 6, 56, 38, thin * 1.1);
      L(56, 11, 37, 25);
      L(56, 11, 76, 26);
      L(56, 37, 37, 25, thin * 0.7);
      L(56, 37, 76, 26, thin * 0.7); // mât et mâts de charge
      L(22, 27, 22, 37);
      L(20, 34, 24, 34);
      L(91, 12, 91, 23);
      L(56, 37, 91, 22, thin * 0.6); // mât radar, mât avant, étai
      if (k > 0.45) {
        P([3, 13.6], [3, 14.6], [30, 14.6], [30, 13.6]);
        L(0.6, 13, 5, 13, 0.9);
        L(0.8, 10, 0.8, 15, 0.9);
        L(98.6, 12, 98.6, 16, 0.9);
        L(86, 13.6, 99, 15.2, 0.8);
      }
    });
    b.pad = pad;
    b.k = k;
    b.kx = kx;
    b.base = bh - pad;
    b.lights = [
      [17, 24],
      [20, 24],
      [24, 24],
      [9, 13],
      [14, 13],
      [19, 13],
      [24, 13],
      [13, 18.5],
      [22, 18.5],
    ].map(([x, y]) => [Math.round(X(x)), Math.round(Y(y))]);
    b.fun = [X(11.5), Y(35)];
    b.top = [Math.round(X(56)), Math.round(Y(38))];
    this.boats.set(key, b);
    return b;
  }
  // t : secondes depuis le lancement (vagues, lampes qui s'allument) ; sail : secondes depuis le départ, ou null à quai.
  draw(t, sail) {
    const { W, H, HZ, SX, SR, glow, buf, port, WLP, u } = this;
    // Le cargo : route droite à vitesse constante, en vraie perspective (taille = profondeur sous l'horizon / hauteur de l'œil).
    const p = clamp((sail ?? 0) / SAIL_SECONDS),
      q = p < 0.12 ? (p * p) / 0.24 : p - 0.06,
      far = 1 + 8 * (q / 0.94) ** 1.55,
      m0 = 1.18 * u,
      m = m0 / far; // m : pixels par mètre
    const wl = HZ + CAM * m,
      wlR = Math.round(wl),
      len = 58 * m,
      turn = lerp(1, 0.6, ease(clamp(p * 1.3))),
      x0 = 158 * u - SX,
      X = SX + (x0 / far) * (1 - (q / 0.94) * 0.86);
    const B = this.boat(Math.max(4, Math.round(len * 2) / 2), turn),
      bob = Math.sin(t * 1.15) * 0.55 * Math.min(1, (m / m0) * 1.3),
      bx = Math.round(X - B.w / 2),
      by = wlR - B.base + Math.round(bob);
    const ship = (x, y) => {
      const a = x - bx,
        b = y - by;
      return a >= 0 && b >= 0 && a < B.w && b < B.h ? B.m[b * B.w + a] : 0;
    };
    buf.set(this.skyPx); // le ciel
    // Quelques étoiles en haut, à mesure que le soir tombe.
    for (let i = 0; i < 26; i++) {
      const x = (rnd(i + 300) * W) | 0,
        y = (rnd(i + 400) ** 1.6 * HZ * 0.42) | 0;
      if (rnd(i) * 14 < t + 2 && Math.sin(t * (1 + rnd(i + 8) * 2) + i) > -0.5) buf[y * W + x] = RAMP[rnd(i + 5) > 0.7 ? 8 : 5];
    }
    // Mer : le ciel renversé, plus sombre, brisé par des vagues qui grandissent vers nous ; le chemin du soleil au milieu.
    const D = H - HZ, [N1, N2, N3] = this.rows;
    for (let y = HZ; y < H; y++) {
      const d = (y - HZ + 0.5) / D,
        sx = 1 / (2.6 + 62 * d),
        sy = 1 / (0.9 + 3.1 * d),
        my = clamp(HZ - 1 - (y - HZ) * 1.35, 0, HZ - 1) | 0,
        sw = (4 + 40 * d ** 0.8) * u + SR * 0.5,
        row = y * W,
        yy = (y - HZ) * sy,
        reach = 1.8 * sw + 9 * d * u, // plus loin du soleil, son chemin de lumière ne se voit plus
        boat = y >= wlR && (y - wlR) / 0.82 < 44 * m;
      noiseRow(N1, 0, W, t * 0.32, sx, yy * 1.6 - t * 0.55);
      noiseRow(N2, 0, W, 31 - t * 0.5, sx * 2.3, yy * 2.7 + t * 0.3);
      noiseRow(N3, Math.max(0, Math.floor(SX - reach)), Math.min(W, Math.ceil(SX + reach) + 1), 11, sx * 1.5, yy * 3.1 - t * 1.25);
      for (let x = 0; x < W; x++) {
        const w2 = N2[x], n = N1[x] * 0.6 + w2 * 0.4 - 0.5;
        let v = glow[my * W + x] * 0.56 - 0.5 - d * 0.9 + n * (1.6 + 2.6 * d);
        if (y === HZ) v = Math.max(v, glow[(HZ - 1) * W + x] * 0.62);
        const g = (x - SX + n * 18 * d * u) / sw,
          gl = g * g < 3.22 ? Math.exp(-g * g) : 0;
        if (gl > 0.04) {
          const s = N3[x] * 0.62 + w2 * 0.38;
          if (s > 0.86 - gl * 0.47 + d * 0.07) v = 8.2 + gl * 3.6 + (s - 0.5) * 2 - d * 1.6;
          else v += gl * 1.6 * (1 - d * 0.5);
        }
        // Le reflet du cargo part de sa flottaison et se défait vers le bas.
        if (boat) {
          const dy = y - wlR,
            r = dy / 0.82,
            wob = Math.round(n * (1 + dy * 0.34) * 2.4);
          if (ship(x + wob, Math.round(wlR - 1 - r)))
            v = n > 0.12 - (r / (46 * m)) * 0.3 && dy > 0 ? v : Math.min(v, lerp(1.7, 2.8, clamp(r / (20 * m))));
        }
        // Le reflet de la jetée.
        if (y >= WLP) {
          const dy = y - WLP,
            wob = Math.round(n * (1.5 + dy * 0.16) * 3),
            a = clamp(x + wob, 0, W - 1),
            b = WLP - 1 - Math.round(dy * 0.95);
          if (b >= 0 && port[b * W + a] < 3) v = Math.min(v, 0.5 + port[b * W + a] * 0.5) + clamp((n - 0.1) * 5) * 1.1;
        }
        buf[row + x] = RAMP[clamp(v + BAY[(y & 3) * 4 + (x & 3)], 0, 13) | 0];
      }
    }
    const put = (x, y, c) => {
      if (x >= 0 && y >= 0 && x < W && y < H) buf[(y | 0) * W + (x | 0)] = c;
    };
    // Le sillage : deux lignes pâles qui s'ouvrent vers nous, et l'eau repoussée à l'étrave.
    if (p > 0) {
      for (let i = 1; i < 60; i++) {
        const a = i / 60,
          f = far * (1 - a * 0.42),
          yw = HZ + (CAM * m0) / Math.max(1, f),
          xw = lerp(X - B.w * 0.42, X - B.w * 0.42 - (30 + 34 * a) * a * m * 1.6, 1);
        if (yw > WLP - 6 * u || rnd(i * 3 + ((t * 5) | 0)) < 0.28 + a * 0.55) continue;
        put(xw, wlR + (yw - wl) * 0.5, RAMP[a < 0.35 ? 7 : 6]);
        put(xw + 2, wlR + (yw - wl) * 0.5, RAMP[5]);
      }
      for (let x = bx + B.pad; x < bx + B.w - B.pad; x++) {
        const bowK = (x - bx) / B.w;
        if (rnd(x * 5 + ((t * 6) | 0)) > (bowK > 0.82 ? 0.1 : 0.62)) put(x, wlR, RAMP[bowK > 0.82 ? 9 : 5]);
      }
    }
    // Le cargo : une ombre, un trait de lumière du côté du soleil, coupé par l'eau.
    {
      const fade = clamp(1 - len / (60 * u)) * 1.7;
      for (let b = 0; b < B.h; b++)
        for (let a = 0; a < B.w; a++) {
          if (!B.m[b * B.w + a]) continue;
          const y = by + b,
            x = bx + a;
          if (y > wlR - 1 || y < 0 || x < 0 || x >= W) continue;
          const M = (i, j) => i >= 0 && j >= 0 && i < B.w && j < B.h && B.m[j * B.w + i];
          let v = 0.35 + fade;
          if (len > 16 * u) {
            const thick = M(a - 1, b) && M(a - 2, b);
            if (!M(a + 1, b) && thick) v = 9;
            else if (!M(a, b - 1) && M(a, b + 1) && (thick || M(a + 1, b))) v = 6;
          }
          buf[y * W + x] = RAMP[clamp(v + BAY[(y & 3) * 4 + (x & 3)] * 0.9, 0, 13) | 0];
        }
      if (len > 13 * u) for (const [a, b] of B.lights) if (by + b < wlR - 1) put(bx + a, by + b, LAMP[2]);
      put(bx + B.top[0], by + B.top[1], LAMP[3]);
      // Fumée mince, qui revient vers le port.
      for (let i = 0; i < 16; i++) {
        const a = (t * 0.16 + i / 16) % 1,
          r = ((1.1 + a * 5) * m) / 1.18,
          x = bx + B.fun[0] - a * 34 * m + Math.sin(a * 7 + i) * m,
          y = by + B.fun[1] - a * 13 * m - 1;
        for (let j = -Math.ceil(r); j <= r; j++)
          for (let k = -Math.ceil(r); k <= r; k++)
            if (j * j + k * k <= r * r && BAY[((y + j) & 3) * 4 + ((x + k) & 3)] > a * 1.05 - 0.1) put(x + k, y + j, RAMP[2 + ((a * 3.4) | 0)]);
      }
    }
    // Le port devant ; lampes et fenêtres s'allument l'une après l'autre.
    const { portAt, portPx } = this;
    for (let i = 0; i < portAt.length; i++) buf[portAt[i]] = portPx[i];
    for (const l of this.lit) {
      if (t < l.on) continue;
      if (port[l.y * W + l.x] !== [0, 3, 2][l.s === 0 ? 0 : l.s === 1 ? 1 : 2]) continue;
      for (let b = 0; b < l.h; b++) for (let a = 0; a < l.w; a++) put(l.x + a, l.y + b, LAMP[l.s === 1 ? 1 : b ? 2 : 3]);
    }
    const halo = (x, y, r, k) => {
      for (let b = -r; b <= r; b++)
        for (let a = -r; a <= r; a++) {
          const e = 1 - Math.hypot(a, b) / r;
          if (e <= 0 || e * k < BAY[((y + b) & 3) * 4 + ((x + a) & 3)]) continue;
          const xx = x + a,
            yy = y + b;
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const i = yy * W + xx;
          buf[i] = mixRGB(buf[i], LAMP[1], 0.42);
        }
    };
    if (t > 1.6)
      for (const [x, y] of this.posts) {
        halo(x, y, Math.round(9 * u), 0.7);
        put(x, y, LAMP[3]);
        put(x + 1, y, LAMP[3]);
        for (let i = 0; i < 26 * u; i++) {
          const yy = WLP + 3 + i;
          if (rnd(i * 7 + x + ((t * 5) | 0)) > 0.35 + i / (40 * u))
            put(x + Math.round((noise(i * 0.5, t * 1.4 + x) - 0.5) * 5), yy, LAMP[i < 9 * u ? 1 : 0]);
        }
      }
    // Le feu du phare tourne, et éblouit quand il nous regarde.
    const ph = (t * 0.16) % 1,
      look = Math.cos(ph * Math.PI * 2),
      side = Math.sin(ph * Math.PI * 2),
      [LX, LY] = this.lamp,
      f = clamp(look) ** 6;
    for (let b = -3 * u; b <= 3 * u; b++)
      for (let a = -2 * u; a <= 2 * u; a++) if (port[Math.round(LY + b) * W + Math.round(LX + a)] === 255) put(LX + a, LY + b, LAMP[f > 0.3 ? 3 : 2]);
    halo(LX, LY, Math.round((8 + 15 * f) * u), 0.55 + f * 0.4);
    const reach = Math.abs(side) * 150 * u;
    for (let i = 5 * u; i < reach; i++) {
      const h = 1 + i * 0.055,
        x = (LX + Math.sign(side) * i) | 0,
        k = (1 - i / reach) * 0.55;
      if (x < 0 || x >= W) break;
      for (let j = -h; j <= h; j++) {
        const y = (LY + j - i * 0.02) | 0;
        if (y < 0 || y >= HZ || BAY[(y & 3) * 4 + (x & 3)] > k || port[y * W + x] < 5) continue;
        const c = y * W + x;
        buf[c] = mixRGB(buf[c], LAMP[3], 0.34);
      }
    }
    // Mouettes.
    for (let i = 0; i < 6; i++) {
      const a = t * (0.11 + rnd(i) * 0.05) + i * 1.3,
        x = W * (0.42 + 0.3 * Math.sin(a * 0.7 + i)) + i * 9,
        y = HZ * (0.52 + 0.16 * Math.sin(a + i * 2)),
        w = Math.sin(t * 5.5 + i * 1.9) * (Math.sin(t * 0.7 + i) > -0.2 ? 1 : 0.2),
        s = i < 2 ? 3 : 2;
      put(x, y, RAMP[1]);
      for (let k = 1; k <= s; k++) {
        const o = Math.round(-w * k * 0.7 + (k === s ? 0.4 : 0));
        put(x - k, y + o, RAMP[1]);
        put(x + k, y + o, RAMP[1]);
      }
    }
    this.g.putImageData(this.im, 0, 0);
    if (t < 0.9) {
      this.g.globalAlpha = 1 - t / 0.9;
      this.g.fillStyle = '#120c20';
      this.g.fillRect(0, 0, W, H);
      this.g.globalAlpha = 1;
    } // le film s'éclaire
  }
}
const dist = (x, y, a, b) => Math.hypot(x + 0.5 - a, y + 0.5 - b);
const mixRGB = (a, b, k) => {
  const f = (s) => (((a >>> s) & 255) * (1 - k) + ((b >>> s) & 255) * k) & 255;
  return (255 << 24) | (f(16) << 16) | (f(8) << 8) | f(0);
};
// Une maison : murs, toit dont le côté du soleil est un peu plus clair, cheminée.
const house = (g, x, y, w, h, r, side, u, row) => {
  g.fillStyle = '#f00';
  g.fillRect(x, y - h, w, h + (row ? 1 : 6 * u));
  g.fillRect(x + w * 0.18, y - h - r - 1.6 * u, 1.3 * u, r + 1);
  g.beginPath();
  if (side) {
    g.moveTo(x - 1, y - h + 0.5);
    g.lineTo(x + w * 0.16, y - h - r);
    g.lineTo(x + w * 0.84, y - h - r);
    g.lineTo(x + w + 1, y - h + 0.5);
  } else {
    g.moveTo(x - 1, y - h + 0.5);
    g.lineTo(x + w / 2, y - h - r * 1.25);
    g.lineTo(x + w + 1, y - h + 0.5);
  }
  g.fill();
  if (row) {
    g.fillStyle = '#ff0';
    g.beginPath();
    if (side) {
      g.moveTo(x + w * 0.1, y - h + 0.5);
      g.lineTo(x + w * 0.2, y - h - r);
      g.lineTo(x + w * 0.84, y - h - r);
      g.lineTo(x + w + 1, y - h + 0.5);
    } else {
      g.moveTo(x + w * 0.5, y - h + 0.5);
      g.lineTo(x + w / 2, y - h - r * 1.25);
      g.lineTo(x + w + 1, y - h + 0.5);
    }
    g.fill();
    g.fillStyle = '#f00';
  }
};
const gable = (g, x, yb, w, h, r, u) => {
  g.beginPath();
  g.moveTo(x * u, yb);
  g.lineTo(x * u, yb - h * u);
  g.lineTo((x + w / 2) * u, yb - (h + r) * u);
  g.lineTo((x + w) * u, yb - h * u);
  g.lineTo((x + w) * u, yb);
  g.fill();
  g.fillRect((x + w / 2 - 1) * u, yb - (h + r + 3) * u, 2 * u, 4 * u);
};
const flat = (g, x, yb, w, h, u) => {
  g.fillRect(x * u, yb - h * u, w * u, h * u);
  g.fillRect((x - 1) * u, yb - (h + 0.5) * u, (w + 2) * u, 2 * u);
};
