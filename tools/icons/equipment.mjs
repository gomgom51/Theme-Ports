// Images des équipements (onglet Chantier du navire) en pixel fin, dans un cadre de laiton : de petites scènes à bord,
// comme les navires et les showrooms (choix du propriétaire, 2026-12-13 : « c'est de l'équipement sur le navire, déjà
// présenté ainsi : plus cohérent et plus lisible »). Pas de cadenas (🔒 = « verrouillé » dans l'interface).
// Grille de 48 × 48 pixels ; les objets sont peints sur un calque, cernés d'encre, puis posés sur le fond.
// Écrit un SVG par équipement dans web/img/equipement/ : node tools/icons/equipment.mjs
import fs from 'fs';
import path from 'path';

const N = 48;
const INK = '#1c2a33';
const LAITON = ['#8f6a22', '#c9a04a', '#f0d48a'];
class Grid {
  constructor() { this.p = Array.from({ length: N * N }, () => null); }
  px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) this.p[y * N + x] = c; return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < N && y < N ? this.p[y * N + x] : null; }
  rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.px(i, j, c); return this; }
  // Polygone : un pixel est peint si son centre est dedans.
  poly(pts, c) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const X = i + 0.5, Y = j + 0.5; let ins = false;
      for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
        const [xa, ya] = pts[a], [xb, yb] = pts[b];
        if ((ya > Y) !== (yb > Y) && X < ((xb - xa) * (Y - ya)) / (yb - ya) + xa) ins = !ins;
      }
      if (ins) this.px(i, j, c);
    }
    return this;
  }
  disc(cx, cy, r, c) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 <= r * r) this.px(i, j, c); return this; }
  ring(cx, cy, r0, r1, c) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = (i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2; if (d <= r1 * r1 && d >= r0 * r0) this.px(i, j, c); } return this; }
  line(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let k = 0; k <= n; k++) this.px(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, c);
    return this;
  }
  // Calque d'objet : cerné d'encre puis posé sur le fond.
  put(layer, ink = INK) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (layer.get(i, j)) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => layer.get(i + dx, j + dy) && layer.get(i + dx, j + dy) !== 'none')) this.px(i, j, ink);
    }
    for (let k = 0; k < N * N; k++) if (layer.p[k] && layer.p[k] !== 'none') this.p[k] = layer.p[k];
    return this;
  }
  // Le dessin, cerné d'un filet d'encre et d'un cadre de laiton (54 unités : 2 pixels d'écran par pixel à 108 px).
  svg() {
    // Un chemin par couleur, fait des suites de pixels de chaque ligne.
    const runs = {};
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const c = this.p[j * N + i]; if (!c) continue;
      let w = 1; while (i + w < N && this.p[j * N + i + w] === c) w++;
      runs[c] = (runs[c] || '') + `M${i} ${j}h${w}v1h-${w}z`; i += w - 1;
    }
    const s = Object.entries(runs).map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join('');
    const cadre = `<rect x="-3" y="-3" width="54" height="54" rx="3" fill="${LAITON[1]}"/>` +
      `<path d="M-3 48V0Q-3 -3 0 -3H48L46.6 -1.6H-0.2Q-1.6 -1.6 -1.6 -0.2V46.6Z" fill="${LAITON[2]}"/>` +
      `<path d="M51 0V48Q51 51 48 51H0L1.4 49.6H48.2Q49.6 49.6 49.6 48.2V1.4Z" fill="${LAITON[0]}"/>` +
      `<rect x="-3" y="-3" width="54" height="54" rx="3" fill="none" stroke="${INK}" stroke-width="0.6"/>` +
      `<rect x="-1" y="-1" width="50" height="50" fill="${INK}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 54 54" width="108" height="108">${cadre}<g shape-rendering="crispEdges">${s}</g></svg>\n`;
  }
}
const P = {
  sky: '#a9d0e2', sky2: '#c7e2ee', sea: '#3f7fa6', sea2: '#2f6a8f', sea3: '#245777', foam: '#e6f2f7',
  hull: '#b3382c', hull2: '#7d241d', hull3: '#e0705f', navy: '#2b4d6e', navy2: '#1f3a55', navy3: '#5e7689',
  white: '#ece8dc', white2: '#c9c4b6', win: '#2b3a44', steel: '#8f9aa0', steel2: '#647078', steel3: '#c0c7ca',
  wall: '#56636c', wall2: '#46525a', wall3: '#6e7b83', floor: '#3a444b', floor2: '#2e363c',
  wood: '#a6582a', wood2: '#843f1a', wood3: '#c57944', kraft: '#c08a4f', kraft2: '#8a5a2b', kraft3: '#e2b77f', tape: '#7a4a22',
  olive: '#6f7f3c', olive2: '#45502a', olive3: '#9fb066', gun: '#2e383f', gun2: '#1f272d', gun3: '#56636c',
  red: '#c4362c', red2: '#872c28', red3: '#e0705f', yel: '#f2c230', spark: '#fde39a',
  bronze: '#d9a53a', bronze2: '#9c6a14', bronze3: '#f6d679', oil: '#1f1a17', oil2: '#3b2f26',
  ice: '#e4f2f9', ice2: '#b5d6e8', ice3: '#ffffff', icew: '#7fb0cc', snowsky: '#cfdde6', snowsky2: '#e3ecf1',
  dusk: '#2b3550', dusk2: '#3d4a6a', fog: '#9aa6b8', fog2: '#c3ccd8', cream: '#fbf3dc', amber: '#f0a63c', lcd: '#264a36', lcd2: '#7ed29a',
};
// Fonds.
function dehors(g, hz = 30) {
  g.rect(0, 0, N, hz, P.sky).rect(0, 0, N, 8, P.sky2).rect(0, hz, N, N - hz, P.sea).rect(0, hz + 8, N, N - hz - 8, P.sea2);
  [[3, hz + 3], [15, hz + 5], [27, hz + 2], [38, hz + 4], [8, hz + 10], [33, hz + 11]].forEach(([x, y]) => g.rect(x, y, 4, 1, P.foam));
  return g;
}
function cale(g, floorY = 38) {
  g.rect(0, 0, N, floorY, P.wall).rect(0, floorY, N, N - floorY, P.floor).rect(0, floorY, N, 1, P.floor2);
  for (let x = 0; x < N; x += 12) g.rect(x, 0, 1, floorY, P.wall2);
  for (let x = 4; x < N; x += 12) [5, 18, 31].forEach((y) => g.px(x, y, P.wall3).px(x + 4, y, P.wall3));
  for (let x = 2; x < N; x += 8) g.rect(x, floorY + 4, 4, 1, P.floor2);
  return g;
}

