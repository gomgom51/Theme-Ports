// Les colis des offres discrètes, en pixels (choix du propriétaire, 2026-12-24 : « a rework on the parcels […] size, color
// and package »). La taille suit la paie, jamais le contenu : emballage et couleur sortent du port d'arrivée et de la date
// limite, que l'offre garde une fois le colis à bord. Ce qu'il contient vraiment (`nature`) n'est lu nulle part ici : personne
// ne le dit. Le décor (ruelle, quai, hangar, cale) est peint une fois par décor et gardé ; le colis est posé dessus, sur sa
// propre toile, pour bouger au survol de la carte (style.css).
import { R, hash, BAYER, rgb } from './pixel.js';
import { h } from './dom.js';
import { pixelRatio } from './scale.js';

const PARCEL_PX = 3; // px de l'interface par pixel dessiné, au moins
const W = 200, H = 74, FLOOR = 50, STAND = 65; // le décor ; le haut du sol ; la ligne où le colis est posé
const INK = '#17131b';

// ---------- L'allure d'un colis ----------
const SIZES = [450000, 800000]; // paie à partir de laquelle un colis est moyen, puis gros
const hashText = (s) => { let v = 7; for (const c of s) v = (v * 31 + c.charCodeAt(0)) >>> 0; return v; };
export function parcelLook(o) {
  const k = hashText(`${o.to}${o.deadline}`);
  return { size: SIZES.filter((s) => o.pay >= s).length, kind: k % KINDS.length, tone: (k >>> 5) % 3 };
}

// ---------- Les emballages ----------
const mixc = (a, b, k) => { const A = rgb(a), B = rgb(b); return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; };
const lite = (c, k = 0.35) => mixc(c, '#ffe9c0', k), deep = (c, k = 0.4) => mixc(c, '#1c1026', k);
// Une boîte vue un peu d'en haut : dessus clair, face, bas dans l'ombre, contour d'encre. Rend la face [x, y, w, h].
function block(g, w, hh, c, top = Math.max(3, Math.round(hh * 0.24))) {
  R(g, 1, 0, w - 2, hh, INK); R(g, 0, top, w, hh - top - 1, INK);
  R(g, 2, 1, w - 4, top - 1, lite(c)); R(g, 1, top, w - 2, hh - top - 1, c);
  R(g, 1, top, w - 2, 1, deep(c, 0.25)); R(g, w - 4, top + 1, 3, hh - top - 2, deep(c, 0.2)); R(g, 1, hh - 3, w - 2, 2, deep(c));
  return [1, top + 1, w - 2, hh - top - 2];
}
const scrawl = (g, x, y, w, rows, c = '#6a6470') => { for (let i = 0; i < rows; i++) R(g, x, y + i * 2, w - (i % 2 ? 2 : 0), 1, c); };

