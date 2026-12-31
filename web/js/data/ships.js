import { TECH_START } from './tech.js';

// Types de navires. Valeurs inspirées de navires réels, arrondies pour le jeu.
//  dwt        : capacité de chargement (tonnes)
//  holds      : cales disponibles (voir goods.js)
//  speed      : vitesse de service (nœuds) ; maxSpeed : vitesse maximale
//  burn       : consommation à la vitesse de service (t de fuel par jour), ∝ vitesse³
//  idleBurn   : consommation à quai ou au mouillage (t/jour)
//  draft      : tirant d'eau en charge (m) ; un port moins profond est refusé
//  crew       : équipage minimal
//  opex       : coûts fixes journaliers hors carburant et hors équipage ($)
//  price      : prix neuf (millions de $) ; life : durée de vie (années)
//  tank       : capacité des soutes (t de fuel) ; gt : jauge brute (taxes portuaires)
//  vintage    : modèle ancien, plus construit : seulement d'occasion, et très âgé
//  gear       : grues de bord (ou mâts de charge) : charge et décharge à bonne cadence même
//               dans un petit port (economy.js, GEAR_SIZE)
//  singleHull : pétrolier à simple coque : risque d'amende et de confiance perdue à chaque escale
//               dans un port exigeant (STRICT_FLAGS) sans coque renforcée (incidents.js, HULL_CHECK)
//  stock      : équipement livré avec le navire (core.js, createShip), coupé au départ
//  sail       : à la voile, sans carburant ; le vent décide de sa vitesse (sim/sail.js)
export const SHIP_TYPES = {
  // ---------- Marchandises diverses ----------
  caboteur: {
    name: 'Caboteur', category: 'Cargo', dwt: 6000, holds: ['divers', 'vrac'],
    speed: 11.5, maxSpeed: 12.5, burn: 8.5, idleBurn: 1.2, draft: 6.5, crew: 9, gear: true, stock: ['brouilleur'],
    opex: 2200, price: 8, life: 30, tank: 260, gt: 3000,
    blurb: 'Petit et économique. Entre partout, idéal pour démarrer.',
  },
  cargo_ancien: {
    name: 'Vieux cargo', category: 'Cargo', dwt: 9000, holds: ['divers', 'vrac'], vintage: true,
    speed: 12, maxSpeed: 13.5, burn: 15, idleBurn: 2.2, draft: 8.2, crew: 18, gear: true, stock: ['brouilleur'],
    opex: 1900, price: 12, life: 45, tank: 620, gt: 7000,
    blurb: 'Un cargo des années 60 aux mâts de charge, gourmand en carburant et en marins.',
  },
  polyvalent: {
    name: 'Cargo polyvalent', category: 'Cargo', dwt: 12500, holds: ['divers', 'vrac', 'conteneurs'],
    speed: 14, maxSpeed: 15.5, burn: 20, idleBurn: 2.5, draft: 8.6, crew: 14, gear: true, stock: ['brouilleur'],
    opex: 4000, price: 26, life: 28, tank: 750, gt: 9000,
    blurb: 'Transporte presque tout, avec ses propres grues.',
  },
  colis_lourds: {
    name: 'Navire colis lourds', category: 'Cargo', dwt: 14000, holds: ['lourd', 'divers', 'conteneurs'],
    speed: 15, maxSpeed: 16.5, burn: 26, idleBurn: 3, draft: 8.5, crew: 18, gear: true,
    opex: 5200, price: 38, life: 25, tank: 950, gt: 12000,
    blurb: 'Deux grues géantes pour les turbines, chaudières et engins hors normes. Seul à prendre les colis lourds.',
  },
  // ---------- Vraquiers ----------
  vraquier_handy: {
    name: 'Vraquier Handysize', category: 'Vraquier', dwt: 35000, holds: ['vrac'],
    speed: 13.5, maxSpeed: 14.5, burn: 24, idleBurn: 3, draft: 10.2, crew: 19, gear: true,
    opex: 4200, price: 27, life: 28, tank: 1300, gt: 21000,
    blurb: 'Le cheval de trait du vrac : céréales, minerai, charbon, engrais.',
  },
  vraquier_supramax: {
    name: 'Vraquier Supramax', category: 'Vraquier', dwt: 58000, holds: ['vrac'],
    speed: 14, maxSpeed: 15, burn: 30, idleBurn: 3.5, draft: 12.8, crew: 21, gear: true,
    opex: 5000, price: 32, life: 28, tank: 1800, gt: 32000,
    blurb: 'Plus grand, toujours équipé de grues : il charge et décharge partout.',
  },
  vraquier_panamax: {
    name: 'Vraquier Panamax', category: 'Vraquier', dwt: 82000, holds: ['vrac'],
    speed: 14, maxSpeed: 14.8, burn: 34, idleBurn: 4, draft: 14.4, crew: 22,
    opex: 5600, price: 36, life: 28, tank: 2200, gt: 43000,
    blurb: 'Sans grues, taillé pour le canal de Panama. Charbon et céréales en masse.',
  },
  vraquier_capesize: {
    name: 'Vraquier Capesize', category: 'Vraquier', dwt: 180000, holds: ['vrac'],
    speed: 14, maxSpeed: 14.8, burn: 52, idleBurn: 5, draft: 18.2, crew: 24,
    opex: 7500, price: 52, life: 27, tank: 3800, gt: 93000,
    blurb: 'Trop grand pour les canaux, il passe par le cap Horn. Le roi du minerai de fer.',
  },
  // ---------- Pétroliers et chimiquiers ----------
  petrolier_ancien: {
    name: 'Vieux pétrolier', category: 'Pétrolier', dwt: 32000, holds: ['liquide'], vintage: true,
    speed: 14.5, maxSpeed: 15.5, burn: 30, idleBurn: 4, draft: 11.2, crew: 26, singleHull: true,
    opex: 3900, price: 20, life: 45, tank: 1800, gt: 20000,
    blurb: 'Passerelle au milieu, machine à l\'arrière : un pétrolier des années 70. Bon marché, assoiffé.',
  },
  petrolier_mr: {
    name: 'Pétrolier de produits (MR)', category: 'Pétrolier', dwt: 48000, holds: ['liquide'],
    speed: 14, maxSpeed: 15, burn: 30, idleBurn: 4, draft: 12.2, crew: 22,
    opex: 5600, price: 36, life: 25, tank: 1600, gt: 29000,
    blurb: 'Brut et produits raffinés. Rentable, mais exigeant en ports.',
  },
  chimiquier: {
    name: 'Chimiquier', category: 'Pétrolier', dwt: 19000, holds: ['chimique', 'liquide'],
    speed: 14.5, maxSpeed: 15.5, burn: 24, idleBurn: 3, draft: 9.8, crew: 22,
    opex: 6200, price: 32, life: 25, tank: 1000, gt: 13000,
    blurb: 'Des dizaines de citernes inox séparées : produits chimiques et petits lots.',
  },
  petrolier_aframax: {
    name: 'Pétrolier Aframax', category: 'Pétrolier', dwt: 110000, holds: ['liquide'],
    speed: 14.5, maxSpeed: 15.3, burn: 48, idleBurn: 5, draft: 15, crew: 24,
    opex: 7800, price: 62, life: 25, tank: 3200, gt: 62000,
    blurb: 'Le pétrolier des mers régionales : mer du Nord, Méditerranée, Caraïbes.',
  },
  petrolier_suezmax: {
    name: 'Pétrolier Suezmax', category: 'Pétrolier', dwt: 158000, holds: ['liquide'],
    speed: 14.8, maxSpeed: 15.6, burn: 58, idleBurn: 6, draft: 17, crew: 25,
    opex: 8600, price: 78, life: 25, tank: 4000, gt: 81000,
    blurb: 'Le plus grand pétrolier à franchir le canal de Suez chargé.',
  },
  petrolier_vlcc: {
    name: 'Superpétrolier (VLCC)', category: 'Pétrolier', dwt: 300000, holds: ['liquide'],
    speed: 15, maxSpeed: 16, burn: 80, idleBurn: 8, draft: 21.5, crew: 28,
    opex: 10500, price: 120, life: 25, tank: 6500, gt: 160000,
    blurb: '300 000 tonnes de brut. Trop profond pour Suez : il fait le tour de l\'Afrique.',
  },
  petrolier_ulcc: {
    name: 'Géant des mers (ULCC)', category: 'Pétrolier', dwt: 440000, holds: ['liquide'],
    speed: 15.5, maxSpeed: 16.3, burn: 88, idleBurn: 9, draft: 24, crew: 30,
    opex: 12000, price: 115, life: 25, tank: 8500, gt: 234000,
    blurb: 'Le plus grand navire jamais construit. Seule une poignée de terminaux pétroliers peut l\'accueillir.',
  },
  // ---------- Gaz ----------
  gazier: {
    name: 'Gazier (GPL)', category: 'Gazier', dwt: 30000, holds: ['gpl'],
    speed: 16, maxSpeed: 17, burn: 36, idleBurn: 4, draft: 11, crew: 24,
    opex: 7200, price: 45, life: 25, tank: 2000, gt: 26000,
    blurb: 'Cuves cylindriques sous pression pour le butane et le propane.',
  },
  methanier: {
    name: 'Méthanier (GNL)', category: 'Gazier', dwt: 75000, holds: ['gnl'],
    speed: 19, maxSpeed: 20, burn: 110, idleBurn: 9, draft: 11.8, crew: 30,
    opex: 13000, price: 185, life: 30, tank: 5000, gt: 110000,
    blurb: 'Le gaz naturel à −162 °C dans quatre sphères géantes. Le navire de prestige par excellence.',
  },
  // ---------- Porte-conteneurs ----------
  feeder: {
    name: 'Porte-conteneurs feeder', category: 'Porte-conteneurs', dwt: 22000, holds: ['conteneurs'],
    speed: 18, maxSpeed: 20, burn: 46, idleBurn: 3.5, draft: 10, crew: 17,
    opex: 4600, price: 26, life: 25, tank: 1700, gt: 18000,
    blurb: '1 700 conteneurs. Rapide, gourmand en carburant.',
  },
  pc_panamax: {
    name: 'Porte-conteneurs Panamax', category: 'Porte-conteneurs', dwt: 55000, holds: ['conteneurs'],
    speed: 21, maxSpeed: 23, burn: 110, idleBurn: 6, draft: 13.5, crew: 22,
    opex: 9000, price: 75, life: 25, tank: 4500, gt: 52000,
    blurb: '4 500 conteneurs à 21 nœuds. Il franchit les nouvelles écluses de Panama.',
  },
  pc_geant: {
    name: 'Porte-conteneurs géant', category: 'Porte-conteneurs', dwt: 200000, holds: ['conteneurs'],
    speed: 22, maxSpeed: 23.5, burn: 190, idleBurn: 12, draft: 16, crew: 26,
    opex: 18000, price: 180, life: 25, tank: 12000, gt: 220000,
    blurb: '20 000 conteneurs, 400 mètres : le vaisseau amiral du commerce mondial.',
  },
  // ---------- Navires spécialisés ----------
  porte_voitures: {
    name: 'Transporteur de voitures', category: 'Spécialisé', dwt: 21000, holds: ['vehicules'],
    speed: 19, maxSpeed: 20.5, burn: 65, idleBurn: 5, draft: 10, crew: 22,
    opex: 8500, price: 85, life: 25, tank: 3000, gt: 70000,
    blurb: 'Une boîte à chaussures flottante : 6 500 véhicules sur douze ponts.',
  },
  frigorifique: {
    name: 'Navire frigorifique', category: 'Spécialisé', dwt: 12000, holds: ['frigo'],
    speed: 20, maxSpeed: 22, burn: 45, idleBurn: 4, draft: 9.5, crew: 20, gear: true,
    opex: 7000, price: 40, life: 25, tank: 1500, gt: 11000,
    blurb: 'Coque blanche et cales à −25 °C : fruits et viandes, à toute vitesse.',
  },
};
// Le voilier cargo : celui que garde le vainqueur de la grande course (sim/trident/race.js), jamais vendu ni construit. Hors de
// toutes les listes (enumerable : false) : ni courtier, ni chantier, ni alerte, ni concurrent ne peut en proposer un, mais
// SHIP_TYPES[ship.type] le trouve partout. À part les voiles, les chiffres d'un caboteur.
Object.defineProperty(SHIP_TYPES, 'voilier', { enumerable: false, value: {
  name: 'Voilier cargo', category: 'Cargo', dwt: 5000, holds: ['divers', 'vrac'], sail: true,
  speed: 8, maxSpeed: 10, burn: 0, idleBurn: 0, draft: 6.4, crew: 9,
  opex: 2200, price: 8, life: 30, tank: 0, gt: 3000,
  blurb: 'Trois mâts de carbone, des voiles qui se règlent toutes seules. Pas une goutte de carburant : le vent décide du reste.',
} });

