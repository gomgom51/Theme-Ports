// Le théâtre du trident : la mer du soir au fond, les rideaux qui s'écartent, les pavillons, l'estrade, les projecteurs. Tout arrive l'un
// après l'autre (dress, en secondes) : le trident d'abord, puis ce qui en fait un prix.
import { bank, dark, grad, path, shine, starry, orb } from './bigfilm.js';
import { FW, FH, R, hash, keep, sheet, back, out3, span, smooth, mix } from './tridentkit.js';

const SIG = ['#2c6fbb', '#f2cf4a', '#f4f4f4', '#d0392b', '#2c6fbb', '#f4f4f4', '#f2cf4a', '#1f2a44'];
const HZ = 206;
// Une eau calme sur toute la largeur : un dégradé tramé, des rides claires qui glissent.
export function water(g, t, y0, y1, cols, ripple, n = 130) {
  g.drawImage(grad(cols, FW, y1 - y0), 0, y0);
  for (let i = 0; i < n; i++) { const k = ((hash(i, 21) % 1000) / 1000) ** 1.4, w = 3 + (hash(i, 23) % 9) * (0.6 + k * 2), x = ((hash(i, 22) % (FW + 80)) + t * (3 + k * 9) * (i % 2 ? 1 : -0.6) + 9e3) % (FW + 80) - 40; R(g, x, y0 + 1 + k * (y1 - y0 - 2), w, 1, ripple[i % ripple.length]); }
}
export function evening(g, t) {
  g.drawImage(grad(['#160f33', '#2a1848', '#54295a', '#9c3e5c', '#db6a43', '#f7ae4d', '#fee597'], FW, HZ, 1.15), 0, 0); starry(g, t, 80, FW, 90);
  [[1, 300, 60, 20, 126, 1.6], [4, 260, 50, 360, 108, -1.2], [7, 200, 40, 210, 150, 2]].forEach(([s, w, h, x, y, v]) => g.drawImage(bank(s, w, h, ['#ffd08a', '#c8607a', '#7a3a6a', '#4a2458'], { below: true }), Math.round((x + t * v + 900) % 900 - 130), y));
  orb(g, 320, HZ - 2, 34, '#fff0c0', '#ffd98a'); shine(g, 320, HZ - 8, 190, 100, '#ffb050', 0.55);
  water(g, t, HZ, FH, ['#c8604a', '#7a3a5c', '#3a2148', '#1a1230'], ['#ffd890', '#f0965a', '#a04a66'], 130); path(g, t, 320, HZ + 1, FH, 26, 120, ['#fff5cf', '#ffd98a', '#f7ae4d'], 0.62, 3);
}
// Un pan de rideau : k = 0 fermé (jusqu'au milieu), 1 ouvert ; velours plissé, frange d'or.
function drape(g, t, side, k, hue) {
  const w = Math.round(mix(330, 172, k)), c = hue || '#a01c28'; const fold = keep(`fold${c}`, () => { const T = [dark(c, 0.26), dark(c, 0.42), dark(c, 0.62), dark(c, 0.84), c, dark('#ffffff', 0.1) && c]; return T; });
  for (let x = 0; x < w; x++) {
    const u = x / w, X = side > 0 ? FW - 1 - x : x, q = Math.sin(u * 34 * mix(0.62, 1, k) + Math.sin(u * 9) * 1.2 + t * 0.7 * u) * 0.5 + 0.5, hem = 306 + Math.sin(u * 34 + 1) * 3 + Math.sin(t * 1.3 + u * 6) * 2 * u, cut = u > 0.72 ? ((u - 0.72) / 0.28) ** 2 * 60 * k : 0, tone = Math.max(0, Math.min(4, Math.floor(q * 4.6)));
    R(g, X, 0, 1, hem - cut, fold[tone]); R(g, X, hem - cut - 7, 1, 2, '#e8b84a'); R(g, X, hem - cut - 4, 1, 4 + (x % 3 ? 2 : 0), x % 2 ? '#c8922c' : '#8a5c18');
  }
}
export function garland(g, t, k) { // le grand pavois, accroché d'un bord à l'autre
  for (const [x0, x1, y0, sag, off] of [[0, 214, 4, 36, 0], [214, 426, 4, 22, 3], [426, 640, 4, 36, 5]]) {
    const n = Math.round((x1 - x0) / 21);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, a = back(span(k, u * 0.35, u * 0.35 + 0.5)); if (a <= 0) continue;
      const x = x0 + (x1 - x0) * u, y = y0 + Math.sin(u * Math.PI) * sag - (1 - a) * 70, f = Math.sin(t * 4 + i * 0.9) * 2, c = SIG[(i + off) % 8], c2 = SIG[(i + off + 3) % 8];
      R(g, x - 11, y, 22, 2, '#2a1a12'); for (let j = 0; j < 20; j++) { const w = 17 - j * 0.8; R(g, x - w / 2 + f * (j / 20), y + 2 + j, w, 1, j < 1 ? dark(c, 0.7) : i % 3 === 1 && j > 5 && j < 12 ? c2 : c); if (w > 5) R(g, x + w / 2 - 3 + f * (j / 20), y + 2 + j, 3, 1, dark(i % 3 === 1 && j > 5 && j < 12 ? c2 : c, 0.75)); }
    }
    R(g, x1 - 4, 0, 8, 10, '#e8b84a'); R(g, x1 - 3, 2, 2, 5, '#fff0b8');
  }
}
// L'estrade ronde : bois, tapis, lisière d'or, ampoules.
const round = (c, r, h) => keep(`round${c}|${r}|${h}`, () => sheet(r * 2, h, (g) => { for (let y = 0; y < h; y++) { const v = (y - h / 2 + 0.5) / (h / 2), w = Math.sqrt(Math.max(0, 1 - v * v)) * r; R(g, r - w, y, w * 2, 1, c); } }));
export function dais(g, t, up, y = 296, hue = '#8a1c2c') {
  const Y = Math.round(y + (1 - up) * 90), r = 176; R(g, 320 - r, Y, r * 2, 80, '#2a150c'); for (let x = -r; x < r; x += 11) R(g, 320 + x, Y, 1, 80, '#5a3018'); g.drawImage(round('#120b1e', r + 2, 48), 320 - r - 2, Y - 24); g.drawImage(round('#e8b84a', r, 44), 320 - r, Y - 22); g.drawImage(round('#5a3018', r - 3, 41), 320 - r + 3, Y - 21); g.drawImage(round(dark(hue, 0.7), 138, 32), 182, Y - 17); g.drawImage(round(hue, 132, 28), 188, Y - 15);
  for (let i = 0; i < 25; i++) { const a = i / 24 * Math.PI, x = 320 - Math.cos(a) * (r - 1), yy = Y + Math.sin(a) * 21, on = (i + Math.floor(t * 5)) % 3; R(g, x - 1, yy - 1, 3, 3, on ? '#ffe9a0' : '#c8861c'); if (on) shine(g, x, yy, 8, 8, '#ffd070', 0.6); }
}
export function theatre(g, t, { hue = null, dress = 99 } = {}) {
  evening(g, t); dais(g, t, out3(span(dress, 0.1, 0.5)), 296, hue ? dark(hue, 0.62) : '#8a1c2c');
  const k = smooth(span(dress, 0.45, 1.25)); if (dress > 0.45) { const slide = 1 - out3(span(dress, 0.45, 0.95)); g.save(); g.translate(-Math.round(slide * 340), 0); drape(g, t, -1, k, hue && dark(hue, 0.7)); g.restore(); g.save(); g.translate(Math.round(slide * 340), 0); drape(g, t, 1, k, hue && dark(hue, 0.7)); g.restore(); }
  garland(g, t, span(dress, 0.9, 1.9));
}
export function spots(g, t, x, y, k, c = '#ffe9b0') {
  if (k <= 0) return; g.save(); g.globalCompositeOperation = 'lighter';
  for (const [sx, s] of [[96, 1], [544, -1], [230, 1], [410, -1]]) { const tx = x + Math.sin(t * 0.9 + sx) * 26, w = sx === 96 || sx === 544 ? 62 : 40; for (const [q, a] of [[1, 0.09], [0.62, 0.1]]) { g.globalAlpha = a * k; g.fillStyle = c; g.beginPath(); g.moveTo(sx - 3, -6); g.lineTo(tx - w * q, y + 70); g.lineTo(tx + w * q, y + 70); g.lineTo(sx + 3, -6); g.fill(); } void s; }
  g.restore(); shine(g, x, y + 74, 120, 22, c, 0.42 * k);
}
export function sparkle(g, t, x, y, rx, ry, n) { // des éclats en croix sur le métal
  for (let i = 0; i < n; i++) { const p = t * 0.9 + i / n, u = p % 1, m = Math.floor(p), a = (hash(i + m * 13, 81) % 628) / 100, q = Math.sqrt((hash(i + m * 7, 82) % 100) / 100), X = Math.round(x + Math.cos(a) * rx * q), Y = Math.round(y + Math.sin(a) * ry * q), s = Math.round(Math.sin(u * Math.PI) * 5); if (s < 1) continue; R(g, X - s, Y, s * 2 + 1, 1, '#fff'); R(g, X, Y - s, 1, s * 2 + 1, '#fff'); if (s > 2) R(g, X - 1, Y - 1, 3, 3, '#fffbe0'); }
}
// Une grande étoile de lumière sur une pointe.
export function star(g, x, y, s) {
  if (s < 2) return; x = Math.round(x); y = Math.round(y); shine(g, x, y, s * 1.5, s * 1.5, '#fff0b0', 0.8);
  for (let i = 0; i <= s; i++) { const w = Math.max(0, Math.round((1 - i / s) ** 2 * s * 0.16)), d = Math.round(i * 0.42); R(g, x - w, y - i, w * 2 + 1, 1, '#fff'); R(g, x - w, y + i, w * 2 + 1, 1, '#fff'); R(g, x - i, y - w, 1, w * 2 + 1, '#fff'); R(g, x + i, y - w, 1, w * 2 + 1, '#fff'); if (i < s * 0.8) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) R(g, x + a * d, y + b * d, 1, 1, '#fff6cc'); }
}
// La plaque des titres : un cartouche sombre, un filet d'or.
export function plate(g, x, y, w, h, gold = '#e8b84a') {
  x = Math.round(x); y = Math.round(y); R(g, x - 3, y - 3, w + 6, h + 6, '#120b1e'); R(g, x - 2, y - 2, w + 4, h + 4, gold); R(g, x - 2, y - 2, w + 4, 1, '#fff0b8'); R(g, x + 1, y + 1, w - 2, h - 2, '#1b1030'); for (const X of [x + 6, x + w - 9]) R(g, X, y + (h >> 1) - 1, 3, 3, gold);
}