// box : les trois dessins. card : la taille sur la carte de ce qui est plus petit que les autres pour de vrai (choix du
// propriétaire, 2026-12-25 : les tailles vraies des films aussi sur les cartes) ; les six autres y sont déjà.
const KINDS = [
  // Le carton : ruban adhésif, étiquette griffonnée, ficelle.
  { box: [[24, 18], [35, 25], [47, 33]], tones: ['#c08b52', '#d3cbb8', '#6d8fae'], draw(g, w, hh, c, s) {
    const [x, y, fw, fh] = block(g, w, hh, c), m = Math.round(w * 0.42), t = s + 3;
    R(g, m, 1, t, y - 1, '#e8dcc0'); R(g, m, y, t, Math.round(fh * 0.45), '#d8c9a4');
    R(g, x + fw - 11 - s * 2, y + fh - 8 - s, 8 + s * 2, 6 + s, '#f3eee2'); scrawl(g, x + fw - 10 - s * 2, y + fh - 7 - s, 5 + s * 2, 2 + (s > 1 ? 1 : 0));
    if (s) for (const X of [x + 4, x + 10]) { R(g, X, y + 2, 1, 7, deep(c, 0.6)); R(g, X - 1, y + 3, 3, 1, deep(c, 0.6)); R(g, X - 2, y + 4, 5, 1, deep(c, 0.6)); } // « haut »
  } },
  // La caisse : planches, montants cloués, le verre du fragile au pochoir.
  { box: [[26, 19], [37, 27], [50, 35]], tones: ['#b98a55', '#4f8a86', '#a8553c'], draw(g, w, hh, c, s) {
    const [x, y, fw, fh] = block(g, w, hh, c), p = s ? 5 : 4;
    for (let j = y + p; j < y + fh - 1; j += p + 1) R(g, x, j, fw, 1, deep(c, 0.5));
    for (let i = 0; i < 26 + s * 14; i++) R(g, x + Math.min(hash(i, 3) % fw, fw - 2), y + (hash(i, 9) % fh), 2, 1, i % 3 ? deep(c, 0.18) : lite(c, 0.2));
    const b = 3 + s;
    for (const X of [x, x + fw - b]) { R(g, X, y - 1, b, fh + 1, lite(c, 0.18)); R(g, X + (X === x ? b - 1 : 0), y, 1, fh, deep(c, 0.55)); for (const Y of [y + 1, y + fh - 3]) R(g, X + 1, Y, 1, 1, '#f0e2c0'); }
    if (s) { const X = x + Math.round(fw / 2) - 3, Y = y + Math.round(fh / 2) - 5, k = deep(c, 0.75); R(g, X, Y, 7, 1, k); R(g, X, Y, 1, 4, k); R(g, X + 6, Y, 1, 4, k); R(g, X + 1, Y + 4, 5, 1, k); R(g, X + 3, Y + 5, 1, 3, k); R(g, X + 1, Y + 8, 5, 1, k); }
  } },
  // La malle : coins de laiton, deux serrures, une poignée.
  { box: [[27, 18], [38, 25], [52, 33]], tones: ['#3f6d95', '#8c3a44', '#3d7f6a'], draw(g, w, hh, c, s) {
    const [x, y, fw, fh] = block(g, w, hh, c), b = 3 + s, B = '#d9a94a', D = '#8f6a22';
    R(g, x, y + Math.round(fh * 0.34), fw, 1, deep(c, 0.7)); R(g, x, y + Math.round(fh * 0.34) + 1, fw, 1, lite(c, 0.25));
    for (const [X, Y] of [[x, y - 1], [x + fw - b, y - 1], [x, y + fh - b], [x + fw - b, y + fh - b]]) { R(g, X, Y, b, b, B); R(g, X, Y + b - 1, b, 1, D); R(g, X + 1, Y + 1, 1, 1, '#fff0c0'); }
    for (const k of [0.27, 0.68]) { const X = x + Math.round(fw * k), Y = y + Math.round(fh * 0.34) - 1; R(g, X, Y, 3, 4 + s, B); R(g, X, Y + 3 + s, 3, 1, D); }
    const m = x + Math.round(fw / 2) - 3 - s; R(g, m, y + Math.round(fh * 0.55), 7 + 2 * s, 1, INK); R(g, m, y + Math.round(fh * 0.55), 1, 3, INK); R(g, m + 6 + 2 * s, y + Math.round(fh * 0.55), 1, 3, INK); R(g, m, y + Math.round(fh * 0.55) + 3, 7 + 2 * s, 1 + (s > 1), '#5a3a22');
  } },
  // La valise : deux sangles, une poignée, les étiquettes de voyages qu'elle n'a pas faits.
  { box: [[24, 20], [33, 27], [44, 35]], card: [[18, 16], [24, 20], [33, 27]], tones: ['#9a5a30', '#c08a4a', '#5b4a78'], draw(g, w, hh, c, s) {
    const top = 4 + s, m = Math.round(w / 2);
    R(g, m - 5 - s, 0, 10 + 2 * s, top + 1, INK); g.clearRect(m - 3 - s, 2, 6 + 2 * s, top - 1);
    R(g, 1, top, w - 2, hh - top, INK); R(g, 0, top + 1, w, hh - top - 2, INK);
    R(g, 1, top + 1, w - 2, hh - top - 2, c); R(g, 2, top + 1, w - 4, 1, lite(c)); R(g, 1, hh - 4, w - 2, 3, deep(c)); R(g, w - 3, top + 2, 2, hh - top - 4, deep(c, 0.25));
    for (const k of [0.2, 0.74]) { const X = Math.round(w * k); R(g, X, top + 1, 2 + (s > 0), hh - top - 2, deep(c, 0.55)); R(g, X, top + 5 + s, 3 + (s > 0), 3, '#e3c26a'); }
    const P = [['#d8483d', 0.42, 0.3], ['#f0e2c0', 0.52, 0.55], ['#2f8f9a', 0.36, 0.66]];
    P.slice(0, 1 + s).forEach(([k, a, b], i) => { const X = Math.round(w * a), Y = top + Math.round((hh - top) * b), n = 4 + s; R(g, X, Y, n + (i === 1 ? 2 : 0), n - (i === 1), k); R(g, X + 1, Y + 1, n - 2, 1, i === 1 ? '#c0392b' : '#fff3d6'); });
  } },
  // Le sac de jute, fermé par une corde.
  { box: [[22, 22], [30, 30], [40, 38]], tones: ['#b79c68', '#a88a7a', '#8f9a6e'], draw(g, w, hh, c, s) {
    const n = 5 + s * 2, m = Math.round(w / 2), rows = [];
    for (let j = 0; j < hh; j++) { const q = (j - n) / (hh - n); rows.push(j < n - 1 ? 3 + s + (j === 0) * 1 : j < n + 1 ? 2 + s : Math.round((w / 2) * Math.min(1, 0.46 + 0.62 * Math.sin(Math.min(1, q * 1.15) * 1.9)) * (j > hh - 3 ? 0.93 : 1))); }
    rows.forEach((r, j) => R(g, m - r, j, 2 * r, 1, INK));
    rows.forEach((r, j) => { if (j && j < hh - 1 && r > 1) { R(g, m - r + 1, j, 2 * r - 2, 1, c); R(g, m + Math.round(r * 0.45), j, r - 1 - Math.round(r * 0.45), 1, deep(c, 0.28)); if (j > n) R(g, m - r + 2, j, 2, 1, lite(c, 0.3)); } });
    for (let j = n + 2; j < hh - 2; j += 2) for (let i = -rows[j] + 3 + (j % 4 ? 1 : 0); i < rows[j] - 3; i += 4) R(g, m + i, j, 1, 1, deep(c, 0.3));
    R(g, 0, 0, 0, 0, c); R(g, m - 3 - s, n - 1, 6 + 2 * s, 2, '#e9d7a6'); R(g, m + 2 + s, n + 1, 1, 4 + s, '#e9d7a6'); R(g, m + 4 + s, n + 1, 1, 3 + s, '#e9d7a6');
    if (s) { const X = m - 6 - s, Y = Math.round(hh * 0.58); R(g, X, Y, 8 + s, 6 + s, lite(c, 0.45)); for (let i = 0; i < 8 + s; i += 2) { R(g, X + i, Y, 1, 1, deep(c, 0.6)); R(g, X + i, Y + 5 + s, 1, 1, deep(c, 0.6)); } }
  } },
  // Le tonnelet, cerclé de fer.
  { box: [[20, 21], [26, 29], [34, 38]], tones: ['#a9713c', '#b04a3a', '#3f7396'], draw(g, w, hh, c, s) {
    const m = w / 2, r = (j) => Math.round(m * (0.86 + 0.14 * Math.sin((j / (hh - 1)) * Math.PI)));
    for (let j = 0; j < hh; j++) { const q = r(j) - (j < 1 || j > hh - 2 ? 1 : 0); R(g, m - q, j, 2 * q, 1, INK); if (j && j < hh - 1) { R(g, m - q + 1, j, 2 * q - 2, 1, c); R(g, m - q + 2, j, 2, 1, lite(c, 0.4)); R(g, m + Math.round(q * 0.5), j, q - 1 - Math.round(q * 0.5), 1, deep(c, 0.32)); } }
    for (let i = -2; i <= 2; i++) for (let j = 4; j < hh - 1; j++) R(g, m + Math.round((i * r(j)) / 2.7), j, 1, 1, deep(c, 0.45));
    R(g, m - r(1) + 2, 1, 2 * r(1) - 4, 2 + (s > 0), lite(c, 0.5)); R(g, m - r(1) + 2, 3 + (s > 0), 2 * r(1) - 4, 1, deep(c, 0.6));
    for (const k of s ? [0.2, 0.42, 0.7, 0.88] : [0.24, 0.74]) { const j = Math.round(hh * k), q = r(j); R(g, m - q + 1, j, 2 * q - 2, 2, '#5b6270'); R(g, m - q + 2, j, 4, 1, '#b8c2cc'); }
    const b = Math.round(hh * 0.56); R(g, m - 1, b, 3, 3, INK); R(g, m, b, 1, 1, '#e9d7a6');
  } },
  // Le tapis roulé : la spirale d'un bout, les franges de l'autre, deux ficelles.
  { box: [[34, 12], [48, 16], [64, 21]], tones: ['#a83a3a', '#2f6f86', '#c08a2e'], draw(g, w, hh, c, s) {
    const e = Math.round(hh * 0.5);
    R(g, e, 0, w - e - 2, hh, INK); R(g, e, 1, w - e - 3, hh - 2, c); R(g, e, 2, w - e - 3, 2, lite(c, 0.3)); R(g, e, hh - 4, w - e - 3, 3, deep(c));
    const P = '#f0dcae';
    for (let x = e + 4; x < w - 8; x += 7 + s) { const Y = Math.round(hh / 2) - 1; R(g, x, Y, 3, 1, P); R(g, x + 1, Y - 1, 1, 3, P); if (s) { R(g, x + 4, Y - 3, 1, 1, P); R(g, x + 4, Y + 3, 1, 1, P); } }
    for (let j = 1; j < hh - 1; j += 2) R(g, w - 3, j, 3, 1, '#e9d7a6');
    for (const k of [0.36, 0.72]) R(g, Math.round(w * k), 0, 2, hh, '#d9c48e');
    for (let j = 0; j < hh; j++) { const q = Math.round(e * Math.sqrt(Math.max(0, 1 - ((j + 0.5 - hh / 2) / (hh / 2)) ** 2))); R(g, e - q, j, 2 * q, 1, INK); if (q > 1 && j && j < hh - 1) R(g, e - q + 1, j, 2 * q - 2, 1, lite(c, 0.18)); }
    const q = Math.round(e * 0.55); R(g, e - q, Math.round(hh / 2) - q, 2 * q, 2 * q, deep(c, 0.6)); R(g, e - q + 1, Math.round(hh / 2) - q + 1, 2 * q - 2, 2 * q - 2, lite(c, 0.3)); R(g, e - 1, Math.round(hh / 2) - 1, 2, 2, INK);
  } },
  // Le paquet cadeau : le moins discret de tous.
  { box: [[22, 22], [30, 30], [40, 39]], card: [[15, 16], [18, 19], [22, 23]], tones: ['#d2517a', '#2f9a8a', '#e0ac34'], draw(g, w, hh, c, s) {
    const bow = 5 + s, k = c === '#e0ac34' ? '#c0392b' : '#ffe08a', t = 3 + s;
    g.save(); g.translate(0, bow); const [x, y, fw, fh] = block(g, w, hh - bow, c); const m = Math.round(w / 2);
    for (let i = 0; i < 9 + s * 9; i++) { const X = x + 1 + (hash(i, 5) % (fw - 3)), Y = y + 1 + (hash(i, 11) % (fh - 4)); R(g, X, Y, 1 + (s > 0), 1 + (s > 0), lite(c, 0.6)); }
    R(g, m - Math.floor(t / 2), 1, t, hh - bow - 2, k); R(g, m - Math.floor(t / 2) + t - 1, y, 1, fh, deep(k, 0.3)); g.restore();
    for (const d of [-1, 1]) { const X = d < 0 ? m - bow - 2 : m + 1; R(g, X, 0, bow + 2, bow + 1, INK); R(g, X + 1, 1, bow, bow - 1, k); R(g, X + (d < 0 ? 3 : 2), 2, bow - 3, bow - 3, deep(k, 0.45)); }
    R(g, m - 2, 1, 4, bow + 1, INK); R(g, m - 1, 2, 2, bow - 1, lite(k, 0.4));
  } },
];
const GIFT = KINDS[7];

