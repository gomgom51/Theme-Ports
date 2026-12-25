// Le père Noël sur la carte (demande du propriétaire, 2026-12-23) : du 23 au 25 décembre, au calendrier de l'ordinateur,
// son traîneau vole au-dessus des terres, là où il fait vraiment nuit à cette heure, que la nuit soit affichée ou non
// (☰ → Affichage). C'est un décor : la simulation ne le lit jamais, et il reste chez lui quand les animations sont coupées
// (☰ → Animations). Un clic sur lui ou ses rennes (santaAt) : « Ho ho ho » et ses grelots (demande du propriétaire, même jour).
import { darkAt } from './mapambient.js';
import { mapSize } from './mapships.js';
import { reducedMotion } from './motion.js';

const SANTA = {
  days: [23, 25], // de décembre, compris
  pixel: 1.3, // taille d'un pixel de son dessin (× taille de l'interface, arrondie au pixel de l'écran)
  speed: 68, // pixels par seconde (× taille de l'interface), à tous les zooms
  alt: 15, // altitude : son ombre au sol, autant de pixels du dessin plus bas
  climb: 0.45, // pente la plus forte de l'attelage (radians)
  turn: 0.35, // secondes pour pivoter d'un côté à l'autre (une demi-volte : le double)
  trail: 105, // longueur de la traîne d'étincelles (pixels du dessin)
  lost: 12, // secondes à voler hors de la partie libre de l'écran (moins celles où on l'y voit) avant de repartir au bord de la vue
  rest: 3, // secondes entre deux vols
  fade: 1.2, // secondes pour paraître ou disparaître
};
const santaDays = (d = new Date()) => d.getMonth() === 11 && d.getDate() >= SANTA.days[0] && d.getDate() <= SANTA.days[1];

// Son plan de vol : des points à l'intérieur des terres et les étapes de l'un à l'autre, sans traverser de mer (sauf trois
// détroits : Gibraltar, le Bosphore et Béring).
const STOPS = {
  ala: [-153, 64], yuk: [-134, 62], yel: [-114, 61], edm: [-113, 53], win: [-98, 51.5], lab: [-73, 50], den: [-106, 40], chi: [-91, 41], atl: [-84, 34.5], dal: [-98, 33], mex: [-102, 22],
  bog: [-72, 4.5], man: [-61, -4], lim: [-74, -11], bra: [-48, -13], paz: [-64, -18], sao: [-51, -21.5], bue: [-62, -33], pat: [-69, -45],
  mad: [-4, 40.3], par: [2.5, 47], mun: [11, 49], war: [21, 52], buc: [25.5, 45.5], kie: [32, 50], mos: [39, 56], sib: [60, 57], nov: [82, 56], kra: [97, 60], yak: [126, 63], mag: [150, 65], cho: [172, 67],
  ist: [28, 41.8], ank: [34, 39.3], bag: [43.5, 34], teh: [56, 34], riy: [45, 24], tas: [66, 41], alm: [77, 45], ula: [104, 47.5], har: [125, 47], bei: [113, 40], xia: [106, 34], kun: [102, 26], ban: [102, 17], ben: [85, 25], del: [76, 28], nag: [78, 19],
  fez: [-5, 32.5], tam: [4, 24], bam: [-6, 14], kan: [8, 11.5], tri: [17, 27], cha: [18, 14], cai: [27, 27], kha: [30, 15], add: [39, 8.5], nai: [36, -2], kis: [22, -2], lub: [27, -11], ang: [17, -12], zim: [28, -20], nam: [19, -22], joh: [26, -28],
  per: [120, -29], ali: [133, -24], dar: [132, -16], bri: [147, -25], syd: [146, -33],
};
const LEGS = [ // par continent
  'ala-yuk yuk-yel yuk-edm yel-edm yel-win edm-win edm-den win-lab win-chi lab-chi chi-den chi-atl den-dal dal-atl dal-mex den-mex',
  'bog-man bog-lim man-lim man-bra man-paz lim-paz paz-sao paz-bue bra-sao sao-bue bue-pat',
  'mad-par par-mun mun-war mun-buc war-kie war-mos buc-kie kie-mos mos-sib sib-nov nov-kra kra-yak yak-mag mag-cho cho-ala nov-alm sib-tas kra-ula ula-har har-yak ula-alm ula-bei har-bei bei-xia xia-ula xia-kun kun-ban kun-ben ben-del ben-nag nag-del del-tas tas-alm tas-teh teh-bag teh-del bag-ank bag-riy ank-ist ist-buc',
  'mad-fez fez-tam fez-bam tam-kan tam-tri bam-kan kan-cha cha-tri tri-cai cai-kha cha-kha kha-add add-nai nai-kis kis-ang kis-lub nai-lub lub-zim lub-ang ang-nam zim-joh zim-nam nam-joh cha-kis cai-bag',
  'per-ali per-syd ali-dar ali-bri ali-syd dar-bri bri-syd',
].flatMap((l) => l.split(' '));
const NEXT = {};
for (const leg of LEGS) { const [a, b] = leg.split('-'); (NEXT[a] ||= []).push(b); (NEXT[b] ||= []).push(a); }

