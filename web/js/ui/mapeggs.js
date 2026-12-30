// Œufs de Pâques sur la carte (data/eggs.js, champ `map`) : l'effet d'un nom autour d'un navire du joueur en mer. Rien qui
// compte, rien qui ressemble à un signal du jeu (avis de Design coordination, 2026-12-05) : pas d'anneau qui pulse, pas de
// rouge d'alerte. Animations coupées (☰) : rien ne bouge, il ne reste que les effets fixes.
// Depuis les vrais navires de la carte, l'effet est au même grain qu'eux et prend aussi le sillage (choix du propriétaire,
// 2026-12-24, « B : the wake too »). Trois sortes, qui se cumulent :
//   la traîne (TRAIL)  : une eau peinte à la place du sillage, ou par-dessus (`foam`) ; ui/eggpaint.js, paintTrail
//   le manteau (COAT)  : ce qui épouse la coque, derrière et devant le navire ; ui/eggpaint.js, paintCoat
//   le reste, ici      : ce qui vole, tombe ou saute autour de lui (neige, pavillon, baleine, pêche, double, dragon…), et la
//                        suite dans ui/eggtouches.js (TOUCHES) et ui/eggcrew.js, où un effet peut aussi faire bouger le navire lui-même (eggPose)
// Les mêmes dans les trois vues du navire (☰ → Affichage) : tout se règle sur le dessin qu'on vient d'en poser (frame).
import { contractById } from '../sim/core.js';
import { ICEBERG } from '../data/eggs.js';
import { SHIP_TYPES } from '../data/ships.js';
import { HOURS_PER_DAY } from '../sim/util.js';
import { shipEgg, captainEgg, companyEgg, eggDue } from './eggs.js';
import { isNight } from './mapambient.js';
import { drawCoat, drawPuff, drawHeadingWake } from './mapheading.js';
import { drawPirateFlag } from './mapflag.js';
import { TOUCHES, TAU, hash, glow, star } from './eggtouches.js';
import { CREW_TOUCHES, JOY, guiseAt } from './eggcrew.js';
import { mapLength } from './shipmesh.js';
import { darkMode } from './darkmode.js';
import { reducedMotion } from './motion.js';

const TRAIL = {
  reactor: 'ion', // Phalanx, Serenity, Enterprise, Faucon Millenium, Arcadia, Hypérion, Étoile de la Mort (couleur `glow` de l'œuf)
  snow: 'ice', // Elsa : la mer gèle derrière elle
  halo: 'ghostly', // Hollandais volant
  aura: 'gold', // Goku, Vegeta, Gohan (couleur `aura` de l'œuf)
  bubbles: 'deep', // Nautilus
  cola: 'cola', // Thousand Sunny
  tide: 'tide', // Vaiana
  ribbon: 'ribbon', // Sailor Moon
  rainbow: 'rainbow', // Noé
  silent: 'hush', // Octobre Rouge
  glint: 'dust', // Argo, une affaire en or à bord
  speed: 'slash', // Ichigo
  comet: 'comet', // Capitaine Flam
  treasure: 'dust', // Oro Jackson
  piano: 'piano', // Verso
};
const FOAM = new Set(['glint', 'speed', 'treasure']); // ceux qui se posent sur le sillage habituel
const COAT = { halo: 'ghost', aura: 'aura', glint: 'gilt', treasure: 'gilt' };
const SKIN = { snow: 'snow', halo: 'ghost', white: 'white', liquid: 'chrome' };
const SMOKELESS = ['rings', 'hearts']; // ce qui monte de la cheminée à la place de la fumée
const AURA_WATER = { gold: '#ffd040', blue: '#4f8cff', white: '#ffffff' };
// Il plonge de temps en temps : toutes les `every` s de jeu animé, pour `len` s ; la mer le recouvre en `fade` s.
const DIVE = { bubbles: { every: 34, len: 8 }, silent: { every: 26, len: 13 }, joy: JOY, fade: 1.2, early: 4 };
const GHOST = [0.34, 0.6]; // le Hollandais volant : son opacité, qui respire entre les deux
const WHALE = { every: 42, both: 16, len: 4.6 }; // une baleine toutes les ~42 s de jeu animé (16 s avec Pequod et Achab)
// Les doubles de Naruto : toutes les ~40 s de jeu animé, l'un après l'autre (`apart` s) ; chacun paraît à `show` s et reste
// `len` s (4 s, demande du propriétaire) ; chaque nuage dure `puff` s.
const CLONE = { every: 40, show: 0.22, len: 4, puff: 0.85, apart: 0.28, most: 4 };
// La pêche (Gon) : toutes les ~38 s de jeu animé ; la ligne part, le bouchon flotte, ça mord, un poisson saute jusqu'à bord.
// Jamais pendant la baleine d'un Pequod.
const FISHING = { every: 38, len: 6, cast: 0.6, bite: 3, jump: [3.6, 5.1] };
// Le souffle de dragon (Tatiana) : sur un voyage compté, `wait` s de jeu animé après que le navire paraît en mer (la corne
// et sa voix de départ ont fini), `back` s s'il était hors de l'écran, et seulement en eau libre devant l'étrave (sinon il
// attend : `retry` s) ; les flammes sortent en `grow` s, durent `len` s, et rentrent dans l'étrave en `fade` s (jamais une
// boule de feu détachée sur l'eau : elle se lirait comme une explosion ou du pétrole en feu, avis de Design coordination,
// 2026-12-14). `reach` : leur longueur, `width` : leur largeur au bout (en u, la taille des navires).
const DRAGON = { wait: 6, back: 1.5, retry: 0.5, len: 3, grow: 0.35, fade: 0.6, reach: 58, width: 25 };
const FIRE = ['255,252,226', '255,226,92', '255,170,44', '244,104,34', '186,52,28']; // du cœur jaune pâle au bord rouge sombre
const seedOf = (ship) => ((ship.id * 0.618) % 1) * TAU;

// Les effets d'un navire (un Set), ou null. Navires des joueurs seulement. Appelé à chaque image pour chaque navire : ceux
// d'un couple (nom du navire, nom du capitaine) sont gardés, seule l'affaire en or se relit. trails : ses traînes, foam : le
// sillage habituel dessous ; skin : la peinture du navire (neige, fantôme) ; tint, glow : couleurs de l'aura, du réacteur.
const byNames = new Map();
const NO_GLINT = new Map();
function dress(names, glow, tint) {
  const fx = new Set(names), kind = names.find((n) => TRAIL[n]);
  if (!fx.size) return null;
  const color = kind === 'reactor' ? glow : kind === 'aura' ? AURA_WATER[tint] : null;
  return Object.assign(fx, {
    glow, tint, foam: !kind || FOAM.has(kind), skin: names.map((n) => SKIN[n]).find(Boolean) || null, touches: [...fx].map((n) => TOUCHES[n] || CREW_TOUCHES[n]).filter(Boolean), coat: names.map((n) => COAT[n]).find(Boolean) || null,
    trails: kind ? [{ egg: TRAIL[kind], color }, ...(kind === 'bubbles' ? [{ egg: 'beam', ahead: 1.8 }] : [])] : [],
  });
}
function namesFx(state, ship, co) {
  const { egg, id } = eldestOf(state, co), more = id === ship.id ? egg.eldest : '', key = `${ship.name}|${ship.captainName || ''}|${egg?.id || ''}|${more}`;
  if (!byNames.has(key)) {
    const a = shipEgg(ship, co), b = ship.captainName ? captainEgg(ship, co) : null, of = (e) => [e?.map].flat().filter(Boolean), names = [...of(a), ...of(b), ...of({ map: more })];
    if (of(a).includes('whale') && of(b).includes('whale')) names.push('whales'); // Pequod et Achab : bien plus souvent
    byNames.set(key, dress(names, a?.glow || b?.glow || '#6fd3ff', a?.aura || b?.aura || 'gold'));
    if (byNames.size > 400) byNames.delete(byNames.keys().next().value);
  }
  return byNames.get(key);
}
// L'œuf d'une compagnie, et son plus vieux navire si elle le distingue (`eldest`) : relus quand son nom, l'heure ou la flotte change.
const eldests = new WeakMap();
function eldestOf(state, co) {
  let e = eldests.get(co);
  if (e?.name !== co.name) eldests.set(co, e = { name: co.name, egg: companyEgg(co), id: null });
  if (e.egg?.eldest && (e.t !== state.t || e.ships !== state.ships || e.n !== state.ships.length)) {
    let old = null;
    for (const s of state.ships) if (s.owner === co.id && (!old || s.builtT < old.builtT || (s.builtT === old.builtT && s.id < old.id))) old = s;
    Object.assign(e, { t: state.t, ships: state.ships, n: state.ships.length, id: old?.id ?? null });
  }
  return e;
}
export function eggFx(state, ship) {
  const co = state.companies[ship.owner];
  if (!co?.human) return null;
  const fx = namesFx(state, ship, co);
  if (!fx) return null;
  if (!fx.has('glint') || (ship.cargo?.contractId && contractById(state, ship.cargo.contractId)?.golden)) return fx;
  // L'or seulement avec une affaire en or à bord : les mêmes effets, sans lui.
  if (!NO_GLINT.has(fx)) NO_GLINT.set(fx, dress([...fx].filter((f) => f !== 'glint'), fx.glow, fx.tint));
  return NO_GLINT.get(fx);
}

