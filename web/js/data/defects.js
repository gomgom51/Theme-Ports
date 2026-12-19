// Carnet d'avaries (choix du propriétaire, 2026-12-19 : « Build as proposed », doc « Carnet d'avaries ») : chaque navire
// tient la liste de ses avaries, en trois parties (coque, machines, pont et sécurité). L'usure et les petits incidents
// en ajoutent ; une avarie mineure laissée trop longtemps devient grave. L'état du navire (ship.condition) se calcule
// sur le carnet : 100 − DEFECT.pts par avarie. Chaque avarie a son effet en mer et, souvent, son incident à elle.
// Règles de la simulation : sim/defects.js ; écran : ui/logbook.js.

// Les trois parties. share : part de l'usure en mer (le pont s'use aussi aux escales, en chargeant et déchargeant).
export const PARTS = {
  coque: { name: 'Coque', img: 'img/parties/coque.svg', share: 0.4 },
  machines: { name: 'Machines', img: 'img/parties/machines.svg', share: 0.35 },
  pont: { name: 'Pont et sécurité', img: 'img/parties/pont.svg', share: 0.25 },
};
export const PART_IDS = Object.keys(PARTS);

// pts : points d'état perdus par une avarie [mineure, grave] ; worsenDays : une mineure devient grave après ce délai ;
// warnDays : l'alerte arrive autant de jours avant ; wearStep : points d'usure d'une partie qui font une nouvelle avarie.
// handHour : usure du pont par heure de chargement ou de déchargement, en part de l'usure d'une heure de mer.
// patch : un chantier moyen rapièce une avarie grave de coque (elle redevient mineure) pour cette part du prix.
// team : une équipe envoyée sur place (port sans chantier) répare les avaries 🏛, au prix d'un chantier × team.
// atelierDays, nanoDays : l'atelier de bord répare une mineure des machines tous les N jours en mer, les nanomachines
// une mineure tous les N jours (jusqu'à leur plafond, data/tech.js SELF_REPAIR) ; crewDays : les spécialistes de
// l'entretien au niveau 3 réparent eux-mêmes une mineure du pont tous les N jours, en mer ou au port (choix du
// propriétaire, 2026-12-19).
// depart, moor : chance d'un démarrage raté au départ, d'une amarre qui casse à l'arrivée [mineure, grave].
export const DEFECT = {
  pts: [3, 6], worsenDays: 180, warnDays: 30, wearStep: 3, handHour: 1, patch: 0.5, team: 2,
  atelierDays: 7, nanoDays: 30, crewDays: 14, specialty: 0.8, depth: [1.15, 1.45], dryDockDays: 2,
  departDelay: [6, 12], moorDelay: 6, moorBill: 15000,
};

// Ce que chaque taille de chantier répare : [mineures, graves] par partie ('patch' : rapiécée, elle redevient mineure).
// Niveau 0 : pas de chantier (seule l'équipe envoyée sur place, pour les avaries 🏛 d'une immobilisation).
export const YARD_PARTS = {
  1: { pont: [true, true], machines: [true, false], coque: [false, false] },
  2: { pont: [true, true], machines: [true, true], coque: [true, 'patch'] },
  3: { pont: [true, true], machines: [true, true], coque: [true, true] },
};

// Qui a quelles cales (data/ships.js holds) : certaines avaries ne touchent que certains navires.
const has = (...holds) => (T) => T.holds.some((x) => holds.includes(x));
const DRY = has('divers', 'vrac', 'lourd');
const TANK = has('liquide', 'chimique', 'gpl', 'gnl');

