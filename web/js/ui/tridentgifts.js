// Ce que les six conseillers offrent, en objets : la clé du port (Petruța), le globe et la boussole (Grace), le sac d'argent (Max), le téléphone
// (Viktor), la bouteille et son navire (Augustin). Dessinés à la taille demandée, jamais agrandis ; le navire de Leo est dans tridentgala.js.
import { dark, lite, sail, shine, tint, vessel } from './bigfilm.js';
import { bay as bayer } from './pixelship.js';
import { ORDER } from '../sim/order.js';
import { LAND_COARSE } from '../data/world.js';
import { INK, GOLD, R, back, clamp01, hash, keep, mix, sheet, span } from './tridentkit.js';

// ---------- Le métal ----------
// Une forme donnée par sa distance au bord (négative dedans), forgée : un biseau éclairé d'en haut à gauche, un trait d'encre autour.
const forge = (key, w, h, far, ramp, bevel = 4) => keep(`forge${key}|${w}|${h}`, () => sheet(w, h, (g) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = far(x + 0.5, y + 0.5); if (d > 1.4) continue; if (d > 0) { R(g, x, y, 1, 1, INK); continue; }
    const dx = far(x + 1.5, y + 0.5) - far(x - 0.5, y + 0.5), dy = far(x + 0.5, y + 1.5) - far(x + 0.5, y - 0.5), n = Math.hypot(dx, dy) || 1, l = -(dx * 0.6 + dy * 0.8) / n * (-d < bevel ? 1 : 0.25), q = (ramp.length - 1) * (0.5 + l * 0.44) + bayer(x, y) - 0.5;
    R(g, x, y, 1, 1, ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(q)))]);
  }
}));
const BRASS = ['#5a3208', '#8a5410', '#c08428', '#e8b84a', '#ffdc80', '#fff6cc'];
const box = (x, y, cx, cy, hw, hh) => { const a = Math.abs(x - cx) - hw, b = Math.abs(y - cy) - hh; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };
const ringOf = (x, y, cx, cy, r, w) => Math.abs(Math.hypot(x - cx, y - cy) - r) - w;

// ---------- La clé du port ----------
// Debout, le panneton en bas, l'anneau en roue de gouvernail ; L : sa hauteur. mark : le nom écrit sur l'étiquette par l'appelant, à droite.
export function key(g, x, y, L, t, { tag = true } = {}) {
  const u = L / 100, w = Math.round(52 * u) + 6, h = Math.round(L) + 6, cx = w / 2, im = forge('cle', w, h, (X, Y) => {
    const cy = 3 + 21 * u; let d = Math.min(ringOf(X, Y, cx, cy, 14 * u, 3.2 * u), Math.hypot(X - cx, Y - cy) - 4.4 * u); const a = Math.atan2(Y - cy, X - cx), r = Math.hypot(X - cx, Y - cy), k = Math.round(a / (Math.PI / 4)) * (Math.PI / 4), px = Math.cos(a - k) * r, py = Math.sin(a - k) * r; d = Math.min(d, Math.max(Math.abs(py) - 1.5 * u, px - 20 * u), Math.hypot(px - 20 * u, py) - 2.2 * u);
    d = Math.min(d, box(X, Y, cx, 3 + 66 * u, 3.1 * u, 30 * u), box(X, Y, cx, 3 + 41 * u, 6 * u, 1.8 * u), box(X, Y, cx, 3 + 47 * u, 4.6 * u, 1.4 * u)); // la tige et ses bagues
    return Math.min(d, box(X, Y, cx + 9 * u, 3 + 78 * u, 7 * u, 3 * u), box(X, Y, cx + 7.5 * u, 3 + 87 * u, 5.4 * u, 2.4 * u), box(X, Y, cx + 9.5 * u, 3 + 94 * u, 7.5 * u, 2.8 * u)); }, BRASS, Math.max(1.6, 2.4 * u));
  shine(g, x, y - L * 0.6, L * 0.5, L * 0.6, '#ffd070', 0.45); g.drawImage(im, Math.round(x - w / 2), Math.round(y - h + 3));
  if (tag) { const sw = Math.sin(t * 2) * 2, X = x + 20 * u, Y = y - 60 * u; for (let i = 0; i <= 10; i++) R(g, mix(x + 4 * u, X + sw, i / 10), y - 79 * u + Math.sin(i / 10 * 1.6) * 20 * u, 1, 2, '#c8302c'); R(g, X - 5 * u + sw, Y, 24 * u, 14 * u, INK); R(g, X - 5 * u + sw + 1, Y + 1, 24 * u - 2, 14 * u - 2, '#f0dcae'); R(g, X - 5 * u + sw + 1, Y + 1, 24 * u - 2, 1, '#fff6dc'); R(g, X - 2 * u + sw, Y + 5 * u, 17 * u, Math.max(1, u), '#8a6a3a'); R(g, X - 2 * u + sw, Y + 9 * u, 11 * u, Math.max(1, u), '#8a6a3a'); }
}

