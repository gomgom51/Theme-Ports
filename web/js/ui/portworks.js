// Grands travaux (PR 206, port qui grandit) : le jour de l'ouverture, un court film par sorte de chantier, sans texte.
// Trois plans comme les autres films : le chantier, un gros plan (× 2), le premier navire ou le premier lot. Navires du
// monde (jamais la couleur du joueur) ; aucun drapeau national, des fanions de couleurs unies.
// variant : la note 'works' de sim/works.js, { id, port, kind: 'deep' | 'size' | 'terminal' | 'trade', good, hold }.
import { W, H, hash, clamp01, ease, R, bands, sea, person, quay, line, disc, smoke, flame, vignette, gulls, cloud, gantry, luffCrane, box } from './pixel.js';
import { sceneShip, bowAt, deckUnder } from './sceneship.js';

const CUT = [2.6, 4.8]; // plan large, gros plan (× 2), plan large
const PI = Math.PI;
const DAY = { cols: ['#3f7f8c', '#356f7d', '#2c5f6d', '#244f5c'], crest: '#a9d3d6' };
const SKY = ['#8ab8d8', '#a4c8e0', '#bed8e8', '#d4e4ee'];
const BUNTING = ['#e8c030', '#3a8ad8', '#e8ecee', '#4aa86a'];
const WORLD_HULL = '#2c3e50'; // la coque neutre des navires d'autrui (jamais la couleur d'une compagnie)
const worldShip = (type, color = WORLD_HULL) => sceneShip({}, 'box', { type, color, name: '' });

function buoy(g, x, y, c, t) { const b = Math.round(Math.sin(t * 2 + x) * 0.6); R(g, x, y - 4 + b, 3, 4, c); R(g, x + 1, y - 6 + b, 1, 2, c); R(g, x - 1, y + b, 5, 1, '#2a2a2a'); }
function bunting(g, x0, x1, y, t) { // une guirlande de fanions unis
  for (let x = x0; x < x1; x += 4) { const yy = y + Math.round(Math.sin(((x - x0) / (x1 - x0)) * PI) * 4); R(g, x, yy, 3, 2, BUNTING[(x / 4) % 4 | 0]); R(g, x + 1, yy + 2, 1, 1, BUNTING[(x / 4) % 4 | 0]); }
}
// Un jet d'eau en arc (le salut des bateaux-pompes), de (x, y) vers dir.
function waterArc(g, x, y, dir, t, h = 22, len = 30) {
  for (let i = 0; i < 40; i++) {
    const p = ((i / 40) + t * 0.8) % 1, jx = x + dir * p * len, jy = y - Math.sin(p * PI) * h + p * 6;
    R(g, jx, jy, 1 + (p > 0.6 ? 1 : 0), 1, `rgba(240,248,255,${(0.95 - p * 0.5).toFixed(2)})`);
  }
}
function tug(g, x, y, t) { R(g, x, y - 3, 14, 3, '#c83a2a'); R(g, x + 1, y - 1, 12, 1, '#1a1a1a'); R(g, x + 4, y - 7, 6, 4, '#eef0f0'); R(g, x + 5, y - 6, 4, 1, '#2a3344'); R(g, x + 6, y - 9, 2, 2, '#1a1a1a'); }