// Les avaries. name : le nom mineur ; worse : le nom une fois grave (absent : ne s'aggrave pas) ; born : née grave
// (seulement après un incident) ; patched : son nom une fois rapiécée par un chantier moyen (elle redevient mineure,
// fx[0]) ; legal : 🏛, les inspecteurs immobilisent le navire pour elle ; w : poids du tirage à
// l'usure (0 : seulement après un incident) ; who : navires concernés (data/ships.js) ; minRest : n'apparaît qu'avec au
// moins autant d'autres avaries dans sa partie.
// fx : effets [mineure, grave]. fuel : consommation + part ; knots : nœuds perdus ; odds : × la fréquence d'un incident
// (machine, incendie, abordage, echouement, voie_eau, gros_temps, froid, gite, blackout ; wet : cargaison sèche mouillée
// par gros temps ; boxes : conteneurs perdus par gros temps ; iceLeak : voie d'eau dans les glaces) ; load, unload :
// temps de chargement, de déchargement + part ; virtue : vertu par escale dans un port soucieux de son image ;
// depart, moor : incidents au port (DEFECT.depart…).
// inc : l'incident qu'elle provoque, raconté par text(nom du navire).
export const DEFECTS = {
  // ---------- Coque ----------
  carene: { part: 'coque', name: 'Carène sale', w: 3, fx: [{ fuel: 0.03 }] },
  rouille: {
    part: 'coque', name: 'Rouille sur le bordé', worse: 'Corrosion avancée', w: 3, fx: [{ odds: { voie_eau: 1.5 } }, { odds: { voie_eau: 3 } }],
    inc: 'voie_eau', text: (n) => `Voie d'eau sur le ${n} : la rouille a percé le bordé, les pompes tournent à plein.`,
  },
  toles: {
    part: 'coque', name: 'Tôles enfoncées', patched: 'Tôles rapiécées', born: true, w: 0, fx: [{ odds: { voie_eau: 1.3 } }, { odds: { voie_eau: 2 } }],
    inc: 'voie_eau', text: (n) => `La tôle enfoncée du ${n} a cédé : voie d'eau, les pompes tournent à plein.`,
  },
  fissure: {
    part: 'coque', name: 'Fissure de structure', patched: 'Fissure rapiécée', born: true, w: 0, fx: [{ odds: { gros_temps: 1.3 } }, { odds: { gros_temps: 2 } }],
    inc: 'gros_temps', text: (n) => `Gros temps : la fissure de structure du ${n} s'ouvre dans la houle, la cargaison prend l'eau.`,
  },
  ballasts: {
    part: 'coque', name: 'Ballasts fuyants', worse: 'Ballasts percés', w: 2, fx: [{ odds: { gite: 1 } }, { odds: { gite: 2 } }],
    inc: 'gite', text: (n) => `Le ${n} prend de la gîte : un ballast fuit, il ralentit le temps de pomper.`,
  },
  quille: {
    part: 'coque', name: 'Quille et bouchains abîmés', patched: 'Quille rapiécée', born: true, w: 0, fx: [{ odds: { iceLeak: 1.3 } }, { odds: { iceLeak: 2 } }],
    inc: 'voie_eau', text: (n) => `Voie d'eau dans les glaces : les bouchains abîmés du ${n} ont cédé.`,
  },
  portes: {
    part: 'coque', name: 'Portes et hublots non étanches', w: 2, fx: [{ odds: { wet: 1.5 } }],
    inc: 'gros_temps', text: (n) => `Gros temps : un paquet de mer envahit les coursives du ${n}, la cargaison prend l'eau.`,
  },
  rouille_vue: { part: 'coque', name: 'Coque rouillée à vue', w: 2, minRest: 3, fx: [{ virtue: -1 }] },

  // ---------- Machines ----------
  injecteurs: { part: 'machines', name: 'Injecteurs encrassés', w: 3, fx: [{ fuel: 0.04 }] },
  turbo: {
    part: 'machines', name: 'Turbo fatigué', worse: 'Turbo à bout', w: 2, fx: [{ knots: 0.5 }, { knots: 1.5 }],
    inc: 'machine', text: (n) => `Le turbo du ${n} lâche : avarie de machine.`,
  },
  refroidissement: {
    part: 'machines', name: 'Pompe de refroidissement usée', worse: 'Moteur qui chauffe', w: 2, fx: [{ odds: { machine: 1.5 } }, { odds: { machine: 3 } }],
    inc: 'machine', text: (n) => `Surchauffe : le moteur du ${n} doit être arrêté.`,
  },
  arbre: {
    part: 'machines', name: 'Arbre d\'hélice désaligné', born: true, w: 0, fx: [{ knots: 0.3 }, { knots: 1, odds: { machine: 2 } }],
    inc: 'machine', text: (n) => `Vibrations dans l'arbre d'hélice du ${n} : avarie de machine.`,
  },
  helice: { part: 'machines', name: 'Hélice ébréchée', w: 1, fx: [{ knots: 0.3, fuel: 0.02 }] },
  barre: {
    part: 'machines', name: 'Appareil à gouverner fatigué', worse: 'Barre qui ne répond plus', w: 2,
    fx: [{ odds: { abordage: 1.5, echouement: 1.5 } }, { odds: { abordage: 2, echouement: 2 } }],
    inc: 'echouement', text: (n) => `Avarie de barre : le ${n} ne répond plus et s'échoue. Il a fallu des remorqueurs pour le dégager.`,
  },
  electrogene: {
    part: 'machines', name: 'Groupe électrogène capricieux', worse: 'Groupe en fin de vie', w: 2,
    fx: [{ odds: { blackout: 1 } }, { odds: { blackout: 2, froid: 2 } }],
    inc: 'blackout', text: (n) => `Black-out à bord du ${n} : plus de courant, le navire dérive.`,
  },
  huile: {
    part: 'machines', name: 'Fuite d\'huile en salle des machines', w: 2, fx: [{ odds: { incendie: 1.5 } }],
    inc: 'incendie', text: (n) => `Feu en salle des machines du ${n} ! L'équipage a maîtrisé le feu.`,
  },
  compresseur: {
    part: 'machines', name: 'Compresseur de lancement usé', w: 1.5, fx: [{ depart: 0.15 }],
    inc: 'depart', text: (n) => `Démarrage raté : le moteur du ${n} ne part pas, l'appareillage attend.`,
  },
  frigo: {
    part: 'machines', name: 'Groupe frigorifique fatigué', worse: 'Groupe frigorifique à bout', w: 3, who: has('frigo'),
    fx: [{ odds: { froid: 2 } }, { odds: { froid: 4 } }],
    inc: 'froid', text: (n) => `La chaîne du froid est rompue à bord du ${n} : le groupe frigorifique a lâché.`,
  },

  // ---------- Pont et sécurité ----------
  extincteurs: { part: 'pont', name: 'Extincteurs périmés', legal: true, w: 2, fx: [{ odds: { incendie: 1.5 } }] },
  canots: { part: 'pont', name: 'Canots et radeaux à réviser', legal: true, w: 2, fx: [{}] },
  cablage: {
    part: 'pont', name: 'Câblage usé', worse: 'Câblage dangereux', legal: true, w: 2, fx: [{ odds: { incendie: 1.5 } }, { odds: { incendie: 2.5 } }],
    inc: 'incendie', text: (n) => `Court-circuit à bord du ${n} : le feu a pris dans les câbles, l'équipage l'a maîtrisé.`,
  },
  panneaux: {
    part: 'pont', name: 'Panneaux de cale fuyants', worse: 'Cales inondables', w: 2, who: DRY, fx: [{ odds: { wet: 2 } }, { odds: { wet: 4 } }],
    inc: 'gros_temps', text: (n) => `Gros temps : l'eau entre par les panneaux de cale du ${n}, la cargaison est mouillée.`,
  },
  radar: {
    part: 'pont', name: 'Radar capricieux', worse: 'Radar en panne', w: 2,
    fx: [{ odds: { abordage: 1.5, echouement: 1.5 } }, { odds: { abordage: 2, echouement: 2 } }],
    inc: 'abordage', text: (n) => `Quasi-abordage dans le brouillard : sans radar, le ${n} a heurté un autre navire.`,
  },
  amarres: {
    part: 'pont', name: 'Treuils et amarres usés', w: 2, fx: [{ moor: 0.15 }],
    inc: 'moor', text: (n) => `L'amarre du ${n} casse à quai : six heures perdues et la facture du port.`,
  },
  grues: { part: 'pont', name: 'Grues grippées', w: 2, who: (T) => !!T.gear, fx: [{ load: 0.3 }] },
  saisissage: {
    part: 'pont', name: 'Saisissage des conteneurs usé', w: 2, who: has('conteneurs'), fx: [{ odds: { boxes: 2 } }],
    inc: 'gros_temps', text: (n) => `Conteneurs à la mer : le saisissage usé du ${n} a lâché dans le gros temps.`,
  },
  gaz: {
    part: 'pont', name: 'Détecteurs de gaz défaillants', legal: true, w: 2, who: TANK, fx: [{ odds: { incendie: 1.5 } }],
    inc: 'incendie', text: (n) => `Alarme gaz trop tard à bord du ${n} : une poche de gaz s'est enflammée, l'équipage a maîtrisé le feu.`,
  },
  pompes: { part: 'pont', name: 'Pompes de cargaison usées', w: 2, who: TANK, fx: [{ unload: 0.3 }] },
};
export const DEFECT_IDS = Object.keys(DEFECTS);
