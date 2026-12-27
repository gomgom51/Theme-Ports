// Ce que partagent les jeux du Trident (sim/trident.js, un fichier par jeu ici) : les compagnies en lice, ce qu'elles valent
// ensemble, les dates de l'été, et les tirages (à part : la suite aléatoire de la partie ne bouge pas).
import { bookNow, bookTotal, netWorth } from '../core.js';
import { rand01, START_YEAR } from '../util.js';

export const alive = (state) => state.companies.filter((c) => !c.bankrupt);
// Ce que valent toutes les compagnies ensemble : la mesure des prix de Leo, de Max et de la caisse de Viktor.
export const allWorth = (state) => alive(state).reduce((a, c) => a + Math.max(0, netWorth(state, c.id)), 0);
// À qui est ce port gagné chez Petruța (company.harbours) ?
export const harbourOwner = (state, port) => state.companies.find((c) => !c.bankrupt && c.harbours?.includes(port)) || null;
export const rounded = (v, step = 1e5) => Math.round(v / step) * step;
// Heure de jeu d'un jour ({ month, day }) de cette année.
export const dayOf = (year, { month, day }) => (Date.UTC(year, month, day) - Date.UTC(START_YEAR, 0, 1)) / 3600e3;
export const draw = (state, year, ...k) => rand01(state.seed, 'trident', year, ...k);
export const oneOf = (list, r) => list[Math.min(list.length - 1, Math.floor(r * list.length))];
// Les comptes d'une compagnie sans les rachats ni les prix du Trident : ce que gagnent ses navires et son commerce.
export const profitMark = (state, c) => { const b = bookNow(state, c, 'total'); return bookTotal(b) - (b.rachats || 0) - (b.trident || 0); };
// Ce qu'une compagnie a gagné depuis le 1er juin.
export const summerProfit = (state, c) => Math.round(profitMark(state, c) - (state.trident.mark?.[c.id] ?? profitMark(state, c)));
// Le défi en cours, si c'est ce jeu et qu'il est ouvert (null sinon).
export function live(state, game = null) {
  const now = state.trident?.now;
  return now && !now.closed && (!game || now.game === game) ? now : null;
}
// Les associées d'une compagnie cet été (pairs.js) : celles de son équipe encore en vie.
export const matesOf = (state, cid) => (live(state, 'pairs')?.data.teams.find((t) => t.includes(cid)) || []).filter((id) => id !== cid && !state.companies[id].bankrupt);
// Ce port n'a rien à voir avec le défi : l'écran n'en dit rien.
export const NOT_HERE = 'Rien à y faire pour le défi.';
// Classement d'un jeu où l'on compte : le plus haut, puis le premier arrivé à ce nombre. rows : { cid, v, t, ok }.
export const byCount = (rows) => rows.sort((a, b) => (b.ok - a.ok) || b.v - a.v || (a.t ?? Infinity) - (b.t ?? Infinity) || a.cid - b.cid);
