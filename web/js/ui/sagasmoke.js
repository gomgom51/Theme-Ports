// Ce que raconte la fumée du vieux marin (fin « On chantera votre nom », bigend-saga.js) : trois bulles, trois exploits du capitaine.
// La bagarre, les pirates repoussés, la tempête : les mêmes dessins que dans leurs films (bigpower.js, bigsea.js, bigevents.js).
import { hash, R, puff, BAYER } from './pixel.js';
import { smooth, span, keep, sheet, grad, shine, orb, bank, calm, swell, vessel, tint, sail, onHull, foam, human, mine, SKINS, downpour, wire, lite, dark } from './bigfilm.js';
import { eyes, arm, beam, pirate, skiff } from './bigcast.js';
import { captain, COAT } from './bigcaptain.js';
import { boom } from './bigsea.js';
import { jolly } from './blackflag.js';
import { bolt } from './bigevents.js';

export const BEAT = 60 / 132, TOP = 0.12; // la chanson (victoire-legende.mp3) : 132 battements par minute, le premier à 0,12 s
const BW = 212, BH = 172, FLOOR = 134;

// ---------- La bagarre : seul contre tous, un coup par mesure ----------
const TOUGHS = [{ k: 1, coat: '#8a3a30', hat: 'beanie', hatC: '#2a2430', beard: '#3a2418' }, { k: 5, coat: '#3c6a4a', hat: 'bare', beard: '#1a1210' }, { k: 3, coat: '#7a5a2a', hat: 'beanie', hatC: '#8a2c34' }, { k: 0, coat: '#5a3a6a', hat: 'bare', beard: '#a8683a' }];
function fight(g, t) {
  g.drawImage(keep('fumee-quai', () => sheet(BW, BH, (q) => {
    q.drawImage(grad(['#2a1a34', '#5a3040', '#a85a3c', '#f0a050'], BW, FLOOR - 14), 0, 0); orb(q, 160, 84, 15, '#ffe8a8', '#ffc060');
    for (const [x, w, h] of [[0, 30, 62], [30, 24, 48], [54, 18, 34], [150, 20, 30], [170, 26, 52], [194, 20, 70]]) { R(q, x, FLOOR - 14 - h, w, h, '#3a2234'); R(q, x, FLOOR - 14 - h, w, 1, '#c87848'); for (let y = 6; y < h - 6; y += 10) for (let i = 4; i < w - 4; i += 7) if (hash(x + i, y) % 3) R(q, x + i, FLOOR - 14 - h + y, 3, 4, '#ffd070'); }
    R(q, 0, FLOOR - 14, BW, 60, '#6a4438'); for (let y = 0; y < 5; y++) R(q, 0, FLOOR - 14 + y * y * 2.6, BW, 1, '#4a2c28'); R(q, 0, FLOOR - 14, BW, 2, '#d89060');
  })), 0, 0);
  const P = BEAT * 2, n = Math.floor(t / P), u = t - n * P, x = 106, y = FLOOR + 12, s = 3.3, d = n % 2 ? -1 : 1, hit = u < 0.5 ? 1 - smooth(span(u, 0.16, 0.5)) : 0; // au temps : le poing arrive
  for (const e of [-1, 1]) { const X = x + e * 56, Y = FLOOR + 24; beam(g, X - 20, Y - 4, X + 14, Y - 4, 12, e > 0 ? '#3c6a4a' : '#7a5a2a'); beam(g, X - e * 22, Y - 3, X - e * 34, Y - 2, 7, '#2a2f38'); R(g, X + e * 16 - 6, Y - 12, 13, 13, SKINS[e > 0 ? 5 : 3]); for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; R(g, X + e * 16 + Math.cos(a) * 14 - 2, Y - 20 + Math.sin(a) * 4, 4, 4, '#ffe04a'); } } // les deux premiers, sonnés
  const foe = (i, e, at) => { // celui du coup i, du côté e ; at : secondes depuis son coup
    const p = TOUGHS[((i % 4) + 4) % 4]; if (at < 0) { const k = smooth(1 + at / 0.62), X = x + e * (118 - 72 * k); human(g, X, y, { s: 3.6, ...p, arms: e > 0 ? [2, 0.6] : [0.6, 2], sing: 1, step: k < 1 ? 1 + Math.floor(t * 9) % 2 : 0 }); eyes(g, X, y, 3.6, -e, 0); return; }
    if (at > 0.95) return; g.save(); g.translate(x + e * (46 + at * 150), y - 46 - at * 190 + at * at * 150); g.rotate(e * Math.round(at * 9 * 3) / 3); human(g, 0, 44, { s: 3.6, ...p, arms: [2.3, 2.3], sing: 1 }); g.restore(); };
  foe(n, d, u); if (u > P - 0.62) foe(n + 1, -d, u - P);
  const X = x + d * hit * 7; captain(g, X, y, s, { arms: [null, null], sing: hit > 0.4 ? 1 : 0 }); eyes(g, X, y, s, d, 0);
  const guard = (e) => arm(g, X + e * 11, y - 47, X + e * 16, y - 62, 9, e > 0 ? lite(COAT, 0.14) : dark(COAT, 0.8), SKINS[2]); guard(-d); if (hit > 0.05) { arm(g, X + d * 11, y - 48, X + d * (16 + 30 * hit), y - 56 - 6 * hit, 10, lite(COAT, 0.14), SKINS[2]); R(g, X + d * (16 + 30 * hit) - 6, y - 62 - 6 * hit, 13, 13, SKINS[2]); } else guard(d);
  boom(g, x + d * 52, y - 62, u / 0.3, 0.62);
}

