// Œufs de Pâques sur la carte (data/eggs.js, champ `map`) : une touche autour d'un navire du joueur en mer, posée sur
// la même grille de pixels que lui (k : pixels d'écran par pixel du dessin, rendu par drawMapShip / drawHeadingShip),
// donc juste dans les trois vues et les deux styles. Rien qui compte, rien qui ressemble à un signal du jeu (avis de
// Design coordination, 2026-12-05) : pas d'anneau qui pulse, pas de coque pâlie. Animations coupées (☰) : rien ne
// bouge, il ne reste que les touches fixes (feux de Saint-Elme, étincelle d'or).
//   bubbles (Nautilus)          : des bulles qui montent autour de la coque quand il avance
//   halo (Hollandais volant)    : un halo vert fantôme sous la coque, de jour comme de nuit
//   stelmo (Hollandais volant)  : feux de Saint-Elme en haut de la mâture, côté nuit (nuit affichée)
//   sway (Bateau ivre)          : le navire tangue et zigzague par pixels entiers (jamais de rotation)
//   whale (Pequod, capitaine Achab) : de temps en temps, une baleine blanche fait surface près de lui
//   glint (Argo)                : une étincelle d'or à quatre branches quand il porte une affaire en or
//   flag (Black Pearl, Going Merry, Thousand Sunny, capitaine Luffy) : pavillon noir à tête de mort, qui flotte
//   cola (Thousand Sunny)       : à pleine vitesse, des bulles de cola caramel qui pétillent derrière la poupe
//   reactor (Phalanx, Serenity, Enterprise, Faucon Millenium) : lueur de réacteur à la poupe (couleur `glow` de l'œuf)
//   snow (capitaine Elsa)       : des flocons tombent autour du navire
//   aura (capitaines Goku, Vegeta, Gohan) : à pleine vitesse, un grand halo doré et ses flammes autour de la coque
// Les halos (halo, aura) passent sous la coque (drawEggUnder, avant le navire), le reste par-dessus (drawEggFx).
import { contractById } from '../sim/core.js';
import { shipEgg, captainEgg } from './eggs.js';
import { INK } from './mapships.js';
import { isNight } from './mapambient.js';
import { reducedMotion } from './motion.js';

const WHALE = { every: 42, both: 16, len: 3.2 }; // une baleine toutes les ~42 s de jeu animé (16 s avec Pequod et Achab), 3,2 s à l'écran
const BODY = '#eef2f1', BELLY = '#c5d1d3', SPRAY = 'rgba(236,246,250,0.9)', FOAM = 'rgba(255,255,255,0.75)';
const GOLD = '#f0b93a', GOLD_HI = '#fff3c4', ELMO_HI = '#effaff';

// Les touches d'un navire (un Set), ou null. Navires des joueurs seulement. Appelé à chaque image pour chaque navire :
// les touches d'un couple (nom du navire, nom du capitaine) sont gardées, seule l'affaire en or se relit.
const byNames = new Map();
const NO_GLINT = new Map();
function namesFx(ship) {
  const key = `${ship.name}|${ship.captainName || ''}`;
  if (!byNames.has(key)) {
    const a = shipEgg(ship), b = ship.captainName ? captainEgg(ship) : null;
    const fx = new Set([a?.map, b?.map].flat().filter(Boolean));
    if (fx.has('whale') && [a?.map].flat().includes('whale') && [b?.map].flat().includes('whale')) fx.add('whales'); // Pequod et Achab : bien plus souvent
    fx.glow = a?.glow || b?.glow || null;
    byNames.set(key, fx.size ? fx : null);
    if (byNames.size > 400) byNames.delete(byNames.keys().next().value);
  }
  return byNames.get(key);
}
export function eggFx(state, ship) {
  const fx = namesFx(ship);
  if (!fx || !state.companies[ship.owner]?.human) return null;
  if (!fx.has('glint') || (ship.cargo?.contractId && contractById(state, ship.cargo.contractId)?.golden)) return fx;
  // L'étincelle d'or seulement avec une affaire en or à bord : la même liste, sans elle.
  if (!NO_GLINT.has(fx)) NO_GLINT.set(fx, Object.assign(new Set([...fx].filter((f) => f !== 'glint')), { glow: fx.glow }));
  const rest = NO_GLINT.get(fx);
  return rest.size ? rest : null;
}

