// Les suites d'une opportunité (choix du propriétaire 2026-12-22, « B » : le port, puis le monde), données et réglages ;
// les règles sont dans sim/sequels.js.
//  wait   : jours entre la fin d'une opportunité et sa suite ; give : jours au bout desquels une suite qui n'a pas trouvé
//           sa place (le monde a déjà ses cinq opportunités) est oubliée
//  share  : quantité du second appel, en part du premier
//  first  : jours pendant lesquels la suite d'une affaire réussie n'est vue que de la compagnie qui l'a réussie
//  grow   : une ville bien servie exporte plus : poids de l'activité × k, sans dépasser `cap`, pendant `years` ans
//  close  : une activité que personne n'a servie ferme : prévenue `notice` jours avant, fermée `years` ans, `max` à la fois
//           dans le monde ; order : la commande qui la rouvre, en part du premier appel
//  pirates : une ville que personne n'a aidée : pirates autour pendant `years` an, au bout de `spread` jours toute la région
//           (la zone la plus proche à moins de `near` milles s'éveille, ou × k si elle est toujours active), `max` ports à la
//           fois. Seuls les pays dont le registre vaut `rating` ou moins (data/ports.js FLAGS) : ailleurs, la marine veille
export const SEQUEL = {
  wait: [10, 20], give: 45, share: 0.5, first: 14,
  grow: { k: 1.5, cap: 1.2, years: 2 },
  close: { notice: 30, years: 2, max: 3, order: 0.25 },
  pirates: { years: 1, spread: 180, near: 900, k: 1.5, max: 2, rating: 70 },
};