const D = {};
// Protection anti-pirates : la citadelle (porte blindée), les barbelés sur la lisse, la lance à eau.
D.protection = () => {
  const g = dehors(new Grid(), 36);
  const o = new Grid();
  o.rect(0, 29, N, 9, P.hull).rect(0, 34, N, 4, P.hull2).rect(0, 29, N, 1, P.white);
  o.rect(3, 9, 22, 20, P.white).rect(19, 9, 6, 20, P.white2);
  for (let x = 5; x < 23; x += 4) o.rect(x, 12, 2, 2, P.win);
  o.rect(12, 3, 1, 6, INK).rect(9, 4, 7, 1, INK);
  o.rect(7, 16, 9, 13, P.steel).rect(14, 16, 2, 13, P.steel2);
  for (let x = 7; x < 16; x += 2) o.px(x, 15, P.yel).px(x + 1, 15, INK);
  o.rect(9, 20, 4, 4, P.bronze).rect(10, 21, 2, 2, P.steel2);
  [[8, 17], [8, 27], [14, 17], [14, 27]].forEach(([x, y]) => o.px(x, y, P.steel3));
  g.put(o);
  // Barbelés : spires et pointes sur la lisse, de la citadelle à la proue.
  g.rect(25, 28, 23, 1, P.steel2);
  for (let x = 27; x < 47; x += 4) {
    g.ring(x + 1.5, 24.5, 1.6, 2.7, P.steel3);
    g.px(x + 1, 21, INK).px(x + 4, 23, INK).px(x - 1, 26, INK);
  }
  // Lance à eau : affût et jet.
  g.rect(42, 19, 3, 3, P.red2).px(43, 18, INK);
  [[45, 17], [46, 16], [47, 16]].forEach(([x, y]) => g.px(x, y, P.foam));
  return g;
};
// Gardes armés : casque et fusil posés sur une caisse au bastingage, la mer derrière.
D.gardes = () => {
  const g = dehors(new Grid(), 24);
  for (let y = 34; y < N; y++) g.rect(0, y, N, 1, y % 4 === 1 ? P.wood2 : P.wood);
  g.rect(0, 34, N, 1, P.wood3);
  const rail = new Grid();
  rail.rect(0, 22, N, 2, P.white).rect(0, 29, N, 1, P.white2);
  [2, 15, 28, 41].forEach((x) => rail.rect(x, 22, 2, 12, P.white2));
  g.put(rail);
  const o = new Grid();
  o.rect(6, 31, 20, 12, P.wood).rect(6, 31, 20, 1, P.wood3).rect(21, 31, 5, 12, P.wood2).line(7, 32, 24, 41, P.wood2).line(24, 32, 7, 41, P.wood2);
  // Casque.
  o.poly([[8, 31], [8.5, 25], [12, 21.5], [17, 20.5], [22, 21.5], [25.5, 25], [26, 31]], P.olive);
  o.rect(5, 30, 24, 2, P.olive2).rect(19, 22, 6, 8, P.olive2).rect(11, 23, 3, 2, P.olive3).rect(10, 25, 2, 2, P.olive3);
  o.rect(9, 26, 16, 1, P.olive2);
  g.put(o);
  // Fusil appuyé contre la lisse.
  const f = new Grid();
  f.line(33, 42, 43, 13, P.gun).line(34, 42, 44, 13, P.gun).line(32, 44, 36, 34, P.wood).line(33, 44, 37, 34, P.wood).line(31, 44, 35, 35, P.wood2);
  f.rect(36, 31, 3, 4, P.gun2).rect(39, 26, 2, 2, P.gun3).px(44, 12, P.gun2);
  g.put(f);
  return g;
};
// Atelier de bord : établi et étau, extincteur rouge, outils au mur, étincelles de soudure.
D.atelier = () => {
  const g = cale(new Grid(), 40);
  // Panneau d'outils.
  const t = new Grid();
  t.rect(22, 5, 23, 14, P.wood3).rect(22, 5, 23, 1, P.wood);
  t.line(25, 8, 25, 16, P.steel).rect(24, 7, 3, 2, P.steel).rect(24, 16, 3, 2, P.steel);
  t.rect(30, 8, 6, 3, P.steel2).rect(32, 11, 2, 6, P.wood);
  t.line(39, 7, 42, 16, P.steel).rect(38, 6, 3, 2, P.steel).px(41, 17, P.steel);
  g.put(t);
  // Établi, étau, étincelles.
  const b = new Grid();
  b.rect(18, 28, 29, 3, P.wood).rect(18, 28, 29, 1, P.wood3).rect(20, 31, 2, 10, P.wood2).rect(43, 31, 2, 10, P.wood2);
  b.rect(27, 23, 9, 5, P.steel).rect(27, 23, 9, 1, P.steel3).rect(36, 24, 4, 2, P.steel2).rect(30, 20, 3, 3, P.steel2);
  g.put(b);
  [[22, 22], [20, 20], [24, 19], [19, 24], [23, 25]].forEach(([x, y]) => g.px(x, y, P.spark));
  g.px(21, 22, '#ffffff').px(22, 23, P.yel);
  // Extincteur.
  const e = new Grid();
  e.rect(6, 18, 9, 22, P.red).rect(12, 18, 3, 22, P.red2).rect(7, 20, 1, 16, P.red3).rect(7, 26, 7, 5, P.cream).rect(9, 28, 3, 1, P.red2);
  e.rect(8, 14, 5, 4, P.steel).rect(7, 12, 8, 2, P.gun).rect(4, 13, 3, 2, P.gun).rect(3, 15, 2, 8, P.gun);
  g.put(e);
  return g;
};
// Hélice et peinture économes : poupe, carène rouge lisse et brillante, hélice de bronze, filets d'eau.
D.economiseur = () => {
  const g = new Grid();
  g.rect(0, 0, N, 9, P.sky).rect(0, 9, N, 39, P.sea).rect(0, 22, N, 13, P.sea2).rect(0, 35, N, 13, P.sea3);
  for (let x = 0; x < N; x += 6) g.rect(x, 9, 3, 1, P.foam);
  const o = new Grid();
  o.poly([[0, 2], [24, 2], [24, 10], [26, 10], [25, 22], [21, 33], [0, 33]], P.hull);
  o.rect(0, 2, 24, 8, P.navy).rect(0, 8, 24, 2, P.navy2).rect(0, 28, 22, 5, P.hull2);
  o.rect(2, 13, 14, 1, P.hull3).rect(4, 19, 12, 1, P.hull3).rect(6, 25, 8, 1, P.hull3).rect(17, 12, 2, 1, '#ffffff');
  o.rect(24, 23, 6, 2, P.steel2).rect(37, 13, 4, 21, P.steel).rect(40, 13, 1, 21, P.steel2);
  g.put(o);
  const h = new Grid();
  const up = [[11, 2], [12, 4], [13, 5], [14, 6], [15, 7], [16, 7], [17, 6], [18, 6], [19, 5], [20, 4], [21, 3]];
  up.forEach(([y, w]) => { const x = 31.5 - w / 2 + (y < 16 ? 1 : 0); h.rect(Math.round(x), y, w, 1, P.bronze).px(Math.round(x) + w - 1, y, P.bronze2); });
  up.forEach(([y, w]) => { const yy = 47 - y, x = 31.5 - w / 2 - (yy > 31 ? 1 : 0); h.rect(Math.round(x), yy, w, 1, P.bronze).px(Math.round(x) + w - 1, yy, P.bronze2); });
  h.rect(31, 13, 1, 6, P.bronze3).rect(30, 29, 1, 5, P.bronze3);
  h.rect(29, 21, 6, 6, P.bronze2).rect(30, 22, 4, 4, P.bronze).px(30, 22, P.bronze3);
  g.put(h);
  [[42, 18, 5], [43, 23, 4], [42, 28, 5], [7, 38, 9], [15, 42, 7]].forEach(([x, y, w]) => g.rect(x, y, w, 1, P.foam));
  return g;
};
// Cachettes aménagées : dans la cale, une caisse ordinaire dont le double fond sort comme un tiroir plein de colis.
D.cachettes = () => {
  const g = cale(new Grid(), 38);
  const c = new Grid();
  c.rect(5, 8, 26, 24, P.wood).rect(5, 8, 26, 1, P.wood3).rect(25, 8, 6, 24, P.wood2);
  c.rect(5, 16, 26, 1, P.wood2).rect(5, 24, 26, 1, P.wood2).line(6, 9, 30, 31, P.wood2).line(30, 9, 6, 31, P.wood2);
  c.rect(5, 32, 26, 11, P.oil);
  g.put(c);
  const d = new Grid();
  d.rect(14, 36, 30, 9, P.wood).rect(14, 36, 30, 1, P.wood3).rect(38, 36, 6, 9, P.wood2).rect(26, 40, 7, 2, P.bronze);
  g.put(d);
  const k = new Grid();
  [[16, 28, 8, 8], [25, 26, 9, 10], [35, 29, 7, 7]].forEach(([x, y, w, h]) => {
    k.rect(x, y, w, h, P.kraft).rect(x + w - 2, y, 2, h, P.kraft2).rect(x, y, w, 1, P.kraft3);
    k.rect(x + Math.floor(w / 2), y, 1, h, P.tape).rect(x, y + Math.floor(h / 2), w, 1, P.tape);
  });
  g.put(k);
  return g;
};
// Transpondeur « discret » : l'antenne en haut du mât, ondes nettes à gauche, brouillées dans la brume à droite.
D.brouilleur = () => {
  const g = new Grid();
  g.rect(0, 0, N, N, P.dusk).rect(0, 30, N, 18, P.dusk2);
  const b = new Grid();
  b.disc(37, 20, 7, P.fog).disc(43, 25, 7, P.fog).disc(33, 27, 6, P.fog).disc(45, 15, 5, P.fog);
  b.disc(36, 18, 4, P.fog2).disc(43, 23, 4, P.fog2);
  for (let k = 0; k < N * N; k++) if (b.p[k]) g.p[k] = b.p[k];
  // Ondes : nettes à gauche, en pointillé à droite.
  g.ring(24, 14, 6, 7, P.cream).ring(24, 14, 11, 12, P.cream);
  for (let j = 0; j < N; j++) for (let i = 25; i < N; i++) if (g.get(i, j) === P.cream && (i + j) % 3) g.px(i, j, (i * 7 + j) % 5 ? P.fog : P.fog2);
  for (let j = 0; j < N; j++) for (let i = 0; i < 24; i++) if (g.get(i, j) === P.cream && j > 22) g.px(i, j, P.dusk);
  for (let j = 0; j < N; j++) for (let i = 25; i < N; i++) if (g.get(i, j) === P.cream && j > 22) g.px(i, j, P.dusk);
  const m = new Grid();
  m.rect(22, 17, 4, 31, P.white2).rect(22, 17, 1, 31, P.white).rect(15, 28, 18, 2, P.white2);
  m.rect(21, 12, 6, 5, P.steel).rect(21, 12, 6, 1, P.steel3).rect(22, 14, 3, 2, P.lcd).px(23, 14, P.lcd2).px(26, 14, P.amber);
  m.rect(23, 6, 2, 6, P.steel2).rect(23, 4, 2, 2, P.steel3);
  g.put(m);
  return g;
};
// Coque renforcée : un pétrolier coupé en travers dans la mer, deux coques, la cargaison dans celle du dedans.
D.double_coque = () => {
  const g = dehors(new Grid(), 24);
  const o = new Grid();
  o.poly([[4, 9], [44, 9], [44, 39], [38, 45], [10, 45], [4, 39]], P.navy);
  o.poly([[4, 24], [44, 24], [44, 39], [38, 45], [10, 45], [4, 39]], P.hull);
  o.rect(38, 9, 6, 15, P.navy2).poly([[38, 24], [44, 24], [44, 39], [38, 45]], P.hull2);
  o.rect(4, 24, 40, 1, P.cream).rect(6, 27, 1, 12, P.hull3).rect(6, 11, 1, 11, P.navy3);
  o.poly([[10, 9], [38, 9], [38, 36], [35, 39], [13, 39], [10, 36]], P.steel).rect(34, 9, 4, 30, P.steel2);
  o.poly([[13, 15], [35, 15], [35, 34], [33, 36], [15, 36], [13, 34]], P.oil).rect(14, 16, 14, 1, P.oil2).rect(14, 17, 8, 1, P.oil2);
  o.rect(4, 8, 40, 2, P.steel).rect(4, 8, 40, 1, P.steel3);
  g.put(o);
  // Garde-corps sur le pont, l'eau qui bat les flancs.
  [5, 12, 19, 26, 33, 40].forEach((x) => g.rect(x, 4, 1, 4, P.white2));
  g.rect(4, 4, 41, 1, P.white);
  g.rect(0, 24, 3, 1, P.foam).rect(45, 24, 3, 1, P.foam).px(1, 23, P.foam).px(46, 23, P.foam);
  return g;
};
// Coque de classe glace : tout le navire, l'étrave qui ouvre la banquise, le chenal sombre derrière lui.
D.glace = () => {
  const g = new Grid();
  g.rect(0, 0, N, 22, P.snowsky).rect(0, 0, N, 8, P.snowsky2).rect(0, 22, N, 26, P.ice).rect(0, 38, N, 10, P.ice2);
  [[4, 30, 6], [18, 42, 8], [34, 33, 5], [30, 44, 9], [8, 41, 4]].forEach(([x, y, w]) => g.rect(x, y, w, 1, P.icew));
  [[5, 4], [17, 9], [29, 3], [41, 7], [11, 14], [36, 15], [23, 17]].forEach(([x, y]) => g.px(x, y, P.ice3));
  g.rect(0, 25, 26, 4, P.sea3).rect(0, 25, 26, 1, P.sea2);
  const o = new Grid();
  o.poly([[2, 17], [26, 17], [33, 24], [30, 30], [4, 30], [2, 26]], P.navy);
  o.poly([[2, 25], [31.5, 25], [30, 30], [4, 30], [2, 27]], P.hull).rect(2, 27, 28, 3, P.hull2);
  o.rect(2, 24, 30, 1, P.steel3).rect(4, 18, 20, 1, P.navy3);
  o.rect(4, 8, 9, 9, P.white).rect(10, 8, 3, 9, P.white2).rect(5, 10, 6, 2, P.win).rect(6, 4, 4, 4, P.red).rect(6, 4, 4, 1, P.red2);
  o.rect(18, 15, 2, 2, P.white2).rect(14, 13, 1, 4, INK);
  g.put(o);
  const i = new Grid();
  i.poly([[32, 22], [39, 18], [41, 23], [34, 27]], P.ice3).poly([[33, 28], [42, 25], [44, 31], [35, 33]], P.ice).poly([[38, 33], [46, 31], [47, 37], [40, 38]], P.ice2);
  i.rect(38, 19, 2, 2, P.ice2).rect(41, 26, 2, 3, P.ice2);
  g.put(i);
  [[37, 13], [42, 15], [34, 16]].forEach(([x, y]) => g.px(x, y, P.ice3).px(x + 1, y, P.icew));
  return g;
};

export const EQUIP_SVG = Object.fromEntries(Object.entries(D).map(([k, f]) => [k, f().svg()]));

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  const out = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../web/img/equipement');
  fs.mkdirSync(out, { recursive: true });
  for (const [k, s] of Object.entries(EQUIP_SVG)) fs.writeFileSync(path.join(out, `${k}.svg`), s);
  console.log(`${Object.keys(EQUIP_SVG).length} images dans web/img/equipement/`);
}
