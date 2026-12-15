// Les cinq conseillers, dessinés au pixel (80 × 80) : chacun est une fonction draw(state) → Pix.
// state : { mouth, blink ('open' | 'half' | 'closed' | 'lid'), brow (humeur), lift (sourcils levés 0/1), dy (hochement 0/1),
//           gy (geste de Max) }
import { W, H, CX, Pix, mix, maskOf, inPoly, inEll, sym, fill, outline, lit, stamp, stampC, line, hash, bay, hex } from './advisorkit.js';
import { LAND_COARSE } from '../data/world.js';
import { drawHead, drawNeck, eyes, brows, nose, mouth, lines, faceHW } from './advisorface.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Fond générique : dégradé tramé (aussi pour le courtier, brokercast.js) ----------
export function gradient(p, stops, f) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = clamp(f(x + 0.5, y + 0.5), 0, stops.length - 1.001);
    let b = Math.floor(v); const fr = v - b;
    if (fr > bay(x, y)) b++;
    p.set(x, y, stops[Math.min(stops.length - 1, b)], 0);
  }
}

// ---------- Buste : épaules symétriques, ombrées de gauche à droite (aussi pour le courtier) ----------
export function torso(p, half, rmp, mat, opt = {}) {
  const pts = sym(half);
  const m = maskOf(inPoly(pts));
  fill(p, m, rmp, (px, py) => {
    const nx = (px - CX) / 34;
    let v = 2.15 - nx * 1.5 - (py > 74 ? 0.15 : 0);
    if (opt.top && py < opt.top + 4) v += (CX - px) / 40; // dessus des épaules plus clair à gauche
    return v;
  }, mat);
  outline(p, m, rmp, { allDark: true });
  return m;
}

// =====================================================================================================
// MAX MAKO, « le Requin » : costume rayé, cravate jaune à larges rayures noires, cheveux plaqués, yeux bleus,
// vieux téléphone de poche à antenne. Fond : fenêtre de bureau au crépuscule, soleil couchant à gauche.
// =====================================================================================================
const MAX = {
  skin: ['#7a3f33', '#b86e55', '#e2a07f', '#f2bf9c', '#fcdcc0'],
  hair: ['#4a2e17', '#7a5228', '#a8793d', '#cfa25a', '#e9c983'],
  suit: ['#111a33', '#1b2a4d', '#283e6c', '#3a5689', '#5674a6'],
  iris: '#3f8fd8',
};
function maxBackground(p) {
  // ciel du soir : clair en bas à gauche (soleil couchant derrière les tours), nuit en haut à droite
  const sky = ['#1f1d44', '#352c5c', '#5c3a6a', '#93506c', '#cf6f5c', '#ee9a58', '#f8c46e'];
  gradient(p, sky, (x, y) => (y / 80) * 5.4 + (1 - x / 80) * 1.6 - 0.6);
  // soleil à gauche, à moitié caché
  const sun = maskOf(inEll(9, 58, 7, 7));
  for (const [x, y] of sun) p.set(x, y, (x - 9) ** 2 + (y - 58) ** 2 < 20 ? '#fff0b8' : '#fcd98a', 0);
  // tours (silhouettes), plus sombres à droite, fenêtres allumées
  const towers = [[0, 62, 8], [7, 55, 6], [12, 66, 7], [19, 48, 7], [26, 60, 6], [52, 50, 8], [59, 41, 7], [66, 57, 6], [71, 46, 9]];
  for (const [x0, top, w] of towers) {
    for (let y = top; y < H; y++) for (let x = x0; x < x0 + w; x++) {
      const edge = x === x0 + w - 1 || y === top;
      const base = x0 < 40 ? '#2a2347' : '#1c1a36';
      p.set(x, y, edge ? '#151329' : x === x0 && x0 < 40 ? '#3d2f55' : base, 0);
      if (!edge && x > x0 && (x - x0) % 2 === 1 && (y - top) % 3 === 2 && hash(x, y, 3) > 0.45) p.set(x, y, hash(x, y, 4) > 0.5 ? '#ffd27a' : '#f2a65a', 0);
    }
    // antenne sur la plus haute
    if (top < 45) for (let y = top - 4; y < top; y++) p.set(x0 + (w >> 1), y, '#151329', 0);
  }
  // montant de fenêtre (fin, à droite)
  for (let y = 0; y < H; y++) { p.set(71, y, '#1a1630', 0); p.set(72, y, '#2a2448', 0); }
}
// Cheveux plaqués en arrière, volume au-dessus du front, raie à gauche (côté lumière).
function maxHair(p, dy) {
  const h = MAX.hair;
  const hairMask = maskOf((px, py) => {
    const y = py - dy;
    const top = ((px - 40.5) / 15) ** 2 + ((y - 21) / 14.5) ** 2 <= 1 && y < 23.5;
    const sides = Math.abs(px - CX) > 11.2 && Math.abs(px - CX) < 14.3 && y >= 20 && y < 30 - (Math.abs(px - CX) > 13.3 ? 4 : 0);
    return top || sides;
  });
  // ligne du front : légère courbe, plus haute sur les tempes
  const front = (px) => 18.5 + Math.abs(px - CX) * 0.08 - (Math.abs(px - CX) > 8 ? (Math.abs(px - CX) - 8) * 0.55 : 0);
  const m = hairMask.filter(([x, y]) => y - dy < front(x + 0.5) || Math.abs(x + 0.5 - CX) > 11.2);
  fill(p, m, h, (px, py) => {
    const y = py - dy;
    let v = 2 + (lit((px - 39) / 15, (y - 17) / 11) - 0.45) * 3.2;
    // mèches plaquées : bandes diagonales qui partent du front vers l'arrière droit
    const s = (px * 0.55 + y * 0.9) % 4.2;
    if (s < 0.9) v -= 0.9;
    return v;
  }, 4, 3);
  outline(p, m, h, { skip: (x, y, e) => e.d && Math.abs(x + 0.5 - CX) < 11 });
  // raie (côté gauche) et reflet brillant du gel
  for (let y = 9; y < 16; y++) p.set(31 + Math.round((y - 9) * 0.2), y + dy, h[1]);
  for (const [x, y] of [[33, 11], [34, 11], [35, 11], [36, 12], [37, 12], [33, 14], [34, 14], [35, 15]]) p.set(x, y + dy, h[4]);
}
function maxPhone(p, gy) {
  // vieux téléphone de poche : boîtier anthracite, écran gris-vert, touches, antenne.
  const x0 = 6, y0 = 36 + gy, w = 9, h = 30;
  const body = ['#16181c', '#25282e', '#383c44', '#555a63', '#7a808a'];
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const edge = x === x0 + w - 1 || y === y0 + h - 1;
    p.set(x, y, edge ? body[0] : x === x0 ? body[3] : x === x0 + 1 ? body[2] : body[1]);
  }
  for (let x = x0; x < x0 + w; x++) p.set(x, y0, body[0]);
  for (let y = y0; y < y0 + h; y++) p.set(x0, y, body[0]);
  for (let y = y0 + 1; y < y0 + h - 1; y++) p.set(x0 + 1, y, body[3]);
  // écran
  for (let y = y0 + 3; y < y0 + 8; y++) for (let x = x0 + 2; x < x0 + 7; x++) p.set(x, y, y === y0 + 3 || x === x0 + 2 ? '#5b6a4e' : '#93a57a');
  p.set(x0 + 3, y0 + 5, '#5b6a4e'); p.set(x0 + 4, y0 + 5, '#5b6a4e'); p.set(x0 + 5, y0 + 5, '#5b6a4e');
  // touches (3 colonnes)
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { p.set(x0 + 2 + c * 2, y0 + 10 + r * 2, body[4]); }
  // antenne
  for (let y = y0 - 9; y < y0; y++) { p.set(x0 + 6, y, y < y0 - 7 ? body[2] : body[0]); p.set(x0 + 7, y, body[0]); }
  p.set(x0 + 6, y0 - 10, body[3]); p.set(x0 + 7, y0 - 10, body[1]);
}
// Main droite (à gauche de l'écran) qui tient le téléphone, paume derrière : bouts des doigts sur le bord gauche,
// de longueurs et de hauteurs différentes ; pouce en diagonale sur le bord droit ; poignet, montre en or, manchette.
function maxHand(p, gy) {
  const s = MAX.skin;
  const pal = { o: mix(s[0], '#2a1010', 0.35), d: s[0], s: s[1], b: s[2], l: s[3], h: s[4], n: s[2],
    G: '#f0c44a', g: '#b07d22', k: '#6d4a12', w: '#fff6dc', c: '#f7f2e6', C: '#cfc6b4', u: MAX.suit[1], U: MAX.suit[2], V: MAX.suit[3], q: MAX.suit[0] };
  // colonne 0 = x 1 ; le téléphone occupe les colonnes 5 à 13. Doigts repliés autour du bord gauche, pointes vers la
  // droite, chacun d'une longueur et d'une hauteur différentes ; pouce sur le bord droit ; talon de la main dessous.
  const rows = [
    '...........ooo..',
    '..........olbbo.',
    '...........olbo.',
    '..ooooo....olbo.',
    '.ollllloo..olso.',  // index
    '.olbbbbblno.lso.',
    'ossbbbbbbsoolso.',
    'olllllllloo.bso.',  // majeur, le plus long
    'olbbbbbbbblnoso.',
    'ossbbbbbbbsooso.',
    '.ollllllloo..o..',  // annulaire
    '.olbbbbbbblno...',
    '.ossbbbbbbso....',
    '..ollllloo......',  // auriculaire, court
    '..olbbbblno.....',
    '..olsbbbso......',
    '..olbbbbbo......',  // talon de la main
    '...olbbbsso.....',
    '...olbbbbso.....',
    '...oGGGGGgo.....',  // montre en or
    '...oGwwwGgo.....',
    '...oggggggo.....',
    '..occccccCCo....',  // manchette
    '..occccccCCo....',
    '.oVUUUUUUuuqo...',  // manche
    '.oVUUUUUUuuuqo..',
    'oVUUUUUUuuuuqo..',
    'oVUUUUUUuuuuuqo.',
    'VUUUUUUuuuuuuuqo',
  ];
  stamp(p, 1, 48 + gy, rows, pal);
}
export function drawMax(st = {}) {
  const p = new Pix();
  const dy = st.dy || 0;
  maxBackground(p);
  // buste : costume bleu marine rayé
  const half = [[33, 54], [25, 57], [15, 60], [8, 64], [3, 70], [0, 76], [0, 80]];
  const suit = torso(p, half, MAX.suit, 5, { top: 57 });
  // fines rayures tennis (une colonne sur quatre, plus claire, discrète)
  for (const [x, y] of suit) if (x % 4 === 1 && p.get(x, y) !== MAX.suit[0] && hash(x, y, 9) > 0.18) p.set(x, y, mix(p.get(x, y), '#a9bde0', 0.22));
  // chemise blanche en V et col
  const shirt = maskOf(inPoly([[33.5, 53], [46.5, 53], [44, 66], [40, 74], [36, 66]]));
  fill(p, shirt, ['#9aa3b0', '#c9cfd6', '#eef0f2', '#ffffff', '#ffffff'], (px) => 2.6 - (px - CX) / 6, 6);
  // revers du veston (pointes vers les épaules)
  const lapL = sym([[33, 54], [30, 58], [32, 62], [36.5, 70], [40, 76]]).slice(0, 5);
  const lapelL = maskOf(inPoly([[33, 54], [28.5, 59], [31.5, 61.5], [29.5, 63], [39.5, 77], [36, 66], [34.5, 55]]));
  const lapelR = maskOf(inPoly([[47, 54], [51.5, 59], [48.5, 61.5], [50.5, 63], [40.5, 77], [44, 66], [45.5, 55]]));
  fill(p, lapelL, MAX.suit, 3.1, 5); fill(p, lapelR, MAX.suit, 1.8, 5);
  outline(p, lapelL, MAX.suit, { allDark: true }); outline(p, lapelR, MAX.suit, { allDark: true });
  void lapL;
  const o = { skin: MAX.skin, top: 17, cheekY: 30, jawY: 43, chinY: 52, hwF: 11, hwC: 12.5, hwJ: 11.2, hwChin: 4.8, eyeY: 31, mouthY: 43, dy,
    iris: MAX.iris, brow: '#6b4522', lash: '#2e1a10', lip: '#b8664f', lipL: '#d48a6e', neck: { hw: 6, y1: 56 }, noNeck: true };
  drawNeck(p, o);
  // col de chemise ouvert sur la cravate (pointes)
  stamp(p, 32, 51, ['WWs.........sWW', 'WWWWs.....sWWWs', '.WWWWWs.sWWWWs.', '..WWWWs.sWWWs..', '...WWWs.sWWs...', '....WW...Ws....'], { W: '#ffffff', s: '#b9c0ca' });
  // cravate : noire à fines lignes jaunes en diagonale (les rayures noires dominent)
  const tie = maskOf(inPoly([[38, 57], [42, 57], [43.2, 71], [40.5, 78], [39.5, 78], [36.8, 71]]));
  const knot = maskOf(inPoly([[37.4, 53], [42.6, 53], [41.8, 57.4], [38.2, 57.4]]));
  for (const [x, y] of tie) p.set(x, y, (x + y) % 4 === 0 ? '#f5c518' : (x + y) % 4 === 1 && x < 40 ? '#2a2a2e' : '#141416', 7);
  for (const [x, y] of knot) p.set(x, y, (x + y) % 4 === 0 ? '#e0b010' : y === 53 || x === 38 ? '#2a2a2e' : '#141416', 7);
  outline(p, knot, ['#000000', '#141416'], { allDark: true, dark: '#050506' });
  outline(p, tie, ['#000000', '#141416'], { allDark: true, dark: '#050506' });
  drawHead(p, o);
  maxHair(p, dy);
  eyes(p, o, st.blink || 'open');
  brows(p, o, st.brow || 'up', st.lift || 0);
  nose(p, o, 'mid');
  lines(p, o, { nasolabial: true, k: 0.55 });
  mouth(p, o, st.mouth || 'grin');
  // fossette de menton légère
  p.set(39, 50 + dy, MAX.skin[1]);
  maxPhone(p, st.gy || 0);
  maxHand(p, st.gy || 0);
  return p;
}


