// Un ouragan frappe un port (demande du propriétaire 2026-12-14 : « une vidéo de la tempête qui frappe les ports ») :
// l'œil passe près du port, qui ferme de 1 à 7 jours. Trois plans, sans texte : le ciel qui tombe et les pavillons
// d'alerte qu'on hisse (deux carrés rouges à cœur noir, le signal d'ouragan des capitaineries), la vague qui passe
// par-dessus le quai (× 2), le port au cœur de la tempête : quai noyé, courant coupé, débris. variant : la côte du port
// ('tropical' : palmiers, maisons basses ; 'city' : tours et portiques), force 10 à 12 : la violence. Le navire du
// joueur à quai s'il y en a un (o.ship), sinon un navire du monde.
import { W, H, hash, clamp01, ease, R, bands, sea, line, vignette, gantry, box, STORM } from './pixel.js';
import { sceneShip, bowAt } from './sceneship.js';

const CUT = [2.6, 4.8];
const PI = Math.PI;
const WORLD_HULL = '#2c3e50';
// Les couleurs de la scène de tempête du jeu (« Dans la tempête ») : mer marine, ciel de coup de vent puis de nuit.
const GALE = ['#262f3d', '#33404f', '#43505f', '#56626f'], NIGHT_SKY = ['#04070d', '#0a1120', '#111b30', '#18263f'];
const FLASH = ['#5b6f99', '#6c80aa', '#7d91bb'];
const WATER = '#14284a', DEEP = '#0d1c33', LIGHT = '#6f8db3', FOAM = '#e8f0f8', STREAK = '#4f6f99', ROPE = '#6a5a40';
const SURGE = 5; // plan 3 : la mer monte de 5 px, le navire avec elle
const shipOf = (o) => (o.ship ? sceneShip(o) : sceneShip({}, 'box', { type: 'feeder', color: WORLD_HULL, name: '', laden: true }));

