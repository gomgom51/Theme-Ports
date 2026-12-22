// Quelques événements en grand écran (bigfilm.js, choix du propriétaire 2026-12-22) : la tempête, le naufrage ; et les annonces
// du monde refaites de zéro : panne de raffineries, récession, grève.
import { hash, clamp01, ease, R, puff } from './pixel.js';
import { GW, GH, smooth, span, keep, sheet, bigFilm, grad, shine, orb, starry, bank, swell, calm, path, mirror, vessel, tint, rim, sail, human, cloth, downpour, lattice, wire, crane, crateBox, bollard, frame } from './bigfilm.js';
import { blaze, plume, embers } from './fireart.js';

// Un navire du monde (à personne de la partie) : coque sans couleur de compagnie, sans emblème.
const world = (type, color, seed, wear = 0.2) => ({ type, art: type, name: '', wear, dmg: 0, laden: true, color, seed, logo: null });
// L'éclair : une ligne brisée et ses branches, deux battements.
function bolt(g, x, y0, y1, seed) { let px = x, py = y0; for (let i = 0; py < y1; i++) { const nx = px + (hash(i, seed) % 25) - 12, ny = py + 8 + hash(i, seed + 1) % 10; for (const d of [-1, 0, 1]) wire(g, px + d, py, nx + d, ny, d ? '#b8c8ff' : '#ffffff'); if (hash(i, seed + 2) % 4 === 0) { let bx = nx, by = ny; for (let j = 0; j < 5; j++) { const cx = bx + (hash(j + i, seed + 3) % 21) - 10, cy = by + 7; wire(g, bx, by, cx, cy, '#a8b8f0'); bx = cx; by = cy; } } px = nx; py = ny; } }
const strike = (t, times) => { let f = 0; for (const s of times) { const d = t - s; if (d >= 0 && d < 0.45) f = Math.max(f, d < 0.07 || (d > 0.14 && d < 0.22) ? 1 : (0.45 - d) * 1.3); } return Math.min(1, f); };

// ---------- La tempête : le navire gravit des vagues plus hautes que lui ----------
const BOLTS = [1.6, 4.9, 8.3];
export const paintBigStorm = bigFilm((g, t, o) => {
  const f = clamp01(((o.force ?? 12) - 8) / 4), fl = f >= 0.5 ? strike(t % 10, BOLTS) : 0, amp = 22 + 20 * f, w = 1.05; // la boucle tombe juste : tout tourne en 6 ou 12 s
  g.drawImage(grad(f >= 0.5 ? ['#080c18', '#101828', '#1c283c', '#2c3c50', '#44566a'] : ['#39434f', '#4a5662', '#5e6a74', '#76828a', '#8e989c'], GW, 230), 0, 0); if (fl) { g.globalAlpha = fl * 0.8; g.drawImage(grad(['#4a5a90', '#7484b8', '#a8b4dc', '#d4dcf4'], GW, 230), 0, 0); g.globalAlpha = 1; }
  const NC = f >= 0.5 ? ['#4e5c74', '#2c384c', '#1c2434', '#121824'] : ['#98a2aa', '#6c7882', '#525e68', '#414b55'], LC = ['#f0f4ff', '#a8b4dc', '#5c6894', '#343e60'];
  if (fl > 0.5) bolt(g, [430, 150, 520][Math.floor((t % 10) / 3.4)] ?? 430, 30, 190, 7 + Math.floor((t % 10) / 3.4));
  [[131, 620, 130, 0, -52, 16], [137, 620, 130, 560, -46, 16], [139, 560, 104, 260, -8, 34], [149, 560, 104, 820, 0, 34]].forEach(([s, cw, ch, x, y, sp]) => { const px = Math.round((((x - t * sp) % 1120) + 1120) % 1120 - 520); g.drawImage(bank(s, cw, ch, fl > 0.4 ? LC : NC, { n: 40, below: fl > 0.4 }), px, y); });
  downpour(g, t, 160, { a: 0.3, c: '#90a4bc', slant: 0.8, speed: 520, len: 11 });
  const col = f >= 0.5 ? ['#223c54', '#4a708c', '#1b3248', '#40647f', '#152a3d', '#365a74', '#0e1d2c', '#28485f'] : ['#3c5260', '#5e7886', '#324856', '#54707e', '#283c4a', '#486472', '#1e303c', '#3a5462'], crest = fl > 0.4 ? '#ffffff' : '#c4d6e2';
  const wave = (len, sp, seed) => (x) => { const p = x / len + t * sp + seed; return Math.sin(p + 0.45 * Math.sin(p)) * 0.86 + Math.sin(x / (len * 0.23) + t * sp * 2 + seed) * 0.14; }; // la face raide sous le vent
  const lay = (y, k, len, sp, seed, i, foam) => swell(g, t, y, { amp: amp * k, len, sp, seed, body: col[i * 2], top: col[i * 2 + 1], crest, foam, deep: 200, shape: wave(len, sp, seed) });
  // moutons : l'écume croule des crêtes et file en longues traînées sur la pente
  const caps = (y, k, len, sp, seed, i, n) => { const S = wave(len, sp, seed), at = (x) => y - S(x) * amp * k; for (let x = -10; x < GW + 10; x += 2) { const a = S(x); if (a < 0.5) continue; const q = (a - 0.5) * 2, h = 1 + Math.round(q * (3 + (hash(x >> 2, Math.floor(t * 5)) % 5))); R(g, x, at(x) - 1, 2, h, crest); if (hash(x, Math.floor(t * 9)) % 5 === 0) R(g, x + 3 + hash(x, 4) % 14, at(x) - 3 - hash(x, 5) % 7, 2, 1, crest); } for (let j = 0; j < n; j++) { const x = (((hash(j, seed * 9 + 1) % 720) - t * sp * len * (0.8 + (j % 3) * 0.1)) % 720 + 720) % 720 - 60, d = 7 + hash(j, seed * 9 + 2) % 60, L = 10 + hash(j, 3) % 26, c = j % 3 ? col[i * 2 + 1] : j % 2 ? '#5c7a90' : '#7c98ac'; for (let z = 0; z < L; z += 2) R(g, x + z, at(x + z) + d + z * 0.12, 2, 1, c); } };
  lay(196, 0.6, 58, w * 1, 0.4, 0, 0.34); caps(196, 0.6, 58, w, 0.4, 0, 30); lay(214, 0.85, 82, w, 2.2, 1, 0.3); caps(214, 0.85, 82, w, 2.2, 1, 40);
  // le navire se pose sur sa vague : droite des moindres carrés sous la coque
  const v = vessel(o, 0, 330), cx = 292, half = v.len / 2, S = wave(112, w, 4), y0 = 246, surf = (x) => y0 - S(x) * amp * 1.15; let n = 0, su = 0, sv = 0, suu = 0, suv = 0; for (let u = -half; u <= half; u += 4) { const q = surf(cx + u); n++; su += u; sv += q; suu += u * u; suv += u * q; } const slope = (suv - su * sv / n) / (suu - su * su / n), wl = sv / n + 7, pit = Math.atan(slope), bx = cx + half;
  const im = f >= 0.5 ? tint(v.img, v.key, fl > 0.4 ? '#c0ccf4' : '#5c6e94', fl > 0.4 ? 0.4 : 0.82) : tint(v.img, v.key, '#a8b4bc', 0.5); sail(g, v, bx, wl, { img: im, pitch: pit });
  const at = (f0, h = 0) => [bx + v.x(f0), wl + v.deck(f0) + Math.round(Math.tan(pit) * (v.x(f0) + half)) - h];
  if (v.bridge && f >= 0.5) { const lx = bx + v.bridge.x, ly = wl + v.bridge.y + Math.tan(pit) * (v.bridge.x + half); R(g, bx + v.bridge.x1 + 2, ly + 5, v.bridge.x2 - v.bridge.x1 - 4, 2, '#ffe6a0'); shine(g, lx, ly + 5, 40, 26, '#ffc860', 0.6); const [ax, ay] = [bx + v.bridge.x2, ly + 2]; g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 240; i += 2) { g.globalAlpha = 0.14 * (1 - i / 240); R(g, ax + i, ay + i * (Math.tan(pit) + 0.1) - i * 0.07, 2, 3 + i * 0.16, '#fff0c0'); } g.restore(); } // le projecteur fouille la nuit
  const [fx, fy] = at(0.98, 6); R(g, fx, fy - 6, 2, 2, '#ffffff'); if (f >= 0.5) shine(g, fx, fy - 5, 16, 16, '#fff4d0', 0.7);
  if (o.variant === 'boxes' && t < 3) for (let i = 0; i < 4; i++) { const k = span(t, 0.7 + i * 0.3, 2.2 + i * 0.3); if (k <= 0 || k >= 1) continue; const [x, y] = at(0.5 - i * 0.06, 34); crateBox(g, x - k * (50 + i * 16), y - Math.sin(k * Math.PI) * 26 + k * k * 78, 20, 9, ['#c0392b', '#d4ac0d', '#2e86c1', '#3d8b4a'][i]); } // des conteneurs arrachés
  if (o.variant === 'cargo' && t > 0.5 && t < 3.6) { // cargaison avariée : une lame s'abat sur le pont et le balaie
    const k = (t - 0.5) / 3.1, up = Math.sin(Math.min(1, k * 1.5) * Math.PI) * 58, run = smooth(k * 1.3);
    for (let i = 0; i < 34; i++) { const u = (hash(i, 44) % 100) / 100, w = (hash(i, 45) % 100) / 100, [x, y] = at(0.93 - run * 0.52 - u * 0.3, 0), q = clamp01(k * 1.15 - w * 0.2); puff(g, x - q * 18, y - up * (0.15 + w * 0.95) * (0.5 + 0.5 * Math.sin(u * Math.PI)), 5 + (i % 5) * 1.6 + q * 7, i % 3 ? '#c4d6e4' : '#8fb0c8', '#ffffff', 0.12 + q * 0.95); }
    for (let i = 0; i < 150; i++) { const u = (hash(i, 41) % 100) / 100, w = (hash(i, 42) % 100) / 100, [x, y] = at(0.94 - run * 0.56 - u * 0.36, 0); R(g, x, y - up * (0.5 + w * 1.1) * Math.sin(u * Math.PI) + k * k * 30 * w, 1 + i % 3, 1 + i % 2, i % 3 ? '#e8f0f8' : '#a9c4e0'); }
    for (let i = 0; i < 46; i++) { const f = 0.18 + (hash(i, 43) % 72) / 100, [x, y] = at(f, 0), q = (t * 1.6 + i / 46) % 1; if (k > 0.3) R(g, x, y + 3 + q * 26, 2, 6, q < 0.7 ? '#cfe0ec' : '#7c9cb4'); } // l'eau ressort par les dalots
  }
  lay(y0 + 12, 1.15, 112, w, 4, 2, 0.28); caps(y0 + 12, 1.15, 112, w, 4, 2, 70);
  // l'étrave qui plonge soulève une gerbe
  const hit = smooth(span(slope, -0.02, 0.16)); for (let i = 0; i < 170; i++) { const q = (t * 1.1 + i / 170) % 1, h = (hash(i, 61) % 100) / 100, dir = i % 3 ? 1 : -1, x = bx - 6 + dir * q * (22 + h * 56) - q * 30, y = wl + Math.tan(pit) * half - 2 - Math.sin(q * Math.PI * 0.9) * (18 + h * 74) * (0.25 + hit); if (h < 0.3 + hit) R(g, x, y, 1 + (i % 3 === 0) + (h > 0.8), 1 + i % 2, i % 4 ? '#dce8f0' : '#ffffff'); } for (let i = 0; i < 9; i++) { const q = (t * 0.9 + i / 9) % 1; puff(g, bx - 10 + (i % 3 - 1) * 26 * q - q * 24, wl + Math.tan(pit) * half - q * 46 * (0.3 + hit), 4 + q * 13, '#c8d8e4', null, 0.45 + q * 0.5 + (1 - hit) * 0.3); }
  for (let i = 0; i < 46; i++) { const q = (t * 0.8 + i / 46) % 1; R(g, bx - q * v.len * 0.9, at(1 - q * 0.9)[1] + 1 + (i % 3) * 3, 5 - q * 3, 1, q < 0.3 + hit * 0.5 ? '#e4eef4' : 'rgba(0,0,0,0)'); } // l'eau court sur le pont
  lay(292, 1.3, 150, w, 0.8, 3, 0.24); caps(292, 1.3, 150, w, 0.8, 3, 60);
  for (let i = 0; i < 90; i++) { const x = ((hash(i, 81) % 700) - t * 210 * (1 + i % 3 * 0.2) + 7e4) % 700 - 50, y = 190 + hash(i, 82) % 130; R(g, x, y, 4 + i % 5, 1, 'rgba(210,224,236,0.5)'); } // les embruns arrachés aux crêtes
  downpour(g, t + 3, 190, { a: 0.5, c: '#c8d8e8', slant: 0.8, speed: 720, len: 17 }); if (fl > 0.6) { g.globalAlpha = (fl - 0.6) * 0.5; R(g, 0, 0, GW, GH, '#dfe6ff'); g.globalAlpha = 1; }
  frame(g, 0.6);
});