export const familyOf = (type) => SHIP_TYPES[type].holds[0]; // la famille d'un modèle : sa première cale

// Allures : chaque modèle a plusieurs dessins (choix du propriétaire, 2026-12-23 et 24), sans effet sur
// le jeu : même prix, mêmes chiffres. Une ligne par allure (l'ordre de LOOKS, ui/shipshapes.js) ; from / to : années de
// construction où elle existe. Un navire garde la sienne toute sa vie (ship.look), son annonce la montre déjà.
// Par âge : le dessin du modèle, un ancien, un récent. Un chantier ne construit plus l'ancien.
const BY_AGE = [{ from: 2010 }, { to: 2013 }, { from: 2019 }];
// Les années où chaque allure d'un modèle se construit, dans l'ordre de ses dessins (LOOKS, ui/shipshapes.js).
export const SHIP_LOOKS = {
  caboteur: [{}, { from: 2010 }, { to: 2012 }, { from: 2000 }],
  polyvalent: [{}, { from: 2008 }, { to: 2012 }, { from: 2004 }],
  cargo_ancien: [{}, {}, {}, {}],
  petrolier_ancien: [{}, { to: 1994 }, { from: 1992 }], // jamais neuf : de 26 à 42 ans sur le marché
};
for (const [id, T] of Object.entries(SHIP_TYPES)) if (!T.vintage) SHIP_LOOKS[id] ??= BY_AGE;
/** L'allure d'un navire construit telle année. seed : numéro de l'annonce, ou chantier d'un navire neuf (sans tirage au sort). */
export function pickLook(typeId, year, seed) {
  const all = SHIP_LOOKS[typeId];
  if (!all) return 0;
  const fit = all.map((_, i) => i).filter((i) => !(all[i].from > year) && !(all[i].to < year));
  let n = 7;
  for (const ch of String(seed)) n = (Math.imul(n, 31) + ch.charCodeAt(0)) >>> 0;
  return fit[(Math.imul(n, 2654435761) >>> 16) % fit.length];
}
/** Celle d'un navire neuf : chaque chantier a la sienne, l'image de la fenêtre de commande la montre. gen : l'année de la commande. */
export const yardLook = (typeId, gen, yard) => pickLook(typeId, gen || TECH_START, `${typeId}/${yard}`);

