// Le dessin des chantiers sur la coque (couleurs et noms : data/paints.js). La peinture suit la clé de dessin du navire
// (« vraquier_supramax@s#busan1 », futureships.js artKey) : toutes les vues la lisent avec artOf(key).livery.
import { paintInfo } from '../data/paints.js';

/** La livrée peinte, à poser sur celle du modèle (futureships.js) ; null sans peinture. */
export function paintLivery(id) {
  const s = paintInfo(id);
  return s && { hull: s.hull, boot: s.boot, gear: s.gear, hatch: s.hatch, trim: null, trim2: null, map: s.map, paint: { kind: s.kind, low: s.low, mark: s.mark, mark2: s.mark2, patch: s.patch } };
}

// La crête du Carmel et ses contreforts, de la poupe au cap : [part de la longueur, part de la hauteur].
const CARMEL = [[0, 0.72], [0.1, 0.9], [0.26, 1], [0.42, 0.93], [0.56, 0.74], [0.68, 0.62], [0.8, 0.42], [0.9, 0.16], [1, 0]];
const FOOTHILLS = [[0, 0.22], [0.16, 0.42], [0.34, 0.3], [0.52, 0.36], [0.72, 0.18], [0.9, 0.02], [1, 0]];
const CYPRESS = [[0.13, 0.8], [0.19, 1], [0.35, 0.9], [0.52, 1], [0.58, 0.7]]; // [où, taille]
function along(line, x) {
  const i = Math.max(1, line.findIndex(([a]) => a >= x)), [a, p] = line[i - 1], [b, q] = line[i], t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return p + (q - p) * t * t * (3 - 2 * t);
}
// Flanc bas (gros pixels, image de la commande, vignettes) : les motifs des chantiers nationaux, dessinés point par point. Du plus grand
// au plus petit : [hauteur de flanc à partir de laquelle il tient, les motifs, qui alternent s'il y en a deux].
const HOUSES = [
  [9, ['...###...', '...###...', '.#######.', '#########', '#.#.#.#.#', '#########', '#########'], ['....#....', '...###...', '..#####..', '#########', '#.#.#.#.#', '#########', '#########']],
  [8, ['..###..', '..###..', '#######', '#.#.#.#', '#######', '#######'], ['...#...', '..###..', '.#####.', '#######', '#.#.#.#', '#######']],
  [7, ['..###..', '#######', '#.#.#.#', '#######', '#######'], ['...#...', '..###..', '#######', '#.#.#.#', '#######']],
  [5, ['..#..', '.###.', '#####', '#####']],
  [4, ['.#.', '###']],
];
const SPHERES = [
  [9, ['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '#######']],
  [7, ['.###.', '#####', '#####', '#####', '.###.']],
  [5, ['.##.', '####', '####', '.##.']], // jamais trois rangs : la boule devient une croix
  [4, ['##', '##']],
];
const RIDGE = [
  [9, ['......#...#...........................', '...#..#..###.....#....................', '...#.######.##...#..#.................', '.#################..#.................', '#########################.............', '###############################.......', '#####################################.']],
  [7, ['.....#...#..................', '..#..#.####...#.............', '.#############.#............', '####################........', '##########################..']],
  [5, ['..#..##.#.......', '.##########.....', '###############.']],
  [4, ['..###.....', '#########.']],
];
function small(sizes, n, count, x, d, room) {
  const [, ...rows] = sizes.find(([from]) => n >= from) || sizes[sizes.length - 1], w = rows[0][0].length, i = Math.floor(x / (w + 2)), h = rows[0].length; // x et d ne sont pas entiers vus de l'avant (shipbow.js)
  if (x < 0 || i >= count || (i + 1) * (w + 2) - 2 > room) return null;
  return rows[i % rows.length][Math.floor(d) - Math.max(1, Math.round((n - h) / 2))]?.[Math.floor(x) - i * (w + 2)] === '#' ? 'mark' : null;
}

/**
 * Le dessin d'un chantier, point par point. top : rangée sous le liston à cet endroit (0 : le liston) ; d : rangée comptée depuis la
 * ligne des œuvres vives (n), pour que le dessin reste droit sous les marches du pont ; u : colonne depuis la poupe, w : colonnes de
 * la poupe à l'étrave ; lim : la dernière colonne permise au dessin, qui s'arrête avant le nom et le pictogramme (la baleine et la
 * péniche, elles, courent d'un bout à l'autre). Renvoie 'low', 'mark', 'mark2' ou null (la couleur de la coque).
 */
export function paintAt(p, top, n, u, w, d, lim = w * 0.6) {
  const f = u / w, v = d / n;
  if (top < 1) return null;
  if (p.kind === 'whale') { // dos sombre, ventre pâle : la ligne remonte sous la mâchoire
    const jaw = f > 0.86 ? Math.min(1, (f - 0.86) / 0.09) ** 0.8 * 0.24 : 0, mid = f < 0.86 ? 0.12 * Math.sin((Math.PI * Math.max(0, f - 0.04)) / 0.6) * (f < 0.64 ? 1 : 0) : 0;
    const edge = (f < 0.14 ? 0.62 + ((0.14 - f) / 0.14) * 0.34 : 0.62) - jaw - Math.max(0, mid);
    if (p.patch) { const h = Math.max(1.6, n * 0.17); if (((u - w * 0.925) / (h * 2.1)) ** 2 + ((d - n * 0.02) / h) ** 2 < 1) return 'mark'; }
    const c = Math.min(1, Math.max(0, Math.min((f - 0.3) / 0.12, (0.93 - f) / 0.05))); // la place du nom : le ventre passe dessous
    if (v < edge || top < 9.5 * c) return null;
    if (f > 0.865 && f < 0.985 && n > 9 && v > edge + 0.12 && (Math.round(n) - Math.round(d)) % 2 === 1) return 'mark'; // sillons de la gorge
    return 'low';
  }
  if ((d < 1 && p.kind !== 'barge' && p.kind !== 'feathers') || (d >= n && p.kind !== 'barge')) return null;
  const start = Math.round(w * 0.05), room = lim - start; // la place du dessin, depuis la poupe
  if (p.kind !== 'barge' && (u > lim || room < 14)) return null;
  if (p.kind === 'feathers') { // les rémiges de la grue, à la poupe : des plumes de plus en plus courtes
    const gap = Math.max(5, Math.round(n * 0.46)), t = Math.max(2, Math.round(n * 0.2)), N = 8;
    for (let i = 0; i < N; i++) {
      if (top < 2 || (i ? d < 1 + Math.round(((i - 1) / N) * n * 0.85) : false)) continue;
      const x = u - Math.round(w * 0.03 + i * gap + (n - d) * 0.8);
      if (x >= 0 && x < t && w * 0.03 + i * gap < w * 0.24) return 'mark';
    }
    return null;
  }
  if (p.kind === 'clouds') { // les bandes de nuages du logo
    const wide = Math.min(w, lim / 0.47), low = n < 12, t = low ? 1 : Math.max(2, Math.round(n * 0.15)); // flanc bas (gros pixels) : deux traits nets plutôt que quatre bandes collées
    const rows = low ? [[0.22, 0.05, 0.25], [0.22, 0.3, 0.38], [0.6, 0.12, 0.42]] : [[0.1, 0.14, 0.34], [0.38, 0.05, 0.24], [0.38, 0.27, 0.47], [0.66, 0.1, 0.4]];
    for (const [r, a, b] of rows) {
      const y = Math.round(r * n) + 1;
      if (d < y || d >= y + t) continue;
      const cut = t >= 3 ? (d === y || d === y + t - 1 ? 1 : 0) : d === y ? 0 : 1;
      if (u >= Math.round(a * wide) + cut && u < Math.round(b * wide) - cut) return 'mark';
    }
    return null;
  }
  if (p.kind === 'chevrons') { // la crinière en chevrons
    const low = n < 12, mid = low ? Math.round(n / 2) : n / 2, t = Math.max(3, Math.round(n * 0.32)), gap = low ? 7 : Math.round(t * 1.75);
    if (low ? Math.abs(d - mid) > 2 : d < 2 || d > n - 2) return null;
    for (let i = 0; i < (low ? 4 : 5); i++) {
      if (i * gap + mid + t > room) break;
      const x = u - Math.round(w * 0.05 + i * gap + (mid - Math.abs(d - mid)) * (low ? 1 : 0.95));
      if (x >= 0 && x < (low ? 3 : Math.max(1, t - Math.round(i * t * 0.18)))) return 'mark';
    }
    return null;
  }
  if (p.kind === 'lozenges') { // la frise d'un moucharabieh
    const r = Math.max(2, Math.round(n * 0.2)), c = Math.round(n * 0.52), step = r * 2 + 2, a = start, b = a + Math.floor(Math.min(room, w * (n < 12 ? 0.38 : 0.5)) / step) * step - 1;
    if (u < a || u >= b) return null;
    const k = Math.abs(d - c), x = ((u - a) % step) - r;
    if (k === r + 2 && n > 11) return 'mark';
    const q = Math.abs(x) + k;
    return q <= r && !(r >= 3 && q < r - 1.5) ? 'mark' : null;
  }
  if (p.kind === 'barge') { // la péniche : liston épais, étrave claire, un coin de couleur au pied
    const q = u - (w * 0.885 + (n - d) * 0.55);
    if (q >= 0) return q < Math.max(3, n * 0.28) ? 'mark' : d > n * 0.42 - (q - n * 0.28) * 0.1 ? 'mark2' : 'mark';
    return top < 3 ? 'mark' : null;
  }
  if (p.kind === 'spheres') { // les trois sphères à gaz du terminal, sur leurs pieds
    if (n < 12) return small(SPHERES, n, 3, u - start, d, room);
    const gap = Math.max(3, Math.round(n * 0.14)), line = Math.max(1, Math.round(n * 0.05)), foot = Math.round(n * 0.9), R = Math.min(Math.round(n * 0.36), Math.floor((room - gap * 2) / 6 - 0.5)), step = R * 2 + 1 + gap;
    const k = u - start, x = (k % step) - R, y = foot - d;
    if (k < 0 || k >= step * 3 - gap || R < 3 || y <= -line) return null;
    if (y <= 0) return 'mark'; // le sol
    if (x > R) return null;
    const legs = Math.max(1, Math.round(n * 0.1)), h = y - legs - 1 - R; // h : depuis l'équateur
    if (h < -R * 0.45 && Math.abs(Math.abs(x) - Math.round(R * 0.62)) < line * 0.6) return 'mark'; // les pieds
    if (x * x + h * h > (R + 0.35) ** 2) return null;
    return Math.abs(h) < line * 0.6 && Math.abs(x) < R ? null : 'mark'; // la passerelle de l'équateur
  }
  if (p.kind === 'mount') { // le Carmel : une longue crête qui descend jusqu'au cap, des cyprès, un pli de collines, la mer
    if (n < 12) return small(RIDGE, n, 1, u - Math.round(w * 0.02), d, lim);
    const fold = n >= 22, foot = Math.round(n * (fold ? 0.78 : 0.88)), W = Math.min(lim, Math.round(n * (fold ? 3.1 : 4.2))), x = u / W, y = foot - d;
    if (u < 0 || x > 1) return null;
    if (y < 0) return fold && y === -2 && u % 9 < 6 ? 'mark' : null;
    const H = foot - 2, up = H * (fold ? 0.74 : 0.8), crest = along(CARMEL, x) * up;
    if (y < crest) return fold && x < 0.9 && Math.abs(y - along(FOOTHILLS, x) * H) < n * 0.028 ? null : 'mark';
    for (const [c, t] of CYPRESS) { // une flamme étroite, le pied dans la crête
      const base = along(CARMEL, c) * up - 0.5, high = Math.max(3.4, H * 0.26) * t, q = (y - base) / high;
      if (q >= 0 && q < 1 && Math.abs(u - Math.round(c * W)) < Math.max(0.5, H * 0.045) * (q < 0.35 ? 1 : 1.35 * (1 - q) + 0.15) + 0.4) return 'mark';
    }
    return null;
  }
  if (p.kind === 'gables') { // trois maisons hanséatiques : pignons à redans, fenêtres, une porte
    if (n < 12) return small(HOUSES, n, 3, u - start, d, room);
    const gap = Math.max(2, Math.round(n * 0.08)), half = Math.floor((Math.min(Math.max(9, Math.round(n * (n < 22 ? 0.62 : 0.7))), Math.floor((room - gap * 2) / 3)) - 1) / 2), W = half * 2 + 1, foot = Math.round(n * 0.9);
    const i = Math.floor((u - start) / (W + gap)), x = u - start - i * (W + gap), y = foot - d;
    if (i < 0 || i > 2 || x >= W || y < 0 || half < 3) return null;
    const H = Math.round(n * [0.76, 0.86, 0.7][i]), roof = Math.round(H * (n < 22 ? 0.52 : 0.42)), S = n > 26 ? 4 : 3, c = Math.abs(x - half); // S : les redans du pignon
    if (y > H - Math.floor(c / ((half + 0.5) / S)) * (roof / S)) return null;
    if (n < 22) return y > 0 && y < H - roof && y % 3 !== 0 && c % 3 === 0 && c < half ? null : 'mark'; // des rangs de fenêtres serrés : deux et une porte feraient un visage
    const ww = Math.max(0, Math.round(W / 26)), wh = Math.max(2, Math.round(n * 0.08)), pitch = wh + Math.max(2, Math.round(n * 0.05)), door = Math.max(3, Math.round(n * 0.16)); // ww : demi-largeur d'une fenêtre
    if (c <= ww && (y < door || (y > H - roof * 0.7 && y <= H - roof * 0.7 + wh))) return null; // la porte, la lucarne
    const r = y - door - 1, bay = Math.round(half / 2.6);
    return r >= 0 && y < H - roof && r % pitch < wh && [0, bay, bay * 2].some((b) => Math.abs(c - b) <= ww) ? null : 'mark';
  }
  return null;
}
