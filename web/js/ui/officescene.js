// Le bureau (officepx.js) dans les films : la pièce entière, sa vue comprise, à la hauteur de l'image (600 × 336, trois pixels
// par unité de scène). Elle est plus large que l'image : le film la centre, ou la cadre sur la place d'un objet.
import { OFFICE, officePicture, officeArtVersion, warmOffice, darkRoom, withView, honourSpot } from './officepx.js';

const PIC = { w: 600, h: 336, res: 3 }; // l'image d'un film, et ses pixels par unité de scène
const K = PIC.h / OFFICE.h; // pixels de l'image par pixel du dessin

function sized(img) { // à la hauteur de l'image d'un film
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(OFFICE.w * K); canvas.height = PIC.h;
  const g = canvas.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}
function paint(o) {
  const p = officePicture(o);
  return p && { canvas: sized(withView(p)) };
}
// Repeint quand l'emblème ou les trophées, chargés à part, arrivent.
function fresh(make) {
  let ver = -1, made = null;
  return () => {
    const v = officeArtVersion();
    if (v !== ver) { ver = v; made = make() || made; }
    return made;
  };
}

/**
 * Le bureau d'une compagnie pour une scène. o : tier, shadow, color, logo, model, held (voir officePicture).
 * Renvoie une fonction qui donne { canvas } (null tant que la pièce charge) : elle repeint quand l'emblème ou les trophées,
 * chargés à part, arrivent (la scène l'appelle à chaque image, c'est gratuit le reste du temps).
 */
export function officeShot(o) {
  warmOffice(o.tier, o.shadow, o.held);
  return Object.assign(fresh(() => paint(o)), { o });
}
/**
 * Le même bureau (shot : un officeShot) en couches, pour le film qui s'y joue (bigoffice.js) : une fonction qui donne, une fois tout
 * chargé, { lit, dark (la pièce, fenêtres transparentes, lampes allumées et éteintes), front (la découpe de ce qui est devant
 * qui s'assoit au bureau), view (la photo de la vue), at (sa place, pixels de l'image), juke (son milieu, son haut) }.
 */
export function officeLayers({ o }) {
  darkRoom(o.tier, o.shadow, o.held);
  return fresh(() => {
    const p = officePicture(o), off = officePicture({ ...o, off: true });
    return p && off && { lit: sized(p.room), dark: sized(off.room), front: sized(off.front), view: p.view, at: p.at.map((v) => v * K), juke: { x: (p.juke.x + p.juke.w / 2) * K, y: p.juke.y * K } };
  });
}

// Attend que des bureaux (officeShot) soient peints au complet, emblèmes et trophées compris : pour une image prise une seule fois.
export async function officeReady(...shots) {
  for (let i = 0, ver = -1; i < 40; i++) {
    if (shots.every((s) => s()) && ver === officeArtVersion()) return;
    ver = officeArtVersion();
    await new Promise((ok) => setTimeout(ok, 120));
  }
}

// Abscisse (unités de scène) où poser le bureau : centré, ou cadré sur la place d'un objet, à côté du capitaine qui se tient au milieu.
export function officeLeft(shot, spot = null, W = PIC.w / PIC.res) {
  const w = (shot ? shot.canvas.width : OFFICE.w * K) / PIC.res;
  const x = spot ? Math.max(W - w, Math.min(0, W * (spot.x < OFFICE.w / 2 ? 0.28 : 0.72) - (spot.x * K) / PIC.res)) : (W - w) / 2;
  return Math.round(x * PIC.res) / PIC.res; // calé sur les pixels du canevas
}
// Dessine le bureau dans la scène (transformation de la scène déjà posée).
export function drawOfficeShot(g, shot, left) {
  if (shot) g.drawImage(shot.canvas, left, 0, shot.canvas.width / PIC.res, PIC.h / PIC.res);
}
// Place d'un trophée ou d'un méfait dans le bureau, en unités de scène : { x, y, w, h }.
export function spotRect(spot, left) {
  const k = K / PIC.res, h = spot.h * k, w = h * 0.75;
  return { x: left + spot.x * k - w / 2, y: spot.y * k - h, w, h };
}
export { honourSpot };
