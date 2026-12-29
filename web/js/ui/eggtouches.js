// Œufs de Pâques sur la carte : ce qui vole, nage ou saute autour des navires nommés d'après une légende, une série ou un
// équipage célèbre (choix du propriétaire, 2026-12-25 : « All »). ui/mapeggs.js les pose ; les premiers effets y sont
// encore. Nos propres dessins : une idée, jamais une image de l'œuvre. Mêmes règles que là-bas : rien qui ressemble à un
// signal du jeu, rien sur la terre.
//   under(g, f, t, seed, m) : sous la coque ; over(…) : par-dessus le navire ; pose(t, seed) : le navire lui-même bouge
//   (ui/mapheading.js, drawHeadingShip) ; still : se dessine aussi quand les animations sont coupées (t = 0).
// f : les repères du navire (ui/mapeggs.js, frame), en pixels de l'écran. m : { sea(x, y) : est-ce la mer ?, dark, moving }.
import { drawDeer } from './mapsanta.js';

export const TAU = Math.PI * 2;
export const hash = (n) => Math.abs(Math.sin(n) * 43758.5453) % 1;
const ease = (v) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
/** Un moment qui revient toutes les `every` s de jeu animé : son numéro n, et les secondes écoulées depuis son début. */
export const turn = (t, seed, every) => { const at = t + seed * 5, n = Math.floor(at / every); return { n, el: at - n * every }; };

/** Une lumière ronde : du centre (opacité a) au bord. */
export function glow(g, x, y, r, rgb, a) {
  const G = g.createRadialGradient(x, y, 0, x, y, r);
  G.addColorStop(0, `rgba(${rgb},${a})`); G.addColorStop(0.4, `rgba(${rgb},${a * 0.45})`); G.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = G; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
/** Étoile à quatre branches. */
export function star(g, x, y, r, color, core = '#ffffff') {
  for (const [s, c] of [[1, color], [0.55, core]]) {
    g.fillStyle = c; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, q = (i % 2 ? 0.2 : 1) * r * s; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.fill();
  }
}

// ---------- Outils ----------
const INK = 'rgba(18,30,44,0.85)';
// Un point sur l'eau : a demi-longueurs de navire vers l'étrave, b pixels vers tribord.
const spot = (f, a, b) => [f.cx + (f.a[0] * a * f.L) / 2 + f.q[0] * b, f.cy + (f.a[1] * a * f.L) / 2 + f.q[1] * b];
// Le bord que regarde le joueur (1 ou -1), pour ce qui se tient à côté du navire.
const facing = (f) => (f.q[1] >= 0 ? 1 : -1);
// À quelle distance du navire poser une chose, du bord m, sans qu'ils se cachent : haute de tall, large de 2 × wide, et low sous
// le point où elle se pose (pixels).
function beside(f, m, tall, wide, low = 0) {
  const v = Math.abs(f.q[1]) / f.sp, away = m === facing(f) ? tall : Math.max(0, f.high - f.beam * f.sp) + low;
  return m * (f.beam + (1 - v) * wide + (v * (away + 2 * f.U)) / f.sp);
}
// Dessine à plat sur l'eau : x vers l'étrave, y vers tribord, en pixels.
function flat(g, f, fn, x = f.cx, y = f.cy) { g.save(); g.transform(f.a[0], f.a[1], f.q[0], f.q[1], x, y); fn(); g.restore(); }
// Un contour fermé à l'encre, puis sa couleur. pts : des points, ou une fonction qui trace.
function shape(g, pts, fill, w = 0, ink = INK) {
  g.beginPath();
  if (typeof pts === 'function') pts(); else for (const [x, y] of pts) g.lineTo(x, y);
  if (Array.isArray(pts)) g.closePath();
  if (w) { g.lineWidth = w; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke(); }
  if (fill) { g.fillStyle = fill; g.fill(); }
}
const line = (g, pts, color, w) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
// Une collerette d'écume au ras de l'eau.
const foam = (g, x, y, r, w, a = 0.85) => { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r, r * 0.36, 0, 0, TAU); g.stroke(); };
// Des gouttes lancées de (x, y) : n gouttes, à a (0 à 1) de leur vol, hautes de h, larges de w.
function spray(g, x, y, a, n, w, h, U, seed = 0) {
  if (a <= 0 || a >= 1) return;
  for (let i = 0; i < n; i++) {
    const k = hash(i * 3.1 + seed) * 2 - 1, up = 0.55 + 0.45 * hash(i * 7.7 + seed), X = x + k * w * a, Y = y - 4 * h * up * a * (1 - a), r = (1.7 - a) * U * (0.7 + 0.6 * hash(i * 5.3));
    g.fillStyle = 'rgba(70,120,160,0.5)'; g.fillRect(X - r + U * 0.6, Y - r + U * 0.6, r * 2, r * 2);
    g.fillStyle = `rgba(255,255,255,${1 - a * a})`; g.fillRect(X - r, Y - r, r * 2, r * 2);
  }
}

