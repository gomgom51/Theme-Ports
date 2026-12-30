// Ce que l'on voit par la fenêtre du bureau, un paysage par niveau (choix du propriétaire, 2026-12-24 : « Repainted in
// depth »), peint avec le moteur des images vivantes (livingstage.js) : le quai sous la pluie, le port de pêche au matin, la
// passe au couchant, la ville en plein jour, au-dessus des nuages. L'heure ne bouge jamais : un moment par niveau, la nuit
// pour une compagnie sur la liste noire.
// officeView(niveau, nuit) rend { x, y, w, h, frame(stage, t) } : x, y : le coin de la vue dans la pièce (pixels du dessin,
// 784 × 252). Dans le panneau elle bouge (living.js) ; ailleurs le jeu montre sa photo (web/img/office/vue-*.webp, faite par
// tools/office-rooms/build.mjs).
import { mix, toInt } from './pixelship.js';
import { Duo, F, L, puffs, R, shade, shipOf, nightAt } from './livingstage.js';
import { bay, rnd } from './pixmath.js';

const NIGHT = 23;
const WARM = ['#ffd890', '#ffc46a'];
const FOAM = '#eef4f2';

class View {
  constructor(x, y, w, h, hz, hour, env = {}) {
    Object.assign(this, { x, y, w, h, hz, hour, n: nightAt(hour) });
    this.env = { hour, cover: 0.2, rain: 0, snow: 0, fog: 0.015, wind: 0.3, aurora: 0, white: 0, wave: 0.6, swell: 0, band: 3, flash: 0, gloom: 0, glow: this.n, beam: 0, bx: 0, by: 0, ...env };
    this.lamp = (st, x, y, r, c, k = 1) => { if (this.n > 0.05) st.light(x, y, r, c.map((v) => v * this.n), k); };
  }
  layer() { return new Duo(this.w, this.h); }
  frame(st, t) {
    st.t = t; st.cam = 0;
    Object.assign(st.env, this.env);
    st.begin();
    this.paint(st, st.scene, st.refl, t);
    st.end({ HZ: this.hz, WL: this.wl ?? this.hz, sun: this.n < 0.5 && this.sun ? this.sun : [0, 0, 0], moon: this.n >= 0.5 && this.moon ? this.moon : [0, 0, 0], sunK: this.sunK ?? null });
  }
  // Un navire du jeu au loin, posé sur l'eau à la ligne wl, avec son reflet et ses feux.
  boat(st, type, len, x, wl, al, { color = '#5c6470', logo = '', name = '', seed = type, wear = 0.2, bob = 0 } = {}) {
    const s = shipOf(type, { style: 'fine', len, laden: true, color, logo, name, seed, wear, dmg: 0 });
    st.scene.g.globalAlpha = st.refl.g.globalAlpha = al;
    st.scene.img(s.d, x, wl + 1 - s.h + bob);
    st.refl.img(s.d, x, wl + 1 - s.h, { flip: wl + 0.5 });
    st.scene.g.globalAlpha = st.refl.g.globalAlpha = 1;
    return s;
  }
  gulls(d, t, n, y, dy) {
    if (this.n > 0.5) return;
    for (let i = 0; i < n; i++) {
      const x = ((t * (5 + (i % 3) * 2) + i * 113) % (this.w + 50)) - 25, gy = y + rnd(i) * dy + Math.sin(t * 0.8 + i * 2) * 4, f = Math.sin(t * 7 + i * 1.7) > 0 ? 1 : 0;
      F(d, x, gy, 2, 1, '#f4f4ee'); F(d, x - 2, gy - f, 2, 1, '#eceee9'); F(d, x + 2, gy - f, 2, 1, '#d8dcd8');
    }
  }
}