// ---------- Les pirates repoussés : la lance à incendie du haut du bord ----------
function boarders(g, t, o) {
  g.drawImage(grad(['#6cb0c8', '#a8d0cc', '#f0dca8', '#ffe8a8'], BW, 92), 0, 0); orb(g, 152, 40, 14, '#fffbe4', '#fff0b4'); shine(g, 152, 40, 90, 70, '#ffe49a', 0.4); calm(g, t, 92, BH, ['#4cacb4', '#2c84a0', '#1c5c80'], ['#eafcf4', '#8cd4d0'], 90);
  const P = BEAT * 4, u = ((t % P) + P) % P, n = Math.floor(t / P), hitAt = P - BEAT * 2, c = mine(o), rail = 84; // un pirate toutes les deux mesures ; le jet le cueille à mi-chemin
  const flee = 6 + (t * 3) % 60; skiff(g, 150 + flee * 0.5, 108, 1.2, t, 3, 1, null, 2); jolly(g, 152 + flee * 0.5, 80, 20, 13, t); R(g, 151 + flee * 0.5, 80, 1, 24, '#3a2a1a');
  // la muraille du navire, à vos couleurs
  for (let y = rail; y < BH; y++) R(g, 0, y, 92 - (y - rail) * 0.16, 1, y < rail + 5 ? '#f4f0e4' : y < rail + 7 ? '#a8a498' : y > BH - 22 ? '#8a3228' : (y % 17 === 0 ? dark(c, 0.86) : c)); for (let x = 8; x < 88; x += 18) for (let y = rail + 14; y < BH - 24; y += 17) R(g, x, y, 1, 1, lite(c, 0.3)); for (let i = 0; i < 26; i++) R(g, (i * 13 + t * 9) % 96 - 4, BH - 8 + (i % 4) * 2, 9, 1, '#eafcf4');
  const bx = 142 + smooth(u / 0.4) * 4 + Math.max(0, u - hitAt) * 6; skiff(g, bx, 146, 2.6, t, n, -1, null, 2); wire(g, 92, rail + 2, bx - 26, 140, '#c8b078'); // l'échelle de corde
  const nz = [96, 66], k = smooth(span(u, 0.1, hitAt)), px = 126 - k * 24, py = 142 - k * 42, d = u - hitAt;
  if (d < 0) pirate(g, px, py + 22, 2.3, n, { back: k < 0.6, arms: [2.4 + Math.sin(t * 9) * 0.4, 2.4 - Math.sin(t * 9) * 0.4], grin: true });
  else { g.save(); g.translate(px + d * 92, py - 14 - d * 150 + d * d * 210); g.rotate(Math.round(d * 7 * 3) / 3); pirate(g, 0, 26, 2.3, n, { wet: true, arms: [2.5, 2.5], sing: 1 }); g.restore(); const w = d - 0.72; if (w > 0) for (let i = 0; i < 26; i++) { const a = -Math.PI * i / 25; R(g, 186 + Math.cos(a) * w * 70, 140 + Math.sin(a) * w * 80 + w * w * 90, 3, 3, i % 2 ? '#ffffff' : '#a8e4f4'); } }
  const tx = d < 0 ? 158 : px + 14, ty = d < 0 ? 128 : py - 6, on = 1; for (let i = 0; i < 64 * on; i++) { const q = (t * 2.8 + i / 64) % 1; puff(g, nz[0] + (tx - nz[0]) * q, nz[1] + (ty - nz[1]) * q * q - Math.sin(q * Math.PI) * 14, 1.5 + q * 4.5, i % 3 ? '#d8f4fc' : '#8cd4ec', '#ffffff', q * 0.4); }
  if (d >= 0 && d < 0.35) boom(g, px + 6, py - 14, d / 0.35, 0.4);
  // le capitaine, derrière le pavois, la lance à bout de bras
  const X = 52, Y = 122, s = 3.1; g.save(); g.beginPath(); g.rect(0, 0, BW, rail); g.clip(); const back = Math.sin(t * 26); captain(g, X + back, Y, s, { arms: [null, null], sing: 0.8 }); eyes(g, X + back, Y, s, 1, 0.4); arm(g, X - 8, Y - 45, 78, 74, 9, dark(COAT, 0.8), SKINS[2]); beam(g, 30, 92, 74, 78, 7, '#c8a030'); beam(g, 70, 79, nz[0], nz[1], 6, '#c84c3c'); R(g, nz[0] - 5, nz[1] - 5, 8, 8, '#e8c060'); arm(g, X + 13, Y - 46, 86, 69, 9, lite(COAT, 0.14), SKINS[2]); g.restore();
}

