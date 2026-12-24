// Œufs de Pâques des noms, navires de profil (☰ → Affichage → Navires sur la carte) : leurs touches d'origine, en gros
// pixels, sur la même grille que ces navires-là (k : pixels d'écran par pixel du dessin, rendu par drawMapShip). Les vues
// tournées ont les leurs, au grain des nouveaux navires (ui/mapeggs.js, ui/eggpaint.js). Animations coupées : rien ne bouge.
import { reducedMotion } from './motion.js';

const GOLD = '#f0b93a', GOLD_HI = '#fff3c4', SMOKE = '#fbfbf8', SMOKE_SHADE = '#d6dbe1', SMOKE_EDGE = 'rgba(150,160,172,0.9)';
// Traits de vitesse (Ichigo) : longs de `len` pixels du dessin, ils glissent vers l'arrière sur `run` pixels.
const SPEED = { len: [9, 15], run: 16, day: '23,23,28', night: '236,242,255', a: 0.75 };

// Sous la coque, avant le dessin du navire. f : ses repères (ui/mapeggs.js, frame).
export function sideUnder(map, g, fx, f, t, seed, moving, night) {
  const still = reducedMotion(), tt = still ? 0 : t, fast = moving && f.pace === 'full';
  if (fx.has('halo')) ghostHalo(g, f, tt, seed);
  if (fx.has('aura') && fast) aura(g, f, tt, seed, still);
  if (fx.has('speed') && fast && !still) speedLines(map, g, f, t, seed, night);
}
// Par-dessus le navire.
export function sideOver(g, fx, f, t, seed, moving) {
  const still = reducedMotion(), { k, cx, cy, hw, hh } = f, dot = (X, Y, c) => { g.fillStyle = c; g.fillRect(Math.round(X), Math.round(Y), k, k); };
  if (fx.has('reactor')) reactor(g, dot, f, fx.glow || '#6fd3ff', still ? 0 : t, seed, moving);
  if (fx.has('glint')) glint(dot, cx + hw * 0.55, cy - hh - k, k, still ? 0 : t);
  if (still || !moving) return;
  if (fx.has('bubbles')) bubbles(dot, cx, cy, hw, hh, k, t, seed);
  if (f.pace !== 'full') return;
  if (fx.has('cola')) cola(dot, f, t, seed);
  if (fx.has('aura')) sparks(dot, f, t, seed);
}

// Lueur douce en ellipse (sous la coque ou à la poupe) : centre, rayons, couleurs [arrêt, 'r,g,b,a'].
function glowAt(g, X, Y, rx, ry, stops) {
  g.save();
  g.translate(X, Y);
  g.scale(1, ry / rx);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  for (const [at, c] of stops) gr.addColorStop(at, `rgba(${c})`);
  g.fillStyle = gr;
  g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill();
  g.restore();
}

// Hollandais volant : un halo vert fantôme sous la coque, qui vacille sans battre (pas d'anneau qui pulse).
function ghostHalo(g, f, t, seed) {
  const a = 0.5 + 0.06 * Math.sin(t * 1.3 + seed) + 0.04 * Math.sin(t * 4.1 + seed * 2);
  const rx = f.hw * 1.5 + 6 * f.k, ry = f.hh * 1.6 + 5 * f.k;
  glowAt(g, f.cx, f.cy, rx, ry, [[0, `150,255,190,${a.toFixed(2)}`], [0.45, `90,235,150,${(a * 0.55).toFixed(2)}`], [1, '60,200,120,0']]);
}

// Aura dorée (pleine vitesse) : un grand halo et des langues de flamme en pixels qui montent autour de la coque.
function aura(g, f, t, seed, still) {
  const { k, cx, cy, hw, hh, S } = f;
  const rx = hw * 1.7 + 8 * k, ry = hh * 1.6 + S * 0.6 + 8 * k;
  glowAt(g, cx, cy - S * 0.3, rx, ry, [[0, '255,246,170,0.75'], [0.4, '255,214,60,0.45'], [1, '255,190,30,0']]);
  // Les flammes : des pointes de deux pixels de large, qui montent et retombent chacune à son rythme.
  const n = Math.max(6, Math.round((hw * 2.4) / (3 * k))), base = cy + hh * 0.6;
  for (let i = 0; i < n; i++) {
    const X = Math.round(cx - hw * 1.2 + (i / (n - 1)) * hw * 2.4);
    const mid = 1 - Math.abs(i / (n - 1) - 0.5) * 1.3; // plus hautes au milieu
    const fl = still ? 0.7 : 0.5 + 0.5 * Math.abs(Math.sin(t * 8 + i * 1.7 + seed));
    const H = Math.round(((hh * 1.2 + S + 8 * k) * mid * fl) / k);
    for (let j = 0; j < H; j++) {
      const a = (1 - (j / H) * 0.8) * 0.85, w = j > H * 0.75 ? 1 : 2;
      g.fillStyle = j < H * 0.4 ? `rgba(255,250,215,${a.toFixed(2)})` : `rgba(255,208,40,${a.toFixed(2)})`;
      g.fillRect(X, Math.round(base - j * k), k * w, k);
    }
  }
}