// Bateau ivre : décalage (pixels CSS) à donner au dessin du navire ; u : la taille d'un pixel du navire, en CSS.
export function swayOffset(fx, t, seed, u) {
  if (!fx?.has('sway') || reducedMotion()) return [0, 0];
  return [Math.round(Math.sin(t * 0.83 + seed) * 2.2 + Math.sin(t * 2.1 + seed * 3)) * u, Math.round(Math.sin(t * 1.3 + seed * 2) * 3.4 + Math.sin(t * 0.5) * 1.2) * u];
}
// Son sillage zigzague : écart de l'axe (en longueurs de navire) à la distance a derrière lui (de même).
const zigzag = (t, seed) => (a) => Math.sin(a * 4.4 - t * 1.3 + seed) * 0.11 * Math.min(1, a * 1.2);

// Le sillage d'un navire à effet (map.js, shipWake). opts : ceux de drawHeadingWake.
export function drawEggWake(map, g, fx, x, y, spr, dir, L, opts) {
  const bend = fx.has('sway') && !reducedMotion() ? zigzag(opts.t, opts.seed) : null, d = dive(fx, opts.t, opts.seed), pose = eggPose(fx, opts.t, opts.seed);
  if (pose?.aside) { const q = [Math.cos(spr.th), Math.sin(spr.th) * Math.sin(spr.pitch)], b = (q[1] >= 0 ? 1 : -1) * pose.aside * L; x += q[0] * b; y += q[1] * b; } // il a changé de place, son sillage le suit
  g.save();
  g.globalAlpha *= (1 - 0.75 * d.a) * (1 - Math.min(0.85, 3 * (pose?.lift || 0))) * (pose?.alpha ?? 1);
  if (fx.foam) drawHeadingWake(g, map.dpr, x, y, spr, { ...opts, bend });
  g.restore();
  for (const { ahead, ...trail } of fx.trails) {
    if (ahead && ![0.8, 1.2, ahead].every((k) => map.atSea(x + dir[0] * L * k, y + dir[1] * L * k))) continue; // le fanal n'éclaire pas la terre
    drawHeadingWake(g, map.dpr, x, y, spr, { ...opts, ...trail, bend });
  }
}
// Où en est sa plongée : a, de 0 (en surface) à 1 (sous l'eau) ; soon : bientôt, le dessin se prépare.
function dive(fx, t, seed) {
  const D = !fx || reducedMotion() ? null : fx.has('bubbles') ? DIVE.bubbles : fx.has('silent') ? DIVE.silent : fx.has('joy') ? DIVE.joy : null;
  if (!D) return { a: 0, soon: false };
  const el = (t + seed * 6) % D.every;
  return { a: Math.max(0, Math.min(1, el / DIVE.fade, (D.len - el) / DIVE.fade)), soon: el > D.every - DIVE.early || el < D.len };
}
// Opacité du navire lui-même (map.js, drawShip) : le Hollandais volant laisse voir la mer à travers lui (choix du
// propriétaire, 2026-12-24 : « actually transparent, like a ghost ») ; un navire qui plonge pâlit sous l'eau.
export function eggAlpha(fx, t, seed) {
  if (fx?.skin === 'ghost') return GHOST[0] + (GHOST[1] - GHOST[0]) * (reducedMotion() ? 0.6 : 0.5 + 0.5 * Math.sin(t * 0.7 + seed));
  return (1 - 0.5 * dive(fx, t, seed).a) * (eggPose(fx, t, seed)?.alpha ?? 1);
}

// Ce que ses effets font faire au navire lui-même (ui/eggtouches.js, pose ; ui/mapheading.js, posed), ou null.
export function eggPose(fx, t, seed) {
  if (!fx?.touches.length || reducedMotion()) return null;
  let out = null;
  for (const { pose } of fx.touches) { const p = pose?.(t, seed); if (p) out = { ...out, ...p }; }
  return out;
}
export const smokeless = (fx) => !!fx && SMOKELESS.some((n) => fx.has(n));

// Le dessin du navire à l'image d'avant (taille, allure, sens) : ce qui passe sous la coque se pose avant que le dessin de
// cette image ne dise sa taille. Un navire qui vient de prendre la mer a son manteau à l'image suivante.
const lastHalf = new Map();

// Repères en pixels de l'écran : centre, demi-tailles, sens de l'étrave (u, normé), poupe, étrave, mât (le plus haut point
// du navire), cheminée ; U : un pixel d'un navire à la vue du monde en 2560 × 1440, L : longueur du navire ; S : la plus petite
// de ses demi-tailles (de profil, sa demi-hauteur) ; beam : demi-largeur de la coque ;
// high : sa hauteur au-dessus de la mer ; side : la vue de profil ; a, q : sur l'eau, une longueur vers l'étrave, vers tribord
// (couchées par la caméra, de sinus sp).
function frame(map, x, y, { spr, hw, hh, top, dir: [dx, dy], pace, beam, mast, funnel }) {
  const dpr = map.dpr, cx = Math.round(x * dpr), cy = Math.round(y * dpr), n = Math.hypot(dx, dy) || 1, L = spr.len * spr.k, sp = Math.sin(spr.pitch);
  const at = (p, d) => (p ? [cx + p[0] * dpr, cy + p[1] * dpr] : d), end = (s) => [cx + (s * dx * L) / 2, cy + (s * dy * L) / 2], tip = at(mast, [cx, cy - hh * dpr]);
  return { dpr, cx, cy, hw: hw * dpr, hh: hh * dpr, u: [dx / n, dy / n], S: Math.min(hw, hh) * dpr, pace, L, U: spr.u * spr.k, beam: beam * dpr, stern: end(-1), bow: end(1), mast: tip, funnel: at(funnel, tip), high: Math.max(hh, y - top) * dpr, side: spr.side, sp, a: [Math.sin(spr.th), -Math.cos(spr.th) * sp], q: [Math.cos(spr.th), Math.sin(spr.th) * sp] };
}