// Les catégories de SHIP_TYPES (champ category), dans l'ordre de la liste (menu de l'alerte du courtier, ui/alertmenu.js),
// avec le nom de l'alerte posée sur toute la catégorie (sim/brokeralerts.js addBrokerAlert).
export const SHIP_CATEGORIES = {
  Cargo: 'Tous les cargos',
  Vraquier: 'Tous les vraquiers',
  Pétrolier: 'Tous les pétroliers',
  Gazier: 'Tous les gaziers',
  'Porte-conteneurs': 'Tous les porte-conteneurs',
  Spécialisé: 'Tous les navires spécialisés',
};

// Salaire moyen d'un marin par jour (avant le coefficient du pavillon).
export const CREW_DAY_COST = 140;

// Visites du chantier (sim/survey.js, choix du propriétaire, 2026-11-28) : tous les `every` ans depuis la construction,
// dans un port à chantier, jusqu'à `early` jours en avance sans décaler le calendrier. Prix : une part du prix d'un
// navire neuf qui grandit avec l'âge (`share`, l'âge ramené à une vie de `life` ans : les modèles anciens, prévus pour
// 45 ans, vieillissent moins vite), au tarif du chantier (sim/defects.js REPAIR_FACTOR, economy.js repairIndex). À la fin de sa vie
// (âge ramené ≥ refitAge) : grande refonte (`refit` + `refitStep` par tranche de `every` ans au-delà, plus les
// réparations jusqu'à `refitTo` %, `refitDays` jours, chantier complet) ou la casse. Un seul rappel, `remind` jours
// avant (choix du propriétaire : « ou vendez-le avant », avec sa valeur de revente) ; les automatismes (concurrents,
// ligne régulière, capitaine) partent vers un chantier `sail` jours avant ; en retard, les chargeurs refusent le navire (ni contrat ni négoce : il navigue à vide jusqu'à un chantier).
// Première échéance au plus tôt après : navire de départ `graceStarter` jours, occasion `graceBuy`, sauvegarde `graceSave`.
// Les parts ont été divisées par trois environ par rapport à la première idée (1 % à 5 ans… 10 % à 20 ans) : les navires
// de départ ont 22 à 26 ans, leur visite aurait coûté presque leur prix (règle 3 : les vieux navires bon marché restent jouables).
// fake : certificat de complaisance acheté dans un port d'un pays sous embargo (`share` du prix de la visite, `hours`,
// vertu) ; chaque port exigeant le découvre avec `odds` : détention le temps d'une vraie visite, payée `urgent` fois le
// tarif, amende (fineMin, finePerGt de jauge brute) et confiance perdue (incidents.js certRisk).
export const SURVEY = {
  every: 5, early: 180, remind: 60, sail: 30, life: 25,
  share: [[0, 0], [5, 0.005], [10, 0.012], [15, 0.022], [20, 0.035], [25, 0.05]],
  refitAge: 25, refit: 0.05, refitStep: 0.015, refitTo: 90, refitDays: 30, days: 4, daysPerYear: 0.5,
  graceStarter: 730, graceBuy: 45, graceSave: 180,
  fake: { share: 1 / 3, hours: 24, virtue: -3, odds: 0.15, fineMin: 200000, finePerGt: 10, trust: -3, urgent: 1.25 },
};