// ---------- Le globe ----------
const earth = () => keep('terre', () => { // la vraie carte, une case par demi-degré
  const c = sheet(720, 360, (g) => { g.fillStyle = '#000'; for (const ring of LAND_COARSE.split(';')) { const n = ring.split(',').map(Number); let x = 0, y = 0; g.beginPath(); for (let i = 0; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; g.lineTo(x / 50 + 360, 180 - y / 50); } g.fill(); } });
  const d = c.getContext('2d').getImageData(0, 0, 720, 360).data, out = new Uint8Array(720 * 360); for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] > 110 ? 1 : 0; return out;
});
const TILT = 0.36;
const ball = (r) => keep(`boule${r}`, () => { // pour chaque pixel : la latitude, l'écart de longitude, la lumière
  const n = r * 2, out = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (x + 0.5 - r) / r, b = (y + 0.5 - r) / r, q = a * a + b * b; if (q >= 1) continue; const z = Math.sqrt(1 - q), X = a * Math.cos(TILT) + b * Math.sin(TILT), Y = -a * Math.sin(TILT) + b * Math.cos(TILT); out.push([y * n + x, Math.min(359, Math.round((Math.asin(Y) / Math.PI + 0.5) * 359)), Math.atan2(X, z) / Math.PI * 360, clamp01(-a * 0.5 - b * 0.55 + z * 0.62) * 3.6 + bayer(x, y) - 0.5]); }
  const c = sheet(n, n, () => {}); return { out, c, im: c.getContext('2d').createImageData(n, n) };
});
const packed = (c) => (0xff000000 | (parseInt(c.slice(5, 7), 16) << 16) | (parseInt(c.slice(3, 5), 16) << 8) | parseInt(c.slice(1, 3), 16)) >>> 0;
export const EARTH = { sea: ['#0c1c44', '#173a72', '#2460a0', '#3f8cc8', '#8cc8ec'], land: ['#1c3426', '#2f5c34', '#5a8a3c', '#94b050', '#dcd888'] };
// spin en demi-degrés de longitude ; from, to : deux palettes { sea, land }, k : le passage de l'une à l'autre, qui descend du pôle.
export function globe(g, x, y, r, spin, from = EARTH, to = null, k = 0) {
  r = Math.round(r); const land = earth(), B = ball(r), buf = new Uint32Array(B.im.data.buffer), P = [from.sea, from.land, (to || from).sea, (to || from).land].map((p) => p.map(packed)), n = r * 2, edge = k * (n + 30) - 15; buf.fill(0);
  for (const [i, la, lo, l] of B.out) { const L = ((Math.floor(lo + spin) % 720) + 720) % 720, on = land[la * 720 + L], lit = Math.max(0, Math.min(4, Math.round(l + (on && !land[la * 720 + (L + 719) % 720] ? 1 : 0)))), py = Math.floor(i / n); buf[i] = P[(to && py + (hash(i % n >> 2, 3) % 9) < edge ? 2 : 0) + on][lit]; }
  B.c.getContext('2d').putImageData(B.im, 0, 0); x = Math.round(x); y = Math.round(y);
  g.drawImage(keep(`fond${r}`, () => sheet(n + 4, n + 4, (q) => { for (let j = 0; j < n + 4; j++) { const v = (j - r - 1.5) / (r + 2), w = Math.sqrt(Math.max(0, 1 - v * v)) * (r + 2); R(q, r + 2 - w, j, w * 2, 1, INK); } })), x - r - 2, y - r - 2); g.drawImage(B.c, x - r, y - r);
}
// Son support de laiton : un arc de pôle à pôle, un pied.
export function stand(g, x, y, r, foot) {
  const n = Math.round(r * 3.4), a0 = -Math.PI / 2 + TILT; for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI, X = x + Math.cos(a) * (r + 8), Y = y + Math.sin(a) * (r + 8); R(g, X - 3, Y - 3, 7, 7, INK); } for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI, X = x + Math.cos(a) * (r + 8), Y = y + Math.sin(a) * (r + 8); R(g, X - 2, Y - 2, 5, 5, i % 9 ? '#c08428' : '#8a5410'); R(g, X - 2, Y - 2, 2, 5, '#ffdc80'); }
  for (const s of [-1, 1]) R(g, x + s * Math.sin(TILT) * (r + 5) - 4, y - s * Math.cos(TILT) * (r + 5) - 4, 8, 8, '#ffdc80'); const top = y + r + 8; for (let j = 0; top + j < foot; j++) { const q = j / (foot - top), w = q < 0.55 ? 7 : 7 + (q - 0.55) ** 1.4 * r * 1.6; R(g, x - w - 1, top + j, w * 2 + 2, 1, INK); R(g, x - w, top + j, w * 2, 1, BRASS[2 + (j % 7 === 0 ? 2 : 0)]); R(g, x - w, top + j, w * 0.5, 1, BRASS[4]); R(g, x + w * 0.6, top + j, w * 0.4, 1, BRASS[1]); }
}
// La boussole morale en bandeau : les étoffes des cinq paliers glissent derrière la vitre, l'aiguille ne bouge pas (ui/moralcompass.js).
const TIERS = [0, ORDER.low[1], ORDER.low[0], ORDER.high[0], ORDER.high[1], 100], SILK = [['#25123f', '#3a2166'], ['#5e3a93', '#8d68c2'], ['#a9a2b8', '#d2cdd2'], ['#ece6da', '#faf6ec'], ['#f1d993', '#d9ac4e']];
export function compass(g, x, y, w, h, v, say) {
  x = Math.round(x); y = Math.round(y); const P = 6, cx = x + w / 2, at = (n) => cx + (n - v) * P; R(g, x - 6, y - 6, w + 12, h + 12, INK); R(g, x - 5, y - 5, w + 10, h + 10, BRASS[3]); R(g, x - 5, y - 5, w + 10, 1, BRASS[5]); R(g, x - 5, y + h + 3, w + 10, 2, BRASS[1]);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); R(g, x, y, w, h, v < 50 ? '#1c0f33' : '#c79c48');
  for (let i = 0; i < 5; i++) { const a = Math.round(at(TIERS[i])), b = Math.round(at(TIERS[i + 1])); for (let j = 0; j < h; j++) { const q = (bayer(j, i) + j / h * 1.2) % 1; void q; } R(g, a, y, b - a, h, SILK[i][0]); for (let X = Math.max(a, x); X < Math.min(b, x + w); X++) { const q = (X - a) / (b - a); for (let j = 0; j < h; j += 1) if (q + (hash((X - a) >> 1, j >> 1) % 100) / 400 > bayer(X - a, j) + 0.02) R(g, X, y + j, 1, 1, SILK[i][1]); } R(g, a, y, 1, h, INK); }
  for (let n = 0; n <= 100; n += 5) { const X = at(n); if (X < x - 20 || X > x + w + 20) continue; const c = n < ORDER.low[0] ? '#f0e8fc' : '#1c2a33', ten = n % 10 === 0; R(g, X, y + h - (ten ? 9 : 5), 1 + ten, ten ? 9 : 5, c); if (ten && X > x + 14 && X < x + w - 14 && Math.abs(X - cx) > 26) say(String(n), X + 1, y + h - 18, { size: 14, font: 'bold', c, edge: null }); }
  R(g, x, y, w, 3, 'rgba(255,255,255,0.35)'); g.restore(); for (let j = 0; j < 9; j++) { R(g, cx - 9 + j - 1, y - 7 + j, 20 - j * 2, 1, INK); R(g, cx - 9 + j, y - 7 + j, 18 - j * 2, 1, j < 2 ? '#ffb0a0' : '#d8382c'); } R(g, cx - 1, y, 3, h, INK); R(g, cx, y, 1, h, '#ff6a5a');
}