// Ce que raconte chaque marchandise attendue par une ville :
//  still : elle attend toujours (second appel) ; shut / open : l'activité s'arrête, repart ; mark : son nom sur la carte et la
//  page du port ; full : elle tourne bien (la ville exporte plus)
//  out   : ce qu'elle produisait, qui ne se vend plus si le port l'exporte ; world : l'événement du monde qui s'ensuit
//          (sim/events.js) si le port l'exportait
//  next  : la suite d'un appel réussi, au premier choix que le port permet. lot : la ville vend (elle exporte cette
//          marchandise) ; tender : elle achète (elle l'importe)
const lot = (good, story) => ({ kind: 'lot', good, story });
const tender = (good, why, thanks) => ({ kind: 'tender', good, why, thanks });
export const SEQUELS = {
  cereales: { still: 'les moulins attendent toujours du grain', shut: 'les moulins s\'arrêtent', open: 'les moulins reprennent', full: 'les moulins tournent à plein', mark: 'Moulins fermés',
    next: [tender('machines', 'les moulins s\'agrandissent', 'les nouveaux moulins tournent'), tender('fruits', 'les boulangers veulent des fruits pour leurs tartes', 'les tartes sont en vitrine'), tender('bois', 'les moulins construisent des silos', 'les silos sont debout')] },
  minerai: { still: 'l\'aciérie attend toujours son minerai', shut: 'l\'aciérie s\'arrête', open: 'l\'aciérie redémarre', full: 'l\'aciérie tourne à plein', mark: 'Aciérie fermée', out: 'acier', world: 'acier',
    next: [lot('acier', 'l\'aciérie vend ses premières tôles'), tender('machines', 'l\'aciérie agrandit ses ateliers', 'les nouveaux ateliers tournent'), tender('charbon', 'l\'aciérie allume un second haut-fourneau', 'le second haut-fourneau est allumé')] },
  charbon: { still: 'la centrale attend toujours son charbon', shut: 'la centrale s\'arrête', open: 'la centrale redémarre', full: 'la centrale tourne à plein', mark: 'Centrale à l\'arrêt',
    next: [tender('colis', 'la centrale attend une nouvelle turbine', 'la nouvelle turbine tourne'), tender('machines', 'avec du courant, une usine s\'équipe', 'la nouvelle usine démarre')] },
  engrais: { still: 'les agriculteurs attendent toujours l\'engrais', shut: 'la coopérative agricole ferme', open: 'la coopérative agricole rouvre', full: 'les champs donnent bien', mark: 'Coopérative agricole fermée', out: 'cereales', world: 'secheresse',
    next: [lot('cereales', 'les champs ont bien donné, et les silos débordent'), lot('fruits', 'les vergers ont bien donné, et les chambres froides débordent'), tender('camions', 'les agriculteurs s\'offrent des tracteurs', 'les tracteurs sont aux champs'), tender('machines', 'les fermes s\'équipent', 'les fermes sont équipées')] },
  brut: { still: 'la raffinerie attend toujours son pétrole', shut: 'la raffinerie s\'arrête', open: 'la raffinerie redémarre', full: 'la raffinerie tourne à plein', mark: 'Raffinerie fermée', out: 'raffines', world: 'raffinerie',
    next: [lot('raffines', 'la raffinerie a rempli toutes ses cuves'), tender('chimie', 'la raffinerie ouvre un atelier de chimie', 'l\'atelier de chimie tourne'), tender('machines', 'la raffinerie remplace ses pompes', 'les nouvelles pompes tournent')] },
  raffines: { still: 'les stations-service sont toujours à sec', shut: 'le dépôt de carburant ferme', open: 'le dépôt de carburant rouvre', full: 'le dépôt de carburant tourne à plein', mark: 'Dépôt de carburant fermé',
    next: [tender('camions', 'avec du carburant, la ville commande des bus', 'les nouveaux bus roulent'), tender('vehicules', 'avec du carburant, les voitures se vendent bien', 'les voitures sont en vitrine'), tender('machines', 'avec du carburant, les fermes s\'équipent', 'les fermes sont équipées')] },
  manufactures: { still: 'les rayons des magasins sont toujours vides', shut: 'le grand entrepôt ferme', open: 'le grand entrepôt rouvre', full: 'le grand entrepôt tourne à plein', mark: 'Entrepôt fermé',
    next: [tender('cafe_cacao', 'les magasins veulent aussi du café et du chocolat', 'le chocolat est en rayon'), tender('vehicules', 'les commerçants s\'offrent des voitures', 'les commerçants ont leurs voitures'), tender('machines', 'les magasins mécanisent leurs réserves', 'les réserves sont équipées')] },
  machines: { still: 'l\'usine attend toujours ses machines', shut: 'l\'usine ferme', open: 'l\'usine rouvre', full: 'l\'usine tourne à plein', mark: 'Usine fermée',
    next: [lot('manufactures', 'l\'usine vend sa première série'), tender('acier', 'la nouvelle usine manque d\'acier', 'l\'usine a son acier'), tender('chimie', 'la nouvelle usine manque de peintures et de colles', 'l\'usine a ses produits')] },
  acier: { still: 'le chantier du pont attend toujours son acier', shut: 'le chantier du pont s\'arrête', open: 'le chantier du pont reprend', full: 'le chantier du pont avance bien', mark: 'Chantier du pont à l\'arrêt',
    next: [tender('colis', 'le pont attend ses grandes travées', 'les travées sont en place'), tender('camions', 'le pont est prêt, la ville commande des bus', 'les bus passent le pont'), tender('machines', 'le chantier du pont veut des grues', 'les grues sont au travail')] },
  cafe_cacao: { still: 'les torréfacteurs sont toujours à court', shut: 'la torréfaction ferme', open: 'la torréfaction rouvre', full: 'la torréfaction tourne à plein', mark: 'Torréfaction fermée',
    next: [tender('fruits', 'les cafés de la ville veulent des fruits frais', 'les cafés ont leurs fruits'), tender('machines', 'les torréfacteurs s\'équipent', 'les nouveaux fours tournent')] },
  bois: { still: 'les chantiers attendent toujours leur bois', shut: 'la menuiserie ferme', open: 'la menuiserie rouvre', full: 'la menuiserie tourne à plein', mark: 'Menuiserie fermée',
    next: [tender('acier', 'les maisons sont debout, il faut des toits', 'les toits sont posés'), tender('manufactures', 'les nouvelles maisons sont à meubler', 'les maisons sont meublées'), tender('machines', 'la menuiserie s\'équipe', 'la menuiserie est équipée')] },
  chimie: { still: 'les usines chimiques attendent toujours leur matière', shut: 'l\'usine chimique ferme', open: 'l\'usine chimique rouvre', full: 'l\'usine chimique tourne à plein', mark: 'Usine chimique fermée',
    next: [lot('engrais', 'l\'usine chimique vend son premier engrais'), tender('machines', 'l\'usine chimique s\'agrandit', 'la nouvelle ligne démarre')] },
  gpl: { still: 'les foyers attendent toujours leurs bouteilles de gaz', shut: 'le dépôt de gaz ferme', open: 'le dépôt de gaz rouvre', full: 'le dépôt de gaz tourne à plein', mark: 'Dépôt de gaz fermé',
    next: [tender('manufactures', 'avec du gaz, les foyers achètent des cuisinières', 'les cuisinières sont livrées'), tender('cereales', 'avec du gaz, les fours à pain se rallument', 'le pain sort du four')] },
  gnl: { still: 'le réseau de gaz est toujours au plus bas', shut: 'le terminal gazier ferme', open: 'le terminal gazier rouvre', full: 'le terminal gazier tourne à plein', mark: 'Terminal gazier fermé',
    next: [tender('colis', 'une centrale au gaz sort de terre', 'la centrale est debout'), tender('machines', 'avec du gaz, une usine s\'équipe', 'la nouvelle usine démarre')] },
  vehicules: { still: 'le concessionnaire attend toujours ses voitures', shut: 'le concessionnaire ferme', open: 'le concessionnaire rouvre', full: 'le concessionnaire vend bien', mark: 'Concessionnaire fermé',
    next: [tender('raffines', 'les nouvelles voitures font la queue à la pompe', 'les pompes sont de nouveau pleines'), tender('camions', 'le concessionnaire se met aux camions', 'les camions sont en vitrine')] },
  camions: { still: 'la ville attend toujours ses camions', shut: 'la compagnie de bus ferme', open: 'la compagnie de bus rouvre', full: 'les bus et les engins roulent', mark: 'Dépôt de bus fermé',
    next: [tender('raffines', 'les nouveaux camions ont soif', 'les pompes sont de nouveau pleines'), tender('acier', 'avec ses engins, la ville construit un pont', 'le chantier du pont avance'), tender('machines', 'la ville équipe ses garages', 'les garages sont équipés')] },
  fruits: { still: 'les étals des marchés sont toujours vides', shut: 'l\'entrepôt frigorifique ferme', open: 'l\'entrepôt frigorifique rouvre', full: 'l\'entrepôt frigorifique tourne à plein', mark: 'Entrepôt frigorifique fermé',
    next: [tender('cereales', 'les marchés veulent aussi de la farine', 'les boulangeries ont de nouveau de la farine'), tender('cafe_cacao', 'les marchés veulent aussi du café', 'le café est sur les étals'), tender('manufactures', 'les marchés s\'agrandissent', 'les nouveaux étals sont montés')] },
  colis: { still: 'la centrale attend toujours ses grandes pièces', shut: 'le chantier de la centrale s\'arrête', open: 'le chantier de la centrale reprend', full: 'le chantier de la centrale avance bien', mark: 'Chantier de la centrale à l\'arrêt',
    next: [tender('machines', 'la centrale est prête à s\'équiper', 'la centrale est équipée'), tender('charbon', 'la nouvelle centrale fait ses réserves', 'la nouvelle centrale tourne'), tender('acier', 'la centrale veut ses pylônes', 'les pylônes sont debout')] },
};
// Après une aide arrivée à temps : la ville rebâtit.
export const REBUILD = [
  tender('acier', 'la ville rebâtit ses ponts', 'les ponts sont rouverts'),
  tender('machines', 'la ville rebâtit ses usines', 'les usines tournent de nouveau'),
  tender('camions', 'la ville rebâtit et veut des engins', 'les engins sont au travail'),
  tender('manufactures', 'les familles rééquipent leurs maisons', 'les maisons sont de nouveau équipées'),
];

// Ce qui arrive si personne ne répond au second appel (dit sur la carte et dans la nouvelle, règle n° 1). good : la marchandise
// attendue ; null : un appel à l'aide.
export const sequelWarn = (good) => (good ? `Si personne ne vient, ${SEQUELS[good].shut} pour ${SEQUEL.close.years} ans.` : 'Si personne ne vient, des pirates s\'installent autour du port.');