// Sous la coque, avant le dessin du navire.
export function drawEggUnder(map, g, fx, x, y, ship, t, moving) {
  const half = fx && lastHalf.get(ship.id);
  if (!half) return;
  coat(g, map, fx, x, y, half, 0, t, seedOf(ship), moving);
  touch(map, g, fx, frame(map, x, y, half), 'under', t, seedOf(ship), { moving, dark: darkMode() });
}
// Les effets de ui/eggtouches.js, sous la coque ou par-dessus : animations coupées, seuls ceux qui savent rester immobiles.
function touch(map, g, fx, f, layer, t, seed, { moving, dark }) {
  const still = reducedMotion(), all = fx.touches.filter((e) => e[layer] && (!still || e.still));
  if (!all.length) return;
  const m = { moving, dark, sea: (X, Y) => map.atSea(X / map.dpr, Y / map.dpr) };
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const e of all) { g.save(); e[layer](g, f, still ? 0 : t, seed, m); g.restore(); }
  g.restore();
}
function coat(g, map, fx, x, y, half, part, t, seed, moving) {
  const at = [g, map.dpr, x, y, half.spr], opts = { pace: half.pace, t, seed };
  if (fx.coat && (moving || fx.coat !== 'aura')) drawCoat(...at, fx.coat, part, { ...opts, tint: fx.tint });
  const d = dive(fx, t, seed);
  if (d.soon) drawCoat(...at, 'dive', part, { ...opts, alpha: d.a });
}

// Par-dessus le navire, après son dessin. (x, y) : son centre (pixels CSS) ; half : ce qu'a rendu son dessin ; pos : sa
// position (lon, lat) ; t : temps animé de la carte (s'arrête en pause).
export function drawEggFx(map, g, fx, x, y, half, pos, ship, t, moving) {
  if (!fx) return;
  lastHalf.set(ship.id, half);
  if (lastHalf.size > 400) lastHalf.delete(lastHalf.keys().next().value);
  const still = reducedMotion(), tt = still ? 0 : t, f = frame(map, x, y, half), seed = seedOf(ship), night = isNight(pos.lon, pos.lat), dark = night || darkMode();
  coat(g, map, fx, x, y, half, 1, t, seed, moving);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  if (fx.has('stelmo') && dark) stElmo(g, f, tt, seed);
  if (fx.has('flag')) blackFlag(g, f, tt + seed);
  if (fx.has('rings')) smokeRings(g, f, tt, seed, dark);
  if (fx.has('snow')) flakes(g, f, tt, seed, still);
  if (fx.has('glint') || fx.has('treasure')) twinkles(g, f, tt, seed);
  if (fx.has('gleam')) sparkles(g, f, tt, seed);
  if (fx.has('iceberg')) iceberg(map, g, f, ship, tt, seed);
  if (!still) {
    if (fx.has('notes')) notes(g, f, t, seed);
    if (fx.has('requiem')) notes(g, f, t, seed, ['rgba(30,44,66,0.8)', '#fbfaf0']); // Brook : des notes blanches comme un os
    if (fx.has('doves')) for (const n of [0, 1]) bird(g, f, t + n * 1.9, seed + n * 2.6, DOVE);
    if (fx.has('parrot')) bird(g, f, t, seed, PARROT);
    if (fx.has('balloon')) balloon(g, f, t, seed);
    if (fx.has('whale')) whale(map, g, f, t, seed, fx.has('whales'));
    if (fx.has('clone')) drawPuff(g, 0, 0, half.spr, -1, dark); // le nuage se prépare avant le premier double
    if (fx.has('clone')) for (const c of clones(map, f, ship, t)) cloneSmoke(map, g, f, half, c, dark);
    if (fx.has('fishing') && !(fx.has('whale') && whaleAt(t, seed, fx.has('whales')).el < WHALE.len + 0.5)) fishing(map, g, f, t, seed);
  }
  touch(map, g, fx, f, 'over', t, seed, { moving, dark });
  const guise = eggGuise(fx, ship, t);
  if (guise) drawPuff(g, f.cx, f.cy - f.beam * 0.4, { ...half.spr, len: Math.max(mapLength(ship.type), mapLength(guise.type)) * half.spr.u }, guiseAt(t, seed).puff, dark); // à la taille du plus grand des deux
  if (fx.has('dragon')) { const e = breathAt(map, ship, f, t); if (e >= 0 && !still) dragonBreath(g, f, e, seed, dark); }
  g.restore();
}

// Monoco : le modèle sous lequel son navire se déguise, ou null ; soon : son dessin se prépare (map.js, turned). L'image
// seulement : le navire garde tout le reste.
const MODELS = Object.keys(SHIP_TYPES);
export function eggGuise(fx, ship, t) {
  if (!fx?.has('disguise') || reducedMotion()) return null;
  const { n, on, soon } = guiseAt(t, seedOf(ship)), rest = MODELS.filter((m) => m !== ship.type);
  return soon ? { type: rest[Math.floor(hash(n * 5.7 + ship.id) * rest.length)], on } : null;
}

// ---------- Les doubles de Naruto ----------
// Où sont ses doubles à cette image ([{ dx, dy }] en pixels CSS, à ajouter à la position du navire). map.js redessine le
// navire là, avant lui (même cap, même allure, même sillage : de vrais doubles, jamais des coques pâlies).
export function eggClones(map, fx, ship, t, x, y) {
  const half = fx?.has('clone') && !reducedMotion() && lastHalf.get(ship.id);
  if (!half) return [];
  return clones(map, frame(map, x, y, half), ship, t).filter((c) => c.el >= CLONE.show && c.el <= CLONE.show + CLONE.len).map((c) => ({ dx: c.ox / map.dpr, dy: c.oy / map.dpr }));
}
// Les doubles du moment : el, secondes depuis son premier nuage ; (ox, oy), son décalage en pixels de l'écran. En escadre
// derrière le navire, deux par côté, là où il y a de l'eau libre.
function clones(map, f, ship, t) {
  const seed = seedOf(ship), at = t + seed * 7, el = at % CLONE.every;
  if (el > CLONE.show + CLONE.len + CLONE.puff + CLONE.apart * CLONE.most) return [];
  const { L, cx, cy, beam } = f, out = [], first = hash(Math.floor(at / CLONE.every) * 12.9898 + seed * 78.233) < 0.5 ? 1 : -1;
  for (let i = 0; i < CLONE.most; i++) {
    const side = i % 2 ? -first : first, rank = 1 + (i >> 1);
    // Sur l'eau : tant de demi-largeurs à côté, tant de longueurs en arrière, couchés comme elle par la caméra.
    const p = [-f.bow[1] + cy, f.bow[0] - cx].map((v) => v / (L / 2)), away = rank * 5.2 * beam, back = rank * L * 0.34;
    const ox = Math.round(p[0] * side * away - ((f.bow[0] - cx) / (L / 2)) * back), oy = Math.round(p[1] * side * away - ((f.bow[1] - cy) / (L / 2)) * back);
    if (clearSpot(map, f, cx + ox, cy + oy)) out.push({ el: el - out.length * CLONE.apart, ox, oy });
  }
  return out;
}
// La place d'un double (son centre) : toute sa coque en pleine eau, de l'étrave à la poupe et d'un bord à l'autre, et sur
// aucun nom de port ni sa pastille (map.labelBoxes, de l'image d'avant).
function clearSpot(map, f, X, Y) {
  const { u, stern, cx, cy, dpr, beam, U } = f, p = [-u[1], u[0]], L = Math.hypot(stern[0] - cx, stern[1] - cy) + 2 * U, W = beam + 2 * U, boxes = map.labelBoxes || [];
  for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 0, 1]) {
    const x = (X + u[0] * L * a + p[0] * W * b) / dpr, y = (Y + u[1] * L * a + p[1] * W * b) / dpr;
    if (!map.atSea(x, y) || boxes.some((o) => x > o.x1 - 4 && x < o.x2 + 4 && y > o.y1 - 4 && y < o.y2 + 4)) return false;
  }
  return true;
}
// Ses deux nuages : à l'apparition (il couvre le double qui surgit) et à la disparition, centré sur le moment où il s'efface.
function cloneSmoke(map, g, f, half, { el, ox, oy }, night) {
  const out = CLONE.show + CLONE.len - CLONE.puff * 0.35, a = el < CLONE.puff ? el / CLONE.puff : (el - out) / CLONE.puff;
  if (a < 0 || a >= 1) return;
  drawPuff(g, f.cx + ox, f.cy + oy - f.beam * 0.4, half.spr, a, night);
}

