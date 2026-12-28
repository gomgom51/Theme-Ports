// Les portraits qui parlent : quatre dirigeants rivaux, cinq conseillers et le courtier ; tous ouvrent la bouche, clignent des yeux et
// bougent. Au choix du joueur (ui/looks.js, « Portraits », choix du propriétaire, 2026-12-24) : la bande dessinée, par défaut, en 160 × 160
// seulement (là où il n'y a de place que pour 80, un gros plan du visage, sans rien réduire) ; le tatouage de marin, en 160 × 160, et en
// 80 × 80 dans les petites places ; ou le dessin animé des années 1990, en 160 × 160 ou en 80 × 80, gros pixels. Ils sont dessinés dans
// tools/portraits/ et rangés en calques dans portraitdata*.js (le tatouage et l'anime chargés seulement pour qui les choisit) ; ici, on
// pose les calques et le cadre de bois.
import { hash, hex } from './advisorkit.js';
import { crispSide, pixelRatio } from './scale.js';
import { KEYS, read, write } from './storage.js';
import * as comic from './portraitdatacomic.js';

const { SIGNS, ABOVE } = comic;
const W = 80, B = 4, FRAMED = W + B * 2; // le dessin, l'épaisseur du cadre, le tout (en gros pixels ; deux fois plus en pixels fins)
const rgba = ([r, g, b]) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;

// ---------- Réglage du joueur ----------
export const FACE_STYLES = [['comic', 'Bande dessinée'], ['tattoo', 'Tatouage de marin'], ['fine', 'Anime'], ['chunky', 'Anime, gros pixels']]; // fine, chunky : l'anime, en 160 et en 80
const known = (s) => (FACE_STYLES.some(([id]) => id === s) ? s : 'comic');
// Les styles à charger : leurs deux tailles, 160 et 80, une fois là.
const FILES = {
  tattoo: () => Promise.all([import('./portraitdatatattoo160.js'), import('./portraitdatatattoo.js')]),
  anime: () => Promise.all([import('./portraitdata160.js'), import('./portraitdata.js')]),
};
const setOf = (s) => (s === 'fine' || s === 'chunky' ? 'anime' : s), loaded = {}, loading = {};
let style = null;
export const faceStyle = () => (style ||= known(read(KEYS.faceStyle)));
export function setFaceStyle(s) {
  style = known(s);
  write(KEYS.faceStyle, style);
  loadFaces();
  repaintFaces();
}
// Le style dessiné en ce moment : la bande dessinée en attendant que le style choisi soit chargé. Ce qui garde une image s'en sert de clé.
export const shownStyle = () => (loaded[setOf(faceStyle())] ? faceStyle() : 'comic');
function loadFaces() {
  const set = setOf(faceStyle());
  if (set === 'comic' || loaded[set]) return;
  loading[set] ||= FILES[set]()
    .then(([fine, small]) => { loaded[set] = { fine, small }; repaintFaces(); }, () => { loading[set] = null; }); // hors ligne, jamais chargé : on réessaiera
}

// ---------- Une toile à sa taille ----------
// La toile d'un portrait fait à peu près `want` pixels de l'interface de côté : un nombre entier de pixels de l'écran par gros pixel, dans tous
// les réglages (la mise en page ne bouge pas quand on en change). Les pixels fins demandent deux pixels de l'écran par gros pixel ;
// plus petit (Classement, journal), le dessin en gros pixels reste, ou le gros plan de la bande dessinée. Un nombre impair (trois) : la toile prend la taille de l'écran, et les
// pixels fins à cheval sont mélangés (stretch). bare : sans cadre de bois ; coarse : ce dessin n'existe
// qu'en gros pixels ; whole : l'image entière partout, jamais le gros plan (la toile grandit s'il le faut).
export function fitFace(cv, want, { bare = false, coarse = false, whole = false } = {}) {
  const art = bare ? W : FRAMED, px = Math.max(crispSide(want, art), whole ? (art * 2) / pixelRatio() : 0), seen = Math.round(px * pixelRatio());
  const side = coarse || faceStyle() === 'chunky' || seen < art * 2 ? art : seen % (art * 2) ? seen : art * 2;
  cv.fit = [want, { bare, coarse, whole }];
  cv.style.width = `${px}px`; cv.style.height = `${px}px`;
  if (cv.width !== side || cv.height !== side) { cv.width = side; cv.height = side; cv.redraw?.(); }
}
// Peint la toile ; draw(côté) rend l'image, redemandée quand la toile change de taille.
export function drawFace(cv, draw) {
  cv.redraw = () => cv.getContext('2d').putImageData(draw(cv.width), 0, 0);
  cv.redraw();
}
const shown = () => [...document.querySelectorAll('.adv-face, .leader-face, .bk-face')].filter((cv) => cv.fit);
function repaintFaces() { for (const cv of shown()) { fitFace(cv, ...cv.fit); cv.redraw?.(); } }
if (typeof window !== 'undefined') { window.addEventListener('uiscale', () => { for (const cv of shown()) fitFace(cv, ...cv.fit); }); loadFaces(); }

