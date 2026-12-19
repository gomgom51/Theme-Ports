# 12 · Finance, bank, books, net worth

Files: `sim/core.js` (`book`, books, `netWorth`, `creditLimit`, `interestRate`, `SHADOW_LENDER`, `BANK`, `seizureLimit`),
`game.daily/monthly/checkBank/taxWarn`, `actions.borrow/repay`, `sim/home.js` (shadow lender; taxes: `taxRate`, `taxDue`, `TAX`),
`sim/trade.js` (cargo loans), UI Office → Finances (`ui/panels.js`), results `ui/shipresults.js`
(Office → Results → By ship: goods bought and not yet sold count at their purchase price, `ship.cargo.cost`, not as a
loss, so a ship carrying its own trade cargo doesn't show « −1 908 %/yr » until the sale).

## Books (`BOOK_LABELS`)

`book(state, company, amount, category, ship?)` moves cash and records it in `month`, `total` and the
ship's own book (`money` in `sim/format.js` only writes amounts, see [code-health](../code-health.md)). Categories: `fret, negoce, achats, carburant, equipage, exploitation (upkeep +
insurance), siege (head-office costs, below), ports (fees, canals, escorts), reparations, sinistres (claims, fines, ransoms), discret
(parcels, dark jobs, bribes), interets, impots, rachats, entrepot (home-port warehouse: building, monthly costs, handling), mers (sea dues paid and
shippers' funds received, « Seul maître à bord », [15](15-victories-honours.md)), divers`. Some flows bypass books on purpose
(ship purchase/sale, borrowing, loan principal).

## Net worth

```
assetWorth = cash + fleetValue (ship values − new-build aid still owed) + cargoValue (traded cargo cost) + depotWorth (warehouse:
           stock at cost + building at half what was paid, data/depot.js) + ordersValue (paid new builds)
         + pendingValue (payments to collect + receivables) − debt − cargoLoans
netWorth = assetWorth + imageValue             (image: honours held, below)
netCash  = cash − debt − cargoLoans            (takeovers are paid from this, never borrowed)
```

Office → Finances lists cash, bank debt, cargo loans and net cash side by side (`financeTab` in `ui/panels.js`), so they
add up with the top bar, whose « emprunté » line under the cash is bank debt + cargo loans (`updateHud` in `main.js`).

**Image** (owner's pick 2026-12-09, "image also has value"; `imageShare` and `IMAGE` in `sim/honours.js`, `imageValue`
in `sim/core.js`): every honour held (deed, record, misdeed: `honoursHeld`) adds `IMAGE.k` 2 % × n² of the assets, at
most `IMAGE.cap` 50 % (1 honour +2 %, 2 +8 %, 3 +18 %, 4 +32 %, 5 or more +50 %). A lost record or deed takes its share
away. Shown in Office → Finances (« dont image ») and on each rival card.

Net worth (assets + image) drives: takeovers (size rule and price, [14](14-rivalry-takeovers.md)), AI targeting, family-first biggest rival, the ranking and its
history (`recordHistory`). Assets alone drive: office levels (sticky) and the music, the cargo-loan cap, the AI's
largest acceptable embargo fine, campaign prices.

## Bank

- **Credit limit** = `(0.6 × fleetValue + 25 000 × trust) × cut`; cut = rival's bank-pressure attack
  (×0.5 for 180 days) × blacklist (×0.5, not for the holder of the misdeed « Ennemi public numéro un », the first
  company on the blacklist, [15](15-victories-honours.md)).
- **Interest rate** = base + `(100 − trust)/100 × 6 %` + blacklist 15 %, minus 2 points with the deed « Le Juste »
  (`loanCut`, floor 1 %, [15](15-victories-honours.md)). Base = `FLAGS[flag].rate`,
  or 8 % with a "good" shadow lender (see [03](03-home-ports.md)). Charged daily on debt.
- `borrow` up to the limit (rounded to 10 k); `repay` from cash.
- **Overdraft**: negative cash costs 20 %/yr daily.
- `checkBank` daily (knobs `BANK` in `sim/core.js`): limit = `seizureLimit` = `BANK.limit` (300 000) +
  `BANK.limitFleet` (10 %) × fleetValue. Warning note `banker` at −`BANK.warn` (300 k, with the limit and the notice).
- **Players** (owner's pick 2026-12-04, rules 1 and 2), below −limit:
  1. the bank first draws on the unused credit line (`actions.borrow`, up to clearing the overdraft; note `bankDraw`);
  2. still below → a notice of `BANK.noticeDays` (14) days, `company.bankNotice` = deadline (note `banker`, office
     scene; countdown in the important notifications). Back above −limit at a daily check clears it;
  3. deadline passed and still below → the bank first has the home-port warehouse's stock sold at market (`liquidateDepot`,
     note `depotBank`, a loss note that stops time, [06](06-trade-tenders-finance.md)); still below → it seizes one ship a day: the cheapest **empty** ship while one is left,
     else the cheapest, sold at 75 % of value (trust −6, −10 more if it carried a contract; stain). Note `bank` carries
     `shipId` (the seizure scene draws that ship from `pastShips`). Traded cargo on a seized ship is lost.
- **Rivals** keep the old rule (balance unchanged): seizure of the cheapest ship the first day below −limit.
- No ship left (after the notice for a player) → **bankruptcy** (company eliminated; a rival that
  spent enough attacking it in the last year is credited with the ruin, `hon.eliminated`).
- **Time stops on money blows** (`main.js`): cash falling under `BANK.lowCash` (100 k$) during a tick (not from the
  player's own purchase, made between ticks) sends `lowCash`; fines, seizures, sinking, oil spill and bank notes
  (`LOSS_KINDS`) set `app.moneyHold`: time stops whatever the auto-pause setting, and neither a closing scene
  (`nextScene`) nor the last waiting ship (`autoResume`) restarts it; only the player's ▶ / Space / 1–3 do (the time buttons under a scene count: an explicit pick).
- **Scenes** (`ui/scenes.js`): the warning and the notice play the office scene `banker` (red with anger, pounding
  the desk). The seizure note (`kind: 'bank'`, with `shipId`) plays scene `seizure`: close-up of the same banker on
  the quay snapping the ship's file shut in front of its hull, then the real ship, turned the broker's neutral grey,
  sails off without you while the crew stays on the quay with their kit bags. No chain, padlock or stamp: those mean
  a detention or a confiscation, where the ship stays yours.
- Cargo loans unpaid at 60 days or on a lost ship turn into debt.

## Taxes

On the 1st of each month (`game.monthly`), `taxDue(company)` in `sim/home.js` (the same function the screens read):
tax = `taxRate(company)` × (the month's result − losses carried forward), never below 0. `taxRate` = `FLAGS[flag].tax`
(6 % … 21 %), less the green-city cut for a company based in Auckland, Vancouver or Sydney (`greenTaxCut`,
[03](03-home-ports.md)).

- **Result** = the sum of the month's books, without `rachats` (a company buyout is a purchase, like a ship, which is
  off the books anyway; counted as a loss it would wipe out years of tax).
- **Losses carried forward** (owner's pick 2026-12-10, `company.taxLoss`): a month with a negative result pays nothing
  and adds its loss to `taxLoss`; the next profitable months deduct it first. Before this, a cargo bought one month
  (`achats`) and sold the next (`negoce`) was taxed on the whole sale: the owner's save lost 4.84 M$ on 1 March 2029
  (Jan −14.1 M$ untaxed, Feb +32.3 M$ taxed in full) instead of 2.72 M$. A save from before the rule starts with last
  month's loss, if any (`fillDefaults`).
- **Shown before it is paid** (rule 1): one line in Office → Finances (under the loan terms) and under the table in
  Office → Résultats: « Impôts du 1er avril : environ X, 15 % du bénéfice de ce mois (Y) moins Z de pertes reportées »,
  or why there is none, the rule on hover, in warning colour when it is more than the cash (`taxLine` in `ui/panels.js`).
  In the last `TAX.warnDays` (7) days before the 1st, a tax larger than the cash puts a line in the important
  notifications (🏛, `ui/alerts.js`) and sends one note (`taxWarn`, `company.taxWarned` = the date warned; time stops
  if the auto-pause setting is on). A charge of `TAX.note` (500 k$) or more sends a note with its calculation (`tax`,
  « Bureau » opens Finances). Players and rivals pay by the same rule; only players get the notes.

## Costs paid automatically each day

Insurance premium (plan rate × ship value / 365), crew wages (armed guards are paid per voyage at departure, under « equipage »), opex (aged), laid-up
reductions — see [04](04-economy-market.md) and [09](09-sea-risks.md). Head-office costs past twelve ships: below.

## Head-office costs (« Frais de siège », `FLEET` in `sim/core.js`)

Owner's pick 2026-12-08 ("handling 20 ships or more can quickly become a nightmare for a playing human"; rivals were
winning with 21 to 38 ships). Up to `FLEET.free` (12) ships a company pays nothing (13 for the holder of the record
« L'Armada »: `fleetFree(state, cid)`, [15](15-victories-honours.md)). Each ship beyond costs `FLEET.step`
(250 k$) a month more than the one before: the 13th 250 k$, the 14th 500 k$… so `fleetOverhead(n)` =
step × k (k + 1) / 2 with k = n − 12 (15 ships 1.5 M$ a month, 18 ships 5.25 M$, 20 ships 9 M$). Every ship of the company
counts, laid-up ones included; yard orders count once delivered. Charged each day (a thirtieth) in `game.daily`, booked
under `siege`, for players and rivals alike.

What the player has to learn: twelve ships are free, a bigger fleet is a choice whose price is on every offer. Rule 1,
the cost is shown before every purchase (`ui/fleetcost.js`): one line at the top of the broker's Used and New tabs and in
Office → Finances (`fleetHint`: what the fleet pays, what the next ship would add, counting yard orders), one line in
the inspection window, where the purchase is confirmed, and in the auction room once the next ship is past the twelfth
(`fleetFee`: « Navire n° 14 : + 500 k$ de frais de siège par mois »; not repeated on every card of the list), and the buyout window shows the fleet and its
costs after the buyout (see [14](14-rivalry-takeovers.md)). A company that pays for the first time gets the rule once
as a note (`company.siegeTold`): a save from before the rule with more than twelve ships is told on its first day.

`company.perShip` (monthly, in `game.monthly`) is the moving average of what one ship earns a month, head-office costs
and buyouts left out: what a player reads in Office → Résultats before adding a ship, and what the rivals weigh
([16](16-ai.md)). Measured before the build (2026-12-08, `docs/balance/history.md`): rivals' fleets settle at 12 to 13
ships from year 5 with ships twice as big and the same monthly income; a ship earns about 0.4 M$ a month in years 4–6,
0.7 in years 6–8, 1 M$ after, so at 250 k$ the last ship that pays for itself is the 16th or 17th.

## Rival pressure on finance

None directly since v0.032: the old `bank` attack (credit limit halved) and `payments` attack (a shipper's payments
delayed) were removed with the other dirty tricks. A rival's campaign costs money through its hits on your ships
(`sinistres`) or your freight (`fret`), never through your bank or credit. See [14](14-rivalry-takeovers.md).

## Owner's design notes (moved from CLAUDE.md, 2026-12-17)

The owner's picks for this system, as they stood in `CLAUDE.md` (moved here so each rule is written once; the sections
above say how the code does it). Keep them up to date with the code like the rest of this file.

- Head-office costs (owner's pick 2026-12-08, "handling 20 ships or more can quickly become a nightmare for a playing
  human"; mechanics doc 12): twelve ships free, each ship beyond costs 250 k$ a month more than the one before (15 ships
  1.5 M$ a month, 20 ships 9 M$), shown before every purchase (broker, auction, buyout window, Office → Finances). The
  fleet-size requirements came down with it: Armada 18 (26 before; owner's pick 2026-12-10: kept 6 months, the whole fleet at work at the same time twice, so it
  can't be bought in a day; 15 since the owner's pick of 2026-12-19, as most games end between years 5 and 10), École de la mer 12 (16); the shadow fleet's ship count (10, was 16) went with the 7-year hold (2026-12-09).
  A human buyer picks which of a bought company's ships to keep, the rest is sold the same day (rule 2). Rivals give
  themselves a ship limit from what one ship earns and trade up instead of adding ships. Lessons (measured): at 100 k$ a
  step a twentieth ship still pays from year 8, so the step must sit near what a mid-game ship earns; any fleet-size
  requirement left above the free ships quietly closes its path (École de la mer at 16 cut reputation wins from 6 to 2
  of 16); a bought fleet turns into cash within two months, so this is not a brake on sole master.
