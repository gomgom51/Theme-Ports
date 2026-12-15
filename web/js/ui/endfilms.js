// Les films de fin de partie (demande du propriétaire 2026-12-15 : « une vidéo pour chaque chanson, jouée au gagnant,
// sur le thème de la chanson »). Un film par chanson de fin, de la longueur de la chanson, calé sur elle
// (app.audio.endPlaying() : { id, t }), sur sa propre horloge si la musique est coupée.
// id : 'endDomination' « Hissez le pavillon », 'endReputation' « Les ports vous saluent », 'endLegend' « On chantera
// votre nom », 'endShadow' « Ni foi ni loi », 'end' « Au soleil couchant » (date limite), 'endLost' « Le quai désert ».
// o.color, o.ships (navires du gagnant, sceneShipOf), o.rivals (couleurs des autres compagnies).
import { W, H, hash, clamp01, ease, R, bands, sea, line, vignette, gulls, smoke, gantry, box, stars, rain, DAY, NIGHT } from './pixel.js';
import { sceneShip } from './sceneship.js';
import { logoMask } from './officepx.js';
import { isLightColor } from './logos.js';
import { sceneShipOf } from './sceneship.js';
import { h } from './dom.js';
import { scenesOn } from './scenes.js';
import { shipsOf } from '../sim/core.js';
import { ranking } from '../sim/game.js';
import { shipValue } from '../sim/economy.js';
import { officeShot, OFFICE_SCENE } from './officescene.js';

const PI = Math.PI;
const SKIN = ['#e8b98f', '#a86f4c', '#f0c8a0', '#8d5a3b', '#c68a5e', '#e0aa80'];
const GOLD = '#f2cf4a', GOLD_D = '#c9a24a';
const DEFAULT_TYPES = ['pc_panamax', 'vraquier_handy', 'petrolier_mr', 'feeder'];

function fleetShip(o, i, far = 1) {
  const s = o.ships?.[i];
  return s ? sceneShip({ ship: s, color: o.color }, 'box', { far, name: far < 1 ? '' : undefined })
    : sceneShip({}, 'box', { type: DEFAULT_TYPES[i % DEFAULT_TYPES.length], color: o.color || '#2f8f2a', name: '', laden: true, far });
}
// Un pavillon qui flotte (w × h) : le pavillon de maison de la compagnie, son emblème au centre (logos.js) ; seul le
// battant ondule. Sans logo (pavillon d'un rival, guirlande), une bande blanche.
// rev : la hampe à droite, le battant vers la gauche (un navire qui file vers la droite).
function flag(g, x, y, c, t, w = 10, h = 6, k = 0, logo = null, rev = false) {
  const m = logo && h >= 6 ? logoMask(logo, h - 2) : null, ink = isLightColor(c) ? '#1a1a1a' : '#ffffff';
  const mx = m ? Math.round((w - m[0].length) / 2) : 0, my = m ? Math.round((h - m.length) / 2) : 0;
  for (let i = 0; i < w; i++) {
    const dy = Math.round(Math.sin(t * 6 - i * 0.7 + k) * (i / w) * 1.5), px = rev ? w - 1 - i : i;
    R(g, x + px, y + dy, 1, h, c);
    if (m) { const col = px - mx; if (col >= 0 && col < m[0].length) m.forEach((row, j) => { if (row[col]) R(g, x + px, y + dy + my + j, 1, 1, ink); }); }
    else if (!logo) R(g, x + px, y + dy + Math.floor(h / 2) - 1, 1, 1, 'rgba(255,255,255,0.7)');
  }
}
// Le pavillon de maison au mât de beaupré d'un navire posé en (bx, wy), étrave à droite : il flotte vers l'arrière.
function bowFlag(g, sh, bx, wy, o, t) {
  const px = bx - 5, top = Math.round(wy + sh.deck(0.97)) - 14;
  R(g, px, top, 1, 14, '#d8dce0');
  flag(g, px - 12, top, o.color, t, 12, 8, 0, o.logo || 'ancre', true);
}
// Le pavillon de maison accroché droit à une tringle de laiton (au mur, au marbre) : sa couleur, son emblème.
// Un Z de sommeil, 5 × 5 : barre du haut, diagonale, barre du bas.
function zee(g, x, y, c) { R(g, x, y, 5, 1, c); R(g, x + 3, y + 1, 1, 1, c); R(g, x + 2, y + 2, 1, 1, c); R(g, x + 1, y + 3, 1, 1, c); R(g, x, y + 4, 5, 1, c); }
function crest(g, x, y, s, o) {
  const c = o.color || '#2f8f2a', w = Math.round(s * 1.5), m = logoMask(o.logo || 'ancre', s - 4), ink = isLightColor(c) ? '#1a1a1a' : '#ffffff';
  R(g, x - 2, y - 2, w + 4, 2, GOLD_D); R(g, x - 3, y - 3, 2, 3, GOLD); R(g, x + w + 1, y - 3, 2, 3, GOLD); // la tringle et ses pommeaux
  R(g, x, y, w, s, c); R(g, x, y, w, 1, 'rgba(255,255,255,0.25)'); R(g, x + w - 1, y, 1, s, 'rgba(0,0,0,0.2)');
  if (m) m.forEach((r, j) => r.forEach((on, i) => { if (on) R(g, x + Math.round((w - m[0].length) / 2) + i, y + 2 + j, 1, 1, ink); }));
}
function pole(g, x, top, gy, c = '#c8ccd0') { R(g, x, top, 1, gy - top, c); R(g, x - 1, top - 1, 3, 1, GOLD_D); }
// Un marin vu de face (3 × 7, comme person) qui lève sa chope en cadence ; up : 0 bras baissé, 1 levé.
function toaster(g, x, y, c, k, up, mug = true) {
  x = Math.round(x); y = Math.round(y);
  const skin = SKIN[k % SKIN.length];
  R(g, x + 1, y, 1, 1, k % 2 ? '#f4f4f4' : '#2a2f38'); R(g, x, y, 3, 1, k % 2 ? '#f4f4f4' : '#2a2f38'); // le bonnet
  R(g, x + 1, y + 1, 1, 1, skin); R(g, x, y + 2, 3, 3, c); R(g, x, y + 5, 1, 2, '#2a2f38'); R(g, x + 2, y + 5, 1, 2, '#2a2f38');
  if (up) { R(g, x + 3, y, 1, 2, skin); if (mug) { R(g, x + 3, y - 2, 2, 2, '#f0e0b0'); R(g, x + 3, y - 2, 2, 1, '#ffffff'); } }
  else { R(g, x + 3, y + 2, 1, 2, skin); if (mug) R(g, x + 3, y + 3, 2, 2, '#f0e0b0'); }
}
// Les foules : dessinées × 2 (coordonnées en demi-pixels de scène), pour qu'on voie les visages et les chopes.
function big(g, fn) { g.save(); g.scale(2, 2); fn(); g.restore(); }
function sky(g, key, cols, h = 70) { g.drawImage(bands(key, cols, h), 0, 0); }
function sun(g, x, y, r, c, glow) {
  g.globalAlpha = 0.25; for (let dy = -r - 4; dy <= r + 4; dy++) { const w = Math.round(Math.sqrt(Math.max(0, (r + 4) ** 2 - dy * dy))); R(g, x - w, y + dy, 2 * w + 1, 1, glow); } g.globalAlpha = 1;
  for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy))); R(g, x - w, y + dy, 2 * w + 1, 1, c); }
}
function quayFront(g, y, c = '#5b6068', top = '#8a9099') { R(g, 0, y, W, H - y, c); R(g, 0, y, W, 1, top); for (let x = 0; x < W; x += 24) R(g, x, y + 1, 1, H - y, 'rgba(0,0,0,0.12)'); }
function confetti(g, t, cols, n = 30) {
  for (let i = 0; i < n; i++) { const x = (hash(i, 61) % W + Math.sin(t * 2 + i) * 6), y = (hash(i, 62) % H + t * (20 + hash(i, 63) % 20)) % H; R(g, x, y, 1 + (i % 2), 1, cols[i % cols.length]); }
}

