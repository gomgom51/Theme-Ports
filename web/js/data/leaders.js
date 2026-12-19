// Les dirigeants de l'ordinateur (choix du propriétaire, 2026-12-18 : « des personnalités, comme les dirigeants de
// Civilization ») : chacun a sa compagnie, son port d'attache, sa devise et ses plans. Le plan A sort 60 fois sur 100, les
// deux autres 20 chacun ; le chemin qu'il refuse ne sort jamais (celui qui vise la réputation n'a jamais la flotte
// fantôme en plan B). Au fil de la partie, il peut changer de plan (sim/leaders.js, le juge de sim/course.js).
// Les joueurs, eux, sont plus jeunes que les conseillers (le propriétaire, 2026-12-18) ; leurs portraits : ui/leaders.js.
// Ordre des plans : A d'abord. Poids en pourcentage.
export const LEADER_ROSTER = {
  zafir: {
    name: 'Prince Zafir', nick: 'l\'Acheteur', company: 'Sabre d\'Or Holding', home: 'dubai',
    plans: { domination: 60, legend: 20, reputation: 20 }, never: 'shadow',
    motto: 'Mon très cher ami, tout s\'achète. Même la mer.',
  },
  akinyi: {
    // Ancienne gardienne en chef d'un parc national kényan (la lutte contre le braconnage) ; elle protège maintenant les
    // océans et dénonce les contrebandiers. Sa devise est celle du propriétaire (2026-12-18).
    name: 'Akinyi Odhiambo', nick: 'la Gardienne', company: 'Kijani Shipping', home: 'mombasa',
    plans: { reputation: 60, legend: 20, domination: 20 }, never: 'shadow',
    motto: 'Sauver la faune ne s\'arrête pas à la terre ferme. La mer aussi a besoin d\'être sauvée.',
  },
  lucia: {
    // Une trentaine d'années, voudrait avoir l'air menaçante, pas encore tout à fait : elle vise le trône de l'ombre.
    name: 'Doña Lucía Ferrer', nick: 'la Madrina', company: 'Colibrí Transportes', home: 'puerto_la_cruz',
    plans: { shadow: 60, domination: 20, legend: 20 }, never: 'reputation',
    motto: 'Je n\'oublie jamais un ami. Ni une dette.',
  },
  hector: {
    // À peine vingt ans, introverti, héritier d'une vieille maison : il collectionne les navires (jeu prudent, la légende).
    name: 'Hector Lebrun', nick: 'le Collectionneur', company: 'Cabinet des Mers', home: 'le_havre',
    plans: { legend: 60, domination: 20, shadow: 20 }, never: 'reputation',
    motto: 'Une de chaque. Et jamais en retard.',
  },
};
export const LEADER_IDS = Object.keys(LEADER_ROSTER);
// Le plan A d'un dirigeant (le chemin qu'il vise d'ordinaire, montré sur sa carte).
export const planA = (id) => Object.keys(LEADER_ROSTER[id].plans)[0];
