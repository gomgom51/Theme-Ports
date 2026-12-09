# Comparaison d'équilibre : v032

Suite **full**, 2026-12-08 17:08 UTC, 15 min sur 4 cœurs. Mêmes graines pour chaque version : les écarts viennent des changements de code, mais une modification qui touche la suite aléatoire rebat aussi les parties (regarder les médianes et le nombre de graines où l'écart va dans le même sens, pas une graine isolée).

- **v032** : `origin/main` (6346d94)

## Population d'IA (24 parties × 4 compagnies, 5 ans, victoires coupées)

Multiple = valeur nette finale / valeur nette de départ. Une ligne par version, écart à la référence entre parenthèses.

| Version | Médiane | 10 % les plus bas | 10 % les plus hauts | Faillites | Rachetées | Naufrages | NaN |
|---|---|---|---|---|---|---|---|
| v032 | ×9.7 | ×2.5 | ×39.2 | 4 | 4 | 47 | 0 |

### Par tempérament (médiane des survivantes)

| Tempérament | v032 |
|---|---|
| batisseur | ×23.5 (22) |
| conquerant | ×12.9 (24) |
| ombre | ×3.9 (19) |
| vertueux | ×9.4 (23) |

### Par style (médiane des survivantes, faillites et rachats)

| Style | v032 |
|---|---|
| ferrailleur | ×29.5 (8/10 ; 1 f, 1 r) |
| flambeur | ×9.4 (20/21 ; 0 f, 1 r) |
| geants | ×12.8 (15/16 ; 1 f, 0 r) |
| maison | ×5.3 (16/19 ; 1 f, 2 r) |
| pionnier | ×10.3 (13/13 ; 0 f, 0 r) |
| requin | ×16.5 (16/17 ; 1 f, 0 r) |

### Par catégorie de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | v032 : net / chargé / port / navires |
|---|---|
| Cargo | 3.1 / 66 % / 17 % / 1170 |
| Pétrolier | 5.0 / 47 % / 11 % / 135 |
| Vraquier | 8.9 / 69 % / 18 % / 88 |
| Porte-conteneurs | 2.4 / 67 % / 12 % / 45 |
| Spécialisé | 9.5 / 39 % / 17 % / 9 |
| Gazier | 9.7 / 48 % / 9 % / 3 |

### Par modèle de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | v032 : net / chargé / port / navires |
|---|---|
| caboteur | 2.5 / 64 % / 18 % / 611 |
| cargo_ancien | 3.1 / 67 % / 17 % / 465 |
| polyvalent | 7.2 / 78 % / 15 % / 82 |
| petrolier_ancien | 1.2 / 40 % / 13 % / 75 |
| petrolier_mr | 10.5 / 55 % / 10 % / 39 |
| feeder | 2.1 / 67 % / 12 % / 43 |
| vraquier_handy | 8.0 / 70 % / 16 % / 36 |
| vraquier_supramax | 9.3 / 71 % / 19 % / 27 |
| vraquier_panamax | 10.5 / 65 % / 19 % / 21 |
| chimiquier | 7.9 / 59 % / 10 % / 15 |
| colis_lourds | 3.7 / 68 % / 16 % / 12 |
| frigorifique | 9.5 / 39 % / 17 % / 9 |
| vraquier_capesize | 5.8 / 49 % / 22 % / 4 |
| gazier | 9.7 / 48 % / 9 % / 3 |
| petrolier_suezmax | 11.5 / 50 % / 13 % / 2 |
| pc_panamax | 18.1 / 72 % / 23 % / 1 |
| petrolier_ulcc | -19.0 / 31 % / 21 % / 2 |
| pc_geant | 3.2 / 52 % / 23 % / 1 |
| petrolier_vlcc | 34.8 / 62 % / 17 % / 1 |
| petrolier_aframax | 17.5 / 49 % / 14 % / 1 |

## Stratégies (16 marchés, 5 ans, quatre compagnies spécialisées)

Victoires = marchés où la stratégie finit première. Règle n° 3 : aucune ne doit gagner plus de 60 % des marchés.

| Stratégie | v032 : victoires · médiane |
|---|---|
| cargos | 9/16 · ×44.6 |
| vrac | 3/16 · ×32.2 |
| citernes | 0/16 · ×5.1 |
| lignes | 4/16 · ×20.2 |

## Rentabilité de chaque modèle (un navire seul, marché normal, 2 an(s))

M$ net par an ; « négoce » = rentable seulement en achetant et revendant ; ❌ = non rentable.

| Modèle | v032 |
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