const nearLon = (lon, ref) => lon + 360 * Math.round((ref - lon) / 360); // la même longitude, au plus près de ref
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const dark = (id) => darkAt(...STOPS[id]);
const seen = (map, lon, lat) => { const [x, y] = map.toScreen(lon, lat); return x > 0 && y > 0 && x < map.w && y < map.h && !map.covered(x, y); }; // sur la partie libre de la carte
const legSeen = (map, a, b) => [0.25, 0.5, 0.75, 1].some((k) => seen(map, STOPS[a][0] + (nearLon(STOPS[b][0], STOPS[a][0]) - STOPS[a][0]) * k, STOPS[a][1] + (STOPS[b][1] - STOPS[a][1]) * k));
// La direction d'une étape.
const way = (a, b) => { const x = nearLon(STOPS[b][0], STOPS[a][0]) - STOPS[a][0], y = STOPS[b][1] - STOPS[a][1], d = Math.hypot(x, y); return [x / d, y / d]; };
// Un nouveau vol : de préférence une étape qui entre dans la vue par son bord, prise juste avant ce bord. Le vol : les
// étapes (stops) et leurs longitudes continues (lons), la courbe (way) et sa longueur en degrés (len), où il en est (s),
// son opacité (a), son côté (dir : 1 vers la droite, −1 vers la gauche), sa pente, et si c'est la dernière étape (over).
function takeOff(map) {
  const legs = Object.keys(NEXT).filter(dark).flatMap((a) => NEXT[a].filter(dark).map((b) => [a, b]));
  if (!legs.length) return null;
  const inView = legs.filter(([a, b]) => legSeen(map, a, b)), enter = inView.filter(([a, b]) => !seen(map, ...STOPS[a]) && seen(map, ...STOPS[b]));
  const stops = pick(enter.length ? enter : inView.length ? inView : legs), f = { stops: [...stops], lons: [STOPS[stops[0]][0]], way: [], len: [0], i: 1, s: 0, a: 0, dir: Math.sign(way(...stops)[0]) || 1, slope: 0, over: false, away: 0 };
  plan(map, f);
  if (enter.length) {
    const M = 160 * mapSize().ui, i = f.way.findIndex(([lon, lat]) => { const [x, y] = map.toScreen(lon, lat); return x > -M && y > -M && x < map.w + M && y < map.h + M; });
    f.s = f.len[Math.max(0, i)];
  }
  return f;
}
// Prolonge le vol d'une étape : une courbe (Catmull-Rom) qui passe par chaque point du plan. Plus rien dans la nuit
// devant : c'est la fin du vol.
function plan(map, f) {
  const n = f.stops.length, last = f.stops[n - 1], ways = NEXT[last].filter((id) => dark(id) && !f.stops.slice(-4).includes(id));
  const from = f.stops[n - 2], [vx, vy] = way(from, last);
  // De préférence tout droit, plutôt vers l'est ou l'ouest que plein nord ou plein sud, et sans quitter la vue.
  const luck = ways.map((id) => { const [x, y] = way(last, id); return (1.15 + vx * x + vy * y) * (0.15 + Math.abs(x)) * (seen(map, ...STOPS[id]) ? 4 : 1); });
  if (ways.length) { let r = Math.random() * luck.reduce((a, b) => a + b, 0), i = 0; while (i < ways.length - 1 && (r -= luck[i]) > 0) i++; f.stops.push(ways[i]); }
  else f.over = true;
  const P = (i) => { const [lon, lat] = STOPS[f.stops[i]]; return [(f.lons[i] ??= nearLon(lon, f.lons[i - 1])), lat]; };
  const p1 = P(n - 2), p2 = P(n - 1), p0 = n > 2 ? P(n - 3) : [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]], p3 = f.over ? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]] : P(n);
  for (let i = f.way.length ? 1 : 0; i <= 40; i++) {
    const t = i / 40, at = [0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3)), e = f.way.at(-1);
    if (e) f.len.push(f.len.at(-1) + Math.hypot(at[0] - e[0], at[1] - e[1]));
    f.way.push(at);
  }
}
// Le point du vol à s degrés du départ, et son cap à l'écran (y vers le bas).
function along(f, s) {
  while (f.i < f.len.length - 1 && f.len[f.i] < s) f.i++; // il ne recule jamais
  const i = f.i;
  const [ax, ay] = f.way[i - 1], [bx, by] = f.way[i], k = (s - f.len[i - 1]) / (f.len[i] - f.len[i - 1] || 1);
  return { lon: ax + (bx - ax) * k, lat: ay + (by - ay) * k, th: Math.atan2(ay - by, bx - ax) };
}

