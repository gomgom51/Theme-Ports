# Expert players — one per victory, playing in a player's seat

Owner's ask (2026-12-09): the rival AIs are personalities that do not play to win a given victory, so tournaments only
test the balance indirectly. "Design AIs from scratch that will try to win specifically in one of the 4 styles." The
experts answer one question the tournaments cannot: **what does someone who knows the rules get out of each victory
path?** A path an expert wins in two years is broken; a path an expert cannot win is closed.

They are a balance tool (not in CI, not in the game). Code in `tools/experts/`, the game is untouched.

## Command

```sh
node tools/experts/play.mjs --path domination|reputation|legend|shadow|all [--seed 1] [--years 14]
     [--home port] [--log] [--play-on] [--dump 1.5,3] [--out f.json]
```

- `--path X`: expert X against three rival AIs, one per other leaning, on the tournaments' home ports (conqueror
  Houston, virtuous Vancouver, builder Gdańsk, shadow Puerto La Cruz). `--path all`: the four experts against each other.
- `--home`: the expert's home port (default: one of its brain's `homes`, picked by the seed).
- `--log`: every important decision (ships bought and sold, dark jobs, campaigns, buyouts, council, fines) as it happens.
- `--play-on`: after a victory the game goes on without that path, like the tournaments, until `--years`.
- `--dump`: each expert's fleet ship by ship at the given years (status, cargo, condition, survey, fuel, value), for
  debugging a stall.
