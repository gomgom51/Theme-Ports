// La baie du trident, la nuit (la cérémonie du 15 septembre) : la ville, la flotte de toutes les compagnies et ses projecteurs, le public sur
// ses barques, la scène flottante sous sa grande voile. Les trois films de la soirée s'y passent (tridentgala.js, tridentprize.js).
import { bank, burst as rocket, dark, grad, human, lantern, lite, sail, shine, starry, tint, vessel, wire } from './bigfilm.js';
import { captain } from './bigcast.js';
import { bay as bayer } from './pixelship.js';
import { star, water } from './tridentstage.js';
import { FW, FH, INK, back, in3, mix, smooth, clamp01, hash, R, sheet, keep, slab, closeUp, face, span, typed, widthOf, DEEP, HUE } from './tridentkit.js';
import { talker } from './talker.js';
import { captainImage } from './captains.js';
import { shownStyle } from './portraits.js';
import { happy } from './happyfaces.js';

export const NIGHT = ['#060816', '#0a1030', '#141a44', '#26265a', '#43345f'], DEEPSEA = ['#26284e', '#141a3a', '#0a0f26', '#060918'];

// ---------- La baie, la nuit ----------
export function town(g, t, hz) { // les collines de la ville, leurs fenêtres
  g.drawImage(keep(`town${hz}`, () => sheet(FW, 70, (q) => {
    for (let x = 0; x < FW; x++) { const d = Math.abs(x - 320) / 320, h = 5 + d * d * 34 + Math.sin(x * 0.021) * 6 * d + Math.sin(x * 0.07 + 2) * 2; R(q, x, 70 - h, 1, h, '#0d1130'); }
    for (let i = 0; i < 110; i++) { const x = hash(i, 5) % FW, d = Math.abs(x - 320) / 320; if (d < 0.18) continue; const b = 70 - (hash(i, 6) % 100) / 100 * (3 + d * d * 30), w = 5 + hash(i, 7) % 9, h = 5 + hash(i, 8) % (6 + Math.round(d * 12)); R(q, x, b - h, w, h, i % 2 ? '#12173a' : '#0a0e28'); for (let yy = b - h + 1; yy < b - 1; yy += 2) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (hash(xx * 3, yy) % 5 < 2) R(q, xx, yy, 1, 1, ['#ffd27a', '#ffb050', '#fff0c0'][hash(xx, yy) % 3]); }
  })), 0, hz - 70);
  for (let i = 0; i < 9; i++) if ((t * 0.7 + i * 0.37) % 1 < 0.6) R(g, 20 + (hash(i, 9) % 600), hz - 22 - hash(i, 10) % 16, 1, 1, '#ff7a5a');
}
export function bay(g, t, hz) { g.drawImage(grad(NIGHT, FW, hz, 1.2), 0, 0); starry(g, t, 150, FW, hz - 50); [[3, 280, 46, 40, 40, 1.4], [8, 320, 50, 380, 66, -1]].forEach(([s, w, h, x, y, v]) => g.drawImage(bank(s, w, h, ['#2c2c5e', '#1c2050', '#141840', '#0e1230']), Math.round((x + t * v + 900) % 960 - 200), y)); town(g, t, hz); }
export const SHIPS = [ // [modèle, longueur, étrave, ligne d'eau, vers la gauche, couleur] : de loin en près
  ['feeder', 92, 118, 214, 0, '#2f6a4a'], ['vraquier_handy', 100, 246, 215, 0, '#8a3a2a'], ['polyvalent', 96, 398, 215, 1, '#2a5a8a'], ['frigorifique', 96, 520, 214, 1, '#c8c0b0'],
  ['pc_panamax', 190, 196, 234, 0, '#a03028'], ['vraquier_panamax', 190, 446, 234, 1, '#2a4a7a'], ['colis_lourds', 250, 112, 268, 0, '#c07a28'], ['methanier', 260, 530, 268, 1, '#b83a4a'],
];
export const boat = (i) => { const [type, len, , , , color] = SHIPS[i]; return keep(`gala${i}`, () => vessel({ color }, 0, len, { name: false, fit: false, wear: 0.05, ship: { type, art: type, name: '', wear: 0.05, dmg: 0, laden: i % 3 > 0, seed: `gala${i}` } })); };
export const lampAt = (i, dx = 0) => { const [, , bx, wl, flip] = SHIPS[i], v = boat(i), x = v.bridge ? v.bridge.x : -v.len * 0.8, y = v.bridge ? v.bridge.y : v.top; return [bx + dx + (flip ? -x : x), wl + y - 3]; };
// lit : 0 à 1, les fenêtres et les guirlandes du navire i.
export function ship(g, t, i, lit, dx = 0) {
  const [, , bx, wl, flip] = SHIPS[i], v = boat(i), bob = Math.round(Math.sin(t * 0.9 + i * 2) * (i > 5 ? 1.4 : 0.7)), far = i < 4; const X = bx + dx, d = flip ? -1 : 1;
  sail(g, v, X, wl + bob, { flip: !!flip, img: tint(v.img, v.key, far ? '#141a44' : '#20265a', far ? 0.9 : 0.84, 'multiply') });
  if (lit > 0) { g.save(); g.globalAlpha = lit * (far ? 0.5 : 0.62); sail(g, v, X, wl + bob, { flip: !!flip, img: tint(v.img, v.key, '#7a78a8', 0.8, 'multiply') }); g.restore(); }
  if (v.bridge) for (let k = 0; k < (far ? 3 : 9); k++) { const y = wl + bob + v.bridge.y + 4 + (k % 3) * (far ? 3 : 6), x = X + d * (v.bridge.x1 + 3 + Math.floor(k / 3) * ((v.bridge.x2 - v.bridge.x1) / 3)); if (hash(k, i) % 4) R(g, x, y, far ? 1 : 2, far ? 1 : 2, '#ffd27a'); }
  if (lit > 0.02) { // la guirlande d'ampoules, de l'étrave à la passerelle
    const a = [X, wl + bob + v.deck(1) - 3], m = [X - d * v.len * 0.3, wl + bob + v.top - (far ? 2 : 8)], b = v.bridge ? [X + d * v.bridge.x, wl + bob + v.bridge.y - 4] : [X - d * v.len, wl + bob + v.deck(0) - 3], n = Math.round(v.len / (far ? 7 : 9));
    for (let k = 0; k <= n * lit; k++) { const q = k / n, [p, r, u] = q < 0.4 ? [a, m, q / 0.4] : [m, b, (q - 0.4) / 0.6], x = mix(p[0], r[0], u), y = mix(p[1], r[1], u) + Math.sin(u * Math.PI) * (far ? 2 : 5), c = ['#ffe9a0', '#ff9a6a', '#8fd4ff', '#ffe9a0'][k % 4]; R(g, x, y, far ? 1 : 2, far ? 1 : 2, c); if (!far && k % 2) shine(g, x + 1, y + 1, 8, 8, c, 0.5); }
  }
}
// Un projecteur, de (x, y) vers (tx, ty) : trois cônes l'un dans l'autre.
export function beam(g, x, y, tx, ty, w, k, c = '#dfe8ff') {
  if (k <= 0) return; const d = Math.hypot(tx - x, ty - y) || 1, nx = -(ty - y) / d, ny = (tx - x) / d, L = g.createLinearGradient(x, y, tx, ty), [r, v, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  L.addColorStop(0, `rgba(${r},${v},${b},1)`); L.addColorStop(0.5, `rgba(${r},${v},${b},0.55)`); L.addColorStop(1, `rgba(${r},${v},${b},0)`); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = L;
  for (const [q, a] of [[1, 0.13], [0.66, 0.13], [0.34, 0.16]]) { g.globalAlpha = a * k; g.beginPath(); g.moveTo(x - nx * 2, y - ny * 2); g.lineTo(tx - nx * w * q, ty - ny * w * q); g.lineTo(tx + nx * w * q, ty + ny * w * q); g.lineTo(x + nx * 2, y + ny * 2); g.fill(); } g.restore();
  shine(g, x, y, 13, 13, '#ffffff', 0.9 * k); R(g, x - 1, y - 1, 3, 3, '#ffffff');
}
// Le public sur les barques : des ombres, une lanterne à la main.
export function crowd(g, t, y, joy = 0, hue = '#ffd98a', n = 13) {
  for (let i = 0; i < n; i++) { const x = 14 + i * (FW / n) + (hash(i, 41) % 20) - 10, hop = joy ? Math.abs(Math.sin(t * 6 + i * 1.7)) * 5 * joy : 0, a = joy ? 2.3 + Math.sin(t * 6 + i) * 0.35 : 1.5 + Math.sin(t * 1.2 + i) * 0.12; human(g, x, y + (hash(i, 42) % 14) - hop, { s: 3, k: i, flat: '#080a18', rimC: joy ? hue : '#3a4478', side: x < 320 ? 1 : -1, hat: ['cap', 'bare', 'beanie', 'officer', 'cap', 'bare'][hash(i, 43) % 6], back: true, arms: i % 2 ? [joy ? a : 0.2, a] : [a, joy ? a : 0.2], hold: i % 2 ? [null, i % 4 === 1 ? lantern(hue) : null] : [i % 4 === 0 ? lantern(hue) : null, null] }); }
}
// ---------- La scène flottante ----------
export const disc = (c, r, h) => keep(`disc${c}|${r}|${h}`, () => sheet(r * 2, h, (g) => { for (let y = 0; y < h; y++) { const v = (y - h / 2 + 0.5) / (h / 2), w = Math.sqrt(Math.max(0, 1 - v * v)) * r; R(g, r - w, y, w * 2, 1, c); } }));
// La grande voile derrière le trident : des laizes cousues, des bandes de ris, une rose des vents.
export const canvasOf = (hue, w, h) => keep(`voile${hue}|${w}|${h}`, () => sheet(w, h, (g) => {
  const T = [dark(hue, 0.3), dark(hue, 0.42), dark(hue, 0.55), dark(hue, 0.7), dark(hue, 0.86), hue, lite(hue, 0.16)], cx = w / 2, cy = h * 0.46;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x / w * 2 - 1), v = y / h, p = (x % 52) / 52; let q = 4.4 - u * u * 2.6 - (v - 0.5) ** 2 * 3 + Math.sin(p * Math.PI) * 0.8 - 0.5; if (x % 52 < 2) q -= 1.5; if (y % 62 === 40 || y % 62 === 41) q -= 1.1; if (y % 62 === 45 && x % 13 < 4) q += 1.8;
    const dx = x - cx, dy = (y - cy), r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), k = (Math.abs(((a / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) * 2), kk = (Math.abs(((a / (Math.PI / 2)) % 1 + 1) % 1 - 0.5) * 2); if (r < 26 + 62 * kk ** 5 || r < 20 + 44 * k ** 6 || (r > 74 && r < 78)) q += 1.5;
    q = Math.max(0, Math.min(6, Math.floor(q + bayer(x, y) - 0.5))); g.fillStyle = T[q]; g.fillRect(x, y, 1, 1);
  }
}));
export function rig(g, t, k, hue, y0 = 24, foot = 250) { // deux mâts, une vergue, la voile qui tombe
  const w = 372, x0 = 134, h = 208, hh = Math.round(h * Math.min(1, k * 1.02)); for (const x of [x0 - 14, x0 + w + 8]) { for (let j = 0; j < 6; j++) R(g, x + j, y0 - 18, 1, foot - y0 + 18, ['#3a2214', '#6a4226', '#8a5a34', '#7a4c2a', '#54331c', '#2a170c'][j]); R(g, x - 2, y0 - 22, 10, 5, '#e8b84a'); for (let y = y0 + 20; y < foot; y += 46) R(g, x - 1, y, 8, 3, '#d8a040'); }
  if (hh > 2) { const im = canvasOf(hue, w, h), n = 24; for (let i = 0; i < n; i++) { const X = Math.round(i * w / n), W = Math.round((i + 1) * w / n) - X, u = (i + 0.5) / n, sag = Math.round(Math.sin(u * Math.PI) * 12 * clamp01(k) + Math.sin(t * 1.6 + i * 0.5) * 2.4); g.drawImage(im, X, h - hh, W, hh, x0 + X, y0 + 6, W, hh + sag); R(g, x0 + X, y0 + 6 + hh + sag, W, 2, '#f0dca0'); } }
  R(g, x0 - 34, y0, w + 68, 7, '#54331c'); R(g, x0 - 34, y0, w + 68, 2, '#a87242'); for (let x = x0 - 6; x < x0 + w + 8; x += 26) R(g, x, y0 - 1, 3, 9, '#e6d6b0');
  for (const [a, b] of [[x0 - 11, 20], [x0 + w + 11, 620]]) { wire(g, a, y0 - 14, b, foot + 6, '#2a2440'); for (let i = 1; i < 14; i++) { const q = i / 14, X = mix(a, b, q), Y = mix(y0 - 14, foot + 6, q), c = ['#ffe9a0', lite(hue, 0.5)][i % 2]; R(g, X - 1, Y, 3, 3, c); if ((i + Math.floor(t * 4)) % 3) shine(g, X, Y + 1, 10, 10, c, 0.55); } }
}
export function float(g, t, hue, Y = 276, r = 232) { // le radeau rond : planches, tapis, ampoules, l'eau au bord
  g.drawImage(disc('#04060f', r + 14, 62), 320 - r - 14, Y - 18); R(g, 320 - r, Y, r * 2, 14, '#2a170c'); for (let x = -r + 2; x < r; x += 13) R(g, 320 + x, Y + Math.sqrt(1 - (x / r) ** 2) * 24, 1, 14, '#120a06'); g.drawImage(disc('#3a2214', r, 50), 320 - r, Y - 12); g.drawImage(disc('#e8b84a', r, 48), 320 - r, Y - 24); g.drawImage(disc('#6a4226', r - 3, 45), 320 - r + 3, Y - 23);
  for (let i = -8; i <= 8; i++) { const x = i * 26, h = Math.sqrt(Math.max(0, 1 - (x / (r - 3)) ** 2)) * 22; R(g, 320 + x, Y - h, 1, h * 2, '#4a2c18'); } g.drawImage(disc(dark(hue, 0.55), 128, 30), 192, Y - 15); g.drawImage(disc(dark(hue, 0.8), 122, 27), 198, Y - 14); g.drawImage(disc(dark(hue, 0.7), 108, 22), 212, Y - 11);
  for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI, x = 320 - Math.cos(a) * (r - 1), y = Y + Math.sin(a) * 23, on = (i + Math.floor(t * 5)) % 3; R(g, x - 1, y - 1, 3, 3, on ? '#ffe9a0' : '#c8861c'); if (on) shine(g, x, y, 9, 9, '#ffd070', 0.6); }
}
export function jet(g, t, x, y, h, lean, hue, seed) { // un jet d'eau éclairé par-dessous
  if (h < 4) return; const C = ['#ffffff', lite(hue, 0.6), lite(hue, 0.35), '#dcecff'], n = Math.round(50 + h * 0.5); shine(g, x, y - h * 0.4, 16 + h * 0.12, h * 0.75, hue, 0.55); shine(g, x, y, 34, 12, lite(hue, 0.5), 0.8);
  for (let i = 0; i < n; i++) { const q = (t * 1.25 + i / n + (hash(i, seed) % 50) / 900) % 1, w = (hash(i, seed + 1) % 100) / 50 - 1, u = 4 * q * (1 - q), X = x + lean * q * h * 0.5 + w * (1.5 + q * q * h * 0.13), Y = y - u * h * (0.86 + (hash(i, seed + 2) % 14) / 100); R(g, X, Y, q < 0.5 ? 2 : 1 + i % 2, q < 0.5 ? 4 : 2, C[hash(i, seed + 3) % 4]); }
}
export const paper = (g, t, cols, n = 90, k = 1) => { for (let i = 0; i < n * k; i++) { const x = (hash(i, 61) % FW) + Math.sin(t * 1.8 + i) * 12, y = ((hash(i, 62) % FH) + t * (30 + hash(i, 63) % 40)) % FH, f = Math.floor(t * 6 + i) % 3; R(g, x, y, f ? 4 : 2, f === 2 ? 1 : 3, cols[i % cols.length]); } };

