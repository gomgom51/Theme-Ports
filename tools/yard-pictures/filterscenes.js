// Les images des filtres du menu « Ports » (demande du propriétaire, 2027-01-02) : chantiers, particularités, tailles de port et
// le quai derrière les marchandises. Plus petites que celles d'une page de port, et sans cadre : la touche du menu en est un.
import { F, L, R, shade, shipOf } from '/js/ui/livingstage.js';
import { ramp } from '/js/ui/pixelship.js';
import { bay } from '/js/ui/pixmath.js';
import { TAU, disc, env, man, weld } from '/js/scenes.js';
import { rustyBow, who } from '/js/portscenes.js';

const SIZES = { yard: [78, 40], status: [61, 40], size: [61, 40], quay: [165, 52] };
export const FRAME = false, size = (name) => SIZES[name.split('-')[0]];
const NONE = [0, 0, 0], DAY = { HZ: 24, WL: 25, sun: NONE, moon: NONE };

// ---------- Pièces ----------
const ground = (d, W, y, H, c) => { F(d, 0, y, W, H - y, c); F(d, 0, y, W, 1, shade(c, 0.35)); for (let i = 0; i < W / 3; i++) F(d, R(i * 9) * W, y + 2 + R(i * 4) * (H - y - 2), 3, 1, shade(c, R(i) > 0.5 ? -0.16 : 0.12)); };
// Une carène rouge sous la flottaison, de x0 à x1.
function keel(d, x0, x1, y, h, c = '#a5322c') { const K = ramp(c); for (let x = x0; x < x1; x++) { const f = (x - x0) / (x1 - x0), hh = Math.round(h * Math.min(1, f < 0.1 ? 0.4 + f * 6 : 1, f > 0.95 ? 0.75 : 1)); for (let b = 0; b < hh; b++) F(d, x, y + b, 1, 1, b >= hh - 1 ? K[0] : b < 2 ? K[3] : bay(x, b) < b / hh - 0.2 ? K[1] : K[2]); } }
// Un portique à conteneurs, bleu, sa flèche au-dessus de l'eau.
function gantry(d, x, y, h, { c = '#2f6fb0', al = 1, lamp = true, flip = 1 } = {}) {
  const P = (a, b, w, hh, k, e) => F(d, flip > 0 ? x + a : x - a - w, y - b, w, hh, k, al, e), C = ramp(c), m = Math.round(h * 0.56);
  P(0, m, 1, m, C[3]); P(1, m, 1, m, C[1]); P(8, m, 1, m, C[3]); P(9, m, 1, m, C[1]); P(0, Math.round(h * 0.26), 10, 1, C[2]); P(-5, m + 2, 22, 2, C[2]); P(-5, m + 2, 22, 1, C[4]);
  P(4, h, 1, h - m, C[3]); P(5, h - 1, 1, h - m - 1, C[1]); for (const [a, b] of [[16, m + 2], [-4, m + 2]]) L(d, flip > 0 ? x + 5 : x - 6, y - h, flip > 0 ? x + a : x - a - 1, y - b, C[3], al); P(1, m + 5, 3, 3, '#dfe5e6'); if (lamp) { P(12, m, 1, 1, '#fff2c0', '#ffe7a0'); P(4, h, 1, 1, '#ff6a5a', '#ff4a3a'); }
}
const COLS = ['#a8503a', '#3c6788', '#b8903a', '#76405c', '#487a50', '#8f3a38', '#2f5f73', '#c6bfae'];
const stack = (d, x, y, n, h, seed, w = 7) => { for (let i = 0; i < n; i++) for (let j = 0; j < h - (R(i + seed * 3) > 0.7 ? 1 : 0); j++) { const c = COLS[Math.floor(R(i * 7 + j * 13 + seed) * 8)]; F(d, x + i * w, y - (j + 1) * 3, w, 3, shade(c, -0.45)); F(d, x + i * w, y - (j + 1) * 3, w - 1, 2, c); F(d, x + i * w, y - (j + 1) * 3, w - 1, 1, shade(c, 0.22)); } };
const shed = (d, x, y, w, h, c) => { for (let i = 0; i < h; i++) F(d, x, y - i - 1, w, 1, i % 3 === 2 ? shade(c, -0.18) : c); for (let i = 0; i < 4; i++) F(d, x - 1 + i * 2, y - h - 1 - i, w + 2 - i * 4, 1, i ? '#5a4038' : '#2e211c'); F(d, x + Math.round(w / 2) - 2, y - h + 3, 4, h - 3, '#2a1c14'); F(d, x + 2, y - h + 2, 2, 2, '#ffd98a', 1, '#ffc46a'); };
const tank = (d, x, y, w, h) => { const C = ramp('#dfe3df'); for (let a = 0; a < w; a++) { const e = (a + 0.5) / w; F(d, x + a, y - h + (e < 0.15 || e > 0.85 ? 1 : 0), 1, h, C[e < 0.15 ? 2 : e < 0.4 ? 4 : e < 0.65 ? 3 : e < 0.85 ? 2 : 1]); } F(d, x, y - Math.round(h * 0.6), w, 1, '#9fa8a8'); };
const mirror = (st, WL) => st.refl.img(st.scene, 0, 0, { flip: WL });
const gull = (d, x, y, c = '#ffffff') => { F(d, x - 2, y - 1, 2, 1, c, 0.9); F(d, x, y, 1, 1, c, 0.9); F(d, x + 1, y - 1, 2, 1, c, 0.9); };

