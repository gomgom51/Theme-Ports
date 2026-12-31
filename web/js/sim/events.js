// Événements mondiaux et météo.
import { PORTS, PORT_IDS } from '../data/ports.js';
import { HOURS_PER_DAY, monthOf, clamp, formatDate } from './util.js';
import { OIL_GOODS } from '../data/goods.js';
import { news, portName } from './core.js';
import { haversineNm } from './routing.js';
import { HOLD_TYPES, FREIGHT_MIN, FREIGHT_MAX, FREIGHT_REVERT, SHAKEN, shake } from './economy.js';
import { isFragile } from './pollution.js';
import { REEFS, REEF } from '../data/reefs.js';
import { hurtReef } from './reefs.js';
import { iceOpen } from './ice.js';
import { PIRACY, PIRACY_ZONES, piracyNow, quietAt, zoneOn, boostPiracy } from './piracy.js';
import { num1, money } from './format.js';
import { orderOf, worldPush } from './order.js';
import { shipDraft } from './tech.js';
import { LIFTABLE, setLifted } from '../data/sanctions.js';

const D = HOURS_PER_DAY;

// Crise mondiale du raffinage : durée (jours) ; sa fréquence est son poids dans EVENTS.
export const OIL_CRISIS = { days: [14, 28] };
// Sécheresse : le cours mondial de chaque marchandise × un tirage (choix du propriétaire 2026-12-29 : le café et la viande aussi).
export const DROUGHT = { cereales: [1.15, 1.35], cafe_cacao: [1.1, 1.2], fruits: [1.05, 1.15] };

// Un événement du monde tiré par jour, environ (sans la marée noire ni le récif, tirés à part). 1/35 jusqu'en v0.115 : passé à 1/29 avec
// les crises des prix instables (2026-12-31), pour que les autres événements restent aussi fréquents qu'avant.
export const WORLD_EVENT = { perDay: 1 / 29 };
// Crises qui rendent des prix instables (choix du propriétaire 2026-12-31 : « some events should increase the volatility of some
// products, instead of moving it up or down », pour les marchandises qu'aucun événement ne touchait ; « i can see volatility coming
// from trade wars, from unpredictable winter » ; une guerre commerciale par marchandise, chacune son film). Personne ne sait de quel
// côté iront les prix : ils bougent SHAKEN.k fois plus (sim/economy.js), sans pencher. Les bois brûlés, un hiver glacial : refusés,
// ils ne feraient que monter les prix.
//  goods : les marchandises ; what : les mêmes, dans la phrase « Pour vous » (changer les deux) ; extra : ce qui les suit (le prix des
//  réparations suit l'acier et les machines, sim/defects.js) ; days : durée ; months : les mois où elle peut commencer (0 = janvier ;
//  null : toute l'année) ; weight : son poids dans EVENTS ; title, icon : son nom et son signe à l'écran (le dessin d'une de ses marchandises ; l'hiver, la flamme du gaz) ; text : la nouvelle ; end : sa fin.
export const CRISES = {
  guerre_automobile: { title: 'Guerre commerciale de l\'automobile', icon: '🚗', goods: ['vehicules', 'camions'], what: 'les voitures et les camions', days: [60, 120], months: null, weight: 1,
    text: 'Taxes sur les voitures importées annoncées, suspendues, relevées : personne ne sait ce que vaudra demain une voiture ou un camion.',
    end: 'Les droits de douane sur l\'automobile ne bougent plus : le prix des voitures et des camions se calme.' },
  guerre_machines: { title: 'Guerre commerciale des machines', icon: '⚙️', goods: ['machines'], what: 'les machines', days: [60, 120], months: null, weight: 1,
    extra: 'Les réparations des moteurs le suivent.',
    text: 'Contrôles à l\'exportation, sanctions, dérogations : les grandes puissances se disputent les machines-outils, et leur prix change chaque semaine.',
    end: 'Les règles sur les machines-outils se stabilisent : leur prix se calme.' },
  guerre_manufactures: { title: 'Guerre commerciale des biens manufacturés', icon: '📦', goods: ['manufactures'], what: 'les biens manufacturés', days: [60, 120], months: null, weight: 1,
    text: 'Droits de douane sur les produits d\'usine annoncés un lundi, suspendus le vendredi : les importateurs ne savent plus à quel prix vendre.',
    end: 'Trêve sur les produits d\'usine : le prix des biens manufacturés se calme.' },
  guerre_acier: { title: 'Guerre commerciale de l\'acier', icon: '🔩', goods: ['acier'], what: 'l\'acier', days: [60, 120], months: null, weight: 1,
    extra: 'Les réparations des coques le suivent.',
    text: 'Taxes sur l\'acier importé, ripostes, exemptions : personne ne sait ce que vaudra une tonne d\'acier le mois prochain.',
    end: 'Les taxes sur l\'acier ne bougent plus : son prix se calme.' },
  guerre_bois: { title: 'Guerre commerciale du bois', icon: '🪵', goods: ['bois'], what: 'le bois', days: [60, 120], months: null, weight: 1,
    text: 'Droits sur le bois de construction relevés, contestés, réduits : le prix de la planche fait le yo-yo.',
    end: 'Accord sur le bois de construction : son prix se calme.' },
  hiver_incertain: { title: 'Hiver incertain', icon: '🔥', goods: ['gnl', 'gpl', 'engrais', 'chimie'], what: 'le gaz naturel liquéfié, le GPL, les engrais et les produits chimiques', days: [45, 75], months: [10, 11, 0, 1], weight: 4,
    text: 'Doux ou glacial ? Les prévisions changent chaque semaine, et avec elles le prix du gaz et de ce qu\'on en tire : engrais et produits chimiques.',
    end: 'Le printemps arrive : le gaz, les engrais et les produits chimiques retrouvent des prix plus calmes.' },
};
export const crisisTitle = (why) => CRISES[why]?.title ?? why; // le nom d'une crise (market.shaken[g].why)
// L'événement d'une crise : ses prix instables jusqu'à une date tirée, la fin annoncée ce jour-là.
const crisisEvent = (id) => ({
  id, weight: CRISES[id].weight,
  possible: (state) => !CRISES[id].months || CRISES[id].months.includes(monthOf(state.t)),
  run(state, rng) {
    const C = CRISES[id], until = Math.round(state.t + rng.int(C.days[0], C.days[1]) * D);
    shake(state, C.goods, until, id);
    (state.followUps ??= []).push({ t: until, text: C.end, ev: id });
    return { title: C.title, text: C.text,
      you: C.extra ? `prix instable pour ${C.what} jusqu'au ${formatDate(until, true)} : il bouge ${SHAKEN.k} fois plus que d'habitude, vers le haut comme vers le bas. ${C.extra} Un contrat paie un prix fixe.`
        : `prix instable pour ${C.what} jusqu'au ${formatDate(until, true)} : il bouge ${SHAKEN.k} fois plus que d'habitude, vers le haut comme vers le bas. Un contrat paie un prix fixe.` };
  },
});