// Le décor de la scène vue de près.
export function near(g, t, k, hue, jets) {
  const hz = 226; bay(g, t, hz); water(g, t, hz, FH, DEEPSEA, ['#4a4e86', '#2c3266', lite(hue, 0.1)], 120);
  g.save(); for (let i = 0; i < 4; i++) { const s = [-1, -1, 1, 1][i]; g.save(); g.translate(s * 30, 14); ship(g, t, i, 1); g.restore(); } g.restore();
  for (const [x, a] of [[34, 0.5], [92, -0.4], [548, 0.4], [606, -0.5]]) beam(g, x, 214, x + Math.sin(t * 0.9 + x) * 150, -60, 34, 0.75, lite(hue, 0.45)); rig(g, t, k, hue);
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, d = 178 + (i >> 1) * 48; jet(g, t + i * 0.3, 320 + s * d, 274 + (i >> 1) * 4, jets * (150 - (i >> 1) * 30) * (0.86 + 0.14 * Math.sin(t * 3 + i)), -s * 0.5, hue, i * 11); }
}
// Le visage de l'hôte dans son cadre, au bout de la plaque.
export function badge(g, id, x, y, t, st = null) { x = Math.round(x); y = Math.round(y); R(g, x - 5, y - 5, 90, 90, INK); R(g, x - 4, y - 4, 88, 88, '#e8b84a'); R(g, x - 4, y - 4, 88, 1, '#fff0b8'); R(g, x - 2, y - 2, 84, 84, '#4a2a14'); if (typeof id === 'object') g.drawImage(mine(id), x, y); else closeUp(g, id, st || { mouth: 'rest', blink: t % 3.1 < 0.12 ? 'closed' : undefined }, x, y); }
// Le joueur : son capitaine à lui (humeur, couleur, emblème), sans le cadre de bois.
const mine = ({ mood, color, logo }) => keep(`mine|${shownStyle()}|${mood}|${color}|${logo}`, () => sheet(80, 80, (g) => { const im = captainImage(mood, color || '#c03a2a', logo || 'ancre'), e = (im.width - 80) / 2; g.putImageData(im, -e, -e); }));

