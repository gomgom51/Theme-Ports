// Scènes des événements mondiaux (pétrole, raffineries, récoltes, acier, conteneurs, récession,
// canaux, grèves, piraterie) : même principe que les autres films (scenes.js), sans aucun texte dans l'image.
import { paintPirates } from './piratescene.js';
import { paintBigRefinery, paintBigRecession, paintBigStrike } from './bigevents.js';
import { paintBigOilUp, paintBigSteel, paintBigBoxes, paintBigIdle } from './bigsmall.js';
import { paintBigLift, paintBigBack } from './bigclime.js';
import { paintBigOilDown, paintBigHarvest, paintBigDrought, paintBigSlow, paintBigPatch, paintBigRevival, paintBigCanal, paintBigLock } from './bigrates.js';
import { paintBigAutoWar, paintBigMachineWar, paintBigGoodsWar, paintBigSteelWar, paintBigWoodWar, paintBigWinterSwing } from './bigswing.js';

export const WORLD_SCENES = {
  // Le pétrole s'envole : champ pétrolifère au couchant, chevalets de pompage, torchère.
  oilUp: { title: 'Le pétrole s\'envole', mood: 'bad', still: 6, draw: paintBigOilUp },
  // Surproduction : la même station, un autre jour ; le prix passe sous zéro et le gérant doit payer ses clients.
  oilDown: { title: 'Surproduction pétrolière', mood: 'good', still: 8.4, draw: paintBigOilDown },
  // Raffineries en panne : la nuit, les lumières s'éteignent, une unité brûle, fumée noire.
  refinery: { title: 'Panne de raffineries', mood: 'bad', still: 3.1, draw: paintBigRefinery },
  // Récolte record : la flotte des moissonneuses, puis tout le monde veut le même vraquier.
  harvest: { title: 'Récolte record', mood: 'good', still: 9, draw: paintBigHarvest },
  // Sécheresse : les mêmes moissonneuses pour un seul épi, puis tout le monde veut le même sac.
  drought: { title: 'Sécheresse', mood: 'info', still: 10.4, draw: paintBigDrought },
  // Plan de relance : l'aciérie tourne à plein, le minerai arrive par vraquier.
  steelBoom: { title: 'Plan de relance en Asie', mood: 'good', still: 9.5, draw: paintBigSteel },
  // Ralentissement industriel : un chien dort ; on recule : le parking est vide, toutes les usines aussi.
  steelDown: { title: 'Ralentissement industriel', mood: 'bad', wait: 13, still: 12, draw: paintBigSlow },
  // Flambée de l'acier : la plaque remonte à chaque hausse ; il reste la poêle du cuisinier.
  steelPrice: { title: 'Flambée de l\'acier', mood: 'bad', wait: 12, still: 6.45, draw: paintBigPatch },
  // Ruée sur les conteneurs : le portique décharge sans arrêt, les camions se relaient.
  containers: { title: 'Ruée sur les conteneurs', mood: 'good', still: 5, draw: paintBigBoxes },
  // Récession : pluie, grues relevées, navires désarmés au mouillage.
  recession: { title: 'Récession mondiale', mood: 'bad', still: 5, draw: paintBigRecession },
  // Trop de navires : le chantier lance encore un navire, la rade est déjà pleine.
  overcapacity: { title: 'Trop de navires', mood: 'bad', still: 7, draw: paintBigIdle },
  // Reprise : le téléphone sonne dans la rade endormie, puis c'est le grand départ.
  recovery: { title: 'Reprise du commerce mondial', mood: 'good', still: 9, draw: paintBigRevival },
  // Canal de Suez fermé : un géant en travers qui n'en finit pas de tourner ; variant 'tension' : barrière, et déviation par le Cap.
  suez: { title: 'Canal de Suez fermé', mood: 'bad', still: 6.2, draw: paintBigCanal },
  // Sécheresse à Panama : le navire se pose sur la vase, l'éclusier fait ce qu'il peut.
  panama: { title: 'Sécheresse à Panama', mood: 'bad', still: 8, draw: paintBigLock },
  // Grève : portiques à l'arrêt, piquet de dockers et pancartes, baril qui brûle.
  strike: { title: 'Grève sur les quais', mood: 'bad', still: 6, draw: paintBigStrike },
  // Prix instables (CRISES, sim/events.js) : cinq guerres commerciales, un film par marchandise ; le douanier change son chiffre, tout repart dans l'autre sens.
  // La file s'arrête, et tout le monde klaxonne (son du propriétaire, 2026-12-31).
  autoWar: { title: 'Guerre commerciale de l\'automobile', mood: 'info', wait: 11, still: 8, cue: ['embouteillage', 2.6, 0.7], draw: paintBigAutoWar },
  machineWar: { title: 'Guerre commerciale des machines', mood: 'info', wait: 11, still: 9, draw: paintBigMachineWar },
  goodsWar: { title: 'Guerre commerciale des biens manufacturés', mood: 'info', wait: 11, still: 9, draw: paintBigGoodsWar },
  steelWar: { title: 'Guerre commerciale de l\'acier', mood: 'info', wait: 11.5, still: 9, draw: paintBigSteelWar },
  woodWar: { title: 'Guerre commerciale du bois', mood: 'info', wait: 13.6, still: 13.5, draw: paintBigWoodWar },
  // Hiver incertain : l'ours blanc et son bouton, le froid, le chaud, le froid.
  winterSwing: { title: 'Hiver incertain', mood: 'info', wait: 13, still: 10.2, draw: paintBigWinterSwing },
  // Sanctions levées : le contrôleur remet sa casquette et rouvre la barrière ; retour des sanctions : tout se referme.
  embargoLift: { title: 'Sanctions levées', mood: 'good', still: 8, draw: paintBigLift },
  embargoBack: { title: 'Retour des sanctions', mood: 'bad', still: 8, draw: paintBigBack },
  // Vague de piraterie (ui/piratescene.js) : la vigie, la vague et ceux qui la surfent, puis la bande qui fête son butin au couchant, en
  // ombres chinoises, avec sa chanson. variant : 'plage' ou 'ponton', sinon l'un des deux au hasard.
  pirates: { title: 'Vague de piraterie', mood: 'bad', still: 5.4, draw(g, t, o) { paintPirates(g, t, { view: o.variant }); } },
};

