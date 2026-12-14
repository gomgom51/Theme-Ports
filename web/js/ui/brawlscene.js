// La bagarre d'équipages (idée du propriétaire, fil « Add the rival crew fight event ») : deux navires de compagnies
// rivales à quai dans le même port, leurs équipages se croisent devant le bar des marins et la bagarre éclate. Dessin
// animé, sans sang ni arme : un nuage de poussière d'où sortent poings, bottes et étoiles, puis il se dissipe.
// Trois plans : la nuit sur le quai, les deux équipages qui se font face ; le nuage (× 2) ; la fin (× 2) :
// variant 'win' = votre équipage debout, l'autre assis, sonné, des étoiles autour de la tête ; 'lose' = l'inverse.
// o.ship : votre navire, o.rival : celui du rival, o.rivalColor : sa couleur (jamais la vôtre), o.color : la vôtre.
import { W, H, hash, clamp01, ease, R, bands, sea, line, vignette, NIGHT } from './pixel.js';
import { sceneShip } from './sceneship.js';

const CUT = [2.6, 4.8];
const PI = Math.PI;
const SKY = ['#04070d', '#0a1120', '#111b30', '#18263f'];
const SKIN = ['#e8b98f', '#a86f4c', '#f0c8a0', '#8d5a3b', '#c68a5e', '#e0aa80'];
const STAR = '#f6d84a', DUST = ['#cbbf9f', '#b3a687', '#958a6e'], LAMP = '#f3d07a';
const RIVAL = '#7f8c8d';
const rivalColor = (o) => o.rivalColor || o.rival?.color || RIVAL; // la couleur de la compagnie rivale, jamais la vôtre

// Un disque en pixels (pas d'anticrénelage).
function pdisc(g, cx, cy, r, c) {
  for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy))); R(g, cx - w, cy + dy, 2 * w + 1, 1, c); }
}
function star(g, x, y, c = STAR) { x = Math.round(x); y = Math.round(y); R(g, x, y - 1, 1, 3, c); R(g, x - 1, y, 3, 1, c); }

// Un marin en salopette aux couleurs de sa compagnie (pieds en (x, y), 5 × 14), tourné vers dir.
// pose : 'walk' | 'fists' | 'cheer' | 'dust' (s'époussette) | 'sit' (assis, sonné).
function sailor(g, x, y, c, pose, t, k, dir, mine = true) {
  x = Math.round(x); y = Math.round(y);
  const skin = SKIN[k % SKIN.length], shirt = k % 2 ? '#e8ecf0' : '#3b4b63', cap = mine ? '#f4f4f4' : '#2a2f38', boot = '#1a1a1a', legs = '#2a2f38';
  const face = dir > 0 ? x + 3 : x + 1; // le nez, du côté où il regarde
  if (pose === 'sit') { // assis par terre, jambes devant, la tête qui dodeline
    const wob = Math.round(Math.sin(t * 5 + k) * 0.8);
    R(g, x + (dir > 0 ? 3 : -4), y - 2, 6, 2, legs); R(g, x + (dir > 0 ? 8 : -5), y - 3, 1, 3, boot);
    R(g, x, y - 7, 5, 5, c); R(g, x + 1, y - 7, 1, 2, shirt); R(g, x + 3, y - 7, 1, 2, shirt);
    R(g, x - 1, y - 6, 1, 4, shirt); R(g, x + 5, y - 6, 1, 4, shirt);
    R(g, x + 1 + wob, y - 10, 3, 3, skin); R(g, x + 1 + wob, y - 11, 3, 1, cap);
    R(g, x + 1 + wob, y - 9, 1, 1, '#1a1a1a'); R(g, x + 3 + wob, y - 9, 1, 1, '#1a1a1a'); // les yeux en croix, ou presque
    for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1 + k; star(g, x + 2 + wob + Math.cos(a) * 5, y - 12 + Math.sin(a) * 1.5); } // les étoiles qui tournent
    return;
  }
  const step = pose === 'walk' ? Math.floor(t * 8 + k) % 2 : 0;
  const bob = pose === 'fists' ? Math.floor(t * 6 + k) % 2 : pose === 'cheer' ? Math.floor(t * 4 + k) % 2 : 0;
  // jambes et bottes
  R(g, x, y - 5 + (step ? 1 : 0), 2, 4 - (step ? 1 : 0), legs); R(g, x + 3, y - 5, 2, 4 - (step ? 0 : 0), legs);
  R(g, x - (step ? 1 : 0), y - 1, 2, 1, boot); R(g, x + 3 + (step ? 1 : 0), y - 1, 2, 1, boot);
  // la salopette, les bretelles, la chemise
  R(g, x, y - 10 - bob, 5, 6 + bob, c); R(g, x + 1, y - 10 - bob, 1, 2, shirt); R(g, x + 3, y - 10 - bob, 1, 2, shirt);
  // la tête et le bonnet
  R(g, x + 1, y - 13 - bob, 3, 3, skin); R(g, x + 1, y - 14 - bob, 3, 1, cap); R(g, dir > 0 ? x + 3 : x, y - 14 - bob, 2, 1, cap);
  R(g, face, y - 12 - bob, 1, 1, '#1a1a1a');
  // les bras
  const ay = y - 9 - bob;
  if (pose === 'fists') { // les poings levés, en garde
    const jab = Math.floor(t * 5 + k * 2) % 3 === 0 ? 1 : 0;
    R(g, dir > 0 ? x + 5 : x - 2 - jab, ay, 2 + jab, 1, shirt); R(g, dir > 0 ? x + 7 + jab : x - 3 - jab, ay - 1, 1, 2, skin);
    R(g, dir > 0 ? x - 1 : x + 5, ay, 1, 3, shirt);
  } else if (pose === 'cheer') { // les bras en l'air
    R(g, x - 1, ay - 4, 1, 4, shirt); R(g, x + 5, ay - 4, 1, 4, shirt); R(g, x - 1, ay - 5, 1, 1, skin); R(g, x + 5, ay - 5, 1, 1, skin);
  } else if (pose === 'dust') { // s'époussette les mains
    const d = Math.floor(t * 8 + k) % 2;
    R(g, x - 1, ay, 1, 3, shirt); R(g, x + 5, ay, 1, 3, shirt); R(g, x + 1 + d, ay + 2, 3, 1, skin);
    if (d) R(g, x + 6, ay + 1, 1, 1, DUST[0]);
  } else { R(g, x - 1, ay + (step ? 0 : 1), 1, 3, shirt); R(g, x + 5, ay + (step ? 1 : 0), 1, 3, shirt); }
}

