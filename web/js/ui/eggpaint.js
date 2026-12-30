// Œufs de Pâques des noms : la peinture de leurs effets sur la carte (posés par ui/mapeggs.js, commandés par
// ui/mapheading.js), au même grain que les navires et leur sillage (ui/shiprender.js). Deux sortes de dessins, en boucle :
// un manteau (paintCoat), à l'écran, qui épouse la silhouette du navire vers son cap : des flammes, une brume ; et une
// traîne (paintTrail), couchée sur l'eau derrière lui, à la place de son sillage : de la glace, des réacteurs. Ni page ni
// carte ici, rien que des tableaux de points : ce module tourne dans le travailleur de fond (ui/mapship-worker.js).
import { renderShip, noise, lerp, clamp, smooth, rgb } from './shiprender.js';

const h2 = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
// Un bruit qui défile de `run` cases pendant la boucle (fl : de 0 à 1) et reprend sans saut.
const flowing = (x, y, run, fl) => lerp(noise(x - fl * run, y), noise(x - fl * run + run, y), fl);
const put = (data, o, c, a) => { data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255 * a; };
// Pose une couleur sur ce qui est déjà là.
const over = (data, o, c, a) => {
  const b = data[o + 3] / 255, A = a + b * (1 - a);
  if (A <= 0) return;
  for (let j = 0; j < 3; j++) data[o + j] = (c[j] * a + data[o + j] * b * (1 - a)) / A;
  data[o + 3] = 255 * A;
};
// Distance de chaque point à la silhouette (deux passes, en points) ; up : ce que coûte un point vers le haut (moins de 1 :
// le contour s'étire au-dessus du navire, comme une flamme).
function distances(solid, w, h, up = 1) {
  const d = new Float32Array(w * h).fill(1e6);
  for (let i = 0; i < d.length; i++) if (solid[i]) d[i] = 0;
  const near = (i, j, k) => { if (d[j] + k < d[i]) d[i] = d[j] + k; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x) near(i, i - 1, 1); if (y) { near(i, i - w, 1); if (x) near(i, i - w - 1, 1.414); if (x < w - 1) near(i, i - w + 1, 1.414); } }
  const lean = Math.hypot(1, up);
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (x < w - 1) near(i, i + 1, 1); if (y < h - 1) { near(i, i + w, up); if (x < w - 1) near(i, i + w + 1, lean); if (x) near(i, i + w - 1, lean); } }
  if (up < 1) for (let y = 0; y < h; y++) for (let x = 1; x < w; x++) near(y * w + x, y * w + x - 1, 1);
  return d;
}

