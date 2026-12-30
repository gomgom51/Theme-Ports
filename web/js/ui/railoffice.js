// Le bouton Bureau du panneau de commande (ui/railart.js) : la maison de la compagnie, au crépuscule, fenêtres allumées. Elle
// grandit avec le niveau du bureau : cagibi, bureau sur le port, siège de brique, bureau à l'horloge, tour de verre (choix du
// propriétaire, 2026-12-30 : « representing the building is a good idea »). Peinte au demi-point, un pixel de l'écran en
// 2560 × 1440 ; la porte, le pavillon ou l'enseigne sont à la couleur de la compagnie. Rien ici ne lit la partie.
import { mix } from './advisorkit.js';
import { BAYER } from './pixel.js';

export const OFFICE_ART = { w: 76, h: 60 }; // le verre du bouton, en demi-points
const { w: W, h: H } = OFFICE_ART;
const INK = '#141d2b', FAR = '#4b5f78', FAR_TOP = '#63778e', SPARK = '#f4cf8e', GLOW = ['#ffe9a8', '#ffd06a', '#f0a848'], SHINE = '#f0b860';
const DUSK = ['#22314d', '#33496b', '#58708c', '#93a3ad', '#d9cdb0', SPARK];

export const noise = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
const light = (c, k) => mix(c, '#ffffff', k), dark = (c, k) => mix(c, '#000000', k);

// ---------- Le décor ----------
// Le ciel, tramé du haut vers l'horizon (y1).
function sky(r, y1) {
  for (let y = 0; y < y1; y++) for (let x = 0; x < W; x++) {
    const f = y / y1 * (DUSK.length - 1), i = Math.min(DUSK.length - 2, Math.floor(f));
    r(x, y, 1, 1, DUSK[f - i > (BAYER[(y % 4) * 4 + x % 4] + 0.5) / 16 ? i + 1 : i]);
  }
}
const town = (r, blocks, h, top = FAR_TOP) => { for (const [x, y, w] of blocks) { r(x, y, w, h, FAR); r(x, y, w, 1, top); } };
const dashes = (r, list, col) => { for (const [x, y, w] of list) r(x, y, w, 1, col); };
const smoke = (r, list) => dashes(r, list, '#a9b6bf');
function quay(r, y) {
  r(0, y, W, 1, INK); r(0, y + 1, W, 2, '#8b93a0'); r(0, y + 3, W, 1, INK); r(0, y + 4, W, H, '#2c4a66');
  dashes(r, [[3, y + 5, 8], [22, y + 6, 6], [60, y + 5, 10], [47, y + 7, 7]], '#55809c');
}
// Le pavillon de la compagnie, qui ondule en haut de sa hampe.
function flag(r, x, y, col, w, h, pole) {
  r(x, y, 1, pole, INK); r(x - 1, y - 1, 3, 1, '#f2c14a');
  for (let i = 0; i < w; i++) {
    const dy = Math.round(Math.sin(i / 2.2) * 0.9), s = Math.cos(i / 2.2);
    r(x + 1 + i, y + dy, 1, h + 1, INK);
    r(x + 1 + i, y + 1 + dy, 1, h - 1, s > 0.4 ? light(col, 0.35) : s < -0.4 ? dark(col, 0.3) : col);
  }
  r(x + 1 + w, y + 1, 1, h - 1, INK);
}
const awning = (r, x, y, w, col) => { r(x - 1, y, w + 2, 3, INK); r(x, y, w, 2, col); r(x, y, w, 1, light(col, 0.4)); };

