// Le colis de l'offre dans les films (ui/parcelart.js : le même dessin que sur sa carte), à sa vraie taille à côté des hommes (choix du
// propriétaire, 2026-12-24 : « you cannot keep a barrel in hand », « crate carton trunks suitcase cannot be in hand »). Presque tout se
// pose par terre ; le tapis se porte à l'épaule ; seul le cadeau tient dans une main. Sans allure (vieille note), le paquet brun de bigmob.js.
import { oval } from './bigfilm.js';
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
  const [n, k0] = REAL[look.kind][look.size], img = parcelSprite({ ...look, size: n }), k = Math.max(1, Math.round((k0 * s) / 5));
  return { img, k, w: img.width * k, h: img.height * k, grip: look.kind === 3 || look.kind === 4 }; // grip : la valise et le sac se prennent par le milieu
}
export const paintGoods = (g, b, x, y) => { g.imageSmoothingEnabled = false; g.drawImage(b.img, Math.round(x - b.w / 2), Math.round(y - b.h), b.w, b.h); }; // (x, y) : le bas, au milieu
export const setDown = (g, b, x, y) => { g.save(); g.globalAlpha = 0.55; oval(g, x + 2, y, b.w / 2 + 5, 4, '#0a0a12'); g.restore(); paintGoods(g, b, x, y + 1); }; // posé par terre, son ombre dessous