// ---------- Niveau 1 : le quai sous la pluie ----------
// Un cargo à quai juste devant la fenêtre, la jambe de la grue, le sol mouillé qui reflète tout, un camion qui passe.
const BOXES = ['#b8452c', '#c98a2a', '#2f6fa8', '#3f8a55', '#8a8f96', '#a8352c', '#d8d4c8'];
class Quay extends View {
  constructor(hour) {
    super(293, 52, 222, 92, 52, hour, { cover: 0.94, rain: 0.9, fog: 0.1, wind: 0.5, wave: 0.35 });
    this.wl = 53; this.ship = this.paintShip(); this.ground = this.paintGround(); this.crane = this.paintCrane();
  }
  paintShip() {
    const { w } = this, d = this.layer(), al = 0.86, y0 = 34;
    // les conteneurs sur le pont, par piles de hauteurs inégales
    for (let c = 0; c < 9; c++) for (let r = 0; r < 2 + Math.floor(R(c * 7 + 2) * 3); r++) {
      const x = 74 + c * 17, y = y0 - 7 - r * 7, k = BOXES[Math.floor(R(c * 5 + r * 11 + 3) * 7)];
      F(d, x, y, 16, 7, k, al); F(d, x, y, 16, 1, shade(k, 0.25), al); F(d, x + 15, y, 1, 7, shade(k, -0.35), al); F(d, x, y + 6, 16, 1, shade(k, -0.35), al);
      for (let a = 2; a < 14; a += 2) F(d, x + a, y + 1, 1, 5, shade(k, -0.16), al);
      if (R(c + r * 9) > 0.55) F(d, x + 4, y + 3, 7, 1, shade(k, 0.5), al);
    }
    // le château blanc, ses ponts, la passerelle, la cheminée aux bandes de l'armateur
    F(d, 30, -2, 14, 6, '#c4502c', al); F(d, 30, 0, 14, 2, '#f0e8d8', al);
    for (let i = 0; i < 6; i++) {
      const y = 4 + i * 5, x = 22 - (i > 2 ? 2 : 0), W = 40 + (i > 2 ? 6 : 0);
      F(d, x, y, W, 5, '#e6e4dc', al); F(d, x, y, W, 1, '#f8f6f0', al); F(d, x, y + 4, W, 1, '#a4a6a4', al); F(d, x + W - 2, y, 2, 5, '#b8b8b4', al);
      for (let a = 3; a < W - 4; a += 4) F(d, x + a, y + 2, 2, 2, '#3a4854', al, R(a * 3 + i * 17) > 0.35 ? WARM[(a + i) % 2] : null);
    }
    F(d, 18, 2, 52, 5, '#eceae2', al); F(d, 18, 2, 52, 1, '#ffffff', al); for (let a = 0; a < 48; a += 4) F(d, 20 + a, 3, 3, 2, '#2c3a46', al, '#ffe0a0');
    F(d, 52, -4, 1, 6, '#8a8f94', al); F(d, 49, -3, 7, 1, '#8a8f94', al);
    // la coque noire, son liston blanc, les coulures de rouille, la ligne rouge
    for (let y = y0; y < 54; y++) for (let x = 0; x < w; x++) { const n = R(x * 7 + y * 131); F(d, x, y, 1, 1, y === y0 ? '#d8d8d0' : y > 50 ? (n > 0.8 ? '#8a2f28' : '#a83a30') : n > 0.93 ? '#3e4650' : x % 26 === 0 ? '#262c34' : '#303842', al); }
    for (let i = 0; i < 12; i++) { const x = 6 + i * 18, l = 3 + Math.floor(R(i * 3) * 9); F(d, x, y0 + 4, 1, l, '#7a4a34', al); }
    for (let x = 0; x < w; x += 6) { F(d, x, y0 - 3, 1, 3, '#c8ccc8', al); } F(d, 0, y0 - 3, w, 1, '#c8ccc8', al);
    return d;
  }
  paintGround() { // le béton ; les flaques restent vides : le moteur y met le reflet du navire
    const { w, h } = this, d = this.layer(), top = 54;
    const puddle = (x, y) => { const k = (y - top) / (h - top); return Math.sin(x * (0.075 - k * 0.03) + y * 0.35) + Math.sin(x * 0.031 - y * 0.21 + 2) + Math.sin(x * 0.013 + y * 0.9) * 0.5 > 0.95; };
    for (let y = top; y < h; y++) for (let x = 0; x < w; x++) {
      if (y > top + 2 && puddle(x, y)) continue;
      const n = R(x * 13 + y * 97), edge = y < top + 3;
      F(d, x, y, 1, 1, edge ? (y === top ? '#a8a49a' : '#6a6862') : n > 0.85 ? '#7c7a76' : n < 0.18 ? '#5a5a5a' : '#6a6a68', edge ? 0.9 : 0.92 + ((y - top) / (h - top)) * 0.08);
    }
    for (let x = 0; x < w; x++) if (x % 23 > 2) F(d, x, 63, 1, 2, R(x * 3) > 0.15 ? '#d8ac34' : '#8a7848', 0.94); // la ligne jaune
    for (const y of [72, 81]) for (let x = 0; x < w; x++) { F(d, x, y, 1, 1, '#a8aeb4', 0.96); F(d, x, y + 1, 1, 1, '#34363a', 0.96); } // les rails de la grue
    for (const x of [58, 140, 206]) { F(d, x, 51, 5, 5, '#22262e', 0.9); F(d, x - 1, 50, 7, 2, '#3a404a', 0.9); L(d, x + 2, 51, x + 16, 36, '#c8b890', 0.88); } // bollards et amarres
    for (const x of [112, 196]) { F(d, x, 12, 2, 45, '#3c434c', 0.92); F(d, x, 12, 1, 45, '#5c6670', 0.92); F(d, x - 7, 11, 16, 2, '#3c434c', 0.92); for (const a of [-8, 5]) { F(d, x + a, 12, 5, 2, '#565f69', 0.92); F(d, x + a, 14, 5, 1, '#e8ecec', 0.92, '#fff0c0'); } F(d, x - 1, 54, 4, 3, '#2a2f36', 0.92); } // les lampadaires
    return d;
  }
  paintCrane() {
    const { h } = this, d = this.layer(), c = '#d8622c';
    F(d, 4, -2, 9, 82, c); F(d, 4, -2, 2, 82, shade(c, 0.28)); F(d, 11, -2, 2, 82, shade(c, -0.3));
    for (let y = 6; y < 78; y += 9) { F(d, 6, y, 5, 1, shade(c, -0.25)); F(d, 8, y + 4, 1, 1, shade(c, -0.4)); }
    for (let i = 0; i < 26; i++) { F(d, 13 + i * 0.5, 26 - i, 2, 1, c); F(d, 13 + i * 0.5, 27 - i, 2, 1, shade(c, -0.3)); }
    F(d, 0, 78, 18, 7, '#3c4048'); F(d, 0, 78, 18, 1, '#6a7078'); for (const x of [2, 11]) { F(d, x, 83, 5, 4, '#1c1f24'); F(d, x + 1, 84, 2, 1, '#5a5e66'); }
    F(d, 5, 14, 3, 3, '#f4f0d8', 1, '#fff2c0'); // le projecteur
    this.h0 = h;
    return d;
  }
  truck(d, r, x, y) { // porte-conteneur vu de côté
    const f = (a, b, W, H, c, e = null) => F(d, x + a, y + b, W, H, c, 0.97, e);
    f(0, -14, 40, 12, '#2f6fa8'); f(0, -14, 40, 1, '#7ab0dc'); f(0, -3, 40, 1, '#1c4468'); for (let a = 2; a < 39; a += 3) f(a, -13, 1, 10, '#27608f'); f(12, -10, 16, 3, '#dfe8ee');
    f(0, -2, 52, 2, '#2a2d33'); f(42, -13, 11, 11, '#e8e4da'); f(42, -13, 11, 1, '#ffffff'); f(47, -11, 6, 4, '#34424e', '#6a5a38'); f(52, -4, 2, 2, '#fff4c8', '#fff2c0'); f(-1, -4, 1, 2, '#d8362c', '#ff4a38');
    for (const a of [3, 9, 32, 45]) { f(a, -2, 5, 4, '#16181c'); f(a + 1, -1, 2, 1, '#8a8f96'); }
    F(r, x, y + 2, 53, 12, '#2f5878', 0.97);
  }
  paint(st, d, r, t) {
    const { h } = this;
    d.img(this.ship, 0, 0); r.img(this.ship, 0, 0, { flip: 54 });
    if (t % 1) puffs(d, 37, -2, t, { n: 7, dx: 26, dy: -9, r1: 3, seed: 2, from: '#5a5d62', to: '#8f9499' });
    d.img(this.ground, 0, 0);
    r.img(this.crane, 0, 0, { flip: 82 });
    const u = (t * 26 + 150) % 900; // toutes les 35 s environ
    if (u < 330) { const x = u - 60; this.truck(d, r, x, 80 + (Math.floor(t * 9) % 2 ? 0 : -1) * (u % 60 < 4 ? 1 : 0)); if (this.n > 0.05) st.light(x + 62, 80, 26, [1 * this.n, 0.9 * this.n, 0.6 * this.n], 1); }
    d.img(this.crane, 0, 0);
    // la pluie qui éclate sur le béton
    for (let i = 0; i < 46; i++) { const k = Math.floor(t * 7 + i * 0.37), x = rnd(i * 31 + k * 7) * this.w, y = 57 + rnd(i * 17 + k * 3) * (h - 58), q = (t * 7 + i * 0.37) % 1; F(d, x, y, q < 0.5 ? 1 : 3, 1, '#c4ccd2', 0.98); if (q < 0.5) F(d, x, y - 1, 1, 1, '#9aa4ac', 0.98); }
    this.lamp(st, 9, 16, 58, [1.1, 0.95, 0.66], 0); for (const x of [113, 197]) this.lamp(st, x, 15, 66, [1.25, 1.02, 0.66], 0);
    this.lamp(st, 44, 5, 24, [0.4, 0.32, 0.18]);
  }
}

