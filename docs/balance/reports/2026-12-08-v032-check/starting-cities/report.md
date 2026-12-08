# Starting cities on v0.032 (2026-12-08)

186 full games (up to 14 years, stopped at the first victory), 64 minutes on 4 cores, played by `../tools/run5.mjs`
and read by `../tools/an5.mjs` (per-city results in `cities.json`; the raw games are too large for the repository).

## Design

Three markets taken from the 32 victory games of the same check, each one a game where the path under test wins from
the original city. The city under test replaces that company's city and keeps its leaning; the three rivals keep
theirs (Rotterdam, Singapore, Houston, Piraeus; if the tested city is one of them, the rival takes the freed city).

| market | seed | leaning of the tested company | original city | tested cities won |
|---|---|---|---|---|
| rep1 | 1 | virtuous | Piraeus | 9 of 62 (42 bought by the conqueror) |
| rep2 | 23 | virtuous | Rotterdam | 19 of 58 |
| dom | 2 | conqueror | Singapore | 14 of 62 |
| shadow | 17 | shadow (the four shadow ports only, in place of rep2) | Singapore | 0 of 4 (3 bankrupt) |

The four seasonal ports are left out (an AI never starts in a port frozen in January). A first design with a fixed
leaning per seed was stopped after 6 minutes: in two of its three markets the tested company was bought whatever its
city. No legend market: legend never wins on v0.032.

## Results

- 28 of 62 cities won at least one of their three games, from every perk family and every port size (0 win: 34
  cities, 1: 17, 2: 8, 3: Dubai, Jeddah, Colón). If all cities were equal about 28 would have no win, 26 one, 8 two
  and 1 three: the spread is real but one city's three games prove little.
- The flag's profit tax is the best single predictor: correlation −0.69 with the mean growth rank (worth after five
  years, ranked inside each market), r² 0.47; adding crew wages, loan rate and port size gives 0.52. By tax band:

  | profit tax | cities | games won | mean growth rank |
  |---|---|---|---|
  | 0 % | 3 | 8 of 9 | 90 % |
  | 3–6 % | 6 | 9 of 18 | 75 % |
  | 8–11 % | 7 | 7 of 21 | 61 % |
  | 12–14 % | 18 | 9 of 54 | 46 % |
  | 15–17 % | 17 | 7 of 51 | 41 % |
  | 18–21 % | 11 | 2 of 33 | 38 % |

  Starting worth does not depend on the flag (correlation 0.05); the gap between cities under 12 % and cities at 15 %
  or more grows with time: ×1.0–1.2 after one year, ×1.7 after three, ×1.9–2.1 after five. In rep1 the conqueror buys
  26 of the 28 cities at 15 % or more and 5 of the 16 under 12 %.
- Worth at year 5 decides most games: the top quarter of a market wins 24 of 47 games, the rest 18 of 135.
- The city explains about a quarter of the growth rank (intraclass correlation 0.26 across the three markets); the
  rest is the market and luck.
- Perks, after the tax is taken out (mean residual of the growth rank): family first +0.13, grade-A goods +0.05,
  national yard +0.03, winter port +0.02, la Mafia −0.01, seafaring nation −0.05, shadow port −0.05, financial hub
  −0.07, tender insider −0.09, green city −0.11 (3 cities). None beyond what three games a city allow. Financial hubs
  win 5 of 8 sole master games. AIs do not use perks the way a player can.
- Shadow ports: a shadow AI at home in Nampo, Novorossiysk or Puerto La Cruz goes bankrupt in year 2.9, 4.1 and 6.8
  with one or two ships and never reaches the blacklist; Bandar Abbas is on the blacklist in year 2.3 and is beaten
  by two months. The same four ports with a conqueror win 3 of 4. Cause not traced (the runner does not record
  seizures or the company's books).

Not a proof of cause for the tax: a paired replay with the taxes squeezed was proposed to the owner.
