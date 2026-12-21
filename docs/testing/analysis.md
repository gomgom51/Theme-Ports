# Reading what the computer leaders do — the analysis report

Owner's ask (2026-12-20): runs gave win counts only, and what went wrong inside a game came out only when the AI builder
happened to mention it. He wanted to judge each computer leader on **its role, its decisions and the opportunities it
chased**, with **its trajectory month by month** (ships, cash, goals, the shareholders' promises). Owner's pick
2026-12-20: option A, **an automatic report** (proposal doc: https://claude.ai/artifact/C2RDfFEvmjFq31wqccJ4wE). Option
B (an independent coach, a separate Claude that never built the brains and reads each run) was not picked.

It is a tool, not a test: nothing runs in CI, and **nothing runs without Clement's go** (say what runs, why, how long).
It reads the brains from outside and never changes them: the brains stay with the computer-players thread.

## Command

```sh
node tools/analysis/run.mjs [--path leaders] [--seeds 1-8] [--years 12] [--jobs 4] [--out dir]
     [--ref name=branch] [--ref name2=branch2] [--play-on]
node tools/analysis/report.mjs <dir> [<dir2>] [--label a,b] [--out report.html]
node tools/analysis/accuracy.mjs <dir> [--json accuracy.json]
```

- `run.mjs` plays the games (each one a `tools/experts/play.mjs --record`, `--jobs` at a time), then writes
  `report.html` in `--out` (default: a dated folder under the system's temp folder, outside the repository), with each
  game's `record-N.json` and `log-N.txt`.
- `--path`: as `play.mjs`. `leaders` (default) = the four computer leaders against each other; `all` = the four expert
  players; one path = its expert against three of the game's rivals.
- `--ref`: play another version in a detached git worktree, with today's analysis tools and `play.mjs` copied in (older
  versions lack `--record`). Two `--ref`: both versions on the same seeds, and one report that compares them.
- `--play-on`: a win does not stop the game; that path closes and the game goes on with the others, so one game can
  give up to four wins (more wins to judge the victory % against). `run.mjs` then also writes `accuracy.txt` (below).
- `report.mjs` rebuilds the page from saved records (after a change to the checks, or to put two runs side by side).
- One game: `node tools/experts/play.mjs --path leaders --seed 1 --years 12 --record /tmp/r1.json`.
- **Cost**: the same as the games themselves (one 12-year leaders' game is 1 to 3 minutes on one core; eight games take
  about 3 to 5 minutes on four cores). The recorder adds a few percent.

Clement cannot open files in the project folder: publish the page as an artifact (it is one self-contained HTML file)
or attach it.

## What the recorder keeps (`tools/analysis/recorder.mjs`)

It wraps a few methods of the shared brain (`Expert` in `web/js/sim/brains/base.js`: `note`, `spend`, `choose`,
`buyPlan`, `buyListing`, `orderNew`, `purseMonth`) and reads the game state once a day. It draws no random number,
writes nothing in the state, and calls none of the functions that keep a value for the day or the hour (`frontRunner`,
`threatTo`, a brain's `spendable` / `sprint` / `promiseBehind` / `reserved`) except right after the brain itself did, in
the same hour: a game with `--record` plays exactly like one without. If a brain method it wraps is renamed, the
matching part of the record stays empty (the game still runs): keep the names, or update the recorder.

- **Every month, every company**: cash, debt, credit limit, net worth, ships and orders, the pact's ship limit, buy
  attempts and bank ceiling, the plan's savings (purse), office level, trust, virtue, reputation, deeds, records (as the game counts them),
  blacklist, closeness to each victory (`sim/closeness.js`, with and without the countdown part) and the medal
  progress, last month's income, costs and result, idle and laid-up ship share, days over the credit limit; what the
  plan spent by line, what went into the savings and why not (no profit, cash under its safety line, fleet still
  growing, capped), plan steps taken (and their cost) and refused (no savings, profit promise behind, too dear),
  ships the plan tried to buy and bought; **where the plan is stuck** (below).
- **Ships**: each one in and out (start, used, new, acquired at a takeover; sold or lost, changed hands), its price,
  the yearly result the brain expected when it bought it (`yieldOf`) and what it really earned (`shipYield`); since
  recorder version 2, its books by line (`book`: freight, fuel, repairs…), its timetable in % of hours (`time`), its
  laden and empty miles, trips and late deliveries, so the same model can be compared between two companies.
- **Honours** (recorder version 3): finished voyages per company and year by kind (contract, aid, trade, ballast, dark),
  each new best voyage of a company above 2 M$ (ship, kind, cargo, route, profit after the voyage's costs, as « Le coup
  de l'année » counts it), every pirate attack on its ships (zone; repelled, looted or hijacked), and monthly its on-time
  streak, best streak, best voyage and attacks repelled.
- **Victory road** (recorder version 4, on versions with `sim/closeness.js`'s road, from PR 305): every month and every
  open path, the % (`f`), the estimated days to win (`eta`, `null` = not at this pace), each part as `[key, id, %, days
  (−1 = never at this pace), length]` (a sole master rival adds its steps: size, cash, vote, or debt, cash, claim, each
  `[key, %, days, length]`), and for sole master the reason shown when there is no date (`stuck`).
- **War room and the reputation hold** (recorder version 5, from v0.058; owner's pick 2026-12-20, « Measure first »
  on the trust gap of the reputation countdown): every war room move once, the day it starts (`war`: attacker, target,
  move, route, level, resources paid, points and the score hit for « Semer le doute », and whether the target was
  holding its reputation countdown, with its trust and virtue after the hit); every month each company's trust target
  (`trustTarget`, `sim/trust.js`) and, while it holds « La plus respectée », its days held, paused by a doubt and spent
  under 100 within the 30-day grace (`repHold`: `days`, `paused`, `grace`).
- **Empty trips and refused jobs** (recorder version 6, owner's go 2026-12-21, after reputation leaders' ships earned
  a third of the same hulls under domination): every month, for each brain, `jobs`: `looks` (a free ship looked for a
  job), `paying` (at least one paid), `waits` (it looked and stayed 12 hours), `refused` (jobs the plan's `keep` threw
  out: for reputation `oil`, `dirty` ☣, `deadline` margin), `empty` / `emptyNm` (departures with nothing aboard and
  their miles, by reason: `reposition`, `yard`, `aid` run, `salon`, `plan hook`, `dark`, `other`). For the reputation
  brain only, a probe: the same jobs without its rules (`keep`, `avoidEmbargo`, `portBlocked`, `skip`), read-only;
  when the best of those paid more than the best it had, `lost` counts the rule that removed it (`oil`, `dirty`,
  `deadline`, `embargo`, `blocked port`) and `lostM` the money left (the profit-per-day gap over that job's days, M$).
- **Offers and claims**: each one with its price, odds and fate; one that fell through keeps the game's reason and the
  buyer's net cash against what it needed on the day.
- **Shareholders' meetings**: last year's promise (kind, tier, reward), its verdict with have / need, the new promise,
  the ship limit, buy attempts and bank ceiling.
- **Opportunities**: golden deals and aid calls (who had a free ship that could reach the loading port in time, with
  the right hold, size, speed and trust; who took it), announced city tenders (who had a free empty ship with the right
  hold that could load the good at a port exporting it and reach the city before the tender closed; who delivered;
  records before recorder version 2 had no distance or deadline check, so the report ignores their tender reach), rivals buyable or breakable for a company on the sole master plan (the window, and whether an offer or
  a claim came in it), each year's boat show entries.
- **Threats**: each countdown (`clockOf`) and each 75 % medal alert, and when every other leader answered (a counter
  aimed at that company, or a campaign against it).
- **Notes**: what the brains wrote they did (`note`), sorted by kind (buy, sell, takeover, campaign, counter, pact,
  salon, council, dark).

### Where the plan is stuck

The first step not cleared, each month:

- Sole master: office level 3 first; then the most advanced gate among the rivals left: can act (bid or claim
  possible), cash short, no board attempt, waiting after a refusal or reprieve, rival in debt but not its top
  attacker, shareholders would refuse / never sell, no rival small enough (with the size ratio).
- The other paths: the weakest part of the closeness scale (reputation to 100, deeds k of 5, office level; records k
  of 5 held; infamy to the blacklist, gang stars, the order of the seas down to its line, the pull), then the countdown
  once every part is done.

## The page (`tools/analysis/report.mjs`, `page.js`, `page.css`)

1. **Patterns across games** first: each signal, how many leaders and games, by starting plan, every case linked.
2. **Results**: each game's winner, each leader's start and end plan, outcome and three grades.
3. **Games**, one tab per seed: net worth of every company; a card per leader with its grades and signals, the
   « stuck » ladder, four monthly charts (ships vs the pact limit with buys ▲ and sales ▼; cash, debt and credit limit;
   closeness to each victory with plan changes ◆ and rival countdowns shaded; plan savings and spending), and tables
   (promises, ships bought and how they paid, offers and claims, opportunities in reach, rival countdowns, notes, the
   monthly numbers).
4. Two runs: a side-by-side table first (wins by path, games with no winner, median first win, each signal's count).

### Grades and signals (`tools/analysis/checks.mjs`)

Three areas: **role** (does it play its plan), **decisions** (money and fleet), **opportunities** (what it let pass).
A grade is *failing* with one serious signal or three signals, *weak* with one, *good* with none. The thresholds
(`CHECKS`) are the tool's, not game rules:

| Signal | Area | Fires when |
| --- | --- | --- |
| Stuck on the same step | role | 36 months or more on the same stuck step |
| Plan not moving | role | the plan's closeness (before any countdown) gains under 5 points in 24 months |
| Plan changes | role | 3 changes of course, or 2 within 2 years |
| Buy attempts it could not use | role | 12 months holding buy attempts from the shareholders while no rival can be bought (too big, or its shareholders would refuse) |
| Idle cash | decisions | 12 months with net cash over 30 % of net worth (and 5 M$), fleet not growing, under the pact limit |
| Rich, but held at the shareholders' limit | decisions | 24 months at the pact's ship limit with net cash over 30 % of net worth and 20 M$ (and which rewards its promises asked for) |
| Fleet stalled while profitable | decisions | no hull added in 24 months, profitable, under the pact limit |
| Plan savings empty | decisions | 12 months under 1 M$ saved while plan steps are refused |
| Debt over the credit limit | decisions | 6 months with 15 days or more over the limit |
| Promises not kept in a row | decisions | 2 shareholders' promises in a row short or broken |
| Company without ships | decisions | 3 months with no ship and no order |
| Bought, then gone within a year | decisions | 2 ships or more (split by the brain's own sale notes: swapped for a better ship, sold over the limit, to cover an overdraft, gone without a note) |
| Ships earning far less than expected | decisions | 2 ships or more held a year at under half the expected yearly result |
| Ships waiting in port | decisions | over 25 % of ship-days idle |
| Offers and claims falling through | decisions | 3 or more on the day |
| Campaign money with nothing to show | decisions | 20 M$ or more on campaigns, over 20 % of the game's whole result, and no claim filed |
| Ships earn far less than rivals' | decisions | result per ship and year under a third of the other leaders' median |
| Same ships earn less than in rivals' hands | decisions | 3 hulls or more of one model (kept half a year) earning under a third of that model's median at the other companies in the same game: the plan's trip rules, not the hulls |
| Rival in reach, no move | opportunities | a rival buyable or breakable 30 days with no offer or claim |
| Late or no answer to a rival countdown | opportunities | no counter or campaign within 60 days |
| Aid calls left to others | opportunities | reputation plan, 3 calls in reach taken by others or expired |
| Golden deals left | opportunities | 5 deals in reach and at least half of them left |
| City tenders skipped | opportunities | any plan, 5 tenders a free ship could have served in time and nothing delivered |
| Boat show skipped | opportunities | reputation plan, 2 shows with no ship entered |

**Every failure found by hand in a game becomes a new check here** (owner's pick: the report learns). A new check gets
its line in this table.

## Is the victory % right? (`tools/analysis/accuracy.mjs`)

Owner's ask (2026-12-20): measure whether the victory % and its time estimate tell the truth. The tool plays nothing:
it reads the records of a run made with `--play-on` on a version that has the road, and prints six checks.

1. **Wins**: the winner's estimate 24, 12, 6 and 3 months before the win, against the time it really took; its rank on
   that path's % 12 and 6 months before; its % two years before.
2. **Parts**: every month, each unfinished part's days (a level, a record, a deed, a rival, a country's stars, the order
   gauge, a running countdown) against the day it was really done. Close = done within half to double the estimate;
   a sole master rival's steps are judged the same way (`rival.size`, `rival.cash`, `rival.vote` once the vote runs…);
   also counted: never done though due before the end, left the road first (a rival taken out by someone else, a record
   no longer among the nearest five), due after the end. Wins are rare; parts are done often, so they judge the pace.
3. **False alarms**: months that said a win would come before the end of the game when none came, and why the race
   ended (another company won that path, the company left the game, the game ended).
4. **Drops**: each monthly fall of more than 5 points, sorted by cause (a part went back, the road changed, or only the
   parts' lengths moved), and the share of all movement in the % that came from real progress.
5. **« Not at this pace »**: the share of months with no estimate per path, the part with no pace, and for sole master
   the reason shown to the player.
6. **Alerts**: crossings of 75 % and 90 %, and how many were followed by that win within 18 months.

## Changing it

- A new field in the record: `recorder.mjs` (`sample` for monthly values), then the page (`page.js`) and, if it
  judges, `checks.mjs`. Bump `recorder` in the record's meta when a field changes meaning.
- Text on the page is English; code comments French (`docs/code-health.md`).
- Check the page on synthetic data before a run: a record is plain JSON, and `report.mjs` builds a page from any
  folder of `record-*.json`.
