// Le haut de la scène du salon naval : quatre frises, une par rideau (ui/salonrideaux.js), pour que tout le théâtre change
// chaque année (choix du propriétaire, 2026-12-23 : « All four, each with its curtain »), au grain des grands films :
//  - chains, avec l'étrave : un pavois d'acier, ses hublots allumés, des chaînes en festons, une ancre à chaque attache ;
//  - crane, avec le mur de conteneurs : une poutre de portique où pendent les conteneurs des compagnies, la vôtre au milieu ;
//  - yard, avec la grande voile : une voile serrée sur sa vergue par les gabiers, des fanaux, la cloche du bord ;
//  - drapes, avec le velours : des draperies frangées d'or, une coquille dorée à l'ancre.
// Une peinture : paint(g, t, o) ; t : secondes depuis l'entrée ; o = { w, h: FRIEZE, me, others }. Rien ne descend sous
// LOW : le titre du panneau et les pavillons des pays hôtes sont juste dessous (seules les chutes du velours, aux bords).
import { R, hash, clamp01 } from './pixel.js';
import { dark, keep, lite, sheet, shine, smooth, wire } from './bigfilm.js';
import { isLightColor } from './logos.js';
import { CANVAS, GOLDS, REDS, STEEL, bay, buffer, cs, emblem, pick, ramp, shade, sn, u32 } from './salonrideaux.js';

export const FRIEZE = 100; // lignes du dessin : 20,84 % de la hauteur de l'écran (.sal-valance)
const LOW = 66;
const IRON = ramp(['#0a0f16', '#2c3743', '#4f5d6a', '#8493a0', '#d3dde4', '#f6fafb']);
const WOOD = ramp(['#2a180c', '#4a2c16', '#6a4322', '#8e5e30', '#b07c44', '#cf9c5e']);

// ---------- La toile, pixel par pixel ----------
function begin(g, o) {
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, o.w, FRIEZE);
  const { c, q, im, px } = buffer(o.w, FRIEZE);
  px.fill(0);
  const set = (x, y, v) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < o.w && y < FRIEZE) px[y * o.w + x] = v; };
  const box = (x, y, w, h, v) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, v); };
  // Son ombre : tout ce décor pend devant la salle.
  const shadow = (n = 6) => { for (let x = 0; x < o.w; x++) for (let y = 0, last = -99; y < FRIEZE; y++) { const i = y * o.w + x; if (px[i] >>> 24 === 255) last = y; else if (y - last <= n) px[i] = shade(90 * (1 - (y - last) / (n + 1))); } };
  const flush = () => { q.putImageData(im, 0, 0); g.drawImage(c, 0, 0); };
  return { set, box, shadow, flush };
}
// Un disque plein : color(q, j, r) à q, j du centre.
const disc = (B, x, y, r0, color) => { const n = Math.ceil(r0); for (let j = -n; j <= n; j++) for (let q = -n; q <= n; q++) { const r = Math.hypot(q, j); if (r <= r0) B.set(x + q, y + j, color(q, j, r)); } };
// Une petite ancre en relief, contour sombre, lumière en haut à gauche ; tilt : de combien ses pattes se balancent.
const anchorShape = (s) => keep(`friezeanchor${s}`, () => {
  const d = sheet(s, s, (g) => {
    g.scale(s / 100, s / 100);
    g.lineWidth = 8.7; g.beginPath(); g.arc(50, 13, 9, 0, 7); g.stroke();
    g.fillRect(44.2, 20, 11.6, 69); g.fillRect(25, 28, 50, 10);
    g.lineWidth = 13; g.beginPath(); g.arc(50, 51, 36, 0.2, Math.PI - 0.2); g.stroke();
    for (const e of [-1, 1]) { g.beginPath(); g.moveTo(50 + e * 50, 67); g.lineTo(50 + e * 42, 42); g.lineTo(50 + e * 25, 62); g.fill(); }
    g.beginPath(); g.moveTo(40, 86); g.lineTo(50, 99); g.lineTo(60, 86); g.fill();
  }).getContext('2d').getImageData(0, 0, s, s).data;
  return (x, y) => x >= 0 && y >= 0 && x < s && y < s && d[(y * s + x) * 4 + 3] > 110;
});
function anchor(B, cx, y0, s, pal, tilt = 0) {
  const A = anchorShape(s);
  for (let y = -1; y <= s; y++) for (let x = -1; x <= s; x++) {
    const X = cx - s / 2 + x + Math.round(tilt * y / s);
    if (A(x, y)) B.set(X, y0 + y, pal[!A(x - 1, y) || !A(x, y - 1) ? 4 : !A(x + 1, y) || !A(x, y + 1) ? 1 : 3]);
    else if (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)) B.set(X, y0 + y, pal[0]);
  }
}

