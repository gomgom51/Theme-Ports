// Tout ce que disent les conseillers, un personnage par page (choix du propriétaire, 2026-12-24). sim/advisors.js décide quand,
// et garde les étapes, leurs objectifs et « Comment ça marche ».
//
// LA RÈGLE (le propriétaire, 2026-12-24 : « The goal is primarily to help players do the next right move. Flavor can be
// added on it. But I don't want to see someone blabbing about a fictive life of buying coffee, while you just need to advise
// how you should structure your record chase ») :
// - le geste d'abord, puis pourquoi : une quinzaine de mots, WORDS au plus (tools/advisor-lines.mjs les compte, en français
//   et en anglais ; un nom compte pour un mot) ;
// - ce sont les vedettes du jeu, et des entraîneurs (le propriétaire, 2026-12-28 : « these guys are supposed to be the super stars of the
//   game in the lore, and coaches ») : chacun se sait célèbre et parle à un champion qu'il prépare. Les grands moments ont PRAISE_WORDS
//   mots (data/advisorwatch.js) : comment on gagne (win), les bravos, ce qu'il pense d'un sujet (data/advisorbook.js) ;
// - jamais un genre pour le capitaine : le joueur choisit le sien ;
// - la saveur est facultative : après le geste, cinq mots au plus, jamais une histoire de sa vie. Sans elle, le conseil reste
//   entier ; un conseil sur deux n'en a pas ;
// - le caractère est dans le ton, et dans ce que chacun regarde en premier ;
// - des phrases entières, avec un verbe, reliées à ce qui vient d'être dit : pas de chute en deux mots (le propriétaire, 2027-01-01 :
//   « nominal sentences without context sound reall yAI ») ;
// - un risque se dit avant la décision, jamais après (règle n° 1) ;
// - jamais un prêt quand la caisse est vide ou que le fret baisse (cash, noBuy) ; jamais un geste impossible aujourd'hui sans
//   dire ce qui manque ; jamais « achetez N navires » ; jamais une couleur ou un écran qui a changé depuis ;
// - chaque phrase ajoute quelque chose (le propriétaire, 2026-12-30 : « Add something by being said ») : elle nomme la chose (le record, le
//   pays, l'étape) et dit la somme ou l'écart du jour (sim/advisorfacts.js), jamais « le plus proche » tout court. Refuser d'en dire
//   plus compte aussi (« Je n'ai rien à ajouter ») ;
// - jamais le nom du navire à vendre, ni « votre plus petit navire » : « un petit navire », le joueur choisit (le propriétaire, 2026-12-30 :
//   le plus petit a peut-être son travail, ou un équipage formé) ;
// - jamais deux fois : une clé se dit une seule fois par partie (le propriétaire, 2026-12-28 ; sim/advisors.js « Jamais deux
//   fois »). Deux clés qui donnent le même conseil sont déclarées dans SAME ; un nouveau conseil dit autre chose.
//
// Une ligne : un texte, ou (x) => texte. x porte les noms et les nombres du moment : r une compagnie, s un navire, p un port
// ou une victoire, n et les autres des nombres déjà écrits. Les mêmes clés chez tous pour ce que tous disent.
export const WORDS = 18;

