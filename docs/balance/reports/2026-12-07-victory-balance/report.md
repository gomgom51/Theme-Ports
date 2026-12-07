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
