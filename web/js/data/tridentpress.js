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
};
