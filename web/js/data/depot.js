// Entrepôt du port d'attache (choix du propriétaire, 2026-12-08) : réglages. Les règles sont dans sim/depot.js.
//  sizes      : [taille 1, taille 2] : capacité (t), prix de construction ou d'agrandissement ($), frais fixes par mois
//               ($ : gardiens, taxes, factures), plein ou vide
//  resale     : part de ce qui a été payé rendue à la vente du bâtiment (et comptée dans la valeur nette)
//  fee        : frais de stockage par mois, part de la valeur du stock (au cours de vente du port)
//  insurance  : assurance du stock (facultative), part de la valeur par mois ; excess : franchise (part de la perte)
//  theft      : vol, chance par mois (stock non vide), part du stock emportée (min–max), × shadyK dans un port louche
//               ou d'un pays sous embargo
//  spoil      : marchandise abîmée (eau, feu, nuisibles), chance par mois, part d'une marchandise perdue (min–max),
//               × fragileK pour les marchandises fragiles (les nuisibles ne touchent qu'elles)
//  damage     : bâtiment abîmé (tempête, incendie), chance par mois, réparation = share du prix payé
//  noStore    : ce qui ne se stocke pas (périssables : il faudrait des chambres froides)
export const DEPOT = {
  sizes: [
    { cap: 40000, price: 1e6, upkeep: 15000 },
    { cap: 120000, price: 2e6, upkeep: 35000 },
  ],
  resale: 0.5,
  fee: 0.01,
  insurance: 0.005,
  excess: 0.1,
  theft: { chance: 1 / 36, min: 0.05, max: 0.15, shadyK: 2 },
  spoil: { chance: 1 / 48, min: 0.05, max: 0.2, fragileK: 2, fragile: ['cereales', 'cafe_cacao', 'bois'] },
  damage: { chance: 1 / 96, share: 0.1 },
};

// Le stock de l'entrepôt à ce qu'il a coûté (marchandise et manutention, ce qu'en a porté l'achat aux comptes).
export const depotStock = (company) => (company?.depot ? company.depot.lots.reduce((s, l) => s + l.cost, 0) : 0);
// Ce que vaut l'entrepôt dans la valeur nette : le bâtiment au prix de revente, le stock à ce qu'il a coûté
// (comme les cargaisons à bord, core.cargoValue).
export function depotWorth(company) {
  const d = company?.depot;
  if (!d) return 0;
  return d.paid * DEPOT.resale + depotStock(company);
}