// ---------- Le gagnant ----------
// winner : { id, name, color, logo } ; sans id, c'est le joueur et son capitaine. Les quatre dirigeants rivaux ont leur silhouette (ui/portraits.js).
const LEADERS = {
  lucia: { k: 4, coat: '#2c2636', legs: '#c98a5e', skirt: true, hat: 'bare', hair: '#8a4426', skin: '#d89a6c' },
  hector: { k: 0, coat: '#2f62a8', legs: '#22283a', hat: 'bare', hair: '#16161e', skin: '#f0c8a0' },
  akinyi: { k: 3, coat: '#a89a68', legs: '#6a5c3a', hat: 'beanie', hatC: '#e07a28', skin: '#7a4a30' },
  zafir: { k: 4, coat: '#f2eee2', legs: '#f2eee2', skirt: true, hat: 'bare', hair: '#f8f6ee', skin: '#c68a5e', beard: '#241814' },
};
export function champion(g, winner, x, y, s, p = {}) {
  const id = winner?.id; if (!id) { captain(g, x, y, s, p); if (p.back) R(g, Math.round(x), Math.round(y) - 25 * s, s, s, '#f0ece0'); return; } // de dos, la casquette n'a pas d'écusson
  const L = LEADERS[id], P = (a, b, w, h, c) => R(g, Math.round(x) + a * s, Math.round(y) + b * s, w * s, h * s, c); human(g, x, y, { s, ...(L || { k: 1, coat: winner.color || '#3b4b63', hat: 'officer' }), ...p });
  if (p.back) { // de dos : les cheveux, l'étoffe, pas de visage
    if (id === 'lucia') { P(-3.6, -25, 8.4, 9.6, L.hair); P(-4.4, -23, 10, 8, L.hair); for (const a of [-3, -0.6, 2.2]) P(a, -24, 0.7, 8, '#a85a34'); } if (id === 'hector') P(-2.4, -24.8, 6, 5, L.hair); if (id === 'akinyi') { P(-2, -23, 5, 4.6, '#1a1210'); P(-3, -26, 7, 1, '#b8541c'); P(-2, -26.6, 5, 0.8, '#f0a040'); }
    if (id === 'zafir') { P(-3, -25, 7, 2, '#f8f6ee'); P(-4, -23.4, 9.2, 11, '#f8f6ee'); P(-1, -22, 0.7, 9, '#dcd8c8'); P(2.4, -22, 0.7, 9, '#dcd8c8'); P(-3.4, -23.6, 8, 0.9, '#16161c'); } return;
  }
  if (id === 'lucia') { P(-3, -25, 7, 2, L.hair); P(-4, -24, 1.4, 9, L.hair); P(3.6, -24, 1.4, 9, L.hair); P(-5, -21, 1, 5, '#6a3018'); P(5, -21, 1, 5, '#6a3018'); P(-2, -17, 5, 2, L.skin); P(-3, -17, 0.8, 2, '#2c2636'); P(3, -17, 0.8, 2, '#2c2636'); P(-0.4, -18.9, 1.8, 0.7, '#b8282c'); }
  if (id === 'hector') { P(-2, -21.6, 2, 0.5, '#14141c'); P(0.8, -21.6, 2, 0.5, '#14141c'); P(-2, -20, 2, 0.4, '#14141c'); P(0.8, -20, 2, 0.4, '#14141c'); P(-1, -24.6, 5, 1, L.hair); }
  if (id === 'akinyi') { P(-3, -26, 7, 1, '#b8541c'); P(-2, -26.6, 5, 0.8, '#f0a040'); }
  if (id === 'zafir') { P(-3, -25, 7, 2, '#f8f6ee'); P(-4, -23, 1.6, 9, '#f8f6ee'); P(3.6, -23, 1.6, 9, '#e0dccc'); P(-3, -23.4, 7, 0.9, '#16161c'); P(-0.4, -17, 0.8, 11, '#d8a840'); }
}
export const faceOf = (winner) => (LEADERS[winner?.id] ? winner.id : winner || {}); // le portrait du gagnant : son nom, ou la fiche du joueur (humeur, couleur, emblème : ui/captains.js)
export const you = (winner) => !winner?.id;

