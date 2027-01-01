// Le courtier maritime a un visage (choix du propriétaire, 2026-12-13) : Augustin Carène, « le Sommelier », l'homme au
// costume gris et à la clochette des scènes du quai. En tête de l'onglet Occasion : son buste dans un cadre de
// laiton (pas le bois des conseillers : il tient boutique, il ne conseille pas), son nom, une réplique tirée de ce qui est
// à l'écran. Il parle des coques comme des grands crus, jamais d'argent. Un décor seulement : aucune règle ni aucun prix
// ne dépend de lui, et ses répliques ne disent rien que la liste ne montre déjà (règle n° 1 : les chiffres sont sur les
// cartes). Portrait : tools/portraits/people/augustin.mjs, posé par ui/portraits.js ; il parle comme les conseillers.
import { h } from './dom.js';
import { registerNames } from '../i18n.js';
import { bareImage, drawFace, fitFace } from './portraits.js';
import { timeline, FRAME_MS } from './advisors.js';
import { animationsOn } from './motion.js';
import { brokerQuip } from '../data/eggs.js';
import { SHIP_TYPES } from '../data/ships.js';
import { singleHull } from '../sim/incidents.js';
import { rand01 } from '../sim/util.js';
import { SINGLE_HULL } from './shiproles.js';

export const BROKER = { name: 'Augustin Carène', first: 'Augustin' };
// Noms propres intraduisibles, même dans une phrase (« Augustin a trouvé votre navire »).
registerNames([BROKER.name, BROKER.first]);

// Bienvenue : la même toute la semaine de jeu (la liste du courtier se renouvelle chaque semaine) ; à la visite d'une autre semaine, la
// suivante. Aucune ne revient avant que les autres soient dites (choix du propriétaire, 2027-01-01) : company.greet, gardé.
const GREET = [
  'Chaque coque a son millésime. Goûtez, comparez, prenez votre temps.',
  'Un vieux cargo, c\'est comme un vieux bordeaux : du caractère… et quelques surprises.',
  'Un navire se juge comme un vin : à l\'âge, à la robe, à la tenue.',
  'Arrivage de la semaine. Attention à la marche.',
  'Ne vous fiez pas à l\'étiquette. Moi, je regarde le bouchon.',
  'Une bouteille pour chaque table. Dites-moi d\'abord où vous allez.',
];
const WEEK = 7 * 24; // heures de jeu
// kind : 'alert' (une annonce de vos alertes est en vente), 'none' (rien dans vos moyens), 'kept' (les navires de départ
// gardés pour vous : n, port), sinon la bienvenue. company : la compagnie ; son nom, pour sa
// réplique d'œuf de nom (data/eggs.js, brokerQuip) : ses semaines-là, elle passe avant la bienvenue et les navires gardés
// (chaque carte gardée le dit déjà : « réservé pour vous »), jamais avant une alerte ni « rien dans vos moyens ».
export function brokerLine(state, kind, company, { n = 0, port = '' } = {}) {
  if (kind === 'alert') return 'Votre cuvée est arrivée. Elle ne restera pas longtemps en cave.';
  if (kind === 'none') return 'Rien dans vos moyens cette semaine. La cave se renouvelle : repassez.';
  const week = Math.floor(state.t / WEEK), quip = brokerQuip(company.name);
  if (quip && week % quip.every === 0) return quip.line;
  if (kind === 'kept') return n > 1
    ? `J'ai mis quelques bouteilles de côté pour vous à ${port}. Personne n'y touchera ce mois-ci.`
    : `J'ai mis une bouteille de côté pour vous à ${port}. Personne n'y touchera ce mois-ci.`;
  if (company.greet?.week !== week) company.greet = { week, n: company.greet ? company.greet.n + 1 : Math.floor(rand01(state.seed, 'bienvenue') * GREET.length) };
  return GREET[company.greet.n % GREET.length];
}

