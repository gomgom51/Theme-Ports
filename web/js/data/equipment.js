// Équipements installables au chantier (onglet Chantier du navire, choix du propriétaire 2026-12-13 : « quelques bonnes
// cartes, chacune pour une façon de jouer »). Chacun a un prix (selon le navire), une durée de pose et un effet précis ;
// aucun ne se revend avec le navire. Les gardes armés ne s'installent plus : ils s'embarquent pour un voyage
// (sim/piracy.js GUARDS, à l'appareillage).
//  defence : points de défense contre un abordage (pirates) ; citadel : refuge blindé (plus de détournement) ;
//            wire : barbelés et lances à eau (défense à l'abordage, sim/piracy.js)
//  mods    : multiplicateurs appliqués par la simulation
//            fire (fréquence des incendies), fireSink (risque de couler après un incendie), fix (dégâts, état perdu et
//            arrêt d'une panne de machine ou d'une voie d'eau, sim/incidents.js), spill (part de cargaison déversée),
//            conceal (risque qu'une fouille trouve un colis), sanction (amende après une escale sous embargo, contrôles
//            des garde-côtes), burn (consommation)
//  brief   : l'effet en une ligne simple, la première raison de sa carte (ui/tile.js) ; blurb, plus long, au survol
//  hours   : durée d'installation ; short : l'effet en quelques mots (« Ce navire », onglet Chantier)
//  from    : date d'arrivée (« AAAA-MM-JJ », sim/equipment.js gearOpen) des équipements d'avenir, posés sur des navires
//            déjà en service (choix du propriétaire 2026-12-13) ; un film les présente (note `newgear`).
//  virtue  : vertu par mois de mer (rotors) ; steps : paliers d'expérience de plus, en jours de mer (IA de bord :
//            les points 7 et 8, gagnés en mer comme les autres, sim/crew.js xpSteps) ; learn : × l'expérience de
//            l'équipage (IA de bord, 1,15 : choix du propriétaire 2026-12-14, « 8 et 15 % plus vite ») ;
//            selfRepair : se répare seul jusqu'à SELF_REPAIR.fitted (data/tech.js)
export const EQUIPMENT = {
  citadelle: {
    name: 'Protection anti-pirates', icon: '🛡', defence: 1, hours: 48, citadel: true, wire: true,
    price: (T) => 120000 + T.gt * 1.2,
    short: 'abordage plus dur, jamais détourné',
    brief: 'Les pirates à bord ne prennent ni le navire ni l\'équipage',
    blurb: 'Citadelle blindée, barbelés et lances à eau : les échelles retombent à la mer, et des pirates à bord ne prennent ni le navire ni l\'équipage.',
  },
  atelier: {
    name: 'Atelier de bord', icon: '🧯', defence: 0, hours: 48,
    price: (T) => T.price * 1e6 * 0.01,
    mods: { fix: 0.5, fire: 0.6, fireSink: 0.5 },
    short: 'pannes et voies d\'eau ÷ 2, incendies −40 %, une avarie des machines réparée chaque semaine en mer',
    brief: 'Pannes et voies d\'eau font deux fois moins de dégâts',
    blurb: 'Pièces de rechange, poste de soudure et extinction automatique : les pannes et les voies d\'eau font moitié moins de dégâts et d\'arrêt, les incendies sont plus rares et rarement fatals, et chaque semaine en mer les mécaniciens réparent une avarie mineure des machines.',
  },
  economiseur: {
    name: 'Hélice et peinture économes', icon: '⚙️', defence: 0, hours: 72,
    price: (T) => T.price * 1e6 * 0.035,
    mods: { burn: 0.92 },
    short: 'carburant −8 %',
    brief: '8 % de carburant en moins',
    blurb: 'Hélice optimisée et peinture de carène lisse : 8 % de carburant en moins.',
  },
  cachettes: {
    name: 'Cachettes aménagées', icon: '🕳️', defence: 0, hours: 36,
    price: () => 70000,
    mods: { conceal: 0.55 },
    short: 'colis trouvés ×0,55',
    brief: 'Un colis discret est bien plus dur à trouver',
    blurb: 'Doubles cloisons et faux planchers : un colis discret a bien moins de chances d\'être trouvé.',
  },
  brouilleur: {
    name: 'Transpondeur « discret »', icon: '📡', defence: 0, hours: 6,
    price: () => 25000,
    mods: { sanction: 0.5 },
    short: 'amendes d\'embargo et garde-côtes ×0,5',
    brief: 'Escales sous embargo et colis passent inaperçus',
    blurb: 'Brouille la balise de position : les escales dans les pays sous embargo et les colis passent plus inaperçus. Toujours actif une fois posé.',
  },
  double_coque: {
    name: 'Coque renforcée', icon: '🧱', defence: 0, hours: 120, holds: ['liquide', 'chimique', 'gpl', 'gnl'],
    price: (T) => T.gt * 20,
    mods: { spill: 0.4 },
    short: 'marées noires ×0,4',
    brief: 'Bien moins de pétrole à la mer en cas d\'accident',
    blurb: 'Doublage des citernes : en cas d\'échouement ou de naufrage, bien moins de cargaison se répand.',
  },
  // Équipements d'avenir (choix du propriétaire 2026-12-13) : une date chacun, jamais en janvier (le salon naval).
  ia: {
    name: 'IA de bord', icon: '🖥', defence: 0, hours: 24, from: '2029-08-29', steps: [1050, 1320], learn: 1.15,
    price: (T) => T.price * 1e6 * 0.03,
    short: '8 points d\'expérience au lieu de 6, appris 15 % plus vite',
    brief: 'L\'équipage apprend plus vite, et plus loin',
    blurb: 'Une IA sur la passerelle, qui retient tout ce que l\'équipage lui apprend : il apprend 15 % plus vite et peut monter jusqu\'à 8 points d\'expérience au lieu de 6. Elle n\'en donne aucun : les deux de plus se gagnent en mer, comme les autres.',
  },
  rotors: {
    name: 'Rotors à vent', icon: '🌬', defence: 0, hours: 168, from: '2032-04-01', virtue: 0.2,
    price: (T) => T.price * 1e6 * 0.05,
    mods: { burn: 0.9 },
    short: 'carburant −10 %, un peu de vertu en mer',
    brief: '10 % de carburant en moins, et la presse aime',
    blurb: 'Grands cylindres posés sur le pont, qui tournent au vent et poussent le navire : 10 % de carburant en moins, et la presse aime les voir passer.',
  },
  nanos: {
    name: 'Nanomachines', icon: '🔧', defence: 0, hours: 72, from: '2033-03-01', selfRepair: true,
    price: (T) => T.price * 1e6 * 0.1,
    short: 'une avarie mineure réparée chaque mois, jusqu\'à 80 %',
    brief: 'Une petite avarie réparée chaque mois',
    blurb: 'Un essaim injecté dans la coque et les machines : chaque mois, en mer comme au port, il répare une avarie mineure du carnet, tant que l\'état est sous 80 % (les navires neufs de 2033 et après, jusqu\'à 95 %).',
  },
};
// Classe glace (sim/ice.js) : saison plus longue dans les glaces, escorte moins chère.
EQUIPMENT.glace = {
  name: 'Coque de classe glace', icon: '🧊', defence: 0, hours: 168,
  price: (T) => 150000 + T.gt * 9,
  mods: {}, // plus de surconsommation (choix du propriétaire, 2026-11-30)
  short: 'saison des glaces plus longue, escorte −60 %, quille protégée',
  brief: 'Trois semaines de plus à chaque bout de la saison des glaces',
  blurb: 'Coque et hélice renforcées contre la glace : trois semaines de plus à chaque bout de la saison dans les ports arctiques et le passage du Nord-Est, l\'escorte d\'un brise-glace à 40 % du prix, et la quille ne s\'abîme pas dans les glaces.',
};
