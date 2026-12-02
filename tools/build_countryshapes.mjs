// Construit web/js/data/countryshapes.js à partir de Natural Earth (domaine public), comme build_countries.mjs :
// le contour de chaque pays (anneaux simplifiés, entiers delta en 0,01°), pour la carte « Pays » (une couleur par
// pays). PAYS : entrées séparées par '|', chacune « index dans COUNTRIES:anneau;anneau… » ; VOISINS : paires de pays
// qui se touchent (« i-j », séparées par ','), pour que deux voisins n'aient jamais la même teinte.
// Usage : npm install && node tools/build_countryshapes.mjs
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
writeFileSync(OUT, `// Généré par tools/build_countryshapes.mjs depuis Natural Earth (domaine public). Ne pas modifier.
export const PAYS = '${out.join('|')}';
export const VOISINS = '${[...pairs].join(',')}';
`);
console.log(out.length, 'pays,', points, 'points,', pairs.size, 'paires de voisins ; manquants :', missed.join(', ') || 'aucun');