// ---------- 1. Seul maître à bord : « Hissez le pavillon » (35 s, chœur de marins, pieds qui frappent) ----------
const DOM = [
  [0, 9, function arrive(g, t, o) { // l'entrée du port : le navire amiral en tête, la flotte en ligne derrière
    sky(g, 'ef-day', ['#6fa8d0', '#8fc0dc', '#b4d6e6', '#d6eaf0']);
    R(g, 0, 50, W, 6, '#7a9a8a'); R(g, 0, 50, W, 1, '#9ab8a6'); // la côte au loin
    sea(g, t, DAY, 56, 56, H, 1);
    for (let i = 2; i >= 1; i--) { const sh = fleetShip(o, i, 0.55), bx = Math.round(-30 + t * 9 - i * 46 + 70); sh.draw(g, bx, 64 + i * 0); }
    const lead = fleetShip(o, 0, 0.8), bx = Math.round(40 + t * 9); lead.draw(g, bx, 80);
    bowFlag(g, lead, bx, 80, o, t);
    R(g, 150, 70, 50, 10, '#6a6e76'); R(g, 150, 70, 50, 1, '#9aa0a8'); // la jetée
    R(g, 178, 46, 8, 24, '#f4f4f4'); R(g, 178, 52, 8, 3, '#d0392b'); R(g, 178, 60, 8, 3, '#d0392b'); R(g, 177, 44, 10, 2, '#3a3e44'); // le phare
    gulls(g, t, 3, [120, 30], -1);
  }],
  [9, 18, function flags(g, t, o) { // sur le quai : les couleurs des rivaux descendent, celles du gagnant montent
    sky(g, 'ef-day', ['#6fa8d0', '#8fc0dc', '#b4d6e6', '#d6eaf0']);
    sea(g, t, DAY, 64, 64, 78, 1); quayFront(g, 78);
    const riv = o.rivals?.length ? o.rivals : ['#7f8c8d', '#8e44ad', '#2c6fbb'];
    for (let i = 0; i < 3; i++) {
      const x = 40 + i * 56, k = clamp01((t - 1 - i * 2.2) / 2.2);
      pole(g, x, 12, 78);
      flag(g, x + 1, Math.round(14 + k * 52), riv[i % riv.length], t, 12, 7, i); // le pavillon rival qui descend
      flag(g, x + 1, Math.round(66 - ease(clamp01((t - 2 - i * 2.2) / 2.4)) * 52), o.color, t, 16, 10, i + 1, o.logo || 'ancre'); // le vôtre qui monte
      big(g, () => toaster(g, (x - 8) / 2, 41, '#3b4b63', i, Math.floor(t * 2.2 + i) % 2, false)); line(g, x, 40, x - 2, 82, '#d8c8a0'); // le docker sur la drisse
    }
  }],
  [18, 28, function chorus(g, t, o) { // le chœur sur le quai, devant les tavernes : chopes levées, on frappe du pied
    sky(g, 'ef-gold', ['#e8a860', '#f0bc70', '#f6d08a', '#f8e0a8']);
    const fr = ['#8a4a3a', '#6a5a7a', '#3a6a7a', '#9a7a3a', '#7a3a4a'];
    for (let b = 0; b < 7; b++) { const x = b * 30 - 6, h = 34 + hash(b, 3) % 14; R(g, x, 70 - h, 28, h, fr[b % 5]); R(g, x - 1, 70 - h - 3, 30, 3, '#3a2a24'); R(g, x + 4, 70 - h + 6, 8, 8, '#f0d090'); R(g, x + 16, 70 - h + 6, 8, 8, '#f0d090'); R(g, x + 10, 54, 8, 16, '#3a2418'); flag(g, x + 20, 70 - h - 12, o.color, t, 9, 6, b, o.logo || 'ancre'); R(g, x + 19, 70 - h - 12, 1, 12, '#c8ccd0'); } // les façades, leurs pavillons
    quayFront(g, 70, '#6a5a4a', '#8a7a6a');
    big(g, () => { for (let i = 0; i < 11; i++) { const beat = Math.floor((t * 2.2) + (i % 2)) % 2; toaster(g, 4 + i * 9 + (i % 2) * 2, 37 + (i % 3) * 4 - (beat ? 1 : 0), i % 3 ? o.color : '#3b4b63', i, beat); } });
    R(g, 96, 98, 10, 8, '#7a2a22'); R(g, 97, 99, 8, 6, '#e8e0c8'); for (let k = 0; k < 4; k++) R(g, 98 + k * 2, 99, 1, 6, '#3a2a20'); // l'accordéon
    confetti(g, t, [o.color, '#ffffff', GOLD]);
  }],
  [28, 35, function tower(g, t, o) { // le grand pavillon se déroule sur la tour du port, la flotte salue à la sirène
    sky(g, 'ef-gold', ['#e8a860', '#f0bc70', '#f6d08a', '#f8e0a8']);
    sea(g, t, DAY, 70, 70, H, 1);
    for (let i = 0; i < 3; i++) { const sh = fleetShip(o, i, 0.5); sh.draw(g, 20 + i * 62 + sh.len, 90); smoke(g, 20 + i * 62 + sh.len * 0.3, 90 + sh.deck(0.3) - 6, t, { color: '#f4f4f4', alpha: 0.8, n: 6, life: 1.2, rise: 10 }); }
    R(g, 88, 22, 24, 48, '#9a8a78'); for (let y = 26; y < 70; y += 4) R(g, 88, y, 24, 1, '#8a7a68'); for (let x = 88; x < 112; x += 4) R(g, x, 18, 2, 4, '#9a8a78'); R(g, 96, 30, 8, 10, '#3a2a24'); R(g, 97, 50, 6, 8, '#3a2a24'); // la tour du port, ses créneaux
    R(g, 99, 2, 2, 16, '#1a1a1e'); R(g, 97, 1, 6, 2, '#1a1a1e'); // le mât de fer noir
    for (const bx of [76, 114]) { R(g, bx - 1, 24, 12, 2, '#1a1a1e'); for (let x = 0; x < 10; x++) { const sw = Math.round(Math.sin(t * 3 + x * 0.3) * 0.6); R(g, bx + x, 26, 1, 30 - (x > 2 && x < 7 ? 4 - Math.abs(x - 4.5) * 1.2 : 0) + sw, x % 3 ? '#b02a2a' : '#8a1e1e'); } } // les bannières de drap rouge sur leur potence de fer noir (la domination)
    const k = ease(clamp01(t / 2.5)); flag(g, 101, 4, o.color, t, Math.round(10 + 34 * k), Math.round(8 + 16 * k), 0, k > 0.5 ? (o.logo || 'ancre') : null); // il se déroule
    confetti(g, t, [o.color, '#ffffff', GOLD], 40);
  }],
];

