// Les fins de partie en grand écran (choix du propriétaire 2026-12-22 : « I would love to see the big picture for our endings ») :
// les histoires approuvées le 2026-12-15, redessinées. Un film par chanson, de sa longueur ; une suite de plans par fichier.
import { R } from './pixel.js';
import { GW, GH, bigFilm } from './bigfilm.js';
import { DOM } from './bigend-pavillon.js';
import { REP } from './bigend-ports.js';
import { LEG } from './bigend-saga.js';
import { SHA } from './bigend-ombre.js';
import { TIME } from './bigend-soleil.js';
import { LOST } from './bigend-quai.js';

const FILMS = { endDomination: DOM, endReputation: REP, endLegend: LEG, endShadow: SHA, end: TIME, endLost: LOST };
export const END_FILM_LENGTH = Object.fromEntries(Object.entries(FILMS).map(([id, film]) => [id, film[film.length - 1][1]])); // en secondes : la chanson
// Le film o.variant à la seconde t : le plan en cours, un fondu au noir bref à chaque raccord ; un quatrième terme change sa vitesse, 0 coupe net (sur un coup de tambour).
export const paintBigEnding = bigFilm((g, t, o) => {
  const film = FILMS[o.variant] || TIME, end = film[film.length - 1][1], shot = film.find(([a, b]) => t >= a && t < b) || film[film.length - 1];
  shot[2](g, t - shot[0], o);
  const near = Math.min(t * (film[0][3] || 1), Math.max(0, end - t), ...film.slice(1).map(([a, , , k = 3]) => k ? Math.abs(t - a) * k : 1));
  if (near < 1) { g.globalAlpha = 1 - near; R(g, 0, 0, GW, GH, '#000000'); g.globalAlpha = 1; }
});
