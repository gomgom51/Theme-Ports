// Le port vivant (choix du propriétaire, 2026-12-22) : sous le nom d'un port, son quai vu de l'eau, avec la côte et le
// monument qu'on reconnaît (harbourlooks.js), les entrepôts et les marchandises qu'il exporte, et les navires de la partie
// qui y sont vraiment à quai, les vôtres d'abord. Pluie et éclairs seulement sous une vraie tempête (weatherAt), neige et
// glaces quand le port est pris, aurore quand le passage du Nord-Est est fermé (même sens que le film « freeze »). La plaque
// du port reste la réponse exacte pour la taille et le chantier.
// Avec un navire (`own`), c'est l'image en tête de sa fiche tant qu'il est au port (choix du propriétaire, 2026-12-22 : « Same
// ship, at its quay ») : lui seul, dessiné comme en mer, devant un quai qui traverse toute l'image. Les grues ne travaillent
// que pendant son chargement ou son déchargement, et il n'y en a pas derrière un navire à liquides ou à rampe.
import { PORTS } from '../data/ports.js';
import { weatherAt } from '../sim/events.js';
import { iceOpen } from '../sim/ice.js';
import { clamp01 } from './pixel.js';
import { shipStyle } from './pixelship.js';
import { Duo, F, L, lerp, nightAt, puffs, R, shade, shipOf } from './livingstage.js';
import { floodlit, lookOf, paintShore } from './harbourlooks.js';
import { SHIP_ART } from './shipshapes.js';
import { fittedShip, metres, sheetLine, sheetShip, sheetWant } from './livingsea.js';
import { rnd } from './pixmath.js';

const BOX = ['#b2502f', '#3c6788', '#c2953a', '#76405c', '#487a50', '#8b9096', '#d6cfbd', '#9c3b38', '#2f5f73', '#cf7d35'];
// Ce qu'on voit sur le quai, d'après ce que le port exporte le plus.
const PILES = {
  brut: 'tanks', raffines: 'tanks', chimie: 'tanks', gnl: 'spheres', gpl: 'spheres', cereales: 'silos', bois: 'logs', vehicules: 'cars', camions: 'cars',
  minerai: '#8a4a34', charbon: '#26292e', engrais: '#d9d2bf', acier: '#6d7680',
};
const HEAPS = ['minerai', 'charbon', 'engrais', 'acier'];
const QUAY = [0, 0.5, 0.54, 0.6, 0.65, 0.68]; // part de la largeur prise par le quai, selon la taille du port
const CRANES = [0, 0, 1, 1, 2, 3];
const NO_CRANE = (ship) => ['tanker', 'spheres', 'cylinders', 'chem', 'box'].some((k) => SHIP_ART[ship.type]?.[k]); // se charge par des tuyaux ou une rampe
const grabFor = (good) => (HEAPS.includes(good) ? PILES[good] : good === 'cereales' ? '#e9dcb8' : false); // une benne de cette couleur, ou un palonnier

