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
//   flag (Black Pearl, Going Merry, Thousand Sunny, Arcadia, capitaines Luffy et Albator) : pavillon noir à tête de
//                               mort, qui flotte
//   cola (Thousand Sunny)       : à pleine vitesse, des bulles de cola caramel qui pétillent derrière la poupe
//   reactor (Phalanx, Serenity, Enterprise, Faucon Millenium, Arcadia, Hypérion) : lueur de réacteur à la poupe
//                               (couleur `glow` de l'œuf)
//   snow (capitaine Elsa)       : des flocons tombent autour du navire
//   aura (capitaines Goku, Vegeta, Gohan) : à pleine vitesse, un grand halo doré et ses flammes autour de la coque
//   clone (capitaine Naruto)    : de temps en temps, un double du navire surgit à côté de lui dans un nuage de fumée,
//                                 navigue 4 s avec lui, puis disparaît dans un autre nuage (eggClone : map.js le dessine)
//   speed (capitaine Ichigo)    : à pleine vitesse, de fins traits de vitesse le long des flancs et derrière la poupe
//   fishing (capitaine Gon)     : de temps en temps, une ligne tombe de la poupe et un petit poisson saute hors de l'eau
//   dragon (navire ou capitaine Tatiana) : un voyage sur `breathEvery`, des flammes jaillissent de l'étrave pendant 3 s,
//                                 comme un dragon qui crache du feu, et la voix de l'œuf (`breathFile`) part avec elles
// Les halos (halo, aura) passent sous la coque (drawEggUnder, avant le navire), le reste par-dessus (drawEggFx).
import { contractById } from '../sim/core.js';
import { shipEgg, captainEgg, eggDue } from './eggs.js';
import { INK } from './mapships.js';
import { isNight } from './mapambient.js';
import { reducedMotion } from './motion.js';

const WHALE = { every: 42, both: 16, len: 3.2 }; // une baleine toutes les ~42 s de jeu animé (16 s avec Pequod et Achab), 3,2 s à l'écran
// Le clone : toutes les ~40 s de jeu animé ; le double paraît à `show` s et reste `len` s (4 s, demande du propriétaire),
// chaque nuage dure `puff` s.
const CLONE = { every: 40, show: 0.2, len: 4, puff: 0.7 };
const SMOKE = '#fbfbf8', SMOKE_SHADE = '#d6dbe1', SMOKE_EDGE = 'rgba(150,160,172,0.9)';
const BODY = '#eef2f1', BELLY = '#c5d1d3', SPRAY = 'rgba(236,246,250,0.9)', FOAM = 'rgba(255,255,255,0.75)';
const GOLD = '#f0b93a', GOLD_HI = '#fff3c4', ELMO_HI = '#effaff';
// Traits de vitesse (Ichigo) : `n` traits, longs de `len` pixels du dessin (plus longs qu'un tiret de route), qui
// glissent vers l'arrière sur `run` pixels ; encre de jour, pâles de nuit (sinon perdus sur la mer sombre).
const SPEED = { len: [9, 15], run: 16, day: '23,23,28', night: '236,242,255', a: 0.75 };
// La pêche (Gon) : toutes les ~38 s de jeu animé, `len` s à l'écran (la ligne tombe, le bouchon flotte, le poisson saute,
// la ligne remonte) ; jamais pendant la baleine d'un Pequod (avis de Design coordination, 2026-12-14).
const FISHING = { every: 38, len: 3.4, drop: 0.5, jump: [1.5, 2.6] };
const FISH = [ // un petit poisson, tête à droite : dos bleu acier (la mer de la carte est trop pâle pour un poisson argenté), ventre clair
  'b..bbbb.',
  'bbbbbbob',
  'b..ssss.',
];
const FISH_BACK = '#3f6d96', FISH_BELLY = '#e6eef4', LINE = 'rgba(40,44,52,0.8)', FLOAT_TOP = '#f0b93a', FLOAT_LOW = '#fbfbf8';
// Le souffle de dragon (Tatiana) : sur un voyage compté, `wait` s de jeu animé après que le navire paraît en mer (la corne
// et sa voix de départ ont fini), `back` s s'il était hors de l'écran, et seulement en eau libre devant l'étrave (sinon il
// attend : `retry` s) ; les flammes sortent en `grow` s, durent `len` s, et rentrent dans l'étrave en `fade` s (jamais une
// boule de feu détachée sur l'eau : elle se lirait comme une explosion ou du pétrole en feu, avis de Design coordination,
// 2026-12-14). `reach` : leur longueur, `width` : leur largeur au bout (pixels du dessin du navire).
const DRAGON = { wait: 6, back: 1.5, retry: 0.5, len: 3, grow: 0.35, fade: 0.6, reach: 34, width: 14 };
const FIRE = ['255,251,222', '255,220,72', '255,156,36', '240,88,30', '176,44,26']; // du cœur jaune pâle au bord rouge sombre
const WISP = '178,182,192'; // le filet de fumée pâle qui sort de l'étrave quand le souffle s'éteint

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

