# Expert players — one per victory, playing in a player's seat

Owner's ask (2026-12-09): the rival AIs are personalities that do not play to win a given victory, so tournaments only
test the balance indirectly. "Design AIs from scratch that will try to win specifically in one of the 4 styles." The
experts answer one question the tournaments cannot: **what does someone who knows the rules get out of each victory
path?** A path an expert wins in two years is broken; a path an expert cannot win is closed.

They are a balance tool (not in CI). Their brains live in the game since 2026-12-18 (`web/js/sim/brains/`: the base and
one brain per path), because the computer leaders play with the same brains (`sim/leaders.js`, mechanics doc 16); the
runner stays in `tools/experts/play.mjs`. An expert keeps its single path: only the leaders change plan. They are the
« Experts » shelf of the tester catalogue ([../testing/profiles.md](../testing/profiles.md)). **An expert game is
`--path all` only** (the four experts against each other, owner's rule 2026-12-16); `--path X` puts one expert against
three of the game's rival AIs and serves only to debug that expert.

## Command

```sh
node tools/experts/play.mjs --path domination|reputation|legend|shadow|all|leaders [--seed 1] [--years 14]
     [--new] [--rotate] [--human-bids] [--difficulty normal|difficile|tresdifficile] [--home port] [--log] [--play-on] [--dump 1.5,3] [--out f.json] [--record f.json]
```

- `--path X`: expert X against three rival AIs, one per other leaning, on the tournaments' home ports (conqueror
  Houston, virtuous Vancouver, builder Gdańsk, shadow Puerto La Cruz). `--path all`: the four experts against each other.
- `--path leaders`: the four computer leaders against each other (`data/leaders.js`, their own home ports), as in a game:
  plans drawn from the seed, misses at Normal, changes of course printed (`>>>` lines, `turns` in `--out`). A check of the
  leaders, not an expert game.
- `--new`: the new experts (owner's ask 2026-12-24; `web/js/sim/brains/planner.js` and `roads/`, mechanics doc 16 « The
  new experts ») instead of the first ones described below.
- `--versus A,B`: for two victories, the first expert and the new one in the same game (four seats, no misses; owner's ask
  2026-12-25 « Make games against their old counterparts »). `--swap` swaps old and new (home port and seat order): play both, so
  that the seat favours nobody. The legend, which has only Hamburg, shares with Gdańsk.
- `--rotate` (with `--path all`): the seat order turns with the seed, the home ports every four seeds; play series of four seeds.
- **Buyout offers** (since 2026-12-25): with `--path all` and `--versus`, an offer on an expert is voted after a week, like an offer on a
  computer rival, because that is what a player meets. `--human-bids` brings back the rule of a human company (a month, and the six months
  its owner may ask for). Every expert game before that date used the human rule: in the twelve of 2026-12-25, the delay stopped 21 of the 33 offers of
  the new sole master before any vote, each time with the attempt and the fee lost. Read their sole master results with that in mind.
- `--difficulty`: the game's level (default Normal). With `--path leaders`, `difficile` and `tresdifficile` seat the new
  experts in the leaders' chairs, with 20 % of misses or none, as in a real game.
- `--home`: the expert's home port (default: one of its brain's `homes`, picked by the seed).
- `--log`: every important decision (ships bought and sold, dark jobs, campaigns, buyouts, council, fines) as it happens.
- `--play-on`: after a victory the game goes on without that path, like the tournaments, until `--years`.
- `--dump`: each expert's fleet ship by ship at the given years (status, cargo, condition, survey, fuel, value), for
  debugging a stall.
- `--out`: JSON with the wins, the seats, each expert's milestones (`marks`: first year it reached 3/6/9/12 ships, each
  office level, each deed and record, the blacklist, each dark country…), a monthly sheet (net worth, cash, debt, ships,
  trust, virtue, deeds, records, path progress, last month's books by category) and its log.
- `--record`: the game's record for the analysis report (every company month by month, decisions, promises,
  opportunities, answers to threats; it changes nothing in the game). Series of games and the page:
  [../testing/analysis.md](../testing/analysis.md).

One game of 14 years takes 1 to 3 minutes on one core. Single games are for watching an expert play; any ruling on balance
needs several seeds and home ports (ask Clement before running many).

**To judge the balance of a whole game, seat computer companies, not these players** (2027-01-02): nobody answers the navy's free call for a
human seat, and its rivals don't pay to have the Shadow's cargoes watched, so Respect is held back and the Shadow favoured ([history.md](history.md), v0.117).

