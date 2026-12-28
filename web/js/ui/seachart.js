// La carte marine de la page du conseiller (ui/advisorpage.js ; choix du propriétaire, 2026-12-28) : la route vers la victoire en carte
// peinte. Une bouée par étape (numéro, ✓ une fois faite, un anneau qui se remplit quand elle se compte), la route suivie en trait
// plein jusqu'à l'étape en cours, en pointillé ensuite ; un navire du joueur près d'elle ; la médaille au bout. Le nombre d'étapes
// change d'un conseiller à l'autre : les bouées se rangent seules, sur trois rangs, et la terre se dessine autour de leur route.
import { h, tips } from './dom.js';
import { fittedShip } from './livingsea.js';
import { hash } from './pixel.js';
import { bay } from './pixelship.js';

const CW = 732, CH = 322, DOT = 1.5; // la carte, en pixels de l'interface sur un panneau de largeur normale ; un pixel du dessin
const ROWS = [46, 138, 236], EDGE = 82, END = [622, 248], MEDAL = 1.6; // MEDAL : la place de la médaille, en bouées
const at = (v, of) => `${(v / of) * 100}%`;

// ---------- La route ----------
const plans = new Map(); // nombre d'étapes → { pts, sea }
function plan(n) {
  if (plans.has(n)) return plans.get(n);
  const last = Math.max(1, Math.min(n, Math.round((n + MEDAL) / 3 - MEDAL))), first = Math.ceil((n - last) / 2), second = n - last - first;
  const wave = (x) => 11 * Math.cos((x / CW) * Math.PI * 5), row = (k, y, x) => Array.from({ length: k }, (_, i) => { const p = x(i); return [p, y + wave(p)]; });
  const wide = CW - EDGE * 2, step = Math.min(170, (END[0] - 40 - EDGE) / last);
  const pts = [
    ...row(first, ROWS[0], (i) => (first > 1 ? EDGE + (wide * i) / (first - 1) : CW / 2)),
    ...row(second, ROWS[1], (i) => (second > 1 ? CW - EDGE - (wide * i) / (second - 1) : CW / 2)),
    ...row(last, ROWS[2], (i) => END[0] - 40 - (last - i) * step),
  ];
  const made = { pts, sea: paintSea([...pts, END]) };
  plans.set(n, made);
  return made;
}
// Une courbe douce qui passe par tous les points (Catmull-Rom, en Bézier) ; upto : jusqu'à ce point seulement, sur le même tracé.
function curve(P, upto = P.length - 1) {
  const k = 0.2;
  let d = `M${P[0]}`;
  for (let i = 0; i < upto; i++) {
    const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], e = P[i + 2] || c;
    d += `C${b[0] + (c[0] - a[0]) * k} ${b[1] + (c[1] - a[1]) * k} ${c[0] - (e[0] - b[0]) * k} ${c[1] - (e[1] - b[1]) * k} ${c}`;
  }
  return d;
}

// ---------- La mer et la terre, peintes une fois par nombre d'étapes ----------
const rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const SEA = ['#5d9ab4', '#6fa9bf', '#83b7ca', '#99c6d4', '#b3d6dd', '#cde6e6'].map(rgb), LAND = ['#e9d9ab', '#cfc98d', '#a9b877', '#8aa466', '#9a9468', '#b9ab86'].map(rgb);
const SAND = rgb('#f3e6bd'), FOAM = rgb('#f2fbf6'), INK = rgb('#6d6a45'), SHORE = 0.66;
const pick = (list, k) => list[Math.max(0, Math.min(list.length - 1, Math.floor(k)))];
function noise(seed, s, x, y) {
  const i = Math.floor(x / s), j = Math.floor(y / s), soft = (k) => k * k * (3 - 2 * k), u = soft(x / s - i), v = soft(y / s - j);
  const k = (a, b) => (hash(a + seed * 91, b + s * 7) % 1000) / 1000;
  return (k(i, j) * (1 - u) + k(i + 1, j) * u) * (1 - v) + (k(i, j + 1) * (1 - u) + k(i + 1, j + 1) * u) * v;
}
function paintSea(route) {
  const W = Math.round(CW / DOT), H = Math.round(CH / DOT), cv = h('canvas.sea-paint', { 'aria-hidden': 'true' });
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), im = g.createImageData(W, H), high = new Float32Array(W * H);
  // Le relief : un bruit doux, creusé le long de la route pour qu'aucune bouée ne touche terre.
  const lane = [];
  for (let i = 0; i < route.length - 1; i++) for (let k = 0; k < 8; k++) lane.push([0, 1].map((a) => (route[i][a] + ((route[i + 1][a] - route[i][a]) * k) / 8) / DOT));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let near = 1e9;
    for (const [a, b] of lane) { const q = (x - a) ** 2 + ((y - b - 6) * 1.25) ** 2; if (q < near) near = q; }
    high[y * W + x] = 0.55 * noise(3, 58, x, y) + 0.28 * noise(5, 24, x, y) + 0.17 * noise(9, 9, x, y) + Math.min(0.32, Math.max(-0.5, (Math.sqrt(near) - 40) * 0.013));
  }
  const of = (x, y) => high[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = of(x, y), o = (y * W + x) * 4, b = bay(x, y), deep = SHORE - v;
    let c;
    if (deep <= 0) {
      c = deep > -0.018 ? SAND : pick(LAND, (-deep / 0.3) * 5 + b + (of(x - 1, y - 1) - v) * 13);
      if (Math.min(of(x - 1, y), of(x + 1, y), of(x, y - 1), of(x, y + 1)) < SHORE) c = INK; // le trait de côte
    } else {
      const k = 1 - Math.min(1, deep / 0.42);
      c = deep < 0.012 ? FOAM : pick(SEA, k * k * 5 + b);
      if (deep > 0.05 && Math.abs(((deep * 9) % 1) - 0.5) < 0.03) c = pick(SEA, k * 4 - 1); // les lignes de sonde
    }
    im.data.set([...c, 255], o);
  }
  g.putImageData(im, 0, 0);
  return cv;
}

