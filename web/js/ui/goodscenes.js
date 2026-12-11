// Une nouvelle marchandise arrive dans le monde (demande du propriétaire 2026-12-11 : « des scènes pour présenter les
// nouvelles marchandises ») : un court film par marchandise, sans texte. Trois plans : là où elle naît, la marchandise
// de près (× 2), le premier lot qui part en mer. Navires du monde (jamais la couleur du joueur), dessinés de l'année exigée par les contrats d'avenir de la marchandise
// (goodGen, sim/tech.js).
import { W, H, hash, clamp01, ease, R, bands, sea, person, line, disc, smoke, vignette, gulls, cloud, gantry } from './pixel.js';
import { sceneShip, bowAt, deckUnder } from './sceneship.js';
import { artKey } from './futureships.js';
import { GOODS } from '../data/goods.js';
import { goodGen } from '../sim/tech.js';

const CUT = [2.6, 4.8]; // plan large, gros plan (× 2), plan large
const PI = Math.PI;
const DAWN = { cols: ['#5a7a92', '#4e6e86', '#44627a', '#3a566e'], crest: '#f0d8c0' };
const DAY = { cols: ['#3f7f8c', '#356f7d', '#2c5f6d', '#244f5c'], crest: '#a9d3d6' };
// Coque des navires du monde : le gris-bleu neutre #2c3e50 (celui des navires d'autrui), ou blanche ; jamais la couleur d'une compagnie.
const WORLD_HULL = '#2c3e50';
const worldShip = (type, year, color = WORLD_HULL, laden = false) => sceneShip({}, 'box', { type: artKey(type, year), color, name: '', laden });

