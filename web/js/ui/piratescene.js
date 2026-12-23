// Vague de piraterie (événement mondial), en trois plans : la vigie d'un navire marchand entend gronder ; une vraie vague arrive,
// une vingtaine de pirates la surfent dans leurs barques ; et l'écume se retire sur la bande qui fête son butin au soleil
// couchant, vue de dos, en ombres chinoises (choix du propriétaire, 2026-12-09) : on ne voit que des silhouettes, mais quelques
// indices trahissent des pirates : un chapeau bien rond qu'on fait tourner, un crochet et des cheveux longs, un foulard noué avec
// des pendants aux oreilles, un grand capitaine en cape à col montant, un violoneux et son perroquet. Boîte à outils : bigfilm.js.
import { hash, puff } from './pixel.js';
import { GW, GH, grad, bank, calm, path, orb, shine, starry, steam, keep, sheet, smooth, span, vessel, sail, mirror, tint, rim, cloth, frame, dark, lite, bigFilm, SKINS } from './bigfilm.js';
import { MATES, profile, arm, onto, perched, tune, skiff, pirate, pop } from './bigcast.js';
import { palm } from './bigend-ports.js';

const FW = GW, FH = GH, HZ = 196; // ligne d'horizon de la fête
const P = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const SHADOW = '#120b1e', GOLD = '#ffd877', GLINT = '#fff1b8';
// Disque et ellipse pleins, ligne par ligne (bords nets).
function ell(g, cx, cy, rx, ry, c) {
  for (let dy = -ry; dy <= ry; dy++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2))); P(g, cx - w, cy + dy, w * 2 + 1, 1, c); }
}
// Trait épais de pixels.
function stroke(g, x0, y0, x1, y1, w, c) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) P(g, x0 + (x1 - x0) * i / n - w / 2, y0 + (y1 - y0) * i / n - w / 2, w, w, c);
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

// La bande est dessinée sur un calque puis agrandie ×1,5 depuis le sol : de grandes ombres serrées devant le soleil. Le soleil
// ourle d'or leurs têtes et leurs épaules, le feu (ou la lanterne) ourle d'orange ceux de droite.
const K = 1.5;
let layer = null, edge = null;
function figures(g, t, y0) {
  layer ||= sheet(FW, FH, () => {}); edge ||= sheet(FW, FH, () => {});
  const l = layer.getContext('2d'); l.clearRect(0, 0, FW, FH);
  // De gauche à droite, épaule contre épaule
  fiddler(l, 170, y0 + 1, t);
  squeezeMan(l, 216, y0 + 3, t);
  hatMan(l, 260, y0, t);
  hookMan(l, 306, y0 - 1, t);
  scarfMan(l, 354, y0, t);
  thinMan(l, 414, y0 + 2, t);
  const e = edge.getContext('2d'); e.globalCompositeOperation = 'copy'; e.drawImage(layer, 0, 0); e.globalCompositeOperation = 'source-in';
  e.drawImage(keep('pir-rim', () => sheet(FW, FH, (q) => {
    const sun = q.createRadialGradient(300, 190, 20, 300, 190, 200); sun.addColorStop(0, '#fff0b0'); sun.addColorStop(0.45, '#ffb050'); sun.addColorStop(1, '#a8485c'); q.fillStyle = sun; q.fillRect(0, 0, FW, FH);
  })), 0, 0);
  const put = (img, dx, dy) => g.drawImage(img, 0, 0, FW, FH, 300 - 300 * K + dx, y0 - y0 * K + dy, FW * K, FH * K);
  put(edge, 0, -2); put(edge, 1, -1); put(layer, 0, 0);
}
// Notes de musique qui montent dans le ciel (la chanson), en ombres elles aussi.
function notes(g, t) {
  for (let i = 0; i < 5; i++) {
    const p = (t * 0.25 + i / 5) % 1, x = 140 + i * 70 + Math.sin(p * 6 + i) * 10, y = 150 - p * 110;
    if (p > 0.85) continue;
    P(g, x, y, 4, 3, SHADOW); P(g, x + 3, y - 9, 1, 10, SHADOW); P(g, x + 3, y - 9, 4, 2, SHADOW);
  }
}

