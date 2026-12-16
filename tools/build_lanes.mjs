// Pré-calcule les routes habituelles (ui/seamap.js) : la couleur d'une région tenue suit les routes que prennent les
// navires entre deux ports, pas un halo autour des ports (choix du propriétaire, 2026-12-17).
// Pour chaque paire de ports (canaux ouverts), la route lissée du jeu (sim/routing.js, celle que suivent les navires)
// est tracée sur une grille de 0,5° ; chaque case garde le nombre de routes qui la traversent, à partir de MIN.
// Usage : node tools/build_lanes.mjs   (à relancer après une modification des ports ou de la carte)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Router } from '../web/js/sim/routing.js';
import { PORT_IDS } from '../web/js/data/ports.js';

const CELL = 2, W = 360 * CELL, H = 180 * CELL, MIN = 15;
const router = new Router();
const count = new Uint16Array(W * H);
for (let i = 0; i < PORT_IDS.length; i++) for (let j = i + 1; j < PORT_IDS.length; j++) {
  const route = router.route(PORT_IDS[i], PORT_IDS[j]);
  if (!route) continue;
  const cells = new Set(), pts = route.points;
  for (let s = 1; s < pts.length; s++) {
    const [x1, y1] = pts[s - 1], [x2, y2] = pts[s];
    const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * CELL * 3) + 1;
    for (let k = 0; k <= n; k++) {
      const lon = x1 + ((x2 - x1) * k) / n, lat = y1 + ((y2 - y1) * k) / n;
      const x = ((Math.floor((lon + 180) * CELL) % W) + W) % W, y = Math.min(H - 1, Math.max(0, Math.floor((90 - lat) * CELL)));
      cells.add(y * W + x);
    }
  }
  for (const c of cells) count[c] = Math.min(65535, count[c] + 1);
}
// Codage : pour chaque case retenue, l'écart depuis la précédente puis le nombre de routes, en entiers variables (7 bits
// par octet), le tout en base 64.
const bytes = [];
const varint = (v) => { while (v >= 128) { bytes.push((v & 127) | 128); v >>>= 7; } bytes.push(v); };
let prev = -1, kept = 0;
for (let c = 0; c < W * H; c++) {
  if (count[c] < MIN) continue;
  varint(c - prev); varint(count[c]);
  prev = c; kept++;
}
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'web', 'js', 'data', 'lanes.js');
writeFileSync(out, `// Généré par tools/build_lanes.mjs. Les routes habituelles entre ports : sur une grille de 1/${CELL} degré (${W} × ${H}, ligne par
// ligne depuis le nord-ouest), chaque case traversée par au moins ${MIN} routes, codée « écart depuis la case précédente,
// nombre de routes » en entiers variables, en base 64 (lu par ui/seamap.js).
export const LANES = { cell: ${CELL}, min: ${MIN}, data: '${Buffer.from(bytes).toString('base64')}' };
`);
console.log('wrote', out, kept, 'cells');