// ---------- Ce qui vole, tombe, flotte autour du navire ----------
// Pavillon noir à tête de mort, en haut du mât, flottant vers la poupe (Black Pearl, Going Merry, Thousand Sunny, Arcadia,
// capitaines Luffy, Albator, Jack Sparrow) : l'étoffe des zones de piraterie (ui/mapflag.js), en petit.
function blackFlag(g, f, t) {
  const w = Math.round(Math.max(15 * f.U, Math.min(26 * f.U, f.L * 0.24))), [x, y] = f.mast;
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (f.u[0] > 0.12) g.scale(-1, 1);
  drawPirateFlag(g, 0, 0, w, t, true);
  g.restore();
}

// Capitaine Elsa : de grands cristaux de neige à six branches qui tournoient autour du navire, avec leur ombre bleutée
// (choix du propriétaire, 2026-12-24 : plus gros). Deux poses : une branche debout, ou une branche couchée.
const crystals = new Map();
function crystal(r, pose) {
  const key = `${r}|${pose}`;
  if (!crystals.has(key)) {
    const m = r + 2, c = document.createElement('canvas'), g = c.getContext('2d'), dots = new Set();
    c.width = c.height = m * 2 + 2;
    // Un quart du dessin, puis ses reflets : un cristal net et symétrique.
    const ray = (x, y, a, l) => { for (let q = 0; q <= l; q += 0.4) { const X = Math.round(Math.abs(x + Math.cos(a) * q)), Y = Math.round(Math.abs(y + Math.sin(a) * q)); for (const i of [-X, X]) for (const j of [-Y, Y]) dots.add(`${pose ? j : i},${pose ? i : j}`); } };
    for (const a of [0, Math.PI / 3]) {
      ray(0, 0, a, r);
      for (const [at, l] of r > 6 ? [[0.45, 0.42], [0.75, 0.3]] : [[0.55, 0.45]]) for (const s of [-1, 1]) ray(Math.cos(a) * r * at, Math.sin(a) * r * at, a + (s * Math.PI) / 3, r * l);
    }
    for (const [d, color] of [[1, 'rgba(30,104,166,0.7)'], [0, '#ffffff']]) { g.fillStyle = color; for (const p of dots) { const [x, y] = p.split(',').map(Number); g.fillRect(m + x + d, m + y + d, 1, 1); } }
    crystals.set(key, c);
  }
  return crystals.get(key);
}
function flakes(g, f, t, seed, still) {
  const { cx, cy, hw, hh, U } = f, W = hw * 2 + 56 * U, H = hh * 2 + 54 * U, x0 = cx - W / 2, y0 = cy - hh - 32 * U, n = Math.round(9 + f.L / (13 * U));
  for (let i = 0; i < n; i++) {
    const near = i % 4 === 0 ? 2 : i % 2, ph = still ? (i * 0.29) % 1 : (t * (0.075 + 0.035 * near) + i * 0.0831 * 1.7 + seed) % 1;
    const X = x0 + (((i * 0.61803 + seed) % 1) + (still ? 0 : t * 0.015 * (1 + near))) % 1 * W + (still ? 0 : Math.sin(t * 1.2 + i * 1.9) * 4 * U), Y = y0 + ph * H;
    if (Math.hypot((X - cx) / (W / 2), (Y - cy) / (H / 2)) > 1) continue;
    const c = crystal(Math.round([4, 6, 9][near] * U), (i + (still ? 0 : Math.floor(t * 0.9 + i * 0.37))) % 2);
    g.globalAlpha = Math.min(1, 1.9 * Math.sin(ph * Math.PI));
    g.drawImage(c, Math.round(X - c.width / 2), Math.round(Y - c.height / 2));
  }
  g.globalAlpha = 1;
}