// Niveau de l'équipage (« let's call it training », le propriétaire, 2026-12-29 ; durées : sim/crew.js TRAINING) : mieux formé, il coûte plus cher, provoque moins
// d'incidents et sait mieux évaluer les dangers (le joueur voit des risques plus précis).
//  wage   : coefficient sur les salaires
//  safety : coefficient sur la fréquence des incidents et le risque de naufrage
//  info   : 0 avis qualitatif, 1 fourchettes, 2 chiffres précis et risque du voyage
//  fight  : points de défense à l'abordage et au combat à bord (sim/piracy.js)
//  unlock : niveau qu'on n'engage pas, débloqué par une spécialité de l'équipage (sim/crew.js)
//  short  : après « équipage »
//  icon   : portrait à contre-jour (tools/icons/crew.mjs), en grand à gauche des cartes de l'onglet Équipage
export const CREW_LEVELS = [
  { name: 'Formation de base', short: 'de base', icon: '👷', wage: 1, safety: 1, info: 0, fight: 0,
    blurb: 'Le minimum réglementaire. Le capitaine ne vous donne qu\'un avis général sur les dangers.' },
  { name: 'Formation avancée', short: 'avancé', icon: '🔭', wage: 1.35, safety: 0.85, info: 1, fight: 0.8,
    blurb: 'Des officiers expérimentés : moins d\'incidents, et une estimation chiffrée des risques.' },
  { name: 'Formation d\'élite', short: 'd\'élite', icon: '🧰', wage: 1.8, safety: 0.7, info: 2, fight: 1,
    blurb: 'Le chef mécanicien connaît chaque boulon : beaucoup moins d\'incidents, risques évalués précisément, voyage par voyage.' },
  // Débloqué par la spécialité « Vieux briscards » au niveau 3 : sans prime d'embauche, au salaire de base.
  { name: 'Vieux briscards', short: 'de vieux briscards', icon: '👴', wage: 1, safety: 0.6, info: 2, fight: 1.3, unlock: 'briscard',
    blurb: 'Ils ont tout vu : le moins d\'incidents, la meilleure défense, des risques chiffrés précisément. Ils restent pour le navire, pas pour la paie.' },
];