// ---------- Le naufrage : la poupe s'enfonce, les lumières meurent, l'hélicoptère remonte l'équipage ----------
function chopper(g, x, y, t) { // de profil, nez à droite, ses pales
  R(g, x - 20, y - 6, 36, 14, '#d8482c'); R(g, x + 16, y - 3, 6, 10, '#d8482c'); R(g, x + 8, y - 5, 13, 8, '#bfe0f0'); R(g, x + 8, y - 5, 13, 1, '#f0faff'); R(g, x - 20, y + 2, 36, 2, '#f4f0e4'); R(g, x - 20, y + 6, 40, 2, '#8e2a1a'); R(g, x - 52, y - 4, 34, 5, '#b83a22'); R(g, x - 56, y - 14, 6, 14, '#d8482c'); R(g, x - 4, y - 12, 8, 6, '#5a2018'); R(g, x - 1, y - 16, 2, 5, '#2a2a30'); R(g, x - 14, y + 11, 32, 2, '#2a2a30'); R(g, x - 8, y + 8, 2, 4, '#2a2a30'); R(g, x + 10, y + 8, 2, 4, '#2a2a30'); R(g, x - 6, y - 4, 9, 11, '#3a1410');
  const s = Math.abs(Math.sin(t * 31)); R(g, x - 46 * s, y - 17, 92 * s, 1, 'rgba(220,230,240,0.9)'); R(g, x - 46, y - 17, 92, 1, 'rgba(200,214,230,0.35)'); const q = Math.abs(Math.sin(t * 37)) * 9; R(g, x - 54, y - 12 - q, 1, 2 * q, '#d8e0e8'); if (Math.floor(t * 2) % 2) { R(g, x - 55, y - 16, 2, 2, '#ff5040'); shine(g, x - 54, y - 15, 14, 14, '#ff3020', 0.7); }
}
export const paintBigSunk = bigFilm((g, t, o) => {
  const p = smooth(span(t, 0.6, 10.5)), dead = t > 4.2, cam = Math.round((1 - smooth(t / 3)) * 26);
  g.drawImage(grad(['#070a16', '#0d1426', '#182238', '#26324a', '#3a465c'], GW, 250), 0, 0); g.save(); g.translate(0, cam);
  const NC = ['#5a6884', '#303c54', '#1e283c', '#141b2a']; g.drawImage(bank(151, 520, 100, NC, { n: 36 }), Math.round(-60 - t * 4), -30); g.drawImage(bank(153, 480, 90, NC, { n: 36 }), Math.round(260 - t * 5), -14); shine(g, 470, 60, 120, 70, '#8a9cc8', 0.4);
  const sw = { crest: '#a8bcd4', foam: 0.22 }; swell(g, t, 206, { ...sw, amp: 5, len: 60, seed: 1, body: '#1c2c44', top: '#34496a', deep: 60 });
  const v = vessel(o, 0, 340), pit = -Math.atan(0.46 * ease(span(t, 0.6, 7))), bx = 500 - p * 26, half = v.len / 2, wl = 232 + 6 * p + 40 * smooth(span(t, 1, 7)) + 170 * span(t, 6.6, 12.5) ** 1.6, im = tint(v.img, v.key, '#5a6a94', 0.84), flick = !dead && !(t > 2.8 && Math.floor(t * 13) % 3 === 0);
  swell(g, t, 222, { ...sw, amp: 6, len: 74, seed: 2, body: '#18263c', top: '#2e4260', deep: 60 });
  if (t < 12.4) {
    sail(g, v, bx, wl, { img: im, pitch: pit }); const lift = (x) => wl + Math.tan(pit) * (x + half);
    if (flick) { if (v.bridge) { R(g, bx + v.bridge.x1 + 2, lift(v.bridge.x) + v.bridge.y + 5, v.bridge.x2 - v.bridge.x1 - 4, 2, '#ffe6a0'); shine(g, bx + v.bridge.x, lift(v.bridge.x) + v.bridge.y + 6, 44, 30, '#ffc860', 0.7); } for (let i = 0; i < 12; i++) { const x = v.x(0.08 + i * 0.08); R(g, bx + x, lift(x) + v.deck(0.08 + i * 0.08) + 4, 2, 2, '#ffd98a'); } }
    const [ex, ey] = [bx + v.x(0.99), lift(v.x(0.99)) + v.deck(0.99)]; if (Math.floor(t * 1.6) % 2) { R(g, ex, ey - 9, 2, 2, '#ff6a50'); shine(g, ex, ey - 8, 26, 26, '#ff3a28', 0.7); } // le feu de détresse, à l'étrave
    for (let i = 0; i < 40; i++) { const f = (hash(i, 7) % 100) / 100, x = v.x(f), q = (t * 1.2 + i / 40) % 1, y = lift(x) + v.deck(f) + 4 + q * 30; if (p > 0.15 && y < 240) R(g, bx + x, y, 1, 3, 'rgba(190,212,236,0.6)'); } // l'eau ruisselle des dalots
  }
  swell(g, t, 240, { ...sw, amp: 7, len: 88, seed: 3, body: '#142136', top: '#283c58', deep: 110 });
  // là où la coque disparaît, la mer bout
  const cut = clamp01(1 - (wl - 200) / 220), boil = span(t, 3, 6) * (1 - span(t, 13, 16.5)), mx = bx - v.len * (0.75 - 0.5 * span(t, 6, 12)); if (boil > 0) { for (let i = 0; i < 90; i++) { const q = (t * 1.1 + i / 90) % 1, h = (hash(i, 9) % 100) / 100; R(g, mx + (h - 0.5) * (90 + 120 * cut), 241 - Math.sin(q * Math.PI) * (6 + (i % 7) * 4) * boil + 4, 2 + i % 2, 1 + i % 2, i % 3 ? '#b4c8de' : '#ffffff'); } for (let i = 0; i < 8; i++) { const q = (t * 0.7 + i / 8) % 1; puff(g, mx + (i - 4) * 16, 240 - q * 26 * boil, 5 + q * 9, '#8ea4c0', null, 0.5 + q * 0.5); } }
  swell(g, t, 262, { ...sw, amp: 9, len: 112, seed: 4, body: '#101a2c', top: '#223450', deep: 90 });
  // le canot, ceux qu'on remonte un à un
  const rx = 150, ry = 268 + Math.sin(t * 1.3) * 4, hx = -90 + smooth(span(t, 0.5, 4)) * 226 + smooth(span(t, 17.8, 23)) * 560 + Math.sin(t * 0.9) * 5, hy = 62 + Math.sin(t * 1.4) * 3, on = t > 3.4 && t < 17.8; // les quatre remontés, l'hélicoptère s'en va
  g.save(); g.globalCompositeOperation = 'lighter'; const tx = on ? rx : hx + 40; for (let y = hy + 10; y < 282; y += 2) { const k = (y - hy) / (282 - hy), x = hx + 12 + (tx - hx - 12) * k, w = 5 + k * 58; g.globalAlpha = 0.2 * (1 - k * 0.5); R(g, x - w / 2, y, w, 2, '#e8f0ff'); g.globalAlpha = 0.12; R(g, x - w * 0.28, y, w * 0.56, 2, '#ffffff'); } g.restore(); shine(g, tx, 280, 72, 14, '#e0ecff', 0.8); path(g, t, tx, 274, 300, 30, 54, ['#ffffff', '#c8dcf4', '#8aa8cc'], 0.6, 5);
  R(g, rx - 24, ry, 48, 7, '#f07c1f'); R(g, rx - 27, ry - 3, 54, 5, '#ff9a3c'); R(g, rx - 27, ry - 3, 54, 1, '#ffd0a0'); R(g, rx - 22, ry + 6, 44, 2, '#8a3e10'); const up = on ? ((t - 3.4) / 3.6) % 1 : 0, gone = Math.floor(Math.max(0, t - 3.4) / 3.6); for (let i = 0; i < 4 - gone - (up > 0.08 ? 1 : 0); i++) human(g, rx - 16 + i * 11, ry + 2, { k: i, coat: '#f07c1f', legs: '#c85a10', hat: 'helmet', hatC: '#ffd040', arms: [2.5 + Math.sin(t * 5 + i) * 0.4, 0.4], rimC: '#fff4e0' });
  if (on) { const y = ry - 6 - (ry - hy - 24) * smooth(up * 1.1), sx = rx + (hx - rx) * smooth(up) + Math.sin(t * 2.1) * 3 * up; wire(g, hx - 2, hy + 6, sx, y - 18, '#d8e0e8'); human(g, sx, y + 6, { k: gone, coat: '#f07c1f', legs: '#c85a10', hat: 'helmet', hatC: '#ffd040', arms: [2.9, 2.9], rimC: '#ffffff' }); }
  chopper(g, hx, hy, t);
  if (on) for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, q = (t * 1.2 + i / 40) % 1; R(g, rx + Math.cos(a) * (30 + q * 54), 281 + Math.sin(a) * (4 + q * 9), 4, 1, `rgba(220,234,248,${(0.8 * (1 - q)).toFixed(2)})`); } // le souffle des pales sur l'eau
  g.restore(); swell(g, t, 306, { ...sw, amp: 11, len: 150, seed: 5, body: '#0a121f', top: '#1a2a42', deep: 60 });
  if (t > 11.5) { const k = smooth(span(t, 11.5, 13)), bxx = 392 + Math.sin(t * 0.7) * 6, by = 300 + (1 - k) * 22 + Math.sin(t * 1.3) * 5; for (let a = 0; a < 64; a++) for (let r = 0; r < 4; r++) R(g, bxx + Math.cos(a * 0.0982) * (13 - r), by + Math.sin(a * 0.0982) * (6 - r * 0.7), 2, 2, Math.floor(a / 8) % 2 ? '#f4f0e8' : '#e0502c'); shine(g, bxx, by, 46, 20, '#c8dcff', 0.5); R(g, bxx - 18, by + 5, 36, 6, '#0a121f'); R(g, bxx - 18, by + 5, 36, 1, '#5a7698'); } // il ne reste qu'une bouée
  downpour(g, t, 170, { a: 0.35, c: '#a8bcd8', slant: 0.45, speed: 480 }); frame(g, 0.65);
});