// Les auras : [liseré, voile, lueur sur l'eau].
const AURAS = { gold: ['#fff6c0', '#ffd84a', '#ffc21e'], blue: ['#e2f1ff', '#6fa8ff', '#3f7dff'], white: ['#ffffff', '#dfe9f7', '#c9d8f0'] };
const COATS = {
  // Aura : un voile de lumière qu'on voit à travers, au bord plus vif, étiré vers le haut, qui respire (choix du
  // propriétaire, 2026-12-24 : « less flamy, more transparent »). shell : son épaisseur.
  aura: { frames: 20, fps: 12, tongue: 0, base: 16, shell: 7, glow: [0.2, 17], plain: true },
  // Brume du Hollandais volant : elle coule le long de la coque et s'effiloche.
  ghost: { frames: 16, fps: 8, tongue: 0.16, base: 7, shell: 5, wide: 6.5, run: 2, lean: 1.5, front: 0.75, glow: [0.55, 17], pool: '#27c48c', bands: [[0.7, '#eafff4', 0.86], [0.42, '#a4f5cd', 0.74], [0.18, '#4fd39c', 0.6], [0, '#1f9a78', 0.42]] },
  // Plongée : la mer passe sur la coque, un collier d'écume autour.
  dive: { frames: 16, fps: 8, tongue: 0, base: 0, glow: [0.3, 8], pool: '#2fb7c9', plain: true },
  // L'or de l'Argo : un reflet qui balaie le navire de la poupe à l'étrave.
  gilt: { frames: 36, fps: 14, tongue: 0, base: 0, glow: [0.4, 9], pool: '#ffc93c', plain: true, sheen: '#fff0b4' },
};
// En points : au-delà, un effet se peint en points doublés (ui/mapheading.js), pour rester prêt en un clin d'œil.
export const EGG_FINE = 200;
/** Le manteau d'un navire : ses images derrière lui, puis devant lui (parts), et le milieu du navire dans l'image (center). */
export function paintCoat({ egg, tint, pace, ship: job }) {
  const C = COATS[egg], { ship, center } = renderShip(job), { theta, pitch, len, u } = job, night = job.night, sp = Math.sin(pitch), N = C.frames;
  const force = egg !== 'aura' || pace === 'full' ? 1 : 0.62, top = Math.ceil((len * C.tongue + C.base * u) * force), m = Math.ceil(C.glow[1] * u) + 3, mt = Math.max(top + 3, m);
  const w = ship.w + m * 2, h = ship.h + mt + m, solid = new Uint8Array(w * h);
  for (let y = 0; y < ship.h; y++) for (let x = 0; x < ship.w; x++) if (ship.data[(y * ship.w + x) * 4 + 3] === 255) solid[(y + mt) * w + x + m] = 1;
  const D = distances(solid, w, h), V = egg === 'aura' && distances(solid, w, h, 0.42), at = (x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < w && y < h && solid[y * w + x] === 1; };
  const back = new Uint8ClampedArray(w * h * N * 4), front = new Uint8ClampedArray(w * h * N * 4), [rim, veil, poolHex] = egg === 'aura' ? AURAS[tint || 'gold'].map(rgb) : [null, null, rgb(C.pool)], bands = C.bands?.map(([v, c, a]) => [v, rgb(c), a]);
  // Le sens des langues : vers le haut, couchées vers la poupe. Pour chaque point : combien de points jusqu'à la
  // silhouette en redescendant la langue (dehors), ou jusqu'à son bord bas (dedans).
  const ax = -Math.sin(theta), ay = Math.cos(theta) * sp, F = (() => { const x = ax * (C.lean || 0), y = ay * (C.lean || 0) * 0.6 - 1, n = Math.hypot(x, y); return [x / n, y / n]; })(), S = [-F[1], F[0]];
  const reach = new Float32Array(w * h).fill(-1), deep = new Float32Array(w * h).fill(-1), fr = Math.ceil(top * (C.front || 0));
  if (!C.plain) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (solid[i]) { for (let k = 1; k <= fr; k++) if (!at(x - F[0] * k, y - F[1] * k)) { deep[i] = k; break; } continue; }
    for (let k = 1; k <= top; k++) if (at(x - F[0] * k, y - F[1] * k)) { reach[i] = k; break; }
  }
  const W = (C.wide || 1) * u, sea = night ? [20, 62, 92] : [104, 164, 190], sheen = C.sheen && rgb(C.sheen), span = Math.abs(ax) * len + Math.abs(ay) * len + 20 * u;
  for (let f = 0; f < N; f++) {
    const fl = f / N;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, o = (f * h * w + i) * 4;
      if (D[i] > m) continue;
      const inside = solid[i];
      if (!inside && C.glow[0]) { const g = 1 - D[i] / m; if (g > 0) put(back, o, poolHex, Math.round(C.glow[0] * force * (night ? 1.15 : 1) * g ** 1.7 * 14) / 14); }
      if (egg === 'dive') {
        const n = flowing(x / (6 * u), y / (2.4 * u) + 9, 2, fl);
        if (inside) put(front, o, n > 0.66 ? [214, 240, 246] : sea, n > 0.66 ? 0.5 : 0.7);
        else if (D[i] < (1 + 2.2 * n) * u) over(back, o, [244, 252, 254], 0.85);
        continue;
      }
      if (sheen) {
        if (!inside) continue;
        const q = (-(x - center[0] - m) * ax - (y - center[1] - mt) * ay) / Math.hypot(ax, ay) + (x + y) * 0.12, d = Math.abs(q - (fl * 1.9 - 0.62) * span) / u;
        if (d < 6) put(front, o, sheen, d < 2.4 ? 0.85 : 0.4);
        continue;
      }
      if (V) {
        // Le bord du voile : la coque élargie, qui ondule en montant ; pâle au milieu, vif au bord.
        if (inside) continue;
        const R = C.shell * u * force * (0.74 + 0.62 * flowing(y / (15 * u) + 3, (x + 2 * u * Math.sin(y / (5 * u))) / (8 * u), -2, fl)), line = (R - V[i]) / u;
        if (line <= 0) continue;
        over(back, o, line < 1 ? rim : veil, line < 1 ? 0.85 : line < 2 ? 0.75 : 0.15 + 0.42 * Math.exp(-(line - 2) / 2.2));
        continue;
      }
      const s = x * S[0] + y * S[1], q = x * F[0] + y * F[1], d = inside ? deep[i] : reach[i];
      const sway = (flowing(q / (6 * u), 11, C.run, fl) - 0.5) * 3.2 * u * (d > 0 ? Math.min(1, d / (4 * u)) : 0);
      const a = noise((s + sway) / W + 7, 3), ridge = 1 - Math.abs(2 * flowing(q / (9 * u), (s + sway) / W + 20, C.run, fl) - 1), tall = clamp(0.18 + 0.5 * ridge ** 1.4 + 0.55 * a * a);
      let v = -1;
      if (d > 0) v = inside ? 0.8 * (1 - d / (top * C.front * tall + 0.6 * u)) : 1 - d / (top * tall + u);
      if (!inside) v = Math.max(v, 0.62 * (1 - D[i] / (C.shell * u * (0.55 + 0.9 * flowing(q / (5 * u), s / (4 * u) + 50, C.run, fl)))));
      const b = v > 0 && bands.find((e) => v > e[0]);
      if (b) over(inside ? front : back, o, b[1], inside ? b[2] * 0.82 : b[2]);
    }
    if (V) motes(back, f, w, h, V, u, C.shell * u * force, fl, rim);
    if (V && force === 1) bolts(front, f, w, h, D, u);
  }
  return { parts: [{ w, h, data: back, frames: N }, { w, h, data: front, frames: N }], center: [center[0] + m, center[1] + mt], fps: C.fps, len };
}
// Des étincelles qui montent dans le voile et s'éteignent à son bord.
function motes(data, f, w, h, V, u, R, fl, color) {
  for (let n = 0; n < 16; n++) {
    const life = (fl + h2(n, 21)) % 1, x = Math.round((0.12 + 0.76 * h2(n, 33)) * w), k = Math.max(1, Math.round(0.7 * u));
    let y = -1;
    for (let j = 0; j < h; j++) if (V[j * w + x] === 0) { y = Math.round(j - (life * R * 1.5) / 0.42); break; } // du haut de la coque vers le ciel
    if (y < 0 || V[y * w + x] >= R) continue;
    for (let j = 0; j < k * 2; j++) for (let i = 0; i < k; i++) if (y + j < h && V[(y + j) * w + x + i] > 0) over(data, ((f * h + y + j) * w + x + i) * 4, color, 0.9 * (1 - life * 0.6));
  }
}
// De petits éclairs bleutés qui courent dans l'aura, deux images sur quatorze à chaque endroit.
function bolts(data, f, w, h, D, u) {
  for (let n = 0; n < 3; n++) {
    if ((f + n * 5) % 14 > 1) continue;
    let x = 0, y = 0;
    for (let k = 0; k < 60; k++) { x = Math.floor(h2(n * 17 + k, 5) * w); y = Math.floor(h2(n * 31 + k, 9) * h); if (D[y * w + x] > 0 && D[y * w + x] < 5 * u) break; }
    let a = h2(n, 77) * 6.28;
    for (let s = 0; s < 5; s++) {
      a += (h2(n * 7 + s, f) - 0.5) * 2.6;
      const l = (2 + 3 * h2(s, n)) * u;
      for (let k = 0; k < l; k += 0.5) {
        x += Math.cos(a) * 0.5; y += Math.sin(a) * 0.5;
        const X = Math.round(x), Y = Math.round(y);
        if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) break;
        for (const [i, j, c, al] of [[1, 0, [70, 160, 255], 0.75], [0, 1, [70, 160, 255], 0.75], [0, 0, [255, 255, 255], 1]]) { const o = (((f * h) + Y + j) * w + X + i) * 4; if (al === 1 || data[o + 3] < 200) put(data, o, c, al); }
      }
    }
  }
}