// ---------- 2. La plus respectée : « Les ports vous saluent » (48 s, hymne noble) ----------
const REP = [
  [0, 12, function tropic(g, t, o) { // port tropical : les remorqueurs-pompes font l'arche d'eau, la foule agite vos couleurs
    sky(g, 'ef-trop', ['#4fa6d8', '#78bce0', '#a6d4ea', '#cfe8f0']);
    R(g, 0, 52, W, 8, '#d8c890'); for (let i = 0; i < 5; i++) { const x = 12 + i * 40; R(g, x, 34, 2, 18, '#6a5030'); for (let j = 0; j < 5; j++) line(g, x + 1, 34, x + 1 + Math.cos(-2.6 + j * 0.55) * 9, 34 + Math.sin(-2.6 + j * 0.55) * 4 + 3, '#3f8a4a'); }
    sea(g, t, DAY, 60, 60, 92, 1);
    const sh = fleetShip(o, 0, 0.6), bx = 130; sh.draw(g, bx, 80);
    for (const [tx, d] of [[30, 1], [176, -1]]) { // les remorqueurs-pompes et leurs arches d'eau au-dessus du navire
      R(g, tx - 7, 85, 16, 4, '#c0392b'); R(g, tx - 6, 89, 14, 1, '#8a2a20'); R(g, tx - 2, 80, 7, 5, '#f4f4f4'); R(g, tx, 77, 2, 3, '#c0392b');
      for (let s = 0; s < 70; s++) { const p = s / 70, x = tx + 1 + d * p * 62, y = 77 - Math.sin(p * PI) * 40; R(g, x, y, 2, 2, (s + Math.floor(t * 14)) % 5 ? '#e8f4f8' : '#a8d4e8'); if (p > 0.85 && hash(s, Math.floor(t * 8)) % 2) R(g, x + (hash(s, 3) % 5) - 2, y + 3 + hash(s, 4) % 6, 1, 1, '#e8f4f8'); }
    }
    quayFront(g, 92, '#b8a878', '#d8c898');
    big(g, () => { for (let i = 0; i < 11; i++) { const x = 3 + i * 9, y = 48 + (i % 2) * 3, up = Math.floor(t * 1.5 + i) % 2; toaster(g, x, y, ['#e0c070', '#6aa0a8', '#d89aa0', '#f4f4f4'][i % 4], i, 1, false); R(g, x + 3, y - 4 - up, 1, 4, '#8a6a3a'); flag(g, x + 4, y - 4 - up, o.color, t, 4, 3, i); } }); // la foule agite vos couleurs
  }],
  [12, 24, function city(g, t, o) { // port de ville au crépuscule : les portiques baissent la flèche pour saluer
    sky(g, 'ef-dusk', ['#3a3a6a', '#7a5a8a', '#d08a7a', '#f0b880']);
    for (let b = 0; b < 12; b++) { const x = b * 17, h = 16 + hash(b, 7) % 22; R(g, x, 60 - h, 14, h, '#3a3550'); for (let wy = 4; wy < h - 2; wy += 4) if (hash(b, wy) % 3) R(g, x + 3, 60 - h + wy, 2, 2, '#f0d890'); }
    sea(g, t, NIGHT, 60, 60, 86, 1);
    const sh = fleetShip(o, 0, 0.8); sh.draw(g, 120, 80);
    for (let i = 0; i < 3; i++) { gantry(g, 20 + i * 60, 86, { color: '#c8a040', raised: false, top: 46, reach: 40 }); flag(g, 24 + i * 60, 34, o.color, t, 8, 5, i); }
    quayFront(g, 86);
    big(g, () => { for (let i = 0; i < 10; i++) toaster(g, 5 + i * 10, 46 + (i % 2) * 3, '#3b4b63', i, Math.floor(t * 1.4 + i) % 2, false); });
  }],
  [24, 34, function north(g, t, o) { // port du Nord sous la neige : le phare salue de ses éclats, les gens du port lèvent leurs lanternes
    sky(g, 'ef-snow', ['#5a6a80', '#7a8aa0', '#9aa8b8', '#c0c8d0']);
    for (let b = 0; b < 8; b++) { const x = b * 26 - 4, h = 14 + hash(b, 21) % 12; R(g, x, 62 - h, 22, h, ['#8a3a2a', '#3a5a6a', '#c8a050', '#5a3a4a'][b % 4]); R(g, x - 1, 62 - h - 3, 24, 4, '#f4f8fc'); R(g, x + 8, 62 - h + 4, 5, 5, '#f0d890'); } // maisons, toits enneigés
    sea(g, t, NIGHT, 62, 62, 86, 1);
    R(g, 176, 30, 8, 32, '#f4f4f4'); R(g, 176, 38, 8, 3, '#d0392b'); R(g, 176, 50, 8, 3, '#d0392b'); R(g, 175, 26, 10, 4, '#3a3e44');
    if (Math.floor(t * 1.5) % 2 === 0) { g.globalAlpha = 0.3; for (let i = 0; i < 30; i++) R(g, 175 - i * 3, 27 - i * 0.4, 3, 2 + i * 0.15, '#fff6c0'); g.globalAlpha = 1; R(g, 177, 27, 6, 2, '#fff6c0'); } // les éclats du phare
    const sh = fleetShip(o, 0, 0.7), bx = Math.round(40 + t * 6); sh.draw(g, bx, 82); bowFlag(g, sh, bx, 82, o, t);
    quayFront(g, 86, '#8a9098', '#f4f8fc'); R(g, 0, 86, W, 2, '#f4f8fc');
    big(g, () => { for (let i = 0; i < 10; i++) { const x = 4 + i * 10, y = 49 + (i % 2) * 3; toaster(g, x, y, ['#3b4b63', '#7a2a2a', '#2a5a4a'][i % 3], i, 1, false); R(g, x + 3, y - 3, 2, 2, '#ffd98a'); } });
    for (let i = 0; i < 50; i++) R(g, (hash(i, 31) % W + Math.sin(t + i) * 4), (hash(i, 32) % H + t * 14) % H, 1, 1, '#ffffff'); // la neige
  }],
  [34, 48, function marble(g, t, o) { // dernier refrain : le quai de marbre blanc et or, les lanternes qui montent au ciel, la guirlande des ports
    sky(g, 'ef-night', ['#06101f', '#0c1830', '#122040', '#1a2a4e']); stars(g, t, 30, 50);
    sea(g, t, NIGHT, 62, 62, 80, 1); R(g, 0, 62, W, 1, '#3a5a80'); for (let x = 10; x < W; x += 46) for (let y = 66; y < 80; y += 3) R(g, x - 1 + Math.sin(y + t * 3) * 2, y, 4, 1, '#c8a050'); // l'horizon, les reflets des lampadaires
    const sh = fleetShip(o, 0, 0.7); sh.draw(g, 150, 78);
    const pal = [o.color, '#ffffff', '#3b8fd8', '#e8b43a', '#d84a4a', '#5fb06a'];
    for (let i = 0; i < 26; i++) { const x = i * 8, y = 18 + Math.round(Math.sin(i / 25 * PI) * 8); R(g, x, y, 1, 1, '#9aa0a8'); R(g, x + 1, y + 1, 4, 4, pal[i % pal.length]); } // la guirlande
    R(g, 0, 80, W, H - 80, '#e8e4dc'); R(g, 0, 80, W, 2, '#fffaf0'); for (let i = 0; i < 14; i++) line(g, hash(i, 1) % W, 84 + hash(i, 2) % 26, hash(i, 1) % W + 12, 86 + hash(i, 2) % 26, '#c8c0b4'); // le marbre blanc veiné
    for (let x = 10; x < W; x += 46) { R(g, x, 48, 3, 32, GOLD_D); R(g, x - 2, 46, 7, 2, GOLD); R(g, x - 1, 42, 5, 4, '#ffe8a0'); g.globalAlpha = 0.2; R(g, x - 5, 38, 13, 12, '#ffe8a0'); g.globalAlpha = 1; } // les lampadaires d'or
    for (let i = 0; i < 9; i++) { const k = (t * 0.12 + i / 9) % 1, x = 20 + hash(i, 11) % 160 + Math.sin(t + i) * 3, y = 78 - k * 70; R(g, x, y, 2, 3, '#ffcf70'); R(g, x, y + 3, 2, 1, '#e08a30'); } // les lanternes qui s'envolent
    R(g, 18, 50, 40, 34, '#f4f0e8'); R(g, 16, 48, 44, 3, GOLD); R(g, 18, 50, 1, 34, '#d8d0c4'); R(g, 57, 50, 1, 34, '#c8c0b4'); R(g, 14, 82, 48, 4, '#d8d0c4'); // la stèle de marbre, debout sur le quai, son fronton d'or
    crest(g, 26, 56, 16, o); // votre pavillon, tendu sur la stèle
  }],
];

