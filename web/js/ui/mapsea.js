// La mer de la carte (choix du propriétaire, 2026-12-23 : « Both, add an option in the menu ») : quatre façons de bouger, au
// choix du joueur (☰ → Affichage → Mer), et l'écume qui vient sur les côtes (une ligne à part). Eau vivante : une houle
// qui glisse et accroche la lumière (ui/mapwater.js, carte graphique) ; rouleaux : des vagues dessinées qui se lèvent, roulent
// et se brisent (ui/maprollers.js) ; à la plume : les crêtes des vieilles cartes marines, pour les cartes sobres
// (ui/mappen.js) ; petites vagues : celles d'avant (ui/mapambient.js). La mer ne se creuse qu'autour des vraies tempêtes du
// jeu : ailleurs, rien n'annonce un danger (règle n° 1). C'est un décor : la simulation ne le lit jamais.
// Ici : le choix, et ce que les quatre partagent : distance à la côte, glaces, ports, tempêtes, nuit et dérive.
import { KEYS, read, write, readFlag, writeFlag } from './storage.js';
import { PORTS, MAP_IDS } from '../data/ports.js';
import { reducedMotion } from './motion.js';
import { mapSize } from './mapships.js';
import { mapStyle, pixelStyle, pixelSize } from './mapstyle.js';
import { keptLayer } from './maplayer.js';
import { onIce } from './mapice.js';
import { stormsInView } from './mapstorm.js';
import { drawWaves, isNight } from './mapambient.js';
import { paintWater, hideWater } from './mapwater.js';
import { drawRollers } from './maprollers.js';
import { drawPen } from './mappen.js';
import { calmNow, inCurrent } from './mapcurrents.js';

export const SEA_LOOKS = [['living', 'Eau vivante'], ['rolling', 'Rouleaux'], ['pen', 'À la plume'], ['small', 'Petites vagues']];
const DEFAULT = 'living';
let look = null, surf = null;
export const seaLook = () => (look ??= SEA_LOOKS.some(([id]) => id === read(KEYS.mapSea)) ? read(KEYS.mapSea) : DEFAULT);
export function setSeaLook(v) { look = v; write(KEYS.mapSea, v); }
export const surfOn = () => (surf ??= readFlag(KEYS.mapSurf, true));
export function setSurfOn(on) { surf = !!on; writeFlag(KEYS.mapSurf, surf); }

const SHORE = {
  cell: 2.3, // une case de mesure (px à 1920 × 1080) : un demi-million de cases, une dizaine de millisecondes quand le zoom se pose
  rough: 3, // cases tant de fois plus grandes pendant un zoom : neuf fois moins de calcul, la vraie mesure vient quand il se pose
  reach: 48, // distance à la côte mesurée jusque-là (px à 1920 × 1080)
  storms: 6, // tempêtes à l'écran qui creusent la mer, au plus
  still: 40, // instant montré quand les animations sont coupées (secondes)
};

// La mer du moment, sur la toile g (celle des navires), sous tout le reste. shown : faux quand la carte est nue, pâlie par
// les contrats d'un navire, ou derrière l'écran titre.
export function drawSea(map, g, shown) {
  const pick = seaLook();
  if (!shown || (pick === 'small' && !surfOn())) hideWater(map);
  if (!shown) return;
  if (pick === 'small') drawWaves(map, g, (x, y) => inCurrent(map, x, y));
  if (pick === 'small' && !surfOn()) return;
  const sea = seaNow(map, g), wet = paintWater(map, sea, pick === 'living', surfOn());
  // Sans carte graphique, ou si elle peine, pas d'eau vivante : les rouleaux, dessinés sur la toile, la remplacent.
  if (pick === 'rolling' || (pick === 'living' && !wet)) drawRollers(g, sea);
  else if (pick === 'pen') drawPen(g, sea);
}