// ---------- Niveau 2 : le port de pêche au petit matin ----------
const FACADES = ['#e8a45c', '#f0c88a', '#c8694a', '#e9dcc0', '#d88a74', '#8fb0b8', '#f3e6c8', '#c98f4e'];
const TILES = ['#b4553a', '#a2482f', '#c06a45', '#93503c'];
class FishingPort extends View {
  constructor(hour) {
    super(297, 56, 212, 94, 52, hour, { cover: 0.24, wave: 0.55, wind: 0.25, fog: 0.05 });
    this.sun = [73, 21, 8]; this.moon = [62, 13, 6];
    this.town = this.paintTown(); this.near = this.paintNear();
    this.fleet = [this.trawler('#2f6fa8', '#f0ece0', 34, 3), this.trawler('#c4362c', '#f4efe3', 40, 8), this.trawler('#3f8a6a', '#f0e4c4', 30, 5)];
  }
  paintTown() {
    const { w, hz } = this, d = this.layer(), al = 0.8;
    for (let x = 0; x < w; x++) { const t = Math.round(9 + Math.sin(x * 0.035 + 1) * 5 + Math.sin(x * 0.09) * 2); for (let y = 0; y < t; y++) F(d, x, hz - 14 - y, 1, 1, y === t - 1 ? '#a7ab7c' : R(x * 5 + y * 71) > 0.8 ? '#7f8d64' : '#8c986c', 0.66); }
    // le clocher et son horloge
    const cx = 139; F(d, cx, hz - 45, 9, 45, '#ded8c8', al); F(d, cx, hz - 45, 2, 45, '#f6f2e6', al); F(d, cx + 7, hz - 45, 2, 45, '#a8a498', al); F(d, cx - 1, hz - 34, 11, 1, '#b8b2a4', al); F(d, cx - 1, hz - 46, 11, 1, '#fffaf0', al);
    for (let j = 0; j < 9; j++) { const q = Math.round((9 - j) / 2); F(d, cx + 4 - q, hz - 47 - j, q * 2 + 1, 1, j % 3 ? '#5b6b7c' : '#7c8c9c', al); } F(d, cx + 4, hz - 59, 1, 4, '#3a3f45', al);
    F(d, cx + 3, hz - 31, 4, 4, '#fdf8e8', al, '#fff0c0'); F(d, cx + 4, hz - 30, 1, 2, '#2a2d33', al); F(d, cx + 3, hz - 42, 3, 5, '#4c4a46', al, '#8a6a30');
    // les maisons, serrées, chacune sa couleur
    for (let k = 0, x = -3; x < w; k++) {
      const W = 11 + Math.floor(R(k * 3 + 1) * 8), H = 17 + Math.floor(R(k * 5 + 2) * 12), c = FACADES[Math.floor(R(k * 7 + 4) * 8)], T = TILES[Math.floor(R(k * 11) * 4)], y = hz - 3 - H;
      F(d, x, y, W, H, c, al); F(d, x, y, 1, H, shade(c, 0.22), al); F(d, x + W - 1, y, 1, H, shade(c, -0.24), al);
      F(d, x - 1, y - 1, W + 2, 1, shade(T, -0.2), al); F(d, x, y - 2, W, 1, T, al); F(d, x + 1, y - 3, W - 2, 1, shade(T, 0.16), al); if (R(k * 13) > 0.5) { F(d, x + 3, y - 7, 2, 5, '#a86a50', al); F(d, x + 3, y - 7, 2, 1, '#6a4638', al); }
      for (let j = 3; j < H - 6; j += 6) for (let a = 2; a < W - 3; a += 4) { const l = R(k * 31 + j * 5 + a) > 0.4 ? WARM[(a >> 2) % 2] : null; F(d, x + a, y + j, 2, 3, '#4a5862', al, l); F(d, x + a - 1, y + j, 1, 3, shade(c, -0.3), al); }
      const s = ['#c4362c', '#2f6fa8', '#3f8a55', '#e0a63a'][k % 4]; F(d, x + 1, hz - 8, W - 2, 2, s, al); for (let a = 1; a < W - 2; a += 2) F(d, x + a, hz - 8, 1, 2, '#f4efe3', al); F(d, x + 2, hz - 6, W - 4, 3, '#34302e', al, R(k * 17) > 0.4 ? '#ffcf80' : null);
      x += W;
    }
    for (let x = 0; x < w; x++) { F(d, x, hz - 3, 1, 1, '#e0d6c2', al); F(d, x, hz - 2, 1, 4, R(x * 3) > 0.7 ? '#8a8174' : '#9c9284', al); } // le quai d'en face
    for (let i = 0; i < 9; i++) { const x = 8 + i * 25; F(d, x, hz - 10, 1, 7, '#3a3f45', al); F(d, x - 1, hz - 11, 3, 2, '#e8dcb0', al, '#ffe6a8'); }
    return d;
  }
  paintNear() { // notre quai : le parapet de pierre, un filet qui sèche, des casiers
    const { w, h } = this, d = this.layer(), y0 = h - 10;
    for (let y = y0; y < h; y++) for (let x = 0; x < w; x++) { const n = R(Math.floor((x + (Math.floor((y - y0) / 3) % 2) * 4) / 9) * 37 + Math.floor((y - y0) / 3) * 11); F(d, x, y, 1, 1, y === y0 ? '#e6dcc6' : (y - y0) % 3 === 0 ? '#7a7264' : shade('#a89e8c', (n - 0.5) * 0.4)); }
    for (const x of [18, 170]) { F(d, x, y0 - 5, 6, 5, '#2a2f36'); F(d, x - 1, y0 - 6, 8, 2, '#4a515a'); }
    return d;
  }
  // Un petit chalutier vu de côté : coque, pavois, cabine, mât et portique. rig : hauteur du mât.
  trawler(c, white, len, rig) {
    const h = 26 + rig, d = new Duo(len + 4, h), b = h - 1, f = (x, y, W, H, k, e = null) => F(d, x, y, W, H, k, 1, e);
    for (let x = 0; x < len; x++) { const u = x / len, top = Math.round(7 + (u > 0.6 ? ((u - 0.6) / 0.4) ** 2 * 5 : u < 0.15 ? (0.15 - u) * 8 : 0)), bot = u > 0.86 ? Math.round((u - 0.86) * len * 0.9) : u < 0.05 ? 2 : 0; for (let y = bot; y < top; y++) f(x + 1, b - y, 1, 1, y === top - 1 ? white : y < 2 ? '#8a2f28' : y === top - 3 ? shade(c, 0.3) : u < 0.1 ? shade(c, -0.2) : c); }
    const cx = Math.round(len * 0.56), cy = b - 8; f(cx, cy - 9, 10, 10, white); f(cx, cy - 9, 10, 1, '#ffffff'); f(cx + 9, cy - 8, 1, 9, shade(white, -0.25)); f(cx - 1, cy - 10, 12, 1, c); f(cx + 5, cy - 7, 4, 3, '#34424e', '#ffdc90'); f(cx + 1, cy - 7, 3, 3, '#34424e', '#ffdc90'); f(cx + 2, cy - 3, 2, 4, '#6a4a34');
    const mx = Math.round(len * 0.34); f(mx, cy - 12 - rig, 1, 13 + rig, '#5a4436'); L(d, mx, cy - 11 - rig, cx + 8, cy - 10, '#4a4a4c'); L(d, mx, cy - 11 - rig, 2, cy + 1, '#4a4a4c'); L(d, mx, cy - 4, mx - 9, cy - 9, '#7a5a40'); f(mx - 1, cy - 13 - rig, 3, 1, '#c4362c');
    f(4, cy - 1, 7, 3, '#e08a3a'); f(4, cy - 1, 7, 1, '#f4b06a'); for (let i = 0; i < 4; i++) f(12 + i * 2, cy, 1, 1, '#f4efe3');
    return { d, w: len + 4, h, lamp: [cx + 6, cy - 6], top: [mx, cy - 13 - rig] };
  }
  paint(st, d, r, t) {
    const { w, hz } = this;
    d.img(this.town, 0, 0); r.img(this.town, 0, 0, { flip: hz + 1 });
    const put = (b, x, wl, k) => { const y = wl + 1 - b.h + Math.round(Math.sin(t * 0.9 + k * 2) * 0.7); d.img(b.d, x, y); r.img(b.d, x, wl + 1 - b.h, { flip: wl + 0.5 }); this.lamp(st, x + b.lamp[0], y + b.lamp[1], 18, [0.8, 0.6, 0.32]); this.lamp(st, x + b.top[0], y + b.top[1], 10, [0.7, 0.2, 0.15]); };
    const [a, b, c] = this.fleet, x = ((t * 2.2 + 96) % (w + 120)) - 60; // le chalutier rouge part en pêche
    put(a, 14, hz + 8, 0); put(c, 166, hz + 7, 2); put(b, Math.round(x), hz + 20, 1);
    for (let i = 0; i < 18; i++) if (rnd(i * 3 + Math.floor(t * 5)) > i / 18) F(d, x - i * 2, hz + 20 + Math.round(rnd(i + Math.floor(t * 4)) * 1.4), 2, 1, FOAM);
    F(d, x + 36, hz + 20, 4, 1, FOAM);
    d.img(this.near, 0, 0);
    this.gulls(d, t, 6, 8, 26);
    for (let i = 0; i < 5; i++) this.lamp(st, 33 + i * 50, hz - 10, 16, [0.7, 0.52, 0.26], 0);
  }
}