// ---------- Une façade vue de biais ----------
// Du coin (xa) vers le lointain (xb) ; top, bot : ses deux hauteurs à chaque bout ; floors : [haut, bas] de chaque étage, en part
// de la façade ; cols : [x, largeur] des fenêtres ; paint(x, y0, y1, colonne, étage, i, largeur) peint une colonne de points
// d'une fenêtre. Rend at(x, part), la hauteur de cette part de la façade en x.
function side(r, { xa, xb, top, bot, wall, floors = [], cols = [], paint }) {
  const d = xb > xa ? 1 : -1, n = Math.abs(xb - xa), along = ([a, b], x) => a + (b - a) * Math.abs(x - xa) / n;
  const at = (x, t) => { const a = along(top, x); return Math.round(a + (along(bot, x) - a) * t); };
  for (let x = xa; x !== xb; x += d) {
    const a = along(top, x), b = along(bot, x);
    for (let y = at(x, 0); y < at(x, 1); y++) r(x, y, 1, 1, wall(x, y, (y - a) / (b - a)));
  }
  cols.forEach(([x0, w], c) => floors.forEach(([a, b], f) => {
    for (let i = 0; i < w; i++) { const x = x0 + i * d; paint(x, at(x, a), at(x, b), c, f, i, w); }
  }));
  return at;
}
const foot = (r, at, xa, xb) => { for (let x = Math.min(xa, xb); x <= Math.max(xa, xb); x++) r(x, at(x, 1), 1, 1, INK); };

// ---------- Les cinq maisons ----------
// 1 : le cagibi du quai, en planches, sous un toit de tôle rouillée
function shed(r, col) {
  const C = 22; // l'arête, entre le côté à l'ombre et la façade
  sky(r, 50);
  // une grue au loin
  for (const [x, y, w, h] of [[62, 22, 1, 27], [66, 22, 1, 27], [54, 21, 20, 2], [63, 16, 2, 5], [56, 23, 1, 6], [62, 34, 5, 1], [0, 43, 9, 7]]) r(x, y, w, h, FAR);
  r(3, 45, 1, 1, SPARK);
  const joint = (x) => (x + 1) % 4 === 0;
  const L = side(r, { xa: C, xb: 9, top: [25, 27], bot: [52, 50], wall: (x) => (joint(x) ? '#3d2c2c' : '#5b4138') });
  const R = side(r, { xa: C + 1, xb: 58, top: [25, 28], bot: [52, 50], wall: (x) => (joint(x) ? '#7d4f2b' : noise(x >> 2, 3) > 0.5 ? '#b98350' : '#ab7644') });
  foot(r, R, C + 1, 57); foot(r, L, 10, C);
  r(9, 27, 1, 24, INK); r(58, 28, 1, 23, INK); r(C + 1, 25, 1, 27, '#d9a56c');
  // le toit de tôle ondulée
  for (let x = 6; x < 62; x++) {
    const front = x > C, y = Math.round(front ? 25 + (x - C) * 0.08 : 25 + (C - x) * 0.15), up = front ? 11 : 11 - Math.round((C - x) * 0.55), wave = x % 3 === 0;
    r(x, y - up - 1, 1, 1, INK);
    for (let k = 0; k < up; k++) r(x, y - up + k, 1, 1, front ? (wave ? '#6f7f8b' : k < 2 ? '#c3ced4' : '#94a3ad') : (wave ? '#3f4c5a' : '#55636f'));
    r(x, y, 1, 1, INK);
  }
  dashes(r, [[34, 18, 4], [35, 19, 6], [50, 22, 5]], '#a8633a'); r(62, 17, 1, 12, INK);
  // le tuyau du poêle
  r(49, 6, 5, 11, INK); r(50, 7, 3, 10, '#6d7c86'); r(50, 7, 1, 10, '#a9b6bf'); r(48, 5, 7, 2, INK);
  smoke(r, [[52, 3, 3], [54, 2, 4], [58, 1, 5]]);
  // la fenêtre, la porte à vos couleurs et sa lampe
  r(27, 31, 14, 11, INK); r(28, 32, 12, 9, GLOW[1]); r(28, 32, 12, 3, GLOW[0]); r(33, 32, 1, 9, INK); r(28, 36, 12, 1, INK); r(26, 42, 16, 1, '#e8c79a');
  r(45, 33, 9, 18, INK); r(46, 34, 7, 17, dark(col, 0.12)); r(46, 34, 1, 17, light(col, 0.35)); r(48, 36, 4, 4, GLOW[0]); r(51, 43, 1, 2, '#f2c14a');
  r(48, 29, 3, 2, INK); r(48, 31, 3, 1, '#fff3c4');
  // une caisse, un baril
  r(60, 41, 11, 10, INK); r(61, 42, 9, 8, '#b9743f'); r(61, 42, 9, 1, '#e8ae74'); r(61, 45, 9, 1, '#7d4f2b'); r(65, 42, 1, 8, '#7d4f2b');
  r(1, 42, 7, 9, INK); r(2, 43, 5, 7, '#3b78b8'); r(2, 43, 1, 7, '#7fb0e0'); r(2, 46, 5, 1, '#24507c');
  quay(r, 51); dashes(r, [[29, 55, 10], [31, 57, 6], [47, 55, 4]], SHINE);
}

