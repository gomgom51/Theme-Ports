// La plongée sur une épave (idée du propriétaire, 2026-12-31 : « We need a diving video »). Le navire de la compagnie est à l'ancre au-dessus
// d'un navire coulé ; deux plongeurs basculent, la caméra descend avec eux ; le numéro sort des algues, chiffre après chiffre ; la plaque se
// décloue, et derrière il y avait quelqu'un. La pieuvre a perdu sa porte : elle vient prendre la casquette du capitaine pour la remplacer.
import { hash, R } from './pixel.js';
import { bank, bigFilm, dark, DAYCLOUD, frame, GH, grad, GW, human, keep, lite, mine, oval, sail, sheet, shine, smooth, span, swell, vessel, wire } from './bigfilm.js';
import { arm, beam, cut, eyes, fish, pop, zoom } from './bigcast.js';
import { captain, COAT, looseCap } from './bigcaptain.js';
import { num } from './bigrates.js';

// Les plans : à la surface, la descente, le numéro, le pont, la nouvelle porte.
const T = { roll: 0.6, roll2: 1, down: 1.15, deep: 3.7, close: 4, rub: 4.3, clean: 5.5, pry: 5.75, off: 6.2, seen: 6.35, deck: 7.5, peek: 7.9, grab: 8.6, taken: 9.1, home: 10.1, shut: 11 };
export const DIVE = T.shut + 1.6; // la casquette refermée
const S = 206, BED = 640, DOWN = 400; // la surface, le fond, de combien la caméra descend
const TANK = '#f2c83c', RUBBER = '#1a1e28', FLESH = '#e8685c', FLESH2 = '#b03c40';

// Le numéro d'un navire, sept chiffres dont le dernier est la clé des vrais numéros ; toujours le même pour le même nom.
function hullNumber(name = '') {
  let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 99991; const d = [7 + (h % 2), ...String(10000 + (h % 90000)).split('').map(Number)];
  return d.join('') + d.reduce((a, n, i) => a + n * (7 - i), 0) % 10;
}

// ---------- L'eau ----------
const deepWater = () => grad(['#58c8d4', '#2c96b4', '#1c6c94', '#124c74', '#0c3456', '#08243e', '#061a2e'], GW + 24, BED - S + 120);
function sea(g, t, top, cam) { // top : où passe la surface à l'écran
  g.drawImage(deepWater(), -12, top); g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 8; i++) { const x = (i * 83 + 10) % GW + Math.sin(t * 0.6 + i) * 10, n = 230 + (i % 3) * 60; for (let j = 0; j < n; j += 3) { if (top + j > GH || top + j < -3) continue; g.globalAlpha = 0.11 * (1 - j / n); R(g, x + j * 0.42, top + j, 24 + (i % 3) * 10 - j * 0.04, 3, '#a8f0f0'); } } g.restore();
  for (let i = 0; i < 70; i++) { const y = ((hash(i, 31) % 500) - cam * (0.7 + (i % 4) * 0.15) - t * 5 + 4000) % 500 - 60; if (y > top + 6) R(g, (hash(i, 32) % GW + Math.sin(t + i) * 5), y, 1 + (i % 3 === 0), 1 + (i % 3 === 0), i % 2 ? '#4c94a8' : '#2c6884'); }
}
const bubbles = (g, t, x, y, n = 7, k = 1, h = 90) => { for (let i = 0; i < n; i++) { const q = (t * 0.7 + i / n + (hash(i, 6) % 9) / 40) % 1, r = (1 + (i % 3)) * k * (0.6 + q * 0.7), X = x + Math.sin(q * 9 + i * 2) * 5 * k, Y = y - q * h; oval(g, X, Y, r, r, '#bdeef4'); R(g, X - r * 0.5, Y - r * 0.6, Math.max(1, r * 0.6), Math.max(1, r * 0.5), '#ffffff'); } };
const cone = (g, x, y, a, len, w0, w1, c = '#fff4c8', k = 0.3) => { g.save(); g.globalCompositeOperation = 'lighter'; const X = Math.cos(a), Y = Math.sin(a), up = Math.abs(Y) > Math.abs(X), st = 2 / Math.max(Math.abs(X), Math.abs(Y)); for (let i = 0; i < len; i += st) { const q = i / len, w = w0 + (w1 - w0) * q; g.globalAlpha = k * (1 - q); if (up) R(g, x + X * i - w / 2, Math.round(y / 2 + Y * i / 2) * 2, w, 2, c); else R(g, Math.round(x / 2 + X * i / 2) * 2, y + Y * i - w / 2, 2, w, c); } g.restore(); };

