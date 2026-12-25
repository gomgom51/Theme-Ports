// Navires de la carte (choix du propriétaire, 2026-12-04 : « les deux, au choix du joueur ») : ☰ → Affichage → Navires sur la
// carte : de profil (vers l'est ou l'ouest seulement), trois quarts ou du dessus (tournés vers leur cap).
// Chaque navire est un vrai volume dans sa propre livrée (ui/shipmesh.js), rendu point par point pour son cap ; sa compagnie
// se lit à sa cheminée et à la lumière sous sa coque, et son allure à son sillage (choix du propriétaire, 2026-12-23 :
// des navires plus vrais, moins de couleur du joueur, « lights under it », un sillage qui dit la vitesse). Peinture :
// ui/shiprender.js, dans un travailleur de fond (ui/mapship-worker.js) ; ici, les commandes, les dessins gardés et leur pose.
// À vide : le navire monte sur l'eau et montre son ventre rouge, cales ouvertes, sans conteneurs.
// Allure (paceOf, mapships.js) : un court sillon pâle en vitesse économique ; écume et V en service ; longue traînée et
// vague d'étrave à plein régime ; la fumée noire dit un vieux navire ou un navire usé (sootOf).
import { mapLength } from './shipmesh.js';
import { paintJob } from './shipjobs.js';
import { EGG_FINE } from './eggpaint.js';
import { shipStyle } from './pixelship.js';
import { mapSize, chunkPx, smokePlan } from './mapships.js';
import { darkMode } from './darkmode.js';
import { KEYS, read, write } from './storage.js';
import { reducedMotion } from './motion.js';

export const MAP_SHIP_VIEWS = [['side', 'De profil'], ['three', 'Trois quarts'], ['top', 'Du dessus']];
// Angle de la caméra au-dessus de l'horizon (radians) de chaque vue, et nombre de caps dessinés.
const PITCH = { side: (14 * Math.PI) / 180, three: (30 * Math.PI) / 180, top: (52 * Math.PI) / 180 }, HEADINGS = 16, STEP = (Math.PI * 2) / HEADINGS;
// Vue par défaut : du dessus (choix du propriétaire, 2026-12-07, à la place du profil choisi le 2026-12-04). Un choix
// déjà fait dans le menu ☰ reste le sien : seuls les joueurs qui n'ont jamais choisi changent de vue.
const DEFAULT_VIEW = 'top';
const SIDE_WAKE = 0.34; // le sillage de profil, un peu moins couché que le navire : sinon il ne resterait qu'un trait

let view = null;
export function mapShipView() {
  if (view == null) { const v = read(KEYS.mapShipView); view = MAP_SHIP_VIEWS.some(([id]) => id === v) ? v : DEFAULT_VIEW; }
  return view;
}
export function setMapShipView(v) {
  view = MAP_SHIP_VIEWS.some(([id]) => id === v) ? v : DEFAULT_VIEW;
  write(KEYS.mapShipView, view);
}

// Direction de l'étrave à l'écran ([x, y], y vers le bas, non normée) pour le cap theta dans la vue v : le cap dessiné le plus
// proche, écrasé en hauteur par l'angle de la caméra (touches de ui/mapeggs.js). De profil, y vaut exactement 0.
export function headingDir(theta, v = mapShipView()) {
  const a = nearest(theta);
  return v === 'side' ? [Math.sign(Math.sin(a)), 0] : [Math.sin(a), -Math.cos(a) * Math.sin(PITCH[v] || PITCH.top)];
}

// Cap à l'écran (0 = haut, sens horaire) d'un cap vrai à la latitude lat : la carte étire les longitudes (1/cos lat).
export function screenHeading(heading, lat) {
  return Math.atan2(Math.sin(heading) / Math.max(0.2, Math.cos((lat * Math.PI) / 180)), Math.cos(heading));
}