export function box(d, x, y, c, al = 1, w = 13) {
  F(d, x, y, w, 5, c, al); F(d, x, y, w, 1, shade(c, 0.28), al); F(d, x, y + 4, w, 1, shade(c, -0.35), al);
  for (let i = 2; i < w - 1; i += 2) F(d, x + i, y + 1, 1, 3, shade(c, -0.13), al);
  F(d, x, y, 1, 5, shade(c, 0.12), al); F(d, x + w - 1, y, 1, 5, shade(c, -0.28), al);
}
function stacks(d, x, y, n, hi, seed) {
  for (let i = 0; i < n; i++) { const h = 1 + Math.floor(R(seed + i * 3) * hi); for (let j = 0; j < h; j++) box(d, x + i * 14, y - 5 - j * 5, BOX[Math.floor(R(seed + i * 17 + j * 5) * BOX.length)], 0.93); }
}
// Portique de quai, vu de l'eau : la flèche vient vers nous. k : sa taille.
function gantryCrane(d, x, y, c, k) {
  const D = shade(c, -0.3), H = shade(c, 0.25), q = (v) => Math.round(v * k), P = (a, b, w, h, col, e) => F(d, x + q(a), y - q(b), Math.max(1, q(w)), Math.max(1, q(h)), col, 1, e), l = (a, b, a2, b2, col) => L(d, x + q(a), y - q(b), x + q(a2), y - q(b2), col);
  l(5, 72, 17, 106, D); l(31, 72, 19, 106, D); l(6, 72, 17, 104, c); l(30, 72, 19, 104, c); P(15, 108, 7, 4, c);
  l(5, 8, 31, 34, D); l(31, 8, 5, 34, D); l(5, 40, 31, 66, D); l(31, 40, 5, 66, D);
  for (const a of [2, 31]) { P(a, 72, 4, 70, c); P(a, 72, 1, 70, H); P(a + 3, 72, 1, 70, D); }
  P(0, 38, 37, 5, c); P(0, 38, 37, 1, H); P(-1, 74, 39, 6, c); P(-1, 74, 39, 1, H); P(-1, 69, 39, 1, D);
  P(6, 85, 25, 11, '#d9d6cc'); P(6, 76, 25, 2, c); for (let i = 0; i < 4; i++) P(9 + i * 5, 82, 3, 3, '#5a7486', '#ffd98a');
  P(13, 70, 11, 9, D); P(14, 67, 9, 5, shade(c, -0.5)); P(24, 66, 6, 7, '#cfd6d8'); P(25, 64, 4, 3, '#3a566b', '#fff0c0');
  P(-1, 6, 10, 3, D); P(28, 6, 10, 3, D); for (const a of [0, 3, 6, 29, 32, 35]) P(a, 3, 2, 3, '#20242a');
}
// Entrepôts à pignon : murs de brique ou de tôle, fenêtres allumées la nuit.
function sheds(d, x, y, n, c, roof, seed) {
  for (let i = 0; i < n; i++) {
    const X = x + i * 32, w = 31, h = 21;
    F(d, X, y - h, w, h, c);
    for (let r = 0; r < h; r += 3) for (let a = 0; a < w; a += 5) if (R(seed + i * 77 + r * 13 + a) > 0.55) F(d, X + a + (r % 2 ? 2 : 0), y - h + r, 3, 1, shade(c, R(seed + r + a * 3) > 0.5 ? 0.1 : -0.12));
    for (let r = 0; r < 12; r++) { F(d, X + r * 1.3, y - h - r, w - r * 2.6, 1, r < 11 ? c : roof); F(d, X + r * 1.3 - 1, y - h - r, 2, 1, roof); F(d, X + w - r * 1.3 - 1, y - h - r, 2, 1, roof); }
    F(d, X + 13, y - h - 7, 5, 5, '#6d7f8c', 1, R(seed + i) > 0.4 ? '#ffd27a' : null); F(d, X + 9, y - 14, 13, 14, shade(c, -0.45)); F(d, X + 10, y - 13, 11, 13, i % 2 ? '#7c5a3c' : '#3f5f63');
    for (let a = 1; a < 13; a += 3) F(d, X + 10, y - 13 + a, 11, 1, i % 2 ? '#6a4b30' : '#345154');
    for (const a of [2, 25]) { F(d, X + a, y - 16, 4, 6, '#5a7080', 1, R(seed + i * 5 + a) > 0.35 ? '#ffc768' : null); F(d, X + a, y - 17, 4, 1, shade(c, 0.35)); F(d, X + a + 2, y - 16, 1, 6, shade(c, -0.3)); }
    F(d, X + w - 1, y - h, 1, h, shade(c, -0.3));
  }
  return x + n * 32 + 4;
}
function tank(d, x, y, w, h, c) {
  for (let i = 0; i < w; i++) { const a = Math.sin(((i + 0.5) / w) * Math.PI), t = h + Math.round(a * 3); F(d, x + i, y - t, 1, t, shade(c, (a - 0.75) * 0.5 + (i < w * 0.4 ? 0.12 : -0.08))); }
  F(d, x, y - h + 2, w, 1, shade(c, -0.2)); L(d, x + 2, y - 1, x + w - 3, y - h + 3, shade(c, -0.35));
}
// Un tas de marchandises de la sorte `kind` ; rend l'abscisse où il finit.
function pile(d, kind, x, y, seed) {
  if (kind === 'tanks') { for (let i = 0; i < 4; i++) tank(d, x + i * 21, y, 19, 18 + (i % 2) * 5, '#d9dbd4'); F(d, x, y - 3, 82, 1, '#8a9096'); return x + 88; }
  if (kind === 'spheres') { for (let i = 0; i < 3; i++) { for (let b = -9; b <= 9; b++) { const a = Math.round(Math.sqrt(90 - b * b)); F(d, x + 10 + i * 24 - a, y - 14 + b, a * 2, 1, b < -4 ? '#f7f8f5' : b > 4 ? '#b9c0c0' : '#e2e6e3'); } for (const a of [-7, 0, 7]) F(d, x + 10 + i * 24 + a, y - 8, 1, 8, '#8a9096'); } return x + 76; }
  if (kind === 'silos') { for (let i = 0; i < 5; i++) tank(d, x + i * 14, y, 13, 34, '#e9e3d3'); F(d, x - 2, y - 41, 76, 4, '#7d8488'); F(d, x - 2, y - 41, 76, 1, '#a9b0b3'); F(d, x + 58, y - 52, 12, 14, '#d5cdb8'); F(d, x + 61, y - 49, 3, 3, '#5a7080', 1, '#ffd27a'); return x + 80; }
  if (kind === 'logs') { for (let r = 0; r < 5; r++) for (let i = 0; i < 13 - r; i++) { const c = R(seed + r * 13 + i) > 0.5 ? '#a8763f' : '#c08e54'; F(d, x + r * 2 + i * 4, y - 3 - r * 3, 3, 3, c); F(d, x + r * 2 + i * 4 + 1, y - 2 - r * 3, 1, 1, '#e2bd86'); } return x + 58; }
  if (kind === 'cars') { for (let i = 0; i < 9; i++) for (let r = 0; r < 2; r++) { const c = ['#c8443c', '#e6e8e6', '#2f6fa8', '#3a3f45', '#c2953a'][Math.floor(R(seed + i * 3 + r) * 5)], X = x + i * 9 + r * 4, Y = y - 1 - r * 5; F(d, X, Y - 2, 8, 2, c); F(d, X + 2, Y - 4, 4, 2, shade(c, -0.35)); F(d, X + 1, Y, 1, 1, '#16181b'); F(d, X + 6, Y, 1, 1, '#16181b'); } return x + 88; }
  for (let i = 0; i < 3; i++) for (let a = 0; a < 32; a++) { const h = Math.round(Math.sin(((a + 0.5) / 32) * Math.PI) ** 0.8 * (13 + (i % 2) * 4)); F(d, x + i * 30 + a, y - h, 1, h, shade(kind, (R(a + i * 9 + seed) - 0.5) * 0.24)); F(d, x + i * 30 + a, y - h, 1, 1, shade(kind, 0.2)); }
  return x + 98;
}