// ---------- Le plongeur ----------
// De profil, la tête vers la droite, autour de sa poitrine (x, y) ; a : penché ; reach : la main, en unités depuis la poitrine ; look : l'œil.
function frogman(g, t, x, y, s, { a = 0, C = '#1f6fd6', reach = [11, 5], look = [0.4, 0], kick = 1, wide = false, tool = null } = {}) {
  g.save(); g.translate(Math.round(x), Math.round(y)); if (a) g.rotate(a); if (Math.cos(a) < 0) g.scale(1, -1); const P = (px, py, w, h, c) => R(g, px * s, py * s, Math.max(1, w * s), Math.max(1, h * s), c);
  for (const d of [1, -1]) { const k = Math.sin(t * 7 * kick + (d > 0 ? 0 : 2.8)) * 2.4 * kick, c = d > 0 ? dark(RUBBER, 0.75) : RUBBER; beam(g, -5 * s, 0.6 * s, -10.5 * s, (0.8 + k * 0.5) * s, 2.9 * s, c); beam(g, -10.5 * s, (0.8 + k * 0.5) * s, -16 * s, (0.8 + k) * s, 2.2 * s, c); for (let i = 0; i < 8; i++) P(-17 - i, 0.1 + k + k * 0.09 * i - i * 0.1, 1.1, 1.5 + i * 0.22, d > 0 ? dark(TANK, 0.66) : i % 3 ? TANK : lite(TANK, 0.4)); }
  P(-6, -6, 11, 3.4, TANK); P(-6, -6, 11, 0.9, lite(TANK, 0.5)); P(-6, -3.2, 11, 0.6, dark(TANK, 0.6)); P(-6.8, -5.4, 0.9, 2.2, dark(TANK, 0.7)); P(5, -5.2, 1.4, 1.8, '#9aa4b0'); // la bouteille
  P(-6, -2.8, 12, 5.8, RUBBER); P(-6, -2.8, 12, 0.9, '#3c4658'); P(-6, 0, 12, 1.1, C); P(-2.4, -2.8, 1.2, 5.8, '#3c404c'); P(5.4, -2.6, 2, 4.2, RUBBER);
  const [hx, hy] = reach; tool?.(g, hx * s, hy * s, s); beam(g, 3.4 * s, -0.4 * s, (3.4 + hx) / 2 * s, (hy * 0.5 + 1.6) * s, 2.6 * s, '#262c3a'); beam(g, (3.4 + hx) / 2 * s, (hy * 0.5 + 1.6) * s, hx * s, hy * s, 2.2 * s, '#262c3a'); P(hx - 1.2, hy - 1.2, 2.4, 2.4, SKIN);
  P(6.4, -4.6, 6, 6.4, RUBBER); P(7, -5.2, 4.4, 0.7, RUBBER); P(6.6, -4.6, 3.4, 0.8, '#3c4658'); // la tête, sa cagoule
  P(9, -3.8, 4.1, 3.9, TANK); P(9.6, -3.2, 3.2, 2.7, '#b8e8f4'); P(9.6, -3.2, 3.2, 0.5, '#f0fcff'); { const h = wide ? 2.2 : 1.7; P(10.4, -2.9, 1.9, h, '#ffffff'); P(10.9 + look[0] * 0.5, -2.6 + look[1] * 0.5 + (wide ? 0.2 : 0), 0.9, 1.1, '#14161c'); } P(6.4, -2.4, 2.8, 0.7, dark(TANK, 0.6));
  P(11.2, 0.4, 1.9, 1.5, '#4c5668'); P(11.2, 0.4, 1.9, 0.4, '#8c98a8'); for (let i = 0; i < 6; i++) P(6 + i * 0.95, -4.8 + Math.sin(i / 5 * Math.PI) * 0.2 + i * 1.02, 1, 0.7, '#5c6678'); // le détendeur, son tuyau
  g.restore();
}
const SKIN = '#e8b98f';
const torch = (g, x, y, s) => { R(g, x - 0.6 * s, y - 0.9 * s, 3.4 * s, 1.8 * s, '#c8d0d8'); R(g, x + 2.4 * s, y - 1.4 * s, 1.4 * s, 2.8 * s, '#fff4c0'); };
// Assis sur le boudin du canot, il bascule en arrière : k de 0 à 1.
function roller(g, x, y, s, C, k) {
  if (k >= 1) return; const lift = Math.sin(k * Math.PI) * 10; g.save(); g.translate(Math.round(x + k * 26), Math.round(y - lift + k * k * 34)); g.rotate(k * 2.3); R(g, -2 * s, -17.5 * s, 9 * s, 10 * s, TANK); R(g, 5.6 * s, -17.5 * s, 1.4 * s, 10 * s, dark(TANK, 0.7));
  human(g, 0, 0, { s, coat: RUBBER, legs: RUBBER, hat: 'beanie', hatC: RUBBER, scarf: C, arms: k > 0 ? [2.2, 1.7] : [0.5, 0.3] }); R(g, -2.4 * s, -22.6 * s, 6 * s, 2.8 * s, TANK); R(g, -1.8 * s, -22 * s, 4.8 * s, 1.7 * s, '#b8e8f4'); R(g, -1.2 * s, -21.6 * s, s, s, '#14161c'); R(g, 1.4 * s, -21.6 * s, s, s, '#14161c'); for (const d of [-4.6, 0.6]) R(g, d * s, -1.2 * s, 5 * s, 1.8 * s, TANK); g.restore();
}
const splash = (g, u, x, y) => { if (u <= 0 || u >= 1) return; for (let i = 0; i < 34; i++) { const h = 14 + hash(i, 5) % 34, d = ((hash(i, 7) % 100) / 100 - 0.5) * 70; R(g, x + d * (0.3 + u), y - Math.sin(u * Math.PI) * h * (1 - Math.abs(d) / 60), 2 + (i % 2), 2 + (i % 3), i % 3 ? '#e4f8fc' : '#ffffff'); } };