// ---------- Chenal approfondi : la drague, le fond qu'on creuse, le géant qui entre ----------
function paintChannel(g, t) {
  if (t >= CUT[0] && t < CUT[1]) { // en coupe : la tête d'élinde racle le fond, la règle de profondeur descend
    const s = t - CUT[0];
    g.drawImage(bands('pw-under', ['#3a7a9a', '#2a6080', '#1e4a66', '#163a52'], H), 0, 0);
    R(g, 0, 0, W, 10, '#a4c8e0'); R(g, 0, 10, W, 2, '#d8ecf4'); R(g, 20, 4, 90, 8, '#8a2a2a'); R(g, 20, 4, 90, 1, '#aa4a3a'); // la surface, la coque de la drague
    g.save(); g.scale(2, 2);
    const dig = ease(clamp01(s / 2)), floor = 40 + dig * 8;
    g.fillStyle = '#8a7a5a'; g.beginPath(); g.moveTo(0, 56); g.lineTo(0, 40); g.lineTo(30, 40); g.lineTo(36, floor); g.lineTo(100, floor); g.lineTo(100, 56); g.fill(); // le fond, la tranchée qui s'approfondit
    for (let i = 0; i < 30; i++) R(g, hash(i, 1) % 100, 44 + hash(i, 2) % 12, 1, 1, '#6a5a3a');
    const hx = 40 + (s * 18) % 50; line(g, 30, 6, hx, floor - 3, '#3a3e44'); line(g, 31, 6, hx + 1, floor - 3, '#5a6066'); // l'élinde
    R(g, hx - 3, floor - 4, 7, 4, '#c8a020'); R(g, hx - 3, floor - 1, 7, 1, '#3a3a3a'); // la tête d'élinde
    for (let i = 0; i < 10; i++) { const k = (t * 1.2 + i / 10) % 1; R(g, hx + (30 - hx) * k, floor - 3 + (6 - floor + 3) * k, 1, 1, '#c8b88a'); } // le sable aspiré
    for (let i = 0; i < 8; i++) { const k = (t * 0.5 + i / 8) % 1; disc(g, hx - 4 - k * 10 + (hash(i, 3) % 6), floor - 2 - k * 6, 2 + k * 2, `rgba(180,160,110,${(0.4 * (1 - k)).toFixed(2)})`); } // le nuage de sédiments
    for (let k = 0; k < 6; k++) R(g, 92, 10 + k * 7, 4, 1, '#e8ecee'); R(g, 93, 10, 1, 40, '#e8ecee'); R(g, 88, 34 + dig * 14, 8, 2, '#e8452a'); // la règle de profondeur, le repère qui descend
    const fx = (t * 8) % 120 - 10; R(g, fx, 22, 4, 2, '#c8d8e0'); R(g, fx - 1, 22, 1, 2, '#a8b8c0'); // un poisson
    g.restore();
    return;
  }
  g.drawImage(bands('pw-day', SKY, 54), 0, 0);
  cloud(g, 30, 16, 28); cloud(g, 130, 24, 22);
  R(g, 150, 40, 50, 14, '#a8b090'); for (let i = 0; i < 6; i++) R(g, 154 + i * 7, 34 - (i % 2) * 3, 5, 6 + (i % 2) * 3, '#8a9aa8'); // la côte, la ville du port
  sea(g, t, DAY, 54);
  for (const [x, c] of [[30, '#d8322a'], [80, '#d8322a'], [130, '#d8322a']]) buoy(g, x, 74, c, t);
  for (const [x, c] of [[50, '#2a9a4a'], [100, '#2a9a4a'], [150, '#2a9a4a']]) buoy(g, x, 96, c, t);
  if (t >= CUT[1]) { // le premier géant entre dans le chenal, les remorqueurs, le salut des lances à eau
    const u = t - CUT[1];
    const sh = worldShip('pc_geant'), wy = 86, bx = bowAt(sh, 60 + u * 10, 150);
    sh.draw(g, bx, wy);
    tug(g, bx + 4, wy + 6, t); tug(g, Math.round(bx - sh.len) - 10, wy + 4, t);
    R(g, 160, 92, 40, 20, '#6a6e72'); R(g, 160, 92, 40, 1, '#8a8e92'); // la jetée
    for (let i = 0; i < 8; i++) person(g, 164 + i * 4, 85, ['#3a5a8a', '#8a3a3a', '#e8e4d8', '#4a6a3a'][i % 4], { head: ['#c9946a', '#8a5a3a'][i % 2], step: (Math.floor(t * 3) + i) % 2 }); // la foule
    bunting(g, 160, 200, 80, t);
    const fx = Math.min(150, bx + 14); waterArc(g, fx + 2, 98, -1, t); waterArc(g, fx + 10, 98, 1, t + 0.4); R(g, fx, 100, 14, 4, '#c83a2a'); R(g, fx + 4, 96, 6, 4, '#eef0f0'); // le bateau-pompe, ses deux lances
    gulls(g, u, 3, [120, 30]);
    return;
  }
  // La drague aspiratrice : l'élinde plongée, et le « rainbowing », l'arc de sable projeté vers la côte qu'on gagne sur la mer.
  const dx = 40 + t * 4, dy = 84;
  R(g, dx, dy - 6, 60, 6, '#8a2a2a'); R(g, dx + 2, dy, 56, 1, '#1a1a1a'); R(g, dx, dy - 7, 60, 1, '#aa4a3a'); // la coque
  R(g, dx + 4, dy - 16, 12, 10, '#eef0f0'); R(g, dx + 5, dy - 13, 10, 2, '#2a3344'); R(g, dx + 8, dy - 20, 3, 4, '#3a3e44'); // la passerelle
  R(g, dx + 24, dy - 14, 2, 8, '#e8c030'); R(g, dx + 34, dy - 14, 2, 8, '#e8c030'); R(g, dx + 24, dy - 15, 12, 2, '#e8c030'); // le portique de l'élinde
  line(g, dx + 30, dy - 6, dx + 14, dy + 12, '#3a3e44'); // l'élinde qui plonge
  R(g, dx + 56, dy - 12, 3, 6, '#5a6066'); // la buse d'étrave
  for (let i = 0; i < 60; i++) { // l'arc de sable mouillé
    const p = ((i / 60) + t * 0.9) % 1, ax = dx + 58 + p * 70, ay = dy - 12 - Math.sin(p * PI) * 30 + p * 10;
    R(g, ax, ay, 2, 1, p < 0.85 ? `rgba(184,154,106,${(0.95 - p * 0.3).toFixed(2)})` : 'rgba(220,210,180,0.6)');
  }
  for (let i = 0; i < 10; i++) R(g, dx - 4 - i * 4, dy + (i % 2), 3, 1, 'rgba(190,170,130,0.6)'); // l'eau trouble derrière
}