// Bateau ivre : décalage (pixels CSS) à donner au dessin du navire ; u : un pixel du navire en CSS.
export function swayOffset(fx, t, seed, u) {
  if (!fx?.has('sway') || reducedMotion()) return [0, 0];
  const ox = Math.round(Math.sin(t * 0.83 + seed) * 1.3 + Math.sin(t * 2.1 + seed * 3) * 0.6);
  const oy = Math.round(Math.sin(t * 1.9 + seed * 2) * 1.1 + Math.sin(t * 0.5) * 0.5);
  return [ox * u, oy * u];
}

// Le dessin du navire à l'image d'avant (taille, grille, allure, sens) : les halos passent sous la coque, donc avant
// que le dessin de cette image ne dise sa taille. Un navire qui vient de prendre la mer a son halo à l'image suivante.
const lastHalf = new Map();

// Repères en pixels de l'écran : centre, demi-tailles, grille k, sens de l'étrave (u, normé), poupe.
function frame(map, x, y, half) {
  const dpr = map.dpr, k = half.k || Math.max(1, Math.round(dpr));
  const cx = Math.round(x * dpr), cy = Math.round(y * dpr), hw = half.hw * dpr, hh = half.hh * dpr;
  const [dx, dy] = half.dir || [1, 0], n = Math.hypot(dx, dy) || 1, u = [dx / n, dy / n];
  const side = !dy; // de profil : la poupe à mi-hauteur de la coque ; tourné : au bord du dessin, dans l'axe
  const L = side ? hw * 0.92 : Math.min(Math.abs(u[0]) > 0.05 ? hw / Math.abs(u[0]) : 1e9, Math.abs(u[1]) > 0.05 ? hh / Math.abs(u[1]) : 1e9) * 0.86;
  const stern = [cx - u[0] * L, cy - u[1] * L + (side ? hh * 0.3 : 0)];
  // S : la hauteur du navire à l'écran (de profil, sa hauteur ; tourné, la plus petite des deux tailles du dessin).
  return { dpr, k, cx, cy, hw, hh, S: Math.min(hw, hh), u, stern, pace: half.pace || 'service' };
}

// Sous la coque, avant le dessin du navire : le halo vert du Hollandais volant, l'aura dorée à pleine vitesse.
export function drawEggUnder(map, g, fx, x, y, ship, t, moving) {
  if (!fx || !(fx.has('halo') || fx.has('aura'))) return;
  const half = lastHalf.get(ship.id);
  if (!half) return;
  const f = frame(map, x, y, half), still = reducedMotion(), tt = still ? 0 : t;
  const seed = (ship.id * 0.618) % 1 * 6.28;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (fx.has('halo')) ghostHalo(g, f, tt, seed);
  if (fx.has('aura') && moving && f.pace === 'full') aura(g, f, tt, seed, still);
  g.restore();
}

