// « Ni foi ni loi » : le gros tambour de la chanson, et les deux scènes des complices, le banquier sous son bureau, puis le bar où
// l'homme au feutre trinque avec le passeur. Pour bigend-ombre.js.
import { R, hash } from './pixel.js';
import { GW, GH, keep, sheet, grad, calm, vessel, sail, tint, shine, oval, human, smooth, span, frame, starry, SKINS } from './bigfilm.js';
import { bankman, arm, beam, glints } from './bigcast.js';
import { boss, BOSS, BOSS_COAT, felt, lids } from './bigmob.js';
import { notes } from './bigitems.js';
import { stood, HOOD } from './bigmeet.js';

// Les coups du gros tambour, en secondes, mesurés sur victoire-ombre.mp3 (il se tait de 34,7 à 43,1).
const DRUM = [3.86, 5.6, 7.29, 9.02, 10.73, 12.43, 14.15, 15.9, 17.6, 19.3, 21.01, 22.72, 24.4, 26.12, 27.82, 29.53, 31.21, 32.95, 34.68, 43.08, 43.99, 44.81, 45.7, 46.52, 47.42, 48.25, 49.15];
export const kick = (T, L = DRUM) => L.reduce((m, h) => (T >= h && T < h + 1.4 ? Math.max(m, Math.exp((h - T) * 4.2)) : m), 0); // l'éclat d'un coup : 1 à l'instant du coup, puis il retombe
export const struck = (T) => DRUM.filter((h) => T >= h).length; // combien de coups déjà
export const swing = (T) => { const i = struck(T); return i && i < DRUM.length && DRUM[i] - DRUM[i - 1] < 2 ? Math.abs(Math.cos(Math.PI * (T - DRUM[i - 1]) / (DRUM[i] - DRUM[i - 1]))) : 0; }; // 1 à chaque coup, 0 entre deux : les chopes se cognent en mesure
export const BANQUE = 15.9, BAR = 21.01; // les deux scènes, chacune sur un coup : trois coups pour le banquier, deux pour le bar (demande du propriétaire, 2026-12-24)
const CLINK = 22.72; // au bar, le coup où les billets pleuvent et où la capuche sourit
const VIOLET = '#b48aff';
export const tin = (g, x, y, s) => { R(g, x - 3 * s, y - 6 * s, 6 * s, 7 * s, '#8a8698'); R(g, x - 3 * s, y - 6 * s, s, 7 * s, '#d8d4e8'); R(g, x + 2 * s, y - 6 * s, s, 7 * s, '#54506a'); R(g, x - 3 * s, y - 7 * s, 6 * s, 2 * s, '#f8f0e0'); R(g, x + 3 * s, y - 4 * s, s, 4 * s, '#6e6a80'); };

