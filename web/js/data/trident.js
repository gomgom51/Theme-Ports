// Le Trident des Sept Mers (choix du propriétaire, 2026-12-26) : chaque été, un conseiller propose un défi à toutes les
// compagnies, l'ordinateur compris ; le 15 septembre, la nuit du Trident remet le trident de l'hôte et son prix, et désigne
// l'hôte de l'année suivante. Ici : les dates, les hôtes, les jeux, leurs règles en une ligne et leurs nombres. Les règles
// sont dans sim/trident.js (l'année) et sim/trident/ (un fichier par jeu, les prix) ; l'écran dans ui/challenge.js.
// Ignorer un défi ne coûte rien (règle n° 1). Doc : docs/mechanics/19-trident.md.

export const TRIDENT = {
  name: 'Le Trident des Sept Mers',
  opens: { month: 5, day: 1 },   // 1er juin : l'hôte annonce le jeu (mois comptés à partir de 0)
  signBy: { month: 6, day: 1 },  // s'engager (choisir son navire) avant le 1er juillet
  closes: { month: 8, day: 1 },  // le 31 août au soir : le classement est fermé
  gala: { month: 8, day: 15 },   // la nuit du Trident
  load: 0.25,       // un déchargement compte si la cargaison remplissait au moins ce quart de la cale
  share: 0.1,       // prix de Leo et de Max : cette part de ce que valent toutes les compagnies ensemble
  record: 4,        // « Le grand capitaine » : victoires pour le record ; dès celle-ci, deux prix le même soir
  // Quatre-vingt-dix jours autour du monde (Leo) et Dix drapeaux (Petruța) n'ont pas d'autre nombre que ceux-ci.
  flags: 10,
  granary: { goal: 0.5, pay: 0.45, best: 3, ports: 3, virtue: 5, rating: 70, pirates: 365 }, // objectif : × ce que portent tous les navires à grain en un voyage ; pay : part du coût payée ; best : navires qui comptent pour le prix ; pirates : jours si le grenier reste vide
  promise: { until: { month: 5, day: 10 }, floor: 0.05, step: 5, max: 500 }, // sceller avant le 10 juin ; floor : barre au moins à cette part de la valeur ; pas et plafond du pourcentage
  crate: { tries: 3, search: 24, every: 14, clues: 6, back: { virtue: 8, share: 0.01 }, sell: { share: 0.02 } }, // fouilles par compagnie pour l'été ; heures de fouille ; un indice le 1er juin puis tous les 14 jours, le 6e ne laisse qu'un port
  makeover: { lots: 5, under: 60, need: 85, age: [0.55, 0.8], condition: [36, 56] }, // cinq épaves, les mêmes pour tous ; état de départ sous `under`, état exigé fin août ; age : part de la vie du modèle
  // Prix de Grace, de Viktor.
  compass: 20, compassVirtue: 15,
  trust: 20, trustFloor: 30,
};

// Les hôtes, dans l'ordre des mâts : leur jeu ou leurs jeux (un par an, aucun ne revient avant que tous aient servi).
export const TRIDENT_HOSTS = {
  leo: { name: 'Leo', of: 'le Trident de Leo', color: '#4a8ed8', games: ['ninety'], prize: 'Le navire de l\'année de Leo', what: 'Un navire neuf, le même quel que soit le vainqueur.' },
  petruta: { name: 'Petruța', of: 'le Trident de Petruța', color: '#3a9a68', games: ['ten'], prize: 'Un port rien qu\'à vous', what: 'Vous n\'y payez plus de droits, les concurrents vous versent les leurs, et son avantage de port d\'attache s\'ajoute au vôtre.' },
  grace: { name: 'Grace', of: 'le Trident de Grace', color: '#b9a68c', games: ['granary'], prize: 'Le monde tourne dans votre sens', get what() { return `Vous poussez la boussole morale de ${TRIDENT.compass} points le soir même : vers l'ordre, ou vers le chaos.`; } },
  max: { name: 'Max', of: 'le Trident de Max', color: '#d8443c', games: ['promise'], prize: 'Un gros sac d\'argent', what: 'Un dixième de ce que valent toutes les compagnies ensemble.' },
  viktor: { name: 'Viktor', of: 'le Trident de Viktor', color: '#9a6ad0', games: ['crate'], prize: 'Viktor connaît un type qui connaît un type…', what: 'De la confiance pour vous, un doute sur un concurrent, ou une amende effacée d\'avance.' },
  augustin: { name: 'Augustin', of: 'le Trident d\'Augustin', color: '#c89a4a', games: ['makeover'], prize: 'Un navire d\'autrefois, sorti de sa cave', what: 'Un cargo d\'une autre époque, qui ne s\'use jamais.' },
};
export const TRIDENT_HOST_IDS = Object.keys(TRIDENT_HOSTS);