// ---------- Nouveau commerce : le ruban coupé, le premier lot part (ici camions et engins sur le roulier) ----------
function truck(g, x, y, k, i = 0) { // camion, tracteur ou car, tourné vers la droite, roues sur la rangée y
  x = Math.round(x); y = Math.round(y);
  if (k === 0) { R(g, x, y - 9, 14, 7, '#e8ecee'); R(g, x + 14, y - 8, 6, 6, '#3a7ac8'); R(g, x + 16, y - 7, 3, 2, '#2a3344'); disc(g, x + 3, y, 2, '#16181a'); disc(g, x + 11, y, 2, '#16181a'); disc(g, x + 17, y, 2, '#16181a'); }
  else if (k === 1) { R(g, x + 2, y - 7, 10, 4, '#3a8a3a'); R(g, x + 6, y - 11, 5, 5, '#3a8a3a'); R(g, x + 7, y - 10, 3, 2, '#c8e0f0'); R(g, x + 12, y - 8, 1, 3, '#2a2a2a'); disc(g, x + 4, y - 1, 3.5, '#16181a'); disc(g, x + 11, y, 2, '#16181a'); disc(g, x + 4, y - 1, 1, '#e8c030'); }
  else if (k === 3) { const c = ['#c83a2a', '#e8ecee', '#3a6ab8', '#2a2e34', '#a8b0b8'][i % 5]; R(g, x, y - 4, 13, 3, c); R(g, x + 3, y - 7, 7, 3, c); R(g, x + 4, y - 6, 2, 2, '#9ac0d8'); R(g, x + 7, y - 6, 2, 2, '#9ac0d8'); disc(g, x + 3, y, 1.6, '#16181a'); disc(g, x + 10, y, 1.6, '#16181a'); }
  else { R(g, x, y - 9, 22, 7, '#e8c030'); for (let i = 0; i < 5; i++) R(g, x + 2 + i * 4, y - 8, 3, 2, '#2a3344'); R(g, x, y - 3, 22, 1, '#8a6a10'); disc(g, x + 4, y, 2, '#16181a'); disc(g, x + 18, y, 2, '#16181a'); }
}
// Le gros plan de toutes les inaugurations : les ciseaux dorés coupent le ruban, les deux bouts tombent
// (pas de confettis : réservés au niveau du bureau et aux records).
function ribbonClose(g, s) {
    g.drawImage(bands('pw-ribbon', SKY, H), 0, 0);
    g.save(); g.scale(2, 2);
    R(g, 0, 44, 100, 12, '#6a6e72');
    R(g, 6, 18, 3, 30, '#d8c8a0'); R(g, 91, 18, 3, 30, '#d8c8a0'); // les poteaux
    const cut = s > 0.9, fall = clamp01((s - 0.9) / 0.6);
    if (!cut) R(g, 9, 24, 82, 3, '#d8322a');
    else { line(g, 9, 25, 50 - fall * 4, 25 + fall * 16, '#d8322a'); line(g, 9, 24, 50 - fall * 4, 24 + fall * 16, '#d8322a'); line(g, 91, 25, 50 + fall * 4, 25 + fall * 16, '#d8322a'); line(g, 91, 24, 50 + fall * 4, 24 + fall * 16, '#d8322a'); }
    const open = cut ? 0 : 0.5 + 0.5 * Math.sin(s * 9), sx = 50, sy = 25; // les grands ciseaux dorés
    line(g, sx - 10, sy - 4 - open * 4, sx + 4, sy, '#e8c030'); line(g, sx - 10, sy + 4 + open * 4, sx + 4, sy, '#e8c030'); line(g, sx - 10, sy - 3 - open * 4, sx + 4, sy + 1, '#c8a020');
    disc(g, sx - 12, sy - 5 - open * 4, 2, '#e8c030'); disc(g, sx - 12, sy + 5 + open * 4, 2, '#e8c030');
    R(g, sx - 18, sy - 3, 6, 6, '#c9946a'); R(g, sx - 30, sy - 2, 12, 5, '#2a3a5a'); R(g, sx - 30, sy - 2, 12, 1, '#e8ecee'); // la main, la manche du costume
    g.restore();
}
function paintRoro(g, t, o) {
  if (t >= CUT[0] && t < CUT[1]) { ribbonClose(g, t - CUT[0]); return; }
  g.drawImage(bands('pw-day2', SKY, 56), 0, 0);
  cloud(g, 150, 18, 26);
  sea(g, t, DAY, 56, 56, 82);
  const cars = o.works.good === 'vehicules'; // un terminal à voitures : des voitures ; une rampe ro-ro : camions, tracteurs, cars
  const sh = worldShip('porte_voitures', '#e8ecee'), wy = 82, bx = bowAt(sh, 50, 120);
  sh.draw(g, bx, wy);
  quay(g, 82);
  const rx = Math.round(bx - 34), rtop = 66; // la rampe latérale, du flanc au quai
  for (let k = 0; k < 3; k++) line(g, rx + k, rtop, rx + 20 + k, 86, k === 1 ? '#8a8e92' : '#6a6e72'); R(g, rx - 3, rtop - 2, 6, 4, '#2a2e34');
  bunting(g, 120, 200, 62, t);
  if (t < CUT[0]) { // avant : le ruban tendu au pied de la rampe, les camions attendent, les officiels
    R(g, rx + 24, 76, 1, 10, '#d8c8a0'); R(g, rx + 64, 76, 1, 10, '#d8c8a0'); R(g, rx + 24, 78, 40, 1, '#d8322a');
    for (let i = 0; i < 3; i++) person(g, rx + 34 + i * 8, 79, ['#2a3a5a', '#3a3a44', '#5a2a3a'][i], { head: ['#c9946a', '#8a5a3a', '#e0b08a'][i] });
    for (let k = 0; k < 4; k++) truck(g, rx + 46 + k * 26, 100, cars ? 3 : k % 3, k);
    return;
  }
  // après : le ruban à terre, les camions montent la rampe un à un et entrent dans le navire
  const u = t - CUT[1];
  R(g, rx + 24, 76, 1, 10, '#d8c8a0'); R(g, rx + 64, 76, 1, 10, '#d8c8a0'); R(g, rx + 25, 85, 10, 1, '#d8322a'); R(g, rx + 54, 85, 10, 1, '#d8322a');
  for (let i = 0; i < 3; i++) { // les officiels lancent leur chapeau en l'air
    const x = rx + 36 + i * 9, k = clamp01((u - i * 0.15) / 1.2), hy = 74 - Math.sin(k * PI) * 14;
    person(g, x, 74, ['#2a3a5a', '#3a3a44', '#5a2a3a'][i], { head: ['#c9946a', '#8a5a3a', '#e0b08a'][i], hat: k >= 1 ? '#2a2a2a' : null, step: (Math.floor(t * 3) + i) % 2 });
    if (k > 0 && k < 1) { R(g, x, hy, 3, 1, '#2a2a2a'); R(g, x + 1, hy - 1, 1, 1, '#2a2a2a'); }
  }
  for (let k = 0; k < 6; k++) { // la file de véhicules : le long du quai vers la rampe, puis la montée vers la porte
    const p = ((u * 0.3 + 0.5 - k * 0.22) % 1.32 + 1.32) % 1.32; if (p > 1) continue;
    const onRamp = p > 0.7, q = (p - 0.7) / 0.3;
    const x = onRamp ? rx + 20 - q * 20 : 214 - (p / 0.7) * (214 - rx - 20), y = onRamp ? 86 - q * 20 : 96 - (p / 0.7) * 10;
    g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(-1, 1); truck(g, -11, 0, cars ? 3 : k % 3, k + 2); g.restore();
  }
  gulls(g, u, 2, [60, 30]);
  vignette(g, 'rgba(40,40,30,A)', 0.1);
}

