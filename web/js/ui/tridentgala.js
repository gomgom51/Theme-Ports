// Film 2 du trident des sept mers : la cérémonie du 15 septembre, la nuit, sur l'eau. tridentNight : la flotte de toutes les compagnies attend
// dans le noir, ses projecteurs s'allument et cherchent la scène flottante ; le trident de l'hôte sort d'une gerbe d'eau, le gagnant le lève.
// tridentPrize (ui/tridentprize.js) : l'hôte paie sa récompense sous nos yeux. tridentNext : six lanternes, le vent les souffle, celle qui reste
// désigne l'hôte suivant ; on ne montre de lui que ce qu'il y aura à gagner.
import { bank, burst as rocket, dark, foam, lite, mirror, sail, shine, tint, vessel, wire } from './bigfilm.js';
import { drawTrident } from './trident.js';
import { plate, sparkle, star, water } from './tridentstage.js';
import { FW, FH, INK, CREAM, GOLD, HUE, NAMES, back, out3, in3, mix, smooth, span, hash, R, sheet, keep, playOn, typed, widthOf, closeUp } from './tridentkit.js';
import { DEEPSEA, SHIPS, badge, bay, beam, champion, crowd, disc, float, jet, lampAt, near, paper, ship, you } from './tridentbay.js';
import { bigPhone, bottle, globe, key, sack, stand, veil } from './tridentgifts.js';

const of = (n) => (/^[AEIOUYÉ]/.test(n) ? `d'${n}` : `de ${n}`);
export const GALA_WORDS = {
  en: { date: '15 September', night: 'The night of the Trident', win: (n) => `You win ${n}'s Trident`, lost: (who, n) => `${who} wins ${n}'s Trident`, next: 'Who comes next?', twice: 'Never two years running', year: (n) => `${n}, next year`, secret: 'The game: secret until 1 June',
    leo: 'Leo\'s ship of the year', petruta: 'A harbour of your own', grace: 'The world turns your way', max: 'A big bag of money', viktor: 'Viktor knows a guy who knows a guy…', augustin: 'A classic ship from his cellar' },
  fr: { date: '15 septembre', night: 'La nuit du Trident', win: (n) => `Vous gagnez le Trident ${of(n)}`, lost: (who, n) => `${who} gagne le Trident ${of(n)}`, next: 'À qui le tour ?', twice: 'Jamais deux ans de suite', year: (n) => `${n}, l'année prochaine`, secret: 'Le jeu : secret jusqu\'au 1er juin',
    leo: 'Le navire de l\'année de Leo', petruta: 'Un port rien qu\'à vous', grace: 'Le monde tourne dans votre sens', max: 'Un gros sac d\'argent', viktor: 'Viktor connaît un type qui connaît un type…', augustin: 'Un navire d\'autrefois, sorti de sa cave' },
};
// Les temps forts, en secondes, de chacun des deux films.
const RISE = 6.2, LIFT = 9.7, NIGHT_END = 14.6, PRIZE = 7.7, NEXT_END = 15.1;