// Une couleur de lueur, plus vive : une lueur pâle se perd sur la mer du jour. [bord, milieu]
function ionTones(color) {
  const c = rgb(color), M = Math.max(...c), m = Math.min(...c), k = M - m;
  if (!k) return [[206, 222, 242], [242, 248, 255]]; // blanc : il reste blanc
  const deep = c.map((v) => 235 * ((v - m) / k) ** 0.9 + 18 * (1 - (v - m) / k)), mid = c.map((v, j) => lerp(deep[j], 255, 0.45));
  return [deep, mid];
}
// long : longueur derrière la poupe, en longueurs de navire, selon l'allure ; wide : demi-largeur, en demi-largeurs de coque ;
// from : où commence l'image (en longueurs de navire depuis son milieu, vers l'arrière) ; ahead : devant l'étrave.
const PACED = (service) => ({ eco: service * 0.65, service, full: service * 1.5 });
const TRAILS = {
  ion: { paint: ion, frames: 16, fps: 20, long: PACED(2.1), wide: 3.2 },
  ice: { paint: ice, frames: 32, fps: 10, long: PACED(2.2), wide: 3.4, flanks: true },
  ghostly: { paint: ghostly, frames: 24, fps: 8, long: PACED(2.2), wide: 3.6 },
  gold: { paint: gold, frames: 16, fps: 14, long: PACED(1.9), wide: 3 },
  deep: { paint: deepWater, frames: 32, fps: 11, long: PACED(1.7), wide: 3 },
  beam: { paint: beam, frames: 16, fps: 7, long: PACED(0), wide: 4.5, ahead: 1.25 },
  cola: { paint: cola, frames: 32, fps: 16, long: PACED(1.9), wide: 3 },
  dust: { paint: dust, frames: 32, fps: 10, long: PACED(1.8), wide: 3.4 },
  slash: { paint: slash, frames: 20, fps: 24, long: PACED(2.1), wide: 3.8 },
  tide: { paint: tide, frames: 32, fps: 10, long: PACED(2.3), wide: 3.6 },
  ribbon: { paint: ribbon, frames: 24, fps: 14, long: PACED(2.1), wide: 3.4 },
  rainbow: { paint: rainbow, frames: 24, fps: 10, long: PACED(2.2), wide: 3 },
  hush: { paint: hush, frames: 24, fps: 7, long: PACED(1), wide: 3 },
  piano: { paint: piano, frames: 32, fps: 13, long: PACED(2.2), wide: 2.4 },
  comet: { paint: comet, frames: 32, fps: 16, long: PACED(2.5), wide: 4.2 },
};
/** La traîne d'un navire de len points et de demi-largeur hb, vue d'aplomb (flat : déjà couchée, pour la vue de profil), l'étrave à gauche : mêmes repères que renderWake. */
export function paintTrail({ egg, color, len: L, hb, pace, night, u, flat = 1 }) {
  const T = TRAILS[egg], long = L * T.long[pace], a0 = Math.floor(T.ahead ? -L * (0.5 + T.ahead) : T.flanks ? -L / 2 - 6 * u : L / 2 - hb * 1.2), end = T.ahead ? -L * 0.4 : L / 2 + long;
  const w = Math.ceil(end) - a0, wd = Math.ceil(hb * T.wide + 7 * u), wf = Math.ceil(wd * flat), h = wf * 2, N = T.frames, data = new Uint8ClampedArray(w * h * N * 4);
  const ink = T.paint({ L, hb, u, long, pace, night, wd, N, tones: color && ionTones(color) });
  for (let f = 0; f < N; f++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) ink(data, ((f * h + y) * w + x) * 4, x + a0 + 0.5, (y - wf + 0.5) / flat, f / N, f);
  return { w, h, data, a0, wd: wf, frames: N, fps: T.fps };
}
// Des cases irrégulières qui défilent vers l'arrière et bouclent (plaques, bulles, pétales) : pour chaque point d'une boucle,
// sa case : son milieu, son numéro (0 à 1), et la marge jusqu'à la voisine. look(a, b, f) : la case de ce point à cette image.
function cells({ wd, u, N }, size, pace) {
  const step = Math.max(1, Math.round(pace * u)), run = step * N, P = Math.max(3, Math.round(run / (size * u))), cell = run / P, n = run * wd * 2; // la boucle fait défiler P cases
  const cx = new Float32Array(n), cy = new Float32Array(n), gap = new Float32Array(n), id = new Float32Array(n), hit = { x: 0, y: 0, id: 0, gap: 0, dx: 0, dy: 0, cell };
  const pt = (i, j) => { const k = ((i % P) + P) % P; return [(i + 0.5 + 0.9 * (h2(k, j + 40) - 0.5)) * cell, (j + 0.5 + 0.9 * (h2(k + 9, j + 80) - 0.5)) * cell]; };
  for (let y = 0; y < wd * 2; y++) for (let x = 0; x < run; x++) {
    const b = y - wd + 0.5, i0 = Math.floor(x / cell), j0 = Math.floor(b / cell), o = y * run + x;
    let d1 = 1e9, d2 = 1e9;
    for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) { const p = pt(i, j), d = Math.hypot(x + 0.5 - p[0], b - p[1]); if (d < d1) { d2 = d1; d1 = d; cx[o] = p[0]; cy[o] = p[1]; id[o] = h2((((i % P) + P) % P) + 3, j + 7); } else if (d < d2) d2 = d; }
    gap[o] = (d2 - d1) / u;
  }
  return (a, b, f) => {
    const x = a - 0.5 - f * step, xm = ((x % run) + run) % run, o = clamp(Math.round(b - 0.5 + wd), 0, wd * 2 - 1) * run + xm;
    hit.x = cx[o] - xm + a - 0.5; hit.y = cy[o]; hit.id = id[o]; hit.gap = gap[o]; hit.dx = a - 0.5 - hit.x; hit.dy = b - hit.y;
    return hit;
  };
}
// Réacteurs : deux tuyères blanches, leurs jets qui s'effilent, la lumière sur l'eau, puis deux rubans qui filent au loin.
function ion({ L, hb, u, long, pace, night, tones: [deep, mid] }) {
  const J = L * { eco: 0.35, service: 0.7, full: 1.25 }[pace], off = hb * 0.5, wj = Math.max(1.6 * u, hb * 0.42), WHITE = [255, 255, 255];
  return (data, o, a, b, fl) => {
    const st = a - L / 2 + hb * 0.25;
    if (st < -hb * 0.4) return;
    const t = clamp(st / long), ab = Math.abs(b), fade = 1 - t, side = Math.sign(b);
    const glow = Math.exp(-((ab / ((hb * 1.25 + 2 * u) * (1 - 0.6 * t))) ** 2)) * fade ** 1.5 * smooth(-hb * 0.4, hb * 0.3, st);
    if (glow > 0.05) put(data, o, deep, Math.round((night ? 0.72 : 0.5) * glow * 12) / 12);
    // Les rubans : au-delà des jets, deux lignes de lumière qui s'écartent à peine.
    const rib = Math.abs(ab - off * (1 + 0.5 * t)) / (1.5 * u * (1 - 0.55 * t));
    if (rib < 1 && flowing(st / (7 * u), side * 3 + 30, 6, fl) > t * 0.75 - 0.05) over(data, o, rib < 0.45 ? WHITE : mid, Math.min(1, 1.25 * fade));
    const tj = st / (J * (0.9 + 0.2 * flowing(0.5, 5 + side, 3, fl)));
    if (tj >= 1) return;
    const wob = (flowing(st / (5 * u), side * 9 + 60, 8, fl) - 0.5) * 1.6 * u * Math.max(0, tj), e = Math.abs(ab - off + wob) / (wj * (tj < 0.12 ? 0.75 + 2 * Math.max(0, tj) : 1.02 - tj));
    const ring = 0.12 * Math.cos((st / (3.6 * u)) * 3.14); // les losanges d'un jet à pleine poussée
    if (e < 1) over(data, o, e < 0.46 + ring - tj * 0.2 ? WHITE : e < 0.78 ? mid : deep, 1);
  };
}
// Glace : la mer gèle au ras de la coque et derrière elle, en plaques qui se fendent, dérivent et fondent.
function ice(o0) {
  const { L, hb, u, long, night } = o0, look = cells(o0, 8.5, 1.3);
  const TOP = night ? [[206, 232, 246], [168, 206, 230], [226, 244, 252]] : [[252, 255, 255], [214, 236, 248], [236, 248, 254]], RIM = night ? [96, 176, 220] : [104, 188, 234], DEEP = [20, 88, 138];
  return (data, o, a, b, fl, f) => {
    if (a + L / 2 < -3 * u) return;
    const c = look(a, b, f), far = Math.abs(c.y), age = clamp((c.x - L / 2) / long), k = clamp((c.x + L / 2) / L);
    const flank = hb * Math.min(1, Math.sqrt(Math.max(0, c.x + L / 2 + 3 * u) / (L * 0.16))) + (0.5 + 7 * k) * u, edge = c.x < L / 2 ? flank : (hb + 7.5 * u) * (1 + 0.25 * age - 0.75 * age * age);
    if (far > edge + 3 * u * (c.id - 0.35) || c.id > 1.3 - 1.25 * age ** 1.6 || Math.abs(b) > edge + 9 * u) return; // un bord en dents ; les plaques fondent une à une
    const crack = 0.5 + 5.2 * age ** 1.25 + (c.x < L / 2 ? 0 : 0.3), al = Math.min(1, 2.2 * (1 - age));
    if (c.gap < crack) { if (c.gap > crack - 1.2) over(data, o, DEEP, 0.34 * al); return; }
    over(data, o, c.gap < crack + 1 ? RIM : (c.dy + c.dx * 0.5) / c.cell > 0.2 ? TOP[1] : TOP[c.id > 0.4 ? 0 : 2], al);
  };
}
// Traîne du Hollandais volant : une eau phosphorescente, des écharpes de brume qui serpentent.
function ghostly({ L, hb, u, long, night }) {
  const A = [[234, 255, 244], [136, 240, 192], [52, 196, 142], [18, 120, 96]], a4 = [0.95, 0.85, 0.7, night ? 0.6 : 0.42];
  return (data, o, a, b, fl) => {
    const st = a - L / 2 + hb * 0.5;
    if (st < 0) return;
    const t = clamp(st / long), W = (hb * 1.1 + 3 * u) * (1 + 0.9 * t), bend = Math.sin(st / (L * 0.23) - fl * 6.283) * hb * 0.9 * t, e = Math.abs(b - bend) / W;
    if (e > 1.6) return;
    const n = 0.6 * flowing(st / (11 * u), (b - bend) / (4 * u) + 40, 3, fl) + 0.4 * flowing(st / (5 * u), (b - bend) / (2 * u) + 90, 6, fl);
    const v = n * 1.25 * (1 - t) ** 0.55 * Math.exp(-e * e * 1.2) * smooth(0, hb, st), q = v > 0.62 ? 0 : v > 0.46 ? 1 : v > 0.31 ? 2 : v > 0.2 ? 3 : -1;
    if (q >= 0) put(data, o, A[q], a4[q] * (1 - t * 0.4));
  };
}
// Sillage de l'aura : l'eau prend sa lumière, un voile clair et quelques filets blancs qui s'étirent.
function gold({ L, hb, u, long, tones }) {
  const [deep, mid] = tones || [[255, 190, 30], [255, 226, 110]], PALE = mid.map((v) => lerp(v, 255, 0.72));
  return (data, o, a, b, fl) => {
    const st = a - L / 2 + hb * 0.6;
    if (st < 0) return;
    const t = clamp(st / long), e = Math.abs(b) / (hb * (1.1 + 0.35 * t));
    if (e > 1.4) return;
    const glow = 0.5 * (1 - t) ** 1.1 * Math.exp(-e * e * 1.6), n = flowing(st / (13 * u), b / (1.3 * u) + 40, 5, fl);
    if (glow > 0.04) put(data, o, mid.map((v, j) => lerp(v, deep[j], smooth(0.05, 0.7, t))), Math.round(glow * 12) / 12);
    if (n > 0.6 + 0.3 * t + 0.12 * e) over(data, o, PALE, 0.85 * (1 - t) ** 0.6);
  };
}
// Une bulle de rayon r dont le point est à (dx, dy) de son milieu, posée sur la grille : 0 rien, 1 le corps, 2 le bord, 3 le reflet.
const bubble = (px, py, r, u) => { const dx = Math.round(px), dy = Math.round(py), d = Math.hypot(dx, dy); return d > r ? 0 : Math.hypot(dx + r * 0.35, dy + r * 0.35) < Math.max(0.6, r * 0.24) ? 3 : d > r - Math.max(1, 0.9 * u) ? 2 : 1; };
// Nautilus : une eau éclairée par en dessous, pleine de bulles qui remontent.
function deepWater(o0) {
  const { L, hb, u, long, night } = o0, look = cells(o0, 7, 1);
  return (data, o, a, b, fl, f) => {
    const st = a - L / 2 + hb * 0.5;
    if (st < 0) return;
    const t = clamp(st / long), e = Math.abs(b) / (hb * 1.2 + 4 * u), n = flowing(st / (9 * u), b / (3 * u) + 20, 2, fl), glow = (night ? 0.62 : 0.5) * (1 - t) ** 1.2 * Math.exp(-e * e * 1.5) * (0.7 + 0.6 * n);
    if (glow > 0.05) put(data, o, night ? [36, 170, 190] : [24, 146, 172], Math.round(glow * 10) / 10);
    const c = look(a, b, f), age = clamp((c.x - L / 2) / long);
    if (Math.abs(c.y) > hb * 1.1 + 3 * u || c.id > 1 - 0.75 * age) return;
    const q = bubble(c.dx, c.dy, c.cell * (0.17 + 0.3 * h2(c.id * 91, 3)) * (1 - 0.3 * age), u);
    if (q) over(data, o, q === 1 ? [176, 236, 246] : [250, 255, 255], (q === 1 ? 0.65 : 0.95) * (1 - age * 0.5));
  };
}
// Le fanal du Nautilus : deux faisceaux jaune pâle sous l'eau, devant l'étrave.
function beam({ L, hb, u, night }) {
  return (data, o, a, b, fl) => {
    const d = -a - L * 0.44;
    if (d < 0) return;
    const t = d / (L * 1.25), v = Math.max(...[-1, 1].map((s) => { const e = Math.abs(b - s * hb * (0.2 + 0.9 * t)) / (hb * (0.22 + 1.1 * t) + u); return e < 1 ? 1 - e * e : 0; }));
    if (!v) return;
    const n = flowing(d / (8 * u), b / (2.5 * u) + 30, 2, fl), al = v * (1 - t) ** 1.3 * (0.75 + 0.5 * n) * (night ? 0.8 : 0.72);
    if (al > 0.05) put(data, o, night ? [255, 238, 150] : [255, 244, 170], Math.round(Math.min(0.85, al) * 10) / 10);
  };
}
// Thousand Sunny : une traînée de cola qui pétille, mousse crème et bulles caramel (jamais brun sombre : une marée noire).
function cola(o0) {
  const { L, hb, u, long } = o0, look = cells(o0, 5.4, 1.6), CARAMEL = [196, 122, 52], AMBER = [236, 172, 92], CREAM = [255, 244, 220];
  return (data, o, a, b, fl, f) => {
    const st = a - L / 2 + hb * 0.5;
    if (st < 0) return;
    const t = clamp(st / long), e = Math.abs(b) / (hb * (1 + 0.5 * t) + 2 * u), n = 0.6 * flowing(st / (7 * u), b / (2 * u) + 40, 8, fl) + 0.4 * flowing(st / (4 * u), b / u + 90, 12, fl);
    if (n + 0.5 * (1 - t) - 0.35 * e * e > 0.62) put(data, o, CREAM, 0.92 * (1 - t) ** 0.4);
    else if (e < 1.2 && (1 - t) * Math.exp(-e * e) > 0.12) put(data, o, AMBER, 0.55 * (1 - t) * Math.exp(-e * e));
    const c = look(a, b, f), age = clamp((c.x - L / 2) / long);
    if (Math.abs(c.y) > hb * (1.1 + 0.4 * age) + 2 * u || c.id > 1 - 0.6 * age) return;
    const q = bubble(c.dx, c.dy, c.cell * (0.22 + 0.26 * h2(c.id * 77, 5)), u);
    if (q) over(data, o, q === 1 ? AMBER : q === 2 ? CARAMEL : CREAM, 1 - age * 0.55);
  };
}
// Étoile à quatre branches de rayon r, posée sur la grille : 0 rien, 1 une branche, 2 le cœur.
const spark = (px, py, r, u) => { const x = Math.abs(Math.round(px)), y = Math.abs(Math.round(py)), w = 0.5 * u; return x <= w && y <= w ? 2 : (x <= w && y <= r) || (y <= w && x <= r) ? (Math.max(x, y) < r * 0.5 ? 2 : 1) : x + y <= r * 0.55 ? 1 : 0; };
// Argo : la poussière d'or de la Toison sur le sillage.
function dust(o0) {
  const { L, hb, u, long } = o0, look = cells(o0, 6.2, 1.3);
  return (data, o, a, b, fl, f) => {
    if (a < L / 2) return;
    const c = look(a, b, f), age = clamp((c.x - L / 2) / long), on = Math.sin((fl * 2 + c.id * 7) * 6.283) * 0.5 + 0.5;
    if (Math.abs(c.y) > hb * (1.25 + 0.9 * age) || c.id > 1 - 0.75 * age) return;
    const q = spark(c.dx, c.dy, 3.6 * on * (0.45 + 0.7 * h2(c.id * 53, 2)) * u, u);
    if (q) put(data, o, q === 2 ? [255, 252, 224] : [250, 184, 30], q === 2 ? 1 : 0.95);
  };
}
// Ichigo : des coups de pinceau noirs, cernés de blanc, qui fendent l'eau derrière lui comme dans un manga.
function slash({ L, hb, u, long, night }) {
  const lanes = [-1.9, -1.45, -1, -0.5, 0, 0.5, 0.95, 1.4, 1.85].map((b, i) => ({ b, at: (i * 0.618) % 1, l: L * (0.6 + 0.7 * h2(i, 8)), w: (1.1 + 1.5 * h2(i, 6)) * u }));
  const INK = night ? [240, 246, 255] : [18, 18, 24], EDGE = night ? [96, 150, 214] : [255, 255, 255];
  return (data, o, a, b, fl) => {
    const st = a - L / 2 + hb * 0.4;
    if (st < 0) return;
    for (const n of lanes) {
      const h = ((fl + n.at) % 1) * (long + n.l) - n.l, q = (st - h) / n.l;
      if (q <= 0 || q >= 1) continue;
      const t = st / long, th = n.w * Math.sin(3.1416 * q ** 0.6) ** 0.8 * (1.3 - t), d = Math.abs(b - n.b * hb * (0.85 + 0.35 * t));
      if (d < th) { put(data, o, INK, 0.95); return; }
      if (d < th + 1.1 * u && th > 0.5) over(data, o, EDGE, 0.85);
    }
  };
}
// Vaiana : une eau turquoise qui s'illumine derrière elle, semée de fleurs.
function tide(o0) {
  const { L, hb, u, long, night } = o0, look = cells(o0, 7.5, 1), A = night ? [[206, 255, 246], [64, 232, 220], [22, 150, 168]] : [[240, 255, 250], [44, 214, 206], [0, 158, 176]];
  return (data, o, a, b, fl, f) => {
    const st = a - L / 2 + hb * 0.5;
    if (st < 0) return;
    const t = clamp(st / long), W = (hb * 1.1 + 3 * u) * (1 + 0.6 * t), bend = Math.sin(st / (L * 0.3) - fl * 6.283) * hb * 0.5 * t, e = Math.abs(b - bend) / W;
    const n = 0.62 * flowing(st / (12 * u), (b - bend) / (2.2 * u) + 40, 3, fl) + 0.38 * flowing(st / (6 * u), (b - bend) / (1.2 * u) + 90, 5, fl), v = n * 1.3 * (1 - t) ** 0.5 * Math.exp(-e * e * 1.4);
    if (v > 0.18) put(data, o, A[v > 0.66 ? 0 : v > 0.38 ? 1 : 2], v > 0.38 ? 0.85 : 0.5);
    const c = look(a, b, f), age = clamp((c.x - L / 2) / long);
    if (c.x < L / 2 || Math.abs(c.y) > hb * 1.4 + 2 * u || c.id > 0.46 - 0.2 * age) return;
    const x = Math.round(Math.round(c.dx) / u), y = Math.round(Math.round(c.dy) / u), d = x * x + y * y; // un cœur jaune, des pétales roses ou blancs
    if (d < 5) over(data, o, !d ? [255, 206, 52] : c.id > 0.16 ? (d > 2 ? [240, 88, 128] : [255, 150, 176]) : [255, 250, 244], 1 - age * 0.35);
  };
}
// Sailor Moon : deux rubans, rose et or, qui s'enroulent l'un autour de l'autre, et des étoiles.
function ribbon(o0) {
  const { L, hb, u, long } = o0, stars = dust(o0), C = [[[255, 118, 172], [214, 66, 128]], [[255, 222, 104], [232, 168, 40]]];
  return (data, o, a, b, fl, f) => {
    const st = a - L / 2 + hb * 0.3;
    if (st < 0) return;
    const t = clamp(st / long), ph = st / (L * 0.13) - fl * 6.283, A = (hb * 0.75 + 2 * u) * smooth(0, L * 0.3, st) * (1 + 0.35 * t), w = Math.max(1.2, hb * 0.34 * (1 - t) ** 0.5 + 0.8 * u);
    stars(data, o, a, b, fl, f);
    const two = [0, 1].map((n) => ({ n, z: Math.cos(ph + n * 3.1416), d: Math.abs(b - Math.sin(ph + n * 3.1416) * A) })).sort((p, q) => p.z - q.z);
    for (const { n, z, d } of two) if (d < w) over(data, o, d > w - 1 ? [255, 250, 252] : C[n][z > 0 ? 0 : 1], (1 - t) ** 0.4);
  };
}
// Noé : l'arc-en-ciel d'après la pluie, couché dans le sillage.
function rainbow({ L, hb, u, long }) {
  const C = [[232, 74, 86], [246, 148, 52], [250, 214, 74], [92, 190, 104], [70, 148, 224], [142, 98, 200]];
  return (data, o, a, b, fl) => {
    const st = a - L / 2 + hb * 0.5;
    if (st < 0) return;
    const t = clamp(st / long), W = (hb * 0.95 + 2 * u) * (1 + 0.35 * t), q = (b + Math.sin(st / (L * 0.2) - fl * 6.283) * 1.3 * u * t) / W * 0.5 + 0.5;
    if (q < 0 || q >= 1) return;
    const n = flowing(st / (8 * u), b / (1.5 * u) + 40, 5, fl);
    if (n < t * 0.85 - 0.12) return;
    put(data, o, n > 0.74 + 0.1 * t ? [255, 255, 255] : C[Math.floor(q * 6)], 0.82 * (1 - t) ** 0.6);
  };
}
// Verso : le sillage devient un clavier de piano, qui défile une octave par boucle ; de temps en temps une touche s'enfonce.
const BLACKS = [1, 2, 4, 5, 6]; // les touches noires : à la jonction de ces touches blanches (do ré mi fa sol la si)
function piano({ L, hb, u, long, N }) {
  const step = Math.max(1, Math.round(1.05 * u)), run = step * N, key = run / 7, INK = [34, 36, 52], WHITE = [255, 253, 244], SHADE = [206, 212, 222], DOWN = [150, 206, 240];
  return (data, o, a, b, fl, f) => {
    const st = a - L / 2 + hb * 0.3;
    if (st < 0) return;
    const t = clamp(st / long), W = (hb * 1.05 + 3 * u) * smooth(0, hb * 1.2, st) * (1 + 0.12 * t), q = b / W; // le clavier s'ouvre à la poupe
    if (Math.abs(q) >= 1) return;
    const x = (((st - f * step) % run) + run) % run, k = Math.floor(x / key), i = x - k * key, no = Math.floor((st - f * step) / key), edge = Math.min(i, key - i), al = (1 - t) ** 0.85;
    if (h2(((no % 7) + 7) % 7 + 11, 5) < t * 1.7 - 0.7) return; // au loin, des touches manquent
    const near = i < key / 2 ? k : (k + 1) % 7;
    if (q < 0.12 && BLACKS.includes(near) && edge < key * 0.3) { put(data, o, q > -0.02 ? [78, 82, 104] : INK, al); return; }
    if (edge < 0.55 * u || 1 - Math.abs(q) < (1.1 * u) / W) { put(data, o, INK, 0.85 * al); return; }
    const down = k === Math.floor(((fl * 3) % 1) * 7) && q > 0.12;
    put(data, o, down ? DOWN : q > 0.82 ? SHADE : WHITE, al);
  };
}
// Capitaine Flam : une queue de comète, un cœur blanc qui s'ouvre en éventail, du bleu au mauve, semée d'étoiles.
function comet(o0) {
  const { L, hb, u, long, night } = o0, look = cells(o0, 8, 1.7), A = [[255, 255, 255], [190, 240, 255], [110, 192, 255], [128, 134, 244], [176, 128, 228]], al = night ? [1, 0.9, 0.7, 0.5, 0.32] : [1, 0.92, 0.72, 0.5, 0.34];
  return (data, o, a, b, fl, f) => {
    const st = a - L / 2 + hb * 0.7;
    if (st < 0) return;
    // Des filets qui s'écartent en éventail : même place d'un filet à l'autre, en part de la largeur.
    const t = clamp(st / long), W = (hb * 0.75 + 2 * u) * (1 + 2.3 * t), q = b / W, e = Math.abs(q), n = 0.6 * flowing(st / (19 * u), q * 5 + 40, 4, fl) + 0.4 * flowing(st / (9 * u), q * 11 + 90, 8, fl);
    const v = (1 - t) ** 0.7 * Math.exp(-e * e * 1.7) * (0.25 + 1.45 * n * n + 0.35 * (1 - t)) * smooth(0, hb * 0.5, st), i = v > 0.8 ? 0 : v > 0.55 ? 1 : v > 0.34 ? 2 : v > 0.2 ? 3 : v > 0.12 ? 4 : -1;
    if (i >= 0) put(data, o, A[i], al[i]);
    const c = look(a, b, f), age = clamp((c.x - L / 2) / long);
    if (Math.abs(c.y) > W * 1.15 || c.id > 0.42) return;
    const s = spark(c.dx, c.dy, (2.2 + 3.4 * h2(c.id * 91, 4)) * (0.6 + 0.4 * Math.sin((fl * 2 + c.id * 9) * 6.283)) * u * (1 - age * 0.5), u);
    if (s) over(data, o, s === 2 ? [255, 255, 255] : [255, 236, 150], 0.95);
  };
}
// Octobre Rouge : presque rien, deux rides qui s'écartent. Un navire silencieux ne brasse pas d'écume.
function hush({ L, hb, u, long, night }) {
  return (data, o, a, b, fl) => {
    const st = a - L / 2 + hb;
    if (st < 0) return;
    const t = clamp(st / long), d = Math.abs(Math.abs(b) - hb * (0.7 + 0.9 * t)) / u, n = flowing(st / (12 * u), Math.sign(b) * 4 + 20, 3, fl);
    if (d < 0.8 && n > 0.3 + 0.4 * t) put(data, o, night ? [120, 170, 196] : [236, 248, 252], 0.6 * (1 - t));
  };
}

