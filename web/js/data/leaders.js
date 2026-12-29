// Les dirigeants de l'ordinateur (choix du propriétaire, 2026-12-18 : « des personnalités, comme les dirigeants de
// Civilization ») : chacun a sa compagnie, son port d'attache, sa devise et ses plans. Le plan A sort 60 fois sur 100, les
// deux autres 20 chacun ; le chemin qu'il refuse ne sort jamais (celui qui vise la réputation n'a jamais la flotte
// fantôme en plan B). Au fil de la partie, il peut changer de plan (sim/leaders.js, le juge de sim/course.js).
// Les joueurs, eux, sont plus jeunes que les conseillers (le propriétaire, 2026-12-18) ; leurs portraits : ui/leaders.js.
// Ordre des plans : A d'abord. Poids en pourcentage. she : on dit « elle » (data/leadermemory.js).
// risk : l'appétit pour le risque (choix du propriétaire 2026-12-19 : Lucía la plus audacieuse, Zafir un peu audacieux,
// Amani un peu prudente, Hector le plus prudent ; « pousser Lucía à 80 % »), qu'il garde quand il change de plan
// (sim/brains/base.js) : debt, dette au plus cette part de la valeur de la flotte ; free, part de la ligne de crédit gardée
// libre ; months, mois de frais gardés en caisse ; odds, les limites de risque du travail louche (colis, affaires noires)
// multipliées par ce nombre ; campaign, part de la trésorerie au plus dans l'argent d'un coup du QG stratégique ; promise, ce
// qu'il ose promettre aux actionnaires : le résultat de l'exercice clos × ce nombre (sim/brains/base.js headroom). Hector
// et Lucía à 1 depuis le 2026-12-22 (option retenue par le propriétaire sur la carte du jour : une seule règle, ils promettent
// ce que l'exercice clos a fait) : à 1,5, Lucía rompait 31 promesses sur 66 avec les objectifs relevés du même jour, et
// à 0,5 Hector ne signait plus que la prudente, qui ne donne aucun navire sous 30 de réputation. Amani et Zafir gardent
// leur appétit. Un joueur expert est neutre (0,5 · 0,25 · 1 · 1 · 0,15 · 1).
export const LEADER_ROSTER = {
  zafir: {
    name: 'Prince Zafir', nick: 'l\'Acheteur', company: 'Sabre d\'Or Holding', home: 'dubai',
    plans: { domination: 60, legend: 20, reputation: 20 }, never: 'shadow',
    risk: { debt: 0.55, free: 0.2, months: 1, odds: 1.25, campaign: 0.18, promise: 1.25 },
    motto: 'Mon très cher ami, tout s\'achète. Même la mer.',
  },
  akinyi: {
    // Ancienne gardienne en chef d'un parc national kényan (la lutte contre le braconnage) ; elle protège maintenant les
    // océans et dénonce les contrebandiers. Sa devise est celle du propriétaire (2026-12-18). Son nom, Amani Kamau, depuis
    // le 2026-12-19 (le propriétaire : « si je ne m'en souviens pas, les joueurs non plus ») ; l'identifiant `akinyi` reste
    // celui des sauvegardes et de son portrait.
    name: 'Amani Kamau', she: true, nick: 'la Gardienne', company: 'Kijani Shipping', home: 'mombasa',
    plans: { reputation: 60, legend: 20, domination: 20 }, never: 'shadow',
    risk: { debt: 0.45, free: 0.3, months: 1.5, odds: 0.75, campaign: 0.12, promise: 0.75 },
    motto: 'Sauver la faune ne s\'arrête pas à la terre ferme. La mer aussi a besoin d\'être sauvée.',
  },
  lucia: {
    // Une trentaine d'années, voudrait avoir l'air menaçante, pas encore tout à fait : elle vise le trône de l'ombre.
    name: 'Doña Lucía Ferrer', she: true, nick: 'la Madrina', company: 'Colibrí Transportes', home: 'puerto_la_cruz',
    plans: { shadow: 60, domination: 20, legend: 20 }, never: 'reputation',
    risk: { debt: 0.8, free: 0.1, months: 0.5, odds: 1.5, campaign: 0.25, promise: 1 },
    motto: 'Je n\'oublie jamais un ami. Ni une dette.',
  },
  hector: {
    // À peine vingt ans, introverti, héritier d'une vieille maison : il collectionne les navires (jeu prudent, la légende).
    name: 'Hector Lebrun', nick: 'le Collectionneur', company: 'Cabinet des Mers', home: 'le_havre',
    plans: { legend: 60, domination: 20, shadow: 20 }, never: 'reputation',
    risk: { debt: 0.35, free: 0.4, months: 2, odds: 0.5, campaign: 0.08, promise: 1 },
    motto: 'Une de chaque. Et jamais en retard.',
  },
};
export const LEADER_IDS = Object.keys(LEADER_ROSTER);
// Le plan A d'un dirigeant (le chemin qu'il vise d'ordinaire, montré sur sa carte).
export const planA = (id) => Object.keys(LEADER_ROSTER[id].plans)[0];
