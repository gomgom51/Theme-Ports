// Styles de la carte (choix du propriétaire : options de ☰ → Affichage → Style de carte) : la carte marine, celle par défaut,
// puis pixel, pixel fin, pixel HD, papier découpé (ces cinq-là suivent le mois de la partie, la neige avance et recule, tant que
// ☰ → Affichage → Saisons est allumé),
// politique et classique ; et la carte de nuit du mode sombre, qui prend la place du style choisi tant qu'il est allumé.
// Seuls la mer, la terre et le relief changent : ports, noms, navires, zones, glaces et nuit restent ceux de la carte.
// Ce fond se calcule pixel par pixel (ui/maptiles.js), en tuiles posées sur le monde, gardées en cache et peintes par
// des travailleurs de fond (ui/maptiles-worker.js) pour que la carte glisse et zoome sans à-coups. Comme une carte en
// ligne : pendant un zoom, des tuiles à des paliers fixes, étirées ; une fois le zoom posé, les tuiles au zoom exact,
// posées d'un coup quand l'écran entier est prêt. Sous tout cela, le monde entier au plus petit palier, toujours gardé :
// la carte n'est jamais trouée.
import { KEYS, read, write, readFlag, writeFlag } from './storage.js';
import { darkMode } from './darkmode.js';
import { reducedMotion } from './motion.js';
import { mapSize } from './mapships.js';
import { monthOf } from '../sim/util.js';
import { paintTile, styleData, hasStyleData, TEX, NEED } from './maptiles.js';

export const MAP_STYLES = [['classic', 'Classique'], ['seasons', 'Carte marine'], ['pixel', 'Pixel'], ['fine', 'Pixel fin'], ['hd', 'Pixel HD'], ['paper', 'Papier découpé'], ['political', 'Politique']];
const RENAMED = { painted: 'seasons' }; // la carte marine a remplacé la carte peinte (2026-12-22)
const SEASONAL = new Set(['seasons', 'pixel', 'fine', 'hd', 'paper']); // la neige y suit le mois de la partie
// Les saisons (choix du propriétaire, 2026-12-22 : « can we have a separated button for seasons? ») : un réglage à part du
// style, allumé au départ ; éteint, l'été partout, toute l'année. Sans effet sur les styles sans neige (classique,
// politique, carte de nuit) : canShowSeasons.
let seasons = null;
export const seasonsOn = () => (seasons ??= readFlag(KEYS.mapSeasons, true));
export function setSeasonsOn(v) { seasons = !!v; writeFlag(KEYS.mapSeasons, seasons); }
export const canShowSeasons = () => SEASONAL.has(mapStyle());
// Les cartes en pixels (gros, fins ou HD) : posées sans lissage, calées sur leur grille.
export const pixelStyle = (st = mapStyle()) => st === 'pixel' || st === 'fine' || st === 'hd';
const DEFAULT = 'seasons'; // la carte d'un nouveau joueur (choix du propriétaire, 2026-12-22) ; un style déjà choisi est gardé
let style = null;
const known = (v) => { const id = RENAMED[v] || v; return MAP_STYLES.some(([k]) => k === id) ? id : DEFAULT; };
// Le style choisi dans le menu, et celui de la carte à l'écran (la carte de nuit en mode sombre).
export const pickedStyle = () => (style ??= known(read(KEYS.mapStyle)));
export const mapStyle = () => (darkMode() ? 'dark' : pickedStyle());
export function setMapStyle(v) {
  style = known(v);
  write(KEYS.mapStyle, style);
  styleChanged();
}
// Le style de la carte a changé (menu, mode sombre) : les tuiles de l'ancien libèrent la mémoire, et sans style à
// peindre, les travailleurs aussi (leurs textures).
export function styleChanged() {
  reset();
  if (mapStyle() === 'classic') stopPool();
}