// Le cap à dessiner pour ce navire. De profil, il ne regarde que l'est ou l'ouest ; vers le nord ou le sud, il garde le sens
// d'avant, pour ne pas se retourner sans cesse.
const facing = new Map();
export function drawnHeading(id, theta) {
  if (mapShipView() !== 'side') return theta;
  const s = Math.sin(theta);
  if (!facing.has(id) || Math.abs(s) > 0.25) facing.set(id, s < 0 ? -Math.PI / 2 : Math.PI / 2);
  return facing.get(id);
}

// Le cap dessiné le plus proche d'un cap à l'écran.
const nearest = (theta) => (((Math.round(theta / STEP) % HEADINGS) + HEADINGS) % HEADINGS) * STEP;

// ---------- Dessins gardés ----------
// kept : clé → { parts : canevas, …repères, px, at : dernière image où il a servi }. Au-delà de KEEP.points, les plus anciens
// partent, jamais ceux des KEEP.fresh dernières millisecondes (un écran plein de navires garde tous les siens).
const KEEP = { points: 28e6, fresh: 2000 };
const kept = new Map(), asked = new Map();
let points = 0;
function keep(key, out) {
  const parts = out.parts.map(({ data, w, h, ...rest }) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = data.length / 4 / w;
    c.getContext('2d').putImageData(new ImageData(data, w, c.height), 0, 0);
    return { c, w, h, ...rest };
  });
  const px = parts.reduce((n, p) => n + p.c.width * p.c.height, 0), now = performance.now();
  kept.set(key, { ...out, parts, px, at: now });
  points += px;
  if (points > KEEP.points) for (const [k, e] of [...kept].sort((a, b) => a[1].at - b[1].at)) {
    if (points <= KEEP.points || now - e.at < KEEP.fresh) break;
    kept.delete(k); points -= e.px;
  }
}

// Deux travailleurs, une commande à la fois chacun : l'un pour les navires, qui passent avant les sillages, l'autre pour les
// effets des œufs de Pâques (rang EGG), plus longs à peindre : ils ne font jamais attendre un navire. Une commande qui n'est
// plus à l'écran est oubliée. Sans travailleur (navigateur ancien, erreur), la page peint elle-même, une commande par image.
const EGG = 3;
const desks = [{ worker: null, busy: null }, { worker: null, busy: null }], deskOf = (rank) => desks[+(rank >= EGG)];
const failed = new Set();
function hire(desk) {
  if (desk.worker !== null) return desk.worker;
  const fire = () => { if (desk.worker) desk.worker.terminate(); desk.worker = false; desk.busy = null; };
  try {
    desk.worker = new Worker(new URL('./mapship-worker.js', import.meta.url), { type: 'module' });
    desk.worker.onmessage = ({ data }) => {
      desk.busy = null;
      if (data.out) { asked.delete(data.id); keep(data.id, data.out); } else fire();
      next(desk);
    };
    desk.worker.onerror = fire;
  } catch { desk.worker = false; }
  return desk.worker;
}
function next(desk) {
  if (desk.busy || !asked.size) return;
  const now = performance.now();
  let first = null;
  for (const [id, j] of asked) {
    if (deskOf(j.rank) !== desk) continue;
    if (now - j.at > 1000) { asked.delete(id); continue; }
    if (!first || j.rank < first[1].rank) first = [id, j];
  }
  if (!first) return;
  const [id, { job }] = first;
  if (hire(desk)) { desk.busy = id; desk.worker.postMessage({ id, job }); return; }
  asked.delete(id);
  try { keep(id, paintJob(job)); } catch (e) { failed.add(id); console.error(e); } // il garde sa coque simple, la carte continue
}
// Un dessin gardé, ou null : il est alors commandé.
function want(key, rank, job) {
  const now = performance.now(), e = kept.get(key);
  if (e) { e.at = now; return e; }
  if (failed.has(key)) return null;
  const j = asked.get(key);
  if (j) j.at = now; else asked.set(key, { job: job(), rank, at: now });
  next(deskOf(rank));
  return null;
}

const last = new Map(); // navire sans son zoom → sa dernière clé peinte