// ---------- La tempête : votre navire sur une vague plus haute que lui ----------
function tempest(g, t, o) {
  const P = BEAT * 8, n0 = Math.floor((t + BEAT * 4) / P), since = t + BEAT * 4 - n0 * P, fl = since < 0.09 || (since > 0.17 && since < 0.26) ? 1 : since < 0.6 ? (0.6 - since) * 1.2 : 0; // l'éclair, au premier temps de la phrase
  g.drawImage(grad(fl > 0.4 ? ['#4a5a90', '#7484b8', '#c0ccec'] : ['#141c30', '#2a3c58', '#587490'], BW, 130), 0, 0); if (since < 0.3) bolt(g, 158 - (n0 % 2) * 104, 26, 104, 11 + n0);
  const NC = fl > 0.4 ? ['#f0f4ff', '#a8b4dc', '#5c6894', '#343e60'] : ['#8c9cb8', '#54678a', '#33435e', '#1c2536']; for (const [s, x, y] of [[211, -30, -26], [213, 96, -20]]) g.drawImage(bank(s, 190, 74, NC, { n: 30 }), Math.round(x - (t * 5) % 24), y);
  const A = 29, S = (len, sp, sd) => (x) => { const p = x / len + t * sp + sd; return Math.sin(p + 0.45 * Math.sin(p)) * 0.88 + Math.sin(x / (len * 0.23) + t * sp * 2 + sd) * 0.12; }, lay = (y, k, len, sp, sd, body, top) => swell(g, t, y, { amp: A * k, len, sp, seed: sd, body, top, crest: fl > 0.4 ? '#ffffff' : '#cfe0ec', foam: 0.34, deep: 120, x0: -4, x1: BW + 4, shape: S(len, sp, sd) });
  lay(100, 0.75, 30, 1.3, 0.4, '#2c4c68', '#5c88a6');
  // le navire se pose sur sa vague et bascule d'un bloc, comme dans son film
  const v = vessel(o, 0, 146, { name: false }), cx = 104 + Math.sin(t * 1.4) * 5, W = S(46, 1.35, 3), y0 = 112, half = v.len / 2; let n = 0, su = 0, sv = 0, suu = 0, suv = 0; for (let u = -half; u <= half; u += 4) { const q = y0 - W(cx + u) * A * 1.15; n++; su += u; sv += q; suu += u * u; suv += u * q; }
  const slope = (suv - su * sv / n) / (suu - su * su / n), pit = Math.atan(slope), wl = sv / n + 8, bx = cx + half; sail(g, v, bx, wl, { img: tint(v.img, v.key, fl > 0.4 ? '#c0ccf4' : '#7484a8', fl > 0.4 ? 0.4 : 0.7), pitch: pit, turn: true });
  const on = onHull(v, bx, wl, pit); if (v.bridge) { const [lx, ly] = on(v.bridge.x, v.bridge.y + 3); shine(g, lx, ly, 26, 20, '#ffc860', 0.8); R(g, lx - 3, ly, 7, 1, '#ffe6a0'); } const [nx, ny] = on(0, 0), dip = smooth(span(slope, -0.05, 0.2)); foam(g, t, nx + 4, ny + 2, 20, '#e4eef4', 0.4);
  for (let i = 0; i < 80; i++) { const q = (t * 1.2 + i / 80) % 1, h = (hash(i, 61) % 100) / 100; if (h < 0.25 + dip) R(g, nx - 4 + (i % 3 ? 1 : -1) * q * (12 + h * 30) - q * 12, ny - Math.sin(q * Math.PI * 0.9) * (12 + h * 46) * (0.3 + dip), 1 + i % 2, 1 + i % 2, i % 4 ? '#dce8f0' : '#ffffff'); }
  lay(y0 + 8, 1.15, 46, 1.35, 3, '#1f3e58', '#4c7a98'); for (let i = 0; i < 26; i++) { const x = (((hash(i, 91) % 260) - t * 62) % 260 + 260) % 260 - 24, d = 8 + hash(i, 92) % 40, L = 6 + hash(i, 93) % 16; for (let z = 0; z < L; z += 2) R(g, x + z, y0 + 8 - W(x + z) * A * 1.15 + d, 2, 1, i % 3 ? '#4c7a98' : '#a8c4d6'); } lay(154, 0.9, 74, 1.2, 0.8, '#162e44', '#34586f'); downpour(g, t, 230, { a: 0.55, c: '#c8d8e8', slant: 0.7, speed: 620, len: 11, y1: BH });
}

