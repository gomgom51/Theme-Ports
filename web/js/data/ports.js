// Pavillons : ce que le pays du port d'attache apporte à la compagnie.
//  tax      : impôt sur les bénéfices
//  crew     : coefficient sur les salaires d'équipage
//  subsidy  : aide à la construction sur les navires neufs
//  rating   : qualité du registre (vertu de départ, douanes, corruption)
//  rate     : taux d'intérêt annuel des prêts
export const FLAGS = {
  NL: { name: 'Pays-Bas',        tax: 0.090, crew: 1.150, subsidy: 0.00, rating: 85, rate: 0.045 },
  DE: { name: 'Allemagne',       tax: 0.099, crew: 1.200, subsidy: 0.00, rating: 85, rate: 0.045 },
  FR: { name: 'France',          tax: 0.105, crew: 1.225, subsidy: 0.04, rating: 82, rate: 0.050 },
  GR: { name: 'Grèce',           tax: 0.075, crew: 1.025, subsidy: 0.00, rating: 70, rate: 0.065 },
  EG: { name: 'Égypte',          tax: 0.132, crew: 0.850, subsidy: 0.00, rating: 45, rate: 0.120 },
  SA: { name: 'Arabie saoudite', tax: 0.075, crew: 0.975, subsidy: 0.00, rating: 55, rate: 0.060 },
  AE: { name: 'Émirats arabes unis', tax: 0.060, crew: 0.950, subsidy: 0.00, rating: 62, rate: 0.055 },
  IN: { name: 'Inde',            tax: 0.150, crew: 0.825, subsidy: 0.00, rating: 55, rate: 0.090 },
  SG: { name: 'Singapour',       tax: 0.060, crew: 1.025, subsidy: 0.00, rating: 86, rate: 0.040 },
  CN: { name: 'Chine',           tax: 0.120, crew: 0.875, subsidy: 0.12, rating: 60, rate: 0.050 },
  KR: { name: 'Corée du Sud',    tax: 0.114, crew: 0.975, subsidy: 0.10, rating: 75, rate: 0.050 },
  JP: { name: 'Japon',           tax: 0.150, crew: 1.150, subsidy: 0.08, rating: 86, rate: 0.020 },
  AU: { name: 'Australie',       tax: 0.180, crew: 1.325, subsidy: 0.00, rating: 85, rate: 0.055 },
  ZA: { name: 'Afrique du Sud',  tax: 0.162, crew: 0.900, subsidy: 0.00, rating: 55, rate: 0.100 },
  NG: { name: 'Nigeria',         tax: 0.180, crew: 0.800, subsidy: 0.00, rating: 30, rate: 0.160 },
  CI: { name: 'Côte d\'Ivoire',  tax: 0.150, crew: 0.800, subsidy: 0.00, rating: 38, rate: 0.120 },
  BR: { name: 'Brésil',          tax: 0.204, crew: 0.950, subsidy: 0.05, rating: 50, rate: 0.120 },
  AR: { name: 'Argentine',       tax: 0.210, crew: 0.925, subsidy: 0.00, rating: 35, rate: 0.250 },
  US: { name: 'États-Unis',      tax: 0.126, crew: 1.425, subsidy: 0.00, rating: 80, rate: 0.050 },
  CA: { name: 'Canada',          tax: 0.156, crew: 1.275, subsidy: 0.00, rating: 82, rate: 0.050 },
  IT: { name: 'Italie',          tax: 0.144, crew: 1.175, subsidy: 0.03, rating: 75, rate: 0.050 },
  ES: { name: 'Espagne',         tax: 0.150, crew: 1.125, subsidy: 0.02, rating: 75, rate: 0.050 },
  TR: { name: 'Turquie',         tax: 0.120, crew: 0.875, subsidy: 0.04, rating: 55, rate: 0.150 },
  PL: { name: 'Pologne',         tax: 0.117, crew: 0.975, subsidy: 0.03, rating: 68, rate: 0.060 },
  RO: { name: 'Roumanie',        tax: 0.108, crew: 0.950, subsidy: 0.00, rating: 65, rate: 0.070 },
  IR: { name: 'Iran',            tax: 0.150, crew: 0.800, subsidy: 0.06, rating: 20, rate: 0.220 },
  DJ: { name: 'Djibouti',        tax: 0.150, crew: 0.850, subsidy: 0.00, rating: 35, rate: 0.120 },
  KE: { name: 'Kenya',           tax: 0.180, crew: 0.800, subsidy: 0.00, rating: 40, rate: 0.130 },
  AO: { name: 'Angola',          tax: 0.180, crew: 0.875, subsidy: 0.00, rating: 30, rate: 0.180 },
  GH: { name: 'Ghana',           tax: 0.150, crew: 0.800, subsidy: 0.00, rating: 40, rate: 0.200 },
  PK: { name: 'Pakistan',        tax: 0.174, crew: 0.775, subsidy: 0.00, rating: 35, rate: 0.150 },
  LK: { name: 'Sri Lanka',       tax: 0.144, crew: 0.800, subsidy: 0.00, rating: 45, rate: 0.120 },
  HK: { name: 'Hong Kong',       tax: 0.084, crew: 1.050, subsidy: 0.00, rating: 85, rate: 0.045 },
  MY: { name: 'Malaisie',        tax: 0.144, crew: 0.900, subsidy: 0.03, rating: 70, rate: 0.055 },
  ID: { name: 'Indonésie',       tax: 0.132, crew: 0.825, subsidy: 0.03, rating: 50, rate: 0.090 },
  PH: { name: 'Philippines',     tax: 0.150, crew: 0.775, subsidy: 0.00, rating: 45, rate: 0.080 },
  VN: { name: 'Viêt Nam',        tax: 0.120, crew: 0.800, subsidy: 0.06, rating: 55, rate: 0.070 },
  NZ: { name: 'Nouvelle-Zélande', tax: 0.168, crew: 1.250, subsidy: 0.00, rating: 85, rate: 0.055 },
  CO: { name: 'Colombie',        tax: 0.210, crew: 0.900, subsidy: 0.00, rating: 45, rate: 0.110 },
  MX: { name: 'Mexique',         tax: 0.180, crew: 0.925, subsidy: 0.00, rating: 55, rate: 0.100 },
  CL: { name: 'Chili',           tax: 0.162, crew: 0.975, subsidy: 0.00, rating: 70, rate: 0.070 },
  VE: { name: 'Venezuela',       tax: 0.204, crew: 0.800, subsidy: 0.00, rating: 15, rate: 0.300 },
  QA: { name: 'Qatar',           tax: 0.090, crew: 0.950, subsidy: 0.00, rating: 65, rate: 0.055 },
  PA: { name: 'Panama',          tax: 0.060, crew: 0.850, subsidy: 0.00, rating: 40, rate: 0.070 },
  RU: { name: 'Russie',          tax: 0.120, crew: 0.900, subsidy: 0.05, rating: 25, rate: 0.200 },
  BD: { name: 'Bangladesh',      tax: 0.165, crew: 0.750, subsidy: 0.00, rating: 35, rate: 0.120 },
  DZ: { name: 'Algérie',         tax: 0.156, crew: 0.875, subsidy: 0.00, rating: 40, rate: 0.100 },
  MA: { name: 'Maroc',           tax: 0.150, crew: 0.875, subsidy: 0.00, rating: 55, rate: 0.070 },
  IL: { name: 'Israël',          tax: 0.138, crew: 1.150, subsidy: 0.00, rating: 75, rate: 0.055 },
  LY: { name: 'Libye',           tax: 0.120, crew: 0.850, subsidy: 0.00, rating: 15, rate: 0.200 },
  KP: { name: 'Corée du Nord',   tax: 0.110, crew: 0.700, subsidy: 0.00, rating: 5,  rate: 0.350 },
};