// =====================================================================================================
// PETRUȚA MARINESCU, « DG », capitaine du port de Constanța : la quarantaine, châtain clair aux épaules, raie sur le côté,
// paupières un peu lourdes sur des yeux gris-vert, bouche fermée (elle parle peu) ; manteau de laine rouge au col relevé,
// écharpe de laine noire dont un pan descend jusqu'en bas. Fond : son port, le quai de pierre, une coque amarrée à
// droite, un remorqueur sur la mer Noire à gauche, ciel couvert percé de soleil à gauche.
// =====================================================================================================
const PET = {
  skin: ['#7a4436', '#bb7c66', '#e3ab90', '#f3c9ae', '#fde6d4'],
  hair: ['#2e1c10', '#523620', '#7a5634', '#a07a4c', '#c8a26a'],
  iris: '#62787a',
  coat: ['#3a080b', '#640f13', '#93191d', '#bb2629', '#dc4842'],    // laine rouge
  scarf: ['#060608', '#111116', '#1d1d24', '#2c2c36', '#42424e'],   // laine noire
  red: ['#4a0e0c', '#7c1a16', '#b52a22', '#d9483a'],                 // remorqueur, ligne de flottaison
};
function petBackground(p) {
  const R = PET.red;
  gradient(p, ['#5a6470', '#76808a', '#98a0a6', '#bcc0c0', '#dcdad0'], (x, y) => 4.4 - Math.hypot(x - 4, y - 2) / 20);
  // rayons de soleil entre les nuages, à gauche
  for (let y = 0; y < 44; y++) for (let x = 0; x < 50; x++) { const a = Math.atan2(y - 2, x - 4); if (Math.abs(Math.sin(a * 7)) < 0.18 && bay(x, y) < 0.3 - y / 160) p.set(x, y, '#f4eedc', 0); }
  for (const [cx, cy, rx] of [[22, 8, 9], [34, 6, 7], [62, 10, 11], [74, 7, 8]]) for (const [x, y] of maskOf(inEll(cx, cy, rx, rx * 0.4))) p.set(x, y, y < cy ? '#d8d8d4' : '#a8acb0', 0);
  // mer Noire
  for (let y = 36; y < 56; y++) for (let x = 0; x < W; x++) p.set(x, y, (x * 7 + y * 5) % 17 === 0 ? '#7c908a' : y < 38 ? '#56686a' : '#3a4c4e', 0);
  // remorqueur rouge et blanc au large, qui rentre au port par la gauche : loin derrière le cargo amarré, donc petit et
  // près de l'horizon (flottaison 4 rangs sous l'horizon, le cargo à 10) ; coque basse et longue, défense noire, timonerie
  // blanche, cheminée, mât ; vague d'étrave
  for (let x = 1; x < 15; x++) { p.set(x, 37, '#1e1e22', 0); p.set(x, 38, R[3], 0); if (x > 1 && x < 14) p.set(x, 39, R[2], 0); }
  for (let x = 4; x < 13; x++) p.set(x, 36, x === 4 ? '#ffffff' : '#e8e2d4', 0);
  for (let x = 8; x < 12; x++) { p.set(x, 33, '#b8b0a0', 0); p.set(x, 34, x === 8 || x === 11 ? '#e8e2d4' : '#2a3440', 0); p.set(x, 35, '#e8e2d4', 0); }
  for (const y of [34, 35]) { p.set(6, y, y === 34 ? '#2a2a2e' : R[2], 0); p.set(7, y, y === 34 ? '#2a2a2e' : R[1], 0); }
  p.set(10, 31, '#3a3a40', 0); p.set(10, 32, '#3a3a40', 0);
  p.set(15, 38, '#e8f0f0', 0); p.set(15, 39, '#c8d4d2', 0); p.set(16, 40, '#a8b8b6', 0);
  // grande coque sombre amarrée à droite, aussières qui descendent vers une bitte
  const hull = maskOf(inPoly([[50, 20], [80, 20], [80, 56], [56, 56], [52, 40]]));
  fill(p, hull, ['#0e0e12', '#1a1a20', '#26262e', '#363642', '#4a4a58'], (px) => 2.2 - (px - 50) / 26, 0, 3);
  outline(p, hull, ['#060608', '#1a1a20'], { dark: '#060608' });
  for (let x = 51; x < W; x++) { p.set(x, 20, '#c8c0b0', 0); p.set(x, 46, R[1], 0); p.set(x, 47, R[2], 0); }   // pavois et ligne de flottaison
  for (const [x, y] of [[60, 24], [68, 23]]) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) p.set(x + i, y + j, (i + j) % 2 ? '#3a3a44' : '#5a5a66', 0); // écubiers
  line(p, 62, 27, 46, 58, '#d8ccaa'); line(p, 70, 26, 48, 58, '#b8ac8a');
  // quai de pierre et bitte d'amarrage
  for (let y = 56; y < H; y++) for (let x = 0; x < W; x++) p.set(x, y, y === 56 ? '#c8bea8' : (x + (Math.floor(y / 4) % 2) * 5) % 10 === 0 || y % 4 === 3 ? '#6a6458' : '#948a76', 0);
  for (let y = 54; y < 60; y++) for (let x = 44; x < 50; x++) p.set(x, y, y === 54 ? '#3a3e46' : x === 44 ? '#4a505a' : '#22262c', 0);
}
// Bouches : lèvre haute fine, lèvre basse un peu pleine, trait doux ; elle bouge peu les lèvres.
// « bine » : l'ombre d'un sourire, pour son plus grand compliment.
const PET_MOUTHS = {
  rest: ['...UUUU...', '.kKKKKKKk.', '..LlLLLL..', '...ssss...'],
  flat: ['..........', '.kKKKKKKk.', '..LLLLLL..', '...ssss...'],
  talkA: ['...UUUU...', '.kKKKKKKk.', '..KDDDDK..', '..LlLLLL..', '...ssss...'],
  talkB: ['...UUUU...', '.kKTTTTKk.', '..KDDDDK..', '..LlLLLL..', '...ssss...'],
  talkO: ['...UUUU...', '..kKKKKk..', '...KDDK...', '...LlLL...', '....ss....'],
  bine: ['k........k', '.kUUUUUUk.', '..KKKKKK..', '..LlLLLL..', '...ssss...'],
};
// Visage : ovale, front haut et large, pommettes pleines, menton petit et rond ; pli de paupière marqué, petit creux
// sous l'œil, sourcils fins et doux placés haut, nez droit au bout arrondi, joues un peu rosées.
function petFace(p, o, st) {
  const dy = o.dy, sk = PET.skin, ey = o.eyeY + dy;
  const blink = st.blink || 'open';
  eyes(p, o, blink);
  if (blink !== 'closed') for (let i = 1; i < 6; i++) { p.set(30 + i, ey - 1, mix(sk[2], sk[1], 0.55)); p.set(49 - i, ey - 1, mix(sk[2], sk[1], 0.8)); }
  for (const i of [2, 3, 4]) { p.set(30 + i, ey + 3, mix(sk[2], sk[1], 0.3)); p.set(49 - i, ey + 3, mix(sk[2], sk[1], 0.5)); }
  brows(p, o, st.brow || 'soft', st.lift || 0);
  nose(p, o, 'mid');
  const rows = PET_MOUTHS[st.mouth] || PET_MOUTHS.rest;
  stampC(p, o.mouthY + dy, rows, { K: '#7a3a34', k: mix('#7a3a34', sk[2], 0.5), U: o.lipU, L: o.lip, l: o.lipL, T: '#f4efe6', D: '#4a1c1e', s: mix(sk[2], sk[1], 0.7) });
  p.set(31, 36 + dy, sk[3]); p.set(32, 36 + dy, sk[3]); p.set(31, 37 + dy, sk[3]);
  p.set(47, 37 + dy, mix(sk[2], sk[1], 0.3));
  p.set(31, 38 + dy, mix(sk[3], '#e88a80', 0.25)); p.set(32, 38 + dy, mix(sk[2], '#e88a80', 0.2)); p.set(47, 38 + dy, mix(sk[2], '#d07a70', 0.2));
}
// Cheveux, derrière : la masse lisse qui tombe derrière le cou et sur les épaules, pointes plus claires, un peu inégales.
function petHairBack(p, dy) {
  const h = PET.hair;
  const m = maskOf((px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    const crown = ((px - CX) / 14.8) ** 2 + ((y - 24.5) / 17) ** 2 <= 1;
    const end = 57.6 + Math.round(Math.sin(px * 0.85) * 0.9 + (ax > 13 ? 0.6 : 0));
    return crown || (y > 24.5 && y < end && ax < 14.8 + (y > 40 ? (y - 40) * 0.16 : 0));
  });
  fill(p, m, h, (px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    let v = 1.5 + (lit((px - CX) / 16, (y - 20) / 22) - 0.4) * 2.2;
    if (Math.round(px * 0.8) % 3 === 0) v -= 0.5;                                 // mèches droites
    if (hash(Math.round(px * 0.8), 3) < 0.25) v += 0.6;                           // mèches plus claires
    if (y > 50) v += 0.4;                                                          // pointes plus claires
    if (ax < 6 && y > 44) v -= 1.2;                                                // ombre derrière le cou
    return v;
  }, 4, 3);
  outline(p, m, h, { allDark: true });
}
// Cheveux, devant : raie sur le côté gauche, la masse balayée vers la droite sur le front, longueurs sur les joues.
function petHairFront(p, dy) {
  const h = PET.hair, PART = 35;
  const edgeY = (px) => px <= PART ? 14.5 + (PART - px) * 1.6 : px <= 45 ? 14.5 + (px - PART) * 0.42 : 18.7 + (px - 45) * 1.5;
  const m = maskOf((px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    const crown = ((px - CX) / 14.8) ** 2 + ((y - 24.5) / 17) ** 2 <= 1;
    const side = y > 18 && ax > (px < CX ? 10.8 : 11) && y < 49 - (ax < 11.8 ? 3 : 0) && ax < 14.8 + (y > 40 ? (y - 40) * 0.16 : 0);
    return side || (crown && y < edgeY(px));
  });
  fill(p, m, h, (px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    let v = 1.9 + (lit((px - CX) / 14, (y - 18) / 16) - 0.42) * 2.2;
    const r = Math.hypot(px - 40, (y - 25) * 1.05), a = Math.atan2(y - 25, px - 40);
    if (r > 12 && r < 14 && a < -1.5 && a > -2.6) v += 1.1;                     // reflet du lissé, côté lumière
    if (y < edgeY(px) && px > PART + 1) { const s = ((px * 0.45 - y * 0.9) % 3.6 + 3.6) % 3.6; if (s < 0.8) v -= 0.7; } // mèches balayées
    if (ax > 10 && Math.round(px * 0.8) % 3 === 0) v -= 0.5;
    if (ax > 10 && hash(Math.round(px * 0.8), 3) < 0.25) v += 0.6;
    if (px > CX + 2 && y > 22) v -= 0.4;
    return v;
  }, 4, 4);
  outline(p, m, h, { skip: (x, y, e) => e.d && Math.abs(x + 0.5 - CX) < 10 });
  for (let y = 9; y < 15; y++) p.set(PART, y + dy, h[0]);                       // raie
}
// Écharpe de laine noire : un tour autour du cou, un large pan qui descend jusqu'en bas ; côtes du tricot.
function petScarf(p, dy) {
  const m = maskOf((px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    return (y > 50 && y < 57.5 && ax < 10 - Math.max(0, y - 54) * 0.5) || (y >= 55 && y < 81 && Math.abs(px - (38 - (y - 55) * 0.08)) < 4.4 + (y - 55) * 0.06);
  });
  fill(p, m, PET.scarf, (px, py) => 2.5 - (px - CX) / 9 - (py - dy > 60 ? 0.3 : 0), 6, 4);
  outline(p, m, PET.scarf, { allDark: true, dark: '#000000' });
  for (const [x, y] of m) { const yy = y - dy; if ((yy < 56 && yy % 2 === 0 && x % 3 === 0) || (yy >= 57 && x % 2 === 0 && yy % 3 !== 0)) p.set(x, y, mix(p.get(x, y), '#000000', 0.35)); }
}
export function drawPetruta(st = {}) {
  const p = new Pix();
  const dy = st.dy || 0;
  const C = PET.coat;
  petBackground(p);
  torso(p, [[34, 55], [26, 57], [17, 59.5], [10.5, 62.5], [6, 68], [3.5, 74], [2.5, 80]], C, 5, { top: 57 });
  // col relevé (deux grandes pointes) et deux rangées de gros boutons de corne noire
  const colL = maskOf(inPoly([[34, 50], [27, 53], [25, 60], [29, 66], [36, 72], [37, 58]]));
  const colR = maskOf(inPoly([[46, 50], [53, 53], [55, 60], [51, 66], [44, 72], [43, 58]]));
  fill(p, colL, C, (px, py) => 3.2 - (py - 50) / 20, 5); fill(p, colR, C, (px, py) => 1.9 - (py - 50) / 25, 5);
  outline(p, colL, C, { allDark: true }); outline(p, colR, C, { allDark: true });
  for (const [x, y] of [[31, 73], [31, 78], [48, 73], [48, 78]]) stamp(p, x, y, ['.hb.', 'hbbd', '.dd.'], { h: '#6a5a58', b: '#1c1416', d: '#060404' });
  const o = { skin: PET.skin, top: 18, cheekY: 30, jawY: 43, chinY: 51, hwF: 10.9, hwC: 11.9, hwJ: 10.1, hwChin: 4.5, eyeY: 31, mouthY: 43, dy,
    iris: PET.iris, brow: '#6a4a32', browS: '#9a7258', lash: '#2a1a14', lip: '#b8706a', lipL: '#d08e84', lipU: '#a05e58', fem: true,
    neck: { hw: 4.6, y1: 58.5 }, noNeck: true, glint: '#fffaf2', white: '#f6f0ea', browGap: 1 };
  petHairBack(p, dy);
  drawNeck(p, o);
  petScarf(p, dy);
  drawHead(p, o);
  petHairFront(p, dy);
  petFace(p, o, st);
  return p;
}