// Les nuages bas qui filent avec le vent (de gauche à droite).
function scud(g, t, f, c) {
  for (let i = 0; i < 9; i++) {
    const w = 30 + hash(i, 32) % 34, x = ((hash(i, 31) % 280) + t * (50 + 30 * f)) % 280 - 60, y = 4 + (hash(i, 33) % 36);
    R(g, x, y, w, 4, c); R(g, x + 6, y - 2, w - 14, 2, c);
  }
}
// Un palmier couché par le vent : le tronc qui plie, les palmes qui fouettent vers la droite.
function palm(g, x, y, h, t, bend, k = 0) {
  let tx = x, ty = y;
  for (let i = 0; i <= h; i++) { const p = i / h; tx = x + p * p * bend; ty = y - i; R(g, tx, ty, 2, 1, '#5a4430'); }
  for (let j = 0; j < 6; j++) {
    const a = -0.5 + j * 0.28 + Math.sin(t * 9 + j + k) * 0.18, L = 9 + (j % 2) * 3;
    for (let s = 0; s < L; s++) { const xx = tx + 1 + Math.cos(a) * s * (0.6 + bend / 30), yy = ty + Math.sin(a) * s + s * s * 0.03; R(g, xx, yy, 1, 1, s < L - 3 ? '#2f6a3a' : '#3f8a4a'); }
  }
}
// Le mât de la capitainerie : vergue et deux pavillons d'ouragan (carré rouge, carré noir net au centre) ; seul le
// battant (le bout libre) claque au vent.
function warnMast(g, x, gy, top, t, up, f) {
  R(g, x, top, 1, gy - top, '#c8ccd0'); R(g, x - 6, top + 4, 13, 1, '#c8ccd0');
  const hy = Math.round(gy - 10 - (gy - 10 - (top + 6)) * up); // la drisse qui monte
  for (let n = 0; n < 2; n++) {
    const fy = hy + n * 9;
    for (let c = 0; c < 8; c++) {
      const dy = c >= 6 ? Math.round(Math.sin(t * (10 + 4 * f) - c * 0.8 + n)) : 0;
      R(g, x + 1 + c, fy + dy, 1, 7, '#d8282a');
    }
    R(g, x + 3, fy + 2, 3, 3, '#000000'); // le carré noir, fixe
  }
}
// La pluie d'ouragan : des traits obliques, poussés par le vent (w, h : la zone, en pixels de la scène ou du gros plan).
function storm(g, t, n, f, w = W, h = H) {
  for (let i = 0; i < n; i++) {
    const x = (hash(i, 11) % (w + 30) + t * (90 + 40 * f) * w / W) % (w + 30) - 15, y = (hash(i, 12) % h + t * 190 * h / H) % h;
    line(g, x, y, x + 3, y + 5, 'rgba(190,205,220,0.45)');
  }
}
function city(g, t, lit) { // les tours derrière le port : des fenêtres allumées, ou le courant coupé
  for (let b = 0; b < 14; b++) {
    const x = b * 15 - 4, h = 18 + hash(b, 1) % 30, w = 12 + hash(b, 2) % 4;
    R(g, x, 70 - h, w, h, b % 2 ? '#1c2534' : '#232d3e');
    for (let wy = 3; wy < h - 2; wy += 4) for (let wx = 2; wx < w - 2; wx += 3) {
      const on = hash(b * 97 + wy * 7 + wx, 3) % 100 < 45 * lit;
      if (on) R(g, x + wx, 70 - h + wy, 1, 2, '#f0d890');
    }
  }
}
function tropical(g, t, f, k) { // maisons basses colorées, toits de tôle, palmiers
  const cols = ['#c87850', '#e0c070', '#6aa0a8', '#d89aa0', '#9ab070'];
  for (let b = 0; b < 9; b++) {
    const x = 8 + b * 21, h = 9 + hash(b, 4) % 6;
    R(g, x, 70 - h, 16, h, cols[b % 5]); R(g, x - 1, 70 - h - 2, 18, 2, '#8a8e92');
    R(g, x + 4, 70 - h + 3, 3, 3, '#2a2e34'); R(g, x + 10, 70 - h + 3, 3, 3, '#2a2e34');
  }
  for (let i = 0; i < 5; i++) palm(g, 14 + i * 42 + (i % 2) * 9, 70, 22 + (i % 3) * 4, t, 6 + 10 * k, i);
}
function quaySide(g, y) { // le quai au premier plan, ses bittes d'amarrage
  R(g, 0, y, W, H - y, '#5b6068'); R(g, 0, y, W, 1, '#8a9099');
  for (let x = 0; x < W; x += 24) R(g, x, y + 1, 1, H - y, '#50555c');
  for (let x = 10; x < W; x += 30) { R(g, x, y - 2, 3, 2, '#2a2e34'); }
}
// Les amarres : de la bitte la plus proche, à l'arrière de la poupe et à l'avant de l'étrave, jusqu'au pont.
function moor(g, sh, bx, wy, qy) {
  for (const [fr, side] of [[0.06, -1], [0.94, 1]]) {
    const dx = bx + sh.x(fr), dy = Math.round(wy + sh.deck(fr));
    let bol = 10 + 30 * Math.round((dx + side * 14 - 10) / 30);
    bol = Math.max(10, Math.min(190, bol));
    line(g, dx, dy, bol + 1, qy - 2, ROPE);
  }
}
// Le rivage d'en face : un quai (ville) ou une grève (tropiques), sur lequel posent tours, portiques et maisons.
function shore(g, o) {
  const c = o.variant === 'city' ? ['#3a4250', '#59616e'] : ['#6e6248', '#8a7c5c'];
  R(g, 0, 70, W, 3, c[0]); R(g, 0, 70, W, 1, c[1]);
}
// Paquets de mer qui jaillissent le long du quai (bouffées régulières, plus hautes à force 12).
function spray(g, t, y, f, n = 5) {
  for (let i = 0; i < n; i++) {
    const per = 1.1 + (i % 3) * 0.25, k = ((t + i * 0.37) % per) / per, x0 = 12 + hash(i, Math.floor((t + i * 0.37) / per)) % 176;
    for (let j = 0; j < 12; j++) {
      const v = 0.5 + (hash(i * 13 + j, 9) % 50) / 100, dx = (j - 6) * 1.2 + k * 10;
      R(g, x0 + dx, y - Math.sin(k * PI) * (14 + 12 * f) * v, 1, 1, j % 3 ? '#e8f0f8' : '#9fb4d0');
    }
  }
}

function backdrop(g, t, o, f, dark, lit) {
  if (o.variant === 'city') {
    city(g, t, lit);
    gantry(g, 128, 70, { raised: true, color: '#c8a040', top: 40 }); gantry(g, 160, 70, { raised: true, color: '#c8a040', top: 40 }); // les flèches relevées
  } else tropical(g, t, f, 0.5 + 0.5 * dark);
  shore(g, o);
}

