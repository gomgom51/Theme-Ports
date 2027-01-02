// Les dessins de cinq touches et la bulle du conseiller, du panneau de commande (ui/railkeys.js) : la cloche, le navire, la bouteille, les cours, le port. À l'encre et
// en gris, en pixels fins comme la maison du Bureau et le visage du conseiller ; une seule partie en couleur, choisie par le
// propriétaire (2027-01-02) : ce qu'on entend de la cloche (« the bell shouldnt have the clapper red »), la mer du navire (« the SEA
// should be blue, not the chimney »), le prix de la bouteille, la flèche des cours, la bulle du conseiller, le soleil du port (« the sun should have been kept
// purple »). Un point = un pixel de l'écran en 2560 × 1440.
import { box, disc, poly, relief, stroke, turned } from './relief.js';
import { hash, rgb, smoothstep } from './pixmath.js';

export const KEY_ART = { w: 76, h: 60 };
const flat = (v) => () => v;
const line = (S) => ([x, y, w, h]) => ({ sd: box(x, y, w, h), edge: 0, ramp: [S], v: flat(0) }); // un trait droit, posé sur la touche
// Une ligne qui passe par des points [y, demi-largeur], en douceur.
const profile = (pts) => (y) => {
  let i = 1; while (i < pts.length - 1 && y > pts[i][0]) i++;
  const [a, b] = [pts[i - 1], pts[i]];
  return a[1] + (b[1] - a[1]) * smoothstep(a[0], b[0], y) * 0.5 + (b[1] - a[1]) * 0.5 * Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
};

