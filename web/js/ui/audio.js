// Gestion du son : ambiance du port (écran d'accueil), ambiance marine (en jeu) et
// bruitages liés aux actions. Le son démarre au premier toucher ou clic, comme
// l'exigent les navigateurs.
import { eggFor, voiceEggFor } from '../data/eggs.js';
import { eggDue } from './eggs.js';
import { getLang } from '../i18n.js';
import { HOME } from '../sim/home.js';
import * as S from './sounds.js';
import { gull, gullRested, loadGulls, GULLS } from './gulls.js';
import { SHIP_TYPES } from '../data/ships.js';
import { unlockTracks } from './profile.js';
import { KEYS, readJSON, writeJSON } from './storage.js';

// Musiques facultatives (à déposer dans web/musique/, voir docs/musique-suno.md).
// Pendant la partie, deux thèmes par standing de la compagnie (niveau1 puis niveau1b,
// … niveau4b ; le niveau 5 n'en a qu'un, avec ses reprises), du vieux chant de marins à la musique de multinationale, et niveau0 quand
// la compagnie a perdu de l'argent (valeur nette sous 5 M$). Sans la seconde chanson d'un
// niveau, la première continue ; jeu.mp3 en secours.
// Les chansons de la partie passent à tour de rôle (choix du propriétaire, 2026-12-27 ; gameSong) : une fois à la seconde
// chanson d'un niveau, elle et la première. Une autre version d'une chanson (reprise ou suite faite avec Suno) porte `of`, la
// chanson dont elle vient, et passe partout où celle-ci passe. Pour en ajouter une : son fichier (niveau1-2.mp3), sa ligne ici
// (tier1v2) et sa ligne au juke-box (jukebox.js).
const TRACKS = {
  title: { src: 'musique/accueil.mp3', volume: 0.45, loop: true },
  game: { src: 'musique/jeu.mp3', volume: 0.22, loop: true },
  end: { src: 'musique/victoire.mp3', volume: 0.45, loop: false }, // fin sans victoire (date limite) : « Au soleil couchant », −14,3 LUFS
  // Chanson de fin propre à une victoire (END_SONGS dans jukebox.js), à la place de victoire.mp3.
  endDomination: { src: 'musique/victoire-domination.mp3', volume: 0.5, loop: false }, // « Hissez le pavillon », chœur de marins, −15,5 LUFS
  endReputation: { src: 'musique/victoire-respect.mp3', volume: 0.5, loop: false }, // « Les ports vous saluent », −15,3 LUFS
  endLegend: { src: 'musique/victoire-legende.mp3', volume: 0.5, loop: false }, // « On chantera votre nom », −15,0 LUFS
  endShadow: { src: 'musique/victoire-ombre.mp3', volume: 0.43, loop: false }, // « Ni foi ni loi », enregistrée plus fort (−14,1 LUFS)
  endLost: { src: 'musique/defaite.mp3', volume: 0.45, loop: false }, // partie perdue : « Le quai désert », −14,5 LUFS
  credits: { src: 'musique/generique.mp3', volume: 0.47, loop: true }, // générique de fin : « Port d'attache »
  tier0: { src: 'musique/niveau0.mp3', volume: 0.22, loop: true },
  tier1: { src: 'musique/niveau1.mp3', volume: 0.22, loop: true },
  tier2: { src: 'musique/niveau2.mp3', volume: 0.22, loop: true },
  tier3: { src: 'musique/niveau3.mp3', volume: 0.22, loop: true },
  tier4: { src: 'musique/niveau4.mp3', volume: 0.195, loop: true }, // « De port en port », −15,2 LUFS
  tier5: { src: 'musique/niveau5.mp3', volume: 0.22, loop: true },
  tier1b: { src: 'musique/niveau1b.mp3', volume: 0.22, loop: true },
  tier2b: { src: 'musique/niveau2b.mp3', volume: 0.22, loop: true },
  tier3b: { src: 'musique/niveau3b.mp3', volume: 0.22, loop: true },
  tier4b: { src: 'musique/niveau4b.mp3', volume: 0.22, loop: true },
  // Autres versions (reprises faites avec Suno par l'auteur), au niveau de l'original.
  tier1v2: { src: 'musique/niveau1-2.mp3', volume: 0.25, loop: true, of: 'tier1' }, // « The Sailor's Lullaby », 2 min 19, −16,4 LUFS
  tier1v3: { src: 'musique/niveau1-3.mp3', volume: 0.23, loop: true, of: 'tier1' }, // « Haul, My Hearts », chantée en anglais, 2 min 38, −15,8 LUFS
  tier1v4: { src: 'musique/niveau1-4.mp3', volume: 0.235, loop: true, of: 'tier1' }, // « Mon rafiot », chantée en français, 2 min, −15,9 LUFS
  tier1bv2: { src: 'musique/niveau1b-2.mp3', volume: 0.26, loop: true, of: 'tier1b' }, // « Empty Harbour Tavern », à la guitare, 2 min 34, −16,2 LUFS
  tier2v2: { src: 'musique/niveau2-2.mp3', volume: 0.225, loop: true, of: 'tier2' }, // « Dawn Departure », 2 min 34, −15,2 LUFS
  tier2bv2: { src: 'musique/niveau2b-2.mp3', volume: 0.22, loop: true, of: 'tier2b' }, // « Fresh Air Jig », 2 min, −15,3 LUFS
  tier3v2: { src: 'musique/niveau3-2.mp3', volume: 0.235, loop: true, of: 'tier3' }, // « Sunset Quay Jig », proche de l'original, 3 min 28, −15,5 LUFS
  tier3v3: { src: 'musique/niveau3-3.mp3', volume: 0.235, loop: true, of: 'tier3' }, // « Brass Swells of the Highlands », proche aussi, 3 min 49, −15,4 LUFS
  tier3v4: { src: 'musique/niveau3-4.mp3', volume: 0.235, loop: true, of: 'tier3' }, // « Minor to Major », la plus différente pour l'auteur, 3 min 53, −15,5 LUFS
  tier3bv2: { src: 'musique/niveau3b-2.mp3', volume: 0.245, loop: true, of: 'tier3b' }, // « Sunset Harbour Jig », proche de l'original, 3 min 10, −15,6 LUFS
  tier3bv3: { src: 'musique/niveau3b-3.mp3', volume: 0.22, loop: true, of: 'tier3b' }, // « Rise of the Valley (live) », 3 min 20, −14,7 LUFS
  tier3bv4: { src: 'musique/niveau3b-4.mp3', volume: 0.255, loop: true, of: 'tier3b' }, // « Rise of the Valley », plus loin de l'original, 2 min 53, −15,9 LUFS
  tier4v2: { src: 'musique/niveau4-2.mp3', volume: 0.195, loop: true, of: 'tier4' }, // « Escale aux Caraïbes », calypso, 3 min 06, −15,1 LUFS
  tier4bv2: { src: 'musique/niveau4b-2.mp3', volume: 0.235, loop: true, of: 'tier4b' }, // « Luminous Horizon », reprise de l'ancienne chanson du niveau 4, 2 min 54, −16,8 LUFS
  // Reprises de « Harbour at Dawn » : « Fleet at Sunrise », orchestre celtique (3 min 13, −16,6 LUFS, et sa seconde prise, −16,3 LUFS), et
  // « Yacht Departure », rumba méditerranéenne (3 min 12, −16,4 LUFS).
  tier5v2: { src: 'musique/niveau5-2.mp3', volume: 0.225, loop: true, of: 'tier5' },
  tier5v3: { src: 'musique/niveau5-3.mp3', volume: 0.22, loop: true, of: 'tier5' },
  tier5v4: { src: 'musique/niveau5-4.mp3', volume: 0.22, loop: true, of: 'tier5' },
  // Thèmes de situation (prioritaires sur le niveau quand le fichier existe) : une victoire en vue
  // (75 % du chemin), l'ordre des mers effondré, la liste noire, ou un concurrent sur le point de gagner.
  // « Armada al Viento », deux flamencos du même style à tour de rôle (Suno, faits par l'auteur) : 3 min 45 (−15,6 LUFS) et 3 min 04 (−15,4 LUFS).
  domination: { src: 'musique/domination.mp3', volume: 0.225, loop: true },
  dominationv2: { src: 'musique/domination-2.mp3', volume: 0.22, loop: true, of: 'domination' },
  reputation: { src: 'musique/respect.mp3', volume: 0.24, loop: true },
  legend: { src: 'musique/legende.mp3', volume: 0.24, loop: true },
  shadow: { src: 'musique/ombre.mp3', volume: 0.24, loop: true },
  blacklist: { src: 'musique/liste-noire.mp3', volume: 0.28, loop: true }, // enregistrée un peu moins fort (−17 LUFS)
  blacklistb: { src: 'musique/liste-noireb.mp3', volume: 0.24, loop: true }, // seconde chanson, après deux ans sur la liste
  // Sur la liste noire, une chanson selon le bureau (SHADOW_OFFICE_SONGS, jukebox.js), faites par l'auteur avec Suno, au niveau de « Pavillon noir ».
  // Niveau 2 : « Liaison secrète », rebétiko, 3 min 13, −14,5 LUFS.
  blacklist2: { src: 'musique/liste-noire-niveau2.mp3', volume: 0.21, loop: true },
  // Niveau 3 : « La Negociación », deux tangos du même style à tour de rôle, 2 min 47 (−17,1 LUFS) et 2 min (−17,6 LUFS).
  blacklist3: { src: 'musique/liste-noire-niveau3.mp3', volume: 0.285, loop: true },
  blacklist3b: { src: 'musique/liste-noire-niveau3b.mp3', volume: 0.3, loop: true, of: 'blacklist3' },
  menace: { src: 'musique/menace.mp3', volume: 0.21, loop: true }, // enregistrée un peu plus fort (−14,5 LUFS)
  // L'ordre des mers sous LAWLESS_SONG_ORDER (jukebox.js) : « The Harbour March » (Suno, faite par l'auteur), −16,4 LUFS.
  lawless: { src: 'musique/sans-loi.mp3', volume: 0.27, loop: true }, // au niveau de « La flotte fantôme » (ombre, −15,4 LUFS à 0,24)
  // Chanson d'une scène (SCENE_SONGS) : jouée une fois en entier à la place de la musique de la partie.
  pirates: { src: 'musique/pirates.mp3', volume: 0.7, loop: false }, // « Toast Beneath the Moon », −21 LUFS
  // La quatrième étoile d'un gang en Corée du Nord (le tatouage, bigmade.js, coupé sur ses temps) : « The Solemn Vow »
  // (Suno, faite par l'auteur), 14,7 s, −16,1 LUFS : au niveau de la fête des pirates.
  familyKP: { src: 'musique/etoile-coree.mp3', volume: 0.4, loop: false },
  // La même en Russie (l'anneau au loup) : « The Brother's Oath » (Suno, faite par l'auteur), 18,8 s, −17,3 LUFS.
  familyRU: { src: 'musique/etoile-russe.mp3', volume: 0.46, loop: false },
  // En Iran (le sang sur la voile) : « Ceremonial Resolve » (Suno, faite par l'auteur), 17,6 s, −16,3 LUFS.
  familyIR: { src: 'musique/etoile-iran.mp3', volume: 0.41, loop: false },
  // Au Venezuela (le jaguar dans le soleil) : « Dawn Call » (Suno, faite par l'auteur), 17,6 s, −15,6 LUFS.
  familyVE: { src: 'musique/etoile-venezuela.mp3', volume: 0.38, loop: false },
  // On prend une affaire noire (darkSong, ui/dark.js) : « The Ring and the Star » (Suno, faite par l'auteur), 1 min 49, −15,6 LUFS :
  // jouée une fois en entier par-dessus la partie, un peu plus bas que les chansons de scène.
  darkJob: { src: 'musique/affaire-noire.mp3', volume: 0.3, loop: false },
  // Chanson d'un nom (œuf de Pâques « Grand Taurus », data/eggs.js `song`) : jouée une fois de même, au baptême.
  levelUp: { src: 'musique/level-up.mp3', volume: 0.37, loop: false }, // « Level Up » (Suno, faite par l'auteur), −15,6 LUFS : au niveau de la fête des pirates
  // « Le Grand Pavois », valse de gala du salon naval (cérémonie du 1er janvier, ui/salon.js), faite par l'auteur avec Suno
  // (−14,3 LUFS, 46,8 s, gardée entière). L'ouverture (roulement, envolée) une fois, puis, tant que la cérémonie est tenue
  // (playSong(…, { hold: true })), la valse tourne de `loopEnd` à `loopTo` (28 mesures, sur le temps) ; à la parade
  // (songFinale), saut à `finaleAt` : le final et la foule qui acclame, une fois, puis le silence jusqu'à releaseSong.
  // Points mesurés sur les mesures (0,932 s), pas écoutés. Sans fichier, la musique de la partie continue.
  salon: { src: 'musique/salon.mp3', volume: 0.45, loop: false, loopTo: 11.26, loopEnd: 37.36, finaleAt: 37.36 },
  // L'annonce du Trident des Sept Mers, le 1er juin (ui/challenge.js) : « Harbour at Dawn » (Suno, faite par l'auteur, −17,1 LUFS),
  // ralentie d'un dixième sans changer de note, que le film suit ; la première année entière (43,1 s), ensuite la même coupée (21,5 s).
  trident: { src: 'musique/trident.mp3', volume: 0.44, loop: false },
  tridentYear: { src: 'musique/trident-court.mp3', volume: 0.44, loop: false },
  // La nuit du Trident, le 15 septembre (tridentEvening, ui/challenge.js) : « A Moment of Triumph » (Suno, faite par l'auteur, −16,9 LUFS,
  // 40,7 s). Une seule chanson pour toute la soirée : chaque film y a sa place (cueSong) ; sous une carte, elle boucle de `loopEnd` à `loopTo`.
  tridentNight: { src: 'musique/trident-soiree.mp3', volume: 0.44, loop: false, loopTo: 13.01, loopEnd: 29.12 },
};
// Scènes qui ont leur chanson : elle prend la place de la musique jusqu'à sa fin, puis la rend à la partie
// (choix du propriétaire, 2026-12-09), même si la scène est fermée avant. Musique coupée : pas de chanson.
// « scène:variante » : la chanson d'une seule variante (la quatrième étoile, une par pays, son choix du 2026-12-23) ;
// sans musique, elle garde le projecteur des autres.
const SCENE_SONGS = { pirates: 'pirates', 'gangLevel:KP-4': 'familyKP', 'gangLevel:RU-4': 'familyRU', 'gangLevel:IR-4': 'familyIR', 'gangLevel:VE-4': 'familyVE' };

