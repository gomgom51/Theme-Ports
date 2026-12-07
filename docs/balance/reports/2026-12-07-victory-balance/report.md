# Comparaison d'équilibre : main / hold / both

Suite **full**, 2026-12-07 15:35 UTC, 31 min sur 4 cœurs. Mêmes graines pour chaque version : les écarts viennent des changements de code, mais une modification qui touche la suite aléatoire rebat aussi les parties (regarder les médianes et le nombre de graines où l'écart va dans le même sens, pas une graine isolée).

- **main** : `origin/main` (10a0109)
- **hold** : `vb-hold` (aee3f6a)
- **both** : `vb-both` (06d9b59)


## Victoires (16 parties IA, 14 ans max, une compagnie par tempérament)

Cible : une victoire difficile mais atteignable vers dix ans, chaque chemin gagne parfois, aucun toujours.

| Version | Parties gagnées | Médiane (ans) | Avant 10 ans | Par chemin |
|---|---|---|---|---|
| main | 13/16 | 9.4 | 8 | domination 4, reputation 6, shadow 1, legend 2 |
| hold | 16/16 | 9.3 | 10 | domination 6, reputation 6, shadow 2, legend 2 |
| both | 16/16 | 9.4 | 10 | domination 6, reputation 6, shadow 2, legend 2 |

| Graine | main | hold | both |
|---|---|---|---|
| 1 | domination 6.5 a (conquerant) | domination 8.5 a (conquerant) | domination 8.5 a (conquerant) |
| 2 | domination 7.8 a (conquerant) | domination 8.9 a (conquerant) | domination 9.4 a (conquerant) |
| 3 | reputation 12.8 a (vertueux) | reputation 13.6 a (vertueux) | reputation 13.6 a (vertueux) |
| 4 | reputation 8.8 a (vertueux) | reputation 8.8 a (vertueux) | reputation 8.8 a (vertueux) |
| 5 | shadow 9.4 a (ombre) | shadow 9.4 a (ombre) | shadow 9.4 a (ombre) |
| 6 | domination 7.7 a (conquerant) | domination 7.1 a (conquerant) | domination 7.9 a (conquerant) |
| 7 | aucune | legend 13.3 a (batisseur) | legend 13.3 a (batisseur) |
| 8 | legend 11.1 a (batisseur) | reputation 11.8 a (vertueux) | reputation 11.8 a (vertueux) |
| 9 | aucune | reputation 9.1 a (vertueux) | reputation 9.1 a (vertueux) |
| 10 | reputation 13.4 a (vertueux) | reputation 8.1 a (vertueux) | reputation 8.1 a (vertueux) |
| 11 | reputation 10.2 a (vertueux) | domination 7.4 a (conquerant) | domination 7.4 a (conquerant) |
| 12 | domination 9.8 a (conquerant) | domination 10.1 a (conquerant) | domination 10.1 a (conquerant) |
| 13 | reputation 10.3 a (vertueux) | shadow 11.8 a (ombre) | shadow 11.8 a (ombre) |
| 14 | legend 7.2 a (batisseur) | legend 10.4 a (batisseur) | legend 10.4 a (batisseur) |
| 15 | aucune | domination 6.9 a (conquerant) | domination 6.9 a (conquerant) |
| 16 | reputation 9.3 a (vertueux) | reputation 9.3 a (vertueux) | reputation 9.3 a (vertueux) |


## Suite du même jour : chaque correctif seul, puis « un seul compte à rebours »

Mêmes 16 graines, victoires seules (`--only vic`). Versions locales (étiquettes `vb-*`, non poussées sauf `hold` et `both`) :
`holdonly` = tenue 36 mois seule ; `deedsonly` = +3 de cible de confiance par haut fait seul ; `timer` = `hold` + tenue
48 mois, plus de victoire immédiate tant qu'un concurrent (liste noire comprise) est en jeu, un rachat par an.

| Version | Parties gagnées | Médiane (ans) | Avant 8 ans | 8 à 10 ans | Par chemin |
|---|---|---|---|---|---|
| main | 13/16 | 9.4 | 4 | 4 | domination 4 (6.5–9.8), reputation 6 (8.8–13.4), shadow 1, legend 2 |
| holdonly | 13/16 | 9.4 | 3 | 5 | domination 4 (6.5–9.8), reputation 6, shadow 1, legend 2 |
| deedsonly | 16/16 | 9.2 | 4 | 6 | domination 6 (5.9–10.1), reputation 6 (8.1–13.6), shadow 2, legend 2 |
| hold | 16/16 | 9.2 | 3 | 7 | domination 6 (6.9–10.1), reputation 6, shadow 2, legend 2 |
| both | 16/16 | 9.4 | 3 | 7 | domination 6 (6.9–10.1), reputation 6, shadow 2, legend 2 |
| timer | 16/16 | 9.5 | 2 | 8 | domination 4 (8.9–12.6), reputation 6, shadow 2, legend 4 (dont 2 par la conquérante, 7.1 et 7.7) |

Lecture : la tenue seule ne change presque rien (trois des quatre victoires de `main` viennent du raccourci : la rivale
de l'ombre sur la liste noire ne compte pas, le deuxième rachat ne laisse « aucun concurrent en course » et la partie
s'arrête). Le bonus des hauts faits termine toutes les parties et avance la réputation d'environ un an ; la conquérante
gagne 6 parties au lieu de 4 dans toutes les versions qui le portent (16 graines ne disent pas si c'est le bonus ou le
hasard). Avec un seul compte à rebours, ses victoires passent de 6,5–9,8 ans à 7,1–12,6 ans.

## Parties ciblées (méthode du test « route la plus rapide », 12 ans, graines 1 à 4)

Une compagnie concentrée sur une seule victoire contre trois concurrentes normales (script `focus.mjs` du fil de
playtest ; résultats bruts dans les fichiers du projet, `balance/victory-balance-2026-12-07/focused/`).

| Seul maître à bord (32 parties) | Gagnées | Plus rapide | Médiane | Avant 8 ans |
|---|---|---|---|---|
| main (v0.029, playtest) | 17 | 5.2 | 6.7 | 16 |
| hold (36 mois) | 17 | 5.1 | 7.3 | 10 |
| both (36 mois, un rachat tous les deux ans) | 17 | 6.1 | 7.5 | 10 |
| timer (48 mois, sans raccourci) | 17 | 5.8 | 8.5 | 3 (les trois concurrentes éliminées : plus personne) |

Réputation (28 parties) : `main` 0 gagnée (confiance arrêtée vers 84–90) ; `both` 7 gagnées entre 8,6 et 11,8 ans
(médiane 10,5), confiance à 98–100 une fois les hauts faits obtenus ; 11 compagnies rachetées par la conquérante (8 à 9 sur `main`).