// Les feux d'artifice, peu nombreux : chacun part avec son coup de lancement, 0,66 s avant son explosion (at, en secondes), et s'ouvre un rien avant qu'on
// l'entende. places : [x, y, teinte] où il éclate (teinte 1 et 3 se lisent aussi devant la toile de la scène) ; from : la hauteur d'où il monte (l'horizon, la scène), pour que sa traînée se voie.
const RISE = 0.66;
export const fireworks = (g, t, at, places, hue, { r = 60, from = 226 } = {}) => at.forEach((s, i) => {
  const u = t - s + RISE, [x, y, tint = i % 3] = places[i % places.length]; if (u < 0) return; if (u >= 0.6) { rocket(g, u, x, y, r, [[lite(hue, 0.4), hue, '#fff'], ['#ffe9a0', '#ffb050', '#fff'], ['#8fe4ff', '#4a8ed8', '#fff'], ['#ffffff', '#ffd6e8', '#ff9ac0']][tint], i); return; }
  const Y = (q) => mix(from, y, 1 - (1 - clamp01(q)) ** 1.6), k = u / 0.6, top = Y(k); if (k < 0.35) shine(g, x, from, 34, 20, '#ffd890', 1 - k / 0.35); // le départ, la traînée, la tête
  for (let j = 0; j < 44; j++) { const q = k - j * 0.014; if (q < 0) break; const yy = Y(q); g.globalAlpha = (1 - j / 44) ** 0.9; R(g, x + Math.round(Math.sin(j * 1.7 + t * 30) * j * 0.06), yy, j < 12 ? 3 : 1 + (j + i) % 3, 4, j < 6 ? '#ffffff' : j < 18 ? '#ffe9a0' : j < 32 ? '#ffb050' : '#d8602a'); if (j % 6 === 2) shine(g, x + 1, yy, 9, 12, '#ffb050', 0.5 * (1 - j / 44)); }
  g.globalAlpha = 1; shine(g, x + 1, top, 22, 22, '#ffe9b0', 1); R(g, x - 1, top - 2, 5, 5, '#ffffff');
});
export const SKY = [[72, 72], [570, 60], [96, 44], [548, 94], [62, 106]]; // de part et d'autre de la scène flottante