// ---------- 3. Compagnie légendaire : « On chantera votre nom » (48 s, la taverne qui chante votre saga) ----------
function tavern(g, t, fire = 1) {
  R(g, 0, 0, W, H, '#3a2418'); for (let x = 0; x < W; x += 14) R(g, x, 0, 1, H, '#2e1c12'); // les planches
  R(g, 0, 14, W, 5, '#5a3a22'); R(g, 0, 14, W, 1, '#7a5232'); // la poutre
  R(g, 10, 44, 46, 40, '#5a5250'); R(g, 18, 56, 30, 28, '#1a0e08'); R(g, 6, 40, 54, 5, '#6a4a2a'); // la cheminée, le manteau
  for (let i = 0; i < 9; i++) { const h = 6 + (hash(i, Math.floor(t * 10)) % 8) * fire; R(g, 22 + i * 3, 84 - h, 3, h, i % 2 ? '#f0a030' : '#e05a20'); R(g, 23 + i * 3, 84 - h * 0.6, 1, h * 0.6, '#ffe070'); }
  g.globalAlpha = 0.12 + 0.04 * Math.sin(t * 9); R(g, 0, 0, W, H, '#f0a040'); g.globalAlpha = 1; // la lueur du feu
  R(g, 0, 96, W, 16, '#2a1a10'); R(g, 0, 96, W, 1, '#4a3020'); // le plancher
}
function bottleShip(g, x, y, o) { // le navire en bouteille, sur le manteau
  R(g, x, y, 22, 9, 'rgba(200,230,220,0.35)'); R(g, x, y, 22, 1, 'rgba(255,255,255,0.6)'); R(g, x + 22, y + 3, 4, 3, 'rgba(200,230,220,0.45)'); R(g, x + 26, y + 3, 2, 3, '#8a5a2b');
  R(g, x + 3, y + 5, 15, 2, o.color || '#2f8f2a'); R(g, x + 6, y + 2, 1, 3, '#e8e0d0'); R(g, x + 11, y + 1, 1, 4, '#e8e0d0'); R(g, x + 7, y + 2, 3, 2, '#f4f0e8'); R(g, x + 12, y + 1, 3, 3, '#f4f0e8');
}
function cup(g, x, y, s = 1) { R(g, x, y, 5 * s, 3 * s, GOLD); R(g, x + s, y + 3 * s, 3 * s, s, GOLD_D); R(g, x + 2 * s, y + 4 * s, s, 2 * s, GOLD_D); R(g, x + s, y + 6 * s, 3 * s, s, GOLD); R(g, x - s, y, s, 2 * s, GOLD_D); R(g, x + 5 * s, y, s, 2 * s, GOLD_D); R(g, x + s, y, s, s, '#fff4c0'); }
const LEG = [
  [0, 14, function singer(g, t, o) { // le vieux marin chante seul au coin du feu ; on l'écoute
    tavern(g, t); bottleShip(g, 22, 31, o);
    R(g, 76, 82, 8, 3, '#6a4a2a'); R(g, 77, 85, 1, 11, '#4a3020'); R(g, 82, 85, 1, 11, '#4a3020'); // le tabouret
    R(g, 76, 66, 8, 16, '#3b4b63'); R(g, 77, 58, 6, 7, '#e0aa80'); R(g, 76, 56, 8, 3, '#2a2f38'); R(g, 77, 63, 6, 4, '#e8e8e8'); R(g, 78, 65, 4, 2, '#d8d8d8'); // le vieux, sa barbe blanche
    const sing = Math.floor(t * 3) % 2; R(g, 79, 62, 2, sing ? 2 : 1, '#3a1a10'); // la bouche
    for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; R(g, 86 + k * 14, 56 - k * 16 + Math.sin(k * 9) * 2, 2, 2, 'rgba(255,240,200,' + (1 - k).toFixed(2) + ')'); } // les notes
    R(g, 108, 82, 84, 4, '#6a4a2a'); R(g, 112, 86, 2, 10, '#4a3020'); R(g, 186, 86, 2, 10, '#4a3020'); big(g, () => { for (let i = 0; i < 5; i++) toaster(g, 57 + i * 8, 34, i % 2 ? '#3b4b63' : '#6a3a2a', i, 0); }); // on l'écoute, attablés
  }],
  [14, 30, function saga(g, t, o) { // la fumée de sa pipe raconte : votre navire sur la vague, vos trophées qui brillent
    tavern(g, t, 0.7);
    g.globalAlpha = 0.85; for (let dy = -30; dy <= 30; dy++) { const w = Math.round(80 * Math.sqrt(1 - (dy / 31) ** 2)); R(g, 100 - w, 50 + dy, 2 * w, 1, dy % 3 ? '#cfc4b0' : '#bfb4a0'); } g.globalAlpha = 1; // le nuage de fumée
    const k = (t * 0.25) % 1, wv = Math.sin(k * PI * 2);
    for (let x = 30; x < 170; x++) { const y = 66 + Math.round(Math.sin(x / 9 + t * 2) * 3 + Math.exp(-(((x - 100) / 18) ** 2)) * -14); R(g, x, y, 1, 80 - y, '#8a8070'); R(g, x, y, 1, 1, '#f4f0e8'); }
    const sh = fleetShip(o, 0, 0.45); sh.draw(g, 100 + Math.round(sh.len / 2), 54 + Math.round(wv), { slope: 0.08 * wv });
    for (let i = 0; i < 5; i++) { const on = Math.floor(t * 2 + i) % 3 === 0; cup(g, 36 + i * 30, 26, 1); if (on) R(g, 38 + i * 30, 23, 1, 2, '#ffffff'); }
  }],
  [30, 48, function crestUp(g, t, o) { // changement de ton : votre écusson au-dessus du feu, toute la salle lève sa chope (on ne voit que les bras)
    tavern(g, t, 1.4);
    crest(g, 79, 10, 28, o);
    cup(g, 40, 30, 2); cup(g, 148, 30, 2);
    bottleShip(g, 150, 62, o); g.globalAlpha = 0.25 + 0.15 * Math.sin(t * 4); R(g, 148, 58, 30, 16, '#fff0c0'); g.globalAlpha = 1; // le navire en bouteille brille
    for (let i = 0; i < 12; i++) { const x = 6 + i * 16 + Math.round(Math.sin(t * 2.6 + i) * 2), y = 84 - (Math.floor(t * 2.6 + i * 0.5) % 2) * 3; R(g, x + 2, y + 6, 4, 30, i % 3 ? '#3b4b63' : o.color); R(g, x + 2, y + 2, 4, 4, SKIN[i % 6]); R(g, x, y - 6, 8, 8, '#f0e0b0'); R(g, x, y - 6, 8, 2, '#ffffff'); R(g, x + 8, y - 4, 2, 4, '#d8c890'); } // les chopes levées
    for (let i = 0; i < 7; i++) { const x = 4 + i * 30; R(g, x, 100, 24, 12, i % 2 ? '#3b4b63' : '#4a3a2a'); R(g, x + 7, 90, 10, 11, ['#3a2418', '#1a1a1a', '#6a4a2a', '#8a8a8a'][i % 4]); R(g, x + 6, 88, 12, 3, i % 3 ? '#2a2f38' : '#f4f4f4'); } // la salle, de dos, chante
  }],
];

