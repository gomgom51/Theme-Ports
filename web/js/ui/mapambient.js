// Ambiance de la carte (choix du propriétaire) : la nuit à l'heure réelle, en option (☰ → Affichage → Nuit à l'heure réelle), avec
// les vraies lumières des villes (NASA Black Marble, choix du propriétaire, 2026-12-22), et les petites
// vagues, une des mers au choix (ui/mapsea.js), qui naissent et s'effacent sur la mer ouverte (avec ☰ → Animations).
// La nuit suit l'horloge de l'ordinateur, pas le temps du jeu : une journée de jeu passe en 8 s (1 s au plus vite),
// la nuit clignoterait. Elle est un décor : la simulation ne la lit jamais.
import { KEYS, readFlag, writeFlag } from './storage.js';
import { reducedMotion } from './motion.js';
import { mapSize } from './mapships.js';
import { PORTS, MAP_IDS } from '../data/ports.js';
import { pixelStyle, pixelSize, CREST } from './mapstyle.js';
import { TEX } from './maptiles.js';
import { lightUp } from './tilechart.js';
import { darkMode } from './darkmode.js';
import { keptLayer } from './maplayer.js';
import { mapInk } from './mapink.js';
import { onIce } from './mapice.js';

// ---------- Nuit à l'heure réelle ----------
const NIGHT = {
  veil: 0.47, // opacité du voile au cœur de la nuit
  dusk: 0.2, // largeur du crépuscule (hauteur du soleil, en sinus : ~11°)
  refresh: 60, // secondes entre deux mises à jour de la ligne jour/nuit
  cell: 8, // pixels d'écran par point calculé (le voile est lissé)
};
let nightOn = null;
export function nightPicked() { // le choix du menu
  if (nightOn == null) nightOn = readFlag(KEYS.mapNight, false);
  return nightOn;
}
export const nightShown = () => nightPicked() && !darkMode(); // en mode sombre, il fait nuit partout : pas de voile en plus
export function setNightShown(on) {
  nightOn = !!on;
  writeFlag(KEYS.mapNight, nightOn);
}

const D2R = Math.PI / 180;
// Position du soleil : déclinaison (saison) et longitude où il est au zénith (heure UTC).
function sunNow(now = new Date()) {
  const y0 = Date.UTC(now.getUTCFullYear(), 0, 0);
  const doy = (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - y0) / 864e5;
  const decl = -23.44 * Math.cos((2 * Math.PI / 365) * (doy + 10)) * D2R;
  const hours = now.getUTCHours() + now.getUTCMinutes() / 60;
  return { sd: Math.sin(decl), cd: Math.cos(decl), lon: (12 - hours) * 15 };
}
// Fait-il vraiment nuit en ce point, que la nuit soit affichée ou non ? (Le père Noël, ui/mapsanta.js.)
export const darkAt = (lon, lat) => elevation(sunNow(), lon, lat) < -0.03;
// Hauteur du soleil (sinus) en un point : > 0 de jour, < 0 de nuit.
const elevation = (s, lon, lat) => Math.sin(lat * D2R) * s.sd + Math.cos(lat * D2R) * s.cd * Math.cos((lon - s.lon) * D2R);
// Ce point est-il côté nuit, avec la nuit affichée (☰ → Affichage) ? Même seuil que le voile de drawNight.
export const isNight = (lon, lat) => nightShown() && elevation(sunNow(), lon, lat) < 0.05;

// À quel point il y fait nuit (0 à 1), crépuscule compris : pour teinter d'un ton ce qui se pose là (les tempêtes, ui/mapstorm.js).
export const nightAt = (lon, lat) => (nightShown() ? Math.max(0, Math.min(1, (0.05 - elevation(sunNow(), lon, lat)) / NIGHT.dusk)) : 0);

// Le soleil du moment pour qui peint la nuit lui-même (l'eau, ui/mapwater.js), ou null sans nuit affichée.
export const nightSun = () => (nightShown() ? { ...sunNow(), dusk: NIGHT.dusk } : null);

