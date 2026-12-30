// Styles de jeu des compagnies de l'ordinateur (choix du propriétaire : des concurrents qu'on reconnaît).
// Le tempérament (ai.leaning, sim/ai.js) dit quelle victoire une compagnie vise ; le style dit comment elle joue.
// Chaque concurrent tire un style au début de la partie (deux concurrents n'ont pas le même tant qu'il en reste),
// affiché sur sa carte (Victoire → Concurrents) : le joueur sait à qui il a affaire.
//
// Réglages (NEUTRE = l'ordinateur d'avant les styles, et celui des tests à tempérament « neutre ») :
// - debt : dette maximale, en part de la valeur de la flotte, au-delà de laquelle elle n'achète plus ;
//   borrow : emprunte pour acheter (sinon, seulement sa trésorerie) ;
// - trade : part de sa trésorerie libre mise dans le négoce ; finance : prêts des négociants sur cargaison ;
// - newCash : trésorerie à partir de laquelle elle commande du neuf tant que sa flotte grandit (Infinity : jamais), un navire
//   d'au plus 60 % de sa trésorerie, sans emprunt (newFirst : elle grandit avec du neuf à crédit, comme pour renouveler) ;
//   renewAge : âge à partir duquel, flotte au plafond, elle remplace son plus vieux navire par un neuf (null : jamais) ;
//   opts : options de construction (data/tech.js) ; electric : jours de batterie à partir desquels elle passe à l'électrique ;
// - used : annonces d'occasion regardées (minCond : état minimal, maxAge : âge maximal) ;
//   size : goût pour les gros navires (exposant du port en lourd) ; thrift : poids du prix ; eff : poids de l'économie de carburant ;
// - repair : état sous lequel elle passe au chantier ; repairTo : jusqu'où elle répare ; layup : niveau du fret sous lequel elle désarme ;
// - daring : chance d'être « audacieuse » (colis discrets) ; crew : niveau d'équipage en plus ou en moins ;
// - attack : × chance des coups de concurrence et du débauchage de chargeurs (la parade en argent a disparu avec le QG
//   stratégique, 2026-12-20 : les défenses s'achètent au bureau, sim/warroom.js aiDefence) ; takeover : × chance de tenter un rachat. Une compagnie encore fragile (trésorerie sous
//   STYLE_SAFE_CASH) n'attaque pas plus que la moyenne : un requin sans le sou se ruinerait en coups.
export const AI_STYLE_NEUTRAL = {
  debt: 0.5, borrow: true, trade: 0.8, finance: true, newCash: 15e6, newFirst: false, renewAge: 18, opts: [], electric: null,
  minCond: 45, maxAge: 99, size: 0.65, thrift: 0.5, eff: 3, repair: 66, repairTo: 92, layup: 0.9,
  daring: 0.5, crew: 0, attack: 1, takeover: 1,
};

export const AI_STYLES = {
  maison: {
    icon: '🏛', name: 'Vieille maison', line: 'Peu de dettes, navires récents, peu de risques.',
    debt: 0.45, trade: 0.5, finance: false, newCash: 12e6, renewAge: 16, opts: ['eco'], // dette 0.3 → 0.45 (2026-12-09 : trop lente)
    minCond: 60, maxAge: 20, repair: 72, repairTo: 95, layup: 0.88, daring: 0.15, crew: 1, attack: 0.5, takeover: 0.8,
  },
  flambeur: {
    icon: '🎲', name: 'Flambeur', line: 'S\'endette pour voir grand, négocie à crédit, prend des risques.',
    debt: 0.8, trade: 1, newCash: 20e6, renewAge: 20, opts: ['moteur'],
    size: 0.8, eff: 2, repair: 60, repairTo: 88, layup: 0.82, daring: 0.9, attack: 1.3, takeover: 1.5,
  },
  pionnier: {
    icon: '✨', name: 'Pionnier', line: 'Navires neufs au plus tôt, premier à l\'électrique.',
    trade: 0.6, newCash: 8e6, newFirst: true, renewAge: 12, opts: ['eco', 'moteur'], electric: 9, // renouvelle à 12 ans (était 8 : trop de cash au chantier)
    minCond: 65, maxAge: 15, thrift: 0.4, eff: 4, repair: 70, repairTo: 95, daring: 0.2, crew: 1, attack: 0.8,
  },
  ferrailleur: {
    icon: '🔩', name: 'Ferrailleur', line: 'Vieilles coques à bas prix, rafistolées : plus d\'avaries.',
    newCash: Infinity, renewAge: null, minCond: 30, size: 0.45, thrift: 0.8, eff: 1,
    repair: 56, repairTo: 80, layup: 0.86, daring: 0.7, crew: -1, takeover: 0.8,
  },
  geants: {
    icon: '⛰', name: 'Armateur de géants', line: 'Peu de navires, mais énormes ; désarme dans les creux.',
    debt: 0.6, newCash: 25e6, opts: ['cales'], minCond: 50, size: 1.15, thrift: 0.4, layup: 0.96, daring: 0.4,
  },
  requin: {
    icon: '⚔', name: 'Requin', line: 'Attaque souvent ses concurrents, et fort.',
    renewAge: 20, attack: 2.5, takeover: 1.5,
  },
};
export const AI_STYLE_IDS = Object.keys(AI_STYLES);
export const STYLE_SAFE_CASH = 10e6; // caisse sous laquelle un requin n'attaque pas plus que les autres