// ---------- 4. La flotte fantôme : « Ni foi ni loi » (54 s, chanson à boire pirate, sombre) ----------
const NOIR = '#0a0a12', PURPLE = '#8a4ad8', FOG = 'rgba(150,140,170,0.18)';
// Un navire teinté (ombre de la flotte fantôme, silhouette au soleil couchant) : dessiné à part, puis recouvert de la teinte.
let tintCv = null;
function tinted(g, sh, bx, wy, c, a, opts) {
  if (!tintCv) tintCv = document.createElement('canvas');
  tintCv.width = W; tintCv.height = H; const tg = tintCv.getContext('2d'); tg.imageSmoothingEnabled = false;
  sh.draw(tg, bx, wy, opts); tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = a; tg.fillStyle = c; tg.fillRect(0, 0, W, H);
  g.drawImage(tintCv, 0, 0);
}
function fog(g, t, y0, n = 5) { for (let i = 0; i < n; i++) { const x = ((hash(i, 81) % 260) + t * (6 + i)) % 260 - 60; g.fillStyle = FOG; g.fillRect(Math.round(x), y0 + i * 5, 70 + i * 10, 4); } }
function knife(g, x, y) { // le couteau de marin planté pointe en bas dans la table (jamais un poignard ni une épée : pas de garde)
  R(g, x, y - 14, 3, 8, '#5a3a22'); R(g, x, y - 14, 1, 8, '#7a5232'); R(g, x + 1, y - 12, 1, 1, '#c8ccd0'); R(g, x + 1, y - 9, 1, 1, '#c8ccd0'); // le manche de bois, ses rivets
  R(g, x, y - 6, 3, 1, '#9aa0a8'); // la mitre
  R(g, x, y - 5, 3, 2, '#d8dce0'); R(g, x, y - 3, 2, 2, '#d8dce0'); R(g, x, y - 1, 1, 1, '#d8dce0'); R(g, x + 2, y - 5, 1, 2, '#a8acb0'); R(g, x + 1, y - 3, 1, 2, '#a8acb0'); // la lame effilée, le tranchant
  R(g, x - 1, y, 3, 1, '#2a1a10'); // la pointe disparaît dans le bois
}
const SHA = [
  [0, 14, function silent(g, t, o) { // le port se tait : les fenêtres s'éteignent une à une, la flotte glisse dans la brume
    sky(g, 'ef-noir', ['#04030a', '#08060f', '#0e0a18', '#140f22']);
    for (let b = 0; b < 12; b++) { const x = b * 17, h = 14 + hash(b, 9) % 20; R(g, x, 60 - h, 15, h, '#14121c'); for (let wy = 3; wy < h - 2; wy += 4) { const off = (hash(b * 31 + wy, 4) % 100) / 100 * 12 < t; if (!off) R(g, x + 4, 60 - h + wy, 2, 2, '#e8c870'); } }
    sea(g, t, NIGHT, 60, 60, H, 1);
    for (let i = 0; i < 3; i++) { const sh = fleetShip(o, i, 0.6 - i * 0.1), bx = Math.round(-20 + t * 10 - i * 50); tinted(g, sh, bx, 80 - i * 6, '#2a1a48', 0.42 + i * 0.1); const lx = bx - Math.round(sh.len * 0.12), ly = Math.round(80 - i * 6 + sh.deck(0.88)) - 5; g.globalAlpha = 0.3; R(g, lx - 4, ly - 4, 10, 10, '#c8a0ff'); g.globalAlpha = 1; R(g, lx, ly, 2, 3, '#e0c8ff'); } // le fanal violet
    fog(g, t, 62, 7);
  }],
  [14, 26, function customs(g, t, o) { // la douane dort, la casquette sur les yeux ; une enveloppe sur la table
    R(g, 0, 0, W, H, '#2a2634'); R(g, 0, 80, W, 32, '#3a3442'); R(g, 20, 18, 10, 10, '#e8e0c8'); R(g, 24, 20, 1, 4, '#2a2a2a'); R(g, 24, 23, 3, 1, '#2a2a2a'); // l'horloge : il est tard R(g, 120, 20, 50, 30, '#0a0a14'); R(g, 120, 34, 50, 1, '#2a2632'); R(g, 144, 20, 1, 30, '#2a2632'); // la fenêtre noire
    R(g, 60, 70, 70, 4, '#5a4030'); R(g, 64, 74, 2, 16, '#3a2a20'); R(g, 124, 74, 2, 16, '#3a2a20'); // la table
    R(g, 92, 66, 10, 4, '#e8e0c8'); R(g, 92, 66, 10, 1, '#f8f4e8'); R(g, 96, 67, 2, 2, '#c0392b'); // l'enveloppe, son cachet
    for (const [x, k] of [[44, 0], [134, 1]]) { // deux douaniers assoupis sur leur chaise, la tête penchée, la casquette sur les yeux
      R(g, x - 2, 66, 14, 3, '#5a4030'); R(g, x - 2, 69, 2, 19, '#3a2a20'); R(g, x + 10, 69, 2, 19, '#3a2a20'); R(g, k ? x + 10 : x - 2, 46, 2, 20, '#3a2a20'); // la chaise
      R(g, x, 54, 10, 12, '#2c3e66'); R(g, x + 8, 66, 4, 3, '#2c3e66'); R(g, x + 10, 69, 3, 17, '#1a1a1a'); R(g, x + 1, 66, 4, 3, '#2c3e66'); R(g, x + 3, 69, 3, 17, '#1a1a1a'); // assis, jambes allongées
      const tip = k ? 2 : -2, z = Math.floor(t * 1.2 + k) % 2;
      R(g, x + 2 + tip, 47 + z, 6, 6, SKIN[k * 2]); R(g, x + 1 + tip, 45 + z, 8, 3, '#1a2440'); R(g, x + 1 + tip, 48 + z, 8, 1, GOLD_D); // la tête qui tombe, la casquette rabattue
      for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3 + k * 0.5) % 1, zx = x + 10 + q * 12, zy = 42 - q * 16, c = 'rgba(220,220,255,' + (1 - q).toFixed(2) + ')'; zee(g, Math.round(zx), Math.round(zy), c); } // les z du sommeil
    }
  }],
  [26, 42, function load(g, t, o) { // les cales se remplissent à la lumière violette
    sky(g, 'ef-noir', ['#04030a', '#08060f', '#0e0a18', '#140f22']);
    sea(g, t, NIGHT, 70, 70, H, 1);
    const sh = fleetShip(o, 0, 0.9); tinted(g, sh, 160, 92, '#1a1028', 0.55);
    const [ex, ey] = [60, 34]; line(g, 30, 92, 60, 30, '#4a4458'); line(g, 31, 92, 61, 30, '#4a4458'); R(g, 26, 80, 10, 12, '#3a3448');
    const k = (t * 0.4) % 1, cx = 60 + k * 50, cy = 36 + Math.sin(k * PI) * -6; line(g, cx, 30, cx, cy + 10, '#2a2a2a'); box(g, cx - 5, cy + 10, '#5a3a7a', 10, 6);
    g.globalAlpha = 0.25; for (let dy = 0; dy < 40; dy++) R(g, 100 - dy, 50 + dy, dy * 2, 1, PURPLE); g.globalAlpha = 1; R(g, 98, 46, 4, 3, '#c8a0ff'); // le projecteur violet
    fog(g, t, 74, 6);
  }],
  [42, 54, function toast(g, t, o) { // gros plan sur la table : le couteau planté, les chopes qui trinquent au-dessus ; le grand cri final
    R(g, 0, 0, W, H, '#1a1018'); for (let x = 0; x < W; x += 12) R(g, x, 0, 1, H, '#120a10');
    R(g, 160, 10, 26, 26, '#3a2a34'); for (let dy = -10; dy <= 10; dy++) { const w = Math.round(Math.sqrt(100 - dy * dy)); R(g, 173 - w, 23 + dy, 2 * w, 1, '#0c0a18'); } // le hublot
    R(g, 166, 26, 14, 2, '#1a1430'); R(g, 170, 22, 2, 2, '#c8a0ff'); R(g, 176, 24, 1, 1, '#c8a0ff'); // la flotte et ses fanaux violets, dehors
    const sw = Math.sin(t * 3) * 8; line(g, 100, 0, 100 + sw, 16, '#3a3a3a'); R(g, 96 + sw, 16, 8, 8, '#c8a0ff'); R(g, 98 + sw, 18, 4, 4, '#f0e0ff');
    g.globalAlpha = 0.12; for (let dy = 0; dy < 70; dy++) R(g, 100 + sw - dy, 24 + dy, dy * 2 + 8, 1, '#c8a0ff'); g.globalAlpha = 1; // la lanterne qui balance
    R(g, 0, 78, W, 34, '#4a3020'); R(g, 0, 78, W, 2, '#6a4a2a'); for (let x = 0; x < W; x += 30) R(g, x, 80, 1, 32, '#3a2418'); // la table, en gros plan
    g.save(); g.translate(100, 82); g.scale(3, 3); knife(g, -1, 0); g.restore(); // le couteau planté, pointe en bas, en grand
    const shout = t > 5.5 && t < 7.2, clink = shout ? 0 : Math.round(Math.abs(Math.sin(t * 2)) * 6);
    // Quatre de l'équipage, de dos, assis au bord de la table : chacun lève sa chope d'étain au-dessus de sa tête.
    [[30, '#3a2a3a', '#2a1a20'], [68, '#2a2a3a', '#1a1a1a'], [132, '#3a2a34', '#3a2418'], [170, '#2a2a3a', '#2a1a20']].forEach(([cx, coat, hair], i) => {
      const side = i < 2 ? 1 : -1, mx = cx - 5 + side * (8 + clink), my = 46 - (shout ? 8 : 0) + (i % 2) * 3;
      for (let k = 0; k <= 40; k++) { const ax = Math.round(cx + side * 9 + (mx + 5 - cx - side * 9) * k / 40), ay = Math.round(92 + (my + 9 - 92) * k / 40); R(g, ax - 2, ay, 4, 2, coat); } // le bras, épais, de l'épaule à la chope
      R(g, mx + 2, my + 7, 6, 4, SKIN[i]); // la main
      R(g, mx, my - 4, 10, 11, '#a8a0a0'); R(g, mx, my - 4, 10, 2, '#e8e0f0'); R(g, mx + (side > 0 ? 10 : -2), my - 1, 2, 5, '#787070'); // la chope
      R(g, cx - 15, 90, 30, 22, coat); R(g, cx - 8, 76, 16, 16, hair); R(g, cx - 9, 74, 18, 4, i % 2 ? '#1a1018' : '#4a3a5a'); // le dos, la tête, le bonnet
    });
    if (shout) for (let i = 0; i < 10; i++) R(g, 60 + hash(i, 3) % 80, 30 + hash(i, 4) % 20, 2, 1, '#f0e0ff'); // les éclaboussures du grand cri
  }],
];

