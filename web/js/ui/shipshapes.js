// Proportions des 22 modèles de navires, lues par tous les dessins : les navires en pixels
// (pixelship.js), les silhouettes de la carte (mapships.js) et l'ancien dessin vectoriel (shipart.js).
// Dimensions en mètres (B largeur, L longueur, D creux, T tirant d'eau en charge, Tb à vide).
//  era    : classic (ancien), eighties (années 80), modern
//  bow    : straight (étrave droite), bulb (bulbe), flared (évasée avec bulbe)
//  stern  : cruiser (arrondie), transom (tableau)
//  sheer  : tonture (m) : le pont remonte vers l'avant et l'arrière
//  livery : couleurs fixes du modèle (coque, œuvres vives, superstructure, liseré, apparaux)
export const SHIP_ART = {
  caboteur: {
    B: 14, L: 88, D: 8.8, T: 6.4, Tb: 4.8, fc: 1.8, poop: 1.0, sheer: 1.6,
    era: 'classic', bow: 'straight', stern: 'cruiser',
    livery: { hull: '#24292d', boot: '#7d2c21', house: '#ece2c9', trim: null, gear: '#d8cdb0', hatch: '#4f5a4b' },
    house: { x: 0.05, w: 0.18, decks: 3, style: 'classic' },
    hatches: [[0.27, 0.5], [0.57, 0.84]], hatchH: 1.4,
    gear: [{ kind: 'derrick', x: 0.53, h: 13, boom: 0.9 }, { kind: 'mast', x: 0.9, h: 9 }],
    lifeboats: 'davit',
  },
  polyvalent: {
    B: 20, L: 132, D: 11.6, T: 8.6, Tb: 6.4, fc: 2.4, poop: 1.3, sheer: 0.9,
    era: 'eighties', bow: 'bulb', stern: 'transom',
    livery: { hull: '#244233', boot: '#8b3025', house: '#f2efe6', trim: '#f2efe6', gear: '#e2ad35', hatch: '#3d5a4a' },
    house: { x: 0.11, w: 0.14, decks: 4, style: 'classic' },
    hatches: [[0.29, 0.47], [0.5, 0.68], [0.72, 0.9]], hatchH: 1.8,
    gear: [{ kind: 'crane', x: 0.485, h: 20 }, { kind: 'crane', x: 0.7, h: 20 }, { kind: 'derrick', x: 0.27, h: 15, boom: 0.6 }, { kind: 'mast', x: 0.94, h: 10 }],
    lifeboats: 'davit',
  },
  vraquier_handy: {
    B: 28, L: 180, D: 15, T: 10.2, Tb: 7.6, fc: 2.6, poop: 1.4, sheer: 0,
    era: 'modern', bow: 'bulb', stern: 'transom',
    livery: { hull: '#2f3438', boot: '#a4362a', house: '#f6f4ee', trim: null, gear: '#f1eee6', hatch: '#5c6e55' },
    house: { x: 0.03, w: 0.12, decks: 5, style: 'modern' },
    hatches: [[0.19, 0.3], [0.335, 0.445], [0.48, 0.59], [0.625, 0.735], [0.77, 0.88]], hatchH: 2.1,
    gear: [{ kind: 'crane', x: 0.317, h: 18 }, { kind: 'crane', x: 0.462, h: 18 }, { kind: 'crane', x: 0.607, h: 18 }, { kind: 'crane', x: 0.752, h: 18 }, { kind: 'mast', x: 0.955, h: 8 }],
    lifeboats: 'freefall',
  },
  petrolier_mr: {
    B: 32, L: 183, D: 18, T: 12.2, Tb: 9, fc: 2.4, poop: 1.2, sheer: 0,
    era: 'modern', bow: 'bulb', stern: 'transom',
    livery: { hull: '#722823', boot: '#30363b', house: '#f6f4ee', trim: null, gear: '#f6f4ee', deck: '#4a7a56' },
    house: { x: 0.03, w: 0.12, decks: 5, style: 'modern' },
    tanker: { manifold: 0.5, pipeH: 0.9 },
    emblem: 'drop',
    gear: [{ kind: 'mast', x: 0.955, h: 9 }],
    lifeboats: 'freefall',
  },
  // Aperçus de l'étape 2 : méthanier (cuves sphériques) et gazier (cuves cylindriques).
  methanier: {
    B: 48, L: 290, D: 26, T: 11.8, Tb: 9.6, fc: 3, poop: 1.4, sheer: 0,
    era: 'modern', bow: 'bulb', stern: 'transom',
    livery: { hull: '#f1efe8', boot: '#24405f', house: '#f7f7f3', trim: '#0f6f76', gear: '#f7f7f3', deck: '#4a7a56' },
    house: { x: 0.025, w: 0.1, decks: 6, style: 'modern' },
    spheres: { count: 4, from: 0.16, to: 0.93, r: 18 },
    emblem: 'snow',
    gear: [{ kind: 'mast', x: 0.965, h: 10 }],
    lifeboats: 'freefall',
  },
  gazier: {
    B: 28, L: 180, D: 17, T: 10.5, Tb: 8.4, fc: 2.6, poop: 1.2, sheer: 0,
    era: 'modern', bow: 'bulb', stern: 'transom',
    livery: { hull: '#285a4b', boot: '#9c3328', house: '#f6f4ee', trim: '#f6f4ee', gear: '#f6f4ee', deck: '#4a7a56' },
    house: { x: 0.03, w: 0.12, decks: 5, style: 'modern' },
    cylinders: { count: 3, from: 0.19, to: 0.93, r: 6 },
    emblem: 'flame',
    gear: [{ kind: 'mast', x: 0.955, h: 9 }],
    lifeboats: 'freefall',
  },
  feeder: {
    B: 27, L: 170, D: 14, T: 10, Tb: 7.6, fc: 3, poop: 1.2, sheer: 0,
    era: 'modern', bow: 'flared', stern: 'transom',
    livery: { hull: '#1d3a5e', boot: '#a8392b', house: '#f7f7f3', trim: '#f7f7f3', gear: '#f7f7f3', hatch: '#33506b' },
    house: { x: 0.075, w: 0.1, decks: 6, style: 'modern' },
    containers: { from: 0.19, to: 0.95, tiers: 4, aft: [0.02, 0.07] },
    gear: [{ kind: 'mast', x: 0.97, h: 8 }],
    lifeboats: 'freefall',
  },
  // ---------- Étape 2 : le reste de la flotte ----------
  // Cargo de ligne des années 60 : château au milieu, mâts de charge partout, forte tonture.
  cargo_ancien: {
    B: 19, L: 140, D: 11, T: 8.2, Tb: 5.8, fc: 2.2, poop: 1.5, sheer: 2.6,
    era: 'classic', bow: 'straight', stern: 'cruiser',
    livery: { hull: '#1e1f22', boot: '#7a2a20', house: '#efe6cf', trim: null, gear: '#c9b48a', hatch: '#5a4c3a' },
    house: { x: 0.4, w: 0.15, decks: 3, style: 'classic' },
    hatches: [[0.1, 0.2], [0.24, 0.36], [0.6, 0.72], [0.76, 0.88]], hatchH: 1.5,
    gear: [{ kind: 'derrick', x: 0.22, h: 15, boom: 0.8, aft: true }, { kind: 'derrick', x: 0.38, h: 13, boom: 0.6, aft: true },
      { kind: 'derrick', x: 0.58, h: 15, boom: 0.8 }, { kind: 'derrick', x: 0.74, h: 15, boom: 0.7 }, { kind: 'mast', x: 0.92, h: 11 }],
    lifeboats: 'davit',
  },
  // Colis lourds : passerelle à l'avant, deux grues géantes, cale ouverte pour les turbines.
  colis_lourds: {
    B: 23, L: 150, D: 13, T: 8.5, Tb: 6.2, fc: 2.4, poop: 1.3, sheer: 0,
    era: 'eighties', bow: 'bulb', stern: 'transom',
    livery: { hull: '#c44a2c', boot: '#2a3238', house: '#f6f4ee', trim: '#f6f4ee', gear: '#2f3a42', hatch: '#6b3a2c' },
    house: { x: 0.8, w: 0.12, decks: 5, style: 'modern' },
    hatches: [[0.05, 0.76]], hatchH: 0.9,
    gear: [{ kind: 'heavy', x: 0.24, h: 34 }, { kind: 'heavy', x: 0.5, h: 34, dir: -1 }, { kind: 'mast', x: 0.97, h: 7 }],
    project: [{ kind: 'boiler', x: 0.3, w: 0.17, h: 6 }, { kind: 'crate', x: 0.56, w: 0.12, h: 5 }],
    lifeboats: 'none',
  },
  vraquier_supramax: {
    B: 32, L: 199, D: 18, T: 12.8, Tb: 8.2, fc: 2.6, poop: 1.4, sheer: 0,
    era: 'modern', bow: 'bulb', stern: 'transom',
    livery: { hull: '#24435f', boot: '#a4362a', house: '#f6f4ee', trim: null, gear: '#e8b23a', hatch: '#4c6478' },
    house: { x: 0.03, w: 0.11, decks: 6, style: 'modern' },
    hatches: [[0.17, 0.28], [0.32, 0.44], [0.48, 0.6], [0.64, 0.76], [0.8, 0.9]], hatchH: 2.2,
    gear: [{ kind: 'crane', x: 0.3, h: 20 }, { kind: 'crane', x: 0.46, h: 20 }, { kind: 'crane', x: 0.62, h: 20 }, { kind: 'crane', x: 0.78, h: 20 }, { kind: 'mast', x: 0.96, h: 8 }],
    lifeboats: 'freefall',
  },
  // Panamax : pas de grues, sept panneaux bien alignés.
  vraquier_panamax: {
    B: 32.3, L: 225, D: 19.8, T: 14.4, Tb: 8.8, fc: 2.8, poop: 1.5, sheer: 0,
    era: 'modern', bow: 'bulb', stern: 'transom',
    livery: { hull: '#4a2c2a', boot: '#2b3036', house: '#f6f4ee', trim: '#d8cfbf', gear: '#f6f4ee', hatch: '#6d5a3f' },
    house: { x: 0.03, w: 0.1, decks: 6, style: 'modern' },
    hatches: [[0.16, 0.25], [0.27, 0.36], [0.38, 0.47], [0.49, 0.58], [0.6, 0.69], [0.71, 0.8], [0.82, 0.9]], hatchH: 2.4,
    gear: [{ kind: 'mast', x: 0.96, h: 9 }],
    lifeboats: 'freefall',
  },
  // Capesize : le géant du minerai, coque noire et double liseré.
  vraquier_capesize: {
    B: 45, L: 292, D: 24.7, T: 18.2, Tb: 11, fc: 3, poop: 1.6, sheer: 0,
    era: 'modern', bow: 'bulb', stern: 'transom',
    livery: { hull: '#15202c', boot: '#a4362a', house: '#f7f7f3', trim: '#f2efe6', trim2: '#b8382c', gear: '#f7f7f3', hatch: '#3d4a57' },
    house: { x: 0.025, w: 0.09, decks: 7, style: 'modern' },
    hatches: [[0.14, 0.215], [0.23, 0.305], [0.32, 0.395], [0.41, 0.485], [0.5, 0.575], [0.59, 0.665], [0.68, 0.755], [0.77, 0.845], [0.86, 0.92]], hatchH: 2.8,
    gear: [{ kind: 'mast', x: 0.965, h: 10 }],
    lifeboats: 'freefall',
  },
  // Pétrolier des années 70 : passerelle au milieu, machine et cheminée à l'arrière.
  petrolier_ancien: {
    B: 30, L: 200, D: 15, T: 11.2, Tb: 7.6, fc: 2.4, poop: 1.8, sheer: 1.6,
    era: 'classic', bow: 'straight', stern: 'cruiser',
    livery: { hull: '#1b1c1e', boot: '#7d2c21', house: '#ece2c9', trim: null, gear: '#ece2c9', deck: '#6a5a44' },
    house: { x: 0.5, w: 0.09, decks: 3, style: 'classic', noFunnel: true, noBoats: true },
    aftHouse: { x: 0.03, w: 0.13, decks: 2, style: 'classic' },
    tanker: { manifold: 0.38, pipeH: 0.9 },
    emblem: 'drop',
    gear: [{ kind: 'mast', x: 0.95, h: 10 }],
    lifeboats: 'davit',
  },
  // Chimiquier : forêt de tuyaux colorés, petites citernes de pont, nombreuses vannes.
  chimiquier: {
    B: 23, L: 148, D: 13, T: 9.8, Tb: 7, fc: 2.4, poop: 1.2, sheer: 0,
    era: 'modern', bow: 'bulb', stern: 'transom',
    livery: { hull: '#2f6d8c', boot: '#2a3238', house: '#f6f4ee', trim: null, gear: '#f6f4ee', deck: '#5b7f6a' },
    house: { x: 0.03, w: 0.14, decks: 5, style: 'modern' },
    chem: { manifold: 0.52 },
    emblem: 'flask',
    gear: [{ kind: 'mast', x: 0.955, h: 8 }],
    lifeboats: 'freefall',
  },
  petrolier_aframax: {
    B: 42, L: 245, D: 21, T: 15, Tb: 9.4, fc: 2.6, poop: 1.4, sheer: 0,
    era: 'modern', bow: 'bulb', stern: 'transom',
    livery: { hull: '#9b2f24', boot: '#2b3036', house: '#f6f4ee', trim: null, gear: '#f6f4ee', deck: '#4a7a56' },
    house: { x: 0.03, w: 0.1, decks: 6, style: 'modern' },
    tanker: { manifold: 0.5, pipeH: 1 },
    emblem: 'drop',
    gear: [{ kind: 'mast', x: 0.96, h: 9 }],
    lifeboats: 'freefall',
  },
  petrolier_suezmax: {
    B: 48, L: 275, D: 23.5, T: 17, Tb: 10.2, fc: 2.8, poop: 1.5, sheer: 0,
    era: 'modern', bow: 'bulb', stern: 'transom',
    livery: { hull: '#5b1f2a', boot: '#2b3036', house: '#f7f7f3', trim: '#f2efe6', gear: '#f7f7f3', deck: '#4a7a56' },
    house: { x: 0.028, w: 0.095, decks: 7, style: 'modern' },
    tanker: { manifold: 0.5, pipeH: 1.1 },
    emblem: 'drop',
    gear: [{ kind: 'mast', x: 0.962, h: 10 }],
    lifeboats: 'freefall',
  },
  // Superpétrolier : coque noire, double liseré rouge et blanc.
  petrolier_vlcc: {
    B: 58, L: 333, D: 31, T: 21.5, Tb: 11.5, fc: 3, poop: 1.6, sheer: 0,
    era: 'modern', bow: 'bulb', stern: 'transom',
    livery: { hull: '#16181b', boot: '#a8392b', house: '#f7f7f3', trim: '#f2efe6', trim2: '#b8382c', gear: '#f7f7f3', deck: '#4a7a56' },
    house: { x: 0.025, w: 0.085, decks: 8, style: 'modern' },
    tanker: { manifold: 0.5, pipeH: 1.2 },
    emblem: 'drop',
    gear: [{ kind: 'mast', x: 0.965, h: 11 }],
    lifeboats: 'freefall',
  },
  // Le géant des mers : bleu nuit, liserés turquoise et blanc, le navire le plus long du jeu.
  petrolier_ulcc: {
    B: 68, L: 380, D: 34, T: 24, Tb: 12.5, fc: 3.2, poop: 1.7, sheer: 0,
    era: 'modern', bow: 'bulb', stern: 'transom',
    livery: { hull: '#122a40', boot: '#a8392b', house: '#f7f7f3', trim: '#f2efe6', trim2: '#1f9a96', gear: '#f7f7f3', deck: '#3f6f62' },
    house: { x: 0.022, w: 0.08, decks: 8, style: 'modern' },
    tanker: { manifold: 0.5, pipeH: 1.3, second: 0.3 },
    emblem: 'drop',
    gear: [{ kind: 'mast', x: 0.968, h: 12 }],
    lifeboats: 'freefall',
  },
  pc_panamax: {
    B: 32.3, L: 294, D: 21.5, T: 13.5, Tb: 9.4, fc: 3.2, poop: 1.3, sheer: 0,
    era: 'modern', bow: 'flared', stern: 'transom',
    livery: { hull: '#1f4e79', boot: '#a8392b', house: '#f7f7f3', trim: '#f7f7f3', gear: '#f7f7f3', hatch: '#33506b' },
    house: { x: 0.2, w: 0.07, decks: 8, style: 'modern' },
    containers: { segments: [[0.03, 0.19], [0.28, 0.955]], tiers: 6 },
    gear: [{ kind: 'mast', x: 0.975, h: 9 }],
    lifeboats: 'freefall',
  },
  // Porte-conteneurs géant : passerelle à l'avant, cheminée à l'arrière, neuf rangées de boîtes.
  pc_geant: {
    B: 59, L: 400, D: 30, T: 16, Tb: 11, fc: 3.6, poop: 1.4, sheer: 0,
    era: 'modern', bow: 'flared', stern: 'transom',
    livery: { hull: '#16365c', boot: '#a8392b', house: '#f7f7f3', trim: '#f7f7f3', trim2: '#1f9a96', gear: '#f7f7f3', hatch: '#2c4a6a' },
    house: { x: 0.64, w: 0.055, decks: 10, style: 'modern', noFunnel: true },
    funnelTower: { x: 0.155, w: 0.035, h: 25 },
    containers: { segments: [[0.02, 0.15], [0.195, 0.635], [0.7, 0.96]], tiers: 9 },
    gear: [{ kind: 'mast', x: 0.975, h: 9 }],
    lifeboats: 'freefall',
  },
  // Transporteur de voitures : une boîte blanche flottante, rampe arrière et bande bleue.
  porte_voitures: {
    B: 32, L: 200, D: 31, T: 10, Tb: 8.6, fc: 0, poop: 0, sheer: 0,
    era: 'modern', bow: 'flared', stern: 'transom',
    livery: { hull: '#f2f1ec', boot: '#203a63', house: '#f2f1ec', trim: null, gear: '#f2f1ec' },
    box: { band: '#203a63', bridge: 0.86 },
    house: null,
    funnelTower: { x: 0.05, w: 0.06, h: 4 },
    emblem: 'car',
    gear: [{ kind: 'mast', x: 0.93, h: 4 }],
    lifeboats: 'freefall',
  },
  // Navire frigorifique : coque blanche, grues jaunes, ligne élancée.
  frigorifique: {
    B: 22, L: 150, D: 13.5, T: 9.5, Tb: 7, fc: 2.6, poop: 1.4, sheer: 0.7,
    era: 'eighties', bow: 'bulb', stern: 'transom',
    livery: { hull: '#f3f1ea', boot: '#2b5f75', house: '#f7f7f3', trim: '#1e8a6e', gear: '#e2ad35', hatch: '#c9c4b4' },
    house: { x: 0.07, w: 0.14, decks: 5, style: 'classic' },
    hatches: [[0.26, 0.4], [0.44, 0.58], [0.62, 0.76], [0.8, 0.9]], hatchH: 1.6,
    gear: [{ kind: 'crane', x: 0.42, h: 16 }, { kind: 'crane', x: 0.6, h: 16 }, { kind: 'crane', x: 0.78, h: 16 }, { kind: 'mast', x: 0.95, h: 9 }],
    emblem: 'fruit',
    lifeboats: 'davit',
  },
};