// Ports. Coordonnées réelles (le routage les rattache à la mer la plus proche).
//  size      : 1 (petit) à 5 (géant) : profondeur des marchés, cadence de manutention
//  draft     : tirant d'eau maximal accepté (m)
//  terminals : cales que le port sait charger et décharger
//  deep      : terminaux plus profonds que le port principal, par type de cale
//              (bouées pétrolières au large, quais minéraliers) : { liquide: 22 }
//  fuel      : coefficient sur le prix mondial du fuel
//  repair    : 0 = aucun chantier, 1 = réparations simples (jusqu'à 70 %),
//              2 = chantier complet, 3 = grand chantier (moins cher)
//  fees      : coefficient sur les taxes portuaires, pilotes et remorqueurs
//  exp / imp : marchandises exportées / importées et leur intensité (0 à 1)
//  blurb     : avantages et inconvénients, affichés au choix du port d'attache
//  ice       : port saisonnier (voir sim/ice.js) : jour de l'année du dégel (open) et du gel
//              (close), à quelques jours près chaque année (spread)
//  fragile   : côte fragile (nom de la côte) : une marée noire à l'approche y coûte très cher, et la ville
//              ferme alors son port aux pétroliers sans coque renforcée (voir sim/pollution.js, FRAGILE)
const STD = ['vrac', 'liquide', 'divers', 'conteneurs'];

