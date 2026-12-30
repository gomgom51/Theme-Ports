// La place des messages (#toasts) : sous la carte du conseiller, la carte de Petruța ou la lettre du mois quand ils se croisent, jamais
// dessus (les nouvelles, elles, attendent que le conseiller parte : ui/dom.js waitToasts ; choix du propriétaire, 2026-12-29 : en vingt jours à la vitesse la plus rapide, 61 messages sur 62 en cachaient une). Ailleurs,
// leur place d'avant, celle de style.css.
import { localRect, viewport } from './scale.js';

const GAP = 8, FOOT = 46; // écart sous la carte ; ce qui reste libre en bas de l'écran
export function placeToasts() {
  const root = document.getElementById('toasts');
  if (!root?.childElementCount) { if (root?.style.top) root.style.top = ''; return; }
  const cards = [...document.querySelectorAll('.adv-box, .calm-card')].filter((x) => !x.hidden);
  if (!cards.length) { root.style.top = ''; return; }
  const r = localRect(root), home = root.style.top ? parseFloat(root.dataset.home) : r.top, tall = r.height;
  let top = home;
  for (const b of cards.map((x) => localRect(x)).sort((a, z) => a.top - z.top)) if (b.right > r.left && b.left < r.right && b.top < top + tall && b.bottom + GAP > top) top = b.bottom + GAP;
  // Une carte aussi haute que l'écran : les messages restent au-dessus du bord du bas.
  top = Math.max(home, Math.min(top, viewport().h - FOOT - tall));
  root.dataset.home = home;
  root.style.top = top > home + 1 ? `${Math.round(top)}px` : '';
}