// Mémoire du monde : un événement ne revient pas avant `repeat` jours, et son contraire n'arrive pas
// moins de `opposite` jours après lui (« le pétrole flambe » trois fois de suite, ou « trop de navires,
// les taux vont plonger pour longtemps » puis « ruée sur les conteneurs » trois semaines plus tard).
export const EVENT_MEMORY = {
  repeat: 180, opposite: 120,
  against: {
    petrole_hausse: ['petrole_baisse'], petrole_baisse: ['petrole_hausse'],
    recolte_record: ['secheresse'], secheresse: ['recolte_record'],
    chine_relance: ['chine_ralenti', 'recession'], chine_ralenti: ['chine_relance', 'reprise', 'boom_conteneurs'],
    boom_conteneurs: ['surcapacite', 'recession', 'chine_ralenti'], recession: ['reprise', 'boom_conteneurs', 'chine_relance'],
    surcapacite: ['reprise', 'boom_conteneurs'], reprise: ['recession', 'surcapacite', 'chine_ralenti'],
  },
};
const recentlyBlocked = (state, e) => {
  const last = state.lastEvents || {};
  if (state.t - (last[e.id] ?? -1e9) < EVENT_MEMORY.repeat * D) return true;
  return Object.entries(EVENT_MEMORY.against).some(([id, list]) => list.includes(e.id) && state.t - (last[id] ?? -1e9) < EVENT_MEMORY.opposite * D);
};

// Les appels d'offres d'une sécheresse. Peu de villes achètent du café : `or`, la demande de repli si aucune n'est tirée.
const THIRST = {
  cereales: { kind: 'tender', good: 'cereales', why: 'la sécheresse a vidé les silos', thanks: 'la ville a de nouveau de quoi faire du pain', need: true },
  cafe_cacao: { kind: 'tender', good: 'cafe_cacao', why: 'la sécheresse a grillé les récoltes de café et de cacao', thanks: 'les cafés de la ville sont servis' },
  fruits: { kind: 'tender', good: 'fruits', why: 'la sécheresse a vidé les vergers et les pâturages', thanks: 'les étals sont de nouveau pleins', need: true },
};

