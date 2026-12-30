// Le capitaine du joueur (choix du propriétaire, 2026-12-22, repeint le 2026-12-24 dans le style des autres portraits) : le vieux capitaine des
// films (barbe grise, casquette blanche, caban marine), huit humeurs du même homme ; puis la capitaine rousse (son choix, 2026-12-30), quatre
// humeurs de la même femme. L'emblème de la compagnie est l'insigne de la casquette ; sa couleur est sur la cravate, le foulard, la couverture
// ou la bouée. Le portrait choisi tient la place de celui d'un joueur au Classement et au QG stratégique (ui/figures.js) ; il se choisit à
// l'écran « Nouvelle partie », puis quand on veut (ui/identity.js). Dessins : tools/portraits/captains.py.
import { hex } from './advisorkit.js';
import { badgeAt } from './capbadge.js';
import { drawing, framed, inks, palette, unpack } from './portraits.js';

// Le nom de chaque humeur, au survol de son image ; la clé est gardée dans la partie (company.mood).
export const CAPTAIN_MOODS = {
  jolly: 'Jovial', proud: 'Fier', fierce: 'Farouche', shady: 'Louche', angry: 'En colère', weary: 'Épuisé', sleepy: 'Endormi', afraid: 'Effrayé',
  herJolly: 'Joviale', herFierce: 'Farouche', herAngry: 'En colère', herSleepy: 'Endormie',
};

// Le bleu peint devient la couleur de la compagnie, plus clair ou plus sombre comme lui.
const luma = ([r, g, b]) => r * 0.3 + g * 0.59 + b * 0.11, BLUE = luma([10, 80, 200]);
function tinted(blue, color) {
  const t = luma(blue) / BLUE;
  return hex(color).map((v) => Math.floor(t <= 1 ? v * t : v + (255 - v) * Math.min(1, (t - 1) * 0.5)));
}
export const moodOf = (mood) => (CAPTAIN_MOODS[mood] ? mood : 'jolly');
export function captainImage(mood, color, logo, side) {
  return framed((grain) => drawing('CAPTAINS', moodOf(mood), grain, ({ pal, tint, badge: [x0, y0], px }, n) => {
    const colors = palette(pal), out = unpack(inks(colors.map((c, i) => (i < colors.length - tint ? c : tinted(c, color)))), px, n);
    badgeAt({ set: (x, y, c) => { out[y * n + x] = inks([hex(c)])[0]; } }, logo, x0 + 0.5, y0 + 0.5);
    return out;
  }), side);
}
