# 12 · Finance, bank, books, net worth

Files: `sim/core.js` (`book`, books, `netWorth`, `creditLimit`, `interestRate`, `SHADOW_LENDER`, `BANK`, `seizureLimit`),
`game.daily/monthly/checkBank`, `actions.borrow/repay`, `sim/home.js` (shadow lender),
`sim/trade.js` (cargo loans), UI Office → Finances (`ui/panels.js`), results `ui/shipresults.js`
(Office → Results → By ship: goods bought and not yet sold count at their purchase price, `ship.cargo.cost`, not as a
loss, so a ship carrying its own trade cargo doesn't show « −1 908 %/yr » until the sale).

## Books (`BOOK_LABELS`)

`book(state, company, amount, category, ship?)` moves cash and records it in `month`, `total` and the
ship's own book (`money` in `sim/format.js` only writes amounts, see [code-health](../code-health.md)). Categories: `fret, negoce, achats, carburant, equipage, exploitation (upkeep +
insurance), ports (fees, canals, escorts), reparations, sinistres (claims, fines, ransoms), discret
(parcels, dark jobs, bribes), interets, impots, rachats, entrepot (home-port warehouse: building, monthly costs, handling), divers`. Some flows bypass books on purpose
(ship purchase/sale, borrowing, loan principal).

## Net worth

```
netWorth = cash + fleetValue (ship values − new-build aid still owed) + cargoValue (traded cargo cost) + depotWorth (warehouse:
           stock at cost + building at half what was paid, data/depot.js) + ordersValue (paid new builds)
         + pendingValue (payments to collect + receivables) − debt − cargoLoans
netCash  = cash − debt − cargoLoans            (takeovers are paid from this, never borrowed)
```

Net worth drives: office level (sticky), takeover price, cargo-loan cap, AI decisions, family-first
biggest rival, ranking at the end. History kept weekly (`recordHistory`).

## Bank

- **Credit limit** = `(0.6 × fleetValue + 25 000 × trust) × cut`; cut = rival's bank-pressure attack
  (×0.5 for 180 days) × blacklist (×0.5).
- **Interest rate** = base + `(100 − trust)/100 × 6 %` + blacklist 15 %. Base = `FLAGS[flag].rate`,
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
  attacked it in the last year is credited as "fossoyeur").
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

Monthly, on positive profit of the month (sum of all books) × `FLAGS[flag].tax` (0 % AE/SG/PA …
21 % AR/CO).

## Costs paid automatically each day

Insurance premium (plan rate × ship value / 365), crew wages (+ guards' upkeep), opex (aged), laid-up
reductions — see [04](04-economy-market.md) and [09](09-sea-risks.md).

## Rival pressure on finance

None directly since v0.032: the old `bank` attack (credit limit halved) and `payments` attack (a shipper's payments
delayed) were removed with the other dirty tricks. A rival's campaign costs money through its hits on your ships
(`sinistres`) or your freight (`fret`), never through your bank or credit. See [14](14-rivalry-takeovers.md).