// Le voile de la nuit et les lumières des ports, sur le fond de la carte (sous les noms des pays, les points des
// ports, les navires et les routes, qui restent nets).
export function drawNight(map, g) {
  const s = sunNow(), q = NIGHT.cell, W = Math.ceil(map.w / q), H = Math.ceil(map.h / q);
  const c = (map.nightCanvas ||= document.createElement('canvas'));
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const m = (map.nightMask ||= document.createElement('canvas')); // la même nuit, pleine opacité (routes, plus bas)
  if (m.width !== W || m.height !== H) { m.width = W; m.height = H; }
  const cg = c.getContext('2d'), im = cg.createImageData(W, H), a = 255 * NIGHT.veil, mm = m.getContext('2d').createImageData(W, H);
  // Projection équirectangulaire : la longitude ne dépend que de la colonne, la latitude que de la ligne.
  const cosLon = Float32Array.from({ length: W }, (_, x) => Math.cos((map.toWorld(x * q + q / 2, 0)[0] - s.lon) * D2R));
  for (let y = 0; y < H; y++) {
    const lat = map.toWorld(0, y * q + q / 2)[1] * D2R, sl = Math.sin(lat) * s.sd, cl = Math.cos(lat) * s.cd;
    for (let x = 0; x < W; x++) {
      const k = Math.max(0, Math.min(1, (0.05 - (sl + cl * cosLon[x])) / NIGHT.dusk));
      const o = (y * W + x) * 4;
      im.data[o] = 18; im.data[o + 1] = 30; im.data[o + 2] = 64; im.data[o + 3] = k * a;
      mm.data[o + 3] = k * 255;
    }
  }
  cg.putImageData(im, 0, 0);
  m.getContext('2d').putImageData(mm, 0, 0);
  g.save();
  g.setTransform(map.dpr, 0, 0, map.dpr, 0, 0);
  g.imageSmoothingEnabled = true;
  g.drawImage(c, 0, 0, map.w, map.h);
  g.restore();
  cityLights(map, g, m);
  portGlow(map, g, (P) => elevation(s, P.lon, P.lat) <= 0.02);
  map.nightAt = performance.now() / 1000;
}