// ---------- L'hôte parle ----------
// Son portrait en biais, sa phrase à droite ; emblem(g, x, y, t) peint au-dessus des mots.
let T = null, key = null;
export const SPEECH = 1.96; // jusqu'à l'accord où la scène du prix commence
export function speech(g, t, id, lines, say, emblem) {
  const k = `${id}|${lines.join(' ')}`; if (key !== k) { T = talker(id, lines.join(' '), { lead: 1, tail: 9 }); key = k; } const c = lite(HUE[id], 0.1); bay(g, t + 20, 208); water(g, t, 208, FH, DEEPSEA, ['#4a4e86', '#2c3266', dark(c, 0.62)], 120); for (let i = 0; i < 6; i++) ship(g, t, i, 0.6); g.globalAlpha = 0.45; R(g, 0, 0, FW, FH, '#0a0620'); g.globalAlpha = 1;
  const come = back(span(t, 0, 0.26)), go = in3(span(t, SPEECH - 0.2, SPEECH)), P = 330; slab(g, 4 - (1 - come) * 440 - go * 460 + t * 3, 15, P + 60, P, 60, (q) => { R(q, 0, 0, P + 60, P, DEEP[id]); T.draw(q, t - 0.35, 35, 5, 2); });
  if (t < 0.18) { g.globalAlpha = 1 - t / 0.18; R(g, 0, 0, FW, FH, '#fff8e8'); g.globalAlpha = 1; }
  const n = T.text(t - 0.35).length, a = lines[0].length, size = Math.min(40, 40 * 210 / Math.max(...lines.map((s) => widthOf(s, 40)))), cx = 512 + go * 300; if (t > 0.3) emblem(g, cx, 96, t);
  typed(say, lines[0], Math.min(n, a), cx, 214, { size }); if (lines[1]) typed(say, lines[1], Math.max(0, n - a - 1), cx, 214 + size * 1.12, { size });
}