// Styles qui vont avec chaque tempérament : une vertueuse n'attaque jamais (pas de requin) et soigne sa flotte
// (pas de ferrailleur) ; l'ombre ne commande pas de navires au transpondeur scellé (pas de pionnier).
export const AI_STYLE_FIT = {
  batisseur: AI_STYLE_IDS,
  vertueux: ['maison', 'pionnier', 'geants', 'flambeur'],
  conquerant: ['requin', 'flambeur', 'maison', 'geants', 'pionnier'],
  ombre: ['ferrailleur', 'flambeur', 'requin', 'geants', 'maison'],
};

// Tirage du style d'une nouvelle IA : un style qui va avec son tempérament et que personne n'a encore dans la partie
// (s'il n'en reste pas, un style déjà pris).
export function pickStyle(rng, leaning, taken = []) {
  const fit = AI_STYLE_FIT[leaning] || AI_STYLE_IDS;
  const free = fit.filter((id) => !taken.includes(id));
  return rng.pick(free.length ? free : fit);
}

// Partie enregistrée avant les styles : un style qui va avec le tempérament, choisi sans tirage (à partir du numéro de
// la compagnie, le premier que les autres n'ont pas encore).
export const defaultStyle = (company, taken = []) => {
  if (!company.ai?.leaning) return null;
  const fit = AI_STYLE_FIT[company.ai.leaning] || AI_STYLE_IDS;
  const order = fit.map((_, k) => fit[(company.id + k) % fit.length]);
  return order.find((id) => !taken.includes(id)) || order[0];
};

// Réglages d'une compagnie : son style sur le fond neutre (une compagnie humaine ou sans style : neutre).
const FULL = Object.fromEntries(AI_STYLE_IDS.map((id) => [id, { ...AI_STYLE_NEUTRAL, ...AI_STYLES[id] }]));
export const styleOf = (company) => FULL[company?.ai?.style] || AI_STYLE_NEUTRAL;

// Ratés des concurrents (choix du propriétaire : « les joueurs humains sont censés gagner ; pour du hardcore, un
// niveau de difficulté »). Sur quelques coups malins, un concurrent se trompe une fois sur tant selon la difficulté :
// vendre ou remplacer un navire avant sa visite du chantier, le renouveler à temps (raté : AI_LATE_DAYS de retard),
// parer une attaque (raté : il laisse passer ce coup-là), prendre le meilleur fret plutôt que le deuxième.
// Difficile et Très difficile : les nouveaux experts (AI_EXPERTS), 80 % puis 100 % de bonnes décisions (choix du propriétaire
// 2026-12-24 : « Let's make your new expert the hard level at 80% perfect decision making, and then push them at 100% at
// very hard »). Avant, Difficile avait les cerveaux de Normal, sans raté.
export const AI_MISS = { facile: 0.4, normal: 0.2, difficile: 0.2, tresdifficile: 0 };
// Les niveaux dont les dirigeants jouent avec les nouveaux experts (sim/brains/planner.js) ; ailleurs, les cerveaux d'avant
// (sim/brains/base.js), « wonderfull for a normal difficulty game » (le propriétaire, 2026-12-24).
export const AI_EXPERTS = ['difficile', 'tresdifficile'];
export const AI_LATE_DAYS = 180; // jours de retard quand un concurrent rate le bon moment pour remplacer un navire
export function aiMisses(state, rng) {
  const p = AI_MISS[state.settings?.difficulty] ?? AI_MISS.normal;
  return p > 0 && rng.chance(p); // sans raté, pas de tirage
}