// Tout ce dont une mer a besoin, en pixels de l'écran. u : un px d'interface ; pix : un pixel de la carte (0 : lisse), sa
// grille en (gx, gy) ; ox, oy : la dérive ; depth(x, y) : distance à la côte, −1 sur la terre, la banquise et les ports ;
// named : passerait sous un nom, ou dans un courant ; calm : la place des courants (ui/mapcurrents.js), null sans eux ; storm : la tempête en un point ; night : fait-il nuit là (nuit à l'heure réelle) ?
function seaNow(map, g) {
  const dpr = map.dpr, u = mapSize().ui * dpr, k = map.view.scale * dpr, W = g.canvas.width, H = g.canvas.height;
  const still = reducedMotion(), field = shoreNow(map, g, u), { data, w, h } = field;
  const depth = (x, y) => {
    const i = Math.floor(((x - field.x) / field.sw) * w), j = Math.floor(((y - field.y) / field.sh) * h);
    if (i < 0 || j < 0 || i >= w || j >= h) return -1;
    const o = (j * w + i) * 2;
    return data[o + 1] < 128 || onIce(map, x / dpr, y / dpr) ? -1 : (data[o] / 255) * field.reach;
  };
  const [ox, oy] = drift(map), storms = stormsNow(map, dpr);
  return {
    W, H, u, still, t: SHORE.still + (still ? 0 : map.animT || 0), /* en pause, la mer s'arrête avec les navires */ style: mapStyle(), pix: pixelStyle() ? pixelSize(map) : 0,
    gx: Math.round((dpr * map.w) / 2 - map.view.cx * k), gy: Math.round((dpr * map.h) / 2 - map.view.cy * k),
    ox: ox * dpr, oy: oy * dpr, field, storms, depth, calm: calmNow(map),
    named: (x, y, half, tall) => underName(map, x, y, half, tall) || inCurrent(map, x / dpr, y / dpr, half / dpr), storm: (x, y) => stormAt(storms, x, y), night: (x, y) => isNight(...map.toWorld(x / dpr, y / dpr)),
  };
}

// La houle suit la carte qu'on fait glisser ; pendant un zoom elle reste en place : les vagues gardent leur taille.
function drift(map) {
  const { cx, cy, scale } = map.view, at = (map.seaAt ||= { cx, cy, scale, ox: 0, oy: 0 });
  if (at.scale === scale) {
    at.ox -= (((cx - at.cx + 540) % 360) - 180) * scale;
    at.oy -= (cy - at.cy) * scale;
  }
  Object.assign(at, { cx, cy, scale });
  return [at.ox, at.oy];
}

// Les tempêtes à l'écran (ui/mapstorm.js) : centre, rayon de la zone de danger, étirement en largeur, sens de rotation, et
// la part de leur force déjà là (0 à 1) : la mer se creuse quand elles naissent et s'apaise quand elles meurent.
const ROUGH = 1.35; // la mer est creusée jusque-là, en rayons
function stormsNow(map, dpr) {
  const out = [];
  map.eachCopy(() => { for (const { m, x, y, r, wide, dir } of stormsInView(map, ROUGH)) if (m.life.amount > 0.01) out.push({ x: x * dpr, y: y * dpr, r: r * dpr, wide, dir, k: m.life.amount }); });
  return out.sort((a, b) => b.r - a.r).slice(0, SHORE.storms);
}
// Force de la tempête en un point (0 : mer du large, 1 : au centre) et cap de ses vagues, qui tournent autour d'elle.
function stormAt(storms, x, y) {
  let k = 0, heading = 0;
  for (const s of storms) {
    const dx = (x - s.x) / s.wide, dy = y - s.y, v = s.k * (1 - (Math.hypot(dx, dy) / (s.r * ROUGH)) ** 2);
    if (v > k) { k = v; heading = Math.atan2(dy, dx) + (Math.PI / 2) * s.dir; }
  }
  return { k, heading };
}
// Une vague dessinée passerait-elle sous un nom ? Elle le rendrait moins lisible.
function underName(map, x, y, half, tall) {
  const d = map.dpr, hit = (b) => (x + half) / d > b.x1 && (x - half) / d < b.x2 && (y + tall) / d > b.y1 && (y - tall) / d < b.y2;
  return !!(map.seaBoxes?.some(hit) || map.labelBoxes?.some(hit));
}

