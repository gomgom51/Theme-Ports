# Comparaison d'équilibre : before / slices

Suite **full**, 2026-12-01 08:00 UTC, 30 min sur 4 cœurs. Mêmes graines pour chaque version : les écarts viennent des changements de code, mais une modification qui touche la suite aléatoire rebat aussi les parties (regarder les médianes et le nombre de graines où l'écart va dans le même sens, pas une graine isolée).

- **before** : `19576d9` (19576d9)
- **slices** : `e03c500` (e03c500)

## Population d'IA (24 parties × 4 compagnies, 5 ans, victoires coupées)

Multiple = valeur nette finale / valeur nette de départ. Une ligne par version, écart à la référence entre parenthèses.

| Version | Médiane | 10 % les plus bas | 10 % les plus hauts | Faillites | Rachetées | Naufrages | NaN |
|---|---|---|---|---|---|---|---|
| before | ×11.3 | ×2.4 | ×38.9 | 1 | 21 | 47 | 0 |
| slices | ×8.2 (-3.1) | ×1.4 (-1.0) | ×41.8 (+3.0) | 1 | 11 | 44 | 0 |

slices contre before, compagnie par compagnie (même graine) : mieux de plus de 5 % pour 23, moins bien pour 34, le reste à ±5 %.

### Par tempérament (médiane des survivantes)

| Tempérament | before | slices |
|---|---|---|
| batisseur | ×13.9 (21) | ×14.5 (22) |
| conquerant | ×18.4 (24) | ×17.5 (24) |
| ombre | ×3.6 (7) | ×1.4 (15) |
| vertueux | ×8.2 (22) | ×6.4 (23) |

### Par style (médiane des survivantes, faillites et rachats)

| Style | before | slices |
|---|---|---|
| ferrailleur | ×23.4 (6/10 ; 0 f, 4 r) | ×7.4 (7/10 ; 0 f, 3 r) |
| flambeur | ×14.4 (17/21 ; 0 f, 4 r) | ×14.1 (17/21 ; 1 f, 3 r) |
| geants | ×14.2 (11/16 ; 0 f, 5 r) | ×12.8 (15/16 ; 0 f, 1 r) |
| maison | ×2.8 (15/19 ; 0 f, 4 r) | ×3.5 (17/19 ; 0 f, 2 r) |
| pionnier | ×5.7 (12/13 ; 0 f, 1 r) | ×5.8 (12/13 ; 0 f, 1 r) |
| requin | ×21.0 (13/17 ; 1 f, 3 r) | ×17.6 (16/17 ; 0 f, 1 r) |

### Par catégorie de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | before : net / chargé / port / navires | slices : net / chargé / port / navires |
|---|---|---|
| Cargo | 2.9 / 66 % / 18 % / 1107 | 2.8 (-0.1) / 65 % / 18 % / 1094 |
| Pétrolier | 5.4 / 45 % / 13 % / 85 | 5.8 (+0.4) / 46 % / 13 % / 100 |
| Vraquier | 10.9 / 69 % / 19 % / 94 | 9.8 (-1.1) / 69 % / 19 % / 93 |
| Porte-conteneurs | 1.0 / 66 % / 13 % / 34 | 5.5 (+4.5) / 69 % / 12 % / 45 |
| Gazier | 25.8 / 40 % / 12 % / 5 | 37.9 (+12.2) / 40 % / 13 % / 2 |
| Spécialisé | 15.0 / 49 % / 17 % / 4 | 8.2 (-6.7) / 45 % / 17 % / 9 |

### Par modèle de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | before : net / chargé / port / navires | slices : net / chargé / port / navires |
|---|---|---|
| caboteur | 2.1 / 62 % / 18 % / 576 | 2.1 (+0.0) / 62 % / 18 % / 575 |
| cargo_ancien | 3.1 / 67 % / 18 % / 447 | 3.0 (-0.1) / 66 % / 18 % / 432 |
| polyvalent | 7.1 / 80 % / 13 % / 74 | 6.0 (-1.1) / 80 % / 13 % / 72 |
| petrolier_ancien | 0.7 / 37 % / 13 % / 49 | 0.5 (-0.2) / 36 % / 12 % / 53 |
| petrolier_mr | 10.4 / 55 % / 10 % / 22 | 10.5 (+0.1) / 58 % / 10 % / 23 |
| vraquier_supramax | 12.0 / 71 % / 19 % / 36 | 10.8 (-1.2) / 72 % / 19 % / 33 |
| vraquier_handy | 10.0 / 72 % / 17 % / 30 | 8.7 (-1.3) / 72 % / 17 % / 30 |
| feeder | 0.1 / 66 % / 12 % / 32 | 5.4 (+5.2) / 69 % / 12 % / 43 |
| vraquier_panamax | 11.3 / 66 % / 20 % / 18 | 10.5 (-0.7) / 64 % / 21 % / 22 |
| chimiquier | 8.6 / 47 % / 27 % / 9 | 6.5 (-2.1) / 48 % / 21 % / 15 |
| colis_lourds | 0.9 / 75 % / 15 % / 10 | 3.6 (+2.7) / 76 % / 15 % / 15 |
| vraquier_capesize | 7.7 / 45 % / 23 % / 10 | 7.5 (-0.2) / 43 % / 26 % / 8 |
| frigorifique | 15.0 / 49 % / 17 % / 4 | 8.2 (-6.7) / 45 % / 17 % / 9 |
| gazier | 6.1 / 44 % / 11 % / 4 | 11.5 (+5.4) / 47 % / 10 % / 1 |
| petrolier_aframax | 20.9 / 53 % / 12 % / 3 | 20.6 (-0.3) / 48 % / 13 % / 5 |
| pc_panamax | 20.8 / 63 % / 23 % / 2 | 12.7 (-8.2) / 64 % / 24 % / 2 |
| petrolier_suezmax | 23.2 / 63 % / 13 % / 2 | 25.7 (+2.5) / 60 % / 12 % / 3 |
| methanier | 88.7 / 27 % / 17 % / 1 | 73.6 (-15.0) / 30 % / 16 % / 1 |
| petrolier_vlcc | – | 18.5 / 68 % / 11 % / 1 |

## Victoires (16 parties IA, 14 ans max, une compagnie par tempérament)

Cible : une victoire difficile mais atteignable vers dix ans, chaque chemin gagne parfois, aucun toujours.

| Version | Parties gagnées | Médiane (ans) | Avant 10 ans | Par chemin |
|---|---|---|---|---|
| before | 5/16 | 9.8 | 3 | shadow 1, reputation 2, legend 1, domination 1 |
| slices | 12/16 | 11.6 | 3 | reputation 5, domination 1, shadow 5, legend 1 |

| Graine | before | slices |
|---|---|---|
| 1 | aucune | reputation 11.6 a (vertueux) |
| 2 | aucune | domination 11.8 a (conquerant) |
| 3 | aucune | shadow 13.7 a (ombre) |
| 4 | aucune | reputation 11.4 a (vertueux) |
| 5 | shadow 9.8 a (ombre) | shadow 9.8 a (ombre) |
| 6 | aucune | aucune |
| 7 | aucune | shadow 10.8 a (ombre) |
| 8 | reputation 11.9 a (vertueux) | reputation 10.9 a (vertueux) |
| 9 | aucune | reputation 11.6 a (vertueux) |
| 10 | aucune | shadow 9.5 a (ombre) |
| 11 | aucune | aucune |
| 12 | legend 9.7 a (batisseur) | legend 12.8 a (batisseur) |
| 13 | aucune | aucune |
| 14 | aucune | shadow 9.7 a (ombre) |
| 15 | domination 4.5 a (conquerant) | aucune |
| 16 | reputation 12.5 a (vertueux) | reputation 12.5 a (vertueux) |