// ---------- La fête : le ciel, le soleil, le navire pris ----------
const EVE = ['#241246', '#4a1c5e', '#8c2c5c', '#cc4c48', '#f08a3e', '#ffc860', '#ffe49a'], GLOW = ['#ffc070', '#d8585c', '#7c2c60', '#54205a'], DEEP = ['#c8604c', '#7a3a64', '#3c2456', '#1c1436'];
const PREY = { type: 'pc_panamax', art: 'pc_panamax', wear: 0.35, dmg: 0, laden: true, seed: 'prey' }; // le navire marchand : à personne de la partie
const prey = (len) => vessel({}, 0, len, { ship: PREY, color: '#5c6a70', name: false });
function skull(g, x, y, w, h, t) { // le pavillon à tête de mort, hissé sur leur prise
  cloth(g, x, y, w, h, '#17161c', t, { seed: 2 }); const s = h / 14, b = Math.sin(t * 6) * 0.6, q = (a, j, c, d, k) => P(g, x + w * 0.5 + a * s, y + h * 0.5 + j * s + b, Math.max(1, c * s), Math.max(1, d * s), k);
  q(-2.6, -4, 5.2, 4, '#f4f0e4'); q(-1.6, 0, 3.2, 1.6, '#f4f0e4'); q(-1.8, -2.6, 1.3, 1.4, '#17161c'); q(0.5, -2.6, 1.3, 1.4, '#17161c'); for (let i = -4; i <= 4; i++) { q(i, 2 + i * 0.32, 1, 0.9, '#f4f0e4'); q(i, 2 - i * 0.32, 1, 0.9, '#f4f0e4'); }
}
function evening(g, t) {
  const cx = 300, sy = HZ - 16 + Math.min(t, 40) * 0.3;
  g.drawImage(grad(EVE, FW, HZ), 0, 0); starry(g, t, 46, FW, 62);
  shine(g, cx, sy, 300, 170, '#ff9a48', 0.5);
  g.drawImage(bank(811, 420, 66, GLOW, { below: true }), Math.round(-70 - t * 1.6), 44); g.drawImage(bank(815, 380, 54, GLOW, { below: true }), Math.round(320 - t * 1.2), 78); g.drawImage(bank(819, 260, 34, GLOW, { below: true }), Math.round(120 + t), 26);
  g.save(); g.beginPath(); g.rect(0, 0, FW, HZ); g.clip(); orb(g, cx, sy, 48, '#fff6d0', '#ffe08a'); g.restore();
  calm(g, t, HZ, FH, DEEP, ['#f0a070', '#8c4a78'], 150);
  const v = prey(190), img = rim(tint(v.img, v.key, '#1c1030', 0.8, 'source-atop'), `${v.key}pir`, '#ffb060', -1), bx = 604, wl = HZ + 9, fx = bx + v.x(0.95), fy = wl + v.deck(0.95); // leur prise, au mouillage
  sail(g, v, bx, wl, { img }); mirror(g, t, wl, wl + 30, { a: 0.4, x0: 350 }); P(g, fx - 34, fy - 56, 2, 58, SHADOW); skull(g, fx - 34 - 44, fy - 56, 44, 28, t);
  path(g, t, cx, HZ + 1, 300, 40, 90, ['#fff4c8', '#ffd070', '#f08a4c'], 0.75);
}
const sack = (g, x, y, w, h, c) => { P(g, x, y - h, w, h, c); P(g, x, y - h, w, 1, '#ffb060'); P(g, x + w - 1, y - h, 1, h, '#e0783c'); };
const PALM = ['#1a0f28', '#26142f', '#a8483c'];
// A : sur la plage de leur crique, le butin d'un côté, un feu de bois flotté de l'autre.
function paintBeach(g, t) {
  evening(g, t);
  for (let i = 0; i < 3; i++) { const p = (t * 0.3 + i / 3) % 1, a = 0.7 * (1 - p); g.globalAlpha = a; for (let x = 0; x < FW; x += 4) P(g, x, 287 - p * 9 + Math.sin(x * 0.04 + i * 2) * 2, 4, 1, '#ffe0b0'); g.globalAlpha = 1; } // les vagues qui meurent sur le sable
  g.drawImage(keep('pir-sand', () => sheet(FW, 60, (q) => { for (let x = 0; x < FW; x++) { const y = 12 + Math.round(Math.sin(x * 0.012) * 4 + Math.sin(x * 0.05) * 1.5); P(q, x, y, 1, 60, '#2c1830'); P(q, x, y, 1, 1, x % 3 ? '#c8603c' : '#f0a050'); P(q, x, y + 1, 1, 2, '#5c2c40'); } P(q, 0, 26, FW, 40, SHADOW); for (let i = 0; i < 90; i++) P(q, hash(i, 5) % FW, 18 + hash(i, 6) % 34, 2 + i % 5, 1, i % 3 ? '#3c2038' : '#241428'); })), 0, 276);
  palm(g, 26, 294, 150, 26, t, 0, PALM); palm(g, -10, 298, 112, 12, t, 1, PALM);
  skiffAshore(g, 4, 280, 1); skiffAshore(g, 516, 283, -1); // leurs barques tirées au bord de l'eau
  // le butin : des caisses, des sacs, le coffre qui brille
  sack(g, 66, 306, 34, 26, SHADOW); sack(g, 72, 280, 24, 18, SHADOW); sack(g, 104, 308, 22, 16, SHADOW); P(g, 74, 316, 40, 18, '#2a1410'); P(g, 74, 304, 40, 5, '#4a2414'); P(g, 78, 309, 32, 7, GOLD); for (let i = 0; i < 9; i++) P(g, 78 + i * 3.6, 307 - (i * 7) % 4, 3, 3, i % 2 ? GLINT : '#f0b040'); shine(g, 94, 308, 46, 26, '#ffc850', 0.5 + 0.15 * Math.sin(t * 3)); const k = Math.floor(t * 2.4) % 9; P(g, 79 + k * 3.6, 302, 1, 7, '#ffffff'); P(g, 76 + k * 3.6, 305, 7, 1, '#ffffff');
  const fx = 546, fy = 314, fl = Math.floor(t * 8) % 3; // le feu, ses braises
  shine(g, fx, fy - 6, 110, 74, '#ff8a30', 0.5 + 0.08 * Math.sin(t * 11)); stroke(g, fx - 14, fy + 4, fx + 12, fy - 2, 3, '#5a2c14'); stroke(g, fx - 10, fy - 3, fx + 14, fy + 4, 3, '#5a2c14');
  for (let i = 0; i < 26; i++) { const u = (t * 1.4 + i / 26) % 1, r = (1 - u) * 9; P(g, fx + Math.sin(i * 5 + t * 4) * (1 - u) * 8 - r / 2, fy - 2 - u * (34 + fl * 2), r, r, u < 0.3 ? '#fff1b8' : u < 0.6 ? '#ffc850' : '#f0702a'); } for (let i = 0; i < 9; i++) { const u = (t * 0.45 + i / 9) % 1; P(g, fx + Math.sin(i * 3 + u * 7) * 14, fy - 30 - u * 90, 2, 2, u < 0.6 ? '#ffb050' : '#a8483c'); }
  figures(g, t, 304);
  notes(g, t);
}
// B : sur le ponton de leur repaire, tonneaux et lanterne qui se balance.
function paintJetty(g, t) {
  evening(g, t);
  g.drawImage(keep('pir-jetty', () => sheet(FW, 80, (q) => { for (const x of [20, 160, 300, 440, 580]) { P(q, x - 5, 6, 10, 40, SHADOW); P(q, x - 5, 6, 10, 1, '#ffb060'); } for (let y = 30; y < 80; y++) P(q, 0, y, FW, 1, y === 30 ? '#c8603c' : (y % 7) === 0 ? '#3c2038' : SHADOW); for (let i = 0; i < 40; i++) P(q, hash(i, 9) % FW, 30 + (hash(i, 8) % 7) * 7, 1, 7, '#3c2038'); })), 0, 256);
  P(g, 0, 268, FW, 3, SHADOW); for (let x = 0; x < FW; x += 2) P(g, x, 272 + Math.round(Math.sin(x * 0.045) * 3), 2, 1, SHADOW); // garde-corps de corde tendue
  for (const [bx, by] of [[22, 278], [52, 282], [36, 254]]) { ell(g, bx, by, 13, 15, SHADOW); P(g, bx - 9, by - 15, 19, 1, '#ffb060'); P(g, bx - 13, by - 6, 26, 1, '#5c2c40'); P(g, bx - 13, by + 6, 26, 1, '#5c2c40'); }
  sack(g, 74, 304, 30, 24, SHADOW); sack(g, 80, 280, 20, 14, SHADOW);
  P(g, 566, 196, 3, 96, SHADOW); P(g, 540, 196, 28, 3, SHADOW);
  const sw = Math.sin(t * 1.6) * 4, lx = 544 + sw, ly = 214;
  stroke(g, 544, 198, lx, ly - 6, 1, SHADOW); shine(g, lx, ly, 90, 80, '#ffc060', 0.6);
  P(g, lx - 4, ly - 6, 9, 12, SHADOW); P(g, lx - 2, ly - 4, 5, 8, GLINT); P(g, lx - 5, ly - 8, 11, 2, SHADOW);
  figures(g, t, 300);
  notes(g, t);
}

