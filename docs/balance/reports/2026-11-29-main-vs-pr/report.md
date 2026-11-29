# Comparaison d'équilibre : main / pr

Suite **full**, 2026-11-29 01:01 UTC, 15 min sur 4 cœurs. Mêmes graines pour chaque version : les écarts viennent des changements de code, mais une modification qui touche la suite aléatoire rebat aussi les parties (regarder les médianes et le nombre de graines où l'écart va dans le même sens, pas une graine isolée).

- **main** : `origin/main` (2bbdc5f)
- **pr** : `HEAD` (951a95a)

## Population d'IA (24 parties × 4 compagnies, 5 ans, victoires coupées)

Multiple = valeur nette finale / valeur nette de départ. Une ligne par version, écart à la référence entre parenthèses.

| Version | Médiane | 10 % les plus bas | 10 % les plus hauts | Faillites | Rachetées | Naufrages | NaN |
|---|---|---|---|---|---|---|---|
| main | ×13.5 | ×3.0 | ×33.9 | 1 | 13 | 51 | 0 |
| pr | ×11.8 (-1.7) | ×3.1 (+0.2) | ×45.0 (+11.1) | 0 | 12 | 50 | 0 |

pr contre main, compagnie par compagnie (même graine) : mieux de plus de 5 % pour 46, moins bien pour 40, le reste à ±5 %.

### Par tempérament (médiane des survivantes)

| Tempérament | main | pr |
|---|---|---|
| batisseur | ×18.5 (23) | ×20.3 (24) |
| conquerant | ×15.4 (24) | ×13.8 (24) |
| ombre | ×6.1 (12) | ×6.2 (12) |
| vertueux | ×15.1 (23) | ×14.9 (24) |

### Par style (médiane des survivantes, faillites et rachats)

| Style | main | pr |
|---|---|---|
| aucun | ×13.5 (82/96 ; 1 f, 13 r) | – |
| ferrailleur | – | ×30.7 (7/10 ; 0 f, 3 r) |
| flambeur | – | ×24.3 (18/18 ; 0 f, 0 r) |
| geants | – | ×21.7 (12/17 ; 0 f, 5 r) |
| maison | – | ×6.0 (18/19 ; 0 f, 1 r) |
| pionnier | – | ×9.6 (13/13 ; 0 f, 0 r) |
| requin | – | ×18.3 (16/19 ; 0 f, 3 r) |

### Par catégorie de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | main : net / chargé / port / navires | pr : net / chargé / port / navires |
|---|---|---|
| Cargo | 2.4 / 66 % / 18 % / 1313 | 3.0 (+0.7) / 66 % / 17 % / 1215 |
| Pétrolier | 3.9 / 43 % / 12 % / 121 | 6.5 (+2.5) / 47 % / 12 % / 102 |
| Vraquier | 8.9 / 68 % / 19 % / 93 | 11.0 (+2.1) / 68 % / 19 % / 103 |
| Porte-conteneurs | 0.3 / 59 % / 13 % / 47 | 4.6 (+4.3) / 64 % / 12 % / 60 |
| Spécialisé | 11.2 / 47 % / 17 % / 5 | 11.5 (+0.2) / 45 % / 17 % / 10 |
| Gazier | 13.6 / 45 % / 11 % / 3 | 7.8 (-5.8) / 34 % / 13 % / 1 |

### Par modèle de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | main : net / chargé / port / navires | pr : net / chargé / port / navires |
|---|---|---|
| caboteur | 1.6 / 63 % / 18 % / 651 | 2.3 (+0.7) / 63 % / 18 % / 672 |
| cargo_ancien | 2.6 / 67 % / 17 % / 588 | 3.5 (+1.0) / 67 % / 17 % / 443 |
| polyvalent | 7.5 / 78 % / 14 % / 64 | 6.3 (-1.2) / 79 % / 14 % / 88 |
| petrolier_ancien | 0.9 / 35 % / 12 % / 76 | 1.5 (+0.5) / 40 % / 14 % / 50 |
| feeder | 0.3 / 59 % / 13 % / 47 | 4.5 (+4.2) / 64 % / 12 % / 59 |
| petrolier_mr | 7.7 / 55 % / 10 % / 26 | 12.3 (+4.6) / 55 % / 11 % / 30 |
| vraquier_handy | 8.1 / 70 % / 18 % / 42 | 9.2 (+1.2) / 71 % / 18 % / 46 |
| vraquier_supramax | 10.2 / 69 % / 19 % / 21 | 12.5 (+2.3) / 71 % / 19 % / 27 |
| vraquier_panamax | 10.3 / 67 % / 21 % / 21 | 11.9 (+1.6) / 65 % / 21 % / 23 |
| chimiquier | 9.3 / 58 % / 11 % / 12 | 11.0 (+1.7) / 57 % / 10 % / 14 |
| colis_lourds | -0.2 / 75 % / 14 % / 10 | 6.0 (+6.2) / 75 % / 15 % / 12 |
| vraquier_capesize | 7.3 / 49 % / 20 % / 9 | 15.2 (+7.8) / 53 % / 20 % / 7 |
| frigorifique | 11.2 / 47 % / 17 % / 5 | 11.5 (+0.2) / 45 % / 17 % / 10 |
| gazier | 13.6 / 45 % / 11 % / 3 | 7.8 (-5.8) / 34 % / 13 % / 1 |
| petrolier_aframax | 22.5 / 64 % / 12 % / 4 | 12.8 (-9.7) / 55 % / 12 % / 8 |
| petrolier_vlcc | 10.7 / 54 % / 14 % / 1 | – |
| petrolier_suezmax | 9.6 / 37 % / 13 % / 1 | – |
| petrolier_ulcc | 16.4 / 47 % / 4 % / 1 | – |
| pc_panamax | – | 17.7 / 62 % / 25 % / 1 |

## Stratégies (16 marchés, 5 ans, quatre compagnies spécialisées)

Victoires = marchés où la stratégie finit première. Règle n° 3 : aucune ne doit gagner plus de 60 % des marchés.

| Stratégie | main : victoires · médiane | pr : victoires · médiane |
|---|---|---|
| cargos | 4/16 · ×31.0 | 11/16 · ×43.6 |
| vrac | 6/16 · ×37.4 | 3/16 · ×38.6 |
| citernes | 0/16 · ×5.1 | 0/16 · ×7.6 |
| lignes | 6/16 · ×29.4 | 2/16 · ×35.3 |

## Rentabilité de chaque modèle (un navire seul, marché normal, 2 an(s))

M$ net par an ; « négoce » = rentable seulement en achetant et revendant ; ❌ = non rentable.

| Modèle | main | pr |
|---|---|---|
| caboteur | 3.2 | 3.2 (+0.0) |
| cargo_ancien | 3.6 | 3.6 (+0.0) |
| polyvalent | 9.5 | 9.5 (+0.0) |
| colis_lourds | 10.4 | 10.4 (+0.0) |
| vraquier_handy | 9.3 | 9.3 (+0.0) |
| vraquier_supramax | 13.5 | 13.5 (+0.0) |
| vraquier_panamax | 14.0 | 14.0 (+0.0) |
| vraquier_capesize | 12.0 | 12.0 (+0.0) |
| petrolier_ancien | 0.8 | 0.8 (+0.0) |
| petrolier_mr | 9.9 | 9.9 (+0.0) |
| chimiquier | 11.8 | 11.8 (+0.0) |
| petrolier_aframax | 24.7 | 24.7 (+0.0) |
| petrolier_suezmax | 25.2 | 25.2 (+0.0) |
| petrolier_vlcc | 37.1 | 37.1 (+0.0) |
| petrolier_ulcc | 13.0 | 13.0 (+0.0) |
| gazier | 11.2 | 11.2 (+0.0) |
| methanier | 47.3 | 47.3 (+0.0) |
| feeder | 9.8 | 9.8 (+0.0) |
| pc_panamax | 30.6 | 30.6 (+0.0) |
| pc_geant | 46.8 | 46.8 (+0.0) |
| porte_voitures | 18.5 | 18.5 (+0.0) |
| frigorifique | 17.3 | 17.3 (+0.0) |