export class HarbourScene {
  want = () => (this.own ? sheetWant() : shipStyle() === 'chunky' ? 300 : 440);
  constructor(app, port, own = null) { Object.assign(this, { app, port, own, layer: null, ships: [], shipsAt: -9, was: {} }); }

  build(st) {
    const { port, own } = this, P = PORTS[port], { W, H } = st, back = (this.back = new Duo(W, H)), d = (this.layer = new Duo(W, H)), look = lookOf(port), k = Math.min(1, H / 150), seed = P.name.length * 7 + P.lat;
    const WL = (this.WL = Math.round(own ? sheetLine(H) : H * 0.74)), Q = (this.Q = WL - 9), HZ = (this.HZ = WL - 21), E = (this.E = own ? W + 8 : Math.round(W * QUAY[P.size])), wall = '#8d8b84', deck = look.land === 'red' ? '#b98a6c' : ['dry', 'crags', 'med'].includes(look.land) ? '#b9aa8c' : '#a7a396';
    this.lamps = []; this.k = k;
    this.mark = Math.round(own ? W * 0.89 : E + (W - E) * 0.42);
    this.high = paintShore(back, HZ, port, this.mark, k, k * 1.4);
    // Le brise-lames et son feu, au bord de l'image (caché derrière le quai du navire).
    const bx = Math.round(W * 0.972);
    if (!own) this.breakwater(d, bx, HZ, W);
    // Le quai : tablier, rails, mur, défenses, bittes.
    F(d, 0, Q - 11, E - 4, 12, deck); F(d, 0, Q - 11, E - 4, 1, shade(deck, -0.2)); F(d, 0, Q - 5, E - 3, 1, '#5b5a57'); F(d, 0, Q - 3, E - 3, 1, '#5b5a57');
    for (let x = 0; x < E - 4; x++) for (let y = Q - 10; y < Q; y++) if (R(x * 13 + y * 7) > 0.9) F(d, x, y, 2, 1, shade(deck, R(x + y * 9) > 0.5 ? 0.12 : -0.12));
    F(d, 0, Q, E, WL - Q + 1, wall); F(d, 0, Q, E, 2, shade(wall, 0.22)); F(d, 0, WL - 2, E, 3, shade(wall, -0.45)); F(d, E - 1, Q, 1, WL - Q + 1, shade(wall, -0.4));
    for (let x = 0; x < E; x += 18) { F(d, x, Q + 2, 1, 6, shade(wall, -0.25)); if (x + 11 < E) { F(d, x + 7, Q + 2, 4, 6, '#26292d'); F(d, x + 7, Q + 2, 1, 6, '#4a4f55'); } }
    for (let x = 12; x < E - 4; x += 36) { F(d, x, Q - 3, 3, 3, '#2c3035'); F(d, x - 1, Q - 3, 5, 1, '#464c53'); }
    // Dessus : les entrepôts, ce que le port exporte le plus, puis des conteneurs jusqu'au bout.
    const yb = Q - 9, top = Object.entries(P.exp).sort((a, b) => b[1] - a[1]).map(([g]) => g).filter((g) => PILES[g]), kinds = [...new Set(top.map((g) => PILES[g]))].slice(0, 2);
    let x = sheds(d, 4, yb, P.size > 3 ? 3 : 2, look.shed[0], look.shed[1], Math.round(seed));
    const boxes = P.terminals.includes('conteneurs');
    for (const kind of kinds) if (x + (boxes ? 130 : 80) < E) x = pile(d, kind, x, yb, Math.round(seed));
    if (boxes) stacks(d, x + 2, yb, Math.max(0, Math.floor((E - x - 18) / 14)), P.size + 1, Math.round(seed));
    for (let a = 60; a < E - 10; a += 84) { const h = 40; F(d, a, Q - 6 - h, 1, h, '#5d6468'); F(d, a - 3, Q - 7 - h, 7, 1, '#4a5054'); F(d, a - 4, Q - 6 - h, 3, 1, '#e8e2cc', 1, '#ffe9b0'); F(d, a + 2, Q - 6 - h, 3, 1, '#e8e2cc', 1, '#ffe9b0'); this.lamps.push([a, Q - 5 - h, h + 24]); }
    // Les grues, sauf dans un port qui ne charge que des liquides. Une benne pour le vrac, un palonnier pour les boîtes.
    const bulk = grabFor(top[0]), n = (boxes || bulk) && !(own && NO_CRANE(own)) ? CRANES[P.size] : 0;
    this.kc = Math.max(0.6, Math.min(1, (Q - 4) / 108)); this.grab = bulk;
    if (own) { const a = sheetShip(this.app.state, own, W, H), from = (W - a.w) / 2 + a.w * 0.28; this.cranes = Array.from({ length: n }, (_, i) => Math.round(from + (a.w * 0.62 * (i + 0.5)) / n - 18 * this.kc)); }
    else { const from = Math.min(E - 60, 118); this.cranes = Array.from({ length: n }, (_, i) => Math.round(from + ((E - 48 - from) * (i + 0.7)) / n)); }
    for (const c of this.cranes) gantryCrane(d, c, Q - 2, look.crane, this.kc);
  }
  breakwater(d, bx, HZ, W) {
    F(d, bx - 12, HZ + 5, W - bx + 14, 5, '#6d6a63', 0.86);
    for (let x = bx - 14; x < W; x += 4) { const h = 2 + Math.floor(R(x) * 3); F(d, x, HZ + 6 - h, 5, h + 5, R(x * 3) > 0.5 ? '#7d7a72' : '#5d5a55', 0.86); }
    for (const [y, h, c] of [[22, 26, '#f1ece0'], [16, 5, '#c2413a'], [6, 5, '#c2413a']]) F(d, bx - 4, HZ - y, 6, h, c, 0.88);
    F(d, bx - 5, HZ - 23, 8, 1, '#3a4148', 0.88); F(d, bx - 3, HZ - 27, 4, 4, '#ffe9a8', 0.88, '#fff2b8'); F(d, bx - 3, HZ - 29, 4, 2, '#c2413a', 0.88);
    this.beacon = [bx - 1, HZ - 25];
  }
  // Les navires à quai : les vrais, les vôtres d'abord, autant qu'il en tient.
  berth(st) {
    const { app, port, E, own } = this, { state } = app;
    if (own) { const a = sheetShip(state, own, st.W, st.H); this.ships = [{ a, x: Math.round(st.W * 0.5 - a.w * 0.5), s: own }]; this.grab = grabFor(own.cargo?.good); return; }
    const me = app.ui.activeCompany, { W } = st;
    const here = state.ships.filter((s) => s.port === port && s.status !== 'sea').sort((a, b) => (b.owner === me) - (a.owner === me)), len = (s) => W * (0.3 + (metres(s) / 400) * 0.42), out = [];
    let room = E - 14, list = here.slice(0, 4), sum = () => list.reduce((n, s) => n + len(s) + 12, 0);
    while (list.length > 1 && sum() * 0.55 > room) list = list.slice(0, -1);
    const f = Math.min(1, room / Math.max(1, sum()));
    let x = 8;
    for (const s of list) { const a = fittedShip(state, s, len(s) * f, this.WL - 1); out.push({ a, x, s }); x += a.w + 12; }
    this.ships = out; this.sig = here.map((s) => `${s.id}${s.name}${s.condition | 0}${s.cargo ? 1 : 0}`).join();
  }
  read(st, dt, hourAt) {
    const { app, port, was } = this, { state } = app, P = PORTS[port], soft = (k, v) => (was[k] = was[k] == null || !dt ? v : was[k] + (v - was[k]) * Math.min(1, dt * 1.6));
    const storm = soft('storm', clamp01((weatherAt(state, P.lon, P.lat).force - 5) / 5)), day = Math.floor(state.t / 24) % 365, winter = day > 334 || day < 80, drift = rnd(Math.floor(state.t / 72) * 31 + Math.round(P.lon));
    const shut = !!P.ice && !iceOpen(state, port), cold = Math.abs(P.lat) > 58; // pris par les glaces ; port du grand Nord
    this.ice = soft('ice', shut ? 1 : 0); this.storm = storm;
    Object.assign(st.env, { hour: hourAt(P.lon, P.lat, state.t), cover: soft('cover', lerp(0.1 + drift * 0.5, 0.97, storm)), rain: storm > 0.15 ? storm : 0, snow: shut ? 0.35 : 0, white: shut || (cold && winter) ? 1 : 0, fog: 0.02, wind: 0.25 + storm * 0.7, wave: 1 + storm * 0.7, swell: 0, gloom: storm * 0.25, flash: 0, aurora: P.lat > 58 && !iceOpen(state, 'nsr') ? 1 : 0 });
  }
  frame(st, dt, hourAt) {
    const stale = !this.layer || this.layer.w !== st.W || this.layer.h !== st.H;
    if (stale) this.build(st);
    if (stale || Math.abs(st.t - this.shipsAt) > 1) { this.shipsAt = st.t; this.berth(st); }
    this.read(st, dt, hourAt);
    const { HZ, WL, Q, E, k, port, ships, own } = this, { W, H, t, env } = st, d = st.scene, n = nightAt(env.hour), lit = clamp01(n + env.rain * 0.4 + this.storm * 0.3), size = PORTS[port].size;
    env.glow = lit;
    this.bolt(st);
    st.cam = 0; st.begin();
    d.img(this.back, 0, 0);
    // Un cargo du monde passe au large dans les grands ports (coque neutre, sans nom : ce n'est le navire de personne ici).
    const pass = ((t * 3 + size * 60) % 900) - 40; // une traversée sur trois minutes et plus : le monument reste visible
    if (!own && size > 2 && this.ice < 0.5 && pass < W - E + 60) { const far = shipOf('panamax', { style: shipStyle(), len: 40 * k + 14, laden: true, color: '#2c3e50', logo: '', name: '', seed: 'far', wear: 0.2, dmg: 0 }); d.g.globalAlpha = 0.74; d.img(far.d, Math.round(E + pass - far.w), HZ + 2 - far.h); d.g.globalAlpha = 1; }
    d.img(this.layer, 0, 0);
    // Camions sur le quai ; un navire amarré cache leurs phares (sinon on dirait les étincelles d'un chantier).
    const hidden = (x) => ships.some((o) => x > o.x - 22 && x < o.x + o.a.w + 22);
    for (let i = 0; i < Math.min(3, size - 1); i++) {
      const v = i % 2 ? -1 : 1, x = ((((t * 15 * v + i * 170) % (E + 60)) + E + 60) % (E + 60)) - 40, y = Q - 4 - (i % 2) * 3;
      if (x > E - 26) continue;
      const c = ['#c8443c', '#e0e4e6', '#2f6fa8'][i];
      box(d, x + (v > 0 ? 0 : 6), y - 7, BOX[(i * 3 + Math.floor(t / 25)) % BOX.length]); F(d, x + (v > 0 ? 14 : 0), y - 6, 5, 5, c); F(d, x + (v > 0 ? 16 : 1), y - 5, 2, 2, '#2d4456'); F(d, x, y - 2, 19, 1, '#24282c');
      for (const a of [2, 5, 15]) F(d, x + a, y - 1, 2, 2, '#16181b');
      if (lit > 0.1 && !hidden(x + (v > 0 ? 24 : -5))) st.light(x + (v > 0 ? 24 : -5), y - 3, 18, [0.9 * lit, 0.85 * lit, 0.65 * lit], 1);
    }
    if (own) this.work(st, d, lit); // derrière lui : la charge descend dans la cale, jamais devant sa coque
    ships.forEach((o, i) => {
      const { a, x } = o, y = WL + 1 - a.h + Math.round(Math.sin(t * 0.7 + i * 2) * 0.6);
      d.img(a.d, x, y);
      if (a.fun && o.s.status === 'port') puffs(d, x + a.fun[0], y + a.fun[1], t, { n: 8, dx: (14 + env.wind * 46) * k, dy: -20 * k, r1: 5 * k, seed: i + 1 });
      for (const [x0, y0, x1] of [[x + a.bow - 3, y + a.h * 0.62, x + a.bow + 12], [x + a.stern + 2, y + a.h * 0.7, x - 5]]) L(d, x0, y0, Math.max(1, x1), Q - 1, '#cfc7b0'); // amarres
      if (lit > 0.05) { st.light(x + a.top[0], y + a.top[1] + 2, 32 * k + 6, [0.5 * lit, 0.42 * lit, 0.26 * lit], 1); st.light(x + a.bow - 6, y + a.h * 0.3, 20 * k + 4, [0.5 * lit, 0.5 * lit, 0.45 * lit], 1); }
    });
    if (!own) this.work(st, d, lit);
    st.refl.img(d, 0, 0, { flip: WL + 0.5 });
    if (this.ice > 0.02) this.floes(d, t, W, H);
    else if (!own) this.tug(st, d, t, lit); // il cacherait le navire de la fiche
    if (n < 0.7 && env.rain < 0.5) this.gulls(d, t, W);
    if (lit > 0.05) {
      if (floodlit(port)) for (const a of [-26, 0, 26]) st.light(this.mark + a * k, HZ - this.high * 0.6, 46 * k, [0.5 * n, 0.4 * n, 0.26 * n], 1);
      for (const [x, y, r] of this.lamps) st.light(x, y, r, [lit, 0.7 * lit, 0.36 * lit], 0);
      const a = Math.max(0, Math.cos(t * 1.1)) ** 10 + 0.25;
      if (!own) st.light(this.beacon[0], this.beacon[1], 12 + a * 30, [1.1 * lit * a, lit * a, 0.7 * lit * a], 1);
    }
    st.end({ HZ, WL, ...this.lights(env.hour, W) });
  }
  // Un éclair, sous une vraie tempête.
  bolt({ t, env }) { if (this.storm > 0.6) env.flash = rnd(Math.floor(t * 1.4)) > 0.7 ? Math.exp(-((t * 1.4) % 1) * 7) * 0.45 : 0; }
  // Le soleil et la lune à cette heure.
  lights(h, W) {
    const { HZ, k } = this, up = clamp01((h - 5.6) / 14.2), q = ((h + 5) % 24) / 11;
    return {
      sun: h > 5.4 && h < 20.3 ? [W * (0.06 + 0.86 * up), HZ + 6 - Math.sin(up * Math.PI) * HZ * 0.84, 10 * k] : [0, 0, 0],
      moon: h > 19.6 || h < 5.2 ? [W * (0.95 - 0.55 * q), HZ * 0.75 - Math.sin(clamp01(q) * Math.PI) * HZ * 0.52, 8 * k] : [0, 0, 0],
    };
  }
  gulls(d, t, W) {
    for (let i = 0; i < 6; i++) { const x = ((t * (7 + (i % 3) * 2) + i * 131) % (W + 60)) - 30, y = this.HZ * (0.18 + rnd(i) * 0.5) + Math.sin(t * 0.8 + i * 2) * 5, f = Math.sin(t * 7 + i * 1.7) > 0 ? 1 : 0; F(d, x, y, 2, 1, '#f4f4ee'); F(d, x - 3, y - f, 3, 1, '#eceee9'); F(d, x + 2, y - f, 3, 1, '#d8dcd8'); }
  }
  // Les glaces d'un port pris, sur la largeur W de l'eau.
  floes(d, t, W, H) {
    const { WL } = this;
    for (let i = 0; i < 40; i++) { const u = R(i * 3), y = WL + 2 + u * (H - WL - 2), w = 5 + R(i) * 22 * (0.4 + u), x = R(i * 7) * (W + 20) - 10 + Math.sin(t * 0.15 + i) * 2; if (R(i * 11) < this.ice) { F(d, x, y, w, 2, '#eaf2f8'); F(d, x + 1, y + 2, w - 1, 1, '#9db8cc'); } }
  }
  // Les grues travaillent : une charge toutes les quelques secondes, tant qu'un navire est dessous. Sur la fiche d'un navire :
  // seulement pendant son chargement (la charge descend) ou son déchargement (elle remonte).
  work(st, d, lit) {
    const { Q, WL, kc, grab, own } = this, { t } = st, T = 9, unload = own?.busyWhat === 'déchargement', idle = own && !unload && own.busyWhat !== 'chargement';
    this.cranes.forEach((x, i) => {
      const X = x + Math.round(18 * kc), top = Q - Math.round(62 * kc), busy = !idle && this.ships.some((o) => X > o.x + 6 && X < o.x + o.a.w - 6), u = ((t + i * 4.3) % (T * 2)) / T;
      const down = busy && u < 1 ? Math.min(1, Math.sin(u * Math.PI) * 1.25) : 0, y = Math.round(top + (WL - 24 - top) * down), full = busy && (unload ? u > 0.5 && u < 1 : u < 0.5), c = BOX[(Math.floor((t + i * 4.3) / (T * 2)) * 3 + i) % BOX.length];
      if (grab) { L(d, X - 2, top, X - 2, y, '#33383e'); L(d, X + 2, top, X + 2, y, '#33383e'); F(d, X - 5, y, 11, 3, '#4b5157'); F(d, X - 6, y + 3, 6, 4, '#3a4046'); F(d, X + 1, y + 3, 6, 4, '#3a4046'); if (full) F(d, X - 4, y + 2, 9, 4, grab); }
      else { L(d, X - 5, top, X - 5, y, '#33383e'); L(d, X + 5, top, X + 5, y, '#33383e'); F(d, X - 7, y, 15, 2, '#e8b93a'); if (full) box(d, X - 6, y + 2, c); }
      if (lit > 0.05 && busy) st.light(X, top + 4, 74 * kc, [lit, 0.93 * lit, 0.74 * lit], 0);
      if (lit > 0.05 && Math.sin(t * 2.4) > 0.2) st.light(X, Q - Math.round(108 * kc), 9, [1.1 * lit, 0.12 * lit, 0.08 * lit], 1);
    });
  }
  // Un remorqueur traverse devant nous, avec son reflet.
  tug(st, d, t, lit) {
    const { W, H } = st, x = Math.round(((t * 12) % (W + 260)) - 130), y = H - 9, bob = Math.round(Math.sin(t * 0.7 + 6) * 0.6);
    for (const s of [1, -1]) {
      const o = s > 0 ? d : st.refl, Y = y + (s > 0 ? bob : 0), P = (a, b, w, h, c, e) => F(o, x + a, s > 0 ? Y - b - h : Y + b, w, h, c, 1, e);
      P(1, 0, 38, 3, '#22262b'); P(0, 3, 40, 3, '#22262b'); P(0, 6, 41, 1, '#e8b93a'); P(28, 7, 13, 3, '#22262b'); P(28, 10, 14, 1, '#e8b93a'); P(12, 7, 17, 7, '#f0ead9'); P(12, 13, 17, 1, '#cfc7b0');
      for (const a of [14, 18, 22]) P(a, 9, 2, 2, '#38526a', '#ffdf98');
      P(17, 14, 11, 7, '#f0ead9'); P(18, 16, 9, 3, '#38526a', '#ffe7a8'); P(16, 21, 13, 1, '#c2413a'); P(22, 22, 1, 8, '#5d6468'); P(20, 27, 5, 1, '#5d6468'); P(9, 8, 5, 12, '#c2413a'); P(9, 18, 5, 2, '#22262b'); P(9, 14, 5, 2, '#f0ead9');
      for (const a of [2, 8, 14, 20, 26, 32]) P(a, 2, 3, 3, '#3a3f45');
    }
    puffs(d, x + 11, y - 21, t, { n: 8, dx: -26, dy: -16, r1: 4, seed: 7 });
    for (let i = 0; i < 26; i++) if (rnd(i * 3 + Math.floor(t * 7)) > i / 26) F(d, x - 4 - i * 2.6, y + Math.round(rnd(i + Math.floor(t * 5)) * 2), 2, 1, '#e8f1f3');
    F(d, x + 38, y - 1, 4, 2, '#eef6f7');
    if (lit > 0.05) st.light(x + 24, y - 20, 26, [0.9 * lit, 0.8 * lit, 0.5 * lit], 1);
  }
}