// Les chansons de fin et celle du générique passent toujours, même musique coupée (choix du propriétaire, 2026-12-31 ; musicOn). La musique
// coupée, elles suivent son dernier réglage, mais jamais plus bas que ceci : son curseur tiré à zéro laisse derrière lui le dernier cran, 5 %, qui ne s'entend pas.
const ALWAYS_PLAYED = new Set(['end', 'credits']);
const END_SONG_LEVEL = 0.5;

// Seconde chanson → la première, avec qui elle alterne (et qui reste seule si le fichier de la seconde manque).
const FIRST_SONG = { tier1b: 'tier1', tier2b: 'tier2', tier3b: 'tier3', tier4b: 'tier4', blacklistb: 'blacklist' };
// Une chanson et ses autres versions (`of` dans TRACKS).
export const versionsOf = (id) => [id, ...Object.keys(TRACKS).filter((k) => TRACKS[k].of === id)];

// Sons enregistrés (prioritaires sur les versions synthétisées quand ils existent).
const SAMPLES = {
  // L'argent sort : le tiroir-caisse qui s'ouvre et son « ding » (« cash register open ding », universfield, Pixabay,
  // fourni par Clement, 2026-12-29), à la place de l'autre caisse, qui reste à l'argent qui entre.
  pay: 'sons/caisse-achat.mp3',
  // On emprunte à la banque (ui/signature.js) : un stylo qui signe (« signature », oxidvideos, Pixabay, fourni par Clement, 2026-12-30).
  // Ses trois gestes (l'initiale, le nom, le paraphe) donnent leurs temps à l'encre qui se trace.
  sign: 'sons/signature.mp3',
  fuel: 'sons/pompe.mp3', cash: 'sons/caisse.mp3', bell: 'sons/cloche.mp3', tick: 'sons/tic-tac.mp3', nofuel: 'sons/tasse-vide.mp3',
  // Confiance : un strike au bowling quand elle monte, un homme qui fait le corbeau des dessins animés japonais quand
  // elle baisse (« ahô… ahô »).
  // Vertu : harpe qui monte / qui retombe.
  trustUp: 'sons/confiance-plus.mp3', trustDown: 'sons/confiance-moins.mp3', virtueUp: 'sons/vertu-plus.mp3', virtueDown: 'sons/vertu-moins.mp3',
  // Une affaire en or paraît pour la première fois sur la fiche d'un navire : une pluie de pièces.
  gold: 'sons/pieces-or.mp3',
  // Une petite scène s'ouvre : la caméra 8 mm qui se met à tourner, 2,5 s (« 8mm Film Camera », JamesMontour, Freesound,
  // CC0, fourni par Clement, 2026-12-12), à la place des trois coups de cloche du temps qui s'arrête.
  projector: 'sons/projecteur.mp3',
  // Une opportunité du monde paraît (appel d'offres, lot, enchère, piste de prospection) : « Maritime Alert »
  // (Suno, fourni par l'auteur ; son à elle, pas la cloche).
  opportunity: 'sons/opportunite.mp3',
  // Un nom reconnu (œuf de Pâques, data/eggs.js) : le son du secret trouvé (« game bonus », Universfield, Pixabay).
  secret: 'sons/nom-reconnu.mp3',
  // Le papier sans reçu d'un colis brûle (ui/parcelpay.js) : l'allumette et la flamme qui prend (« lighting a fire »,
  // freesound_community, Pixabay, fourni par Clement, 2026-12-10). La caisse suit, quand le papier a fini de brûler.
  burn: 'sons/papier-brule.mp3',
  // Le tampon Embargo découpé (ui/torchcut.js) : l'arc qui crépite, deux fois (« welding torch multiple », fourni par Clement,
  // 2026-12-31), puis la plaque qui tombe (ElevenLabs, gardée à sa demande).
  torch: 'sons/chalumeau.mp3',
  // L'enveloppe d'une cargaison noire (ui/parcelpay.js) : la compteuse de billets (« 100 bank notes counted on loose
  // note counter », arunangshubanerjee, Pixabay, fourni par Clement, 2026-12-10), puis la caisse.
  count: 'sons/billets-comptes.mp3',
  // On entre au QG stratégique depuis un autre onglet du Bureau : la porte du sas se déverrouille et s'ouvre, 1,7 s (le
  // deuxième son de « starwars_inspired_andor_interrogation_room_door_opening_and_closing_sound_06262025 », Artninja,
  // Freesound n° 813566, CC BY 4.0, fourni par Clement, 2026-12-21 ; crédité au générique).
  airlock: 'sons/qg-sas.mp3',
  // On appuie sur un des cinq boutons-poussoirs des coups du QG stratégique : le déclic d'une touche stop de magnétophone
  // (« cassette recorder stop button mechanical click sound », arunangshubanerjee, Pixabay, fourni par Clement, 2026-12-21).
  press: 'sons/qg-bouton.mp3',
  // Le panneau de commande à droite (ui/rail.js), trois fichiers fournis par le propriétaire le 2026-12-23 (Pixabay) : ses boutons
  // (« button click vintage sound fx », thepixelguymaker), ses médailles (« toggle button on », milanwulf), l'interrupteur
  // de la musique (« click button », universfield).
  railKey: 'sons/bouton-panneau.mp3', railMedal: 'sons/bouton-victoire.mp3', railSwitch: 'sons/interrupteur-musique.mp3',
  // Une plaque de la barre du haut tombe (ui/flap.js) : quatre battements d'un vrai tableau des départs (« split flap
  // display », freesound_community, Pixabay, fourni par Clement, 2026-12-25), pour ne jamais entendre deux fois le même.
  flap1: 'sons/plaque-1.mp3', flap2: 'sons/plaque-2.mp3', flap3: 'sons/plaque-3.mp3', flap4: 'sons/plaque-4.mp3',
  // Le grand brassage du même enregistrement, quand plusieurs plaques basculent ensemble (son choix, 2026-12-25) : deux longueurs.
  shuffle: 'sons/plaques.mp3', shuffleLong: 'sons/plaques-longues.mp3',
  // Appareiller s'ouvre sur une ville choisie ailleurs (app.sailTo, main.js) : une voile qui claque, le premier des trois
  // mouvements de « saildeploy » (freesound_community, Pixabay, fourni par Clement, 2026-12-23).
  sail: 'sons/voile.mp3',
  // Le téléphone que le gang vous a donné sonne (ui/elsewhere.js) : la double sonnerie d'un vieux portable, 1,4 s (« mobile phone nokia
  // 8210 three ringtones », freesound_community, Pixabay, fourni par Clement, 2026-12-31).
  burner: 'sons/telephone-gang.mp3',
  // On clique sur le père Noël de la carte (ui/mapsanta.js) : « Ho ho ho, Merry Christmas! » (Cloud-10, Freesound n° 536245,
  // CC0, fourni par Clement, 2026-12-23), des grelots dessous (ElevenLabs).
  santa: 'sons/pere-noel.mp3',
  // On forme un équipage à une spécialité (« Former », ui/panel-ship-crew.js) : un son par spécialité, `skill-` et son nom dans
  // SKILLS (sim/crew.js), fichiers fournis par Clement le 2026-12-29 (Pixabay) : un coup de feu, une brosse, une clé à cliquet,
  // une porte qui grince, une grue, un chat qui ronronne, et une pipe qu'on allume (l'allumette, deux bouffées, la fumée soufflée).
  'skill-combat': 'sons/equipage-combattants.mp3', 'skill-entretien': 'sons/equipage-entretien.mp3', 'skill-mecanique': 'sons/equipage-mecaniciens.mp3',
  'skill-contrebande': 'sons/equipage-contrebandiers.mp3', 'skill-logistique': 'sons/equipage-logisticiens.mp3',
  'skill-negociation': 'sons/equipage-parleurs.mp3', 'skill-briscard': 'sons/equipage-briscards.mp3',
};
// Corne de départ : un son par famille de navires (même fonction), joué plus grave pour un
// gros navire et plus aigu pour un petit (hauteur selon le port en lourd, par rapport au navire
// de référence de la famille), et chaque navire garde sa nuance (± 3 %).
// Fichier sons/corne-<famille>.mp3 (la famille doit figurer dans HORN_FILES), sinon synthèse.
const HORN_FILES = new Set(['cargo', 'vapeur', 'vraquier', 'petrolier', 'gazier', 'porte_conteneurs', 'dramatique']);
// Clin d'œil : le plus gros navire du jeu a sa propre corne, jouée telle quelle (sans changer
// sa hauteur). Tant que le fichier n'est pas chargé, il garde la corne de sa famille.
const HORN_SPECIAL = { petrolier_ulcc: 'dramatique' };
const SHUFFLE_END = { shuffle: 1.69, shuffleLong: 2.69 }; // secondes : le dernier battement de chaque grand brassage
const HORN_MAX = 3; // secondes : durée maximale d'une corne de famille (la corne spéciale reste entière)
export const HORN_FAMILIES = {
  cargo: { ref: 12500, types: ['caboteur', 'polyvalent', 'colis_lourds', 'frigorifique'] },
  vapeur: { ref: 9000, types: ['cargo_ancien', 'petrolier_ancien'] },
  vraquier: { ref: 58000, types: ['vraquier_handy', 'vraquier_supramax', 'vraquier_panamax', 'vraquier_capesize'] },
  petrolier: { ref: 110000, types: ['chimiquier', 'petrolier_mr', 'petrolier_aframax', 'petrolier_suezmax', 'petrolier_vlcc', 'petrolier_ulcc'] },
  gazier: { ref: 50000, types: ['gazier', 'methanier'] },
  porte_conteneurs: { ref: 55000, types: ['feeder', 'porte_voitures', 'pc_panamax', 'pc_geant'] },
};
const HORN_OF = Object.fromEntries(Object.entries(HORN_FAMILIES).flatMap(([f, F]) => F.types.map((t) => [t, f])));
export const hornFamily = (typeId) => HORN_OF[typeId] || 'cargo';
// Hauteur du son pour un navire : plus grave quand il est plus gros que la référence.
export function hornPitch(typeId, id = 0) {
  const F = HORN_FAMILIES[hornFamily(typeId)], dwt = SHIP_TYPES[typeId]?.dwt || F.ref;
  const size = Math.max(0.72, Math.min(1.35, Math.pow(F.ref / dwt, 0.18)));
  return size * (1 + ((((id || 0) * 37) % 7) - 3) / 100);
}
// Synthèse (sans fichier) : corne, sifflet à vapeur, deux coups, corne à deux tons.
export const HORN_SYNTH = {
  cargo: { freq: 160, dur: 1.3, gain: 0.24 },
  vapeur: { whistle: true, freq: 430, dur: 1.5, gain: 0.18 },
  vraquier: { freq: 105, dur: 2, gain: 0.27 },
  petrolier: { freq: 92, dur: 2.3, gain: 0.28, distance: 0.35 },
  gazier: { freq: 122, dur: 1, blasts: 2, gap: 0.35, gain: 0.25 },
  porte_conteneurs: { freq: 98, dur: 2.2, chord: true, gain: 0.22 },
};