// ---------- Le banquier : trois heures du matin, sous son bureau, sa tirelire dans les bras ----------
const piggy = (g, x, y, s) => { const P = (a, b, w, h, c) => R(g, x + a * s, y + b * s, w * s, h * s, c), C = '#e88a9c', L = '#f8b4c0', D = '#b85c70'; oval(g, x, y, 7 * s, 5 * s, C, D); oval(g, x - s, y - 1.6 * s, 4.6 * s, 2.4 * s, L); P(-9, -2, 4, 4, L); P(-9, -2, 1, 4, D); P(-8.4, -0.8, 0.8, 1.6, '#6a2c3c'); P(-5, -6.4, 2, 2.6, D); P(-1.6, -5.4, 3.6, 0.8, '#6a2c3c'); P(-5.4, -2.2, 1, 1.2, '#2a1018'); P(-5, 3.6, 2, 2.4, D); P(3, 3.6, 2, 2.4, D); };
export function shaBanker(g, t, o) {
  const T = t + BANQUE, k = kick(T), who = kick(T, [17.6]), jolt = Math.round(k * 5), shake = Math.round(Math.sin(t * 46) * 1.4), look = T > 17.5, z = smooth(span(T, 17.9, 19)), hide = smooth(span(T, 19.3, 19.6)); // who : l'ombre du feutre derrière la porte vitrée ; hide : au troisième coup, il se cache derrière sa tirelire
  g.save(); g.translate(300, 168); g.scale(1 + z * 0.9, 1 + z * 0.9); g.translate(-300 + z * 20, -168 - z * 76);
  g.drawImage(keep('sha-bank', () => sheet(GW, GH, (q) => {
    q.drawImage(grad(['#1e1826', '#2c2230', '#241a26'], GW, 252), 0, 0); for (let x = 0; x < GW; x += 75) { R(q, x + 8, 16, 59, 214, '#30242e'); R(q, x + 8, 16, 59, 1, '#4c3a48'); R(q, x + 8, 16, 1, 214, '#4c3a48'); R(q, x + 66, 16, 1, 214, '#181018'); } R(q, 0, 238, GW, 14, '#1a1218'); R(q, 0, 238, GW, 1, '#4c3a48');
    q.drawImage(grad(['#4a1e30', '#331424', '#1e0c18'], GW, GH - 252), 0, 252); for (let y = 262; y < GH; y += 12) R(q, 0, y, GW, 1, '#2a101e');
    R(q, 26, 54, 92, 198, '#17101a'); R(q, 32, 60, 80, 192, '#4a3226'); R(q, 32, 60, 80, 2, '#7a5640'); R(q, 40, 184, 64, 56, '#3a261c'); R(q, 40, 184, 64, 1, '#6a4a36'); R(q, 101, 172, 6, 6, '#e0b050'); R(q, 38, 68, 68, 100, '#17101a'); // la porte, son carreau dépoli
    R(q, 494, 192, 92, 74, '#3c4650'); R(q, 494, 192, 92, 3, '#78848e'); R(q, 500, 200, 80, 60, '#525e68'); oval(q, 540, 230, 13, 13, '#c8d0d8', '#94a0aa'); oval(q, 540, 230, 5, 5, '#3c4650'); for (const [a, b, c, d] of [[494, 194, 586, 264], [586, 194, 494, 264]]) for (let i = 0; i <= 22; i++) { const x = a + (c - a) * i / 22, y = b + (d - b) * i / 22; R(q, x - 2, y - 2, 5, 4, i % 2 ? '#a8aeb8' : '#6c7480'); } R(q, 531, 224, 18, 16, '#d8a83c'); R(q, 531, 224, 18, 2, '#ffe08a'); R(q, 535, 217, 10, 7, '#8a8e98'); R(q, 537, 219, 6, 5, '#525e68'); R(q, 538, 230, 4, 6, '#5a3a10'); // le coffre, sous ses chaînes
  })), 0, 0);
  // le carreau de la porte : au deuxième coup, un feutre s'y découpe
  { const x = 40, y = 70, w = 64, h = 96; g.drawImage(grad(['#3a3052', '#2c2440'], w, h), x, y); if (k > 0.02) { g.save(); g.globalAlpha = Math.min(1, k * 1.2); R(g, x, y, w, h, '#c8a0ff'); g.restore(); } if (T > 17.55) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha = 0.35 + 0.65 * who; const P = (a, b, c, d, C) => R(g, x + 32 + a * 4.4, y + 134 + b * 4.4, c * 4.4, d * 4.4, C); felt(P, '#0c0814', '#0c0814'); P(-2, -23, 5, 6, '#0c0814'); P(-5, -18, 11, 18, '#0c0814'); g.restore(); } for (let i = 0; i < 3; i++) R(g, x, y + 24 + i * 24, w, 1, '#221a30'); shine(g, x + 32, y + 50, 90, 90, '#a070ff', 0.7 * k); }
  // la fenêtre : la flotte aux fanaux violets, à chaque coup elle inonde la pièce
  { const x = 440, y = 34, w = 136, h = 112; R(g, x - 7, y - 7, w + 14, h + 14, '#4a3226'); R(g, x - 7, y - 7, w + 14, 2, '#7a5640'); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(grad(['#080612', '#140e26', '#2c1e4a'], w, 82), x, y); starry(g, t, 30, GW, 80); calm(g, t, y + 78, y + h, ['#1e1636', '#0c0818'], ['#4a3c78', '#6a58a0'], 26);
    [[1, 120, 86, 9, 70], [0, 176, 98, 14, 116]].forEach(([i, L, wl, sp, x0], n) => { const v = vessel(o, i, L, { name: false }), bx = x + x0 + t * sp; sail(g, v, bx, y + wl, { img: tint(tint(v.img, v.key, '#3a2a66', 0.88), `${v.key}n`, '#120c22', 0.5, 'source-atop') }); for (const f of [0.92, 0.45]) { const lx = bx + v.x(f), ly = y + wl + v.deck(f) - 5; shine(g, lx, ly, 20 + k * 26, 18 + k * 22, '#a070ff', 0.75 + k * 0.25); R(g, lx - 1, ly - 1, 2 + n, 3, '#f0e4ff'); } }); g.restore(); R(g, x + w / 2 - 2, y, 4, h, '#4a3226'); R(g, x, y + 54, w, 3, '#4a3226'); shine(g, x + w / 2, y + 60, 150 + k * 170, 110 + k * 130, '#8a5ae0', 0.25 + k * 0.6); }
  // sous le bureau : lui, recroquevillé, les yeux ronds ; tout tremble
  R(g, 192, 186, 172, 110, '#0c070c'); g.save(); g.beginPath(); g.rect(192, 196, 172, 100); g.clip(); { const s = 6.4, x = 276 + shake, y = 366 + jolt * 0.6, S = '#e8c4a4'; bankman(g, x, y, s, { skin: S, arms: [null, null] }); const dx = look ? -0.9 : T < 16.5 ? 0.9 : Math.floor(t * 4) % 2 ? 0.9 : -0.9;
    R(g, x - 2 * s, y - 23.1 * s, 5 * s, 4.2 * s, S); for (const e of [-1.7, 1.5]) { oval(g, x + (e + 0.6) * s, y - 21.6 * s, 1.4 * s, 1.45 * s, '#fbfbff', '#fbfbff'); R(g, x + (e + 0.3 + dx * 0.9) * s, y - 22 * s, 0.7 * s, 0.9 * s, '#14161c'); } // des yeux ronds, la pupille en tête d'épingle
        for (const e of [-1, 1]) for (let j = 0; j < 12; j++) R(g, x + 0.5 * s + e * (4 + j) - 1, y - 24.3 * s + j * 0.45, 2, 3, '#7a7a74'); R(g, x - 1.2 * s, y - 19.9 * s, 3.4 * s, 0.7 * s, '#b0b0aa'); { const b = Math.floor(t * 18) % 2; R(g, x - 1.1 * s, y - 19.2 * s, 3.2 * s, 1.4 * s, '#4a1418'); R(g, x - 1.1 * s, y - 19.2 * s, 3.2 * s, 0.4 * s, '#ffffff'); R(g, x - 1.1 * s, y - 18.2 * s - b * 2, 3.2 * s, 0.4 * s, '#ffffff'); R(g, x - 2 * s, y - 17.6 * s, 5 * s, 0.8 * s, S); } // les sourcils en accent circonflexe, les dents qui claquent
    for (const e of [-1, 1]) { R(g, x + e * 44 - 17, 268, 34, 40, '#18202c'); R(g, x + e * 44 - 17, 268, 34, 3, '#2c3c52'); } const px = x + 2, py = 276 - hide * 21; piggy(g, px, py, 3.5); for (const e of [-1, 1]) { beam(g, x + e * 30, 266, px + e * 24, py + 8, 15, '#2c3c52'); R(g, px + e * 18 - 7, py + 2, 14, 11, S); } }
  for (let i = 0; i < 4; i++) { const u = (t * 1.1 + i / 4) % 1, e = i % 2 ? 1 : -1; R(g, 279 + e * (22 + u * 16), 224 - Math.sin(u * 2.6) * 10 + u * 34, 3, 5, '#c8ecf8'); } g.restore(); // il sue à grosses gouttes
  shine(g, 278, 240, 90, 60, '#a070ff', 0.18 + k * 0.5);
  // le bureau, qui saute à chaque coup : la lampe verte, le téléphone décroché, les papiers
  { const y = 182 - jolt; R(g, 110, y, 336, 14, '#7a4a30'); R(g, 110, y, 336, 3, '#b8784c'); R(g, 110, y + 13, 336, 2, '#2c1812'); for (const x of [122, 364]) { R(g, x, y + 15, 70, 114 + jolt, '#5a3424'); R(g, x, y + 15, 3, 114 + jolt, '#7a4a30'); for (let i = 0; i < 3; i++) { R(g, x + 8, y + 24 + i * 34, 54, 27, '#6a4030'); R(g, x + 8, y + 24 + i * 34, 54, 1, '#9a6444'); R(g, x + 30, y + 35 + i * 34, 10, 4, '#e0b050'); } }
    const lx = 176; R(g, lx - 12, y - 4, 26, 4, '#c89a3c'); R(g, lx, y - 32, 3, 28, '#c89a3c'); for (let j = 0; j < 11; j++) R(g, lx - 16 - j * 0.8, y - 44 + j, 36 + j * 1.6, 1, j < 2 ? '#8ae0b0' : '#2c8a5c'); R(g, lx - 20, y - 33, 44, 3, '#fff4c8'); shine(g, lx + 2, y - 26, 70, 40, '#ffe8a0', 0.75 - 0.3 * k);
    const j2 = Math.round(k * 12); R(g, 368, y - 16, 34, 16, '#1c1c24'); R(g, 374, y - 22, 22, 7, '#30303c'); for (let i = 0; i < 26; i++) R(g, 398 + i * 0.5 + Math.sin(i * 1.4) * 2, y - 6 + i * 2, 3, 2, '#3c3c48'); R(g, 405 + Math.sin(t * 3) * 4, y + 46, 9, 26, '#30303c'); R(g, 402 + Math.sin(t * 3) * 4, y + 44, 14, 7, '#1c1c24'); R(g, 402 + Math.sin(t * 3) * 4, y + 68, 14, 7, '#1c1c24'); // le combiné pend
    for (let i = 0; i < 4; i++) R(g, 246 + (i % 2) * 5, y - 4 - i * 3 - Math.round(j2 * i / 3), 60, 3, i % 2 ? '#e8e0cc' : '#f8f2e0'); R(g, 324, y - 9 - j2, 14, 9, '#f0ece0'); R(g, 338, y - 7 - j2, 3, 5, '#c8c4b8'); } g.restore();
  g.save(); g.globalAlpha = 0.24 * (1 - k); R(g, 0, 0, GW, GH, '#120a24'); g.restore(); frame(g, 0.65);
}

