// La confiance de la Mafia (sim/mafia.js, demandes du propriétaire 2026-12-10) : un film quand vos contacts reviennent
// avec du travail, et un film à chaque étoile gagnée dans une ville de gang, aux couleurs du pays (Iran, Venezuela,
// Russie, Corée du Nord) : ★1→2 Homme de confiance (le patron au feutre vous confie un téléphone), ★2→3 Associé (il vous
// présente au grand patron du pays, qui vous sert lui-même), ★3→4 De la famille (la place à la droite du grand patron, sa bague,
// toute la tablée trinque) ; et une étoile perdue (le patron vous tourne le dos). Le patron garde son feutre noir à ruban
// ambre : c'est le signe du gang sur la carte. L'étoile, en pixels fins, est celle des panneaux (ui/mafiastar.js).
import { W, H, R, clamp01, ease, bands, stars, sea, person, line, disc, vignette, hash } from './pixel.js';
import { PORTS } from '../data/ports.js';

const AMBER = '#d99a2b';
// Les couleurs de l'étoile des panneaux (STAR_COL de ui/mafiastar.js, recopiées : l'importer tirerait sim/mafia.js dans les scènes).
const STAR_COL = { fill: '#b4bdc2', shade: '#8a959b', light: '#f1f4f5', edge: '#5b3a8c', ink: '#4a2d75' };
// Le patron au feutre (le même que dans 'deal'). `nod` baisse la tête d'un pixel (le signe de tête) ; `back` : de dos.
function boss(g, x, y, step, t, hat = true, nod = 0, back = false) {
  x = Math.round(x); y = Math.round(y);
  const hy = y + nod;
  R(g, x, y + 2, 3, 3, '#2b2b30'); if (!back) R(g, x + 1, y + 2, 1, 1, '#e8e2d0'); R(g, x, y + 5, 3, 1, '#2b2b30');
  R(g, x, y + 6, 1, 1, '#1b1b1f'); R(g, x + 2, y + 6 + (step ? 1 : 0), 1, 1 - (step ? 1 : 0), '#1b1b1f');
  R(g, x + 1, hy + 1, 1, 1, back ? '#1a1410' : '#c99a74');
  if (hat) { R(g, x, hy - 2, 3, 1, '#111111'); R(g, x, hy - 1, 3, 1, AMBER); R(g, x - 1, hy, 5, 1, '#111111'); }
  else R(g, x + 1, hy, 1, 1, '#1a1410');
}
// Le grand patron, au-dessus de l'homme au feutre : un par pays (T.big, demande du propriétaire 2026-12-11), toujours
// un type, jamais une personne réelle. Iran : barbe blanche, costume crème, chapelet d'ambre ; Venezuela : cheveux
// gominés, moustache, guayabera blanche, grosse chaîne, cigare ; Russie : crâne rasé, cuir noir à col de
// fourrure, cigarette ; Corée du Nord : maigre, casquette, lunettes, veste grise, cigarette. Assis : jambes cachées.
function bigBoss(g, x, y, t, T, seated = false) {
  x = Math.round(x); y = Math.round(y);
  const B = T.big, ember = Math.floor(t * 2) % 3 !== 0;
  // La tête : crâne (cheveux, casquette ou crâne rasé), visage (lunettes), bas du visage (barbe, moustache)
  if (B.cap) { R(g, x + 1, y, 2, 1, B.cap); R(g, x + 3, y, 1, 1, B.cap); } else R(g, x + 1, y, 2, 1, B.bald ? B.skin : B.hair);
  if (B.bald) R(g, x + 1, y, 1, 1, '#f4d8bc'); // le reflet du crâne
  R(g, x + 1, y + 1, 2, 1, B.skin);
  if (B.glasses) R(g, x + 1, y + 1, 2, 1, '#c8d4dc');
  R(g, x + 1, y + 2, 2, 1, B.beard || B.skin); if (B.moustache) R(g, x + 1, y + 2, 2, 1, B.moustache);
  // Le corps : épaules larges (sauf le maigre), col, chaîne
  R(g, x, y + 3, 4, 3, B.suit); if (!B.thin) { R(g, x - 1, y + 3, 1, 2, B.suit); R(g, x + 4, y + 3, 1, 2, B.suit); }
  R(g, x + 1, y + 3, 2, 1, B.shirt); R(g, x + 3, y + 3, 1, 3, B.fold);
  if (B.fur) R(g, x - (B.thin ? 0 : 1), y + 3, B.thin ? 4 : 6, 1, B.fur);
  if (B.chain) R(g, x + 1, y + 4, 2, 1, '#f2c94c'); else if (!B.fur) R(g, x + 2, y + 4, 1, 1, '#f2c94c');
  // Ce qu'il tient : cigare, cigarette, chapelet
  if (B.hold === 'cigar') { R(g, x + 3, y + 2, 2, 1, '#7a4a2a'); if (ember) R(g, x + 5, y + 2, 1, 1, '#ff7a3a'); }
  else if (B.hold === 'cigarette') { R(g, x + 3, y + 2, 2, 1, '#eeeae0'); if (ember) R(g, x + 5, y + 2, 1, 1, '#ff7a3a'); if (Math.floor(t * 3) % 4 === 0) R(g, x + 5, y + 1, 1, 1, 'rgba(200,200,210,0.5)'); }
  else if (B.hold === 'beads') { const sw = Math.floor(t * 3) % 2; R(g, x + 4 + (B.thin ? 0 : 1), y + 4, 1, 1, '#d9902a'); R(g, x + 4 + (B.thin ? 0 : 1) + sw, y + 5, 1, 1, '#d9902a'); R(g, x + 4 + (B.thin ? 0 : 1), y + 6, 1, 1, '#a8661a'); }
  if (!seated) { R(g, x, y + 6, 1, 2, '#1b1b1f'); R(g, x + 3, y + 6, 1, 2, '#1b1b1f'); }
}
// Un verre (ou une tasse) près d'une main, levé de `up`.
function cup(g, x, y, c, up = 0) { R(g, x, y - up, 1, 2, c.glass); R(g, x, y + 1 - up, 1, 1, c.fill); }
function goon(g, x, y, step, skin = '#c99a74') {
  x = Math.round(x); y = Math.round(y);
  R(g, x + 1, y, 2, 1, '#1a1410'); R(g, x + 1, y + 1, 2, 1, skin);
  R(g, x, y + 2, 4, 4, '#17171b'); R(g, x + 1, y + 2, 2, 1, '#e8e2d0');
  R(g, x, y + 6, 1, 2 - (step ? 1 : 0), '#111114'); R(g, x + 3, y + 6, 1, 2, '#111114');
}
// La neige qui tombe (Russie).
function snowfall(g, t, n = 60, x0 = 0, x1 = W, y1 = H) {
  for (let i = 0; i < n; i++) {
    const x = x0 + ((hash(i, 11) % (x1 - x0)) + Math.round(Math.sin(t * 1.3 + i) * 3) + (x1 - x0)) % (x1 - x0), y = (hash(i, 12) % y1 + t * (8 + (i % 4) * 3)) % y1;
    R(g, x, Math.round(y), 1, 1, i % 3 ? '#f0f4f8' : '#c9d4e0');
  }
}
// La flamme d'une torchère (Venezuela) ou la fumée d'une cheminée (Russie, Corée du Nord).
function flare(g, x, y, t) { const f = Math.floor(t * 8) % 3; R(g, x, y - 3 - f, 2, 3 + f, '#ffb040'); R(g, x, y - 1, 2, 1, '#ffe08a'); disc(g, x + 1, y - 3, 6, 'rgba(255,160,60,0.12)'); }
function smoke(g, x, y, t, c = 'rgba(150,150,160,0.35)') { for (let i = 0; i < 4; i++) { const k = ((t * 0.5 + i / 4) % 1); R(g, Math.round(x + k * 10), Math.round(y - k * 14), 3 + Math.round(k * 3), 2, c); } }

