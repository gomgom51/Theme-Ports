// L'édition spéciale du « Perroquet bourré », le jour où le défi de l'été est joué (ui/specialedition.js) : pour chaque jeu
// (data/trident.js), le titre, ce que dit l'hôte et la brève du bas de page ; `won` avec un vainqueur, `none` sans.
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
    won: { head: 'Le grenier est plein !', words: 'Ils mangeront cet hiver. Merci à tous. Et un peu plus à l\'un d\'entre vous.', brief: 'Les souris ont demandé l\'adresse.' },
    none: { head: 'Le grenier est resté vide', words: 'Il fallait le remplir ensemble. Nous ne l\'avons pas fait. Je m\'en souviendrai.', brief: 'Des pirates s\'installent pour un an autour des trois ports.' },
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
  pairs: {
    won: { head: 'Drôles d\'associés, vrai succès !', words: 'Le grand et le petit. Je n\'y croyais pas. Si, un peu. Bon, j\'avais parié contre.', brief: 'On demande un nom pour leur équipe. Proposez poliment.' },
    none: { head: 'Les associés ne se parlent plus', words: 'Aucune équipe n\'a fait mieux que l\'été dernier. Le sac reste sous mon bureau.', brief: 'Des poignées de main sont à rendre.' },
  },
};
