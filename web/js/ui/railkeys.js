// Les sept touches du panneau de commande (choix du propriétaire, 2027-01-02 : « white keys ») : la touche blanche en relief des
// boutons de vitesse, un dessin à l'encre noire et une seule petite partie en couleur, celle de sa lumière (« only one part on the
// button is with a bit of color from the light of the button, the rest is drawn in black »). Enfoncée, elle devient bleu marine et
// s'éclaire. Rien ici ne lit la partie : ui/rail.js pose ces dessins et dit lesquels sont allumés.
// On compte en points, comme ui/railart.js : 1 point = 2 pixels de l'écran en 2560 × 1440. La maison de la compagnie
// (ui/railoffice.js) et le visage du conseiller sont peints au demi-point.
import { mix } from './advisorkit.js';
import { cutImage } from './portraits.js';
import { OFFICE_ART, drawOffice } from './railoffice.js';
import { canvas } from './railart.js';

export const KEY = { w: 46, h: 39 }; // une touche entière
const ART = { w: 38, h: 30 };        // la place du dessin
// La lumière d'une touche enfoncée, et son halo sur la tôle.
const LIGHT = { alerts: '#ff6a55', fleet: '#7cc8ff', broker: '#ffe9b8', office: '#ffd58a', markets: '#9be87c', ports: '#a45cff', advisor: '#d8ecff' };
export const HALO = { alerts: '#ff5a43', fleet: '#8fd4ff', broker: '#ffffff', office: '#e4ebef', markets: '#a8f08a', ports: '#a45cff', advisor: '#ffffff' };
// La petite partie en couleur : battant de la cloche, cheminée, étiquette du prix, flèche, conteneur, bulle du conseiller. Le Bureau a la couleur de la compagnie.
const SPOT = { alerts: '#d02a1c', fleet: '#2b8fd8', broker: '#ecc04a', markets: '#2f9e4f', ports: '#8b46e0', advisor: '#4aa3da' };
// Les encres : le trait, trois gris, le blanc, puis le trait posé à même la touche. Le jour sur la touche blanche, la nuit (mode sombre) ou allumée sur la touche bleu marine.
const DAY = ['#1c2a33', '#4a5861', '#919ca1', '#cfd5d6', '#ffffff', '#1c2a33'], NIGHT = ['#0b1826', '#39536d', '#7d93a8', '#c3cfd9', '#f3f0e6', '#f3f0e6'];
const glowing = (L) => ['#0b1826', mix('#16304a', L, 0.35), mix('#1e3a55', L, 0.8), mix(L, '#ffffff', 0.55), '#ffffff', '#ffffff'];
const FACE = { day: ['#fffdf6', '#efe7d3', '#b3a78c', '#ffffff'], night: ['#2a4461', '#1f344b', '#0f1d2d', 'rgba(255, 255, 255, 0.14)'], lit: ['#1a334b', '#2d5479', '#10253a', 'rgba(255, 255, 255, 0.35)'] }; // haut, bas, tranche, filet de lumière

// Un crayon au pixel ; put() peint un sujet et le cerne d'encre.
class Pen {
  constructor(ink) { this.ink = ink; this.c = canvas(ART.w, ART.h); this.g = this.c.getContext('2d'); }
  r(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(x, y, w, h); return this; }
  p(c, ...pts) { for (const [x, y] of pts) this.r(x, y, 1, 1, c); return this; }
  rows(c, list) { for (const [y, a, b] of list) this.r(a, y, b - a + 1, 1, c); return this; }
  line(x0, y0, x1, y1, c, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let k = 0; k <= n; k++) this.r(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), w, w, c);
    return this;
  }
  put(fn) {
    const { w, h } = ART, l = new Pen(this.ink);
    fn(l);
    const d = l.g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1))) this.r(x, y, 1, 1, this.ink);
    this.g.drawImage(l.c, 0, 0);
    return this;
  }
}