const TALES = [fight, boarders, tempest];
// Le bord d'une bulle : des volutes qui tournent, l'image se perd dedans (douze images en boucle).
const mask = (i) => keep(`fumee-bord${i}`, () => sheet(BW, BH, (m) => { const w = i / 12 * Math.PI * 2; for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x += 2) { const X = (x - BW / 2) / (BW / 2), Y = (y - BH / 2) / (BH / 2), a = Math.atan2(Y, X), d = Math.hypot(X, Y), e = 0.9 + 0.045 * Math.sin(a * 7 + w) + 0.035 * Math.sin(a * 12 - w); if (d < e - 0.1 || d < e - 0.1 * BAYER[((y & 3) << 2) + ((x >> 1) & 3)] / 16) R(m, x, y, 2, 1, '#ffffff'); } }));
// La bulle i (0 à 2) centrée en (x, y), ouverte de k (0 à 1) ; t : secondes depuis le premier temps de la chanson ; from : le fourneau de la pipe.
export function smokeTale(g, i, x, y, k, t, o, from) {
  if (k <= 0) return; const rx = BW / 2 * k, ry = BH / 2 * k;
  for (let j = 0; j < 12; j++) { const q = (j + ((t * 0.9) % 1)) / 12, ex = x + (from[0] - x) * 0.3, ey = y + ry * 0.86; puff(g, from[0] + (ex - from[0]) * q ** 1.3 + Math.sin(q * 6 - t * 1.5 + i) * 5 * q, from[1] + (ey - from[1]) * q ** 0.8, 2 + q * 11, '#a89074', '#dcc6a0', 0.3 + 0.2 * Math.sin(j + t)); } // le filet de fumée
  for (let j = 0; j < 30; j++) { const a = j / 30 * Math.PI * 2 + Math.sin(t * 0.4 + j) * 0.05, r = 0.93 + 0.05 * Math.sin(t * 0.8 + j * 1.7); puff(g, x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r, (8 + hash(j, 3 + i) % 9) * (0.4 + 0.6 * k), '#a89074', '#dcc6a0', 0.3 + 0.14 * Math.sin(t + j * 2)); }
  const c = keep('fumee-toile', () => sheet(BW, BH, () => {})), q = c.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, BW, BH); TALES[i](q, t, o);
  q.globalCompositeOperation = 'color'; q.globalAlpha = 0.28; R(q, 0, 0, BW, BH, '#d0a468'); q.globalAlpha = 1; // un souvenir : ses couleurs passées par la fumée
  q.globalCompositeOperation = 'destination-in'; q.drawImage(mask((Math.floor(t * 8) + i * 4) % 12), 0, 0); q.globalCompositeOperation = 'source-over';
  shine(g, x, y, rx * 1.3, ry * 1.3, '#ffd890', 0.2 * k); g.drawImage(c, Math.round(x - rx), Math.round(y - ry), Math.round(rx * 2), Math.round(ry * 2));
}