## The seat (rules every expert keeps)

- **A player's seat**: the expert's company is `human: true`. It acts only through the player's actions
  (`sim/actions.js` and the buttons of the other modules: `acceptContract`, `buyCargo`, `depart`, `buyUsedShip`,
  `auctionBid`, `train`, `installEquipment`, `orderCampaign`, `makeBid`, `acceptDark`, `acceptOffer`, `pickMeasure`…).
- **What the screens show**: the job choice is the captain-at-the-helm estimate (`jobOptions` with no estimation noise:
  each contract and each trade at the price expected on arrival, fuel, canals, ports, the cargo loan). Risks are read
  from the same functions the departure and offer cards use (`darkDetect`, `detectionChance`, `patrolRisk`,
  `strictRisk`, `seizureFine`, `canTakeover`, `campaignCheck`). One shortcut: the experts read the exact customs odds
  where the dark-job card shows a 5-step discretion scale.
- **Every question a player gets is answered**: payments (cash in; contest a withheld payment when arbitration odds are
  60 % or more; denounce a dishonest shipper or keep quiet, per brain), ship seizures (bail or ransom if the ship is worth
  it, always for a kidnapped crew), corrupt customs (the bribe when it costs less on average than the fine; never for the
  most respected), pirates (ransom), takeover offers (ask for the six months), joint-campaign invitations, the maritime
  council, the big job of the year, campaign rumours (parry when the parry costs less than the loss still to come),
  hurricanes ahead (since 2026-12-18: the crew's own pick, `crewPick` in `sim/hurricanes.js`, the cheapest option all
  costs counted and never a crossing that could sink the ship; before, an expert's ship waited at sea until each storm
  had passed, since the v0.044 window was never answered), the shareholders' meeting each June (since v0.054: its promise
  and the make-good, `pact`; before, the meeting timed out with no promise and the expert stayed at four ships for
  good), the Salon naval (its entries at the announcement, `show`, and the lock sabotage for shadow, `sabotage`).
- **No misses, no AI shortcuts**: no `AI_MISS`, no AI-only branch, nothing the AI gets for free.
- **Player-only levers it uses**: Vieux briscards crews (three points of the skill raise any crew to level 3 at its own
  wage; the AI never takes it), ship auctions, discreet parcels offered after a contract is signed (`proposeParcel`), the
  certificate of convenience at a survey in an embargoed port (shadow).
- **Left out** (not needed so far, or a chore no expert would do better): the home-port warehouse, armed guards
  hired per voyage and the Corsaire deed, standing orders (an expert plays every ship by hand), « Toutes les
  escales » (66 ports, embargoed ones included: a clean company must take an embargo mark to win it).

## Shared base (`web/js/sim/brains/base.js`)

Each hour, every idle ship, in this order: deliver dark cargo; sell a ship marked for sale; an empty ship entered in the
Salon naval sails there in time and waits (`aiShowMove`, as the AI); repair at the inspection line;
deliver its contract (or abandon one it can no longer deliver); sell or carry its traded cargo (`bestOutlet`); repair below
condition 66 (to 92), or sail to a yard below 52; take the yard survey when it opens; the brain's own move (`shipHook`);
the best job by profit per day, or the plan's step (`options`: `jobOptions` in real money with the brain's filters, each
job's gain on the closeness scale; `choose`: a goal trip within `BASE.tie` of the best is free, others are paid from the
plan's purse; see « One shipowner, one plan » in [16](../mechanics/16-ai.md)); prospecting; repositioning
toward the port with the most contracts within reach; lay-up after 14 idle days in a market below 0.9 (only while there is
a month of fixed costs in cash: a ship laid up for lack of money never sails again); otherwise wait 12 hours.

Each day: the plan's purse (first of the month: last month's result when the fleet no longer grows), treasury, crew,
equipment, laid-up ships, parries, counters, auctions, a cancelled order (« Commande annulée », `sim/yarddeal.js`: taken
when the brain wishes for that model, it pays, the fleet has room and the price fits 1.3 times in the budget), the
shipowner's growth (`grow`: the best yield per dollar under `shipTarget`, then one swap at a time for a ship earning
`BASE.better` times more), the brain's day (its plan's purchases, buyouts, council…), defence, milestones, and a monthly
sheet (with the purse and what the plan spent, by post).

