// Marchandises. Prix de base en dollars par tonne (ordre de grandeur réel).
//  holds   : types de cales capables de les transporter
//  spread  : écart de prix typique entre un port exportateur et un port importateur
//  vol     : volatilité quotidienne du cours mondial
//  depth   : profondeur de marché de référence (tonnes) : acheter ou vendre
//            cette quantité dans un grand port déplace le prix d'environ 10 %
//  lot     : taille typique d'une cargaison (t) : le pétrole brut voyage en
//            superpétroliers, les machines en petits lots
//  hazard  : marchandise dangereuse (pavillon B hissé)
//  pollution : gravité d'un déversement en mer (1 = pétrole brut)
//  perishable : se gâte si le voyage traîne
//  future  : marchandise d'avenir (course technologique, data/tech.js) : contrats seulement, au départ de quelques
//            ports (FUTURE_ROUTES), réservés aux navires de cette génération ou plus récents ; absente des marchés
export const GOODS = {
  cereales:    { name: 'Céréales',           icon: '🌾', price: 260,  holds: ['vrac'],                 spread: 0.22, vol: 0.010, depth: 400000, lot: 35000 },
  minerai:     { name: 'Minerai de fer',     icon: '⛰️', price: 110,  holds: ['vrac'],                 spread: 0.28, vol: 0.012, depth: 900000, lot: 150000 },
  charbon:     { name: 'Charbon',            icon: '⚫', price: 140,  holds: ['vrac'],                 spread: 0.24, vol: 0.012, depth: 700000, lot: 70000 },
  engrais:     { name: 'Engrais',            icon: '🧪', price: 380,  holds: ['vrac'],                 spread: 0.18, vol: 0.010, depth: 250000, lot: 18000, pollution: 0.25 },
  brut:        { name: 'Pétrole brut',       icon: '🛢️', price: 560,  holds: ['liquide'],              spread: 0.085, vol: 0.016, depth: 600000, lot: 200000, pollution: 1 },
  raffines:    { name: 'Produits raffinés',  icon: '⛽', price: 760,  holds: ['liquide'],              spread: 0.12, vol: 0.015, depth: 350000, lot: 40000, pollution: 0.7 },
  manufactures:{ name: 'Biens manufacturés', icon: '📦', price: 2600, holds: ['conteneurs', 'divers'], spread: 0.075, vol: 0.004, depth: 300000, lot: 20000 },
  machines:    { name: 'Machines',           icon: '⚙️', price: 5200, holds: ['conteneurs', 'divers', 'vehicules'], spread: 0.065, vol: 0.004, depth: 120000, lot: 5000 },
  acier:       { name: 'Acier',              icon: '🔩', price: 720,  holds: ['divers', 'vrac'],       spread: 0.14, vol: 0.009, depth: 300000, lot: 12000 },
  cafe_cacao:  { name: 'Café et cacao',      icon: '☕', price: 3600, holds: ['conteneurs', 'divers'], spread: 0.09, vol: 0.016, depth: 80000, lot: 5000 },
  bois:        { name: 'Bois',               icon: '🪵', price: 260,  holds: ['divers', 'vrac'],       spread: 0.20, vol: 0.008, depth: 200000, lot: 9000 },
  chimie:      { name: 'Produits chimiques', icon: '⚗️', price: 1100, holds: ['chimique'],             spread: 0.12, vol: 0.012, depth: 200000, lot: 10000, hazard: true, pollution: 1.3 },
  gpl:         { name: 'GPL (butane, propane)', icon: '🔥', price: 520, holds: ['gpl'],              spread: 0.16, vol: 0.020, depth: 250000, lot: 30000, hazard: true, pollution: 0.15 },
  gnl:         { name: 'Gaz naturel liquéfié', icon: '💧', price: 480, holds: ['gnl'],               spread: 0.30, vol: 0.025, depth: 500000, lot: 75000, hazard: true, pollution: 0.1 },
  vehicules:   { name: 'Véhicules',          icon: '🚗', price: 9000, holds: ['vehicules'],            spread: 0.06, vol: 0.003, depth: 80000, lot: 15000 },
  // Camions, bus, tracteurs et engins de chantier : roulés à bord du transporteur de véhicules (le seul à les prendre).
  camions:     { name: 'Camions et engins',  icon: '🚚', price: 6000, holds: ['vehicules'],            spread: 0.065, vol: 0.003, depth: 50000, lot: 8000 },
  fruits:      { name: 'Fruits et viandes',  icon: '🍌', price: 1600, holds: ['frigo'],                spread: 0.22, vol: 0.015, depth: 60000, lot: 6000, perishable: true },
  colis:       { name: 'Colis lourds',       icon: '🏭', price: 9000, holds: ['lourd'],                spread: 0.07, vol: 0.004, depth: 30000, lot: 7000 },
  // Marchandises d'avenir (dessins dans tools/icons/more.mjs) : `future` = le mois de leur arrivée, une tous les neuf mois
  // de janvier 2028 à avril 2033 (choix du propriétaire 2026-12-11, « mieux réparties ») ; sim/tech.js goodOpen.
  sable_silice: { name: 'Sable de silice pur', icon: '🏜', price: 420, holds: ['vrac'],                spread: 0.15, vol: 0.006, depth: 100000, lot: 30000, future: '2028-01' },
  data_center:  { name: 'Data center modulaire', icon: '🖥', price: 14000, holds: ['conteneurs'], spread: 0.06, vol: 0.004, depth: 20000, lot: 4000, future: '2028-10' },
  verre_metal:  { name: 'Verre métallique',  icon: '🪟', price: 8500, holds: ['divers'],                spread: 0.07, vol: 0.005, depth: 20000, lot: 3000, future: '2029-07' },
  pales:        { name: 'Pales d\'éoliennes', icon: '🌬', price: 7000, holds: ['lourd', 'vehicules'],    spread: 0.07, vol: 0.004, depth: 20000, lot: 5000, future: '2030-04' },
  hydrogene:    { name: 'Hydrogène liquide', icon: '🫧', price: 3200, holds: ['gnl'],                   spread: 0.15, vol: 0.010, depth: 100000, lot: 25000, hazard: true, future: '2031-01' },
  methanol:     { name: 'Méthanol vert',     icon: '🌱', price: 950,  holds: ['chimique', 'liquide'],   spread: 0.12, vol: 0.010, depth: 100000, lot: 20000, pollution: 0.1, future: '2031-10' },
  vaccins:      { name: 'Vaccins à ARN',     icon: '💉', price: 40000, holds: ['frigo'],                spread: 0.05, vol: 0.004, depth: 10000, lot: 1500, perishable: true, future: '2032-07' },
  batteries:    { name: 'Batteries de réseau', icon: '🔋', price: 15000, holds: ['conteneurs', 'vehicules'], spread: 0.06, vol: 0.006, depth: 30000, lot: 5000, hazard: true, future: '2033-04' },
};
// Ports d'export et d'import des marchandises d'avenir (poids comme PORTS.exp / imp) : pas de pays sous embargo.
export const FUTURE_ROUTES = {
  sable_silice: { exp: { houston: 2, port_hedland: 1, sydney: 1 }, imp: { shanghai: 2, busan: 1, yokohama: 1, singapour: 1, hong_kong: 1 } },
  data_center: { exp: { shanghai: 2, busan: 1, yokohama: 1, hong_kong: 1 }, imp: { rotterdam: 1, new_york: 1, los_angeles: 1, singapour: 1, dubai: 1, mumbai: 1 } },
  verre_metal: { exp: { yokohama: 2, hambourg: 1, busan: 1 }, imp: { los_angeles: 1, shanghai: 1, le_havre: 1, genes: 1, santos: 1 } },
  pales: { exp: { hambourg: 2, rotterdam: 1, shanghai: 1, gdansk: 1 }, imp: { new_york: 1, vancouver: 1, santos: 1, sydney: 1, mumbai: 1, durban: 1 } },
  hydrogene: { exp: { ras_laffan: 1, houston: 1, arzew: 1, dubai: 1 }, imp: { yokohama: 2, busan: 1, rotterdam: 1, gdansk: 1 } },
  methanol: { exp: { valparaiso: 1, houston: 1, jorf_lasfar: 1, djeddah: 1 }, imp: { rotterdam: 1, singapour: 2, shanghai: 1, piree: 1 } },
  vaccins: { exp: { hambourg: 1, new_york: 1, le_havre: 1, mumbai: 1 }, imp: { lagos: 1, durban: 1, mombasa: 1, tema: 1, chittagong: 1, manille: 1, cartagena: 1 } },
  batteries: { exp: { shanghai: 2, busan: 1, yokohama: 1 }, imp: { los_angeles: 1, rotterdam: 1, hambourg: 1, sydney: 1, santos: 1 } },
};

