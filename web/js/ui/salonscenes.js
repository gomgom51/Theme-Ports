// Les deux grands tableaux qui ouvrent la cérémonie du salon naval (ui/salonopening.js), au grain des grands films
// (ui/bigfilm.js), choix du propriétaire 2026-12-23 : « the unveiling should be kept when salon naval happens in western
// ports. harbour at dawn on eastern ports. »
//  - paintHall : la nef d'exposition ; deux machinistes tirent le drap du navire de l'année ; celui de l'an dernier à
//    gauche, celui de l'an prochain encore couvert à droite, les pavillons des compagnies à la charpente.
//  - paintHarbour : l'aube du jour de l'an dans le port hôte (sa vraie côte, ui/harbourlooks.js) ; le navire de l'année
//    entre au port derrière son remorqueur, sous le grand pavois.
// Dans la foule, la casquette blanche est le joueur (le vieux capitaine des films).
import { R, hash, clamp01 } from './pixel.js';
import { bank, dark, foam, grad, hanging, human, keep, lampPost, mirror, sail, sheet, shine, SKINS, smooth, span, starry, tint, vessel, wire } from './bigfilm.js';
import { digits } from './bigsmall.js';
import { Duo } from './livingstage.js';
import { floodlit, paintShore } from './harbourlooks.js';
import { flagSVG } from './flags.js';
import { captain } from './bigcaptain.js';

const NAVY = '#2b4d6e';
const SIG = ['#2c6fbb', '#f2cf4a', '#f4f4f4', '#2c6fbb', '#d0392b', '#f4f4f4', '#f2cf4a', '#1a1a1a'];