// ESSAI : __eggLook = 'A' (autour de la coque) ou 'B' (le sillage aussi).
const look = () => globalThis.__eggLook;
export function eggTrail(fx, pace) {
  const B = look() === 'B';
  if (!fx || !look()) return null;
  if (fx.has('reactor')) return { egg: B ? 'ion' : 'jet', color: fx.glow, foam: !B };
  if (fx.has('snow')) return { egg: B ? 'ice' : 'frost', foam: !B };
  if (fx.has('halo') && B) return { egg: 'ghostly' };
  if (fx.has('aura') && B && pace === 'full') return { egg: 'gold' };
  return null;
}
export function eggCoat(fx, moving, pace) {
  if (!fx || !look()) return null;
  return fx.has('halo') ? 'ghost' : fx.has('aura') && moving ? 'aura' : null;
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

// Repères en pixels de l'écran : centre, demi-tailles, grille k, sens de l'étrave (u, normé), poupe, étrave.
function frame(map, x, y, half) {
  const dpr = map.dpr, k = half.k || Math.max(1, Math.round(dpr));
  const cx = Math.round(x * dpr), cy = Math.round(y * dpr), hw = half.hw * dpr, hh = half.hh * dpr;
  const [dx, dy] = half.dir || [1, 0], n = Math.hypot(dx, dy) || 1, u = [dx / n, dy / n];
  const side = !dy; // de profil : la poupe à mi-hauteur de la coque ; tourné : au bord du dessin, dans l'axe
  const L = side ? hw * 0.92 : Math.min(Math.abs(u[0]) > 0.05 ? hw / Math.abs(u[0]) : 1e9, Math.abs(u[1]) > 0.05 ? hh / Math.abs(u[1]) : 1e9) * 0.86;
  const stern = [cx - u[0] * L, cy - u[1] * L + (side ? hh * 0.3 : 0)];
  const bow = [cx + u[0] * L, cy + u[1] * L + (side ? hh * 0.15 : -2 * k)];
  // S : la hauteur du navire à l'écran (de profil, sa hauteur ; tourné, la plus petite des deux tailles du dessin).
  // beam : demi-largeur de la coque (vues tournées ; de profil, rien : la hauteur du dessin en tient lieu).
  return { dpr, k, cx, cy, hw, hh, S: Math.min(hw, hh), u, stern, bow, pace: half.pace || 'service', beam: half.beam ? half.beam * dpr : 0 };
}

// Sous la coque, avant le dessin du navire : le halo vert du Hollandais volant, l'aura dorée à pleine vitesse, les
// traits de vitesse d'Ichigo (la coque passe par-dessus ceux qui la croisent, en vue de trois quarts surtout).
export function drawEggUnder(map, g, fx, x, y, ship, t, moving, pos) {
  if (!fx || !(fx.has('halo') || fx.has('aura') || fx.has('speed'))) return;
  const half = lastHalf.get(ship.id);
  if (!half) return;
  const f = frame(map, x, y, half), still = reducedMotion(), tt = still ? 0 : t;
  const seed = (ship.id * 0.618) % 1 * 6.28;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (fx.has('halo') && !look()) ghostHalo(g, f, tt, seed);
  if (fx.has('aura') && moving && f.pace === 'full' && !look()) aura(g, f, tt, seed, still);
  if (fx.has('speed') && moving && f.pace === 'full' && !still) speedLines(map, g, f, t, seed, !!pos && isNight(pos.lon, pos.lat));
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
  if (fx.has('reactor') && !look()) reactor(g, dot, f, fx.glow || '#6fd3ff', still ? 0 : t, seed, moving);
  if (fx.has('bubbles') && moving && !still) bubbles(dot, cx, cy, hw, hh, k, t, seed);
  if (fx.has('cola') && moving && f.pace === 'full' && !still) cola(dot, f, t, seed);
  if (fx.has('stelmo') && isNight(pos.lon, pos.lat)) stElmo(dot, cx, cy, hw, hh, k, still ? 0.5 : t, seed);
  if (fx.has('flag')) pirateFlag(dot, f, still ? 0 : t, seed);
  if (fx.has('glint')) glint(dot, cx + hw * 0.55, cy - hh - k, k, still ? 0 : t);
  if (fx.has('snow') && look()) flakes(g, f, still ? 0 : t, seed, still);
  else if (fx.has('snow')) snow(dot, f, still ? 0 : t, seed, still);
  if (fx.has('aura') && moving && f.pace === 'full' && !still) sparks(dot, f, t, seed);
  if (fx.has('whale') && !still) whale(map, dot, cx, cy, hw, hh, k, t, seed, fx.has('whales'), dpr);
  if (fx.has('clone') && !still) cloneSmoke(map, dot, f, ship, t);
  if (fx.has('fishing') && !still && !(fx.has('whale') && whaleOn(t, seed, fx.has('whales')))) fishing(map, dot, f, t, seed);
  if (fx.has('dragon')) { const e = breathAt(map, ship, f, t); if (e >= 0 && !still) dragonBreath(map, g, dot, f, e, seed, isNight(pos.lon, pos.lat)); }
  g.restore();
}

// Capitaine Naruto : où est son double à cette image ({ dx, dy } en pixels CSS, à ajouter à la position du navire),
// ou null. map.js redessine le navire là, avant lui (même cap, même allure, même sillage : un vrai double, jamais une
// coque pâlie). Placé à côté, décalé vers la poupe, en pleine eau seulement ; sa taille vient de l'image d'avant.
export function eggClone(map, fx, ship, t, x, y) {
  if (!fx?.has('clone') || reducedMotion()) return null;
  const half = lastHalf.get(ship.id);
  if (!half) return null;
  const c = cloneSpot(map, frame(map, x, y, half), ship, t);
  if (!c || c.el < CLONE.show || c.el > CLONE.show + CLONE.len) return null;
  return { dx: c.ox / map.dpr, dy: c.oy / map.dpr };
}

// Le moment du clone (el : secondes depuis le premier nuage) et son décalage en pixels de l'écran (ox, oy), ou null.
// Un côté du navire tiré à chaque apparition ; si ce côté touche la terre, l'autre ; sinon rien cette fois.
function cloneSpot(map, f, ship, t) {
  const seed = (ship.id * 0.618) % 1 * 6.28, at = t + seed * 7;
  const n = Math.floor(at / CLONE.every), el = at - n * CLONE.every;
  if (el > CLONE.show + CLONE.len + CLONE.puff) return null;
  const { k, u, hw, S, cx, cy, dpr, beam } = f, p = [-u[1], u[0]];
  // Tourné : une largeur de coque d'eau entre les deux, en échelon. De profil : au-dessus ou au-dessous, décalé vers
  // la poupe.
  const away = beam ? 4 * beam + 2 * k : 2 * S + 3 * k, back = beam ? 3 * beam : hw * 0.4;
  const r = Math.abs(Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453) % 1; // tirage fixe pour cette apparition
  for (const side of r < 0.5 ? [-1, 1] : [1, -1]) {
    const ox = Math.round((p[0] * side * away - u[0] * back) / k) * k, oy = Math.round((p[1] * side * away - u[1] * back) / k) * k;
    if (clearSpot(map, f, cx + ox, cy + oy)) return { el, ox, oy };
  }
  return null;
}

// La place du clone (son centre, en pixels de l'écran) : toute sa coque en pleine eau, de l'étrave à la poupe et d'un
// bord à l'autre, et sur aucun nom de port ni sa pastille (map.labelBoxes, de l'image d'avant), avis de Design
// coordination : le double ne touche jamais la terre ni un port.
function clearSpot(map, f, X, Y) {
  const { u, stern, cx, cy, dpr, beam, hh, k } = f, p = [-u[1], u[0]];
  const L = Math.hypot(stern[0] - cx, stern[1] - cy) + 2 * k, W = (beam || hh * 0.8) + 2 * k;
  const boxes = map.labelBoxes || [];
  for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 0, 1]) {
    const x = (X + u[0] * L * a + p[0] * W * b) / dpr, y = (Y + u[1] * L * a + p[1] * W * b) / dpr;
    if (!map.atSea(x, y)) return false;
    if (boxes.some((o) => x > o.x1 - 4 && x < o.x2 + 4 && y > o.y1 - 4 && y < o.y2 + 4)) return false;
  }
  return true;
}

