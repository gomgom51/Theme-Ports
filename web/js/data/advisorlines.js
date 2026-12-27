// Tout ce que disent les conseillers, un personnage par page (choix du propriétaire, 2026-12-24). sim/advisors.js décide quand,
// et garde les étapes, leurs objectifs et « Comment ça marche ».
//
// LA RÈGLE (le propriétaire, 2026-12-24 : « The goal is primarily to help players do the next right move. Flavor can be
// added on it. But I don't want to see someone blabbing about a fictive life of buying coffee, while you just need to advise
// how you should structure your record chase ») :
// - le geste d'abord, puis pourquoi : une quinzaine de mots, WORDS au plus (tools/advisor-lines.mjs les compte, en français
//   et en anglais ; un nom compte pour un mot) ;
// - la saveur est facultative : après le geste, cinq mots au plus, jamais une histoire de sa vie. Sans elle, le conseil reste
//   entier ; un conseil sur deux n'en a pas ;
// - le caractère est dans le ton, et dans ce que chacun regarde en premier ;
// - un risque se dit avant la décision, jamais après (règle n° 1) ;
// - jamais un prêt quand la caisse est vide ou que le fret baisse (cash, noBuy) ; jamais un geste impossible aujourd'hui sans
//   dire ce qui manque ; jamais « achetez N navires » ; jamais une couleur ou un écran qui a changé depuis.
//
// Une ligne : un texte, ou (x) => texte. x porte les noms et les nombres du moment : r une compagnie, s un navire, p un port
// ou une victoire, n et les autres des nombres déjà écrits. Les mêmes clés chez tous pour ce que tous disent.
export const WORDS = 18;

