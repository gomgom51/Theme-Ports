// Ce que disent les dirigeants de l'ordinateur aux joueurs (choix du propriétaire, 2026-12-18 : leurs portraits servent
// « quand ils agissent contre vous, quand ils parent vos coups, ou quand ils les subissent ; certaines réponses doivent
// parler de ce que vous avez fait ; et ils se vantent quand ils approchent de la victoire : ils le disent à tout le
// monde »). Une parole par dirigeant et par moment (trois pour les moments ajoutés le 2026-12-29, en listes), dans sa voix (data/leaders.js) ; sim/leadersay.js décide quand.
// x : { days, record, ship, goal, what, port, home } selon le moment (jours laissés par une créance, nom d'un record, d'un navire,
// d'une victoire, de l'affaire prise et de son port, de son port d'attache). Ce dont ils se souviennent : data/leadermemory.js.
// Les moments :
// - contre vous : counter (il se met à vous contrer : vous menez), bid (offre de rachat sur vous), claim (il dépose une
//   créance sur votre compagnie), record (il vous prend un record), exposed (son coup sous la table contre vous a fait
//   scandale, QG stratégique) ;
// - il subit : hit (votre coup du QG stratégique le vise), lostRecord (vous lui prenez un record), claimOn (votre
//   créance sur lui), seized (votre tuyau a fait saisir sa cargaison, il ne sait pas qui), bidOn (votre offre de rachat sur lui) ;
// - il se vante : brag1, brag2 (les alertes officielles à 75 et 90 %, sim/victory.js : sa voix, pour tout le monde) ;
// - depuis le 2026-12-29 : passed (il vous dépasse au classement), overtaken (vous le dépassez), took (il prend l'affaire que vous
//   regardiez), tookShip (le navire), official (un coup du QG stratégique signé contre vous), trident (il gagne le Trident),
//   lostTrident (vous le gagnez), bought (sa phrase dans le film de son achat).
export const LEADER_LINES = {
  // Prince Zafir « l'Acheteur » : très aimable, « mon très cher ami », tout s'achète.
  zafir: {
    counter: (x) => `Mon très cher ami, vous voilà tout près de « ${x.goal} ». Permettez que je m'en mêle : tout s'achète, même une avance.`,
    bid: () => 'Mon très cher ami, ne le prenez pas mal : votre compagnie me plaît. J\'ai fait une offre à vos actionnaires.',
    claim: (x) => `Mon très cher ami, votre dette dépasse vos moyens. J'ai déposé une créance : vous avez ${x.days} jours. Tout s'achète, même une dette.`,
    record: (x) => `Le record « ${x.record} » ? Je me le suis offert, mon très cher ami. Comme le reste.`,
    exposed: () => 'Ah. Vous savez donc. Mon très cher ami, ce n\'étaient que des affaires.',
    hit: () => 'Quelqu\'un s\'en prend à mes navires. Je trouverai qui, et je lui ferai une offre qu\'il regrettera.',
    claimOn: () => 'Une créance sur moi ? Mon très cher ami, je rembourse toujours. Avec les intérêts.',
    lostRecord: (x) => `Mon record « ${x.record} » ! Mon très cher ami, dites-moi votre prix pour me le rendre.`,
    seized: (x) => `La douane a fouillé le ${x.ship}. Mon très cher ami, quelqu'un a parlé. Tout s'achète, même un nom.`,
    bidOn: () => 'Une offre sur ma compagnie ? Mon très cher ami, je suis flatté. Mais je suis celui qui achète.',
    brag1: (x) => `Mes très chers amis, « ${x.goal} » est presque à moi. Il est encore temps de me vendre ce qui vous reste.`,
    brag2: (x) => `Mes très chers amis, encore un peu et « ${x.goal} » est à moi. Je vous ferai une offre pour la suite.`,
    passed: [
      () => 'Mon très cher ami, je viens de passer devant vous. Ne vous pressez pas : d\'ici, la vue est excellente.',
      () => 'Me voilà devant vous, mon très cher ami. Si cela vous peine, je peux aussi acheter le classement.',
      () => 'Devant vous, déjà ? Mon très cher ami, il fallait me vendre quand vous étiez cher.',
    ],
    overtaken: [
      () => 'Vous êtes devant moi ? Mon très cher ami, cette place, vous la faites à combien ?',
      () => 'Vous voilà devant moi, mon très cher ami. C\'est charmant. Tout se rachète, même une place.',
      () => 'On me dit que vous m\'avez dépassé. J\'ai fait répéter. Deux fois.',
    ],
    took: [
      (x) => `${x.what} ? Je vous ai vu regarder. Moi, j'ai regardé avec mon portefeuille.`,
      (x) => `${x.what} est à moi, mon très cher ami. Vous hésitiez, et j'ai horreur d'attendre.`,
      (x) => `Vous avez l'œil, mon très cher ami : cette cargaison de ${x.port} était la bonne. Merci de me l'avoir laissée.`,
    ],
    tookShip: [
      (x) => `Le ${x.ship} vous plaisait ? À moi aussi, mon très cher ami. La différence, c'est que j'ai signé.`,
      (x) => `Vous avez regardé le ${x.ship} comme on regarde une vitrine. Moi, je suis entré dans le magasin.`,
      (x) => `J'ai acheté le ${x.ship} que vous regardiez. Venez le voir à quai : il vous connaît déjà.`,
    ],
    official: [
      () => 'Vous allez trop bien, mon très cher ami. Je vous rends la chose un peu plus chère.',
      () => 'Ce coup-là porte mon nom, mon très cher ami. Chez moi, même les ennuis arrivent avec une carte de visite.',
      () => 'J\'ai payé cher pour vous gêner. Prenez-le comme un compliment.',
    ],
    trident: [
      () => 'Un trident, et je n\'ai même pas eu à l\'acheter. C\'est presque décevant.',
      () => 'J\'ai gagné, mon très cher ami. Sans payer. Je ne m\'en remets pas.',
      (x) => `Le trident ira dans le hall, à ${x.home}. Il faudra agrandir le hall.`,
    ],
    lostTrident: [
      () => 'Vous avez gagné, mon très cher ami. Un prix pour ce trident ? N\'importe lequel.',
      () => 'Bravo pour le trident. J\'avais déjà commandé la vitrine.',
      () => 'Vous avez gagné sans rien acheter ? Mon très cher ami, vous me donnez le vertige.',
    ],
    bought: [
      () => 'Je l\'ai vu au petit déjeuner. Au déjeuner, il était à moi.',
      () => 'Je n\'avais besoin de rien. C\'est là qu\'on achète le mieux.',
      () => 'On m\'a proposé d\'y réfléchir. J\'ai demandé un stylo.',
    ],
  },
  // Amani Kamau « la Gardienne » : calme, chaleureuse, ancienne gardienne de parc ; elle protège la mer.
  akinyi: {
    counter: (x) => `Vous approchez de « ${x.goal} ». J'ai passé vingt ans à guetter : je serai sur votre route.`,
    bid: () => 'Une compagnie se protège comme un troupeau. J\'ai fait une offre à vos actionnaires : je prendrai soin de vos navires.',
    claim: (x) => `Vous avez trop emprunté. J'ai déposé une créance : remboursez d'ici ${x.days} jours, et elle tombe. Sinon, je prendrai soin de vos navires.`,
    record: (x) => `Le record « ${x.record} » est à moi, maintenant. Ce n'est pas contre vous : c'est pour la mer.`,
    exposed: () => 'Oui, c\'était moi. Je préfère qu\'on le sache : je n\'aime pas me cacher.',
    hit: () => 'On frappe mes navires dans l\'ombre. J\'ai traqué des braconniers pendant vingt ans : je sais attendre.',
    claimOn: () => 'Une créance sur ma compagnie. Bien. Je vais rembourser, et je me souviendrai de qui a frappé.',
    lostRecord: (x) => `Vous m'avez pris « ${x.record} ». Je ne me fâche pas : je reprends la piste.`,
    seized: (x) => `La douane a fouillé le ${x.ship}. Je l'ai sans doute mérité. Mais je saurai qui l'a prévenue.`,
    bidOn: () => 'Une offre sur ma compagnie ? Mes actionnaires ont promis de protéger la mer avec moi. Ils ne vendront pas si vite.',
    brag1: (x) => `La mer m'écoute, enfin : « ${x.goal} » est tout proche. Rejoignez-moi, ou écartez-vous.`,
    brag2: (x) => `Encore un peu de patience, et « ${x.goal} » est à moi. La mer sera entre de bonnes mains.`,
    passed: [
      () => 'Je suis devant vous, maintenant. Sans rancune. Il faut bien quelqu\'un pour marcher en tête du troupeau.',
      () => 'J\'ai suivi vos traces, et j\'ai appris. À vous de suivre les miennes.',
      () => 'Je suis passée devant vous sans bruit. Une bonne gardienne ne fait pas craquer les branches.',
    ],
    overtaken: [
      () => 'Vous m\'avez dépassée sans un bruit. Belle approche. Je suis juste derrière vous.',
      () => 'Vous êtes devant, et c\'est mérité. Mais la savane est longue, et je marche longtemps.',
      () => 'Passez devant. De derrière, je vois très bien où vous mettez les pieds.',
    ],
    took: [
      (x) => `${x.what} ne pouvait pas vous attendre. La prochaine fois, soyez là avant l'aube.`,
      (x) => `Vous tourniez autour de cette cargaison, à ${x.port}. À force de tourner, on laisse des traces.`,
      (x) => `J'ai pris cette cargaison à ${x.port} avant vous. Au point d'eau, c'est le premier arrivé qui boit.`,
    ],
    tookShip: [
      (x) => `Vous avez laissé le ${x.ship} tout seul à quai. Je l'ai pris avec moi : il aura de la compagnie.`,
      (x) => `Le ${x.ship} attendait votre décision. Moi, j'étais là avant l'aube.`,
      (x) => `Je prendrai soin du ${x.ship}. Vous aviez l'œil : c'est un bon navire.`,
    ],
    official: [
      () => 'Je le fais à visage découvert, avec mon nom dessus. Vous allez trop vite.',
      () => 'C\'est signé de ma main. Je préviens toujours avant d\'avancer.',
      () => 'Je ne tends pas de pièges. Je me mets sur votre chemin, et je vous regarde en face.',
    ],
    trident: [
      (x) => `Le trident part pour ${x.home}. Mes anciens gardiens vont chanter toute la nuit.`,
      () => 'J\'ai gagné cet été. La mer a été patiente avec moi, et moi avec elle.',
      () => 'Un trident. Pour une fois, je rapporte un trophée, et aucune bête n\'en a souffert.',
    ],
    lostTrident: [
      () => 'Bien joué. Vous l\'avez gagné en mer, pas derrière un bureau. Je respecte ça.',
      () => 'Le trident est à vous. Prenez-en soin, et la mer s\'en souviendra.',
      () => 'J\'ai suivi la piste jusqu\'au bout, et vous étiez déjà là. Bravo.',
    ],
    bought: [
      () => 'Un navire de plus, et je connais déjà le prénom de son capitaine.',
      () => 'Un de plus dans le troupeau. Je les compte tous, chaque soir.',
      () => 'Avant de signer, j\'ai posé la main sur la coque. On sent ces choses-là.',
    ],
  },
  // Doña Lucía Ferrer « la Madrina » : sûre d'elle, agressive ; « Je n'oublie jamais un ami. Ni une dette. »
  lucia: {
    counter: (x) => `« ${x.goal} », déjà ? Vous allez trop vite, querido. Je vais vous ralentir.`,
    bid: () => 'J\'ai fait une offre à vos actionnaires. Eux, au moins, sont raisonnables. Vous devriez les écouter.',
    claim: (x) => `Une dette, querido. Je n'oublie jamais une dette. J'ai déposé une créance : vous avez ${x.days} jours.`,
    record: (x) => `« ${x.record} » ? Il est à moi. Les records aussi ont leur prix, et je paie toujours.`,
    exposed: () => 'Bon. Maintenant, vous savez. Ça ne change rien : je n\'oublie jamais une dette.',
    hit: () => 'Quelqu\'un touche à mes navires. Je n\'oublie jamais une dette, et celle-ci se paiera.',
    claimOn: () => 'Une créance sur moi, querido ? Vous jouez avec ma dette. Personne ne joue avec ma dette.',
    lostRecord: (x) => `« ${x.record} »… Vous me l'avez pris. Gardez-le au chaud : je viens le chercher.`,
    seized: (x) => `La douane sur le ${x.ship}, par hasard ? Il n'y a pas de hasard. Je trouverai qui a parlé.`,
    bidOn: () => 'Une offre sur ma compagnie ? Mes actionnaires me sont fidèles, querido. Ceux qui ne l\'étaient pas ne sont plus actionnaires.',
    brag1: (x) => `Écoutez bien, tous : « ${x.goal} » est à portée de main. Mes amis seront récompensés. Les autres, on verra.`,
    brag2: (x) => `Encore un pas, et « ${x.goal} » est à moi. Choisissez vite votre camp.`,
    passed: [
      () => 'Regardez là-haut, querido. C\'est mon drapeau, devant le vôtre. Habituez-vous à la couleur.',
      () => 'Vous sentez ce courant d\'air, querido ? C\'est moi qui passe.',
      () => 'Je suis devant vous, querido. Souriez : de là où vous êtes, vous me voyez très bien.',
    ],
    overtaken: [
      () => 'Vous m\'avez doublée, querido. Je souris. C\'est quand je souris qu\'il faut s\'inquiéter.',
      () => 'Devant moi ? Vous avez du cran, querido. J\'aime ça. J\'aime aussi vous voir de dos.',
      () => 'Ma place était encore chaude, j\'espère. N\'y prenez pas goût, querido.',
    ],
    took: [
      (x) => `${x.what} ? À moi, maintenant. Vous avez regardé trop longtemps, querido. Une minute m'a suffi.`,
      (x) => `Vous vouliez cette cargaison de ${x.port}, querido ? Il fallait le dire. Je l'aurais prise quand même.`,
      (x) => `J'ai pris votre affaire à ${x.port}. C'est une leçon. La première est gratuite.`,
    ],
    tookShip: [
      (x) => `Le ${x.ship} ? À moi, maintenant. Vous l'avez trop regardé, querido. Une minute m'a suffi.`,
      (x) => `Le ${x.ship} entre dans la famille, querido. Vous pourrez lui rendre visite.`,
      (x) => `J'ai vu que le ${x.ship} vous plaisait. C'est ce qui m'a décidée.`,
    ],
    official: [
      () => 'Oui, c\'est moi, et j\'ai signé. Je veux que vous sachiez qui remercier.',
      () => 'Pas de mystère aujourd\'hui, querido. C\'est moi, c\'est signé, et c\'est affectueux.',
      () => 'J\'aurais pu me cacher. J\'ai préféré que vous pensiez à moi, querido.',
    ],
    trident: [
      () => 'Le trident fait très bien dans mon bureau, querido. Venez le voir. Sans toucher.',
      () => 'Trois pointes, querido. Une pour chaque excuse que vous allez me donner.',
      () => 'J\'ai gagné, et tout le monde a applaudi. Surtout ceux qui tiennent à leurs navires.',
    ],
    lostTrident: [
      () => 'Profitez de votre trident, querido. L\'été revient tous les ans. Moi aussi.',
      () => 'On m\'a dit que vous aviez gagné. J\'ai posé mon verre très doucement.',
      () => 'Félicitations, querido. Dormez bien. Moi, je prépare déjà l\'été prochain.',
    ],
    bought: [
      () => 'La famille s\'agrandit, querido.',
      () => 'Il est beau, non ? Regardez-le bien. De loin.',
      () => 'Le vendeur hésitait. Puis il a su qui achetait.',
    ],
  },
  // Hector Lebrun « le Collectionneur » : vingt ans, introverti, phrases courtes, il note tout ; « Une de chaque. Et jamais
  // en retard. »
  hector: {
    counter: (x) => `… « ${x.goal} ». Vous y êtes presque. J'ai noté. Je m'en occupe.`,
    bid: () => 'J\'ai fait une offre à vos actionnaires. Votre flotte compléterait la mienne. Rien de personnel.',
    claim: () => 'Votre dette dépasse votre limite. J\'ai déposé une créance. … Je compte les jours.',
    record: (x) => `« ${x.record} ». Je l'ai. Il manquait à ma collection.`,
    exposed: () => '… On vous l\'a dit, donc. Oui, c\'était moi. C\'était calculé.',
    hit: () => 'On s\'en prend à mes navires. Je note tout. Les dates, les ports. Tout.',
    claimOn: () => 'Une créance. … Je vends une pièce de la collection, et je rembourse.',
    lostRecord: (x) => `« ${x.record} ». C'était le plus beau de ma collection. Je le reprendrai.`,
    seized: (x) => `La douane a ouvert le ${x.ship}. Quelqu'un a parlé. J'ai tout noté : je trouverai qui.`,
    bidOn: () => 'Une offre sur ma compagnie ? Non. Une collection ne se vend pas.',
    brag1: (x) => `… Il ne me manque plus grand-chose pour « ${x.goal} ». Je préférais vous le dire.`,
    brag2: (x) => `« ${x.goal} ». Presque complet. Une de chaque. Et jamais en retard.`,
    passed: [
      () => '… Je suis devant vous depuis une semaine. J\'ai attendu, pour être sûr.',
      () => 'Votre compagnie est passée derrière la mienne. J\'ai corrigé l\'étiquette.',
      () => '… Je suis devant. J\'ai refait le calcul trois fois.',
    ],
    overtaken: [
      () => '… Vous êtes devant. J\'ai corrigé mon carnet. Au crayon.',
      () => 'Vous m\'avez dépassé. C\'est noté. La date, l\'heure, et l\'écart.',
      () => '… Derrière vous. Ce n\'est pas une place que je collectionne.',
    ],
    took: [
      (x) => `${x.what}. Vous avez hésité. Moi, non.`,
      (x) => `… Cette cargaison de ${x.port} était dans mon carnet. Dans le vôtre aussi, je crois.`,
      (x) => `J'ai pris l'affaire de ${x.port}. Elle était seule. Je l'ai rangée avec les autres.`,
    ],
    tookShip: [
      (x) => `Le ${x.ship}. Vous avez hésité. Moi, non.`,
      (x) => `… Le ${x.ship} manquait à ma collection. À la vôtre aussi, je crois. C'est dommage.`,
      (x) => `J'ai le ${x.ship}. Vous pouvez garder la photo de l'annonce.`,
    ],
    official: [
      () => '… Vous allez recevoir une lettre. Elle est de moi. J\'ai signé chaque page.',
      () => 'C\'est officiel. Il y a un tampon. J\'aime bien les tampons.',
      () => 'Ce coup est daté, signé, rangé. … Il reste de la place à côté pour le vôtre.',
    ],
    trident: [
      () => 'Un trident. … L\'été en valait la peine.',
      () => '… J\'ai gagné. Je l\'ai posé sur l\'étagère du milieu. Elle attendait.',
      () => 'Le trident a trois pointes. Je les ai mesurées. Elles sont égales.',
    ],
    lostTrident: [
      () => 'Vous avez le trident. Il y a une place vide sur mon étagère. Je l\'ai mesurée.',
      () => '… Bravo. Je l\'ai regardé de près, à la cérémonie. Il est très beau. C\'est dommage.',
      () => 'Vous avez gagné. J\'ai relu mes notes de l\'été. Page douze, j\'ai fait une erreur.',
    ],
    bought: [
      () => '… J\'ai compté les rivets avant de signer.',
      () => 'Il me manquait, celui-là. … Il m\'en manque encore d\'autres.',
      () => 'Je l\'ai classé par tonnage, puis par couleur. Par tonnage, c\'était mieux.',
    ],
  },
};