// ---------- Les pays ----------
// Chaque pays : ciel, mer, quai, silhouette du port (skyline, avec t), bateau local, salon de l'Associé (room), théière ou
// cafetière (pot), boisson chaude (hot), verre du toast (drink), plats, lampions de la tablée, sol de la tablée, étagères
// et néon du bar des contacts, habit du grand patron. Russie : un seul thème pour ses cinq villes.
const ROOM = { wx: 128, ww: 48 };
// La fenêtre du salon : la ville dehors, découpée en rectangle (sauf l'Iran, en arc brisé).
function windowView(g, t, T, o, y0 = 16, y1 = 56) {
  const { wx, ww } = ROOM;
  g.save(); g.beginPath(); g.rect(wx, y0, ww, y1 - y0); g.clip();
  g.drawImage(bands(`sky-gang-${o.flag}`, T.sky, 70), 0, 0); stars(g, t, 4, 30); T.skyline(g, y1, '#1a1424', t);
  if (T.snow) snowfall(g, t, 20, wx, wx + ww, y1);
  g.restore();
}
const THEMES = {
  IR: {
    sky: ['#120f2a', '#2a1b3d', '#5a2c45', '#a24c3e', '#d98a48'], sea: { cols: ['#2a2440', '#221f38', '#1b1a30', '#151428'], crest: '#7a6a90' },
    quay: ['#3a3640', '#5a5662', '#332f38'], lamp: '#ffd27a',
    drink: { glass: '#f4e8d0', fill: '#b5541c' }, hot: { glass: '#f4e8d0', fill: '#b5541c' }, dish: ['#e8c040', '#f4f0e0', '#7a4a2a'],
    lights: ['#ffd27a'], lightEvery: 15, ground: ['#2a2028', '#4a3a40'], shelf: ['#b5541c', '#7a8a6a', '#d9b45a', '#9a4a5a'], neon: '#ff6fae',
    big: { hair: '#ececec', beard: '#ececec', skin: '#b8865e', suit: '#e6dcc3', shirt: '#2b2b30', fold: '#c9bc9e', hold: 'beads' }, seat: ['#2c4a7a', '#d9b45a'], table: '#5a3a22',
    skyline(g, y, c) { // les tours à vent (badgirs), les dômes
      for (const [x, w, h] of [[8, 10, 14], [22, 14, 9], [40, 8, 18], [52, 18, 10], [74, 9, 16], [88, 16, 8], [108, 10, 20], [124, 20, 11], [150, 8, 15], [162, 16, 9], [182, 10, 17]]) {
        R(g, x, y - h, w, h, c);
        if (w <= 10) for (let k = 1; k < w - 1; k += 2) R(g, x + k, y - h + 2, 1, 4, 'rgba(0,0,0,0.35)'); // les fentes de la tour
      }
      for (const x of [60, 132]) { disc(g, x, y - 10, 6, c); R(g, x - 1, y - 19, 1, 4, c); }
    },
    boat(g, x, y) { // un boutre : coque de bois relevée à l'avant, mât incliné
      R(g, x, y - 4, 30, 4, '#5a3a22'); R(g, x + 30, y - 7, 3, 4, '#5a3a22'); R(g, x + 33, y - 9, 2, 3, '#5a3a22'); R(g, x - 2, y - 6, 4, 3, '#5a3a22');
      R(g, x, y - 4, 30, 1, '#8a5a32'); line(g, x + 14, y - 4, x + 18, y - 26, '#3a2a1a'); line(g, x + 18, y - 26, x + 4, y - 12, '#3a2a1a');
    },
    pot(g, x, y, tilt) { if (tilt) { R(g, x + 1, y, 3, 2, '#c8963a'); R(g, x, y + 1, 1, 1, '#c8963a'); } else R(g, x, y + 1, 3, 2, '#c8963a'); }, // la théière de laiton
    room(g, t, T, o) { // le salon de thé : faïence bleue, fenêtre en arc brisé, tapis
      const { wx, ww } = ROOM, inArch = (x, y) => x >= wx && x < wx + ww && y >= 14 && y < 60 && (y >= 28 || Math.abs(x - wx - ww / 2) < (ww / 2) * Math.sqrt((y - 14) / 14));
      R(g, 0, 0, W, H, '#1f5a63');
      for (let y = 0; y < 70; y++) for (let x = 0; x < W; x++) {
        if (inArch(x, y)) continue;
        if (x % 10 === 0 || y % 10 === 0) R(g, x, y, 1, 1, '#2e7b84');
        else if (x % 10 === 5 && y % 10 === 5) { R(g, x - 1, y, 3, 1, '#d9b45a'); R(g, x, y - 1, 1, 3, '#d9b45a'); }
      }
      R(g, 0, 64, W, 6, '#163f46');
      windowView(g, t, T, o, 14, 60);
      for (let y = 0; y < 14; y++) { const half = Math.round((ww / 2) * Math.sqrt(y / 14)); R(g, wx, 14 + y, ww / 2 - half, 1, '#1f5a63'); R(g, wx + ww / 2 + half, 14 + y, ww / 2 - half, 1, '#1f5a63'); } // l'arc brisé
      R(g, wx - 2, 26, 2, 36, '#163f46'); R(g, wx + ww, 26, 2, 36, '#163f46'); R(g, wx + ww / 2 - 1, 16, 2, 44, '#163f46'); R(g, wx - 2, 60, ww + 4, 2, '#163f46');
      R(g, 0, 70, W, H - 70, '#7a2a2a');
      R(g, 30, 78, 140, 30, '#8e2f2f'); R(g, 34, 81, 132, 24, '#2c4a7a'); R(g, 38, 84, 124, 18, '#8e2f2f');
      for (let x = 42; x < 160; x += 8) R(g, x, 92, 3, 3, '#d9b45a');
      R(g, 60, 0, 1, 26, '#3a2a1a'); R(g, 57, 26, 7, 4, T.lamp); disc(g, 60, 30, 30, 'rgba(255,210,122,0.10)');
    },
  },
  VE: {
    sky: ['#1a1238', '#3a1f55', '#8a3a6a', '#e0604a', '#f6b04a'], sea: { cols: ['#3a2a55', '#2e2248', '#241c3c', '#1a1530'], crest: '#e08a6a' },
    quay: ['#4a3f38', '#62564c', '#41372f'], lamp: '#ffd27a',
    drink: { glass: '#e8dcc0', fill: '#c87a2a' }, hot: { glass: '#f4f0e8', fill: '#3a2416' }, dish: ['#e8c040', '#f4f0e0', '#c0502a'],
    lights: ['#ff6a4a', '#ffd24a', '#5ad0ff', '#7fe07a'], lightEvery: 9, ground: ['#3a2a22', '#5a4232'], shelf: ['#c87a2a', '#e8d8a0', '#7a3a1a', '#5a8a4a'], neon: '#5af08a',
    big: { hair: '#14100c', moustache: '#14100c', skin: '#a8724a', chain: true, suit: '#f0ece0', shirt: '#f0ece0', fold: '#d4ccb8', hold: 'cigar' }, seat: ['#c0903a', '#c0903a'], table: '#6a3a1e',
    skyline(g, y, c, t = 0) { // maisons basses, palmiers, la raffinerie et sa torchère au loin
      for (const [x, w, h] of [[0, 14, 7], [16, 10, 10], [30, 16, 6], [58, 12, 9], [72, 18, 7], [104, 12, 11], [120, 14, 6], [140, 10, 8]]) R(g, x, y - h, w, h, c);
      for (const x of [26, 52, 96, 136]) { // le tronc penché, les palmes qui retombent
        line(g, x, y, x + 3, y - 18, c); const tx = x + 3, ty = y - 18;
        for (const s of [-1, 1]) { line(g, tx, ty, tx + s * 5, ty - 3, c); line(g, tx + s * 5, ty - 3, tx + s * 10, ty + 2, c); line(g, tx, ty, tx + s * 4, ty + 1, c); line(g, tx + s * 4, ty + 1, tx + s * 7, ty + 6, c); }
        line(g, tx, ty, tx + 1, ty - 5, c); R(g, tx - 1, ty, 3, 2, c);
      }
      R(g, 158, y - 12, 30, 12, c); R(g, 162, y - 20, 4, 8, c); R(g, 170, y - 17, 6, 5, c); R(g, 182, y - 30, 2, 18, c); flare(g, 182, y - 30, t);
    },
    boat(g, x, y) { // un peñero : barque peinte, moteur hors-bord
      R(g, x, y - 4, 24, 4, '#d8d4c8'); R(g, x, y - 3, 24, 1, '#c0392b'); R(g, x + 24, y - 6, 3, 4, '#d8d4c8'); R(g, x + 27, y - 7, 2, 2, '#d8d4c8');
      R(g, x - 3, y - 7, 3, 5, '#2a2a2a'); R(g, x - 2, y - 2, 1, 3, '#2a2a2a'); R(g, x + 6, y - 5, 12, 1, '#2f6fa8');
    },
    pot(g, x, y, tilt) { if (tilt) { R(g, x + 1, y, 3, 2, '#b8bcc4'); R(g, x, y + 1, 1, 1, '#b8bcc4'); R(g, x + 4, y, 1, 1, '#222'); } else { R(g, x, y, 2, 3, '#b8bcc4'); R(g, x + 2, y + 1, 1, 1, '#222'); } }, // la cafetière
    room(g, t, T, o) { // la véranda : murs ocre, soubassement vert, volets bleus ouverts, tomettes, ventilateur
      R(g, 0, 0, W, 70, '#d08a4a'); R(g, 0, 44, W, 26, '#3f7a6a'); R(g, 0, 44, W, 1, '#2f5a4e');
      const { wx, ww } = ROOM;
      windowView(g, t, T, o);
      R(g, wx - 2, 14, ww + 4, 2, '#8a5a32'); R(g, wx - 2, 56, ww + 4, 2, '#8a5a32'); R(g, wx + ww / 2 - 1, 16, 2, 40, '#8a5a32');
      for (const sx of [wx - 14, wx + ww + 2]) { R(g, sx, 16, 12, 40, '#2f6fa8'); for (let y = 18; y < 54; y += 3) R(g, sx + 1, y, 10, 1, '#25588a'); }
      for (let y = 70; y < H; y += 8) for (let x = 0; x < W; x += 8) R(g, x, y, 8, 8, ((x + y) / 8) % 2 ? '#a8502e' : '#93442a');
      const k = Math.floor(t * 10) % 2; R(g, 60, 0, 1, 8, '#3a2a1a'); R(g, 58, 8, 5, 2, '#3a2a1a'); R(g, k ? 46 : 52, 9, k ? 29 : 17, 1, '#6a4a2a');
      R(g, 59, 10, 3, 3, T.lamp); disc(g, 60, 14, 26, 'rgba(255,210,122,0.09)');
    },
  },
  RU: {
    sky: ['#0e1428', '#1c2a4a', '#3a4a6e', '#7a7a9a', '#c9a0a8'], sea: { cols: ['#1a2236', '#151c2e', '#111727', '#0d121f'], crest: '#a8b8d8' },
    quay: ['#c9d0da', '#e8eef4', '#aab4c0'], lamp: '#ffd9a0', snow: true,
    drink: { glass: '#dfe8ef', fill: '#f4f8fb' }, hot: { glass: '#b8bcc4', fill: '#a0461c' }, dish: ['#c0302a', '#f0e8d0', '#6a7a3a'],
    lights: ['#ffd9a0'], lightEvery: 15, ground: ['#c9d0da', '#e8eef4'], braziers: true, shelf: ['#dfe8ef', '#a0461c', '#6a7a3a', '#c0302a'], neon: '#5aa8ff',
    big: { bald: true, skin: '#e0b896', suit: '#1e1e22', shirt: '#1e1e22', fold: '#2e2e34', fur: '#8a7a68', hold: 'cigarette' }, seat: ['#6a1f2a', '#6a1f2a'], table: '#4a2e1c', samovar: true,
    skyline(g, y, c, t = 0) { // barres d'immeubles aux fenêtres éclairées, grues du port, cheminée qui fume ; neige sur les toits
      for (const [x, w, h] of [[0, 18, 22], [22, 26, 14], [52, 14, 26], [100, 24, 18], [128, 16, 24], [176, 24, 16]]) {
        R(g, x, y - h, w, h, c); R(g, x, y - h, w, 1, '#d8e0ea');
        for (let wy = y - h + 3; wy < y - 2; wy += 3) for (let wx = x + 2; wx < x + w - 1; wx += 3) if (hash(wx, wy) % 4 === 0) R(g, wx, wy, 1, 1, '#ffd9a0');
      }
      for (const x of [74, 88]) { R(g, x, y - 22, 2, 22, c); line(g, x + 1, y - 22, x + 14, y - 30, c); line(g, x + 14, y - 30, x + 14, y - 24, c); }
      R(g, 156, y - 32, 4, 32, c); smoke(g, 156, y - 34, t, 'rgba(200,205,215,0.30)');
    },
    boat(g, x, y) { // un remorqueur : coque sombre, timonerie blanche, cheminée rouge
      R(g, x, y - 5, 26, 5, '#3a1a1a'); R(g, x + 26, y - 7, 3, 5, '#3a1a1a'); R(g, x, y - 5, 26, 1, '#5a2a2a');
      R(g, x + 8, y - 11, 10, 6, '#d8dde3'); for (let k = 0; k < 3; k++) R(g, x + 9 + k * 3, y - 10, 2, 2, '#ffd9a0');
      R(g, x + 12, y - 15, 3, 4, '#c0302a'); R(g, x + 12, y - 16, 3, 1, '#111'); R(g, x + 3, y - 3, 2, 2, '#1a1a1a'); R(g, x + 20, y - 3, 2, 2, '#1a1a1a');
    },
    pot(g, x, y, tilt) { if (tilt) { R(g, x + 1, y, 3, 2, '#e8eef6'); R(g, x, y + 1, 1, 1, '#e8eef6'); R(g, x + 2, y, 1, 1, '#2f5aa8'); } else { R(g, x, y, 3, 2, '#e8eef6'); R(g, x + 1, y, 1, 1, '#2f5aa8'); } }, // la théière, sur le samovar
    room(g, t, T, o) { // la salle : papier peint vert, boiseries, un tapis au mur derrière le grand patron, rideaux lourds, parquet
      R(g, 0, 0, W, 70, '#2f4a3a');
      for (let y = 3; y < 44; y += 6) for (let x = (y % 12 ? 3 : 0); x < W; x += 6) R(g, x, y, 1, 1, '#3f5f4a');
      R(g, 0, 44, W, 26, '#4a2e1c'); for (let x = 0; x < W; x += 14) R(g, x, 46, 1, 24, '#3a2416'); R(g, 0, 44, W, 2, '#5e3b24');
      R(g, 104, 8, 46, 36, '#d9b45a'); R(g, 106, 10, 42, 32, '#8a2a2a'); R(g, 112, 16, 30, 20, '#2c3a6a'); R(g, 120, 22, 14, 8, '#8a2a2a');
      for (let x = 108; x < 148; x += 4) { R(g, x, 12, 2, 2, '#d9b45a'); R(g, x, 38, 2, 2, '#d9b45a'); }
      const wx = 12, ww = 40; g.save(); g.beginPath(); g.rect(wx, 12, ww, 38); g.clip();
      g.drawImage(bands(`sky-gang-${o.flag}`, T.sky, 70), 0, 0); T.skyline(g, 50, '#1a1424', t); snowfall(g, t, 18, wx, wx + ww, 50); g.restore();
      R(g, wx - 2, 10, ww + 4, 2, '#3a2416'); R(g, wx + ww / 2 - 1, 12, 2, 38, '#3a2416'); R(g, wx - 2, 50, ww + 4, 2, '#3a2416');
      R(g, wx - 8, 8, 9, 50, '#6a1f2a'); R(g, wx + ww - 1, 8, 9, 50, '#6a1f2a'); for (const cx of [wx - 6, wx + ww + 1]) R(g, cx, 8, 1, 50, '#4e1620');
      for (let y = 70; y < H; y += 4) for (let x = (y / 4) % 2 ? 0 : 4; x < W; x += 8) R(g, x, y, 7, 1, '#5a3e28');
      R(g, 0, 70, W, 1, '#3a2416'); R(g, 0, 71, W, H - 71, 'rgba(106,74,48,0.6)');
      R(g, 76, 0, 1, 18, '#3a2a1a'); R(g, 70, 18, 13, 5, '#e08a3a'); R(g, 72, 23, 9, 1, '#f0b060'); disc(g, 76, 26, 30, 'rgba(255,200,140,0.10)');
    },
  },
  KP: {
    sky: ['#141618', '#22262a', '#34393e', '#4a4f52', '#6a6a66'], sea: { cols: ['#25292c', '#202427', '#1b1e21', '#161a1c'], crest: '#5a6066' },
    quay: ['#5a5a58', '#6e6e6a', '#4e4e4c'], lamp: '#e8d8a0',
    drink: { glass: '#d8e8dc', fill: '#eef6ee' }, hot: { glass: '#e8e4d8', fill: '#b8803a' }, dish: ['#c0302a', '#f0ece0', '#6a8a3a'],
    lights: ['#e8d8a0'], lightEvery: 30, ground: ['#3a3a38', '#4e4e4a'], shelf: ['#d8e8dc', '#6a8a6a', '#b8803a', '#9a9a90'], neon: '#ffb070',
    big: { cap: '#3e443e', skin: '#d0a882', glasses: true, thin: true, suit: '#6a6e66', shirt: '#d8d8d0', fold: '#5a5e56', hold: 'cigarette' }, seat: ['#8a3a3a', '#3a5a8a'], table: '#5a3a22',
    skyline(g, y, c, t = 0) { // blocs de béton, rares fenêtres éclairées, cheminées, une grue ; la brume
      for (const [x, w, h] of [[0, 22, 12], [26, 30, 18], [62, 16, 10], [96, 28, 20], [130, 18, 12], [160, 34, 16]]) {
        R(g, x, y - h, w, h, c);
        for (let wy = y - h + 3; wy < y - 2; wy += 4) for (let wx = x + 2; wx < x + w - 1; wx += 4) if (hash(wx, wy) % 11 === 0) R(g, wx, wy, 1, 1, '#e8d8a0');
      }
      for (const x of [84, 90]) R(g, x, y - 28, 3, 28, c); smoke(g, 84, y - 30, t, 'rgba(120,120,120,0.30)');
      R(g, 146, y - 26, 2, 26, c); line(g, 147, y - 26, 132, y - 32, c);
      R(g, 0, y - 6, W, 6, 'rgba(150,150,150,0.10)');
    },
    boat(g, x, y) { // un bateau de pêche en bois : petite timonerie, mât à lampes
      R(g, x, y - 4, 24, 4, '#3a4a5a'); R(g, x + 24, y - 6, 3, 4, '#3a4a5a'); R(g, x, y - 4, 24, 1, '#5a6a7a');
      R(g, x + 4, y - 9, 7, 5, '#8a8a80'); R(g, x + 5, y - 8, 2, 2, '#e8d8a0'); R(g, x + 16, y - 20, 1, 16, '#2a2a2a');
      for (let k = 0; k < 4; k++) R(g, x + 15 + (k % 2) * 2, y - 18 + k * 3, 1, 1, '#e8d8a0');
    },
    pot(g, x, y, tilt) { if (tilt) { R(g, x + 1, y, 3, 2, '#a8acb4'); R(g, x, y + 1, 1, 1, '#a8acb4'); } else { R(g, x, y + 1, 3, 2, '#a8acb4'); R(g, x + 1, y, 1, 1, '#a8acb4'); } }, // la bouilloire d'alu
    room(g, t, T, o) { // la pièce : murs vert pâle, soubassement vert sombre, rideau de dentelle, sol de papier jaune, néon blanc
      R(g, 0, 0, W, 70, '#b8c9a8'); R(g, 0, 46, W, 24, '#4f6b52'); R(g, 0, 46, W, 1, '#3f5742');
      const { wx, ww } = ROOM;
      windowView(g, t, T, o, 18, 52);
      R(g, wx - 2, 16, ww + 4, 2, '#e8e4d8'); R(g, wx - 2, 52, ww + 4, 2, '#e8e4d8'); R(g, wx + ww / 2 - 1, 18, 2, 34, '#e8e4d8');
      for (let y = 18; y < 52; y += 2) for (let x = wx + (y % 4 ? 0 : 1); x < wx + 12; x += 2) { R(g, x, y, 1, 1, 'rgba(255,255,255,0.55)'); R(g, x + ww - 12, y, 1, 1, 'rgba(255,255,255,0.55)'); }
      R(g, 0, 70, W, H - 70, '#c9a85a'); for (let y = 70; y < H; y += 10) R(g, 0, y, W, 1, '#b8984a'); for (let x = 0; x < W; x += 16) R(g, x, 70, 1, H - 70, '#b8984a');
      const fl = Math.floor(t * 7) % 23 === 0; R(g, 40, 4, 40, 2, fl ? '#9aa4ae' : '#eef6ff'); if (!fl) disc(g, 60, 10, 34, 'rgba(220,235,255,0.10)');
    },
  },
};
const themeOf = (flag) => THEMES[flag] || THEMES.IR;