// Feux de Saint-Elme (Hollandais volant, la nuit ou en mode sombre) : des flammes bleutées au mât, à l'étrave et à la poupe.
function stElmo(g, f, t, seed) {
  const { U } = f;
  [[f.mast, 1], [[f.bow[0], f.bow[1] - 3 * U], 0.75], [[f.stern[0], f.stern[1] - 4 * U], 0.6]].forEach(([[x, y], s], i) => {
    const a = 0.65 + 0.35 * Math.sin(t * 9 + seed + i * 2.1) * Math.sin(t * 5.3 + i), h = (5 + 3 * a) * s * U, w = 1.7 * s * U, lean = Math.sin(t * 6 + i * 1.7) * 1.2 * U;
    glow(g, x, y - h * 0.4, 12 * s * U, '120,196,255', 0.75 * a);
    for (const [q, c] of [[1, 'rgba(120,190,255,0.9)'], [0.6, '#f2fbff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x - w * q, y); g.quadraticCurveTo(x - w * q, y - h * q * 0.5, x + lean * q, y - h * q); g.quadraticCurveTo(x + w * q, y - h * q * 0.5, x + w * q, y); g.arc(x, y, w * q, 0, Math.PI); g.fill(); }
  });
}

// L'or de l'Argo : des éclats qui s'allument sur le navire.
function twinkles(g, f, t, seed) {
  for (let i = 0; i < 5; i++) {
    const at = t * 0.55 + i * 0.37 + seed, n = Math.floor(at), ph = at - n, a = (hash(n * 7.1 + i * 3.3) - 0.5) * 0.86, b = (hash(n * 3.7 + i * 9.1) - 0.5) * 0.9;
    if (t && ph > 0.55) continue;
    const s = t ? Math.sin((ph / 0.55) * Math.PI) : 0.8;
    star(g, f.cx + (f.bow[0] - f.stern[0]) * a, f.cy + (f.bow[1] - f.stern[1]) * a + f.S * b * 0.5 - f.S * 0.2, (i % 2 ? 6 : 4.4) * f.U * s, '#ffc93c');
  }
}

// Capitaine Livaï : un navire si propre qu'il en brille. De petites étoiles à quatre branches effilées surgissent sur le
// dessus, une grande puis deux petites, comme dans les dessins animés japonais (demande du propriétaire, 2026-12-24).
const SHINE = { every: 1.7, life: 0.9, group: [[0, 0, 0, 7], [0.15, 8.5, -4.5, 4.6], [0.28, -7.5, -3, 3.6]] }; // [retard, x, y, rayon]
function sparkles(g, f, t, seed) {
  const { U } = f;
  for (const n of [0, 1]) {
    const at = t / SHINE.every + n * 0.5 + seed, turn = Math.floor(at), el = (at - turn) * SHINE.every;
    const a = ((hash(turn * 5.3 + n * 2.7) + n) / 2 - 0.5) * 0.8, x = f.cx + (f.bow[0] - f.stern[0]) * a, y = f.cy + (f.bow[1] - f.stern[1]) * a - f.beam - 5 * U;
    for (const [late, dx, dy, r] of SHINE.group) {
      const e = t ? (el - late) / SHINE.life : 0.3;
      if (e <= 0 || e >= 1) continue;
      const s = e < 0.16 ? (e / 0.16) * 1.25 : e < 0.28 ? 1.25 - ((e - 0.16) / 0.12) * 0.25 : e < 0.6 ? 1 : 1 - (e - 0.6) / 0.4; // elle jaillit, tient, se referme
      shine(g, Math.round(x + dx * U), Math.round(y + dy * U), r * U * s);
    }
  }
}
// Une étoile à quatre branches creusées, la verticale plus longue, cernée pour se voir sur la mer du jour.
function shine(g, x, y, r) {
  if (r < 1) return;
  const path = (k) => { const a = r * 1.25 * k, b = r * 0.95 * k, c = r * 0.1 * k; g.beginPath(); g.moveTo(x, y - a); g.quadraticCurveTo(x + c, y - c, x + b, y); g.quadraticCurveTo(x + c, y + c, x, y + a); g.quadraticCurveTo(x - c, y + c, x - b, y); g.quadraticCurveTo(x - c, y - c, x, y - a); };
  glow(g, x, y, r * 1.2, '255,250,214', 0.8);
  g.lineJoin = 'round'; path(1); g.lineWidth = Math.max(1.6, r * 0.22); g.strokeStyle = '#e3a92b'; g.stroke(); g.fillStyle = '#fff2a8'; g.fill();
  path(0.8); g.fillStyle = '#ffffff'; g.fill();
}

// Gandalf : des ronds de fumée qui montent de la cheminée, et la lumière blanche de son bâton à l'étrave.
function smokeRings(g, f, t, seed, night) {
  const { U, funnel: [x, y], u } = f, b = 0.8 + 0.2 * Math.sin(t * 1.7 + seed);
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.14 + i / 3 + seed) % 1, r = (3 + ph * 8.5) * U, X = x - u[0] * ph * 30 * U + Math.sin(ph * 7 + i) * 2 * U, Y = y - (4 + ph * 27) * U - u[1] * ph * 8 * U;
    for (const [w, c] of [[3.4, '64,78,98'], [2, '250,251,253']]) { g.strokeStyle = `rgba(${c},${(Math.sin(Math.min(1, ph * 6) * 1.57) * (1 - ph) ** 0.55).toFixed(2)})`; g.lineWidth = w * U * (1 - ph * 0.35); g.beginPath(); g.ellipse(X, Y, r, r * 0.55, 0.12 * Math.sin(i + t), 0, TAU); g.stroke(); }
  }
  const [bx, by] = [f.bow[0] - (f.bow[0] - f.cx) * 0.12, f.bow[1] - (f.bow[1] - f.cy) * 0.12 - 6 * U];
  glow(g, bx, by, (night ? 26 : 17) * U * b, '255,255,246', night ? 0.8 : 0.95);
  star(g, bx, by, 9 * U * b, '#ffe98a');
}

// Grand Taurus : sa chanson s'envole du navire, en notes dorées ([contour, couleur]).
function notes(g, f, t, seed, [rim, fill] = ['rgba(60,34,8,0.75)', '#ffc936']) {
  const { U } = f;
  for (let i = 0; i < 5; i++) {
    const ph = (t * 0.2 + i / 5 + seed) % 1, x = f.funnel[0] - f.u[0] * ph * 34 * U + Math.sin(t * 1.6 + i * 2) * 5 * U, y = f.funnel[1] - (5 + ph * 34) * U, two = i % 2, s = 1.5 * U, stem = 6.4 * s;
    for (const [c, w] of [[rim, 1.9], [fill, 0]]) {
      g.globalAlpha = Math.min(1, ph * 6) * (1 - ph) ** 0.6; g.fillStyle = g.strokeStyle = c; g.lineWidth = w ? 2.6 * U : 1.1 * U; g.lineJoin = 'round';
      for (const n of two ? [0, 1] : [0]) { g.beginPath(); g.ellipse(x + n * 5 * s, y - n * s * 0.8, 1.7 * s, 1.2 * s, -0.4, 0, TAU); g.fill(); if (w) g.stroke(); g.beginPath(); g.moveTo(x + (n * 5 + 1.5) * s, y - n * s * 0.8); g.lineTo(x + (n * 5 + 1.5) * s, y - stem - n * s * 0.8); g.stroke(); }
      g.lineWidth += U; g.beginPath(); g.moveTo(x + 1.5 * s, y - stem);
      if (two) g.lineTo(x + 6.5 * s, y - stem - 0.8 * s); else g.quadraticCurveTo(x + 4.4 * s, y - stem + 1.4 * s, x + 3.4 * s, y - stem + 3.4 * s);
      g.stroke();
    }
  }
  g.globalAlpha = 1;
}

// Un oiseau qui tourne autour du navire : le perroquet de Flint, les colombes de Noé.
const DOVE = { body: '#ffffff', wing: '#f1f6fa', tip: '#cfdbe6', edge: 'rgba(52,74,98,0.8)', s: 5.2, turn: 0.75 };
const PARROT = { body: '#2fae5a', wing: '#1f8fd0', tip: '#ffcb2e', edge: 'rgba(16,34,28,0.85)', s: 6, turn: 0.95, tail: '#ff7a3a' };
function bird(g, f, t, seed, B) {
  const { U, L } = f, a = t * B.turn + seed, rx = L * 0.42 + 14 * U, ry = rx * 0.42, x = f.cx + Math.cos(a) * rx, y = f.cy - f.S - 9 * U + Math.sin(a) * ry + Math.sin(t * 2.2 + seed) * 2.5 * U;
  const s = B.s * U * (1 + 0.14 * Math.sin(a)), way = Math.atan2(Math.cos(a) * ry, -Math.sin(a) * rx), glide = Math.sin(t * 0.8 + seed) > 0.45, flap = glide ? 0.35 : Math.sin(t * 15 + seed);
  g.save();
  glow(g, x + 3 * U, y + 15 * U, 5 * U, '12,34,52', 0.22); // son ombre sur l'eau
  g.translate(x, y); g.rotate(way);
  const wing = (m, c, c2) => { g.fillStyle = c; g.beginPath(); g.moveTo(s * 0.45, 0); g.quadraticCurveTo(s * 0.35, m * s * 0.9, -s * 0.35, m * s * 1.5); g.lineTo(-s * 0.75, m * s * 1.35); g.quadraticCurveTo(-s * 0.35, m * s * 0.5, -s * 0.4, 0); g.closePath(); g.stroke(); g.fill(); g.fillStyle = c2; g.beginPath(); g.moveTo(-s * 0.05, m * s * 1.1); g.lineTo(-s * 0.35, m * s * 1.5); g.lineTo(-s * 0.75, m * s * 1.35); g.lineTo(-s * 0.55, m * s * 0.95); g.fill(); };
  g.strokeStyle = B.edge; g.lineWidth = 1.3 * U; g.lineJoin = 'round';
  const up = 0.55 + 0.45 * Math.abs(flap); // l'aile vue d'en haut, plus courte quand elle monte ou descend
  g.fillStyle = B.tail || B.tip; g.beginPath(); g.moveTo(-s * 0.5, 0); g.lineTo(-s * (B.tail ? 2 : 1.25), -s * 0.32); g.lineTo(-s * (B.tail ? 2.1 : 1.3), s * 0.32); g.closePath(); g.stroke(); g.fill();
  wing(1.05 * up, B.wing, B.tip); wing(-1.05 * up, B.wing, B.tip);
  g.fillStyle = B.body; g.beginPath(); g.ellipse(0, 0, s * 0.95, s * 0.36, 0, 0, TAU); g.stroke(); g.fill();
  g.fillStyle = '#ffb02e'; g.beginPath(); g.moveTo(s * 0.9, -s * 0.16); g.lineTo(s * 1.32, 0); g.lineTo(s * 0.9, s * 0.16); g.fill();
  g.restore();
}

// Fogg : son ballon l'accompagne, tenu par un fil au navire.
function balloon(g, f, t, seed) {
  const { U } = f, r = Math.max(9 * U, f.L * 0.125), x = f.mast[0] - f.u[0] * r * 1.3 + Math.sin(t * 0.6 + seed) * 3 * U, y = f.mast[1] - r * 2.9 + Math.sin(t * 0.9 + seed) * 2 * U, C = ['#f6ead0', '#2f8f8c', '#f6ead0', '#e0a23a', '#f6ead0', '#2f8f8c', '#f6ead0'];
  g.save();
  glow(g, x + r * 0.9, f.cy + r * 2, r, '12,34,52', 0.26);
  g.strokeStyle = 'rgba(50,40,30,0.75)'; g.lineWidth = Math.max(1, 0.7 * U); g.beginPath(); g.moveTo(x, y + r * 1.75); g.quadraticCurveTo(x + r * 0.5, f.mast[1] - r * 0.3, ...f.mast); g.stroke();
  const skin = () => { g.beginPath(); g.arc(x, y, r, Math.PI * 0.86, Math.PI * 0.14); g.quadraticCurveTo(x + r * 0.55, y + r * 0.95, x + r * 0.2, y + r * 1.22); g.lineTo(x - r * 0.2, y + r * 1.22); g.quadraticCurveTo(x - r * 0.55, y + r * 0.95, x + Math.cos(Math.PI * 0.86) * r, y + Math.sin(Math.PI * 0.86) * r); g.closePath(); };
  skin(); g.lineWidth = 1.6 * U; g.strokeStyle = '#3a2a1c'; g.stroke(); g.save(); g.clip();
  C.forEach((c, i) => { const q = 1 - (2 * i) / C.length; g.fillStyle = c; g.beginPath(); g.ellipse(x, y + r * 0.1, Math.abs(q) * r * 1.02 || 1, r * 1.35, 0, q > 0 ? Math.PI / 2 : -Math.PI / 2, q > 0 ? Math.PI * 1.5 : Math.PI / 2); g.lineTo(x, y); g.fill(); });
  const s = g.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r * 1.3); s.addColorStop(0, 'rgba(255,255,255,0.5)'); s.addColorStop(0.5, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(40,24,10,0.42)');
  g.fillStyle = s; g.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.8); g.restore();
  g.lineWidth = Math.max(1, 0.7 * U); g.strokeStyle = '#3a2a1c'; g.beginPath(); for (const q of [-1, 1]) { g.moveTo(x + q * r * 0.18, y + r * 1.2); g.lineTo(x + q * r * 0.2, y + r * 1.5); } g.stroke();
  g.fillStyle = '#3a2a1c'; g.fillRect(x - r * 0.27, y + r * 1.42, r * 0.54, r * 0.4); g.fillStyle = '#b07a3e'; g.fillRect(x - r * 0.27 + U * 0.7, y + r * 1.42 + U * 0.7, r * 0.54 - U * 1.4, r * 0.4 - U * 1.4);
  g.restore();
}