New ships go to the yard worth most for that model (`bestYard`, since 2026-12-18; before, always the home or flag yard):
the yard's price counts only for the cash it ties up (`YARD_CASH`, 30 %: the yard factor goes into the ship's value, so a
cheaper yard also means a ship worth less), minus its specialty (a free option the brain did not ask for, at 70 % of its
price; Rotterdam's slower wear; the national yard's warranty; Singapore's full tank), plus the freight lost waiting for
delivery. With these weights Shanghai (cheapest, free extra holds) wins for most models.

Money rules (learned the hard way, see Lessons):

- Ships are bought on what they will earn: `yieldOf` = the freight of an 8-year-old reference ship × the ballast premium ×
  the market (× the giant-cargo premium `GIANT.prime` over 150 000 t, once the game has it), minus its own voyage cost,
  over 60 % of the year, minus a year of depreciation, surveys (and the refit near the end of life), incidents by age and
  routine repairs (a year of wear at that age, paid at the model's repair price: `repairCost` counts on the new price, so
  an old hull bought for little repairs like a new one). Score = yearly yield / price. Since 2026-12-20 the earnings before
  depreciation are scaled by what that model really earned in the game (`modelK`), and a swap is judged at normal freight
  and must pay back the broker's cut within a year (`brokerCut`).
- Buying budget: cash − safety (a month of fixed and large-fleet costs, `RISK_NEUTRAL.months`, + 1.5 M$ cushion) +
  borrowing room, the room capped at 75 % of the credit limit (`free` 25 %) and at half the fleet value (`debt`). The
  experts are neutral; each computer leader has its own appetite for risk ([16](../mechanics/16-ai.md)).
- A trade cargo only with what is left after a full tank and a month of fixed costs for the whole fleet (60 % of it).
- Overdraft: borrow; at the bank's notice, past 80 % of the seizure line, or with no cash or credit left for a month of
  fuel, sell the weakest idle ship (never wait for the bank to seize).
- Laid-up ships come back at a freight level of 0.97 with cash for three months of running costs.
- Borrow for a ship only when it earns more a year than the interest on the borrowed part; repay with all cash above
  safety, the plan's purse and, while the fleet no longer grows, the profit on its way to the purse (savings before
  debt, 2026-12-19; the brain can hold cash instead, e.g. saving for a buyout).

Defence (rule 1: what the player is warned of): a rival about to win (at the 75 % alert on its path, where everything is
ready, or its countdown running, or its own offer or claim open: `imminent`) gets a campaign from each expert that can afford it (at most 15 % of its
cash), on the image front against reputation and the ships front otherwise; never against legend (records cannot be
campaigned away). The brain can replace this (`defendWith`).

Countering whoever leads (`web/js/sim/brains/counter.js`, owner 2026-12-18, before any of the above holds): once a week
each brain looks for the rival that threatens it on the closeness scale without its hold part (`sim/closeness.js`
`threatTo` early: 0.5 or more, 15 points ahead of the brain, read as how close it is to starting its countdown) and counters it with what stops that path: campaigns against the sole master's ships (since 2026-12-20; the seas'
split before); beats the legend's nearest record by as much as possible; campaigns against a respected rival's
image; campaigns against a shadow rival's ships, tips off its dark cargo and calls the « Chasse aux trafics ». The effort
grows with the leader's closeness. The log prints « contre … » when it starts. Details and knobs (`COUNTER`): mechanics
doc 16. Not measured yet.

## The four experts