/**
 * Un navire de la carte pour ce cap, ce zoom et cet écran : tout ce qu'il faut pour le poser (drawHeadingWake,
 * drawHeadingShip). key : artKey ; zoom : shipZoom. Les points gardent leur taille (un pixel de l'écran, ou un bloc en gros
 * pixels) : quand on zoome, le navire grandit et gagne des détails. skin : la peinture d'un œuf de Pâques (ui/mapeggs.js).
 */
export function headingSprite({ key, color, laden, own, theta, view: v = mapShipView(), dpr, zoom, skin = null }) {
  const fine = shipStyle() === 'fine', size = mapSize().ship, night = darkMode(), th = nearest(theta), pitch = PITCH[v] || PITCH.top;
  const k = fine ? Math.max(1, Math.floor(dpr)) : Math.max(1, Math.round(dpr * chunkPx(size))); // pixels d'écran par point
  const u = ((size / 2) * dpr * zoom) / k, len = mapLength(key) * u; // points par point de base (vue du monde, 2560 × 1440)
  const id = `${key}|${color}|${+laden}|${+own}|${+night}|${v}|${fine ? 1 : 0}|${th.toFixed(2)}|${skin || ''}`, full = id + len.toFixed(1);
  const job = (n = 1) => ({ side: v === 'side', key, color, laden, own, night, theta: th, pitch, len: len / n, ss: len / n > 300 ? 2 : len / n > 150 ? 3 : 4, ink: !fine, u: Math.max(0.6, u / n), skin });
  const art = want(full, own ? 0 : 1, () => ({ kind: 'ship', ...job() }));
  // Pas encore peint : le même navire à un autre zoom, étiré, le temps que le bon arrive.
  if (art) last.set(id, full);
  const old = art ? null : kept.get(last.get(id));
  return { side: v === 'side', id, job, art: art || old, scale: art || !old ? 1 : len / old.len, k, len, u, th, pitch, night, unit: Math.max(1, Math.round(dpr * (fine ? 1 : chunkPx(size)) * zoom)), beam: len * 0.09 };
}

// Le dernier dessin gardé d'une même chose (le navire a tourné, la carte a zoomé), le temps que le bon arrive.
function wantOr(name, key, rank, job) {
  const e = want(key, rank, job);
  if (e) { last.set(name, key); return e; }
  return kept.get(last.get(name)) || null;
}

/** Le manteau d'un œuf de Pâques (ui/eggpaint.js) autour du navire : part 0, derrière lui ; part 1, devant lui. */
export function drawCoat(g, dpr, x, y, spr, egg, part, { pace = 'service', t = 0, seed = 0, alpha = 1, tint = null } = {}) {
  const half = Math.max(1, Math.ceil(spr.len / EGG_FINE));
  const e = want(`coat|${egg}|${tint}|${pace === 'full'}|${spr.id}${spr.len.toFixed(1)}`, EGG, () => ({ kind: 'coat', egg, tint, pace, ship: spr.job(half) }));
  if (!e || alpha <= 0) return;
  const p = e.parts[part], z = spr.k * half;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false; g.globalAlpha *= alpha;
  g.drawImage(p.c, 0, shot(p, (reducedMotion() ? 0 : t) * e.fps + seed * 2), p.w, p.h, Math.round(x * dpr) - Math.round(e.center[0] * z), Math.round(y * dpr) - Math.round(e.center[1] * z), p.w * z, p.h * z);
  g.restore();
}
/** Un nuage de fumée (les doubles d'un capitaine) à l'instant a (0 à 1), son milieu à (X, Y), en pixels de l'écran ; a < 0 : le préparer. */
export function drawPuff(g, X, Y, spr, a, night) {
  const half = Math.max(1, Math.ceil(spr.len / EGG_FINE)), len = Math.round(spr.len / half), z = spr.k * half;
  const e = want(`puff|${len}|${+night}`, EGG, () => ({ kind: 'puff', len, u: Math.max(0.6, spr.u / half), night }));
  if (!e || a < 0) return;
  const [p] = e.parts;
  g.drawImage(p.c, 0, shot(p, Math.min(0.999, a) * p.frames), p.w, p.h, Math.round(X - (p.w * z) / 2), Math.round(Y - (p.h * z) / 2), p.w * z, p.h * z);
}