// Les deux navires à quai, à la même échelle réduite s'il le faut, chacun avec sa flamme aux couleurs de sa compagnie.
function shipPair(o) {
  const mine = o.ship ? sceneShip(o) : sceneShip({}, 'box', { type: 'feeder', color: o.color || '#2f8f2a', name: '', laden: true });
  const rc = rivalColor(o);
  const theirs = sceneShip({}, 'box', o.rival ? { ship: o.rival, color: rc } : { type: 'vraquier_handy', color: rc, name: '', laden: true });
  const far = Math.min(1, 92 / Math.max(mine.len, theirs.len));
  if (far >= 1) return [mine, theirs];
  return [
    o.ship ? sceneShip(o, 'box', { far }) : sceneShip({}, 'box', { type: 'feeder', color: o.color || '#2f8f2a', name: '', laden: true, far }),
    sceneShip({}, 'box', o.rival ? { ship: o.rival, color: rc, far } : { type: 'vraquier_handy', color: rc, name: '', laden: true, far }),
  ];
}
function pennant(g, sh, bx, wy, c, t) {
  const x = bx + sh.x(0.03), y = Math.round(wy + sh.deck(0.03));
  R(g, x, y - 8, 1, 8, '#c8ccd0');
  for (let i = 0; i < 5; i++) R(g, x + 1 + i, y - 8 + Math.round(Math.sin(t * 6 - i) * 0.6), 1, 3 - (i > 2 ? 1 : 0), c);
}