// Le navire qui montre le progrès de chaque année : son modèle, son dessin cette année-là (futureships.js : n profilé,
// s à voiles, e électrique), sa longueur (part de la place).
const STAR = {
  2027: ['pc_panamax', '', 0.78], 2028: ['pc_panamax', 'n', 1], 2029: ['frigorifique', 'n', 0.94], 2030: ['petrolier_mr', 'n', 0.96],
  2031: ['vraquier_supramax', 's', 1], 2032: ['feeder', 'e', 0.92], 2033: ['methanier', 's', 1], 2034: ['pc_geant', 's', 1],
};
function star(year, len) {
  const [type, look, k] = STAR[Math.max(2027, Math.min(2034, year))], art = look ? `${type}@${look}` : type;
  return vessel({ color: '#c8443c' }, 0, Math.round(len * k), { name: false, fit: false, laden: true, wear: 0, ship: { type, art, name: '', wear: 0, dmg: 0, laden: true, seed: `star${year}` } });
}
// Le grand pavois ; lights : des ampoules entre les pavillons.
function dress(g, v, bx, wl, t, lights = 0) {
  const mx = v.bridge ? v.bridge.x : -v.len * 0.75, top = wl + v.top, bow = [bx, wl + v.deck(1) - 2], fore = [bx - v.len * 0.1, top + 2], main = [bx + mx, top - 14], stern = [bx - v.len + 2, wl + v.deck(0) - 2];
  R(g, fore[0], fore[1], 2, wl + v.deck(0.9) - fore[1], '#dfe4e8'); R(g, main[0], main[1], 2, 16, '#dfe4e8');
  let k = 0;
  for (const [a, b] of [[bow, fore], [fore, main], [main, stern]]) {
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)), S = a === fore ? 9 : 3, P = (i) => { const q = i / n; return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + Math.sin(q * Math.PI) * S]; };
    for (let i = 0; i < n; i++, k++) {
      const [x, y] = P(i), [x2, y2] = P(i + 1), f = Math.round(Math.sin(t * 5 + k) * 1.4);
      wire(g, x, y, x2, y2, '#7c828c'); R(g, x + f, y + 1, 6, 6, SIG[k % 8]); if (k % 3 === 0) R(g, x + f + 2, y + 1, 2, 6, SIG[(k + 3) % 8]);
      if (lights && k % 2) { R(g, x + 6, y, 2, 2, '#fff2b0'); shine(g, x + 7, y + 1, 9, 9, '#ffd070', 0.5 * lights); }
    }
  }
}
// Un faisceau, de la lampe (x, y) vers (tx, ty) : trois cônes l'un dans l'autre, puis la flaque de lumière.
function beamTo(g, x, y, tx, ty, w, k, c = '#fff0c8', pool = 0) {
  const d = Math.hypot(tx - x, ty - y) || 1, nx = -(ty - y) / d, ny = (tx - x) / d;
  g.save(); g.globalCompositeOperation = 'lighter';
  const L = g.createLinearGradient(x, y, tx, ty), [r, v, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); L.addColorStop(0, `rgba(${r},${v},${b},1)`); L.addColorStop(pool ? 0.8 : 0.4, `rgba(${r},${v},${b},0.6)`); L.addColorStop(1, `rgba(${r},${v},${b},0)`); g.fillStyle = L;
  for (const [q, a] of [[1, 0.09], [0.72, 0.09], [0.42, 0.1]]) { g.globalAlpha = a * k; g.beginPath(); g.moveTo(x - nx * 3 * q, y - ny * 3 * q); g.lineTo(tx - nx * w * q, ty - ny * w * q); g.lineTo(tx + nx * w * q, ty + ny * w * q); g.lineTo(x + nx * 3 * q, y + ny * 3 * q); g.fill(); }
  g.restore();
  if (pool) shine(g, tx, ty, w * 1.5, pool, c, 0.4 * k);
}
// Le drap posé sur un navire : son profil élargi et adouci. [x0, hauteurs…] dans le repère du navire (étrave en 0, flottaison en 0).
const drape = (v) => keep(`drape${v.key}`, () => {
  const { img } = v, d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data, top = [], M = 12, n = img.width + M * 2;
  for (let x = 0; x < img.width; x++) { let y = 0; while (y < img.height - 1 && !d[(y * img.width + x) * 4 + 3]) y++; top.push(y); }
  let e = Array.from({ length: n }, (_, i) => { let m = img.height; for (let k = -9; k <= 9; k++) { const x = i - M + k; if (x >= 0 && x < img.width) m = Math.min(m, top[x]); } return m - 4; });
  for (let p = 0; p < 3; p++) e = e.map((_, i) => { let s = 0, c = 0; for (let k = -8; k <= 8; k++) if (e[i + k] !== undefined) { s += e[i + k]; c++; } return s / c; });
  return { x0: v.ox - M, y: e.map((q) => q + v.oy) };
});
const SILK = ['#857c70', '#a89e8c', '#cfc5ae', '#eae1cb', '#fffaf0'];
// p : 0 posé, 1 tiré ; base : le sol ; le bord droit du drap recule vers la gauche et s'affale.
function silk(g, t, v, bx, wl, base, p, { dim = 1, pull = 0 } = {}) {
  const { x0, y } = drape(v), n = y.length, X0 = bx + x0, front = n + 90 - p * (n + 118), move = p > 0 && p < 1 ? 1 : 0, C = dim < 1 ? SILK.map((c) => dark(c, dim)) : SILK, hem = dim < 1 ? dark(NAVY, dim) : NAVY;
  for (let i = -Math.round(pull); i < n; i++) {
    const hk = smooth((front - i) / 90), at = Math.max(0, i); if (i > front + 8 && p > 0) continue;
    const full = base - (wl + y[at]), h = Math.max(5, full * hk + (p > 0 ? 8 + Math.sin(i * 0.2) * 3 : 0) + Math.sin(i * 0.14 - t * 13) * 5 * move * hk), edge = Math.min(1, (i + pull) / 14 + 0.25), H = Math.round(h * edge), top = base - H, X = Math.round(X0 + i);
    for (let yy = 0; yy < H; yy += 5) { const u = i + yy * 0.22 + p * 60, l = Math.sin(u * 0.17 + Math.sin(u * 0.043) * 2.2) * 0.62 + Math.sin(u * 0.41 + 1) * 0.38, q = 2.1 + l * 1.7 - (yy / Math.max(20, H)) * 0.8 + (yy < 5 ? 0.9 : 0); R(g, X, top + yy, 1, Math.min(5, H - yy), C[Math.max(0, Math.min(4, Math.round(q)))]); }
    R(g, X, base - 4 + Math.round(Math.sin(i * 0.31) * 1.2), 1, 3, hem);
  }
}
const COATS = ['#3b4b63', '#7a5a2a', '#2a5a4a', '#5a4a6a', '#a85a4a', NAVY, '#8a6a40'];
// La foule de dos, à contre-jour ; captain : le vieux capitaine (la casquette blanche), toujours vous.
function crowd(g, t, w, y, s, n, { k = 0.6, cheer = 0, flags = false, cap = 0.36, rimC = '#ffe2a8' } = {}) {
  for (let i = 0; i < n; i++) {
    const me = i === Math.round(n * cap), x = (i + 0.5) * w / n + hash(i, 5) % 11 - 5, j = Math.max(0, Math.sin(t * 6 + i * 1.7)) * 4 * cheer, up = cheer > 0 && (i * 7) % 3 !== 0 && !me, yy = y + (i % 3) * 6 - j + (me ? -5 : 0);
    if (me) captain(g, x, yy, s, { legs: '#14161c', back: true, arms: [0.2, 0.2] }); else human(g, x, yy, { s, k: i, coat: dark(COATS[hash(i, 6) % 7], k), legs: '#14161c', skin: dark(SKINS[i % 6], k + 0.28), hair: dark(['#3a2418', '#1a1a1a', '#6a4a2a', '#8a8a8a', '#a8683a'][i % 5], k + 0.1), hat: ['bare', 'cap', 'bare', 'beanie', 'bare'][i % 5], hatC: dark(SIG[i % 5], k), back: true, arms: [0.2, up ? 0.2 + (2.3 + Math.sin(t * 7 + i) * 0.3) * cheer : 0.2] });
    R(g, x - 2 * s, yy - (i % 5 === 1 || i % 5 === 3 ? 25 : me ? 26 : 23) * s - 1, 5 * s, 1, rimC); R(g, x - 4 * s, yy - 17 * s - 1, 2 * s, 1, rimC); R(g, x + 3 * s, yy - 17 * s - 1, 2 * s, 1, rimC);
    if (flags && up) { const a = x + (8 + Math.sin(t * 7 + i) * 1.5) * s, b = yy - 25 * s; R(g, a, b - 9 * s, 1, 10 * s, '#c8b890'); R(g, a + 1, b - 9 * s, 7 * s, 4.4 * s, SIG[i % 7]); }
  }
}