// ---------- 1 : la vigie ----------
const PW = { rumble: 1.1, up: 1.5, down: 2.7, wave: 3.5, wash: 6.7, ebb: 7.2, end: 10.6 };
const NOON = ['#3a78b8', '#7cb0cc', '#e8c89c', '#ffdc94'], TIDE = ['#74b4b8', '#3c809c', '#1f5478'], SPARK = ['#fff0c8', '#9cd0d4'];
function lookout(g, t) {
  const far = 172, shake = t > PW.rumble ? Math.min(1, (t - PW.rumble) / 1.6) : 0, jolt = Math.floor(t * 22) % 2 ? Math.round(shake * 2) : 0;
  g.save(); g.translate(0, jolt);
  g.drawImage(grad(NOON, FW, far + 4), 0, -4); orb(g, 496, 118, 18, '#fffbe4', '#ffeeb0'); shine(g, 496, 118, 230, 140, '#ffdc90', 0.4); g.drawImage(bank(831, 330, 60, ['#fff4dc', '#f4d4b0', '#d0a8a0', '#a08c9c']), Math.round(40 - t * 3), 30);
  calm(g, t, far, FH + 4, TIDE, SPARK, 120); path(g, t, 496, far, 300, 14, 60, ['#fffbe0', '#ffe49a'], 0.6);
  // l'aileron de passerelle : le garde-corps, la lisse de bois
  P(g, 0, 236, FW, 9, '#c89058'); P(g, 0, 236, FW, 2, '#f0c890'); P(g, 0, 245, FW, 3, '#6c4428'); P(g, 0, 248, FW, 100, '#e4e4dc'); P(g, 0, 248, FW, 3, '#a8a8a0'); for (let x = 38; x < FW; x += 124) { P(g, x, 252, 2, 90, '#b8b8b0'); for (let j = 0; j < 4; j++) P(g, x + 5, 262 + j * 20, 2, 2, '#9c9c94'); }
  const cup = Math.round(Math.abs(Math.sin(t * 40)) * shake * 3); P(g, 392, 214 - cup, 20, 22, '#f8f8f4'); P(g, 392, 214 - cup, 20, 3, '#6a4020'); P(g, 412, 219 - cup, 5, 11, '#d8d8d4'); if (shake > 0) for (let i = 0; i < 4; i++) { const u = (t * 2.2 + i / 4) % 1; P(g, 398 + i * 4, 210 - Math.sin(u * 3.1) * 16 * shake, 2, 2, '#6a4020'); } // son café qui tremble
  const off = Math.max(0, t - PW.rumble - 0.25); perched(g, 500 - off * 240, 237 - off * off * 190, 3.4, { d: -1, wide: t > PW.rumble, cry: off > 0 ? 1 : 0, flap: off > 0 ? (Math.floor(t * 12) % 2 ? 1 : 0.4) : 0, blink: Math.sin(t * 2) > 0.95 }); // la mouette ne reste pas
  // lui, de profil, tourné vers le large
  const M = MATES[0], S = SKINS[M.k], x = 190, y = 372, s = 8.6, glass = smooth(span(t, PW.up, PW.up + 0.3)) * (1 - smooth(span(t, PW.down, PW.down + 0.25))), shock = smooth(span(t, PW.down + 0.2, PW.down + 0.4)), Q = (a, b, w, h, c) => P(g, x + a * s, y + b * s, w * s, h * s, c);
  Q(-3.4, -16.6, 7, 17, M.coat); Q(-3.4, -16.6, 1.6, 17, dark(M.coat, 0.75)); Q(2, -16, 1.4, 16, lite(M.coat, 0.2)); Q(-1.8, -17.8, 3.8, 1.8, lite(M.coat, 0.12)); for (let j = 0; j < 5; j++) Q(-1.8, -14 + j * 2.4, 3.8, 0.3, dark(M.coat, 0.8));
  profile(g, x, y, s, 1, S, 0); const hop = shock * (1.4 - Math.min(1, (t - PW.down) * 0.6)) * 2; Q(-2.7, -25.6 - hop, 5.4, 2.8, M.hatC); Q(-2.9, -23.2 - hop, 5.8, 1.1, dark(M.hatC, 0.75)); Q(-0.7, -26.6 - hop, 1.4, 1.2, lite(M.hatC, 0.3));
  if (shock > 0) { Q(1, -22.4, 1.9, 2.3, '#ffffff'); Q(2.2, -21.7, 0.8, 1.1, '#14161c'); Q(1, -19.2, 1.7, 1.7, '#5a1a18'); }
  const cy = Math.round(y - 21.1 * s), X = x + 2.6 * s, tube = (a, b, h, c) => { const q = Math.round(cy - h / 2); P(g, X + a, q, b - a, h, c); P(g, X + a, q + 2, b - a, 3, lite(c, 0.5)); P(g, X + a, q + h - 4, b - a, 4, dark(c, 0.7)); };
  if (glass > 0.5) { arm(g, x + 4, y - 14.6 * s, X + 96, cy + 12, 19, dark(M.coat, 0.8), S); tube(0, 44, 13, '#a87c3c'); tube(42, 100, 18, '#c89a50'); tube(98, 164, 24, '#e0b868'); for (const [a, h] of [[2, 17], [44, 22], [100, 27], [160, 30]]) tube(a, a + 6, h, '#8a6028'); arm(g, x - 10, y - 14.4 * s, X + 34, cy + 11, 20, lite(M.coat, 0.12), S); }
  else { const dn = shock > 0 ? 1 : 0; arm(g, x - 8, y - 14.4 * s, x + (dn ? 70 : 96), dn ? 262 : 230, 20, lite(M.coat, 0.12), S); if (!dn) P(g, x + 92, 226, 40, 11, '#c89a50'); else { P(g, x + 62, 262, 13, 60, '#c89a50'); P(g, x + 60, 262, 17, 6, '#8a6028'); } }
  if (t < PW.rumble) tune(g, t, x + 44, cy + 6); if (shock > 0.4) pop(g, x + 76, cy - 44, 3, '#ffffff');
  g.restore();
  const sh = smooth(span(t, PW.down + 0.1, PW.wave)); if (sh > 0) { g.globalAlpha = 0.5; const e = FW - sh * 660; for (let y0 = 0; y0 < FH; y0 += 2) { const l = Math.round(e + Math.sin(y0 / 40 + t * 3) * 14 + ((y0 - 90) / 26) ** 2); if (l < FW) P(g, Math.max(0, l), y0, FW - Math.max(0, l), 2, '#0c2440'); } g.globalAlpha = 1; } // son ombre, d'abord
}