// Les ports allumés : un halo plus large et plus fort pour les grands ports. lit(port) : est-il dans la nuit ?
export function portGlow(map, g, lit = () => true) {
  const ui = mapSize().ui;
  g.save();
  g.setTransform(map.dpr, 0, 0, map.dpr, 0, 0);
  g.globalCompositeOperation = 'lighter';
  map.eachCopy(() => { // le monde peut se répéter sur un écran très large
    for (const id of MAP_IDS) {
      const P = PORTS[id];
      if (!lit(P)) continue;
      const [x, y] = map.toScreen(P.lon, P.lat), R = (8 + P.size * 5) * ui;
      if (x < -R || y < -R || x > map.w + R || y > map.h + R) continue;
      const glow = g.createRadialGradient(x, y, 0, x, y, R);
      glow.addColorStop(0, `rgba(255,205,125,${0.08 + P.size * 0.06})`); glow.addColorStop(1, 'rgba(255,180,80,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
    }
  });
  g.restore();
}

// Les villes allumées du côté nuit : la photo de la NASA, avec son halo, gardée dans un calque (ui/maplayer.js), puis
// découpée par la nuit du moment (mask, fondu au crépuscule). (En mode sombre, elles sont peintes dans les tuiles.)
let lights = null;
function cityLights(map, g, mask) {
  if (!lights) {
    lights = new Image();
    lights.addEventListener('load', () => { map.dirty = true; }, { once: true });
    lights.src = TEX.lights;
  }
  if (!(lights.complete && lights.naturalWidth)) return;
  const L = keptLayer(map, g, 'cities', [map.dpr], {}, (c, { k, x, y, w, h }) => {
    const [a, b] = [0, 1].map(() => { const t = document.createElement('canvas'); t.width = w; t.height = h; return t; }), ag = a.getContext('2d');
    ag.imageSmoothingEnabled = true; ag.imageSmoothingQuality = 'high';
    ag.fillStyle = '#000'; ag.fillRect(0, 0, w, h);
    for (let o = -720; o <= 720; o += 360) if ((o + 180) * k > x && (o - 180) * k < x + w) ag.drawImage(lights, (o - 180) * k - x, -90 * k - y, 360 * k, 180 * k);
    lightUp(b.getContext('2d'), a, ag, map.dpr);
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(b, 0, 0);
  });
  const t = (map.cityNight ||= document.createElement('canvas')), W = g.canvas.width, H = g.canvas.height;
  if (t.width !== W || t.height !== H) { t.width = W; t.height = H; }
  const tg = t.getContext('2d');
  tg.globalCompositeOperation = 'copy';
  tg.drawImage(L.c, L.x, L.y, L.w, L.h);
  tg.globalCompositeOperation = 'destination-in'; tg.imageSmoothingEnabled = true;
  tg.drawImage(mask, 0, 0, W, H);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter';
  g.drawImage(t, 0, 0);
  g.restore();
}

// Routes des navires la nuit (demande du propriétaire) : les tirets aux couleurs de la compagnie se perdaient sous le
// voile. draw(lg) les redessine plus marqués (liseré clair, pleine couleur) sur un calque qui ne garde que la part
// dans la nuit, en fondu au crépuscule : de jour, les routes ne changent pas.
export function nightRoutes(map, g, draw) {
  const m = map.nightMask;
  if (!nightShown() || !m) return;
  const c = (map.routeNight ||= document.createElement('canvas'));
  if (c.width !== g.canvas.width || c.height !== g.canvas.height) { c.width = g.canvas.width; c.height = g.canvas.height; }
  const lg = c.getContext('2d');
  lg.setTransform(1, 0, 0, 1, 0, 0);
  lg.globalCompositeOperation = 'source-over';
  lg.clearRect(0, 0, c.width, c.height);
  lg.setTransform(g.getTransform());
  draw(lg);
  lg.globalCompositeOperation = 'destination-in';
  lg.setTransform(map.dpr, 0, 0, map.dpr, 0, 0);
  lg.imageSmoothingEnabled = true;
  lg.drawImage(m, 0, 0, map.w, map.h);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(c, 0, 0);
  g.restore();
}

// La ligne jour/nuit avance : refaire le fond de temps en temps.
export function nightStale(map) {
  return nightShown() && performance.now() / 1000 - (map.nightAt || 0) > NIGHT.refresh;
}

// ---------- Petites vagues ----------
// Une des mers au choix (ui/mapsea.js). Un tilde à l'encre et sa crête claire, posés sur une grille du monde (ils glissent avec la carte), chacun avec sa
// phase : il naît, dérive un peu vers l'est et s'efface. Des trous dans la grille, jamais près des côtes. Sur la carte
// pixel, une petite crête en pixels de la carte, calée sur leur grille.
const WAVES = {
  period: 4, // secondes de vie d'une vague
  spacing: 95, // pixels entre deux vagues (× taille de l'interface), à tous les zooms
  holes: 0.28, // part des places laissées vides
  coast: 22, // distance minimale à la terre (px × taille de l'interface)
};
export function drawWaves(map, g, taken) {
  if (reducedMotion()) return;
  const t = map.animT || 0, { cx, cy, scale } = map.view, ui = mapSize().ui; // le temps des sillages : rien ne bouge en pause
  const step = WAVES.spacing * ui / scale;
  const lon0 = cx - map.w / 2 / scale - step, lon1 = cx + map.w / 2 / scale + step;
  const lat0 = -(cy + map.h / 2 / scale) - step, lat1 = -(cy - map.h / 2 / scale) + step;
  const L = 8 * ui, A = 2 * ui, near = WAVES.coast * ui, ink = mapInk();
  const frac = (v) => v - Math.floor(v);
  const pix = pixelStyle() ? pixelSize(map) / map.dpr : 0;
  const snap = (v, o) => o + Math.round((v - o) / pix) * pix;
  const ox = pix && frac((map.w / 2 - cx * scale) / pix) * pix, oy = pix && frac((map.h / 2 - cy * scale) / pix) * pix;
  g.save();
  g.lineCap = 'round';
  for (let la = Math.floor(lat0 / step) * step; la < lat1; la += step) {
    for (let lo = Math.floor(lon0 / step) * step; lo < lon1; lo += step) {
      const hs = Math.sin(lo * 12.9898 + la * 78.233) * 43758.5453;
      if (frac(hs * 13.7) < WAVES.holes) continue;
      const ph = frac(t / WAVES.period + frac(hs * 3.17)), a = Math.sin(Math.PI * ph);
      // Position sans ramener la longitude sur un seul tour du monde : sur un écran très large, le monde se répète
      // et chaque copie a ses vagues.
      const x = map.w / 2 + (lo + (frac(hs) - 0.5) * step * 1.3 - cx) * scale + ph * 9 * ui;
      const y = map.h / 2 + (-(la + (frac(hs * 7.31) - 0.5) * step * 1.3) - cy) * scale;
      if (x < -20 || y < -20 || x > map.w + 20 || y > map.h + 20) continue;
      if (!map.atSea(x, y) || !map.atSea(x - near, y) || !map.atSea(x + near, y) || !map.atSea(x, y - near * 0.64) || !map.atSea(x, y + near * 0.64)) continue;
      if (onIce(map, x, y) || onIce(map, x - near, y) || onIce(map, x + near, y) || taken(x, y)) continue; // pas de vagues sur la banquise, ni dans un courant
      if (pix) {
        const X = snap(x, ox), Y = snap(y, oy);
        g.fillStyle = `rgba(${CREST},${0.9 * a})`;
        for (const [dx, dy] of [[0, 0], [1, -1], [2, -1], [3, 0], [4, 0], [5, -1]]) g.fillRect(X + dx * pix, Y + dy * pix, pix, pix);
        continue;
      }
      const tilde = (dy) => {
        g.beginPath(); g.moveTo(x - L, y + dy);
        g.bezierCurveTo(x - L / 2, y + dy - A * 2, x - L / 6, y + dy - A * 2, x, y + dy);
        g.bezierCurveTo(x + L / 6, y + dy + A * 2, x + L / 2, y + dy + A * 2, x + L, y + dy);
      };
      g.lineWidth = 1.5 * ui; g.strokeStyle = `rgba(${ink.wave},${0.45 * a})`; tilde(0); g.stroke();
      g.lineWidth = 1.1 * ui; g.strokeStyle = `rgba(255,255,255,${ink.crest * a})`; tilde(-1.4 * ui); g.stroke();
    }
  }
  g.restore();
}
