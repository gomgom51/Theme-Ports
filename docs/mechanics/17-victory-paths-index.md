# 17 — Victory paths: every function and value that depends on the path

The owner's ask (2026-12-18): « keep track of every function and value that is going to act depending on the victory type,
because all of this is going to be entwined after. And we will probably have to rework legend and maybe a bit
respect… ». This page is that list. When a victory's rules change, walk it top to bottom: every line here reads the
victory's rules, its progress, or its name, and may need the same change. The rules themselves are in
[15](15-victories-honours.md); the computer players in [16](16-ai.md).

Paths: `domination` (« Seul maître à bord »), `reputation` (« La plus respectée »), `legend` (« Compagnie légendaire »),
`shadow` (« La flotte fantôme »), plus `riche` (« Le plus riche », the time limit) where advisors and the judge use it.

## Two scales of « how close »

| Scale | File | What it counts | Who reads it |
|---|---|---|---|
| `victoryProgress(state, c, kind)` → `{ frac, eta, parts, won }` | `sim/victory.js` | `parts`: the steps shown on the victory page (rivals out, records held, deeds done, level reached, hold days); `won`; `frac` and `eta` (days left while a countdown runs) come from the road below (`setRoad`), the same % everywhere since 2026-12-20 | Players: medal rings on the rail (`main.js updateVictoryRail`), the race on each medal's page (`ui/victory.js raceTab`, `raceProgress`), the advisor's objective medal (`sim/advisors.js advisorGoal`); the official 75 / 90 % alerts (`victoryDaily`, `VICTORY.alerts`); Max's « À freiner » line and card block (`rivalMarks`, `rivalsToBlock`); Grace's council advice (`councilAdvice`); the old AI's target (`sim/plots.js bestFrac`, `aiTarget`); the war room's computer moves (`AI_WAR.from` 60 %, `bestPath`, `pathFrac`) and a partner's « ahead » rule (60 %, `aheadOf`, `sim/warroom.js`); the experts' `progress()` and `imminent()` (`sim/brains/base.js`); the judge's lagging part `lagOn` (part labels) |
| `closeness(state, c, kind)` → `{ frac, eta, parts: [{ key, id, frac, pts }], … }` | `sim/closeness.js` | The road (owner 2026-12-22): fixed points per part (`ROAD`), % = points done; 75 = everything ready, 75 to 100 = the last stage; no pace, no estimate (doc 15) | Computer brains: `threatTo` (who to counter, `sim/brains/counter.js`); the on-course judge `standOn` / `raceTop` (`sim/course.js`); the advisor's « En tête » line and card block (`sim/advisors.js leadLine`, `leadWhy`); the victory page's sentence (`stuck`, `ui/victory.js`); the monthly log `company.closeLog` (net cash) |

A rule change usually touches both: `victoryProgress` (the steps on the victory page, `won`) and the matching road in `closeness` (its parts and their points in `ROAD`, which must add up to 75 before the last stage).

## Rules and numbers