// ---------- Le sac d'argent ----------
const bag = (r) => keep(`sac${r}`, () => sheet(r * 2.5, r * 2.75, (g, w, h) => {
  const T = ['#4a3418', '#6e5026', '#947038', '#b8924e', '#d6b46e', '#ecd49a'], cx = w / 2, neck = h * 0.24, inside = (x, y) => { const v = (y - neck) / (h - neck - 3); if (y < neck) { const q = 1 - y / neck; return Math.abs(x - cx) < r * (0.24 + q * 0.42 + Math.sin(x * 0.55) * 0.05 * q) && y > 4 + Math.abs(Math.sin(x * 0.3)) * 5; } if (v > 1) return false; const W = r * 1.18 * (v < 0.6 ? 0.23 + 0.77 * Math.sin(v / 0.6 * Math.PI / 2) ** 1.1 : Math.sqrt(Math.max(0, 1 - ((v - 0.6) / 0.43) ** 2.8))); return Math.abs(x - cx) < W; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inside(x, y)) { if (inside(x + 1, y) || inside(x - 1, y) || inside(x, y + 1) || inside(x, y - 1)) R(g, x, y, 1, 1, INK); continue; }
    const a = (x - cx) / (r * 1.18), b = (y - neck) / (h - neck), fold = b > 0 ? Math.sin(a * 15 + Math.sin(y * 0.06) * 0.8) * Math.max(0, 1 - b * 2.4) * 1.5 : Math.sin(a * 30) * 1.2; let q = 3.1 - a * 1.7 - (b - 0.35) * 1.6 + fold + ((x + y) % 4 === 0 ? -0.5 : 0) + ((x - y + 800) % 4 === 0 ? 0.3 : 0); if (b > 0.42 && b < 0.96 && Math.abs(a - 0.62) < 0.02 && y % 6 < 3) q -= 1.4;
    R(g, x, y, 1, 1, T[Math.max(0, Math.min(5, Math.round(q + bayer(x, y) - 0.5)))]);
  }
  const S = Math.max(1, Math.round(r / 11)), D = ['0011100', '0111110', '1101011', '1101000', '0111100', '0011110', '0001011', '1101011', '0111110', '0011100', '0001000']; D.forEach((row, j) => [...row].forEach((c, i) => { if (c === '1') for (let k = 0; k < S * S; k++) if (hash(i * 31 + k, j) % 9) R(g, cx + (i - 3.5) * S + (k % S), h * 0.5 + (j - 1) * S * 0.98 + Math.floor(k / S), 1, 1, '#2f4a2c'); })); // le pochoir, un peu usé
  for (let j = -4; j < 5; j++) { const W = r * 0.27; R(g, cx - W - 2, neck + j, W * 2 + 4, 1, Math.abs(j) > 3 ? INK : ['#b8322a', '#8a1c1c', '#d8564a'][(j + 9) % 3]); }
}));
export const sackHeight = (r) => Math.round(r * 2.75);
export function sack(g, x, y, r, t, { squash = 0 } = {}) { r = Math.round(r); const im = bag(r), h = Math.round(im.height * (1 - squash * 0.1)), w = Math.round(im.width * (1 + squash * 0.1)); shine(g, x, y - h * 0.45, r * 1.7, r * 1.6, '#ffd070', 0.35); g.drawImage(im, Math.round(x - w / 2), Math.round(y - h), w, h); void t; }
export function coin(g, x, y, a, s = 1) { const w = Math.max(1, Math.round(Math.abs(Math.cos(a)) * 4 * s)); R(g, x - w - 1, y - 4 * s, w * 2 + 2, 8 * s, '#6a3c08'); R(g, x - w, y - 4 * s - 1, w * 2, 8 * s + 2, '#6a3c08'); R(g, x - w, y - 3 * s, w * 2, 6 * s, w > 2 ? '#e8b84a' : '#c08428'); if (w > 1) { R(g, x - w, y - 3 * s, 1 + (w > 2), 6 * s, '#fff0a8'); R(g, x - 1, y - 2 * s, 1, 4 * s, '#a86a18'); } }

