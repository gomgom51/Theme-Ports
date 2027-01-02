// Ce que porte la barre de droite (choix du propriétaire, 2026-12-23), peint : l'interrupteur de la musique et les lampes autour des
// quatre médailles. La barre elle-même est dans ui/bars.js, les sept touches dans ui/railkeys.js.
// Rien ici ne lit la partie : ui/rail.js pose ces dessins et dit lesquels sont allumés.
// On compte en points : 1 point = 2 pixels de l'écran en 2560 × 1440. Le visage du conseiller, la maison de
// la compagnie (ui/railoffice.js), l'interrupteur et les lampes sont peints au demi-point, un pixel de l'écran.
import { mix } from './advisorkit.js';

export const PANEL_W = 66;
export const RING = 61; // une couronne de lampes : 53 points de métal, 4 de lumière autour
export const SWITCH = 46;
export const LAMPS = 8; // par médaille : une lampe vaut 12,5 % ; celle en cours s'allume peu à peu
const INK = '#1c2a33', BLACK = '#0b0e10';

export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const pen = (c) => { const g = c.getContext('2d'); return (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }; };

// ---------- Les lampes ----------
// Une petite lampe bombée dans son collier de chrome, au pixel de l'écran. v : 0 éteinte, 1 allumée.
function lamp(g, cx, cy, q, v, [on, hot, off]) {
  const r = (x, y, col) => { g.fillStyle = col; g.fillRect(cx + x, cy + y, 1, 1); }, M = Math.ceil(q) + 1;
  for (let y = -M; y <= M; y++) for (let x = -M; x <= M; x++) {
    const d = Math.hypot(x, y), light = (-x - y) / (d || 1), k = d / (q - 2.6);
    if (d > q + 0.4) continue;
    if (d > q - 0.6) { r(x, y, BLACK); continue; }
    if (d > q - 2.6) { r(x, y, light > 0.7 ? '#ffffff' : light > -0.2 ? '#c6ced2' : light > -0.9 ? '#87939a' : '#5f6b72'); continue; }
    const dark = mix(mix(off, '#050607', 0.35), mix(off, '#ffffff', 0.18), Math.max(0, (x + y) / (2 * q)));
    const lit = k > 0.82 ? mix(on, '#101418', 0.22) : k > 0.5 ? on : mix(on, hot, Math.min(1, (1 - k) * 1.9));
    let col = mix(dark, lit, Math.min(1, v * 1.15));
    if (Math.hypot(x + q * 0.27, (y + q * 0.3) * 1.25) < q * 0.17) col = mix(col, '#ffffff', 0.9);
    else if (light < -0.75 && k > 0.55 && k < 0.8) col = mix(col, '#ffffff', 0.28);
    r(x, y, col);
  }
}
function halo(g, x, y, q, v, glow) {
  const e = q + 10, G = g.createRadialGradient(x, y, q - 1, x, y, e);
  for (const [at, a] of [[0, 'd0'], [0.45, '55'], [1, '00']]) G.addColorStop(at, glow + a);
  g.globalAlpha = 0.35 + 0.65 * v; g.fillStyle = G; g.beginPath(); g.arc(x, y, e, 0, 7); g.fill(); g.globalAlpha = 1;
}
// Allumée, cœur, éteinte, halo : la couleur de chaque victoire.
const BULB = {
  domination: ['#ff3b28', '#ffe3d6', '#4e1712', '#ff5a40'], reputation: ['#ffe07a', '#ffffff', '#6b5f45', '#ffe08a'],
  legend: ['#3b8cff', '#e4f1ff', '#152c57', '#5aa2ff'], shadow: ['#a45cff', '#f3e6ff', '#33195a', '#b07bff'],
};
// La couronne d'une médaille ; p : la progression, de 0 à 1.
export function lamps(kind, p) {
  const n = RING * 2, c = canvas(n, n), g = c.getContext('2d'), C = 61, R = 44, q = 9.6;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x - C, Y = y - C, d = Math.hypot(X, Y), light = (-X - Y) / (d || 1);
    if (d > 53.5) continue;
    g.fillStyle = d < 35 ? '#b9c2c6' : d < 36.5 ? (light > 0 ? '#6d777c' : '#ffffff') : d < 38 ? BLACK
      : d < 49 ? mix(mix('#171c20', '#333d44', Math.sin((d - 38) / 11 * Math.PI)), light > 0 ? BLACK : '#55626a', Math.abs(light) * 0.22)
      : d < 50 ? BLACK : d < 52.5 ? (light > 0.75 ? '#ffffff' : light < -0.75 ? '#6d777c' : '#b4bdc1') : INK;
    g.fillRect(x, y, 1, 1);
  }
  const all = Array.from({ length: LAMPS }, (_, i) => { const a = (i + 0.5) / LAMPS * Math.PI * 2; return [Math.round(C + Math.sin(a) * R), Math.round(C - Math.cos(a) * R), Math.max(0, Math.min(1, p * LAMPS - i))]; });
  for (const [x, y, v] of all) if (v > 0) halo(g, x, y, q, v, BULB[kind][3]);
  for (const [x, y, v] of all) lamp(g, x, y, q, v, BULB[kind]);
  return c;
}

