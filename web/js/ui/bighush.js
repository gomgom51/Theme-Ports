// L'affaire est étouffée, en grand écran : la douane trouve la cargaison, un mot de la Mafia, et l'agent oublie tout. Il garde la
// marchandise (le prix de son silence) ; dehors, l'homme au feutre note votre dette dans son petit carnet noir : un trait, un service.
import { R, hash, clamp01 } from './pixel.js';
import { bigFilm, GW, GH, keep, sheet, grad, wire, shine, human, smooth, span, oval, frame, vessel, sail, starry, orb, dark, lite } from './bigfilm.js';
import { captain, arm, beam, eyes, pop, fade, cut, step, tune } from './bigcast.js';
import { AMBER, boss, BOSS_COAT, lids, darkQuay, nightShip, streetLamp, sedan, hound } from './bigmob.js';
import { EMBLEM, stamp } from './bigmarks.js';
import { landOf } from './bigabroad.js';
import { wayOf, goods, paintGoods, setDown } from './bigparcel.js';

// La marchandise d'une affaire noire (sim/dark.js) : l'emballage qui lui va. Des gens ou une grève : rien que le dossier.
const CARGO = { armes: [1, 0], drogue: [4, 0], contrefacons: [0, 0], cigarettes: [0, 1], dechets: [5, 2], sanction: [1, 1], brut: [5, 1] };
const seizedOf = (o) => o.parcel || (CARGO[o.cargo] ? { kind: CARGO[o.cargo][0], size: 2, tone: CARGO[o.cargo][1] } : o.cargo ? null : { kind: 1, size: 2, tone: 0 });

const BLUE = '#2f4a6a', CROWN = ['#34587c', '#14243a', '#e8c050'], SK = '#e8b98f', PALE = '#dde2d2', RED = '#c8342c';
const agent = (g, x, y, s, p = {}) => { // l'agent des douanes : sa casquette bleue, sa grosse moustache
  human(g, x, y, { s, k: 0, coat: BLUE, legs: '#1a2438', hat: 'officer', crown: CROWN, ...p }); if (p.back) return; const P = (a, b, w, h, c) => R(g, Math.round(x) + a * s, Math.round(y) + b * s, w * s, h * s, c); P(-3.4, -19.8, 3.6, 1.4, '#5a3a22'); P(0.8, -19.8, 3.6, 1.4, '#5a3a22'); P(-1, -20.2, 3, 1, '#6e4a2c'); P(-3, -16.6, 1.6, 1, '#e8c050'); P(2.6, -16.6, 1.6, 1, '#e8c050');
};
const sweat = (g, t, x, y, s, n = 5) => { for (let i = 0; i < n; i++) { const u = (t * 0.9 + i / n) % 1, d = i % 2 ? 1 : -1, X = x + 0.5 * s + d * (3.4 + u * 2.2 + (i % 3) * 0.5) * s, Y = y - (24.5 - u * u * 7 + (i % 3) * 0.6) * s, q = Math.max(2, Math.round(s * 0.42)); g.save(); g.globalAlpha = 1 - u * u; R(g, X, Y, q, q * 1.5, '#a8dcf4'); R(g, X, Y, Math.max(1, q / 2), q * 0.7, '#ffffff'); g.restore(); } }; // la sueur, autour de la tête
const wideEyes = (g, x, y, s) => { for (const e of [-2, 0.8]) { R(g, x + e * s, y - 22.6 * s, 2.2 * s, 2.8 * s, '#ffffff'); R(g, x + (e + 0.8) * s, y - 21.4 * s, 0.6 * s, 0.6 * s, '#14161c'); } };
const handset = (g, x, y, s, c) => { R(g, x, y, 1.6 * s, 7 * s, c); R(g, x - 1 * s, y - 0.6 * s, 2.8 * s, 2.2 * s, c); R(g, x - 1 * s, y + 5.4 * s, 2.8 * s, 2.2 * s, c); R(g, x, y, 0.5 * s, 7 * s, lite(c, 0.3)); };