// ---------- La pieuvre ----------
// k : sortie de son trou ; look : le regard ; cap : la casquette ; shut : les yeux fermés.
function octo(g, t, x, y, s, { look = [0, 0], shut = false, cap = null, sad = 0, big = 1 } = {}) {
  const br = Math.sin(t * 2.4) * 0.25; oval(g, x, y - 6 * s, (7 + br) * s, (6.6 - br) * s, dark(FLESH2, 0.72)); oval(g, x, y - 6 * s, (6.6 + br) * s, (6.2 - br) * s, FLESH, FLESH2); oval(g, x - 2.6 * s, y - 9.4 * s, 2 * s, 1.3 * s, '#ffa898'); for (const [a, b] of [[3, -9.6], [4.4, -7.4], [1.2, -10.8]]) R(g, x + a * s, y + b * s, 0.9 * s, 0.9 * s, FLESH2);
  for (const e of [-2.7, 2.7]) { if (shut) { R(g, x + (e - 1.6) * s, y - 4.6 * s, 3.2 * s, 0.6 * s, dark(FLESH2, 0.5)); continue; } oval(g, x + e * s, y - 5 * s, 1.9 * big * s, 2 * big * s, '#ffffff'); R(g, x + (e - 0.7 + look[0] * 0.8) * s, y + (-5.7 + look[1] * 0.8) * s, 1.4 * s, 1.5 * s, '#1a1014'); R(g, x + (e - 0.7 + look[0] * 0.8) * s, y + (-5.7 + look[1] * 0.8) * s, 0.5 * s, 0.5 * s, '#ffffff'); if (sad) R(g, x + (e - 1.7) * s, y - 7.6 * s + (e < 0 ? 0 : 0), 3.4 * s, 0.7 * s, dark(FLESH2, 0.6)); }
  if (sad) { for (let i = -2; i <= 2; i++) R(g, x + i * 0.6 * s - 0.3 * s, y - (2 - Math.abs(i) * -0.22) * s + Math.abs(i) * 0.25 * s, 0.7 * s, 0.5 * s, dark(FLESH2, 0.4)); } else oval(g, x, y - 1.7 * s, 0.9 * s, 0.7 * s, dark(FLESH2, 0.5));
  if (cap) looseCap(g, x, y - 9.4 * s, s * 1.75, { a: cap.a || 0 });
}
// Un bras le long d'une courbe de points, du plus gros au plus fin, ses ventouses dessous.
function tentacle(g, pts, w0, w1, t = 0) {
  const n = 46, at = (q) => { const f = q * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), u = f - i, p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]]; return [0, 1].map((d) => 0.5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * u + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * u * u + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * u * u * u)); };
  for (const pass of [0, 1, 2]) for (let i = 0; i <= n; i++) { const q = i / n, [X, Y] = at(q), w = w0 + (w1 - w0) * q, x = X + Math.sin(t * 3 + q * 7) * 2 * q; if (pass === 0) R(g, x - w / 2 - 2, Y - w / 2 - 2, w + 4, w + 4, dark(FLESH2, 0.6)); else if (pass === 1) { R(g, x - w / 2, Y - w / 2, w, w, FLESH); R(g, x - w / 2, Y + w * 0.1, w, w * 0.4, FLESH2); } else if (i % 4 === 1) R(g, x - w * 0.16, Y + w * 0.12, Math.max(2, w * 0.3), Math.max(2, w * 0.26), '#ffd8c8'); }
}