// Chaque événement modifie l'économie ; certains durent (canal fermé, grève). run rend son titre, son texte
// et `you` : ce qu'il change pour un armateur (« Pour vous : … », règle n° 1 : bon ou mauvais pour qui ?).
// `after` : la fin de l'histoire, annoncée dans les nouvelles quelques semaines plus tard (une tension finit
// par retomber, une panne par être réparée) ; elle dit ce que fait déjà le marché, qui revient peu à peu à la
// normale. `asks` : les opportunités qu'il amène (une pénurie : des appels d'offres ; un surplus : des lots),
// dans la limite des opportunités ouvertes (trade.js OPPS) ; run peut rendre les siennes.
export const EVENTS = [
  {
    id: 'petrole_hausse', weight: 3,
    run(state, rng) {
      const f = rng.range(1.2, 1.45);
      state.market.world.brut *= f; state.market.world.raffines *= 1 + (f - 1) * 0.85;
      return { title: 'Le pétrole s\'envole', text: `Tensions au Moyen-Orient : le baril prend ${Math.round((f - 1) * 100)} %. Le carburant suit.`, you: 'le plein coûte plus cher (ralentir économise) ; le pétrole déjà à bord se revend mieux.' };
    },
    after: { days: [30, 60], text: 'Le calme revient au Moyen-Orient : le marché pétrolier se détend.' },
  },
  {
    id: 'petrole_baisse', weight: 3,
    run(state, rng) {
      const f = rng.range(0.7, 0.85);
      state.market.world.brut *= f; state.market.world.raffines *= 1 - (1 - f) * 0.85;
      return { title: 'Surproduction pétrolière', text: `Les producteurs ouvrent les vannes : le baril perd ${Math.round((1 - f) * 100)} %.`, you: 'le plein coûte moins cher ; le pétrole s\'achète moins cher, mais celui qui est à bord se revend moins bien.' };
    },
  },
  {
    id: 'raffinerie', weight: 2,
    run(state, rng, cause = null) {
      state.market.fuelPremium *= rng.range(1.12, 1.25);
      if (cause) return { title: 'Le carburant se fait rare', text: `La raffinerie de ${portName(cause)} est fermée : le carburant marin se raréfie et son prix grimpe.`, you: 'le plein coûte plus cher pendant quelques semaines : ralentir économise du carburant.',
        after: 'Les autres raffineries tournent davantage : le prix du carburant marin se détend peu à peu.', why: 'la raffinerie fermée a laissé les cuves vides' };
      return { title: 'Panne de raffineries', text: 'Plusieurs raffineries à l\'arrêt : le carburant marin se raréfie et son prix grimpe.', you: 'le plein coûte plus cher pendant quelques semaines : ralentir économise du carburant.' };
    },
    after: { days: [14, 30], text: 'Les raffineries en panne redémarrent : le prix du carburant marin se détend peu à peu.' },
    asks: [{ kind: 'tender', good: 'raffines', n: 1, why: 'les raffineries en panne ont vidé les cuves', thanks: 'les cuves se remplissent de nouveau' }],
  },
  {
    // Crise mondiale du raffinage : pendant deux à quatre semaines, plus aucun contrat ni appel d'offres
    // de pétrole brut ou de produits raffinés hors des pays sous embargo ; les contrats signés sont
    // honorés. Annoncée avec sa date de fin (règle n° 1) ; les pétroliers peuvent désarmer, négocier à
    // leurs risques, ou tenter les pays sous embargo.
    id: 'crise_raffinage', weight: 1.5,
    possible: (state) => !((state.oilCrisis?.until || 0) > state.t),
    run(state, rng) {
      const until = Math.round(state.t + rng.int(OIL_CRISIS.days[0], OIL_CRISIS.days[1]) * D);
      state.oilCrisis = { since: state.t, until };
      state.market.fuelPremium *= rng.range(1.08, 1.15);
      state.contracts = state.contracts.filter((c) => c.takenBy !== null || !OIL_GOODS.includes(c.good) || c.embargo);
      return { title: 'Crise mondiale du raffinage', text: `Pannes et accidents en série : les raffineries sont à l'arrêt. Plus aucun contrat de pétrole brut ni de produits raffinés hors des pays sous embargo jusqu'au ${formatDate(until, true)}. Les contrats déjà signés sont honorés ; le carburant marin renchérit.`, you: 'vos pétroliers ne trouvent plus de contrat de pétrole hors des pays sous embargo : les désarmer, attendre la fin de la crise, ou tenter les pays sous embargo.' };
    },
  },
  {
    id: 'recolte_record', weight: 2,
    run(state, rng) {
      const where = rng.pick(['au Brésil', 'aux États-Unis', 'en Argentine', 'au Canada', 'en France']);
      state.market.world.cereales *= rng.range(0.8, 0.9);
      state.market.freight.vrac *= rng.range(1.1, 1.22);
      for (const p of PORT_IDS) if (PORTS[p].exp.cereales) state.ports[p].cereales.stock *= 1.5;
      return { title: 'Récolte record', text: `Moisson exceptionnelle ${where} : les céréales baissent, les vraquiers sont très demandés.`, you: 'fret vrac mieux payé ; les céréales s\'achètent moins cher, mais se revendent moins cher aussi.' };
    },
    asks: [{ kind: 'lot', good: 'cereales', n: 2, story: 'recolte' }],
  },
  {
    id: 'secheresse', weight: 2,
    run(state, rng, cause = null) {
      state.market.world.cereales *= rng.range(...DROUGHT.cereales);
      state.market.freight.vrac *= rng.range(0.88, 0.95);
      if (cause) return { title: 'Le grain se fait rare', text: `Sans engrais, les champs autour de ${portName(cause)} n'ont rien donné : le prix des céréales grimpe.`, you: 'les céréales à bord se revendent plus cher, mais en acheter coûte plus ; le fret vrac paie un peu moins.',
        after: 'D\'autres pays ont semé davantage : le prix des céréales se détend.', why: 'les champs sans engrais ont laissé les silos vides' };
      for (const g of ['cafe_cacao', 'fruits']) state.market.world[g] *= rng.range(...DROUGHT[g]);
      boostPiracy(state, PIRACY.drought.zones, PIRACY.drought.k, PIRACY.drought.days); // la faim pousse à la piraterie (choix du propriétaire 2026-12-09)
      return { title: 'Sécheresse', text: 'Mauvaises récoltes et troupeaux amaigris dans plusieurs pays : céréales, café, cacao, fruits et viandes coûtent plus cher.', you: 'les céréales, le café, le cacao, les fruits et les viandes à bord se revendent plus cher, mais en acheter coûte plus ; le fret vrac paie un peu moins. Plus de pirates dans le golfe d\'Aden et le golfe de Guinée pendant deux mois.',
        asks: [{ ...THIRST.cereales, n: 1 }, rng.chance(0.5) ? { ...THIRST.cafe_cacao, or: THIRST.fruits } : THIRST.fruits] };
    },
    after: { days: [60, 120], text: 'Les pluies sont revenues : les prochaines récoltes s\'annoncent normales.' },
    // Pénurie : des villes lancent des appels d'offres (dans la limite des opportunités ouvertes). Une sécheresse en demande un de
    // céréales et un autre (run) ; le grain qui se fait rare (cause), deux de céréales.
    asks: [{ ...THIRST.cereales, n: 2 }],
  },
  {
    id: 'chine_relance', weight: 2,
    run(state, rng) {
      state.market.world.minerai *= rng.range(1.12, 1.3); state.market.world.charbon *= rng.range(1.08, 1.2);
      state.market.freight.vrac *= rng.range(1.12, 1.3);
      return { title: 'Plan de relance en Asie', text: 'Les aciéries tournent à plein : minerai, charbon et fret vrac s\'envolent.', you: 'fret vrac bien mieux payé ; le minerai et le charbon à bord se revendent plus cher.' };
    },
  },
  {
    id: 'chine_ralenti', weight: 2,
    run(state, rng) {
      state.market.world.minerai *= rng.range(0.75, 0.88); state.market.world.charbon *= rng.range(0.82, 0.92);
      state.market.freight.vrac *= rng.range(0.8, 0.9);
      return { title: 'Ralentissement industriel', text: 'La demande d\'acier recule : le minerai et le fret vrac baissent.', you: 'fret vrac moins payé ; le minerai et le charbon valent moins.' };
    },
  },
  {
    id: 'acier', weight: 2,
    run(state, rng, cause = null) {
      state.market.world.acier *= rng.range(1.15, 1.3);
      return { title: 'Flambée de l\'acier', text: cause ? `L'aciérie de ${portName(cause)} est fermée et l'acier manque : il coûte plus cher, les réparations navales aussi.` : 'L\'acier coûte plus cher : les réparations navales aussi.', you: 'réparer coûte plus cher ; l\'acier à bord se revend mieux.' };
    },
    after: { days: [45, 90], text: 'Le prix de l\'acier se stabilise : les chantiers retrouvent leurs tarifs habituels.' },
    asks: [{ kind: 'tender', good: 'acier', n: 1, why: 'l\'acier manque sur les chantiers', thanks: 'les chantiers ont de nouveau leur acier' }],
  },
  {
    id: 'boom_conteneurs', weight: 2,
    run(state, rng) {
      state.market.freight.conteneurs *= rng.range(1.2, 1.45);
      state.market.freight.divers *= rng.range(1.05, 1.15);
      return { title: 'Ruée sur les conteneurs', text: 'La consommation repart : les taux de fret conteneurs explosent.', you: 'porte-conteneurs bien mieux payés, cargos un peu mieux.' };
    },
  },
  {
    id: 'recession', weight: 1,
    run(state, rng) {
      for (const h of HOLD_TYPES) state.market.freight[h] *= rng.range(0.8, 0.9);
      state.market.cycle -= rng.range(0.15, 0.25);
      state.market.shipIndex *= 0.9;
      state.market.world.manufactures *= 0.92; state.market.world.machines *= 0.92;
      boostPiracy(state, null, PIRACY.recession.k, PIRACY.recession.days); // la misère pousse à la piraterie (choix du propriétaire 2026-12-09)
      return { title: 'Récession mondiale', text: 'Le commerce mondial recule : fret en baisse, navires d\'occasion moins chers.', you: 'fret moins payé partout, mais les navires coûtent moins cher : un moment pour acheter. Les pirates s\'enhardissent partout pendant trois mois.' };
    },
  },
  {
    id: 'surcapacite', weight: 1,
    run(state, rng) {
      state.market.cycle -= rng.range(0.15, 0.3);
      state.market.shipIndex *= 0.93;
      return { title: 'Trop de navires', text: 'Les chantiers livrent à tour de bras : la flotte mondiale dépasse la demande, les taux de fret vont plonger pour longtemps.', you: 'le fret va baisser pendant des mois ; les navires coûtent moins cher.' };
    },
  },
  {
    id: 'reprise', weight: 1,
    run(state, rng) {
      state.market.cycle += rng.range(0.15, 0.3);
      return { title: 'Reprise du commerce mondial', text: 'Les commandes affluent et les navires manquent : les taux de fret repartent à la hausse.', you: 'le fret remonte : le moment de réarmer les navires désarmés.' };
    },
  },
  {
    // Vague de piraterie (choix du propriétaire 2026-12-09) : une zone plus dangereuse, ou une zone endormie qui s'éveille,
    // annoncée avec sa date de fin ; les navires déjà en mer gardent le risque de leur départ (règle n° 1).
    id: 'pirates', weight: 2,
    run(state, rng) {
      const W = PIRACY.wave, days = rng.int(W.days[0], W.days[1]), P = piracyNow(state);
      const calm = PIRACY_ZONES.filter((z) => !quietAt(state, z.id)); // jamais une mer que la marine vient de nettoyer (sim/navy.js)
      const asleep = calm.filter((z) => !zoneOn(z, P)), awake = calm.filter((z) => zoneOn(z, P));
      const wake = asleep.length > 0 && rng.chance(W.wakeShare);
      const z = rng.pick(wake || !awake.length ? asleep : awake);
      const b = boostPiracy(state, [z.id], W.k, days, wake);
      const end = formatDate(b.until, true);
      (state.followUps ??= []).push({ t: b.until, text: `La vague de piraterie retombe : ${z.name} retrouve son calme d'avant.`, ev: 'pirates' });
      const you = 'les routes qui la traversent sont plus exposées (risque affiché avant chaque départ) ; un navire déjà en mer garde le risque de son départ.';
      return wake
        ? { title: 'Vague de piraterie', text: `Des bandes armées écument une mer jusqu'ici tranquille : ${z.name}, jusqu'au ${end}.`, you }
        : { title: 'Vague de piraterie', text: `Les pirates redoublent d'audace : ${z.name}, attaques ${num1(W.k)} fois plus fréquentes jusqu'au ${end}.`, you };
    },
  },
  {
    id: 'suez_ferme', weight: 1,
    possible: (state) => !state.canals.suez?.closed,
    run(state, rng) {
      const days = rng.int(6, 28);
      const why = rng.pick(Object.keys(SUEZ_CAUSES));
      const cause = closeSuez(state, days, why);
      return { title: 'Canal de Suez fermé', text: `Le canal de Suez est fermé pour environ ${days} jours (${cause}). Les navires qui l'atteignent devront attendre, les autres passeront par le cap de Bonne-Espérance.`, variant: why === 'tensions' ? 'tension' : null, you: 'vos navires pour Suez attendent ou font le tour par le Cap (plus long, plus de carburant) ; fret pétrolier et conteneurs un peu mieux payé.' };
    },
  },
  {
    id: 'panama_secheresse', weight: 1,
    possible: (state) => !state.canals.panama,
    run(state, rng) {
      const days = rng.int(30, 90);
      const limit = rng.pick([10.5, 11, 11.5, 12]);
      state.canals.panama = { draftLimit: limit, until: state.t + days * D };
      const deep = state.ships.some((s) => state.companies[s.owner].human && shipDraft(s) > limit); // l'un des vôtres ne passe plus
      return { title: 'Sécheresse à Panama', text: `Le lac Gatún est trop bas : le canal de Panama n'accepte plus que les navires de moins de ${String(limit).replace('.', ',')} m de tirant d'eau pendant environ ${days} jours.`, you: deep ? `vos navires de plus de ${String(limit).replace('.', ',')} m de tirant d'eau font le détour par le cap Horn ou par Suez.` : 'rien ne change pour vos navires d\'aujourd\'hui, assez légers pour passer.' };
    },
  },
  ...Object.keys(CRISES).map(crisisEvent), // prix instables : cinq guerres commerciales et l'hiver incertain
  {
    id: 'greve', weight: 2,
    run(state, rng) {
      const p = rng.pick(PORT_IDS.filter((x) => !(state.strikes[x] > state.t)));
      const days = rng.int(4, 14);
      state.strikes[p] = state.t + days * D;
      return { title: `Grève à ${portName(p)}`, text: `Les dockers de ${portName(p)} sont en grève pour environ ${days} jours : chargements et déchargements suspendus.`, you: `rien ne se charge ni ne se décharge à ${portName(p)} : évitez d'y aller, ou attendez à quai.` };
    },
  },
];

