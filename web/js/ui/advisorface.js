// Tête de face, symétrique au pixel près autour de CX : forme, ombres (lumière en haut à gauche), oreilles,
// yeux (blanc des deux côtés de l'iris), sourcils, nez centré, bouches parlantes.
import { CX, maskOf, fill, outline, stampPair, stampC, mix, bay } from './advisorkit.js';

// Demi-largeur du visage à la hauteur y (forme de tête paramétrable).
export function faceHW(o) {
  const { top, cheekY, jawY, chinY, hwF, hwC, hwJ, hwChin } = o;
  return (y) => {
    if (y < top) return -1;
    if (y < cheekY) { const k = (y - top) / (cheekY - top); return hwF + (hwC - hwF) * Math.sqrt(k); }
    if (y < jawY) { const k = (y - cheekY) / (jawY - cheekY); return hwC + (hwJ - hwC) * (o.angular ? k : k * k); }
    if (y <= chinY) { const k = (y - jawY) / (chinY - jawY); return o.angular ? hwJ + (hwChin - hwJ) * k : hwChin + (hwJ - hwChin) * Math.sqrt(Math.max(0, 1 - k * k)); }
    return -1;
  };
}

// o : { skin[5], top, cheekY, jawY, chinY, hwF, hwC, hwJ, hwChin, eyeY, dy }
export function drawNeck(p, o) {
  const dy = o.dy || 0, sk = o.skin;
  // cou (derrière le menton, dans l'ombre de la tête ; ombre portée sous la mâchoire)
  const nk = o.neck || { hw: 6, y1: o.chinY + 9 };
  const neckMask = maskOf((px, py) => { const y = py - dy; return y > o.jawY && py < nk.y1 && Math.abs(px - CX) <= nk.hw + (y - o.chinY > 3 ? (y - o.chinY - 3) * 0.6 : 0); });
  fill(p, neckMask, sk, (px, py) => {
    const under = py - dy - o.chinY;
    if (under < 2.5) return 1;
    return 1.75 - (px - CX) / nk.hw * 0.5;
  }, 2, 4);
  outline(p, neckMask, sk, { allDark: true });
}
export function drawHead(p, o) {
  const dy = o.dy || 0;
  const hw = faceHW(o);
  const sk = o.skin;
  if (!o.noNeck) drawNeck(p, o);
  // oreilles
  if (o.ears !== false) {
    const ey = o.eyeY + dy, ex = hw(o.eyeY + 3) + 0.4;
    const earL = maskOf((px, py) => ((px - (CX - ex)) / 2.3) ** 2 + ((py - (ey + 3.2)) / 3.6) ** 2 <= 1);
    const earR = maskOf((px, py) => ((px - (CX + ex)) / 2.3) ** 2 + ((py - (ey + 3.2)) / 3.6) ** 2 <= 1);
    fill(p, earL, sk, (px, py) => (px < CX - ex - 0.6 ? 2.6 : 1.8) - (py > ey + 5 ? 0.3 : 0), 3);
    fill(p, earR, sk, (px) => (px > CX + ex + 0.6 ? 1.2 : 0.8), 3);
    outline(p, earL, sk, { allDark: true }); outline(p, earR, sk, { allDark: true });
    // creux de l'oreille
    p.set(Math.floor(CX - ex - 0.8), ey + 3, sk[1]); p.set(Math.floor(CX - ex - 0.8), ey + 4, sk[1]);
    p.set(Math.floor(CX + ex + 0.8), ey + 3, sk[0]); p.set(Math.floor(CX + ex + 0.8), ey + 4, sk[0]);
  }
  // visage
  const faceMask = maskOf((px, py) => { const w = hw(py - dy); return w > 0 && Math.abs(px - CX) <= w; });
  const ey = o.eyeY, my = o.mouthY;
  fill(p, faceMask, sk, (px, py) => {
    const y = py - dy, w = hw(y), nx = (px - CX) / w;
    let v = 2;
    if (nx > 0.6) v = 1.15;                                   // bord ombré (droite)
    if (nx < -0.5 && y < my - 1) v = 2.85;                     // joue et tempe éclairées (gauche)
    if (y < ey - 4 && ((nx + 0.38) / 0.24) ** 2 + ((y - (o.top + (ey - o.top) * 0.42)) / ((ey - o.top) * 0.32)) ** 2 < 1) v = 2.8; // front éclairé (tache ronde, loin de l'axe)
    if (!o.fem && y > ey + 6 && y < my + 2 && nx > 0.45 && nx <= 0.6) v = 1; // creux sous la pommette, côté ombre
    if (y > o.chinY - 2.2 && Math.abs(nx) < 0.9) v = Math.min(v, 1.6); // dessous du menton
    if (o.tone) v = o.tone(px, y, nx, v);
    return v;
  }, 3, 5);
  outline(p, faceMask, sk, { skip: (x, y, e) => e.u });
  return { hw, faceMask, dy };
}

