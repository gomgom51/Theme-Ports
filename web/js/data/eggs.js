import { ALL_SHIP_NAMES } from './names.js';

// Œufs de Pâques des noms : certains noms de navire, de compagnie ou de capitaine cachent un clin d'œil. Rien qui
// compte (choix du propriétaire, 2026-12-05) : un mot au baptême, une brève dans le journal, une ligne du journal de
// bord, un son, une touche sur la carte. Jamais d'argent, de chances ni de record : aucun nom ne doit devenir un passage
// obligé. Seuls les navires, compagnies et capitaines du joueur font leur effet (ui/eggs.js, ui/audio.js, ui/mapeggs.js ;
// les capitaines bagarreurs, sim/brawl.js).
//
// Pour en ajouter un : une entrée dans EASTER_EGGS ; le minimum est { kind, names, toast }. Tout nom reconnu joue le
// son du secret trouvé (sons/nom-reconnu.mp3) ; le reste est facultatif. Noms connus bienvenus (choix du
// propriétaire, 2026-12-05) : le jeu montre qu'il les reconnaît, avec ses propres mots, sons et touches, jamais une
// réplique, une image ou un son de l'œuvre (et rien de Nintendo). Ajouter l'entrée anglaise du `toast` dans i18n/en.js.
//   id      : identifiant (facultatif : le premier nom, simplifié ; utile pour COMBOS et le fichier son)
//   kind    : 'ship' (nom du navire, ✎ sur sa fiche), 'company' (nom de la compagnie, écran de nouvelle partie),
//             'captain' (nom du capitaine, proposé au premier point d'expérience)
//   names   : les noms qui le déclenchent (majuscules, accents, ponctuation, article « le / la / les / l' / the » et
//             « capitaine / captain » en tête sont ignorés : « le nautilus » = « Nautilus »). Jamais un nom que le jeu
//             donne tout seul (data/names.js, SHIP_NAMES, CAPTAIN_NAMES) : l'œuf récompense un nom tapé.
//   word    : le nom suffit comme mot entier n'importe où dans le nom tapé (« Reine Elsa », « Elsa II », « Elsa's Pride »,
//             jamais « Elsass » ni « Kelsa ») ; un nom exact d'un autre œuf passe avant (eggFor)
//   toast   : un petit mot affiché au baptême (texte français, entrée anglaise dans i18n/en.js)
//   news    : (navire ou compagnie, compagnie) → une brève du journal au baptême (Le Perroquet bourré)
//   map     : effet(s) sur la carte, en mer (ui/mapeggs.js), un nom ou une liste.
//             Le sillage devient autre chose : 'reactor' (réacteurs, couleur `glow`), 'snow' (banquise, cristaux de neige,
//             navire enneigé), 'halo' (vaisseau fantôme : coque transparente, brume verte), 'aura' (voile de lumière à pleine
//             vitesse, couleur `aura` : 'gold' sans rien dire, 'blue', 'white'), 'bubbles' (bulles, fanal devant l'étrave, il
//             plonge de temps en temps), 'cola' (à bulles), 'tide' (eau turquoise et fleurs), 'ribbon' (deux rubans),
//             'rainbow' (arc-en-ciel), 'silent' (pas d'écume, il plonge), 'comet' (queue de comète), 'piano' (touches de piano). Par-dessus le sillage : 'glint' (poudre d'or et
//             reflets, une affaire en or à bord), 'speed' (coups de pinceau à pleine vitesse), 'sway' (il titube),
//             'treasure' (l'or de 'glint', toujours).
//             Autour du navire : 'stelmo' (feux aux mâts la nuit), 'flag' (pavillon pirate), 'whale' (baleine blanche),
//             'clone' (jusqu'à quatre doubles pendant 4 s), 'fishing' (il pêche à la poupe), 'gleam' (si propre qu'il
//             brille : petites étoiles sur le dessus), 'rings' (ronds au lieu de sa fumée, lumière à l'étrave), 'notes'
//             (notes de musique), 'doves', 'parrot' (oiseaux qui tournent autour), 'balloon' (ballon au bout d'un fil),
//             'iceberg' (il le suit, plus près chaque année), 'dragon' (un voyage sur `breathEvery`, des flammes
//             jaillissent de l'étrave 3 s ; sa voix `breathFile`, un fichier pour les deux langues, part avec elles),
//             'requiem' (notes blanches), 'white' (coque toute blanche) ; et, dessinés dans ui/eggtouches.js et ui/eggcrew.js : 'spout' (il
//             souffle comme une baleine), 'fog' (la brume l'avale et le rend), 'roc' (l'ombre d'un oiseau géant), 'fuses'
//             (mèches allumées à l'étrave), 'dolphins', 'islet' (son île le suit), 'garland' (guirlande, cadeaux à l'eau,
//             rennes attelés), 'sirens' (deux sirènes sur un rocher), 'caravels', 'fighters' (deux qui l'escortent), 'saucer' (une soucoupe
//             tourne autour), 'beams' (salves de lumière), 'transport' (il scintille, s'efface et revient), 'eyes' (deux
//             yeux rouges s'allument à l'étrave et balaient la mer), 'liquid' (navire de métal liquide : il fond en flaque
//             et se relève), 'cuts' (trois coups de sabre dans l'eau), 'tangerines' (mandarines dans le
//             sillage), 'bloom' (tirs qui s'ouvrent en fleur), 'hearts' (cœurs au lieu de sa fumée), 'petals' (pluie de
//             pétales), 'arms' (des bras rament), 'shark' (un requin-baleine sous l'eau), 'haki' (éclairs noirs),
//             'fireflies' (lucioles de feu), 'room' (un dôme où il change de place), 'cracks' (l'air se fend), 'trap' (un casier à
//             homards flotte devant, il l'évite et le casier claque dans le vide), 'farewell' (des pétales rouges et blancs
//             s'envolent de lui), 'sparks' (on soude sur le pont), 'crescent' (un croissant de lune se reflète à côté de lui),
//             'thrust' (une estocade d'argent à l'étrave), 'cards' (des cartes tournent autour de lui), 'lamps' (tous ses feux
//             allumés). Le navire lui-même bouge : 'stretch' (il s'étire), 'leap' (il bondit hors de l'eau), 'pieces' (il se
//             démonte), 'joy' (il plonge, puis saute de joie), 'disguise' (il est un autre navire pendant 4 s)
//   Son (ui/audio.js) :
//     file  : web/sons/oeufs/<file>.mp3 ; sans fichier, le son synthétisé `synth` joue
//     voice : le fichier est une voix, en deux prises : <file>-fr.mp3 et <file>-en.mp3, selon la langue du joueur
//             (l'autre prise tant que celle de sa langue manque)
//     nameFile, nameVoice : une voix de baptême à part (au lieu de `file` au baptême), même règle que file / voice ;
//             une liste de fichiers : l'un d'eux au hasard à chaque baptême
//     synth : son du jeu en secours : 'sonar', 'ghost', 'fanfare' (ou rien : silence sans fichier)
//     on    : quand il joue : 'rename' (au baptême du navire ou du capitaine, à la création de la compagnie),
//             'depart' (après la corne ; un capitaine : au départ de son navire, après le son du navire si celui-ci en a
//             un ce jour-là, sauf si c'est le même), 'arrive'
//     every : au départ, seulement un départ sur `every` (le premier après le baptême, puis tous les `every`)
//     homeFile, homeVoice, homeEvery, homeToast : capitaine : son retour au port d'attache de la compagnie (une voix, même
//             règle que file / voice, et un mot) : le premier retour après le baptême, puis un retour sur `homeEvery`
//             (compte gardé sur le navire, `ship.eggHome` ; le son d'arrivée du navire, s'il en a un, passe avant)
//     arriveFile, arriveVoice, arriveEvery : une voix à l'arrivée au port (même règle que file / voice), navire ou capitaine :
//             la première arrivée après le baptême, puis une arrivée sur `arriveEvery` (le son d'arrivée `on: ['arrive']`
//             du navire passe avant ; si celles du navire et du capitaine tombent ensemble, celle du navire)
//     repelFile, repelVoice : une voix quand le navire repousse des pirates ou gagne une bagarre sur les quais (même règle
//             que file / voice), à chaque fois
//     fightFile, fightVoice : une voix au début de chaque bagarre sur les quais et de chaque attaque de pirates du navire
//     loseFile, loseVoice : une voix quand le navire perd une bagarre ou se fait piller par des pirates (après fightFile)
//     replaceHorn : au départ, le son remplace la corne au lieu de la suivre
//     iceBell : trois coups de cloche au départ vers un port d'hiver (HOME.winter)
//   only    : navire ou capitaine : l'identifiant d'une compagnie ; le nom ne fait son effet que chez elle (un prénom ou un
//             mot de tous les jours, qui ne doit surprendre personne ailleurs)
//   eldest  : compagnie : l'effet de carte (comme `map`) que porte son plus vieux navire, et lui seul (ui/mapeggs.js)
//   farewell: compagnie : sa voix et son mot reviennent quand un de ses navires se perd en mer, ou quand elle en vend un qui a
//             fait plus de `farewell` voyages (ui/eggs.js, farewell)
//   search  : compagnie : le mot ajouté quand une fouille ne trouve rien
//   askSail : compagnie : chaque départ donné à la main demande confirmation (ui/eggs.js, sailAsk)
//   day     : compagnie : un jour dit (« AAAA-MM-JJ ») ; ce jour-là, le mot `dayToast` et la brève `dayNews`, deux fonctions
//             (compagnie) → texte (ui/eggs.js, eggsDaily)
//   pickRoute, toastBusy : navire : au baptême, il choisit lui-même sa destination (ui/eggs.js, pickRoute) ; s'il ne peut
//             pas (en mer, contrat en cours…), le mot `toastBusy` au lieu de `toast`
//   song    : navire ou capitaine : au baptême, cette chanson (clé de TRACKS, ui/audio.js) passe une fois à la place de la
//             musique de la partie et se débloque au juke-box (ui/jukebox.js, earnedTracks : même lue dans les sauvegardes)
//   cash    : capitaine : le mot à chaque encaissement (contrat ou vente de négoce) de son navire
//   wager   : capitaine : un tour du monde (360° de longitude dans le même sens) en moins de `wager` jours
//   fight   : capitaine : il cherche toujours la bagarre sur les quais (sim/brawl.js : dès qu'un équipage rival est à quai
//             avec lui, à pile ou face) ; `beats` : les œufs qu'il bat toujours, dès qu'ils sont dans le même port
// Un nom de capitaine marche aussi pour un navire, pour la voix seulement (voiceEggFor, plus bas) ; pas l'inverse.
export const EASTER_EGGS = [
  // Navires
  { id: 'nautilus', kind: 'ship', names: ['Nautilus'], file: 'nautilus', synth: 'sonar', on: ['rename', 'depart'], toast: 'Mobilis in mobili.', map: 'bubbles' },
  { id: 'hollandais', kind: 'ship', names: ['Hollandais volant', 'Flying Dutchman', 'Vliegende Hollander'], file: 'hollandais', synth: 'ghost', on: ['rename', 'depart', 'arrive'], toast: 'On dit qu\'il ne touche jamais terre…', map: ['halo', 'stelmo'] },
  { id: 'ivre', kind: 'ship', names: ['Bateau ivre', 'Drunken Boat'], file: 'bateau-ivre', voice: true, on: ['rename'], toast: 'Comme je descendais des Fleuves impassibles…', map: 'sway' },
  { id: 'pequod', kind: 'ship', names: ['Pequod', 'Péquod'], file: 'pequod', voice: true, on: ['rename'], toast: 'Appelez-moi Ismaël.', map: 'whale' },
  { id: 'argo', kind: 'ship', names: ['Argo'], file: 'argo', voice: true, on: ['rename'], toast: 'Cap sur la Toison d\'or !', map: 'glint' },
  { id: 'titanic', kind: 'ship', names: ['Titanic'], file: 'titanic', voice: true, on: ['rename'], toast: 'Insubmersible, paraît-il…', iceBell: true, map: 'iceberg',
    arriveFile: 'titanic-arrivee', arriveVoice: true, arriveEvery: 20, // il coule cinq ans après son baptême : ICEBERG plus bas
    news: (ship, co) => `${co.name} baptise un navire ${ship.name} : les assureurs s'étranglent.` },
  // Pavillon pirate ; le Black Pearl rit au lieu de sonner la corne, un départ sur dix (« scary laugh », sergequadrado,
  // Pixabay). Jamais « Perle Noire » : c'est un nom que le jeu donne tout seul.
  { id: 'black-pearl', kind: 'ship', names: ['Black Pearl'], file: 'black-pearl', on: ['rename', 'depart'], every: 10, replaceHorn: true, toast: 'Pavillon noir hissé, capitaine.', map: 'flag' },
  { id: 'going-merry', kind: 'ship', names: ['Going Merry', 'Vogue Merry'], file: 'going-merry', voice: true, on: ['rename'], toast: 'Petit navire, grand cœur.', map: 'flag' },
  { id: 'thousand-sunny', kind: 'ship', names: ['Thousand Sunny'], file: 'thousand-sunny', voice: true, on: ['rename'], toast: 'Le plein de cola, et en avant !', map: ['flag', 'cola', 'leap'] },
  // Vaisseaux : une lueur de réacteur à la poupe. Salve de laser au lieu de la corne, un départ sur dix (« laser 1 »,
  // freesound_community, Pixabay : six tirs). Pour l'Empereur, un départ sur vingt. Voix faites par l'auteur du jeu (Suno) :
  // l'Empereur et Valve en une prise (anglais, pour les deux langues), Serenity en deux (fr / en).
  { id: 'phalanx', kind: 'ship', names: ['Phalanx', 'Phallanx'], file: 'phalanx', synth: 'fanfare', on: ['rename', 'depart'], every: 20, toast: 'Pour l\'Empereur !', map: 'reactor', glow: '#d6e4ff' },
  { id: 'serenity', kind: 'ship', names: ['Serenity'], file: 'serenity', voice: true, on: ['rename'], toast: 'Je suis une feuille dans le vent. Regardez-moi planer.', map: 'reactor', glow: '#ffc861' },
  { id: 'enterprise', kind: 'ship', names: ['USS Enterprise', 'Enterprise'], file: 'salve-laser', nameFile: 'enterprise', nameVoice: true, on: ['rename', 'depart'], every: 10, replaceHorn: true, toast: 'Cap sur des eaux inexplorées.', map: 'reactor', glow: '#6fd3ff' },
  { id: 'falcon', kind: 'ship', names: ['Millennium Falcon', 'Millenium Falcon', 'Faucon Millenium', 'Faucon Millennium'], file: 'salve-laser', on: ['rename', 'depart'], every: 10, replaceHorn: true, nameFile: 'falcon', nameVoice: true, toast: 'Un vieux tas de boulons… mais le plus rapide du port.', map: 'reactor', glow: '#b4ecff' },
  // L'Arcadia et l'Hypérion : le son et la lueur des autres vaisseaux ; l'Arcadia hisse en plus le pavillon noir (choix du
  // propriétaire, 2026-12-14). Leurs capitaines (Albator, Raynor) plus bas, et leur voix ensemble dans COMBOS.
  { id: 'arcadia', kind: 'ship', names: ['Arcadia', 'Atlantis', 'Atlantide'], file: 'salve-laser', on: ['rename', 'depart'], every: 10, replaceHorn: true, nameFile: 'arcadia', nameVoice: true,
    toast: 'Un pavillon à tête de mort flotte à la poupe.', map: ['flag', 'reactor'], glow: '#9dffc4' },
  { id: 'hyperion', kind: 'ship', names: ['Hyperion', 'Hypérion'], file: 'salve-laser', on: ['rename', 'depart'], every: 10, replaceHorn: true, nameFile: 'hyperion', nameVoice: true,
    toast: 'Un vieux croiseur cabossé, mais toujours debout.', map: 'reactor', glow: '#ffa66b' },
  // Octobre Rouge : le sonar de l'auteur du jeu au lieu de la corne, deux pings (3 s, pour ne pas le confondre avec le
  // ping qui repère un navire ou une ville sur la carte), un départ sur dix ; son commandant (Ramius) plus bas.
  { id: 'octobre-rouge', kind: 'ship', names: ['Octobre Rouge', 'Red October', 'Krasny Oktyabr'], file: 'octobre-rouge-sonar', on: ['depart'], every: 10, replaceHorn: true,
    nameFile: 'octobre-rouge', nameVoice: true, toast: 'Un navire qui ne fait pas plus de bruit qu\'une ombre.', map: 'silent' },
  { id: 'gandalf', kind: 'ship', names: ['Gandalf', 'Gandalf le Gris', 'Gandalf the Grey', 'Gandalf le Blanc', 'Gandalf the White', 'Mithrandir'],
    toast: 'Un vieux navire gris, qui ne se presse jamais.', arriveFile: 'gandalf', arriveVoice: true, arriveEvery: 20, map: 'rings' },
  { id: 'tatiana', kind: 'ship', names: ['Tatiana'], toast: 'Le plus beau bateau du port.', nameFile: ['tatiana-bateau', 'tatiana-beau'], file: 'tatiana-bon-vent', on: ['depart'], every: 10,
    arriveFile: 'tatiana-arrivee', arriveEvery: 15, map: 'dragon', breathFile: 'tatiana-magie', breathEvery: 10 },
  // Skynet (choix du propriétaire, 2026-12-15) : un mot au baptême, navire ou capitaine (plus bas) ; leur compagnie, Cyberdyne.
  // Le navire choisit lui-même sa première route (`pickRoute`, ui/eggs.js) : une destination réglée, il ne part pas seul.
  { id: 'skynet', kind: 'ship', names: ['Skynet'], toast: 'Le navire a choisi sa première route tout seul. Personne n\'a osé le contredire.', pickRoute: true,
    toastBusy: 'Le navire calcule déjà sa prochaine route. Personne n\'ose lui demander laquelle.', map: 'liquid' },
  // Grand Taurus (choix du propriétaire, 2026-12-16) : sa chanson « Level Up » passe une fois à la place de la musique
  // de la partie et se débloque au juke-box, navire ou capitaine (plus bas).
  { id: 'grand-taurus', kind: 'ship', names: ['Grand Taurus'], song: 'levelUp', toast: 'Une nouvelle chanson se débloque au juke-box du bureau.', map: 'notes' },
  // Sailor Moon (choix du propriétaire, 2026-12-15) : sa phrase, navire ou capitaine (plus bas).
  { id: 'sailor-moon', kind: 'ship', names: ['Sailor Moon', 'Sailormoon'], toast: 'Ce n\'est pas tout à fait le genre de marins qu\'on avait en tête en faisant ce jeu…', map: 'ribbon' },
  // Encore des légendes et des équipages de dessins animés (choix du propriétaire, 2026-12-25 : « All ») ; la suite plus bas.
  // Leur voix au baptême : les gens du port parlent d'eux, jamais eux-mêmes (choix du propriétaire, même jour).
  { id: 'moby-dick', kind: 'ship', names: ['Moby Dick', 'Moby-Dick'], file: 'moby-dick', voice: true, on: ['rename'], toast: 'Tout blanc, et pas commode.', map: ['white', 'spout'] },
  { id: 'mary-celeste', kind: 'ship', names: ['Mary Celeste', 'Marie Céleste'], file: 'mary-celeste', voice: true, on: ['rename'], toast: 'La table est mise. Il n\'y a personne.', map: 'fog' },
  { id: 'goldorak', kind: 'ship', names: ['Goldorak', 'Grendizer'], file: 'goldorak', voice: true, on: ['rename'], toast: 'Il va falloir un quai plus grand.', map: 'saucer' },
  { id: 'oro-jackson', kind: 'ship', names: ['Oro Jackson'], file: 'oro-jackson', voice: true, on: ['rename'], toast: 'Un navire qui a tout vu, même le bout du monde.', map: 'treasure' },
  { id: 'polar-tang', kind: 'ship', names: ['Polar Tang'], file: 'polar-tang', voice: true, on: ['rename'], toast: 'Un sous-marin jaune vif. Pour la discrétion, on repassera.', map: 'bubbles' },
  // Étoile de la Mort (choix du propriétaire, 2026-12-27) : un sillage vert, et rien d'autre. Ni image, ni son, ni
  // moment de l'œuvre : c'est sa règle pour les noms les plus connus.
  { id: 'etoile-mort', kind: 'ship', names: ['Death Star', 'Étoile de la Mort', 'Étoile Noire'], file: 'etoile-mort', voice: true, on: ['rename'], toast: 'Un nom à faire fuir les clients. La peinture, elle, est très jolie.', map: 'reactor', glow: '#8dff9e' },
  // Les navires d'Expedition 33 (plus bas, son équipage).
  { id: 'esquie', kind: 'ship', names: ['Esquie'], file: 'esquie', voice: true, on: ['rename'], toast: 'Le plus gros câlin du port. Il flotte, et ça l\'étonne encore.', map: 'joy' },
  { id: 'lumiere', kind: 'ship', names: ['Lumière'], only: 'expedition-33', file: 'lumiere', voice: true, on: ['rename'], toast: 'Toutes les lampes du bord sont allumées. Même à midi.', map: 'lamps' },
  { id: 'expedition-34', kind: 'ship', names: ['Expedition 34'], file: 'expedition-34', voice: true, on: ['rename'], toast: 'Chaque chose en son temps.' },
  // Compagnies
  { id: 'indes', kind: 'company', names: ['Compagnie des Indes', 'Compagnie des Indes orientales', 'Compagnie française des Indes orientales', 'French East India Company'],
    file: 'indes', voice: true, on: ['rename'], toast: 'Les vieilles routes des Indes vous attendent.', news: (co) => `${co.name} renaît, deux siècles et demi après sa dissolution.` },
  { id: 'pda', kind: 'company', names: ['Port d\'attache'], file: 'port-attache', voice: true, on: ['rename'],
    toast: 'Le nom est pris… mais on vous le prête.', news: (co) => `Une compagnie s'appelle ${co.name} : on se demande d'où lui vient l'idée.` },
  { id: 'rien', kind: 'company', names: ['Rien à déclarer', 'Nothing to declare'], file: 'rien-a-declarer', voice: true, on: ['rename'], search: 'Rien à déclarer, en effet.' },
  { id: 'valve', kind: 'company', names: ['Valve', 'Valve Corporation', 'Valve Software'], file: 'valve', on: ['rename'], toast: 'Ici, on ne gagne pas en ne faisant rien.' },
  { id: 'microsoft', kind: 'company', names: ['Microsoft', 'Microsoft Corporation'], file: 'microsoft', voice: true, on: ['rename'], toast: 'Chaque départ demandera votre autorisation.', askSail: true },
  { id: 'tatiana-co', kind: 'company', names: ['Tatiana'], toast: 'Bienvenue chez Tatiana.', file: 'tatiana-bienvenue', on: ['rename'] },
  // Cyberdyne (choix du propriétaire, 2026-12-15 : « 2,5 years left… ») : le compte à rebours au début de partie, puis le
  // jour dit, un mot et une brève (ui/eggs.js, eggsDaily).
  { id: 'cyberdyne', kind: 'company', names: ['Cyberdyne', 'Cyberdyne Systems'], toast: 'Plus que deux ans et demi…', day: '2029-08-29',
    dayToast: (co) => `Les ordinateurs de ${co.name} ont refusé de s'éteindre cette nuit. Sans doute rien de grave.`,
    dayNews: (co) => `Panne étrange chez ${co.name} : les serveurs du siège ne répondent plus qu'à eux-mêmes.` },
  // Electronic Arts (choix du propriétaire, 2026-12-15) : sa phrase.
  { id: 'ea', kind: 'company', names: ['Electronic Arts', 'EA', 'EA Games'], toast: 'Laissez-moi deviner quelle victoire vous visez…' },
  // Expedition 33 (choix du propriétaire, 2026-12-29) : sa phrase, dite et écrite ; rien d'autre de l'œuvre, et aucun
  // dévoilement de son histoire.
  { id: 'expedition-33', kind: 'company', names: ['Expedition 33', 'Clair Obscur Expedition 33'], file: 'ceux-qui-viendront', voice: true, on: ['rename'], toast: 'Pour ceux qui viendront après.', eldest: 'farewell', farewell: 33,
    news: (co) => `${co.name} ouvre ses bureaux. Nos reporters cherchent encore les trente-deux premières.`,
    day: '2033-01-01', dayNews: (co) => `Enfin 2033. ${co.name} jure que ce nom était prévu.` },
  // Capitaines
  { id: 'nemo', kind: 'captain', names: ['Nemo'], toast: 'Personne ne m\'a jamais vu à terre.', file: 'nemo', voice: true, on: ['rename'], map: 'bubbles' },
  { id: 'achab', kind: 'captain', names: ['Achab', 'Ahab'], file: 'achab', voice: true, on: ['rename'], toast: 'Elle est là, quelque part…', map: 'whale' },
  { id: 'flint', kind: 'captain', names: ['Flint'], toast: 'Un perroquet s\'installe sur l\'épaule du capitaine.', cash: 'Pièces de huit ! Pièces de huit !', file: 'flint', voice: true, on: ['rename'], cashEvery: 4, map: 'parrot' },
  { id: 'fogg', kind: 'captain', names: ['Fogg', 'Phileas Fogg', 'Mr Fogg', 'Monsieur Fogg'], file: 'fogg', voice: true, on: ['rename'], toast: 'Je parie que je fais le tour du monde en quatre-vingts jours.', wager: 80,
    arriveFile: 'fogg-arrivee', arriveVoice: true, arriveEvery: 20, map: 'balloon' },
  // Luffy : son cri japonais au baptême, sa voix (même comédienne) au départ, le premier puis un sur 10 (choix du propriétaire, 2026-12-14).
  { id: 'luffy', kind: 'captain', names: ['Luffy', 'Monkey D. Luffy'], toast: 'Un chapeau de paille sur la passerelle.', nameFile: 'luffy',
    file: 'luffy-depart', voice: true, on: ['depart'], every: 10, map: ['flag', 'stretch'] },
  { id: 'gandalf-cap', kind: 'captain', names: ['Gandalf', 'Gandalf le Gris', 'Gandalf the Grey', 'Gandalf le Blanc', 'Gandalf the White', 'Mithrandir'],
    toast: 'Un capitaine au chapeau pointu prend la barre.', arriveFile: 'gandalf', arriveVoice: true, arriveEvery: 20, map: 'rings' },
  { id: 'ulysse', kind: 'captain', names: ['Ulysse', 'Ulysses', 'Odysseus', 'Ulisse'], toast: 'Le plus long chemin vers le port d\'attache.', file: 'ulysse', voice: true, on: ['depart'], every: 10,
    homeFile: 'ulysse-retour', homeVoice: true, homeEvery: 5, homeToast: 'Ithaque, enfin : le capitaine est rentré au port d\'attache.', map: 'sirens' },
  { id: 'kirk', kind: 'captain', names: ['Kirk', 'James Kirk', 'James T. Kirk'], toast: 'Le capitaine prend la passerelle, un sourire en coin.', file: 'enterprise', voice: true, on: ['rename'], map: 'transport' },
  { id: 'picard', kind: 'captain', names: ['Picard', 'Jean-Luc Picard'], toast: 'Le capitaine tire sur sa vareuse, et l\'on met le cap.', file: 'enterprise', voice: true, on: ['rename'], map: 'transport' },
  { id: 'spock', kind: 'captain', names: ['Spock'], toast: 'Un capitaine d\'une logique implacable.', file: 'enterprise', voice: true, on: ['rename'], map: 'transport' },
  { id: 'elsa', kind: 'captain', names: ['Elsa'], toast: 'Un vent glacé se lève dans les voiles.', file: 'elsa', voice: true, on: ['rename'], map: 'snow' },
  // Le même effet pour un navire dont le nom contient le mot Elsa (choix du propriétaire, 2026-12-13 : mot entier).
  { id: 'elsa-navire', kind: 'ship', names: ['Elsa'], word: true, toast: 'Un vent glacé se lève dans les voiles.', file: 'elsa', voice: true, on: ['rename'], map: 'snow' },
  // Goku et Vegeta cherchent toujours la bagarre sur les quais, et Goku bat toujours Vegeta (choix du propriétaire,
  // 2026-12-14 : sim/brawl.js) ; leurs répliques au début de chaque bagarre et de chaque attaque de pirates, celle de
  // l'auteur du jeu pour Goku et pour la revanche de Vegeta.
  { id: 'goku', kind: 'captain', names: ['Goku', 'Son Goku', 'Sangoku', 'San Goku'], toast: 'Les machines poussées au-delà de leurs limites !', file: 'goku', voice: true, on: ['depart'], every: 10, map: 'aura',
    fight: true, beats: ['vegeta'], fightFile: 'goku-bagarre', fightVoice: true },
  { id: 'vegeta', kind: 'captain', names: ['Vegeta', 'Végéta'], toast: 'Le prince des mers ne vise que la première place.', file: 'vegeta', voice: true, on: ['rename'], map: 'aura', aura: 'blue',
    fight: true, fightFile: 'vegeta-bagarre', fightVoice: true, loseFile: 'vegeta-revanche', loseVoice: true },
  { id: 'gohan', kind: 'captain', names: ['Gohan', 'Son Gohan', 'Sangohan', 'San Gohan'], toast: 'Calme en apparence, redoutable quand il le faut.', file: 'goku', voice: true, on: ['depart'], every: 10, map: 'aura', aura: 'white' },
  { id: 'noe', kind: 'captain', names: ['Noé', 'Noah'], toast: 'Un capitaine qui a déjà transporté bien pire.', arriveFile: 'noe', arriveVoice: true, arriveEvery: 20, map: ['rainbow', 'doves'] },
  { id: 'colomb', kind: 'captain', names: ['Christophe Colomb', 'Colomb', 'Christopher Columbus', 'Columbus', 'Cristoforo Colombo'],
    toast: 'Cap à l\'ouest, pour rejoindre l\'est.', arriveFile: 'colomb', arriveVoice: true, arriveEvery: 20, map: 'caravels' },
  { id: 'jack-sparrow', kind: 'captain', names: ['Jack Sparrow', 'Sparrow'], toast: 'Le capitaine prend la barre, d\'un pas un peu chaloupé.', file: 'jack', voice: true, on: ['rename'],
    arriveFile: 'jack-arrivee', arriveVoice: true, arriveEvery: 20, map: 'flag' },
  { id: 'naruto', kind: 'captain', names: ['Naruto', 'Naruto Uzumaki', 'Uzumaki Naruto', 'Uzumaki'], toast: 'Le nouveau capitaine semble être partout à la fois sur le pont.',
    nameFile: 'naruto-nom', nameVoice: true, file: 'naruto', voice: true, on: ['depart'], every: 10, map: 'clone' },
  // Les grands noms de l'animation japonaise (choix du propriétaire, 2026-12-14 : « juste les personnages principaux ») ;
  // nos propres répliques, celles d'Ichigo écrites par le propriétaire. Ichigo parle aussi quand son navire repousse des
  // pirates (`repelFile`, ui/eggs.js piratesRepelled) ; à pleine vitesse, des traits de vitesse (carte) ; Gon pêche depuis la poupe.
  { id: 'ichigo', kind: 'captain', names: ['Ichigo', 'Ichigo Kurosaki', 'Kurosaki Ichigo', 'Kurosaki'], toast: 'Une tignasse orange monte à la passerelle, l\'air pas commode.',
    nameFile: 'ichigo-nom', nameVoice: true, file: 'ichigo', voice: true, on: ['depart'], every: 10, repelFile: 'ichigo-pirates', repelVoice: true, map: 'speed' },
  { id: 'gon', kind: 'captain', names: ['Gon', 'Gon Freecss', 'Gon Freaks'], toast: 'Une canne à pêche dépasse déjà de la passerelle.',
    nameFile: 'gon-nom', nameVoice: true, file: 'gon', voice: true, on: ['depart'], every: 10, map: 'fishing' },
  // Albator, Livaï, Vaiana, Ramius, Raynor (choix du propriétaire, 2026-12-14) : nos répliques, au baptême et au départ
  // (le premier puis un sur 10) ; sur leur navire (l'Arcadia, Octobre Rouge, l'Hypérion), une voix du couple (COMBOS).
  { id: 'harlock', kind: 'captain', names: ['Albator', 'Harlock'], toast: 'Un capitaine balafré, cape au vent, prend la passerelle.',
    nameFile: 'harlock-nom', nameVoice: true, file: 'harlock', voice: true, on: ['depart'], every: 10, map: 'flag' },
  { id: 'levi', kind: 'captain', names: ['Levi', 'Livaï', 'Levi Ackerman', 'Livaï Ackerman'], toast: 'Le nouveau capitaine passe un doigt sur la rambarde. Il fronce les sourcils.',
    nameFile: 'levi-nom', nameVoice: true, file: 'levi', voice: true, on: ['depart'], every: 10, map: 'gleam' },
  { id: 'moana', kind: 'captain', names: ['Moana', 'Vaiana'], toast: 'Une jeune capitaine lit déjà le ciel.',
    nameFile: 'moana-nom', nameVoice: true, file: 'moana', voice: true, on: ['depart'], every: 10, map: 'tide' },
  { id: 'ramius', kind: 'captain', names: ['Ramius', 'Marko Ramius'], toast: 'Un vieux loup de mer, calme et impénétrable, prend le commandement.',
    nameFile: 'ramius-nom', nameVoice: true, file: 'ramius', voice: true, on: ['depart'], every: 10, map: 'silent' },
  { id: 'raynor', kind: 'captain', names: ['Raynor', 'Jim Raynor', 'James Raynor'], toast: 'Un ancien shérif monte à bord, l\'air de quelqu\'un qui a vu pire.',
    nameFile: 'raynor-nom', nameVoice: true, file: 'raynor', voice: true, on: ['depart'], every: 10, map: 'fighters' },
  // Ackbar (choix du propriétaire, 2026-12-27) : un casier à homards qu'il évite. Au baptême, le port parle de lui ; lui ne
  // parle qu'aux attaques de pirates et aux bagarres sur les quais. Jamais « Akbar » : un nom de tous les jours.
  { id: 'ackbar', kind: 'captain', names: ['Ackbar', 'Amiral Ackbar', 'Admiral Ackbar', 'Gial Ackbar'], file: 'ackbar', voice: true, on: ['rename'], toast: 'Il se méfie de tout. Surtout des casiers à homards.',
    fightFile: 'ackbar-bagarre', fightVoice: true, map: 'trap' },
  { id: 'skynet-cap', kind: 'captain', names: ['Skynet'], toast: 'Le nouveau capitaine ne dort jamais. L\'équipage non plus, désormais.', map: 'eyes' },
  { id: 'grand-taurus-cap', kind: 'captain', names: ['Grand Taurus'], song: 'levelUp', toast: 'Une nouvelle chanson se débloque au juke-box du bureau.', map: 'notes' },
  { id: 'sailor-moon-cap', kind: 'captain', names: ['Sailor Moon', 'Sailormoon'], toast: 'Ce n\'est pas tout à fait le genre de marins qu\'on avait en tête en faisant ce jeu…', map: 'ribbon' },
  { id: 'tatiana-cap', kind: 'captain', names: ['Tatiana'], toast: 'La capitaine prend la barre.', nameFile: 'tatiana-capitaine', file: 'tatiana-bon-vent', on: ['depart'], every: 10,
    arriveFile: 'tatiana-arrivee', arriveEvery: 15, map: 'dragon', breathFile: 'tatiana-magie', breathEvery: 10 },
  // Légendes, et capitaines des dessins animés de l'enfance (choix du propriétaire, 2026-12-25 : « All »). « Capitaine Flam »
  // se lit « Flam » (le titre en tête est ignoré).
  { id: 'sinbad', kind: 'captain', names: ['Sinbad', 'Sindbad', 'Sinbad le Marin', 'Sindbad le Marin', 'Sinbad the Sailor', 'Sindbad the Sailor'], file: 'sinbad', voice: true, on: ['rename'], toast: 'Sept voyages derrière lui. Le huitième commence ici.', map: 'roc' },
  { id: 'barbe-noire', kind: 'captain', names: ['Barbe Noire', 'Blackbeard', 'Edward Teach', 'Marshall D. Teach'], file: 'barbe-noire', voice: true, on: ['rename'], toast: 'Des mèches fument dans sa barbe. Tout le port regarde ailleurs.', map: ['flag', 'fuses'] },
  { id: 'neptune', kind: 'captain', names: ['Neptune', 'Poséidon'], file: 'neptune', voice: true, on: ['rename'], toast: 'Le propriétaire des lieux prend la barre.', map: 'dolphins' },
  { id: 'robinson', kind: 'captain', names: ['Robinson Crusoé', 'Robinson Crusoe'], file: 'robinson', voice: true, on: ['rename'], toast: 'Vingt-huit ans sur une île, et il veut déjà repartir en mer.', map: 'islet' },
  { id: 'pere-noel', kind: 'captain', names: ['Père Noël', 'Papa Noël', 'Santa Claus', 'Santa', 'Father Christmas'], file: 'pere-noel', voice: true, on: ['rename'], toast: 'Une seule livraison par an, mais quel carnet d\'adresses.', map: 'garland' },
  { id: 'flam', kind: 'captain', names: ['Capitaine Flam', 'Captain Future'], file: 'flam', voice: true, on: ['rename'], toast: 'Quand il ne reste plus qu\'un seul espoir…', map: 'comet' },
  { id: 'actarus', kind: 'captain', names: ['Actarus', 'Duke Fleed'], file: 'actarus', voice: true, on: ['rename'], toast: 'Un prince venu de très loin, très à l\'aise avec les chevaux.', map: 'saucer' },
  { id: 'cobra', kind: 'captain', names: ['Cobra'], file: 'cobra', voice: true, on: ['rename'], toast: 'Un cigare, un sourire, et un bras gauche dont il ne parle jamais.', map: 'beams' },
  // L'équipage au chapeau de paille et ceux qu'il croise (choix du propriétaire, 2026-12-25 : « more from one piece »).
  // Jamais « Ace », « Law » ni « Robin » seuls : des noms de tous les jours.
  { id: 'zoro', kind: 'captain', names: ['Zoro', 'Roronoa Zoro', 'Zoro Roronoa'], file: 'zoro', voice: true, on: ['rename'], toast: 'Le nouveau capitaine est parti vers la gauche. Le port est à droite.', map: 'cuts' },
  { id: 'nami', kind: 'captain', names: ['Nami'], file: 'nami', voice: true, on: ['rename'], toast: 'Elle a déjà lu le vent, et recompté la caisse.', map: 'tangerines' },
  { id: 'usopp', kind: 'captain', names: ['Usopp', 'Ussop'], file: 'usopp', voice: true, on: ['rename'], toast: 'À l\'entendre, il a déjà commandé toute une flotte.', map: 'bloom' },
  { id: 'sanji', kind: 'captain', names: ['Sanji', 'Vinsmoke Sanji'], file: 'sanji', voice: true, on: ['rename'], toast: 'On va très bien manger à bord.', map: 'hearts' },
  { id: 'chopper', kind: 'captain', names: ['Chopper', 'Tony Tony Chopper'], file: 'chopper', voice: true, on: ['rename'], toast: 'Le plus petit du bord est aussi le médecin.', map: 'petals' },
  { id: 'nico-robin', kind: 'captain', names: ['Nico Robin'], file: 'nico-robin', voice: true, on: ['rename'], toast: 'Elle lit trois livres à la fois, et il lui reste une main libre.', map: 'arms' },
  { id: 'franky', kind: 'captain', names: ['Franky', 'Cutty Flam'], file: 'franky', voice: true, on: ['rename'], toast: 'Il a déjà démonté le moteur. Il marche mieux depuis.', map: 'leap' },
  { id: 'brook', kind: 'captain', names: ['Brook'], file: 'brook', voice: true, on: ['rename'], toast: 'Il n\'a plus que la peau sur les os. Enfin, sans la peau.', map: 'requiem' },
  { id: 'jinbe', kind: 'captain', names: ['Jinbe', 'Jinbei', 'Jimbei'], file: 'jinbe', voice: true, on: ['rename'], toast: 'Il parle à la mer, et la mer lui répond.', map: 'shark' },
  { id: 'shanks', kind: 'captain', names: ['Shanks', 'Shanks le Roux', 'Red-Haired Shanks'], file: 'shanks', voice: true, on: ['rename'], toast: 'Tout le port s\'est tu quand il est monté à bord.', map: ['flag', 'haki'] },
  { id: 'ace', kind: 'captain', names: ['Portgas D. Ace', 'Fire Fist Ace', 'Ace aux poings ardents'], file: 'ace', voice: true, on: ['rename'], toast: 'Il fait soudain bien chaud sur la passerelle.', map: 'fireflies' },
  { id: 'law', kind: 'captain', names: ['Trafalgar Law', 'Trafalgar D. Law', 'Trafalgar D. Water Law'], file: 'law', voice: true, on: ['rename'], toast: 'Un chirurgien à la barre. Personne n\'a osé demander son diplôme.', map: 'room' },
  { id: 'baggy', kind: 'captain', names: ['Baggy', 'Baggy le Clown', 'Buggy', 'Buggy the Clown'], file: 'baggy', voice: true, on: ['rename'], toast: 'Un capitaine en plusieurs morceaux, mais bien là.', map: ['flag', 'pieces'] },
  { id: 'barbe-blanche', kind: 'captain', names: ['Barbe Blanche', 'Whitebeard', 'Edward Newgate'], file: 'barbe-blanche', voice: true, on: ['rename'], toast: 'Il traite déjà tout l\'équipage comme ses enfants.', map: 'cracks' },
  { id: 'roger', kind: 'captain', names: ['Gol D. Roger', 'Gold Roger', 'Gold D. Roger'], file: 'roger', voice: true, on: ['rename'], toast: 'Il dit avoir caché quelque chose, quelque part.', map: ['flag', 'treasure'] },
  // L'équipage d'Expedition 33 (choix du propriétaire, 2026-12-29) : quelqu'un du port parle d'eux, jamais eux. `only` : des
  // prénoms de tous les jours, reconnus seulement dans cette compagnie.
  { id: 'gustave', kind: 'captain', names: ['Gustave'], only: 'expedition-33', file: 'gustave', voice: true, on: ['rename'], toast: 'Il a déjà réparé la grue du port. Personne ne lui avait rien demandé.', map: 'sparks' },
  { id: 'lune', kind: 'captain', names: ['Lune'], only: 'expedition-33', file: 'lune', voice: true, on: ['rename'], toast: 'Elle a lu toute la bibliothèque du port. Elle attend la suite.', map: 'crescent' },
  { id: 'maelle', kind: 'captain', names: ['Maelle'], only: 'expedition-33', file: 'maelle', voice: true, on: ['rename'], toast: 'La plus jeune capitaine du port. Personne ne le lui fait remarquer deux fois.', map: 'thrust' },
  { id: 'sciel', kind: 'captain', names: ['Sciel'], file: 'sciel', voice: true, on: ['rename'], toast: 'Elle tire une carte avant chaque départ. Le port prend les paris.', map: 'cards' },
  { id: 'verso', kind: 'captain', names: ['Verso'], file: 'verso', voice: true, on: ['rename'], toast: 'Il n\'a pas dit d\'où il venait. Il a demandé s\'il y avait un piano.', map: 'piano' },
  { id: 'monoco', kind: 'captain', names: ['Monoco'], file: 'monoco', voice: true, on: ['rename'], toast: 'Il salue tout le monde, puis propose poliment de se battre.', map: 'disguise' },
  { id: 'esquie-cap', kind: 'captain', names: ['Esquie'], file: 'esquie', voice: true, on: ['rename'], toast: 'Le plus gros câlin du port. Il flotte, et ça l\'étonne encore.', map: 'joy' },
];