// ---------- Légendes ----------
// Moby Dick : le navire souffle comme une baleine.
function spout(g, f, t, seed) {
  const { el } = turn(t, seed, 5.2), { U } = f, [x, y] = [f.cx + (f.bow[0] - f.cx) * 0.45, f.cy + (f.bow[1] - f.cy) * 0.45 - f.high * 0.45];
  if (el > 2.1) return;
  for (let i = 0; i < 34; i++) {
    const a = el / 1.15 - (i % 17) * 0.05, m = i % 2 ? 1 : -1;
    if (a <= 0 || a >= 1) continue;
    const X = x + m * a * (7 + 5 * hash(i)) * U, Y = y - 4 * a * (1 - a) * (24 + 6 * hash(i * 3)) * U - 2 * U, r = (1.5 + 1.9 * a) * U;
    g.fillStyle = `rgba(74,128,170,${0.5 * (1 - a)})`; g.beginPath(); g.arc(X + U * 0.7, Y + U * 0.7, r, 0, TAU); g.fill();
    g.fillStyle = `rgba(255,255,255,${1 - a ** 3})`; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill();
  }
}
// Mary Celeste : un banc de brume l'avale, puis la rend.
const FOG = { every: 24, len: 7 };
const fogAt = (t, seed) => { const { el } = turn(t, seed, FOG.every); return el > FOG.len ? 0 : ease(el / 1.8) * ease((FOG.len - el) / 2); };
function fog(g, f, t, seed, { dark }) {
  const a = 0.2 + 0.8 * fogAt(t, seed), { U, L } = f, rgb = dark ? '150,172,196' : '250,252,253';
  for (let i = 0; i < 9; i++) { const s = i / 8 - 0.5, [x, y] = spot(f, s * 2.1, Math.sin(i * 2.4 + t * 0.2) * f.beam * 0.7), r = (0.2 + 0.05 * Math.sin(i * 1.7 + t * 0.4)) * L; g.save(); g.translate(x, y - f.high * 0.25); g.scale(1.3, 0.62); glow(g, 0, 0, r, rgb, fogAt(t, seed) * (dark ? 0.5 : 0.8)); g.restore(); } // le gros du banc, sur la coque
  for (let i = 0; i < 30; i++) { // des écharpes étirées sur l'eau, chacune à son pas
    const s = (hash(i * 7.7) + t * (0.012 + 0.02 * hash(i * 2.9)) * (i % 2 ? 1 : -1) + 9) % 1, far = Math.sin(s * Math.PI), [x, y] = spot(f, (s - 0.5) * 3.6, (hash(i * 3.3) - 0.5) * (f.beam * 3.4 + 26 * U)), r = (0.1 + 0.13 * hash(i * 5.1)) * L + 5 * U;
    g.save(); g.translate(x, y - f.high * 0.3 - hash(i) * 6 * U); g.scale(2.3, 0.62 + 0.2 * Math.sin(t * 0.5 + i)); glow(g, 0, 0, r, rgb, a * far * (dark ? 0.5 : 0.85)); g.restore();
  }
}
// Sinbad : l'ombre de l'oiseau géant glisse sur la mer et sur le navire.
function roc(g, f, t, seed, { dark }) {
  const { n, el } = turn(t, seed, 17);
  if (el > 5) return;
  const way = hash(n * 3.7 + seed) < 0.5 ? 1 : -1, W = f.L * 0.95 + 26 * f.U, k = el / 5, flap = 0.86 + 0.14 * Math.sin(t * 2.6), a = ease(k * 5) * ease((1 - k) * 5);
  g.save(); g.translate(f.cx + way * (k - 0.5) * f.L * 3.2, f.cy + (0.5 - k) * f.L * 1.1); g.rotate(way > 0 ? -0.33 : Math.PI + 0.33);
  for (const [s, al] of [[1.06, 0.4], [1, 0.6]]) { // le bord un peu flou d'une ombre
    g.fillStyle = dark ? `rgba(168,196,226,${0.34 * al * a})` : `rgba(10,30,52,${0.46 * al * a})`;
    g.beginPath();
    for (const m of [-1, 1]) {
      const w = m * W * 0.5 * flap * s;
      g.moveTo(W * 0.2 * s, 0); g.quadraticCurveTo(W * 0.17, w * 0.35, W * 0.13, w * 0.62); g.quadraticCurveTo(W * 0.08, w * 0.9, -W * 0.06, w);
      for (const [px, py] of [[-0.02, 0.88], [-0.13, 0.84], [-0.07, 0.72], [-0.17, 0.64], [-0.09, 0.54], [-0.16, 0.4], [-0.08, 0.16]]) g.lineTo(W * px, w * py);
      g.lineTo(-W * 0.34 * s, m * W * 0.09); g.lineTo(-W * 0.3, 0);
    }
    g.ellipse(W * 0.2, 0, W * 0.09, W * 0.045, 0, 0, TAU);
    g.fill();
  }
  g.restore();
}
// Barbe Noire : des mèches allumées grésillent dans la barbe du navire, à l'étrave.
function fuses(g, f, t, seed) {
  const { U } = f;
  for (let i = 0; i < 4; i++) {
    const k = i / 3 - 0.5, [x0, y0] = spot(f, 0.98 - Math.abs(k) * 0.9, k * f.beam * 2.2), x = x0 + f.u[0] * 5 * U, y = y0 + 1.5 * U + Math.sin(t * 2 + i) * U, on = 0.65 + 0.35 * Math.sin(t * 17 + i * 2.4 + seed);
    line(g, [[x0, y0 - 3 * U], [(x0 + x) / 2, y0], [x, y]], '#3a2a1e', 1.6 * U);
    for (let j = 0; j < 4; j++) { const p = (t * 0.55 + j / 4 + i * 0.17) % 1; g.fillStyle = `rgba(236,240,244,${0.8 * (1 - p)})`; g.beginPath(); g.arc(x - f.u[0] * p * 16 * U + Math.sin(p * 6 + i) * 2 * U, y - (3 + p * 24) * U, (1.2 + p * 3.6) * U, 0, TAU); g.fill(); }
    glow(g, x, y, 5 * U * on, '255,170,60', 0.9);
    g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(x, y, 1.4 * U, 0, TAU); g.fill(); g.fillStyle = '#fffbe6'; g.fillRect(x - 0.7 * U, y - 0.7 * U, 1.4 * U, 1.4 * U);
    for (let j = 0; j < 3; j++) { const p = (t * 2.3 + j / 3 + i * 0.21) % 1, a = hash(i * 9 + j + Math.floor(t * 2.3 + j / 3 + i * 0.21)) * TAU; g.fillStyle = `rgba(255,214,110,${1 - p})`; g.fillRect(x + Math.cos(a) * p * 7 * U, y + Math.sin(a) * p * 5 * U + p * p * 4 * U, U, U); }
  }
}
// Neptune : des dauphins bondissent à l'étrave.
function dolphins(g, f, t, seed, { sea }) {
  const { U, L } = f, s = Math.max(20 * U, L * 0.24);
  for (let i = 0; i < 4; i++) {
    const at = t / 2.7 + i * 0.29 + seed, k = (at % 1) / 0.5, m = i % 2 ? 1 : -1, b = m * (f.beam * 1.7 + (9 + 7 * (i >> 1) + (m === facing(f) ? 6 : 0)) * U), a0 = 0.35 + 0.3 * (i >> 1);
    const p = (q) => { const [x, y] = spot(f, a0 + q * 1.05, b); return [x, y - 4 * q * (1 - q) * s * 0.85]; };
    const [x0, y0] = p(0), [x1, y1] = p(1);
    if (!sea(x0, y0) || !sea(x1, y1)) continue;
    spray(g, x0, y0, k * 1.7, 9, 6 * U, 6 * U, U, i); spray(g, x1, y1, (k - 0.93) * 1.6, 11, 8 * U, 7 * U, U, i + 5);
    if (k > 0.04 && k < 0.6) foam(g, x0, y0, (3 + k * 9) * U, U, 0.8 - k); if (k > 1 && k < 1.6) foam(g, x1, y1, (3 + (k - 1) * 12) * U, U, 1.6 - k);
    if (k >= 1) continue;
    const [x, y] = p(k), [nx, ny] = p(k + 0.02), dir = nx < x ? -1 : 1;
    g.save(); g.beginPath(); g.rect(x - s * 2, y - s * 3, s * 4, s * 3 + (y0 + (y1 - y0) * k) - y + s * 0.02); g.clip(); // ce qui est encore sous l'eau ne se voit pas
    g.translate(x, y); g.rotate(Math.atan2(ny - y, nx - x)); g.scale(s, s * dir);
    const body = () => { g.moveTo(0.56, 0.03); g.quadraticCurveTo(0.42, -0.02, 0.36, -0.08); g.quadraticCurveTo(0.12, -0.22, -0.16, -0.12); g.quadraticCurveTo(-0.34, -0.05, -0.46, 0.01); g.lineTo(-0.64, -0.08); g.lineTo(-0.56, 0.04); g.lineTo(-0.62, 0.17); g.lineTo(-0.44, 0.07); g.quadraticCurveTo(-0.05, 0.16, 0.26, 0.1); g.quadraticCurveTo(0.42, 0.08, 0.56, 0.03); };
    shape(g, [[0.04, -0.14], [-0.12, -0.33], [-0.14, -0.1]], '#3f6d92', (1.6 * U) / s);
    shape(g, body, '#4f83ab', (1.6 * U) / s);
    shape(g, () => { g.moveTo(0.5, 0.045); g.quadraticCurveTo(0.2, 0.02, -0.3, 0.06); g.quadraticCurveTo(-0.02, 0.14, 0.26, 0.09); g.quadraticCurveTo(0.42, 0.07, 0.5, 0.045); }, '#eef6fb');
    shape(g, [[0.16, 0.06], [0.02, 0.24], [0.05, 0.05]], '#3f6d92');
    g.fillStyle = '#0f2233'; g.fillRect(0.33, -0.03, 0.05, 0.05);
    g.restore();
  }
}
// Robinson Crusoé : son île déserte le suit, un palmier et trois pas de sable.
function islet(g, f, t, seed, { sea }) {
  const { U, L } = f, s = Math.max(13 * U, L * 0.17), [x, y0] = spot(f, -1.5, beside(f, facing(f), s * 0.9, s * 1.2)), y = y0 + Math.sin(t * 1.1 + seed) * U;
  if (![-1.2, 0, 1.2].every((k) => sea(x + s * k, y))) return;
  const sway = Math.sin(t * 0.9 + seed) * 0.07, w = 1.7 * U;
  g.fillStyle = 'rgba(86,206,206,0.5)'; g.beginPath(); g.ellipse(x, y + s * 0.08, s * 1.35, s * 0.5, 0, 0, TAU); g.fill();
  foam(g, x, y + s * 0.06, s * (1.06 + 0.04 * Math.sin(t * 2)), 1.3 * U);
  shape(g, () => { g.moveTo(x - s * 0.95, y + s * 0.08); g.quadraticCurveTo(x - s * 0.35, y - s * 0.34, x + s * 0.2, y - s * 0.24); g.quadraticCurveTo(x + s * 0.75, y - s * 0.12, x + s * 0.95, y + s * 0.1); g.quadraticCurveTo(x, y + s * 0.42, x - s * 0.95, y + s * 0.08); }, '#f1d894', w);
  g.fillStyle = '#d9b566'; g.beginPath(); g.ellipse(x + s * 0.15, y + s * 0.12, s * 0.66, s * 0.13, 0, 0, TAU); g.fill();
  const tx = x + s * (0.42 + sway), ty = y - s * 1.42;
  const trunk = (c, l) => { g.beginPath(); g.moveTo(x - s * 0.04, y - s * 0.14); g.quadraticCurveTo(x + s * 0.02, y - s * 0.9, tx, ty); g.strokeStyle = c; g.lineWidth = l; g.lineCap = 'round'; g.stroke(); };
  trunk(INK, s * 0.17 + w); trunk('#a4713c', s * 0.17);
  for (const pass of [0, 1]) for (let i = 0; i < 6; i++) {
    const a = -0.35 + i * 1.02 + sway * 2, l = s * (0.72 + 0.1 * Math.sin(i * 2)), ex = tx + Math.cos(a) * l, ey = ty + Math.sin(a) * l * 0.55 + s * 0.2;
    const leaf = () => { g.moveTo(tx, ty); g.quadraticCurveTo((tx + ex) / 2, ty - s * 0.32 + Math.sin(a) * l * 0.2, ex, ey); g.quadraticCurveTo((tx + ex) / 2, ty - s * 0.04 + Math.sin(a) * l * 0.25, tx, ty); };
    shape(g, leaf, pass ? (i % 2 ? '#3f9f4b' : '#56bd58') : null, pass ? 0 : w);
  }
  g.fillStyle = '#7a4a24'; for (const [a, b] of [[-0.07, 0.07], [0.09, 0.09]]) { g.beginPath(); g.arc(tx + a * s, ty + b * s, s * 0.075, 0, TAU); g.fill(); }
}
// Père Noël : une guirlande de l'étrave au mât et du mât à la poupe ; des cadeaux tombent à l'eau et dansent dans le sillage.
const BULBS = ['255,206,58', '86,214,120', '92,176,255', '255,120,190', '255,244,214'];
function garland(g, f, t, seed, { dark }) {
  const { U } = f, top = [f.mast[0], f.mast[1] - 2 * U];
  let n = 0;
  for (const end of [[f.bow[0], f.bow[1] - f.high * 0.18], [f.stern[0], f.stern[1] - f.high * 0.18]]) {
    const span = Math.hypot(end[0] - top[0], end[1] - top[1]), N = Math.max(3, Math.round(span / (6.5 * U))), at = (k) => [top[0] + (end[0] - top[0]) * k, top[1] + (end[1] - top[1]) * k + 4 * k * (1 - k) * span * 0.1];
    line(g, [...Array(9)].map((_, i) => at(i / 8)), 'rgba(24,40,34,0.9)', 0.9 * U);
    for (let i = 1; i <= N; i++, n++) { const [x, y] = at(i / N), c = BULBS[n % 5], on = 0.55 + 0.45 * Math.sin(t * 3.2 + n * 1.9 + seed); glow(g, x, y + U, (dark ? 7.5 : 5.5) * U * (0.6 + 0.4 * on), c, on); g.fillStyle = `rgb(${c})`; g.beginPath(); g.arc(x, y + U, 1.7 * U, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(x - 0.8 * U, y + 0.1 * U, 0.9 * U, 0.9 * U); }
  }
}
const WRAPS = [['#3fae62', '#fff3c4'], ['#4a86d8', '#ffd24a'], ['#e06fa8', '#ffffff'], ['#f2c23c', '#3a78c8']];
function gifts(g, f, t, seed, { sea, moving }) {
  if (!moving) return;
  const { U, L } = f, s = 3.4 * U;
  for (let i = 0; i < 5; i++) {
    const at = t * 0.13 + i / 5 + seed, k = at % 1, n = Math.floor(at) * 5 + i, [c, r] = WRAPS[n % 4], [x, y0] = spot(f, -0.9 - k * 2.5, (hash(n * 3.1) - 0.5) * f.beam * 2.6), drop = Math.max(0, 1 - k * 9);
    if (!sea(x, y0)) continue;
    const y = y0 - drop * drop * 12 * U + Math.sin(t * 2.4 + i * 2) * 0.8 * U;
    g.globalAlpha = Math.min(1, (1 - k) * 4);
    if (!drop) foam(g, x, y0 + s * 0.8, s * 1.5, 0.9 * U, 0.8);
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.7 + i * 2.2) * 0.25 + drop * 2);
    shape(g, [[-s, -s], [s, -s], [s, s], [-s, s]], c, 1.4 * U); g.fillStyle = r; g.fillRect(-s * 0.24, -s, s * 0.48, s * 2); g.fillRect(-s, -s * 0.3, s * 2, s * 0.48);
    g.strokeStyle = r; g.lineWidth = 1.1 * U; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * s * 0.45, -s * 1.3, s * 0.42, s * 0.26, m * 0.5, 0, TAU); g.stroke(); }
    g.restore();
  }
  g.globalAlpha = 1;
}
// Et deux paires de rennes tirent le navire, au galop sur les vagues ; les rênes, à grelots, reviennent à l'étrave.
function reindeer(g, f, t, seed, { sea, moving }) {
  const { U, L } = f, k = Math.max(1, Math.round(0.95 * U)), side = f.u[0] < 0 ? -1 : 1, flank = Math.abs(f.u[0]), step = moving ? Math.floor(t * 9) : 1;
  const bow = [f.bow[0], f.bow[1] - f.high * 0.3], team = [];
  for (const row of [0, 1]) for (const m of [-1, 1]) { // de profil, l'un derrière l'autre ; cap au nord ou au sud, la paire s'écarte
    const far = m !== facing(f), a = 1 + ((21 + row * (18 + 9 * flank)) * k * 2) / L, [x, y0] = spot(f, a, m * (11 + 2 * (1 - flank)) * k), hop = moving ? Math.abs(Math.sin(t * 7 + row * 1.4 + (far ? 0.9 : 0) + seed)) * 1.6 * k : 0;
    team.push({ x, y: y0 - 5 * k - hop, y0: y0 + 4 * k, far, row, step: step + row + (far ? 2 : 0) });
  }
  if (!team.every((d) => sea(d.x, d.y0))) return;
  for (const d of team) { g.fillStyle = 'rgba(8,28,48,0.3)'; g.beginPath(); g.ellipse(d.x, d.y0, 9 * k, 2.6 * k, 0, 0, TAU); g.fill(); if (moving) spray(g, d.x - side * 6 * k, d.y0, (t * 2.1 + d.row * 0.5 + (d.far ? 0.25 : 0)) % 1, 6, 5 * k, 5 * k, U, d.row * 3 + (d.far ? 7 : 0)); }
  team.sort((p, q) => p.y0 - q.y0);
  for (const d of team) drawDeer(g, d.x, d.y, k, side, d.step, d.far);
  for (const far of [true, false]) { // les rênes : du premier renne au second, puis à l'étrave
    const [near, lead] = [0, 1].map((r) => team.find((d) => d.far === far && d.row === r)), at = (d) => [d.x + side * 4 * k, d.y - 1.5 * k], [A, B] = [at(lead), at(near)], sag = 2.5 * k;
    for (const [c, w] of [['rgba(40,14,12,0.75)', 2.2], ['#d8342a', 1.2]]) { g.beginPath(); g.moveTo(...A); g.quadraticCurveTo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + sag * 0.6, ...B); g.quadraticCurveTo((B[0] + bow[0]) / 2, (B[1] + bow[1]) / 2 + sag, ...bow); g.strokeStyle = c; g.lineWidth = w * U; g.lineCap = 'round'; g.stroke(); }
    for (const q of [0.3, 0.55, 0.8]) { const x = B[0] + (bow[0] - B[0]) * q, y = B[1] + (bow[1] - B[1]) * q + 4 * q * (1 - q) * sag * 0.5; g.fillStyle = '#5a3a08'; g.beginPath(); g.arc(x, y + U, 1.7 * U, 0, TAU); g.fill(); g.fillStyle = '#ffc93c'; g.beginPath(); g.arc(x, y + U, 1.2 * U, 0, TAU); g.fill(); }
  }
}
// Ulysse : deux sirènes sortent de l'eau sur leur rocher, et chantent.
const SIRENS = { every: 27, len: 8 };
function sirens(g, f, t, seed, { sea }) {
  const { n, el } = turn(t, seed, SIRENS.every);
  if (el > SIRENS.len) return;
  const { U, L } = f, s = Math.max(17 * U, L * 0.2), up = ease(el / 1.3) * ease((SIRENS.len - el) / 1.2), [x, y] = spot(f, 0.5 - (el / SIRENS.len) * 1.1, beside(f, facing(f), s * 1.02, s * 1.3));
  if (![-1.1, 0, 1.1].every((k) => sea(x + s * k, y))) return;
  foam(g, x, y + s * 0.04, s * (0.95 + 0.04 * Math.sin(t * 2.2)), 1.3 * U, 0.85 * Math.min(1, up * 3));
  g.save(); g.beginPath(); g.rect(x - s * 2, y - s * 3, s * 4, s * 3.12); g.clip(); g.translate(x, y + s * 1.9 * (1 - up));
  const w = (1.7 * U) / s; g.scale(s, s);
  shape(g, [[-0.9, 0.2], [-0.8, -0.12], [-0.5, -0.3], [-0.2, -0.24], [0.06, -0.42], [0.42, -0.36], [0.66, -0.12], [0.9, 0.2]], '#7d8794', w);
  shape(g, [[-0.8, -0.12], [-0.5, -0.3], [-0.2, -0.24], [0.06, -0.42], [0.42, -0.36], [0.1, -0.2], [-0.4, -0.12]], '#a9b3bd');
  for (const [mx, my, m, hair, tail] of [[-0.42, -0.24, -1, '#c4602c', '#2f9f93'], [0.24, -0.36, 1, '#e9c254', '#4d86c9']]) {
    g.save(); g.translate(mx, my); g.scale(m * 0.85, 0.85); g.rotate(Math.sin(t * 1.6 + mx * 9) * 0.05);
    const T = (c, l) => { g.beginPath(); g.moveTo(0, -0.02); g.quadraticCurveTo(0.34, 0.12, 0.46, -0.06); g.strokeStyle = c; g.lineWidth = l; g.lineCap = 'round'; g.stroke(); };
    T(INK, 0.17 + w); T(tail, 0.17);
    shape(g, () => { g.moveTo(0.46, -0.06); g.quadraticCurveTo(0.36, -0.28, 0.5, -0.34); g.quadraticCurveTo(0.54, -0.2, 0.7, -0.26); g.quadraticCurveTo(0.66, -0.08, 0.46, -0.06); }, tail, w);
    shape(g, () => g.ellipse(-0.06, -0.46, 0.15, 0.26, 0.15, 0, TAU), hair, w); // la chevelure dans le dos
    line(g, [[0, -0.04], [0, -0.34]], INK, 0.13 + w); line(g, [[0, -0.04], [0, -0.34]], '#f2c9a2', 0.13);
    line(g, [[0.02, -0.32], [0.16, -0.42], [0.2, -0.56]], '#f2c9a2', 0.055);
    shape(g, () => g.arc(0.01, -0.54, 0.105, 0, TAU), '#f2c9a2'); shape(g, () => g.ellipse(-0.03, -0.6, 0.12, 0.08, -0.4, 0, TAU), hair);
    g.restore();
  }
  g.restore();
  if (up < 0.9) return;
  for (let i = 0; i < 4; i++) { // leur chant monte vers le navire
    const k = (t * 0.26 + i / 4) % 1, m = i % 2 ? 1 : -1, X = x + m * s * (0.75 + 0.35 * Math.sin(k * 3.1)) + (f.cx - x) * k * 0.4 + Math.sin(k * 8 + i) * 2 * U, Y = y - s * (0.7 + 1.5 * k), a = Math.min(1, k * 5) * Math.min(1, (1 - k) * 2.5), q = 1.25 * U;
    for (const [c, d] of [[`rgba(66,30,84,${0.8 * a})`, 1], [`rgba(255,196,234,${a})`, 0]]) { g.fillStyle = g.strokeStyle = c; g.lineWidth = d ? 2.6 * U : 1.1 * U; g.beginPath(); g.ellipse(X, Y, 1.7 * q, 1.25 * q, -0.4, 0, TAU); g.fill(); if (d) g.stroke(); g.beginPath(); g.moveTo(X + 1.5 * q, Y); g.lineTo(X + 1.5 * q, Y - 6 * q); g.quadraticCurveTo(X + 4 * q, Y - 5 * q, X + 3.4 * q, Y - 3 * q); g.stroke(); }
  }
}
// Christophe Colomb : deux caravelles l'escortent, une de chaque côté.
function caravels(g, f, t, seed, { sea, moving }) {
  const { U, L } = f, s = Math.max(24 * U, L * 0.36), dir = f.u[0] < 0 ? -1 : 1, w = (1.6 * U) / s;
  for (const m of f.q[1] >= 0 ? [-1, 1] : [1, -1]) {
    const [x, y0] = spot(f, m > 0 ? -0.35 : -0.75, beside(f, m, s * 0.72, s * 0.75, s * 0.12)), y = y0 + Math.sin(t * 1.5 + m + seed) * U;
    if (![-0.6, 0, 0.6].every((k) => sea(x + s * k, y))) continue;
    if (moving) for (const j of [0, 1]) line(g, [[x - f.u[0] * s * 0.45, y + (j ? 2.4 : -0.4) * U], [x - f.u[0] * s * (0.95 + 0.1 * Math.sin(t * 5 + j)), y - f.u[1] * s * 0.5 + (j ? 3.4 : -1) * U]], 'rgba(255,255,255,0.7)', 1.2 * U);
    g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.5 + m + seed) * 0.035); g.scale(s * dir, s);
    for (const [px, h] of [[-0.24, 0.62], [0.12, 0.78]]) line(g, [[px, 0], [px, -h]], '#4a2f1a', 0.035);
    line(g, [[0.44, -0.12], [0.64, -0.26]], '#4a2f1a', 0.035);
    const sail = (x0, y1, wd, hg) => { const fill = 0.05 + 0.015 * Math.sin(t * 2 + x0 * 9); shape(g, () => { g.moveTo(x0 - wd / 2, y1 - hg); g.lineTo(x0 + wd / 2, y1 - hg); g.quadraticCurveTo(x0 + wd / 2 + fill * 2, y1 - hg / 2, x0 + wd / 2, y1); g.quadraticCurveTo(x0, y1 + fill, x0 - wd / 2, y1); g.quadraticCurveTo(x0 - wd / 2 + fill * 2, y1 - hg / 2, x0 - wd / 2, y1 - hg); }, '#fbf1d6', w); g.fillStyle = 'rgba(196,164,110,0.45)'; g.fillRect(x0 - wd / 2 + 0.03, y1 - hg * 0.24, wd - 0.05, hg * 0.2); g.fillStyle = '#c1722c'; g.fillRect(x0 - 0.018 + fill, y1 - hg * 0.8, 0.045, hg * 0.5); g.fillRect(x0 - 0.07 + fill, y1 - hg * 0.65, 0.15, 0.045); };
    sail(-0.24, -0.16, 0.28, 0.4); sail(0.13, -0.14, 0.34, 0.56);
    shape(g, () => { g.moveTo(-0.52, -0.24); g.lineTo(-0.3, -0.2); g.lineTo(-0.26, -0.07); g.lineTo(0.3, -0.07); g.lineTo(0.5, -0.17); g.quadraticCurveTo(0.44, 0.06, 0.28, 0.1); g.lineTo(-0.34, 0.1); g.quadraticCurveTo(-0.48, 0.04, -0.52, -0.24); }, '#8a5427', w);
    line(g, [[-0.44, -0.03], [0.4, -0.03]], '#d39a4e', 0.035);
    const fl = Math.sin(t * 6 + m) * 0.02; shape(g, [[0.12, -0.78], [-0.02, -0.75 + fl], [0.12, -0.7]], '#e8b23a');
    g.restore();
    line(g, [[x - s * 0.36, y + s * 0.1], [x + s * 0.34, y + s * 0.1]], 'rgba(255,255,255,0.85)', 1.2 * U);
  }
}

