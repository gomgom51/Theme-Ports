// Le courtier maritime a un visage (choix du propriétaire, 2026-12-13) : Augustin Carène, « le Sommelier », l'homme au
// costume gris et à la clochette des scènes du quai. En tête des onglets Occasion et Vendre : son buste dans un cadre de
// laiton (pas le bois des conseillers : il tient boutique, il ne conseille pas), son nom, une réplique tirée de ce qui est
// à l'écran. Il parle des coques comme des grands crus, jamais d'argent. Un décor seulement : aucune règle ni aucun prix
// ne dépend de lui, et ses répliques ne disent rien que la liste ne montre déjà (règle n° 1 : les chiffres sont sur les
// cartes). Portrait : ui/brokercast.js.
import { h } from './dom.js';
import { crispSide } from './scale.js';
import { registerNames } from '../i18n.js';
import { W } from './advisorkit.js';
import { drawAugustin } from './brokercast.js';
import { brokerQuip } from '../data/eggs.js';

export const BROKER = { name: 'Augustin Carène', first: 'Augustin' };
// Noms propres intraduisibles, même dans une phrase (« Augustin a trouvé votre navire »).
registerNames([BROKER.name, BROKER.first]);

// Bienvenue : une réplique par semaine de jeu (la liste du courtier se renouvelle chaque semaine), la même d'un
// rafraîchissement du panneau à l'autre.
const GREET = [
  'Chaque coque a son millésime. Goûtez, comparez, prenez votre temps.',
  'Un vieux cargo, c\'est comme un vieux bordeaux : du caractère… et quelques surprises.',
  'Un navire se juge comme un vin : à l\'âge, à la robe, à la tenue.',
];
const WEEK = 7 * 24; // heures de jeu
// kind : 'alert' (une annonce de vos alertes est en vente), 'none' (rien dans vos moyens), 'kept' (les navires de départ
// gardés pour vous : n, port), 'sell' (onglet Vendre), sinon la bienvenue. company : le nom de la compagnie, pour sa
// réplique d'œuf de nom (data/eggs.js, brokerQuip) : ses semaines-là, elle passe avant la bienvenue et les navires gardés
// (chaque carte gardée le dit déjà : « réservé pour vous »), jamais avant une alerte ni « rien dans vos moyens ».
export function brokerLine(state, kind, { n = 0, port = '', company = '' } = {}) {
  if (kind === 'alert') return 'Votre cuvée est arrivée. Elle ne restera pas longtemps en cave.';
  if (kind === 'none') return 'Rien dans vos moyens cette semaine. La cave se renouvelle : repassez.';
  if (kind === 'sell') return 'Vous vous séparez d\'un cru ? Je lui trouverai une bonne table.';
  const week = Math.floor(state.t / WEEK), quip = brokerQuip(company);
  if (quip && week % quip.every === 0) return quip.line;
  if (kind === 'kept') return n > 1
    ? `J'ai mis quelques bouteilles de côté pour vous à ${port}. Personne n'y touchera ce mois-ci.`
    : `J'ai mis une bouteille de côté pour vous à ${port}. Personne n'y touchera ce mois-ci.`;
  return GREET[week % GREET.length];
}

// Le buste, peint une fois (au repos), à un nombre entier de pixels de l'écran par pixel du dessin : 3 pixels par pixel en
// 1080p, 4 en 1440p (deux fois la taille d'avant, demande du propriétaire 2026-12-13 : « il est si petit ! »).
let bust = null;
function bustEl() {
  const cv = h('canvas.bk-face', { width: W, height: W, 'aria-hidden': 'true' });
  if (!bust) { const p = drawAugustin(); bust = new ImageData(p.rgba(), p.w, p.h); }
  cv.getContext('2d').putImageData(bust, 0, 0);
  const px = crispSide(240, W);
  cv.style.width = `${px}px`; cv.style.height = `${px}px`;
  return cv;
}

// Le comptoir : le buste, le nom, la réplique dans sa bulle, puis ce que l'onglet place à côté de lui (lignes d'aide, filtres).
export function brokerDesk(text, hints = []) {
  return h('div.bk-desk', [bustEl(), h('div.bk-talk', [h('div.bk-name', BROKER.name), h('p.bk-line', text), ...hints])]);
}