| What | Where | Paths |
|---|---|---|
| `VICTORY` (hold days per path, `retell`, rep level and deed count, legend record count, shadow order line, alert steps) | `sim/victory.js` | all |
| `VICTORY_INFO` (name, icon, rule text), `VICTORY_KINDS` | `sim/victory.js` | all |
| `victoryOn` (a path switched off or already won) | `sim/victory.js` | all |
| `victoryDaily` (countdowns `repHold` / `legendHold` / `state.shadowHold`, alerts, the win) | `sim/victory.js` | all |
| `dominationRivals` (sole master: every rival out), `shadowLead` (12-month pull) | `sim/victory.js` | domination, shadow |
| Buy or break: `TAKEOVER` (size, offer, fee, odds, `minLevel`), `BREAK` (claim: `overLimit`, `breakerOf`, `canBreak`, `fileBreak`), `DISMANTLE` (blacklisted target), `sizeGauge`; attempts: places of the June promise `pact.tries`, `tierGives`, `buysLeft`; refusals that wear shareholders down `odds.worn`, `refusedBy`; the investors who pay what you lack: `INVEST`, `callInvestors`, `debtAfter`, `sellToFit` | `sim/takeover.js`, `sim/pact.js`, `sim/investors.js`, `sim/raidmoney.js` | domination |
| Records: `RECORDS`, `recordHolder`, `checkRecords` (be first over the bar, then do more), `HONOURS.solidFill` / `solidDays` (what counts); deeds: `DEEDS[id].progress` | `sim/honours.js` | legend, reputation |
| Blacklist `BLACKLIST.infamy`, stars `starIn` / `DARK_FLAGS`, order `ORDER`, `orderOf` | `sim/shadow.js`, `sim/mafia.js`, `sim/order.js` | shadow |
| The family's moves `FAMILY`, `FAMILY_MOVES`, `buyFamily`, `familyDaily`, `councilAhead`; reader `familyOn` (reports, council, customs tips) | `sim/family.js`, `sim/order.js`; bought in the war room, `ui/owntools.js` | shadow |
| Tools of the war room's second row: `OWN` (price, once a year), `callNavy` (call the navy); `REOPEN`, `startReopen`, `reopenDaily`, `duelOf` (reopen a record) | `sim/owntools.js`, `sim/navy.js`, `sim/reopen.js` | reputation, legend |
| Respect's two navy operations: `VICTORY.repNavy`, `navyWon`, `navyLeft` (`company.repNavy`); the operations `NAVY`, `navyDaily`, `navyDelivered` | `sim/victory.js`, `sim/navy.js` | reputation |
| Pirates supplied: `SUPPLY`, `startSupply`, `supplyMet`, `watchSupply` | `sim/supplies.js` | shadow |
| The war chest: `CHEST`, `buyDistressed`, `chestOf`, `raidCash`, `payRaid` | `sim/chest.js`, `sim/raidmoney.js` | domination |
| The stunts: `STUNTS`, `drawStunts`, `stuntState`, `stuntsCheck`, `tourArrived`, `fightWon` | `sim/stunts.js` | legend |
| Office tiers (`OFFICE_TIERS`, `levelOf`) | `data/offices.js`, `sim/core.js` | domination (level 3), reputation (level) |
| Saved fields: `repHold`, `legendHold`, `state.shadowHold`, `victoryMarks`, `closeLog`, `state.breaks`, `pact.buys`, `pirateHunt` | `sim/game.js` (new company), `sim/migrations.js` | all |

## Closeness and the lead

| What | Where | Notes |
|---|---|---|
| `closeness` per path (`dominationRoad` with `rivalOf` / `stuckOn` / `steadyRatio` / `steadyCash`, `legendRoad`, `repRoad`, `shadowRoad`; `levelPart`, `holdPart`, `recordReach`, `setProof`); `ROAD` (points per part) | `sim/closeness.js` | One road per path: change it with the path's rules |
| `LEAD_RULE` (front 0.5, ahead 0.15), `threatTo` | `sim/closeness.js` | The rival that threatens a company: counters start, the advisor names it |
| `raceOf` (every company at its closest victory, cached per day; the roads too), `closenessMonthly` (net cash log) | `sim/closeness.js` | |

## Computer players (leaders and expert bots)

