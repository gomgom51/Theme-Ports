// Navires de demain (course technologique, sim/tech.js et data/tech.js) : le dessin d'un navire neuf suit
// l'année de sa commande (ship.gen) et ses options (ship.opts). Choix du propriétaire (direction B, « c'est le
// futur ») : une nouvelle génération qui se voit, et des navires qui touchent de moins en moins l'eau, étape
// par étape :
//  coques profilées (2028) : étrave inversée, passerelle fermée, liserés sarcelle ; la coque garde la couleur de son
//                            modèle (choix du propriétaire, 2026-12-23 : toutes blanches, elles se ressemblaient) ;
//  voiles rigides (2031)   : des ailes sur le pont, le haut aux couleurs de la compagnie (les navires restent à l'eau) ;
//  électrique (option)     : plus de cheminée (bande et emblème de la compagnie sur le château), panneaux solaires,
//                            batteries ; portés par des ailes immergées, le caboteur sur un coussin d'air.
// Les navires d'occasion et ceux d'avant la course (gen 0) gardent le dessin de leur modèle (shipshapes.js).
// Une clé de dessin (« vraquier_supramax@s », « caboteur~2@n » pour l'allure 2 du caboteur, « #busan1 » à la fin pour une
// peinture de chantier) remplace l'identifiant du modèle partout où l'on dessine : pixelship.js, mapships.js et
// sceneship.js la lisent avec artOf().
import { LOOKS, SHIP_ART } from './shipshapes.js';
import { TECH_STEPS } from '../data/tech.js';
import { paintLivery } from './paints.js';

const yearOf = (id) => TECH_STEPS.find((s) => s.id === id)?.year ?? Infinity;
const HULL_YEAR = yearOf('coques'), SAIL_YEAR = yearOf('voiles');

// Livrée de la nouvelle génération : œuvres vives et liserés sarcelle, sur la coque du modèle.
const NEW_LIVERY = { boot: '#1d5c66', house: '#f7f7f3', trim: '#22a39a', trim2: null };
const BATTERY = '#22a39a';

// Voiles rigides par modèle : position (part de la longueur), hauteur et corde (m) ; `drop` : apparaux remplacés
// par les ailes (les autres restent, un navire à grues garde des grues). Pas de voiles sur les porte-conteneurs
// (pont plein), les méthaniers (sphères) et le colis lourds (cale ouverte). Une allure (LOOKS) a les siennes (`sails`).
const SAILS = {
  caboteur: { at: [0.87], h: 14, chord: 6 }, // à l'avant : il garde son mât de charge, puisqu'il charge seul (SHIP_TYPES.gear)
  polyvalent: { at: [0.28], h: 19, chord: 7, drop: [0.27] },
  vraquier_handy: { at: [0.317, 0.607], h: 23, chord: 11, drop: [0.317, 0.607] },
  vraquier_supramax: { at: [0.3, 0.46, 0.62], h: 25, chord: 12, drop: [0.3, 0.46, 0.62] },
  vraquier_panamax: { at: [0.26, 0.48, 0.7], h: 26, chord: 12 },
  vraquier_capesize: { at: [0.222, 0.402, 0.582, 0.762], h: 30, chord: 13 },
  petrolier_mr: { at: [0.3, 0.7], h: 24, chord: 11 },
  chimiquier: { at: [0.32, 0.72], h: 21, chord: 10 },
  gazier: { at: [0.437, 0.683], h: 22, chord: 8 },
  petrolier_aframax: { at: [0.3, 0.7], h: 27, chord: 12 },
  petrolier_suezmax: { at: [0.27, 0.39, 0.61, 0.73], h: 28, chord: 12 },
  petrolier_vlcc: { at: [0.25, 0.38, 0.62, 0.75], h: 31, chord: 13 },
  petrolier_ulcc: { at: [0.2, 0.4, 0.62, 0.8], h: 33, chord: 14 },
  porte_voitures: { at: [0.3, 0.5, 0.7], h: 13, chord: 12 }, // sur le toit
  frigorifique: { at: [0.42, 0.78], h: 19, chord: 9, drop: [0.42, 0.78] },
};

// Caboteur électrique : aéroglisseur, passerelle à l'avant, deux hélices carénées à l'arrière.
const HOVER = {
  caboteur: {
    D: 6, T: 1.5, Tb: 1.5, fc: 0, poop: 0, sheer: 0,
    house: { x: 0.68, w: 0.18, decks: 4, style: 'modern', noFunnel: true, bridge: 'enclosed', band: true },
    hatches: [[0.24, 0.4], [0.48, 0.64]], hatchH: 1.4,
    gear: [{ kind: 'duct', x: 0.07, r: 3.2, h: 8.2 }, { kind: 'duct', x: 0.165, r: 3.2, h: 8.2 }, { kind: 'crane', x: 0.44, h: 11 }, { kind: 'mast', x: 0.92, h: 6 }],
    lifeboats: 'none', lift: { kind: 'hover', h: 4 },
  },
};