// Une pale d'éolienne couchée (L de long, pied rond à gauche, pointe à droite), blanche, l'ombre dessous.
function blade(g, x, y, L, flip = false, wide = 6) {
  for (let i = 0; i < L; i++) {
    const p = i / L, w = Math.max(1, Math.round(wide * (1 - p) ** 0.7 + (p < 0.08 ? 1 : 0))), xx = flip ? x + L - i : x + i;
    const yy = y - Math.round(Math.sin(p * PI) * 1.5);
    R(g, xx, yy - w / 2, 1, w, '#f2f4f4'); R(g, xx, yy + w / 2 - 1, 1, 1, '#b8c0c4');
  }
  R(g, flip ? x + L - 1 : x, y - 3, 2, 6, '#9aa4aa'); // la bride du pied
}
// Une éolienne au loin : mât, nacelle, trois pales qui tournent.
function turbine(g, x, y, h, t, k = 0) {
  R(g, x, y - h, 1, h, '#e8ecee'); R(g, x - 1, y - h - 1, 3, 2, '#e8ecee');
  const a = t * 1.6 + k, r = Math.round(h * 0.55);
  for (let i = 0; i < 3; i++) { const b = a + i * 2 * PI / 3; line(g, x, y - h, x + Math.cos(b) * r, y - h + Math.sin(b) * r, '#f4f6f6'); }
}
function lowbed(g, x, y, L) { // la remorque surbaissée, ses dizaines de petites roues, le tracteur
  R(g, x, y - 3, L, 2, '#3a3e44');
  for (let i = 2; i < L; i += 4) disc(g, x + i, y, 1.5, '#16181a');
  R(g, x + L, y - 9, 10, 8, '#d8c030'); R(g, x + L + 5, y - 8, 4, 3, '#2a3344'); disc(g, x + L + 3, y, 2, '#16181a'); disc(g, x + L + 8, y, 2, '#16181a');
}
function paintBlades(g, t, gen) {
  if (t >= CUT[0] && t < CUT[1]) { // le gros plan : le crochet de la grue soulève la pale, deux élingues
    const s = t - CUT[0];
    g.drawImage(bands('ng-blade-sky', ['#8ab8d8', '#a4c8e0', '#bed8e8', '#d4e4ee'], H), 0, 0);
    cloud(g, 20, 20, 30); cloud(g, 140, 34, 24);
    g.save(); g.scale(2, 2);
    const up = ease(clamp01(s / 1.6)) * 14, by = 40 - up;
    line(g, 50, 0, 50, by - 12, '#3a3e44'); R(g, 47, by - 13, 7, 3, '#d8c030'); R(g, 49, by - 10, 3, 3, '#3a3e44'); // le câble, la moufle jaune
    line(g, 50, by - 8, 30, by - 2, '#e07a20'); line(g, 50, by - 8, 72, by - 2, '#e07a20'); // les élingues
    for (let i = 0; i < 100; i++) { const p = i / 100, w = Math.max(2, Math.round(12 * (1 - p) ** 0.7)); R(g, i, by - w / 2, 1, w, '#f2f4f4'); R(g, i, by + w / 2 - 1, 1, 1, '#b8c0c4'); } // la pale, de près
    R(g, 0, by - 6, 3, 12, '#9aa4aa'); for (let k = 0; k < 4; k++) R(g, 1, by - 5 + k * 3, 1, 1, '#5a6066');
    R(g, 29, by - 3, 2, 6, '#e07a20'); R(g, 71, by - 2, 2, 4, '#e07a20');
    g.restore();
    gulls(g, s, 2, [180, 30]);
    return;
  }
  if (t >= CUT[1]) { // le premier lot en mer : trois pales sur le pont, le parc éolien au large, l'aube
    const u = t - CUT[1];
    g.drawImage(bands('ng-dawn', ['#f0b890', '#f4c8a0', '#f8d8b8', '#fae4cc'], 56), 0, 0);
    disc(g, 40, 54, 8, '#fff0d0');
    for (let i = 0; i < 7; i++) turbine(g, 110 + i * 13, 56, 14 + (i % 2) * 3, t, i);
    sea(g, t, DAWN, 56);
    const sh = worldShip('colis_lourds', gen), wy = 88, bx = bowAt(sh, 76 + u * 6, 150);
    sh.draw(g, bx, wy);
    const dx = Math.round(bx + sh.x(0.35)), dy = deckUnder(sh, bx, wy, dx);
    for (let k = 0; k < 3; k++) blade(g, dx - 30, dy - 4 - k * 4, 74 - k * 4);
    for (let i = 0; i < 6; i++) R(g, Math.round(bx - sh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(255,255,255,0.6)');
    vignette(g, 'rgba(60,40,30,A)', 0.15);
    return;
  }
  // L'usine : la grande porte s'ouvre, la pale sort sur sa remorque.
  g.drawImage(bands('ng-day', ['#8ab8d8', '#a4c8e0', '#bed8e8', '#d4e4ee'], 82), 0, 0);
  cloud(g, 150, 18, 26);
  R(g, 0, 28, 120, 54, '#d8d4c8'); R(g, 0, 28, 120, 3, '#b8b4a8'); for (let x = 4; x < 120; x += 8) R(g, x, 31, 1, 51, '#c8c4b8'); // le hall
  R(g, 120, 20, 10, 62, '#c8c4b8'); R(g, 84, 34, 24, 6, '#3a6a8a'); // le pignon, l'enseigne sans lettres
  const door = ease(clamp01(t / 0.8)); R(g, 20, 48, 100, 34, '#2a2e34'); R(g, 20, 48 - door * 0, 100, Math.round((1 - door) * 34), '#a8a49a'); // la porte qui se lève
  for (let i = 0; i < 3; i++) turbine(g, 160 + i * 14, 70, 22, t, i * 2);
  R(g, 0, 82, W, 30, '#6a6e72'); R(g, 0, 82, W, 1, '#8a8e92'); for (let x = 0; x < W; x += 20) R(g, x, 96, 10, 1, '#e8e4d0'); // la cour, le marquage
  const go = Math.max(0, t - 0.6) * 46, x0 = -40 + go;
  lowbed(g, x0 - 40, 92, 84); for (const k of [-30, 0, 30]) R(g, x0 + k, 84, 2, 6, '#5a6066'); // les berceaux
  blade(g, x0 - 50, 82, 120, false, 9);
  person(g, x0 + 60, 85, '#d8c030', { head: '#c9946a', legs: '#2a3040', step: Math.floor(t * 5) % 2 }); // le gilet jaune qui guide
  R(g, x0 + 63, 86, 3, 1, '#e8452a');
}

// ---------- Vaccins à ARN : la chaîne du froid ----------
function vialRow(g, x, y, n, t) {
  for (let i = 0; i < n; i++) { R(g, x + i * 3, y, 2, 4, '#d8eef4'); R(g, x + i * 3, y - 1, 2, 1, i % 2 ? '#3a7ac8' : '#e8e8e8'); }
}
function reefer(g, x, y, t, i = 0) { // conteneur frigorifique blanc (16 × 7), groupe froid au bout, voyant vert
  R(g, x, y, 16, 7, '#eef0f0'); for (let k = 1; k < 15; k += 2) R(g, x + k, y + 1, 1, 5, '#d8dcdc');
  R(g, x + 13, y + 1, 3, 5, '#6a7a8a'); R(g, x + 14, y + 2, 1, 1, (Math.floor(t * 2) + i) % 3 ? '#4adf6a' : '#1a5a2a');
}
function paintVaccines(g, t, gen) {
  if (t >= CUT[0] && t < CUT[1]) { // le flacon dans la main gantée, le givre, le congélateur derrière
    const s = t - CUT[0];
    R(g, 0, 0, W, H, '#0e1a2a');
    g.save(); g.scale(2, 2);
    R(g, 4, 4, 92, 48, '#16283c'); R(g, 4, 4, 92, 1, '#4a8ad8'); for (let r = 0; r < 4; r++) { R(g, 8, 12 + r * 10, 84, 1, '#2a4a6a'); vialRow(g, 10, 7 + r * 10, 27, t); } // les étagères du congélateur
    for (let i = 0; i < 18; i++) { const k = (t * 0.4 + i / 18) % 1; R(g, 6 + (hash(i, 3) % 88), 50 - k * 44, 1, 1, `rgba(220,240,255,${(0.6 * (1 - k)).toFixed(2)})`); } // la vapeur froide qui monte
    const rise = ease(clamp01(s / 0.8)), hy = 46 - rise * 18;
    R(g, 43, hy - 14, 10, 18, '#e4f4fa'); R(g, 43, hy - 14, 1, 18, '#ffffff'); R(g, 52, hy - 14, 1, 18, '#a8c0cc'); // le flacon
    R(g, 44, hy - 4, 8, 7, '#f4e8f0'); R(g, 43, hy - 10, 10, 4, '#f8f8f8'); // le liquide, l'étiquette sans texte
    R(g, 42, hy - 19, 12, 5, '#3a7ac8'); R(g, 42, hy - 19, 12, 1, '#6a9ae8'); R(g, 44, hy - 15, 8, 1, '#b8c8d0'); // la capsule
    R(g, 40, hy + 2, 16, 8, '#4a7ad8'); R(g, 40, hy - 3, 3, 7, '#5a8ae8'); R(g, 53, hy - 1, 4, 5, '#5a8ae8'); R(g, 44, hy + 1, 9, 2, '#5a8ae8'); // le gant bleu : la paume, le pouce, les doigts
    R(g, 42, hy + 10, 12, 56, '#e8eef2'); R(g, 42, hy + 10, 12, 2, '#4a7ad8'); // la manche de blouse
    if (s > 0.9) for (let i = 0; i < 6; i++) { const k = (s * 2 + i / 6) % 1; if (k < 0.5) R(g, 44 + (hash(i, 7) % 8), hy - 13 + (hash(i, 8) % 16), 1, 1, '#ffffff'); } // le givre qui scintille
    g.restore();
    vignette(g, 'rgba(10,20,40,A)', 0.3);
    return;
  }
  if (t >= CUT[1]) { // au matin, le navire frigorifique quitte le terminal, conteneurs blancs aux voyants verts
    const u = t - CUT[1];
    g.drawImage(bands('ng-morning-sea', ['#a8c8e0', '#c0d8e8', '#d8e6ee', '#f0ecdc'], 54), 0, 0); // le matin (le crépuscule violet est celui des fouilles)
    disc(g, 30, 46, 7, '#fff8e0');
    sea(g, t, DAY, 54);
    const sh = worldShip('frigorifique', gen, '#e8ecee'), wy = 90, bx = bowAt(sh, 90 + u * 8, 170);
    sh.draw(g, bx, wy);
    const x0 = Math.round(bx + sh.x(0.25)), x1 = Math.round(bx + sh.x(0.75));
    for (let x = x0, i = 0; x + 16 <= x1; x += 17, i++) { const dy = deckUnder(sh, bx, wy, x + 8); reefer(g, x, dy - 7, t, i); if (i % 2) reefer(g, x, dy - 14, t, i + 1); }
    for (let i = 0; i < 6; i++) R(g, Math.round(bx - sh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(255,255,255,0.6)');
    return;
  }
  // Le laboratoire au petit matin : un camion frigorifique à quai, on charge les boîtes isothermes, le givre qui fume.
  g.drawImage(bands('ng-morning', ['#b8d0e0', '#c8dce8', '#d8e6ee', '#e6eef2'], 82), 0, 0);
  R(g, 10, 22, 120, 60, '#eef0ee'); R(g, 10, 22, 120, 2, '#c8cccc');
  for (let r = 0; r < 3; r++) R(g, 16, 30 + r * 14, 108, 8, '#5a8ab0'); for (let x = 16; x < 124; x += 12) R(g, x, 30, 1, 36, '#eef0ee'); // la façade vitrée
  R(g, 60, 66, 30, 16, '#3a4a5a'); // le quai de chargement
  R(g, 0, 82, W, 30, '#7a7e82'); R(g, 0, 82, W, 1, '#9a9ea2');
  R(g, 92, 60, 44, 22, '#f4f6f6'); R(g, 92, 60, 44, 1, '#ffffff'); R(g, 130, 56, 6, 5, '#6a7a8a'); R(g, 136, 66, 14, 16, '#e0e4e6'); R(g, 142, 68, 7, 5, '#2a3344'); // le camion frigorifique
  for (let k = 0; k < 6; k++) R(g, 98 + k * 6, 64, 4, 1, '#3a7ac8'); // la bande bleue, sans lettres
  disc(g, 100, 83, 3, '#16181a'); disc(g, 126, 83, 3, '#16181a'); disc(g, 144, 83, 3, '#16181a');
  for (let i = 0; i < 2; i++) { // les blouses blanches poussent les chariots de boîtes isothermes
    const k = (t * 0.5 + i / 2) % 1, x = 60 + k * 30;
    person(g, x, 59, '#f4f4f4', { head: ['#c9946a', '#8a5a3a'][i], legs: '#3a4a5a', step: Math.floor(t * 5 + i) % 2 });
    R(g, x + 4, 61, 6, 4, '#e8eef4'); R(g, x + 4, 60, 6, 1, '#3a7ac8'); smoke(g, x + 7, 60, t, { n: 4, color: '#ffffff', alpha: 0.6, rise: 2, drift: 0, size: 1, seed: i, life: 1.5 });
  }
}

// ---------- Hydrogène liquide : le soleil et le vent, le froid extrême ----------
function sphereTank(g, x, y, r, frost = 0) {
  disc(g, x, y, r, '#e8ecee'); disc(g, x - r * 0.3, y - r * 0.3, r * 0.35, '#ffffff'); R(g, x - r, y, r * 2, 1, '#c8d0d4');
  if (frost > 0) for (let i = 0; i < 20 * frost; i++) R(g, x - r + (hash(i, 5) % (2 * r)), y + (hash(i, 6) % r) - 2, 1, 1, '#d8f0ff');
}
function paintHydrogen(g, t, gen) {
  if (t >= CUT[0] && t < CUT[1]) { // le bras de chargement vient sur la bride du navire, le givre gagne le tuyau
    const s = t - CUT[0];
    g.drawImage(bands('ng-h2-close', ['#9ac0d8', '#b0d0e4', '#c8dcea', '#dce8f0'], H), 0, 0);
    g.save(); g.scale(2, 2);
    R(g, 0, 36, 100, 20, '#c83a2a'); R(g, 0, 36, 100, 2, '#e8ecee'); R(g, 0, 34, 100, 2, '#5a6066'); // le flanc du navire
    R(g, 64, 26, 4, 10, '#8a9096'); R(g, 61, 24, 10, 3, '#aab0b6'); R(g, 61, 24, 10, 1, '#d0d4d8'); // le collecteur du navire, sa bride
    R(g, 4, 0, 5, 24, '#c8ccd0'); R(g, 4, 0, 1, 24, '#e8ecee'); R(g, 2, 24, 9, 12, '#5a6066'); // la colonne du bras, à quai
    const swing = ease(clamp01(s / 0.9)), ax = 22 + swing * 44, ay = 14 - Math.round(Math.sin(swing * PI) * 4);
    for (let k = -1; k <= 1; k++) line(g, 7, 6 + k, ax, ay + k, k ? '#b8bcc0' : '#e0e4e6'); disc(g, 7, 6, 3, '#9aa0a6'); // la flèche, l'articulation
    disc(g, ax, ay, 2.5, '#9aa0a6'); R(g, ax - 2, ay, 4, 18 - ay + 4, '#c8ccd0'); R(g, ax - 2, ay, 1, 18 - ay + 4, '#e8ecee'); R(g, ax - 4, 22, 8, 2, '#6a7076'); // la descente, le coupleur
    const frost = clamp01((s - 1.0) / 1.0);
    if (frost > 0) {
      for (let i = 0; i < 60 * frost; i++) { const p = (hash(i, 2) % 100) / 100; R(g, 7 + (ax - 7) * p, 4 + (ay - 6) * p + (hash(i, 3) % 4), 1, 1, '#ffffff'); }
      for (let i = 0; i < 20 * frost; i++) R(g, ax - 2 + (hash(i, 4) % 4), ay + (hash(i, 5) % (22 - ay)), 1, 1, '#ffffff'); // le givre gagne le bras
      for (let i = 0; i < 14; i++) { const k = (t * 0.6 + i / 14) % 1; R(g, ax - 4 + (hash(i, 9) % 8) + k * 6, 24 + k * 10, 2, 1, `rgba(255,255,255,${(0.8 * (1 - k) * frost).toFixed(2)})`); } // la vapeur qui coule
    }
    g.restore();
    return;
  }
  if (t >= CUT[1]) { // le premier transporteur d'hydrogène appareille à l'aube : pas de fumée, un filet de vapeur blanche
    const u = t - CUT[1];
    g.drawImage(bands('ng-dawn-h2', ['#c8b0c8', '#e0c0c0', '#f0d4c0', '#f8e4cc'], 56), 0, 0);
    disc(g, 150, 56, 9, '#fff4d8');
    sea(g, t, DAWN, 56);
    const sh = worldShip('methanier', gen), wy = 88, bx = bowAt(sh, 80 + u * 6, 160);
    sh.draw(g, bx, wy);
    const fx = Math.round(bx + sh.x(0.12)), fy = Math.round(wy + sh.deck(0.12)) - 16;
    smoke(g, fx, fy, t, { n: 8, color: '#ffffff', alpha: 0.5, rise: 3, drift: -2, size: 2, seed: 5, life: 2 });
    for (let i = 0; i < 6; i++) R(g, Math.round(bx - sh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(255,255,255,0.6)');
    return;
  }
  // Le terminal : champ de panneaux solaires, éoliennes, l'usine d'électrolyse, la sphère de stockage givrée.
  g.drawImage(bands('ng-h2-day', ['#8ab8d8', '#a4c8e0', '#bed8e8', '#d4e4ee'], 60), 0, 0);
  for (let i = 0; i < 4; i++) turbine(g, 14 + i * 16, 52, 24, t, i);
  R(g, 0, 52, W, 30, '#c8b890'); R(g, 0, 52, W, 1, '#d8c8a0');
  for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { const x = 4 + c * 8 + (r % 2) * 2, y = 58 + r * 5; R(g, x, y, 7, 3, '#2a4a7a'); R(g, x, y, 7, 1, '#6a9ad8'); } // les panneaux solaires
  for (let k = 0; k < 3; k++) { R(g, 92 + k * 14, 46, 12, 12, '#eef0f0'); R(g, 92 + k * 14, 46, 12, 2, '#4a8a6a'); } // les modules d'électrolyse
  sphereTank(g, 150, 46, 12, 0.6); R(g, 140, 56, 3, 8, '#9aa0a6'); R(g, 157, 56, 3, 8, '#9aa0a6');
  sea(g, t, DAY, 82);
  line(g, 160, 60, 196, 80, '#c8ccd0'); // le tuyau vers l'appontement
  const sh = worldShip('methanier', gen), wy = 104, bx = bowAt(sh, 120, 196);
  sh.draw(g, bx, wy);
  smoke(g, 150, 38, t, { n: 6, color: '#ffffff', alpha: 0.4, rise: 3, drift: 2, size: 2, seed: 2, life: 2 }); // la vapeur froide de la soupape
}

// ---------- Sable de silice pur : la carrière blanche, le grain de près, le chargeur sur la cale ----------
function dunes(g, y0, t) { // les collines de sable blanc, ombrées à contre-jour
  for (let x = 0; x < W; x++) {
    const h = Math.round(y0 + Math.sin(x / 23) * 5 + Math.sin(x / 9 + 1) * 2);
    R(g, x, h, 1, 84 - h, '#f2eee2'); R(g, x, h, 1, 1, '#ffffff');
    if (Math.cos(x / 23) < -0.3) R(g, x, h + 2, 1, 84 - h - 2, '#e2dccc');
  }
}
function excavator(g, x, y, a) { // la pelle jaune : chenilles, cabine, bras qui plonge (a 0..1)
  R(g, x - 10, y - 4, 22, 4, '#2a2e34'); for (let i = -8; i < 12; i += 3) R(g, x + i, y - 3, 1, 2, '#5a6066');
  R(g, x - 8, y - 12, 18, 8, '#e0b020'); R(g, x + 2, y - 18, 8, 6, '#e0b020'); R(g, x + 4, y - 17, 5, 4, '#2a3a4a');
  const ex = x - 14 - a * 6, ey = y - 22 + a * 16; // le coude, puis le godet
  line(g, x - 4, y - 12, ex, ey, '#d0a018'); line(g, x - 4, y - 13, ex, ey - 1, '#d0a018');
  line(g, ex, ey, ex - 4, ey + 9, '#d0a018'); R(g, ex - 8, ey + 8, 6, 4, '#8a8e92'); if (a < 0.5) R(g, ex - 7, ey + 7, 4, 1, '#ffffff');
}
function paintSand(g, t, gen) {
  if (t >= CUT[0] && t < CUT[1]) { // le bout du tapis : la cascade blanche qui scintille, la loupe sur les grains
    const s = t - CUT[0];
    g.drawImage(bands('ng-sand-close', ['#7ab0e0', '#94c0e6', '#b0d0ec', '#cce0f0'], H), 0, 0);
    g.save(); g.scale(2, 2);
    line(g, 0, 12, 34, 4, '#3a3e44'); line(g, 0, 13, 34, 5, '#3a3e44'); for (let k = 0; k < 4; k++) disc(g, 4 + k * 9, 13 - k * 2.3, 1.5, '#16181a'); // le tapis, ses rouleaux
    for (let i = 0; i < 8; i++) R(g, ((t * 14 + i * 5) % 34), 10 - ((t * 14 + i * 5) % 34) * 0.23, 3, 2, '#f8f4e8'); // le sable qui monte
    for (let i = 0; i < 70; i++) { const k = (t * 1.4 + i / 70) % 1; R(g, 34 + (hash(i, 1) % 5) + k * 4, 5 + k * 34, 1, 1, '#fbf8ee'); } // la cascade
    for (let x = 0; x < 100; x++) { const h = Math.round(38 + Math.abs(x - 40) * 0.45); if (h < 56) { R(g, x, h, 1, 56 - h, '#f2eee2'); R(g, x, h, 1, 1, '#ffffff'); if (x > 40) R(g, x, h + 1, 1, 56 - h, '#e4dfd0'); } } // le tas
    for (let i = 0; i < 14; i++) { const on = (Math.floor(t * 6) + i) % 5 === 0; if (on) { const x = 10 + hash(i, 2) % 80, y = 40 + hash(i, 3) % 14; R(g, x, y, 1, 1, '#fff6c0'); R(g, x - 1, y, 3, 1, 'rgba(255,246,192,0.5)'); } } // les reflets du quartz
    const lens = ease(clamp01((s - 0.5) / 0.7)), lx = 120 - lens * 46, ly = 26;
    if (lens > 0) {
      g.save(); g.beginPath(); g.arc(lx, ly, 13, 0, PI * 2); g.clip();
      R(g, lx - 14, ly - 14, 28, 28, '#eae6da');
      for (let i = 0; i < 16; i++) { const x = lx - 12 + (hash(i, 4) % 22), y = ly - 12 + (hash(i, 5) % 22), w = 3 + hash(i, 6) % 3; R(g, x, y, w, w - 1, '#f8fbfc'); R(g, x, y, w, 1, '#ffffff'); R(g, x + w - 1, y + 1, 1, w - 2, '#c8d4dc'); } // les grains, purs comme du verre
      g.restore();
      g.strokeStyle = '#8a6a2a'; g.lineWidth = 2; g.beginPath(); g.arc(lx, ly, 13, 0, PI * 2); g.stroke();
      line(g, lx + 9, ly + 9, lx + 18, ly + 20, '#5a3a1a'); line(g, lx + 10, ly + 9, lx + 19, ly + 20, '#5a3a1a'); // le manche
    }
    g.restore();
    return;
  }
  if (t >= CUT[1]) { // le chargeur verse le sable blanc dans la cale du vraquier, au port
    const u = t - CUT[1];
    g.drawImage(bands('ng-sand-port', ['#8ab8d8', '#a4c8e0', '#bed8e8', '#d4e4ee'], 60), 0, 0);
    cloud(g, 30, 22, 26); cloud(g, 150, 14, 20);
    sea(g, t, DAY, 60);
    const sh = worldShip('vraquier_panamax', gen), wy = 92, bx = bowAt(sh, 96, 196);
    sh.draw(g, bx, wy);
    const hx = Math.round(bx + sh.x(0.55 + Math.min(u, 2) * 0.03)), hy = deckUnder(sh, bx, wy, hx);
    const sy = hy - 16;
    R(g, 176, 24, 6, 78, '#5a6066'); R(g, 182, 30, 14, 10, '#d8c030'); R(g, hx - 4, 22, 186 - hx, 4, '#d8c030'); line(g, 179, 14, hx, 22, '#5a6066'); R(g, 177, 12, 4, 12, '#5a6066'); // le chargeur : tour, flèche
    R(g, hx - 1, 26, 4, sy - 26, '#5a6066'); R(g, hx - 2, sy - 2, 6, 2, '#3a3e44'); // la goulotte
    for (let i = 0; i < 40; i++) { const k = (t * 2 + i / 40) % 1; R(g, hx + (hash(i, 1) % 3), sy + k * 16, 1, 1, i % 3 ? '#fbf8ee' : '#e0dcd0'); } // le filet de sable blanc
    smoke(g, hx + 1, hy - 1, t, { n: 10, color: '#f8f4e8', alpha: 0.6, rise: 3, drift: 4, size: 2, seed: 3, life: 1.4 }); // le nuage de poussière blanche
    R(g, 0, 100, W, 12, '#7a7e82'); R(g, 0, 100, W, 1, '#9a9ea2');
    for (let i = 0; i < 3; i++) { const x = (100 + u * 20 + i * 30) % 220 - 10; R(g, x, 96, 16, 4, '#5a6066'); R(g, x, 95, 16, 1, '#f8f4e8'); } // le tapis du quai
    gulls(g, t, 2, [40, 30]);
    return;
  }
  // La carrière : collines de sable blanc, la pelle charge le tombereau, le tapis monte au tas.
  g.drawImage(bands('ng-sand-sky', ['#6aa8e0', '#84b8e6', '#a0c8ec', '#bcd8f0'], 84), 0, 0);
  dunes(g, 60, t);
  R(g, 0, 84, W, 28, '#e6e0d0'); for (let x = 0; x < W; x += 6) R(g, x + (hash(x, 1) % 4), 88 + hash(x, 2) % 18, 2, 1, '#d6d0c0');
  for (let x = 150; x < 196; x++) { const h = Math.round(84 - Math.max(0, 24 - Math.abs(x - 176) * 1.1)); R(g, x, h, 1, 84 - h, '#f6f2e6'); R(g, x, h, 1, 1, '#ffffff'); if (x > 176) R(g, x, h + 1, 1, 83 - h, '#e6e0d0'); } // le tas blanc
  line(g, 110, 86, 174, 58, '#3a3e44'); line(g, 110, 87, 174, 59, '#3a3e44'); for (let k = 0; k < 5; k++) R(g, 116 + k * 12, 86 - (k * 12 + 6) * 0.44, 1, 6 + k * 5, '#5a6066'); // le tapis sur ses pieds
  for (let i = 0; i < 6; i++) { const k = (t * 0.6 + i / 6) % 1; R(g, 110 + k * 64, 84 - k * 28, 3, 1, '#fbf8ee'); }
  for (let i = 0; i < 10; i++) { const k = (t * 1.5 + i / 10) % 1; R(g, 174 + (hash(i, 7) % 3), 59 + k * 6, 1, 1, '#fbf8ee'); }
  const a = (Math.sin(t * 2.4) + 1) / 2; excavator(g, 46, 92, a);
  R(g, 62, 80, 26, 10, '#c86a2a'); R(g, 62, 78, 26, 3, '#f2eee2'); R(g, 88, 78, 10, 12, '#c86a2a'); R(g, 91, 80, 5, 4, '#2a3a4a'); // le tombereau, plein de blanc
  disc(g, 68, 92, 3, '#16181a'); disc(g, 92, 92, 3, '#16181a');
  if (a > 0.6) for (let i = 0; i < 5; i++) R(g, 40 - a * 6 + (hash(i, 9) % 6), 76 + (hash(i, 8) % 4), 1, 1, '#ffffff');
}

// ---------- Conteneurs de centres de données : la salle de serveurs dans une boîte ----------
const LED = ['#4adf6a', '#4ab8f0', '#4adf6a', '#f0c040'];
function dataBox(g, x, y, w = 24, h = 10, t = 0) { // conteneur blanc, grilles d'aération, bande bleu nuit, voyant
  R(g, x, y, w, h, '#eef0f2'); R(g, x, y, w, 1, '#ffffff'); R(g, x, y + h - 1, w, 1, '#b8bec4');
  for (let i = 2; i < w - 6; i += 3) R(g, x + i, y + 2, 2, h - 5, '#c4ccd4');
  R(g, x + w - 5, y + 1, 1, h - 2, '#1e3a5a'); R(g, x + w - 3, y + 2, 1, 1, Math.floor(t * 3) % 2 ? '#4ab8f0' : '#1a4a6a');
}
function paintDataCenter(g, t, gen) {
  if (t >= CUT[0] && t < CUT[1]) { // dans la boîte : les baies de serveurs, mille voyants, les ventilateurs, puis les portes se ferment
    const s = t - CUT[0];
    R(g, 0, 0, W, H, '#0c1218');
    g.save(); g.scale(2, 2);
    R(g, 2, 2, 96, 52, '#141c24');
    for (let r = 0; r < 4; r++) { // quatre baies
      const x = 6 + r * 23; R(g, x, 6, 20, 44, '#1e262e'); R(g, x, 6, 20, 1, '#3a4652');
      for (let u = 0; u < 10; u++) {
        R(g, x + 1, 8 + u * 4, 18, 3, '#262f38');
        for (let k = 0; k < 4; k++) if ((hash(r * 40 + u * 4 + k, Math.floor(t * 8 + k)) % 3)) R(g, x + 3 + k * 2, 9 + u * 4, 1, 1, LED[(r + u + k) % 4]);
        R(g, x + 13, 9 + u * 4, 5, 1, '#3a4652');
      }
    }
    for (let i = 0; i < 3; i++) { const fx = 20 + i * 30, a = t * 18 + i; disc(g, fx, 4, 2.5, '#2a3440'); line(g, fx - Math.cos(a) * 2, 4 - Math.sin(a) * 2, fx + Math.cos(a) * 2, 4 + Math.sin(a) * 2, '#8a96a2'); } // les ventilateurs du plafond
    line(g, 6, 51, 96, 51, '#3a7ac8'); line(g, 6, 52, 96, 52, '#e0b020'); // les câbles au sol
    for (let i = 0; i < 10; i++) { const k = (t * 0.5 + i / 10) % 1; R(g, 4 + (hash(i, 3) % 92), 50 - k * 44, 1, 1, `rgba(140,200,255,${(0.35 * (1 - k)).toFixed(2)})`); } // l'air froid
    const close = ease(clamp01((s - 1.3) / 0.8)) * 50;
    if (close > 0) { R(g, 0, 0, close, 56, '#e8ecee'); R(g, 100 - close, 0, close, 56, '#e8ecee'); for (const x of [close - 3, 100 - close + 2]) R(g, x, 0, 1, 56, '#a8b0b6'); R(g, close - 6, 24, 2, 10, '#6a7076'); R(g, 104 - close, 24, 2, 10, '#6a7076'); } // les portes
    g.restore();
    return;
  }
  if (t >= CUT[1]) { // le porte-conteneurs en mer, les boîtes blanches aux voyants bleus en haut de la pile
    const u = t - CUT[1];
    g.drawImage(bands('ng-dc-sea', ['#90b8d8', '#a8c8e0', '#c0d8e8', '#e8e4d4'], 56), 0, 0);
    cloud(g, 40, 18, 30); cloud(g, 140, 28, 22);
    sea(g, t, DAY, 56);
    const sh = worldShip('pc_panamax', gen, WORLD_HULL, true), wy = 92, bx = bowAt(sh, 94 + u * 8, 196);
    sh.draw(g, bx, wy);
    for (let i = 0; i < 3; i++) { const x = Math.round(bx + sh.x(0.4 + i * 0.12)); const y = Math.round(wy + sh.top) + 12; dataBox(g, x, y - 6, 12, 6, t + i); }
    for (let i = 0; i < 6; i++) R(g, Math.round(bx - sh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(255,255,255,0.6)');
    return;
  }
  // L'usine au bord du quai : un technicien referme le module, le portique le soulève vers le navire.
  g.drawImage(bands('ng-dc-sky', ['#9ac0dc', '#b0cee4', '#c8dcea', '#dce8f0'], 86), 0, 0);
  R(g, 0, 40, 74, 46, '#d0d4d8'); R(g, 0, 40, 74, 2, '#a8b0b6'); for (let x = 6; x < 74; x += 10) R(g, x, 50, 6, 3, '#6a8aa8'); // le hall de montage
  const sh = worldShip('pc_panamax', gen, WORLD_HULL, true), bx = bowAt(sh, 150, 220);
  sea(g, t, DAY, 74, 74, 86); sh.draw(g, bx, 84);
  R(g, 0, 86, W, 26, '#7a7e82'); R(g, 0, 86, W, 1, '#9a9ea2'); for (let x = 0; x < W; x += 18) R(g, x, 100, 9, 1, '#e8e4d0');
  const lift = ease(clamp01((t - 1.3) / 1.2)), cy = 90 - lift * 54, doors = clamp01((t - 0.3) / 0.8);
  gantry(g, 96, 86, { reach: 80, back: 10, color: '#e3b33b', trolley: 120, hoist: Math.round(cy - 2), top: 26 });
  if (lift === 0) { // le module au sol, portes ouvertes sur les baies qui clignotent
    R(g, 107, 89, 28, 12, '#eef0f2'); R(g, 108, 90, 26, 10, '#10161c'); for (let r = 0; r < 4; r++) R(g, 109 + r * 6, 91, 5, 8, '#1e262e');
    for (let k = 0; k < 16; k++) if (hash(k, Math.floor(t * 8)) % 2) R(g, 110 + (k % 4) * 6, 92 + Math.floor(k / 4) * 2, 1, 1, LED[k % 4]); // les baies qui clignotent
    const d = Math.round(doors * 13); R(g, 108, 90, d, 10, '#e4e8ea'); R(g, 134 - d, 90, d, 10, '#e4e8ea'); if (d) R(g, 120, 90, 1, 10, doors > 0.95 ? '#a8b0b6' : '#e4e8ea');
    person(g, 138, 93, '#e8a020', { head: '#8a5a3a', legs: '#2a3040', step: 0 });
  } else { dataBox(g, 108, Math.round(cy), 26, 10, t); line(g, 112, cy, 120, cy - 2, '#3a3f46'); line(g, 130, cy, 120, cy - 2, '#3a3f46'); person(g, 142, 93, '#e8a020', { head: '#8a5a3a', legs: '#2a3040', step: Math.floor(t * 4) % 2 }); }
}

// ---------- Verre métallique : la roue de cuivre, la bille qui rebondit sans fin ----------
function paintMetalGlass(g, t, gen) {
  if (t >= CUT[0] && t < CUT[1]) { // la démonstration : une bille d'acier rebondit sur une plaque de verre métallique, presque sans perdre
    const s = t - CUT[0];
    g.drawImage(bands('ng-mg-lab', ['#dfe6ea', '#e4eaee', '#e8eef0', '#eceff1'], H), 0, 0); // le labo en plein jour
    g.save(); g.scale(2, 2);
    R(g, 4, 4, 30, 30, '#9cc6e4'); cloud(g, 10, 16, 14); R(g, 18, 4, 1, 30, '#f4f6f6'); R(g, 4, 18, 30, 1, '#f4f6f6'); R(g, 3, 3, 32, 1, '#c8d0d6'); R(g, 3, 34, 32, 1, '#c8d0d6'); // la fenêtre
    for (let i = 0; i < 8; i++) R(g, 34 + i * 4, 34 + i * 2, 6, 1, 'rgba(255,255,240,0.35)'); // le soleil sur le mur
    R(g, 0, 46, 100, 10, '#f4f6f6'); R(g, 0, 46, 100, 1, '#ffffff'); R(g, 0, 48, 100, 1, '#c8d0d6'); // la paillasse blanche
    R(g, 20, 40, 60, 4, '#c8d0d8'); R(g, 20, 40, 60, 1, '#ffffff'); R(g, 20, 43, 60, 1, '#7a8692'); R(g, 22, 44, 56, 2, '#5a6470'); // la plaque miroir sur son socle
    R(g, 84, 4, 2, 42, '#8a949e'); R(g, 54, 4, 32, 2, '#8a949e'); R(g, 46, 2, 8, 4, '#5a6470'); R(g, 49, 6, 2, 1, '#3a4450'); R(g, 80, 44, 10, 2, '#5a6470'); // le statif et le lanceur
    const fall = 0.45, k = s - fall; // la chute, puis des rebonds qui ne perdent que 7 % de hauteur
    let yb;
    if (k < 0) yb = 8 + 31 * (Math.max(0, s) / fall) ** 2;
    else { const per = 0.5, n = Math.floor(k / per), ph = (k % per) / per; yb = 39 - 31 * 0.93 ** (n + 1) * 4 * ph * (1 - ph); }
    disc(g, 50, yb - 2, 2.5, '#8a96a2'); disc(g, 49.5, yb - 2.5, 1.5, '#c8d0d8'); R(g, 49, yb - 4, 1, 1, '#ffffff'); // la bille
    R(g, 48, 41, 5, 1, `rgba(110,122,134,${(0.6 * (1 - (39 - yb) / 31)).toFixed(2)})`); // son reflet dans la plaque
    if (yb > 37) for (let i = 0; i < 4; i++) R(g, 46 + i * 2, 38 - (i % 2), 1, 1, '#ffffff');
    g.restore();
    return;
  }
  if (t >= CUT[1]) { // le cargo polyvalent emporte les bobines, qui brillent au soleil
    const u = t - CUT[1];
    g.drawImage(bands('ng-mg-sea', ['#8ab8d8', '#a4c8e0', '#bed8e8', '#d4e4ee'], 56), 0, 0);
    disc(g, 170, 20, 7, '#fff8e0'); cloud(g, 30, 24, 28);
    sea(g, t, DAY, 56);
    const sh = worldShip('polyvalent', gen), wy = 90, bx = bowAt(sh, 96 + u * 6, 180);
    sh.draw(g, bx, wy);
    for (let i = 0; i < 3; i++) {
      const x = Math.round(bx + sh.x(0.38 + i * 0.13)), y = deckUnder(sh, bx, wy, x) - 3;
      disc(g, x, y, 3, '#c8d2da'); disc(g, x, y, 1.2, '#5a6470'); R(g, x - 2, y - 3, 2, 1, '#ffffff');
      if ((Math.floor(t * 4) + i) % 4 === 0) { R(g, x - 4, y - 5, 1, 1, '#ffffff'); R(g, x - 6, y - 5, 5, 1, 'rgba(255,255,255,0.7)'); R(g, x - 4, y - 7, 1, 5, 'rgba(255,255,255,0.7)'); } // l'éclat du soleil
    }
    for (let i = 0; i < 6; i++) R(g, Math.round(bx - sh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(255,255,255,0.6)');
    return;
  }
  // L'atelier : le creuset verse le métal en fusion sur la roue de cuivre, un ruban miroir s'en échappe et s'enroule.
  g.drawImage(bands('ng-mg-hall', ['#3a4048', '#40464e', '#464c54', '#4c525a'], 84), 0, 0);
  for (let x = 8; x < W; x += 24) R(g, x, 0, 3, 84, '#343a42');
  R(g, 0, 84, W, 28, '#2e3238'); R(g, 0, 84, W, 1, '#5a6068');
  const cx = 70, cy = 64, a = t * 9;
  R(g, cx - 3, cy, 6, 20, '#4a5058'); disc(g, cx, cy, 15, '#b8683a'); disc(g, cx, cy, 13, '#d88a4a'); disc(g, cx, cy, 4, '#6a4028');
  for (let i = 0; i < 4; i++) { const b = a + i * PI / 2; line(g, cx, cy, cx + Math.cos(b) * 12, cy + Math.sin(b) * 12, '#a85a2a'); } // la roue qui tourne
  R(g, cx - 10, 22, 14, 14, '#6a7078'); R(g, cx - 12, 22, 18, 2, '#8a9098'); R(g, cx - 4, 36, 3, 4, '#ff8a2a'); // le creuset
  for (let y = 40; y < cy - 15; y++) R(g, cx - 3 + ((y + Math.floor(t * 10)) % 2), y, 1, 1, '#ffb040');
  R(g, cx - 4, cy - 16, 3, 1, '#ffe080');
  for (let i = 0; i < 46; i++) { const x = cx + 2 + i * 2, y = cy - 15 - Math.sin(i / 7 + t * 3) * 2 + i * 0.15; R(g, x, y, 2, 1, (i + Math.floor(t * 12)) % 5 ? '#d8dee4' : '#ffffff'); } // le ruban qui file
  disc(g, 172, 66, 12, '#a8b2ba'); for (let r = 4; r < 12; r += 2) { g.strokeStyle = r % 4 ? '#e0e6ea' : '#8a949c'; g.lineWidth = 1; g.beginPath(); g.arc(172, 66, r, 0, PI * 2); g.stroke(); } R(g, 170, 66, 4, 18, '#4a5058'); // la bobine
  person(g, 40, 77, '#c0c8d0', { head: '#c0c8d0', legs: '#5a6068', step: 0 }); R(g, 41, 78, 2, 1, '#e0b040'); // l'opérateur en combinaison aluminisée, la visière dorée
  for (let i = 0; i < 10; i++) { const k = (t * 1.2 + i / 10) % 1; if (k < 0.6) R(g, cx - 2 + k * 18 * Math.cos(i), cy - 15 + k * 10 * Math.sin(i * 2) - k * 6, 1, 1, '#ffd060'); } // les étincelles
  vignette(g, 'rgba(20,20,30,A)', 0.25);
}

// ---------- Méthanol vert : du bois et de l'air, une cheminée qui ne fume plus ----------
function paintMethanol(g, t, gen) {
  if (t >= CUT[0] && t < CUT[1]) { // la cheminée d'un navire : le tuyau se branche, la fumée noire s'éteint, il ne reste qu'un frisson d'air chaud
    const s = t - CUT[0];
    g.drawImage(bands('ng-meoh-close', ['#86b4d8', '#9cc2e0', '#b4d2e8', '#cce0ee'], H), 0, 0);
    cloud(g, 150, 30, 30);
    g.save(); g.scale(2, 2);
    R(g, 30, 22, 24, 34, '#2c3e50'); R(g, 30, 22, 24, 2, '#1a2632'); R(g, 30, 30, 24, 5, '#4aa86a'); R(g, 30, 30, 24, 1, '#7ad09a'); // la cheminée, sa bande verte
    R(g, 34, 18, 4, 5, '#2a2a2a'); R(g, 44, 18, 4, 5, '#2a2a2a');
    const clean = ease(clamp01((s - 0.7) / 0.9));
    if (clean < 1) for (const x of [36, 46]) smoke(g, x, 17, t, { n: 10, color: '#3a3a3a', alpha: 0.7 * (1 - clean), rise: 10, drift: 4, size: 3, seed: x, life: 2 });
    if (clean > 0) for (let i = 0; i < 16; i++) { const k = (t * 0.8 + i / 16) % 1; R(g, 33 + (hash(i, 2) % 14) + Math.sin(t * 6 + i) * 1.5, 17 - k * 16, 1, 1, `rgba(255,255,255,${(0.35 * clean * (1 - k)).toFixed(2)})`); } // l'air chaud qui tremble
    R(g, 0, 48, 30, 3, '#6a7076'); const plug = ease(clamp01(s / 0.6)); R(g, 0, 47, 4 + plug * 22, 5, '#3a3e44'); R(g, 2 + plug * 22, 46, 4, 7, '#4aa86a'); // le tuyau de soutage, son raccord vert
    g.restore();
    return;
  }
  if (t >= CUT[1]) { // le chimiquier emporte le méthanol vert ; deux dauphins sautent à l'étrave
    const u = t - CUT[1];
    g.drawImage(bands('ng-meoh-sea', ['#7ab4dc', '#94c4e4', '#b0d4ea', '#d0e4ee'], 56), 0, 0);
    cloud(g, 26, 20, 24); cloud(g, 120, 12, 30);
    sea(g, t, DAY, 56);
    const sh = worldShip('chimiquier', gen), wy = 90, bx = bowAt(sh, 84 + u * 7, 168);
    sh.draw(g, bx, wy);
    for (let d = 0; d < 2; d++) { // les dauphins
      const k = ((u * 0.7 + d * 0.45) % 1), x = bx + 8 + d * 10 + k * 14, y = wy + 2 - Math.sin(k * PI) * 9;
      if (k < 0.95) { const a = Math.cos(k * PI) * 0.8; R(g, x - 3, y, 7, 2, '#5a7a8a'); R(g, x - 3 - Math.round(a * 2), y + (a > 0 ? 1 : -1), 2, 1, '#5a7a8a'); R(g, x + 1, y - 1, 2, 1, '#5a7a8a'); R(g, x - 2, y + 2, 5, 1, '#c8d8e0'); }
    }
    for (let i = 0; i < 6; i++) R(g, Math.round(bx - sh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(255,255,255,0.6)');
    return;
  }
  // L'usine : les camions versent les copeaux de bois, la colonne de distillation, les cuves à bande verte, la forêt derrière.
  g.drawImage(bands('ng-meoh-sky', ['#8ab8d8', '#a4c8e0', '#bed8e8', '#d4e4ee'], 84), 0, 0);
  for (let x = 0; x < W; x++) { const h = Math.round(48 + Math.sin(x / 17) * 4 + Math.sin(x / 6) * 1.5); R(g, x, h, 1, 84 - h, '#3a7a4a'); if ((x + h) % 5 === 0) R(g, x, h + 1, 1, 2, '#4a9a5a'); } // les collines boisées
  R(g, 0, 84, W, 28, '#8a8478'); R(g, 0, 84, W, 1, '#a8a294');
  for (let x = 0; x < 40; x++) { const h = Math.round(84 - Math.max(0, 16 - Math.abs(x - 16) * 0.7)); R(g, x, h, 1, 84 - h, '#a87a4a'); if (hash(x, 3) % 3 === 0) R(g, x, h + 2, 1, 1, '#c89a5a'); } // le tas de copeaux
  const tip = clamp01((t - 0.3) / 0.6) * clamp01((2.5 - t) / 0.4);
  R(g, 34, 86, 32, 3, '#3a3e44'); R(g, 64, 76, 12, 13, '#e0e4e6'); R(g, 70, 78, 5, 4, '#2a3a4a'); disc(g, 42, 90, 3, '#16181a'); disc(g, 70, 90, 3, '#16181a'); // le camion
  g.save(); g.translate(36, 86); g.rotate(-tip * 0.55); R(g, 0, -11, 28, 11, '#4a8a5a'); R(g, 0, -11, 28, 1, '#6aaa7a'); R(g, 1, -13, 26, 2, '#a87a4a'); g.restore(); // la benne qui bascule par l'arrière
  if (tip > 0.5) for (let i = 0; i < 12; i++) { const k = (t * 2 + i / 12) % 1; R(g, 32 + hash(i, 4) % 4, 80 + k * 6, 2, 1, '#a87a4a'); } // les copeaux qui glissent
  R(g, 100, 22, 8, 62, '#d8dce0'); R(g, 100, 22, 2, 62, '#f0f2f4'); for (let y = 30; y < 80; y += 10) R(g, 98, y, 12, 1, '#9aa0a6'); // la colonne
  smoke(g, 104, 20, t, { n: 6, color: '#ffffff', alpha: 0.5, rise: 3, drift: 2, size: 2, seed: 1, life: 2 }); // de la vapeur d'eau, blanche
  for (let k = 0; k < 3; k++) { const x = 122 + k * 24; R(g, x, 56, 20, 28, '#e8ecee'); R(g, x, 56, 20, 2, '#ffffff'); R(g, x, 66, 20, 4, '#4aa86a'); R(g, x + 18, 58, 1, 26, '#c8ccd0'); } // les cuves
  line(g, 108, 70, 122, 70, '#9aa0a6'); line(g, 142, 64, 146, 64, '#9aa0a6');
  gulls(g, t, 2, [170, 26]);
}

// ---------- Batteries de réseau : l'usine géante, la charge qui monte, la ville qui s'allume ----------
function battBox(g, x, y, t, i = 0, w = 20) { // conteneur batterie blanc : grilles, voyant de charge vert
  R(g, x, y, w, 8, '#e8ecee'); R(g, x, y, w, 1, '#ffffff');
  for (let k = 2; k < w - 4; k += 4) R(g, x + k, y + 2, 2, 4, '#9aa4ac');
  R(g, x + w - 3, y + 3, 1, 1, (Math.floor(t * 2) + i) % 3 ? '#4adf6a' : '#1a5a2a');
}
function paintBatteries(g, t, gen) {
  if (t >= CUT[0] && t < CUT[1]) { // les modules dans le conteneur : la jauge de charge monte, case par case, en vert
    const s = t - CUT[0];
    R(g, 0, 0, W, H, '#1a2028');
    g.save(); g.scale(2, 2);
    R(g, 4, 4, 70, 48, '#242c36');
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) { const x = 8 + c * 11, y = 7 + r * 9; R(g, x, y, 9, 7, '#3a424c'); R(g, x, y, 9, 1, '#5a646e'); R(g, x + 1, y + 1, 2, 1, '#c87a3a'); R(g, x + 6, y + 1, 2, 1, '#c87a3a'); } // les modules, leurs bornes en cuivre
    for (let c = 0; c < 5; c++) line(g, 13 + c * 11, 8, 18 + c * 11, 8, '#c87a3a');
    R(g, 80, 6, 14, 44, '#0e1318'); R(g, 80, 6, 14, 1, '#4a5662');
    const lvl = Math.min(8, Math.floor(clamp01(s / 1.8) * 9));
    for (let k = 0; k < 8; k++) R(g, 82, 44 - k * 5, 10, 4, k < lvl ? (k < 2 ? '#e0a020' : '#4adf6a') : '#1e262e'); // la jauge
    if (lvl >= 8 && Math.floor(t * 4) % 2) R(g, 80, 6, 14, 1, '#4adf6a');
    g.restore();
    vignette(g, 'rgba(0,0,0,A)', 0.25);
    return;
  }
  if (t >= CUT[1]) { // le soir doré : le porte-conteneurs passe devant la ville, les fenêtres s'allument une à une
    const u = t - CUT[1];
    g.drawImage(bands('ng-batt-eve', ['#e8a070', '#f0b884', '#f4c898', '#f8d8b0'], 60), 0, 0); // le soir orangé (le violet est celui des fouilles)
    disc(g, 30, 58, 9, '#fff0c8');
    for (let b = 0; b < 12; b++) { // la ville sur la côte
      const x = 100 + b * 8, h = 10 + hash(b, 1) % 18; R(g, x, 60 - h, 7, h, '#5a4a52');
      for (let wy = 0; wy < h - 3; wy += 3) for (let wx = 1; wx < 6; wx += 2) if (hash(b * 50 + wy * 7 + wx, 9) % 100 < u * 55) R(g, x + wx, 60 - h + 2 + wy, 1, 1, '#ffe08a');
    }
    sea(g, t, { cols: ['#4a6a7a', '#40606f', '#365464', '#2c4858'], crest: '#f8c898' }, 60);
    const sh = worldShip('feeder', gen, WORLD_HULL, true), wy = 94, bx = bowAt(sh, 60 + u * 8, 150);
    sh.draw(g, bx, wy);
    for (let i = 0; i < 6; i++) R(g, Math.round(bx - sh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(255,240,220,0.6)');
    return;
  }
  // La gigausine : le long hall blanc, le chariot automatique sort un conteneur batterie, la rangée qui attend sous le soleil.
  g.drawImage(bands('ng-batt-sky', ['#8ab8d8', '#a4c8e0', '#bed8e8', '#d4e4ee'], 84), 0, 0);
  cloud(g, 160, 16, 24);
  R(g, 0, 30, 130, 54, '#eef0f2'); R(g, 0, 30, 130, 3, '#c8ccd0'); for (let x = 6; x < 130; x += 14) R(g, x, 36, 8, 3, '#7aa0c0'); // le hall
  for (let x = 2; x < 126; x += 6) R(g, x, 26, 5, 4, '#2a4a7a'); // les panneaux solaires du toit
  R(g, 60, 56, 30, 28, '#3a424c');
  R(g, 0, 84, W, 28, '#7a7e82'); R(g, 0, 84, W, 1, '#9a9ea2'); for (let x = 0; x < W; x += 20) R(g, x, 98, 10, 1, '#e8e4d0');
  for (let k = 0; k < 3; k++) { battBox(g, 136 + (k % 2) * 4, 76 - k * 8 + (k > 1 ? 0 : 0), t, k, 22); } // la pile qui attend
  const go = ease(clamp01((t - 0.3) / 2.0)), x = 64 + go * 52;
  R(g, x - 2, 82, 26, 3, '#e0b020'); disc(g, x + 2, 86, 1.5, '#16181a'); disc(g, x + 20, 86, 1.5, '#16181a'); R(g, x + 22, 80, 2, 2, (Math.floor(t * 4) % 2) ? '#f08a20' : '#a05a10'); // le chariot automatique, son gyrophare
  battBox(g, x, 74, t, 3, 22);
}

// variant : l'identifiant de la marchandise (data/goods.js).
const FILMS = { sable_silice: paintSand, data_center: paintDataCenter, verre_metal: paintMetalGlass, pales: paintBlades, hydrogene: paintHydrogen, methanol: paintMethanol, vaccins: paintVaccines, batteries: paintBatteries };
export function paintNewGood(g, t, o) {
  (FILMS[o.variant] || paintBlades)(g, t, GOODS[o.variant]?.future ? goodGen(o.variant) : 2030);
}