// =====================================================================================================
// GRACE HAUTECŒUR, « la Grande Dame du Conseil » (le conseil maritime) : silhouette fine, robe framboise sans manches à encolure bateau,
// rang de perles, carré brushing aux épaules avec frange balayée, sourire franc (les dents vont et viennent).
// Fond : la salle du Conseil maritime, la grande carte des mers dans son cadre de laiton entre deux bannières.
// =====================================================================================================
const GRA = {
  skin: ['#3a1d14', '#5e3322', '#83492c', '#a2633d', '#c08257'],
  hair: ['#0e0807', '#1c110d', '#2e1c15', '#4a2e21', '#6e4632'],
  dress: ['#5a0f2c', '#8c1d45', '#c22e62', '#de5585', '#f08aac'],
  iris: '#6a3a1a',
};
// ---------- Le conseil maritime (fond de Grace) : palette de la scène « Conseil maritime » (councilscene.js) ----------
// pierre bleu ardoise, laiton, cuir sarcelle des bancs, pupitres de bois, bannières marine à la rose des vents d'or.
// Lumière d'en haut à gauche (un jour tombé d'une verrière hors champ, sans fenêtre visible). Aucun sceau du conseil
// (l'anneau de corde se lirait comme une barre nue à 80 × 80) ; bancs vides : la salle au calme, pas un vote.
const CN = {
  stone: ['#1c2c3c', '#263c50', '#30495e', '#3d5c72', '#55788e'],
  brass: ['#5e4818', '#8a6a2a', '#c9a24a', '#e2bf68', '#f6e2a0'],
  wood: ['#2a1c14', '#3e281c', '#55382a', '#6e4630', '#8e6040'],
  leather: ['#123236', '#1a3f43', '#225056', '#2f6266', '#43797c'],
  navy: ['#121e3e', '#1a2a56', '#1e3264', '#26407a', '#3a5694'],
};
const SUN = '#fff1cc';
// Bannière : drap marine pendu à une tringle de laiton, rose des vents d'or, deux galons, queue d'aronde.
function councilBanner(p, x0, y0, w, h, lit = true) {
  for (let x = x0 - 1; x <= x0 + w; x++) p.set(x, y0 - 1, x === x0 - 1 || x === x0 + w ? CN.brass[1] : CN.brass[lit && x < x0 + w / 2 ? 4 : 2], 0);
  const notch = (j) => (j > h - 4 ? j - (h - 4) : 0);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (notch(j) && Math.abs(i - (w - 1) / 2) < notch(j)) continue;
    const edge = i === 0 ? (lit ? 4 : 3) : i === w - 1 ? 0 : (i < w / 2 === lit ? 3 : 2);
    p.set(x0 + i, y0 + j, j === 0 ? CN.navy[1] : CN.navy[edge], 0);
  }
  for (const yy of [y0 + 2, y0 + h - 7]) for (let i = 1; i < w - 1; i++) p.set(x0 + i, yy, CN.brass[i < w / 2 ? 3 : 2], 0);
  const cx = x0 + Math.floor(w / 2), cy = y0 + Math.round(h * 0.42);
  for (let d = -3; d <= 3; d++) { p.set(cx + d, cy, Math.abs(d) < 2 ? CN.brass[4] : CN.brass[3], 0); p.set(cx, cy + d, Math.abs(d) < 2 ? CN.brass[4] : CN.brass[3], 0); }
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.set(cx + dx, cy + dy, CN.brass[2], 0);
}
// Rai de lumière tramé, d'en haut à gauche : éclaircit le fond le long d'une diagonale.
function lightShaft(p, ax, ay, bx, by, wid, k) {
  const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L;
  for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) {
    const t = (x - ax) * ux + (y - ay) * uy, d = Math.abs((x - ax) * uy - (y - ay) * ux);
    if (t < 0) continue;
    const s = Math.max(0, 1 - d / wid) * Math.max(0, 1 - t / (L * 1.3)) * k;
    if (s > bay(x, y)) p.set(x, y, mix(p.get(x, y), SUN, 0.16 + s * 0.12), 0);
  }
}
// Masque des terres pour la carte murale (calculé une fois) : planisphère centré sur le Pacifique.
let chartLand = null;
function landOf(w, h, lon0, lat0 = 78, lat1 = -58) {
  if (chartLand && chartLand.w === w) return chartLand.m;
  const rings = LAND_COARSE.split(';').map((ring) => { const v = ring.split(','), pts = []; let x = 0, y = 0;
    for (let i = 0; i < v.length; i += 2) { x += +v[i]; y += +v[i + 1]; pts.push([x / 100, y / 100]); } return pts; });
  const m = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let n = 0;
    for (let s = 0; s < 4; s++) {
      let lon = lon0 + ((i + (s & 1) * 0.5 + 0.25) / w) * 360; if (lon > 180) lon -= 360;
      const lat = lat0 - ((j + (s >> 1) * 0.5 + 0.25) / h) * (lat0 - lat1);
      let ins = false;
      for (const r of rings) for (let a = 0, b = r.length - 1; a < r.length; b = a++) {
        const [xa, ya] = r[a], [xb, yb] = r[b];
        if ((ya > lat) !== (yb > lat) && lon < ((xb - xa) * (lat - ya)) / (yb - ya) + xa) ins = !ins;
      }
      if (ins) n++;
    }
    m[j * w + i] = n >= 2 ? 1 : 0;
  }
  chartLand = { w, m };
  return m;
}
function graceBackground(p) {
  // B, « La grande carte » : elle parle depuis le devant de la salle ; derrière elle, la carte des mers du conseil dans
  // son cadre de laiton (océans sarcelle, terres parchemin, routes de commerce), entre deux bannières.
  for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) p.set(x, y, CN.stone[(x + y) % 7 === 0 ? 1 : 2], 0);
  for (let x = 0; x < 80; x++) { p.set(x, 0, CN.brass[1], 0); p.set(x, 1, CN.brass[x < 40 ? 4 : 3], 0); p.set(x, 2, CN.brass[1], 0); }
  const cx0 = 10, cy0 = 6, cw = 60, ch = 40; // la carte (dedans du cadre)
  for (let y = cy0 - 3; y < cy0 + ch + 3; y++) for (let x = cx0 - 3; x < cx0 + cw + 3; x++) { // cadre de laiton à deux filets
    const e = Math.min(x - (cx0 - 3), y - (cy0 - 3), cx0 + cw + 2 - x, cy0 + ch + 2 - y);
    const tl = x - cx0 < y - cy0 ? true : (x - cx0) + (y - cy0) < cw * 0.5;
    p.set(x, y, e === 0 ? CN.brass[0] : e === 1 ? CN.brass[tl ? 4 : 2] : CN.brass[1], 0);
  }
  const land = landOf(cw, ch, -20);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const x = cx0 + i, y = cy0 + j;
    if (land[j * cw + i]) {
      const edge = !land[j * cw + i - 1] || !land[j * cw + i + 1] || !land[(j - 1) * cw + i] || !land[(j + 1) * cw + i];
      p.set(x, y, edge ? '#8a7448' : (i + j) % 9 === 0 ? '#c9b47c' : '#d9c58f', 0);
    } else p.set(x, y, (i % 10 === 0 || j % 8 === 0) ? '#4a8c96' : (j / ch > bay(x, y) * 1.3 ? '#2c6670' : '#357682'), 0);
  }
  // routes de commerce : arcs pointillés de laiton entre les ports
  const route = (a, b, lift) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]));
    for (let s = 0; s <= n; s += 2) { const f = s / n, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f - Math.sin(f * Math.PI) * lift; p.set(cx0 + x, cy0 + y, '#e8c66a', 0); }
    for (const q of [a, b]) { p.set(cx0 + q[0], cy0 + q[1], '#fbf0c8', 0); } };
  route([3, 12], [11, 20], 2); route([51, 13], [58, 22], 2); route([2, 26], [10, 31], 1); route([52, 28], [57, 34], 1);
  councilBanner(p, 1, 4, 7, 30, true);
  councilBanner(p, 72, 4, 7, 30, false);
  // sous la carte : le mur de pierre, une main courante de laiton, le soubassement de pierre sombre
  for (let y = 50; y < 80; y++) for (let x = 0; x < 80; x++) {
    let c;
    if (y < 62) c = (x + y * 3) % 11 === 0 ? CN.stone[3] : CN.stone[2];
    else if (y === 62) c = CN.brass[x < 40 ? 4 : 3];
    else if (y === 63) c = CN.brass[1];
    else c = (x % 16 === 0 || y === 71) ? CN.stone[0] : (x % 16 === 1 || y === 72) ? CN.stone[3] : CN.stone[1];
    p.set(x, y, c, 0);
  }
  lightShaft(p, -6, -6, 44, 54, 15, 0.9);
}
export function drawGrace(st = {}) {
  const p = new Pix();
  const dy = st.dy || 0;
  graceBackground(p);
  const sk = GRA.skin;
  // cheveux de derrière (volume qui tombe aux épaules, pointes un peu tournées vers l'extérieur)
  const hairBack = maskOf((px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    const crown = ((px - CX) / 16.5) ** 2 + ((y - 26) / 17.5) ** 2 <= 1;
    const fall = y > 26 && y < 59 && ax < 15.5 + (y > 50 ? (y - 50) * 0.35 : 0) - (y > 56 ? (y - 56) * 1.2 : 0);
    return crown || fall;
  });
  // épaules et bras nus, fins, épaules tombantes ; bras détachés du buste par un fin creux d'ombre
  const skinM = maskOf(inPoly(sym([[35.5, 55], [30, 57], [25, 58.4], [21.6, 60.2], [20, 63.5], [19.4, 70], [19.2, 80]])));
  fill(p, skinM, sk, (px, py) => {
    const ax = Math.abs(px - CX), left = px < CX;
    let v = left ? 2 : 1;
    if (left && ax > 17.5 && ax < 19.5 && py < 66) v = 3;      // rondeur d'épaule éclairée
    return v;
  }, 2, 8);
  outline(p, skinM, sk, { allDark: true });
  // robe framboise sans manches, encolure ronde (le haut des épaules couvert, l'emmanchure dégage l'épaule)
  const dress = maskOf((px, py) => inPoly(sym([[34, 57.4], [28.5, 58.6], [26.6, 59.6], [26.4, 63], [25.6, 66], [24.9, 72], [24.6, 80]]))(px, py)
    && !(Math.abs(px - CX) < 6 && py < 57.4 + 3.6 * (1 - ((px - CX) / 6) ** 2)));
  fill(p, dress, GRA.dress, (px, py) => {
    const nx = (px - CX) / 15;
    let v = nx < -0.55 ? 2.9 : nx > 0.45 ? 1.3 : 2;
    if (py < 61 && nx < 0) v += 0.4;
    return v;
  }, 6, 8);
  outline(p, dress, GRA.dress, { allDark: true });
  // creux entre bras et robe
  for (let y = 63; y < 80; y++) { p.set(Math.floor(CX - 15.4 - (y - 63) * 0.04), y, sk[0]); p.set(Math.ceil(CX + 15.4 + (y - 63) * 0.04) - 1, y, sk[0]); }
  // pinces de la robe (affinent la taille)
  for (let y = 69; y < 80; y++) { p.set(33 - (y > 75 ? 1 : 0), y, GRA.dress[1]); p.set(46 + (y > 75 ? 1 : 0), y, GRA.dress[0]); }
  hairBack.length && fill(p, hairBack, GRA.hair, (px, py) => {
    const y = py - dy;
    let v = 1.6 + (lit((px - CX) / 17, (y - 22) / 22) - 0.4) * 2.6;
    if ((Math.round(px * 0.9 + y * 0.15)) % 4 === 0) v -= 0.6; // mèches
    return v;
  }, 4, 3);
  outline(p, hairBack, GRA.hair, { allDark: true });
  const o = { skin: sk, top: 18, cheekY: 30, jawY: 43, chinY: 51, hwF: 10.6, hwC: 11.8, hwJ: 10.2, hwChin: 4.2, eyeY: 31, mouthY: 43, dy,
    iris: GRA.iris, brow: '#140b08', lash: '#0d0706', lip: '#93304a', lipL: '#b84f68', lipU: '#7a2840', fem: true, neck: { hw: 4.5, y1: 58.5 }, noNeck: true,
    glint: '#fff8ec', white: '#f6f0e6' };
  drawNeck(p, o);
  // décolleté rond : clavicules et rang de perles
  for (const [x, y] of [[34, 57], [35, 57], [36, 58], [44, 58], [45, 57], [46, 57]]) p.set(x, y, x < 40 ? sk[1] : sk[0]);
  for (let i = 0; i < 9; i++) {
    const xi = Math.round(33.2 + i * 1.7), y = Math.round(55.6 + Math.sin((i / 8) * Math.PI) * 2.6);
    p.set(xi, y, i < 5 ? '#fdf9f2' : '#e8dfd2'); p.set(xi + 1, y, i < 4 ? '#ddd3c4' : '#b5aa99'); p.set(xi, y + 1, '#a99d8b');
  }
  drawHead(p, o);
  eyes(p, o, st.blink || 'open');
  brows(p, o, st.brow || 'arch', st.lift || 0);
  nose(p, o, 'small');
  mouth(p, o, st.mouth || 'smileF');
  // pommettes (petite lumière chaude)
  p.set(31, 37 + dy, sk[3]); p.set(32, 37 + dy, sk[3]);
  // frange balayée de la raie (à droite) vers la tempe gauche, et mèches de devant qui encadrent le visage
  // dessus et frange : la raie à droite (x 45), la frange balaie le front vers la tempe gauche, bord bas net
  const bangEdge = [[45.5, 9], [46.5, 18.5], [43, 20.5], [38, 22], [33, 23.2], [29.5, 25], [28, 28], [27, 31]];
  const edgeY = (x) => { for (let i = 0; i < bangEdge.length - 1; i++) { const [x0, y0] = bangEdge[i + 1], [x1, y1] = bangEdge[i]; if (x >= x0 && x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1); } return x < 27 ? 40 : 0; };
  const fringe = maskOf((px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    if (!(((px - CX) / 16.5) ** 2 + ((y - 26) / 17.5) ** 2 <= 1)) return false;
    if (px <= 46.5) return y < edgeY(px) || ax > 10.4 && y < 47 - (ax < 11.2 ? 4 : 0);
    return y < 18.5 + (px - 46.5) * 0.45 || ax > 10.8 && y < 47 - (ax < 11.6 ? 4 : 0);
  });
  fill(p, fringe, GRA.hair, (px, py) => {
    const y = py - dy;
    const r = Math.hypot(px - 41, (y - 27) * 1.05), ang = Math.atan2(y - 27, px - 41);
    let v = 1.9 + (lit((px - CX) / 16, (y - 18) / 16) - 0.42) * 2.2;
    if (r > 12.8 && r < 15.2 && ang < -1.2 && ang > -2.7) v += 1.2; // reflet en arc sur le dessus (côté lumière)
    if (px < 46 && y < edgeY(px) && y > 11) { const s = ((px * 0.42 + y) % 4.6 + 4.6) % 4.6; if (s < 1) v -= 0.9; } // mèches de frange
    if (px > CX + 3 && y > 21) v -= 0.5;
    return v;
  }, 4, 4);
  outline(p, fringe, GRA.hair, { skip: (x, y, e) => e.u && y < 12 });
  // raie
  for (let y = 10; y < 18; y++) p.set(45 + (y > 15 ? 1 : 0), y + dy, GRA.hair[0]);
  // reflet brillant du brushing
  // boucles d'oreille perle
  p.set(27, 40 + dy, '#fbf6ee'); p.set(52, 40 + dy, '#cfc5b6');
  return p;
}