// ---------- Chantiers ----------
const YARD = {
  1(st, d) { // une barque de pêche sur ses bers, au bord de la plage : on la repeint à la main
    st.env = env({ hour: 8.4, cover: 0.22, wave: 0.7 });
    for (let x = 0; x < 78; x++) { const y = 30 + Math.sin(x * 0.09) * 0.8 - Math.max(0, 22 - x) * 0.06; F(d, x, y, 1, 12, '#cdb47e'); F(d, x, y, 1, 1, '#f2dfae'); for (let b = y + 2; b < 40; b++) if (R(x * 7 + Math.round(b) * 31) > 0.85) F(d, x, b, 1, 1, '#a98f5c'); }
    for (let y = 10; y < 32; y++) F(d, 2, y, 20, 1, y % 3 ? '#7a5234' : '#5c3b24'); for (let i = 0; i < 11; i++) F(d, 1 + i, 10 - i * 0.8, 22 - i * 2, 1, i % 2 ? '#8b3d30' : '#a54a3a'); F(d, 6, 16, 12, 16, '#3a2414'); F(d, 7, 17, 10, 15, '#2e2620'); F(d, 7, 26, 10, 1, '#8a5f3a'); F(d, 8, 23, 3, 3, '#3c6788'); F(d, 13, 21, 1, 5, '#c9d2d6'); F(d, 15, 22, 1, 4, '#a8503a'); F(d, 11, 18, 2, 1, '#fff2c0', 1, '#ffe7a0'); st.light(12, 18, 12, [0.8, 0.62, 0.36], 0);
    const S = ramp('#2f78a0'), K = ramp('#a5322c'); // la barque
    for (let y = 0; y < 16; y++) { const q = y / 15, a = 41 + q ** 2.2 * 9, b = 76 - q * 7 - q ** 3 * 6; for (let x = Math.round(a); x < b; x++) { const e = (x - a) / (b - a), sheer = 2.6 * Math.abs(e - 0.42) ** 1.6 * 2.4, k = e < 0.2 ? 3 : e < 0.72 ? 2 : 1; if (y < 3 - sheer) continue; F(d, x, 12 + y, 1, 1, y < 5 ? (e > 0.72 ? '#c9ccc4' : '#f4f0e4') : y === 10 ? '#f4f0e4' : y > 10 ? K[y > 14 ? 1 : k] : S[k]); } }
    F(d, 46, 4, 11, 11, '#f4f0e4'); F(d, 46, 4, 2, 11, '#ffffff'); F(d, 55, 4, 2, 11, '#b9bdb6'); F(d, 48, 6, 7, 4, '#24506a'); F(d, 48, 6, 7, 1, '#7cc0dc'); F(d, 45, 3, 13, 1, '#c2413a'); F(d, 63, 2, 1, 13, '#7a5234'); L(d, 63, 3, 74, 12, '#4a3a2c');
    for (const x of [47, 64]) { F(d, x, 27, 2, 6, '#5c3b24'); L(d, x - 3, 33, x, 27, '#7a5234'); L(d, x + 5, 33, x + 1, 27, '#7a5234'); } F(d, 43, 33, 29, 1, '#4a2e1a');
    who(d, 32, 36, { dir: 1, coat: '#d9d2bf', hat: 'helmet', legs: '#34506a', near: [41, 20] }); F(d, 43, 19, 2, 3, '#2f78a0'); F(d, 41, 20, 2, 1, '#7a5234'); F(d, 36, 32, 4, 4, '#c9d2d6'); F(d, 36, 32, 4, 1, '#2f78a0');
    gull(d, 30, 6); gull(d, 36, 4); st.light(60, 8, 34, [0.3, 0.27, 0.2], 1);
    return { ...DAY, sun: [32, 15, 3] };
  },
  2(st, d) { // la forme de radoub : un cargo entier à sec, l'échafaudage, les soudeurs
    st.env = env({ hour: 19.0, cover: 0.3 });
    ground(d, 78, 33, 40, '#6e7072'); for (let y = 24; y < 33; y += 3) { F(d, 0, y, 78, 3, shade('#8a8880', -(33 - y) * 0.02)); F(d, 0, y, 78, 1, '#b3b0a6'); }
    F(d, 64, 2, 3, 31, '#c9a02c'); F(d, 64, 2, 1, 31, '#f0cf62'); for (let y = 4; y < 32; y += 4) L(d, 64, y, 66, y + 3, '#7a5e14'); F(d, 34, 3, 44, 2, '#c9a02c'); F(d, 34, 3, 44, 1, '#f0cf62'); L(d, 65, -2, 36, 3, '#c9a02c'); F(d, 72, 5, 5, 4, '#4a5459'); F(d, 62, 5, 5, 4, '#e6ecee'); F(d, 24, 3, 10, 2, '#c9a02c'); F(d, 24, 3, 10, 1, '#f0cf62'); F(d, 30, 5, 1, 4, '#20282c'); F(d, 27, 9, 7, 2, '#c2413a');
    const s = shipOf('vraquier_panamax', { style: 'fine', laden: true, color: '#3c6788', logo: '', name: '', seed: 'radoub', len: 60, wear: 0.1, dmg: 0 }), y0 = 24; d.img(s.d, 2, y0 + 1 - s.h); keel(d, 2 + s.stern + 2, 2 + s.bow, y0, 7); F(d, 2 + s.stern, y0 + 1, 2, 5, '#5a1a14'); for (let x = 9; x < 60; x += 8) F(d, x, 31, 4, 3, '#4a3018');
    for (const x of [37, 45, 53]) { F(d, x, 15, 1, 19, '#dfe5e6'); } for (const y of [21, 28]) { F(d, 36, y, 19, 1, '#d09a62'); }
    man(d, 48, 21, '#e0b43a', { h: 8, face: -1, arm: 2 }); man(d, 12, 38, '#e0b43a', { h: 9 }); man(d, 18, 38, '#c96a3a', { h: 9 });
    weld(st, d, 42, 17, 0.4, { n: 10, r: 15, fall: 9 }); st.light(40, 8, 50, [0.5, 0.46, 0.4], 1); st.light(12, 26, 34, [0.5, 0.44, 0.38], 1);
    return { ...DAY, HZ: 30, WL: 400, sun: [8, 20, 4] };
  },
  3(st, d) { // le grand chantier, la nuit : un géant vu de face sous le portique, des hommes minuscules
    st.env = env({ hour: 21.3, cover: 0.15 });
    ground(d, 78, 34, 40, '#5d6164');
    const cx = 39, K = ramp('#a5322c'), S = ramp('#3f6f8c'); // l'étrave, de face
    for (let y = 9; y < 34; y++) { const q = (y - 9) / 25, w = y < 23 ? 20 - q * q * 9 : 15.5 - ((y - 23) / 11) ** 2 * 3; for (let x = -Math.round(w); x <= w; x++) { const e = Math.abs(x) / w, k = x < 0 ? (e < 0.12 ? 4 : e < 0.5 ? 3 : 2) : e < 0.3 ? 2 : 1; F(d, cx + x, y, 1, 1, y < 11 ? (x < 0 ? '#f2efe6' : '#b9bdb6') : y === 22 ? '#e9e2cf' : y > 22 ? K[k] : S[k]); } }
    disc(d, cx, 30, 5, 4, K[2]); disc(d, cx - 1, 29, 3, 2, K[3]); F(d, cx - 2, 28, 2, 1, K[4]); for (const x of [-10, 9]) { F(d, cx + x, 15, 2, 3, '#141c20'); F(d, cx + x - 1, 18, 4, 1, '#141c20'); } for (let y = 23; y < 33; y += 2) F(d, cx + 8, y, y % 4 === 3 ? 2 : 1, 1, '#f2efe6');
    for (const x of [22, 30, 46, 54]) F(d, x, 33, 4, 2, '#4a3018');
    const B = ramp('#2f6fb0'); for (const x of [5, 69]) { F(d, x, 6, 4, 29, B[2]); F(d, x, 6, 1, 29, B[4]); F(d, x + 3, 6, 1, 29, B[0]); F(d, x - 2, 33, 8, 2, B[1]); for (let y = 12; y < 32; y += 6) L(d, x, y, x + 3, y + 5, B[1]); } F(d, 1, 2, 76, 5, B[2]); F(d, 1, 2, 76, 1, B[4]); F(d, 1, 6, 76, 1, B[0]); for (let x = 4; x < 76; x += 6) F(d, x, 4, 3, 1, B[1]);
    F(d, 32, 1, 14, 3, '#e0b43a'); F(d, 32, 1, 14, 1, '#ffe08a'); for (const x of [34, 43]) F(d, x, 4, 1, 3, '#c9d2d6');
    for (const [x, y] of [[24, 33], [14, 36], [58, 37], [63, 34]]) { F(d, x, y - 4, 2, 2, '#e0b43a'); F(d, x, y - 5, 2, 1, '#ffffff'); F(d, x, y - 2, 2, 2, '#22303c'); }
    for (const x of [14, 64]) { F(d, x - 1, 7, 3, 1, '#fff6d8', 1, '#ffeeb8'); st.light(x, 7, 52, [1.15, 1.08, 0.94], 0); } st.light(30, 18, 36, [0.5, 0.48, 0.44], 1); weld(st, d, 23, 16, 0.5, { n: 10, r: 12, fall: 13 }); weld(st, d, 51, 29, 1.2, { n: 8, r: 11, fall: 5 });
    return { ...DAY, HZ: 30, WL: 400, moon: [14, 15, 3] };
  },
  new(st, d) { // le baptême : la bouteille éclate sur l'étrave neuve, sous les pavillons
    st.env = env({ hour: 12, cover: 0.1, wave: 0.7 });
    const S = ramp('#2f7f9a'), K = ramp('#b23a34'); for (let y = 3; y < 34; y++) { const x1 = Math.round(50 - Math.max(0, y - 6) * 0.46 + (y > 26 ? (y - 26) * 0.9 : 0)); for (let x = 0; x < x1; x++) { const e = (x1 - x) / 50, k = e < 0.06 ? 4 : e < 0.3 ? 3 : bay(x, y) < e - 0.35 ? 1 : 2; F(d, x, y, 1, 1, y < 5 ? '#ffffff' : y === 5 ? '#c9ccc4' : y === 24 ? '#ffffff' : y > 24 ? K[k] : S[k]); } F(d, x1, y, 1, 1, '#10242e'); }
    for (let i = 0; i < 9; i++) F(d, 12 + i * 2, 8 + i, 1, 5, S[4]); F(d, 30, 11, 5, 2, '#14202a'); F(d, 32, 13, 2, 4, '#22303a'); F(d, 30, 17, 6, 1, '#22303a');
    ground(d, 78, 34, 40, '#8b8f90'); for (let x = 3; x < 34; x += 9) F(d, x, 32, 4, 3, '#5c3b24');
    const FL = ['#e0402c', '#ffffff', '#2f6fb0', '#f0c840', '#2f9a5a']; for (let i = 0; i < 13; i++) { const q = i / 12, x = 46 + q * 32, y = 2 + q * 3 + Math.sin(q * Math.PI) * 6; F(d, x, y, 2, 1, '#5a4a3a'); F(d, x, y + 1, 2, 2, FL[i % 5]); F(d, x, y + 3, 1, 1, FL[i % 5]); } for (let i = 0; i < 11; i++) { const q = i / 11; F(d, 2 + q * 44, 0 + Math.sin(q * Math.PI) * 2, 2, 2, FL[(i + 2) % 5]); }
    const bx = 46, by = 17; L(d, 58, 0, bx + 9, by - 6, '#fff6dc'); L(d, 59, 0, bx + 10, by - 6, '#8a7250'); // la bouteille au bout de sa corde, et la mousse
    for (let i = 0; i < 46; i++) { const a = R(i) * TAU, r = 3 + R(i * 3) ** 1.5 * 11; F(d, bx + Math.cos(a) * r, by + Math.sin(a) * r * 0.8 + r * 0.2, R(i * 5) > 0.6 ? 2 : 1, 1, i % 3 ? '#ffffff' : '#ffe9a8', 1, '#4a4430'); } disc(d, bx, by, 3, 3, '#ffffff'); disc(d, bx + 1, by, 2, 2, '#fff3c8', '#3a3420');
    for (let q = 0; q < 5; q++) { F(d, bx + 2 + q, by - 1 - q, 4, 3, '#0f4a28'); F(d, bx + 2 + q, by - 1 - q, 2, 1, '#4fb070'); } F(d, bx + 8, by - 6, 2, 2, '#f0c860'); F(d, bx + 4, by - 2, 2, 2, '#f4e6b8');
    F(d, 56, 33, 20, 2, '#b98250'); F(d, 56, 33, 20, 1, '#e0ac74'); F(d, 58, 35, 2, 5, '#5c3b24'); F(d, 72, 35, 2, 5, '#5c3b24'); // la marraine et le directeur du chantier
    F(d, 60, 24, 5, 9, '#c23a5a'); F(d, 60, 24, 1, 9, '#e8708a'); F(d, 61, 20, 3, 4, '#d0a078'); F(d, 59, 19, 7, 1, '#f4f0e4'); F(d, 61, 17, 3, 2, '#f4f0e4'); L(d, 60, 26, 55, 20, '#d0a078'); F(d, 69, 23, 5, 10, '#22303c'); F(d, 69, 23, 1, 10, '#4a5e70'); F(d, 70, 19, 3, 4, '#c99a72'); F(d, 70, 18, 3, 1, '#5a5a5a'); F(d, 71, 24, 1, 3, '#ffffff'); F(d, 67, 25, 3, 2, '#22303c'); F(d, 66, 24, 1, 2, '#c99a72');
    for (let i = 0; i < 26; i++) F(d, 48 + R(i) * 30, 6 + R(i * 3) * 24, 1, 1, FL[i % 5]);
    return { ...DAY, HZ: 30, WL: 31 };
  },
};