// ---------- Avec l'étrave : les chaînes ----------
const HULL = ramp([dark(STEEL, 0.42), dark(STEEL, 0.6), dark(STEEL, 0.8), STEEL, lite(STEEL, 0.14), lite(STEEL, 0.35)]);
const CREAM = ['#fffaf0', '#d8cfba', '#8a8272'].map(u32);
const GLOW = ['#fff0bc', '#ffcf6a'].map(u32), SKIN = u32('#8a5230'), COATS = ['#24406a', '#a8342c', '#1c3050'].map(u32);
// Un maillon : de face, un ovale à étai ; de chant, une barre.
function link(B, x, y, a, face, s) {
  const ca = Math.cos(a), sa = Math.sin(a), L = 8.5 * s, H = (face ? 5.6 : 2.6) * s, r = Math.ceil(L + 1);
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const u = Math.abs(i * ca + j * sa), v = Math.abs(j * ca - i * sa), d = (u / L) ** 2.6 + (v / H) ** 2.6;
    if (d > 1.3) continue;
    const hole = face && u > 1.1 ? (u / (L - 3.1 * s)) ** 2.4 + (v / (H - 2.9 * s)) ** 2.4 : 9, li = (-i * 0.5 - j) / (r * 0.8);
    if (hole >= 0.75) B.set(x + i, y + j, d > 0.98 ? IRON[0] : hole < 1.15 ? IRON[li > 0 ? 1 : 2] : pick(IRON, 2.7 + li * 2.6 + (face ? 0 : 0.5)));
  }
}
// Un hublot ; derrière le verre, un invité sur deux ou trois, parfois un officier en casquette blanche.
function porthole(B, x, t, n) {
  const who = hash(n, 7) % 5, hx = Math.round(Math.sin(t * (0.7 + who * 0.15) + n * 3) * 1.6), hop = Math.sin(t * 6 + n * 5) > 0 ? 1 : 0;
  disc(B, x, 13, 8.3, (q, j, r) => {
    if (r > 7.3) return GOLDS[0];
    if (r > 5.6) return pick(GOLDS, 3 - (q + j) * 0.28);
    const y = j + hop, dx = Math.abs(q - hx);
    if (who < 3) {
      if (who === 2 && y < -1 && y > -4 && dx < 3) return CREAM[0];
      if (dx < 2 && y > -3 && y < 2) return SKIN;
      if (dx < 4 && y >= 2) return COATS[who];
    }
    return GLOW[j < -1 ? 0 : 1];
  });
}
export function chains(g, t, o) {
  const B = begin(g, o), { w } = o, N = 2 * Math.max(2, Math.round(w / 284)), S = w / N; // festons, de 142 pixels à 16:9
  // Le pavois : tôle rivetée, listons clairs.
  for (let x = 0; x < w; x++) for (let y = 0; y < 27; y++) {
    const seam = (x + 40) % 71;
    let l = 3.3 - y * 0.05 + ((Math.floor((x + 40) / 71) * 7) % 3 - 1) * 0.25;
    if (seam < 1) l -= 2; else if (seam < 2) l += 1.2;
    if (x % 7 < 2) { if (y === 5 || y === 20) l += 1.6; if (y === 6 || y === 21) l -= 1.2; }
    B.set(x, y, y === 3 ? IRON[0] : y < 3 || y > 22 ? CREAM[y === 0 || y === 23 ? 0 : y === 26 ? 2 : 1] : pick(HULL, l + bay(x, y) * 0.8));
  }
  B.shadow(5);
  for (let i = 0; i < N * 3; i++) if (i > 0 && i < N * 3 - 1) porthole(B, Math.round(S * ((i / 3 | 0) + [0.27, 0.5, 0.73][i % 3])), t, i);
  // Les chaînes : une fine derrière, une grosse devant ; les maillons de face par-dessus ceux de chant.
  for (const [sag, s] of [[15, 0.7], [33, 1]]) for (let i = 0; i < N; i++) {
    const D = sag + Math.sin(t * 1.2 + i * 2) * 0.8, y = (u) => 28 + D * (1 - (u * 2 - 1) ** 2), n = Math.round(S / (11.4 * s) * (1 + 2.6 * (D / S) ** 2));
    for (const odd of [1, 0]) for (let k = odd; k <= n; k += 2) { const u = k / n; link(B, S * (i + u), y(u), Math.atan2(D * 4 * (1 - 2 * u), S), !odd, s); }
  }
  // Une ancre à chaque attache, dorée au milieu, sous un tampon de laiton.
  for (let i = 0; i <= N; i++) {
    const mid = i === N / 2, X = Math.round(i === 0 ? 34 : i === N ? w - 34 : S * i);
    anchor(B, X, 27, mid ? 40 : 36, mid ? GOLDS : IRON, Math.sin(t * 1.4 + i) * 2);
    disc(B, X, 22, 8.3, (q, j, r) => (r > 7.3 ? GOLDS[0] : r < 2 ? GOLDS[1] : pick(GOLDS, 2.9 + (-q - j) * 0.17 - (r > 4.4 && r < 5.4 ? 1.3 : 0))));
  }
  B.flush();
  for (let i = 0; i < N; i++) shine(g, S * (i + 0.5), 13, 46, 14, '#ffc860', 0.2 + 0.04 * Math.sin(t * 3 + i));
  const s = (t * 0.2 + 0.3) % 1; // un reflet court le long des chaînes
  if (s < 0.5) shine(g, s * 2 * w, 40, 26, 34, '#ffffff', 0.35 * Math.sin(s * 6.28));
}

