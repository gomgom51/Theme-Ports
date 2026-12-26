// Les noms qui passent après ceux des ports (choix du propriétaire, 2026-12-22 : la carte s'éclaircit en retirant, pas en
// ajoutant, et rien ne se chevauche). Les noms des mers, ceux des pays (une option, éteinte au départ), les pavillons des
// zones de piraterie et les étiquettes des tempêtes cherchent une place libre près de la leur ; une fois trouvée, elle est
// gardée tant qu'aucun nom de port ne la prend, pour que rien ne saute quand la carte glisse.
import { tr } from '../i18n.js';
import { COUNTRIES } from '../data/countries.js';
import { KEYS, readFlag, writeFlag } from './storage.js';
import { mapSize } from './mapships.js';
import { watersAt } from './waters.js';
import { inPoly } from '../sim/util.js';
import { activeZones, fadeReach, flagBoxes, inDarkWater } from './mapzones.js';
import { flaggedReefs, reefBoxes } from './mapreefs.js';

// Noms des océans et des mers, en italique comme sur une carte marine : nom, longitude, latitude, zoom à partir duquel il
// s'affiche.
export const SEAS = [
  ['Océan Atlantique', -38, 30, 0], ['Océan Atlantique', -18, -24, 0], ['Océan Pacifique', -145, 12, 0],
  ['Océan Pacifique', -118, -28, 0], ['Océan Pacifique', 168, 28, 0], ['Océan Indien', 78, -22, 0],
  ['Mer Méditerranée', 17, 34.5, 3], ['Mer de Chine', 114, 13, 3], ['Golfe du Mexique', -90, 25, 3.5],
  ['Mer des Caraïbes', -75, 14.5, 3.5], ['Mer d\'Arabie', 63, 14, 3.5], ['Golfe de Guinée', 2, 1, 4],
  ['Mer du Nord', 3, 56, 5], ['Mer Rouge', 38, 20.5, 6], ['Golfe Persique', 51.5, 27.4, 7], ['Mer de Tasman', 160, -38, 4],
  ['Golfe du Bengale', 88, 14, 4], ['Mer du Japon', 135, 40, 5], ['Mer Baltique', 19, 57, 5], ['Océan Austral', 40, -55, 0],
];
const REACH = { ocean: 200, sea: 70 }; // jusqu'où un nom s'écarte de sa place, en px d'écran

const clash = (b, boxes) => boxes.some((o) => b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1);
// Écarts essayés, du plus proche au plus lointain (monter ou descendre compte double : un nom est large et bas).
const SHIFTS = [];
for (let dy = -90; dy <= 90; dy += 10) for (let dx = -200; dx <= 200; dx += 20) SHIFTS.push([dx, dy]);
SHIFTS.sort((p, q) => Math.hypot(p[0], p[1] * 2) - Math.hypot(q[0], q[1] * 2));

// La place d'un nom : la sienne d'avant (kept, en degrés : elle suit le zoom), sinon la plus proche où il tient, à reach px
// d'écran au plus. fits(dx, dy) rend sa boîte, ou null. Rend { at, box } ou null.
function settle(kept, key, fits, reach, u, scale) {
  const old = kept.get(key), was = old && [old[0] * scale, old[1] * scale];
  let box = was && fits(...was), at = box && was;
  if (!box) for (const [dx, dy] of SHIFTS) {
    if (Math.hypot(dx, dy) * u > reach) break;
    box = fits(dx * u, dy * u);
    if (box) { at = [dx * u, dy * u]; break; }
  }
  if (!box) { kept.delete(key); return null; }
  kept.set(key, [at[0] / scale, at[1] / scale]);
  return { at, box };
}

