// Le courtier maritime, Augustin Carène « le Sommelier » (choix du propriétaire, 2026-12-13), au pixel (80 × 80) : de la
// famille des conseillers (de face, symétrique, lumière en haut à gauche), dessiné par le fil des portraits. Il porte la
// tenue du courtier des scènes du quai (« brokerfound », « buyship ») : costume gris foncé #3d424a, col blanc, chapeau
// sombre #2b2b30, clochette en laiton #e3b33b, serviette brune #6b4320. Un gentleman anglais tiré à quatre épingles
// (lunettes carrées sombres, cheveux blancs coiffés en arrière, choix du propriétaire) qui parle des coques comme des grands crus.
// state : { mouth, blink, brow, lift, dy } comme les conseillers (le jeu le montre au repos : ui/broker.js).
import { W, H, CX, Pix, mix, maskOf, inPoly, fill, outline, lit, stamp, bay } from './advisorkit.js';
import { drawHead, drawNeck, eyes, brows, nose, mouth, lines } from './advisorface.js';
import { gradient, torso } from './advisorcast.js';

// Tenue commune (celle de la scène du quai).
const SUIT = ['#1b1e23', '#2a2e35', '#3d424a', '#565c66', '#737a86'];
const HAT = ['#0f0f12', '#1b1b20', '#2b2b30', '#44444d', '#64646f'];
const BRASS = ['#5a4212', '#9a7a34', '#e3b33b', '#f4cf68', '#fff0b8'];
const CASE = ['#2c180a', '#4a2c13', '#6b4320', '#8a5a2e', '#a87842'];
const SHIRT = ['#9aa3b0', '#c9cfd6', '#eef0f2', '#ffffff', '#ffffff'];

