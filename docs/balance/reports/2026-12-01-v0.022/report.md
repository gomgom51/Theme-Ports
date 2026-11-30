# Comparaison d'équilibre : v022

Suite **full**, 2026-11-30 23:53 UTC, 17 min sur 4 cœurs. Mêmes graines pour chaque version : les écarts viennent des changements de code, mais une modification qui touche la suite aléatoire rebat aussi les parties (regarder les médianes et le nombre de graines où l'écart va dans le même sens, pas une graine isolée).

- **v022** : `origin/main` (7fe900c)

## Population d'IA (24 parties × 4 compagnies, 5 ans, victoires coupées)

Multiple = valeur nette finale / valeur nette de départ. Une ligne par version, écart à la référence entre parenthèses.

| Version | Médiane | 10 % les plus bas | 10 % les plus hauts | Faillites | Rachetées | Naufrages | NaN |
|---|---|---|---|---|---|---|---|
| v022 | ×8.4 | ×2.0 | ×34.0 | 0 | 11 | 48 | 0 |

### Par tempérament (médiane des survivantes)

| Tempérament | v022 |
|---|---|
| batisseur | ×15.6 (24) |
| conquerant | ×10.4 (24) |
| ombre | ×3.1 (13) |
| vertueux | ×8.3 (24) |

### Par style (médiane des survivantes, faillites et rachats)

| Style | v022 |
|---|---|
| ferrailleur | ×15.6 (8/10 ; 0 f, 2 r) |
| flambeur | ×8.0 (19/21 ; 0 f, 2 r) |
| geants | ×8.5 (14/16 ; 0 f, 2 r) |
| maison | ×6.4 (17/19 ; 0 f, 2 r) |
| pionnier | ×5.0 (13/13 ; 0 f, 0 r) |
| requin | ×20.7 (14/17 ; 0 f, 3 r) |

### Par catégorie de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | v022 : net / chargé / port / navires |
|---|---|
| Cargo | 2.7 / 65 % / 17 % / 1069 |
| Pétrolier | 4.7 / 46 % / 12 % / 106 |
| Vraquier | 8.4 / 69 % / 19 % / 88 |
| Porte-conteneurs | 2.2 / 66 % / 13 % / 46 |
| Spécialisé | 10.0 / 49 % / 17 % / 13 |
| Gazier | -4.0 / 42 % / 11 % / 3 |

### Par modèle de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | v022 : net / chargé / port / navires |
|---|---|
| caboteur | 2.0 / 63 % / 17 % / 557 |
| cargo_ancien | 2.7 / 65 % / 17 % / 429 |
| polyvalent | 7.0 / 79 % / 14 % / 76 |
| petrolier_ancien | 1.4 / 39 % / 13 % / 62 |
| vraquier_handy | 6.2 / 71 % / 18 % / 38 |
| feeder | 1.9 / 66 % / 13 % / 43 |
| petrolier_mr | 10.8 / 57 % / 10 % / 26 |
| vraquier_supramax | 12.2 / 72 % / 19 % / 25 |
| vraquier_panamax | 9.4 / 64 % / 21 % / 20 |
| chimiquier | 8.3 / 58 % / 9 % / 12 |
| frigorifique | 10.0 / 49 % / 17 % / 13 |
| colis_lourds | 8.4 / 75 % / 15 % / 7 |
| vraquier_capesize | 1.3 / 49 % / 17 % / 5 |
| petrolier_aframax | 13.7 / 57 % / 15 % / 4 |
| gazier | -4.0 / 42 % / 11 % / 3 |
| pc_panamax | 10.2 / 66 % / 20 % / 3 |
| petrolier_suezmax | -1.7 / 38 % / 16 % / 1 |
| petrolier_vlcc | -44.3 / 0 % / 25 % / 1 |

## Stratégies (16 marchés, 5 ans, quatre compagnies spécialisées)

Victoires = marchés où la stratégie finit première. Règle n° 3 : aucune ne doit gagner plus de 60 % des marchés.

| Stratégie | v022 : victoires · médiane |
|---|---|
| cargos | 7/16 · ×35.2 |
| vrac | 8/16 · ×32.8 |
| citernes | 0/16 · ×3.6 |
| lignes | 1/16 · ×16.4 |

## Rentabilité de chaque modèle (un navire seul, marché normal, 2 an(s))

M$ net par an ; « négoce » = rentable seulement en achetant et revendant ; ❌ = non rentable.

| Modèle | v022 |
|---|---|
| caboteur | 2.6 |
| cargo_ancien | 3.1 |
| polyvalent | 11.8 |
| colis_lourds | 9.3 |
| vraquier_handy | 9.1 |
| vraquier_supramax | 13.7 |
| vraquier_panamax | 10.4 |
| vraquier_capesize | 8.2 |
| petrolier_ancien | 2.2 |
| petrolier_mr | 12.6 |
| chimiquier | 12.3 |
| petrolier_aframax | 21.1 |
| petrolier_suezmax | 23.6 |
| petrolier_vlcc | 20.7 |
| petrolier_ulcc | 10.7 |
| gazier | 8.4 |
| methanier | 44.1 |
| feeder | 9.4 |
| pc_panamax | 29.9 |
| pc_geant | 36.3 |
| porte_voitures | 20.5 |
| frigorifique | 16.0 |

## Victoires (16 parties IA, 14 ans max, une compagnie par tempérament)

Cible : une victoire difficile mais atteignable vers dix ans, chaque chemin gagne parfois, aucun toujours.

| Version | Parties gagnées | Médiane (ans) | Avant 10 ans | Par chemin |
|---|---|---|---|---|
| v022 | 10/16 | 10.9 | 4 | reputation 6, legend 4 |

| Graine | v022 |
|---|---|
| 1 | reputation 10.5 a (vertueux) |
| 2 | legend 9.2 a (conquerant) |
| 3 | reputation 10.9 a (vertueux) |
| 4 | reputation 9.3 a (vertueux) |
| 5 | aucune |
| 6 | aucune |
| 7 | aucune |
| 8 | legend 8.6 a (batisseur) |
| 9 | aucune |
| 10 | reputation 11.6 a (vertueux) |
| 11 | reputation 14.0 a (vertueux) |
| 12 | legend 11.6 a (batisseur) |
| 13 | aucune |
| 14 | aucune |
| 15 | legend 7.1 a (conquerant) |
| 16 | reputation 10.9 a (vertueux) |
