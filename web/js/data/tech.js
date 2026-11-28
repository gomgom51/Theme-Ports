// Course technologique (choix du propriétaire) : chaque janvier, les chantiers présentent un progrès.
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
  { year: 2030, id: 'avitaillement', name: 'Avitaillement automatique', icon: '⛽', autoFuel: true, sealed: true },
  { year: 2031, id: 'voiles', name: 'Voiles rigides', icon: '🌿', burn: 0.85, price: 0.05 },
  { year: 2032, id: 'electrique', name: 'Propulsion électrique', icon: '✨', electric: true },
  { year: 2033, id: 'nanomachines', name: 'Nanomachines', icon: '🔧', selfRepair: true, price: 0.08 },
];
// Ensuite, un petit progrès chaque année (annoncé un an à l'avance comme les autres).
export const TECH_YEARLY = { from: 2034, name: 'Progrès de l\'année', icon: '⚙', burn: 0.97 };

// Nanomachines : la coque se répare d'elle-même, sans arrêt au chantier, jusqu'à `max`.
export const SELF_REPAIR = { perDay: 0.25, max: 95 };
// Garantie du chantier : réparations gratuites la première année.
export const WARRANTY_DAYS = 365;

// Options de construction (Neuf) : prix en part du prix du navire, jours de chantier en plus.
// glace : la coque renforcée de l'équipement « glace », posée au chantier à moitié prix.
export const BUILD_OPTIONS = {
  eco: { icon: '⛽', price: 0.06, days: 10, burn: 0.85 },
  moteur: { icon: '⚙', price: 0.05, days: 10, knots: 1 },
  cales: { icon: '📦', price: 0.05, days: 15, dwt: 1.08 },
  tirant: { icon: '⚓', price: 0.04, days: 15, draft: -0.8 },
  glace: { icon: '🧊', days: 10, equip: 'glace', share: 0.5 },
};
