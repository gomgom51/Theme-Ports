// Le vote des actionnaires sur une offre de rachat (demande du propriétaire, 2026-12-17 : « animations for this
// shareholder vote verdict » ; les deux films retenus, joués l'un après l'autre : nextVoteStyle). Pixel art épais,
// 200 × 112, comme les autres films. Jamais de texte.
//  'hands' — « À main levée » : la salle du conseil de la compagnie visée, boiseries, portraits des fondateurs,
//    suspensions (pas de fenêtre ni de table en perspective : ce n'est pas le conseil maritime). Le président ouvre le
//    pli scellé aux couleurs de l'acheteur ; la caméra glisse le long de la table (× 2) : main levée pour, bras croisés
//    contre ; deux coups de marteau. Acceptée : le pavillon de la compagnie s'enroule, celui de l'acheteur se déroule,
//    confettis ; refusée : le président déchire la lettre, les morceaux de papier tombent sur la table.
//  'balls' — « Boules blanches, boules noires » : le siège de la compagnie visée sur le quai, au crépuscule ; ses
//    actionnaires arrivent (taxi, à pied). Dedans, chacun glisse une boule dans l'urne de laiton, blanche pour, noire
//    contre, et l'on compte sur le plateau. La nuit tombée : acceptée, le pavillon descend du toit, celui de l'acheteur
//    monte, feu d'artifice à ses couleurs ; refusée, la salle s'éteint, il pleut, ils repartent sous leurs parapluies.
// o.variant = { style, yes, votes: [bool…] (voteBallots), buyer: { color, logo }, target: { color, logo } }.
import { W, H, hash, clamp01, ease, R, bands, sea, stars, rain, NIGHT } from './pixel.js';
import { logoMask } from './officepx.js';
import { isLightColor } from './logos.js';

export const VOTE_LOOP = [7.2, 9.2];
const CUT = [2.6, 4.8];
const SKIN = ['#e8b98f', '#a86f4c', '#f0c8a0', '#8d5a3b', '#c68a5e', '#e0aa80', '#d9a07a'];
const SUIT = ['#2b2f3a', '#22304a', '#4a4f5a', '#3e3328', '#2f3d34', '#33283a', '#1f2430'];
const TIE = ['#a33a2c', '#c9a24a', '#2f5d8a', '#6b4a8a', '#3f7f5a', '#8a2b3b'];
const HAIR = ['#2a2018', '#9a9a9a', '#e0e0e0', '#5a3a22', '#141414', '#c89a4a'];
const GOLD = '#f2cf4a', GOLD_D = '#c9a24a', PAPER = '#f1ead8', PAPER_D = '#d8cfb8', INK = '#1a1a1a', LIT = '#f3d07a';
const RIVAL = '#7f8c8d';