// Noms proposés pour les nouveaux navires.
export const SHIP_NAMES = [
  'Albatros', 'Mistral', 'Belle-Île', 'Cormoran', 'Étoile du Nord', 'Goéland', 'Iroise',
  'Kerguelen', 'Lys de Mer', 'Marie-Galante', 'Noroît', 'Ouessant', 'Pélican', 'Roche-Bonne',
  'Saint-Malo', 'Sirocco', 'Tramontane', 'Ushant Star', 'Vent d\'Ouest', 'Zéphyr', 'Aurore',
  'Boréal', 'Cap Horn', 'Dauphin', 'Espadon', 'Fou de Bassan', 'Grand Large', 'Hermine',
  'Islandais', 'Jusant', 'Kraken', 'Laminaire', 'Mascaret', 'Narval', 'Orque', 'Perle Noire',
  'Quiberon', 'Raz de Sein', 'Sterne', 'Thalassa', 'Ulysse', 'Vigie', 'Wapiti', 'Yole',
  'Alizé', 'Bel Espoir', 'Calypso', 'Dunkerque', 'Écume', 'Finistère', 'Glénan', 'Houat',
  'Île de Batz', 'Joséphine', 'Korrigan', 'Lorient', 'Maëlstrom', 'Nantes', 'Océane', 'Penmarc\'h',
  'Rochebonne', 'Sein', 'Tévennec', 'Valparaiso', 'Ys', 'Zanzibar', 'Armen', 'Bréhat',
];

// Noms de capitaine proposés (fiche du navire → Équipage).
export const CAPTAIN_NAMES = ['Yann Le Goff', 'Amara Diallo', 'Sven Halvorsen', 'Mei Lin', 'Diego Ferreira', 'Aiko Tanaka', 'Kwame Mensah', 'Elena Petrova',
  'Rahul Mehta', 'Fatima Benali', 'Jonas Becker', 'Lucía Moreno', 'Tomasz Nowak', 'Nadia Haddad', 'Erik Lindqvist', 'Grace Okafor', 'Matteo Rossi',
  'Anouk de Vries', 'Kenji Mori', 'Rosa Alvarez', 'Ioannis Pappas', 'Leïla Mansour', 'Hamish MacLeod', 'Thi Lan Nguyen', 'Bastien Kerjean', 'Olu Adeyemi'];