// ---------- Port agrandi : les portiques arrivent tout montés, roulent sur le nouveau quai, le géant à quai ----------
function paintSize(g, t) {
  if (t >= CUT[0] && t < CUT[1]) { // les bogies du portique roulent du pont du navire sur les rails du quai
    const s = t - CUT[0];
    g.drawImage(bands('pw-size-close', SKY, H), 0, 0);
    g.save(); g.scale(2, 2);
    R(g, 0, 40, 100, 16, '#8a8e92'); R(g, 0, 40, 100, 1, '#aab0b4'); R(g, 0, 44, 100, 2, '#5a6066'); R(g, 0, 46, 100, 1, '#3a3e44'); // le quai neuf, son rail
    R(g, 0, 40, 26, 16, '#2c3e50'); R(g, 0, 40, 26, 1, '#4a5a6a'); R(g, 26, 44, 4, 2, '#5a6066'); // le pont du navire, la passerelle de rail
    const x = 4 + ease(clamp01(s / 1.8)) * 56;
    R(g, x, 18, 26, 22, '#e3b33b'); R(g, x + 2, 20, 22, 18, '#c8962a'); R(g, x + 6, 0, 4, 20, '#e3b33b'); R(g, x + 16, 0, 4, 20, '#e3b33b'); // le pied et le bogie
    for (let k = 0; k < 4; k++) { disc(g, x + 4 + k * 6, 42, 2.5, '#3a3e44'); const a = -(x / 2.5) + k; line(g, x + 4 + k * 6, 42, x + 4 + k * 6 + Math.cos(a) * 2, 42 + Math.sin(a) * 2, '#8a9096'); } // les roues qui tournent
    person(g, 80, 33, '#e8a020', { head: '#c9946a', step: Math.floor(t * 4) % 2 }); R(g, 83, 34, 2, 1, '#e8452a'); // le chef de manœuvre
    g.restore();
    return;
  }
  g.drawImage(bands('pw-size-day', SKY, 56), 0, 0);
  cloud(g, 40, 16, 26); cloud(g, 150, 26, 20);
  sea(g, t, DAY, 56);
  if (t >= CUT[1]) { // le nouveau quai au complet : quatre portiques sur un géant, la guirlande
    const u = t - CUT[1];
    const sh = worldShip('pc_geant'), wy = 88; sh.draw(g, bowAt(sh, 104, 230), wy);
    R(g, 0, 90, W, 22, '#7a7e82'); R(g, 0, 90, W, 1, '#9a9ea2');
    for (let k = 0; k < 3; k++) { const gx = 20 + k * 62, tr = gx + 30 + Math.sin(u * 2 + k) * 10, ho = 30 + Math.round((Math.sin(u * 2.4 + k * 1.3) + 1) * 7); gantry(g, gx, 90, { reach: 36, back: 6, trolley: Math.round(tr), hoist: ho, load: ['#c0392b', '#2e86c1', '#27ae60', '#e67e22'][k], top: 34 }); }
    bunting(g, 0, W, 94, t);
    gulls(g, u, 2, [150, 28]);
    return;
  }
  // Le navire de colis lourds arrive, trois portiques debout sur son pont ; le nouveau quai, ses rails, vide.
  R(g, 90, 86, 110, 26, '#8a8e92'); R(g, 90, 86, 110, 1, '#b0b4b8'); R(g, 90, 88, 110, 1, '#5a6066'); // le quai neuf
  for (let x = 96; x < W; x += 30) R(g, x, 92, 14, 1, '#c8ccd0');
  const sh = worldShip('colis_lourds'), wy = 90, bx = bowAt(sh, 34 + t * 10, 196);
  sh.draw(g, bx, wy);
  for (let k = 0; k < 3; k++) { const x = Math.round(bx + sh.x(0.25 + k * 0.2)), dy = deckUnder(sh, bx, wy, x); gantry(g, x - 8, dy, { raised: true, top: dy - 30 }); }
  tug(g, Math.round(bx) + 3, wy + 4, t);
}