// Les touches autour du navire, après son dessin. (x, y) : centre du navire (pixels CSS) ; half : ce qu'a rendu son
// dessin ({ hw, hh, k, dir, pace }) ; pos : sa position (lon, lat) ; t : temps animé de la carte (s'arrête en pause).
export function drawEggFx(map, g, fx, x, y, half, pos, ship, t, moving) {
  if (!fx) return;
  lastHalf.set(ship.id, half);
  if (lastHalf.size > 400) lastHalf.delete(lastHalf.keys().next().value);
  const still = reducedMotion(), dpr = map.dpr;
  const f = frame(map, x, y, half), { k, cx, cy, hw, hh } = f;
  const seed = (ship.id * 0.618) % 1 * 6.28;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  const dot = (X, Y, c) => { g.fillStyle = c; g.fillRect(Math.round(X), Math.round(Y), k, k); };
  if (fx.has('reactor')) reactor(g, dot, f, fx.glow || '#6fd3ff', still ? 0 : t, seed, moving);
  if (fx.has('bubbles') && moving && !still) bubbles(dot, cx, cy, hw, hh, k, t, seed);
  if (fx.has('cola') && moving && f.pace === 'full' && !still) cola(dot, f, t, seed);
  if (fx.has('stelmo') && isNight(pos.lon, pos.lat)) stElmo(dot, cx, cy, hw, hh, k, still ? 0.5 : t, seed);
  if (fx.has('flag')) pirateFlag(dot, f, still ? 0 : t, seed);
  if (fx.has('glint')) glint(dot, cx + hw * 0.55, cy - hh - k, k, still ? 0 : t);
  if (fx.has('snow')) snow(dot, f, still ? 0 : t, seed, still);
  if (fx.has('aura') && moving && f.pace === 'full' && !still) sparks(dot, f, t, seed);
  if (fx.has('whale') && !still) whale(map, dot, cx, cy, hw, hh, k, t, seed, fx.has('whales'), dpr);
  g.restore();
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

// Pavillon noir à tête de mort au bout d'un petit mât, au milieu du navire, flottant vers la poupe.
const JOLLY = [
  '#######',
  '##WWW##',
  '##W#W##',
  '#W#W#W#',
  '#######',
];
const FLAG_BLACK = '#17171c', FLAG_WHITE = '#f4efe3';
function pirateFlag(dot, f, t, seed) {
  const { k, cx, cy, S, u } = f;
  const dir = Math.abs(u[0]) > 0.2 ? -Math.sign(u[0]) : 1; // vers la poupe ; cap nord ou sud : vers la droite
  const mx = cx - dir * k, top = Math.round(cy - S - 7 * k), foot = Math.round(cy - S * 0.2);
  for (let y = top; y <= foot; y += k) dot(mx, y, INK);
  JOLLY.forEach((row, j) => [...row].forEach((ch, i) => {
    const wave = t ? Math.round(Math.sin(t * 5 - i * 0.9 + seed) * (i / 6)) : 0; // l'onde court vers le bord libre
    dot(mx + dir * (i + 1) * k, top + (j + wave) * k, ch === 'W' ? FLAG_WHITE : FLAG_BLACK);
  }));
}

// Capitaine Elsa : des flocons tombent doucement autour du navire (croix bleutées et points blancs).
function snow(dot, f, t, seed, still) {
  const { k, cx, cy, hw, hh } = f;
  const W = hw * 2 + 20 * k, H = hh * 2 + 20 * k, x0 = cx - W / 2, y0 = cy - hh - 14 * k;
  for (let i = 0; i < 20; i++) {
    const ph = still ? (i * 0.29) % 1 : (t * 0.22 + i * 0.0831 + seed) % 1;
    const X = x0 + ((i * 0.61803 + seed) % 1) * W + (still ? 0 : Math.sin(t * 1.4 + i * 1.9) * 2 * k);
    const Y = y0 + ph * H, a = 0.35 + 0.65 * Math.sin(ph * Math.PI);
    const arm = `rgba(200,234,255,${(a * 0.95).toFixed(2)})`;
    if (i % 4 === 0) { // grand flocon : six branches en pixels (croix et diagonales)
      for (const [x, y] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1]]) dot(X + x * k, Y + y * k, arm);
    } else if (i % 2 === 0) {
      dot(X - k, Y, arm); dot(X + k, Y, arm); dot(X, Y - k, arm); dot(X, Y + k, arm);
    }
    dot(X, Y, `rgba(255,255,255,${a.toFixed(2)})`);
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

// Feux de Saint-Elme : deux petites flammes bleutées qui vacillent en haut de la mâture.
function stElmo(dot, cx, cy, hw, hh, k, t, seed) {
  const top = cy - hh - k;
  for (const [fx, ph] of [[-0.3, 0], [0.25, 1.7]]) {
    const X = Math.round(cx + fx * hw * 2), a = 0.7 + 0.3 * Math.abs(Math.sin(t * 7 + ph + seed));
    dot(X, top, ELMO_HI);
    dot(X, top - k, `rgba(154,216,255,${a.toFixed(2)})`);
    if (a > 0.8) dot(X, top - 2 * k, `rgba(239,250,255,${(a - 0.5).toFixed(2)})`);
    dot(X - k, top, `rgba(154,216,255,${(a * 0.45).toFixed(2)})`);
    dot(X + k, top, `rgba(154,216,255,${(a * 0.45).toFixed(2)})`);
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

// La baleine blanche : surface, souffle, puis la queue qui plonge. Un côté du navire tiré à chaque apparition,
// et seulement en pleine eau (la terre telle qu'elle est dessinée : map.atSea).
const SURFACE = [ // un cachalot, tête carrée devant (à gauche), comme Moby Dick
  '.ooooooo....',
  'o#######oo..',
  'o#e#######o.',
  'obbbbbbbbbbo',
];
const FLUKE = [
  'oo...oo',
  'o#o.o#o',
  '.o###o.',
  '..o#o..',
  '..o#o..',
];
function whale(map, dot, cx, cy, hw, hh, k, t, seed, often, dpr) {
  const every = often ? WHALE.both : WHALE.every;
  const n = Math.floor((t + seed * 5) / every), el = (t + seed * 5) - n * every;
  if (el > WHALE.len) return;
  const r = Math.abs(Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453) % 1; // tirage fixe pour cette apparition
  const side = r < 0.5 ? -1 : 1, left = (r * 10) % 1 < 0.5;
  const wx = cx + side * (hw + 9 * k), wy = cy + Math.round(hh * 0.5);
  if (!map.atSea(wx / dpr, wy / dpr)) return;
  const draw = (rows, x0, y0, flip) => rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const X = x0 + (flip ? row.length - 1 - i : i) * k, Y = y0 + j * k;
    dot(X, Y, ch === 'o' || ch === 'e' ? INK : ch === 'b' ? BELLY : BODY);
  }));
  const foam = (x0, w) => { for (let i = -1; i <= w; i++) if ((i + Math.floor(t * 8)) % 3) dot(x0 + i * k, wy + 4 * k, FOAM); };
  if (el < 2) {
    // Le dos sort de l'eau, puis il souffle.
    const rise = Math.min(1, el / 0.5), x0 = wx - 6 * k, y0 = wy + Math.round((1 - rise) * 3) * k;
    draw(SURFACE.slice(0, 2 + Math.round(rise * 2)), x0, y0, left);
    foam(x0, 12);
    if (el > 0.6) {
      const h = Math.min(4, Math.floor((el - 0.6) * 8)), sx = x0 + (left ? 10 : 1) * k; // l'évent, à l'avant de la tête
      for (let j = 1; j <= h; j++) dot(sx, y0 - j * k, SPRAY);
      if (h >= 3) { dot(sx - k, y0 - (h + 1) * k, SPRAY); dot(sx + k, y0 - (h + 1) * k, SPRAY); }
    }
  } else {
    // La queue se dresse, reste un instant, puis s'enfonce (on voit d'abord, puis en dernier, la pointe des lobes).
    const f = (el - 2) / (WHALE.len - 2), rows = Math.round(5 * Math.min(1, f / 0.25, (1 - f) / 0.45)), x0 = wx - 3 * k;
    if (rows > 0) draw(FLUKE.slice(0, rows), x0, wy + (4 - rows) * k, left);
    foam(x0, 7);
  }
}
