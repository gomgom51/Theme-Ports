// Portraits des dirigeants rivaux nommés (les compagnies de l'ordinateur) : même atelier que les conseillers (80 × 80, de face,
// symétrique, lumière en haut à gauche, fond qui dit quelque chose de la personne). Les dirigeants sont plus jeunes que les
// conseillers. Images fixes : leaderPortrait(id) les peint encadrées (cadre des conseillers, advisorcast.js framed), pour
// le choix des concurrents d'une nouvelle partie (ui/screens.js) et leur carte (ui/rivals.js).
import { W, H, CX, Pix, mix, maskOf, inPoly, inEll, sym, fill, outline, lit, stamp, stampC, stampPair, line, hash, bay } from './advisorkit.js';
import { drawHead, drawNeck, eyes, brows, nose, mouth, faceHW } from './advisorface.js';
import { gradient, torso, framed } from './advisorcast.js';
import { h } from './dom.js';
import { crispSide } from './scale.js';
import { LEADER_ROSTER, planA } from '../data/leaders.js';
import { VICTORY_INFO } from '../sim/victory.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const GOLD = ['#5a4212', '#9a7a34', '#d8a83a', '#f0cc66', '#fff0b8'];

// =====================================================================================================
// LUCÍA FERRER, « la Madrina » (Colibrí Transportes, Puerto La Cruz) : la trentaine, belle, longs cheveux bruns ondulés,
// mèches caramel, yeux sombres au fard charbonneux, sourcils froncés et sourire aux dents : l'assurance et la menace de la
// future reine de la flotte fantôme ; haut noir à manches courtes bordé de dentelle, décolleté, créoles d'or, pendentif colibri. Fond : terrasse d'un bar du port au crépuscule, guirlande d'ampoules, palmiers, un vieux caboteur rouillé au mouillage.
// =====================================================================================================
const LUC = {
  skin: ['#6a3a28', '#a4664a', '#cc9068', '#e0aa82', '#f2c8a2'],
  hair: ['#140a06', '#301c10', '#523220', '#845632', '#b8885a'],   // brun, mèches caramel
  iris: '#3a2012',
  top: ['#050506', '#0e0e12', '#1a1a20', '#2a2a32', '#40404a'],
  lace: ['#9a9284', '#c8beac', '#ece4d4'],
};
function lucBackground(p) {
  // ciel du soir : violet en haut, rose, orange, or sur l'horizon ; le soleil se couche à gauche
  gradient(p, ['#2c1e48', '#55285e', '#8c3460', '#c8504a', '#ec8a46', '#f8c068'], (x, y) => y / 8.6 + Math.max(0, 1.4 - Math.hypot(x - 11, y - 44) / 12));
  for (const [x, y] of maskOf(inEll(12, 44, 4.6, 4.6))) if (y < 44) p.set(x, y, Math.hypot(x + 0.5 - 12, y + 0.5 - 44) > 3.6 ? '#ffd890' : '#fff4d0', 0);
  // mer, et le reflet du soleil
  for (let y = 44; y < 60; y++) for (let x = 0; x < W; x++) {
    let c = y < 47 ? '#5a2c48' : y < 51 ? '#432238' : '#30192c';
    if (Math.abs(x - 12) < 3.4 - (y - 44) * 0.08 && bay(x, y) < 0.6 - (y - 44) / 30) c = y < 48 ? '#ffd890' : '#f0a060';
    else if ((x * 5 + y * 7) % 19 === 0) c = '#7a3a50';
    p.set(x, y, c, 0);
  }
  // vieux caboteur rouillé au mouillage, à contre-jour : coque, château à l'arrière, mâts de charge, deux hublots allumés
  const R = ['#24100c', '#3e1810', '#62281a', '#8a3c1e', '#b45a2a'];
  const hull = maskOf(inPoly([[58, 43], [61, 45.5], [80, 45.5], [80, 51], [62, 51], [59.5, 47]]));
  fill(p, hull, R, (px, py) => 3.2 - (px - 58) / 9 - (py - 45) / 4 + (hash(px | 0, 2) < 0.25 ? -0.8 : 0), 0, 3);
  outline(p, hull, R, { allDark: true });
  for (const x of [65, 70, 76]) for (let y = 46; y < 50; y++) if (hash(x, y, 7) < 0.7) p.set(x, y, '#c8723a', 0);  // coulures de rouille
  for (let x = 62; x < W; x++) p.set(x, 49, '#2a1410', 0);
  // château à l'arrière (blanc sale, au soleil couchant), hublots allumés, cheminée
  for (let y = 38; y < 46; y++) for (let x = 71; x < W; x++) p.set(x, y, y === 38 ? '#e8b080' : x === 71 ? '#f0c090' : y === 41 && x % 3 === 0 ? '#ffe08a' : '#b07a5a', 0);
  for (let y = 33; y < 38; y++) { p.set(74, y, y === 33 ? '#1a0c08' : '#c83a22', 0); p.set(75, y, y === 33 ? '#1a0c08' : '#8a2414', 0); }
  // mâts de charge et leurs bômes
  for (const [x, top] of [[63, 34], [67, 36]]) for (let y = top; y < 46; y++) p.set(x, y, '#1a0c08', 0);
  line(p, 63, 36, 60, 43, '#1a0c08'); line(p, 67, 38, 70, 44, '#1a0c08');
  // palmier à gauche (tronc qui monte en courbe, palmes en éventail) et palmes qui tombent en haut à droite
  for (let y = 13; y < 56; y++) { const x = Math.round(4 + Math.sin((56 - y) / 26) * 2.4);
    p.set(x - 1, y, '#20122a', 0); p.set(x, y, y % 3 === 0 ? '#140a1a' : '#2c1a34', 0); p.set(x + 1, y, '#140a1a', 0); }
  // palme : nervure qui retombe, folioles qui pendent dessous, plus courtes vers la pointe
  const frond = (x0, y0, dx, rise, len) => { for (let i = 0; i <= len; i++) { const t = i / len;
    const x = Math.round(x0 + dx * i), y = Math.round(y0 - rise * t * (1 - t) * 4 + t * t * 7);
    p.set(x, y, '#140a18', 0); const hang = Math.round((1 - t) * 3.2 + 0.6); for (let k = 1; k <= hang; k++) if ((i + k) % 2 === 0 || k === 1) p.set(x, y + k, k === hang ? '#2a1830' : '#1a0e20', 0); } };
  for (const [dx, rise, len] of [[-1, 2.5, 6], [1, 3.5, 13], [0.8, 1, 12], [1, -1, 9], [-0.6, 3, 7]]) frond(5, 13, dx, rise, len);
  for (const [dx, rise, len] of [[-1, 1.5, 15], [-1, -1.5, 12], [-0.7, 0.5, 10]]) frond(81, 1, dx, rise, len);
  // guirlande d'ampoules de la terrasse
  for (let x = 0; x < W; x++) { const y = Math.round(5 + Math.sin((x / W) * Math.PI) * 8); p.set(x, y, '#20141e', 0); }
  for (let x = 4; x < W; x += 9) { const y = Math.round(5 + Math.sin(((x + 0.5) / W) * Math.PI) * 8) + 1;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 2], [-1, 1], [1, 1]]) p.set(x + dx, y + dy, mix(p.get(x + dx, y + dy), '#ffd27a', 0.45), 0);
    p.set(x, y, '#fff0b0', 0); p.set(x, y + 1, '#ffd27a', 0); }
  // rambarde de bois de la terrasse
  for (let x = 0; x < W; x++) { p.set(x, 56, '#7a4a2c', 0); p.set(x, 57, '#4a2a18', 0); }
  for (let y = 58; y < H; y++) for (let x = 0; x < W; x++) p.set(x, y, (x % 10 < 2) ? '#3a2014' : y % 5 === 0 ? '#2a1610' : '#22120c', 0);
}
const LUC_GRIN = ['K........K', '.KUU..UUK.', '.KTTTTTTK.', '..KLlLLK..', '...LLLL...', '....ss....'];
function drawLucia(st = {}) {
  const p = new Pix();
  const dy = st.dy || 0, h = LUC.hair, sk = LUC.skin;
  lucBackground(p);
  // cheveux, derrière : grand volume ondulé qui tombe dans le dos
  const crown = (px, y) => ((px - CX) / 17) ** 2 + ((y - 25) / 18.4) ** 2 <= 1;
  const wave = (px, y) => Math.sin(y * 0.5 + (px < CX ? 0 : 1.7) - Math.abs(px - CX) * 0.42);
  const bulge = (px, y) => Math.sin(y * 0.42 + (px < CX ? 0.6 : 2.2)) * 1.2;                      // bord ondulé
  const back = maskOf((px, py) => { const y = py - dy, ax = Math.abs(px - CX); return crown(px, y) || (y > 25 && y < 68 && ax < 17 + Math.max(0, y - 40) * 0.16 + (y > 30 ? bulge(px, y) : 0)); });
  fill(p, back, h, (px, py) => { const y = py - dy; return 1.3 + (lit((px - CX) / 18, (y - 22) / 24) - 0.4) * 2 + wave(px, y) * 0.7; }, 4, 3);
  outline(p, back, h, { allDark: true });
  // haut noir à manches courtes bordé de dentelle crème, décolleté plongeant ; bras nus sous la dentelle des manches
  const skinM = maskOf(inPoly(sym([[35.5, 55], [30, 57], [24.5, 58.6], [20.8, 60.6], [19.4, 64], [18.8, 70], [18.6, 80]])));
  fill(p, skinM, sk, (px, py) => { const ax = Math.abs(px - CX), left = px < CX; let v = left ? 2.1 : 1.2; if (left && ax > 16.5 && ax < 19.5 && py < 70) v = 3; if (!left && ax > 17) v = 0.8; return v; }, 2, 8);
  outline(p, skinM, sk, { allDark: true });
  const SLEEVE = 66.5;
  const neckline = (px) => { const ax = Math.abs(px - CX); return ax <= 8.8 ? 70.5 - ax * 1.2 - Math.max(0, 3 - Math.abs(ax - 4.6)) * 0.55 : 59.4 - (ax - 8.8) * 0.32; };
  const inSkin = new Set(skinM.map(([x, y]) => y * 100 + x));
  const top = maskOf((px, py, x, y) => inSkin.has(y * 100 + x) && py > neckline(px) && !(Math.abs(px - CX) > 15.2 && py > SLEEVE + 0.5));
  fill(p, top, LUC.top, (px, py) => 2.4 - (px - CX) / 9 - (Math.abs(px - CX) > 15.2 ? 0.3 : 0), 6, 4);
  outline(p, top, LUC.top, { allDark: true, skip: (x, y, e) => e.u || (e.d && Math.abs(x + 0.5 - CX) > 15) });
  // dentelle : un ruban le long du décolleté et au bord des manches, ajouré
  const lace = (x, y) => p.set(x, y, LUC.lace[(x * 3 + y * 2) % 5 === 0 ? 0 : x < CX ? 2 : 1]);
  for (const [x, y] of top) { const d = (y + 0.5) - neckline(x + 0.5), ax = Math.abs(x + 0.5 - CX);
    if ((ax <= 15.2 && d < 2.2) || (ax > 15.2 && y + 0.5 > SLEEVE - 2)) { if ((x + y) % 4 !== 0 || d < 1) lace(x, y); } }
  // le creux du décolleté, la poitrine éclairée à gauche
  for (let y = 64; y < 71; y++) { p.set(40, y, y > 65 ? sk[0] : sk[1]); if (y > 65) p.set(39, y, sk[1]); }
  for (const [x, y, c] of [[38, 65, sk[1]], [41, 65, sk[0]], [34, 63, sk[3]], [35, 63, sk[3]], [36, 63, sk[3]], [33, 64, sk[3]], [34, 64, sk[4]], [37, 64, sk[2]],
    [44, 63, sk[2]], [45, 64, mix(sk[2], sk[1], 0.3)], [43, 64, sk[2]]]) p.set(x, y, c);
  for (let y = SLEEVE + 1; y < 80; y++) { p.set(Math.floor(CX - 15.2 - (y - 63) * 0.03), y, sk[0]); p.set(Math.ceil(CX + 15.2 + (y - 63) * 0.03) - 1, y, sk[0]); }
  const o = { skin: sk, top: 18, cheekY: 30, jawY: 43, chinY: 51.5, hwF: 10.8, hwC: 11.8, hwJ: 9.8, hwChin: 3.9, eyeY: 31, mouthY: 42, dy,
    iris: LUC.iris, brow: '#140a07', browS: '#4a2a1c', lash: '#0a0504', fem: true, neck: { hw: 4.5, y1: 58.5 }, noNeck: true,
    glint: '#fff6ea', white: '#f6eee4', browGap: 1 };
  drawNeck(p, o);
  // clavicules, chaîne fine et colibri d'or
  for (const [x, y] of [[33, 57], [34, 57], [35, 58], [45, 58], [46, 57], [47, 57]]) p.set(x, y, x < 40 ? sk[3] : sk[1]);
  for (let i = 0; i <= 8; i++) { const x = Math.round(35 + i * 1.25), y = Math.round(56.5 + Math.sin((i / 8) * Math.PI) * 4.6); p.set(x, y, i < 5 ? GOLD[3] : GOLD[2]); }
  stamp(p, 38, 61, ['..h.', 'gGGh', '.GG.', '..g.'], { h: GOLD[4], G: GOLD[2], g: GOLD[1] });
  drawHead(p, o);
  // cheveux, devant : raie un peu à gauche, deux grands rideaux ondulés qui encadrent le visage et tombent sur le manteau
  const PART = 37;
  const edgeY = (px) => px <= PART ? 15 + (PART - px) * 0.78 : 15 + (px - PART) * 0.62;
  const front = maskOf((px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    const tip = 72 + Math.round(Math.sin(px * 0.9) * 1.6);
    const side = y > 19 && y < tip && ax > (y < 44 ? (px < CX ? 10.4 : 10.8) : 9.6 + bulge(px, y) * 0.5) && ax < 17 + Math.max(0, y - 40) * 0.16 + (y > 30 ? bulge(px, y) : 0) - (y > 62 ? (y - 62) * 0.5 : 0);
    return side || (crown(px, y) && y < edgeY(px));
  });
  fill(p, front, h, (px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    let v = 1.7 + (lit((px - CX) / 17, (y - 20) / 26) - 0.4) * 2.2 + (y > 24 ? wave(px, y) * 1.4 : 0) + (y > 40 ? 0.3 : 0);
    const r = Math.hypot(px - 40, (y - 27) * 1.05), a = Math.atan2(y - 27, px - 40);
    if (r > 13 && r < 15.4 && a < -1.5 && a > -2.6) v += 1;                        // reflet du dessus, côté lumière
    if (px > CX + 2 && y > 20) v -= 0.4;
    if (ax > 9.6 && y > 54) v -= 0.2;
    return v;
  }, 4, 3);
  outline(p, front, h, { skip: (x, y, e) => e.d && Math.abs(x + 0.5 - CX) < 9 });
  for (let y = 10; y < 16; y++) p.set(PART, y + dy, h[0]);
  // yeux de biche, fard et trait d'eye-liner, sourcils froncés, sourire aux dents, grain de beauté
  const ey = o.eyeY + dy;
  eyes(p, o, st.blink || 'open');
  if (!st.blink || st.blink === 'open') for (let i = 0; i < 6; i++) {                                                  // fard charbonneux
    p.set(30 + i, ey - 1, mix(sk[1], '#2a1a20', 0.45)); p.set(49 - i, ey - 1, mix(sk[1], '#2a1a20', 0.55));
    if (i < 3) { p.set(29 + i, ey + 2, mix(sk[1], '#2a1a20', 0.35)); p.set(50 - i, ey + 2, mix(sk[1], '#2a1a20', 0.45)); } }
  if ((st.blink || 'open') !== 'closed') { p.set(28, ey - 2, '#0a0504'); p.set(51, ey - 2, '#0a0504'); }
  stampPair(p, 29, ey - 6, ['BBBBb...', 'bBBBBBBb', '.....bBB'], { B: o.brow, b: o.browS });                // sourcils froncés
  nose(p, o, 'small');
  stampC(p, o.mouthY + dy, LUC_GRIN, { K: '#7a3436', U: '#a85a5a', L: '#c27470', l: '#dc9a92', T: '#f8f2ea', s: mix(sk[2], sk[1], 0.7) });
  p.set(30, 36 + dy, sk[4]); p.set(31, 36 + dy, sk[3]); p.set(31, 37 + dy, mix(sk[3], '#e07a70', 0.3)); p.set(32, 37 + dy, mix(sk[3], '#e07a70', 0.25)); p.set(47, 37 + dy, mix(sk[2], '#c06a60', 0.3)); p.set(48, 37 + dy, mix(sk[2], '#c06a60', 0.2));
  for (let i = 2; i < 6; i++) p.set(49 - i, 36 + dy, mix(sk[2], sk[1], 0.45));                                   // pommette, côté ombre
  p.set(46, 41 + dy, '#5a2a1c');
  // créoles d'or
  for (const [cx, dk] of [[27.6, 0], [52.4, 1]]) for (let y = 39; y < 47; y++) for (let x = 24; x < 56; x++) {
    const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - (43 + dy)) * 0.9);
    if (Math.abs(x + 0.5 - cx) < 4 && d > 1.4 && d < 2.4) p.set(x, y, x + 0.5 < cx === !dk ? GOLD[3] : GOLD[1 + dk]);
  }
  return p;
}