// ---------- L'étoile ----------
// La grande étoile est en pixels fins (demande du propriétaire : elle doit aller avec les deux styles de navires) : la
// scène se peint sur une toile ×3 (`res: 3, crisp`), le décor en gros blocs, l'étoile pixel par pixel de cette toile.
const FINE = 3, STAR_N = 45;
// Le tracé de l'étoile (45 × 45 pixels fins), calculé une fois : 0 dehors, 1 contour, 2 face claire, 3 face sombre.
const STAR_FINE = (() => {
  const c = (STAR_N - 1) / 2, Ro = 21.4, Ri = 8.9, pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? Ri : Ro; pts.push([c + r * Math.cos(a), c + 1 + r * Math.sin(a)]); }
  const inside = (x, y) => { let k = false; for (let i = 0, j = 9; i < 10; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) k = !k; } return k; };
  const m = [];
  for (let y = 0; y < STAR_N; y++) { m.push([]); for (let x = 0; x < STAR_N; x++) {
    if (!inside(x + 0.5, y + 0.5)) { m[y].push(0); continue; }
    // Chaque branche : moitié gauche éclairée, moitié droite dans l'ombre (le relief d'une étoile de métal)
    const ang = Math.atan2(y + 0.5 - c - 1, x + 0.5 - c) + Math.PI / 2, arm = Math.round(ang / (Math.PI * 2 / 5)) * (Math.PI * 2 / 5);
    m[y].push(Math.sin(ang - arm) < 0 ? 2 : 3);
  } }
  return m.map((r, y) => r.map((v, x) => v || !([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => m[y + dy]?.[x + dx] > 1)) ? v : 1));
})();
// Les chiffres du niveau, 7 × 10 pixels fins, dans l'étoile (comme sur les panneaux et la carte).
const DIGITS = {
  1: ['...##..', '..###..', '.####..', '...##..', '...##..', '...##..', '...##..', '...##..', '...##..', '.######'],
  2: ['.#####.', '##...##', '.....##', '.....##', '....##.', '...##..', '..##...', '.##....', '##.....', '#######'],
  3: ['######.', '.....##', '.....##', '....##.', '..####.', '.....##', '.....##', '.....##', '##...##', '.#####.'],
  4: ['....##.', '...###.', '..####.', '.##.##.', '##..##.', '#######', '....##.', '....##.', '....##.', '....##.'],
};
// La grande étoile en haut : le chiffre passe de `from` à `to` à l'instant `at`, avec un éclat ; une étoile perdue
// (`lost`) se fend, ternit et perd son chiffre d'un cran (plus de chiffre à 0).
const CRACK = [[22, 1], [20, 9], [25, 16], [19, 24], [24, 32], [21, 43]];
function starBadge(g, t, from, to, at, lost = false) {
  const on = t >= at, dim = lost && on;
  R(g, W / 2 - 10, 1, 20, 19, 'rgba(10,8,18,0.6)');
  g.save(); g.scale(1 / FINE, 1 / FINE);
  const x0 = (W / 2) * FINE - (STAR_N - 1) / 2, y0 = 10 * FINE - (STAR_N - 1) / 2 - 1;
  const COL = dim ? [null, '#4a3a5a', '#a4aaaf', '#7a8085', '#989ea3', '#6e7479'] : [null, STAR_COL.edge, STAR_COL.light, STAR_COL.fill, '#dde2e5', STAR_COL.shade];
  STAR_FINE.forEach((r, y) => r.forEach((v, x) => { if (v) R(g, x0 + x, y0 + y, 1, 1, v > 1 && y > 25 ? COL[v + 2] : COL[v]); }));
  const n = on ? to : from, d = DIGITS[n], dx = x0 + 19, dy = y0 + 18;
  if (d) d.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') R(g, dx + x, dy + y, 1, 1, dim ? '#3a3046' : STAR_COL.ink); }));
  if (dim) { // la fêlure, et des éclats qui tombent
    for (let i = 1; i < CRACK.length; i++) { const [ax, ay] = CRACK[i - 1], [bx, by] = CRACK[i]; for (let k = 0; k <= 8; k++) R(g, x0 + Math.round(ax + (bx - ax) * k / 8), y0 + Math.round(ay + (by - ay) * k / 8), 1, 1, '#1a1424'); }
    if (t < at + 1) for (let i = 0; i < 5; i++) R(g, x0 + 14 + i * 4, y0 + 30 + Math.round((t - at) * (40 + i * 9)), 2, 2, `rgba(168,174,180,${(1 - (t - at)).toFixed(2)})`);
  } else if (on && t < at + 0.8) { // l'éclat : huit rayons qui s'écartent
    const k = (t - at) / 0.8, cx = x0 + 22, cy = y0 + 23, r = Math.round(26 + k * 24), a = (1 - k).toFixed(2);
    for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4; R(g, Math.round(cx + Math.cos(an) * r) - 1, Math.round(cy + Math.sin(an) * r) - 1, 2, 2, `rgba(255,255,255,${a})`); }
  }
  if (on && !dim && Math.floor(t * 3) % 4 === 0) { R(g, x0 + 16, y0 + 13, 1, 3, '#ffffff'); R(g, x0 + 15, y0 + 14, 3, 1, '#ffffff'); } // le reflet qui brille
  g.restore();
}