// ---------- L'épave ----------
const RUST = ['#7a4a34', '#5c6a4c', '#4a6a72', '#6a5a4c'];
// Le navire coulé, posé de travers sur le fond ; mode : dans le noir, ou sous la lampe. La poupe est à gauche.
const WR = { w: 640, h: 330, x: 548, y: 236 };
function wreck(o, lit) {
  const w = o.wreck || {}, name = w.name || '', type = w.type || 'cargo_ancien', color = w.own ? mine(o) : RUST[hash(name.length, name.charCodeAt(0) || 3) % 4];
  const v = vessel(o, 1, 440, { fit: false, name: false, color, wear: 1, laden: false, ship: { type, art: type, name, wear: 1, dmg: 0.95, laden: false, seed: name || 'w', logo: w.own ? o.logo : o.logo === 'etoile' ? 'ancre' : 'etoile' } });
  return keep(`dive-wreck${v.key}${lit}`, () => sheet(WR.w, WR.h, (q) => {
    const c = sheet(WR.w, WR.h, (p) => { sail(p, v, WR.x, WR.y); const x0 = WR.x - v.len; for (let j = 0; j < 46; j++) { const L = x0 + (j < 20 ? 6 : 6 + (j - 20) * 0.7), W = WR.x - 6 - j * 0.35 - L; R(p, L, WR.y + j, W, 1, j % 13 === 0 ? '#5a241c' : '#7c3428'); } for (let i = 0; i < 70; i++) R(p, x0 + 10 + hash(i, 3) % Math.max(1, Math.round(v.len - 30)), WR.y - 20 + hash(i, 4) % 62, 3 + i % 5, 2 + i % 6, i % 3 ? '#8c5430' : '#4c3428'); });
    q.imageSmoothingEnabled = false; q.save(); q.translate(300, 236); q.rotate(-0.13); q.drawImage(c, -300, -236); q.restore();
    q.globalCompositeOperation = 'source-atop'; q.globalAlpha = lit ? 0.24 : 0.76; q.fillStyle = lit ? '#c8b070' : '#123c54'; q.fillRect(0, 0, WR.w, WR.h); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over';
  }));
}
const bedAt = (x) => BED - 4 + Math.sin(x * 0.021 + 1) * 9 + Math.sin(x * 0.053) * 4;
function weed(g, t, x, y, h, c, w = 3) { for (let j = 0; j < h; j += 2) R(g, x + Math.sin(t * 1.3 + j * 0.09 + x) * j * 0.12, y - j, w * (1 - j / h * 0.6), 3, c); }
// Ce que les lampes éclairent de l'épave : la même, en clair, à travers les faisceaux.
function lamplit(g, img, x, y, lights) {
  const mask = keep('dive-mask', () => sheet(GW, GH, () => {})), shot = keep('dive-shot', () => sheet(GW, GH, () => {})), m = mask.getContext('2d'), q = shot.getContext('2d'); m.clearRect(0, 0, GW, GH); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, GW, GH);
  for (const [lx, ly, r] of lights) for (let j = -r; j <= r; j += 2) { const w = r * Math.sqrt(Math.max(0, 1 - (j / r) ** 2)) + (hash(j + 200, 2) % 5); R(m, lx - w * 1.25, ly + j, w * 2.5, 2, '#fff'); }
  q.drawImage(mask, 0, 0); q.globalCompositeOperation = 'source-in'; q.drawImage(img, x, y); g.drawImage(shot, 0, 0);
}