// Sa note de dégustation sur chaque carte d'occasion (choix du propriétaire, 2026-12-13) : une ligne courte, tirée de ce
// que la carte montre déjà (règles 1 et 4 : jamais un éloge que l'état, l'âge, le risque ou la visite démentent), la
// première qui s'applique. Deux versions là où beaucoup de cartes tombent sur la même : elles alternent le long de la
// liste (seen : une Map par liste affichée).
// v : { refit, soon } (visite du chantier de l'annonce), risk : niveau de l'avis de l'expert (0 faible … 3 très élevé).
// Avant toutes les autres, une mise en garde : le vieux pétrolier à simple coque (amendes dans les ports exigeants,
// HULL_CHECK dans sim/incidents.js) a sa note à lui, en rouge avec ⚠, le détail au survol (la phrase du propriétaire,
// 2026-12-16, coupée à deux lignes à son choix : « une ligne qui sonne comme un avertissement » ; règle 4, le prix bas attire, le piège se voit).
const HULL_WARN = 'Un vieux fût au bouquet attractif, qui tourne vite au vinaigre dans certains ports : à décanter.';
const TASTE = {
  refit: 'À reboucher avant de le servir.',
  soon: ['Son bouchon est à changer sous peu.', 'Le bouchon fatigue : à changer bientôt.'],
  risky: ['Un vin capricieux : à surveiller de près.', 'Un flacon fragile : à manier avec soin.'],
  worn: ['Du dépôt au fond : il faudra le carafer.', 'Le flacon a souffert ; le vin tient encore.'],
  gen: 'Une cuvée d\'avant-garde.',
  oldKept: 'Vieux millésime, remarquablement conservé.',
  young: ['Un cru jeune, encore vif.', 'Tout juste mis en bouteille.'],
  old: 'Il a de la bouteille, celui-là.',
};
const FAMILY_TASTE = {
  divers: ['Un vin de pays : il va avec tout.', 'Un vin de pays, servi partout.'],
  vrac: 'Un vin de table, servi au tonneau.',
  liquide: 'Un rouge épais, qui laisse des traces.', chimique: 'Un rouge épais, qui laisse des traces.',
  gpl: 'Un pétillant, sous pression.', gnl: 'Un pétillant, sous pression.',
  conteneurs: 'Un assemblage, caisse par caisse.',
  vehicules: 'Un vin de garage : on y entre en voiture.',
  frigo: 'Un blanc, à garder au frais.',
  lourd: 'Un magnum, pour les grandes pièces.',
};
const tasteRule = (l, { refit, soon }, risk) => (refit ? TASTE.refit : soon ? TASTE.soon : risk >= 2 ? TASTE.risky
  : l.condition < 60 ? TASTE.worn : l.gen ? TASTE.gen : l.age >= 20 && l.condition >= 80 ? TASTE.oldKept
  : l.age < 8 && l.condition >= 80 ? TASTE.young : l.age >= 25 ? TASTE.old : FAMILY_TASTE[SHIP_TYPES[l.type].holds[0]]);
// Rend la note (un <p>) : la mise en garde de la simple coque, sinon la première règle qui s'applique.
export function brokerTaste(l, v, risk, seen) {
  if (singleHull(l)) return h('p.bk-taste.warn', { title: SINGLE_HULL }, [h('span', { 'aria-hidden': 'true' }, '⚠ '), HULL_WARN]);
  const r = tasteRule(l, v, risk);
  if (!Array.isArray(r)) return h('p.bk-taste', r);
  const n = seen.get(r) || 0;
  seen.set(r, n + 1);
  return h('p.bk-taste', r[n % r.length]);
}

// Le buste, à un nombre entier de pixels de l'écran par pixel du dessin : 3 pixels par pixel en 1080p, 4 en 1440p (deux fois
// la taille d'avant, demande du propriétaire 2026-12-13 : « il est si petit ! »). Il dit sa réplique quand on arrive devant
// lui ou quand elle change, puis se repose ; un rafraîchissement du panneau en plein milieu ne le fait pas recommencer.
let face = null, said = '', steps = [], at = 0, timer = 0;
const show = (st) => drawFace(face, (side) => bareImage('augustin', st, side));
function step() {
  if (!face.isConnected || at >= steps.length) { steps = []; show(); return; }
  show(steps[at++].st);
  timer = setTimeout(step, FRAME_MS);
}
function bustEl(text) {
  const here = face?.isConnected && said === text; // le même, redessiné par un rafraîchissement
  face = h('canvas.bk-face', { 'aria-hidden': 'true' });
  fitFace(face, 240, { bare: true });
  if (!here) { said = text; at = 0; steps = animationsOn() ? timeline('augustin', text) : []; }
  show(steps[at]?.st);
  clearTimeout(timer);
  if (steps.length) timer = setTimeout(step, FRAME_MS);
  return face;
}

// Le comptoir : le buste, le nom, la réplique dans sa bulle, puis ce que l'onglet place à côté de lui (lignes d'aide, filtres).
export function brokerDesk(text, hints = []) {
  return h('div.bk-desk', [bustEl(text), h('div.bk-talk', [h('div.bk-name', BROKER.name), h('p.bk-line', text), ...hints])]);
}