// ---------- Le téléphone rouge ----------
export function phone(g, x, y, t) { // un téléphone rouge qui vibre, décroché
  const r = Math.round(Math.sin(t * 50) * (t < 1.1 ? 1.4 : 0)), c = '#d0382c', d = '#7c1a1c', l = '#ff7a5e'; x = Math.round(x) + r; for (let j = 0; j < 26; j++) { const w = 20 + j * 0.55; R(g, x - w - 1, y + j, w * 2 + 2, 1, INK); R(g, x - w, y + j, w * 2, 1, j < 2 ? l : c); R(g, x + w * 0.5, y + j, w * 0.5, 1, d); } R(g, x - 36, y + 26, 72, 4, INK); R(g, x - 35, y + 26, 70, 2, d);
  for (let j = -9; j <= 9; j++) { const w = Math.sqrt(81 - j * j); R(g, x - w, y + 13 + j, w * 2, 1, '#f4e8d0'); } for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; R(g, x + Math.cos(a) * 6 - 1, y + 13 + Math.sin(a) * 6 - 1, 2, 2, '#3a1a1c'); } R(g, x - 2, y + 11, 4, 4, c);
  const up = t < 1.1 ? 0 : Math.round(back(span(t, 1.1, 1.3)) * 14); R(g, x - 31, y - 13 - up, 62, 11, INK); R(g, x - 30, y - 12 - up, 60, 7, c); R(g, x - 30, y - 12 - up, 60, 2, l); for (const s of [-1, 1]) { R(g, x + s * 24 - 8, y - 11 - up, 16, 14, INK); R(g, x + s * 24 - 7, y - 10 - up, 14, 12, c); R(g, x + s * 24 - 7, y - up, 14, 2, d); }
  if (t < 1.1) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (let j = -4 - i * 2; j <= 4 + i * 2; j++) if ((Math.floor(t * 12) + i) % 3) R(g, x + s * (42 + i * 7 - (j * j) / (9 + i * 6)), y - 2 + j, 2, 1, GOLD);
}
export function bigPhone(g, x, y, t) { const z = keep('tel', () => sheet(120, 66, () => {})), q = z.getContext('2d'); q.clearRect(0, 0, 120, 66); phone(q, 60, 32, t); g.drawImage(z, Math.round(x - 120), Math.round(y - 66), 240, 132); } // deux fois plus gros : les pixels du portrait à côté

