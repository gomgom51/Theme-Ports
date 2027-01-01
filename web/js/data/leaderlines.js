// Ce que disent les dirigeants de l'ordinateur aux joueurs (choix du propriétaire, 2026-12-18 : leurs portraits servent
// « quand ils agissent contre vous, quand ils parent vos coups, ou quand ils les subissent ; certaines réponses doivent
// parler de ce que vous avez fait ; et ils se vantent quand ils approchent de la victoire : ils le disent à tout le
// monde »). Une parole par dirigeant et par moment (trois pour les moments ajoutés le 2026-12-29, en listes), dans sa voix (data/leaders.js) ; sim/leadersay.js décide quand.
// x : { days, record, ship, goal, what, port } selon le moment (jours laissés par une créance, nom d'un record, d'un navire,
// d'une victoire, de l'affaire prise et de son port). Ce dont ils se souviennent : data/leadermemory.js.
// Les moments :
// - contre vous : counter (il se met à vous contrer : vous menez), bid (offre de rachat sur vous), claim (il dépose une
//   créance sur votre compagnie), record (il vous prend un record), exposed (son coup sous la table contre vous a fait
//   scandale, QG stratégique) ;
// - il subit : hit (votre coup du QG stratégique le vise), lostRecord (vous lui prenez un record), claimOn (votre
//   créance sur lui), seized (votre tuyau a fait saisir sa cargaison, il ne sait pas qui), bidOn (votre offre de rachat sur lui) ;
// - il se vante : brag1, brag2 (les alertes officielles à 75 et 90 %, sim/victory.js : sa voix, pour tout le monde) ;
// - depuis le 2026-12-29 : passed (il vous dépasse au classement), overtaken (vous le dépassez), took (il prend l'affaire que vous
//   regardiez), tookShip (le navire), official (un coup du QG stratégique signé contre vous), moveOn (le vôtre, signé
//   contre lui : sa réponse, dite dans l'ordre), lostTrident (vous
//   gagnez le Trident ; quand c'est lui, sa phrase du soir : data/leadertrident.js), bought (sa phrase dans le film de son achat).
// Un mot doux n'est pas une voix (choix du propriétaire, 2026-12-30) : « mon très cher ami » trois fois ici, « querido » deux, le silence
// « … » d'Hector quatre ; jamais comme signature. Des phrases entières, et une devise ne se répète pas. x.her : le joueur a choisi la
// capitaine rousse (sim/leadersay.js) ; un mot doux a donc ses deux formes, chacune avec son anglais dans i18n/en.js.
export const LEADER_LINES = {
  // Prince Zafir « l'Acheteur » : très aimable, l'hôte parfait ; il regarde à qui est la chose, et ce qu'elle coûte.
  zafir: {
    counter: (x) => `Vous voilà tout près de « ${x.goal} ». Permettez que je m'en mêle : même une avance peut s'acheter.`,
    bid: (x) => (x.her ? 'Ma très chère amie, ne le prenez pas mal : votre compagnie me plaît. J\'ai fait une offre à vos actionnaires.'
      : 'Mon très cher ami, ne le prenez pas mal : votre compagnie me plaît. J\'ai fait une offre à vos actionnaires.'),
    claim: (x) => `Votre dette dépasse vos moyens, et elle m'a plu. J'ai déposé une créance : vous avez ${x.days} jours.`,
    record: (x) => `Le record « ${x.record} » ? Je me le suis offert, comme le reste.`,
    exposed: () => 'Vous savez donc que c\'était moi. Ce n\'étaient que des affaires, et je vous estime toujours autant.',
    hit: () => 'Quelqu\'un s\'en prend à mes navires. Je trouverai qui, et je lui ferai une offre qu\'il regrettera.',
    claimOn: () => 'Une créance sur moi ? Je rembourse toujours, et avec les intérêts.',
    lostRecord: (x) => `Mon record « ${x.record} » ! Dites-moi votre prix pour me le rendre.`,
    seized: (x) => `La douane a fouillé le ${x.ship}, parce que quelqu'un a parlé. Je paierai ce qu'il faut pour connaître son nom.`,
    bidOn: (x) => (x.her ? 'Une offre sur ma compagnie ? Ma très chère amie, je suis flatté. Mais je suis celui qui achète.'
      : 'Une offre sur ma compagnie ? Mon très cher ami, je suis flatté. Mais je suis celui qui achète.'),
    brag1: (x) => `Mes très chers amis, « ${x.goal} » est presque à moi. Il est encore temps de me vendre ce qui vous reste.`,
    brag2: (x) => `Encore un peu, et « ${x.goal} » est à moi. Je vous ferai à tous une offre pour la suite.`,
    passed: [
      () => 'Je viens de passer devant vous. Ne vous pressez pas : d\'ici, la vue est excellente.',
      () => 'Me voilà devant vous. Si cela vous peine, je peux aussi acheter le classement.',
      () => 'Je suis déjà devant vous ? Il fallait me vendre votre compagnie quand elle valait cher.',
    ],
    overtaken: [
      () => 'Vous êtes devant moi ? J\'ignorais que cette place était à vendre.',
      () => 'Vous voilà devant moi, et c\'est charmant. Tout se rachète, même une place.',
      () => 'On me dit que vous m\'avez dépassé. Je l\'ai fait répéter deux fois.',
    ],
    took: [
      (x) => `${x.what} ? Je vous voyais regarder. Moi, j'ai regardé avec mon portefeuille.`,
      (x) => `${x.what} est à moi. Vous hésitiez, et j'ai horreur d'attendre.`,
      (x) => `Vous avez l'œil : cette cargaison de ${x.port} était la bonne. Merci de me l'avoir laissée.`,
    ],
    tookShip: [
      (x) => `Le ${x.ship} vous plaisait ? À moi aussi. La différence, c'est que j'ai signé.`,
      (x) => `Vous avez regardé le ${x.ship} comme on regarde une vitrine. Moi, je suis entré dans le magasin.`,
      (x) => `J'ai acheté le ${x.ship} que vous regardiez. Venez le voir à quai : il vous connaît déjà.`,
    ],
    official: [
      () => 'Vous allez trop bien. Je vous rends la chose un peu plus chère.',
      () => 'Ce coup-là porte mon nom. Chez moi, même les ennuis arrivent avec une carte de visite.',
      () => 'J\'ai payé cher pour vous gêner. Prenez-le comme un compliment.',
    ],
    moveOn: [
      () => 'Vous m\'attaquez, et vous signez : quelle politesse. La prochaine fois, entrez. On servira le thé, et vous me direz votre prix.',
      () => 'Ce que vous m\'abîmez aujourd\'hui, je le rachète demain. Surtout, ne vous excusez pas.',
      () => 'Vous vous donnez beaucoup de mal pour moi. Je suis touché. J\'ai aussi appelé mes avocats.',
    ],
    lostTrident: [
      () => 'Vous avez gagné. Donnez-moi un prix pour ce trident, n\'importe lequel.',
      () => 'Bravo pour le trident. J\'avais déjà commandé la vitrine.',
      () => 'Vous avez gagné, et ce trident n\'est pas à vendre ? Vous me donnez le vertige.',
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
    moveOn: [
      () => 'Vous avez signé. Merci. Les braconniers ne signaient jamais. Je sais maintenant de quel côté regarder.',
      () => 'Vous m\'avez regardée en face avant de frapper. C\'est déjà ça.',
      () => 'Un buffle blessé ne court pas : il attend dans l\'herbe haute. Je vous le dis parce que vous avez signé.',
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
    counter: (x) => `Vous êtes déjà si près de « ${x.goal} » ? Vous allez trop vite, alors je vais vous ralentir.`,
    bid: () => 'J\'ai fait une offre à vos actionnaires. Eux, au moins, sont raisonnables. Vous devriez les écouter.',
    claim: (x) => `Je n'oublie jamais une dette, surtout la vôtre. J'ai déposé une créance : vous avez ${x.days} jours.`,
    record: (x) => `« ${x.record} » ? Il est à moi. Les records aussi ont leur prix, et je paie toujours.`,
    exposed: () => 'Maintenant, vous savez que c\'était moi. La prochaine fois, je vous préviendrai peut-être.',
    hit: () => 'Quelqu\'un touche à mes navires. J\'espère qu\'il en profite bien.',
    claimOn: () => 'Une créance sur moi ? Vous jouez avec ma dette, et personne ne joue avec ma dette.',
    lostRecord: (x) => `« ${x.record} »… Vous me l'avez pris. Gardez-le au chaud : je viens le chercher.`,
    seized: (x) => `La douane sur le ${x.ship}, par hasard ? Il n'y a pas de hasard. Je trouverai qui a parlé.`,
    bidOn: () => 'Une offre sur ma compagnie ? Mes actionnaires me sont fidèles. Ceux qui ne l\'étaient pas ne sont plus actionnaires.',
    brag1: (x) => `Écoutez bien, tous : « ${x.goal} » est à portée de main. Mes amis seront récompensés. Les autres, on verra.`,
    brag2: (x) => `Encore un pas, et « ${x.goal} » est à moi. Choisissez vite votre camp.`,
    passed: [
      () => 'Regardez là-haut : c\'est mon drapeau, devant le vôtre. Habituez-vous à la couleur.',
      () => 'Vous sentez ce courant d\'air ? C\'est moi qui passe.',
      () => 'Je suis devant vous. Souriez : de là où vous êtes, vous me voyez très bien.',
    ],
    overtaken: [
      (x) => (x.her ? 'Vous m\'avez doublée, querida. Je souris. C\'est quand je souris qu\'il faut s\'inquiéter.'
        : 'Vous m\'avez doublée, querido. Je souris. C\'est quand je souris qu\'il faut s\'inquiéter.'),
      () => 'Il faut du cran pour passer devant moi, et j\'aime ça. J\'aime aussi vous voir de dos.',
      () => 'J\'espère que ma place était encore chaude. N\'y prenez pas goût.',
    ],
    took: [
      (x) => `${x.what} vous a fait réfléchir trop longtemps. Une minute m'a suffi.`,
      (x) => `Vous vouliez cette cargaison de ${x.port} ? Il fallait le dire. Je l'aurais prise quand même.`,
      (x) => `J'ai pris votre affaire à ${x.port}. C'est une leçon. La première est gratuite.`,
    ],
    tookShip: [
      (x) => `Vous regardiez le ${x.ship} depuis si longtemps qu'il croyait être à vous. Je lui ai expliqué.`,
      (x) => `Le ${x.ship} entre dans la famille. Vous pourrez lui rendre visite.`,
      (x) => `J'ai vu que le ${x.ship} vous plaisait. C'est ce qui m'a décidée.`,
    ],
    official: [
      () => 'Oui, c\'est moi, et j\'ai signé. Je veux que vous sachiez qui remercier.',
      () => 'Il n\'y a pas de mystère aujourd\'hui : c\'est moi, c\'est signé, et c\'est affectueux.',
      () => 'J\'aurais pu me cacher. J\'ai préféré que vous pensiez à moi.',
    ],
    moveOn: [
      () => 'C\'est donc votre signature. Ravissante. Je la garde. J\'ai… mes raisons.',
      () => 'Encore vous, et encore au grand jour. On va finir par croire que vous m\'aimez bien.',
      () => 'J\'ai montré votre lettre à mes capitaines. Ils sont devenus très silencieux. Moi aussi.',
    ],
    lostTrident: [
      () => 'Profitez de votre trident. L\'été revient tous les ans, et moi aussi.',
      () => 'On m\'a dit que vous aviez gagné. J\'ai posé mon verre très doucement.',
      (x) => (x.her ? 'Félicitations, querida. Dormez bien. Moi, je prépare déjà l\'été prochain.'
        : 'Félicitations, querido. Dormez bien. Moi, je prépare déjà l\'été prochain.'),
    ],
    bought: [
      () => 'La famille s\'agrandit.',
      () => 'Il est beau, non ? Regardez-le bien. De loin.',
      () => 'Le vendeur hésitait. Puis il a su qui achetait.',
    ],
  },
  // Hector Lebrun « le Collectionneur » : vingt ans, introverti, phrases courtes, il note tout ; « Une de chaque. Et jamais
  // en retard. »
  hector: {
    counter: (x) => `« ${x.goal} » est presque à vous. Je l'ai noté, et je m'en occupe.`,
    bid: () => 'J\'ai fait une offre à vos actionnaires. Votre flotte compléterait la mienne. Rien de personnel.',
    claim: (x) => `Votre dette dépasse votre limite, alors j'ai déposé une créance. Vous avez ${x.days} jours, et je les compte.`,
    record: (x) => `« ${x.record} » manquait à ma collection. Maintenant, je l'ai.`,
    exposed: () => '… On vous l\'a dit, donc. Oui, c\'était moi. C\'était calculé.',
    hit: () => 'On s\'en prend à mes navires. Je note tout, les dates et les ports.',
    claimOn: () => 'Une créance sur moi ? Je vais vendre une pièce de la collection, et je rembourserai.',
    lostRecord: (x) => `« ${x.record} » était le plus beau de ma collection. Je le reprendrai.`,
    seized: (x) => `La douane a ouvert le ${x.ship}. Quelqu'un a parlé. J'ai tout noté : je trouverai qui.`,
    bidOn: () => 'Une offre sur ma compagnie ? Non. Une collection ne se vend pas.',
    brag1: (x) => `Il ne me manque plus grand-chose pour « ${x.goal} ». J'ai préféré vous le dire.`,
    brag2: (x) => `J'ai presque fini « ${x.goal} ». Une de chaque, et jamais en retard.`,
    passed: [
      () => 'Je suis devant vous depuis une semaine. J\'ai attendu, pour être sûr.',
      () => 'Votre compagnie est passée derrière la mienne. J\'ai corrigé l\'étiquette.',
      () => 'Je suis devant vous. J\'ai refait le calcul trois fois.',
    ],
    overtaken: [
      () => 'Vous êtes devant moi. J\'ai corrigé mon carnet, au crayon.',
      () => 'Vous m\'avez dépassé. J\'ai noté la date, l\'heure et l\'écart.',
      () => 'Je suis derrière vous. Ce n\'est pas une place que je collectionne.',
    ],
    took: [
      (x) => `${x.what} avait sa case dans mon carnet. Elle est cochée.`,
      (x) => `… Cette cargaison de ${x.port} était dans mon carnet. Dans le vôtre aussi, je crois.`,
      (x) => `J'ai pris l'affaire de ${x.port}. Elle était seule, alors je l'ai rangée avec les autres.`,
    ],
    tookShip: [
      (x) => `Le ${x.ship} était encore à vendre, alors je l'ai pris. J'avais attendu que vous ayez fini de le regarder.`,
      (x) => `Le ${x.ship} manquait à ma collection. À la vôtre aussi, je crois, et c'est dommage.`,
      (x) => `J'ai le ${x.ship}. Vous pouvez garder la photo de l'annonce.`,
    ],
    official: [
      () => 'Vous allez recevoir une lettre de moi. J\'ai signé chaque page.',
      () => 'C\'est officiel. Il y a un tampon. J\'aime bien les tampons.',
      () => 'Ce coup est daté, signé, rangé. … Il reste de la place à côté pour le vôtre.',
    ],
    moveOn: [
      () => 'Votre attaque est signée à l\'encre bleue. Je croyais qu\'il fallait du noir. J\'ai vérifié : les deux sont valables.',
      () => 'J\'ai lu votre attaque jusqu\'au bout. Il y a une faute à la deuxième ligne. À part ça, c\'est bien fait.',
      () => 'J\'ai rangé votre attaque entre une tempête et une grève. C\'est l\'ordre des dates.',
    ],
    lostTrident: [
      () => 'Vous avez le trident. Il y a une place vide sur mon étagère. Je l\'ai mesurée.',
      () => '… Bravo. Je l\'ai regardé de près, à la cérémonie. Il est très beau. C\'est dommage.',
      () => 'Vous avez gagné. J\'ai relu mes notes de l\'été. Page douze, j\'ai fait une erreur.',
    ],
    bought: [
      () => 'J\'ai compté les rivets avant de signer.',
      () => 'Celui-là me manquait, et il m\'en manque encore d\'autres.',
      () => 'Je l\'ai classé par tonnage, puis par couleur. Par tonnage, c\'était mieux.',
    ],
  },
};