// La côte d'un port, rendue opaque (sa transparence note la distance) et voilée de k vers la teinte du ciel, d'autant plus qu'elle est loin.
const coast = (port, w, hz, cx, k, big, sky, amt) => keep(`coast${port}|${w}|${cx}|${sky}`, () => {
  const d = new Duo(w, hz); paintShore(d, hz, port, cx, k, big);
  const q = d.a.getContext('2d'), im = q.getImageData(0, 0, w, hz), p = im.data, c = [1, 3, 5].map((i) => parseInt(sky.slice(i, i + 2), 16));
  for (let i = 0; i < p.length; i += 4) { const a = p[i + 3]; if (a < 60) { p[i + 3] = 0; continue; } const far = Math.min(1, amt * (0.55 + (1 - a / 255) * 1.1)); for (let j = 0; j < 3; j++) p[i + j] = p[i + j] * (1 - far) * 0.9 + c[j] * far; p[i + 3] = 255; }
  q.putImageData(im, 0, 0); return d;
});
// ---------- A. La nef d'exposition ----------
export const AW = 683, AH = 284;
const FLOOR = 222, CX = 341;
const nave = (port) => keep(`nave${port}`, () => sheet(AW, AH, (q) => {
  q.drawImage(grad(['#0a1020', '#141d34', '#22304c', '#33425e'], AW, FLOOR), 0, 0);
  // La grande verrière en arc : le port hôte au crépuscule, derrière les carreaux.
  const rx = 262, ry = 196, by = 206;
  q.save(); q.beginPath(); q.ellipse(CX, by, rx, ry, 0, Math.PI, 0); q.clip();
  q.drawImage(grad(['#1a2050', '#3c3a74', '#7c5486', '#d07c7c', '#ffc890'], AW, by), 0, 0); starry(q, 0, 70, AW, 90);
  const d = coast(port, AW, by - 12, CX + 112, 1.5, 2, '#3c2c60', 0.8);
  q.drawImage(d.a, 0, 0); q.globalCompositeOperation = 'lighter'; q.drawImage(d.e, 0, 0); q.globalCompositeOperation = 'source-over';
  R(q, 0, by - 12, AW, 14, '#5a4a78'); for (let i = 0; i < 90; i++) R(q, hash(i, 31) % AW, by - 11 + hash(i, 32) % 11, 4 + i % 7, 1, i % 3 ? '#f0a880' : '#8a6c98');
  q.restore();
  // Les fers : arcs et rayons, un filet de lumière sur chacun.
  const arc = (r, w, c, off = 0) => { for (let a = 0; a <= 900; a++) { const u = Math.PI + (a / 900) * Math.PI; R(q, CX + Math.cos(u) * rx * r - w / 2, by + Math.sin(u) * ry * r - w / 2 + off, w, w, c); } };
  for (const r of [0.42, 0.64, 0.84]) { arc(r, 2, '#0e1528'); arc(r, 1, '#50618a', -1); }
  for (let i = 1; i < 14; i++) { const u = Math.PI + (i / 14) * Math.PI; for (const [dx, c] of [[0, '#0e1528'], [1, '#0e1528'], [-1, '#50618a']]) wire(q, CX + Math.cos(u) * rx * 0.42 + dx, by + Math.sin(u) * ry * 0.42, CX + Math.cos(u) * rx + dx, by + Math.sin(u) * ry, c); }
  arc(1.0, 9, '#0c1324'); arc(1.022, 3, '#6a7ca4'); arc(0.985, 1, '#2c3a5c'); arc(1.12, 7, '#111a30'); arc(1.137, 2, '#46577e');
  for (let i = 0; i <= 26; i++) { const u = Math.PI + (i / 26) * Math.PI; R(q, CX + Math.cos(u) * rx * 1.07 - 1, by + Math.sin(u) * ry * 1.07 - 1, 3, 3, '#ffe9b0'); shine(q, CX + Math.cos(u) * rx * 1.07, by + Math.sin(u) * ry * 1.07, 11, 11, '#ffc860', 0.55); }
  // Les galeries de fer, de chaque côté, et leurs visiteurs accoudés.
  for (const s of [0, 1]) {
    const X = (x, w = 0) => (s ? AW - x - w : x);
    R(q, X(0, 112), 128, 112, 8, '#2a3856'); R(q, X(0, 112), 128, 112, 1, '#7c8eb4'); R(q, X(0, 112), 136, 112, 3, '#0e1528');
    for (const x of [14, 60, 104]) { R(q, X(x, 5), 136, 5, FLOOR - 136, '#1c2843'); R(q, X(x, 1), 136, 1, FLOOR - 136, '#5a6c94'); for (let i = 0; i < 9; i++) { R(q, X(x - i, 1), 139 + 8 - i, 1, 2, '#2a3856'); R(q, X(x + 4 + i, 1), 139 + 8 - i, 1, 2, '#2a3856'); } }
    for (let i = 0; i < 9; i++) human(q, X(8 + i * 12), 128, { s: 1.25, k: i + s * 3, coat: dark(COATS[(i + s) % 7], 0.75), hat: ['bare', 'cap', 'bare', 'beanie'][i % 4], hatC: SIG[i % 5], arms: [0.5, 0.5] });
    R(q, X(0, 112), 113, 112, 2, '#8a9cc2'); for (let x = 2; x < 112; x += 5) R(q, X(x, 1), 115, 1, 13, '#4a5c86');
  }
  // Le sol ciré.
  q.drawImage(grad(['#3a4866', '#26324c', '#131a2c'], AW, AH - FLOOR), 0, FLOOR); R(q, 0, FLOOR, AW, 1, '#7c8eb4');
  for (let i = -14; i <= 14; i++) wire(q, CX + i * 30, FLOOR + 1, CX + i * 62, AH, '#1c2540');
}));
// Un socle (x : son milieu, w : sa largeur), son panneau d'année.
function plinth(g, x, y, w, year, on) {
  const c = on ? NAVY : '#22334e';
  R(g, x - w / 2 - 6, y + 6, w + 12, 8, dark(c, 0.72)); R(g, x - w / 2, y, w, 7, c); R(g, x - w / 2, y, w, 1, on ? '#fff0c0' : '#5a7090');
  if (!on) { const w2 = 27; R(g, x - w2, y + 3, w2 * 2, 24, '#8a6438'); R(g, x - w2 + 1, y + 4, w2 * 2 - 2, 22, '#efe6d0'); R(g, x - w2 + 1, y + 4, w2 * 2 - 2, 1, '#ffffff'); digits(g, x - 22, y + 6, 2, String(year), NAVY); }
}
export function paintHall(g, t, o) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1;
  const smoothAt = (T) => span(T, 1.35, 5.2), { year, port, companies = [] } = o, p = smooth(span(t, 1.5, 2.9)), shown = span(t, 2.7, 3.2), v = star(year, 392), wl = 199, bx = Math.round(CX + v.len / 2);
  g.drawImage(nave(port), 0, 0);
  // Les pavillons des compagnies du salon, tendus de la charpente.
  const at = [92, 178, 505, 591, 30, 653];
  companies.slice(0, 6).forEach((c, i) => { wire(g, at[i] - 17, 0, at[i] - 17, 6, '#6a7ca4'); wire(g, at[i] + 17, 0, at[i] + 17, 6, '#6a7ca4'); hanging(g, at[i] - 19, 6, 38, 66, c.color, t + i, { logo: c.logo, trim: '#e8d9a8' }); });
  // L'an dernier, à gauche ; l'an prochain, encore sous son drap, à droite.
  const was = star(year - 1, 104), next = star(year + 1, 104);
  plinth(g, 66, 226, 118, year - 1, false); sail(g, was, 66 + was.len / 2, 222, { img: tint(was.img, `w${was.key}`, '#2a3454', 0.45) });
  plinth(g, 617, 226, 118, year + 1, false); silk(g, t, next, 617 + next.len / 2, 222, 226, 0, { dim: 0.62 });
  // L'estrade, les bers, le navire de l'année.
  R(g, CX - 236, 218, 472, 12, dark(NAVY, 0.6)); R(g, CX - 224, 208, 448, 11, NAVY); R(g, CX - 224, 208, 448, 1, '#fff0c0'); for (let x = CX - 220; x < CX + 220; x += 10) { R(g, x, 211, 3, 2, '#ffe9b0'); }
  shine(g, CX, 214, 250, 16, '#ffd880', 0.3);
  for (const f of [0.14, 0.38, 0.62, 0.84]) { const x = bx - v.len * (1 - f); for (let j = 0; j < 9; j++) R(g, x - 7 - j, 199 + j, 14 + j * 2, 1, j % 3 ? '#6a4a2a' : '#8a6438'); }
  const seek = 1 - smooth(span(t, 0.7, 1.5)), aim = [CX - 110 + Math.sin(t * 2.1) * 120 * seek, CX + Math.sin(t * 1.7 + 2) * 170 * seek, CX + 110 + Math.sin(t * 2.4 + 4) * 120 * seek], lights = (k, pool) => [[118, aim[0]], [CX, aim[1]], [565, aim[2]]].forEach(([x, a]) => beamTo(g, x, -8, a, 216, 62, k, '#fff0c8', pool));
  lights(0.7 + shown * 0.5, 10);
  sail(g, v, bx, wl, { img: tint(v.img, `h${v.key}`, '#b4bcd8', 0.4) });
  if (shown > 0) { // un reflet court le long de la coque neuve
    const q = span(t, 2.9, 4.1), gx = bx - v.len - 30 + q * (v.len + 80); if (q > 0 && q < 1) { g.save(); g.beginPath(); const e = drape(v); g.rect(bx + e.x0, wl + v.top, v.len + 24, -v.top + 6); g.clip(); g.globalCompositeOperation = 'lighter'; for (let j = 0; j < -v.top + 6; j++) { g.globalAlpha = 0.18; R(g, gx - j * 0.5, wl + v.top + j, 16, 1, '#fff4d8'); g.globalAlpha = 0.28; R(g, gx + 5 - j * 0.5, wl + v.top + j, 6, 1, '#ffffff'); } g.restore(); }
  }
  // Le drap, et les deux machinistes qui le tirent.
  const go = span(t, 1.35, 5.2), px = CX - v.len / 2 - 26 - go * 215, step = (a) => (go > 0 && go < 1 ? 1 + Math.floor(t * 8 + a) % 2 : 0);
  if (go < 1) { g.save(); if (p >= 1) g.translate(Math.round(-(go * 215 - smoothAt(2.9) * 215)), 0); silk(g, t, v, bx, wl, 209 + smooth(span(p, 0.8, 1)) * 16, p, { pull: Math.max(0, Math.min(go, smoothAt(2.9)) * 215 - 4) }); g.restore(); }
  for (const i of [0, 1]) { const x = px - i * 15, y = 221 + i * 3; human(g, x, y, { s: 1.9, k: i + 1, coat: '#e8e4d8', legs: '#22303e', hat: 'cap', hatC: NAVY, arms: [0.3, 1.35], step: step(i) }); }
  // Projecteurs : ils cherchent, puis se posent sur le navire.
  lights(0.3 + shown * 0.15, 0);
  mirror(g, t, FLOOR + 9, AH, { a: 0.2, x0: 130, x1: 552, skip: 9 });
  // Les éclairs des photographes, puis la foule de dos.
  crowd(g, t, AW, AH + 27, 2.4, 23, { k: 0.5, cheer: shown * (1 - span(t, 5, 7) * 0.7) });
  if (t > 2.7) for (let i = 0; i < 9; i++) { const T = t * 1.6 + i * 0.71, n = Math.floor(T), f = T - n; if (f > 0.13 || (t > 6 && (n + i) % 3)) continue; const x = 20 + hash(n, i + 40) % (AW - 40), y = AH - 38 + hash(n, i + 60) % 12, k = 1 - f / 0.13; shine(g, x, y, 34, 34, '#e8f2ff', k); R(g, x - 5, y, 11, 1, '#ffffff'); R(g, x, y - 5, 1, 11, '#ffffff'); R(g, x - 1, y - 1, 3, 3, '#ffffff'); }
}