const PHONE_IN = 1.4, PHONE_OUT = 2.7;
// ★1 → ★2 : le gros plan, la main du patron tend un téléphone jetable, un seul contact à l'écran ; la vôtre le prend.
function phoneClose(g, t, T) {
  R(g, 0, 0, W, H, '#17141f');
  for (const [x, y, r] of [[30, 26, 14], [150, 18, 10], [178, 70, 16], [70, 90, 12]]) disc(g, x, y, r, 'rgba(255,210,122,0.10)'); // les lampes floues
  const k = ease(clamp01((t - PHONE_IN - 0.15) / 0.4)), take = ease(clamp01((t - PHONE_IN - 0.75) / 0.45));
  const px = Math.round(150 - 52 * k - 40 * take), py = 44;
  // La manche du patron (de la droite), qui repart une fois le téléphone pris
  const bx = Math.round(px + 12 + 40 * take * take);
  R(g, bx + 12, 58, W, 26, '#2b2b30'); R(g, bx + 10, 58, 3, 26, '#e8e2d0'); R(g, bx - 2, 60, 13, 16, '#c99a74');
  // La main du capitaine (de la gauche)
  const cx = Math.round(-80 + (px - 15 + 80) * ease(clamp01((t - PHONE_IN - 0.45) / 0.35)));
  R(g, cx - 200, 64, 200, 24, '#1d2f55'); R(g, cx, 64, 3, 24, '#f4f4f4'); R(g, cx + 3, 66, 12, 14, '#e8b98f');
  // Le téléphone : coque, antenne, écran vert avec un seul contact, clavier
  disc(g, px + 8, py + 8, 16, 'rgba(127,211,106,0.12)');
  R(g, px, py, 16, 30, '#2a2f38'); R(g, px, py, 16, 1, '#4a5260'); R(g, px, py, 1, 30, '#4a5260'); R(g, px + 12, py - 5, 2, 5, '#2a2f38');
  R(g, px + 6, py + 1, 4, 1, '#111318');
  R(g, px + 2, py + 3, 12, 9, '#7fd36a'); R(g, px + 2, py + 3, 12, 1, '#a8e894');
  disc(g, px + 8, py + 6, 1.6, '#2f5a2a'); R(g, px + 5, py + 8, 6, 2, '#2f5a2a'); R(g, px + 3, py + 10, 10, 1, '#5fae52');
  if (Math.floor(t * 4) % 2) R(g, px + 12, py + 4, 1, 1, '#2f5a2a'); // l'appel qui clignote
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) R(g, px + 2 + c * 4, py + 14 + r * 4, 3, 2, r === 0 && c === 0 ? '#7fd36a' : '#b8bcc4');
  // Les doigts par-dessus la coque
  if (take < 0.6) { R(g, bx - 3, 62, 3, 3, '#c99a74'); R(g, bx - 3, 67, 3, 3, '#c99a74'); }
  if (take > 0.3) { R(g, px - 2, 66, 4, 3, '#e8b98f'); R(g, px - 2, 71, 4, 3, '#e8b98f'); } // vos doigts le saisissent
  R(g, 0, 0, W, 6, '#000000'); R(g, 0, H - 6, W, 6, '#000000'); // les bandes du gros plan
}