// ---------- Yeux ----------
// Œil gauche (à l'écran) de 7 pixels, coin extérieur à gauche. Lettres : K cils, k cil bas, W blanc, w blanc ombré,
// I iris, J iris sombre, P pupille, l paupière (peau claire), s peau ombrée.
const EYES = {
  open: ['.KKKKK.', 'KWIPIwK', '.wJIJw.'],
  wide: ['.KKKKK.', 'KWIPIWK', 'KwJIJwk', '.......'],
  stare: ['KKKKKKK', 'KWIPIWK', '.wJIJw.'],
  narrow: ['KKKKKKK', 'KWIPIWK', '.sssss.'],
  lid: ['.sssss.', 'KKKKKKK', '.wJIJw.'], // paupière lourde (le haut de l'iris caché, blancs visibles)
  half: ['.sssss.', '.KKKKK.', 'KwJPJwK'],
  closed: ['.......', '.sssss.', 'KKKKKKk'],
  happy: ['.......', '.KKKKK.', 'K.....K'], // yeux plissés de rire
};
// Variante féminine : cil extérieur relevé.
const FEM = { open: ['KKKKKK.', 'KWIPIwK', '.wJIJw.'], half: ['.sssss.', 'KKKKKK.', 'KwJPJwK'], closed: ['.......', 'Ksssss.', 'KKKKKKk'], lid: ['.sssss.', 'KKKKKKK', '.wJIJw.'], wide: ['KKKKKK.', 'KWIPIWK', 'KwJIJwk'], happy: ['.......', 'KKKKKK.', 'K.....K'] };

export function eyes(p, o, state = 'open') {
  const set = o.fem ? FEM : EYES;
  const rows = set[state] || set.open;
  const sk = o.skin, ey = o.eyeY + (o.dy || 0), x0 = o.eyeX ?? 30;
  const pal = { K: o.lash || '#24140f', k: mix(o.lash || '#24140f', sk[1], 0.5), W: o.white || '#f4efe6', w: o.whiteS || '#d9cfc4',
    I: o.iris, J: mix(o.iris, '#0a0a14', 0.4), P: '#120c10', l: sk[3], s: sk[1] };
  // creux de l'orbite : léger ombré sous le sourcil, plus marqué côté ombre
  for (let i = 1; i < 6; i++) p.set(2 * CX - x0 - 1 - i, ey - 1, mix(sk[2], sk[1], 0.35)); // orbite côté ombre, à peine
  stampPair(p, x0, ey, rows, pal);
  if (o.fem && state !== 'closed') { p.set(x0 - 1, ey - 1, pal.K); p.set(2 * CX - x0, ey - 1, pal.K); } // cil relevé au coin extérieur
  // reflet : même côté (haut gauche) dans les deux yeux, sur l'iris
  if (state === 'open' || state === 'wide' || state === 'stare' || state === 'narrow') {
    const hl = o.glint || '#ffffff';
    p.set(x0 + 2, ey + 1, hl);
    p.set(2 * CX - x0 - 5, ey + 1, hl);
  }
  // pli sous l'œil (âge, fatigue)
  if (o.underEye) { for (let i = 1; i < 6; i++) { p.set(x0 + i, ey + 3 + (i === 1 || i === 5 ? 0 : 0), mix(sk[2], sk[1], 0.6)); p.set(2 * CX - x0 - 1 - i, ey + 3, sk[1]); } }
}

// ---------- Sourcils ----------
// Gauche de 8 pixels (le bout intérieur à droite) ; mood : 'flat', 'up', 'stern', 'raise', 'soft'.
const BROWS = {
  flat: ['.BBBBBBB', 'BBbbbbbb'],
  up: ['..BBBBB.', '.BBbbbBB', 'Bb......'],
  stern: ['BBBb....', 'bbBBBBBb', '....bBBB'],
  hard: ['BBB.....', 'bBBBBB..', '..bBBBBB'],
  menace: ['BBBBb...', 'bBBBBBBB', '.....bBB'],
  raise: ['..BBBBB.', '.BbbbbBB', 'B.......', '........'],
  soft: ['..BBBBB.', 'BBb...bB'],
  thin: ['.BBBBBB.', 'B......B'],
  arch: ['...BBB..', '.BB...BB', 'B.......'],
  thinUp: ['..BBBB..', '.B....B.', 'B.......'],
};
export function brows(p, o, mood = 'flat', lift = 0) {
  const rows = BROWS[mood] || BROWS.flat;
  const ey = o.eyeY + (o.dy || 0);
  const y0 = ey - 2 - rows.length + (o.browGap === undefined ? 0 : -o.browGap) - lift;
  const pal = { B: o.brow, b: o.browS || mix(o.brow, o.skin[1], 0.45) };
  stampPair(p, (o.eyeX ?? 30) - 1, y0, rows, pal);
}