// ---------- La bouteille et son navire ----------
// Couchée, le goulot à droite ; L : sa longueur, y : le dessous du verre ; cork : 0 bouchée, 1 le bouchon parti ; ship : { type, color } ; run : 0 à 1,
// le navire glisse vers le goulot ; inner(g, x, y, w, h) : ce qu'on peint au fond, derrière le navire (la mer, le ciel).
const glassAt = (u) => (u < 0.03 ? 0.86 : u < 0.6 ? 1 : u < 0.76 ? 1 - ((u - 0.6) / 0.16) ** 1.4 * 0.66 : u > 0.955 ? 0.42 : 0.34);
const glass = (L, H) => keep(`verre${L}|${H}`, () => sheet(L + 4, H + 4, (g) => {
  for (let x = 0; x < L; x++) { const u = x / L, w = H / 2 * glassAt(u), side = u < 0.012 ? 0.5 : 1; for (let j = -Math.floor(w * side); j < w * side; j++) { const v = j / w, e = Math.abs(v), y = H / 2 + 2 + j; if (w * side - Math.abs(j) < 1.6 || x < 2 || x > L - 3) R(g, x + 2, y, 1, 1, '#123a38'); else if (v < -0.62 && v > -0.78 && u > 0.05 && u < 0.56) R(g, x + 2, y, 1, 1, 'rgba(255,255,255,0.75)'); else if (v < -0.42 && v > -0.48 && u > 0.08 && u < 0.4) R(g, x + 2, y, 1, 1, 'rgba(255,255,255,0.4)'); else if (v > 0.74 && v < 0.82 && u < 0.58) R(g, x + 2, y, 1, 1, 'rgba(190,255,230,0.4)'); else if (e > 0.88 - (bayer(x, y) - 0.5) * 0.12) R(g, x + 2, y, 1, 1, 'rgba(40,110,96,0.6)'); else if ((x + y) % 2 === 0 && e > 0.7) R(g, x + 2, y, 1, 1, 'rgba(120,210,190,0.25)'); } }
}));
export function bottle(g, x, y, L, t, { cork = 0, ship = {}, run = 0, wood = true, inner = null } = {}) {
  L = Math.round(L); const H = Math.round(L * 0.36), X = Math.round(x - L / 2), Y = Math.round(y - H), cy = Y + H / 2; if (wood) for (const u of [0.14, 0.5]) { const a = X + L * u; for (let j = 0; j < H * 0.42; j++) { const w = L * 0.045 + j * 0.16; R(g, a - w - 1, y - H * 0.24 + j, w * 2 + 2, 1, INK); R(g, a - w, y - H * 0.24 + j, w * 2, 1, j < 2 ? '#c08850' : '#7a4a28'); R(g, a + w * 0.4, y - H * 0.24 + j, w * 0.6, 1, '#54301a'); } }
  g.save(); g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60; g.lineTo(X + u * L, cy - H / 2 * glassAt(u)); } for (let i = 60; i >= 0; i--) { const u = i / 60; g.lineTo(X + u * L, cy + H / 2 * glassAt(u)); } g.clip();
  if (inner) inner(g, X, Y, L, H); else { R(g, X, Y, L, H, '#1c3a4c'); R(g, X, Y, L, H * 0.5, '#2a5668'); } const wl = Math.round(cy + H * 0.2), len = Math.round(L * 0.44), v = vessel({ color: ship.color || '#7a2a2a' }, 0, len, { name: false, fit: false, wear: 0, ship: { type: ship.type || 'cargo_ancien', art: ship.look || ship.type || 'cargo_ancien', name: '', wear: 0, dmg: 0, laden: true, seed: 'bouteille' } });
  sail(g, v, X + L * mix(0.54, 0.98, run), wl + Math.round(Math.sin(t * 1.8))); for (let i = X; i < X + L; i++) { const w = Math.round(Math.sin(i * 0.16 + t * 3) * 1.6 + Math.sin(i * 0.05 - t * 2) * 1.4); R(g, i, wl + w, 1, H, '#2468a0'); R(g, i, wl + w, 1, 2, '#bfe8f4'); R(g, i, wl + w + 6, 1, H, '#184a80'); } g.restore(); g.drawImage(glass(L, H), X - 2, Y - 2);
  const ch = H * 0.15, cx = X + L + cork * L * 0.2, dy = cork ? -Math.sin(Math.min(1, cork) * Math.PI * 0.8) * L * 0.24 : 0; if (cork < 1) { R(g, cx - 6, cy - ch - 1 + dy, L * 0.06 + 8, ch * 2 + 2, INK); R(g, cx - 5, cy - ch + dy, L * 0.06 + 6, ch * 2, '#c08a50'); R(g, cx - 5, cy - ch + dy, L * 0.06 + 6, 2, '#ecc088'); for (let i = 0; i < 6; i++) R(g, cx - 3 + hash(i, 3) % Math.max(1, Math.round(L * 0.06 + 2)), cy - ch + 3 + hash(i, 4) % Math.max(1, Math.round(ch * 2 - 5)) + dy, 2, 1, '#7a5028'); }
}