// Une image d'un dessin animé (les images sont les unes sous les autres).
const shot = (p, t) => (Math.floor(t) % p.frames) * p.h;

/**
 * Le sillage d'un navire en marche, sous tous les navires. run : longueur d'eau libre derrière son milieu (pixels CSS), pour
 * qu'il ne passe jamais sur une côte. egg, color : la traîne d'un œuf de Pâques à sa place (ui/eggpaint.js) ; bend : son écart
 * de l'axe, en longueurs de navire, à tant de longueurs derrière son milieu (il zigzague). Un seul dessin par modèle, allure
 * et zoom, tourné ici sans lissage : des points nets.
 */
export function drawHeadingWake(g, dpr, x, y, spr, { pace, t = 0, seed = 0, run = Infinity, egg = null, color = null, bend = null }) {
  if (!spr.art) return;
  const half = Math.max(1, Math.ceil(spr.len / (egg ? EGG_FINE : 330))), len = Math.round(spr.len / half), hb = Math.max(2, Math.round(spr.art.beam * spr.scale) / half), k = spr.k * half, u = Math.max(0.6, spr.u / half);
  const flat = spr.side ? SIDE_WAKE : 1; // de profil, il est déjà peint couché
  const w = egg ? wantOr(`trail|${egg}|${color}|${seed}|${flat}`, `trail|${egg}|${color}|${len}|${hb}|${pace}|${+spr.night}|${u.toFixed(2)}|${flat}`, EGG, () => ({ kind: 'trail', egg, color, len, hb, pace, night: spr.night, u, flat }))
    : want(`wake|${len}|${hb}|${pace}|${+spr.night}|${u.toFixed(2)}|${flat}`, 2, () => ({ kind: 'wake', len, hb, pace, night: spr.night, u, flat, loops: len > 150 ? 2 : 3 }));
  if (!w) return;
  const [p] = w.parts, wide = Math.min(p.w, Math.round((run * dpr) / k - w.a0));
  if (wide < 2) return;
  const bx = -Math.sin(spr.th), by = Math.cos(spr.th), sp = spr.side ? 1 : Math.sin(spr.pitch), T = reducedMotion() ? seed : t;
  g.save();
  g.imageSmoothingEnabled = false;
  g.setTransform(k * bx, k * by * sp, -k * by, k * bx * sp, Math.round(x * dpr), Math.round(y * dpr)); // l'axe du sillage, puis son travers, couchés sur l'eau
  const y0 = shot(p, T * w.fps + seed), cut = bend ? Math.max(2, Math.round(len / 40)) : wide; // zigzag : par tranches, chacune à son écart
  for (let i = 0; i < wide; i += cut) { const n = Math.min(cut + (bend ? 1 : 0), wide - i); g.drawImage(p.c, i, y0, n, p.h, w.a0 + i, -w.wd + (bend ? bend((w.a0 + i) / len) * len * flat : 0), n, p.h); }
  g.restore();
}