// Chaque dessin rend ses formes, de la plus lointaine à la plus proche. T : les gris de la touche ; C : les teintes de la couleur ;
// S : le trait posé à même la touche.
const DRAW = {
  // La cloche du bord : son anneau, deux filets gravés, un battant noir ; quand une alerte attend, elle sonne.
  alerts({ T, C, ring }) {
    const X = 38, w = profile([[11, 6], [14, 11.5], [20, 13.2], [32, 15.5], [39, 19.5], [45, 26], [48, 27]]), mouth = (x) => 46.4 + 2.2 * Math.sqrt(Math.max(0, 1 - ((x - X) / 27) ** 2));
    const wave = (r) => [1, -1].map((s) => ({ sd: (x, y) => { const a = Math.atan2(y - 27, (x - X) * s); return Math.max(Math.abs(Math.hypot(x - X, y - 27) - r) - 1.15, (Math.abs(a) - 0.46) * r); }, edge: 0, ramp: C, v: flat(0.4) }));
    return [
      ...(ring ? [...wave(25), ...wave(31)] : []),
      { sd: (x, y) => Math.abs(Math.hypot(x - X, y - 6.4) - 3.9) - 1.3, ramp: T, v: (x, y) => 0.62 - (x - X) * 0.06 - (y - 6.6) * 0.03 },
      { sd: box(X - 1.6, 47, 3.2, 5), ramp: T, v: flat(0.1) },
      { sd: disc(X, 53, 4.3), ramp: T, v: (x, y) => 0.06 + 0.9 * Math.exp(-((x - X + 1.6) ** 2 + (y - 51.5) ** 2) / 1.6) + 0.2 * smoothstep(2.6, 4, Math.hypot(x - X, y - 53)) * (x + y > X + 54 ? 1 : 0) },
      { sd: (x, y) => Math.max(Math.abs(x - X) - w(y), 10.6 - y, y - mouth(x)), cast: 1, ramp: T, v: (x, y) => {
        const a = (x - X) / w(y), low = y - mouth(x) + mouth(X), on = (at, t = 0.55) => Math.abs(y + 1.5 * a * a - at) < t;
        if (on(18.6) || on(21.4, 0.5) || on(38.4)) return 0.28;
        return turned(a) + 0.02 - (y < 13.4 ? 0.1 : 0) + (on(39.6) ? 0.2 : 0) - (low > 46.2 ? 0.34 : 0) - 0.12 * smoothstep(36, 44, y) * (a > 0.1 ? 1 : 0);
      } },
    ];
  },
  // Un porte-conteneurs qui fend une mer bleue.
  fleet({ T, C, S }) {
    const swell = (x) => 45.2 + 0.9 * Math.sin(x * 0.42 + 0.6) + 0.5 * Math.sin(x * 0.19), hull = poly([[3, 33.5], [60, 33.5], [63, 31], [74.5, 30.5], [69.5, 46], [69.5, 50], [5.5, 50], [4, 42]]);
    const stacks = [[23, 4], [32, 5], [41, 5], [50, 3]], tone = [0.98, 0.5, 0.8, 0.3, 0.66, 1, 0.42, 0.9, 0.58];
    return [
      { sd: box(9, 6.5, 6, 9), ramp: T, v: (x, y) => (y < 8.5 ? 0.04 : y < 11.5 && y > 9.5 ? 0.95 : 0.16 + 0.22 * turned((x - 12) / 3)) }, // la cheminée, à l'encre, son anneau clair
      { sd: box(7, 15, 12, 19), ramp: T, v: (x, y) => (x > 16.5 ? 0.62 : y > 19.5 && (y - 19.5) % 4.6 < 1.9 && (x - 8.2) % 2.9 < 1.7 && x > 8.2 ? 0.05 : 0.99) },
      { sd: box(4.5, 14.5, 17, 3.6), ramp: T, v: (x, y) => (y > 15.4 && y < 17.2 && x > 6 ? ((x - 6) % 3 < 2.2 ? 0.05 : 0.9) : 1) }, // la passerelle et ses ailes
      ...[[17, 7, 1, 8], [15, 9, 5, 1]].map(line(S)), // le mât du radar
      ...stacks.flatMap(([x0, n], i) => Array.from({ length: n }, (_, r) => ({ sd: box(x0, 29.4 - r * 4.6, 7.8, 3.5), ramp: T, v: (x, y) => { const v = tone[(i * 4 + r * 7) % 9]; return y < 30.4 - r * 4.6 ? v + 0.14 : (x - x0) % 2 < 1 ? v : v - 0.09; } }))),
      ...[[65, 21, 1, 10], [63, 23, 5, 1]].map(line(S)),
      { sd: hull, ramp: T, v: (x, y) => (y < 35 && x < 61 ? 0.3 : y > 42.5 ? 0.62 : y > 41.4 ? 0.98 : x > 66 && y > 34 && y < 36.6 && x < 68.6 ? 0.8 : 0.07 + 0.16 * smoothstep(40, 8, x) * (y < 38 ? 1 : 0.4) + (x - 72 + (y - 31) * 0.33 > 0 ? 0.3 : 0)) },
      // la mer : la houle, ses crêtes, l'écume au flanc et à l'étrave ; elle s'effiloche vers le bas
      { sd: (x, y) => { const low = 54.5 + 1.6 * Math.sin(x * 0.33 + 2); return Math.max(swell(x) - y, y > low && (y < 55.2 || hash(Math.floor(x / 9), Math.floor(y / 3)) % 5 > 1 || Math.floor(y) % 3) ? y - low : y - low, 0.5 - x, x - 75.5); }, edge: 0, ramp: C, v: (x, y) => {
        const e = y - swell(x); if (e < 1.1) return x > 3 && x < 73 ? 1 : 0.84;
        const c = Math.sin(x * 0.42 + y * 1.9) + 0.6 * Math.sin(x * 0.17 - y * 0.8 + 1); if (x > 66 && e < 4 && c > -0.4) return 0.96;
        return 0.5 - 0.022 * e + (c > 1.15 ? 0.34 : c > 0.75 ? 0.16 : c < -1 ? -0.17 : 0);
      } },
      ...[[4, 57.6, 11], [25, 58.3, 15], [52, 57.5, 14]].map(([x, y, w]) => ({ sd: box(x, y, w, 1), edge: 0, ramp: C, v: flat(0.4) })),
    ];
  },
  // Un trois-mâts dans une bouteille de la cave d'Augustin, son prix au goulot (choix du propriétaire, 2026-12-30).
  broker({ T, C, S, ink }) {
    const Y = 23, h = (x) => (x < 9 ? 19 * Math.sqrt(Math.max(0, 1 - ((9 - x) / 7) ** 2.3)) : x < 42 ? 19 : x < 55 ? 5 + 14 * (1 - smoothstep(42, 56, x)) : 5);
    const xs = [2, 2.4, 3.4, 5.4, 9, 42, 44.5, 47, 50, 53, 56, 61], glass = poly([...xs.map((x) => [x, Y - h(x)]), ...[...xs].reverse().map((x) => [x, Y + h(x)])]);
    // une voile gonflée : x, y, largeur, hauteur
    const sail = ([x0, y0, w, t]) => { const belly = (y) => 1.7 * Math.sin((Math.PI * (y - y0)) / t); return { sd: (x, y) => Math.max(y0 - y, y - y0 - t, x0 + belly(y) * 0.5 - x, x - x0 - w - belly(y)), ramp: T, edge: 0.8, v: (x, y) => 1 - 0.5 * smoothstep(0.55, 1.1, (x - x0) / w) - (y > y0 + t - 1 ? 0.16 : 0) }; };
    const wave = (x) => 33 + 0.8 * Math.sin(x * 0.55), tag = poly([[58.5, 35.5], [63.5, 35.5], [69, 41], [69, 58], [53, 58], [53, 41]]), DOLLAR = ['...#...', '..####.', '.#.#..#', '.#.#...', '.#.#...', '..####.', '...#..#', '...#..#', '.#.#..#', '..####.', '...#...'];
    return [
      ...[[4, 50, 50, 2]].map(line(S)),
      ...[11, 36].map((x0) => ({ sd: poly([[x0 - 2, 39], [x0 + 9, 39], [x0 + 7, 50], [x0, 50]]), ramp: T, v: (x, y) => 0.3 + 0.1 * Math.sin(y * 1.9 + x * 0.3) - (x - x0) * 0.02 })),
      { sd: box(62, Y - 4, 8, 8), ramp: T, v: (x, y) => 0.6 - (y > Y + 2 ? 0.2 : 0) + (y < Y - 3 ? 0.2 : 0) - ((Math.floor(x) * 7 + Math.floor(y) * 5) % 11 === 0 ? 0.2 : 0) }, // le bouchon
      { sd: glass, ramp: T, v: (x, y) => { const e = (y - Y) / 19; return y > wave(x) ? (y - wave(x) < 1 ? 1 : 0.6 + 0.16 * Math.sin(x * 0.5 + y * 1.7) - 0.16 * smoothstep(0.7, 1, e)) : e < -0.86 || x < 4 ? 0.8 : 1; } },
      { sd: poly([[9, 28.5], [12, 30], [37, 30], [40, 28], [43.5, 28], [39, 34.6], [12, 34.6]]), ramp: T, v: (x, y) => (y < 31 ? 0.34 : y > 32.2 && y < 33.2 && x % 4 < 1.6 && x > 13 && x < 36 ? 0.8 : 0.08) },
      ...[[16, 10, 1, 19], [26, 6, 1, 23], [36, 10, 1, 19]].map(line(ink)), { sd: stroke([[41, 29], [48, 25.4]], 0.62), edge: 0, ramp: [ink], v: flat(0) },
      ...[[12, 11, 7, 5], [11, 18, 9, 7], [22, 7, 8, 5], [21, 13.5, 10, 5.5], [20.5, 20.5, 11, 6], [33, 11, 6.5, 5], [32.3, 18, 8, 7]].map(sail),
      ...[[8, 7, 26, 1], [6, 9, 1, 8], [6, 19, 1, 3]].map(line(T[3])), // le reflet du verre
      { sd: box(55, Y - 6.5, 5, 13), ramp: T, v: (x, y) => (y > Y + 3 ? 0.6 : y > Y ? 0.8 : 1) },
      { sd: stroke([[57.5, 30], [58.6, 33], [61, 38.5]], 0.7), edge: 0, ramp: [S], v: flat(0) },
      { sd: tag, ramp: C, v: (x, y) => 0.42 + (x < 54 ? 0.2 : x > 68 ? -0.2 : 0) + (y > 57 ? -0.2 : 0) + 0.1 * smoothstep(48, 38, y) },
      { sd: (x, y) => (Math.hypot(x - 61, y - 39) < 1.5 || DOLLAR[Math.floor(y) - 44]?.[Math.floor(x) - 57] === '#' ? -1 : 1), edge: 0, ramp: [ink], v: flat(0) },
    ];
  },
  // Le tableau des cours : ses barres en relief, une flèche verte qui monte.
  markets({ T, C, S }) {
    const bars = [[12, 41], [22, 35], [32, 38], [42, 29], [52, 23], [62, 15]];
    return [
      ...[12, 22, 32, 42].map((y) => ({ sd: (x, yy) => Math.max(box(9, y, 64, 1)(x, yy), 1.1 - Math.abs((x % 4) - 2)), edge: 0, ramp: T, v: flat(0.6) })),
      ...bars.map(([x0, y0], i) => ({ sd: box(x0, y0, 7, 52 - y0), ramp: T, v: (x, y) => { const c = [1, 0.8, 1, 0.8, 0.6, 0.4][i]; return y < y0 + 1 || x < x0 + 1 ? 1 : x > x0 + 5 ? c - 0.4 : c; } })),
      ...[[6, 5, 2, 48], [6, 52, 67, 2], [4, 12, 2, 1], [4, 22, 2, 1], [4, 32, 2, 1], [4, 42, 2, 1]].map(line(S)),
      { sd: (x, y) => Math.min(stroke([[15, 31], [25, 23.5], [34, 28], [48, 14.5]], 1.05)(x, y), poly([[43.6, 11], [53, 9], [50.6, 18.4]])(x, y)), line: C[0], ramp: C, v: (x, y) => (y < 12.5 ? 0.6 : 0.4) },
    ];
  },
  // Le portique au soleil couchant : le disque violet derrière lui, son reflet dans l'eau.
  ports({ T, C, S }) {
    const X = 25, Y = 42, bar = (pts, r = 1) => ({ sd: stroke(pts, r), edge: 0, ramp: [S], v: flat(0) }), can = (x0, y0, w, v) => ({ sd: box(x0, y0, w, 4), ramp: T, v: (x, y) => (y < y0 + 1 ? v + 0.15 : (x - x0) % 2 < 1 ? v : v - 0.12) });
    return [
      { sd: (x, y) => Math.max(disc(X, Y, 22)(x, y), y - Y, ...[[29.6, 1], [33.6, 1.5], [37.9, 2]].map(([at, h]) => Math.min(y - at, at + h - y))), edge: 0, ramp: C, v: (x, y) => 0.24 + 0.34 * ((y - 20) / 22) + 0.06 * Math.exp(-((x - 17) ** 2 + (y - 27) ** 2) / 60) },
      ...[[46, 19, 0.6], [49, 14.5, 0.6], [52, 9.5, 0.4], [55, 5, 0.4]].map(([y, w, v]) => ({ sd: (x, yy) => Math.max(box(X - w, y, 2 * w, 1)(x, yy), 0.55 - Math.abs(((x - X) * 0.31 + y) % 5)), edge: 0, ramp: C, v: flat(v) })),
      bar([[47, 4.5], [25.5, 15.5]], 0.62), bar([[47, 4.5], [36, 15.5]], 0.62), bar([[47, 4.5], [73.5, 15.5]], 0.62), bar([[47, 4.5], [61, 15.5]], 0.62),
      bar([[47, 4], [41, 16]], 0.9), bar([[47, 4], [53, 16]], 0.9),
      bar([[38, 19], [36.5, 42]], 1.1), bar([[56, 19], [57.5, 42]], 1.1), bar([[37.5, 28.4], [56.5, 28.4]], 0.9), bar([[38, 29], [56.8, 41]], 0.62), bar([[56, 29], [37.2, 41]], 0.62),
      { sd: box(23, 15.4, 52.5, 3.4), ramp: [S], edge: 0, v: flat(0) },
      { sd: (x, y) => box(25, 16.5, 49, 1.2)(x, y), ramp: T, edge: 0, v: (x) => ((x - 25) % 4 < 2.6 ? 0.55 : 0) },
      { sd: box(42, 19, 9, 5), ramp: T, v: (x, y) => (y < 20 ? 1 : x > 48.6 ? 0.55 : y > 21 && y < 23 && (x - 43) % 2.6 < 1.5 ? 0.05 : 0.95) },
      ...[[65, 19, 1, 7], [71, 19, 1, 7], [63, 25, 11, 2]].map(line(S)),
      can(63, 28, 11, 0.98),
      can(60, 37, 7, 0.5), can(68, 37, 7, 0.9),
      { sd: box(31, 42, 45, 2.6), ramp: T, v: (x, y) => (y < 43 ? 0.55 : 0.1) },
      ...[[50, 47.6, 17], [61, 50.6, 12], [44, 53.6, 13], [64, 56, 7]].map(([x, y, w]) => ({ sd: box(x, y, w, 1), edge: 0, ramp: T, v: flat(0.5) })),
    ];
  },
  // La bulle du conseiller : il a quelque chose à dire. Elle dépasse de son visage.
  advisor({ C }) {
    const X = 66, Y = 7;
    return [{ sd: (x, y) => Math.min(Math.hypot(Math.max(Math.abs(x - X) - 6, 0), Math.max(Math.abs(y - Y) - 2.5, 0)) - 3, poly([[60, 11], [66, 11], [60, 17]])(x, y)), ramp: C,
      v: (x, y) => ([61, 65, 69].some((at) => x > at && x < at + 2 && y > 6 && y < 8) ? 1 : 0.42 + (y < 5 ? 0.16 : 0)) }];
  },
};
// Le bas de la une du Perroquet bourré, imprimé à même la touche du journal (ui/worldnow.js), qui a la couleur de son papier (choix du
// propriétaire, 2027-01-02 : « make the journal's button of the color of the journal ») : deux filets, l'image, les colonnes. Le titre
// au-dessus est écrit dans la page, avec sa police.
const PRESS = ['#1e1a18', '#574c3e', '#8d7f67', '#b9ab8c'].map(rgb);
export function frontPage(c) {
  c.width = 46; c.height = 29;
  const bar = (v) => ([x, y, w]) => ({ sd: box(x, y, w, 1), edge: 0, ramp: PRESS, v: flat(v) });
  relief(c.getContext('2d'), [
    ...[[0, 0, 46], [0, 2, 46]].map(bar(0)),
    { sd: box(1, 6, 22, 13), ramp: PRESS, v: (x, y) => (y > 15 + 0.7 * Math.sin(x) ? 0.34 : Math.hypot(x - 18, y - 9.5) < 2.3 ? 1 : 0.86) }, // l'image : la mer, le soleil
    { sd: poly([[3.5, 12], [6, 12], [6, 9], [8, 9], [8, 12], [19.5, 12], [17, 16.2], [5, 16.2]]), edge: 0, ramp: PRESS, v: flat(0) }, // un cargo
    ...[5, 8, 11, 14, 17].map((y, i) => [27, y, [18, 19, 17, 19, 11][i]]).map(bar(0.34)),
    ...[23, 26].flatMap((y) => [[0, y, 13], [16, y, y > 24 ? 9 : 13], [33, y, 13]]).map(bar(0.34)),
  ], { ink: PRESS[0] });
}
/** Peint le dessin d'une touche sur la toile g ; look : ses gris, sa couleur, son trait, et ce qu'elle montre. */
export function keyArt(g, k, look) { relief(g, DRAW[k](look), { ink: look.ink }); }