// Le quai de nuit : ciel, ville, mer, bateau du pays, réverbère.
function quay(g, t, T, o) {
  g.drawImage(bands(`sky-gang-${o.flag}`, T.sky, 70), 0, 0);
  stars(g, t, 8, 20);
  T.skyline(g, 52, '#1a1424', t);
  sea(g, t, T.sea, 52, 52, 74);
  T.boat(g, 120, 74);
  R(g, 0, 74, W, H - 74, T.quay[0]); R(g, 0, 74, W, 1, T.quay[1]); for (let x = 0; x < W; x += 24) R(g, x, 75, 1, H - 75, T.quay[2]);
  R(g, 30, 44, 1, 31, '#2a2630'); R(g, 28, 42, 5, 2, T.lamp); disc(g, 30, 46, 16, 'rgba(255,210,122,0.07)'); // le réverbère
}
// ---------- ★1 → ★2 : Homme de confiance — sur le quai, le patron vous tend un téléphone (gros plan), puis vous serre la main ----------
function trusted(g, t, T, o) {
  if (t >= PHONE_IN && t < PHONE_OUT) { phoneClose(g, t, T); return; }
  quay(g, t, T, o);
  g.save(); g.scale(3, 3);
  const a = ease(clamp01((t - 0.2) / 1.1)), step = a > 0 && a < 1 ? Math.floor(t * 5) % 2 : 0;
  const bx = Math.round(56 - 34 * a);
  person(g, 14, 26, '#1d2f55', { hat: '#f4f4f4' }); // le capitaine
  goon(g, Math.round(64 - 34 * a), 25, step); boss(g, bx, 26, step, t);
  if (t >= PHONE_OUT) {
    R(g, 13, 28, 1, 1, Math.floor(t * 4) % 2 ? '#7fd36a' : '#2a2f38'); // le téléphone, dans votre main
    R(g, 17, 29, 3, 1, '#c99a74'); R(g, 16, 29, 1, 1, '#1d2f55'); R(g, 20, 29, 1, 1, '#2b2b30'); // la poignée de main
  }
  g.restore();
  if (T.snow) snowfall(g, t);
  starBadge(g, t, 1, 2, 3.1);
}
// ---------- Une étoile perdue : sur le quai, le patron vous tourne le dos et s'en va avec son homme ----------
function lost(g, t, T, o, from, to) {
  quay(g, t, T, o);
  g.save(); g.scale(3, 3);
  const a = ease(clamp01((t - 1.0) / 1.8)), step = a > 0 && a < 1 ? Math.floor(t * 4) % 2 : 0, turned = t > 0.7;
  person(g, 14, 26, '#1d2f55', { hat: '#f4f4f4' });
  goon(g, Math.round(34 + 40 * a), 25, step); boss(g, Math.round(26 + 44 * a), 26, step, t, true, 0, turned);
  g.restore();
  if (T.snow) snowfall(g, t);
  vignette(g, 'rgba(10,8,20,A)', 0.2 + 0.25 * a);
  starBadge(g, t, from, to, 2.0, true);
}
// ---------- ★2 → ★3 : Associé — l'homme au feutre vous présente au grand patron, qui vous sert lui-même ----------
function partner(g, t, T, o) {
  T.room(g, t, T, o);
  g.save(); g.scale(3, 3);
  // L'homme au feutre vous fait entrer, puis se tient derrière le grand patron et fait un signe de tête
  const w = ease(clamp01((t - 0.2) / 1.3)), walk = w > 0 && w < 1, step = walk ? Math.floor(t * 5) % 2 : 0;
  const nod = t > 1.6 && t < 2.0 && Math.floor((t - 1.6) * 6) % 2 === 0 ? 1 : 0;
  boss(g, Math.round(-6 + 54 * w), walk ? 20 : 19, step, t, true, nod);
  // Le grand patron assis, la table basse, le capitaine assis en face
  R(g, 39, 26, 8, 2, T.seat[0]); bigBoss(g, 41, 20, t, T, true);
  const cx = Math.round(-2 + 29 * w);
  person(g, cx, 21, '#1d2f55', { hat: '#f4f4f4', step });
  if (!walk && w >= 1) R(g, cx - 1, 26, 5, 2, T.seat[1]); // son siège
  R(g, 30, 26, 9, 2, T.table); R(g, 31, 28, 1, 2, '#3a2a1a'); R(g, 37, 28, 1, 2, '#3a2a1a'); // la table
  if (T.samovar) { R(g, 33, 22, 3, 4, '#c8963a'); R(g, 32, 25, 5, 1, '#a8762a'); R(g, 36, 24, 1, 1, '#a8762a'); } // le samovar
  // Il lève la théière (la cafetière) et remplit votre verre ; puis vous buvez ensemble
  const pour = t > 2.0 && t < 2.7, sip = t >= 2.8 ? 1 : 0;
  if (pour) {
    R(g, 34, 23, 7, 1, T.big.suit); T.pot(g, 30, 21, true); // le bras, le pot incliné
    if (Math.floor(t * 8) % 2) R(g, 30, 23, 1, 2, T.hot.fill); else R(g, 30, 24, 1, 1, T.hot.fill);
  } else T.pot(g, T.samovar ? 33 : 34, T.samovar ? 20 : 23, false);
  cup(g, 30 - sip * 2, 25 - sip * 2, T.hot); cup(g, 38 + sip * 2, 25 - sip * 2, T.hot);
  g.restore();
  starBadge(g, t, 2, 3, 2.9);
  vignette(g, 'rgba(40,20,10,A)', 0.3);
}
// ---------- ★3 → ★4 : De la famille — la grande tablée de nuit : le grand patron vous garde la place à sa droite et vous
// passe sa bague ; lui, l'homme au feutre et toute la tablée lèvent leur verre ----------
function family(g, t, T, o) {
  g.drawImage(bands(`sky-gang-${o.flag}`, T.sky.slice(0, 3), 60), 0, 0);
  stars(g, t, 12, 24);
  T.skyline(g, 50, '#140f20', t);
  R(g, 0, 50, W, H - 50, T.ground[0]); R(g, 0, 50, W, 1, T.ground[1]);
  // La guirlande de lampions
  for (let x = 0; x < W; x += 3) {
    const y = 30 + Math.round(Math.sin(x / 32 * Math.PI) * 4 + 4); R(g, x, y, 1, 1, '#3a2a2a');
    if (x % T.lightEvery === 0) { const c = T.lights[(x / T.lightEvery) % T.lights.length]; R(g, x - 1, y + 1, 3, 3, c); R(g, x - 3, y - 1, 7, 7, 'rgba(255,210,122,0.08)'); }
  }
  if (T.braziers) for (const bx of [18, 182]) { R(g, bx - 3, 74, 7, 10, '#3a3a40'); flare(g, bx - 1, 74, t + bx); R(g, bx + 2, 72, 2, 2, '#ffb040'); disc(g, bx, 72, 14, 'rgba(255,150,60,0.10)'); }
  g.save(); g.scale(2, 2);
  const raise = t > 2.6 && Math.floor((t - 2.6) * 2) % 2 === 0 ? -1 : 0, cheer = t > 2.6;
  const seats = [10, 20, 30, 64, 74, 84];
  // La chaise vide à droite du grand patron (à gauche pour nous) ; le capitaine passe derrière la tablée et s'y assoit
  R(g, 43, 31, 5, 7, '#4a2e1c'); R(g, 44, 32, 3, 5, '#5e3b24');
  const w = ease(clamp01((t - 0.2) / 1.2)), cx = Math.round(-4 + 48 * w), walking = w > 0 && w < 1;
  person(g, cx, walking ? 31 : 33, '#1d2f55', { hat: '#f4f4f4', step: walking ? Math.floor(t * 5) % 2 : 0 });
  seats.forEach((x, i) => { goon(g, x, 33, 0, i % 2 ? '#a8784e' : '#c99a74'); if (cheer) cup(g, x + (i < 3 ? 3 : 0), 30 + raise, T.drink); });
  bigBoss(g, 49, 32, t, T, true); boss(g, 56, 33, 0, t);
  if (cheer) { cup(g, 54, 34, T.drink, 3 - raise); cup(g, 59, 34, T.drink, 3 - raise); cup(g, 47, 34, T.drink, 3 - raise); }
  // La bague du grand patron passe de sa main à la vôtre, puis vous la montrez
  const GOLD = '#f2c94c';
  if (t > 1.6 && t < 2.1) R(g, Math.round(49 - 3 * ease(clamp01((t - 1.6) / 0.5))), 36, 1, 1, GOLD);
  else if (t >= 2.1) { const up = t < 2.6 ? 1 : 0; R(g, 46, 36 - up, 1, 1, GOLD); if (Math.floor(t * 4) % 3 === 0) R(g, 46, 35 - up, 1, 1, '#ffffff'); }
  R(g, 8, 40, 84, 3, '#e8e0d0'); R(g, 8, 43, 84, 1, '#b8ae98'); // la nappe
  for (let x = 12; x < 90; x += 9) R(g, x, 39, 4, 1, T.dish[(x / 9 | 0) % 3]); // les plats
  g.restore();
  if (T.snow) snowfall(g, t, 40);
  starBadge(g, t, 3, 4, 2.6);
  vignette(g, 'rgba(20,10,20,A)', 0.35);
}

