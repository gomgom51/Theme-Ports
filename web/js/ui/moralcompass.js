// Le cap moral, le dessin (choix du propriétaire, 2026-12-24 : « the best is actually your first version, that needs to be
// combined/refined with the number 2 ») : la bande d'un compas de marine qui tourne derrière une vitre, devant une grande aiguille.
// L'échelle est la vraie : un trait tous les 5 points, un chiffre tous les 10, chaque palier large de ses points (EDGES). Le pied
// de l'aiguille est sur la valeur exacte ; elle penche vers où le mois l'emmène. L'étoile d'argent est à 10 (la victoire de la
// flotte fantôme), l'étoile d'or à 100 ; hors de la vitre, elles attendent dans les deux montants. Le coin sarcelle au pied de
// l'échelle est le point neutre, où le compas revient seul (ORDER.neutral, choix du propriétaire 2026-12-29). smallCompass : le
// même, en petit, autour de l'aiguille (la carte repliée, son choix du même jour). Les règles sont dans sim/order.js, la carte
// autour (plaques, survols, clic) dans ui/seaorder.js.
import { ORDER, orderBand } from '../sim/order.js';
import { hash } from './pixel.js';
import { STAR, STAR_COL } from './mafiastar.js';
import { animationsOn } from './motion.js';

// Tout se compte en unités : 784 de large, la taille de la vitre sur l'écran de référence (2560 × 1440).
export const WIDE = 784;
const R = 360;              // rayon du tambour
const PX = 13;              // un point de l'échelle
const PAD = 480;            // la bande avant 0 et après 100
const LONG = 100 * PX + 2 * PAD;
const POST = 46;            // les montants, où les étoiles attendent
const TOP = 6, FOOT = 10;   // la vitre au-dessus et au-dessous de la bande
const STOPS = [17, 83];     // près des bouts, la bande s'arrête et l'aiguille marche
const LEAN = 15;            // degrés : l'aiguille du côté où le mois va
const EDGES = [0, ORDER.low[1], ORDER.low[0], ORDER.high[0], ORDER.high[1], 100]; // les cinq paliers (orderBand)
const INK = '#1c2a33', PALE = '#f8f3ff', CREAM = '#fbf6e8', STEEL = '#3d4f59', TEAL = '#0f8a92';
const CLOTH = [['#25123f', '#3a2166'], ['#5e3a93', '#8d68c2'], ['#a9a2b8', '#d2cdd2'], ['#ece6da', '#faf6ec'], ['#f1d993', '#d9ac4e']]; // ombres, marbre, or
const VEIN = ['', '', '82,88,104', '150,116,60', '140,88,14'];
const POINT = ['#5a3a8a', '#8a5cc4', '#7d8a92', '#fbf6e8', '#e6b23d']; // la pointe de l'aiguille, à la couleur du palier

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => (hash(a, b) % 10007) / 10007;
const at = (v) => PAD + v * PX; // un point de l'échelle, sur la bande
const drop = (tall) => (tall - 134) * 0.4; // une carte plus haute (plus de compagnies au classement) : noms et étoiles descendent un peu
const NAME = (px) => `700 ${px}px 'Stardos Stencil', 'Libre Baskerville', Georgia, serif`;
const FIGURE = '700 23px Saira, sans-serif';

