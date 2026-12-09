// Vague de piraterie (événement mondial) : une bande fête son butin au coucher du soleil, vue de dos, en ombres chinoises
// (demande du propriétaire, 2026-12-09) : on ne voit que des silhouettes, mais quelques indices trahissent des pirates :
// un chapeau bien rond qu'on fait tourner, un crochet et des cheveux longs, un foulard noué avec des pendants aux
// oreilles, un grand capitaine aux cheveux longs, cape à col montant et jambes interminables, un violoneux et son perroquet. Couleurs du ciel et de la mer
// de l'écran titre (SKY, SEA de intro.js). Pixel art fin : 600 × 336 (toile de scène en résolution 3, sans lissage).
import { SKY, SEA, DARK } from './intro.js';
import { hash } from './pixel.js';

const FW = 600, FH = 336, HZ = 196; // ligne d'horizon
const P = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const cache = new Map();
function baked(key, paint) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = FW; c.height = FH;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; paint(g);
  cache.set(key, c); return c;
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const SHADOW = DARK, GOLD = '#ffd877', GLINT = '#fff1b8';
// Disque et ellipse pleins, ligne par ligne (bords nets).
function ell(g, cx, cy, rx, ry, c) {
  for (let dy = -ry; dy <= ry; dy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2))); P(g, cx - w, cy + dy, w * 2 + 1, 1, c); }
}
// Trait épais de pixels.
function stroke(g, x0, y0, x1, y1, w, c) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) P(g, x0 + (x1 - x0) * i / n - w / 2, y0 + (y1 - y0) * i / n - w / 2, w, w, c);
}