// Chargement d'appoint du transporteur de véhicules : ces marchandises roulent aussi sur ses rampes (machines) ou
// sur ses ponts (pales d'éoliennes, sur des remorques), mais leur fret se calcule sur les cargos, les porte-conteneurs
// et les navires à colis lourds (jamais navire de référence, sim/economy.js).
export const ROLL_ON_GOODS = ['machines', 'pales'];

// Vertu : les énergies fossiles et les marchandises polluantes (☣) n'en rapportent jamais ; les
// marchandises utiles en rapportent un peu sur tout contrat livré à l'heure.
export const FOSSIL_GOODS = ['brut', 'raffines', 'charbon', 'gpl', 'gnl'];
export const USEFUL_GOODS = ['cereales', 'cafe_cacao', 'fruits', 'bois', 'vaccins']; // les marchandises utiles : un peu de vertu à chaque livraison
// Le pétrole (brut et produits raffinés) : chaque départ chargé coûte un peu de vertu (sim/core.js, oilVirtueLoss).
export const OIL_GOODS = ['brut', 'raffines'];
export const dirtyGood = (g) => (GOODS[g]?.pollution || 0) >= 0.2; // ☣ : ce qui casse « Mers propres »
export const isCleanGood = (g) => !FOSSIL_GOODS.includes(g) && (GOODS[g]?.pollution || 0) < 0.2;