- `--out`: JSON with the wins, the seats, each expert's milestones (`marks`: first year it reached 3/6/9/12 ships, each
  office level, each deed and record, the blacklist, each dark country…), a monthly sheet (net worth, cash, debt, ships,
  trust, virtue, deeds, records, path progress, last month's books by category) and its log.

One game of 14 years takes 1 to 3 minutes on one core. Single games are for watching an expert play; any ruling on balance
needs several seeds and home ports (ask Clement before running many).

## The seat (rules every expert keeps)

- **A player's seat**: the expert's company is `human: true`. It acts only through the player's actions
  (`sim/actions.js` and the buttons of the other modules: `acceptContract`, `buyCargo`, `depart`, `buyShip`,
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
  council, the big job of the year, campaign rumours (parry when the parry costs less than the loss still to come).
- **No misses, no AI shortcuts**: no `AI_MISS`, no AI-only branch, nothing the AI gets for free.
- **Player-only levers it uses**: Vieux briscards crews (three points of the skill raise any crew to level 3 at its own
  wage; the AI never takes it), ship auctions, discreet parcels offered after a contract is signed (`proposeParcel`), the
  certificate of convenience at a survey in an embargoed port (shadow).
- **Left out** (not needed so far, or a chore no expert would do better): the home-port warehouse, switching a transponder
  off at sea, armed guards and the Corsaire deed, standing orders (an expert plays every ship by hand), « Toutes les
  escales » (66 ports, embargoed ones included: a clean company must take an embargo mark to win it).

## Shared base (`base.mjs`)

Each hour, every idle ship, in this order: deliver dark cargo; sell a ship marked for sale; repair at the inspection line;
deliver its contract (or abandon one it can no longer deliver); sell or carry its traded cargo (`bestOutlet`); repair below
condition 66 (to 92), or sail to a yard below 52; take the yard survey when it opens; the brain's own move (`shipHook`);
the best job by profit per day (`options`: `jobOptions` plus the brain's bonuses and filters); prospecting; repositioning
toward the port with the most contracts within reach; lay-up after 14 idle days in a market below 0.9 (only while there is
a month of fixed costs in cash: a ship laid up for lack of money never sails again); otherwise wait 12 hours.

Each day: treasury, crew, equipment, laid-up ships, parries, auctions, the brain's day (fleet, buyouts, council…), defence,
milestones, and a monthly sheet.

Money rules (learned the hard way, see Lessons):

- Ships are bought on what they will earn: `yieldOf` = the freight of an 8-year-old reference ship × the ballast premium ×
  the market, minus its own voyage cost, over 60 % of the year, minus a year of depreciation, surveys (and the refit near
  the end of life) and incidents by age. Score = yearly yield / price.
- Buying budget: cash − 1.5 M$ cushion − a month of fixed costs + borrowing room, the room capped at 75 % of the credit
  limit and at the brain's `debtShare` of the fleet value.
- A trade cargo only with what is left after a full tank and a month of fixed costs for the whole fleet (60 % of it).
- Overdraft: borrow; at the bank's notice, past 80 % of the seizure line, or with no cash or credit left for a month of
  fuel, sell the weakest idle ship (never wait for the bank to seize).
- Laid-up ships come back at a freight level of 0.97 with cash for three months of running costs.
- Repay debt above 6 M$ plus two months of fixed costs (the brain can hold cash instead, e.g. saving for a buyout).

Defence (rule 1: what the player is warned of): a rival about to win (reputation 97+ at 90 % progress or holding,
sole master holding, shadow at 85 %, legend holding) gets a campaign from each expert that can afford it (at most 15 % of its
cash), on the image front against reputation and the ships front otherwise; never against legend (records cannot be
campaigned away). The brain can replace this (`defendWith`).

## The four experts

| Expert | File | Home ports | Playbook |
|---|---|---|---|
| 🚩 Sole master | `domination.mjs` | the 8 financial hubs (cheaper takeovers at high trust) | Grow on the best yields with cargo loans and debt (60 % of the fleet value), trade the smallest ship up every 45 days, up to the ships head-office costs allow. From 70 % of office level 5, save net cash (no ship purchase, no repayment) for the rival whose buyout shrinks "the rest together" the most; buy at level 5, keep the best ships, sell the rest the same day; then campaign on the biggest rival while not yet ahead. Avoids embargoes. |
| 🌟 Most respected | `reputation.mjs` | Vancouver, Auckland, Sydney (green cities: virtue lowers the profit tax) | Two phases: grow with anything that pays (tankers included) until 40 M$ of assets or year 3; then a clean fleet only (no oil, nothing ☣, oil and chemical ships sold when free): the « Mers propres » clock starts there. Contracts only with slack before the deadline (Sans tache), slow steaming below virtue 93, useful goods and aid calls first (Main tendue), always denounces dishonest shippers (Lanceur d'alerte), never bribes, level-2 crews and the school (École de la mer), new eco ships from 6 ships. Calls the council (« Chasse aux trafics » if a rival is blacklisted, else the clean charter), tips off blacklisted rivals' dark cargo, campaigns only on the blacklist or against a rival about to win. |
| 🏆 Legend | `legend.mjs` | Hamburg (tender insider: L'ami des villes) | Plan: La flotte complète (seven families, the cheapest seven), Tout ce qui flotte (new goods on solid voyages), Réglé comme une horloge (never late: slack rule), L'ami des villes (tenders, at least 25 % of each), then the fifth closest of the ice breaker, the coup of the year or L'Armada (18 ships kept six months with no lay-up, so the whole fleet is at work at once at least twice: v0.037 rule; before, a fleet of 18 only while it took it, then back down). Always solid voyages (half-full hold, paid), so no record can be taken back "on paper". Avoids embargoes. |
| 🗡 Shadow fleet | `shadow.mjs` | Bandar Abbas, Novorossiysk, Puerto La Cruz, Nampo (shadow ports) | Small old cargo ships with a free transponder, hiding places and the smuggler skill. Parcels open the gangs' boards (two each), then dark jobs from every embargoed country, the blacklist crossed on purpose, the shadow lender, the big job of the year (the strike at the rival closest to a win, else the militia, else crude), tip off any shadow rival that pulls harder. Never bets the company on one cargo: a job is taken only if customs find it at most 25 % of the time (30 % in a country still missing), the fine (half the pay) can be paid without the bank, the worst case (fine + the ship or its bail) stays under half the assets, and it pays on average. Ships sail empty to a board only for a job that would pass, one ship per job. |

## Reading the output

The yearly status line gives each company's net worth, ships, office level, trust and virtue, the blacklist, and its
progress on the four paths. At the end: who holds each record (value and solid part), each company's deeds and record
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

## Lessons (building the experts)

- A ship that cannot pay for fuel must not be laid up: it never sails again, the fleet loses value and the bank seizes
  the rest. Sell the weakest ship as soon as cash plus credit no longer covers a month of fuel.
- Debt right at the credit limit is a trap: a bank seizure lowers the fleet value, so the limit, so more seizures. Keep a
  quarter of the credit line free.
- Cheapest ships first is a trap too: count depreciation, surveys and incidents by age before ranking a hull by yield.
- Campaigns only against a rival really about to win (holding, or at 90 %+): campaigning at the first 75 % alert burned
  100 M$ for nothing in an early version.
- An empty voyage to a gang's board for a job the ship will then refuse is pure loss: check the job first, one ship per job.

## Changing an expert

A brain is a plain object of hooks read by the base (all optional but `id`, `kind`, `homes`, `avoidEmbargo`): `knobs`
(overrides of `BASE`), `finance`, `tradeShare`, `bribes`, `init`, `day` (where each brain runs its own fleet plan),
`shipHook`, `keep` / `bonus` / `skip` (filter and value jobs), `portBlocked`, `afterLoad`, `speedFor`, `survey`, `skills`,
`crewLevel`, `equipment`, `repositionBonus`, `denounce`, `council`, `bigOffer`, `darkBoard`, `underBid`, `joinInvite`,
`defendWith`, `campaignsOk`, `imageCost`, `keepCash`, `wantsType`, `marks`. Keep it a player:
an expert never calls an AI-only function and never reads what no screen shows.
