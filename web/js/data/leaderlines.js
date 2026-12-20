// Ce que disent les dirigeants de l'ordinateur aux joueurs (choix du propriétaire, 2026-12-18 : leurs portraits servent
// « quand ils agissent contre vous, quand ils parent vos coups, ou quand ils les subissent ; certaines réponses doivent
// parler de ce que vous avez fait ; et ils se vantent quand ils approchent de la victoire : ils le disent à tout le
// monde »). Une parole par dirigeant et par moment, dans sa voix (data/leaders.js) ; sim/leadersay.js décide quand.
// x : { days, record, ship, goal } selon le moment (jours laissés par une créance, nom d'un record, d'un navire, d'une victoire).
// Les moments :
// - contre vous : counter (il se met à vous contrer : vous menez), bid (offre de rachat sur vous), claim (il dépose une
//   créance sur votre compagnie), record (il vous prend un record), exposed (sa campagne contre vous a fait scandale) ;
// - il pare : parry (il a paré votre campagne) ;
// - il subit : hit (votre campagne le frappe, il ne sait pas qui), lostRecord (vous lui prenez un record), claimOn (votre
//   créance sur lui), seized (votre tuyau a fait saisir sa cargaison, il ne sait pas qui), bidOn (votre offre de rachat sur lui) ;
// - il se vante : brag1, brag2 (les alertes officielles à 75 et 90 %, sim/victory.js : sa voix, pour tout le monde).
export const LEADER_LINES = {
  // Prince Zafir « l'Acheteur » : très aimable, « mon très cher ami », tout s'achète.
  zafir: {
    counter: (x) => `Mon très cher ami, vous voilà tout près de « ${x.goal} ». Permettez que je m'en mêle : tout s'achète, même une avance.`,
    bid: () => 'Mon très cher ami, ne le prenez pas mal : votre compagnie me plaît. J\'ai fait une offre à vos actionnaires.',
    claim: (x) => `Mon très cher ami, votre dette dépasse vos moyens. J'ai déposé une créance : vous avez ${x.days} jours. Tout s'achète, même une dette.`,
    record: (x) => `Le record « ${x.record} » ? Je me le suis offert, mon très cher ami. Comme le reste.`,
    exposed: () => 'Ah. Vous savez donc. Mon très cher ami, ce n\'étaient que des affaires.',
    parry: () => 'Mon très cher ami, votre campagne m\'a coûté le prix d\'un dîner. Je l\'ai payé, elle s\'arrête là.',
    hit: () => 'Quelqu\'un s\'en prend à mes navires. Je trouverai qui, et je lui ferai une offre qu\'il regrettera.',
    claimOn: () => 'Une créance sur moi ? Mon très cher ami, je rembourse toujours. Avec les intérêts.',
    lostRecord: (x) => `Mon record « ${x.record} » ! Mon très cher ami, dites-moi votre prix pour me le rendre.`,
    seized: (x) => `La douane a fouillé le ${x.ship}. Mon très cher ami, quelqu'un a parlé. Tout s'achète, même un nom.`,
    bidOn: () => 'Une offre sur ma compagnie ? Mon très cher ami, je suis flatté. Mais je suis celui qui achète.',
    brag1: (x) => `Mes très chers amis, « ${x.goal} » est presque à moi. Il est encore temps de me vendre ce qui vous reste.`,
    brag2: (x) => `Mes très chers amis, encore un peu et « ${x.goal} » est à moi. Je vous ferai une offre pour la suite.`,
  },
  // Amani Kamau « la Gardienne » : calme, chaleureuse, ancienne gardienne de parc ; elle protège la mer.
  akinyi: {
    counter: (x) => `Vous approchez de « ${x.goal} ». J'ai passé vingt ans à guetter : je serai sur votre route.`,
    bid: () => 'Une compagnie se protège comme un troupeau. J\'ai fait une offre à vos actionnaires : je prendrai soin de vos navires.',
    claim: (x) => `Vous avez trop emprunté. J'ai déposé une créance : remboursez d'ici ${x.days} jours, et elle tombe. Sinon, je prendrai soin de vos navires.`,
    record: (x) => `Le record « ${x.record} » est à moi, maintenant. Ce n'est pas contre vous : c'est pour la mer.`,
    exposed: () => 'Oui, c\'était moi. Je préfère qu\'on le sache : je n\'aime pas me cacher.',
    parry: () => 'J\'ai vu venir votre campagne comme on voit venir un braconnier : de loin. Elle s\'arrête ici.',
    hit: () => 'On frappe mes navires dans l\'ombre. J\'ai traqué des braconniers pendant vingt ans : je sais attendre.',
    claimOn: () => 'Une créance sur ma compagnie. Bien. Je vais rembourser, et je me souviendrai de qui a frappé.',
    lostRecord: (x) => `Vous m'avez pris « ${x.record} ». Je ne me fâche pas : je reprends la piste.`,
    seized: (x) => `La douane a fouillé le ${x.ship}. Je l'ai sans doute mérité. Mais je saurai qui l'a prévenue.`,
    bidOn: () => 'Une offre sur ma compagnie ? Mes actionnaires ont promis de protéger la mer avec moi. Ils ne vendront pas si vite.',
    brag1: (x) => `La mer m'écoute, enfin : « ${x.goal} » est tout proche. Rejoignez-moi, ou écartez-vous.`,
    brag2: (x) => `Encore un peu de patience, et « ${x.goal} » est à moi. La mer sera entre de bonnes mains.`,
  },
  // Doña Lucía Ferrer « la Madrina » : sûre d'elle, agressive ; « Je n'oublie jamais un ami. Ni une dette. »
  lucia: {
    counter: (x) => `« ${x.goal} », déjà ? Vous allez trop vite, querido. Je vais vous ralentir.`,
    bid: () => 'J\'ai fait une offre à vos actionnaires. Eux, au moins, sont raisonnables. Vous devriez les écouter.',
    claim: (x) => `Une dette, querido. Je n'oublie jamais une dette. J'ai déposé une créance : vous avez ${x.days} jours.`,
    record: (x) => `« ${x.record} » ? Il est à moi. Les records aussi ont leur prix, et je paie toujours.`,
    exposed: () => 'Bon. Maintenant, vous savez. Ça ne change rien : je n\'oublie jamais une dette.',
    parry: () => 'Votre petite campagne ? Payée, oubliée. Enfin… pas tout à fait oubliée.',
    hit: () => 'Quelqu\'un touche à mes navires. Je n\'oublie jamais une dette, et celle-ci se paiera.',
    claimOn: () => 'Une créance sur moi, querido ? Vous jouez avec ma dette. Personne ne joue avec ma dette.',
    lostRecord: (x) => `« ${x.record} »… Vous me l'avez pris. Gardez-le au chaud : je viens le chercher.`,
    seized: (x) => `La douane sur le ${x.ship}, par hasard ? Il n'y a pas de hasard. Je trouverai qui a parlé.`,
    bidOn: () => 'Une offre sur ma compagnie ? Mes actionnaires me sont fidèles, querido. Ceux qui ne l\'étaient pas ne sont plus actionnaires.',
    brag1: (x) => `Écoutez bien, tous : « ${x.goal} » est à portée de main. Mes amis seront récompensés. Les autres, on verra.`,
    brag2: (x) => `Encore un pas, et « ${x.goal} » est à moi. Choisissez vite votre camp.`,
  },
  // Hector Lebrun « le Collectionneur » : vingt ans, introverti, phrases courtes, il note tout ; « Une de chaque. Et jamais
  // en retard. »
  hector: {
    counter: (x) => `… « ${x.goal} ». Vous y êtes presque. J'ai noté. Je m'en occupe.`,
    bid: () => 'J\'ai fait une offre à vos actionnaires. Votre flotte compléterait la mienne. Rien de personnel.',
    claim: () => 'Votre dette dépasse votre limite. J\'ai déposé une créance. … Je compte les jours.',
    record: (x) => `« ${x.record} ». Je l'ai. Il manquait à ma collection.`,
    exposed: () => '… On vous l\'a dit, donc. Oui, c\'était moi. C\'était calculé.',
    parry: () => 'J\'avais prévu votre campagne. Une ligne de plus dans mon registre. Elle s\'arrête là.',
    hit: () => 'On s\'en prend à mes navires. Je note tout. Les dates, les ports. Tout.',
    claimOn: () => 'Une créance. … Je vends une pièce de la collection, et je rembourse.',
    lostRecord: (x) => `« ${x.record} ». C'était le plus beau de ma collection. Je le reprendrai.`,
    seized: (x) => `La douane a ouvert le ${x.ship}. Quelqu'un a parlé. J'ai tout noté : je trouverai qui.`,
    bidOn: () => 'Une offre sur ma compagnie ? Non. Une collection ne se vend pas.',
    brag1: (x) => `… Il ne me manque plus grand-chose pour « ${x.goal} ». Je préférais vous le dire.`,
    brag2: (x) => `« ${x.goal} ». Presque complet. Une de chaque. Et jamais en retard.`,
  },
};