// Une pile de liasses de billets (le plus riche : billets verts cernés de brun, comme sa médaille).
function notes(g, x, y, n) { for (let k = 0; k < n; k++) { const yy = y - k * 3; R(g, x, yy, 12, 3, '#6a4a2a'); R(g, x + 1, yy, 10, 2, '#57a86a'); R(g, x + 5, yy, 2, 2, '#e8f5d0'); } }
// ---------- 5. Date limite : « Au soleil couchant » (58 s, les navires rentrent, les coffres pleins) ----------
const TIME = [
  [0, 16, function home(g, t, o) {
    sky(g, 'ef-sunset', ['#3a2a5a', '#a04a5a', '#e07a4a', '#f8b860']);
    sun(g, 100, 62 - t * 0.3, 14, '#ffd27a', '#ffb050');
    sea(g, t, { cols: ['#6a3a4a', '#5a3040', '#4a2838', '#3a2030'], crest: '#f8b860' }, 64, 64, H, 1);
    for (let y = 66; y < H; y += 3) R(g, 92 + Math.sin(y + t * 3) * 3, y, 16 - (y - 66) * 0.1, 1, '#ffd27a'); // le reflet
    for (let i = 0; i < 3; i++) { const sh = fleetShip(o, i, 0.7 - i * 0.12), bx = Math.round(30 + t * 6 + i * 48); tinted(g, sh, bx, 76 + i * 6, '#2a1428', 0.8); }
    gulls(g, t, 3, [150, 30], -1);
  }],
  [16, 28, function chests(g, t, o) { // à quai : les coffres débarqués, l'or qui brille
    sky(g, 'ef-dusk2', ['#2a2a50', '#6a4a6a', '#c07a6a', '#e8a070']);
    sea(g, t, NIGHT, 58, 58, 74, 1);
    const sh = fleetShip(o, 0, 0.9); sh.draw(g, 196, 72);
    gantry(g, 60, 74, { color: '#c8a040', reach: 70, top: 30, trolley: 0.5 + Math.sin(t * 0.5) * 0.2, hoist: 0.6, load: null });
    quayFront(g, 74, '#5a4a40', '#7a6a5a');
    for (let i = 0; i < 6; i++) { const x = 10 + i * 18, y = 92 - (i % 2) * 6; notes(g, x, y, 3 + (i % 3)); } // les liasses de billets, empilées sur le quai
    big(g, () => { for (let i = 0; i < 3; i++) { const k = (t * 0.15 + i / 3) % 1, x = 70 - k * 45, y = 46 + (i % 2) * 3; toaster(g, x, y, o.color, i, 0, false); R(g, x - 1, y - 3, 6, 3, '#57a86a'); R(g, x - 1, y - 3, 6, 1, '#6a4a2a'); R(g, x + 1, y - 2, 2, 1, '#e8f5d0'); } }); // les marins portent les coffres
  }],
  [28, 40, function vault(g, t, o) { // « les coffres pleins » : la salle forte, les liasses jusqu'au plafond, la porte qui se referme
    R(g, 0, 0, W, H, '#3a3430'); for (let y = 0; y < H; y += 8) R(g, 0, y, W, 1, '#322c28');
    for (let c = 0; c < 6; c++) for (let k = 0; k < 9; k++) notes(g, 16 + c * 16, 92 - k * 3 + 3, 1); // les liasses empilées
    for (let c = 0; c < 4; c++) for (let k = 0; k < 6; k++) notes(g, 24 + c * 16, 64 - k * 3, 1);
    R(g, 136, 14, 28, 10, GOLD_D); R(g, 138, 16, 24, 6, '#3a2e1a'); for (let i = 0; i < 4; i++) R(g, 141 + i * 6, 18, 3, 2, GOLD); // la plaque de laiton de la salle forte
    const k = ease(clamp01((t - 5) / 4)), dw = Math.round(70 * (1 - k)); // la porte ronde qui se referme
    R(g, 112, 30, 76, 72, '#2a2622');
    for (let dy = -30; dy <= 30; dy++) { const w = Math.round(Math.sqrt(900 - dy * dy)); R(g, 150 - w, 66 + dy, 2 * w, 1, '#1a1614'); }
    const dx = 150 + Math.round(dw * 0.9) - 30;
    for (let dy = -28; dy <= 28; dy++) { const w = Math.round(Math.sqrt(784 - dy * dy) * (0.3 + 0.7 * k)); R(g, dx + 30 - w, 66 + dy, 2 * w, 1, '#8a8e94'); }
    R(g, dx + 30 - 2, 64, 5, 5, '#c8ccd0'); for (let a = 0; a < 6; a++) line(g, dx + 30, 66, dx + 30 + Math.cos(a + t) * 10 * (0.3 + 0.7 * k), 66 + Math.sin(a + t) * 10, '#5a5e64'); // le volant
    if (k >= 1 && Math.floor(t * 2) % 2) R(g, 180, 36, 3, 3, '#5fd47e'); // le voyant : fermé
  }],
  [40, 58, function dawn(g, t, o) { // la fête a duré jusqu'au matin : les lanternes s'éteignent, l'aube se lève sur la dernière note
    const dawn = clamp01((t - 4) / 12);
    sky(g, 'ef-night2', ['#06101f', '#0c1830', '#122040', '#1a2a4e']);
    g.globalAlpha = dawn; sky(g, 'ef-dawn', ['#5a7ab0', '#a0a0c0', '#f0b890', '#ffd8a0']); g.globalAlpha = 1;
    sun(g, 150, 70 - dawn * 14, 9, '#ffe0a0', '#ffc070');
    stars(g, t, Math.round(26 * (1 - dawn)), 40);
    sea(g, t, NIGHT, 66, 66, 84, 1);
    for (let i = 0; i < 3; i++) { const sh = fleetShip(o, i, 0.45); sh.draw(g, 20 + i * 60 + sh.len, 78); } // la flotte au mouillage
    for (let i = 0; i < 26; i++) { const x = i * 8, y = 26 + Math.round(Math.sin(i / 25 * PI) * 8), on = hash(i, 9) % 100 > dawn * 110; R(g, x + 2, y + 1, 3, 3, on ? '#ffd98a' : '#6a5a40'); } // les lanternes s'éteignent une à une
    quayFront(g, 84, '#4a4048', '#6a6068');
    notes(g, 96, 100, 6); notes(g, 110, 100, 4); // un marin endormi contre les liasses, sa chope renversée
    R(g, 86, 88, 9, 10, o.color); R(g, 80, 96, 10, 3, '#2a2f38'); R(g, 78, 97, 3, 2, '#1a1a1a'); R(g, 89, 82, 6, 6, SKIN[1]); R(g, 88, 81, 8, 2, '#f4f4f4'); R(g, 76, 98, 4, 3, '#f0e0b0'); // un marin endormi, assis contre les liasses, la tête penchée, sa chope à ses pieds
    for (let i = 0; i < 3; i++) { const q = (t * 0.4 + i / 3) % 1, c = 'rgba(255,255,255,' + (1 - q).toFixed(2) + ')', zx = 98 + q * 10, zy = 78 - q * 14; zee(g, Math.round(zx), Math.round(zy), c); } // les z du sommeil
  }],
];

