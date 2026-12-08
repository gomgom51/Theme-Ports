# Comparaison d'équilibre : oh

Suite **full**, 2026-12-08 17:31 UTC, 14 min sur 2 cœurs. Mêmes graines pour chaque version : les écarts viennent des changements de code, mais une modification qui touche la suite aléatoire rebat aussi les parties (regarder les médianes et le nombre de graines où l'écart va dans le même sens, pas une graine isolée).

- **oh** : `31bd4a7` (31bd4a7)

## Population d'IA (24 parties × 4 compagnies, 5 ans, victoires coupées)

Multiple = valeur nette finale / valeur nette de départ. Une ligne par version, écart à la référence entre parenthèses.

| Version | Médiane | 10 % les plus bas | 10 % les plus hauts | Faillites | Rachetées | Naufrages | NaN |
|---|---|---|---|---|---|---|---|
| oh | ×9.0 | ×2.5 | ×33.1 | 4 | 3 | 28 | 0 |

### Par tempérament (médiane des survivantes)

| Tempérament | oh |
|---|---|
| batisseur | ×15.4 (22) |
| conquerant | ×12.0 (24) |
| ombre | ×3.8 (19) |
| vertueux | ×11.7 (24) |

### Par style (médiane des survivantes, faillites et rachats)

| Style | oh |
|---|---|
| ferrailleur | ×9.9 (8/10 ; 1 f, 1 r) |
| flambeur | ×7.3 (21/21 ; 0 f, 0 r) |
| geants | ×9.0 (15/16 ; 1 f, 0 r) |
| maison | ×8.0 (16/19 ; 1 f, 2 r) |
| pionnier | ×7.2 (13/13 ; 0 f, 0 r) |
| requin | ×12.3 (16/17 ; 1 f, 0 r) |

### Par catégorie de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | oh : net / chargé / port / navires |
|---|---|
| Cargo | 3.1 / 66 % / 17 % / 1046 |
| Pétrolier | 6.1 / 48 % / 12 % / 141 |
| Vraquier | 9.7 / 68 % / 18 % / 127 |
| Porte-conteneurs | 1.1 / 66 % / 13 % / 54 |
| Gazier | -1.0 / 38 % / 12 % / 4 |
| Spécialisé | 7.1 / 44 % / 14 % / 3 |

### Par modèle de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | oh : net / chargé / port / navires |
|---|---|
| caboteur | 2.5 / 64 % / 17 % / 575 |
| cargo_ancien | 2.9 / 65 % / 17 % / 389 |
| polyvalent | 7.6 / 79 % / 13 % / 71 |
| petrolier_ancien | 1.2 / 42 % / 13 % / 78 |
| petrolier_mr | 10.9 / 55 % / 10 % / 35 |
| vraquier_handy | 8.2 / 71 % / 16 % / 52 |
| feeder | 0.1 / 66 % / 12 % / 51 |
| vraquier_supramax | 12.0 / 72 % / 19 % / 35 |
| vraquier_panamax | 10.3 / 63 % / 19 % / 31 |
| chimiquier | 8.1 / 58 % / 9 % / 19 |
| colis_lourds | 6.2 / 62 % / 13 % / 11 |
| vraquier_capesize | 5.4 / 48 % / 21 % / 9 |
| petrolier_suezmax | 25.1 / 54 % / 16 % / 4 |
| petrolier_aframax | 25.7 / 59 % / 13 % / 4 |
| pc_panamax | 22.0 / 58 % / 19 % / 3 |
| gazier | -1.0 / 38 % / 12 % / 4 |
| frigorifique | 7.1 / 44 % / 14 % / 3 |
| petrolier_vlcc | 15.4 / 54 % / 13 % / 1 |

## Stratégies (16 marchés, 5 ans, quatre compagnies spécialisées)

Victoires = marchés où la stratégie finit première. Règle n° 3 : aucune ne doit gagner plus de 60 % des marchés.

| Stratégie | oh : victoires · médiane |
|---|---|
| cargos | 3/16 · ×30.5 |
| vrac | 9/16 · ×40.9 |
| citernes | 0/16 · ×11.0 |
| lignes | 4/16 · ×33.8 |

## Rentabilité de chaque modèle (un navire seul, marché normal, 2 an(s))

M$ net par an ; « négoce » = rentable seulement en achetant et revendant ; ❌ = non rentable.

| Modèle | oh |
|---|---|
| caboteur | 2.5 |
| cargo_ancien | 3.0 |
| polyvalent | 9.3 |
| colis_lourds | 10.5 |
| vraquier_handy | 8.5 |
| vraquier_supramax | 14.4 |
| vraquier_panamax | 15.4 |
| vraquier_capesize | 10.3 |
| petrolier_ancien | 2.9 |
| petrolier_mr | 10.1 |
| chimiquier | 12.7 |
| petrolier_aframax | 21.7 |
| petrolier_suezmax | 19.8 |
| petrolier_vlcc | 15.9 |
| petrolier_ulcc | 7.9 |
| gazier | 9.8 |
| methanier | 40.2 |
| feeder | 7.4 |
| pc_panamax | 23.1 |
| pc_geant | 47.4 |
| porte_voitures | 25.3 |
| frigorifique | 13.0 |
