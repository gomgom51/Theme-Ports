# Balance results: history

Moved out of `CLAUDE.md` on 2026-11-28 so every thread doesn't load past run results. The targets they set are
summarised in `CLAUDE.md` ("Final balance pass"). Add new results here, newest at the end; how to run and read the
tools: [README.md](README.md); full reports: [reports/](reports/).

## Final balance pass and later runs

- AI population, 5 years, 96 companies: median ×8 net worth, bottom 10 % ≈ ×1,
  no bankruptcy; every home port viable (Houston/US flag lowest, ×3–8 median).
  After the owner's 6-hour playtest ("money is slow"), deliberately faster: median
  ≈ ×19, bottom 10 % ≈ ×4, best ≈ ×54, Houston ×13 (trade, golden deals, crew skills).
  Strategies then: bulk 8, liners 4, tankers 3, cargos 1 over 16 seeds; fleet OK.
- 10 years: all AIs survive, growth turns linear once the fleet cap is reached.
- Strategies over 16 seeds: bulk 7 wins, tankers 5, liners 3, cargos 1 (cargos'
  edge is grey/black trade, which the test bots barely use); medians ×13–24.
- Fleet test: every model profitable.
- After tenders, cargo financing and prospecting (5 years, 96 companies): median ×29, bottom 10 % ×6.7, best ×85,
  no bankruptcy; Houston (US flag) lowest at ×19, Singapore highest at ×46. Faster than before (×19): trade now
  pays, as the owner asked, and cash-rich companies fill every hold once their fleet is capped. No trade knob
  slows it much (tender premium, loan share, exposure cap, `SPREAD` each move it by less than the seed noise);
  `BALLAST` 1.6 gives ×26 but drops the bottom 10 % to ×3. Strategies over 16 seeds: tankers 7, liners 5,
  cargos 2, bulk 2, medians ×36–61. Fleet test OK. 10 years: all AIs survive, linear growth once capped.
- Victories (16 AI games, 14 years, one company per leaning): 10 games won, median first victory 9.5 years, 7 before
  year 10; reputation 5, shadow fleet 3, legend 2 (owner's call: shadow felt weak, reputation too resilient, fixed with
  the six-month hold, shell companies, 7 years / 16 ships on the blacklist); domination is the hardest (conquerors
  usually eliminate one rival, never all three). After the new Clean Seas (no polluting cargo for 4 years) and the rule that a
  blacklisted buyer can only buy blacklisted companies: 9 won, median 9.5 years, 6 before year 10; reputation 6, shadow 2,
  legend 1 (same seeds: a shadow fleet that used to win at 9 years is now dismantled first, a legend at 13.5 years slips past 14). After the trust/virtue split (economy on
  trust, virtue for the reputation victory, image customers and ports): 9 won, median 9.9 years, 5 before year 10;
  reputation 5, shadow 3, legend 1. Population: median ×36, bottom 10 % ×9.6, no bankruptcy, 13 bought (mostly shadow
  fleets). Strategies: tankers 8, liners 4, cargos 2, bulk 2 (tankers led in every run since the split: watch rule 3).
  First tries with the economy reading the minimum of the two scores crushed every risk-taker (bottom 10 % ×2.5,
  conquerors bought in 13 of 16 games): the economy must read trust only. With oil costing virtue: victories 4 of 16, median
  13.3 years, reputation 1 (the virtuous AI carries oil like everyone, so it rarely gets there; a human chasing that
  victory would avoid oil); strategies tankers 7. With the refinery crisis (2 to 4 weeks): victories 6, median 9.8
  years (legend 3, shadow 2, reputation 1); strategies tankers 7, bulk 5, liners 3, cargos 1, tanker median ×57 → ×50
  (a short crisis trims tanker income but does not change which strategy tops a market). Then the virtuous AI avoids oil
  (35 % of an oil job's revenue counted as an image cost, no oil or chemical tankers bought: `VIRTUOUS_OIL_PENALTY` in
  `ai.js`), as a human chasing that victory would: victories 7 of 16, median 9.5 years, 5 before year 10; reputation 3,
  legend 3, shadow 1 — no path dominates (reputation was 5–6 before the split). One shadow AI went bankrupt. A shadow fleet that survives wins; its survival hinges on
  `TAKEOVER.dismantleK` (×1 → 2 wins, ×1.5 → 2, ×2 with 6 years → 6, ×2 with 7 years → 3). With leanings: population survivors median
  ×27, bottom 10 % ×10, no bankruptcy; most shadow fleets are bought or dismantled within five years. Strategies over
  16 seeds (neutral leanings, victories off): tankers 5, cargos 4, bulk 4, liners 3. Fleet test OK.
- Rival play styles and fleet renewal (v0.014, PR #60). AI-only victory games, one company per leaning, 16 seeds × 12
  years against v0.013: 8 won (5), median 10.1 years (10.3), reputation 4 and legend 4 (v0.013: shadow 2, legend 2,
  domination 1); rival fleets 4.5–9 years old at year 10 (25–29), trust 86–92 (78), no bankruptcy. Before the tonnage
  records were raised (1.4 Mt in a month, 55 Mt), legend won 9 of 10 AI games. Population (24 × 4 companies, 5 years,
  `reports/2026-11-29-main-vs-pr/`): median ×11.8 (×13.5), bottom 10 % ×3.1 (×3.0), no bankruptcy (1); every model still
  profitable. Strategies over 16 seeds: cargos 11, bulk 3, liners 2, tankers 0 (v0.013: bulk 6, liners 6, cargos 4).
  The cargo jump comes from the fix that stops AI traders bouncing a cargo between two ports (same code without it:
  cargos 3, bulk 6, liners 7): the bug hid how well trading pays. Owner's call: leave it for later; find which profit
  source carries the cargo ships (plain trade, tenders or bargain lots) during the next test run.
- Rival misses and new legend records (2026-11-29, owner-approved run; scratch probe, not a repo tool). Misses at 20 %
  (Normal). AI-only games, 16 seeds × 12 years with legend switched off and record values logged monthly, legend then
  replayed offline for candidate thresholds. Reputation: 3 rivals reached 100 (all virtuous, 10.3–11.2 years); only one
  countdown reset in 16 games (a late delivery after 31 days), so pausing the countdown under 95 would have changed one
  win by two months: the owner's question answered, rule kept. Most leading rivals stall at 99 with 4 deeds: the fifth
  deed is the real gate. Best values of the new records (top company): city tenders 15 / 33 / 45 at 5 / 8 / 10 years;
  best single voyage 8.4 / 16.6 / 17.4 M$; laden ice-port voyages 12 / 31 / 41. Thresholds 20 tenders, 20 M$, 30
  voyages: 7 games won, median 9.7 years, legend 5 (4 builders), reputation 2 (8, 10.1, 4 + 4 on v0.014); the tender and
  ice values barely move the result between 15–35 and 20–30, the 20 M$ voyage sets the pace (25–30 M$: 9.9 years). Among
  rivals, which do not chase records, the biggest fleet still holds the tender record in 12 of 16 games and the ice one
  in 13 (best voyage 8). Strategies over 16 seeds with misses: cargos 7, bulk 6, liners 2, tankers 1 (medians ×51, ×42,
  ×18, ×19), back under the 60 % line. Where the cargo ships' money comes from: trade is 47 % of their earnings (bulk
  26 %, tankers 18 %, liners 21 %); of that margin, plain market trading 81 %, city tenders 17 %, bargain lots 2 %;
  manufactured goods and machines make 73 % of it, and 69 % rides on cargo loans. Cargo sold after a detour (the
  ping-pong path) loses money (−73 M$ over 16 markets): the fix pays because capital no longer sits on a bouncing cargo.
- v0.022 as is (2026-12-01, owner-approved baseline before the next balance work, `reports/2026-12-01-v0.022/`, full
  suite, one version, 17 min on 4 cores). Owner's goals for this round: most strategies viable, a victory between year
  8 and 10 (games rescaled shorter later). Population: median ×8.4 (v0.014: ×11.8), bottom 10 % ×2.0 (×3.1), best ×34,
  no bankruptcy, no NaN, 11 companies bought, all of them shadow-leaning (shadow survivors ×3.1). Strategies over 16
  seeds: bulk 8, cargos 7, liners 1, tankers 0 (medians ×33, ×35, ×16, ×3.6); tanker companies end near zero in 6 of
  16 markets, liners in 3 (tankers already 0/16 at ×5–8 on v0.013/v0.014). Fleet test: every model profitable alone.
  Victories (16 AI games, 14 years): 10 won, median 10.9 years, 4 before year 10; reputation 6 (always the virtuous
  AI), legend 4; domination and shadow fleet never won.