// ---------- Terminal méthanier : les cuves, le ruban, le premier navire branché ----------
function lngTank(g, x, y, w, h, dome = 1) { R(g, x, y - h, w, h, '#eef0f0'); R(g, x, y - h, 2, h, '#ffffff'); R(g, x + w - 3, y - h, 3, h, '#c8ccd0'); for (let i = 0; i < w; i++) { const d = Math.round(Math.sin((i / w) * PI) * 5 * dome); R(g, x + i, y - h - d, 1, d, '#e4e8ea'); } }
function paintLng(g, t) {
  if (t >= CUT[0] && t < CUT[1]) { ribbonClose(g, t - CUT[0]); return; }
  g.drawImage(bands('pw-lng-day', SKY, 60), 0, 0);
  cloud(g, 120, 16, 26);
  R(g, 0, 60, W, 52, '#b8b090'); R(g, 0, 60, W, 1, '#c8c0a0');
  if (t >= CUT[1]) { // le premier méthanier à l'appontement, bras branchés, givrés ; les cuves derrière
    const u = t - CUT[1];
    lngTank(g, 10, 70, 34, 18); lngTank(g, 50, 70, 34, 18);
    R(g, 92, 30, 3, 40, '#9aa0a6'); flame(g, 93, 28, t, 3, 2); // la torche
    sea(g, t, DAY, 72);
    R(g, 0, 70, 120, 2, '#8a8e92');
    const sh = worldShip('methanier'), wy = 100, bx = bowAt(sh, 120, 200); sh.draw(g, bx, wy);
    const mx = Math.round(bx + sh.x(0.5)), my = Math.round(wy + sh.deck(0.5));
    R(g, mx - 30, 72, 52, 3, '#6a6e72'); for (let k = 0; k < 3; k++) { const ax = mx - 20 + k * 8; R(g, ax, 52, 2, 20, '#c8ccd0'); line(g, ax + 1, 52, ax + 8, my - 2, '#e0e4e6'); for (let i = 0; i < 6; i++) R(g, ax + 1 + (hash(i, k) % 7), 52 + (hash(i, k + 3) % (my - 52)), 1, 1, '#ffffff'); } // les trois bras, le givre
    bunting(g, mx - 34, mx + 22, 66, t);
    smoke(g, mx - 6, my - 4, t, { n: 6, color: '#ffffff', alpha: 0.45, rise: 2, drift: 2, size: 2, seed: 4, life: 1.5 });
    gulls(g, u, 2, [40, 30]);
    return;
  }
  // Le chantier fini : la grue pose le dôme de la seconde cuve, la torche s'allume pour la première fois.
  lngTank(g, 20, 96, 56, 30);
  const d = ease(clamp01(t / 1.8)), dy = 30 + d * 30;
  lngTank(g, 100, 96, 56, 30, 0);
  for (let i = 0; i < 56; i++) { const h = Math.round(Math.sin((i / 56) * PI) * 9); R(g, 100 + i, Math.round(dy) - h, 1, h + 2, '#e4e8ea'); R(g, 100 + i, Math.round(dy) - h, 1, 1, '#ffffff'); R(g, 100 + i, Math.round(dy) + 1, 1, 1, '#a8b0b6'); } // le dôme qui descend
  R(g, 170, 16, 4, 80, '#c8962a'); R(g, 126, 12, 50, 3, '#e3b33b'); line(g, 128, 15, 128, Math.round(dy) - 12, '#3a3e44'); R(g, 126, Math.round(dy) - 13, 5, 3, '#e3b33b'); line(g, 128, Math.round(dy) - 5, 108, Math.round(dy) - 6, '#3a3e44'); line(g, 128, Math.round(dy) - 5, 148, Math.round(dy) - 6, '#3a3e44'); // la grue, les élingues
  R(g, 184, 30, 3, 66, '#9aa0a6'); if (t > 1.6) flame(g, 185, 28, t, 3, 1);
  for (let i = 0; i < 4; i++) person(g, 84 + i * 4, 89, '#e8a020', { head: ['#c9946a', '#8a5a3a'][i % 2], hat: '#f4f4f4' });
}

// ---------- Quai de marchandises diverses : les grues, le ruban, un engin de mine hissé à bord ----------
function mineTruck(g, x, y, s = 1) { // le tombereau de mine jaune, roues énormes
  R(g, x, y - 12 * s, 26 * s, 8 * s, '#e0b020'); R(g, x + 18 * s, y - 16 * s, 8 * s, 5 * s, '#e0b020'); R(g, x + 20 * s, y - 15 * s, 4 * s, 2 * s, '#2a3a4a');
  disc(g, x + 5 * s, y - 3 * s, 4 * s, '#16181a'); disc(g, x + 20 * s, y - 3 * s, 4 * s, '#16181a'); disc(g, x + 5 * s, y - 3 * s, 1.5 * s, '#8a8e92'); disc(g, x + 20 * s, y - 3 * s, 1.5 * s, '#8a8e92');
}
function paintGeneral(g, t) {
  if (t >= CUT[0] && t < CUT[1]) { ribbonClose(g, t - CUT[0]); return; }
  g.drawImage(bands('pw-gen-day', ['#9ac0e0', '#b0cce4', '#c8dcea', '#e8dcc8'], 60), 0, 0);
  for (let x = 0; x < W; x++) { const h = Math.round(52 + Math.sin(x / 19) * 3); R(g, x, h, 1, 60 - h, '#c87a4a'); } // la terre rouge des mines au loin
  sea(g, t, DAY, 60);
  if (t >= CUT[1]) { // la grue hisse un tombereau de mine sur le cargo polyvalent
    const u = t - CUT[1];
    const sh = worldShip('polyvalent'), wy = 90, bx = bowAt(sh, 130, 196); sh.draw(g, bx, wy);
    R(g, 0, 90, W, 22, '#7a7e82'); R(g, 0, 90, W, 1, '#9a9ea2');
    const a = 0.9 - ease(clamp01(u / 2)) * 0.55, [ex, ey] = luffCrane(g, 50, 90, a, '#e3b33b', 46);
    const lift = Math.sin(clamp01(u / 2) * PI) * 6; mineTruck(g, ex - 8, ey + 9 - lift, 0.6); line(g, ex, ey, ex - 6, ey + 2 - lift, '#3a3f46'); line(g, ex, ey, ex + 6, ey + 2 - lift, '#3a3f46');
    for (let k = 0; k < 3; k++) { box(g, 4 + k * 11, 84, '#8a6a3a', 10, 6); }
    bunting(g, 0, 90, 94, t);
    return;
  }
  // Le quai neuf : deux grues relevées, les engins des mines et les caisses qui attendent.
  R(g, 0, 84, W, 28, '#7a7e82'); R(g, 0, 84, W, 1, '#9a9ea2'); for (let x = 0; x < W; x += 20) R(g, x, 100, 10, 1, '#e8e4d0');
  luffCrane(g, 60, 84, 1.1 + Math.sin(t) * 0.05, '#e3b33b', 40); luffCrane(g, 130, 84, 1.2, '#e3b33b', 40);
  mineTruck(g, 14, 100); mineTruck(g, 150, 104, 1);
  for (let k = 0; k < 4; k++) box(g, 84 + (k % 2) * 11, 92 - Math.floor(k / 2) * 6, '#8a6a3a', 10, 6);
  for (let i = 0; i < 3; i++) person(g, 104 + i * 5, 95, '#e8a020', { head: ['#c9946a', '#8a5a3a'][i % 2], hat: '#f4f4f4', step: (Math.floor(t * 3) + i) % 2 });
}