// ---------- Ciel, soleil, mer ----------
function sky(g) {
  const cols = SKY.map(rgb);
  for (let y = 0; y <= HZ; y++) {
    const f = (y / HZ) ** 1.25 * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(f)), fr = f - i;
    for (let x = 0; x < FW; x++) {
      const c = fr * 16 > BAY[(y & 3) * 4 + (x & 3)] ? cols[i + 1] : cols[i];
      g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fillRect(x, y, 1, 1);
    }
  }
  for (let i = 0; i < 40; i++) { const x = hash(i, 1) % FW, y = hash(i, 2) % 60; P(g, x, y, 1, 1, i % 4 ? '#c9b6e8' : '#fff3c4'); }
  // Longs nuages étirés, lisérés d'or par en dessous
  for (const [x, y, w] of [[40, 70, 120], [380, 58, 150], [250, 110, 90], [470, 128, 100], [70, 140, 70]]) {
    P(g, x, y, w, 3, '#7a2f5c'); P(g, x + 10, y - 2, w - 30, 2, '#6c2459'); P(g, x + 4, y + 3, w - 8, 1, '#f39a4a');
  }
}
function sun(g, t, cx) {
  const r = 46, sy = HZ + 6 + Math.min(t, 30) * 0.25;
  for (let dy = -r; dy <= r; dy++) {
    const y = Math.round(sy + dy); if (y > HZ) break;
    const rel = (dy + r) / (2 * r), m = ((dy % 6) + 6) % 6;
    if ((rel > 0.5 && m === 0) || (rel > 0.66 && m === 1) || (rel > 0.8 && m === 2)) continue;
    const half = Math.floor(Math.sqrt(r * r - dy * dy));
    P(g, cx - half, y, half * 2 + 1, 1, rel < 0.3 ? GLINT : GOLD);
  }
}
function seaOf(g, t, cx) {
  for (let i = 0; i < SEA.length; i++) {
    const y0 = HZ + 1 + Math.floor((FH - HZ) * (i / SEA.length) ** 1.5), y1 = HZ + 1 + Math.floor((FH - HZ) * ((i + 1) / SEA.length) ** 1.5);
    P(g, 0, y0, FW, y1 - y0, SEA[i]);
  }
  P(g, cx - 60, HZ + 1, 121, 1, '#f39a4a');
  const tick = Math.floor(t * 6);
  for (let y = HZ + 2; y < FH; y++) {
    const d = (y - HZ) / (FH - HZ), half = Math.max(3, Math.round(46 * (0.35 + 1.1 * d)));
    for (let j = 0; j < 3; j++) {
      const hv = hash(y * 7 + j, tick + j * 13); if (hv % 3 === 0) continue;
      const len = 2 + (hv >>> 4) % Math.max(2, Math.round(half * 0.6));
      P(g, cx - half + (hv >>> 9) % Math.max(1, 2 * half + 1 - len), y, len, 1, d < 0.15 ? '#ffe08a' : d < 0.45 ? '#f6a14d' : '#b5474f');
    }
  }
  for (let i = 0; i < 70; i++) { const hv = hash(i, tick >> 1), x = hv % FW, y = HZ + 4 + (hv >>> 11) % (FH - HZ - 4); if (Math.abs(x - cx) > 80) P(g, x, y, 3, 1, '#6a4782'); }
}
// Leur bateau-mère au mouillage, au loin : un vieux chalutier rouillé (les pirates du jeu sont ceux d'aujourd'hui).
function motherShip(g, x, t) {
  const bob = Math.round(Math.sin(t * 1.4) * 1), y = HZ - 1 + bob;
  P(g, x, y - 6, 60, 6, SHADOW); P(g, x + 2, y, 56, 2, SHADOW); P(g, x + 54, y - 9, 8, 4, SHADOW); // coque, étrave relevée
  P(g, x + 8, y - 16, 18, 10, SHADOW); P(g, x + 12, y - 22, 10, 6, SHADOW); P(g, x + 15, y - 34, 2, 12, SHADOW); // passerelle, mât radar
  P(g, x + 11, y - 32, 10, 2, SHADOW); stroke(g, x + 36, y - 6, x + 44, y - 26, 2, SHADOW); stroke(g, x + 44, y - 26, x + 56, y - 10, 1, SHADOW); // portique de chalut
  if (Math.floor(t * 1.5) % 4 === 0) P(g, x + 16, y - 35, 1, 1, '#ff5a3a'); // feu de mât
}
// Skiff vert-gris à moteur hors-bord, tiré sur le sable (le même que celui des abordages, en ombre).
function skiffAshore(g, x, y, dir) {
  const L = 72, at = (i) => (dir > 0 ? x + i : x + L - 1 - i); // i = 0 à la poupe, L à l'étrave
  for (let i = 0; i < L; i++) {
    const rise = i > L - 16 ? Math.round((i - (L - 16)) * 0.45) : 0; // étrave relevée
    const keel = i < 6 ? 2 : i > L - 10 ? Math.round((i - (L - 10)) * 0.6) + 2 : 0;
    P(g, at(i), y - rise, 1, 11 + rise - keel - 2, SHADOW);
  }
  const m = at(-5); P(g, dir > 0 ? m - 3 : m - 4, y - 10, 9, 10, SHADOW); P(g, dir > 0 ? m : m - 1, y, 3, 8, SHADOW); // hors-bord relevé
  P(g, at(22) - (dir > 0 ? 0 : 10), y - 4, 10, 4, SHADOW); P(g, at(36) - (dir > 0 ? 0 : 6), y - 3, 6, 3, SHADOW); // bidons d'essence
  stroke(g, at(L - 4), y - 6, at(L + 14), y + 14, 1, SHADOW); // l'amarre jusqu'au sable
}