// Le gros plan (× 2, 100 × 56) : la vague arrive de la droite à vitesse constante, se dresse, passe la bordure du
// quai sans marquer d'arrêt, sa lèvre retombe sur le quai et la nappe d'eau file vers la gauche.
function closeUp(g, t, s, f) {
  g.drawImage(bands('hu-close', NIGHT_SKY, H), 0, 0);
  g.save(); g.scale(2, 2);
  for (let x = 54; x < 100; x++) { // la mer, à droite, sous le niveau du quai, hachée
    const y = 40 + Math.round(Math.sin(x / 4 - t * 6) * 1.5);
    R(g, x, y, 1, 56 - y, WATER); R(g, x, y, 1, 1, LIGHT);
  }
  R(g, 0, 30, 54, 26, '#5b6068'); R(g, 0, 30, 54, 1, '#8a9099'); R(g, 53, 30, 1, 26, '#3e434a'); for (let x = 0; x < 54; x += 18) R(g, x, 31, 1, 25, '#50555c'); // le quai
  R(g, 20, 25, 6, 5, '#2a2e34'); R(g, 19, 24, 8, 2, '#3a3e44'); // la bitte
  const pull = Math.sin(t * 3) * 2; line(g, 25, 26, 100, 2 + pull, ROPE); // l'amarre tendue vers le navire
  const H0 = 30 + 8 * f;
  const cx = 104 - s * 30; // le pied du front : il avance sans jamais s'arrêter
  const rise = Math.sin(clamp01(s / 1.3) * PI / 2), sink = ease(clamp01((62 - cx) / 26)); // monte au large, s'effondre sur le quai
  const hgt = H0 * rise * (1 - sink);
  if (hgt > 1) {
    const top = Math.round(40 - hgt), L = Math.round(hgt * 0.75), tip = cx - 3 - L;
    for (let x = Math.max(0, Math.floor(tip)); x < 100; x++) {
      const floor = x < 54 ? 30 : 41; // au-dessus du quai, l'eau s'arrête sur le quai
      if (x >= cx) { // le dos, en pente douce ; l'écume seulement près de la crête
        const y = Math.round(40 - hgt * Math.exp(-(((x - cx) / 16) ** 2)));
        if (y < floor) { R(g, x, y, 1, floor - y, WATER); R(g, x, y, 1, 1, x - cx < 5 ? FOAM : LIGHT); }
        if (hash(x, Math.floor(t * 10)) % 4 === 0 && y + 6 < floor) R(g, x, y + 4 + hash(x, 2) % 8, 1, 2, STREAK);
      } else if (x >= cx - 3) { // le front, sous la crête : la même eau, striée d'écume qui coule vers le quai
        if (top < floor) { R(g, x, top, 1, floor - top, WATER); R(g, x, top, 1, 2, FOAM); }
        for (let y = top + 3; y < floor; y += 3) if (hash(x * 7 + y, Math.floor(t * 12)) % 3 === 0) R(g, x, y, 1, 2, FOAM);
      } else { // la lèvre : elle avance au-dessus du vide et retombe vers le quai ; dessous, le creux reste ouvert
        const a = (cx - 3 - x) / Math.max(1, L - 3), ly = Math.round(top + a * a * hgt * 0.7), th = Math.max(3, Math.round(7 - a * 3));
        if (ly < floor) { R(g, x, ly, 1, Math.min(th, floor - ly), LIGHT); R(g, x, ly, 1, 1, FOAM); if (a > 0.5) R(g, x, ly + th - 1, 1, 1, FOAM); }
      }
    }
    if (hgt > 8) for (let i = 0; i < 24; i++) { const k = (t * 1.5 + i / 24) % 1; R(g, tip - k * 10 + hash(i, 5) % 8, top + hgt * 0.6 - Math.sin(k * PI) * 8 + k * 6, 1, 1, FOAM); } // les embruns au bout de la lèvre
  }
  const fx = 54 - Math.max(0, s - 1.05) * 48; // la nappe d'eau, lancée par la lèvre, file vers la gauche à la même allure
  if (fx < 54) {
    for (let x = Math.max(0, Math.round(fx)); x < 54; x++) { R(g, x, 27 + (hash(x, Math.floor(t * 8)) % 2), 1, 3, 'rgba(20,40,74,0.7)'); R(g, x, 27, 1, 1, LIGHT); if (hash(x, 3) % 3 === 0) R(g, x, 26, 1, 1, FOAM); }
    for (let i = 0; i < 30; i++) { const k = (s * 1.5 + i / 30) % 1; R(g, fx + hash(i, 5) % 30, 27 - Math.sin(k * PI) * (6 + hash(i, 6) % 10), 1, 1, FOAM); }
  }
  storm(g, t, 35 + 20 * f, f, W / 2, H / 2); // la pluie, à l'échelle du gros plan
  g.restore();
  vignette(g, 'rgba(0,0,0,A)', 0.45);
}