// Titanic : un iceberg le suit, d'abord loin, un peu plus près chaque année après son baptême.
function iceberg(map, g, f, ship, t, seed) {
  const { U } = f, years = ship.icebergT == null || !map.state ? 0 : (map.state.t - ship.icebergT) / (365 * HOURS_PER_DAY), near = Math.min(1, years / ICEBERG.years), far = 2.6 - 1.5 * near;
  const p = [-f.u[1], f.u[0]], x = Math.round(f.cx - f.u[0] * f.L * far * 0.8 + p[0] * f.L * 0.42), y = Math.round(f.cy - f.u[1] * f.L * far * 0.8 + p[1] * f.L * 0.42 + Math.sin(t * 0.9 + seed) * U), s = Math.max(9 * U, f.L * 0.13);
  if (!map.atSea(x / f.dpr, y / f.dpr) || !map.atSea((x + s) / f.dpr, y / f.dpr) || !map.atSea((x - s) / f.dpr, y / f.dpr)) return;
  const poly = (c, ...q) => { g.fillStyle = c; g.beginPath(); q.forEach(([a, b]) => g.lineTo(x + a * s, y + b * s)); g.fill(); };
  g.fillStyle = 'rgba(70,170,200,0.4)'; g.beginPath(); g.ellipse(x + s * 0.1, y + s * 0.3, s * 1.45, s * 0.62, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.2 * U; g.beginPath(); g.ellipse(x, y + s * 0.12, s * (1.12 + 0.03 * Math.sin(t * 2)), s * 0.36, 0, 0, TAU); g.stroke();
  const edge = [[-1, 0.14], [-0.82, -0.32], [-0.55, -0.46], [-0.36, -0.98], [-0.1, -1.36], [0.16, -0.86], [0.36, -0.98], [0.62, -0.42], [0.9, -0.18], [1, 0.12], [0.4, 0.34], [-0.4, 0.36]];
  g.lineJoin = 'round'; g.lineWidth = 2 * U; g.strokeStyle = 'rgba(24,66,98,0.85)'; g.beginPath(); edge.forEach(([a, b]) => g.lineTo(x + a * s, y + b * s)); g.closePath(); g.stroke();
  poly('#e9f6fc', ...edge);
  poly('#ffffff', [-1, 0.14], [-0.82, -0.32], [-0.55, -0.46], [-0.36, -0.98], [-0.1, -1.36], [-0.14, -0.6], [-0.4, 0]);
  poly('#a5d4ea', [-0.1, -1.36], [0.16, -0.86], [0.1, -0.2], [0.34, 0.34], [-0.1, 0.35], [-0.14, -0.6]);
  poly('#79b9da', [0.36, -0.98], [0.62, -0.42], [0.9, -0.18], [1, 0.12], [0.4, 0.34], [0.5, -0.3]);
}

// ---------- La baleine blanche ----------
const whaleAt = (t, seed, often) => { const every = often ? WHALE.both : WHALE.every, at = t + seed * 5, n = Math.floor(at / every); return { n, el: at - n * every }; };
// Elle remonte à côté du navire, vue de profil comme lui l'est par la caméra : sa grosse tête carrée, son souffle, puis elle
// plonge en levant la queue. En pleine eau seulement. (x, y), en part de sa longueur : la tête à droite, la mer à y = 0.
const WHALE_BACK = [[0.5, 0.08], [0.505, -0.06], [0.47, -0.145], [0.36, -0.172], [0.2, -0.16], [0.06, -0.135], [-0.06, -0.135], [-0.12, -0.165], [-0.17, -0.112], [-0.21, -0.118], [-0.25, -0.072], [-0.3, -0.07], [-0.4, -0.012], [-0.46, 0.08]];
const WHALE_TAIL = [[-0.03, 0.02], [-0.022, -0.12], [-0.05, -0.19], [-0.13, -0.225], [-0.2, -0.29], [-0.1, -0.285], [0, -0.225], [0.1, -0.285], [0.2, -0.29], [0.13, -0.225], [0.05, -0.19], [0.022, -0.12], [0.03, 0.02]];
function whale(map, g, f, t, seed, often) {
  const { n, el } = whaleAt(t, seed, often), { U, L, u, dpr } = f;
  if (el > WHALE.len) return;
  const ease = (v) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); }, lw = Math.max(46 * U, L * 0.62), dir = u[0] < 0 ? -1 : 1, below = hash(n * 12.9898 + seed * 78.233) < 0.65;
  const side = below ? f.hh + lw * 0.24 : f.high + lw * 0.1, x = f.cx + dir * (el / WHALE.len - 0.55) * lw * 0.6, y = f.cy + (below ? side : -side);
  if (![-0.65, -0.3, 0, 0.3, 0.65].every((k) => map.atSea((x + lw * k) / dpr, y / dpr) && map.atSea((x + lw * k) / dpr, (y - lw * 0.2) / dpr))) return;
  const up = ease(el / 1) * ease((WHALE.len - 1.5 - el) / 0.8), tail = ease((el - 2.7) / 0.6) * ease((WHALE.len - el) / 0.7), P = (list, X, Y, k) => { g.beginPath(); for (const [a, b] of list) g.lineTo(X + a * dir * k, Y + b * k); g.closePath(); };
  g.save();
  g.lineJoin = 'round';
  g.fillStyle = `rgba(222,242,246,${0.42 * Math.max(up, tail * 0.8)})`; g.beginPath(); g.ellipse(x, y + lw * 0.02, lw * 0.56, lw * 0.085, 0, 0, TAU); g.fill(); // sa forme pâle sous l'eau
  const rise = (draw) => { g.save(); g.beginPath(); g.rect(x - lw, y - lw, lw * 2, lw + U); g.clip(); draw(); g.restore(); }; // rien ne se voit sous la mer
  if (up > 0.02) rise(() => {
    const Y = y + (1 - up) * lw * 0.2;
    P(WHALE_BACK, x, Y, lw); g.lineWidth = 2.2 * U; g.strokeStyle = '#3f6076'; g.stroke();
    const G = g.createLinearGradient(0, Y - lw * 0.17, 0, Y); G.addColorStop(0, '#ffffff'); G.addColorStop(0.5, '#eff5f6'); G.addColorStop(1, '#a9c3cf');
    g.fillStyle = G; g.fill();
    g.strokeStyle = 'rgba(84,118,138,0.75)'; g.lineWidth = U; // la gueule, l'œil, de vieilles cicatrices
    const line = (...q) => { g.beginPath(); for (const [a, b] of q) g.lineTo(x + a * dir * lw, Y + b * lw); g.stroke(); };
    line([0.49, -0.03], [0.34, -0.022], [0.26, -0.035]); line([0.4, -0.13], [0.33, -0.1]); line([0.36, -0.135], [0.3, -0.112]); line([0.08, -0.1], [0.0, -0.08]);
    g.fillStyle = '#1d2c38'; g.beginPath(); g.arc(x + 0.23 * dir * lw, Y - 0.05 * lw, 1.2 * U, 0, TAU); g.fill();
  });
  if (tail > 0.02) rise(() => {
    P(WHALE_TAIL, x - dir * lw * 0.26, y + (1 - tail) * lw * 0.32, lw * 1.1); g.lineWidth = 2.2 * U; g.strokeStyle = '#3f6076'; g.stroke(); g.fillStyle = '#f3f8f9'; g.fill();
  });
  // L'écume à la ligne d'eau, et le souffle au-dessus de la tête.
  const foam = (X, w, a) => { for (let i = 0; i < 9; i++) { const q = i / 8 - 0.5; g.fillStyle = `rgba(255,255,255,${(a * (0.65 + 0.35 * Math.sin(t * 5 + i * 2.3))).toFixed(2)})`; g.beginPath(); g.ellipse(X + q * w, y + U * (0.6 + Math.sin(i * 1.9 + t * 2)), w * 0.085, 1.5 * U, 0, 0, TAU); g.fill(); } };
  if (up > 0.05) foam(x, lw * 1.02, 0.95 * up);
  if (tail > 0.05) foam(x - dir * lw * 0.26, lw * 0.3, 0.95 * tail);
  if (el > 0.9 && el < 2.6) {
    const q = (el - 0.9) / 1.7, hx = x + dir * lw * 0.4, hy = y - lw * 0.16 * up;
    for (let i = 0; i < 40; i++) {
      const life = q * 1.8 - hash(i * 7.7) * 0.8, v = lw * (0.24 + 0.16 * hash(i * 3.1));
      if (life < 0 || life > 1) continue;
      g.fillStyle = `rgba(255,255,255,${(1 - life * 0.85).toFixed(2)})`; g.beginPath(); g.arc(hx + (hash(i * 5.3) - 0.35) * life * lw * 0.24 * dir, hy - v * (2.2 * life - 1.35 * life * life), (1.1 + 1.3 * life) * U, 0, TAU); g.fill();
    }
  }
  g.restore();
}