// Marée noire d'un pétrolier étranger (choix du propriétaire) : environ une fois tous les quatre ans, près d'un port
// de côte fragile pris au hasard (non gelé). Aucune compagnie du jeu n'est en faute : le port reste ouvert (seul le
// pollueur est sanctionné, choix du propriétaire 2026-12-01) et personne ne perd de vertu ; la nouvelle rappelle la
// règle aux armateurs de pétroliers. Tirée à part chaque jour, une fois passés les
// six mois de mémoire (EVENT_MEMORY.repeat), pour s'ajouter aux autres événements sans les raréfier : 180 jours +
// 1 280 en moyenne, environ quatre ans.
export const OUTSIDE_SPILL = { perDay: 1 / 1280 };
const spillPorts = (state) => PORT_IDS.filter((p) => isFragile(p) && iceOpen(state, p));
const OUTSIDE_SPILL_EVENT = {
  id: 'maree_noire',
  possible: (state) => spillPorts(state).length > 0,
  run(state, rng) {
    const p = rng.pick(spillPorts(state));
    return { variant: 'etranger', title: `Marée noire près de ${portName(p)}`, text: `Un pétrolier étranger s'est échoué : sa cargaison souille la côte (${PORTS[p].fragile}). Le port reste ouvert : seul le pollueur est sanctionné.`, you: 'le port vous reste ouvert ; si l\'un de vos pétroliers causait une marée noire sur une côte fragile, la ville le fermerait un an à vos pétroliers sans coque renforcée.' };
  },
};