// ---------- L'interrupteur de la musique ----------
const NOTE = ['.........######', '......#########', '.....##########', '.....#######..#', '.....####.....#', '.....#........#', '.....#........#', '.....#........#', '.....#.....####', '.....#....#####', '..####....#####', '.#####.....###.', '.#####.........', '..###..........'];
const CHROME = ['#4b555b', '#6f7a81', '#97a2a8', '#bcc5c9', '#dfe5e7', '#ffffff'];
const chrome = (v) => { const i = Math.max(0, Math.min(4.999, v * 5)), k = Math.floor(i); return mix(CHROME[k], CHROME[k + 1], Math.round((i % 1) * 3) / 3); };
// on : la musique joue ; t : la position du levier, 1 en haut, 0 en bas (entre les deux, il bascule vers nous).
export function musicSwitch(on, t = on ? 1 : 0) {
  const n = SWITCH * 2, c = canvas(n, n), g = c.getContext('2d'), r = pen(c), dot = (x, y, col) => r(x, y, 1, 1, col);
  // la plaque d'émail noir, ses quatre vis
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = Math.min(x, n - 1 - x), Y = Math.min(y, n - 1 - y), corner = X < 6 && Y < 6, e = corner ? 6 - Math.hypot(6 - X, 6 - Y) : Math.min(X, Y), light = x + y < n;
    if (e < -0.3) continue;
    dot(x, y, e < 1.2 ? BLACK : e < 2.4 ? (light ? '#6b767d' : '#0f1315') : e < 3.4 ? (light ? '#475158' : '#171c1f') : mix('#2f383e', '#1b2125', y / n));
  }
  for (const [X, Y, a] of [[8, 8, 0.6], [n - 9, 8, -0.4], [8, n - 9, -0.9], [n - 9, n - 9, 0.2]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
    const d = Math.hypot(x, y);
    if (d < 4.2) dot(X + x, Y + y, d > 3.4 ? BLACK : Math.abs(x * Math.sin(a) - y * Math.cos(a)) < 0.7 ? '#2a3136' : x + y < -2 ? '#eef2f3' : x + y > 2 ? '#7d888e' : '#b4bdc1');
  }
  // la note, éclairée quand la musique joue, et son témoin vert
  const note = (dx, dy, h, col, edge) => NOTE.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#' && !(edge && NOTE[j - 1]?.[i] === '#')) r(9 + i * 2 + dx, 20 + j * 2 + dy, 2, h, col); }));
  note(1, 1, 2, BLACK); note(0, 0, 2, on ? '#fff3cf' : '#7f8a90'); note(0, 0, 1, on ? '#ffffff' : '#a3adb2', true);
  if (on) halo(g, 22, 66, 9, 0.6, '#7dff6a');
  lamp(g, 22, 66, 9, on ? 1 : 0, ['#56dd45', '#f2ffe6', '#1c331b']);
  // la rondelle crantée, l'écrou, le filetage
  const CX = 63, CY = 46;
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(CX + 2, CY + 3, 23, 0, 7); g.fill();
  for (let y = -23; y <= 23; y++) for (let x = -23; x <= 23; x++) {
    const d = Math.hypot(x, y), a = Math.atan2(y, x), light = (-x * 0.6 - y) / (d || 1);
    if (d > 22.4) continue;
    const hex = Math.max(...[0, 1, 2].map((i) => Math.abs(x * Math.cos(i * Math.PI / 3) + y * Math.sin(i * Math.PI / 3))));
    let col = '#14191c';
    if (d > 21.4) col = BLACK;
    else if (hex > 17.6) col = hex < 18.6 ? BLACK : chrome(0.42 + light * 0.34 + (Math.round(a * 14) % 2 ? 0.05 : 0));
    else if (hex > 15.8) col = chrome(0.62 + light * 0.4);
    else if (d > 14.4) col = chrome([0.6, 0.78, 0.9, 0.62, 0.34, 0.26, 0.6][Math.round((a + Math.PI) / (Math.PI / 3))]);
    else if (d > 13.4) col = '#2a3136';
    else if (d > 8.6) col = chrome(0.5 + (Math.floor(d) % 2 ? 0.18 : -0.12) - light * 0.3);
    else if (d > 7.6) col = BLACK;
    dot(CX + x, CY + y, col);
  }
  // le levier, plus large au bout ; vu de face au milieu de sa course, il raccourcit
  const s = 1 - 2 * t, len = Math.max(1, Math.round(33 * Math.sqrt(Math.abs(s)))), dir = s < 0 ? -1 : 1, R0 = 5.4, R1 = 8.4 + (1 - Math.abs(s)) * 1.5;
  g.fillStyle = 'rgba(0,0,0,.4)';
  for (let k = 0; k <= len; k++) { g.beginPath(); g.arc(CX + 4 + 2 * k / len, CY + dir * k + 5, R0 + (R1 - R0) * k / len, 0, 7); g.fill(); }
  for (let y = -46; y <= 46; y++) for (let x = -11; x <= 11; x++) {
    const k = Math.max(0, Math.min(len, y * dir)), R = R0 + (R1 - R0) * k / len, d = Math.hypot(x, y - dir * k) - R, v = x / R;
    if (d > 0.4) continue;
    let q = v < -0.72 ? 0.42 : v < -0.45 ? 0.8 : v < -0.12 ? 1 : v < 0.18 ? 0.74 : v < 0.5 ? 0.5 : v < 0.78 ? 0.3 : 0.46; // les reflets du chrome
    if (k >= len - 0.5) q -= (y - dir * len) / R1 * (dir > 0 ? 0.35 : 0.18);
    if (k < 5) q -= 0.22;
    if (len < 10) q = 0.55 - (x + y) / 26;
    dot(CX + x, CY + y, d > -0.8 ? BLACK : chrome(q));
  }
  const tip = CY + dir * len;
  r(CX - 5, tip - 4, 3, 2, '#ffffff'); r(CX - 6, tip - 2, 1, 2, '#ffffff');
  return c;
}