// Les noms des mers sur le fond g, à l'encre donnée, là où ni un nom de port ou un pavillon (boxes) ni la terre ne les
// touche, ni l'eau noire des pirates (elle porte son propre nom). Rend toutes les places prises, les leurs comprises.
export function drawSeaNames(map, g, ink, boxes) {
  const zones = map.state && !map.bare ? activeZones(map.state) : [], m = fadeReach(map);
  const { scale } = map.view, u = mapSize().ui, taken = [...boxes], kept = (map.seaSpots ||= new Map());
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  map.eachCopy(() => {
    for (const [i, [name, lon, lat, from]] of SEAS.entries()) {
      if (scale < from) continue;
      const [x0, y0] = map.toScreen(lon, lat);
      if (x0 < -200 || x0 > map.w + 200 || y0 < -60 || y0 > map.h + 60) continue;
      const ocean = !from, px = Math.round((ocean ? 15 : scale > 6 ? 13 : 12) * u * 2) / 2, text = tr(name);
      g.font = `italic ${px}px PdaIcons, 'Libre Baskerville', Georgia, serif`;
      if ('letterSpacing' in g) g.letterSpacing = `${(ocean ? 3 : 1.6) * u}px`;
      const w = g.measureText(text).width / 2 + 6, h = px * 0.7;
      const fits = (dx, dy) => {
        const b = { x1: x0 + dx - w, x2: x0 + dx + w, y1: y0 + dy - h, y2: y0 + dy + h };
        if (clash(b, taken)) return null;
        for (let k = 0; k <= 8; k++) for (const y of [b.y1, y0 + dy, b.y2]) if (!map.atSea(b.x1 + ((b.x2 - b.x1) * k) / 8, y)) return null;
        for (let k = 0; k <= 8; k++) for (const y of [b.y1 - m, y0 + dy, b.y2 + m]) if (inDarkWater(zones, ...map.toWorld(b.x1 - m + ((b.x2 - b.x1 + 2 * m) * k) / 8, y))) return null;
        return b;
      };
      const spot = settle(kept, i, fits, (ocean ? REACH.ocean : REACH.sea) * u, u, scale);
      if (!spot) continue;
      g.fillText(text, x0 + spot.at[0], y0 + spot.at[1]);
      taken.push(spot.box);
    }
  });
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.textAlign = 'left';
  return taken;
}