// ---------- Incendie : la caméra descend du ciel sur le navire en feu ; un fût saute, trois lances en viennent à bout ----------
// Le navire de nuit, et le même éclairé par le feu : le second n'apparaît que dans la lueur (un masque en paliers).
const lit = sheet(1, 1, () => {}), half = sheet(1, 1, () => {});
const halo = (rx, ry) => keep(`fire-halo${rx}|${ry}`, () => sheet(rx * 2, ry * 2, (q) => shine(q, rx, ry, rx, ry, '#ffffff', 1, 'source-over')));
function burning(v, lights) {
  const w = v.img.width, h = v.img.height; for (const c of [lit, half]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const a = lit.getContext('2d'), b = half.getContext('2d'); a.globalAlpha = 1; a.clearRect(0, 0, w, h); a.drawImage(tint(v.img, v.key, '#3b4778', 1), 0, 0);
  for (const [x, y, rx, ry, c, k, force] of lights) { if (k <= 0.02) continue; b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, w, h); b.drawImage(halo(rx, ry), Math.round(x - rx), Math.round(y - ry)); b.globalCompositeOperation = 'source-in'; b.drawImage(tint(v.img, v.key, c, force), 0, 0); for (let m = k; m > 0; m--) { a.globalAlpha = Math.min(1, m); a.drawImage(half, 0, 0); } }
  return lit;
}
const jet = (g, t, x0, y0, x1, y1, h, on, seed) => { for (let i = 0; i < 150; i++) { const k = (t * 1.15 + i / 150 + (hash(i, seed) % 30) / 900) % 1, u = (hash(i, seed + 1) % 100) / 100 - 0.5; if (k < on) R(g, x0 + (x1 - x0) * k + u * k * 10, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * h + u * k * 12, i % 3 ? 2 : 1, i % 4 ? 1 : 2, i % 4 === 0 ? '#ffffff' : i % 2 ? '#c4e0f2' : '#86b4d6'); } };
export const paintBigFire = bigFilm((g, t, o) => {
  const BANG = 4.6, SEA = 206, out = smooth(span(t, 6.2, 9.8)), blast = t > BANG ? Math.exp(-(t - BANG) * 1.6) : 0, I = (0.72 + 0.28 * clamp01((t - BANG) * 3) - out * 0.86) * (1 + Math.sin(t * 13) * 0.05 + Math.sin(t * 21.7) * 0.05 + Math.sin(t * 5.1) * 0.05) + blast * 0.5;
  const cam = Math.round((1 - smooth(span(t, 0.4, 3.4))) * 190), sh = blast > 0.12 ? Math.round(Math.sin(t * 70) * blast * 5) : 0, NC = ['#6a6a94', '#34335a', '#282848', '#1e1f3a'];
  g.save(); g.translate(0, Math.round(cam * 0.95) - 204); g.drawImage(grad(['#080a16', '#0d1024', '#151733', '#211e42', '#30264c', '#432e52', '#583852'], GW, 460, 1.25), 0, 0); starry(g, t, 210, GW, 360); shine(g, 146, 92, 70, 60, '#8a90d0', 0.5); orb(g, 146, 92, 18, '#f8f1d4', '#e4dcbc'); for (const [a, b, r] of [[-6, -5, 3], [5, 3, 4], [-3, 8, 2], [8, -8, 2]]) orb(g, 146 + a, 92 + b, r, '#d6cfae'); g.restore();
  [[31, -60, 40, 3, 0.8], [47, 330, 0, 2, 0.72], [58, 180, -90, 4, 0.85]].forEach(([s, x, y, sp, k]) => g.drawImage(bank(s, 360, 64, NC), Math.round(x + t * sp), Math.round(y + cam * k)));
  g.save(); g.translate(sh, cam + (sh >> 1));
  const v = vessel(o, 0, 424), pit = Math.sin(t * 0.95 + 1.1) * 0.011, wl = 246 + Math.round(Math.sin(t * 0.95) * 4), bx = Math.round(Math.min(560, 312 + v.len / 2) - smooth(t / 11) * 10), X = (f) => bx + v.x(f), Y = (f) => Math.round(wl + v.deck(f) + Math.tan(pit) * (v.x(f) + v.len / 2)), fx = X(0.6), dk = Y(0.6), light = (k, reach = 150) => ({ x: fx, reach, k: k * I, c: '#ff8a30', hot: '#ffd9a0' });
  shine(g, fx + 30, dk - 40, 320, 230, '#d2461a', 0.5 * I); shine(g, fx, SEA, 330, 60, '#ff7a28', 0.3 * I);
  for (let y = SEA; y < 250; y++) R(g, -12, y, GW + 24, 1, (y - SEA) % 9 > 5 ? '#141c36' : '#121930'); for (let i = 0; i < 90; i++) { const y = SEA + 1 + hash(i, 21) % 26, x = (hash(i, 22) % (GW + 40) + t * (3 + (y - SEA) * 0.3)) % (GW + 40) - 20; R(g, x, y, 3 + hash(i, 23) % 9, 1, Math.abs(x - fx) < 120 * I ? '#c8682c' : Math.abs(x - 146) < 26 ? '#b9b8c4' : '#2c3a62'); }
  swell(g, t, 228, { amp: 5, len: 46, body: '#111a33', top: '#263763', crest: '#56689a', light: light(0.9), seed: 1 }); swell(g, t, 238, { amp: 7, len: 62, sp: 0.8, body: '#0f172e', top: '#28396a', crest: '#62759f', light: light(0.8), seed: 2 });
  plume(g, fx + 4, dk - 26, t + 30, { n: 96, life: 6.5, wind: 27, rise: 44, r0: 9, r1: 42, heat: Math.min(1, I), spread: 58, rough: 0.8, whites: ['#aab3c4', '#7a849c', '#4a5272', '#2c3154'], white: out * 0.8, dark: ['#42201a', '#2a1f26', '#1c1b28', '#141626'] });
  sail(g, v, bx, wl, { pitch: pit, img: burning(v, [[fx - bx - v.ox, dk - wl - v.oy - 14, 250, 150, '#ffa04a', 1.55 * I, 0.85], ...(v.bridge ? [[v.bridge.x - v.ox, v.bridge.y - v.oy + 22, 52, 60, '#ffe2b0', 0.55, 0.3]] : [])]) }); shine(g, fx, dk - 10, 150, 80, '#ff6a1c', 0.34 * I);
  for (const [d, w, h, k] of [[-34, 26, 34, 4], [26, 34, 44, 7], [-6, 46, 78, 1], [12, 24, 60, 9], [50, 18, 22, 12]]) blaze(g, fx + d * (0.5 + I * 0.5), dk + 3, t + k, w * (0.45 + I * 0.55), h * I, k); embers(g, fx, dk - 30, t, 110, { k: 0.25 + I * 0.75, rise: 210, wind: 150, life: 3.4 });
  if (t > BANG && t < BANG + 1.5) { // un fût saute
    const k = (t - BANG) / 1.5, e = ease(k * 1.4); if (k < 0.09) { g.globalAlpha = 0.8; R(g, -10, -cam - 10, GW + 20, GH + 20, '#fff4d6'); g.globalAlpha = 1; }
    for (let i = 0; i < 74; i++) { const a = -Math.PI * (0.03 + 0.94 * ((hash(i, 5) % 100) / 100)), q = 0.25 + (hash(i, 7) % 100) / 110, kk = clamp01(k * 1.15 + ((hash(i, 6) % 100) / 100 - 0.5) * 0.2 + q * 0.22), r = (5 + 13 * e) * (0.5 + (hash(i, 12) % 100) / 90) * (1 - k * 0.3), n = Math.min(4, Math.floor(kk * 6)); puff(g, fx + Math.cos(a) * 104 * e * q, dk - 14 + Math.sin(a) * 118 * e * q - k * 16, r, ['#ffd24a', '#ff9a30', '#e0561e', '#7a2e1c', '#33211f'][n], ['#fff6c8', '#ffd24a', '#ff9a3a', '#e0561e', '#8a3a20'][n], Math.max(0, kk * 1.6 - 0.75)); }
    for (let i = 0; i < 34; i++) { const a = -Math.PI * (hash(i, 8) % 100) / 100, s = 120 + hash(i, 9) % 170, q = k * 1.5; R(g, fx + Math.cos(a) * s * q, dk - 14 + Math.sin(a) * s * q + 150 * q * q, i % 3 ? 2 : 4, i % 3 ? 2 : 3, i % 3 ? '#ffb040' : '#1a1416'); }
  }
  const on = span(t, 5.6, 6.3), posts = [[0.34, 1, 58, 1], [0.42, 1, 44, 3], [0.86, -1, 52, 4]]; posts.forEach(([f, d, h, k], i) => { human(g, X(f), Y(f) + 1, { k, coat: '#e0982f', legs: '#4a3520', hat: 'helmet', hatC: '#f0d83a', arms: d > 0 ? [0.5, 1.4] : [1.4, 0.5], rimC: '#ffb060', side: d }); if (on > 0) jet(g, t + i * 0.3, X(f) + d * 10, Y(f) - 13, fx - d * 14, dk - 8, h, on, 40 + i * 3); });
  if (on > 0) for (let i = 0; i < 24; i++) { const k = (t * 0.5 + i / 24) % 1; puff(g, fx - 34 + hash(i, 3) % 70 + k * 30, dk - 4 - k * 80, 4 + k * 20 * on, '#c3ccd6', '#ffe0c0', 0.3 + k * 0.7 + 0.3 * (1 - on)); } // la vapeur
  swell(g, t, 254, { amp: 9, len: 74, sp: 0.95, body: '#101a34', top: '#30457a', crest: '#93a8cc', light: light(1.1, 190), seed: 3 }); swell(g, t, 276, { amp: 13, len: 96, sp: 1.05, body: '#0d152b', top: '#293c6e', crest: '#7f95bf', light: light(0.9, 210), seed: 4, foam: 0.26 }); swell(g, t, 304, { amp: 17, len: 128, sp: 1.2, body: '#0a1022', top: '#22325e', crest: '#6a80ac', light: light(0.55, 230), seed: 5, foam: 0.22, deep: 250 }); shine(g, fx, 286, 250, 50, '#ff7a28', 0.24 * I);
  g.restore(); frame(g, 0.6, Math.round(30 * smooth(t / 0.6) * (1 - smooth(span(t, 9.2, 10.1)))));
});