// Allures (choix du propriétaire, 2026-12-23 : « les deux », après « variations of same ship classes ») : les autres
// dessins des modèles que l'on croise le plus, dans l'ordre de SHIP_LOOKS (data/ships.js) ; l'allure 0 est le dessin
// ci-dessus. Mêmes dimensions et même livrée que le modèle, pour qu'on le reconnaisse ; toujours des grues ou des mâts de
// charge, puisque ces modèles chargent seuls (SHIP_TYPES.gear). La passerelle change de place d'une allure à l'autre : sur
// la carte, c'est la seule différence qui se voit. sails : ses voiles de 2031 (futureships.js SAILS), pour les
// allures qu'un chantier construit encore.
export const LOOKS = {
  caboteur: [null,
    { // moderne : château droit, canot de chute, une grue
      era: 'modern', bow: 'bulb', stern: 'transom', sheer: 0.5, lifeboats: 'freefall',
      house: { x: 0.04, w: 0.15, decks: 4, style: 'modern' },
      hatches: [[0.24, 0.5], [0.58, 0.86]],
      gear: [{ kind: 'crane', x: 0.54, h: 13 }, { kind: 'mast', x: 0.93, h: 7 }],
      sails: { at: [0.87], h: 14, chord: 6 },
    },
    { // ancien : château bas, deux mâts de charge
      sheer: 2.2,
      house: { x: 0.05, w: 0.2, decks: 2, style: 'classic' },
      hatches: [[0.36, 0.56], [0.62, 0.8]],
      gear: [{ kind: 'derrick', x: 0.31, h: 13, boom: 0.7 }, { kind: 'derrick', x: 0.84, h: 12, boom: 0.7, aft: true }, { kind: 'mast', x: 0.93, h: 7 }],
    },
    { // passerelle à l'avant
      era: 'eighties', bow: 'bulb', stern: 'transom', sheer: 0, lifeboats: 'none',
      house: { x: 0.74, w: 0.14, decks: 3, style: 'modern' },
      hatches: [[0.08, 0.34], [0.42, 0.7]],
      gear: [{ kind: 'crane', x: 0.38, h: 13 }, { kind: 'mast', x: 0.94, h: 7 }],
      sails: { at: [0.045], h: 14, chord: 6 },
    },
  ],
  cargo_ancien: [null,
    { // passerelle aux trois quarts
      house: { x: 0.6, w: 0.15, decks: 3, style: 'classic' },
      hatches: [[0.09, 0.2], [0.24, 0.37], [0.42, 0.55], [0.8, 0.9]],
      gear: [{ kind: 'derrick', x: 0.22, h: 15, boom: 0.8, aft: true }, { kind: 'derrick', x: 0.395, h: 15, boom: 0.8 }, { kind: 'derrick', x: 0.78, h: 14, boom: 0.6 }, { kind: 'mast', x: 0.94, h: 10 }],
    },
    { // tout à l'arrière
      sheer: 1.6,
      house: { x: 0.05, w: 0.15, decks: 4, style: 'classic' },
      hatches: [[0.25, 0.38], [0.43, 0.56], [0.61, 0.74], [0.78, 0.89]],
      gear: [{ kind: 'derrick', x: 0.405, h: 16, boom: 0.8 }, { kind: 'derrick', x: 0.585, h: 16, boom: 0.8 }, { kind: 'derrick', x: 0.76, h: 15, boom: 0.7 }, { kind: 'mast', x: 0.93, h: 10 }],
    },
    { // grands mâts
      sheer: 3,
      house: { x: 0.42, w: 0.12, decks: 4, style: 'classic' },
      hatches: [[0.12, 0.24], [0.28, 0.38], [0.59, 0.7], [0.74, 0.86]],
      gear: [{ kind: 'derrick', x: 0.26, h: 18, boom: 0.9, aft: true }, { kind: 'derrick', x: 0.72, h: 18, boom: 0.9 }, { kind: 'mast', x: 0.92, h: 12 }, { kind: 'mast', x: 0.06, h: 9 }],
    },
  ],
  polyvalent: [null,
    { // moderne : tour à l'arrière, canot de chute, deux grues
      era: 'modern', sheer: 0, lifeboats: 'freefall',
      house: { x: 0.035, w: 0.12, decks: 5, style: 'modern' },
      hatches: [[0.22, 0.4], [0.46, 0.66], [0.72, 0.9]],
      gear: [{ kind: 'crane', x: 0.43, h: 20 }, { kind: 'crane', x: 0.69, h: 20 }, { kind: 'mast', x: 0.95, h: 9 }],
      sails: { at: [0.19], h: 19, chord: 7 },
    },
    { // ancien : passerelle aux deux tiers arrière, une cale derrière, mâts de charge et une grue
      sheer: 1.8, stern: 'cruiser',
      house: { x: 0.27, w: 0.14, decks: 4, style: 'classic' },
      hatches: [[0.08, 0.2], [0.45, 0.6], [0.65, 0.76], [0.8, 0.9]],
      gear: [{ kind: 'derrick', x: 0.235, h: 15, boom: 0.7, aft: true }, { kind: 'crane', x: 0.625, h: 20 }, { kind: 'derrick', x: 0.78, h: 15, boom: 0.7 }, { kind: 'mast', x: 0.94, h: 10 }],
    },
    { // passerelle à l'avant, deux grues qui se font face
      era: 'modern', sheer: 0, lifeboats: 'none',
      house: { x: 0.78, w: 0.12, decks: 5, style: 'modern' },
      hatches: [[0.06, 0.2], [0.25, 0.5], [0.55, 0.75]],
      gear: [{ kind: 'crane', x: 0.225, h: 20 }, { kind: 'crane', x: 0.525, h: 20 }, { kind: 'mast', x: 0.96, h: 8 }],
      sails: { at: [0.035], h: 19, chord: 7 },
    },
  ],
};
