// Le panneau de commande à droite de la carte, peint (choix du propriétaire, 2026-12-23) : une tôle d'acier brossé et sa ligne
// de rivets, sept boutons-poussoirs lumineux (verre de couleur, cadre noir, un dessin au pixel), l'interrupteur de la musique et
// les lampes autour des quatre médailles. Rien ici ne lit la partie : ui/rail.js pose ces dessins et dit lesquels sont allumés.
// On compte en points : 1 point = 2 pixels de l'écran en 2560 × 1440. Le visage du conseiller, l'interrupteur et les lampes
// sont peints au demi-point, un pixel de l'écran.
import { mix } from './advisorkit.js';
import { cutImage } from './portraits.js';

export const PANEL_W = 66;
export const KEY = { w: 46, h: 39 }; // un bouton entier
export const RING = 61; // une couronne de lampes : 53 points de métal, 4 de lumière autour
export const SWITCH = 46;
export const LAMPS = 8; // par médaille : une lampe vaut 12,5 % ; celle en cours s'allume peu à peu
const LENS = { w: 38, h: 30 };
const INK = '#1c2a33', BLACK = '#0b0e10';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const pen = (c) => { const g = c.getContext('2d'); return (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }; };
const noise = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

// ---------- La tôle ----------
const STEEL = { base: '#a9b1b5', hi: '#dfe5e7', lo: '#7d868b', dark: '#4b545a' };
const RIVET = ['#bcc4c7', '#ffffff', '#6d777c'];
function rivet(r, x, y) {
  const [mid, hi, lo] = RIVET, half = mix(mid, hi, 0.5);
  r(x + 1, y + 5, 4, 1, 'rgba(10,16,20,.45)'); r(x + 5, y + 1, 1, 4, 'rgba(10,16,20,.3)');
  r(x + 1, y, 3, 5, mid); r(x, y + 1, 5, 3, mid); r(x + 1, y + 1, 2, 2, hi); r(x + 1, y, 2, 1, half); r(x, y + 1, 1, 2, half);
  r(x + 2, y + 4, 2, 1, lo); r(x + 4, y + 2, 1, 2, lo); r(x + 3, y + 3, 1, 1, lo);
}
// L'acier brossé, peint une fois pour la plus grande hauteur vue.
let sheet = null;
function steel(h) {
  if (sheet?.height >= h) return sheet;
  sheet = canvas(PANEL_W, h + 100);
  const r = pen(sheet);
  for (let y = 0; y < sheet.height; y++) for (let x = 0; x < PANEL_W; x++) {
    const b = noise(x, y >> 5) * 0.7 + noise(x, (y + 13) >> 3) * 0.3, shine = Math.exp(-(((y % 230) - 90 - x * 0.7) ** 2) / 900);
    const col = mix(STEEL.base, b > 0.5 ? STEEL.hi : STEEL.lo, Math.abs(b - 0.5) * 0.75);
    r(x, y, 1, 1, shine > 0.12 ? mix(col, '#ffffff', Math.round(shine * 4) / 4 * 0.35) : col);
  }
  return sheet;
}
// seams : les joints de la tôle ; blanks : [x, y, w, h] des emplacements des boutons, chacun fermé d'une plaque vissée (on ne la
// voit que si le bouton n'est pas encore là : première partie, pas de conseiller) ; rounds : [x, y, d], pareil pour les médailles.
export function panel(h, { seams, blanks, rounds }) {
  const w = PANEL_W, c = canvas(w, h), r = pen(c);
  c.getContext('2d').drawImage(steel(h), 0, 0);
  r(0, 0, 1, h, INK); r(1, 0, 1, h, STEEL.hi); r(2, 0, 1, h, mix(STEEL.base, STEEL.hi, 0.45)); r(w - 1, 0, 1, h, STEEL.lo); r(0, 0, w, 1, STEEL.dark); r(1, 1, w - 1, 1, STEEL.hi);
  for (const y of seams) { r(1, y, w - 1, 1, STEEL.dark); r(1, y + 1, w - 1, 1, STEEL.hi); }
  for (let y = 8; y < h - 6; y += 13) rivet(r, 4, y);
  const screw = (x, y) => { r(x, y, 3, 3, STEEL.lo); r(x, y, 2, 2, STEEL.hi); r(x + 1, y + 1, 1, 1, STEEL.dark); };
  for (const [x, y, a, b] of blanks) {
    r(x, y, a, b, STEEL.lo); r(x, y, a, 1, STEEL.dark); r(x, y, 1, b, STEEL.dark); r(x + 1, y + b - 1, a - 1, 1, STEEL.hi); r(x + a - 1, y + 1, 1, b - 1, STEEL.hi);
    r(x + 2, y + 2, a - 4, b - 4, mix(STEEL.base, STEEL.lo, 0.25));
    for (const [i, j] of [[4, 4], [a - 7, 4], [4, b - 7], [a - 7, b - 7]]) screw(x + i, y + j);
  }
  for (const [X, Y, d] of rounds) {
    const R = d / 2;
    for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) {
      const q = Math.hypot(x + 0.5 - R, y + 0.5 - R), light = x + y < d;
      if (q < R) r(X + x, Y + y, 1, 1, q > R - 1.1 ? (light ? STEEL.dark : STEEL.hi) : q > R - 2.2 ? STEEL.lo : mix(STEEL.base, STEEL.lo, 0.25));
    }
    for (const [i, j] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) screw(X + Math.round(R + i * (R - 6)) - 1, Y + Math.round(R + j * (R - 6)) - 1);
  }
  return c;
}

