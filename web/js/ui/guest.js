// Un portrait dessiné à la volée, sans pixels, net à toutes les tailles et le même dans tous les styles de visages.
//   const g = guest({ at, ships });     une visite ; à garder tant qu'elle dure
//   ctx.drawImage(g.draw(t, side, bye), x, y, w, w);
// at { lon, lat } (facultatif) : le lieu où part l'onde vers t = 9 s ; le monde est tourné pour qu'il soit alors dans la forme.
// ships (facultatif) : [{ lon, lat, trail }] ou une fonction qui le rend ; trail : [[lon, lat], …] derrière le navire, du plus près au plus loin.
// t : secondes depuis son arrivée (il lui faut ARRIVE secondes pour être là) ; side : côté de la toile en vrais pixels (taille à
// l'écran × pixelRatio()) ; bye : l'instant où il commence à partir (il met LEAVE secondes). La toile rendue est réutilisée.
// sunrise (facultatif) : la seconde où le jour commence à traverser la forme ; bright : ce qu'on ajoute de lumière au dedans (0 : rien).
// loadGuest(side) la prépare d'avance (un quart de seconde sans carte graphique).
import { LAND_DETAILED } from '../data/world.js';
import { PORTS } from '../data/ports.js';

const TAU = Math.PI * 2, TURN = 64, SCALE = 1.02, WORLD = 360 * SCALE, START = 0.545; // TURN : secondes pour un tour ; START : ce qu'on voit à l'arrivée, sans lieu demandé
export const ARRIVE = 3.6, LEAVE = 3;
// Le contour, dans un repère de 160.
const SHAPE = [[84.5, 23.7], [88.0, 24.0], [95.0, 27.0], [98.5, 30.0], [100.75, 33.0], [102.75, 36.0], [104.0, 39.0], [105.0, 42.0], [105.75, 45.0], [106.0, 48.0], [106.25, 51.0], [106.0, 54.0], [105.75, 57.0], [105.0, 60.0], [104.0, 63.0], [102.5, 66.0], [101.0, 69.0], [99.0, 72.0], [96.75, 75.0], [94.75, 78.0], [93.5, 81.0], [92.75, 84.0], [92.75, 87.0], [93.5, 90.0], [95.0, 93.0], [97.25, 96.0], [100.25, 99.0], [103.5, 102.0], [106.5, 105.0], [109.25, 108.0], [111.5, 111.0], [113.5, 114.0], [115.5, 117.0], [117.0, 120.0], [118.75, 123.0], [120.0, 126.0], [121.25, 129.0], [122.5, 132.0], [123.5, 135.0], [124.5, 138.0], [125.5, 141.0], [126.25, 144.0], [127.0, 147.0], [127.75, 150.0], [128.5, 153.0], [129.25, 156.0], [130.0, 159.0], [131.0, 162.0], [132.0, 165.0], [23.75, 165.0], [24.75, 162.0], [25.75, 159.0], [26.5, 156.0], [27.25, 153.0], [28.0, 150.0], [28.75, 147.0], [29.5, 144.0], [30.25, 141.0], [31.25, 138.0], [32.25, 135.0], [33.25, 132.0], [34.5, 129.0], [35.75, 126.0], [37.0, 123.0], [38.75, 120.0], [40.25, 117.0], [42.25, 114.0], [44.25, 111.0], [46.5, 108.0], [49.25, 105.0], [52.25, 102.0], [55.5, 99.0], [58.75, 96.0], [61.75, 93.0], [63.75, 90.0], [65.0, 87.0], [65.75, 84.0], [66.0, 81.0], [65.75, 78.0], [65.0, 75.0], [63.75, 72.0], [62.5, 69.0], [61.5, 66.0], [60.5, 63.0], [60.0, 60.0], [59.5, 57.0], [59.5, 54.0], [59.5, 51.0], [60.0, 48.0], [60.75, 45.0], [61.75, 42.0], [63.25, 39.0], [65.0, 36.0], [67.0, 33.0], [69.75, 30.0], [73.75, 27.0], [81.0, 24.0]];
const RINGS = LAND_DETAILED.split(';').map((r) => { const n = r.split(',').map(Number), out = []; let x = 0, y = 0; for (let i = 0; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; out.push([x / 100, y / 100]); } return out; });
const LIGHTS = Object.values(PORTS).map((p) => [p.lon, p.lat, p.size]);
const mapX = (lon) => (lon + 180) * SCALE, mapY = (lat) => 92 - lat; // repère de 160
const wrap = (x) => ((x % WORLD) + WORLD) % WORLD, clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const u = clamp(x); return u * u * u * (u * (6 * u - 15) + 10); };
const bump = (x, a, b, c, d) => ease((x - a) / (b - a)) - ease((x - c) / (d - c)); // monte de a à b, redescend de c à d
const dice = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
// ---------- Le monde, peint deux fois : la nuit, le jour ----------
function world(k, day, p) {
  const c = sheet(WORLD * k, 160 * k), g = c.getContext('2d'), fill = (a, b, d) => { const l = g.createLinearGradient(0, 10 * k, 0, 150 * k); l.addColorStop(0, a); l.addColorStop(0.5, b); l.addColorStop(1, d); return l; };
  g.lineJoin = 'round';
  if (day) { g.fillStyle = fill('#1b3f58', '#22566c', '#1a3c52'); g.fillRect(0, 0, c.width, c.height); }
  for (const [w, a] of [[8, 0.05], [4.5, 0.07], [2, 0.09]]) { g.strokeStyle = day ? `rgba(110,190,190,${a * 1.7})` : `rgba(70,104,158,${a})`; g.lineWidth = w * k; g.stroke(p); } // l'eau peu profonde
  g.fillStyle = day ? fill('#7c8c7c', '#77804f', '#5c6b48') : fill('#22365a', '#1c2e50', '#152440'); g.fill(p, 'evenodd');
  for (const [w, a] of [[1.1, 0.12], [0.3, 0.62]]) { g.strokeStyle = day ? `rgba(255,232,190,${a * 0.8})` : `rgba(168,186,214,${a})`; g.lineWidth = w * k; g.stroke(p); }
  return c;
}
function landPath(k) { const p = new Path2D(); for (const r of RINGS) for (const dx of [-WORLD, 0, WORLD]) { const X = r.map(([x]) => mapX(x) + dx); if (Math.max(...X) < -10 || Math.min(...X) > WORLD + 10) continue; r.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo']((mapX(x) + dx) * k, mapY(y) * k)); p.closePath(); } return p; }
function landOnly(k, p) { const c = sheet(WORLD * k, 160 * k), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fill(p, 'evenodd'); return c; }
function clouds(k) { // des grains de plus en plus fins, étirés d'ouest en est, qui se raccordent d'un bord à l'autre
  const c = sheet(WORLD * k, 160 * k), g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  for (const [n, a, sx] of [[14, 0.5, 1], [30, 0.36, 2], [64, 0.26, 3], [130, 0.18, 4]]) {
    const h = Math.round((n * 160) / WORLD * 1.7), d = sheet(n + 1, h), e = d.getContext('2d'), I = e.createImageData(n + 1, h);
    for (let y = 0; y < h; y++) for (let x = 0; x <= n; x++) { const v = dice((x % n) * 3.1 + y * 57.7 + sx * 991), i = (y * (n + 1) + x) * 4; I.data[i] = I.data[i + 1] = I.data[i + 2] = 255; I.data[i + 3] = 255 * v; }
    e.putImageData(I, 0, 0); g.globalAlpha = a; g.drawImage(d, 0.5, 0, n, h, 0, 0, c.width, c.height);
  }
  const I = g.getImageData(0, 0, c.width, c.height), D = I.data; for (let i = 3; i < D.length; i += 4) { const v = clamp((D[i] / 255 - 0.53) / 0.24); D[i - 3] = 236; D[i - 2] = 232; D[i - 1] = 226; D[i] = 255 * v * v * 0.62; } g.putImageData(I, 0, 0);
  return c;
}
function glow(k) {
  const c = sheet(24 * k, 24 * k), g = c.getContext('2d'), r = 12 * k, f = g.createRadialGradient(r, r, 0, r, r, r);
  for (const [s, v] of [[0, 'rgba(255,250,228,1)'], [0.045, 'rgba(255,232,170,1)'], [0.1, 'rgba(255,190,90,.55)'], [0.26, 'rgba(255,160,60,.16)'], [0.6, 'rgba(255,140,50,.035)'], [1, 'rgba(255,140,50,0)']]) f.addColorStop(s, v);
  g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); return c;
}

// ---------- La forme ----------
function outline(k, t, turn, push) { // elle respire, la tête suit `turn` (radians), et son bord ne tient pas tout à fait en place
  const breath = Math.sin((TAU * t) / 6.4), n = SHAPE.length;
  const P = SHAPE.map(([x, y], i) => {
    const w = turn * ease((100 - y) / 26), c = Math.cos(w), d = Math.sin(w), u = x - 79, v = y - 88, low = ease((y - 84) / 60), side = Math.sign(x - 79) * clamp(Math.abs(x - 79) / 6);
    let X = 79 + u * c - v * d, Y = 88 + u * d + v * c;
    X += side * (breath * (0.25 + 1.15 * low) + (0.3 + 2.2 * low) * (Math.sin(y * 0.11 - t * 0.7 + (side > 0 ? 2 : 0)) * 0.6 + Math.sin(y * 0.23 + t * 0.43) * 0.4)); Y -= breath * (0.55 - 0.2 * low); if (push) { const dx = X - push.x, dy = Y - push.y, d = Math.hypot(dx, dy) || 1, h = push.force * Math.sin(clamp((push.r - d + 9) / 26) * TAU) * (1 - 0.4 * clamp((push.r - d) / 20)); X += (dx / d) * h; Y += (dy / d) * h; } return [X, Y];
  }), at = (i) => P[(i + n) % n], p = new Path2D(); p.moveTo(P[0][0] * k, P[0][1] * k);
  for (let i = 0; i < n; i++) { const [q, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; p.bezierCurveTo((b[0] + (c[0] - q[0]) / 6) * k, (b[1] + (c[1] - q[1]) / 6) * k, (c[0] - (d[0] - b[0]) / 6) * k, (c[1] - (d[1] - b[1]) / 6) * k, c[0] * k, c[1] * k); }
  p.closePath(); return p;
}
function veil(mask, t, turn, push) { // où le monde se voit : il s'efface avant le bord ; en bas, comme une marée qui monte et descend
  const m = mask.getContext('2d'), side = mask.width, k = side / 160, tide = 5 * Math.sin((TAU * t) / 17); m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, side, side);
  m.filter = `blur(${1.5 * k}px)`; m.fillStyle = '#fff'; m.save(); m.translate(80 * k, 84 * k); m.scale(0.975, 0.975); m.translate(-80 * k, -84 * k); m.fill(outline(k, t, turn, push)); m.restore(); m.filter = 'none';
  m.globalCompositeOperation = 'destination-in'; const low = m.createLinearGradient(0, (98 + tide) * k, 0, (154 + tide) * k); low.addColorStop(0, '#fff'); low.addColorStop(1, 'transparent'); m.fillStyle = low; m.fillRect(0, 0, side, side);
}

// ---------- L'arrivée, le départ ----------
// Des lueurs trouvent chacune leur place sur une côte ; quand elles y sont, le monde est là. Au départ, elles repartent.
const COAST = []; { let run = 0; for (const r of RINGS) for (let i = 1; i < r.length; i++) { run += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); if (run > 7) { run = 0; COAST.push(r[i]); } } }
const made = new Map();
function parts(side) {
  if (!made.has(side)) { const k = side / 160, p = landPath(k); made.set(side, { k, mask: sheet(side / 2, side / 2), dot: glow(k), night: world(k, 0, p), day: world(k, 1, p), land: landOnly(k, p), sky: clouds(k), inside: sheet(side, side), tmp: sheet(side, side), cv: sheet(side, side) }); }
  return made.get(side);
}
export const loadGuest = (side = 320) => { parts(side); };