// ---------- Panne de raffineries : la ville de lumières saute, puis s'éteint tour après tour ----------
const PLANT = () => keep('ref-plant', () => {
  const L = [], lamp = (x, y, c = '#ffd98a') => L.push([x, y, c]);
  const img = sheet(GW, 210, (q) => {
    const B = 206, C = '#1a2236', D = '#111828', E = '#33405e', col = (x, w, h) => { R(q, x, B - h, w, h, C); R(q, x, B - h, 2, h, E); R(q, x + w - 3, B - h, 3, h, D); R(q, x + 1, B - h - 3, w - 2, 3, C); R(q, x + 3, B - h - 5, w - 6, 2, C); for (let y = B - h + 10; y < B - 6; y += 17) { R(q, x - 4, y, w + 8, 1, E); R(q, x - 4, y - 5, 1, 5, E); R(q, x + w + 3, y - 5, 1, 5, E); lamp(x - 4, y - 7); lamp(x + w + 3, y - 7, '#fff2c8'); if ((y / 17 | 0) % 2) lamp(x + w / 2, y - 3, '#ffb860'); } lamp(x + w / 2 - 1, B - h - 8, '#ff5040'); };
    for (let x = 0; x < GW; x += 2) R(q, x, 200 - (hash(x >> 4, 3) % 10), 2, 10, '#121a2c');
    for (const [x, w, h] of [[92, 14, 118], [116, 18, 156], [144, 12, 96], [168, 22, 132], [310, 16, 146], [336, 12, 104], [356, 20, 124]]) col(x, w, h);
    for (const [x, h] of [[206, 92], [232, 92], [258, 92]]) { R(q, x, B - h, 18, h, D); for (let y = B - h; y < B; y += 12) { R(q, x, y, 18, 1, E); wire(q, x, y, x + 18, y + 12, '#26314c'); } lamp(x, B - h - 2); lamp(x + 17, B - h - 2); lamp(x + 8, B - 40, '#ffb860'); } // les fours et leurs charpentes
    for (const [x, y, r] of [[424, 176, 17], [466, 176, 17], [508, 176, 17]]) { orb(q, x, y, r, C, E); R(q, x - 6, y - 10, 6, 3, '#4a5a80'); for (const d of [-13, 0, 12]) R(q, x + d, y + 8, 2, B - y - 8, E); lamp(x, y - r - 3); } // les sphères de gaz
    for (const [x, w, h] of [[20, 58, 34], [532, 62, 38]]) { R(q, x, B - h, w, h, C); R(q, x, B - h, w, 2, E); R(q, x + w - 6, B - h, 6, h, D); for (let i = 0; i < w; i += 14) lamp(x + i + 4, B - h - 3); wire(q, x + 6, B, x + w - 12, B - h, E); }
    for (const y of [B - 52, B - 46, B - 22]) { R(q, 78, y, 330, 3, C); R(q, 78, y, 330, 1, E); } for (let x = 84; x < 400; x += 22) { R(q, x, B - 52, 2, 52, D); lamp(x, B - 56, x % 4 ? '#ffd98a' : '#fff2c8'); } // les tuyauteries sur leurs ponts
    R(q, 0, B - 2, GW, 6, '#0c1220'); for (let x = 6; x < GW; x += 19) lamp(x, B - 6, '#ffc870');
  });
  return { img, L };
});
export const paintBigRefinery = bigFilm((g, t) => {
  const T0 = 2, X = 236, HY = 214, e = t - T0, hot = e > 0 ? Math.max(0.42 + 0.06 * Math.sin(t * 9), 1.25 - e * 0.45) : 0, shake = e > 0 && e < 0.9 ? Math.round(Math.sin(e * 60) * 5 * (0.9 - e)) : 0;
  g.save(); g.translate(shake, Math.round(shake * 0.6));
  g.drawImage(grad(['#070a18', '#0d1430', '#1a2348', '#30335c', '#54446a'], GW, 220), 0, 0); starry(g, t, 90, GW, 120); shine(g, X, HY - 40, 360, 180, '#ff7a28', 0.75 * hot);
  g.drawImage(bank(161, 460, 60, ['#565a86', '#30345a', '#202444', '#161a32']), Math.round(130 + t * 2), 16);
  // la fumée, noire, rougie d'en bas
  if (e > 0.25) for (let i = 0; i < 46; i++) { const q = ((e - 0.25) * 0.11 + i / 46) % 1; if (q > (e - 0.25) * 0.24) continue; const x = X + Math.sin(i * 2.4 + t * 0.4) * (8 + q * 26) + q * q * 230, y = HY - 60 - q * 190; puff(g, x, y, 9 + q * 34, q < 0.22 ? '#7a3420' : q < 0.4 ? '#3e2420' : '#16141c', q < 0.3 ? '#c8622c' : '#2e2a38', q * 0.35); }
  const P = PLANT(), im = P.img; g.drawImage(im, 0, HY - 206); if (hot > 0) { g.globalAlpha = Math.min(1, hot * 0.75); g.drawImage(rim(im, 'ref', '#ff9a4a', 1), 0, HY - 206); g.globalAlpha = 1; }
  let n = 0; for (const [x, y, c] of P.L) { const off = T0 + 0.5 + Math.abs(x - X) / 105 + (hash(x, y) % 10) / 40; if (t > off) continue; n++; if (off - t < 0.25 && Math.floor(t * 24) % 2) continue; const yy = y + HY - 206; if (c === '#ff5040' && Math.floor(t * 1.5 + x) % 2) continue; shine(g, x + 1, yy + 1, 9, 9, c, 0.55); R(g, x, yy, 2, 2, c); }
  // la torchère : haute flamme, qui s'étouffe
  const fk = 1 - span(t, T0 + 1.6, T0 + 4.2) * 0.86; lattice(g, 398, HY, 398, 66, 8, '#26314c', '#1a2236'); R(g, 395, 62, 7, 5, '#3a4766'); blaze(g, 398, 62, t, 12 * fk + 1, 34 * fk + 2, 6, 2, 1.2); shine(g, 400, 48, 90 * fk + 14, 80 * fk + 12, '#ffa040', 0.7 * fk);
  if (e > 0) { // la boule de feu, puis l'incendie qui reste
    const k = clamp01(e / 1.5), r = 14 + 58 * ease(k); if (e < 2.4) { const yc = HY - 46 - k * 66, fade = span(e, 0.8, 2.4); for (let i = 0; i < 12; i++) puff(g, X + (hash(i, 21) % 30) - 15, HY - 8 - i * (4 + k * 2), 8 + (hash(i, 22) % 7), i % 2 ? '#e2581c' : '#ff9a28', '#ffd060', fade); [['#8a2a18', '#d8501c', 1, 0.36, 22], ['#e2581c', '#ff9a30', 0.82, 0.36, 18], ['#ff9a28', '#ffd060', 0.58, 0.34, 14], ['#ffd860', '#fff4c0', 0.3, 0.32, 9]].forEach(([c, hi, q, z, m], L) => { for (let i = 0; i < m; i++) { const a = i / m * 6.283 + L * 0.7 + (hash(i, L + 3) % 10) / 14, d = r * q * (0.72 + (hash(i, L + 7) % 10) / 26), rr = r * z * (0.7 + (hash(i, L + 11) % 10) / 16); puff(g, X + Math.cos(a) * d * 1.05, yc + Math.sin(a) * d * 0.9, rr, c, hi, clamp01(fade * (1.3 - L * 0.05)) * 0.98); } }); } // la boule, sur son pied
    if (e < 0.3) { g.globalAlpha = 1 - e / 0.3; R(g, -10, -10, GW + 20, GH + 20, '#fff4d8'); g.globalAlpha = 1; } const ring = e * 210; if (e < 1.3) for (let a = 0; a < 120; a++) { const th = a / 120 * 6.283, x = X + Math.cos(th) * ring, y = HY - 30 + Math.sin(th) * ring * 0.32; if (y < HY + 60) R(g, x, y, 3, 1, `rgba(255,220,160,${(0.6 * (1 - e / 1.3)).toFixed(2)})`); }
    for (let i = 0; i < 60; i++) { const v0 = 60 + hash(i, 3) % 120, a = -0.35 - (hash(i, 4) % 100) / 42, q = e, x = X + Math.cos(a) * v0 * q, y = HY - 60 + Math.sin(a) * v0 * q + 60 * q * q; if (q < 2.4 && y < HY + 6) { R(g, x, y, 2, 2, i % 2 ? '#ffd070' : '#ff8a30'); R(g, x - Math.cos(a) * 4, y - 4 * Math.sin(a) - q * 3, 1, 1, '#c8501c'); } } // les débris enflammés
    const b = span(e, 0.5, 2); for (const [dx, w, h] of [[0, 26, 44], [-26, 15, 26], [30, 17, 30], [66, 10, 16], [-62, 9, 14]]) blaze(g, X + dx, HY - 4, t, w * b + 1, h * b * (0.9 + 0.1 * Math.sin(t * 5 + dx)) + 1, dx + 90, 2, 1.1); shine(g, X, HY - 26, 150, 80, '#ff8a30', 0.75 * b);
  }
  // l'eau noire : elle rend tout, les lumières puis le feu
  g.drawImage(grad(['#1c2444', '#121830', '#0a0e1e', '#05070f'], GW, GH - HY + 8), 0, HY); mirror(g, t, HY, 318, { a: 0.72, squash: 1.7, amp: 1.5 }); if (hot > 0) path(g, t, X, HY + 2, GH, 34, 110, ['#ffe0a0', '#ff9a3c', '#c8501c'], 0.62 * Math.min(1, hot * 1.6), 2); for (let i = 0; i < 50; i++) { const y = HY + 4 + hash(i, 6) % 110; R(g, ((hash(i, 5) % 700) + t * 8 * (i % 2 ? 1 : -1) + 700) % 700 - 50, y, 6 + i % 14, 1, hot > 0.3 ? '#6a3c3c' : '#2e3a64'); }
  // devant, un pétrolier qui venait charger : il n'y aura rien à charger
  const v = vessel({ ships: [world('petrolier_mr', '#4a5262', 'w1')] }, 0, 420, { name: false }), bx = 560 - smooth(span(t, 0, 9)) * 26, wl = 300 + Math.sin(t * 0.8), iv = rim(tint(tint(v.img, v.key, '#1c2440', 0.95), `${v.key}k`, '#080b16', 0.6, 'source-atop'), `${v.key}k${hot > 0.3}`, hot > 0.3 ? '#ff9a4a' : '#5a6a98', -1); sail(g, v, bx, wl, { img: iv }); if (v.bridge) { R(g, bx + v.bridge.x1 + 3, wl + v.bridge.y + 6, v.bridge.x2 - v.bridge.x1 - 6, 2, '#ffe6a0'); shine(g, bx + v.bridge.x, wl + v.bridge.y + 7, 40, 26, '#ffc860', 0.6); } for (const f of [0.3, 0.62, 0.95]) { R(g, bx + v.x(f), wl + v.deck(f) - 9, 1, 9, '#0c1020'); R(g, bx + v.x(f) - 1, wl + v.deck(f) - 11, 2, 2, '#fff2c8'); shine(g, bx + v.x(f), wl + v.deck(f) - 10, 16, 16, '#ffe0a0', 0.6); }
  for (const [f, k] of [[0.72, 0], [0.76, 1], [0.82, 2]]) human(g, bx + v.x(f), wl + v.deck(f) + 1, { k, flat: '#060810', back: true, hat: k === 1 ? 'helmet' : 'bare', arms: k === 1 && e > 0.4 ? [0.2, 1.7] : [0.15, 0.15], rimC: hot > 0.3 ? '#ffb060' : null, side: -1 }); // l'équipage regarde
  swell(g, t, 312, { amp: 4, len: 90, seed: 3, body: '#070a14', top: hot > 0.3 ? '#3e2630' : '#1a2340', crest: hot > 0.3 ? '#c86a3c' : '#4a5a8c', foam: 0.24, light: { x: X, reach: 260, k: Math.min(1, hot), c: '#ff8a30', hot: '#ffd090' } });
  g.restore(); frame(g, 0.55);
});

