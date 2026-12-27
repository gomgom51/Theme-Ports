// Calcule web/js/data/currents.js : les courants marins dessinés sur la carte (ui/mapcurrents.js). Pour chacun : son axe (longitude,
// latitude), adouci, et la place qu'il a de chaque côté avant la côte telle que la carte la dessine (data/world.js).
// Usage : node tools/build_currents.mjs   (quelques secondes ; à relancer après avoir changé un courant ici ou la carte)
// kn : force habituelle en nœuds ; est : ordre de grandeur choisi faute de chiffre publié ; half : demi-largeur en milles ; months : la
// moitié de l'année où il coule (la mousson renverse le courant de Somalie), toute l'année sinon.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LAND_DETAILED } from '../web/js/data/world.js';
import { inPoly } from '../web/js/sim/util.js';

const SOMALI = [[42.5, -2], [46, 1.5], [49, 5.5], [51.3, 9.5], [52.5, 12]], MONSOON = [[55, 11.4], [60, 11.5], [68, 9.5], [76, 6.6], [81, 5.2], [88, 5.6], [95, 6]];
const AXES = [
  // Pacifique
  { id: 'california', kn: 0.8, half: 130, pts: [[-128, 46], [-126.5, 41], [-124, 36.5], [-120.5, 32], [-117, 27.5], [-113.5, 22.5], [-113, 18.5]] },
  { id: 'humboldt', kn: 0.5, est: true, half: 150, pts: [[-76.5, -44], [-75, -37], [-73.6, -30], [-73, -23], [-77, -17], [-81, -10], [-84, -5]] },
  { id: 'alaska', kn: 0.6, est: true, half: 120, pts: [[-131, 49.5], [-134.5, 54], [-139.5, 57.7], [-146.5, 58.8], [-152.5, 56.8], [-160, 53.6], [-168, 51.6]] },
  { id: 'north_pacific', kn: 0.5, est: true, half: 200, pts: [[144.5, 35.6], [150, 36.5], [162, 38.5], [175, 41], [190, 42.5], [205, 43.5], [218, 44.8], [228, 46]] },
  { id: 'pacific_north_equatorial', kn: 0.4, half: 200, pts: [[-117, 14.5], [-135, 12.5], [-155, 11.5], [-175, 11.5], [-195, 12], [-215, 13], [-230, 14.5]] },
  { id: 'pacific_counter', kn: 0.8, est: true, half: 110, pts: [[134, 4.5], [150, 4.8], [170, 5.6], [190, 6.4], [215, 7], [240, 7.5], [265, 6.5]] },
  { id: 'pacific_south_equatorial', kn: 0.8, half: 210, pts: [[-90, -3.5], [-105, -3.8], [-125, -4], [-145, -4], [-165, -4.4], [-185, -5.5], [-198, -7]] },
  { id: 'kuroshio', kn: 2, half: 75, pts: [[122.3, 21.5], [122.8, 24.5], [125.5, 27.3], [128.8, 29.2], [131, 29.8], [132.6, 31], [135, 32.6], [139, 34], [143, 35.6], [150, 36.5], [157, 37.4]] },
  { id: 'oyashio', kn: 0.6, est: true, half: 90, pts: [[160, 51.5], [156, 48.5], [151, 45], [146.5, 42], [143.8, 39.5]] },
  { id: 'east_australian', kn: 2, half: 75, pts: [[154.3, -23.5], [154.2, -28], [153.4, -32], [151.9, -34.6], [150.6, -37.5]] },
  // Atlantique
  { id: 'gulf_stream', kn: 3, half: 75, pts: [[-85.6, 22.8], [-83.5, 24], [-81, 24.2], [-79.8, 25.6], [-79.7, 28], [-79, 30.5], [-77, 32.8], [-74.6, 35.2], [-70, 37.6], [-64, 39], [-57.5, 40.4]] },
  { id: 'north_atlantic', kn: 0.9, half: 160, pts: [[-69.5, 37.6], [-64, 39], [-54, 41], [-45, 44.5], [-32, 48.5], [-18, 50.5], [-9, 50]] },
  { id: 'norwegian', kn: 0.6, est: true, half: 90, pts: [[-6, 59], [1, 62], [6.5, 65], [11, 68.5], [17, 71], [27, 72]] },
  { id: 'labrador', kn: 0.6, half: 90, pts: [[-60.5, 60.5], [-57.5, 56.5], [-53.5, 53], [-50.5, 49], [-49, 45]] },
  { id: 'canary', kn: 0.4, est: true, half: 150, pts: [[-12, 40], [-13.5, 34.5], [-16.5, 28.5], [-19.5, 22], [-21.5, 17]] },
  { id: 'atlantic_north_equatorial', kn: 0.7, half: 180, pts: [[-23, 15.5], [-33, 14], [-43, 14], [-53, 15], [-60, 16.5]] },
  { id: 'atlantic_south_equatorial', kn: 0.6, half: 180, pts: [[3, -6], [-8, -5], [-19, -4.5], [-30, -4.5]] },
  { id: 'guiana', kn: 0.8, half: 90, pts: [[-34.5, -4.2], [-42, -0.5], [-48, 4.2], [-53, 7.8], [-58.5, 10.8]] },
  { id: 'caribbean', kn: 1.2, half: 90, pts: [[-61.5, 13], [-67, 13.3], [-73, 13.6], [-79, 15.2], [-83, 18], [-85.8, 21.2], [-86, 23.5], [-83.5, 24]] },
  { id: 'brazil', kn: 0.8, est: true, half: 90, pts: [[-34.3, -9], [-37.2, -15.5], [-39, -21.5], [-44.5, -26], [-48.5, -31], [-52.5, -36]] },
  { id: 'falkland', kn: 0.8, half: 90, pts: [[-63.5, -54], [-60.8, -49], [-58.8, -44], [-55.5, -39]] },
  { id: 'benguela', kn: 0.4, est: true, half: 130, pts: [[15.5, -34.5], [13.5, -29], [11.5, -23], [9, -17], [5.5, -11]] },
  // Océan Indien et Austral
  { id: 'agulhas', kn: 3, half: 75, pts: [[35.6, -24.5], [33.4, -28], [31.6, -30.6], [29, -33], [26, -34.6], [21.5, -35.6], [17.5, -36.5]] },
  { id: 'indian_south_equatorial', kn: 0.45, half: 180, pts: [[113, -12.5], [100, -12], [85, -12], [70, -12], [57, -12.5], [50.5, -11.5]] },
  { id: 'leeuwin', kn: 0.6, half: 75, pts: [[112.3, -21.5], [112.2, -26], [113.8, -31], [114.2, -34.8], [118.5, -35.8]] },
  { id: 'west_wind', kn: 0.5, est: true, half: 240, pts: [[-60, -57], [-20, -49], [20, -46], [60, -48], [100, -50], [140, -54], [180, -57], [220, -57], [260, -58], [285, -59]] },
  { id: 'somali_summer', kn: 3, half: 90, months: 'summer', pts: SOMALI },
  { id: 'somali_winter', kn: 2, half: 90, months: 'winter', pts: SOMALI.toReversed() },
  { id: 'monsoon_summer', kn: 0.6, half: 160, months: 'summer', pts: MONSOON },
  { id: 'monsoon_winter', kn: 1, half: 160, months: 'winter', pts: MONSOON.toReversed() },
];
const STEP = 1; // degrés entre deux points de l'axe
const SHORE = 0.35; // degrés laissés libres le long d'une côte

