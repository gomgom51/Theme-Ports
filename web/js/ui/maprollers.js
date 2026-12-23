// Les rouleaux (choix du propriétaire, 2026-12-23) : de petites vagues dessinées en points nets, comme les sillages des
// navires. Chacune se lève, roule dans le sens du vent, se brise par son milieu et laisse de l'écume derrière elle ; elles
// vont par trois. Autour d'une tempête, elles tournent avec elle, plus grandes et plus serrées. Elles restent loin des
// côtes, de la banquise et des noms.
import { Rng } from '../sim/util.js';
import { seaNoise } from './mapwater.js';

const ROLL = {
  spacing: 128, // px entre deux groupes de vagues (à 1920 × 1080)
  holes: 0.42, // part des places laissées vides
  life: [5.2, 7.2], // secondes d'un groupe
  size: [26, 34, 42, 52, 62], // largeurs de crête (px) : la première d'un groupe a une des trois plus grandes, les suivantes un cran de moins
  storm: [1, 2], // près d'une tempête : rang dans size, selon sa force
  dense: 0.42, // l'écart entre les groupes près d'une tempête, en part de spacing
  frames: 20, heads: 16, seeds: 3, // images d'une vie, caps, dessins différents
  dot: 1.5, // un point du dessin (px), sur les écrans à haute densité : le reste du temps, un pixel de l'écran
  bold: 1.25, // sur la carte Pixel, aux gros points : crêtes et écarts agrandis d'autant
  keep: 200, // bandes d'images gardées, au plus
  pace: 30, // millisecondes entre deux bandes peintes (5 ms chacune) : la vague attend la sienne
};
// Couleurs par style : l'écume, le dos éclairé, le creux devant (r, v, b, force).
const DAY = { foam: [255, 255, 255, 0.95], back: [232, 246, 250, 0.5], dark: [52, 112, 148, 0.42] };
const PIXEL = { foam: [240, 252, 250, 1], back: [140, 208, 218, 0.55], dark: [20, 74, 112, 0.55] };
const INK = {
  classic: DAY, seasons: DAY, political: DAY, pixel: PIXEL, fine: PIXEL, hd: PIXEL,
  paper: { foam: [255, 255, 255, 1], back: [190, 232, 240, 0.5], dark: [10, 58, 100, 0.42] },
  dark: { foam: [178, 226, 240, 0.78], back: [70, 140, 172, 0.34], dark: [1, 6, 14, 0.6] },
};
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

let noise = null;
function grain(x, y, k) { // bruit de ui/mapwater.js, champ k
  noise ||= seaNoise();
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, at = (a, b) => noise[((b & 255) * 256 + (a & 255)) * 4 + k];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}

// La vie d'une vague, image après image sur une bande : largeur de crête len, cap head (en seizièmes depuis le nord).
const strips = new Map();
let painted = 0; // l'instant de la dernière bande peinte
function strip(style, len, head, seed, now) {
  const key = `${style}|${len}|${head}|${seed}`, old = strips.get(key);
  if (old) { strips.delete(key); strips.set(key, old); return old; }
  if (now - painted < ROLL.pace) return null;
  painted = now;
  const ink = INK[style], half = Math.ceil(len * 0.75) + 9, W = 2 * half, c = document.createElement('canvas'), im = new ImageData(W * ROLL.frames, W), d = im.data;
  const th = (head / ROLL.heads) * 2 * Math.PI, fx = Math.sin(th), fy = -Math.cos(th), H = len / 2, k = Math.sqrt(len / 40);
  const put = (o, [r, v, b], a) => { // pose une couleur sur ce qui est déjà là
    const under = (d[o + 3] / 255) * (1 - a), sum = a + under;
    if (sum <= 0) return;
    d[o] = (r * a + d[o] * under) / sum; d[o + 1] = (v * a + d[o + 1] * under) / sum; d[o + 2] = (b * a + d[o + 2] * under) / sum; d[o + 3] = 255 * sum;
  };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    // along : le long de la crête (−1 à 1) ; rel : devant (positif) ou derrière elle, en points.
    const X = x - half + 0.5, Y = (y - half + 0.5) / 0.82, along = (Y * fx - X * fy) / H, ahead = X * fx + Y * fy;
    if (Math.abs(along) >= 1 || Math.abs(ahead) > 24 * k + 0.1 * H) continue;
    const rel = ahead + 0.09 * H * along * along + (grain(along * 26 + seed * 40, seed * 17, 2) - 0.5) * 7 * k, full = Math.sqrt(1 - along * along), coarse = grain(along * 46 + seed * 33, rel * 2.6 + seed * 9, 0) * 0.6;
    if (rel > 7 * k || rel < -16 * k) continue;
    for (let f = 0; f < ROLL.frames; f++) {
      const ph = (f + 0.5) / ROLL.frames, up = smooth(0, 0.26, ph), end = 1 - smooth(0.62, 1, ph), broken = smooth(0.14, 0.5, ph), o = (y * W * ROLL.frames + f * W + x) * 4;
      if (rel > 0 && rel < 7 * k * full * up) put(o, ink.dark, ink.dark[3] * full * end * up * (rel < 3 * k * full ? 1 : 0.5)); // le creux
      if (rel <= 0 && rel > -10 * k * full * up) put(o, ink.back, ink.back[3] * end * up * full * (rel > -5 * k * full ? 1 : 0.5)); // le dos
      const spot = grain(along * 40 + seed * 21, seed * 5 + ph * 5, 1);
      if (spot <= 0.62 - 0.34 * broken) continue; // ici, la crête ne se brise pas encore
      const g = coarse + grain(along * 90 + seed * 70, rel * 5 + ph * 14, 1) * 0.4, lip = (0.6 + 2.6 * broken * full * smooth(0.35, 0.65, spot)) * k, tail = 12 * k * smooth(0.3, 0.9, ph) * full;
      if (rel <= 0.8 && rel > -lip && g > smooth(0.55, 1, ph) * 0.95 - 0.12) put(o, ink.foam, ink.foam[3] * up * (0.5 + 0.5 * full));
      if (rel <= -lip && rel > -lip - tail && g > 0.53 + (0.3 * (-rel - lip)) / (tail + 0.1) + 0.32 * smooth(0.68, 1, ph)) put(o, ink.foam, ink.foam[3] * 0.85); // l'écume laissée
    }
  }
  c.width = im.width; c.height = W;
  c.getContext('2d').putImageData(im, 0, 0);
  const s = { c, W, half };
  strips.set(key, s);
  if (strips.size > ROLL.keep) strips.delete(strips.keys().next().value);
  return s;
}