// Un navire qui bouge autrement qu'en flottant (ui/eggtouches.js, pose), en longueurs de navire : lift, hors de l'eau ; aside,
// décalé vers le bord que regarde le joueur ; stretch, étiré depuis la poupe ; parts, démonté en tranches { from, to (de -1, la
// poupe, à 1, l'étrave), along, up } ; melt (0 à 1), il fond vers sa ligne de flottaison. Rend ce qu'il faut pour le dessiner : flat, le plan de l'eau ; sea, la force de sa lumière
// dessus ; draw(g, hull) ; move(p), où est passé ce point du navire.
function posed({ lift = 0, aside = 0, stretch = 1, parts = null, melt = 0 }, spr, X, Y) {
  const L = spr.len * spr.k, sp = Math.sin(spr.pitch), cp = Math.cos(spr.pitch), a = [Math.sin(spr.th), -Math.cos(spr.th) * sp], q = [Math.cos(spr.th), Math.sin(spr.th) * sp], m = q[1] >= 0 ? 1 : -1;
  const ox = Math.round(m * aside * L * q[0]), oy = Math.round(m * aside * L * q[1]), up = Math.round(lift * L * cp), D = a[0] * q[1] - a[1] * q[0], sx = X - (a[0] * L) / 2, sy = Y - (a[1] * L) / 2, e = stretch - 1;
  const A = 1 + (e * a[0] * q[1]) / D, B = (e * a[1] * q[1]) / D, C = (-e * a[0] * q[0]) / D, E = 1 - (e * a[1] * q[0]) / D; // étirer selon a, sans toucher à q
  const M = [A, B, C, E, sx - A * sx - C * sy + ox, sy - B * sx - E * sy + oy], to = ([x, y]) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5] - up];
  const along = ([x, y]) => ((x - X) * q[1] - (y - Y) * q[0]) / D / (L / 2), slip = (p) => [Math.round(p.along * L * a[0]), Math.round(p.along * L * a[1] - p.up * L * cp)];
  return {
    flat: M, sea: Math.max(0.15, 1 - lift * 2.4) * (parts ? 0.45 : 1) * (1 - melt),
    move: (p) => { const s = parts && (parts.find((n) => along(p) < n.to) || parts.at(-1)), d = s ? slip(s) : [0, 0], w = to(p); return [w[0] + d[0], Y + (w[1] + d[1] - Y) * (1 - 0.92 * melt)]; },
    draw(g, hull) {
      if (melt) { // bande par bande : chacune ondule et s'affaisse vers la ligne de flottaison
        const h = Math.max(2, Math.round(L / 34)), s = 1 - 0.92 * melt;
        for (let y = -Math.ceil(L / h); y < L / h; y++) { g.save(); g.setTransform(1, 0, 0, s, Math.sin(y * 0.55 + melt * 8) * melt * L * 0.05, Y - Y * s); g.beginPath(); g.rect(X - 2 * L, Y + y * h, 4 * L, h + 1 / s); g.clip(); hull(); g.restore(); }
        return;
      }
      for (const p of parts || [null]) {
        g.save();
        const d = p ? slip(p) : [0, 0];
        g.setTransform(M[0], M[1], M[2], M[3], M[4] + d[0], M[5] - up + d[1]);
        if (p) { // la tranche : entre deux coupes en travers du navire
          const far = (v, w) => [X + (a[0] * v * L) / 2 + q[0] * w * L, Y + (a[1] * v * L) / 2 + q[1] * w * L], v0 = p.from <= -1 ? -3 : p.from, v1 = p.to >= 1 ? 3 : p.to;
          g.beginPath(); for (const c of [far(v0, -4), far(v1, -4), far(v1, 4), far(v0, 4)]) g.lineTo(...c); g.clip();
        }
        hull();
        g.restore();
      }
    },
  };
}

/**
 * Pose un navire orienté, sa ligne de flottaison centrée sur (x, y) : sa lumière sur l'eau, le navire, sa fumée.
 * opts : moving, speed (nœuds), pace (paceOf), soot (sootOf), t (s), seed, smoke (de près), smokeless (sans fumée), bare (le navire seul),
 * alpha (opacité du navire et de sa lumière ; sa fumée pâlit encore plus), pose (posed, plus bas : un œuf de Pâques le fait
 * bondir, s'étirer ou se démonter).
 * Renvoie le demi-encombrement en pixels CSS : { hw, hh, r, k, beam, top, mid, spr, mast, funnel } (k : pixels d'écran par point de base ; beam :
 * demi-largeur de la coque sur l'eau ; top, mid : haut et milieu du navire, où pointe le fanion du navire choisi ;
 * mast, funnel : son plus haut point et sa cheminée, depuis (x, y)).
 */