// Le bar des marins, à gauche : brique, fenêtre chaude, porte ouverte, enseigne à l'ancre et à la chope (sans texte).
function bar(g, t, gy) {
  const y0 = gy - 36;
  R(g, 0, y0, 38, 36, '#4a2a24'); for (let y = y0 + 2; y < gy; y += 3) for (let x = ((y - y0) % 6 ? 0 : 2); x < 38; x += 5) R(g, x, y, 4, 1, '#5a342c');
  R(g, -2, y0 - 4, 42, 4, '#2a1a16');
  R(g, 4, y0 + 8, 12, 9, LAMP); R(g, 4, y0 + 12, 12, 1, '#4a2a24'); R(g, 9, y0 + 8, 1, 9, '#4a2a24'); // la fenêtre
  R(g, 6, y0 + 13, 3, 4, '#6a3a20'); R(g, 12, y0 + 12, 2, 5, '#6a3a20'); // des silhouettes au comptoir
  R(g, 23, y0 + 14, 10, 22, '#ffd98a'); R(g, 22, y0 + 13, 12, 1, '#2a1a16'); // la porte ouverte, éclairée
  g.globalAlpha = 0.25; for (let r = 0; r < 6; r++) R(g, 22 + r, gy + r, 12 + r * 2, 1, '#ffd98a'); g.globalAlpha = 1; // la lumière de la porte sur le quai
  R(g, 40, y0 + 1, 1, 6, '#2a2a2a'); R(g, 34, y0 + 1, 10, 1, '#2a2a2a'); // la potence de l'enseigne
  const sw = Math.round(Math.sin(t * 2) * 0.5), sy = y0 + 3;
  R(g, 33 + sw, sy, 12, 8, '#6a4a2a'); R(g, 33 + sw, sy, 12, 1, '#8a6a3a');
  R(g, 36 + sw, sy + 1, 1, 6, '#d8c070'); R(g, 35 + sw, sy + 2, 3, 1, '#d8c070'); R(g, 35 + sw, sy + 6, 3, 1, '#d8c070'); // l'ancre
  R(g, 40 + sw, sy + 2, 3, 4, '#f0e0b0'); R(g, 43 + sw, sy + 3, 1, 2, '#f0e0b0'); R(g, 40 + sw, sy + 2, 3, 1, '#ffffff'); // la chope et sa mousse
}
// Le réverbère et sa flaque de lumière (une ellipse, en pixels).
function lamp(g, x, gy) {
  g.globalAlpha = 0.14;
  for (let k = 0; k < 3; k++) { const rx = 34 - k * 10, ry = 10 - k * 3; for (let dy = -ry; dy <= ry; dy++) { const w = Math.round(rx * Math.sqrt(1 - (dy / ry) ** 2)); R(g, x - w, gy + 12 + dy, 2 * w + 1, 1, LAMP); } }
  g.globalAlpha = 1;
  R(g, x, gy - 34, 1, 34, '#3a3e44'); g.globalAlpha = 0.35; pdisc(g, x, gy - 33, 4, LAMP); g.globalAlpha = 1; // le halo, visible même devant une passerelle blanche
  R(g, x - 3, gy - 37, 7, 3, '#1a1c20'); R(g, x - 2, gy - 36, 5, 1, '#3a3e44'); R(g, x - 2, gy - 34, 5, 2, '#1a1c20'); R(g, x - 1, gy - 34, 3, 2, '#fff0b0');
}

const WL = 72, QY = 74, MID = 104; // ligne de flottaison, bord du quai, l'endroit de la bagarre
// Le décor, en coordonnées du plan large (les gros plans le reprennent × 2) : la mer, les deux navires, le quai.
function set(g, t, o) {
  sea(g, t, NIGHT, 58, 58, QY, 1); R(g, 0, 58, W, 1, '#2a3e5c'); // la mer de nuit, la ligne d'horizon
  const [a, b] = shipPair(o);
  const ba = Math.min(100, 52 + a.len), bb = Math.min(198, 104 + b.len);
  b.draw(g, bb, WL); a.draw(g, ba, WL);
  pennant(g, a, ba, WL, o.color || '#2f8f2a', t); pennant(g, b, bb, WL, rivalColor(o), t);
  R(g, 0, QY, W, H - QY, '#34363c'); R(g, 0, QY, W, 1, '#6a6e76'); for (let x = 6; x < W; x += 22) R(g, x, QY - 2, 3, 2, '#1a1c20'); // le quai, les bittes
  for (let x = 0; x < W; x += 16) R(g, x, QY + 1, 1, H - QY - 1, '#2e3036');
  bar(g, t, 86); lamp(g, 116, 86);
}
function sky(g, t) {
  g.drawImage(bands('br-sky', SKY, 62), 0, 0);
  for (let i = 0; i < 18; i++) if ((hash(i, Math.floor(t * 2)) & 7) !== 0) R(g, hash(i, 41) % W, hash(i, 42) % 40, 1, 1, '#c8d0e0');
}
// Le zoom × 2 sur l'endroit de la bagarre : (MID, 92) du plan large au point (100, 70) de l'écran.
const zoom = (g) => { g.save(); g.translate(100 - 2 * MID, 70 - 2 * 92); g.scale(2, 2); };

