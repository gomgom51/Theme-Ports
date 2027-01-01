// Une compagnie à vendre, en image (page 🚩, ui/rivals.js) : son port d'attache, son siège sur le quai (un bâtiment par niveau
// de bureau, sa bannière au mât), et tous ses navires : les plus grands à quai, les autres au mouillage. C'est la partie
// qui la remplit : un navire vendu quitte l'image, un niveau gagné agrandit le siège ; rachetée, son mât porte vos couleurs.
import { PORTS } from '../data/ports.js';
import { levelOf, shipsOf } from '../sim/core.js';
import { Duo, F, L, puffs, R, shade, nightAt } from './livingstage.js';
import { lookOf, paintShore } from './harbourlooks.js';
import { HarbourScene } from './livingharbour.js';
import { fittedShip, gameShip, metres } from './livingsea.js';
import { emblemMask, shipStyle } from './pixelship.js';
import { clamp01 } from './pixel.js';

const LIT = '#ffcf7a';
// Une rangée de fenêtres : n carreaux de w × h, un pas de s ; seed : lesquelles sont allumées la nuit.
const panes = (d, x, y, n, s, w, h, seed, glass = '#4d6a80') => { for (let i = 0; i < n; i++) { F(d, x + i * s, y, w, h, glass, 1, R(seed + i * 5) > 0.3 ? LIT : null); F(d, x + i * s, y, w, 1, shade(glass, 0.35), 1, R(seed + i * 5) > 0.3 ? LIT : null); } };
const wall = (d, x, y, w, h, c) => { F(d, x, y - h, w, h, c); F(d, x, y - h, 1, h, shade(c, 0.25)); F(d, x + w - 2, y - h, 2, h, shade(c, -0.28)); };
// Le siège, posé en x sur le quai (y : le sol) ; rend [sa largeur, sa hauteur]. Mêmes niveaux que data/offices.js.
const SEATS = [
  (d, x, y, col) => { // le cagibi du quai : tôle, porte et tuyau de poêle
    wall(d, x, y, 34, 17, '#8f8a78'); for (let i = 3; i < 33; i += 4) F(d, x + i, y - 17, 1, 17, '#7d7868');
    F(d, x - 2, y - 20, 38, 3, '#6b4b3a'); F(d, x - 2, y - 20, 38, 1, '#8a6550'); F(d, x + 5, y - 12, 8, 12, col); F(d, x + 11, y - 6, 1, 1, '#f0e6c8');
    panes(d, x + 18, y - 13, 2, 7, 5, 5, 3); F(d, x + 28, y - 27, 3, 8, '#4a4d52'); return [34, 27];
  },
  (d, x, y, col) => { // le bureau sur le port : deux étages de brique, un auvent
    wall(d, x, y, 48, 31, '#a4553c'); for (let r = 1; r < 31; r += 3) for (let a = r % 2; a < 46; a += 5) if (R(r * 9 + a) > 0.5) F(d, x + a, y - r, 3, 1, '#8c4430');
    F(d, x - 2, y - 34, 52, 3, '#e4d8bc'); F(d, x - 2, y - 32, 52, 1, '#b8a888'); panes(d, x + 4, y - 28, 5, 9, 6, 8, 11);
    F(d, x + 2, y - 16, 44, 3, col); for (let i = 0; i < 44; i += 6) F(d, x + 2 + i, y - 16, 3, 3, '#f4ecd8'); F(d, x + 19, y - 12, 9, 12, '#4a3626'); panes(d, x + 4, y - 11, 2, 7, 5, 7, 21); panes(d, x + 31, y - 11, 2, 7, 5, 7, 27);
    return [48, 34];
  },
  (d, x, y, col, room) => { // le siège de la compagnie : pierre, colonnes, fronton (un étage de moins dans un cadre bas)
    const T = room > 51 ? 38 : 28; wall(d, x, y, 64, T, '#d9cdb0'); F(d, x, y - 4, 64, 4, '#a89a7c'); F(d, x - 2, y - T - 3, 68, 3, '#efe5cb'); F(d, x - 2, y - T, 68, 1, '#a89a7c');
    for (let r = 0; r < 8; r++) F(d, x + 14 + r * 2, y - T - 4 - r, 36 - r * 4, 1, r < 1 ? '#a89a7c' : '#efe5cb');
    for (const r of T > 30 ? [35, 25] : [25]) panes(d, x + 4, y - r, 7, 9, 5, 7, r); F(d, x, y - 27, 64, 1, '#bdae8e');
    for (let i = 0; i < 6; i++) { F(d, x + 7 + i * 10, y - 16, 3, 13, '#f7efda'); F(d, x + 9 + i * 10, y - 16, 1, 13, '#b8aa8a'); } F(d, x + 4, y - 18, 56, 2, '#efe5cb'); F(d, x + 27, y - 13, 9, 10, col); panes(d, x + 12, y - 12, 1, 9, 4, 7, 5); panes(d, x + 42, y - 12, 2, 10, 4, 7, 8);
    return [64, T + 11];
  },
  (d, x, y, col, room) => { // l'étage de direction : un immeuble des quais, son bandeau vitré en haut
    const T = room > 54 ? 48 : 39; wall(d, x, y, 58, T, '#c3c6c2'); for (const r of T > 40 ? [36, 27, 18] : [27, 18]) { F(d, x, y - r + 6, 58, 1, '#9da19d'); panes(d, x + 3, y - r, 9, 6, 4, 5, r); }
    F(d, x - 2, y - T - 2, 62, 13, '#2f4252'); panes(d, x, y - T, 10, 6, 5, 9, 60, '#5f8298'); F(d, x - 3, y - T - 4, 64, 3, col); F(d, x - 3, y - T - 4, 64, 1, shade(col, 0.3)); F(d, x, y - 9, 58, 9, '#6d7276'); panes(d, x + 3, y - 8, 4, 14, 10, 8, 71, '#5f8298');
    return [58, T + 4];
  },
  (d, x, y, col, room) => { // la tour de verre
    const N = Math.max(6, Math.min(17, Math.floor((room - 16) / 4))), T = N * 4 + 14;
    F(d, x - 6, y - 12, 60, 12, '#8d9498'); panes(d, x - 3, y - 9, 6, 9, 7, 7, 80, '#5f8298'); F(d, x, y - T, 46, T - 10, '#3d647c'); F(d, x, y - T, 1, T - 12, '#9cc4d8'); F(d, x + 43, y - T, 3, T - 12, '#274556');
    for (let r = 0; r < N; r++) { panes(d, x + 2, y - T + 2 + r * 4, 8, 5, 4, 3, r * 13, r % 2 ? '#6d9cb4' : '#5d8ca4'); } F(d, x - 1, y - T - 3, 48, 3, col); F(d, x - 1, y - T - 3, 48, 1, shade(col, 0.3)); return [54, T + 3];
  },
];
// La bannière de la compagnie au mât, qui bat au vent : sa couleur, un liseré, son emblème.
export function banner(d, x, y, col, logo, t, M, mast = true) {
  const H = 13, W = 22, m = emblemMask(logo, 12, 9), ink = shade(col, 0.88);
  if (mast) { F(d, x, y - M, 1, M, '#e6e2d4'); F(d, x - 1, y - M - 1, 3, 1, '#e0b14a'); }
  for (let i = 0; i < W; i++) {
    const w = Math.round(Math.sin(i * 0.42 - t * 5) * (i / W) * 1.6), c = shade(col, Math.sin(i * 0.42 - t * 5 + 1) * 0.16);
    F(d, x + 1 + i, y - M + w, 1, H, c); if (i === W - 1) continue;
    if (m) { const mx = i - Math.floor((W - m[0].length) / 2), oy = Math.floor((H - m.length) / 2); m.forEach((row, r) => { if (row[mx]) F(d, x + 1 + i, y - M + w + oy + r, 1, 1, ink); }); }
  }
}

