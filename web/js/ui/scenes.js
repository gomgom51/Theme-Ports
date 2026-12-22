// Scènes d'événements : petites animations en pixel art, dessinées dans le code, montrées
// dans une fenêtre qui arrête le temps (naufrage, pirates, douane, garde-côtes, fouille sans résultat, colis livré,
// détention, marée noire, et les événements mondiaux de scenes-world.js).
// Un son facultatif par scène : sons/scene-<nom>.mp3.
import { h } from './dom.js';
import { W, H, hash, clamp01, ease, rgb, R, bands, sea, stars, vignette, cone, person, crate, skiff, wake, patrolBoat, box, heli, seal, padlock, quay, gulls, DAY, NIGHT, STORM, line, rain, board, cloud, disc, smoke, flame, arrow } from './pixel.js';
import { WORLD_SCENES } from './scenes-world.js';
import { HONOUR_SCENES } from './scenes-honours.js';
import { OFFICE_SCENES } from './scenes-office.js';
const sea_ = (...a) => sea(...a); // (la variable « sea » sert aussi de drapeau dans les scènes des glaces)
import { SHIP_TYPES } from '../data/ships.js';
import { getLang } from '../i18n.js';
import { KEYS, readFlag, writeFlag } from './storage.js';
import { sceneShip, bowAt, deckUnder, gangway } from './sceneship.js';
import { artOf } from './futureships.js';
import { paintCouncil } from './councilscene.js';
import { paintPortWorks } from './portworks.js';
import { paintTitanic } from './titanicscene.js';
import { paintNewGear } from './equipscenes.js';
import { paintHurricanePort } from './hurricanescene.js';
import { paintBrawl } from './brawlscene.js';
import { paintVote, VOTE_LOOP } from './votescene.js';
import { paintPact } from './pactscene.js';
import { paintStowPlan, paintDropOff } from './dealplan.js';
import { paintGangLevel, paintContacts, paintPartner } from './gangscenes.js';
import { paintNewGood } from './goodscenes.js';
import { DARK_CUT, darkFakes, darkSmokes, darkWaste, feedFakes, feedSmokes, feedWaste } from './darkfilms.js';
import { drawOfficeShot, officeLeft } from './officescene.js';
import { BROKER } from './broker.js';

// Le navire de la scène (sceneship.js) : son modèle, à l'échelle, posé par l'étrave.
// Un personnage (3 × 7) debout sur la rangée floor.
const stand = (floor) => Math.round(floor) - 7;

// Lettres de pixels (5 × 7) pour les gros titres des journaux.
const GLYPHS = {
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
};
function pixelWord(g, word, x, y, k, c) {
  [...word].forEach((ch, i) => (GLYPHS[ch] || []).forEach((row, ry) => [...row].forEach((b, rx) => { if (b === '1') R(g, x + (i * 6 + rx) * k, y + ry * k, k, k, c); })));
}
// La une d'un journal (centrée sur 0, 0 ; 124 × 84) : la photo est aux couleurs de la compagnie.
function newspaper(g, color, word) {
  R(g, -59, -39, 124, 84, 'rgba(0,0,0,0.45)');
  R(g, -62, -42, 124, 84, '#f2eee2');
  R(g, -58, -38, 116, 9, '#1d1d1d');
  for (let i = 0; i < 12; i++) R(g, -50 + i * 8.5, -35, 5, 3, '#f2eee2'); // le titre du journal
  R(g, -58, -28, 116, 1, '#1d1d1d'); R(g, -58, -26, 116, 0.6, '#1d1d1d');
  const k = 2, w = word.length * 6 * k - k;
  pixelWord(g, word, -w / 2, -23, k, '#b8322a');
  // La photo : un dirigeant qui se cache derrière sa mallette, bandeau noir sur les yeux.
  R(g, -58, -6, 46, 36, '#cfc9ba'); R(g, -58, -6, 46, 5, color);
  disc(g, -35, 8, 5, '#6e6a62'); R(g, -44, 14, 18, 16, '#4a4842'); R(g, -40, 6, 10, 2, '#111');
  R(g, -50, 15, 10, 8, '#7a5232'); R(g, -46, 14, 2, 1, '#5a3a22');
  // Les colonnes de texte.
  for (let col = 0; col < 2; col++) for (let r = 0; r < 12; r++) {
    const x = -6 + col * 33, len = r % 5 === 4 ? 18 : 29;
    R(g, x, -6 + r * 3, len, 1.3, '#7a7468');
  }
}

// Silhouette d'un modèle pour les scènes : pétrolier, vraquier ou cargo / porte-conteneurs.
export function shipKind(type) {
  const holds = SHIP_TYPES[type]?.holds || [];
  if (holds.some((h) => ['liquide', 'chimique', 'gpl', 'gnl'].includes(h))) return 'tank';
  return holds[0] === 'vrac' ? 'bulk' : 'box';
}
// Pavillon de compagnie qui claque au vent (6 × 4, bande blanche), hampe en x, sommet en y.
function companyFlag(g, x, y, color, t, raise = 1, pole = 14) {
  R(g, x, y, 1, pole, '#d8d8d8');
  const fy = Math.round(y + (1 - raise) * (pole - 4));
  for (let c = 0; c < 6; c++) {
    const dy = Math.round(Math.sin(t * 7 - c * 0.9) * (c / 6) * 1.2);
    R(g, x + 1 + c, fy + dy, 1, 4, color); R(g, x + 1 + c, fy + dy + 1, 1, 1, '#f4f4f4');
  }
}

const PI = Math.PI;

// ---------- Glaces ----------
const ICE_C = { ice: '#dceaf2', shade: '#b8d0de', crack: '#8fb0c4', snow: '#f4f8fb' };
// Neige qui tombe en tourbillonnant (densité n, vitesse v).
function snow(g, t, n = 60, v = 14, wind = 6) {
  for (let i = 0; i < n; i++) {
    const x = (hash(i, 71) % (W + 20) + t * wind + Math.sin(t * 1.3 + i) * 3) % (W + 20) - 10;
    const y = (hash(i, 72) % H + t * (v + (i % 5) * 2)) % H;
    R(g, x, y, i % 7 ? 1 : 2, i % 7 ? 1 : 2, ICE_C.snow);
  }
}
// Banquise sur une rangée de mer, de x0 à x1, avec ses fissures.
function iceRow(g, y, x0, x1, crackSeed = 0) {
  if (x1 <= x0) return;
  R(g, x0, y, x1 - x0, 1, (y & 3) ? ICE_C.ice : ICE_C.shade);
  for (let x = Math.ceil(x0 / 7) * 7; x < x1; x += 7) if (hash(x + crackSeed, y) % 9 === 0) R(g, x, y, 2 + (hash(x, y + 1) % 4), 1, ICE_C.crack);
}
// Port enneigé : entrepôts, grue et lampadaires (quai à droite).
function snowyQuay(g, t, lights = 1) {
  R(g, 150, 70, 50, 42, '#5b6068'); R(g, 150, 70, 50, 2, ICE_C.snow);
  R(g, 160, 50, 30, 20, '#7a6a5e'); R(g, 158, 48, 34, 3, ICE_C.snow); R(g, 168, 60, 6, 10, '#3b332d');
  R(g, 188, 30, 2, 40, '#a8823a'); R(g, 166, 30, 26, 2, '#a8823a'); R(g, 166, 29, 26, 1, ICE_C.snow); R(g, 170, 32, 1, 10, '#555');
  for (const x of [154, 196]) {
    R(g, x, 58, 1, 12, '#3c434c'); R(g, x - 1, 56, 3, 2, lights ? '#ffd98a' : '#8a8f96');
    if (lights) cone(g, x, 58, x - 8, 72, x + 8, 72, '#ffd98a', 0.15 + 0.03 * Math.sin(t * 7 + x));
  }
}
// Plaque de glace vue en perspective (ellipse aplatie), centre (cx, cy), demi-largeur r.
function floe(g, cx, cy, r, seed = 0) {
  const rh = Math.max(1, r * 0.32);
  for (let y = Math.ceil(cy - rh); y <= cy + rh; y++) {
    if (y < 56 || y >= H) continue;
    const half = r * Math.sqrt(Math.max(0, 1 - ((y - cy) / rh) ** 2));
    iceRow(g, y, Math.round(cx - half), Math.round(cx + half), seed);
  }
}
const FLOES = Array.from({ length: 16 }, (_, k) => ({ x: hash(k, 73) % W, y: 58 + (hash(k, 74) % 52), r: 6 + (hash(k, 75) % 12) }));
function polarBear(g, x, y, step) {
  R(g, x, y, 10, 4, '#f2efe6'); R(g, x + 9, y - 1, 4, 3, '#f2efe6'); R(g, x + 12, y, 1, 1, '#1b1b1b');
  R(g, x + 1, y + 4, 2, 2 - step, '#e4e0d4'); R(g, x + 7, y + 4, 2, 1 + step, '#e4e0d4');
}
function icebreaker(g, x, y) { // brise-glace (proue à droite)
  R(g, x - 16, y - 4, 34, 4, '#c0392b'); R(g, x + 18, y - 3, 3, 2, '#c0392b'); R(g, x - 14, y, 30, 2, '#1d1d1d');
  R(g, x - 10, y - 12, 14, 8, '#f4f4f4'); R(g, x - 8, y - 10, 10, 2, '#24323c'); R(g, x - 6, y - 17, 5, 5, '#e3b33b'); R(g, x - 6, y - 17, 5, 1, '#1b1b1b');
}

// ---------- Incidents ----------
// Remorqueur vu de profil (proue vers dir : 1 à droite, -1 à gauche), flottaison à y.
function tugSide(g, x, y, dir = 1) {
  x = Math.round(x); y = Math.round(y);
  R(g, x - 9, y - 3, 18, 3, '#b8332c'); R(g, x - 8, y, 16, 1, '#1d1d1d');
  R(g, x + (dir > 0 ? 6 : -9), y - 4, 3, 1, '#b8332c');
  R(g, x - 3 - dir, y - 8, 7, 5, '#f4f4f4'); R(g, x - 2 - dir, y - 7, 5, 1, '#24323c');
  R(g, x - dir * 4, y - 11, 2, 3, '#e3b33b');
}
// Gerbe de particules (étincelles, débris, embruns) issue de (x, y) à l'instant k (0 → 1).
function burst(g, x, y, k, n, cols, spread = 18, up = 16, seed = 0) {
  if (k < 0 || k > 1) return;
  for (let i = 0; i < n; i++) {
    const vx = ((hash(i, seed) % 200) / 100 - 1) * spread, vy = (0.3 + (hash(i, seed + 1) % 100) / 140) * up;
    R(g, x + vx * k, y - vy * k + 20 * k * k, 1 + (i % 3 === 0), 1, cols[i % cols.length]);
  }
}

// Le colis discret : carton brun, sangle crème (colis livré, proposition, fouille sans résultat).
function parcel(g, x, y) { R(g, x, y, 4, 3, '#c89a5a'); R(g, x, y + 1, 4, 1, '#e8dcc0'); R(g, x + 2, y, 1, 3, '#e8dcc0'); }

// ---------- Fouille sans résultat : l'équipage rit ----------
// Choix du propriétaire (2026-11-29) : plan large du vrai navire, puis gros plan sur le pont. Les marins restent
// les silhouettes de person(), agrandies, sans visage : le rire passe par le mouvement.
const SKIN = '#e8b98f', LEGS = '#2a2f38';
// Un marin qui rit (3 × 7 unités, comme person()). mode : still, wipe (s'essuie le front), reach (tend le bras),
// laugh (tête renversée, épaules qui sautent, main sur le ventre), cheer (saute, bras en l'air), bent (plié en deux,
// main sur la cuisse). k : 0 ou 1, le rythme du rire ; dir : 1 tourné vers la droite ; bare : sans couvre-chef
// (lancé en l'air) ; legs : couleur des jambes (combinaison de travail) ; onLaugh(x, y) : la tête secouée de rire, pour
// y dessiner des traits (en unités du marin).
function laugher(g, x, y, body, { hat = null, legs = LEGS, mode = 'still', k = 0, dir = 1, bare = false, onLaugh = null } = {}) {
  x = Math.round(x); y = Math.round(y);
  const cap = bare ? null : hat;
  // Un rectangle en coordonnées du marin (dx vers l'avant), retourné quand il regarde à gauche.
  const P = (dx, dy, w, hh, c) => R(g, dir > 0 ? x + dx : x + 2 - dx - w + 1, y + dy, w, hh, c);
  const head = (dx, dy) => { P(dx, dy, 1, 1, cap || SKIN); if (cap) P(dx - 1, dy, 3, 1, cap); P(dx, dy + 1, 1, 1, SKIN); };
  const laughs = (dx, dy) => { if (k && onLaugh) onLaugh(dir > 0 ? x + dx : x + 2 - dx, y + dy); };
  if (mode === 'cheer') {
    const up = k ? -2 : 0;
    P(0, 5 + up, 1, 2, legs); P(2, 5 + up, 1, 2, legs);
    head(1, up); P(0, 2 + up, 3, 3, body);
    P(-1, 2 + up, 1, 1, body); P(3, 2 + up, 1, 1, body); P(-1, 1 + up, 1, 1, SKIN); P(3, 1 + up, 1, 1, SKIN);
    return;
  }
  P(0, 5, 1, 2, legs); P(2, 5, 1, 2, legs);
  if (mode === 'laugh') { // les épaules sautent, les pieds restent ; la tête part en arrière
    if (k) { P(0, 4, 1, 1, legs); P(2, 4, 1, 1, legs); }
    P(0, 2 - k, 3, 3, body);
    if (k) { P(0, -1, 1, 1, cap || SKIN); if (cap) P(-1, -1, 3, 1, cap); P(1, 0, 1, 1, SKIN); laughs(1, 0); }
    else head(1, 0);
    P(2, 3 - k, 1, 1, SKIN);
    return;
  }
  if (mode === 'bent') { // buste à l'horizontale, tête baissée en avant
    P(0, 3 + k, 3, 2 - k, body); P(3, 3 + k, 1, 1, body); if (k) P(0, 3, 1, 1, body);
    P(4, 3 + k, 1, 2, SKIN); P(4, 2 + k, 1, 1, cap || SKIN); if (cap) P(3, 2 + k, 1, 1, cap);
    P(3, 4 + k, 1, 1, SKIN);
    laughs(4, 2 + k);
    return;
  }
  head(1, 0); P(0, 2, 3, 3, body);
  if (mode === 'wipe') { P(3, 2, 1, 1, body); P(2, 1, 1, 1, SKIN); }
  if (mode === 'reach') { P(3, 2, 2, 1, body); P(5, 2, 1, 1, SKIN); }
}
// Traits de rire autour d'une tête (cx, cy en pixels de scène), dessinés à un pixel, de part et d'autre (écart r).
function laughStrokes(g, cx, cy, r) {
  for (const sd of [-1, 1]) {
    const x = Math.round(cx + sd * r);
    R(g, x + sd * 2, cy - 6, 2, 2, '#fff3d6'); R(g, x + sd, cy - 4, 2, 1, '#fff3d6');
    R(g, x + sd * 3 - (sd < 0 ? 1 : 0), cy - 1, 3, 1, '#fff3d6');
  }
}
// Couvre-chef lancé en l'air (p : 0 → 1 sur le vol), qui tourne ; renvoie true pendant le vol.
function flyingCap(g, x, y, p, c, height) {
  if (p <= 0 || p >= 1) return false;
  const spin = Math.floor(p * 10) % 2;
  R(g, x + (spin ? 0 : 1), y - Math.sin(p * PI) * height, spin ? 3 : 1, spin ? 1 : 2, c);
  return true;
}
// Éclat qui clignote : le colis, bien caché, fait un clin d'œil.
function glint(g, x, y, t) {
  const k = Math.floor(t * 6) % 3;
  if (k === 2) return;
  R(g, x, y, 1, 1, '#ffffff');
  if (!k) { R(g, x - 1, y, 1, 1, '#fff6c8'); R(g, x + 1, y, 1, 1, '#fff6c8'); R(g, x, y - 1, 1, 1, '#fff6c8'); R(g, x, y + 1, 1, 1, '#fff6c8'); }
}
const DUSK = { sky: ['#241a36', '#43284a', '#73384f', '#a9504a', '#d3834f'], sea: { cols: ['#3a3552', '#2f2c47', '#26243c', '#1d1c31'], crest: '#8a7aa3' } };
const SEARCH_CREW = [{ body: '#1d2f55', hat: '#f4f4f4' }, { body: '#ff8c1a', hat: '#ffffff' }, { body: '#2b4d6e', hat: '#b8322a' }]; // capitaine, deux marins
// Point d'équipage (crewxp) : qui se range sur le pont, selon le niveau (CREW_LEVELS), comme sur les portraits de
// l'onglet Équipage : des matelots, puis un officier aux jumelles, puis le chef mécanicien, puis deux vieux briscards (à la
// tombée de la nuit, comme leur portrait). Un équipage marchand d'aujourd'hui : combinaisons, casques, chemise blanche à
// épaulettes ; les anciens travaillent encore, deux signes seulement (barbe grise, bonnet).
const CREW_LINEUP = [['deck', 'deck2', 'deck'], ['officer', 'deck', 'deck2'], ['officer', 'engineer', 'deck', 'deck2'], ['officer', 'engineer', 'old', 'old2']];
const CREW_LOOK = {
  deck: { body: '#ff8c1a', legs: '#e0761a', hat: '#ffffff', jumps: true }, // matelot, combinaison orange
  deck2: { body: '#2b4d6e', hat: '#b8322a', jumps: true }, // matelot, veste et bonnet
  officer: { body: '#f4f4f4', legs: '#1d2f55', hat: '#3b2b20', epaulettes: true, binoculars: true, jumps: true }, // officier (cheveux), jumelles
  engineer: { body: '#2f5d8a', legs: '#2f5d8a', hat: '#ffffff', spanner: true, jumps: true }, // chef mécanicien
  old: { body: '#5b6b3a', legs: '#3b4048', hat: '#a33a2c', beard: true, jumps: true }, // vieux briscard, toujours au travail : barbe grise, bonnet
  old2: { body: '#6b4a2e', legs: '#3b4048', hat: '#2f3a4a', beard: true, jumps: true },
};
const CUT = 2.5; // passage du plan large au gros plan