// Étincelles dorées qui montent au-dessus du navire, avec l'aura.
function sparks(dot, f, t, seed) {
  const { k, cx, cy, hw, hh } = f;
  for (let i = 0; i < 5; i++) {
    const ph = (t * 0.9 + i * 0.21 + seed) % 1;
    const X = cx + (((i * 0.37 + seed) % 1) - 0.5) * hw * 2.2;
    const Y = cy - hh * 0.5 - ph * (hh * 2 + 10 * k);
    dot(X, Y, `rgba(255,240,150,${(1 - ph).toFixed(2)})`);
  }
}

// Lueur de réacteur à la poupe : un halo de la couleur de l'œuf et un jet de pixels qui vacille, plus long en route.
function reactor(g, dot, f, color, t, seed, moving) {
  const { k, u, stern } = f;
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).join(',');
  const on = moving ? 1 : 0.45, fl = t ? 0.85 + 0.15 * Math.sin(t * 23 + seed) : 1;
  const R = Math.max(7 * k, f.S * 0.8), gx = stern[0] - u[0] * 5 * k, gy = stern[1] - u[1] * 5 * k;
  glowAt(g, gx, gy, R * 1.7, R, [[0, `${rgb},${(0.8 * on * fl).toFixed(2)}`], [0.45, `${rgb},${(0.35 * on).toFixed(2)}`], [1, `${rgb},0`]]);
  // Le jet : une tuyère blanche de trois pixels de haut, puis la flamme de la couleur de l'œuf qui s'effile.
  const len = Math.round((moving ? 8 : 3) + (t ? Math.abs(Math.sin(t * 17 + seed)) * (moving ? 4 : 1) : 0));
  const p = [-u[1], u[0]];
  for (let i = 0; i < len; i++) {
    const X = stern[0] - u[0] * i * k, Y = stern[1] - u[1] * i * k;
    const c = i < 3 ? 'rgba(255,255,255,0.95)' : `rgba(${rgb},${(1 - (i / len) * 0.55).toFixed(2)})`;
    const w = i < len * 0.35 ? 1 : i < len * 0.7 ? 0.5 : 0; // trois pixels de haut, puis deux, puis la pointe
    dot(X, Y, c);
    if (w >= 0.5) dot(X + p[0] * k, Y + p[1] * k, c);
    if (w >= 1) dot(X - p[0] * k, Y - p[1] * k, c);
  }
}

// Thousand Sunny à pleine vitesse : des bulles de cola caramel qui pétillent derrière la poupe (pleines, avec un reflet
// clair ; jamais brun sombre, qui se lirait comme une fuite ou une marée noire, avis de Design coordination).
function cola(dot, f, t, seed) {
  const { k, u, stern } = f, p = [-u[1], u[0]];
  for (let i = 0; i < 11; i++) {
    const ph = (t * 0.8 + i * 0.0909 + seed) % 1;
    const back = (2 + ph * 26) * k, wob = Math.sin(t * 4 + i * 2.3) * 2 * k + ((i % 3) - 1) * 3 * k;
    const bx = stern[0] - u[0] * back + p[0] * wob, by = stern[1] - u[1] * back + p[1] * wob + 2 * k;
    const a = (1 - ph * 0.8).toFixed(2), c = `rgba(190,124,58,${a})`, hi = `rgba(255,238,205,${a})`;
    if (i % 3 === 2) { dot(bx, by, hi); continue; } // une fine bulle de pétillant
    const cells = i % 3 ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2]];
    for (const [x, y] of cells) dot(bx + x * k, by + y * k, c);
    dot(bx, by, hi); // le reflet
  }
}

// Des bulles qui montent de l'eau sous la coque jusqu'à la flottaison, chacune à son rythme, et s'effacent. Les
// grosses sont des anneaux creux bleutés, pour ne pas se confondre avec l'écume blanche du sillage.
function bubbles(dot, cx, cy, hw, hh, k, t, seed) {
  for (let i = 0; i < 10; i++) {
    const ph = (t * 0.6 + i * 0.173 + seed) % 1;
    const bx = cx + (((i * 0.61803) % 1) - 0.5) * hw * 2 + Math.round(Math.sin(t * 3 + i * 2) * 0.6) * k;
    const by = cy + hh + (10 - Math.round(ph * 11)) * k;
    const c = `rgba(190,230,248,${(1 - ph * 0.75).toFixed(2)})`;
    if (i % 3 === 1) { dot(bx, by, c); continue; }
    if (i % 3 === 2) { dot(bx, by, c); dot(bx + k, by, c); dot(bx, by + k, c); dot(bx + k, by + k, c); continue; }
    for (const [u, v] of [[0, -1], [1, -1], [-1, 0], [2, 0], [-1, 1], [2, 1], [0, 2], [1, 2]]) dot(bx + u * k, by + v * k, c);
    dot(bx + k, by, `rgba(255,255,255,${(0.9 - ph * 0.6).toFixed(2)})`); // le reflet
  }
}