// ---------- Le cadre de bois ----------
// Peint une fois : clair en haut et à gauche, sombre en bas et à droite, veiné. grain : 1 en gros pixels, 2 en pixels fins (le même, doublé).
const woods = {};
function woodFrame(grain) {
  if (woods[grain]) return woods[grain];
  const tones = ['#140b06', '#2a180d', '#3d2414', '#56351d', '#70472a'].map((c) => rgba(hex(c))), N = FRAMED, M = N * grain;
  const wood = new Uint32Array(M * M);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (x >= B && y >= B && x < N - B && y < N - B) continue;
    const top = y < B && x >= y && x < N - y, left = x < B && y > x && y < N - x, bottom = y >= N - B && x > N - 1 - y && x < y;
    const outer = x === 0 || y === 0 || x === N - 1 || y === N - 1, inner = x === B - 1 || y === B - 1 || x === N - B || y === N - B;
    let t = top || left ? 3 : 1;
    if (top || bottom ? hash(x >> 2, y, 5) > 0.7 : hash(x, y >> 2, 6) > 0.7) t += top || left ? 1 : 0.5;
    if (outer) t = 0; else if (inner) t = top || left ? 0 : 1;
    for (let k = 0; k < grain; k++) { const at = (y * grain + k) * M + x * grain; wood.fill(tones[Math.floor(t)], at, at + grain); }
  }
  return (woods[grain] = wood);
}
const imageOf = (px, n) => new ImageData(new Uint8ClampedArray(px.buffer), n, n);
// Un dessin de n × n pixels RGBA, agrandi à `side` : un pixel de l'écran à cheval sur deux pixels du dessin prend leur mélange.
function stretch(px, n, side) {
  if (n === side) return imageOf(px, n);
  const src = new Uint8Array(px.buffer), out = new Uint8ClampedArray(side * side * 4), k = n / side;
  const at = Array.from({ length: side }, (_, i) => { const p = Math.floor(i * k); return [p, Math.min(p + 1, n - 1), Math.max(0, (i + 1) * k - p - 1) / k]; });
  let o = 0;
  for (const [y0, y1, v] of at) for (const [x0, x1, u] of at) for (let c = 0; c < 4; c++) {
    const a = src[(y0 * n + x0) * 4 + c], b = src[(y0 * n + x1) * 4 + c], d = src[(y1 * n + x0) * 4 + c], e = src[(y1 * n + x1) * 4 + c];
    out[o++] = (a + (b - a) * u) * (1 - v) + (d + (e - d) * u) * v;
  }
  return new ImageData(out, side, side);
}
// Un dessin dans son cadre de bois, sur une toile de `side` pixels (fitFace). draw(grain) rend ses pixels, 80 ou 160 de côté.
export function framed(draw, side = FRAMED) {
  const grain = side > FRAMED ? 2 : 1, n = W * grain, N = FRAMED * grain, src = new Uint32Array(draw(grain).buffer), out = woodFrame(grain).slice();
  for (let y = 0; y < n; y++) out.set(src.subarray(y * n, (y + 1) * n), (y + B * grain) * N + B * grain);
  return stretch(out, N, side);
}