// ---------- La côte ----------
// Deux nombres par case, sur un calque un peu plus grand que l'écran (ui/maplayer.js) : la distance à la côte (0 à 255 pour
// SHORE.reach px) et la mer libre (255), sans la banquise ni les ports. version change quand l'un des deux change.
let versions = 0;
function shoreNow(map, g, u) {
  const q = Math.max(2, Math.ceil(SHORE.cell * u)), ice = map.iceDrawn ? `${map.iceKey}|${mapStyle()}` : '';
  const at = keptLayer(map, g, 'sea', [map.dpr, q, ice], { P: q, draft: true }, (c, L) => { map.shore = measure(map, c, L, L.draft ? q * SHORE.rough : q, u); });
  const F = map.shore;
  stampPorts(map, F);
  return { data: F.data, w: F.w, h: F.h, version: F.version, x: at.x, y: at.y, sw: at.w, sh: at.h, reach: (SHORE.reach * u * at.w) / (F.w * F.q) };
}
function measure(map, c, { k, x, y, w: sw, h: sh }, q, u) {
  const w = Math.round(sw / q), h = Math.round(sh / q), n = w * h;
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  for (let off = -720; off <= 720; off += 360) {
    if ((off + 180) * k < x || (off - 180) * k > x + sw) continue;
    g.setTransform(k / q, 0, 0, k / q, (off * k - x) / q, -y / q);
    g.fill(map.landPath);
  }
  const land = g.getImageData(0, 0, w, h).data, d = new Float32Array(n), open = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const a = land[i * 4 + 3]; d[i] = a > 252 ? 0 : a ? 1 - a / 255 : 999; open[i] = 255 - a; }
  // Distance à la terre, en cases : une passe vers le bas, une vers le haut (s : le sens).
  const pass = (from, to, s) => {
    for (let j = from; j !== to; j += s) for (let c = 1, i = j * w + (s > 0 ? 1 : w - 2); c < w - 1; c++, i += s) {
      const v = d[i];
      if (v) d[i] = Math.min(v, d[i - s] + 1, d[i - s * w] + 1, d[i - s * w - s] + 1.41, d[i - s * w + s] + 1.41);
    }
  };
  pass(1, h, 1); pass(h - 2, -1, -1);
  // La banquise, telle que ui/mapice.js vient de la dessiner : l'eau reste entre les plaques.
  const ice = map.iceDrawn && map.kept.ice;
  if (ice) {
    const z = k / ice.k;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    for (const off of [-360 * k, 0, 360 * k]) g.drawImage(ice.c, (ice.x * z + off - x) / q, (ice.y * z - y) / q, (ice.w * z) / q, (ice.h * z) / q);
    const plates = g.getImageData(0, 0, w, h).data;
    for (let i = 0; i < n; i++) if (plates[i * 4 + 3]) open[i] = Math.min(open[i], 255 - plates[i * 4 + 3]);
  }
  const data = new Uint8Array(2 * n), far = (255 * q) / (SHORE.reach * u);
  for (let i = 0; i < n; i++) { data[2 * i] = Math.min(255, d[i] * far); data[2 * i + 1] = open[i]; }
  return { k, x, y, w, h, q, data, open, ports: '', version: ++versions };
}
// Les points des ports et leurs anneaux restent au sec : l'écume passerait dessus.
function stampPorts(map, F) {
  const dots = MAP_IDS.map((id) => [PORTS[id].lon * F.k, -PORTS[id].lat * F.k, map.dotReach(id) * map.dpr + F.q / 2]), key = dots.map((d) => d[2].toFixed(1)).join();
  if (F.ports === key) return;
  F.ports = key; F.version = ++versions;
  for (let i = 0; i < F.open.length; i++) F.data[2 * i + 1] = F.open[i];
  for (let off = -360 * F.k; off <= 360 * F.k; off += 360 * F.k) for (const [lon, lat, reach] of dots) {
    const x = (lon + off - F.x) / F.q, y = (lat - F.y) / F.q, r = reach / F.q;
    if (x < -r || y < -r || x > F.w + r || y > F.h + r) continue;
    for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(F.h - 1, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(F.w - 1, x + r); i++) {
      if (Math.hypot(i + 0.5 - x, j + 0.5 - y) < r) F.data[2 * (j * F.w + i) + 1] = 0;
    }
  }
}