const memo = new Map();
const kept = (key, f) => { let v = memo.get(key); if (!v) memo.set(key, v = f()); return v; };
function sheet(w, hh, f) { const c = document.createElement('canvas'); c.width = w; c.height = hh; const g = c.getContext('2d'); f(g, c); return c; }
// Le dessin gardé, posé sur une toile à lui, `dots` points de l'écran par pixel : un nombre entier, net à tous les zooms.
function blown(src, dots) {
  const c = sheet(src.width * dots, src.height * dots, (g, el) => { g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, el.width, el.height); });
  c.style.width = `${c.width / pixelRatio()}px`;
  return c;
}
// Le colis seul, un pixel par pixel : aussi pour les films (ui/bigmob.js, `parcel`).
export const parcelSprite = ({ kind, size, tone }) => kept(`p${kind}|${size}|${tone}`, () => { const K = KINDS[kind], [w, hh] = K.box[size]; return sheet(w, hh, (g) => K.draw(g, w, hh, K.tones[tone], size)); });

// Le même, à sa vraie taille à côté des autres : un cadeau n'est pas grand comme un tonneau, même bien payé.
function onCard(look) {
  const K = KINDS[look.kind], [w, hh] = (K.card || K.box)[look.size];
  if (!K.card) return parcelSprite(look);
  const fine = K === GIFT ? look.size - 2 : Math.max(0, look.size - 1); // moins de détails : le nœud et les étiquettes suivent la taille
  return kept(`c${look.kind}|${look.size}|${look.tone}`, () => sheet(w, hh, (g) => K.draw(g, w, hh, K.tones[look.tone], fine)));
}
const raised = (look) => { const K = KINDS[look.kind]; return !!K.card && K.card[look.size][0] < 30; }; // posé sur quelque chose, à hauteur de lampe