// Un navire et son capitaine qui vont ensemble : le mot du baptême change ; `file` / `voice` : une voix du couple, jouée au
// baptême à la place de celle de l'œuf (même règle que file / voice plus haut).
const COMBOS = [
  { ship: 'nautilus', captain: 'nemo', toast: 'Mobilis in mobili, Capitaine.' },
  { ship: 'pequod', captain: 'achab', toast: 'Le Pequod a retrouvé son capitaine.' },
  { ship: 'enterprise', captain: 'kirk', toast: 'L\'Enterprise a retrouvé son capitaine.', file: 'kirk-enterprise', voice: true },
  { ship: 'enterprise', captain: 'picard', toast: 'L\'Enterprise a retrouvé son capitaine.', file: 'picard-enterprise', voice: true },
  { ship: 'enterprise', captain: 'spock', toast: 'L\'Enterprise a retrouvé son officier le plus logique.', file: 'spock-enterprise', voice: true },
  { ship: 'black-pearl', captain: 'jack-sparrow', toast: 'Le Black Pearl retrouve son capitaine légitime… Son capitaine tout court.', file: 'jack-black-pearl', voice: true },
  { ship: 'moby-dick', captain: 'achab', toast: 'Il l\'a enfin attrapé. Ou l\'inverse.', file: 'achab-moby-dick', voice: true },
  { ship: 'moby-dick', captain: 'barbe-blanche', toast: 'Le vieux capitaine a retrouvé son navire, et toute sa famille.', file: 'barbe-blanche-moby-dick', voice: true },
  { ship: 'goldorak', captain: 'actarus', toast: 'Le prince a retrouvé sa soucoupe.', file: 'actarus-goldorak', voice: true },
  { ship: 'polar-tang', captain: 'law', toast: 'Le chirurgien a retrouvé son sous-marin.', file: 'law-polar-tang', voice: true },
  { ship: 'oro-jackson', captain: 'roger', toast: 'Le vieux navire et son capitaine repartent, pour voir s\'il reste quelque chose à trouver.', file: 'roger-oro-jackson', voice: true },
  { ship: 'going-merry', captain: 'luffy', toast: 'L\'équipage au chapeau de paille est au complet.' },
  { ship: 'thousand-sunny', captain: 'luffy', toast: 'L\'équipage au chapeau de paille est au complet.' },
  { ship: 'arcadia', captain: 'harlock', toast: 'Le corsaire a retrouvé son navire.', file: 'harlock-arcadia', voice: true },
  { ship: 'octobre-rouge', captain: 'ramius', toast: 'Le commandant et son navire silencieux, enfin réunis.', file: 'ramius-octobre', voice: true },
  { ship: 'esquie', captain: 'verso', toast: 'Deux vieux amis. L\'un des deux prend toute la place.', file: 'verso-esquie', voice: true },
  { ship: 'hyperion', captain: 'raynor', toast: 'Le cow-boy a retrouvé son croiseur.', file: 'raynor-hyperion', voice: true },
  // La capitaine Tatiana sur un navire au nom d'Elsa (« Elsa », « Reine Elsa »…) : sa voix à elle (enregistrement de l'auteur
  // du jeu, une prise pour les deux langues, 2026-12-14) ; les mots du baptême restent ceux de l'œuf.
  { ship: 'elsa-navire', captain: 'tatiana-cap', file: 'tatiana-elsa' },
];

