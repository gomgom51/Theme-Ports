// Ce dont les dirigeants de l'ordinateur se souviennent (choix du propriétaire, 2026-12-29 : ils parlent plus souvent « et ils se
// souviennent »). La mémoire elle-même est dans la sauvegarde (sim/leadersay.js, `ai.leader.past`) ; ici, comment chacun en parle :
// - then : ce que vous lui avez fait, dit avec son mois (x.m) ; suivi de now : ce qu'il vous fait aujourd'hui ;
// - turned : l'inverse, il vous avait fait la même chose et c'est votre tour (x.now : le mois d'aujourd'hui).
// Chaque souvenir et chaque suite ne servent qu'une fois par partie. Les moments portent les noms de data/leaderlines.js.
export const LEADER_MEMORY = {
  zafir: {
    then: {
      bidOn: (x) => `En ${x.m}, vous avez fait une offre sur ma compagnie, mon très cher ami.`,
      claimOn: (x) => `En ${x.m}, vous avez déposé une créance sur moi, mon très cher ami.`,
      lostRecord: (x) => `En ${x.m}, vous m'avez pris « ${x.record} », mon très cher ami.`,
      overtaken: (x) => `En ${x.m}, vous me regardiez de haut, mon très cher ami.`,
      moveOn: (x) => `En ${x.m}, vous avez joué « ${x.move} » contre moi, mon très cher ami.`,
      lostTrident: () => 'L\'été dernier, vous avez soulevé le trident sous mon nez, mon très cher ami.',
    },
    now: {
      bid: () => 'Permettez que je vous rende la politesse : j\'ai fait une offre à vos actionnaires.',
      claim: (x) => `Aujourd'hui, la créance est de moi : vous avez ${x.days} jours.`,
      record: (x) => `Aujourd'hui, « ${x.record} » est à moi. Nous voilà presque quittes.`,
      passed: () => 'Aujourd\'hui, je suis devant vous. Tout finit par se payer.',
      took: (x) => `Aujourd'hui, je vous prends cette cargaison de ${x.port}. Un simple remboursement.`,
      tookShip: (x) => `Aujourd'hui, je vous prends le ${x.ship}. Disons que je me fais un cadeau.`,
      official: () => 'Aujourd\'hui, c\'est mon tour, et j\'ai signé.',
      trident: () => 'Aujourd\'hui, le trident est à moi. Voyez comme tout s\'arrange.',
    },
    turned: {
      overtaken: (x) => `En ${x.m}, j'étais devant vous, mon très cher ami. Aujourd'hui, c'est vous. Je vais devoir ouvrir mon portefeuille.`,
      lostRecord: (x) => `En ${x.m}, je vous ai pris un record. Aujourd'hui, vous me prenez « ${x.record} ». Mon très cher ami, et si nous faisions simplement un échange ?`,
      lostTrident: () => 'L\'été dernier, c\'était moi. Cet été, c\'est vous, mon très cher ami. Je n\'aime pas partager.',
    },
  },
  akinyi: {
    then: {
      bidOn: (x) => `En ${x.m}, vous avez voulu acheter ma compagnie. Je n'ai pas oublié.`,
      claimOn: (x) => `En ${x.m}, vous avez déposé une créance sur ma compagnie. J'ai regardé d'où venait le vent.`,
      lostRecord: (x) => `En ${x.m}, vous m'avez pris « ${x.record} ». J'ai gardé la piste.`,
      overtaken: (x) => `En ${x.m}, vous m'avez dépassée. J'ai ralenti, et j'ai observé.`,
      moveOn: (x) => `En ${x.m}, vous avez joué « ${x.move} » contre moi. J'ai gardé la trace.`,
      lostTrident: () => 'Vous m\'avez devancée pour le trident, l\'été dernier. J\'y ai pensé tout l\'hiver.',
    },
    now: {
      bid: () => 'Aujourd\'hui, c\'est moi qui fais une offre à vos actionnaires. Je prendrai soin de vos navires.',
      claim: (x) => `Aujourd'hui, c'est moi qui dépose une créance. Vous avez ${x.days} jours.`,
      record: (x) => `Aujourd'hui, « ${x.record} » est à moi. La piste était longue, mais bonne.`,
      passed: () => 'Aujourd\'hui, je marche devant vous.',
      took: (x) => `Aujourd'hui, cette cargaison de ${x.port} est partie avec moi.`,
      tookShip: (x) => `Aujourd'hui, le ${x.ship} est parti avec moi.`,
      official: () => 'Aujourd\'hui, je réponds, et je signe.',
      trident: () => 'Aujourd\'hui, le trident est à moi. La patience, ça paie.',
      tridentAgain: () => 'Celui-ci est à moi.',
    },
    turned: {
      overtaken: (x) => `En ${x.m}, vous suiviez mes traces. Aujourd'hui, je suis les vôtres. La piste tourne.`,
      lostRecord: (x) => `En ${x.m}, je vous ai pris un record. Aujourd'hui, vous me prenez « ${x.record} ». C'est de bonne guerre.`,
      lostTrident: () => 'L\'été dernier, j\'ai gagné. Cet été, c\'est vous. La mer partage mieux que nous.',
    },
  },
  lucia: {
    then: {
      bidOn: (x) => `En ${x.m}, vous avez fait une offre à mes actionnaires, querido. J'ai gardé la lettre.`,
      claimOn: (x) => `En ${x.m}, vous avez posé une créance sur moi, querido. Une dette, ça se rend.`,
      lostRecord: (x) => `En ${x.m}, vous m'avez pris « ${x.record} », querido. Ça ne m'a pas plu.`,
      overtaken: (x) => `En ${x.m}, vous m'avez doublée, querido. J'ai souri, et j'ai attendu.`,
      moveOn: (x) => `En ${x.m}, vous avez joué « ${x.move} » contre moi, querido. J'ai gardé le reçu.`,
      lostTrident: () => 'L\'été dernier, vous m\'avez pris le trident, querido. J\'ai compté les jours.',
    },
    now: {
      bid: () => 'Aujourd\'hui, c\'est moi qui parle à vos actionnaires. Je leur ai fait une offre.',
      claim: (x) => `Aujourd'hui, c'est vous qui avez une dette : ma créance est déposée, vous avez ${x.days} jours.`,
      record: (x) => `Aujourd'hui, « ${x.record} » est à moi. Je rends toujours ce qu'on me donne.`,
      passed: () => 'Aujourd\'hui, c\'est vous qui regardez mon dos.',
      took: (x) => `Aujourd'hui, votre cargaison de ${x.port} est à moi. J'efface une ligne de l'ardoise.`,
      tookShip: (x) => `Aujourd'hui, le ${x.ship} est à moi. Une dette de moins.`,
      official: () => 'Aujourd\'hui, je réponds. Et je signe, pour que vous le sachiez.',
      trident: () => 'Aujourd\'hui, le trident est à moi. Applaudissez.',
    },
    turned: {
      overtaken: (x) => `En ${x.m}, vous regardiez mon dos. En ${x.now}, je regarde le vôtre. Je n'oublie jamais une date, querido.`,
      lostRecord: (x) => `En ${x.m}, je vous ai pris un record. Aujourd'hui, vous me prenez « ${x.record} ». Vous apprenez vite, querido.`,
      lostTrident: () => 'L\'été dernier, c\'était moi. Cet été, c\'est vous. On se revoit en juin, querido.',
    },
  },
  hector: {
    then: {
      bidOn: (x) => `… En ${x.m}, vous avez fait une offre sur ma compagnie. C'est noté.`,
      claimOn: (x) => `… En ${x.m}, vous avez déposé une créance sur moi. C'est noté.`,
      lostRecord: (x) => `… En ${x.m}, vous m'avez pris « ${x.record} ».`,
      overtaken: (x) => `… En ${x.m}, vous m'avez dépassé. J'ai noté la date.`,
      moveOn: (x) => `… En ${x.m}, vous avez joué « ${x.move} » contre moi. J'ai tout classé.`,
      lostTrident: () => '… L\'été dernier, vous avez gagné le trident. J\'ai gardé l\'étagère vide.',
    },
    now: {
      bid: () => 'Aujourd\'hui, j\'ai fait une offre à vos actionnaires. Ça s\'équilibre.',
      claim: (x) => `Aujourd'hui, j'ai déposé une créance. Vous avez ${x.days} jours. Je compte.`,
      record: (x) => `Aujourd'hui, j'ai « ${x.record} ». Les comptes sont justes.`,
      passed: () => 'Aujourd\'hui, je suis devant. J\'ai noté cette date aussi.',
      took: (x) => `Aujourd'hui, j'ai pris cette cargaison de ${x.port}. Je raye une ligne.`,
      tookShip: (x) => `Aujourd'hui, j'ai pris le ${x.ship}. Nous sommes quittes.`,
      official: () => 'Aujourd\'hui, c\'est moi. Tout est signé.',
      trident: () => 'Aujourd\'hui, le trident est à moi. Il était temps.',
    },
    turned: {
      overtaken: (x) => `… En ${x.m}, je vous ai dépassé. Aujourd'hui, c'est vous. Mon carnet manque de pages.`,
      lostRecord: (x) => `… En ${x.m}, je vous ai pris un record. Aujourd'hui, vous me prenez « ${x.record} ». Un partout.`,
      lostTrident: () => '… L\'été dernier, moi. Cet été, vous. J\'ai fait une colonne pour chacun.',
    },
  },
};
// Sur la carte d'un concurrent au classement (ui/victory.js) : ce qui s'est passé entre vous, en une ligne. [lui, elle] ;
// x : { d (la date), n (le record, le navire, le port ou le coup du QG stratégique) }.
export const BETWEEN = {
  passed: [(x) => `le ${x.d}, il est passé devant vous`, (x) => `le ${x.d}, elle est passée devant vous`],
  overtaken: [(x) => `le ${x.d}, vous l'avez dépassé`, (x) => `le ${x.d}, vous l'avez dépassée`],
  took: [(x) => `le ${x.d}, il a pris une affaire que vous regardiez à ${x.n}`, (x) => `le ${x.d}, elle a pris une affaire que vous regardiez à ${x.n}`],
  tookShip: [(x) => `le ${x.d}, il a acheté le ${x.n}, que vous regardiez`, (x) => `le ${x.d}, elle a acheté le ${x.n}, que vous regardiez`],
  official: [(x) => `le ${x.d}, il a joué « ${x.n} » contre vous`, (x) => `le ${x.d}, elle a joué « ${x.n} » contre vous`],
  moveOn: [(x) => `le ${x.d}, vous avez joué « ${x.n} » contre lui`, (x) => `le ${x.d}, vous avez joué « ${x.n} » contre elle`],
  exposed: [(x) => `le ${x.d}, on a su qu'il vous attaquait en secret`, (x) => `le ${x.d}, on a su qu'elle vous attaquait en secret`],
  trident: [(x) => `le ${x.d}, il a gagné le trident`, (x) => `le ${x.d}, elle a gagné le trident`],
  lostTrident: [(x) => `le ${x.d}, vous avez gagné le trident devant lui`, (x) => `le ${x.d}, vous avez gagné le trident devant elle`],
  bid: [(x) => `le ${x.d}, il a voulu vous racheter`, (x) => `le ${x.d}, elle a voulu vous racheter`],
  bidOn: [(x) => `le ${x.d}, vous avez voulu le racheter`, (x) => `le ${x.d}, vous avez voulu la racheter`],
  claim: [(x) => `le ${x.d}, il a déposé une créance sur vous`, (x) => `le ${x.d}, elle a déposé une créance sur vous`],
  claimOn: [(x) => `le ${x.d}, vous avez déposé une créance sur lui`, (x) => `le ${x.d}, vous avez déposé une créance sur elle`],
  record: [(x) => `le ${x.d}, il vous a pris « ${x.n} »`, (x) => `le ${x.d}, elle vous a pris « ${x.n} »`],
  lostRecord: [(x) => `le ${x.d}, vous avez gagné « ${x.n} » contre lui`, (x) => `le ${x.d}, vous avez gagné « ${x.n} » contre elle`],
};