// ---------- Ce qui porte un petit colis ----------
const LIFT = 21, TOP = STAND - LIFT, MID = W / 2; // la hauteur du support, son dessus, son milieu
function stool(g) {
  const x = MID - 15;
  for (const X of [2, 24]) { R(g, x + X, TOP + 4, 5, LIFT, INK); R(g, x + X + 1, TOP + 4, 3, LIFT - 1, '#8a6440'); }
  R(g, x + 5, TOP + 13, 20, 4, INK); R(g, x + 5, TOP + 14, 20, 2, '#7a5636');
  R(g, x - 1, TOP - 2, 32, 8, INK); R(g, x, TOP - 1, 30, 3, '#c09462'); R(g, x, TOP + 2, 30, 3, '#8f6a42');
}
const STANDS = {
  ruelle(g) { // une poubelle et son couvercle
    const x = MID - 14;
    R(g, x, TOP + 4, 28, LIFT, INK); R(g, x + 1, TOP + 5, 26, LIFT - 2, '#5d6472'); R(g, x + 22, TOP + 5, 5, LIFT - 2, '#454c58'); R(g, x + 2, TOP + 7, 2, LIFT - 5, '#8b94a2');
    for (const X of [5, 10, 15, 20]) R(g, x + X, TOP + 7, 1, LIFT - 5, '#444b57');
    R(g, x - 2, TOP - 2, 32, 7, INK); R(g, x - 1, TOP - 1, 30, 3, '#9aa3b0'); R(g, x - 1, TOP + 2, 30, 2, '#6c7482');
  },
  quai(g) { // une bitte d'amarrage, son cordage
    const x = MID - 9;
    R(g, x, TOP + 6, 18, LIFT - 3, INK); R(g, x + 1, TOP + 6, 16, LIFT - 4, '#4b5160'); R(g, x + 2, TOP + 6, 3, LIFT - 4, '#7a8292'); R(g, x - 4, STAND - 3, 26, 5, INK); R(g, x - 3, STAND - 2, 24, 3, '#5a6070');
    R(g, x - 6, TOP - 2, 30, 9, INK); R(g, x - 5, TOP - 1, 28, 3, '#8a92a2'); R(g, x - 5, TOP + 2, 28, 4, '#565d6c');
    for (let i = 0; i < 3; i++) { R(g, x - 1, TOP + 10 + i * 3, 20, 2, '#b79c68'); R(g, x - 1, TOP + 11 + i * 3, 20, 1, '#8a7248'); }
  },
  hangar: stool, cale: stool,
};