// Le film suivant : l'un, puis l'autre (le premier tiré au sort).
let lastStyle = null;
export function nextVoteStyle() {
  lastStyle = lastStyle === 'hands' ? 'balls' : lastStyle === 'balls' ? 'hands' : (Math.random() < 0.5 ? 'hands' : 'balls');
  return lastStyle;
}
// Les bulletins de n votants : la part de « pour » suit la chance du vote (une offre à 55 % donne un vote serré), la
// majorité suit toujours le verdict ; l'ordre est tiré de seed (le même film pour la même offre).
export function voteBallots(n, p, yes, seed = 0) {
  let k = Math.round(p * n + ((hash(seed, 3) % 3) - 1) * 0.6);
  k = yes ? Math.max(Math.floor(n / 2) + 1, Math.min(n, k)) : Math.min(Math.floor(n / 2), Math.max(0, k));
  const out = Array.from({ length: n }, (_, i) => i < k);
  for (let i = n - 1; i > 0; i--) { const j = hash(seed, i) % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
function glow(g, x, y, r, rgbS, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgbS},${a})`); gr.addColorStop(1, `rgba(${rgbS},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
// L'emblème d'une compagnie (logoMask) posé en (x, y), centré sur une largeur w.
function emblem(g, logo, size, x, y, w, c) {
  const m = logoMask(logo, size), ink = isLightColor(c) ? INK : '#ffffff';
  if (m) m.forEach((row, j) => row.forEach((on, i) => { if (on) R(g, x + Math.round((w - row.length) / 2) + i, y + j, 1, 1, ink); }));
}
// Le pavillon de maison accroché au mur, à sa tringle de laiton ; shown : part déroulée (1 = tout), le rouleau en bas.
function banner(g, x, y, w, h, co, shown) {
  const hh = Math.round(h * clamp01(shown));
  R(g, x - 4, y - 2, w + 8, 2, GOLD_D); R(g, x - 5, y - 3, 2, 3, GOLD); R(g, x + w + 3, y - 3, 2, 3, GOLD);
  if (hh > 0) {
    R(g, x, y, w, hh, co.color); R(g, x, y, w, 1, 'rgba(255,255,255,0.25)'); R(g, x + w - 1, y, 1, hh, 'rgba(0,0,0,0.2)');
    const m = logoMask(co.logo, h - 6), ink = isLightColor(co.color) ? INK : '#ffffff';
    if (m) m.forEach((row, j) => { if (3 + j < hh - 1) row.forEach((on, i) => { if (on) R(g, x + Math.round((w - row.length) / 2) + i, y + 3 + j, 1, 1, ink); }); });
    if (shown >= 1) for (let i = 1; i < w; i += 2) R(g, x + i, y + h, 1, 2, GOLD); // la frange
  }
  if (shown < 1 && shown > 0) { R(g, x - 1, y + hh - 1, w + 2, 3, shade(co.color, 0.7)); R(g, x - 1, y + hh - 1, w + 2, 1, shade(co.color, 1.15)); }
}
// Le pavillon qui flotte en tête de mât (hampe à gauche).
function flag(g, x, y, co, t, w = 24, h = 15) {
  const m = logoMask(co.logo, h - 3), ink = isLightColor(co.color) ? INK : '#ffffff';
  const mx = m ? Math.round((w - m[0].length) / 2) : 0;
  for (let i = 0; i < w; i++) {
    const dy = Math.round(Math.sin(t * 6 - i * 0.5) * (i / w) * 1.6);
    R(g, x + i, y + dy, 1, h, co.color); R(g, x + i, y + dy + h - 1, 1, 1, shade(co.color, 0.75));
    if (m) { const col = i - mx; if (col >= 0 && col < m[0].length) m.forEach((row, j) => { if (row[col]) R(g, x + i, y + dy + 1 + j, 1, 1, ink); }); }
  }
}

// =============== « À main levée » ===============
const SEATS = [24, 46, 68, 132, 154, 176];

// Un portrait de fondateur dans son cadre doré : un vieux capitaine à barbe blanche, ou une armatrice au chignon.
function portrait(g, x, y, k) {
  R(g, x - 2, y - 2, 30, 36, GOLD_D); R(g, x - 1, y - 1, 28, 34, '#8a6a2a'); R(g, x - 2, y - 2, 30, 1, GOLD);
  g.drawImage(bands('vote-portrait', ['#3a2e20', '#2a2218', '#1e1810'], 32), 0, 0, 26, 32, x, y, 26, 32);
  const skin = k ? '#e0aa80' : '#d9a07a';
  R(g, x + 5, y + 22, 16, 10, k ? '#2a1a2a' : '#1a1e2a'); R(g, x + 11, y + 22, 4, 3, '#ececec'); // l'habit, le col
  R(g, x + 9, y + 10, 8, 11, skin); R(g, x + 12, y + 21, 2, 1, shade(skin, 0.8));
  R(g, x + 10, y + 14, 1, 1, INK); R(g, x + 15, y + 14, 1, 1, INK);
  if (k === 0) { // le capitaine : casquette, favoris et barbe blanche
    R(g, x + 8, y + 7, 10, 3, '#1a1e2a'); R(g, x + 8, y + 9, 10, 1, GOLD_D); R(g, x + 7, y + 10, 2, 1, '#1a1e2a');
    R(g, x + 9, y + 11, 1, 5, '#e8e8e8'); R(g, x + 16, y + 11, 1, 5, '#e8e8e8'); R(g, x + 9, y + 16, 8, 5, '#e8e8e8'); R(g, x + 11, y + 17, 4, 1, shade(skin, 0.7));
  } else { // l'armatrice : chignon, collier de perles
    R(g, x + 8, y + 8, 10, 3, '#2a2018'); R(g, x + 11, y + 5, 4, 3, '#2a2018'); R(g, x + 8, y + 11, 1, 5, '#2a2018'); R(g, x + 17, y + 11, 1, 5, '#2a2018');
    R(g, x + 12, y + 18, 2, 1, '#9a4a3a'); for (let i = 0; i < 5; i++) R(g, x + 10 + i * 1.5, y + 24 + (i % 2), 1, 1, '#f4f0e0');
  }
  R(g, x + 1, y + 1, 1, 6, 'rgba(255,240,200,0.12)'); // le vernis
}
// Une suspension de laiton au-dessus de la table, et sa lumière.
function pendant(g, x) {
  R(g, x, 3, 1, 14, '#2e1c12'); R(g, x - 5, 17, 11, 2, '#c99a2c'); R(g, x - 4, 16, 9, 1, '#e3b440'); R(g, x - 6, 19, 13, 1, '#8a6418');
  R(g, x - 1, 20, 3, 1, '#fff3c4'); glow(g, x, 22, 22, '255,214,140', 0.3);
}
function room(g, o, swap) {
  R(g, 0, 0, W, 72, '#4a2d1d');
  for (let x = 0; x < W; x += 25) { R(g, x, 4, 1, 68, '#3a2216'); R(g, x + 1, 4, 1, 68, '#5c3a26'); }
  R(g, 0, 0, W, 3, '#2e1c12'); R(g, 0, 3, W, 1, GOLD_D); R(g, 0, 50, W, 1, '#5c3a26'); R(g, 0, 51, W, 1, '#3a2216');
  portrait(g, 18, 12, 0); portrait(g, 156, 12, 1);
  const [down, up] = swap;
  if (up > 0) banner(g, 84, 12, 32, 26, o.buyer, up);
  else banner(g, 84, 12, 32, 26, o.target, 1 - down);
  pendant(g, 58); pendant(g, 142);
}
// Un actionnaire assis, centré en c. pose : 'rest' | 'up' (main levée, p = 0..1) | 'fold' (bras croisés) | 'clap' | 'shrug'.
function sitter(g, c, k, pose, p, t, look = 0, mood = 0) {
  const skin = SKIN[(k * 2 + 1) % SKIN.length], suit = SUIT[k], hair = HAIR[k];
  R(g, c - 7, 46, 14, 26, '#2a1a12'); R(g, c - 6, 45, 12, 1, '#2a1a12'); R(g, c - 6, 47, 1, 1, GOLD_D); R(g, c + 5, 47, 1, 1, GOLD_D); // le fauteuil
  const nod = pose === 'fold' && mood ? Math.floor(t * 3 + k) % 2 : 0;
  R(g, c - 5, 61, 10, 11, suit); R(g, c - 5, 61, 1, 1, '#2a1a12'); R(g, c + 4, 61, 1, 1, '#2a1a12');
  R(g, c - 1, 61, 3, 3, '#ececec'); R(g, c, 62, 1, 6, TIE[k]); R(g, c - 2, 61, 1, 4, shade(suit, 1.35)); R(g, c + 2, 61, 1, 4, shade(suit, 1.35));
  R(g, c - 1, 60, 3, 1, shade(skin, 0.85));
  const hy = 53 + nod;
  R(g, c - 3, hy, 6, 7, skin);
  const style = k % 6;
  if (style === 0) { R(g, c - 3, hy - 1, 6, 2, hair); R(g, c - 3, hy + 1, 1, 2, hair); R(g, c + 2, hy + 1, 1, 2, hair); }
  else if (style === 1) { R(g, c - 3, hy + 1, 1, 3, hair); R(g, c + 2, hy + 1, 1, 3, hair); R(g, c - 2, hy, 4, 1, shade(skin, 1.08)); }
  else if (style === 2) { R(g, c - 3, hy - 1, 6, 2, hair); R(g, c - 1, hy - 3, 2, 2, hair); R(g, c - 3, hy + 1, 1, 4, hair); R(g, c + 2, hy + 1, 1, 4, hair); }
  else if (style === 3) { R(g, c - 3, hy - 1, 6, 2, hair); R(g, c - 3, hy + 1, 2, 1, hair); }
  else if (style === 4) { R(g, c - 3, hy - 1, 6, 1, hair); R(g, c - 3, hy + 5, 6, 2, hair); }
  else { R(g, c - 3, hy - 1, 6, 2, hair); R(g, c - 4, hy, 1, 7, hair); R(g, c + 3, hy, 1, 7, hair); }
  const blink = (hash(k, Math.floor(t * 1.3)) % 9) === 0;
  if (style === 1) { R(g, c - 3, hy + 3, 2, 1, '#dfe6ea'); R(g, c + 1, hy + 3, 2, 1, '#dfe6ea'); R(g, c - 1, hy + 3, 2, 1, '#5a5a5a'); }
  else if (!blink) { R(g, c - 2 + look, hy + 3, 1, 1, INK); R(g, c + 1 + look, hy + 3, 1, 1, INK); }
  if (style !== 4) {
    if (mood > 0) { R(g, c - 2, hy + 5, 1, 1, shade(skin, 0.6)); R(g, c + 1, hy + 5, 1, 1, shade(skin, 0.6)); R(g, c - 1, hy + 6, 2, 1, shade(skin, 0.6)); }
    else R(g, c - 1, hy + 5, 2, 1, shade(skin, 0.6));
  }
  if (pose === 'up') { // la main levée, qui monte avec p
    const top = Math.round(60 - 14 * ease(p)), arm = shade(suit, 1.6);
    R(g, c - 7, 64, 2, 8, suit); R(g, c - 7, 71, 3, 1, skin);
    R(g, c + 5, top, 2, 63 - top, arm); R(g, c + 7, top, 1, 63 - top, shade(suit, 1.2)); R(g, c + 5, top - 1, 3, 1, '#ececec');
    R(g, c + 5, top - 4, 3, 3, skin); R(g, c + 4, top - 3, 1, 1, skin); R(g, c + 5, top - 5, 1, 1, skin); R(g, c + 7, top - 5, 1, 1, skin);
  } else if (pose === 'fold') { // les bras croisés
    const fa = shade(suit, 1.55);
    R(g, c - 6, 64, 1, 5, suit); R(g, c + 5, 64, 1, 5, suit);
    R(g, c - 5, 65, 10, 3, fa); R(g, c - 5, 65, 10, 1, shade(suit, 1.8)); R(g, c - 5, 67, 10, 1, shade(suit, 1.1)); R(g, c - 6, 66, 2, 2, skin); R(g, c + 4, 65, 2, 2, skin);
  } else if (pose === 'clap') { // on applaudit, à hauteur du visage
    const f = Math.floor(t * 7 + k) % 2, fa = shade(suit, 1.55);
    R(g, c - 5, 61, 2, 4, fa); R(g, c + 3, 61, 2, 4, fa);
    if (f) { R(g, c - 2, 58, 2, 3, skin); R(g, c, 58, 2, 3, shade(skin, 0.9)); } else { R(g, c - 4, 58, 2, 3, skin); R(g, c + 2, 58, 2, 3, skin); }
  } else if (pose === 'shrug') {
    const fa = shade(suit, 1.2);
    R(g, c - 8, 63, 3, 2, fa); R(g, c + 5, 63, 3, 2, fa); R(g, c - 9, 62, 1, 2, skin); R(g, c + 8, 62, 1, 2, skin);
  } else { R(g, c - 7, 64, 2, 8, suit); R(g, c - 7, 71, 3, 1, skin); R(g, c + 5, 64, 2, 8, suit); R(g, c + 4, 71, 3, 1, skin); }
}
// La table vue de face : plateau, tablier à panneaux, tapis rouge ; un papier et un verre d'eau devant chacun.
function table(g) {
  R(g, 0, 72, W, 8, '#8a5634'); R(g, 0, 72, W, 1, '#6e4228'); R(g, 0, 79, W, 1, '#b07a4c');
  for (let x = 6; x < W; x += 31) R(g, x, 74, 30, 1, 'rgba(255,230,190,0.07)');
  R(g, 0, 80, W, 20, '#5b3420');
  for (let x = 0; x < W; x += 40) { R(g, x, 82, 1, 16, '#4a2a18'); R(g, x + 1, 82, 1, 16, '#6b4026'); }
  R(g, 0, 99, W, 1, '#3a2014');
  R(g, 0, 100, W, 12, '#5e1f24');
  for (let i = 0; i < 40; i++) { const hv = hash(i, 77); R(g, hv % W, 101 + (hv >>> 8) % 10, 1, 1, i % 7 ? '#6e2a2e' : GOLD_D); }
  for (const c of SEATS) {
    R(g, c - 5, 74, 7, 3, PAPER); R(g, c - 4, 75, 4, 1, '#b9b2a0');
    R(g, c + 4, 69, 2, 5, 'rgba(205,232,240,0.75)'); R(g, c + 4, 71, 2, 1, 'rgba(120,180,210,0.8)');
  }
}
// Le président, debout au centre. arms : 'rest' | 'hold' (le pli ou la lettre) | 'gavel' | 'tear' | 'dust'.
function chairman(g, t, arms, mood = 0, look = 0) {
  const skin = '#e0aa80', suit = '#1f2430', arm = '#2b3346';
  R(g, 93, 55, 14, 17, suit); R(g, 99, 55, 3, 4, '#ececec'); R(g, 100, 56, 1, 8, '#a33a2c');
  R(g, 97, 55, 1, 6, '#323a4a'); R(g, 103, 55, 1, 6, '#323a4a');
  R(g, 96, 44, 8, 10, skin); R(g, 99, 54, 3, 1, shade(skin, 0.85));
  R(g, 96, 44, 8, 1, '#e8e8e8'); R(g, 95, 45, 1, 6, '#e8e8e8'); R(g, 104, 45, 1, 6, '#e8e8e8'); R(g, 97, 45, 6, 1, shade(skin, 1.08));
  R(g, 97, 48, 2, 2, '#dfe6ea'); R(g, 101, 48, 2, 2, '#dfe6ea'); R(g, 99, 48, 2, 1, '#6a6a6a');
  R(g, 97 + Math.max(0, look), 49, 1, 1, INK); R(g, 101 + Math.min(1, Math.max(0, look)), 49, 1, 1, INK);
  R(g, 98, 51, 4, 1, '#d8d8d8');
  if (mood > 0) { R(g, 98, 52, 1, 1, '#8a5a40'); R(g, 101, 52, 1, 1, '#8a5a40'); } else if (mood < 0) R(g, 98, 53, 4, 1, '#8a5a40');
  if (arms === 'hold' || arms === 'tear') { R(g, 92, 57, 2, 8, arm); R(g, 106, 57, 2, 8, arm); R(g, 93, 64, 2, 2, skin); R(g, 105, 64, 2, 2, skin); }
  else if (arms === 'gavel') { R(g, 92, 57, 2, 14, arm); R(g, 92, 71, 3, 1, skin); }
  else if (arms === 'dust') { const f = Math.floor(t * 6) % 2; R(g, 93, 62, 3, 2, arm); R(g, 104, 62, 3, 2, arm); R(g, 96 + f, 63, 3, 2, skin); R(g, 101 - f, 63, 3, 2, skin); }
  else { R(g, 92, 57, 2, 14, arm); R(g, 92, 71, 3, 1, skin); R(g, 106, 57, 2, 14, arm); R(g, 105, 71, 3, 1, skin); }
}
// Le marteau : couché sur son socle, ou dans la main du président (down : 0 levé, 1 frappé).
function gavel(g, down, lying = false) {
  R(g, 110, 74, 8, 2, '#3a2014'); R(g, 110, 74, 8, 1, '#5b3420');
  if (lying) { R(g, 108, 72, 9, 1, '#8a5a34'); R(g, 115, 70, 3, 4, '#6b3a1c'); return; }
  const hx = 107, hy = Math.round(46 + 22 * down);
  R(g, 106, 56, 2, Math.max(1, hy - 54), '#2b3346'); R(g, hx, hy, 2, 2, '#e0aa80');
  R(g, hx + 2, hy, 6, 1, '#8a5a34'); R(g, hx + 7, hy - 2, 4, 5, '#6b3a1c'); R(g, hx + 7, hy - 2, 4, 1, '#8a5030');
  if (down > 0.95) { R(g, 108, 70, 1, 1, '#fff3c4'); R(g, 121, 70, 1, 1, '#fff3c4'); R(g, 110, 67, 1, 2, '#fff3c4'); R(g, 119, 67, 1, 2, '#fff3c4'); }
}
// Le pli de l'acheteur, scellé à sa couleur ; la lettre, à son en-tête ; la lettre posée à plat.
function envelope(g, x, y, c, seal = true) {
  R(g, x, y, 14, 7, PAPER); R(g, x, y + 6, 14, 1, '#cfc6b0');
  for (let i = 0; i < 7; i++) { R(g, x + i, y + Math.round(i * 0.5), 1, 1, '#cfc6b0'); R(g, x + 13 - i, y + Math.round(i * 0.5), 1, 1, '#cfc6b0'); }
  if (seal) { R(g, x + 6, y + 3, 3, 3, c); R(g, x + 6, y + 3, 1, 1, shade(c, 1.3)); }
}
function letter(g, x, y, h, co) {
  R(g, x, y, 12, h, PAPER); R(g, x + 11, y, 1, h, PAPER_D);
  if (h > 4) { R(g, x, y, 12, 3, co.color); emblem(g, co.logo, 3, x - 4, y, 12, co.color); }
  for (let j = 5; j < h - 2; j += 2) R(g, x + 2, y + j, 7 - (j % 4 ? 2 : 0), 1, '#9a9282');
  if (h > 11) R(g, x + 2, y + h - 3, 5, 1, GOLD_D); // le prix, souligné d'or
}
function flatLetter(g, x, y, co) { R(g, x, y + 1, 12, 3, PAPER); R(g, x, y + 1, 12, 1, co.color); R(g, x + 2, y + 3, 6, 1, '#b9b2a0'); }
function confetti(g, t, t0, co) {
  if (t < t0) return;
  const cols = [GOLD, co.color, '#ffffff', GOLD_D, shade(co.color, 1.4)];
  for (let i = 0; i < 110; i++) {
    const s = (t - t0) * (22 + (hash(i, 5) % 14)) - (hash(i, 6) % 112);
    if (s < 0) continue;
    const y = (s % 124) - 8, x = (hash(i, 7) % (W + 10)) - 5 + Math.sin(t * 3 + i) * 3, f = Math.floor(t * 8 + i) % 2;
    R(g, x, y, f ? 3 : 2, f ? 2 : 3, cols[i % cols.length]);
  }
}
// La lettre déchirée : deux moitiés qui s'écartent, puis huit bouts de papier qui tombent sur la table.
function torn(g, t, t0, co) {
  const p = t - t0;
  if (p < 0.5) {
    const d = Math.round(ease(p / 0.5) * 6);
    R(g, 94 - d, 56 - d, 6, 13, PAPER); R(g, 94 - d, 56 - d, 6, 3, co.color);
    R(g, 100 + d, 57 - d, 6, 13, PAPER); R(g, 100 + d, 57 - d, 6, 3, co.color);
    for (let j = 0; j < 13; j += 2) { R(g, 99 - d, 56 - d + j, 1, 1, PAPER_D); R(g, 100 + d, 57 - d + j, 1, 1, PAPER_D); }
    return;
  }
  for (let i = 0; i < 8; i++) {
    const q = clamp01((p - 0.5) / (0.9 + (hash(i, 3) % 5) * 0.08));
    const x = 86 + (i % 4) * 8 + (i > 3 ? 4 : 0) + Math.sin(p * 5 + i) * 3 * (1 - q) + (i - 3.5) * 2 * q;
    const y0 = 50 + (i > 3 ? 6 : 0), y = y0 + (76 - y0) * q * q + (hash(i, 4) % 3) * q;
    const f = q < 1 ? Math.floor(t * 9 + i) % 2 : 0;
    R(g, x, y, f ? 2 : 3, f ? 3 : 2, i % 3 ? PAPER : PAPER_D);
  }
}
function paintHands(g, t, o, yes, votes) {
  const voteAt = (c) => CUT[0] + 0.2 + clamp01((c - 30) / 140) * 1.5;
  const voteOf = (k) => (votes[k] ? 'up' : 'fold');
  if (t >= CUT[0] && t < CUT[1]) { // plan 2 : × 2, la caméra glisse le long de la table
    const q = clamp01((t - CUT[0]) / (CUT[1] - CUT[0] - 0.2)), pan = Math.round(q * q * (3 - 2 * q) * 100);
    g.save(); g.scale(2, 2); g.translate(-pan, -38);
    room(g, o, [0, 0]); table(g);
    SEATS.forEach((c, k) => { const p = (t - voteAt(c)) / 0.18; sitter(g, c, k, p > 0 ? voteOf(k) : 'rest', p, t, c < 100 ? 1 : -1, 0); });
    chairman(g, t, 'rest', 0, Math.round(Math.sin(t * 2.2)));
    flatLetter(g, 94, 74, o.buyer); gavel(g, 0, true);
    g.restore();
    return;
  }
  if (t < CUT[0]) { // plan 1 : le président prend le pli, brise le sceau et lit l'offre
    room(g, o, [0, 0]); table(g);
    SEATS.forEach((c, k) => sitter(g, c, k, 'rest', 0, t, t > 1.4 ? (c < 100 ? 1 : -1) : 0, 0));
    const seal = o.buyer.color;
    if (t < 0.5) { chairman(g, t, 'rest'); envelope(g, 93, 73, seal); }
    else if (t < 1.4) {
      chairman(g, t, 'hold'); envelope(g, 93, Math.round(73 - 13 * ease((t - 0.5) / 0.5)), seal, t < 1.05);
      if (t >= 1.05) { const q = t - 1.05; R(g, 98 - q * 10, 63 + q * 30, 1, 1, seal); R(g, 101 + q * 8, 63 + q * 26, 1, 1, seal); }
    } else { const hh = Math.round(4 + 10 * ease((t - 1.4) / 0.4)); chairman(g, t, 'hold'); letter(g, 94, 70 - hh, hh, o.buyer); }
    gavel(g, 0, true);
    return;
  }
  // plan 3 : deux coups de marteau, puis le verdict en gros plan (× 2)
  if (t < 5.6) {
    room(g, o, [0, 0]); table(g);
    SEATS.forEach((c, k) => sitter(g, c, k, voteOf(k), 1, t, c < 100 ? 1 : -1, 0));
    const strike = (a) => clamp01(1 - Math.abs(t - a) / 0.14);
    chairman(g, t, 'gavel'); gavel(g, Math.max(strike(5.0), strike(5.4))); flatLetter(g, 94, 74, o.buyer);
    return;
  }
  const down = yes ? clamp01((t - 5.7) / 0.7) : 0, up = yes ? clamp01((t - 6.4) / 0.7) : 0;
  g.save(); g.scale(2, 2); g.translate(-50, yes ? -8 : -28);
  room(g, o, [down, up]); table(g);
  [[68, 2], [132, 3]].forEach(([c, k]) => sitter(g, c, k, yes ? (votes[k] ? 'clap' : 'shrug') : (votes[k] ? 'shrug' : 'fold'), 1, t, c < 100 ? 1 : -1, yes === !!votes[k] ? 1 : 0));
  if (yes) { chairman(g, t, 'rest', 1); gavel(g, 0, true); flatLetter(g, 94, 74, o.buyer); }
  else {
    if (t < 6.0) { chairman(g, t, 'tear', -1); letter(g, 94, 56, 14, o.buyer); }
    else { chairman(g, t, t < 6.9 ? 'tear' : 'dust', -1); torn(g, t, 6.0, o.buyer); }
    gavel(g, 0, true);
  }
  g.restore();
  if (yes) confetti(g, t, 6.3, o.buyer);
}

// =============== « Boules blanches, boules noires » ===============
function pdots(g, n, seed, y0, y1, c) { for (let i = 0; i < n; i++) R(g, hash(i, seed) % W, y0 + hash(i, seed + 1) % (y1 - y0), 1, 1, c); }
function skyline(g) {
  for (let x = 0; x < W;) {
    const hv = hash(x, 31), w = 8 + hv % 10, top = 58 + (hv >>> 6) % 18;
    if (x + w < 70 || x > 130) {
      R(g, x, top, w, 86 - top, '#0f1828');
      for (let j = top + 3; j < 84; j += 4) for (let i = x + 2; i < x + w - 2; i += 3) if (hash(i, j) % 7 === 0) R(g, i, j, 1, 1, '#b89a4e');
    }
    x += w + 1;
  }
}
function crane(g, t) {
  const c = '#0a111e';
  R(g, 16, 34, 2, 52, c); R(g, 32, 34, 2, 52, c); R(g, 6, 32, 54, 2, c); R(g, 12, 26, 12, 6, c); R(g, 16, 40, 18, 1, c);
  for (let i = 0; i < 16; i += 4) R(g, 16 + i, 34 + i, 1, 1, c);
  if (Math.floor(t * 1.5) % 2) R(g, 17, 25, 1, 1, '#ff4a3a');
}
function lamp(g, x) {
  R(g, x, 62, 1, 24, '#2a2f38'); R(g, x - 2, 60, 5, 2, '#2a2f38'); R(g, x - 1, 62, 3, 1, '#ffe7a0');
  glow(g, x, 64, 16, '255,220,150', 0.22);
}
// lit : part des fenêtres allumées ; room : salle du conseil allumée (0..1, de gauche à droite) ; flags : [descente du
// pavillon de la compagnie (0 en tête de mât, 1 au toit), montée de celui de l'acheteur].
function tower(g, t, o, lit, room, flags) {
  R(g, 76, 20, 48, 66, '#2a3344'); R(g, 76, 20, 1, 66, '#3a465c'); R(g, 122, 20, 2, 66, '#1f2736');
  R(g, 74, 17, 52, 3, '#3a4558'); R(g, 74, 17, 52, 1, '#4a5670');
  for (let r = 0; r < 7; r++) for (let j = 0; j < 5; j++) {
    const x = 80 + j * 9, y = 38 + r * 6, on = (hash(r * 5 + j, 9) % 100) / 100 < lit;
    R(g, x, y, 5, 3, on ? '#e9c46a' : '#151c29'); if (!on) R(g, x, y, 5, 1, '#1e2738');
  }
  // la salle du conseil : un bandeau vitré, les actionnaires en ombre chinoise autour de la table
  R(g, 78, 23, 44, 10, '#151c29');
  for (let s = 0; s < 4; s++) if (s / 4 < room) R(g, 78 + s * 11, 23, 11, 10, LIT);
  if (room > 0) {
    for (let i = 0; i < 7; i++) { const x = 80 + i * 6; if (Math.floor((x - 78) / 11) / 4 < room) { R(g, x, 26, 3, 3, '#5a3a22'); R(g, x - 1, 29, 5, 2, '#5a3a22'); } }
    R(g, 78, 31, 44, 2, '#6e4228');
    glow(g, 100, 28, 30, '255,214,140', 0.18 * room);
  }
  for (let s = 1; s < 4; s++) R(g, 78 + s * 11, 23, 1, 10, '#2a3344');
  // l'entrée éclairée sous sa marquise, et sa lumière sur le quai
  R(g, 92, 75, 16, 11, '#e9c46a'); R(g, 99, 75, 2, 11, '#c9a24a'); R(g, 88, 73, 24, 2, '#151c29');
  g.save(); g.globalAlpha = 0.18; g.fillStyle = '#ffd690'; g.beginPath(); g.moveTo(92, 86); g.lineTo(108, 86); g.lineTo(118, 92); g.lineTo(82, 92); g.fill(); g.restore();
  R(g, 100, 0, 1, 18, '#c8ccd0');
  const [down, up] = flags;
  if (up > 0) flag(g, 101, Math.round(1 + (1 - up) * 8), o.buyer, t);
  else if (down < 1) flag(g, 101, Math.round(1 + down * 8), o.target, t);
}
// Un passant de 4 × 10 (pieds en y = 86) : costume, chapeau ou cheveux, parfois une canne ou un parapluie.
function walker(g, x, k, t, walking, umbrella = false) {
  x = Math.round(x);
  const step = walking ? Math.floor(t * 8 + k) % 2 : 0, skin = SKIN[k % SKIN.length], suit = SUIT[k % SUIT.length];
  R(g, x + 1, 77, 2, 2, skin); R(g, x + 1, 76, 2, 1, k % 3 ? '#2a2018' : '#9a9a9a');
  if (k % 4 === 1) { R(g, x, 76, 4, 1, '#1a1a1a'); R(g, x + 1, 75, 2, 1, '#1a1a1a'); } // un chapeau
  R(g, x, 79, 4, 4, suit); R(g, x + 1, 79, 1, 2, '#ececec');
  R(g, x, 83, 1, 3 - step, '#1a1a1a'); R(g, x + 3, 83, 1, 3 - (1 - step), '#1a1a1a');
  if (umbrella) { const c = ['#1a1a1a', '#6a2a2a', '#2a3a5a'][k % 3]; R(g, x - 3, 72, 10, 2, c); R(g, x - 2, 71, 8, 1, c); R(g, x + 2, 74, 1, 5, '#2a2a2a'); }
  else if (k % 4 === 2) R(g, x + 4, 81, 1, 5, '#6b3a1c'); // une canne
}
function taxi(g, x) {
  x = Math.round(x);
  R(g, x, 80, 22, 4, '#e8b830'); R(g, x + 5, 77, 11, 3, '#e8b830'); R(g, x + 6, 78, 4, 1, '#3b4b63'); R(g, x + 11, 78, 4, 1, '#3b4b63');
  R(g, x + 9, 76, 3, 1, '#fff3c4'); R(g, x, 81, 22, 1, '#c9961a');
  R(g, x + 3, 84, 3, 2, '#000'); R(g, x + 16, 84, 3, 2, '#000'); R(g, x, 81, 1, 1, '#fff3c4'); R(g, x + 21, 81, 1, 1, '#e8471f');
}
function outside(g, t, o, s) {
  g.drawImage(bands(s.dusk ? 'vote-dusk' : 'vote-night', s.dusk ? ['#1d2a52', '#4a4a78', '#a5707a', '#e9a06e'] : ['#05080f', '#0a1222', '#111d33', '#1a2a45'], 88), 0, 0);
  if (s.dusk) pdots(g, 10, 41, 0, 24, '#c9d3ea'); else stars(g, t, 34, 50);
  skyline(g); crane(g, t);
  tower(g, t, o, s.lit, s.room, s.flags);
  lamp(g, 58); lamp(g, 146);
  R(g, 0, 86, W, 6, '#3b414b'); R(g, 0, 86, W, 1, '#5b6068'); for (let x = 6; x < W; x += 30) R(g, x, 84, 3, 2, '#2a2f38');
  sea(g, t, NIGHT, 92);
  for (let i = 0; i < 9; i++) { const x = 80 + (i % 5) * 9 + Math.round(Math.sin(t * 2 + i)), y = 94 + (i * 7) % 16; if ((hash(i, 13) % 100) / 100 < s.lit + 0.2) R(g, x, y, 4, 1, 'rgba(233,196,106,0.5)'); }
  if (s.room > 0) for (let i = 0; i < 4; i++) R(g, 84 + i * 9 + Math.round(Math.sin(t * 3 + i)), 104 + (i % 2) * 3, 6, 1, 'rgba(243,208,122,0.4)');
}
// L'urne de laiton (sur la table, col en y = 40) ; les boules ; une main qui descend, tient la boule et la lâche.
function urn(g) {
  const cx = 100, cy = 64;
  for (let dy = -14; dy <= 14; dy++) {
    const w = Math.round(18 * Math.sqrt(1 - (dy / 15) ** 2));
    for (let dx = -w; dx <= w; dx++) { const f = dx / Math.max(1, w); R(g, cx + dx, cy + dy, 1, 1, f < -0.55 ? '#e3b440' : f < 0.1 ? '#c99a2c' : f < 0.6 ? '#a87a1e' : '#7e5a14'); }
  }
  R(g, cx - 10, cy - 7, 1, 10, '#f6dc7a'); R(g, cx - 9, cy - 9, 1, 4, '#f6dc7a');
  R(g, cx - 18, cy - 1, 36, 1, '#7e5a14'); R(g, cx - 17, cy + 2, 34, 1, '#e3b440');
  R(g, cx - 9, cy - 21, 18, 6, '#b8892a'); R(g, cx - 9, cy - 21, 4, 6, '#e3b440'); R(g, cx + 5, cy - 21, 4, 6, '#7e5a14');
  R(g, cx - 12, cy - 24, 24, 3, '#c99a2c'); R(g, cx - 12, cy - 24, 24, 1, '#f6dc7a'); R(g, cx - 8, cy - 23, 16, 1, '#1a1008');
  R(g, cx - 8, cy + 14, 16, 3, '#a87a1e'); R(g, cx - 11, cy + 16, 22, 2, '#7e5a14');
}
function ball(g, x, y, white) {
  x = Math.round(x); y = Math.round(y);
  const c = white ? '#f4f4f4' : '#141414', hi = white ? '#ffffff' : '#7a7a7a', lo = white ? '#b8b8b8' : '#000000';
  R(g, x + 1, y, 4, 6, c); R(g, x, y + 1, 6, 4, c); R(g, x + 1, y + 1, 2, 1, hi); R(g, x + 1, y + 2, 1, 1, hi);
  R(g, x + 4, y + 3, 1, 2, lo); R(g, x + 2, y + 5, 3, 1, lo);
}
function hand(g, x, y, k, open) {
  const suit = SUIT[k % SUIT.length], skin = SKIN[k % SKIN.length];
  R(g, x - 2, 0, 9, y - 3, suit); R(g, x + 5, 0, 2, y - 3, shade(suit, 0.75)); R(g, x - 2, y - 4, 9, 2, '#ececec');
  R(g, x - 1, y - 2, 7, 3, skin); R(g, x - 1, y - 2, 7, 1, shade(skin, 1.08));
  if (open) { R(g, x - 2, y + 1, 2, 3, skin); R(g, x + 5, y + 1, 2, 3, skin); }
  else { R(g, x - 1, y + 1, 1, 4, skin); R(g, x + 5, y + 1, 1, 4, skin); R(g, x - 1, y + 5, 1, 1, shade(skin, 0.8)); }
}
function inside(g, t, o, votes) {
  R(g, 0, 0, W, 80, '#3a2418');
  for (let x = 0; x < W; x += 25) { R(g, x, 0, 1, 80, '#2e1c12'); R(g, x + 1, 0, 1, 80, '#4a2e1e'); }
  banner(g, 18, 12, 28, 24, o.target, 1); // au mur, le pavillon de la compagnie visée
  g.drawImage(bands('vote-night', ['#05080f', '#0a1222', '#111d33', '#1a2a45'], 88), 150, 10, 34, 40, 152, 10, 34, 40);
  R(g, 150, 8, 38, 2, '#2e1c12'); R(g, 150, 50, 38, 2, '#2e1c12'); R(g, 150, 10, 2, 40, '#2e1c12'); R(g, 186, 10, 2, 40, '#2e1c12'); R(g, 168, 10, 1, 40, '#2e1c12');
  for (let i = 0; i < 6; i++) R(g, 154 + hash(i, 3) % 30, 12 + hash(i, 4) % 30, 1, 1, '#c9d3ea');
  glow(g, 100, 40, 70, '255,214,140', 0.2);
  R(g, 0, 80, W, 32, '#6e4228'); R(g, 0, 80, W, 1, '#a86e44'); for (let x = 3; x < W; x += 37) R(g, x, 86, 28, 1, 'rgba(255,230,190,0.06)');
  urn(g);
  const step = Math.min(0.24, 1.7 / votes.length);
  votes.forEach((white, i) => { // une main à la fois, d'un côté puis de l'autre
    const p = (t - (CUT[0] + 0.15 + i * step)) / 0.4;
    if (p < 0 || p > 1) return;
    const x = 97 + (i % 2 ? 3 : -3), hy = p < 0.4 ? Math.round(-8 + 40 * ease(p / 0.4)) : p < 0.55 ? 32 : Math.round(32 - 52 * ((p - 0.55) / 0.45));
    if (p < 0.5) ball(g, x, hy + 1, white);
    else if (p < 0.6) ball(g, x, 33 + (p - 0.5) * 60, white);
    if (p > 0.56 && p < 0.68) { R(g, 96, 36, 1, 1, '#fff3c4'); R(g, 104, 35, 1, 1, '#fff3c4'); R(g, 100, 33, 1, 2, '#fff3c4'); }
    hand(g, x, hy, i, p >= 0.5);
  });
  // le plateau de comptage : les blanches en haut, les noires en bas, une à une
  R(g, 136, 85, 54, 17, '#3a2014'); R(g, 137, 86, 52, 15, '#5b3420'); R(g, 137, 93, 52, 1, '#3a2014');
  let wN = 0, bN = 0;
  votes.forEach((white, i) => {
    if (t < CUT[1] - 0.6 + i * 0.07) return;
    if (white) ball(g, 140 + (wN++) * 7, 87, true); else ball(g, 140 + (bN++) * 7, 94, false);
  });
}
function fireworks(g, t, t0, co) {
  if (t < t0) return;
  const cols = [co.color, GOLD, '#ffffff', shade(co.color, 1.4)];
  const b0 = Math.floor((t - t0) / 0.4);
  for (let b = Math.max(0, b0 - 4); b <= b0; b++) {
    const a = t - (t0 + b * 0.4), x = 24 + hash(b, 1) % 152, y = 10 + hash(b, 2) % 30, c = cols[b % cols.length];
    if (a < 0 || (Math.abs(x - 106) < 18 && y < 22)) continue; // jamais sur le pavillon
    if (a < 0.3) { R(g, x, Math.round(86 - (86 - y) * (a / 0.3)), 1, 3, '#fff3c4'); continue; }
    const q = (a - 0.3) / 1.0; if (q > 1) continue;
    const r = ease(q / 0.6) * 19, drop = q * q * 8;
    if (q < 0.35) glow(g, x, y, 22, '255,240,200', 0.3 * (1 - q / 0.35));
    g.globalAlpha = Math.min(1, 1.6 * (1 - q));
    for (let k = 0; k < 18; k++) {
      const an = k / 18 * Math.PI * 2 + b;
      R(g, x + Math.cos(an) * r, y + Math.sin(an) * r + drop, 2, 2, k % 3 ? c : '#fff3c4');
      R(g, x + Math.cos(an) * r * 0.7, y + Math.sin(an) * r * 0.7 + drop * 0.7, 1, 1, c);
    }
    g.globalAlpha = 1;
  }
}
function paintBalls(g, t, o, yes, votes) {
  if (t >= CUT[0] && t < CUT[1]) { inside(g, t, o, votes); return; }
  if (t < CUT[0]) { // plan 1 : au crépuscule, les actionnaires arrivent au siège
    outside(g, t, o, { dusk: true, lit: 0.35, room: 1, flags: [0, 0] });
    const tx = 210 - 96 * ease(t / 1.1);
    taxi(g, tx);
    if (t > 1.15) { const q = clamp01((t - 1.2) / 1.0); if (q < 1) { walker(g, 114 - 16 * q, 1, t, true); } }
    if (t > 1.35) { const q = clamp01((t - 1.4) / 1.0); if (q < 1) walker(g, 118 - 20 * q, 4, t, true); }
    { const q = clamp01(t / 2.2); if (q < 1) walker(g, 40 + 56 * q, 2, t, true); }
    { const q = clamp01(t / 0.9); if (q < 1) walker(g, 70 + 26 * q, 5, t, true); }
    return;
  }
  // plan 3 : la nuit est tombée ; le verdict
  if (yes) {
    outside(g, t, o, { lit: 0.35 + 0.65 * clamp01((t - 5.2) / 1.2), room: 1, flags: [clamp01((t - 4.9) / 0.8), clamp01((t - 5.9) / 0.9)] });
    fireworks(g, t, 6.1, o.buyer);
  } else {
    outside(g, t, o, { lit: 0.35 - 0.2 * clamp01((t - 5) / 1), room: 1 - clamp01((t - 4.95) / 0.4), flags: [0, 0] });
    for (let i = 0; i < 4; i++) { // ils repartent sous leurs parapluies, chacun de son côté
      const q = clamp01((t - 5.4 - i * 0.35) / 1.6); if (q <= 0 || q >= 1) continue;
      walker(g, 98 + (i % 2 ? 1 : -1) * 70 * q, i + 1, t, true, true);
    }
    g.save(); g.globalAlpha = clamp01((t - 5.0) / 0.8); rain(g, t, 90, 'rgba(170,190,215,0.6)', 140, 30); g.restore();
    g.save(); g.globalAlpha = 0.25 * clamp01((t - 5.0) / 0.8); g.fillStyle = '#0a1020'; g.fillRect(0, 0, W, H); g.restore();
  }
}

// Le film : o.color (l'acheteur, à défaut) ; o.variant (voir en tête).
export function paintVote(g, t, o) {
  const v = o.variant || {}, yes = v.yes ?? true;
  const co = { buyer: { color: v.buyer?.color || o.color || '#2f8f2a', logo: v.buyer?.logo || 'ancre' }, target: { color: v.target?.color || RIVAL, logo: v.target?.logo || 'phare' } };
  if ((v.style || 'hands') === 'balls') paintBalls(g, t, co, yes, v.votes || voteBallots(7, 0.6, yes, 1));
  else paintHands(g, t, co, yes, v.votes || voteBallots(6, 0.6, yes, 1));
}
export { room, sitter, table, chairman, SEATS, shade, emblem }; // pour le pacte des actionnaires (pactscene.js)