// 2 : le bureau sur le port, une maison blanche au toit d'ardoise, volets bleus, votre pavillon à côté
function house(r, col) {
  const C = 27;
  sky(r, 50); town(r, [[0, 40, 7], [68, 36, 8]], 12); r(72, 40, 1, 1, SPARK);
  flag(r, 62, 12, col, 11, 7, 38);
  const face = (front) => ({
    floors: [[0.12, 0.38], [0.6, 0.86]],
    wall: (x, y, t) => (t > 0.9 ? (front ? '#a8997a' : '#565a66') : front ? '#efe5cc' : '#8f94a0'),
    paint(x, a, b, c, f, i, w) {
      const shutter = i === 0 || i === w - 1, off = (c + f) % 3 === 1;
      r(x, a - 1, 1, b - a + 2, shutter ? (front ? '#2f6f7a' : '#24434f') : INK);
      if (shutter) return;
      r(x, a, 1, b - a, off ? (front ? '#4f6780' : '#2f4157') : GLOW[front ? 1 : 2]);
      if (!off) r(x, a, 1, 2, GLOW[0]);
      r(x, Math.round((a + b) / 2), 1, 1, INK);
    },
  });
  const R = side(r, { xa: C + 1, xb: 60, top: [25, 29], bot: [53, 50], cols: [[31, 7], [41, 7], [51, 6]], ...face(true) });
  const L = side(r, { xa: C, xb: 9, top: [25, 29], bot: [53, 50], cols: [[23, 6], [15, 5]], ...face(false) });
  foot(r, R, C + 1, 59); foot(r, L, 10, C);
  r(9, 29, 1, 22, INK); r(60, 29, 1, 22, INK); r(C + 1, 25, 1, 28, '#fffaf0');
  // la porte et son auvent
  r(40, 37, 9, 15, INK); r(41, 39, 7, 12, dark(col, 0.12)); r(42, 40, 5, 4, GLOW[0]); r(46, 46, 1, 1, '#f2c14a'); awning(r, 39, 36, 11, col);
  // la cheminée, le toit
  r(18, 7, 7, 13, INK); r(19, 8, 5, 12, '#8f4a35'); r(22, 8, 2, 12, '#c0673f'); r(17, 6, 9, 2, INK); r(18, 6, 7, 1, '#d98a63');
  smoke(r, [[22, 4, 3], [24, 3, 4], [28, 2, 5]]);
  for (let x = 6; x < 64; x++) {
    const y1 = Math.round(x > C ? 25 + (x - C) * 0.125 : 25 + (C - x) * 0.22), y0 = Math.round(x < 20 ? 12 + (20 - x) * 1.25 : x > 47 ? 13 + (x - 47) * 1.05 : 12 + (x - 20) * 0.04);
    if (y0 >= y1) continue;
    for (let y = y0; y < y1; y++) {
      const front = x > 20 + (y - 12) * (C - 20) / 13, seam = (y + (x >> 2)) % 3 === 0;
      r(x, y, 1, 1, front ? (seam ? '#4a5f74' : '#6a8197') : (seam ? '#2c394a' : '#3b4a5d'));
    }
    r(x, y0 - 1, 1, 1, INK); r(x, y1, 1, 1, INK); r(x, y0, 1, 1, x > 20 ? '#9db3c4' : '#55687c');
  }
  quay(r, 51); dashes(r, [[32, 55, 5], [42, 55, 5], [43, 57, 3], [52, 55, 4]], SHINE);
}