// ---------- Le bar : le feutre et la capuche. L'un hurle de rire, l'autre sourit pour la première fois ----------
export function shaBar(g, t, o) {
  const T = t + BAR, k = kick(T), c = swing(T), rain = smooth(span(T, CLINK - 0.1, CLINK + 0.2)), smile = smooth(span(T, CLINK - 0.2, CLINK + 0.2)), pump = Math.abs(Math.sin(t * 9)) * 4;
  g.drawImage(keep('sha-bar', () => sheet(GW, GH, (q) => {
    q.drawImage(grad(['#1a1024', '#2a1a32', '#1e1226'], GW, GH), 0, 0); for (let x = 0; x < GW; x += 50) { R(q, x, 0, 2, 262, '#120a18'); R(q, x + 2, 0, 1, 262, '#3e2a4a'); }
    for (const y of [70, 118]) { R(q, 206, y, 188, 5, '#4a3040'); R(q, 206, y, 188, 1, '#7a5468'); for (let i = 0; i < 18; i++) { const C = ['#6a3a5c', '#4c5a7c', '#8a6a3c', '#5c3c6c', '#3a5464'][(i * 3 + y) % 5], h = 20 + hash(i, y) % 13; R(q, 212 + i * 10, y - h, 7, h, C); R(q, 214 + i * 10, y - h - 6, 3, 6, C); R(q, 213 + i * 10, y - h + 3, 1, h - 6, '#e0ccff'); } }
  })), 0, 0);
  // l'enseigne au néon, une ancre violette, qui s'allume à chaque coup
  { const on = 0.25 + 0.75 * k, C = on > 0.45 ? '#f0e4ff' : on > 0.3 ? VIOLET : '#5a3c8a', x = 510, y = 40; for (const [a, b, w, h] of [[-2, 8, 4, 48], [-12, 16, 24, 4], [-26, 38, 4, 10], [22, 38, 4, 10], [-22, 48, 8, 4], [14, 48, 8, 4], [-14, 52, 28, 4], [-5, 0, 10, 3], [-5, 7, 10, 3], [-7, 2, 3, 6], [4, 2, 3, 6]]) R(g, x + a, y + b, w, h, C); shine(g, x, y + 30, 90 + k * 160, 80 + k * 120, '#a070ff', 0.25 + 0.75 * k); }
  // la salle, derrière : des ombres qui lèvent leur chope
  [[52, 0], [128, 1], [446, 2], [562, 3]].forEach(([x, i]) => human(g, x, 262 - pump * (i % 2 ? 1 : 0.6), { s: 4, k: i, flat: '#0c0814', hat: ['beanie', 'cap', 'bare', 'cap'][i], arms: i % 2 ? [2.6 + c * 0.2, 0.3] : [0.3, 2.6 + c * 0.2], hold: i % 2 ? [(q, X, Y, s) => tin(q, X, Y, s * 0.8), null] : [null, (q, X, Y, s) => tin(q, X, Y, s * 0.8)], rimC: '#a88ae8', side: x < 300 ? 1 : -1 }));
  shine(g, 300, 150, 260, 150, '#8a58e8', 0.3 + 0.5 * k);
  const laugh = Math.round(Math.abs(Math.sin(t * 11)) * 5 * (0.4 + rain * 0.6)), s = 7, bx = 206, by = 304 - laugh, hx = 402, hy = 308 - Math.round(smile * pump * 0.6), mx = 306, my = 196 - c * 12, gap = 11 + (1 - c) * 24;
  // la capuche : la pipe au bec, la braise ; au deuxième coup, un sourire
  stood(g, t, hx, hy, 6.6, true, false); if (smile > 0) { const P = (a, b, w, h, C) => R(g, hx + a * 6.6, hy + b * 6.6, w * 6.6, h * 6.6, C); g.save(); g.globalAlpha = smile; P(-2, -18.9, 3.2, 1.1, '#f0e4d0'); P(-2.4, -19.5, 0.6, 0.9, '#f0e4d0'); P(-1.2, -18.9, 0.2, 1.1, '#8a7a6a'); P(-0.1, -18.9, 0.2, 1.1, '#8a7a6a'); g.restore(); }
  // le patron : tête renversée, la dent en or, le bras sur l'épaule du voisin
  boss(g, t, bx, by, s, { grin: true, smoke: false, arms: [2.5 + Math.sin(t * 9) * 0.12, null], hold: [(q, X, Y) => { notes(q, X - 2, Y - 2, 2.2, 3); }, null], side: 1 }); lids(g, bx, by, s, 0.6, 0); R(g, bx - 1.2 * s, by - 18.4 * s, 3.6 * s, (0.5 + 0.9 * Math.abs(Math.sin(t * 11))) * s, '#4a1418'); if (k > 0.3) glints(g, t, bx + 1.6 * s, by - 18.8 * s, 6, 2);
  // les deux chopes : elles se cognent au tambour
  arm(g, bx + 4.4 * s, by - 14.4 * s, mx - gap, my + 18, 3 * s, BOSS_COAT, BOSS); arm(g, hx - 4 * 6.6, hy - 14 * 6.6, mx + gap, my + 18, 3 * 6.6, HOOD[0], SKINS[4]); tin(g, mx - gap, my + 14, 4.4); tin(g, mx + gap, my + 14, 4.4);
  if (k > 0.22) for (let i = 0; i < 46; i++) { const q = 1 - k, a = -Math.PI * (0.08 + (hash(i, 5) % 84) / 100), r = q * (30 + hash(i, 6) % 80); R(g, mx + Math.cos(a) * r, my - 14 + Math.sin(a) * r + q * q * 80, 3, 3, i % 3 ? '#f4ecff' : '#c8a8f0'); }
  // les billets de la banque pleuvent
  if (rain > 0) for (let i = 0; i < 40; i++) { const u = T - CLINK - (hash(i, 8) % 100) / 100 * 1.1; if (u < 0) continue; const y = -14 + u * (110 + hash(i, 9) % 70), x = hash(i, 10) % GW + Math.sin(u * 4 + i) * 12, f = Math.abs(Math.cos(u * 5 + i)); if (y > 252) continue; R(g, x, y, 13, 2 + f * 5, i % 2 ? '#8cc88c' : '#6cb070'); R(g, x + 5, y + 0.5, 3, 1 + f * 4, '#f0ece0'); }
  // la table : le sac de la banque, les liasses, une bougie
  g.drawImage(keep('sha-bartop', () => sheet(GW, 84, (q) => { q.drawImage(grad(['#5c3828', '#442818', '#2a180e'], GW, 84), 0, 0); R(q, 0, 0, GW, 3, '#a87050'); for (let i = 0; i < 46; i++) R(q, hash(i, 1) % GW, 6 + hash(i, 2) % 74, 24 + i, 1, i % 2 ? '#6e4430' : '#341c10'); })), 0, 252); shine(g, 300, 268, 280, 60, '#a070f0', 0.25 + 0.55 * k);
  for (const [x, y, n] of [[96, 292, 6], [132, 304, 9], [170, 294, 5], [470, 300, 8], [506, 290, 5]]) notes(g, x, y, 2, n);
  { const x = 300, y = 306; oval(g, x, y - 20, 30, 24, '#c8b48c', '#8c7850'); R(g, x - 11, y - 54, 22, 14, '#c8b48c'); R(g, x - 14, y - 44, 28, 5, '#8a3a2c'); oval(g, x, y - 18, 13, 13, '#8c7850'); oval(g, x, y - 18, 10, 10, '#f2cf4a', '#c89a2c'); R(g, x - 1, y - 25, 3, 14, '#a87c1c'); notes(g, x - 4, y - 50, 1.5, 3); notes(g, x + 6, y - 53, 1.3, 2); }
  g.save(); g.globalAlpha = 0.16 * (1 - k); R(g, 0, 0, GW, GH, '#120a24'); g.restore(); frame(g, 0.6);
}