// ---------- Nez centré ----------
// Arête : clair à gauche de l'axe, ombre juste à droite (la paire reste centrée) ; base symétrique.
export function nose(p, o, kind = 'mid') {
  const sk = o.skin, y = o.eyeY + (o.dy || 0);
  const N = {
    mid: ['..ls..', '..ls..', '..ls..', '..ls..', '.slls.', 's.ll.s', '.nssn.'],
    small: ['..ls..', '..ls..', '..ls..', '.slls.', '.nssn.'],
    broad: ['...ls...', '...ls...', '...ls...', '...ls...', '..slls..', '.s.ll.s.', '.snssns.'],
    strong: ['..ls..', '..ls..', '..ls..', '..ls..', '..ls..', '.slls.', 's.ll.s', '.nssn.'],
  }[kind];
  const pal = { l: sk[3], s: sk[1], S: sk[0], n: sk[0], h: sk[4] };
  stampC(p, y + 1, N, pal);
}

// ---------- Bouches ----------
// 10 pixels de large, centrées. K trait, U lèvre haute, L lèvre basse, l reflet de lèvre, T dents, t dents ombrées,
// D intérieur, s ombre de peau, g gencive / langue.
const MOUTHS = {
  rest: ['..UUUUUU..', '.KKKKKKKK.', '..LlLLLL..', '...ssss...'],
  smirk: ['.........K', '..UUUUUUK.', '.KKKKKKK..', '..LlLLL...', '...sss....'],
  smile: ['K........K', '.KUUUUUUK.', '..KKKKKK..', '...LlLL...', '....ss....'],
  talkA: ['..UUUUUU..', '.KKKKKKKK.', '..DDDDDD..', '..LlLLLL..', '...ssss...'],
  talkB: ['..UUUUUU..', '.KTTTTTTK.', '.KDDDDDDK.', '..KDDDDK..', '..LlLLLL..', '...ssss...'],
  talkO: ['...UUUU...', '..KTTTTK..', '..DDDDDD..', '..KDDDDK..', '...LlLL...', '....ss....'],
  grin: ['K........K', '.KUUUUUUK.', '.KTTTTTTK.', '..KtttTK..', '...LlLL...', '....ss....'],
  grinOpen: ['K........K', '.KUUUUUUK.', '.KTTTTTTK.', '..DDDDDD..', '...LlLL...', '....ss....'],
  flat: ['..........', '.KKKKKKKK.', '..LLLLLL..', '...ssss...'],
  smileF: ['K........K', '.KUUUUUUK.', '..KKKKKK..', '..LlLLLL..', '...ssss...'],
  grinF: ['K........K', 'KUUUUUUUUK', 'KTTTTTTTTK', '.KtTTTTtK.', '..KLlLLK..', '...ssss...'],
  talkF: ['..........', '.KUUUUUUK.', '.KDDDDDDK.', '..LlLLLL..', '...ssss...'],
  talkFO: ['..........', '..KUUUUK..', '.KDDDDDDK.', '..KDDDDK..', '..LlLLLL..', '...ssss...'],
  flatTalk: ['..........', '.KKKKKKKK.', '..DDDDDD..', '..LLLLLL..', '...ssss...'],
  flatTalkB: ['..........', '.KKKKKKKK.', '.KTTTTTTK.', '..DDDDDD..', '..LLLLLL..', '...ssss...'],
};
export function mouth(p, o, shape = 'rest', yOff = 0) {
  const sk = o.skin;
  const rows = MOUTHS[shape] || MOUTHS.rest;
  const y = o.mouthY + (o.dy || 0) + yOff - (rows.length >= 5 && shape.startsWith('smi') ? 0 : 0);
  const lip = o.lip || sk[1], lipL = o.lipL || sk[2];
  const pal = { K: o.mouthLine || mix(sk[0], '#1a0c10', 0.4), U: o.lipU || mix(lip, sk[0], 0.25), L: lip, l: lipL, T: '#f6f1e8', t: '#cfc6bb',
    D: '#3a1418', s: mix(sk[2], sk[1], 0.7), g: '#a0414a' };
  stampC(p, y, rows, pal);
}

// Rides et volumes légers (âge) : sillons nez-bouche, pattes d'oie.
export function lines(p, o, opt = {}) {
  const sk = o.skin, ey = o.eyeY + (o.dy || 0), my = o.mouthY + (o.dy || 0);
  const c = mix(sk[2], sk[1], opt.k ?? 0.7);
  if (opt.nasolabial) {
    // sillons symétriques du coin du nez vers le coin de la bouche
    const pts = [[35, ey + 8], [34, ey + 9], [34, ey + 10], [34, my]];
    for (const [x, y] of pts) { p.set(x, y, c); p.set(2 * CX - 1 - x, y, sk[1]); }
  }
  if (opt.crow) {
    p.set(28, ey + 1, c); p.set(28, ey + 2, c); p.set(51, ey + 1, sk[1]); p.set(51, ey + 2, sk[1]);
  }
  if (opt.forehead) {
    for (let x = 34; x < 46; x++) if (x !== 39 && x !== 40) p.set(x, ey - 8, mix(sk[2], sk[1], 0.45));
  }
}
export { bay };