// Le nom de chaque sorte de cale (HOLD_TYPES, sim/economy.js).
export const HOLDS = {
  vrac: 'Vrac sec',
  liquide: 'Vrac liquide',
  divers: 'Marchandises diverses',
  conteneurs: 'Conteneurs',
  chimique: 'Citernes chimiques',
  gpl: 'Gaz de pétrole liquéfié',
  gnl: 'Gaz naturel liquéfié',
  vehicules: 'Véhicules',
  frigo: 'Cales réfrigérées',
  lourd: 'Colis lourds',
};

// Une cargaison que le navire ne peut pas prendre : le navire qu'il faudrait, en une phrase (sim/actions.js contractBlock).
export const HOLD_NEEDS = {
  vrac: 'Il faut un vraquier.', liquide: 'Il faut un pétrolier.', divers: 'Il faut un cargo.', conteneurs: 'Il faut un porte-conteneurs.',
  chimique: 'Il faut un chimiquier.', gpl: 'Il faut un gazier.', gnl: 'Il faut un méthanier.', vehicules: 'Il faut un transporteur de voitures.',
  frigo: 'Il faut un navire frigorifique.', lourd: 'Il faut un navire colis lourds.',
};

// La cargaison confidentielle du Conseil maritime (sim/trident/mandate.js) : ni son nom ni son poids ne sont connus de personne, pas
// même du code. Elle voyage en colis, sur n'importe quel navire (sim/economy.js holdFor). Hors des listes (non énumérable) : aucun marché,
// aucun port ni aucun record ne la voit ; GOODS.scelle répond pourtant partout où l'on demande le nom d'une cargaison.
Object.defineProperty(GOODS, 'scelle', { enumerable: false, value: { name: 'Cargaison confidentielle', icon: '🔒', price: 0, holds: ['divers'], spread: 0, vol: 0, depth: 1, lot: 0, sealed: true } });
export const isSealed = (g) => !!GOODS[g]?.sealed;

export const GOOD_IDS = Object.keys(GOODS);
export const goodName = (g) => GOODS[g].name.toLowerCase(); // au milieu d'une phrase
// Marchandises des marchés (sans celles d'avenir, qui ne voyagent que sous contrat).
export const MARKET_GOODS = GOOD_IDS.filter((g) => !GOODS[g].future);
export const FUTURE_GOODS = GOOD_IDS.filter((g) => GOODS[g].future);