// Étincelle d'or à quatre branches (pas l'étoile à cinq branches de la réputation) : elle respire doucement.
function glint(dot, X, Y, k, t) {
  const arm = t ? 1 + (Math.sin(t * 3.2) > 0.2 ? 1 : 0) : 1;
  dot(X, Y, GOLD_HI);
  for (let i = 1; i <= arm; i++) {
    const c = i === 1 ? GOLD : 'rgba(240,185,58,0.6)';
    dot(X + i * k, Y, c); dot(X - i * k, Y, c); dot(X, Y + i * k, c); dot(X, Y - i * k, c);
  }
}

// Capitaine Ichigo à pleine vitesse : de fins traits de vitesse, comme dans un manga, le long des deux flancs et derrière
// la poupe, de part et d'autre de l'axe. Un trait = une ligne d'un demi-pixel du dessin d'épaisseur, plus longue qu'un
// tiret de route ; elle glisse vers l'arrière, pâlit et revient (avis de Design coordination, 2026-12-14).
function speedLines(map, g, f, t, seed, night) {
  const { k, u, cx, cy, hw, hh, stern } = f, p = [-u[1], u[0]], side = !u[1];
  const W = side ? hh : (f.beam || f.S); // demi-largeur de la coque vue d'ici
  const L = Math.hypot(stern[0] - cx, stern[1] - cy) || hw;
  const th = Math.max(1, Math.round(k / 2)), rgb = night ? SPEED.night : SPEED.day;
  // [écart à l'axe, départ le long de l'axe] : trois traits par flanc, depuis l'avant de la coque ; deux derrière la poupe,
  // de part et d'autre du sillage.
  const lanes = [[W + 2 * k, L * 0.5], [-(W + 2 * k), L * 0.3], [W + 5 * k, L * 0.1], [-(W + 5 * k), L * 0.6],
    [W + 8 * k, -L * 0.3], [-(W + 8 * k), -L * 0.1], [W * 0.55, -L - 2 * k], [-W * 0.55, -L - 4 * k]];
  lanes.forEach(([o, a0], i) => {
    const ph = (t * 1.7 + i * 0.37 + seed) % 1;
    if (Math.sin(t * 19 + i * 2.7) > 0.9) return; // le trait vacille
    const len = (SPEED.len[0] + ((i * 5) % (SPEED.len[1] - SPEED.len[0] + 1))) * k;
    const a = a0 - ph * SPEED.run * k, X0 = cx + u[0] * a + p[0] * o, Y0 = cy + u[1] * a + p[1] * o;
    // Sur la mer seulement : un trait qui toucherait la terre n'est pas tracé (avis de Design coordination, 2026-12-14).
    if (!map.atSea(X0 / f.dpr, Y0 / f.dpr) || !map.atSea((X0 - u[0] * len) / f.dpr, (Y0 - u[1] * len) / f.dpr)) return;
    g.fillStyle = `rgba(${rgb},${(SPEED.a * (1 - ph * 0.85)).toFixed(2)})`;
    for (let d = 0; d < len; d += th) g.fillRect(Math.round(X0 - u[0] * d), Math.round(Y0 - u[1] * d), th, th);
  });
}

const PUFFS = [[0, 0, 1], [-0.75, 0.15, 0.8], [0.75, 0.1, 0.85], [-0.35, -0.55, 0.75], [0.4, -0.5, 0.7], [-0.95, -0.35, 0.55], [1, -0.3, 0.55], [0.05, 0.5, 0.7]];
export function sidePoof(g, f, X, Y, a) {
  const { k, hw, hh, S } = f, dot = (X, Y, c) => { g.fillStyle = c; g.fillRect(Math.round(X), Math.round(Y), k, k); };
  const grow = 1 - (1 - Math.min(1, a / 0.45)) ** 2; // vite au début, puis il gonfle à peine
  const Rmax = Math.max(2, Math.min(7, Math.round((S * 0.75) / k)));
  const melt = a < 0.5 ? 1 : 1 - (a - 0.5) / 0.5; // la fin : les boules rétrécissent jusqu'à disparaître
  const rise = Math.round(a * a * 6) * k;
  const spread = 0.4 + 0.6 * grow; // une boule serrée qui s'ouvre en nuage
  const balls = PUFFS.map(([px, py, size], i) => [
    Math.round((X + px * hw * 0.85 * spread) / k) * k, Math.round((Y + py * hh * 0.8 * spread) / k) * k - rise,
    Math.round(Rmax * size * (0.35 + 0.65 * grow) * Math.min(1, melt * (1.3 - (i % 3) * 0.15))), // pas toutes au même rythme
  ]).filter(([, , R]) => R >= 1);
  // Deux passes : le liseré gris de toutes les boules, puis leur intérieur, pour ne cerner que le bord du nuage.
  for (const edge of [true, false]) for (const [bx, by, R] of balls) {
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const d = Math.hypot(x, y);
      if (d > (edge ? R + 0.3 : R - 0.7)) continue;
      dot(bx + x * k, by + y * k, edge ? SMOKE_EDGE : x + y > R * 0.35 ? SMOKE_SHADE : SMOKE);
    }
  }
}
