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
  streak: { load: 0.75 },          // un voyage compte à partir de ces trois quarts de cale, en dessous la série repart de zéro
  dance: { age: 15 },              // plus vieux que cela (ans)
  bottle: { type: 'caboteur', age: 26, condition: 74, box: 500000 }, // le vieux caboteur prêté, le même pour toutes ; box : sa caisse à bord, pour acheter des marchandises
  cities: { votes: 10, orders: 2, size: 1, draft: 2, near: 2600, big: 3, goods: 4 }, // voix par compagnie ; commandes des deux villes × tant ; ce que gagne la ville élue ; milles au plus entre les deux ; taille au plus, marchandises importées au moins
  light: { each: 3, near: 2500, far: 7000, sea: 2, hours: 12, draft: 4, points: [1, 2, 3], big: 3, trade: 0.4 }, // pièces par distance (moins de near, entre les deux, plus de far) ; en mer par compagnie ; heures pour charger ; mètres d'eau gagnés ; taille au plus du port ; trade : ce qu'il importe par un nouveau terminal (comme data/works.js)
  cargo: { share: 0.0025, ports: 12, step: 0.1, low: 0.6, high: 1.4, hit: 0.3, days: 30 }, // cours normal en part de ce que valent toutes les compagnies ; chaque lundi ± step ; après une vente, −hit pendant tant de jours
  pairs: { least: 4, pass: 10 }, // compagnies au moins (la barre : celle de la promesse) ; jours pendant lesquels un contrat passé au partenaire lui est gardé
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
  leo: { name: 'Leo', of: 'le Trident de Leo', color: '#4a8ed8', games: ['ninety', 'streak'], prize: 'Le navire de l\'année de Leo', what: 'Un navire neuf, le même quel que soit le vainqueur.' },
  petruta: { name: 'Petruța', of: 'le Trident de Petruța', color: '#3a9a68', games: ['ten', 'cities', 'light'], prize: 'Un port rien qu\'à vous', what: 'Vous n\'y payez plus de droits, les concurrents vous versent les leurs, et son avantage de port d\'attache s\'ajoute au vôtre.' },
  grace: { name: 'Grace', of: 'le Trident de Grace', color: '#b9a68c', games: ['granary'], prize: 'Le monde tourne dans votre sens', get what() { return `Vous poussez la boussole morale de ${TRIDENT.compass} points le soir même : vers l'ordre, ou vers le chaos.`; } },
  max: { name: 'Max', of: 'le Trident de Max', color: '#d8443c', games: ['promise', 'cargo', 'pairs'], prize: 'Un gros sac d\'argent', what: 'Un dixième de ce que valent toutes les compagnies ensemble.' },
  viktor: { name: 'Viktor', of: 'le Trident de Viktor', color: '#9a6ad0', games: ['crate'], prize: 'Viktor connaît un type qui connaît un type…', what: 'De la confiance pour vous, un doute sur un concurrent, ou une amende effacée d\'avance.' },
  augustin: { name: 'Augustin', of: 'le Trident d\'Augustin', color: '#c89a4a', games: ['makeover', 'bottle', 'dance'], prize: 'Un navire d\'autrefois, sorti de sa cave', what: 'Un cargo d\'une autre époque, qui ne s\'use jamais.' },
};
export const TRIDENT_HOST_IDS = Object.keys(TRIDENT_HOSTS);

