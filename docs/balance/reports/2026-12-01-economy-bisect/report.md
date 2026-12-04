# Comparaison d'équilibre : v014 / v015 / v016 / v019

Suite **full**, 2026-12-01 00:50 UTC, 16 min sur 4 cœurs. Mêmes graines pour chaque version : les écarts viennent des changements de code, mais une modification qui touche la suite aléatoire rebat aussi les parties (regarder les médianes et le nombre de graines où l'écart va dans le même sens, pas une graine isolée).

- **v014** : `74f4a6b` (74f4a6b)
- **v015** : `67e21b6` (67e21b6)
- **v016** : `ffeb263` (ffeb263)
- **v019** : `9395d89` (9395d89)

## Population d'IA (24 parties × 4 compagnies, 5 ans, victoires coupées)

Multiple = valeur nette finale / valeur nette de départ. Une ligne par version, écart à la référence entre parenthèses.

| Version | Médiane | 10 % les plus bas | 10 % les plus hauts | Faillites | Rachetées | Naufrages | NaN |
|---|---|---|---|---|---|---|---|
| v014 | ×11.8 | ×3.1 | ×45.0 | 0 | 12 | 50 | 0 |
| v015 | ×11.8 (+0.0) | ×3.1 (+0.0) | ×45.0 (+0.0) | 0 | 12 | 50 | 0 |
| v016 | ×8.2 (-3.6) | ×2.1 (-1.0) | ×34.3 (-10.7) | 1 | 13 | 33 | 0 |
| v019 | ×8.5 (-3.3) | ×2.0 (-1.1) | ×28.1 (-16.9) | 0 | 13 | 36 | 0 |

v015 contre v014, compagnie par compagnie (même graine) : mieux de plus de 5 % pour 1, moins bien pour 0, le reste à ±5 %.

v016 contre v014, compagnie par compagnie (même graine) : mieux de plus de 5 % pour 33, moins bien pour 57, le reste à ±5 %.

v019 contre v014, compagnie par compagnie (même graine) : mieux de plus de 5 % pour 29, moins bien pour 57, le reste à ±5 %.

### Par tempérament (médiane des survivantes)

| Tempérament | v014 | v015 | v016 | v019 |
|---|---|---|---|---|
| batisseur | ×20.3 (24) | ×20.3 (24) | ×9.3 (23) | ×13.5 (24) |
| conquerant | ×13.8 (24) | ×13.8 (24) | ×11.3 (24) | ×6.8 (24) |
| ombre | ×6.2 (12) | ×6.2 (12) | ×3.2 (11) | ×5.1 (11) |
| vertueux | ×14.9 (24) | ×14.9 (24) | ×7.2 (24) | ×9.7 (24) |

### Par style (médiane des survivantes, faillites et rachats)

| Style | v014 | v015 | v016 | v019 |
|---|---|---|---|---|
| ferrailleur | ×30.7 (7/10 ; 0 f, 3 r) | ×30.7 (7/10 ; 0 f, 3 r) | ×9.2 (7/10 ; 0 f, 3 r) | ×23.3 (8/10 ; 0 f, 2 r) |
| flambeur | ×24.3 (18/18 ; 0 f, 0 r) | ×24.3 (18/18 ; 0 f, 0 r) | ×12.9 (16/18 ; 0 f, 2 r) | ×18.0 (17/18 ; 0 f, 1 r) |
| geants | ×21.7 (12/17 ; 0 f, 5 r) | ×21.7 (12/17 ; 0 f, 5 r) | ×15.2 (12/17 ; 0 f, 5 r) | ×8.4 (13/17 ; 0 f, 4 r) |
| maison | ×6.0 (18/19 ; 0 f, 1 r) | ×6.0 (18/19 ; 0 f, 1 r) | ×3.2 (19/19 ; 0 f, 0 r) | ×6.0 (18/19 ; 0 f, 1 r) |
| pionnier | ×9.6 (13/13 ; 0 f, 0 r) | ×9.6 (13/13 ; 0 f, 0 r) | ×7.2 (13/13 ; 0 f, 0 r) | ×11.0 (13/13 ; 0 f, 0 r) |
| requin | ×18.3 (16/19 ; 0 f, 3 r) | ×18.3 (16/19 ; 0 f, 3 r) | ×19.2 (15/19 ; 1 f, 3 r) | ×13.4 (14/19 ; 0 f, 5 r) |

### Par catégorie de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | v014 : net / chargé / port / navires | v015 : net / chargé / port / navires | v016 : net / chargé / port / navires | v019 : net / chargé / port / navires |
|---|---|---|---|---|
| Cargo | 3.0 / 66 % / 17 % / 1215 | 3.0 (+0.0) / 66 % / 17 % / 1215 | 2.5 (-0.6) / 64 % / 17 % / 1069 | 2.6 (-0.5) / 64 % / 18 % / 1046 |
| Pétrolier | 6.5 / 47 % / 12 % / 102 | 6.5 (+0.0) / 47 % / 12 % / 102 | 4.0 (-2.5) / 45 % / 11 % / 91 | 4.2 (-2.3) / 45 % / 12 % / 103 |
| Vraquier | 11.0 / 68 % / 19 % / 103 | 11.0 (+0.0) / 68 % / 19 % / 103 | 8.2 (-2.9) / 68 % / 19 % / 83 | 7.3 (-3.7) / 68 % / 19 % / 86 |
| Porte-conteneurs | 4.6 / 64 % / 12 % / 60 | 4.6 (+0.0) / 64 % / 12 % / 60 | 7.1 (+2.5) / 68 % / 13 % / 31 | 4.3 (-0.3) / 64 % / 13 % / 40 |
| Spécialisé | 11.5 / 45 % / 17 % / 10 | 11.5 (+0.0) / 45 % / 17 % / 10 | 18.7 (+7.2) / 45 % / 16 % / 8 | 11.8 (+0.3) / 49 % / 16 % / 16 |
| Gazier | 7.8 / 34 % / 13 % / 1 | 7.8 (+0.0) / 34 % / 13 % / 1 | 8.5 (+0.7) / 38 % / 11 % / 2 | 11.3 (+3.5) / 34 % / 14 % / 4 |

### Par modèle de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | v014 : net / chargé / port / navires | v015 : net / chargé / port / navires | v016 : net / chargé / port / navires | v019 : net / chargé / port / navires |
|---|---|---|---|---|
| caboteur | 2.3 / 63 % / 18 % / 672 | 2.3 (+0.0) / 63 % / 18 % / 672 | 1.7 (-0.6) / 61 % / 17 % / 577 | 1.9 (-0.3) / 61 % / 18 % / 554 |
| cargo_ancien | 3.5 / 67 % / 17 % / 443 | 3.5 (+0.0) / 67 % / 17 % / 443 | 3.0 (-0.6) / 65 % / 18 % / 415 | 2.7 (-0.8) / 64 % / 18 % / 430 |
| polyvalent | 6.3 / 79 % / 14 % / 88 | 6.3 (+0.0) / 79 % / 14 % / 88 | 5.4 (-0.9) / 78 % / 13 % / 64 | 6.0 (-0.3) / 78 % / 14 % / 59 |
| petrolier_ancien | 1.5 / 40 % / 14 % / 50 | 1.5 (+0.0) / 40 % / 14 % / 50 | 0.4 (-1.1) / 38 % / 12 % / 51 | 2.4 (+0.9) / 40 % / 13 % / 58 |
| feeder | 4.5 / 64 % / 12 % / 59 | 4.5 (+0.0) / 64 % / 12 % / 59 | 5.9 (+1.4) / 68 % / 13 % / 28 | 3.7 (-0.8) / 64 % / 12 % / 38 |
| vraquier_handy | 9.2 / 71 % / 18 % / 46 | 9.2 (+0.0) / 71 % / 18 % / 46 | 7.3 (-1.9) / 71 % / 18 % / 34 | 7.3 (-1.9) / 69 % / 18 % / 36 |
| petrolier_mr | 12.3 / 55 % / 11 % / 30 | 12.3 (+0.0) / 55 % / 11 % / 30 | 8.5 (-3.8) / 53 % / 10 % / 21 | 8.5 (-3.8) / 55 % / 11 % / 26 |
| vraquier_supramax | 12.5 / 71 % / 19 % / 27 | 12.5 (+0.0) / 71 % / 19 % / 27 | 10.1 (-2.4) / 69 % / 20 % / 30 | 7.8 (-4.7) / 71 % / 19 % / 27 |
| vraquier_panamax | 11.9 / 65 % / 21 % / 23 | 11.9 (+0.0) / 65 % / 21 % / 23 | 6.2 (-5.8) / 59 % / 20 % / 16 | 8.5 (-3.4) / 66 % / 21 % / 18 |
| chimiquier | 11.0 / 57 % / 10 % / 14 | 11.0 (+0.0) / 57 % / 10 % / 14 | 9.3 (-1.7) / 58 % / 9 % / 16 | 3.4 (-7.6) / 45 % / 10 % / 13 |
| colis_lourds | 6.0 / 75 % / 15 % / 12 | 6.0 (+0.0) / 75 % / 15 % / 12 | 2.1 (-3.9) / 74 % / 15 % / 13 | 3.0 (-3.0) / 73 % / 13 % / 3 |
| vraquier_capesize | 15.2 / 53 % / 20 % / 7 | 15.2 (+0.0) / 53 % / 20 % / 7 | 8.2 (-7.0) / 49 % / 17 % / 3 | -1.4 (-16.5) / 46 % / 18 % / 5 |
| frigorifique | 11.5 / 45 % / 17 % / 10 | 11.5 (+0.0) / 45 % / 17 % / 10 | 18.7 (+7.2) / 45 % / 16 % / 8 | 11.8 (+0.3) / 49 % / 16 % / 16 |
| petrolier_aframax | 12.8 / 55 % / 12 % / 8 | 12.8 (+0.0) / 55 % / 12 % / 8 | 22.7 (+10.0) / 48 % / 12 % / 3 | 4.4 (-8.3) / 44 % / 12 % / 2 |
| gazier | 7.8 / 34 % / 13 % / 1 | 7.8 (+0.0) / 34 % / 13 % / 1 | 8.5 (+0.7) / 38 % / 11 % / 2 | -0.1 (-7.9) / 32 % / 14 % / 3 |
| pc_panamax | 17.7 / 62 % / 25 % / 1 | 17.7 (+0.0) / 62 % / 25 % / 1 | 29.1 (+11.4) / 64 % / 19 % / 3 | 19.4 (+1.8) / 61 % / 23 % / 2 |
| petrolier_suezmax | – | – | – | -1.2 / 44 % / 12 % / 2 |
| methanier | – | – | – | 28.2 / 37 % / 14 % / 1 |
| petrolier_vlcc | – | – | – | -25.3 / 4 % / 24 % / 2 |