// Encre des noms des mers, par style (la mer pixel est plus sombre : noms clairs).
export const SEA_INK = {
  seasons: 'rgba(30,58,85,0.55)', dark: 'rgba(150,200,218,0.62)', pixel: 'rgba(240,250,250,0.85)', fine: 'rgba(28,64,82,0.6)', hd: 'rgba(28,64,82,0.6)',
  paper: 'rgba(30,62,84,0.55)', political: 'rgba(36,70,92,0.6)',
};
// Encre des noms des pays (une option, ui/mapnames.js) et leur liseré, par style : plus discrets que les noms des ports, et
// lisibles sur le relief. classic : aussi sous les tuiles pas encore peintes.
export const LAND_INK = {
  classic: ['rgba(98,80,50,0.76)', 'rgba(251,248,241,0.35)'], seasons: ['rgba(74,58,34,0.7)', 'rgba(251,246,230,0.42)'], dark: ['rgba(200,215,228,0.8)', 'rgba(8,18,32,0.75)'],
  pixel: ['rgba(52,44,28,0.78)', 'rgba(255,250,232,0.45)'], fine: ['rgba(66,54,34,0.72)', 'rgba(255,250,234,0.42)'], hd: ['rgba(66,54,34,0.72)', 'rgba(255,250,234,0.42)'],
  paper: ['rgba(82,62,38,0.7)', 'rgba(255,250,238,0.42)'], political: ['rgba(48,46,52,0.7)', 'rgba(255,255,255,0.42)'],
  night: ['rgba(38,34,28,0.88)', 'rgba(251,248,241,0.62)'], // la nuit à l'heure réelle, sur tous les styles : le liseré porte le nom dans l'ombre
};
// Bords assombris, comme une carte posée sous la lampe : couleur (r, g, b), force au coin.
const VIGNETTE = { seasons: ['90,70,40', 0.17], dark: ['4,8,18', 0.42] };
export const CREST = '191,227,226'; // crête des vagues pixel (mapambient.js)

// Taille d'un pixel de la carte pixel, en pixels de l'écran : au moins `least`, et `px` × la taille de l'interface.
const DOT = { pixel: { least: 3, px: 3 }, fine: { least: 2, px: 1.5 }, hd: { least: 1, px: 0.75 } };
export function pixelSize(map) {
  const { least, px } = DOT[mapStyle()];
  return Math.max(least, Math.round(px * mapSize().ui * map.dpr));
}

const TILES = {
  size: 512, // côté d'une tuile, en pixels de l'écran (au zoom exact : posée pixel pour pixel, sans flou)
  keep: 128, // tuiles gardées en cache, au moins (les plus anciennes partent ; le monde du plus petit palier reste)
  settle: 150, // millisecondes sans changer de zoom avant de peindre au zoom exact
  workers: 3, // travailleurs de fond, au plus (cœurs du processeur moins deux, au moins un)
  budget: 12, // secours sans travailleurs : millisecondes de calcul par image sur la page, au moins une tuile
  fade: 900, // millisecondes de fondu quand le mois change (la neige avance ou recule en douceur)
  detail: 4.5, // côtes détaillées à partir de ce zoom (le même seuil que drawBase, map.js)
};
// Paliers de zoom : n tuiles par tour du monde (4, 6, 8, 11, 16, 23, 32…, chacun ≈ √2 fois le précédent). Un nombre
// entier de tuiles par tour : la même tuile sert à chaque copie du monde (écran 32:9 tout dézoomé).
const STEPS = Array.from({ length: 14 }, (_, i) => Math.round(2 ** (2 + i / 2)));

// Un niveau de tuiles : style, zoom kL (pixels de l'écran par degré), côté S, pixel P, écran ; m = tuiles par tour
// du monde (paliers), 0 au zoom exact (rien ne se répète : les mêmes tuiles qu'avant, mêmes bords, même grain) ; mo = mois
// de la partie (la neige ; −1 : saisons éteintes ; 0 pour les styles sans saisons).
function level({ st, S, P, dpr, ui, mo }, kL, detailed, m = 0) {
  return { id: `${st}|${mo}|${kL.toFixed(4)}|${S}|${P}|${dpr}|${ui}|${detailed ? 1 : 0}`, st, mo, kL, S, P, dpr, ui, detailed, m };
}
function stepLevel(o, m) {
  const kL = (m * o.S) / 360;
  return level(o, kL, kL / o.dpr >= TILES.detail, m);
}
// Les tuiles d'un niveau sur la boîte [lon0, lon1] × [y0, y1] (y = −latitude) : rang tx, ty (posées sur le monde) et
// clé du cache (rang ramené à un tour du monde pour les paliers).
function tilesIn(L, [lon0, lon1, y0, y1]) {
  const out = [], { kL, S, m } = L;
  for (let ty = Math.floor((y0 * kL) / S); ty * S < y1 * kL; ty++) {
    for (let tx = Math.floor((lon0 * kL) / S); tx * S < lon1 * kL; tx++) {
      const nx = m ? ((tx % m) + m) % m : tx;
      out.push({ tx, ty, nx, key: `${L.id}|${nx}|${ty}` });
    }
  }
  return out;
}
const WORLD = [-180, 180, -90, 90];