/** Un nuage de fumée (le double de Naruto) : il gonfle en boules éclairées du nord-ouest, puis se déchire. len : longueur du navire, en points. */
export function paintPuff({ len, u, night }) {
  const N = 18, R = len * 0.24 + 4 * u, w = Math.ceil(len * 0.62 + R) * 2, h = Math.ceil(len * 0.36 + R) * 2, data = new Uint8ClampedArray(w * h * N * 4);
  const balls = [...Array(13)].map((_, i) => { const a = i * 2.4, r = Math.sqrt((i + 0.4) / 13); return [Math.cos(a) * r * len * 0.44, Math.sin(a) * r * len * 0.22, R * (0.66 + 0.36 * h2(i, 3)), h2(i, 8) * 0.12]; });
  const TONE = night ? [[236, 242, 250], [206, 217, 232], [126, 142, 168], [174, 188, 208]] : [[255, 255, 253], [228, 235, 242], [150, 164, 182], [202, 212, 224]];
  for (let f = 0; f < N; f++) {
    const t = f / (N - 1), rise = t * t * 7 * u, out = [];
    for (const [bx, by, br, late] of balls) { // des boules rondes, qui gonflent l'une après l'autre
      const k = clamp((t - late) / 0.3), grow = 1 - (1 - k) ** 3;
      if (k) out.push([w / 2 + bx * (0.35 + 0.65 * grow), h / 2 + by * (0.35 + 0.65 * grow) - rise, br * (0.25 + 0.75 * grow) * (1 + 0.15 * t), by * 0.9]);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let best = 0, top = 0, lit = 0;
      for (const [bx, by, r, fore] of out) { // la plus proche du joueur devant
        const dx = x - bx, dy = y - by, q = dx * dx + dy * dy;
        if (q >= r * r) continue;
        const z = Math.sqrt(r * r - q), front = z + fore;
        best = Math.max(best, r - Math.sqrt(q));
        if (!top || front > top) { top = front; lit = (-0.5 * dx - 0.62 * dy + 0.6 * z) / r; }
      }
      if (!best) continue;
      // Il se déchire en lambeaux, de ses creux vers ses bords.
      if (t > 0.42 && noise(x / (7 * u) + 5, y / (6 * u) + 30) * 0.7 + noise(x / (3.4 * u) + 9, y / (3 * u) + 60) * 0.3 < ((t - 0.42) / 0.58) * 0.95) continue;
      put(data, ((f * h + y) * w + x) * 4, best < 1.1 ? TONE[2] : lit > 0.36 ? TONE[0] : lit > 0.02 ? TONE[1] : TONE[3], best < 1.1 ? 0.9 : 1);
    }
  }
  return { w, h, data, frames: N };
}