// ---------- Les boutons ----------
// Un crayon au pixel ; put() peint un sujet et le cerne d'encre.
class Pen {
  constructor() { this.c = canvas(LENS.w, LENS.h); this.g = this.c.getContext('2d'); }
  r(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(x, y, w, h); return this; }
  p(c, ...pts) { for (const [x, y] of pts) this.r(x, y, 1, 1, c); return this; }
  rows(c, list) { for (const [y, a, b] of list) this.r(a, y, b - a + 1, 1, c); return this; }
  line(x0, y0, x1, y1, c, w = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let k = 0; k <= n; k++) this.r(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), w, w, c);
    return this;
  }
  put(fn) {
    const { w, h } = LENS, l = new Pen();
    fn(l);
    const d = l.g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x + 1, y) || on(x - 1, y) || on(x, y + 1) || on(x, y - 1))) this.r(x, y, 1, 1, INK);
    this.g.drawImage(l.c, 0, 0);
    return this;
  }
}
// Couleur du verre et du halo quand il s'allume (choix du propriétaire : alertes rouge, flotte bleu clair, courtier et conseil
// blancs, bureau gris, marchés vert clair, ports au coucher du soleil et halo violet).
const GLASS = { alerts: '#e2402f', fleet: '#8fcdf2', broker: '#f6f3ea', office: '#a9b0b5', markets: '#a5dc8c', ports: '#e8694f', advisor: '#f6f3ea' };
export const HALO = { alerts: '#ff5a43', fleet: '#8fd4ff', broker: '#ffffff', office: '#e4ebef', markets: '#a8f08a', ports: '#a45cff', advisor: '#ffffff' };
// Un dessin par bouton ; col : la couleur de la compagnie.
const DRAW = {
  // la cloche du bord, qui sonne
  alerts(o) {
    o.put((l) => {
      l.r(16, 3, 6, 2, '#9c6a14').r(17, 2, 4, 1, '#d9a53a').r(18, 5, 2, 1, '#9c6a14');
      const R = [[6, 16, 21], [7, 14, 23], [8, 13, 24], [9, 13, 24], [10, 12, 25], [11, 12, 25], [12, 12, 25], [13, 12, 25], [14, 12, 25], [15, 11, 26], [16, 11, 26], [17, 10, 27], [18, 9, 28], [19, 8, 29], [20, 7, 30], [21, 7, 30]];
      l.rows('#f2c14a', R);
      for (const [y, a, b] of R) {
        const w = b - a + 1, dark = Math.round(w * 0.28);
        l.r(b - dark + 1, y, dark, 1, '#bd8420').r(b - 1, y, 2, 1, '#8a5a10').r(a + 2, y, Math.max(2, Math.round(w * 0.17)), 1, '#fff0b0');
      }
      l.r(11, 15, 16, 1, '#a87217').r(7, 21, 24, 1, '#8a5a10').r(16, 22, 6, 3, '#59646a').r(17, 22, 2, 2, '#c0c7ca').r(18, 25, 2, 1, '#59646a');
    });
    for (const [s, x] of [[-1, 5], [1, 32]]) o.r(x, 10, 1, 6, '#fff3d6').p('#fff3d6', [x - s, 9], [x - s, 16]).r(x + s * 3, 8, 1, 10, '#fff3d6').p('#fff3d6', [x + s * 2, 7], [x + s * 2, 18]);
  },
  // un porte-conteneurs en mer, sa cheminée à vos couleurs
  fleet(o, col) {
    o.r(26, 3, 8, 2, '#f4fbff').r(28, 2, 4, 1, '#ffffff').r(13, 2, 5, 1, '#f4fbff').p('#6d7c86', [3, 2], [4, 3], [2, 1], [5, 3], [1, 1]);
    o.put((l) => {
      l.rows('#2b4d6e', [[19, 1, 36], [20, 1, 35], [21, 2, 34], [22, 2, 34]]).r(1, 19, 36, 1, '#5b86ae').rows('#c4362c', [[23, 3, 33], [24, 3, 32]]).r(3, 23, 31, 1, '#e8806f').r(31, 18, 6, 1, '#2b4d6e').p('#f4efe2', [32, 20], [33, 20]);
      l.r(3, 9, 8, 10, '#fbf8f1').r(9, 9, 2, 10, '#cdc7b6').r(2, 11, 10, 1, '#ffffff').r(4, 12, 5, 1, '#2b3a44').p('#2b3a44', [4, 14], [6, 14], [8, 14], [4, 16], [6, 16], [8, 16]);
      l.r(4, 4, 4, 5, col).r(4, 4, 4, 1, '#23303a').r(4, 5, 1, 4, '#ffffff66').r(7, 5, 1, 4, '#00000040');
      const boxes = ['#e08a2f', '#3f9150', '#3b78b8', '#c4362c', '#e6b23d', '#8f9aa0'];
      [[13, 3], [18, 4], [23, 3], [28, 2]].forEach(([x, n], i) => {
        for (let k = 0; k < n; k++) l.r(x, 16 - k * 3, 5, 3, boxes[(i * 2 + k * 5) % 6]).r(x, 16 - k * 3, 5, 1, '#ffffff55').r(x + 4, 16 - k * 3, 1, 3, '#00000040');
      });
    });
    o.r(0, 25, LENS.w, 5, '#3f86a8').r(0, 25, LENS.w, 1, '#f4fbfb').r(0, 27, LENS.w, 3, '#2f7397');
    for (const [x, y, w] of [[4, 27, 7], [20, 27, 9], [12, 29, 6], [31, 28, 5]]) o.r(x, y, w, 1, '#8fc7dc');
  },
  // un trois-mâts dans une bouteille de la cave d'Augustin, son prix au goulot (choix du propriétaire, 2026-12-30)
  broker(o) {
    // le mur clair, l'étagère
    o.r(0, 0, LENS.w, LENS.h, '#f6f3ea');
    for (let x = 6; x < LENS.w; x += 9) o.r(x, 0, 1, 24, '#e6dfcd').r(x + 1, 0, 1, 24, '#fffdf6');
    o.r(0, 25, LENS.w, 1, INK).r(0, 26, LENS.w, 4, '#a5673a').r(0, 26, LENS.w, 1, '#d79a62').r(0, 29, LENS.w, 1, '#6f3f20');
    for (const [x, y, w] of [[3, 27, 7], [16, 28, 9], [28, 27, 6]]) o.r(x, y, w, 1, '#8a5029');
    o.r(3, 24, 27, 1, '#cfc4a8').r(5, 23, 24, 1, '#ddd3ba');
    // les deux cales
    o.put((l) => l.rows('#8a5029', [[21, 5, 9], [22, 4, 10], [23, 4, 10], [24, 4, 10], [21, 20, 24], [22, 19, 25], [23, 19, 25], [24, 19, 25]]).r(5, 21, 5, 1, '#c98a55').r(20, 21, 5, 1, '#c98a55'));
    // le verre : corps, épaule, goulot (demi-hauteur par colonne)
    const R = [];
    for (let x = 1; x <= 32; x++) { const h = x === 1 ? 6 : x === 2 ? 8.5 : x === 3 ? 9.5 : x < 23 ? 10 : x === 23 ? 9.5 : x === 24 ? 8.5 : x === 25 ? 7 : x === 26 ? 5 : x === 27 ? 4 : x < 31 ? 2.6 : 3.4; R.push([x, Math.round(12 - h), Math.round(12 + h) - 1]); }
    o.put((l) => { for (const [x, a, b] of R) l.r(x, a, 1, b - a + 1, '#cfeaf0'); });
    for (const [x, a, b] of R) for (let y = a; y <= b; y++) o.p(y < 6 ? '#8ccbe6' : y < 11 ? '#a9daf0' : '#c9e9f5', [x, y]);
    for (const [x, a, b] of R) if (x < 27) for (let y = Math.max(a, 17); y <= b; y++) o.p(y === 17 ? (x % 6 < 4 ? '#ffffff' : '#8cc9dc') : y === 18 ? '#3f97b8' : '#2b7396', [x, y]);
    for (const [x, a, b] of R) o.p('#e9fbff', [x, b]);
    // le trois-mâts, voiles gonflées
    o.put((l) => l.rows('#8a4a26', [[14, 4, 23], [15, 5, 22], [16, 6, 21]]).r(4, 14, 20, 1, '#d9954f').r(6, 16, 16, 1, '#5e2f17').line(23, 13, 25, 12, '#5e2f17')
      .rows('#fffaf0', [[5, 11, 16], [6, 11, 17], [7, 11, 17], [9, 10, 17], [10, 10, 18], [11, 10, 18], [12, 10, 17], [7, 5, 8], [8, 5, 9], [10, 4, 8], [11, 4, 9], [12, 4, 8], [7, 19, 21], [8, 19, 22], [10, 19, 22], [11, 19, 23], [12, 19, 22]]));
    o.rows('#d9cba6', [[7, 11, 16], [12, 10, 16], [8, 5, 8], [12, 4, 7], [8, 19, 21], [12, 19, 21]]).r(13, 3, 1, 11, '#5e2f17').r(6, 6, 1, 8, '#5e2f17').r(20, 6, 1, 8, '#5e2f17');
    o.r(14, 3, 3, 1, '#c4362c').r(17, 3, 1, 1, '#c4362c');
    // reflets du verre
    o.r(4, 3, 6, 1, '#ffffff').r(18, 3, 3, 1, '#ffffff').r(2, 8, 1, 5, '#ffffff').r(24, 6, 1, 3, '#ffffff').r(28, 10, 2, 1, '#ffffff');
    // le bouchon, l'étiquette du prix
    o.put((l) => l.r(33, 10, 4, 4, '#c08a55').r(33, 10, 4, 1, '#e4b886').r(33, 13, 4, 1, '#8a5a30'));
    o.line(29, 14, 31, 17, '#8a2a22').put((l) => l.rows('#fff3c9', [[17, 30, 32], [18, 29, 33], [19, 28, 34], [20, 28, 34], [21, 28, 34], [22, 28, 34], [23, 28, 34], [24, 28, 34], [25, 28, 34]]).r(34, 19, 1, 7, '#d9c48a'));
    o.p('#8a2a22', [31, 18]).rows('#b3261e', [[20, 30, 32], [21, 30, 30], [22, 30, 32], [23, 32, 32], [24, 30, 32]]).p('#b3261e', [31, 19], [31, 25]);
  },
  // le bureau de brique, votre pavillon sur le toit
  office(o, col) {
    o.put((l) => {
      l.r(7, 11, 24, 16, '#b5593a').r(25, 11, 6, 16, '#96452a').r(7, 11, 24, 1, '#8a3f26');
      for (let y = 13; y < 27; y += 3) for (let x = 8 + (y % 2); x < 30; x += 5) l.r(x, y, 2, 1, '#cc7250');
      l.r(5, 8, 28, 3, '#f1e6cb').r(5, 8, 28, 1, '#fffaf0').r(5, 10, 28, 1, '#c9b78c');
    });
    o.r(18, 1, 1, 7, INK).put((l) => l.r(19, 2, 9, 4, col).r(19, 2, 9, 1, '#ffffff66'));
    for (const [x, y, on] of [[9, 12, 1], [15, 12, 0], [20, 12, 1], [26, 12, 1], [9, 20, 0], [26, 20, 1]]) o.r(x, y, 4, 5, INK).r(x + 1, y + 1, 2, 3, on ? '#ffd982' : '#7fb0d2').r(x, y + 5, 4, 1, '#f1e6cb');
    o.r(14, 18, 10, 9, INK).r(15, 19, 8, 8, '#f1e6cb').r(16, 20, 6, 7, '#2b4d6e').r(16, 20, 3, 7, '#4a78a4').r(19, 20, 1, 7, INK).p('#f6d679', [18, 24], [20, 24]).r(4, 27, 30, 1, INK);
  },
  // le tableau des cours : des barres, une flèche qui monte
  markets(o) {
    o.r(4, 3, 1, 24, INK).r(4, 26, 31, 1, INK);
    for (const y of [8, 14, 20]) o.r(5, y, 29, 1, '#8cc574');
    o.put((l) => { for (const [x, y, c] of [[7, 19, '#3f9150'], [12, 16, '#3f9150'], [17, 18, '#d0392d'], [22, 13, '#3f9150'], [27, 10, '#3f9150']]) l.r(x, y, 4, 26 - y, c).r(x, y, 1, 26 - y, '#ffffff66').r(x + 3, y, 1, 26 - y, '#00000040'); });
    const P = [[6, 14], [12, 10], [17, 12], [23, 7], [28, 4]];
    for (const [d, w, c] of [[1, 4, INK], [0, 2, '#ffffff']]) for (let i = 1; i < P.length; i++) o.line(P[i - 1][0] - d, P[i - 1][1] - d, P[i][0] - d, P[i][1] - d, c, w);
    o.put((l) => l.rows('#ffffff', [[2, 26, 33], [3, 27, 33], [4, 28, 33], [5, 29, 33], [6, 30, 33], [7, 31, 33], [8, 32, 33]]));
  },
  // le port au coucher du soleil : le portique et sa boîte devant le disque
  ports(o) {
    const D = '#24143a';
    [[0, '#4a2a6e'], [4, '#7d3a78'], [8, '#b94a6c'], [12, '#e8694f'], [16, '#f79a4c'], [19, '#ffc863']].forEach(([y, c], i) => { o.r(0, y, LENS.w, 24, c); if (i) for (let x = y % 2; x < LENS.w; x += 2) o.p(c, [x, y - 1]); });
    o.rows('#fff0b4', [[13, 9, 14], [14, 7, 16], [15, 6, 17], [16, 5, 18], [17, 5, 18], [18, 5, 18], [19, 4, 19], [20, 4, 19], [21, 4, 19]]);
    o.r(16, 9, 18, 2, D).r(18, 11, 2, 11, D).r(27, 11, 2, 11, D).r(18, 15, 11, 1, D).r(22, 3, 2, 6, D).line(23, 3, 35, 9, D).line(23, 3, 15, 9, D).r(20, 11, 4, 3, D).p('#ffe08a', [21, 12], [22, 12]).r(32, 11, 1, 4, D).r(29, 15, 7, 4, D).r(30, 16, 5, 2, '#4ea35f');
    o.r(0, 15, 3, 7, D).p('#ffe08a', [1, 17], [1, 19]).r(0, 22, LENS.w, 2, D).r(0, 24, LENS.w, 6, '#6a3a6c').r(0, 27, LENS.w, 3, '#4a2a56');
    for (const [x, y, w, c] of [[4, 24, 16, '#ffc863'], [6, 26, 11, '#f79a4c'], [8, 28, 7, '#ffc863'], [24, 25, 9, '#b9647a'], [22, 28, 6, '#8a4a72']]) o.r(x, y, w, 1, c);
  },
};
function face(id) { const c = canvas(80, 80); c.getContext('2d').putImageData(cutImage(id), 0, 0); return c; }