// =====================================================================================================
// LEO KWAN, « le Blouson » : la cinquantaine passée, poivre et sel coiffé en arrière, lunettes rectangulaires fines,
// blouson de cuir noir brillant aux épaules larges sur un t-shirt noir. Fond : scène de keynote sombre, grand écran
// (navire de demain en fil de fer), projecteur à gauche.
// =====================================================================================================
const LEO = {
  skin: ['#73452f', '#b07554', '#d9a27a', '#eabd95', '#f6d6b3'],
  hair: ['#17171b', '#2c2c32', '#4a4b53', '#7c7e88', '#c3c5cc'],
  leather: ['#08080a', '#17181d', '#282a31', '#434753', '#7f8596'],
  iris: '#3a2414',
};
function leoBackground(p) {
  // Sa keynote du jour : « record battu ». Mur d'écrans bleu nuit ; à gauche un histogramme dont la dernière barre dorée
  // crève la ligne pointillée de l'ancien record ; à droite une grande coupe dorée qui brille. Projecteur en haut à gauche.
  gradient(p, ['#0a1430', '#10204a', '#173062', '#21407a', '#2c5294'], (x, y) => 3.2 - y / 34 - x / 90);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x % 16 === 15 || y % 16 === 15) p.set(x, y, mix(p.get(x, y), '#060c20', 0.35), 0);
  // histogramme : barres bleues qui montent, la dernière dorée au-dessus du record
  const bars = [[3, 50, '#4a90d8'], [8, 45, '#4a90d8'], [13, 41, '#5fa8ec'], [18, 27, '#f2c14e']];
  for (const [x0, top, col] of bars) for (let y = top; y < 58; y++) for (let x = x0; x < x0 + 4; x++)
    p.set(x, y, x === x0 + 3 ? mix(col, '#0a1430', 0.35) : y === top ? mix(col, '#ffffff', 0.35) : col, 0);
  for (let x = 1; x < 26; x++) if (x % 3 !== 2) p.set(x, 36, '#ff6b5a', 0);               // ancien record (pointillé)
  for (const [x, y] of [[19, 24], [20, 23], [21, 24], [16, 25], [23, 25], [20, 21], [17, 22], [23, 22]]) p.set(x, y, '#fff2b0', 0); // éclat
  // grande coupe dorée à droite (anses, pied, socle), reflet à gauche
  const G = ['#7a5410', '#b07d1c', '#e0a92e', '#f6d06a', '#fff0b8'];
  const cup = maskOf((px, py) => (py > 10 && py < 26 && Math.abs(px - 66) < 7.5 - Math.max(0, py - 18) * 0.55) || (py >= 26 && py < 31 && Math.abs(px - 66) < 1.6) || (py >= 31 && py < 34 && Math.abs(px - 66) < 4.5) || (py >= 34 && py < 37 && Math.abs(px - 66) < 6.5));
  fill(p, cup, G, (px, py) => 2.4 - (px - 66) / 4 + (py < 12 ? 0.8 : 0), 0, 4);
  outline(p, cup, G, { allDark: true });
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const x = 66 + s * (8 + Math.round(Math.sin((k / 5) * Math.PI) * 2)), y = 12 + k; p.set(x, y, s < 0 ? G[3] : G[1], 0); }
  for (let y = 12; y < 22; y++) p.set(62, y, G[4], 0);
  // halo de la coupe (tramé)
  for (let y = 4; y < 42; y++) for (let x = 52; x < 80; x++) { const d = Math.hypot(x - 66, (y - 20) * 1.1); if (d > 9 && d < 15 && bay(x, y) < 0.18 && !cup.some(([a, b]) => a === x && b === y)) p.set(x, y, mix(p.get(x, y), '#f6d06a', 0.45), 0); }
  // projecteur en haut à gauche : faisceau chaud tramé
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.abs((x - 2) - y * 0.6);
    if (d < 6 + y * 0.14 && bay(x, y) < 0.26 - d / 50) p.set(x, y, mix(p.get(x, y), '#fff2d0', 0.3), 0);
  }
  for (const [x, y] of maskOf(inEll(2, 2, 5, 4))) p.set(x, y, '#fff6dc', 0);
}
export function drawLeo(st = {}) {
  const p = new Pix();
  const dy = st.dy || 0;
  leoBackground(p);
  const L = LEO.leather;
  // t-shirt noir (encolure ronde)
  const tee = maskOf(inPoly(sym([[34, 54], [29, 58], [28, 80]])));
  fill(p, tee, ['#050506', '#0b0b0d', '#111114', '#1c1c21', '#2a2a30'], (px) => 2.2 - (px - CX) / 10, 6, 6);
  // blouson : épaules larges et carrées
  const half = [[34.5, 55], [24, 57], [12, 59], [5.5, 62.5], [2, 68], [0.5, 74], [0, 80]];
  const jacket = maskOf((px, py) => inPoly(sym(half))(px, py) && !(Math.abs(px - CX) < 5 + (py - 58) * 0.18 && py > 57));
  fill(p, jacket, L, (px, py) => {
    let v = px < CX ? 2 : 1.2;
    if (px < CX && py < 62.5 && py > 57 + (CX - px) * 0.075 - 1.6) v = 3;  // dessus de l'épaule gauche, lustré
    if (px > CX && py < 61 && py > 57 + (px - CX) * 0.075 - 1.6) v = 2;
    if (px < 6 && py > 66) v = 1.2;
    return v;
  }, 5, 9);
  outline(p, jacket, L, { allDark: true });
  // reflets spéculaires du cuir (côté lumière)
  const inJ = new Set(jacket.map(([x, y]) => y * 100 + x));
  const putJ = (x, y, col) => { if (inJ.has(y * 100 + x)) p.set(x, y, col); };
  for (const [x, y] of [[16, 60], [17, 60], [18, 60], [19, 59], [13, 61], [12, 61], [8, 64], [7, 65], [6, 67], [5, 69], [21, 59], [22, 59], [10, 70], [11, 72], [12, 74],
    [58, 60], [59, 60], [63, 61]]) putJ(x, y, x > 40 ? L[3] : L[4]);
  // couture d'empiècement et poche poitrine zippée
  for (let x = 6; x < 24; x++) putJ(x, Math.round(66 - (x - 6) * 0.05), L[1]);
  for (let x = 47; x < 56; x++) p.set(x, 69, x % 2 ? '#6c7280' : '#9aa0ac');
  // revers larges, col relevé, boutons-pression argent, fermeture éclair en biais
  const lapL = maskOf(inPoly([[35, 54], [28, 55.5], [22.5, 58.5], [26.5, 61], [23.5, 64], [33.2, 77], [34.8, 64]]));
  const lapR = maskOf(inPoly([[45, 54], [52, 55.5], [57.5, 58.5], [53.5, 61], [56.5, 64], [46.8, 77], [45.2, 64]]));
  fill(p, lapL, L, 3, 5, 9); fill(p, lapR, L, 2, 5, 9);
  outline(p, lapL, L, { allDark: true }); outline(p, lapR, L, { allDark: true });
  // arête brillante des revers
  for (let y = 64; y < 77; y++) { const t = (y - 64) / 13; p.set(Math.round(24.5 + t * 8.2), y, L[4]); }
  for (let y = 56; y < 59; y++) p.set(Math.round(28 - (y - 56) * 1.6), y, L[4]);
  for (let y = 64; y < 77; y++) { const t = (y - 64) / 13; p.set(Math.round(55.5 - t * 8.2), y, L[3]); }
  p.set(25, 63, '#c9ced8'); p.set(55, 63, '#8a909c');
  const o = { skin: LEO.skin, top: 17, cheekY: 30, jawY: 43, chinY: 52, hwF: 11.2, hwC: 12.6, hwJ: 11.6, hwChin: 5, eyeY: 31, mouthY: 43, dy,
    iris: LEO.iris, brow: '#33333a', browS: '#7a7c86', lash: '#1a120e', lip: '#a8644a', lipL: '#c47f62', neck: { hw: 6, y1: 57 }, noNeck: true };
  drawNeck(p, o);
  // col du t-shirt
  for (let x = 34; x < 46; x++) { const y = Math.round(55.5 + (1 - ((x + 0.5 - CX) / 6) ** 2) * 1.6); p.set(x, y, '#2e2e35'); p.set(x, y + 1, '#111114'); }
  drawHead(p, o);
  // cheveux poivre et sel, coiffés en arrière, golfes légers aux tempes
  const hair = maskOf((px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    if (!(((px - CX) / 14.8) ** 2 + ((y - 22.5) / 15.5) ** 2 <= 1)) return false;
    const line = 18.4 + ax * 0.05 - (ax > 6.5 && ax < 11 ? 1.6 + (ax - 6.5) * 0.25 : 0); // golfes aux tempes
    return y < line || (ax > 11.8 && y < 27 - (ax > 13 ? 3 : 0));
  });
  fill(p, hair, LEO.hair, (px, py, x, yy) => {
    const y = py - dy;
    let v = 1.6 + (lit((px - CX) / 15, (y - 16) / 12) - 0.42) * 2.4;
    const s = ((px * 0.3 + y * 1.15) % 3.4 + 3.4) % 3.4;
    if (s < 0.75) v -= 0.7;                       // sillons du peigne
    else if (s > 1.6 && s < 2.3) v += 1.1;        // mèches argentées
    if (Math.abs(px - CX) > 11.5 && y > 19) v = 2.8 + (px > CX ? -1 : 0); // tempes grises
    return v;
  }, 4, 3);
  outline(p, hair, LEO.hair, { skip: (x, y, e) => e.d && Math.abs(x + 0.5 - CX) < 11.5 });
  eyes(p, o, st.blink || 'open');
  brows(p, o, st.brow || 'flat', st.lift || 0);
  nose(p, o, 'mid');
  lines(p, o, { nasolabial: true, crow: true, k: 0.6 });
  // poches sous les yeux, légères
  for (let i = 2; i < 6; i++) { p.set(30 + i, 34 + dy, mix(LEO.skin[2], LEO.skin[1], 0.4)); p.set(49 - i, 34 + dy, mix(LEO.skin[2], LEO.skin[1], 0.6)); }
  mouth(p, o, st.mouth || 'grin');
  // lunettes rectangulaires fines (monture noire), verres à peine teintés, reflet sur le verre gauche
  const ey = o.eyeY + dy;
  for (const x0 of [29, 42]) {
    for (let y = ey - 1; y <= ey + 3; y++) for (let x = x0 + 1; x < x0 + 8; x++) p.set(x, y, mix(p.get(x, y), '#d6e6f2', 0.1));
    for (let x = x0; x < x0 + 9; x++) { p.set(x, ey - 2, '#141418'); p.set(x, ey + 4, '#4a4c56'); }
    for (let y = ey - 2; y <= ey + 4; y++) { p.set(x0, y, y < ey + 1 ? '#141418' : '#4a4c56'); p.set(x0 + 8, y, y < ey + 1 ? '#141418' : '#4a4c56'); }
  }
  for (let x = 38; x < 42; x++) p.set(x, ey - 1, '#141418');
  p.set(27, ey - 1, '#141418'); p.set(28, ey - 1, '#141418'); p.set(51, ey - 1, '#141418'); p.set(52, ey - 1, '#141418');
  p.set(36, ey - 1, '#f2f6fa'); p.set(35, ey - 1, '#c8d6e2'); p.set(36, ey, '#c8d6e2'); p.set(49, ey - 1, '#b8c6d2');
  return p;
}