// ---------- La pêche de Gon ----------
function fishing(map, g, f, t, seed) {
  const { U, u, stern } = f, el = (t + seed * 3) % FISHING.every, [j0, j1] = FISHING.jump;
  if (el > FISHING.len) return;
  // De profil, toujours du côté qu'on regarde : derrière la coque, le bouchon semblerait flotter en l'air.
  const side = f.side ? u[0] / 2 : hash(Math.floor((t + seed * 3) / FISHING.every) * 5.1 + seed) < 0.5 ? -1 : 1, p = [-u[1] * side, u[0] * side], rod = [stern[0], stern[1] - 9 * U], reach = Math.max(26 * U, f.L * 0.4);
  const bx = stern[0] - u[0] * reach * 0.75 + p[0] * reach * 0.6, by = stern[1] - u[1] * reach * 0.75 + p[1] * reach * 0.6;
  if (!map.atSea(bx / f.dpr, by / f.dpr)) return;
  const cast = Math.min(1, el / FISHING.cast), home = Math.max(0, (el - j0) / (j1 - j0)), bob = el > FISHING.bite && el < j0 ? Math.sin(el * 26) * 1.8 * U : Math.sin(el * 3) * 0.7 * U;
  // Du bouchon au bord : le poisson ferré décrit un grand arc jusqu'au pont.
  const arc = (q) => [bx + (rod[0] - bx) * q, by + (rod[1] + 6 * U - by) * q - Math.sin(q * Math.PI) * reach * 0.62], fly = home > 0 && home < 1, tip = fly ? arc(home) : cast < 1 ? [rod[0] + (bx - rod[0]) * cast, rod[1] + (by - rod[1]) * cast - Math.sin(cast * Math.PI) * 14 * U] : [bx, by + bob];
  if (home < 1) {
    g.lineWidth = Math.max(1, 0.8 * U); g.strokeStyle = darkMode() ? 'rgba(236,240,246,0.85)' : 'rgba(34,40,50,0.8)'; g.beginPath(); g.moveTo(...rod); g.quadraticCurveTo((rod[0] + tip[0]) / 2, (rod[1] + tip[1]) / 2 + (fly || el > FISHING.bite ? 0 : 5 * U), ...tip); g.stroke();
    g.lineWidth = 1.5 * U; g.strokeStyle = '#6a4322'; g.beginPath(); g.moveTo(stern[0], stern[1] - 2 * U); g.lineTo(...rod); g.stroke();
  }
  const splash = (X, Y, q) => { if (q < 0 || q > 1) return; g.strokeStyle = `rgba(255,255,255,${0.9 * (1 - q)})`; g.lineWidth = 1.2 * U; g.beginPath(); g.ellipse(X, Y, (3 + 10 * q) * U, (1.5 + 5 * q) * U, 0, 0, TAU); g.stroke(); for (let i = 0; i < 7; i++) { const a = -0.3 - i * 0.42; g.fillStyle = `rgba(255,255,255,${0.95 * (1 - q)})`; g.beginPath(); g.arc(X + Math.cos(a) * 12 * q * U, Y + Math.sin(a) * 13 * q * U + 9 * q * q * U, 1.1 * U, 0, TAU); g.fill(); } };
  if (cast === 1 && !home) { // le bouchon, blanc et ambre
    splash(bx, by, (el - FISHING.cast) / 0.5); if (el > FISHING.bite) splash(bx, by, ((el - FISHING.bite) * 2.2) % 1);
    for (const [r, c] of [[3, '#26303a'], [2.2, '#ffffff']]) { g.fillStyle = c; g.beginPath(); g.arc(bx, by + bob, r * U, 0, TAU); g.fill(); }
    g.fillStyle = '#f0b93a'; g.beginPath(); g.arc(bx, by + bob, 2.2 * U, Math.PI, TAU); g.fill();
  }
  splash(bx, by, (el - j0) / 0.7);
  if (!fly) return;
  const [x, y] = arc(home), [x2, y2] = arc(Math.min(1, home + 0.03)), s = 7.5 * U, wag = Math.sin(el * 30) * 0.35;
  for (let i = 1; i < 5; i++) { const [dx, dy] = arc(Math.max(0, home - i * 0.05)); g.fillStyle = `rgba(214,240,250,${0.8 - i * 0.17})`; g.beginPath(); g.arc(dx, dy + i * 2 * U, 1.1 * U, 0, TAU); g.fill(); }
  g.save(); g.translate(x, y); g.rotate(Math.atan2(y2 - y, x2 - x)); if (x2 < x) g.scale(1, -1);
  g.lineJoin = 'round'; g.lineWidth = 1.6 * U; g.strokeStyle = '#17324a';
  const shape = () => { g.beginPath(); g.moveTo(s, 0); g.quadraticCurveTo(s * 0.35, -s * 0.62, -s * 0.55, -s * 0.12); g.lineTo(-s * 1.15, -s * (0.45 + wag)); g.lineTo(-s * 0.95, 0); g.lineTo(-s * 1.15, s * (0.45 - wag)); g.lineTo(-s * 0.55, s * 0.12); g.quadraticCurveTo(s * 0.35, s * 0.62, s, 0); g.closePath(); };
  shape(); g.stroke(); g.fillStyle = '#3f86bd'; g.fill(); g.clip(); g.fillStyle = '#eaf4f8'; g.fillRect(-s * 1.2, s * 0.04, s * 2.4, s); g.fillStyle = '#ffc93c'; g.fillRect(-s * 0.5, -s * 0.04, s * 1.1, s * 0.1);
  g.fillStyle = '#101820'; g.beginPath(); g.arc(s * 0.6, -s * 0.1, s * 0.09, 0, TAU); g.fill();
  g.restore();
}