- What slowed the economy since v0.014 (2026-12-01, owner's ask; population only, same 24 seeds × 4 companies × 5
  years, `reports/2026-12-01-economy-bisect/` and `reports/2026-12-01-v022-hard/`). Median ×11.8 on v0.014 and v0.015,
  ×8.2 on v0.016, ×8.5 on v0.019, ×8.4 on v0.022 (Normal). The drop comes with v0.016, whose only simulation change for
  rivals is their misses (`AI_MISS`, 20 % at Normal: second-best freight, renewal six months late, missed parries).
  v0.022 with misses off (`--difficulty difficile`): ×12.9, bottom 10 % ×1.6, top ×68.5, 22 companies bought (11 at
  Normal), 1 bankruptcy; net per ship-year back to v0.014 levels (cargo ships 3.0 M$, bulk 11.0 M$). The economy did not
  slow down: the rivals were made weaker on purpose (owner's call: humans are meant to win at Normal). Hard rivals also
  buy each other twice as often.
- Takeovers by share slices (2026-12-01, owner's pick "gradual stakes + loyal holders", PR #109; victories + population,
  full suite, `reports/2026-12-01-takeover-slices/`; "before" = PR #109 without the slices, 19576d9). Victories: 12 of 16
  won (before 5, v0.022 10), median 11.6 years, 3 before year 10; reputation 5 (always the virtuous AI), shadow fleet 5
  (its first wins, 9.5 to 13.7 years), domination 1 (11.8 years; the 4.5-year domination seen before the slices is
  gone), legend 1 (v0.022: 4; already 1 before the slices). Population: median ×8.2 (before ×11.3, v0.022 ×8.4), 11
  companies bought (before 21, v0.022 11): 8 shadow, 2 builders, 1 virtuous; 1 bankruptcy (a shadow gambler). Shadow
  survivors 15 of 24 (before 7) but poor: median ×1.4, three still trading below zero after five years (a blacklisted
  company can't be bought, and only an overdraft ends a company). Without the slices, the rest of PR #109 had made rivals
  richer (×11.3) and doubled takeovers (21, including 3 builders and 2 virtuous), cutting wins to 5 of 16; the halved
  opportunities are the likely cause (less cash tied up in cargo, more ships), not traced.
- Why wins come late and legend fades (2026-12-01, owner's go; `reports/2026-12-01-victory-trace/`: the 16 victory games
  traced at years 6, 8, 10, 12 with `tools/balance/victory-trace.mjs`, same winners as the slices run, plus the strategy
  markets). Reputation: virtue is never the limit (96–100); the virtuous AI has a median of 3 deeds at year 8 (Le Juste
  needs 8 clean years), and once it holds 5, trust takes 1 to 4 more years to climb from about 91 to 100. Legend: the
  four easy records are held in nearly every game by year 10 (L'ami des villes 16/16 with 20–47 tenders against 12,
  Réglé comme une horloge 15, Le brise-glace 15, L'Armada 12) but split between rivals; the hard ones are rarely
  reached (Le coup de l'année 4/16, best voyage 10–19 M$ against 20; Tout ce qui flotte 0/16, best 11–14 goods of 15;
  La flotte complète 3/16; Toutes les escales 6/16), so no one gets five before year 10. Estimated from the snapshots
  (AI not adapting): coup 15 M$, 13 goods and 6 families would let a builder reach five records by year 10 in about 5
  games of 16 (3 by year 8). Shadow fleet: blacklisted at years 1.5–6.7, wins when it still has 16 ships after the 7
  years; seven shadow rivals pass 7 years with too few ships. Strategies (16 markets, tanker at-fault bans in): cargos
  6, bulk 7, liners 2, tankers 1 (median ×3.2, below ×1 in 6 markets, as on v0.022): the at-fault fix did not rescue
  tanker companies.
- Lower legend records (2026-12-01, owner's pick after the trace: Le coup de l'année 15 M$, Tout ce qui flotte 13 goods,
  La flotte complète 6 families; victories only, full suite, `reports/2026-12-01-legend-records/`). Victories: 14 of 16
  won (before 12), median 9.8 years (11.6), 8 before year 10 (3); legend 8 (always the builder, at 6.0, 7.6, 7.8, 8.5,
  8.7, 8.9, 11.9 and 12.1 years), shadow 3, reputation 2, domination 1. Timing on target, but legend now wins half the
  games and sometimes before year 8. The snapshot estimate (about 5 by year 10, 7 by year 12) ran about one game low.
- Goods record back to 14 (2026-12-01, owner's pick: 13 made legend win half the games; victories only, full suite,
  `reports/2026-12-01-legend-goods14/`; coup 15 M$ and 6 families kept). Victories: 14 of 16 won, median 10.8 years, 6
  before year 10; legend 5 (builder, 7.6 to 11.9 years), shadow fleet 5, reputation 3, domination 1. Every path wins
  some games and none more than 5 of 16 (v0.022: 10 won, median 10.9, 4 before year 10, only reputation and legend).
- Takeovers by size instead of share slices (2026-12-01, owner's go for one test; victories and population only, full
  suite, `reports/2026-12-01-size-rule/`, build 076b841 = PR #109 without its slices, plus: buyout in one move once the
  buyer is worth 2.5 times the target, price = net worth + 15 % to 35 % with trust, from level 5, one a year, blacklist
  out of takeovers both ways and not counted for sole master, only conqueror AIs buy). Victories: 14 of 16 won, median
  10.5 years, 7 before year 10; legend 5, reputation 4, shadow fleet 4, domination 1 (slices on the same seeds: 14 won,
  10.8 years, 6 before year 10; 5, 3, 5, 1). As balanced as the slices with a one-line rule, but domination is still
  the rare path for the computer: the conqueror buys at least one rival in 11 games and is down to one clean rival in
  9, then stalls at 50 %, because the last rival (usually the builder, which outgrows it) never comes within 2.5 times.
  Its one win is early (6.9 years: builder and virtuous bought, shadow bankrupt). The shadow AI is bought before it
  reaches the blacklist in 4 games (seeds 1, 8, 9, 13), the virtuous in 5 (slices: 2). Population: 5 companies bought
  of 96 in five years (slices 11, one-shot buyout before them 21), all by the four conquerors that passed level 5 early
  (×43 to ×74; two buyouts by year 5 in one game), 3 builders and 2 virtuous, no shadow; 1 bankruptcy; median ×7.3
  (slices ×8.2), conquerors ×9.3 (slices ×17.5: they no longer swallow fleets early), shadow ×1.9 with 23 survivors
  of 24 (slices ×1.4, 15). Not measured: strategies and fleet (takeovers do not touch them).
- Sole master on board in three steps (2026-12-04, owner's go for one test; victories only, 16 games,
  `reports/2026-12-04-domination-steps/`; "taille" = the size rule merged with main v0.025, eb222c7; "etapes" = the
  same plus the steps, 026a64b: buy or ruin one rival, be worth more than all the counted rivals left together, keep
  that lead 24 months, strict clock). Size rule on today's game: 16 of 16 won, median 10.4 years, 8 before year 10;
  legend 10, reputation 2, shadow fleet 2, domination 2. Three steps: 16 of 16, median 9.8 years, 10 before year 10;
  legend 8, domination 4, reputation 2, shadow fleet 2. The two new domination wins (seeds 2 and 11, at 9.9 and 8.5
  years) go to conquerors that otherwise won as legends about two years later; the other 14 games are unchanged to
  the month. The clock (logged monthly by `tests/victories.test.mjs`): it starts in 6 games, always for the conqueror
  (only conquerors buy); 2 run the full 24 months (seeds 2, 11), 2 end sooner because the leader buys its last rival
  (seeds 12 and 15, after 15 and 13 months), 2 are lost within a month and never settle (seed 4 once, seed 7 three
  times: the builder is too close). No lead older than a month was ever lost: rivals' attacks did not break one. A
  12-month hold would give the same four wins about a year earlier (8.9, 7.5, 8.1 and 5.0 years). To watch, outside
  this change: legend wins 10 of 16 on today's game (5 of 16 on the 2026-12-01 base), and seed 15 is a domination by
  buying everyone at 5.2 years in both versions. Not measured: population (victories are cut there, the steps change
  nothing), strategies, fleet.
- Legend records on today's game (2026-12-04, owner's go for one short test; 16 victory games,
  `reports/2026-12-04-legend-records-check/`; the three-step build with `HONOURS` put back to main's values: 7
  families, 15 goods, 20 city tenders, coup 20 M$; a local commit, c225c66). 14 of 16 won, median 10.2 years, 7 before
  year 10; reputation 5, domination 4, shadow fleet 3, legend 2. With the records lowered on 2026-12-01 (6, 14, 12,
  15 M$; "etapes" above) the same seeds give legend 8, domination 4, reputation 2, shadow fleet 2. So the lowered
  records are what makes legend win half the games on v0.025: six games leave legend (three to reputation, one to the
  shadow fleet, two with no winner in 14 years) and one legend win comes a year later. On the 2026-12-01 base the same
  lowered records gave legend 5 of 16: releases v0.023 to v0.025 made records easier to reach. Domination is the same
  four games in both.
  Owner's pick (2026-12-04): the lowered records are withdrawn before any release; `HONOURS` keeps main's values, so
  the measured build is the one that ships.
- Paper records stolen by an honest move (2026-12-06, owner's go for one test; `reports/2026-12-06-legend-steal/`,
  build b99f754: each record keeps a solid part (voyages at least half full and paid, ships kept 90 days); paper takes
  a record, a rival with a larger solid part, from half the bar, takes it back; legend = five records held 180 days).
  Victories (16 AI games): 14 of 16 won in both, median 10.1 years, same winners; only seed 14 moves (legend 8.2 →
  8.7 years, the hold). Today's game: domination 5, shadow 4, reputation 4, legend 1. The hunter's legend farm
  (`farm/`, exploit hunt script, Rotterdam, 10 years): seed 2 wins legend at 4.3 years on main and 7.6 with the rule
  (Armada, goods and ports taken back within weeks; won once its real fleet caught up: 58 real ports, 30 real ships,
  13 real goods); seed 6 wins at 8.5 on main and not by year 10 with the rule (ports taken back at once, 61 real ports
  against 48); seeds 1, 3, 4, 5, 7: the farm bot goes bankrupt in both versions (seed 7: ice and ports taken back
  before). Computer rivals' solid parts sit close to their full counts (ports 53–54 of 58–61, ice voyages 24 of 31).
- Victory paths after the fastest-route test (2026-12-07, v0.029, test versions only, nothing released; report
  `reports/2026-12-07-victory-balance`): today 13/16 AI games won (sole master 4 at 6.5–9.8 y, reputation 6, legend 2,
  shadow 1) and an all-in conqueror wins 17/32 focused games at a median 6.7 y while an all-in virtuous company wins 0/28.
  Measured: +3 trust target per deed opens reputation (7/28 focused wins at 8.6–11.8 y; 16/16 AI games end). A longer
  hold alone does nothing for sole master (its fast route is the shortcut: with the shadow rival blacklisted, a second
  buyout leaves no counted rival and wins at once); 36 months + one buyout every two years gives a focused median of
  7.5 y; a single timer (48-month hold, no instant win while any rival still plays, one buyout a year) gives 8.5 y and
  AI wins at 8.9–12.6 y. Open: the conqueror still wins 6/16 (twice through legend at 7.1 and 7.7 y with bought fleets).
  Owner's picks (2026-12-07): the deed bonus alone goes to the next release (`TRUST.deed` 3; test version `deedsonly`:
  16/16 AI games won, sole master 6 at 5.9–10.1 y, reputation 6 at 8.1–13.6, shadow 2, legend 2); sole master keeps
  the v0.029 rule, because every measured fix only made the leader wait ("very passive"). Its cause is still open: an
  all-in conqueror outweighs all its rivals together by year 4.5.
- Head-office costs past twelve ships (2026-12-08, v0.030 base, test build then real build; page and raw data:
  `/mnt/project-files/balance/fleet-overhead-2026-12-08/`; rivals = 16 AI games of 14 years, all-in = 32 conqueror
  games of 12 years). Today: 16/16 won, first victory at 9.2 y: sole master 6 (7.3 y), reputation 6 (9.2), shadow 2,
  legend 2 (11.8); fleets of 14 / 18 / 19 ships at years 5 / 8 / 11, 22 to 43 % of companies with 20 ships or more.
  Step 100 k$, shadow fleet 10, Armada 15: 13/16 at 9.6 y: sole master 6, legend 3 (7.8), shadow 2, reputation 2;
  reputation fell because the deed École de la mer still asked 16 trained ships. Step 100 k$ with École de la mer 12
  and Armada 18: 14/16 at 9.6 y: sole master 5, reputation 4, legend 3, shadow 2. Step 250 k$ with the same: 15/16 at
  8.5 y: reputation 7 (9.1), sole master 5 (7.5), legend 3 (7.9), shadow 0 (complete twice, pre-empted). In every
  variant fleets settle at 12 to 13 ships from year 5 (0 to 2 % of companies at 20 or more), ships are twice as big
  (44 kt against 19 at year 9) and the money gained per month is the same. All-in sole master: 18/32 at 7.2 y (100 k$),
  20/32 at 7.2 y (250 k$), today 17/32 at 6.5 y: a buyer goes from 13 ships to 22 the month it buys and back to 15 two
  months later, about 8 M$ of costs, so the bought fleet becomes cash and sole master keeps its own open question. A
  ship earns 0.42 M$ a month in years 4–6, 0.7 in years 6–8, 1.05 in years 8–11 (best quarter 1.5): at 100 k$ a 20th
  ship pays from year 8, at 250 k$ the last ship that pays is the 16th or 17th. Owner's pick (2026-12-08): 250 k$ a
  step, shadow fleet 10, Armada 18, École de la mer 12, cost shown before every purchase, ships to keep chosen at the
  buyout.
- Full check of v0.032, then of the head-office costs on top of it (2026-12-08; reports, raw data and the runners in
  `reports/2026-12-08-v032-check/`; owner's scope for a balance check: every victory path worth going for, every ship
  style viable, every starting city able to win, and the stretches with nothing to reach). Each version: `compare.mjs`
  population, strategies and fleet, plus 32 AI victory games of 14 years (seeds 1 to 32) played by `tools/run4.mjs`,
  which also records each company's goals month by month (one more ship, office level, deed, record, blacklist, stage
  of the advisor's route for its leaning).
  v0.032: 29/32 won, first victory at 9.8 y (2 before year 8, 14 in years 8–10, 13 after): reputation 17 (8.8 y), sole
  master 7 (8.7), shadow 5 (11.0), legend 0 (0 of 48 games with the campaigns' own check; a company holds four or five
  records at once in 14 games, never five for six months). Strategies: cargos 9/16, liners 4, bulk 3, tankers 0 (under
  2 M$ after five years in 8 markets; every tanker model is profitable alone and rivals' tankers earn 5.0 M$ a
  ship-year, the 1970s single hull 1.2: the suspect is the entry tanker, not proven). Population: ×9.7, 4 bankruptcies,
  all shadow AIs (Mombasa, Nampo, Puerto La Cruz, Ust-Luga); the leaning weighs far more than the port (builder ×23.5,
  shadow ×3.9), so this suite cannot rank home ports.
  With the head-office costs (PR #167): 28/32 won, first victory at 9.7 y: sole master 8 (8.1), reputation 10 (10.5),
  legend 3 (8.4), shadow 7 (10.1), every winner with 13 or 14 ships (16 to 32 on v0.032). Strategies: bulk 9/16,
  liners 4, cargos 3, tankers 0. Population ×9.0, the same four bankruptcies. To look at later: the deed École de la
  mer (12 fully trained crews) is earned by 2 virtuous AIs of 32 against 18, because trading a small ship for a bigger
  one starts that crew again, and the fifth deed slips from year 8.0 to 10.0; four shadow AIs go bankrupt late (three
  after seven years on the blacklist, cause not traced); the record Le brise-glace is taken twice against 32 times.
  Goals calendar (128 companies per version): four goals a year in years 1–4, three of them a new ship; first deed in
  year 5.2, first record in year 6.0; the last office level in year 6.2. On v0.032 fleets level off near 20 ships in
  year 7 and from year 9 more than half the companies reach nothing in a year, while voyages go from 6 to 56 a month.
  With the costs the fleet stops at 13 ships in year 6, a third of the companies reach nothing in a year from then on,
  and voyages level off at 29 a month. On the advisors' route every path has a stage of more than three years (trust
  and virtue 90: 4.4 to 4.8 y; five deeds: 3.2 to 5.6; level 5 with no debt: 3.4 to 4.0; a first record: 5.7 to 5.9;
  seven years on the blacklist: 6.5, with the last goal reached more than two years before the win). Suggestions sent
  to the owner, none built: no stage longer than a year, a goal for the year offered by the advisor, dark jobs
  delivered instead of years for the shadow fleet.
  Starting cities (186 full games on v0.032, `reports/2026-12-08-v032-check/starting-cities/report.md`): each of the
  62 non-seasonal cities plays three markets where the tested path wins from the original city (two reputation, one
  sole master; a shadow market for the four shadow ports). 28 cities win at least once, from every perk family and
  size; with three games each, one city alone proves little. The flag's profit tax is what tilts the map: cities
  under 12 % win 24 of 48 games, the others 18 of 138 (no tax: 8 of 9; 18–21 %: 2 of 33), correlation −0.69 with the
  growth rank, a gap that opens with time (same worth after one year, ×1.9 after five) and that the size rule then
  closes (26 of 28 cities at 15 % or more bought in the conqueror's market). Perks hardly show next to it (family
  first helps most; hubs win 5 of 8 sole master games). A shadow AI at home in a shadow port goes bankrupt in 3 games
  of 4 before reaching the blacklist, while a conqueror wins from 3 of the same 4 ports: cause not traced. Proposed
  to the owner, not run: the same games with every tax moved halfway to the middle.
  Owner's pick the same evening ("no need to test, just increase a bit the taxes on the lowest taxed cities"): every
  tax under 12 % moved halfway to 12 % (AE, SG, PA 0 → 6 %; GR, SA 3 → 7.5; HK 4.8 → 8.4; NL, QA 6 → 9; DE 7.8 → 9.9;
  FR 9 → 10.5; RO 9.6 → 10.8; KP 10 → 11; KR 10.8 → 11.4; PL 11.4 → 11.7), not measured. To check at the next full
  run: the standard victory games start from Rotterdam, Singapore, Houston and Piraeus, three of them raised, so the
  first victory may come a little later than year 9.7. The owner also read the check against his goals: one victory
  path with more than half the wins and one with none (v0.032), one ship style first in 9 markets of 16 and tankers in
  none (both versions) is not balanced, whatever the 60 % line of the strategies test says.
- Sole master « Maître des mers » (2026-12-15, owner's go for one victory run; PR #255,
  `reports/2026-12-15-maitre-des-mers/`: hold 8 of 16 regions for 6 months, a region = more than half of the laden
  voyages' points over 12 months, 1 to 5 points by deadweight). 16 AI games, same seeds as main v0.045: 16 of 16 won
  in both; median 8.4 years (main 7.8), all before year 10; reputation 12 in both; sole master 3 (main 4): builders at
  5.1 and 7.4 years, a conqueror at 5.4 after buying the builder; legend 1. Someone reached 8 regions in 6 games; the
  clock started 23 times and ran to a win 3 times: rivals now break leads (on the old rule no lead older than a month
  was ever lost). About 10 to 25 region changes a year. To watch: reputation takes 12 of 16 on v0.045.
- Victory % in fixed points (2026-12-22, owner's go for one run; PR #333 at 8a2bb6b, 8 leaders' games, seeds 1 to 8, 12
  years, `--play-on`, against the same seeds on v0.061; `tools/analysis/accuracy.mjs`): months with a move over 5 points
  5.5 → 1.7 %; 90 % first crossings 8 (5 won) → 7 (7 won), 75 % 10 (5) → 13 (7); wins 5 → 7 (reputation 6, legend 1).
  Leaders changing plan before any win 6 → 12, conquerors keeping their plan until the first win 11 of 11 → 2 of 11,
  rivals out 7 → 3. Cause: `steer` (`sim/leaders.js`) also drops a plan when any rival on any path is `COURSE.far` (25
  points) ahead; respect and legend collect points early, domination and shadow start near 0. All 12 early changes came
  from that test alone (gaps on their own path 25 or less, the leading rival at 31 to 64 %). Legend countdown: with five
  records held it stood still in 71 of 80 months (v0.061: 52 of 62), an inquiry on one record being open
  (`legendFrozen`); why the leaders do not finish the proof was not traced. Both
  fixed the same day on the owner's pick, not run since: `steer` reads `COURSE.alarm` instead, and a contested record loses 5
  points until proved again.
- Balance check of v0.103 (2026-12-24, owner's go « launch the next 5 more tokens intensive things that you think the game
  need »; records, scripts and trial patches: `/mnt/project-files/balance/v103-2026-12-24/`). Game = v0.103 with PR 378,
  12 years, games played on after the first win. First win of each game:

  | Batch | Games | Respect | Legend | Sole master | Shadow | Nobody | Median first win |
  |---|---|---|---|---|---|---|---|
  | Four computer leaders | 16 | 9 | 0 | 0 | 0 | 7 | 9.9 years |
  | Four expert players (one per path) | 12 | 11 | 0 | 0 | 0 | 1 | 7.0 |
  | Experts, from every ice-free city | 31 | 27 | 1 | 0 | 0 | 3 | 8.0 |
  | Trial, leaders: legend change alone | 16 | 6 | 5 | 0 | 0 | 5 | 9.1 |
  | Trial, experts: legend change alone | 12 | 7 | 5 | 0 | 0 | 0 | 7.3 |
  | Trial, experts: legend, reports, customs | 12 | 7 | 5 | 0 | 0 | 0 | 8.2 |
  | Trial, experts: all five changes | 12 | 6 | 3 | 0 | 0 | 3 | 8.0 |

  Not balanced on v0.103: respect took 47 of the 48 wins. Causes, read in the code and followed in single games:
  legend held its five records in 11 of 12 expert games and never finished, because any open inquiry stopped its countdown,
  even with seven records; the respect player reported about 14 shippers a year (+13.8 points of order of the seas a year,
  against −13.3 from the shadow player's dark jobs); the shadow player held ✮4 in the four countries for 4 % of its time on
  the blacklist (56 third stars lost to customs in 12 games, and rivals' « Faire tomber un contact » from the first ✮4);
  public infamy had no ceiling in the shareholders' vote (seen near 940: about 2,000 points off), so a shadow company could
  never be bought; 108 of 131 buyout attempts expired unused (28 games).
  The owner's pick the same day, « Build all five »: the countdown waits only for a record it needs, repeat reports count
  half of the one before, customs leave ✮3, a contact falls only with ✮4 everywhere and once per country, infamy stops at
  100 in the vote, attempts stay until used and twice the size is enough. In the trial of all five, the shadow fleet
  finished twice (about 9 and 10.5 years, both after respect), and the sole master bought 6 rivals instead of 2 but never
  won. The trial is a patched copy of v0.103; the rules as built were not replayed.
  **Read the zero of sole master with care:** the same day, two blind playtesters won it on 15 July and 7 August 2028, nineteen
  months in, against two computer leaders (v0.103, Normal; records in `/mnt/project-files/playtest-full-game-v103/`). On
  1 July 2028 they weighed 5.0 and 6.9 times their strongest rival, itself worth about what a leader is worth at that date
  here (20 to 23 M$ against 16 to 18 in the middle case). The gap is goods trade: +113 and +142 M$ in 18 months, more than
  two fifths of it through embargoed ports (the playtest's count), against about 3 M$ in two full years for a sole master expert in the middle case, and 54 M$
  for the best of the 236 companies. They also promised buyouts at the first meeting (attempts in July 2028); no computer
  player had an attempt before July 2029. None of the three takeover changes above would have moved those two wins: size,
  infamy and unused attempts stopped neither of them.
  What held up: starting trust 50 (gap gone in about two years), special jobs (three to seven a year, a third taken), crew
  XP in new ports, reefs, the four collections (none changed hands), the starting cities (a city's first result said nothing
  about its second). To watch: the compensation for a broken promise was offered 64 times and paid none (about 40 M$ in the
  middle case, against a ship worth 5 to 9); pirate attacks up from 2.6 to 3.9 a year per company; the boldest profit
  promise (75 %) out of reach after about ten years; gas and chemical ships last in 12 of 16 single-family games. Not
  measured: the gang partnership (never happened), paying to replant a reef, the first hour, the four ice-bound home ports.
- **Trade on credit, three brakes** (2026-12-24, throwaway copies of v0.104 and PR 398, before the rules were written in the game; a
  computer trader borrowing like the playtesters; records in `/mnt/project-files/balance/trade-nerf-2026-12-24/`). After 18 months
  the big trader on loans is worth 110 M$ (the two playtesters: 113 and 142), without loans 27, a contract player 18. Effect of each
  rule on that trader, 64 games of 16 rule sets pooled, give or take 13 points: one limit for bank and cargo loans −34 %, price memory
  (mark × 2, 60 days) −37 %, lenders' fee (then a 60-day minimum) −24 %. Contract and cash traders: no clear change.
  All three with the low-reputation cut of PR 398, 20 worlds, worth after two years: big trader on loans 189 → 47 M$, trading shadow
  player 105 → 49, contracts 24 → 26. Weak spot: the shadow player's first years (4 of 20 under 10 M$ after two years against 1; 3 of 8
  bankrupt within five years against 0; too few games to be sure). A shadow player living off gang jobs is not hurt. Bulk carriers and
  tankers were not looked at. The rules as written in the game play these games to the same dollar as the copies measured (two worlds,
  one year each).
- **The Mafia's cover** (2026-12-24, same throwaway copies, `mafia-cover/` in the same folder; 80 two-year games of a trading shadow player,
  computers at the wheel). The very first control is an embargo fine in 14 games of 19 (median 0.6 M$, day 113): covering it wastes the cover.
  The first parcel or dark cargo found comes in 20 games of 20 (median day 416, 9 in the first year) and costs a median 2.1 M$, 12 % of the
  company. Covered from the first star: 1 game under 10 M$ after one year against 4, worth after two years × 1.6 (0.9 to 2.8: not a
  proof). The job owed was done in 17 games of 19. The rule in the game also covers patrols at sea and bills the virtue, which the copy did not:
  not balance-tested as written.
- **New expert rivals, Hard and Very hard** (2026-12-24, on the trade brakes and the low-reputation cut above; computer rivals only, no
  human). $5M start, same two worlds, no miss on either side, 8 companies: worth after two years, middle of the eight, 14 M$ with the first
  experts, 22 with the new ones (average 16 and 26). Eight full games of seven to nine years, four at each level, played **before** the last
  correction (cargo money in steps) and the Mafia's cover: first win on Hard at 5.0 and 7.8 years (both shadow), nobody in nine years in the third, nobody after seven in
  the fourth (stopped there); on Very hard at 4.8, 6.5, 7.8 (legend) and 6.9 years (shadow). Four rivals bought out in the eight games, never all three of one game;
  respect stuck at 50 to 60 %. No win and no buyout in the first two years. Very hard is worth 1.3 to 2 times Hard from year
  three on. Before the brakes the new experts were worth 93 M$ after 18 months ($8M start), the first ones 19: the brakes took most of that
  gap. Not balance-tested: no population, strategies or victories run.
- **New experts against the first ones, at the same table** (2026-12-24, owner's ask « Make games against their old counterparts »;
  `node tools/experts/play.mjs --versus A,B --seed N [--swap] --difficulty tresdifficile --years 10`; the code of PR #408, trade
  brakes and Mafia's cover included). 12 games, the six pairs of victories (domination,reputation 1; legend,shadow 2;
  domination,legend 3; reputation,shadow 4; domination,shadow 5; reputation,legend 6), each played twice with old and new swapping
  seats; one old and one new expert per victory, $5M start, no miss on either side, stopped at the first win.
  - First wins: new 10, old 0, nobody in ten years twice. Shadow 5 (4.7 to 7.5 years), legend 4 (5.7 to 8.4), sole master 1 (5.1), respect 0.
  - Worth, middle company, new against old: 11 and 7 M$ after one year, 30 and 12 after two, 63 and 18 after three, 207 and 35 after five
    (companies still there). Same victory, same game: the new one is ahead 17 times of 24 after one year, 20 of 21 after five.
  - Where it comes from, first three years, average per company: goods trade earns 64 M$ net against 5, freight 105 against 76; 8.5 ships against 5.
    The new ones promise something at 77 of 96 yearly meetings, the old at 51 of 95.
  - Buyouts: 6, five by the new sole master (one of them the new respect expert), one by the old. The earliest at 2.6 years, for 5 M$. No bankruptcy.
  - The old shadow expert was close: 95, 95 and 99 % when its counterpart won three of the games.
  - **Weak spot: respect.** The new expert is far richer but not nearer its victory: at the end of the four games where both were
    still there, 44, 50, 57 and 54 % against 72, 74, 68 and 43 % for the old one. It ends at level 3 to 5 (level 3 is enough) with
    trust 80 to 90 and virtue 66 to 90; the old one has both close to 100 in three of the four but stays at level 1 to 3. Neither won any
    of its six games.
  - **Shadow against respect** (owner's remark on these games, 2026-12-25: « there's probably an imbalance between the 2 »; the records above and
    four of the same games replayed with a count of who moves the order of the seas).
    - Reports wear out for good: `denouncedLately` counts every report of the last 365 days, also those worth nothing, so a company that
      keeps reporting never gets its first one back. 343 reports in the two games with both paths moved the order by 8.6 points in all,
      7.9 of them in the first year. On v0.103 each was worth a whole point (about 14 a year), and 2 of virtue.
    - In its strongest year, one shadow expert pulls the order down by 15 to 40 points (eight seats, middle 26); the old respect expert pushes it up by 8 to 10 a year,
      the new one by 3, the drift by 12. One shadow player is enough: in the six earlier games that started with one shadow and one respect
      leader (`--path leaders`, new experts), the order was at 10 or less by year five in five.
    - But respect did not win the four games without a shadow player either. The new expert loses 45 to 135 points of virtue a game to
      oil cargoes and fines, and has one or two deeds of five after five years. The old one had five deeds and 100 at 5.4 years in one game,
      too poor for level 3 (the shadow won at 6.5); in the other its countdown began at 7.1 and the shadow won at 7.2.
    - Not measured then: the race with a respect expert that plays its path well (next entry).
- **The same 12 games, after two changes** (2026-12-25, owner's « let's go »): reports of shippers start fresh every 1 January
  (`denouncedLately`, [13](../mechanics/13-reputation.md)) and a corrected respect expert (`roads/respect.js`, [16](../mechanics/16-ai.md)).
  Same command, seeds and seats; stopped at the first win.
  - First wins, before then after: shadow 5 and 5 (4.8 to 6.0 years, 4.7 to 7.5 before), legend 4 and 4 (5.7 to 8.1), respect 0 and **1** (8.5 years,
    against the sole master), sole master 1 and 0, nobody 2 and 2. No old expert won. 12 games say who runs away, not who is one win better.
  - New respect expert at the end of its six games: 74, 97, 62, 73, 72 and 55 % of its road (middle 72; 52 before), two to six deeds, trust 79 to 100,
    virtue 89 to 110. Still the poorest of the four new ones early on: 14 M$ after two years (before 13), against 15, 32 and 46.
  - What was wrong with it in v0.105: its share of the profit for the victory was **zero**, an old method of the same name (`share`) was inherited from the first
    respect brain and returned 0. It also reported every shipper and entered every boat show whatever the freight lost, took oil and embargo work
    until late, and once rich lost one or two ships a year to hijackers, three points of trust each.
  - How it was corrected: about 36 practice games, several stopped early, and growth tests (eight companies on one road, two years, no other
    victory at the table). On 24 companies each (seeds 11 to 13, geometric mean of the worths after two years): 13.1 M$ for a company that only makes
    money, 10.7 for the corrected expert, a gap within the noise of that test. Smaller first tries put the v0.105 expert near 7, and near 11 to 13 once
    it no longer entered every boat show or reported every shipper.
  - **What makes the compass fall** (the six shadow games gone through again with every move logged; the log gives back the game's own compass).
    Reports now lift it by 40 points over the two games with both paths, 9 before. One new shadow expert pushes it down by 44 to 56 points in its
    strongest year, half to 70 % of all its pushes being ordinary dark jobs (`ORDER.moves.dark`, −1.5 each once it chains twelve a year; 48 to 88 jobs a
    game). Of the helps of 2026-12-24: the Mafia hushed up one find in every game, and customs left a third star in place 15 times in the
    six games (4 and 5 times in two of them, once and twice against respect). What each help is worth was not measured.
  - **What another weight would have done** (arithmetic on those logs, not games: same jobs on the same days, only the weight changes; a real shadow
    player would answer with more jobs). Year the compass first reaches 10, with a dark job at −1.5 (today), −1.25 and −1: against respect 3.7, 5.4, never and
    2.1, 4.5, 5.0; against the sole master 3.8, 4.0, 4.3 and 3.0, 3.1, 3.3; against the legend 2.4, 2.4, 2.5 and 2.8, 3.5, 3.7. So a lighter job counts almost
    only where someone pushes the other way. Taking the monthly −0.5 of the blacklist away, or halving misdeeds, gives about the same as −1.25.
    −1.25 was proposed to the owner and **refused** (2026-12-25: « The goal is not really to numb the shadow mechanic, but rather to let respect
    players to wheight more on the game […] I would rather make the compass more more towards order than making the shadow swing less. »). Mind the
    lesson of 2026-12-09: a stronger pull-back to 60 made the line at 10 a wall (one shadow win in 64).
- **The same 12 games, with the five changes « every path worth some of every player's time »** (2026-12-25, owner's pick « All five »: the trusted
  carrier paid from 60, respected companies lifting the compass under 60, a light first catch each year, La flotte complète 5 % off new ships,
  two deeds or misdeeds as one record twice at most; [13](../mechanics/13-reputation.md), [11](../mechanics/11-grey-black-trade.md),
  [15](../mechanics/15-victories-honours.md)). Same command, seeds and seats as the two entries above, on v0.106, each game played once. Not a balance test.
  - First wins, before then after: shadow 5 and **5** (4.8 to 7.3 years, 4.8 to 6.0 before), legend 4 and **3** (5.4, 6.2, 6.2; 5.7 to 8.1 before),
    respect 1 and **2** (8.7 and 9.4; 8.5 before), sole master 0 and 0, nobody 2 and 2. No old expert won. One win more or less is chance in 12 games.
  - **The compass** (six games with shadow players). It first reached 10 at 3.8, 3.0, 2.4, 2.8, 3.7 and 2.1 years before; now 3.5, 3.2, 5.3, 2.5, never and
    3.0. « Never » is reputation,shadow 4 a: the two respect players lifted it by 10 to 18 points a year from the second one on (estimated from their monthly scores), it stayed
    between 42 and 71, the shadow player had its four stars at 3.9 years and stayed at 53 %, and respect won at 9.4. The mirror game has a similar lift and
    the shadow won at 4.8. Legend and sole master players lift it by 0 to 4 points a year: they sit between 40 and 60 of respect.
  - **Respect pay** (estimated: monthly freight × step): 26 to 32 M$ in the two games respect won, 22 to 27 of them from the old step at 90; 0 to 5 M$ in a whole game
    for legend and sole master players. The new steps are felt early by respect players and hardly by the others.
  - **Odd parcels**: the new legend and sole master experts, who took none before, earned 10 to 22 M$ a game with them, 11 players of 12 (fines not
    taken off). The twelfth is a legend player that went bankrupt: 540 k$ of ransom, then its first parcel found (880 k$) in its second month, on a company worth
    4.5 M$; it never recovered and closed in year four. The offer said 18 % and the fine: a fair bet lost, and a reminder that a parcel is dear for a very young company.
  - **Two for one**: in domination,legend 3 b the **sole master expert won as a legend** at 6.2 years, its fifth place filled by deeds or misdeeds half a year before
    its fifth real record. Five places were also reached by a respect player (4 a), a shadow player (2 a),
    and late, without a win, by the sole master and legend players of domination,legend 3 a. In the two games won by a legend player, its real records
    came at the same time or two months later.
  - Still open: the shadow wins five of the six games it plays; the new respect expert is still the poorest until year three.
- **Sixty games at Very hard** (2026-12-25, owner's « Can you make a bigger test? »), on the five changes above, after two corrections: the seats answer
  buyout offers like computer rivals ([experts.md](experts.md), `--human-bids`), and the sole master saves for its buyouts ([16](../mechanics/16-ai.md), `target`,
  `shipMoney`, `sellFleet`). No rule of the game changed. 48 tables with one new expert per victory (`--path all --new --rotate --seed 101…148 --years 10
  --difficulty tresdifficile`) and the same 12 old-against-new games, each played once, stopped at the first win. Not a population, strategy or full balance pass.
  - **First wins of the 48 tables**: legend **27** (4.7 to 8.5 years, middle 6.1; 25 by the legend player, 2 by the sole master), shadow **11** (3.9 to 6.6, middle 5.8),
    respect **3** (5.7 to 7.6), sole master **1** (1.6 years), nobody in ten years 6. The same 12 games, before then now: shadow 5 and 3, legend 3 and 4,
    respect 2 and 2, sole master 0 and 1 (3.5 years), nobody 2 and 2. The pairs hid the legend's lead: it sat in half of them only.
  - **Sole master**: 67 offers in the 48 tables, 33 rivals bought (21 respect, 11 legend, 1 shadow). In seven games it had bought two and only the shadow was left:
    none won as sole master. The shadow is blacklisted at the end of 47 games of 48 (year 2.5 to 4 in the three games read out), and its infamy then takes 60 points off the vote
    (`odds.rep` × 100, the ceiling of 2026-12-24): the best offer goes from about 70 % to 11 to 24 % (mostly under 17), and to nothing for a while after « Barrer ses rachats » (−15). In seed 111 the sole
    master ended 11 times bigger, with the price in cash, at 0 %. Money is the other brake: the price counts the target's image (up to half as much again as its assets) and is due in cash, so at
    twice the size an offer at +100 % asks for more than the buyer owns.
  - Its win at 1.6 years (seed 137): the three rivals were worth 2, 5 and 8 M$ after one year, it was worth 28; three attempts at the second June meeting, three
    votes won in a row at 60, 34 and 56 % (one chance in nine).
  - **Legend**: worth 243 M$ after four years in the games it wins (middle), 36 in the others. Two deeds for one record (`BADGES`) started its countdown earlier in 12 of its 27 wins, by 0.2
    to 1.1 years (middle 0.7; two of them had not five real record points at the end); no effect in the other 15. So the rule helps it, but does not explain its lead.
  - **Respect** is bought out in 21 games of 48 and is still the poorest: 22 M$ after three years, against 72 to 110 for the others (middle).
  - A company that lost its only ship at sea never bought another (3 M$ asleep for four years, one practice game): fixed (`startOver`).
- **The same 48 tables twice more: better Respect, rivals who go after the Legend** (2026-12-25 and 26, owner's « look closely about those 2. Try to find
  angles to break legend (with potential plays from the others) and let's try to see if Respect misses something else. Go with A »). Same command and seeds
  (101 to 148), each table played once per version, stopped at the first win. One rule changed: a doubt is answered by ten on-time deliveries
  ([13](../mechanics/13-reputation.md), `TRUST.answer`). It also has the vote rule « Your respect wears down its infamy », not yet in the sixty games above. The rest is how
  the experts play ([16](../mechanics/16-ai.md)). Expert players only, no human game: not a population, strategy or full balance pass.

  | First win | Sixty games above | Doubt rule, better Respect, record race | And the inquiry's money, a sound first ship |
  |---|---|---|---|
  | Legend | 27 | 26 | **19** |
  | Respect | 3 | 17 | **23** |
  | Shadow | 11 | 3 | **5** |
  | Sole master | 1 | 1 | **1** |
  | Nobody in ten years | 6 | 1 | **0** |

  - Beyond luck (Fisher's exact test, 48 against 48): Respect 3 to 17 and 3 to 23 (under 1 in 1,000). Not proven: the Legend's 27 to 19 (15 chances in 100 of
    such a gap by luck), the Shadow's 11 to 5 (17 in 100), Respect's 17 to 23 (30 in 100). Wins come at 4.1 to 10 years; middle: Respect 6.4, Legend 6.6, Shadow 5.8.
  - **Respect**, last set: countdown started 31 times and finished 23 (16 and 3 before), press office bought before it 29 times of 31 (4 of 16 before),
    gone before the end 13 times (22 before). Growth alone (eight companies of one road, two years, geometric mean, 96 companies each): 16.6 M$ before, 19.1 now, about what a
    pure money player makes from the same home ports. The gap (+15 %) is within the noise of that test.
  - What it still lacks: the fifth deed comes last (middle 5.4 years) and the five are nearly always the same (Lanceur d'alerte, Le Juste, Mers propres,
    Corsaire, Sans tache). « Partenaires fidèles » was never won in either set (6 or 7 shippers of 10 at best, 2 or 3 in the middle game), « Main tendue » 3 times, then once.
  - **Legend**, last set: countdown started 24 times and finished 18; a win comes 5.3 months (middle) later than without inquiries (4.3 before). It earns no more per ship than the
    Sole Master (year four, middle set: 16.1 M$ of freight a month on 11 ships, 11.8 on 8); it owns more ships, on credit (46 M$ of debt against 21). When its countdown starts it is 2 to 3.5
    times richer than the Sole Master (middle): a buyout is out of reach by then.
  - **Shadow**: over the three sets, 17 of its 19 wins came in games where the Respect player was gone before year four. Respect now lives longer, and the compass falls
    more slowly: 28, 39 then 44.5 at year five (middle). That fits his « let respect players to wheight more on the game », but it leaves the Shadow few wins.
  - **Sole master**: two rivals out in 4 games of 48 (7 before); Respect gets bought less often. Still one win.
  - A first replay stopped after 18 games paid for records from the start: the Shadow and the Sole Master were about half as rich at year two. The race now waits
    until a dollar no longer grows fast in the fleet. In the last set the Sole Master and the Legend are 10 and 9 % poorer at year two than in the sixty games, the Shadow 4 % and Respect 29 % richer
    (48 tables, geometric mean): all within the noise, about a third either way.
  - **The first ship** (192 starts of the first replay): 19 companies went more than 1.5 M$ past their cash with the price and the repairs; 5 of them were ruined in the
    year, none of the 173 others. Corrected (`PLAN.opening`); none ruined in the last set.
  - **One open inquiry shields the Legend** (its 18 wins of the last set played again, the war room read every five days). Its countdown runs again as soon as it has five
    places free of inquiry, mostly when it wins one more record. The first inquiry then stops nothing but stays open until its record is proved again, and one attacker
    per lever keeps every other rival out ([14](../mechanics/14-rivalry-takeovers.md)). While the last six months ran, another inquiry would have stopped the countdown on 132 days of 180 (middle), and
    the lever was taken on every one of them in 17 wins of 18 (free for about ten days in the other). A rival had both the money and the right to play it on 87 days (middle; never in 2 games). Contesting the record slowest to prove, the
    new experts' choice, keeps the lever longer: 15 countdowns of 24 met a single inquiry, against 4 of 29 in the sixty games. A second inquiry was proposed, then dropped: in 6 of
    the Legend's wins Respect was already in its own six months, so it would mostly pass wins from one leader to the other.
- **The last set read again, no new game** (2026-12-26, owner's « what is the 2 small tweaks you are proposing to make legend win a bit less, respect a bit less, and the
  other 2 more? »). Read in the records and the code; nothing below was played with the new rule.
  - **What stops the Shadow is a fallen star.** 39 of 48 had everything ready once; rivals played « Faire tomber un contact » on 23 of them, on 21 within a month of being
    ready. Winning a star back took about 4.4 months (middle of the time between two such moves, so at most that), against 1.7 for a doubt on Respect and 2.8 for an inquiry on
    the Legend. In 3 of the Legend's wins (seeds 113, 141, 148) the Shadow was mainly waiting for a star; perhaps in 130, 134 and 135 too, and in one Respect win (144). In 141 the
    star of Puerto La Cruz, lost at 4.8 years, never came back before the end (7.35): four dark jobs and two favours for that gang by 5.4, and no parcel in the record. Built: any two missions bring the star back (`MAFIA.regain`, [11](../mechanics/11-grey-black-trade.md)). **Not measured.**
  - **What stops the Sole Master is cash, more than the vote.** After year three, when it was twice a rival's size with an attempt in hand, cash was missing in about 357 months and the vote under
    30 % in 127. The later winner was within its money in 2 of Respect's 23 wins and 1 of the Legend's; with half the price paid by the target's own ships it would be 6 and 3 (and one
    Shadow win), before counting attempts and votes, and never all three rivals. Proposed, not picked.
  - Asking for 20 deliveries instead of ten to answer a doubt would lengthen Respect's countdown from about 10 to 15 months (middle, recomputed on its 23 wins), mostly for the Legend's profit. Dropped.
- **Twenty full games on v0.109, with the Trident** (2026-12-27, owner's « 109, let's test with everythign »). One Very hard expert per victory (`--path all --new --rotate
  --seed 101…120 --years 10 --difficulty tresdifficile --play-on`: a game goes on to year ten after its first win, without that path). The seats are human companies, so a
  test-only switch let them play the Trident as the game's own Very hard rivals do; no rule changed. Compared with the last 48 games (v0.107 rules, no Trident): the
  rules differ and twenty games is few.
  - **It runs**: 200 summers, no crash, no NaN; the September evening and the summer window of every game that came up opened in Chromium without an error.
  - **First wins**: respect **9** (middle 6.9 years), legend **9** (6.5; one by the shadow player, one by the sole master's), shadow **2** (5.2 and 7.9), sole master **0**.
    Middle of all: 6.9 years, against 6.3 in the last 48 (6.3 too on the same twenty tables, won 8, 9, 2 and 1). Same picture.
  - **The star that comes back** (`MAFIA.regain`) works: about 2.6 months to have it again (middle, 36 stars) instead of 4.8, read at the first mission done with four stars.
    Rivals strike more: 40 « Faire tomber un contact » before the first win, against 29 on the same tables. So the Shadow wins no more than before.
  - **What stops the Shadow now is the compass.** 18 of 20 had the blacklist and the four stars, around year 3.9, but the compass came down to 10 in 7 games only. From year
    3.5 to the first win (136 summer saves, the last closed month of each) it takes 2.3 points a month off; reputations (0.9), good deeds (0.9, nearly a third of them its own),
    the drift (0.8) and the council (0.4) give 3 back, and the compass stays near 44.
  - **What stops the Sole Master is size, then cash.** Richest of the four at 8 first wins of 20, but in 184 summer saves from year 2.5 it was under twice the worth of the
    Shadow in 115 and of the Legend in 110. One rival bought in 7 games (9 of 20 tables before), never two before the first win; no offer at all in 10 games.
  - **The tools of v0.108**: « Free a port » and « Reopen a record » never used. In the saves, the Respect player lacked office level 3, or 5 % of its worth in cash, or
    was already in its six months; the others lacked the money or a size record to pledge, and the Shadow is on the blacklist. « Force a sale » twice, after a first win.
  - **The Trident's winners** before the first victory: legend 42, sole master 31, shadow 29, respect 25. With four companies left, the richest won 32 of 107 and the poorest
    15. First winners had won a third of the tridents played until then; three had none. The winner held « Le grand capitaine » at four
    first wins, two of them legends, never as the fifth record it needed.
  - **Summers nobody won**: 15 of 200, of which the granary 8 of 10 (8 to 98 % full; at a goal of 0.25 the same grain fills 6 of 10), the bottle 2 of 6, the makeover 2 of 8,
    the odd partners 2 of 9, the promise 1 of 7.
  - **Few takers**: a single delivery won a harbour in 3 summers of 6 (*Two cities*); at most two entrants in 6 makeovers of 8.
  - **Money prizes**: a tenth of all companies' worth is commonly 20 to 60 % of its winner's own. In a first summer Leo's ship is worth 6.4 to 8.4 M$, more than the tenth
    (`yearShip` gives the cheapest new ship when none fits), for companies of 4 to 14 M$; two of its five winners won the game.
  - **A flaw of the computer players**: in *The message in a bottle* they often sail the lent coaster empty until its box is spent (all four at a loss in 2 summers of 6, three
    of four in another). The planner values the port of arrival as if the ship had the company's whole purse, while she only has her own box. Fixed on 2026-12-28 ([19](../mechanics/19-trident.md)).
  - **Correction on the granary** (2026-12-28): the 2 summers of 10 come from the test players in the four seats. The same ten summers replayed from their saves with the
    game's own Very hard leaders fill it 7 times of 10 (v0.110), 9 once they were taught to fill it together. Replays start with the leaders' memory empty, and how much of the
    gap comes from that was not measured.
- **Do ship prices make sense?** (2026-12-29, owner's ask; no game run.) Read from the accounts of 7,865 ships kept six months or more in 40 recorded
  leaders' games (rules around v0.062, before trade on credit was toughened), and checked with a calculation on the v0.111 formulas: one ship at a time,
  contracts only, a normal market.
  - **Yes overall**: over the models still built, price and yearly earnings go in the same order (rank correlation 0.90 in the games, 0.94 in the calculation). Most
    pay for themselves in 2 to 3.5 years.
  - **Old tanker, too dear at 35 M$**: 4.2 M$ a year, 3.2 of repairs, and about a quarter of them lost money whatever was paid. For the same 8 to 12 M$ it earned 4.5 a
    year, an older MR tanker 11.3. The calculation is kinder (14.7 against 17.6).
  - **LPG carrier, too dear at 58 M$**: 11.6 M$ a year, five years to pay for itself, the slowest of all.
  - **ULCC under the VLCC, right**: 30.5 M$ a year against 44.4 in the games (24 ULCCs only), 56 against 75 in the calculation; it enters 8 ports against 13.
  - **LNG carrier and giant container ship**: about 100 M$ a year each, more than twice the next model. Whether owning them decides who wins was not checked; no change.
  - His pick: old tanker 35 → 20, LPG carrier 58 → 45. In the calculation a 34-year-old tanker then costs about 7 M$ instead of 12 and an LPG carrier pays for itself in 2.5
    years instead of 3.2. A third of the old tankers for sale cost less than 5 M$, against one in ten before. **Not played.**
  - Checked the same day on the last day of twelve robot games on v0.111 plus bug fixes (old prices; 272 ships kept six months or more, a company that never plays left
    out): same picture. Rank correlation 0.87; old tanker 2.0 M$ a year against 10.5 for the MR; ULCC 25 against 39 for the VLCC; LNG carrier 99, giant container ship 85; not
    one LPG carrier kept six months. Only ships still owned that day can be read. Two sums say nothing about a ship and are taken out: goods bought and still on board, and
    the War room's price wars, booked on one ship (up to 114 M$).
- **Two deeds for one record, with and without, on v0.116** (2027-01-01, owner's « test if in the current patch, removing 2 deeds and misdeed for a record could improve balance
  [...] check if Legend victory wins less but still wins a bit without deeds? »). Thirteen starts played twice, once as published and once with `BADGES.places` at 0
  (`--path all --new --rotate --seed 101…113 --years 10 --difficulty tresdifficile --play-on`, stopped at the Legend's win). No crash, no NaN. **The rule was not changed.**

  | | Two deeds for one record | Without |
  |---|---|---|
  | Legend wins within ten years | 8 of 13 (middle 7.1 years) | 9 of 13 (7.7) |
  | First win: Legend / Shadow / Respect / Sole Master | 4 / 9 / 0 / 0 | 5 / 8 / 0 / 0 |

  - It changes nothing that thirteen pairs can show. With the rule, every winner held 5 to 8 real records at the end. It started the countdown sooner in 8 games (a few days to
    1.6 years), but the three stunts set the date: of the 12 wins whose stunts were recorded, 8 came the day of the last one (the harbour fight 5 times, around the world 3).
  - One Legend win in each version is the sole master's player.
  - **Limit of the test, found afterwards**: the seats are human companies, and nobody answers the navy's free call for them (`navyDaily` waits for a human; +8 on the compass, at
    most every 90 days). No free operation in the 19 final states kept, 12 paid ones. A computer rival answers it in a real game. Respect is handicapped, in both versions alike.
- **Why Respect wins so little lately** (2027-01-01, owner's « can i get an analysis on why respect wins so little », « lately »). The same 26 games read again next to the twenty of v0.109
  (compass read in January, June and September); no new game.

  | | v0.109, 20 games | v0.116, 26 games |
  |---|---|---|
  | Fifth deed (middle) | year 5.4 | year 5.1 |
  | Six months started / finished | 15 / 14 | 16 / **0** |
  | Compass at year 4 / 5 / 6 (middle) | 34 / 42 / 56 | 6 to 10 / 6 to 14 / 5 |
  | Bought before its countdown | 5 | 9 |

  - **The six months count only at a compass of 75** (`VICTORY.repOrder`, v0.110). In 12 of the 14 wins of v0.109 the middle reading was 69 or less. In 15 of today's 16 countdowns the
    compass never read above 47; no day had counted in any countdown still running in the final states kept. Six months without the condition, at v0.109's pace from start to win (1.1
    years in the middle), would come before anybody's win in 10 of the 26 (an estimate: rivals would have played differently).
  - **The Shadow pulls harder**: pirates supplied about twice a year from year two (-8 each, v0.110), and five points off the neutral point each time (v0.113): 45 or 50 at the end in 17 of 19
    final states. « Loi du silence » now smothers every good deed (v0.116), 75 times in the 26 games.
  - Lowering the 75 to 60 alone would change nothing in these games. Respect bought more often (13 of 26 against 6 of 20, by the sole master each time it is known) may be luck.
  - **Decided** (owner, 2027-01-01): no compass in Respect's victory any more; two navy operations during the six months instead ([15](../mechanics/15-victories-honours.md), owner's
    notes). Not replayed yet.
- **Sixty-four games on v0.117** (2027-01-02, owner's « let's play even more. go with 64. »). Seeds 101 to 164, ten years, four Very hard computer companies, each holding one victory
  plan for the whole game; home ports and table order turn with the seed. After a win the game goes on without that victory. No crash, no NaN.

  | | Respect | Shadow | Legend | Sole Master | nobody |
  |---|---|---|---|---|---|
  | First win (64 games) | 33 | 15 | 11 | 2 | 3 |
  | Middle year of those first wins | 6.8 | 6.5 | 6.7 | 3.7 | |
  | Wins within ten years, other wins set aside | 40 | 15 | 26 | 3 | |

  - **New seats, so not comparable with the 26 games of v0.116**: these are real computer companies, where the earlier test players were human seats that never answered the navy's free
    call, and whose rivals did not watch the Shadow's cargoes. Use computer companies for the next test of a whole game.
  - **Respect**: still in the race, it wins 33 games of 46; 40 of its 45 countdowns finish. Rivals sow about five doubts during a countdown, which stretches the six months to eleven. The second
    navy operation was never what it waited for (won 0.4 year after the start in the middle).
  - **Legend** starts its six months at the same time as Respect (year 5.7 against 5.9) but takes twice as long (2.0 years against 0.9): 17 of its 26 wins come the day of the last stunt.
    - « Round the world » was never finished in 17 games. In 33 of 90 yearly saves with that stunt still to do, the ship on tour had been docked without a cargo for more than three days; after 25 days
      (`AIM.tired`, `sim/brains/stunts.js`) another ship starts from zero. Game 117: dropped with 335° behind her.
    - The crew fight came 1.7 years after the start in the middle, and never in 10 games. The computer does nothing for it: 2 % a day in a port where rival crews meet.
  - **Shadow** wins 12 of the 18 games where Respect was bought first, 3 of the 46 others: the navy's operations hold the compass up (+14 a year).
  - **Sole Master** buys at least one rival in 29 games (41 purchases, 22 of them with investors called the same day), rarely all three. 7 to 10 ships from year four on, when Respect and Legend
    have 11 to 18: a June meeting that earns attempts earns no ships.
  - **Companies without a ship**: in 8 games one of the four spends more than two years without any (up to nearly ten), its debt under its credit limit, so no bankruptcy, and too little cash to
    buy one (three of them are then bought for next to nothing). 5 of the 22 companies whose first ship was an old tanker ended so or went bankrupt early, 7 of the 234 others. One came back: it won Leo's race in year four, then the game in
    year nine.
  - **Estimates from the same records, not played** (rivals would have reacted): with the trip round the world finished within a year, first wins would be about Respect 29, Legend 19, Shadow 12;
    with the fight too, Legend 30, Respect 23, Shadow 9. Dropping the Shadow's compass number, with two supplies to the pirates instead: Shadow 31, Respect 21, Legend 7. Giving the
    Shadow's countdown Respect's thirty days of grace changes nothing.
  - **Two computer mistakes corrected** (owner's yes 2027-01-02: « ok for your 2 adjusted fixes then »), no rule changed, no new balance games:
    - The trip round the world. The ship was not waiting for a better price: in 37 of 39 yearly saves where she lay empty, the port had no cargo that led on (27 had none at all for her). Tankers and reefers were
      sent, which never find a cargo in every port. She now plans the whole way first. Checked by playing on from saved games: on the finished version 12 trips of 12 ended, in 46 to 108 days.
    - The old tanker as first ship. The ship is good: 144 bought in year one and still owned after two years earned 6.9 M$ a year in the middle (price 3.1), 6 lost money. Alone and with its repairs unpaid it ruined
      5 starts of 22. Repairs now fit in the cash and their money waits. First four months of 12 of these starts played again: 4 of the 5 lost ones stand at 5.7 to 6.5 M$ instead of 0.8 to 3.2; the fifth (game 131)
      goes the same way as before, its trouble came later; of the seven others four unchanged, two higher, one slightly lower.