// ---------- Les silhouettes (de dos, face au soleil) ----------
// x : milieu, y : sol, s : balancement (chant), t : temps.
function legs(g, x, y, top, gap, w = 5) { P(g, x - gap - w, top, w, y - top, SHADOW); P(g, x + gap, top, w, y - top, SHADOW); P(g, x - gap - w - 1, y - 3, w + 3, 3, SHADOW); P(g, x + gap - 1, y - 3, w + 3, 3, SHADOW); }
// Bouteille tenue à bout de bras, levée au rythme de la chanson ; un éclat de verre dans le soleil.
function bottle(g, x, y, t, ph) {
  P(g, x - 2, y - 12, 5, 12, SHADOW); P(g, x - 1, y - 17, 3, 5, SHADOW);
  if ((Math.floor(t * 2 + ph) % 3) === 0) P(g, x + 1, y - 10, 1, 4, '#f6aa4c');
}
// 1. Le maigre au chapeau rond qu'il fait tourner au-dessus de sa tête.
function hatMan(g, x, y, t) {
  const s = Math.round(Math.sin(t * 3) * 2);
  legs(g, x, y, y - 44, 2, 4);
  for (let j = 0; j < 36; j++) { const half = 9 - Math.round(j * 0.08); P(g, x + s - half, y - 80 + j, half * 2, 1, SHADOW); } // buste mince, épaules osseuses
  P(g, x + s - 3, y - 86, 6, 6, SHADOW); ell(g, x + s, y - 92, 6, 7, SHADOW); // cou, tête
  // Bras gauche ballant, une bouteille
  stroke(g, x + s - 8, y - 78, x + s - 15, y - 54, 4, SHADOW); bottle(g, x + s - 15, y - 48, t, 0);
  // Bras droit levé et plié : la main fait tourner le chapeau en rond au-dessus de la tête, le chapeau penche à chaque tour
  const a = t * 6, hx = x + s + 14 + Math.cos(a) * 7, hy = y - 122 + Math.sin(a) * 4;
  stroke(g, x + s + 8, y - 78, x + s + 18, y - 98, 4, SHADOW); stroke(g, x + s + 18, y - 98, hx, hy + 4, 4, SHADOW);
  const tilt = Math.sin(a) * 0.35; // bord large et calotte ronde, vus de profil
  for (let i = -16; i <= 16; i++) P(g, hx + i, hy - 2 + Math.round(i * tilt), 1, 3, SHADOW);
  for (let i = -8; i <= 8; i++) { const hh = Math.round(Math.sqrt(64 - i * i) * 1.1); P(g, hx + i, hy - 2 - hh + Math.round(i * tilt), 1, hh, SHADOW); }
}
// 2. Le crochet : bras levé vers le soleil, le crochet bien net, et l'autre main sur l'épaule du voisin.
function hookMan(g, x, y, t) {
  const s = Math.round(Math.sin(t * 3 + 1.2) * 2);
  legs(g, x, y, y - 40, 3);
  P(g, x + s - 13, y - 78, 26, 40, SHADOW); P(g, x + s - 11, y - 80, 22, 2, SHADOW);
  ell(g, x + s, y - 88, 7, 8, SHADOW); P(g, x + s - 7, y - 92, 15, 3, SHADOW); // tête et bandeau
  P(g, x + s + 7, y - 92, 4, 2, SHADOW); P(g, x + s + 10, y - 91, 3, 4, SHADOW); // nœud du bandeau
  // Longs cheveux en broussaille qui tombent dans le dos, les pointes ébouriffées par le vent
  for (let k = 0; k < 12; k++) { const half = 9 + Math.round(k * 0.25); P(g, x + s - half, y - 88 + k, half * 2, 1, SHADOW); }
  for (let k = 0; k < 7; k++) { const wv = Math.round(Math.sin(t * 6 + k) * 1.5); P(g, x + s - 11 + k * 3 + wv, y - 76, 2, 3 + (k % 2) * 2, SHADOW); }
  for (let k = 0; k < 10; k++) { const wv = Math.round(Math.sin(t * 7 - k * 0.5) * (k / 10) * 2); P(g, x + s + 10 + k, y - 86 + Math.round(k * 0.5) + wv, 2, 3, SHADOW); }
  const up = Math.sin(t * 3 + 1.2) * 4, ax = x + s + 26, ay = y - 118 - up;
  stroke(g, x + s + 11, y - 76, ax, ay + 8, 6, SHADOW); P(g, ax - 3, ay + 4, 7, 5, SHADOW); // bras et manchon
  // Le crochet : un arc de fer, liseré d'or par le soleil
  P(g, ax - 4, ay + 2, 9, 3, SHADOW); // la coupe de cuir au bout du bras
  const hk = [[0, 0], [0, -3], [0, -5], [1, -7], [2, -8], [4, -9], [6, -8], [7, -6], [7, -4], [6, -3]];
  for (const [dx, dy] of hk) P(g, ax + dx - 1, ay + dy, 3, 3, SHADOW);
  P(g, ax + 4, ay - 2, 2, 2, SHADOW); // la pointe, rentrée vers le poignet
  P(g, ax + 3, ay - 10, 3, 1, GOLD); P(g, ax + 8, ay - 7, 1, 3, GOLD); P(g, ax - 1, ay - 5, 1, 3, GOLD);
  stroke(g, x + s - 11, y - 74, x + s - 30, y - 82, 6, SHADOW); // bras passé sur l'épaule du voisin
}
// 3. Le foulard noué, pans au vent, et deux pendants d'or aux oreilles.
function scarfMan(g, x, y, t) {
  const s = Math.round(Math.sin(t * 3 + 2.4) * 2);
  legs(g, x, y, y - 38, 3);
  P(g, x + s - 12, y - 74, 24, 38, SHADOW); P(g, x + s - 10, y - 76, 20, 2, SHADOW);
  ell(g, x + s, y - 84, 8, 8, SHADOW);
  ell(g, x + s, y - 90, 10, 5, SHADOW); // le foulard, plus large que le crâne
  const fl = Math.sin(t * 7), ky = y - 89;
  P(g, x + s + 7, ky - 2, 6, 5, SHADOW); // le nœud, sur le côté
  // Les deux pans qui claquent au vent, bien détachés sur le ciel
  for (let k = 0; k < 16; k++) { const wv = Math.round(Math.sin(t * 8 + k * 0.5) * (k / 16) * 3); P(g, x + s + 12 + k, ky + 1 + Math.round(k * 0.35) + wv, 3, 3, SHADOW); }
  for (let k = 0; k < 12; k++) { const wv = Math.round(Math.sin(t * 8 + 1 + k * 0.5) * (k / 12) * 3); P(g, x + s + 11 + k, ky + 5 + Math.round(k * 0.6) + wv + fl, 2, 2, SHADOW); }
  // Les deux bras levés, une chope dans chaque main, qui trinquent
  const c = Math.sin(t * 3 + 2.4) * 3;
  stroke(g, x + s - 10, y - 72, x + s - 16, y - 104 + c, 5, SHADOW); stroke(g, x + s + 10, y - 72, x + s + 16, y - 104 - c, 5, SHADOW);
  P(g, x + s - 21, y - 114 + c, 9, 10, SHADOW); P(g, x + s + 12, y - 114 - c, 9, 10, SHADOW);
  if (Math.floor(t * 1.5) % 2 === 0) { P(g, x + s - 20, y - 117 + c, 2, 2, '#f6aa4c'); P(g, x + s + 18, y - 118 - c, 2, 2, '#f6aa4c'); } // éclaboussures de bière
  // Pendants d'or : une petite goutte qui pend sous chaque oreille et se balance, accrochant le soleil
  const sw = Math.round(Math.sin(t * 3 + 2.4) * 1);
  for (const ex of [x + s - 10, x + s + 9]) {
    P(g, ex, y - 83, 1, 3, GOLD); P(g, ex + sw, y - 80, 1, 3, GOLD); P(g, ex - 1 + sw, y - 77, 3, 3, GOLD);
    if (Math.floor(t * 2 + ex) % 3 === 0) P(g, ex + sw, y - 77, 1, 1, GLINT);
  }
}
// 4. Le grand capitaine : très grand, épaules larges et carrées, taille fine, jambes interminables, longue cape au col
// montant qui encadre la nuque, cheveux longs que le vent emporte de côté.
function thinMan(g, x, y, t) {
  const s = Math.round(Math.sin(t * 3 + 3.6) * 2);
  // Jambes longues et droites, bottes hautes
  P(g, x - 7, y - 90, 5, 90, SHADOW); P(g, x + 2, y - 90, 5, 90, SHADOW);
  P(g, x - 8, y - 30, 7, 30, SHADOW); P(g, x + 1, y - 30, 7, 30, SHADOW); P(g, x - 10, y - 3, 9, 3, SHADOW); P(g, x + 1, y - 3, 10, 3, SHADOW);
  // Buste en V : larges épaules, taille fine
  for (let j = 0; j < 46; j++) { const half = 15 - Math.round(j * 0.17); P(g, x + s - half, y - 136 + j, half * 2, 1, SHADOW); }
  // La cape : tombe des épaules jusqu'aux genoux, son pan droit gonflé par le vent
  for (let j = 0; j < 82; j++) {
    const k = j / 82, wv = Math.round(Math.sin(t * 4 - j * 0.12) * k * 5);
    const l = 14 + Math.round(k * 3), r = 15 + Math.round(k * 9) + wv;
    P(g, x + s - l + Math.round(Math.sin(t * 4 - j * 0.1) * k * 2), y - 136 + j, l + r, 1, SHADOW);
  }
  for (let k = 0; k < 6; k++) P(g, x + s - 17 + k * 7 + Math.round(Math.sin(t * 4 + k) * 1.5), y - 55, 4, 2 + (k % 2), SHADOW); // bas déchiqueté
  // Le col montant : un grand col raide derrière la nuque, qui s'évase jusqu'au-dessus des oreilles
  // (évasé en entonnoir, plus bas que le haut du crâne : la tête dépasse au milieu)
  for (let k = 0; k < 14; k++) {
    const half = 10 + Math.round(k * k * 0.07), gap = k < 6 ? 0 : Math.min(half - 3, 3 + (k - 6)); // ses deux pans s'écartent de la nuque
    if (!gap) P(g, x + s - half, y - 136 - k, half * 2, 1, SHADOW);
    else { P(g, x + s - half, y - 136 - k, half - gap, 1, SHADOW); P(g, x + s + gap, y - 136 - k, half - gap, 1, SHADOW); }
  }
  for (const sd of [-1, 1]) P(g, x + s + sd * 23 - (sd < 0 ? 3 : 0), y - 151, 3, 2, SHADOW); // les pointes du col
  ell(g, x + s, y - 146, 6, 7, SHADOW); // tête, bien calée au milieu du col
  // Cheveux longs : ils tombent dans le dos, une mèche à peine soulevée par la brise
  for (let k = 0; k < 6; k++) P(g, x + s - 6, y - 150 + k, 12, 1, SHADOW);
  for (let k = 0; k < 18; k++) {
    const wv = Math.round(Math.sin(t * 3 - k * 0.3) * (k / 18) * 1.5);
    P(g, x + s + 3 + Math.round(k * 0.45) + wv, y - 148 + k, 3, 1, SHADOW);
  }
  // Un long bras sort de la cape et lève une bouteille vers le soleil
  const ax = x + s - 40, ay = y - 154 + Math.sin(t * 3 + 3.6) * 3;
  stroke(g, x + s - 16, y - 118, x + s - 34, y - 126, 4, SHADOW); stroke(g, x + s - 34, y - 126, ax, ay + 6, 4, SHADOW);
  P(g, ax - 2, ay - 12, 5, 12, SHADOW); P(g, ax - 1, ay - 17, 3, 5, SHADOW); P(g, ax - 3, ay - 2, 7, 4, SHADOW); // la bouteille, tenue par le cul
  if (Math.floor(t * 2) % 3 === 0) P(g, ax + 1, ay - 10, 1, 4, '#f6aa4c');
}
// 6. Le violoneux, un perroquet sur l'épaule qui hoche la tête en mesure.
function fiddler(g, x, y, t) {
  const s = Math.round(Math.sin(t * 3 + 0.6) * 2);
  legs(g, x, y, y - 38, 3, 5);
  P(g, x + s - 11, y - 74, 22, 36, SHADOW); P(g, x + s - 9, y - 76, 18, 2, SHADOW); P(g, x + s - 12, y - 46, 24, 8, SHADOW); // buste, veste
  P(g, x + s - 3, y - 80, 6, 5, SHADOW); ell(g, x + s - 2, y - 86, 7, 8, SHADOW); // tête penchée sur le violon
  P(g, x + s - 2, y - 80, 6, 4, SHADOW); P(g, x + s + 1, y - 84, 4, 2, SHADOW); P(g, x + s + 4, y - 82, 2, 6, SHADOW); // queue de cheval nouée
  // Le violon : la caisse sous le menton qui dépasse à gauche, le manche et la volute tendus vers la gauche
  ell(g, x + s - 14, y - 78, 6, 4, SHADOW); P(g, x + s - 18, y - 81, 3, 1, SHADOW);
  stroke(g, x + s - 19, y - 79, x + s - 36, y - 86, 2, SHADOW); ell(g, x + s - 37, y - 87, 2, 2, SHADOW);
  stroke(g, x + s - 10, y - 72, x + s - 33, y - 84, 4, SHADOW); // bras gauche qui tient le manche
  // L'archet : la main droite va et vient, l'archet glisse en travers de la caisse
  const bw = Math.sin(t * 7) * 9, hx = x + s + 18 + bw, hy = y - 66;
  stroke(g, x + s + 9, y - 72, hx, hy, 4, SHADOW);
  stroke(g, hx, hy - 2, hx - 36, hy - 15, 2, SHADOW); P(g, hx - 1, hy - 4, 3, 3, SHADOW);
  // Le perroquet sur l'épaule droite : corps, longue queue qui pend dans le dos, tête de profil au bec crochu qui hoche
  const px = x + s + 13, py = y - 84, nod = Math.floor(t * 3.5) % 2;
  ell(g, px, py, 5, 7, SHADOW); P(g, px - 2, py + 5, 4, 12, SHADOW); P(g, px - 1, py + 16, 2, 6, SHADOW); // corps, longue queue
  ell(g, px + 1, py - 9 + nod, 4, 4, SHADOW); P(g, px + 5, py - 11 + nod, 2, 2, SHADOW); P(g, px + 6, py - 9 + nod, 2, 3, SHADOW); P(g, px + 5, py - 7 + nod, 1, 1, SHADOW); // tête, bec crochu
  P(g, px - 2, py - 14 + nod, 1, 3, SHADOW); P(g, px, py - 15 + nod, 1, 3, SHADOW); // houppe
  if (nod) P(g, px + 2, py - 10, 1, 1, '#7fd36a'); // un éclat de plumes vertes dans le soleil
}
// 5. Le petit rond à l'accordéon, qui donne le rythme.
function squeezeMan(g, x, y, t) {
  const s = Math.round(Math.sin(t * 3 + 4.8) * 2), open = 6 + Math.round((Math.sin(t * 6) + 1) * 5);
  legs(g, x, y, y - 26, 3, 6);
  ell(g, x + s, y - 42, 15, 16, SHADOW); ell(g, x + s, y - 64, 7, 7, SHADOW);
  // L'accordéon devant lui (on le voit dépasser des deux côtés) : soufflet en accordéon, bords en dents de scie
  const half = 16 + open, top = y - 56, bot = y - 36;
  for (let i = -half; i <= half; i++) {
    const zig = Math.abs(((i % 6) + 6) % 6 - 3);
    P(g, x + s + i, top + zig, 1, bot - top - zig * 2, SHADOW);
  }
  for (const sd of [-1, 1]) { P(g, x + s + sd * half - (sd < 0 ? 5 : 0), top - 3, 6, bot - top + 6, SHADOW); P(g, x + s + sd * (half + 2) - 2, top + 2, 4, 8, SHADOW); }
}