// La variante : « IR-3 » (étoile gagnée, la nouvelle), « RU-down-3 » (étoile perdue, l'ancienne), ou { flag, to, from }.
function readVariant(v) {
  if (v && typeof v === 'object') return { flag: v.flag, to: v.to || 2, from: v.from ?? (v.to || 2) - 1, down: !!v.down };
  const [flag, a, b] = String(v || '').split('-');
  if (a === 'down') { const from = +b || 1; return { flag, from, to: from - 1, down: true }; }
  const to = +a || 2; return { flag, to, from: to - 1, down: false };
}
export function paintGangLevel(g, t, o = {}) {
  const v = readVariant(o.variant), flag = THEMES[v.flag] ? v.flag : 'IR', T = THEMES[flag], oo = { ...o, flag };
  if (v.down) lost(g, t, T, oo, v.from, v.to);
  else (v.to >= 4 ? family : v.to === 3 ? partner : trusted)(g, t, T, oo);
}

// ---------- Vos contacts ont du travail : votre homme entre dans un bar louche, l'homme au feutre sort de l'ombre, fait
// un signe de tête, et ils ressortent ensemble (idée du propriétaire, 2026-12-10). Le pays : celui du port du navire. ----------
export function paintContacts(g, t, o = {}) {
  const v = typeof o.variant === 'object' && o.variant ? o.variant : {};
  const f = v.flag || PORTS[o.ship?.port]?.flag, flag = THEMES[f] ? f : 'IR', T = themeOf(flag);
  // La rue de nuit, vue par la porte quand elle s'ouvre
  g.drawImage(bands(`sky-gang-${flag}`, T.sky.slice(0, 3), 70), 0, 0);
  // Le bar : boiseries sombres, fumée, une enseigne au néon (un poisson), le comptoir à droite
  R(g, 0, 0, W, 78, '#3a2a30'); for (let x = 0; x < W; x += 12) R(g, x, 40, 1, 38, '#2e2026'); R(g, 0, 40, W, 1, '#4e3a40');
  R(g, 0, 78, W, H - 78, '#3b2a22'); for (let x = 0; x < W; x += 16) R(g, x, 78, 1, H - 78, '#33241d');
  const door = clamp01(Math.max(1 - Math.abs(t - 0.9) / 0.5, 1 - Math.abs(t - 3.6) / 0.6) * 2);
  R(g, 10, 30, 22, 48, '#140f12');
  if (door > 0) { g.save(); g.beginPath(); g.rect(10, 30, Math.round(22 * door), 48); g.clip(); g.drawImage(bands(`sky-gang-${flag}`, T.sky, 70), 0, 0); T.skyline(g, 64, '#1a1424', t); R(g, 10, 64, 22, 14, T.quay[0]); if (T.snow) snowfall(g, t, 14, 10, 32, 78); g.restore();
    g.fillStyle = `rgba(255,190,120,${0.10 * door})`; g.beginPath(); g.moveTo(10, 78); g.lineTo(32, 78); g.lineTo(60, H); g.lineTo(4, H); g.fill(); }
  R(g, 10 + Math.round(22 * door), 30, Math.max(2, Math.round(22 * (1 - door))), 48, '#5a3a2a'); R(g, 8, 28, 26, 2, '#4a3024');
  const neon = Math.floor(t * 5) % 9 !== 0; // le néon grésille
  if (neon) { const c = T.neon; line(g, 84, 18, 96, 12, c); line(g, 96, 12, 104, 18, c); line(g, 84, 18, 96, 24, c); line(g, 96, 24, 104, 18, c); line(g, 104, 18, 110, 13, c); line(g, 104, 18, 110, 23, c); line(g, 110, 13, 110, 23, c); disc(g, 96, 18, 18, 'rgba(255,255,255,0.05)'); }
  // Les étagères derrière le comptoir : bocaux et verres aux couleurs du pays
  for (const y of [30, 44]) { R(g, 150, y, 50, 1, '#5a3a2a'); for (let x = 152; x < 198; x += 5) R(g, x, y - 5, 3, 5, T.shelf[(x + y) % 4]); }
  R(g, 146, 58, 54, 20, '#4a2e22'); R(g, 146, 58, 54, 2, '#7a4a32');
  // Les lampes : une au-dessus du comptoir, une sur le box qui s'allume quand il se lève
  R(g, 172, 0, 1, 12, '#1b1418'); R(g, 169, 12, 7, 3, T.lamp); disc(g, 172, 16, 30, 'rgba(255,210,122,0.09)');
  // Le box du fond, dans l'ombre
  R(g, 108, 52, 30, 26, '#1b1418'); R(g, 112, 62, 22, 3, '#3a2a22');
  if (t > 2.0) { R(g, 123, 0, 1, 40, '#1b1418'); R(g, 120, 40, 7, 3, T.lamp); disc(g, 123, 50, 22, `rgba(255,210,122,${0.10 * clamp01((t - 2.0) / 0.3)})`); }
  g.save(); g.scale(3, 3);
  person(g, 54, 14, '#3a3a40', { hat: null, head: '#c99a74' }); // le barman, derrière le comptoir
  // Votre homme entre, va au comptoir ; il attend
  const inA = ease(clamp01((t - 0.7) / 1.1)), outA = ease(clamp01((t - 3.0) / 1.3));
  const gx = Math.round(5 + 24 * inA - 26 * outA), gStep = (inA > 0 && inA < 1) || (outA > 0 && outA < 1) ? Math.floor(t * 5) % 2 : 0;
  // L'homme au feutre se lève du box (il sort de l'ombre), fait un signe de tête, puis ils sortent ensemble
  const rise = clamp01((t - 1.8) / 0.5), bx = Math.round(40 - 6 * ease(clamp01((t - 2.0) / 0.5)) - 30 * outA);
  const nod = t > 2.5 && t < 2.95 && Math.floor((t - 2.5) * 6) % 2 === 0 ? 1 : 0;
  const shown = (x) => outA < 1 && x > 3; // passés la porte, on ne les voit plus
  if (shown(bx)) {
    g.globalAlpha = 0.25 + 0.75 * rise;
    boss(g, bx, 19, outA > 0 && outA < 1 ? gStep : 0, t, true, nod);
    if (rise < 1 && Math.floor(t * 3) % 2) R(g, bx + 3, 21, 1, 1, '#ff7a3a'); // la cigarette, seule lueur dans l'ombre
    g.globalAlpha = 1;
  }
  if (shown(gx) && inA > 0) person(g, gx, 19, '#26262c', { hat: '#3a3a40', head: '#c99a74', step: gStep });
  g.restore();
  // La fumée qui traîne
  for (let i = 0; i < 4; i++) { const x = (i * 53 + t * 6) % W, y = 34 + i * 7 + Math.sin(t + i) * 2; R(g, Math.round(x), Math.round(y), 18, 1, 'rgba(200,190,200,0.07)'); }
  vignette(g, 'rgba(10,8,20,A)', 0.25);
}