// ---------- Particularités ----------
const STATUS = {
  embargo(st, d) { // la grille fermée, les grues arrêtées derrière
    st.env = env({ hour: 19.5, cover: 0.35 });
    gantry(d, 6, 33, 26, { al: 0.72, c: '#4a5a6a', lamp: false }); gantry(d, 40, 33, 26, { al: 0.72, c: '#4a5a6a', lamp: false }); stack(d, 24, 33, 2, 3, 3); F(d, 0, 33, 61, 7, '#55595c'); F(d, 0, 33, 61, 1, '#8b9092');
    for (let x = 1; x < 61; x += 4) { F(d, x, 8, 2, 29, '#14181c'); F(d, x, 8, 1, 29, '#56626a'); F(d, x, 6, 1, 2, '#8b979d'); } for (const y of [11, 33]) { F(d, 0, y, 61, 2, '#14181c'); F(d, 0, y, 61, 1, '#6a767c'); } F(d, 29, 6, 3, 32, '#14181c'); F(d, 29, 6, 1, 32, '#7c898f');
    for (let i = 0; i < 24; i++) { const x = 8 + i * 2; for (const y of [15 + i * 0.75, 33 - i * 0.75]) { F(d, x, y - 1, 3, 3, '#14181c'); F(d, x, y, 2, 1, i % 2 ? '#dfe6e8' : '#8b979d'); } }
    disc(d, 30, 23, 12, 12, '#14181c'); disc(d, 30, 23, 11, 11, '#f4f0e4'); disc(d, 30, 23, 10, 10, '#c42a24'); disc(d, 28, 20, 6, 5, '#d8403a'); F(d, 23, 21, 15, 5, '#ffffff'); F(d, 23, 25, 15, 1, '#c9c4b8');
    st.light(30, 4, 44, [1.1, 1.0, 0.85], 0); st.light(30, 20, 22, [0.35, 0.3, 0.26], 1); return { HZ: 32, WL: 400, sun: [50, 26, 5], moon: NONE };
  },
  shady(st, d) { // sous le réverbère, un homme au chapeau, un colis sous le bras
    st.env = env({ hour: 22.9, cover: 0.3, fog: 0.15 });
    for (let y = 0; y < 33; y++) F(d, 0, y, 20, 1, y % 4 === 0 ? '#2e2a34' : '#433a42'); for (let y = 1; y < 33; y += 4) for (let x = (y % 8 === 1 ? 0 : 3); x < 20; x += 6) F(d, x, y, 1, 3, '#2e2a34'); F(d, 20, 0, 1, 33, '#14121a'); F(d, 5, 6, 8, 9, '#14121a'); F(d, 6, 7, 6, 7, '#8a6a30', 1, '#7a5418'); F(d, 9, 7, 1, 7, '#14121a'); F(d, 6, 10, 6, 1, '#14121a');
    F(d, 0, 33, 61, 7, '#4a484e'); F(d, 0, 33, 61, 1, '#77747a'); for (let x = 0; x < 61; x += 7) F(d, x, 36, 4, 1, '#3a383e');
    F(d, 50, 3, 2, 31, '#14181c'); F(d, 50, 3, 1, 31, '#4a5459'); F(d, 42, 2, 9, 2, '#14181c'); F(d, 41, 4, 6, 2, '#22282c'); F(d, 42, 6, 4, 1, '#fff2c0', 1, '#ffe7a0'); st.light(44, 6, 46, [2.0, 1.6, 0.95], 0);
    const x = 32, C = ramp('#3d4058'); // le manteau, le col relevé
    for (let y = 16; y < 36; y++) { const w = y < 19 ? 5 : 6 + (y - 19) * 0.14; for (let a = -Math.round(w); a <= w; a++) { const e = a / w; F(d, x + a, y, 1, 1, e > 0.6 ? C[4] : e > 0.1 ? C[3] : e > -0.5 ? C[2] : C[1]); } } F(d, x, 21, 1, 14, '#2a2030'); F(d, x - 4, 36, 4, 2, '#0e0c10'); F(d, x + 2, 36, 4, 2, '#0e0c10'); F(d, x - 6, 26, 13, 1, '#2a2030');
    F(d, x - 2, 10, 6, 6, '#b88462'); F(d, x - 2, 10, 2, 5, '#2c2026'); F(d, x, 10, 4, 1, '#5a3c30'); F(d, x + 2, 11, 1, 1, '#14121a'); F(d, x + 4, 12, 1, 2, '#d8a880'); F(d, x + 1, 14, 3, 2, '#7a5444'); F(d, x - 4, 14, 3, 4, C[2]); F(d, x + 3, 16, 3, 2, C[4]); F(d, x - 6, 8, 14, 2, '#1c161e'); F(d, x - 6, 8, 14, 1, '#5a4a52'); F(d, x - 3, 3, 8, 5, '#2c222c'); F(d, x - 3, 3, 8, 1, '#6a5862'); F(d, x - 3, 6, 8, 1, '#8a2c2c');
    F(d, x + 4, 14, 3, 1, '#f2efe6'); F(d, x + 7, 14, 1, 1, '#ff9a4a', 1, '#ff7a2a'); for (const [a, b] of [[8, 13], [9, 11], [8, 9], [10, 7]]) F(d, x + a, b, 1, 1, '#c9c4cc', 0.8);
    F(d, x - 12, 23, 11, 8, '#2a1a0e'); F(d, x - 11, 24, 9, 6, '#b07a44'); F(d, x - 11, 24, 9, 1, '#e0ac74'); F(d, x - 7, 24, 1, 6, '#f2e6c8'); F(d, x - 11, 27, 9, 1, '#f2e6c8'); F(d, x - 4, 22, 3, 9, C[2]); F(d, x - 4, 30, 3, 2, '#a87a5c');
    st.light(26, 20, 22, [0.4, 0.33, 0.28], 1); return { HZ: 30, WL: 400, sun: NONE, moon: [57, 20, 0] };
  },
  ice(st, d) { // le port pris par les glaces : un cargo immobile, givré, dans la banquise
    st.env = env({ hour: 12.5, cover: 0.25, snow: 0.3, wind: 0.3, white: 0.35, wave: 0.2 });
    for (let x = 0; x < 61; x++) { const h = 7 + 4 * Math.sin(x * 0.11 + 1) + 2 * Math.sin(x * 0.31) + R(x) * 1.2; F(d, x, 24 - h, 1, h, '#8ba3b8', 0.72); F(d, x, 24 - h, 1, 2 + R(x * 3) * 3, '#eef4f8', 0.72); }
    F(d, 0, 23, 61, 17, '#c4dbe8');
    const s = shipOf('caboteur', { style: 'fine', laden: true, color: '#c2413a', logo: '', name: '', seed: 'givre', len: 46, wear: 0, dmg: 0 }); d.img(s.d, 7, 29 - s.h); for (let y = 29 - s.h; y < 30; y++) for (let x = 0; x < 61; x++) if (R(x * 5 + y * 3) > 0.93) { const p = d.g.getImageData(x, y, 1, 1).data; if (p[3] > 200 && y > 12) F(d, x, y, 1, 1, '#f4fafd'); }
    for (let y = 23; y < 29; y++) for (let x = 7; x < 56; x++) { const [r, g, b, a] = d.g.getImageData(x, y, 1, 1).data; if (a > 200 && r + g + b < 260) F(d, x, y, 1, 1, r + g + b < 90 ? '#8a1f1a' : '#c23a2e'); } F(d, 7 + s.stern + 1, 28, s.bow - s.stern - 1, 2, '#7a1c18'); // coque rouge de brise-glace
    for (let x = 0; x < 61; x++) { const t = 29 + Math.round(Math.sin(x * 0.35) * 0.8 + R(x) * 1.3); for (let y = t; y < 40; y++) F(d, x, y, 1, 1, y === t ? '#ffffff' : shade('#cfe4ef', -(y - t) * 0.022 + (R(x + y * 61) > 0.8 ? 0.2 : 0))); }
    for (let i = 0; i < 9; i++) { const x = R(i * 3) * 58, y = 30 + R(i * 7) * 4, w = 3 + R(i) * 5; for (let k = 0; k < 3; k++) F(d, x + k, y - k, w - k * 1.6, 1, k === 2 ? '#ffffff' : k ? '#cfe2ec' : '#8fb4c8'); } // crêtes de pression
    for (const [x0, y0, pts] of [[0, 34, [[9, 36], [20, 34], [31, 37], [44, 35], [61, 37]]], [20, 34, [[24, 40]]], [44, 35, [[48, 31], [56, 30]]]]) { let a = x0, b = y0; for (const [x, y] of pts) { L(d, a, b, x, y, '#3f86a8'); L(d, a, b + 1, x, y + 1, '#a9cfe0'); a = x; b = y; } }
    F(d, 11, 19, 3, 1, '#ffd98a', 1, '#ffc46a'); F(d, 15, 19, 2, 1, '#ffd98a', 1, '#ffc46a'); return { HZ: 23, WL: 400, sun: [53, 9, 4], moon: NONE };
  },
  strict(st, d) { // l'inspecteur de la case « Inspections », la torche sur la rouille
    st.env = env({ hour: 20.35, cover: 0.35, wave: 0.7 });
    rustyBow(d, 0, 1, 36, 33); ground(d, 61, 34, 40, '#7b8083'); F(d, 29, 7, 4, 2, '#14181c'); F(d, 30, 9, 2, 4, '#1f282e'); F(d, 28, 13, 6, 2, '#1f282e');
    who(d, 42, 38, { dir: -1, coat: '#d9c23a', hat: 'helmet', vest: true, legs: '#2b3a4c', near: [32, 20], far: [36, 27] }); F(d, 29, 20, 4, 3, '#14181c'); F(d, 28, 19, 2, 5, '#22282c'); F(d, 27, 20, 1, 3, '#fff6cf', 1, '#fff2c0');
    F(d, 30, 27, 7, 9, '#4a3018'); F(d, 31, 28, 5, 7, '#fbf6e6'); F(d, 32, 27, 3, 1, '#c9d2d6'); F(d, 32, 30, 3, 1, '#c2413a'); F(d, 32, 32, 3, 1, '#7a7466');
    for (let i = 0; i < 16; i++) { const q = i / 15, x = 34 + q * 28, y = 3 + q * 15 + Math.sin(q * Math.PI) * 1.2; F(d, x - 1, y - 1, 4, 4, '#14181c'); F(d, x, y, 2, 2, i % 2 ? '#dfe6e8' : '#7c898f'); }
    F(d, 50, 12, 7, 7, '#14181c'); F(d, 51, 13, 5, 6, '#dfe6e8'); F(d, 52, 14, 3, 5, '#34424c'); F(d, 48, 18, 11, 10, '#3a2a0a'); F(d, 49, 19, 9, 8, '#d3a234'); F(d, 49, 19, 9, 1, '#ffe9a0'); F(d, 49, 19, 1, 8, '#f3cf62'); F(d, 57, 20, 1, 7, '#8f6a22'); F(d, 53, 21, 2, 2, '#2a1c06'); F(d, 53, 23, 1, 2, '#2a1c06'); // la même chaîne, le même cadenas
    st.light(26, 21, 27, [1.6, 1.55, 1.35], 1); st.light(10, 8, 50, [0.4, 0.4, 0.4], 1); st.light(50, -6, 52, [1.3, 1.2, 1.0], 0); st.light(53, 22, 14, [0.4, 0.34, 0.2], 1); return { HZ: 28, WL: 30, sun: NONE, moon: NONE };
  },
  fragile(st, d) { // une crique claire, la mouette et son nid ; un pétrolier passe au large
    st.env = env({ hour: 9.6, cover: 0.18, wave: 0.9, wind: 0.3 });
    const s = shipOf('petrolier_mr', { style: 'fine', laden: true, color: '#3c6788', logo: '', name: '', seed: 'large', len: 25, wear: 0, dmg: 0 }); d.img(s.d, 35, 21 - s.h);
    for (let x = 0; x < 20; x++) { const h = ((20 - x) / 20) ** 0.7 * 12 + Math.sin(x * 0.5) + R(x) * 0.8; F(d, x, 21 - h, 1, h + 1, '#5f9a5c', 0.84); F(d, x, 21 - h, 1, 1, '#9ccf86', 0.84); if (x % 3 === 0) F(d, x, 21 - h + 3, 1, 3, '#47804c', 0.84); F(d, x, 20, 1, 2, '#ead49c', 0.84); }
    for (let y = 22; y < 40; y++) for (let x = 0; x < 61; x++) if (bay(x, y) < (y - 22) / 12) F(d, x, y, 1, 1, bay(x + 1, y + 2) > 0.5 ? '#56cbbf' : '#48b8b0');
    for (let y = 29; y < 40; y++) { const w = 15 + (y - 29) * 1.5; for (let a = -Math.round(w); a <= w; a++) { const e = a / w; F(d, 28 + a, y, 1, 1, y === 29 ? '#d8cdb4' : e < -0.4 ? '#a89a82' : e < 0.3 ? (R(a * 3 + y * 7) > 0.8 ? '#7d715d' : '#94876f') : '#6a5f4e'); } }
    for (let i = 0; i < 20; i++) F(d, 32 + i * 0.75, 29 - Math.sin(i / 19 * Math.PI) * 1.6 - R(i), 2, 2 + R(i * 3) * 2, i % 2 ? '#a07a44' : '#d0aa68'); for (const x of [36, 40, 43]) { F(d, x, 26, 3, 3, '#dfe8e0'); F(d, x, 26, 2, 1, '#ffffff'); F(d, x + 1, 28, 1, 1, '#8a9a8a'); } F(d, 33, 29, 16, 2, '#8a6636');
    for (let y = 0; y < 8; y++) { const a = 13 + y * 0.3, b = 29 - (y > 4 ? (y - 4) * 2 : 0); F(d, a, 17 + y, b - a, 1, y > 5 ? '#aebbc2' : y > 3 ? '#d5dde0' : '#eef2f2'); } F(d, 9, 18, 13, 3, '#8fa0ac'); F(d, 11, 21, 9, 1, '#7a8b98'); F(d, 7, 19, 4, 1, '#22282c'); F(d, 9, 18, 13, 1, '#b9c6ce'); // l'oiseau, tourné vers le nid
    F(d, 24, 9, 5, 9, '#eef2f2'); F(d, 23, 8, 7, 5, '#eef2f2'); F(d, 24, 7, 5, 1, '#ffffff'); F(d, 24, 12, 2, 6, '#c3ced4'); F(d, 23, 9, 1, 4, '#c3ced4'); F(d, 30, 10, 4, 2, '#f0b93a'); F(d, 33, 12, 1, 1, '#f0b93a'); F(d, 32, 11, 1, 1, '#c2413a'); F(d, 27, 9, 2, 2, '#f0d060'); F(d, 28, 9, 1, 1, '#14181c'); for (const x of [19, 23]) { F(d, x, 25, 1, 4, '#d8902c'); F(d, x, 29, 3, 1, '#d8902c'); }
    return { HZ: 20, WL: 21, sun: [52, 5, 4], moon: NONE };
  },
};