// 3 : le siège de la compagnie, un immeuble de brique dont le coin avance comme une proue
function prow(r, col) {
  const C = 33;
  sky(r, 50); town(r, [[0, 39, 6], [6, 36, 4], [66, 37, 5], [71, 33, 5]], 14);
  for (const [x, y] of [[2, 42], [4, 45], [8, 40], [68, 41], [73, 37], [72, 42]]) r(x, y, 1, 1, SPARK);
  flag(r, C, 4, col, 12, 7, 12);
  const face = (front) => ({
    floors: [[0.12, 0.225], [0.3, 0.405], [0.48, 0.585], [0.66, 0.755], [0.87, 0.98]],
    wall: (x, y, t) => (t < 0.05 ? (front ? '#e8d3a6' : '#8b7f74') : t > 0.84 ? (front ? '#caa883' : '#6d5b58') : mix(front ? '#c0673f' : '#6d3638', INK, (y + (x >> 1)) % 3 === 0 ? 0.1 : 0)),
    paint(x, a, b, c, f, i) {
      const on = f === 4 || noise(c * 3 + (front ? 1 : 9), f * 5) > (front ? 0.35 : 0.45);
      r(x, a - 1, 1, b - a + 2, front ? '#7c3a28' : '#41242b');
      r(x, a, 1, b - a, on ? GLOW[i === 0 ? 0 : front ? 1 : 2] : front ? '#33465f' : '#283950');
      if (f < 4) r(x, b, 1, 1, front ? '#e8c79a' : '#8f6b62');
    },
  });
  const R = side(r, { xa: C + 1, xb: 75, top: [16, 27], bot: [55, 50], cols: [[37, 4], [44, 4], [51, 3], [57, 3], [62, 2], [66, 2], [70, 2]], ...face(true) });
  const L = side(r, { xa: C, xb: 4, top: [16, 28], bot: [55, 50], cols: [[29, 3], [23, 3], [18, 2], [14, 2], [10, 2], [7, 1]], ...face(false) });
  // la corniche, le bandeau du rez-de-chaussée, l'arête et le contour
  for (let x = 5; x < 75; x++) {
    const front = x > C, at = front ? R : L;
    r(x, at(x, 0) - 2, 1, 1, INK); r(x, at(x, 0) - 1, 1, 1, front ? '#fff0c8' : '#b3a290'); r(x, at(x, 0.05), 1, 1, INK);
    r(x, at(x, 0.8), 1, 1, front ? '#d9b98a' : '#7b6a66'); r(x, at(x, 0.83), 1, 1, INK); r(x, at(x, 1), 1, 1, INK);
  }
  r(C + 1, 16, 1, 39, '#ffd9a8'); r(C, 16, 1, 39, '#8b4a40'); r(75, 25, 1, 26, INK); r(4, 27, 1, 24, INK);
  // l'entrée au coin et son auvent
  r(C - 3, 46, 8, 10, INK); r(C - 2, 48, 6, 7, GLOW[0]); r(C, 48, 1, 7, '#7c3a28'); awning(r, C - 4, 44, 10, col);
  // la rue mouillée, un réverbère
  r(0, 51, 4, 9, '#3a4a5e');
  for (let x = 0; x < W; x++) { const b = x > 3 && x < 75 ? (x > C ? R : L)(x, 1) : 50; for (let y = Math.max(51, b + 1); y < H; y++) r(x, y, 1, 1, y === b + 1 ? '#8b93a0' : y > 57 ? '#39475c' : '#5a677a'); }
  dashes(r, [[C - 2, 57, 6], [C - 1, 59, 4], [44, 57, 4], [45, 59, 2], [57, 57, 3], [58, 59, 1], [18, 57, 2], [19, 59, 1]], SHINE);
  r(12, 44, 1, 12, INK); r(10, 42, 5, 3, INK); r(11, 43, 3, 1, '#fff3c4');
}