// ---------- Niveau 3 : la passe au couchant ----------
// Le phare au bout de sa jetée, deux navires au mouillage, un des vôtres qui sort, le cap et son village.
class HarbourMouth extends View {
  constructor(hour) {
    super(225, 47, 334, 82, 34, hour, { cover: 0.3, wind: 0.35, wave: 0.75, fog: 0.02 });
    this.sun = [178, 31, 9]; this.moon = [206, 13, 6];
    this.shore = this.paintCape(); this.pier = this.paintPier();
    Object.assign(this.env, { beam: this.n * 0.9, bx: this.lampAt[0], by: this.lampAt[1] });
  }
  paintCape() { // trois plans de colline, des arbres, le village qui grimpe, une petite église
    const { w, hz } = this, d = this.layer(), x0 = Math.round(w * 0.56), al = 0.8, hills = ['#8a8f63', '#74804f', '#5f6f45'];
    for (let x = 0; x < w; x++) { const f = Math.round(2 + Math.sin(x * 0.05) * 1.2 + Math.sin(x * 0.017 + 2)); F(d, x, hz - f, 1, f + 1, '#7f8d86', 0.62); }
    const top = (x, k) => { const u = (x - x0 - k * 14) / (w - x0); return u <= 0 ? 0 : Math.round(Math.min(1, u * 1.75) ** 0.8 * (hz * 0.62 - k * hz * 0.15) + Math.sin(x * 0.11 + k * 2) * 1.6 + Math.sin(x * 0.29 + k) * 0.8); };
    for (let k = 0; k < 3; k++) for (let x = x0; x < w; x++) {
      const t = top(x, k); if (t < 1) continue;
      for (let y = 0; y < t; y++) { const n = R(x * 7 + y * 131 + k * 17), c = hills[k]; F(d, x, hz - y, 1, 1, y >= t - 1 ? shade(c, 0.22) : n > 0.86 ? shade(c, 0.14) : n < 0.2 ? shade(c, -0.18) : c, al + k * 0.03); }
      if (R(x * 31 + k) > 0.72 && t > 4) { F(d, x, hz - t - 1, 2, 2, '#46583a', al); F(d, x, hz - t - 2, 1, 1, '#5b7048', al); }
    }
    for (let x = x0 + 4; x < w; x++) if (top(x, 0) > 1) F(d, x, hz - 1 - (R(x) > 0.6 ? 1 : 0), 1, 2, R(x * 5) > 0.5 ? '#8d8371' : '#6d6557', 0.86);
    const walls = ['#f3ead6', '#e8d3b0', '#f6f1e6', '#e3b894', '#dfe3de'], roofs = ['#b4553a', '#a2482f', '#c06a45', '#7c5a4c'];
    for (let r = 2; r >= 0; r--) for (let i = 0; i < 20; i++) {
      const x = Math.round(x0 + 26 + r * 11 + i * 7 + R(i * 3 + r * 40) * 3), t = top(x, 1);
      if (x > w - 3 || t < 5 + r * 4 || R(i * 13 + r * 5) < 0.18) continue;
      const y = hz - 3 - r * Math.min(6, t * 0.24) - Math.round(R(i + r * 9) * 2), c = walls[Math.floor(R(i * 7 + r) * 5)], hw = 4 + (R(i * 5 + r) > 0.6 ? 2 : 0), T = roofs[Math.floor(R(i + r * 3) * 4)];
      F(d, x, y - 3, hw, 4, c, 0.88); F(d, x + hw - 1, y - 3, 1, 4, shade(c, -0.22), 0.88);
      F(d, x - 1, y - 4, hw + 2, 1, T, 0.88); F(d, x, y - 5, hw, 1, shade(T, 0.15), 0.88);
      F(d, x + 1, y - 2, 1, 1, '#4c5a62', 0.88, R(i * 11 + r) > 0.3 ? '#ffd07a' : null); if (hw > 4) F(d, x + 3, y - 2, 1, 1, '#4c5a62', 0.88, R(i * 17 + r) > 0.4 ? '#ffbe62' : null);
    }
    const cx = Math.round(w * 0.86), cy = hz - top(cx, 0) + 1;
    F(d, cx, cy - 4, 8, 5, '#f3ead6', 0.88); F(d, cx - 1, cy - 5, 10, 1, '#a2482f', 0.88); F(d, cx - 3, cy - 9, 4, 10, '#f6f1e6', 0.88); F(d, cx, cy - 9, 1, 10, '#d5c9b0', 0.88);
    F(d, cx - 3, cy - 10, 4, 1, '#7c5a4c', 0.88); F(d, cx - 2, cy - 12, 2, 2, '#7c5a4c', 0.88); F(d, cx - 2, cy - 7, 1, 2, '#4c5a62', 0.88, '#ffd07a');
    return d;
  }
  paintPier() { // la jetée part du coin gauche jusqu'au phare, pierre par pierre
    const { w, h, hz } = this, d = this.layer(), x1 = Math.round(w * 0.155), y1 = hz + 6, y0 = hz + Math.round((h - hz) * 0.78);
    this.edge = (x) => { const q = Math.min(1, x / x1); return [Math.round(y0 + (y1 - y0) * q ** 0.9), Math.round(11 - 7 * q)]; };
    for (let x = 0; x <= x1; x++) {
      const [y, th] = this.edge(x);
      for (let j = 0; j < th; j++) { const n = R(Math.floor((x + (Math.floor(j / 2) % 2) * 2) / 4) * 37 + Math.floor(j / 2) * 11); F(d, x, y + j, 1, 1, j === 0 ? '#d8cfbd' : j === th - 1 ? '#4d4a45' : shade('#948b7d', (n - 0.5) * 0.5)); }
      if (x % 9 === 4 && x < x1 * 0.93) F(d, x, y - 2, 1, 2, '#3a3f45');
    }
    const lx = x1 - 3, ly = y1; this.lampAt = [lx + 0.5, ly - 27]; this.pierEnd = x1;
    F(d, lx - 6, ly - 1, 13, 5, '#a39a8b'); F(d, lx - 6, ly - 1, 13, 1, '#ddd4c2'); F(d, lx - 6, ly + 3, 13, 1, '#56524b');
    for (let j = 0; j < 24; j++) { const ww = 8 - Math.floor(j / 8), c = Math.floor(j / 5) % 2 ? '#c4362c' : '#f4efe3', a = lx - Math.floor(ww / 2) + 1; F(d, a, ly - 1 - j, ww, 1, c); F(d, a, ly - 1 - j, 1, 1, shade(c, 0.2)); F(d, a + ww - 2, ly - 1 - j, 2, 1, shade(c, -0.24)); }
    for (const j of [7, 17]) F(d, lx, ly - 2 - j, 1, 2, '#3c4a55', 1, '#ffd07a');
    F(d, lx - 1, ly - 4, 2, 3, '#3a2f2a');
    F(d, lx - 4, ly - 25, 10, 1, '#2a2d33'); F(d, lx - 4, ly - 27, 1, 2, '#2a2d33'); F(d, lx + 5, ly - 27, 1, 2, '#2a2d33');
    F(d, lx - 1, ly - 29, 4, 4, '#ffeebb', 1, '#fff2b8'); F(d, lx - 2, ly - 29, 1, 4, '#2a2d33'); F(d, lx + 3, ly - 29, 1, 4, '#2a2d33');
    F(d, lx - 2, ly - 30, 6, 1, '#a8302a'); F(d, lx - 1, ly - 31, 4, 1, '#c4362c'); F(d, lx, ly - 33, 2, 2, '#a8302a');
    return d;
  }
  paint(st, d, r, t) {
    const { w, h, hz } = this, lit = [0.7, 0.55, 0.3];
    d.img(this.shore, 0, 0); r.img(this.shore, 0, 0, { flip: hz + 0.5 });
    for (const [type, len, x, al] of [['petrolier_aframax', 38, 75, 0.72], ['vraquier_supramax', 30, 144, 0.74]]) { const s = this.boat(st, type, len, x, hz + 1, al); this.lamp(st, x + s.top[0], hz - s.h + 4, 9, lit); }
    // un des vôtres prend la mer, toutes les quatre minutes environ
    const o = this.own || {}, s = shipOf('handysize', { style: 'fine', len: 74, laden: true, color: o.color || '#46586a', logo: o.logo || '', name: '', seed: 'a', wear: 0.1, dmg: 0 });
    const wl = hz + Math.round((h - hz) * 0.3), x = Math.round(((t * 1.5 + w * 0.2 + s.w) % (w + s.w * 2 + 40)) - s.w), y = wl + 1 - s.h + Math.round(Math.sin(t * 0.8) * 0.6);
    d.img(s.d, x, y); r.img(s.d, x, wl + 1 - s.h, { flip: wl + 0.5 });
    if (s.fun) puffs(d, x + s.fun[0], y + s.fun[1], t, { n: 9, dx: -26, dy: -9, r1: 3, seed: 3 });
    for (let i = 0; i < 34; i++) if (rnd(i * 3 + Math.floor(t * 5)) > i / 34) F(d, x + s.stern - 2 - i * 2, wl + Math.round(rnd(i + Math.floor(t * 4)) * (1 + i * 0.05)), 2, 1, FOAM);
    F(d, x + s.bow - 3, wl, 5, 1, '#f4f9f8');
    this.lamp(st, x + s.top[0], y + s.top[1] + 2, 20, [0.6, 0.5, 0.3]); this.lamp(st, x + s.bow - 5, y + s.h * 0.4, 10, [0.5, 0.5, 0.45]);
    for (let q = 1; q <= this.pierEnd + 4; q += 2) { const [a, b] = this.edge(q); if (rnd(q + Math.floor(t * 1.6 + q * 0.3) * 13) > 0.45) F(d, q, a + b, 2, 1, FOAM); }
    d.img(this.pier, 0, 0); r.img(this.pier, 0, 0, { flip: hz + 9.5 });
    this.gulls(d, t, 5, 7, 17);
    this.lamp(st, ...this.lampAt, 20, [1.2, 1.05, 0.7]); for (let i = 0; i < 6; i++) this.lamp(st, w * (0.68 + i * 0.055), hz - 5, 12, [0.45, 0.3, 0.13]);
  }
}