const cache = new Map(); // clé → { c: toile ou ImageBitmap, L } ; la plus récemment servie en dernier
let queue = []; // tuiles à peindre, la plus urgente d'abord (refaite à chaque image)
const inflight = new Map(); // clé → tuile en cours chez un travailleur
const recent = new Map(); // niveaux demandés récemment (id → { L, shown }) : ce qui peut servir en attendant
let base = null; // le plus petit palier : le monde entier, toujours gardé
let lastBase = null; // celui d'avant (le mois dernier), gardé jusqu'à ce que le nouveau soit prêt
let watch = { exact: '', keys: [], visible: new Set() }; // ce que la dernière image montre ou attend
const zoom = { k: 0, at: -Infinity, timer: 0 };
let current = null; // la carte (pour la redessiner quand une tuile arrive)

function free(t) { t.c.close?.(); }
function reset() {
  for (const t of cache.values()) free(t);
  cache.clear(); queue = []; recent.clear(); base = lastBase = null;
}
function store(key, c, L) {
  const old = cache.get(key);
  if (old) free(old);
  cache.delete(key);
  cache.set(key, { c, L });
  const keep = keepNow();
  for (const [k, t] of cache) {
    if (cache.size <= keep) break;
    if (t.L.id === base?.id || t.L.id === lastBase?.id) continue;
    free(t); cache.delete(k);
  }
}
// Tuiles gardées : au moins TILES.keep, et de quoi couvrir trois fois l'écran (écrans à haute densité).
function keepNow() { return Math.max(TILES.keep, 3 * watch.keys.length); }
function touch(key) { const t = cache.get(key); if (t) { cache.delete(key); cache.set(key, t); } return t; }

// ---------- Travailleurs de fond ----------
let pool = null; // { workers: [{ w, job }], ready } ; { broken: true } si le navigateur ne sait pas (secours sur la page)
function startPool(map) {
  if (pool) return pool.broken ? null : pool;
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
    pool = { broken: true };
    return null;
  }
  const n = Math.max(1, Math.min(TILES.workers, (navigator.hardwareConcurrency || 2) - 2));
  const p = { workers: [], ready: false };
  try {
    for (let i = 0; i < n; i++) {
      const slot = { w: new Worker(new URL('./maptiles-worker.js', import.meta.url), { type: 'module' }), job: null };
      slot.w.onmessage = (e) => arrived(slot, e.data);
      slot.w.onerror = (e) => { e.preventDefault?.(); broke(); };
      p.workers.push(slot);
    }
  } catch {
    for (const s of p.workers) s.w.terminate();
    pool = { broken: true };
    return null;
  }
  pool = p;
  createImageBitmap(map.waters.canvas).then((waters) => {
    if (pool !== p) return;
    for (const s of p.workers) s.w.postMessage({ init: true, base: document.baseURI, waters });
    p.ready = true;
    pump();
  }, broke);
  return p;
}
function stopPool() {
  if (pool?.workers) for (const s of pool.workers) s.w.terminate();
  pool = null; inflight.clear();
}
// Un travailleur a échoué (navigateur trop ancien, texture introuvable) : la page peint elle-même, comme avant.
function broke() {
  if (pool?.broken) return;
  stopPool();
  pool = { broken: true };
  if (current) current.dirty = true;
}
function pump() {
  if (!pool?.ready) return;
  for (const s of pool.workers) {
    if (s.job) continue;
    let job = queue.shift();
    while (job && (cache.has(job.key) || inflight.has(job.key))) job = queue.shift();
    if (!job) return;
    s.job = job; inflight.set(job.key, job);
    s.w.postMessage({ ...job.L, key: job.key, tx: job.tx, ty: job.ty });
  }
}
function arrived(slot, { key, bmp, error }) {
  const job = slot.job;
  slot.job = null; inflight.delete(key);
  if (error || !job) { broke(); return; }
  if (job.L.st !== mapStyle()) { bmp.close(); pump(); return; } // style changé entre-temps
  store(key, bmp, job.L);
  pump();
  // On ne redessine que si l'écran change : une tuile visible, et pour le zoom exact, seulement l'écran complet.
  if (!current || !watch.visible.has(key)) return;
  if (job.L.id === watch.exact && !recent.get(watch.exact)?.shown && !watch.keys.every((k) => cache.has(k))) return;
  current.dirty = true;
}