// La nuit du Trident (sons/trident-<nom>.mp3) : la foule et les feux d'artifice, chargés quand la soirée s'ouvre (loadCues).
const CUES = ['foule', 'feux-ouverture', 'feux-victoire', 'feux-prix', 'feux-hote', 'feux-final'].map((n) => `trident-${n}`);

// Sons des scènes d'événements fournis (sons/scene-<nom>.mp3, liste dans sons/LISEZMOI.txt) :
// chargés à la première scène qui les joue. Une scène sans son à elle (ni chanson) s'ouvre sur le projecteur.
const SCENE_SOUNDS = new Set(['office', 'blacklist']);

function loadSettings() {
  // volume : réserve fixe du mélange ; master, musicVol, ambVol, sfxVol : réglages du joueur (0 à 1, menu ☰).
  const defaults = { ambience: true, sfx: true, music: true, volume: 0.8, master: 1, musicVol: 1, ambVol: 1, sfxVol: 1 };
  return { ...defaults, ...readJSON(KEYS.audio, {}) };
}

// Juke-box du bureau : un morceau entendu est débloqué pour toutes les parties (profil du joueur).
// Ceux de la partie se débloquent aussi à leur étape, même sans le son (jukebox.js).
const markHeard = (name) => unlockTracks([name]);
// SYNTH_LEN : leur durée en secondes (la voix d'un capitaine attend la fin du son de son navire).
const EGG_SYNTH = { sonar: S.sonar, ghost: S.ghost, fanfare: S.fanfare };
const SYNTH_LEN = { sonar: 2.6, ghost: 3.2, fanfare: 1.2 };

// Cloche, confiance, vertu : jamais en même temps (choix du propriétaire, 2026-12-09). Ceux qui arrivent
// ensemble (même fenêtre de SEQ_WINDOW ms) passent dans cet ordre, chacun quand le précédent a fini ;
// un son déjà en attente du même nom n'est pas empilé une seconde fois. Le projecteur d'une scène n'entre pas dans la
// file (choix du propriétaire, 2026-12-12 : il part avec la scène, jamais retardé) ; ceux de la file l'attendent.
const SEQ_ORDER = { bell: 0, pause: 0, trustUp: 1, trustDown: 1, virtueUp: 2, virtueDown: 2 };
const SEQ_WINDOW = 120;
const SEQ_GAP = 0.05;
const HEARD = 0.02; // quiet() : niveau sous lequel un bruit ne s'entend plus (la caisse : 0,9 s après le début)
const ATTACK = 0.4; // secondes : un bruit qui vient de partir compte, même encore faible
const WORD_GAP = 0.4; // secondes : un personnage qui parle reprend son souffle entre deux mots
const CLICKS = new Set(['flap', 'flap1', 'flap2', 'flap3', 'flap4', 'shuffle', 'shuffleLong', 'railKey', 'railMedal', 'railSwitch', 'press', 'telegraph']);

export class AudioManager {
  constructor() {
    this.settings = loadSettings();
    this.ctx = null;
    this.sceneName = null;
    this.stopBed = null;
    this.state = {};
    this.seq = { end: 0, batch: null, waiting: new Set() }; // file cloche → confiance → vertu
    this.tail = 0; // fin des longs sons hors de la file (scène à son propre son, affaire à saisir) : busy()
    this.songs = []; // les chansons de la partie qui passent à tour de rôle en ce moment (gameSong)
    this.lastPlay = new Map(Object.entries(readJSON(KEYS.songTurn, {}))); // chanson → heure de son dernier départ, gardée d'une séance à l'autre
    this.newStep = false; // un palier vient d'être franchi : sa chanson passe avant son tour
    const unlock = () => this.unlock();
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('keydown', unlock, true);
    this.probe();
  }