// ---------- Une « vraie » affaire : la voiture noire et les quatre hommes ----------
const GANG_CUT = 3.8; // passage au gros plan, une fois tout le monde descendu
const GANG_BUBBLE = [4.9, 5.9], GANG_TRUCK = 6; // la bulle du capitaine (une seconde), puis le camion
const NIGHT_SKY = ['#05070d', '#0b0f1c', '#121a2c', '#1a2438'];
const AMBER = '#d99a2b';
// Berline noire (24 × 9) tournée vers la gauche, roues posées sur la rangée y ; door : portières ouvertes (0 à 1).
function blackCar(g, x, y, t, door = 0) {
  x = Math.round(x); y = Math.round(y);
  R(g, x, y - 5, 24, 4, '#0d0d10'); R(g, x + 1, y - 6, 22, 1, '#141418');
  R(g, x + 6, y - 9, 12, 3, '#141418'); R(g, x + 7, y - 8, 4, 2, '#2a3344'); R(g, x + 12, y - 8, 4, 2, '#2a3344');
  R(g, x + 3, y - 1, 4, 2, '#000'); R(g, x + 17, y - 1, 4, 2, '#000'); R(g, x + 4, y - 1, 2, 1, '#3c434c'); R(g, x + 18, y - 1, 2, 1, '#3c434c');
  R(g, x, y - 4, 1, 1, '#fff6c0'); R(g, x + 23, y - 4, 1, 1, '#a3201c');
  R(g, x + 1, y - 2, 22, 1, '#26262c'); // le chrome du bas de caisse
  if (door > 0) for (const dx of [7, 12]) { R(g, x + dx, y - 8, 4, 6, '#5a4a2a'); R(g, x + dx + 4, y - 8, Math.max(1, Math.round(door * 2)), 6, '#0d0d10'); } // l'intérieur éclairé, la portière ouverte
}
// Le patron : long manteau, feutre noir à ruban ambre, écharpe claire, cigarette. k : échelle de la braise.
function boss(g, x, y, step, t) {
  person(g, x, y, '#2b2b30', { hat: '#111111', legs: '#1b1b1f', step });
  R(g, x, y - 2, 3, 1, '#111111'); R(g, x, y - 1, 3, 1, AMBER); R(g, x - 1, y, 5, 1, '#111111'); // le feutre, son ruban, le bord
  R(g, x + 1, y + 2, 1, 1, '#e8e2d0'); // l'écharpe
  R(g, x, y + 5, 3, 1, '#2b2b30'); // le manteau qui descend
  if (Math.floor(t * 2) % 3) R(g, x - 1, y + 1, 1, 1, '#ff7a2a'); // la braise
}
// Un gros bras (4 × 8) : carrure, costume sombre, crâne ras.
function goon(g, x, y, step) {
  x = Math.round(x); y = Math.round(y);
  R(g, x + 1, y, 2, 1, '#1a1410'); R(g, x + 1, y + 1, 2, 1, '#c99a74');
  R(g, x, y + 2, 4, 4, '#17171b'); R(g, x + 1, y + 2, 2, 1, '#e8e2d0'); // col de chemise
  R(g, x, y + 6, 1, 2 - (step ? 1 : 0), '#111114'); R(g, x + 3, y + 6, 1, 2, '#111114');
}
// Plan large : le navire à quai, la voiture arrive de la droite, ils descendent et marchent jusqu'au capitaine.
function gangWide(g, t, o) {
  g.drawImage(bands('sky-night-dark', NIGHT_SKY, 50), 0, 0);
  stars(g, t, 10, 24);
  disc(g, 30, 16, 4, '#d9dfe8'); disc(g, 32, 15, 4, NIGHT_SKY[0]); // mince croissant de lune
  sea(g, t, { cols: ['#141b2a', '#111726', '#0e1421', '#0b101b'], crest: '#3c4a66' }, 50, 50, 84);
  const sh = sceneShip(o), bx = bowAt(sh, 62, 112), wy = 81;
  sh.draw(g, bx, wy);
  quay(g, 84); R(g, 0, 84, W, H - 84, 'rgba(0,0,0,0.5)');
  const gx = Math.round(bx + sh.x(0.84)), gy = Math.round(wy + sh.rim(0.84));
  gangway(g, gx, gy, 84);
  const foot = gx + (84 - gy) + 3;
  // Le réverbère froid au bout du quai.
  R(g, 150, 58, 1, 30, '#3c434c'); R(g, 148, 55, 5, 3, '#bfd8ff');
  cone(g, 150, 58, 128, 100, 174, 100, '#bfd8ff', 0.08 + 0.02 * Math.sin(t * 9));
  // Le capitaine attend au pied de la passerelle, un marin un pas derrière.
  person(g, foot, 87, '#1d2f55', { hat: '#f4f4f4' }); person(g, foot - 5, 87, '#2b4d6e', { hat: '#b8322a' });
  // La voiture : elle entre, freine, s'arrête ; phares allumés.
  const stopX = foot + 34, cx = stopX + (1 - ease(clamp01(t / 2.2))) * 120;
  cone(g, cx, 90, cx - 46, 82, cx - 46, 100, '#fff6c0', 0.13);
  const door = clamp01((t - 2.4) / 0.3);
  blackCar(g, cx, 95, t, door);
  // Ils descendent (le patron d'abord), puis marchent vers le capitaine ; les gros bras en éventail derrière lui.
  const out = clamp01((t - 2.6) / 0.6), walk = ease(clamp01((t - 3.4) / 2));
  if (out <= 0) return;
  const step = walk > 0 && walk < 1 ? Math.floor(t * 5) % 2 : 0;
  const bx0 = stopX + 8, bx1 = foot + 8;
  const X = (from, to) => Math.round(from + (to - from) * walk);
  const men = [[stopX + 2, foot + 13, 86], [stopX + 14, foot + 18, 86], [stopX + 20, foot + 15, 88]];
  men.forEach(([a, b, y], i) => { if (out > (i + 1) * 0.25) goon(g, X(a, b), y, step); });
  boss(g, X(bx0, bx1), 87, step, t);
}
// Avant le plan de cale ou la carte marine (dealPlan, dropOff ; demande du propriétaire 2026-12-10) : plan moyen de nuit
// devant la coque, la berline garée phares allumés. Le patron va chercher le capitaine, l'emmène devant le capot et y
// déplie un papier (paper : sa couleur). Puis coupe sur le gros plan du papier.
const GANG_INTRO = 3.9;
function gangIntro(g, t, o, paper) {
  g.drawImage(bands('sky-night-dark', NIGHT_SKY, 50), 0, 0);
  stars(g, t, 6, 18);
  // La coque de près, comme dans le gros plan de 'deal' : tôles, hublots, liston aux couleurs de la compagnie
  R(g, 0, 22, W, 50, '#1c2433'); R(g, 0, 22, W, 2, '#3c4a66');
  for (let x = 6; x < W; x += 22) R(g, x, 26, 1, 46, '#161d29');
  for (let x = 14; x < W; x += 44) { R(g, x, 32, 4, 4, '#0d121b'); R(g, x + 1, 33, 2, 2, (x / 44) % 2 ? '#3a4660' : '#e8c46a'); }
  R(g, 0, 62, W, 3, o.color || '#c0392b'); R(g, 0, 65, W, 7, '#14191f');
  R(g, 0, 72, W, H - 72, '#2a2e35'); R(g, 0, 72, W, 1, '#4a5058');
  cone(g, 132, 92, 40, 70, 40, 112, '#fff6c0', 0.1 + 0.02 * Math.sin(t * 7)); // les phares
  // Plan moyen (× 3) : la berline à droite, capot vers la gauche ; le capitaine à gauche ; le patron vient le chercher
  g.save(); g.scale(3, 3);
  const carX = 44;
  blackCar(g, carX, 34, t, 0);
  const a = ease(clamp01((t - 0.1) / 1.1)), b = ease(clamp01((t - 1.6) / 1));
  const step = (a > 0 && a < 1) || (b > 0 && b < 1) ? Math.floor(t * 5) % 2 : 0;
  const bossX = Math.round(70 + (16 - 70) * a + (36 - 16) * b), capX = Math.round(8 + (29 - 8) * b);
  person(g, capX, 26, '#1d2f55', { hat: '#f4f4f4', step: b > 0 && b < 1 ? step : 0 });
  boss(g, bossX, 26, step, t);
  if (t > 1.2 && t < 1.7) R(g, bossX + 3, 28, 3, 1, '#2b2b30'); // il montre la voiture
  // Le papier qu'il déplie sur le capot
  const u = clamp01((t - 2.7) / 0.4);
  if (u > 0) { const w = Math.max(1, Math.round(u * 9)); R(g, carX, 28, w, 2, paper); if (u >= 1) R(g, carX + 4, 28, 1, 2, 'rgba(0,0,0,0.25)'); R(g, bossX + 3, 28, 2, 1, '#141418'); }
  g.restore();
  vignette(g, 'rgba(10,14,30,A)', 0.3);
}
// Le plan moyen, puis le gros plan qui s'ouvre comme dans 'deal' (deux bandes noires qui se referment et se rouvrent).
function withIntro(g, t, o, paper, close) {
  if (t < GANG_INTRO) gangIntro(g, t, o, paper); else close(g, t - GANG_INTRO, o);
  const v = t < GANG_INTRO ? clamp01((t - GANG_INTRO + 0.25) / 0.25) : clamp01((GANG_INTRO + 0.3 - t) / 0.3);
  if (v > 0) { const hh = Math.round(ease(v) * H / 2); R(g, 0, 0, W, hh, '#05070d'); R(g, 0, H - hh, W, hh, '#05070d'); }
}
// Gros plan (× 3) : la coque en fond, le capitaine à gauche, le patron et ses trois hommes face à lui, phares dans le dos.
function gangClose(g, t, o) {
  g.drawImage(bands('sky-night-dark', NIGHT_SKY, 50), 0, 0);
  stars(g, t, 6, 18);
  // La coque, de près : tôles, hublots, liston aux couleurs de la compagnie, coulures de rouille.
  R(g, 0, 22, W, 50, '#1c2433'); R(g, 0, 22, W, 2, '#3c4a66');
  for (let x = 6; x < W; x += 22) R(g, x, 26, 1, 46, '#161d29');
  for (let x = 14; x < W; x += 44) { R(g, x, 32, 4, 4, '#0d121b'); R(g, x + 1, 33, 2, 2, (x / 44) % 2 ? '#3a4660' : '#e8c46a'); }
  R(g, 0, 62, W, 3, o.color || '#c0392b'); R(g, 0, 65, W, 7, '#14191f');
  for (const x of [40, 101, 157]) R(g, x, 36, 1, 10 + (x % 7), '#5a3a26');
  R(g, 0, 72, W, H - 72, '#2a2e35'); R(g, 0, 72, W, 1, '#4a5058');
  cone(g, W + 10, 92, 40, 62, 40, 112, '#fff6c0', 0.12 + 0.02 * Math.sin(t * 7)); // les phares de la voiture, hors champ
  // Le camion : il entre par la droite ; les deux hommes de droite s'écartent pour lui laisser la place (choix du
  // propriétaire 2026-12-08 : avant, il s'arrêtait derrière eux), il se gare, cabine et conteneur dans le cadre.
  const tk = ease(clamp01((t - GANG_TRUCK) / 1.4)), stopX = 150;
  if (t >= GANG_TRUCK) bigTruck(g, stopX + (1 - tk) * 130, 89, t);
  g.save(); g.scale(3, 3);
  person(g, 3, 23, '#2b4d6e', { hat: '#b8322a' }); person(g, 9, 22, '#1d2f55', { hat: '#f4f4f4' });
  const idle = Math.floor(t * 1.5) % 2;
  const sidestep = t >= GANG_TRUCK ? ease(clamp01((t - GANG_TRUCK - 0.2) / 0.9)) : 0, sstep = sidestep > 0 && sidestep < 1 ? Math.floor(t * 6) % 2 : 0;
  goon(g, 31, 20, 0); goon(g, 43 - sidestep * 5, 21, sstep); goon(g, 50 - sidestep * 6, 20, sidestep > 0 ? sstep : idle);
  boss(g, 21, 22, 0, t);
  g.restore();
  // Le capitaine imagine un petit colis, comme d'habitude…
  if (t >= GANG_BUBBLE[0] && t < GANG_BUBBLE[1]) parcelBubble(g, 24, 38, clamp01((t - GANG_BUBBLE[0]) / 0.12));
  // La fumée de la cigarette.
  for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4) % 1; R(g, 61 - k * 6 + Math.sin(k * 6 + i) * 2, 69 - k * 18, 1, 1, `rgba(200,205,215,${0.5 * (1 - k)})`); }
}
// ---------- La banque saisit un navire ----------
const SEIZE_CUT = 2.6; // passage du gros plan au plan large
const BANK_SUIT = '#1e2a3a', BANK_TIE = '#b8322a';
// Gros plan (× 2) : la coque aux couleurs de la compagnie en fond, le banquier de face, le dossier du navire.
function seizureClose(g, t, o) {
  g.drawImage(bands('sky-overcast', ['#8f9ba4', '#a3aeb6', '#b6c0c7', '#c6cfd5'], 50), 0, 0);
  R(g, 0, 18, W, 58, '#2f3a44'); R(g, 0, 18, W, 2, '#4a5866'); // la coque, de près
  for (let x = 8; x < W; x += 26) R(g, x, 22, 1, 50, '#28323b');
  R(g, 0, 58, W, 4, o.color || '#c0392b'); R(g, 0, 62, W, 10, '#2a1d1d');
  for (const x of [30, 118, 170]) R(g, x, 30, 1, 12 + (x % 5), '#6a4a30');
  R(g, 0, 76, W, H - 76, '#5b6068'); R(g, 0, 76, W, 1, '#8a9099');
  g.save(); g.scale(2, 2);
  const sk = '#e8b98f', cx = 50;
  R(g, cx - 12, 32, 24, 14, BANK_SUIT); R(g, cx - 10, 31, 20, 1, BANK_SUIT); R(g, cx - 3, 31, 6, 3, '#f4f4f4'); // costume, chemise
  R(g, cx - 1, 32, 2, 10, BANK_TIE); R(g, cx - 2, 31, 4, 1, BANK_TIE);
  line(g, cx - 4, 32, cx - 1, 39, '#2c3c52'); line(g, cx + 3, 32, cx, 39, '#2c3c52');
  R(g, cx - 5, 18, 10, 12, sk); R(g, cx - 6, 22, 1, 3, sk); R(g, cx + 5, 22, 1, 3, sk); // la tête
  R(g, cx - 5, 18, 2, 4, '#9a9a9a'); R(g, cx + 3, 18, 2, 4, '#9a9a9a'); R(g, cx - 3, 17, 6, 1, '#9a9a9a'); // tempes grises
  R(g, cx - 4, 22, 3, 2, '#f4f4f4'); R(g, cx + 1, 22, 3, 2, '#f4f4f4'); R(g, cx - 3, 22, 1, 1, '#111'); R(g, cx + 2, 22, 1, 1, '#111'); // lunettes
  R(g, cx - 1, 22, 2, 1, '#2a2a2a'); R(g, cx - 4, 21, 3, 1, '#2a2a2a'); R(g, cx + 1, 21, 3, 1, '#2a2a2a'); // monture, sourcils froncés
  R(g, cx - 3, 26, 6, 1, '#9a9a9a'); R(g, cx - 2, 27, 4, 1, '#7a2a20'); // moustache, bouche pincée
  // Le dossier du navire (blanc à bande marine, comme sur son bureau) : ouvert, puis refermé d'un coup sec.
  const shut = t > 1.3, jolt = t > 1.3 && t < 1.42 ? 1 : 0;
  R(g, cx + 8, 36, 5, 8, BANK_SUIT); R(g, cx + 9, 43 + jolt, 4, 2, sk); // le bras
  if (shut) { R(g, cx + 6, 37 + jolt, 12, 8, '#f4f1e6'); R(g, cx + 6, 40 + jolt, 12, 2, '#2c4a6b'); }
  else { R(g, cx + 2, 35, 10, 8, '#f4f1e6'); R(g, cx + 12, 35, 10, 8, '#e8e4d8'); R(g, cx + 3, 37, 7, 1, '#9a9a9a'); R(g, cx + 3, 39, 6, 1, '#9a9a9a'); R(g, cx + 13, 37, 7, 1, '#9a9a9a'); R(g, cx + 14, 40, 3, 2, '#2c4a6b'); }
  R(g, cx - 13, 36, 4, 8, BANK_SUIT); R(g, cx - 13, 43, 3, 2, sk);
  g.restore();
}
// Un marin qui quitte le bord, sac de marin sur l'épaule (ou posé à ses pieds si down).
function sailorBag(g, x, y, body, hat, { step = 0, down = false } = {}) {
  person(g, x, y, body, { hat, step });
  if (down) { R(g, x + 3, y + 4, 3, 3, '#c8b98a'); R(g, x + 3, y + 4, 3, 1, '#a89868'); }
  else { R(g, x - 2, y + 1, 3, 3, '#c8b98a'); R(g, x - 2, y + 1, 3, 1, '#a89868'); }
}
const SEIZE_CREW = [['#ff8c1a', '#ffffff'], ['#2b4d6e', '#b8322a'], ['#1d2f55', '#f4f4f4']];
// Le navire passé au gris neutre des annonces du courtier : même dessin, couleurs éteintes (les couleurs de la
// compagnie ne tiennent pas qu'au liston, alors on désature tout le navire).
const greyCv = document.createElement('canvas'); greyCv.width = W; greyCv.height = H;
function drawGrey(g, sh, bx, wy) {
  const c = greyCv.getContext('2d');
  c.clearRect(0, 0, W, H); sh.draw(c, bx, wy);
  const img = c.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const v = Math.round((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 0.8 + 34); d[i] = d[i + 1] = v; d[i + 2] = Math.min(255, v + 6); }
  c.putImageData(img, 0, 0);
  g.drawImage(greyCv, 0, 0);
}
// Plan large : le navire, déjà gris, s'éloigne sans vous ; l'équipage reste sur le quai, sacs posés, le banquier repart.
function seizureSail(g, t, o) {
  const wy = 81, grey = sceneShip(o, 'box', { name: '' }), bx0 = bowAt(grey, 92, 140);
  const go = ease(clamp01((t - 0.3) / 4.4)), bx = Math.round(bx0 + go * (W + 30 - bx0 + grey.len));
  if (bx - grey.len < W) { drawGrey(g, grey, bx, wy); if (go > 0 && go < 1) wake(g, bx - grey.len, wy + 1, -1, t, 10); }
  quay(g, 84);
  R(g, 46, 84, 5, 4, '#3c434c'); R(g, 112, 84, 5, 4, '#3c434c'); // bittes d'amarrage, désormais vides
  g.save(); g.scale(2, 2);
  SEIZE_CREW.forEach(([b, h], i) => sailorBag(g, 12 + i * 9, 40, b, h, { down: true }));
  // Le banquier, dossier sous le bras, s'en va vers la droite.
  const k = clamp01((t - 1.2) / 3.6), x = 52 + k * 60, st = k > 0 && k < 1 ? Math.floor(t * 5) % 2 : 0;
  person(g, x, 40, BANK_SUIT, { hat: '#9a9a9a', legs: BANK_SUIT, step: st }); R(g, x + 1, 42, 1, 2, BANK_TIE); R(g, x - 2, 43, 2, 2, '#f4f1e6');
  g.restore();
  if (go >= 1) gulls(g, t - 4.7, 2, [150, 30], -1);
}
// ---------- Sanctions (embargo) ----------
// Une pièce d'or vue de profil (3 × 2), empilée.
function coin(g, x, y) { R(g, x, y, 3, 2, '#d9a83a'); R(g, x, y, 3, 1, '#f2cf4a'); }
// Taille de la mise selon l'amende : 150 k$ → peu, 12 M$ → tout.
const finePile = (fine) => Math.max(0.25, Math.min(1, Math.log10(Math.max(1e5, fine || 2e6) / 1e5) / 2.1));
// A : l'audience. Le marteau tombe trois fois ; à chaque coup, un tiers des pièces d'or s'envole.
// Les bannières portent la balance d'or, l'icône de l'embargo sur la carte.
function scales(g, x, y, c) {
  R(g, x, y, 1, 12, c); R(g, x - 6, y + 2, 13, 1, c); R(g, x - 2, y + 12, 5, 1, c);
  for (const sx of [x - 6, x + 6]) { line(g, sx, y + 3, sx - 2, y + 7, c); line(g, sx, y + 3, sx + 2, y + 7, c); R(g, sx - 3, y + 7, 7, 1, c); R(g, sx - 2, y + 8, 5, 1, c); }
}
function sanctionGavel(g, t, o) {
  R(g, 0, 0, W, H, '#d9dade'); // une salle d'audience en marbre clair, colonnes cannelées
  for (let i = 0; i < 14; i++) line(g, (i * 37) % W, (i * 23) % 60, (i * 37) % W + 14, (i * 23) % 60 + 9, '#c8cad0');
  for (const cx of [48, 140]) { R(g, cx, 0, 12, 70, '#eceef1'); for (let k = 2; k < 12; k += 3) R(g, cx + k, 0, 1, 70, '#c3c6cc'); R(g, cx - 2, 0, 16, 4, '#f6f7f9'); }
  for (const fx of [14, 164]) { // deux bannières bleu nuit, la balance d'or
    R(g, fx, 0, 22, 40, '#1d3566'); R(g, fx, 40, 22, 2, '#c9a24a'); R(g, fx + 2, 42, 4, 4, '#1d3566'); R(g, fx + 9, 42, 4, 6, '#1d3566'); R(g, fx + 16, 42, 4, 4, '#1d3566');
    scales(g, fx + 11, 14, '#f2cf4a');
  }
  // Le pupitre.
  R(g, 0, 70, W, 42, '#8f949c'); R(g, 0, 70, W, 3, '#c3c6cc'); R(g, 0, 73, W, 1, '#6e737b');
  for (let x = 6; x < W; x += 38) R(g, x, 78, 32, 30, '#9da2aa');
  // Le dossier du navire : sa photo aux couleurs de la compagnie, le tampon EMBARGO.
  R(g, 44, 58, 52, 13, '#f4f1e6'); R(g, 44, 58, 52, 1, '#d9d4c4');
  R(g, 47, 60, 16, 9, '#9fc3d6'); R(g, 48, 65, 14, 2, o.color || '#c0392b'); R(g, 48, 67, 14, 1, '#2a1d1d'); R(g, 50, 62, 3, 3, '#e8ecef');
  R(g, 66, 60, 26, 1, '#9a9a9a'); R(g, 66, 62, 18, 1, '#9a9a9a');
  R(g, 70, 64, 22, 5, '#c0392b'); R(g, 71, 65, 20, 3, '#f4f1e6'); for (let i = 0; i < 6; i++) R(g, 72 + i * 3, 66, 2, 1, '#c0392b');
  // Le marteau : levé, il tombe à 1, 1,7 et 2,4 s.
  const HITS = [1, 1.7, 2.4], done = HITS.filter((h) => t >= h).length;
  const nextH = HITS.find((h) => t < h), up = nextH === undefined ? 0 : clamp01((nextH - t) / 0.5);
  const lift = Math.round(up * 18), hit = HITS.some((h) => t >= h && t < h + 0.08);
  if (hit) g.translate(0, 1);
  R(g, 98, 69, 26, 3, '#3a3f46'); R(g, 101, 66, 20, 3, '#5a3a22'); // le socle
  const gx = 100, gy = 50 - lift;
  R(g, gx + 20, gy + 6, 20, 4, '#6e4a2c'); R(g, gx + 38, gy + 4, 8, 8, '#e8b98f'); R(g, gx + 44, gy + 2, 12, 12, '#111114'); R(g, gx + 44, gy + 2, 2, 12, '#f4f4f4'); // manche, main, robe noire à rabat blanc
  R(g, gx, gy, 22, 16, '#4a2e18'); R(g, gx, gy + 2, 22, 2, '#c9a24a'); R(g, gx, gy + 12, 22, 2, '#c9a24a'); R(g, gx + 2, gy + 5, 3, 6, '#5e3c22');
  if (hit) for (let i = 0; i < 8; i++) R(g, gx + 11 + Math.cos(i * 0.8) * 18, 68 + Math.sin(i * 1.7) * 3, 3, 1, '#fff2c8');
  // Les piles de pièces d'or, à droite (× 2) : un tiers s'envole à chaque coup.
  g.save(); g.scale(2, 2);
  const n = Math.round(6 + finePile(o.fine) * 18), per = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) {
    const col = i % 6, row = Math.floor(i / 6), x = 76 + col * 4, y = 33 - row * 2;
    const wave = 2 - Math.floor(i / per), k = done > wave ? clamp01((t - HITS[wave]) / 1.6) : 0; // le haut des piles part le premier
    if (k <= 0) { coin(g, x, y); continue; }
    if (k < 1) { const fx = x + Math.sin(i * 1.7 + t * 6) * 4 + k * (i % 2 ? 14 : -8), fy = y - k * 34 + Math.cos(i) * 2, edge = Math.floor(t * 10 + i) % 2; R(g, fx + (edge ? 1 : 0), fy, edge ? 1 : 3, 2, '#f2cf4a'); }
  }
  g.restore();
  if (hit) g.translate(0, -1);
}
// ---------- « Frapper ses affaires » (QG stratégique) : le coup porté, vu par qui l'a payé ----------
// Un film par genre de coup. o.color = couleur de la cible ; o.ship = son vrai navire.
// Le navire saboté, la nuit : un homme-grenouille de la Mafia pose une charge à la poupe, l'explosion, la fumée,
// et la rose noire qui flotte (la carte de visite de la Mafia).
const CAMP_CLOSE = [1.7, 3.5];
// Gros plan (× 3) à la ligne de flottaison : la tête de l'homme-grenouille sort de l'eau, sa main colle la charge.
function sabotageClose(g, t, o) {
  R(g, 0, 0, W, 64, '#26313b'); for (let x = 10; x < W; x += 34) R(g, x, 0, 1, 64, '#1f2830');
  for (let x = 4; x < W; x += 12) R(g, x, 8, 2, 2, '#3a4652');
  R(g, 0, 50, W, 5, o.color || '#2e86c1'); R(g, 0, 55, W, 13, '#6a2420');
  g.drawImage(bands('close-sea', ['#16294a', '#132542', '#10203a', '#0d1b31'], 44), 0, 68);
  for (let i = 0; i < 9; i++) R(g, (i * 29 + t * 14) % (W + 20) - 10, 72 + (i % 4) * 9, 8, 1, '#4b6b93');
  const k = t - CAMP_CLOSE[0], up = ease(clamp01(k / 0.35)) * (1 - ease(clamp01((k - 1.3) / 0.35)));
  const hx = 54, hy = Math.round(96 - up * 30);
  // La charge, collée sur la coque, et sa lampe rouge.
  const placed = k > 0.85;
  const cx = placed ? 92 : 70 + clamp01((k - 0.45) / 0.4) * 22, cy = placed ? 50 : 70 - clamp01((k - 0.45) / 0.4) * 20;
  if (k > 0.45) { R(g, cx, cy, 20, 13, '#1c1f24'); R(g, cx + 2, cy + 2, 16, 2, '#2c3038'); R(g, cx + 3, cy + 6, 14, 5, '#33373f');
    if (placed && (t % 0.5) < 0.25) { R(g, cx + 8, cy - 3, 4, 3, '#ff3b2f'); disc(g, cx + 10, cy - 2, 6, 'rgba(255,59,47,0.25)'); } }
  if (k > 0.3 && k < 1.0) { line(g, hx + 14, hy + 10, cx + 2, cy + 8, '#0e0f12'); line(g, hx + 14, hy + 11, cx + 2, cy + 9, '#0e0f12'); R(g, cx - 2, cy + 6, 5, 5, '#0e0f12'); } // le bras gainé de noir
  // La tête : cagoule noire, masque, embout.
  disc(g, hx + 8, hy + 6, 9, '#0e0f12'); R(g, hx, hy + 6, 17, 12, '#0e0f12');
  R(g, hx + 2, hy + 3, 13, 6, '#5fd0e8'); R(g, hx + 3, hy + 4, 3, 2, '#e8fbff'); R(g, hx + 2, hy + 3, 13, 1, '#2a2d33'); R(g, hx + 2, hy + 8, 13, 1, '#2a2d33');
  R(g, hx + 6, hy + 11, 5, 3, '#3a3d44');
  R(g, 0, 68, W, 2, '#4b6b93'); // la surface coupe la tête
  for (let i = 0; i < 6; i++) { const b = (t * 1.4 + i / 6) % 1; R(g, hx + 4 + (hash(i, 9) % 12), 104 - b * 34, 2, 2, '#9fc3e6'); }
}
function campSabotage(g, t, o) {
  if (t >= CAMP_CLOSE[0] && t < CAMP_CLOSE[1]) { sabotageClose(g, t, o); return; }
  g.drawImage(bands('sky-night', ['#070c1a', '#0d1630', '#142142', '#1b2c52'], 50), 0, 0);
  stars(g, t);
  for (let i = 0; i < 7; i++) R(g, 150 + i * 8, 40 - (i % 3) * 4, 7, 10 + (i % 3) * 4, ['#2a2f45', '#253142', '#33293a'][i % 3]);
  sea(g, t, NIGHT, 50, 50, 84);
  const sh = sceneShip(o), wy = 81, bx = bowAt(sh, 100, 146), stern = Math.round(bx - sh.len);
  const boom = t >= 3.9, jolt = boom && t < 4.3 ? (Math.floor(t * 30) % 2 ? 1 : -1) : 0, sink = t >= 4.3 ? 1 : 0;
  g.save(); g.translate(0, jolt + sink); sh.draw(g, bx, wy);
  companyFlag(g, stern + 2, wy + Math.round(sh.deck(0.02)) - 14, o.color, t, 1, 14); // son pavillon : c'est son navire, pas le vôtre
  g.restore();
  quay(g, 84);
  R(g, 176, 52, 1, 32, '#3c434c'); R(g, 173, 50, 7, 3, '#ffe9a6'); cone(g, 176, 52, 156, 84, 196, 84, '#ffe9a6', 0.14);
  // L'homme-grenouille : ses bulles arrivent par la gauche, sa tête sort contre la poupe, il pose la charge, repart.
  const hx = stern + 3;
  if (t > 0.2 && t < 1.8) { const x = -6 + (hx + 6) * ((t - 0.2) / 1.6); for (let i = 0; i < 5; i++) R(g, x - i * 4 + (hash(i, Math.floor(t * 6)) % 2), 82 - (i % 2), 1, 1, '#9fc3e6'); }
  if (t >= 3.5 && t < 3.9) { const x = hx - (hx + 8) * ((t - 3.5) / 0.4); for (let i = 0; i < 4; i++) R(g, x + i * 4, 82 - (i % 2), 1, 1, '#9fc3e6'); }
  if (t >= 2.2 && !boom) { // la charge, contre la coque, et sa lampe rouge qui clignote de plus en plus vite
    R(g, hx + 2, 78, 4, 3, '#1c1f24'); const per = t > 3.5 ? 0.12 : 0.5;
    if ((t % per) < per / 2) { R(g, hx + 3, 77, 2, 1, '#ff3b2f'); disc(g, hx + 4, 77, 2.5, 'rgba(255,59,47,0.25)'); }
  }
  if (boom) {
    const b = t - 3.9;
    for (let i = 0; i < 34; i++) { // la gerbe d'eau
      const k = b * (1.1 + (hash(i, 3) % 40) / 60), ang = (hash(i, 4) % 100) / 100 - 0.5;
      if (k > 1.4) continue;
      R(g, hx + 4 + ang * 30 * k, 80 - (34 + hash(i, 5) % 14) * k + 30 * k * k, 1 + (i % 2), 2, i % 3 ? '#dcecf8' : '#8fb6d8');
    }
    smoke(g, hx + 6, wy + Math.round(sh.deck(0.08)) - 2, b, { n: 16, color: '#1a1a1c', alpha: 0.85, rise: 7, drift: -2, size: 4, life: 2.6 });
    if (b > 0.3) flame(g, hx + 8, wy + Math.round(sh.deck(0.08)) + 1, t, 3);
    if (b < 0.18) { g.globalAlpha = 0.9 * (1 - b / 0.18); R(g, 0, 0, W, H, '#fff4d8'); g.globalAlpha = 1; }
    if (b > 0.9) { // la rose noire, qui dérive
      const rx = Math.round(hx - 8 - (b - 0.9) * 3 + Math.sin(t * 1.4)), ry = 82 + Math.round(Math.sin(t * 2.2) * 0.6);
      R(g, rx + 3, ry + 1, 5, 1, '#3f6b3a'); R(g, rx, ry - 1, 3, 3, '#4a0c14'); R(g, rx + 1, ry - 1, 1, 1, '#8e1b2a'); R(g, rx - 1, ry, 1, 1, '#4a0c14');
    }
  }
}
// Votre agent (imperméable mastic, chapeau mou, lunettes noires) : l'homme de la Mafia, le même dans chaque coup du
// front des navires. Les autres fronts ne sont pas les siens : la guerre des prix a son démarcheur (`salesman`).
function agent(g, x, y, step = 0) {
  person(g, x, y, '#b08a5a', { hat: '#5a4632', legs: '#8a6a44', step }); R(g, x + 1, y + 1, 1, 1, '#111'); R(g, x, y + 5, 3, 1, '#8a6a44');
}
// Votre démarcheur (guerre des prix) : tête nue, veste ardoise, col clair, porte-bloc sous le bras.
function salesman(g, x, y, step = 0) {
  person(g, x, y, '#56616e', { head: '#e0b088', legs: '#3a414a', step }); R(g, x + 1, y, 1, 1, '#4a3626'); R(g, x + 1, y + 2, 1, 1, '#e8e4d8');
  R(g, x + 3, y + 2, 2, 3, '#f2eee2'); R(g, x + 3, y + 2, 2, 1, '#6a5238');
}
// Une enveloppe bien garnie (5 × 3), rabat et tranche de billets.
function envelope(g, x, y) { R(g, x, y, 5, 3, '#efe6cc'); R(g, x, y, 5, 1, '#d8ccaa'); R(g, x + 1, y + 2, 3, 1, '#c9bf9a'); }
// Le navire de la cible, en mer, à ses couleurs, pavillon à la poupe ; renvoie de quoi s'y accrocher.
function rivalAtSea(g, t, o, bx, wy, { wakeOn = true, smokeCol = null } = {}) {
  const sh = sceneShip(o), stern = Math.round(bx - sh.len);
  if (wakeOn) wake(g, stern, wy + 1, 1, t, 12);
  sh.draw(g, bx, wy);
  companyFlag(g, stern + 2, wy + Math.round(sh.deck(0.02)) - 14, o.color, t, 1, 14);
  if (smokeCol && sh.funnel) { const [fx, fy] = sh.at(bx, wy, sh.funnel[0], sh.funnel[1]); smoke(g, fx, fy, t, { n: 10, color: smokeCol, alpha: 0.8, rise: 6, drift: -3, size: 3 }); }
  return { sh, stern };
}
// Par-dessus l'épaule de votre agent : sa silhouette (chapeau mou, col relevé) au premier plan, à contre-jour,
// pour dire « c'est chez lui, et vous regardez ». Pas de jumelles : c'est le cadre de « Un concurrent agrandit sa flotte ».
function overShoulder(g, rim = '#6a5238') {
  const ink = '#0b0c10', row = (x, y, w) => { R(g, x, y, w, 1, ink); R(g, x + w, y, 1, 1, rim); };
  for (let y = 0; y < 20; y++) row(0, 92 + y, Math.round(26 + Math.sqrt(400 - (20 - y) * (20 - y)) * 1.2)); // épaules
  for (let y = 0; y < 7; y++) { row(8 + Math.round(y * 0.4), 85 + y, 6); row(24, 85 + y, 6 - Math.round(y * 0.4)); } // le col relevé
  R(g, 16, 84, 8, 8, ink); R(g, 24, 84, 1, 2, rim); // le cou
  for (let y = 0; y < 13; y++) { const w = Math.round(Math.sqrt(Math.max(0, 42 - (y - 6) * (y - 6)))); row(20 - w, 72 + y, 2 * w); } // la tête
  row(6, 71, 28); R(g, 5, 72, 3, 1, ink); R(g, 32, 72, 3, 1, ink); R(g, 35, 72, 1, 1, rim); // le bord du chapeau, relevé au milieu
  for (let y = 0; y < 8; y++) row(11 + Math.round((7 - y) * 0.3), 63 + y, 18 - Math.round((7 - y) * 0.6)); // la calotte
  R(g, 18, 63, 4, 1, '#151720'); R(g, 11, 69, 18, 1, '#2a2218'); // le pli et le ruban
}
const CAMP_PAY = 2.4; // passage du gros plan (le marché conclu) au plan large (le coup)
// Pirates payés. Gros plan (× 2), au crépuscule, dans une crique : votre agent tend l'enveloppe au chef pirate sur son
// hors-bord ; il lève le poing. Plan large, par-dessus l'épaule de votre agent : deux vedettes foncent sur le navire de la cible,
// grappins, fusée rouge.
function campPirates(g, t, o) {
  if (t < CAMP_PAY) {
    g.drawImage(bands('sky-creek', ['#3a2a4a', '#6a3a52', '#a8504a', '#d8834f'], 70), 0, 0);
    g.save(); g.scale(2, 2);
    R(g, 0, 34, 100, 22, '#2e2c44'); for (let i = 0; i < 8; i++) R(g, (i * 17 + t * 6) % 110 - 5, 38 + (i % 3) * 5, 6, 1, '#8a6a7a');
    R(g, 0, 31, 44, 3, '#5a4030'); for (let x = 2; x < 44; x += 6) R(g, x, 34, 1, 8, '#3e2c20'); // la jetée
    // Le hors-bord gris des vedettes du plan large, moteur relevé, amarré à la jetée.
    R(g, 52, 30, 40, 4, '#2c2c34'); R(g, 54, 34, 36, 2, '#1c1c22'); R(g, 52, 30, 40, 1, '#4a4a54'); R(g, 92, 30, 4, 2, '#2c2c34');
    R(g, 47, 27, 5, 6, '#3a3a42'); R(g, 48, 33, 2, 4, '#3a3a42'); R(g, 47, 27, 5, 1, '#5a5a64'); line(g, 52, 31, 45, 31, '#8a7a6a');
    // Le chef pirate : foulard rouge, visage masqué ; votre agent sur la jetée.
    const fist = t > 1.6 ? 1 : 0;
    person(g, 64, 23, '#4a4038', { hat: '#c0392b', legs: '#2a2420' }); R(g, 64, 24, 3, 1, '#c0392b'); R(g, 64, 25, 3, 1, '#2a2420');
    if (fist) { R(g, 67, 19, 1, 4, '#4a4038'); R(g, 67, 18, 1, 1, '#e8b98f'); }
    agent(g, 38, 24);
    const k = clamp01((t - 0.5) / 0.8);
    if (t < 1.5) envelope(g, 41 + k * 20, 26 - Math.sin(k * PI) * 3); else if (t < 1.7) envelope(g, 61, 26);
    g.restore();
    return;
  }
  const s = t - CAMP_PAY;
  g.drawImage(bands('sky-creek', ['#3a2a4a', '#6a3a52', '#a8504a', '#d8834f'], 50), 0, 0);
  sea(g, t, { cols: ['#3a3552', '#2f2c47', '#26243c', '#1d1c31'], crest: '#8a7aa3' }, 50);
  const wy = 80, { sh, stern } = rivalAtSea(g, t, o, bowAt(sceneShip(o), 140, 172), wy);
  for (let b = 0; b < 2; b++) { // les vedettes, coque grise, gerbe à l'étrave, trois hommes
    const arrive = clamp01((s - b * 0.25) / 1.6), x = -24 + (stern + 4 + b * 14 + 24) * ease(arrive), y = 88 + b * 6;
    R(g, x, y, 15, 2, '#2c2c34'); R(g, x + 1, y + 2, 13, 1, '#1c1c22'); R(g, x + 15, y, 2, 1, '#2c2c34');
    if (arrive < 1) { R(g, x + 16, y - 1, 2, 2, '#e8f0f8'); for (let i = 0; i < 8; i++) R(g, x - 2 - i * 3, y + 1 + (i % 2), 2, 1, 'rgba(240,245,250,0.7)'); }
    for (let i = 0; i < 3; i++) if (!(arrive >= 1 && s > 2.2 + b * 0.3 + i * 0.25)) person(g, x + 3 + i * 4, y - 7, '#3a3a3a', { hat: i === 1 ? '#c0392b' : null });
    if (arrive >= 1) { // le grappin, et les hommes qui grimpent
      const gx = x + 8, top = wy + Math.round(sh.rim(clamp01((gx - stern) / sh.len)));
      line(g, gx, y - 1, gx + 2, top, '#8a8f96');
      for (let i = 0; i < 3; i++) { const c = clamp01((s - 2.2 - b * 0.3 - i * 0.25) / 0.6); if (c > 0 && c < 1) person(g, gx - 1 + c * 2, y - 7 - c * (y - top), '#3a3a3a'); }
    }
  }
  if (s > 3.2) { // la fusée rouge, et deux caisses passées par-dessus bord
    const f = s - 3.2, fx = stern + sh.len * 0.4, fy = wy - 14 - Math.min(1, f / 0.8) * 40 + Math.max(0, f - 0.8) * 6;
    disc(g, fx + f * 6, fy, 2, '#ff4a3a'); disc(g, fx + f * 6, fy, 6, 'rgba(255,74,58,0.25)');
    for (let i = 0; i < 6; i++) R(g, fx + (f - i * 0.08) * 6, fy + i * 3, 1, 2, 'rgba(255,170,120,' + (0.6 - i * 0.1).toFixed(2) + ')');
    for (let i = 0; i < 2; i++) { const c = clamp01((f - 0.6 - i * 0.5) / 0.7); if (c > 0 && c < 1) crate(g, stern + 14 + i * 10 - c * 6, wy - 6 + c * c * 14); }
  }
  overShoulder(g);
}
// Fonctionnaires achetés. Gros plan (× 2) dans un bureau de port carrelé, sous un ventilateur : votre agent glisse l'enveloppe,
// le fonctionnaire la couvre de sa main, décroche son téléphone. Plan large : la barrière tombe devant le navire de la
// cible, les camions s'arrêtent, son capitaine gesticule.
function campOfficials(g, t, o) {
  if (t < CAMP_PAY) {
    g.save(); g.scale(2, 2);
    R(g, 0, 0, 100, 56, '#a9bfb4'); for (let x = 0; x < 100; x += 6) R(g, x, 0, 1, 34, '#9bb2a6'); for (let y = 4; y < 34; y += 6) R(g, 0, y, 100, 1, '#9bb2a6'); // le carrelage
    R(g, 62, 6, 26, 16, '#8fb3c4'); for (let y = 7; y < 22; y += 2) R(g, 62, y, 26, 1, '#cfd8d4'); // la fenêtre et son store
    R(g, 10, 6, 16, 14, '#8a7a5a'); R(g, 11, 7, 14, 12, '#c9b48a'); R(g, 12, 8, 5, 6, '#f2eee2'); R(g, 18, 9, 6, 4, '#f2eee2'); R(g, 14, 15, 7, 3, '#e8e0c8'); R(g, 14, 8, 1, 1, '#c0392b'); R(g, 20, 9, 1, 1, '#2e6da4'); // le tableau d'affichage
    const fan = Math.floor(t * 12) % 2; R(g, 49, 0, 1, 4, '#5a5040'); R(g, fan ? 41 : 44, 4, fan ? 17 : 11, 1, '#5a5040'); // le ventilateur
    // L'employé du port : chemise bleu pâle, cravate, badge ; tête nue.
    const phone = t > 1.7, cx = 48;
    R(g, cx - 5, 22, 12, 12, '#a8c0d8'); R(g, cx, 22, 2, 8, '#34495e'); R(g, cx + 3, 25, 3, 2, '#f2eee2'); R(g, cx - 3, 12, 8, 9, '#c9946a'); R(g, cx - 3, 11, 8, 2, '#3a2e24'); R(g, cx - 4, 12, 1, 4, '#3a2e24');
    R(g, cx - 2, 15, 2, 1, '#2a2a2a'); R(g, cx + 2, 15, 2, 1, '#2a2a2a'); R(g, cx - 1, 18, 4, 1, phone && Math.floor(t * 6) % 2 ? '#5a1010' : '#7a3a2a');
    R(g, 0, 34, 100, 22, '#7c848c'); R(g, 0, 34, 100, 2, '#9aa2aa'); for (let x = 6; x < 100; x += 24) { R(g, x, 40, 18, 12, '#6c747c'); R(g, x + 7, 45, 4, 1, '#b8c0c8'); } // le bureau d'acier
    R(g, 70, 30, 10, 4, '#2a2a2a'); // le téléphone
    if (phone) { R(g, cx + 6, 14, 3, 7, '#2a2a2a'); R(g, cx + 6, 22, 3, 4, '#a8c0d8'); } else { R(g, 71, 29, 8, 2, '#3a3a3a'); }
    // L'enveloppe glisse depuis la gauche (la manche mastic de votre agent), sa main la couvre et l'empoche.
    const k = clamp01((t - 0.3) / 0.8);
    if (t < 1.1) { R(g, -4 + k * 26, 31, 14, 3, '#b08a5a'); R(g, 10 + k * 26, 31, 3, 3, '#e8b98f'); envelope(g, 13 + k * 26, 31); }
    else if (t < 1.5) { envelope(g, 39, 31); R(g, 38, 30, 6, 3, '#c9946a'); }
    g.restore();
    return;
  }
  const s = t - CAMP_PAY;
  g.drawImage(bands('sky-hot', ['#9ec8de', '#b4d4e4', '#cde2ec', '#e2eef2'], 50), 0, 0);
  sea(g, t, DAY, 50, 50, 84);
  const sh = sceneShip(o), wy = 81, bx = bowAt(sh, 74, 118), stern = Math.round(bx - sh.len);
  sh.draw(g, bx, wy);
  companyFlag(g, stern + 2, wy + Math.round(sh.deck(0.02)) - 14, o.color, t, 1, 14);
  quay(g, 84);
  const gx = Math.round(bx + sh.x(0.7)), gy = Math.round(wy + sh.rim(0.7));
  gangway(g, gx, gy, 84);
  // La barrière rouge et blanche, qui tombe entre le navire et la route.
  const down = ease(clamp01((s - 0.4) / 0.5)), px = 142, py = 82;
  R(g, px - 1, py - 2, 4, 12, '#5a5f66');
  g.save(); g.translate(px + 1, py); g.rotate(-(1 - down) * 1.3);
  for (let i = 0; i < 9; i++) R(g, -36 + i * 4, -1, 4, 2, i % 2 ? '#f4f4f4' : '#d0312d');
  g.restore();
  person(g, px + 4, 82, '#a8c0d8', { hat: '#3a2e24' });
  // Les camions arrivent, s'arrêtent à la barrière et klaxonnent.
  for (let i = 0; i < 2; i++) {
    const x = Math.max(px + 10 + i * 26, 210 - s * 50 + i * 26), honk = x <= px + 10 + i * 26 + 0.5 && Math.floor(t * 3 + i) % 2;
    R(g, x, 80, 20, 8, i ? '#c9a24a' : '#7a8a96'); R(g, x - 6, 83, 7, 5, '#3a4a5a'); R(g, x - 5, 84, 3, 2, '#9fc3d6');
    disc(g, x - 2, 89, 2, '#22262c'); disc(g, x + 15, 89, 2, '#22262c');
    if (honk) { line(g, x - 9, 81, x - 12, 79, '#2a2f38'); line(g, x - 9, 84, x - 13, 84, '#2a2f38'); }
  }
  // Son capitaine descend la passerelle et gesticule devant le fonctionnaire.
  if (s > 1.4) {
    const c = clamp01((s - 1.4) / 1.2), cx0 = gx + (84 - gy), cx = cx0 + c * (px - 6 - cx0), arms = Math.floor(t * 6) % 2;
    person(g, cx, 82, '#f4f4f4', { hat: o.color || '#2e86c1', step: c < 1 ? Math.floor(t * 5) % 2 : 0 });
    if (c >= 1) { R(g, cx - 1, arms ? 82 : 84, 1, 2, '#e8b98f'); R(g, cx + 3, arms ? 84 : 82, 1, 2, '#e8b98f'); }
  }
}
// Sabotage en mer. Gros plan (× 2), la nuit, sur le pont : une main gantée verse un sac de sable dans la nourrice de
// gazole. Plan large, par-dessus l'épaule de votre agent : le navire de la cible tousse une fumée noire, son sillage s'éteint, il dérive
// feux de détresse.
function campSabotageSea(g, t, o) {
  if (t < CAMP_PAY) {
    g.save(); g.scale(2, 2);
    R(g, 0, 0, 100, 56, '#2a3440'); for (let x = 0; x < 100; x += 14) R(g, x, 0, 1, 56, '#232c36'); for (let y = 6; y < 56; y += 10) R(g, 0, y, 100, 1, '#323e4c');
    disc(g, 50, 36, 9, '#3e4a58'); disc(g, 50, 36, 7, '#56636f'); disc(g, 50, 36, 4, '#121418'); // le bouchon de la nourrice, ouvert
    R(g, 62, 30, 3, 4, '#c9a24a'); R(g, 63, 29, 1, 1, '#c9a24a'); // la goutte : du gazole
    const pour = clamp01((t - 0.4) / 0.3) * (1 - clamp01((t - 1.9) / 0.3));
    g.save(); g.translate(40, 14); g.rotate(0.6 * pour);
    R(g, -10, -6, 16, 12, '#c8b98a'); R(g, -10, -6, 16, 2, '#a89868'); R(g, 6, -2, 3, 4, '#c8b98a'); // le sac
    R(g, -14, 0, 4, 4, '#1c1f24'); R(g, -4, 6, 4, 3, '#1c1f24'); // les gants noirs
    g.restore();
    if (pour > 0.5) for (let i = 0; i < 14; i++) { const k = (t * 3 + i / 14) % 1; R(g, 49 + (hash(i, 2) % 3), 22 + k * 14, 1, 1, '#d8c89a'); }
    R(g, 0, 0, 100, 56, 'rgba(120,150,200,0.06)'); // la lune
    g.restore();
    return;
  }
  const s = t - CAMP_PAY;
  g.drawImage(bands('sky-night', ['#070c1a', '#0d1630', '#142142', '#1b2c52'], 50), 0, 0);
  stars(g, t); disc(g, 30, 16, 6, '#f6efc8'); disc(g, 33, 14, 5, '#16233f');
  sea(g, t, NIGHT, 50);
  const stall = s > 1.6, wy = 80 + (stall ? Math.round(Math.sin(t * 1.2)) : 0);
  const { sh, stern } = rivalAtSea(g, t, o, bowAt(sceneShip(o), 104 + Math.min(s, 1.6) * 6, 168), wy, { wakeOn: !stall, smokeCol: s > 0.6 ? '#141416' : '#5a5a5e' });
  if (s > 0.6 && s < 1.8 && sh.funnel) { const [fx, fy] = sh.at(bowAt(sceneShip(o), 104 + Math.min(s, 1.6) * 6, 168), wy, sh.funnel[0], sh.funnel[1]); if (Math.floor(t * 4) % 2) disc(g, fx, fy - 4, 3, '#0e0e10'); } // il tousse
  if (stall && Math.floor(t * 2) % 2) { const mx = stern + Math.round(sh.len * 0.2); disc(g, mx, wy - 26, 3, 'rgba(255,60,50,0.35)'); R(g, mx, wy - 26, 1, 1, '#ff3c32'); } // feu de détresse
  overShoulder(g);
}
// La guerre des prix, au grand jour, en gros plan (× 2) devant la coque de la cible : votre agent en imperméable glisse
// un mot aux chargeurs qui font la queue au guichet ; le prix affiché perd ses pièces une à une, le guichetier transpire.
function campPrice(g, t, o) {
  const c = o.color || '#2e86c1';
  g.drawImage(bands('sky-camp', ['#78b3d6', '#8fc1de', '#a8d0e6', '#c4e1ef'], 50), 0, 0);
  g.save(); g.scale(2, 2);
  // La coque de son navire, de près : plaques, son liston, la carène.
  R(g, 0, 8, 100, 30, '#2f3a44'); R(g, 0, 8, 100, 1, '#4a5866'); for (let x = 6; x < 100; x += 17) R(g, x, 9, 1, 29, '#28323b');
  R(g, 0, 28, 100, 2, c); R(g, 0, 30, 100, 6, '#6a2420');
  R(g, 0, 38, 100, 18, '#5b6068'); R(g, 0, 38, 100, 1, '#8a9099'); for (let x = 0; x < 100; x += 12) R(g, x, 39, 1, 17, '#50555c');
  // Le guichet : auvent rayé à ses couleurs, comptoir, panneau des prix (des pièces, pas de chiffres).
  R(g, 66, 22, 28, 3, c); R(g, 66, 25, 28, 1, '#00000040'); companyFlag(g, 93, 22, c, t, 1, 10); // auvent uni et pavillon à ses couleurs
  R(g, 67, 25, 1, 13, '#6b4a2c'); R(g, 93, 25, 1, 13, '#6b4a2c'); R(g, 68, 32, 25, 6, '#8a5a2b'); R(g, 68, 32, 25, 1, '#a8733c');
  R(g, 79, 13, 1, 9, '#6b4a2c'); R(g, 68, 6, 24, 8, '#f4f1e6'); R(g, 68, 6, 24, 1, c);
  const drops = [3.0, 3.4, 3.8], gone = drops.filter((d) => t >= d).length;
  for (let i = 0; i < 5 - gone; i++) { disc(g, 72 + i * 4, 10, 1.5, '#e3b33b'); R(g, 72 + i * 4, 9, 1, 1, '#fff2b8'); }
  drops.forEach((d, j) => {
    if (t < d) return;
    const k = t - d, x0 = 72 + (4 - j) * 4;
    const y = k < 0.3 ? 10 + 32 * (k / 0.3) ** 2 : 42 - Math.abs(Math.sin((k - 0.3) * 9)) * 3 * Math.max(0, 1 - (k - 0.3));
    const x = x0 + Math.max(0, k - 0.3) * 24;
    if (x < 102) disc(g, x, y, 1.5, '#e3b33b');
  });
  // Le guichetier, à ses couleurs, et sa sueur.
  person(g, 80, 25, c, { hat: null });
  if (t > 2.6 && t < 4.6) for (let i = 0; i < 2; i++) { const k = (t * 1.8 + i * 0.5) % 1; R(g, 79 + i * 3, 24 + k * 3, 1, 1, '#9fd0f0'); }
  // Les chargeurs, caisse à la main : ils hésitent (un pas en arrière), puis paient le nouveau prix.
  const pay = clamp01((t - 4.4) / 1.0);
  for (let i = 0; i < 3; i++) {
    const back = t > 2.2 && t < 4.4 ? -2 : 0, x = 44 + i * 7 + back + (i === 2 ? pay * 8 : 0);
    person(g, x, 31, ['#7a5a3a', '#4a6a5a', '#6a4a6a'][i], { hat: ['#c9a24a', null, '#3a3a3a'][i] });
    const bx = i === 2 && pay >= 1 ? 74 : x + 3, by = i === 2 && pay >= 1 ? 29 : 34; // sa caisse de marchandises
    R(g, bx, by, 3, 3, '#c89a5a'); R(g, bx, by + 1, 3, 1, '#9a7038');
    if (t > 2.2 && t < 3.0 && i === 1) { R(g, x + 1, 25, 1, 3, '#ffffff'); R(g, x + 1, 29, 1, 1, '#ffffff'); }
  }
  // Votre démarcheur arrive par la gauche, glisse un mot à la queue, repart.
  const ax = t < 1.6 ? -6 + 40 * ease(t / 1.6) : t < 4.8 ? 34 : 34 - (t - 4.8) * 28, astep = (t < 1.6 || t > 4.8) ? Math.floor(t * 5) % 2 : 0;
  if (ax > -6) {
    salesman(g, ax, 31, astep);
  }
  if (t > 1.8 && t < 2.9) { // la bulle : une pièce et une flèche vers le bas, à l'encre (ni rouge ni vert)
    R(g, 28, 14, 16, 10, '#f4f1e6'); R(g, 27, 15, 18, 8, '#f4f1e6'); R(g, 34, 24, 2, 2, '#f4f1e6');
    disc(g, 32, 19, 3, '#e3b33b'); R(g, 31, 18, 1, 1, '#fff2b8'); arrow(g, 37, 15, -1, '#2a2f38');
  }
  g.restore();
}
// La campagne de presse (variante d'avant le QG stratégique, plus jouée), la nuit : des colleurs d'affiches recouvrent la réclame de la cible d'une affiche infamante
// (son navire rouillé, des rats, des mouches, l'étoile fêlée) ; au matin, les passants s'arrêtent.
function poster(g, x, y, c, bad, hgt = 30) {
  g.save(); g.beginPath(); g.rect(x, y, 52, hgt); g.clip();
  R(g, x, y, 52, 30, bad ? '#7d8a6a' : '#9fd0ea');
  if (!bad) { disc(g, x + 8, y + 7, 4, '#ffe08a'); R(g, x, y + 20, 52, 10, '#3f8fb0'); }
  else R(g, x, y + 20, 52, 10, '#4a5a48');
  R(g, x + 12, y + 16, 26, 4, bad ? '#7a4a2a' : c); R(g, x + 14, y + 20, 22, 1, '#1d1d1d'); R(g, x + 16, y + 11, 6, 5, bad ? '#9a8a6a' : '#f4f4f4'); R(g, x + 18, y + 7, 2, 4, bad ? '#7a4a2a' : c);
  if (bad) { // la caricature : coque rouillée, deux rats sur le pont, des mouches
    for (const rx of [x + 6, x + 23]) R(g, rx, y + 17, 1, 3, '#a8622e');
    for (const [rx, ry] of [[x + 25, y + 14], [x + 31, y + 14]]) { R(g, rx, ry, 4, 2, '#4a4038'); R(g, rx + 4, ry, 1, 1, '#4a4038'); R(g, rx - 2, ry + 1, 2, 1, '#c8a0a0'); R(g, rx + 3, ry, 1, 1, '#e04040'); }
    for (let i = 0; i < 3; i++) R(g, x + 20 + i * 5 + (i % 2), y + 6 + (i % 2) * 2, 1, 1, '#1d1d1d');
  }
  const sx = x + 43, sy = y + 4, sc = bad ? '#8a8a82' : '#f2cf4a'; // l'étoile (fêlée sur l'affiche infamante)
  R(g, sx, sy, 1, 2, sc); R(g, sx - 3, sy + 2, 7, 1, sc); R(g, sx - 2, sy + 3, 5, 2, sc); R(g, sx - 2, sy + 5, 1, 1, sc); R(g, sx + 2, sy + 5, 1, 1, sc);
  if (bad) { R(g, sx, sy + 2, 1, 1, '#4a4a46'); R(g, sx + 1, sy + 3, 1, 1, '#4a4a46'); R(g, sx, sy + 4, 1, 1, '#4a4a46');
  }
  g.restore();
}
function campPress(g, t, o) {
  const dawn = clamp01((t - 4.4) / 0.8);
  g.drawImage(bands('sky-night', ['#070c1a', '#0d1630', '#142142', '#1b2c52'], 50), 0, 0);
  if (dawn > 0) { g.globalAlpha = dawn; g.drawImage(bands('sky-dawn', ['#5b6c8f', '#8a8fa8', '#c9a4a0', '#e8c4a0'], 50), 0, 0); g.globalAlpha = 1; }
  if (dawn < 1) stars(g, t);
  sea(g, t, dawn > 0.5 ? DAY : NIGHT, 50, 50, 84);
  const sh = sceneShip(o), wy = 81, bx = bowAt(sh, 62, 100);
  sh.draw(g, bx, wy);
  companyFlag(g, Math.round(bx - sh.len) + 2, wy + Math.round(sh.deck(0.02)) - 14, o.color, t, 1, 14);
  quay(g, 84);
  // Le panneau d'affichage, au premier plan, éclairé par un réverbère.
  R(g, 132, 70, 2, 24, '#3a3226'); R(g, 174, 70, 2, 24, '#3a3226'); R(g, 126, 38, 56, 34, '#3a3226');
  if (dawn < 1) cone(g, 192, 34, 120, 94, 196, 94, '#ffe9a6', 0.12 * (1 - dawn));
  R(g, 192, 34, 1, 60, '#3c434c'); R(g, 189, 32, 7, 3, dawn < 1 ? '#ffe9a6' : '#9aa0a6');
  poster(g, 128, 40, o.color || '#2e86c1', false);
  const paste = clamp01((t - 1.4) / 1.8);
  if (paste > 0) { poster(g, 128, 40, o.color, true, Math.round(paste * 30)); if (paste < 1) R(g, 128, 40 + Math.round(paste * 30), 52, 1, '#e8e4d8'); }
  // Les colleurs : l'un sur l'échelle, la brosse qui va et vient ; l'autre, le seau. Ils filent avant l'aube.
  const run = clamp01((t - 3.5) / 1.0);
  if (run < 1) {
    const dx = run * 80;
    line(g, 150 + dx, 92, 144 + dx, 62, '#8a6a3a'); line(g, 155 + dx, 92, 149 + dx, 62, '#8a6a3a');
    for (let y = 66; y < 92; y += 4) R(g, 147 + dx + (92 - y) * -0.2, y, 6, 1, '#8a6a3a');
    const bob = Math.floor(t * 6) % 2;
    person(g, 146 + dx, 60, '#3a4a5a', { hat: '#2a2a2a' }); line(g, 149 + dx, 62, 152 + dx + bob * 3, 56 + Math.round(paste * 10), '#c8b98a');
    person(g, 160 + dx, 85, '#4a3a3a', { hat: '#2a2a2a', step: run > 0 ? Math.floor(t * 6) % 2 : 0 }); R(g, 164 + dx, 89, 3, 3, '#9aa0a6');
  }
  // Au matin, deux passants s'arrêtent, l'un montre l'affiche du doigt.
  if (t > 4.8) {
    const k = ease(clamp01((t - 4.8) / 1.4));
    const x1 = -6 + k * 140, x2 = -14 + k * 140, st = k < 1 ? Math.floor(t * 5) % 2 : 0;
    person(g, x1, 85, '#c0603a', { hat: null, step: st }); person(g, x2, 85, '#3a6a8a', { hat: '#e8e2d0', step: st });
    if (k >= 1) { line(g, x1 + 3, 87, x1 + 6, 84, '#e8b98f'); if (Math.floor(t * 2) % 2) { R(g, x2 + 1, 78, 1, 3, '#d0312d'); R(g, x2 + 1, 82, 1, 1, '#d0312d'); } }
  }
}
// ---------- Cargaisons noires livrées : un film par affaire (choix du propriétaire : « ce n'est pas qu'un colis ») ----------
// Retours du design : jamais le décor de la douane (quai de nuit, lampadaire, ville au fond, caisse ouverte sous les
// lampes, gyrophare), ni celui des pirates (échelle contre la coque, canot dessous), ni le orange de nos matelots.
// Pick-up de milice, tourné vers la droite (20 × 10), roues sur la rangée y ; bâche sur la benne, feux arrière quand il roule.
function pickup(g, x, y, c, go = false) {
  x = Math.round(x); y = Math.round(y);
  R(g, x, y - 6, 13, 4, c); R(g, x, y - 8, 13, 2, '#5a5e46'); R(g, x + 1, y - 9, 11, 1, '#6a6e54'); // la benne et sa bâche
  R(g, x + 13, y - 10, 7, 8, c); R(g, x + 14, y - 9, 4, 3, '#1c2430'); R(g, x + 19, y - 6, 2, 4, c); // la cabine
  R(g, x, y - 2, 21, 1, '#22261c');
  disc(g, x + 4, y, 2, '#0e0f10'); disc(g, x + 16, y, 2, '#0e0f10');
  if (go) R(g, x - 1, y - 6, 1, 2, '#ff3b2f');
}
// Un milicien (treillis, foulard ou béret, jamais l'uniforme d'un pays).
function militia(g, x, y, step = 0, cap = '#3a4028') {
  person(g, x, y, '#5a6040', { hat: cap, legs: '#3e4430', step }); R(g, x + 1, y + 3, 1, 1, '#3e4430'); R(g, x + 2, y + 2, 1, 1, '#6e7450');
}
// La longue caisse d'armes, vert olive, fermée, la silhouette d'un fusil au pochoir (14 × 4).
function armsCrate(g, x, y) {
  x = Math.round(x); y = Math.round(y);
  R(g, x, y, 14, 4, '#4e5a36'); R(g, x, y, 14, 1, '#6a7a4a'); R(g, x + 2, y + 2, 9, 1, '#c9c08a'); R(g, x + 9, y + 2, 2, 2, '#c9c08a');
}
// Armes de guerre pour une milice. Nuit tropicale, une jetée de planches : la grue du navire descend les longues caisses,
// les miliciens les chargent dans deux pick-up bâchés. Gros plan, au clair de lune : le chef soulève un coin de bâche sur
// les caisses (le fusil au pochoir), compte du doigt, tend un sac de liasses. Plan large : les pick-up partent feux éteints.
function darkArms(g, t, o) {
  if (t >= DARK_CUT[0] && t < DARK_CUT[1]) {
    const s = t - DARK_CUT[0];
    g.drawImage(bands('sky-tropic-close', ['#060b10', '#0a141a', '#0f1d22', '#14262a'], 80), 0, 0);
    disc(g, 170, 18, 7, '#e8e2c4');
    g.save(); g.scale(2, 2);
    R(g, 0, 40, 100, 16, '#2a2218'); for (let x = 0; x < 100; x += 7) R(g, x, 40, 1, 16, '#1e1810'); // les planches
    // La benne du pick-up, de près : ridelle, roue, et les caisses sous la bâche qu'on soulève.
    R(g, 26, 24, 50, 12, '#4a5236'); R(g, 26, 24, 50, 1, '#6a7050'); R(g, 76, 14, 18, 22, '#4a5236'); R(g, 78, 16, 12, 7, '#1c2430');
    disc(g, 36, 37, 4, '#0e0f10'); disc(g, 84, 37, 4, '#0e0f10'); disc(g, 36, 37, 1, '#4a4e52'); disc(g, 84, 37, 1, '#4a4e52');
    const lift = clamp01((s - 0.4) / 0.5);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) armsCrate(g, 30 + c * 20, 16 + r * 4);
    R(g, 28 + Math.round(lift * 26), 14, 46 - Math.round(lift * 26), 10, '#5a5e46'); R(g, 28 + Math.round(lift * 26), 14, 46 - Math.round(lift * 26), 1, '#6a6e54'); // la bâche
    for (let i = 0; i < 4; i++) R(g, 30 + i * 11, 12 + (i % 2), 1, 1, '#ffffff'); // le clair de lune sur les bords
    militia(g, 18, 33, 0, '#2a2e22');
    if (s > 0.9 && s < 1.6) R(g, 21, 30 - Math.floor(s * 6) % 2, 2, 1, '#c99a74'); // il compte du doigt
    person(g, 6, 33, '#1d2f55', { hat: '#f4f4f4' }); // le capitaine
    const k = clamp01((s - 1.6) / 0.5);
    if (k > 0) { const sx = 18 - k * 9, sy = 35 - Math.sin(k * PI) * 4; R(g, sx, sy, 5, 4, '#8a7a52'); R(g, sx + 1, sy - 1, 3, 1, '#4f8f4f'); } // le sac de liasses
    g.restore();
    vignette(g, 'rgba(10,20,10,A)', 0.35);
    return;
  }
  g.drawImage(bands('sky-tropic', ['#060b10', '#0a141a', '#0f1d22', '#14262a'], 50), 0, 0);
  stars(g, t, 18, 36); disc(g, 160, 14, 5, '#e8e2c4');
  sea(g, t, { cols: ['#0f1d22', '#0c181c', '#0a1417', '#081012'], crest: '#2f5a5a' }, 50, 50, 86);
  for (const [px, ph] of [[176, 30], [190, 24], [150, 20]]) { R(g, px, 84 - ph, 2, ph, '#06090a'); for (let i = -1; i <= 1; i += 2) line(g, px + 1, 84 - ph, px + 1 + i * 8, 84 - ph + 4, '#06090a'); } // les palmiers
  const sh = sceneShip(o), bx = bowAt(sh, 60, 104), wy = 81;
  sh.draw(g, bx, wy);
  R(g, 0, 84, W, 28, '#2a2218'); R(g, 0, 84, W, 1, '#3e3222'); for (let x = 0; x < W; x += 9) R(g, x, 85, 1, 27, '#1e1810'); // la jetée de planches
  const late = t >= DARK_CUT[1], u = late ? t - DARK_CUT[1] : 0;
  // La grue du navire et la caisse qui descend.
  const dx = Math.round(bx + sh.x(0.55)), dy = deckUnder(sh, bx, wy, dx), swing = late ? 0 : clamp01((t % 1.6) / 1.6);
  line(g, dx, dy, dx + 26, dy - 18, '#8a8f6a'); const hx = dx + 26, hy = dy - 18 + (late ? 6 : 6 + Math.sin(swing * PI) * 20);
  R(g, hx, dy - 18, 1, hy - dy + 18, '#3a3f46'); if (!late) armsCrate(g, hx - 7, hy);
  // Les miliciens portent les caisses jusqu'aux pick-up.
  const p1 = late ? 140 + u * 60 : 140, p2 = late ? 164 + Math.max(0, u - 0.3) * 60 : 164;
  pickup(g, p1, 92, '#4a5236', late); pickup(g, p2, 96, '#3e4630', late);
  if (!late) for (let i = 0; i < 3; i++) {
    const k = ((t * 0.45 + i / 3) % 1), back = k > 0.5, x = back ? 136 - (k - 0.5) * 2 * 32 : 104 + k * 2 * 32;
    militia(g, x, 86 + i * 3, Math.floor(t * 5 + i) % 2); if (!back) armsCrate(g, x - 5, 85 + i * 3);
  }
  else for (let i = 0; i < 6; i++) { const k = (u * 1.5 + i / 6) % 1; R(g, p1 - 4 - k * 14, 88 - k * 4, 2, 2, `rgba(120,110,90,${(0.5 * (1 - k)).toFixed(2)})`); } // la poussière
  vignette(g, 'rgba(10,20,10,A)', 0.3);
}
// Drogue en quantité industrielle, larguée en mer (à l'approche des côtes, de nuit) : à la poupe du navire, l'équipage
// jette des ballots noirs munis d'une petite balise verte ; un go-fast blanc (trois moteurs, haute gerbe en queue de coq) surgit
// dans le sillage, loin de la coque. Gros plan : un ballot qui flotte, sa balise qui clignote, l'étrave du go-fast, une
// gaffe qui le hisse à bord. Plan large : le go-fast repart plein gaz vers les lumières de la côte, le navire continue.
function bale(g, x, y, t, i = 0) { // un ballot noir (5 × 3), sangle, balise verte qui clignote
  x = Math.round(x); y = Math.round(y);
  R(g, x, y, 5, 3, '#121216'); R(g, x, y, 5, 1, '#2a2a32'); R(g, x + 2, y, 1, 3, '#3a3a40');
  if ((Math.floor(t * 3) + i) % 3 !== 2) { R(g, x + 2, y - 1, 1, 1, '#7dff6a'); disc(g, x + 2.5, y - 0.5, 3.5, 'rgba(125,255,106,0.35)'); }
}
function goFast(g, x, y, t, k = 1, speed = 0) { // long, bas, blanc à liseré bleu, trois moteurs hors-bord à l'arrière (à gauche) ; k : échelle
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(k, k);
  R(g, 0, -4, 33, 4, '#eef1f3'); R(g, 3, -5, 30, 1, '#ffffff'); R(g, 33, -3, 4, 2, '#eef1f3'); R(g, 37, -2, 2, 1, '#eef1f3'); // la coque en pointe
  R(g, 0, -2, 37, 1, '#1d4f8a'); R(g, 1, 0, 34, 1, '#8a929a'); // le liseré, le dessous
  R(g, 15, -8, 9, 3, '#d8dce0'); R(g, 21, -9, 3, 2, '#6a8aa4'); R(g, 15, -9, 1, 1, '#d8dce0'); // la console, le pare-brise
  for (let m = 0; m < 3; m++) { R(g, -4 + m, -8 + m, 4, 5, '#16171b'); R(g, -4 + m, -8 + m, 4, 1, '#4a4c54'); R(g, -3 + m, -3 + m, 1, 3, '#2a2b30'); } // les trois moteurs, en quinconce
  for (let i = 0; i < 3; i++) person(g, 8 + i * 5, -13, '#22252a', { head: '#b08868', legs: '#22252a' });
  g.restore();
  if (speed > 0) { // la gerbe en queue de coq, haute et blanche, et le sillage
    const sx = x - 5 * k, top = 20 * speed * k, len = 40 * speed * k;
    for (let l = 0; l < 3; l++) for (let i = 0; i < 34; i++) { // trois nappes d'écume, épaisses au pied, en poussière au bout
      const p = i / 34, j = hash(i * 3 + l, Math.floor(t * 12)) % 5, sz = p < 0.3 ? 3 : p < 0.7 ? 2 : 1;
      R(g, sx - p * len * (0.8 + l * 0.12) + (j - 2), y - 3 - Math.sin(p * PI) * top * (0.75 + l * 0.15) + (j % 3) - 1, sz, sz, `rgba(245,248,252,${(0.95 - p * 0.7 - l * 0.12).toFixed(2)})`);
    }
    for (let i = 0; i < 24; i++) R(g, sx - i * 3 * speed * k, y - (i % 2), 3, 1, `rgba(240,245,250,${(0.9 - i * 0.035).toFixed(2)})`);
  }
}
function darkDrugs(g, t, o) {
  if (t >= DARK_CUT[0] && t < DARK_CUT[1]) {
    const s = t - DARK_CUT[0];
    g.drawImage(bands('sky-drop-close', ['#05070d', '#0a0f1c', '#0e1628', '#132036'], 30), 0, 0);
    sea(g, t, { cols: ['#0e1a2c', '#0c1626', '#0a1320', '#08101a'], crest: '#35557a' }, 30, 30, H, 2);
    g.save(); g.scale(2, 2);
    const bob = Math.round(Math.sin(t * 2.4)), hook = clamp01((s - 1.2) / 0.6);
    const by = 30 + bob - Math.round(ease(hook) * 16), bx = 44 + Math.round(ease(hook) * 8);
    for (let i = 0; i < 4; i++) R(g, bx - 3 + i * 4, 34 + bob, 3, 1, 'rgba(120,160,200,0.5)'); // les rides autour du ballot
    R(g, bx, by, 14, 8, '#121216'); R(g, bx, by, 14, 2, '#2a2a32'); R(g, bx + 6, by, 2, 8, '#3a3a40'); R(g, bx + 1, by + 6, 12, 1, '#0a0a0c'); // le ballot, de près
    if (Math.floor(t * 3) % 3 === 0) { R(g, bx + 6, by - 2, 2, 2, '#7dff6a'); disc(g, bx + 7, by - 1, 5, 'rgba(125,255,106,0.25)'); } else R(g, bx + 6, by - 2, 2, 2, '#2a4a2a'); // la balise
    const nose = Math.round(100 - ease(clamp01(s / 0.9)) * 40); // l'étrave du go-fast entre par la droite
    g.fillStyle = '#eef1f3'; g.beginPath(); g.moveTo(nose, 22); g.lineTo(nose + 40, 14); g.lineTo(nose + 40, 34); g.lineTo(nose + 6, 30); g.closePath(); g.fill();
    R(g, nose + 4, 22, 36, 1, '#ffffff'); R(g, nose + 3, 27, 37, 2, '#1d4f8a'); R(g, nose + 2, 30, 38, 2, '#8a929a'); // l'étrave blanche, son liseré bleu
    if (s > 0.9) { const gx = nose + 8, gy = 14; line(g, gx, gy, bx + 7, by + 1, '#8a7a5a'); R(g, gx, gy - 4, 4, 5, '#22252a'); R(g, gx + 1, gy - 6, 2, 2, '#b08868'); } // la gaffe, la main
    g.restore();
    vignette(g, 'rgba(10,14,30,A)', 0.35);
    return;
  }
  g.drawImage(bands('sky-drop', ['#05070d', '#0a0f1c', '#0e1628', '#132036'], 52), 0, 0);
  stars(g, t, 22, 40);
  for (let i = 0; i < 12; i++) R(g, 150 + i * 4 + (i % 3), 51, 1, 1, i % 4 ? '#ffd88a' : '#fff2c8'); // les lumières de la côte, au loin
  sea(g, t, { cols: ['#0e1a2c', '#0c1626', '#0a1320', '#08101a'], crest: '#35557a' }, 52);
  const late = t >= DARK_CUT[1], u = late ? t - DARK_CUT[1] : 0;
  const sh = sceneShip(o), wy = 76, bx = bowAt(sh, 104, 150) + Math.round(t * 2), stern = Math.round(bx - sh.len);
  wake(g, stern, wy + 1, 1, t, 12); // il fait route vers la droite, les ballots restent derrière
  sh.draw(g, bx, wy);
  // L'équipage jette les ballots par la poupe ; ils flottent dans le sillage, balises allumées.
  const sx = stern + 3, sy = deckUnder(sh, bx, wy, sx) - 7;
  if (!late && t < 2.6) { person(g, sx, sy, '#1d2f55', { hat: '#f4f4f4' }); const k = (t * 1.6) % 1; bale(g, sx - 3 - k * 6, sy + 2 + k * k * (wy + 8 - sy), t); }
  const n = Math.min(5, Math.floor(t * 1.6)), picked = late ? 5 : Math.max(0, Math.floor((t - 2.2) * 3));
  for (let i = picked; i < n; i++) bale(g, 10 + i * 12 + (stern - 80), 86 + (i % 2) * 3 + Math.round(Math.sin(t * 2 + i)), t, i);
  // Le go-fast arrive par la gauche, dans le sillage, ramasse, puis repart plein gaz vers la côte.
  const arrive = clamp01((t - 1.0) / 1.4), fx = late ? 50 + u * u * 70 : -40 + ease(arrive) * 92;
  if (t > 1.0) goFast(g, fx, 98, t, 1.5, late ? Math.min(1.2, 0.4 + u) : arrive < 1 ? 0.5 : 0);
  vignette(g, 'rgba(10,14,30,A)', 0.3);
}
// Passagers clandestins. Sobre (choix de mise en scène : des gens, pas une marchandise). Avant l'aube, à quai au bout du
// port, sans lampadaire : ils descendent la passerelle un à un, sacs à l'épaule, longent le quai et passent par un trou du
// grillage, où un minibus attend tous feux éteints. Gros plan : le grillage, ils passent un à un, la dernière se retourne
// vers le navire. Plan large : le quai vide, le minibus est parti, le jour se lève.
const MIGRANT_CLOTHES = ['#6a5a4a', '#4a5a6a', '#7a4a4a', '#5a6a4a', '#5a4a6a', '#8a7a5a'];
const MIGRANT_SKIN = ['#b07a52', '#8a5a3a', '#c9946a', '#6a4430', '#a8784e', '#d0a07a'];
function fence(g, x0, x1, top, bottom, gap = null) { // grillage : poteaux, mailles en losange, un trou découpé
  for (let x = x0; x < x1; x += 2) for (let y = top; y < bottom; y += 2) if (!(gap && x >= gap[0] && x < gap[1] && y >= gap[2])) R(g, x + ((y / 2) % 2), y, 1, 1, 'rgba(150,160,170,0.55)');
  for (let x = x0; x <= x1; x += 24) R(g, x, top - 2, 1, bottom - top + 2, '#6a727a');
  R(g, x0, top - 2, x1 - x0, 1, '#6a727a');
}
function darkMigrants(g, t, o) {
  if (t >= DARK_CUT[0] && t < DARK_CUT[1]) {
    const s = t - DARK_CUT[0];
    g.drawImage(bands('sky-predawn-close', ['#1a2440', '#2a3352', '#4a4a64', '#7a6470'], 60), 0, 0);
    R(g, 0, 60, W, 52, '#3a3e46'); R(g, 0, 60, W, 1, '#5a5e66'); // le terre-plein
    g.save(); g.scale(2, 2);
    fence(g, 0, 100, 8, 40, [40, 56, 22]);
    R(g, 40, 21, 16, 1, '#8a929a'); // le bord coupé
    for (let i = 0; i < 3; i++) { // ils passent un à un, en se baissant
      const k = clamp01((s - i * 0.45) / 0.8); if (k <= 0 || k >= 1) continue;
      const x = 20 + k * 54; person(g, x, 33 + (x > 38 && x < 56 ? 1 : 0), MIGRANT_CLOTHES[i + 3], { head: MIGRANT_SKIN[i + 3], legs: '#2a2a30', step: Math.floor(t * 5) % 2 }); R(g, x - 1, 35, 1, 3, '#4a3a2a');
    }
    const last = clamp01((s - 1.5) / 0.9), turn = last > 0.2 && last < 0.65, x = 30 + (last < 0.2 ? last * 40 : last < 0.65 ? 8 : 8 + (last - 0.65) * 120);
    if (last > 0 && last < 1) { person(g, x, 33, MIGRANT_CLOTHES[2], { head: MIGRANT_SKIN[2], legs: '#3a3a3a', step: turn ? 0 : Math.floor(t * 4) % 2 }); R(g, x + (turn ? 3 : -1), 35, 1, 3, '#4a3a2a'); if (turn) R(g, x, 33, 1, 1, '#2a2018'); }
    g.restore();
    vignette(g, 'rgba(20,24,40,A)', 0.35);
    return;
  }
  const late = t >= DARK_CUT[1], u = late ? t - DARK_CUT[1] : 0, dawn = clamp01((t - 1) / 6);
  g.drawImage(bands(dawn < 0.5 ? 'sky-predawn1' : 'sky-predawn2', dawn < 0.5 ? ['#0a1022', '#121a34', '#1e2644', '#2e3352'] : ['#1a2440', '#2a3352', '#4a4a64', '#7a6470'], 50), 0, 0);
  stars(g, t, Math.round(18 * (1 - dawn)), 30);
  sea(g, t, NIGHT, 50, 50, 84);
  const sh = sceneShip(o), bx = bowAt(sh, 56, 100), wy = 81;
  sh.draw(g, bx, wy);
  quay(g, 84);
  const gx = Math.round(bx + sh.x(0.8)), gy = Math.round(wy + sh.rim(0.8));
  gangway(g, gx, gy, 84);
  fence(g, 146, 200, 70, 92, [158, 168, 80]);
  const bus = late ? 176 + u * 40 : 176; R(g, bus, 62, 22, 8, '#c8c8c0'); R(g, bus + 2, 63, 18, 3, '#2a3344'); disc(g, bus + 4, 71, 2, '#0e0f10'); disc(g, bus + 18, 71, 2, '#0e0f10'); // le minibus, derrière le grillage
  if (!late) for (let i = 0; i < 6; i++) {
    const k = clamp01((t - 0.3 - i * 0.38) / 1.6); if (k <= 0 || k >= 1) continue;
    const down = Math.min(1, k * 3), along = Math.max(0, (k - 0.33) / 0.67);
    const x = along > 0 ? gx + (84 - gy) + along * (163 - gx - (84 - gy)) : gx + down * (84 - gy), y = along > 0 ? (along > 0.85 ? 77 - (along - 0.85) * 40 : 77) : gy - 7 + down * (84 - gy);
    person(g, x, y, MIGRANT_CLOTHES[i], { head: MIGRANT_SKIN[i], step: Math.floor(t * 5 + i) % 2 }); R(g, x - 1, y + 2, 1, 3, '#4a3a2a');
  }
  vignette(g, 'rgba(20,24,40,A)', 0.3);
}
// ---------- Les suites dans les nouvelles (affaires noires seulement) : le journal télévisé ----------
// Votre bureau le soir (sinon une pièce sombre), un téléviseur dont la lumière bleue tremble sur le mur, un fauteuil vu de dos, un verre ; on
// entre dans l'écran (images du reportage, bandeau rouge « en direct »), puis on en ressort : le verre
// n'a pas bougé. Le reportage, plein cadre, sobre, jamais un corps : le convoi puis la rue en ruine (armes), urgences (drogue), rescapés sous
// couverture de survie (passagers).
const TV_IN = [1.4, 5.4]; // la pièce, l'écran plein cadre, la pièce
let tvCanvas = null;
function tvFeed(g, t, draw) { // le reportage plein cadre, lignes de balayage, bandeau du direct (sans texte qui défile)
  draw(g, t);
  for (let y = 0; y < H; y += 2) R(g, 0, y, W, 1, 'rgba(0,0,0,0.12)');
  R(g, 0, 98, W, 9, '#b8322a'); R(g, 0, 98, W, 1, '#e05a4a');
  R(g, 8, 101, 70, 3, '#f4f1e6'); R(g, 84, 101, 40, 3, '#f4c0b8'); // le titre du bandeau
  if (Math.floor(t * 2) % 2) disc(g, 10, 9, 2.5, '#ff3b2f'); R(g, 15, 8, 16, 3, '#f4f1e6'); // le point rouge du direct
}
const feedCanvas = (t, draw) => {
  if (!tvCanvas) { tvCanvas = document.createElement('canvas'); tvCanvas.width = W; tvCanvas.height = H; }
  const tg = tvCanvas.getContext('2d'); tg.clearRect(0, 0, W, H); tvFeed(tg, t, draw);
  return tvCanvas;
};
// Votre propre bureau (celui du niveau atteint, fastueux sur liste noire), le soir, lumières éteintes : un téléviseur
// posé sur un meuble bas éclaire la pièce en bleu, votre fauteuil vu de dos, le verre sur le guéridon.
function officeTV(g, t, draw, shot) {
  const feed = feedCanvas(t, draw), flick = 0.16 + 0.05 * Math.sin(t * 13) + 0.04 * Math.sin(t * 5.3);
  drawOfficeShot(g, shot, officeLeft(shot));
  R(g, 0, 0, W, H, 'rgba(4,6,14,0.58)'); // le soir, lumières éteintes
  cone(g, 100, 64, -10, H, 210, H, '#8ab4ff', flick * 0.45); cone(g, 100, 62, 30, 20, 170, 20, '#8ab4ff', flick * 0.2); // la lumière de l'écran, au sol et au mur
  R(g, 70, 84, 60, 14, '#241c18'); R(g, 70, 84, 60, 2, '#3a2c22'); R(g, 72, 98, 3, 4, '#1a1410'); R(g, 125, 98, 3, 4, '#1a1410'); // le meuble bas
  R(g, 76, 48, 48, 36, '#1a1a1e'); R(g, 78, 50, 44, 30, '#06070a'); R(g, 96, 82, 8, 2, '#2a2a30'); // le téléviseur
  g.drawImage(feed, 79, 51, 42, 28); R(g, 79, 51, 42, 28, `rgba(140,180,255,${(flick * 0.35).toFixed(2)})`); R(g, 118, 81, 2, 1, '#ff3b2f');
  R(g, 14, 84, 44, 28, '#1a1418'); R(g, 12, 80, 48, 7, '#221a20'); R(g, 10, 87, 6, 25, '#221a20'); R(g, 56, 87, 6, 25, '#221a20'); // le fauteuil vu de dos
  disc(g, 36, 79, 6, '#0e0c10'); R(g, 30, 75, 12, 1, `rgba(140,180,255,${(flick * 1.2).toFixed(2)})`); // une tête qui dépasse
  R(g, 156, 92, 20, 3, '#2a2420'); R(g, 165, 95, 2, 17, '#2a2420'); R(g, 163, 85, 5, 7, 'rgba(200,220,255,0.35)'); R(g, 163, 89, 5, 3, '#a8742a'); // le verre
}
function tvRoom(g, t, draw) {
  feedCanvas(t, draw);
  const flick = 0.16 + 0.05 * Math.sin(t * 13) + 0.04 * Math.sin(t * 5.3);
  R(g, 0, 0, W, H, '#0c0e14'); R(g, 0, 82, W, 30, '#16141a'); R(g, 0, 82, W, 1, '#24222a'); // le mur, le plancher
  cone(g, 100, 46, 30, 0, 170, 0, '#8ab4ff', flick * 0.35); cone(g, 100, 46, 10, 112, 190, 112, '#8ab4ff', flick * 0.55); // la lumière de l'écran
  R(g, 66, 66, 68, 18, '#2a2420'); R(g, 66, 66, 68, 2, '#3a3028'); // le meuble
  R(g, 70, 22, 60, 44, '#1e1e22'); R(g, 72, 24, 56, 38, '#08090c'); // le téléviseur
  g.drawImage(tvCanvas, 74, 26, 52, 34); R(g, 74, 26, 52, 34, `rgba(140,180,255,${(flick * 0.4).toFixed(2)})`);
  R(g, 122, 63, 2, 2, '#ff3b2f'); R(g, 98, 18, 1, 4, '#2a2a30'); line(g, 98, 18, 92, 10, '#2a2a30'); line(g, 99, 18, 106, 10, '#2a2a30'); // l'antenne
  // Le fauteuil vu de dos, une tête qui dépasse, le verre sur le guéridon.
  R(g, 22, 70, 46, 42, '#1a1418'); R(g, 20, 66, 50, 8, '#221a20'); R(g, 18, 74, 6, 38, '#221a20'); R(g, 66, 74, 6, 38, '#221a20');
  disc(g, 45, 64, 7, '#0e0c10'); R(g, 38, 60, 14, 1, `rgba(140,180,255,${(flick * 1.2).toFixed(2)})`);
  R(g, 150, 84, 22, 3, '#2a2420'); R(g, 160, 87, 2, 25, '#2a2420'); R(g, 158, 77, 5, 7, 'rgba(200,220,255,0.35)'); R(g, 158, 81, 5, 3, '#a8742a'); // le verre
}
function newsTV(draw) { // sans bureau (générique, aperçu) : une pièce sombre anonyme
  return (g, t, shot) => { if (t >= TV_IN[0] && t < TV_IN[1]) tvFeed(g, t, draw); else if (shot) officeTV(g, t, draw, shot); else tvRoom(g, t, draw); };
}
// Armes (choix du propriétaire 2026-12-08 : « les deux, l'un après l'autre ») : le reportage montre d'abord le convoi,
// puis coupe sur la rue en ruine le lendemain. Rien n'est dit : le joueur reconnaît ses pick-up et ses caisses.
const feedArms = (g, t) => (t < (TV_IN[0] + TV_IN[1]) / 2 ? feedConvoy : feedRuins)(g, t);
// Le lendemain : une rue en ruine au petit jour, poussière dorée ; au milieu, un de vos pick-up, calciné,
// la bâche partie ; au premier plan, dans les gravats, vos longues caisses olive au fusil peint, ouvertes et vides.
function feedRuins(g, t) {
  g.drawImage(bands('feed-ruin', ['#a89478', '#b8a284', '#c8b090', '#d4bc98'], 96), 0, 0);
  for (let i = 0; i < 7; i++) { // les façades, trouées, sommets cassés
    const x = i * 30 - 6, hh = 34 + (hash(i, 11) % 18), top = 70 - hh, c = ['#8a7a64', '#7a6c58', '#94846a'][i % 3];
    R(g, x, top, 28, hh, c);
    for (let k = 0; k < 4; k++) { const bx = x + 2 + (hash(i, k) % 22); R(g, bx, top - 1, 3 + (k % 2), 2 + (hash(k, i) % 3), '#c8b090'); } // les créneaux de la cassure
    for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 3; c2++) { const wx = x + 4 + c2 * 8, wy = top + 6 + r * 10; if (wy < 64) R(g, wx, wy, 4, 5, hash(i * 9 + c2, r) % 4 ? '#1e1a16' : '#3a2e24'); } // fenêtres soufflées
    if (i % 2) { disc(g, x + 14, top + 14, 5, '#2a221c'); } // un trou d'obus
    for (let k = 0; k < 8; k++) R(g, x + 2 + (hash(i, k + 20) % 24), top + 8 + (hash(k, i + 20) % 30), 1, 1, '#3a3028'); // les impacts
  }
  R(g, 0, 70, W, 42, '#8a7a62'); R(g, 0, 70, W, 1, '#a08e74'); // la rue
  for (let i = 0; i < 9; i++) { const x = hash(i, 5) % W, w = 10 + hash(i, 6) % 16; g.fillStyle = ['#6a5c4a', '#7a6a56', '#5a4e40'][i % 3]; g.beginPath(); g.moveTo(x, 78 + (i % 3) * 3); g.lineTo(x + w / 2, 72 + (i % 3) * 3); g.lineTo(x + w, 78 + (i % 3) * 3); g.fill(); } // les tas de gravats
  // Le pick-up calciné : votre modèle, noirci, sans bâche ni vitres, une fumée qui traîne.
  const px = 96, py = 84; R(g, px, py - 6, 13, 4, '#1e1c1a'); R(g, px + 13, py - 10, 7, 8, '#262320'); R(g, px + 14, py - 9, 4, 3, '#0a0a0a'); R(g, px, py - 2, 21, 1, '#141210');
  R(g, px + 2, py - 7, 9, 1, '#5a3a24'); R(g, px + 3, py - 4, 2, 1, '#8a4a2a'); disc(g, px + 4, py, 2, '#3a3632'); disc(g, px + 16, py, 2, '#3a3632'); // la rouille, les jantes nues
  smoke(g, px + 8, py - 8, t, { n: 12, color: '#4a4440', alpha: 0.5, rise: 30, drift: 8, size: 3, seed: 2, life: 4 });
  // Au premier plan, ×2 : deux caisses éventrées dans les gravats, le fusil au pochoir bien lisible, couvercle arraché.
  g.save(); g.translate(14, 78); g.scale(2, 2);
  armsCrate(g, 0, 0); R(g, 1, 1, 12, 1, '#2a301c'); R(g, 1, -3, 14, 2, '#4e5a36'); R(g, 1, -3, 14, 1, '#6a7a4a'); // la première, couvercle arraché posé de travers dessus
  g.restore();
  g.save(); g.translate(140, 82); g.scale(2, 2); armsCrate(g, 0, 0); R(g, 3, -1, 4, 1, '#6a5c4a'); R(g, 9, -1, 3, 1, '#7a6a56'); g.restore(); // la seconde, à demi dans les gravats
  for (let i = 0; i < 14; i++) R(g, 12 + i * 13 + (hash(i, 8) % 6), 90 + (i % 3) * 2, 2, 1, '#c8a84a'); // les douilles dans la poussière
  g.globalAlpha = 0.15 + 0.05 * Math.sin(t * 0.8); R(g, 0, 0, W, H, '#e8d4a8'); g.globalAlpha = 1; // la poussière en suspension
}
// Le convoi : en plein jour, dans la rue d'une petite ville (crépi et tôle, aucune région précise), vos pick-up passent, bâches roulées, des miliciens
// debout dans les bennes brandissent leurs fusils ; la poussière ; aux portes, des villageois reculent, une mère rentre
// son enfant.
function feedConvoy(g, t) {
  g.drawImage(bands('feed-town', ['#9cbcd4', '#b4cede', '#cadce6', '#dce6ea'], 64), 0, 0);
  disc(g, 160, 18, 8, '#fff4d0');
  for (let i = 0; i < 5; i++) { const x = 6 + i * 40, w = 26 + (i % 2) * 6, h2 = i % 2 ? 22 : 18; R(g, x, 64 - h2, w, h2, ['#c8c0a8', '#a8b4b0', '#d0b89a', '#b8a8b4', '#c4c8b0'][i]); R(g, x - 2, 62 - h2, w + 4, 2, '#8a8e90'); R(g, x - 2, 61 - h2, w + 4, 1, '#a8acae'); R(g, x + 10, 52, 6, 12, '#2a1e14'); R(g, x + 3, 50, 4, 4, '#3a3a40'); R(g, x + w - 7, 50, 4, 4, '#3a3a40'); if (i % 2) R(g, x + 6, 44, 12, 2, '#5a5e60'); } // maisons crépies, toits de tôle, portes et fenêtres
  // Aux portes : on recule, une mère tire son enfant à l'intérieur.
  person(g, 18, 56, '#6a3a5a', { head: '#6a4430', legs: '#4a2a3a' }); person(g, 58, 56, '#3a5a6a', { head: '#8a5a3a' }); person(g, 134, 56, '#7a5a2a', { head: '#6a4430' });
  const pull = Math.min(1, ((t * 0.5) % 1) * 2); person(g, 96 + pull * 3, 57, '#a85a3a', { head: '#6a4430', legs: '#5a2a1a' }); R(g, 93 + pull * 4, 59, 2, 4, '#3a6a8a'); R(g, 93 + pull * 4, 58, 2, 1, '#6a4430'); // la mère, l'enfant
  R(g, 0, 64, W, 48, '#c8a878'); R(g, 0, 64, W, 1, '#d8b888'); for (let i = 0; i < 20; i++) R(g, (i * 37) % W, 70 + (i * 13) % 36, 4, 1, '#b8986a'); // la piste
  for (let k = 0; k < 3; k++) { // les trois pick-up, de gauche à droite, avec leurs miliciens debout
    const x = ((t * 28 + k * 70) % 290) - 60, y = 84 + (k % 2) * 6, bump = Math.round(Math.sin(t * 9 + k)) ;
    for (let d = 0; d < 10; d++) { const p = d / 10; disc(g, x - 4 - p * 30, y - 2 - p * 6 + (d % 2), 3 + p * 6, `rgba(214,190,150,${(0.7 - p * 0.6).toFixed(2)})`); } // la poussière
    g.save(); g.translate(0, bump);
    R(g, x, y - 6, 13, 4, ['#4a5236', '#3e4630', '#4a5236'][k]); R(g, x + 1, y - 7, 2, 1, '#5a5e46'); // la benne, la bâche roulée
    R(g, x + 13, y - 10, 7, 8, ['#4a5236', '#3e4630', '#4a5236'][k]); R(g, x + 14, y - 9, 4, 3, '#1c2430'); R(g, x + 19, y - 6, 2, 4, ['#4a5236', '#3e4630', '#4a5236'][k]); R(g, x, y - 2, 21, 1, '#22261c');
    for (let m = 0; m < 2; m++) { const mx = x + 3 + m * 5, up = Math.floor(t * 3 + m + k) % 2; militia(g, mx, y - 13); line(g, mx + 2, y - 10, mx + 3 + up, y - 16 - up, '#1a1a14'); } // fusils brandis
    g.restore();
    disc(g, x + 4, y, 2, '#0e0f10'); disc(g, x + 16, y, 2, '#0e0f10');
  }
}
// Urgences (drogue) : la nuit, l'enseigne rose d'une boîte, trois voitures de police, l'ambulance portes ouvertes, la
// foule derrière le ruban bleu et blanc.
function feedDrugs(g, t) {
  R(g, 0, 0, W, H, '#0c0e18'); R(g, 0, 12, W, 64, '#1a1a24'); for (let x = 0; x < W; x += 30) R(g, x, 12, 1, 64, '#121218');
  const on = Math.floor(t * 4) % 5 !== 0; R(g, 40, 24, 50, 10, on ? '#ff5ac8' : '#5a2a4a'); R(g, 42, 26, 46, 6, '#1a1a24'); for (let i = 0; i < 5; i++) R(g, 45 + i * 9, 27, 6, 4, on ? '#ff8ad8' : '#5a2a4a'); // l'enseigne
  R(g, 0, 76, W, 36, '#22242a'); R(g, 0, 76, W, 1, '#3a3c44');
  for (let i = 0; i < 8; i++) person(g, 20 + i * 8, 68, ['#3a3a44', '#4a3a3a', '#2a3a4a'][i % 3], { head: '#8a6a52', legs: '#1a1a20' }); // la foule
  for (let x = 14; x < 90; x += 6) R(g, x, 76, 3, 1, (x / 6) % 2 ? '#f4f4f4' : '#2a6ab0');
  for (let i = 0; i < 3; i++) { const x = 96 + i * 32, blue = (Math.floor(t * 5) + i) % 2; R(g, x, 82, 24, 6, '#e8ecef'); R(g, x, 84, 24, 1, '#2a4a8a'); disc(g, x + 5, 89, 2, '#0e0f10'); disc(g, x + 19, 89, 2, '#0e0f10'); R(g, x + 10, 80, 4, 2, blue ? '#3a7bff' : '#ff3b3b'); disc(g, x + 12, 80, 7, blue ? 'rgba(58,123,255,0.3)' : 'rgba(255,59,59,0.25)'); }
  R(g, 20, 80, 30, 12, '#f0f2ee'); R(g, 20, 85, 30, 2, '#2a6ab0'); R(g, 50, 80, 1, 12, '#0a0c10'); R(g, 51, 80, 6, 12, '#d8dcd8'); // l'ambulance, portes ouvertes
}
// Rescapés (passagers) : au petit jour, sur un quai, des gens assis enveloppés de couvertures de survie dorées, des
// sauveteurs en rouge leur tendent de l'eau, le conteneur ouvert au fond.
function feedMigrants(g, t) {
  g.drawImage(bands('feed-dawn', ['#5a6470', '#76808a', '#959ca2', '#b4b6b4'], 56), 0, 0);
  sea(g, t, { cols: ['#4a5a66', '#42525e', '#3a4a56', '#32424e'], crest: '#c8d0d4' }, 56, 56, 78);
  quay(g, 78);
  box(g, 120, 60, '#8a6a3a', 50, 18); R(g, 170, 61, 1, 16, '#0a0c10'); R(g, 171, 60, 7, 18, '#7a5a30'); // le conteneur ouvert
  const FOIL = ['#f4ecc0', '#e0b84a', '#c89a34', '#d8dce0', '#a8aeb6', '#f0d878'];
  for (let i = 0; i < 6; i++) { // assis, enveloppés jusqu'au menton d'une couverture de survie froissée, argent d'un côté, or de l'autre
    const x = 20 + i * 14, y = 80 + (i % 2) * 3, sh = Math.floor(t * 2 + i) % 7 === 0 ? 1 : 0;
    R(g, x + 3, y - 3 + sh, 4, 3, ['#8a5a3a', '#b07a52', '#6a4430'][i % 3]); R(g, x + 3, y - 3 + sh, 4, 1, '#1a1410'); // la tête
    for (let r = 0; r < 9; r++) { const w = 4 + Math.min(r, 5), x0 = x + 5 - Math.ceil(w / 2); for (let c = 0; c < w; c++) R(g, x0 + c, y + r, 1, 1, FOIL[(hash(i * 31 + c, r + Math.floor(t * 3 + i) % 2) % 6)]); } // les plis qui accrochent la lumière
  }
  person(g, 64 + Math.round(Math.sin(t) * 3), 76, '#b8322a', { hat: '#e8e2d0', legs: '#2a3040' }); R(g, 68, 79, 1, 2, '#9ad0f0'); // un sauveteur, une bouteille d'eau
  person(g, 104, 76, '#b8322a', { legs: '#2a3040' });
}
const newsArms = newsTV(feedArms), newsDrugs = newsTV(feedDrugs), newsMigrants = newsTV(feedMigrants);
const newsFakes = newsTV(feedFakes), newsSmokes = newsTV(feedSmokes), newsWaste = newsTV(feedWaste); // ui/darkfilms.js
// ---------- L'entrepôt de la compagnie, au port d'attache (échantillons) ----------
// Hangar de tôle ondulée (w × h, sol à la rangée y), bandeau aux couleurs de la compagnie, porte roulante (open 0..1),
// toit à deux pans ; roof : tôles arrachées (0..1), hole : un trou dans le toit.
function warehouse(g, x, y, w, h, c, { open = 0, roof = 0, hole = false, night = false } = {}) {
  const wall = night ? '#5a6068' : '#b8bcc0', rib = night ? '#4a5058' : '#9aa0a6', top = y - h;
  R(g, x, top, w, h, wall); for (let i = x + 2; i < x + w; i += 3) R(g, i, top, 1, h, rib); // la tôle ondulée
  g.fillStyle = night ? '#3a4048' : '#7a8088'; g.beginPath(); g.moveTo(x - 3, top); g.lineTo(x + w / 2, top - 10); g.lineTo(x + w + 3, top); g.closePath(); g.fill(); // le toit
  if (roof > 0) for (let i = 0; i < 4; i++) { if (hash(i, 9) % 4 >= Math.round(roof * 4)) continue; const px = x + 4 + i * (w / 4); g.fillStyle = night ? '#0c1018' : '#1e2228'; g.beginPath(); g.moveTo(px, top); g.lineTo(px + w / 8, top - 5 - (i % 2) * 3); g.lineTo(px + w / 5, top); g.closePath(); g.fill(); line(g, px + 2, top - 1, px + w / 6, top - 4, '#5a5048'); } // les tôles arrachées : le trou, la charpente à nu
  if (hole) R(g, x + w * 0.6, top - 5, 8, 4, night ? '#0c1018' : '#4a5460');
  R(g, x, top + 3, w, 4, c); R(g, x, top + 3, w, 1, 'rgba(255,255,255,0.3)'); // le bandeau de la compagnie
  const dw = Math.round(w * 0.42), dx = x + Math.round((w - dw) / 2), dh = h - 10, dy = y - dh;
  R(g, dx, dy, dw, dh, night ? '#141820' : '#2a2e34'); // l'intérieur
  const rolled = Math.round(dh * (1 - open)); R(g, dx, dy, dw, rolled, night ? '#6a7078' : '#c8ccd0'); for (let j = dy + 2; j < dy + rolled; j += 2) R(g, dx, j, dw, 1, night ? '#5a6068' : '#a8acb0'); // la porte roulante
  R(g, dx - 1, dy - 2, dw + 2, 2, night ? '#2a3038' : '#5a6068');
  return { dx, dy, dw, dh };
}
function sack(g, x, y, wet = 0) { x = Math.round(x); y = Math.round(y); const c = wet ? '#6a5a3a' : '#c8b07a'; R(g, x, y, 6, 4, c); R(g, x + 1, y - 1, 4, 1, c); R(g, x + 2, y, 2, 1, wet ? '#4a3e2a' : '#a8905a'); }
// Construit : au soleil, la porte se lève sur le hangar neuf, un chariot élévateur y entre la première palette.
function whBuilt(g, t, o) {
  g.drawImage(bands('wh-day', ['#7ab6dc', '#94c4e2', '#b0d4ea', '#cce4f2'], 60), 0, 0);
  cloud(g, 30, 18, 26); cloud(g, 140, 12, 20);
  sea(g, t, DAY, 60, 60, 74); quay(g, 74);
  const d = warehouse(g, 50, 96, 100, 40, o.color || '#c0392b', { open: clamp01((t - 0.5) / 1.2) });
  R(g, 0, 96, W, 16, '#8a8e94'); R(g, 0, 96, W, 1, '#a8acb0');
  const k = clamp01((t - 1.8) / 1.6), fx = 190 - ease(k) * (190 - (d.dx + 4)); // le chariot élévateur
  R(g, fx, 88, 12, 6, '#e3b33b'); R(g, fx + 3, 83, 6, 5, '#2a3344'); R(g, fx - 2, 80, 1, 14, '#3a3f46'); R(g, fx - 8, 90, 7, 1, '#3a3f46'); disc(g, fx + 3, 95, 2, '#0e0f10'); disc(g, fx + 10, 95, 2, '#0e0f10');
  R(g, fx - 8, 85, 7, 5, '#8a5a2b'); R(g, fx - 8, 86, 7, 1, '#6b4320'); // la palette
  companyFlag(g, 100, 33, o.color || '#c0392b', t, clamp01((t - 3.2) / 1.2), 14); // le pavillon de la compagnie monte sur le faîte (pas de confettis : ils sont aux grands honneurs)
}
// Vol : la nuit (jamais de lampadaire ni de lampe torche : c'est le décor de la douane), une camionnette sans phares
// recule, deux silhouettes cagoulées coupent le cadenas (une étincelle), lèvent la porte à moitié, emportent des sacs ;
// dans sa guérite, le gardien dort (« z »).
function whTheft(g, t, o) {
  g.drawImage(bands('wh-night', ['#05070d', '#0b0f1c', '#121a2c', '#1a2438'], 60), 0, 0);
  stars(g, t, 16, 40); disc(g, 160, 16, 5, '#e8e2c4'); disc(g, 162, 15, 4, '#0b0f1c');
  sea(g, t, NIGHT, 60, 60, 74); quay(g, 74);
  const lift = clamp01((t - 1.6) / 0.6) * 0.5;
  const d = warehouse(g, 50, 96, 100, 40, o.color || '#c0392b', { open: lift, night: true });
  R(g, 0, 96, W, 16, '#2a2e35'); R(g, 0, 96, W, 1, '#3a3f48');
  if (lift > 0.3) for (let i = 0; i < 3 - (t > 3 ? 1 : 0); i++) sack(g, d.dx + 3 + i * 8, 91, 0); // les sacs, à l'intérieur, sous la porte levée
  R(g, 160, 80, 14, 16, '#3a4048'); R(g, 162, 83, 10, 5, '#1a2030'); R(g, 165, 85, 3, 3, '#5a6a8a'); // la guérite, le gardien endormi
  for (let i = 0; i < 3; i++) { const p = (t * 0.6 + i / 3) % 1; R(g, 170 + p * 8, 78 - p * 14, 2 + i % 2, 1, `rgba(220,226,240,${(1 - p).toFixed(2)})`); R(g, 171 + p * 8, 77 - p * 14, 1, 1, `rgba(220,226,240,${(1 - p).toFixed(2)})`); } // les « z »
  const vx = Math.max(6, 6 - (1 - clamp01(t / 1.2)) * 50); R(g, vx, 84, 26, 11, '#6e6a60'); R(g, vx, 84, 26, 1, '#7e7a70'); R(g, vx + 20, 86, 5, 4, '#1a1e26'); R(g, vx + 4, 92, 3, 2, '#5a3a24'); R(g, vx + 13, 87, 2, 3, '#5a3a24'); R(g, vx + 12, 85, 1, 9, '#5a5850'); disc(g, vx + 5, 96, 2, '#0a0a0c'); disc(g, vx + 20, 96, 2, '#0a0a0c'); // la camionnette de chantier, beige rouillée, feux éteints (jamais noire : c'est la voiture du gang)
  if (t > 1.0 && t < 1.6 && Math.floor(t * 10) % 2) { R(g, d.dx + d.dw - 3, 90, 2, 2, '#fff2a0'); R(g, d.dx + d.dw - 1, 89, 1, 1, '#ffffff'); } // l'étincelle de la pince
  for (let i = 0; i < 2; i++) {
    const k = t < 2.2 ? 0 : (t * 0.5 + i * 0.5) % 1, back = k > 0.5, x = k === 0 ? d.dx + d.dw - 8 + i * 5 : back ? vx + 28 + (k - 0.5) * 2 * (d.dx - vx - 20) : d.dx + 2 - k * 2 * (d.dx - vx - 26);
    person(g, x, 89, ['#4a4e44', '#3e4654'][i], { head: ['#4a4e44', '#3e4654'][i], legs: '#2c3a52', step: k ? Math.floor(t * 5 + i) % 2 : 0 }); R(g, x + 1, 90, 1, 1, '#c99a74'); // sweats à capuche kaki et gris, jeans (pas de costume sombre : ce sont les hommes du gang), les yeux
    if (k && !back) sack(g, x - 3, 88);
  }
  vignette(g, 'rgba(10,14,30,A)', 0.3);
}
// Avarie, eau : dedans, sous la pluie ; le toit goutte, une flaque s'étend, les sacs du bas foncent ; un magasinier
// court avec un seau.
function whWater(g, t, o) {
  whInside(g);
  R(g, 118, 0, 10, 3, '#8a9aa8'); // la fuite dans le toit (la lumière grise du dehors)
  const pud = clamp01(t / 4); g.fillStyle = 'rgba(90,120,150,0.65)'; g.beginPath(); g.ellipse(122, 92, 8 + pud * 60, 3 + pud * 6, 0, 0, PI * 2); g.fill();
  for (let i = 0; i < 6; i++) { const p = (t * 1.6 + i / 6) % 1; R(g, 121 + (i % 2) * 3, 3 + p * 86, 1, 3, 'rgba(160,190,220,0.8)'); } // les gouttes
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) sack(g, 80 + c * 14, 86 - r * 5, r === 0 && Math.abs(80 + c * 14 - 122) < 10 + pud * 50 ? 1 : 0); // les sacs : ceux du bas, dans l'eau, foncent
  whCrates(g);
  const mx = 200 - ((t * 40) % 260), step = Math.floor(t * 6) % 2; person(g, mx, 79, '#8a6a44', { ...KEEPER, step }); R(g, mx - 3, 83, 3, 3, '#8a9098'); // le magasinier en blouse brune et bonnet gris (pas bleu à casquette blanche : c'est le chef mécanicien), et son seau
  vignette(g, 'rgba(20,30,40,A)', 0.3);
}
// Dégâts, tempête : en plein jour gris, le vent arrache des tôles du toit qui s'envolent, pluie en biais ; le bandeau
// de la compagnie claque.
function whStorm(g, t, o) {
  g.drawImage(bands('wh-storm', ['#3a4048', '#4a5058', '#5a6068', '#6a7078'], 60), 0, 0);
  sea(g, t, STORM, 60, 60, 74, 2); quay(g, 74);
  const torn = clamp01((t - 1) / 3);
  warehouse(g, 50, 96, 100, 40, o.color || '#c0392b', { roof: torn });
  R(g, 0, 96, W, 16, '#6a6e74'); R(g, 0, 96, W, 1, '#8a8e94');
  for (let i = 0; i < 4; i++) { const k = clamp01((t - 1.2 - i * 0.7) / 1.6); if (k <= 0 || k >= 1) continue; g.save(); g.translate(70 + i * 20 + k * 120, 46 - k * 40 + Math.sin(k * 9) * 4); g.rotate(k * 8); R(g, -6, -1, 12, 2, '#8a9098'); R(g, -6, -1, 12, 1, '#b0b6bc'); g.restore(); } // les tôles qui s'envolent
  rain(g, t, 90, 'rgba(200,210,224,0.6)', 160, 90);
  for (let i = 0; i < 5; i++) { const p = (t * 1.3 + i / 5) % 1; line(g, p * W - 20, 30 + i * 12, p * W + 4, 30 + i * 12, 'rgba(230,236,242,0.35)'); } // les rafales
}
// L'intérieur du hangar : la tôle vue de dedans, la charpente, le sol ; les caisses rangées à gauche.
function whInside(g) {
  R(g, 0, 0, W, H, '#3a3e44'); for (let x = 0; x < W; x += 4) R(g, x, 0, 1, 80, '#32363c'); // la tôle, de l'intérieur
  for (let x = 10; x < W; x += 40) { R(g, x, 0, 3, 80, '#4a4e56'); line(g, x + 1, 8, x + 39, 8, '#4a4e56'); } // la charpente
  R(g, 0, 80, W, 32, '#5a5e64'); R(g, 0, 80, W, 1, '#6a6e74'); // le sol
}
function whCrates(g) { for (let c = 0; c < 4; c++) { R(g, 10 + c * 15, 72, 13, 12, '#8a5a2b'); R(g, 10 + c * 15, 76, 13, 1, '#6b4320'); } }
function glow(g, x, y, r, rgbStr, a) { // lueur douce (dégradé radial), pour le feu
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgbStr},${a.toFixed(2)})`); gr.addColorStop(1, `rgba(${rgbStr},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
const KEEPER = { hat: '#5a5e64', legs: '#3a3a3e' }; // le magasinier : blouse brune, bonnet gris
// Avarie, feu : une palette de sacs prend feu, la fumée monte sous le toit ; le magasinier accourt avec un extincteur
// rouge et noie les flammes sous la poudre ; restent des sacs noircis et une fumée qui traîne.
function whFire(g, t, o) {
  whInside(g); whCrates(g);
  const out = clamp01((t - 2.6) / 1.2), size = t < 2.6 ? Math.min(6, 2 + t * 2) : 6 * (1 - out);
  for (let k = 0; k < 3; k++) smoke(g, 124 + k * 6, 74, t + k * 0.4, { n: 18, color: ['#1e1e22', '#2a2a30', '#3a3a40'][k], alpha: 0.5 + 0.25 * (1 - out), rise: 64, drift: 12, size: 6, seed: 3 + k, life: 3.5 });
  R(g, 0, 0, W, 14, `rgba(20,20,24,${(0.25 + Math.min(1, t / 3) * 0.35).toFixed(2)})`); // la fumée sous le toit
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = 116 + c * 8, burnt = Math.abs(x - 128) < 6 + Math.min(t, 3) * 3; sack(g, x, 86 - r * 5, 0); if (burnt) R(g, x, 86 - r * 5 - 1, 6, 5, `rgba(20,16,12,${Math.min(0.85, t * 0.3).toFixed(2)})`); } // les sacs qui noircissent
  if (size > 0.4) { flame(g, 126, 76, t, size, 1); flame(g, 133, 78, t, size * 0.8, 2); glow(g, 130, 76, 40, '255,150,60', 0.4 * size / 6); } // les flammes, leur lueur
  const kx = Math.max(150, 210 - t * 34), spray = t > 2.0 && t < 4.2; // le magasinier et son extincteur
  person(g, kx, 79, '#8a6a44', { ...KEEPER, step: kx > 150 ? Math.floor(t * 6) % 2 : 0 }); R(g, kx - 2, 82, 2, 4, '#c0392b'); R(g, kx - 4, 82, 2, 1, '#1a1a1a');
  if (spray) for (let i = 0; i < 14; i++) { const p = (t * 2 + i / 14) % 1; disc(g, kx - 4 - p * 18, 82 - p * 4 + Math.sin(i * 2.1) * p * 4, 1 + p * 3, `rgba(236,238,242,${(0.8 - p * 0.6).toFixed(2)})`); } // la poudre
  vignette(g, 'rgba(20,14,10,A)', 0.3);
}
// Avarie, nuisibles : la nuit tombée, des rats filent entre les sacs ; un sac éventré laisse couler son grain, le tas
// grossit ; au matin le magasinier découvre les dégâts, un balai à la main.
function rat(g, x, y, t, dir = 1) { // 6 × 3, museau rose, longue queue
  x = Math.round(x); y = Math.round(y); const st = Math.floor(t * 12) % 2, f = dir > 0 ? 6 : -1, b = dir > 0 ? -4 : 6;
  R(g, x, y, 6, 3, '#5a5a5e'); R(g, x + 1, y - 1, 3, 1, '#6a6a6e'); R(g, x + f, y + 1, 1, 1, '#d8a0a8'); R(g, x + (dir > 0 ? 4 : 1), y, 1, 1, '#0e0e10'); // le corps, le museau, l'œil
  R(g, x + b, y + 2, 4, 1, '#c89098'); R(g, x + 1, y + 3, 1, 1 - st, '#3a3a3e'); R(g, x + 4, y + 3, 1, st, '#3a3a3e'); // la queue, les pattes
}
function whPests(g, t, o) {
  whInside(g); whCrates(g);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) if (!(r === 0 && c === 2)) sack(g, 80 + c * 14, 86 - r * 5, 0);
  R(g, 108, 86, 6, 4, '#a8905a'); R(g, 109, 88, 4, 2, '#3a3428'); // le sac éventré, rongé
  const pile = Math.min(9, 2 + t * 1.6); for (let i = 0; i < pile; i++) R(g, 112 + i * 0.8 - pile / 3, 90 - Math.floor(i / 3), 3 - (i % 2), 1, i % 2 ? '#e0c878' : '#c8b060'); // le grain qui coule
  for (let i = 0; i < 4; i++) { const p = (t * (0.35 + i * 0.07) + i * 0.27) % 1, dir = i % 2 ? 1 : -1; rat(g, dir > 0 ? -10 + p * 220 : 210 - p * 220, 90 + (i % 3) * 3, t + i, dir); } // les rats, au sol
  { const p = (t * 0.3) % 1; rat(g, 80 + p * 80, 68 + Math.round(Math.sin(p * PI * 6)), t, 1); } // un rat sur la pile de sacs
  const kx = Math.max(166, 214 - t * 24); person(g, kx, 79, '#8a6a44', { ...KEEPER, step: kx > 166 ? Math.floor(t * 6) % 2 : 0 }); line(g, kx - 1, 80, kx - 5, 88, '#8a6a3a'); R(g, kx - 8, 88, 5, 1, '#c8a848'); // le magasinier, son balai
  vignette(g, 'rgba(14,12,20,A)', 0.4);
}
// Dégâts, feu : à la tombée du jour, le toit flambe, une colonne de fumée noire, la lueur orange sur le quai ; les
// pompiers (camion rouge sans croix ni sigle, vestes marine à bandes argent) arrosent depuis le quai.
function whBlaze(g, t, o) {
  g.drawImage(bands('wh-dusk', ['#2a2438', '#4a3448', '#7a4a4a', '#a8644a'], 60), 0, 0);
  sea(g, t, { cols: ['#2a3448', '#26303f', '#222b38', '#1e2632'], crest: '#a8644a' }, 60, 60, 74); quay(g, 74);
  for (let k = 0; k < 4; k++) smoke(g, 70 + k * 20, 48, t + k * 0.3, { n: 18, color: ['#141416', '#222226', '#1a1a1e', '#2a2a2e'][k], alpha: 0.75, rise: 54, drift: 24, size: 7, seed: 5 + k, life: 4 });
  warehouse(g, 50, 96, 100, 40, o.color || '#c0392b', { roof: 0.6 });
  for (const [x, s] of [[66, 0], [92, 1], [118, 2], [138, 3]]) flame(g, x, 54, t, 5 - (s % 2), s); // les flammes qui sortent du toit
  glow(g, 100, 56, 80, '255,140,60', 0.32 + 0.06 * Math.sin(t * 9)); // la lueur
  R(g, 0, 96, W, 16, '#3a3638'); R(g, 0, 96, W, 1, '#5a4a48');
  const fx = Math.max(160, 214 - t * 30); // le camion de pompiers arrive, puis s'arrête
  R(g, fx, 85, 34, 10, '#b8322a'); R(g, fx, 85, 34, 1, '#e05a4a'); R(g, fx + 26, 81, 8, 6, '#b8322a'); R(g, fx + 28, 82, 5, 3, '#9ab8d0'); R(g, fx + 2, 83, 22, 1, '#d8dce0'); R(g, fx + 2, 81, 1, 2, '#d8dce0'); R(g, fx + 23, 81, 1, 2, '#d8dce0'); // la caisse, la cabine, l'échelle
  disc(g, fx + 6, 96, 2.5, '#0e0f10'); disc(g, fx + 28, 96, 2.5, '#0e0f10'); if (Math.floor(t * 4) % 2) R(g, fx + 29, 80, 3, 1, '#3a7bff');
  if (fx <= 160) for (let i = 0; i < 2; i++) { const px = 146 + i * 8; person(g, px, 89, '#1d2f55', { hat: '#b8322a', legs: '#1d2f55' }); R(g, px, 92, 3, 1, '#c8ccd0'); // les pompiers
    for (let j = 0; j < 16; j++) { const p = (t * 1.5 + j / 16) % 1; R(g, px - 2 - p * 50, 90 - Math.sin(p * PI) * 26 - p * 8 + i * 3, 2, 1, `rgba(200,220,240,${(0.85 - p * 0.5).toFixed(2)})`); } } // la lance
}
// ---------- Colis livré : d'autres façons de le remettre ----------
const CAPT = { body: '#1d2f55', hat: '#f4f4f4' };
function sitter(g, x, y, body, { hat = null, head = '#e8b98f', legs = '#2a2f38' } = {}) { // assis de profil, tourné à droite (3 × 6)
  R(g, x + 1, y, 1, 1, hat || head); if (hat) R(g, x, y, 3, 1, hat); R(g, x + 1, y + 1, 1, 1, head);
  R(g, x, y + 2, 3, 2, body); R(g, x + 1, y + 4, 3, 1, legs); R(g, x + 3, y + 5, 1, 1, legs);
}
// A — La terrasse : à midi, sur le port, le capitaine prend un café, le colis à ses pieds ; un homme à casquette s'assoit
// à la table voisine, pose son journal sur la table du capitaine, repart avec le colis ; dans le journal, une enveloppe.
function paidCafe(g, t, o) {
  g.drawImage(bands('sky-noon', ['#7ab6dc', '#94c4e2', '#b0d4ea', '#cce4f2'], 46), 0, 0);
  sea(g, t, DAY, 46, 46, 66);
  const sh = sceneShip(o); sh.draw(g, 196, 64); quay(g, 66);
  R(g, 0, 20, 70, 50, '#d8c8a8'); for (let y = 24; y < 66; y += 8) R(g, 0, y, 70, 1, '#c8b898'); R(g, 10, 36, 14, 30, '#3a2e24'); R(g, 34, 34, 22, 14, '#4a5a6a'); // la façade du café, la porte, la vitrine
  R(g, 0, 28, 84, 4, '#2f7a6a'); for (let x = 0; x < 84; x += 6) R(g, x, 32, 4, 2, '#2f7a6a'); // le store, uni (jamais à rayures)
  g.save(); g.scale(2, 2);
  const step = Math.floor(t * 5) % 2, arrive = clamp01(t / 1.4), leave = clamp01((t - 2.8) / 1.4);
  R(g, 0, 33, 66, 15, '#b8785a'); for (let x = 0; x < 66; x += 4) R(g, x, 33, 1, 15, '#a86a4e'); for (let y = 36; y < 48; y += 4) R(g, 0, y, 66, 1, '#a86a4e'); R(g, 0, 47, 66, 1, '#7a4a34'); R(g, 66, 33, 1, 15, '#7a4a34'); // la terrasse en tomettes, de la façade au quai
  for (const cx of [25, 43]) { R(g, cx, 44, 4, 1, '#8a5a2b'); R(g, cx, 41, 1, 3, '#6b4320'); R(g, cx, 45, 1, 2, '#3a2814'); R(g, cx + 3, 45, 1, 2, '#3a2814'); } // les chaises bistrot, dossier à gauche
  for (const tx of [30, 48]) { R(g, tx, 43, 6, 1, '#f4f1e6'); R(g, tx, 44, 6, 1, '#a8a49a'); R(g, tx + 2, 45, 1, 1, '#22252a'); R(g, tx + 1, 46, 3, 1, '#22252a'); } // les deux guéridons, pied en fonte
  sitter(g, 26, 40, CAPT.body, { hat: CAPT.hat }); R(g, 33, 42, 1, 1, '#f4f4f4'); // le capitaine, sa tasse
  const mx = leave > 0 ? 44 + leave * 50 : 94 - ease(arrive) * 50;
  const seated = arrive >= 1 && leave === 0;
  if (seated) sitter(g, 44, 40, '#6a6a5a', { hat: '#4a4a3e' }); else person(g, mx, 40, '#6a6a5a', { hat: '#4a4a3e', step });
  const swap = clamp01((t - 1.8) / 0.6);
  const paperX = 49 - ease(swap) * 18; R(g, paperX, 42, 5, 1, '#f4f1e6'); R(g, paperX + 1, 42, 3, 1, '#b8b8b0'); // le journal plié, glissé d'une table à l'autre
  if (leave > 0) parcel(g, mx + 2, 43); else if (swap < 0.6) parcel(g, 31, 44); else parcel(g, 47, 44); // le colis, sous la table, change de pied
  if (t > 3.4) { const k = clamp01((t - 3.4) / 0.4); envelope(g, 31, 41 - k * 2); if (Math.floor(t * 4) % 2) R(g, 33, 40 - k * 2, 1, 1, '#ffd34d'); } // l'enveloppe glissée dans le journal
  g.restore();
}
// B — La ruelle : la nuit, derrière les entrepôts (pas de lampadaire : une fenêtre allumée), un scooter arrive, phare
// allumé ; le capitaine tend le colis, le pilote casqué tend une enveloppe et repart, feu arrière rouge dans la nuit.
function paidScooter(g, t, o) {
  g.drawImage(bands('sky-night2', ['#081022', '#0f1b34', '#172747', '#1e3254'], 50), 0, 0);
  stars(g, t, 12, 30);
  const sh = sceneShip(o); sh.draw(g, 200, 54); // le navire, au-dessus des toits
  R(g, 0, 40, W, 50, '#2a2e38'); for (let x = 0; x < W; x += 30) R(g, x, 40, 1, 50, '#22262e'); R(g, 0, 40, W, 2, '#3a3e48'); // le mur des entrepôts
  R(g, 140, 52, 12, 10, '#e8c46a'); R(g, 145, 52, 1, 10, '#2a2e38'); R(g, 140, 57, 12, 1, '#2a2e38'); cone(g, 146, 62, 126, 112, 168, 112, '#e8c46a', 0.08); // une fenêtre allumée
  R(g, 0, 90, W, 22, '#1a1c22'); R(g, 0, 90, W, 1, '#2e3038');
  for (const [x, y] of [[18, 82], [28, 82], [22, 74]]) { R(g, x, y, 10, 8, '#5a4428'); R(g, x, y + 3, 10, 1, '#3e2e1a'); } // des caisses
  g.save(); g.scale(2, 2);
  const step = Math.floor(t * 5) % 2, inK = ease(clamp01(t / 1.5)), outK = clamp01((t - 3.0) / 1.2);
  person(g, 40, 38, CAPT.body, { hat: CAPT.hat });
  const sx = outK > 0 ? 46 + outK * outK * 70 : 110 - inK * 64; // le scooter
  R(g, sx, 42, 9, 2, '#5a2a2a'); R(g, sx + 1, 40, 4, 2, '#3a1a1a'); R(g, sx + 7, 37, 1, 5, '#2a2a2e'); disc(g, sx + 1.5, 44.5, 1.5, '#0a0a0c'); disc(g, sx + 7.5, 44.5, 1.5, '#0a0a0c'); // la caisse, la selle, la fourche, les roues
  person(g, sx + 2, 34, '#22262e', { hat: '#c8ccd0', head: '#c8ccd0', legs: '#22262e' }); // le pilote, casque
  if (outK === 0) R(g, sx - 1, 40, 1, 1, '#fff6c0'); // le phare, sans faisceau (deux faisceaux sur un colis, c'est la douane)
  else R(g, sx + 9, 40, 1, 1, '#ff3b2f'); // le feu arrière
  const sw = ease(clamp01((t - 1.8) / 0.6));
  if (t < 2.4) { parcel(g, 43 + sw * 3, 41); envelope(g, 47 - sw * 3 + (sx - 46), 39); } else { if (outK === 0) parcel(g, sx + 1, 38); envelope(g, 42, 41); if (Math.floor(t * 4) % 2) R(g, 44, 40, 1, 1, '#ffd34d'); }
  g.restore();
  vignette(g, 'rgba(10,14,30,A)', 0.3);
}
// C — Le taxi : au petit matin, sur le quai devant le navire, un taxi (vert, enseigne blanche) se range ; la vitre
// arrière descend, une main prend le colis et tend une enveloppe ; le taxi repart.
function paidTaxi(g, t, o) {
  g.drawImage(bands('sky-morning', ['#8ab0c8', '#a4c2d4', '#c0d4de', '#d8e2e4'], 50), 0, 0); // petit matin gris-bleu (le crépuscule violet, c'est la fouille)
  sea(g, t, { cols: ['#5a7a8a', '#527080', '#4a6676', '#425c6c'], crest: '#d8e2e4' }, 50, 50, 78);
  const sh = sceneShip(o); sh.draw(g, 150, 75); quay(g, 78);
  gangway(g, Math.round(150 - sh.len * 0.16 + 0), Math.round(75 + sh.rim(0.84)), 78);
  g.save(); g.scale(2, 2);
  const inK = ease(clamp01(t / 1.4)), outK = clamp01((t - 3.2) / 1.2);
  person(g, 54, 40, CAPT.body, { hat: CAPT.hat }); // le capitaine, au bord du quai
  const tx = outK > 0 ? 30 - outK * outK * 60 : -30 + inK * 60; // le taxi, de gauche, s'arrête devant lui
  R(g, tx, 42, 22, 4, '#2f6a4a'); R(g, tx + 4, 38, 13, 4, '#2f6a4a'); R(g, tx + 5, 39, 5, 2, '#1c2430'); R(g, tx + 11, 39, 5, 2, '#1c2430'); R(g, tx + 8, 36, 5, 2, '#f4f1e6'); R(g, tx, 44, 22, 1, '#1a3a2a'); // carrosserie, vitres, enseigne
  disc(g, tx + 5, 46, 1.6, '#0a0a0c'); disc(g, tx + 17, 46, 1.6, '#0a0a0c'); R(g, tx + 21, 42, 1, 1, '#fff6c0'); R(g, tx, 42, 1, 1, '#ff3b2f');
  const win = clamp01((t - 1.4) / 0.4), sw = ease(clamp01((t - 1.9) / 0.7));
  if (outK === 0 && win > 0) R(g, tx + 11, 39, 5, Math.round(win * 2), '#0e1018'); // la vitre arrière descend
  if (t < 2.6) { parcel(g, 53 - sw * 13, 43 - sw * 2); if (sw > 0) { R(g, tx + 14, 41, 2, 1, '#c99a74'); envelope(g, tx + 13 + sw * 10, 41); } } // la main dans la vitre
  else { envelope(g, 51, 43); if (Math.floor(t * 4) % 2) R(g, 53, 42, 1, 1, '#ffd34d'); }
  g.restore();
}
// Le quai de nuit (la première version) : le capitaine descend la passerelle, l'acheteur en long manteau sort de la nuit,
// le colis passe par-dessus, la mallette par-dessous.
function paidQuay(g, t, o) {
  g.drawImage(bands('sky-night2', ['#081022', '#0f1b34', '#172747', '#1e3254'], 50), 0, 0);
  stars(g, t);
  g.fillStyle = '#f6efc8'; g.beginPath(); g.arc(166, 16, 7, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#16233f'; g.beginPath(); g.arc(169, 14, 6, 0, Math.PI * 2); g.fill();
  sea(g, t, NIGHT, 50, 50, 84);
  const sh = sceneShip(o);
  sh.draw(g, 52, 81);
  quay(g, 84);
  gangway(g, Math.round(52 + sh.x(0.84)), Math.round(81 + sh.rim(0.84)), 84);
  R(g, 100, 58, 1, 26, '#3c434c'); R(g, 98, 55, 5, 4, '#ffcf6b');
  cone(g, 100, 58, 74, 100, 128, 100, '#ffcf6b', 0.2 + 0.04 * Math.sin(t * 9));
  // Personnages en gros plan : 2 pixels pour 1.
  g.save(); g.scale(2, 2);
  const step = Math.floor(t * 5) % 2;
  const inP = ease(t / 2), out = clamp01((t - 3.3) / 1.4);
  const cx = 25 + inP * 19; // le capitaine, descendu du navire
  const bx = out > 0 ? 54 + out * 52 : 105 - inP * 51; // l'acheteur, venu de la nuit
  const swap = clamp01((t - 2.3) / 0.8), sw = ease(swap);
  const suitcase = (x, y, open = 0) => {
    if (open > 0) R(g, x, y - 1 - Math.round(open), 5, 1 + Math.round(open), '#45454d'); // couvercle relevé
    else R(g, x + 2, y - 1, 2, 1, '#9aa1a8'); // poignée
    R(g, x, y, 5, 3, '#2b2b30'); R(g, x, y, 5, 1, '#45454d'); R(g, x + 2, y + 1, 1, 1, '#d9b85a');
    if (open > 0) { R(g, x + 1, y, 3, 1, '#4fa35f'); R(g, x + 1, y, 1, 1, '#e8f5d0'); }
  };
  person(g, cx, 43, '#1d2f55', { hat: '#f4f4f4', step: inP < 1 ? step : 0 });
  if (out < 1) { person(g, bx, 43, '#2b2b30', { hat: '#111111', step: inP < 1 || out > 0 ? step : 0 }); R(g, bx, 48, 3, 1, '#2b2b30'); } // long manteau
  // L'échange : le colis passe par-dessus, la mallette par-dessous.
  const px = swap > 0 ? 46 + sw * 7 : cx + 2, py = 46 - Math.sin(sw * Math.PI) * 3;
  const mx = swap > 0 ? 52 - sw * 7 : bx - 4, my = 46 + Math.sin(sw * Math.PI) * 1.5;
  if (swap < 1) { parcel(g, px, py); suitcase(mx, my); }
  else {
    if (out < 1) parcel(g, bx + 3, 46);
    const op = clamp01((t - 3.6) / 0.4);
    suitcase(cx + 3, 46, op);
  }
  g.restore();
  // Les billets brillent dans la mallette entrouverte.
  if (t > 4) for (let i = 0; i < 6; i++) { const k = (t * 0.9 + i / 6) % 1; const x = 96 + Math.sin(i * 2.1) * 6 * k, y = 88 - k * 12; R(g, x, y, 1, 1, i % 2 ? '#ffd34d' : '#e8f5d0'); }
  vignette(g, 'rgba(40,120,60,A)', 0.18);
}
// Bulle de pensée du capitaine (24 × 18, pointe vers sa tête en bas à gauche) : un petit colis et un « ? » ; p : apparition.
function parcelBubble(g, x, y, p) {
  if (p < 1) { R(g, x + 6, y + 14, 3, 3, '#f4f1e6'); return; }
  R(g, x + 1, y, 22, 14, '#f4f1e6'); R(g, x, y + 1, 24, 12, '#f4f1e6'); // la bulle, coins arrondis
  R(g, x + 1, y + 14, 1, 1, '#f4f1e6'); R(g, x + 5, y + 14, 4, 2, '#f4f1e6'); R(g, x + 5, y + 16, 2, 2, '#f4f1e6'); // la pointe
  R(g, x + 4, y + 3, 10, 8, '#c89a5a'); R(g, x + 4, y + 5, 10, 1, '#e8dcc0'); R(g, x + 8, y + 3, 2, 8, '#e8dcc0'); // le colis, scotché
  R(g, x + 4, y + 10, 10, 1, '#9a6f3a');
  const q = '#2a2f38'; // et un point d'interrogation (choix du propriétaire)
  R(g, x + 17, y + 2, 3, 1, q); R(g, x + 16, y + 3, 1, 1, q); R(g, x + 20, y + 3, 1, 2, q); R(g, x + 19, y + 5, 1, 1, q);
  R(g, x + 18, y + 6, 1, 2, q); R(g, x + 18, y + 9, 1, 2, q);
}
// Gros camion vu de profil, tourné vers la gauche, roues sur la rangée y : cabine (40 de haut, deux fois un homme du gros
// plan) et remorque-conteneur qui file hors champ à droite.
function bigTruck(g, fx, y, t) {
  fx = Math.round(fx);
  const CAB = '#c7c1b2', CAB_D = '#9c9687', CAB_L = '#e4dfd2';
  cone(g, fx, y - 15, fx - 100, y - 36, fx - 100, y + 22, '#fff6c0', 0.18);
  R(g, fx + 36, y - 58, W, 48, '#8a4326'); R(g, fx + 36, y - 58, W, 2, '#b8653a'); // le conteneur
  for (let x = fx + 39; x < W; x += 4) R(g, x, y - 55, 1, 43, '#62301b');
  R(g, fx + 30, y - 11, W, 5, '#15181c'); // le châssis
  R(g, fx + 2, y - 52, 32, 43, CAB); R(g, fx, y - 48, 2, 39, CAB); R(g, fx + 2, y - 53, 30, 1, CAB_L); // la cabine
  R(g, fx + 2, y - 22, 32, 1, CAB_D); R(g, fx + 30, y - 52, 4, 43, CAB_D); // ombres
  R(g, fx + 3, y - 48, 16, 13, '#2a3344'); R(g, fx + 4, y - 47, 3, 7, '#56657a'); // le pare-brise
  R(g, fx + 22, y - 46, 1, 30, CAB_D); R(g, fx + 24, y - 42, 6, 9, '#2a3344'); // la portière et sa vitre
  R(g, fx - 3, y - 48, 2, 10, '#15181c'); // le rétroviseur
  for (let i = 0; i < 5; i++) R(g, fx, y - 32 + i * 3, 4, 1, '#3c434c'); // la calandre
  R(g, fx, y - 17, 4, 3, '#fff6c0'); R(g, fx - 1, y - 12, 35, 3, '#15181c'); // phare, pare-chocs
  R(g, fx + 24, y - 11, 6, 2, '#4a5058'); // le marchepied
  for (const wx of [fx + 11, fx + 66, fx + 81]) { disc(g, wx, y - 4, 7, '#0b0b0d'); disc(g, wx, y - 4, 2, '#5b6068'); }
  if (Math.floor(t * 3) % 2) { R(g, fx + 3, y - 55, 3, 1, '#ffb347'); R(g, fx + 27, y - 55, 3, 1, '#ffb347'); } // feux de gabarit
}
// Gros plan : le pont au soleil couchant, la vedette minuscule à l'horizon, l'équipage au bastingage.
function searchedDeck(g, t) {
  g.drawImage(bands('sky-dusk-deck', ['#43284a', '#73384f', '#a9504a', '#d3834f', '#e7a25c'], 62), 0, 0);
  disc(g, 160, 60, 9, '#f6c46a');
  sea(g, t, DUSK.sea, 60, 60, 92);
  const vx = 120 + (t - CUT) * 6, blue = Math.floor(t * 3.3) % 2 === 0;
  if (vx < W) { R(g, vx, 60, 7, 1, '#e8ecef'); R(g, vx + 2, 59, 3, 1, '#f4f6f8'); R(g, vx + 3, 58, 1, 1, blue ? '#3a7bff' : '#ff3b3b'); }
  gulls(g, t - CUT, 2, [70, 34], 1);
  // Le pont et le bastingage blanc.
  R(g, 0, 92, W, 20, '#5f6c66'); R(g, 0, 92, W, 1, '#7e8b84');
  for (let x = 0; x < W; x += 16) R(g, x, 93, 1, 19, '#52605a');
  R(g, 0, 74, W, 2, '#eeeae0'); R(g, 0, 76, W, 1, '#a9a596'); R(g, 0, 83, W, 1, '#d8d4c8');
  for (let x = 44; x < W; x += 14) { R(g, x, 74, 2, 18, '#e2ddd0'); R(g, x + 2, 76, 1, 16, '#a9a596'); }
  // La cloison de la passerelle : fenêtres, porte et hublot, bouée, armoire à incendie (le colis y est caché).
  R(g, 0, 30, 42, 62, '#e9e6dc'); R(g, 40, 30, 2, 62, '#bdb8a8'); R(g, 0, 30, 42, 2, '#f7f4ec');
  R(g, 0, 36, 40, 6, '#2a3240'); for (let x = 2; x < 40; x += 10) R(g, x, 37, 8, 4, '#f3c46a');
  R(g, 6, 52, 14, 40, '#cfcabb'); R(g, 7, 53, 12, 38, '#d9d4c5'); disc(g, 13, 60, 3, '#3b4656'); disc(g, 13, 60, 2, '#6d8aa8');
  disc(g, 31, 58, 6, '#e4572e'); disc(g, 31, 58, 3, '#e9e6dc');
  R(g, 25, 57, 2, 2, '#f4f4f4'); R(g, 35, 57, 2, 2, '#f4f4f4'); R(g, 30, 52, 2, 2, '#f4f4f4'); R(g, 30, 62, 2, 2, '#f4f4f4');
  const lx = 26, ly = 68, open = t > 5 && t < 6.9 ? Math.min(1, (t - 5) / 0.3, (6.9 - t) / 0.3) : 0;
  R(g, lx, ly, 12, 14, '#b8322a'); R(g, lx, ly, 12, 1, '#d65a4c'); R(g, lx + 11, ly, 1, 14, '#8e2620');
  if (open > 0) {
    R(g, lx + 1, ly + 1, 10, 12, '#3a1512');
    parcel(g, lx + 3, ly + 8);
    R(g, lx + 1 - Math.round(open * 3), ly + 1, Math.max(2, Math.round(10 * (1 - open * 0.8))), 12, '#d65a4c'); // la porte s'ouvre
    if (open >= 1) glint(g, lx + 8, ly + 7, t);
  } else R(g, lx + 9, ly + 6, 1, 2, '#f3c46a');
  // L'équipage, trois fois plus grand : figé, le capitaine souffle, puis tous éclatent de rire.
  const K = 3, fy = 24, burst = t > 3.4, beat = Math.floor(t * 7), heads = [];
  const onLaugh = (hx, hy) => heads.push([hx * K + K / 2, hy * K + K / 2]);
  const [capt, s1, s2] = SEARCH_CREW;
  g.save(); g.scale(K, K);
  const cMode = t < 2.9 ? 'still' : t < 3.4 ? 'wipe' : t > 4.8 && t < 7 ? 'reach' : 'laugh';
  laugher(g, 16, fy, capt.body, { hat: capt.hat, mode: cMode, k: (beat + 1) % 2, dir: cMode === 'reach' ? -1 : 1, onLaugh });
  if (t > 3 && t < 3.5) { const d = (t - 3) / 0.5; R(g, 19 + d * 3, fy - d * 2 + d * d * 4, 1, 1, '#bfe3ff'); } // la goutte de sueur
  const capUp = burst && flyingCap(g, 25, fy - 1, ((t - 3.6) % 3.2) / 1.1, s1.hat, 9);
  laugher(g, 25, fy, s1.body, { hat: s1.hat, mode: burst ? 'cheer' : 'still', k: beat % 2, bare: capUp, onLaugh });
  laugher(g, 33, fy, s2.body, { hat: s2.hat, mode: !burst ? 'still' : Math.floor((t - 3.4) / 1.6) % 2 ? 'bent' : 'laugh', k: (beat + 1) % 2, dir: -1, onLaugh });
  g.restore();
  for (const [hx, hy] of heads) laughStrokes(g, hx, hy, 6);
}

export const SCENES = {
  // Le Titanic (œuf de nom, ui/titanicscene.js) : votre navire baptisé Titanic heurte un iceberg et sombre par l'avant, une
  // nuit calme ; les canots s'éloignent. Note 'sunk' avec titanic (data/eggs.js), sinon la scène « sunk ».
  titanic: { title: 'Iceberg droit devant', mood: 'bad', loop: [10.4, 11.4], draw(g, t, o) { paintTitanic(g, t, o); } },
  // Naufrage : tempête de nuit, le navire s'incline et sombre, l'hélicoptère hélitreuille l'équipage.
  sunk: {
    title: 'Naufrage !', mood: 'bad', loop: [5.6, 7.6],
    draw(g, t, o) {
      const flash = t > 0.8 && (t % 3.7) < 0.12;
      g.drawImage(bands('sky-storm', flash ? ['#4a5d86', '#5b6f99', '#6c80aa'] : ['#05080f', '#0b1222', '#121c33', '#1a2945'], 58), 0, 0);
      if (flash) { g.strokeStyle = '#fffbe6'; g.lineWidth = 1; g.beginPath(); g.moveTo(150, 0); g.lineTo(144, 18); g.lineTo(152, 22); g.lineTo(146, 44); g.stroke(); }
      sea(g, t, STORM, 58, 58, H, 2);
      // Le navire sombre par la poupe, l'étrave se dresse (moins haut pour un grand navire).
      const p = clamp01((t - 1) / 4.8), sh = sceneShip(o);
      const bx = bowAt(sh, 112), wy = 76 + 22 * Math.pow(p, 1.7);
      const slope = -Math.atan(Math.min(0.45, 30 / sh.len) * ease(p * 1.6));
      sh.draw(g, bx, wy, { slope });
      sea(g, t, STORM, 58, 77, H, 2); // l'eau recouvre ce qui a sombré
      const mx = Math.max(56, bx - sh.len * 0.55);
      if (p > 0.55) for (let i = 0; i < 6; i++) { const k = (t * 0.9 + i * 0.37) % 1; R(g, mx - 7 + (hash(i, 9) % 14), 77 - k * 10, 1, 1, 'rgba(180,210,240,0.8)'); }
      // Radeau de survie et hélicoptère.
      R(g, 34, 79, 12, 3, '#f07c1f'); R(g, 35, 78, 10, 1, '#f5a04f'); person(g, 36, 72, '#f07c1f'); person(g, 41, 72, '#f07c1f');
      const hx = 30 + Math.sin(t * 1.3) * 2, hy = 20;
      cone(g, hx + 6, hy + 6, 22, 82, 52, 82, '#fff4c2', 0.13);
      const k = (t % 3) / 3, ry = 70 - k * 44;
      R(g, hx + 6, hy + 7, 1, Math.max(1, ry - hy - 7), '#d8d8d8'); person(g, hx + 5, ry, '#f07c1f');
      heli(g, hx, hy, t);
      for (let i = 0; i < 70; i++) { const x = (hash(i, 4) % (W + 40) + t * 70) % (W + 40) - 20, y = (hash(i, 5) % H + t * 150) % H; R(g, x, y, 1, 1, 'rgba(160,190,230,0.55)'); R(g, x - 1, y + 1, 1, 1, 'rgba(160,190,230,0.4)'); }
      vignette(g, 'rgba(0,0,0,A)', 0.5);
    },
  },
  // Pirates : les skiffs abordent, les pirates montent à bord et hissent leur drapeau.
  hijack: {
    title: 'Navire détourné par des pirates', mood: 'bad', loop: [4.4, 6.4],
    draw(g, t, o) {
      g.drawImage(bands('sky-haze', ['#f0d9a4', '#e6c58f', '#cdb894', '#a4b8b9', '#8aaeb8'], 58), 0, 0);
      sea(g, t, DAY, 58);
      const bob = Math.round(Math.sin(t * 2) * 0.8), sh = sceneShip(o);
      const bx = bowAt(sh, 112, 194), wy = 77 + bob;
      sh.draw(g, bx, wy);
      // L'échelle se dresse contre la coque, au tiers arrière ; les skiffs s'arrêtent dessous.
      const ladderX = Math.round(bx + sh.x(0.3)), deckY = Math.round(wy + sh.rim(0.3));
      const p = ease(t / 2), sx = -24 + p * (ladderX - 20 + 24);
      skiff(g, sx, 80, 1, 3, t); skiff(g, sx - 14, 86, 1, 2, t);
      if (p < 1) { wake(g, sx, 82, 1, t); wake(g, sx - 14, 88, 1, t); }
      const lp = clamp01((t - 2) / 0.6);
      if (lp > 0) { const top = 79 - lp * (79 - deckY); R(g, ladderX, top, 1, 79 - top, '#8a6a3a'); R(g, ladderX + 3, top, 1, 79 - top, '#8a6a3a'); for (let y = top; y < 79; y += 3) R(g, ladderX, y, 4, 1, '#8a6a3a'); }
      for (let i = 0; i < 3; i++) {
        const c = clamp01((t - 2.5 - i * 0.45) / 0.9);
        if (c <= 0) continue;
        const x = ladderX + (c >= 1 ? 4 + i * 6 + Math.min(10, (t - 3.4 - i * 0.45) * 8) : 0);
        const y = c < 1 ? 74 - c * (74 - (deckY - 7)) : stand(deckUnder(sh, bx, wy, x + 1));
        person(g, x, y, i % 2 ? '#3a3a3a' : '#5a4a3a', { hat: i === 1 ? '#7a1f22' : null, step: Math.floor(t * 6) % 2 });
      }
      // Leur drapeau monte au mât de l'avant.
      const fp = clamp01((t - 3.9) / 0.7);
      if (fp > 0) {
        const fx = Math.round(bx + sh.x(0.9)), base = deckUnder(sh, bx, wy, fx), fy = base - 4 - Math.round(fp * 8);
        R(g, fx, base - 13, 1, 13, '#6d747c'); R(g, fx + 1, fy, 6, 4, '#111'); R(g, fx + 3, fy + 1, 2, 2, '#eee'); if (Math.floor(t * 4) % 2) R(g, fx + 7, fy + 1, 1, 2, '#111');
      }
      vignette(g, 'rgba(150,20,20,A)', 0.25 + 0.15 * clamp01((t - 3.5) / 1) * (0.7 + 0.3 * Math.sin(t * 4)));
    },
  },
  // Attaque repoussée : lances à eau, échelles qui tombent, skiffs qui s'enfuient.
  repelled: {
    title: 'Attaque repoussée', mood: 'good', loop: [5, 7],
    draw(g, t, o) {
      g.drawImage(bands('sky-day', ['#9fd0e8', '#b3dbee', '#cbe6f2', '#e2f0f5'], 58), 0, 0);
      sea(g, t, DAY, 58);
      const bob = Math.round(Math.sin(t * 2) * 0.8), sh = sceneShip(o);
      const bx = bowAt(sh, 112, 194), wy = 77 + bob;
      sh.draw(g, bx, wy);
      for (let x = Math.round(bx + sh.x(0.15)); x < bx + sh.x(0.95); x += 2) R(g, x, Math.round(wy + sh.rim(sh.fr(x - bx))) - 2 + (x % 4 ? 0 : -1), 1, 1, '#9aa1a8'); // barbelés
      const ladderX = Math.round(bx + sh.x(0.3)), deckY = Math.round(wy + sh.rim(0.3));
      const flee = clamp01((t - 3.3) / 2), stop = ladderX - 20;
      const p = ease(t / 2), sx = flee > 0 ? stop - ease(flee) * (stop + 50) : -24 + p * (stop + 24);
      const dir = flee > 0 ? -1 : 1;
      skiff(g, sx, 80, dir, 3, t); skiff(g, sx - 14 * dir, 86, dir, 2, t);
      if (p < 1 || flee > 0) { wake(g, sx + (dir < 0 ? 16 : 0), 82, dir, t, flee > 0 ? 20 : 14); }
      const lp = clamp01((t - 2) / 0.4), fall = clamp01((t - 2.9) / 0.4);
      if (lp > 0 && fall < 1) { // l'échelle, repoussée, bascule en arrière
        g.save(); g.translate(ladderX + 1, 79); g.rotate(-fall * 1.2);
        const len = lp * (79 - deckY); R(g, 0, -len, 1, len, '#8a6a3a'); R(g, 3, -len, 1, len, '#8a6a3a');
        for (let y = -len; y < 0; y += 3) R(g, 0, y, 4, 1, '#8a6a3a');
        g.restore();
      }
      if (t > 2.2 && t < 3.6) { // l'équipage braque les lances à incendie sur l'échelle
        const hx = Math.round(bx + sh.x(0.5)), hy = stand(deckUnder(sh, bx, wy, hx + 1));
        for (let i = 0; i < 26; i++) {
          const k = ((t * 2.2 + i / 26) % 1), x = hx - k * (hx - ladderX - 2), y = hy + 3 - Math.sin(k * Math.PI) * 9 + k * (79 - hy - 6);
          R(g, x, y, 1 + (i % 2), 1, i % 3 ? '#e8f6ff' : '#9fd3f2');
        }
        person(g, hx, hy, '#ff8c1a', { hat: '#ffffff' });
      }
      if (t > 3.6) gulls(g, t - 3.6, 3, [150, 30], 1);
    },
  },
  // Pillage : le skiff accoste, l'équipage court s'enfermer dans la citadelle, les pirates
  // montent à l'échelle, puis descendent les caisses dans leur skiff.
  looted: {
    title: 'Navire pillé, équipage à l\'abri', mood: 'bad', loop: [6.2, 9.4],
    draw(g, t, o) {
      g.drawImage(bands('sky-haze', ['#f0d9a4', '#e6c58f', '#cdb894', '#a4b8b9', '#8aaeb8'], 58), 0, 0);
      sea(g, t, DAY, 58);
      const sh = sceneShip(o), bx = bowAt(sh, 112, 194), wy = 77;
      sh.draw(g, bx, wy);
      const step = Math.floor(t * 6) % 2;
      const floor = (x) => stand(deckUnder(sh, bx, wy, x + 1));
      const br = sh.bridge, hideX = Math.round(bx + (br ? (br.x1 + br.x2) / 2 : sh.x(0.1))); // la citadelle, sous la passerelle
      // Un marin court se réfugier dans la passerelle ; le cadenas s'allume.
      const run = clamp01((t - 0.4) / 1.1), from = Math.round(bx + sh.x(0.8));
      if (run < 1) { const x = from - run * (from - hideX); person(g, x, floor(x), '#ff8c1a', { hat: '#ffffff', step }); }
      if (t > 1.5) { const py = Math.round(wy + (br ? br.top : sh.top)) - 11; if (Math.floor(t * 2) % 2) padlock(g, hideX - 3, py); R(g, hideX - 2, py + 9, 4, 1, '#ffd34d'); }
      // Le skiff arrive le long de la coque, sous l'échelle.
      const ladderX = Math.round(bx + sh.x(0.45)), rim = Math.round(wy + sh.rim(0.45)), stop = ladderX - 14;
      const p = ease(t / 2.2), sx = -24 + p * (stop + 24);
      const onBoard = (i) => clamp01((t - 2.6 - i * 0.6) / 0.9); // 0 : dans le skiff, 1 : sur le pont
      const left = 3 - (onBoard(0) > 0 ? 1 : 0) - (onBoard(1) > 0 ? 1 : 0);
      skiff(g, sx, 80, 1, left, t);
      if (p < 1) wake(g, sx, 82, 1, t);
      const top = 79 - clamp01((t - 2.2) / 0.5) * (79 - rim);
      if (t > 2.2) { R(g, ladderX, top, 1, 79 - top, '#8a6a3a'); R(g, ladderX + 3, top, 1, 79 - top, '#8a6a3a'); for (let y = top; y < 79; y += 3) R(g, ladderX, y, 4, 1, '#8a6a3a'); }
      // Deux pirates grimpent, puis gagnent la cargaison (le chef à la proue, le porteur plus loin).
      const T0 = 4.6, cargoX = Math.round(bx + sh.x(0.72)), bossX = Math.round(bx + sh.x(0.9));
      for (let i = 0; i < 2 && t < T0; i++) {
        const c = onBoard(i);
        if (c <= 0) continue;
        const walk = clamp01((t - 3.5 - i * 0.6) / (0.8 - i * 0.3)), to = i ? cargoX : bossX;
        const x = c < 1 ? ladderX : ladderX + walk * (to - ladderX), y = c < 1 ? 73 - c * (80 - floor(ladderX)) : floor(x);
        person(g, x, y, i ? '#3a3a3a' : '#5a4a3a', { hat: i ? null : '#7a1f22', step });
      }
      // Pillage : une caisse toutes les 1,6 s, descendue à la corde dans le skiff.
      if (t >= T0) {
        const n = Math.floor((t - T0) / 1.6), k = ((t - T0) % 1.6) / 1.6, sk = stop + 6;
        if (n > 0 || k > 0.75) crate(g, sk, 74); // déjà dans le skiff
        const edge = ladderX - 2, fy = floor(edge);
        if (k < 0.4) { // le pirate apporte la caisse jusqu'au bord
          const x = cargoX - (k / 0.4) * (cargoX - edge);
          crate(g, x - 2, floor(x) - 6); person(g, x, floor(x), '#3a3a3a', { step });
        } else {
          const d = (k - 0.4) / 0.35, y = fy + clamp01(d) * (68 - fy), x = edge - 2 - clamp01(d) * (edge - 2 - sk);
          if (d <= 1) { R(g, x + 3, fy + 1, 1, Math.max(1, y - fy - 1), '#d8cfb8'); crate(g, x, y); } // la corde
          else if (k < 0.9) crate(g, sk, 68); // posée sur la pile
          person(g, edge, fy, '#3a3a3a');
        }
        person(g, bossX, floor(bossX), '#5a4a3a', { hat: '#7a1f22' }); // le chef fait le guet à la proue
      }
      vignette(g, 'rgba(120,60,10,A)', 0.25);
    },
  },
  // Douane : nuit sur le quai, lampes torches, la caisse s'ouvre, le sceau tombe.
  customs: {
    title: 'La douane a trouvé le colis', mood: 'bad', loop: [4, 6],
    draw(g, t, o) {
      g.drawImage(bands('sky-night', ['#070c1a', '#0d1630', '#142142', '#1b2c52'], 50), 0, 0);
      stars(g, t);
      for (let i = 0; i < 9; i++) R(g, 92 + i * 12, 38 - (i % 3) * 5, 11, 12 + (i % 3) * 5, ['#3a2f45', '#2f3b4a', '#4a3434'][i % 3]);
      R(g, 176, 14, 2, 36, '#2b3442'); R(g, 160, 14, 30, 2, '#2b3442');
      sea(g, t, NIGHT, 50, 50, 84);
      sceneShip(o).draw(g, 52, 81); // à quai, l'étrave vers la scène (un grand navire déborde à gauche)
      quay(g, 84);
      R(g, 156, 52, 1, 32, '#3c434c'); R(g, 153, 50, 7, 3, '#ffe9a6');
      cone(g, 156, 52, 136, 84, 178, 84, '#ffe9a6', 0.16);
      const open = clamp01((t - 2.4) / 0.4);
      crate(g, 118, 86, open);
      if (open > 0 && Math.floor(t * 6) % 2) R(g, 121, 82, 1, 1, '#ffffff');
      const aim = open > 0 ? 0 : Math.sin(t * 2.2) * 0.3;
      cone(g, 106, 86, 118 - 6 + aim * 20, 84, 124 + aim * 20, 92, '#fff6c8', 0.28);
      cone(g, 140, 86, 128 + aim * 20, 84, 132 + aim * 20, 93, '#fff6c8', 0.28);
      person(g, 102, 83, '#1f3d6b', { hat: '#14294a' }); person(g, 140, 83, '#1f3d6b', { hat: '#14294a' });
      const sp = clamp01((t - 3.1) / 0.8);
      const shake = sp > 0 && sp < 0.25 ? Math.round(Math.sin(t * 80) * 1.5) : 0;
      if (shake) g.translate(shake, 0);
      seal(g, 100, 34, sp);
      if (shake) g.translate(-shake, 0);
    },
  },
  // Garde-côtes : vedette aux gyrophares, projecteur, colis trouvé.
  patrol: {
    title: 'Colis saisi par les garde-côtes', mood: 'bad', loop: [3.8, 5.8],
    draw(g, t, o) {
      g.drawImage(bands('sky-dusk', ['#241a36', '#43284a', '#73384f', '#a9504a', '#d3834f'], 58), 0, 0);
      sea(g, t, { cols: ['#3a3552', '#2f2c47', '#26243c', '#1d1c31'], crest: '#8a7aa3' }, 58);
      const sh = sceneShip(o), bx = Math.min(118, Math.round(26 + sh.len)), wy = 77;
      sh.draw(g, bx, wy);
      const ox = Math.round(bx + sh.x(0.78)), oy = stand(deckUnder(sh, bx, wy, ox + 1)); // le douanier, sur le pont avant
      const p = ease(t / 1.8), px = 210 - p * 72;
      if (t > 1.2) cone(g, px + 9, 74, ox - 6, oy + 3, ox + 2, oy + 19, '#fffbe0', 0.22);
      patrolBoat(g, px, 80, t);
      if (p < 1) wake(g, px + 30, 82, -1, t);
      if (t > 2) { person(g, ox, oy, '#24324a', { hat: '#1a2436' }); crate(g, ox + 6, oy + 1, clamp01((t - 2.4) / 0.4)); }
      seal(g, 100, 32, clamp01((t - 3) / 0.8));
    },
  },
  // Fouille sans résultat : la vedette repart bredouille, gros plan sur l'équipage qui rit, le colis fait un clin d'œil.
  searched: {
    title: 'Fouillé, rien trouvé !', mood: 'good', loop: [4.4, 7.6],
    draw(g, t, o) {
      if (t < CUT) {
        g.drawImage(bands('sky-dusk', DUSK.sky, 58), 0, 0);
        sea(g, t, DUSK.sea, 58);
        const sh = sceneShip(o), bx = Math.min(118, Math.round(26 + sh.len)), wy = 77;
        sh.draw(g, bx, wy);
        const p = clamp01(t / 2.3), px = Math.round(bx + sh.x(0.88)) - 14 + p * p * 120;
        patrolBoat(g, px, 81, t); wake(g, px, 83, 1, t, 10 + Math.round(p * 10));
        const c0 = Math.round(bx + Math.max(sh.x(0.3), (sh.bridge ? sh.bridge.x2 : sh.x(0.15)) + 3));
        SEARCH_CREW.forEach((c, i) => person(g, c0 + i * 6, stand(deckUnder(sh, bx, wy, c0 + i * 6 + 1)), c.body, { hat: c.hat }));
      } else searchedDeck(g, t);
      // Volets mécaniques : ils se ferment sur le plan large et s'ouvrent sur le gros plan.
      const v = t < CUT ? clamp01((t - CUT + 0.2) / 0.2) : clamp01((CUT + 0.25 - t) / 0.25);
      if (v > 0) {
        const hh = Math.round(ease(v) * H / 2);
        R(g, 0, 0, W, hh, '#1d1724'); R(g, 0, H - hh, W, hh, '#1d1724');
        R(g, 0, hh - 1, W, 1, '#8a7aa3'); R(g, 0, H - hh, W, 1, '#8a7aa3');
      }
      vignette(g, 'rgba(40,120,60,A)', 0.2 * clamp01((t - 3.4) / 0.8));
    },
  },
  // Colis livré : la nuit, sous la lanterne du quai, le capitaine remet le colis à l'acheteur
  // contre une mallette ; il l'entrouvre : les billets y sont.
  // Le conseil maritime (ui/councilscene.js, pixel art fin) : variant = { view: 'hemicycle' | 'table', vote: couleur des
  // cartons levés, logo : l'emblème du joueur sur son fauteuil }. Pas de boucle : l'heure tourne sans saut (routes, navires, regards), les cartons restent levés.
  // grand : fenêtre plus large, pour que l'assemblée se lise (choix du propriétaire : « l'écran qu'on attend »).
  council: { title: 'Conseil maritime', mood: 'info', res: 3, crisp: true, grand: true,
    draw(g, t, o) { const v = o.variant || {}; paintCouncil(g, t, { view: v.view, vote: v.vote, logo: v.logo, color: o.color }); } },
  warehouse: {
    title: 'Votre entrepôt', mood: 'info', loop: [4, 6],
    // variant : built, theft, water, fire, pests (marchandises abîmées), storm, blaze (bâtiment endommagé).
    draw(g, t, o) { ({ built: whBuilt, theft: whTheft, water: whWater, fire: whFire, pests: whPests, storm: whStorm, blaze: whBlaze }[o.variant] || whBuilt)(g, t, o); },
  },
  darknews: {
    title: 'Dans les nouvelles', mood: 'bad', loop: [1.4, 7.4], res: 3, crisp: true,
    // variant : la clé des suites (armes, drogue, migrants, contrefacons, cigarettes, dechets), ou { key, office } (office : officeShot du bureau du joueur).
    draw(g, t, o) { const v = typeof o.variant === 'object' && o.variant ? o.variant : { key: o.variant }; ({ armes: newsArms, drogue: newsDrugs, migrants: newsMigrants, contrefacons: newsFakes, cigarettes: newsSmokes, dechets: newsWaste }[v.key] || newsArms)(g, t, v.office?.() || null); },
  },
  darkpaid: {
    title: 'Cargaison noire livrée', mood: 'info', loop: [6.6, 8.2],
    draw(g, t, o) { ({ armes: darkArms, drogue: darkDrugs, migrants: darkMigrants, contrefacons: darkFakes, cigarettes: darkSmokes, dechets: darkWaste }[o.variant] || darkArms)(g, t, o); },
  },
  // Colis livré : quatre façons de le remettre (choix du propriétaire 2026-12-08), tirées au hasard, jamais deux fois de
  // suite (PAID_VARIANTS, main.js) : le quai de nuit, la terrasse, la ruelle au scooter, le taxi.
  paid: {
    title: 'Colis livré', mood: 'good', loop: [4.8, 6.4],
    draw(g, t, o) { ({ quai: paidQuay, cafe: paidCafe, scooter: paidScooter, taxi: paidTaxi }[o.variant] || paidQuay)(g, t, o); },
  },
  // Proposition discrète (ui/shady.js, avant la fenêtre du choix) : à la tombée du jour, un homme en long manteau rejoint
  // le capitaine au pied de la passerelle, regarde autour de lui et sort un petit colis de son manteau.
  offer: {
    title: 'Une proposition discrète', mood: 'info', loop: [3.8, 5.8],
    draw(g, t, o) {
      g.drawImage(bands('sky-dusk2', ['#1d2340', '#3a2f55', '#6b3f5e', '#a35a5a', '#cf8a5a'], 50), 0, 0);
      stars(g, t, 14, 22);
      sea(g, t, { cols: ['#3a3552', '#2f2c47', '#26243c', '#1d1c31'], crest: '#8a7aa3' }, 50, 50, 84);
      const sh = sceneShip(o);
      sh.draw(g, 52, 81);
      quay(g, 84);
      gangway(g, Math.round(52 + sh.x(0.84)), Math.round(81 + sh.rim(0.84)), 84);
      R(g, 118, 58, 1, 26, '#3c434c'); R(g, 116, 55, 5, 4, '#ffcf6b');
      cone(g, 118, 58, 92, 100, 144, 100, '#ffcf6b', 0.17 + 0.04 * Math.sin(t * 9));
      crate(g, 156, 94); crate(g, 165, 94); crate(g, 160, 87); // caisses : de quoi se cacher
      g.save(); g.scale(2, 2);
      person(g, 26, 43, '#1d2f55', { hat: '#f4f4f4' }); // le capitaine, au pied de la passerelle
      const inP = ease(t / 2.2), mx = 88 - inP * 46; // l'homme au manteau arrive de la droite
      person(g, mx, 43, '#2b2b30', { hat: '#111111', step: inP < 1 ? Math.floor(t * 5) % 2 : 0 });
      R(g, mx, 48, 3, 1, '#2b2b30'); // long manteau
      // Il jette un œil à gauche, à droite…
      if (t > 2.2 && t < 3.2) R(g, Math.floor((t - 2.2) * 4) % 2 ? mx + 3 : mx - 1, 43, 1, 1, '#111111');
      // … puis sort le colis de son manteau et le tend.
      const out = clamp01((t - 3.2) / 0.5);
      if (out > 0) parcel(g, mx - 1 - out * 3.5, 45 - (out >= 1 ? Math.round(Math.sin(t * 3)) * 0.5 : 0));
      g.restore();
      vignette(g, 'rgba(60,20,70,A)', 0.25);
    },
  },
  // Une « vraie » affaire (ui/dark.js), choix du propriétaire (2026-11-30) : un grand moment. La nuit, plan large sur le
  // vrai navire à quai ; une voiture noire arrive, phares allumés ; le patron (feutre noir à ruban ambre, comme la marque
  // de rancune des gangs sur la carte) et trois gros bras en descendent et marchent jusqu'à la passerelle. Coupe sur un
  // gros plan des quatre hommes face au capitaine ; le capitaine imagine un petit colis (bulle), puis un gros camion entre
  // par la droite : l'affaire change d'échelle.
  deal: {
    title: 'Une « vraie » affaire', mood: 'info', loop: [7.8, 10.2],
    draw(g, t, o) {
      if (t >= GANG_CUT) gangClose(g, t, o);
      else gangWide(g, t, o);
      const v = t < GANG_CUT ? clamp01((t - GANG_CUT + 0.2) / 0.2) : clamp01((GANG_CUT + 0.25 - t) / 0.25);
      if (v > 0) { const hh = Math.round(ease(v) * H / 2); R(g, 0, 0, W, hh, '#05070d'); R(g, 0, H - hh, W, hh, '#05070d'); }
      vignette(g, 'rgba(10,14,30,A)', 0.3);
    },
  },
  // Une « vraie » affaire, l'autre version (ui/dealplan.js, après le plan large gangIntro) : sur le capot de la berline, le patron barre un petit colis et
  // hachure toute la cale sur le plan du vrai navire. Tirée au sort avec 'deal' (nextDeal).
  dealPlan: { title: 'Une « vraie » affaire', mood: 'info', loop: [9.5, 10.5], draw(g, t, o) { withIntro(g, t, o, '#4a7fc0', paintStowPlan); } },
  // Largage au large (ui/dealplan.js), avant une affaire de drogue vers un port fermé au blacklisté : sur la carte marine,
  // le patron barre le port, pousse votre navire au bord du cercle, un go-fast vient prendre la marchandise.
  dropOff: { title: 'Largage au large', mood: 'info', loop: [11.1, 12.1], draw(g, t, o) { withIntro(g, t, o, '#efe6cf', paintDropOff); } },
  // Les étoiles de la Mafia (ui/gangscenes.js, sim/mafia.js) : vos contacts ont trouvé (votre homme au bar louche,
  // l'homme au feutre le suit), puis une étoile gagnée dans une ville de gang, aux couleurs du pays (variante « IR-3 »),
  // ou perdue (« IR-down-3 »). Décor en gros blocs, l'étoile en pixels fins (toile ×3).
  contacts: { title: 'Vos contacts ont trouvé', mood: 'info', res: 3, crisp: true, loop: [4.6, 5.0], draw(g, t, o) { paintContacts(g, t, o); } },
  gangLevel: { title: 'La confiance du gang', mood: 'info', res: 3, crisp: true, loop: [3.6, 4.6], draw(g, t, o) { paintGangLevel(g, t, o); } },
  // Le partenariat d'un gang (le racket) : le bar du quai, la table, un billet rendu, le sourire (variante : le pays).
  partner: { title: 'Le partenariat', mood: 'bad', res: 3, crisp: true, loop: [10.9, 11.9], draw(g, t, o) { paintPartner(g, t, o); } },
  // La banque saisit un navire (découvert trop important). Gros plan : le banquier du bureau (tempes grises, lunettes,
  // moustache, cravate rouge) devant la coque du vrai navire, le dossier du navire en main, qu'il referme d'un coup sec.
  // Puis plan large : le navire, passé au gris neutre des annonces du courtier, s'éloigne sans vous ; l'équipage reste
  // sur le quai avec ses sacs, le banquier repart. Pas de chaîne, de cadenas ni de tampon : ce sont les signes d'une
  // détention ou d'une confiscation, où le navire reste à vous.
  seizure: {
    title: 'La banque saisit un navire', mood: 'bad', loop: [7.4, 9.8],
    draw(g, t, o) {
      if (t < SEIZE_CUT) seizureClose(g, t, o);
      else {
        g.drawImage(bands('sky-overcast', ['#8f9ba4', '#a3aeb6', '#b6c0c7', '#c6cfd5'], 50), 0, 0);
        for (let i = 0; i < 3; i++) { const x = ((t * 3 + i * 74) % (W + 60)) - 40; R(g, x, 8 + i * 8, 36, 5, '#d4dbe0'); R(g, x + 7, 5 + i * 8, 20, 3, '#d4dbe0'); }
        sea(g, t, { cols: ['#4f6670', '#465c66', '#3d525c', '#344852'], crest: '#9db3bb' }, 50, 50, 84);
        seizureSail(g, t - SEIZE_CUT, o);
      }
      const v = t < SEIZE_CUT ? clamp01((t - SEIZE_CUT + 0.2) / 0.2) : clamp01((SEIZE_CUT + 0.25 - t) / 0.25);
      if (v > 0) { const hh = Math.round(ease(v) * H / 2); R(g, 0, 0, W, hh, '#1d2228'); R(g, 0, H - hh, W, hh, '#1d2228'); }
      vignette(g, 'rgba(30,40,50,A)', 0.22);
    },
  },
  // Sanctions (embargo, trou dans la trace, papiers réécrits découverts) : l'audience dans une salle de marbre, sous les
  // bannières à la balance d'or (l'icône de l'embargo sur la carte). Le dossier du navire sur le pupitre, le marteau tombe
  // trois fois et chaque coup fait s'envoler un tiers des pièces d'or ; la mise suit l'amende (o.fine).
  // Ni boiseries ni billets verts : ce sont le banquier, la victoire du plus riche et l'argent sale des gangs.
  // « Frapper ses affaires » (QG stratégique) : le coup porté, vu par qui l'a payé (choix du propriétaire, 2026-12-07 : « ceux
  // qui paient pour voir tomber un autre joueur doivent le voir »). Variante = genre du coup (sim/warroom.js, note.hit.kind) :
  // price (officiel : la guerre des prix) ; sous la table, sabotage (à quai), sabotageSea, pirates, officials. press (une
  // affiche infamante) reste dessinée, sans coup qui la joue aujourd'hui. Toujours le vrai navire de la cible, à ses couleurs
  // et sous son pavillon, pour qu'il ne passe pas pour le vôtre.
  campaign: {
    title: 'Vous frappez ses affaires', mood: 'info', loop: [5.6, 7.6],
    draw(g, t, o) {
      const f = { price: campPrice, press: campPress, pirates: campPirates, officials: campOfficials, sabotageSea: campSabotageSea }[o.variant] || campSabotage;
      f(g, t, o);
    },
  },
  sanction: {
    title: 'Amende pour violation des sanctions', mood: 'bad', loop: [3.2, 5.2],
    draw(g, t, o) {
      sanctionGavel(g, t, o);
      vignette(g, 'rgba(30,20,10,A)', 0.2);
    },
  },
  // Détention : inspecteur au quai, navire enchaîné, panneau d'interdiction.
  detention: {
    title: 'Navire immobilisé par les inspecteurs', mood: 'bad', loop: [0, 4],
    draw(g, t, o) {
      g.drawImage(bands('sky-grey', ['#b9c6ce', '#c6d1d8', '#d3dce1', '#dde4e8'], 50), 0, 0);
      for (let i = 0; i < 3; i++) { const x = ((t * 4 + i * 80) % (W + 60)) - 40; R(g, x, 10 + i * 9, 34, 5, '#eef2f4'); R(g, x + 6, 7 + i * 9, 20, 3, '#eef2f4'); }
      sea(g, t, DAY, 50, 50, 84);
      const bx = 78;
      sceneShip(o).draw(g, bx, 81);
      quay(g, 84);
      R(g, 102, 84, 5, 4, '#3c434c'); // bitte d'amarrage
      for (let i = 0; i < 6; i++) R(g, 99 - i * ((99 - bx) / 6), 83 - i, 3, 2, i % 2 ? '#8d939a' : '#b9bfc5'); // chaîne, de la bitte à l'étrave
      padlock(g, 100, 75);
      R(g, 168, 66, 1, 18, '#6d747c');
      g.fillStyle = '#d0312d'; g.beginPath(); g.arc(168.5, 64, 5, 0, Math.PI * 2); g.fill(); R(g, 165, 63, 7, 2, '#fff');
      const nod = Math.floor(t * 1.5) % 2;
      person(g, 140, 82 + nod * 0, '#f2c230', { hat: '#ffffff' });
      R(g, 143, 85, 3, 3, '#f4f4f4'); R(g, 144, 86, 1, 1, '#888');
    },
  },
  // Marée noire : la nappe gagne la côte, les oiseaux s'enfuient. Variante 'etranger' (événement mondial) :
  // le pétrolier d'un autre, coque neutre.
  pollution: {
    title: 'Marée noire', mood: 'bad', loop: [4.5, 6.5],
    draw(g, t, o) {
      g.drawImage(bands('sky-pale', ['#cfe0e8', '#bcd3de', '#aac7d5'], 44), 0, 0);
      sea(g, t, DAY, 44);
      const sh = o.variant === 'etranger' ? sceneShip({}, 'tank', { color: '#2c3e50', laden: true, far: 0.6 }) : sceneShip(o, 'tank', { far: 0.6 });
      sh.draw(g, 188, 63, { slope: Math.atan(Math.min(0.1, 5 / sh.len)) }); // au loin, l'étrave sur les cailloux
      const p = ease(t / 4.5);
      g.save(); g.globalAlpha = 0.9; g.fillStyle = '#111316';
      for (let i = 0; i < 9; i++) {
        const k = i / 8, cx = 160 - k * 118 * p, cy = 66 + k * 30 * p + Math.sin(i * 1.7) * 4, r = (4 + k * 10) * clamp01(p * 1.3 - k * 0.3);
        if (r > 0) { g.beginPath(); g.ellipse(cx, cy, r * 1.6, r * 0.8, 0, 0, Math.PI * 2); g.fill(); }
      }
      g.restore();
      for (let i = 0; i < 18; i++) { const x = 160 - (hash(i, 3) % 100) * p, y = 64 + (hash(i, 4) % 30) * p; if ((hash(i, Math.floor(t * 3)) & 3) === 0) R(g, x, y, 1, 1, i % 2 ? '#6b3fa0' : '#2f8a8a'); }
      g.fillStyle = '#e3d3a6'; g.beginPath(); g.moveTo(0, 84); g.lineTo(46, 98); g.lineTo(74, H); g.lineTo(0, H); g.fill();
      R(g, 8, 92, 6, 4, '#8b8478'); R(g, 22, 96, 8, 5, '#7a7368');
      gulls(g, t, 4, [70, 40], -1);
      vignette(g, 'rgba(20,20,20,A)', 0.25);
    },
  },
  // Ouragan : la nuit, le navire escalade des creux énormes sous les éclairs ; parfois des
  // conteneurs passent par-dessus bord.
  // L'intensité suit la force : coup de vent gris (force 8 et 9), nuit d'orage et éclairs
  // à partir de 10, creux énormes à 12. Variantes : conteneurs ou cargaison emportés.
  storm: {
    title: 'Dans la tempête', mood: 'bad', loop: [2, 6],
    draw(g, t, o) {
      const f = clamp01(((o.force ?? 12) - 8) / 4), night = f >= 0.5;
      const flash = night && (t % 4) > 1.3 && (t % 4) < 1.42;
      g.drawImage(flash ? bands('sky-storm-f', ['#5b6f99', '#6c80aa', '#7d91bb'], 80)
        : night ? bands('sky-storm2', ['#04070d', '#0a1120', '#111b30', '#18263f'], 80)
          : bands('sky-gale', ['#262f3d', '#33404f', '#43505f', '#56626f'], 80), 0, 0);
      if (flash) { line(g, 40, 0, 34, 16, '#fffbe6'); line(g, 34, 16, 42, 20, '#fffbe6'); line(g, 42, 20, 36, 40, '#fffbe6'); }
      for (let i = 0; i < 8; i++) { const w = 30 + hash(i, 32) % 30, x = ((hash(i, 31) % 260) - t * 65 % 260 + 260) % 260 - 40, y = 8 + (hash(i, 33) % 40); R(g, x, y, w, 4, flash ? '#8b9cc0' : '#1c283c'); R(g, x + 4, y - 2, w - 10, 2, flash ? '#8b9cc0' : '#1c283c'); }
      const surf = (x) => 72 + (7 + 7 * f) * Math.sin(x / 24 - t * PI / 2) + (2 + f) * Math.sin(x / 9 + t * PI);
      const water = (x0, x1, dy) => {
        for (let x = x0; x < x1; x++) {
          const y = Math.round(surf(x)) + dy;
          R(g, x, y, 1, 2, '#6f8db3'); R(g, x, y + 2, 1, 7, '#14284a'); R(g, x, y + 9, 1, H, '#0d1c33');
          if (y < 62 && !dy) R(g, x, y - 1, 1, 1, '#e8f0f8');
          if (hash(x, Math.floor(t * 6)) % 23 === 0) R(g, x, y + 3 + hash(x, 5) % 8, 2, 1, '#4f6f99');
        }
      };
      water(0, W, 0);
      // Le navire se pose sur la houle (droite des moindres carrés sous sa coque) : un petit navire en épouse
      // la pente, un long navire enjambe les creux et y montre sa carène.
      const sh = sceneShip(o), half = sh.len / 2, sx = 100;
      let n = 0, su = 0, sv = 0, suu = 0, suv = 0;
      for (let u = -half; u <= half; u += 2) { const v = surf(sx + u); n++; su += u; sv += v; suu += u * u; suv += u * v; }
      const a = Math.atan((suv - (su * sv) / n) / Math.max(1e-6, suu - (su * su) / n)), sy = sv / n + (Math.tan(a) * su) / n;
      let gap = 0; // sous un long navire, un creux plus profond que sa carène : il s'y enfonce un peu
      for (let u = -half; u <= half; u += 2) gap = Math.max(gap, surf(sx + u) - (sy + 3 + Math.tan(a) * u + sh.depth));
      const bx = Math.round(sx + half), wy = sy + 3 + Math.min(6, gap) + Math.tan(a) * half;
      // Conteneurs arrachés (au début seulement, la boucle reste calme).
      if (o.variant === 'boxes' && t < 2) for (let i = 0; i < 3; i++) {
        const k = clamp01((t - 0.6 - i * 0.2) / 1.1);
        if (k <= 0 || k >= 1) continue;
        const x = sx - 6 + i * 7 - k * (14 + i * 6), y = sy + sh.deck(0.5) - Math.sin(k * PI) * 8 + k * k * 22;
        g.save(); g.translate(x, y); g.rotate(k * (2 + i)); R(g, -2, -2, 5, 4, ['#c0392b', '#d4ac0d', '#2e86c1'][i]); g.restore();
      }
      sh.draw(g, bx, wy, { slope: a, keel: true });
      water(Math.max(0, Math.round(bx - sh.len) - 4), Math.min(W, bx + 4), 4); // la vague devant recouvre le bas de la coque
      // Cargaison avariée : un paquet de mer déferle sur le pont (au début seulement).
      if (o.variant === 'cargo' && t > 0.7 && t < 2) {
        const k = (t - 0.7) / 1.3;
        for (let i = 0; i < 40; i++) { const u = (hash(i, 41) % 100) / 100, v = (hash(i, 42) % 100) / 100; R(g, sx - half * 0.8 + u * half * 1.6, sy + sh.deck(0.5) + 3 - Math.sin(k * PI) * (6 + v * 10) + k * 4, 1 + (i % 2), 1, i % 3 ? '#e8f0f8' : '#a9c4e0'); }
      }
      // Paquets de mer sur l'étrave quand elle plonge.
      const dip = clamp01(a * 5);
      if (dip > 0) {
        const ex = bx - 2, ey = wy - 4;
        for (let i = 0; i < 16; i++) { const k = (t * 2 + i / 16) % 1, v = 0.5 + (hash(i, 7) % 50) / 100; R(g, ex + (hash(i, 8) % 2 ? 1 : -1) * k * 10 * v, ey - Math.sin(k * PI) * 14 * dip * v, 1, 1, '#e8f0f8'); }
      }
      rain(g, t, Math.round(50 + 60 * f), 'rgba(160,190,230,0.5)', 150 + 20 * f, 40 + 30 * f);
      vignette(g, 'rgba(0,0,0,A)', 0.5);
    },
  },
  // Le banquier : rouge de colère, il tape du poing ; le compte plonge au tableau.
  // Scandale : un coup bas éventé. La une d'un journal tournoie comme au cinéma, s'arrête, et les
  // flashes des photographes crépitent. Le texte sous la scène nomme la compagnie et le prix payé.
  scandal: {
    title: 'Scandale !', mood: 'bad', loop: [1.4, 3.4],
    draw(g, t, o) {
      R(g, 0, 0, W, H, '#16161c');
      for (let k = 0; k < 6; k++) { g.globalAlpha = 0.05; disc(g, W / 2, H / 2, 70 - k * 10, '#fff3c8'); } // un projecteur
      g.globalAlpha = 1;
      const e = ease(clamp01(t / 1.1));
      g.save(); g.translate(W / 2, H / 2 + 2); g.rotate((1 - e) * Math.PI * 6); g.scale(0.08 + 0.92 * e, 0.08 + 0.92 * e);
      newspaper(g, o.color || '#b8322a', getLang() === 'en' ? 'SCANDAL!' : 'SCANDALE!');
      g.restore();
      if (t > 1.1) { // les flashes : un éclair blanc de temps en temps, des appareils au premier rang
        if (hash(Math.floor(t * 8), 77) % 5 === 0) { g.globalAlpha = 0.45; R(g, 0, 0, W, H, '#ffffff'); g.globalAlpha = 1; }
        for (let i = 0; i < 4; i++) {
          const ph = (t * 1.6 + i * 0.29) % 1, x = 18 + i * 54;
          R(g, x - 5, 101, 10, 7, '#2a2a30'); R(g, x - 2, 99, 4, 2, '#2a2a30'); disc(g, x, 104, 2, '#5a6070');
          if (ph < 0.14) { g.globalAlpha = 1 - ph / 0.14; disc(g, x, 99, 7, '#fffbe6'); g.globalAlpha = 1; }
        }
      }
    },
  },
  banker: {
    title: 'Votre banquier s\'impatiente', mood: 'bad', loop: [2.4, 4.8],
    draw(g, t, o) {
      const ph = (t % 0.8) / 0.8, pounding = t > 1, hit = pounding && ph < 0.15;
      g.drawImage(bands('office', ['#d8ccb0', '#cfc2a4', '#c6b898'], 76), 0, 0);
      R(g, 0, 56, W, 20, '#7a5232'); R(g, 0, 56, W, 2, '#8e6440');
      for (let x = 8; x < W; x += 32) R(g, x, 60, 24, 12, '#6e4a2c');
      R(g, 146, 6, 48, 44, '#5a3a22'); R(g, 148, 8, 44, 40, '#8fb3d4');
      for (const [x, y, w] of [[150, 26, 8], [159, 18, 7], [167, 30, 9], [177, 14, 6], [184, 24, 8]]) {
        R(g, x, y, w, 48 - y, '#4a5d75');
        for (let wy = y + 2; wy < 46; wy += 4) for (let wx = x + 1; wx < x + w - 1; wx += 3) R(g, wx, wy, 1, 2, '#cfe0ef');
      }
      R(g, 169, 8, 2, 40, '#5a3a22'); R(g, 148, 27, 44, 2, '#5a3a22');
      board(g, 10, 10, -1, t, 'bad', 'cash');
      if (hit) g.translate(0, 1);
      g.save(); g.scale(2, 2);
      const anger = clamp01((t - 0.3) / 1.8);
      const sk = rgb('#e8b98f'), rd = rgb('#d9533f');
      const skin = `rgb(${sk.map((c, i) => Math.round(c + (rd[i] - c) * anger)).join(',')})`;
      // Costume, chemise, cravate.
      R(g, 38, 27, 24, 12, '#1e2a3a'); R(g, 40, 26, 20, 1, '#1e2a3a'); R(g, 47, 26, 6, 3, '#f4f4f4');
      R(g, 49, 27, 2, 10, '#b8322a'); R(g, 48, 26, 4, 1, '#b8322a');
      line(g, 46, 27, 49, 34, '#2c3c52'); line(g, 53, 27, 50, 34, '#2c3c52');
      // Tête : tempes grises, sourcils froncés, lunettes, moustache, bouche qui crie.
      R(g, 45, 13, 10, 12, skin); R(g, 44, 17, 1, 3, skin); R(g, 55, 17, 1, 3, skin);
      R(g, 45, 13, 2, 4, '#9a9a9a'); R(g, 53, 13, 2, 4, '#9a9a9a'); R(g, 47, 12, 6, 1, '#9a9a9a');
      R(g, 47, 16, 1, 1, '#2a2a2a'); R(g, 48, 17, 1, 1, '#2a2a2a'); R(g, 52, 16, 1, 1, '#2a2a2a'); R(g, 51, 17, 1, 1, '#2a2a2a');
      R(g, 46, 18, 3, 2, '#f4f4f4'); R(g, 51, 18, 3, 2, '#f4f4f4'); R(g, 47, 18, 1, 1, '#111'); R(g, 52, 18, 1, 1, '#111');
      R(g, 49, 18, 2, 1, '#2a2a2a');
      R(g, 49, 20, 2, 1, `rgba(120,40,30,${0.25 + anger * 0.3})`);
      R(g, 47, 21, 6, 1, '#9a9a9a');
      const shout = t > 0.8 && ph > 0.1 && ph < 0.6;
      if (shout) { R(g, 48, 22, 4, 2, '#5a1010'); R(g, 48, 22, 4, 1, '#f4f4f4'); } else R(g, 48, 22, 4, 1, '#7a2a20');
      if (anger > 0.6) for (let k = 0; k < 6; k++) { // la vapeur lui sort des oreilles
        const q = (t * 1.25 + k / 6) % 1, side = k % 2 ? 1 : -1;
        g.globalAlpha = 1 - q; R(g, (side > 0 ? 56 : 43) + side * q * 2, 16 - q * 8, 1 + Math.round(q), 1 + Math.round(q), '#ffffff'); g.globalAlpha = 1;
      }
      // Le bureau, les papiers, le téléphone qui sonne, la plaque dorée.
      R(g, 0, 38, 100, 18, '#5a3a22'); R(g, 0, 38, 100, 1, '#7a5232'); R(g, 10, 42, 30, 10, '#4e321d'); R(g, 60, 42, 30, 10, '#4e321d');
      R(g, 18, 35 - (hit ? 2 : 0), 12, 3, '#f4f1e6'); R(g, 19, 34 - (hit ? 2 : 0), 10, 1, '#e4e0d4');
      const ring = Math.floor(t * 8) % 2;
      R(g, 70 + (ring ? 0.5 : -0.5), 35, 9, 3, '#2a2a2a'); R(g, 71, 34, 2, 1, '#2a2a2a'); R(g, 76, 34, 2, 1, '#2a2a2a');
      if (ring) { R(g, 68, 32, 1, 2, '#2a2a2a'); R(g, 81, 32, 1, 2, '#2a2a2a'); }
      R(g, 44, 36, 12, 2, '#c9a24a');
      // Les bras : l'un sur le bureau, l'autre qui tape du poing.
      R(g, 35, 31, 5, 7, '#1e2a3a'); R(g, 32, 36, 4, 2, skin);
      const fy = !pounding ? 33 : hit ? 33 : 25 - Math.sin(ph * PI) * 2;
      R(g, 60, Math.min(30, fy), 5, Math.abs(fy - 30) + 4, '#1e2a3a'); R(g, 61, fy + 3, 5, 3, skin);
      g.restore();
      vignette(g, 'rgba(120,20,10,A)', 0.2 + 0.1 * clamp01((t - 0.3) / 1.8));
    },
  },

  // Navire d'occasion acheté : au quai, le courtier remet les papiers contre le chèque, le
  // vieux navire est repeint aux couleurs de la compagnie et l'équipage hisse son pavillon.
  buyship: {
    title: 'Un navire de plus dans la flotte', mood: 'good', loop: [5, 7],
    draw(g, t, o) {
      g.drawImage(bands('sky-buy', ['#78b3d6', '#8fc1de', '#a8d0e6', '#c4e1ef'], 50), 0, 0);
      for (let i = 0; i < 3; i++) cloud(g, ((t * 3 + i * 74) % (W + 50)) - 40, 8 + (i % 2) * 8, 22 + i * 4);
      sea(g, t, DAY, 44, 44, 84);
      gulls(g, t % 4, 2, [196, 30]);
      // Avant : cheminée de l'ancien armateur (grise) et rouille de plus ; le peintre passe de la
      // poupe à l'étrave, et le navire tel qu'il est désormais apparaît derrière lui.
      const sh = sceneShip(o), old = sceneShip(o, 'box', { color: '#8a8f96', wear: Math.min(1, (o.ship?.wear || 0) + 0.35) });
      const bx = 116, wy = 82, x0 = Math.max(0, Math.round(bx - sh.len) - 1), paint = clamp01((t - 2.4) / 2.2);
      const px = Math.round(x0 + (bx + 2 - x0) * paint);
      old.draw(g, bx, wy);
      if (paint > 0) { g.save(); g.beginPath(); g.rect(0, 0, px, H); g.clip(); sh.draw(g, bx, wy); g.restore(); }
      if (paint >= 1) for (let i = 0; i < 3; i++) { const k = ((t - 4.6) * 0.5 + i / 3) % 1, x = x0 + k * (bx - x0); R(g, x, Math.round(wy + sh.rim(sh.fr(x - bx))) + 2, 3, 1, 'rgba(255,255,255,0.8)'); } // peinture fraîche qui brille
      quay(g, 84);
      R(g, 166, 84, 6, 4, '#3c434c'); // bitte d'amarrage
      if (paint > 0 && paint < 1) { // le peintre sur sa nacelle, le long de la coque
        const ry = Math.round(wy + sh.rim(sh.fr(px - bx)));
        R(g, px, ry - 3, 1, 4, '#d8d8d8'); R(g, px - 3, ry + 5, 7, 1, '#8a6a3a');
        person(g, px - 1, ry - 2, '#f2c230', { hat: '#ffffff' });
        R(g, px + 2, ry + Math.round(Math.sin(t * 14)), 1, 2, o.color); // rouleau
      }
      // À la proue, l'ancien pavillon descend, puis le vôtre est hissé.
      const fx = Math.round(bx + sh.x(0.97)), fb = Math.round(wy + sh.deck(0.97));
      if (t < 4.2) companyFlag(g, fx, fb - 14, '#8a8f96', t, 1 - clamp01((t - 3.4) / 0.8), 14);
      else companyFlag(g, fx, fb - 14, o.color, t, clamp01((t - 4.4) / 0.8), 14);
      gangway(g, Math.round(bx + sh.x(0.86)), Math.round(wy + sh.rim(0.86)), 84);
      g.save(); g.scale(2, 2);
      const papers = (x, y) => { R(g, x, y, 3, 4, '#f4f1e6'); R(g, x, y + 1, 3, 1, '#b9b3a2'); R(g, x + 1, y + 3, 1, 1, '#c0392b'); };
      const cash = (x, y) => { R(g, x, y, 4, 2, '#3f8f4f'); R(g, x + 1, y, 1, 2, '#e8f5d0'); };
      const cx0 = 64;
      person(g, cx0, 43, '#1d2f55', { hat: '#f4f4f4' }); // votre capitaine, au pied de la passerelle
      const inB = ease(t / 1.6), bxB = 100 - inB * 30; // le courtier arrive avec les papiers
      person(g, bxB, 43, '#3d424a', { hat: '#2b2b30', step: inB < 1 ? Math.floor(t * 5) % 2 : 0 }); // costume gris foncé : il se détache du quai
      R(g, Math.round(bxB) + 1, 45, 1, 1, '#f4f1e6'); // le col de chemise, comme dans la scène des alertes
      R(g, bxB + 3, 46, 2, 2, '#6b4320'); // sa serviette
      const x = clamp01((t - 1.7) / 0.7); // échange : le chèque passe à droite, les papiers à gauche
      if (t < 1.7) { papers(bxB - 2, 45); cash(cx0 + 2, 45); }
      else if (x < 1) { papers(bxB - 2 - x * 6, 45 - Math.sin(x * PI) * 2); cash(cx0 + 2 + x * 3, 45 - Math.sin(x * PI) * 2); }
      else {
        papers(cx0 - 1, 44 - (t > 4.4 ? Math.round(Math.abs(Math.sin(t * 5))) : 0)); // brandis quand le pavillon monte
        if (t < 3.2) R(g, cx0 + 3, 46 + Math.round(Math.sin(t * 16)) * 0.5, 3, 1, '#e8b98f'); // poignée de main
        cash(bxB + 3, 44);
      }
      g.restore();
    },
  },
  // Le courtier a trouvé un navire de vos alertes (choix du propriétaire, piste A) : le navire de l'annonce au quai, une
  // planche vierge à son bastingage (pièce dorée, sans lettres) et une étiquette de prix au bas de la passerelle ; le
  // courtier de la scène d'achat arrive en courant sur le quai, clochette à la main. Ni papiers ni poignée de main : rien
  // n'est encore acheté. Le navire est celui de l'annonce (sceneListing), à son échelle. Le courtier a un nom depuis le
  // 2026-12-13 (choix du propriétaire, ui/broker.js) : Augustin, le Sommelier.
  brokerfound: {
    title: `${BROKER.first} a trouvé votre navire`, mood: 'info', loop: [2.6, 4.6],
    draw(g, t, o) {
      g.drawImage(bands('sky-buy', ['#78b3d6', '#8fc1de', '#a8d0e6', '#c4e1ef'], 50), 0, 0);
      for (let i = 0; i < 3; i++) cloud(g, ((t * 3 + i * 74) % (W + 50)) - 40, 8 + (i % 2) * 8, 22 + i * 4);
      sea_(g, t, DAY, 44, 44, 84);
      gulls(g, t % 4, 2, [190, 30]);
      const sh = sceneShip(o, 'box', { laden: false }), wy = 82, bx = bowAt(sh, 88, 150);
      sh.draw(g, bx, wy);
      quay(g, 84);
      R(g, 160, 84, 6, 4, '#3c434c'); // bitte d'amarrage
      // La planche « à vendre », vierge, pendue au milieu du bastingage.
      const mx = Math.round(bx + sh.x(0.5)), my = Math.round(wy + sh.rim(0.5));
      line(g, mx - 6, my, mx - 5, my + 2, '#d8d3c6'); line(g, mx + 6, my, mx + 5, my + 2, '#d8d3c6');
      R(g, mx - 8, my + 2, 16, 8, '#f4f1e6'); R(g, mx - 8, my + 9, 16, 1, '#cfc8b4');
      disc(g, mx, my + 6, 2.5, '#e3b33b'); R(g, mx, my + 4, 1, 4, '#9a7a34');
      // La passerelle, et l'étiquette de prix qui se balance à son garde-corps.
      const gx = Math.round(bx + sh.x(0.86)), gy = Math.round(wy + sh.rim(0.86));
      gangway(g, gx, gy, 84);
      const sw = Math.round(Math.sin(t * 3) * 2), tx = gx + 3, ty = gy + 3;
      line(g, tx, ty, tx + sw, ty + 4, '#d8d3c6');
      R(g, tx + sw - 3, ty + 4, 7, 9, '#f4f1e6'); R(g, tx + sw - 3, ty + 4, 7, 1, '#cfc8b4'); R(g, tx + sw, ty + 5, 1, 1, '#8a8478');
      disc(g, tx + sw + 0.5, ty + 9.5, 2, '#e3b33b'); R(g, tx + sw, ty + 8, 1, 3, '#9a7a34');
      // Le courtier (costume gris foncé pour se détacher du quai, chemise blanche, chapeau sombre, serviette) arrive par
      // la droite en sonnant, et s'arrête au pied de la passerelle ; la clochette sonne toujours.
      g.save(); g.scale(2, 2);
      const foot = (gx + (84 - gy)) / 2, k = ease(t / 2.2), x = Math.max(foot + 4, 104 - k * (104 - foot - 4));
      const walking = k < 1, ring = Math.floor(t * 8) % 2;
      person(g, x, 43, '#3d424a', { hat: '#2b2b30', step: walking ? Math.floor(t * 6) % 2 : 0 });
      R(g, Math.round(x) + 1, 45, 1, 1, '#f4f1e6'); // le col de chemise
      R(g, x + 3, 46, 2, 2, '#6b4320'); // sa serviette
      R(g, x - 1, 44 - ring, 1, 1, '#e8b98f'); // la main levée
      R(g, x - 2 - ring, 42 - ring, 2, 2, '#e3b33b'); R(g, x - 2 - ring, 44 - ring, 2, 0.5, '#9a7a34'); // la clochette
      if (ring) { R(g, x - 5, 40, 1, 1, '#fff6c8'); R(g, x - 4, 39, 1, 1, '#fff6c8'); R(g, x, 39, 1, 1, '#fff6c8'); }
      g.restore();
    },
  },
  // Navire neuf : la marraine lâche la bouteille, qui se brise sur l'étrave ; le navire glisse
  // sur la cale de lancement, la sirène retentit et le feu d'artifice éclate.
  newbuild: {
    title: 'Baptême d\'un navire neuf', mood: 'good', loop: [4.4, 6.4],
    draw(g, t, o) {
      const sh = sceneShip(o, 'box', { laden: false }); // neuf : à vide
      const pal = { cols: ['#3d3a5c', '#33324f', '#2a2a44', '#222239'], crest: '#9a86b5' };
      g.drawImage(bands('sky-launch', ['#1f2a52', '#3a3b6c', '#684a78', '#ad6277', '#e09a6c'], 58), 0, 0);
      stars(g, t, 12, 20);
      for (let i = 0; i < 9; i++) R(g, i * 7, 54 - (hash(i, 41) % 4), 7, 4 + (hash(i, 41) % 4), '#2d2a45'); // côte lointaine
      for (let i = 0; i < 5; i++) R(g, 3 + hash(i, 42) % 58, 53 + hash(i, 43) % 3, 1, 1, '#ffd38a');
      sea(g, t, pal, 58, 58, H);
      // Portique du chantier, en silhouette.
      const gc = '#463c5e';
      R(g, 112, 18, 2, 56, gc); R(g, 186, 18, 2, 54, gc); R(g, 104, 15, 92, 4, gc);
      for (let x = 106; x < 194; x += 6) line(g, x, 15, x + 3, 18, '#5a4f74');
      R(g, 146, 19, 6, 3, gc); R(g, 148, 22, 1, 12, '#5a4f74'); // chariot et câble
      // Cale de lancement et terre-plein (prolongée à gauche : un grand navire en déborde).
      const rampY = (x) => 96 - (x - 40) * 0.185;
      g.fillStyle = '#6d6a72'; g.beginPath(); g.moveTo(0, rampY(0)); g.lineTo(170, rampY(170)); g.lineTo(W, 72); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
      line(g, 0, rampY(0), 170, rampY(170), '#9b97a0'); R(g, 170, 72, 30, 1, '#9b97a0');
      for (let x = 6; x < 168; x += 9) R(g, x, Math.round(rampY(x)) + 1, 4, 1, '#55525a'); // traverses
      // Le navire, posé par l'étrave (la bouteille s'y brise), la quille sur la cale : immobile,
      // puis il glisse, quitte la cale, s'enfonce à sa flottaison, se redresse et se balance.
      const th = -0.183, onWays = (x) => rampY(x) - sh.depth - 1;
      const B0 = 158, B1 = 112, BEND = 92, SEA = 86;
      let bx = B0, wy = onWays(B0), ang = th;
      if (t > 1.8) {
        const p = Math.min(1, (t - 1.8) / 1.2);
        bx = B0 - (B0 - B1) * p * p; wy = onWays(bx);
        if (t > 3) { // à flot : il file sur son erre
          const tau = t - 3;
          bx = B1 - (B1 - BEND) * (1 - Math.exp(-1.6 * tau));
          wy = onWays(B1) + (SEA - onWays(B1)) * (1 - Math.exp(-3 * tau)) + Math.sin(t * 3) * 0.4;
          ang = th * Math.exp(-3 * tau) * Math.cos(5 * tau) + Math.sin(t * 2.4) * 0.02;
        }
      }
      if (t < 1.8) for (let i = 0; i < 4; i++) { const x = B0 - (i + 1) * Math.min(26, sh.len / 5); R(g, x, rampY(x) - 3, 3, 3, '#8a6a3a'); } // ber de lancement
      sh.draw(g, bx, wy, { slope: ang, keel: true });
      g.save(); g.globalAlpha = 0.9; g.beginPath(); g.rect(0, SEA, 104, H); g.clip(); sea(g, t, pal, 58, SEA, H); g.restore(); // l'eau recouvre la carène
      // Gerbe d'eau quand la poupe touche l'eau (au bord de l'image si elle en sort).
      const stx = Math.max(6, Math.min(96, bx - sh.len));
      if (t > 2.5 && t < 4.2) for (let i = 0; i < 18; i++) {
        const k = (t - 2.5 - (hash(i, 44) % 10) / 40) / 1.2; if (k < 0 || k > 1) continue;
        const vx = ((hash(i, 45) % 20) - 14) * 1.3, vy = 14 + hash(i, 46) % 16;
        R(g, stx + vx * k, 85 - vy * k + 22 * k * k, 1, 1 + (i % 2), i % 3 ? '#e8f1f8' : '#b7d3e6');
      }
      // Sirène : bouffées de vapeur à la cheminée.
      if (t > 3.1 && sh.funnel) {
        const [fx, fy] = sh.at(bx, wy, sh.funnel[0], sh.funnel[1], { slope: ang });
        for (let i = 0; i < 6; i++) { const k = ((t - 3.1) * 0.8 + i / 6) % 1; disc(g, fx + k * 6, fy - k * 10, 1 + k * 2.5, `rgba(240,240,245,${(0.7 * (1 - k)).toFixed(2)})`); }
      }
      // Estrade, guirlande de fanions et foule.
      R(g, 168, 66, 32, 6, '#7b5a3a'); R(g, 168, 66, 32, 1, '#a5794d');
      R(g, 170, 42, 1, 24, '#b8b0a0'); R(g, 170, 42, 8, 1, '#b8b0a0');
      for (let i = 0; i < 10; i++) { const fx = 171 + i * 3, fy = 46 + Math.round(Math.sin((i / 9) * PI) * 3); R(g, fx, fy, 2, 2, ['#c0392b', '#f4f4f4', '#2e86c1', o.color][i % 4]); R(g, fx, fy + 2, 1, 1, ['#c0392b', '#f4f4f4', '#2e86c1', o.color][i % 4]); }
      const cheer = t > 1.4;
      [[180, '#8e44ad'], [186, '#c0392b'], [192, '#2e86c1'], [176, '#e67e22'], [196, '#27ae60']].forEach(([px, c], i) => {
        const jump = cheer ? (Math.floor(t * 4 + i) % 2) : 0;
        person(g, px, 59 - jump, c);
        if (cheer && i % 2 === 0) { R(g, px + 1, 55 - jump, 1, 3, '#d8d8d8'); R(g, px + 2, 55 - jump, 2, 2, o.color); } // petits drapeaux
      });
      // La bouteille : tenue, lâchée, brisée sur l'étrave.
      const pv = [170, 42], L = 28.7, phi0 = 0.9, phiHit = -0.51;
      let phi = phi0, broken = false;
      if (t > 0.9) {
        const q = clamp01((t - 0.9) / 0.45);
        phi = phi0 + (phiHit - phi0) * q * q;
        if (q >= 1) { broken = true; const tau = t - 1.35; phi = phiHit * Math.exp(-tau * 1.4) * Math.cos(tau * 4.5); }
      }
      const len = broken ? 10 : L, qx = pv[0] + Math.sin(phi) * len, by = pv[1] + Math.cos(phi) * len;
      line(g, pv[0], pv[1], qx, by, '#e8e0c8');
      if (broken) R(g, qx - 1, by, 2, 2, '#2f7d4a');
      else { R(g, qx - 1, by, 3, 5, '#2f7d4a'); R(g, qx, by - 1, 1, 2, '#e3b33b'); R(g, qx - 1, by + 2, 3, 1, '#f4f1e6'); }
      person(g, 191, 58, '#f4f4f4', { hat: o.color }); // la marraine
      if (t < 0.9) R(g, 192, 60, 1, 1, '#e8b98f'); // elle tient la bouteille
      if (t > 1.35 && t < 2.6) for (let i = 0; i < 16; i++) { // mousse et éclats de verre
        const k = (t - 1.35) / 1.25, a = (i / 16) * PI * 2, r = 3 + k * (6 + hash(i, 47) % 6);
        R(g, 156 + Math.cos(a) * r, 69 + Math.sin(a) * r * 0.8 + k * k * 8, 1, 1, i % 4 === 0 ? '#5fbf7a' : i % 2 ? '#fff6d8' : '#f4f4f4');
      }
      // Feu d'artifice.
      if (t > 2.4) {
        const cols = [o.color, '#ffd34d', '#f4f4f4', '#5fd3e8'];
        for (let b = 0; b < 3; b++) {
          const k = ((t - 2.4) / 2 + b / 3) % 1, n = Math.floor((t - 2.4) / 2 + b / 3);
          const ex = 30 + (hash(b, 48 + (n % 2)) % 130), ey = 10 + hash(b, 49 + (n % 2)) % 24, col = cols[(b + n) % 4];
          if (k < 0.25) R(g, ex, ey + (1 - k / 0.25) * 26, 1, 2, '#ffe9b0'); // la fusée monte
          else {
            const e = (k - 0.25) / 0.75, r = 3 + e * 14;
            g.globalAlpha = 1 - e * e;
            if (e < 0.12) R(g, ex - 1, ey - 1, 3, 3, '#fffbe6'); // l'éclair de l'explosion
            for (let i = 0; i < 16; i++) {
              const a = (i / 16) * PI * 2, fall = e * e * 5;
              R(g, ex + Math.cos(a) * r, ey + Math.sin(a) * r + fall, 1, 1, col);
              R(g, ex + Math.cos(a) * r * 0.7, ey + Math.sin(a) * r * 0.7 + fall * 0.7, 1, 1, i % 2 ? col : '#fff6d8'); // traînée
            }
            g.globalAlpha = 1;
          }
        }
      }
    },
  },
  // Une marchandise d'avenir arrive (sim/game.js goodsArrive, note 'newgood') : son court film (ui/goodscenes.js), là où elle
  // naît, elle de près, le premier lot en mer. variant : l'identifiant de la marchandise (data/goods.js).
  newGood: { title: 'Nouvelle marchandise', mood: 'good', loop: [4.8, 7.6], draw(g, t, o) { paintNewGood(g, t, o); } },
  // Un concurrent agrandit sa flotte : son navire passe dans les jumelles, à ses couleurs.
  // Variante 'kind/new' : navire neuf, escorté par un remorqueur qui lance ses jets d'eau.
  rivalship: {
    title: 'Un concurrent agrandit sa flotte', mood: 'info', loop: [2.6, 4.6],
    draw(g, t, o) {
      const [kind, extra] = (o.variant || 'box').split('/'), isNew = extra === 'new';
      g.drawImage(bands('sky-spy', ['#86bcd9', '#9cc9e1', '#b5d7ea', '#cfe6f1'], 56), 0, 0);
      cloud(g, 60 - t * 2, 18, 30); cloud(g, 140 - t * 2, 26, 24);
      R(g, 0, 53, W, 3, '#7d9aa6'); // côte au loin
      sea(g, t, DAY, 56);
      const ox = Math.round(Math.sin(t * 1.7) * 1.5), oy = Math.round(Math.cos(t * 1.3)); // les mains qui tiennent les jumelles
      // Son navire (le vrai modèle, à ses couleurs) entre par la droite, cap à gauche : l'étrave
      // est à gauche, la poupe et le sillage à droite. Neuf : coque propre ; d'occasion : rouillé.
      const sh = sceneShip(o, kind, { wear: isNew ? 0 : 0.5, laden: false, name: '' }); // cap à gauche : pas de nom à l'envers
      const sx = Math.round(100 - sh.len / 2 + 120 * (1 - ease(t / 2.4))), sy = 76 + Math.round(Math.sin(t * 2) * 0.6);
      const stern = sx + sh.len;
      for (let i = 0; i < 14; i++) { const k = ((t * 1.5 + i / 14) % 1); R(g, stern + 2 + k * 50, sy + 1 + Math.round(Math.sin(i * 2.1) * 2 * k), 3 + k * 4, 1, 'rgba(235,245,250,' + (0.8 * (1 - k)).toFixed(2) + ')'); }
      R(g, sx - 4, sy - 1, 5, 2, '#e8f1f8'); // moustache d'étrave
      sh.draw(g, sx, sy, { flip: true });
      const [jx, jy] = sh.at(sx, sy, sh.x(0.97), sh.deck(0.97), { flip: true });
      companyFlag(g, Math.round(jx), Math.round(jy) - 14, o.color, t, 1, 14); // son pavillon, à la proue
      if (sh.funnel) { const [fx, fy] = sh.at(sx, sy, sh.funnel[0], sh.funnel[1], { flip: true }); smoke(g, fx, fy, t, { n: 8, color: isNew ? '#d8dde2' : '#4a4a4a', alpha: 0.6, rise: 6, drift: 6, size: 3 }); }
      if (isNew) {
        for (let i = 0; i < 3; i++) { const k = ((t * 0.7 + i / 3) % 1), x = sx + k * sh.len; R(g, x, Math.round(sy + sh.rim(1 - k)) + 2, 3, 1, 'rgba(255,255,255,0.9)'); } // coque neuve qui brille
        // Remorqueur d'escorte et ses jets d'eau en arc.
        const tx = Math.min(stern - 12, sx + 40), ty = sy + 14;
        R(g, tx - 11, ty - 3, 24, 4, '#b8332c'); R(g, tx - 9, ty + 1, 20, 1, '#1d1d1d'); R(g, tx - 3, ty - 8, 8, 5, '#f4f4f4'); R(g, tx - 1, ty - 7, 4, 1, '#24323c'); R(g, tx, ty - 12, 2, 4, '#e3b33b');
        for (let j = 0; j < 2; j++) for (let i = 0; i < 16; i++) {
          const k = ((t * 1.2 + i / 16) % 1), dir = j ? 1 : -1;
          R(g, tx + 1 + dir * k * 30, ty - 12 - Math.sin(k * PI) * 22, 2, 2, 'rgba(235,246,252,' + (1 - 0.4 * k).toFixed(2) + ')');
        }
      }
      gulls(g, (t % 3) * 0.8, 2, [sx + sh.len / 2 + 20, 34], -1);
      // Les deux oculaires : tout ce qui sort des cercles est noir, bague de laiton, reflets.
      const r = 44, cA = 73 + ox, cB = 127 + ox, cy = 56 + oy;
      for (let y = 0; y < H; y++) {
        const dy = y + 0.5 - cy, inside = r * r - dy * dy;
        if (inside <= 0) { R(g, 0, y, W, 1, '#0b0d12'); continue; }
        const dx = Math.round(Math.sqrt(inside)), a0 = cA - dx, a1 = cA + dx, b0 = cB - dx, b1 = cB + dx;
        R(g, 0, y, a0, 1, '#0b0d12'); R(g, b1, y, W - b1, 1, '#0b0d12');
        if (a1 < b0) R(g, a1, y, b0 - a1, 1, '#0b0d12'); // entre les deux cercles, en haut et en bas
        R(g, a0, y, 2, 1, '#9a7a34'); R(g, b1 - 2, y, 2, 1, '#6e5624');
        if (a1 < b0) { R(g, a1 - 2, y, 2, 1, '#6e5624'); R(g, b0, y, 2, 1, '#9a7a34'); }
      }
      for (const c of [cA, cB]) for (let i = 0; i < 8; i++) { const a = -2.4 + i * 0.08; R(g, c + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6), 2, 1, 'rgba(255,255,255,0.35)'); }
    },
  },

  // Un équipage gagne un point de spécialité : sur le pont du navire (ses couleurs, son usure), le capitaine épingle une
  // médaille au premier de l'équipage, qui se range selon son niveau comme sur les portraits de l'onglet Équipage (choix du
  // propriétaire, 2026-11-29) ; tous sautent de joie, un casque vole, la sirène lâche sa vapeur. Variante : le niveau.
  crewxp: {
    title: 'Un équipage gagne en expérience', mood: 'good', loop: [3.4, 5.4],
    draw(g, t, o) {
      const A = artOf(o.ship?.art || o.ship?.type || 'caboteur'), lv = A.livery, wear = o.ship?.wear || 0;
      const level = Math.min(3, Math.max(0, +o.variant || 0)), dusk = level === 3; // les vieux briscards : à la tombée de la nuit
      if (dusk) {
        g.drawImage(bands('sky-dusk-deck', ['#43284a', '#73384f', '#a9504a', '#d3834f', '#e7a25c'], 62), 0, 0);
        disc(g, 168, 58, 9, '#f6c46a'); sea(g, t, DUSK.sea, 58, 58, 92);
      } else {
        g.drawImage(bands('sky-crew', ['#7fb6d6', '#97c6df', '#b2d5e8', '#cbe3ef'], 58), 0, 0);
        cloud(g, 130 - t * 2, 14, 30); cloud(g, 196 - t * 2, 30, 22);
        sea(g, t, DAY, 58, 58, 92);
      }
      gulls(g, t % 4, 2, [176, 34]);
      // La cheminée aux couleurs de la compagnie ; la sirène salue l'équipage d'un jet de vapeur.
      R(g, 12, 6, 16, 22, o.color); R(g, 12, 6, 16, 3, '#1b1b1b'); R(g, 26, 9, 2, 19, 'rgba(0,0,0,0.18)');
      smoke(g, 20, 4, t, { n: 8, color: '#9aa0a6', alpha: 0.5, rise: 5, drift: 5, size: 3 });
      const toot = (t - 2.3) / 1.4; // la vapeur sort du sifflet et file avec le vent
      if (toot > 0 && toot < 1) for (let i = 0; i < 7; i++) {
        const k = toot * 1.5 - i * 0.08;
        if (k > 0 && k < 1) disc(g, 30 + k * 22, 11 - k * 4 + (i % 2), 1 + Math.round(k * 3), `rgba(255,255,255,${(0.9 * (1 - k) ** 1.5).toFixed(2)})`);
      }
      R(g, 28, 11, 2, 2, '#b9bcc0'); // le sifflet
      // La passerelle, couleur du navire : vitres, porte, bouée ; des coulures de rouille selon l'usure.
      R(g, 0, 28, 42, 64, lv.house); R(g, 40, 28, 2, 64, 'rgba(0,0,0,0.14)'); R(g, 0, 28, 42, 2, 'rgba(255,255,255,0.5)');
      R(g, 0, 34, 40, 6, '#2a3240'); for (let x = 2; x < 40; x += 10) R(g, x, 35, 8, 4, dusk ? '#f3c46a' : '#9fc4d8');
      R(g, 4, 54, 12, 38, 'rgba(0,0,0,0.12)'); R(g, 5, 55, 10, 36, lv.house); disc(g, 10, 62, 3, '#3b4656'); disc(g, 10, 62, 2, '#6d8aa8');
      disc(g, 29, 60, 6, '#e4572e'); disc(g, 29, 60, 3, lv.house);
      R(g, 23, 59, 2, 2, '#f4f4f4'); R(g, 33, 59, 2, 2, '#f4f4f4'); R(g, 28, 54, 2, 2, '#f4f4f4'); R(g, 28, 64, 2, 2, '#f4f4f4');
      for (let i = 0; i < Math.round(wear * 6); i++) { const x = 3 + (hash(i, 7) % 36); R(g, x, 40, 1, 4 + (hash(i, 9) % 10), 'rgba(140,70,30,0.45)'); }
      // Bastingage et pavois de la couleur de la coque, puis le pont.
      R(g, 42, 74, W - 42, 2, '#eeeae0'); R(g, 42, 76, W - 42, 1, '#a9a596');
      for (let x = 50; x < W; x += 14) { R(g, x, 74, 2, 10, '#e2ddd0'); R(g, x + 2, 76, 1, 8, '#a9a596'); }
      R(g, 42, 84, W - 42, 8, lv.hull); R(g, 42, 84, W - 42, 1, 'rgba(255,255,255,0.25)');
      for (let i = 0; i < Math.round(wear * 8); i++) R(g, 46 + (hash(i, 3) % 150), 85, 1, 2 + (hash(i, 5) % 5), 'rgba(150,75,35,0.6)');
      R(g, 0, 92, W, H - 92, lv.deck || '#6c7a72'); R(g, 0, 92, W, 1, 'rgba(255,255,255,0.22)');
      for (let x = 0; x < W; x += 16) R(g, x, 100 + (x % 32 ? 0 : 6), 10, 1, 'rgba(0,0,0,0.12)');
      // L'équipage, trois fois plus grand, rangé selon son niveau (portraits de l'onglet Équipage).
      const K = 3, fy = 24, cheer = t > 2.3, beat = Math.floor(t * 4), crew = CREW_LINEUP[level];
      const x0 = 32, sp = 7;
      g.save(); g.scale(K, K);
      crew.forEach((kind, i) => {
        const x = x0 + i * sp, C = CREW_LOOK[kind], k = (beat + i) % 2, up = cheer && C.jumps && k ? -2 : 0;
        const dir = 1;
        const P = (dx, dy, w, hh, c) => R(g, dir > 0 ? x + dx : x + 2 - dx - w + 1, fy + dy, w, hh, c);
        const hatOff = cheer && kind === 'deck' && i === crew.lastIndexOf('deck') && flyingCap(g, x, fy - 1 + up, ((t - 2.4) % 2) / 1, C.hat, 9);
        laugher(g, x, fy, C.body, { hat: C.hat, legs: C.legs, mode: cheer && C.jumps ? 'cheer' : 'still', k, dir, bare: hatOff });
        if (C.epaulettes) { P(0, 2 + up, 1, 1, '#e3b33b'); P(2, 2 + up, 1, 1, '#e3b33b'); }
        if (C.spanner) { if (cheer) P(3, up, 1, 1, '#9aa3ab'); else P(3, 3, 1, 2, '#9aa3ab'); }
        if (C.binoculars && !cheer) P(-1, 3, 1, 2, '#2b2f33'); // les jumelles à la main (rangées pour applaudir)
        if (C.beard) P(1, 2 + up, 1, 1, '#d9d4c8');
      });
      // Le capitaine sort de la passerelle et vient épingler la médaille au premier de l'équipage.
      const cin = ease(clamp01(t / 1.4)), cx = Math.round(10 + cin * (x0 - 6 - 10));
      if (cin < 1) person(g, cx, fy, '#1d2f55', { hat: '#f4f4f4', step: Math.floor(t * 5) % 2 });
      else laugher(g, cx, fy, '#1d2f55', { hat: '#f4f4f4', mode: t > 1.5 && t < 2.1 ? 'reach' : 'still' });
      R(g, cx, fy + 2, 1, 1, '#e3b33b'); R(g, cx + 2, fy + 2, 1, 1, '#e3b33b'); // épaulettes
      const first = CREW_LOOK[crew[0]], fup = cheer && first.jumps && beat % 2 ? -2 : 0;
      if (t > 1.8) { R(g, x0 + 1, fy + 2 + fup, 1, 1, o.color); R(g, x0 + 1, fy + 3 + fup, 1, 1, '#e3b33b'); } // ruban et médaille
      g.restore();
      if (t > 2) glint(g, (x0 + 1) * K + 2, (fy + 3 + fup) * K + 1, t); // l'éclat de la médaille
      if (dusk) R(g, 0, 26, W, H - 26, 'rgba(90,45,80,0.16)'); // la lumière du soir sur le pont
    },
  },

  // Grands travaux (sim/works.js, note 'works') : le jour de l'ouverture, le film du chantier (ui/portworks.js) : chenal
  // dragué, port agrandi, terminal (selon la cale) ou nouveau commerce (selon la marchandise). variant : la note works.
  portWorks: { title: 'Grands travaux', mood: 'good', loop: [4.8, 7.6], draw(g, t, o) { paintPortWorks(g, t, o); } },
  // Un nouvel équipement arrive dans les chantiers (note 'newgear', une fois par partie) : son film (ui/equipscenes.js), sans texte.
  // variant : l'équipement ('ia', 'rotors', 'nanos').
  newGear: { title: 'Nouvel équipement', mood: 'good', loop: [4.8, 7.6], draw(g, t, o) { paintNewGear(g, t, o); } },
  // L'œil d'un ouragan passe près d'un port (variant 'tropical' | 'city', force 10 à 12, o.ship : le navire du joueur à quai).
  hurricanePort: { title: 'Ouragan sur le port', mood: 'bad', loop: [4.8, 7.6], draw(g, t, o) { paintHurricanePort(g, t, o); } },
  // Bagarre d'équipages à quai (variant 'win' | 'lose', o.ship : le vôtre, o.rival + o.rivalColor : celui du rival).
  brawl: { title: 'Bagarre sur le quai', mood: 'bad', loop: [5.6, 7.6], draw(g, t, o) { paintBrawl(g, t, o); } },
  // Le vote des actionnaires sur une offre de rachat (ui/votescene.js) : variant = { style 'hands' | 'balls' (joués l'un
  // après l'autre), yes, votes, buyer, target }.
  vote: { title: 'Le vote des actionnaires', mood: 'info', loop: VOTE_LOOP, draw(g, t, o) { paintVote(g, t, o); } },
  // Le pacte des actionnaires (ui/pactscene.js, regard A du propriétaire, 2026-12-19) : variant = { kind 'welcome' |
  // 'kept' | 'short' | 'broken' | 'makegood' | 'pick' | 'letter', me: { color, logo }, ships, more, pick: { row, col } }.
  // Chaque film tient sa dernière image (PACT_LENGTH) ; la règle du pacte les déclenchera.
  pact: { title: 'Le pacte des actionnaires', mood: 'info', loop: [8, 9.2], draw(g, t, o) { paintPact(g, t, o); } },
  // Les glaces reviennent : la neige tombe, la banquise gagne le port (variante 'sea' : le
  // passage du Nord-Est se referme sous les aurores, un ours polaire s'avance sur la glace).
  freeze: {
    title: 'Les glaces reviennent', mood: 'info', loop: [4.6, 6.6],
    draw(g, t, o) {
      const sea = o.variant === 'sea', p = ease((t - 0.6) / 3.6);
      const night = clamp01((t - 1) / 3);
      g.drawImage(bands('sky-winter', ['#6d7d8e', '#8796a5', '#a3afbb', '#bcc5cd'], 56), 0, 0);
      g.globalAlpha = night * 0.85; g.drawImage(bands('sky-polar', ['#07101f', '#0d1a30', '#15284a', '#22385c'], 56), 0, 0); g.globalAlpha = 1;
      if (sea && night > 0.5) { // aurore boréale
        for (let x = 0; x < W; x += 2) {
          const yy = 14 + Math.sin(x / 23 + t * 0.8) * 6 + Math.sin(x / 9 - t * 1.3) * 2;
          g.globalAlpha = (night - 0.5) * 1.2 * (0.5 + 0.5 * Math.sin(x / 31 + t));
          R(g, x, yy, 2, 10 + Math.sin(x / 13 + t) * 4, x % 6 ? '#5ff0a8' : '#9cf7c8');
        }
        g.globalAlpha = 1;
        stars(g, t, 18, 40);
      }
      sea_(g, t, { cols: ['#3e5566', '#35495a', '#2d3f4f', '#253545'], crest: '#7f97a8' }, 56);
      for (let y = 56; y < H; y++) { // la banquise avance depuis la côte (et se soude au large)
        const d = (y - 56) / (H - 56);
        if (sea) { if (p > 0.85) iceRow(g, y, 0, W, 9); } else {
          const edge = 200 - p * (250 + d * 40) + Math.sin(y * 0.9) * 4 + (hash(y, 75) % 5);
          iceRow(g, y, Math.max(0, edge), W, 3);
        }
      }
      if (sea && p <= 0.85) FLOES.forEach((f, k) => floe(g, f.x, f.y, f.r * (0.4 + p * 3.2) * (0.7 + (f.y - 56) / 80), k)); // plaques qui grossissent et se soudent
      if (!sea) snowyQuay(g, t, night > 0.3 ? 1 : 0);
      if (sea && t > 3.6) { const k = clamp01((t - 3.6) / 2.4); polarBear(g, 210 - k * 120, 82, Math.floor(t * 4) % 2); }
      snow(g, t, 40 + Math.round(p * 50), 12 + p * 6, 8 + p * 10);
      vignette(g, 'rgba(220,235,245,A)', 0.18 + p * 0.12);
    },
  },
  // Dégel : le soleil revient, la banquise se fend et part en plaques, les oies reviennent
  // (variante 'sea' : un brise-glace ouvre le passage du Nord-Est, un navire le suit).
  thaw: {
    title: 'Le dégel', mood: 'good', loop: [4.8, 6.8],
    draw(g, t, o) {
      const sea = o.variant === 'sea', p = ease((t - 0.8) / 3.6);
      g.drawImage(bands('sky-spring', ['#7fb6d6', '#9bc8e0', '#bcdcec', '#e3eef0'], 56), 0, 0);
      const sunY = 50 - ease(t / 2.5) * 26; // le soleil se lève
      disc(g, 150, sunY, 7, '#ffe48a'); disc(g, 150, sunY, 10, 'rgba(255,228,138,0.25)');
      sea_(g, t, DAY, 56);
      // La glace se fend, puis s'en va en plaques qui dérivent et fondent.
      if (p < 0.2) for (let y = 56; y < H; y++) iceRow(g, y, 0, W, 5);
      else FLOES.forEach((f, k) => {
        const q = (p - 0.2) / 0.8, depth = 0.7 + (f.y - 56) / 80;
        floe(g, f.x + q * (k % 2 ? 26 : -20) * depth, f.y + q * 3, f.r * 1.9 * depth * (1 - q * (sea ? 0.55 : 0.85)), k);
      });
      if (p < 0.35) for (let i = 0; i < 12; i++) { // fissures qui s'ouvrent
        const x = hash(i, 77) % W, y = 60 + hash(i, 78) % 50, L = Math.round(p * 60);
        line(g, x, y, x + L * Math.cos(i), y + L * 0.3 * Math.sin(i * 2), '#3e5566');
      }
      if (sea) {
        const k = clamp01((t - 1.2) / 4), bx = -30 + k * 150;
        for (let i = 0; i < 12; i++) R(g, bx - 30 - i * 6, 84 + Math.sin(i * 1.7 + t * 4) * 2, 4, 1, '#e8f3f8'); // chenal ouvert
        sceneShip(o, 'box', { far: 0.6 }).draw(g, bx - 24, 87); // un navire suit dans le chenal
        icebreaker(g, bx, 86);
      } else {
        snowyQuay(g, t, 0);
        for (let i = 0; i < 4; i++) R(g, 160 + i * 7, 51 + ((t * 3 + i) % 4), 1, 1, '#9fd0ec'); // le toit dégoutte
      }
      // Les oies sauvages reviennent, en V.
      if (t > 1.5) { const gx = 220 - ((t - 1.5) * 28) % 260; for (let i = 0; i < 7; i++) { const off = Math.abs(i - 3); R(g, gx + off * 5, 22 + off * 3 + (Math.floor(t * 5 + i) % 2), 3, 1, '#2b2f38'); } }
    },
  },
  // Votre navire pris par les glaces au port : la banquise l'enserre, la neige s'accumule sur
  // le pont, des stalactites pendent, un matelot déneige ; le givre gagne les bords de l'image.
  icecaught: {
    title: 'Pris par les glaces', mood: 'bad', loop: [4.4, 6.4],
    draw(g, t, o) {
      const p = ease((t - 0.5) / 3.2), lock = t > 3.6 && t < 3.9;
      const sh = sceneShip(o), bx = bowAt(sh, 104, 186), sx0 = bx - sh.len, wy = 81;
      g.drawImage(bands('sky-winter', ['#6d7d8e', '#8796a5', '#a3afbb', '#bcc5cd'], 56), 0, 0);
      sea_(g, t, { cols: ['#3e5566', '#35495a', '#2d3f4f', '#253545'], crest: '#7f97a8' }, 56, 56, 84);
      for (let y = 56; y < 84; y++) { // la glace se referme des deux côtés vers le navire
        const d = (y - 56) / 28, gap = (1 - p) * 70 * (0.5 + d);
        iceRow(g, y, 0, sx0 + 18 - gap + Math.sin(y) * 2, 1); iceRow(g, y, bx - 6 + gap - Math.sin(y * 1.3) * 2, W, 2);
      }
      const shake = lock ? Math.round(Math.sin(t * 60)) : 0;
      sh.draw(g, bx + shake, wy);
      for (let x = Math.max(0, Math.round(sx0)); x < bx - 2; x += 3) { // neige sur le pont, stalactites sous le liston
        const fr = sh.fr(x - bx), top = Math.round(wy + sh.deck(fr)), rim = Math.round(wy + sh.rim(fr));
        const hgt = Math.round(p * (1 + (hash(x, 79) % 3)));
        if (hgt) R(g, x + shake, top - hgt + 1, 3, hgt, ICE_C.snow);
        if (p > 0.4 && hash(x, 80) % 3 === 0) R(g, x + 1 + shake, rim + 2, 1, 1 + Math.round(p * (hash(x, 81) % 4)), '#cfe6f1');
      }
      if (p > 0.95) for (let y = 79; y < 84; y++) iceRow(g, y, Math.max(0, sx0 - 12), Math.min(W, bx + 12), 4); // le navire est soudé à la banquise
      quay(g, 84); R(g, 0, 84, W, 2, ICE_C.snow);
      // Un matelot déneige le pont à la pelle.
      const mx = Math.round(bx + sh.x(0.55)), my = stand(deckUnder(sh, bx, wy, mx + 1)), dig = Math.floor(t * 2.5) % 2;
      person(g, mx + shake, my, '#c0392b', { hat: '#2b2b30' });
      R(g, mx + 3 + shake, my + 2 + dig, 1, 4, '#6b4320'); R(g, mx + 3 + shake, my + 6 + dig, 2, 1, '#9aa3ab');
      if (dig) for (let i = 0; i < 4; i++) R(g, mx + 6 + i * 2 + shake, my - 1 - i, 1, 1, ICE_C.snow);
      snow(g, t, 70, 16, 12);
      // Givre qui gagne les bords et les coins de l'image.
      const f = clamp01((t - 1.8) / 2.2);
      for (let i = 0; i < 420 * f; i++) {
        const side = i % 4, k = hash(i, 82) % (side < 2 ? H : W);
        const corner = Math.min(k, (side < 2 ? H : W) - k) < 18 ? 2 : 1; // plus épais dans les coins
        const dpt = Math.floor(((hash(i, 83) % 100) / 100) ** 2 * 16 * corner * f);
        const [x, y] = side === 0 ? [dpt, k] : side === 1 ? [W - 1 - dpt, k] : side === 2 ? [k, dpt] : [k, H - 1 - dpt];
        R(g, x, y, 1, 1, dpt < 4 ? '#ffffff' : dpt < 9 ? '#e4f2f9' : '#c9e2ef');
      }
    },
  },

  // Incendie à bord : les flammes montent au milieu du pont, la fumée noircit le ciel, puis
  // l'équipage arrose et maîtrise le feu (la fumée blanchit).
  fire: {
    title: 'Incendie à bord !', mood: 'bad', loop: [5, 7],
    draw(g, t, o) {
      const I = t < 2.6 ? ease(t / 2) : Math.max(0.12, 1 - ease((t - 2.6) / 2.4) * 0.88);
      g.drawImage(bands('sky-fire', ['#140f20', '#22162a', '#3a1d30', '#5c2834'], 52), 0, 0);
      stars(g, t, 10, 24);
      sea_(g, t, NIGHT, 52);
      const sh = sceneShip(o), bx = bowAt(sh, 104), wy = 82;
      const fx = Math.round(bx + sh.x(0.6)), deck = deckUnder(sh, bx, wy, fx); // le feu, sur le pont avant
      for (let y = 84; y < 108; y += 2) { // reflet du feu sur l'eau
        g.globalAlpha = I * 0.45 * (1 - (y - 84) / 26);
        R(g, fx - 10 + Math.sin(t * 6 + y) * 3, y, 22 - (y - 84) * 0.5, 1, '#ff9a3c');
      }
      g.globalAlpha = 1;
      for (const [r, a] of [[26, 0.05], [18, 0.07], [11, 0.1]]) disc(g, fx, deck - 4, r * (0.6 + I * 0.5), `rgba(255,140,50,${(I * a).toFixed(3)})`); // lueur
      sh.draw(g, bx, wy);
      const spread = Math.max(2, Math.min(5, Math.round(sh.len / 20)));
      smoke(g, fx, deck - 14 - I * 4, t, { n: 16, color: I > 0.35 ? '#262626' : '#9aa0a6', alpha: 0.75, rise: 9, drift: 4, size: 4 + I * 3, life: 3 });
      for (let k = 0; k < spread; k++) flame(g, fx - (spread - 1) * 2.5 + k * 5, deck, t, (2 + I * 6) * (0.6 + (k % 2) * 0.4), k);
      // Les pompiers du bord : lances à incendie braquées sur le feu, de part et d'autre.
      const crew = [[Math.round(bx + sh.x(0.32)), 1], [Math.round(bx + sh.x(0.88)), -1]];
      for (const [x] of crew) person(g, x, stand(deckUnder(sh, bx, wy, x + 1)), '#e8a33a', { hat: '#c0392b' });
      if (t > 2.4) for (const [x0, dir] of crew) {
        const y0 = stand(deckUnder(sh, bx, wy, x0 + 1)) + 3, dx = Math.abs(fx - x0) - 2;
        for (let i = 0; i < 12; i++) { const k = (t * 1.6 + i / 12) % 1; R(g, x0 + 1 + dir * k * dx, y0 - Math.sin(k * PI) * 10 + k * (deck - 3 - y0), 1, 2, 'rgba(200,230,250,0.9)'); }
      }
      if (t > 3.2) smoke(g, fx, deck - 8, t, { n: 8, color: '#e8edf0', alpha: 0.45, rise: 7, drift: -3, size: 3, seed: 5 }); // vapeur
      vignette(g, 'rgba(120,30,10,A)', 0.25 + I * 0.2);
    },
  },
  // Abordage : dans la brume, votre navire et un autre se heurtent étrave contre étrave ;
  // étincelles, débris, tôle enfoncée, puis on dérive, une bouée flotte.
  collision: {
    title: 'Collision en mer !', mood: 'bad', loop: [4.4, 6.4],
    draw(g, t, o) {
      g.drawImage(bands('sky-fog', ['#9aa6ae', '#aab4bb', '#b9c2c8', '#c6ced3'], 52), 0, 0);
      sea_(g, t, { cols: ['#55707c', '#4b6672', '#425c68', '#3a525e'], crest: '#9db4bd' }, 52);
      const k = Math.min(t, 2) / 2, back = ease((t - 2) / 1.2) * (t > 2 ? 5 : 0);
      const shake = t > 2 && t < 2.5 ? Math.round(Math.sin(t * 70)) : 0;
      // Étrave contre étrave en x = 110 : le vôtre arrive de gauche, l'autre (un vraquier) de droite.
      const mine = sceneShip(o), other = sceneShip(o, 'bulk', { ship: null, type: 'vraquier_handy', color: '#5d6f85', wear: 0.3 });
      const ax = Math.round(108 - (1 - k) * 38 - back + shake), bx = Math.round(112 + (1 - k) * 38 + back - shake);
      other.draw(g, bx, 83, { flip: true });
      mine.draw(g, ax, 82);
      if (t > 2) { // tôles enfoncées aux deux étraves
        const ya = Math.round(82 + mine.rim(0.97)) + 2, yb = Math.round(83 + other.rim(0.97)) + 2;
        R(g, ax - 4, ya, 3, 3, '#1d1d1d'); R(g, ax - 6, ya + 2, 2, 2, '#3a3a3a');
        R(g, bx + 2, yb, 3, 3, '#1d1d1d');
      }
      if (t > 1.95 && t < 2.15) disc(g, 110, 74, 10, 'rgba(255,250,230,0.85)'); // le choc
      burst(g, 110, 74, (t - 2) / 0.9, 44, ['#ffd34d', '#ff8a3c', '#fff6c0'], 34, 30, 3); // étincelles
      burst(g, 110, 82, (t - 2.05) / 1.1, 24, ['#e8f3f8', '#b7d3e6'], 22, 18, 21); // gerbe d'eau
      burst(g, 110, 76, (t - 2) / 1.4, 10, ['#2b2b30', '#5b6068'], 16, 10, 9); // débris
      if (t > 2.6) { // bouée et débris qui flottent
        const bob = Math.round(Math.sin(t * 3));
        R(g, 118, 88 + bob, 5, 3, '#f07c1f'); R(g, 119, 89 + bob, 3, 1, '#3a525e');
        for (let i = 0; i < 4; i++) R(g, 98 + i * 7, 90 + ((i + Math.round(t)) % 2), 2, 1, '#3a3a3a');
      }
      for (let i = 0; i < 4; i++) { // nappes de brume qui passent
        const x = ((t * (5 + i) + i * 60) % (W + 80)) - 60;
        g.globalAlpha = 0.16; R(g, x, 40 + i * 14, 70, 4, '#eef2f4'); R(g, x + 12, 38 + i * 14, 40, 2, '#eef2f4'); R(g, x - 10, 44 + i * 14, 30, 2, '#eef2f4'); g.globalAlpha = 1;
      }
    },
  },
  // Échouement : le navire file vers la côte et touche les rochers au pied du phare ; il se
  // cabre, les embruns jaillissent, puis deux remorqueurs viennent le tirer de là.
  grounding: {
    title: 'Échouement', mood: 'bad', loop: [4.6, 6.6],
    draw(g, t, o) {
      g.drawImage(bands('sky-ground', ['#7fb0cc', '#94bfd6', '#acd0e2', '#c5dfec'], 52), 0, 0);
      sea_(g, t, DAY, 52);
      // Côte, falaise et phare à droite.
      R(g, 166, 46, 34, 40, '#7d7262'); R(g, 158, 58, 10, 28, '#8a7f6e'); R(g, 166, 46, 34, 3, '#6f8f4f');
      R(g, 182, 22, 6, 24, '#f4f4f4'); for (let y = 26; y < 46; y += 8) R(g, 182, y, 6, 3, '#c0392b');
      R(g, 181, 18, 8, 4, '#3c434c'); R(g, 183, 19, 4, 2, '#ffe48a');
      const beam = (t * 0.9) % 2 < 1;
      if (beam) cone(g, 185, 20, 120, 10, 120, 30, '#fff3b0', 0.18);
      // Le navire file vers les rochers (étrave en 136), se cabre au choc, puis les remorqueurs tirent.
      const sh = sceneShip(o), hit = 1.8, sail = Math.min(t, hit) / hit;
      const tug = clamp01((t - 2.8) / 1.6), pull = t > 4.4 ? Math.sin((t - 4.4) * 3) * 0.6 : 0;
      const bx = Math.round(40 + ease(sail) * 96 - tug * 3 + pull), ang = t > hit ? -0.07 * ease((t - hit) / 0.3) * (1 - tug * 0.3) * Math.min(1, 100 / sh.len) : 0;
      const shake = t > hit && t < hit + 0.4 ? Math.round(Math.sin(t * 70)) : 0;
      sh.draw(g, bx + shake, 82, { slope: ang });
      for (const [x, w, hh] of [[132, 8, 5], [140, 10, 7], [150, 9, 5], [126, 6, 3]]) { R(g, x, 86 - hh, w, hh, '#4a4f55'); R(g, x + 1, 86 - hh, w - 3, 1, '#6d747c'); } // rochers
      burst(g, 136, 80, (t - hit) / 1, 22, ['#e8f3f8', '#b7d3e6', '#ffffff'], 16, 24, 7); // embruns
      if (tug > 0) { // remorqueurs qui tirent la poupe vers le large
        const [px, py] = sh.at(bx, 82, -sh.len + 2, -4, { slope: ang });
        for (const [dx, dy] of [[-12, 86], [4, 92]]) {
          const tx = Math.max(12 + dx, px + dx) - (1 - tug) * 50;
          tugSide(g, tx, dy, -1);
          line(g, tx + 8, dy - 4, px, py, '#3c3c3c');
          for (let i = 0; i < 5; i++) R(g, tx - 12 - i * 4 - ((t * 20) % 4), dy + 1 + (i % 2), 3, 1, '#e8f3f8'); // l'hélice brasse
        }
      }
      gulls(g, t % 4, 2, [200, 30]);
    },
  },
  // Voie d'eau : une tôle fissurée cède, la cale se remplit (vue en coupe), le navire
  // s'enfonce un peu ; puis les pompes rejettent l'eau par-dessus bord.
  leak: {
    title: 'Voie d\'eau', mood: 'bad', loop: [4, 6],
    draw(g, t, o) {
      g.drawImage(bands('sky-leak', ['#8796a3', '#9aa7b2', '#adb8c1', '#bfc8cf'], 52), 0, 0);
      const SEAL = { cols: ['#4f6b78', '#46626f', '#3e5866', '#364f5c'], crest: '#93acb7' };
      sea_(g, t, SEAL, 52);
      const level = t < 2.5 ? ease(t / 2.5) * 0.7 : 0.7 - ease((t - 2.5) / 2) * 0.35; // eau dans la cale
      const sinkY = Math.round(level * 4), y = 82 + sinkY;
      const sh = sceneShip(o), bx = bowAt(sh, 104);
      sh.draw(g, bx, y);
      sea_(g, t, SEAL, 52, 84, H); // l'eau monte sur la coque
      // Vue en coupe de la cale, sur le flanc : l'eau entre par la fissure.
      const ww = Math.round(Math.max(18, Math.min(32, sh.len * 0.4))), wh = 13;
      const wx0 = Math.round(bx + sh.x(0.55) - ww / 2), wy0 = y - wh - 2;
      R(g, wx0 - 1, wy0 - 1, ww + 2, wh + 2, '#f4f4f4'); R(g, wx0, wy0, ww, wh, '#2b2f38');
      for (let i = 0; i * 8 + 8 <= ww; i++) R(g, wx0 + 3 + i * 8, wy0 + 2, 5, 5, '#6b4f2e'); // marchandise
      const wl = Math.round(wh * level);
      R(g, wx0, wy0 + wh - wl, ww, wl, 'rgba(70,140,190,0.85)'); R(g, wx0, wy0 + wh - wl, ww, 1, '#a9d3ea');
      line(g, wx0 + 2, wy0 + wh, wx0 + 4, wy0 + wh - 3, '#111'); line(g, wx0 + 4, wy0 + wh - 3, wx0 + 3, wy0 + wh - 5, '#111'); // fissure
      if (t < 3) for (let i = 0; i < 6; i++) { const k = (t * 2 + i / 6) % 1; R(g, wx0 + 3 + k * 8, wy0 + wh - 3 - Math.sin(k * PI) * 3, 1, 1, '#cfe8f5'); }
      if (t > 2.5) for (let j = 0; j < 2; j++) { // les pompes rejettent l'eau par-dessus bord
        const fr = 0.22 + j * 0.12, sx = Math.round(bx + sh.x(fr)), sy = Math.round(y + sh.rim(fr));
        for (let i = 0; i < 12; i++) { const k = (t * 1.4 + i / 12 + j * 0.5) % 1; R(g, sx - k * 16, sy + 1 + k * k * (y - sy + 2) - Math.sin(k * PI) * 4, 1, 2, 'rgba(210,235,248,0.9)'); }
      }
      vignette(g, 'rgba(20,40,60,A)', 0.2);
    },
  },
  // Avarie de machine : la cheminée tousse de la fumée noire, puis plus rien ; le navire dérive,
  // deux boules noires au mât (« navire non maître de sa manœuvre »), le mécanicien tape.
  breakdown: {
    title: 'Avarie de machine', mood: 'info', loop: [3.6, 5.6],
    draw(g, t, o) {
      g.drawImage(bands('sky-breakdown', ['#7fb6d6', '#97c6df', '#b2d5e8', '#cbe3ef'], 52), 0, 0);
      cloud(g, 40 - t * 2, 16, 30); cloud(g, 150 - t * 2, 24, 24);
      sea_(g, t, DAY, 52);
      const stop = ease(t / 2.2), bob = Math.round(Math.sin(t * 2) * 0.6);
      const sh = sceneShip(o), bx = bowAt(sh, 104), wy = 82 + bob, stern = bx - sh.len;
      for (let i = 0; i < 10; i++) { const k = (t * 1.5 + i / 10) % 1; g.globalAlpha = (1 - stop) * (1 - k); R(g, stern - 4 - k * 40, 83 + (i % 2), 5, 1, '#e8f3f8'); } // le sillage s'éteint
      g.globalAlpha = 1;
      sh.draw(g, bx, wy);
      if (t < 1.8 && sh.funnel) { // la machine tousse
        const fx = bx + sh.funnel[0], fy = wy + sh.funnel[1];
        for (let i = 0; i < 4; i++) { const k = ((t * 1.3 + i / 4) % 1); if (Math.floor(t * 3 + i) % 3) disc(g, fx + k * 8, fy - k * 14, 2 + k * 4, `rgba(30,30,30,${(0.8 * (1 - k)).toFixed(2)})`); }
      }
      if (t > 1.8) { // deux boules noires au mât de l'avant (« non maître de sa manœuvre »)
        const k = clamp01((t - 1.8) / 0.6), mx = Math.round(bx + sh.x(0.9)), base = deckUnder(sh, bx, wy, mx);
        R(g, mx, base - 18, 1, 18, '#6d747c');
        disc(g, mx, base - 12 - k * 4, 2, '#111'); disc(g, mx, base - 6 - k * 4, 2, '#111');
      }
      // Le mécanicien, au panneau de la salle des machines, tape au marteau.
      const ex = Math.round(bx + sh.x(0.45)), ey = stand(deckUnder(sh, bx, wy, ex + 1)), hammer = Math.floor(t * 4) % 2;
      person(g, ex, ey, '#2e4a7a', { hat: '#f4f4f4' });
      R(g, ex + 4, ey + 1 - hammer * 2, 1, 4, '#6b4320'); R(g, ex + 3, ey - hammer * 2, 3, 2, '#9aa3ab');
      if (!hammer) burst(g, ex + 6, ey + 5, (t * 4) % 1, 6, ['#ffd34d', '#fff6c0'], 6, 6, 11);
      R(g, ex + 7, ey + 4, 6, 3, '#3c434c'); R(g, ex + 8, ey + 5, 4, 1, '#1d1d1d'); // panneau ouvert
    },
  },
  // Panne des groupes frigorifiques : les voyants passent au rouge, le thermomètre grimpe,
  // la chaleur ondule au-dessus de la cargaison, un technicien se bat avec le tableau électrique.
  reefer: {
    title: 'Panne des groupes frigorifiques', mood: 'bad', loop: [3.6, 5.6],
    draw(g, t, o) {
      g.drawImage(bands('sky-reefer', ['#5aa0d0', '#78b4dc', '#9cc8e6', '#c2def0'], 52), 0, 0);
      disc(g, 30, 18, 8, '#ffe48a'); disc(g, 30, 18, 12, 'rgba(255,228,138,0.25)'); // soleil des tropiques
      sea_(g, t, DAY, 52);
      const sh = sceneShip(o), bx = bowAt(sh, 92, 158), wy = 82;
      sh.draw(g, bx, wy);
      const heat = ease(t / 3);
      const n = Math.max(2, Math.min(5, Math.floor((sh.len * 0.4) / 9))), x0 = Math.round(bx + sh.x(0.5));
      let topY = 99;
      for (let i = 0; i < n; i++) { // conteneurs frigorifiques sur le pont et leur voyant
        const x = x0 + i * 9 - (n > 3 ? 9 : 0), y0 = deckUnder(sh, bx, wy, x + 4) - 6;
        topY = Math.min(topY, y0);
        R(g, x, y0, 8, 6, '#f2f2ee'); R(g, x, y0, 8, 1, '#ffffff'); R(g, x + 1, y0 + 2, 6, 1, '#d4d4cc');
        const red = t > 0.8 + i * 0.15;
        R(g, x + 6, y0 + 4, 1, 1, red ? (Math.floor(t * 4 + i) % 2 ? '#ff3b30' : '#7a1f22') : '#4cd964');
      }
      for (let i = 0; i < 6; i++) { // la chaleur ondule
        const x = x0 - 6 + i * Math.max(4, n * 1.5), k = (t * 0.8 + i / 6) % 1;
        g.globalAlpha = heat * 0.5 * (1 - k); R(g, x + Math.sin(t * 5 + i) * 2, topY - 4 - k * 12, 3, 1, '#fff2c0');
      }
      g.globalAlpha = 1;
      // Thermomètre qui grimpe, du bleu au rouge.
      const tx = 172, top = 18, bot = 84;
      R(g, tx - 2, top, 6, bot - top, '#f4f4f4'); R(g, tx - 1, top + 1, 4, bot - top - 2, '#dfe6ea');
      disc(g, tx + 1, bot + 3, 6, '#f4f4f4');
      const lvl = 0.12 + heat * 0.78, col = heat < 0.4 ? '#3b8fd9' : heat < 0.7 ? '#e8a33a' : '#e0412b';
      R(g, tx, bot - (bot - top - 4) * lvl, 2, (bot - top - 4) * lvl + 2, col); disc(g, tx + 1, bot + 3, 4, col);
      for (let y = top + 6; y < bot; y += 8) R(g, tx + 4, y, 2, 1, '#8a9aa6');
      if (heat < 0.5) { g.globalAlpha = 1 - heat * 2; R(g, tx - 9, bot - 2, 5, 1, '#3b8fd9'); R(g, tx - 7, bot - 4, 1, 5, '#3b8fd9'); g.globalAlpha = 1; } // flocon qui s'efface
      // Le technicien au tableau électrique, entre deux étincelles.
      const ex = Math.round(bx + sh.x(0.3)), ey = stand(deckUnder(sh, bx, wy, ex + 1));
      R(g, ex - 8, ey, 6, 7, '#5b6470'); R(g, ex - 7, ey + 1, 4, 2, '#1d1d1d');
      person(g, ex, ey, '#2e4a7a', { hat: '#f2c230' });
      if (Math.floor(t * 3) % 3 === 0) burst(g, ex - 5, ey + 2, (t * 3) % 1, 7, ['#ffd34d', '#fff6c0', '#5fd3e8'], 7, 8, 13);
    },
  },

  // Saisie par un gang : la nuit, des voitures noires barrent le quai, des hommes armés montent
  // à bord, les feux du navire s'éteignent un à un.
  gang: {
    title: 'Navire aux mains d\'un gang', mood: 'bad', loop: [4, 6],
    draw(g, t, o) {
      g.drawImage(bands('sky-night-dark', ['#05070d', '#0b0f1c', '#121a2c', '#1a2438'], 50), 0, 0);
      stars(g, t, 8, 22);
      sea_(g, t, { cols: ['#141b2a', '#111726', '#0e1421', '#0b101b'], crest: '#3c4a66' }, 50, 50, 84);
      const sh = sceneShip(o), bx = 112, wy = 81;
      sh.draw(g, bx, wy);
      const off = Math.floor(clamp01((t - 2.2) / 1.6) * 5); // les hublots s'éteignent
      for (let i = 0; i < 5; i++) { const x = Math.round(bx + sh.x(0.2 + i * 0.07)); R(g, x, Math.round(wy + sh.rim(0.2 + i * 0.07)) + 2, 2, 2, i < off ? '#1a1f2a' : '#ffe48a'); }
      quay(g, 84); R(g, 0, 84, W, H - 84, 'rgba(0,0,0,0.5)');
      for (const [x, c] of [[140, '#0d0d10'], [170, '#111114']]) { // voitures noires, phares
        const k = ease(t / 1.4), cx = x + (1 - k) * 70;
        R(g, cx, 88, 26, 8, c); R(g, cx + 4, 83, 15, 6, '#16161a'); R(g, cx + 2, 96, 4, 3, '#000'); R(g, cx + 19, 96, 4, 3, '#000');
        R(g, cx - 1, 90, 2, 2, '#fff6c0'); cone(g, cx - 1, 91, cx - 40, 82, cx - 40, 100, '#fff6c0', 0.1);
      }
      const gx = Math.round(bx + sh.x(0.86)), gy = Math.round(wy + sh.rim(0.86)), foot = gx + (84 - gy);
      gangway(g, gx, gy, 84, '#5a4a32');
      // Pieds d'un homme en x : sur le quai, sur la passerelle, puis sur le pont.
      const feet = (x) => x >= foot ? 86 : x >= gx ? Math.min(86, 84 - (foot - x)) : deckUnder(sh, bx, wy, x);
      for (let i = 0; i < 4; i++) { // hommes armés qui montent à bord par la passerelle
        const k = ease(clamp01((t - 1 - i * 0.35) / 1.8)); if (k <= 0) continue;
        const x = Math.round(150 + (gx - 4 - i * 5 - 150) * k), y = stand(feet(x + 1));
        person(g, x, y, '#1b1b1f', { hat: '#111111', head: '#c99a74', step: k < 1 ? Math.floor(t * 6 + i) % 2 : 0 });
        line(g, x - 1, y + 3, x - 5, y + 5, '#6b6b6b'); // fusil
      }
      if (t > 3.2) for (let i = 0; i < 3; i++) { // l'équipage, mains en l'air
        const x = Math.round(bx + sh.x(0.45 + i * 0.06)), y = stand(deckUnder(sh, bx, wy, x + 1));
        person(g, x, y, '#e8e0d0', { hat: '#f4f4f4' }); R(g, x, y - 1, 1, 1, '#e8b98f'); R(g, x + 2, y - 1, 1, 1, '#e8b98f');
      }
      vignette(g, 'rgba(0,0,0,A)', 0.4);
    },
  },
  // Aide d'urgence : au petit matin, le navire décharge des caisses marquées d'un cœur ; la
  // foule attend, des bénévoles font la chaîne, les gens applaudissent.
  charity: {
    title: 'L\'aide d\'urgence est arrivée', mood: 'good', loop: [3.6, 5.6],
    draw(g, t, o) {
      g.drawImage(bands('sky-dawn', ['#f2b28a', '#f6c9a0', '#f4dcbc', '#e9e6d4'], 50), 0, 0);
      disc(g, 160, 44, 9, '#fff0b8');
      sea_(g, t, DAY, 50, 50, 84);
      const sh = sceneShip(o), bx = 108, wy = 81;
      sh.draw(g, bx, wy);
      quay(g, 84);
      // Les caisses passent de main en main, de la passerelle au tas sur le quai.
      const aidBox = (x, y) => { R(g, x, y, 7, 6, '#f4f1e6'); R(g, x, y, 7, 1, '#d8d3c6'); R(g, x + 2, y + 2, 1, 1, '#d6455a'); R(g, x + 4, y + 2, 1, 1, '#d6455a'); R(g, x + 2, y + 3, 3, 1, '#d6455a'); R(g, x + 3, y + 4, 1, 1, '#d6455a'); };
      const gx = Math.round(bx + sh.x(0.86)), gy = Math.round(wy + sh.rim(0.86)), foot = gx + (84 - gy);
      gangway(g, gx, gy, 84);
      const pile = Math.min(6, Math.floor(t * 1.5));
      for (let i = 0; i < pile; i++) aidBox(150 + (i % 3) * 8, 92 - Math.floor(i / 3) * 6);
      const k = (t * 1.2) % 1; aidBox(foot + k * (146 - foot), 84 - Math.sin(k * PI) * 4); // la caisse qui passe
      g.save(); g.scale(2, 2);
      for (const [x, c] of [[60, '#2e86c1'], [66, '#27ae60']]) person(g, x, 42, c, { hat: '#f4f4f4' }); // bénévoles
      [[84, '#c0392b'], [88, '#8e44ad'], [92, '#e67e22'], [96, '#2c3e50'], [99, '#16a085']].forEach(([x, c], i) => {
        const cheer = t > 2 ? Math.floor(t * 4 + i) % 2 : 0;
        person(g, x, 44 - cheer * 0.5, c); if (cheer) R(g, x - 0.5, 44, 1, 1, '#e8b98f');
      });
      g.restore();
      gulls(g, t % 4, 3, [200, 26]);
    },
  },
  ...WORLD_SCENES,
  ...HONOUR_SCENES,
  ...OFFICE_SCENES,
};

