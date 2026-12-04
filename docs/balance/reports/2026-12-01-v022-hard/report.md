# Comparaison d'équilibre : v022hard

Suite **full**, 2026-12-01 00:55 UTC, 3 min sur 4 cœurs. Mêmes graines pour chaque version : les écarts viennent des changements de code, mais une modification qui touche la suite aléatoire rebat aussi les parties (regarder les médianes et le nombre de graines où l'écart va dans le même sens, pas une graine isolée).

- **v022hard** : `7fe900c` (7fe900c)

## Population d'IA (24 parties × 4 compagnies, 5 ans, victoires coupées)

Multiple = valeur nette finale / valeur nette de départ. Une ligne par version, écart à la référence entre parenthèses.

| Version | Médiane | 10 % les plus bas | 10 % les plus hauts | Faillites | Rachetées | Naufrages | NaN |
|---|---|---|---|---|---|---|---|
| v022hard | ×12.9 | ×1.6 | ×68.5 | 1 | 22 | 30 | 0 |

### Par tempérament (médiane des survivantes)

| Tempérament | v022hard |
|---|---|
| batisseur | ×17.2 (22) |
| conquerant | ×18.5 (22) |
| ombre | ×5.4 (9) |
| vertueux | ×14.6 (20) |

### Par style (médiane des survivantes, faillites et rachats)

| Style | v022hard |
|---|---|
| ferrailleur | ×68.5 (6/10 ; 1 f, 3 r) |
| flambeur | ×14.2 (16/21 ; 0 f, 5 r) |
| geants | ×38.2 (12/16 ; 0 f, 4 r) |
| maison | ×5.0 (15/19 ; 0 f, 4 r) |
| pionnier | ×14.6 (10/13 ; 0 f, 3 r) |
| requin | ×22.8 (14/17 ; 0 f, 3 r) |

### Par catégorie de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | v022hard : net / chargé / port / navires |
|---|---|
| Cargo | 3.0 / 64 % / 17 % / 931 |
| Pétrolier | 5.1 / 45 % / 12 % / 103 |
| Vraquier | 11.0 / 66 % / 18 % / 73 |
| Porte-conteneurs | 0.9 / 68 % / 14 % / 39 |
| Spécialisé | 18.2 / 47 % / 17 % / 7 |
| Gazier | 5.7 / 44 % / 9 % / 2 |

### Par modèle de navire

Net = gains − dépenses du navire, en M$ par navire-année. Port = part du temps à quai (manutention, attente). Navires = nombre de navires de ce type passés dans les flottes (choix de l'IA).

| Type | v022hard : net / chargé / port / navires |
|---|---|
| caboteur | 2.2 / 62 % / 17 % / 491 |
| cargo_ancien | 3.6 / 66 % / 17 % / 396 |
| petrolier_ancien | 2.3 / 39 % / 13 % / 61 |
| polyvalent | 7.5 / 78 % / 15 % / 35 |
| feeder | 0.1 / 68 % / 13 % / 36 |
| vraquier_handy | 10.0 / 70 % / 18 % / 25 |
| petrolier_mr | 9.0 / 53 % / 10 % / 23 |
| vraquier_supramax | 14.6 / 72 % / 19 % / 25 |
| vraquier_panamax | 9.7 / 58 % / 18 % / 17 |
| chimiquier | 8.6 / 55 % / 10 % / 14 |
| colis_lourds | 9.9 / 74 % / 15 % / 9 |
| vraquier_capesize | 8.4 / 52 % / 18 % / 6 |
| frigorifique | 20.6 / 48 % / 17 % / 6 |
| petrolier_suezmax | 13.6 / 56 % / 16 % / 2 |
| pc_panamax | 18.5 / 62 % / 23 % / 3 |
| porte_voitures | 5.9 / 42 % / 14 % / 1 |
| petrolier_vlcc | 22.3 / 56 % / 15 % / 1 |
| gazier | 5.7 / 44 % / 9 % / 2 |
| petrolier_aframax | 8.3 / 46 % / 25 % / 2 |