// ---------- Nouveau commerce, minerai du Grand Nord : le train, le culbuteur, le vraquier entre les glaces ----------
function paintOre(g, t) {
  if (t >= CUT[0] && t < CUT[1]) { // le culbuteur retourne le wagon, le minerai rouge tombe dans la fosse
    const s = t - CUT[0];
    R(g, 0, 0, W, H, '#3a3e44');
    g.save(); g.scale(2, 2);
    R(g, 0, 40, 100, 16, '#2a2e34'); R(g, 30, 44, 40, 12, '#1a1c20');
    const a = ease(clamp01(s / 1.2)) * 2.3;
    g.save(); g.translate(50, 30); g.rotate(a);
    R(g, -18, -10, 36, 18, '#8a3a2a'); R(g, -18, -10, 36, 2, '#a84a3a'); for (let k = -14; k < 18; k += 8) R(g, k, -8, 1, 14, '#6a2a1a'); // le wagon
    if (a < 1.6) for (let i = 0; i < 12; i++) R(g, -16 + (hash(i, 1) % 32), -12 + (hash(i, 2) % 3), 3, 2, '#7a3a2a');
    g.restore();
    R(g, 20, 28, 4, 16, '#e3b33b'); R(g, 76, 28, 4, 16, '#e3b33b'); disc(g, 22, 30, 4, '#c8962a'); disc(g, 78, 30, 4, '#c8962a'); // les anneaux du culbuteur
    if (a > 1.2) for (let i = 0; i < 40; i++) { const k = (t * 1.5 + i / 40) % 1; R(g, 34 + (hash(i, 3) % 32), 32 + k * 20, 2, 2, ['#7a3a2a', '#9a4a32', '#5a2a1e'][i % 3]); } // le minerai qui tombe
    if (a > 1.2) for (let i = 0; i < 8; i++) { const k = (t * 0.6 + i / 8) % 1; disc(g, 36 + (hash(i, 4) % 28), 44 - k * 20, 2 + k * 3, `rgba(150,80,60,${(0.4 * (1 - k)).toFixed(2)})`); }
    g.restore();
    return;
  }
  g.drawImage(bands('pw-ore-sky', ['#a8c0d4', '#bccede', '#d0dce6', '#e4ecf0'], 60), 0, 0);
  if (t >= CUT[1]) { // le vraquier chargé part entre les plaques de glace
    const u = t - CUT[1];
    R(g, 0, 50, W, 10, '#e8eef2');
    sea(g, t, { cols: ['#4a6a7e', '#40606f', '#365464', '#2c4858'], crest: '#e8f0f4' }, 60);
    for (let i = 0; i < 9; i++) { const x = (hash(i, 1) % 220) - 10 - u * 3, y = 64 + (hash(i, 2) % 44); R(g, x, y, 8 + hash(i, 3) % 10, 2, '#e8f0f4'); R(g, x + 1, y + 2, 6 + hash(i, 3) % 8, 1, '#b8c8d4'); } // les plaques de glace
    const sh = worldShip('vraquier_panamax', WORLD_HULL), wy = 92, bx = bowAt(sh, 90 + u * 7, 190); sh.draw(g, bx, wy);
    for (let i = 0; i < 6; i++) R(g, Math.round(bx - sh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(255,255,255,0.6)');
    return;
  }
  // La toundra enneigée : le long train de minerai arrive au port neuf, quelques épinettes.
  R(g, 0, 60, W, 52, '#eef2f4'); for (let x = 0; x < W; x += 7) R(g, x + (hash(x, 2) % 5), 64 + hash(x, 3) % 30, 3, 1, '#d8e0e6');
  for (let i = 0; i < 9; i++) { const x = 6 + i * 23 + (hash(i, 1) % 8), y = 62 + (hash(i, 2) % 4); for (let k = 0; k < 4; k++) R(g, x - k, y - 10 + k * 3, 1 + k * 2, 2, '#2a4a3a'); R(g, x, y, 1, 2, '#4a3a2a'); } // les épinettes
  R(g, 0, 90, W, 2, '#5a4a3a'); for (let x = 0; x < W; x += 4) R(g, x, 92, 2, 1, '#6a5a4a'); // la voie
  const x0 = -100 + ease(clamp01(t / 2.4)) * 120;
  R(g, x0 + 160, 76, 22, 12, '#e3b33b'); R(g, x0 + 174, 72, 8, 6, '#e3b33b'); R(g, x0 + 176, 73, 4, 3, '#2a3a4a'); disc(g, x0 + 164, 89, 2, '#16181a'); disc(g, x0 + 178, 89, 2, '#16181a'); // la locomotive
  for (let k = 0; k < 9; k++) { const x = x0 + 146 - k * 18; R(g, x, 78, 16, 10, '#8a3a2a'); R(g, x, 77, 16, 2, '#6a2a1e'); disc(g, x + 3, 89, 1.5, '#16181a'); disc(g, x + 13, 89, 1.5, '#16181a'); } // les wagons pleins
  smoke(g, x0 + 176, 70, t, { n: 6, color: '#e8ecee', alpha: 0.5, rise: 3, drift: -3, size: 2, seed: 2, life: 1.6 });
  R(g, 176, 30, 20, 60, '#8a8e92'); R(g, 176, 30, 20, 2, '#b0b4b8'); for (let y = 36; y < 88; y += 8) R(g, 176, y, 20, 1, '#6a6e72'); R(g, 184, 80, 6, 10, '#3a3e44'); line(g, 196, 34, 210, 20, '#5a6066'); // le silo du port, le tapis vers le quai
}

// ---------- Nouveau commerce, machines : l'usine neuve, la caisse sur le crochet, le cargo au soleil ----------
function woodCrate(g, x, y, w = 14, h = 10) { R(g, x, y, w, h, '#b88a4a'); R(g, x, y, w, 1, '#d8aa6a'); R(g, x, y + h - 1, w, 1, '#8a6a3a'); line(g, x, y, x + w - 1, y + h - 1, '#8a6a3a'); R(g, x + 2, y + 2, 3, 2, '#2a2a2a'); }
function paintMachines(g, t) {
  if (t >= CUT[0] && t < CUT[1]) { // dans la caisse ouverte : la machine neuve, ses engrenages qui tournent une dernière fois avant qu'on cloue le couvercle
    const s = t - CUT[0];
    g.drawImage(bands('pw-mach-close', ['#5a5048', '#625850', '#6a6058', '#726860'], H), 0, 0);
    g.save(); g.scale(2, 2);
    R(g, 10, 14, 80, 40, '#7a5a3a'); for (let y = 18; y < 54; y += 6) R(g, 10, y, 80, 1, '#5e4428'); R(g, 14, 18, 72, 34, '#3a3e44'); // la caisse en planches brutes (le laiton reste au bureau)
    R(g, 22, 24, 40, 24, '#2e7aa8'); R(g, 22, 24, 40, 2, '#5a9ac8'); R(g, 64, 30, 16, 18, '#9aa0a6');
    for (const [cx, cy, r, sp] of [[36, 36, 7, 1], [50, 38, 5, -1.4]]) { disc(g, cx, cy, r, '#c8ccd0'); disc(g, cx, cy, r - 2, '#9aa0a6'); for (let k = 0; k < 8; k++) { const a = t * 2 * sp + k * PI / 4; R(g, cx + Math.cos(a) * r - 1, cy + Math.sin(a) * r - 1, 2, 2, '#c8ccd0'); } disc(g, cx, cy, 1.5, '#3a3e44'); } // les engrenages
    const lid = ease(clamp01((s - 1.2) / 0.7)); R(g, 10, 14 - (1 - lid) * 30, 80, 6, '#8a6a44'); R(g, 10, 16 - (1 - lid) * 30, 80, 1, '#5e4428'); if (lid >= 1) for (let k = 0; k < 6; k++) R(g, 16 + k * 14, 16, 2, 2, '#5a5a5a'); // le couvercle, les clous
    g.restore();
    return;
  }
  g.drawImage(bands('pw-mach-sky', ['#8ab8e0', '#a4c8e6', '#c0d8ec', '#e8e0c8'], 60), 0, 0);
  disc(g, 170, 18, 8, '#fff4d0');
  if (t >= CUT[1]) { // le cargo polyvalent chargé de caisses quitte le port au soleil
    const u = t - CUT[1];
    sea(g, t, DAY, 60);
    const sh = worldShip('polyvalent'), wy = 92, bx = bowAt(sh, 96 + u * 7, 186); sh.draw(g, bx, wy);
    for (let k = 0; k < 4; k++) { const x = Math.round(bx + sh.x(0.32 + k * 0.1)); woodCrate(g, x - 4, deckUnder(sh, bx, wy, x) - 6, 8, 6); }
    for (let i = 0; i < 6; i++) R(g, Math.round(bx - sh.len) - 3 - i * 5, wy + (i % 2), 4, 1, 'rgba(255,255,255,0.6)');
    gulls(g, u, 2, [50, 30]);
    return;
  }
  // L'usine neuve aux toits en dents de scie, les camions de caisses, la grue du port.
  R(g, 0, 60, W, 52, '#9a948a'); R(g, 0, 60, W, 1, '#b0aa9e');
  R(g, 10, 36, 110, 30, '#e0dcd2'); for (let k = 0; k < 10; k++) { const x = 10 + k * 11; for (let i = 0; i < 6; i++) R(g, x + i, 30 + i, 1, 6 - i, '#c8c4ba'); R(g, x + 5, 30, 1, 6, '#6a8aa8'); } // les sheds
  R(g, 40, 50, 20, 16, '#3a3e44'); R(g, 80, 50, 20, 16, '#3a3e44');
  for (let k = 0; k < 2; k++) { const x = -30 + ((t * 26 + k * 90) % 260); R(g, x, 88, 40, 3, '#3a3e44'); for (let c = 0; c < 2; c++) woodCrate(g, x + 2 + c * 18, 76, 16, 12); R(g, x + 40, 78, 10, 12, '#e8ecee'); R(g, x + 44, 80, 5, 4, '#2a3a4a'); disc(g, x + 6, 92, 2.5, '#16181a'); disc(g, x + 34, 92, 2.5, '#16181a'); disc(g, x + 44, 92, 2.5, '#16181a'); } // les camions
  luffCrane(g, 160, 74, 1.0, '#e3b33b', 34);
}

// ---------- Nouveau commerce, brut : le champ en mer, la vanne qu'on ouvre, le premier pétrolier ----------
function fpso(g, x, y, t) { // la plateforme flottante : coque, modules, torche
  R(g, x, y - 6, 90, 6, '#8a2a2a'); R(g, x, y - 7, 90, 1, '#aa4a3a');
  for (let k = 0; k < 6; k++) { R(g, x + 10 + k * 12, y - 16, 10, 9, ['#c8ccd0', '#e3b33b', '#9aa0a6'][k % 3]); for (let i = 0; i < 3; i++) R(g, x + 11 + k * 12, y - 14 + i * 3, 8, 1, '#5a6066'); }
  R(g, x + 2, y - 22, 8, 15, '#eef0f0'); R(g, x + 3, y - 20, 6, 2, '#2a3344'); // la passerelle
  R(g, x + 84, y - 40, 2, 34, '#9aa0a6'); line(g, x + 85, y - 40, x + 92, y - 46, '#9aa0a6'); flame(g, x + 92, y - 48, t, 4, 3); // la torche
}
function paintCrude(g, t) {
  if (t >= CUT[0] && t < CUT[1]) { // la main gantée ouvre la vanne, l'aiguille du manomètre monte
    const s = t - CUT[0];
    g.drawImage(bands('pw-crude-close', ['#5a6a7a', '#627282', '#6a7a8a', '#728292'], H), 0, 0);
    g.save(); g.scale(2, 2);
    R(g, 0, 36, 100, 8, '#8a9096'); R(g, 0, 36, 100, 1, '#aab0b6'); R(g, 0, 43, 100, 1, '#5a6066'); // le tuyau
    R(g, 30, 30, 14, 20, '#c83a2a'); R(g, 36, 16, 2, 14, '#5a6066');
    const a = ease(clamp01(s / 1.2)) * PI * 1.5; g.strokeStyle = '#e8c030'; g.lineWidth = 2; g.beginPath(); g.arc(37, 15, 9, 0, PI * 2); g.stroke(); for (let k = 0; k < 3; k++) line(g, 37, 15, 37 + Math.cos(a + k * 2.1) * 9, 15 + Math.sin(a + k * 2.1) * 9, '#e8c030'); // le volant
    disc(g, 72, 22, 11, '#e8ecee'); disc(g, 72, 22, 10, '#f8f8f4'); for (let k = 0; k < 9; k++) { const b = PI * 0.75 + k * PI * 1.5 / 8; R(g, 72 + Math.cos(b) * 8, 22 + Math.sin(b) * 8, 1, 1, '#3a3e44'); } R(g, 71, 33, 2, 3, '#5a6066'); // le manomètre
    const n = PI * 0.75 + ease(clamp01((s - 0.6) / 1.2)) * PI * 1.1; line(g, 72, 22, 72 + Math.cos(n) * 7, 22 + Math.sin(n) * 7, '#c83a2a'); disc(g, 72, 22, 1.5, '#3a3e44');
    g.restore();
    return;
  }
  g.drawImage(bands('pw-crude-sky', ['#9ab8d4', '#b0c8dc', '#c8d8e4', '#e8dcc8'], 54), 0, 0);
  sea(g, t, DAY, 54);
  if (t >= CUT[1]) { // le premier pétrolier navette amarré derrière la plateforme, le tuyau flottant
    const u = t - CUT[1];
    fpso(g, 2, 80, t);
    const sh = worldShip('petrolier_mr'), wy = 100, bx = bowAt(sh, 150, 200); sh.draw(g, bx, wy);
    line(g, 92, 76, Math.round(bx - sh.len) + 8, wy - 6, '#2a2a2a'); for (let i = 0; i < 12; i++) R(g, 94 + i * 2, 80 + Math.round(Math.sin(i / 2 + t * 2)), 2, 1, '#e07a20'); // l'aussière, le tuyau orange
    gulls(g, u, 2, [150, 26]);
    return;
  }
  // Le champ en mer : la plateforme flottante, sa torche, le navire de ravitaillement qui arrive.
  fpso(g, 50, 84, t);
  const sx = 200 - t * 18; R(g, sx, 92, 26, 4, '#e8a020'); R(g, sx, 88, 8, 4, '#eef0f0'); R(g, sx + 1, 89, 6, 1, '#2a3344'); R(g, sx + 10, 91, 14, 1, '#5a6066'); // le ravitailleur
  gulls(g, t, 3, [190, 34]);
}

// Le film de chaque chantier : chenal, port agrandi, terminal (selon le type de cale), nouveau commerce (selon la marchandise).
const TERMINAL = { vehicules: paintRoro, gnl: paintLng, divers: paintGeneral };
const TRADE = { minerai: paintOre, machines: paintMachines, brut: paintCrude };
function filmOf(v) {
  if (v.kind === 'deep') return paintChannel;
  if (v.kind === 'size') return paintSize;
  if (v.kind === 'terminal') return TERMINAL[v.hold] || paintGeneral;
  return TRADE[v.good] || paintMachines;
}
export function paintPortWorks(g, t, o) {
  const v = typeof o.variant === 'object' && o.variant ? o.variant : { kind: o.variant };
  filmOf(v)(g, t, { ...o, works: v });
}
