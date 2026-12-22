// Fin « On chantera votre nom » (légende), en grand écran.
import { hash, ease, R, puff, BAYER } from './pixel.js';
import { GW, smooth, keep, sheet, grad, shine, orb, bank, swell, vessel, tint, sail, foam, human, mug, flock, wire, frame, mine, GH, span, calm, hanging, GOLD, logoOf, beat } from './bigfilm.js';

// ---------- 3. Compagnie légendaire : « On chantera votre nom » ----------
const tavernWall = () => keep('leg-wall', () => sheet(GW, GH, (q) => {
  R(q, 0, 0, GW, GH, '#3a2216'); for (let x = 0, i = 0; x < GW; x += 26, i++) { R(q, x, 0, 26, 262, ['#442a1a', '#3c2416', '#482e1c', '#402618'][i % 4]); R(q, x, 0, 1, 262, '#24140c'); R(q, x + 1, 0, 1, 262, '#5a3a24'); for (let n = 0; n < 7; n++) R(q, x + 4 + hash(i, n) % 18, hash(n, i) % 250, 1, 14 + hash(i, n + 9) % 26, '#331e12'); }
  for (const y of [18]) { R(q, 0, y, GW, 14, '#5e3c22'); R(q, 0, y, GW, 2, '#86592f'); R(q, 0, y + 13, GW, 2, '#24140c'); }
  R(q, 0, 262, GW, 74, '#2a180e'); for (let y = 262, i = 0; y < GH; y += 9 + i * 2, i++) R(q, 0, y, GW, 1, '#442a18');
  // la cheminée de pierre
  for (let y = 92; y < 262; y += 12) for (let x = 14 + ((y / 12) % 2 ? 0 : 10); x < 176; x += 22) { R(q, Math.max(14, x), y, Math.min(21, 178 - x), 11, ['#6a605c', '#5c5350', '#746964', '#544c4a'][hash(x, y) % 4]); R(q, Math.max(14, x), y, Math.min(21, 178 - x), 1, '#867a74'); }
  R(q, 44, 150, 104, 112, '#120a08'); for (let i = 0; i < 26; i++) { const a = Math.PI * i / 25, x = 96 - Math.cos(a) * 52, y = 150 - Math.sin(a) * 18; R(q, x - 4, y - 6, 9, 9, i % 2 ? '#7c706a' : '#6a605c'); } for (let y = 132; y < 150; y++) { const w = 52 * Math.sqrt(Math.max(0, 1 - ((150 - y) / 18) ** 2)); R(q, 96 - w, y, 2 * w, 1, '#120a08'); }
  R(q, 4, 84, 184, 9, '#7a4e2a'); R(q, 4, 84, 184, 2, '#b07a44'); R(q, 4, 92, 184, 2, '#2c180e');
}));
function bottled(g, x, y, o, t) { // la maquette dans sa bouteille, qui luit
  R(g, x, y, 40, 17, 'rgba(170,220,210,0.28)'); R(g, x + 1, y - 1, 38, 1, 'rgba(230,255,245,0.6)'); R(g, x + 2, y + 2, 30, 1, 'rgba(255,255,255,0.5)'); R(g, x + 40, y + 5, 7, 7, 'rgba(170,220,210,0.4)'); R(g, x + 47, y + 5, 4, 7, '#a8703a'); R(g, x + 3, y + 13, 33, 3, '#3a7aa0'); R(g, x + 7, y + 9, 24, 4, mine(o)); R(g, x + 5, y + 8, 28, 1, '#fff4dc'); for (const [mx, h] of [[12, 7], [19, 8], [26, 6]]) { R(g, x + mx, y + 9 - h, 1, h, '#6a4a2a'); R(g, x + mx + 1, y + 10 - h, 4, h - 3, '#f4ecd8'); } R(g, x + 4, y + 17, 5, 3, '#6a4426'); R(g, x + 31, y + 17, 5, 3, '#6a4426');
}
function trophy(g, x, y, k, t) { // une coupe d'or, un éclair qui la parcourt
  R(g, x - 7, y - 20, 14, 9, '#e0b040'); R(g, x - 6, y - 11, 12, 2, '#c08a2a'); R(g, x - 4, y - 9, 8, 2, '#a8741e'); R(g, x - 1, y - 7, 3, 4, '#c08a2a'); R(g, x - 5, y - 3, 10, 3, '#5a3418'); R(g, x - 7, y - 20, 14, 1, '#ffeaa0'); R(g, x - 5, y - 18, 2, 6, '#ffe58a'); R(g, x - 10, y - 18, 3, 1, '#c08a2a'); R(g, x - 10, y - 18, 1, 5, '#c08a2a'); R(g, x - 10, y - 13, 4, 1, '#c08a2a'); R(g, x + 7, y - 18, 3, 1, '#c08a2a'); R(g, x + 9, y - 18, 1, 5, '#c08a2a'); R(g, x + 6, y - 13, 4, 1, '#c08a2a');
  const q = (t * 0.45 + k * 0.23) % 1; if (q < 0.16) { const a = Math.round(Math.sin(q / 0.16 * Math.PI) * 5); R(g, x - 3 - a, y - 17, 2 * a + 1, 1, '#fffbe0'); R(g, x - 3, y - 17 - a, 1, 2 * a + 1, '#fffbe0'); }
}
function hearth(g, t, fire, x0 = 0, k = 1) { // le feu dans l'âtre, ses bûches, ses étincelles, sa lueur ; x0 : l'âtre déplacé
  for (let i = 0; i < 30; i++) { const x = x0 + 58 + (i % 10) * 8, h = (16 + hash(i, Math.floor(t * 12)) % 26) * fire * k * (1 - Math.abs(i % 10 - 4.5) / 7); for (let y = 0; y < h; y += 2) { const q = y / h, w = 7 * (1 - q) + 1; R(g, x + Math.sin(t * 8 + y * 0.3 + i) * 2 * q - w / 2, 256 - y, w, 2, q < 0.35 ? '#fff0a0' : q < 0.65 ? '#ffb030' : '#e8561c'); } }
  for (const [x, y] of [[62, 256], [84, 252], [108, 256], [128, 253]]) { R(g, x0 + x - 14, y, 30, 6, '#4a2c1c'); R(g, x0 + x - 14, y, 30, 1, '#ff9a40'); } for (let i = 0; i < 12; i++) { const q = (t * 0.7 + i / 12) % 1; R(g, x0 + 70 + hash(i, 4) % 56 + Math.sin(t * 3 + i) * 4, 236 - q * 96, 1, 1, q < 0.5 ? '#ffd070' : '#e8702c'); }
  shine(g, x0 + 96, 230, 260, 170, '#ff8a30', 0.62 * fire); shine(g, x0 + 96, 268, 330, 40, '#ff9a40', 0.4 * fire);
}
const note = (g, x, y, c, two = false) => { R(g, x, y, 5, 4, c); R(g, x + 4, y - 11, 1, 12, c); if (two) { R(g, x + 11, y, 5, 4, c); R(g, x + 15, y - 11, 1, 12, c); R(g, x + 4, y - 12, 12, 3, c); } else R(g, x + 5, y - 11, 3, 2, c); };
function squeeze(g, x, y, s, k) { // l'accordéon, entre les deux mains ; k : l'ouverture du soufflet
  const w = Math.round((8 + 7 * k) * s); R(g, x - w / 2 - 4 * s, y - 5 * s, 4 * s, 10 * s, '#a8262a'); R(g, x + w / 2, y - 5 * s, 4 * s, 10 * s, '#a8262a'); R(g, x - w / 2 - 4 * s, y - 5 * s, 4 * s, s, '#e8605a'); R(g, x + w / 2, y - 5 * s, 4 * s, s, '#e8605a'); for (let i = 0; i < w; i += 2) R(g, x - w / 2 + i, y - 5 * s + (i % 4 ? 1 : 0), 2, 10 * s - (i % 4 ? 2 : 0), i % 4 ? '#e8dcc0' : '#6a5a4a'); for (let i = 0; i < 4; i++) { R(g, x + w / 2 + s, y - 3 * s + i * 2 * s, s, s, '#f4ecd8'); R(g, x - w / 2 - 3 * s, y - 3 * s + i * 2 * s, s, s, '#1a1410'); }
}
function legSinger(g, t, o) { // le vieux marin chante seul au coin du feu ; la salle se tait pour l'écouter
  const wake = smooth(t / 5), fire = (0.5 + 0.35 * wake) + 0.13 * Math.sin(t * 9) * Math.sin(t * 3.1); g.drawImage(tavernWall(), 0, 0);
  // la fenêtre : la nuit, la lune, votre navire à quai
  { const x = 404, y = 76, w = 132, h = 100; R(g, x - 8, y - 8, w + 16, h + 18, '#6a4426'); R(g, x - 8, y - 8, w + 16, 2, '#a87440'); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(grad(['#0e1a38', '#1c3058', '#3a5480'], w, h), x, y); orb(g, x + 98, y + 24, 10, '#fff8e0', '#d8dcec'); shine(g, x + 98, y + 24, 60, 50, '#a8c0f0', 0.6); for (let i = 0; i < 16; i++) R(g, x + hash(i, 2) % w, y + hash(i, 3) % 50, 1, 1, '#dce8ff'); calm(g, t, y + 74, y + h, ['#24406c', '#142a4e'], ['#a8c0e8', '#4a6a9c'], 30); const v = vessel(o, 0, 150, { name: false }); sail(g, v, x + 124, y + 80, { img: tint(v.img, v.key, '#2c4070', 0.75) }); for (let i = 0; i < 7; i++) R(g, x + 2 + i * 17, y + 66 + (i % 2) * 3, 2, 2, '#ffdc90'); g.restore(); R(g, x + w / 2 - 2, y, 4, h, '#6a4426'); R(g, x, y + h / 2 - 2, w, 4, '#6a4426'); R(g, x - 12, y + h + 8, w + 24, 6, '#8a5a32'); }
  bottled(g, 22, 63, o, t); trophy(g, 104, 84, 0, t); trophy(g, 132, 84, 1, t); trophy(g, 160, 84, 2, t); hearth(g, t, fire);
  // lui, sur son tonneau, l'accordéon sur les genoux
  const br = Math.sin(t * 2.2), sing = 0.5 + 0.5 * Math.sin(t * 3.4) * Math.sin(t * 1.3 + 1), ox = 248, oy = 304; for (let j = 0; j < 44; j++) { const w = 26 + Math.sin(j / 44 * Math.PI) * 6; R(g, ox - w, oy - 44 + j, w * 2, 1, j % 14 < 3 ? '#4a4a50' : j % 2 ? '#7a4e2a' : '#6e4626'); }
  human(g, ox, oy - 14, { s: 5, k: 0, coat: '#2c4466', legs: '#2a2f38', hat: 'cap', hatC: '#1c2438', beard: '#ece6da', arms: [0.72 + br * 0.12, 0.72 + br * 0.12], rimC: '#ffb050', side: -1, scarf: '#a83a2c', sing }); R(g, ox - 24, oy - 52, 22, 14, '#2a2f38'); R(g, ox + 4, oy - 52, 22, 14, '#22262e'); R(g, ox - 24, oy - 38, 12, 36, '#2a2f38'); R(g, ox + 14, oy - 38, 12, 36, '#22262e'); R(g, ox - 28, oy - 4, 17, 6, '#14161c'); R(g, ox + 13, oy - 4, 17, 6, '#14161c'); squeeze(g, ox, oy - 62, 3, 0.5 + 0.5 * br);
  for (let i = 0; i < 7; i++) { const q = (t * 0.16 + i / 7) % 1; if (q < 0.04) continue; g.globalAlpha = Math.min(1, (1 - q) * 1.6) * wake; note(g, 286 + q * 190 + Math.sin(q * 7 + i) * 12, 206 - q * 150 + Math.sin(q * 11 + i * 2) * 8, i % 2 ? '#ffe0a0' : '#ffc870', i % 3 === 0); } g.globalAlpha = 1;
  // la salle : une bougie par table, les têtes tournées vers lui, le chat devant l'âtre
  R(g, 176, 290, 26, 12, '#1c1614'); R(g, 196, 282, 11, 11, '#1c1614'); R(g, 197, 279, 3, 4, '#1c1614'); R(g, 203, 279, 3, 4, '#1c1614'); R(g, 176, 289, 24, 1, '#ff9a48'); wire(g, 176, 298, 164, 292 - Math.sin(t * 1.6) * 4, '#1c1614'); wire(g, 176, 299, 164, 293 - Math.sin(t * 1.6) * 4, '#1c1614');
  for (const [x, w] of [[336, 128], [488, 130]]) { R(g, x, 268, w, 7, '#7a4e2a'); R(g, x, 268, w, 2, '#c08a50'); R(g, x + 14, 275, 6, 40, '#4a2c18'); R(g, x + w - 20, 275, 6, 40, '#4a2c18'); const cx = x + w / 2; R(g, cx - 2, 256, 5, 12, '#f4ecd8'); R(g, cx - 1, 249 + Math.sin(t * 11 + x), 3, 6, '#ffe080'); shine(g, cx, 252, 70, 56, '#ffb050', 0.6); mug(g, x + 26, 268, 2); mug(g, x + w - 30, 268, 2); }
  [[354, 0], [428, 2], [506, 3], [584, 4]].forEach(([x, k], i) => human(g, x, 322, { s: 3, k, coat: ['#6a3a2a', '#2a5a4a', '#7a6a3a', '#5a3a5a'][i], hat: ['beanie', 'bare', 'cap', 'beanie'][i], hatC: '#8a3a2c', beard: i === 2 ? '#8a5a34' : null, arms: [i % 2 ? 0.9 : 0.3, i % 2 ? 0.3 : 0.9], rimC: '#ffb060', side: -1 }));
  for (let i = 0; i < 4; i++) { const x = [24, 132, 396, 566][i], sw = Math.sin(t * 1.1 + i) * 3; human(g, x + sw, 394, { s: 5, k: i, back: true, flat: '#120a0a', hat: ['cap', 'beanie', 'bare', 'cap'][i], arms: [0.2, 0.2], rimC: '#ffb060', side: i < 2 ? 1 : -1 }); }
  g.save(); g.globalAlpha = 0.5 * (1 - wake); R(g, 0, 0, GW, GH, '#0a0608'); g.restore(); frame(g, 0.65);
}
function legCrest(g, t, o) { // changement de ton : votre pavillon se déroule au-dessus du feu, toute la salle reprend le refrain
  const b = beat(t, 126), roll = ease(span(t, 0.3, 2)), fire = 1.05 + 0.15 * Math.sin(t * 9); g.save(); g.translate(0, Math.round(-b * 1.5)); g.drawImage(tavernWall(), 204, 0); g.drawImage(tavernWall(), 0, 0, 14, GH, 190, 0, 14, GH); g.save(); g.translate(204, 0); g.scale(-1, 1); g.drawImage(tavernWall(), 190, 0, 204, GH, 0, 0, 204, GH); g.restore();
  hearth(g, t, fire, 204, 1.35); bottled(g, 226, 63, o, t); shine(g, 250, 72, 46, 34, '#c8fff0', 0.5 + 0.3 * Math.sin(t * 4)); trophy(g, 342, 84, 0, t); trophy(g, 366, 84, 1, t); trophy(g, 386, 84, 2, t);
  // l'écusson : la grande tenture à vos couleurs, deux petites de chaque côté, les guirlandes
  hanging(g, 272, 4, 62, 122, mine(o), t, { logo: logoOf(o), k: roll, trim: GOLD }); R(g, 266, 0, 74, 5, '#c89a3a'); R(g, 266, 0, 74, 1, '#ffe9a0'); for (const x of [62, 142, 432, 512]) { const k = ease(span(t, 1 + Math.abs(x - 280) / 400, 2.4 + Math.abs(x - 280) / 400)); hanging(g, x, 34, 30, 74, x % 4 ? '#24508c' : mine(o), t + x, { k, trim: GOLD }); } for (let i = 0; i < 34; i++) { const x = i * 18, y = 24 + Math.sin((i % 9) / 9 * Math.PI) * 12, on = Math.sin(t * 4 + i * 2) > -0.5; R(g, x, y, 4, 5, on ? '#ffe08a' : '#a87434'); if (on) shine(g, x + 2, y + 2, 12, 12, '#ffc050', 0.6); }
  shine(g, 304, 60, 170, 110, '#ffd070', 0.35 + 0.2 * b); g.restore();
  // le vieux, debout sur la table, mène le chœur ; de part et d'autre, on danse
  R(g, 214, 262, 176, 9, '#8a5a32'); R(g, 214, 262, 176, 2, '#d8a060'); R(g, 226, 271, 8, 60, '#5a3820'); R(g, 370, 271, 8, 60, '#5a3820'); const br = Math.sin(t * Math.PI * 126 / 60); for (const [x, k, c] of [[238, 1, '#2a5a4a'], [370, 2, '#7a6a3a']]) human(g, x, 264 - (x > 300 ? 1 - b : b) * 5, { s: 3, k, coat: c, hat: x > 300 ? 'bare' : 'beanie', hatC: '#c8402e', arms: [2.5 + br * 0.3, 2.6 - br * 0.3], hold: [null, mug], sing: b, rimC: '#ffc070', side: x > 300 ? -1 : 1 });
  human(g, 304, 262 - b * 4, { s: 4, k: 0, coat: '#2c4466', hat: 'cap', hatC: '#1c2438', beard: '#ece6da', arms: [0.75 + br * 0.15, 0.75 + br * 0.15], scarf: '#a83a2c', sing: 0.4 + b * 0.6, step: b > 0.6 ? 1 : 0, rimC: '#ffc070', side: 1 }); squeeze(g, 304, 214 - b * 4, 2.4, 0.5 + br * 0.5);
  // la salle entière : trois rangs, les chopes en l'air, la mousse qui vole
  for (let r = 0; r < 3; r++) { const s = [2, 3, 5][r], n = [15, 10, 7][r], y = [306, 344, 420][r]; for (let i = 0; i < n; i++) { const x = (i + 0.5) * GW / n + (hash(i, r) % 11) - 5; if (r === 0 && x > 208 && x < 396) continue; const up = (i + r) % 2 ? b : 1 - b; human(g, x, y - up * (3 + r * 3), { s, k: i + r, back: r > 0, flat: r === 2 ? '#1a0e0c' : null, coat: ['#3b4b63', '#6a3a2a', '#2a5a4a', mine(o), '#7a6a3a', '#5a3a5a'][(i + r) % 6], hat: ['cap', 'bare', 'beanie', 'bare'][(i * 3 + r) % 4], hatC: ['#2a2f38', '#8a3a2c', '#e8e0d0'][i % 3], sing: r ? 0 : b, arms: [i % 3 ? 0.4 : 2.5, 2.55 + up * 0.35], hold: [null, (i + r) % 5 === 4 ? null : mug], rimC: '#ffc070', side: x < 300 ? 1 : -1 }); } }
  for (let i = 0; i < 60; i++) { const q = (t * 1.05 + i / 60) % 1, x = hash(i, 5) % GW + (hash(i, 6) % 40 - 20) * q, y = 268 - Math.sin(q * Math.PI) * (20 + hash(i, 7) % 50); R(g, x, y, 2 + i % 2, 2 + i % 2, i % 3 ? '#fff8e0' : '#ffd890'); }
  for (let i = 0; i < 6; i++) { const q = (t * 0.3 + i / 6) % 1; g.globalAlpha = 1 - q; note(g, 40 + i * 98 + Math.sin(q * 8 + i) * 12, 210 - q * 150, '#ffe0a0', i % 2 === 0); } g.globalAlpha = 1; frame(g, 0.55);
}
function legSaga(g, t, o) { // la fumée de sa pipe raconte : votre navire dans la tempête, plus grand que la salle
  const fire = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 3.1), k = smooth(t / 4.5);
  g.drawImage(tavernWall(), 0, 0);
  bottled(g, 22, 63, o, t); trophy(g, 104, 84, 0, t); trophy(g, 132, 84, 1, t); trophy(g, 160, 84, 2, t);
  hearth(g, t, fire);
  // le nuage de fumée : il sort de la pipe, monte, et s'ouvre sur la mer
  const cx = 392, cy = 118, rx = 196 * k, ry = 104 * k, px = 250, py = 228;
  for (let i = 0; i < 34; i++) { const q = i / 34, ex = px + (cx - rx * 0.62 - px) * k + (1 - k) * 40, ey = py + (cy + ry * 0.72 - py) * k - (1 - k) * 70, x = px + (ex - px) * q + Math.sin(q * 7 - t * 1.6) * 9 * q, y = py + (ey - py) * q ** 0.8 + Math.sin(q * 9 - t * 2) * 3; puff(g, x, y, 2 + q * 15 * (0.4 + 0.6 * k), '#a89074', '#dcc6a0', 0.3 + (1 - k) * q * 0.5); }
  if (k > 0.05) {
    const cl = keep('leg-stage', () => sheet(GW, GH, () => {})), q = cl.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, GW, GH);
    q.drawImage(grad(['#6e5a48', '#927a5e', '#c0a47c', '#e8d0a0', '#fff0c8'], GW, 170), 0, 0); orb(q, 470, 70, 20, '#fff8e0', '#f8e4b4');
    q.drawImage(bank(61, 260, 60, ['#e8d2a8', '#b89c78', '#8c7258', '#6c5644']), Math.round(200 - t * 6), 6); q.drawImage(bank(63, 220, 50, ['#e8d2a8', '#b89c78', '#8c7258', '#6c5644']), Math.round(430 - t * 4), 20);
    for (let i = 0; i < 26; i++) { const a = 0.2 + i * 0.11; wire(q, 470 + Math.cos(a) * 28, 70 + Math.sin(a) * 28, 470 + Math.cos(a) * (44 + i % 3 * 12), 70 + Math.sin(a) * (44 + i % 3 * 12), '#ffeec0'); }
    const v = vessel(o, 0, 250, { name: false }), pit = Math.sin(t * 0.9) * 0.16, im = tint(tint(v.img, v.key, '#d8b484', 0.55), `${v.key}s`, '#8a6a48', 0.34, 'source-atop'), hx = cx + v.len / 2, wl = 146 + Math.sin(t * 0.9 + 1.4) * 7;
    const w = { body: '#7c644c', top: '#b4966e', crest: '#fff2d0', foam: 0.5, light: { x: 470, reach: 120, k: 0.5, c: '#ffe4ac', hot: '#fffbe8' } }; swell(q, t, 140, { ...w, amp: 14, len: 54, seed: 2, deep: 60, body: '#927858' }); sail(q, v, hx, wl, { img: im, pitch: pit });
    for (let i = 0; i < 70; i++) { const u = (t * 0.9 + i / 70) % 1, h = hash(i, 91) % 100 / 100; R(q, hx + 2 - u * (20 + h * 40) + (i % 4 ? 0 : u * 40), wl + Math.tan(pit) * v.len / 2 - Math.sin(u * Math.PI) * (6 + h * 16) * (1 + Math.max(0, pit) * 4), 2, 1 + i % 2, i % 3 ? '#fff4d8' : '#ffffff'); }
    swell(q, t, 170, { ...w, amp: 18, len: 70, seed: 3, deep: 70, sp: 1.1 }); swell(q, t, 204, { ...w, amp: 18, len: 96, seed: 5, deep: 90, sp: 1.2, body: '#5e4a3a', top: '#967a5a' }); flock(q, t, 5, 330, 60, 8, -1, '#fff6e0');
    // le bord du nuage : des volutes qui tournent, l'image se perd dedans
    q.globalCompositeOperation = 'destination-in'; q.drawImage(keep(`leg-mask${Math.round(k * 24)}|${Math.floor(t * 8) % 24}`, () => sheet(GW, GH, (m) => { const tt = (Math.floor(t * 8) % 24) / 24 * Math.PI * 2; for (let y = 0; y < GH; y += 1) for (let x = 180; x < GW; x += 2) { const a = Math.atan2((y - cy) / ry, (x - cx) / rx), d = Math.hypot((x - cx) / rx, (y - cy) / ry), e = 0.88 + 0.07 * Math.sin(a * 7 + tt) + 0.05 * Math.sin(a * 13 - tt) + 0.03 * Math.sin(a * 23 + tt * 2); if (d < e - 0.12 || d < e - 0.12 * BAYER[((y & 3) << 2) + ((x >> 1) & 3)] / 16) R(m, x, y, 2, 1, '#ffffff'); } })), 0, 0); q.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2 + Math.sin(t * 0.4 + i) * 0.05, r = 0.93 + 0.05 * Math.sin(t * 0.8 + i * 1.7); puff(g, cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, (8 + hash(i, 3) % 11) * k, '#a89074', '#dcc6a0', 0.32 + 0.14 * Math.sin(t + i * 2)); }
    shine(g, cx, cy, rx * 1.35, ry * 1.4, '#ffd890', 0.2 * k); g.drawImage(cl, 0, 0);
  }
  // le vieux marin au coin du feu, la pipe aux lèvres ; de l'autre main, il montre la vague
  const ox = 222, oy = 292; human(g, ox, oy, { s: 3, k: 0, coat: '#2c4466', hat: 'cap', hatC: '#1c2438', beard: '#ece6da', arms: [1.5 + Math.sin(t * 0.9) * 0.35, 1.62], rimC: '#ffb050', side: -1, scarf: '#a83a2c' });
  R(g, ox + 5, oy - 56, 20, 2, '#5a3418'); R(g, ox + 5, oy - 56, 20, 1, '#9a6434'); R(g, ox + 23, oy - 63, 8, 10, '#7a4620'); R(g, ox + 23, oy - 63, 2, 10, '#b0703a'); R(g, ox + 23, oy - 63, 8, 2, Math.sin(t * 2.4) > 0 ? '#ffb050' : '#e8702c'); shine(g, ox + 27, oy - 64, 16, 14, '#ff9040', 0.5 + 0.3 * Math.sin(t * 2.4));
  // ceux qui l'écoutent, de dos, à la table
  R(g, 316, 304, 284, 8, '#6e4626'); R(g, 316, 304, 284, 2, '#b88048'); for (const x of [340, 430, 520, 580]) { mug(g, x, 304, 2); }
  for (let i = 0; i < 5; i++) { const x = 320 + i * 62; human(g, x, 392 + (i % 2) * 8, { s: 4, k: i, back: true, flat: '#160c0c', hat: ['cap', 'bare', 'beanie', 'cap', 'bare'][i], arms: [0.2, i === 2 ? 2.4 : 0.2], hold: [null, i === 2 ? mug : null], rimC: '#ffb060', side: -1 }); }
  frame(g, 0.6);
}
export const LEG = [[0, 14, legSinger], [14, 30, legSaga], [30, 48, legCrest]];
