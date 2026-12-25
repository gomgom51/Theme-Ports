// Le capitaine du joueur (choix du propriétaire, 2026-12-22, repeint le 2026-12-24 dans le style des autres portraits) : le vieux capitaine des
// films (barbe grise, casquette blanche, caban marine), quatre humeurs du même homme. L'emblème de la compagnie est l'insigne de sa
// casquette ; sa couleur est sur la cravate, la couverture ou la bouée. Il tient la place du portrait d'un joueur au Classement et au
// QG stratégique (ui/figures.js) ; l'humeur se choisit à l'écran « Nouvelle partie », puis quand on veut (ui/identity.js). Dessins : tools/portraits/captains.py.
import { hex } from './advisorkit.js';
import { badgeAt } from './capbadge.js';
import { drawing, framed, inks, palette, unpack } from './portraits.js';

// Le nom de chaque humeur, au survol de son image ; la clé est gardée dans la partie (company.mood).
export const CAPTAIN_MOODS = { jolly: 'Jovial', angry: 'En colère', sleepy: 'Endormi', afraid: 'Effrayé' };
// Les humeurs d'avant (v0.101 à v0.103), encore dans des sauvegardes : la plus proche des quatre.
const OLD_MOODS = { proud: 'jolly', shady: 'jolly', fierce: 'angry', weary: 'sleepy' };

// Le bleu peint devient la couleur de la compagnie, plus clair ou plus sombre comme lui.
const luma = ([r, g, b]) => r * 0.3 + g * 0.59 + b * 0.11, BLUE = luma([10, 80, 200]);
function tinted(blue, color) {
  const t = luma(blue) / BLUE;
  return hex(color).map((v) => Math.floor(t <= 1 ? v * t : v + (255 - v) * Math.min(1, (t - 1) * 0.5)));
}
export const moodOf = (mood) => OLD_MOODS[mood] || (CAPTAIN_MOODS[mood] ? mood : 'jolly');
export function captainImage(mood, color, logo, side) {
  return framed((grain) => drawing('CAPTAINS', moodOf(mood), grain, ({ pal, tint, badge: [x0, y0], px }, n) => {
    const colors = palette(pal), out = unpack(inks(colors.map((c, i) => (i < colors.length - tint ? c : tinted(c, color)))), px, n);
    badgeAt({ set: (x, y, c) => { out[y * n + x] = inks([hex(c)])[0]; } }, logo, x0 + 0.5, y0 + 0.5);
    return out;
  }), side);
}