// Montre une scène dans une fenêtre, avec une croix de fermeture en haut à droite (clic sur
// l'image ou Échap ferment aussi). Renvoie la valeur du bouton choisi, null pour une fermeture.
// content : contenu riche à la place du texte ; clickClose : false pour une décision (un clic
// distrait sur l'image ne doit pas valoir réponse) ; ship : le navire de la partie (sceneShipOf),
// dessiné à son échelle à la place d'un modèle de remplacement.
// Le temps (choix du propriétaire, 2026-12-07) : la scène arrête le jeu et ne le relance plus d'elle-même. En bas à
// gauche, les boutons du temps de la barre du haut (❚❚ ▶ ▶▶ ▶▶▶, touches 1 à 3) la ferment et notent la vitesse
// choisie (app.sceneSpeed), appliquée quand la dernière fenêtre de la file se ferme (nextScene, main.js) ; la croix
// laisse le jeu en pause. next : une fenêtre suit toujours cette scène (colis livré → la paie, navire détourné → la
// rançon…) : pas de boutons du temps, la scène se ferme seule après un tour de son animation et la fenêtre s'ouvre.
// content peut être une fonction (close) => nœud : des choix dans le texte qui ferment la scène avec leur valeur.
export function showScene(app, kind, { title, text = '', content = null, color = '#c0392b', variant = null, force = null, ship = null, buttons = [], clickClose = true, next = false } = {}) {
  const S = SCENES[kind];
  if (!S) return Promise.resolve(null);
  return new Promise((resolve) => {
    // Certaines scènes (records, méfaits) sont dessinées en plus haute résolution et lissées ; crisp : plus
    // haute résolution sans lissage (le bureau en pixel art).
    const res = S.res || 1, smooth = res > 1 && !S.crisp;
    const canvas = h('canvas.scene-canvas', { class: smooth ? 'smooth' : '', width: W * res, height: H * res, 'aria-hidden': 'true' });
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = smooth;
    let done = false;
    const close = (v) => {
      if (done) return;
      done = true;
      document.removeEventListener('keydown', onKey, true);
      wrap.remove();
      resolve(v);
    };
    // Une vitesse choisie sous la scène : notée pour la fin de la file, ou appliquée tout de suite hors de la file.
    const pick = (v) => {
      if (app.sceneQueue?.length) app.sceneSpeed = v; else app.setSpeed?.(v);
      close(null);
    };
    const onKey = (e) => {
      if (!wrap.isConnected) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(null); return; }
      if (next) return;
      if (e.key >= '1' && e.key <= '3') { e.preventDefault(); e.stopPropagation(); pick(+e.key); }
      else if (e.key === ' ' && !e.target.closest?.('button, input, select, textarea')) { e.preventDefault(); e.stopPropagation(); pick(def); }
    };
    if (clickClose) canvas.addEventListener('click', () => close(null));
    else canvas.style.cursor = 'default';
    const def = app.defaultSpeed?.() || 1;
    const SPEEDS = [[0, '❚❚', 'Rester en pause', 'Pause'], [1, '▶', 'Repartir à la vitesse 1 (touche 1)', 'Vitesse 1'],
      [2, '▶▶', 'Repartir à la vitesse 2 (touche 2)', 'Vitesse 2'], [3, '▶▶▶', 'Repartir à la vitesse 3 (touche 3)', 'Vitesse 3']];
    const time = next ? null : h('div.speed.scene-speed', { role: 'group', 'aria-label': 'Vitesse du temps' }, SPEEDS.map(([v, label, tip, aria]) =>
      h('button', { type: 'button', class: [v === 0 ? 'active' : '', v === def ? 'default' : ''].filter(Boolean).join(' '), title: tip, 'aria-label': aria, onclick: () => pick(v) }, label)));
    if (time) app.sceneTimed = true;
    // La suite s'annonce : un mince trait qui se remplit le temps d'un tour de l'animation.
    const wait = S.loop ? S.loop[1] : 4;
    const bar = next ? h('div.scene-next', { title: 'La suite s\'ouvre d\'elle-même' }, [h('i', { style: `animation-duration: ${wait}s` })]) : null;
    const foot = time || buttons.length ? h('div.scene-foot', [time || h('span'),
      buttons.length ? h('div.dialog-buttons', buttons.map((b) => h('button.btn', { class: b.kind || '', onclick: () => close(b.value) }, b.label))) : null]) : null;
    const wrap = h('div.dialog-wrap.scene-wrap', { onclick: (e) => { if (e.target === wrap) close(null); } }, [
      h('div.dialog.wide.scene-dialog', { class: [S.mood, S.grand ? 'scene-grand' : ''].filter(Boolean).join(' ') }, [
        h('button.dialog-close', { title: next ? 'Passer' : 'Fermer (le jeu reste en pause)', 'aria-label': 'Fermer', onclick: () => close(null) }, '✕'),
        h('h2', title || S.title),
        h('div.scene', [canvas, bar, content ? h('div.scene-text', typeof content === 'function' ? content(close) : content) : text ? h('p.scene-text', text) : null]),
        foot,
      ]),
    ]);
    document.getElementById('dialogs').append(wrap);
    document.addEventListener('keydown', onKey, true);
    const t0 = performance.now();
    const frame = (now) => {
      if (!wrap.isConnected) { close(null); return; } // retirée autrement (bouton retour Android)
      let t = (now - t0) / 1000;
      if (next && t >= wait) { close(null); return; } // un tour d'animation : place à la fenêtre qui suit
      if (S.loop && t > S.loop[1]) t = S.loop[0] + ((t - S.loop[0]) % (S.loop[1] - S.loop[0]));
      g.setTransform(res, 0, 0, res, 0, 0);
      g.globalAlpha = 1;
      S.draw(g, t, { color, variant, force, ship });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    app.audio?.playScene?.(kind);
  });
}