// =====================================================================================================
// VIKTOR GROM, « l'Iceberg » : blond en brosse hérissée, mâchoire carrée, yeux bleu glacier, visage fermé mais calme ;
// tenue de commando gris anthracite (sous-pull, gilet porte-plaques, sangles, pochettes), oreillette et radio, aucun insigne.
// Fond : port gelé la nuit, projecteur à gauche, neige.
// =====================================================================================================
const VIK = {
  skin: ['#6e4a4c', '#ad8380', '#dbb2a2', '#efcfc2', '#fbe8df'],
  hair: ['#6b5422', '#a8873c', '#d4b660', '#ead27f', '#f8ecb8'],
  vest: ['#1e2125', '#2f3338', '#42474e', '#5a6068', '#7c838d'],
  base: ['#0b0c0e', '#131417', '#1c1e22', '#292c31', '#3a3e45'],
  iris: '#7cc4f0',
};
function viktorBackground(p) {
  gradient(p, ['#060a16', '#0b1326', '#122038', '#1b2e4c'], (x, y) => 2.2 - y / 60 - x / 70 + (x < 30 && y < 40 ? 0.6 : 0));
  // grue portuaire et quai (silhouettes) à droite
  for (let x = 54; x < 80; x++) p.set(x, 18, '#1d2a40', 0);
  for (let x = 56; x < 80; x += 3) { p.set(x, 19, '#1d2a40', 0); p.set(x + 1, 20, '#18233a', 0); }
  for (let y = 18; y < H; y++) { p.set(70, y, '#1d2a40', 0); p.set(71, y, '#16203a', 0); }
  for (let y = 19; y < 30; y++) p.set(60, y, '#3a4a66', 0);
  // projecteur en haut à gauche : lampe et faisceau froid tramé
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - 5, y - 6);
    if (d < 40 && bay(x, y) < 0.3 - d / 130) p.set(x, y, mix(p.get(x, y), '#c8dcff', 0.3), 0);
  }
  for (const [x, y] of maskOf(inEll(5, 6, 3.5, 2.5))) p.set(x, y, '#ffffff', 0);
  for (const [x, y] of maskOf(inEll(5, 6, 5, 4))) if (p.get(x, y) !== '#ffffff') p.set(x, y, '#9fc2f0', 0);
  for (let y = 9; y < 26; y++) p.set(5, y, '#2a3954', 0);
  // quai enneigé éclairé (bas de l'image), pour détacher la silhouette
  for (let y = 58; y < H; y++) for (let x = 0; x < W; x++) if (bay(x, y) < (y - 58) / 30) p.set(x, y, x < 40 ? '#3a4f72' : '#2c3d5c', 0);
  // neige
  for (let i = 0; i < 60; i++) { const x = Math.floor(hash(i, 1, 11) * W), y = Math.floor(hash(i, 2, 11) * H); p.set(x, y, hash(i, 3, 11) > 0.5 ? '#e8f0ff' : '#9fb3d0', 0); }
}
export function drawViktor(st = {}) {
  const p = new Pix();
  const dy = st.dy || 0;
  viktorBackground(p);
  const V = VIK.vest, B = VIK.base;
  // épaules massives : sous-pull noir anthracite
  const half = [[34, 54], [23, 56.5], [12, 59.5], [5.5, 63], [2, 69], [0.5, 75], [0, 80]];
  torso(p, half, B, 5, { top: 57 });
  // gilet porte-plaques gris anthracite : bretelles larges + plaque avant
  const strapL = maskOf(inPoly([[27, 57], [34, 56], [33.5, 66], [25.5, 66]]));
  const strapR = maskOf(inPoly([[53, 57], [46, 56], [46.5, 66], [54.5, 66]]));
  const plate = maskOf(inPoly(sym([[33, 63], [26, 63.5], [22, 66], [21, 80]])));
  for (const [m, k] of [[strapL, 0.6], [strapR, -0.6], [plate, 0]]) {
    fill(p, m, V, (px, py) => 2.1 - (px - CX) / 16 + k * 0.3 - (py > 76 ? 0.2 : 0), 6, 5);
    outline(p, m, V, { allDark: true });
  }
  // sangles MOLLE (rangées horizontales avec points de couture)
  for (let r = 0; r < 4; r++) {
    const y = 67 + r * 3;
    for (let x = 23; x < 57; x++) { p.set(x, y, x < 40 ? V[1] : V[0]); if ((x + r) % 4 === 0) p.set(x, y, V[3]); }
  }
  // pochettes (porte-chargeurs fermés) et rabats
  for (const x0 of [26, 33, 41, 48]) {
    for (let y = 70; y < 80; y++) for (let x = x0; x < x0 + 6; x++) p.set(x, y, x === x0 ? V[3] : x === x0 + 5 || y === 79 ? V[0] : y < 72 ? V[3] : V[2]);
    for (let x = x0; x < x0 + 6; x++) p.set(x, 70, V[0]);
    p.set(x0 + 2, 72, V[4]); p.set(x0 + 3, 72, V[4]);
  }
  // radio sur la bretelle gauche (à l'écran) avec antenne courte
  for (let y = 58; y < 65; y++) for (let x = 28; x < 32; x++) p.set(x, y, x === 28 ? '#3c4046' : y === 64 || x === 31 ? '#0e0f11' : '#24272b');
  for (let y = 53; y < 58; y++) p.set(29, y, '#0e0f11');
  p.set(30, 60, '#f0a83a'); // petite diode orange (radio allumée)
  const o = { skin: VIK.skin, top: 19, cheekY: 31, jawY: 43, chinY: 53, hwF: 11.6, hwC: 12.2, hwJ: 11.9, hwChin: 6.2, angular: true, eyeY: 31, mouthY: 44, dy,
    iris: VIK.iris, brow: '#9a7832', browS: '#bf9d50', lash: '#4a3420', lip: '#b98478', lipL: '#c99a8e', lipU: '#a87268', neck: { hw: 7.5, y1: 57 }, noNeck: true, browGap: -1,
    tone: (px, y, nx, v) => {
      if (y >= 47 && nx > 0.1) return 1;                                           // dessous de mâchoire, côté ombre
      if (y >= 44 && nx > 0.45) return 1;                                          // arête de mâchoire côté ombre
      if (y >= 47 && nx < -0.35) return 1.9;                                       // plan de mâchoire côté lumière
      if (nx > 0.5) return y > 22 ? 1 : 1.4;                                       // flanc d'ombre franc
      if (y > 34 && y < 38 && nx > -0.95 && nx < -0.6) return 3;                   // pommette éclairée
      if (y >= 39 && y < 44 && nx > -0.66 && nx < -0.54) return 1.75;              // joue creusée sous la pommette (lumière), discrète
      if (y >= 37 && y < 44 && nx > 0.36 && nx <= 0.5) return 1;                   // joue creusée côté ombre
      return v;
    } };
  drawNeck(p, o);
  // col montant du sous-pull
  for (let y = 53; y < 57; y++) for (let x = 33; x < 47; x++) p.set(x, y, x === 33 || x === 46 ? B[0] : x < 40 ? B[3] : B[2]);
  for (let x = 33; x < 47; x++) p.set(x, 53, B[0]);
  drawHead(p, o);
  // cheveux : côtés rasés (dégradé : la peau transparaît), dessus en brosse plate hérissée
  const ey = o.eyeY + dy;
  const sides = maskOf((px, py) => { const y = py - dy, ax = Math.abs(px - CX); return ax > 11.2 && ax < 13.4 && y > 17 && y < 30; });
  for (const [x, y] of sides) if (bay(x, y) < 0.55) p.set(x, y, x < 40 ? VIK.hair[1] : VIK.hair[0]);
  const top = maskOf((px, py) => { const y = py - dy, ax = Math.abs(px - CX); return ax < 12.8 && y > 9.5 + (ax > 10.5 ? (ax - 10.5) * 1.3 : 0) && y < 20 + (ax > 9 ? -(ax - 9) * 0.6 : 0); });
  fill(p, top, VIK.hair, (px, py, x) => 2.2 - (px - CX) / 14 + (py - dy < 13 ? 0.5 : 0) - (x % 3 === 0 ? 0.7 : 0) - (py - dy > 17 ? 0.6 : 0), 4, 6);
  outline(p, top, VIK.hair, { skip: (x, y, e) => e.u });
  // pointes de la brosse : petites dents de longueurs inégales sur le dessus
  // pointes : touffes de 2 pixels de large, hauteurs inégales, bout clair côté lumière, contour sombre
  const tufts = [[28, 2], [30, 4], [32, 6], [34, 5], [36, 7], [38, 5], [40, 7], [42, 6], [44, 7], [46, 5], [48, 4], [50, 2]];
  const yb = Math.round(10 + dy);
  for (const [x, h] of tufts) {
    for (let k = 1; k <= h; k++) {
      const w = k > h - 2 ? 1 : 2, lean = Math.round((k / h) * (x < 40 ? -1 : 1) * 0.8); // pointe fine, légèrement penchée
      for (let i = 0; i < w; i++) p.set(x + i + lean, yb - k, x < 40 ? VIK.hair[k >= h - 1 ? 4 : 3] : VIK.hair[k >= h - 1 ? 3 : 2]);
    }
    const tl = Math.round((x < 40 ? -1 : 1) * 0.8);
    p.set(x + tl, yb - h - 1, VIK.hair[0]);
  }
  eyes(p, o, st.blink || 'narrow');
  // arcade sourcilière : ombre franche au-dessus des paupières
  for (let i = 0; i < 7; i++) { p.set(30 + i, ey - 1, mix(VIK.skin[2], VIK.skin[1], 0.55)); p.set(49 - i, ey - 1, VIK.skin[1]); }
  brows(p, o, st.brow || 'menace', st.lift || 0);
  nose(p, o, 'strong');
  mouth(p, o, st.mouth || 'flat');
  // arête de mâchoire : trait d'ombre net du coin de la mâchoire vers le menton, côté lumière
  { const hwV = faceHW(o); for (let y = o.jawY + 1; y < o.chinY; y++) p.set(Math.floor(CX - hwV(y + 0.5) + 1), y + dy, VIK.skin[1]); }
  // oreillette : écouteur sur l'oreille gauche (à l'écran) et fil qui descend vers la radio
  const ex = Math.floor(CX - faceHW(o)(ey + 3) - 1.5);
  for (const [x, y, c] of [[ex, ey + 2, '#0e0f11'], [ex + 1, ey + 2, '#2a2d33'], [ex, ey + 3, '#2a2d33'], [ex + 1, ey + 3, '#0e0f11'], [ex, ey + 4, '#0e0f11']]) p.set(x, y, c);
  for (let y = ey + 5; y < 58; y++) { const zx = ex + Math.round((y - ey - 5) * 0.12) + ((y >> 1) % 2); p.set(zx, y, '#0e0f11'); } // fil spiralé
  // menton carré fendu, sillons courts
  p.set(39, 51 + dy, VIK.skin[1]); p.set(40, 51 + dy, VIK.skin[1]); p.set(40, 50 + dy, VIK.skin[1]);
  lines(p, o, { nasolabial: true, k: 0.45 });
  return p;
}