export const ADVISOR_LINES = {
  // PETRUȚA, capitaine du port de Constanța, « Le plus riche ». Regarde d'abord la caisse, la dette et le fret, puis les
  // navires. Peu de mots, un seul silence « … », aucun point d'exclamation. « Bine » est son plus grand compliment, gardé pour
  // les grands moments. Jamais : « empruntez » quand le fret baisse, une plaisanterie, un compliment gratuit.
  petruta: {
    win: 'Tous les ports de cette mer connaissent mon nom. … Bientôt, le vôtre. On gagne si votre compagnie vaut le plus à la fin. On commence.',
    winEndless: 'Tous les ports de cette mer connaissent mon nom. … Bientôt, le vôtre. Grossissez d\'abord : toutes les victoires commencent là. La fortune seule ne gagne pas.',
    timeLate: 'Prenez des délais plus larges. … Un retard fait baisser la confiance 🤝. Dans mon port, on n\'attend personne.',
    timeOk: 'Continuez à livrer à l\'heure. … La confiance 🤝 ouvre les bons contrats. Je remarque les retards. Eux aussi.',
    loaded: 'Regardez ce qui attend à l\'arrivée avant de signer. … Mes capitaines ne naviguent pas à vide.',
    places: (x) => `Remplissez vos ${x.n} places, même à crédit. … Gardez de quoi payer carburant et réparations. La mer facture tout.`,
    june: 'Fin juin, promettez ce que vous tenez déjà dans la main. … Puis tenez parole. C\'est tout.',
    // Les petites roues, chaque janvier après la première année (sim/wheels.js) : la question, trois fois au plus, puis ce qu'il répond à un non
    wheels1: 'Une année de faite. … Les conseils de débutant, on continue, ou vous sortez du port sans remorqueur ?',
    wheels2: (x) => `${x.n} ans en mer. … Le remorqueur attend toujours. Vous en avez encore besoin ?`,
    wheels3: 'Janvier. … Vous savez déjà ce que je vais demander.',
    wheelsOff: 'Noté. … Si vous changez d\'avis, c\'est au bas de ma page.',
    cash: (x) => (x.cheaper ? 'Achetez comptant, pas à crédit. … Le fret baisse, le prix des navires aussi. Les intérêts, jamais.' : 'Achetez comptant, pas à crédit. … Le fret baisse. Les intérêts, jamais.'),
    noBuy: 'N\'achetez rien tant que la caisse est vide. … Remplissez d\'abord vos navires. J\'attendrai.',
    trade: 'Choisissez un petit navire à vendre, et achetez plus gros. … Même place, plus de cale. Cela change tout.',
    bigger: (x) => `Échangez encore pour plus gros. … Après ${x.n} navires, chacun de plus coûte cher. La taille, pas le nombre.`,
    image: (x) => (x.p ? `Visez « ${x.p} », votre honneur le plus proche. … La compagnie vaudra ${x.sum} de plus.` : 'Visez la médaille la plus proche. … Chacune fait valoir la compagnie plus cher. Le monde paie les noms.'),
    block: 'Freinez celui qui mène, au QG stratégique. … S\'il gagne avant vous, votre fortune ne compte plus.',
    // Moments
    endBehind: (x) => `Prenez les gros contrats, vendez vos moins bons navires. … ${x.r} vaut ${x.sum} de plus, il reste ${x.n} mois.`,
    // Conseils du mois
    idleFull: (x) => `Échangez un petit navire contre un plus gros. … ${x.sum} dorment en caisse. Réveillez-les.`,
    idleSlot: (x) => `Remplissez votre place de navire vide. … ${x.sum} dorment en caisse. Un quai vide m'agace.`,
    oneWay: 'Au cas où : certains navires spécialisés ne trouvent pas de contrat à l\'arrivée. Leur paie en tient compte. Vous vous y ferez.', // mots du propriétaire (2026-12-30)
    lossTrust: (x) => `… ${x.n} points de confiance en moins (${x.why}).`,
    lossVirtue: (x) => `… ${x.n} points de vertu en moins (${x.why}).`,
    // Caisse vide : un navire vide à quai, un navire chargé à quai, tous en mer
    brokeIdle: 'N\'achetez rien. … Prenez un contrat court, là où un navire attend déjà. On revient de plus loin.',
    brokeLoaded: (x) => `Faites partir le ${x.s} plus lentement, dans les délais. … Moins de carburant, et l'argent rentre. Calmement.`,
    brokeSea: (x) => `N'achetez rien avant la prochaine livraison. … ${x.rate} par an. J'en ai sorti d'autres de bien pire.`,
    // Hors de la route
    credit: 'Remplissez ce navire tout de suite. … Il est à crédit, et le fret baisse. Je vous regarde.',
    // Face aux autres
    lead: (x) => `… Elle mène vers « ${x.p} ».`,
    hit: '… Restez calme.',
    lag: { '': (x) => `Il vous manque ${x.gap}. « ${x.p} » : ${x.sum} de plus. … Commencez par là. ${x.r} est loin devant.` },
    road: (x) => `Voyez ${x.who} pour « ${x.p} » : vous y êtes dans la course.`,
    far: (x) => (x.here ? `… Ici, ${x.r} est loin devant.` : `… ${x.r} est loin devant.`),
  },

  // MAX, courtier des années 80, « Seul maître à bord ». Regarde d'abord qui est faible, et ce qu'il coûte. Court, bruyant,
  // l'argent partout ; « capitaine » et les points d'exclamation sont sa saveur. Jamais : une morale, ni un geste cher sans
  // son prix ou ce qui manque pour le faire.
  max: {
    win: 'Max Mako, capitaine, celui à qui on cache ses comptes ! On gagne quand il ne reste que nous : rachetez-les ou brisez-les. On y va ?',
    timeLate: 'Des délais plus larges, capitaine ! Un retard, c\'est de la confiance 🤝 perdue. Un champion arrive avant la cloche !',
    timeOk: 'À l\'heure, à chaque fois, capitaine ! La confiance 🤝, c\'est du crédit pas cher. Les champions sont payés d\'abord !',
    loaded: 'Regardez ce qui attend à l\'arrivée avant de signer, capitaine ! Mes capitaines ne transportent jamais du vent !',
    places: (x) => `Remplissez vos ${x.n} places, capitaine, un banc vide ne gagne rien ! Mais gardez de quoi réparer et naviguer !`,
    june: (x) => `Choisissez en juin, capitaine : des rachats, offres dès ${x.soon}, ou des navires, offres dès ${x.late} !`,
    wheels1: 'Premier round terminé, capitaine ! On garde les petites roues, ou vous roulez sans les mains ?',
    wheels2: 'Encore un round, capitaine ! Les petites roues grincent, et les concurrents ricanent ! On les garde quand même ?',
    wheels3: 'Janvier, capitaine ! Même question, même ring ! Les petites roues, on les garde ?',
    wheelsOff: 'Les petites roues à la poubelle, capitaine ! Un regret ? Elles sont au bas de ma page !',
    cash: 'Achetez comptant, capitaine, pas à crédit ! Le fret baisse, le prêt, lui, frappe toujours aussi fort !',
    noBuy: 'On n\'achète rien, capitaine, la caisse est vide ! Remplissez vos navires, et on remonte sur le ring !',
    level: (x) => (x.left ? `Échangez un petit navire contre un gros ! Encore ${x.left} d'actifs, une promesse de rachats tenue, et on achète !`
      : `De plus gros navires, capitaine ! À ${x.sum} d'actifs et une promesse de rachats tenue, les offres s'ouvrent !`),
    prey: (x) => `${x.r} d'abord ! Il faut peser ${x.need} fois sa valeur, vous êtes à ${x.have}. Prenez du poids, capitaine !`,
    noPrey: 'Grossissez encore, capitaine : personne n\'est à votre portée ! On ne monte pas sur le ring trop léger !',
    voteNever: (x) => `Semez le doute sur ${x.r}, capitaine ! Trop respectée, ses actionnaires refuseraient. On abîme d'abord, on achète après !`,
    voteBreak: (x) => `Frappez les affaires de ${x.r}, capitaine ! Ses actionnaires ne vendront pas, mais trop endettée, elle se brise !`,
    voteClean: (x) => `Soignez votre réputation, capitaine ! Au-dessus de ${x.n}, elle efface l'infamie de ${x.r}, et ses actionnaires vendront !`,
    voteWait: (x) => `${x.r} est à portée, capitaine, mais pas d'offre avant ${x.when} ! D'ici là, faites travailler votre argent !`,
    voteCash: (x) => `Mettez ${x.sum} de côté pour ${x.r}, capitaine ! Un rachat se paie comptant. Pas un centime pour autre chose !`,
    promise: 'En juin, promettez des rachats, capitaine ! Promesse tenue, vos offres s\'ouvrent l\'année suivante. Le combat qu\'on attendait !',
    promiseShips: (x) => `En juin, promettez des navires, capitaine : personne n'est encore à portée ! Les rachats attendront ${x.when} !`,
    chest: 'Guettez la compagnie en difficulté, capitaine ! Moitié prix, et toute sa valeur paiera nos prochains rachats !',
    distress: (x) => `Achetez la compagnie en difficulté, capitaine ! ${x.sum}, moitié prix, au premier qui paie ! Courez, je tiens la porte !`,
    offerLevel: (x) => (x.left ? `Votre proie est à portée, capitaine ! Échangez un petit navire contre un gros : encore ${x.left} jusqu'au niveau ${x.n} !`
      : `De plus gros navires, capitaine ! Votre proie est à portée, il manque juste le niveau ${x.n} du bureau !`),
    offerTry: 'Promettez des rachats en juin, capitaine ! Votre proie est à portée, il manque juste une tentative !',
    offer: (x) => `Offrez au-dessus du prix, capitaine : ${x.share} de plus, environ ${x.n} points de chance au vote ! Faites-les rougir !`,
    break: 'Brisez les plus gros, capitaine : frappez leurs affaires jusqu\'à leur limite de dette, puis déposez votre créance !',
    invest: (x) => `Des investisseurs posent ${x.sum}, capitaine : ${x.r} est à notre portée ! Ils prennent ${x.fee} d'avance, gagné ou perdu !`,
    door: 'Votre dette sous votre limite, capitaine, toujours ! Au-dessus, un concurrent nous brise sans vote. Protégez le menton !',
    ownDebtOver: (x) => `Remboursez tout de suite, capitaine ! Votre dette dépasse votre limite, et ${x.r} peut nous briser ! Sortez des cordes !`,
    ownDebt: (x) => `Remboursez, capitaine ! Votre dette approche de votre limite. Au-dessus, ${x.r} nous brise, et je refuse de voir ça !`,
    breakNow: (x) => `Votre créance sur ${x.r}, capitaine, déposez-la ! Elle doit plus que sa limite. Un seul coup, et c'est fini !`,
    breakWait: (x) => `${x.r} doit plus que sa limite, capitaine, mais pas de créance avant ${x.when} ! Gardez vos coups !`,
    again: (x) => `Promettez encore des rachats en juin, capitaine ! Plus une tentative : la prochaine offre attendra ${x.when} !`,
    breakRace: (x) => `Frappez les affaires de ${x.r}, capitaine ! Dépensez plus que ${x.o}, et la créance est à nous !`,
    oneWay: 'Ce navire rentre à vide, capitaine, et c\'est déjà payé ! Son contrat couvrait le retour !',
    lossTrust: (x) => `${x.n} points de confiance perdus, capitaine (${x.why}) !`,
    lossVirtue: (x) => `${x.n} points de vertu perdus, capitaine (${x.why}) !`,
    brokeIdle: 'Contrat court, capitaine, là où un navire attend déjà ! On encaisse, on respire, on rend les coups !',
    brokeLoaded: (x) => `Faites partir le ${x.s} plus lentement, capitaine, mais à l'heure ! Moins de carburant, et l'argent rentre ! Respirez !`,
    brokeSea: (x) => `On n'achète rien avant la prochaine livraison, capitaine ! ${x.rate} par an d'intérêts ? Encaissez, puis rendez les coups !`,
    attempt: (x) => `Faites une offre, capitaine ! Une tentative dort, ${x.r} est à votre portée, et le public attend !`,
    lead: (x) => `Elle mène vers « ${x.p} », capitaine !`,
    hit: 'Tenez bon, capitaine !',
    road: (x) => `Voyez ${x.who} pour « ${x.p} », capitaine : vous y êtes dans la course !`,
    lag: { 'Concurrents éliminés': (x) => `Vous pesez ${x.have} fois ${x.o}, à ${x.need} fois l'affaire est faite : achetez plus gros, capitaine ! ${x.r} est loin devant !` }, // mots du propriétaire (2026-12-30)
    far: (x) => (x.here ? `Ici, ${x.r} est loin devant !` : `${x.r} est loin devant !`),
  },

  // GRACE, membre du Conseil maritime, « La plus respectée ». Regarde d'abord la vertu, les équipages, ceux qui ont besoin
  // d'aide. Chaleureuse, toujours avec la prochaine bonne action. Jamais : un reproche, un conseil de contrebande, une rumeur
  // sous la table (elle passe par la voie officielle), une vraie perte prise à la légère.
  grace: {
    win: (x) => `Quand j'entre au Conseil, on se lève. Un jour, pour vous ! On gagne avec 100 de réputation et ${x.n} hauts faits, tenus ${x.k} mois.`,
    timeLate: 'Choisissez des délais plus larges : chaque livraison à l\'heure ramène la confiance 🤝. Vous valez mieux qu\'un retard !',
    timeOk: 'Continuez à livrer à l\'heure : la confiance 🤝 monte, et on prononce votre nom avec le sourire !',
    loaded: 'Regardez ce qui attend à l\'arrivée avant de signer : un équipage aime rentrer les cales pleines !',
    places: (x) => `Remplissez vos ${x.n} places, avec de quoi payer carburant et réparations ! Je veux voir toute cette flotte briller !`,
    june: (x) => `Arrivez en juin à ${x.n} de réputation, et vos actionnaires ajoutent une place de navire. Faites-les se lever !`,
    wheels1: 'Un an déjà, et quel chemin ! Voulez-vous encore mes conseils de débutant ? Personne ne vous jugera !',
    wheels2: 'Une belle année de plus ! Nous continuons les petits conseils, ou vous volez de vos propres ailes ?',
    wheels3: 'Vous connaissez ma question de janvier ! Et ma réponse : demander de l\'aide n\'a jamais coulé personne !',
    wheelsOff: 'Quelle fierté ! Si un doute revient, mes conseils vous attendent au bas de ma page !',
    cash: 'Remplissez d\'abord vos navires, et achetez comptant : le fret baisse. Les grandes compagnies se bâtissent aussi ces années-là !',
    noBuy: 'Remplissez d\'abord vos navires, et n\'achetez rien tant que la caisse est vide. Tête haute, cela revient !',
    clean: (x) => `Dès aujourd'hui, ni colis, ni embargo, ni cargaison ☣ : ${x.n} ans ainsi font deux hauts faits. J'y crois !`,
    denounceMore: (x) => `Dénoncez aussi les prochains : ${x.k} sur ${x.n}. À ${x.n}, leurs mauvais tours se voient avant de signer !`,
    denounce: (x) => `Dénoncez chaque chargeur qui vous triche : la vertu 💚 monte, et ${x.n} dénonciations font un haut fait !`,
    aidNow: (x) => `Livrez cette aide, même sans paie : des gens attendent, la vertu 💚 monte, ${x.n} font un haut fait !`,
    navy: (x) => `Appelez la marine au QG stratégique : ${x.n} cargaisons livrées, et c'est une des ${x.k} opérations qu'il nous faut !`,
    navyCall: (x) => `Répondez à la marine avant le ${x.date}, au QG stratégique : ${x.n} cargaisons à porter, au fret d'habitude !`,
    navyNow: (x) => `Livrez les cargaisons de la marine avant le ${x.date} : il en reste ${x.n}, et toutes comptent !`,
    navyStep: (x) => `Aidez la marine quand elle appelle : ${x.n} cargaisons livrées font une opération, et il nous en faut ${x.k} !`,
    navyWait: (x) => `Montez d'abord à 100, au niveau ${x.lv} : nos ${x.n} opérations avec la marine ne comptent qu'ensuite !`,
    aid: (x) => `Répondez au prochain appel à l'aide : ${x.n} font un haut fait, et les suivants paient plein tarif !`,
    show: (x) => `Réparez votre plus beau navire et inscrivez-le au salon naval : ${x.n} Pavillons d'honneur font un haut fait !`,
    grow: (x) => (x.left ? `Échangez un petit navire contre un plus gros : encore ${x.left} jusqu'au niveau ${x.n}. Gardez les équipages qui apprennent !`
      : `Échangez vos petits navires contre de plus gros jusqu'au niveau ${x.n}, et gardez les équipages qui apprennent !`),
    pirates: (x) => `Embarquez des gardes quand votre route croise des pirates : ${x.n} attaques repoussées, et ils viendront deux fois moins !`,
    spotless: (x) => `Réparez tôt, laissez les délais trop serrés : ${x.n} mois sans incident font un haut fait. C'est votre année !`,
    spotlessLevel: (x) => `Réparez tôt, et laissez les délais trop serrés : ${x.n} mois sans incident comptent dès le niveau ${x.lv}.`,
    deeds: (x) => `Visez « ${x.p} », votre haut fait le plus proche : ${x.k} sur ${x.n}. Le Conseil demande déjà qui vous êtes !`,
    deedsOpen: (x) => `Ouvrez la médaille 🌟 et choisissez votre prochain haut fait : vous en avez ${x.k} sur ${x.n} !`,
    hold: (x) => `Prenez le service de presse au QG stratégique : il protège vos ${x.n} mois à 100. Je veille aussi !`,
    voiceHunt: (x) => `Choisissez la « Chasse aux trafics » : elle fera fouiller ${x.r}, qui fait baisser le cap moral !`,
    voiceInspect: (x) => `Choisissez les « Inspections dans tous les ports » : elles retiendront les navires usés de ${x.r}, proche d'une victoire !`,
    voiceCharter: (x) => `Choisissez la « Charte des cargaisons propres » : elle paie vos marchandises utiles ${x.share} de plus !`,
    voiceAny: 'Votez pour la mer d\'abord : une mesure que vos navires respectent déjà ne vous coûte rien !',
    order: 'Livrez une aide d\'urgence, ou dénoncez un tricheur : le cap moral remonte, et les pirates reculent !',
    oil: 'Portez des céréales, du café ou des fruits plutôt que du pétrole : il coûte de la vertu 💚.',
    oneWay: 'Ce navire rentre à vide, et c\'est normal : son contrat a payé le retour de tout l\'équipage !',
    lossTrust: (x) => `${x.n} points de confiance à regagner (${x.why}) !`,
    lossVirtue: (x) => `${x.n} points de vertu à regagner (${x.why}) !`,
    // Ce qu'elle dit autrement que les autres (SHARED.fall, SHARED.block)
    fall: {
      'contrebande': (x) => `Laissez les colis : cette saisie coûte ${x.n} de vertu. Céréales, fruits et bois la font remonter !`, // la parole entière
      'douanes et amendes': 'Laissez les colis et les pays sous embargo.',
      'affaires noires': 'Laissez les affaires noires : elles se savent, même sans preuve.',
      'infamie': 'Laissez les affaires noires : l\'infamie plafonne vos deux notes.',
      'QG stratégique': 'Payez vos prochains coups en argent, par la voie officielle.',
    },
    block: { reputation: (x) => `Semez le doute sur ${x.r} au QG stratégique, par la voie officielle.` },
    brokeIdle: 'Un contrat court, là où un navire attend déjà, et aucun achat. Les grands capitaines se font ici !',
    brokeLoaded: (x) => `Faites partir le ${x.s} plus lentement, mais à l'heure : moins de carburant, et l'argent rentre. Tête haute !`,
    brokeSea: (x) => `N'achetez rien avant la prochaine livraison : ${x.rate} par an d'intérêts. Les grands capitaines se font ici !`,
    embargo: (x) => `Plus d'affaire sous embargo, et « ${x.p} » est à vous dans ${x.n} ans. On repart !`,
    grey: (x) => `Plus d'affaire grise ni de coup bas, et « ${x.p} » est à vous dans ${x.n} ans. On repart !`,
    lead: (x) => `Elle mène vers « ${x.p} », courage !`,
    hit: 'Courage !',
    road: (x) => `Voyez ${x.who} pour « ${x.p} » : vous y êtes dans la course !`,
    lag: {
      'Réputation': (x) => `Relevons d'abord ${x.p} : à ${x.v}, c'est elle qui vous retient ! ${x.r} a une belle avance.`,
      'Hauts faits': (x) => (x.k === 1 ? (x.of ? `Il manque un haut fait, « ${x.p} » : ${x.done} sur ${x.of} ! ${x.r} a une belle avance.` : `Il manque un haut fait, « ${x.p} » ! ${x.r} a une belle avance.`)
        : x.of ? `Il manque ${x.k} hauts faits, d'abord « ${x.p} » : ${x.done} sur ${x.of} ! ${x.r} a une belle avance.` : `Il manque ${x.k} hauts faits, d'abord « ${x.p} » ! ${x.r} a une belle avance.`),
      'Niveau': (x) => `Échangez un petit navire contre un plus gros : encore ${x.left} jusqu'au niveau ${x.n} ! ${x.r} a une belle avance.`,
    },
    far: (x) => (x.here ? `Ici, ${x.r} a une belle avance.` : `${x.r} a une belle avance.`),
  },

  // LEO, ancien champion, « Compagnie légendaire ». Regarde d'abord les records : qui les tient, et l'écart. Il voit déjà le film qu'on
  // fera de VOTRE carrière : le public, le méchant, le suspense, et il aime les machines (choix du propriétaire, 2027-01-01 : « I feel leo
  // should have something else but always talking about him », « you can use techy stuff as well »). De lui, rarement. Jamais : une
  // histoire de sa vie, une leçon de vertu, une plaisanterie sur la confiance ou la vertu perdue (on l'entend trop souvent).
  leo: {
    win: (x) => `Des stades portent mon nom. Maintenant, je vous entraîne. Tenez ${x.n} records à la fois pendant ${x.m} mois, et on fera un film sur vous.`,
    timeLate: 'Livrez à l\'heure à chaque fois : un seul retard remet la série à zéro. Respirez, on recommence.',
    timeOk: 'Livrez à l\'heure, à chaque fois : la plus longue série est un record. Le public adore les séries.',
    loaded: 'Vérifiez qu\'une cargaison attend à l\'arrivée avant de signer. Un champion ne joue pas devant des sièges vides.',
    chase: 'Gardez la tête dans les collections : ports, marchandises, familles. Le premier qui en complète une la garde pour toujours.', // mots du propriétaire (2027-01-01) : au départ, tout le monde est premier
    ports: (x) => `À paie égale, allez dans un port nouveau où une cargaison attend : les ${x.n} comptent pour deux records.`,
    goods: (x) => `À paie égale, portez une marchandise nouvelle : ${x.n} font un record. Un champion sait tout jouer.`,
    cities: (x) => `Répondez aux appels d'offres des villes : ${x.n} gagnés font un record. Elles crieront votre nom.`,
    families: (x) => `Prenez votre prochain navire dans une famille que vous n'avez pas : ${x.n} familles font un record.`,
    june: 'En juin, promettez ce que vous tiendrez à coup sûr : des places s\'ouvrent. Promettez petit, jouez grand.',
    wheels1: 'Votre première saison est finie. J\'ai jeté mes petites roues au bout d\'une semaine. Vous gardez les vôtres ?',
    wheels2: (x) => `${x.n} saisons. Aucun champion n'a gagné avec des petites roues. Vous gardez les vôtres ?`,
    wheels3: 'Je repose la question de janvier dernier, dans le même blouson. Vous gardez vos petites roues ?',
    wheelsOff: 'Bien, je coupe le tutoriel. Vous le retrouverez au bas de ma page, en cas de besoin.',
    cash: 'Achetez comptant, pas à crédit : le fret baisse. On ne court pas avec des poids aux chevilles.',
    noBuy: 'N\'achetez rien tant que la caisse est vide : remplissez vos navires. Toute grande carrière a cette scène.',
    big: 'Échangez vos petits navires contre de plus gros : les records qui restent se jouent dans cette catégorie.',
    haul: (x) => `Remplissez votre plus gros navire et partez loin : ${x.sum} en un voyage font un record inoubliable.`,
    gap: (x) => (x.p ? `Visez « ${x.p} », votre record le plus proche. Il en faut ${x.n} pour finir la saison de cette série.` : `Ouvrez la médaille 🏆 et visez le record le plus proche. Il en faut ${x.n} pour finir la saison de cette série.`),
    stunts: (x) => `Préparez votre flotte : ${x.n} exploits vous attendent au départ du compte à rebours. Tout le monde regardera.`,
    stuntPhoto: (x) => `Réunissez ${x.n} navires dans le même port, le même jour, et votre film aura son affiche.`,
    stuntSun: (x) => `Placez un navire au port dans chacune des ${x.n} mers, le même jour. Il sera midi quelque part.`,
    stuntTour: 'Lancez un navire autour du monde, sans canal, une cargaison livrée à chaque escale. On en parlera longtemps.',
    stuntFight: 'Laissez vos équipages à quai près des rivaux : une bagarre gagnée suffit. Vos marins font leurs propres cascades.',
    hold: 'Surveillez le rival le plus proche de vos records, et faites-en plus que lui. Une finale se défend.',
    reopen: (x) => `Rouvrez « ${x.p} » au QG stratégique : refaites la preuve avant ${x.r}, et ce record est à vous.`,
    reopenNow: (x) => `Refaites la preuve de « ${x.p} » avant ${x.r} : la première des deux garde le record.`,
    lostTo: (x) => `Reprenez le record « ${x.p} » : ${x.r} vous l'a pris, faites encore mieux. Les champions adorent les revanches.`,
    lost: (x) => `Refaites le record « ${x.p} » : il n'est plus à vous. Les champions adorent les revanches.`,
    oneWay: 'Ce retour à vide est déjà payé par son contrat. Même les champions s\'arrêtent à la mi-temps.',
    lossTrust: (x) => `Vous avez perdu ${x.n} points de confiance (${x.why}).`,
    lossVirtue: (x) => `Vous avez perdu ${x.n} points de vertu (${x.why}).`,
    // Deux causes dites en entier, avec les mots du propriétaire (2027-01-01) ; net : toute la baisse du mois (les autres causes : SHARED.fall)
    fall: {
      'retards': (x) => `Prenez des contrats avec quelques jours de marge. Vous avez perdu ${x.net} points de confiance (vos livraisons rament).`,
      'pétrole': () => 'Misez sur les navires à céréales, à café, à fruits ou à bois plutôt que sur les pétroliers. Le pétrole pèse lourd sur votre vertu, ces temps-ci.',
    },
    brokeIdle: 'N\'achetez rien, et prenez un contrat court là où un navire attend déjà. Debout, le public attend.',
    brokeLoaded: (x) => `Faites partir le ${x.s} plus lentement, mais à l'heure : moins de carburant, l'argent rentre. Le temps, c'est de l'argent, mais prendre son temps, ça fait aussi de l'argent.`,
    brokeSea: (x) => `N'achetez rien avant la prochaine livraison : emprunter coûte ${x.rate} par an. Un film qui explose son budget est un film qui ne sortira jamais.`,
    lead: (x) => `Pour l'instant, elle mène vers « ${x.p} ».`,
    // Un coup reçu : sa fin, et une autre quand le coup arrête votre compte à rebours (sim/advisors.js warHits)
    hit: 'Les héros ne gagnent pas avant d\'avoir battu le méchant une dernière fois.', // mots du propriétaire (2027-01-01)
    hitHold: 'Votre film manquait de suspense.',
    road: (x) => `Voyez ${x.who} pour « ${x.p} » : vous y êtes dans la course.`,
    lag: { 'Records détenus': (x) => (x.k === 1 ? `${x.r} a 1 record, vous ${x.n}. Inadmissible. Allez chercher « ${x.p} », le plus proche.` // mots du propriétaire (2026-12-30)
      : `${x.r} a ${x.k} records, vous ${x.n}. Inadmissible. Allez chercher « ${x.p} », le plus proche.`) },
    far: (x) => (x.here ? `Ici, ${x.r} est loin devant. Inadmissible.` : `${x.r} est loin devant. Inadmissible.`),
  },

  // VIKTOR, « La flotte fantôme ». Regarde d'abord le risque de se faire prendre, puis les étoiles. Froid, sec, moqueur ; aucun
  // point d'exclamation. Jamais : un bravo sincère, une morale, une affaire sans son risque ; ni la marchandise, la paie, la
  // destination ou la date d'une affaire noire (le propriétaire, 2026-12-10 : pas un disque rayé).
  viktor: {
    win: 'Personne ne m\'a jamais attrapé. Je n\'entraîne que l\'élite. On gagne quand la mer est à nous : liste noire, quatre gangs, désordre.',
    timeLate: 'Livrez à l\'heure. Jusqu\'à la liste noire, il nous faut la confiance 🤝. Un bon masque ne glisse pas.',
    timeOk: 'À l\'heure, toujours. La confiance 🤝 amène contrats et crédit. Un bon masque se porte longtemps.',
    parcelsHome: (x) => `Cachez ${x.n} colis avec vos cargaisons : un voyage, payé deux fois. Lisez d'abord le risque de fouille.`,
    parcels: (x) => `Prenez ${x.n} colis dans une même ville : son gang s'en souvient. Refusez ceux où la fouille est probable.`,
    places: (x) => `Remplissez vos ${x.n} places de vieux petits cargos : la douane bâille. Gardez de quoi réparer. Sans discuter.`,
    june: 'Fin juin, promettez le plus facile à tenir. Des places s\'ouvrent. Souriez pour la photo. Une fois.',
    wheels1: 'Un an. Vous respirez encore. Faut-il toujours vous tenir la main ? Je porte des gants.',
    wheels2: (x) => `${x.n} ans, et on vous tient encore la main. Les gens commencent à parler. On continue ?`,
    wheels3: 'Janvier. Ma main est froide. La vôtre est toujours dedans. Encore un an ?',
    wheelsOff: 'Bien. J\'efface les traces. Enfin, presque : il en reste une au bas de ma page.',
    cash: 'Achetez comptant, jamais à crédit. Le fret baisse, et une banque pose des questions.',
    noBuy: 'N\'achetez rien, la caisse est vide. Remplissez vos navires. Mes élèves font cette erreur une fois.',
    services: (x) => `Activez vos contacts à ${x.p}, navire vide à quai. Deux services et un colis, et c'est ✮3.`,
    servicesNone: (x) => `Prenez ${x.n} colis dans la même ville sous embargo. Son gang se souviendra, et on parlera services.`,
    dark: (x) => `Prenez une affaire noire à ${x.p}, si le risque de fouille est bas. Refuser ne coûte rien.`,
    darkNone: 'Gagnez ✮3 avec un gang. Ensuite, une affaire noire, si le risque de fouille est bas.',
    list: (x) => `Sortez vos navires des ports qui vont fermer, et remboursez. À ${x.n} d'infamie, la liste noire, pour toujours.`,
    threeLast: (x) => `Recommencez ${x.p}, le dernier pays : colis, services, ✮3. Un vieux cargo : la douane trouve moins.`,
    threeTwo: (x) => `Recommencez ${x.p}, puis ${x.o} : colis, services, ✮3. Un gang à la fois, c'est plus discret.`,
    three: 'Recommencez dans les autres pays sous embargo : colis, services, ✮3. Lisez le risque à chaque fois.',
    four: 'Montez un gang à la fois : trois affaires, un service, un colis. Une prise : tout est à refaire.',
    family: 'Appelez la famille au QG stratégique : chacun de ses coups retient le cap moral en bas.',
    familySave: (x) => `Mettez ${x.sum} de côté pour appeler la famille : chacun de ses coups retient le cap moral en bas.`,
    familyNow: (x) => `Appelez la famille au QG stratégique : « ${x.p} », ${x.sum}, et ${x.n} mois où le cap moral remonte moins.`,
    order: (x) => `Livrez encore, petits risques seulement : le cap moral doit rester à ${x.n} pendant ${x.k} mois. Du calme.`,
    listed: 'Prenez la sûreté au QG stratégique : sur la liste noire, on vous vise sans remords.',
    rival: (x) => `Livrez plus d'affaires noires : ${x.r} tire plus fort que vous, la victoire serait pour elle.`,
    star2Home: (x) => `Activez vos contacts à ${x.p}, cales vides : chez vous, le gang vous voit déjà ✮2.`,
    star2: (x) => `Activez vos contacts à ${x.p}, navire à quai, cales vides : vous y êtes ✮2.`,
    star3: (x) => `Amenez un navire vide à ${x.p} : à ✮3, leurs affaires noires vous attendent. Lisez le risque.`,
    star4: (x) => `Faites passer vos affaires par ${x.p} : à ✮4, personne n'y fouille plus vos navires. Savourez.`,
    fronts: 'Vendez aussi des marchandises honnêtes : nos sociétés-écrans signent les papiers. Vos acheteurs ne liront jamais votre nom.',
    lift: (x) => `Gardez l'Iran et le Venezuela : l'embargo y finit le ${x.date}, mais la victoire les compte toujours.`,
    big: 'Un gros coup attend, ville ✮4, cales vides. Un rival peut payer la douane pour vous guetter.',
    supply: (x) => `Ravitaillez les pirates depuis ${x.p}, ${x.n} points de cap moral en moins. Un navire discret : la marine guette.`,
    parcelBig: (x) => `Prenez un petit colis à ${x.p}, vers une douane clémente. Le plus gros, pris, vous coûterait ${x.sum}.`,
    parcelDocked: (x) => `Regardez les colis de ${x.p} pour le ${x.s}, jusqu'à ${x.sum}. Lisez le risque de fouille, puis décidez.`,
    parcelSoon: (x) => `Prévoyez un colis pour le ${x.s} à ${x.p}, jusqu'à ${x.sum}. Lisez le risque de fouille avant.`,
    officer: (x) => `Préférez les colis pour ${x.p} : ce douanier vous connaît, et fouille ${x.share} moins souvent.`,
    officerNo: (x) => `Évitez les colis pour ${x.p} jusqu'au ${x.date} : plus personne n'y prendra votre argent.`,
    sealed: 'Pas d\'affaires noires avec ce navire : son transpondeur le trahit. Gardez un vieux cargo.',
    oneWay: 'Ce navire rentre à vide, son contrat a payé le retour. Rien à bord, rien à déclarer.',
    brokeIdle: 'N\'achetez rien. Contrat court, là où un navire attend déjà. Mes élèves font cette erreur une fois.',
    brokeLoaded: (x) => `Faites partir le ${x.s} plus lentement, mais à l'heure. Moins de carburant, et l'argent rentre. En silence.`,
    brokeSea: (x) => `N'achetez rien avant la prochaine livraison. ${x.rate} par an d'intérêts. Mes élèves font cette erreur une fois.`,
    // Ce que le coup arrête ; le nom de la victoire seulement quand il est trop tôt pour le jouer (early).
    lead: (x) => (x.early ? `Elle mène vers « ${x.p} ». Dommage.` : x.kind === 'domination' ? 'Sa prochaine offre y perdra. Dommage.' : 'Son compte à rebours attendra. Dommage.'),
    hit: 'Vous comptez, enfin.',
    // Dans la lettre du mois, quand la vertu monte (sim/letter.js viktorWord).
    virtue1: 'On dit que vous avez bon cœur. C\'est un mal nécessaire. Ne vous habituez pas.',
    virtue2: 'De la vertu, encore. Au début, tout le monde en a besoin. Je regarderai ailleurs.',
    virtue3: 'Encore de la vertu. J\'espérais que ça vous passerait.',
    road: (x) => `Voyez ${x.who} pour « ${x.p} » : vous y êtes dans la course.`,
    lag: {
      'Sur la liste noire': (x) => (x.k === 1 ? `Encore ${x.left} d'infamie avant la liste noire : une affaire noire suffit. ${x.r} est loin devant. Évidemment.`
        : `Encore ${x.left} d'infamie avant la liste noire : ${x.k} affaires noires suffisent. ${x.r} est loin devant. Évidemment.`),
      'De la famille (✮4)': (x) => `Finissez d'abord avec le gang le plus avancé, ${x.p}. ${x.r} est loin devant. Évidemment.`,
    },
    far: (x) => (x.here ? `Ici, ${x.r} est loin devant. Évidemment.` : `${x.r} est loin devant. Évidemment.`),
  },
};

