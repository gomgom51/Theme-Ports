// Le moment où le joueur apprend que l'apparence du jeu se choisit (choix du propriétaire, 2026-12-24 : « make the player know he
// can choose from this at a given point in time » → la première traversée) : une carte, une seule fois par appareil, quand un
// navire est en mer, que le temps court et que rien d'autre ne demande le joueur. Une partie déjà commencée la voit aussi.
// Toucher un aspect l'essaie aussitôt ; la carte attend la réponse, et laisse sa place à tout ce qui presse.
import { KEYS, readFlag, writeFlag } from './storage.js';
import { showCalm, hideCalm, calmKey } from './calm.js';
import { guideFace, cardSays } from './advisors.js';
import { readyLooks } from './looks.js';
import { filmOn } from './smallfilm.js';
import { toast, windowOpen } from './dom.js';
import { shipsOf } from '../sim/core.js';

const KEY = 'looks', QUIET = 3000; // calme à l'écran avant qu'elle se montre (ms)
let told = null, since = 0;
const done = () => (told ??= readFlag(KEYS.looksTold, false));
// Le joueur a répondu, ou il a trouvé le panneau tout seul : elle ne reviendra plus.
export function looksTold() { if (done()) return; told = true; writeFlag(KEYS.looksTold, true); hideCalm(KEY); }

// À chaque image, après la lettre du mois et la première partie guidée.
export function lookTick(app) {
  if (done()) return;
  const open = calmKey() === KEY, now = performance.now();
  if (app.mode !== 'game') { since = 0; if (open) hideCalm(KEY); return; }
  if (app.ui.panel?.type === 'looks') { looksTold(); return; }
  const c = app.company(), free = c?.human && !app.state.over && !app.ui.panel && (open || (!calmKey() && app.speed > 0 && !app.audio.busy() && !filmOn()))
    && !app.sceneQueue?.length && !windowOpen() && !document.querySelector('.adv-box:not([hidden])') && shipsOf(app.state, c.id).some((s) => s.status === 'sea');
  if (!free) { since = 0; if (open) hideCalm(KEY); return; }
  since ||= now;
  if (open || now - since < QUIET) return;
  const who = c.advisor?.picked ? c.advisor.id : 'petruta';
  const card = showCalm(KEY, KEY, {
    big: true, face: guideFace(who, 176), title: 'Pendant la traversée', body: ['Le même monde peut changer de visage. Essayez : le jeu change aussitôt.', readyLooks(app)],
    buttons: [
      { label: 'Garder cet aspect', kind: 'primary', on: () => { looksTold(); toast('Pour en changer : menu ☰, Affichage.', { timeout: 5000 }); } },
      { label: 'Plus de choix', kind: 'link', on: () => { looksTold(); app.open('looks'); } },
    ],
  });
  if (!card) return;
  card.classList.add('looks');
  cardSays(app, who, card, [...card.querySelectorAll('.calm-main > p')], KEY);
}