// ---------- Avec le mur de conteneurs : le portique ----------
const PAINT = '#e8b030', WORN = '#a87414';
const crate = (co, W, H) => { const m = emblem(co.logo, 17); return keep(`friezebox${co.color}${co.logo}${W}|${!!m}`, () => sheet(W, H, (q) => {
  const ink = isLightColor(co.color) ? dark(co.color, 0.35) : '#f6f2e6', wash = (a, x, y, w, h, c) => { q.globalAlpha = a; R(q, x, y, w, h, c); q.globalAlpha = 1; };
  R(q, 0, 0, W, H, co.color);
  m?.forEach((row, j) => row.forEach((v, i) => { if (v) R(q, Math.round((W - row.length) / 2) + i, Math.round((H - m.length) / 2) + j, 1, 1, ink); }));
  for (let x = 5; x < W - 5; x += 5) { wash(0.34, x, 3, 2, H - 6, '#0c0a14'); wash(0.18, x + 2, 3, 1, H - 6, '#ffffff'); }
  wash(0.35, 0, 0, W, 1, '#ffffff'); wash(0.35, 0, 2, W, 1, '#0c0a14'); wash(0.35, 0, H - 4, W, 4, '#0c0a14');
  for (const x of [0, W - 3]) wash(0.35, x, 0, 3, H, '#0c0a14');
  for (const x of [0, W - 5]) for (const y of [0, H - 4]) { R(q, x, y, 5, 4, '#3a3e48'); R(q, x, y, 5, 1, '#9aa2ae'); }
})); };
// Les places, du milieu vers les bords : la vôtre, puis les autres compagnies à tour de rôle, deux voisines jamais pareilles.
const HOOKS = [[0.5, 104, 38], [0.341, 104, 28], [0.659, 104, 28], [0.182, 104, 38], [0.818, 104, 38], [0.052, 62, 30], [0.948, 62, 30]];
export function crane(g, t, o) {
  const { w, me, others } = o, all = others.length ? others : [me];
  g.imageSmoothingEnabled = false; g.clearRect(0, 0, w, FRIEZE);
  // Les conteneurs descendent l'un après l'autre, puis se balancent un peu.
  HOOKS.forEach(([m, W, y1], i) => {
    const q = smooth(clamp01((t - 0.4 - (i * 5 % 7) * 0.12) / 1.1)), y = Math.round(y1 * q - 12 * (1 - q)), H = W < 80 ? 24 : 28, x = Math.round(m * w - W / 2 + Math.sin(t * 1.1 + i * 1.3) * (5 - 4 * q));
    for (const dx of [6, W - 7]) { R(g, x + dx, 14, 1, y - 18, '#1c2028'); R(g, x + dx + 2, 14, 1, y - 18, '#5a6470'); }
    R(g, x + 2, y - 6, W - 4, 5, PAINT); R(g, x + 2, y - 6, W - 4, 1, '#ffe08a'); R(g, x + 2, y - 2, W - 4, 1, WORN); R(g, x + W / 2 - 8, y - 10, 16, 5, '#3a3e48');
    for (let k = 0; k < 6; k++) { g.globalAlpha = 0.28 * (1 - k / 6); R(g, x + 1, y + H + k, W - 2, 1, '#000000'); }
    g.globalAlpha = 1;
    g.drawImage(crate(i ? all[(i - 1) % all.length] : me, W, H), x, y);
  });
  // La poutre en treillis, ses rayures de danger.
  g.globalAlpha = 0.35; R(g, 0, 19, w, 4, '#000000'); g.globalAlpha = 1;
  g.drawImage(keep(`friezebeam${w}`, () => sheet(w, 19, (q) => {
    R(q, 0, 0, w, 19, '#1a2230');
    for (let x = -10; x < w; x += 20) for (const e of [0, 1]) { wire(q, x + e, 13, x + 10 + e, 4, e ? PAINT : WORN); wire(q, x + 10 + e, 4, x + 20 + e, 13, e ? PAINT : WORN); }
    R(q, 0, 0, w, 4, PAINT); R(q, 0, 0, w, 1, '#fff0b0'); R(q, 0, 3, w, 1, WORN); R(q, 0, 13, w, 5, '#1a1c22'); R(q, 0, 18, w, 1, '#0c0e14');
    for (let x = 0; x < w; x++) for (let y = 0; y < 5; y++) if ((x + y) % 14 < 7) R(q, x, 13 + y, 1, 1, PAINT);
  })), 0, 0);
  // Les lampes de travail, les gyrophares.
  for (const m of [0.105, 0.2615, 0.4205, 0.5795, 0.7385, 0.895]) { const x = Math.round(m * w); R(g, x - 1, 19, 2, 4, '#5a6470'); R(g, x - 6, 22, 12, 6, '#2a2f38'); R(g, x - 6, 22, 12, 1, '#9aa6b2'); R(g, x - 5, 28, 10, 3, '#fff6d8'); shine(g, x, 36, 32, 34, '#ffe6a8', 0.6); }
  [0.02, 0.341, 0.659, 0.98].forEach((m, i) => { const a = Math.sin(t * 5 + i * 1.6), x = Math.round(m * w); R(g, x - 4, 4, 9, 8, '#ff8a1e'); R(g, x - 4, 11, 9, 2, '#3a3e48'); R(g, x - 1 + Math.round(a * 3), 5, 2, 5, '#fff0c0'); shine(g, x, 8, 26, 16, '#ff9a2a', 0.35 + 0.35 * Math.max(0, a)); });
}

