// Fin « Hissez le pavillon » (domination), en grand écran (bigfilm.js) : plans [début, fin, peinture(g, t, o)], t depuis le début du plan.
import { hash, clamp01, ease, R, puff } from './pixel.js';
import { GW, smooth, span, keep, sheet, grad, shine, orb, starry, bank, swell, calm, path, mirror, vessel, tint, sail, foam, SKINS, human, handFlag, cloth, hanging, flock, burst, confetti, steam, wire, house, lighthouse, frame, GOLD, mine, beat, DAYCLOUD, COATS, logoOf, IRON, GOLDCLOUD } from './bigfilm.js';
import { mug } from './bigitems.js';

// ---------- 1. Seul maître à bord : « Hissez le pavillon » ----------
function domArrive(g, t, o) { // au matin, le navire amiral entre au port, la flotte derrière lui ; la jetée le salue
  const cam = Math.round((1 - smooth(t / 3.6)) * 120);
  g.drawImage(grad(['#2a62a4', '#3f7db6', '#6ba3cc', '#a4c6d8', '#e4dcc0', '#f8cf94', '#f6b070'], GW, 340), 0, -138 + cam);
  const sx = 452, sy = 168 + cam; shine(g, sx, sy, 210, 130, '#ffb45a', 0.55); orb(g, sx, sy, 17, '#fff4cc', '#ffdf90');
  g.drawImage(bank(11, 340, 80, DAYCLOUD), Math.round(-70 + t * 4), Math.round(20 + cam * 0.85)); g.drawImage(bank(23, 280, 64, DAYCLOUD), Math.round(330 + t * 3), Math.round(62 + cam * 0.9)); g.drawImage(bank(37, 420, 90, DAYCLOUD), Math.round(150 + t * 5), Math.round(-86 + cam * 0.8));
  g.save(); g.translate(0, cam);
  g.drawImage(keep('dom-coast', () => sheet(GW, 60, (q) => { for (let x = 0; x < GW; x++) { const h = 14 + Math.sin(x / 61) * 8 + Math.sin(x / 23 + 2) * 4 + (x > 380 ? 8 : 0); R(q, x, 58 - h, 1, h + 2, '#8d9db4'); R(q, x, 58 - h, 1, 2, '#c4b8b0'); } for (let i = 0; i < 26; i++) { const x = 392 + i * 8, h = 5 + hash(i, 4) % 12; R(q, x, 44 - h, 7, h + 14, i % 3 ? '#7f8ca6' : '#97a0b4'); if (i % 2) R(q, x + 2, 46 - h, 2, 2, '#ffe0a0'); } })), 0, 142);
  for (let y = 200; y < 240; y++) R(g, 0, y, GW, 1, y % 7 > 4 ? '#5d8fa8' : '#5486a2');
  path(g, t, sx, 200, 262, 10, 60, ['#fff2c4', '#ffd98a', '#f0b070'], 0.75);
  const a = vessel(o, 1, 190, { name: false }), b = vessel(o, 2, 240, { name: false }), f = vessel(o, 0, 430);
  sail(g, a, 96 + t * 9, 216 + Math.sin(t * 0.8), { img: tint(a.img, a.key, '#9db4c8', 0.5, 'source-atop') }); foam(g, t, 96 + t * 9, 216, a.len, '#dcebf0', 0.4);
  const sw = { body: '#33708c', top: '#5b9ab0', crest: '#d8eef0', light: { x: sx, reach: 170, k: 0.6, c: '#ffc070', hot: '#fff0c8' } };
  swell(g, t, 226, { ...sw, amp: 4, len: 44, seed: 1, foam: 0.24, deep: 26 });
  sail(g, b, 40 + t * 13, 232 + Math.sin(t * 0.9 + 1) * 1.5, { img: tint(b.img, b.key, '#a8bccc', 0.26, 'source-atop') }); foam(g, t + 3, 40 + t * 13, 232, b.len, '#e4f0f2', 0.6);
  swell(g, t, 243, { ...sw, amp: 6, len: 60, seed: 2, foam: 0.26, body: '#2b6480', top: '#4f8fa8' });
  const bx = 300 + t * 24, wl = 262 + Math.sin(t * 1.05) * 2.5, pit = Math.sin(t * 1.05 + 1) * 0.008; sail(g, f, bx, wl, { pitch: pit });
  const px = bx - 9, py = wl + f.deck(0.97); R(g, px, py - 46, 2, 46, '#e8e4da'); R(g, px - 1, py - 48, 4, 2, GOLD); cloth(g, px, py - 45, 58, 34, mine(o), t, { logo: logoOf(o), rev: true });
  if (f.funnel) { steam(g, t, bx + f.funnel[0], wl + f.funnel[1], { n: 12, c: '#8a94a0', rise: 12, drift: -22, life: 2.4, r1: 9, k: 0.7 }); if (t > 5) steam(g, t - 5, bx + f.funnel[0] + 8, wl + f.funnel[1] + 5, { n: 14, c: '#ffffff', rise: 22, drift: -10, life: 1.2, r1: 11, k: Math.min(1, (t - 5) * 2) }); }
  swell(g, t, 272, { ...sw, amp: 8, len: 78, seed: 3, foam: 0.26, body: '#24586f', top: '#457f98' }); foam(g, t, bx, wl + 5, f.len, '#ffffff', 1.3);
  swell(g, t, 300, { ...sw, amp: 11, len: 104, seed: 4, foam: 0.22, body: '#1c475c', top: '#376c86' });
  // la jetée, à contre-jour : ceux qui l'attendaient
  R(g, 452, 296, 160, 60, '#2c2a38'); R(g, 452, 296, 160, 3, '#d8a878'); for (let x = 456; x < GW; x += 18) R(g, x, 302, 12, 6, '#373448'); lighthouse(g, 566, 298, 112, 1);
  const up = Math.sin(t * 6); [[472, 1.9, 2.8 + up * 0.25], [500, 0.2, 2.7 - up * 0.3], [526, 2.6 + up * 0.3, 2.6 - up * 0.3]].forEach(([x, l, r], i) => human(g, x, 298 - (i === 1 ? beat(t) * 2 : 0), { s: 2, k: i, back: true, coat: ['#3a3a52', '#5a3040', '#30465a'][i], hat: ['cap', 'bare', 'beanie'][i], arms: [l, r], skirt: i === 1, rimC: '#ffc890', side: -1, hold: [null, i === 0 ? (q, x1, y1, s) => R(q, x1 - 3 * s, y1 - 2 * s, 6 * s, 2 * s, '#22222e') : i === 1 ? handFlag(mine(o), t, 1) : null] }));
  g.restore();
  flock(g, t, 7, 420, 120 + cam, -14, -3);
  frame(g, 0.4, Math.round(26 * (1 - smooth((t - 0.6) / 1.4))));
}
const MASTS = { 1: [240, 0, 0], 2: [150, 220, 1.9], 3: [92, 186, 1.5], 4: [28, 143, 1.1] }; // selon le nombre de rivaux : le premier mât, l'écart, les secondes entre deux drapeaux
function domFlags(g, t, o) { // un mât par rival : ses couleurs tombent, la vôtre monte, tirée en cadence
  g.drawImage(grad(['#2c66a8', '#4685bd', '#7db0d4', '#b8d3dd', '#ecdcbc'], GW, 290), 0, 0);
  g.drawImage(bank(41, 460, 110, DAYCLOUD, { n: 34 }), Math.round(-120 + t * 7), 60); g.drawImage(bank(53, 380, 90, DAYCLOUD), Math.round(330 + t * 5), 120); g.drawImage(bank(67, 300, 60, DAYCLOUD), Math.round(200 + t * 9), 8);
  calm(g, t, 236, 292, ['#5c93aa', '#3f7892', '#2c607a'], ['#a8d0da', '#7fb4c4'], 60);
  const f = vessel(o, 0, 400); sail(g, f, 520, 272); mirror(g, t, 274, 292, { a: 0.4, amp: 0.7 });
  R(g, 0, 292, GW, 44, '#6b6a72'); R(g, 0, 292, GW, 3, '#a8a4a0'); for (let x = 0; x < GW; x += 46) { R(g, x, 296, 1, 40, '#55545e'); R(g, x + 23, 316, 1, 20, '#55545e'); } R(g, 0, 314, GW, 1, '#55545e');
  const riv = (o.rivals?.length ? o.rivals : ['#7f8c8d', '#8e44ad', '#2c6fbb']).slice(0, 4), w = 112, hh = 66, [x0, gap, step] = MASTS[riv.length];
  for (let i = 0; i < riv.length; i++) {
    const x = x0 + i * gap, t0 = 0.5 + i * step, dn = ease(span(t, t0, t0 + 1.5)), raw = span(t, t0 + 1.2, t0 + 4), k = clamp01(raw - Math.sin(raw * Math.PI * 12) / (Math.PI * 12) * 0.9), haul = raw > 0 && raw < 1;
    R(g, x - 2, 12, 5, 290, '#d8d4c8'); R(g, x - 2, 12, 1, 290, '#f8f4e8'); R(g, x + 2, 12, 1, 290, '#9a968e'); R(g, x - 4, 8, 9, 5, GOLD); R(g, x - 3, 6, 7, 2, '#fff0b0'); R(g, x - 5, 292, 11, 8, '#3a3c46'); R(g, x + 6, 20, 1, 236, '#c8b890');
    if (dn < 1) cloth(g, x + 4, 24 + dn * 214, w * (1 - dn * 0.45), hh * (1 - dn * 0.3), riv[i], t, { k: i * 2, wind: 1 + dn, pal: [riv[i], '#f0ece0', riv[i]] });
    else if (t < t0 + 2.6) { g.globalAlpha = 1; cloth(g, x + 6, 268, 46, 12, riv[i], t * 0.2, { wind: 0.4 }); } // affalé, en tas au pied du mât
    if (raw > 0) cloth(g, x + 4, 236 - k * 214, w, hh, mine(o), t, { logo: logoOf(o), k: i * 2 + 1 });
    if (k > 0.99) { const q = span(t, t0 + 4, t0 + 4.5); if (q < 1) for (let n = 0; n < 10; n++) { const a = n * 0.63; R(g, x + Math.cos(a) * 26 * q, 12 + Math.sin(a) * 26 * q, 2, 2, '#fff4c0'); } }
    // les deux hommes à la drisse
    const s1 = haul ? Math.sin(raw * Math.PI * 12) : 0.4; for (const [d, q] of [[-1, s1], [1, -s1]]) { const px = x + 6 + d * 17; human(g, px, 318 + (haul ? Math.max(0, q) * 3 : 0), { s: 2, k: i * 2 + (d > 0 ? 1 : 0), back: true, coat: COATS[(i * 2 + (d > 0 ? 1 : 0)) % 6], hat: ['cap', 'beanie'][(i + (d > 0 ? 1 : 0)) % 2], hatC: d > 0 ? '#8a2a2a' : '#22283a', arms: k > 0.99 ? [2.7, 2.7] : d < 0 ? [0.4, 2.3 + q * 0.7] : [2.3 + q * 0.7, 0.4], rimC: '#fff0d0', side: 1 }); }
  }
  flock(g, t, 5, 60, 60, 26, -4);
  frame(g, 0.35);
}
// Un quai de vieilles maisons, éclairé (feuille large : la caméra glisse dessus).
const street = (seed, w, lit) => keep(`street${seed}${lit}`, () => sheet(w, 190, (q) => { let x = -6, i = 0; while (x < w) { const hw = 44 + hash(i, seed) % 26, hh = 92 + hash(i, seed + 1) % 46; house(q, x, 190, hw, hh, i + seed, ['#8a4a3a', '#b08a4a', '#5a6a7a', '#7a3a4a', '#4a6a5a', '#a86a42', '#6a5a7a'][(i + seed) % 7], { lit }); x += hw + 1; i++; } }));
function domChorus(g, t, o) { // le chœur sur le quai : les tavernes éclairées, les chopes, l'accordéon, les pieds qui frappent
  const b = beat(t), pan = Math.round(t * 9), jolt = b > 0.97 ? 1 : 0;
  g.drawImage(grad(['#2a2450', '#58356a', '#a04c66', '#e07a52', '#f8b860'], GW, 210), 0, 0); g.drawImage(bank(71, 420, 80, GOLDCLOUD, { below: true }), 40 - pan * 0.2, 10); g.drawImage(bank(83, 320, 60, GOLDCLOUD, { below: true }), 360 - pan * 0.2, 44);
  g.save(); g.translate(0, jolt);
  g.drawImage(tint(street(5, 860, 0.72), 'chor', '#c88a80', 0.55), -30 - pan * 0.8, 38);
  for (let i = 0; i < 9; i++) { const x = 20 + i * 92 - pan * 0.8; cloth(g, x, 84 + (i % 3) * 12, 40, 24, mine(o), t, { logo: logoOf(o), k: i * 1.3 }); R(g, x - 1, 80 + (i % 3) * 12, 1, 34, '#d8c8a0'); }
  // les guirlandes d'ampoules d'une façade à l'autre
  for (let i = 0; i < 6; i++) { const x0 = -40 + i * 136 - pan * 0.9; for (let q = 0; q < 17; q++) { const x = x0 + q * 8, y = 150 + Math.sin(q / 16 * Math.PI) * 22; R(g, x, y - 1, 8, 1, '#2a2030'); R(g, x + 3, y, 2, 3, ['#ffe9a0', '#ffb860', '#ff8a70'][q % 3]); } shine(g, x0 + 68, 172, 86, 34, '#ffb050', 0.35); }
  g.drawImage(grad(['#8a5a44', '#5e4040', '#3a2a38', '#241c2c'], GW, 116), 0, 224); for (let r = 0; r < 9; r++) for (let x = -(pan * (0.9 + r * 0.1)) % 40 - 40 + (r % 2) * 16; x < GW; x += 34 + r * 3) R(g, x, 230 + r * r * 1.2 + r * 3, 14 + r * 2, 1, '#a06a4e');
  for (let i = 0; i < 24; i++) { const x = -20 + i * 30 - pan * 0.95 + (hash(i, 7) % 9), up = Math.floor(t * 2.2 + (i % 2)) % 2; human(g, x, 236 + (i % 3) * 3 - (up ? 2 : 0), { k: i, coat: i % 4 ? COATS[i % 6] : mine(o), hat: ['cap', 'beanie', 'bare', 'cap'][i % 4], hatC: ['#22283a', '#8a2a2a', '#3a4a3a'][i % 3], skirt: i % 5 === 2, sing: b, arms: [0.3, up ? 2.6 : 1.6], hold: [null, mug], rimC: '#ffd090' }); }
  // l'accordéoniste, debout sur un tonneau
  const ax = 330 - pan * 0.6, sq = Math.sin(t * Math.PI * 2.2) * 5; R(g, ax - 18, 262, 36, 26, '#7a4a28'); for (const y of [264, 274, 284]) R(g, ax - 19, y, 38, 3, '#3a2a22'); R(g, ax - 18, 262, 36, 2, '#b07a48'); human(g, ax, 262 - b * 2, { s: 2, k: 2, coat: '#7a2a2a', hat: 'cap', hatC: '#2a2a34', beard: '#c8c0b4', sing: b, arms: [1.05, 1.05], rimC: '#ffd090' });
  const ay = Math.round(231 - b * 2), aw = 12 + Math.round(sq / 2); for (let i = -aw; i < aw; i++) R(g, ax + i, ay + (Math.abs(i % 4) < 2 ? 1 : 0), 1, 14 - (Math.abs(i % 4) < 2 ? 2 : 0), Math.abs(i % 4) < 2 ? '#7a1a20' : '#e0483c'); for (const d of [-1, 1]) { const ex = d < 0 ? ax - aw - 6 : ax + aw; R(g, ex, ay - 2, 6, 18, '#1c1a22'); R(g, ex, ay - 2, 6, 1, GOLD); R(g, ex, ay + 15, 6, 1, GOLD); for (let n = 0; n < 6; n++) R(g, ex + (d > 0 ? 3 : 1), ay + n * 2 + 1, 2, 1, '#f4ecd8'); R(g, ex + (d > 0 ? 5 : -1), ay + 4, 3, 4, SKINS[2]); }
  for (let i = 0; i < 8; i++) { if (Math.abs(i - 3.6) < 0.8) continue; const x = 20 + i * 84 - pan * 0.7, up = Math.floor(t * 2.2 + (i % 2)) % 2; human(g, x, 290 + (i % 2) * 6 - (up ? 3 : 0), { s: 2, k: i + 3, coat: i % 3 ? COATS[(i + 2) % 6] : mine(o), hat: ['beanie', 'cap', 'bare', 'officer'][i % 4], hatC: ['#8a2a2a', '#22283a', '#2a4a5a'][i % 3], beard: i % 4 === 0 ? '#b8b0a4' : null, skirt: i % 4 === 2, sing: up ? 1 : 0.2, arms: [i % 2 ? 1.7 : 0.4, up ? 2.8 : 1.7], hold: [null, mug], rimC: '#ffc070', side: i < 4 ? 1 : -1 }); if (up && b > 0.9) for (let n = 0; n < 3; n++) puff(g, x - 10 + n * 10, 290 + (i % 2) * 6, 3, '#a88468', null, 0.5); }
  for (let i = 0; i < 6; i++) { const x = 40 + i * 112 - pan * 0.35, up = Math.floor(t * 2.2 + (i % 2)) % 2; human(g, x, 392 - (up ? 5 : 0), { s: 4, k: i, back: true, flat: '#1a1222', hat: ['cap', 'bare', 'beanie'][i % 3], arms: [0.3, up ? 2.8 : 2.2], hold: [null, (q, a, y, s) => { mug(q, a, y, s); }], rimC: '#ff9a50', side: x < 300 ? 1 : -1 }); }
  g.restore(); shine(g, 300, 190, 330, 150, '#ff9a40', 0.22);
  confetti(g, t, [mine(o), '#ffffff', GOLD], 70);
  frame(g, 0.55);
}
function domTower(g, t, o) { // la nuit tombe : le grand pavillon se déroule sur la tour du port, la flotte salue, les fusées éclatent
  const k = ease(span(t, 0.5, 2.6)), z = smooth(t / 6);
  g.drawImage(grad(['#0c1030', '#1a1a48', '#3a2660', '#7a3a66', '#c8604e'], GW, 240), 0, 0); starry(g, t, 120, GW, 130);
  g.drawImage(bank(91, 420, 70, ['#e88a60', '#7a4064', '#4a2c58', '#2c1e46'], { below: true }), -60 + t * 3, 120); g.drawImage(bank(97, 360, 60, ['#e88a60', '#7a4064', '#4a2c58', '#2c1e46'], { below: true }), 330 + t * 2, 138);
  const shots = [[2.4, 120, 70, 60, 0], [2.9, 470, 60, 70, 1], [3.6, 210, 40, 54, 2], [4.1, 400, 96, 50, 0], [4.7, 90, 46, 66, 1], [5.1, 520, 90, 56, 2], [5.6, 300, 30, 60, 0]], pal = [[mine(o), '#ffffff', GOLD], [GOLD, '#ffb060', '#ffffff'], ['#ff6a50', GOLD, mine(o)]];
  for (const [t0, x, y, r, c] of shots) burst(g, t - t0, x, y, r, pal[c], x);
  let flash = 0; for (const [t0] of shots) if (t - t0 > 0.6) flash = Math.max(flash, 1 - (t - t0 - 0.6) * 1.6);
  R(g, 0, 214, GW, 30, '#1c1a40'); for (let i = 0; i < 60; i++) { const x = i * 10, h = 6 + hash(i, 8) % 20; R(g, x, 216 - h, 10, h, '#1a1634'); if (hash(i, 9) % 3) R(g, x + 3, 220 - h, 2, 2, '#ffd27a'); }
  for (const [i, bx, flip] of [[1, 196, false], [2, 408, true]]) { const v = vessel(o, i, 220, { name: false }); sail(g, v, bx, 246, { flip, img: tint(v.img, v.key, '#6a6aa8', 0.8) }); for (let n = 0; n < 9; n++) R(g, bx + (flip ? 1 : -1) * (12 + n * v.len / 10), 246 + v.deck(0.5) - 1, 2, 2, '#ffe0a0'); if (v.funnel && t > 1.5) steam(g, t, bx + (flip ? -1 : 1) * v.funnel[0], 246 + v.funnel[1], { n: 14, c: '#e8dce8', life: 1.3, r1: 12, rise: 34, k: 0.9 }); }
  // la tour de pierre, ses bannières de drap rouge sur leurs potences de fer noir
  const tx = 246, tw = 108; g.drawImage(keep('dom-tower', () => sheet(tw + 24, 206, (q) => { R(q, 12, 18, tw, 188, '#8a7884'); for (let y = 20; y < 206; y += 8) for (let x = 12 + (y % 16 ? 0 : 9); x < tw + 12; x += 18) { R(q, x, y, 17, 7, ['#94828c', '#84727e', '#9c8a90', '#7c6a78'][hash(x, y) % 4]); } R(q, tw + 2, 18, 10, 188, 'rgba(30,16,50,0.45)'); R(q, 12, 18, 3, 188, 'rgba(255,190,150,0.35)'); R(q, 4, 10, tw + 16, 9, '#a08e94'); R(q, 4, 17, tw + 16, 3, '#5a4a5c'); for (let x = 4; x < tw + 18; x += 18) R(q, x, 0, 11, 11, '#a08e94'); })), tx - 12, 62);
  R(g, tx + tw / 2 - 2, 2, 4, 62, IRON); R(g, tx + tw / 2 - 5, 0, 10, 4, IRON); cloth(g, tx + tw / 2 + 2, 6, 120, 58, mine(o), t, { logo: logoOf(o), wind: 1.2 });
  for (const [bx, d] of [[tx - 46, 1], [tx + tw + 12, -1]]) { R(g, bx - 4, 92, 42, 4, IRON); R(g, d > 0 ? bx + 36 : bx - 4, 84, 4, 26, IRON); wire(g, d > 0 ? bx + 37 : bx - 2, 110, bx + 17, 95, IRON); hanging(g, bx, 96, 34, 128, '#b02a2a', t, { trim: '#6a1414' }); }
  hanging(g, tx + 18, 88, 72, 158, mine(o), t, { logo: logoOf(o), k, trim: GOLD });
  for (const lx of [tx - 8, tx + tw + 6]) { shine(g, lx, 232, 60, 70, '#ff9a40', 0.5 + 0.08 * Math.sin(t * 11 + lx)); R(g, lx - 1, 222, 3, 26, IRON); for (let n = 0; n < 5; n++) R(g, lx - 2 + n, 222 - 5 - (hash(n, Math.floor(t * 11)) % 7), 1, 9, n % 2 ? '#ffd24a' : '#ff8a28'); }
  if (flash > 0) shine(g, 300, 100, 420, 220, '#ffd8a0', 0.35 * flash);
  calm(g, t, 248, 300, ['#3a2a58', '#221c44', '#141430'], ['#5a4a80', '#8a5a80'], 70); mirror(g, t, 248, 300, { a: 0.62, squash: 1.9 });
  R(g, 0, 300, GW, 36, '#17131f'); R(g, 0, 300, GW, 2, '#a05a48');
  for (let i = 0; i < 20; i++) { const x = 8 + i * 31 + hash(i, 3) % 9, up = Math.floor(t * 2.2 + (i % 2)) % 2; human(g, x, 336 - (up ? 3 : 0) + (i % 3) * 5, { s: 2, k: i, back: true, flat: '#120e1a', hat: ['cap', 'bare', 'beanie'][i % 3], arms: i % 3 ? [2.6, 2.5 + up * 0.4] : [0.3, 2.8], hold: [null, i % 3 ? null : handFlag(mine(o), t, i)], rimC: flash > 0.4 ? '#ffd0a0' : '#b05a50', side: i < 10 ? 1 : -1 }); }
  confetti(g, t, [mine(o), '#ffffff', GOLD], 60 * z);
  frame(g, 0.45);
}
export const DOM = [[0, 9, domArrive], [9, 18, domFlags], [18, 28, domChorus], [28, 35, domTower]];
