// Le dessin de la course de l'été (fenêtre du Trident, ui/summerstage.js) : le théâtre du film de juin reste ouvert sur la baie, et le
// classement s'y joue. Chaque compagnie est un de ses navires, en route vers le trident. Le premier est là où en est l'été : ce qu'il lui
// reste d'eau, ce sont les jours qui restent ; les autres le suivent à proportion de leur compte.
import { bank, dark, grad, lite, orb, path, shine, starry, vessel, sail, foam, rim } from './bigfilm.js';
import { HUE, INK, R, hash, keep, mix, clamp01 } from './tridentkit.js';
import { CLOTH } from './tridentfilm.js';
import { sparkle } from './tridentstage.js';
import { drawTrident } from './trident.js';
import { disc } from './tridentbay.js';
import { artKey } from './futureships.js';
import { metres } from './livingsea.js';
import { shipsOf } from '../sim/core.js';
import { nextFrame } from './pace.js';
import { animationsOn } from './motion.js';
import { h } from './dom.js';

export const PX = 1.5; // un gros pixel, en pixels d'écran
const SIG = ['#2c6fbb', '#f2cf4a', '#f4f4f4', '#d0392b', '#2c6fbb', '#f4f4f4', '#f2cf4a', '#1f2a44'];
const SKY = ['#160f33', '#2a1848', '#54295a', '#9c3e5c', '#db6a43', '#f7ae4d', '#fee597'], SEA = ['#d2745a', '#9a4a5e', '#5f3358', '#3a2148', '#241536'];