// ---------- Le bureau des douanes, la nuit ----------
const PH = { ring: 1.5, pick: 2.5, split: 3.1, word: 4, pale: 4.5, back: 6, hang: 6.7, eat: 7, gulp: 8.4, keep: 8.8, nice: 10, go: 10.4, quay: 11.6, book: 13.1, line: 14, shut: 15.3, end: 17 };
const room = () => keep('hush-room', () => sheet(GW, GH, (q) => {
  const FL = 248; q.drawImage(grad(['#22383c', '#365452', '#2c4644'], GW, FL), 0, 0); R(q, 0, 172, GW, 4, '#1a2a2c'); R(q, 0, 176, GW, FL - 176, '#24383a'); for (let x = 0; x < GW; x += 40) { R(q, x, 180, 2, FL - 184, '#182628'); R(q, x + 2, 180, 1, FL - 184, '#36504f'); }
  q.drawImage(grad(['#5a4232', '#3c2a20', '#281b15'], GW, GH - FL), 0, FL); R(q, 0, FL, GW, 4, '#1a1210'); for (let i = -12; i < 13; i++) wire(q, 300 + i * 40, FL + 4, 300 + i * 78, GH, '#281b15');
  for (let i = 0; i < 2; i++) { const x = 12 + i * 50; R(q, x, 120, 46, 130, '#6a7478'); R(q, x, 120, 46, 3, '#98a4a6'); R(q, x + 43, 120, 3, 130, '#4a5458'); for (let j = 0; j < 4; j++) { R(q, x + 3, 126 + j * 31, 40, 27, '#7c888a'); R(q, x + 3, 126 + j * 31, 40, 2, '#a4b0b0'); R(q, x + 17, 136 + j * 31, 12, 3, '#3a4448'); R(q, x + 15, 129 + j * 31, 16, 5, '#e8e0c8'); } }
  for (let j = 0; j < 9; j++) R(q, 18 + hash(j, 2) % 6, 117 - j * 5, 34 + hash(j, 5) % 6, 4, ['#d8c8a0', '#b88a5c', '#c8b898'][j % 3]); // les dossiers empilés
  R(q, 386, 34, 132, 104, '#1c1612'); R(q, 392, 40, 120, 92, '#0c1634'); // la fenêtre, à barreaux
  oval(q, 244, 74, 24, 24, '#caa04a', '#9a7430'); oval(q, 244, 74, 19, 19, '#1f3a54'); R(q, 242, 60, 4, 26, '#e8c868'); R(q, 236, 66, 16, 3, '#e8c868'); for (let i = 0; i < 9; i++) for (const d of [-1, 1]) R(q, 243 + d * (i + 2), 86 - Math.round(i * i * 0.1), 2, 3, '#e8c868'); oval(q, 244, 59, 3, 3, '#e8c868'); // l'écusson : une ancre
}));
const clock = (g, t, x, y) => { oval(g, x, y, 15, 15, '#1a2224'); oval(g, x, y, 12, 12, '#f0ead8'); wire(g, x, y, x + 4, y - 6, '#20262a'); const a = t * 0.8; wire(g, x, y, x + Math.sin(a) * 9, y - Math.cos(a) * 9, RED); };
const seal = (g, x, y) => { R(g, x - 13, y - 7, 26, 7, '#3a2a20'); R(g, x - 13, y - 2, 26, 2, RED); R(g, x - 4, y - 17, 8, 11, '#a8683a'); oval(g, x, y - 19, 6, 5, '#c8864c'); };
const plant = (g, t, x, y) => { R(g, x - 8, y - 13, 16, 13, '#b8583a'); R(g, x - 10, y - 15, 20, 4, '#d8744c'); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42 + Math.sin(t * 1.4 + i) * 0.05; for (let j = 0; j < 17; j++) { const q = j / 17; R(g, x + Math.sin(a) * j * 1.3 - 1, y - 15 - Math.cos(a) * j + q * q * Math.abs(i - 3) * 2.6, 3, 2, i % 2 ? '#3f8a4c' : '#5cae5c'); } } };
const doily = (g, x, y, w, k) => { for (let i = 0; i < w; i++) { const d = 7 + Math.abs(Math.sin(i / 5)) * 5; R(g, x - w / 2 + i, y - 2, 1, 2 + d * k, i % 5 < 1 ? '#d8d4cc' : '#fbf8f0'); } };
const tape = (g, b, x, y) => { R(g, x - b.w / 2 - 1, y - b.h * 0.56, b.w + 2, 7, '#f4e060'); for (let i = 0; i < b.w; i += 12) R(g, x - b.w / 2 + i, y - b.h * 0.56, 5, 7, '#20242a'); }; // le ruban de la saisie
function office(g, t, o) {
  g.drawImage(room(), 0, 0); { g.save(); g.beginPath(); g.rect(392, 40, 120, 92); g.clip(); g.translate(300, 30); starry(g, t, 40, 260, 70); g.translate(-300, -30); orb(g, 488, 62, 9, '#f4f0dc', '#d8d4c0'); R(g, 392, 116, 120, 16, '#1c2a48'); for (const [x, h] of [[404, 34], [446, 46]]) { R(g, x, 116 - h, 3, h, '#3a4c7c'); R(g, x - 10, 116 - h, 40, 3, '#3a4c7c'); if (Math.sin(t * 3 + x) > 0) R(g, x, 113 - h, 3, 3, '#ff5a4a'); } g.restore(); for (let i = 1; i < 6; i++) R(g, 391 + i * 20, 40, 3, 92, '#1c1612'); R(g, 392, 84, 120, 3, '#1c1612'); }
  clock(g, t, 172, 62); const pk = seizedOf(o), way = wayOf(pk), b = pk && goods(pk, 5), s = 5;
  const rung = t > PH.ring && t < PH.pick, talk = t > PH.pick && t < PH.hang, ate = span(t, PH.eat, PH.gulp), kp = smooth(span(t, PH.keep, PH.keep + 0.55)), pot = smooth(span(t, PH.keep + 0.55, PH.nice)), leave = smooth(span(t, PH.go + 0.3, PH.quay)), nod = talk && t > PH.back ? Math.abs(Math.sin(t * 13)) * 4 : 0;
  const lean = smooth(span(t, PH.keep - 0.3, PH.keep)) * (1 - smooth(span(t, PH.nice, PH.nice + 0.3))) * (way && way !== 'hand' ? 34 : 0), ax = Math.round(236 + lean), ay = Math.round(290 + nod), swallow = t > PH.gulp - 0.25 && t < PH.gulp + 0.15, skin = t > PH.back && t < PH.keep ? PALE : SK, sl = [ax - 19, ay - 78], sr = [ax + 22, ay - 78];
  // l'agent, derrière son bureau
  shine(g, 170, 190, 150, 90, '#c8f0a0', 0.35); agent(g, ax, ay, s, { arms: [null, null], skin }); const scared = t > PH.back && t < PH.eat; if (scared) wideEyes(g, ax, ay, s); else eyes(g, ax, ay, s, t < PH.ring ? 0.6 : rung ? 0.8 : t > PH.nice || !pk ? 0 : t > PH.keep ? 1 : 0, t < PH.ring ? 0.6 : t > (pk ? PH.nice : PH.gulp + 0.4) ? -1 : ate > 0 && ate < 1 ? 0.4 : 0.4); if (scared || (ate > 0 && ate < 1)) sweat(g, t, ax, ay, s);
  if (t < PH.ring) { for (let i = 0; i < 4; i++) { R(g, ax - 9 + i, ay - 116 + i, 3, 2, '#3a2418'); R(g, ax + 13 - i, ay - 116 + i, 3, 2, '#3a2418'); } } // les sourcils froncés
  // le bureau
  R(g, 140, 238, 206, 84, '#6a4630'); R(g, 140, 238, 206, 5, '#3c261a'); for (const x of [150, 252]) { R(g, x, 250, 84, 62, '#5a3a28'); R(g, x, 250, 84, 2, '#865c40'); } R(g, 132, 226, 222, 13, '#a06c48'); R(g, 132, 226, 222, 3, '#c89064'); R(g, 132, 237, 222, 2, '#4a3020');
  R(g, 158, 196, 4, 30, '#c8a04a'); R(g, 148, 222, 24, 5, '#c8a04a'); R(g, 144, 184, 34, 12, '#2f8a5c'); R(g, 144, 184, 34, 3, '#6cc894'); R(g, 148, 196, 26, 3, '#fff4c0');
  if (!ate) { R(g, 200, 228, 50, 8, '#f4f0e4'); R(g, 204, 230, 28, 1, '#8c8878'); R(g, 204, 233, 34, 1, '#8c8878'); }
  { const jx = rung ? Math.sin(t * 60) * 2 : 0, jy = rung ? -Math.abs(Math.sin(t * 24)) * 5 : 0, px = 322 + jx, py = 228 + jy; R(g, px - 15, py - 11, 30, 11, RED); R(g, px - 11, py - 15, 22, 5, lite(RED, 0.2)); oval(g, px, py - 6, 5, 4, '#f4e8d8'); oval(g, px, py - 6, 2, 1, '#7a1c18'); if (!talk) { R(g, px - 18, py - 21, 36, 6, '#a82820'); R(g, px - 19, py - 19, 9, 7, '#a82820'); R(g, px + 10, py - 19, 9, 7, '#a82820'); } if (rung) for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42, r = 30 + Math.sin(t * 24) * 4; for (let j = 0; j < 9; j++) R(g, px + Math.cos(a) * (r + j) - 1, py - 10 + Math.sin(a) * (r + j) - 1, 3, 3, '#ffe48a'); } }
  // ses bras : le tampon levé, qui s'arrête à un doigt du papier ; le téléphone ; le procès-verbal, avalé ; la nappe et la plante
  const L = (x, y) => arm(g, sl[0], sl[1], x, y, 14, '#263c58', skin), Q = (x, y) => arm(g, sr[0], sr[1], x, y, 14, '#3c5c80', skin);
  if (t < PH.pick) { const up = smooth(span(t, 0, 0.9)) - smooth(span(t, 1.25, PH.ring)) * 0.86, X = 216 - up * 30, Y = 222 - up * 62; L(X - 1, Y - 16); seal(g, X, Y + 1); R(g, X - 6, Y - 17, 12, 9, skin); if (t > 1.9) Q(312, 212); else Q(278, 224); }
  else if (talk) { L(222, 224); handset(g, ax + 15, ay - 117, 3.6, '#a82820'); Q(ax + 24, ay - 101); seal(g, 186, 226); }
  else { seal(g, 186, 226); if (ate < 1 && t >= PH.eat - 0.3) { const h = smooth(span(t, PH.eat - 0.3, PH.eat)), w = 44 * (1 - ate * 0.95), X = ax + 3, Y = 226 - h * (226 - (ay - 95)); for (let j = 0; j < 20 * (1 - ate * 0.6); j++) R(g, X - w / 2 + (hash(j, 4) % 3), Y + j - 4, w, 1, j % 5 === 2 ? '#8c8878' : '#f4f0e4'); if (h >= 1) { const ch = Math.floor(t * 9) % 2; R(g, ax - 13 - ch, ay - 98, 5, 9, dark(skin, 0.94)); R(g, ax + 16 + ch, ay - 98, 5, 9, dark(skin, 0.94)); } L(X - w / 2, Y + 6); Q(X + w / 2, Y + 6); }
    else if (swallow) { L(200, 224); Q(270, 224); R(g, ax - 5, ay - 88, 16, 8, skin); }
    else if (way && t > PH.keep - 0.3 && t < PH.nice + 0.15) L(210, 224); else { L(204, 224); Q(268, 224); } }
  // la marchandise saisie, son ruban ; puis un meuble comme un autre
  const gx = 402, gy = 322; if (way === 'ground') { setDown(g, b, gx, gy); if (kp < 0.2) tape(g, b, gx, gy); const top = gy + 1 - b.h; if (kp > 0) { doily(g, gx, top, b.w + 4, kp); if (t < PH.nice + 0.15) { const X = pot > 0 ? 330 + (gx - 330) * pot : 330 + (gx - 330) * kp, Y = pot > 0 ? Math.min(206, top - 22) + (top - 1 - Math.min(206, top - 22)) * pot * pot : top - 6; if (pot > 0) plant(g, t, X, Y); Q(X - (pot > 0 ? 8 : b.w * 0.3), pot > 0 ? Y - 8 : Y); } else plant(g, t, gx, top - 1); } else if (t > PH.keep - 0.3) Q(350, 214); }
  else if (way === 'shoulder') { if (t < PH.keep) { setDown(g, b, gx, gy); tape(g, b, gx, gy); if (t > PH.keep - 0.3) Q(352, 226); } else { const len = smooth(span(t, PH.keep, PH.nice)) * 210, x0 = 350, c = keep(`hush-rug${pk.tone}`, () => { const [r, v, w] = b.img.getContext('2d').getImageData(Math.round(b.img.width * 0.6), 4, 1, 1).data; return `#${[r, v, w].map((n) => n.toString(16).padStart(2, '0')).join('')}`; }); for (let j = 0; j < 14; j++) R(g, x0 - j * 1.4, 312 + j, len + j * 0.6, 1, j < 2 || j > 11 ? '#e8d8b0' : j % 6 === 3 ? lite(c, 0.4) : c); for (let i = 0; i < 7; i++) R(g, x0 - 5 - i * 1.4, 312 + i * 2, 5, 1, '#f0e8d0'); const r = 21 * (1 - 0.7 * len / 210); if (len < 206) { oval(g, x0 + len, 324 - r, r, r, c, dark(c, 0.7)); oval(g, x0 + len, 324 - r, r * 0.6, r * 0.6, lite(c, 0.3)); oval(g, x0 + len, 324 - r, r * 0.3, r * 0.3, c); } if (t < PH.keep + 0.4) Q(356, 226); else if (t < PH.nice + 0.15) Q(270, 224); } }
  else if (way === 'hand') { const d = smooth(span(t, PH.keep, PH.nice - 0.3)); g.save(); g.beginPath(); g.rect(0, 0, GW, d > 0.4 ? 226 : 230); g.clip(); paintGoods(g, b, 284 - Math.min(1, d * 2.5) * 40, 228 + Math.max(0, d - 0.4) * 80); g.restore(); if (t > PH.keep - 0.3 && t < PH.nice + 0.15) Q(284 - Math.min(1, d * 2.5) * 40 + 12, Math.min(226, 206 + Math.max(0, d - 0.4) * 60)); }
  if (t > (pk ? PH.nice : PH.gulp + 0.4)) tune(g, t, ax + 22, ay - 104);
  // vous, la casquette à la main, puis dehors en vitesse
  const cx = 508 + leave * 130, on = t > PH.go; captain(g, cx, 318, s, { arms: on ? [0.3, 0.3] : [null, null], hat: on ? 'officer' : 'bare', step: step(t, leave > 0 && leave < 1) }); eyes(g, cx, 318, s, t > PH.go ? 0 : t < PH.ring ? -0.6 : -1, t < PH.ring ? 1 : 0); if (!on) { R(g, cx - 14, 318 - 58, 34, 13, '#f0ece0'); R(g, cx - 14, 318 - 46, 34, 5, '#1a2440'); R(g, cx + 1, 318 - 55, 5, 5, '#f2cf4a'); arm(g, cx - 19, 242, cx - 12, 268, 14, '#182848', SK); arm(g, cx + 22, 242, cx + 18, 268, 14, '#2c4270', SK); } if (t < PH.ring + 0.4) sweat(g, t, cx, 318, s);
  hound(g, 74, 324, 3.2, t, { up: t > PH.eat && t < PH.keep ? 0.6 : 0 }); if (t > PH.eat && t < PH.eat + 1.1) pop(g, 88, 240, 3, '#ffe48a'); // le chien n'en revient pas
}