// ---------- Tailles de port : le même soir, la même eau, de plus en plus de quai ----------
function port(st, d, n) {
  const W = 61, q = 29, WL = 33; st.env = env({ hour: 19.3, cover: 0.22, wave: 0.55, wind: 0.2 }); for (const x of [10, 32, 54]) st.light(x, 24, 26, [0.3, 0.27, 0.26], 1);
  for (let x = 0; x < W; x++) { const h = 4 + 2.4 * Math.sin(x * 0.07 + n) + Math.sin(x * 0.23 + n * 2); F(d, x, 27 - h, 1, h + 2, '#4f5f78', 0.66); }
  if (n === 5) for (let i = 0; i < 11; i++) { const x = i * 6 - 2, h = 11 + R(i * 3 + 2) * 14; F(d, x, 27 - h, 5, h, '#39415e', 0.84); for (let y = 27 - h + 1; y < 26; y += 2) for (let a = 1; a < 4; a += 2) if (R(x * 5 + y * 3 + a) > 0.45) F(d, x + a, y, 1, 1, '#ffd98a', 0.84, '#d8a04a'); }
  const quay = (x0, x1, c = '#7d7f80') => { F(d, x0, q, x1 - x0, WL - q + 1, c); F(d, x0, q, x1 - x0, 1, '#c3c0b6'); for (let x = x0 + 3; x < x1; x += 6) F(d, x, q + 1, 1, 4, shade(c, -0.3)); };
  const lamp = (x, h = 9) => { F(d, x, q - h, 1, h, '#22282c'); F(d, x - 1, q - h, 3, 1, '#fff2c0', 1, '#ffe7a0'); st.light(x, q - h, 17, [1.1, 0.85, 0.5], 0); };
  if (n === 1) {
    for (let x = 0; x < 26; x++) { const h = 3 + (26 - x) * 0.16 + Math.sin(x * 0.5) * 0.5; F(d, x, WL - h, 1, h + 1, '#5a7a4a'); F(d, x, WL - h, 1, 1, '#8ab06a'); } shed(d, 5, 27, 12, 7, '#c9bfa6'); F(d, 14, 14, 2, 4, '#6a4a3a');
    F(d, 22, q, 22, 2, '#8a5f3a'); F(d, 22, q, 22, 1, '#c08a58'); for (const x of [25, 32, 39, 43]) F(d, x, q + 2, 1, 5, '#4a3018'); lamp(42, 7); man(d, 30, q, '#c96a3a', { h: 8, face: 1, arm: 3 }); L(d, 35, q - 5, 40, q - 8, '#c9b48a');
    F(d, 48, WL - 2, 11, 3, '#a5322c'); F(d, 47, WL - 3, 13, 1, '#f2efe6'); F(d, 50, WL - 7, 4, 4, '#f2efe6'); F(d, 51, WL - 6, 2, 1, '#ffd98a', 1, '#ffc46a'); F(d, 56, WL - 10, 1, 7, '#5c3b24');
  }
  if (n === 2) { quay(0, 44); shed(d, 2, q, 13, 9, '#9a5a42'); shed(d, 17, q, 12, 8, '#8a6a4a'); F(d, 34, 12, 2, 17, '#c9a02c'); F(d, 34, 12, 1, 17, '#f0cf62'); L(d, 35, 13, 47, 7, '#e0b43a'); L(d, 35, 14, 47, 8, '#8f6a22'); F(d, 30, 12, 6, 3, '#4a5459'); F(d, 47, 8, 1, 10, '#22282c'); F(d, 45, 18, 5, 4, '#a06a3a'); F(d, 45, 18, 5, 1, '#d8a468'); lamp(31, 8); F(d, 45, WL - 4, 15, 5, '#2c4a5a'); F(d, 44, WL - 5, 17, 1, '#f2efe6'); F(d, 56, WL - 10, 4, 5, '#f2efe6'); F(d, 57, WL - 9, 2, 1, '#ffd98a', 1, '#ffc46a'); }
  if (n === 3) { quay(0, 52); tank(d, 1, q, 8, 9); tank(d, 10, q, 8, 11); shed(d, 20, q, 12, 8, '#9a5a42'); gantry(d, 36, q, 23); stack(d, 46, q, 1, 2, 4); lamp(33, 9); F(d, 52, WL - 3, 9, 4, '#7d2b25'); F(d, 52, WL - 4, 9, 1, '#f2efe6'); }
  if (n === 4) { quay(0, 61); tank(d, 0, q, 8, 11); stack(d, 9, q, 2, 3, 5); stack(d, 35, q, 1, 4, 8); stack(d, 53, q, 2, 3, 2); gantry(d, 22, q, 25); gantry(d, 42, q, 25); lamp(19, 9); lamp(36, 11); }
  if (n === 5) { quay(0, 61); stack(d, 0, q, 2, 4, 5); stack(d, 19, q, 1, 4, 9); stack(d, 36, q, 2, 4, 3); stack(d, 54, q, 1, 4, 7); for (const x of [8, 25, 44]) gantry(d, x, q, 27); lamp(5, 13); lamp(22, 13); lamp(40, 13); lamp(57, 13); }
  mirror(st, WL); return { HZ: 28, WL: WL + 1, sun: [n === 1 ? 52 : n === 2 ? 22 : n === 5 ? 20 : 30, 21, 4], moon: NONE };
}

