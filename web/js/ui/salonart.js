// Les tableaux de la cérémonie du salon naval (ui/salon.js), que peint le fil des scènes d'événements :
//  - paintJury(g, t, o) : le bandeau du jury avant les notes, 200 × JURY_H (56) pixels ; o = { port, year } (un des
//    trois tableaux, à tour de rôle d'une année à l'autre) ;
//  - paintParade(g, t, o) : les navires du Pavillon d'honneur défilent devant la foule du quai, de jour ou de nuit
//    (illuminés) à tour de rôle d'une année à l'autre, 200 × 112 (la taille des scènes, pixel.js) ;
//    o = { port, year, ships: jusqu'à trois sceneShipOf(...) } ;
//  - paintStuck(g, t, o) : le défilé saboté, les navires bloqués derrière l'écluse (sim/boatshow.js), 200 × 112 ;
//    o = { port, ships: les sceneShipOf(...) qui devaient défiler }.
// t : secondes depuis l'ouverture ; animations coupées, une seule image à t = 3.
import { W, H, R, bands, sea, line, hash, clamp01, ease, DAY, NIGHT } from './pixel.js';
import { sceneShip } from './sceneship.js';

export const JURY_H = 56;


const sky = (g, key, cols, h = 70) => g.drawImage(bands(key, cols, h), 0, 0);
// Les navires de décor du bandeau : des modèles de remplacement, coque sombre, au grand pavois.
const DECOR = ['pc_panamax', 'vraquier_handy', 'feeder'];
const decor = (i, far) => sceneShip({}, 'box', { type: DECOR[i % 3], color: '#2c3e50', name: '', laden: true, far });
// L'ancre en 7 × 8 : l'anneau, le jas, la verge, les pattes recourbées (à cette taille, sans anneau ni pattes on lit une croix).
const ANCHOR = ['..###..', '..#.#..', '..###..', '#######', '...#...', '#..#..#', '##.#.##', '.#####.'];
function anchor(g, x, y, c, k = 1) { ANCHOR.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') R(g, x + i * k, y + j * k, k, k, c); })); }
// Chiffres 3 × 5 pour les cartes de note.
const DIGITS = { 3: ['###', '..#', '.##', '..#', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '###', '..#', '###'] };
function digit(g, x, y, n, c, k = 1) { DIGITS[n].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') R(g, x + i * k, y + j * k, k, k, c); })); }
// La carte de note du jury : le chiffre (nombre d'ancres), une petite ancre d'argent dessous.
function card(g, x, y, up, n = 4, k = 1) {
  y -= up; R(g, x, y, 11 * k, 16 * k, '#f4f4f0'); R(g, x, y, 11 * k, k, '#ffffff'); R(g, x + 10 * k, y, k, 16 * k, '#c8c8c0');
  digit(g, x + 4 * k, y + 2 * k, n, NAVY, k); anchor(g, x + 2 * k, y + 8 * k, SILVER_D, k);
}
function juror(g, x, y, k, up = 0, coat = NAVY) {
  R(g, x, y, 6, 8, coat); R(g, x + 1, y - 5, 4, 5, SKIN[k % 6]); R(g, x + 1, y - 6, 4, 2, ['#3a2418', '#9a9a9a', '#1a1a1a', '#c8a060'][k % 4]);
  R(g, x + 2, y + 1, 2, 3, '#f4f4f4'); // le col blanc
  if (up) { R(g, x + 6, y - 2 - up, 1, 4 + up, coat); R(g, x + 6, y - 3 - up, 1, 1, SKIN[k % 6]); card(g, x + 4, y - 19, up, [4, 5, 4][k % 3]); }
}
// ---------- Le bandeau du jury (200 × 56) : trois tableaux, un par an à tour de rôle (choix du propriétaire, 2026-12-19) ----------
const JURY = [
  // A. La tribune du jury sur le quai, sous un auvent rayé ; derrière, les navires au grand pavois.
  function tribune(g, t) {
    sky(g, 'pj-day', ['#6fa8d0', '#8fc0dc', '#b4d6e6', '#d6eaf0'], 30);
    sea(g, t, DAY, 26, 26, 44, 1); R(g, 0, 26, W, 1, '#9ab8c4'); R(g, 0, 22, 80, 4, '#8aa49a'); for (let b = 0; b < 6; b++) R(g, b * 13, 16 - hash(b, 9) % 5, 10, 6 + hash(b, 9) % 5, ['#d8c8a8', '#c0a888', '#e8dcc0'][b % 3]);
    { const sh = decor(0, 0.42), bx = 196 + Math.round(Math.sin(t * 0.3) * 2); sh.draw(g, bx, 40); dress(g, sh, bx, 40, t); } // un navire pavoisé, au fond à droite
    R(g, 0, 44, W, 12, '#7a7e86'); R(g, 0, 44, W, 1, '#a0a6ae');
    R(g, 34, 12, 132, 4, NAVY); for (let x = 34; x < 166; x += 8) { R(g, x, 16, 4, 3, NAVY); R(g, x + 4, 16, 4, 2, '#f4f4f4'); } for (let x = 34; x < 166; x += 8) R(g, x + 4, 12, 4, 4, '#f4f4f4'); // l'auvent rayé
    R(g, 36, 16, 1, 30, '#d8dcd8'); R(g, 163, 16, 1, 30, '#d8dcd8');
    for (let i = 0; i < 3; i++) juror(g, 66 + i * 28, 34, i, Math.round(ease(clamp01((t - 0.6 - i * 0.5) / 0.6)) * 4));
    R(g, 50, 40, 100, 9, NAVY); R(g, 50, 40, 100, 1, '#4a6a8e'); anchor(g, 97, 41, SILVER); // la table drapée, son ancre d'argent
  },
  // B. Le juré à la longue-vue, son carnet ; un navire pavoisé passe au fond.
  function longueVue(g, t) {
    sky(g, 'pj-day2', ['#7ab0d4', '#9cc6de', '#c0dceb', '#e0eef4'], 34);
    sea(g, t, DAY, 32, 32, 56, 1);
    const sh = decor(0, 0.5), bx = Math.round(40 + t * 8) % 260; sh.draw(g, bx, 46); dress(g, sh, bx, 46, t);
    R(g, 0, 50, W, 6, '#6a4a2a'); R(g, 0, 50, W, 1, '#8a6a3a'); // la rambarde de la tribune
    R(g, 120, 18, 26, 38, NAVY); R(g, 128, 8, 12, 12, SKIN[0]); R(g, 128, 6, 12, 4, '#9a9a9a'); R(g, 126, 6, 2, 6, '#9a9a9a'); R(g, 130, 20, 8, 6, '#f4f4f4'); // le juré, de profil
    R(g, 100, 11, 26, 4, '#c8a060'); R(g, 98, 10, 4, 6, '#a88040'); R(g, 112, 11, 1, 4, '#a88040'); R(g, 126, 11, 2, 3, '#3a3a3a'); // la longue-vue, laiton, collée à l'œil
    R(g, 131, 12, 2, 1, '#3a2418'); R(g, 129, 14, 1, 1, '#3a2418'); // l'autre œil fermé, le sourcil
    for (let k = 0; k <= 8; k++) R(g, 126 - k * 1.2, 26 - k * 1.3, 4, 3, NAVY); R(g, 113, 13, 5, 5, SKIN[0]); R(g, 114, 12, 3, 1, SKIN[0]); // le bras levé, la main sur la longue-vue
    R(g, 142, 30, 4, 12, NAVY); R(g, 150, 34, 22, 16, '#f4f4f0'); for (let i = 0; i < 4; i++) { const on = i < Math.min(4, Math.floor(t * 1.2) + 1); R(g, 153 + i * 5, 38, 3, 4, on ? SILVER_D : '#dcdcd4'); } R(g, 152, 44, 18, 1, '#c8c8c0'); R(g, 152, 47, 14, 1, '#c8c8c0'); // le carnet : les ancres cochées une à une
  },
  // C. La vedette du jury passe devant la ligne des navires mouillés, pavois au vent.
  function vedette(g, t) {
    sky(g, 'pj-day3', ['#5f9ccc', '#85b8da', '#acd2e6', '#d4e8f0'], 24);
    R(g, 0, 22, W, 3, '#7a9a8a'); for (let b = 0; b < 12; b++) R(g, b * 18, 18 - hash(b, 4) % 6, 14, 6 + hash(b, 4) % 6, ['#c8b090', '#a89070', '#d8c8a8'][b % 3]); // la ville au loin
    sea(g, t, DAY, 25, 25, 56, 1);
    for (let i = 0; i < 3; i++) { const sh = decor(i, 0.36), bx = 40 + i * 64; sh.draw(g, bx, 36); dress(g, sh, bx, 36, t); }
    for (let i = 0; i < 6; i++) { R(g, 14 + i * 36, 46, 3, 3, '#f2cf4a'); R(g, 14 + i * 36, 49, 3, 1, '#a88a2a'); } // les bouées du parcours
    const x = Math.round(-30 + t * 22) % 240; R(g, x, 48, 24, 4, '#f4f4f4'); R(g, x + 4, 52, 18, 2, NAVY); R(g, x + 8, 43, 10, 5, '#e8e8e8'); R(g, x + 10, 44, 6, 2, '#5a8ab0'); // la vedette
    R(g, x + 3, 32, 1, 16, '#d8dcd8'); R(g, x + 4, 33, 11, 10, NAVY); anchor(g, x + 6, 34, SILVER); // son pavillon du jury, ancre d'argent
    for (let k = 0; k < 6; k++) R(g, x - 3 - k * 3, 51 + (k % 2), 3, 1, 'rgba(255,255,255,0.7)'); // le sillage
    for (let i = 0; i < 2; i++) juror(g, x + 12 + i * 5, 47, i, 0);
  },
];
export function paintJury(g, t, o = {}) {
  JURY[(((o.year ?? 0) % JURY.length) + JURY.length) % JURY.length](g, t);
}

// La parade de nuit (choix du propriétaire, 2026-12-19) : les navires du Pavillon d'honneur passent illuminés devant
// la ville, le grand pavois en ampoules ; les projecteurs du port balaient le ciel, des lanternes montent. Navires à
// l'échelle des scènes (au loin, far 0.62) : autant qu'il en tient, le mieux noté d'abord (un géant déborde, seul).
// L'action reste dans la moitié basse : le carton « À l'an prochain ! » couvre le tiers du milieu après ~3 s.
const SKIN = ['#e8b98f', '#a86f4c', '#f0c8a0', '#8d5a3b', '#c68a5e', '#e0aa80'];
const NAVY = '#2b4d6e', SILVER = '#c8d0d8', SILVER_D = '#8a96a2';
const PARTY = ['#f2cf4a', '#ffffff', '#2c6fbb', '#8fd0f0', '#c8d0d8', '#5fb06a'];
// Les pavillons du code international, en petit : bleu, jaune, blanc, un peu de rouge (ils sont ainsi), noir.
const SIG = ['#2c6fbb', '#f2cf4a', '#f4f4f4', '#2c6fbb', '#d0392b', '#f4f4f4', '#f2cf4a', '#1a1a1a'];
const FAR = 0.62, ROOM = 190, GAP = 10;
function fleet(o, far = FAR, room = ROOM) {
  const key = `built${far}`;
  if (o[key]) return o[key];
  const out = []; let used = 0;
  const list = (o.ships || []).filter(Boolean);
  const src = list.length ? list.slice(0, 3).map((s) => ({ ship: s })) : DECOR.map((type) => ({ ship: null, type, color: '#2c3e50', laden: true }));
  for (const x of src) {
    const sh = sceneShip({}, 'box', { ...x, far, name: '' });
    if (out.length && used + sh.len > room) break;
    out.push(sh); used += sh.len + GAP;
  }
  o[key] = out;
  return out;
}
// Le grand pavois : une ligne de petits pavillons de l'étrave au mât (sur la passerelle) puis à la poupe.
// lights : de nuit, des ampoules au lieu des pavillons.
function dress(g, sh, bx, wy, t, lights = false) {
  const top = wy + Math.min(sh.top, sh.bridge ? sh.bridge.top : sh.top);
  const bow = [bx, wy + sh.deck(1) - 1];
  const fore = [bx - Math.max(4, Math.round(sh.len * 0.08)), top - 6]; // le mât de misaine, à l'avant
  const mx = sh.bridge ? bx + Math.round((sh.bridge.x1 + sh.bridge.x2) / 2) : bx - Math.round(sh.len * 0.75);
  const main = [mx, top - 9]; // le grand mât, sur la passerelle
  const stern = [bx - sh.len + 1, wy + sh.deck(0) - 1];
  R(g, fore[0], fore[1], 1, wy + sh.deck(0.95) - fore[1], lights ? '#5a6270' : '#d8dce0'); R(g, main[0], main[1], 1, 9, lights ? '#5a6270' : '#d8dce0');
  let k = 0;
  for (const [a, b] of [[bow, fore], [fore, main], [main, stern]]) {
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
    for (let i = 0; i < n; i++, k++) {
      const q = i / n, sag = Math.sin(q * Math.PI) * (a === fore ? 2 : 0.5);
      const x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q + sag;
      R(g, x, y, 1, 1, lights ? 'rgba(10,10,20,0.6)' : 'rgba(40,40,40,0.6)');
      if (lights) { const on = (Math.floor(t * 3) + k) % 4 !== 0; R(g, x, y + 1, 1, 1, on ? '#fff2b0' : '#8a7a50'); if (on && k % 2) { g.globalAlpha = 0.25; R(g, x - 1, y, 3, 3, '#fff2b0'); g.globalAlpha = 1; } }
      else { const fl = Math.round(Math.sin(t * 5 + k) * 0.6); R(g, x + fl, y + 1, 2, 2, SIG[k % SIG.length]); }
    }
  }
}
// Le navire dans la nuit : dessiné à part, assombri d'un voile bleu nuit (ses couleurs restent lisibles).
let night = null;
function nightShip(g, sh, bx, wy) {
  if (!night) { night = document.createElement('canvas'); night.width = W; night.height = H; }
  const n = night.getContext('2d');
  n.imageSmoothingEnabled = false; n.clearRect(0, 0, W, H); n.globalCompositeOperation = 'source-over';
  sh.draw(n, bx, wy);
  n.globalCompositeOperation = 'source-atop'; n.globalAlpha = 0.3; n.fillStyle = '#0a1428'; n.fillRect(0, 0, W, H);
  n.globalAlpha = 1; n.globalCompositeOperation = 'source-over';
  g.drawImage(night, 0, 0);
}
function crowd(g, y, count, t) {
  for (let i = 0; i < count; i++) {
    const x = Math.round((i * 197 / count + hash(i, 5) % 5) % W), jump = Math.floor(t * 1.8 + i * 0.7) % 3 === 0 ? 1 : 0;
    const c = ['#3b4b63', '#7a5a2a', '#2a5a4a', '#5a4a6a', '#a8a8a8', NAVY][hash(i, 6) % 6];
    R(g, x, y - jump, 3, 5, c); R(g, x + 0.5, y - 3 - jump, 2, 3, SKIN[i % 6]);
    if (i % 3 === 0) { R(g, x + 3, y - 4 - jump, 1, 3, SKIN[i % 6]); R(g, x + 3, y - 7 - jump, 3, 2, PARTY[i % PARTY.length]); } // un fanion agité
  }
}
// Deux parades, à tour de rôle d'une année à l'autre (o.year ; demande du propriétaire, 2026-12-19 : « we could also add
// the day parade as well … so there's 2, it alternates ») : de jour les années paires (la première, 2028), de nuit les
// années impaires.
export function paintParade(g, t, o) {
  ((o.year ?? 0) % 2 ? nightParade : dayParade)(g, t, o);
}
// La parade de jour (l'esquisse de la première cérémonie, que le propriétaire a aimée) : les navires passent au grand
// pavois le long du quai, la foule agite ses fanions, les confettis tombent.
function dayParade(g, t, o) { // le long du quai : la ville en face, les tentures du Salon, la foule devant, les confettis
  sky(g, 'salon-jour', ['#6fa8d0', '#8fc0dc', '#b4d6e6', '#d6eaf0']);
  R(g, 0, 46, W, 4, '#8aa49a'); for (let b = 0; b < 14; b++) R(g, b * 15, 40 - hash(b, 9) % 8, 12, 8 + hash(b, 9) % 8, ['#d8c8a8', '#c0a888', '#e8dcc0'][b % 3]); // la ville en face
  sea(g, t, DAY, 50, 50, 94, 1);
  const ships = fleet(o), wy = 87;
  const line = ships.reduce((a, s) => a + s.len + GAP, 0);
  const lead = Math.round(((t * 8 + 110) % (W + line + 20)) - 10); // le premier navire est déjà au milieu à l'ouverture
  let x = lead;
  for (const sh of ships) {
    if (x - sh.len < W && x > 0) { sh.draw(g, x, wy); dress(g, sh, x, wy, t); }
    x -= sh.len + GAP;
  }
  R(g, 0, 94, W, H - 94, '#7a7e86'); R(g, 0, 94, W, 2, '#a0a6ae'); // le quai
  for (let mx = 6; mx < W; mx += 48) { R(g, mx, 96, 13, 12, NAVY); R(g, mx, 96, 13, 1, '#4a6a8e'); anchor(g, mx + 3, 98, SILVER); } // les tentures du Salon sur le quai, ancre d'argent
  crowd(g, 107, 50, t); // la foule, devant
  for (let i = 0; i < 50; i++) { // les confettis
    const cx = hash(i, 61) % W + Math.sin(t * 2 + i) * 6, cy = (hash(i, 62) % H + t * (16 + hash(i, 63) % 18)) % H;
    R(g, cx, cy, 1 + (i % 2), 1 + ((i >> 1) % 2), PARTY[i % PARTY.length]);
  }
}

function nightParade(g, t, o) {
  g.drawImage(bands('salon-nuit', ['#0a1428', '#12203c', '#1c2c50', '#2a3a62'], 70), 0, 0);
  g.globalAlpha = 0.13; // les projecteurs du port balaient le ciel
  for (let i = 0; i < 3; i++) {
    const ang = -Math.PI / 2 + Math.sin(t * 0.6 + i * 2.1) * 0.6, x0 = 30 + i * 70;
    for (let d = 0; d < 60; d++) { const w = 1 + d * 0.12; R(g, x0 + Math.cos(ang) * d - w / 2, 50 + Math.sin(ang) * d, w, 1.4, '#e8f0ff'); }
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 14; i++) { // les lanternes qui montent
    const q = (t * 0.08 + i / 14) % 1, x = 10 + hash(i, 21) % 180 + Math.sin(t + i) * 2;
    g.globalAlpha = 1 - q * 0.6; R(g, x, 52 - q * 48, 2, 2, '#ffe0a0');
  }
  g.globalAlpha = 1;
  R(g, 0, 50, W, 4, '#141c2c'); for (let b = 0; b < 30; b++) if (hash(b, 2) % 3) R(g, b * 7, 50 + hash(b, 3) % 3, 1, 1, '#f0d890'); // la ville, ses fenêtres
  sea(g, t, NIGHT, 54, 54, 99, 1);
  const ships = fleet(o), wy = 87;
  const line = ships.reduce((a, s) => a + s.len + GAP, 0);
  const lead = Math.round(((t * 8 + 110) % (W + line + 20)) - 10); // le premier navire est déjà au milieu à l'ouverture
  let x = lead;
  for (const sh of ships) {
    if (x - sh.len < W && x > 0) {
      nightShip(g, sh, x, wy); dress(g, sh, x, wy, t, true);
      for (let k = 0; k < 8; k++) R(g, x - sh.len + k * sh.len / 8, wy + 4 + k % 3, 2, 1, 'rgba(255,242,176,0.4)'); // les reflets des ampoules
    }
    x -= sh.len + GAP;
  }
  R(g, 0, 99, W, H - 99, '#1a1e28'); R(g, 0, 99, W, 1, '#3a3e48'); // le quai, la foule
  crowd(g, 107, 50, t);
}

// Le défilé saboté (choix du propriétaire, 2026-12-19 : « the ships that were supposed to parade stuck ») : l'écluse est
// bloquée, ses portes fermées, le levier du cabestan cassé ; les navires pavoisés attendent dans le bassin, l'éclusier
// tape à la clé, la foule baisse ses fanions. o = { port, ships } : les navires qui devaient défiler (sinon des modèles).
export function paintStuck(g, t, o = {}) {
    sky(g, 'salon-ecluse', ['#8fb4cc', '#a8c4d6', '#c4d6e2', '#dce6ee']);
    R(g, 0, 46, W, 6, '#8aa49a'); for (let b = 0; b < 14; b++) R(g, b * 15, 40 - hash(b, 9) % 7, 12, 8 + hash(b, 9) % 7, ['#d8c8a8', '#c0a888', '#e8dcc0'][b % 3]);
    sea(g, t, DAY, 52, 52, 88, 1);
    const fl = fleet(o, 0.5, 120); let off = 0; fl.forEach((sh, i) => { const bx = 110 - off; off += sh.len + 6; sh.draw(g, bx, 70); dress(g, sh, bx, 70, t); }); // les gagnants, dans le bassin
    R(g, 116, 52, 84, 60, '#7a7e86'); R(g, 116, 52, 84, 1, '#a0a6ae'); R(g, 0, 88, 116, 24, '#7a7e86'); R(g, 0, 88, 116, 1, '#a0a6ae'); // les quais en équerre
    R(g, 112, 54, 8, 36, '#6a4a2a'); for (let y = 56; y < 88; y += 6) R(g, 112, y, 8, 1, '#4a3420'); R(g, 112, 54, 8, 2, '#8a6a3a'); // la porte d'écluse, fermée
    R(g, 122, 58, 6, 6, '#3a3e44'); const ang = 0.5 + Math.sin(t * 6) * 0.05; line(g, 125, 60, 125 + Math.cos(ang) * 14, 60 - Math.sin(ang) * 14, '#5a5e66'); R(g, 138, 52, 3, 2, '#5a5e66'); R(g, 133, 54, 2, 3, '#5a5e66'); // le cabestan, son levier cassé en deux
    const hit = Math.floor(t * 2.5) % 2; R(g, 140, 62, 5, 9, '#d08a2a'); R(g, 141, 58, 4, 4, SKIN[1]); R(g, 140, 57, 6, 2, '#f2cf4a'); R(g, 140, 71, 1, 4, '#2a2f38'); R(g, 144, 71, 1, 4, '#2a2f38'); line(g, 140, 64, 132 + hit * 2, 60 - hit * 3, '#2a2f38'); R(g, 130 + hit * 2, 57 - hit * 3, 4, 3, '#8a8e96'); // l'éclusier tape à la clé
    if (hit) for (let k = 0; k < 3; k++) R(g, 129 + k * 2, 55 - k, 1, 1, '#ffffff');
    for (let i = 0; i < 9; i++) { const x = 6 + i * 12 + hash(i, 4) % 5; R(g, x, 100, 3, 6, ['#3b4b63', '#7a5a2a', '#2a5a4a', '#5a4a6a'][i % 4]); R(g, x, 97, 3, 3, SKIN[i % 6]); if (i % 3 === 0) { R(g, x + 3, 98, 1, 4, SKIN[i % 6]); R(g, x + 3, 102, 3, 2, PARTY[i % PARTY.length]); } } // la foule attend, fanions baissés
}