// ---------- Les deux bouts du fil ----------
function wires(g, t, f) {
  const s = 13, u = t - PH.split, scared = t > PH.pale, k = smooth(span(t, PH.pale, PH.pale + 0.35)), hop = scared ? Math.sin(clamp01((t - PH.pale) / 0.3) * Math.PI) * 16 : 0;
  g.drawImage(grad(['#22383c', '#365452', '#24383a'], GW, GH), 0, 0); shine(g, 60, 260, 200, 150, '#c8f0a0', 0.3); { const x = 128, y = 424 - Math.round(hop * 0.5), skin = k > 0.5 ? PALE : SK; agent(g, x, y, s, { arms: [null, null], skin }); if (scared) { wideEyes(g, x, y, s); sweat(g, t, x, y, s, 7); R(g, x - 4, y - 18.2 * s, 2.6 * s, 1.4 * s, '#5a1a18'); } else { eyes(g, x, y, s, 0.6, 0); for (let i = 0; i < 9; i++) { R(g, x - 27 + i * 2, y - 23.2 * s + i, 4, 4, '#3a2418'); R(g, x + 33 - i * 2, y - 23.2 * s + i, 4, 4, '#3a2418'); } } handset(g, x + 4.2 * s, y - 24 * s, s, '#a82820'); arm(g, x + 5 * s, y - 15 * s, x + 5.2 * s, y - 20 * s, 34, '#3c5c80', skin); }
  // l'autre bout : le noir, l'emblème du gang au mur, la braise
  const edge = (y) => 336 - y * 0.18; g.save(); g.beginPath(); g.moveTo(edge(0), 0); g.lineTo(GW, 0); g.lineTo(GW, GH); g.lineTo(edge(GH), GH); g.closePath(); g.clip(); g.drawImage(grad(['#120e16', '#1e1620', '#0c0a10'], GW, GH), 0, 0); shine(g, 540, 60, 120, 110, AMBER, 0.35); g.save(); g.globalAlpha = 0.8; stamp(g, EMBLEM[f], 545, 78, 76, 'bronze'); g.restore();
  { const x = 452, y = 424; boss(g, t, x, y, s, { arms: [null, null], grin: t > PH.pale + 0.5 }); lids(g, x, y, s, -0.6, 0); handset(g, x - 5.4 * s, y - 24 * s, s, '#2a2a34'); arm(g, x - 4 * s, y - 15 * s, x - 5 * s, y - 20 * s, 34, BOSS_COAT, '#1a1a1e'); shine(g, x + 5.6 * s, y - 18.6 * s, 60, 46, '#ff8a3a', 0.4 + 0.2 * Math.sin(t * 3)); } g.restore();
  for (let y = 0; y < GH; y++) R(g, edge(y) - 3, y, 6, 1, '#f4f0e4');
  if (t > PH.word) { const q = Math.min(1, (t - PH.word) / 0.18), z = q < 1 ? q * 1.15 : 1, X = 282, Y = 58, w = 54 * z, h = 42 * z; oval(g, X, Y, w + 3, h + 3, '#14101a'); oval(g, X, Y, w, h, '#fbf8ee'); for (let j = 0; j < 30 * z; j++) R(g, X + 34 + j * 1.6, Y + 24 + j, Math.max(2, 20 - j * 0.7), 2, '#fbf8ee'); if (q >= 1) stamp(g, EMBLEM[f], X, Y, 58, 'colour'); } // un seul mot
  fade(g, 1 - u / 0.12, '#f4f0e4');
}