// La terre telle que la carte la dessine : anneaux en centièmes de degré, écrits en écarts.
const RINGS = LAND_DETAILED.split(';').map((s) => {
  const v = s.split(',').map(Number), pts = [];
  for (let i = 0, x = 0, y = 0; i < v.length; i += 2) { x += v[i]; y += v[i + 1]; pts.push([x / 100, y / 100]); }
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { pts, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
});
const onLand = (lon, lat) => [-360, 0, 360].some((k) => RINGS.some((r) => lon + k > r.x0 && lon + k < r.x1 && lat > r.y0 && lat < r.y1 && inPoly(lon + k, lat, r.pts)));

// Une courbe qui passe par tous les points, puis un point tous les STEP degrés.
function smooth(pts) {
  const P = [pts[0], ...pts, pts.at(-1)], line = [];
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 24; k++) {
    const t = k / 24, [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    line.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  line.push(pts.at(-1));
  const cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const n = Math.max(8, Math.round(cum.at(-1) / STEP));
  return Array.from({ length: n + 1 }, (_, k) => {
    const d = (cum.at(-1) * k) / n; let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return [0, 1].map((j) => line[i - 1][j] + (line[i][j] - line[i - 1][j]) * t);
  });
}
// La place d'un côté de l'axe, point par point, puis arrondie : le courant se resserre avant un cap, pas dessus.
function room(axis, half, side) {
  const free = axis.map(([x, y], i) => {
    const a = axis[Math.max(0, i - 1)], b = axis[Math.min(axis.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * side, ny = ((b[0] - a[0]) / l) * side;
    let d = 0;
    while (d < half && !onLand(x + nx * (d + SHORE), y + ny * (d + SHORE))) d += 0.1;
    return Math.min(d, half);
  });
  const near = (v, i, f) => f(v.slice(Math.max(0, i - 3), i + 4)), tight = free.map((_, i) => near(free, i, (w) => Math.min(...w)));
  return tight.map((_, i) => near(tight, i, (w) => w.reduce((a, b) => a + b) / w.length));
}

const out = AXES.map(({ id, kn, months, half, pts }) => {
  const axis = smooth(pts), l = room(axis, (half / 60) * 0.95, 1), r = room(axis, (half / 60) * 0.95, -1), dry = axis.filter(([x, y]) => onLand(x, y));
  if (dry.length) { console.error(`${id} : l'axe passe sur la terre`, dry[0]); process.exitCode = 1; }
  return { id, kn, ...(months && { months }), line: axis.flatMap(([x, y], i) => [x, y, l[i], r[i]].map((v) => Math.round(v * 100))) };
});
const file = fileURLToPath(new URL('../web/js/data/currents.js', import.meta.url));
writeFileSync(file, `// Généré par tools/build_currents.mjs. Les courants marins de la carte (ui/mapcurrents.js) ; dans la simulation, seuls sim/trident/drift.js et ce qui s'y laisse porter les lisent.
// kn : force habituelle en nœuds ; months : la moitié de l'année où il coule (mai à octobre, novembre à avril), sinon toute l'année ;
// line : le long de l'axe, quatre nombres par point, en centièmes de degré : longitude, latitude, place à gauche, place à droite.
export const CURRENTS = [
${out.map((c) => JSON.stringify(c)).join(',\n')},
];
`);
console.log(out.length, 'courants,', out.reduce((n, c) => n + c.line.length / 4, 0), 'points');