// ---------- Le dessin ----------
const COAT = { near: ['#9a6238', '#c08a54', '#6a4024', '#f0e2c4', '#e8d2a0'], far: ['#774a2c', '#946840', '#54321e', '#c4b496', '#bca67a'] }; // robe, reflet, ombre, ventre, bois
const [FUR, FUR_HI, FUR_LO, CREAM, HORN] = COAT.near, STRAP = '#d8342a', GOLD = '#ffc93c', RED = '#cf2f28', RED_HI = '#ee5a48', RED_LO = '#8e1c1e', WOOL = '#fffaf0', SKIN = '#f0b890', SACK = '#7a5a34', SACK_HI = '#a07c48', INK = '#1c2030';
const sheets = new Map();
// Un dessin de w × h pixels, sans lissage : peint quatre fois plus grand, puis chaque pixel est vide ou prend la couleur la
// plus présente. shade : le même, en ombre.
function sprite(key, w, h, paint) {
  const known = sheets.get(key);
  if (known) return known;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const K = 4, big = document.createElement('canvas'); big.width = w * K; big.height = h * K;
  const b = big.getContext('2d', { willReadFrequently: true });
  b.translate(w * K / 2, h * K / 2); b.scale(K, K); paint(b);
  const src = b.getImageData(0, 0, w * K, h * K).data, g = c.getContext('2d'), out = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // la couleur la plus présente dans chaque pixel
    const n = new Map(); let full = 0;
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const o = ((y * K + j) * w * K + x * K + i) * 4; if (src[o + 3] < 128) continue; full++; const v = (src[o] >> 3 << 16) | (src[o + 1] >> 3 << 8) | (src[o + 2] >> 3); const e = n.get(v) || [0, o]; e[0]++; n.set(v, e); }
    if (full < K * K * 0.38) continue;
    const o = [...n.values()].sort((p, q) => q[0] - p[0])[0][1], d = (y * w + x) * 4;
    out.data[d] = src[o]; out.data[d + 1] = src[o + 1]; out.data[d + 2] = src[o + 2]; out.data[d + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const shade = document.createElement('canvas'), q = shade.getContext('2d');
  shade.width = w; shade.height = h; q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#060a18'; q.fillRect(0, 0, w, h);
  const s = { c, shade };
  sheets.set(key, s);
  return s;
}
const oval = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const box = (g, x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

// De profil, tournés vers la droite ; y = 0 : le milieu du corps.
function deerSide(g, f, lead, far) {
  const [FUR, FUR_HI, FUR_LO, CREAM, HORN] = far ? COAT.far : COAT.near;
  const w = f / 4 * 6.283;
  const leg = (x, ph, c) => { const a = Math.sin(w + ph) * 0.95, kx = x + Math.sin(a) * 3.4, ky = 2 + Math.cos(a) * 3.4, b = a - (x < 0 ? -0.5 : 0.6) * Math.max(0, Math.cos(w + ph)); line(g, c, 1.5, [x, 1.5], [kx, ky], [kx + Math.sin(b) * 3.4, ky + Math.cos(b) * 3.4]); };
  leg(4, 0.7, FUR_LO); leg(-5, 3.6, FUR_LO);
  oval(g, -0.6, 0, 6.8, 3.1, FUR); oval(g, -0.6, -1.4, 5.6, 1.2, FUR_HI); oval(g, 0, 2.3, 4.2, 0.9, CREAM); oval(g, -7.4, -1.8, 1.4, 1.2, CREAM);
  line(g, FUR, 3.4, [4.6, -1], [8, -6]); line(g, CREAM, 1.2, [6.6, 0], [8.8, -3.8]); oval(g, 10, -7.4, 2.8, 1.8, FUR, 0.25); oval(g, 12.6, -6.6, 1.2, 1.1, lead ? '#ff3a2a' : INK); line(g, FUR_HI, 1.2, [7.4, -8.2], [5.6, -8.6]); oval(g, 10.2, -8, 0.55, 0.55, INK);
  line(g, HORN, 1.1, [8.4, -9], [7, -12.4], [8.4, -15]); line(g, HORN, 1.1, [7, -12.4], [4.6, -13.8]); line(g, HORN, 1.1, [9.6, -9], [10.6, -12], [12.6, -13.6]); line(g, HORN, 1, [7.6, -11], [9, -12]);
  leg(4, 0, FUR); leg(-5, 2.9, FUR);
  line(g, STRAP, 1.5, [3.6, -3], [4, 2.6]); line(g, STRAP, 1.1, [-6, -1], [4, -0.6]); oval(g, 4, 0.4, 0.95, 0.95, GOLD);
}
function sledSide(g) {
  line(g, GOLD, 1.5, [-13, 9.5], [10, 9.5], [14, 7.6], [15, 4.6], [13, 3.2]); line(g, GOLD, 1.2, [-8, 9], [-8, 5]); line(g, GOLD, 1.2, [6, 9], [6, 5]);
  oval(g, -7.4, -5, 6, 6.4, SACK); oval(g, -8.4, -6.4, 3.8, 3.8, SACK_HI); box(g, -8, -14, 4.4, 4.6, '#3f9a5a'); line(g, GOLD, 0.9, [-5.8, -14], [-5.8, -9.4]); box(g, -13, -11.4, 4, 4, '#3a72c4'); line(g, WOOL, 0.9, [-13, -9.4], [-9, -9.4]);
  oval(g, 1.6, -2.6, 4.2, 5, RED); oval(g, 0.6, -3.8, 2, 3, RED_HI);
  oval(g, 2.8, -9.4, 2.7, 2.6, SKIN); oval(g, 3.8, -7.2, 2.9, 2.6, WOOL); oval(g, 4.6, -9.2, 0.5, 0.5, INK);
  g.fillStyle = RED; g.beginPath(); g.moveTo(-0.6, -10.6); g.lineTo(5.6, -11.4); g.quadraticCurveTo(2.6, -16.6, -2.4, -14.4); g.fill(); line(g, WOOL, 1.7, [-0.4, -10.8], [5.4, -11.5]); oval(g, -3, -13.8, 1.3, 1.3, WOOL);
  g.fillStyle = RED_LO; g.beginPath(); g.moveTo(-14.5, -5); g.quadraticCurveTo(-13, 6.4, -8, 6.4); g.lineTo(9, 6.4); g.quadraticCurveTo(13, 5.4, 12.6, -2); g.quadraticCurveTo(9.4, 1.4, 4, 0.4); g.quadraticCurveTo(-6, 0.6, -14.5, -5); g.fill();
  g.fillStyle = RED; g.beginPath(); g.moveTo(-13.6, -3.4); g.quadraticCurveTo(-12, 4.6, -8, 4.6); g.lineTo(8.6, 4.6); g.quadraticCurveTo(11.4, 4, 11.6, 0); g.quadraticCurveTo(9, 2.4, 4, 1.8); g.quadraticCurveTo(-6, 1.8, -13.6, -3.4); g.fill();
  line(g, GOLD, 1.1, [-14.5, -5], [-6, 0.2], [4, 0.6], [9, 0.8], [12.6, -2]);
  line(g, RED, 2.2, [2.6, -3.6], [7.6, -3.4]); oval(g, 8.6, -3.6, 1.3, 1.2, WOOL);
}

// L'attelage, en pixels du dessin : le traîneau, deux paires de rennes, puis celui au nez rouge, chacun à sa distance.
const SLED = [36, 32], DEER = [32, 34], ROWS = [27, 45, 63], NOSE = [12.6, -6.6], HANDS = [9, -3.6];
const TOUCH = { back: -17, front: 78, half: 16 }; // ce qui se clique : de l'arrière du traîneau au nez rouge, et de part et d'autre

// L'attelage est-il sous ce point de l'écran ? spots : ses copies dessinées à la dernière image (il se cache sur la carte
// nue et derrière les contrats d'un navire).
export const santaAt = (map, x, y) => !map.bare && !map.offers && !!map.santa?.spots?.some(([x0, y0, k, side, slope]) => {
  const dx = (x - x0) * side, dy = y - y0, along = dx * Math.cos(slope) + dy * Math.sin(slope), across = dy * Math.cos(slope) - dx * Math.sin(slope);
  return along > TOUCH.back * k && along < TOUCH.front * k && Math.abs(across) < TOUCH.half * k;
});

export function drawSanta(map, g) {
  if (reducedMotion() || !santaDays()) { map.santa = null; return; }
  const now = performance.now() / 1000, u = mapSize().ui, scale = map.view.scale, dt = Math.min(0.1, now - (map.santa?.at ?? now));
  let f = map.santa;
  if (!f || (f.done && now > f.done + SANTA.rest)) f = map.santa = takeOff(map) || { done: now };
  f.at = now;
  f.spots = [];
  if (f.done) return;
  f.s += (SANTA.speed * u * dt) / scale;
  while (!f.over && f.len.at(-1) < f.s) plan(map, f);
  const p = along(f, f.s), left = ((f.len.at(-1) - f.s) * scale) / (SANTA.speed * u), ease = (v, to, sec) => v + Math.max(-dt / sec, Math.min(dt / sec, to - v));
  f.a = ease(f.a, f.over && left < SANTA.fade ? 0 : 1, SANTA.fade);
  // De profil, l'attelage ne grimpe que doucement ; plein nord ou plein sud, il garde son côté ; un demi-tour se fait en pivotant.
  const side = Math.abs(Math.cos(p.th)) > 0.15 ? Math.sign(Math.cos(p.th)) : Math.sign(f.dir);
  f.dir = ease(f.dir, side, SANTA.turn) || 0.01 * side;
  f.slope = ease(f.slope, Math.max(-SANTA.climb, Math.min(SANTA.climb, Math.sin(p.th) * 0.7)), 1.6);
  const k = Math.max(1, Math.round(SANTA.pixel * u * map.dpr * Math.min(2, map.shipZ) ** 0.6)) / map.dpr, M = 200 * k;
  let shown = false, free = false; // dessiné ; en vue, sans panneau devant
  map.eachCopy(() => {
    const [x, y] = map.toScreen(p.lon, p.lat);
    if (x < -M || y < -M || x > map.w + M || y > map.h + M) return;
    shown = true;
    free ||= x > 0 && y > 0 && x < map.w && y < map.h && !map.covered(x, y);
    if (f.a > 0.3) f.spots.push([x, y, k, side, f.slope]);
    paintTeam(g, map.dpr, x, y, k, now, f);
  });
  f.away = Math.max(0, f.away + (free ? -dt : dt));
  if (f.over && left <= 0) f.done = now;
  else if (f.away > SANTA.lost && !shown) f.done = now - SANTA.rest; // perdu de vue : il repart aussitôt
}

// L'attelage autour du traîneau, au point (x0, y0) de l'écran ; k : un pixel du dessin.
function paintTeam(g, dpr, x0, y0, k, now, { a, dir, slope }) {
  const snap = (v) => Math.round(v / k) * k, lift = (SANTA.alt + Math.sin(now * 1.7) * 1.5) * k;
  const spot = (d) => [x0 + dir * d * k * Math.cos(slope), y0 + d * k * Math.sin(slope)], beat = (i) => Math.floor(now * 9 + i * 1.3) % 4;
  const team = [], reins = [], add = (key, size, x, y, paint) => team.push({ key, size, x, y, paint });
  ROWS.forEach((d, i) => {
    const lead = i === ROWS.length - 1, [x, y] = spot(d), sway = Math.sin(now * 5 + i * 1.4) * 0.8 * k, near = beat(i), far = beat(i + 2);
    if (!lead) add(`far${far}`, DEER, x + 4 * k * dir, y - 4 * k + sway, (b) => deerSide(b, far, false, true));
    add(lead ? `lead${near}` : `deer${near}`, DEER, x, y + sway, (b) => deerSide(b, near, lead, false));
    reins.push([x, y + sway]);
  });
  add('sled', SLED, x0, y0, sledSide);
  const put = ({ key, size: [w, h], x, y, paint }, shade) => {
    const flat = shade ? 0.45 : 1; // l'ombre s'écrase sur le sol
    g.save(); g.translate(snap(x), snap(y)); g.scale(dir, 1);
    g.drawImage(sprite(key, w, h, paint)[shade ? 'shade' : 'c'], (-w / 2) * k, (-h / 2) * k * flat, w * k, h * k * flat);
    g.restore();
  };
  const glow = (x, y, R, rgb, o) => {
    const w = g.createRadialGradient(x, y, 0, x, y, R);
    w.addColorStop(0, `rgba(${rgb},${o})`); w.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = w; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
  };
  g.save();
  g.imageSmoothingEnabled = false;
  g.globalAlpha = 0.34 * a;
  for (const p of team) put({ ...p, x: p.x + 6 * k, y: p.y + lift + 12 * k }, true);
  // Sa lanterne, puis la traîne : un voile de lumière, et des étincelles d'or et de neige qui s'éteignent en tombant.
  g.globalAlpha = a; g.globalCompositeOperation = 'lighter';
  glow(x0, y0, 40 * k, '255,190,90', 0.42);
  for (let i = 0; i < 9; i++) { const [x, y] = spot(-14 - i * 9); glow(x, y + i * k * 0.5, (9 - i * 0.5) * k, '255,200,90', 0.26 * (1 - i / 9)); }
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 80; i++) {
    const h1 = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1), h2 = (Math.sin(i * 12.9898) * 24634.6345) % 1, life = (now * 0.55 + h1) % 1, twinkle = 0.55 + 0.45 * Math.sin(now * 11 + i * 2.4);
    const [x, y] = spot(-12 - life * SANTA.trail), X = snap(x), Y = snap(y + (h2 * (4 + life * 7) + life * life * 9) * k);
    g.globalAlpha = a * (1 - life) * twinkle; g.fillStyle = i % 3 ? '#ffd24a' : '#ffffff';
    g.fillRect(X, Y, k, k);
    if (i % 4 === 0 && twinkle > 0.7) { g.fillRect(X - k, Y, 3 * k, k); g.fillRect(X, Y - k, k, 3 * k); } // une étoile
  }
  g.globalAlpha = a;
  g.strokeStyle = '#e8b04a'; g.lineWidth = Math.max(1 / dpr, 0.7 * k); g.beginPath(); // les rênes
  for (const [x, y] of reins) { g.moveTo(x0 + HANDS[0] * k * dir, y0 + HANDS[1] * k); g.lineTo(x + 4 * k * dir, y); }
  g.stroke();
  for (const p of team) put(p);
  g.globalCompositeOperation = 'lighter';
  const [rx, ry] = reins.at(-1);
  glow(rx + NOSE[0] * k * dir, ry + NOSE[1] * k, 9 * k, '255,70,50', 0.75 + 0.2 * Math.sin(now * 6));
  g.restore();
}

/**
 * Un renne de l'attelage, au galop, de profil : son corps au point (x, y), en pixels de l'écran (sans transformation).
 * k : un pixel du dessin ; side : 1 vers la droite, -1 vers la gauche ; step : son pas ; far : du côté le plus loin.
 */
export function drawDeer(g, x, y, k, side, step, far) {
  const f = ((step % 4) + 4) % 4, [w, h] = DEER;
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(side, 1); g.imageSmoothingEnabled = false;
  g.drawImage(sprite(`${far ? 'far' : 'deer'}${f}`, w, h, (b) => deerSide(b, f, false, far)).c, (-w / 2) * k, (-h / 2) * k, w * k, h * k);
  g.restore();
}