// 4 : l'étage de direction, le grand bureau du port, son horloge et ses toits de cuivre
function clock(r, col) {
  const C = 30; // l'arête de la tour
  sky(r, 48); town(r, [[0, 38, 5], [70, 34, 6]], 12);
  const face = (front) => ({
    floors: [[0.16, 0.3], [0.42, 0.56], [0.76, 0.96]],
    wall: (x, y, t) => (t < 0.06 ? (front ? '#fbf2dc' : '#a5a6a8') : t > 0.7 ? (front ? '#d2c6ab' : '#76797f') : front ? '#e7dcc2' : '#8d9096'),
    paint(x, a, b, c, f) {
      const on = f === 2 || noise(c * 3 + (front ? 2 : 7), f * 7) > 0.4;
      r(x, a - 1, 1, b - a + 1, front ? '#a8997a' : '#5b5e66');
      r(x, a, 1, b - a, on ? GLOW[front ? 1 : 2] : front ? '#4f6780' : '#2f4157');
      if (on && front) r(x, a, 1, 1, GLOW[0]);
    },
  });
  // les deux ailes, derrière la tour, et leurs toits
  const R = side(r, { xa: 40, xb: 74, top: [27, 32], bot: [51, 49], cols: [[43, 3], [49, 3], [55, 3], [60, 2], [64, 2], [68, 2], [71, 1]], ...face(true) });
  const L = side(r, { xa: 21, xb: 3, top: [27, 32], bot: [51, 49], cols: [[18, 3], [13, 2], [9, 2], [6, 1]], ...face(false) });
  for (let x = 4; x < 74; x++) {
    const front = x >= 40, at = front ? R : L, y = at(x, 0);
    if (!front && x > 21) continue;
    r(x, y - 6, 1, 1, INK); r(x, y - 5, 1, 4, front ? '#5fa08a' : '#3b6e62'); r(x, y - 1, 1, 1, INK); r(x, at(x, 1), 1, 1, INK);
    if (front) r(x, y - 5, 1, 1, '#a8d8c4');
    if (front && x % 4 === 0) r(x, y - 4, 1, 3, '#4a8573');
  }
  r(74, 26, 1, 24, INK); r(3, 26, 1, 24, INK);
  // la tour, sa corniche, sa coupole, votre pavillon
  r(21, 17, 21, 36, INK); r(22, 17, 9, 36, '#9a9ca2'); r(C + 1, 17, 10, 36, '#efe5cc'); r(C + 1, 17, 1, 36, '#fff8e6');
  r(20, 16, 23, 3, INK); r(21, 17, 10, 1, '#b8babd'); r(31, 17, 11, 1, '#fff8e6');
  for (const [y, a, b] of [[15, 23, 39], [14, 23, 39], [13, 24, 38], [12, 25, 37], [11, 27, 35]]) { r(a - 1, y, b - a + 3, 1, INK); r(a, y, C - a + 1, 1, '#3b6e62'); r(C + 1, y, b - C, 1, '#5fa08a'); r(C + 2, y, 2, 1, '#a8d8c4'); }
  r(27, 10, 9, 1, INK); flag(r, 31, 3, col, 12, 6, 8);
  // l'horloge, éclairée : trois heures
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d < 6.4) r(35 + x, 26 + y, 1, 1, d > 5.3 ? INK : d > 4.4 ? '#d9a548' : '#fff3c4'); }
  r(35, 22, 1, 5, INK); r(35, 26, 3, 1, INK);
  // les fenêtres de la tour, la porte et son auvent
  for (const y of [21, 28, 35]) r(25, y, 2, 4, GLOW[2]);
  for (const x of [33, 37]) { r(x, 34, 2, 5, GLOW[1]); r(x, 34, 2, 1, '#a8997a'); }
  r(25, 42, 2, 4, '#2f4157'); r(32, 42, 9, 11, INK); r(33, 43, 7, 10, GLOW[0]); r(36, 43, 1, 10, '#a8733a');
  r(31, 40, 11, 3, INK); r(31, 40, 10, 2, col); r(31, 40, 10, 1, light(col, 0.4));
  // le quai et l'eau
  r(0, 53, W, 1, INK);
  for (let x = 0; x < W; x++) if (x < 21 || x > 41) { const b = x > 41 && x < 75 ? R(x, 1) : x < 21 && x > 2 ? L(x, 1) : 49; for (let y = Math.max(50, b + 1); y < 53; y++) r(x, y, 1, 1, '#8b93a0'); }
  r(0, 54, W, 6, '#2c4a66'); dashes(r, [[2, 55, 7], [20, 56, 6], [52, 55, 9], [64, 58, 8], [8, 58, 9]], '#55809c');
  dashes(r, [[32, 55, 9], [34, 57, 6], [33, 59, 7], [44, 55, 3], [55, 57, 3]], SHINE);
}