// Un récif blanchit (choix du propriétaire, 2026-12-23), environ tous les trois ans : une vague de chaleur, ou un pétrolier
// étranger qui s'y échoue. Personne n'est puni ; n'importe quelle compagnie peut le replanter (sim/reefs.js). Tiré à part,
// comme la marée noire, avec les mêmes six mois de mémoire.
const healthyReefs = (state) => REEFS.filter((z) => !state.reefs[z.id]);
const REEF_EVENT = {
  id: 'recif',
  possible: (state) => healthyReefs(state).length > 0,
  run(state, rng) {
    const z = rng.pick(healthyReefs(state)), heat = rng.chance(REEF.heat);
    hurtReef(state, z.id, heat ? 'chaleur' : 'etranger');
    return {
      reef: z.id, variant: heat ? 'chaleur' : 'etranger', title: `Un récif blanchit : ${z.name}`,
      text: heat ? `L'eau trop chaude fait mourir les coraux. Le récif restera gris ${REEF.years} ans si personne ne le replante.` : `Un pétrolier étranger s'est échoué sur les coraux. Le récif restera gris ${REEF.years} ans si personne ne le replante.`,
      you: `la première compagnie qui le replante gagne de la vertu : ${money(REEF.pay)}, ou un chargement de jeunes coraux par la mer.`,
    };
  },
};

// Fermeture du canal de Suez : la cause annoncée, puis la réouverture qui va avec.
export const SUEZ_CAUSES = {
  echoue: ['un porte-conteneurs échoué en travers du chenal', 'Le porte-conteneurs échoué a été dégagé : le canal de Suez est rouvert à la navigation.'],
  tensions: ['des tensions militaires en mer Rouge', 'Les tensions en mer Rouge retombent : le canal de Suez est rouvert à la navigation.'],
  accident: ['un accident dans le chenal', 'Le chenal est dégagé après l\'accident : le canal de Suez est rouvert à la navigation.'],
};