// Un dessin par touche ; les encres [I, D, M, L, W, S] ; a : la couleur ; ring : la cloche sonne.
const DRAW = {
  // la cloche du bord : son battant, et ce qu'on entend quand une alerte attend
  alerts(o, [I, D, M, L, W], a, ring) {
    o.put((l) => {
      l.r(16, 3, 6, 2, D).r(17, 2, 4, 1, M);
      const R = [[5, 17, 20], [6, 16, 21], [7, 14, 23], [8, 13, 24], [9, 13, 24], [10, 12, 25], [11, 12, 25], [12, 12, 25], [13, 12, 25], [14, 12, 25], [15, 11, 26], [16, 11, 26], [17, 10, 27], [18, 9, 28], [19, 8, 29], [20, 7, 30], [21, 7, 30]];
      l.rows(W, R);
      for (const [y, x0, x1] of R.slice(1)) { const w = x1 - x0 + 1, dark = Math.round(w * 0.26); l.r(x1 - dark + 1, y, dark, 1, L).r(x1 - 1, y, 2, 1, M); }
      l.r(11, 15, 16, 1, I).r(7, 21, 24, 1, D);
    });
    o.put((l) => l.r(16, 23, 6, 2, a).r(17, 25, 4, 1, a)).r(17, 23, 2, 1, mix(a, '#ffffff', 0.5));
    if (ring) for (const [s, x] of [[-1, 5], [1, 32]]) o.r(x, 10, 1, 6, a).p(a, [x - s, 9], [x - s, 16]).r(x + s * 3, 8, 1, 10, a).p(a, [x + s * 2, 7], [x + s * 2, 18]);
  },
  // un porte-conteneurs en mer, sa cheminée
  fleet(o, [I, D, M, L, W], a) {
    o.put((l) => {
      l.rows(I, [[20, 1, 36], [21, 1, 35], [22, 2, 34], [23, 2, 34]]).r(2, 21, 33, 1, D).rows(L, [[24, 3, 33]]).r(31, 19, 6, 1, I).p(W, [32, 21], [33, 21]);
      l.r(3, 10, 8, 10, W).r(9, 10, 2, 10, L).r(2, 12, 10, 1, W).r(4, 13, 5, 1, I).p(I, [4, 15], [6, 15], [8, 15], [4, 17], [6, 17], [8, 17]);
      [[13, 3], [18, 4], [23, 3], [28, 2]].forEach(([x, n], i) => { for (let k = 0; k < n; k++) l.r(x, 17 - k * 3, 5, 3, [W, M, L, W, D][(i * 2 + k * 3) % 5]).r(x + 4, 17 - k * 3, 1, 3, I).r(x, 17 - k * 3, 5, 1, I); });
    });
    o.put((l) => l.r(4, 4, 4, 5, a).r(4, 4, 1, 5, mix(a, '#ffffff', 0.45)));
    for (const [x, y, w] of [[0, 27, 9], [13, 27, 15], [32, 27, 6], [6, 29, 8], [20, 29, 9]]) o.r(x, y, w, 1, M);
  },
  // un trois-mâts dans une bouteille de la cave d'Augustin, son prix au goulot (choix du propriétaire, 2026-12-30)
  broker(o, [I, D, M, L, W], a) {
    o.r(1, 25, 28, 2, I);
    o.put((l) => l.rows(D, [[21, 5, 9], [22, 4, 10], [23, 4, 10], [24, 4, 10], [21, 20, 24], [22, 19, 25], [23, 19, 25], [24, 19, 25]]));
    // le verre : corps, épaule, goulot (demi-hauteur par colonne)
    const R = [];
    for (let x = 1; x <= 32; x++) { const h = x === 1 ? 6 : x === 2 ? 8.5 : x === 3 ? 9.5 : x < 23 ? 10 : x === 23 ? 9.5 : x === 24 ? 8.5 : x === 25 ? 7 : x === 26 ? 5 : x === 27 ? 4 : x < 31 ? 2.6 : 3.4; R.push([x, Math.round(12 - h), Math.round(12 + h) - 1]); }
    o.put((l) => { for (const [x, y0, y1] of R) l.r(x, y0, 1, y1 - y0 + 1, W); });
    for (const [x, y0, y1] of R) { if (x < 27) for (let y = Math.max(y0, 17); y <= y1; y++) o.p(y === 17 ? (x % 6 < 4 ? M : W) : y === 18 ? L : M, [x, y]); o.p(L, [x, y1], [x, y0]); }
    o.put((l) => l.rows(I, [[14, 4, 23], [15, 5, 22], [16, 6, 21]]).r(5, 14, 18, 1, D).line(23, 13, 25, 12, I)
      .rows(W, [[5, 11, 16], [6, 11, 17], [7, 11, 17], [9, 10, 17], [10, 10, 18], [11, 10, 18], [12, 10, 17], [7, 5, 8], [8, 5, 9], [10, 4, 8], [11, 4, 9], [12, 4, 8], [7, 19, 21], [8, 19, 22], [10, 19, 22], [11, 19, 23], [12, 19, 22]]));
    o.r(13, 3, 1, 11, I).r(6, 6, 1, 8, I).r(20, 6, 1, 8, I).r(14, 3, 3, 1, I);
    // le bouchon, l'étiquette du prix
    o.put((l) => l.r(33, 10, 4, 4, M).r(33, 10, 4, 1, L));
    o.line(29, 14, 31, 17, I).put((l) => l.rows(a, [[17, 30, 32], [18, 29, 33], [19, 28, 34], [20, 28, 34], [21, 28, 34], [22, 28, 34], [23, 28, 34], [24, 28, 34], [25, 28, 34]]).r(28, 19, 1, 7, mix(a, '#ffffff', 0.5)));
    o.p(I, [31, 18]).rows(I, [[20, 30, 32], [21, 30, 30], [22, 30, 32], [23, 32, 32], [24, 30, 32]]).p(I, [31, 19], [31, 25]);
  },
  // le tableau des cours : des barres, une petite flèche qui monte
  markets(o, [, D, M, L, W, S], a) {
    o.r(4, 4, 1, 23, S).r(4, 26, 31, 1, S);
    for (const y of [8, 14, 20]) o.p(S, [3, y]);
    o.put((l) => { for (const [x, y, c] of [[7, 21, W], [12, 18, L], [17, 20, W], [22, 16, M], [27, 13, D]]) l.r(x, y, 4, 26 - y, c); });
    o.line(13, 13, 17, 10, a, 2).line(17, 10, 20, 12, a, 2).line(20, 12, 26, 6, a, 2).rows(a, [[4, 24, 29], [5, 25, 29], [6, 26, 29], [7, 27, 29], [8, 28, 29], [9, 29, 29]]);
  },
  // le port au soleil couchant : le portique et son conteneur devant le disque
  ports(o, [, , M, L, , S], a) {
    for (let y = -11; y < 1; y++) { const w = Math.round(Math.sqrt(121 - y * y)); if (y % 3 !== 0 || y < -8) o.r(12 - w, 21 + y, 2 * w, 1, L); }
    o.r(13, 9, 21, 2, S).r(16, 11, 2, 11, S).r(27, 11, 2, 11, S).r(16, 15, 12, 1, S).r(21, 3, 2, 6, S).line(22, 3, 35, 9, S).line(22, 3, 12, 9, S).r(20, 11, 4, 3, S).r(32, 11, 1, 4, S);
    o.put((l) => l.r(29, 15, 8, 4, a).r(29, 15, 8, 1, mix(a, '#ffffff', 0.5)).r(31, 16, 1, 3, mix(a, '#000000', 0.35)).r(34, 16, 1, 3, mix(a, '#000000', 0.35)));
    o.r(0, 22, ART.w, 2, S);
    for (const [x, y, w, c] of [[2, 25, 21, M], [5, 27, 15, M], [26, 26, 9, L], [9, 29, 7, L]]) o.r(x, y, w, 1, c);
  },
};
const lum = (r, g, b) => (r * 0.3 + g * 0.59 + b * 0.11) / 255, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const inkOf = (v, inks, cuts) => inks[cuts.findIndex((c) => v < c)] ?? inks[4];
// La maison à l'encre ; son pavillon, son enseigne ou sa porte à la couleur de la compagnie.
function office(tier, color, inks) {
  const c = canvas(OFFICE_ART.w, OFFICE_ART.h), g = c.getContext('2d'), seen = new Map();
  drawOffice(g, tier, color, (col) => seen.get(col) ?? seen.set(col, inkOf(lum(...rgb(col)), inks, [0.15, 0.46, 0.56, 0.66])).get(col));
  return c;
}
// Le visage à l'encre, clair ou foncé comme le sien : les gris se comptent d'après son teint.
function face(id, inks) {
  const img = cutImage(id), d = img.data, tones = inks.slice(0, 5).map(rgb), c = canvas(80, 80), all = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) all.push(lum(d[i], d[i + 1], d[i + 2]));
  const skin = Math.min(1, Math.max(0.55, all.sort((a, b) => a - b)[Math.floor(all.length * 0.72)] / 0.6)), cuts = [0.17, 0.4, 0.62, 0.83].map((v) => v * skin);
  for (let i = 0; i < d.length; i += 4) [d[i], d[i + 1], d[i + 2]] = inkOf(lum(d[i], d[i + 1], d[i + 2]), tones, cuts);
  c.getContext('2d').putImageData(img, 0, 0);
  return c;
}
// La bulle du conseiller : il a quelque chose à dire.
const bubble = (o, [, , , , W], a) => o.put((l) => l.r(28, 1, 9, 5, a).r(30, 6, 2, 1, a).r(30, 7, 1, 1, a)).p(W, [30, 3], [32, 3], [34, 3]);