// ---------- L'espace ----------
// Goldorak : une soucoupe tourne autour du navire.
function saucer(g, f, t, seed) {
  const { U, L } = f, a = t * 1.05 + seed, rx = L * 0.44 + 13 * U, x = f.cx + Math.cos(a) * rx, y = f.cy - f.high - 9 * U + Math.sin(a) * rx * 0.34 + Math.sin(t * 3) * U, s = (8.5 + 1.7 * Math.sin(a)) * U, tilt = -Math.sin(a) * 0.22;
  glow(g, x + 4 * U, y + f.high + 17 * U, 7 * U, '12,34,52', 0.3);
  for (let i = 1; i < 6; i++) { const b = a - i * 0.09; g.fillStyle = `rgba(255,255,255,${0.42 * (1 - i / 6)})`; g.beginPath(); g.ellipse(f.cx + Math.cos(b) * rx, f.cy - f.high - 9 * U + Math.sin(b) * rx * 0.34 + Math.sin(t * 3) * U, s * 0.8 * (1 - i / 9), s * 0.16, 0, 0, TAU); g.fill(); }
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, s);
  const w = (1.6 * U) / s, disc = (rx2, ry, dy) => () => g.ellipse(0, dy, rx2, ry, 0, 0, TAU);
  shape(g, disc(0.44, 0.4, -0.2), '#ffd24a', w); shape(g, () => g.ellipse(-0.14, -0.38, 0.12, 0.1, -0.5, 0, TAU), '#fff8dc');
  shape(g, disc(1.12, 0.34, 0), '#e4ebf2', w); shape(g, () => { g.ellipse(0, 0, 1.12, 0.34, 0, 0, Math.PI); }, '#9aa9ba');
  shape(g, disc(0.6, 0.13, -0.08), '#f7fafc');
  for (let i = 0; i < 5; i++) { const on = Math.floor(t * 7 + i) % 5 < 2; g.fillStyle = on ? '#fff3a0' : '#4f6b8c'; g.beginPath(); g.arc(-0.76 + i * 0.38, 0.12 + 0.06 * Math.cos((i - 2) * 0.7), 0.085, 0, TAU); g.fill(); }
  g.restore();
}
// Cobra : des salves de lumière partent de l'étrave.
function beams(g, f, t, seed, { sea }) {
  const { n, el } = turn(t, seed, 2.7), { U, L } = f;
  if (el > 1.1) return;
  for (let i = 0; i < 3; i++) {
    const k = (el - i * 0.14) / 0.6, fan = (i - 1) * 0.11 + (hash(n * 3 + i) - 0.5) * 0.05;
    if (k <= 0 || k >= 1) continue;
    const reach = L * 1.75, x0 = f.bow[0], y0 = f.bow[1] - f.high * 0.25, c = Math.cos(fan), s = Math.sin(fan), dx = (f.u[0] * c - f.u[1] * s) * reach, dy = (f.u[0] * s + f.u[1] * c) * reach, p = (q) => [x0 + dx * q, y0 + dy * q];
    if (![0.35, 0.7, 1].every((q) => sea(...p(q)))) continue;
    const a = p(Math.max(0, k * 1.15 - 0.3)), b = p(Math.min(1, k * 1.15)), al = Math.min(1, (1 - k) * 3);
    for (const [col, w] of [[`rgba(20,120,220,${0.35 * al})`, 7], [`rgba(70,206,255,${0.95 * al})`, 3.6], [`rgba(255,255,255,${al})`, 1.6]]) line(g, [a, b], col, w * U);
    if (k < 0.3) { glow(g, x0, y0, 15 * U * (1 - k * 2), '120,224,255', 0.95); star(g, x0, y0, 9 * U * (1 - k * 2), '#8fe6ff'); }
  }
}
// Kirk, Picard, Spock : le navire scintille, s'efface et se recompose.
const BEAM = { every: 17, len: 4.4 };
const beamAt = (t, seed) => { const { el } = turn(t, seed, BEAM.every); return el > BEAM.len ? 0 : ease(el / 1.5) * ease((BEAM.len - el) / 1.5); };
function transport(g, f, t, seed) {
  const a = beamAt(t, seed), { U, L } = f;
  if (!a) return;
  for (let i = 0; i < 90; i++) {
    const at = t * 1.6 + i * 0.61, n = Math.floor(at), k = at - n, [x, y] = spot(f, (hash(n * 7.3 + i) - 0.5) * 2, (hash(n * 3.9 + i * 1.7) - 0.5) * f.beam * 2), al = a * Math.sin(k * Math.PI), h = (3 + 8 * hash(i * 2.3)) * U, Y = y - hash(i * 5.7 + n) * f.high - (k - 0.5) * 9 * U;
    g.fillStyle = `rgba(${i % 3 ? '255,214,110' : '120,206,255'},${0.55 * al})`; g.fillRect(x - 1.1 * U, Y - h * 0.6, 2.2 * U, h * 1.2);
    g.fillStyle = `rgba(255,255,255,${al})`; g.fillRect(x - 0.5 * U, Y - h / 2, U, h);
  }
  for (const k of [-0.6, 0, 0.6]) { const [x, y] = spot(f, k, 0); glow(g, x, y - f.high * 0.4, L * 0.27, '255,236,170', 0.55 * a); }
}
// Raynor : deux chasseurs l'escortent, ils se croisent et se redressent.
function fighters(g, f, t, seed) {
  const { U, L } = f, s = Math.max(9 * U, L * 0.12), rot = Math.atan2(f.u[1], f.u[0]);
  for (const m of [-1, 1]) {
    const w = Math.sin(t * 0.7 + seed), b = (v) => beside(f, m, s * 1.7, s * 1.5, s * 0.8) + m * s * 0.5 * Math.cos(v * 0.7 + seed), p = (v) => { const [x, y] = spot(f, 0.75 + 0.3 * Math.sin(v * 0.5 + m), b(v)); return [x, y - (m === facing(f) ? 0 : f.high * 0.5) - (3 + 3 * m * Math.sin(v * 0.7)) * U]; };
    const [x, y] = p(t), tail = s * 0.85;
    glow(g, x + 3 * U, y + 12 * U, s * 0.7, '12,34,52', 0.28);
    for (let i = 0; i < 9; i++) { const k = i / 9; g.fillStyle = `rgba(${i < 3 ? '190,236,255' : '255,255,255'},${0.75 * (1 - k)})`; g.beginPath(); g.arc(x - f.u[0] * (tail + k * s * 2.6), y - f.u[1] * (tail + k * s * 2.6), s * (0.17 - 0.1 * k), 0, TAU); g.fill(); }
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s * (0.86 + 0.14 * w * m));
    const W = (1.6 * U) / s;
    shape(g, [[0.1, 0.2], [-0.35, 1], [-0.62, 1], [-0.5, 0.2], [-0.5, -0.2], [-0.62, -1], [-0.35, -1], [0.1, -0.2]], '#8496aa', W);
    shape(g, [[1, 0], [0.4, 0.2], [-0.75, 0.24], [-0.75, -0.24], [0.4, -0.2]], '#ccd8e3', W);
    shape(g, () => g.ellipse(0.32, 0, 0.24, 0.1, 0, 0, TAU), '#ffb648'); shape(g, () => g.ellipse(-0.78, 0, 0.12, 0.17, 0, 0, TAU), '#9fe6ff');
    for (const q of [-1, 1]) { g.fillStyle = '#3f5d86'; g.fillRect(-0.52, q * 0.78 - 0.07, 0.24, 0.14); }
    g.restore();
  }
}
// Skynet, le capitaine : deux yeux rouges s'allument à l'étrave, et leur lumière court sur l'eau. Ils s'éteignent un instant,
// grésillent, et se rallument.
const EYES = { every: 9, off: 0.7, back: 0.6 };
function eyesAt(t, seed) {
  const { el } = turn(t, seed, EYES.every), q = (el - EYES.off) / EYES.back;
  return el < 0.15 ? 1 - el / 0.15 : q < 0 ? 0 : q < 1 ? (hash(Math.floor(el * 22)) < 0.35 + 0.65 * q ? 0.45 + 0.55 * q : 0.08) : 0.94 + 0.06 * Math.sin(t * 5);
}
const look = (t, seed) => Math.sin(t * 0.75 + seed) * 0.42 + Math.sin(t * 0.31 + seed * 2) * 0.16; // il cherche, d'un bord à l'autre
function redLight(g, f, t, seed, { dark }) {
  const on = eyesAt(t, seed), { L } = f, R = L * 1.2;
  if (on < 0.05) return;
  flat(g, f, () => {
    for (const m of [-1, 1]) {
      g.save(); g.translate(L * 0.4, m * f.beam * 0.5); g.rotate(look(t, seed));
      const G = g.createLinearGradient(0, 0, R, 0); G.addColorStop(0, `rgba(255,30,24,${(dark ? 0.62 : 0.55) * on})`); G.addColorStop(0.55, `rgba(255,30,24,${0.2 * on})`); G.addColorStop(1, 'rgba(255,30,24,0)');
      g.fillStyle = G; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, -0.13, 0.13); g.closePath(); g.fill();
      g.restore();
    }
  });
}
function eyes(g, f, t, seed) {
  const on = eyesAt(t, seed), { U } = f;
  for (const m of [-1, 1]) {
    const [x, y0] = spot(f, 0.72, m * (f.beam * 0.5 + 1.2 * U)), y = y0 - f.high * 0.34, r = 2.1 * U;
    g.fillStyle = '#14181d'; g.beginPath(); g.arc(x, y, r * 1.4, 0, TAU); g.fill();
    if (on < 0.05) { g.fillStyle = '#4a1512'; g.beginPath(); g.arc(x, y, r * 0.8, 0, TAU); g.fill(); continue; }
    glow(g, x, y, 9.5 * U * (0.7 + 0.3 * on), '255,36,28', 0.9 * on);
    g.fillStyle = `rgba(255,40,30,${on})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = `rgba(255,220,200,${on})`; g.beginPath(); g.arc(x, y, r * 0.45, 0, TAU); g.fill();
  }
}
// Skynet, le navire : une coque de métal liquide. Des reflets y courent ; de temps en temps il fond en une flaque brillante, qui
// file sur l'eau, puis se redresse et redevient un navire.
const MELT = { every: 15, down: 1.5, flow: 2.2, up: 1.5 };
function meltAt(t, seed) {
  const { n, el } = turn(t, seed, MELT.every), a = el - MELT.down - MELT.flow;
  return { n, el, m: a > MELT.up ? 0 : a > 0 ? 1 - ease(a / MELT.up) : ease(el / MELT.down) };
}
function puddle(g, f, t, seed) {
  const { n, el, m } = meltAt(t, seed), { U, L } = f;
  if (!m) return;
  const W = f.beam * (1.15 + 0.75 * m), H = L * (0.5 + 0.05 * m), N = 44, wob = (q) => 1 + m * (0.1 * Math.sin(q * 3 + t * 3.1 + n) + 0.07 * Math.sin(q * 5 - t * 4.3) + 0.045 * Math.sin(q * 8 + t * 6));
  const edge = (s, oy = 0) => { g.beginPath(); for (let i = 0; i < N; i++) { const q = (i / N) * TAU, w = wob(q); g.lineTo(Math.cos(q) * H * s * w, Math.sin(q) * W * s * w + oy); } g.closePath(); };
  g.globalAlpha = ease(m * 1.8);
  flat(g, f, () => {
    g.fillStyle = 'rgba(8,24,42,0.42)'; edge(1.04, 2.2 * U); g.fill();
    const G = g.createLinearGradient(-H * 0.4, -W, H * 0.4, W);
    for (const [p, c] of [[0, '#f8fbff'], [0.2, '#9fb0c0'], [0.36, '#3e4c5c'], [0.46, '#dfe9f2'], [0.58, '#ffffff'], [0.7, '#7c8d9e'], [0.84, '#2f3b49'], [1, '#c7d4df']]) G.addColorStop(p, c);
    g.fillStyle = G; edge(1); g.fill(); g.strokeStyle = 'rgba(20,30,42,0.85)'; g.lineWidth = 1.3 * U; g.stroke();
    g.save(); edge(0.97); g.clip(); // les reflets, qui coulent vers la poupe
    for (let i = 0; i < 6; i++) { const p = ((t * 0.42 + i / 6) % 1) * 2.4 - 1.2, w = W * (0.35 + 0.4 * hash(i * 3.7)); g.strokeStyle = i % 2 ? 'rgba(40,54,70,0.5)' : 'rgba(255,255,255,0.9)'; g.lineWidth = (i % 2 ? 2.4 : 1.7) * U; g.beginPath(); for (let j = 0; j <= 10; j++) { const v = (j / 10 - 0.5) * 2 * w; g.lineTo(-p * H + Math.cos((v / w) * 1.4) * H * 0.14 + Math.sin(j + t * 3) * U, v); } g.stroke(); }
    g.restore();
  });
  // Des gouttes qui rejoignent la flaque.
  if (el > MELT.down * 0.5) for (let i = 0; i < 7; i++) { const k = (t * 0.5 + hash(i * 5.3 + n)) % 1, [x, y] = spot(f, -1.1 - (1 - k) * 0.7, (hash(i * 2.9 + n) - 0.5) * W * 2.2 * (1 - k * 0.6)), r = (1.4 + 2.2 * hash(i * 7.1)) * U * Math.sin(k * Math.PI); g.fillStyle = '#4b5a6b'; g.beginPath(); g.ellipse(x, y + 0.6 * U, r * 1.5, r, 0, 0, TAU); g.fill(); g.fillStyle = '#eef4fa'; g.beginPath(); g.ellipse(x, y, r * 1.2, r * 0.75, 0, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
}
// Les reflets sur la coque debout : un éclat blanc qui court de l'étrave à la poupe.
function chromeShine(g, f, t, seed) {
  const { m } = meltAt(t, seed), { U } = f;
  if (m > 0.1) return;
  for (let i = 0; i < 2; i++) { const k = (t * 0.33 + seed + i * 0.5) % 1, a = Math.sin(k * Math.PI), [x, y] = spot(f, 0.86 - k * 1.72, facing(f) * f.beam * 0.35); star(g, x, y - f.high * 0.42, (3 + 4.5 * a) * U, `rgba(214,236,255,${a})`, `rgba(255,255,255,${a})`); }
}

// ---------- L'équipage au chapeau de paille, et ceux qu'il croise ----------
// Luffy : le navire s'étire comme du caoutchouc, la poupe à sa place, et revient d'un coup.
const STRETCH = { every: 8, len: 2.3 };
function stretchAt(t, seed) {
  const { el } = turn(t, seed, STRETCH.every);
  if (el > STRETCH.len) return null;
  if (el < 0.35) return { stretch: 1 - 0.13 * Math.sin((el / 0.35) * Math.PI / 2) };
  if (el < 0.8) return { stretch: 0.87 + 0.83 * ease((el - 0.35) / 0.35) };
  const q = el - 0.8;
  const w = 0.7 * Math.exp(-q * 3.4) * Math.cos(q * 15);
  return { stretch: 1 + (w < 0 ? 0.45 : 1) * w };
}
// Franky, et le Thousand Sunny : le navire bondit hors de l'eau.
const LEAP = { every: 21, len: 2.5, ready: 0.4, high: 0.42 };
const leapAt = (el) => { const k = (el - LEAP.ready) / (LEAP.len - LEAP.ready); return { el, k, lift: k > 0 && k < 1 ? 4 * k * (1 - k) * LEAP.high : 0 }; };
const leapPose = (el) => { const { lift } = leapAt(el); return lift ? { lift } : null; };
const leapEl = (t, seed) => turn(t, seed, LEAP.every).el;
function leapUnder(g, f, at, push = '236,196,140') {
  const { el, k, lift } = leapAt(at), { U, L } = f;
  if (el < 0 || el > LEAP.len + 1.2) return;
  if (lift) flat(g, f, () => { g.fillStyle = `rgba(10,32,54,${0.42 - 0.45 * lift})`; g.beginPath(); g.ellipse(0, 0, (L / 2) * (0.96 - 0.25 * lift), f.beam * (0.95 - 0.3 * lift), 0, 0, TAU); g.fill(); });
  // La poussée à la poupe, puis la gerbe du retour.
  const puff = (at, a, n, spread, rgb) => { if (a > 0 && a < 1) for (let i = 0; i < n; i++) { const [x, y] = spot(f, at - (at < 0 ? a * (0.25 + 0.55 * hash(i * 3.3)) : 0) + (at < 0 ? 0 : (hash(i * 9.1) - 0.5) * 2), (hash(i * 5.9) - 0.5) * f.beam * spread * (1 + a)), r = (2.4 + 5 * hash(i * 2.1)) * U * (0.6 + a); g.fillStyle = `rgba(${i % 3 ? '255,255,255' : rgb},${0.95 * (1 - a) ** 0.8})`; g.beginPath(); g.arc(x, y - 4 * a * (1 - a) * 9 * U * hash(i * 7.7), r, 0, TAU); g.fill(); } };
  puff(-0.95, (el - LEAP.ready + 0.1) / 1.1, 30, 2.6, push);
  puff(0, (k - 0.97) * 2.2, 44, 3.6, '206,230,244');
}
// Zoro : trois coups de sabre fendent la mer à côté de lui.
function cuts(g, f, t, seed, { sea }) {
  const { n, el } = turn(t, seed, 6);
  if (el > 2.1) return;
  const { U, L } = f, W = L * 0.46, m = facing(f) * (hash(n * 5.7 + seed) < 0.7 ? 1 : -1), at = (k) => spot(f, 0.25 + k, beside(f, m, W * 0.9, W, W * 0.6)), [x, y] = at(0);
  if (![-0.6, 0, 0.6].every((k) => sea(...at(k)))) return;
  g.save(); g.translate(x, y);
  for (let i = 0; i < 3; i++) {
    const k = ease((el - i * 0.13) / 0.16), out = ease((el - 0.9 - i * 0.12) / 0.9), a = 1 - out;
    if (!k || !a) continue;
    g.save(); g.translate((i - 1) * 9 * U * f.u[0], (i - 1) * 8 * U); g.rotate(-0.62 * (f.u[0] < 0 ? -1 : 1) + (i - 1) * 0.1);
    const arc = W * 0.36, h = (3.4 - 2.4 * out) * U, blade = (q) => () => { g.moveTo(-W, 0); g.quadraticCurveTo(-W + W * k, -(arc + h * q) * k, -W + 2 * W * k, 0); g.quadraticCurveTo(-W + W * k, -(arc - h * q) * k, -W, 0); };
    g.globalAlpha = a; shape(g, blade(1), '#6fe8b4', 1.6 * U, 'rgba(14,84,68,0.8)'); shape(g, blade(0.62), '#ffffff');
    if (el < 0.7) star(g, -W + 2 * W * k, 0, 7 * U * (1 - el / 0.7), '#b8ffe0');
    g.restore();
  }
  g.restore();
}
// Nami : des mandarines dansent dans son sillage.
function tangerines(g, f, t, seed, { sea, moving }) {
  const { U } = f;
  for (let i = 0; i < 12; i++) {
    const at = (moving ? t * 0.11 : 0) + i / 12 + seed, k = at % 1, n = Math.floor(at) * 12 + i, [x, y0] = spot(f, -0.85 - k * 2.6, (hash(n * 3.1) - 0.5) * f.beam * (2.2 + 2.6 * k)), y = y0 + Math.sin(t * 2.6 + i * 1.9) * 0.9 * U, r = (2.5 + 0.9 * hash(n * 1.3)) * U;
    if (!sea(x, y)) continue;
    g.globalAlpha = Math.min(1, k * 10, (1 - k) * 4);
    foam(g, x, y0 + r * 0.75, r * 1.5, 0.9 * U, 0.85);
    shape(g, () => g.arc(x, y, r, 0, TAU), '#ff9420', 1.4 * U, 'rgba(120,52,8,0.85)');
    g.fillStyle = '#ffd08a'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.32, r * 0.34, 0, TAU); g.fill();
    shape(g, () => g.ellipse(x + r * 0.5, y - r * 1.02, r * 0.6, r * 0.28, -0.5, 0, TAU), '#3f9f4b');
  }
  g.globalAlpha = 1;
}
// Usopp : il tire à la fronde, et le coup s'ouvre en fleur verte.
function bloom(g, f, t, seed) {
  const { n, el } = turn(t, seed, 4.6), { U, L } = f, m = hash(n * 4.1 + seed) < 0.5 ? -1 : 1, x0 = f.cx + (f.bow[0] - f.cx) * 0.5, y0 = f.cy + (f.bow[1] - f.cy) * 0.5 - f.high * 0.5, x1 = x0 + m * (0.1 + 0.2 * hash(n * 2.9)) * L, y1 = y0 - 30 * U - hash(n * 7.1) * 8 * U;
  if (el < 0.55) { for (let i = 0; i < 6; i++) { const k = Math.max(0, el / 0.55 - i * 0.05), x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * (1 - (1 - k) ** 2); g.fillStyle = `rgba(40,110,40,${1 - i / 6})`; g.beginPath(); g.arc(x, y, (2.6 - i * 0.3) * U, 0, TAU); g.fill(); } return; }
  const k = (el - 0.55) / 2.1;
  if (k >= 1) return;
  const R = 14 * U * (1 - (1 - Math.min(1, k * 2.6)) ** 3), a = Math.min(1, (1 - k) * 2.2), y = y1 + k * k * 7 * U;
  g.save(); g.translate(x1, y); g.globalAlpha = a; g.rotate(n + k * 0.5);
  for (const pass of [0, 1]) for (let i = 0; i < 6; i++) { g.save(); g.rotate((i * TAU) / 6); shape(g, () => { g.moveTo(0, 0); g.quadraticCurveTo(R * 0.55, -R * 0.42, R, 0); g.quadraticCurveTo(R * 0.55, R * 0.42, 0, 0); }, pass ? (i % 2 ? '#8ce04e' : '#5cc443') : null, pass ? 0 : 2 * U, 'rgba(16,72,30,0.9)'); g.restore(); }
  shape(g, () => g.arc(0, 0, R * 0.24, 0, TAU), '#fff0a0');
  for (let i = 0; i < 9; i++) { const q = (i * TAU) / 9 + 0.2; g.fillStyle = i % 2 ? '#fff6b8' : '#b6f58a'; const r = R * (0.9 + 1.1 * k); g.fillRect(Math.cos(q) * r - U, Math.sin(q) * r - U, 2 * U, 2 * U); }
  g.restore();
}
// Sanji : des cœurs montent de la cheminée, à la place de la fumée.
function hearts(g, f, t, seed) {
  const { U, funnel: [x, y], u } = f;
  for (let i = 0; i < 5; i++) {
    const k = (t * 0.17 + i / 5 + seed) % 1, s = (2.6 + 5.4 * Math.min(1, k * 1.7)) * U * (1 + 0.09 * Math.sin(t * 7 + i * 2)), X = x - u[0] * k * 32 * U + Math.sin(k * 8 + i * 2) * 3.4 * U, Y = y - (4 + k * 35) * U;
    g.save(); g.translate(X, Y); g.rotate(Math.sin(t * 1.9 + i) * 0.22); g.scale(s, s); g.globalAlpha = Math.min(1, k * 8) * Math.min(1, (1 - k) * 2.6);
    shape(g, () => { g.moveTo(0, 0.85); g.bezierCurveTo(-1.35, -0.1, -0.85, -1.05, 0, -0.45); g.bezierCurveTo(0.85, -1.05, 1.35, -0.1, 0, 0.85); }, '#ff5f9c', (1.7 * U) / s, 'rgba(120,16,66,0.85)');
    shape(g, () => g.ellipse(-0.42, -0.3, 0.2, 0.13, -0.6, 0, TAU), '#ffd6e6');
    g.restore();
  }
}
// Chopper : des pétales de cerisier tombent autour de lui comme de la neige.
function petals(g, f, t, seed) {
  const { cx, cy, hw, hh, U } = f, W = hw * 2 + 64 * U, H = hh * 2 + 58 * U, n = Math.round(22 + f.L / (5 * U));
  for (let i = 0; i < n; i++) {
    const near = i % 3, k = (t * (0.07 + 0.025 * near) + i * 0.0831 * 1.7 + seed) % 1, X = cx - W / 2 + (((i * 0.61803 + seed) % 1) + t * 0.02) % 1 * W + Math.sin(t * 1.3 + i * 1.9) * 6 * U, Y = cy - hh - 34 * U + k * H, r = [2, 2.7, 3.6][near] * U;
    if (Math.hypot((X - cx) / (W / 2), (Y - cy) / (H / 2)) > 1) continue;
    g.save(); g.translate(X, Y); g.rotate(t * (0.8 + 0.3 * near) + i * 2.1); g.scale(1, 0.55 + 0.4 * Math.sin(t * 2.4 + i)); g.globalAlpha = Math.min(1, 2 * Math.sin(k * Math.PI));
    shape(g, () => { g.moveTo(-r, 0); g.quadraticCurveTo(-r * 0.2, -r * 1.15, r, -r * 0.3); g.lineTo(r * 0.62, 0); g.lineTo(r, r * 0.3); g.quadraticCurveTo(-r * 0.2, r * 1.15, -r, 0); }, i % 4 ? '#ffb3d1' : '#fff0f6', U, 'rgba(176,56,112,0.75)');
    g.restore();
  }
}
// Nico Robin : des bras fleurissent le long de la coque et rament. side : le bord (1 ou -1).
function arms(g, f, t, seed, side) {
  const { U } = f, n = Math.max(4, Math.round(f.L / (15 * U))), l = Math.max(12 * U, f.beam * 1.05), b0 = f.beam * 0.82;
  for (let i = 0; i < n; i++) {
    const a = -0.7 + (1.36 * i) / (n - 1), row = t * 2.5 - i * 0.28 + seed, sweep = Math.cos(row) * (6 * U + l * 0.45) / (f.L / 2), up = Math.max(0, Math.sin(row)) * 5 * U, thick = Math.max(2 * U, l * 0.11), rise = f.side ? f.high * 0.28 : 2 * U;
    const [x0, y0] = spot(f, a, side * b0), [x2, y2] = spot(f, a + sweep, side * (b0 + (f.side ? l * 2.6 : l))), p0 = [x0, y0 - rise], p2 = [x2, y2 - up], p1 = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2 - 4 * U - up * 0.4];
    if (up < U) foam(g, x2, y2, 4 * U, U, 0.8);
    line(g, [p0, p1, p2], 'rgba(74,34,20,0.9)', thick + 1.8 * U); line(g, [p0, p1, p2], '#f0bd93', thick);
    g.fillStyle = '#f0bd93'; g.strokeStyle = 'rgba(74,34,20,0.9)'; g.lineWidth = U; g.beginPath(); g.arc(p2[0], p2[1], thick * 0.82, 0, TAU); g.stroke(); g.fill();
    for (let j = 0; j < 4; j++) { const q = (j * TAU) / 4 + i; g.fillStyle = j % 2 ? '#ff9fc6' : '#ffd3e6'; g.beginPath(); g.ellipse(p0[0] + Math.cos(q) * 2.4 * U, p0[1] + Math.sin(q) * 1.8 * U, 2.3 * U, 1.5 * U, q, 0, TAU); g.fill(); }
  }
}
// Jinbe : un requin-baleine nage à côté du navire, sous la surface.
function shark(g, f, t, seed, { sea, dark }) {
  const { L, beam, U } = f, s = L * 0.86, m = facing(f), drift = Math.sin(t * 0.35 + seed), a = -0.15 + 0.25 * drift, b = m * (beam * 1.6 + s * 0.21);
  if (![-0.9, 0, 0.9].every((k) => sea(...spot(f, a + k, b)))) return;
  const wag = Math.sin(t * 2.1 + seed), [x, y] = spot(f, a, b);
  flat(g, f, () => {
    g.scale(s, s);
    const bend = (px) => (px < 0 ? px * px * 0.42 * wag : 0), P = (list) => list.map(([px, py]) => [px, py + bend(px)]);
    const half = [[0.5, 0], [0.485, 0.07], [0.4, 0.105], [0.22, 0.11], [0.02, 0.088], [-0.2, 0.05], [-0.38, 0.022]], body = P([...half, [-0.52, 0.11], [-0.455, 0.0], [-0.52, -0.1], ...half.map(([px, py]) => [px, -py]).reverse()]);
    g.globalAlpha = 0.9; shape(g, body, dark ? '#2f5876' : '#3d6c8c', (3 * U) / s, 'rgba(190,232,240,0.55)');
    for (const q of [-1, 1]) shape(g, P([[0.2, q * 0.1], [0.06, q * 0.25], [0.04, q * 0.08]]), dark ? '#2f5876' : '#3d6c8c');
    g.fillStyle = 'rgba(232,246,250,0.95)';
    for (let i = 0; i < 40; i++) { const px = 0.42 - 0.72 * hash(i * 3.7), py = (hash(i * 8.3) - 0.5) * 0.17 * (px > -0.05 ? 1 : 0.45), r = 0.0075 + 0.006 * hash(i); g.beginPath(); g.ellipse(px, py + bend(px), r, r / Math.max(0.35, f.sp) * 0.8, 0, 0, TAU); g.fill(); }
    shape(g, P([[0.06, 0], [-0.08, 0.014], [-0.1, 0], [-0.08, -0.014]]), '#9fc6d8');
  }, x, y);
}
// Shanks : des éclairs noirs crépitent autour de lui.
function haki(g, f, t, seed) {
  const { n, el } = turn(t, seed, 4.2), { U, L } = f;
  if (el > 1.7) return;
  for (let i = 0; i < 9; i++) {
    const beat = Math.floor(el / 0.16 + i * 0.5), r = (k) => hash(n * 13.1 + beat * 5.3 + i * 3.7 + k * 7.9);
    if (r(9) < 0.38) continue;
    const a = (i / 9) * TAU + r(0) * 0.5, reach = 13 * U + L * 0.15 + r(1) * 10 * U, [bx, by] = [f.cx + Math.cos(a) * (Math.abs(f.u[0]) * L * 0.46 + f.beam), f.cy - f.high * 0.35 + Math.sin(a) * (Math.abs(f.u[1]) * L * 0.42 + f.beam + f.high * 0.4)];
    const pts = [...Array(6)].map((_, j) => { const q = j / 5, w = j && j < 5 ? (r(j + 2) - 0.5) * 11 * U : 0; return [bx + Math.cos(a) * reach * q - Math.sin(a) * w, by + Math.sin(a) * reach * q * 0.8 + Math.cos(a) * w]; });
    const fork = [pts[2], [pts[2][0] + Math.cos(a + 0.9) * reach * 0.35, pts[2][1] + Math.sin(a + 0.9) * reach * 0.3]];
    for (const [c, w] of [['rgba(214,92,226,0.55)', 5], ['rgba(246,190,255,0.95)', 3], ['#160a1c', 1.6]]) { line(g, pts, c, w * U); line(g, fork, c, w * 0.7 * U); }
  }
}
// Ace : des lucioles de feu flottent autour de lui.
function fireflies(g, f, t, seed) {
  const { U, L } = f, n = Math.round(14 + L / (9 * U));
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + t * (0.16 + 0.1 * hash(i)) * (i % 2 ? 1 : -1), R = 0.35 + 0.65 * Math.sqrt(hash(i * 4.7)), x = f.cx + Math.cos(a) * (f.hw + 22 * U) * R + Math.sin(t * 1.4 + i) * 3 * U, y = f.cy - f.high * 0.3 - 6 * U + Math.sin(a) * (f.hh + 20 * U) * R + Math.sin(t * 1.9 + i * 2) * 3 * U, on = 0.5 + 0.5 * Math.sin(t * (1.6 + hash(i)) + i * 2.6);
    glow(g, x, y, (3.5 + 3.5 * on) * U, '255,166,40', 0.3 + 0.55 * on);
    g.fillStyle = `rgba(255,${Math.round(150 + 80 * on)},60,${0.55 + 0.45 * on})`; g.beginPath(); g.arc(x, y, (1.2 + 0.8 * on) * U, 0, TAU); g.fill();
    if (on > 0.5) { g.fillStyle = '#fffbe0'; g.fillRect(x - 0.7 * U, y - 0.7 * U, 1.4 * U, 1.4 * U); }
  }
}
// Trafalgar Law : un dôme bleu s'ouvre, le navire y change de place avec un tonneau, puis revient.
const ROOM = { every: 16, len: 5, out: 1.5, back: 3.4, far: 0.5 };
function roomAt(t, seed) {
  const { el } = turn(t, seed, ROOM.every);
  if (el > ROOM.len) return null;
  return { el, open: ease(el / 0.7) * ease((ROOM.len - el) / 0.6), away: el > ROOM.out && el < ROOM.back };
}
function dome(g, f, open, fill, rim, low) {
  const R = (f.L * 0.92 + 8 * f.U) * open, ry = R * Math.max(0.24, f.sp);
  g.beginPath(); if (low) g.ellipse(f.cx, f.cy, R, ry, 0, 0, TAU); else { g.arc(f.cx, f.cy, R, Math.PI, TAU); g.ellipse(f.cx, f.cy, R, ry, 0, 0, Math.PI); }
  if (fill) { g.fillStyle = fill; g.fill(); } if (rim) { g.strokeStyle = rim; g.lineWidth = 1.7 * f.U; g.stroke(); }
}
function roomUnder(g, f, t, seed) { const r = roomAt(t, seed); if (r) dome(g, f, r.open, 'rgba(60,150,240,0.2)', 'rgba(210,240,255,0.7)', true); }
function roomOver(g, f, t, seed) {
  const r = roomAt(t, seed), { U, L } = f;
  if (!r) return;
  const R = (L * 0.92 + 8 * U) * r.open, G = g.createRadialGradient(f.cx - R * 0.35, f.cy - R * 0.5, R * 0.1, f.cx, f.cy, R || 1);
  G.addColorStop(0, 'rgba(235,250,255,0.3)'); G.addColorStop(0.5, 'rgba(110,190,255,0.12)'); G.addColorStop(1, 'rgba(60,150,250,0.3)');
  dome(g, f, r.open, G, 'rgba(176,226,255,0.95)');
  const here = [f.cx, f.cy - 2 * U], there = spot(f, 0, facing(f) * -ROOM.far * L), cask = r.away ? here : there;
  if (r.open > 0.6) { // le tonneau, à la place que le navire n'occupe pas
    const s = 6 * U, [x, y] = [cask[0], cask[1] + Math.sin(t * 2.2) * U];
    foam(g, x, y + s * 0.85, s * 1.25, U); shape(g, () => { g.moveTo(x - s * 0.62, y - s); g.lineTo(x + s * 0.62, y - s); g.quadraticCurveTo(x + s, y, x + s * 0.62, y + s); g.lineTo(x - s * 0.62, y + s); g.quadraticCurveTo(x - s, y, x - s * 0.62, y - s); }, '#a9672f', 1.6 * U);
    g.fillStyle = '#4e3a2a'; g.fillRect(x - s * 0.76, y - s * 0.55, s * 1.52, s * 0.2); g.fillRect(x - s * 0.76, y + s * 0.35, s * 1.52, s * 0.2);
  }
  for (const at of [ROOM.out, ROOM.back]) { const k = Math.abs(r.el - at) / 0.22; if (k < 1) for (const [x, y] of [here, there]) { glow(g, x, y, L * 0.32 * (1 - k), '190,232,255', 0.95); star(g, x, y, 17 * U * (1 - k), '#9fdcff'); } }
}
function roomPose(t, seed) { const r = roomAt(t, seed); return r?.away ? { aside: -ROOM.far } : null; }
// Baggy : le navire se détache en morceaux qui flottent, puis se recolle.
const PIECES = { every: 9, len: 4.2 };
function piecesPose(t, seed) {
  const { el } = turn(t, seed, PIECES.every);
  if (el > PIECES.len) return null;
  const k = ease(el / 0.5) * ease((PIECES.len - el) / 0.35), b = (i) => Math.sin(t * 2.6 + i * 2.1) * 0.02;
  return { parts: [{ from: -1, to: -0.18, along: -0.13 * k, up: (0.05 + b(0)) * k }, { from: -0.18, to: 0.17, along: 0.0, up: (0.17 + b(1)) * k }, { from: 0.17, to: 1, along: 0.15 * k, up: (0.07 + b(2)) * k }] };
}
// Barbe Blanche : l'air se fend de part et d'autre du navire, comme une vitre, et tout tremble un instant. Sous la coque : le
// navire reste entier.
const CRACKS = { every: 6.4, len: 3 };
function cracks(g, f, t, seed) {
  const { n, el } = turn(t, seed, CRACKS.every), { U, L } = f;
  if (el > CRACKS.len) return;
  for (const m of [-1, 1]) {
    const late = m > 0 ? 0.28 : 0, k = ease((el - late) / 0.22), a = 1 - ease((el - late - 1.5) / 1.1);
    if (!k || !a) continue;
    const R = 36 * U + L * 0.36, [x, y] = spot(f, 0.3, beside(f, m, R * 0.36, R * 0.42, R * 0.36)), r = (i) => hash(n * 9.7 + i * 3.3 + m * 1.9), N = 11;
    // De longues fentes brisées, plus épaisses au choc, qui se ramifient ; des morceaux de cercles les relient, des éclats de
    // verre brillent entre elles.
    const walk = (q, l, i, from = [x, y], steps = 6) => { const pts = [from]; for (let j = 1; j <= steps; j++) { const w = q + (r(i * 11 + j) - 0.5) * 0.8, [px, py] = pts.at(-1); pts.push([px + (Math.cos(w) * l) / steps, py + (Math.sin(w) * l * 0.82) / steps]); } return pts; };
    const rays = [...Array(N)].map((_, i) => { const q = (i / N) * TAU + (r(i) - 0.5) * 0.4; return { q, pts: walk(q, R * (i % 3 ? 0.6 + 0.3 * r(i + 20) : 1.05 + 0.3 * r(i + 20)), i) }; });
    const cuts = rays.flatMap(({ pts: A }, i) => { const B = rays[(i + 1) % N].pts; return [[1, 0.95], [2, 0.75], [4, 0.45]].filter(([j, p]) => r(i * 6 + j + 30) < p).map(([j]) => ({ at: j, pts: [A[j], [(A[j][0] + B[j][0]) / 2 + (r(i + j) - 0.5) * 3 * U, (A[j][1] + B[j][1]) / 2 + (r(i + j + 9) - 0.5) * 3 * U], B[j]] })); });
    const twigs = rays.flatMap(({ q, pts }, i) => (i % 3 ? [] : [{ at: 3, pts: walk(q + (r(i * 5) < 0.5 ? -1 : 1) * 0.6, R * (0.2 + 0.2 * r(i + 50)), i + 40, pts[3], 3) }]));
    const open = k * 7; // la fente court du choc vers le bout
    g.globalAlpha = a; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.miterLimit = 3;
    rays.forEach(({ pts: A }, i) => { const B = rays[(i + 1) % N].pts; for (const j of [0, 1, 2, 3]) if (r(i * 4 + j + 70) < 0.5 && open > j + 2) shape(g, j ? [A[j], A[j + 1], B[j + 1], B[j]] : [A[0], A[1], B[1]], `rgba(255,255,255,${0.14 + 0.44 * r(i * 4 + j + 80)})`); });
    const trace = (list, c, w) => { g.strokeStyle = c; g.lineWidth = w * U; g.beginPath(); for (const pts of list) pts.forEach(([X, Y], i) => (i ? g.lineTo(X, Y) : g.moveTo(X, Y))); g.stroke(); };
    for (const [c, more] of [['rgba(20,54,92,0.75)', 1], ['#ffffff', 0]]) {
      trace([...cuts, ...twigs].filter((p) => open > p.at + 1).map((p) => p.pts), c, 0.7 + more);
      for (const [from, to, w] of [[3, 6, 0.8], [1, 3, 1.3], [0, 1, 2]]) trace(rays.map(({ pts }) => pts.slice(from, Math.min(to, Math.floor(open)) + 1)), c, w + more);
    }
    if (el - late < 0.5) glow(g, x, y, R * 0.8, '255,255,255', 0.9 * (1 - (el - late) / 0.5));
  }
  g.globalAlpha = 1;
}
const quake = (t, seed) => { const { el } = turn(t, seed, CRACKS.every), a = 1 - el / 0.9; return a > 0 ? { aside: Math.sin(el * 52) * 0.016 * a } : null; };

// ---------- Ackbar ----------
// Un casier à homards flotte droit devant ; le navire fait un écart, le casier claque dans le vide et s'en va.
const TRAP = { every: 13, len: 7.2, from: 2.5, to: -2.6, aside: 0.42 };
function trapAt(t, seed) {
  const { n, el } = turn(t, seed, TRAP.every);
  return el > TRAP.len ? null : { n, el, a: TRAP.from + (TRAP.to - TRAP.from) * (el / TRAP.len) };
}
function trap(g, f, t, seed, { sea, dark }) {
  const T = trapAt(t, seed), { U, L } = f;
  if (!T) return;
  const s = Math.max(10 * U, L * 0.12), way = f.u[0] < 0 ? 1 : -1, out = ease(T.el / 0.7) * ease((TRAP.len - T.el) / 0.8), [x, y0] = spot(f, T.a, 0), y = y0 + Math.sin(t * 2.3) * U, w = (1.6 * U) / s;
  if (![-1.2, 0, 1.4].every((k) => sea(x + s * k, y))) return;
  const shut = ease((0.62 - Math.abs(T.a)) / 0.12), snap = Math.max(0, 1 - Math.abs(T.a - 0.56) / 0.22);
  g.globalAlpha = out;
  // La corde et sa bouée, un peu plus loin.
  const bx = x - way * s * 1.75, by = y + s * 0.1 + Math.sin(t * 2.7 + 1) * U;
  line(g, [[x - way * s * 0.8, y + s * 0.2], [x - way * s * 1.25, y + s * 0.42], [bx, by]], 'rgba(74,52,28,0.8)', 1.1 * U);
  foam(g, bx, by + s * 0.12, s * 0.38, U);
  shape(g, () => g.ellipse(bx, by - s * 0.14, s * 0.25, s * 0.32, 0.15, 0, TAU), '#ffce3a', 1.5 * U);
  g.fillStyle = '#ffffff'; g.fillRect(bx - s * 0.24, by - s * 0.2, s * 0.48, s * 0.15);
  line(g, [[bx + s * 0.05, by - s * 0.44], [bx + s * 0.09, by - s * 0.8]], '#3a2a1e', 1.2 * U);
  foam(g, x, y + s * 0.3, s * (1.12 + 0.04 * Math.sin(t * 2.4)), 1.3 * U);
  g.save(); g.beginPath(); g.rect(x - s * 3, y - s * 4, s * 6, s * 4.36); g.clip(); // sa quille reste sous l'eau
  g.translate(x, y + s * 1.2 * (1 - out)); g.rotate(Math.sin(t * 1.9 + seed) * 0.06); g.scale(s * way, s); // l'ouverture vers le navire
  // Une pince bleue sort de l'ouverture, et rentre quand il se ferme.
  if (shut < 0.95) {
    g.save(); g.translate(0.82, -0.1); g.scale(1 - shut, 1 - shut); g.rotate(-0.55 + 0.18 * Math.sin(t * 5));
    line(g, [[-0.2, 0.1], [0.34, -0.12]], INK, 0.17 + w); line(g, [[-0.2, 0.1], [0.34, -0.12]], '#2f6fb8', 0.17);
    const gape = 0.16 + 0.14 * Math.sin(t * 6);
    for (const m of [-1, 1]) { g.save(); g.translate(0.36, -0.13); g.rotate(-0.35 + m * gape); shape(g, () => { g.moveTo(0, 0); g.quadraticCurveTo(0.12, m * 0.34, 0.62, m * 0.06); g.quadraticCurveTo(0.3, m * 0.04, 0, 0); }, m < 0 ? '#5b9be0' : '#3f82cf', w); g.restore(); }
    g.restore();
  }
  // Le casier : un demi-tonneau de lattes, son filet, son ouverture ronde.
  const body = () => { g.moveTo(-0.95, 0.42); g.lineTo(-0.95, -0.1); g.quadraticCurveTo(-0.9, -0.72, -0.1, -0.74); g.lineTo(0.3, -0.74); g.quadraticCurveTo(0.92, -0.72, 0.95, -0.1); g.lineTo(0.95, 0.42); g.closePath(); };
  shape(g, body, '#5c3b1f', w);
  g.save(); g.beginPath(); body(); g.clip();
  for (let i = -5; i < 6; i++) { line(g, [[i * 0.24 - 0.5, 0.5], [i * 0.24 + 0.5, -0.8]], 'rgba(236,214,164,0.55)', 0.035); line(g, [[i * 0.24 + 0.5, 0.5], [i * 0.24 - 0.5, -0.8]], 'rgba(236,214,164,0.55)', 0.035); }
  for (const [yy, c] of [[-0.62, '#e0ab62'], [-0.34, '#cf9850'], [-0.04, '#bd8541'], [0.26, '#a87235']]) { g.fillStyle = 'rgba(40,22,8,0.75)'; g.fillRect(-1, yy + 0.02, 2, 0.17); g.fillStyle = c; g.fillRect(-1, yy, 2, 0.13); }
  g.restore();
  for (const px of [-0.62, 0.05]) line(g, [[px, 0.42], [px, -0.7]], '#8a5a2a', 0.09);
  shape(g, () => g.ellipse(0.62, -0.12, 0.25, 0.33, 0, 0, TAU), '#e8c98e', w); shape(g, () => g.ellipse(0.62, -0.12, 0.17, 0.25, 0, 0, TAU), '#1c1008');
  if (shut > 0.05) { g.save(); g.beginPath(); g.ellipse(0.62, -0.12, 0.17, 0.25, 0, 0, TAU); g.clip(); g.fillStyle = '#a87235'; g.fillRect(0.4, -0.4, 0.46, 0.56 * shut); g.restore(); }
  g.restore();
  if (snap > 0) for (let i = 0; i < 5; i++) { const q = -1.5 + i * 0.5, r0 = s * (0.75 + 0.4 * (1 - snap)); line(g, [[x + way * (s * 0.62 + Math.cos(q) * r0), y - s * 0.12 + Math.sin(q) * r0], [x + way * (s * 0.62 + Math.cos(q) * (r0 + 4.5 * U)), y - s * 0.12 + Math.sin(q) * (r0 + 4.5 * U)]], dark ? `rgba(255,246,206,${snap})` : `rgba(18,30,44,${snap})`, 1.7 * U); }
  g.globalAlpha = 1;
}
// L'écart : franc à l'approche, sans hâte au retour.
const trapPose = (t, seed) => { const T = trapAt(t, seed); if (!T) return null; const k = ease((1.95 - T.a) / 0.7) * ease((T.a + 2.1) / 0.9); return k ? { aside: -TRAP.aside * k } : null; };

// ---------- Ceux qui viendront après (choix du propriétaire, 2026-12-29 : « All of it, with voices ») ----------
// Le doyen de la flotte : des pétales rouges et blancs se détachent de lui et s'envolent vers l'arrière.
function farewell(g, f, t, seed) {
  const { U, L, beam, high, u } = f, n = 30;
  for (let i = 0; i < n; i++) {
    const r0 = hash(i * 3.7 + seed), r1 = hash(i * 9.1 + seed), k = (t * (0.13 + 0.05 * r0) + i / n + r1 * 0.3) % 1, white = i % 3 === 1;
    const [x0, y0] = spot(f, 0.75 - 1.5 * r0, (r1 - 0.5) * beam), go = k * (0.75 + 0.5 * r1) * (L * 0.55 + 46 * U), r = [2.1, 2.7, 3.4][i % 3] * U;
    const X = x0 - u[0] * go + Math.sin(t * 1.5 + i * 2.3) * 4 * U * k, Y = y0 - u[1] * go - high * 0.6 * (1 - k * 0.5) - Math.sin(k * 2.6) * 20 * U * (0.5 + r0) + Math.sin(t * 2.1 + i) * 2.5 * U * k;
    g.save(); g.translate(X, Y); g.rotate(t * (1 + r0) + i * 2.1); g.scale(1, 0.5 + 0.45 * Math.sin(t * 2.6 + i)); g.globalAlpha = Math.min(1, k * 9) * Math.min(1, (1 - k) * 2.4);
    shape(g, () => { g.moveTo(-r, 0); g.quadraticCurveTo(-r * 0.2, -r * 1.15, r, -r * 0.3); g.lineTo(r * 0.62, 0); g.lineTo(r, r * 0.3); g.quadraticCurveTo(-r * 0.2, r * 1.15, -r, 0); }, white ? '#fff4ee' : i % 3 ? '#e0455a' : '#c22840', U, white ? 'rgba(120,60,70,0.75)' : 'rgba(84,10,26,0.8)');
    g.restore();
  }
}
// Gustave : on soude sur le pont, un point bleu qui crépite et ses gerbes d'étincelles ; jamais deux fois au même endroit.
const WELD = { every: 5, len: 3.6 };
function sparks(g, f, t, seed, { dark }) {
  const { n, el } = turn(t, seed, WELD.every), { U } = f;
  if (el > WELD.len + 0.8) return;
  const [x, y0] = spot(f, 0.7 - 1.3 * hash(n * 3.3 + seed), 0), y = y0 - f.high * 0.42, on = el < WELD.len && hash(Math.floor(el * 1.6) + n) > 0.12, arc = on ? 0.6 + 0.4 * hash(Math.floor(t * 24)) : 0;
  if (arc) glow(g, x, y, (dark ? 26 : 22) * U * arc, '120,190,255', 0.95);
  for (let i = 0; i < 26; i++) {
    const at = el / 0.75 + i / 26, a = at % 1, b = Math.floor(at), born = (b - i / 26) * 0.75; // née quand l'arc brûlait
    if (born < 0 || born > WELD.len) continue;
    const q = hash(i * 7.3 + b * 2.9) * 2 - 1, up = 0.4 + 0.6 * hash(i * 3.1 + b * 5.7), px = (s) => x + q * 30 * U * s, py = (s) => y - (34 * up * s - 44 * s * s) * U, tail = Math.max(0, a - 0.13);
    if (!dark) line(g, [[px(tail), py(tail)], [px(a), py(a)]], `rgba(96,34,10,${0.55 * (1 - a)})`, (2.9 - a) * U);
    line(g, [[px(tail), py(tail)], [px(a), py(a)]], a < 0.35 ? '#fff6d0' : a < 0.7 ? '#ffb93c' : `rgba(240,110,34,${(1 - a) / 0.3})`, (1.9 - a) * U);
  }
  if (arc) star(g, x, y, 9 * U * arc, '#8fd0ff');
}
// Lune : un croissant de lune se reflète dans l'eau à côté du navire, découpé par les vaguelettes.
function crescent(g, f, t, seed, { sea, dark }) {
  const { U, L } = f, m = facing(f), R = Math.min(17 * U, Math.max(11 * U, L * 0.18)), [x, y] = spot(f, 0.1, beside(f, m, R * 1.7, R * 1.5));
  if (![[-1.2, 0], [1.2, 0], [0, 1.3]].every(([i, j]) => sea(x + i * R, y + j * R))) return;
  glow(g, x, y, R * 2.5, '214,230,255', dark ? 0.5 : 0.62);
  const row = Math.max(1, Math.round(U));
  for (let j = -R; j < R; j += row) {
    const w = Math.sqrt(Math.max(0, R * R - j * j)), hole = R * 0.82, dx = R * 0.24, dy = -R * 0.13, c = Math.sqrt(Math.max(0, hole * hole - (j - dy) ** 2)), x1 = Math.min(w, dx - c);
    const off = Math.sin(j / (1.7 * U) + t * 2.1 + seed) * (0.35 + 0.75 * ((j + R) / (2 * R))) * U, thin = ((j / U + t * 3.5 + seed * 9) % 12 + 12) % 12 < 1;
    if (thin) continue; // une vaguelette passe
    const bar = (a, b) => { if (b - a > 0.6 * U) { g.fillStyle = 'rgba(70,108,170,0.55)'; g.fillRect(Math.round(x + a + off - 0.8 * U), Math.round(y + j + 0.8 * U), Math.round(b - a + 1.6 * U), row); g.fillStyle = j < -R * 0.2 ? '#fffdf2' : '#f2f2ea'; g.fillRect(Math.round(x + a + off), Math.round(y + j), Math.round(b - a), row); } };
    if (c > 0) { bar(-w, x1); if (dx + c < w) bar(dx + c, w); } else bar(-w, w);
  }
  for (let i = 0; i < 4; i++) { const at = t * 0.5 + i * 0.27 + seed, q = at % 1, k = Math.floor(at), s = Math.sin(q * Math.PI); star(g, x + (hash(k * 3.7 + i) * 2 - 1) * R * 1.5, y + (hash(k * 9.1 + i) * 2 - 1) * R * 1.1, 3.4 * U * s, '#cfe0ff'); }
}
// Maelle : une estocade d'argent part de l'étrave, d'un trait, et s'efface.
const LUNGE = { every: 5.5, len: 1.7 };
function thrust(g, f, t, seed, { sea }) {
  const { n, el } = turn(t, seed, LUNGE.every);
  if (el > LUNGE.len) return;
  const { U, u, bow, L, high } = f, R = 34 * U + L * 0.32, tilt = (hash(n * 4.1 + seed) - 0.5) * 0.22, d = [u[0] * Math.cos(tilt) - u[1] * Math.sin(tilt), u[1] * Math.cos(tilt) + u[0] * Math.sin(tilt)], x0 = bow[0], y0 = bow[1] - high * 0.22, at = (k) => [x0 + d[0] * R * k, y0 + d[1] * R * k];
  if (![0.3, 0.6, 1, 1.15].every((k) => sea(...at(k)))) return;
  const ready = ease(el / 0.4), go = ease((el - 0.45) / 0.12), out = ease((el - 0.75) / 0.8), nrm = [-d[1], d[0]];
  if (go <= 0) { star(g, ...at(0.04), 6 * U * ready, '#dfe9f5'); return; } // un éclat à l'étrave : elle vise
  const blade = (w, a, b, color, ink = 0) => { const p = at(a), q = at(b), mid = at(a + (b - a) * 0.62); shape(g, [p, [mid[0] + nrm[0] * w, mid[1] + nrm[1] * w], q, [mid[0] - nrm[0] * w, mid[1] - nrm[1] * w]], color, ink, 'rgba(58,78,108,0.75)'); };
  g.globalAlpha = 1 - out;
  blade((3.6 - 2.4 * out) * U, 0.02 + 0.5 * out, go, '#c9d6e6', 1.6 * U); blade((1.9 - 1.3 * out) * U, 0.05 + 0.5 * out, go * 0.985, '#ffffff');
  for (const s of [-1, 1]) line(g, [at(0.18 + 0.5 * out), at(0.72 * go)].map(([x, y]) => [x + nrm[0] * 6.5 * s * U, y + nrm[1] * 6.5 * s * U]), 'rgba(236,244,252,0.9)', 1.2 * U);
  if (el < 1.1) star(g, ...at(go), 11 * U * Math.sin(Math.min(1, (el - 0.45) / 0.65) * Math.PI), '#e6effa');
}
// Sciel : des cartes tournent autour du navire, dos et face ; celles de derrière passent sous le dessin du navire.
const CARDS = 6;
function cards(g, f, t, seed, front) {
  const { U, cx, cy } = f, rx = Math.max(f.hw, 16 * U) + 15 * U, ry = Math.max(f.hh * 0.72, 9 * U) + 8 * U, h = 10.5 * U, w = 7 * U;
  for (let i = 0; i < CARDS; i++) {
    const a = t * 0.75 + (i * TAU) / CARDS + seed, near = Math.sin(a);
    if (near >= 0 !== front) continue;
    const s = 0.86 + 0.18 * near, spin = Math.cos(t * 1.7 + i * 1.3), back = spin < 0, wide = Math.max(0.12, Math.abs(spin));
    g.save(); g.translate(cx + Math.cos(a) * rx, cy + near * ry - f.high * 0.25 + Math.sin(t * 1.9 + i * 2) * 2 * U); g.rotate(Math.sin(t * 0.9 + i) * 0.22); g.scale(s * wide, s);
    shape(g, () => g.roundRect(-w / 2, -h / 2, w, h, 1.3 * U), back ? '#4a2f7a' : '#fff6e2', 1.7 * U, 'rgba(34,18,54,0.85)');
    g.strokeStyle = back ? '#e8c46a' : '#c9a765'; g.lineWidth = 0.8 * U; g.strokeRect(-w / 2 + 1.2 * U, -h / 2 + 1.2 * U, w - 2.4 * U, h - 2.4 * U);
    if (back) shape(g, [[0, -2.6 * U], [1.7 * U, 0], [0, 2.6 * U], [-1.7 * U, 0]], '#e8c46a');
    else { g.fillStyle = i % 2 ? '#c8324a' : '#2c2a4a'; g.beginPath(); g.arc(0, 0, 1.8 * U, 0, TAU); g.fill(); }
    g.restore();
  }
}
// Lumière : tous les feux du bord allumés, à midi comme à minuit, et leur chaleur sur l'eau.
function lampWater(g, f, t, seed, { dark }) {
  const R = f.L * 0.5 + 26 * f.U, breath = 0.92 + 0.08 * Math.sin(t * 1.4 + seed);
  flat(g, f, () => { g.scale(1, Math.min(1, (f.beam + 24 * f.U) / R)); glow(g, 0, 0, R, dark ? '255,186,84' : '255,206,110', (dark ? 0.85 : 0.95) * breath); });
}
function lamps(g, f, t, seed, { dark }) {
  const { U, L } = f, n = Math.max(4, Math.min(9, Math.round(L / (11 * U))));
  const lamp = (x, y, r, i) => { const on = 0.86 + 0.14 * Math.sin(t * 2.3 + i * 1.7 + seed); glow(g, x, y, r * (dark ? 5.6 : 4.4) * on, '255,190,80', 0.9); g.fillStyle = '#ffc04a'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(x, y, r * 0.6, 0, TAU); g.fill(); };
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = -0.82 + (1.6 * i) / (n - 1), [x, y] = spot(f, a, s * f.beam * 0.78 * Math.min(1, (1 - Math.abs(a)) * 5)); lamp(x, y - f.high * 0.2, 1.5 * U, i + s); }
  lamp(f.mast[0], f.mast[1], 2.4 * U, 20);
}
// Esquie : il plonge (ui/mapeggs.js, DIVE.joy), puis remonte et saute de joie, une fois haut, une fois moins.
export const JOY = { every: 24, len: 5.4 };
const joyEl = (t, seed) => ((t + seed * 6) % JOY.every) - JOY.len + 0.5; // même horloge que la plongée ; 0 : il ressort
const HOPS = [[0, 1], [2.3, 0.6]];
const joyPose = (t, seed) => { for (const [at, k] of HOPS) { const p = leapPose(joyEl(t, seed) - at); if (p) return { lift: p.lift * k }; } return null; };
const joyUnder = (g, f, t, seed) => { for (const [at] of HOPS) leapUnder(g, f, joyEl(t, seed) - at, '206,230,244'); };
// Monoco : le temps de quatre secondes, le navire en est un autre, un nuage à chaque changement (ui/mapeggs.js).
const GUISE = { every: 22, len: 4, puff: 0.85, early: 5 };
/** Où il en est : n, le numéro du tour en cours ou qui vient ; on, déguisé ; soon, bientôt (le dessin se prépare) ; puff, où en est son nuage (0 à 1), ou -1. */
export function guiseAt(t, seed) {
  const { n, el } = turn(t, seed, GUISE.every), P = GUISE.puff, puff = el < P ? el / P : (el - GUISE.len) / P;
  const next = el > GUISE.every - GUISE.early;
  return { n: next ? n + 1 : n, on: el >= P * 0.3 && el < GUISE.len + P * 0.3, soon: next || el < GUISE.len + 1, puff: puff >= 0 && puff < 1 ? puff : -1 };
}

/** Les effets de ce module, par leur nom dans data/eggs.js (`map`). */
export const TOUCHES = {
  spout: { over: spout },
  fog: { over: fog, still: true, pose: (t, seed) => { const a = fogAt(t, seed); return a ? { alpha: 1 - 0.94 * a } : null; } },
  roc: { over: roc },
  fuses: { over: fuses },
  dolphins: { over: dolphins },
  islet: { over: islet, still: true },
  garland: { still: true, under: gifts, over: (...p) => { garland(...p); reindeer(...p); } },
  sirens: { over: sirens },
  caravels: { over: caravels, still: true },
  saucer: { over: saucer },
  beams: { over: beams },
  transport: { over: transport, pose: (t, seed) => { const a = beamAt(t, seed); return a ? { alpha: 1 - 0.95 * a } : null; } },
  fighters: { over: fighters, still: true },
  eyes: { under: redLight, over: eyes },
  liquid: { under: puddle, over: chromeShine, pose: (t, seed) => { const { m } = meltAt(t, seed); return m ? { melt: m, alpha: Math.max(0, Math.min(1, (0.92 - m) / 0.35)) } : null; } },
  stretch: { pose: stretchAt },
  leap: { under: (g, f, t, seed) => leapUnder(g, f, leapEl(t, seed)), pose: (t, seed) => leapPose(leapEl(t, seed)) },
  cuts: { over: cuts },
  tangerines: { under: tangerines, still: true },
  bloom: { over: bloom },
  hearts: { over: hearts },
  petals: { over: petals, still: true },
  farewell: { over: farewell, still: true },
  sparks: { over: sparks },
  crescent: { under: crescent, still: true },
  thrust: { over: thrust },
  cards: { still: true, under: (g, f, t, seed) => cards(g, f, t, seed, false), over: (g, f, t, seed) => cards(g, f, t, seed, true) },
  lamps: { under: lampWater, over: lamps, still: true },
  joy: { under: joyUnder, pose: joyPose },
  arms: { still: true, under: (g, f, t, seed) => arms(g, f, t, seed, -facing(f)), over: (g, f, t, seed) => arms(g, f, t, seed, facing(f)) },
  shark: { under: shark, still: true },
  haki: { over: haki },
  fireflies: { over: fireflies, still: true },
  room: { under: roomUnder, over: roomOver, pose: roomPose },
  pieces: { pose: piecesPose },
  cracks: { under: cracks, pose: quake },
  trap: { over: trap, pose: trapPose },
};