function waters(g, t, x0, x1, y0, y1) {
  const W = x1 - x0; g.drawImage(grad(SEA, W, y1 - y0, 0.8), x0, y0);
  for (let i = 0; i < 210; i++) { const k = ((hash(i, 21) % 1000) / 1000) ** 1.25, w = 3 + (hash(i, 23) % 9) * (0.6 + k * 2), x = x0 + ((hash(i, 22) % (W + 80)) + t * (3 + k * 9) * (i % 2 ? 1 : -0.6) + 9e3) % (W + 80) - 40; R(g, x, y0 + 1 + k * (y1 - y0 - 2), w, 1, ['#ffd890', '#f0965a', '#b8567a'][i % 3]); }
}
function drape(g, t, side, w, W, hem, c) {
  const T = keep(`race-fold${c}`, () => [dark(c, 0.26), dark(c, 0.42), dark(c, 0.62), dark(c, 0.84), c]), n = Math.max(3, w / 9);
  for (let x = 0; x < w; x++) {
    const u = x / w, X = side > 0 ? W - 1 - x : x, q = Math.sin(u * n + Math.sin(u * 7) * 1.1 + t * 0.6 * u) * 0.5 + 0.5, cut = u > 0.7 ? ((u - 0.7) / 0.3) ** 2 * 46 : 0, b = hem + Math.sin(u * n + 1) * 3 + Math.sin(t * 1.3 + u * 6) * 1.6 * u - cut;
    R(g, X, 0, 1, b, T[Math.max(0, Math.min(4, Math.floor(q * 4.6)))]); R(g, X, b - 7, 1, 2, '#e8b84a'); R(g, X, b - 4, 1, 4 + (x % 3 ? 2 : 0), x % 2 ? '#c8922c' : '#8a5c18');
  }
}
function garland(g, t, W) {
  const n = 4, seg = W / n;
  for (let s = 0; s < n; s++) { const x0 = s * seg, m = Math.round(seg / 21), sag = s % 2 ? 17 : 24;
    for (let i = 0; i < m; i++) { const u = (i + 0.5) / m, x = x0 + seg * u, y = 2 + Math.sin(u * Math.PI) * sag, f = Math.sin(t * 3.4 + i * 0.9 + s) * 1.6, c = SIG[(i + s * 3) % 8], c2 = SIG[(i + s * 3 + 3) % 8], band = i % 3 === 1;
      R(g, x - 11, y, 22, 1, '#2a1a12'); for (let j = 0; j < 17; j++) { const w = 15 - j * 0.85, k = band && j > 4 && j < 10 ? c2 : c; R(g, x - w / 2 + f * (j / 17), y + 1 + j, w, 1, j < 1 ? dark(c, 0.7) : k); if (w > 5) R(g, x + w / 2 - 3 + f * (j / 17), y + 1 + j, 3, 1, dark(k, 0.75)); } } }
}
// Le grand pavois : n fanions à la couleur de la compagnie, de l'étrave au mât puis à la poupe.
function dressed(g, t, v, bx, wl, n, c) {
  const len = v.len, top = Math.min(v.top, v.bridge ? v.bridge.y : v.top) - 9, A = [3, v.deck(1) - 9], M = [-len * 0.5, Math.min(top, -24) - 7], B = [-len - 3, v.deck(0) - 11], all = Math.min(MOST, n); if (!all) return;
  const at = (q) => { const a = q < 0.52 ? [A, M, q / 0.52] : [M, B, (q - 0.52) / 0.48], u = a[2]; return [bx + mix(a[0][0], a[1][0], u), wl + mix(a[0][1], a[1][1], u) + Math.sin(u * Math.PI) * 3]; };
  for (let i = 0; i <= 60; i++) { const [x, y] = at(i / 60); R(g, x, y, 1, 1, '#2a1a12'); }
  const w = Math.min(10, Math.floor((len + 6) / all) - 1);
  for (let i = 0; i < all; i++) { const [x, y] = at((i + 0.5) / all), f = Math.round(Math.sin(t * 5 + i * 1.3)); for (let j = 0; j < w; j++) { const k = Math.max(1, Math.round((1 - j / w) * w)); R(g, x - k / 2 - 1 + f * (j / w), y + 1 + j, k + 2, 1, INK); R(g, x - k / 2 + f * (j / w), y + 1 + j, k, 1, j < w * 0.3 ? lite(c, 0.25) : c); } R(g, x - w / 2, y, w, 1, INK); }
}
// La mallette de Viktor, au-dessus du navire qui la porte.
function briefcase(g, x, y) {
  x = Math.round(x); y = Math.round(y); R(g, x - 4, y - 4, 8, 5, INK); R(g, x - 2, y - 2, 4, 3, '#f7ae4d');
  R(g, x - 11, y, 22, 15, INK); R(g, x - 10, y + 1, 20, 13, '#8a5228'); R(g, x - 10, y + 1, 20, 3, '#c07c40'); R(g, x - 10, y + 7, 20, 1, '#4a2810'); for (const d of [-6, 4]) R(g, x + d, y + 6, 2, 3, '#ffe9a0');
}
const flagship = (state, c) => shipsOf(state, c.id).filter((s) => !s.lent).sort((a, b) => metres(b) - metres(a) || a.id - b.id)[0];
function hullOf(c, s, len) {
  const type = s?.type || 'caboteur', art = s ? artKey(s.type, s.gen, s.opts, s.look, s.paint) : type, k = clamp01((metres({ type }) - 80) / 300), L = Math.round(len * mix(0.72, 1.08, k));
  return keep(`race|${type}|${art}|${c.color}|${c.logo}|${L}`, () => vessel({ color: c.color, logo: c.logo }, 0, L, { name: false, fit: false, wear: 0.1, ship: { type, art, name: '', wear: 0.1, dmg: 0, laden: true, seed: `r${c.id}` } }));
}
const LANES = { 1: 76, 2: 76, 3: 62 }, LANE = 52, MOST = 24; // l'écart entre deux navires, selon le nombre de lignes ; fanions sur un navire
// rows, du premier au dernier : { ships : [{ c, ship }] (sans navire, le plus grand de la compagnie), k : sa part du compte du premier, at : où il
// en est s'il ne suit pas l'été, n : ses fanions, me, bag : le numéro du navire qui porte la mallette }. f : où en est l'été (0 le 1er juin, 1 le 31 août). buoys : des bouées
// du premier au trident. Rend le dessin, et de quoi poser les plaques : sea, la hauteur de mer laissée libre au-dessus des écriteaux.
export function raceScene(state, { host, rows, f, buoys = true, W = 827 }) {
  const n = rows.length, lane = LANES[n] || LANE, HZ = 112, top = 144 + Math.round(lane * 0.62), sea = top + lane * (n - 1) + Math.round(lane * 0.4), H = sea + 170, hue = CLOTH[host] || HUE[host], X0 = 232, X1 = W - 222, TX = W - 106, TY = sea, sun = Math.round(HZ + mix(-44, 24, f));
  const ships = rows.map((r, i) => {
    const two = r.ships.length > 1, hulls = r.ships.map(({ c, ship }) => ({ c, v: hullOf(c, ship || flagship(state, c), two ? 84 : 122), bag: r.bag != null && ship?.id === r.bag })), long = hulls.reduce((a, x) => a + x.v.len + 12, -12);
    const x = Math.round(mix(X0 + long, X1 - (r.ships[0].ship?.type === 'voilier' ? 32 : 0), clamp01(r.at ?? r.k * f))); let back = x; // le beaupré du voilier dépasse : sa place devant
    for (const h1 of hulls) { h1.x = back; back -= h1.v.len + 12; }
    return { ...r, hulls, x, y: top + lane * i, go: (r.at ?? r.k) > 0 };
  });
  const cv = h('canvas', { width: W, height: H, 'aria-hidden': 'true', style: { width: `${W * PX}px`, height: `${H * PX}px` } }), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  const draw = (t) => {
    g.drawImage(grad(SKY, W, HZ, 1.15), 0, 0); starry(g, t, 50, W, 50);
    for (const [s, w, hh, x, y, v] of [[1, 300, 46, 120, 56, 1.4], [4, 260, 40, 420, 46, -1], [7, 200, 34, 620, 66, 1.7]]) g.drawImage(bank(s, w, hh, ['#ffd08a', '#c8607a', '#7a3a6a', '#4a2458'], { below: true }), Math.round((((x + t * v) % (W + 300)) + W + 300) % (W + 300) - 200), y);
    orb(g, TX, sun, 46, '#fff0c0', '#ffd98a'); shine(g, TX, HZ - 10, 230, 90, '#ffb050', 0.5);
    waters(g, t, 0, W, HZ, H); path(g, t, TX, HZ + 1, H, 40, 120, ['#fff5cf', '#ffd98a', '#f7ae4d'], 0.5, 3);
    ships.forEach((s, i) => {
      const y = s.y + Math.round(Math.sin(t * 0.9 + i * 2) * 0.8);
      if (i === 0 && s.go && buoys) for (let x = s.x + 16; x < X1 + 56; x += 11) { const b = Math.round(Math.sin(t * 1.4 + x) * 0.7); R(g, x - 1, y + b - 1, 4, 4, INK); R(g, x, y + b, 2, 2, '#ffe9a0'); }
      if (s.me) { g.globalAlpha = 0.5; R(g, X0 - 8, y + 3, s.x - X0 + 26, 1, '#ffe9a0'); g.globalAlpha = 1; }
      for (const hull of [...s.hulls].reverse()) { // les fanions sur celui de tête
        const { v, x, c, bag } = hull;
        sail(g, v, x, y, { img: rim(v.img, v.key, '#ffe0a8') });
        if (s.go) foam(g, t + i, x, y, v.len, '#ffe8cc', 0.55); else for (let k = 0; k < v.len / 4; k++) if (hash(k, Math.floor(t * 3)) % 3) R(g, x - k * 4, y + 1, 3, 1, '#ffe8cc');
        if (hull === s.hulls[0]) dressed(g, t + i, v, x, y, s.n || 0, c.color);
        if (bag) briefcase(g, x - v.len / 2, y + Math.min(v.top, -18) - 20 + Math.round(Math.sin(t * 2)));
      }
    });
    // Le trident sur son estrade, au bout de la course.
    g.drawImage(disc('#120b1e', 92, 34), TX - 92, TY - 8); g.drawImage(disc('#3a2214', 90, 30), TX - 90, TY - 4); g.drawImage(disc('#e8b84a', 90, 30), TX - 90, TY - 10); g.drawImage(disc('#6a4226', 88, 28), TX - 88, TY - 9); g.drawImage(disc(dark(hue, 0.7), 66, 20), TX - 66, TY - 6);
    shine(g, TX, TY - 90, 76, 110, '#ffe0a0', 0.5); const th = Math.min(206, TY - 22); drawTrident(g, TX, TY + 6, th, { host, base: true, glint: Math.sin(t * 0.5) * 1.1, turn: Math.sin(t * 0.35) * 0.12 }); sparkle(g, t, TX, TY - th * 0.68, 34, 50, 4);
    drape(g, t, -1, 122, W, sea + 26, hue); drape(g, t, 1, 18, W, sea + 26, hue); garland(g, t, W);
  };
  // L'heure de la page : refaite après un clic, la mer continue où elle en était.
  const at = (now) => (animationsOn() ? (now / 1000) % 1200 : 2.2); let last = at(performance.now()); draw(last); let shown = false;
  const loop = (now) => { if (!cv.isConnected && shown) return; shown ||= cv.isConnected; const t = at(now); if (animationsOn() && Math.abs(t - last) > 1 / 15) { last = t; draw(t); } nextFrame(loop); };
  nextFrame(loop);
  return { cv, sea, X1, ships };
}