const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9']+/g, ' ').trim().replace(/^(le|la|les|the) /, '').replace(/^l'/, '').replace(/'/g, '').trim()
  .replace(/^(capitaine|captain|capt|cpt) /, '');
for (const e of EASTER_EGGS) e.id ??= norm(e.names[0]).replace(/ /g, '-');

// Noms refusés (choix du propriétaire, 2026-12-07) : des maisons connues pour défendre leurs marques bec et ongles. Aucune
// compagnie ne peut porter ce nom : l'écran de nouvelle partie le retire aussitôt tapé, avec ce mot et le bruit de la panne
// sèche (ui/screens.js). Un mot du nom suffit (« Nintendo Lines ») ; jamais un mot courant (King, Monster, Apple…), qui
// refuserait des noms innocents.
const BROKE = 'Le développeur n\'est pas assez riche pour vous laisser mettre ce nom.';
const REFUSED = [
  { words: ['nintendo', 'disney', 'pokemon', 'rockstar', 'tetris'], why: BROKE },
  { words: ['lego', 'legos'], why: 'Le développeur n\'est pas assez riche pour vous laisser mettre ce nom. Et on dit « briques LEGO ».' },
];
// Noms qui imposent une marque (choix du propriétaire, 2026-12-07) : la couleur (Ferrari ne court qu'en rouge, les autres
// couleurs se grisent) ou l'emblème (le marteau, ui/logos.js) de la compagnie, avec un mot sous le nom. `words` : un de ces
// mots suffit ; `all` : tous ces mots ensemble.
const BRANDED = [
  { words: ['ferrari'], color: '#e5484d', line: 'Chez Ferrari, on court en rouge.' },
  { words: ['warhammer'], all: ['games', 'workshop'], logo: 'marteau', line: 'Un marteau sur le pavillon, évidemment.' },
];
// Le nom (mots normalisés) tombe-t-il sous cette règle ?
const hits = (r, words) => (r.words || []).some((w) => words.includes(w)) || (!!r.all && r.all.every((w) => words.includes(w)));
// Capitaines dont le nom fait saisir le navire (choix du propriétaire, 2026-12-07) : aucun effet au baptême (ni son, ni
// mot) ; à son arrivée dans un port de ce pavillon, le navire est saisi et vendu (sim/game.js, arrive). Un mot suffit.
// Avec le « Titanic » (ICEBERG, plus bas), les deux seules exceptions aux règles 1 (aucun risque caché) et « œufs
// cosmétiques », toutes deux voulues par le propriétaire : n'en ajouter aucune autre de soi-même. (Les capitaines
// bagarreurs, `fight`, touchent aussi aux règles, voulus par le propriétaire, mais sans revers majeur : des bagarres.)
const SEIZED_CAPTAINS = [{ words: ['hitler'], flag: 'IL' }];
// Le pavillon qui saisit le navire de ce capitaine, ou null.
export const seizingFlag = (captainName) => {
  const words = norm(captainName || '').split(' ');
  return SEIZED_CAPTAINS.find((r) => hits(r, words))?.flag || null;
};
// Le navire qui coule (choix du propriétaire, 2026-12-12, « à quoi vous attendiez-vous ? ») : un navire du joueur baptisé
// « Titanic » heurte un iceberg et coule `years` ans après son baptême (date gardée sur le navire, `ship.icebergT`, posée
// par act.renameShip ; un autre nom l'efface), au premier passage dans les eaux à icebergs du Nord (sim/game.js, sailHour).
// Rien au baptême que le mot de l'œuf et la brève des assureurs ; aucun avertissement, aucune assurance.
export const ICEBERG = { egg: 'titanic', years: 5 };
// Ce nom de navire porte-t-il la malédiction ?
export const icebergShip = (name) => eggFor(name, 'ship')?.id === ICEBERG.egg;
// Les eaux à icebergs du Nord : tout ce qui navigue au-delà de 63° N (mers de Norvège et de Barents, Islande, Groenland,
// passage du Nord-Est, Béring), et l'Atlantique Nord entre 40° N (le Titanic a coulé par 41,7° N) et 63° N, de 60° O à
// 30° O (Grands Bancs, mer du Labrador, sud du Groenland : la route d'Europe en Amérique du Nord y passe).
export const icebergWaters = (lon, lat) => lat >= 63 || (lat >= 40 && lon >= -60 && lon <= -30);
// Le mot du refus pour ce nom de compagnie, ou null.
export const refusedName = (name) => {
  const words = norm(name || '').split(' ');
  return REFUSED.find((r) => hits(r, words))?.why || null;
};
// Noms refusés selon la compagnie (choix du propriétaire, 2026-12-15) : une compagnie « Valve » (l'œuf `valve`) ne peut
// baptiser ni navire ni capitaine « Half-Life 3 », quelle que soit la graphie (« Half Life 3 », « HalfLife3 »,
// « Half-Life III », « Half-Life³ », « Half-Life Three », « HL3 »), seul ou dans un nom plus long. Le nom ne passe pas : ce mot et le bruit de la panne sèche
// (ui/eggs.js, nameRefused). `squash` : collé, sans espaces ; `words` : un mot entier du nom.
const COMPANY_REFUSED = [
  { company: 'valve', squash: ['halflife3', 'halflifeiii', 'halflifetrois', 'halflifethree'], words: ['hl3'], why: 'Chez Valve, on ne compte pas jusqu\'à trois.' },
];
// Le mot du refus pour ce nom de navire ou de capitaine dans cette compagnie, ou null.
export const refusedFor = (name, companyName) => {
  const co = eggFor(companyName, 'company')?.id;
  if (!co || !name) return null;
  const n = norm(String(name).normalize('NFKD')), squash = n.replace(/ /g, ''), words = n.split(' '); // « ³ » → « 3 »
  return COMPANY_REFUSED.find((r) => r.company === co && (r.squash.some((w) => squash.includes(w)) || r.words.some((w) => words.includes(w))))?.why || null;
};
// La marque qu'impose ce nom de compagnie ({ color } ou { logo }, et son mot), ou null.
export const brandFor = (name) => {
  const words = norm(name || '').split(' ');
  return BRANDED.find((r) => hits(r, words)) || null;
};
// La réplique d'Augustin, le courtier (ui/broker.js), pour une compagnie dont le nom porte ce mot (choix du propriétaire,
// 2026-12-13) : la semaine 0, puis une semaine de jeu sur `every`, à la place de sa bienvenue. Un décor seulement.
const BROKER_QUIPS = [
  { words: ['wayne'], every: 4, line: 'Monsieur Wayne… Ma cave ne garde que des navires en bouteille. Pour vos activités nocturnes, il vous faudra une cave autrement plus profonde.' },
];
// La réplique du courtier pour ce nom de compagnie ({ every, line }), ou null.
export const brokerQuip = (name) => {
  const words = norm(name || '').split(' ');
  return BROKER_QUIPS.find((r) => hits(r, words)) || null;
};
const INDEX = new Map(EASTER_EGGS.flatMap((e) => e.names.map((n) => [`${e.kind}|${norm(n)}`, e])));

// Les œufs qui se déclenchent sur un mot du nom (`word`), avec leurs noms simplifiés.
const WORDS = EASTER_EGGS.filter((e) => e.word).map((e) => ({ e, names: e.names.map((n) => ` ${norm(n)} `) }));
// L'œuf caché derrière ce nom (navire par défaut), ou null : le nom exact d'abord, puis un mot entier du nom (le « 's »
// anglais ôté : « Elsa's Pride » contient Elsa). company : le nom de sa compagnie, pour les œufs qui ne font leur effet que
// chez l'une d'elles (`only`) ; sans lui, ils ne répondent pas.
export const eggFor = (name, kind = 'ship', company = '') => {
  if (!name) return null;
  const exact = INDEX.get(`${kind}|${norm(name)}`);
  if (exact && (!exact.only || eggFor(company, 'company')?.id === exact.only)) return exact;
  const words = ` ${norm(String(name).replace(/[\u0027\u2019]s\b/gi, ' '))} `;
  return WORDS.find((w) => w.e.kind === kind && w.names.some((n) => words.includes(n)))?.e || null;
};

// La voix d'un capitaine connu, portée aussi par un navire de ce nom (choix du propriétaire, 2026-12-14 : « les noms de
// capitaine marchent sur le capitaine et sur le navire, pas l'inverse ») : un navire « Goku » dit les répliques de Goku aux
// mêmes moments (baptême, départ, arrivée, encaissement), comptées comme celles du navire. Le son seulement : ni mot au
// baptême, ni touche sur la carte, ni règle à part (le pari de Fogg : eggFor seul). L'œuf du navire passe avant ; un navire
// et un capitaine qui ont chacun le leur suivent les règles habituelles. Jamais un nom que le jeu donne tout seul aux
// navires (« Ulysse »). Un capitaine n'emprunte jamais la voix d'un navire.
const OTHER = { ship: 'captain' };
const GIVEN = { ship: new Set(ALL_SHIP_NAMES.map(norm)) };
const MIRRORS = new Map(); // l'œuf de l'autre sorte, vu comme un œuf de celle-ci (`mirror`), un seul objet par œuf et par sorte
export const voiceEggFor = (name, kind = 'ship', company = '') => {
  const own = eggFor(name, kind, company);
  if (own || !OTHER[kind] || !name || GIVEN[kind].has(norm(name))) return own;
  const egg = eggFor(name, OTHER[kind], company);
  if (!egg) return null;
  const key = `${kind}|${egg.id}`;
  if (!MIRRORS.has(key)) MIRRORS.set(key, { ...egg, kind, mirror: true });
  return MIRRORS.get(key);
};

// Le mot du baptême quand le navire et son capitaine vont ensemble, ou null.
// Le couple (son mot `toast`, et sa voix `file` / `voice` au baptême, à la place de celle de l'œuf), ou null.
export const comboFor = (shipEgg, captainEgg) => (shipEgg && captainEgg
  ? COMBOS.find((c) => c.ship === shipEgg.id && c.captain === captainEgg.id) || null : null);