// Un bouton. down : enfoncé ; lit : allumé de l'intérieur ; color : la compagnie ; advisor : qui conseille.
export function key(k, { down, lit, color, advisor }) {
  const { w, h } = KEY, lw = LENS.w, lh = LENS.h, c = canvas(w * 2, h * 2), g = c.getContext('2d'), glass = GLASS[k];
  const r = (x, y, a, b, col) => { g.fillStyle = col; g.fillRect(x * 2, y * 2, a * 2, b * 2); };
  g.imageSmoothingEnabled = false;
  // le cadre noir
  r(1, 0, w - 2, h, '#15191c'); r(0, 1, w, h - 2, '#15191c'); r(1, 1, w - 2, 1, '#59636a'); r(1, 1, 1, h - 3, '#434c52'); r(2, h - 2, w - 3, 1, '#2a3035'); r(w - 2, 2, 1, h - 4, '#2a3035'); r(3, 3, w - 6, h - 6, BLACK);
  // le verre dépasse du cadre ; enfoncé, il y rentre
  const x0 = 4, y0 = down ? 5 : 3;
  if (!down) [0.3, 0.5, 0.66].forEach((q, i) => r(x0, y0 + lh + i, lw, 1, mix(glass, '#101418', q)));
  r(x0, y0, lw, lh, lit ? mix(glass, '#ffffff', 0.12) : glass);
  if (lit) {
    const hot = mix(glass, '#ffffff', 0.78), warm = mix(glass, '#ffffff', 0.45);
    for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { const d = ((x - 18.5) / 19) ** 2 + ((y - 14) / 16) ** 2 + ((x + y) & 1) * 0.08; if (d < 0.95) r(x0 + x, y0 + y, 1, 1, d < 0.45 ? hot : warm); }
  }
  if (k === 'advisor') g.drawImage(face(advisor), 2, 0, lw * 2, lh * 2, x0 * 2, y0 * 2, lw * 2, lh * 2);
  else { const o = new Pen(); DRAW[k](o, color); g.drawImage(o.c, x0 * 2, y0 * 2, lw * 2, lh * 2); }
  if (lit) { g.globalCompositeOperation = 'soft-light'; r(x0, y0, lw, lh, 'rgba(255,250,225,.38)'); g.globalCompositeOperation = 'source-over'; } else r(x0, y0, lw, lh, 'rgba(16,22,28,.035)');
  g.globalAlpha = lit ? 0.85 : 0.6; r(x0, y0, lw, 1, '#ffffff'); r(x0, y0, 1, lh, '#ffffff');
  g.globalAlpha = 0.3; r(x0 + lw - 1, y0 + 1, 1, lh - 1, '#101418'); r(x0 + 1, y0 + lh - 1, lw - 1, 1, '#101418'); g.globalAlpha = 1;
  return c;
}