// ---------- La carte ----------
const SVG = 'http://www.w3.org/2000/svg';
const path = (cls, d) => { const p = document.createElementNS(SVG, 'path'); p.setAttribute('class', cls); p.setAttribute('d', d); return p; };
function lines(pts, now) {
  const s = document.createElementNS(SVG, 'svg'), all = [...pts, END], sofar = curve(all, now);
  s.setAttribute('viewBox', `0 0 ${CW} ${CH}`); s.setAttribute('aria-hidden', 'true');
  const grid = [...[1, 2, 3, 4, 5].map((i) => `M${i * 122} 0V${CH}`), ...[1, 2, 3].map((i) => `M0 ${i * 102}H${CW}`)].join('');
  s.append(path('sea-grid', grid), path('sea-ahead', curve(all)), path('sea-bed', sofar), path('sea-sofar', sofar));
  return s;
}
const LEN = 74, TALL = 40;
function boat(state, ship, [x, y]) {
  const art = fittedShip(state, ship, LEN, TALL).d.a, cv = h('canvas.sea-ship', { 'aria-hidden': 'true' }), left = x > CW - LEN - 40;
  cv.width = art.width; cv.height = art.height;
  cv.getContext('2d').drawImage(art, 0, 0);
  Object.assign(cv.style, { left: at(left ? x - 26 - art.width : x + 26, CW), top: at(y - 2 - art.height, CH) });
  return cv;
}
/** stages, at : advisorRoute (sim/advisors.js) ; on : l'étape montrée sous la carte ; ship : le navire à dessiner, ou null ; onPick(clé). */
export function seaChart(state, { stages, at: now, on, medal, ship, onPick }) {
  const { pts, sea } = plan(stages.length);
  return h('div.sea-chart', [sea, lines(pts, now), ship ? boat(state, ship, pts[now]) : null,
    ...stages.flatMap((s, i) => {
      const [x, y] = pts[i], here = i === now, done = s.ok && !here, [k, n] = s.count || [0, 0], part = !done && !here && k > 0 && n > 0;
      const cls = [here ? 'now' : done ? 'done' : part ? 'part' : '', i === on ? 'on' : ''].filter(Boolean).join(' '), place = { left: at(x, CW), top: at(y, CH) };
      return [
        h('button.sea-buoy', { type: 'button', class: cls || null, title: tips([s.name, s.goal]), 'aria-pressed': i === on ? 'true' : 'false', style: { ...place, '--p': Math.round(Math.min(1, n ? k / n : 0) * 100) }, onclick: () => onPick(s.key) }, done ? '✓' : String(i + 1)),
        h('div.sea-name', { class: cls || null, style: { ...place, '--w': `${Math.round(Math.min(here ? 200 : 126, 2 * (Math.min(x, CW - x) - 5)))}px` } }, [h('span', s.name), !done && n > 1 && (here || k > 0) ? h('small', `${k} / ${n}`) : null]),
      ];
    }),
    h('span.sea-end', { style: { left: at(END[0], CW), top: at(END[1] + 6, CH) }, 'aria-hidden': 'true' }, medal)]);
}