// ---------- Récession : la flotte désarmée, bord à bord sous la pluie ; un gardien fait sa ronde ----------
export const paintBigRecession = bigFilm((g, t) => {
  const pan = Math.round(smooth(t / 14) * 110);
  g.drawImage(grad(['#3c4652', '#505c66', '#6a7678', '#8a9088', '#a8a490'], GW, 216), 0, 0); const NC = ['#a4a8a4', '#767e82', '#5a646c', '#48525a']; [[171, 540, 100, -80, -30, 5], [173, 500, 90, 280, -18, 7], [179, 420, 70, 90, 28, 9]].forEach(([s, w, h, x, y, sp]) => g.drawImage(bank(s, w, h, NC, { n: 36 }), Math.round(x - t * sp), y));
  g.drawImage(keep('rec-town', () => sheet(900, 70, (q) => { for (let i = 0; i < 40; i++) { const x = i * 23, h = 14 + hash(i, 61) % 30; R(q, x, 70 - h, 20, h, i % 2 ? '#5c676e' : '#66727a'); if (i % 6 === 2) { R(q, x + 7, 70 - h - 26, 6, 26, '#5c676e'); } } })), Math.round(-pan * 0.25), 140); // des usines sans fumée
  crane(g, 60 - pan * 0.4, 212, 0.9, '#5e6a70', { up: 1 }); crane(g, 420 - pan * 0.4, 212, 0.9, '#5e6a70', { up: 1 });
  calm(g, t, 208, 286, ['#5e6c72', '#4a585f', '#38454d'], ['#849298', '#5e6e76'], 60);
  // cinq rangs de navires amarrés bord à bord, rouille et silence ; les derniers feux s'éteignent un à un
  const F = [['vraquier_supramax', '#5e6468', 330, 640, 214, 0.5], ['pc_panamax', '#4c5a66', 420, 470, 222, 0.38], ['petrolier_mr', '#6a4a40', 380, 730, 232, 0.27], ['vraquier_handy', '#48584e', 350, 400, 243, 0.16], ['cargo_polyvalent', '#5a4438', 330, 690, 256, 0.05]];
  F.forEach(([type, c, len, x, wl, far], i) => {
    const s = world(type, c, `r${i}`, 0.92); s.laden = false; const v = vessel({ ships: [s] }, 0, len, { name: false, laden: false }), bx = x - pan * (0.5 + i * 0.11), y = wl + Math.round(Math.sin(t * 0.8 + i * 1.3) * 0.7), im = tint(tint(v.img, v.key, '#a8b0b0', 0.5), `${v.key}r`, '#7c888c', far, 'source-atop'); sail(g, v, bx, y, { img: im });
    for (let k = 0; k < 16; k++) { const f = 0.08 + (hash(k, i + 40) % 84) / 100, h = 5 + hash(k, i + 50) % 14; R(g, bx + v.x(f), y + v.deck(f) + 4, 1 + k % 2, h, k % 3 ? 'rgba(138,74,36,0.75)' : 'rgba(98,52,30,0.7)'); } // les coulures de rouille
    const off = 1.6 + i * 1.5; if (v.bridge && t < off && !(off - t < 0.5 && Math.floor(t * 15) % 2)) { R(g, bx + v.bridge.x1 + 3, y + v.bridge.y + 6, v.bridge.x2 - v.bridge.x1 - 6, 2, '#ffe0a0'); shine(g, bx + v.bridge.x, y + v.bridge.y + 7, 34, 24, '#ffc860', 0.6); }
    for (const f of [0.03, 0.97]) wire(g, bx + v.x(f), y + v.deck(f), bx + v.x(f) + (f > 0.5 ? 34 : -34), y + 14, '#2e363c'); // les aussières d'un bord à l'autre
  });
  mirror(g, t, 262, 288, { a: 0.4, squash: 1.6 });
  g.save(); g.translate(-Math.round(pan * 1.15), 0);
  g.drawImage(keep('rec-quay', () => sheet(860, 60, (q) => { q.drawImage(grad(['#6c7070', '#525859', '#3a4042'], 860, 60), 0, 0); R(q, 0, 0, 860, 3, '#94989a'); R(q, 0, 3, 860, 2, '#2e3436'); for (let x = 0; x < 860; x += 58) wire(q, x + 30, 5, x, 60, '#41474a'); for (let i = 0; i < 70; i++) { const x = hash(i, 71) % 860, y = 6 + hash(i, 72) % 48; for (let k = 0; k < 5; k++) R(q, x + k * 2 - 4, y - (hash(i, k) % 7), 1, 3 + hash(i, k) % 6, ['#5a7a42', '#48663a', '#738a4a'][k % 3]); } })), 0, 278); // l'herbe a poussé entre les dalles
  for (const x of [80, 330, 580]) { bollard(g, x, 292, '#2a3034', 1.6); wire(g, x, 276, x + 60, 262, '#8a8468'); }
  crateBox(g, 640, 268, 66, 26, '#7a4a38'); crateBox(g, 652, 244, 66, 24, '#5a6a5c'); for (let i = 0; i < 10; i++) R(g, 646 + i * 6, 268 + i % 3 * 6, 2, 8, '#a85a2c'); 
  for (const [x, y, w] of [[180, 312, 90], [440, 322, 110], [650, 316, 80]]) { for (let j = -4; j <= 4; j++) { const q = w * Math.sqrt(1 - (j / 5) ** 2) / 2; R(g, x - q, y + j, 2 * q, 1, j < 0 ? '#8c989c' : '#66747a'); } for (let i = 0; i < 4; i++) { const q = (t * 1.5 + i / 4) % 1; g.globalAlpha = 1 - q; R(g, x - w / 3 + hash(i, Math.floor(t * 1.5 + i / 4)) % (w * 0.6) - q * 6, y, 2 + q * 12, 1, '#d4dce0'); g.globalAlpha = 1; } }
  const gx = (250 + t * 21) % 980 - 80, st = Math.floor(t * 4) % 2 + 1, sw = Math.sin(t * 4) * 0.12; shine(g, gx + 26, 318, 90, 20, '#ffc860', 0.6); human(g, gx, 318, { s: 2, k: 3, coat: '#c8a02c', legs: '#3a3e34', hat: 'sou', hatC: '#c8a02c', beard: '#d8d4c8', arms: [0.15, 0.7 + sw], step: st, rimC: '#ffe0a0', side: 1, hold: [null, (q, x, y, s) => { shine(q, x, y + 8, 70, 60, '#ffb850', 0.75); R(q, x - 3, y, 7, 2, '#2a2420'); R(q, x - 3, y + 2, 7, 9, '#ffe0a0'); R(q, x - 1, y + 4, 3, 5, '#ffffff'); R(q, x - 4, y + 11, 9, 2, '#2a2420'); }] }); // le gardien, son ciré, sa lanterne
  const dx = gx - 46, dy = 318, w = Math.floor(t * 6) % 2; R(g, dx - 10, dy - 12, 20, 8, '#5a4232'); R(g, dx + 8, dy - 18, 9, 8, '#5a4232'); R(g, dx + 16, dy - 14, 4, 3, '#3a2a20'); R(g, dx + 8, dy - 20, 3, 5, '#3a2a20'); R(g, dx - 13, dy - 16, 3, 5, '#5a4232'); for (const [a, b] of [[-9, w], [-4, 1 - w], [4, w], [8, 1 - w]]) R(g, dx + a, dy - 5, 3, 5 - b, '#4a3628'); R(g, dx - 10, dy - 12, 20, 1, '#8a6c50'); // son vieux chien
  g.restore();
  downpour(g, t, 200, { a: 0.4, c: '#c4ccd0', slant: 0.28 }); downpour(g, t + 5, 90, { a: 0.55, c: '#e0e6e8', len: 15, slant: 0.28, speed: 560 }); frame(g, 0.55);
});