// ---------- 2 : la vague, et ceux qui la surfent ----------
const board = (i, f) => keep(`pir-bd${i}|${f}`, () => sheet(120, 90, (q) => skiff(q, 58, 62, 2.4, f * 0.26, i, -1))); // une barque et ses hommes, cap à gauche
const BANDS = ['#a4e8d4', '#5cc4bc', '#3a9cac', '#2a7c98', '#205f82', '#194a6c', '#143a5a', '#102c48'];
function breaker(g, t) {
  const k = t - PW.wave, cx = 640 - smooth(span(k, 0, 3.2)) * 330 - Math.max(0, k - 2.6) * 190, H = 104 + 72 * smooth(span(k, 0, 2.4)), base = 268, far = 172;
  g.drawImage(grad(NOON, FW, far), 0, 0); orb(g, 496, 118, 18, '#fffbe4', '#ffeeb0'); shine(g, 496, 118, 230, 140, '#ffdc90', 0.4); g.drawImage(bank(831, 330, 60, ['#fff4dc', '#f4d4b0', '#d0a8a0', '#a08c9c']), Math.round(20 - t * 3), 30);
  calm(g, t, far, FH, TIDE, SPARK, 120);
  const top = (x) => { const u = x - cx; return base - H * (u < 0 ? Math.exp(-((-u / 62) ** 1.15)) : 0.62 + 0.38 * Math.exp(-((u / 120) ** 2)) + 0.03 * Math.sin(u / 26 - t * 3)) - Math.sin(x / 40 + t * 2) * 3; };
  // le navire marchand : la vague le soulève par l'étrave
  const v = prey(250), bx = 292 - Math.max(0, k - 0.8) * 16, lift = Math.max(0, base - 26 - top(bx)), wl = 236 - lift * 0.3, pitch = -Math.min(0.32, lift / 170); if (v.funnel) steam(g, t, bx + v.funnel[0], wl + v.funnel[1], { n: 7, rise: 34, drift: -20, r1: 9, c: '#5c5650' });
  sail(g, v, bx, wl, { pitch }); foam(g, bx, wl + 2, v.len);
  const r = 26 + 16 * smooth(span(k, 0.4, 2.4)), cy = base - H; for (let j = 0; j < r * 1.9; j += 2) { const h = Math.sqrt(Math.max(0, 1 - (j / (r * 0.95) - 1) ** 2)) * r * 1.4; P(g, cx - 6 - h, cy + 6 + j, h * 2, 2, j < r * 0.5 ? '#2a7c98' : j < r * 1.2 ? '#1f6484' : '#2f8ca0'); } // le creux du rouleau
  // le corps de la vague : des bandes qui suivent son galbe et se resserrent au pied
  for (let x = 0; x < FW; x += 2) {
    const y = top(x), u = x - cx, foot = Math.min(FH, Math.round(base + 2 + Math.max(0, x - cx + 190) * 0.42 + Math.sin(x / 17 + t * 2) * 2)), dp = Math.max(3, (Math.min(foot, base + 34) - y) / 7.2); if (y > foot - 5 || u < -205) continue;
    for (let j = 0; j < 8; j++) { const a = Math.round(y + j * dp + (j ? Math.sin(x / 34 + j * 1.7 + t * 1.6) * 2.4 : 0)); if (a < foot) P(g, x, a, 2, j === 7 ? foot - a : Math.min(foot - a, dp + 5), BANDS[j]); }
    if (foot < FH) P(g, x, foot - 2, 2, 3 + (hash(x, Math.floor(t * 6)) % 3), '#e8fcf8');
    for (let j = 1; j < 7; j += 1) { const a = y + j * dp + Math.sin(x / 34 + j * 1.7 + t * 1.6) * 2.4, f = hash(Math.floor((x - cx - t * 40) / 9) + 400, j); if (f % 3 === 0) P(g, x, a, 2, 1, '#d8fcf0'); }
    if (u > -70) P(g, x, y - 1, 2, 3, '#f4fffa');
  }
  // les barques : quatre sur la face, les autres sur la crête et derrière
  const at = (d, i, lift0 = 0) => { const x = cx + d + Math.sin(t * 1.7 + i * 2) * 5, y = top(x), a = Math.atan2(top(x + 9) - top(x - 9), 18); if (x > FW + 70 || y > base + 10) return; g.save(); g.translate(Math.round(x), Math.round(y + 3 - lift0)); g.rotate(Math.max(-0.95, Math.min(0.95, a))); g.drawImage(board(i % 6, Math.floor(t * 9 + i) % 4), -58, -64); g.restore(); };
  for (const [d, i] of [[330, 7], [262, 1], [194, 4], [126, 2]]) at(d, i); lip(g, t, cx, cy, r); for (const [d, i] of [[58, 3], [-34, 0], [-84, 5]]) at(d, i);
  { const x = cx + 6, y = top(x) - 2; pirate(g, x, y + 4, 2.7, 0, { grin: true, cap: true, arms: [0.8, 2.5 + Math.sin(t * 9) * 0.2] }); P(g, x + 17, y - 104, 4, 36, '#e8eef4'); P(g, x + 13, y - 70, 12, 4, '#c89a3a'); } // le chef, debout sur la crête, sabre au clair
  for (const [d, i, y0] of [[-190, 2, 296], [-120, 4, 318], [90, 1, 312], [210, 5, 300], [330, 3, 322]]) { const x = cx + d - k * 14; if (x > -60 && x < FW + 60) g.drawImage(board(i, Math.floor(t * 9 + i) % 4), Math.round(x - 58), Math.round(y0 - 62 + Math.sin(t * 5 + i) * 2)); }
}
function foam(g, x, y, len) { for (let i = 0; i < len / 6; i++) P(g, x - i * 6 - (hash(i, 3) % 4), y + (i % 3), 4, 1, '#f0fcf8'); }
// La lèvre qui déferle : une langue d'eau qui s'enroule, ses griffes d'écume.
function lip(g, t, cx, cy, r) {
  for (let i = 0; i <= 40; i++) { const q = i / 40, a = -Math.PI / 2 - q * 2.5, w = (1 - q * 0.75) * 24, X = cx - 6 + Math.cos(a) * r * 1.5, Y = cy + r + Math.sin(a) * r; P(g, X - w / 2, Y - w / 2 + 4, w, w, q < 0.5 ? '#3a9cac' : '#5cc4bc'); }
  for (let i = 0; i <= 26; i++) { const q = i / 26, a = -Math.PI / 2 - q * 2.6, X = cx - 6 + Math.cos(a) * (r * 1.5 + 6), Y = cy + r + Math.sin(a) * (r + 6); puff(g, X + Math.sin(t * 7 + i) * 2, Y, 4 + q * 5 + (i % 3), '#ffffff', '#e4fff8', 0.05); if (q > 0.3) puff(g, X + 5 - Math.sin(i * 3 + t * 5) * 7, Y + 7 + (i % 4) * 3, 3 + i % 3, '#f4fffa', '#c8f4ec', 0.15); }
  for (let i = 0; i < 44; i++) { const u = (t * 1.5 + i / 44) % 1; P(g, cx - r * 1.5 - u * 90 + Math.sin(i * 9) * 30, cy + 4 + Math.sin(i * 5) * 26 - Math.sin(u * 3.1) * 26 + u * 40, 2 + i % 3, 2 + i % 3, i % 3 ? '#ffffff' : '#b8f0e8'); }
}
// L'écume qui couvre tout, puis se retire vers le sable.
function washed(g, t) {
  const inn = smooth(span(t, PW.wash - 0.45, PW.wash)), out = smooth(span(t, PW.ebb, PW.ebb + 1.3)); if (inn <= 0 || out >= 1) return;
  for (let x = 0; x < FW; x += 4) {
    const w = Math.sin(x / 38) * 10 + Math.sin(x / 13 + 2) * 5 + (hash(x, 7) % 7), y0 = out > 0 ? out * 350 + w - 24 : -4, y1 = out > 0 ? FH : FH; if (inn < 1 && x < FW - inn * 700 + Math.sin(t * 20 + x) * 8) continue;
    P(g, x, y0, 4, y1 - y0, '#f4fffa'); if (out > 0) P(g, x, y0 - 2, 4, 3, '#ffe8c8');
  }
  for (let i = 0; i < 90; i++) { const x = hash(i, 31) % FW, y = hash(i, 32) % FH; if (x > FW - inn * 700 && y > out * 350) puff(g, x, y + out * 40, 7 + i % 9, i % 2 ? '#ffffff' : '#dcf4f0', '#c8ece8', 0.3); }
}

const VIEWS = { plage: paintBeach, ponton: paintJetty };
// Sans décor imposé, chaque vague de piraterie tire la plage ou le ponton au hasard (choix du propriétaire, 2026-12-09) :
// le tirage se refait quand le temps de la scène repart de zéro, donc une fois par scène.
let drawn = 'plage', lastT = Infinity;
export const paintPirates = bigFilm((g, t, o) => {
  if (t < lastT) drawn = Math.random() < 0.5 ? 'plage' : 'ponton';
  lastT = t;
  if (t < PW.wave) lookout(g, t);
  else if (t < PW.wash) breaker(g, t);
  else { // la fête ; on part du crochet et du soleil, on recule
    const z = 1 + 0.5 * (1 - smooth(span(t, PW.ebb + 0.3, PW.end))), [c] = onto(0, (q) => VIEWS[VIEWS[o.view] ? o.view : drawn](q, t));
    g.drawImage(c, Math.round(300 - 300 * z), Math.round(190 - 190 * z), Math.round(FW * z), Math.round(FH * z));
  }
  washed(g, t); frame(g, 0.45);
});
