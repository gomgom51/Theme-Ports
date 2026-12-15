# « Maître des mers » — first victory run (2026-12-15)

Owner's go: card "Build as proposed" (one victory run of about 40 minutes to check 8 of 16). PR #255.

**Setup.** 16 AI-only games (seeds 1–16), 14 years, stopped at the first victory, homes Rotterdam, Singapore, Houston,
Piraeus (as `tests/victories.test.mjs`), Normal. Two versions on the same seeds: `main` = v0.045 (e8e42d3), `pr` =
this branch (85a131d). Runner `run.mjs` here (`node run.mjs <repo> 14 <seeds> <out.json>`); raw results `raw.json`
(monthly region counts per company, clock starts, buyouts, monthly ruler changes).

| | main (v0.045) | « Maître des mers » |
|---|---|---|
| Games won | 16 / 16 | 16 / 16 |
| Median first victory | 7.8 y (14 before year 10) | 8.4 y (16 before year 10) |
| Reputation | 12 (virtuous) | 12 (virtuous) |
| Sole master | 4 (conqueror, 6.2–7.6 y, all after buyouts) | 3: builder 5.1 and 7.4 y, conqueror 5.4 y |
| Legend | 0 | 1 (builder, 9.0 y) |
| Shadow fleet | 0 | 0 |

**8 of 16.** Someone reached 8 regions in 6 games of 16 (seeds 2, 5, 8, 11, 12, 13); most companies hold 0 to 5 at any
time. The 6-month clock started 23 times over those games: 3 ran to a win (two builders at 11 regions, the conqueror
at 12), the others were broken by rivals taking a region back (seed 8: the builder started 5 times, never past a
month; seed 11: the builder lost it twice, the last time near 6 months; seed 12: conqueror and builder 9 starts
between them, legend won). On the old rule no lead older than a month was ever broken (2026-12-04 run).

**Who wins it.** The builder (largest, widest fleet) wins without aiming; the conqueror aims (`AI_SEAS`) but on these
homes it is often small, and wins only after a buyout: in seed 13 buying the builder at 4.9 y removed its points from
every region at once and gave the conqueror 12 regions, win 6 months later (5.4 y, the fastest of the run). The
buyout is a strong shortcut, as intended ("owning the others"), no longer the only road.

**News.** About 10 to 25 region changes a year per game (sampled monthly), so one or two region news items a month.

**To watch, outside this change.** Reputation wins 12 of 16 in both versions (virtuous AI, 7.2–9.5 y): on v0.045 the
reputation path leads the AI games whatever sole master does.