// ---------- Le petit carnet noir ----------
const capOf = (g, x, y, k, c) => { R(g, x - 7 * k, y - 6 * k, 14 * k, 6 * k, c[0]); R(g, x - 7 * k, y, 14 * k, 2 * k, c[1]); R(g, x - 1 * k, y - 4 * k, 2 * k, 2 * k, c[2]); };
function page(g, t, a) { // a : le trait, de 0 à 1
  g.drawImage(grad(['#171420', '#221c2a', '#100e16'], GW, GH), 0, 0); shine(g, 300, 120, 300, 200, '#ffc868', 0.3);
  R(g, 92, 34, 420, 270, '#08080c'); R(g, 96, 38, 412, 262, '#1e1e26'); for (const x of [106, 304]) { R(g, x, 46, 194, 246, '#efe6cc'); for (let j = 0; j < 9; j++) R(g, x + 10, 74 + j * 25, 174, 1, '#c8bc9c'); } R(g, 296, 46, 14, 246, '#cfc4a4'); R(g, 302, 40, 3, 258, '#8a7f66'); R(g, 420, 288, 8, 40, RED);
  // ceux d'avant : le douanier, le banquier, le juge ; tous ont payé
  const paid = (y, n) => { for (let i = 0; i < n; i++) wire(g, 200 + i * 13, y - 14, 197 + i * 13, y + 10, '#2c2a34'); for (let i = 0; i < 3; i++) wire(g, 128, y + 6 + i, 276, y - 10 + i, '#b8302a'); };
  capOf(g, 152, 88, 2.4, ['#34587c', '#14243a', '#e8c050']); paid(86, 4); { R(g, 138, 126, 28, 18, '#2a2a32'); R(g, 130, 142, 44, 5, '#2a2a32'); R(g, 138, 137, 28, 4, '#8c2430'); paid(138, 2); } { oval(g, 152, 184, 20, 15, '#4a4640'); for (const e of [-1, 1]) for (let j = 0; j < 3; j++) oval(g, 152 + e * 15, 188 + j * 8, 8, 6, '#4a4640'); oval(g, 152, 184, 17, 12, '#f8f6ee'); for (let j = 0; j < 3; j++) R(g, 142, 178 + j * 5, 20, 1, '#b8b4a8'); for (const e of [-1, 1]) for (let j = 0; j < 3; j++) oval(g, 152 + e * 15, 188 + j * 8, 6, 4, j % 2 ? '#dcd8cc' : '#f8f6ee'); paid(190, 5); }
  capOf(g, 400, 140, 7, ['#fbf8f0', '#1a2440', '#f2cf4a']); R(g, 350, 97, 101, 2, '#8c8470'); R(g, 350, 97, 2, 42, '#8c8470'); R(g, 449, 97, 2, 42, '#8c8470'); // vous
  const x0 = 402, y0 = 184, X = x0 - a * 9, Y = y0 + a * 74; for (let j = 0; j < 74 * a; j++) R(g, x0 - j * 9 / 74 - 2 + (hash(j, 3) % 2), y0 + j, 5, 1, '#22202a'); // un trait, un service
  const hx = X + (a > 0 && a < 1 ? 0 : a >= 1 ? 18 : 14), hy = Y - (a > 0 && a < 1 ? 0 : 12) + Math.sin(t * 2) * 1.5; for (let j = 0; j < 86; j++) R(g, hx + j * 0.8, hy - j * 0.62, 8, 5, j < 7 ? '#22202a' : j < 14 ? '#e8c89c' : '#d8a02c'); R(g, hx + 40, hy - 34, 40, 30, '#141418'); for (let i = 0; i < 4; i++) { R(g, hx + 24 + i * 3, hy - 28 + i * 9, 34, 8, '#1c1c22'); R(g, hx + 24 + i * 3, hy - 28 + i * 9, 34, 2, '#3a3a44'); } beam(g, hx + 74, hy - 8, hx + 210, hy + 84, 46, BOSS_COAT); beam(g, hx + 66, hy - 12, hx + 76, hy - 4, 40, '#f0ece0');
}
function ledger(g, t, o) { // sur le quai, puis la page en gros plan, puis le carnet refermé
  if (t >= PH.book && t < PH.shut) { page(g, t, smooth(span(t, PH.line, PH.line + 0.55))); cut(g, t, PH.book, PH.shut); return void frame(g, 0.6); }
  darkQuay(g, t, 250, { hz: 172, moon: [92, 48] }); const v = vessel(o, 0, 300); sail(g, v, 236, 226, { img: nightShip(v) }); if (v.bridge) shine(g, 236 + v.bridge.x, 226 + v.bridge.y + 16, 40, 30, '#ffc870', 0.8);
  const after = t >= PH.shut, w = smooth(span(t, PH.quay, PH.quay + 1)), x = after ? 176 : 40 + w * 136; streetLamp(g, 300, 262, 190); sedan(g, 474, 306, 3.4, { d: 1 }); const bx = 372, by = 322, s = 5.4;
  boss(g, t, bx, by, s, { arms: [null, 0.2], grin: after }); lids(g, bx, by, s, after ? 0 : -1, after ? 0 : 0.6);
  const hx = bx - 46, hy = by - 74; arm(g, bx - 20, by - 84, hx, hy, 16, '#22222a', '#141418'); if (after) { const c = smooth(span(t, PH.shut + 0.4, PH.shut + 0.7)); R(g, hx - 15, hy - 22, 16 + (1 - c) * 14, 24, '#101016'); R(g, hx - 13, hy - 20, 12 + (1 - c) * 14, 20, c < 1 ? '#efe6cc' : '#1e1e26'); R(g, hx - 3, hy - 22, 2, 24, RED); } else { R(g, hx - 15, hy - 22, 30, 24, '#101016'); R(g, hx - 13, hy - 20, 26, 20, '#efe6cc'); R(g, hx - 1, hy - 20, 2, 20, '#b8ac8c'); }
  captain(g, x, 318, 5, { step: step(t, !after && w < 1), arms: [0.25, 0.25] }); eyes(g, x, 318, 5, 1, after ? 0.3 : 0); if (after) sweat(g, t, x, 318, 5); else if (w >= 1) pop(g, x + 4, 178, 3, '#ffe48a');
  cut(g, t, PH.book, PH.shut); frame(g, 0.55);
}

export const paintBigHushed = bigFilm((g, t, o) => {
  const f = landOf(o.variant); if (t >= PH.quay) { ledger(g, t, o); cut(g, t, PH.quay); return; }
  if (t >= PH.split && t < PH.back) { wires(g, t, f); cut(g, t, PH.back); return void frame(g, 0.45); }
  office(g, t, o); cut(g, t, PH.back, PH.quay); frame(g, 0.5);
});