export function drawHeadingShip(g, dpr, x, y, spr, { moving = false, speed = 0, pace = 'service', soot = 0, t = 0, seed = 0, smoke = false, smokeless = false, bare = false, alpha = 1, pose = null } = {}) {
  const { art, k, th, pitch, unit } = spr, L = spr.len * k, sf = Math.abs(Math.sin(th)), cf = Math.abs(Math.cos(th)), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const X = Math.round(x * dpr), Y = Math.round(y * dpr), still = reducedMotion(), tt = still ? seed : t;
  const beam = (art ? art.beam * spr.scale : spr.beam) * k, box = (hw, hh, top, mid) => ({ hw, hh, r: Math.max(hw, hh), k: unit, beam: beam / dpr, top, mid, spr });
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  if (!art) { // pas encore peint : une coque simple, un instant
    g.lineCap = 'round'; g.lineWidth = beam * 1.6; g.strokeStyle = '#2b3136';
    const ax = Math.sin(th) * L * 0.4, ay = -Math.cos(th) * L * 0.4 * sp;
    g.beginPath(); g.moveTo(X - ax, Y - ay); g.lineTo(X + ax, Y + ay); g.stroke();
    g.restore();
    const hw = (L / 2) * sf + beam * cf, hh = ((L / 2) * cf + beam * sf) * sp;
    return box(hw / dpr, hh / dpr, (Y - hh) / dpr, X / dpr);
  }
  const P = pose && posed(pose, spr, X, Y);
  const z = k * spr.scale, [ship, neon] = art.parts, bob = moving && !still ? Math.round(Math.sin(tt * 2.4 + seed) * 0.6) * unit : 0;
  const full = g.globalAlpha;
  g.globalAlpha = full * alpha * (P ? P.sea : 1);
  if (P) g.setTransform(...P.flat);
  if (!bare) g.drawImage(neon.c, 0, shot(neon, tt * 4 + seed), neon.w, neon.h, X + Math.round(neon.dx * z), Y + Math.round(neon.dy * z), Math.round(neon.w * z), Math.round(neon.h * z));
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = full * alpha;
  const dx = X - Math.round(art.center[0] * z), dy = Y - Math.round(art.center[1] * z) + bob;
  const hull = () => g.drawImage(ship.c, dx, dy, Math.round(ship.w * z), Math.round(ship.h * z));
  if (P) P.draw(g, hull); else hull();
  g.globalAlpha = full * alpha ** 3;
  const at = (p) => { const q = [dx + p[0] * z, dy + p[1] * z]; return P ? P.move(q) : q; };
  // Fumée (smokePlan) : noire pour un vieux navire ou un navire usé, grise à plein régime, rien en allure économique.
  const fume = moving && speed > 0 && art.funnel && !smokeless && smokePlan(pace, soot, smoke);
  if (fume) {
    const [fx, fy] = at(art.funnel), S = spr.u * 2 * k, { n, rgb, a, big, reach } = fume, bx = -Math.sin(th), by = Math.cos(th) * sp; // S : un pixel du dessin à 1920 × 1080
    for (let i = 0; i < n; i++) {
      const ph = (tt * (pace === 'full' ? 0.9 : 0.7) + i / n + seed) % 1, q = k * Math.max(1, Math.round((1 + ph * 1.5 * big) * spr.u * 1.4));
      const px = fx + bx * ph * reach * S * 0.75, py = fy + (by * reach - (6 * cp) / 0.87) * ph * S * 0.75;
      g.fillStyle = `rgba(${rgb},${((1 - ph * 0.8) * a).toFixed(2)})`;
      g.fillRect(X + Math.round((px - X - q / 2) / k) * k, Y + Math.round((py - Y - q / 2) / k) * k, q, q);
    }
  }
  g.restore();
  const [x0, y0, x1, y1] = art.box, mark = (p) => { const q = p && at(p); return q && [(q[0] - X) / dpr, (q[1] - Y) / dpr]; };
  return { ...box(((x1 - x0) * z) / 2 / dpr, ((y1 - y0) * z) / 2 / dpr, (dy + y0 * z) / dpr, (dx + ((x0 + x1) / 2) * z) / dpr), mast: mark(art.mast), funnel: mark(art.funnel) };
}