// Les noms des pays (choix du propriétaire, 2026-12-22 : « let's add an option to remove or add country names » ; éteints
// au départ, ☰ → Affichage → Noms des pays) : les grands d'abord, les petits en zoomant. Ils passent après tout le reste :
// un nom s'écarte un peu sans que son milieu quitte la terre de son pays, ou ne s'écrit pas.
let countryNames = null;
export const countryNamesOn = () => (countryNames ??= readFlag(KEYS.countryNames, false));
export function setCountryNamesOn(v) { countryNames = !!v; writeFlag(KEYS.countryNames, countryNames); }
const COUNTRY = { from: 70, reach: 0.3 }; // côté du pays à l'écran (px) à partir duquel il est nommé ; écart permis, en part de ce côté
const BY_SIZE = [...COUNTRIES].sort((a, b) => b.a - a.a);
// ink : [encre, liseré] (LAND_INK, ui/mapstyle.js).
export function drawCountryNames(map, g, [ink, halo], font, boxes) {
  if (!countryNamesOn()) return;
  const { scale } = map.view, u = mapSize().ui, taken = [...boxes], kept = (map.countrySpots ||= new Map()), px = Math.round(9.5 * u * 2) / 2;
  g.font = `700 ${px}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.fillStyle = ink; g.strokeStyle = halo; g.lineWidth = 2.5 * u;
  if ('letterSpacing' in g) g.letterSpacing = `${1.5 * u}px`;
  map.eachCopy(() => {
    for (const c of BY_SIZE) {
      const side = Math.sqrt(c.a) * scale;
      if (side < COUNTRY.from * u) break;
      const [x0, y0] = map.toScreen(c.x, c.y);
      if (x0 < -120 || x0 > map.w + 120 || y0 < -40 || y0 > map.h + 40) continue;
      const text = tr(c.n).toUpperCase(), w = g.measureText(text).width / 2 + 3 * u, h = px * 0.7;
      const fits = (dx, dy) => {
        const x = x0 + dx, y = y0 + dy, b = { x1: x - w, x2: x + w, y1: y - h, y2: y + h };
        return clash(b, taken) || map.atSea(x, y) || watersAt(c.x + dx / scale, c.y - dy / scale) !== c ? null : b;
      };
      const spot = settle(kept, c.n, fits, COUNTRY.reach * side, u, scale);
      if (!spot) continue;
      const x = x0 + spot.at[0], y = y0 + spot.at[1];
      g.strokeText(text, x, y); g.fillText(text, x, y);
      taken.push(spot.box);
    }
  });
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.textAlign = 'left';
  map.seaBoxes = taken.slice(boxes.length); // les vagues dessinées passent à côté (ui/mapsea.js)
}

// Un pavillon par zone de piraterie active et par récif (ui/mapreefs.js), planté dans la zone, en mer, là où ni lui ni le nom de la zone ne touchent un
// nom de port (boxes), ou le moins possible. Renvoie les places prises. sans : la police des noms.
export function placeZoneFlags(map, boxes, sans) {
  if (!map.state) return [];
  const pirates = placeFlags(map, activeZones(map.state), flagBoxes, boxes, sans);
  return [...pirates, ...placeFlags(map, flaggedReefs(map), reefBoxes, [...boxes, ...pirates], sans)];
}
function placeFlags(map, zones, boxesOf, boxes, sans) {
  const spots = (map.zoneSpots ||= new Map()), out = [], far = 36 * mapSize().ui;
  for (const z of zones) {
    const own = boxesOf(map, z, sans), at = (lon, lat) => { const [x, y] = map.toScreen(lon, lat); return own.map(([x1, y1, x2, y2]) => ({ x1: x + x1, y1: y + y1, x2: x + x2, y2: y + y2 })); };
    const room = (lon, lat) => {
      let d = far;
      for (const b of at(lon, lat)) for (const o of boxes) {
        const dx = Math.max(o.x1 - b.x2, b.x1 - o.x2), dy = Math.max(o.y1 - b.y2, b.y1 - o.y2);
        d = Math.min(d, dx < 0 && dy < 0 ? Math.max(dx, dy) : Math.hypot(Math.max(dx, 0), Math.max(dy, 0))); // négatif : ce qui déborde sur le nom
      }
      return d;
    };
    const old = spots.get(z.id);
    if (old && old.scale === map.view.scale && old.room <= room(old.lon, old.lat) + 1) { out.push(...at(old.lon, old.lat)); continue; }
    const [x, y] = map.toScreen(z.lon, z.lat);
    if (x < -300 || x > map.w + 300 || y < -300 || y > map.h + 300) { spots.delete(z.id); continue; }
    const lons = z.poly.map((p) => p[0]), lats = z.poly.map((p) => p[1]);
    const lon0 = Math.min(...lons), lat0 = Math.min(...lats), dLon = Math.max(...lons) - lon0, dLat = Math.max(...lats) - lat0;
    const [l, t, r, b] = own[0].map((v) => v / map.view.scale / 2), lonAt = z.lon - l - r, latAt = z.lat + t + b; // le milieu du pavillon, pas son pied, au point prévu
    let best = [z.lon, z.lat], score = -Infinity;
    for (let i = 0; i <= 16; i++) for (let j = 0; j <= 16; j++) {
      const lon = lon0 + (dLon * i) / 16, lat = lat0 + (dLat * j) / 16;
      if (!inPoly(lon, lat, z.poly) || !map.atSea(...map.toScreen(lon, lat))) continue;
      const s = room(lon, lat) - Math.hypot(lon - lonAt, lat - latAt) * 0.8;
      if (s > score) { score = s; best = [lon, lat]; }
    }
    spots.set(z.id, { lon: best[0], lat: best[1], scale: map.view.scale, room: Math.min(0, room(...best)) });
    out.push(...at(...best));
  }
  return out;
}

// Où poser l'étiquette d'une tempête (demi-largeur w, demi-hauteur h) : la première des places proposées qu'aucun nom ne prend,
// sinon celle qui en couvre le moins (sa force doit toujours se lire).
export function freeSpot(x, y, w, h, tries, boxes) {
  let best = tries[0], low = Infinity;
  for (const [dx, dy] of tries) {
    const b = { x1: x + dx - w, x2: x + dx + w, y1: y + dy - h, y2: y + dy + h }, hit = boxes.filter((o) => clash(b, [o]));
    if (!hit.length) return [x + dx, y + dy];
    const cover = hit.reduce((a, o) => a + (Math.min(b.x2, o.x2) - Math.max(b.x1, o.x1)) * (Math.min(b.y2, o.y2) - Math.max(b.y1, o.y1)), 0);
    if (cover < low) { low = cover; best = [dx, dy]; }
  }
  return [x + best[0], y + best[1]];
}