// ---------- 6. Toutes vos compagnies perdues : « Le quai désert » (complainte) ----------
const LOST = [
  [0, 20, function empty(g, t, o) { // la pluie, le quai vide, une amarre qui traîne dans l'eau
    sky(g, 'ef-grey', ['#4a5058', '#5a6068', '#6a7078', '#7a8088']);
    sea(g, t, { cols: ['#3a4a54', '#34444e', '#2e3e48', '#283842'], crest: '#8a9aa4' }, 60, 60, 80, 1);
    quayFront(g, 80, '#4a4e54', '#6a6e74');
    for (let x = 20; x < W; x += 40) { R(g, x, 76, 5, 4, '#2a2e34'); R(g, x - 1, 75, 7, 2, '#3a3e44'); }
    R(g, 61, 74, 5, 2, '#8a7a5a'); for (let i = 0; i < 14; i++) R(g, 64 + i, 74 + Math.round(i * i * 0.04), 1, 2, '#8a7a5a'); R(g, 78, 80, 2, 1, '#8a7a5a'); for (let i = 0; i < 18; i++) R(g, 78 + i * 2, 72 + Math.round(Math.sin(i / 2 + t)), 2, 1, '#6a5a40'); // l'amarre lâche, de la bitte jusqu'à l'eau
    gulls(g, t * 0.3, 1, [140, 50], -1);
    rain(g, t, 70, 'rgba(200,210,220,0.4)', 110, 10);
  }],
  [20, 40, function banker(g, t, o) { // le banquier emporte le pavillon plié ; les volets du bureau tombent
    sky(g, 'ef-grey', ['#4a5058', '#5a6068', '#6a7078', '#7a8088']);
    sea(g, t, { cols: ['#3a4a54', '#34444e', '#2e3e48', '#283842'], crest: '#8a9aa4' }, 66, 66, 88, 1);
    R(g, 20, 30, 80, 58, '#6a6460'); R(g, 20, 28, 80, 3, '#4a4440'); // le bureau de la compagnie
    for (let i = 0; i < 3; i++) { const x = 28 + i * 24, k = ease(clamp01((t - 2 - i * 1.5) / 1.5)); R(g, x, 40, 16, 14, '#2a2e34'); R(g, x, 40, 16, Math.round(14 * k), '#8a8478'); for (let y = 41; y < 40 + 14 * k; y += 2) R(g, x, y, 16, 1, '#6a645a'); } // les volets
    R(g, 52, 62, 16, 26, '#3a2a20'); R(g, 50, 68, 20, 2, '#7a6a5a'); // la porte, une planche en travers
    pole(g, 110, 26, 88); // le mât, vide
    quayFront(g, 88, '#4a4e54', '#6a6e74');
    const x = 120 + t * 4;
    R(g, x, 66, 6, 14, '#2a2e3a'); R(g, x + 1, 60, 4, 5, '#e0c0a0'); R(g, x + 1, 58, 4, 2, '#9a9a9a'); R(g, x + 2, 67, 2, 5, '#8a2a2a'); R(g, x + 1, 80, 2, 8, '#2a2e3a'); R(g, x + 4, 80 + Math.floor(t * 3) % 2, 2, 8 - Math.floor(t * 3) % 2, '#2a2e3a');
    R(g, x - 5, 70, 7, 5, o.color || '#2f8f2a'); R(g, x - 5, 72, 7, 1, 'rgba(255,255,255,0.6)'); // le pavillon plié sous le bras
    rain(g, t, 50, 'rgba(200,210,220,0.35)', 110, 10);
  }],
  [40, 58, function office(g, t, o) { // votre propre bureau (officepx.js), vidé : plus de trophées ni de maquette ; la nuit tombe, la poussière danse
    const shot = (o.office ||= officeShot({ tier: 1, color: o.color, logo: o.logo, model: null, held: { record: [], evil: [] } }))();
    if (shot) { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(shot.canvas, (OFFICE_SCENE.W - W) / 2 * 2, (OFFICE_SCENE.H - H) * 2, W * 2, H * 2, 0, 0, W, H); g.imageSmoothingEnabled = sm; } // le centre de la pièce, un pixel du bureau par pixel du film
    g.globalAlpha = 0.35 + 0.3 * clamp01(t / 14); R(g, 0, 0, W, H, '#14161c'); g.globalAlpha = 1;
    for (let i = 0; i < 16; i++) { const q = (t * 0.05 + i / 16) % 1; R(g, 40 + hash(i, 5) % 120 - q * 10, 30 + hash(i, 6) % 60 - q * 20, 1, 1, '#d8d0b8'); } // la poussière
  }],
  [58, 82, function hope(g, t, o) { // « un jour viendra ton retour » : la pluie cesse, un rayon sur le quai vide, un bateau de papier
    const k = clamp01(t / 6);
    sky(g, 'ef-grey', ['#4a5058', '#5a6068', '#6a7078', '#7a8088']);
    g.globalAlpha = k; sky(g, 'ef-hope', ['#6a7a90', '#8a98a8', '#c8c0b0', '#f0d8b0']); g.globalAlpha = 1;
    sea(g, t, { cols: ['#3a4a54', '#34444e', '#2e3e48', '#283842'], crest: '#c8d0d4' }, 60, 60, 80, 1);
    g.globalAlpha = 0.25 * k; for (let y = 0; y < 80; y++) R(g, 120 - y * 0.6, y, 18 + y * 0.3, 1, '#fff0c0'); g.globalAlpha = 1; // le rayon
    quayFront(g, 80, '#4a4e54', '#6a6e74');
    for (let x = 20; x < W; x += 40) { R(g, x, 76, 5, 4, '#2a2e34'); R(g, x - 1, 75, 7, 2, '#3a3e44'); }
    const bx = 70 + t * 1.5, by = 65 + Math.round(Math.sin(t * 2) * 1); R(g, bx, by, 8, 2, '#f4f0e8'); R(g, bx + 1, by + 2, 6, 1, '#d8d4c8'); R(g, bx + 3, by - 4, 2, 4, '#f4f0e8'); R(g, bx + 3, by - 4, 1, 4, o.color || '#2f8f2a'); // le bateau de papier
    if (k < 1) rain(g, t, Math.round(50 * (1 - k)), 'rgba(200,210,220,0.35)', 110, 10);
  }],
];