// ---------- Les lampes ----------
// Une petite lampe bombée dans son collier de chrome, au pixel de l'écran. v : 0 éteinte, 1 allumée.
function lamp(g, cx, cy, q, v, [on, hot, off]) {
  const r = (x, y, col) => { g.fillStyle = col; g.fillRect(cx + x, cy + y, 1, 1); }, M = Math.ceil(q) + 1;
  for (let y = -M; y <= M; y++) for (let x = -M; x <= M; x++) {
    const d = Math.hypot(x, y), light = (-x - y) / (d || 1), k = d / (q - 2.6);
    if (d > q + 0.4) continue;
    if (d > q - 0.6) { r(x, y, BLACK); continue; }
    if (d > q - 2.6) { r(x, y, light > 0.7 ? '#ffffff' : light > -0.2 ? '#c6ced2' : light > -0.9 ? '#87939a' : '#5f6b72'); continue; }
    const dark = mix(mix(off, '#050607', 0.35), mix(off, '#ffffff', 0.18), Math.max(0, (x + y) / (2 * q)));
    const lit = k > 0.82 ? mix(on, '#101418', 0.22) : k > 0.5 ? on : mix(on, hot, Math.min(1, (1 - k) * 1.9));
    let col = mix(dark, lit, Math.min(1, v * 1.15));
    if (Math.hypot(x + q * 0.27, (y + q * 0.3) * 1.25) < q * 0.17) col = mix(col, '#ffffff', 0.9);
    else if (light < -0.75 && k > 0.55 && k < 0.8) col = mix(col, '#ffffff', 0.28);
    r(x, y, col);
  }
}
function halo(g, x, y, q, v, glow) {
  const e = q + 10, G = g.createRadialGradient(x, y, q - 1, x, y, e);
  for (const [at, a] of [[0, 'd0'], [0.45, '55'], [1, '00']]) G.addColorStop(at, glow + a);
  g.globalAlpha = 0.35 + 0.65 * v; g.fillStyle = G; g.beginPath(); g.arc(x, y, e, 0, 7); g.fill(); g.globalAlpha = 1;
}
// Allumée, cœur, éteinte, halo : la couleur de chaque victoire.
const BULB = {
  domination: ['#ff3b28', '#ffe3d6', '#4e1712', '#ff5a40'], reputation: ['#ffe07a', '#ffffff', '#6b5f45', '#ffe08a'],
  legend: ['#3b8cff', '#e4f1ff', '#152c57', '#5aa2ff'], shadow: ['#a45cff', '#f3e6ff', '#33195a', '#b07bff'],
};
// La couronne d'une médaille ; p : la progression, de 0 à 1.
export function lamps(kind, p) {
  const n = RING * 2, c = canvas(n, n), g = c.getContext('2d'), C = 61, R = 44, q = 9.6;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x - C, Y = y - C, d = Math.hypot(X, Y), light = (-X - Y) / (d || 1);
    if (d > 53.5) continue;
    g.fillStyle = d < 35 ? '#b9c2c6' : d < 36.5 ? (light > 0 ? RIVET[2] : '#ffffff') : d < 38 ? BLACK
      : d < 49 ? mix(mix('#171c20', '#333d44', Math.sin((d - 38) / 11 * Math.PI)), light > 0 ? BLACK : '#55626a', Math.abs(light) * 0.22)
      : d < 50 ? BLACK : d < 52.5 ? (light > 0.75 ? '#ffffff' : light < -0.75 ? RIVET[2] : '#b4bdc1') : INK;
    g.fillRect(x, y, 1, 1);
  }
  const all = Array.from({ length: LAMPS }, (_, i) => { const a = (i + 0.5) / LAMPS * Math.PI * 2; return [Math.round(C + Math.sin(a) * R), Math.round(C - Math.cos(a) * R), Math.max(0, Math.min(1, p * LAMPS - i))]; });
  for (const [x, y, v] of all) if (v > 0) halo(g, x, y, q, v, BULB[kind][3]);
  for (const [x, y, v] of all) lamp(g, x, y, q, v, BULB[kind]);
  return c;
}

