// Alliances de la carte « Politique » (ui/maptiles.js) : chaque pays a sa couleur, les membres d'une même alliance un
// ton de la même famille. Blocs commerciaux réels (membres à la fin de 2026), sauf « Sous embargo », le bloc du jeu
// (data/sanctions.js), en gris ; les territoires disputés en neutre hachuré (DISPUTED). Couleurs pastel : les couleurs vives restent aux compagnies (anneaux, routes, coques).
// Un pays hors de toute alliance prend une couleur sourde, différente de celle de ses voisins.
// h, s, l : teinte (°), saturation et clarté (%) de la famille ; codes : pays ISO2 (ou nom quand Natural Earth n'en
// donne pas). Un pays n'apparaît que dans une famille.
import { EMBARGOED } from './sanctions.js';

export const ALLIANCES = [
  { id: 'ue', n: 'Union européenne', h: 214, s: 52, l: 78, codes: ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'AX'] },
  { id: 'aele', n: 'AELE', h: 252, s: 34, l: 82, codes: ['NO', 'IS', 'CH', 'LI'] },
  { id: 'aceum', n: 'ACEUM (Amérique du Nord)', h: 352, s: 50, l: 81, codes: ['US', 'CA', 'MX', 'PR', 'VI', 'GU', 'MP', 'AS'] },
  { id: 'mercosur', n: 'Mercosur', h: 284, s: 38, l: 79, codes: ['BR', 'AR', 'UY', 'PY', 'BO'] },
  { id: 'asean', n: 'ASEAN', h: 172, s: 40, l: 75, codes: ['ID', 'MY', 'SG', 'TH', 'VN', 'PH', 'MM', 'KH', 'LA', 'BN', 'TL'] },
  { id: 'ccg', n: 'Conseil de coopération du Golfe', h: 44, s: 62, l: 76, codes: ['SA', 'AE', 'QA', 'KW', 'BH', 'OM'] },
  { id: 'ua', n: 'Union africaine', h: 20, s: 50, l: 79, codes: ['DZ', 'AO', 'BJ', 'BW', 'BF', 'BI', 'CV', 'CM', 'CF', 'TD', 'KM', 'CG', 'CD', 'CI', 'DJ', 'EG', 'GQ', 'ER', 'SZ', 'ET', 'GA', 'GM', 'GH', 'GN', 'GW', 'KE', 'LS', 'LR', 'LY', 'MG', 'MW', 'ML', 'MR', 'MU', 'MA', 'MZ', 'NA', 'NE', 'NG', 'RW', 'ST', 'SN', 'SC', 'SL', 'SO', 'SS', 'SD', 'TZ', 'TG', 'TN', 'UG', 'ZM', 'ZW', 'ZA'] },
  { id: 'pacifique', n: 'Forum des îles du Pacifique', h: 128, s: 34, l: 77, codes: ['AU', 'NZ', 'PG', 'FJ', 'SB', 'VU', 'WS', 'TO', 'KI', 'NR', 'PW', 'FM', 'MH', 'TV', 'CK', 'NU', 'PF', 'NC'] },
  { id: 'embargo', n: 'Sous embargo', h: 215, s: 6, l: 80, codes: Object.keys(EMBARGOED) },
];
// Territoires disputés, en neutre hachuré (choix du propriétaire, 2026-12-02 : la carte ne prend pas parti) : ces
// pays à part entière de Natural Earth, et les zones de sa couche des territoires disputés (LITIGES, peintes par-dessus
// les pays : Crimée, Donbass, Cachemire, Golan, Kouriles…, liste dans tools/build_countryshapes.mjs).
export const DISPUTED = ['TW', 'PS', 'Kosovo', 'EH', 'N. Cyprus', 'Somaliland', 'Siachen Glacier'];
// Pays sans alliance : couleurs sourdes, assez pâles pour que les familles ressortent.
export const UNALIGNED = [[40, 34, 84], [78, 24, 80], [150, 18, 80], [330, 18, 84], [16, 30, 84], [56, 46, 84]];