// Ce que tous disent avec les mêmes mots, faits seulement : chacun y ajoute sa fin (lossTrust, lead, hit, far). Un personnage
// qui ne le dirait pas ainsi a sa propre version chez lui (Grace : fall, block).
export const SHARED = {
  // Quoi faire contre la cause qui a fait baisser une note. Les causes sont les libellés de changeTrust / changeVirtue (sim/core.js).
  fall: {
    'retards': 'Prenez des contrats avec quelques jours de marge.',
    'cargaisons avariées': 'Réparez vos navires usés : la cargaison s\'y abîme.',
    'détentions': 'Passez au chantier avant un port strict.',
    'incidents': 'Réparez vos navires usés : ils ont plus d\'accidents.',
    'coque rouillée': 'Réparez au chantier : les ports soigneux voient la rouille.',
    'promesse rompue': 'En juin, promettez seulement ce que vous tiendrez.',
    'simple coque': 'Renforcez au chantier la coque de votre vieux pétrolier.',
    'pannes sèches': 'Faites le plein indiqué dans Appareiller.',
    'contrats abandonnés': 'Ne signez que ce que votre navire peut livrer.',
    'naufrages': 'Réparez les vieux navires, lisez les risques de la route.',
    'navires détournés': 'Contournez les eaux sombres au drapeau noir.',
    'saisies de la banque': 'Gardez toujours de la trésorerie en réserve.',
    'marchandise louche': 'Laissez les lots douteux des ports louches.',
    'retour vers votre cible': 'Livrez à l\'heure à chaque voyage.', // les autres livrent mieux que vous
    'bonus': 'Gagnez un haut fait : lui ne s\'efface pas.', // le même retour, quand vous livrez aussi bien qu'eux (bonusFades)
    'doute semé': 'Prenez le service de presse au QG stratégique.',
    'QG stratégique': 'Payez vos prochains coups en argent, pas en réputation.',
    'pétrole': 'Préférez les céréales, le café ou les fruits au pétrole.',
    'affaires noires': 'Portez des cargaisons utiles : les affaires noires se savent.',
    'contrebande': 'Lisez le risque de fouille avant de prendre un colis.',
    'douanes et amendes': 'Lisez le risque de douane avant de signer.',
    'marées noires': 'Réparez vos pétroliers usés, ou renforcez leur coque.',
    'scandales': 'Passez par la voie officielle au QG stratégique : aucune fuite.',
    'coups bas': 'Passez par la voie officielle au QG stratégique.',
    'faux certificats': 'Réparez le navire, plutôt que d\'acheter un certificat.',
    'infamie': 'Moins d\'affaires noires : l\'infamie plafonne vos deux notes.',
  },
  fallUp: {
    confidence: 'Livrez à l\'heure : c\'est ce qui la fait remonter.',
    virtue: 'Portez des céréales, du café ou des fruits.',
  },
  // Freiner celui qui mène : le coup du QG stratégique, ou ce qui sert d'ici là (early).
  block: {
    domination: (x) => `Barrez les rachats de ${x.r} au QG stratégique.`,
    reputation: (x) => `Semez le doute sur ${x.r} au QG stratégique.`,
    legend: (x) => `Contestez un record de ${x.r} au QG stratégique.`,
    shadow: (x) => `Faites tomber un contact de ${x.r} au QG stratégique.`,
  },
  blockEarly: {
    domination: (x) => `Frappez les affaires de ${x.r} au QG stratégique.`,
    reputation: (x) => `Attendez ses ${x.n} hauts faits pour semer le doute sur ${x.r}.`,
    legend: (x) => `Battez d'abord un des records de ${x.r}.`,
    shadow: (x) => `Prévenez la douane des cargaisons noires de ${x.r}.`,
  },
  // Un coup du QG stratégique vient de toucher la compagnie : la réponse la plus rapide, puis ce qu'il arrête.
  hit: {
    contestHold: (x) => `Refaites la preuve de « ${x.p} » : une enquête arrête votre compte à rebours.`,
    contest: (x) => `Refaites la preuve de « ${x.p} » : une enquête vise ce record.`,
    doubtHoldTrust: (x) => `Livrez ${x.k} fois à l'heure : votre compte à rebours attend cette confiance.`,
    doubtHoldVirtue: 'Portez des cargaisons utiles jusqu\'à revenir à 100 : on sème le doute sur vous.',
    doubtTrust: (x) => `Livrez ${x.k} fois à l'heure : la confiance perdue (${x.n} points) reviendra.`,
    doubtVirtue: (x) => `Portez des cargaisons utiles : on sème le doute, ${x.n} points de vertu en moins.`,
    vote: (x) => `Offrez ${x.share} de plus : votre prochaine offre est barrée, ${x.n} points de chance perdus.`,
    contact: (x) => `Faites ${x.k} missions pour le gang que vous avez perdu, et son étoile revient.`,
    contactHold: (x) => `Vite, ${x.k} missions pour le gang que vous avez perdu : votre compte à rebours attend.`,
    reopen: (x) => `Refaites la preuve de « ${x.p} » avant ${x.r} : la première garde ce record.`,
    business: (x) => `Gardez votre dette sous votre limite : on frappe vos affaires, environ ${x.sum} de pertes.`,
  },
  // Loin derrière : quoi faire sur la part de la victoire où le meneur a le plus d'avance (libellés de victoryProgress), quand le conseiller
  // n'a pas sa parole entière à lui, avec les chiffres du jour (lag, chez lui ; sim/advisorfacts.js lagFacts).
  lag: {
    shadow: {
      'De la famille (✮4)': 'Montez un gang à la fois : trois affaires, un service, un colis.',
      'Cap moral': 'Enchaînez les affaires noires : le cap moral remonte seul chaque mois.',
      'Traction sur 12 mois': (x) => `Enchaînez les affaires noires : qui tire le plus en ${x.k} mois gagne.`,
    },
  },
  lagStep: (x) => `Finissez « ${x.p} » avant toute autre chose.`,
};