// Secours sans travailleurs : textures chargées sur la page, tuiles peintes dans la limite du budget de chaque image.
const images = {};
function texturesReady(st, map) {
  let ready = hasStyleData(st);
  if (!ready) styleData(st).then(() => { map.dirty = true; });
  for (const k of NEED[st]) {
    let im = images[k];
    if (!im) {
      im = images[k] = new Image();
      im.addEventListener('load', () => { map.dirty = true; }, { once: true });
      im.src = TEX[k];
    }
    if (!(im.complete && im.naturalWidth)) ready = false;
  }
  return ready;
}
function paintHere(map) {
  const t0 = performance.now(), src = { ...images, waters: map.waters.canvas };
  do {
    const job = queue.shift();
    if (!job) break;
    if (!cache.has(job.key)) store(job.key, paintTile({ ...job.L, tx: job.tx, ty: job.ty }, src), job.L);
  } while (performance.now() - t0 < TILES.budget);
}

// Le fond (mer, terre, relief, graticule) au style choisi. Renvoie false si la carte classique doit le dessiner
// (style classique, textures pas encore chargées). classic() dessine le fond classique, en secours sous les tuiles qui
// manquent encore.
export function drawStyledGround(map, g, path, classic) {
  const st = mapStyle(), mo = monthShown(map);
  map.groundMonth = mo;
  map.groundPending = false;
  if (st === 'classic') return false;
  current = map;
  const workers = startPool(map);
  if (!workers && !texturesReady(st, map)) return false;
  const { cx, cy, scale } = map.view, dpr = map.dpr, k = scale * dpr, ui = mapSize().ui;
  const P = pixelStyle(st) ? pixelSize(map) : 1;
  const S = pixelStyle(st) ? P * Math.floor(TILES.size / P) : TILES.size;
  const o = { st, S, P, dpr, ui, mo };
  const lon0 = cx - map.w / 2 / scale, lon1 = cx + map.w / 2 / scale, y0 = cy - map.h / 2 / scale, y1 = cy + map.h / 2 / scale;
  const box = [lon0, lon1, y0, y1];
  // Le zoom bouge-t-il ? Tant qu'il bouge, des paliers ; posé depuis TILES.settle, le zoom exact.
  const now = performance.now();
  if (k !== zoom.k) {
    if (zoom.k) zoom.at = now;
    zoom.k = k;
    clearTimeout(zoom.timer);
    zoom.timer = setTimeout(() => { if (current) current.dirty = true; }, TILES.settle + 10);
  }
  const settled = now - zoom.at >= TILES.settle;
  const exact = level(o, k, path === map.paths.detailed);
  const near = STEPS.reduce((a, b) => (Math.abs(Math.log((b * S) / 360 / k)) < Math.abs(Math.log((a * S) / 360 / k)) ? b : a));
  const step = stepLevel(o, near);
  const minK = (map.minScale || scale) * dpr;
  const b = stepLevel(o, STEPS.filter((m) => (m * S) / 360 <= minK).pop() || STEPS[0]);
  if (b.id !== base?.id) { lastBase = base; base = b; }
  const note = (L) => { // ce niveau sert (le plus récent en dernier) ; on en garde six
    const r = recent.get(L.id) || { L, shown: 0 };
    recent.delete(L.id); recent.set(L.id, r);
    while (recent.size > 6) recent.delete(recent.keys().next().value);
    return r;
  };

  // Ce qu'il faut peindre, le plus urgent d'abord : l'écran au zoom exact (zoom posé), le monde du plus petit palier,
  // l'écran au palier le plus proche (zoom en cours), puis une rangée de tuiles autour de l'écran (zoom posé).
  const mid = (L, t) => Math.hypot(((t.tx + 0.5) * L.S) / L.kL - cx, ((t.ty + 0.5) * L.S) / L.kL - cy);
  const byMid = (L, list) => list.sort((a, c) => mid(L, a) - mid(L, c));
  const jobs = [], seen = new Set();
  const want = (L, list) => {
    for (const t of list) {
      if (seen.has(t.key)) continue;
      seen.add(t.key);
      if (!touch(t.key)) jobs.push({ key: t.key, L, tx: t.nx, ty: t.ty });
    }
  };
  const vis = tilesIn(exact, box);
  if (settled) { note(exact); want(exact, byMid(exact, vis)); }
  want(base, byMid(base, tilesIn(base, WORLD)));
  if (!settled) { note(step); want(step, byMid(step, tilesIn(step, box))); } else {
    const e = S / k, ring = tilesIn(exact, [lon0 - e, lon1 + e, y0 - e, y1 + e]);
    if (3 * ring.length <= 2 * keepNow()) want(exact, byMid(exact, ring));
  }
  queue = jobs;
  if (workers) pump();
  else { paintHere(map); map.groundPending = queue.length > 0; }
  if (!settled) map.groundPending ||= !workers;

  // Ce qu'on pose : le monde du plus petit palier dessous, puis jusqu'à trois niveaux, le plus proche du zoom
  // au-dessus ; le zoom exact seulement une fois l'écran entier prêt (puis tel quel quand la carte glisse).
  const exactReady = settled && vis.every((t) => cache.has(t.key));
  if (exactReady) note(exact).shown ||= now;
  const same = (L) => L.st === st && L.S === S && L.P === P && L.dpr === dpr && L.ui === ui; // le mois d'avant sert aussi
  const far = (l) => Math.abs(Math.log(l.L.kL / k));
  const levels = [...recent.values()].filter((r) => same(r.L) && r.L.id !== base.id && (r.L.m || r.shown))
    .map((r) => ({ L: r.L, tiles: tilesIn(r.L, box) })).filter((l) => l.tiles.some((t) => cache.has(t.key)))
    .sort((a, c) => far(c) - far(a));
  const full = (l) => l.tiles.every((t) => cache.has(t.key));
  let under = { L: base, tiles: tilesIn(base, box) };
  if (full(under)) lastBase = null;
  else if (lastBase && same(lastBase)) { const l = { L: lastBase, tiles: tilesIn(lastBase, box) }; if (full(l)) under = l; }
  const layers = [under, ...levels.slice(-3)];
  // Le mois vient de changer : le zoom exact du nouveau mois arrive en fondu par-dessus celui du mois d'avant.
  const top = layers[layers.length - 1], before = layers[layers.length - 2];
  let fade = 1;
  if (exactReady && top.L.id === exact.id && before.L.mo !== mo && Math.abs(before.L.kL - k) < 1e-6 && full(before) && !reducedMotion()) {
    fade = Math.min(1, (now - recent.get(exact.id).shown) / TILES.fade);
    if (fade < 1) map.groundPending = true;
  }
  let from = layers.length - 1;
  while (from > 0 && !full(layers[from])) from--;
  if (fade < 1) from = layers.length - 2;
  const shownKeys = [...vis, ...tilesIn(step, box), ...layers.flatMap((l) => l.tiles)].map((t) => t.key);
  watch = { exact: exact.id, keys: vis.map((t) => t.key), visible: new Set(shownKeys) };

  if (!full(layers[from])) classic(); // le monde du plus petit palier n'est pas encore là : la carte classique dessous
  const smooth = !pixelStyle(st);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = smooth;
  for (const { L, tiles } of layers.slice(from)) {
    g.globalAlpha = L === top.L ? fade : 1;
    const pad = Math.abs(k - L.kL) > 1e-6 && smooth ? 1 : 0;
    for (const t of tiles) {
      const c = cache.get(t.key)?.c;
      if (!c) continue;
      const x0 = dpr * map.w / 2 + ((t.tx * L.S) / L.kL - cx) * k, yy0 = dpr * map.h / 2 + ((t.ty * L.S) / L.kL - cy) * k;
      const w = (L.S * k) / L.kL, X0 = Math.round(x0), Y0 = Math.round(yy0);
      g.drawImage(c, X0, Y0, Math.round(x0 + w) - X0 + pad, Math.round(yy0 + w) - Y0 + pad);
    }
  }
  g.restore();
  if (VIGNETTE[st]) vignette(map, g, ...VIGNETTE[st]);
  return true;
}
// Le mois de la neige : celui de la partie, ou celui d'aujourd'hui derrière l'écran titre ; −1, l'été partout, quand les
// saisons sont éteintes ; 0 pour un style sans saisons.
const monthShown = (map) => (!canShowSeasons() ? 0 : !seasonsOn() ? -1 : map.state ? monthOf(map.state.t) : new Date().getMonth());
// Un nouveau mois commence et la carte affichée suit les saisons : le fond est à refaire.
export const seasonMoved = (map) => canShowSeasons() && map.groundMonth !== monthShown(map);

function vignette(map, g, color, a) {
  g.save();
  g.setTransform(map.dpr, 0, 0, map.dpr, 0, 0);
  const v = g.createRadialGradient(map.w / 2, map.h / 2, Math.min(map.w, map.h) * 0.5, map.w / 2, map.h / 2, Math.max(map.w, map.h) * 0.7);
  v.addColorStop(0, `rgba(${color},0)`); v.addColorStop(1, `rgba(${color},${a})`);
  g.fillStyle = v; g.fillRect(0, 0, map.w, map.h);
  g.restore();
}
