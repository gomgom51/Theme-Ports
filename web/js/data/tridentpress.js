// L'édition spéciale du « Perroquet bourré », le jour où le défi de l'été est joué (ui/specialedition.js) : pour chaque jeu
// (data/trident.js), le titre, ce que dit l'hôte et la brève du bas de page ; `won` avec un vainqueur, `none` sans (bare : le titre si pas un sac n'est arrivé).
export const TRIDENT_PRESS = {
  ninety: {
    won: { head: 'Le tour du monde en un été !', words: 'Un record, c\'est une histoire. Celle-là, on la racontera encore dans cinquante ans.', brief: 'Un capitaine demande le remboursement de ses cartes postales.' },
    none: { head: 'Personne n\'a fait le tour', words: 'Personne ? Alors le record est toujours libre. J\'adore les records libres.', brief: 'Les cartes postales sont restées dans le tiroir.' },
  },
  ten: {
    won: { head: 'Les drapeaux sont comptés !', words: 'Chaque port se souvient de qui l\'a servi. Moi aussi.', brief: 'Les goélands refusent de quitter les hampes.' },
    none: { head: 'Pas un drapeau debout', words: 'Dix drapeaux chacun, et aucun debout. Les ports ont attendu.', brief: 'Les goélands cherchent où se poser.' },
  },
  granary: {
    won: { head: 'Le grenier est plein !', words: 'Trois ports auront leurs assiettes pleines cet hiver, grâce à vous tous. Et bravo à la compagnie qui a donné l\'exemple !', brief: 'Les souris ont demandé l\'adresse.' },
    none: { head: 'Grenier rempli, mais seulement partiellement', bare: 'Le grenier est resté vide', words: 'Malheureusement, nos efforts n\'ont pas porté leurs fruits, et l\'hiver sera dur pour ceux qui ont faim. Merci à tous ceux qui ont apporté du grain.', brief: 'Des pirates s\'installent pour un an autour des trois ports.' },
  },
  promise: {
    won: { head: 'Une promesse tenue !', words: 'Un chiffre dit, un chiffre tenu. Je connais peu de gens comme ça. J\'en rase un tous les matins.', brief: 'Trois comptables ont demandé un congé.' },
    none: { head: 'Personne n\'a tenu parole', words: 'De belles enveloppes, et rien dedans. Je garde l\'argent. Il est très bien chez moi.', brief: 'Les enveloppes serviront de sous-verres.' },
  },
  crate: {
    won: { head: 'La caisse est retrouvée !', words: 'Je savais où elle était. Je l\'ai toujours su. Je voulais voir qui chercherait.', brief: 'Personne ne sait ce qu\'il y avait dedans. Ce journal non plus.' },
    none: { head: 'La caisse reste introuvable', words: 'Elle est toujours là. Vous êtes passés devant.', brief: 'Un docker jure s\'être assis dessus tout l\'été.' },
  },
  makeover: {
    won: { head: 'Une seconde jeunesse !', words: 'On le disait fini. Regardez-le flotter. Ma moustache en est tout humide.', brief: 'La peinture est encore fraîche : ne vous y appuyez pas.' },
    none: { head: 'Les vieux navires attendent encore', words: 'Ils sont toujours au fond du port. J\'irai les voir ce soir.', brief: 'Pots de peinture à vendre, jamais ouverts.' },
  },
  streak: {
    won: { head: 'Pas une seule fausse note !', words: 'Pleine, à l\'heure, et encore pleine. On appelle ça de la magie. C\'est du travail.', brief: 'Les dockers demandent une minute de repos.' },
    none: { head: 'Personne n\'a tenu le rythme', words: 'Pas une cargaison sans faute de tout l\'été. On recommencera. Les horloges ont bon dos.', brief: 'Des horloges de port retrouvées en avance.' },
  },
  dance: {
    won: { head: 'La vieille dame danse encore !', words: 'Vous l\'avez vue ? À son âge ! J\'ai pleuré dans mon café. Il était meilleur.', brief: 'Un vieux navire demande un fauteuil, et du silence.' },
    none: { head: 'Le bal est resté vide', words: 'Elles étaient prêtes. Personne ne les a invitées.', brief: 'L\'orchestre a joué pour les mouettes.' },
  },
  bottle: {
    won: { head: 'Le même caboteur, un seul gagnant !', words: 'Le même navire, le même quai, la même caisse. La différence, c\'est la main sur la barre.', brief: 'Les caboteurs sont rendus. L\'un d\'eux sent l\'ananas.' },
    none: { head: 'Les caboteurs rentrent bredouilles', words: 'Ils ont pris l\'air, c\'est déjà ça. Je les ai rangés, bien au sec.', brief: 'Des caboteurs cherchent leur place au garage.' },
  },
  cities: {
    won: { head: 'La ville élue aura son port !', words: 'Elles le voulaient toutes les deux. Vos navires ont voté. C\'est plus honnête qu\'un discours.', brief: 'L\'autre ville annonce une piscine.' },
    none: { head: 'Aucune ville n\'a été choisie', words: 'Deux villes qui attendent, et pas un navire. Elles ne l\'oublieront pas.', brief: 'Les deux maires ne se parlent plus.' },
  },
  light: {
    won: { head: 'Le chantier a son champion !', words: 'Une pièce, un navire, un voyage. C\'est comme cela que l\'on bâtit.', brief: 'Il restait un boulon. Personne ne sait d\'où.' },
    none: { head: 'Un chantier sans une pièce', words: 'Neuf pièces, neuf ports, et personne pour les prendre. Elles rouillent.', brief: 'Le chantier sert de terrain de football.' },
  },
  cargo: {
    won: { head: 'Tout est vendu !', words: 'La même chose, le même jour, et pas le même prix. Voilà. C\'est tout le métier.', brief: 'Des acheteurs demandent s\'il en reste. Il n\'en reste pas.' },
    none: { head: 'Personne n\'en a voulu', words: 'Vous aviez de l\'or sur le pont. Enfin, presque de l\'or.', brief: 'Un lot étrange flotte dans la baie. Ne pas nourrir.' },
  },
  race: {
    won: { head: 'Un océan, aller et retour !', words: 'Le même bateau pour tous, et un seul est là. Le vent n\'a pas d\'amis. Il a des gens qui l\'écoutent.', brief: 'Les goélands réclament leur part de la victoire.' },
    none: { head: 'La mer a gagné la course', words: 'Aucun voilier au port. La mer a le droit de gagner, une fois de temps en temps.', brief: 'On compte les voiles depuis le phare.' },
  },
  call: {
    won: { head: 'Ils sont tous rentrés !', words: 'Des gens dormiront chez eux ce soir. Le reste n\'est qu\'un trident.', brief: 'Les garde-côtes offrent le café.' },
    none: { head: 'Les garde-côtes ont tout fait', words: 'Ils ont appelé, et ce sont les garde-côtes qui sont venus. Heureusement qu\'ils étaient là.', brief: 'Les garde-côtes demandent un jour de repos.' },
  },
  whales: {
    won: { head: 'Les géantes ont été vues !', words: 'On ne les trouve pas, vous savez. On va là où elles seront, et on se tait.', brief: 'Une baleine aurait salué. Le témoin est formel.' },
    none: { head: 'Personne n\'a vu les baleines', words: 'Elles sont passées tout près. Il fallait ralentir, et regarder.', brief: 'Les baleines, elles, ont vu passer des navires.' },
  },
  brief: {
    won: { head: 'La mallette a trouvé son maître !', words: 'Vous l\'avez gardée longtemps. Et vous n\'avez pas regardé dedans. Je le sais.', brief: 'Une mallette identique est en vente aux objets trouvés.' },
    none: { head: 'La mallette n\'a pas bougé', words: 'Elle est restée où je l\'avais posée. C\'est reposant. C\'est aussi un peu triste.', brief: 'Quelqu\'un s\'en est servi comme oreiller.' },
  },
  paint: {
    won: { head: 'Le tableau est retrouvé !', words: 'Le tableau n\'a jamais bougé. Ce sont les regards qui bougeaient. Très instructif.', brief: 'C\'est un chat, de dos. Les experts en discutent.' },
    none: { head: 'Le tableau court toujours', words: 'Il voyage. Laissons-le voyager.', brief: 'Un mur vide attend, quelque part.' },
  },
  ducks: {
    won: { head: 'La bouteille est allée loin !', words: 'Pas de moteur, pas de barre, et regardez où elle est. J\'ai connu des capitaines moins doués.', brief: 'Le message disait : « Bonjour ».' },
    none: { head: 'Aucune bouteille à la mer', words: 'La mer attendait du courrier. L\'été prochain, écrivez-lui.', brief: 'Il reste du papier et des bouchons.' },
  },
  pairs: {
    won: { head: 'Drôles d\'associés, vrai succès !', words: 'Le grand et le petit. Je n\'y croyais pas. Si, un peu. Bon, j\'avais parié contre.', brief: 'On demande un nom pour leur équipe. Proposez poliment.' },
    none: { head: 'Les associés ne se parlent plus', words: 'Aucune équipe n\'a fait mieux que l\'été dernier. Le sac reste sous mon bureau.', brief: 'Des poignées de main sont à rendre.' },
  },
};