// Ferme le canal de Suez pour `days` jours (événement du monde, ou grosse affaire des milices : sim/bigjob.js) : fret
// pétrolier et conteneurs un peu mieux payé ; la réouverture finira la même histoire (why). Rend la cause, pour le texte.
export function closeSuez(state, days, why) {
  state.canals.suez = { closed: true, until: Math.max(state.canals.suez?.until || 0, state.t + days * D), why };
  state.market.freight.liquide = clamp(state.market.freight.liquide * 1.12, FREIGHT_MIN, FREIGHT_MAX);
  state.market.freight.conteneurs = clamp(state.market.freight.conteneurs * 1.1, FREIGHT_MIN, FREIGHT_MAX);
  return SUEZ_CAUSES[why][0];
}
// Brut volé écoulé sous le manteau (grosse affaire, sim/bigjob.js) : le fret pétrolier tombe d'un coup (× k) pendant
// `days` jours. Le marché en reprend de lui-même une partie chaque jour (FREIGHT_REVERT) ; la fin rend le reste.
export function oilGlut(state, days, k) {
  state.market.freight.liquide = clamp(state.market.freight.liquide * k, FREIGHT_MIN, FREIGHT_MAX);
  state.oilGlut = { since: state.t, until: state.t + days * D, k };
}
function endOilGlut(state) {
  const g = state.oilGlut;
  if (!g || g.until > state.t) return;
  state.oilGlut = null;
  const left = Math.pow(1 - 1 / FREIGHT_REVERT, (g.until - g.since) / D); // part de la baisse que le marché n'a pas encore reprise
  state.market.freight.liquide = clamp(state.market.freight.liquide * Math.pow(1 / g.k, left), FREIGHT_MIN, FREIGHT_MAX);
  news(state, 'Le brut volé est écoulé : le fret pétrolier retrouve son niveau.', { kind: 'event', topic: 'end' });
}

// spawn(asks) : les opportunités qu'un événement amène (trade.js eventOpps), rend leurs ports.
export function dailyEvents(state, rng, spawn = null) {
  // Fin des événements durables.
  for (const [c, ev] of Object.entries(state.canals)) {
    if (ev && ev.until <= state.t) {
      delete state.canals[c];
      news(state, c === 'suez' ? SUEZ_CAUSES[ev.why]?.[1] || 'Le canal de Suez est rouvert à la navigation.' : 'Les pluies ont remonté le lac Gatún : le canal de Panama retrouve son tirant d\'eau normal.', { kind: 'event', topic: 'end' });
    }
  }
  // Fins d'histoires annoncées (`after` des événements).
  for (const f of (state.followUps || []).filter((x) => x.t <= state.t)) news(state, f.text, { kind: 'event', topic: 'end', ev: f.ev });
  state.followUps = (state.followUps || []).filter((x) => x.t > state.t);
  for (const [p, until] of Object.entries(state.strikes)) {
    if (until <= state.t) { delete state.strikes[p]; news(state, `Fin de la grève à ${portName(p)}.`, { kind: 'event', topic: 'end' }); }
  }
  endOilGlut(state); // fin du brut volé (grosse affaire)
  // Fin de la crise du raffinage.
  if (state.oilCrisis && !state.oilCrisis.ended && state.oilCrisis.until <= state.t) {
    state.oilCrisis.ended = true;
    news(state, 'Fin de la crise du raffinage : les raffineries redémarrent, les contrats de pétrole reviennent.', { kind: 'event', topic: 'end' });
  }
  // Un nouvel événement environ tous les mois (WORLD_EVENT), et à part la marée noire d'un pétrolier étranger et le récif qui blanchit.
  let ev = null, cause = null, drawn = false;
  if (!recentlyBlocked(state, OUTSIDE_SPILL_EVENT) && OUTSIDE_SPILL_EVENT.possible(state) && rng.chance(OUTSIDE_SPILL.perDay)) ev = OUTSIDE_SPILL_EVENT;
  else if (!recentlyBlocked(state, REEF_EVENT) && REEF_EVENT.possible(state) && rng.chance(REEF.perDay)) ev = REEF_EVENT;
  else drawn = rng.chance(WORLD_EVENT.perDay);
  if (drawn) {
    // Une activité fermée (sim/sequels.js) : le manque se sent dans le monde entier, à la place du prochain événement tiré.
    const owed = state.sequels.world.find((w) => !recentlyBlocked(state, { id: w.ev }));
    if (owed) { state.sequels.world = state.sequels.world.filter((w) => w !== owed); ev = EVENTS.find((e) => e.id === owed.ev); cause = owed.port; }
    const list = ev ? [] : EVENTS.filter((e) => (!e.possible || e.possible(state)) && !recentlyBlocked(state, e));
    if (list.length) ev = rng.weighted(list.map((e) => [e, e.weight]));
  }
  if (ev) {
    const r = ev.run(state, rng, cause);
    (state.lastEvents ??= {})[ev.id] = state.t;
    // « Pour vous » : ce que l'événement change pour un armateur, et les opportunités qu'il amène.
    const asks = r.asks || ev.asks;
    const ports = asks && spawn ? spawn(r.why ? asks.map((a) => ({ ...a, why: r.why })) : asks) : [];
    // Un coup dur ou une embellie bouscule l'ordre des mers, en Équilibre seulement (sim/order.js ORDER.world).
    const pushed = worldPush(state, ev.id, r.variant);
    if (pushed) r.you = `${r.you} ${pushed < 0 ? 'Le cap moral recule un peu.' : 'Le cap moral se raffermit un peu.'}`;
    if (ports.length) r.you = `${r.you} ${asks[0].kind === 'tender' ? `Appels d'offres : ${ports.map(portName).join(', ')}.` : `Lots soldés : ${ports.map(portName).join(', ')}.`}`;
    if (ev.after) state.followUps.push({ t: Math.round(state.t + rng.int(ev.after.days[0], ev.after.days[1]) * D), text: r.after || ev.after.text, ev: ev.id });
    for (const h of HOLD_TYPES) state.market.freight[h] = clamp(state.market.freight[h], FREIGHT_MIN, FREIGHT_MAX);
    state.market.cycle = clamp(state.market.cycle, -0.45, 0.45);
    news(state, r.you ? `${r.title} — ${r.text} Pour vous : ${r.you}` : `${r.title} — ${r.text}`, { kind: 'event', ev: ev.id });
    return { ...r, id: ev.id }; // l'identifiant choisit l'illustration de l'événement
  }
  return null;
}