// ---------- La bande imprimée ----------
// L'étoffe d'un palier : plis d'ombre à gauche, veines de marbre à droite (les matières des deux victoires).
function cloth(g, i, x, w, tall) {
  const G = g.createLinearGradient(x, 0, x + w, 0);
  G.addColorStop(0, CLOTH[i][0]); G.addColorStop(1, CLOTH[i][1]);
  g.save(); g.beginPath(); g.rect(x, 0, w, tall); g.clip();
  g.fillStyle = G; g.fillRect(x, 0, w, tall);
  g.translate(x, 0);
  if (i < 2) for (let k = 0; k * 20 < w + 60; k++) {
    const a = k * 20 + rnd(k, 3 + i) * 12, q = 7 + rnd(k, 4 + i) * 14;
    g.fillStyle = `rgba(14,6,30,${(i ? 0.2 : 0.36) * (0.6 + rnd(k, 8) * 0.4)})`;
    g.beginPath(); g.moveTo(a + 40, 0); g.lineTo(a + 40 + q, 0); g.lineTo(a - 20 + q, tall); g.lineTo(a - 20, tall); g.fill();
  } else for (let k = 0; k < Math.ceil(w / 32); k++) {
    const up = k % 2, way = up ? -0.95 : 0.95;
    let a = k * 34 + rnd(k, i) * 20, y = up ? tall + 4 : -4, A = way;
    g.strokeStyle = `rgba(${VEIN[i]},${0.2 + rnd(k, 9) * 0.22})`;
    g.lineWidth = 0.9 + rnd(k, 10) * 1.6;
    g.beginPath(); g.moveTo(a, y);
    for (let n = 0; n * 12 < tall * 1.45; n++) {
      A = clamp(A + (rnd(n, k + i * 40) - 0.5) * 1.1, way - 0.7, way + 0.7);
      a += Math.cos(A) * 12; y += Math.sin(A) * 12; g.lineTo(a, y);
    }
    g.stroke();
  }
  g.restore();
}
const sheet = (q, tall, cpu) => {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: cpu });
  c.width = Math.round(LONG * q); c.height = Math.round(tall * q);
  g.scale(c.width / LONG, c.height / tall);
  return [c, g];
};
// La bande, à q pixels par unité ; win : le trait d'argent de la flotte fantôme (null : cette victoire est coupée).
function printed(q, tall, win, cpu) {
  const [c, g] = sheet(q, tall, cpu), ends = g.createLinearGradient(0, 0, LONG, 0);
  for (const [k, col] of [[0, '#3b2a5c'], [PAD / LONG, '#1c0f33'], [1 - PAD / LONG, '#c79c48'], [1, '#e2cf9c']]) ends.addColorStop(k, col);
  g.fillStyle = ends; g.fillRect(0, 0, LONG, tall);
  for (let i = 0; i < 5; i++) cloth(g, i, at(EDGES[i]), (EDGES[i + 1] - EDGES[i]) * PX, tall);
  EDGES.forEach((v, i) => { g.fillStyle = i === 1 ? '#ece2fa' : INK; g.fillRect(at(v) - 1.5, 0, 3, tall); });
  for (let v = 0; v <= 100; v += 5) {
    if (EDGES.includes(v)) continue;
    const ten = v % 10 === 0;
    g.fillStyle = v < ORDER.low[0] ? 'rgba(240,232,252,0.95)' : INK;
    g.fillRect(at(v) - 1.5, tall - (ten ? 19 : 12), 3, ten ? 17 : 10);
  }
  if (win != null) {
    g.fillStyle = INK; g.fillRect(at(win) - 5, 60 + drop(tall), 10, tall - 102 - drop(tall));
    g.fillStyle = '#eef2f4'; g.fillRect(at(win) - 3, 60 + drop(tall), 6, tall - 104 - drop(tall));
  }
  return c;
}
// La même, hachurée le long de ses traits : ce que le mois a parcouru.
function hatched(base, q, tall, cpu) {
  const [c, g] = sheet(q, tall, cpu);
  g.drawImage(base, 0, 0, LONG, tall);
  g.beginPath(); g.rect(0, tall - 22, LONG, 20); g.clip();
  g.fillStyle = 'rgba(28,42,51,0.4)'; g.fillRect(0, 0, LONG, tall);
  g.strokeStyle = '#f7f1e3'; g.lineWidth = 3.2;
  for (let x = -30; x < LONG; x += 9) { g.beginPath(); g.moveTo(x, tall); g.lineTo(x + 22, tall - 24); g.stroke(); }
  return c;
}

