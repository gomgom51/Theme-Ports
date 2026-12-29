// Les six hôtes en fête, pour la cérémonie du Trident : chacun à sa façon (Leo hurle et brandit sa coupe, Petruța retient ses larmes, Viktor lève
// un sourcil). Images approuvées par le propriétaire (2026-12-26), rangées dans happydata*.js, un fichier par style, chargé seulement au besoin.
import { framed, inks, palette, shownStyle, unpack } from './portraits.js';

const SIDE = 160, FRAME_MS = 50;
const FILES = { comic: () => import('./happydatacomic.js'), tattoo: () => import('./happydatatattoo.js'), anime: () => import('./happydataanime.js') };
const setNow = () => { const s = shownStyle(); return s === 'fine' || s === 'chunky' ? 'anime' : s; }; // « gros pixels » : pas de version en 80, l'anime fin la remplace
const loaded = {}, loading = {}, reels = new Map();

// À appeler dès qu'on sait que la cérémonie approche ; rend une promesse. Sinon happy() le fait à son premier appel.
export function loadHappy(set = setNow()) {
  return (loading[set] ||= FILES[set]().then((m) => { loaded[set] = m.HAPPY; }, () => { loading[set] = null; })); // hors ligne : le prochain appel de loadHappy réessaie
}

// Une bobine : la toile et l'image où elle en est. Chaque image ne dit que ce qui change depuis la précédente ; revenir en arrière repart de la première.
function reel(who) {
  const cv = document.createElement('canvas'), pal = inks(palette(who.pal)), px = new Uint32Array(SIDE * SIDE);
  cv.width = cv.height = SIDE;
  const g = cv.getContext('2d'), image = new ImageData(new Uint8ClampedArray(px.buffer), SIDE, SIDE);
  let at = -1;
  return (n) => {
    if (n === at) return { cv, px };
    if (n < at) at = -1;
    while (at < n) unpack(pal, who.film[++at], SIDE).forEach((c, i) => { if (c) px[i] = c; });
    g.putImageData(image, 0, 0);
    return { cv, px };
  };
}
// Le portrait en fête à la seconde t (0 = il apparaît), une toile de 160 × 160 dans le style choisi par le joueur, à dessiner tout de suite : la même
// toile resservira. null : le fichier n'est pas encore là, ou cette personne (l'ombre) n'a pas de portrait en fête. En boucle au-delà de 8 secondes.
export const happy = (id, t) => frame(id, t)?.cv || null;
// Le même dans le cadre de bois d'un portrait, sur une toile de `side` pixels (ui/portraits.js drawFace), pour la boîte d'un conseiller ;
// en gros pixels, un point sur deux.
export function happyFace(id, t, side) {
  const px = frame(id, t)?.px;
  return px ? framed((grain) => (grain === 2 ? px : px.filter((_, i) => i % 2 === 0 && Math.floor(i / SIDE) % 2 === 0)), side) : null;
}
function frame(id, t) {
  const set = setNow(), who = loaded[set]?.[id], key = `${set}|${id}`;
  if (!who) { if (loading[set] === undefined) loadHappy(set); return null; }
  if (!reels.has(key)) reels.set(key, reel(who));
  return reels.get(key)(Math.floor((Math.max(0, t) * 1000) / FRAME_MS + 1e-6) % who.film.length);
}