// Clochette à main : manche d'ébène tenu au point (hx, hy), corps de laiton en cloche (dôme, flancs, lèvre évasée),
// axe incliné de a radians (0 = bouche en bas, positif = la cloche part vers la gauche), battant visible à la bouche.
const BELL_W = [1.4, 2.2, 2.6, 2.8, 2.9, 3.1, 3.4, 3.9, 4.6, 4.9];
function bell(p, hx, hy, a = 0, opt = {}) {
  const dx = -Math.sin(a), dy = Math.cos(a), sc = opt.scale || 1, h = BELL_W.length * sc, u0 = opt.handle ?? 3;
  const loc = (px, py) => { const rx = px - hx, ry = py - hy; return [rx * dx + ry * dy, rx * dy - ry * dx]; }; // u le long de l'axe, v en travers
  const wAt = (u) => { const k = u - u0; if (k < 0 || k > h) return -1; const i = Math.min(BELL_W.length - 1, Math.floor(k / sc)); return BELL_W[i] * sc; };
  // manche (dans le poing, il dépasse à peine) et bague
  for (let u = 0; u < u0; u += 0.5) { const x = Math.round(hx + dx * u - 0.5), y = Math.round(hy + dy * u - 0.5); p.set(x, y, '#2a170c'); p.set(x - Math.round(dy), y + Math.round(dx * 0), '#5a3a24'); }
  const m = maskOf((px, py) => { const [u, v] = loc(px, py); const w = wAt(u); return w > 0 && Math.abs(v) <= w; });
  fill(p, m, BRASS, (px, py) => {
    const [u, v] = loc(px, py), w = wAt(u), k = (u - u0) / h, nx = v / w;
    let t = 2.3 + (-(px - hx) / 6) * 0.25 - nx * (dy > 0.6 ? 1.2 : -1.2) * 0.9;
    if (Math.abs(nx + (dy > 0.6 ? 0.45 : -0.45)) < 0.2 && k < 0.8) t = 3.9; // filet de lumière
    if (k > 0.84) t = 1.1;                                                      // lèvre
    if (k < 0.12) t = 2.9;                                                      // dôme
    return t;
  }, 9, 5);
  outline(p, m, BRASS, { dark: '#3a2a0a', soft: BRASS[1] });
  // battant
  const bu = u0 + h + 0.8, sw = opt.swing || 0;
  const bx = Math.round(hx + dx * bu + dy * sw - 0.5), by = Math.round(hy + dy * bu - dx * sw - 0.5);
  p.set(bx, by, BRASS[0]); p.set(bx + 1, by, BRASS[1]);
  return m;
}
// Poing fermé sur le manche, dos de la main vers nous : pouce replié en travers du haut, doigts repliés en rangées,
// jointures à droite ; side = 'shade' pour une main du côté de l'ombre.
function fist(p, x0, y0, skin, side = 'lit') {
  const s = skin;
  const rows = [
    '..oooooo..',
    '.ohhllllo.',
    'olllllllso',
    'osssssssdo',
    'olbbbbbbso',
    'osssssssdo',
    'olbbbbbbso',
    'osssssssdo',
    '.olbbbbso.',
    '..oooooo..',
  ];
  const sh = side === 'shade';
  const pal = { o: mix(s[0], '#1a0c10', 0.35), h: sh ? s[3] : s[4], l: sh ? s[2] : s[3], b: sh ? s[1] : s[2], s: sh ? s[0] : s[1], d: s[0] };
  stamp(p, x0, y0, rows, pal);
}
// Serviette brune : rabat, fermoirs de laiton, poignée.
function briefcase(p, x0, y0, w, h, opt = {}) {
  const C = CASE;
  const m = maskOf((px, py) => px > x0 && px < x0 + w && py > y0 && py < y0 + h);
  fill(p, m, C, (px, py) => 2.3 - (px - x0) / w * (opt.shade ?? 1.2) + (py < y0 + 2 ? 0.6 : 0), opt.mat ?? 0, 4);
  outline(p, m, C, { dark: '#170b04' });
  for (let x = x0 + 1; x < x0 + w - 1; x++) p.set(x, y0 + 3, C[1]); // rabat
  for (const fx of [x0 + 2, x0 + w - 4]) { p.set(fx, y0 + 3, BRASS[2]); p.set(fx + 1, y0 + 3, BRASS[1]); p.set(fx, y0 + 4, BRASS[1]); }
  // poignée
  const hx = Math.round(x0 + w / 2 - 2);
  for (let x = hx; x < hx + 5; x++) p.set(x, y0 - 2, x === hx ? C[3] : C[1]);
  p.set(hx - 1, y0 - 1, C[1]); p.set(hx - 1, y0, C[0]); p.set(hx + 5, y0 - 1, C[0]); p.set(hx + 5, y0, C[0]);
  p.set(hx, y0 - 1, '#170b04'); p.set(hx + 4, y0 - 1, '#170b04');
  return m;
}

