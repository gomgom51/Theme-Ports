// Œufs de Pâques sur la carte : la compagnie « Expedition 33 » et son équipage (choix du propriétaire, 2026-12-29 : « All of it, with
// voices »). Mêmes règles, mêmes repères et mêmes outils que ui/eggtouches.js ; ui/mapeggs.js les pose avec les autres.
import { TAU, beside, ease, facing, flat, glow, hash, leapPose, leapUnder, line, shape, spot, star, turn } from './eggtouches.js';

// Le doyen de la flotte : des pétales rouges et blancs se détachent de lui et s'envolent vers l'arrière.
function farewell(g, f, t, seed) {
  const { U, L, beam, high, u } = f, n = 30;
  for (let i = 0; i < n; i++) {
    const r0 = hash(i * 3.7 + seed), r1 = hash(i * 9.1 + seed), k = (t * (0.13 + 0.05 * r0) + i / n + r1 * 0.3) % 1, white = i % 3 === 1;
    const [x0, y0] = spot(f, 0.75 - 1.5 * r0, (r1 - 0.5) * beam), go = k * (0.75 + 0.5 * r1) * (L * 0.55 + 46 * U), r = [2.1, 2.7, 3.4][i % 3] * U;
    const X = x0 - u[0] * go + Math.sin(t * 1.5 + i * 2.3) * 4 * U * k, Y = y0 - u[1] * go - high * 0.6 * (1 - k * 0.5) - Math.sin(k * 2.6) * 20 * U * (0.5 + r0) + Math.sin(t * 2.1 + i) * 2.5 * U * k;
    g.save(); g.translate(X, Y); g.rotate(t * (1 + r0) + i * 2.1); g.scale(1, 0.5 + 0.45 * Math.sin(t * 2.6 + i)); g.globalAlpha = Math.min(1, k * 9) * Math.min(1, (1 - k) * 2.4);
    shape(g, () => { g.moveTo(-r, 0); g.quadraticCurveTo(-r * 0.2, -r * 1.15, r, -r * 0.3); g.lineTo(r * 0.62, 0); g.lineTo(r, r * 0.3); g.quadraticCurveTo(-r * 0.2, r * 1.15, -r, 0); }, white ? '#fff4ee' : i % 3 ? '#e0455a' : '#c22840', U, white ? 'rgba(120,60,70,0.75)' : 'rgba(84,10,26,0.8)');
    g.restore();
  }
}
// Gustave : on soude sur le pont, un point bleu qui crépite et ses gerbes d'étincelles ; jamais deux fois au même endroit.
const WELD = { every: 5, len: 3.6 };
function sparks(g, f, t, seed, { dark }) {
  const { n, el } = turn(t, seed, WELD.every), { U } = f;
  if (el > WELD.len + 0.8) return;
  const [x, y0] = spot(f, 0.7 - 1.3 * hash(n * 3.3 + seed), 0), y = y0 - f.high * 0.42, on = el < WELD.len && hash(Math.floor(el * 1.6) + n) > 0.12, arc = on ? 0.6 + 0.4 * hash(Math.floor(t * 24)) : 0;
  if (arc) glow(g, x, y, (dark ? 26 : 22) * U * arc, '120,190,255', 0.95);
  for (let i = 0; i < 26; i++) {
    const at = el / 0.75 + i / 26, a = at % 1, b = Math.floor(at), born = (b - i / 26) * 0.75; // née quand l'arc brûlait
    if (born < 0 || born > WELD.len) continue;
    const q = hash(i * 7.3 + b * 2.9) * 2 - 1, up = 0.4 + 0.6 * hash(i * 3.1 + b * 5.7), px = (s) => x + q * 30 * U * s, py = (s) => y - (34 * up * s - 44 * s * s) * U, tail = Math.max(0, a - 0.13);
    if (!dark) line(g, [[px(tail), py(tail)], [px(a), py(a)]], `rgba(96,34,10,${0.55 * (1 - a)})`, (2.9 - a) * U);
    line(g, [[px(tail), py(tail)], [px(a), py(a)]], a < 0.35 ? '#fff6d0' : a < 0.7 ? '#ffb93c' : `rgba(240,110,34,${(1 - a) / 0.3})`, (1.9 - a) * U);
  }
  if (arc) star(g, x, y, 9 * U * arc, '#8fd0ff');
}
// Lune : un croissant de lune se reflète dans l'eau à côté du navire, découpé par les vaguelettes.
function crescent(g, f, t, seed, { sea, dark }) {
  const { U, L } = f, m = facing(f), R = Math.min(17 * U, Math.max(11 * U, L * 0.18)), [x, y] = spot(f, 0.1, beside(f, m, R * 1.7, R * 1.5));
  if (![[-1.2, 0], [1.2, 0], [0, 1.3]].every(([i, j]) => sea(x + i * R, y + j * R))) return;
  glow(g, x, y, R * 2.5, '214,230,255', dark ? 0.5 : 0.62);
  const row = Math.max(1, Math.round(U));
  for (let j = -R; j < R; j += row) {
    const w = Math.sqrt(Math.max(0, R * R - j * j)), hole = R * 0.82, dx = R * 0.24, dy = -R * 0.13, c = Math.sqrt(Math.max(0, hole * hole - (j - dy) ** 2)), x1 = Math.min(w, dx - c);
    const off = Math.sin(j / (1.7 * U) + t * 2.1 + seed) * (0.35 + 0.75 * ((j + R) / (2 * R))) * U, thin = ((j / U + t * 3.5 + seed * 9) % 12 + 12) % 12 < 1;
    if (thin) continue; // une vaguelette passe
    const bar = (a, b) => { if (b - a > 0.6 * U) { g.fillStyle = 'rgba(70,108,170,0.55)'; g.fillRect(Math.round(x + a + off - 0.8 * U), Math.round(y + j + 0.8 * U), Math.round(b - a + 1.6 * U), row); g.fillStyle = j < -R * 0.2 ? '#fffdf2' : '#f2f2ea'; g.fillRect(Math.round(x + a + off), Math.round(y + j), Math.round(b - a), row); } };
    if (c > 0) { bar(-w, x1); if (dx + c < w) bar(dx + c, w); } else bar(-w, w);
  }
  for (let i = 0; i < 4; i++) { const at = t * 0.5 + i * 0.27 + seed, q = at % 1, k = Math.floor(at), s = Math.sin(q * Math.PI); star(g, x + (hash(k * 3.7 + i) * 2 - 1) * R * 1.5, y + (hash(k * 9.1 + i) * 2 - 1) * R * 1.1, 3.4 * U * s, '#cfe0ff'); }
}
// Maelle : une estocade d'argent part de l'étrave, d'un trait, et s'efface.
const LUNGE = { every: 5.5, len: 1.7 };
function thrust(g, f, t, seed, { sea }) {
  const { n, el } = turn(t, seed, LUNGE.every);
  if (el > LUNGE.len) return;
  const { U, u, bow, L, high } = f, R = 34 * U + L * 0.32, tilt = (hash(n * 4.1 + seed) - 0.5) * 0.22, d = [u[0] * Math.cos(tilt) - u[1] * Math.sin(tilt), u[1] * Math.cos(tilt) + u[0] * Math.sin(tilt)], x0 = bow[0], y0 = bow[1] - high * 0.22, at = (k) => [x0 + d[0] * R * k, y0 + d[1] * R * k];
  if (![0.3, 0.6, 1, 1.15].every((k) => sea(...at(k)))) return;
  const ready = ease(el / 0.4), go = ease((el - 0.45) / 0.12), out = ease((el - 0.75) / 0.8), nrm = [-d[1], d[0]];
  if (go <= 0) { star(g, ...at(0.04), 6 * U * ready, '#dfe9f5'); return; } // un éclat à l'étrave : elle vise
  const blade = (w, a, b, color, ink = 0) => { const p = at(a), q = at(b), mid = at(a + (b - a) * 0.62); shape(g, [p, [mid[0] + nrm[0] * w, mid[1] + nrm[1] * w], q, [mid[0] - nrm[0] * w, mid[1] - nrm[1] * w]], color, ink, 'rgba(58,78,108,0.75)'); };
  g.globalAlpha = 1 - out;
  blade((3.6 - 2.4 * out) * U, 0.02 + 0.5 * out, go, '#c9d6e6', 1.6 * U); blade((1.9 - 1.3 * out) * U, 0.05 + 0.5 * out, go * 0.985, '#ffffff');
  for (const s of [-1, 1]) line(g, [at(0.18 + 0.5 * out), at(0.72 * go)].map(([x, y]) => [x + nrm[0] * 6.5 * s * U, y + nrm[1] * 6.5 * s * U]), 'rgba(236,244,252,0.9)', 1.2 * U);
  if (el < 1.1) star(g, ...at(go), 11 * U * Math.sin(Math.min(1, (el - 0.45) / 0.65) * Math.PI), '#e6effa');
}
// Sciel : des cartes tournent autour du navire, dos et face ; celles de derrière passent sous le dessin du navire.
const CARDS = 6;
function cards(g, f, t, seed, front) {
  const { U, cx, cy } = f, rx = Math.max(f.hw, 16 * U) + 15 * U, ry = Math.max(f.hh * 0.72, 9 * U) + 8 * U, h = 10.5 * U, w = 7 * U;
  for (let i = 0; i < CARDS; i++) {
    const a = t * 0.75 + (i * TAU) / CARDS + seed, near = Math.sin(a);
    if (near >= 0 !== front) continue;
    const s = 0.86 + 0.18 * near, spin = Math.cos(t * 1.7 + i * 1.3), back = spin < 0, wide = Math.max(0.12, Math.abs(spin));
    g.save(); g.translate(cx + Math.cos(a) * rx, cy + near * ry - f.high * 0.25 + Math.sin(t * 1.9 + i * 2) * 2 * U); g.rotate(Math.sin(t * 0.9 + i) * 0.22); g.scale(s * wide, s);
    shape(g, () => g.roundRect(-w / 2, -h / 2, w, h, 1.3 * U), back ? '#4a2f7a' : '#fff6e2', 1.7 * U, 'rgba(34,18,54,0.85)');
    g.strokeStyle = back ? '#e8c46a' : '#c9a765'; g.lineWidth = 0.8 * U; g.strokeRect(-w / 2 + 1.2 * U, -h / 2 + 1.2 * U, w - 2.4 * U, h - 2.4 * U);
    if (back) shape(g, [[0, -2.6 * U], [1.7 * U, 0], [0, 2.6 * U], [-1.7 * U, 0]], '#e8c46a');
    else { g.fillStyle = i % 2 ? '#c8324a' : '#2c2a4a'; g.beginPath(); g.arc(0, 0, 1.8 * U, 0, TAU); g.fill(); }
    g.restore();
  }
}
// Lumière : tous les feux du bord allumés, à midi comme à minuit, et leur chaleur sur l'eau.
function lampWater(g, f, t, seed, { dark }) {
  const R = f.L * 0.5 + 26 * f.U, breath = 0.92 + 0.08 * Math.sin(t * 1.4 + seed);
  flat(g, f, () => { g.scale(1, Math.min(1, (f.beam + 24 * f.U) / R)); glow(g, 0, 0, R, dark ? '255,186,84' : '255,206,110', (dark ? 0.85 : 0.95) * breath); });
}
function lamps(g, f, t, seed, { dark }) {
  const { U, L } = f, n = Math.max(4, Math.min(9, Math.round(L / (11 * U))));
  const lamp = (x, y, r, i) => { const on = 0.86 + 0.14 * Math.sin(t * 2.3 + i * 1.7 + seed); glow(g, x, y, r * (dark ? 5.6 : 4.4) * on, '255,190,80', 0.9); g.fillStyle = '#ffc04a'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(x, y, r * 0.6, 0, TAU); g.fill(); };
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = -0.82 + (1.6 * i) / (n - 1), [x, y] = spot(f, a, s * f.beam * 0.78 * Math.min(1, (1 - Math.abs(a)) * 5)); lamp(x, y - f.high * 0.2, 1.5 * U, i + s); }
  lamp(f.mast[0], f.mast[1], 2.4 * U, 20);
}
// Esquie : il plonge (ui/mapeggs.js, DIVE.joy), puis remonte et saute de joie, une fois haut, une fois moins.
export const JOY = { every: 24, len: 5.4 };
const joyEl = (t, seed) => ((t + seed * 6) % JOY.every) - JOY.len + 0.5; // même horloge que la plongée ; 0 : il ressort
const HOPS = [[0, 1], [2.3, 0.6]];
const joyPose = (t, seed) => { for (const [at, k] of HOPS) { const p = leapPose(joyEl(t, seed) - at); if (p) return { lift: p.lift * k }; } return null; };
const joyUnder = (g, f, t, seed) => { for (const [at] of HOPS) leapUnder(g, f, joyEl(t, seed) - at, '206,230,244'); };
// Monoco : le temps de quatre secondes, le navire en est un autre, un nuage à chaque changement (ui/mapeggs.js).
const GUISE = { every: 22, len: 4, puff: 0.85, early: 5 };
/** Où il en est : n, le numéro du tour en cours ou qui vient ; on, déguisé ; soon, bientôt (le dessin se prépare) ; puff, où en est son nuage (0 à 1), ou -1. */
export function guiseAt(t, seed) {
  const { n, el } = turn(t, seed, GUISE.every), P = GUISE.puff, puff = el < P ? el / P : (el - GUISE.len) / P;
  const next = el > GUISE.every - GUISE.early;
  return { n: next ? n + 1 : n, on: el >= P * 0.3 && el < GUISE.len + P * 0.3, soon: next || el < GUISE.len + 1, puff: puff >= 0 && puff < 1 ? puff : -1 };
}

/** Les effets de ce module, par leur nom dans data/eggs.js (`map`). */
export const CREW_TOUCHES = {
  farewell: { over: farewell, still: true },
  sparks: { over: sparks },
  crescent: { under: crescent, still: true },
  thrust: { over: thrust },
  cards: { still: true, under: (g, f, t, seed) => cards(g, f, t, seed, false), over: (g, f, t, seed) => cards(g, f, t, seed, true) },
  lamps: { under: lampWater, over: lamps, still: true },
  joy: { under: joyUnder, pose: joyPose },
};