function wide(g, t, o) {
  sky(g, t); set(g, t, o);
  // les deux équipages : les vôtres sortent du bar, les autres descendent de leur navire ; ils se font face au milieu
  const p = clamp01(t / 1.2), walk = p * p * (3 - 2 * p), mc = o.color || '#2f8f2a', rc = rivalColor(o);
  const pose = t < 1.2 ? 'walk' : 'fists';
  for (let i = 0; i < 3; i++) {
    sailor(g, 26 + (MID - 30 - 26 + i * 7) * walk, 97 + (i % 2) * 3, mc, pose, t, i, 1, true);
    sailor(g, 210 - (210 - MID - 6 - i * 7) * walk, 97 + ((i + 1) % 2) * 3, rc, pose, t, i + 3, -1, false);
  }
  if (t > 1.3 && t < 2.1 && Math.floor(t * 6) % 2) { star(g, MID - 1, 86); R(g, MID - 1, 82, 1, 1, '#ffffff'); } // l'étincelle entre eux
  if (t > 2.0) { // la poussière qui monte : c'est parti
    const k = ease((t - 2.0) / 0.6);
    for (let i = 0; i < 7; i++) pdisc(g, MID - 1 + Math.cos(i * 0.9) * 10 * k, 94 + Math.sin(i * 1.7) * 4 * k, Math.round(3 + 6 * k), DUST[i % 3]);
  }
  vignette(g, 'rgba(0,0,0,A)', 0.35);
}

function fight(g, t, s, o) {
  sky(g, t); zoom(g); set(g, t, o);
  const mc = o.color || '#2f8f2a', rc = rivalColor(o), cx = MID - 1, cy = 92;
  const jx = Math.round(Math.sin(t * 23)), jy = Math.round(Math.cos(t * 19) * 0.6);
  // le nuage : une grosse boule bosselée, des bosses tout autour (jamais deux lobes en haut et une pointe en bas)
  const P = [[0, 0, 8], [-8, 1, 6], [8, 1, 6], [-4, -5, 6], [4, -5, 5], [0, -7, 5], [-7, 5, 5], [7, 5, 5], [0, 6, 6], [-11, -2, 4], [11, -3, 4]];
  P.forEach(([px, py, r], i) => pdisc(g, cx + jx + px + Math.round(Math.sin(t * 9 + i) * 0.8), cy + jy + py + Math.round(Math.cos(t * 7 + i * 2) * 0.8), r, DUST[(i + Math.floor(t * 6)) % 3]));
  for (let i = 0; i < 5; i++) pdisc(g, cx + jx - 6 + i * 3, cy + jy - 2 + (i % 2) * 2, 3, DUST[0]);
  // ce qui dépasse du nuage : des bras (manche aux couleurs de l'un ou l'autre) au poing serré, des jambes bottées
  for (let i = 0; i < 6; i++) {
    const n = Math.floor(s * 2.6 + i * 0.37), ph = (s * 2.6 + i * 0.37) % 1, a = (hash(i, n) % 628) / 100, out = Math.sin(ph * PI);
    const ex = Math.round(cx + jx + Math.cos(a) * (16 + 6 * out)), ey = Math.round(cy + jy + Math.sin(a) * (9 + 3 * out)), sx = Math.cos(a) > 0 ? 1 : -1;
    if (i % 3 === 2) { // une jambe et sa botte
      line(g, cx + jx + Math.cos(a) * 10, cy + jy + Math.sin(a) * 6, ex - sx * 3, ey - 1, '#2a2f38'); line(g, cx + jx + Math.cos(a) * 10, cy + jy + Math.sin(a) * 6 + 1, ex - sx * 3, ey, '#2a2f38');
      // la botte qui donne un coup de pied, vue de profil : la tige dans l'axe de la jambe, le pied relevé, la semelle vers l'extérieur
      R(g, sx > 0 ? ex - 3 : ex + 1, ey - 1, 3, 2, '#1a1a1a'); R(g, sx > 0 ? ex : ex - 1, ey - 3, 2, 4, '#1a1a1a'); R(g, sx > 0 ? ex + 2 : ex - 2, ey - 3, 1, 4, '#6a5a48');
    } else { // un bras, le poing serré : quatre doigts repliés, le pouce
      const sl = i % 2 ? mc : rc;
      line(g, cx + jx + Math.cos(a) * 10, cy + jy + Math.sin(a) * 6, ex - sx * 2, ey, sl); line(g, cx + jx + Math.cos(a) * 10, cy + jy + Math.sin(a) * 6 + 1, ex - sx * 2, ey + 1, sl);
      const sk = SKIN[i], fx = sx > 0 ? ex - 1 : ex - 2;
      R(g, fx, ey - 1, 4, 4, sk); R(g, fx + (sx > 0 ? 3 : 0), ey - 1, 1, 4, 'rgba(0,0,0,0.28)'); // les jointures
      R(g, fx, ey, 4, 1, 'rgba(0,0,0,0.18)'); R(g, fx, ey + 2, 4, 1, 'rgba(0,0,0,0.18)'); // les doigts repliés
      R(g, fx + (sx > 0 ? 0 : 3), ey + 3, 1, 1, sk); // le pouce
    }
  }
  for (let i = 0; i < 4; i++) { const ph = (s * 1.8 + i * 0.25) % 1, a = -PI / 2 + (i - 1.5) * 0.8; star(g, cx + Math.cos(a) * (9 + ph * 20), cy - 4 + Math.sin(a) * (5 + ph * 14) + ph * ph * 10, i % 2 ? STAR : '#ffffff'); } // les étoiles qui jaillissent
  const hc = (s * 0.9) % 1; R(g, cx + 8 + hc * 28, cy - 9 - Math.sin(hc * PI) * 12, 3, 1, '#2a2f38'); R(g, cx + 9 + hc * 28, cy - 10 - Math.sin(hc * PI) * 12, 2, 1, '#2a2f38'); // un bonnet qui s'envole
  for (let i = 0; i < 6; i++) { const k = (s * 1.2 + i / 6) % 1; R(g, cx - 18 + i * 7, cy + 10 - k * 3, 2, 1, DUST[1]); } // la poussière au sol
  g.restore();
  vignette(g, 'rgba(0,0,0,A)', 0.4);
}

