# Comparaison d'équilibre : taille

Suite **full**, 2026-12-01 12:14 UTC, 15 min sur 4 cœurs. Mêmes graines pour chaque version : les écarts viennent des changements de code, mais une modification qui touche la suite aléatoire rebat aussi les parties (regarder les médianes et le nombre de graines où l'écart va dans le même sens, pas une graine isolée).

- **taille** : `HEAD` (076b841)

## Population d'IA (24 parties × 4 compagnies, 5 ans, victoires coupées)

Multiple = valeur nette finale / valeur nette de départ. Une ligne par version, écart à la référence entre parenthèses.

| Version | Médiane | 10 % les plus bas | 10 % les plus hauts | Faillites | Rachetées | Naufrages | NaN |
|---|---|---|---|---|---|---|---|
| taille | ×7.3 | ×1.0 | ×37.4 | 1 | 5 | 35 | 0 |

### Par tempérament (médiane des survivantes)

| Tempérament | taille |
|---|---|
| batisseur | ×18.9 (21) |
| conquerant | ×9.3 (24) |
| ombre | ×1.9 (23) |
| vertueux | ×7.9 (22) |

### Par style (médiane des survivantes, faillites et rachats)

| Style | taille |
|---|---|
| ferrailleur | ×21.2 (9/10 ; 0 f, 1 r) |
| flambeur | ×9.3 (21/21 ; 0 f, 0 r) |
| geants | ×7.0 (15/16 ; 0 f, 1 r) |
| maison | ×4.3 (17/19 ; 0 f, 2 r) |
| pionnier | ×6.5 (12/13 ; 0 f, 1 r) |
| requin | ×16.2 (16/17 ; 1 f, 0 r) |

### Par catégorie de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | taille : net / chargé / port / navires |
|---|---|
| Cargo | 2.9 / 64 % / 19 % / 1099 |
| Pétrolier | 4.2 / 46 % / 13 % / 116 |
| Vraquier | 8.6 / 67 % / 18 % / 87 |
| Porte-conteneurs | 3.6 / 64 % / 13 % / 45 |
| Spécialisé | 13.4 / 49 % / 16 % / 13 |
| Gazier | 9.3 / 43 % / 11 % / 3 |

### Par modèle de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | taille : net / chargé / port / navires |
|---|---|
| caboteur | 2.1 / 61 % / 20 % / 564 |
| cargo_ancien | 3.0 / 64 % / 19 % / 461 |
| polyvalent | 7.5 / 80 % / 14 % / 62 |
| petrolier_ancien | 1.2 / 40 % / 14 % / 65 |
| feeder | 2.9 / 64 % / 12 % / 42 |
| vraquier_handy | 8.9 / 71 % / 18 % / 39 |
| petrolier_mr | 10.2 / 57 % / 10 % / 28 |
| vraquier_supramax | 10.4 / 71 % / 20 % / 25 |
| vraquier_panamax | 6.2 / 62 % / 19 % / 18 |
| chimiquier | 7.4 / 57 % / 10 % / 14 |
| frigorifique | 13.4 / 49 % / 16 % / 13 |
| colis_lourds | 5.6 / 69 % / 15 % / 12 |
| vraquier_capesize | 6.7 / 43 % / 15 % / 5 |
| gazier | 9.3 / 43 % / 11 % / 3 |
| petrolier_aframax | 9.1 / 52 % / 19 % / 7 |
| pc_panamax | 23.0 / 63 % / 22 % / 3 |
| petrolier_ulcc | 7.8 / 42 % / 11 % / 1 |
| petrolier_suezmax | 29.1 / 72 % / 12 % / 1 |

## Victoires (16 parties IA, 14 ans max, une compagnie par tempérament)

Cible : une victoire difficile mais atteignable vers dix ans, chaque chemin gagne parfois, aucun toujours.

| Version | Parties gagnées | Médiane (ans) | Avant 10 ans | Par chemin |
|---|---|---|---|---|
| taille | 14/16 | 10.5 | 7 | shadow 4, reputation 4, legend 5, domination 1 |

| Graine | taille |
|---|---|
| 1 | aucune |
| 2 | aucune |
| 3 | shadow 11.3 a (ombre) |
| 4 | reputation 9.8 a (vertueux) |
| 5 | shadow 10.9 a (ombre) |
| 6 | legend 7.4 a (batisseur) |
| 7 | legend 7.7 a (batisseur) |
| 8 | reputation 10.5 a (vertueux) |
| 9 | reputation 11.8 a (vertueux) |
| 10 | shadow 8.7 a (ombre) |
| 11 | reputation 11.5 a (vertueux) |
| 12 | legend 10.6 a (batisseur) |
| 13 | legend 13.9 a (batisseur) |
| 14 | shadow 8.9 a (ombre) |
| 15 | domination 6.9 a (conquerant) |
| 16 | legend 9.9 a (conquerant) |
