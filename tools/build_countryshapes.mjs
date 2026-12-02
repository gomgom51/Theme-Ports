// Construit web/js/data/countryshapes.js à partir de Natural Earth (domaine public), comme build_countries.mjs :
// le contour de chaque pays (anneaux simplifiés, entiers delta en 0,01°), pour la carte politique (une couleur par
// pays). PAYS : entrées séparées par '|', chacune « index dans COUNTRIES:anneau;anneau… » ; VOISINS : paires de pays
// qui se touchent (« i-j », séparées par ','), pour que deux voisins n'aient jamais la même teinte ; LITIGES : les
// territoires disputés (anneaux séparés par ';'), peints en neutre par-dessus les pays (choix du propriétaire,
// 2026-12-02 : la carte ne prend pas parti).
// Territoires disputés : la couche « breakaway and disputed areas » de Natural Earth (Crimée, Donbass, Cachemire,
// Aksai Chin, Arunachal Pradesh, Sahara occidental, Chypre du Nord, Somaliland, Abkhazie, Ossétie du Sud,
// Transnistrie, plateau du Golan, Kouriles, Abyei, triangle d'Ilemi…), sauf ce qui n'est plus disputé (Haut-Karabagh,
// rendu à l'Azerbaïdjan en 2023) ou une revendication en sommeil (Sabah). Kosovo, Taïwan et Palestine, pays à part
// entière dans Natural Earth, passent en neutre par leur code (DISPUTED dans data/alliances.js).
// Usage : npm install, puis télécharger ne_50m_admin_0_breakaway_disputed_areas.geojson (dépôt GitHub
// nvkelso/natural-earth-vector, dossier geojson) et : node tools/build_countryshapes.mjs <ce fichier>
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { COUNTRIES } from '../web/js/data/countries.js';

const require = createRequire(import.meta.url);
const topojson = require('topojson-client');
const iso = require('i18n-iso-countries');
const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, '..', 'web', 'js', 'data', 'countryshapes.js');
const src = readFileSync(path.join(here, 'build_countries.mjs'), 'utf8');
// Mêmes outils que build_countries.mjs (déroulé des anneaux autour de l'antiméridien, simplification, codage).
const grab = (name) => src.slice(src.indexOf(`function ${name}(`), src.indexOf('\n}\n', src.indexOf(`function ${name}(`)) + 2);
const { unwrapRing, simplify, encodeLine } = new Function(`${grab('unwrapRing')}${grab('simplify')}${grab('encodeLine')}return { unwrapRing, simplify, encodeLine };`)();

const SKIP = new Set(['Artsakh', 'North Borneo']); // plus disputé, ou revendication en sommeil
if (!process.argv[2]) { console.error('Usage : node tools/build_countryshapes.mjs ne_50m_admin_0_breakaway_disputed_areas.geojson'); process.exit(1); }
const disputed = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const topo = JSON.parse(readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'));
// Index dans COUNTRIES : par code ISO (premier rang si le code revient), sinon par nom (Kosovo, Somaliland…).
const byCode = new Map();
COUNTRIES.forEach((c, i) => { const k = c.c || c.n; if (!byCode.has(k)) byCode.set(k, i); });
const shared = new Map(); // sommet exact → pays qui le portent (les frontières communes partagent leurs sommets)
const out = [];
let points = 0, missed = [];
for (const f of topojson.feature(topo, topo.objects.countries).features) {
  const a2 = f.id ? iso.numericToAlpha2(f.id) : null;
  const i = byCode.get(a2 || f.properties?.name);
  if (i == null || !f.geometry) { missed.push(f.properties?.name); continue; }
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const rings = [];
  for (const poly of polys) {
    for (const [x, y] of poly[0]) {
      const k = `${x.toFixed(4)},${y.toFixed(4)}`;
      (shared.get(k) || shared.set(k, new Set()).get(k)).add(i);
    }
    const r = simplify(unwrapRing(poly[0]), 0.03); // contour extérieur seulement : les enclaves se peignent par-dessus
    if (r.length < 4) continue;
    points += r.length;
    rings.push(encodeLine(r));
  }
  if (rings.length) out.push(`${i}:${rings.join(';')}`);
}
const pairs = new Set();
for (const set of shared.values()) {
  const v = [...set].sort((a, b) => a - b);
  for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) pairs.add(`${v[a]}-${v[b]}`);
}
const litiges = [], kept = [];
for (const f of disputed.features) {
  const name = f.properties.BRK_NAME;
  if (SKIP.has(name) || !f.geometry) continue;
  kept.push(name);
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const poly of polys) {
    const r = simplify(unwrapRing(poly[0]), 0.02);
    if (r.length >= 4) litiges.push(encodeLine(r));
  }
}
writeFileSync(OUT, `// Généré par tools/build_countryshapes.mjs depuis Natural Earth (domaine public). Ne pas modifier.
export const PAYS = '${out.join('|')}';
export const VOISINS = '${[...pairs].join(',')}';
export const LITIGES = '${litiges.join(';')}';
`);
console.log(out.length, 'pays,', points, 'points,', pairs.size, 'paires de voisins ; manquants :', missed.join(', ') || 'aucun');
console.log('territoires disputés :', kept.join(', '));