// =====================================================================================================
// AKINYI ODHIAMBO, « la Gardienne » (Kijani Shipping, Mombasa) : la quarantaine passée, ancienne garde-chef d'un parc
// national ; visage fin, pommettes hautes, cheveux tirés en chignon noué d'un tissu imprimé, pendants d'oreilles en perles,
// sourire fermé sûr d'elle. Chemise de ranger kaki (épaulettes, poches à rabat), sangle de jumelles en travers. Fond : le vieux port de Mombasa le matin, le fort de
// pierre corail à gauche, un boutre à voile latine à droite, la vieille ville au loin.
// =====================================================================================================
const AKI = {
  skin: ['#22120c', '#3e2318', '#5e3824', '#7a4e34', '#986a4a'],
  hair: ['#050303', '#0e0907', '#1a120e', '#2a201a', '#7a726a'],
  iris: '#2a160c',
  shirt: ['#463c22', '#6a5c34', '#90804a', '#b2a268', '#d2c48c'],
  strap: ['#24130a', '#40240f', '#62381a', '#82502a', '#a46e40'],
};
function akiBackground(p) {
  // ciel du matin, plus clair en haut à gauche (soleil) et sur l'horizon
  gradient(p, ['#2a66ac', '#3a7ebe', '#5898d0', '#84b6e0', '#b4d4ee', '#e4f0f8'], (x, y) => y / 14 + Math.max(0, 2.6 - Math.hypot(x - 5, y - 4) / 8));
  for (const [x, y] of maskOf(inEll(4, 4, 3.2, 3.2))) p.set(x, y, '#ffffff', 0);
  for (const [x, y] of [[30, 9], [29, 8], [31, 8], [15, 15], [14, 14], [16, 14]]) p.set(x, y, '#20344a', 0);    // mouettes
  // la vieille ville au loin, à droite : maisons blanches et ocre à toits plats
  const houses = [[50, 41, 6, '#ece4d4'], [56, 39, 5, '#e0c8a0'], [61, 42, 4, '#f2ece0'], [65, 38, 6, '#d8b486'], [71, 40, 5, '#ece4d4'], [76, 41, 4, '#e0c8a0']];
  for (const [x0, top, w, c] of houses) for (let y = top; y < 47; y++) for (let x = x0; x < Math.min(W, x0 + w); x++)
    p.set(x, y, x === x0 + w - 1 ? mix(c, '#5a6a80', 0.35) : y === top ? mix(c, '#ffffff', 0.4) : (y - top) % 3 === 2 && (x - x0) % 2 === 1 ? '#5a4a40' : c, 0);
  // fort de pierre corail à gauche : merlons, assises, ombre à droite, rocher au pied
  const S = ['#5a3a20', '#7e5430', '#a6743e', '#c4945a', '#dcb680'];
  const fort = maskOf((px, py) => px < 22 + (py - 30) * 0.08 && py > 27 && py < 49 && !(py < 30 && Math.floor(px) % 4 > 1));
  fill(p, fort, S, (px, py) => 3 - px / 16 + (Math.floor(py) % 5 === 4 ? -0.8 : 0) + (hash(px | 0, py | 0, 4) < 0.2 ? -0.5 : 0), 0, 3);
  for (let y = 30; y < 49; y++) p.set(Math.floor(21 + (y - 30) * 0.08), y, S[1], 0);
  for (const [x, y] of [[6, 35], [6, 36], [14, 35], [14, 36]]) p.set(x, y, '#2a1a10', 0);                   // meurtrières
  for (let y = 47; y < 52; y++) for (let x = 0; x < 26 - (51 - y) * 0.6; x++) p.set(x, y, (x + y) % 3 ? '#6a5a4a' : '#8a7a66', 0);
  // mer turquoise
  for (let y = 47; y < H; y++) for (let x = 0; x < W; x++) { if (y < 52 && x < 26 - (51 - y) * 0.6) continue;
    p.set(x, y, y < 57 && (x * 7 + y * 3) % 23 === 0 ? '#d4f4f0' : y < 50 ? '#4cbcbc' : y < 55 ? '#2c9aa4' : '#1c7a8a', 0); }
  // boutre : coque de teck, étrave pointue à gauche, poupe haute à droite ; mât, longue vergue, grande voile latine
  const Wd = ['#3a1e0c', '#5a3216', '#7a4a22', '#9a6432', '#b88048'];
  const hull = maskOf(inPoly([[54, 47.5], [58, 50], [75, 50], [79, 45], [80, 45], [80, 54], [60, 54]]));
  fill(p, hull, Wd, (px, py) => 2.6 - (py - 48) / 3, 0, 3);
  outline(p, hull, Wd, { allDark: true });
  for (let x = 57; x < W; x++) p.set(x, 51, x % 2 ? '#e8e0cc' : '#c8bea8', 0);                                // liseré clair
  for (let y = 22; y < 50; y++) p.set(66, y, Wd[1], 0);
  const sail = maskOf(inPoly([[56.5, 41], [80.5, 11], [80.5, 22], [76, 47.5]]));
  fill(p, sail, ['#8a7a5e', '#b4a282', '#d8c8a4', '#ece0c2', '#fbf4e2'], (px, py) => 3.1 - (px - 56) / 14 - (py - 15) / 60 + (Math.floor(px + py * 0.6) % 7 === 0 ? -0.6 : 0), 0, 3);
  outline(p, sail, ['#6a5a40', '#8a7a5e'], { allDark: true });
  line(p, 55, 42, 80, 10, Wd[0]);
}
// Bouche d'Amani (identifiant akinyi) : lèvres pleines, sourire fermé sûr d'elle.
const AKI_SMILE = ['K........K', '.KUUUUUUK.', '..KKKKKK..', '..LLlLLL..', '...LLLL...', '....ss....'];
function drawAmani(st = {}) {
  const p = new Pix();
  const dy = st.dy || 0, sk = AKI.skin, C = AKI.shirt;
  akiBackground(p);
  // épaules plus étroites et tombantes, chemise de ranger kaki
  torso(p, [[35, 55], [28, 57], [20.5, 59.4], [15, 62], [11.5, 67], [9.5, 73], [9, 80]], C, 5, { top: 57 });
  for (const s of [-1, 1]) {
    const ep = maskOf(inPoly([[40 + s * 13, 58.2], [40 + s * 20.5, 59.8], [40 + s * 21, 61.6], [40 + s * 13, 60.2]]));
    fill(p, ep, C, s < 0 ? 3.3 : 1.7, 5); outline(p, ep, C, { allDark: true });
    p.set(Math.round(40 + s * 14.5) - (s > 0 ? 1 : 0), 59, s < 0 ? '#3a301a' : '#2a2212');
    const pk = maskOf((px, py) => Math.abs(px - (40 + s * 11.5)) < 4.6 && py > 67 && py < 77);
    fill(p, pk, C, s < 0 ? 2.6 : 1.4, 5); outline(p, pk, C, { allDark: true });
    const fl = maskOf((px, py) => Math.abs(px - (40 + s * 11.5)) < 5 && py > 66 && py < 69.5 + (1 - Math.abs(px - (40 + s * 11.5)) / 5) * 1.5);
    fill(p, fl, C, s < 0 ? 3.2 : 1.8, 5); outline(p, fl, C, { allDark: true });
    p.set(Math.round(40 + s * 11.5) - (s > 0 ? 1 : 0), 69, '#2a2212');
  }
  for (let y = 63; y < H; y++) { p.set(40, y, C[1]); if (y % 6 === 2) { p.set(39, y, '#3a301a'); } }
  // visage ovale et fin, pommettes hautes, menton net, long cou
  const o = { skin: sk, top: 17, cheekY: 30, jawY: 43, chinY: 51, hwF: 10.6, hwC: 11.7, hwJ: 9.6, hwChin: 3.8, eyeY: 31, mouthY: 43, dy,
    iris: AKI.iris, brow: '#0a0504', browS: '#2a1810', lash: '#030202', lip: '#7a3a34', lipL: '#a85a4e', lipU: '#5a2a26', mouthLine: '#1e0c08', fem: true,
    neck: { hw: 4.3, y1: 59 }, noNeck: true, glint: '#fff6ea', white: '#ece2d6', whiteS: '#c8bcae', browGap: 1 };
  drawNeck(p, o);
  const vee = maskOf(inPoly([[35, 56], [39, 64.5], [41, 64.5], [45, 56]]));
  fill(p, vee, sk, (px) => 1.9 - (px - CX) / 7, 2, 4);
  const colL = maskOf(inPoly([[35.5, 54.5], [30.5, 56.5], [32, 61], [38.6, 65.5]]));
  const colR = maskOf(inPoly([[44.5, 54.5], [49.5, 56.5], [48, 61], [41.4, 65.5]]));
  fill(p, colL, C, 3.2, 5); fill(p, colR, C, 2, 5);
  outline(p, colL, C, { allDark: true }); outline(p, colR, C, { allDark: true });
  // sangle de cuir des jumelles, en travers (épaule gauche → hanche droite)
  const strap = maskOf((px, py) => { const d = (py - 57.6) - (px - 22) * 0.78; return Math.abs(d) < 1.5 && px > 21.5 && py > 57 && !(Math.abs(px - CX) < 7 && py < 66); });
  fill(p, strap, AKI.strap, (px) => 3 - (px - 18) / 16, 7, 4);
  outline(p, strap, AKI.strap, { allDark: true });
  drawHead(p, o);
  // cheveux tirés en arrière, front haut dégagé, chignon sur l'arrière du crâne ; un fil gris au-dessus de la tempe
  const hair = maskOf((px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    if (((px - CX) / 6.2) ** 2 + ((y - 7.6) / 4.4) ** 2 <= 1) return true;                        // chignon
    if (!(((px - CX) / 12.2) ** 2 + ((y - 21.6) / 13.6) ** 2 <= 1)) return false;
    return y < 17.6 + (ax > 4 ? (ax - 4) * 0.42 : 0) || (ax > 10.8 && y < 26);
  });
  fill(p, hair, AKI.hair, (px, py, x, yy) => {
    const y = py - dy, ax = px - CX;
    const bun = ((px - CX) / 6.2) ** 2 + ((y - 7.6) / 4.4) ** 2 <= 1 && y < 11;
    let v = 1.5 + (lit(ax / 13, (y - 13) / 12) - 0.4) * 2.4;
    if (bun) { if (y > 10) v -= 1.2; else if ((x * 3 + yy * 5) % 7 === 0) v += 0.8; }          // chignon enroulé, lien en dessous
    else { const u = ax / Math.max(2.5, 26 - y) * 7; if (((u % 1) + 1) % 1 < 0.28) v -= 0.9; else if (((u % 1) + 1) % 1 > 0.62 && ax < 4) v += 0.6; }   // raies du peigne vers le chignon
    if (ax < -9 && y > 18 && y < 22 && hash(x, yy, 3) < 0.4) return 4;                                    // fil gris
    return Math.min(v, 3.4);
  }, 4, 4);
  outline(p, hair, AKI.hair, { skip: (x, y, e) => e.d && Math.abs(x + 0.5 - CX) < 9 });
  // une touche de couleur dans les cheveux : tissu imprimé (rouge orangé, losanges jaunes, liseré prune) noué autour du
  // chignon (pas de vert : rouge, jaune et vert ensemble font un drapeau)
  for (const [x, y] of hair) {
    const yy = y + 0.5 - dy, ax = x + 0.5 - CX;
    if (!(yy > 8.6 && yy < 12.4 && Math.abs(ax) < 6.4)) continue;
    const row = Math.floor(yy - 8.6);
    let c = row === 0 ? '#5a1a46' : (x + row) % 4 === 0 || (x - row + 40) % 4 === 0 ? '#f0c030' : '#d8402a';
    if (ax > 3) c = mix(c, '#140804', 0.25 + Math.min(0.3, (ax - 3) / 30));
    else if (ax < -3 && row === 1) c = mix(c, '#ffffff', 0.2);
    p.set(x, y, c);
  }
  const ey = o.eyeY + dy, my = o.mouthY + dy;
  eyes(p, o, st.blink || 'open');
  if (!st.blink) { p.set(28, ey, o.lash); p.set(51, ey, o.lash); p.set(28, ey - 1, o.lash); p.set(51, ey - 1, o.lash); }   // trait d'eye-liner
  stampPair(p, 29, ey - 5, ['..BBBB..', '.BBbbBBB', 'Bb......'], { B: o.brow, b: o.browS });                // sourcils arqués, nets
  stampC(p, ey + 1, ['...ls...', '...ls...', '...ls...', '...ls...', '..slls..', '.s.hl.s.', '.snssns.'], { l: sk[3], s: sk[1], n: sk[0], h: sk[4] });
  // pommettes hautes : reflet net à gauche, plus doux à droite ; un peu de lumière sur le front
  for (const [x, y] of [[30, 35], [31, 35], [29, 36], [30, 36], [31, 36], [32, 36], [30, 37]]) p.set(x, y + dy, mix(sk[3], sk[4], 0.7));
  for (const [x, y] of [[48, 35], [49, 36], [48, 36]]) p.set(x, y + dy, mix(sk[2], sk[3], 0.7));
  for (const [x, y] of [[35, 21], [36, 21], [35, 22]]) p.set(x, y + dy, mix(sk[3], sk[4], 0.5));
  for (const [x, y] of [[34, ey + 8], [33, ey + 9], [33, ey + 10]]) { p.set(x, y, mix(sk[2], sk[1], 0.6)); p.set(2 * CX - 1 - x, y, sk[1]); }
  stampC(p, my, AKI_SMILE, { K: o.mouthLine, U: o.lipU, L: o.lip, l: o.lipL, T: '#f4ece0', t: '#cfc2b2', s: mix(sk[2], sk[1], 0.7) });
  // pendants d'oreilles en perles, façon kényane (crochet d'or, perles rouges, cœur jaune et bleu, franges blanches)
  const EAR = [['.G.'], ['.R.'], ['RYR'], ['RBR'], ['RYR'], ['.R.'], ['W.W']];
  EAR.forEach(([row], j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const c = { G: GOLD[3], R: '#c42a22', W: '#f2ece0', Y: '#f0d040', B: '#2a6ab8' }[ch];
    p.set(27 + i, 38 + j + dy, c); p.set(2 * CX - 1 - (27 + i), 38 + j + dy, mix(c, '#140804', 0.3));
  }));
  return p;
}