// ---------- Niveau 4 : la ville en plein jour ----------
// À mi-hauteur d'une tour, les gratte-ciel autour, la mer derrière eux, un cap vert à droite.
const GLASS = ['#5f92bc', '#4f9098', '#6fa3c8', '#56809f'], STONE = ['#c9b797', '#d8dce0', '#bfae98', '#cfc4b4'], DARK = ['#4a5568', '#3f4a5c'];
class City extends View {
  constructor(hour) {
    super(0, 26, 784, 180, 70, hour);
    this.sun = [250, -28, 9]; this.moon = [430, 30, 8]; this.beacons = [];
    this.coast = this.paintCoast(); this.town = this.paintTown();
  }
  paintCoast() {
    const { w, hz } = this, d = this.layer(), x0 = Math.round(w * 0.6);
    for (let x = 0; x < w; x++) { const far = Math.round(2 + Math.sin(x * 0.03) * 1.5 + Math.sin(x * 0.011 + 1)); if (far > 0) F(d, x, hz - far, 1, far + 1, '#8aa3a8', 0.6); }
    for (let k = 0; k < 2; k++) for (let x = x0 + k * 40; x < w; x++) {
      const u = (x - x0 - k * 40) / (w - x0), t = Math.round(Math.min(1, u * 2.4) ** 0.8 * (17 - k * 6) + Math.sin(x * 0.07 + k * 2) * 2 + Math.sin(x * 0.19));
      for (let y = 0; y < t; y++) { const n = R(x * 7 + y * 131 + k * 17); F(d, x, hz + k * 2 - y, 1, 1, y >= t - 1 ? '#8fb56a' : n > 0.8 ? '#6d9a54' : n < 0.25 ? '#4a7a48' : k ? '#5a8a4e' : '#5f8f58', 0.7 + k * 0.05); }
      if (k && t > 1) F(d, x, hz + 2, 1, 1, '#d9cba6', 0.76);
      if (R(x * 3 + k) > 0.9 && t > 4) { const y = hz + k * 2 - 2 - Math.floor(R(x) * (t - 3)); F(d, x, y, 2, 2, '#f1e8d6', 0.76, '#ffd07a'); F(d, x, y - 1, 2, 1, '#b4553a', 0.76); }
    }
    return d;
  }
  // Une tour : sa façade, le côté qu'on en voit d'ici, son toit vu d'en haut quand elle est plus basse que nous.
  tower(d, x, w, top, kind, c, al, seed) {
    const { hz, h } = this, mid = x + w / 2, left = mid > this.w / 2, sw = Math.max(2, Math.round(Math.min(w * 0.55, Math.abs(mid - this.w / 2) * w * 0.0016 + 2))), sx = left ? x - sw : x + w, lit = shade(c, 0.16), dark = shade(c, -0.26);
    const lights = (a, b) => (R(a * 7 + b * 13 + seed * 31) < 0.42 ? (R(a + b * 3 + seed) > 0.3 ? WARM[0] : WARM[1]) : null), roof = Math.max(0, Math.round((top - hz) * 0.13));
    for (let y = top; y < h; y++) { F(d, x, y, w, 1, c, al); F(d, sx, y, sw, 1, left ? lit : dark, al); }
    if (kind === 'glass') {
      for (let y = top + 1; y < h; y++) { const k = (y - top) / (h - top), f = Math.floor((y - top) / 4), ln = (y - top) % 4 === 0; for (let a = 0; a < w; a++) { const mu = a % 3 === 0, p = Math.floor(a / 3), cc = ln ? shade(c, -0.2) : mu ? shade(c, 0.1) : shade(c, 0.3 - k * 0.45 + (R(p * 5 + f * 11 + seed) - 0.5) * 0.18); F(d, x + a, y, 1, 1, cc, al, !ln && !mu ? lights(p, f) : null); } }
      for (let y = top + 3; y < h; y++) { const a = Math.round(w * 0.72 - (y - top) * 0.45); for (const q of [0, 1, 4]) if (a - q > 1 && a - q < w - 1 && (y - top) % 4) F(d, x + a - q, y, 1, 1, shade(c, 0.5), al); } // le ciel glisse sur les vitres
    } else if (kind === 'stone') {
      for (let y = top + 3; y < h; y += 4) for (let a = 2; a < w - 1; a += 3) F(d, x + a, y, 2, 2, shade(c, -0.44), al, lights(a, y));
      for (let a = 0; a < w; a += 6) F(d, x + a, top, 1, h - top, shade(c, 0.12), al);
      F(d, x, top, w, 2, shade(c, 0.24), al); F(d, x, top + 2, w, 1, shade(c, -0.2), al);
    } else for (let y = top + 2; y < h; y += 3) for (let a = 1; a < w - 1; a++) F(d, x + a, y, 1, 2, shade(c, a % 5 === 0 ? -0.2 : R(a + y * 3 + seed) > 0.7 ? 0.3 : 0.16), al, a % 5 ? lights(Math.floor(a / 5) * 5 + (a % 5 > 2 ? 1 : 0), y) : null);
    for (let y = top + 3; y < h; y += kind === 'stone' ? 4 : 3) F(d, sx + (left ? 0 : 1), y, Math.max(1, sw - 1), 1, shade(left ? lit : dark, -0.2), al, sw > 3 ? lights(y, 3) : null);
    F(d, left ? x : x + w - 1, top, 1, h - top, shade(c, left ? 0.35 : -0.1), al);
    if (roof > 0) {
      for (let j = 1; j <= roof; j++) { const o = Math.min(sw, Math.round((j * sw) / roof)); F(d, left ? x - o : x + o, top - j, w, 1, shade('#b8b4aa', kind === 'dark' ? -0.35 : 0.02), al); }
      F(d, x, top, w, 1, shade(c, 0.4), al);
      const ox = (left ? -1 : 1) * Math.round(sw / 2), ry = top - Math.round(roof / 2);
      if (w > 14) { F(d, x + ox + 3, ry - 3, 5, 4, '#9aa0a2', al); F(d, x + ox + 3, ry - 3, 5, 1, '#d6dada', al); F(d, x + ox + w - 9, ry - 2, 4, 3, '#8a9092', al); F(d, x + ox + w - 9, ry - 2, 4, 1, '#ccd0d0', al); }
      return;
    }
    const s = R(seed * 3 + 1), q = Math.round(w * 0.2);
    if (s < 0.4) { F(d, x + q, top - 5, w - q * 2, 5, c, al); F(d, x + q, top - 5, w - q * 2, 1, lit, al); F(d, x + q * 2, top - 9, w - q * 4, 4, shade(c, -0.1), al); F(d, x + q * 2, top - 9, w - q * 4, 1, lit, al); }
    else F(d, x + 2, top - 2, w - 4, 2, dark, al);
    if (s > 0.25) { const ax = x + Math.round(w / 2), n = 9 + Math.round(s * 8), t0 = s < 0.4 ? top - 9 : top - 2; F(d, ax, t0 - n, 1, n, '#6d757c', al); this.beacons.push([ax, t0 - n - 1]); }
  }
  paintTown() {
    const { w, hz } = this, d = this.layer();
    const pick = (s) => { const k = R(s * 17 + 3); return k < 0.45 ? ['glass', GLASS[Math.floor(R(s) * 4)]] : k < 0.82 ? ['stone', STONE[Math.floor(R(s + 5) * 4)]] : ['dark', DARK[Math.floor(R(s + 9) * 2)]]; };
    for (let x = 0; x < w; x++) { F(d, x, hz + 21 + Math.round(Math.sin(x * 0.02) * 1.5), 1, 5, R(x) > 0.5 ? '#cfc6b2' : '#c2b9a4', 0.7); if (R(x * 5) > 0.55) F(d, x, hz + 20, 2, 3, R(x * 9) > 0.5 ? '#5f8f58' : '#4c7a4c', 0.7); } // le front de mer
    const rank = (seed, y0, dy, wMin, wVar, gap, al, tallAt, tallBy) => { for (let k = 0, x = -8; x < w; k++) { const s = seed + k, bw = wMin + Math.floor(R(s * 2) * wVar), tall = R(s * 3 + 7) < tallAt, [kind, c] = pick(s); this.tower(d, x, bw, hz + y0 + Math.floor(R(s + 40) * dy) - (tall ? Math.round(tallBy * (0.6 + 0.4 * R(s + 8))) : 0), kind, c, al, s); x += bw + Math.floor(gap * (0.5 + R(s + 60))); } };
    rank(10, 14, 12, 9, 9, 7, 0.68, 0.16, 26);
    rank(150, 34, 14, 15, 11, 14, 0.78, 0.14, 62);
    rank(420, 62, 22, 24, 16, 22, 0.88, 0, 0);
    // cinq tours montent plus haut que nous, assez écartées pour laisser voir la mer
    for (const [u, bw, top, kind, c, s] of [[0.1, 30, -34, 'dark', '#465268', 901], [0.255, 34, -50, 'glass', '#5f92bc', 902], [0.415, 32, -22, 'stone', '#d3c4a8', 903], [0.655, 34, -40, 'glass', '#4f9098', 905], [0.925, 36, -30, 'glass', '#6a9cc4', 906]]) this.tower(d, Math.round(w * u), bw, hz + top, kind, c, 0.88, s);
    return d;
  }
  paint(st, d, r, t) {
    const { w, hz } = this;
    d.img(this.coast, 0, 0); r.img(this.coast, 0, 0, { flip: hz + 0.5 });
    for (const [type, len, v, off, wl, al, color] of [['vraquier_supramax', 40, 0.7, 0.36, hz + 5, 0.74, '#5c6470'], ['pc_panamax', 62, 1, 0.68, hz + 12, 0.82, '#2f6fa8']]) {
      const x = Math.round(((t * v + off * (w + len * 2)) % (w + len * 2)) - len), s = this.boat(st, type, len, x, wl, al, { color });
      for (let i = 0; i < 16; i++) if (rnd(i * 3 + Math.floor(t * 4)) > i / 16) F(d, x + s.stern - 2 - i * 2, wl, 2, 1, FOAM, 0.8);
      this.lamp(st, x + s.top[0], wl - s.h + 3, 9, [0.7, 0.55, 0.3]);
    }
    d.img(this.town, 0, 0);
    this.gulls(d, t, 7, 38, 42);
    if (Math.sin(t * 2.2) > 0.1) this.beacons.slice(-16).forEach(([x, y]) => { F(d, x, y, 1, 1, '#ff4a3a', 1, '#ff5a48'); this.lamp(st, x, y, 7, [0.9, 0.15, 0.1]); });
  }
}