// ---------- Le partenariat (sim/mafia.js PARTNER, le racket) : le gang prend tout le bénéfice de la vente et vous
// « associe ». Sur le quai, l'homme au feutre et son homme emmènent votre capitaine dans le bar (c'est bien un travail,
// demande du propriétaire 2026-12-22) ; sur la table de l'arrière-salle, il ramène tout le bénéfice de son côté et vous
// rend UN billet du bout du doigt ; on finit sur son sourire, une dent en or. Le pays : celui du port. ----------
const R_NAVY = '#1d2f55', R_CUFF = '#f4f4f4', R_SKIN = '#e8b98f'; // votre capitaine
const R_COAT = '#2b2b30', R_BCUFF = '#e8e2d0', R_BSKIN = '#c99a74'; // l'homme au feutre
const R_NOTE = '#6f9f5a', R_NOTE_D = '#3f6f3a', R_NOTE_L = '#a8d090';
// La maison du quai, à droite : un bar de nuit, mur sombre, fenêtres jaunes, lanterne ambre (le signe du gang) au-dessus
// de la porte ; open : 0..1 la porte ouverte.
const R_DOOR = 168;
function racketBar(g, T, open) {
  R(g, 146, 38, 54, 61, '#241e2a'); R(g, 144, 34, 58, 5, '#16121a'); for (let y = 44; y < 99; y += 6) R(g, 146, y, 54, 1, '#2c2532');
  R(g, 152, 50, 10, 12, T.lamp); R(g, 156, 50, 1, 12, '#241e2a'); R(g, 152, 55, 10, 1, '#241e2a'); // les fenêtres
  R(g, 186, 50, 10, 12, T.lamp); R(g, 190, 50, 1, 12, '#241e2a');
  R(g, R_DOOR - 1, 70, 14, 1, '#16121a'); R(g, R_DOOR, 71, 12, 28, '#ffd27a'); disc(g, R_DOOR + 6, 85, 10, 'rgba(255,210,122,0.10)');
  const w = Math.round(12 * (1 - open)); if (w > 0) { R(g, R_DOOR, 71, w, 28, '#4a3020'); R(g, R_DOOR + w - 2, 85, 1, 1, '#c9a24a'); } // la porte, sa poignée
  R(g, R_DOOR + 5, 64, 2, 2, '#1a1410'); R(g, R_DOOR + 4, 66, 4, 3, AMBER); disc(g, R_DOOR + 6, 67, 6, 'rgba(217,154,43,0.18)'); // la lanterne ambre
}
// Le plan large d'entrée : le patron et son homme arrivent ; la porte du bar s'ouvre ; tous entrent ; elle se ferme.
function racketEnter(g, t, T, o) {
  quay(g, t, T, o);
  const op = t < 1.6 ? 0 : t < 3.2 ? ease(clamp01((t - 1.6) / 0.3)) : 1 - ease(clamp01((t - 3.2) / 0.3));
  racketBar(g, T, op);
  g.save(); g.scale(3, 3);
  const door = R_DOOR / 3 + 1; // l'entrée, en pas du quai
  const a = ease(clamp01((t - 0.2) / 1.0)), step = (k) => (k > 0 && k < 1 ? Math.floor(t * 5) % 2 : 0);
  const b = ease(clamp01((t - 1.7) / 1.4)); // tout le monde marche vers la porte
  const cap = 14 + (door - 14) * b, bx = (56 - 34 * a) + (door - 22) * clamp01(b * 1.6), gx = (64 - 34 * a) + (door - 30) * clamp01(b * 1.2);
  if (bx < door - 0.5) boss(g, Math.round(bx), 26, step(a) || step(b), t);
  if (cap < door - 0.5) person(g, Math.round(cap), 26, R_NAVY, { hat: R_CUFF, step: step(b) });
  if (gx < door - 0.5) goon(g, Math.round(gx), 25, step(a) || step(b));
  g.restore();
  if (T.snow) snowfall(g, t);
}
// Un billet vu de dessus (14 × 8) : cadre sombre, ovale clair.
function racketNote(g, x, y, w = 14, h = 8) {
  x = Math.round(x); y = Math.round(y);
  R(g, x, y, w, h, R_NOTE); R(g, x, y, w, 1, R_NOTE_L); R(g, x, y + h - 1, w, 1, R_NOTE_D); R(g, x + w - 1, y, 1, h, R_NOTE_D);
  disc(g, x + w / 2, y + h / 2, Math.min(w, h) / 3, R_NOTE_L); R(g, x + 2, y + 2, 2, h - 4, R_NOTE_D);
}
function racketDark(g) {
  R(g, 0, 0, W, H, '#17141f');
  for (const [x, y, r] of [[30, 26, 14], [150, 18, 10], [178, 70, 16], [70, 90, 12]]) disc(g, x, y, r, 'rgba(255,210,122,0.10)');
}
const racketBars = (g) => { R(g, 0, 0, W, 6, '#000'); R(g, 0, H - 6, W, 6, '#000'); };
// Le visage : le feutre à ruban ambre, l'ombre du bord, et le sourire qui s'ouvre, une dent en or.
function racketGrin(g, t) {
  racketDark(g);
  const s = ease(clamp01((t - 0.3) / 0.8)), tip = t > 1.4 ? ease(clamp01((t - 1.4) / 0.3)) * (1 - ease(clamp01((t - 1.9) / 0.3))) : 0;
  const hy = -Math.round(tip * 3);
  R(g, 58, 78, 84, 34, R_COAT); R(g, 86, 74, 28, 8, R_BCUFF); R(g, 96, 80, 8, 20, '#1b1b1f'); // le manteau, l'écharpe claire
  R(g, 82, 34, 36, 44, R_BSKIN); R(g, 80, 46, 2, 10, R_BSKIN); R(g, 118, 46, 2, 10, R_BSKIN); // le visage, les oreilles
  R(g, 82, 34, 36, 10, '#7a5a42'); // l'ombre du bord
  R(g, 82, 44, 36, 1, '#9a7050'); R(g, 88, 39, 7, 1, '#2a1a12'); R(g, 105, 39, 7, 1, '#2a1a12'); // les sourcils
  R(g, 89, 41, 5, 2, '#1a1a1a'); R(g, 106, 41, 5, 2, '#1a1a1a'); R(g, 90, 41, 1, 1, '#d9c0a0'); R(g, 107, 41, 1, 1, '#d9c0a0'); // les yeux plissés, dans l'ombre
  for (let i = 0; i < 40; i++) R(g, 84 + (i * 7) % 32, 64 + (i * 3) % 13, 1, 1, '#a87a58'); // la barbe de trois jours
  R(g, 98, 46, 4, 10, '#b5865e'); // le nez
  const mw = Math.round(14 + 8 * s), mx = 100 - mw / 2;
  R(g, mx, 62, mw, 1, '#5a2a1a'); R(g, mx - 1, 61, 2, 1, '#5a2a1a'); R(g, mx + mw - 1, 61, 2, 1, '#5a2a1a'); // la bouche, les coins qui montent
  if (s > 0.4) { R(g, mx + 2, 63, mw - 4, 3, '#f0ead8'); R(g, mx + 2, 66, mw - 4, 1, '#5a2a1a'); R(g, mx + 4 + Math.round(mw / 2), 63, 3, 3, '#f2c94c'); } // les dents, une dent en or
  if (s > 0.9 && Math.floor(t * 3) % 4 === 0) { R(g, mx + 7 + Math.round(mw / 2), 61, 1, 1, '#ffffff'); R(g, mx + 6 + Math.round(mw / 2), 60, 3, 1, 'rgba(255,255,255,0.4)'); }
  // le feutre : calotte qui s'affine, pincée devant (le creux du dessus), bord relevé derrière, tombant devant
  for (let r = 0; r < 20; r++) { const w = 44 + Math.round(r * 0.4); R(g, 100 - w / 2, 6 + r + hy, w, 1, '#111111'); }
  R(g, 90, 4 + hy, 20, 2, '#111111'); R(g, 98, 6 + hy, 4, 7, '#26262a'); R(g, 84, 8 + hy, 3, 8, '#26262a'); R(g, 113, 8 + hy, 3, 8, '#26262a'); // le creux, les pinces
  R(g, 77, 21 + hy, 46, 5, AMBER); R(g, 77, 25 + hy, 46, 1, '#a8701e'); // le ruban ambre
  R(g, 62, 26 + hy, 76, 4, '#111111'); R(g, 58, 29 + hy, 6, 2, '#111111'); R(g, 136, 29 + hy, 6, 2, '#111111'); R(g, 74, 30 + hy, 52, 2, '#111111'); // le bord, qui plonge sur les yeux
  if (tip > 0) { R(g, 124, 30 + hy, 12, 10, R_BSKIN); R(g, 132, 40 + hy, 10, 40, R_COAT); } // il touche le bord du feutre
  racketBars(g);
  vignette(g, 'rgba(10,8,20,A)', 0.25);
}