// ---------- Ce qui est posé devant ----------
const STAR_PATH = typeof Path2D === 'undefined' ? null : new Path2D(STAR);
function star(g, x, y, size, gold) {
  const G = g.createLinearGradient(0, 4, 0, 56);
  G.addColorStop(0, gold ? '#f3c95a' : '#f4f7f8'); G.addColorStop(1, gold ? '#c98f1e' : '#aeb9bf');
  g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 64, size / 64); g.lineJoin = 'round';
  g.strokeStyle = INK; g.lineWidth = 15; g.stroke(STAR_PATH);
  g.strokeStyle = gold ? STAR_COL.white : '#8a68c8'; g.lineWidth = 9; g.stroke(STAR_PATH); // chaque étoile cerclée de la couleur de son côté
  g.fillStyle = G; g.fill(STAR_PATH); g.restore();
}
const shape = (...pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
// L'aiguille : un losange, la pointe à la couleur du palier, le pied en acier, un pivot d'argent. (x, y) : son pied.
function needle(g, x, y, deg, band) {
  const a = deg * Math.PI / 180, C = Math.cos(a), S = Math.sin(a), P = (px, py) => [x + px * C - py * S, y + px * S + py * C];
  const tip = P(0, -74), right = P(9, -37), foot = P(0, 0), left = P(-9, -37), mid = P(0, -37), all = shape(tip, right, foot, left);
  g.save(); g.lineJoin = 'round';
  g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 6; g.shadowOffsetY = 4;
  g.strokeStyle = CREAM; g.lineWidth = 7; g.stroke(all);
  g.shadowColor = 'transparent';
  g.fillStyle = STEEL; g.fill(all);
  g.fillStyle = POINT[band]; g.fill(shape(tip, right, left));
  g.fillStyle = 'rgba(0,0,0,0.2)'; g.fill(shape(tip, right, mid));
  g.fillStyle = 'rgba(255,255,255,0.14)'; g.fill(shape(foot, left, mid));
  g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(all);
  g.fillStyle = '#dfe5e8'; g.lineWidth = 2; g.beginPath(); g.arc(...mid, 6, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(mid[0] - 1.6, mid[1] - 1.8, 1.8, 0, 7); g.fill();
  g.restore();
}
// L'arrondi du tambour, dans l'ombre vers les bords.
const ROUND = [[0, 0.8], [0.05, 0.48], [0.16, 0.18], [0.34, 0.03], [0.5, 0], [0.66, 0.03], [0.84, 0.18], [0.95, 0.48], [1, 0.8]];

// Le tambour vu à l'abscisse x : son angle, le cosinus, le haut et la hauteur de la bande (plus basse vers les bords).
function curve(x, tall) {
  const a = Math.asin(clamp((x - WIDE / 2) / R, -1, 1)), c = Math.cos(a), hh = tall * (0.93 + 0.07 * c);
  return [a, c, TOP + (tall - hh) / 2 - (1 - c) * 5, hh];
}

// ---------- Le compas ----------
// frame(now, S) à chaque image. S : v (la valeur), from (le 1er du mois), rest (le point neutre), names (les cinq paliers, traduits),
// win (l'étoile d'argent, null sans cette victoire), dark (mode sombre). Rend la place des deux étoiles et du pied de l'aiguille
// (unités), ou null si rien n'est redessiné. cpu : peint par le processeur (voir smallCompass).
export function moralCompass(cv, cpu = false) {
  const g = cv.getContext('2d', { willReadFrequently: cpu }), faded = new Map(); // ce qui paraît ou s'efface : 0 à 1
  let tapes = null, tapeKey = '', still = '', last = 0, inked = false;
  let turn = null, speed = 0, foot = 0, lean = 0, home = null; // la bande (en points), sa vitesse, le pied de l'aiguille, son penchant, le point neutre
  Promise.all([document.fonts.load(NAME(30)), document.fonts.load(FIGURE)]).then(() => { inked = true; }, () => {});

  // Une valeur qui va de 0 à 1 selon ce qu'on veut voir, en douceur (ease : la part du chemin faite à cette image).
  const fade = (key, on, ease) => { const k = faded.has(key) ? faded.get(key) + (on - faded.get(key)) * ease : on; faded.set(key, k); return k; };

  function draw(S, dt, t, calm) {
    const k = cv.width / WIDE, high = cv.height / k, tall = high - TOP - FOOT, band = orderBand(S.v) + 2, dir = headingOf(S);
    const soft = (rate) => (calm ? 1 : 1 - Math.exp(-dt * rate));
    const roll = calm ? 0 : Math.sin(t * 0.55) * 2.6 + Math.sin(t * 0.23 + 1) * 1.8; // le compas flotte
    const U = at(turn) + roll, angle = (v) => (at(v) - U) / R, X = (v) => WIDE / 2 + Math.sin(clamp(angle(v), -Math.PI / 2, Math.PI / 2)) * R;
    const lo = at(Math.min(S.v, S.from)), hi = at(Math.max(S.v, S.from)), moved = hi - lo > 7;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(k, 0, 0, k, 0, 0);
    g.save(); g.beginPath(); g.roundRect(POST, 2, WIDE - 2 * POST, high - 10, 8); g.clip();
    g.fillStyle = S.dark ? '#22354a' : '#e6decb'; g.fillRect(0, 0, WIDE, high);
    // La bande, colonne par colonne, sur des pixels entiers (sinon des filets clairs entre deux colonnes).
    const q = tapes[0].width / LONG, step = Math.max(1, Math.round(2 * k));
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (let x = Math.floor(POST * k); x < (WIDE - POST) * k; x += step) {
      const [a, c, y, hh] = curve((x + step / 2) / k, tall), u = U + a * R;
      g.drawImage(moved && u > lo && u < hi ? tapes[1] : tapes[0], u * q, 0, Math.min(6, step / k / Math.max(0.3, c)) * q, tapes[0].height, x, y * k, step, hh * k);
    }
    g.setTransform(k, 0, 0, k, 0, 0);
    g.strokeStyle = INK; g.lineWidth = 2.8; // ses deux bords, d'un seul trait courbe
    for (const low of [0, 1]) {
      g.beginPath();
      for (let x = POST; x <= WIDE - POST; x += 12) { const [, , y, hh] = curve(x, tall); g.lineTo(x, y + low * hh); }
      g.stroke();
    }
    // Noms et chiffres sont imprimés sur la bande ; celui que le bord couperait glisse un peu, puis s'efface en entier.
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    const tip = X(foot);
    const put = (v, half, key, hide, write) => {
      const a = angle(v), c = Math.cos(a), x = clamp(X(v), POST + 7 + half * c, WIDE - POST - 7 - half * c);
      const seen = fade(key, +(Math.abs(x - X(v)) < 13 && !hide), soft(7));
      if (seen < 0.03 || Math.abs(a) > 1.4) return;
      g.save(); g.globalAlpha = seen; g.translate(x, TOP - (1 - c) * 5); g.scale(c, 1); write(); g.restore();
    };
    for (let v = 0; v <= 100; v += 10) put(v, 16, `f${v}`, Math.abs(X(v) - tip - dir * 9) < 28, () => { // jamais sous l'aiguille
      g.font = FIGURE;
      const edge = v % 100 && EDGES.includes(v) ? (v === ORDER.low[0] ? '#a294bd' : '#f3e2b4') : null; // sur la limite de deux paliers
      if (edge) { g.strokeStyle = edge; g.lineWidth = 7; g.strokeText(String(v), 0, tall - 25); }
      g.fillStyle = v < ORDER.low[0] ? PALE : INK; g.fillText(String(v), 0, tall - 25);
    });
    S.names.forEach((name, i) => {
      const room = (EDGES[i + 1] - EDGES[i]) * PX - 18, words = name.split(' '), end = words.pop(), two = words.length > 0 && room < 132;
      const lines = two ? [words.join(' '), end] : [name], size = two ? 23 : 30;
      g.font = NAME(size);
      const long = Math.max(...lines.map((s) => g.measureText(s).width)), px = long > room ? size * room / long : size, y = 38 + drop(tall);
      put((EDGES[i] + EDGES[i + 1]) / 2, Math.min(room, long) / 2, `n${i}`, false, () => {
        g.font = NAME(px); g.fillStyle = i < 2 ? PALE : INK;
        lines.forEach((s, j) => g.fillText(s, 0, two ? y - 11 + j * 22 : y));
      });
    });
    // Où elle était le 1er : un trait pointillé.
    if (moved && Math.abs(angle(S.from)) < 1.45) {
      const x = X(S.from), c = Math.cos(angle(S.from));
      for (let y = 58 + drop(tall); y < tall - 6; y += 9) {
        g.fillStyle = INK; g.fillRect(x - 2.5 * c, TOP + y - 1, 5 * c, 7);
        g.fillStyle = '#fff8e8'; g.fillRect(x - 1.5 * c, TOP + y, 3 * c, 5);
      }
    }
    // Le point neutre : un coin au pied de l'échelle ; l'aiguille se pose dessus quand le compas y est revenu.
    if (Math.abs(angle(home)) < 1.45) {
      const x = X(home), [, c, y, hh] = curve(x, tall), low = y + hh - 1, mark = shape([x - 14 * c, low], [x, low - 17], [x + 14 * c, low]);
      g.strokeStyle = CREAM; g.lineWidth = 5; g.stroke(mark);
      g.fillStyle = TEAL; g.fill(mark);
      g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(mark);
    }
    const shade = g.createLinearGradient(POST, 0, WIDE - POST, 0);
    for (const [p, a] of ROUND) shade.addColorStop(p, S.dark ? `rgba(10,18,30,${a})` : `rgba(58,52,62,${a * 0.66})`);
    g.fillStyle = shade; g.fillRect(0, 0, WIDE, high);
    if (S.dark) { g.fillStyle = 'rgba(16,26,40,0.24)'; g.fillRect(0, 0, WIDE, high); }
    g.fillStyle = `rgba(255,255,255,${S.dark ? 0.06 : 0.13})`; g.fill(shape([132, 0], [216, 0], [156, high], [72, high])); // le reflet de la vitre
    g.restore();
    g.strokeStyle = S.dark ? '#0c1420' : INK; g.lineWidth = 2.5;
    g.beginPath(); g.roundRect(POST - 0.5, 2, WIDE - 2 * POST + 1, high - 10, 8); g.stroke();
    // Les deux étoiles : sur leur point de l'échelle, ou dans leur montant quand il est hors de la vitre.
    const ride = (key, v, home, gold) => {
      const off = fade(key, +(Math.abs(v - turn) * PX / R > 1.14), soft(5)), x = X(v) + (home - X(v)) * off, y = 64 + 8 * off + drop(tall);
      star(g, x, y, 35, gold);
      return [x, y];
    };
    const silver = ride('silver', S.win ?? 0, POST / 2 - 1, false), gold = ride('gold', 100, WIDE - POST / 2 + 1, true);
    needle(g, tip, high - 3, lean + (calm ? 0 : clamp(speed * 0.12, -8, 8) + Math.sin(t * 2.1) * 0.7), band);
    return { silver, gold, foot: WIDE / 2 + Math.sin(clamp((foot - turn) * PX / R, -Math.PI / 2, Math.PI / 2)) * R }; // le pied, sans le flottement
  }

  return {
    // Une partie ou la carte qui s'ouvre : la bande est tout de suite à sa place ; at : elle part de cette valeur et tourne jusqu'à celle du jour.
    jump(at = null) {
      turn = at === null ? null : clamp(at, ...STOPS);
      foot = at ?? 0; speed = lean = 0; still = ''; faded.clear();
    },
    frame(now, S) {
      const k = cv.width / WIDE, tall = cv.height / k - TOP - FOOT, calm = !animationsOn();
      const q = Math.min(2.5, k), key = `${q}|${tall}|${S.win}`;
      if (key !== tapeKey) { const base = printed(q, tall, S.win, cpu); tapes = [base, hatched(base, q, tall, cpu)]; tapeKey = key; still = ''; last = 0; }
      const goal = clamp(S.v, ...STOPS), sig = `${S.v}|${S.from}|${S.rest}|${S.names}|${S.dark}|${inked}`;
      home ??= S.rest;
      if (turn === null || calm) {
        if (calm && sig === still) return null; // animations coupées : redessinée quand elle change
        turn = goal; foot = S.v; home = S.rest; speed = 0; lean = headingOf(S) * LEAN; last = now; still = sig;
        return draw(S, 0, now / 1000, calm);
      }
      still = '';
      const rest = Math.abs(goal - turn) < 0.02 && Math.abs(speed) < 0.02 && Math.abs(foot - S.v) < 0.02 && Math.abs(lean - headingOf(S) * LEAN) < 0.1 && Math.abs(home - S.rest) < 0.02;
      if (rest && now - last < 100) return null; // au repos, elle flotte de deux pixels par seconde : dix images par seconde suffisent
      const dt = clamp((now - last) / 1000, 0, 0.1);
      last = now;
      for (let i = 0; i < 3; i++) { speed += ((goal - turn) * 10 - speed * 5.2) * dt / 3; turn += speed * dt / 3; } // un ressort dans l'huile
      foot += (S.v + (turn - goal) - foot) * (1 - Math.exp(-dt * 9));
      lean += (headingOf(S) * LEAN - lean) * (1 - Math.exp(-dt * 4));
      home += (S.rest - home) * (1 - Math.exp(-dt * 3));
      return draw(S, dt, now / 1000, false);
    },
  };
}
// Où va le mois : −1 vers l'étoile d'argent, 1 vers l'étoile d'or, 0 tant qu'il n'a pas bougé d'un vingtième de point.
export const headingOf = ({ v, from }) => (Math.abs(v - from) < 0.05 ? 0 : Math.sign(v - from));

// ---------- En petit ----------
// La bande autour de l'aiguille, sans le nom des paliers (écrit à côté) ni les montants : le même dessin, réduit et découpé.
const SMALL = { k: 0.465, tall: 100, sill: 8 }; // px par unité ; unités : la hauteur du compas entier, son bord du bas qu'on ne voit pas
const NONE = ['', '', '', '', ''];
// Tout par le processeur : une toile aussi petite que cv l'est toujours dans Firefox, et y copier une toile de la carte graphique
// fige la page jusqu'à ce que la carte ait fini tout son travail (dix fois par seconde ici ; docs/code-health.md, « Two kinds of canvas »).
export function smallCompass(cv) {
  const all = document.createElement('canvas'), compass = moralCompass(all, true), g = cv.getContext('2d');
  return {
    jump: compass.jump,
    // q : pixels de l'écran par px de l'interface ; cv est déjà à sa taille.
    frame(now, S, q) {
      const k = SMALL.k * q, w = Math.round(WIDE * k), tall = Math.round(SMALL.tall * k);
      if (all.width !== w || all.height !== tall) { all.width = w; all.height = tall; }
      const at = compass.frame(now, { ...S, names: NONE });
      if (!at) return;
      const x = clamp(at.foot * k - cv.width / 2, (POST + 2) * k, (WIDE - POST - 2) * k - cv.width), y = (SMALL.tall - SMALL.sill) * k - cv.height;
      g.clearRect(0, 0, cv.width, cv.height);
      g.drawImage(all, Math.round(x), Math.round(y), cv.width, cv.height, 0, 0, cv.width, cv.height);
    },
  };
}