function after(g, t, u, o) {
  sky(g, t); zoom(g); set(g, t, o);
  const win = o.variant !== 'lose', mc = o.color || '#2f8f2a', rc = rivalColor(o);
  const up = win ? mc : rc, down = win ? rc : mc, upDir = win ? 1 : -1;
  const ux = win ? [70, 79, 88] : [112, 121, 130], dx = win ? [110, 121, 132] : [66, 77, 88];
  for (let i = 0; i < 3; i++) sailor(g, ux[i], 101 - (i % 2), up, i === 1 ? 'cheer' : 'dust', t, win ? i : i + 3, upDir, win); // debout
  for (let i = 0; i < 3; i++) sailor(g, dx[i], 102 - (i % 2), down, 'sit', t, win ? i + 3 : i, -upDir, !win); // assis, sonnés
  R(g, win ? 140 : 96, 101, 3, 1, '#2a2f38'); R(g, win ? 141 : 97, 100, 2, 1, '#2a2f38'); // un bonnet tombé
  const k = clamp01(u / 0.6); // le nuage qui se dissipe
  if (k < 1) for (let i = 0; i < 11; i++) { // des bouffées beiges, rondes, qui montent, s'écartent et rapetissent
    const r = Math.round((5 + hash(i, 7) % 3) * (1 - k)), px = MID - 1 + Math.cos(i * 0.57) * (8 + 26 * k), py = 92 + Math.sin(i * 0.57) * 4 * (1 - k) - 16 * k;
    if (r >= 3) pdisc(g, px, py, r, DUST[i % 3]); else if (r > 0) { R(g, px - r, py - r + 1, 2 * r + 1, 2 * r - 1, DUST[i % 3]); R(g, px - r + 1, py - r, 2 * r - 1, 2 * r + 1, DUST[i % 3]); }
  }
  g.restore();
  vignette(g, 'rgba(0,0,0,A)', 0.4);
}

export function paintBrawl(g, t, o) {
  if (t < CUT[0]) return wide(g, t, o);
  if (t < CUT[1]) return fight(g, t, t - CUT[0], o);
  return after(g, t, t - CUT[1], o);
}