// =====================================================================================================
// AUGUSTIN CARÈNE, « le Sommelier » : la soixantaine, chapeau melon, cheveux blonds-blancs coiffés en arrière,
// moustache de morse blanche, lunettes à monture carrée épaisse et sombre, nœud papillon sombre ; tient sa clochette sans la sonner. Il parle des coques comme des grands crus.
// Fond : son bureau à la cave, voûte de pierre, étagères de navires en bouteille, bougie à gauche.
// =====================================================================================================
const AUG = {
  skin: ['#7a4038', '#b8705e', '#e0a58c', '#efc0a6', '#f9dcc6'],
  white: ['#7e786e', '#b4ad9f', '#dcd6ca', '#f0ece4', '#ffffff'],
  hair: ['#8a7c62', '#bcae90', '#e2d6bc', '#f2ead8', '#fffaf0'],
  iris: '#56708c',
};
// Navire en bouteille couché sur son ber : verre vert pâle, mer de mastic, coque et voiles ; neck = goulot à droite (1) ou à gauche (-1).
function shipBottle(p, x0, y0, neck = 1, hull = '#7a2a22', len = 13) {
  const hgt = 7;
  const body = maskOf((px, py) => px > x0 && px < x0 + len && py > y0 && py < y0 + hgt && !((px < x0 + 1 || px > x0 + len - 1) && (py < y0 + 1 || py > y0 + hgt - 1)));
  const nx0 = neck > 0 ? x0 + len : x0 - 3;
  const neckM = maskOf((px, py) => px > nx0 && px < nx0 + 3 && py > y0 + 2 && py < y0 + 5);
  for (const [x, y] of [...body, ...neckM]) p.set(x, y, mix(p.get(x, y), '#9fd0b2', 0.3), 0);
  // mer de mastic en bas, coque, trois mâts et leurs voiles
  for (let x = x0 + 1; x < x0 + len; x++) { p.set(x, y0 + hgt - 1, '#3d6f86', 0); p.set(x, y0 + hgt - 2, x % 2 ? '#5a96ae' : '#3d6f86', 0); }
  const hx = x0 + 3, hl = len - 5;
  for (let x = hx; x < hx + hl; x++) { p.set(x, y0 + hgt - 2, mix(hull, '#000000', 0.25), 0); p.set(x, y0 + hgt - 3, x === hx ? mix(hull, '#ffffff', 0.3) : hull, 0); }
  p.set(neck > 0 ? hx + hl : hx - 1, y0 + hgt - 3, hull, 0); // étrave
  for (const mx of [hx + 1, hx + 3, hx + 5].filter((x) => x < hx + hl)) {
    p.set(mx, y0 + 1, '#6a4426', 0);
    for (let y = y0 + 2; y < y0 + hgt - 3; y++) { p.set(mx, y, '#f6f1e4', 0); p.set(mx + 1, y, y === y0 + 2 ? null : '#d6ccb6', 0); }
  }
  // verre : contour, reflet en haut à gauche, bouchon
  outline(p, body, ['#1c2e24', '#2e4a3a'], { dark: '#1a2a22', soft: '#5f8a72' });
  for (const [x, y] of neckM) if (y === y0 + 2 || y === y0 + 4) p.set(x, y, '#2e4a3a', 0);
  for (let x = x0 + 2; x < x0 + 6; x++) p.set(x, y0 + 1, '#e6f6ec', 0);
  p.set(x0 + 1, y0 + 2, '#c8e6d4', 0);
  const cx = neck > 0 ? nx0 + 3 : nx0 - 1;
  p.set(cx, y0 + 2, '#a8784a', 0); p.set(cx, y0 + 3, '#8a5e36', 0); p.set(cx, y0 + 4, '#6a4426', 0);
  // ber (deux pieds)
  for (const fx of [x0 + 2, x0 + len - 3]) { p.set(fx, y0 + hgt, '#6a4426', 0); p.set(fx + 1, y0 + hgt, '#4a2c16', 0); }
}
function shelf(p, x0, x1, y, lit = true) {
  for (let x = x0; x < x1; x++) { p.set(x, y, lit ? '#a8784a' : '#7a5430', 0); p.set(x, y + 1, '#5a3a20', 0); p.set(x, y + 2, '#2a170c', 0); }
}
function cellarBackground(p) {
  // pierre de la cave, chaude près de la bougie (haut gauche), sombre à droite
  gradient(p, ['#120b08', '#1e130c', '#2c1c12', '#3e2918', '#56391f', '#6e4b2a'], (x, y) => 4.6 - Math.hypot(x - 14, y - 12) / 15);
  // appareil de pierre : assises de 5 pixels, joints décalés
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const row = Math.floor(y / 5), joint = y % 5 === 4 || (x + (row % 2) * 5) % 10 === 0;
    if (joint) p.set(x, y, mix(p.get(x, y), '#0a0604', 0.45), 0);
    else if (y % 5 === 0) p.set(x, y, mix(p.get(x, y), '#c8a070', 0.1), 0);
  }
  // voûte : arc sombre en haut
  for (let x = 0; x < W; x++) { const yy = Math.round(4 - 4 * (1 - ((x - 40) / 40) ** 2)); for (let y = 0; y <= yy + 1; y++) p.set(x, y, y === yy + 1 ? '#3a2616' : '#0c0705', 0); }
  // étagères et navires en bouteille
  shelf(p, 0, 24, 23); shelf(p, 0, 24, 42);
  shelf(p, 56, 80, 23, false); shelf(p, 56, 80, 42, false);
  shipBottle(p, 2, 15, 1, '#8a2a22');
  shipBottle(p, 4, 34, 1, '#1e3a5a', 14);
  shipBottle(p, 61, 15, -1, '#2a2a2e', 14);
  // bougie sur l'étagère du haut, à gauche : flamme, halo tramé
  for (let y = 18; y < 23; y++) { p.set(21, y, '#f4ead2', 0); p.set(22, y, '#d8c8a8', 0); }
  p.set(21, 17, '#3a2a1a', 0); p.set(21, 15, '#fff6c8', 0); p.set(21, 16, '#ffd27a', 0); p.set(22, 16, '#f2a65a', 0); p.set(21, 14, '#ffe9a0', 0);
  for (let y = 4; y < 34; y++) for (let x = 6; x < 36; x++) {
    const d = Math.hypot(x - 21.5, (y - 15.5) * 1.1);
    if (d > 2 && d < 13 && bay(x, y) < 0.22 - d / 70) p.set(x, y, mix(p.get(x, y), '#ffd896', 0.35), 0);
  }
  // la serviette du courtier, posée debout sur l'étagère du bas à droite
  briefcase(p, 60, 33, 15, 9, { shade: 1.6 });
}
export function drawAugustin(st = {}) {
  const p = new Pix();
  const dy = st.dy || 0;
  cellarBackground(p);
  // costume gris foncé, épaules un peu tombantes
  const half = [[33, 54], [25, 56.5], [15, 59.5], [8, 63], [4, 69], [1.5, 75], [0, 80]];
  torso(p, half, SUIT, 5, { top: 57 });
  // chemise blanche
  const shirt = maskOf(inPoly([[33.5, 53], [46.5, 53], [44.5, 66], [40, 75], [35.5, 66]]));
  fill(p, shirt, SHIRT, (px) => 2.6 - (px - CX) / 6, 6);
  // revers
  const lapelL = maskOf(inPoly([[33, 54], [28.5, 59], [31.5, 61.5], [29.5, 63], [39.5, 77], [35.5, 66], [34.5, 55]]));
  const lapelR = maskOf(inPoly([[47, 54], [51.5, 59], [48.5, 61.5], [50.5, 63], [40.5, 77], [44.5, 66], [45.5, 55]]));
  fill(p, lapelL, SUIT, 3.1, 5); fill(p, lapelR, SUIT, 1.8, 5);
  outline(p, lapelL, SUIT, { allDark: true }); outline(p, lapelR, SUIT, { allDark: true });
  const o = { skin: AUG.skin, top: 18, cheekY: 30, jawY: 43, chinY: 52, hwF: 11, hwC: 12.7, hwJ: 12, hwChin: 5.6, eyeY: 31, mouthY: 45, dy,
    iris: AUG.iris, brow: '#f4f1ea', browS: '#c4bcae', lash: '#4a3228', lip: '#b26a5a', lipL: '#cc8a78', neck: { hw: 6.5, y1: 56 }, noNeck: true, underEye: true, browGap: 1 };
  drawNeck(p, o);
  // col cassé blanc
  stamp(p, 33, 51, ['WWs........sWW', 'WWWWs....sWWWs', '.WWWWs..sWWWs.', '..WWWs..sWWs..'], { W: '#ffffff', s: '#b9c0ca' });
  // nœud papillon sombre (bordeaux presque noir), nœud central, ailes ombrées à droite
  const bow = ['DdD....DdD', 'DDdDKKDddD', 'DDDdKKdddd', 'DDdDKKDddD', 'DdD....DdD'];
  stamp(p, 35, 53 + dy, bow, { D: '#4a1a26', d: '#2e0e16', K: '#1c070c' });
  p.set(35, 53 + dy, '#6a2a38'); p.set(35, 54 + dy, '#6a2a38');
  drawHead(p, o);
  // cheveux blonds-blancs coiffés en arrière : sous le bord du melon, ils partent des tempes vers l'arrière et gonflent
  // un peu au-dessus des oreilles ; mèches en biais (vers le haut et l'extérieur), côté gauche éclairé
  const hwA = (y) => Math.max(0, 11 + (y - 19) * 0.12);           // bord du visage, à peu près, sous le melon
  const hairM = maskOf((px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    const out = 15 - Math.max(0, y - 21.5) * 0.48;                  // l'aile s'affine vers la patte, devant l'oreille
    const wing = y > 19.5 && y < 30.5 && ax < out && ax > hwA(y) - 1.4 - (y < 23 ? 1.2 : 0);
    const line = ax > 6.5 && ax <= 10.6 && y > 20.5 && y < 22.4 - (10.6 - ax) * 0.35; // naissance des cheveux sous le bord
    return wing || line;
  });
  // mèches peignées vers l'arrière : traits en biais, du bas de la tempe vers le haut et l'extérieur
  const strand = (ax, y) => { for (const c of [23.4, 26.4, 29.4]) { const d = y - (c - (ax - 10.6) * 1.45); if (d > -0.55 && d < 0.55) return -1; if (d > 0.55 && d < 1.5) return 1; } return 0; };
  fill(p, hairM, AUG.hair, (px, py) => {
    const y = py - dy, ax = Math.abs(px - CX), k = strand(ax, y);
    let v = px < CX ? 2.9 : 1.6;
    if (k < 0) v -= 1.3; else if (k > 0 && px < CX) v += 0.8;
    return v;
  }, 4, 6);
  outline(p, hairM, AUG.hair, { skip: (x, y, e) => e.u || (e.r && x < 40) || (e.l && x >= 40), dark: AUG.hair[0], soft: AUG.hair[1] });
  eyes(p, o, st.blink || 'open');
  brows(p, o, st.brow || 'soft', st.lift || 0);
  // sourcils broussailleux : poils qui débordent vers l'extérieur
  { const ey = o.eyeY + dy; p.set(28, ey - 5, '#f4f1ea'); p.set(27, ey - 4, '#dcd6ca'); p.set(51, ey - 5, '#c4bcae'); p.set(52, ey - 4, '#a39a8c'); p.set(31, ey - 7, '#f4f1ea'); p.set(48, ey - 7, '#c4bcae'); }
  nose(p, o, 'mid');
  // nez et pommettes rosés (l'amateur de grands crus)
  { const ey = o.eyeY + dy; for (const [x, y] of [[38, ey + 6], [41, ey + 6], [39, ey + 7], [40, ey + 7]]) p.set(x, y, mix(p.get(x, y), '#d0606a', 0.35));
    for (const [x, y] of [[31, ey + 6], [32, ey + 6], [33, ey + 7], [31, ey + 7], [47, ey + 6], [48, ey + 6], [46, ey + 7], [48, ey + 7]]) p.set(x, y, mix(p.get(x, y), '#d0606a', 0.3)); }
  lines(p, o, { crow: true, k: 0.6 });
  mouth(p, o, st.mouth || 'rest');
  // moustache de morse : large, tombante, couvre la lèvre du haut
  const mh = [[40.6, 38.2], [36.5, 38.4], [33.2, 39.6], [30.8, 42], [29.8, 45.4], [30.4, 48.8], [31.8, 49], [33.6, 46.6], [36.4, 45.4], [40.6, 45.8]];
  const mous = maskOf((px, py) => inPoly(mh.map(([x, y]) => [x, y + dy]))(px, py) || inPoly(mh.map(([x, y]) => [2 * CX - x, y + dy]))(px, py));
  fill(p, mous, AUG.white, (px, py, x) => {
    const nx = (px - CX) / 9, ny = (py - dy - 41.5) / 4;
    let v = 2.7 + (lit(nx * 0.9, ny) - 0.35) * 2.2;
    if ((x * 3 + Math.round(py)) % 5 === 0) v -= 0.55;     // mèches
    return v;
  }, 11, 3);
  outline(p, mous, AUG.white, { skip: (x, y, e) => e.u && Math.abs(x + 0.5 - CX) < 3 });
  for (const x of [39, 40]) p.set(x, 38 + dy, AUG.white[1]); // partage sous le nez
  // menton : petite ombre et fossette, bajoues discrètes
  p.set(39, 50 + dy, AUG.skin[1]); p.set(40, 50 + dy, AUG.skin[1]);
  for (const x of [32, 33]) p.set(x, 48 + dy, mix(AUG.skin[2], AUG.skin[1], 0.6));
  for (const x of [46, 47]) p.set(x, 48 + dy, AUG.skin[1]);
  // lunettes à monture carrée, épaisse et sombre (écaille noire) : barre du haut plus épaisse, reflet en haut à gauche
  const ey = o.eyeY + dy, G = ['#0c0b0e', '#1a181d', '#2c2a31', '#4a4752'];
  for (const x0 of [28, 42]) {
    for (let y = ey - 1; y <= ey + 3; y++) for (let x = x0 + 1; x < x0 + 9; x++) p.set(x, y, mix(p.get(x, y), '#dfeaf0', 0.1)); // verre
    for (let x = x0; x < x0 + 10; x++) { p.set(x, ey - 3, x0 < 40 && x < x0 + 5 ? G[3] : G[1]); p.set(x, ey - 2, G[0]); p.set(x, ey + 4, G[1]); }
    for (let y = ey - 3; y <= ey + 4; y++) { p.set(x0, y, x0 < 40 ? G[2] : G[0]); p.set(x0 + 9, y, G[0]); }
    p.set(x0, ey - 3, G[0]); p.set(x0 + 9, ey - 3, G[0]); p.set(x0, ey + 4, G[0]); p.set(x0 + 9, ey + 4, G[0]);
  }
  for (let x = 38; x < 42; x++) { p.set(x, ey - 2, G[0]); p.set(x, ey - 1, x < 40 ? G[2] : G[1]); } // pont
  for (let x = 26; x < 28; x++) p.set(x, ey - 2, G[1]);                                               // branches
  for (let x = 52; x < 54; x++) p.set(x, ey - 2, G[0]);
  p.set(30, ey - 1, '#ffffff'); p.set(31, ey - 1, '#e6f0f4'); p.set(30, ey, '#e6f0f4'); p.set(44, ey - 1, '#d6e2ea'); // reflets
  // chapeau melon : calotte ronde, ruban, bord étroit relevé sur les côtés
  const crown = maskOf((px, py) => { const y = py - dy; return ((px - CX) / 12.4) ** 2 + ((y - 17) / 13) ** 2 <= 1 && y < 19.5; });
  fill(p, crown, HAT, (px, py) => 1.9 + (lit((px - CX) / 12.4, (py - dy - 12) / 10) - 0.35) * 2.8, 8, 3);
  for (const [x, y] of crown) if (y - dy >= 16) p.set(x, y, x < 40 ? '#1f1f25' : '#141418');
  outline(p, crown, HAT, { soft: HAT[1] });
  p.set(29, 15 + dy, HAT[4]); p.set(30, 13 + dy, HAT[4]); p.set(31, 11 + dy, HAT[4]); p.set(33, 9 + dy, HAT[4]); p.set(34, 8 + dy, HAT[3]);
  const bc = (ax) => 20.4 - (ax / 16.5) ** 2 * 3.2;
  const brim = maskOf((px, py) => { const y = py - dy, ax = Math.abs(px - CX); return ax < 16.8 && y >= bc(ax) - 1.5 && y < bc(ax) + 1.3; });
  fill(p, brim, HAT, (px, py) => (py - dy < bc(Math.abs(px - CX)) - 0.4 ? 2.8 : 1.3) - (px - CX) / 20, 8, 4);
  outline(p, brim, HAT, { allDark: true });
  // la clochette, tenue sans la sonner : manche dans le poing, la cloche pend devant le revers
  const sleeve = maskOf(inPoly([[9, 64], [15, 67], [13, 80], [0, 80], [0, 72]]));
  fill(p, sleeve, SUIT, (px, py) => 3 - (px - 4) / 12 - (py > 74 ? 0.4 : 0), 5);
  outline(p, sleeve, SUIT, { allDark: true });
  for (const [x, y] of maskOf(inPoly([[9.5, 62], [14.5, 64.5], [13, 67.5], [8, 65.2]]))) p.set(x, y, x < 11 ? '#ffffff' : '#c9cfd6'); // manchette
  bell(p, 17, 66, 0, { handle: 3 });
  fist(p, 12, 60, AUG.skin);
  return p;
}
