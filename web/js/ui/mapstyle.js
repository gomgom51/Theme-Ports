// Styles de la carte (choix du propriétaire : options de ☰ → Affichage → Style de carte ; la carte classique reste celle
// par défaut). La carte peinte : profondeurs en aplats, lignes d'eau le long des côtes, terre au lavis avec son relief,
// grain du papier, rose des vents. La carte pixel : aplats tramés, écume sur les côtes, terre par milieux naturels.
// Seuls la mer, la terre et le relief changent : ports, noms, navires, zones, glaces et nuit restent ceux de la carte.
// Ce fond se calcule pixel par pixel (ui/maptiles.js), en tuiles posées sur le monde, gardées en cache et peintes par
// des travailleurs de fond (ui/maptiles-worker.js) pour que la carte glisse et zoome sans à-coups. Comme une carte en
// ligne : pendant un zoom, des tuiles à des paliers fixes, étirées ; une fois le zoom posé, les tuiles au zoom exact,
// posées d'un coup quand l'écran entier est prêt. Sous tout cela, le monde entier au plus petit palier, toujours gardé :
// la carte n'est jamais trouée.
import { KEYS, read, write } from './storage.js';
import { mapSize } from './mapships.js';
import { PORTS, PORT_IDS } from '../data/ports.js';
import { paintTile, styleData, hasStyleData, TEX, NEED } from './maptiles.js';

export const MAP_STYLES = [['classic', 'Classique'], ['painted', 'Peinte'], ['pixel', 'Gros pixels'], ['fine', 'Pixels fins'], ['paper', 'Papier découpé'], ['political', 'Politique']];
// Les cartes en pixels (gros ou fins) : posées sans lissage, calées sur leur grille.
export const pixelStyle = (st = mapStyle()) => st === 'pixel' || st === 'fine';
let style = null;
export function mapStyle() {
  if (style == null) { const v = read(KEYS.mapStyle); style = MAP_STYLES.some(([id]) => id === v) ? v : 'classic'; }
  return style;
}
export function setMapStyle(v) {
  style = MAP_STYLES.some(([id]) => id === v) ? v : 'classic';
  write(KEYS.mapStyle, style);
  reset(); // les tuiles de l'ancien style libèrent la mémoire
  if (style === 'classic') stopPool(); // et les travailleurs aussi (leurs textures)
}

// Encre des noms des mers, par style (la mer pixel est plus sombre : noms clairs).
export const SEA_INK = { painted: 'rgba(30,58,85,0.55)', pixel: 'rgba(240,250,250,0.85)', fine: 'rgba(28,64,82,0.6)', paper: 'rgba(30,62,84,0.55)', political: 'rgba(36,70,92,0.6)' };
export const CREST = '191,227,226'; // crête des vagues pixel (mapambient.js)

// Taille d'un pixel de la carte pixel, en pixels de l'écran.
export function pixelSize(map) {
  const ui = mapSize().ui;
  return mapStyle() === 'fine' ? Math.max(2, Math.round(1.5 * ui * map.dpr)) : Math.max(3, Math.round(3 * ui * map.dpr));
}

const TILES = {
  size: 512, // côté d'une tuile, en pixels de l'écran (au zoom exact : posée pixel pour pixel, sans flou)
  keep: 128, // tuiles gardées en cache, au moins (les plus anciennes partent ; le monde du plus petit palier reste)
  settle: 150, // millisecondes sans changer de zoom avant de peindre au zoom exact
  workers: 3, // travailleurs de fond, au plus (cœurs du processeur moins deux, au moins un)
  budget: 12, // secours sans travailleurs : millisecondes de calcul par image sur la page, au moins une tuile
  detail: 4.5, // côtes détaillées à partir de ce zoom (le même seuil que drawBase, map.js)
};
// Paliers de zoom : n tuiles par tour du monde (4, 6, 8, 11, 16, 23, 32…, chacun ≈ √2 fois le précédent). Un nombre
// entier de tuiles par tour : la même tuile sert à chaque copie du monde (écran 32:9 tout dézoomé).
const STEPS = Array.from({ length: 14 }, (_, i) => Math.round(2 ** (2 + i / 2)));