export class CompanyScene extends HarbourScene {
  want = () => (shipStyle() === 'chunky' ? 330 : 480);
  constructor(app, company, { room = 0, sea = 0 } = {}) { super(app, company.homePort); Object.assign(this, { company, room, sea }); }

  build(st) {
    const { port, company: c } = this, P = PORTS[port], { W, H } = st, back = (this.back = new Duo(W, H)), d = (this.layer = new Duo(W, H)), look = lookOf(port), k = (this.k = Math.min(1, H / 150));
    const WL = (this.WL = H - Math.max(12, Math.round(H * (0.15 + this.sea)))), Q = (this.Q = WL - 7), HZ = (this.HZ = WL - 24), deck = look.land === 'red' ? '#b98a6c' : ['dry', 'crags', 'med'].includes(look.land) ? '#b9aa8c' : '#a7a396', stone = '#8d8b84';
    this.lamps = []; this.cranes = []; this.level = levelOf(c);
    this.mark = Math.round(W * 0.47); this.high = paintShore(back, HZ, port, this.mark, k, k * 1.5);
    const E = (this.E = 104); // le quai du siège ; au-delà, l'eau du port
    F(d, 0, Q - 9, E, 10, deck); F(d, 0, Q - 9, E, 1, shade(deck, -0.2)); for (let x = 0; x < E; x++) for (let y = Q - 8; y < Q; y++) if (R(x * 13 + y * 7) > 0.9) F(d, x, y, 2, 1, shade(deck, R(x + y * 9) > 0.5 ? 0.12 : -0.12));
    F(d, 0, Q, E, WL - Q + 1, stone); F(d, 0, Q, E, 1, shade(stone, 0.25)); F(d, 0, WL - 1, E, 2, shade(stone, -0.45)); F(d, E - 1, Q - 9, 1, WL - Q + 10, shade(stone, -0.4));
    for (let x = 6; x < E; x += 16) F(d, x, Q + 1, 4, 5, '#26292d');
    const G = Q - 6, [w, tall] = SEATS[this.level](d, 12, G, c.color, G - 2); this.mast = [12 + w + 6, G, Math.min(G - 3, Math.max(this.climb ? 66 : 36, tall + 8))]; // la hampe, devant le siège
    for (const a of [5]) { F(d, a, Q - 32, 1, 26, '#5d6468'); F(d, a - 2, Q - 33, 5, 2, '#e8e2cc', 1, '#ffe9b0'); this.lamps.push([a, Q - 31, 40]); }
  }
  // Tous ses navires : à quai devant, les plus longs d'abord, tant qu'il en tient ; les autres au mouillage, petits.
  berth(st) {
    const { app, company: c, E, room } = this, { state } = app, { W } = st, all = shipsOf(state, c.id).sort((a, b) => metres(b) - metres(a) || a.id - b.id), px = (s) => W * (0.105 + (metres(s) / 400) * 0.3), free = W - E - room - 8;
    let n = all.length; const sum = (k) => all.slice(0, k).reduce((v, s) => v + px(s) + 8, 0);
    while (n > 1 && sum(n) * 0.8 > free) n--;
    const f = Math.min(1.25, free / Math.max(1, sum(n))); let x, g = 1; this.far = [];
    for (let i = 0; i < 3; i++) { // les gréements dépassent parfois la longueur demandée : on resserre
      x = E + 6; this.ships = [];
      for (const s of all.slice(0, n)) { const a = fittedShip(state, s, px(s) * f * g, this.WL - 16); this.ships.push({ a, x: Math.round(x), s }); x += a.w + 6; }
      if (x - 6 <= W - 4) break; g *= (W - 4 - E) / (x - E);
    }
    const rest = all.slice(n), step = (W - E - 30) / Math.max(1, rest.length);
    rest.forEach((s, i) => { const a = gameShip(state, s, 18 + (metres(s) / 400) * 44, true); this.far.push({ a, x: Math.round(E + 14 + i * step), y: this.HZ + 4 + (i % 2) * 3 }); });
  }
  frame(st, dt, hourAt) {
    const stale = !this.layer || this.layer.w !== st.W || this.layer.h !== st.H || this.level !== levelOf(this.company);
    if (stale) this.build(st);
    if (stale || Math.abs(st.t - this.shipsAt) > 1) { this.shipsAt = st.t; this.berth(st); }
    this.read(st, dt, hourAt);
    const { HZ, WL, Q, k, company: c } = this, { W, H, t, env } = st, d = st.scene, lit = clamp01(nightAt(env.hour) + env.rain * 0.4 + this.storm * 0.3);
    env.glow = lit; this.bolt(st); st.cam = 0; st.begin();
    d.img(this.back, 0, 0);
    d.g.globalAlpha = 0.86; for (const o of this.far) d.img(o.a.d, o.x, o.y - o.a.h + 1); d.g.globalAlpha = 1;
    d.img(this.layer, 0, 0);
    banner(d, this.mast[0], this.mast[1], (this.flag || c).color, (this.flag || c).logo, t, this.mast[2]);
    // La fenêtre de l'offre : le pavillon de l'acheteur monte sous le leur, d'autant plus haut qu'ils ont de chances de vendre.
    if (this.climb) { const [x, y, M] = this.mast, to = 14 + this.climb.p * (M - 29); this.up = this.up == null || !dt ? to : this.up + (to - this.up) * Math.min(1, dt * 5); banner(d, x, y, this.climb.c.color, this.climb.c.logo, t + 1, this.up, false); }
    this.ships.forEach(({ a, x }, i) => {
      const y = WL + 1 - a.h + Math.round(Math.sin(t * 0.7 + i * 2) * 0.6); d.img(a.d, x, y);
      if (a.fun && i % 2 === 0) puffs(d, x + a.fun[0], y + a.fun[1], t, { n: 6, dx: 10 + env.wind * 30, dy: -12, r1: 3, seed: i + 1 });
      if (lit > 0.05) { st.light(x + a.top[0], y + a.top[1] + 2, 26 * k + 6, [0.5 * lit, 0.42 * lit, 0.26 * lit], 1); st.light(x + a.bow - 6, y + a.h * 0.3, 16 * k + 4, [0.5 * lit, 0.5 * lit, 0.45 * lit], 1); }
    });
    if (this.ships[0]) { const o = this.ships[0]; L(d, o.x + o.a.stern + 2, WL - o.a.h * 0.32, this.E - 3, Q - 1, '#cfc7b0'); }
    st.refl.img(d, 0, 0, { flip: WL + 0.5 });
    if (this.ice > 0.02) this.floes(d, t, W, H);
    if (lit < 0.7 && env.rain < 0.5) this.gulls(d, t, W);
    if (lit > 0.05) for (const [x, y, r] of this.lamps) st.light(x, y, r, [lit, 0.7 * lit, 0.36 * lit], 0);
    st.end({ HZ, WL, ...this.lights(env.hour, W) });
  }
}