// ---------- B. L'aube au port ----------
export const BW = 853, BH = 480;
const HZ = 262, WLB = 352, QUAY = 408;
const flags = new Map();
// Un drapeau national en pixels (une image chargée une fois) ; preload avant la première image.
export function loadFlags(codes) { return Promise.all(codes.map((c) => flags.get(c) || new Promise((ok) => { const im = new Image(); im.onload = () => { flags.set(c, sheet(60, 40, (q) => { q.imageSmoothingEnabled = true; q.drawImage(im, 0, 0, 60, 40); })); ok(); }; im.onerror = ok; im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(flagSVG(c))}`; }))); }
function flag(g, code, x, y, w, t, k) { const im = flags.get(code); if (!im) return; const h = w * 2 / 3; for (let i = 0; i < w; i++) { const e = Math.min(1, i / 8), p = t * 4.6 - i * 0.2 + k, dy = Math.round(Math.sin(p) * h * 0.07 * e + i * 0.05), l = Math.cos(p) * e; g.drawImage(im, i / w * 60, 0, 60 / w, 40, x + i, y + dy, 1, h); if (Math.abs(l) > 0.45) { g.globalAlpha = 0.22; R(g, x + i, y + dy, 1, h, l > 0 ? '#ffffff' : '#101428'); g.globalAlpha = 1; } } }
const shore = (port) => keep(`dawn${port}`, () => sheet(BW, HZ, (q) => { const d = coast(port, BW, HZ, 330, 2.1, 3, '#8c5c8c', 0.62); q.drawImage(d.a, 0, 0); q.globalCompositeOperation = 'lighter'; q.drawImage(d.e, 0, 0); }));
const quayside = () => keep('salquay', () => sheet(BW, BH - QUAY, (q, w, h) => { q.drawImage(grad(['#7a6c88', '#54486a', '#302a48'], w, h), 0, 0); R(q, 0, 0, w, 3, '#f0b898'); R(q, 0, 3, w, 2, '#3c3454'); for (let r = 0, y = 11; y < h; r++, y += 9 + r * 2) { R(q, 0, y, w, 1, '#3c3454'); for (let x = (r % 2) * 22 - 10; x < w; x += 42 + r * 8) R(q, x, y, 1, 9 + r * 2, '#3c3454'); } }));
export function paintHarbour(g, t, o) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1;
  const { year, port, nations = [] } = o;
  g.drawImage(grad(['#1c2458', '#3c3f80', '#7c5890', '#d87c80', '#ffb880', '#ffe0a8'], BW, HZ), 0, 0); starry(g, t, 60, BW, 90);
  for (const [s, x, y, w, h, vx] of [[811, -40, 62, 420, 64, 3], [813, 430, 40, 470, 70, 2.2], [815, 210, 128, 380, 46, 4]]) g.drawImage(bank(s, w, h, ['#ffd8b0', '#e89c90', '#9c6494', '#5c4884'], { below: true }), Math.round(x + t * vx), y);
  shine(g, 420, HZ, 400, 120, '#ffb870', 0.5); g.drawImage(shore(port), 0, 0); if (floodlit(port)) shine(g, 330, HZ - 60, 90, 90, '#ffd890', 0.3);
  // La mer d'aube.
  g.drawImage(grad(['#f0b090', '#a87898', '#5c5488', '#343a6c'], BW, QUAY - HZ), 0, HZ);
  for (let i = 0; i < 190; i++) { const k = ((hash(i, 21) % 1000) / 1000) ** 1.4, y = HZ + 1 + k * (QUAY - HZ - 2), w = 3 + (hash(i, 23) % 9) * (0.6 + k * 2.4), x = ((hash(i, 22) % (BW + 80)) + t * (3 + k * 9) * (i % 2 ? 1 : -0.6) + 9e3) % (BW + 80) - 40; R(g, x, y, w, 1, i % 3 ? '#ffd8a8' : '#8c78b0'); }
  mirror(g, t, HZ, HZ + 60, { a: 0.35, x0: 0, x1: BW });
  // Des voiles et des barques à lampions, venues voir.
  for (const [x, y, k] of [[96, 292, 1], [232, 300, 1.2], [742, 296, 1.1], [806, 306, 1.3]]) { const X = x + Math.sin(t * 0.5 + x) * 3, Y = y + Math.sin(t * 1.3 + x) * 1; for (let j = 0; j < 5 * k; j++) R(g, X - 14 * k + j, Y + j - 5 * k, 28 * k - j * 2, 1, j < 1 ? '#f0c8a8' : '#3c3058'); for (let j = 0; j < 26 * k; j++) R(g, X + 1, Y - 6 * k - j, (26 * k - j) * 0.55, 1, j % 9 ? '#f0d8c8' : '#c8a0a8'); R(g, X, Y - 34 * k, 1, 30 * k, '#3c3058'); R(g, X - 10 * k, Y - 9 * k, 3, 3, '#ffd070'); shine(g, X - 9 * k, Y - 8 * k, 14, 14, '#ffb850', 0.7); }
  // Le navire de l'année entre au port, son remorqueur devant.
  const v = star(year, 486), q = 1 - Math.pow(1 - clamp01(t / 5.5), 2.6), bx = Math.round(-20 + q * 560), move = 1 - span(t, 3.4, 5.5), warm = tint(v.img, `b${v.key}`, '#ffb0a0', 0.3);
  const tx = bx + 70 + q * 6;
  sail(g, v, bx, WLB, { img: warm, pitch: Math.sin(t * 0.9) * 0.002 });
  if (v.bridge) shine(g, bx + v.bridge.x, WLB + v.bridge.y + 8, 40, 22, '#ffd080', 0.5);
  dress(g, v, bx, WLB, t, 1);
  { const x0 = Math.max(0, bx - v.len - 4), x1 = Math.min(BW, bx + 4); if (x1 > x0) mirror(g, t, WLB, QUAY, { a: 0.42, x0, x1 }); } if (move > 0.05) foam(g, t, bx, WLB, v.len, '#ffe8d8', 0.5 + move * 0.6);
  { const y = WLB + 6 + Math.sin(t * 2) * 1; wire(g, bx - 4, WLB + v.deck(1) + 4, tx - 20, y - 8, '#e8d8b8'); for (let j = 0; j < 9; j++) R(g, tx - 24 + (j > 5 ? j - 5 : 0), y - 9 + j, 52 - (j > 5 ? (j - 5) * 2 : 0), 1, j < 1 ? '#ffd070' : j < 6 ? '#2c2a4c' : '#a83c3c'); R(g, tx - 6, y - 21, 20, 12, '#f4e0cc'); R(g, tx - 6, y - 21, 20, 1, '#ffffff'); R(g, tx - 3, y - 18, 14, 4, '#ffd98a'); R(g, tx - 14, y - 24, 6, 15, '#c8443c'); R(g, tx - 14, y - 24, 6, 3, '#22203c'); shine(g, tx + 4, y - 16, 22, 16, '#ffd080', 0.6); if (move > 0.05) foam(g, t, tx + 28, y, 44, '#ffe8d8', 0.4); }
  // Projecteurs du quai, qui l'accompagnent.
  for (const [x, a] of [[60, 0.3], [430, 0.6], [820, 0.9]]) beamTo(g, x, QUAY + 4, x + Math.sin(t * 0.5 + a * 7) * 170 + (a - 0.6) * 260, -40, 46, 1.1, '#ffeccc');
  // Le quai : lampadaires, mâts des nations (l'hôte au plus haut), guirlandes, la foule.
  g.drawImage(quayside(), 0, QUAY);
  const poles = nations.map((c, i) => { return { c, x: [18, 150, 412, 674, 805][i], host: i === 2 }; });
  for (const { c, x, host } of poles) { const H = host ? 74 : 60, w = host ? 51 : 39; R(g, x, QUAY + 14 - H, 3, H, '#f0dcc8'); R(g, x + 2, QUAY + 14 - H, 1, H, '#8c7c98'); R(g, x - 1, QUAY + 10 - H, 5, 5, '#f2cf4a'); flag(g, c, x + 3, QUAY + 17 - H, w, t, x); }
  for (let i = 0; i < 6; i++) { const x = 118 + i * 131; lampPost(g, x, QUAY + 16, 46, '#ffe0a0', '#2a2440', 0.6); }
  crowd(g, t, BW, BH + 22, 2.4, 29, { k: 0.55, cheer: 0.4 + 0.6 * span(t, 2.5, 4), flags: true, rimC: '#ffc8a0' });
}