// ---------- Niveau 5 : au-dessus des nuages ----------
// La mer de nuages glisse sous la tour, trois flèches en sortent, une trouée laisse voir le port ; et l'aquarium.
class Clouds extends View {
  constructor(hour, shadow) {
    super(143, 0, 485, 205, 104, hour, { cover: 0.06, wind: 0.2, wave: 0.25, fog: 0.03 });
    this.sun = [262, 34, 9]; this.sunK = this.n > 0.5 ? null : 0.6; this.moon = [150, 34, 9]; this.shadow = shadow; this.wl = 240;
    this.decks = [[1, 100, 4, 1], [0.75, 108, 6, 2], [0.5, 120, 9, 3], [0.25, 150, 13, 4], [0, 178, 17, 5]].map((a) => this.deck(...a));
    this.far = this.paintSpire(300, 36, 9, 0.5, 7); this.mid = this.paintSpire(82, 82, 17, 0.3, 3); this.tall = this.paintSpire(196, 84, 19, 0.16, 5);
    this.port = this.paintPort(); this.tank = this.paintTank();
    this.env.glow = 1; // l'aquarium est éclairé, de jour comme de nuit
  }
  // Un banc de nuages, deux fois plus large que la vue et raccordé : bosses rondes, sommet au soleil, creux bleutés ; plus
  // il est loin (far, de 1 à 0), plus le ciel le voile. La nuit, la lune n'en dessine que les crêtes.
  deck(far, y0, amp, seed) {
    const W = this.w * 2, { h } = this, night = this.n > 0.5, day = new Uint32Array(W * h), dark = new Uint32Array(W * h).fill(0xff000000);
    const tone = ['#ffffff', '#f4f8fc', '#e2eaf5', '#cedbec', '#b9cbe3', '#a8bcd9'].map((c) => toInt(mix(c, '#b4d0ea', far * 0.62)));
    const glim = ['#6a84ba', '#34497a', '#24365f', '#182747', '#101c37', '#0b1429'].map((c) => toInt(mix(c, '#1a2a50', far * 0.5)));
    const line = (k) => { // un contour de nuage : l'enveloppe de disques
      const T = new Float32Array(W);
      for (let i = 0; i < 80; i++) {
        const cx = R(i * 3 + seed * 101 + k * 977) * W, rr = amp * (0.9 + R(i * 7 + seed * 13 + k * 577) * 2.2), up = R(i * 11 + seed * 29 + k * 353) * amp;
        for (let a = -rr; a <= rr; a++) { const x = ((Math.round(cx + a) % W) + W) % W, e = Math.sqrt(rr * rr - a * a) * 0.62 + up - rr * 0.35; if (e > T[x]) T[x] = e; }
      }
      return T;
    };
    for (let k = 0, base = y0; base < h + amp * 2; k++, base += amp * 1.7) { // bosse sur bosse, jusqu'en bas
      const T = line(k);
      for (let x = 0; x < W; x++) {
        const top = Math.max(0, Math.round(base - T[x] - (k ? 0 : Math.sin((x / W) * Math.PI * 6 + seed) * amp * 0.3))), slope = T[(x + 3) % W] - T[(x + W - 3) % W];
        for (let y = top; y < h; y++) {
          const q = (y - top) / (amp * 2.1) - slope * 0.03 + Math.min(1.1, k * 0.3), i = Math.max(0, Math.min(5, Math.floor(q * 3.2 + bay(x, y))));
          day[y * W + x] = tone[y === top && !k ? 0 : i]; if (night) dark[y * W + x] = glim[y === top && !k ? 0 : Math.min(5, i + 1)];
        }
      }
    }
    const d = new Duo(W, h), put = (g, px) => g.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), W, h), 0, 0);
    // rien au-dessus du contour : la lumière y reste vide aussi
    for (let i = 0; i < day.length; i++) if (!day[i]) dark[i] = 0;
    put(d.g, day); put(d.k, dark);
    return { d, v: 0.35 + seed * 0.42 };
  }
  paintSpire(x, tall, w, far, seed) { // une flèche de verre : gradins, arête claire, antenne
    const d = this.layer(), y1 = 150, y0 = 104 - tall, c = mix('#5f86b4', '#b4d4ec', far), cx = x + w / 2;
    for (let y = y0; y < y1; y++) {
      const u = (y - y0) / tall, k = u < 0.12 ? 0.24 : u < 0.3 ? 0.44 : u < 0.55 ? 0.66 : u < 0.85 ? 0.84 : 1, hw = Math.max(1, Math.round((w * k) / 2));
      for (let a = -hw; a < hw; a++) { const p = Math.floor((a + 40) / 2), l = y % 3 && (a + 40) % 2 && R(p * 7 + Math.floor(y / 3) * 13 + seed * 31) < 0.36 ? WARM[p % 2] : null; F(d, cx + a, y, 1, 1, a === -hw ? shade(c, 0.45) : a > hw * 0.35 ? shade(c, -0.24) : y % 3 === 0 ? shade(c, -0.1) : shade(c, 0.12), 1, this.n > 0.5 ? l : null); }
    }
    const n = Math.round(tall * 0.24); F(d, cx, y0 - n, 1, n, '#8a99ac');
    return { d, tip: [cx, y0 - n - 1] };
  }
  paintPort() { // le port vu de très haut, dans une trouée
    const d = this.layer(), quay = '#b4b0a4', X = 148, Y = 127, f = (x, y, W, H, c, e = null) => F(d, X + x, Y + y, W, H, mix(c, '#b4d0ea', 0.2), 1, this.n > 0.5 ? e || '#070c1a' : null);
    for (let y = -16; y < 22; y++) for (let x = -38; x < 38; x++) {
      const e = (x / 36) ** 2 + (y / 15) ** 2 + Math.sin(x * 0.5) * 0.06 + Math.sin(x * 0.23 + 1) * 0.09;
      if (e < 1) f(x, y, 1, 1, e > 0.86 - bay(X + x, Y + y) * 0.1 ? '#8fb4d0' : (x * 3 + y * 7) % 23 === 0 ? '#6fa0c0' : '#4a82a8');
    }
    f(-24, -10, 46, 6, quay); f(-24, -4, 46, 1, '#6a685f'); f(6, -4, 6, 11, quay); f(6, 7, 6, 1, '#6a685f');
    for (let i = 0; i < 21; i++) f(-22 + i * 2, -9 + (i % 2) * 2, 2, 1, BOXES[Math.floor(R(i * 5) * 7)], R(i) > 0.5 ? '#a07c40' : null);
    f(-17, -3, 20, 3, '#34404c'); f(-15, -3, 13, 1, '#c98a2a'); f(0, -3, 2, 2, '#f0ece0', WARM[0]); f(14, 0, 14, 2, '#a83a30'); f(25, 0, 2, 1, '#f0ece0', WARM[0]);
    for (const x of [-14, -6, 14]) { f(x, -14, 1, 6, '#c9572f'); f(x, -14, 5, 1, '#c9572f'); }
    return d;
  }
  paintTank() { // l'eau de l'aquarium (pièce : 581 à 625, 18 à 209)
    const d = this.layer(), dark = this.shadow, C = dark ? ['#1c6a72', '#0c3a48', '#062430'] : ['#4cbcd8', '#2a90bc', '#1c6298'];
    this.tx = [439, 481]; this.ty = [17, 203];
    const [x0, x1] = this.tx, [y0, y1] = this.ty;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const k = Math.floor(((y - y0) / (y1 - y0)) * 12 + bay(x, y)) / 6, side = Math.abs((x - (x0 + x1) / 2) / (x1 - x0)) * 2, c = shade(k < 1 ? mix(C[0], C[1], k) : mix(C[1], C[2], k - 1), -0.3 * side ** 3);
      F(d, x, y, 1, 1, c, 1, shade(c, dark ? -0.6 : -0.8));
    }
    for (let x = x0; x < x1; x++) { const t = 4 + Math.round(R(x * 3) * 2); F(d, x, y1 - t, 1, t, R(x * 7) > 0.6 ? '#f4e4b8' : '#dcc88c', 1, dark ? '#2a2414' : '#4a4028'); }
    return d;
  }
  aquarium(d, t) {
    const [x0, x1] = this.tx, [y0, y1] = this.ty, dark = this.shadow, put = (x, y, W, H, c, e = -0.5) => { const a = Math.max(x0, Math.round(x)), b = Math.min(x1, Math.round(x + W)); if (b > a) F(d, a, y, b - a, H, c, 1, shade(c, e - (dark ? 0 : 0.35))); };
    d.img(this.tank, 0, 0);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 14 + (i * 7) % 12; j++) put(x0 + 5 + i * 6 + Math.sin(t * 1.3 + j * 0.3 + i) * (j * 0.09), y1 - 5 - j, 1 + (j % 4 === 0), 1, dark ? '#1f6a48' : j % 3 ? '#3f9a54' : '#6cc06a');
    for (let i = 0; i < 11; i++) { const u = (t * (0.09 + (i % 3) * 0.02) + i / 11) % 1; put(x0 + 34 + Math.sin(t * 3 + i * 2) * 1.6, y1 - 8 - u * (y1 - y0 - 12), 1 + (i % 4 === 0), 1 + (i % 4 === 0), '#e4f8ff', -0.3); }
    if (dark) { // un requin fait les cent pas : museau pointu, aileron, queue en croissant qui bat
      const p = (t * 0.11) % 2, dir = p < 1 ? 1 : -1, u = p < 1 ? p : 2 - p, cx = x0 + 9 + u * (x1 - x0 - 18), cy = y0 + 74 + Math.sin(t * 0.5) * 22, c = '#8fa4b2', lo = '#d4dfe4', wag = Math.sin(t * 5);
      for (let a = -13; a <= 14; a++) { // le corps, colonne par colonne
        const k = (a + 13) / 27, hu = Math.round(3.4 * Math.sin(Math.min(1, k * 1.35 + 0.08) * Math.PI * 0.5) * (k > 0.72 ? Math.sqrt(Math.max(0, 1 - ((k - 0.72) / 0.28) ** 2)) : 1)), hl = Math.max(0, hu - (k > 0.85 ? 1 : 0)), dy = Math.round(wag * Math.max(0, 0.45 - k) * 3), x = cx + a * dir;
        put(x, cy - hu + dy, 1, hu + 1, c, -0.55); if (hl) put(x, cy + 1 + dy, 1, hl, lo, -0.6);
      }
      const f = (a, b, c2) => put(cx + a * dir, cy + b, 1, 1, c2, -0.55), w = Math.round(wag * 1.4);
      for (let j = 0; j < 5; j++) for (let a = 0; a < 5 - j; a++) f(a - j * 0.6, -4 - j, c); // l'aileron
      for (let j = 0; j < 5; j++) { f(-14 - j * 0.7, -1 - j + w, c); f(-15 - j * 0.7, -1 - j + w, c); if (j < 4) { f(-14 - j * 0.6, 1 + j + w, c); f(-15 - j * 0.6, 1 + j + w, '#6c808e'); } f(3 - j, 4 + j * 0.8, '#6c808e'); f(4 - j, 4 + j * 0.8, '#6c808e'); } // la queue, la nageoire
      f(10, -1, '#0a0c10'); for (const a of [5, 7]) { f(a, -1, '#5c6e7a'); f(a, 0, '#5c6e7a'); } f(9, 1, '#5c6e7a'); f(10, 1, '#5c6e7a');
      return;
    }
    const FISH = ['#ff8a2a', '#ffd23a', '#ff5a7a', '#4ad0ff', '#ff8a2a', '#f4f4ee', '#ffd23a'];
    FISH.forEach((c, i) => {
      const s = 0.1 + (i % 3) * 0.03, p = (t * s + i * 0.31) % 2, dir = p < 1 ? 1 : -1, u = p < 1 ? p : 2 - p, x = x0 + 4 + u * (x1 - x0 - 9), y = y0 + 16 + i * 22 + Math.sin(t * 0.7 + i * 2) * 5, w = Math.sin(t * 9 + i) > 0 ? 1 : 0, f = (a, b, W, H, k) => put(dir > 0 ? x + a : x - a - W, y + b, W, H, k, -0.3);
      f(-3, 0, 6, 2, c); f(-2, -1, 4, 1, shade(c, 0.3)); f(-2, 2, 3, 1, shade(c, -0.2)); f(-5, -1 + w, 2, 2, c); f(-5, 2 - w, 1, 1, c); f(2, 0, 1, 1, '#16181c'); if (i % 2) f(0, -1, 1, 4, '#f8f8f0');
    });
  }
  paint(st, d, r, t) {
    const { w } = this, D = this.decks, slide = (k) => { const { d: q, v } = D[k], x = -Math.round((t * v) % (w * 2)); d.img(q, x, 0); if (x < -w) d.img(q, x + w * 2, 0); };
    // l'avion et sa traînée, une fois par minute et demie
    const u = (t * 6 + 250) % 560, ax = 40 + u, ay = 46 - u * 0.075; if (ax < w + 260) for (let i = 0; i < 200; i++) { const x = ax - i, a = i / 200; if (x < w && x > -2 && rnd(i * 7 + Math.floor(x)) > a * a) F(d, x, ay + i * 0.075, 1, a > 0.45 ? 2 : 1, '#ffffff', 0.62); }
    if (ax < w) { F(d, ax, ay, 4, 1, '#f4f8fc', 0.8); F(d, ax + 1, ay - 1, 1, 3, '#c8d4e0', 0.8); if (this.n > 0.5 && Math.sin(t * 6) > 0.3) F(d, ax + 2, ay, 1, 1, '#ff4a3a', 1, '#ff5a48'); }
    for (const [k, v] of [[0, this.far.d], [1, this.mid.d], [2, this.port], [3, null], [4, null]]) { slide(k); if (k === 2) d.img(this.tall.d, 0, 0); if (v) d.img(v, 0, 0); }
    if (Math.sin(t * 2.2) > 0.1) for (const { tip: [x, y] } of [this.far, this.mid, this.tall]) { F(d, x, y, 1, 1, '#ff4a3a', 1, '#ff5a48'); this.lamp(st, x, y, 8, [0.9, 0.15, 0.1]); }
    this.aquarium(d, t);
  }
}

/** La seconde où la photo d'une vue est prise : la vue vivante en repart, sans saut. */
export const PHOTO = 20;
const VIEWS = [
  (b) => new Quay(b ? NIGHT : 14),
  (b) => new FishingPort(b ? NIGHT : 6.9),
  (b) => new HarbourMouth(b ? NIGHT : 19.3),
  (b) => new City(b ? NIGHT : 10.8),
  (b) => new Clouds(b ? NIGHT : 11.5, b),
];
let last = null; // la dernière vue peinte : la ville demande un quart de seconde, on ne la repeint pas à chaque ouverture du panneau
/** La vue d'un bureau. tier : 0 à 4 ; shadow : sur la liste noire (la nuit) ; own : { color, logo }, les couleurs de la compagnie. */
export function officeView(tier, shadow, own = null) {
  const key = `${tier}${!!shadow}`;
  if (last?.key !== key) last = { key, view: VIEWS[tier](!!shadow) };
  return Object.assign(last.view, { own });
}
