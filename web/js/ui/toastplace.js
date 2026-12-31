// La place des messages (#toasts) : sous la carte du conseiller, la carte de Petruța ou la lettre du mois quand ils se croisent, jamais
// dessus (les nouvelles, elles, attendent que le conseiller parte : ui/dom.js waitToasts ; choix du propriétaire, 2026-12-29 : en vingt jours à la vitesse la plus rapide, 61 messages sur 62 en cachaient une). Ailleurs,
// leur place d'avant, celle de style.css.
import { localRect, viewport } from './scale.js';

const GAP = 8, FOOT = 46; // écart sous la carte ; ce qui reste libre en bas de l'écran
export function placeToasts() {
  const root = document.getElementById('toasts');
  if (!root?.childElementCount) { if (root?.style.top) root.style.top = ''; return; }
  const cards = [...document.querySelectorAll('.adv-box, .calm-card, .passing-card')].filter((x) => !x.hidden);
  if (!cards.length) { root.style.top = ''; return; }
  const r = localRect(root), home = root.style.top ? parseFloat(root.dataset.home) : r.top, tall = r.height;
  let top = home;
  for (const b of cards.map((x) => localRect(x)).sort((a, z) => a.top - z.top)) if (b.right > r.left && b.left < r.right && b.top < top + tall && b.bottom + GAP > top) top = b.bottom + GAP;
  // Une carte aussi haute que l'écran : les messages restent au-dessus du bord du bas.
  top = Math.max(home, Math.min(top, viewport().h - FOOT - tall));
  root.dataset.home = home;
  root.style.top = top > home + 1 ? `${Math.round(top)}px` : '';
}

// La place d'une carte qui parle (le conseiller, ui/advisors.js ; l'hôte de passage, ui/guestvisit.js) : à gauche, par-dessus la
// colonne des opportunités (choix du propriétaire, 2026-12-12), son bord gauche sur celui de la colonne, son haut sous le bouton
// « Opportunités (n) » (le compte reste lisible), jusqu'au panneau ouvert (ou au rail) ; compact : plus petite quand la place
// manque. Sans opportunité, la colonne est cachée mais garde sa place (ui/opps.js pose top, bottom et width même alors).
export function talkPlace() {
  const { w: W, h: H } = viewport();
  const col = document.querySelector('.opps'), cs = col && getComputedStyle(col);
  const left = (cs && parseFloat(cs.left)) || 12;
  let top = (col && parseFloat(col.style.top)) || 70;
  const btn = col && !col.hidden && cs.display !== 'none' && col.querySelector('.opps-toggle');
  if (btn) { const r = localRect(btn); if (r.height > 0) top = r.bottom + 6; } // (fixe : pas d'offsetParent)
  const bottom = H - ((col && parseFloat(col.style.bottom)) || 46);
  let right = W - 12;
  const panel = document.querySelector('#panel'), rail = document.querySelector('.rail');
  if (panel && !panel.hidden) right = Math.min(right, localRect(panel).left - 14);
  else if (rail) right = Math.min(right, localRect(rail).left - 14);
  const room = Math.max(320, right - left), compact = room < 700;
  return { compact, left: Math.round(left), top: Math.round(top), width: Math.min(compact ? 600 : 760, room), tall: Math.max(200, Math.round(bottom - top)) };
}