const FIRST = 9, EVERY = 21; // l'onde : la première, puis une toutes les EVERY secondes
export function guest({ at = null, ships = [], sunrise = 17, bright = 0 } = {}) {
  const spot = (lat) => { const y = mapY(lat); return y < 70 ? 92 : y < 90 ? 83 : 96; }; // où poser le lieu demandé, selon sa hauteur dans la forme
  const start = at ? wrap(mapX(at.lon) - spot(at.lat)) / WORLD - (FIRST + 1) / TURN : START;
  const view = (lon, t) => { const x = wrap(mapX(lon) - (start + t / TURN) * WORLD); return x > WORLD - 24 ? x - WORLD : x; };
  const fleet = () => (typeof ships === 'function' ? ships() : ships);
  const seen = new Map(), flocks = new Map();
  function surprise(t) {
    const n = Math.floor((t - FIRST + 1) / EVERY); if (n < 0) return null;
    if (!seen.has(n)) {
      const t0 = FIRST + n * EVERY, score = (p) => Math.hypot(view(p.lon, t0) - (n % 2 ? 58 : 98), (mapY(p.lat) - 78) * 1.2) + p.more;
      const all = [...LIGHTS.filter((p) => p[2] >= 3).map(([lon, lat]) => ({ lon, lat, more: 0 })), ...fleet().map((s) => ({ lon: s.lon, lat: s.lat, more: 14 }))];
      const { lon, lat } = n === 0 && at ? at : all.sort((a, b) => score(a) - score(b))[0]; seen.set(n, { t0, lon, lat, side: view(lon, t0) < 79 ? -1 : 1 });
    }
    const s = seen.get(n); return { ...s, u: t - s.t0 };
  }
  function flock(key, t0) {
    if (!flocks.has(key)) {
      const inside = (x, y) => (y < 74 ? Math.hypot((x - 84) / 21, (y - 50) / 26) < 1 : y > 90 && y < 134 && Math.abs(x - 79) < 12 + (y - 88) * 0.75), out = [];
      COAST.forEach(([lon, lat], i) => { if (inside(view(lon, t0), mapY(lat))) out.push({ lon, lat, a: dice(i) * TAU, far: 34 + dice(i + 0.3) * 62, wait: dice(i + 0.6), big: dice(i + 0.9) }); });
      flocks.set(key, out);
    }
    return flocks.get(key);
  }

  function draw(t, side = 320, bye = Infinity) {
    const { k, mask, dot, night, day, land, sky, inside, tmp, cv } = parts(side), g = cv.getContext('2d'), q = inside.getContext('2d'), m = tmp.getContext('2d');
    const shift = wrap((start + t / TURN) * WORLD), here = ease((t - 1.5) / 2.1) * (1 - ease((t - bye) / 1.7)), s = surprise(t), hit = s && s.t0 < bye - 1 ? s : null;
    const turn = hit ? hit.side * bump(hit.u, 0.5, 2, 6.2, 9) * (hit.side < 0 ? 15 : 7) * (Math.PI / 180) : 0;
    const hx = hit && view(hit.lon, t), hy = hit && mapY(hit.lat), wave = (j) => (hit ? 17 * Math.max(0, hit.u - j * 0.55) ** 0.92 : 0);
    const push = hit && hit.u > 0 && hit.u < 9 ? { x: hx, y: hy, r: wave(0), force: 2.4 * (1 - ease((hit.u - 1) / 7)) * clamp(hit.u * 2) } : null;
    const spread = (sh, c, more = 0) => { const x = wrap(shift + more); for (const dx of [0, WORLD]) c.drawImage(sh, (dx - x) * k, 0); };
    // le jour : une large bande de lumière, penchée comme la Terre, qui traverse la forme
    const cycle = 42, T = (t - sunrise) % cycle, sun = t < sunrise ? -1 : T / 19, cx = 232 - sun * 312, half = 36, tilt = (y) => (y - 80) * 0.38, lit = (x, y) => (sun < 0 || sun > 1 ? 0 : bump(x + tilt(y), cx - half - 22, cx - half + 14, cx + half - 14, cx + half + 22)), dawn = sun > 0 && sun < 1 ? bump(80, cx - half - 60, cx - half + 20, cx + half - 20, cx + half + 60) : 0;
    // le noir autour, et sa brume, qui prend un peu de l'aube
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#080b14'; g.fillRect(0, 0, side, side);
    for (const [x, y, rx, ry, a, v] of [[40, 62, 90, 34, 0.5, 1], [128, 88, 100, 30, 0.42, -1], [70, 26, 80, 22, 0.25, 2]]) {
      const c = [48 + 62 * dawn, 62 + 24 * dawn, 92 - 4 * dawn].map(Math.round).join(); g.save(); g.translate((x + 18 * Math.sin((TAU * t * v) / 40 + x)) * k, (y + 4 * Math.sin((TAU * t) / 23 + y)) * k); g.scale(rx * k, ry * k); const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, `rgba(${c},${a * (0.35 + 0.65 * here)})`); f.addColorStop(0.5, `rgba(${c},${a * 0.42 * (0.35 + 0.65 * here)})`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(-1, -1, 2, 2); g.restore();
    }
    // la forme : plus noire que le noir ; son bas se perd
    const low = g.createLinearGradient(0, 104 * k, 0, 160 * k); low.addColorStop(0, '#030409'); low.addColorStop(1, 'rgba(5,7,14,0)'); g.globalAlpha = here; g.fillStyle = low; g.fill(outline(k, t, turn, push));
    // dedans, la nuit
    const hue = 0.5 + 0.5 * Math.sin((TAU * t) / 31), deep = q.createRadialGradient(80 * k, 62 * k, 0, 80 * k, 80 * k, 84 * k); deep.addColorStop(0, `rgb(${14 - 4 * hue | 0},${26 + 8 * hue | 0},${48 + 2 * hue | 0})`); deep.addColorStop(0.55, `rgb(10,${19 + 5 * hue | 0},36)`); deep.addColorStop(1, '#050912');
    q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.fillStyle = deep; q.fillRect(0, 0, side, side); spread(night, q); q.globalAlpha = 0.07; spread(sky, q, t * 0.55); q.globalAlpha = 1;
    if (sun > 0 && sun < 1) { // le jour par-dessus, puis l'or et le rose de ses deux bords
      m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.clearRect(0, 0, side, side); spread(day, m); spread(sky, m, t * 0.55); m.globalCompositeOperation = 'destination-in';
      const band = (c, stops) => { const nx = 1 / Math.hypot(1, 0.38), ny = 0.38 * nx, a = (cx - half - 22 + 30.4) * nx, b = (cx + half + 22 + 30.4) * nx, l = c.createLinearGradient(a * nx * k, a * ny * k, b * nx * k, b * ny * k); stops.forEach(([o, v]) => l.addColorStop(o, v)); return l; };
      m.fillStyle = band(m, [[0, 'rgba(0,0,0,0)'], [0.1, 'rgba(0,0,0,.25)'], [0.22, 'rgba(0,0,0,.74)'], [0.78, 'rgba(0,0,0,.74)'], [0.9, 'rgba(0,0,0,.25)'], [1, 'rgba(0,0,0,0)']]); m.fillRect(0, 0, side, side); q.drawImage(tmp, 0, 0);
      q.globalCompositeOperation = 'lighter'; q.fillStyle = band(q, [[0, 'rgba(120,40,70,0)'], [0.06, 'rgba(120,40,70,.35)'], [0.13, 'rgba(210,100,60,.42)'], [0.24, 'rgba(255,190,110,.12)'], [0.34, 'rgba(0,0,0,0)'], [0.66, 'rgba(0,0,0,0)'], [0.76, 'rgba(255,190,110,.12)'], [0.87, 'rgba(210,100,60,.42)'], [0.94, 'rgba(120,40,70,.35)'], [1, 'rgba(120,40,70,0)']]); q.fillRect(0, 0, side, side);
    }
    // l'onde, sur la mer seulement
    if (hit && hit.u > 0 && hit.u < 8) {
      m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, side, side);
      for (let j = 0; j < 4; j++) { // des rides qui s'élargissent et s'effacent en grandissant ; jamais tout à fait rondes
        const r = wave(j), a = (1 - ease((hit.u - j * 0.55) / 5.5)) * (0.42 - j * 0.09) * clamp(r / 5); if (r <= 0 || a <= 0) continue; m.beginPath();
        for (let i = 0; i <= 90; i++) { const o = (i / 90) * TAU, d = r * (1 + 0.035 * Math.sin(3 * o + t * 0.8 + j) + 0.02 * Math.sin(7 * o - t + j * 2)); m.lineTo((hx + d * Math.cos(o)) * k, (hy + d * Math.sin(o) * 0.86) * k); }
        for (const [w, f] of [[7, 0.1], [3.4, 0.16], [1.5, 0.24], [0.45, 0.4]]) { m.strokeStyle = `rgba(170,204,232,${a * f})`; m.lineWidth = w * (1 + r * 0.012) * k; m.stroke(); }
      }
      m.globalCompositeOperation = 'destination-out'; m.globalAlpha = 0.85; spread(land, m); m.globalAlpha = 1; q.globalCompositeOperation = 'lighter'; q.drawImage(tmp, 0, 0);
    }
    // les ports allumés, chacun à son rythme ; ils s'éteignent au jour et brillent quand l'onde passe
    q.globalCompositeOperation = 'lighter';
    LIGHTS.forEach(([lon, lat, size], i) => {
      const x = view(lon, t), y = mapY(lat); if (x > 172) return; const own = hit && Math.hypot(x - hx, y - hy) < 0.5, far = hit ? Math.hypot(x - hx, y - hy) : 99;
      const flash = hit ? (own ? 1.6 * bump(hit.u, -0.9, 0.1, 1.2, 5) : 0.8 * Math.exp(-(((far - wave(0)) / 5) ** 2)) * (1 - ease((hit.u - 1) / 6)) * (hit.u > 0)) : 0;
      const z = (0.5 + size * 0.13) * (1 + flash * 0.7) * k; q.globalAlpha = Math.min(1, (0.72 + 0.28 * Math.sin((TAU * t) / (5 + (i % 7)) + i * 2.4)) * (1 - 0.94 * lit(x, y)) + flash); q.drawImage(dot, x * k - 12 * z, y * k - 12 * z, 24 * z, 24 * z);
    });
    // les navires : un point clair et un peu de sillage
    for (const ship of fleet()) {
      const x = view(ship.lon, t); if (x > 162) continue; const T = ship.trail || [];
      q.fillStyle = '#a8c4e8'; T.forEach(([lon, lat], j) => { q.globalAlpha = 0.3 * (1 - j / T.length); q.beginPath(); q.arc(view(lon, t) * k, mapY(lat) * k, 0.2 * k, 0, TAU); q.fill(); });
      q.globalAlpha = 1; q.fillStyle = '#f4f8ff'; q.beginPath(); q.arc(x * k, mapY(ship.lat) * k, 0.42 * k, 0, TAU); q.fill();
    }
    veil(mask, t, turn, push); q.globalAlpha = 1; q.globalCompositeOperation = 'destination-in'; q.drawImage(mask, 0, 0, side, side);
    g.globalAlpha = here; g.drawImage(inside, 0, 0);
    if (bright) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = here * bright; g.drawImage(inside, 0, 0); g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = 1;
    // les lueurs qui viennent, et qui repartent
    const move = (f, now, back) => { g.globalCompositeOperation = 'lighter'; for (const o of f) {
      const v = back ? 1 - ease((now - o.wait * 0.9) / 2) : ease((now - o.wait * 1.1) / 2.3), a = back ? bump(now, 0, 0.25, 0.9 + o.wait, 2.1 + o.wait * 0.8) : bump(now, o.wait * 0.9, 0.5 + o.wait * 0.9, 2.6, 3.9); if (a <= 0) continue;
      const x = view(o.lon, t), y = mapY(o.lat), r = (1 - v) * o.far, c = o.a + (1 - v) * 1.5, z = (0.24 + 0.3 * o.big) * k; g.globalAlpha = a * (0.45 + 0.55 * o.big); g.drawImage(dot, (x + r * Math.cos(c)) * k - 12 * z, (y + r * Math.sin(c) * 0.8 - (back ? r * 0.3 : 0)) * k - 12 * z, 24 * z, 24 * z); } g.globalAlpha = 1; };
    if (t < 4) move(flock('in', 2.6), t, false); if (t > bye) move(flock(`out${bye}`, bye + 0.5), t - bye, true);
    return cv;
  }
  return { draw };
}
