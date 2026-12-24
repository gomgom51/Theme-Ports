// Le dessin des chantiers sur la coque (couleurs et noms : data/paints.js). La peinture suit la clé de dessin du navire
// (« vraquier_supramax@s#busan1 », futureships.js artKey) : toutes les vues la lisent avec artOf(key).livery.
import { paintInfo } from '../data/paints.js';

/** La livrée peinte, à poser sur celle du modèle (futureships.js) ; null sans peinture. */
export function paintLivery(id) {
  const s = paintInfo(id);
  return s && { hull: s.hull, boot: s.boot, gear: s.gear, hatch: s.hatch, trim: null, trim2: null, map: s.map, paint: { kind: s.kind, low: s.low, mark: s.mark, mark2: s.mark2, patch: s.patch } };
}

/**
 * Le dessin d'un chantier, point par point. top : rangée sous le liston à cet endroit (0 : le liston) ; d : rangée comptée depuis la
 * ligne des œuvres vives (n), pour que le dessin reste droit sous les marches du pont ; u : colonne depuis la poupe, w : colonnes de
 * la poupe à l'étrave. Renvoie 'low', 'mark', 'mark2' ou null (la couleur de la coque).
 */
export function paintAt(p, top, n, u, w, d) {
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
    const low = n < 12, t = low ? 1 : Math.max(2, Math.round(n * 0.15)); // flanc bas (gros pixels) : deux traits nets plutôt que quatre bandes collées
    const rows = low ? [[0.22, 0.05, 0.25], [0.22, 0.3, 0.38], [0.6, 0.12, 0.42]] : [[0.1, 0.14, 0.34], [0.38, 0.05, 0.24], [0.38, 0.27, 0.47], [0.66, 0.1, 0.4]];
    for (const [r, a, b] of rows) {
      const y = Math.round(r * n) + 1;
      if (d < y || d >= y + t) continue;
      const cut = t >= 3 ? (d === y || d === y + t - 1 ? 1 : 0) : d === y ? 0 : 1;
      if (u >= Math.round(a * w) + cut && u < Math.round(b * w) - cut) return 'mark';
    }
    return null;
  }
  if (p.kind === 'chevrons') { // la crinière en chevrons
    const low = n < 12, mid = low ? Math.round(n / 2) : n / 2, t = Math.max(3, Math.round(n * 0.32)), gap = low ? 7 : Math.round(t * 1.75);
    if (low ? Math.abs(d - mid) > 2 : d < 2 || d > n - 2) return null;
    for (let i = 0; i < (low ? 4 : 5); i++) {
      const x = u - Math.round(w * 0.05 + i * gap + (mid - Math.abs(d - mid)) * (low ? 1 : 0.95));
      if (x >= 0 && x < (low ? 3 : Math.max(1, t - Math.round(i * t * 0.18)))) return 'mark';
    }
    return null;
  }
  if (p.kind === 'lozenges') { // la frise d'un moucharabieh
    const r = Math.max(2, Math.round(n * 0.2)), c = Math.round(n * 0.52), step = r * 2 + 2, a = Math.round(w * 0.05), b = a + Math.floor((w * (n < 12 ? 0.38 : 0.5)) / step) * step - 1;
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
  if (p.kind === 'domes') { // les coupoles du chantier gazier, posées sur une ligne
    const low = n < 12, R = low ? 3 : Math.max(4, Math.round(n * 0.36)), foot = Math.round(n * (low ? 0.72 : 0.76)), step = R * 2 + (low ? 2 : 3), N = low ? 4 : 5, k = u - Math.round(w * 0.05);
    if (k < 0 || k >= N * step - (step - R * 2 - 1)) return null;
    if (d > foot && d <= foot + (low ? 1 : Math.max(1, Math.round(n * 0.07)))) return 'mark'; // la ligne
    const x = (k % step) - R, y = foot - 1 - d;
    return y >= 0 && x <= R && x * x + y * y * 1.1 <= (R + 0.4) ** 2 ? 'mark' : null;
  }
  if (p.kind === 'mount') { // le mont au-dessus de la mer : la crête, la lumière sur un versant, deux vagues
    const low = n < 12, foot = Math.round(n * (low ? 0.8 : 0.74)), h = foot - (low ? 1 : 2), W = Math.round(h * (low ? 5 : 5.4)), k = u - Math.round(w * 0.05), x = k / W;
    if (x < 0 || x > 1) return null;
    if (d > foot) return low ? null : d === foot + 2 && (k + 2) % 9 < 6 ? 'mark' : null;
    let up = 0, face = false; // face : le versant tourné vers la proue
    for (const [c, r, top] of [[0.3, 0.3, 1], [0.6, 0.24, 0.72], [0.84, 0.16, 0.46]]) { const y = top * (1 - Math.abs(x - c) / r); if (y > up) { up = y; face = x > c; } }
    const crest = foot - up * h;
    if (up <= 0 || d < crest) return null;
    return low || !face || d < crest + Math.max(1.6, n * 0.1) || (Math.round(d) + k) % 3 === 0 ? 'mark' : null;
  }
  if (p.kind === 'gables') { // les pignons à redans d'une rue hanséatique
    const low = n < 12, foot = Math.round(n * 0.86), W = low ? 7 : Math.max(7, Math.round(n * 0.44) | 1), hs = low ? [6, 5, 6, 5] : [0.82, 0.68, 0.78, 0.62, 0.74].map((r) => Math.round(n * r)), step = W + 2, a = Math.round(w * 0.05);
    const i = Math.floor((u - a) / step), x = (u - a) - i * step;
    if (i < 0 || i >= hs.length || x >= W || d > foot) return null;
    const c = Math.abs(x - (W - 1) / 2), y = foot - d;
    if (low) return y < hs[i] - c && !(y < 2 && c === 0) ? 'mark' : null; // un toit, une porte
    const rise = Math.max(1, Math.round(n * 0.07)), run = Math.max(1, Math.round(W / 7)); // un cran tous les `run` points
    if (y > hs[i] - Math.floor(c / run) * rise - 1) return null;
    if (y > 1 && y < hs[i] - ((W / 2) / run) * rise && Math.round(c) % 3 === (W > 9 ? 2 : 1) && y % 4 > 1) return null; // fenêtres
    return y < Math.max(2, Math.round(n * 0.12)) && c < 1 ? null : 'mark'; // porte
  }
  return null;
}