// ---------- Météo ----------
// Zones de formation des tempêtes : saison (mois 0-11), position, force (Beaufort),
// vitesse de déplacement (nœuds, vers l'est et vers le nord), probabilité par jour.
const ZONES = [
  { name: 'Tempête d\'hiver', months: [9, 10, 11, 0, 1, 2], lat: [42, 58], lon: [-50, -15], force: [8, 11], ve: [12, 25], vn: [-3, 6], radius: [300, 600], life: [3, 7], rate: 0.14 },
  { name: 'Coup de vent', months: [9, 10, 11, 0, 1, 2], lat: [52, 60], lon: [-5, 8], force: [8, 10], ve: [8, 18], vn: [-3, 3], radius: [180, 320], life: [2, 4], rate: 0.06 },
  { name: 'Ouragan', months: [5, 6, 7, 8, 9, 10], lat: [12, 20], lon: [-58, -35], force: [10, 12], ve: [-14, -8], vn: [2, 6], recurve: true, radius: [200, 420], life: [6, 12], rate: 0.06 },
  // Ouragans nés dans l'ouest des Caraïbes (août à octobre, choix du propriétaire 2026-12-14) : ceux de l'Atlantique
  // remontent vers le nord avant le golfe du Mexique ; ceux-ci y vont, et ferment Houston environ tous les deux ou trois ans.
  { name: 'Ouragan', months: [7, 8, 9], lat: [14, 22], lon: [-86, -68], force: [10, 12], ve: [-9, -4], vn: [2, 5], recurve: true, radius: [180, 350], life: [4, 8], rate: 0.035 },
  { name: 'Typhon', months: [5, 6, 7, 8, 9, 10, 11], lat: [9, 20], lon: [128, 150], force: [10, 12], ve: [-12, -6], vn: [3, 7], recurve: true, radius: [220, 450], life: [6, 11], rate: 0.08 },
  { name: 'Cyclone', months: [3, 4, 5, 9, 10, 11], lat: [10, 17], lon: [84, 92], force: [9, 12], ve: [-4, 3], vn: [3, 7], radius: [180, 350], life: [4, 7], rate: 0.035 },
  { name: 'Cyclone', months: [10, 11, 0, 1, 2, 3], lat: [-20, -10], lon: [55, 95], force: [9, 12], ve: [-10, -4], vn: [-6, -2], recurve: true, radius: [200, 400], life: [5, 10], rate: 0.06 },
  { name: 'Quarantièmes rugissants', months: null, lat: [-52, -40], lon: [-180, 180], force: [8, 10], ve: [15, 28], vn: [-2, 2], radius: [300, 650], life: [3, 6], rate: 0.2 },
  { name: 'Tempête du Pacifique', months: [9, 10, 11, 0, 1, 2], lat: [38, 52], lon: [150, 215], force: [8, 11], ve: [14, 26], vn: [-2, 5], radius: [300, 600], life: [3, 7], rate: 0.1 },
  { name: 'Mistral', months: [10, 11, 0, 1, 2, 3], lat: [38, 43], lon: [3, 9], force: [7, 9], ve: [2, 6], vn: [-4, -1], radius: [120, 220], life: [2, 4], rate: 0.05 },
  { name: 'Tempête du Cap', months: [4, 5, 6, 7, 8], lat: [-38, -33], lon: [14, 30], force: [8, 10], ve: [12, 20], vn: [-2, 2], radius: [200, 350], life: [2, 4], rate: 0.05 },
];

export function dailyStorms(state, rng) {
  state.storms = state.storms.filter((s) => s.until > state.t);
  const month = monthOf(state.t);
  for (const z of ZONES) {
    if (z.months && !z.months.includes(month)) continue;
    if (!rng.chance(z.rate)) continue;
    const lat = rng.range(...z.lat);
    state.storms.push({
      id: state.nextId++, name: z.name, lat, lon: rng.range(...z.lon),
      ve: rng.range(...z.ve), vn: rng.range(...z.vn), recurve: !!z.recurve,
      radius: Math.round(rng.range(...z.radius)), force: rng.int(...z.force),
      born: state.t, until: state.t + Math.round(rng.range(...z.life) * D),
    });
  }
}