// =====================================================================================================
// HECTOR LEBRUN, « le Collectionneur » (Cabinet des Mers, Le Havre) : à peine vingt ans, mince, introverti ; cheveux noirs
// en désordre, frange sur le front, lunettes rectangulaires ; t-shirt bleu. Fond : son cabinet dans la vieille maison du
// Havre, la fenêtre sur le port à gauche (la lumière), un navire en bouteille sur l'appui, un trois-mâts sous globe de verre.
// =====================================================================================================
const HEC = {
  skin: ['#7a4e42', '#b68876', '#dab29e', '#eccbba', '#f9e4d8'],
  hair: ['#050508', '#0e0e14', '#191922', '#2a2a38', '#454560'],
  iris: '#4a3626',
};
function hecBackground(p) {
  // boiseries sombres, plus claires près de la fenêtre (à gauche, d'où vient la lumière), un panneau à droite
  gradient(p, ['#3a2416', '#4e321e', '#644226', '#7c5432', '#966a40'], (x, y) => 3.6 - Math.hypot(x - 14, y - 20) / 30);
  // le jour de la fenêtre tombe en biais sur le mur
  for (let y = 0; y < H; y++) for (let x = 26; x < 58; x++) { const u = x - 26 - (y - 6) * 0.45; if (u > 0 && u < 14 && y > 6 && y < 70 && bay(x, y) < 0.32 - u / 60) p.set(x, y, mix(p.get(x, y), '#e8d8b8', 0.3), 0); }
  for (let y = 0; y < H; y++) { p.set(58, y, '#0c0604', 0); p.set(59, y, mix(p.get(59, y), '#7a4c2a', 0.25), 0); }
  // fenêtre à petits bois sur Le Havre : ciel gris-bleu, la mer, un portique et un porte-conteneurs au loin
  for (let y = 2; y < 48; y++) for (let x = 0; x < 26; x++) {
    let c;
    if (y < 31) c = mix('#e4eaee', '#a8b8c6', (y - 2) / 29);
    else if (y < 33) c = '#c8d4dc';
    else c = (x * 5 + y * 3) % 13 === 0 ? '#a8bcc8' : y < 38 ? '#7a94a4' : '#6a8494';
    if (y < 31 && hash(x >> 2, y >> 1, 11) < 0.18) c = mix(c, '#f4f6f8', 0.6);                                  // nuages
    p.set(x, y, c, 0);
  }
  for (let y = 19; y < 33; y++) { p.set(6, y, '#4e5c6a', 0); p.set(9, y, '#4e5c6a', 0); }                          // portique
  for (let x = 3; x < 12; x++) p.set(x, 19, '#4e5c6a', 0); for (let x = 5; x < 11; x++) p.set(x, 22, '#4e5c6a', 0);
  for (let x = 14; x < 24; x++) { p.set(x, 32, '#2a3440', 0); p.set(x, 31, ['#b84a3a', '#3a6a9a', '#c8a040', '#4a8a5a'][(x >> 1) % 4], 0); }   // porte-conteneurs
  p.set(22, 30, '#e8e8e8', 0); p.set(22, 29, '#e8e8e8', 0);
  for (const [x, y] of [[17, 10], [16, 9], [18, 9]]) p.set(x, y, '#3a4450', 0);                                   // mouette
  // cadre et petits bois peints en blanc
  const frame = (x, y, lit) => p.set(x, y, lit ? '#eee8dc' : '#b4aa98', 0);
  for (let y = 2; y < 48; y++) { frame(0, y, true); frame(1, y, true); frame(12, y, true); frame(13, y, false); frame(24, y, false); frame(25, y, false); }
  for (let x = 0; x < 26; x++) for (const y of [2, 3, 17, 18, 32]) frame(x, y, y !== 18);
  // appui de fenêtre, et le navire en bouteille posé dessus, à contre-jour
  for (let x = 0; x < 28; x++) { p.set(x, 47, '#f2ece0', 0); p.set(x, 48, '#c8bca8', 0); p.set(x, 49, '#5a4a3a', 0); }
  const bottle = maskOf((px, py) => (Math.abs(py - 43) < 3.6 - Math.max(0, px - 15) * 0.7 && px > 4 && px < 18.5) || (Math.abs(py - 43) < 1.5 && px >= 16 && px < 21));
  for (const [x, y] of bottle) p.set(x, y, mix(p.get(x, y), '#2a6a4a', 0.55), 0);
  outline(p, bottle, ['#0e2a1c', '#1e4a34'], { allDark: true });
  for (let x = 6; x < 15; x++) p.set(x, 40, '#d0f0dc', 0);
  p.set(21, 42, '#c89a6a', 0); p.set(21, 43, '#a07848', 0); p.set(22, 42, '#c89a6a', 0); p.set(22, 43, '#a07848', 0);
  for (let x = 8; x < 15; x++) p.set(x, 45, '#5a2e1a', 0);
  for (const mx of [10, 13]) for (let y = 41; y < 45; y++) p.set(mx, y, y < 43 ? '#fff8e8' : '#e8dcc2', 0);
  // étagères de droite
  const shelf = (x0, x1, y) => { for (let x = x0; x < x1; x++) { p.set(x, y, '#8a5a34', 0); p.set(x, y + 1, '#5a3820', 0); p.set(x, y + 2, '#1a0e08', 0); } };
  shelf(60, W, 41); shelf(60, W, 56);
  // trois-mâts sous globe de verre (à droite) : socle, coque, voiles carrées, verre avec reflets
  for (let y = 38; y < 41; y++) for (let x = 61; x < 79; x++) p.set(x, y, y === 38 ? '#b07a44' : '#6a4022', 0);
  for (let x = 63; x < 77; x++) { p.set(x, 34, '#f0ece0', 0); p.set(x, 35, '#2a1a10', 0); p.set(x, 36, '#2a1a10', 0); }
  p.set(62, 33, '#2a1a10', 0); p.set(77, 33, '#2a1a10', 0); for (let x = 64; x < 76; x++) p.set(x, 37, '#5a3820', 0);
  for (const mx of [66, 70, 74]) { for (let y = 14 + (mx === 70 ? -2 : 1); y < 34; y++) p.set(mx, y, '#3a2214', 0);
    for (const [y0, hw] of [[18, 3], [23, 3.5], [28, 4]]) for (let y = y0 - (mx === 70 ? 2 : 0); y < y0 + 3 - (mx === 70 ? 2 : 0); y++) for (let x = Math.round(mx - hw); x <= Math.round(mx + hw) - 1; x++)
      if (x !== mx) p.set(x, y, x < mx ? '#fff8e8' : '#ddd0b4', 0); }
  for (let x = 62; x < 70; x++) p.set(x, Math.round(33 - (x - 62) * 0.55), '#3a2214', 0);                    // beaupré
  const dome = (px, py) => (py > 12 && py < 38 && Math.abs(px - 70) < 8.6) || ((px - 70) / 8.6) ** 2 + ((py - 12.5) / 6) ** 2 <= 1;
  for (let y = 4; y < 38; y++) for (let x = 60; x < W; x++) {
    const inD = dome(x + 0.5, y + 0.5), edge = inD && (!dome(x - 0.5, y + 0.5) || !dome(x + 1.5, y + 0.5) || !dome(x + 0.5, y - 0.5));
    if (edge) p.set(x, y, x < 70 ? '#c8d8dc' : '#6a7a80', 0);
    else if (inD && (x === 63 || x === 64) && y > 10 && y < 30 && bay(x, y) < 0.6) p.set(x, y, mix(p.get(x, y), '#ffffff', 0.55), 0);
  }
  // vapeur à cheminée rouge et quelques vieux livres (étagère du bas, à droite)
  for (let x = 61; x < 74; x++) { p.set(x, 54, '#1a1a20', 0); p.set(x, 55, '#9a2a22', 0); }
  for (let x = 64; x < 71; x++) { p.set(x, 52, '#f0ece0', 0); p.set(x, 53, '#d8d2c4', 0); }
  for (let y = 48; y < 52; y++) { p.set(67, y, '#c83a2a', 0); p.set(68, y, '#9a2a22', 0); } p.set(67, 47, '#1a1a20', 0); p.set(68, 47, '#1a1a20', 0);
  const spines = ['#6a1a1a', '#1a3a5a', '#6a5a1a'];
  for (let i = 0; i < 3; i++) { const x0 = 74 + i * 2, top = 45 + i; for (let y = top; y < 56; y++) for (let x = x0; x < x0 + 2; x++) p.set(x, y, x === x0 ? spines[i] : mix(spines[i], '#000000', 0.35), 0);
    p.set(x0, top + 3, '#c8a050', 0); }
}
function drawHector(st = {}) {
  const p = new Pix();
  const dy = st.dy || 0, sk = HEC.skin;
  hecBackground(p);
  // épaules étroites, t-shirt bleu tout simple, col rond
  const T = ['#0e2244', '#1a3a6a', '#2a5694', '#4474b4', '#6a96d0'];
  torso(p, [[36, 55], [31, 57], [25.5, 59.8], [20.5, 63.5], [18, 68], [17, 74], [16.5, 80]], T, 5, { top: 57 });
  for (let y = 66; y < H; y++) { p.set(Math.round(CX - 8 - (y - 66) * 0.05), y, T[1]); }                              // pli
  const o = { skin: sk, top: 18, cheekY: 30, jawY: 44, chinY: 52, hwF: 10.4, hwC: 11.1, hwJ: 9.4, hwChin: 4.0, eyeY: 31, mouthY: 44, dy,
    iris: HEC.iris, brow: '#0c0c12', browS: '#3a3a44', lash: '#0a0a10', lip: '#b8786a', lipL: '#cc9282', mouthLine: '#6a3a32', neck: { hw: 3.3, y1: 58 }, noNeck: true,
    glint: '#ffffff', white: '#f6f2ec', browGap: 1 };
  drawNeck(p, o);
  for (let x = 35; x < 45; x++) { const y = Math.round(55.6 + (1 - ((x + 0.5 - CX) / 5) ** 2) * 2); p.set(x, y, x < CX ? T[3] : T[2]); p.set(x, y + 1, T[0]); }
  drawHead(p, o);
  // cheveux noirs en désordre, frange sur le front, un épi
  const edgeY = (px) => 22.6 + Math.sin(px * 1.15) * 1.4 + Math.sin(px * 0.5) * 0.8 - (Math.abs(px - CX) > 8 ? (Math.abs(px - CX) - 8) * 0.9 : 0);
  const hair = maskOf((px, py) => {
    const y = py - dy, ax = Math.abs(px - CX);
    const crown = ((px - CX) / 13.6) ** 2 + ((y - 23) / 14.6) ** 2 <= 1;
    return (crown && (y < edgeY(px) || (ax > 10.6 && y < 30 - (ax < 11.2 ? 2 : 0)))) || (y > 6.5 && y < 9.5 && px > 41 && px < 44.5 - (y - 6.5));
  });
  fill(p, hair, HEC.hair, (px, py) => {
    const y = py - dy;
    let v = 1.6 + (lit((px - CX) / 15, (y - 14) / 14) - 0.4) * 2.4;
    const s = ((px * 0.8 + y * 0.35) % 3 + 3) % 3; if (s < 0.8) v -= 0.8; else if (s > 1.8 && s < 2.3 && px < CX + 4) v += 0.9;   // mèches
    return v;
  }, 4, 3);
  outline(p, hair, HEC.hair, { skip: (x, y, e) => e.d && Math.abs(x + 0.5 - CX) < 10 });
  eyes(p, o, st.blink || 'open');
  brows(p, o, st.brow || 'up', st.lift || 0);
  nose(p, o, 'small');
  mouth(p, o, st.mouth || 'flat');
  // lunettes rectangulaires, monture écaille sombre (plus hautes que celles de Leo, coins adoucis)
  const ey = o.eyeY + dy, F = '#2a1810', Fl = '#6a4430';
  for (const x0 of [29, 42]) {
    for (let y = ey - 2; y <= ey + 4; y++) for (let x = x0 + 1; x < x0 + 8; x++) p.set(x, y, mix(p.get(x, y), '#dce8f0', 0.12));
    for (let x = x0 + 1; x < x0 + 8; x++) { p.set(x, ey - 3, x < x0 + 4 ? Fl : F); p.set(x, ey + 5, F); }
    for (let y = ey - 2; y <= ey + 4; y++) { p.set(x0, y, F); p.set(x0 + 8, y, F); }
  }
  for (let x = 38; x < 42; x++) p.set(x, ey - 1, F);
  p.set(27, ey - 1, F); p.set(28, ey - 1, F); p.set(51, ey - 1, F); p.set(52, ey - 1, F);
  p.set(31, ey - 2, '#ffffff'); p.set(30, ey - 1, '#e6f0f6'); p.set(44, ey - 2, '#dce8ee');
  return p;
}