export function drawRollers(g, sea) {
  const { W, H, u, t, still, style, gx, gy } = sea, P = sea.pix || Math.max(1, Math.round(u / ROLL.dot)), big = P > 2 * u ? ROLL.bold : 1, k = (u / P) * big, now = performance.now();
  // De l'eau libre autour de chaque moitié de la crête (la distance à la côte n'est mesurée que jusqu'à SHORE.reach), et pas de nom.
  const free = (x, y, half, dx, dy) => [-0.5, 0.5].every((v) => sea.depth(x - dy * half * v, y + dx * half * v) >= half / 2 + 9 * P) && !sea.named(x, y, half, 8 * P);
  const one = (x, y, head, len, ph, seed) => { // une vague : x, y son milieu ; ph sa vie (0 à 1) ; len en points du dessin
    const s = strip(style !== 'dark' && sea.night(x, y) ? 'dark' : style, len, head, seed, now);
    if (!s) return;
    const f = Math.floor(ph * ROLL.frames), X = Math.round((x - gx) / P) * P + gx, Y = Math.round((y - gy) / P) * P + gy;
    g.drawImage(s.c, f * s.W, 0, s.W, s.W, X - s.half * P, Y - s.half * P, s.W * P, s.W * P);
  };
  // Les groupes, sur une grille qui suit la carte : au large, puis, plus serrés, autour des tempêtes (wild).
  const groups = (step, wild) => {
    for (let j = Math.floor(-sea.oy / step) - 1; j * step + sea.oy < H + step; j++) for (let i = Math.floor(-sea.ox / step) - 1; i * step + sea.ox < W + step; i++) {
      const rng = new Rng((i * 73856093) ^ (j * 19349663) ^ (wild ? 83492791 : 0)), life = t / rng.range(...ROLL.life) + rng.next(), turn = Math.floor(life), ph = still ? 0.3 + 0.2 * rng.next() : life - turn;
      const own = new Rng(rng.next() * 1e9 + turn * 7919), empty = own.next() < ROLL.holes; // ce tour-ci : place, taille et cap changent
      const x = sea.ox + (i + 0.5 + (own.next() - 0.5) * 0.9 + (j & 1) * 0.5) * step, y = sea.oy + (j + 0.5 + (own.next() - 0.5) * 0.9) * step;
      if ((empty && !wild) || x < -step || x > W + step || y < -step || y > H + step) continue;
      const storm = sea.storm(x, y);
      if (storm.k > 0.12 !== wild) continue;
      const head = wild ? (Math.round((storm.heading / (2 * Math.PI) + 1.25) * ROLL.heads) + ROLL.heads) % ROLL.heads : 5 + own.int(0, 1);
      const a = (head / ROLL.heads) * 2 * Math.PI, dx = Math.sin(a), dy = -Math.cos(a) * 0.82, first = wild ? ROLL.storm[storm.k > 0.5 ? 1 : 0] : own.int(2, 4);
      for (let n = 0; n < (wild ? 2 : 3); n++) { // les suivantes, plus petites, viennent un peu après et de côté
        const len = Math.round(ROLL.size[first - n] * k), age = still ? ph : ph * 1.45 - n * 0.16;
        if (age <= 0 || age >= 1) continue;
        const side = [0, 0.22, -0.12][n] * ROLL.size[first] * u * big, at = (v) => { const go = ((v - 0.5) * 26 - n * 15) * u * big; return [x + dx * go - dy * side, y + dy * go + dx * side]; };
        // Libre au départ comme à l'arrivée : une vague ne disparaît pas en route.
        if (free(...at(0), (len * P) / 2, dx, dy) && free(...at(1), (len * P) / 2, dx, dy)) one(...at(age), head, len, age, (Math.abs(i * 3 + j * 5 + n) + turn) % (wild ? 2 : ROLL.seeds));
      }
    }
  };
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  groups(ROLL.spacing * u * big, false);
  if (sea.storms.length) groups(ROLL.spacing * ROLL.dense * u * big, true);
  g.restore();
}