export const ADVISOR_LINES = {
  // PETRUȚA, capitaine du port de Constanța, « Le plus riche ». Regarde d'abord la caisse, la dette et le fret, puis les
  // navires. Peu de mots, un seul silence « … », aucun point d'exclamation. « Bine » est son plus grand compliment, gardé pour
  // les grands moments. Jamais : « empruntez » quand le fret baisse, une plaisanterie, un compliment gratuit.
  petruta: {
    timeLate: 'Prenez des délais plus larges. … Un retard fait baisser la confiance 🤝, donc vos prochains contrats.',
    timeOk: 'Continuez à livrer à l\'heure. … La confiance 🤝 monte : meilleurs contrats, crédit moins cher.',
    loaded: 'Regardez ce qui attend à l\'arrivée avant de signer. … Un voyage à vide ne paie rien.',
    places: (x) => `Remplissez vos ${x.n} places de navires. … Empruntez, si le navire gagne plus que le prêt ne coûte.`,
    june: 'Fin juin, promettez ce que vous tiendrez à coup sûr. … De nouvelles places de navires s\'ouvrent.',
    cash: (x) => (x.cheaper ? 'Achetez comptant, pas à crédit. … Le fret baisse, le prix des navires aussi.' : 'Achetez comptant, pas à crédit. … Le fret baisse.'),
    noBuy: 'N\'achetez rien tant que la caisse est vide. … Remplissez d\'abord vos navires.',
    trade: 'Vendez votre plus petit navire, achetez plus gros. … Même place, plus de cale.',
    bigger: (x) => `Continuez à échanger pour plus gros. … Après ${x.n} navires, chacun de plus coûte des frais de bureau.`,
    image: 'Ouvrez les médailles, et visez la plus proche. … Chacune fait valoir la compagnie plus cher.',
    block: 'Freinez celui qui mène, au QG stratégique. … S\'il gagne avant vous, votre fortune ne compte plus.',
    // Moments
    first: 'Gardez l\'écart : cales pleines, contrats enchaînés. … Numéro un. Bine.',
    endFirst: (x) => `Prenez des contrats sûrs, aucun pari. … Vous êtes en tête, et il reste ${x.n} mois.`,
    endBehind: (x) => `Prenez les gros contrats, vendez vos moins bons navires. … ${x.r} vaut ${x.sum} de plus, il reste ${x.n} mois.`,
    near: (x) => `… Elle approche de la victoire « ${x.p} ».`,
    // Conseils du mois
    idleFull: (x) => `Échangez un petit navire contre un plus gros. … ${x.sum} dorment en caisse.`,
    idleSlot: (x) => `Remplissez votre place de navire vide. … ${x.sum} dorment en caisse.`,
    empty: (x) => `Finissez chaque voyage là où une cargaison attend. … ${x.k} voyages sur ${x.n} à vide en trois mois.`,
    rent: (x) => `Remplacez le ${x.s} par plus gros. …`,
    worn: (x) => `Réparez le ${x.s} au prochain chantier. … Usé, il tombe en panne, et les inspecteurs le retiennent.`,
    oneWay: 'Rien à corriger. … Ce navire rentre à vide, et son contrat a déjà payé le retour.',
    lossTrust: (x) => `… ${x.n} points de confiance en moins (${x.why}).`,
    lossVirtue: (x) => `… ${x.n} points de vertu en moins (${x.why}).`,
    // Caisse vide : un navire vide à quai, un navire chargé à quai, tous en mer
    brokeIdle: 'N\'achetez rien. … Prenez un contrat court, là où un navire attend déjà.',
    brokeLoaded: (x) => `Faites partir le ${x.s} plus lentement. … Il brûle moins de carburant, et sa livraison remplit la caisse.`,
    brokeSea: (x) => `N'achetez rien avant la prochaine livraison. … Un découvert coûte ${x.rate} par an.`,
    // Hors de la route
    credit: 'Remplissez ce navire tout de suite. … Il est à crédit, et le fret baisse.',
    // Face aux autres
    lead: (x) => `… Elle mène vers « ${x.p} ».`,
    hit: '… Restez calme.',
    road: (x) => `Voyez ${x.who} pour « ${x.p} » : vous y êtes dans la course.`,
    far: (x) => `… Ici, ${x.r} est loin devant.`,
  },

  // MAX, courtier des années 80, « Seul maître à bord ». Regarde d'abord qui est faible, et ce qu'il coûte. Court, bruyant,
  // l'argent partout ; « capitaine » et les points d'exclamation sont sa saveur. Jamais : une morale, ni un geste cher sans
  // son prix ou ce qui manque pour le faire.
  max: {
    timeLate: 'Visez des délais plus larges, capitaine : un retard, c\'est de la confiance 🤝 perdue, donc de l\'argent !',
    timeOk: 'Continuez à livrer à l\'heure ! La confiance 🤝, c\'est de l\'argent : meilleurs contrats, crédit moins cher !',
    loaded: 'Avant de signer, regardez ce qui attend à l\'arrivée : un navire vide, c\'est de l\'argent perdu !',
    places: (x) => `Remplissez vos ${x.n} places, capitaine ! Empruntez, tant que le navire gagne plus que le prêt ne coûte !`,
    june: 'Fin juin, promettez ce que vous tiendrez à coup sûr : de nouvelles places de navires, donc plus d\'argent !',
    cash: 'Achetez comptant, capitaine, pas à crédit : le fret baisse, le prêt, lui, coûte toujours autant !',
    noBuy: 'N\'achetez rien, capitaine, la caisse est vide : remplissez d\'abord vos navires !',
    level: (x) => `Prenez de plus gros navires, capitaine : à ${x.sum} d'actifs, vous pourrez racheter vos concurrents !`,
    prey: (x) => `Visez ${x.r}, la plus à portée ! Il faut peser ${x.need} fois sa valeur, vous en êtes à ${x.have}.`,
    noPrey: 'Grossissez encore, capitaine : personne n\'est à votre portée !',
    voteNever: (x) => `Semez le doute sur ${x.r}, capitaine : trop respectée, ses actionnaires refuseraient de vendre !`,
    voteBreak: (x) => `Frappez les affaires de ${x.r}, capitaine : ses actionnaires ne vendront pas, mais trop endettée, elle se brise !`,
    voteClean: (x) => `Soignez votre réputation, capitaine : au-dessus de ${x.n}, elle efface l'infamie de ${x.r}, et ses actionnaires vendront !`,
    voteCash: (x) => `Mettez ${x.sum} de côté pour ${x.r}, capitaine : un rachat se paie comptant, sans emprunt !`,
    promise: 'En juin, promettez des rachats, capitaine : promesse tenue, vos offres s\'ouvrent l\'année suivante !',
    promiseShips: 'Promettez des navires en juin, capitaine, pas des rachats : personne n\'est encore à votre portée !',
    offerLevel: (x) => `Prenez de plus gros navires, capitaine : votre proie est à portée, il manque le niveau ${x.n} du bureau !`,
    offerTry: 'Promettez des rachats en juin, capitaine : votre proie est à portée, il manque une tentative !',
    offer: (x) => `Offrez au-dessus du prix, capitaine : ${x.share} de plus, c'est environ ${x.n} points de chance au vote !`,
    break: 'Brisez les plus gros, capitaine : frappez leurs affaires jusqu\'à leur limite de dette, puis déposez votre créance !',
    force: (x) => `Forcez la vente d'un navire de ${x.r}, capitaine : ses actionnaires prendront peur avant votre prochaine offre !`,
    door: 'Gardez votre dette sous votre limite, capitaine : au-dessus, un concurrent peut nous briser sans vote !',
    last: (x) => `Achevez ${x.r}, capitaine : c'est le dernier concurrent encore debout !`,
    ownDebtOver: (x) => `Remboursez tout de suite, capitaine : votre dette dépasse votre limite, et ${x.r} peut nous briser !`,
    ownDebt: (x) => `Remboursez, capitaine : votre dette approche de votre limite. Au-dessus, ${x.r} peut nous briser !`,
    breakNow: (x) => `Déposez votre créance sur ${x.r}, capitaine : elle doit plus que sa limite, et elle est à nous !`,
    breakRace: (x) => `Frappez les affaires de ${x.r}, capitaine : dépensez plus que ${x.o}, et la créance est à nous !`,
    empty: (x) => `Finissez chaque voyage là où une cargaison attend, capitaine : ${x.k} sur ${x.n} à vide en trois mois !`,
    rent: (x) => `Remplacez le ${x.s} par plus gros, capitaine !`,
    worn: (x) => `Réparez le ${x.s} au prochain chantier, capitaine : usé, il casse, et les inspecteurs le retiennent !`,
    oneWay: 'Rien de perdu, capitaine : ce navire rentre à vide, et son contrat a déjà payé le retour !',
    lossTrust: (x) => `${x.n} points de confiance perdus, capitaine (${x.why}) !`,
    lossVirtue: (x) => `${x.n} points de vertu perdus, capitaine (${x.why}) !`,
    brokeIdle: 'Contrat court, capitaine, là où un navire attend déjà ! On encaisse d\'abord, on achète après !',
    brokeLoaded: (x) => `Faites partir le ${x.s} plus lentement, capitaine : moins de carburant à payer, et sa livraison nous renfloue !`,
    brokeSea: (x) => `On n'achète rien avant la prochaine livraison, capitaine : ce découvert coûte ${x.rate} par an !`,
    attempt: (x) => `Faites une offre, capitaine : une tentative dort, et ${x.r} est à votre portée !`,
    lead: (x) => `Elle mène vers « ${x.p} », capitaine !`,
    hit: 'Tenez bon, capitaine !',
    road: (x) => `Voyez ${x.who} pour « ${x.p} », capitaine : vous y êtes dans la course !`,
    far: (x) => `Ici, ${x.r} est loin devant !`,
  },

  // GRACE, membre du Conseil maritime, « La plus respectée ». Regarde d'abord la vertu, les équipages, ceux qui ont besoin
  // d'aide. Chaleureuse, toujours avec la prochaine bonne action. Jamais : un reproche, un conseil de contrebande, une rumeur
  // sous la table (elle passe par la voie officielle), une vraie perte prise à la légère.
  grace: {
    timeLate: 'Choisissez des délais plus larges : la confiance 🤝 remonte à chaque livraison à l\'heure. On y arrive !',
    timeOk: 'Continuez à livrer à l\'heure : la confiance 🤝 monte, avec de meilleurs contrats et un crédit moins cher !',
    loaded: 'Avant de signer, regardez ce qui attend à l\'arrivée : vos navires peuvent gagner à l\'aller et au retour !',
    places: (x) => `Remplissez vos ${x.n} places de navires, et empruntez si le navire gagne plus que le prêt ne coûte !`,
    june: (x) => `Arrivez fin juin avec ${x.n} de réputation : vos actionnaires ajoutent une place de navire à votre promesse !`,
    cash: 'Remplissez d\'abord vos navires, et achetez comptant plutôt qu\'à crédit : le fret baisse en ce moment.',
    noBuy: 'Remplissez d\'abord vos navires, et n\'achetez rien tant que la caisse est vide. Ça va revenir !',
    clean: (x) => `Dès aujourd'hui, ni colis, ni embargo, ni cargaison ☣ : ${x.n} ans ainsi font deux hauts faits !`,
    denounceMore: (x) => `Dénoncez aussi les prochains : ${x.k} sur ${x.n}. À ${x.n}, leurs mauvais tours se voient avant de signer !`,
    denounce: (x) => `Dénoncez chaque chargeur qui vous triche : la vertu 💚 monte, et ${x.n} dénonciations font un haut fait !`,
    aidNow: (x) => `Livrez cette aide d'urgence, même payée à ${x.share} : la vertu 💚 monte, et ${x.n} font un haut fait !`,
    free: (x) => `Libérez ${x.p} de son gang au QG stratégique : ${x.n} cargaisons d'aide, et la vertu 💚 monte !`,
    freeNow: (x) => `Livrez l'aide promise à ${x.p} avant le ${x.date} : une seule cargaison manque, et le gang reste !`,
    aid: (x) => `Répondez au prochain appel à l'aide : la vertu 💚 monte, et ${x.n} aides livrées font un haut fait !`,
    show: (x) => `Réparez votre plus beau navire et inscrivez-le au salon naval : ${x.n} Pavillons d'honneur font un haut fait !`,
    grow: (x) => `Échangez vos petits navires contre de plus gros jusqu'au niveau ${x.n}, et gardez les équipages qui apprennent !`,
    pirates: (x) => `Embarquez des gardes armés quand votre route croise des pirates : ${x.n} attaques repoussées font un haut fait !`,
    spotless: (x) => `Réparez tôt, et laissez les délais trop serrés : ${x.n} mois sans incident font un haut fait !`,
    spotlessLevel: (x) => `Réparez tôt, et laissez les délais trop serrés : ${x.n} mois sans incident comptent dès le niveau ${x.lv}.`,
    deeds: (x) => `Visez « ${x.p} », votre haut fait le plus proche : vous en avez ${x.k} sur ${x.n} !`,
    deedsOpen: (x) => `Ouvrez la médaille 🌟 et choisissez votre prochain haut fait : vous en avez ${x.k} sur ${x.n} !`,
    hold: (x) => `Prenez le service de presse au QG stratégique : il protège votre réputation, à tenir ${x.n} mois à 100.`,
    holdStart: (x) => `Tenez 100 pendant ${x.n} mois : si vous descendez, vous avez ${x.k} jours pour remonter. Quelle fierté !`,
    holdOn: (x) => `Continuez ainsi : ${x.n} mois tenus, plus que ${x.k}, et la victoire est à vous !`,
    voiceHunt: (x) => `Choisissez la « Chasse aux trafics » : elle fera fouiller ${x.r}, qui fait baisser la boussole morale !`,
    voiceInspect: (x) => `Choisissez les « Inspections dans tous les ports » : elles retiendront les navires usés de ${x.r}, proche d'une victoire !`,
    voiceCharter: (x) => `Choisissez la « Charte des cargaisons propres » : elle paie vos marchandises utiles ${x.share} de plus !`,
    voiceAny: 'Choisissez la mesure qui gêne vos concurrents plus que vous : navires usés, trafics ou cargaisons polluantes.',
    order: 'Livrez une aide d\'urgence, ou dénoncez un tricheur : la boussole morale remonte, et les pirates reculent !',
    oil: 'Portez des céréales, du café ou des fruits plutôt que du pétrole : il coûte de la vertu 💚.',
    empty: (x) => `Finissez chaque voyage là où une cargaison attend : ${x.k} voyages sur ${x.n} à vide en trois mois.`,
    rent: (x) => `Remplacez le ${x.s} par plus gros !`,
    worn: (x) => `Offrez un passage au chantier au ${x.s} : usé, il casse, et les inspecteurs le retiennent.`,
    oneWay: 'Tout va bien : ce navire rentre à vide, et son contrat a déjà payé le retour !',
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
    brokeIdle: 'Prenez un contrat court là où un navire attend déjà, et n\'achetez rien. On va s\'en sortir !',
    brokeLoaded: (x) => `Faites partir le ${x.s} plus lentement : moins de carburant à payer, et sa livraison remplit la caisse. Courage !`,
    brokeSea: (x) => `N'achetez rien avant la prochaine livraison : ce découvert coûte ${x.rate} par an. On va s'en sortir !`,
    embargo: (x) => `Plus d'affaire sous embargo, et « ${x.p} » est à vous dans ${x.n} ans. On repart !`,
    grey: (x) => `Plus d'affaire grise ni de coup bas, et « ${x.p} » est à vous dans ${x.n} ans. On repart !`,
    lead: (x) => `Elle mène vers « ${x.p} », courage !`,
    hit: 'Courage !',
    road: (x) => `Voyez ${x.who} pour « ${x.p} » : vous y êtes dans la course !`,
    far: (x) => `Ici, ${x.r} a une belle avance.`,
  },

  // LEO, ancien champion, « Compagnie légendaire ». Regarde d'abord les records : qui les tient, et l'écart. Sûr de lui ; il se
  // compare à vous en trois ou quatre mots, sans ouvrir par « Moi, ». Jamais : une histoire de sa vie, une leçon de vertu, une
  // vantardise qu'on prendrait pour une règle.
  leo: {
    timeLate: 'Livrez à l\'heure à chaque fois : un seul retard remet la série à zéro.',
    timeOk: 'Livrez à l\'heure à chaque fois : un seul retard remet la série à zéro.',
    loaded: 'Avant de signer, vérifiez qu\'une cargaison vous attend à l\'arrivée.',
    chase: 'Visez d\'abord les collections : ports, marchandises, familles. Le premier qui les complète les garde. Comme moi.',
    ports: (x) => `À paie égale, allez dans un port nouveau : les ${x.n} comptent pour deux records.`,
    goods: (x) => `À paie égale, portez une marchandise nouvelle : ${x.n} font un record.`,
    cities: (x) => `Répondez aux appels d'offres des villes, payés au prix promis : ${x.n} remportés font un record.`,
    families: (x) => `Prochain navire : une famille que vous n'avez pas. Il en faut ${x.n} pour un record.`,
    june: 'En juin, promettez ce que vous tiendrez à coup sûr : de nouvelles places de navires s\'ouvrent.',
    cash: 'Achetez comptant, pas à crédit : le fret baisse, et une dette freine la course aux records.',
    noBuy: 'N\'achetez rien tant que la caisse est vide : remplissez d\'abord vos navires. J\'ai connu pire.',
    big: 'Échangez vos petits navires contre de plus gros : les autres records vont aux grandes flottes.',
    badges: (x) => `Visez « ${x.p} », votre haut fait le plus proche : ${x.n} hauts faits comptent pour un record.`,
    haul: (x) => `Remplissez votre plus gros navire pour une longue route : ${x.sum} en un voyage font un record.`,
    gap: (x) => `Ouvrez la médaille 🏆 et visez le record le plus proche. Il en faut ${x.n}.`,
    hold: 'Surveillez le rival le plus proche de vos records, et faites-en plus que lui. Moi, jamais rattrapé.',
    holdStart: (x) => `Tenez vos ${x.n} records ${x.k} mois, et défendez le plus fragile. J'en avais ${x.m}.`,
    holdOn: (x) => `Défendez votre record le plus fragile : ${x.n} mois tenus, encore ${x.k}.`,
    near: (x) => `Creusez l'écart sur « ${x.p} » : ${x.r} n'est plus qu'à ${x.share} de votre record.`,
    reopen: (x) => `Rouvrez « ${x.p} » au QG stratégique : refaites la preuve avant ${x.r}, et ce record est à vous.`,
    reopenNow: (x) => `Refaites la preuve de « ${x.p} » avant ${x.r} : la première des deux garde le record.`,
    lostTo: (x) => `Reprenez le record « ${x.p} » : ${x.r} vous l'a pris, faites encore mieux. Je reprenais toujours.`,
    lost: (x) => `Refaites le record « ${x.p} » : il n'est plus à vous. Je reprenais toujours.`,
    empty: (x) => `Finissez chaque voyage là où une cargaison attend : ${x.k} sur ${x.n} à vide en trois mois. Jamais moi.`,
    rent: (x) => `Remplacez le ${x.s} par plus gros.`,
    worn: (x) => `Réparez le ${x.s} au prochain chantier : usé, il casse, et les inspecteurs le retiennent. Les miens brillaient.`,
    oneWay: 'Rien à corriger : ce navire rentre à vide, et son contrat a déjà payé le retour.',
    lossTrust: (x) => `${x.n} points de confiance perdus (${x.why}). Moi, jamais.`,
    lossVirtue: (x) => `${x.n} points de vertu perdus (${x.why}). Moi, jamais.`,
    brokeIdle: 'N\'achetez rien, et prenez un contrat court là où un navire attend déjà. J\'ai connu pire.',
    brokeLoaded: (x) => `Faites partir le ${x.s} plus lentement : moins de carburant, et sa livraison remplit la caisse. J'ai connu pire.`,
    brokeSea: (x) => `N'achetez rien avant la prochaine livraison : ce découvert coûte ${x.rate} par an. J'ai connu pire.`,
    streak: 'Prenez plus de marge au prochain voyage : ce retard remet votre série à zéro.',
    lead: (x) => `Elle mène vers « ${x.p} ». Pour l'instant.`,
    hit: 'J\'ai connu ça.',
    road: (x) => `Voyez ${x.who} pour « ${x.p} » : vous y êtes dans la course.`,
    far: (x) => `Ici, ${x.r} est loin devant. Inadmissible.`,
  },

  // VIKTOR, « La flotte fantôme ». Regarde d'abord le risque de se faire prendre, puis les étoiles. Froid, sec, moqueur ; aucun
  // point d'exclamation. Jamais : un bravo sincère, une morale, une affaire sans son risque ; ni la marchandise, la paie, la
  // destination ou la date d'une affaire noire (le propriétaire, 2026-12-10 : pas un disque rayé).
  viktor: {
    timeLate: 'Livrez à l\'heure. Jusqu\'à la liste noire, il vous faut la confiance 🤝 et son crédit pas cher.',
    timeOk: 'Continuez à livrer à l\'heure. Jusqu\'à la liste noire, la confiance 🤝 amène contrats et crédit. Touchant.',
    parcelsHome: (x) => `Cachez ${x.n} colis avec vos cargaisons : un voyage, payé deux fois. Lisez d'abord le risque de fouille.`,
    parcels: (x) => `Prenez ${x.n} colis dans la même ville : son gang s'en souvient. Lisez d'abord le risque de fouille.`,
    places: (x) => `Remplissez vos ${x.n} places de vieux petits cargos. La douane les fouille moins, les perdre coûte peu.`,
    june: 'Fin juin, promettez le plus facile à tenir. De nouvelles places de navires s\'ouvrent. Les naïfs.',
    cash: 'Achetez comptant, jamais à crédit. Le fret baisse, et une banque ne pardonne pas.',
    noBuy: 'N\'achetez rien, la caisse est vide. Remplissez déjà vos navires. Si vous savez faire.',
    services: (x) => `Activez vos contacts à ${x.p}, navire vide à quai. Deux services et un colis, et c'est ✮3.`,
    servicesNone: (x) => `Prenez ${x.n} colis dans la même ville sous embargo. Son gang se souviendra, et on parlera services.`,
    dark: (x) => `Prenez une affaire noire à ${x.p}, si le risque de fouille est bas. Refuser ne coûte rien.`,
    darkNone: 'Gagnez ✮3 avec un gang. Ensuite, une affaire noire, si le risque de fouille est bas.',
    list: (x) => `Sortez vos navires des ports qui vont fermer, et remboursez. À ${x.n} d'infamie, la liste noire, pour toujours.`,
    threeLast: 'Recommencez dans le pays qui manque : colis, services, ✮3. Lisez le risque à chaque fois.',
    threeTwo: 'Recommencez dans les deux pays qui manquent : colis, services, ✮3. Lisez le risque à chaque fois.',
    three: 'Recommencez dans les autres pays sous embargo : colis, services, ✮3. Lisez le risque à chaque fois.',
    four: 'Montez un gang à la fois : trois affaires, un service, un colis. Une prise : tout est à refaire.',
    family: 'Achetez les coups de la famille au QG stratégique : chacun retient la boussole morale en bas.',
    familySave: (x) => `Mettez ${x.sum} de côté pour un coup de la famille : il retient la boussole morale en bas.`,
    familyNow: (x) => `Achetez « ${x.p} » au QG stratégique, ${x.sum} : ${x.n} mois où la boussole morale remonte moins.`,
    order: (x) => `Livrez encore, petits risques seulement : la boussole morale doit rester à ${x.n} pendant ${x.k} mois.`,
    listed: 'Prenez la sûreté au QG stratégique : sur la liste noire, on vous vise sans remords.',
    rival: (x) => `Livrez plus d'affaires noires : ${x.r} tire plus fort que vous, la victoire serait pour elle.`,
    star2Home: (x) => `Activez vos contacts à ${x.p}, cales vides : chez vous, le gang vous voit déjà ✮2.`,
    star2: (x) => `Activez vos contacts à ${x.p}, navire à quai, cales vides : vous y êtes ✮2.`,
    star3: (x) => `Amenez un navire vide à ${x.p} : à ✮3, leurs affaires noires vous attendent. Lisez le risque.`,
    star4: (x) => `Faites passer vos affaires par ${x.p} : à ✮4, personne n'y fouille plus vos navires.`,
    fronts: 'Vendez aussi des marchandises honnêtes : nos sociétés-écrans signent les papiers. Vos acheteurs ne liront jamais votre nom.',
    lift: (x) => `Gardez l'Iran et le Venezuela : l'embargo y finit le ${x.date}, mais la victoire les compte toujours.`,
    big: 'Amenez cargo, porte-conteneurs ou pétrolier, cales vides, dans une ville ✮4 : gros coup. Lisez le risque d\'abord.',
    parcelBig: (x) => `Prenez un petit colis à ${x.p}, vers une douane clémente. Le plus gros, pris, vous coûterait ${x.sum}.`,
    parcelDocked: (x) => `Regardez les colis de ${x.p} pour le ${x.s}, jusqu'à ${x.sum}. Lisez le risque de fouille, puis décidez.`,
    parcelSoon: (x) => `Prévoyez un colis pour le ${x.s} à ${x.p}, jusqu'à ${x.sum}. Lisez le risque de fouille avant.`,
    officer: (x) => `Préférez les colis pour ${x.p} : ce douanier vous connaît, et fouille ${x.share} moins souvent.`,
    officerNo: (x) => `Évitez les colis pour ${x.p} jusqu'au ${x.date} : plus personne n'y prendra votre argent.`,
    sealed: 'Pas d\'affaires noires avec ce navire : son transpondeur le trahit. Gardez un vieux cargo.',
    rent: (x) => `Remplacez le ${x.s} par plus utile.`,
    worn: (x) => `Réparez le ${x.s} : usé, il casse, et les inspecteurs le retiennent. Vieux, oui. Épave, non.`,
    oneWay: 'Rien à corriger : ce navire rentre à vide, et son contrat a payé le retour. Respirez.',
    brokeIdle: 'N\'achetez rien. Contrat court, là où un navire attend déjà. Même vous, vous y arriverez.',
    brokeLoaded: (x) => `Faites partir le ${x.s} plus lentement. Moins de carburant, et sa livraison remplit la caisse. Même la vôtre.`,
    brokeSea: (x) => `N'achetez rien avant la prochaine livraison. Ce découvert coûte ${x.rate} par an. Les banquiers adorent.`,
    // Ce que le coup arrête ; le nom de la victoire seulement quand il est trop tôt pour le jouer (early).
    lead: (x) => (x.early ? `Elle mène vers « ${x.p} ». Dommage.` : x.kind === 'domination' ? 'Sa prochaine offre y perdra. Dommage.' : 'Son compte à rebours attendra. Dommage.'),
    hit: 'Vous comptez, enfin.',
    road: (x) => `Voyez ${x.who} pour « ${x.p} » : vous y êtes dans la course.`,
    far: (x) => `Ici, ${x.r} est loin devant. Évidemment.`,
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
    'simple coque': 'Renforcez au chantier la coque de votre vieux pétrolier.',
    'pannes sèches': 'Faites le plein indiqué dans Appareiller.',
    'contrats abandonnés': 'Ne signez que ce que votre navire peut livrer.',
    'naufrages': 'Réparez les vieux navires, lisez les risques de la route.',
    'navires détournés': 'Contournez les eaux sombres au drapeau noir.',
    'saisies de la banque': 'Gardez toujours de la trésorerie en réserve.',
    'marchandise louche': 'Laissez les lots douteux des ports louches.',
    'retour vers votre cible': 'Livrez à l\'heure à chaque voyage.',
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
    contact: (x) => `Faites ${x.k} missions pour le gang qui vous a lâché, et son étoile revient.`,
    contactHold: (x) => `Vite, ${x.k} missions pour le gang qui vous a lâché : votre compte à rebours attend.`,
    sale: (x) => `Payez ${x.sum} à l'équipage du ${x.ship} cette semaine, ou laissez-le partir à moitié prix.`,
    salePoor: (x) => `Trouvez ${x.sum} cette semaine pour garder le ${x.ship} : empruntez, ou vendez un autre navire.`,
    reopen: (x) => `Refaites la preuve de « ${x.p} » avant ${x.r} : la première garde ce record.`,
    business: (x) => `Gardez votre dette sous votre limite : on frappe vos affaires, environ ${x.sum} de pertes.`,
  },
  // Loin derrière : quoi faire sur la part de la victoire où le meneur a le plus d'avance (libellés de victoryProgress).
  lag: {
    riche: { '': 'Prenez de plus gros navires, et gagnez un honneur de plus.' },
    domination: { 'Concurrents éliminés': (x) => `Grossissez jusqu'à peser ${x.need} fois votre plus petit concurrent.` },
    reputation: {
      'Réputation': 'Remontez la plus basse de vos deux notes : c\'est elle, votre réputation.',
      'Hauts faits': 'Ouvrez la médaille 🌟, et visez le haut fait le plus proche.',
      'Niveau': 'Échangez vos petits navires contre de plus gros : le niveau suit.',
    },
    legend: { 'Records détenus': 'Ouvrez la médaille 🏆, et visez le record le plus proche.' },
    shadow: {
      'Sur la liste noire': (x) => `Enchaînez les affaires noires : à ${x.n} d'infamie, c'est la liste noire.`,
      'De la famille (✮4)': 'Montez un gang à la fois : trois affaires, un service, un colis.',
      'Boussole morale': 'Enchaînez les affaires noires : la boussole morale remonte seule chaque mois.',
      'Traction sur 12 mois': (x) => `Enchaînez les affaires noires : qui tire le plus en ${x.k} mois gagne.`,
    },
  },
  lagStep: (x) => `Suivez votre étape en cours : « ${x.p} ».`,
  // Le navire le moins rentable : le chiffre, après « Remplacez le … ».
  rentLoss: (x) => `Il a perdu ${x.sum} depuis son achat.`,
  rentShare: (x) => `Il rapporte ${x.have} de son prix par an, les autres ${x.need}.`,
};