// Les jeux : nom, ce que dit l'hôte, comment on gagne (une phrase), la limite, ce qui départage. ships : navires que chaque
// compagnie y inscrit avant le 1er juillet (sim/trident/enter.js).
export const TRIDENT_GAMES = {
  ninety: {
    host: 'leo', ships: 1, name: 'Quatre-vingt-dix jours autour du monde',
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
  streak: {
    host: 'leo', ships: 1, name: 'Le sans-faute',
    say: 'Pleine à craquer, et à l\'heure. Une fois, c\'est facile. Combien de fois de suite ?',
    win: 'Choisissez un navire. Chaque cargaison livrée à l\'heure, les trois quarts de la cale pleins au moins, ajoute ses milles. La plus longue série de l\'été l\'emporte.',
    limit: 'Un voyage en retard, trop léger ou à vide, et la série repart de zéro. Votre meilleure série reste au classement.',
    tie: 'À égalité, le premier arrivé à ce nombre l\'emporte.',
  },
  cities: {
    host: 'petruta', name: 'Deux villes, un port',
    say: 'Elles veulent toutes les deux le même port. Il n\'y en aura qu\'un. À vous de dire lequel.',
    win: 'Livrer dans une des deux villes, c\'est voter pour elle. Fin août, la ville élue grandit pour de bon, et la compagnie qui l\'a le plus aidée l\'emporte.',
    get limit() { return `${TRIDENT.cities.votes} voix par compagnie, pour une ville ou pour les deux. La cargaison doit remplir au moins un quart de la cale. Les deux villes commandent deux fois plus cet été.`; },
    tie: 'À égalité, la première arrivée à ce nombre l\'emporte.',
  },
  light: {
    host: 'petruta', name: 'Le grand ouvrage',
    say: 'Neuf pièces, neuf ports. Ramenez-les, et ce petit port ne sera plus jamais petit.',
    win: 'Rapportez les pièces au chantier. Plus elles viennent de loin, plus elles valent de points. Le plus de points l\'emporte.',
    get limit() { return `Une pièce par navire, sur le pont, à côté de sa cargaison. ${TRIDENT.light.sea} pièces en mer par compagnie. Si les neuf arrivent, le vainqueur choisit ce que le port devient.`; },
    tie: 'À égalité, le premier arrivé à ce nombre l\'emporte.',
  },
  cargo: {
    host: 'max', name: 'La même cargaison pour tous',
    say: 'Tout le monde reçoit la même chose, le même jour. On va voir qui sait vendre.',
    win: 'Choisissez le navire qui la porte. Elle se vend en une fois. Le meilleur prix l\'emporte, et l\'argent est à vous.',
    get limit() { return `${TRIDENT.cargo.ports} ports l'achètent, jamais celui où elle a été chargée. Les cours bougent chaque lundi. Après une vente, ce port paie ${Math.round(TRIDENT.cargo.hit * 100)} % de moins pendant un mois.`; },
    tie: 'À égalité, la première vente l\'emporte.',
  },
  pairs: {
    host: 'max', name: 'Drôles d\'associés',
    say: 'Le plus riche avec le plus pauvre. Je sais. C\'est pour ça que c\'est drôle.',
    win: 'Les compagnies jouent par équipes. L\'équipe dont les bénéfices progressent le plus depuis l\'été dernier l\'emporte, en moyenne de ses compagnies.',
    limit: 'Chacun profite de l\'avantage de port d\'attache de l\'autre, peut lui passer un contrat, et aucun coup n\'est permis entre vous.',
    tie: '',
  },
  bottle: {
    host: 'augustin', name: 'La même bouteille pour tous',
    say: 'Le même vieux caboteur pour chacun. Riche ou pas, on part du même quai.',
    win: 'Je vous prête un vieux caboteur. Celui qui a le plus gagné avec lui fin août l\'emporte. L\'argent est à vous, le navire revient à la maison.',
    limit: 'Ses marchandises se paient avec la caisse du bord, la même pour tous. Un voyage pas fini le 31 août ne compte pas.',
    tie: '',
  },
  dance: {
    host: 'augustin', ships: 1, name: 'La vieille dame danse encore',
    say: 'Elle a l\'âge de votre père. Elle connaît tous les ports. Laissez-la danser.',
    get win() { return `Choisissez un navire de plus de ${TRIDENT.dance.age} ans. Chaque contrat livré à l'heure rapporte son âge en points. Le plus de points l'emporte.`; },
    limit: 'La cargaison doit remplir au moins un quart de sa cale. Le négoce ne compte pas : il n\'a pas de date.',
    tie: 'À égalité, le premier arrivé à ce nombre l\'emporte.',
  },
};
// Ce que Max fait porter à tout le monde (« La même cargaison pour tous ») : une cargaison différente chaque fois.
export const ODD_CARGO = ['Nains de jardin', 'Chaussures de ski', 'Boules à neige', 'Accordéons', 'Perruques de scène', 'Moustaches en boîte', 'Cloches à vache', 'Tapis volants (à l\'arrêt)'];

// Ce que répond un navire prêté pour l'été (sim/trident/lent.js) à qui veut le vendre, changer son équipage ou l'équiper.
export const LENT = {
  sale: 'Ce navire vous est prêté : il ne se vend pas.',
  loan: 'Ce navire vous est prêté avec sa caisse : pas de prêt sur sa cargaison.',
  crew: 'Ce navire vous est prêté avec son équipage : on n\'en change pas.',
  gear: 'Ce navire vous est prêté tel quel : on n\'y ajoute rien, on n\'en retire rien.',
};
