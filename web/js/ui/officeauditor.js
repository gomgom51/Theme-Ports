// L'auditeur des actionnaires (pacte, sim/pact.js) : une compagnie sous surveillance (deux promesses rompues de suite,
// company.pact.watch) l'a debout près de son bureau, planchette noire contre la poitrine, qui note en la regardant ; il s'en va
// à la première promesse tenue (choix du propriétaire 2026-12-19 : « make him stand, taking notes »). C'est la seule personne
// jamais dessinée dans la pièce : costume anthracite, cheveux argent, rasé, bouche pincée (pas de lunettes ni de moustache,
// réservées au banquier des films), planchette noire (le 📋 du jeu est en bois).
import { ramp } from './pixelship.js';
import { bay } from './pixmath.js';

export const AUDITOR = { w: 36, h: 122 }; // sa taille, en pixels du dessin
const SUIT = ramp('#4a4e56'), SKIN = ramp('#dcae8e'), HAIR = ramp('#a4a9ae'), SHOE = ramp('#24252a'), BOARD = ramp('#2a2d33');
const INK = '#15161b', TIE = ['#7a3a44', '#5a2c33', '#3e1d23'], SHIRT = ['#fbfbf8', '#dcdcd6'];

// Sa silhouette, demi-largeur par ligne (0 : le haut du crâne ; 121 : la semelle).
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
const shoulder = (y) => lerp(5, 14.5, Math.sqrt(Math.max(0, (y - 20) / 6)));
const coatHalf = (y) => (y < 26 ? shoulder(y) : y < 46 ? lerp(14.5, 11.5, (y - 26) / 20) : lerp(11.5, 13, (y - 46) / 22));