// ---------- Le voile sur la récompense ----------
// Un drap jeté sur l'objet (w × h, posé en y), qu'un fil enlève vers le haut (k de 0 à 1).
export function veil(g, x, y, w, h, k, t, hue) {
  if (k >= 1) return; const up = k * k * (h + 260), T = [dark(hue, 0.34), dark(hue, 0.5), dark(hue, 0.7), hue, lite(hue, 0.24)], sq = 1 - k * 0.55; for (let j = 0; j < h; j++) { const v = j / h, W = w / 2 * (v < 0.16 ? 0.12 + 0.74 * Math.sqrt(1 - (1 - v / 0.16) ** 2) : 0.86 + 0.14 * Math.sin((v - 0.16) / 0.84 * Math.PI / 2)) * mix(1, sq, 1 - v * 0.4) + Math.sin(j * 0.09 + t * 6) * k * 6, Y = Math.round(y - h + j - up); if (Y < -2 || Y > 360) continue; const cx = x + Math.sin(j * 0.03 + t * 5) * k * 14; R(g, cx - W - 1, Y, W * 2 + 2, 1, INK); for (let X = -W; X < W; X += 2) { const f = Math.sin(X / W * 9 + Math.sin(v * 3) * 1.4 + (k ? t * 5 : 0)) * v; R(g, cx + X, Y, 2, 1, T[Math.max(0, Math.min(4, Math.round(2.4 + f * 1.8 - X / W * 0.8)))]); } if (j > h - 7 && j < h - 3) R(g, cx - W, Y, W * 2, 1, '#e8b84a'); }
  R(g, x, 0, 1, Math.max(0, y - h - up), '#c8b890');
}
export const wrap = (v, c, a) => tint(v.img, `${v.key}w`, c, a);