// Les ports : leur place, leur taille, leurs terminaux, ce qu'ils vendent et ce qu'ils achètent.
export const PORTS = {
  rotterdam: {
    name: 'Rotterdam', flag: 'NL', lat: 51.95, lon: 4.05, size: 5, draft: 24,
    terminals: [...STD, 'chimique', 'gpl', 'gnl', 'vehicules', 'frigo', 'lourd'], fuel: 0.97, repair: 3, fees: 1.15,
    exp: { raffines: 0.9, machines: 0.6, manufactures: 0.5, engrais: 0.4, chimie: 0.9, colis: 0.3, camions: 0.1 },
    imp: { brut: 1, minerai: 0.7, charbon: 0.6, cereales: 0.4, cafe_cacao: 0.5, bois: 0.3, gnl: 0.6, fruits: 1, vehicules: 0.5, gpl: 0.3, manufactures: 0.6 },
    blurb: 'Le plus grand port d\'Europe : tout y passe, mais tout y coûte cher.',
  },
  hambourg: {
    name: 'Hambourg', flag: 'DE', lat: 53.54, lon: 9.95, size: 4, draft: 15.1,
    terminals: [...STD, 'chimique', 'vehicules', 'frigo', 'lourd'], fuel: 1.0, repair: 2, fees: 1.1,
    exp: { machines: 1, manufactures: 0.6, acier: 0.3, chimie: 0.5, vehicules: 0.6, colis: 0.8, camions: 0.3 },
    imp: { cafe_cacao: 0.8, minerai: 0.5, charbon: 0.4, brut: 0.4, fruits: 0.6 },
    blurb: 'Porte de l\'industrie allemande. Accès par l\'Elbe : tirant d\'eau limité.',
  },
  le_havre: {
    name: 'Le Havre', flag: 'FR', lat: 49.48, lon: 0.1, size: 4, draft: 16,
    terminals: [...STD, 'chimique', 'gpl', 'vehicules', 'frigo', 'lourd'], deep: { liquide: 22 }, fuel: 1.02, repair: 2, fees: 1.05,
    exp: { cereales: 0.9, machines: 0.5, raffines: 0.4, vehicules: 0.3, chimie: 0.3, camions: 0.2 },
    imp: { brut: 0.7, manufactures: 0.6, cafe_cacao: 0.4, bois: 0.4, fruits: 0.5, gpl: 0.2 },
    fragile: 'Côtes de Bretagne et Manche',
    blurb: 'Grand port céréalier. Pavillon solide mais équipages coûteux.',
  },
  marseille: {
    name: 'Marseille', flag: 'FR', lat: 43.33, lon: 5.33, size: 3, draft: 14.5,
    terminals: [...STD, 'chimique', 'gpl', 'gnl', 'vehicules', 'frigo'], deep: { liquide: 22 }, fuel: 1.03, repair: 2, fees: 1.0,
    exp: { raffines: 0.8, acier: 0.4, chimie: 0.3, camions: 0.15 },
    imp: { brut: 0.9, manufactures: 0.5, cereales: 0.2, gnl: 0.4, gpl: 0.3, fruits: 0.4 },
    fragile: 'Côte d\'Azur et Ligurie',
    blurb: 'Au cœur de la Méditerranée, à deux pas du canal de Suez.',
  },
  piree: {
    name: 'Le Pirée', flag: 'GR', lat: 37.94, lon: 23.6, size: 4, draft: 18,
    terminals: [...STD, 'chimique', 'gpl', 'gnl', 'vehicules', 'frigo'], fuel: 0.96, repair: 2, fees: 0.9,
    exp: { raffines: 0.4, manufactures: 0.3 },
    imp: { cereales: 0.6, brut: 0.5, manufactures: 0.4, bois: 0.3, vehicules: 0.3, fruits: 0.3, chimie: 0.3, gnl: 0.2, gpl: 0.2, camions: 0.3 },
    fragile: 'Îles de la mer Égée',
    blurb: 'Nation d\'armateurs : impôts légers et équipages expérimentés.',
  },
  alexandrie: {
    name: 'Alexandrie', flag: 'EG', lat: 31.18, lon: 29.87, size: 3, draft: 12,
    terminals: [...STD, 'chimique', 'gpl', 'vehicules', 'frigo', 'lourd'], deep: { liquide: 18 }, fuel: 0.92, repair: 1, fees: 0.8,
    exp: { engrais: 0.8, raffines: 0.3 },
    imp: { cereales: 1, bois: 0.5, machines: 0.4, acier: 0.4, chimie: 0.4, gpl: 0.3, vehicules: 0.3, colis: 0.5, fruits: 0.2, camions: 0.5 },
    blurb: 'Premier importateur de blé au monde. Crédit cher, équipages bon marché.',
  },
  djeddah: {
    name: 'Djeddah', flag: 'SA', lat: 21.45, lon: 39.15, size: 4, draft: 16,
    terminals: [...STD, 'chimique', 'gpl', 'vehicules', 'frigo', 'lourd'], deep: { liquide: 18 }, fuel: 0.85, repair: 1, fees: 0.9,
    exp: { raffines: 0.7, engrais: 0.5, chimie: 0.5 },
    imp: { cereales: 0.8, manufactures: 0.7, machines: 0.5, acier: 0.4, vehicules: 0.5, fruits: 0.5, colis: 0.7, camions: 0.5 },
    blurb: 'Sur la mer Rouge, entre Suez et l\'océan Indien. Carburant bon marché.',
  },
  ras_tanura: {
    name: 'Ras Tanura', flag: 'SA', lat: 26.65, lon: 50.17, size: 4, draft: 25,
    terminals: ['liquide', 'gpl'], fuel: 0.8, repair: 0, fees: 0.85,
    exp: { brut: 1, raffines: 0.6, gpl: 0.8 },
    imp: {},
    blurb: 'Terminal pétrolier géant. Uniquement des pétroliers, aucun chantier.',
  },
  dubai: {
    name: 'Dubaï', flag: 'AE', lat: 25.0, lon: 55.05, size: 5, draft: 17,
    terminals: [...STD, 'chimique', 'gpl', 'gnl', 'vehicules', 'frigo', 'lourd'], deep: { liquide: 20 }, fuel: 0.86, repair: 3, fees: 0.95,
    exp: { raffines: 0.6, manufactures: 0.4, acier: 0.3, gpl: 0.3, vehicules: 0.2, camions: 0.15 },
    imp: { manufactures: 0.6, machines: 0.6, cereales: 0.5, acier: 0.4, bois: 0.4, vehicules: 0.6, fruits: 0.6, colis: 0.8, gnl: 0.3, camions: 0.3 },
    blurb: 'Jebel Ali, plaque tournante du Golfe : impôts très légers, grand chantier naval.',
  },
  mumbai: {
    name: 'Mumbai', flag: 'IN', lat: 18.95, lon: 72.85, size: 4, draft: 14,
    terminals: [...STD, 'chimique', 'gpl', 'gnl', 'vehicules', 'frigo', 'lourd'], deep: { liquide: 24.5 }, fuel: 0.95, repair: 2, fees: 0.85,
    exp: { acier: 0.6, manufactures: 0.5, raffines: 0.5, vehicules: 0.3, camions: 0.2 },
    imp: { brut: 0.9, engrais: 0.7, charbon: 0.6, machines: 0.5, gpl: 1, gnl: 0.6, chimie: 0.8, colis: 0.6 },
    blurb: 'Équipages les moins chers d\'Asie, mais lourdeurs administratives.',
  },
  singapour: {
    name: 'Singapour', flag: 'SG', lat: 1.26, lon: 103.82, size: 5, draft: 23,
    terminals: [...STD, 'chimique', 'gpl', 'gnl', 'vehicules', 'frigo', 'lourd'], deep: { liquide: 24.5 }, fuel: 0.9, repair: 3, fees: 0.95,
    exp: { raffines: 1, manufactures: 0.5, machines: 0.4, chimie: 0.7 },
    imp: { brut: 0.9, cereales: 0.3, manufactures: 0.3, gnl: 0.3, gpl: 0.3, fruits: 0.4, colis: 0.3, camions: 0.3 },
    blurb: 'Le carrefour du monde : carburant le moins cher, chantiers d\'excellence, impôts très légers.',
  },
  shanghai: {
    name: 'Shanghai', flag: 'CN', lat: 30.62, lon: 122.07, size: 5, draft: 17,
    terminals: [...STD, 'chimique', 'gpl', 'gnl', 'vehicules', 'frigo', 'lourd'], deep: { vrac: 22.5, liquide: 24.5 }, fuel: 0.94, repair: 3, fees: 0.9,
    exp: { manufactures: 1, machines: 0.6, acier: 0.8, vehicules: 0.6, colis: 1, chimie: 0.3, camions: 0.35 },
    imp: { minerai: 1, charbon: 0.8, brut: 0.8, cereales: 0.6, bois: 0.5, cafe_cacao: 0.2, gnl: 0.8, gpl: 0.8, chimie: 0.8, fruits: 0.5, machines: 0.5 },
    blurb: 'L\'usine du monde. Aides à la construction de navires neufs.',
  },
  busan: {
    name: 'Busan', flag: 'KR', lat: 35.08, lon: 129.06, size: 4, draft: 17,
    terminals: [...STD, 'chimique', 'gpl', 'gnl', 'vehicules', 'frigo', 'lourd'], deep: { vrac: 20, liquide: 24.5 }, fuel: 0.95, repair: 3, fees: 0.95,
    exp: { machines: 0.7, acier: 0.7, manufactures: 0.6, vehicules: 0.9, colis: 0.7, chimie: 0.4, camions: 0.25 },
    imp: { minerai: 0.7, charbon: 0.7, brut: 0.7, cereales: 0.4, gnl: 0.8, gpl: 0.6, fruits: 0.3, manufactures: 0.3 },
    blurb: 'Patrie des grands chantiers navals : navires neufs aidés, réparations rapides.',
  },
  yokohama: {
    name: 'Yokohama', flag: 'JP', lat: 35.44, lon: 139.66, size: 4, draft: 16,
    terminals: [...STD, 'chimique', 'gpl', 'gnl', 'vehicules', 'frigo', 'lourd'], deep: { vrac: 20, liquide: 24.5 }, fuel: 1.02, repair: 3, fees: 1.15,
    exp: { machines: 1, manufactures: 0.5, acier: 0.4, vehicules: 1, colis: 0.6, camions: 0.3 },
    imp: { charbon: 0.7, minerai: 0.6, brut: 0.7, cereales: 0.6, bois: 0.5, gnl: 1, gpl: 0.7, fruits: 0.7, chimie: 0.4, manufactures: 0.5 },
    fragile: 'Baie de Tokyo',
    blurb: 'Crédit presque gratuit et réputation impeccable, mais tout est cher.',
  },
  port_hedland: {
    name: 'Port Hedland', flag: 'AU', lat: -20.31, lon: 118.58, size: 4, draft: 19.5,
    terminals: ['vrac'], fuel: 1.1, repair: 0, fees: 1.0,
    exp: { minerai: 1 },
    imp: {},
    blurb: 'Premier port minéralier du monde. Vraquiers uniquement, aucun chantier.',
  },
  sydney: {
    name: 'Sydney', flag: 'AU', lat: -33.85, lon: 151.25, size: 3, draft: 14,
    terminals: [...STD, 'chimique', 'vehicules', 'frigo', 'lourd'], deep: { vrac: 18.5 }, fuel: 1.08, repair: 2, fees: 1.1,
    exp: { charbon: 0.8, cereales: 0.6, minerai: 0.2, fruits: 0.4 },
    imp: { manufactures: 0.7, raffines: 0.7, machines: 0.5, vehicules: 0.7, chimie: 0.2, colis: 0.4, camions: 0.5 },
    blurb: 'Charbon et blé à exporter, mais loin de tout et salaires élevés.',
  },
  durban: {
    name: 'Durban', flag: 'ZA', lat: -29.87, lon: 31.03, size: 3, draft: 12.8,
    terminals: [...STD, 'chimique', 'vehicules', 'frigo', 'lourd'], deep: { liquide: 17 }, fuel: 0.98, repair: 2, fees: 0.9,
    exp: { charbon: 0.7, minerai: 0.4, acier: 0.3, fruits: 0.6, vehicules: 0.3, camions: 0.1 },
    imp: { brut: 0.6, manufactures: 0.6, cereales: 0.3, machines: 0.4, chimie: 0.4, colis: 0.4 },
    blurb: 'Escale obligée sur la route du Cap quand Suez est fermé.',
  },
  lagos: {
    name: 'Lagos', flag: 'NG', lat: 6.43, lon: 3.4, size: 3, draft: 13.5,
    terminals: [...STD, 'chimique', 'gpl', 'gnl', 'vehicules', 'frigo', 'lourd'], deep: { liquide: 22 }, fuel: 1.05, repair: 1, fees: 1.1,
    exp: { brut: 0.9, cafe_cacao: 0.4, gnl: 0.6, gpl: 0.3 },
    imp: { raffines: 1, cereales: 0.6, manufactures: 0.7, machines: 0.4, vehicules: 0.4, chimie: 0.4, colis: 0.6, fruits: 0.2, camions: 0.6 },
    blurb: 'Exporte du brut et importe son essence ! Gros marché, crédit hors de prix.',
  },
  abidjan: {
    name: 'Abidjan', flag: 'CI', lat: 5.25, lon: -4.0, size: 2, draft: 13,
    terminals: [...STD, 'chimique', 'vehicules', 'frigo', 'lourd'], fuel: 1.04, repair: 1, fees: 0.95,
    exp: { cafe_cacao: 1, bois: 0.6, fruits: 0.7 },
    imp: { raffines: 0.6, cereales: 0.6, manufactures: 0.5, chimie: 0.2, vehicules: 0.2, colis: 0.3, camions: 0.4 },
    blurb: 'Capitale mondiale du cacao. Petit marché, risque de prix élevé.',
  },
  santos: {
    name: 'Santos', flag: 'BR', lat: -23.98, lon: -46.3, size: 4, draft: 15,
    terminals: [...STD, 'chimique', 'gpl', 'vehicules', 'frigo', 'lourd'], fuel: 1.0, repair: 2, fees: 1.0,
    exp: { cereales: 1, cafe_cacao: 0.9, minerai: 0.5, bois: 0.3, fruits: 0.8, vehicules: 0.2, camions: 0.15 },
    imp: { engrais: 0.9, machines: 0.6, manufactures: 0.5, raffines: 0.5, chimie: 0.6, gpl: 0.3, colis: 0.4, vehicules: 0.3 },
    blurb: 'Soja, café, sucre : un géant agricole. Impôts lourds.',
  },
  buenos_aires: {
    name: 'Buenos Aires', flag: 'AR', lat: -34.6, lon: -58.37, size: 3, draft: 10,
    terminals: [...STD, 'chimique', 'vehicules', 'frigo', 'lourd'], fuel: 1.05, repair: 1, fees: 0.95,
    exp: { cereales: 1, bois: 0.3, fruits: 0.6 },
    imp: { machines: 0.6, manufactures: 0.5, engrais: 0.6, raffines: 0.4, chimie: 0.4, vehicules: 0.3, colis: 0.3, camions: 0.4 },
    blurb: 'Grenier à blé, mais au fond du Río de la Plata : 10 m de tirant d\'eau maximum.',
  },
  colon: {
    name: 'Colón', flag: 'PA', lat: 9.55, lon: -79.65, size: 3, draft: 15,
    terminals: [...STD, 'chimique', 'vehicules', 'frigo', 'lourd'], fuel: 0.93, repair: 2, fees: 0.85,
    exp: { manufactures: 0.3, fruits: 1 },
    imp: { raffines: 0.5, manufactures: 0.3, vehicules: 0.2, colis: 0.2, camions: 0.3 },
    blurb: 'Pavillon de complaisance : impôts très légers et équipages bon marché, réputation médiocre.',
  },
  new_york: {
    name: 'New York', flag: 'US', lat: 40.6, lon: -74.05, size: 5, draft: 15.2,
    terminals: [...STD, 'chimique', 'gpl', 'vehicules', 'frigo', 'lourd'], fuel: 1.04, repair: 2, fees: 1.2,
    exp: { machines: 0.4, raffines: 0.4, camions: 0.1 },
    imp: { manufactures: 1, cafe_cacao: 0.6, acier: 0.4, brut: 0.4, machines: 0.4, fruits: 0.8, vehicules: 0.8, chimie: 0.4 },
    blurb: 'Le plus gros marché de consommation. Équipages américains très chers.',
  },
  houston: {
    name: 'Houston', flag: 'US', lat: 29.35, lon: -94.75, size: 5, draft: 14,
    terminals: [...STD, 'chimique', 'gpl', 'gnl', 'vehicules', 'frigo', 'lourd'], deep: { liquide: 25 }, fuel: 0.92, repair: 2, fees: 1.05,
    exp: { raffines: 1, brut: 0.6, cereales: 0.6, engrais: 0.3, chimie: 1, gpl: 1, gnl: 0.7, colis: 0.3, camions: 0.2 },
    imp: { manufactures: 0.5, acier: 0.5, machines: 0.4, colis: 0.5, vehicules: 0.3 },
    blurb: 'Capitale de la pétrochimie : produits raffinés à profusion.',
  },
  los_angeles: {
    name: 'Los Angeles', flag: 'US', lat: 33.73, lon: -118.26, size: 5, draft: 16,
    terminals: [...STD, 'chimique', 'vehicules', 'frigo', 'lourd'], deep: { liquide: 20 }, fuel: 1.06, repair: 2, fees: 1.2,
    exp: { cereales: 0.3, raffines: 0.3, machines: 0.4 },
    imp: { manufactures: 1, machines: 0.6, brut: 0.5, acier: 0.3, vehicules: 1, fruits: 0.5, chimie: 0.4, camions: 0.3 },
    blurb: 'Porte d\'entrée des produits asiatiques en Amérique.',
  },
  vancouver: {
    name: 'Vancouver', flag: 'CA', lat: 49.29, lon: -123.12, size: 4, draft: 15.5,
    terminals: [...STD, 'chimique', 'gpl', 'vehicules', 'frigo', 'lourd'], fuel: 1.03, repair: 2, fees: 1.05,
    exp: { cereales: 0.9, charbon: 0.7, bois: 1, engrais: 0.6, gpl: 0.3 },
    imp: { manufactures: 0.6, machines: 0.4, vehicules: 0.4, colis: 0.3, camions: 0.3 },
    blurb: 'Céréales, charbon, bois et potasse vers l\'Asie.',
  },
  ras_laffan: {
    name: 'Ras Laffan', flag: 'QA', lat: 25.92, lon: 51.6, size: 4, draft: 15.5,
    terminals: ['liquide', 'gnl', 'gpl'], fuel: 0.82, repair: 2, fees: 0.9,
    exp: { gnl: 1, gpl: 0.8, raffines: 0.3 },
    imp: {},
    blurb: 'Capitale mondiale du gaz liquéfié. Gaz et liquides seulement, mais un chantier spécialisé dans les méthaniers.',
  },
  tubarao: {
    name: 'Tubarão', flag: 'BR', lat: -20.29, lon: -40.24, size: 4, draft: 20,
    terminals: ['vrac', 'divers'], fuel: 1.02, repair: 0, fees: 0.9,
    exp: { minerai: 1, acier: 0.4 },
    imp: { charbon: 0.6 },
    blurb: 'Le grand port minéralier du Brésil, taillé pour les Capesize. Aucun chantier, impôts brésiliens.',
  },
  richards_bay: {
    name: 'Richards Bay', flag: 'ZA', lat: -28.8, lon: 32.05, size: 3, draft: 19,
    terminals: ['vrac', 'liquide', 'divers'], fuel: 1.0, repair: 0, fees: 0.85,
    exp: { charbon: 1, minerai: 0.3 },
    imp: { raffines: 0.3, engrais: 0.2 },
    blurb: 'Terminal charbonnier géant de l\'Afrique australe. Profond, mais sans chantier.',
  },
  genes: {
    name: 'Gênes', flag: 'IT', lat: 44.4, lon: 8.92, size: 3, draft: 15,
    terminals: [...STD, 'chimique', 'vehicules', 'frigo', 'lourd'], fuel: 1.02, repair: 2, fees: 1.05,
    exp: { machines: 0.5, manufactures: 0.4, acier: 0.3, colis: 0.2, camions: 0.2 },
    imp: { brut: 0.6, cereales: 0.4, cafe_cacao: 0.3, fruits: 0.4, manufactures: 0.3, charbon: 0.2 },
    fragile: 'Côte d\'Azur et Ligurie',
    blurb: 'Porte maritime de l\'Italie du Nord : de l\'industrie à exporter, mais taxes et salaires élevés.',
  },
  algesiras: {
    name: 'Algésiras', flag: 'ES', lat: 36.13, lon: -5.43, size: 4, draft: 18,
    terminals: [...STD, 'chimique', 'frigo'], fuel: 0.88, repair: 1, fees: 0.95,
    exp: { raffines: 0.4, manufactures: 0.2, fruits: 0.2 },
    imp: { brut: 0.4, manufactures: 0.3, cereales: 0.2 },
    blurb: 'Au pied du rocher de Gibraltar : le grand plein de l\'Europe, au carrefour de l\'Atlantique et de la Méditerranée.',
  },
  mersin: {
    name: 'Mersin', flag: 'TR', lat: 36.78, lon: 34.65, size: 3, draft: 14,
    terminals: [...STD, 'chimique', 'vehicules', 'frigo'], fuel: 0.98, repair: 1, fees: 0.85,
    exp: { acier: 0.7, fruits: 0.5, manufactures: 0.3, vehicules: 0.2, camions: 0.2 },
    imp: { minerai: 0.5, charbon: 0.5, cereales: 0.4, brut: 0.3, raffines: 0.3 },
    blurb: 'La Turquie industrieuse : acier et agrumes à exporter, équipages bon marché, crédit cher.',
  },
  gdansk: {
    name: 'Gdańsk', flag: 'PL', lat: 54.4, lon: 18.67, size: 3, draft: 15,
    terminals: [...STD, 'chimique', 'gnl', 'lourd'], fuel: 0.98, repair: 2, fees: 0.9,
    exp: { charbon: 0.6, engrais: 0.3, manufactures: 0.2, acier: 0.2 },
    imp: { brut: 0.5, minerai: 0.3, manufactures: 0.3, gnl: 0.3, fruits: 0.2 },
    fragile: 'Mer Baltique',
    blurb: 'Porte de la Baltique et vieux chantier naval, au-delà des détroits danois.',
  },
  constanta: {
    name: 'Constanța', flag: 'RO', lat: 44.16, lon: 28.68, size: 4, draft: 19,
    terminals: [...STD, 'chimique', 'gpl', 'vehicules', 'lourd'], fuel: 0.97, repair: 2, fees: 0.85,
    exp: { cereales: 0.9, raffines: 0.4, engrais: 0.3, acier: 0.3, vehicules: 0.3, bois: 0.3 },
    imp: { minerai: 0.6, brut: 0.5, charbon: 0.4, manufactures: 0.4, machines: 0.3, camions: 0.3 },
    blurb: 'Le plus grand port de la mer Noire, au débouché du Danube : céréales, voitures roumaines et produits de la raffinerie voisine, au-delà des détroits turcs.',
  },
  bandar_abbas: {
    name: 'Bandar Abbas', flag: 'IR', lat: 27.1, lon: 56.07, size: 3, draft: 15,
    terminals: [...STD, 'chimique', 'gpl'], deep: { liquide: 22 }, fuel: 0.7, repair: 1, fees: 0.8,
    exp: { brut: 0.8, raffines: 0.5, chimie: 0.4, gpl: 0.4, engrais: 0.3, acier: 0.3 },
    imp: { cereales: 0.6, machines: 0.5, manufactures: 0.5, vehicules: 0.2 },
    blurb: 'Sur le détroit d\'Ormuz : le carburant le moins cher du Golfe, mais un pays sous sanctions, des banques frileuses et un crédit hors de prix.',
    blurbFree: 'Sur le détroit d\'Ormuz : le carburant le moins cher du Golfe, dans un pays aux sanctions levées pour l\'instant, avec des banques frileuses et un crédit hors de prix.',
  },
  djibouti: {
    name: 'Djibouti', flag: 'DJ', lat: 11.6, lon: 43.14, size: 2, draft: 15,
    terminals: [...STD, 'gpl'], fuel: 1.0, repair: 0, fees: 0.9,
    exp: { cafe_cacao: 0.4 },
    imp: { cereales: 0.6, raffines: 0.5, manufactures: 0.4, machines: 0.3, vehicules: 0.2, gpl: 0.2 },
    blurb: 'Porte de l\'Éthiopie à l\'entrée de la mer Rouge, face aux eaux du golfe d\'Aden.',
  },
  mombasa: {
    name: 'Mombasa', flag: 'KE', lat: -4.06, lon: 39.67, size: 2, draft: 13.5,
    terminals: [...STD, 'frigo', 'vehicules'], fuel: 1.05, repair: 1, fees: 0.95,
    exp: { cafe_cacao: 0.6, fruits: 0.4 },
    imp: { raffines: 0.7, cereales: 0.5, vehicules: 0.4, manufactures: 0.5, machines: 0.3, acier: 0.3, camions: 0.6 },
    blurb: 'Thé, café et fleurs du Kenya : la porte de toute l\'Afrique de l\'Est.',
  },
  luanda: {
    name: 'Luanda', flag: 'AO', lat: -8.8, lon: 13.23, size: 2, draft: 12.5,
    terminals: [...STD, 'gnl'], deep: { liquide: 22 }, fuel: 0.95, repair: 0, fees: 1.1,
    exp: { brut: 1, gnl: 0.3 },
    imp: { raffines: 0.6, cereales: 0.5, manufactures: 0.5, vehicules: 0.3, machines: 0.4 },
    blurb: 'Le pétrole angolais part de bouées au large ; le port lui-même est petit, encombré et cher.',
  },
  tema: {
    name: 'Tema', flag: 'GH', lat: 5.63, lon: 0.01, size: 2, draft: 14,
    terminals: [...STD, 'frigo'], fuel: 1.04, repair: 1, fees: 0.95,
    exp: { cafe_cacao: 0.8, bois: 0.4, fruits: 0.2, brut: 0.2 },
    imp: { raffines: 0.5, cereales: 0.5, manufactures: 0.5, vehicules: 0.3, machines: 0.3 },
    blurb: 'Cacao et bois du Ghana, au fond du golfe de Guinée.',
  },
  karachi: {
    name: 'Karachi', flag: 'PK', lat: 24.8, lon: 66.97, size: 3, draft: 13.5,
    terminals: [...STD, 'chimique', 'gnl'], fuel: 0.95, repair: 1, fees: 0.85,
    exp: { cereales: 0.5, manufactures: 0.4 },
    imp: { brut: 0.6, raffines: 0.6, charbon: 0.4, engrais: 0.3, machines: 0.4, gnl: 0.4, acier: 0.3 },
    blurb: 'Riz et textiles du Pakistan ; des équipages parmi les moins chers du monde.',
  },
  colombo: {
    name: 'Colombo', flag: 'LK', lat: 6.95, lon: 79.84, size: 3, draft: 18,
    terminals: [...STD, 'frigo'], fuel: 0.9, repair: 2, fees: 0.9,
    exp: { cafe_cacao: 0.5, manufactures: 0.3 },
    imp: { raffines: 0.5, cereales: 0.4, manufactures: 0.4, machines: 0.3 },
    blurb: 'Escale idéale sur la route de l\'Asie : carburant bon marché et chantier compétent.',
  },
  hong_kong: {
    name: 'Hong Kong', flag: 'HK', lat: 22.3, lon: 114.17, size: 5, draft: 17,
    terminals: [...STD, 'chimique', 'vehicules', 'frigo', 'lourd'], fuel: 0.92, repair: 3, fees: 1.0,
    exp: { manufactures: 0.9, machines: 0.5 },
    imp: { manufactures: 0.5, fruits: 0.6, raffines: 0.4, cereales: 0.3, machines: 0.3, camions: 0.2 },
    blurb: 'Un registre réputé et des impôts légers, à la porte de l\'usine du monde.',
  },
  port_klang: {
    name: 'Port Klang', flag: 'MY', lat: 3.0, lon: 101.39, size: 4, draft: 17,
    terminals: [...STD, 'chimique', 'gpl', 'frigo'], fuel: 0.92, repair: 2, fees: 0.9,
    exp: { raffines: 0.4, chimie: 0.3, manufactures: 0.5, bois: 0.4 },
    imp: { brut: 0.5, cereales: 0.4, machines: 0.4, charbon: 0.3 },
    blurb: 'Sur le détroit de Malacca, le couloir maritime le plus fréquenté du monde.',
  },
  jakarta: {
    name: 'Jakarta', flag: 'ID', lat: -6.1, lon: 106.88, size: 4, draft: 14,
    terminals: [...STD, 'chimique', 'gpl', 'gnl'], deep: { vrac: 18 }, fuel: 0.95, repair: 1, fees: 0.9,
    exp: { charbon: 1, bois: 0.5, cafe_cacao: 0.4, gnl: 0.4 },
    imp: { cereales: 0.5, raffines: 0.6, machines: 0.5, manufactures: 0.4, acier: 0.3 },
    blurb: 'Premier exportateur de charbon au monde ; l\'archipel est immense, et ses détroits pas toujours sûrs.',
  },
  manille: {
    name: 'Manille', flag: 'PH', lat: 14.58, lon: 120.95, size: 3, draft: 13,
    terminals: [...STD, 'frigo'], fuel: 1.0, repair: 2, fees: 0.9,
    exp: { fruits: 0.6, manufactures: 0.3 },
    imp: { cereales: 0.5, raffines: 0.6, charbon: 0.4, machines: 0.4, vehicules: 0.3 },
    blurb: 'Le pays des marins : des équipages réputés et bon marché, mais un crédit cher.',
  },
  ho_chi_minh: {
    name: 'Hô Chi Minh-Ville', flag: 'VN', lat: 10.55, lon: 107.03, size: 4, draft: 15,
    terminals: [...STD, 'frigo'], fuel: 0.96, repair: 2, fees: 0.85,
    exp: { manufactures: 0.8, cafe_cacao: 0.5, cereales: 0.4, fruits: 0.3 },
    imp: { machines: 0.5, acier: 0.4, brut: 0.3, raffines: 0.4, charbon: 0.3 },
    blurb: 'La nouvelle usine de l\'Asie : café, riz et biens manufacturés, et des aides aux navires neufs.',
  },
  auckland: {
    name: 'Auckland', flag: 'NZ', lat: -36.84, lon: 174.77, size: 2, draft: 12.5,
    terminals: [...STD, 'frigo', 'vehicules'], fuel: 1.1, repair: 1, fees: 1.1,
    exp: { fruits: 0.8, bois: 0.6 },
    imp: { vehicules: 0.6, manufactures: 0.6, raffines: 0.5, machines: 0.4, camions: 0.4 },
    fragile: 'Golfe d\'Hauraki',
    blurb: 'Viande, produits laitiers et bois : le bout du monde, loin de tout, salaires élevés.',
  },
  cartagena: {
    name: 'Carthagène', flag: 'CO', lat: 10.4, lon: -75.53, size: 3, draft: 14,
    terminals: [...STD, 'chimique', 'frigo'], deep: { vrac: 19 }, fuel: 0.97, repair: 2, fees: 0.95,
    exp: { charbon: 0.9, cafe_cacao: 0.6, fruits: 0.5, brut: 0.3 },
    imp: { cereales: 0.4, raffines: 0.4, machines: 0.4, manufactures: 0.4, vehicules: 0.3 },
    fragile: 'Récifs des Caraïbes',
    blurb: 'Charbon, café et bananes de Colombie, à deux pas du canal de Panama.',
  },
  veracruz: {
    name: 'Veracruz', flag: 'MX', lat: 19.2, lon: -96.13, size: 3, draft: 14,
    terminals: [...STD, 'chimique', 'vehicules', 'frigo'], fuel: 0.96, repair: 1, fees: 0.95,
    exp: { vehicules: 0.7, fruits: 0.3, acier: 0.3, brut: 0.3, camions: 0.3 },
    imp: { cereales: 0.6, raffines: 0.6, machines: 0.4, manufactures: 0.4, chimie: 0.3 },
    blurb: 'Voitures assemblées au Mexique et céréales importées, au fond du golfe du Mexique.',
  },
  valparaiso: {
    name: 'Valparaíso', flag: 'CL', lat: -33.03, lon: -71.63, size: 3, draft: 14,
    terminals: [...STD, 'frigo'], fuel: 1.05, repair: 1, fees: 1.0,
    exp: { minerai: 0.8, fruits: 0.8, bois: 0.4 },
    imp: { raffines: 0.5, machines: 0.5, manufactures: 0.5, vehicules: 0.4, cereales: 0.3 },
    blurb: 'Cuivre, fruits et vins du Chili, de l\'autre côté du continent américain.',
  },
  puerto_la_cruz: {
    name: 'Puerto La Cruz', flag: 'VE', lat: 10.22, lon: -64.63, size: 2, draft: 13,
    terminals: [...STD, 'chimique'], deep: { liquide: 20 }, fuel: 0.6, repair: 0, fees: 1.0,
    exp: { brut: 1, raffines: 0.3, engrais: 0.2 },
    imp: { cereales: 0.7, manufactures: 0.5, machines: 0.5, vehicules: 0.2 },
    blurb: 'Le brut le plus abondant d\'Amérique et un carburant presque donné, dans un pays sous sanctions.',
    blurbFree: 'Le brut le plus abondant d\'Amérique et un carburant presque donné, dans un pays aux sanctions levées pour l\'instant.',
  },
  novorossiysk: {
    name: 'Novorossiïsk', flag: 'RU', lat: 44.72, lon: 37.79, size: 4, draft: 15,
    terminals: [...STD, 'chimique', 'gpl'], deep: { liquide: 17 }, fuel: 0.75, repair: 1, fees: 0.9,
    exp: { brut: 1, cereales: 0.9, raffines: 0.6, acier: 0.4, engrais: 0.3 },
    imp: { manufactures: 0.5, machines: 0.4, vehicules: 0.3, fruits: 0.4 },
    blurb: 'Le grand port russe de la mer Noire, au-delà des détroits turcs : brut et blé à prix cassés, mais un pays sous sanctions.',
  },
  ust_luga: {
    name: 'Oust-Louga', flag: 'RU', lat: 59.68, lon: 28.4, size: 3, draft: 16,
    terminals: [...STD, 'chimique', 'gpl', 'gnl'], fuel: 0.8, repair: 0, fees: 0.9,
    exp: { raffines: 0.9, charbon: 0.8, engrais: 0.7, brut: 0.5, gpl: 0.4 },
    imp: { manufactures: 0.4, machines: 0.3, fruits: 0.3 },
    blurb: 'Au fond du golfe de Finlande : charbon, engrais et carburants russes sous sanctions. L\'hiver, les brise-glaces tiennent le chenal ouvert.',
  },
  vladivostok: {
    name: 'Vladivostok', flag: 'RU', lat: 43.1, lon: 131.9, size: 3, draft: 13,
    terminals: [...STD, 'frigo', 'vehicules'], deep: { liquide: 18 }, fuel: 0.8, repair: 2, fees: 0.9,
    exp: { charbon: 0.9, brut: 0.6, bois: 0.5, acier: 0.3, fruits: 0.3 },
    imp: { vehicules: 0.7, manufactures: 0.6, machines: 0.5, fruits: 0.2, camions: 0.5 },
    blurb: 'Le port russe du Pacifique : charbon, bois, pétrole de Sibérie et poisson, contre les voitures et les biens d\'Asie. Sous sanctions.',
  },
  chittagong: {
    name: 'Chittagong', flag: 'BD', lat: 22.3, lon: 91.8, size: 3, draft: 9.5,
    terminals: [...STD, 'frigo'], deep: { liquide: 12 }, fuel: 1.05, repair: 1, fees: 1.0,
    exp: { manufactures: 1 },
    imp: { raffines: 0.6, cereales: 0.6, engrais: 0.5, machines: 0.5, charbon: 0.4, acier: 0.4, manufactures: 0.2 },
    blurb: 'Le port du textile : des vêtements en conteneurs pour le monde entier, et un pays qui importe presque tout. Peu profond : petits navires seulement.',
  },
  arzew: {
    name: 'Arzew', flag: 'DZ', lat: 35.85, lon: -0.3, size: 3, draft: 14,
    terminals: ['vrac', 'liquide', 'chimique', 'gpl', 'gnl'], deep: { liquide: 18 }, fuel: 0.8, repair: 0, fees: 0.9,
    exp: { gnl: 1, brut: 0.6, gpl: 0.6, raffines: 0.4, engrais: 0.3 },
    imp: { cereales: 0.6 },
    blurb: 'Le gaz algérien : méthaniers et pétroliers à deux jours de l\'Europe. Un port d\'hydrocarbures, et peu d\'autre chose.',
  },
  jorf_lasfar: {
    name: 'Jorf Lasfar', flag: 'MA', lat: 33.12, lon: -8.63, size: 3, draft: 15,
    terminals: ['vrac', 'liquide', 'chimique', 'divers'], fuel: 1.0, repair: 0, fees: 0.9,
    exp: { engrais: 1, chimie: 0.7 },
    imp: { charbon: 0.6, chimie: 0.4, cereales: 0.3 },
    blurb: 'Le géant mondial des phosphates : engrais et acide phosphorique pour tous les continents. Importe le charbon et le soufre de ses usines.',
  },
  haifa: {
    name: 'Haïfa', flag: 'IL', lat: 32.82, lon: 35.0, size: 3, draft: 15.5,
    terminals: [...STD, 'chimique', 'vehicules', 'frigo', 'lourd'], fuel: 1.05, repair: 2, fees: 1.1,
    exp: { chimie: 0.7, engrais: 0.5, machines: 0.4, fruits: 0.3 },
    imp: { vehicules: 0.6, manufactures: 0.6, cereales: 0.5, machines: 0.4, brut: 0.4, charbon: 0.3, camions: 0.4 },
    blurb: 'Grand port de Méditerranée orientale : potasse et chimie de la mer Morte, technologies et agrumes, contre voitures, céréales et biens de consommation.',
  },
  es_sider: {
    name: 'Es Sider', flag: 'LY', lat: 30.63, lon: 18.35, size: 2, draft: 14,
    terminals: ['liquide'], deep: { liquide: 20 }, fuel: 0.65, repair: 0, fees: 0.8,
    exp: { brut: 1 },
    imp: {},
    blurb: 'Terminal pétrolier du golfe de Syrte : un brut léger recherché, à deux pas de l\'Europe, dans un pays instable au crédit hors de prix.',
  },
  nampo: {
    name: 'Nampo', flag: 'KP', lat: 38.73, lon: 125.4, size: 1, draft: 10,
    terminals: ['vrac', 'liquide', 'divers'], fuel: 1.2, repair: 0, fees: 0.7,
    exp: { charbon: 0.8, minerai: 0.4 },
    imp: { raffines: 1, cereales: 0.8, machines: 0.5, manufactures: 0.4 },
    blurb: 'Le port de Pyongyang, sous embargo des Nations unies : il paie très cher le carburant et les vivres et brade son charbon. Les douanes du monde entier surveillent ceux qui y vont.',
  },
  valdez: {
    name: 'Valdez', flag: 'US', lat: 61.12, lon: -146.35, size: 2, draft: 20,
    terminals: ['liquide'], fuel: 1.15, repair: 0, fees: 1.1,
    exp: { brut: 1 },
    imp: {},
    fragile: 'Détroit du Prince-William',
    blurb: 'Le terminal de l\'oléoduc d\'Alaska, au fond d\'un fjord : du brut pour la côte ouest et l\'Asie. Une côte sauvage, où une marée noire coûte une fortune.',
  },
  churchill: {
    name: 'Churchill', flag: 'CA', lat: 58.78, lon: -94.2, size: 2, draft: 12,
    terminals: ['vrac', 'divers', 'liquide'], fuel: 1.3, repair: 0, fees: 1.0,
    exp: { cereales: 1 },
    imp: { raffines: 0.5, manufactures: 0.3 },
    ice: { open: 196, close: 309, spread: 10 },
    fragile: 'Baie d\'Hudson',
    blurb: 'Sur la baie d\'Hudson : le blé des Prairies au plus court vers l\'Europe. Mais le port n\'ouvre que l\'été, entre la débâcle et le retour des glaces.',
  },
  nome: {
    name: 'Nome', flag: 'US', lat: 64.5, lon: -165.42, size: 1, draft: 9,
    terminals: ['divers', 'liquide', 'conteneurs'], fuel: 1.4, repair: 0, fees: 1.0,
    exp: {},
    imp: { raffines: 1, manufactures: 0.7, machines: 0.5, cereales: 0.2 },
    ice: { open: 166, close: 319, spread: 10 },
    blurb: 'Au bord de la mer de Béring : tout ce qui fait vivre l\'Alaska de l\'Ouest arrive par la mer pendant l\'été, et repart à vide. Port pris par les glaces l\'hiver.',
  },  murmansk: {
    name: 'Mourmansk', flag: 'RU', lat: 68.97, lon: 33.08, size: 3, draft: 15.5,
    terminals: [...STD, 'gnl'], fuel: 0.85, repair: 2, fees: 0.9,
    exp: { charbon: 0.9, minerai: 0.6, engrais: 0.4, brut: 0.4 },
    imp: { fruits: 0.3, manufactures: 0.3, raffines: 0.3, machines: 0.2 },
    blurb: 'Au-delà du cercle polaire, mais libre de glace toute l\'année grâce au Gulf Stream : charbon, minerai et engrais russes sous sanctions, et porte d\'entrée du passage du Nord-Est.',
  },
  sabetta: {
    name: 'Sabetta', flag: 'RU', lat: 71.27, lon: 72.07, size: 2, draft: 13,
    terminals: ['gnl', 'liquide', 'divers'], fuel: 1.1, repair: 0, fees: 1.1,
    exp: { gnl: 1, brut: 0.3 },
    imp: { machines: 0.5, raffines: 0.4 },
    ice: { open: 182, close: 320, spread: 10 },
    fragile: 'Mer de Kara',
    blurb: 'Le gaz de la péninsule de Yamal, au bout du monde : des méthaniers pleins, l\'été seulement, depuis un pays sous sanctions. Un navire de classe glace y gagne des semaines.',
  },
  prudhoe_bay: {
    name: 'Prudhoe Bay', flag: 'US', lat: 70.33, lon: -148.4, size: 1, draft: 9,
    terminals: ['lourd', 'divers', 'liquide'], fuel: 1.5, repair: 0, fees: 1.2,
    exp: {},
    imp: { colis: 1, machines: 0.6, raffines: 0.4 },
    ice: { open: 205, close: 280, spread: 8 },
    fragile: 'Mer de Beaufort',
    blurb: 'Les champs pétroliers du versant nord de l\'Alaska : modules et machines y arrivent pendant le court été arctique. Le brut, lui, repart par l\'oléoduc jusqu\'à Valdez.',
  },
};