// ---------- Le souffle de dragon de Tatiana ----------
// Sur un voyage compté (`breathEvery`, comme ses départs : le premier après le baptême, puis un sur N), le temps écoulé
// dans son souffle (s), ou -1. Le souffle part `wait` s après que le navire paraît en mer ; s'il était hors de l'écran, il
// attend qu'on le revoie. Sa voix (`breathFile`) part avec les flammes, une fois, même animations coupées (le temps animé,
// lui, s'arrête avec la pause : la voix et les flammes restent ensemble).
const breaths = new Map();
let breathVoice = null;
export function onBreath(fn) { breathVoice = fn; } // main.js : la voix de l'œuf, par app.audio
// Un point du souffle : a devant l'étrave, b sur le côté (en U) ; la pointe monte un peu, comme un souffle.
function breathPoint({ U, u, bow }, a, b) { return [bow[0] + (u[0] * a - u[1] * b) * U, bow[1] + (u[1] * a + u[0] * b) * U - (a / DRAGON.reach) ** 2 * 6 * U]; }
// Eau libre devant l'étrave, sur toute la gerbe, ses bords, son halo et le filet de fumée : sinon le souffle attend.
function clearAhead(map, f) {
  const D = DRAGON, R = D.reach * 0.6, pts = [[D.reach / 2 + R, 0], [D.reach / 2, R * 0.7], [D.reach / 2, -R * 0.7]];
  for (let a = 0; a <= D.reach + 3; a += 5) { const w = (D.width / 2) * (a / D.reach) ** 0.7 + 4; pts.push([a, 0], [a, w], [a, -w]); }
  return map.atSea(f.bow[0] / f.dpr, (f.bow[1] - 16 * f.U) / f.dpr) && pts.every(([a, b]) => { const [X, Y] = breathPoint(f, a, b); return map.atSea(X / f.dpr, Y / f.dpr); });
}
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
// La gerbe : des bouffées de feu qui sortent de l'étrave, grossissent et montent en refroidissant (cœur jaune pâle, puis
// orange, puis rouge sombre), toujours devant l'étrave, jamais sur la coque ni sur la terre (clearAhead). À la fin, la flamme
// rentre dans l'étrave et un filet de fumée pâle s'en échappe.
function dragonBreath(g, f, e, seed, night) {
  const D = DRAGON, { U } = f, end = Math.max(0, (e - (D.len - D.fade)) / D.fade), long = Math.min(1, e / D.grow) * (1 - end), n = 74, puffs = [];
  const [mx, my] = breathPoint(f, (D.reach * long) / 2, 0);
  glow(g, mx, my, (10 + D.reach * 0.75 * long) * U, '255,160,54', (night ? 0.55 : 0.24) * (1 - end * 0.5));
  for (let i = 0; i < n; i++) {
    const at = e * 2.6 + i / n + seed, life = at % 1, h = hash(Math.floor(at) * 17.3 + i * 5.7), q = life ** 0.8, w = (D.width / 2) * q ** 0.75;
    if (life > long) continue;
    const [x, y] = breathPoint(f, 1 + q * D.reach, (h * 2 - 1) * w * 0.72 + Math.sin(e * 21 + q * 9) * 1.6 * q);
    puffs.push([x, y, (1.6 + 6.4 * q * (1 - 0.45 * q) * (0.6 + 0.6 * hash(i * 3.3))) * U, q + Math.abs(h * 2 - 1) * 0.25]);
  }
  // Du bord vers le cœur : chaque passe est plus petite et plus chaude.
  for (let p = 4; p >= 0; p--) {
    g.fillStyle = `rgba(${FIRE[p]},${p === 4 ? 0.7 : 0.95})`;
    g.beginPath();
    for (const [x, y, r, cool] of puffs) { const R = r * (0.52 + 0.13 * p) * (p < 4 ? Math.max(0, 1.25 - cool * (1.35 - p * 0.24)) : 1); if (R > 0.4) { g.moveTo(x + R, y); g.arc(x, y, R, 0, TAU); } }
    g.fill();
  }
  for (let i = 0; i < 12; i++) { // des braises qui s'échappent
    const life = (e * 1.7 + hash(i * 9.7)) % 1, [x, y] = breathPoint(f, D.reach * long * (0.35 + 0.8 * life), (hash(i * 2.9) * 2 - 1) * D.width * 0.8 * life);
    if (long > 0.3) { g.fillStyle = `rgba(${FIRE[i % 2 + 1]},${(1 - life).toFixed(2)})`; g.fillRect(x, y - life * 7 * U, 1.5 * U, 1.5 * U); }
  }
  if (end > 0) for (let i = 0; i < 6; i++) { const q = Math.min(1, end * 1.1 + i * 0.09); g.fillStyle = `rgba(214,218,226,${(0.6 * (1 - q)).toFixed(2)})`; g.beginPath(); g.arc(f.bow[0] + Math.sin(e * 6 + i) * 2 * U, f.bow[1] - (3 + q * 17) * U, (1.4 + 2.6 * q) * U, 0, TAU); g.fill(); }
}
