// Ce que partagent les jeux du Trident (sim/trident.js, un fichier par jeu ici) : les compagnies en lice, ce qu'elles valent
// ensemble, les dates de l'été, et les tirages (à part : la suite aléatoire de la partie ne bouge pas).
import { netWorth } from '../core.js';
import { rand01, START_YEAR } from '../util.js';

export const alive = (state) => state.companies.filter((c) => !c.bankrupt);
// Ce que valent toutes les compagnies ensemble : la mesure des prix de Leo, de Max et de la caisse de Viktor.
export const allWorth = (state) => alive(state).reduce((a, c) => a + Math.max(0, netWorth(state, c.id)), 0);
export const rounded = (v, step = 1e5) => Math.round(v / step) * step;
// Heure de jeu d'un jour ({ month, day }) de cette année.
export const dayOf = (year, { month, day }) => (Date.UTC(year, month, day) - Date.UTC(START_YEAR, 0, 1)) / 3600e3;
export const draw = (state, year, ...k) => rand01(state.seed, 'trident', year, ...k);
export const oneOf = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];
// Le défi en cours, si c'est ce jeu et qu'il est ouvert (null sinon).
export function live(state, game = null) {
  const now = state.trident?.now;
  return now && !now.closed && (!game || now.game === game) ? now : null;
}
// Classement d'un jeu où l'on compte : le plus haut, puis le premier arrivé à ce nombre. rows : { cid, v, t, ok }.
export const byCount = (rows) => rows.sort((a, b) => (b.ok - a.ok) || b.v - a.v || (a.t ?? Infinity) - (b.t ?? Infinity) || a.cid - b.cid);