// ---------- L'interrupteur de la musique ----------
const NOTE = ['.........######', '......#########', '.....##########', '.....#######..#', '.....####.....#', '.....#........#', '.....#........#', '.....#........#', '.....#.....####', '.....#....#####', '..####....#####', '.#####.....###.', '.#####.........', '..###..........'];
const CHROME = ['#4b555b', '#6f7a81', '#97a2a8', '#bcc5c9', '#dfe5e7', '#ffffff'];
const chrome = (v) => { const i = Math.max(0, Math.min(4.999, v * 5)), k = Math.floor(i); return mix(CHROME[k], CHROME[k + 1], Math.round((i % 1) * 3) / 3); };
// on : la musique joue ; t : la position du levier, 1 en haut, 0 en bas (entre les deux, il bascule vers nous).
export function musicSwitch(on, t = on ? 1 : 0) {
  const n = SWITCH * 2, c = canvas(n, n), g = c.getContext('2d'), r = pen(c), dot = (x, y, col) => r(x, y, 1, 1, col);
  // la plaque d'émail noir, ses quatre vis
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = Math.min(x, n - 1 - x), Y = Math.min(y, n - 1 - y), corner = X < 6 && Y < 6, e = corner ? 6 - Math.hypot(6 - X, 6 - Y) : Math.min(X, Y), light = x + y < n;
    if (e < -0.3) continue;
    dot(x, y, e < 1.2 ? BLACK : e < 2.4 ? (light ? '#6b767d' : '#0f1315') : e < 3.4 ? (light ? '#475158' : '#171c1f') : mix('#2f383e', '#1b2125', y / n));
  }
  for (const [X, Y, a] of [[8, 8, 0.6], [n - 9, 8, -0.4], [8, n - 9, -0.9], [n - 9, n - 9, 0.2]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
    const d = Math.hypot(x, y);
    if (d < 4.2) dot(X + x, Y + y, d > 3.4 ? BLACK : Math.abs(x * Math.sin(a) - y * Math.cos(a)) < 0.7 ? '#2a3136' : x + y < -2 ? '#eef2f3' : x + y > 2 ? '#7d888e' : '#b4bdc1');
  }
  // la note, éclairée quand la musique joue, et son témoin vert
  const note = (dx, dy, h, col, edge) => NOTE.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#' && !(edge && NOTE[j - 1]?.[i] === '#')) r(9 + i * 2 + dx, 20 + j * 2 + dy, 2, h, col); }));
  note(1, 1, 2, BLACK); note(0, 0, 2, on ? '#fff3cf' : '#7f8a90'); note(0, 0, 1, on ? '#ffffff' : '#a3adb2', true);
  if (on) halo(g, 22, 66, 9, 0.6, '#7dff6a');
  lamp(g, 22, 66, 9, on ? 1 : 0, ['#56dd45', '#f2ffe6', '#1c331b']);
  // la rondelle crantée, l'écrou, le filetage
  const CX = 63, CY = 46;
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(CX + 2, CY + 3, 23, 0, 7); g.fill();
  for (let y = -23; y <= 23; y++) for (let x = -23; x <= 23; x++) {
    const d = Math.hypot(x, y), a = Math.atan2(y, x), light = (-x * 0.6 - y) / (d || 1);
    if (d > 22.4) continue;
    const hex = Math.max(...[0, 1, 2].map((i) => Math.abs(x * Math.cos(i * Math.PI / 3) + y * Math.sin(i * Math.PI / 3))));
    let col = '#14191c';
    if (d > 21.4) col = BLACK;
    else if (hex > 17.6) col = hex < 18.6 ? BLACK : chrome(0.42 + light * 0.34 + (Math.round(a * 14) % 2 ? 0.05 : 0));
    else if (hex > 15.8) col = chrome(0.62 + light * 0.4);
    else if (d > 14.4) col = chrome([0.6, 0.78, 0.9, 0.62, 0.34, 0.26, 0.6][Math.round((a + Math.PI) / (Math.PI / 3))]);
    else if (d > 13.4) col = '#2a3136';
    else if (d > 8.6) col = chrome(0.5 + (Math.floor(d) % 2 ? 0.18 : -0.12) - light * 0.3);
    else if (d > 7.6) col = BLACK;
    dot(CX + x, CY + y, col);
  }
  // le levier, plus large au bout ; vu de face au milieu de sa course, il raccourcit
  const s = 1 - 2 * t, len = Math.max(1, Math.round(33 * Math.sqrt(Math.abs(s)))), dir = s < 0 ? -1 : 1, R0 = 5.4, R1 = 8.4 + (1 - Math.abs(s)) * 1.5;
  g.fillStyle = 'rgba(0,0,0,.4)';
  for (let k = 0; k <= len; k++) { g.beginPath(); g.arc(CX + 4 + 2 * k / len, CY + dir * k + 5, R0 + (R1 - R0) * k / len, 0, 7); g.fill(); }
  for (let y = -46; y <= 46; y++) for (let x = -11; x <= 11; x++) {
    const k = Math.max(0, Math.min(len, y * dir)), R = R0 + (R1 - R0) * k / len, d = Math.hypot(x, y - dir * k) - R, v = x / R;
    if (d > 0.4) continue;
    let q = v < -0.72 ? 0.42 : v < -0.45 ? 0.8 : v < -0.12 ? 1 : v < 0.18 ? 0.74 : v < 0.5 ? 0.5 : v < 0.78 ? 0.3 : 0.46; // les reflets du chrome
    if (k >= len - 0.5) q -= (y - dir * len) / R1 * (dir > 0 ? 0.35 : 0.18);
    if (k < 5) q -= 0.22;
    if (len < 10) q = 0.55 - (x + y) / 26;
    dot(CX + x, CY + y, d > -0.8 ? BLACK : chrome(q));
  }
  const tip = CY + dir * len;
  r(CX - 5, tip - 4, 3, 2, '#ffffff'); r(CX - 6, tip - 2, 1, 2, '#ffffff');
  return c;
}