// ---------- Avec la grande voile : la vergue ----------
const CREW = [ // place, manteau, coiffe, peau
  [0.17, '#24406a', '#a8342c', '#e8b98f'], [0.27, '#a8342c', '#e8e2d2', '#8d5a3b'], [0.39, '#2f6a56', '#22304a', '#f0c8a0'],
  [0.61, '#e0a83c', '#24406a', '#c68a5e'], [0.73, '#24406a', '#e8e2d2', '#e0aa80'], [0.83, '#a8342c', '#e0a83c', '#a86f4c'],
];
const GASKET = 34, BEAM = 24; // l'écart des rabans ; l'axe de la vergue
export function yard(g, t, o) {
  const B = begin(g, o), { w } = o, CX = w >> 1, busy = t > 0.4 && t < 3.2;
  // Derrière : le bas de la voile du dessus.
  for (let x = 0; x < w; x++) { const u = (x / w * 7 % 1) * 2 - 1, bot = 7 + 6 * u * u; for (let y = 0; y < bot; y++) B.set(x, y, pick(CANVAS, bot - y < 2 ? 1.5 : 3.6 + sn(x * 0.09 + t) * 0.5 - (bot - y) * 0.08 + bay(x, y) * 0.8)); }
  // Les gabiers, penchés sur la vergue.
  CREW.forEach(([m, coat, cap, skin], i) => {
    const x = Math.round(m * w), y = 11 + Math.round(busy ? Math.abs(Math.sin(t * 7 + i)) * 2 : Math.sin(t * 1.4 + i * 2) > 0.6 ? 1 : 0), eye = u32('#2a1a14');
    B.box(x - 8, y + 1, 16, 16, u32(dark(coat, 0.6))); B.box(x - 7, y + 1, 14, 16, u32(coat)); B.box(x - 7, y + 1, 3, 16, u32(lite(coat, 0.25)));
    B.box(x - 4, y - 8, 9, 10, u32(dark(skin, 0.75))); B.box(x - 4, y - 8, 7, 9, u32(skin)); B.box(x - 3, y - 4, 1, 2, eye); B.box(x + 1, y - 4, 1, 2, eye);
    B.box(x - 5, y - 11, 10, 4, u32(cap)); B.box(x - 5, y - 8, 10, 1, u32(dark(cap, 0.6)));
  });
  for (let x = 0; x < w; x++) {
    // La vergue, cerclée de fer.
    const th = 6.5 + 1.5 * Math.sin(Math.PI * x / w);
    for (let y = Math.round(BEAM - th); y <= BEAM + th; y++) { const v = (y - BEAM) / th; B.set(x, y, x % 86 < 6 ? pick(IRON, 2.4 - v * 1.6) : pick(WOOD, 3.4 - v * 2.1 - (v < -0.8 ? 1 : 0) - (hash(Math.floor(x / 23) + y * 5, 9) % 5 ? 0 : 0.8) + bay(x, y) * 0.6)); }
    // La toile, serrée par les rabans.
    const n = Math.floor((x - CX) / GASKET), p = x - CX - n * GASKET, k = Math.sin(Math.PI * p / GASKET), deep = 9 + k * (7 + hash(n + 50, 3) % 4) + Math.sin(t * 1.2 + n) * 0.4 * k;
    for (let y = 0; y < deep; y++) { const v = y / deep; B.set(x, BEAM + 4 + y, pick(CANVAS, 6 - v * 3.6 + sn(v * 9 + x * 0.12 + n * 2) * 0.9 * k + sn(x * 0.33 + v * 4) * 0.45 - (1 - k) * 1.6 + bay(x, y) * 0.8)); }
    if (p < 3) for (let y = BEAM - 9; y < BEAM + 5 + deep; y++) B.set(x, y, u32((y + p) % 4 < 2 ? '#e0c48a' : '#7c5a34'));
  }
  // Les bras passent par-dessus la toile.
  CREW.forEach(([m, coat, , skin], i) => { const pull = busy ? Math.round(Math.sin(t * 7 + i) * 2) : 0; for (const d of [-1, 1]) { const x = Math.round(m * w) + d * 9 - 2, n = 15 + pull * d; B.box(x - 1, 15, 6, n + 1, u32(dark(coat, 0.55))); B.box(x, 15, 4, n, u32(coat)); B.box(x, 15, 1, n, u32(lite(coat, 0.25))); B.box(x, 15 + n, 5, 4, u32(skin)); } });
  // Aux deux bouts : haubans, enfléchures, et le râtelier où ils se nouent.
  for (const right of [false, true]) {
    const X = (x) => (right ? w - 1 - x : x), rope = ['#a9865a', '#7c5a34'].map(u32), tar = u32('#3a2614'), step = u32('#c8a468');
    for (let i = 0; i < 4; i++) for (let y = 0; y < 60; y++) { const x = 4 + i * 13 + (FRIEZE - y) * (0.1 + i * 0.03); B.set(X(x), y, tar); B.set(X(x + 1), y, rope[(y >> 1) % 2]); }
    for (const y of [44, 52]) for (let x = 4 + (FRIEZE - y) * 0.1; x < 44 + (FRIEZE - y) * 0.19; x++) B.set(X(x), y + Math.sin(x * 0.24) * 1.2, step);
    for (let x = 2; x < 58; x++) for (let y = LOW - 8; y < LOW - 2; y++) B.set(X(x), y, pick(WOOD, 4.4 - (y - LOW + 8) * 0.7));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) for (let q = 0; q < 3; q++) B.set(X(8 + i * 14 + q), LOW - 12 + j, pick(WOOD, j < 4 ? 5 - q : 2));
  }
  B.shadow();
  B.flush();
  // Des fanaux de laiton.
  for (const m of [0.12, 0.225, 0.33, 0.67, 0.775, 0.88]) {
    const x = Math.round(m * w + Math.sin(t * 1.5 + m * 20) * 2), y = 47;
    wire(g, m * w, BEAM + 6, x, y, '#2a180c'); shine(g, x, y + 8, 30, 26, '#ffc860', 0.6 + 0.08 * Math.sin(t * 9 + m * 40));
    R(g, x - 4, y, 9, 2, '#7c5418'); R(g, x - 2, y - 2, 5, 2, '#dcae48'); R(g, x - 4, y + 2, 9, 11, '#ffe9a8'); R(g, x - 1, y + 4, 3, 7, '#fffdf0'); R(g, x, y + 2, 1, 2, '#b08228');
    R(g, x - 5, y + 2, 1, 11, '#b08228'); R(g, x + 5, y + 2, 1, 11, '#7c5418'); R(g, x - 5, y + 13, 11, 3, '#b08228'); R(g, x - 5, y + 13, 11, 1, '#f8de8c');
  }
  // La cloche du bord : elle sonne l'ouverture, puis s'apaise.
  const ring = clamp01(1 - (t - 2) / 2.5) * 7 * Math.sin(t * 8), bx = CX + ring * 0.5;
  R(g, CX - 9, BEAM + 9, 19, 3, '#5a3a1a'); wire(g, CX, BEAM + 11, bx, 40, '#7c5418');
  for (let y = 0; y < 20; y++) { const hw = y < 3 ? 4 + y : y < 14 ? 7 + (y - 3) * 0.18 : 9 + (y - 14) * 0.7; for (let x = -Math.round(hw); x <= hw; x++) { const l = x / hw; R(g, bx + x + ring * y / 24, 40 + y, 1, 1, y > 17 ? (l < 0.2 ? '#f8de8c' : '#b08228') : l < -0.75 ? '#b08228' : l < -0.35 ? '#fff6cc' : l < 0.35 ? '#dcae48' : l < 0.75 ? '#b08228' : '#7c5418'); } }
  R(g, bx - 2 + ring * 1.6, 60, 5, 5, '#5a3a14');
}