  // Les navigateurs interdisent le son avant un premier clic ou une touche, sauf
  // exceptions (application Android, site installé, son autorisé pour ce site) :
  // dans ces cas-là, tout démarre tout de suite, sans attendre.
  probe() {
    if (window.AndroidBridge || navigator.getAutoplayPolicy?.('audiocontext') === 'allowed') { this.unlock(); return; }
    this.setupContext();
    const c = this.ctx;
    if (!c) return;
    if (c.state === 'running') { this.unlock(); return; }
    c.addEventListener('statechange', () => { if (c.state === 'running' && !this.unlocked) this.unlock(); });
  }

  save() { writeJSON(KEYS.audio, this.settings); }

  // Premier geste ou démarrage autorisé : le son peut jouer.
  unlock() {
    if (!this.ctx) this.setupContext();
    else if (this.ctx.state === 'suspended' && !this.paused) this.ctx.resume();
    if (this.unlocked) return;
    this.unlocked = true;
    this.musicScene = null;
    this.playMusic(this.sceneName);
  }

  setupContext() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch { return; }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this.settings.volume * this.settings.master;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.25;
    this.master.connect(comp).connect(c.destination);
    // Bus d'ambiance (baissé quand la musique joue) puis son volume réglé par le joueur.
    this.ambVol = c.createGain();
    this.ambVol.gain.value = this.settings.ambVol;
    this.ambVol.connect(this.master);
    this.ambBus = c.createGain();
    this.ambBus.gain.value = 1;
    this.ambBus.connect(this.ambVol);
    this.sfxBus = c.createGain();
    this.sfxBus.gain.value = this.settings.sfxVol;
    this.sfxBus.connect(this.master);
    this.meter = c.createAnalyser(); // ce qui s'entend des bruits du jeu, lu par quiet()
    this.sfxBus.connect(this.meter);
    this.reverb = S.makeReverb(c);
    const wet = c.createGain();
    wet.gain.value = 0.55;
    this.reverb.connect(wet).connect(this.master);
    this.timer = setInterval(() => this.tick(), 400);
    this.loadSamples();
    const scene = this.sceneName;
    this.sceneName = null;
    if (scene) this.setScene(scene);
  }

  // song : pour la fin de partie, sa chanson (endSong dans jukebox.js : la victoire remportée, ou la partie perdue) ; victoire.mp3 sinon.
  setScene(name, song = null) {
    if (name !== 'game') { this.juke = null; this.song = null; } // le juke-box et les chansons de scène ne jouent que pendant la partie
    this.endSong = name === 'end' ? song : null;
    if (name === this.sceneName) return;
    this.sceneName = name;
    this.playMusic(name);
    if (!this.ctx) return;
    if (this.stopBed) { this.stopBed(this.ctx.currentTime); this.stopBed = null; }
    this.state = {};
    const scene = S.SCENES[name];
    if (scene?.bed && this.settings.ambience) this.stopBed = S.seaBed(this.ctx, this.ambBus, this.ctx.currentTime + 0.05, { gain: scene.bed });
  }

  tick() {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !this.settings.ambience) return;
    const scene = S.SCENES[this.sceneName];
    if (!scene) return;
    const now = c.currentTime;
    S.scheduleScene(c, this.ambBus, this.reverb, scene, this.state, now, now + 1.5);
  }

  // Tous en même temps (et non l'un après l'autre) : chacun est prêt au plus tôt, le projecteur d'une première scène compris.
  async loadSamples() {
    this.buffers ??= {};
    await Promise.all(Object.entries(SAMPLES).map(async ([name, src]) => {
      try {
        const res = await fetch(src);
        if (!res.ok) return;
        this.buffers[name] = await this.ctx.decodeAudioData(await res.arrayBuffer());
      } catch { /* on garde la version synthétisée */ }
    }));
    loadGulls(this.ctx);
    for (const f of HORN_FILES) this.loadHorn(`corne-${f}`); // en arrière-plan : prêtes au premier départ
  }

  // Charge une corne (une seule fois) ; en cas d'échec, la synthèse prend le relais.
  loadHorn(name) {
    this.buffers ??= {};
    this.hornMissing ??= new Set();
    this.hornLoading ??= {};
    if (this.buffers[name] || this.hornMissing.has(name) || this.hornLoading[name]) return;
    this.hornLoading[name] = fetch(`sons/${name}.mp3`).then((res) => (res.ok ? res.arrayBuffer() : Promise.reject()))
      .then((b) => this.ctx.decodeAudioData(b)).then((buf) => { this.buffers[name] = buf; }).catch(() => this.hornMissing.add(name));
  }

  // Œuf de Pâques (data/eggs.js) : sons/oeufs/<file>.mp3 s'il existe (chargé à la première fois ; une voix : la prise
  // de la langue du joueur, <file>-fr.mp3 ou <file>-en.mp3, l'autre tant qu'elle manque), sinon son
  // synthétisé de secours. `delay` : secondes avant de jouer (après la corne). `file` / `voice` : un autre son de l'œuf
  // (sa voix de baptême, `nameFile`) ; `voice` va avec `file` : sans lui, une seule prise pour les deux langues, même si le
  // son ordinaire de l'œuf est une voix (Luffy). Rend la durée du son en secondes (0 s'il ne joue rien).
  async playEgg(egg, delay = 0, other = {}) {
    const { file: base, voice } = other.file ? other : egg || {};
    const c = this.ctx;
    if (!egg || !c || !this.settings.sfx || c.state !== 'running') return 0;
    this.buffers ??= {};
    this.eggMissing ??= new Set();
    const langs = getLang() === 'en' ? ['en', 'fr'] : ['fr', 'en'];
    const takes = !base ? [] : voice ? langs.map((l) => `${base}-${l}`) : [base];
    let name = `oeuf-${egg.id}`;
    for (const file of takes) {
      name = `oeuf-${file}`;
      if (!this.buffers[name] && !this.eggMissing.has(name)) {
        try {
          const res = await fetch(`sons/oeufs/${file}.mp3`);
          if (!res.ok) throw new Error('absent');
          this.buffers[name] = await c.decodeAudioData(await res.arrayBuffer());
        } catch { this.eggMissing.add(name); }
      }
      if (this.buffers[name]) break;
    }
    const go = () => {
      if (this.buffers[name]) this.playSample(name, { gain: 0.8, fadeOut: 0.3 });
      else EGG_SYNTH[egg.synth]?.(c, this.sfxBus, c.currentTime + 0.03, { reverb: this.reverb });
    };
    if (delay > 0) setTimeout(go, delay * 1000); else go();
    return this.buffers[name]?.duration ?? SYNTH_LEN[egg.synth] ?? 0;
  }

  // Les sons d'un film qui les pose lui-même (ui/challengefilm.js). kept : la liste où garder la poignée, pour cutCues.
  // names : d'autres sons du dossier (ui/guestvisit.js).
  loadCues(names = CUES) {
    if (!this.ctx) return;
    this.buffers ??= {};
    for (const name of names) if (!this.buffers[name]) fetch(`sons/${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((b) => this.ctx.decodeAudioData(b)).then((buf) => { this.buffers[name] = buf; }).catch(() => {});
  }
  // `wait` : dans combien de secondes il commence ; négatif, il aurait déjà dû : il est pris en cours de route.
  playCue(name, gain, wait, kept) {
    const c = this.ctx;
    if (!c || !this.settings.sfx || c.state !== 'running' || -wait >= (this.buffers?.[name]?.duration ?? 0)) return;
    this.playSample(name, { gain, fadeOut: 0.03, at: c.currentTime + Math.max(0, wait), from: Math.max(0, -wait), kept });
  }
  // « Passer » : la foule et les feux qui jouent encore s'éteignent en `over` secondes.
  cutCues(kept, over = 0.15) {
    const t = this.ctx?.currentTime;
    for (const { gain, src, end } of kept.splice(0)) {
      if (end <= t) continue;
      gain.cancelScheduledValues(t);
      gain.setValueAtTime(gain.value, t);
      gain.linearRampToValueAtTime(0.0001, t + over);
      src.stop(t + over + 0.05);
    }
  }

  // La scène a-t-elle son propre son (fourni et listé dans SCENE_SOUNDS) ? Il remplace alors le bruitage d'avant
  // (caisse du nouveau niveau, coup de la liste noire).
  hasSceneSound(kind) { return SCENE_SOUNDS.has(kind); }

  // La chanson d'une scène, ou de cette variante si la musique est allumée ; null sinon.
  sceneSong(kind, variant = null) { return SCENE_SONGS[kind] || (this.settings.music && SCENE_SONGS[`${kind}:${variant}`]) || null; }
  // Où en est la chanson d'une scène (s), pour que le film la suive ; null si elle ne joue pas.
  songAt(id) {
    const el = this.music;
    return this.song === id && this.musicName === id && el && !el.paused ? el.currentTime : null;
  }

  // Son d'une scène d'événement, chargé à la demande. Choix du propriétaire (2026-12-11) : chaque petite scène a son
  // son d'ouverture, le projecteur, et le temps qui s'arrête ne sonne plus la cloche (timeSounds, ui/pause.js). Gardent le
  // leur : celles de SCENE_SOUNDS (l'ascenseur du bureau, le tableau de la liste noire) et la fête des pirates (sa chanson).
  async playScene(kind, variant = null) {
    const song = this.sceneSong(kind, variant);
    if (song) { this.playSong(song); return; }
    const c = this.ctx, name = `scene-${kind}`;
    if (!c || !this.settings.sfx || c.state !== 'running') return;
    if (!SCENE_SOUNDS.has(kind)) { this.playProjector(); return; }
    this.buffers = this.buffers || {};
    if (!this.buffers[name]) {
      try {
        const res = await fetch(`sons/${name}.mp3`);
        if (!res.ok) return;
        this.buffers[name] = await c.decodeAudioData(await res.arrayBuffer());
      } catch { return; }
    }
    this.tail = c.currentTime + (this.playSample(name, { gain: 0.8, fadeOut: 0.6 }) || 0);
  }

  // Le projecteur d'une scène : la caméra 8 mm se met à tourner au moment où la scène paraît, jamais plus tard (choix du
  // propriétaire, 2026-12-12 : « always with the start of the scene… don't delay it if something else happens »). Il ne
  // passe pas par la file cloche → confiance → vertu : un son déjà lancé continue, et ceux qui arrivent l'attendent.
  playProjector() {
    const len = this.playSample('projector', { gain: 0.7, fadeOut: 0.1 });
    if (len) this.seq.end = Math.max(this.seq.end, this.ctx.currentTime + 0.02 + len + SEQ_GAP);
  }

  // Corne de départ d'une famille (ou corne spéciale `special`, jouée sans changer sa hauteur) :
  // le fichier s'il est chargé, sinon la version synthétisée. Renvoie la durée approximative.
  playHorn(fam, pitch = 1, t = this.ctx.currentTime + 0.03, special = null) {
    const c = this.ctx, name = `corne-${fam}`;
    this.buffers ??= {};
    const sp = special && `corne-${special}`;
    if (sp && this.buffers[sp]) { this.playSample(sp, { gain: 0.8, fadeOut: 0.2 }); return this.buffers[sp].duration; }
    if (sp && HORN_FILES.has(special)) this.loadHorn(sp);
    if (this.buffers[name]) {
      // Joué plus lentement pour un gros navire : jamais plus de HORN_MAX secondes (fondu à la fin).
      const len = Math.min(HORN_MAX, this.buffers[name].duration / pitch);
      this.playSample(name, { gain: 0.8, rate: pitch, duration: len, fadeOut: 0.5 });
      return len;
    }
    if (HORN_FILES.has(fam)) this.loadHorn(name);
    const B = HORN_SYNTH[fam] || HORN_SYNTH.cargo, r = this.reverb, out = this.sfxBus;
    const H = { ...B, dur: B.dur / Math.sqrt(pitch) }; // un gros navire sonne plus grave et plus longtemps
    const f = H.freq * pitch, n = H.blasts || 1;
    for (let i = 0; i < n; i++) {
      const at = t + i * (H.dur + (H.gap || 0.3));
      if (H.whistle) S.whistle(c, out, at, { dur: H.dur, freq: f, gain: H.gain, reverb: r });
      else {
        S.horn(c, out, at, { dur: H.dur, freq: f, gain: H.gain, distance: H.distance ?? 0.25, reverb: r });
        if (H.chord) S.horn(c, out, at, { dur: H.dur, freq: f * 1.19, gain: H.gain * 0.7, distance: H.distance ?? 0.25, reverb: r }); // deux tons
      }
    }
    return n * H.dur + (n - 1) * (H.gap || 0.3) + 0.7;
  }

  // La corne d'un navire, seule (sans la chaîne ni les voix de « depart ») : celui d'un film (sceneShipOf). Il garde sa hauteur à lui.
  hoot(ship) {
    if (!this.ctx || !this.settings.sfx || this.ctx.state !== 'running' || !ship) return;
    this.stir('depart');
    this.playHorn(hornFamily(ship.type), hornPitch(ship.type, ship.id), undefined, HORN_SPECIAL[ship.type]);
  }

  // Joue un son enregistré : extrait de `duration` secondes avec fondu de sortie, dès que possible ou à
  // l'instant `at` (horloge audio). Rend sa durée (s), ou false s'il manque.
  playSample(name, { gain = 0.8, duration = null, fadeOut = 0.3, rate = 1, at = null, from = 0, kept = null } = {}) {
    const buf = this.buffers?.[name];
    if (!buf) return false;
    const c = this.ctx, t = Math.max(at ?? 0, c.currentTime + 0.02);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = c.createGain();
    const end = t + (duration ?? (buf.duration - from) / rate);
    g.gain.setValueAtTime(from ? 0.0001 : gain, t);
    if (from) g.gain.linearRampToValueAtTime(gain, t + 0.006); // pris en cours de route : pas de clic à l'attaque
    g.gain.setValueAtTime(gain, Math.max(t, end - fadeOut));
    g.gain.linearRampToValueAtTime(0.0001, end);
    src.connect(g).connect(this.sfxBus);
    this.stir(name);
    if (name.startsWith('shuffle')) this.rolling = { gain: g.gain, end };
    kept?.push({ gain: g.gain, src, end });
    src.start(t, from);
    src.stop(end + 0.05);
    return end - t;
  }

  // La file, le projecteur ou un de ces longs sons joue encore : un personnage attend pour prendre la parole (choix du
  // propriétaire, 2026-12-24 : « the bell keeps being interrupted by the following sounds »).
  busy() {
    const c = this.ctx;
    return !!c && this.settings.sfx && c.state === 'running' && (!!this.seq.batch || c.currentTime < Math.max(this.seq.end, this.tail));
  }

  // Aucun bruit du jeu ne s'entend (la musique et l'ambiance ne comptent pas) : les plaques de la barre du haut attendent leur
  // tour (ui/ribbon.js). Mesuré sur ce qui joue vraiment : la fin presque muette d'un son ne fait pas attendre.
  quiet() {
    const c = this.ctx;
    if (!c || !this.settings.sfx || c.state !== 'running') return true;
    if (this.busy() || c.currentTime < Math.max(this.due || 0, (this.keyEnd || 0) + WORD_GAP)) return false;
    const wave = this.wave ??= new Float32Array(this.meter.fftSize);
    this.meter.getFloatTimeDomainData(wave);
    return Math.sqrt(wave.reduce((s, x) => s + x * x, 0) / wave.length) < HEARD * this.settings.sfxVol;
  }
  // Un bruit va suivre dans `ms` (la caisse après la flamme ou le comptage, l'adjudication) : ce n'est pas encore le silence.
  expect(ms) { if (this.ctx) this.due = this.ctx.currentTime + ms / 1000 + ATTACK; }
  // Un long geste d'abord (le chalumeau, ui/torchcut.js) : la cloche, la confiance et la vertu attendent `s` secondes.
  holdSeq(s) { if (this.ctx) this.seq.end = Math.max(this.seq.end, this.ctx.currentTime + s); }
  // Un bruit part (pas un simple déclic de bouton) : ce n'est plus le silence, même s'il commence en douceur (la corne), et le
  // grand brassage des plaques lui laisse la place.
  stir(name) {
    if (CLICKS.has(name)) return;
    const r = this.rolling, now = this.ctx.currentTime;
    this.due = Math.max(this.due || 0, now + ATTACK);
    this.rolling = null;
    if (!r || now >= r.end) return;
    r.gain.cancelScheduledValues(now);
    r.gain.setTargetAtTime(0, now, 0.03);
    this.tail = now;
  }

  // File cloche → confiance → vertu : on attend SEQ_WINDOW ms ceux qui arrivent ensemble, on les range dans
  // l'ordre puis chacun part à la fin du précédent (y compris de ceux qui jouent encore).
  queueSeq(name) {
    const q = this.seq;
    if (!q.batch) {
      q.batch = [];
      setTimeout(() => {
        const batch = q.batch.sort((a, b) => SEQ_ORDER[a] - SEQ_ORDER[b]);
        q.batch = null;
        const c = this.ctx;
        if (!c || c.state !== 'running') return;
        for (const n of batch) {
          if (q.waiting.has(n)) continue;
          const now = c.currentTime + 0.03, at = Math.max(now, q.end);
          q.end = at + this.playSeq(n, at) + SEQ_GAP;
          q.waiting.add(n);
          setTimeout(() => q.waiting.delete(n), (at - now) * 1000);
        }
      }, SEQ_WINDOW);
    }
    if (!q.batch.includes(name)) q.batch.push(name);
  }

  // Un son de la file, à l'instant `at` ; rend sa durée (s).
  playSeq(name, at) {
    if (name === 'pause') {
      // Le temps s'arrête : trois coups de cloche.
      return this.playSample('bell', { gain: 0.5, fadeOut: 0.2, at }) || 0;
    }
    if (name === 'bell') {
      // Un seul coup de cloche : une nouvelle qui mérite l'attention, sans arrêter le temps.
      return this.playSample('bell', { gain: 0.32, duration: 1.3, fadeOut: 0.4, at }) || 0;
    }
    // Confiance et vertu : fichiers de SAMPLES (sons/confiance-plus.mp3…) ; synthèse si l'un manque.
    // Le strike et le corbeau sont calés au même volume ; fondu court pour ne pas rogner le dernier « ahô ».
    const trust = name.startsWith('trust');
    const len = this.playSample(name, { gain: trust ? 0.7 : 0.5, fadeOut: trust ? 0.1 : 0.3, at });
    if (len) return len;
    S.standingCue(this.ctx, this.sfxBus, at, { kind: trust ? 'trust' : 'virtue', up: name.endsWith('Up') });
    return trust ? 0.32 : 0.45;
  }

  // Bruitages ponctuels.
  play(name, arg) {
    const c = this.ctx;
    if (!c || !this.settings.sfx || c.state !== 'running') return;
    const t = c.currentTime + 0.03;
    const r = this.reverb, out = this.sfxBus;
    this.stir(name);
    if (name in SEQ_ORDER) { this.queueSeq(name); return; }
    if (name === 'depart') {
      // arg : le navire qui appareille (sa famille, et sa hauteur à lui).
      const fam = arg ? hornFamily(arg.type) : 'cargo';
      const pitch = arg ? hornPitch(arg.type, arg.id) : 1;
      // Œuf de Pâques : un nom de navire qui a son son, ou son capitaine, si le navire n'a rien à dire ; un navire au nom
      // d'un capitaine connu compte aussi (« Goku » : data/eggs.js, voiceEggFor).
      const egg = arg ? voiceEggFor(arg.name, 'ship') : null;
      const cap = arg ? eggFor(arg.captainName, 'captain') : null;
      const due = (e) => (e?.on?.includes('depart') && eggDue(arg, e) ? e : null); // `every` : un départ sur N
      const sail = due(egg) || due(cap);
      // Le navire et son capitaine ont chacun leur son ce jour-là (Albator sur l'Arcadia) : le capitaine parle quand le
      // son du navire a fini, sauf si c'est le même son (« Tatiana » et sa capitaine).
      const next = sail && sail !== cap && due(cap) && cap.id !== sail.id && cap.file !== sail.file ? cap : null;
      const then = (lead) => (n) => { if (next) this.playEgg(next, lead + n + 0.4); };
      if (sail?.replaceHorn) { this.playEgg(sail).then(then(0)); return; }
      const len = this.playHorn(fam, pitch, t, arg ? HORN_SPECIAL[arg.type] : null);
      S.chain(c, out, t + len + 0.2, { gain: 0.12, dur: 0.7, pan: 0.3 });
      if (sail) this.playEgg(sail, len + 0.5).then(then(len + 0.5));
      // « Titanic » en route vers un port d'hiver : trois coups de cloche après la corne.
      if (egg?.iceBell && HOME.winter.includes(arg.voyage?.to)) setTimeout(() => this.playSample('bell', { gain: 0.45, fadeOut: 0.2 }), (len + 0.6) * 1000);
      return len;
    } else if (name === 'arrive') {
      // Une mouette (ui/gulls.js), si l'on n'en a pas entendu depuis un moment ; sinon l'eau qui claque deux fois contre la coque.
      const cries = gullRested(t, GULLS.rest) && gull(c, out, t, { near: 0.6, reverb: r });
      S.slap(c, out, t + (cries ? 0.4 : 0), { gain: 0.2 });
      if (!cries) S.slap(c, out, t + 0.45 + Math.random() * 0.25, { gain: 0.15, pan: 0.3 });
      const egg = arg ? voiceEggFor(arg.name, 'ship') : null;
      const cap = arg ? eggFor(arg.captainName, 'captain') : null;
      const sound = egg?.on?.includes('arrive');
      if (sound) this.playEgg(egg, 0.9);
      // Voix d'arrivée (`arriveFile`) : celle du navire, sinon celle de son capitaine ; une arrivée sur `arriveEvery`.
      const land = [egg, cap].find((e) => e?.arriveFile && eggDue(arg, e, e.arriveEvery));
      if (land) this.playEgg(land, sound ? 3.5 : 0.9, { file: land.arriveFile, voice: land.arriveVoice });
    } else if (name === 'opportunity') {
      // Une affaire à saisir : « Maritime Alert » ; la cloche s'il manque.
      this.tail = c.currentTime + (this.playSample('opportunity', { gain: 0.7, fadeOut: 0.2 }) || this.playSample('bell', { gain: 0.32, duration: 1.3, fadeOut: 0.4 }) || 0);
    } else if (name === 'advisor') {
      // Un personnage prend la parole (ui/advisors.js) : deux notes qui montent ; ses mots et la file attendent qu'elles finissent.
      this.keyEnd = t + S.greeting(c, out, t);
      this.seq.end = Math.max(this.seq.end, this.keyEnd + SEQ_GAP);
    } else if (name === 'telegraph') {
      // Les mots qui s'écrivent (ui/advisors.js) : la première lettre du mot en morse ; si la précédente n'est pas finie, ou qu'un son de
      // la file ou un projecteur joue, rien.
      if (t >= Math.max(this.keyEnd || 0, this.seq.end)) this.keyEnd = t + S.telegraph(c, out, t, arg);
    } else if (name === 'time') {
      // Le temps repart : un tic-tac, d'autant plus rapide que la vitesse est grande.
      const rate = [1, 1, 1.4, 1.9][arg] || 1;
      this.playSample('tick', { gain: 0.85, duration: 1.1, fadeOut: 0.25, rate });
    } else if (name === 'crates') {
      S.crate(c, out, t, { gain: 0.38, pan: -0.2, reverb: r });
      S.crate(c, out, t + 0.45, { gain: 0.32, pan: 0.15, size: 1.2, reverb: r });
      S.clank(c, out, t + 0.95, { gain: 0.14, pan: 0.3, reverb: r });
    } else if (name === 'sunk') {
      S.horn(c, out, t, { dur: 3.5, freq: 82, gain: 0.24, distance: 0.8, reverb: r });
    } else if (name === 'fuel') {
      if (!this.playSample('fuel', { gain: 0.75, duration: 2.3, fadeOut: 0.4 })) S.fuelPump(c, out, t, { dur: 1.5, gain: 0.32 });
    } else if (name === 'nofuel') {
      // Pas de quoi payer le plein : la tasse vide.
      this.playSample('nofuel', { gain: 0.85, fadeOut: 0.3 });
    } else if (name === 'torch') {
      this.playSample('torch', { gain: 0.7, fadeOut: 0.1, kept: arg }); // arg : la poignée, pour l'arrêter (cutCues)
    } else if (name === 'burn') {
      this.playSample('burn', { gain: 0.7, fadeOut: 0.1 });
    } else if (name === 'count') {
      this.playSample('count', { gain: 0.7, fadeOut: 0.1 });
    } else if (name === 'airlock') {
      this.playSample('airlock', { gain: 0.7, fadeOut: 0.15 });
    } else if (name === 'press') {
      // Un des cinq boutons-poussoirs du QG stratégique (ui/warroom.js) ; rien si le fichier manque.
      this.playSample('press', { gain: 0.7, fadeOut: 0.05 });
    } else if (name === 'flap') {
      // Une plaque tombe (ui/ribbon.js) ; arg : sa force. Un autre battement que le précédent.
      this.lastFlap = ((this.lastFlap ?? 0) + 1 + Math.floor(Math.random() * 3)) % 4;
      this.playSample(`flap${this.lastFlap + 1}`, { gain: arg, fadeOut: 0.02, at: t + 0.04 });
    } else if (name === 'shuffle') {
      // Plusieurs plaques à la fois ; arg : ms pendant lesquelles elles bougent. Le dernier battement tombe avec la dernière
      // plaque ; une bascule courte (le mois change) ne prend que le début.
      const s = arg / 1000, id = s > 2.2 ? 'shuffleLong' : 'shuffle', gap = SHUFFLE_END[id] - s;
      const len = s < 0.8 ? this.playSample(id, { gain: 0.5, duration: s, fadeOut: 0.15, at: t + 0.04 })
        : this.playSample(id, { gain: 0.5, from: Math.max(0, gap), fadeOut: 0.03, at: t + 0.04 + Math.max(0, -gap) });
      if (len) this.tail = Math.max(this.tail, this.rolling.end); // un personnage attend qu'il finisse pour parler (busy)
    } else if (name === 'railKey' || name === 'railMedal' || name === 'railSwitch') {
      // Le panneau de commande (ui/rail.js) ; le déclic des boutons, enregistré plus bas, est joué plus fort.
      this.playSample(name, { gain: name === 'railKey' ? 1 : 0.7, fadeOut: 0.03 });
    } else if (name === 'sail') {
      // Appareiller s'ouvre sur la ville choisie ailleurs (app.sailTo) ; rien si le fichier manque.
      this.playSample('sail', { gain: 0.7, fadeOut: 0.05, at: Math.max(t, this.payEnd || 0) });
    } else if (name === 'burner') {
      // Le gang appelle ; arg : s avant la sonnerie, null : on décroche, elle se tait. Un personnage attend sa fin pour parler (busy).
      const kept = this.burnerKept ??= [];
      this.cutCues(kept, 0.03);
      if (arg != null) this.tail = Math.max(this.tail, t + arg + (this.playSample('burner', { gain: 0.7, fadeOut: 0.02, at: t + arg, kept }) || 0));
    } else if (name === 'skill') {
      // Un point d'équipage attribué ; arg : la spécialité. Deux points de suite : le second son coupe le premier.
      const kept = this.skillKept ??= [];
      this.cutCues(kept, 0.05);
      this.playSample(`skill-${arg}`, { gain: 0.7, fadeOut: 0.05, kept });
    } else if (name === 'santa') {
      // Un clic pendant qu'il parle ne le fait pas parler deux fois à la fois.
      if (t >= (this.santaEnd || 0)) this.santaEnd = t + (this.playSample('santa', { gain: 0.7, fadeOut: 0.2 }) || 0);
    } else if (name === 'secret') {
      this.playSample('secret', { gain: 0.75, fadeOut: 0.3 });
    } else if (name === 'gold') {
      if (!this.playSample('gold', { gain: 0.75, fadeOut: 0.3 })) S.cashRegister(c, out, t, { gain: 0.42 });
    } else if (name === 'pay' && this.playSample('pay', { gain: 1, fadeOut: 0.1 })) {
      this.payEnd = t + 0.95; // le « ding » des achats (l'autre caisse si le fichier manque), avant la voile du départ
    } else if (name === 'sign') {
      // Le contrat de crédit signé (ui/signature.js) ; les plaques de la caisse attendent la fin du paraphe (busy). Muet de la v0.114 à la v0.116 : il manquait ici.
      this.tail = Math.max(this.tail, t + (this.playSample('sign', { gain: 1.4, fadeOut: 0.05 }) || 0));
    } else if (name === 'cash' || name === 'pay') {
      if (!this.playSample('cash', { gain: 0.8 })) S.cashRegister(c, out, t, { gain: 0.42 });
    } else if (name === 'stamp') {
      // Une boîte de dialogue est pressée sur la carte : arg = délai (s) jusqu'au contact.
      S.stamp(c, out, t + (arg || 0), { gain: 0.22 });
    } else if (name === 'buy') {
      S.horn(c, out, t, { dur: 0.9, freq: 116, gain: 0.2, distance: 0.3, reverb: r });
    } else if (name === 'ping') {
      // Repérer sur la carte un navire ou une ville : le même ping clair (choix du propriétaire).
      S.ping(c, out, t, { gain: 0.15, reverb: r });
    }
  }

  setAmbience(on) {
    this.settings.ambience = on;
    this.save();
    const scene = this.sceneName;
    this.sceneName = null;
    if (this.stopBed && this.ctx) { this.stopBed(this.ctx.currentTime); this.stopBed = null; }
    this.setScene(scene);
  }
  setSfx(on) { this.settings.sfx = on; this.save(); }
  // Volume (0 à 1) : 'master' (général), 'music', 'ambience' ou 'sfx'. À zéro, la piste est coupée.
  level(kind) {
    const st = this.settings;
    if (kind === 'master') return st.master;
    if (!st[kind]) return 0;
    return { music: st.musicVol, ambience: st.ambVol, sfx: st.sfxVol }[kind];
  }
  setLevel(kind, v) {
    v = Math.max(0, Math.min(1, v));
    const st = this.settings, c = this.ctx;
    const ramp = (node, to) => { if (node && c) node.gain.setTargetAtTime(to, c.currentTime, 0.05); };
    if (kind === 'master') {
      st.master = v;
      ramp(this.master, st.volume * v);
    } else {
      const key = { music: 'musicVol', ambience: 'ambVol', sfx: 'sfxVol' }[kind];
      if (!key) return;
      if (v > 0) st[key] = v;
      if (kind === 'ambience') ramp(this.ambVol, v);
      if (kind === 'sfx') ramp(this.sfxBus, v);
      const on = v > 0;
      if (st[kind] !== on) {
        if (kind === 'music') this.setMusic(on);
        else if (kind === 'ambience') this.setAmbience(on);
        else this.setSfx(on);
      }
    }
    if (kind === 'master' || kind === 'music') this.applyMusicVolume();
    this.save();
  }
  // La musique joue-t-elle sur cet écran ? Le réglage du joueur, sauf à la fin de partie et au générique : leur chanson passe toujours, à moins que tout
  // le son soit coupé (la musique, l'ambiance et les bruitages ; le volume général à zéro la rend muette aussi).
  musicOn(scene) {
    const { music, ambience, sfx } = this.settings;
    return music || (ALWAYS_PLAYED.has(scene) && (ambience || sfx));
  }
  // Volume d'un morceau : le sien, multiplié par le général et celui de la musique (coupée, seules les chansons de fin et du générique jouent : END_SONG_LEVEL).
  musicLevel(base) {
    const { master, music, musicVol } = this.settings;
    return base * master * (music ? musicVol : Math.max(musicVol, END_SONG_LEVEL)) * (this.lowered ?? 1);
  }
  // Quelqu'un parle (ui/guestvisit.js) : la musique et l'ambiance descendent à cette part de leur volume ; 1 : comme avant.
  lower(part) {
    if (part === (this.lowered ?? 1)) return;
    this.lowered = part;
    this.applyMusicVolume();
    if (this.ambVol) this.ambVol.gain.value = this.settings.ambVol * part;
  }
  applyMusicVolume() {
    const el = this.music;
    if (el && el.musicBase != null && !el.fading) el.volume = Math.min(1, this.musicLevel(el.musicBase));
  }
  // Juke-box : id (clé de TRACKS), mode 'one' (en boucle) ou 'all' (à la suite), next(id) → id suivant.
  playJuke(id, mode, next) {
    this.juke = { id, mode, next };
    if (!this.settings.music) { this.setMusic(true); return; }
    this.musicScene = null;
    this.playMusic(this.sceneName);
  }
  setJukeMode(mode) {
    if (!this.juke) return;
    this.juke.mode = mode;
    if (this.music) this.music.loop = mode === 'one';
  }
  stopJuke() {
    if (!this.juke) return;
    this.juke = null;
    this.musicScene = null;
    this.playMusic(this.sceneName); // retour à la musique de la partie
  }
  // Chanson d'une scène : elle passe une fois, puis la musique de la partie revient (écouteur 'ended' de playMusic).
  // hold : elle boucle de son `loopEnd` à son `loopTo` jusqu'à songFinale(id) ou releaseSong(id) (la cérémonie du salon
  // naval, ouverte le temps qu'on veut). at : la seconde où elle commence.
  playSong(id, { hold = false, at = 0 } = {}) {
    if (!this.settings.music || this.sceneName !== 'game' || !TRACKS[id]) return;
    this.song = id;
    this.songHold = hold ? id : null;
    this.songFinal = false;
    this.musicScene = null;
    this.playMusic('game');
    if (at && this.musicSrc === TRACKS[id].src) this.music.currentTime = at;
    if (hold) this.holdLoop(id);
  }
  // La boucle d'une chanson tenue, vérifiée à chaque image ('timeupdate' passe trop rarement pour tomber sur le temps).
  holdLoop(id) {
    cancelAnimationFrame(this.holdRaf);
    const track = TRACKS[id];
    if (!track.loopEnd) return;
    const step = () => {
      if (this.songHold !== id || this.song !== id || this.songFinal) return;
      const el = this.music;
      if (el && this.musicSrc === track.src && el.currentTime >= track.loopEnd) el.currentTime = track.loopTo || 0;
      this.holdRaf = requestAnimationFrame(step);
    };
    this.holdRaf = requestAnimationFrame(step);
  }
  // Le final d'une chanson tenue : saut à son `finaleAt` (le volume plonge 150 ms pour couvrir le saut), plus de boucle ;
  // finie, elle se tait jusqu'à releaseSong.
  songFinale(id) {
    if (this.songHold !== id || this.songFinal) return;
    this.songFinal = true;
    cancelAnimationFrame(this.holdRaf);
    const { finaleAt } = TRACKS[id];
    if (finaleAt != null && this.music?.currentTime < finaleAt) this.jumpSong(id, finaleAt);
  }
  jumpSong(id, at) {
    const track = TRACKS[id], el = this.music;
    if (!el || this.musicSrc !== track.src) return;
    el.fading = true;
    el.volume = Math.min(1, this.musicLevel(track.volume)) * 0.15;
    el.currentTime = at;
    setTimeout(() => { el.fading = false; if (this.music === el) this.applyMusicVolume(); }, 150);
  }
  // Une chanson tenue pour plusieurs films (la nuit du Trident) : le film qui s'ouvre la veut à la seconde `at`. Elle y est déjà,
  // ou presque : elle continue ; sinon elle y saute. last : le dernier film, elle ne bouclera plus.
  cueSong(id, at, { last = false } = {}) {
    if (this.song !== id) this.playSong(id, { hold: true, at });
    else if (Math.abs((this.music?.currentTime ?? at) - at) > 0.3) this.jumpSong(id, at);
    if (last && this.songHold === id) { this.songFinal = true; cancelAnimationFrame(this.holdRaf); }
  }
  // Fin de la tenue (la cérémonie se ferme) : la partie reprend sa musique.
  releaseSong(id) {
    if (this.songHold === id) { this.songHold = null; this.songFinal = false; cancelAnimationFrame(this.holdRaf); }
    if (this.song !== id) return;
    this.song = null;
    this.musicScene = null;
    this.playMusic(this.sceneName);
  }
  setMusic(on) {
    this.settings.music = on;
    if (!on) this.song = null; // musique coupée : la chanson en cours s'arrête pour de bon
    this.save();
    if (on) { this.musicScene = null; this.playMusic(this.sceneName); } else this.fadeOutMusic();
  }

  // ---------- Musique ----------
  // Morceau de la partie (0 à 8 : deux par standing de la compagnie, un seul au dernier). up : la compagnie vient de franchir ce palier (ni
  // chargement, ni changement de compagnie), sa chanson commence tout de suite.
  setMusicTier(tier, up = false) {
    if (this.musicTier === tier) return;
    this.musicTier = tier;
    this.newStep = up;
    if (this.sceneName === 'game' && this.musicScene) { this.musicScene = null; this.playMusic('game'); }
  }
  // Thème de situation (null : la musique du niveau).
  setMusicMood(mood) {
    if (this.musicMood === mood) return;
    this.musicMood = mood;
    if (this.sceneName === 'game' && this.musicScene) { this.musicScene = null; this.playMusic('game'); }
  }
  trackFor(scene) {
    const ok = (k) => TRACKS[k] && !this.missing?.has(TRACKS[k].src);
    if (this.song && scene === 'game' && ok(this.song)) return this.song; // la chanson d'une scène, le temps qu'elle passe
    if (this.juke && ok(this.juke.id)) return this.juke.id; // le juke-box du bureau passe avant tout
    if (scene === 'game') return this.gameSong(ok);
    if (scene === 'end' && this.endSong && ok(this.endSong)) return this.endSong; // la chanson de cette fin (victoire, partie perdue)
    return ok(scene) ? scene : null;
  }
  // La chanson de la partie, dans son tour : celles du thème de situation, sinon celles du palier de la compagnie. Un palier
  // tout juste franchi joue la sienne ; sinon celle qui joue continue si elle est du tour ; sinon vient celle qu'on n'a pas
  // entendue depuis le plus longtemps (d'abord les jamais entendues, dans l'ordre), sans enchaîner deux versions du même air
  // quand le tour en a un autre. ok(id) : son fichier existe.
  gameSong(ok) {
    const turn = (id) => [id, FIRST_SONG[id]].filter(Boolean).flatMap(versionsOf).filter(ok);
    this.songs = this.musicMood ? turn(this.musicMood) : [];
    if (!this.songs.length) {
      const step = this.musicTier ?? 0;
      this.songs = turn(step < 0 ? 'tier0' : `tier${Math.floor(step / 2) + 1}${step % 2 ? 'b' : ''}`); // niveau 0 : les temps sont durs
      if (!this.songs.length) this.songs = (step < 0 ? ['tier1', 'game'] : ['game']).filter(ok).slice(0, 1);
      const fresh = this.newStep;
      this.newStep = false;
      if (fresh && this.songs.length) return this.songs[0];
    }
    if (this.music && this.songs.includes(this.musicName)) return this.musicName;
    const at = (id) => this.lastPlay.get(id) ?? -1, tune = (id) => TRACKS[id].of || id;
    const oldest = [...this.songs].sort((a, b) => at(a) - at(b)), last = oldest.at(-1);
    return oldest.find((id) => at(last) < 0 || tune(id) !== tune(last)) ?? oldest[0] ?? null;
  }
  playMusic(scene, fadeIn = 2500) {
    if (!this.unlocked && !window.AndroidBridge) { this.musicScene = null; return; }
    if (this.musicHeld) { this.musicScene = null; return; } // l'intro : la corne d'abord (introHorn)
    const key = this.song && scene === 'game' ? `song:${this.song}` : this.juke ? `juke:${this.juke.id}` : scene === 'game' ? `game:${this.musicTier ?? 0}:${this.musicMood || ''}` : scene === 'end' ? `end:${this.endSong || ''}` : scene;
    if (key === this.musicScene) return;
    this.musicScene = key;
    const name = this.trackFor(scene);
    const track = TRACKS[name];
    if (!track || !this.musicOn(scene)) { this.fadeOutMusic(); return; }
    // Le juke-box suit son mode ; une chanson de la partie ne boucle que si elle est seule à son tour.
    const loop = this.juke && name === this.juke.id ? this.juke.mode === 'one' : track.loop && (scene !== 'game' || this.songs.length < 2);
    if (this.music && this.musicSrc === track.src) { this.music.loop = loop; return; } // même morceau : il continue
    // Le morceau en cours ne s'efface que quand le suivant joue vraiment : si la seconde
    // chanson d'un niveau n'existe pas, la première continue sans reprendre au début.
    const prev = this.music, prevSrc = this.musicSrc, prevKind = this.musicKind, prevName = this.musicName;
    const el = new Audio(track.src);
    el.loop = loop;
    el.volume = 0;
    el.musicBase = track.volume;
    // Juke-box « à la suite » : le morceau fini, on passe au suivant débloqué.
    el.addEventListener('ended', () => {
      if (this.music === el && this.song === name && this.songHold === name) { if (!this.songFinal) { el.currentTime = track.loopTo || 0; el.play().catch(() => {}); } return; } // tenue : la boucle reprend après l'ouverture ; après le final, le silence
      if (this.music === el && this.song === name) { this.song = null; this.musicScene = null; this.playMusic(this.sceneName); return; } // la chanson finie, la partie reprend sa musique
      if (this.music !== el) return;
      if (this.juke?.id !== name) { // une chanson de la partie est finie : la suivante du tour, sans fondu (rien à couvrir)
        if (scene !== 'game') return;
        this.music = null; this.musicSrc = null; this.musicScene = null;
        this.playMusic('game', 300);
        return;
      }
      if (this.juke.mode !== 'all') return;
      const next = this.juke.next(this.juke.id);
      if (next === this.juke.id) { el.currentTime = 0; el.play().catch(() => {}); return; }
      this.juke.id = next;
      this.onJuke?.();
      this.musicScene = null;
      this.playMusic(this.sceneName);
    });
    // Tous les morceaux lancés et pas encore éteints : deux demandes coup sur coup (entrée en
    // partie, puis niveau de la compagnie) ne doivent pas laisser l'ancien morceau tourner.
    (this.live ??= new Set()).add(el);
    el.addEventListener('error', () => {
      (this.missing ||= new Set()).add(track.src);
      this.live.delete(el);
      if (this.song === name) this.song = null;
      if (this.music !== el) return;
      if (prev && !prev.paused && prevKind === 'game' && scene === 'game') { this.music = prev; this.musicSrc = prevSrc; this.musicKind = prevKind; this.musicName = prevName; return; }
      this.stopOthers(null);
      this.music = null; this.musicSrc = null;
      // Fichier absent : on se rabat sur le morceau suivant (première chanson, puis jeu.mp3).
      if (scene === 'game' && name !== 'game') { this.musicScene = null; this.playMusic('game'); }
      if (scene === 'end' && name !== 'end') { this.musicScene = null; this.playMusic('end'); } // sans la chanson de cette victoire : victoire.mp3
    });
    el.play().then(() => {
      if (this.music !== el) { el.pause(); this.live.delete(el); return; }
      if (this.paused) el.pause(); // son coupé entre-temps : il reprendra au retour (resume)
      this.stopOthers(el); // le nouveau morceau joue : tous les autres s'effacent
      markHeard(name); // débloqué pour le juke-box
      this.lastPlay.set(name, Date.now());
      writeJSON(KEYS.songTurn, Object.fromEntries(this.lastPlay));
      this.fade(el, () => this.musicLevel(track.volume), this.song === name ? 300 : fadeIn); // une chanson de scène entre tout de suite
      // La musique couvre un peu l'ambiance.
      if (this.ambBus) this.ambBus.gain.setTargetAtTime(0.6, this.ctx.currentTime, 1);
    }).catch(() => {});
    this.music = el;
    this.musicSrc = track.src;
    this.musicName = name;
    this.musicKind = scene;
  }
  // La chanson de l'écran de fin qui joue vraiment (celle de la victoire, ou victoire.mp3 si son fichier manque) et sa
  // position en secondes : les films de fin la suivent. null si rien ne joue (tout le son coupé, lecture bloquée, autre écran) :
  // le film suit alors sa propre horloge. Une chanson finie rend sa durée.
  endPlaying() {
    const el = this.music;
    if (this.sceneName !== 'end' || !el || (el.paused && !el.ended)) return null;
    return { id: this.musicName, t: el.currentTime };
  }
  // « Revoir le film » (endfilms.js) : la chanson de fin repart du début avec le film, même finie ; sinon le film, calé sur
  // elle, sauterait à sa fin. song : la sienne, que le générique a pu remplacer entre-temps.
  restartEndSong(song) {
    this.setScene('end', song);
    const el = this.music;
    if (!el) return;
    el.currentTime = 0;
    if (!this.paused) el.play().catch(() => {});
  }
  // L'intro (ui/intro.js) : une seule corne avant la chanson d'accueil (choix du propriétaire, 2026-12-14).
  // holdMusic(true) retient la musique ; holdMusic(false) la laisse entrer (sans effet si rien n'est retenu).
  holdMusic(on) {
    if (!on && !this.musicHeld) return;
    this.musicHeld = on;
    this.musicScene = null;
    if (on) this.fadeOutMusic(); else this.playMusic(this.sceneName);
  }
  // La corne du caboteur : la corne d'ambiance du port attend son tour suivant, et la musique
  // entre quand la corne s'est tue (tout de suite si les bruitages sont coupés).
  async introHorn() {
    const c = this.ctx;
    let len = 0;
    if (c) {
      await c.resume().catch(() => {});
      const ev = S.SCENES.title.events.horn;
      if (this.sceneName === 'title') this.state.horn = c.currentTime + ev.every[0] + Math.random() * (ev.every[1] - ev.every[0]);
      len = this.play('depart') || 0;
    }
    setTimeout(() => this.holdMusic(false), len * 1000);
  }
  // Efface tous les morceaux en cours sauf `keep`.
  stopOthers(keep) {
    for (const o of [...(this.live || [])]) {
      if (o === keep) continue;
      this.live.delete(o);
      this.fade(o, 0, 1200, () => o.pause());
    }
  }
  fadeOutMusic() {
    this.music = null;
    this.musicSrc = null;
    if (this.ambBus) this.ambBus.gain.setTargetAtTime(1, this.ctx.currentTime, 1);
    this.stopOthers(null);
  }
  // to : volume visé, ou fonction qui le donne (suit un réglage changé pendant le fondu).
  fade(el, to, ms, done) {
    const from = el.volume, start = performance.now(), id = {};
    el.fading = id;
    const step = () => {
      if (el.fading !== id) return; // un autre fondu a pris la main
      const k = Math.min(1, (performance.now() - start) / ms);
      const target = typeof to === 'function' ? to() : to;
      el.volume = Math.max(0, Math.min(1, from + (target - from) * k));
      if (k < 1) requestAnimationFrame(step); else { el.fading = null; done?.(); }
    };
    requestAnimationFrame(step);
  }

  // Touche patron : tout se tait (le morceau reprendra où il s'est arrêté), même si la fenêtre
  // repasse au premier plan entre-temps.
  hush(on) {
    this.hushed = on;
    if (on) this.suspend(); else if (!document.hidden) this.resume();
  }
  suspend() {
    this.paused = true;
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend();
    this.music?.pause();
  }
  resume() {
    if (this.hushed) return;
    this.paused = false;
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    if (this.music && !this.music.ended) this.music.play().catch(() => {}); // une chanson finie ne repart pas
  }
}
