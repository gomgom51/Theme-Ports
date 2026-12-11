// Les trois affaires noires de ★3 venues avec les étoiles de la Mafia (contrefaçons, cigarettes, déchets toxiques) :
// le film de livraison (scène darkpaid) et les suites au journal télévisé (darknews, reportage enveloppé par newsTV
// dans scenes.js). Même découpage que les armes, la drogue et les passagers : plan large, gros plan (× 2), plan large.
// Jamais une marque ni un groupe réel : sacs, montres et paquets sans nom ni logo connu.
import { W, H, hash, clamp01, ease, R, bands, sea, vignette, person, quay, line, disc, smoke, flame } from './pixel.js';
import { sceneShip, bowAt, deckUnder, gangway } from './sceneship.js';

export const DARK_CUT = [3.2, 5.6]; // plan large, gros plan (× 2), plan large
const PI = Math.PI;
const tint = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a.toFixed(2)})`;
// Un carton brun scotché (w × h).
function carton(g, x, y, w = 6, h = 4, c = '#b08a5a') {
  x = Math.round(x); y = Math.round(y);
  R(g, x, y, w, h, c); R(g, x, y, w, 1, '#c8a274'); R(g, x + Math.floor(w / 2), y, 1, h, '#8a6a40');
}
// Un sac à main sans marque (9 × 7) : uni, rabat d'un ton plus sombre, petit fermoir, anse ; à l'échelle des gros plans.
// Jamais de motif répété (retour du design : motif + fermoir doré = un monogramme célèbre).
function handbag(g, x, y, c, pat) {
  x = Math.round(x); y = Math.round(y);
  line(g, x + 2, y, x + 3, y - 3, '#3a2418'); line(g, x + 3, y - 3, x + 5, y - 3, '#3a2418'); line(g, x + 6, y, x + 5, y - 3, '#3a2418');
  R(g, x, y, 9, 7, c); R(g, x, y, 9, 1, 'rgba(255,255,255,0.25)'); R(g, x, y + 6, 9, 1, 'rgba(0,0,0,0.25)');
  R(g, x, y + 1, 9, 2, pat); R(g, x + 1, y + 3, 7, 1, pat); R(g, x + 4, y + 3, 1, 1, '#d8d8d0');
}
// Une montre dorée posée à plat (5 × 7) : bracelet, boîtier, cadran.
function watch(g, x, y) {
  x = Math.round(x); y = Math.round(y);
  R(g, x + 1, y, 3, 7, '#b8892c'); disc(g, x + 2.5, y + 3.5, 2.5, '#e0b040'); disc(g, x + 2.5, y + 3.5, 1.5, '#f4f0e0'); R(g, x + 2, y + 2, 1, 2, '#2a2a2a');
}
// Un éclat qui scintille (croix à quatre branches).
function glint(g, x, y, k) {
  if (k <= 0) return;
  const r = k > 0.5 ? 2 : 1;
  R(g, x - r, y, r * 2 + 1, 1, '#ffffff'); R(g, x, y - r, 1, r * 2 + 1, '#ffffff');
}
// Fourgon blanc tourné vers la droite (36 × 20), roues sur la rangée y ; open : la porte arrière (0..1).
function van(g, x, y, open = 1, load = 0) {
  x = Math.round(x); y = Math.round(y);
  R(g, x, y - 18, 28, 16, '#e8e8e4'); R(g, x, y - 18, 28, 1, '#ffffff'); R(g, x, y - 3, 36, 1, '#8a8e92');
  R(g, x + 28, y - 12, 8, 10, '#d8d8d4'); R(g, x + 30, y - 11, 5, 4, '#2a3344'); R(g, x + 35, y - 5, 1, 2, '#ffe9a6');
  if (open > 0) { R(g, x, y - 17, 3, 14, '#1a1a1e'); for (let i = 0; i < load; i++) carton(g, x, y - 7 - i * 4, 3, 4); R(g, x - Math.round(open * 3), y - 17, 1 + Math.round(open * 2), 14, '#d0d0cc'); }
  disc(g, x + 6, y, 2.5, '#0e0f10'); disc(g, x + 30, y, 2.5, '#0e0f10'); disc(g, x + 6, y, 1, '#5a5e62'); disc(g, x + 30, y, 1, '#5a5e62');
}
// Moto chargée d'une pile de cartons (n) sur le porte-bagages, tournée vers la droite, roues sur la rangée y.
function moto(g, x, y, n, rider, t = 0) {
  x = Math.round(x); y = Math.round(y);
  disc(g, x + 1, y, 2, '#141416'); disc(g, x + 10, y, 2, '#141416');
  R(g, x + 2, y - 3, 8, 2, '#3a3a40'); R(g, x + 8, y - 5, 2, 2, '#5a5e64'); R(g, x + 9, y - 6, 2, 1, '#2a2a2e');
  for (let i = 0; i < n; i++) carton(g, x - 2 + (i % 2), y - 7 - i * 3, 6, 3, i % 2 ? '#c8a878' : '#b8986a');
  if (n) line(g, x - 2, y - 7 - (n - 1) * 3, x + 4, y - 4, '#2a2a2e'); // la sangle
  if (rider) person(g, x + 5, y - 10, rider, { head: '#8a5a3a', legs: '#2a2a30', step: Math.floor(t * 8) % 2 });
}

// ---------- Contrefaçons de luxe : le soir dans un grand port, puis un marché de nuit ----------
// Plan large : l'après-midi, brume de chaleur sur les tours, les dockers descendent les cartons par la passerelle jusqu'à un fourgon
// blanc ; un homme en costume clair compte. Gros plan : un étal du marché de nuit, les néons flous derrière ; on sort
// un sac du carton et on le pend à la tringle, les montres brillent sur le velours, un client pose ses billets. Plan
// large : la rue du marché, enseignes au néon sans lettres, sacs pendus aux étals, la foule ; votre fourgon au bout.
const NEON = ['#ff4fa8', '#3ae0e8', '#ffd23a', '#9a6aff'];
const BAGS = [['#6a3a5a', '#4e2a42'], ['#e8d8b8', '#c8b898'], ['#2a2a2e', '#1a1a1e'], ['#a8303a', '#82242c'], ['#3a6a7a', '#2a5060']]; // sacs unis, rabat plus sombre
function nightMarket(g, t, u) {
  R(g, 0, 0, W, H, '#120c1e');
  for (let i = 0; i < 8; i++) { // les façades et leurs enseignes au néon, sans lettres
    const x = i * 26 - 4, top = 4 + (hash(i, 3) % 10), c = ['#2a2036', '#241c30', '#30243c'][i % 3];
    R(g, x, top, 26, 74 - top, c);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) if (hash(i * 5 + k, r) % 3) R(g, x + 4 + k * 7, top + 4 + r * 9, 3, 4, hash(k, i + r) % 4 ? '#3a3048' : '#ffd88a');
    const n = NEON[i % 4], on = (Math.floor(t * 3) + i) % 7 !== 0, sx = x + 8 + (i % 2) * 6, sy = top + 6 + (i % 3) * 6;
    if (i % 2) { R(g, sx, sy, 5, 22, '#1a1424'); for (let k = 0; k < 4; k++) R(g, sx + 1, sy + 2 + k * 5, 3, 3, on ? n : '#3a2a44'); R(g, sx - 1, sy - 1, 7, 1, on ? n : '#3a2a44'); } // l'enseigne verticale
    else { R(g, sx - 2, sy, 16, 6, on ? n : '#3a2a44'); R(g, sx - 1, sy + 1, 14, 4, '#1a1424'); for (let k = 0; k < 4; k++) R(g, sx + 1 + k * 3, sy + 2, 2, 2, on ? n : '#3a2a44'); }
    if (on) disc(g, sx + 4, sy + 6, 9, tint(n, 0.08));
  }
  for (let x = 0; x < W; x += 5) { const y = 34 + Math.round(Math.sin((x / W) * PI) * 6); R(g, x, y, 1, 1, NEON[(x / 5 + Math.floor(t * 2)) % 4]); } // la guirlande
  R(g, 0, 78, W, 34, '#1e1a24'); R(g, 0, 78, W, 1, '#2e2836');
  for (let i = 0; i < 10; i++) R(g, 6 + i * 20, 84 + (i % 3) * 8, 6, 1, `rgba(255,79,168,${0.12 + (i % 2) * 0.08})`); // le reflet des néons au sol mouillé
  // Les étals : auvent rayé, tringle de sacs, montres sur la table, l'ampoule.
  for (const sx of [10, 70, 130]) {
    for (let k = 0; k < 6; k++) R(g, sx + k * 8, 52, 8, 4, k % 2 ? '#e8e0d0' : '#c83a4a');
    disc(g, sx + 24, 58, 14, 'rgba(255,220,140,0.08)'); R(g, sx + 24, 56, 1, 2, '#ffe9a6');
    R(g, sx + 2, 58, 44, 1, '#8a8a90');
    for (let k = 0; k < 7; k++) { const [c] = BAGS[(k + sx) % 5], bx = sx + 3 + k * 6; R(g, bx + 1, 59, 2, 1, '#3a2418'); R(g, bx, 60, 4, 3, c); R(g, bx, 60, 4, 1, BAGS[(k + sx) % 5][1]); }
    R(g, sx + 2, 72, 44, 3, '#7a1e2a'); R(g, sx + 2, 75, 2, 6, '#3a2a2a'); R(g, sx + 44, 75, 2, 6, '#3a2a2a');
    for (let k = 0; k < 8; k++) R(g, sx + 6 + k * 5, 71, 2, 1, (Math.floor(t * 4) + k + sx) % 9 ? '#e0b040' : '#ffffff');
  }
  // Votre fourgon au bout de la rue, un docker apporte encore des cartons au dernier étal.
  van(g, 176, 92, 1, 3);
  const k = ((u ?? t) * 0.5) % 1, back = k > 0.5, dx = back ? 172 - (k - 0.5) * 2 * 20 : 152 + k * 2 * 20;
  person(g, dx, 77, '#2a3040', { head: '#a8784e', step: Math.floor(t * 5) % 2 }); if (!back) carton(g, dx - 1, 74, 5, 3);
  // La foule qui flâne dans les deux sens.
  for (let i = 0; i < 12; i++) {
    const dir = i % 2 ? 1 : -1, sp = 6 + (hash(i, 7) % 8), x = ((hash(i, 3) % (W + 20)) + dir * t * sp + (W + 20) * 4) % (W + 20) - 10;
    person(g, x, 78 + (i % 3) * 4, ['#4a3a5a', '#2a4a5a', '#5a3a3a', '#3a5a4a', '#6a5a3a', '#e8e4d8'][i % 6], { head: ['#c9946a', '#8a5a3a', '#e0b08a', '#a8784e'][i % 4], legs: '#1a1a22', step: Math.floor(t * 5 + i) % 2 });
  }
}
export function darkFakes(g, t, o) {
  if (t >= DARK_CUT[0] && t < DARK_CUT[1]) {
    const s = t - DARK_CUT[0];
    R(g, 0, 0, W, H, '#140e20');
    for (let i = 0; i < 9; i++) { const n = NEON[i % 4]; disc(g, 10 + i * 22 + (i % 2) * 6, 14 + (hash(i, 2) % 30), 6 + (i % 3) * 2, tint(n, 0.18 + 0.06 * Math.sin(t * 3 + i))); } // les néons, flous derrière
    g.save(); g.scale(2, 2);
    R(g, 0, 7, 100, 1, '#9a9aa0'); // la tringle
    for (const [x, b] of [[6, 0], [20, 1], [66, 2], [82, 3]]) handbag(g, x, 11, BAGS[b][0], BAGS[b][1]);
    R(g, 0, 36, 100, 20, '#7a1e2a'); R(g, 0, 36, 100, 1, '#9a2e3a'); // la nappe rouge de l'étal
    R(g, 3, 26, 24, 11, '#b08a5a'); R(g, 3, 26, 24, 1, '#c8a274'); line(g, 3, 26, 0, 21, '#c8a274'); line(g, 27, 26, 31, 22, '#c8a274'); // le carton ouvert
    for (let i = 0; i < 3; i++) R(g, 6 + i * 7, 25, 5, 2, BAGS[(i + 4) % 5][0]); // d'autres sacs dedans
    // On sort un sac du carton et on le pend à la tringle.
    const lift = ease(clamp01((s - 0.15) / 0.8)), bx = 10 + lift * 34, by = 22 - lift * 11;
    R(g, bx + 2, by - 6, 3, 3, '#c9946a'); R(g, bx + 1, 0, 5, by - 5, '#2a3040'); R(g, bx + 1, by - 7, 5, 1, '#e8e4d8'); // la main, la manche, le poignet de chemise
    handbag(g, bx, by, BAGS[4][0], BAGS[4][1]);
    R(g, 46, 39, 36, 9, '#1a1a2a'); R(g, 46, 39, 36, 1, '#2a2a3e'); // le velours
    for (let i = 0; i < 5; i++) watch(g, 48 + i * 7, 40);
    const tw = (t * 1.3) % 1; glint(g, 50 + Math.floor((t * 1.3) % 5) * 7, 42, Math.sin(tw * PI));
    // Le client pose ses billets ; la main du vendeur les ramasse.
    const pay = ease(clamp01((s - 1.3) / 0.5)), take = ease(clamp01((s - 1.9) / 0.4));
    if (pay > 0 && take < 1) { const px = 100 - pay * 22 - take * 40; R(g, px, 44, 7, 3, '#4f8f4f'); R(g, px, 44, 7, 1, '#7ab87a'); R(g, px + 6, 43, 6, 5, take > 0 ? '#c9946a' : '#8a5a3a'); }
    g.restore();
    vignette(g, 'rgba(20,10,30,A)', 0.35);
    return;
  }
  if (t >= DARK_CUT[1]) { nightMarket(g, t, t - DARK_CUT[1]); vignette(g, 'rgba(20,10,30,A)', 0.3); return; }
  g.drawImage(bands('sky-gulf-haze', ['#a8c4d4', '#bcd0d8', '#d0dad8', '#e0e0d4'], 50), 0, 0);
  for (let i = 0; i < 15; i++) { // les tours du grand port, fenêtres allumées
    const x = i * 14 - 4, w = 8 + (hash(i, 1) % 5), h2 = 12 + (hash(i, 2) % 26), top = 50 - h2;
    R(g, x, top, w, h2, ['#8aa0b0', '#98aab6', '#7e94a4'][i % 3]); R(g, x, top, 1, h2, 'rgba(255,255,255,0.25)'); // les tours dans la brume de chaleur
    for (let r = 0; r < h2 - 3; r += 3) R(g, x + 1, top + 2 + r, w - 2, 1, 'rgba(60,80,100,0.18)');
  }
  R(g, 112, 4, 2, 46, '#7e94a4'); R(g, 110, 18, 6, 32, '#7e94a4'); // la très haute tour
  sea(g, t, { cols: ['#4a8a9a', '#407e8e', '#367282', '#2c6676'], crest: '#d8ecf0' }, 50, 50, 84);
  const sh = sceneShip(o), bx = bowAt(sh, 58, 100), wy = 81;
  sh.draw(g, bx, wy);
  quay(g, 84);
  const gx = Math.round(bx + sh.x(0.8)), gy = Math.round(wy + sh.rim(0.8)), foot = gx + (84 - gy);
  gangway(g, gx, gy, 84);
  const loaded = Math.min(3, Math.floor(t * 1.1));
  van(g, 154, 92, 1, loaded);
  person(g, 140, 77, '#e8e4d8', { head: '#c9946a', legs: '#3a3a44' }); R(g, 143, 79, 2, 3, '#f4f1e6'); // le costume clair, son carnet
  for (let i = 0; i < 3; i++) { // les dockers (bleu et gris, jamais l'orange de nos matelots)
    const k = (t * 0.45 + i / 3) % 1, back = k > 0.5, d = 150 - foot, x = back ? 150 - (k - 0.5) * 2 * d : foot + k * 2 * d;
    person(g, x, 77, ['#2a3040', '#3a3a44', '#2a3a4a'][i], { head: ['#a8784e', '#c9946a', '#8a5a3a'][i], step: Math.floor(t * 5 + i) % 2 });
    if (!back) carton(g, x - 1, 74, 5, 3);
  }
  vignette(g, 'rgba(60,60,40,A)', 0.15);
}

// ---------- Cigarettes de contrebande : un quai poussiéreux, des motos, une rue ----------
// Plan large : l'après-midi brûlant, la grue du navire pose une palette de cartons sous film ; des motos attendent, on
// les charge jusqu'au ciel et elles filent une à une. Gros plan : un cutter ouvre le carton, des cartouches de paquets
// sans marque ; une main en sort un paquet, une cigarette, le briquet, la fumée. Plan large : au soleil couchant, une rue
// où l'on vend des paquets sur des plateaux, le kiosque officiel rideau baissé, une moto chargée passe.
const PACK = { body: '#f0eee6', band: '#2a3a6a', line: '#c8a040' }; // bande bleu marine (le vert d'eau rappelait une marque de mentholées)
function pack(g, x, y, w = 5, h = 7) {
  x = Math.round(x); y = Math.round(y);
  R(g, x, y, w, h, PACK.body); R(g, x, y, w, 2, PACK.band); R(g, x, y + 2, w, 1, PACK.line); R(g, x + w - 1, y, 1, h, 'rgba(0,0,0,0.12)');
}
function cigaretteStreet(g, t, u) {
  g.drawImage(bands('sky-dust-dusk', ['#e8a860', '#f0c080', '#f4d4a0', '#f8e4c0'], 70), 0, 0);
  disc(g, 30, 52, 9, '#fff0c0');
  for (let i = 0; i < 7; i++) { // les immeubles bas, béton et crépi, enseignes sans lettres, réservoirs d'eau
    const x = i * 30 - 6, h2 = 24 + (hash(i, 4) % 14), top = 70 - h2, c = ['#c8b090', '#b8a48a', '#d4bc98'][i % 3];
    R(g, x, top, 28, h2, c); R(g, x, top, 28, 1, '#e0ccaa');
    R(g, x + 4, top - 4, 6, 4, '#8a8e90'); R(g, x + 5, top - 5, 4, 1, '#a0a4a6');
    for (let k = 0; k < 3; k++) R(g, x + 3 + k * 9, top + 6, 5, 6, '#4a3a2a');
    R(g, x + 3, top + 15, 22, 4, ['#2a7a8a', '#a8402a', '#3a6a3a'][i % 3]);
  }
  R(g, 0, 70, W, 42, '#b89a70'); R(g, 0, 70, W, 1, '#c8aa80'); for (let i = 0; i < 18; i++) R(g, (i * 41) % W, 76 + (i * 13) % 30, 4, 1, '#a88a60');
  R(g, 150, 54, 24, 16, '#6a7a7a'); for (let y = 55; y < 70; y += 2) R(g, 151, y, 22, 1, '#5a6868'); R(g, 148, 52, 28, 3, '#3a4a4a'); // le kiosque officiel, rideau baissé
  for (const [vx, i] of [[20, 0], [70, 1], [116, 2]]) { // les vendeurs sur leur caisse, le plateau de paquets
    R(g, vx, 82, 8, 6, '#6a4a2a'); person(g, vx + 2, 76, ['#5a6a4a', '#4a5a6a', '#7a4a4a'][i], { head: ['#8a5a3a', '#6a4430', '#b07a52'][i], legs: '#3a3a3a' });
    R(g, vx + 7, 80, 12, 2, '#8a6a40'); for (let k = 0; k < 5; k++) { R(g, vx + 8 + k * 2, 79, 1, 1, PACK.body); R(g, vx + 8 + k * 2, 78, 1, 1, PACK.band); }
    smoke(g, vx + 3, 76, t, { n: 6, color: '#d8d4cc', alpha: 0.4, rise: 4, drift: 2, size: 1, seed: i, life: 3 });
  }
  for (let i = 0; i < 4; i++) { // les passants, l'un achète
    const dir = i % 2 ? 1 : -1, x = ((hash(i, 9) % (W + 20)) + dir * t * 8 + (W + 20) * 4) % (W + 20) - 10;
    person(g, x, 86 + (i % 2) * 6, ['#3a4a6a', '#6a3a4a', '#e8e4d8', '#4a6a5a'][i], { head: '#8a5a3a', legs: '#2a2a30', step: Math.floor(t * 5 + i) % 2 });
  }
  const mx = (((u ?? t) * 46) % 260) - 30; moto(g, mx, 104, 5, '#3a3a44', t); // une moto chargée passe dans la poussière
  for (let d = 0; d < 6; d++) disc(g, mx - 4 - d * 4, 103 - (d % 2), 2 + d, `rgba(214,190,150,${(0.5 - d * 0.08).toFixed(2)})`);
}
export function darkSmokes(g, t, o) {
  if (t >= DARK_CUT[0] && t < DARK_CUT[1]) {
    const s = t - DARK_CUT[0];
    R(g, 0, 0, W, H, '#2a2018');
    g.save(); g.scale(2, 2);
    R(g, 0, 44, 100, 12, '#3a2e22');
    R(g, 14, 16, 60, 28, '#b8925e'); R(g, 14, 16, 60, 1, '#d0aa74'); R(g, 14, 43, 60, 1, '#8a6a40'); // le grand carton
    const cut = clamp01(s / 0.7), open = ease(clamp01((s - 0.7) / 0.3));
    if (open < 1) { R(g, 14, 16, Math.round(cut * 60), 1, '#3a2a18'); const kx = 14 + cut * 60; R(g, kx, 12, 2, 5, '#c8ccd0'); R(g, kx, 7, 3, 6, '#e8c030'); R(g, kx - 1, 4, 5, 4, '#a8784e'); } // le cutter, la main
    if (open > 0) {
      for (let c = 0; c < 6; c++) for (let r = 0; r < 2; r++) { // les cartouches de paquets, sans marque
        const x = 16 + c * 9.5, y = 18 + r * 12; R(g, x, y, 8, 11, PACK.body); R(g, x, y, 8, 3, PACK.band); R(g, x, y + 3, 8, 1, PACK.line); R(g, x + 7, y, 1, 11, 'rgba(0,0,0,0.12)');
      }
      const fl = Math.round(open * 5); R(g, 10, 16 - fl, 4, fl + 1, '#a8824e'); R(g, 74, 16 - fl, 4, fl + 1, '#a8824e'); // les rabats rabattus de côté
    }
    // La main sort un paquet, une cigarette en sort, le briquet, la fumée.
    const take = ease(clamp01((s - 1.1) / 0.5));
    if (take > 0) {
      const px = 36 + take * 50, py = 20 - take * 10;
      pack(g, px, py, 7, 10); R(g, px + 2, py + 10, 4, 3, '#a8784e'); R(g, px + 1, py + 13, 6, 56 - py - 13, '#3a4a6a'); // la main, la manche jusqu'au bas de l'image
      if (s > 1.6) { R(g, px + 3, py - 4, 1, 4, '#f8f6f0'); R(g, px + 3, py - 1, 1, 1, '#d8a060'); } // la cigarette qui dépasse
      if (s > 1.85 && s < 2.15) flame(g, px + 3, py - 5, t, 2, 3);
      if (s > 2.0) { R(g, px + 3, py - 5, 1, 1, '#ff7a3a'); smoke(g, px + 3, py - 6, t, { n: 8, color: '#e8e4dc', alpha: 0.5, rise: 5, drift: 2, size: 1, seed: 4, life: 2 }); }
    }
    g.restore();
    vignette(g, 'rgba(30,20,10,A)', 0.35);
    return;
  }
  if (t >= DARK_CUT[1]) { cigaretteStreet(g, t, t - DARK_CUT[1]); vignette(g, 'rgba(40,24,10,A)', 0.25); return; }
  g.drawImage(bands('sky-dust-day', ['#d8c8a0', '#e0d0a8', '#e8d8b4', '#efe0c0'], 50), 0, 0);
  disc(g, 40, 18, 8, '#fff4d0'); disc(g, 40, 18, 14, 'rgba(255,244,208,0.25)');
  for (let i = 0; i < 12; i++) { const x = 100 + i * 9, h2 = 3 + (hash(i, 5) % 5); R(g, x, 50 - h2, 8, h2, ['#c8b898', '#b8a888'][i % 2]); } // la ville basse, au loin
  sea(g, t, { cols: ['#5a8a8c', '#4f7f82', '#467478', '#3c686c'], crest: '#d8e4e0' }, 50, 50, 84);
  const sh = sceneShip(o), bx = bowAt(sh, 54, 96), wy = 81;
  sh.draw(g, bx, wy);
  quay(g, 84); R(g, 0, 84, W, 28, 'rgba(200,170,120,0.35)');
  // La grue du navire pose la palette de cartons sous film sur le quai.
  const dx = Math.round(bx + sh.x(0.6)), dy = deckUnder(sh, bx, wy, dx), down = ease(clamp01(t / 1.4));
  const hx = dx + 26, hy = Math.round(dy - 20 + down * (74 - (dy - 20)));
  line(g, dx, dy, hx, dy - 22, '#8a8f6a'); if (down < 1) R(g, hx, dy - 22, 1, hy - dy + 22, '#3a3f46');
  const left = 6 - Math.min(6, Math.max(0, Math.floor((t - 1.4) * 3))); // ce qui reste sur la palette
  R(g, hx - 6, hy + 8, 13, 2, '#8a6a40');
  for (let i = 0; i < left; i++) carton(g, hx - 6 + (i % 2) * 7, hy + 4 - Math.floor(i / 2) * 4, 6, 4, '#c8a878');
  if (left) R(g, hx - 6, hy + 4 - Math.ceil(left / 2) * 4 + 4, 13, Math.ceil(left / 2) * 4, 'rgba(240,248,255,0.22)'); // le film plastique
  // Les motos attendent, on les charge, elles filent une à une.
  for (let i = 0; i < 3; i++) {
    const n = Math.max(0, Math.min(5, Math.floor((t - 1.5 - i * 0.25) * 5))), go = t - 2.4 - i * 0.22;
    const x = hx + 30 + i * 18 + (go > 0 ? go * go * 90 : 0), y = 92 + i * 6;
    moto(g, x, y, n, '#3a3a44', go > 0 ? t : 0);
    if (go > 0) for (let d = 0; d < 4; d++) disc(g, x - 3 - d * 3, y - 1, 1 + d, `rgba(214,190,150,${(0.45 - d * 0.1).toFixed(2)})`);
  }
  const k = (t * 1.2) % 1, cx = hx + 4 + (k < 0.5 ? k * 2 : 2 - k * 2) * 18; // le docker fait la navette
  person(g, cx, 77, '#4a5a6a', { head: '#8a5a3a', step: Math.floor(t * 6) % 2 }); if (k < 0.5) carton(g, cx - 1, 74, 5, 3, '#c8a878');
  vignette(g, 'rgba(60,40,10,A)', 0.2);
}

// ---------- Déchets toxiques : un vieux quai la nuit, une décharge, l'aube sur les toits ----------
// Plan large : un crépuscule de fumées, un appontement rouillé loin de toute ville ; un tuyau noir va du pont du navire à trois vieux camions-citernes
// peints d'une goutte de pétrole (les faux papiers), une fuite verte au raccord ; le premier camion part. Gros plan : à la
// décharge, le chauffeur ouvre la vanne, la boue noire et verte gicle dans la fosse, il recule le nez dans le coude. Plan
// large : l'aube sur la décharge au bord des cabanes, des fûts éventrés suintent, une brume jaune-vert rampe vers les
// toits ; une femme qui porte une jarre s'arrête, la main sur la bouche. Sobre : personne ne tombe.
const SLUDGE = ['#1e2a14', '#2e3e18', '#4a6a1a', '#8ac82a'];
function tankTruck(g, x, y, c = '#6a5a48') {
  x = Math.round(x); y = Math.round(y);
  R(g, x + 1, y - 10, 20, 7, c); R(g, x, y - 9, 22, 5, c); R(g, x + 1, y - 10, 20, 1, 'rgba(255,255,255,0.15)');
  for (let i = 0; i < 4; i++) R(g, x + 3 + i * 5, y - 8 + (i % 2), 2, 1, '#8a4a2a'); // la rouille
  R(g, x + 9, y - 8, 3, 3, '#e08a2a'); R(g, x + 10, y - 9, 1, 1, '#e08a2a'); // la goutte de pétrole peinte : les faux papiers
  R(g, x + 22, y - 10, 7, 8, '#4a4038'); R(g, x + 24, y - 9, 4, 3, '#1c2228'); R(g, x, y - 3, 29, 1, '#1a1a1a');
  disc(g, x + 5, y, 2, '#0e0f10'); disc(g, x + 17, y, 2, '#0e0f10'); disc(g, x + 25, y, 2, '#0e0f10');
}
function drum(g, x, y, ooze = 0, t = 0, tilt = false) {
  x = Math.round(x); y = Math.round(y);
  if (tilt) { R(g, x, y + 2, 7, 5, '#3a5a7a'); R(g, x + 2, y + 2, 1, 5, '#2a4058'); R(g, x + 5, y + 2, 1, 5, '#2a4058'); R(g, x, y + 3, 7, 1, '#5a7a9a'); R(g, x + 6, y + 2, 1, 5, '#1a2a3a'); R(g, x + 3, y + 5, 1, 1, '#8a4a2a'); }
  else { R(g, x, y, 5, 7, '#3a5a7a'); R(g, x, y + 2, 5, 1, '#2a4058'); R(g, x, y + 5, 5, 1, '#2a4058'); R(g, x + 1, y, 1, 7, '#5a7a9a'); R(g, x + 4, y, 1, 7, '#2a4058'); R(g, x + 3, y + 3, 1, 1, '#8a4a2a'); R(g, x, y, 5, 1, '#6a8aa8'); }
  if (ooze) { const k = Math.floor(t * 2) % 2; R(g, x + (tilt ? 7 : 4), y + 6, 2 + ooze, 1, SLUDGE[2]); R(g, x + (tilt ? 8 : 5), y + 6, 1, 1, SLUDGE[3 - k]); }
}
function dumpDawn(g, t, u) {
  g.drawImage(bands('sky-dump-dawn', ['#3a3a44', '#6a5a5a', '#a07a6a', '#d8a888'], 66), 0, 0);
  for (let i = 0; i < 12; i++) { // les cabanes, tôles rouillées
    const x = 96 + i * 9 + (i % 3), h2 = 6 + (hash(i, 6) % 4);
    R(g, x, 66 - h2, 8, h2, ['#6a5a48', '#5a4e40', '#7a6a54'][i % 3]); R(g, x - 1, 65 - h2, 10, 2, ['#8a8e90', '#9a6a4a', '#7a7e80'][i % 3]); R(g, x + 3, 62, 2, 4, '#2a2018');
  }
  R(g, 0, 66, W, 46, '#5a5040'); R(g, 0, 66, W, 1, '#6a604c');
  for (let i = 0; i < 6; i++) { const x = hash(i, 8) % 90, w = 14 + hash(i, 9) % 14; g.fillStyle = ['#4a4236', '#544a3c'][i % 2]; g.beginPath(); g.moveTo(x, 72); g.lineTo(x + w / 2, 62 + (i % 3)); g.lineTo(x + w, 72); g.fill(); } // les tas d'ordures
  for (let i = 0; i < 30; i++) R(g, hash(i, 1) % W, 68 + hash(i, 2) % 40, 1, 1, ['#8a8a7a', '#a8483a', '#3a6a8a', '#d8d0b8'][i % 4]);
  g.fillStyle = SLUDGE[1]; g.beginPath(); g.ellipse(70, 90, 34, 7, 0, 0, PI * 2); g.fill(); // la fosse
  g.fillStyle = SLUDGE[0]; g.beginPath(); g.ellipse(70, 91, 28, 5, 0, 0, PI * 2); g.fill();
  for (let i = 0; i < 5; i++) { const k = (t * 0.7 + i / 5) % 1; if (k < 0.3) R(g, 50 + i * 9, 89 + (i % 2) * 2, 1, 1, SLUDGE[3]); } // les bulles
  R(g, 46, 88, 30, 1, 'rgba(216,168,136,0.35)'); // l'aube sur la boue
  drum(g, 30, 82, 2, t, true); drum(g, 104, 84, 1, t); drum(g, 112, 86, 2, t, true); drum(g, 40, 96, 1, t);
  // La brume jaune-vert qui rampe vers les toits.
  for (let i = 0; i < 8; i++) { const x = ((i * 40 + t * 6) % 320) - 60; g.fillStyle = 'rgba(184,208,74,0.09)'; g.beginPath(); g.ellipse(x, 64 + (i % 4) * 7, 34, 4, 0, 0, PI * 2); g.fill(); }
  // Les camions, petits au loin, repartent dans la poussière.
  const tx = 150 + (u ?? 0) * 18; R(g, tx, 63, 8, 3, '#6a5a48'); R(g, tx + 8, 62, 3, 4, '#4a4038'); disc(g, tx - 3, 64, 3, 'rgba(160,140,110,0.4)');
  // La femme à la jarre s'arrête, la main sur la bouche.
  const walk = clamp01((u ?? t) / 0.9), wx = 150 - walk * 20;
  person(g, wx, 88, '#a84a3a', { head: '#6a4430', legs: '#5a2a1a', step: walk < 1 ? Math.floor(t * 4) % 2 : 0 }); R(g, wx, 85, 3, 3, '#a8683a'); R(g, wx + 1, 84, 1, 1, '#c88a4a');
  if (walk >= 1) R(g, wx - 1, 89, 1, 1, '#6a4430');
}
export function darkWaste(g, t, o) {
  if (t >= DARK_CUT[0] && t < DARK_CUT[1]) {
    const s = t - DARK_CUT[0];
    g.drawImage(bands('sky-dump-night', ['#0a0c0e', '#0e1214', '#12171a', '#161c20'], 80), 0, 0);
    g.save(); g.scale(2, 2);
    for (let i = 0; i < 4; i++) { const x = i * 30 - 4; g.fillStyle = '#1a1814'; g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 16, 24 + (i % 2) * 4); g.lineTo(x + 34, 40); g.fill(); } // les tas, la nuit
    R(g, 0, 40, 100, 16, '#1e1c18');
    drum(g, 78, 30, 1, t); drum(g, 86, 33, 0, t, true);
    // L'arrière de la citerne : fond rond, la vanne, le tuyau.
    R(g, 0, 8, 18, 28, '#5a4a3a'); R(g, 0, 8, 18, 1, '#7a6a54'); disc(g, 18, 22, 14, '#4a3c30'); disc(g, 18, 22, 12, '#6a5a48'); disc(g, 18, 22, 6, '#5e4e3e'); for (let i = 0; i < 6; i++) R(g, 9 + i * 3, 16 + (i % 3) * 5, 2, 1, '#8a4a2a');
    R(g, 24, 33, 10, 3, '#3a3a3a'); R(g, 33, 32, 2, 5, '#2a2a2a');
    const turn = clamp01((s - 0.2) / 0.4); line(g, 28, 31, 28 + Math.round(Math.cos(turn * PI / 2) * 3), 31 - Math.round(Math.sin(turn * PI / 2) * 3), '#a8302a'); // le volant de la vanne
    const flow = clamp01((s - 0.6) / 0.3);
    if (flow > 0) { // la boue gicle et remplit la fosse
      for (let i = 0; i < 26; i++) { const p = i / 26, x = 35 + p * 18, y = 34 + p * p * 12 + (hash(i, Math.floor(t * 10)) % 2); if (p <= flow) R(g, x, y, 2, 2, SLUDGE[hash(i, Math.floor(t * 8)) % 3 + 1]); }
      const w = Math.round(6 + clamp01((s - 0.8) / 1.4) * 22); g.fillStyle = SLUDGE[1]; g.beginPath(); g.ellipse(54, 48, w, 3, 0, 0, PI * 2); g.fill();
      for (let i = 0; i < 4; i++) if ((Math.floor(t * 3) + i) % 3 === 0) R(g, 48 + i * 4, 47, 1, 1, SLUDGE[3]);
      smoke(g, 54, 46, t, { n: 10, color: '#9ad04a', alpha: 0.3, rise: 4, drift: 2, size: 3, seed: 6, life: 3 });
    }
    const back = clamp01((s - 1.0) / 0.6), mx = 64 + back * 12; // le chauffeur recule, le nez dans le coude
    R(g, mx, 26, 5, 2, '#3a3028'); R(g, mx + 1, 28, 3, 3, '#8a5a3a'); R(g, mx, 31, 5, 7, '#4a4a3a'); R(g, mx, 38, 2, 4, '#2a2a2a'); R(g, mx + 3, 38, 2, 4, '#2a2a2a');
    if (back > 0.3) R(g, mx - 1, 29, 4, 2, '#4a4a3a');
    g.restore();
    vignette(g, 'rgba(10,20,8,A)', 0.4);
    return;
  }
  if (t >= DARK_CUT[1]) { dumpDawn(g, t, t - DARK_CUT[1]); vignette(g, 'rgba(30,30,10,A)', 0.25); return; }
  g.drawImage(bands('sky-waste-smog', ['#3a2a26', '#5a3a2e', '#7a4a32', '#8a5a3a'], 50), 0, 0); // le crépuscule sale, pas la nuit (le quai de nuit est celui de la douane)
  disc(g, 150, 46, 6, '#c86a3a');
  sea(g, t, { cols: ['#3a3430', '#33302c', '#2c2a26', '#262420'], crest: '#8a6a4a' }, 50, 50, 84);
  const sh = sceneShip(o, 'tank'), bx = bowAt(sh, 66, 112), wy = 81;
  sh.draw(g, bx, wy);
  R(g, 0, 84, W, 28, '#2a2620'); R(g, 0, 84, W, 1, '#4a3a2a'); for (let x = 0; x < W; x += 11) R(g, x, 85, 1, 27, '#1e1a16'); // l'appontement rouillé
  R(g, 60, 86, 8, 2, '#141210'); R(g, 130, 96, 6, 2, '#141210'); // des planches manquantes
  // Le tuyau noir, du pont aux camions, la boue qui le parcourt, la fuite verte au raccord.
  const hx = Math.round(bx + sh.x(0.5)), hy = deckUnder(sh, bx, wy, hx), ex = 128, ey = 86;
  const pt = (p) => [hx + (ex - hx) * p, hy + (ey - hy) * p + Math.sin(p * PI) * 8];
  for (let i = 0; i <= 40; i++) { const [x, y] = pt(i / 40); R(g, x, y, 2, 2, '#121212'); }
  for (let i = 0; i < 3; i++) { const [x, y] = pt((t * 0.6 + i / 3) % 1); R(g, x, y, 2, 1, '#2e3e18'); }
  const [jx, jy] = pt(0.55); R(g, jx - 1, jy, 4, 3, '#3a3a3a');
  for (let i = 0; i < 3; i++) { const k = (t * 1.4 + i / 3) % 1; R(g, jx + 1, jy + 3 + k * (84 - jy - 3), 1, 1, SLUDGE[3]); }
  R(g, jx - 2, 84, 6, 1, SLUDGE[2]);
  // Les trois camions-citernes ; le premier part, plein.
  const go = Math.max(0, t - 2.0);
  tankTruck(g, 168 + go * go * 30, 92); tankTruck(g, 132, 96, '#5a5048'); tankTruck(g, 150, 104, '#6a6050');
  if (go > 0) smoke(g, 167 + go * go * 30, 89, t, { n: 8, color: '#3a3a3a', alpha: 0.5, rise: 3, drift: -2, size: 2, seed: 9, life: 2 });
  person(g, 124, 89, '#3a3a30', { head: '#6a4430', hat: '#2a2a22' }); // le chauffeur près du raccord
  vignette(g, 'rgba(10,20,8,A)', 0.35);
}

// ---------- Les suites au journal télévisé (reportage plein cadre ; le bandeau rouge sous la rangée 98) ----------
// Contrefaçons : dans la cour des douanes, un rouleau compresseur jaune écrase un tapis de faux sacs et de fausses
// montres ; des agents en gilet et un photographe regardent.
export function feedFakes(g, t) {
  g.drawImage(bands('feed-customs', ['#9cbcd4', '#b4cede', '#cadce6', '#dce6ea'], 40), 0, 0);
  R(g, 0, 26, W, 34, '#8a9098'); R(g, 0, 26, W, 2, '#6a7078'); for (let i = 0; i < 4; i++) { R(g, 12 + i * 50, 34, 30, 26, '#6a7078'); for (let y = 35; y < 60; y += 2) R(g, 13 + i * 50, y, 28, 1, '#5a6068'); } // l'entrepôt, ses portes roulantes
  R(g, 0, 60, W, 52, '#a8a8a0'); R(g, 0, 60, W, 1, '#c0c0b8');
  for (let i = 0; i < 4; i++) { const x = 30 + i * 36; person(g, x, 53, '#c8e030', { head: ['#c9946a', '#8a5a3a', '#e0b08a', '#a8784e'][i], legs: '#2a3040' }); } // les agents en gilet
  if (Math.floor(t * 3) % 4 === 0) { R(g, 170, 54, 3, 2, '#2a2a2a'); disc(g, 171, 54, 4, 'rgba(255,255,255,0.7)'); } person(g, 168, 53, '#3a3a44', { head: '#c9946a' }); // le flash du photographe
  const rx = (t - 1.4) * 22 - 8, cx = rx + 34; // le rouleau avance vers la droite
  for (let r = 0; r < 4; r++) for (let k = 0; k < 22; k++) { // le tapis de contrefaçons, écrasé derrière le rouleau
    const x = 4 + k * 9 + (r % 2) * 4, y = 68 + r * 7;
    if (x + 4 < cx) { R(g, x, y + 3, 8, 2, ['#6a4a3a', '#8a7a5a', '#3a3a3a', '#8a3a3a'][(k + r) % 4]); if ((k + r) % 3 === 0) R(g, x + 2, y + 3, 2, 1, '#c8a040'); }
    else if ((k + r) % 3) { const [c, p] = BAGS[(k + r) % 5]; R(g, x, y, 6, 5, c); R(g, x, y, 6, 2, p); }
    else { disc(g, x + 3, y + 3, 2, '#e0b040'); R(g, x + 3, y + 3, 1, 1, '#f4f0e0'); }
  }
  R(g, rx, 66, 26, 10, '#e8b830'); R(g, rx, 66, 26, 1, '#ffd860'); R(g, rx + 2, 54, 1, 12, '#2a2a2e'); R(g, rx + 13, 54, 1, 12, '#2a2a2e'); R(g, rx + 1, 53, 14, 2, '#e8b830'); R(g, rx + 4, 60, 8, 6, '#3a3a3e'); // le corps, l'arceau, le siège
  R(g, rx + 24, 70, 8, 4, '#e8b830'); // le bras
  disc(g, rx + 34, 82, 12, '#5a5e62'); disc(g, rx + 34, 82, 10, '#8a9096'); disc(g, rx + 34, 82, 2, '#3a3a3e'); // le cylindre, de profil
  const a = t * 3; R(g, rx + 34 + Math.round(Math.cos(a) * 7), 82 + Math.round(Math.sin(a) * 7), 2, 2, '#5a5e62');
  disc(g, rx + 8, 84, 9, '#1a1a1a'); disc(g, rx + 8, 84, 3, '#4a4a4a'); // la roue arrière
}
// Cigarettes : un bûcher de cartouches saisies dans une cour, de grandes flammes, la fumée noire ; des agents en
// uniforme sombre, une caméra sur pied.
export function feedSmokes(g, t) {
  g.drawImage(bands('feed-pyre', ['#b8b0a0', '#c8c0b0', '#d4ccbc', '#e0d8c8'], 50), 0, 0);
  R(g, 0, 44, W, 14, '#9a8e7a'); R(g, 0, 44, W, 1, '#aaa08a'); // le mur de la cour
  R(g, 0, 58, W, 54, '#9a8a70'); R(g, 0, 58, W, 1, '#aa9a80');
  smoke(g, 100, 54, t, { n: 26, color: '#3a3632', alpha: 0.75, rise: 14, drift: 6, size: 8, seed: 3, life: 3 }); // la fumée noire
  for (let r = 0; r < 6; r++) for (let k = 0; k <= 5 - r; k++) { // la pyramide de cartons, qui noircit
    const x = 70 + r * 5 + k * 10, y = 86 - r * 6, burnt = (hash(k, r) % 3) === 0 || r > 2;
    carton(g, x, y, 9, 6, burnt ? '#4a3a2a' : '#c8a878');
    if (!burnt) { R(g, x + 1, y + 2, 3, 2, PACK.body); R(g, x + 1, y + 2, 3, 1, PACK.band); }
  }
  for (let i = 0; i < 7; i++) flame(g, 76 + i * 8, 70 + Math.abs(3 - i) * 4, t, 4 + (i % 3) * 2, i); // les flammes
  disc(g, 100, 70, 30, 'rgba(255,160,60,0.12)');
  for (let i = 0; i < 4; i++) { const x = i < 2 ? 22 + i * 12 : 150 + (i - 2) * 12; person(g, x, 80, '#1e2a44', { hat: '#1e2a44', head: ['#c9946a', '#8a5a3a', '#a8784e', '#6a4430'][i], legs: '#141c30' }); } // les agents
  R(g, 182, 78, 8, 5, '#2a2a2e'); R(g, 189, 79, 3, 3, '#4a5a7a'); line(g, 183, 83, 180, 92, '#3a3a3a'); line(g, 186, 83, 186, 92, '#3a3a3a'); line(g, 189, 83, 192, 92, '#3a3a3a'); // la caméra sur pied
  if (Math.floor(t * 2) % 2) R(g, 183, 77, 1, 1, '#ff3b2f');
}
// Déchets : à la décharge, deux silhouettes en combinaison blanche parmi les fûts qui suintent, un détecteur qui
// clignote, le ruban jaune et noir ; derrière, des habitants le visage couvert d'un tissu.
export function feedWaste(g, t) {
  g.drawImage(bands('feed-dump', ['#8a8a78', '#9a9884', '#aaa690', '#b8b49c'], 50), 0, 0);
  for (let i = 0; i < 14; i++) { const x = i * 15 - 4, h2 = 6 + (hash(i, 3) % 5); R(g, x, 50 - h2, 13, h2, ['#6a5a48', '#5a4e40', '#7a6a54'][i % 3]); R(g, x - 1, 49 - h2, 15, 2, ['#8a8e90', '#9a6a4a'][i % 2]); } // les cabanes
  R(g, 0, 50, W, 62, '#6a604c'); R(g, 0, 50, W, 1, '#7a705a');
  for (let i = 0; i < 6; i++) person(g, 20 + i * 30 + (i % 2) * 6, 52, ['#a84a3a', '#3a5a6a', '#6a5a3a', '#5a3a5a', '#4a6a4a', '#8a6a3a'][i], { head: '#6a4430', legs: '#3a3030' }); // les habitants derrière
  for (let i = 0; i < 6; i++) R(g, 20 + i * 30 + (i % 2) * 6, 53, 3, 1, '#e8e0d0'); // le tissu sur le visage
  for (let x = 0; x < W; x += 4) R(g, x, 62, 2, 1, (x / 4) % 2 ? '#1a1a1a' : '#f0d020'); for (const x of [8, 100, 192]) R(g, x, 60, 1, 8, '#8a8a8a'); // le ruban
  g.fillStyle = SLUDGE[1]; g.beginPath(); g.ellipse(100, 84, 60, 9, 0, 0, PI * 2); g.fill(); g.fillStyle = SLUDGE[0]; g.beginPath(); g.ellipse(100, 85, 50, 6, 0, 0, PI * 2); g.fill();
  for (const [x, y, tl] of [[30, 70, 0], [46, 74, 1], [150, 70, 0], [160, 76, 1], [70, 88, 1], [130, 88, 0]]) { g.save(); g.translate(x, y); g.scale(2, 2); drum(g, 0, 0, 1, t, !!tl); g.restore(); }
  for (let i = 0; i < 2; i++) { // les combinaisons blanches, masque, bandes jaunes
    const x = 84 + i * 26 + Math.round(Math.sin(t * 0.8 + i) * 3), y = 66;
    g.save(); g.translate(x, y); g.scale(2, 2);
    R(g, 0, 0, 3, 2, '#e8ecea'); R(g, 0, 1, 3, 1, '#2a2a2a'); R(g, 0, 2, 3, 3, '#e8ecea'); R(g, 0, 4, 3, 1, '#f0d020'); R(g, 0, 5, 1, 2, '#d8dcda'); R(g, 2, 5, 1, 2, '#d8dcda');
    if (i === 0) { R(g, 3, 3, 2, 1, '#3a3a3a'); if (Math.floor(t * 4) % 2) R(g, 4, 2, 1, 1, '#ff3b2f'); } // le détecteur qui clignote
    g.restore();
  }
  for (let i = 0; i < 6; i++) { const x = ((i * 50 + t * 5) % 300) - 50; g.fillStyle = 'rgba(184,208,74,0.1)'; g.beginPath(); g.ellipse(x, 70 + (i % 3) * 8, 36, 5, 0, 0, PI * 2); g.fill(); } // la brume
}