// Une main vue de dessus, posée à plat : la manche (du bord haut ou bas), le dos de la main, quatre doigts.
function racketHand(g, x, y, dir, sleeve, cuff, skin) {
  x = Math.round(x); y = Math.round(y);
  if (dir > 0) { // depuis le bas, doigts vers le haut
    R(g, x - 2, y + 12, 18, H - y, sleeve); R(g, x - 2, y + 11, 18, 2, cuff);
    R(g, x, y + 2, 14, 10, skin); for (let i = 0; i < 4; i++) R(g, x + 1 + i * 3, y - 4 + (i === 0 || i === 3 ? 2 : 0), 2, 6, skin);
    R(g, x + 14, y + 5, 4, 3, skin); // le pouce
    for (let i = 0; i < 3; i++) R(g, x + 3 + i * 3, y + 2, 1, 1, '#b8865e'); // les jointures
  } else { // depuis le haut, doigts vers le bas
    R(g, x - 2, 0, 18, y - 1, sleeve); R(g, x - 2, y - 2, 18, 2, cuff); R(g, x + 6, y - 6, 3, 2, AMBER); // le bouton de manchette
    R(g, x, y, 14, 10, skin); for (let i = 0; i < 4; i++) R(g, x + 1 + i * 3, y + 10, 2, 6 - (i === 0 || i === 3 ? 2 : 0), skin);
    R(g, x - 4, y + 3, 4, 3, skin);
    R(g, x + 12, y + 4, 3, 3, '#f2c94c'); // la chevalière
  }
}

// La table de l'arrière-salle, vue de dessus, sous la lampe : le bénéfice en tas de billets froissés au milieu ; sa main
// passe par-dessus, ramène tout de son côté, pousse UN billet jusqu'à vous du bout du doigt.
function racketTable(g, t) {
  R(g, 0, 0, W, H, '#120e14');
  disc(g, 100, 56, 70, '#3a2618'); disc(g, 100, 56, 62, '#4a3020'); for (let y = 4; y < H; y += 9) R(g, 30, y, 140, 1, 'rgba(30,18,10,0.35)');
  disc(g, 100, 56, 44, 'rgba(255,210,122,0.10)');
  const reach = ease(clamp01((t - 0.8) / 0.6)), rake = ease(clamp01((t - 1.4) / 0.9));
  const handY = Math.round(4 + 70 * reach - 66 * rake); // le bas de sa main qui racle
  const heap = [[76, 46, 0], [90, 42, 1], [104, 48, 0], [118, 44, 1], [84, 58, 1], [100, 60, 0], [114, 56, 1], [94, 52, 0], [108, 38, 1]];
  heap.forEach(([x, y, r], i) => {
    const py = rake > 0 ? Math.max(6 + (i % 3) * 3, Math.min(y, handY - 22 + (i % 2) * 3)) : y;
    if (r) racketNote(g, x, py, 10, 14); else racketNote(g, x, py, 14, 8); // des billets en vrac, de travers
  });
  // sa main gauche reste au bord ; sa main droite passe et racle (0.8-2.3)
  racketHand(g, 40, 14, -1, R_COAT, R_BCUFF, R_BSKIN);
  if (t > 0.8 && t < 2.4) { racketHand(g, 94, Math.max(14, handY - 16), -1, R_COAT, R_BCUFF, R_BSKIN); }
  else racketHand(g, 150, 14, -1, R_COAT, R_BCUFF, R_BSKIN);
  if (t > 2.4 && t < 3.3 && Math.floor(t * 6) % 2) racketNote(g, 92, 6, 14, 8); // il compte
  // vos deux mains, à plat, vides
  racketHand(g, 44, 86, 1, R_NAVY, R_CUFF, R_SKIN); racketHand(g, 142, 86, 1, R_NAVY, R_CUFF, R_SKIN);
  // UN billet poussé du bout de l'index jusqu'à votre main
  if (t > 3.4) {
    const k = ease(clamp01((t - 3.4) / 1.4)), ny = Math.round(14 + 60 * k), nx = Math.round(98 - 52 * k);
    racketNote(g, nx, ny, 14, 8);
    if (k < 1) { R(g, nx + 5, ny - 10, 3, 11, R_BSKIN); R(g, nx + 1, ny - 20, 12, 10, R_BSKIN); R(g, nx - 1, 0, 16, Math.max(0, ny - 21), R_COAT); R(g, nx - 1, ny - 23, 16, 2, R_BCUFF); }
    else if (Math.floor(t * 3) % 3 === 0) R(g, nx + 13, ny, 1, 1, '#ffffff');
  }
  vignette(g, 'rgba(10,8,20,A)', 0.35);
}

export function paintPartner(g, t, o = {}) {
  const v = o.variant, flag = THEMES[v] ? v : 'IR', T = THEMES[flag], oo = { ...o, flag };
  if (t < 3.6) racketEnter(g, t, T, oo);
  else if (t < 8.6) racketTable(g, t - 3.6);
  else racketGrin(g, t - 8.6);
}