// ---------- 1 et 2 : à la surface, puis la descente, d'un seul mouvement ----------
function descent(g, t, o) {
  const cam = Math.round(smooth(span(t, T.down, T.deep)) * DOWN), top = S - cam, C = mine(o), v = vessel(o, 0, 384), bx = 404, wl = top + Math.round(Math.sin(t * 1.4) * 2), deep = smooth(span(cam, 120, 330));
  if (top > -40) { g.drawImage(grad(['#4a9cd4', '#7cbce0', '#b4dcec', '#f0ecd8'], GW, S), 0, top - S); g.drawImage(bank(611, 420, 64, DAYCLOUD), Math.round(-30 - t * 4), top - S + 14); g.drawImage(bank(617, 380, 56, DAYCLOUD), Math.round(330 - t * 5), top - S + 40); }
  sea(g, t, top, cam); wire(g, bx - 26, wl - 12, bx + 60, top + BED - S + 10, '#2a3a48'); wire(g, bx - 25, wl - 12, bx + 61, top + BED - S + 10, '#5c7484'); // la chaîne de l'ancre
  if (wl > -70) {
    sail(g, v, bx, wl); const x0 = bx - v.len + 8, D = 34; for (let j = 0; j < D; j++) { const cv = j > D - 9 ? (j - D + 9) ** 2 * 0.13 : 0; R(g, x0 + (j < 16 ? 0 : (j - 16) * 0.9) + cv, wl + j, bx - 10 - j * 0.12 - cv - x0 - (j < 16 ? 0 : (j - 16) * 0.9), 1, j < 2 ? '#f4f1ea' : j > D - 4 ? '#6c2420' : j % 12 === 0 ? '#8c2c24' : '#a8382c'); } R(g, x0 - 9, wl + 4, 8, 24, '#6c2420');
    // le canot des plongeurs, en coupe comme la mer
    const cx = 502, cy = wl + 2 + Math.round(Math.sin(t * 2.1) * 1.5), k1 = span(t, T.roll, T.roll + 0.42), k2 = span(t, T.roll2, T.roll2 + 0.42); human(g, cx - 34, cy + 2, { s: 1.9, k: 1, coat: '#ff8c1a', legs: '#c86414', hat: 'cap', hatC: C, arms: [0.4, k1 > 0 ? 2.6 : 0.5] });
    roller(g, cx + 34, cy + 2, 2, C, k2); roller(g, cx + 6, cy + 2, 2, C, k1);
    for (let j = 0; j < 22; j++) { const n = j < 5 ? 5 - j : 0; R(g, cx - 62 + j * 0.8 + n, cy - 14 + j, 132 - j * 2 - n * 2, 1, j < 3 ? '#ffb060' : j < 12 ? '#f07c1f' : j < 15 ? '#f4f0e4' : '#a84c10'); } R(g, cx - 72, cy - 16, 10, 20, '#2a2a34'); R(g, cx - 72, cy - 16, 10, 4, C);
    swellLine(g, t, top); splash(g, span(t, T.roll + 0.36, T.roll + 1), cx + 44, top + 2); splash(g, span(t, T.roll2 + 0.36, T.roll2 + 1), cx + 74, top + 2);
  }
  // le fond, l'épave, ce qui y vit
  const floor = top + BED - S; if (floor < GH + 260) {
    const wx = 24, wy = floor - 268; g.drawImage(wreck(o, 0), wx, wy); const P = divers(t, cam, top);
    lamplit(g, wreck(o, 1), wx, wy, P.map(([x, y, a]) => [x + Math.cos(a) * 128, y + Math.sin(a) * 128, 46 * deep + 1])); for (let i = 0; i < 12; i++) { const u = 0.1 + i * 0.075; weed(g, t, wx + 60 + u * 460, floor - 26 - u * 62, 12 + hash(i, 8) % 18, i % 2 ? '#1c5c54' : '#2a7458', 3); }
    { const ex = wx + 152, ey = wy + 212; if (deep > 0.4) R(g, ex - 4, ey - 3, 22, 11, '#06141e'); if (deep > 0.6 && (t * 1.3) % 1 > 0.12) for (const e of [0, 9]) { R(g, ex + e, ey, 5, 5, '#fff8d8'); R(g, ex + e + 2, ey + 1, 2, 3, '#1a1014'); } } // quelqu'un regarde
    for (let x = -4; x < GW + 4; x += 4) { const y = top + bedAt(x) - S; R(g, x, y, 4, GH, '#28525c'); R(g, x, y, 4, 4, '#4c7c78'); R(g, x, y + 22, 4, GH, '#1c404c'); } for (const [x, h, c] of [[18, 60, '#1c6450'], [34, 38, '#2a7c58'], [566, 70, '#1c6450'], [584, 44, '#2a7c58'], [470, 26, '#2a7c58']]) weed(g, t, x, floor + 4, h, c, 6);
    for (let i = 0; i < 9; i++) { const x = ((hash(i, 41) % 260) + t * 46 + i * 9) % 760 - 80, y = floor - 210 + hash(i, 42) % 70 + Math.sin(t * 2 + i) * 5; fish(g, t, GW - x, y, 1.1, i); }
  }
  for (const [x, y, a, i] of divers(t, cam, top)) { if (y < top + 8) continue; cone(g, x + Math.cos(a) * 26, y + Math.sin(a) * 26, a, 170, 8, 92, '#fff0b8', 0.1 + 0.3 * deep); frogman(g, t + i, x, y, i ? 2.1 : 2.6, { a, C, reach: [14, 1.6], tool: torch }); bubbles(g, t + i * 0.4, x + Math.cos(a) * 24, y + Math.sin(a) * 24 - 6, 7, 1, 80); }
}
const swellLine = (g, t, y) => { for (let x = 0; x < GW; x += 3) { const d = Math.round(Math.sin(x * 0.045 + t * 1.7) * 1.6 + Math.sin(x * 0.11 - t * 2.3)); R(g, x, y + d, 3, 2, '#e8fcfc'); R(g, x, y + d + 2, 3, 3, '#8ce0e4'); } };
// Où nagent les deux plongeurs à l'écran : [x, y, penché, lequel].
const divers = (t, cam, top) => [[T.roll + 0.5, 546, 262, 0], [T.roll2 + 0.5, 582, 392, 1]].filter(([t0]) => t > t0).map(([t0, x0, x1, i]) => { const k = smooth(span(t, t0, T.deep + 0.3)), a = Math.PI - 0.42 - (1 - k) * 0.8; return [x0 + (x1 - x0) * k + Math.sin(t * 1.7 + i) * 3, top + 26 + k * (BED - S - 172 - i * 66), a, i]; });