// ---------- Avec le velours : les draperies ----------
const NIGHT = ['#1c3a5e', '#16304f'].map(u32);
export function drapes(g, t, o) {
  const B = begin(g, o), { w } = o, CX = w / 2, N = 2 * Math.max(1, Math.round((w - 74) / 312)) + 1, mid = N >> 1, span = (w - 74) / N, x0 = 37; // draperies, de 156 pixels à 16:9
  // Un bandeau plissé au fond.
  for (let x = 0; x < w; x++) { const cu = cs(x * 0.42 + sn(x * 0.07) * 1.2); for (let y = 0; y < 26; y++) B.set(x, y, pick(REDS, 2.1 + cu * 1.4 + bay(x, y) * 0.9 - (y > 9 ? 0 : 1))); }
  // Les draperies, des bords vers le milieu, qui passe devant : les plis courent d'une attache à l'autre.
  for (const i of Array.from({ length: N }, (_, n) => n).sort((a, b) => Math.abs(b - mid) - Math.abs(a - mid))) {
    const cx = x0 + span * (i + 0.5), hw = span * 0.56, D = (i === mid ? 46 : 42) + Math.sin(t * 1.1 + i * 1.7) * 0.9;
    for (let x = Math.ceil(cx - hw); x <= cx + hw; x++) {
      const u = (x - cx) / hw, au = Math.abs(u), a = 1 - au ** 2.3, bot = 14 + D * a;
      for (let y = 7; y <= bot + 7; y++) {
        const v = (y - 7) / (bot - 7);
        if (v > 1) { if (a > 0.03) B.set(x, y, pick(GOLDS, (y - bot > 6 ? 1.2 : 2.6) + ((x + (y >> 2)) % 3 === 0 ? -1.6 : 0.5) + (1 - au) * 0.8)); continue; }
        const f = v ** 0.8 * 28.9 + u * u * 2.2 + sn(u * 5 + i) * 0.35, cu = cs(f);
        B.set(x, y, bot - y < 3 ? pick(GOLDS, 3.2 + cu * 0.6 + 1 - au) : pick(REDS, 3 + cu * 1.9 + Math.max(0, sn(f)) ** 4 * 1.7 - au ** 4 * 2 - (1 - v) * 0.8 + bay(x, y) * 0.9));
      }
    }
  }
  // Les chutes, en cascade de plis, à chaque attache ; de longues aux deux bouts. d : le côté le plus long.
  const tail = (cx, W, L, d) => {
    for (let x = 0; x < W; x++) {
      const k = x / W, step = Math.floor(k * 4), fr = k * 4 - step, len = L * (1 - (d ? Math.abs(k - (d > 0 ? 0 : 1)) * 0.62 : Math.abs(k - 0.5) * 0.9)) - fr * 7, sway = Math.sin(t * 1.3 + cx) * 1.2, cu = cs(fr * 3.1);
      for (let y = 6; y < len; y++) { const left = len - y; B.set(cx - W / 2 + x + sway * (y / L) ** 2, y, left < 5 ? pick(GOLDS, 2.6 + cu + ((x + y) % 3 ? 0.3 : -1.2)) : left < 7 ? GOLDS[4] : pick(REDS, 3 + cu * 2.4 - (step % 2) * 1.1 + bay(x, y) * 0.8 - (y < 14 ? 1 : 0))); }
    }
  };
  for (let i = 1; i < N; i++) tail(x0 + span * i, 30, 58, 0);
  tail(24, 56, 97, 1); tail(w - 24, 56, 97, -1);
  // Les attaches : une rosette, un gland d'or.
  for (let i = 0; i <= N; i++) {
    const X = Math.round(i === 0 ? 40 : i === N ? w - 40 : x0 + span * i), sway = (y) => Math.sin(t * 1.7 + i) * 1.5 * (y - 21) / 26;
    disc(B, X, 13, 8.4, (q, j, r) => pick(GOLDS, r > 7.4 ? 0 : 3 + (-q - j) * 0.16 + (r > 3 ? (Math.cos(Math.atan2(j, q) * 8) > 0 ? 0.7 : -0.7) : 0)));
    for (let y = 21; y < 30; y++) B.set(X + sway(y), y, GOLDS[(y & 1) + 2]);
    for (let y = 30; y < 47; y++) { const n = y < 35 ? 3 : 4; for (let q = -n; q <= n; q++) B.set(X + q + sway(y), y, pick(GOLDS, y < 35 ? 3.6 - q * 0.4 : (q & 1 ? 3.6 : 1.6) - q * 0.2)); }
  }
  // La corniche dorée, un rang de perles.
  for (let x = 0; x < w; x++) for (let y = 0; y < 8; y++) { const b = x % 7 - 3; B.set(x, y, y === 0 ? GOLDS[4] : y === 7 ? GOLDS[0] : Math.hypot(b, y - 4) < 3 ? pick(GOLDS, 3.6 - b * 0.4 - (y - 4) * 0.5) : GOLDS[1]); }
  // La coquille d'or, l'ancre au milieu.
  const cy = 28;
  for (let j = -27; j <= 27; j++) for (let q = -34; q <= 34; q++) {
    const r = Math.hypot(q / 1.2, j), rib = Math.abs(Math.cos(Math.atan2(j, q) * 7)), lobe = 25 + rib * 2.4;
    if (r <= lobe) B.set(CX + q, cy + j, r > lobe - 1.4 ? GOLDS[0] : r > 19 ? pick(GOLDS, 2.9 - (q * 0.6 + j) * 0.05 + (rib - 0.5) * 2.2) : r > 17.4 ? GOLDS[r > 18.4 ? 4 : 1] : NIGHT[j < -4 ? 0 : 1]);
  }
  anchor(B, CX, cy - 14, 28, GOLDS);
  B.shadow();
  B.flush();
  const s = (t * 0.22) % 1; // un reflet passe sur la coquille
  if (s < 0.4) shine(g, CX - 30 + s * 150, cy - 6, 9, 20, '#fff6d0', 0.5 * Math.sin(s / 0.4 * Math.PI));
}