// ---------- Les deux décors ----------
// La bande est dessinée sur un calque puis agrandie ×1,5 depuis le sol : de grandes ombres serrées devant le soleil.
let layer = null;
function figures(g, t, y0) {
  if (!layer) { layer = document.createElement('canvas'); layer.width = FW; layer.height = FH; }
  const l = layer.getContext('2d'); l.imageSmoothingEnabled = false; l.clearRect(0, 0, FW, FH);
  // De gauche à droite, épaule contre épaule
  fiddler(l, 170, y0 + 1, t);
  squeezeMan(l, 216, y0 + 3, t);
  hatMan(l, 260, y0, t);
  hookMan(l, 306, y0 - 1, t);
  scarfMan(l, 354, y0, t);
  thinMan(l, 414, y0 + 2, t);
  const K = 1.5;
  g.drawImage(layer, 0, 0, FW, FH, 300 - 300 * K, y0 - y0 * K, FW * K, FH * K);
}
// Notes de musique qui montent dans le ciel (la chanson), en ombres elles aussi.
function notes(g, t) {
  for (let i = 0; i < 5; i++) {
    const p = (t * 0.25 + i / 5) % 1, x = 140 + i * 70 + Math.sin(p * 6 + i) * 10, y = 150 - p * 110;
    if (p > 0.85) continue;
    P(g, x, y, 4, 3, SHADOW); P(g, x + 3, y - 9, 1, 10, SHADOW); P(g, x + 3, y - 9, 4, 2, SHADOW);
  }
}
// A : sur la plage de leur crique, bouteilles plantées dans le sable, un feu de bois flotté.
function paintBeach(g, t) {
  const cx = 300;
  g.drawImage(baked('pir-sky', sky), 0, 0);
  sun(g, t, cx); seaOf(g, t, cx);
  motherShip(g, 520, t);
  // Vagues qui viennent mourir sur le sable
  for (let i = 0; i < 3; i++) { const p = (t * 0.3 + i / 3) % 1; P(g, 0, 286 - p * 6, FW, 1, `rgba(255,216,140,${(0.5 * (1 - p)).toFixed(2)})`); }
  // Le sable, une dune sombre
  for (let x = 0; x < FW; x++) { const y = 288 + Math.round(Math.sin(x * 0.012) * 4 + Math.sin(x * 0.05) * 1.5); P(g, x, y, 1, FH - y, '#1d1028'); }
  P(g, 0, 300, FW, 36, SHADOW);
  // Feu de bois flotté à droite : la seule lumière chaude par-derrière
  const fx = 540, fy = 312, fl = Math.floor(t * 8) % 3;
  g.save(); g.globalCompositeOperation = 'lighter';
  const gr = g.createRadialGradient(fx, fy, 0, fx, fy, 70); gr.addColorStop(0, 'rgba(255,150,60,0.35)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = gr; g.fillRect(fx - 70, fy - 70, 140, 140); g.restore();
  stroke(g, fx - 14, fy + 4, fx + 12, fy - 2, 3, '#2a1608'); stroke(g, fx - 10, fy - 3, fx + 14, fy + 4, 3, '#2a1608');
  P(g, fx - 6, fy - 12 - fl, 12, 10 + fl, '#f6862a'); P(g, fx - 3, fy - 18 - fl * 2, 6, 8, '#ffd877'); P(g, fx - 1, fy - 22 - fl, 2, 4, '#fff1b8');
  // Bouteilles plantées et un coffre entrouvert
  // Leurs skiffs tirés au bord de l'eau, moteurs relevés (les mêmes que ceux qui abordent les navires du joueur)
  skiffAshore(g, 4, 280, 1); skiffAshore(g, 516, 283, -1);
  for (const bx of [120, 138, 500]) { P(g, bx, 296, 5, 10, SHADOW); P(g, bx + 1, 291, 3, 5, SHADOW); }
  P(g, 80, 292, 30, 14, SHADOW); P(g, 80, 286, 30, 4, SHADOW); P(g, 84, 290, 22, 2, '#ffd877');
  figures(g, t, 304);
  notes(g, t);
}
// B : sur le ponton de leur repaire, tonneaux et lanterne qui se balance.
function paintJetty(g, t) {
  const cx = 300;
  g.drawImage(baked('pir-sky', sky), 0, 0);
  sun(g, t, cx); seaOf(g, t, cx);
  motherShip(g, -18, t);
  // Le ponton : planches qui fuient vers la mer, pieux
  for (let y = 288; y < FH; y++) P(g, 0, y, FW, 1, (y % 6) === 0 ? '#1d1028' : SHADOW);
  for (const px of [20, 160, 300, 440, 580]) P(g, px - 5, 262, 10, 40, SHADOW);
  P(g, 0, 268, FW, 4, SHADOW); // garde-corps de corde tendue
  for (let x = 0; x < FW; x += 2) P(g, x, 272 + Math.round(Math.sin(x * 0.045) * 3), 2, 1, SHADOW);
  // Tonneaux à gauche, une lanterne qui se balance au bout d'une perche
  for (const [bx, by] of [[22, 278], [52, 282], [36, 260]]) { ell(g, bx, by, 13, 15, SHADOW); P(g, bx - 13, by - 6, 26, 1, '#2b1544'); P(g, bx - 13, by + 6, 26, 1, '#2b1544'); }
  P(g, 566, 196, 3, 96, SHADOW); P(g, 540, 196, 28, 3, SHADOW);
  const sw = Math.sin(t * 1.6) * 4, lx = 544 + sw, ly = 214;
  stroke(g, 544, 198, lx, ly - 6, 1, SHADOW);
  g.save(); g.globalCompositeOperation = 'lighter';
  const gr = g.createRadialGradient(lx, ly, 0, lx, ly, 46); gr.addColorStop(0, 'rgba(255,200,110,0.4)'); gr.addColorStop(1, 'rgba(255,200,110,0)');
  g.fillStyle = gr; g.fillRect(lx - 46, ly - 46, 92, 92); g.restore();
  P(g, lx - 4, ly - 6, 9, 12, SHADOW); P(g, lx - 2, ly - 4, 5, 8, '#ffd877'); P(g, lx - 5, ly - 8, 11, 2, SHADOW);
  figures(g, t, 300);
  notes(g, t);
}

const VIEWS = { plage: paintBeach, ponton: paintJetty };
// Sans décor imposé, chaque vague de piraterie tire la plage ou le ponton au hasard (choix du propriétaire, 2026-12-09) :
// le tirage se refait quand le temps de la scène repart de zéro, donc une fois par scène.
let drawn = 'plage', lastT = Infinity;
export function paintPirates(g, t, o = {}) {
  if (t < lastT) drawn = Math.random() < 0.5 ? 'plage' : 'ponton';
  lastT = t;
  g.save(); g.scale(1 / 3, 1 / 3); g.imageSmoothingEnabled = false;
  VIEWS[VIEWS[o.view] ? o.view : drawn](g, t);
  g.restore();
}