// ---------- 3 : le numéro sous les algues, et ce qu'il y avait derrière ----------
const PL = { x: 214, y: 118, w: 250, h: 74 };
const hullWall = () => keep('dive-wall', () => sheet(GW, GH, (q) => {
  q.drawImage(grad(['#2c5a60', '#244c54', '#1a3c48', '#12303e', '#0c2432'], GW, GH), 0, 0); for (let y = 34; y < GH; y += 84) { R(q, 0, y, GW, 2, '#0e2a36'); R(q, 0, y + 2, GW, 1, '#3c6c70'); for (let x = 6; x < GW; x += 13) { R(q, x, y - 7, 3, 3, '#3f7074'); R(q, x, y - 5, 3, 1, '#12303c'); } } for (const x of [120, 520]) { R(q, x, 0, 2, GH, '#0e2a36'); R(q, x + 2, 0, 1, GH, '#3c6c70'); }
  for (let i = 0; i < 80; i++) { const x = hash(i, 3) % GW, y = hash(i, 4) % GH, h = 8 + hash(i, 5) % 50; q.globalAlpha = 0.5; R(q, x, y, 2 + i % 4, h, i % 3 ? '#7a4a30' : '#54382c'); q.globalAlpha = 1; } for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) { const x = hash(i, 13) % GW + hash(j, i) % 44, y = hash(i, 14) % GH + hash(j, i + 40) % 26, r = 2 + (i + j) % 3; oval(q, x, y, r, r, '#4c7470'); oval(q, x, y - 1, r - 1, r - 1, '#7c9c90'); }
}));
const plateOf = (n) => keep(`dive-plate${n}`, () => sheet(PL.w, PL.h, (q) => { R(q, 0, 0, PL.w, PL.h, '#20303a'); R(q, 2, 2, PL.w - 4, PL.h - 4, '#a8b4b8'); R(q, 2, 2, PL.w - 4, 3, '#e4ecec'); R(q, 2, PL.h - 6, PL.w - 4, 4, '#6c7c84'); for (let i = 0; i < 26; i++) R(q, 4 + hash(i, 3) % (PL.w - 14), 6 + hash(i, 4) % (PL.h - 16), 3 + i % 7, 1 + i % 3, i % 2 ? '#98a4a8' : '#b8866a'); for (const [x, y] of [[8, 8], [PL.w - 14, 8], [8, PL.h - 14], [PL.w - 14, PL.h - 14]]) { R(q, x, y, 6, 6, '#4c5a62'); R(q, x, y, 6, 2, '#e4ecec'); } num(q, 31, 18, 7, n, '#e8f0f0'); num(q, 29, 16, 7, n, '#1c2a34'); }));
const HOLE = { x: 339 - 51, y: PL.y + 12, w: 102, h: 54 }; // plus petit que la plaque, à la taille d'une casquette
const hole = (g) => { const { x, y, w, h } = HOLE; R(g, PL.x, PL.y, PL.w, PL.h, '#1c3e46'); R(g, PL.x, PL.y, PL.w, 2, '#122c36'); for (const [a, b] of [[8, 8], [PL.w - 14, 8], [8, PL.h - 14], [PL.w - 14, PL.h - 14]]) R(g, PL.x + a, PL.y + b, 6, 6, '#081a24'); R(g, x, y, w, h, '#04101a'); for (let i = 0; i < 18; i++) { R(g, x - 2 + hash(i, 2) % 5, y + i * 3, 4, 3, '#7a4a30'); R(g, x + w - 4 + hash(i, 5) % 5, y + i * 3, 4, 3, '#7a4a30'); } };
const curls = (g, t, x, y) => { for (const [d, a] of [[-1, 0], [1, 1]]) tentacle(g, [[x + d * 24, y + 2], [x + d * 46, y - 12], [x + d * 70, y + 4], [x + d * 64, y + 22 + Math.sin(t * 2 + a) * 3]], 13, 5, t + a); };
function plate(g, t, o) {
  const n = hullNumber(o.wreck?.name), C = mine(o), k = span(t, T.rub, T.clean), out = smooth(span(t, T.close, T.rub)), pry = span(t, T.pry, T.off), off = smooth(span(t, T.off, T.off + 0.5)), leave = smooth(span(t, T.seen + 0.55, T.deck)), found = t > T.seen;
  g.drawImage(hullWall(), 0, 0); const dx = -90 + out * 130 + smooth(k) * 150 - smooth(span(t, T.clean, T.pry + 0.05)) * 98 - off * 62 - leave * 230, dy = 214 + Math.sin(t * 2) * 3, bx = PL.x + k * (PL.w + 70), by = PL.y + 36 + Math.sin(k * 26) * 24;
  shine(g, off > 0 ? PL.x + PL.w / 2 : Math.min(bx + 20, 420), 156, 250, 150, '#ffe8a8', 0.36);
  if (off > 0) { hole(g); octo(g, t, PL.x + PL.w / 2, HOLE.y + HOLE.h + 1, 4.6, { look: found ? [-1, 0.2 + leave * 0.3] : [0, 0], shut: !found, big: found && t < T.seen + 0.6 ? 1.15 : 1, sad: leave > 0.15 }); curls(g, t, PL.x + PL.w / 2, HOLE.y + HOLE.h); }
  const sh = pry > 0 && pry < 1 ? Math.round(Math.sin(t * 50) * 2) : 0, px = off > 0 ? dx + 60 : PL.x + sh, py = PL.y + off * 74 + (off > 0 ? Math.sin(t * 2) * 3 : 0);
  if (off === 0) {
    g.drawImage(plateOf(n), px, py); // les algues s'en vont sous la main, de gauche à droite
    for (let i = 0; i < 230; i++) { const x = PL.x - 8 + hash(i, 21) % (PL.w + 14), y = PL.y - 6 + hash(i, 22) % (PL.h + 4), q = Math.max(0, (bx - x) / 46); if (q > 1) continue; const d = q * q * 60; g.globalAlpha = 1 - q * 0.8; oval(g, x - q * 26, y + d, 7 + i % 6, 4 + i % 4, ['#2c6c50', '#1f5546', '#3c8458', '#285f58'][i % 4]); g.globalAlpha = 1; } for (let i = 0; i < 26; i++) { const x = PL.x + i * 10; if (x > bx) weed(g, t, x, PL.y + 4 + (i % 3) * 20, 20 + hash(i, 6) % 24, i % 2 ? '#3c8458' : '#2c6c50', 5); }
  }
  const hand = off > 0 ? [18, 3] : k > 0 && k < 1 ? [(bx - dx) / 6.2, (by - dy) / 6.2] : pry > 0 || k >= 1 ? [(PL.x + 8 - dx) / 6.2 + 1.5, (PL.y + 40 - dy) / 6.2] : [15, -4]; const far = Math.min(1, 21 / Math.hypot(...hand)), reach = [hand[0] * far, hand[1] * far];
  if (off > 0) g.drawImage(plateOf(n), Math.round(px), Math.round(py)); frogman(g, t, dx, dy, 6.2, { a: 0, C, reach, look: found ? [0.8, -0.6] : [0.5, -0.4], wide: found && leave < 0.3, kick: leave > 0 ? 1 : 0.5, tool: pry > 0 && off === 0 ? (g, x, y, s) => beam(g, x - 3 * s, y + 5 * s, x + 2 * s, y - 2 * s, 1.1 * s, '#c8402c') : k > 0 && k < 1 ? (g, x, y, s) => { R(g, x - 2.6 * s, y - 2.4 * s, 5.4 * s, 2 * s, '#c89048'); R(g, x - 2.6 * s, y - 3.6 * s, 5.4 * s, 1.4 * s, '#f0e0b0'); } : null });
  bubbles(g, t, dx + 74, dy + 4, 8, 2, 190); if (found && t < T.seen + 0.7) { pop(g, dx + 62, dy - 48, 3, '#fff4c8'); pop(g, PL.x + PL.w / 2, PL.y - 14, 3, '#fff4c8'); }
}