export function paintHurricanePort(g, t, o) {
  const f = clamp01(((o.force ?? 11) - 10) / 2);
  if (t >= CUT[0] && t < CUT[1]) return closeUp(g, t, t - CUT[0], f);
  const late = t >= CUT[1], u = late ? t - CUT[1] : t;
  const dark = late ? 1 : ease(clamp01(t / 2.2)); // le ciel qui tombe pendant le premier plan
  const flash = late && (u % 2.6) > 1.6 && (u % 2.6) < 1.7;
  g.drawImage(bands('hu-gale', GALE, 70), 0, 0);
  g.globalAlpha = dark; g.drawImage(bands('hu-night', NIGHT_SKY, 70), 0, 0); g.globalAlpha = 1;
  if (flash) { g.globalAlpha = 0.6; g.drawImage(bands('hu-flash', FLASH, 70), 0, 0); g.globalAlpha = 1; line(g, 60, 0, 54, 14, '#fffbe6'); line(g, 54, 14, 62, 18, '#fffbe6'); line(g, 62, 18, 56, 34, '#fffbe6'); }
  scud(g, t, f, dark > 0.5 ? '#1a2436' : '#3a4656');
  backdrop(g, t, o, f, dark, late ? 0 : 1); // plan 3 : le courant coupé, même sous l'éclair
  const lift = late ? SURGE : 0;
  sea(g, t, STORM, 73, 73, 86, 2 + Math.round(2 * f));
  const sh = shipOf(o), bx = bowAt(sh, 92, 172), roll = Math.sin(t * 2.2) * Math.min(0.02 + 0.02 * f, 2 / sh.len) * (late ? 1 : dark);
  const wy = Math.round(84 - lift + Math.sin(t * 2.2 + 1) * (late ? 1.5 : dark));
  sh.draw(g, bx, wy, { slope: roll });
  for (let x = 0; x < W; x++) if (hash(x, Math.floor(t * 6)) % 5 === 0) R(g, x, 85 - lift, 1, 1, FOAM); // l'écume au pied du quai, ou de la coque
  quaySide(g, 86);
  moor(g, sh, bx, wy, 86);
  warnMast(g, 188, 86, 30, t, late ? 1 : ease(clamp01((t - 0.4) / 1.4)), f);
  spray(g, t, 86, f, late ? 7 : Math.round(2 + 3 * dark));
  if (late) { // le quai noyé : la mer monte par-dessus, une nappe marine à crête ondulée ; les débris qui filent
    for (let x = 0; x < W; x++) {
      const y = 88 + Math.round(Math.sin(x / 7 - t * 4) * 1.2 + Math.sin(x / 3 + t * 6) * 0.6);
      g.globalAlpha = 0.6; R(g, x, y, 1, H - y, WATER); g.globalAlpha = 1;
      R(g, x, y, 1, 1, hash(x, Math.floor(t * 6)) % 4 ? LIGHT : FOAM);
    }
    if (o.variant === 'city') { // un conteneur vide qui flotte et glisse sur le quai
      const k = (u * 0.35) % 1; box(g, -10 + k * 220, 90 + Math.round(Math.sin(u * 5)), '#c0392b', 8, 4);
    } else for (let i = 0; i < 3; i++) { // des tôles de toit qui volent
      const k = ((u * 0.5 + i * 0.33) % 1), x = -10 + k * 230, y = 40 + i * 12 - Math.sin(k * PI * 2 + i) * 8;
      g.save(); g.translate(x, y); g.rotate(k * 9 + i); R(g, -3, -1, 7, 2, '#9aa0a6'); g.restore();
    }
  }
  storm(g, t, Math.round((late ? 80 : 20 + 60 * dark) + 30 * f), f);
  vignette(g, 'rgba(0,0,0,A)', 0.3 + 0.2 * dark);
}