const TROPICAL_LAT = 35;
// Cyclones tropicaux (ouragan, typhon, cyclone) : ceux qui ferment des ports et que l'on contourne (sim/hurricanes.js).
export const isTropical = (s) => /^(Ouragan|Typhon|Cyclone)/.test(s.name);
// Une heure de route d'une tempête (moveStorms, et les prévisions de sim/hurricanes.js sur une copie).
export function stepStorm(s) {
  s.lat += s.vn / 60;
  s.lon += s.ve / (60 * Math.max(0.2, Math.cos((s.lat * Math.PI) / 180)));
  // Les cyclones tropicaux remontent vers les pôles et repartent vers l'est. Au-delà de 35° de
  // latitude, sur des eaux plus froides, ils perdent un degré de force par jour (jusqu'à 8) : ils
  // n'atteignent plus la force d'une catastrophe (CHARITY.stormForce) à Vladivostok ou à Valdez.
  if (s.recurve) {
    const sign = s.lat >= 0 ? 1 : -1;
    s.vn += sign * 0.02;
    s.ve += 0.03;
    if (Math.abs(s.lat) > TROPICAL_LAT && s.force > 8) s.force = Math.max(8, s.force - 1 / D);
  }
  if (s.lon > 180) s.lon -= 360;
  if (s.lon < -180) s.lon += 360;
}
export function moveStorms(state) {
  for (const s of state.storms) stepStorm(s);
}

// Force du vent (Beaufort) d'une tempête en un point, à l'heure t : montée en puissance les STORM_RAMP premières heures,
// déclin les STORM_RAMP dernières ; 4 hors de son rayon. La carte la montre naître et mourir au même pas (ui/mapstorm.js).
export const STORM_RAMP = 18;
export function stormForceAt(s, lon, lat, t) {
  const d = haversineNm(lon, lat, s.lon, s.lat);
  if (d > s.radius) return 4;
  const life = Math.min(1, (t - s.born) / STORM_RAMP, (s.until - t) / STORM_RAMP);
  return Math.round(4 + (s.force - 4) * (1 - 0.45 * (d / s.radius)) * Math.max(0.3, life));
}
// Force du vent (Beaufort) en un point : 4 par défaut, plus sous une tempête. skip : tempêtes qu'un navire contourne
// (sim/hurricanes.js) : elles ne le touchent pas.
export function weatherAt(state, lon, lat, skip = null) {
  let force = 4, storm = null;
  for (const s of state.storms) {
    if (skip?.has(s.id)) continue;
    const f = stormForceAt(s, lon, lat, state.t);
    if (f > force) { force = f; storm = s; }
  }
  return { force, storm };
}

// ---------- Sanctions levées, sanctions revenues (choix du propriétaire 2026-12-09) ----------
// Quand l'ordre des mers l'emporte (`at` ou plus pendant `months` mois d'affilée, compté le 1er du mois), l'Iran et le
// Venezuela sortent de l'embargo ; si la jauge retombe sous `back`, il revient. Chaque changement est annoncé `notice`
// jours avant (nouvelles, notifications importantes). Ce jour-là, les contrats vers ou depuis ces pays qui attendaient
// preneur sont retirés ; les contrats signés gardent leur statut (règle n° 1, game.js et actions.js lisent c.embargo).
// Les gangs restent, et la victoire de la flotte fantôme compte toujours les quatre pays (data/sanctions.js EMBARGOED).
export const EMBARGO_LIFT = { at: 75, months: 6, back: 40, notice: 30 };
const embargoState = (state) => (state.embargo ??= { lifted: [], high: 0, next: null });
export function embargoMonthly(state) {
  const E = embargoState(state), L = EMBARGO_LIFT, v = orderOf(state);
  if (E.next) return;
  if (!E.lifted.length) {
    E.high = v >= L.at ? E.high + 1 : 0;
    if (E.high < L.months) return;
    E.next = { kind: 'lift', at: state.t + L.notice * D };
    news(state, `Levée des sanctions annoncée — Le cap moral tient depuis ${L.months} mois : l'Iran et le Venezuela sortent de l'embargo le ${formatDate(E.next.at)}. Pour vous : plus de tampon ni d'amende pour y commercer, des marchés ordinaires ; les gangs, eux, restent.`, { kind: 'event' });
  } else if (v < L.back) {
    E.next = { kind: 'back', at: state.t + L.notice * D };
    news(state, `Retour des sanctions annoncé — Le cap moral s'effondre : l'embargo sur l'Iran et le Venezuela revient le ${formatDate(E.next.at)}. Pour vous : après cette date, y commercer marquera vos navires ; les contrats signés avant gardent leurs conditions.`, { kind: 'event' });
  }
}
// Le jour dit : l'embargo change, et l'illustration de l'événement (ui/scenes-world.js, `embargo_leve` / `embargo_retour`).
export function embargoDaily(state) {
  const E = embargoState(state);
  if (!E.next || state.t < E.next.at) return null;
  const lift = E.next.kind === 'lift';
  E.lifted = lift ? [...LIFTABLE] : [];
  E.next = null; E.high = 0;
  setLifted(E.lifted);
  const touched = (c) => LIFTABLE.includes(PORTS[c.from]?.flag) || LIFTABLE.includes(PORTS[c.to]?.flag);
  state.contracts = state.contracts.filter((c) => c.takenBy !== null || !touched(c));
  const r = lift
    ? { id: 'embargo_leve', title: 'Sanctions levées', text: 'L\'Iran et le Venezuela commercent de nouveau librement : leurs ports ne marquent plus les navires.', you: 'Bandar Abbas et Puerto La Cruz deviennent des ports comme les autres pour vos contrats et votre négoce. Les gangs y travaillent toujours.' }
    : { id: 'embargo_retour', title: 'Retour des sanctions', text: 'L\'Iran et le Venezuela sont de nouveau sous embargo.', you: 'Y commercer marque le navire un an ; les contrats signés avant gardent leurs conditions.' };
  news(state, `${r.title} — ${r.text} Pour vous : ${r.you}`, { kind: 'event', ev: r.id });
  return r;
}