/**
 * Clé de dessin d'un navire : le modèle, son allure (look, data/ships.js SHIP_LOOKS), sa génération (gen, opts de sim/tech.js)
 * et la peinture de son chantier (paint, data/paints.js) : « caboteur~2@n#busan1 ».
 */
export function artKey(typeId, gen = 0, opts = [], look = 0, paint = null) {
  return shapeKey(typeId, gen, opts, look) + (paint ? `#${paint}` : '');
}
function shapeKey(typeId, gen, opts, look) {
  const id = look && LOOKS[typeId]?.[look] ? `${typeId}~${look}` : typeId;
  if (!gen || gen < HULL_YEAR) return id;
  if ((opts || []).includes('electrique')) return `${id}@e`;
  return `${id}@${gen >= SAIL_YEAR ? 's' : 'n'}`;
}

const cache = new Map();
/** Proportions à dessiner pour une clé (artKey) ou un identifiant de modèle. */
export function artOf(key) {
  let A = cache.get(key);
  if (!A) { A = derive(key); cache.set(key, A); }
  return A;
}

// La peinture d'un chantier remplace la couleur de la coque, des œuvres vives, des grues et des panneaux ; elle ôte les liserés.
function derive(key) {
  const [shape, paint] = String(key).split('#'), A = deriveShape(shape), V = paintLivery(paint);
  if (!V) return A;
  const old = A.livery, keep = (k) => (old[k] ? V[k] : old[k]); // rien de plus que ce que porte le modèle
  const box = A.box && { ...A.box, band: A.box.band === 'company' ? 'company' : V.hull };
  return { ...A, livery: { ...old, ...V, gear: keep('gear'), hatch: keep('hatch') }, ...(box ? { box } : {}) };
}
function deriveShape(key) {
  const [model, next] = String(key).split('@'), [typeId, look] = model.split('~');
  const base = { ...(SHIP_ART[typeId] || SHIP_ART.caboteur), ...LOOKS[typeId]?.[look] };
  if (!next) return base;
  const elec = next === 'e', sails = next !== 'n';
  // Coques profilées : étrave inversée (pont arrêté à 95 % de la longueur), passerelle fermée, liserés sarcelle.
  const A = {
    ...base, era: 'modern', stern: 'transom', sheer: 0, bow: base.box ? base.bow : 'xbow',
    livery: { ...base.livery, ...NEW_LIVERY },
  };
  const clampX = (x) => Math.min(x, 0.92); // rien ne dépasse le pont raccourci
  if (base.house) A.house = { ...base.house, style: 'modern', bridge: 'enclosed' };
  if (base.box) A.box = { ...base.box, band: NEW_LIVERY.boot };
  if (base.containers) {
    const c = base.containers;
    A.containers = c.segments ? { ...c, segments: c.segments.map(([a, b]) => [a, clampX(b)]) } : { ...c, to: clampX(c.to) };
  }
  // Le mât d'étrave recule avec le pont ; s'il tombe sur une passerelle posée à l'avant, elle porte déjà le sien sur son toit.
  const inHouse = (x) => A.house && x > A.house.x - 0.01 && x < A.house.x + A.house.w + 0.015;
  let gear = (base.gear || []).map((g) => (g.kind === 'mast' ? { ...g, x: clampX(g.x) } : g)).filter((g) => g.kind !== 'mast' || !inHouse(g.x));
  const S = base.sails || SAILS[typeId];
  if (sails && S && !(elec && HOVER[typeId])) {
    gear = gear.filter((g) => !(S.drop || []).some((x) => Math.abs(x - g.x) < 0.01));
    gear.push(...S.at.map((x) => ({ kind: 'wing', x, h: S.h, chord: S.chord, band: true })));
  }
  A.gear = gear;
  if (!elec) return A;
  // Électrique : ni cheminée ni fumée, la compagnie sur une bande du château ; panneaux solaires, batteries.
  if (A.house) A.house = { ...A.house, noFunnel: true, band: true };
  delete A.funnelTower;
  if (A.box) A.box = { ...A.box, band: 'company' };
  A.solar = { hatches: !!base.hatches, house: !!base.house };
  if (A.containers) {
    const c = A.containers, segs = c.segments || [[c.from, c.to], ...(c.aft ? [c.aft] : [])];
    const behind = segs.find(([a]) => base.house && a < base.house.x) || segs[0]; // derrière le château, sinon le premier
    A.containers = { ...c, battery: { color: BATTERY, at: behind[0] } };
  }
  if (HOVER[typeId]) return { ...A, ...HOVER[typeId] };
  // Porté par des ailes immergées : coque plus fine (on la voit entière), jambes selon la longueur.
  const L = base.L, keel = 2;
  const struts = L < 120 ? [0.16, 0.78] : L < 260 ? [0.15, 0.5, 0.8] : [0.13, 0.38, 0.62, 0.84];
  const h = Math.max(4, Math.min(10, L * 0.033));
  return {
    ...A, T: keel, Tb: keel, D: keel + Math.max(5.5, (base.D - base.Tb) * (base.box ? 0.9 : 0.7)),
    fc: Math.min(base.fc || 0, 2.2), lift: { kind: 'foil', h, struts, chord: 0.06, depth: h * 0.34 },
  };
}
