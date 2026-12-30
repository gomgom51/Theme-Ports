// Petits calculs du dessin, sans rien toucher de la page : ils servent aux films (ui/pixel.js), à la carte et à ses travailleurs de fond
// (ui/tilekit.js). Un calcul que deux dessins refont se met ici, une seule fois.
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
// 0 avant a, 1 après b, une courbe douce entre les deux.
export const smoothstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// « #rrggbb » → [r, v, b] de 0 à 255, et retour.
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
// Trame ordonnée 4 × 4, de 0 à 15 ; bay(x, y) : son seuil à cette place, de 0 à 1.
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] / 16;
// Hasard fixe : toujours le même tirage pour les mêmes nombres. hash : un entier ; rnd : de 0 à 1.
export const hash = (a, b) => {
  let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return (x ^ (x >>> 16)) >>> 0;
};
export const rnd = (i) => hash(i, 0) / 4294967296;