// ---------- L'hôte fait la fête ----------
// Son portrait en fête (ui/happyfaces.js), entier et en grand, sur un écran d'ampoules qui descend au-dessus de l'eau ; tant qu'il n'est pas chargé, son portrait
// de tous les jours.
export const SCREEN = 344; // le côté de l'écran, cadre compris
const casing = () => keep('ecran', () => sheet(SCREEN, SCREEN, (g, n) => { [INK, '#5a3814', '#c8861c', '#e8b84a', '#e8b84a', '#c8861c', '#c8861c', '#8a5a18', '#5a3814', '#2a170c', INK, INK].forEach((c, i) => R(g, i, i, n - i * 2, n - i * 2, c)); R(g, 2, 2, n - 4, 1, '#fff0b8'); }));
// t = 0 : l'écran, éteint, commence à descendre, ses ampoules s'allument une à une sur le roulement de tambour ; à la seconde `lit`, tout s'allume.
export function screen(g, t, id, x, lit, hue = HUE[id]) {
  if (t <= 0) return; const joy = t - lit, on = joy >= 0, y = Math.round(mix(-SCREEN - 12, 8, smooth(span(t, 0, lit * 0.86)))), n = SCREEN, m = 26, step = (n - 12) / m;
  shine(g, x + n / 2, y + n / 2, 270, 230, lite(hue, 0.2), on ? 0.7 + 0.3 * (1 - span(joy, 0, 0.6)) : 0.15); for (const q of [40, n - 44]) R(g, x + q, -4, 3, y + 6, '#8a6a3a');
  g.drawImage(casing(), x, y); const im = happy(id, Math.max(0, joy)) || face(id, { mouth: 'rest', blink: t % 3.1 < 0.12 ? 'closed' : undefined }); g.imageSmoothingEnabled = false; g.drawImage(im, x + 12, y + 12, 320, 320);
  const veiled = on ? 1 - span(joy, 0, 0.3) : 0.86; if (veiled > 0) { g.globalAlpha = veiled; R(g, x + 12, y + 12, 320, 320, on ? '#fff8e8' : '#070818'); g.globalAlpha = 1; }
  for (let i = 0; i < m; i++) [[6 + i * step, 5], [n - 6, 6 + i * step], [n - 6 - i * step, n - 6], [5, n - 6 - i * step]].forEach(([a, b], s) => { const X = Math.round(x + a), Y = Math.round(y + b), bright = on ? (i + Math.floor(t * 8)) % 3 : (s * m + i) / (4 * m) < span(t, 0.15, lit); R(g, X - 1, Y - 1, 4, 4, bright ? '#fff0a8' : on ? '#a86a18' : '#4a3018'); if (bright) { R(g, X, Y, 2, 2, '#ffffff'); if (i % 2) shine(g, X + 1, Y + 1, 10, 10, '#ffd070', 0.5); } });
  if (on && joy < 0.8) for (const [a, b] of [[0, 0], [n, 0], [0, n], [n, n]]) star(g, x + a, y + b, Math.sin(span(joy, 0, 0.8) * Math.PI) * 46);
}