// 1. La flotte dans le noir, puis les projecteurs qui cherchent la scène.
function fleet(g, t, W, say, hue) {
  const hz = 208, go = smooth(span(t, 3.7, 4.5)), push = smooth(span(t, 0, RISE)) * 26, on = (i) => span(t, 1.5 + i * 0.24, 1.62 + i * 0.24); bay(g, t, hz); water(g, t, hz, FH, DEEPSEA, ['#4a4e86', '#2c3266', '#6a5a80'], 150);
  if (t > 4.4) for (let i = 0; i < 4; i++) rocket(g, t - 4.4 - i * 0.34 + 0.25, 110 + i * 140, 62 + (i % 2) * 26, 46, [lite(hue, 0.4), hue, '#ffe9a0'], i);
  for (let i = 0; i < 4; i++) ship(g, t, i, on([1, 5, 6, 2][i]), (i < 2 ? -1 : 1) * push * 0.2);
  // La scène, au loin, encore éteinte.
  const L = smooth(span(t, 4.1, 4.6)); shine(g, 320, 222, 120, 40, '#ffe9b0', L * 0.9); R(g, 268, 216, 104, 8, '#0a0c1c'); g.drawImage(disc(L > 0.5 ? '#c8923a' : '#1a1e3c', 54, 11), 266, 212); for (const x of [284, 354]) R(g, x, 164, 3, 52, L > 0.5 ? '#a87242' : '#1a1e3c'); R(g, 278, 166, 84, 3, L > 0.5 ? '#a87242' : '#1a1e3c'); R(g, 288, 169, 65, 5, L > 0.5 ? lite(hue, 0.3) : '#262a50'); if (L > 0.3) for (let i = 0; i < 12; i++) R(g, 270 + i * 9, 219, 2, 2, '#ffe9a0');
  mirror(g, t, hz + 14, hz + 60, { a: 0.35, x1: FW }); for (let i = 4; i < 8; i++) ship(g, t, i, on([4, 3, 0, 7][i - 4]), (i % 2 ? 1 : -1) * push * (i < 6 ? 0.5 : 1));
  const order = [1, 5, 6, 2, 4, 3, 0, 7]; order.forEach((n, i) => { const k = on(n); if (k <= 0) return; const [x, y] = lampAt(i, (SHIPS[i][4] ? 1 : -1) * push * (i < 4 ? 0.2 : i < 6 ? 0.5 : 1)), a = -Math.PI / 2 + Math.sin(t * 1.5 + i * 1.9) * 0.62, sx = x + Math.cos(a) * 330, sy = y + Math.sin(a) * 330; beam(g, x, y, mix(sx, 320 + (320 - x) * (i < 4 ? 0.35 : 0.8) + Math.sin(t * 2 + i) * 6, go), mix(sy, i < 4 ? 40 : 10, go), mix(i < 4 ? 26 : 40, 34, go), k * (i < 4 ? 0.85 : 1.1)); const f = Math.max(0, 1 - (t - 1.5 - n * 0.24) * 3.2); if (f > 0) star(g, x, y, f * 26); });
  crowd(g, t, 386, 0); if (t > 5.75) { g.globalAlpha = span(t, 5.75, RISE); R(g, 0, 0, FW, FH, '#fff8e8'); g.globalAlpha = 1; }
  const o = 1 - span(t, 3.3, 3.7); if (t < 3.8) { say(W.date, 320, 58, { size: 20, c: GOLD, font: 'bold', alpha: span(t, 0.3, 0.7) * o }); if (o === 1) typed(say, W.night, Math.floor((t - 0.8) * 26), 320, 92, { size: 38 }); else say(W.night, 320, 92, { size: 38, alpha: o }); }
  if (t < 0.7) { g.globalAlpha = 1 - t / 0.7; R(g, 0, 0, FW, FH, '#04050e'); g.globalAlpha = 1; }
}
// 2. Le trident sort de l'eau, puis le capitaine le lève.
function win(g, t, W, say, host, winner) {
  const hue = HUE[host], close = t >= LIFT - RISE;
  if (!close) {
    const up = smooth(span(t, 0.9, 2.5)), H = 232, foot = 284 + (1 - up) * 236, col = out3(span(t, 0.15, 0.7)) * (1 - smooth(span(t, 1.7, 2.7))); near(g, t, out3(span(t, 0.05, 0.75)), hue, out3(span(t, 0.2, 0.9)));
    float(g, t, hue); shine(g, 320, 170, 150, 150, lite(hue, 0.3), 0.5 * up); jet(g, t, 320, 280, col * 250, 0, hue, 90); jet(g, t + 0.4, 304, 280, col * 215, -0.25, hue, 97); jet(g, t + 0.7, 336, 280, col * 215, 0.25, hue, 104);
    g.save(); g.beginPath(); g.rect(0, 0, FW, 284); g.clip(); drawTrident(g, 320, foot, H, { host, base: true, turn: (1 - up) * 5 + Math.sin(t * 1.2) * 0.4, glint: t * 1.8 }); g.restore();
    for (let i = 0; i < 60; i++) { const u = (t * 1.2 + (hash(i, 71) % 100) / 100) % 1, x = 320 + ((hash(i, 73) % 100) / 50 - 1) * 62, y = mix(foot - H * 0.9, 282, u * u); if (t < 3.2 && y > 20 && y < 282 && up > 0.1) R(g, x, y, 1, 3 + u * 5, i % 3 ? lite(hue, 0.6) : '#ffffff'); } // l'eau qui ruisselle
    for (let i = 0; i < 40; i++) { const u = (t * 1.8 + (hash(i, 75) % 100) / 100) % 1, a = (hash(i, 76) % 100) / 50 - 1; if (col > 0.05 || t < 2.8) R(g, 320 + a * (30 + u * 70), 282 - Math.sin(u * Math.PI) * (10 + hash(i, 77) % 18), 2, 2, i % 2 ? '#ffffff' : lite(hue, 0.5)); }
    const f = span(t, 2.45, 2.6) * (1 - span(t, 2.8, 3.3)); if (f > 0) star(g, 320, foot - H * 0.95, f * 62); sparkle(g, t, 320, 150, 60, 90, up > 0.9 ? 9 : 0); if (t < 0.35) { g.globalAlpha = 1 - t / 0.35; R(g, 0, 0, FW, FH, '#fff8e8'); g.globalAlpha = 1; } crowd(g, t, 392, up > 0.6 ? 0.6 : 0, lite(hue, 0.4));
  } else {
    const u = t - (LIFT - RISE), up = back(span(u, 0.35, 0.85)); near(g, t, 1, hue, 1.1); for (let i = 0; i < 9; i++) rocket(g, (u - 0.55 - i * 0.42), [92, 548, 210, 430, 60, 580, 320, 150, 490][i], [70, 60, 40, 46, 110, 104, 34, 90, 84][i], 50, [[lite(hue, 0.4), hue, '#fff'], ['#ffe9a0', '#ffb050', '#fff'], ['#8fe4ff', '#4a8ed8', '#fff']][i % 3], i);
    float(g, t, hue); shine(g, 320, 150, 170, 150, '#ffe9b0', 0.3 + up * 0.25); beam(g, 60, -10, 320, 250, 60, 0.7 * span(u, 0, 0.4), '#fff0c8'); beam(g, 580, -10, 320, 250, 60, 0.7 * span(u, 0, 0.4), '#fff0c8');
    const pump = u > 1 ? Math.sin(u * 7) * 0.09 : 0, arm = mix(0.75, 2.78, up) + pump, hop = u > 1 ? Math.round(Math.abs(Math.sin(u * 7)) * 3) : 0; // le trident en main, plus grand que lui
    champion(g, winner, 312, 288 - hop, 3, { arms: [u > 1 ? 2.3 + Math.sin(u * 7 + 1) * 0.3 : 0.3, arm], sing: u > 0.8 ? 0.8 : 0, rimC: '#ffe9b0', hold: [null, (q, x, y) => { drawTrident(q, x, y + mix(70, 44, up), 196, { host, base: false, turn: Math.sin(t * 1.4) * 0.3, glint: t * 2 }); R(q, x - 6, y - 4, 12, 9, '#1a2440'); R(q, x - 5, y - 4, 10, 8, '#f0c8a0'); for (const j of [-2, 0, 2]) R(q, x - 5, y + j, 10, 1, '#c89468'); }] });
    const f = span(u, 0.8, 0.92) * (1 - span(u, 1.1, 1.6)); if (f > 0) star(g, 338, 62, f * 66); paper(g, u + 3, ['#fff', lite(hue, 0.4), '#ffe9a0', hue], 110, span(u, 0.7, 1.6)); crowd(g, t, 394, 1, lite(hue, 0.4)); if (u < 0.16) { g.globalAlpha = 1 - u / 0.16; R(g, 0, 0, FW, FH, '#fff8e8'); g.globalAlpha = 1; }
  }
  const k = back(span(t, 2.7, 3.05)); if (k > 0) { const y = 302 + (1 - k) * 90, s = you(winner) ? W.win(NAMES[host]) : W.lost(winner.name, NAMES[host]), size = Math.min(30, 30 * 340 / widthOf(s, 30)); plate(g, 170, y, 396, 46); badge(g, host, 96, y - 32, t); say(s, 370, y + 23, { size, c: GOLD, edge: null }); }
}
// 4. Six lanternes, le vent, une seule reste.
const paperLamp = (hue, on) => keep(`papier${hue}${on}`, () => sheet(100, 118, (g) => { // la lanterne vide : le visage se pose dedans
  const P = on ? [dark(hue, 0.7), hue, lite(hue, 0.35), lite(hue, 0.65)] : ['#141634', '#1c2046', '#262a56', '#30346a']; for (let y = 0; y < 98; y++) { const v = (y - 48.5) / 49, w = 50 - Math.round(13 * v ** 4); R(g, 50 - w, y + 8, w * 2, 1, INK); if (w > 2) { R(g, 51 - w, y + 8, w * 2 - 2, 1, P[y % 12 === 2 ? 0 : y > 70 ? 2 : 1]); R(g, 54 - w, y + 8, 5, 1, P[2]); R(g, 50 + w - 7, y + 8, 5, 1, P[0]); } } R(g, 22, 1, 56, 8, INK); R(g, 23, 2, 54, 6, on ? '#e8b84a' : '#3a3a5a'); R(g, 23, 2, 54, 1, on ? '#fff0b8' : '#5a5a80'); R(g, 22, 105, 56, 7, INK); R(g, 23, 105, 54, 5, on ? '#e8b84a' : '#3a3a5a'); for (let i = 0; i < 9; i++) R(g, 34 + i * 4, 110, 1, 5 + (i % 3), on ? '#c8302c' : '#2a2a4a');
}));
const warm = (id, on, st, t) => keep(`lan${id}|${on}|${st.mouth}|${st.blink}`, () => sheet(80, 80, (g) => { closeUp(g, id, st, 0, 0); g.globalCompositeOperation = on ? 'overlay' : 'multiply'; g.globalAlpha = on ? 0.13 : 0.82; g.fillStyle = on ? '#ffc060' : '#1a2050'; g.fillRect(0, 0, 80, 80); }));
const LAMPS = [['leo', 62, 128], ['petruta', 165, 108], ['max', 268, 96], ['grace', 372, 96], ['viktor', 475, 108], ['augustin', 578, 128]];
function lamp(g, t, id, x, y, on, a = 1) { if (a <= 0) return; const st = { mouth: 'rest', blink: (t + x) % 3.3 < 0.12 ? 'closed' : undefined }, X = Math.round(x - 50), Y = Math.round(y - 58), fl = 0.8 + 0.2 * Math.sin(t * 13 + x) * Math.sin(t * 7.3); g.globalAlpha = a; if (on) { shine(g, x, y, 104, 104, HUE[id], 0.75 * fl * a); shine(g, x, y + 50, 40, 24, '#ffcf70', 0.9 * fl * a); } g.globalAlpha = a; g.drawImage(paperLamp(HUE[id], on), X, Y); R(g, X + 9, Y + 15, 82, 82, INK); g.drawImage(warm(id, on, st, t), X + 10, Y + 16); g.globalAlpha = 1; }
function lanterns(g, t, W, say, host, nextId) {
  const hz = 250, hue = HUE[nextId], OUT = LAMPS.map((l) => l[0]).filter((id) => id !== host && id !== nextId).sort((a, b) => hash(a.length * 7 + a.charCodeAt(0), 4) - hash(b.length * 7 + b.charCodeAt(0), 4)), AWAY = 1.9, GUST = OUT.map((_, i) => 3.1 + i * 0.52), WIN = GUST.at(-1) + 0.85, won = smooth(span(t, WIN, WIN + 0.5));
  bay(g, t + 40, hz); water(g, t, hz, FH, DEEPSEA, ['#4a4e86', '#2c3266', '#5a4a80'], 130);
  if (t > WIN + 0.2) for (let i = 0; i < 5; i++) rocket(g, t - WIN - 0.1 - i * 0.3, [90, 550, 190, 450, 320][i], [74, 70, 44, 50, 30][i], 50, [lite(hue, 0.4), hue, '#fff'], i); for (let i = 0; i < 4; i++) { g.save(); g.translate(0, 38); ship(g, t, i, 1); g.restore(); }
  const flick = t > GUST.at(-1) + 0.25 && t < WIN - 0.05; // la dernière vacille aussi
  for (const [id, x0, y0] of LAMPS) {
    const i = LAMPS.findIndex((l) => l[0] === id), up = out3(span(t, 0.1 + i * 0.1, 1.2 + i * 0.1)), o = OUT.indexOf(id), g0 = o < 0 ? 99 : GUST[o], gone = t - g0, puffed = GUST.reduce((s, b) => s + Math.max(0, 1 - Math.abs(t - b) / 0.5), 0); let x = x0 + Math.sin(t * 1.3 + i) * 3 + puffed * 9 * Math.sin(t * 16 + i), y = mix(420, y0 + 34, up) + Math.sin(t * 1.1 + i * 1.4) * 4, on = gone < 0.1, a = 1;
    if (id === host) { const q = in3(span(t, AWAY + 0.75, AWAY + 1.9)); y -= q * 300; x += q * 60; on = t < AWAY; } else if (id === nextId) { x = mix(x, 320, won); y = mix(y, 156, won); if (flick) on = Math.floor(t * 22) % 3 > 0; if (won >= 1) continue; } else if (gone > 0) { const q = Math.max(0, gone - 0.18); y += q * q * 230; x += gone * 26; }
    if (y > -80 && y < 430) lamp(g, t, id, x, y, on, a); if (gone > 0.05 && gone < 1.4) for (let k = 0; k < 16; k++) { const q = gone * (0.8 + (hash(k, 7) % 50) / 60); g.globalAlpha = Math.max(0, 0.8 - q * 0.7); const r = 2 + q * 5; R(g, x0 + 10 + q * 60 + (hash(k, 8) % 26) - 13, y0 + 34 + 30 - q * 46 + (hash(k, 9) % 20) - 10, r, r, k % 2 ? '#a8a8c8' : '#7a7aa0'); } g.globalAlpha = 1;
  }
  for (const b of GUST) { const q = span(t, b - 0.42, b + 0.4); if (q > 0 && q < 1) for (let i = 0; i < 22; i++) { const y = 70 + hash(i, b * 10 | 0) % 180, x = -200 + q * 1100 + (hash(i, 12) % 240) - 120, l = 60 + hash(i, 13) % 110; g.globalAlpha = Math.sin(q * Math.PI) * 0.7; for (let j = 0; j < l; j += 2) R(g, x + j, y + Math.sin((x + j) * 0.022 + i) * 5, 2, 1 + (i % 4 === 0), '#dfe6ff'); } g.globalAlpha = 1; } // la rafale
  mirror(g, t, hz, FH, { a: 0.55, x1: FW });
  if (won >= 1) { const z = back(span(t, WIN + 0.5, WIN + 0.75)); shine(g, 320, 156, 240, 190, hue, 0.75); // sa lanterne, en grand
    const im = paperLamp(HUE[nextId], true), c = warm(nextId, true, { mouth: z >= 1 && Math.floor(t * 7) % 2 && t < WIN + 1.6 ? 'open' : 'half' }, t), X = 320, Y = 150 + Math.round(Math.sin(t * 1.3) * 3); g.drawImage(im, X - 100, Y - 118, 200, 236); R(g, X - 82, Y - 88, 164, 164, INK); g.drawImage(c, X - 80, Y - 86, 160, 160); if (t < WIN + 0.72) { g.globalAlpha = 1 - span(t, WIN + 0.5, WIN + 0.72); R(g, 0, 0, FW, FH, '#fff8e8'); g.globalAlpha = 1; } paper(g, t, ['#fff', lite(hue, 0.4), '#ffe9a0', hue], 70, span(t, WIN + 0.6, WIN + 1.3)); }
  if (t < WIN) { typed(say, W.next, Math.floor((t - 0.35) * 26), 320, 34, { size: 38 }); } const hx = LAMPS.find((l) => l[0] === host)[1], tw = span(t, AWAY, AWAY + 0.15) * (1 - span(t, AWAY + 1.05, AWAY + 1.25)); if (tw > 0) say(W.twice, Math.max(14 + widthOf(W.twice, 19, 'bold') / 2, Math.min(hx, FW - 14 - widthOf(W.twice, 19, 'bold') / 2)), 222, { size: 19, font: 'bold', c: '#ffd0c0', alpha: tw });
  const k = back(span(t, WIN + 0.75, WIN + 1.05)); if (k > 0) { const y = 302 + (1 - k) * 80; plate(g, 130, y, 380, 46); say(W.year(NAMES[nextId]), 320, y + 23, { size: 31, edge: null, c: GOLD }); } if (t < 0.2) { g.globalAlpha = 1 - t / 0.2; R(g, 0, 0, FW, FH, '#04050e'); g.globalAlpha = 1; }
}
// 5. Ce qu'il y aura à gagner : le navire de l'année, un ruban autour de la coque.
const gift = (v) => keep(`cadeau${v.key}`, () => sheet(v.img.width, v.img.height, (g, w, h) => { g.drawImage(v.img, 0, 0); g.globalCompositeOperation = 'source-atop'; const c = -v.ox - Math.round(v.len * 0.36); [['#7a0f1c', 17], ['#d8283a', 14], ['#ff5a5a', 5]].forEach(([k, r]) => { g.fillStyle = k; g.fillRect(c - r, 0, r * 2, h); }); g.fillStyle = '#ffd877'; g.fillRect(c - 14, 0, 2, h); g.fillRect(c + 12, 0, 2, h); }));
function knot(g, x, y, t, k) { // le nœud, posé sur le pont
  const C = ['#7a0f1c', '#b01c2c', '#d8283a', '#ff5a5a']; for (const s of [-1, 1]) { for (let i = 0; i < 46 * k; i++) { const u = i / 46, w = 5 + u * 5, yy = y + 6 + u * u * 34 + Math.sin(t * 3 + u * 5) * 2 * u; R(g, x + s * (4 + u * 38) - (s < 0 ? 2 : 0), yy, 2, w, C[Math.floor(u * 9) % 2 ? 1 : 2]); } for (let j = -17; j <= 17; j++) for (let i = 0; i < 40 * k; i++) { const u = i / 40, r = Math.sin(Math.min(1, u * 1.05) * Math.PI) * 16 * (0.65 + u * 0.55), hole = u > 0.32 && u < 0.86 && Math.abs(j + 1) < r * 0.42; if (Math.abs(j) > r) continue; const q = hole ? 0 : j < -r * 0.45 ? 3 : j > r * 0.55 ? 1 : 2; R(g, x + s * (4 + i) - (s < 0 ? 1 : 0), y + j - u * 6, 1, 1, C[q]); } } R(g, x - 7, y - 8, 14, 16, C[0]); R(g, x - 6, y - 7, 12, 14, C[2]); R(g, x - 6, y - 7, 12, 3, C[3]); shine(g, x, y, 40, 26, '#ff9a8a', 0.3 * k);
}
function shipOf(g, t, W, say, id, prize) {
  const hue = HUE[id], hz = 214, come = out3(span(t, 0.2, 3.1)), L = 430, v = yearShip(prize, L), bx = mix(-60, 536, come), wl = 268, lit = smooth(span(t, 1.5, 3)); bay(g, t + 60, hz); water(g, t, hz, FH, DEEPSEA, ['#4a4e86', '#2c3266', lite(hue, 0.1)], 130);
  if (t > 3) for (let i = 0; i < 12; i++) rocket(g, t - 2.8 - i * 0.42, [80, 560, 200, 440, 320, 130, 500, 260, 380, 70, 570, 320][i], [66, 60, 38, 42, 30, 90, 86, 50, 56, 40, 44, 36][i], 48, [[lite(hue, 0.4), hue, '#fff'], ['#ffe9a0', '#ffb050', '#fff'], ['#ff8a8a', '#d8283a', '#fff']][i % 3], i); for (let i = 0; i < 4; i++) { g.save(); g.translate(0, 4); ship(g, t, i, 1); g.restore(); }
  for (const [x, a] of [[20, 0], [150, 1], [490, 2], [620, 3]]) beam(g, x, 214, mix(x + Math.sin(t + a) * 160, 320 + (320 - x) * 0.8 + Math.sin(t * 1.3 + a) * 22, smooth(span(t, 0.7, 1.8))), mix(-40, -10, smooth(span(t, 0.7, 1.8))), 34, 0.9, lite(hue, 0.6));
  const Y = wl + Math.round(Math.sin(t * 1.1)), im = gift(v); sail(g, v, bx, Y, { img: tint(im, `${v.key}g`, '#1a2050', 0.86) }); if (lit > 0) { g.save(); g.beginPath(); g.rect(bx - L * lit * 1.05, 0, FW, FH); g.clip(); sail(g, v, bx, Y, { img: im }); g.restore(); }
  const ahead = v.bridge && v.bridge.x > -L * 0.36, H = v.bridge && [bx + v.bridge.x, Y + v.bridge.y - 8], A = ahead ? H : [bx - 2, Y + v.deck(1) - 3], M = [bx - L * 0.36, Y + Math.max(v.top - 20, -136)], B = H && !ahead ? H : [bx - L + 4, Y + v.deck(0) - 3], n = 46; for (let k = 0; k <= n * lit; k++) { const q = k / n, [p, r, u] = q < 0.45 ? [A, M, q / 0.45] : [M, B, (q - 0.45) / 0.55], x = mix(p[0], r[0], u), y = mix(p[1], r[1], u) + Math.sin(u * Math.PI) * 10, c = ['#ffe9a0', '#8fd4ff', '#ff9a8a'][k % 3]; R(g, x, y, 2, 2, c); if ((k + Math.floor(t * 5)) % 3) shine(g, x + 1, y + 1, 9, 9, c, 0.55); } wire(g, M[0], M[1], M[0], Y + v.deck(0.64), '#4a4a6a');
  foam(g, t, bx, Y, L, '#cfe0f8', 1.2 - come * 0.7); const kn = back(span(t, 2.7, 3.1)); if (kn > 0) knot(g, Math.round(bx - L * 0.36), Math.round(Y + v.deck(0.64) + 2), t, Math.min(1, kn)); if (kn > 0 && t < 3.7) star(g, bx - L * 0.36, Y + v.deck(0.64), Math.sin(span(t, 2.9, 3.7) * Math.PI) * 60);
  mirror(g, t, wl + 6, FH, { a: 0.4, x1: FW }); for (let i = 0; i < 3; i++) { g.globalAlpha = 0.5 * (1 - come * 0.75); g.drawImage(bank(20 + i, 420, 70, ['#6a78b8', '#4a5698', '#343e7c', '#262e64']), Math.round(-120 + i * 230 + Math.sin(t * 0.3 + i) * 30 - come * (i - 1) * -160), 214 + i * 14); } g.globalAlpha = 1; paper(g, t, ['#fff', lite(hue, 0.4), '#ffe9a0', '#ff6a6a'], 80, span(t, 3, 4));
  reward(g, t - 3.1, W, say, id);
  if (t < 0.25) { g.globalAlpha = 1 - t / 0.25; R(g, 0, 0, FW, FH, '#04050e'); g.globalAlpha = 1; }
}
// Les autres : l'objet sur la scène flottante, sous un voile que le fil enlève.
const OBJECT = {
  petruta: (g, t, y) => key(g, 312, y, 196, t), viktor: (g, t, y) => { for (let j = 0; j < 64; j++) { const w = j < 8 ? 92 - j : j > 56 ? 78 + (j - 56) * 2 : 74; R(g, 320 - w, y - 64 + j, w * 2, 1, INK); R(g, 321 - w, y - 64 + j, w * 2 - 2, 1, j < 2 ? '#c08850' : j < 8 || j > 56 ? '#7a4a28' : '#5a3420'); if (j > 7 && j < 57) for (const X of [-50, -18, 14, 46]) R(g, 320 + X, y - 64 + j, 3, 1, '#3e2214'); } bigPhone(g, 320, y - 66, t % 2.4); },
  max: (g, t, y) => sack(g, 320, y, 70, t), augustin: (g, t, y) => bottle(g, 320, y - 8, 300, t), grace: (g, t, y) => { stand(g, 320, y - 118, 78, y); globe(g, 320, y - 118, 78, -t * 34); },
};
const SIZE = { petruta: [160, 216], viktor: [204, 206], max: [196, 212], augustin: [348, 146], grace: [210, 226] };
function object(g, t, W, say, id) {
  const hue = HUE[id], Y = 280, off = in3(span(t, 1.5, 2.3)), [w, h] = SIZE[id]; near(g, t + 30, 1, hue, 0.5 + 0.5 * out3(span(t, 1.7, 2.3))); float(g, t, hue);
  for (const [x, a] of [[70, 0], [570, 2]]) beam(g, x, -10, 320 + Math.sin(t * 1.2 + a) * 20 * (1 - off), 250, 70, 0.85, '#fff0c8'); if (off > 0) { shine(g, 320, 190, 170, 130, lite(hue, 0.3), 0.55 * off); OBJECT[id](g, t, Y); } veil(g, 320, Y + 4, w, h, off, t, dark(hue, 0.9));
  if (t > 2) { sparkle(g, t, 320, Y - h * 0.5, w * 0.5, h * 0.5, 8); for (let i = 0; i < 9; i++) rocket(g, t - 2 - i * 0.5, [90, 550, 200, 440, 130, 500, 60, 580, 320][i], [70, 60, 38, 42, 90, 86, 50, 56, 30][i], 46, [[lite(hue, 0.4), hue, '#fff'], ['#ffe9a0', '#ffb050', '#fff']][i % 2], i); }
  const f = span(t, 2.15, 2.3) * (1 - span(t, 2.45, 2.9)); if (f > 0) star(g, 320, Y - h * 0.6, f * 60); crowd(g, t, 394, off, lite(hue, 0.4)); paper(g, t, ['#fff', lite(hue, 0.4), '#ffe9a0', hue], 70, span(t, 2.2, 3)); reward(g, t - 2.5, W, say, id);
  if (t < 0.25) { g.globalAlpha = 1 - t / 0.25; R(g, 0, 0, FW, FH, '#04050e'); g.globalAlpha = 1; }
}
// La plaque : ce qu'il y aura à gagner, puis « le jeu : secret ».
function reward(g, t, W, say, id) {
  const k = back(span(t, 0, 0.35)); if (k <= 0) return; const y = 296 + (1 - k) * 90, z = t > 1.6, s = W[id]; plate(g, 170, y, 396, 54); badge(g, id, 96, y - 28, t + 3, { mouth: t > 0.3 && t < 1.5 && Math.floor(t * 7) % 2 ? 'open' : 'rest' });
  say(s, 370, z ? y + 17 : y + 27, { size: Math.min(z ? 24 : 29, 29 * 350 / widthOf(s, 29)), edge: null, c: GOLD }); if (z) say(W.secret, 370, y + 40, { size: 17, font: 'plain', edge: null, c: CREAM, alpha: span(t, 1.6, 1.9) });
}
export const yearShip = (ship, L, more = {}) => { const s = { type: 'pc_panamax', look: ship?.type || 'pc_panamax@n', color: '#2a5fae', ...ship, ...more }; return vessel({ color: s.color, logo: s.logo }, 0, L, { name: !!s.name, fit: false, wear: 0, laden: true, ship: { type: s.type, art: s.look || s.type, name: s.name || '', logo: s.logo, wear: 0, dmg: 0, laden: true, seed: 'leo' } }); };

// lang : 'en' ou 'fr' ; host : l'hôte de l'année ; winner : voir ui/tridentbay.js (rien : le joueur).
export function tridentNight({ lang = 'en', host = 'viktor', winner = null } = {}) {
  const W = GALA_WORDS[lang]; return { length: NIGHT_END, still: LIFT + 2.6, beats: { fleet: 0, rise: RISE, lift: LIFT }, draw: playOn((g, t, say) => { if (t < RISE) fleet(g, t, W, say, HUE[host]); else win(g, t - RISE, W, say, host, winner); }) };
}
// next : l'hôte de l'an prochain ; ship : { type, look, color }, le navire de l'année quand c'est Leo.
export function tridentNext({ lang = 'en', host = 'viktor', next = 'leo', ship = null } = {}) {
  const W = GALA_WORDS[lang]; return { length: NEXT_END, still: PRIZE + 5, beats: { lanterns: 0, prize: PRIZE }, draw: playOn((g, t, say) => { if (t < PRIZE) lanterns(g, t, W, say, host, next); else (next === 'leo' ? shipOf : object)(g, t - PRIZE, W, say, next, ship); }) };
}