// ---------- Les calques ----------
// Le dessin d'une personne ou d'une humeur (kind : 'PORTRAITS' ou 'CAPTAINS') pour un côté de 80 × grain : draw(who, n) rend ses n × n pixels.
// En bande dessinée, un côté de 80 montre un gros plan du 160.
export function drawing(kind, id, grain, draw) {
  const set = loaded[setOf(shownStyle())], strip = !set, from = strip ? comic : grain === 2 ? set.fine : set.small, who = from[kind][id], n = strip || grain === 2 ? W * 2 : W, px = draw(who, n);
  return strip && grain === 1 ? crop(px, n, who.near) : px;
}
function crop(px, n, [x0, y0]) {
  const out = new Uint32Array(W * W);
  for (let y = 0; y < W; y++) out.set(px.subarray((y0 + y) * n + x0, (y0 + y) * n + x0 + W), y * W);
  return out;
}
// Un calque déplié (n × n) : une couleur par pixel, 0 là où il laisse voir celui du dessous.
export function unpack(pal, code, n) {
  const px = new Uint32Array(n * n);
  let at = 0;
  for (const [, sign, times] of code.matchAll(/(\D)(\d*)/gu)) {
    const end = at + (Number(times) || 1);
    if (sign === ABOVE) for (let i = at; i < end; i++) px[i] = px[i - n];
    else if (sign !== ' ') px.fill(pal[SIGNS.indexOf(sign)], at, end);
    at = end;
  }
  return px;
}
export const palette = (pal) => pal.match(/.{6}/g).map((c) => hex(`#${c}`));
export const inks = (colors) => colors.map(rgba);
const layers = new Map(), palettes = new Map(); // dépliés une fois
function layer(who, code, n) {
  if (!palettes.has(who)) palettes.set(who, inks(palette(who.pal)));
  if (!layers.has(code)) layers.set(code, unpack(palettes.get(who), code, n));
  return layers.get(code);
}
// Le portrait dans un état : { mouth : 'rest' | 'close' | 'half' | 'open' | 'oh' (et 'bine' pour Petruța), blink :
// 'half' | 'closed', lift : sourcils levés, dy : 1 = la tête baisse d'un pixel, gy : -1 = le geste (le téléphone de Max, le
// faucon de Zafir, le couteau de Lucía) }. Ce qu'une personne n'a pas (les sourcils de Viktor) reste au repos.
const pixelsOf = (id, st, grain) => drawing('PORTRAITS', id, grain, (who, n) => pose(who, st, n));
function pose(who, st, n) {
  const { at } = who, dy = st.dy ? 1 : 0, L = at[dy], blink = st.blink || 'open';
  const eyes = L.eyes[`${blink}${st.lift ? 'Up' : ''}`] ?? L.eyes[blink];
  const out = new Uint32Array(n * n);
  for (const code of [at[0].still, dy && L.still, L.mouth[st.mouth], eyes, st.gy && L.hand]) {
    if (!code) continue;
    const px = layer(who, code, n);
    for (let i = 0; i < px.length; i++) if (px[i]) out[i] = px[i];
  }
  return out;
}
// Dans son cadre de bois, ou nu pour qui a un autre cadre (le courtier et son laiton) ; side : le côté de la toile (fitFace).
export const portraitImage = (id, st = {}, side = FRAMED) => framed((grain) => pixelsOf(id, st, grain), side);
export function bareImage(id, st = {}, side = W) { const grain = side > W ? 2 : 1; return stretch(pixelsOf(id, st, grain), W * grain, side); }
// La personne seule, sans son fond (`cut`), sur 80 × 80 pixels : le bouton « Conseil » du panneau de commande (ui/railart.js).
export function cutImage(id) {
  const { px, n, who } = cutPixels(id);
  return imageOf(n > W ? crop(px, n, who.button) : px, W);
}
// `cut` n'existe qu'en 160 pour la bande dessinée, en 80 pour les deux autres styles.
function cutPixels(id, st = {}) {
  const set = loaded[setOf(shownStyle())], who = (set ? set.small : comic).PORTRAITS[id], n = set ? W : W * 2, px = pose(who, st, n);
  let at = 0;
  who.cut.split(' ').forEach((k, i) => { if (i % 2 === 0) px.fill(0, at, at + +k); at += +k; });
  return { px, n, who };
}
// La même personne en grand et qui parle (la page du conseiller), à `want` pixels de l'interface. `cut` suit la tête au repos : ne
// demander que la bouche, les yeux et les sourcils, jamais dy ni gy.
export function cutFace(cv, want, id, st) {
  const { px, n } = cutPixels(id, st), near = (want * pixelRatio()) / n, whole = Math.abs(near - Math.round(near)) < 0.02; // 2560 × 1440 : deux pixels de l'écran par pixel, juste
  const side = whole ? n : Math.round(want * pixelRatio()), css = `${whole ? (Math.round(near) * n) / pixelRatio() : want}px`;
  cv.style.width = css; cv.style.height = css;
  if (cv.width !== side || cv.height !== side) { cv.width = side; cv.height = side; }
  cv.getContext('2d').putImageData(stretch(px, n, side), 0, 0);
}