// Les deux nuages de fumée : à l'apparition (ils couvrent le double qui surgit) et à la disparition.
function cloneSmoke(map, dot, f, ship, t) {
  const c = cloneSpot(map, f, ship, t);
  if (!c) return;
  const X = f.cx + c.ox, Y = f.cy + c.oy;
  const out = CLONE.show + CLONE.len - CLONE.puff / 2; // le second nuage, centré sur le moment où le double s'efface
  if (c.el < CLONE.puff) poof(dot, f, X, Y, c.el / CLONE.puff);
  else if (c.el >= out && c.el < out + CLONE.puff) poof(dot, f, X, Y, (c.el - out) / CLONE.puff);
}

// Un nuage de fumée en pixels (a : de 0 à 1) : des boules blanches ombrées et cernées de gris (lisibles sur la mer
// pâle) qui gonflent, puis fondent en rétrécissant et en montant. Jamais de pixels qui tombent un à un : à travers les
// trous, le double se lirait comme une coque fantôme à demi dessinée (avis de Design coordination).
const PUFFS = [[0, 0, 1], [-0.75, 0.15, 0.8], [0.75, 0.1, 0.85], [-0.35, -0.55, 0.75], [0.4, -0.5, 0.7], [-0.95, -0.35, 0.55], [1, -0.3, 0.55], [0.05, 0.5, 0.7]];
function poof(dot, f, X, Y, a) {
  const { k, hw, hh, S } = f;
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

// Capitaine Elsa : des cristaux de neige fins, à six branches, qui tournoient autour du navire, avec leur ombre bleutée.
const CRYSTALS = [
  ['.#.', '###', '.#.'],
  ['#.#.#', '.###.', '##.##', '.###.', '#.#.#'],
  ['...#...', '.#.#.#.', '..###..', '###.###', '..###..', '.#.#.#.', '...#...'],
];
function flakes(g, f, t, seed, still) {
  const { cx, cy, hw, hh } = f, q = Math.max(1, Math.round(f.dpr)) * (f.k > 4 * f.dpr ? 2 : 1), W = hw * 2 + 26 * f.k, H = hh * 2 + 26 * f.k, x0 = cx - W / 2, y0 = cy - hh - 17 * f.k;
  for (let i = 0; i < 34; i++) {
    const near = i % 5 === 0 ? 2 : i % 2, ph = still ? (i * 0.29) % 1 : (t * (0.1 + 0.05 * near) + i * 0.0831 + seed) % 1;
    const X = x0 + ((((i * 0.61803 + seed) % 1) + (still ? 0 : t * 0.02 * (1 + near))) % 1) * W + (still ? 0 : Math.sin(t * 1.4 + i * 1.9) * 2.5 * f.k), Y = y0 + ph * H;
    if (Math.hypot((X - cx) / (W / 2), (Y - cy) / (H / 2)) > 1) continue;
    const a = Math.min(1, 1.7 * Math.sin(ph * Math.PI)), rows = CRYSTALS[near], m = rows.length >> 1;
    for (const [dx, dy, c] of [[1, 1, `rgba(44,120,176,${(a * 0.55).toFixed(2)})`], [0, 0, `rgba(255,255,255,${a.toFixed(2)})`]]) {
      g.fillStyle = c;
      rows.forEach((row, j) => { for (let n = 0; n < row.length; n++) if (row[n] === '#') g.fillRect(Math.round(X) + (n - m + dx) * q, Math.round(Y) + (j - m + dy) * q, q, q); });
    }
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
const whaleAt = (t, seed, often) => {
  const every = often ? WHALE.both : WHALE.every, n = Math.floor((t + seed * 5) / every);
  return { n, el: (t + seed * 5) - n * every };
};
const whaleOn = (t, seed, often) => whaleAt(t, seed, often).el <= WHALE.len + 0.5;
function whale(map, dot, cx, cy, hw, hh, k, t, seed, often, dpr) {
  const { n, el } = whaleAt(t, seed, often);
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

// Capitaine Gon : de temps en temps, une ligne tombe de la poupe, un bouchon (blanc, haut ambre : jamais rouge, qui se
// lirait comme une alerte) flotte derrière, un petit poisson saute hors de l'eau et retombe, puis la ligne remonte.
// De profil, la ligne descend du pont à l'eau ; vu du dessus ou de trois quarts, elle file en arrière jusqu'au bouchon.
function fishing(map, dot, f, t, seed) {
  const n = Math.floor((t + seed * 7 + 19) / FISHING.every), el = (t + seed * 7 + 19) - n * FISHING.every;
  if (el > FISHING.len) return;
  const { k, u, cy, hh, stern, dpr } = f, side = !u[1], p = [-u[1], u[0]];
  const r = Math.abs(Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453) % 1, lr = r < 0.5 ? -1 : 1;
  const top = side ? [stern[0], stern[1] - hh * 0.7] : stern; // le bout de la canne
  const water = side ? cy + Math.round(hh * 0.5) : null;
  const end = side ? [stern[0] - u[0] * 7 * k, water] : [stern[0] - u[0] * 7 * k + p[0] * lr * 6 * k, stern[1] - u[1] * 7 * k + p[1] * lr * 6 * k]; // à côté du sillage
  if (!map.atSea(end[0] / dpr, end[1] / dpr)) return;
  // La ligne : elle descend, puis remonte à la fin.
  const out = Math.min(1, el / FISHING.drop, (FISHING.len - el) / FISHING.drop);
  const bx = top[0] + (end[0] - top[0]) * out, by = top[1] + (end[1] - top[1]) * out;
  const steps = Math.max(2, Math.round(Math.hypot(bx - top[0], by - top[1]) / k));
  for (let i = 1; i < steps; i++) dot(top[0] + ((bx - top[0]) * i) / steps, top[1] + ((by - top[1]) * i) / steps, LINE);
  const bob = out >= 1 ? Math.round(Math.sin(t * 6 + seed)) * k * 0.5 : 0;
  dot(bx, by - k + bob, FLOAT_TOP);
  dot(bx, by + bob, FLOAT_LOW);
  // Le poisson : un saut en arc depuis le bouchon, vers l'extérieur, avec une gerbe blanche au départ et à l'arrivée.
  const [j0, j1] = FISHING.jump;
  if (el < j0 - 0.15 || el > j1 + 0.35) return;
  const dir = Math.abs(u[0]) > 0.2 ? -Math.sign(u[0]) : lr; // vers l'arrière ; cap nord ou sud : d'un côté
  const sx = bx + dir * k, ex = sx + dir * 7 * k, sy = by; // il saute là où le bouchon a plongé
  const splash = (X) => { for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [-2, -1], [2, -1]]) dot(X + x * k, sy + y * k, SPRAY); };
  if (el < j0 + 0.2) splash(sx);
  if (el > j1 - 0.1) splash(ex);
  if (el < j0 || el > j1) return;
  const q = (el - j0) / (j1 - j0), X = sx + (ex - sx) * q, Y = sy - Math.sin(q * Math.PI) * 7 * k;
  FISH.forEach((row, jy) => [...row].forEach((ch, ix) => {
    if (ch === '.') return;
    const i = dir > 0 ? ix : row.length - 1 - ix;
    dot(X + (i - 4) * k, Y + (jy - 1) * k, ch === 'o' ? INK : ch === 'b' ? FISH_BACK : FISH_BELLY);
  }));
}

// Tatiana : sur un voyage compté (`breathEvery`, comme ses départs : le premier après le baptême, puis un sur N), le temps
// écoulé dans son souffle de dragon (s), ou -1. Le souffle part `wait` s après que le navire paraît en mer ; s'il était
// hors de l'écran, il attend qu'on le revoie. Sa voix (`breathFile`) part avec les flammes, une fois, même animations
// coupées (le temps animé, lui, s'arrête avec la pause : la voix et les flammes restent ensemble).
const breaths = new Map();
let breathVoice = null;
// Un point du souffle : `a` pixels du dessin devant l'étrave, `b` sur le côté ; la pointe monte un peu, comme un souffle.
const breathRise = (f, a) => (a / DRAGON.reach) ** 2 * 4 * f.k;
function breathPoint(f, a, b) {
  const { k, u, bow } = f, p = [-u[1], u[0]];
  return [bow[0] + (u[0] * a + p[0] * b) * k, bow[1] + (u[1] * a + p[1] * b) * k - breathRise(f, a)];
}
// Eau libre devant l'étrave, sur toute la gerbe, ses bords, son halo et le filet de fumée : sinon le souffle attend.
function clearAhead(map, f) {
  const D = DRAGON, R = Math.max(8, D.reach * 0.6);
  const pts = [[D.reach / 2 + R, 0], [D.reach / 2, R * 0.7], [D.reach / 2, -R * 0.7]];
  for (let a = 0; a <= D.reach + 3; a += 3) {
    const w = 0.8 + (D.width / 2) * (a / D.reach) ** 0.7 + 3;
    pts.push([a, 0], [a, w], [a, -w]);
  }
  const wisp = [f.bow[0], f.bow[1] - 12 * f.k];
  return map.atSea(wisp[0] / f.dpr, wisp[1] / f.dpr) && pts.every(([a, b]) => { const [X, Y] = breathPoint(f, a, b); return map.atSea(X / f.dpr, Y / f.dpr); });
}
export function onBreath(fn) { breathVoice = fn; } // main.js : la voix de l'œuf, par app.audio
function breathAt(map, ship, f, t) {
  const egg = [shipEgg(ship), captainEgg(ship)].find((e) => e?.breathFile);
  if (!egg) return -1;
  const n = ship.st?.n ?? 1;
  let b = breaths.get(ship.id);
  if (!b || b.n !== n) {
    b = { n, at: eggDue(ship, egg, egg.breathEvery) ? t + DRAGON.wait : null, last: t, said: false };
    breaths.set(ship.id, b);
    if (breaths.size > 200) breaths.delete(breaths.keys().next().value);
  }
  if (b.at === null) return -1;
  if (!b.said && t - b.last > 1) b.at = Math.max(b.at, t + DRAGON.back);
  b.last = t;
  if (t < b.at) return -1;
  if (!b.said && !clearAhead(map, f)) { b.at = t + DRAGON.retry; return -1; }
  if (!b.said) { b.said = true; breathVoice?.(egg); }
  return t - b.at <= DRAGON.len ? t - b.at : -1;
}

// Le souffle : une gerbe de flammes en pixels qui jaillit de l'étrave vers l'avant, s'évase et monte un peu vers la pointe
// (cœur jaune pâle, bords orange et rouges qui crépitent), quelques braises. Toujours
// devant l'étrave, jamais sur la coque (ce n'est pas un incendie à bord) ni sur la terre (clearAhead). Halo orangé dessous,
// plus fort la nuit ; à la fin, la flamme rentre dans l'étrave et un filet de fumée pâle s'en échappe.
function dragonBreath(map, g, dot, f, e, seed, night) {
  const D = DRAGON, { k, u, bow } = f, p = [-u[1], u[0]];
  const end = Math.max(0, (e - (D.len - D.fade)) / D.fade);
  const a0 = 0, a1 = D.reach * Math.min(1, e / D.grow) * (1 - end); // à la fin, la flamme rentre dans l'étrave
  const fade = 1 - end * 0.5, fr = Math.floor(e * 14);
  const at = (a, b) => breathPoint(f, a, b);
  const mid = at((a0 + a1) / 2, 0), R = Math.max(8 * k, (a1 - a0) * 0.6 * k);
  glowAt(g, mid[0], mid[1], R, R * 0.7, [[0, `255,170,60,${((night ? 0.45 : 0.35) * fade).toFixed(2)}`], [1, '255,120,40,0']]);
  const hash = (i, j) => Math.abs(Math.sin(i * 12.9898 + j * 78.233 + fr * 37.719 + seed) * 43758.5453) % 1;
  // Les cases de la grille du navire (pas k, calée sur l'étrave) qui tombent dans la gerbe.
  const W = D.width / 2 + 2, pts = [at(a0, -W), at(a0, W), at(a1, -W), at(a1, W)];
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const i0 = Math.floor((Math.min(...xs) - bow[0]) / k) - 1, i1 = Math.ceil((Math.max(...xs) - bow[0]) / k) + 1;
  const j0 = Math.floor((Math.min(...ys) - bow[1]) / k) - 1, j1 = Math.ceil((Math.max(...ys) - bow[1]) / k) + 1;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const X = bow[0] + i * k, Y = bow[1] + j * k;
    const a = (X - bow[0]) * u[0] / k + (Y - bow[1]) * u[1] / k;
    if (a < a0 || a > a1 || a < 0) continue;
    const b = (X - bow[0]) * p[0] / k + (Y + breathRise(f, a) - bow[1]) * p[1] / k;
    const s = a / D.reach, h = hash(i, j);
    const w = 0.8 + (D.width / 2) * s ** 0.7 + Math.sin(a * 0.8 - e * 22 + seed) * 0.9 * s;
    const r = Math.abs(b) / w;
    if (r > 1 || (r > 0.7 && h < 0.3) || (s > 0.8 && h < (s - 0.8) * 3.5)) continue;
    if (!map.atSea(X / f.dpr, Y / f.dpr)) continue; // jamais sur la côte : on ne met pas le feu à la terre
    const ci = Math.min(4, (r < 0.3 ? 0 : r < 0.52 ? 1 : r < 0.76 ? 2 : r < 0.92 ? 3 : 4) + (s > 0.72 ? 1 : 0));
    dot(X, Y, `rgba(${FIRE[ci]},${(fade * (ci === 4 ? 0.85 : 1)).toFixed(2)})`);
  }
  // Des braises qui s'échappent sur les côtés et devant.
  for (let m = 0; m < 6; m++) {
    const h1 = hash(m, 91), h2 = hash(m, 37), a = a0 + (a1 - a0) * (0.3 + 0.8 * h1);
    const side = (h2 < 0.5 ? -1 : 1) * (D.width / 2 * (a / D.reach) + 2 + h2 * 3);
    const [X, Y] = at(a, side);
    dot(X, Y - h1 * 3 * k, `rgba(${FIRE[h2 < 0.5 ? 1 : 2]},${fade.toFixed(2)})`);
  }
  // Quand il s'éteint : un mince filet de fumée pâle sort de l'étrave et monte (pas de nuage sombre sur l'eau).
  if (end > 0) for (let m = 0; m < 3; m++) {
    const life = Math.min(1, end * 1.2 + m * 0.18), [X, Y] = at(1 + m, 0);
    dot(X + Math.round(Math.sin(e * 9 + m) * 1) * k, Y - (2 + life * 7 + m * 2) * k, `rgba(${WISP},${(0.75 * (1 - life * 0.8)).toFixed(2)})`);
  }
}