// 5 : la tour de verre, au milieu d'une ville moderne, votre enseigne en haut
function glass(r, col) {
  const C = 33, x0 = 21, x1 = 53;
  sky(r, 52); town(r, [[0, 35, 7], [7, 40, 6], [12, 33, 6], [58, 31, 7], [65, 37, 5], [70, 28, 6]], 20, '#7389a0');
  const lit = [1, 3, 5, 8, 10, 13, 15, 59, 61, 63, 66, 68, 71, 73];
  for (let i = 0; i < 22; i++) r(lit[i % 14], 38 + (i * 7) % 12, 1, 1, i % 3 ? SPARK : '#8aa0b4');
  // le toit coupé en biais, le pied, et la ligne d'où partent les étages
  const roof = (x) => Math.round(x > C ? 5 + (x - C) * 0.45 : 5 + (C - x) * 0.85), base = (x) => (x > C ? 56 - (x - C) * 0.16 : 56 - (C - x) * 0.24);
  const first = (x) => 5 + (x > C ? (x - C) * 0.12 : (C - x) * 0.18), floor = (x, y) => Math.floor((y - first(x)) / (base(x) - first(x)) * 15);
  for (let x = x0; x < x1; x++) {
    const front = x > C, d = Math.abs(x - C), bay = front ? 4 : 3, a = roof(x), b = Math.round(base(x));
    for (let y = a; y < b; y++) {
      const f = floor(x, y), on = noise(Math.floor(d / bay) * 3 + (front ? 5 : 1), f * 3) > (front ? 0.62 : 0.72);
      const pane = front ? (y < 20 ? '#6fb4dc' : y < 34 ? '#4f97c6' : '#3d7fb0') : y < 26 ? '#2f628c' : '#264f74';
      r(x, y, 1, 1, floor(x, y + 1) !== f ? (front ? '#cfe9f5' : '#4a7ea6') : d % bay === 0 ? (front ? '#2f6b98' : '#1d3f5f')
        : on ? (front ? '#ffe08a' : '#e0a24a') : front && Math.abs(d + (y - 26) * 0.55) < 3 ? '#a9dcf2' : pane);
    }
    r(x, a - 1, 1, 1, INK); r(x, b, 1, 1, INK);
  }
  r(20, 15, 1, 39, INK); r(53, 13, 1, 41, INK); r(C, 5, 1, 51, '#e6f8ff');
  // l'antenne, l'enseigne
  r(C, 1, 1, 4, INK); r(C - 1, 1, 3, 1, '#ff5a40');
  for (let x = 37; x < 50; x++) {
    const y = 14 + Math.round((x - 37) * 0.12);
    r(x, y, 1, 9, INK);
    if (x > 37 && x < 49) { r(x, y + 1, 1, 7, col); r(x, y + 1, 1, 1, light(col, 0.45)); r(x, y + 7, 1, 1, dark(col, 0.3)); }
  }
  // le hall éclairé, le parvis
  for (let x = x0; x < x1; x++) { const b = Math.round(base(x)); r(x, b - 6, 1, 1, INK); r(x, b - 5, 1, 5, x % 5 === 0 ? '#a8733a' : x > C ? GLOW[0] : SHINE); }
  for (let x = 0; x < W; x++) for (let y = 1 + (x >= x0 && x < x1 ? Math.round(base(x)) : 51); y < H; y++) r(x, y, 1, 1, y > 57 ? '#39475c' : '#5a677a');
  dashes(r, [[24, 56, 6], [38, 57, 10], [40, 59, 6]], SHINE);
}

const HOUSES = [shed, house, prow, clock, glass];
// tier : le bureau affiché, de 0 à 4 (shownTier, data/offices.js) ; col : la couleur de la compagnie.
export function drawOffice(g, tier, col) {
  HOUSES[tier]((x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, col);
}