// ---------- Les décors ----------
// Chaque décor rend la teinte d'un point sous une lumière blanche ; la lampe (x, y), chaude et tramée, fait le reste.
const clampB = (v) => Math.max(0, Math.min(255, Math.round(v)));
const brick = (x, y) => { const row = Math.floor(y / 5), X = x + (row % 2) * 5; return y % 5 === 4 || X % 10 === 9 ? '#4c3a48' : ['#8a5148', '#7c4a4a', '#96594a', '#84504e'][hash(Math.floor(X / 10), row) % 4]; };
const plank = (x, y) => (x % 13 === 12 ? '#2c2028' : hash(Math.floor(x / 13) * 7 + (x % 3), Math.floor(y / 6)) % 9 === 0 ? '#5a4236' : ['#74563f', '#6b4e3a', '#7d5e46'][Math.floor(x / 13) % 3]);
const cobble = (x, y) => { const row = Math.floor((y - FLOOR) / 4), X = x + (row % 2) * 4 + row; return (y - FLOOR) % 4 === 3 || X % 9 === 8 ? '#3a3644' : ['#6c6878', '#777284', '#625e70'][hash(Math.floor(X / 9), row) % 3]; };
const boards = (x, y) => { const row = Math.floor((y - FLOOR) / 6); return (y - FLOOR) % 6 === 5 || (x + row * 23) % 41 === 0 ? '#332620' : ['#80603f', '#8a6846', '#745538'][row % 3]; };
const PLACES = {
  // Une ruelle : la lampe au bout de sa potence, une fenêtre éclairée, des poubelles.
  ruelle: { lamp: [104, 8], ambient: [0.42, 0.38, 0.62], at(x, y) {
    if (y >= FLOOR) return cobble(x, y);
    if (x >= 22 && x < 40 && y >= 12 && y < 30) return x === 22 || x === 39 || y === 12 || y === 29 || x === 30 || y === 20 ? '#2a1f2a' : '!#ffcf7a';
    if (x >= 150 && x < 176 && y >= 14) return x === 150 || x === 175 || y === 14 ? '#2a1f2a' : (x - 150) % 6 === 0 ? '#2f4a4e' : '#3d6064'; // une porte
    return brick(x, y);
  }, extra(g) {
    R(g, 84, 6, 21, 2, '#20202a'); R(g, 84, 2, 2, 12, '#20202a'); // la potence
    for (const [X, hh, c] of [[48, 15, '#565d6a'], [61, 12, '#4a515e']]) { R(g, X, FLOOR + 3 - hh, 11, hh, INK); R(g, X + 1, FLOOR + 4 - hh, 9, hh - 2, c); R(g, X + 2, FLOOR + 4 - hh, 1, hh - 2, '#8b94a2'); R(g, X - 1, FLOOR + 2 - hh, 13, 2, INK); R(g, X, FLOOR + 2 - hh, 11, 1, '#7a8290'); }
  } },
  // Le quai : la lune, l'eau qui brille, un navire amarré, des bittes.
  quai: { lamp: [97, 7], ambient: [0.5, 0.52, 0.86], at(x, y) {
    if (y >= FLOOR) return y < FLOOR + 2 ? '#8d8a94' : cobble(x, y);
    if (y >= 34) return hash(Math.floor(x / 5), y) % 11 === 0 && x > 128 && x < 178 ? '!#9fb6d8' : (y + Math.floor(x / 9)) % 4 === 0 ? '#3a5578' : '#2c4364';
    if (Math.hypot(x - 152, y - 14) < 7) return Math.hypot(x - 149, y - 12) < 2 ? '!#d9cfae' : '!#f4ecd0';
    if (hash(x, y) % 211 === 0) return '!#cfd6f0';
    return BAYER[(y % 4) * 4 + (x % 4)] / 16 < (y - 6) / 30 ? '#4a3a78' : '#33295c';
  }, extra(g) {
    R(g, 14, 22, 58, 20, '#141020'); R(g, 10, 28, 64, 14, '#1c1730'); R(g, 10, 38, 62, 4, '#5a2230'); R(g, 20, 10, 20, 14, '#141020'); R(g, 26, 2, 7, 9, '#1c1730'); // le navire, en ombre
    for (const X of [22, 27, 32]) R(g, X, 14, 2, 2, '#ffd27a'); for (const X of [48, 56, 64]) R(g, X, 31, 2, 2, '#e0a050');
    R(g, 76, 3, 2, FLOOR + 2, '#17161f'); R(g, 73, FLOOR - 1, 8, 4, '#17161f'); R(g, 76, 2, 21, 2, '#17161f'); R(g, 78, 6, 5, 1, '#17161f'); R(g, 78, 5, 2, 3, '#17161f'); // le réverbère
    for (const X of [136, 166]) { R(g, X, FLOOR - 7, 7, 9, INK); R(g, X - 2, FLOOR - 9, 11, 4, INK); R(g, X - 1, FLOOR - 8, 9, 1, '#6a7080'); }
    for (let i = 0; i < 24; i++) R(g, 143 + i, FLOOR - 5 + Math.round(3 * Math.sin((i / 23) * Math.PI)), 1, 1, '#b79c68');
  } },
  // Le hangar : une lanterne pendue, un filet, des caisses sous leur bâche.
  hangar: { lamp: [100, 14], ambient: [0.44, 0.38, 0.6], at(x, y) {
    if (y >= FLOOR) return boards(x, y);
    if (x >= 154 && x < 186 && y >= 8) return x === 154 || x === 185 || y === 8 ? '#2a1c1c' : hash(x, y) % 97 === 0 ? '!#cfd6f0' : '#3a3f78'; // la porte ouverte sur la nuit
    return plank(x, y);
  }, extra(g) {
    R(g, 0, 3, W, 3, '#2e2024'); R(g, 99, 6, 1, 5, '#17131b'); // la poutre et le fil
    for (let j = 8; j < 34; j++) for (let i = 14; i < 52; i++) if (((i + j) % 6 === 0 || (i - j + 60) % 6 === 0) && j < 34 - Math.abs(i - 33) * 0.5) R(g, i, j, 1, 1, '#b9a474'); // le filet
    for (let i = 0; i < 40; i++) { const y = 34 + Math.round(3 * Math.abs(Math.sin(i / 7))); R(g, 20 + i, y, 1, FLOOR + 5 - y, i % 9 === 8 ? '#26363c' : i < 14 ? '#4d6a70' : '#3b545a'); } // la bâche
  } },
  // La cale du navire : le colis est derrière la cargaison, une lampe d'équipage à côté.
  cale: { lamp: [66, 40], ambient: [0.4, 0.42, 0.62], at(x, y) {
    if (y >= FLOOR) return boards(x, y);
    if (x % 34 < 3) return '#5c4a50'; // les membrures
    return (y % 11 === 10) ? '#33353f' : hash(Math.floor(x / 3), Math.floor(y / 3)) % 17 === 0 ? '#7a4a3a' : '#565c6a';
  }, extra(g) {
    for (const [X, Y, k, t, s] of [[14, 60, 1, 0, 2], [20, 28, 0, 1, 1], [150, 62, 1, 2, 2], [144, 27, 1, 0, 1], [114, 54, 0, 2, 0]]) { const p = parcelSprite({ kind: k, tone: t, size: s }); g.drawImage(p, X, Y - p.height); } // la cargaison
    R(g, 63, FLOOR + 6, 7, 2, INK); R(g, 62, 38, 9, 2, INK); R(g, 64, 36, 5, 2, INK); R(g, 63, 40, 7, 16, '#2a2a34'); R(g, 64, 41, 5, 14, '#ffe6a0'); R(g, 66, 45, 1, 7, '#fffbe6'); // la lampe d'équipage
  } },
};
export const STREETS = ['ruelle', 'quai', 'hangar'];
const WARM = [1.5, 1.12, 0.68], STEPS = 6;
function lightAt([lx, ly], x, y) {
  const dy = y - ly;
  const cone = dy > 0 ? Math.max(0, 1 - Math.abs(x - lx) / (12 + dy * 1.15)) * (1 - dy / 190) : 0; // l'abat-jour envoie la lumière vers le bas
  return Math.max(0, Math.min(1, cone * 1.15 + Math.max(0, 1 - Math.hypot(x - lx, dy) / 26) * 0.7));
}
const backdrop = (id, foot, up) => kept(`d${id}|${foot}|${up}`, () => sheet(W, H, (g) => {
  const P = PLACES[id], under = sheet(W, H, (u) => {
    const im = u.createImageData(W, H), glow = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let c = P.at(x, y); const own = c[0] === '!'; if (own) c = c.slice(1); const i = (y * W + x) * 4; rgb(c).forEach((v, k) => { im.data[i + k] = v; }); im.data[i + 3] = 255; if (own) glow.push([x, y, c]); }
    u.putImageData(im, 0, 0); P.extra(u); u.glow = glow;
    // L'ombre du colis : un trait sur son support, ou une tache au sol.
    if (up) { STANDS[id](u); R(u, MID - foot + 1, TOP, 2 * foot + 1, 1, '#241c2a'); } else for (let y = -4; y <= 4; y++) for (let x = -foot; x <= foot; x++) if (Math.hypot(x / foot, y / 4) < 1 && BAYER[((y + 8) % 4) * 4 + ((x + foot) % 4)] / 16 > Math.hypot(x / foot, y / 4) - 0.35) R(u, W / 2 + x + 3, STAND + y, 1, 1, '#241c2c');
  });
  const ug = under.getContext('2d'), im = ug.getImageData(0, 0, W, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, L = Math.floor(lightAt(P.lamp, x, y) * STEPS + BAYER[(y % 4) * 4 + (x % 4)] / 16) / STEPS;
    for (let k = 0; k < 3; k++) d[i + k] = clampB(d[i + k] * (P.ambient[k] * (1 - L * 0.5) + WARM[k] * L * 0.72));
  }
  for (const [x, y, c] of ug.glow) { const i = (y * W + x) * 4; if (lightAt(P.lamp, x, y) < 0.9) rgb(c).forEach((v, k) => { d[i + k] = v; }); }
  g.putImageData(im, 0, 0);
  const [lx, ly] = P.lamp;
  if (id !== 'cale') { R(g, lx - 6, ly - 3, 13, 2, INK); R(g, lx - 4, ly - 5, 9, 2, INK); R(g, lx - 4, ly - 1, 9, 2, '#fff2b8'); R(g, lx - 2, ly + 1, 5, 1, '#ffd98a'); }
}));

// L'image d'une carte : le décor (`street`, ou la cale une fois à bord) et le colis posé devant, chacun sur sa toile.
export function parcelScene(o, { street = STREETS[0], aboard = false } = {}) {
  const dots = Math.ceil(PARCEL_PX * pixelRatio() - 0.05), px = dots / pixelRatio();
  const look = parcelLook(o), up = raised(look), s = onCard(look), back = blown(backdrop(aboard ? 'cale' : street, Math.round(s.width / 2) + (up ? 0 : 2), up), dots), front = blown(s, dots);
  back.className = 'parcel-back'; front.className = 'parcel-box';
  return h('div.parcel-pic', { 'aria-hidden': 'true', class: aboard ? 'aboard' : null, style: { '--foot': `${(H - (up ? TOP : STAND)) * px}px`, '--tall': `${H * px}px` } }, [back, front]);
}
// Le colis seul, en petit : sur le bouton « Cacher à bord ».
export const parcelMini = (o) => { const c = blown(parcelSprite({ ...parcelLook(o), size: 0 }), Math.max(1, Math.round(pixelRatio()))); c.className = 'parcel-mini'; return c; };