// ---------- 4 : sur le pont, au soleil ----------
function onDeck(g, t, o) {
  const n = hullNumber(o.wreck?.name), C = mine(o), Q = 306, s = 6.4, cx = 330, RAIL = 214, up = smooth(span(t, T.peek, T.peek + 0.35)), go = smooth(span(t, T.grab - 0.35, T.grab)), away = smooth(span(t, T.taken, T.taken + 0.55)), bare = t > T.grab + 0.08;
  g.drawImage(grad(['#4a9cd4', '#7cbce0', '#b4dcec', '#f0ecd8'], GW, 170), 0, 0); g.drawImage(bank(611, 420, 64, DAYCLOUD), Math.round(-10 - t * 4), 10); g.drawImage(bank(617, 380, 56, DAYCLOUD), Math.round(400 - t * 5), 34);
  swell(g, t, 160, { amp: 3, len: 50, body: '#2c7ca4', top: '#5cb0cc', crest: '#e8fcfc', seed: 1, deep: 100 }); swell(g, t, 184, { amp: 5, len: 76, body: '#22688e', top: '#48a0c0', crest: '#e8fcfc', seed: 2, deep: 100 });
  // la pieuvre, derrière le pavois : elle regarde la casquette, et tend le bras
  const ox = 148, oy = RAIL + 62 - up * 52 + away * 90, hx = cx + 3, hy = Q - 25.4 * s, tip = [ox + 60 + (hx - ox - 60) * go * (1 - away) - away * 50, 150 + (hy - 150) * go * (1 - away) + away * 90];
  if (up > 0 && away < 1) { octo(g, t, ox, oy, 5.4, { look: [1, -0.5], big: 1.1 }); if (go > 0) { tentacle(g, [[ox + 26, oy + 8], [ox + 66, oy - 40], [(ox + 66 + tip[0]) / 2, Math.min(oy, tip[1]) - 32 + away * 40], tip], 17, 7, t); if (bare) looseCap(g, tip[0] + 2, tip[1] + 6, s, { a: -0.25 - away * 0.9 }); } }
  // le pavois et le pont
  for (let x = 0; x < GW; x += 2) { R(g, x, RAIL, 2, 62, x % 74 < 4 ? dark(C, 0.6) : dark(C, 0.86)); } R(g, 0, RAIL - 6, GW, 8, '#f4f0e4'); R(g, 0, RAIL + 2, GW, 2, dark(C, 0.45)); R(g, 0, RAIL + 60, GW, GH, '#8a4a38'); R(g, 0, RAIL + 60, GW, 3, '#5a2c24'); for (let i = 0; i < 5; i++) R(g, 0, RAIL + 74 + i * 13, GW, 1, '#74392c'); splash(g, span(t, T.taken + 0.3, T.taken + 0.95), ox - 20, RAIL - 6);
  // le plongeur, le masque sur le front, et le capitaine qui montre la plaque
  const px = cx - 96, py = Q - 15.6 * s + Math.sin(t * 2.2) * 1.5; wetman(g, t, 500, Q + 4, 5.8, C, t > T.grab ? [-1, -0.5] : [-0.8, 0.1]);
  captain(g, cx, Q, s, { arms: [null, null], hat: bare ? 'bare' : 'officer' }); const lost = t > T.taken + 0.15; eyes(g, cx, Q, s, bare ? (lost ? -1 : 0) : 0, bare && !lost ? -1 : bare ? 0.1 : 0.9); if (bare && t < T.taken + 0.7) pop(g, cx + 2, Q - 27.4 * s, 3, '#ffffff');
  const E = px + PL.w * 0.78; arm(g, cx - 3.4 * s, Q - 14.6 * s, px + 2, py + 36, 16, dark(COAT, 0.86), SKIN); arm(g, cx + 4.4 * s, Q - 14.6 * s, E - 2, py + 36, 16, COAT, SKIN);
  g.save(); g.translate(px, py); g.scale(0.78, 0.78); g.imageSmoothingEnabled = false; g.drawImage(plateOf(n), 0, 0); g.restore(); for (const hx of [px - 5, E - 9]) { R(g, hx, py + 26, 15, 17, dark(SKIN, 0.7)); R(g, hx + 1, py + 26, 13, 15, SKIN); for (const j of [5, 10]) R(g, hx + 1, py + 26 + j, 13, 1, dark(SKIN, 0.8)); }
  for (let i = 0; i < 9; i++) { const q = (t * 1.2 + i / 9) % 1; R(g, px + 14 + (hash(i, 9) % 160), py + 56 + q * q * 60, 2, 5, '#b8ecf4'); }
}
function wetman(g, t, x, y, s, C, look) {
  R(g, x - 5.4 * s, y - 17 * s, 11.6 * s, 10 * s, dark(TANK, 0.8)); human(g, x, y, { s, k: 0, coat: RUBBER, legs: RUBBER, hat: 'beanie', hatC: RUBBER, scarf: C, arms: [0.3, 0.3] }); eyes(g, x, y, s, ...look); const P = (a, b, w, h, c) => R(g, x + a * s, y + b * s, w * s, h * s, c); P(-2.8, -25.4, 6.6, 2.9, TANK); P(-2.1, -24.9, 5.2, 1.8, '#b8e8f4'); P(-2.1, -24.9, 5.2, 0.5, '#f0fcff'); P(-4.6, -1.2, 5, 1.6, TANK); P(0.8, -1.2, 5, 1.6, TANK);
  for (let i = 0; i < 8; i++) { const q = (t * 1.3 + i / 8) % 1; R(g, x - 4 * s + (hash(i, 9) % 100) / 100 * 8 * s, y - 14 * s + q * q * 14 * s, 2, 4, '#b8ecf4'); } oval(g, x, y + 2, 8 * s, 0.8 * s, '#5c3028');
}