// =====================================================================================================
// PRINCE ZAFIR, « l'Acheteur » (Sabre d'Or Holding, Dubaï), l'ancien conseiller de la domination devenu rival : ghutra tout blanc et agal noir, barbe noire taillée, regard lourd, sans sourire ;
// bisht noir bordé d'or sur le thobe blanc ; faucon chaperonné sur son gant. Fond : majlis, mur turquoise à motif
// d'étoiles dorées, fenêtre en arc à gauche (la lumière vient d'elle).
// =====================================================================================================
const ZAF = {
  skin: ['#5a301f', '#8e5435', '#b97a52', '#d39769', '#e6b588'],
  cloth: ['#8a95a3', '#bfc8d2', '#e7ebf0', '#f7f9fb', '#ffffff'],
  bisht: ['#080707', '#151210', '#241e1a', '#383029', '#50463d'],
  beard: ['#0b0807', '#17110e', '#241a15', '#3a2c24', '#56443a'],
  iris: '#4a2a16',
};
function zafirBackground(p) {
  // mur turquoise profond, plus clair près de la fenêtre
  gradient(p, ['#0f3a40', '#155058', '#1d6670', '#287a80'], (x, y) => 2.6 - x / 32 - y / 160);
  // treillis d'étoiles à huit branches dorées (petites, discrètes)
  for (let y = 4; y < H; y += 10) for (let x = 30 + ((y / 10) % 2) * 5; x < W; x += 10) {
    const g = x < 50 ? '#c79a3e' : '#9c7630';
    for (const [dx, dy] of [[0, -2], [0, 2], [-2, 0], [2, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) p.set(x + dx, y + dy, g, 0);
    p.set(x, y, '#e9c66a', 0);
  }
  // fenêtre en arc brisé à gauche : ciel doré et mer lointaine, encadrement de pierre claire
  const arch = (px, py) => px > 2 && px < 24 && (py > 22 || ((px - 13) / 11) ** 2 + ((py - 22) / 16) ** 2 <= 1 && Math.abs(px - 13) < 11 - (22 - py) * 0.25);
  const frameM = maskOf((px, py) => arch(px + 1.5, py) || arch(px - 1.5, py) || arch(px, py + 1.5));
  for (const [x, y] of frameM) p.set(x, y, x < 13 ? '#e8d6b0' : '#b9a27a', 0);
  const win = maskOf(arch);
  for (const [x, y] of win) {
    const v = y < 46 ? 3.4 - y / 20 + (hash(x, y, 1) > 0.5 ? 0 : 0) : 0;
    const sky = ['#f9d98c', '#fbe6a8', '#fdf1c8', '#fff8e2'];
    let b = Math.floor(clamp(v, 0, 3)); if (clamp(v, 0, 3) - b > bay(x, y)) b = Math.min(3, b + 1);
    p.set(x, y, y < 46 ? sky[b] : y < 50 ? '#7fb3c4' : (y + x) % 5 === 0 ? '#a8d0dc' : '#5f97ab', 0);
  }
  // soleil bas dans la fenêtre
  for (const [x, y] of maskOf(inEll(9, 42, 4, 4))) p.set(x, y, '#fffbe8', 0);
  // lumière qui entre (sol et mur, tramée)
  for (let y = 50; y < H; y++) for (let x = 0; x < 26; x++) if (!win.some(([a, b]) => a === x && b === y) && bay(x, y) < 0.18) p.set(x, y, '#3f8f90', 0);
}
// Faucon chaperonné sur le gant (à droite) : chaperon de cuir à plumet, bec crochu, poitrine barrée, ailes ardoise.
function falcon(p, t = 0, ruffle = 0) {
  // faucon pèlerin de face sur le poing ganté : calotte ardoise, moustaches noires sur joues blanches, cercle jaune
  // autour des yeux, bec crochu, poitrine crème barrée, ailes repliées ardoise, pattes jaunes.
  const x0 = 56, y0 = 30 + (ruffle ? 1 : 0);
  const pal = { o: '#121216', K: '#2a303c', k: '#3e4858', y: '#f0b429', Y: '#ffd45e', e: '#08080a', g: '#ffffff', b: '#1d2029', B: '#5c6a82',
    w: '#f4efe4', W: '#d8d0bf', c: '#eee2c8', C: '#cbbd9c', x: '#5e5444', S: '#4b5870', s: '#323b4c', T: '#6f819c', t: '#93a6c0', f: '#e3a12a', F: '#a8741a' };
  const rows = [
    '.......ooooo....',
    '.....ooKKKKKoo..',
    '....oKKkkkkkKKo.',
    '...oKkyyykkkkKo.',
    '...oKyegykkkkKKo',
    '.ooKKyyyKkkkkKKo',
    'oBYYwKKKkkkkkKKo',
    'obbBwwKwwkkkKKo.',
    'oobowwKwwwkKKKo.',
    '..o.owKwwwwKKKo.',
    '...oKwKwwwwwKKo.',
    'oTSKwWcccccWKSso',
    'oTSSccxxccxxSSso',
    'oTSScccccccccsso',
    'oTSSxxccxxccSsso',
    'otTSccccccccSsso',
    'otTScxxccxxcSsso',
    'otTSScccccccSsso',
    'otTSScxxccxxSsso',
    '.otTSSccccSSsso.',
    '.otTStSxxSSSsso.',
    '..otTtSSSSSsso..',
    '...otStSSSSso...',
    '....oFfoofFo....',
    '...ofFffffFfo...',
  ];
  stamp(p, x0, y0, rows, pal);
  void t;
}
// Avant-bras droit du prince (à l'écran à droite) dans la manche du bisht, gant de cuir fauve tenu à l'horizontale.
function zafirArm(p) {
  const sl = ZAF.bisht;
  const sleeve = maskOf(inPoly([[58, 80], [62, 66], [70, 62], [80, 62], [80, 80]]));
  fill(p, sleeve, sl, (px, py) => 2.6 - (px - 58) / 14 - (py - 62) / 30, 5, 3);
  outline(p, sleeve, sl, { allDark: true });
  // bordure dorée au bout de la manche
  for (let y = 62; y < 72; y++) { const x = Math.round(62 - (y - 66) * 0.3 + (y < 66 ? (66 - y) * 2 : 0)); }
  const gl = ['#3b2414', '#6a4024', '#93603a', '#b98452', '#d6a774'];
  // gantelet évasé (vers la manche) puis poing fermé sous les serres
  const cuff = maskOf(inPoly([[63, 52.5], [75, 50], [77, 66], [64, 65]]));
  fill(p, cuff, gl, (px, py) => 2.4 - (px - 63) / 12 - (py - 52) / 20, 6, 3);
  outline(p, cuff, gl, { allDark: true });
  for (let y = 51; y < 66; y++) p.set(Math.round(74.5 + (y - 51) * 0.1), y, gl[3]);
  for (let y = 53; y < 65; y += 2) p.set(Math.round(73.5 + (y - 51) * 0.1), y, gl[1]); // piqûres
  const fist = maskOf((px, py) => (((px - 61) / 7) ** 2 + ((py - 59) / 6) ** 2 <= 1) && py > 54);
  fill(p, fist, gl, (px, py) => 3 - (px - 55) / 10 - (py - 54) / 8, 6, 3);
  outline(p, fist, gl, { allDark: true });
  // jointures (bosses) et plis des doigts, de longueurs différentes
  for (const [x, y, l] of [[56, 57, 3], [56, 59, 5], [57, 61, 4], [59, 63, 2]]) for (let i = 0; i < l; i++) p.set(x + i, y, gl[1]);
  p.set(55, 58, gl[0]); p.set(55, 60, gl[0]); p.set(56, 62, gl[0]);
  p.set(57, 56, gl[4]); p.set(58, 55, gl[4]);
}

function drawZafir(st = {}) {
  const p = new Pix();
  const dy = st.dy || 0;
  zafirBackground(p);
  // bisht noir sur les épaules
  const half = [[34, 55], [26, 57], [16, 60], [9, 64], [4, 70], [1, 76], [0, 80]];
  torso(p, half, ZAF.bisht, 5, { top: 57 });
  // thobe blanc au milieu, col officier
  const thobe = maskOf(inPoly([[33.5, 54], [46.5, 54], [45.5, 80], [34.5, 80]]));
  fill(p, thobe, ZAF.cloth, (px) => 2.7 - (px - CX) / 7, 6);
  // bordures d'or du bisht (zari) qui descendent en V ouvert
  for (let y = 56; y < H; y++) {
    const off = (y - 56) * 0.18;
    for (const side of [-1, 1]) {
      const xe = Math.round(CX + side * (6.5 + off));
      for (let k = 0; k < 3; k++) {
        const x = xe + side * k;
        const col = k === 1 ? ((y % 3 === 0) ? '#fff0a8' : '#e6b84a') : side < 0 ? '#b5862e' : '#8a6420';
        p.set(x, y, col);
      }
      p.set(xe - side, y, ZAF.bisht[0]);
    }
  }
  const o = { skin: ZAF.skin, top: 18, cheekY: 30, jawY: 43, chinY: 52, hwF: 11, hwC: 12.4, hwJ: 11.4, hwChin: 5, eyeY: 31, mouthY: 43, dy,
    iris: ZAF.iris, brow: '#120c0a', browS: '#3a2a22', lash: '#120a08', lip: '#7a3f30', lipL: '#9a5442', neck: { hw: 6, y1: 57 }, ears: false };
  // ghutra : dessus de la tête et pans qui tombent de chaque côté du visage jusque sur les épaules
  const gh = maskOf((px, py) => {
    const y = py - dy;
    const crown = ((px - CX) / 16.5) ** 2 + ((y - 25) / 19) ** 2 <= 1 && y < 26;
    const drape = y >= 24 && y < 74 && Math.abs(px - CX) < 16 + Math.max(0, y - 44) * 0.5 && Math.abs(px - CX) > (y < 56 ? 0 : 8 + (y - 56) * 0.75);
    return crown || drape;
  });
  fill(p, gh, ZAF.cloth, (px, py) => {
    const y = py - dy, nx = (px - CX) / 17;
    let v = 2.75 + (lit(nx * 0.9, (y - 22) / 26) - 0.45) * 2.6;
    // plis des pans : sillons doux qui s'écartent vers le bas
    const ax = Math.abs(px - CX);
    if (y > 28) { const f = (ax - 12 - (y - 28) * 0.22); const d = Math.abs(f - Math.round(f / 5) * 5); if (d < 0.6) v -= 0.9; else if (d < 1.3 && f > Math.round(f / 5) * 5) v -= 0.35; }
    return Math.min(v, 3.9);
  }, 6, 4);
  outline(p, gh, ZAF.cloth, { allDark: true, dark: '#5e6773' });
  // ombre du ghutra sur les joues (bords du visage plus sombres) : géré par le visage ; cou dans l'ombre
  drawHead(p, o);
  // barbe noire taillée : pattes le long des joues, menton, moustache reliée
  const hw = faceHW(o);
  const beard = maskOf((px, py) => {
    const y = py - dy, w = hw(y); if (w <= 0) return false;
    const ax = Math.abs(px - CX);
    if (ax > w - 0.2) return false;
    const cheekLine = 36 + (12.4 - ax) * 0.55; // ligne de barbe nette, en diagonale
    const side = ax > w - 3.2 && y > 36;
    const low = y > cheekLine && y > 39;
    return (side || low) && !(y < 41.5 && ax < 8.5 && y > 38.5 && ax > 5.5 && false);
  });
  fill(p, beard, ZAF.beard, (px, py) => 2.2 - (px - CX) / 9 + (py - dy < 46 ? 0.2 : 0) - (py - dy > 50 ? 0.5 : 0), 8, 3);
  outline(p, beard, ZAF.beard, { allDark: true, skip: (x, y, e) => !e.u, dark: ZAF.beard[1] });
  // peau autour de la bouche (la barbe s'ouvre pour les lèvres)
  eyes(p, o, st.blink || 'stare');
  brows(p, o, st.brow || 'hard', st.lift || 0);
  nose(p, o, 'strong');
  // moustache pleine reliée à la barbe
  stampC(p, 41 + dy, ['..MMMMMMMM..', '.MMMMMMMMMM.', 'MMmm....mmMM'], { M: ZAF.beard[2], m: ZAF.beard[3] });
  mouth(p, o, st.mouth || 'rest', 1);
  // ghutra : bord avant sur le front (pli net, pointe légère au milieu) et agal noir à double cordon
  const front = maskOf((px, py) => { const y = py - dy, ax = Math.abs(px - CX); return ax < 14.5 && y >= 17 + ax * 0.06 && y < 21 - ax * 0.1 + (ax < 2 ? 0.8 : 0); });
  fill(p, front, ZAF.cloth, (px, py) => (py - dy > 19.5 ? 1.4 : 3.2) - (px - CX) / 14, 6);
  for (let x = 23; x < 57; x++) {
    const ax = Math.abs(x + 0.5 - CX), yb = Math.round(10.4 + (1 - (ax / 16) ** 2) * 1.6 + dy);
    if (ax > 15.6) continue;
    p.set(x, yb, '#0d0d0f'); p.set(x, yb + 1, x < 40 ? '#4a4a52' : '#2a2a30'); p.set(x, yb + 2, '#0d0d0f'); p.set(x, yb + 3, x < 40 ? '#3a3a42' : '#1d1d22'); p.set(x, yb + 4, '#0d0d0f');
  }
  zafirArm(p);
  falcon(p, st.t || 0, st.gesture > 0.5 ? 1 : 0);
  return p;
}

const LEADERS = { zafir: drawZafir, lucia: drawLucia, akinyi: drawAmani, hector: drawHector };

// Le portrait au repos, encadré (88 × 88 avec le cadre de bois des conseillers), à peu près `want` pixels de l'interface
// de côté, un multiple entier de pixels de l'écran par pixel du dessin (net à tous les zooms). Peint une fois.
const still = new Map();
function stillOf(id) {
  let img = still.get(id);
  if (!img) { const f = framed(LEADERS[id]({})); img = new ImageData(f.d, f.w, f.h); still.set(id, img); }
  return img;
}
// Dans une toile déjà là (la boîte qui parle des conseillers, ui/advisors.js : un dirigeant y parle, son portrait fixe).
export const paintLeader = (cv, id) => cv.getContext('2d').putImageData(stillOf(id), 0, 0);
export function leaderPortrait(id, want = 88, cls = '') {
  const img = stillOf(id);
  const cv = h('canvas.leader-face', { width: img.width, height: img.height, class: cls || null, 'aria-hidden': 'true' });
  const px = crispSide(want, img.width);
  cv.style.width = `${px}px`; cv.style.height = `${px}px`;
  cv.getContext('2d').putImageData(img, 0, 0);
  return cv;
}
// Qui c'est : portrait, nom et surnom, devise, et ce qu'il vise d'ordinaire (son plan A ; il peut viser autre chose dans une
// partie donnée, et changer de cap en cours de route). Sous un siège de nouvelle partie (ui/screens.js) et sur la carte d'un
// concurrent (ui/rivals.js).
export function leaderLine(id, want = 64) {
  const L = LEADER_ROSTER[id];
  return h('div.leader-line', [
    leaderPortrait(id, want),
    h('div', [
      h('div', [h('b', L.name), h('span.muted', ` « ${L.nick} »`)]),
      h('div.small.muted', `« ${L.motto} »`),
      h('div.small', [h('span', 'Vise d\'ordinaire : '), h('b', VICTORY_INFO[planA(id)].name)]),
    ]),
  ]);
}
