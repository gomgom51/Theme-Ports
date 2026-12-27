// Le prix de Grace, la moitié qu'on ne voyait pas (demande du propriétaire, 2026-12-26 : « we see the outcome, but not how she pulls that off. could be
// interesting to see something about the sea council ») : le conseil maritime, le soir du 15 septembre. Grace, son stylo à la main, mène la salle comme un
// orchestre : les bras croisés se décroisent rang par rang, et l'aiguille de la boussole saute. Personne ne vote : ils sont convaincus. Côté ordre, ils se
// lèvent et applaudissent ; côté chaos, ces gens si respectables se découvrent pirates.
import { dark, grad, human, lite, oval, shine, SKINS, zed } from './bigfilm.js';
import { arm, pop } from './bigcast.js';
import { CAST, chart, delegate, routes } from './councilscene.js';
import { champion } from './tridentbay.js';
import { compass } from './tridentgifts.js';
import { star } from './tridentstage.js';
import { FW, FH, INK, CREAM, back, clamp01, hash, in3, keep, mix, out3, R, sheet, smooth, span, widthOf } from './tridentkit.js';

const BRASS = '#c9a24a', BRASSL = '#f0d88a', BRASSD = '#8a6a2a', SKIN = '#8a5230', DRESS = '#b8165c';
// ---------- La salle, à la tombée du soir ----------
const FLOOR = 196, MAP = [202, 60, 236, 100], WINDOWS = [30, 94, 482, 546];
const DUSK = ['#2c2a62', '#5a4690', '#a8649c', '#f08a7a'], DAWN = ['#4a86c8', '#9cc8e0', '#ffe6a8', '#ffc870'], DOOM = ['#12061e', '#3a0c3c', '#86183c', '#e04a2c'];
const walls = () => keep('conseil-soir', () => sheet(FW, FH, (g) => {
  g.drawImage(grad(['#141e30', '#1f3248', '#263e54', '#1e3246'], FW, FLOOR + 14), 0, 0); R(g, 0, 0, FW, 5, '#0c121e'); R(g, 0, 5, FW, 2, BRASS);
  for (const x of [8, 156, 466, 614]) { R(g, x, 7, 16, FLOOR, '#2e4c64'); R(g, x, 7, 3, FLOOR, '#4c6e88'); R(g, x + 13, 7, 3, FLOOR, '#1c3246'); R(g, x - 2, 7, 20, 7, BRASS); R(g, x - 2, 7, 20, 1, BRASSL); R(g, x - 2, 13, 20, 1, BRASSD); }
  g.drawImage(grad(['#1c3a36', '#142a28', '#0c1c1a'], FW, FH - FLOOR), 0, FLOOR); const [x, y, w, h] = MAP;
  R(g, x - 8, y - 8, w + 16, h + 16, INK); R(g, x - 7, y - 7, w + 14, h + 14, BRASSD); R(g, x - 6, y - 6, w + 12, h + 12, BRASS); R(g, x - 6, y - 6, w + 12, 1, BRASSL); R(g, x - 3, y - 3, w + 6, h + 6, '#2a1c12'); chart(g, x, y, w, h);
}));
function pane(g, x, y, w, h, t, seed, cols, tone, n) { // une fenêtre en arc : le ciel, le port, les mâts
  const hz = y + Math.round(h * 0.66); g.save(); g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); g.clip();
  g.globalAlpha = n; g.drawImage(grad(cols, w, hz - y + 1), x, y); g.drawImage(grad([cols[3], cols[2], cols[1]], w, y + h - hz), x, hz);
  for (let i = 0; i < 6; i++) { const X = x + hash(i, seed) % w, H = 5 + hash(i, seed + 1) % 12; R(g, X, hz - H, 5 + i, H, tone); if (i < 3) { const m = x + 6 + hash(i, seed + 3) % (w - 12); R(g, m, hz - 34 - i * 4, 1, 36 + i * 4, tone); R(g, m - 6, hz - 26 - i * 3, 13, 1, tone); R(g, m - 4, hz - 18, 9, 1, tone); } } R(g, x, hz - 3, w, 3, tone);
  for (let i = 0; i < 7; i++) R(g, x + hash(i, seed + 5) % w + Math.sin(t * 2 + i) * 2, hz + 4 + i * 4, 5, 1, lite(cols[3], 0.3)); g.globalAlpha = 1; g.restore();
}
function windows(g, t, k, side) {
  WINDOWS.forEach((x, i) => { const y = 26, w = 52, h = 128; pane(g, x, y, w, h, t, i * 11 + 3, DUSK, '#241e48', 1); if (k > 0) pane(g, x, y, w, h, t, i * 11 + 3, side === 'order' ? DAWN : DOOM, side === 'order' ? '#5a6a88' : '#140618', k);
    R(g, x + w / 2 - 1, y, 2, h, '#101c2a'); R(g, x, y + 52, w, 2, '#101c2a'); R(g, x, y + 92, w, 2, '#101c2a'); g.strokeStyle = BRASSD; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 1, y + h); g.lineTo(x - 1, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2 + 1, Math.PI, 0); g.lineTo(x + w + 1, y + h); g.stroke(); R(g, x - 4, y + h, w + 8, 4, '#2e4c64'); R(g, x - 4, y + h, w + 8, 1, '#4c6e88'); });
}
// ---------- Les trois rangs ----------
const bend = (x) => ((x - 320) / 320) ** 2 * 26;
const ROWS = [{ y: 172, s: 2.5, xs: [28, 84, 138, 190, 240, 400, 450, 502, 556, 612], deep: 26 }, { y: 218, s: 3.3, xs: [42, 116, 188, 254, 386, 452, 524, 598], deep: 32 }, { y: 272, s: 4.3, xs: [60, 144, 222, 418, 496, 580], deep: 100 }];
const seat = (r, i) => CAST[(i * 5 + r * 4 + (r === 2 ? [10, 0, 9, 5, 6, 3][i] : 0)) % CAST.length];
const bench = (g, r) => { const W = ROWS[r]; g.drawImage(keep(`conseil-banc${r}`, () => sheet(FW, W.deep + 44, (q) => {
  for (let x = 0; x < FW; x += 2) { const y = Math.round(bend(x)); R(q, x, y, 2, 2, BRASSL); R(q, x, y + 2, 2, 5 + r, '#8a5636'); R(q, x, y + 7 + r, 2, 1, '#2a160e'); R(q, x, y + 8 + r, 2, W.deep, (x % 44) < 2 ? '#2c1810' : '#54301e'); R(q, x, y + 11 + r, 2, 1, '#744a30'); R(q, x, y + W.deep + 5, 2, 2, '#a87c3c'); R(q, x, y + W.deep + 7, 2, 40, '#0e1e1c'); }
  for (const x of W.xs) { const y = Math.round(bend(x)), s = W.s; R(q, x - 4.6 * s, y - 1, 5 * s, 2, '#e8e2d0'); R(q, x - 4 * s, y + 9 + r, 8 * s, 3 * s, '#16283a'); R(q, x - 4 * s, y + 9 + r, 8 * s, 1, BRASS); R(q, x - 2.6 * s, y + 9 + r + s, 5.2 * s, 0.8 * s, BRASSL); }
})), 0, W.y); };
const GOLD = '#ffd98a', VIOLET = '#c050e0', GIVEN = 1.9; // l'accord où l'aiguille saute, en secondes depuis le début du plan
const won = (r, x, id) => [1.18, 0.82, 0.46][r] + Math.abs(x - 320) / 900 + (hash(id, 5) % 10) / 90; // quand chacun se laisse convaincre : du premier rang au dernier, du milieu vers les bords
function hatOn(g, x, y, s, L, drop) { // le tricorne, le bandana ou le bandeau sur l'œil ; les coiffes de chacun restent en place
  const P = (a, b, w, h, c) => R(g, Math.round(x) + a * s, Math.round(y) + (b - drop) * s, w * s, h * s, c), covered = L.turban || L.veil || L.kufi;
  if (covered || L.specs) { P(-2.2, -22.4, 2.6, 2.3, '#0c0a12'); P(-3, -23.2, 7, 0.7, '#0c0a12'); if (covered) return; }
  if (L.long || L.bun) { P(-3, -25.6, 7, 3, '#c8283c'); P(-3, -23.2, 7, 0.8, '#7a1424'); for (const [a, b] of [[-1.6, -25], [0.8, -24.6], [2.6, -25.2]]) P(a, b, 0.9, 0.9, '#ffe8d0'); P(4, -23.6, 2.4, 1.2, '#c8283c'); P(4.4, -22.4, 1.2, 2.4, '#7a1424'); return; }
  P(-5.4, -25.2, 12, 1.8, '#0c0a12'); P(-6, -26.6, 2, 2.2, '#0c0a12'); P(5.2, -26.6, 2, 2.2, '#0c0a12'); P(-3.2, -28.4, 7.6, 3.6, '#1c1826'); P(-5.4, -25.2, 12, 0.5, '#e8b84a'); P(-0.6, -27.8, 2.4, 1.7, '#f4ecff'); P(-0.1, -27.2, 0.6, 0.6, '#0c0a12'); P(0.8, -27.2, 0.6, 0.6, '#0c0a12'); P(-0.1, -26.1, 1.4, 0.6, '#f4ecff');
}
const grin = (g, x, y, s, wide) => { const P = (a, b, w, h, c) => R(g, Math.round(x) + a * s, Math.round(y) + b * s, w * s, h * s, c); P(-1.4, -19.6, 0.5, 0.6, '#4a1614'); P(2, -19.6, 0.5, 0.6, '#4a1614'); P(-1, -19.2, 3.1, wide ? 1.6 : 1, '#4a1614'); P(-0.8, -19.2, 2.7, 0.6, '#ffffff'); if (wide) P(-0.2, -18.2, 1.6, 0.5, '#e0605a'); }; // un franc sourire
function rows(g, t, side) {
  ROWS.forEach((W, r) => {
    W.xs.forEach((x, i) => {
      const L = seat(r, i), s = W.s * (1 + bend(x) / 220), id = r * 20 + i, at = won(r, x, id), k = back(span(t, at, at + 0.28)), yes = t > at, joy = t > GIVEN - 0.02 ? 1 : 0, coat = lite(L.coat, 0.1), hand = SKINS[L.k];
      const y = W.y + bend(x) + 9 * s - k * (side === 'order' ? 3.4 : 2.2) * s - (yes ? Math.abs(Math.sin(t * (joy ? 9 : 5) + id)) * s * (joy ? 1.3 : 0.4) : 0), hue = side === 'order' ? GOLD : VIOLET;
      if (yes) shine(g, x, y - 16 * s, 13 * s, 17 * s, hue, 0.5 * clamp01(k) + 0.6 * (1 - span(t, at, at + 0.4)));
      if (!yes) { // les bras croisés, le sourcil bas ; l'un dort, l'autre regarde ailleurs
        const sleeps = id % 7 === 3, away = id % 3 === 1; delegate(g, x, y + (sleeps ? s : 0), s, L, { look: away ? [x < 320 ? -1 : 1, -0.3] : [Math.sign(320 - x), 0.5], shut: sleeps || hash(id, Math.floor(t * 3 + 7)) % 13 === 0, frown: sleeps ? 0 : 1, arms: [null, null] });
        const P = (a, b, w, h, c) => R(g, Math.round(x) + a * s, Math.round(y + (sleeps ? s : 0)) + b * s, w * s, h * s, c); P(-5, -15.6, 2, 4, dark(L.coat, 0.75)); P(4, -15.6, 2, 4, coat); P(-4.6, -12.6, 10, 2.6, coat); P(-4.6, -10.4, 10, 0.5, dark(L.coat, 0.6)); P(-4.8, -13.4, 2, 1.8, hand); P(4, -12, 2, 1.8, hand);
        if (sleeps) for (let j = 0; j < 2; j++) { const u = (t * 0.6 + j / 2) % 1; g.globalAlpha = 1 - u; zed(g, x + 12 + u * 10, y - 25 * s - u * 20, 1 + j, '#ffffff'); g.globalAlpha = 1; } return;
      }
      const claps = side === 'order' && id % 3 !== 0, wave = 2.35 + Math.sin(t * 9 + id) * 0.3;
      delegate(g, x, y, s, L, { look: [Math.sign(320 - x) * 0.7, 0.4], shut: joy && Math.sin(t * 2.3 + id * 1.9) > 0.55, arms: claps ? [null, null] : id % 2 ? [wave, 0.4] : [0.4, wave] });
      grin(g, x, y, s, joy && Math.sin(t * 11 + id) > 0); if (claps) { const q = 0.6 + Math.abs(Math.sin(t * 13 + id)) * 2.6; for (const d of [-1, 1]) arm(g, x + (d > 0 ? 4.5 : -3.5) * s, y - 15 * s, x + (0.5 + d * q) * s, y - 14.6 * s, 2.3 * s, d > 0 ? coat : dark(L.coat, 0.85), hand); }
      if (side === 'chaos') hatOn(g, x, y, s, L, 9 * (1 - in3(span(t, at - 0.04, at + 0.16)))); if (t < at + 0.3) pop(g, x, y - (side === 'chaos' ? 33 : 29) * s, 3, r ? hue : '#ffffff');
    });
    bench(g, r);
    for (const x of W.xs) { const s = W.s, X = Math.round(x + 5.4 * s), y = W.y + bend(x), id = r * 20 + W.xs.indexOf(x), k = span(t, won(r, x, id), won(r, x, id) + 0.2), c = k > 0 ? (side === 'order' ? '#ffe9a0' : '#d880ff') : '#5a8a6a'; R(g, X, y - 3.4 * s, 1, 3.4 * s, BRASS); R(g, X - 1.6 * s, y - 4.4 * s, 3.4 * s, 1.3 * s, c); R(g, X - 1.6 * s, y - 4.4 * s, 3.4 * s, 1, lite(c, 0.5)); shine(g, X, y - 2 * s, 5 * s, 5 * s, k > 0 ? c : '#a8e0b0', 0.35 + 0.5 * k); } // la lampe verte de chacun, qui change de couleur avec lui
  });
}
// ---------- Grace : la robe magenta, les perles, les cheveux bruns ; de dos, puis tournée vers nous ----------
export function graceFigure(g, x, y, s, { turned = false, left = [-6, -9], right = [6, -9], blink = false, wink = false, smile = 1 } = {}) {
  x = Math.round(x); y = Math.round(y); const P = (a, b, w, h, c) => R(g, x + a * s, y + b * s, w * s, h * s, c), H = '#1e1210', HL = '#4a2c20', D = dark(DRESS, 0.72), L = lite(DRESS, 0.16);
  human(g, x, y, { s, coat: DRESS, legs: SKIN, skirt: true, hat: 'bare', hair: H, skin: SKIN, arms: [null, null], back: !turned }); P(-4, -10, 9, 4, DRESS); P(-4, -10, 2, 4, D); P(-5, -6, 11, 2, D); P(-3, -17, 7, 1.6, SKIN); P(-3, -15.4, 7, 0.5, L); if (!turned) P(-0.2, -15, 0.7, 7, D);
  for (const [d, h] of [[-1, left], [1, right]]) { const sx = x + (d > 0 ? 4.4 : -3.4) * s, sy = y - 15.6 * s, hx = x + h[0] * s, hy = y + h[1] * s; arm(g, sx, sy, hx, hy, 2.1 * s, d > 0 ? lite(SKIN, 0.12) : dark(SKIN, 0.86), lite(SKIN, 0.16)); }
  if (!turned) { const W = [2.4, 3.2, 3.8, 4.2, 4.5, 4.7, 4.8, 4.9, 5, 5, 4.9, 4.9, 5, 5.1, 5.2, 5.1, 4.8, 4.2]; W.forEach((w, j) => { const q = -25.4 + j * 0.56, dx = Math.sin(j * 0.8) * 0.14; P(0.5 - w + dx, q, w * 2, 0.62, H); if (j > 1 && j < 16) for (const [c, l] of [[-0.62, 0.7], [-0.1, 0.9], [0.46, 0.7]]) P(0.5 + c * w + Math.sin(j * 0.55 + c * 5) * 0.4, q, l, 0.62, j < 7 ? '#5a3626' : HL); }); return; }
  P(-3, -25, 7.2, 2.8, H); P(-4.2, -24, 2.2, 8, H); P(3.2, -24, 2.2, 8, H); P(-3.4, -24.4, 0.6, 7, HL); P(4.2, -23.6, 0.6, 6.6, HL); P(-1, -25, 4, 0.6, HL); P(-2, -22.6, 1.2, 0.6, H);
  for (const [e, shut] of [[-1.7, blink], [0.9, blink || wink]]) { if (!shut) { P(e, -21.8, 1.8, 1.3, '#ffffff'); P(e + 0.6, -21.8, 0.8, 1.3, '#1a0e0a'); P(e - 0.1, -22.1, 2, 0.4, '#1a0e0a'); } else { P(e, -20.9, 1.8, 0.4, '#1a0e0a'); P(e - 0.2, -21.2, 0.4, 0.4, '#1a0e0a'); P(e + 1.6, -21.2, 0.4, 0.4, '#1a0e0a'); } P(e - 0.1, -23, 1.9, 0.4, H); }
  P(0.1, -20.3, 0.9, 0.5, dark(SKIN, 0.78)); if (smile > 0.5) { P(-1.3, -19.5, 0.5, 0.5, '#d8285a'); P(1.9, -19.5, 0.5, 0.5, '#d8285a'); P(-0.9, -19.2, 2.9, 1.2, '#d8285a'); P(-0.6, -19, 2.3, 0.5, '#ffffff'); } else P(-0.8, -18.9, 2.6, 0.8, '#d8285a'); for (let i = 0; i < 6; i++) P(-1.7 + i * 0.85, -16.4 + (i === 0 || i === 5 ? -0.5 : i === 2 || i === 3 ? 0.3 : 0), 0.6, 0.6, '#f0e4d0'); P(-2.6, -20, 0.6, 0.7, '#fff8ec'); P(3, -20, 0.6, 0.7, '#fff8ec');
}
const penAt = (g, x, y, s, a, t) => { const X = Math.cos(a), Y = Math.sin(a); for (let j = -2; j < 13; j++) R(g, x + X * j * s * 0.42 - s * 0.35, y + Y * j * s * 0.42 - s * 0.35, s * 0.75, s * 0.75, j > 9 ? '#fff0b8' : j === 3 || j === 8 ? '#e8b84a' : '#181420'); star(g, x + X * 5.4 * s, y + Y * 5.4 * s, 7 + Math.sin(t * 9) * 3); };
// Où elle tient ses mains, seconde par seconde : elle lève le stylo, désigne la gauche, la droite, puis toute la salle d'un coup.
const MOVES = [[0, [-6, -8], [6, -10]], [0.3, [-6, -9], [6, -25]], [0.6, [-6, -10], [1, -29]], [1.0, [-9, -15], [11, -23]], [1.4, [-10, -13], [8, -15]], [1.72, [-9, -12], [9, -13]], [GIVEN, [-9, -27], [10, -27]]];
const handsAt = (t) => { const i = MOVES.findIndex(([a]) => t < a); if (i < 0) return MOVES.at(-1).slice(1); const [a, l0, r0] = MOVES[i - 1], [b, l1, r1] = MOVES[i], q = smooth((t - a) / (b - a)); return [[mix(l0[0], l1[0], q), mix(l0[1], l1[1], q)], [mix(r0[0], r1[0], q), mix(r0[1], r1[1], q)]]; };
function lectern(g) { oval(g, 320, 348, 168, 24, '#8a6a2a'); oval(g, 320, 348, 164, 22, '#142c2a'); R(g, 250, 302, 140, 58, INK); R(g, 252, 304, 136, 56, '#4a2a1a'); R(g, 244, 294, 152, 11, INK); R(g, 245, 295, 150, 9, '#7a4c30'); R(g, 245, 295, 150, 2, '#b88050'); R(g, 245, 304, 150, 2, BRASS); }
// ---------- Le drapeau noir par-dessus la carte (chaos), la carte qui s'allume (ordre) ----------
function flag(g, t, k) {
  const [x, y, w, h] = MAP, H = Math.round((h + 6) * k); if (H < 2) return; for (let i = 0; i < w; i += 2) { const f = Math.sin(i * 0.07 + t * 4), b = Math.round(Math.sin(i * 0.05 + t * 3) * 3); R(g, x + i, y - 4, 2, H + b, f > 0.5 ? '#2c2438' : f < -0.5 ? '#0a0810' : '#181222'); R(g, x + i, y - 5 + H + b, 2, 2, '#5a3a6a'); } R(g, x - 8, y - 7, w + 16, 5, '#5a3a20'); R(g, x - 8, y - 7, w + 16, 1, '#a87242');
  const S = ['0011111100', '0111111110', '1111111111', '1100110011', '1100110011', '1111001111', '0111111110', '0011111100', '0010110100', '0011111100']; const u = 5, X = x + w / 2 - 25, Y = y - 4 + H - 92; g.save(); g.beginPath(); g.rect(x, y - 2, w, H - 4); g.clip(); for (const d of [-1, 1]) for (let j = -9; j <= 9; j++) { R(g, x + w / 2 + j * 7 - 4, Y + 32 + d * j * 3.4, 8, 6, '#d8c8e8'); if (Math.abs(j) === 9) R(g, x + w / 2 + j * 7 - 6, Y + 28 + d * j * 3.4, 12, 13, '#f4ecff'); } R(g, X + 2 * u, Y + 6 + 2 * u, 6 * u, 5 * u, '#0c0812'); S.forEach((row, j) => [...row].forEach((c, i) => { if (c === '1') R(g, X + i * u, Y + 6 + j * u + Math.round(Math.sin(i * 0.5 + t * 4)), u, u, j > 7 ? '#d8c8e8' : '#f4ecff'); })); g.restore();
}
// Le plan : `t` secondes depuis qu'il commence ; v0, v1 : la boussole avant et après ; label : son nom.
export function council(g, t, { side, winner, from, to, label }, say) {
  const order = side === 'order', hue = order ? GOLD : VIOLET, after = t - GIVEN, hit = after >= 0, k = smooth(span(t, 0.5, 2.3)), z = mix(1.5, 1, smooth(span(t, 0.05, 1.5))) + (hit ? 0.05 * Math.exp(-after * 7) : 0), jolt = hit && after < 0.14 ? (Math.floor(t * 60) % 2 ? 3 : -2) : 0, [fx, fy] = [320, 344];
  g.save(); g.translate(Math.round(fx - fx * z), Math.round(fy - fy * z) + jolt); g.scale(z, z);
  g.drawImage(walls(), 0, 0); windows(g, t, k, side); const [x, y, w, h] = MAP; routes(g, x, y, w, h, t * 2, order ? smooth(span(t, 1.2, GIVEN)) : 0); if (order) shine(g, 320, 110, 230, 110, '#ffe08c', 0.25 * k + (hit ? 0.35 + 0.4 * Math.exp(-after * 3) : 0)); else flag(g, t, hit ? back(span(after, -0.02, 0.3)) : 0);
  if (order && hit) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ffe6a0'; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + t * 0.25; g.globalAlpha = 0.13 * span(after, 0, 0.3); g.beginPath(); g.moveTo(320, 110); g.lineTo(320 + Math.cos(a) * 700, 110 + Math.sin(a) * 700); g.lineTo(320 + Math.cos(a + 0.2) * 700, 110 + Math.sin(a + 0.2) * 700); g.fill(); } g.restore(); }
  if (!order) { g.globalAlpha = 0.34 * k; R(g, 0, 0, FW, FH, '#3a0a4a'); g.globalAlpha = 1; } rows(g, t, side);
  if (hit) for (let i = 0; i < 44; i++) { const u = after, X = 20 + hash(i, 71) % 600 + Math.sin(t * 3 + i) * 8, v0 = 150 + hash(i, 72) % 130, Y = 250 + (i % 3) * 24 - v0 * u + 62 * u * u, f = Math.abs(Math.sin(t * 6 + i)); if (order && i % 4 === 0) { const q = Math.sin(t * 14 + i) * 7, bx = X + (X < 320 ? -1 : 1) * u * 30, by = Y - u * 40, d0 = X < 320 ? -1 : 1; R(g, bx - 4, by, 9, 4, '#ffffff'); R(g, bx + d0 * 5 - 1, by - 2, 4, 4, '#ffffff'); R(g, bx + d0 * 8, by, 2, 1, '#f0a040'); R(g, bx - d0 * 7 - 1, by + 1, 4, 2, '#d8e0f0'); for (let j = 0; j < 11; j++) R(g, bx - 2 + (j >> 2) * -d0, by - q * j / 10, 5 - (j >> 2), 2, j > 7 ? '#d8e0f0' : '#ffffff'); } else { R(g, X - 5, Y - 1 - f * 4, 10, 2 + f * 8, INK); R(g, X - 4, Y - f * 4, 8, f * 8, order ? '#fff6e0' : '#d8c8e0'); if (f > 0.5) { R(g, X - 2, Y - 2, 5, 1, '#8a8498'); R(g, X - 2, Y + 1, 5, 1, '#8a8498'); } } } // les dossiers en l'air ; côté ordre, des colombes
  // Grace et le gagnant, de dos ; sur l'accord, ils se tournent vers nous.
  lectern(g); const turned = after > 0.12, hop = hit ? Math.abs(Math.sin(after * 8)) * 4 * Math.exp(-after * 0.6) : 0, s = 5; const wx = 372, gx = 284, gy = 386;
  champion(g, winner, wx, gy + 4 - hop, s, { back: !turned, arms: turned ? [0.3, 2.5 + Math.sin(t * 9) * 0.2] : [0.25, 0.25], sing: turned ? 0.8 : 0, rimC: hue });
  let [l, r] = handsAt(t); if (turned) { const q = smooth(span(after, 0.12, 0.45)); l = order ? [mix(-9, -10, q), mix(-27, -20, q)] : [mix(-9, -7, q), mix(-27, -9, q)]; r = order ? [mix(10, 11, q), mix(-27, -21, q)] : [mix(10, 1.6, q), mix(-27, -15.6, q)]; }
  const Y = gy - hop * 0.6; shine(g, gx, Y - 14 * s, 60, 80, hue, 0.35); graceFigure(g, gx, Y, s, { turned, left: l, right: r, wink: !order && after > 0.7 && after < 1.35, blink: order && after > 0.9 && after < 1.02, smile: order || after < 0.4 ? 1 : 0.3 });
  if (!turned || order) penAt(g, gx + r[0] * s, Y + r[1] * s, s, turned ? -1.1 : -1.35 + (r[0] - 6) * 0.05, t); else if (after > 0.4) { R(g, gx + 0.1 * s, Y - 19.6 * s, 1.2 * s, 4.2 * s, dark(SKIN, 0.6)); R(g, gx + 0.3 * s, Y - 19.4 * s, 0.8 * s, 4.2 * s, lite(SKIN, 0.25)); } // le stylo ; côté chaos, un doigt sur les lèvres
  g.restore();
  // La boussole descend du plafond ; l'aiguille saute sur l'accord.
  const v = hit ? mix(from, to, 1 - Math.exp(-after * 7) * Math.cos(after * 13)) : from, b = out3(span(t, 0.25, 0.6)), size = hit ? 34 + 16 * Math.exp(-after * 4) : 34; if (hit) shine(g, 335, 36, 260, 60, hue, 0.9 * Math.exp(-after * 2.2)); compass(g, 170, mix(-60, 18, b), 330, 34, v, say);
  say(String(Math.round(v)), 548, mix(-50, 36, b), { size, c: order ? '#ffe28a' : '#d8a0ff' }); say(label, 84, mix(-50, 36, b), { size: Math.min(17, 17 * 136 / widthOf(label, 17, 'bold')), font: 'bold', c: CREAM });
  const w0 = Math.max(1 - t / 0.16, hit ? 0.55 * (1 - span(after, 0, 0.2)) : 0); if (w0 > 0) { g.globalAlpha = w0; R(g, 0, 0, FW, FH, hit ? (order ? '#fff8e8' : '#e8c8ff') : '#fff8e8'); g.globalAlpha = 1; }
}