// Préférence : illustrations des événements (oui par défaut).
export const scenesOn = () => readFlag(KEYS.scenes, true);
export const setScenesOn = (on) => writeFlag(KEYS.scenes, on);
// Préférence : la scène « un concurrent lance un navire » (oui par défaut). Choix du propriétaire : la scène garde une
// case « ne plus montrer » ; cochée, ces annonces arrivent en une ligne de nouvelles (réglable aussi dans le menu ☰).
export const rivalScenesOn = () => readFlag(KEYS.rivalScenes, true);
export const setRivalScenesOn = (on) => writeFlag(KEYS.rivalScenes, on);
// Préférence : la scène d'un point d'équipage (oui par défaut), même principe (choix du propriétaire, 2026-11-29) :
// case « ne plus montrer » sur la scène, ou menu ☰ ; coupée, le point n'est plus qu'une ligne du journal.
export const crewUpsOn = () => readFlag(KEYS.crewUps, true);
export const setCrewUpsOn = (on) => writeFlag(KEYS.crewUps, on);
// Préférence : la scène « le courtier a trouvé votre navire » (oui par défaut ; choix du propriétaire, 2026-11-29 : l'avis
// passait inaperçu). Case « ne plus montrer » dans la scène ; cochée, l'alerte revient en notification avec « Voir ».
export const brokerScenesOn = () => readFlag(KEYS.brokerScenes, true);
export const setBrokerScenesOn = (on) => writeFlag(KEYS.brokerScenes, on);
// Préférence : les scènes des événements du monde, du grand gel et du dégel (oui par défaut ; choix du propriétaire,
// 2026-11-30 : « garder seulement les scènes de mes navires »). Coupées, la nouvelle passe dans le fil, sans pause.
export const worldScenesOn = () => readFlag(KEYS.worldScenes, true);
export const setWorldScenesOn = (on) => writeFlag(KEYS.worldScenes, on);
// Préférence : la scène « une rivale veut racheter votre compagnie » (oui par défaut), jouée une fois par partie, à la
// première offre. Coupée, l'avis reste une notification (avec « Réagir »).
export const campaignScenesOn = () => readFlag(KEYS.campaignScenes, true);
export const setCampaignScenesOn = (on) => writeFlag(KEYS.campaignScenes, on);
// Préférence : le conseil maritime en scène (l'hémicycle pour choisir, la grande table pour une mesure annoncée), oui par défaut.
export const councilScenesOn = () => readFlag(KEYS.councilScenes, true);
export const setCouncilScenesOn = (on) => writeFlag(KEYS.councilScenes, on);
// Préférence : les petits films de votre entrepôt (oui par défaut). Coupée, l'avis reste une notification (avec « Entrepôt »).
export const depotScenesOn = () => readFlag(KEYS.depotScenes, true);
// Ouragan sur un de vos ports (port d'attache, entrepôt, navire à quai ou attendu : sim/hurricanes.js) : le film, ou la notification.
export const hurricaneScenesOn = () => readFlag(KEYS.hurricaneScenes, true);
export const setHurricaneScenesOn = (on) => writeFlag(KEYS.hurricaneScenes, on);
export const setDepotScenesOn = (on) => writeFlag(KEYS.depotScenes, on);
// Les variantes de la scène « Colis livré » (main.js en tire une au hasard, jamais deux fois de suite).
export const PAID_VARIANTS = ['quai', 'cafe', 'scooter', 'taxi'];
// Le gang présente une affaire noire : la voiture noire et le camion, ou le plan de cale ; au hasard, jamais deux fois de
// suite (choix du propriétaire 2026-12-09 : de la variété, comme pour les colis, car la scène revient souvent).
const DEAL_SCENES = ['deal', 'dealPlan'];
let lastDeal = null;
export function nextDeal() { const pool = DEAL_SCENES.filter((k) => k !== lastDeal); lastDeal = pool[Math.floor(Math.random() * pool.length)]; return lastDeal; }
export const darkNewsOn = () => readFlag(KEYS.darkNews, true);
export const setDarkNewsOn = (on) => writeFlag(KEYS.darkNews, on);
export const hostileScenesOn = () => readFlag(KEYS.hostileScenes, true);
export const setHostileScenesOn = (on) => writeFlag(KEYS.hostileScenes, on);
// Préférence : le film d'une bagarre d'équipage sur les quais (sim/brawl.js), oui par défaut. Coupée, une notification.
export const voteScenesOn = () => readFlag(KEYS.voteScenes, true);
export const setVoteScenesOn = (on) => writeFlag(KEYS.voteScenes, on);
export const brawlScenesOn = () => readFlag(KEYS.brawlScenes, true);
export const setBrawlScenesOn = (on) => writeFlag(KEYS.brawlScenes, on);