// ---------- Grève sur les quais : fumigènes rouges au crépuscule, les portiques flèche en l'air ----------
const TRI = ['#1f4fa3', '#f4f4f4', '#d0312d']; TRI.vertical = true;
export const paintBigStrike = bigFilm((g, t) => {
  const up = smooth(span(t, 0.4, 4)), b = Math.abs(Math.sin(t * Math.PI * 1.1));
  g.drawImage(grad(['#2c2850', '#4c3866', '#84506e', '#c87064', '#f0a868', '#fcd08c'], GW, 226), 0, 0); const C = ['#ffd8a0', '#d88470', '#80506e', '#4c3860']; g.drawImage(bank(181, 480, 70, C, { below: true }), Math.round(-90 + t * 3), 12); g.drawImage(bank(191, 400, 54, C, { below: true }), Math.round(280 + t * 4), 40);
  for (const [x, s] of [[14, 1.16], [150, 1.1], [420, 1.16]]) crane(g, x, 226, s, '#4a3450', { up, lamp: true, t }); // les flèches se lèvent : plus rien ne se charge
  calm(g, t, 214, 240, ['#c87c68', '#7c4a62', '#4a3254'], ['#ffc890', '#a86468'], 50);
  const v = vessel({ ships: [world('pc_panamax', '#4a5a6c', 's1')] }, 0, 420, { name: false }), bx = 560; sail(g, v, bx, 236, { img: rim(tint(v.img, v.key, '#94688a', 0.75), `${v.key}s`, '#ffc080', -1) }); mirror(g, t, 236, 244, { a: 0.5, squash: 3 });
  g.drawImage(grad(['#6e5260', '#4c3a4e', '#32283e', '#201a2c'], GW, 100), 0, 240); R(g, 0, 240, GW, 2, '#d8947c'); for (let i = 0; i < 26; i++) { const y = 246 + (i * i) * 0.13; R(g, hash(i, 3) % 560, y, 20 + i * 3, 1, '#7c5a68'); }
  for (const [x, y, c] of [[-6, 214, '#8a3a3a'], [34, 214, '#3a5a7a'], [-6, 188, '#4a6a4a'], [540, 214, '#7a6a3a'], [540, 188, '#6a3a5a'], [580, 214, '#3a5a6a'], [580, 162, '#8a4a3a'], [540, 162, '#3a5a7a'], [580, 188, '#4a6a4a']]) crateBox(g, x, y, 40, 26, c);
  // les fumigènes, derrière la foule : la fumée rouge monte et dérive
  const FL = [[96, 258, 0], [300, 252, 1.4], [486, 260, 2.6]]; for (const [x, y, k] of FL) { for (let i = 0; i < 30; i++) { const q = (t * 0.22 + i / 30 + k) % 1; puff(g, x + Math.sin(i * 1.9 + t * 0.6 + k) * (4 + q * 24) + q * q * 90, y - 40 - q * 150, 4 + q * 26, q < 0.2 ? '#ff6a58' : q < 0.5 ? '#c83c44' : '#8a3450', q < 0.3 ? '#ffb090' : '#d8606a', 0.16 + q * 0.8); } shine(g, x, y - 40, 130, 110, '#ff3a30', 0.6 + 0.12 * Math.sin(t * 17 + k)); }
  // la foule, trois rangs, qui scande
  const who = (x, y, s, i, extra) => human(g, x, y - (((Math.floor(t * 2.2) + i) % 2) ? s : 0), { s, k: i, coat: ['#e0782c', '#2e5270', '#e0782c', '#5a6440', '#e8b030', '#6a3a34'][i % 6], hat: ['helmet', 'beanie', 'cap', 'helmet', 'bare'][i % 5], hatC: ['#f4d040', '#8a2a2a', '#22283a', '#f0f0e8'][i % 4], beard: i % 7 === 3 ? '#8a8078' : null, skirt: false, sing: b, rimC: '#ff8a68', side: x < 300 ? 1 : -1, ...extra });
  for (let i = 0; i < 26; i++) who(14 + i * 23 + hash(i, 5) % 8, 258 + (i % 3) * 3, 1, i, { arms: i % 3 ? [0.3, 2.8] : [2.7, 2.7] });
  const flare = (q, x, y, s) => { R(q, x - 1, y - 6 * s, 2, 7 * s, '#c83a30'); shine(q, x, y - 8 * s, 34 * s, 34 * s, '#ff4030', 0.85); shine(q, x, y - 7 * s, 9 * s, 9 * s, '#fff0d0', 1); for (let i = 0; i < 14; i++) { const k = (t * 2.4 + i / 14) % 1, a = -1.57 + (hash(i, 9) % 100 - 50) / 40; R(q, x + Math.cos(a) * k * 26, y - 8 * s + Math.sin(a) * k * 26 + k * k * 20, 2, 2, k < 0.4 ? '#fff4c0' : '#ff8a40'); } };
  for (let i = 0; i < 13; i++) { const x = 20 + i * 47; who(x, 288 + (i % 2) * 5, 2, i + 2, i === 1 || i === 6 || i === 10 ? { arms: [0.4, 2.9], hold: [null, flare] } : { arms: i % 2 ? [0.3, 2.6 + b * 0.4] : [1.4, 0.4] }); }
  // la banderole : pas un mot, un poing levé
  { const x0 = 196, w = 200, y = 258, FIST = ['..11111111..', '.1.11.11.11.', '.1.11.11.111', '.11111111111', '111111111111', '111111111111', '.1111111111.', '.111111111..', '..11111111..', '...111111...', '...111111...', '...111111...', '...111111...']; for (let i = 0; i < w; i++) { const dy = Math.round(Math.sin(i * 0.05 + t * 2.2) * 3 + Math.sin(i / w * Math.PI) * 5), hi = Math.sin(i * 0.05 + t * 2.2 + 1.2) > 0.3; R(g, x0 + i, y + dy, 1, 36, hi ? '#e24438' : '#c23430'); R(g, x0 + i, y + dy, 1, 2, '#ff8a70'); if (Math.abs(i - w / 2) > 30 && i > 8 && i < w - 8) for (const z of [11, 23]) R(g, x0 + i, y + dy + z, 1, 4, hi ? '#fff4e4' : '#e8d8cc'); const q = Math.floor((i - w / 2 + 15) / 2.5); if (q >= 0 && q < 12) FIST.forEach((row, n) => { if (row[q] === '1') R(g, x0 + i, y + dy + 2 + Math.round(n * 2.5), 1, 3, '#fff4e4'); }); if (q >= 1 && q < 9) R(g, x0 + i, y + dy + 13, 1, 1, '#c23430'); if (q === 8) R(g, x0 + i, y + dy + 13, 1, 6, '#c23430'); } for (const x of [x0 - 3, x0 + w]) R(g, x, y - 8, 3, 66, '#8a6a4a'); }
  // le brasero, au premier plan ; le grand tricolore qui tourne au-dessus des têtes (la grève, un art national)
  const fx = 470, fy = 318; R(g, fx - 17, fy - 40, 34, 42, '#3c3440'); for (const y of [fy - 40, fy - 27, fy - 12]) R(g, fx - 18, y, 36, 3, '#5a4c58'); for (let i = 0; i < 9; i++) R(g, fx - 12 + (i % 3) * 10, fy - 34 + Math.floor(i / 3) * 12, 4, 5, Math.sin(t * 8 + i) > 0 ? '#ffb040' : '#ff7a28'); blaze(g, fx, fy - 40, t, 20, 40, 3, 2, 1.2); plume(g, fx + 4, fy - 76, t, 20); shine(g, fx, fy - 46, 150, 100, '#ff8a30', 0.7 + 0.1 * Math.sin(t * 11)); shine(g, fx, fy + 6, 130, 18, '#ff9a40', 0.6);
  const a = Math.sin(t * 1.5), px = 112 + a * 26, py = 140 - Math.abs(a) * 6; for (let i = 0; i < 3; i++) wire(g, 94 + i, 330, px + i, py, '#c8a878'); cloth(g, px + 2, py, 108, 66, TRI[0], t, { pal: TRI, wind: 1.3 });
  human(g, 94, 344, { s: 3, k: 1, back: true, coat: '#b8602c', hat: 'helmet', hatC: '#d8b038', arms: [2.3 + a * 0.2, 2.5 + a * 0.2], rimC: '#ff9a68', side: 1 });
  for (let i = 0; i < 7; i++) { if (i === 1) continue; const x = 10 + i * 96; human(g, x, 396 - (((Math.floor(t * 2.2) + i) % 2) ? 4 : 0), { s: 4, k: i, back: true, flat: '#1c1220', hat: ['cap', 'helmet', 'beanie', 'bare', 'helmet', 'cap', 'beanie'][i], arms: i % 2 ? [0.3, 2.9] : [0.3, 0.3], rimC: '#ff7a58', side: x < 300 ? 1 : -1 }); } // les poings levés, à contre-jour
  frame(g, 0.55);
});