// Les jeux : nom, ce que dit l'hôte, comment on gagne (une phrase), la limite, ce qui départage.
export const TRIDENT_GAMES = {
  ninety: {
    host: 'leo', name: 'Quatre-vingt-dix jours autour du monde',
    say: 'Un navire. Un été. Tous les drapeaux du monde. Qui ira le plus loin ?',
    win: 'Choisissez un navire. Chaque nouveau pays où il décharge compte pour un.',
    limit: 'Sa cargaison doit remplir au moins un quart de sa cale.',
    tie: 'À égalité, le premier arrivé à ce nombre l\'emporte.',
  },
  ten: {
    host: 'petruta', name: 'Dix drapeaux',
    say: 'Dix drapeaux chacun. Plantez-les là où l\'on vous attend, et gardez-les debout.',
    win: 'Livrez dans un port pour y planter un drapeau. Le plus de drapeaux debout fin août l\'emporte.',
    limit: 'Dix drapeaux pour l\'été. Un concurrent qui plante au même port fait tomber le vôtre, perdu.',
    tie: 'À égalité, le premier arrivé à ce nombre l\'emporte.',
  },
  granary: {
    host: 'grace', name: 'Le grenier vide',
    say: 'Là-bas, la récolte n\'est pas venue. On le remplit ensemble, ou personne ne gagne.',
    win: 'Portez du grain à l\'un des trois ports. Vos trois meilleurs navires comptent : le plus de voyages à cale pleine l\'emporte.',
    limit: 'Chaque voyage est payé moins de la moitié de son coût.',
    tie: 'À égalité, le premier arrivé à ce nombre l\'emporte.',
  },
  promise: {
    host: 'max', name: 'La promesse scellée',
    say: 'Écrivez un chiffre. Un seul. Et faites-moi voir si vous savez compter.',
    win: 'Scellez de combien votre été battra le précédent. La plus haute promesse tenue l\'emporte.',
    limit: 'Avant le 10 juin. Personne ne voit les chiffres avant le 31 août.',
    tie: 'À égalité, la première enveloppe scellée l\'emporte.',
  },
  crate: {
    host: 'viktor', name: 'La caisse disparue',
    say: 'J\'ai perdu une caisse. Ne demandez pas ce qu\'il y a dedans. Demandez où.',
    win: 'Fouillez les ports : le premier navire à fouiller le bon trouve la caisse.',
    get limit() { return `Chaque compagnie a ${TRIDENT.crate.tries} fouilles pour l'été, un jour à quai chacune. Un indice tous les quinze jours.`; },
    tie: '',
  },
  makeover: {
    host: 'augustin', name: 'La seconde jeunesse',
    say: 'Personne ne veut d\'eux. Moi, si. Choisissez-en un, et rendez-lui sa jeunesse.',
    win: 'Achetez un navire fatigué. Fin août : ce qu\'il vaut et ce qu\'il a gagné, moins son prix et ses réparations. Le meilleur résultat par dollar de prix l\'emporte.',
    get limit() { return `Il doit finir l'été à ${TRIDENT.makeover.need} % d'état ou plus.`; },
    tie: 'À égalité, le premier acheté l\'emporte.',
  },
};

// Ce que répond un navire prêté pour l'été (sim/trident/lent.js) à qui veut le vendre, changer son équipage ou l'équiper.
export const LENT = {
  sale: 'Ce navire vous est prêté : il ne se vend pas.',
  crew: 'Ce navire vous est prêté avec son équipage : on n\'en change pas.',
  gear: 'Ce navire vous est prêté tel quel : on n\'y ajoute rien, on n\'en retire rien.',
};