// ---------- Le quai des marchandises : le navire se pose au milieu, sur l'eau ; les touches couvrent le bas ----------
function goodsQuay(st, d) {
  const W = 165, H = 52, q = 28; st.env = env({ hour: 9.2, cover: 0.24, wave: 0.6, wind: 0.2 });
  for (let x = 0; x < W; x++) { const h = 2.5 + 1.6 * Math.sin(x * 0.05 + 2) + 0.8 * Math.sin(x * 0.17); F(d, x, 20 - h, 1, h + 1, '#7f9aa8', 0.64); }
  for (const x of [8, 22, 138, 152]) gantry(d, x, 20, 14, { al: 0.64, c: '#5f86a8', lamp: false });
  for (let y = q; y < H; y++) for (let x = 0; x < W; x++) { const k = (y - q) / (H - q); F(d, x, y, 1, 1, shade('#a19c8f', 0.06 - k * 0.3 + (R(x * 3 + y * 91) > 0.93 ? -0.08 : 0) + (bay(x, y) - 0.5) * 0.03)); }
  F(d, 0, q, W, 1, '#efe9da'); F(d, 0, q + 1, W, 1, '#c9c3b3'); F(d, 0, q + 2, W, 1, '#6a665c'); for (let x = 10; x < W; x += 24) F(d, x, q + 3, 1, H, '#7d796e'); F(d, 0, 46, W, 1, '#857f72');
  for (const x of [14, 62, 102, 150]) { F(d, x, q - 3, 5, 2, '#2b363c'); F(d, x, q - 3, 5, 1, '#8b979d'); F(d, x + 1, q - 1, 3, 2, '#3a464c'); }
  gull(d, 50, 8); gull(d, 57, 6); gull(d, 120, 9); mirror(st, 21); return { HZ: 20, WL: 21, sun: [146, 7, 4], moon: NONE };
}

export const SCENES = {
  ...Object.fromEntries(Object.keys(YARD).map((k) => [`yard-${k}`, (st, d) => YARD[k](st, d)])),
  ...Object.fromEntries(Object.keys(STATUS).map((k) => [`status-${k}`, (st, d) => STATUS[k](st, d)])),
  ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`size-${n}`, (st, d) => port(st, d, n)])),
  quay: goodsQuay,
};