// ---------- 5 : la nouvelle porte ----------
function door(g, t) {
  const cx = PL.x + PL.w / 2, y0 = HOLE.y + HOLE.h, u = t - T.home, sink = smooth(span(t, T.shut, T.shut + 0.35)), peek = smooth(span(t, T.shut + 0.75, T.shut + 0.87)) * (1 - smooth(span(t, T.shut + 1.4, T.shut + 1.52)));
  zoom(g, 1.7, cx, 152, (g) => {
    g.drawImage(hullWall(), 0, 0); shine(g, cx, 150, 230, 140, '#8cd8e0', 0.34); hole(g); g.save(); g.beginPath(); g.rect(0, 0, GW, y0); g.clip(); octo(g, t, cx, y0 + 1 + sink * 13, 4.6, { look: [Math.sin(u * 3) * 0.9, 0.1], shut: sink === 0 && u % 1.1 > 0.96 }); g.restore(); if (sink < 0.6) curls(g, t, cx, y0);
    looseCap(g, cx, y0 - 29 + sink * 30 - peek * 15, 12.4); bubbles(g, t, cx + 74, PL.y + 20, 5, 1.2, 80); for (let i = 0; i < 9; i++) weed(g, t, cx - 170 + i * 42, 262, 26 + hash(i, 6) % 34, i % 2 ? '#2c6c50' : '#1f5546', 5); fish(g, t, 560 - u * 90, 84, 1.7, 1); fish(g, t, 600 - u * 96, 100, 1.4, 2);
  });
}

export const paintBigDive = bigFilm((g, t, o) => {
  if (t < T.close) descent(g, t, o); else if (t < T.deck) plate(g, t, o); else if (t < T.home) onDeck(g, t, o); else door(g, t); cut(g, t, T.close, T.deck, T.home); frame(g, 0.4);
});