| What | Where | Paths |
|---|---|---|
| `LEADER_ROSTER` plans (A 60 %, two at 20 %, one never), `planA` | `data/leaders.js` | all |
| `BRAINS`, `PLAN_LEANING`, `rollPlan`, `steer` (change of course) | `sim/leaders.js` | all |
| The shared shipowner and the plan's purse (option A, 2026-12-19): `options` / `choose` (real profit per day, goal step free within `BASE.tie`, else paid from the purse), `grow` / `improve` / `buyPlan`, `safety` / `room` / `budget` (the leader's appetite for risk `risk`), `purseMonth`, `sprint` / `spendable` / `spend` | `sim/brains/base.js`, `data/leaders.js` (`risk`) | all |
| One brain per path: `gain` (closeness gained by a trip), `slow`, `buyFilter` / `shipWish` / `yieldK` / `holdFleet`, `repositionBonus`, `day` (its plan's purchases), `keepWorking`, `council`, `defendWith`, `init` | `sim/brains/domination.js`, `reputation.js`, `legend.js`, `shadow.js` | one each |
| Hard and Very hard: one road per path (`gain`, `pull`, `lure`, `loss`, `hullGain`, `swapLoss`, `extra`, `needs`, `virtueCost`, `reward`, `within`), read by `Planner` (`calendar` and `purseMonth` follow the road's parts by their `key`) | `sim/brains/roads/master.js`, `respect.js`, `legend.js`, `ghost.js`, `sim/brains/planner.js` | one each |
| `imminent` (who is about to win: rep hold or rep ≥ 97 and 90 %; sole master at 75 % or with an offer or claim pending; shadow 85 %; legend hold) and the default defence (campaign: image vs reputation, ships otherwise, nothing vs legend) | `sim/brains/base.js` | all |
| Counters: `COUNTER` (effort, share of the fleet), `clockOf` (any countdown, or a sole master's last move: full effort and sprint), `recordToBeat`, `counterGain` (what the leader loses on his scale; domination: ship campaigns only since 2026-12-20; legend: beat his record by as much as possible, `recordGain` / `recordNeed` / `recordUnits` shared with the legend brain), `counterDay` (reputation: image campaign; shadow: ships campaign + customs tip; legend: families / armada buying), `counterCouncil` (shadow: « Chasse aux trafics »), `counterDenounce` (shadow: report dishonest shippers); leaders report through their brain (`leaderDenounces`, `sim/leaders.js`) | `sim/brains/counter.js` | one branch each |
| The judge: `COURSE`, `standOn`, `raceTop`, `lagOn`, `otherRoad`, `COURSE_WORDS` | `sim/course.js` | all + riche |
| The stunts, for every computer player: `stuntsDay` (picks a meeting or a ship), `stuntMove` (what each ship does), `stuntSells`, `AIM` | `sim/brains/stunts.js` | legend |
| Old AI: leanings (`conquerant`, `vertueux`, `batisseur`, `ombre`), `aiTakeover` (claims, then bids), `aiTarget` / `bestFrac`, `AI_VIRTUOUS` | `sim/ai.js`, `sim/plots.js`, `sim/game.js` (leaning by home port) | all |

## What the player sees and hears

| What | Where | Paths |
|---|---|---|
| Advisors: `ADVISOR_PATH`, `routeOf` (« La route » stages, the shared basics in `basicsOf`), `momentsOf`, `pathTips`, `heard` / `SAME` / `speak` (an advice is said once per game), `offRoad` (leaving the road), `hitLine` (hit by a War room move), `blockHow` (`BLOCK_HOW`, `BLOCK_EARLY`, the card) and `blockSay` (spoken), `farWarning`, `leadLine`, `leadWhy`, `ADVISE` (`growTo`, `growToLeo`); every spoken line in `ADVISOR_LINES` (`lag` by part of his victory) and `SHARED` (`block`, `blockEarly`, `lag` by path); the names and sums in them: `lagFacts` by path, `nearDeed`, `nearRecord`, `nearHonour`, `landsLeft`, `stuckOn` | `sim/advisors.js`, `sim/advisorfacts.js`, `data/advisorlines.js` | one each + riche |
| Advisors' watched values (Leo's records, Max's prey, the place of Max and Petruța, Grace's and Viktor's own limits), cheers (`PATHS`, `GOAL`, `YEARLY`, the last stretch and half of each path), library (`win` and `countdown` have facts per path; a way per advisor) | `sim/advisorwatch.js`, `sim/advisorcheer.js`, `data/advisorwatch.js`, `data/advisorbook.js` | one each + riche |
| Advisor choice and box: `pathRule`, `pathFull`, `SCREENS` (« Montrez-moi ») | `ui/advisors.js` | all + riche |
| Advisor's page: what is missing to win (`NEED`), the rival about to win (`warnings`), « Vos chances aujourd'hui » for each step (`STEPS`, `ALSO`, `NONE`) | `ui/advisorpage.js`, `ui/chances.js` | all + riche |
| Leaders' lines: `LEADER_LINES` (`counter`, `claim`, `claimOn`, `record`, `lostRecord`, `brag1`, `brag2` name a path, the days of a claim or a record) and `leaderSay`; what they remember (`LEADER_MEMORY`: a record, a claim, an offer) | `data/leaderlines.js`, `data/leadermemory.js`, `sim/leadersay.js` | domination, legend; brag and counter any path |
| Important notifications (legend countdown, takeover risk, claims, debt near the limit, pirate hunt) | `ui/alerts.js` | domination, legend |
| Victory pages (`victoryHead`: medal, goal in one line, tool, count, your place; `VICTORY_PARTS`: the race, each rival for sale on the domination one (`rankingTab`, `lotCard`), your harbour with what you have won, and the same for each rival, on the three others (`roadList`, `ui/roadlot.js`), with the stunts, the gangs and the misdeeds) | `ui/panels.js`, `ui/victory.js`, `ui/victoryart.js`, `ui/rivals.js`, `ui/companylot.js`, `ui/roadlot.js` | all |
| Rail medals and their rings | `main.js updateVictoryRail` | all |
| End songs and films (`END_SONGS`, `BY_KIND`, `END_FILM_LENGTH`) | `ui/jukebox.js`, `ui/endfilms.js`, `ui/bigendings.js` | all |
| New game: victories on / off (`settings.victories`) | `sim/game.js`, `ui/screens.js` | all |

## Owner's design notes

- 2026-12-18: « All the seas in % and the level of the player (which is key to actually reach win capability) » → the
  domination branch of `closeness` (since 2026-12-20, with the seas gone: the level and each rival's reach). « If legend player is at 0 records, but is at 90 % from achieving them, he's at 90 % »
  → partial credit in every branch.
- 2026-12-20: « these numbers are fucking stupid »; « build an elaborate system, based on the data available, weighting
  the different distances between the goals of the game and the estimated time you might have to reach those goals »;
  « the % has to rise when you are getting closer… Your code needs to give an estimate about how far is the win » → one
  scale, the road (doc 15).
- 2026-12-18: « This should be at the core of the behaviour of AI: watch who's starting to win, and what to do to prevent
  it from happening » → `threatTo` + `sim/brains/counter.js` for every brain. Sole master: « carry cargo in 1. his
  weakest sea 2. your strongest sea ». Legend: « use as much effort as possible to beat his record as much as possible
  (the thinnest margin will not bother him, if he did it once, he can do it again a bit more) ».
- 2026-12-18: the advisor names who leads and why (« because he sees this »), without naming the threshold; the leaders
  speak with their portraits when they act against you, parry or suffer your moves, and brag when close to winning (the
  official 75 / 90 % alerts, in their voice).
- 2026-12-21: Max and Petruța swapped paths (« mako on domination, and Petruta as the general advisor, knowing more of
  everything »): `ADVISOR_PATH` maps `petruta` → `riche` and `max` → `domination`; the path branches of `momentsOf`,
  `routeOf`, `pathTip` and the « À freiner » line now test the path, not the advisor's id; save format 11 swaps the ids.
- 2026-12-22: the advisors hold your hand (« so you do the right things in the right order to be efficient »): the five
  roads rebuilt as 8 to 11 short steps, the same basics first, then each path's own mechanics (doc 15).