| Expert | File | Home ports | Playbook |
|---|---|---|---|
| 🚩 Sole master | `brains/domination.js` | the 8 financial hubs (cheaper takeovers at high trust) | The shared shipowner grows it (cargo loans; ships of 20 000 t or more within a tie) to office level 3. Buy or break (2026-12-20; « Maître des mers » 2026-12-15 to 2026-12-19 before): at the June meeting it promises buyouts when a target is in sight (`reward`); from the level it files a claim on a rival over its credit limit when it is the top spender (`canBreak`, `fileBreak`), else makes an offer like the AI (`aiOffer` with its cash margin since 2026-12-20: the lowest offer for 50 % odds, else the most it can pay if that gives 30 %, the target picked by net worth per dollar × odds), keeps the price in net cash while an offer or claim waits (no borrowing, no cargo loans), saves only for a buyout within a year of profit with an attempt left (otherwise its cash buys ships, purse capped at a year of campaigns), campaigns the rivals it will not buy into debt to become their top spender (`pushDebt`), keeps the best ships and sells the rest the same day. Avoids embargoes. Not run on this rule yet; the results below are from older rules. Repairs visible rust at the first yard that can (2026-12-22). |
| 🌟 Most respected | `brains/reputation.js` | Vancouver, Auckland, Sydney (green cities: virtue lowers the profit tax) | Buys clean hulls only, from its first ship (gas carriers included); trades like any shipowner, oil, ☣ cargo, parcels riding along a contract and embargo trade included, and guards a clean deed only once that work brought under 10 % of the last 12 months' profit (« Mers propres »: nothing ☣, ended once won; « Le Juste »: no parcel or embargo); work that costs virtue only while virtue above trust pays for it or reputation is up on 12 months ago (2026-12-20; before: nothing ☣ from its first two coasters, never a parcel; until 2026-12-19: switched at office level 3 or year 2.5, every tanker sold at once). Trips gain the reputation they lift and aid calls towards Main tendue, paid from the purse beyond a tie (until 2026-12-19: flat sums per virtue point and aid call). Contracts with slack before the deadline while « Sans tache » is targeted, slow steaming while virtue is its lower note (paid for the days lost), always denounces dishonest shippers (Lanceur d'alerte), never bribes, level-2 crews and the school (École de la mer), no used hull over 30 years after the first two ships (a fleet kept long and held at condition 95 pays the fast wear and the end-of-life refit), except an old clean hull while no clean one of 30 years or less fits its budget (2026-12-19). While it holds fewer than five deeds it also aims at aid (a free ship sails empty to an aid call's port, 2026-12-20), loyal shippers and « Grand pavois », and enters a Salon team that can pass last year's winning total even at its virtue cap. Calls the council (« Chasse aux trafics » if a rival is blacklisted, else the clean charter), tips off blacklisted rivals' dark cargo, campaigns only on the blacklist or against a rival about to win. |
| 🏆 Legend | `brains/legend.js` | Hamburg (tender insider: L'ami des villes) | Plan: each month, the records in reach (`VICTORY.legendRecords` + 1 points by `recordReach`). From the first day, the collections no rival holds yet (they stay with the first to complete them since 2026-12-22): La flotte complète (the seven cheapest families, the only ship of a family kept until the record is won), Tout ce qui flotte (new goods on real voyages), Toutes les escales and Tout l'avenir à bord; while its fleet can still grow below office level 5, only within a tie (its purse keeps nothing then). From office level 5 (level 4 for every record from 2026-12-21 to 2026-12-22), the size records too: Réglé comme une horloge (never late: slack rule), L'ami des villes (tenders, at least 25 % of each), the ice breaker, the coup of the year, Toutes les escales (counted for two, as the victory counts it) or L'Armada (only while the month's result covers its large-fleet costs) (18 ships kept six months with no lay-up, so the whole fleet is at work at once at least twice: v0.037 rule; before, a fleet of 18 only while it took it, then back down). Always real voyages (half-full hold, paid): only those count for a record since 2026-12-20. Trips gain their share of what each target needs; families, a gas or car hold, a giant and the Armada's ships come within a tie or at their real price from the purse (until 2026-12-19: flat sums per trip, « rich » at 150 M$, the Armada at 60 M$ of cash, only missing families after level 3 or year 2.5). Uses an embargoed port only to add it to Toutes les escales (2026-12-22; any trade with embargoed countries that covered the expected fine before), repairs visible rust at the first yard that can, and takes parcels on up to a third of its fleet. |
| 🗡 Shadow fleet | `brains/shadow.js` | Bandar Abbas, Novorossiysk, Puerto La Cruz, Nampo (shadow ports) | Grown by the shared shipowner on transponder-free hulls (once a gang board opens: the families that carry dark jobs or sanctioned cargo, cargo and container ships at 1.5× their yield), hiding places and the smuggler skill; the family's moves and customs tips come out of the purse. Climbs the Mafia stars in the four embargoed countries (parcels, the contacts' favours and missions, then the boards' dark jobs from ✮3) up to ✮4 in each, guards a country's only ✮4 city (a caught job costs a star: jobs from it only at 5 % customs odds or less, no big job from it), carries an envelope to its port before the date or brings it back to the gang, the blacklist crossed on purpose, the shadow lender, the big job of the year (the strike at the rival closest to a win, else the militia, else crude), tip off any shadow rival that pulls harder. Never bets the company on one cargo: a job is taken only if customs find it at most 25 % of the time (30 % in a country still missing), the fine (half the pay) can be paid without the bank, all fines at sea in the fleet plus this one stay under the cash above safety plus the credit it allows itself, × its appetite (`R.odds`; parcels and the big job too, 2026-12-19; credit counted since 2026-12-20), the worst case (fine + the ship or its bail) stays under half the assets, and it pays on average. Ships sail empty to a board only for a job that would pass, one ship per job. |

## Reading the output

The yearly status line gives each company's net worth, ships, office level, trust and virtue, the blacklist, and its
progress on the four paths. At the end: who holds each record (value), each company's deeds and record
values, the wins, and each expert's milestones.

## First debug games (seed 1, v0.035)

Single games, one seed, to check that each expert plays its path and to find what blocks it. Not a ruling on balance.

| Game | Home | Result | Milestones |
|---|---|---|---|
| 🚩 Sole master vs 3 AIs | Singapore | **won at 6.3 years** | 12 ships at 1.2 years, level 5 at 4.2, bought the virtuous AI at 4.3 (32 M$), ahead of the rest together from then, held 24 months. A fleet of Aframax, Suezmax, Capesize and three ULCCs (1 018 M$): giant tankers earn the most for someone who picks them on yield (the `BALLAST_HOLD` premium on every oil contract flagged in `CLAUDE.md`). Defence: campaigned on the shadow AI at 86–94 % every two months and joined a joint campaign; the shadow AI never won. |
| 🌟 Most respected vs 3 AIs | Auckland | **won at 8.2 years** | Deeds: Lanceur d'alerte 1.1, Le Juste 2.0, Sans tache 2.9, Main tendue and Mers propres 6.1 (three years after the clean switch at year 3); trust 95 at 5.0, level 4 at 7.6, reputation 100 at 7.7, held six months. New coasters ordered every five months from year 3. |
| 🏆 Legend vs 3 AIs | Hamburg | **won at 5.5 years** | La flotte complète 3.1, Réglé comme une horloge 4.2, Tout ce qui flotte 4.7 (a car carrier bought for the 15th good), L'Armada 4.8 (rich at 340 M$: four ships bought at once to reach 18), L'ami des villes 5.0, held six months. Before the "rich" rule it stalled on three records for seven years with 1.9 B$ in hand (ice port voyages 29 of 30, coup 18 of 20 M$, 14 of 15 goods). |
| 🗡 Shadow fleet vs 3 AIs | Novorossiysk | **won at 1.85 years** | Dark job in Russia at 0.2 years, North Korea 0.6, blacklisted 0.7, Iran 1.1, Venezuela 1.8, order of the seas at 10 at 1.85. About 40 dark jobs: arms for a militia (3–8 M$, customs odds 1–8 % toward African and South Asian ports), drugs (6–7 M$, 11 %), passengers (3.5–5.5 M$, 3–15 %), sanctioned cargo; two caught (2 M$ fine, bails of 3.3 and 4.9 M$). 12 old cargo ships bought for 2–7 M$ each. |
| All four experts | Bandar Abbas, Sydney, Hamburg, Singapore | **shadow at 1.64 years**, then (play-on) legend at 5.9 | The emergency council met at year 1.0 (the most respected expert picked « Chasse aux trafics ») and the sole master campaigned on the shadow expert once; neither slowed it. With the order of the seas at 0 for the rest of the game, the most respected expert never grew (cheap old hulls, repairs, a strike every year from the shadow's big job) and was bought by the sole master at 6.5 years; the sole master ended at 56 %. |

What the games say (to check over more seeds before any change, and every number a proposal to Clement first):

- **Shadow fleet**: someone who reads the customs odds wins in under two years, against AIs or experts. A dark job pays
  the same whatever the ship (3–8 M$ for a 2 M$ forty-year-old cargo ship, 10 to 20 times an ordinary freight), the
  odds toward lax ports are 1–8 %, and two parcels per country open each gang's board.
- **Sole master**: wins in the target window or a bit early; giant tankers are the money engine.
- **Legend**: a rich company buys its missing records (L'Armada 18 was bought in a day, a car carrier adds the last goods).
  Since v0.037 L'Armada needs the fleet kept six months and all at work at once twice, so it can no longer be bought in a day.
- **Most respected**: in the target window when the sea stays ordered; starved under a lawless sea.

## v0.037 test (2026-12-11): the same experts on v0.036 and v0.037

Clement's ask once v0.037 merged: update the experts and test. Each path: the expert against three AIs (one per other
leaning), seeds 1–6, 14 years; then the four experts together, seeds 1–3. The same expert code plays both versions (the
shadow expert excepted: v0.036 has no Mafia stars, it keeps its own). Wins in years from the start (2027).

| Path | v0.036 | v0.037 | What else happened (v0.037) |
|---|---|---|---|
| 🚩 Sole master | 4 of 6 (4.3–7.1) | 3 of 6 (5.9–6.3) | the virtuous AI won reputation first twice (8.2, 10.1), no win once |
| 🌟 Most respected | 3 of 6 (6.4–11.5), one bankruptcy, one bought | **5 of 6 (6.0–9.8, median 8.4)** | bought by the conqueror AI once |
| 🏆 Legend | 4 of 6 (4.4–7.8) | 4 of 6 (5.2–7.9) | bought once (both versions), the conqueror AI won domination first once |
| 🗡 Shadow fleet | **6 of 6 (1.5–2.9)** | 8 of 12 (3.8–12.8, half by 4.3) | bankrupt 3 times at 3.2–4.6 years (caught early, blacklisted, starved), no win once |
| All four experts | shadow 2, sole master 1 (1.9–6.1) | **legend 3 (5.2–9.9)** | the sole master bought the most respected expert in 2 of 3 games |

Reading (a measure, not a ruling; every change is a proposal to Clement first):

- The reputation buffs work: the most respected expert wins 5 of 6, and the virtuous AI now wins the path on its own.
- The Mafia stars ended the two-year shadow runaway; the path is now a gamble that pays fast or ruins (3 of 12 bankrupt).
- L'Armada's six months did not slow the legend; with the shadow tamed, the legend wins every four-expert game.
- The sole master is unchanged in pace; it loses some games to the stronger reputation path.

Expert fixes found by this test (tools only, nothing in the game): routine repairs in `yieldOf` (without them the most
respected expert bought 40-year-old hulls, held them at 95 and went bankrupt in half its games, on both versions); the
30-year hull rule for that expert; the shadow expert's star guard and envelopes (it held its four ✮4 a few days, then lost
one for years to a caught job, a big job or an envelope left on board).

## Lessons (building the experts)

- A ship that cannot pay for fuel must not be laid up: it never sails again, the fleet loses value and the bank seizes
  the rest. Sell the weakest ship as soon as cash plus credit no longer covers a month of fuel.
- Debt right at the credit limit is a trap: a bank seizure lowers the fleet value, so the limit, so more seizures. Keep a
  quarter of the credit line free.
- Cheapest ships first is a trap too: count depreciation, surveys and incidents by age before ranking a hull by yield.
- Campaigns only against a rival really about to win (holding, or at 90 %+): campaigning at the first 75 % alert burned
  100 M$ for nothing in an early version.
- An empty voyage to a gang's board for a job the ship will then refuse is pure loss: check the job first, one ship per job.
- Routine repairs are priced on the model's new price: a forty-year-old hull bought for 2 M$ repairs like a new one and
  wears twice as fast. Count a year of wear in the yield before buying, or the cheapest hulls eat all the freight.
- Victory conditions held at once (the four ✮4) need guarding once reached: a risk worth taking on the climb is not worth
  it when one catch costs the whole set.

## Changing an expert

A brain is a plain object of hooks read by the base (all optional but `id`, `kind`, `homes`, `avoidEmbargo`): `knobs`
(overrides of `BASE`), `finance`, `tradeShare`, `bribes`, `init`, `day` (the plan's own purchases, through `buyPlan`),
`shipHook`, `keep` / `skip` (filter jobs), `gain` (a job's gain on the closeness scale), `slow` (a slower speed and its
price), `buyFilter` / `shipWish` / `yieldK` / `holdFleet` (the shipowner's purchases), `portBlocked`, `afterLoad`, `survey`, `skills`,
`crewLevel`, `equipment`, `repositionBonus`, `denounce`, `council`, `bigOffer`, `darkBoard`, `underBid`, `joinInvite`,
`defendWith`, `campaignsOk`, `imageCost`, `keepCash`, `marks`. Never give a brain a switch at a date, a level or a fixed
sum (owner 2026-12-19): a step is worth its gain and costs real money. Keep it a player:
an expert never calls an AI-only function and never reads what no screen shows.