// Un niveau de tuiles : style, zoom kL (pixels de l'écran par degré), côté S, pixel P, écran ; m = tuiles par tour
// du monde (paliers), 0 au zoom exact (rien ne se répète : les mêmes tuiles qu'avant, mêmes bords, même grain).
function level(st, kL, S, P, dpr, ui, detailed, m = 0) {
  return { id: `${st}|${kL.toFixed(4)}|${S}|${P}|${dpr}|${ui}|${detailed ? 1 : 0}`, st, kL, S, P, dpr, ui, detailed, m };
}
function stepLevel(o, m) {
  const kL = (m * o.S) / 360;
  return level(o.st, kL, o.S, o.P, o.dpr, o.ui, kL / o.dpr >= TILES.detail, m);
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
let watch = { exact: '', keys: [], visible: new Set() }; // ce que la dernière image montre ou attend
const zoom = { k: 0, at: -Infinity, timer: 0 };
let current = null; // la carte (pour la redessiner quand une tuile arrive)

function free(t) { t.c.close?.(); }
function reset() {
  for (const t of cache.values()) free(t);
  cache.clear(); queue = []; recent.clear(); base = null;
}
function store(key, c, L) {
  const old = cache.get(key);
  if (old) free(old);
  cache.delete(key);
  cache.set(key, { c, L });
  const keep = keepNow();
  for (const [k, t] of cache) {
    if (cache.size <= keep) break;
    if (t.L.id === base?.id) continue;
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
// manquent encore. seas : les noms des mers affichés ([nom, lon, lat]), que la rose des vents évite.
export function drawStyledGround(map, g, path, classic, seas = []) {
  const st = mapStyle();
  map.groundPending = false;
  if (st === 'classic') return false;
  current = map;
  const workers = startPool(map);
  if (!workers && !texturesReady(st, map)) return false;
  const { cx, cy, scale } = map.view, dpr = map.dpr, k = scale * dpr, ui = mapSize().ui;
  const P = pixelStyle(st) ? pixelSize(map) : 1;
  const S = pixelStyle(st) ? P * Math.floor(TILES.size / P) : TILES.size;
  const o = { st, S, P, dpr, ui };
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
  const exact = level(st, k, S, P, dpr, ui, path === map.paths.detailed);
  const near = STEPS.reduce((a, b) => (Math.abs(Math.log((b * S) / 360 / k)) < Math.abs(Math.log((a * S) / 360 / k)) ? b : a));
  const step = stepLevel(o, near);
  const minK = (map.minScale || scale) * dpr;
  const b = stepLevel(o, STEPS.filter((m) => (m * S) / 360 <= minK).pop() || STEPS[0]);
  if (b.id !== base?.id) base = b;
  const note = (L) => { // ce niveau sert (le plus récent en dernier) ; on en garde six
    const r = recent.get(L.id) || { L, shown: false };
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
  if (exactReady) note(exact).shown = true;
  const same = (L) => L.st === st && L.S === S && L.P === P && L.dpr === dpr && L.ui === ui;
  const far = (l) => Math.abs(Math.log(l.L.kL / k));
  const levels = [...recent.values()].filter((r) => same(r.L) && r.L.id !== base.id && (r.L.m || r.shown))
    .map((r) => ({ L: r.L, tiles: tilesIn(r.L, box) })).filter((l) => l.tiles.some((t) => cache.has(t.key)))
    .sort((a, c) => far(c) - far(a));
  const layers = [{ L: base, tiles: tilesIn(base, box) }, ...levels.slice(-3)];
  const full = (l) => l.tiles.every((t) => cache.has(t.key));
  let from = layers.length - 1;
  while (from > 0 && !full(layers[from])) from--;
  const shownKeys = [...vis, ...tilesIn(step, box), ...layers.flatMap((l) => l.tiles)].map((t) => t.key);
  watch = { exact: exact.id, keys: vis.map((t) => t.key), visible: new Set(shownKeys) };

  if (!full(layers[from])) classic(); // le monde du plus petit palier n'est pas encore là : la carte classique dessous
  const smooth = !pixelStyle(st);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = smooth;
  for (const { L, tiles } of layers.slice(from)) {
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
  if (st === 'painted') paperExtras(map, g, seas);
  return true;
}

// Vignette douce sur les bords (une carte posée sur la table) et rose des vents, en bas à droite.
function paperExtras(map, g, seas) {
  const ui = mapSize().ui;
  g.save();
  g.setTransform(map.dpr, 0, 0, map.dpr, 0, 0);
  const vg = g.createRadialGradient(map.w / 2, map.h / 2, Math.min(map.w, map.h) * 0.45, map.w / 2, map.h / 2, Math.max(map.w, map.h) * 0.75);
  vg.addColorStop(0, 'rgba(90,70,40,0)'); vg.addColorStop(1, 'rgba(90,70,40,0.16)');
  g.fillStyle = vg; g.fillRect(0, 0, map.w, map.h);
  const at = compassSpot(map, ui, seas);
  if (at) compass(g, at[0], at[1], 52 * ui);
  g.restore();
}
// La rose des vents se pose en bas à droite, ou un peu plus loin, là où aucun port (ni son nom, à sa droite) ni
// nom de mer ne tombe dessous ; nulle part si tout est pris.
function compassSpot(map, ui, seas) {
  const R = 52 * ui, ports = PORT_IDS.map((id) => map.toScreen(PORTS[id].lon, PORTS[id].lat));
  const names = seas.map(([, lon, lat]) => map.toScreen(lon, lat));
  for (const [dx, dy] of [[210, 130], [430, 130], [210, 330], [650, 130], [430, 330], [210, 530]]) {
    const x = map.w - dx * ui, y = map.h - dy * ui;
    const port = ports.some(([px, py]) => px > x - R - 180 * ui && px < x + R + 24 * ui && Math.abs(py - y) < R + 24 * ui);
    const sea = names.some(([px, py]) => Math.abs(px - x) < R + 110 * ui && Math.abs(py - y) < R + 14 * ui);
    if (!port && !sea) return [x, y];
  }
  return null;
}
function compass(g, x, y, R) {
  const INK = '#1c2a33';
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  g.beginPath(); g.arc(0, 0, R * 0.72, 0, Math.PI * 2); g.fillStyle = 'rgba(251,248,241,0.55)'; g.fill();
  g.lineWidth = 1.2; g.strokeStyle = 'rgba(28,42,51,0.55)'; g.stroke();
  g.beginPath(); g.arc(0, 0, R * 0.62, 0, Math.PI * 2); g.lineWidth = 0.8; g.stroke();
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2, r1 = R * (i % 4 ? 0.66 : 0.6);
    g.beginPath(); g.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a) * R * 0.72, Math.sin(a) * R * 0.72); g.stroke();
  }
  const point = (a, len, w, c1, c2) => {
    const ca = Math.cos(a), sa = Math.sin(a), qx = -sa, qy = ca;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(ca * len, sa * len); g.lineTo(qx * w, qy * w); g.closePath();
    g.fillStyle = c1; g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(0, 0); g.lineTo(ca * len, sa * len); g.lineTo(-qx * w, -qy * w); g.closePath();
    g.fillStyle = c2; g.fill(); g.stroke();
  };
  for (let i = 0; i < 4; i++) point(Math.PI / 4 + i * Math.PI / 2, R * 0.55, R * 0.09, '#e8e0cd', '#a39274');
  for (let i = 0; i < 4; i++) point(-Math.PI / 2 + i * Math.PI / 2, R, R * 0.14, i === 0 ? '#c4362c' : '#2b4d6e', i === 0 ? '#8e2620' : '#1e3a55');
  g.beginPath(); g.arc(0, 0, R * 0.07, 0, Math.PI * 2); g.fillStyle = '#c9921f'; g.fill(); g.stroke();
  g.font = `700 ${Math.round(R * 0.3)}px 'Stardos Stencil', Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 3; g.strokeStyle = 'rgba(251,248,241,0.9)'; g.strokeText('N', 0, -R * 1.18);
  g.fillStyle = INK; g.fillText('N', 0, -R * 1.18);
  g.restore();
}