export const PORT_IDS = Object.keys(PORTS);

// Trois mouillages hors de toutes les listes : aucun marché, aucun contrat, aucun choix de l'ordinateur ne les voit. Un seul au plus
// sert dans une partie, au nom d'une compagnie (sim/far.js) ; sim/works.js lui donne alors son nom et l'ajoute à MAP_IDS, les
// ports que la carte et le choix d'une destination montrent. Loin de tout : Pacifique, Atlantique Sud, océan Indien.
export const FAR_IDS = ['large_1', 'large_2', 'large_3'];
Object.defineProperty(FLAGS, 'XX', { enumerable: false, value: { name: 'Haute mer', tax: 0, crew: 1, subsidy: 0, rating: 60, rate: 0.05 } });
[[-150, 34], [-16, -14], [65, -10]].forEach(([lon, lat], i) => Object.defineProperty(PORTS, FAR_IDS[i], { enumerable: false, value: {
  name: 'Haute mer', flag: 'XX', lat, lon, size: 1, draft: 30, terminals: [], fuel: 1, repair: 3, fees: 0, exp: {}, imp: {}, blurb: '', far: true,
} }));
export const MAP_IDS = [...PORT_IDS];

// Choix du port d'attache (ui/screens.js) : continents, puis régions, puis ports, repliés tant qu'on ne clique pas.
// Un continent d'une seule région liste ses ports directement. Chaque port y figure une fois.
export const PORT_REGIONS = [
  ['Europe', [
    ['Europe du Nord et Baltique', ['rotterdam', 'hambourg', 'le_havre', 'gdansk', 'ust_luga']],
    ['Méditerranée européenne', ['marseille', 'genes', 'algesiras', 'piree']],
    ['Mer Noire', ['constanta', 'novorossiysk']],
  ]],
  ['Afrique', [
    ['Afrique du Nord', ['alexandrie', 'es_sider', 'arzew', 'jorf_lasfar']],
    ['Afrique de l\'Ouest et centrale', ['lagos', 'abidjan', 'tema', 'luanda']],
    ['Afrique de l\'Est et australe', ['djibouti', 'mombasa', 'durban', 'richards_bay']],
  ]],
  ['Asie', [
    ['Moyen-Orient', ['mersin', 'haifa', 'djeddah', 'ras_tanura', 'ras_laffan', 'dubai', 'bandar_abbas']],
    ['Asie du Sud', ['karachi', 'mumbai', 'colombo', 'chittagong']],
    ['Asie du Sud-Est', ['singapour', 'port_klang', 'jakarta', 'ho_chi_minh', 'manille']],
    ['Asie de l\'Est', ['hong_kong', 'shanghai', 'busan', 'yokohama', 'vladivostok', 'nampo']],
  ]],
  ['Amériques', [
    ['Amérique du Nord', ['new_york', 'houston', 'los_angeles', 'vancouver']],
    ['Amérique centrale et Caraïbes', ['veracruz', 'colon', 'cartagena', 'puerto_la_cruz']],
    ['Amérique du Sud', ['santos', 'tubarao', 'buenos_aires', 'valparaiso']],
  ]],
  ['Océanie', [['Océanie', ['port_hedland', 'sydney', 'auckland']]]],
  ['Grand Nord', [
    ['Arctique russe', ['murmansk', 'sabetta']],
    ['Alaska et Canada', ['valdez', 'prudhoe_bay', 'nome', 'churchill']],
  ]],
];
// Bons premiers ports, ouverts en tête de la liste (grand port, pavillon solide).
export const STARTER_PORTS = ['rotterdam', 'singapour', 'le_havre', 'piree', 'hambourg'];

// « 16 m · pétroliers 22 m » : tirant d'eau des quais et des terminaux profonds.
const DEEP_LABEL = { liquide: 'pétroliers', vrac: 'vraquiers' };
export function draftParts(P) {
  const fmt = (x) => String(x).replace('.', ',');
  const out = [`${fmt(P.draft)} m`];
  Object.entries(P.deep || {}).forEach(([h, d], i) => out.push(i ? ', ' : ' · ', DEEP_LABEL[h] || h, ` ${fmt(d)} m`));
  return out;
}