// Quelle scène pour quel événement mondial (identifiants de sim/events.js).
export const EVENT_SCENES = {
  petrole_hausse: 'oilUp', petrole_baisse: 'oilDown', raffinerie: 'refinery', crise_raffinage: 'refinery',
  recolte_record: 'harvest', secheresse: 'drought',
  chine_relance: 'steelBoom', chine_ralenti: 'steelDown', acier: 'steelPrice',
  boom_conteneurs: 'containers', recession: 'recession', surcapacite: 'overcapacity', reprise: 'recovery',
  suez_ferme: 'suez', panama_secheresse: 'panama', greve: 'strike', maree_noire: 'pollution',
  recif_etranger: 'pollution', // récif blanchi par un pétrolier étranger ; par une vague de chaleur : pas de film, un message (ui/notes-world.js)
  pirates: 'pirates', // vague de piraterie (sim/events.js)
  guerre_automobile: 'autoWar', guerre_machines: 'machineWar', guerre_manufactures: 'goodsWar', guerre_acier: 'steelWar', guerre_bois: 'woodWar', hiver_incertain: 'winterSwing', // les prix instables (CRISES, sim/events.js)
  brut_vole: 'oilDown', // grosse affaire de l'ombre (sim/bigjob.js) : le fret pétrolier tombe
  embargo_leve: 'embargoLift', embargo_retour: 'embargoBack', // l'ordre des mers lève ou rétablit les sanctions (sim/events.js)
};
// Les événements qui changent la partie de tout le monde (les taux de fret partout, une route fermée, un commerce interdit ou
// rouvert, les pirates) : leur film s'ouvre au milieu et arrête le temps (choix du propriétaire, 2026-12-25 : « pirate wave… »).
// Les autres (un prix qui bouge, un port en grève, une côte salie) passent dans le petit écran (ui/smallfilm.js).
export const BIG_EVENTS = new Set(['pirates', 'recession', 'surcapacite', 'reprise', 'crise_raffinage', 'suez_ferme', 'panama_secheresse', 'embargo_leve', 'embargo_retour']);