let sprite = null;
function build() {
  const { w, h } = AUDITOR, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), cx = w / 2, solid = new Uint8Array(w * h);
  const P = (x, y, W, H, col) => { g.fillStyle = col; const X = Math.round(cx + x), Y = Math.round(y); g.fillRect(X, Y, W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (X + i >= 0 && X + i < w && Y + j >= 0 && Y + j < h) solid[(Y + j) * w + X + i] = 1; };
  // Une forme pleine, éclairée de la gauche : cinq tons, tramés entre eux. u : -1 à gauche, 1 à droite.
  const tone = (R, u, x, y, bias = 0) => { const q = Math.max(0, Math.min(3.99, (1 - u) * 1.15 + 0.75 + bias + bay(x + 40, y) - 0.5)); return R[Math.floor(q)]; };
  const span = (y, x0, x1, R, bias = 0) => { for (let x = Math.ceil(x0); x < x1; x++) P(x, y, 1, 1, tone(R, ((x + 0.5 - x0) / (x1 - x0)) * 2 - 1, x, y, bias)); };
  // les souliers, le pantalon et son pli
  for (const s of [-1, 1]) { for (let y = 116; y < 122; y++) { const k = (y - 116) / 5; span(y, s < 0 ? -11 - k : 1, s < 0 ? -1 : 11 + k, SHOE, y === 116 ? 1 : 0); } P(s < 0 ? -9 : 4, 117, 3, 1, SHOE[4]); P(s < 0 ? -12 : 1, 121, 11, 1, SHOE[0]); }
  for (let y = 66; y < 117; y++) {
    const k = (y - 66) / 50, out = lerp(12, 9.5, k), inn = y < 76 ? 0 : lerp(0, 1.6, (y - 76) / 40);
    span(y, -out, -inn, SUIT, -0.25); span(y, inn, out, SUIT, -0.55);
    P(-Math.round(lerp(6, 5.5, k)) - 1, y, 1, 1, SUIT[3]); P(Math.round(lerp(6, 5.5, k)), y, 1, 1, SUIT[2]); P(Math.round(lerp(6, 5.5, k)) + 1, y, 1, 1, SUIT[0]);
  }
  for (let y = 112; y < 116; y++) for (const s of [-1, 1]) if ((y + s) % 3 === 0) P(s < 0 ? -9 : 3, y, 6, 1, SUIT[1]); // le bas casse sur le soulier
  // le veston, ses manches, sa couture d'épaule, sa poche
  for (let y = 20; y < 70; y++) { const H = coatHalf(y); span(y, -H, H, SUIT, y < 23 ? 0.5 : 0); }
  for (let j = 0; j < 7; j++) P(-j * 0.5 - 0.5, 63 + j, Math.max(1, Math.round(j)), 1, SUIT[0]); // les pans s'ouvrent sous le dernier bouton
  for (let y = 27; y < 62; y++) { P(-Math.round(coatHalf(y)) + 4, y, 1, 1, SUIT[1]); P(Math.round(coatHalf(y)) - 5, y, 1, 1, SUIT[0]); }
  P(5, 61, 6, 1, SUIT[0]); P(5, 62, 6, 1, SUIT[3]); P(-10, 61, 5, 1, SUIT[0]); P(-10, 62, 5, 1, SUIT[4]);
  for (let y = 44; y < 64; y++) P(0, y, 1, 1, SUIT[0]); P(-1, 57, 2, 2, INK); P(-1, 57, 1, 1, SUIT[4]);
  // la chemise, la cravate, les revers
  for (let y = 19; y < 44; y++) {
    const H = lerp(4.6, 0.6, (y - 19) / 24);
    for (let x = -Math.round(H); x < Math.round(H); x++) P(x, y, 1, 1, x < 1 ? SHIRT[0] : SHIRT[1]);
    for (let i = 0; i < 4; i++) { P(-Math.round(H) - 1 - i, y + 1, 1, 1, i === 3 ? SUIT[1] : i === 0 ? SUIT[4] : SUIT[3]); P(Math.round(H) + i, y + 1, 1, 1, i === 3 ? SUIT[0] : i === 0 ? SUIT[3] : SUIT[2]); }
  }
  P(-2, 21, 4, 3, TIE[1]); P(-2, 21, 2, 1, TIE[0]); for (let y = 24; y < 45; y++) { const H = y < 38 ? 1 + (y - 24) * 0.05 : 1.6 - (y - 38) * 0.2; P(-Math.round(H), y, Math.max(1, Math.round(H * 2)), 1, y % 5 === 0 ? TIE[0] : TIE[1]); P(Math.round(H) - 1, y, 1, 1, TIE[2]); }
  // le cou, le col dur
  for (let y = 15; y < 20; y++) span(y, -3.6, 3.6, SKIN, -0.9);
  for (let j = 0; j < 4; j++) { P(-5 + j, 18 + j, 2, 2, SHIRT[0]); P(3 - j, 18 + j, 2, 2, SHIRT[1]); }
  // la tête : mâchoire carrée, tempes, oreilles, raie sur le côté
  for (let y = 3; y < 18; y++) { const H = y < 6 ? 6.4 : y < 12 ? 6.6 : lerp(6.6, 3.4, ((y - 12) / 5.5) ** 1.6); span(y, -H, H, SKIN, 0.15); }
  P(-8, 9, 1, 4, SKIN[3]); P(7, 9, 1, 4, SKIN[1]); P(7, 10, 1, 2, SKIN[0]);
  for (let y = 0; y < 5; y++) { const H = [4, 5.6, 6.6, 7, 7][y]; span(y, -H, H, HAIR, 0.3); }
  for (let y = 5; y < 10; y++) { P(-7, y, y < 8 ? 2 : 1, 1, HAIR[y < 8 ? 3 : 2]); P(5 + (y > 7), y, y < 8 ? 2 : 1, 1, HAIR[1]); }
  for (let i = 0; i < 6; i++) { P(-5 + i * 2, 1 + (i % 2), 2, 1, HAIR[4]); P(-2 + i, 4, 1, 1, HAIR[i % 2 ? 1 : 2]); } P(-3, 0, 1, 4, HAIR[1]);
  P(-5, 7, 4, 1, '#6a6d72'); P(1, 7, 4, 1, '#6a6d72'); P(-1, 8, 2, 1, SKIN[1]); // sourcils froncés
  for (const x of [-4, 2]) { P(x, 9, 3, 1, '#f4f0ea'); P(x + 1, 9, 1, 1, '#23262c'); P(x, 10, 3, 1, SKIN[1]); }
  P(0, 9, 1, 3, SKIN[4]); P(1, 9, 1, 4, SKIN[1]); P(-1, 12, 3, 1, SKIN[1]);
  P(-3, 14, 6, 1, '#8c5a4c'); P(-4, 15, 1, 1, SKIN[1]); P(3, 13, 1, 1, SKIN[1]); P(-2, 15, 4, 1, SKIN[3]); // bouche pincée
  P(-5, 12, 1, 2, SKIN[1]); P(4, 12, 1, 2, SKIN[1]);
  // la planchette noire contre la poitrine : pince d'acier, feuille, lignes, une ligne rouge
  P(-4, 33, 17, 23, INK); P(-3, 34, 15, 21, BOARD[2]); P(-3, 34, 15, 1, BOARD[4]); P(11, 34, 1, 21, BOARD[1]); P(-3, 54, 15, 1, BOARD[1]);
  P(-2, 36, 13, 18, '#f4f2ea'); P(10, 36, 1, 18, '#d2ccba'); P(-2, 53, 13, 1, '#d2ccba');
  for (let j = 0; j < 7; j++) P(0, 39 + j * 2, [9, 7, 9, 5, 8, 9, 6][j], 1, j === 4 ? '#c23a42' : '#8a8f96');
  P(1, 32, 7, 3, '#c4ccd4'); P(1, 32, 7, 1, '#f4f7fa'); P(1, 34, 7, 1, '#7a828c'); P(3, 31, 3, 1, '#9aa2ac');
  // la main gauche tient le bord ; l'avant-bras droit remonte vers la feuille, le stylo écrit
  for (let y = 50; y < 57; y++) span(y, 9, 15, SUIT, -0.5); P(9, 49, 5, 1, SHIRT[1]); P(9, 44, 4, 5, SKIN[2]); P(9, 44, 4, 1, SKIN[3]); for (const y of [45, 47]) P(9, y, 4, 1, SKIN[1]);
  for (let i = 0; i < 13; i++) { const x = -15 + i, y = 59 - Math.round(i * 0.85); P(x, y - 3, 1, 7, SUIT[2]); P(x, y - 3, 1, 1, SUIT[4]); P(x, y - 2, 1, 1, SUIT[3]); P(x, y + 2, 1, 1, SUIT[1]); P(x, y + 3, 1, 1, SUIT[0]); }
  P(-3, 45, 2, 6, SHIRT[0]); P(-1, 45, 5, 4, SKIN[2]); P(-1, 45, 4, 1, SKIN[4]); P(0, 48, 4, 1, SKIN[1]); P(3, 46, 1, 2, SKIN[3]);
  for (let i = 0; i < 6; i++) P(2 + i, 46 - i, 1, 1, i > 3 ? '#c4ccd4' : INK);
  // le cerne, comme les meubles de la pièce
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (solid[y * w + x]) continue;
    const at = (a, b) => a >= 0 && b >= 0 && a < w && b < h && solid[b * w + a];
    if (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) { g.fillStyle = INK; g.fillRect(x, y, 1, 1); }
  }
  return c;
}

/** Pose l'auditeur, pieds en (x, y) (pixels du dessin), k pixels d'image par pixel ; light : la lumière de la pièce. */
export function paintAuditor(g, x, y, k, light) {
  sprite ||= build();
  const { w, h } = AUDITOR, X = Math.round(x - w / 2), Y = Math.round(y - h), c = document.createElement('canvas'); c.width = w; c.height = h;
  const q = c.getContext('2d'); q.drawImage(sprite, 0, 0);
  q.globalCompositeOperation = 'multiply'; q.fillStyle = `rgb(${light.map((v) => v * 255).join(',')})`; q.fillRect(0, 0, w, h);
  q.globalCompositeOperation = 'destination-in'; q.drawImage(sprite, 0, 0);
  for (let i = -1; i < 3; i++) { g.fillStyle = `rgba(6, 5, 10, ${0.34 - Math.abs(i) * 0.09})`; const e = 15 - Math.abs(i) * 3; g.fillRect((X + w / 2 - e) * k, (y + i - 1) * k, e * 2 * k + 8, k); } // son ombre au sol
  g.imageSmoothingEnabled = false; g.drawImage(c, X * k, Y * k, w * k, h * k);
}