// Une touche. down : enfoncée ; lit : sa page est ouverte ; ring : une alerte attend ; dark : mode sombre ; color : la compagnie ;
// advisor : qui conseille ; office : le niveau du bureau, de 0 à 4.
export function key(k, { down, lit, ring, dark, color, advisor, office: tier }) {
  const W = KEY.w * 2, H = KEY.h * 2, c = canvas(W, H), g = c.getContext('2d'), [top, low, rim, edge] = FACE[lit ? 'lit' : dark ? 'night' : 'day'];
  const y = down ? 4 : 0, h = H - 7, L = LIGHT[k], inks = lit ? glowing(L) : dark ? NIGHT : DAY, spot = lit || dark ? mix(SPOT[k] || color, '#ffffff', 0.22) : SPOT[k] || color;
  const box = (x, y0, w, t, r, fill) => { g.beginPath(); g.roundRect(x, y0, w, t, r); g.fillStyle = fill; g.fill(); };
  const fade = (G, ...stops) => { stops.forEach(([at, col]) => G.addColorStop(at, col)); return G; };
  g.imageSmoothingEnabled = false;
  box(0, y, W, H - y, 10, rim); // la tranche, puis le dessus
  box(1.5, y + 1.5, W - 3, h - 1.5, 9, fade(g.createLinearGradient(0, y, 0, y + h), [0, top], [1, low]));
  g.save(); g.clip();
  if (lit) { g.fillStyle = fade(g.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, 54), [0, `${L}d0`], [0.45, `${L}6c`], [1, `${L}00`]); g.fillRect(0, 0, W, H); }
  if (down) { g.fillStyle = fade(g.createLinearGradient(0, y, 0, y + 9), [0, 'rgba(0, 0, 0, 0.45)'], [1, 'rgba(0, 0, 0, 0)']); g.fillRect(0, y, W, 9); } else { g.fillStyle = edge; g.fillRect(0, 1.5, W, 1.5); }
  const x0 = 8, y0 = y + 7;
  if (k === 'office') g.drawImage(office(tier, color, inks), x0, y0);
  else {
    const o = new Pen(inks[0]);
    const advice = k === 'advisor';
    if (advice) { g.drawImage(face(advisor, inks), 2, 0, ART.w * 2, ART.h * 2, x0, y0, ART.w * 2, ART.h * 2); bubble(o, inks, spot); } else DRAW[k](o, inks, spot, ring);
    g.drawImage(o.c, x0 + (advice ? 4 : 0), y0 - (advice ? 4 : 0), ART.w * 2, ART.h * 2); // la bulle dépasse du visage
  }
  g.restore();
  return c;
}
