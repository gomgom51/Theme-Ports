// Course technologique (choix du propriétaire) : chaque janvier, les chantiers présentent un progrès, de 2028 à 2033
// (choix du propriétaire 2026-12-11, retour au rythme d'un par an après deux par an en v0.037 ; les marchandises
// d'avenir arrivent à part, une tous les neuf mois : data/goods.js).
// Un navire commandé emporte pour toujours les progrès de l'année de sa commande (ship.gen) ;
// les navires d'occasion et ceux d'avant la course ont gen 0 (aucun progrès).
export const TECH_START = 2027; // les navires d'aujourd'hui

// burn : consommation × ; knots : nœuds de plus pour la même consommation ; price : prix du navire neuf +x
// (cumulé d'une étape à l'autre) ; autoFuel : fait le plein seul à chaque escale ; sealed : transpondeur scellé
// (ni colis discrets ni affaires noires) ; selfRepair : se répare seul (SELF_REPAIR) ; electric : modèles
// électriques au chantier (sim/tech.js).
export const TECH_STEPS = [
  { year: 2028, id: 'coques', name: 'Coques profilées', icon: '🌊', burn: 0.9 },
  { year: 2029, id: 'moteurs', name: 'Moteurs rapides', icon: '⚙', knots: 1, price: 0.05 },
  { year: 2030, id: 'avitaillement', name: 'Ravitaillement automatique', icon: '⛽', autoFuel: true, sealed: true },
  { year: 2031, id: 'voiles', name: 'Voiles rigides', icon: '⛵', burn: 0.85, price: 0.05 },
  { year: 2032, id: 'electrique', name: 'Propulsion électrique', icon: '⚡', electric: true },
  { year: 2033, id: 'nanomachines', name: 'Nanomachines', icon: '🔧', selfRepair: true, price: 0.08 },
];
// Ensuite, un petit progrès chaque année (annoncé un an à l'avance comme les autres).
export const TECH_YEARLY = { from: 2034, name: 'Progrès de l\'année', icon: '⚙', burn: 0.97 };

// Nanomachines : la coque se répare d'elle-même, sans arrêt au chantier, jusqu'à `max` (navires de 2033 et après), ou
// `fitted` une fois posées au chantier sur un navire plus ancien (data/equipment.js nanos, choix du propriétaire 2026-12-13).
export const SELF_REPAIR = { max: 95, fitted: 80 }; // plafond d'état ; une avarie mineure réparée tous les DEFECT.nanoDays jours (data/defects.js)
// Garantie du chantier : réparations gratuites la première année.
export const WARRANTY_DAYS = 365;

// Navires électriques (option « electrique » dès ELECTRIC.from) : la batterie remplace le fuel. Elle se mesure en jours
// de mer à la vitesse de service, selon la génération (range + rangeStep par an, plafonnée à rangeMax et aux soutes
// du modèle) ; bornes de recharge dans les ports de taille minPortSize ou plus, ailleurs un groupe électrogène loué
// (prix × generator) ; prix de l'énergie = priceShare du fuel de référence, ne suivant que `calm` de ses variations ;
// vertu par mois de mer (moins près du sommet).
// Les gros navires (plus de bigDwt t) n'ont leur version électrique qu'à partir de bigFrom.
export const ELECTRIC = { from: 2032, bigFrom: 2035, bigDwt: 60000, range: 6, rangeStep: 3, rangeMax: 30, minPortSize: 3, generator: 3, priceShare: 0.55, calm: 0.3, virtue: 0.5 };

// Contrats d'avenir (marchandises `future` de data/goods.js) : fret × pay, contrats ouverts par port exportateur.
export const FUTURE_CONTRACTS = { pay: 1.4, perPort: 1 };

// Bonus de confiance des chargeurs (plafonds fixés par le propriétaire, à ne pas relever) : ajoutés à la cible de
// confiance (sim/core.js). fleet : flotte récente, au prorata du port en lourd (moins de newYears ans : plein,
// moins de recentYears : recentShare, électrique : × electric, part plafonnée à 1). future : par contrat d'avenir
// livré à l'heure dans les futureDays derniers jours, jusqu'à futureMax.
// latest / latestMax : « dernier cri » (choix du propriétaire 2026-12-11), par navire en service du progrès de l'année,
// en plus des maximums de la flotte récente (fleet) et des contrats d'avenir (futureMax), qui ne montent pas.
export const TECH_TRUST = { fleet: 10, newYears: 3, recentYears: 8, recentShare: 0.5, electric: 2, future: 2, futureMax: 8, futureDays: 365, latest: 1, latestMax: 3 };

// Options de construction (Neuf) : prix en part du prix du navire, jours de chantier en plus.
// glace : la coque renforcée de l'équipement « glace », posée au chantier à moitié prix.
// electrique : à partir de ELECTRIC.from (voir ci-dessus).
export const BUILD_OPTIONS = {
  eco: { icon: '⛽', price: 0.06, days: 10, burn: 0.85 },
  moteur: { icon: '⚙', price: 0.05, days: 10, knots: 1 },
  cales: { icon: '📦', price: 0.05, days: 15, dwt: 1.08 },
  tirant: { icon: '⚓', price: 0.04, days: 15, draft: -0.8 },
  glace: { icon: '🧊', days: 10, equip: 'glace', share: 0.5 },
  electrique: { icon: '⚡', price: 0.25, days: 20 },
};
