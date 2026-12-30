// Le colis de l'offre dans les films (ui/parcelart.js : le même dessin que sur sa carte), à sa vraie taille à côté des hommes (choix du
// propriétaire, 2026-12-24 : « you cannot keep a barrel in hand », « crate carton trunks suitcase cannot be in hand »). Presque tout se
// pose par terre ; le tapis se porte à l'épaule ; seul le cadeau tient dans une main. Sans allure (vieille note), le paquet brun de bigmob.js.
import { R } from './pixel.js';
import { oval, keep, sheet } from './bigfilm.js';
import { beam, tilted } from './bigcast.js';
import { parcel } from './bigitems.js';

import { parcelSprite } from './parcelart.js';

// Par emballage, pour une petite, une moyenne et une grosse paie : le dessin pris (0 à 2) et son agrandissement, pour un homme de 1,75 m
// haut de 140 points (échelle 5). Un tonneau monte de 0,5 à 0,95 m, une malle fait de 0,7 à 1,3 m de large, un cadeau de 0,3 à 0,5 m.
const REAL = [
  [[2, 1], [1, 2], [2, 2]], // carton
  [[0, 2], [1, 2], [2, 2]], // caisse
  [[0, 2], [1, 2], [2, 2]], // malle
  [[1, 1], [2, 1], [1, 2]], // valise
  [[0, 2], [1, 2], [2, 2]], // sac
  [[0, 2], [1, 2], [2, 2]], // tonneau
  [[0, 2], [1, 2], [2, 2]], // tapis
  [[0, 1], [1, 1], [2, 1]], // cadeau
];
export const wayOf = (look) => (!look ? null : look.kind === 6 ? 'shoulder' : look.kind === 7 ? 'hand' : 'ground');
// Le dessin et sa taille à l'écran, à côté d'un homme à l'échelle s (5 dans la plupart des films) ; toujours un nombre entier de points.
export function goods(look, s = 5) {
  const [n, k0] = REAL[look.kind][look.size], sprite = (size) => parcelSprite({ ...look, size }); let img = sprite(n), k = Math.round((k0 * s) / 5);
  if (k0 * s < 3.75) { const w = (img.width * k0 * s) / 5; k = 1; img = [0, 1, 2].map(sprite).reduce((a, c) => (Math.abs(c.width - w) < Math.abs(a.width - w) ? c : a)); } // au loin : le dessin le plus proche de la bonne taille
  return { img, k, w: img.width * k, h: img.height * k, grip: look.kind === 3 || look.kind === 4 }; // grip : la valise et le sac se prennent par le milieu
}
// Le même, le tapis debout sur sa tranche (la spirale en haut).
export function upright(look, s = 5) {
  const b = goods(look, s); if (look.kind !== 6) return b;
  const { width: w, height: hh } = b.img; return { ...b, w: b.h, h: b.w, img: keep(`parcel-up${w}|${look.tone}`, () => sheet(hh, w, (q) => { q.translate(hh, 0); q.rotate(Math.PI / 2); q.drawImage(b.img, 0, 0); })) };
}
export const paintGoods = (g, b, x, y) => { g.imageSmoothingEnabled = false; g.drawImage(b.img, Math.round(x - b.w / 2), Math.round(y - b.h), b.w, b.h); }; // (x, y) : le bas, au milieu
export const setDown = (g, b, x, y) => { g.save(); g.globalAlpha = 0.55; oval(g, x + 2, y, b.w / 2 + 5, 4, '#0a0a12'); g.restore(); paintGoods(g, b, x, y + 1); }; // posé par terre, son ombre dessous
// Ce qui passe de main en main : le cadeau de l'offre, ou sans allure le paquet brun (k : son échelle).
export const handful = (look, s, k) => (look ? (g, x, y) => paintGoods(g, goods(look, s), x, y) : (g, x, y) => parcel(g, x, y, k));
// La main posée à plat sur le couvercle : le bras part de l'épaule (sx, sy), la main se pose en hx, à la hauteur top.
export const restOn = (g, sx, sy, hx, top, w, c, skin) => { const hy = top - w * 0.4, ex = sx + (hx - sx) * 0.55, ey = Math.min(sy + (hy - sy) * 0.4, top - w * 0.6); beam(g, sx, sy, ex, ey, w, c); beam(g, ex, ey, hx, hy, w * 0.86, c); R(g, hx - w * 0.42, top - w * 0.8, w * 0.84, w * 0.84, skin); };
// Le diable : un gros colis debout dessus, qu'on tire derrière soi vers la droite. a : l'inclinaison ; rend la poignée.
export function handTruck(g, b, x, y, a = 0) {
  const px = x + b.w / 2 + 5, H = Math.max(b.h + 10, 76), paint = (q) => { paintGoods(q, b, x, y - 3); R(q, x - b.w / 2 - 2, y - 3, b.w + 8, 4, '#4c545e'); R(q, px - 3, y - H, 5, H - 4, '#c8402e'); R(q, px - 3, y - H, 2, H - 4, '#e8705c'); R(q, px - 3, y - H, 15, 5, '#20222a'); oval(q, px + 1, y - 6, 8, 8, '#14141a'); oval(q, px + 1, y - 6, 3, 3, '#8c929c'); };
  g.save(); g.globalAlpha = 0.55; oval(g, x + 4, y + 1, b.w / 2 + 9, 4, '#0a0a12'); g.restore(); if (a > 0.01) tilted(g, a, px, y - 2, paint); else paint(g);
  return [px + 9 * Math.cos(a) + H * Math.sin(a), y - 2 + 9 * Math.sin(a) - H * Math.cos(a)];
}