const FILMS = { endDomination: DOM, endReputation: REP, endLegend: LEG, endShadow: SHA, end: TIME, endLost: LOST };
export const END_FILM_LENGTH = { endDomination: 35, endReputation: 48, endLegend: 48, endShadow: 54, end: 58, endLost: 82 };
const CUTS = Object.fromEntries(Object.entries(FILMS).map(([k, f]) => [k, f.slice(1).map(([a]) => a)]));

// Gros plans ×2 dans les plans longs (coupe franche) : [début, fin, centre x, centre y] en secondes du film.
const CLOSE = {
  endDomination: [[23, 28, 100, 84]],
  endReputation: [[7, 12, 100, 62], [19, 24, 100, 84], [42, 48, 100, 36]],
  endLegend: [[8, 14, 70, 62], [22, 30, 100, 54]],
  endShadow: [[8, 14, 70, 68], [20, 26, 120, 62], [34, 42, 100, 62]],
  end: [[9, 16, 100, 60], [22, 28, 100, 80], [50, 58, 95, 84]],
  endLost: [[10, 20, 80, 70], [20, 27, 60, 50], [50, 58, 60, 62], [72, 82, 100, 66]],
};
let closeCanvas = null;
export function paintEndFilm(g, t, o) {
  logoMask(o.logo || 'ancre', 8); // l'emblème se charge dès la première image
  const film = FILMS[o.variant] || TIME;
  const shot = film.find(([a, b]) => t >= a && t < b) || film[film.length - 1];
  const cu = (CLOSE[o.variant] || []).find(([a, b]) => t >= a && t < b);
  if (cu) { // le plan peint à part, puis son quart agrandi ×2, en gros pixels
    closeCanvas ||= Object.assign(document.createElement('canvas'), { width: W, height: H });
    const cg = closeCanvas.getContext('2d'); cg.imageSmoothingEnabled = false; cg.clearRect(0, 0, W, H);
    shot[2](cg, t - shot[0], o);
    const sx = Math.round(Math.max(0, Math.min(W / 2, cu[2] - W / 4))), sy = Math.round(Math.max(0, Math.min(H / 2, cu[3] - H / 4)));
    const smooth = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
    g.drawImage(closeCanvas, sx, sy, W / 2, H / 2, 0, 0, W, H);
    g.imageSmoothingEnabled = smooth;
  } else shot[2](g, t - shot[0], o);
  vignette(g, 'rgba(0,0,0,A)', 0.3);
  // Les raccords : un fondu au noir bref à chaque changement de plan, et l'ouverture au noir.
  const near = Math.min(t, Math.max(0, (END_FILM_LENGTH[o.variant] || 58) - t), ...(CUTS[o.variant] || []).map((c) => Math.abs(t - c) * 2.4));
  if (near < 1) { g.globalAlpha = 1 - near; R(g, 0, 0, W, H, '#000000'); g.globalAlpha = 1; }
}

// ---------- Lecture en plein écran, avant l'écran des résultats ----------
// Le film de cette fin : celui de la victoire remportée ; sans victoire, « Le quai désert » si toutes les compagnies des
// joueurs ont fait faillite ou ont été rachetées, sinon « Au soleil couchant » (même règle que endSong dans jukebox.js).
const BY_KIND = { domination: 'endDomination', reputation: 'endReputation', legend: 'endLegend', shadow: 'endShadow' };
export function endFilmOf(state) {
  if (BY_KIND[state.over?.kind]) return BY_KIND[state.over.kind];
  const humans = state.companies.filter((c) => c.human);
  return humans.length && humans.every((c) => c.bankrupt) ? 'endLost' : 'end';
}
// Ce que le film montre : la compagnie gagnante (ou, partie perdue, celle du joueur), ses plus beaux navires, les couleurs
// des autres.
function filmData(app, id) {
  const { state } = app;
  const r = ranking(state);
  const me = state.companies[app.ui.activeCompany];
  const hero = id === 'endLost' ? me || r[0].company : (state.over.winner != null ? state.companies[state.over.winner] : null) || r[0].company;
  const ships = shipsOf(state, hero.id).map((s) => [s, shipValue(state, s)]).sort((a, b) => b[1] - a[1]).map(([s]) => s).slice(0, 3).map((s) => sceneShipOf(state, s));
  const rivals = state.companies.filter((c) => c !== hero && !c.bankrupt && !c.absorbed).map((c) => c.color);
  const office = id === 'endLost' ? officeShot({ tier: hero.level ?? 0, shadow: !!hero.blacklisted, color: hero.color, logo: hero.logo, model: null, held: { record: [], evil: [] } }) : null; // son bureau, vidé
  return { variant: id, color: hero.color, logo: hero.logo, ships, rivals, office };
}

// Le film joue une fois, calé sur la chanson qui joue (app.audio.endPlaying, s'il existe et que c'est bien sa chanson),
// sinon sur sa propre horloge ; « Passer ⏭ » ou Échap le coupent. Puis onDone (l'écran des résultats).
// Illustrations coupées (☰ → Scènes) : pas de film, sauf demandé (« Revoir le film »).
export function playEndFilm(app, onDone, { force = false } = {}) {
  const id = endFilmOf(app.state);
  if (!force && !scenesOn()) return onDone();
  if (force) app.audio?.restartEndSong?.(); // revu : la chanson repart avec lui
  const o = filmData(app, id), len = END_FILM_LENGTH[id];
  const root = document.getElementById('screen');
  const canvas = h('canvas.ef-canvas', { width: W, height: H, 'aria-hidden': 'true' });
  const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false;
  const skip = h('button.btn.ghost.cr-skip', { onclick: () => done() }, 'Passer ⏭');
  root.className = 'screen end-film';
  root.replaceChildren(canvas, skip);
  root.hidden = false;
  // Horloge : t = off + temps écoulé depuis base ; recalée sur la chanson quand elle avance et s'écarte de plus de 0,15 s
  // (une chanson finie rend sa durée : le film finit alors sur sa propre horloge).
  let base = performance.now(), off = 0, lastA = null, raf = 0, closed = false;
  const frame = (now) => {
    if (closed || !root.contains(canvas)) return;
    const a = app.audio?.endPlaying?.();
    let t = off + (now - base) / 1000;
    if (a && a.id === id && a.t !== lastA) {
      lastA = a.t;
      if (Math.abs(a.t - t) > 0.15) { off = a.t; base = now; t = a.t; }
    }
    if (t >= len + 0.6) { done(); return; }
    paintEndFilm(g, Math.min(t, len), o);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); } };
  document.addEventListener('keydown', onKey, true);
  function done() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey, true);
    onDone();
  }
}
