// L'étoile de la Mafia (choix du propriétaire, 2026-12-10) : argent, contour violet, le niveau du gang (1 à 4) dedans.
// Partout où la confiance d'un gang se lit : carte des contacts, page du port, page de la flotte fantôme, noms des huit
// ports sur la carte. Sur la carte de l'ordre des mers, la même étoile, sans chiffre, à la place du couteau
// (le couteau reste le symbole de la flotte fantôme : médaille, méfaits).
import { h } from './dom.js';
import { tr } from '../i18n.js';
import { STAR_NAMES } from '../sim/mafia.js';

export const STAR = 'M32 4L39.6 21.6L58.6 23.3L44.2 35.9L48.5 54.6L32 44.8L15.5 54.6L19.8 35.9L5.4 23.3L24.4 21.6Z';
const SHADE = 'M32 30L58.6 23.3L48.5 54.6L32 44.8Z';
const LIGHT = 'M32 9L27 22.5L12 24L22 25L32 12Z';
export const STAR_COL = { fill: '#b4bdc2', shade: '#8a959b', light: '#f1f4f5', edge: '#5b3a8c', ink: '#4a2d75', white: '#fbf8f1' };
let uid = 0;
// Le dessin, en SVG (64 × 64). level 0 : un gang qui ne vous connaît pas, l'étoile vide, sans chiffre.
// digit : le niveau dedans ; edge : la couleur du contour (blanc : le contour de l'étoile d'or sur la carte de l'ordre des mers).
export function starSVG(level, { digit = true, edge = STAR_COL.edge, cls = 'mafia-star-svg' } = {}) {
  const id = `ms${++uid}`;
  if (!level) return `<svg viewBox="0 0 64 64" class="${cls}" aria-hidden="true"><path d="${STAR}" fill="none" stroke="${edge}" stroke-width="4" stroke-linejoin="round" stroke-dasharray="5 4" opacity="0.7"/></svg>`;
  return `<svg viewBox="0 0 64 64" class="${cls}" aria-hidden="true"><clipPath id="${id}"><path d="${STAR}"/></clipPath>`
    + `<path d="${STAR}" fill="${STAR_COL.fill}"/><path d="${SHADE}" fill="${STAR_COL.shade}" clip-path="url(#${id})"/><path d="${LIGHT}" fill="${STAR_COL.light}" clip-path="url(#${id})"/>`
    + `<path d="${STAR}" fill="none" stroke="${edge}" stroke-width="4.2" stroke-linejoin="round"/>`
    + (digit ? `<text x="32" y="40.5" text-anchor="middle" font-family="Saira, sans-serif" font-weight="800" font-size="19" fill="${STAR_COL.ink}">${level}</text>` : '')
    + '</svg>';
}
// L'étoile dans le texte (span), avec son nom au survol.
export const starEl = (level, { size = 20, title = null } = {}) => h('span.mafia-star', { 'data-no-tr': '', style: { '--s': `${size}px` }, title: tr(title ?? `✮${level} · ${STAR_NAMES[level]}`), html: starSVG(level) });
// Sur un canevas (noms des ports de la carte) : centre (x, y), taille s en pixels.
const paths = {};
const P = (d) => (paths[d] ??= new Path2D(d));
export function drawStar(g, x, y, s, level) {
  const k = s / 64;
  g.save();
  g.translate(x - s / 2, y - s / 2);
  g.scale(k, k);
  g.fillStyle = STAR_COL.fill; g.fill(P(STAR));
  g.save(); g.clip(P(STAR)); g.fillStyle = STAR_COL.shade; g.fill(P(SHADE)); g.fillStyle = STAR_COL.light; g.fill(P(LIGHT)); g.restore();
  g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = STAR_COL.edge; g.stroke(P(STAR));
  g.fillStyle = STAR_COL.ink; g.font = '800 21px Saira, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText(String(level), 32, 41);
  g.restore();
}