export const CAST = { max: drawMax, petruta: drawPetruta, grace: drawGrace, leo: drawLeo, viktor: drawViktor };

// ---------- Cadre ----------
// Cadre de bois sombre (4 pixels du dessin) autour du portrait 80 × 80 → 88 × 88. Lumière en haut à gauche :
// biseau clair en haut et à gauche, sombre en bas et à droite, veinage léger, filet d'ombre contre l'image.
export function framed(p, b = 4) {
  const w = p.w + b * 2, h = p.h + b * 2, d = new Uint8ClampedArray(w * h * 4);
  const wood = ['#140b06', '#2a180d', '#3d2414', '#56351d', '#70472a'];
  const src = p.rgba();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let col;
    const ix = x - b, iy = y - b;
    if (ix >= 0 && iy >= 0 && ix < p.w && iy < p.h) { d.set(src.subarray((iy * p.w + ix) * 4, (iy * p.w + ix) * 4 + 4), (y * w + x) * 4); continue; }
    const outer = x === 0 || y === 0 || x === w - 1 || y === h - 1, inner = x === b - 1 || y === b - 1 || x === w - b || y === h - b;
    const top = y < b && x >= y && x < w - y, left = x < b && y > x && y < h - x, bottom = y >= h - b && x > h - 1 - y && x < w - (h - 1 - y), right = !top && !left && !bottom;
    let t = top ? 3 : left ? 3 : bottom ? 1 : right ? 1 : 2;
    if ((top || bottom) && hash(x >> 2, y, 5) > 0.7) t += top ? 1 : 0.5; // veinage
    if ((left || right) && hash(x, y >> 2, 6) > 0.7) t += left ? 1 : 0.5;
    if (outer) t = 0; else if (inner) t = top || left ? 0 : 1;
    col = wood[Math.max(0, Math.min(4, Math.floor(t)))];
    const [r, g, bl] = hex(col); d.set([r, g, bl, 255], (y * w + x) * 4);
  }
  return { w, h, d };
}
